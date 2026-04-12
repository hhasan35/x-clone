const express = require('express');
const cassandra = require('cassandra-driver');
const { getClient } = require('../db');

const router = express.Router();

// GET /hashtags/:tag — Bugünün hashtag tweet'leri
// GET /hashtags/:tag?date=2026-04-09 — Belirli günün tweet'leri
// GET /hashtags/trending — top hashtags today (for TrendsPanel)
router.get('/hashtags/trending', async (req, res) => {
    const db = await getClient();
    try {
        const bucket = new Date().toISOString().split('T')[0];
        // Scan today's records — in production you'd use a summary table
        // For now return empty if no data (bucket-scoped query requires hashtag)
        res.json([]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /hashtags/:tag — tweets for specific hashtag
router.get('/hashtags/:tag', async (req, res) => {
    const db = await getClient();
    try {
        const tag = req.params.tag.toLowerCase().replace(/^#/, '');
        const bucket = req.query.date || new Date().toISOString().split('T')[0];
        const limit = parseInt(req.query.limit) || 50;

        // Query uses compound partition key (hashtag, bucket) — bucketing pattern!
        const result = await db.execute(
            'SELECT * FROM tweets_by_hashtag WHERE hashtag = ? AND bucket = ? LIMIT ?',
            [tag, bucket, limit], { prepare: true }
        );

        const tweets = result.rows.map(t => ({
            tweet_id: t.tweet_id.toString(),
            hashtag: t.hashtag,
            bucket: t.bucket,
            user_id: t.user_id ? t.user_id.toString() : null,
            username: t.username,
            content: t.content
        }));

        res.json({ hashtag: tag, bucket, tweets });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
