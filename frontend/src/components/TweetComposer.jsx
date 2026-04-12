import { useState } from 'react';
import Avatar from './Avatar';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

export default function TweetComposer({ onTweetPosted }) {
    const { user } = useAuth();
    const [content, setContent] = useState('');
    const [loading, setLoading] = useState(false);
    const remaining = 280 - content.length;

    const handlePost = async () => {
        if (!content.trim() || loading || !user?.user_id) return;
        setLoading(true);
        try {
            // POST /tweets — {user_id, content}
            const tweet = await api.postTweet({ user_id: user.user_id, content: content.trim() });
            setContent('');
            onTweetPosted?.(tweet);
        } catch (err) {
            alert(err.message);
        }
        setLoading(false);
    };

    const handleKey = (e) => {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handlePost();
    };

    return (
        <div className="composer">
            <Avatar name={user?.display_name || user?.username || '?'} size={48} />
            <div className="composer-right">
                <textarea
                    id="composer-input"
                    placeholder="What is happening?!"
                    value={content}
                    onChange={e => setContent(e.target.value)}
                    onKeyDown={handleKey}
                    maxLength={280}
                />
                <div className="composer-actions">
                    <div className="composer-tools">
                        {content.length > 0 && (
                            <span className="char-count" style={{
                                color: remaining < 20 ? (remaining < 0 ? 'var(--danger)' : '#ffc107') : 'var(--text-secondary)'
                            }}>
                                {remaining}
                            </span>
                        )}
                    </div>
                    <button
                        className="tweet-submit"
                        onClick={handlePost}
                        disabled={!content.trim() || remaining < 0 || loading}
                    >
                        {loading ? '...' : 'Post'}
                    </button>
                </div>
            </div>
        </div>
    );
}
