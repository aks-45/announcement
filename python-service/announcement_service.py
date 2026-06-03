import asyncio
import logging
import os
import signal
import sys
import time
from dataclasses import dataclass
from logging.handlers import RotatingFileHandler
from pathlib import Path

os.environ.setdefault("PYGAME_HIDE_SUPPORT_PROMPT", "1")

import edge_tts
import pygame
import pyttsx3
import requests
from dotenv import load_dotenv
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

load_dotenv()


@dataclass(frozen=True)
class ServiceConfig:
    api_url: str
    api_key: str
    service_name: str
    temp_audio_dir: Path
    log_file: Path
    log_level: str
    request_timeout: int
    min_poll_interval: int
    max_backoff_seconds: int
    default_poll_interval: int
    default_playback_repeats: int


def read_config() -> ServiceConfig:
    api_url = os.getenv("BACKEND_API_URL", "http://127.0.0.1:4001").rstrip("/")
    api_key = os.getenv("BACKEND_SERVICE_API_KEY") or os.getenv("SERVICE_API_KEY") or ""

    if api_url.endswith("/api"):
        api_url = api_url[:-4]

    if not api_key or api_key == "replace-with-service-key":
        raise RuntimeError(
            "Missing service API key. Set BACKEND_SERVICE_API_KEY or SERVICE_API_KEY "
            "in python-service/.env to match the backend SERVICE_API_KEY."
        )

    return ServiceConfig(
        api_url=api_url,
        api_key=api_key,
        service_name=os.getenv("SERVICE_NAME", "windows-announcer"),
        temp_audio_dir=Path(os.getenv("TEMP_AUDIO_DIR", "audio-cache")),
        log_file=Path(os.getenv("LOG_FILE", "logs/announcement-service.log")),
        log_level=os.getenv("LOG_LEVEL", "INFO").upper(),
        request_timeout=int(os.getenv("REQUEST_TIMEOUT_SECONDS", "15")),
        min_poll_interval=int(os.getenv("MIN_POLL_INTERVAL_SECONDS", "2")),
        max_backoff_seconds=int(os.getenv("MAX_BACKOFF_SECONDS", "60")),
        default_poll_interval=int(os.getenv("DEFAULT_POLL_INTERVAL_SECONDS", "5")),
        default_playback_repeats=int(os.getenv("DEFAULT_PLAYBACK_REPEATS", "2")),
    )


def configure_logging(config: ServiceConfig) -> None:
    config.log_file.parent.mkdir(parents=True, exist_ok=True)
    level = getattr(logging, config.log_level, logging.INFO)
    formatter = logging.Formatter("%(asctime)s %(levelname)s %(message)s")

    file_handler = RotatingFileHandler(
        config.log_file,
        maxBytes=5 * 1024 * 1024,
        backupCount=5,
        encoding="utf-8",
    )
    file_handler.setFormatter(formatter)

    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setFormatter(formatter)

    logging.basicConfig(level=level, handlers=[file_handler, console_handler])


class AnnouncementClient:
    def __init__(self, config: ServiceConfig):
        self.config = config
        self.session = requests.Session()
        self.session.headers.update(
            {
                "x-service-api-key": config.api_key,
                "Content-Type": "application/json",
            }
        )

        retry = Retry(
            total=3,
            connect=3,
            read=3,
            backoff_factor=0.7,
            status_forcelist=(429, 500, 502, 503, 504),
            allowed_methods=("GET", "POST"),
            raise_on_status=False,
        )
        adapter = HTTPAdapter(max_retries=retry, pool_connections=4, pool_maxsize=8)
        self.session.mount("http://", adapter)
        self.session.mount("https://", adapter)

    def get_settings(self) -> dict:
        response = self.session.get(
            f"{self.config.api_url}/api/settings/public",
            timeout=self.config.request_timeout,
        )
        response.raise_for_status()
        return response.json()["settings"]

    def claim_next(self) -> dict | None:
        response = self.session.post(
            f"{self.config.api_url}/api/service/announcements/claim",
            json={"serviceName": self.config.service_name},
            timeout=self.config.request_timeout,
        )
        response.raise_for_status()
        return response.json().get("announcement")

    def complete(self, announcement_id: str, result: str) -> None:
        response = self.session.post(
            f"{self.config.api_url}/api/service/announcements/{announcement_id}/complete",
            json={"playbackResult": result},
            timeout=self.config.request_timeout,
        )
        response.raise_for_status()

    def fail(self, announcement_id: str, error_message: str) -> None:
        response = self.session.post(
            f"{self.config.api_url}/api/service/announcements/{announcement_id}/fail",
            json={"errorMessage": error_message[:1000]},
            timeout=self.config.request_timeout,
        )
        response.raise_for_status()


async def synthesize_with_edge(message: str, voice: str, rate: str, output_path: Path) -> Path:
    communicate = edge_tts.Communicate(message, voice=voice, rate=rate)
    await communicate.save(str(output_path))
    return output_path


def synthesize_with_pyttsx3(message: str, output_path: Path) -> Path:
    wav_path = output_path.with_suffix(".wav")
    engine = pyttsx3.init()
    try:
        engine.setProperty("rate", 170)
    except Exception:
        logging.debug("Unable to set local TTS rate", exc_info=True)
    engine.save_to_file(message, str(wav_path))
    engine.runAndWait()
    return wav_path


async def synthesize(message: str, voice: str, rate: str, output_path: Path) -> Path:
    try:
        return await synthesize_with_edge(message, voice, rate, output_path)
    except Exception as exc:
        logging.warning("Edge TTS failed, falling back to local Windows TTS: %s", exc)
        return await asyncio.to_thread(synthesize_with_pyttsx3, message, output_path)


def play_audio(path: Path, volume: int, repeats: int = 1, pause_between: float = 0.6) -> None:
    if not path.exists():
        raise FileNotFoundError(f"Audio file was not created: {path}")

    pygame.mixer.init()
    try:
        pygame.mixer.music.set_volume(max(0, min(int(volume), 100)) / 100)
        for index in range(max(1, int(repeats))):
            logging.info("Playback pass %s for %s", index + 1, path.name)
            pygame.mixer.music.load(str(path))
            pygame.mixer.music.play()
            while pygame.mixer.music.get_busy():
                time.sleep(0.2)
            if index + 1 < repeats:
                time.sleep(pause_between)
    finally:
        try:
            pygame.mixer.music.stop()
        finally:
            pygame.mixer.quit()


def safe_int(value, default: int) -> int:
    try:
        return int(value)
    except (TypeError, ValueError):
        return default


def cleanup_audio_files(*paths: Path) -> None:
    for path in paths:
        try:
            if path.exists():
                path.unlink()
        except Exception:
            logging.warning("Could not remove temporary audio file: %s", path, exc_info=True)


def process_one(client: AnnouncementClient, config: ServiceConfig) -> int:
    settings = client.get_settings()
    poll_interval = safe_int(settings.get("pollingIntervalSeconds"), config.default_poll_interval)

    announcement = client.claim_next()
    if not announcement:
        return poll_interval

    announcement_id = announcement["id"]
    audio_path = config.temp_audio_dir / f"{announcement_id}.mp3"
    generated_path = audio_path
    logging.info("Claimed announcement %s", announcement_id)

    try:
        config.temp_audio_dir.mkdir(parents=True, exist_ok=True)
        generated_path = asyncio.run(
            synthesize(
                announcement["message"],
                settings.get("voice", "en-IN-NeerjaNeural"),
                settings.get("speechRate", "+0%"),
                audio_path,
            )
        )
        repeats = safe_int(settings.get("playbackRepeats"), config.default_playback_repeats)
        play_audio(generated_path, safe_int(settings.get("playbackVolume"), 90), repeats=repeats)
        client.complete(announcement_id, "Played through default Windows audio output")
        logging.info("Completed announcement %s", announcement_id)
    except Exception as exc:
        logging.exception("Announcement %s failed", announcement_id)
        try:
            client.fail(announcement_id, str(exc))
        except Exception:
            logging.exception("Could not report failure for announcement %s", announcement_id)
    finally:
        cleanup_audio_files(audio_path, audio_path.with_suffix(".wav"), generated_path)

    return poll_interval


def install_shutdown_handlers(stop_requested: dict) -> None:
    def request_stop(_signum=None, _frame=None):
        stop_requested["value"] = True
        logging.info("Shutdown requested; stopping after current cycle")

    signal.signal(signal.SIGINT, request_stop)
    if hasattr(signal, "SIGTERM"):
        signal.signal(signal.SIGTERM, request_stop)


def main() -> None:
    config = read_config()
    configure_logging(config)
    stop_requested = {"value": False}
    install_shutdown_handlers(stop_requested)

    client = AnnouncementClient(config)
    backoff_seconds = config.min_poll_interval
    logging.info("Announcement service started as %s", config.service_name)
    logging.info("Backend API: %s", config.api_url)

    while not stop_requested["value"]:
        try:
            sleep_seconds = process_one(client, config)
            backoff_seconds = config.min_poll_interval
        except requests.RequestException as exc:
            logging.warning(
                "Backend unavailable: %s. Retrying in %s seconds",
                exc,
                backoff_seconds,
            )
            sleep_seconds = backoff_seconds
            backoff_seconds = min(backoff_seconds * 2, config.max_backoff_seconds)
        except Exception:
            logging.exception("Unexpected polling cycle failure")
            sleep_seconds = min(backoff_seconds, config.max_backoff_seconds)

        time.sleep(max(config.min_poll_interval, int(sleep_seconds)))

    logging.info("Announcement service stopped")


if __name__ == "__main__":
    main()
