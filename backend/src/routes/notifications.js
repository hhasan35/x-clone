const express = require('express');
const cassandra = require('cassandra-driver');
const { getClient } = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();

// GET /api/notifications
router.get('/', auth, async (req, res) => {
    const db = getClient();
    try {
        const userId = cassandra.types.Uuid.fromString(req.user.userId);
        const result = await db.execute(
            'SELECT * FROM notifications WHERE user_id = ? LIMIT 50',
            [userId], { prepare: true }
        );
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT /api/notifications/read-all
router.put('/read-all', auth, async (req, res) => {
    res.json({ message: 'Marked as read' });
});

module.exports = router;
