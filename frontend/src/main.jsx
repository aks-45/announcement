import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Bell,
  Clock3,
  History,
  LogOut,
  Megaphone,
  PlayCircle,
  Settings,
  ShieldCheck,
  SlidersHorizontal
} from 'lucide-react';
import './styles.css';

const API_URL = import.meta.env.VITE_API_URL || '';

async function api(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Request failed');
  return data;
}

function App() {
  const [user, setUser] = useState(null);
  const [loadingSession, setLoadingSession] = useState(true);

  useEffect(() => {
    api('/api/auth/me')
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setLoadingSession(false));
  }, []);

  if (loadingSession) return <div className="center-screen">Loading dashboard...</div>;
  if (!user) return <Login onLogin={setUser} />;
  return <Dashboard user={user} onLogout={() => setUser(null)} />;
}

function Login({ onLogin }) {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const data = await api('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(form)
      });
      onLogin(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-shell">
      <section className="login-panel">
        <div className="brand-mark">
          <Megaphone size={30} />
        </div>
        <h1>Announcement Control</h1>
        <p>Secure staff access for institute-wide classroom and batch movement broadcasts.</p>
        <form onSubmit={submit} className="form-grid">
          <label>
            Email
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          </label>
          <label>
            Password
            <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          </label>
          {error && <div className="error-banner">{error}</div>}
          <button className="primary-button" disabled={busy}>{busy ? 'Signing in...' : 'Sign in'}</button>
        </form>
      </section>
    </main>
  );
}

function Dashboard({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState('create');
  const [announcements, setAnnouncements] = useState([]);
  const [settings, setSettings] = useState(null);
  const [notice, setNotice] = useState('');

  async function loadData() {
    const [annData, settingsData] = await Promise.all([
      api('/api/announcements'),
      api('/api/settings')
    ]);
    setAnnouncements(annData.announcements);
    setSettings(settingsData.settings);
  }

  useEffect(() => {
    loadData().catch((err) => setNotice(err.message));
    const timer = setInterval(() => loadData().catch(() => {}), 10000);
    return () => clearInterval(timer);
  }, []);

  async function logout() {
    await api('/api/auth/logout', { method: 'POST' });
    onLogout();
  }

  const stats = useMemo(() => ({
    pending: announcements.filter((item) => item.status === 'pending').length,
    processing: announcements.filter((item) => item.status === 'processing').length,
    completed: announcements.filter((item) => item.status === 'completed').length,
    failed: announcements.filter((item) => item.status === 'failed').length
  }), [announcements]);

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <Megaphone />
          <div>
            <strong>Institute PA</strong>
            <span>Announcement System</span>
          </div>
        </div>
        <button className={activeTab === 'create' ? 'nav-active' : ''} onClick={() => setActiveTab('create')}><Bell size={18} /> New Announcement</button>
        <button className={activeTab === 'history' ? 'nav-active' : ''} onClick={() => setActiveTab('history')}><History size={18} /> History</button>
        <button className={activeTab === 'settings' ? 'nav-active' : ''} onClick={() => setActiveTab('settings')}><Settings size={18} /> Settings</button>
        <div className="user-box">
          <ShieldCheck size={18} />
          <div>
            <strong>{user.name}</strong>
            <span>{user.role}</span>
          </div>
        </div>
        <button className="logout-button" onClick={logout}><LogOut size={18} /> Logout</button>
      </aside>

      <section className="content">
        <header className="topbar">
          <div>
            <h1>{activeTab === 'create' ? 'Broadcast Queue' : activeTab === 'history' ? 'Announcement History' : 'Speech Configuration'}</h1>
            <p>Manage institute announcements for classrooms, floors, and batches.</p>
          </div>
          <div className="status-grid">
            <Stat label="Pending" value={stats.pending} tone="pending" />
            <Stat label="Processing" value={stats.processing} tone="processing" />
            <Stat label="Completed" value={stats.completed} tone="completed" />
            <Stat label="Failed" value={stats.failed} tone="failed" />
          </div>
        </header>

        {notice && <div className="error-banner">{notice}</div>}
        {activeTab === 'create' && <CreateAnnouncement onCreated={loadData} />}
        {activeTab === 'history' && <HistoryTable announcements={announcements} />}
        {activeTab === 'settings' && settings && <SettingsPanel settings={settings} user={user} onSaved={loadData} />}
      </section>
    </main>
  );
}

function Stat({ label, value, tone }) {
  return <div className={`stat ${tone}`}><span>{label}</span><strong>{value}</strong></div>;
}

function CreateAnnouncement({ onCreated }) {
  const [form, setForm] = useState({ batchNumber: '', batchTiming: '', classroomNumber: '', floorNumber: '' });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      await api('/api/announcements', { method: 'POST', body: JSON.stringify(form) });
      setForm({ batchNumber: '', batchTiming: '', classroomNumber: '', floorNumber: '' });
      setMessage('Announcement queued for playback.');
      await onCreated();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="workspace">
      <form className="announcement-form" onSubmit={submit}>
        <label>Batch Number<input value={form.batchNumber} onChange={(e) => setForm({ ...form, batchNumber: e.target.value })} placeholder="Example: A-12" required /></label>
        <label>Batch Timing<input value={form.batchTiming} onChange={(e) => setForm({ ...form, batchTiming: e.target.value })} placeholder="Example: 10:00 AM to 12:00 PM" required /></label>
        <label>Classroom Number<input value={form.classroomNumber} onChange={(e) => setForm({ ...form, classroomNumber: e.target.value })} placeholder="Example: 204" required /></label>
        <label>Floor Number<input value={form.floorNumber} onChange={(e) => setForm({ ...form, floorNumber: e.target.value })} placeholder="Example: Second" required /></label>
        <button className="primary-button" disabled={busy}><PlayCircle size={18} /> {busy ? 'Queueing...' : 'Queue Announcement'}</button>
        {message && <div className="inline-message">{message}</div>}
      </form>
      <div className="preview-panel">
        <Clock3 size={22} />
        <h2>Generated Message</h2>
        <p>
          Attention please. Students of batch {form.batchNumber || '[Batch]'}, scheduled for {form.batchTiming || '[Timing]'}, are requested to proceed to classroom number {form.classroomNumber || '[Classroom]'} on floor {form.floorNumber || '[Floor]'}. Please move in an orderly manner. Thank you.
        </p>
      </div>
    </section>
  );
}

function HistoryTable({ announcements }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Status</th>
            <th>Batch</th>
            <th>Classroom</th>
            <th>Created</th>
            <th>Processing</th>
            <th>Result</th>
          </tr>
        </thead>
        <tbody>
          {announcements.map((item) => (
            <tr key={item.id}>
              <td><span className={`pill ${item.status}`}>{item.status}</span></td>
              <td>{item.batchNumber}<small>{item.batchTiming}</small></td>
              <td>Room {item.classroomNumber}<small>Floor {item.floorNumber}</small></td>
              <td>{formatDate(item.createdAt)}</td>
              <td>{item.processingStartedAt ? formatDate(item.processingStartedAt) : '-'}</td>
              <td>{item.playbackResult || item.errorMessage || '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SettingsPanel({ settings, user, onSaved }) {
  const [form, setForm] = useState(settings);
  const [message, setMessage] = useState('');
  const disabled = user.role !== 'admin';

  async function submit(event) {
    event.preventDefault();
    setMessage('');
    try {
      await api('/api/settings', { method: 'PUT', body: JSON.stringify(form) });
      setMessage('Settings saved.');
      await onSaved();
    } catch (err) {
      setMessage(err.message);
    }
  }

  return (
    <form className="settings-form" onSubmit={submit}>
      <div className="settings-title"><SlidersHorizontal /><h2>Announcement Engine</h2></div>
      <label>Voice<input disabled={disabled} value={form.voice} onChange={(e) => setForm({ ...form, voice: e.target.value })} /></label>
      <label>Speech Rate<input disabled={disabled} value={form.speechRate} onChange={(e) => setForm({ ...form, speechRate: e.target.value })} /></label>
      <label>Playback Volume<input disabled={disabled} type="number" min="0" max="100" value={form.playbackVolume} onChange={(e) => setForm({ ...form, playbackVolume: Number(e.target.value) })} /></label>
      <label>Polling Interval Seconds<input disabled={disabled} type="number" min="2" max="300" value={form.pollingIntervalSeconds} onChange={(e) => setForm({ ...form, pollingIntervalSeconds: Number(e.target.value) })} /></label>
      <button className="primary-button" disabled={disabled}>Save Settings</button>
      {disabled && <div className="inline-message">Administrator role required to change settings.</div>}
      {message && <div className="inline-message">{message}</div>}
    </form>
  );
}

function formatDate(value) {
  return value ? new Date(value).toLocaleString() : '-';
}

createRoot(document.getElementById('root')).render(<App />);
