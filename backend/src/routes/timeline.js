const express = require('express');
const cassandra = require('cassandra-driver');
const { getClient } = require('../db');

const router = express.Router();

// GET /timeline/:user_id — Home timeline (takip edilenlerin tweet'leri)
router.get('/timeline/:user_id', async (req, res) => {
    const db = await getClient();
    try {
        const userId = cassandra.types.Uuid.fromString(req.params.user_id);
        const limit = parseInt(req.query.limit) || 50;

        // Read from denormalized home_timeline — NO JOIN needed!
        // Author info was written at tweet-time (fanout-on-write)
        const result = await db.execute(
            'SELECT * FROM home_timeline WHERE user_id = ? LIMIT ?',
            [userId, limit], { prepare: true }
        );

        const tweets = await Promise.all(result.rows.map(async t => {
            // Get like count from COUNTER table
            const likesRes = await db.execute(
                'SELECT like_count FROM tweet_likes WHERE tweet_id = ?',
                [t.tweet_id], { prepare: true }
            );
            const likeCount = likesRes.rows.length > 0 ? Number(likesRes.rows[0].like_count) : 0;

            return {
                tweet_id: t.tweet_id.toString(),
                author_id: t.author_id ? t.author_id.toString() : null,
                author_username: t.author_username,
                author_avatar: t.author_avatar || '',
                content: t.content,
                like_count: likeCount
            };
        }));

        res.json(tweets);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
