import { useState, useEffect, useCallback } from 'react';
import TweetComposer from '../components/TweetComposer';
import TweetCard from '../components/TweetCard';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

export default function HomePage() {
    const { user } = useAuth();
    const [tweets, setTweets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('for-you');

    const loadTimeline = useCallback(async () => {
        if (!user?.user_id) return;
        setLoading(true);
        try {
            // GET /timeline/:user_id — reads denormalized home_timeline table (no JOIN!)
            const data = await api.homeTimeline(user.user_id);
            setTweets(data || []);
        } catch (err) {
            console.error(err);
        }
        setLoading(false);
    }, [user]);

    useEffect(() => { loadTimeline(); }, [loadTimeline]);

    const handleTweetPosted = (newTweet) => {
        setTweets(prev => [{
            tweet_id: newTweet.tweet_id,
            author_username: user.username,
            author_display_name: user.display_name,
            author_avatar: user.avatar_url || '',
            content: newTweet.content,
            like_count: 0,
            liked_by_me: false
        }, ...prev]);
    };

    return (
        <>
            <div className="feed-header">
                <div className="feed-header-inner">
                    <button
                        className={`feed-tab${activeTab === 'for-you' ? ' active' : ''}`}
                        onClick={() => { setActiveTab('for-you'); loadTimeline(); }}
                    >
                        For you
                    </button>
                    <button
                        className={`feed-tab${activeTab === 'following' ? ' active' : ''}`}
                        onClick={() => setActiveTab('following')}
                    >
                        Following
                    </button>
                </div>
            </div>

            <TweetComposer onTweetPosted={handleTweetPosted} />

            {loading ? (
                <div className="loading-center"><div className="spinner" /></div>
            ) : tweets.length === 0 ? (
                <div className="empty-state">
                    <h3>Welcome to X!</h3>
                    <p>Post your first tweet or follow someone to see their tweets here.</p>
                </div>
            ) : (
                tweets.map((tweet, i) => (
                    <TweetCard
                        key={`${tweet.tweet_id}-${i}`}
                        tweet={tweet}
                        onLikeToggle={loadTimeline}
                    />
                ))
            )}
        </>
    );
}
