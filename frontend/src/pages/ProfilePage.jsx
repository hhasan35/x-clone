import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Avatar from '../components/Avatar';
import TweetCard from '../components/TweetCard';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage() {
    const { username } = useParams();
    const { user: me } = useAuth();
    const navigate = useNavigate();
    const [profile, setProfile] = useState(null);
    const [tweets, setTweets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [following, setFollowing] = useState(false);
    const [followLoading, setFollowLoading] = useState(false);

    useEffect(() => {
        setLoading(true);
        api.getUser(username)
            .then(p => {
                setProfile(p);
                return api.getUserTweets(username);
            })
            .then(setTweets)
            .catch(console.error)
            .finally(() => setLoading(false));
    }, [username]);

    const handleFollow = async () => {
        if (followLoading || !me?.user_id || !profile?.user_id) return;
        setFollowLoading(true);
        try {
            if (following) {
                await api.unfollowUser(me.user_id, profile.user_id);
                setFollowing(false);
                setProfile(p => ({ ...p, followers_count: Math.max(0, (p.followers_count || 0) - 1) }));
            } else {
                await api.followUser(me.user_id, profile.user_id);
                setFollowing(true);
                setProfile(p => ({ ...p, followers_count: (p.followers_count || 0) + 1 }));
            }
        } catch (err) { alert(err.message); }
        setFollowLoading(false);
    };

    const isMe = me && profile && me.username === profile.username;

    if (loading) return <div className="loading-center"><div className="spinner" /></div>;
    if (!profile) return <div className="empty-state"><h3>User not found</h3></div>;

    return (
        <>
            <div className="feed-header" style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                <button onClick={() => navigate(-1)} style={{ color: 'var(--text-primary)', padding: '8px', borderRadius: '50%' }}>←</button>
                <div>
                    <div style={{ fontWeight: 800, fontSize: 20 }}>{profile.display_name || profile.username}</div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{profile.tweets_count || 0} posts</div>
                </div>
            </div>

            <div className="profile-banner" />

            <div className="profile-avatar-wrap">
                <Avatar name={profile.display_name || profile.username} size={80} url={profile.avatar_url} />
                {!isMe && (
                    <button
                        className={`follow-btn ${following ? 'following' : ''}`}
                        onClick={handleFollow}
                        disabled={followLoading}
                    >
                        {following ? 'Following' : 'Follow'}
                    </button>
                )}
            </div>

            <div className="profile-info">
                <div className="profile-name">{profile.display_name || profile.username}</div>
                <div className="profile-handle">@{profile.username}</div>
                {profile.bio && <div className="profile-bio">{profile.bio}</div>}
                <div className="profile-stats">
                    <div className="profile-stat"><strong>{profile.following_count || 0}</strong> <span>Following</span></div>
                    <div className="profile-stat"><strong>{profile.followers_count || 0}</strong> <span>Followers</span></div>
                </div>
            </div>

            <div className="feed-header">
                <div className="feed-header-inner">
                    <button className="feed-tab active">Posts</button>
                </div>
            </div>

            {tweets.length === 0 ? (
                <div className="empty-state">
                    <h3>No posts yet</h3>
                    <p>{isMe ? 'Post something!' : `@${username} hasn't posted yet.`}</p>
                </div>
            ) : (
                tweets.map((t, i) => (
                    <TweetCard
                        key={`${t.tweet_id}-${i}`}
                        tweet={{ ...t, author_username: profile.username, author_display_name: profile.display_name }}
                    />
                ))
            )}
        </>
    );
}
