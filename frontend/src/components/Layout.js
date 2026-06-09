import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NAV = [
  { to: '/', icon: '📊', en: 'Dashboard', ar: 'لوحة التحكم' },
  { to: '/clients', icon: '👥', en: 'Clients', ar: 'العملاء' },
  { to: '/quotations', icon: '📋', en: 'Quotations', ar: 'عروض الأسعار' },
];

export default function Layout({ children, lang, setLang }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const ar = lang === 'ar';

  return (
    <div className="layout" dir={ar ? 'rtl' : 'ltr'}>
      <aside className="sidebar">
        <div className="sidebar-brand">
          <h1>⚡ QBB</h1>
          <p>{ar ? 'منشئ عروض الأسعار بالذكاء الاصطناعي' : 'AI Quotation Builder'}</p>
        </div>
        <nav className="sidebar-nav">
          {NAV.map(n => (
            <NavLink key={n.to} to={n.to} end={n.to === '/'} className={({ isActive }) => 'nav-item' + (isActive ? ' active' : '')}>
              <span>{n.icon}</span>{ar ? n.ar : n.en}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="lang-toggle" style={{ marginBottom: 12 }}>
            <button className={'lang-btn' + (!ar ? ' active' : '')} onClick={() => setLang('en')}>EN</button>
            <button className={'lang-btn' + (ar ? ' active' : '')} onClick={() => setLang('ar')}>AR</button>
          </div>
          <div className="user-info">
            <div className="avatar">{user?.name?.[0]?.toUpperCase()}</div>
            <div>
              <div className="user-name">{user?.name}</div>
              <div className="user-email">{user?.email}</div>
            </div>
          </div>
          <button className="btn btn-secondary btn-sm" style={{ marginTop: 10, width: '100%' }}
            onClick={() => { logout(); navigate('/login'); }}>
            {ar ? 'تسجيل الخروج' : 'Logout'}
          </button>
        </div>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
