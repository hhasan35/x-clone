const express = require('express');
const cassandra = require('cassandra-driver');
const { getClient } = require('../db');

const router = express.Router();

// Helper: extract hashtags from content
function extractHashtags(content) {
    const matches = content.match(/#([\w]+)/g) || [];
    return matches.map(h => h.slice(1).toLowerCase());
}

// Helper: today's date as DATE string (bucket)
function todayBucket() {
    return new Date().toISOString().split('T')[0]; // '2026-04-09'
}

// POST /tweets — {user_id, content} → 201, tweet_id
router.post('/tweets', async (req, res) => {
    const { user_id, content } = req.body;
    if (!user_id || !content) {
        return res.status(400).json({ error: 'user_id and content required' });
    }
    if (content.length > 280) {
        return res.status(400).json({ error: 'Content exceeds 280 characters' });
    }

    const db = await getClient();
    try {
        const userId = cassandra.types.Uuid.fromString(user_id);

        // Get user info (needed for denormalized writes)
        const userRes = await db.execute(
            'SELECT username, display_name, avatar_url FROM users WHERE user_id = ?',
            [userId], { prepare: true }
        );
        if (userRes.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }
        const user = userRes.rows[0];

        // Generate TIMEUUID (chronological, sortable)
        const tweetId = cassandra.types.TimeUuid.now();
        const now = new Date();
        const bucket = todayBucket();
        const hashtags = extractHashtags(content);

        // 1. Insert into tweets_by_user (user's own timeline)
        await db.execute(
            `INSERT INTO tweets_by_user (user_id, tweet_id, content) VALUES (?, ?, ?)`,
            [userId, tweetId, content], { prepare: true }
        );

        // 2. Update tweet count for user
        await db.execute(
            'UPDATE user_stats SET tweets_count = tweets_count + 1 WHERE user_id = ?',
            [userId], { prepare: true }
        );

        // 3. Fanout-on-write → write to all followers' home_timeline (denormalized)
        const followersRes = await db.execute(
            'SELECT follower_id FROM followers WHERE user_id = ?',
            [userId], { prepare: true }
        );

        const fanoutPromises = followersRes.rows.map(row =>
            db.execute(
                `INSERT INTO home_timeline
           (user_id, tweet_id, author_id, author_username, author_avatar, content)
         VALUES (?, ?, ?, ?, ?, ?)`,
                [row.follower_id, tweetId, userId, user.username, user.avatar_url || '', content],
                { prepare: true }
            )
        );
        // Also add to author's own home_timeline
        fanoutPromises.push(
            db.execute(
                `INSERT INTO home_timeline
           (user_id, tweet_id, author_id, author_username, author_avatar, content)
         VALUES (?, ?, ?, ?, ?, ?)`,
                [userId, tweetId, userId, user.username, user.avatar_url || '', content],
                { prepare: true }
            )
        );
        await Promise.all(fanoutPromises);

        // 4. Write to hashtag table (bucketing — hot partition prevention)
        for (const tag of hashtags) {
            await db.execute(
                `INSERT INTO tweets_by_hashtag (hashtag, bucket, tweet_id, user_id, username, content)
         VALUES (?, ?, ?, ?, ?, ?)`,
                [tag, bucket, tweetId, userId, user.username, content],
                { prepare: true }
            );
        }

        res.status(201).json({
            tweet_id: tweetId.toString(),
            user_id: userId.toString(),
            content,
            hashtags,
            created_at: now.toISOString()
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

// GET /users/:username/tweets — Kullanıcının son 20 tweet'i (DESC)
router.get('/users/:username/tweets', async (req, res) => {
    const db = await getClient();
    try {
        const uname = req.params.username.toLowerCase();
        const limit = parseInt(req.query.limit) || 20;

        // Lookup user_id from username
        const userRes = await db.execute(
            'SELECT user_id FROM users_by_username WHERE username = ?',
            [uname], { prepare: true }
        );
        if (userRes.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }
        const userId = userRes.rows[0].user_id;

        // Cursor-based pagination (Bonus C)
        let query = 'SELECT * FROM tweets_by_user WHERE user_id = ? LIMIT ?';
        const params = [userId, limit];

        const result = await db.execute(query, params, { prepare: true });

        const tweets = result.rows.map(t => ({
            tweet_id: t.tweet_id.toString(),
            user_id: userId.toString(),
            username: uname,
            content: t.content
        }));

        res.json(tweets);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
