import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

const XLogo = () => (
    <svg viewBox="0 0 24 24" style={{ width: '100%', height: '100%', fill: 'currentColor' }}>
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.747l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
);

export default function AuthPage() {
    const [view, setView] = useState('login');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [displayName, setDisplayName] = useState('');
    const [bio, setBio] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            if (view === 'register') {
                // POST /register — returns user object
                const user = await api.register({ username, display_name: displayName, password, bio });
                login(user);
                navigate('/home');
            } else {
                // POST /login — verifies password, returns user object
                const user = await api.login({ username, password });
                login(user);
                navigate('/home');
            }
        } catch (err) {
            setError(err.message);
        }
        setLoading(false);
    };

    const switchView = (v) => { setView(v); setError(''); setPassword(''); };

    return (
        <div className="auth-page">
            <div className="auth-left">
                <div style={{ width: 300, height: 300 }}>
                    <XLogo />
                </div>
            </div>
            <div className="auth-right">
                <div className="auth-title">Happening now</div>
                <form className="auth-form" onSubmit={handleSubmit}>
                    <h2>{view === 'login' ? 'Sign in to X' : 'Join X today'}</h2>
                    {error && <div className="error-msg">{error}</div>}

                    <div className="form-field">
                        <label>Username</label>
                        <input
                            className="form-input"
                            type="text"
                            value={username}
                            onChange={e => setUsername(e.target.value)}
                            placeholder="@username"
                            required
                            autoFocus
                        />
                    </div>

                    {view === 'register' && (
                        <div className="form-field">
                            <label>Display Name</label>
                            <input
                                className="form-input"
                                type="text"
                                value={displayName}
                                onChange={e => setDisplayName(e.target.value)}
                                placeholder="Your name"
                                required
                            />
                        </div>
                    )}

                    <div className="form-field">
                        <label>Password</label>
                        <input
                            className="form-input"
                            type="password"
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            placeholder={view === 'register' ? 'Min. 4 characters' : 'Your password'}
                            required
                            minLength={view === 'register' ? 4 : 1}
                        />
                    </div>

                    {view === 'register' && (
                        <div className="form-field">
                            <label>Bio (optional)</label>
                            <input
                                className="form-input"
                                type="text"
                                value={bio}
                                onChange={e => setBio(e.target.value)}
                                placeholder="Tell the world about yourself"
                            />
                        </div>
                    )}

                    <button type="submit" className="auth-submit" disabled={loading}>
                        {loading ? 'Please wait...' : (view === 'login' ? 'Sign in' : 'Create account')}
                    </button>

                    <p className="auth-toggle">
                        {view === 'login' ? (
                            <>Don't have an account? <span onClick={() => switchView('register')}>Sign up</span></>
                        ) : (
                            <>Already have an account? <span onClick={() => switchView('login')}>Sign in</span></>
                        )}
                    </p>
                </form>
            </div>
        </div>
    );
}
