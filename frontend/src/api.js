const API_BASE = '/api';

async function request(path, options = {}) {
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
}

export const api = {
    // Auth
    register: (body) => request('/register', { method: 'POST', body: JSON.stringify(body) }),
    login: (body) => request('/login', { method: 'POST', body: JSON.stringify(body) }),

    // User
    getUser: (username) => request(`/users/${username}`),
    searchUsers: (q) => request(`/users/search?q=${encodeURIComponent(q)}`),

    // Tweets
    postTweet: (body) => request('/tweets', { method: 'POST', body: JSON.stringify(body) }),
    getUserTweets: (username) => request(`/users/${username}/tweets`),

    // Timeline
    homeTimeline: (userId) => request(`/timeline/${userId}`),

    // Follow
    followUser: (follower_id, followee_id) =>
        request('/follow', { method: 'POST', body: JSON.stringify({ follower_id, followee_id }) }),
    unfollowUser: (follower_id, followee_id) =>
        request('/follow', { method: 'DELETE', body: JSON.stringify({ follower_id, followee_id }) }),

    // Likes (COUNTER)
    likeTweet: (tweetId) => request(`/tweets/${tweetId}/like`, { method: 'POST' }),
    unlikeTweet: (tweetId) => request(`/tweets/${tweetId}/like`, { method: 'DELETE' }),
    getLikes: (tweetId) => request(`/tweets/${tweetId}/likes`),

    // Hashtags (bucketing)
    getTrending: () => request('/hashtags/trending').catch(() => []),
    getHashtagTweets: (tag, date) => request(`/hashtags/${tag}${date ? `?date=${date}` : ''}`),

    // Comments
    postComment: (tweetId, body) => request(`/tweets/${tweetId}/comments`, { method: 'POST', body: JSON.stringify(body) }),
    getComments: (tweetId) => request(`/tweets/${tweetId}/comments`),

    // Notifications
    getNotifications: () => request('/notifications').catch(() => []),

    // Health
    health: () => request('/health'),
};
