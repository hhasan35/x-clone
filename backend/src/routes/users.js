const express = require('express');
const cassandra = require('cassandra-driver');
const bcrypt = require('bcryptjs');
const { getClient } = require('../db');

const router = express.Router();

// POST /register — {username, display_name, password, bio?} → 201, user_id
router.post('/register', async (req, res) => {
    const { username, display_name, password, bio = '' } = req.body;
    if (!username || !display_name || !password) {
        return res.status(400).json({ error: 'username, display_name and password required' });
    }
    if (password.length < 4) {
        return res.status(400).json({ error: 'Password must be at least 4 characters' });
    }

    const db = await getClient();
    try {
        // Check username unique
        const existing = await db.execute(
            'SELECT user_id FROM users_by_username WHERE username = ?',
            [username.toLowerCase()], { prepare: true }
        );
        if (existing.rows.length > 0) {
            return res.status(409).json({ error: 'Username already taken' });
        }

        const userId = cassandra.types.Uuid.random();
        const now = new Date();
        const uname = username.toLowerCase();
        const passwordHash = await bcrypt.hash(password, 10);

        await Promise.all([
            db.execute(
                `INSERT INTO users (user_id, username, display_name, bio, avatar_url, created_at)
         VALUES (?, ?, ?, ?, '', ?)`,
                [userId, uname, display_name, bio, now], { prepare: true }
            ),
            db.execute(
                `INSERT INTO users_by_username (username, user_id, display_name, bio, avatar_url, created_at)
         VALUES (?, ?, ?, ?, '', ?)`,
                [uname, userId, display_name, bio, now], { prepare: true }
            ),
            db.execute(
                'INSERT INTO user_passwords (username, password_hash) VALUES (?, ?)',
                [uname, passwordHash], { prepare: true }
            )
        ]);

        res.status(201).json({
            user_id: userId.toString(),
            username: uname,
            display_name,
            bio,
            created_at: now.toISOString()
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

// POST /login — {username, password} → 200, user object
router.post('/login', async (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
        return res.status(400).json({ error: 'username and password required' });
    }

    const db = await getClient();
    try {
        const uname = username.toLowerCase();

        // Get password hash
        const pwRes = await db.execute(
            'SELECT password_hash FROM user_passwords WHERE username = ?',
            [uname], { prepare: true }
        );
        if (pwRes.rows.length === 0) {
            return res.status(401).json({ error: 'Invalid username or password' });
        }

        const valid = await bcrypt.compare(password, pwRes.rows[0].password_hash);
        if (!valid) {
            return res.status(401).json({ error: 'Invalid username or password' });
        }

        // Fetch user profile
        const userRes = await db.execute(
            'SELECT * FROM users_by_username WHERE username = ?',
            [uname], { prepare: true }
        );
        if (userRes.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }
        const user = userRes.rows[0];

        // Get stats
        const statsRes = await db.execute(
            'SELECT * FROM user_stats WHERE user_id = ?',
            [user.user_id], { prepare: true }
        );
        const stats = statsRes.rows[0] || {};

        res.json({
            user_id: user.user_id.toString(),
            username: user.username,
            display_name: user.display_name,
            bio: user.bio || '',
            avatar_url: user.avatar_url || '',
            followers_count: Number(stats.followers_count) || 0,
            following_count: Number(stats.following_count) || 0,
            tweets_count: Number(stats.tweets_count) || 0
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

// GET /users/search?q= — kullanıcı ara (TrendsPanel için)
router.get('/users/search', async (req, res) => {
    const q = (req.query.q || '').toLowerCase().trim();
    if (!q) return res.json([]);
    const db = await getClient();
    try {
        const result = await db.execute(
            'SELECT username, user_id, display_name, bio FROM users_by_username WHERE username = ?',
            [q], { prepare: true }
        );
        res.json(result.rows.map(u => ({
            user_id: u.user_id.toString(),
            username: u.username,
            display_name: u.display_name,
            bio: u.bio || ''
        })));
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /users/:username — Kullanıcı profili
router.get('/users/:username', async (req, res) => {
    const db = await getClient();
    try {
        const uname = req.params.username.toLowerCase();
        const userRes = await db.execute(
            'SELECT * FROM users_by_username WHERE username = ?',
            [uname], { prepare: true }
        );
        if (userRes.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }
        const user = userRes.rows[0];

        const statsRes = await db.execute(
            'SELECT * FROM user_stats WHERE user_id = ?',
            [user.user_id], { prepare: true }
        );
        const stats = statsRes.rows[0] || {};

        res.json({
            user_id: user.user_id.toString(),
            username: user.username,
            display_name: user.display_name,
            bio: user.bio || '',
            avatar_url: user.avatar_url || '',
            followers_count: Number(stats.followers_count) || 0,
            following_count: Number(stats.following_count) || 0,
            tweets_count: Number(stats.tweets_count) || 0,
            created_at: user.created_at
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
