import { useState, useEffect } from 'react';
import { api } from '../api';

export default function NotificationsPage() {
    const [notifs, setNotifs] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.getNotifications().then(setNotifs).catch(console.error).finally(() => setLoading(false));
    }, []);

    const icons = {
        like: (
            <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 21.638h-.014C9.403 21.59 1.95 14.856 1.95 8.478c0-3.064 2.525-5.754 5.403-5.754 2.29 0 3.83 1.58 4.646 2.73.814-1.148 2.354-2.73 4.645-2.73 2.88 0 5.404 2.69 5.404 5.755 0 6.376-7.454 13.11-10.036 13.157H12z" />
            </svg>
        ),
        follow: (
            <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M17.863 13.44c1.477 1.58 2.366 3.8 2.632 6.46l.11 1.1H3.395l.11-1.1c.266-2.66 1.155-4.88 2.632-6.46C7.627 11.85 9.648 11 12 11s4.373.85 5.863 2.44zM12 2C9.791 2 8 3.79 8 6s1.791 4 4 4 4-1.79 4-4-1.791-4-4-4z" />
            </svg>
        ),
        retweet: (
            <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M4.5 3.88l4.432 4.14-1.364 1.46L5.5 7.55V16c0 1.1.896 2 2 2H13v2H7.5c-2.209 0-4-1.79-4-4V7.55L1.432 9.48.068 8.02 4.5 3.88zM16.5 6H11V4h5.5c2.209 0 4 1.79 4 4v8.45l2.068-1.93 1.364 1.46-4.432 4.14-4.432-4.14 1.364-1.46 2.068 1.93V8c0-1.1-.896-2-2-2z" />
            </svg>
        ),
        mention: (
            <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10h5v-2h-5c-4.34 0-8-3.66-8-8s3.66-8 8-8 8 3.66 8 8v1.43c0 .79-.71 1.57-1.5 1.57s-1.5-.78-1.5-1.57V12c0-2.76-2.24-5-5-5s-5 2.24-5 5 2.24 5 5 5c1.38 0 2.64-.56 3.54-1.47.65.89 1.77 1.47 2.96 1.47 1.97 0 3.5-1.6 3.5-3.57V12c0-5.52-4.48-10-10-10zm0 13c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3z" />
            </svg>
        ),
    };

    const messages = {
        like: (n) => <><strong>@{n.actor_username}</strong> liked your post</>,
        follow: (n) => <><strong>@{n.actor_username}</strong> followed you</>,
        retweet: (n) => <><strong>@{n.actor_username}</strong> reposted your post</>,
        mention: (n) => <><strong>@{n.actor_username}</strong> mentioned you</>,
    };

    return (
        <>
            <div className="feed-header" style={{ padding: '16px', fontWeight: 800, fontSize: 20 }}>
                Notifications
            </div>
            {loading ? (
                <div className="loading-center"><div className="spinner" /></div>
            ) : notifs.length === 0 ? (
                <div className="empty-state">
                    <h3>Nothing to see here — yet</h3>
                    <p>From likes and follows to mentions, notifications will show up here.</p>
                </div>
            ) : (
                notifs.map((n, i) => (
                    <div key={i} className="notif-item">
                        <div className={`notif-icon ${n.type}`}>
                            {icons[n.type] || icons.mention}
                        </div>
                        <div className="notif-text">
                            {(messages[n.type] || messages.mention)(n)}
                        </div>
                    </div>
                ))
            )}
        </>
    );
}
