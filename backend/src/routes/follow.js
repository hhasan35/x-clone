const express = require('express');
const cassandra = require('cassandra-driver');
const { getClient } = require('../db');

const router = express.Router();

// POST /follow — {follower_id, followee_id} → 201
// Also backfills followee's recent tweets into follower's home_timeline
router.post('/follow', async (req, res) => {
    const { follower_id, followee_id } = req.body;
    if (!follower_id || !followee_id) {
        return res.status(400).json({ error: 'follower_id and followee_id required' });
    }
    if (follower_id === followee_id) {
        return res.status(400).json({ error: 'Cannot follow yourself' });
    }

    const db = await getClient();
    try {
        const followerId = cassandra.types.Uuid.fromString(follower_id);
        const followeeId = cassandra.types.Uuid.fromString(followee_id);
        const now = new Date();

        // 1. Write both relationship tables + update COUNTER stats
        await Promise.all([
            db.execute(
                'INSERT INTO following (user_id, followee_id, followed_at) VALUES (?, ?, ?)',
                [followerId, followeeId, now], { prepare: true }
            ),
            db.execute(
                'INSERT INTO followers (user_id, follower_id, followed_at) VALUES (?, ?, ?)',
                [followeeId, followerId, now], { prepare: true }
            ),
            db.execute(
                'UPDATE user_stats SET followers_count = followers_count + 1 WHERE user_id = ?',
                [followeeId], { prepare: true }
            ),
            db.execute(
                'UPDATE user_stats SET following_count = following_count + 1 WHERE user_id = ?',
                [followerId], { prepare: true }
            )
        ]);

        // 2. ─── BACKFILL ─────────────────────────────────────────────────────────
        // Get followee's author info (needed for denormalized timeline write)
        const userRes = await db.execute(
            'SELECT username, avatar_url FROM users WHERE user_id = ?',
            [followeeId], { prepare: true }
        );
        const authorUsername = userRes.rows[0]?.username || '';
        const authorAvatar = userRes.rows[0]?.avatar_url || '';

        // Get followee's last 50 tweets
        const tweetsRes = await db.execute(
            'SELECT tweet_id, content FROM tweets_by_user WHERE user_id = ? LIMIT 50',
            [followeeId], { prepare: true }
        );

        // Write each tweet into follower's home_timeline (denormalized)
        const backfillPromises = tweetsRes.rows.map(tweet =>
            db.execute(
                `INSERT INTO home_timeline
           (user_id, tweet_id, author_id, author_username, author_avatar, content)
         VALUES (?, ?, ?, ?, ?, ?)`,
                [followerId, tweet.tweet_id, followeeId, authorUsername, authorAvatar, tweet.content],
                { prepare: true }
            )
        );
        await Promise.all(backfillPromises);
        // ─────────────────────────────────────────────────────────────────────────

        res.status(201).json({
            message: 'Followed successfully',
            backfilled: tweetsRes.rows.length
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

// DELETE /follow — {follower_id, followee_id} → 200
router.delete('/follow', async (req, res) => {
    const { follower_id, followee_id } = req.body;
    if (!follower_id || !followee_id) {
        return res.status(400).json({ error: 'follower_id and followee_id required' });
    }

    const db = await getClient();
    try {
        const followerId = cassandra.types.Uuid.fromString(follower_id);
        const followeeId = cassandra.types.Uuid.fromString(followee_id);

        await Promise.all([
            db.execute(
                'DELETE FROM following WHERE user_id = ? AND followee_id = ?',
                [followerId, followeeId], { prepare: true }
            ),
            db.execute(
                'DELETE FROM followers WHERE user_id = ? AND follower_id = ?',
                [followeeId, followerId], { prepare: true }
            ),
            db.execute(
                'UPDATE user_stats SET followers_count = followers_count - 1 WHERE user_id = ?',
                [followeeId], { prepare: true }
            ),
            db.execute(
                'UPDATE user_stats SET following_count = following_count - 1 WHERE user_id = ?',
                [followerId], { prepare: true }
            )
        ]);

        res.json({ message: 'Unfollowed successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
