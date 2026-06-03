export default function Header({ user, activeView, onChangeView, onLogout }) {
  return (
    <header className="topbar">
      <div>
        <h1>Institute Announcement Dashboard</h1>
        <p className="subtitle">Authorized staff portal for classroom movement and batch broadcast</p>
      </div>
      <nav className="nav-links">
        <button className={activeView === 'dashboard' ? 'active' : ''} onClick={() => onChangeView('dashboard')}>
          Dashboard
        </button>
        <button className={activeView === 'history' ? 'active' : ''} onClick={() => onChangeView('history')}>
          History
        </button>
        <button className={activeView === 'settings' ? 'active' : ''} onClick={() => onChangeView('settings')}>
          Settings
        </button>
      </nav>
      <div className="user-panel">
        <span>{user.email}</span>
        <button className="ghost" onClick={onLogout}>Logout</button>
      </div>
    </header>
  );
}
