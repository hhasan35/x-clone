const express = require('express');
const cassandra = require('cassandra-driver');
const { getClient } = require('../db');

const router = express.Router();

// POST /tweets/:tweet_id/comments — {user_id, content}
router.post('/tweets/:tweet_id/comments', async (req, res) => {
    const { user_id, content } = req.body;
    const tweetIdStr = req.params.tweet_id;

    if (!user_id || !content) {
        return res.status(400).json({ error: 'user_id and content required' });
    }
    if (content.length > 280) {
        return res.status(400).json({ error: 'Comment exceeds 280 characters' });
    }

    const db = await getClient();
    try {
        const authorId = cassandra.types.Uuid.fromString(user_id);
        const tweetId = cassandra.types.TimeUuid.fromString(tweetIdStr);
        const commentId = cassandra.types.TimeUuid.now();
        const now = new Date();

        // Get author username
        const userRes = await db.execute(
            'SELECT username FROM users WHERE user_id = ?',
            [authorId], { prepare: true }
        );
        const authorUsername = userRes.rows[0]?.username || '';

        await db.execute(
            `INSERT INTO tweet_comments
         (tweet_id, comment_id, author_id, author_username, content, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
            [tweetId, commentId, authorId, authorUsername, content, now],
            { prepare: true }
        );

        res.status(201).json({
            comment_id: commentId.toString(),
            tweet_id: tweetIdStr,
            author_id: user_id,
            author_username: authorUsername,
            content,
            created_at: now.toISOString()
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

// GET /tweets/:tweet_id/comments — tüm yorumlar
router.get('/tweets/:tweet_id/comments', async (req, res) => {
    const db = await getClient();
    try {
        const tweetId = cassandra.types.TimeUuid.fromString(req.params.tweet_id);
        const limit = parseInt(req.query.limit) || 50;

        const result = await db.execute(
            'SELECT * FROM tweet_comments WHERE tweet_id = ? LIMIT ?',
            [tweetId, limit], { prepare: true }
        );

        const comments = result.rows.map(c => ({
            comment_id: c.comment_id.toString(),
            tweet_id: req.params.tweet_id,
            author_id: c.author_id ? c.author_id.toString() : null,
            author_username: c.author_username,
            content: c.content,
            created_at: c.created_at
        }));

        res.json(comments);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
