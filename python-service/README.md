# Python Announcement Service

Runs continuously on the Windows computer connected to the institute amplifier.

## Setup

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
python announcement_service.py
```

Set `BACKEND_SERVICE_API_KEY` or `SERVICE_API_KEY` in this service `.env` to match `SERVICE_API_KEY` in the backend `.env`.
Set `BACKEND_API_URL` to the API host this Windows computer can reach. Use `http://127.0.0.1:4001` only when the backend runs on the same computer; otherwise use the hosted domain, for example `https://announce.aimdev.online`.

## Operation

- Polls backend settings.
- Claims one pending announcement at a time.
- Generates MP3 speech using Microsoft Edge TTS.
- Falls back to local Windows TTS if Edge TTS is temporarily unavailable.
- Plays audio through the Windows default output device.
- Marks announcements completed or failed through secure service APIs.
- Writes rotating logs to `logs/announcement-service.log`.
- Uses bounded HTTP retries and exponential backoff when the backend is unavailable.

Keep this service running on only the amplifier-connected machine unless you intentionally want another playback station.

## Production Run

Recommended `.env` for a Windows machine connecting to the hosted aaPanel backend:

```text
BACKEND_API_URL=https://announce.aimdev.online
BACKEND_SERVICE_API_KEY=the-same-value-as-backend-service-api-key
SERVICE_NAME=windows-amplifier-01
TEMP_AUDIO_DIR=audio-cache
LOG_FILE=logs/announcement-service.log
LOG_LEVEL=INFO
REQUEST_TIMEOUT_SECONDS=15
MIN_POLL_INTERVAL_SECONDS=2
MAX_BACKOFF_SECONDS=60
DEFAULT_POLL_INTERVAL_SECONDS=5
```

If the backend runs on the same Windows computer, use:

```text
BACKEND_API_URL=http://127.0.0.1:4001
```

## Windows Startup

For production, run the service from Task Scheduler or a Windows service wrapper such as NSSM. Use the virtual environment Python executable as the program:

```text
C:\path\to\announce\python-service\.venv\Scripts\python.exe
```

Use this argument:

```text
announcement_service.py
```

Set the start directory to:

```text
C:\path\to\announce\python-service
```

Configure the task to restart on failure and start when Windows starts.
