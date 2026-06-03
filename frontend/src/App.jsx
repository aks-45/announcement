import { useEffect, useState } from 'react';
import { getUser, clearAuth, setAuth } from './auth.js';
import { login, logout, me, createAnnouncement, fetchHistory, fetchSettings, updateSettings } from './api.js';
import LoginPage from './components/LoginPage.jsx';
import Dashboard from './components/Dashboard.jsx';
import HistoryTable from './components/HistoryTable.jsx';
import SettingsPanel from './components/SettingsPanel.jsx';
import Header from './components/Header.jsx';

const views = ['dashboard', 'history', 'settings'];

export default function App() {
  const [user, setUser] = useState(getUser());
  const [view, setView] = useState('dashboard');
  const [history, setHistory] = useState([]);
  const [settings, setSettings] = useState({});
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) {
      verifySession();
      return;
    }
    if (view === 'history') {
      loadHistory();
    }
    if (view === 'settings') {
      loadSettings();
    }
  }, [user, view]);

  const verifySession = async () => {
    setLoading(true);
    const result = await me();
    setLoading(false);
    if (result.error) {
      clearAuth();
      setUser(null);
      return;
    }
    setAuth(result.user);
    setUser(result.user);
  };

  const handleLogin = async (email, password) => {
    setLoading(true);
    setError('');
    const result = await login(email, password);
    setLoading(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setAuth(result.user);
    setUser(result.user);
    setView('dashboard');
  };

  const handleLogout = async () => {
    setLoading(true);
    await logout();
    setLoading(false);
    clearAuth();
    setUser(null);
    setView('dashboard');
    setHistory([]);
    setSettings({});
  };

  const loadHistory = async () => {
    setLoading(true);
    const result = await fetchHistory();
    setLoading(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setHistory(result.announcements || []);
  };

  const loadSettings = async () => {
    setLoading(true);
    const result = await fetchSettings();
    setLoading(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setSettings(result.settings || {});
  };

  const handleCreate = async (formData) => {
    setLoading(true);
    setError('');
    const result = await createAnnouncement(formData);
    setLoading(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setMessage('Announcement queued successfully.');
  };

  const handleSaveSettings = async (newSettings) => {
    setLoading(true);
    setError('');
    const result = await updateSettings(newSettings);
    setLoading(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setSettings(result.settings || {});
    setMessage('Settings updated successfully.');
  };

  if (!user) {
    return <LoginPage onLogin={handleLogin} error={error} loading={loading} />;
  }

  return (
    <div className="app-shell">
      <Header user={user} activeView={view} onChangeView={setView} onLogout={handleLogout} />
      <main className="page-shell">
        {error && <div className="alert alert-error">{error}</div>}
        {message && <div className="alert alert-success">{message}</div>}
        {view === 'dashboard' && <Dashboard onSubmit={handleCreate} loading={loading} />}
        {view === 'history' && <HistoryTable history={history} loading={loading} onRefresh={loadHistory} />}
        {view === 'settings' && <SettingsPanel settings={settings} onSave={handleSaveSettings} loading={loading} />}
      </main>
    </div>
  );
}
