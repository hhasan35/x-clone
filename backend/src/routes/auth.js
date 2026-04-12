const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { getClient } = require('../db');
const cassandra = require('cassandra-driver');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'xclone_secret';

// POST /api/auth/register
router.post('/register', async (req, res) => {
    const { username, password, display_name, bio } = req.body;
    if (!username || !password) return res.status(400).json({ error: 'username and password required' });

    const db = getClient();
    try {
        // Check if username taken
        const existing = await db.execute(
            'SELECT user_id FROM users_by_username WHERE username = ?',
            [username.toLowerCase()], { prepare: true }
        );
        if (existing.rows.length > 0) return res.status(409).json({ error: 'Username already taken' });

        const userId = cassandra.types.Uuid.fromString(uuidv4());
        const passwordHash = await bcrypt.hash(password, 10);
        const now = new Date();
        const uname = username.toLowerCase();
        const dname = display_name || username;

        // Insert into users
        await db.execute(
            `INSERT INTO users (user_id, username, display_name, bio, avatar_url, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
            [userId, uname, dname, bio || '', '', now],
            { prepare: true }
        );

        // Insert into users_by_username (lookup table)
        await db.execute(
            `INSERT INTO users_by_username (username, user_id, display_name, bio, avatar_url, password_hash, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [uname, userId, dname, bio || '', '', passwordHash, now],
            { prepare: true }
        );

        // Initialize user stats counters
        await db.execute(
            `UPDATE user_stats SET followers_count = followers_count + 0,
       following_count = following_count + 0,
       tweets_count = tweets_count + 0
       WHERE user_id = ?`,
            [userId], { prepare: true }
        );

        const token = jwt.sign({ userId: userId.toString(), username: uname, display_name: dname }, JWT_SECRET, { expiresIn: '7d' });
        res.status(201).json({ user: { user_id: userId, username: uname, display_name: dname }, token });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ error: 'username and password required' });

    const db = getClient();
    try {
        const result = await db.execute(
            'SELECT * FROM users_by_username WHERE username = ?',
            [username.toLowerCase()], { prepare: true }
        );
        if (result.rows.length === 0) return res.status(401).json({ error: 'Invalid credentials' });

        const user = result.rows[0];
        const valid = await bcrypt.compare(password, user.password_hash);
        if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

        const token = jwt.sign(
            { userId: user.user_id.toString(), username: user.username, display_name: user.display_name },
            JWT_SECRET, { expiresIn: '7d' }
        );
        res.json({
            user: { user_id: user.user_id, username: user.username, display_name: user.display_name, avatar_url: user.avatar_url, bio: user.bio },
            token
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
