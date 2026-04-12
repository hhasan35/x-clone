import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Avatar from './Avatar';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

function formatTime(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    const now = new Date();
    const diff = (now - d) / 1000;
    if (diff < 60) return `${Math.floor(diff)}s`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function renderContent(content) {
    if (!content) return null;
    return content.split(/(\s+)/).map((word, i) => {
        if (word.startsWith('#')) return <span key={i} className="hashtag">{word}</span>;
        if (word.startsWith('@')) return <span key={i} style={{ color: 'var(--accent)' }}>{word}</span>;
        return word;
    });
}

export default function TweetCard({ tweet, onLikeToggle }) {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [liked, setLiked] = useState(tweet.liked_by_me || false);
    const [likeCount, setLikeCount] = useState(Number(tweet.like_count) || 0);
    const [likeLoading, setLikeLoading] = useState(false);
    const [showComments, setShowComments] = useState(false);
    const [comments, setComments] = useState([]);
    const [commentBody, setCommentBody] = useState('');
    const [commentLoading, setCommentLoading] = useState(false);

    const authorUsername = tweet.author_username || tweet.username || '';
    const authorName = tweet.author_display_name || tweet.display_name || authorUsername;
    const authorAvatar = tweet.author_avatar || tweet.avatar_url || '';

    const handleLike = async (e) => {
        e.stopPropagation();
        if (likeLoading || !tweet.tweet_id) return;
        setLikeLoading(true);
        try {
            if (liked) {
                await api.unlikeTweet(tweet.tweet_id.toString());
                setLiked(false);
                setLikeCount(c => Math.max(0, c - 1));
            } else {
                await api.likeTweet(tweet.tweet_id.toString());
                setLiked(true);
                setLikeCount(c => c + 1);
            }
        } catch { /* ignore */ }
        setLikeLoading(false);
    };

    const toggleComments = async (e) => {
        e.stopPropagation();
        if (!showComments) {
            try {
                const res = await api.getComments(tweet.tweet_id);
                setComments(res || []);
            } catch { }
        }
        setShowComments(!showComments);
    };

    const handlePostComment = async (e) => {
        e.preventDefault();
        if (!commentBody.trim() || commentLoading || !user) return;
        setCommentLoading(true);
        try {
            const newComment = await api.postComment(tweet.tweet_id, {
                user_id: user.user_id,
                content: commentBody.trim()
            });
            setComments([...comments, newComment]);
            setCommentBody('');
        } catch (err) {
            alert(err.message);
        }
        setCommentLoading(false);
    };

    return (
        <article
            className="tweet-card"
            onClick={() => authorUsername && navigate(`/profile/${authorUsername}`)}
            style={{ display: 'flex', flexDirection: 'column' }}
        >
            <div style={{ display: 'flex' }}>
                <Avatar name={authorName} size={48} url={authorAvatar} />
                <div className="tweet-body" style={{ flex: 1 }}>
                    <div className="tweet-header">
                        <div className="tweet-author">
                            <span
                                className="tweet-author-name"
                                onClick={e => { e.stopPropagation(); if (authorUsername) navigate(`/profile/${authorUsername}`); }}
                            >
                                {authorName}
                            </span>
                            <span className="tweet-author-handle">@{authorUsername}</span>
                        </div>
                    </div>
                    <div className="tweet-content">{renderContent(tweet.content)}</div>

                    <div className="tweet-actions">
                        {/* Reply */}
                        <button className="action-btn" onClick={toggleComments}>
                            <svg viewBox="0 0 24 24" fill="none" stroke={showComments ? 'var(--accent)' : 'currentColor'} strokeWidth="1.5">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 20.25c4.97 0 9-3.694 9-8.25s-4.03-8.25-9-8.25S3 7.444 3 12c0 2.104.859 4.023 2.273 5.48.432.447.74 1.04.586 1.641a4.483 4.483 0 01-.923 1.785A5.969 5.969 0 006 21c1.282 0 2.47-.402 3.445-1.087.81.22 1.668.337 2.555.337z" />
                            </svg>
                        </button>

                        {/* Retweet placeholder */}
                        <button className="action-btn" onClick={e => e.stopPropagation()}>
                            <svg viewBox="0 0 24 24" fill="currentColor">
                                <path d="M4.5 3.88l4.432 4.14-1.364 1.46L5.5 7.55V16c0 1.1.896 2 2 2H13v2H7.5c-2.209 0-4-1.79-4-4V7.55L1.432 9.48.068 8.02 4.5 3.88zM16.5 6H11V4h5.5c2.209 0 4 1.79 4 4v8.45l2.068-1.93 1.364 1.46-4.432 4.14-4.432-4.14 1.364-1.46 2.068 1.93V8c0-1.1-.896-2-2-2z" />
                            </svg>
                        </button>

                        {/* Like */}
                        <button
                            className={`action-btn ${liked ? 'liked' : ''}`}
                            onClick={handleLike}
                            disabled={likeLoading}
                        >
                            <svg viewBox="0 0 24 24" fill={liked ? 'currentColor' : 'none'} stroke={liked ? 'none' : 'currentColor'} strokeWidth="1.5">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
                            </svg>
                            {likeCount > 0 && likeCount}
                        </button>

                        {/* Views placeholder */}
                        <button className="action-btn" onClick={e => e.stopPropagation()}>
                            <svg viewBox="0 0 24 24" fill="currentColor">
                                <path d="M8.75 21V3h2v18h-2zM18 21V8.5h2V21h-2zM4 21l.004-10h2L6 21H4zm9.248 0v-7h2v7h-2z" />
                            </svg>
                        </button>
                    </div>
                </div>
            </div>

            {/* Comments Section */}
            {showComments && (
                <div className="comments-section" onClick={e => e.stopPropagation()} style={{ marginLeft: '50px', marginTop: '10px', borderTop: '1px solid var(--border)', paddingTop: '10px' }}>
                    {comments.map((c, i) => (
                        <div key={c.comment_id || i} style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                            <Avatar name={c.author_username} size={32} />
                            <div style={{ flex: 1, backgroundColor: 'var(--bg-secondary)', padding: '8px 12px', borderRadius: '12px' }}>
                                <div style={{ fontWeight: 'bold', fontSize: '0.9rem', marginBottom: '4px' }}>@{c.author_username}</div>
                                <div style={{ fontSize: '0.9rem' }}>{renderContent(c.content)}</div>
                            </div>
                        </div>
                    ))}

                    <form onSubmit={handlePostComment} style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                        <input
                            type="text"
                            value={commentBody}
                            onChange={e => setCommentBody(e.target.value)}
                            placeholder="Post your reply"
                            style={{ flex: 1, padding: '8px 12px', borderRadius: '20px', backgroundColor: 'transparent', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
                        />
                        <button type="submit" disabled={!commentBody.trim() || commentLoading} className="tweet-submit" style={{ padding: '0 16px', fontSize: '0.95rem' }}>
                            Reply
                        </button>
                    </form>
                </div>
            )}
        </article>
    );
}
