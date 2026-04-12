import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import TweetCard from '../components/TweetCard';
import { api } from '../api';

export default function ExplorePage() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const tagParam = searchParams.get('tag');
    const [trending, setTrending] = useState([]);
    const [tagTweets, setTagTweets] = useState([]);
    const [selectedTag, setSelectedTag] = useState(tagParam || '');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.getTrending().then(setTrending).catch(console.error).finally(() => setLoading(false));
    }, []);

    useEffect(() => {
        if (!selectedTag) { setTagTweets([]); return; }
        setLoading(true);
        api.getHashtagTweets(selectedTag).then(setTagTweets).catch(console.error).finally(() => setLoading(false));
    }, [selectedTag]);

    return (
        <>
            <div className="explore-header">
                {selectedTag ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <button onClick={() => setSelectedTag('')} style={{ color: 'var(--text-primary)' }}>←</button>
                        #{selectedTag}
                    </div>
                ) : 'Explore'}
            </div>

            {loading ? (
                <div className="loading-center"><div className="spinner" /></div>
            ) : selectedTag ? (
                tagTweets.length === 0 ? (
                    <div className="empty-state">
                        <h3>No tweets yet</h3>
                        <p>No tweets found for #{selectedTag} this week.</p>
                    </div>
                ) : (
                    tagTweets.map((t, i) => (
                        <div key={i} className="hashtag-card" style={{ padding: '12px 16px' }}>
                            <div style={{ fontWeight: 700 }}>@{t.username}</div>
                            <div style={{ color: 'var(--text-secondary)', fontSize: 14 }}>{t.content}</div>
                        </div>
                    ))
                )
            ) : (
                <>
                    <div style={{ padding: '16px', color: 'var(--text-secondary)', fontWeight: 600, fontSize: 13 }}>
                        TRENDING THIS WEEK
                    </div>
                    {trending.length === 0 ? (
                        <div className="empty-state">
                            <h3>No trends yet</h3>
                            <p>Post tweets with hashtags to see trending topics!</p>
                        </div>
                    ) : (
                        trending.map(t => (
                            <div key={t.hashtag} className="hashtag-card" onClick={() => setSelectedTag(t.hashtag)}>
                                <div className="hashtag-tag">#{t.hashtag}</div>
                                <div className="hashtag-count">{t.count.toLocaleString()} posts this week</div>
                            </div>
                        ))
                    )}
                </>
            )}
        </>
    );
}
