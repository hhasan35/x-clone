import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import Avatar from './Avatar';

export default function TrendsPanel() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [trending, setTrending] = useState([]);
    const [search, setSearch] = useState('');
    const [searchResults, setSearchResults] = useState([]);

    useEffect(() => {
        api.getTrending().then(setTrending).catch(() => { });
    }, []);

    useEffect(() => {
        if (!search.trim()) { setSearchResults([]); return; }
        const t = setTimeout(() => {
            api.searchUsers(search).then(setSearchResults).catch(() => { });
        }, 300);
        return () => clearTimeout(t);
    }, [search]);

    const handleFollow = async (e, u) => {
        e.stopPropagation();
        try { await api.followUser(u.user_id?.toString()); } catch { }
    };

    return (
        <aside className="trends-panel">
            <div className="search-box">
                <div className="search-wrap">
                    <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
                    </svg>
                    <input
                        type="text"
                        className="search-input"
                        placeholder="Search"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                    />
                </div>
                {searchResults.length > 0 && (
                    <div className="panel-card" style={{ marginTop: '8px' }}>
                        {searchResults.map(u => (
                            <div key={u.user_id} className="who-to-follow-item" style={{ cursor: 'pointer' }}
                                onClick={() => { navigate(`/profile/${u.username}`); setSearch(''); setSearchResults([]); }}>
                                <Avatar name={u.display_name || u.username} size={44} />
                                <div className="who-info">
                                    <div className="who-name">{u.display_name || u.username}</div>
                                    <div className="who-handle">@{u.username}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {trending.length > 0 && (
                <div className="panel-card">
                    <div className="panel-title">Trending</div>
                    {trending.slice(0, 8).map(t => (
                        <div key={t.hashtag} className="trend-item" onClick={() => navigate(`/explore?tag=${t.hashtag}`)}>
                            <div className="trend-category">Trending · #ScyllaDB</div>
                            <div className="trend-name">#{t.hashtag}</div>
                            <div className="trend-count">{t.count.toLocaleString()} posts</div>
                        </div>
                    ))}
                </div>
            )}

            {user && (
                <div className="panel-card">
                    <div className="panel-title">Who to follow</div>
                    <div className="who-to-follow-item">
                        <Avatar name="ScyllaDB" size={44} />
                        <div className="who-info">
                            <div className="who-name">ScyllaDB</div>
                            <div className="who-handle">@scylladb</div>
                        </div>
                        <button className="follow-btn">Follow</button>
                    </div>
                    <div className="who-to-follow-item">
                        <Avatar name="NoSQL Expert" size={44} />
                        <div className="who-info">
                            <div className="who-name">NoSQL Expert</div>
                            <div className="who-handle">@nosqldev</div>
                        </div>
                        <button className="follow-btn">Follow</button>
                    </div>
                </div>
            )}
        </aside>
    );
}
