import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Avatar from './Avatar';

const XLogo = () => (
    <svg viewBox="0 0 24 24" aria-label="X" role="img">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.747l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
);

function NavIcon({ path }) {
    const icons = {
        home: <svg viewBox="0 0 24 24" fill="currentColor"><path d="M22.58 7.35l-9.98-5.66c-.37-.21-.82-.21-1.19 0L1.42 7.35c-.37.21-.6.6-.6 1.03v13.28c0 .65.52 1.17 1.17 1.17h6.08v-7.76h7.86v7.76h6.08c.65 0 1.17-.52 1.17-1.17V8.38c0-.43-.23-.82-.6-1.03z" /></svg>,
        explore: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></svg>,
        notifications: <svg viewBox="0 0 24 24" fill="currentColor"><path d="M11.996 2c-4.062 0-7.49 3.021-7.999 7.051L2.866 18H7.1c.463 2.282 2.481 4 4.896 4s4.432-1.718 4.896-4h4.236l-1.143-8.958C19.481 5.015 16.054 2 11.996 2zM9.171 18h5.658c-.412 1.166-1.512 2-2.829 2s-2.417-.834-2.829-2z" /></svg>,
        profile: <svg viewBox="0 0 24 24" fill="currentColor"><path d="M5.651 19h12.698c-.337-1.8-1.023-3.21-1.945-4.19C15.318 13.65 13.838 13 12 13s-3.317.65-4.404 1.81c-.922.98-1.608 2.39-1.945 4.19zm.486-5.56C7.627 11.85 9.648 11 12 11s4.373.85 5.863 2.44c1.477 1.58 2.366 3.8 2.632 6.46l.11 1.1H3.395l.11-1.1c.266-2.66 1.155-4.88 2.632-6.46zM12 4c-1.933 0-3.5 1.567-3.5 3.5S10.067 11 12 11s3.5-1.567 3.5-3.5S13.933 4 12 4zM6.5 7.5C6.5 4.462 8.962 2 12 2s5.5 2.462 5.5 5.5S15.038 13 12 13s-5.5-2.462-5.5-5.5z" /></svg>,
    };
    return icons[path] || null;
}

export default function Sidebar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => { logout(); navigate('/login'); };

    return (
        <nav className="sidebar">
            <div className="sidebar-logo">
                <XLogo />
            </div>
            <div className="sidebar-nav">
                {[
                    { to: '/home', label: 'Home', icon: 'home' },
                    { to: '/explore', label: 'Explore', icon: 'explore' },
                    { to: '/notifications', label: 'Notifications', icon: 'notifications' },
                    { to: user ? `/profile/${user.username}` : '/login', label: 'Profile', icon: 'profile' },
                ].map(item => (
                    <NavLink key={item.to} to={item.to} className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
                        <NavIcon path={item.icon} />
                        <span className="nav-label">{item.label}</span>
                    </NavLink>
                ))}
                <button className="post-btn" onClick={() => document.getElementById('composer-input')?.focus()}>
                    <span>Post</span>
                </button>
            </div>

            {user && (
                <div className="sidebar-user" onClick={handleLogout} title="Click to logout">
                    <Avatar name={user.display_name || user.username} size={40} />
                    <div className="sidebar-user-info">
                        <div className="sidebar-user-name">{user.display_name || user.username}</div>
                        <div className="sidebar-user-handle">@{user.username}</div>
                    </div>
                    <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18" style={{ color: 'var(--text-secondary)' }}>
                        <path d="M3 12c0-1.1.9-2 2-2s2 .9 2 2-.9 2-2 2-2-.9-2-2zm9 2c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm7 0c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2z" />
                    </svg>
                </div>
            )}
        </nav>
    );
}
