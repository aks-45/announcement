import { useState, useEffect } from 'react';

export default function SettingsPanel({ settings, onSave, loading }) {
  const [form, setForm] = useState({
    voice: '',
    speechRate: '',
    playbackVolume: '',
    pollingIntervalSeconds: '',
  });

  useEffect(() => {
    setForm({
      voice: settings.voice || 'en-IN-NeerjaNeural',
      speechRate: settings.speechRate || '+0%',
      playbackVolume: settings.playbackVolume ?? 90,
      pollingIntervalSeconds: settings.pollingIntervalSeconds ?? 20,
    });
  }, [settings]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm({ ...form, [name]: value });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onSave({
      voice: form.voice,
      speechRate: form.speechRate,
      playbackVolume: Number(form.playbackVolume),
      pollingIntervalSeconds: Number(form.pollingIntervalSeconds),
    });
  };

  return (
    <section className="page-card">
      <h2>Speech & Polling Configuration</h2>
      <p>Control voice parameters used by the Python announcement playback service.</p>
      <form className="grid-form" onSubmit={handleSubmit}>
        <label>
          Voice
          <input name="voice" value={form.voice} onChange={handleChange} required />
        </label>
        <label>
          Speech Rate
          <input name="speechRate" value={form.speechRate} onChange={handleChange} required placeholder="+0%" />
        </label>
        <label>
          Playback Volume
          <input name="playbackVolume" type="number" min="0" max="100" value={form.playbackVolume} onChange={handleChange} required />
        </label>
        <label>
          Polling Interval (seconds)
          <input name="pollingIntervalSeconds" type="number" min="2" max="300" value={form.pollingIntervalSeconds} onChange={handleChange} required />
        </label>
        <button type="submit" disabled={loading}>{loading ? 'Saving...' : 'Save Settings'}</button>
      </form>
    </section>
  );
}
