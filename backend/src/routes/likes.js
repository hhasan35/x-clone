const express = require('express');
const cassandra = require('cassandra-driver');
const { getClient } = require('../db');

const router = express.Router();

// POST /tweets/:tweet_id/like — like_count COUNTER artır
router.post('/tweets/:tweet_id/like', async (req, res) => {
    const db = await getClient();
    try {
        const tweetId = cassandra.types.TimeUuid.fromString(req.params.tweet_id);

        // COUNTER UPDATE — atomic increment (ScyllaDB COUNTER table)
        await db.execute(
            'UPDATE tweet_likes SET like_count = like_count + 1 WHERE tweet_id = ?',
            [tweetId], { prepare: true }
        );

        res.status(201).json({ message: 'Liked', tweet_id: req.params.tweet_id });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

// GET /tweets/:tweet_id/likes — like sayısını döndür
router.get('/tweets/:tweet_id/likes', async (req, res) => {
    const db = await getClient();
    try {
        const tweetId = cassandra.types.TimeUuid.fromString(req.params.tweet_id);

        const result = await db.execute(
            'SELECT like_count FROM tweet_likes WHERE tweet_id = ?',
            [tweetId], { prepare: true }
        );

        const likeCount = result.rows.length > 0 ? Number(result.rows[0].like_count) : 0;
        res.json({ tweet_id: req.params.tweet_id, like_count: likeCount });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

// DELETE /tweets/:tweet_id/like — unlike
router.delete('/tweets/:tweet_id/like', async (req, res) => {
    const db = await getClient();
    try {
        const tweetId = cassandra.types.TimeUuid.fromString(req.params.tweet_id);

        await db.execute(
            'UPDATE tweet_likes SET like_count = like_count - 1 WHERE tweet_id = ?',
            [tweetId], { prepare: true }
        );

        res.json({ message: 'Unliked', tweet_id: req.params.tweet_id });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
