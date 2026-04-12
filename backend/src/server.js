const express = require('express');
const cors = require('cors');
const { connectWithRetry, applyMigration, getClient } = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

// ─── Routes ───────────────────────────────────
const usersRoutes = require('./routes/users');
const tweetsRoutes = require('./routes/tweets');
const followRoutes = require('./routes/follow');
const likesRoutes = require('./routes/likes');
const hashtagRoutes = require('./routes/hashtags');
const timelineRoutes = require('./routes/timeline');
const commentsRoutes = require('./routes/comments');

app.use('/', usersRoutes);
app.use('/', tweetsRoutes);
app.use('/', followRoutes);
app.use('/', likesRoutes);
app.use('/', hashtagRoutes);
app.use('/', timelineRoutes);
app.use('/', commentsRoutes);

// GET /health — ScyllaDB bağlantısını test et
app.get('/health', async (req, res) => {
    try {
        const db = await getClient();
        await db.execute("SELECT now() FROM system.local");
        res.json({ status: 'ok', database: 'ScyllaDB connected', timestamp: new Date().toISOString() });
    } catch (err) {
        res.status(503).json({ status: 'error', message: err.message });
    }
});

const PORT = process.env.PORT || 3000;

async function start() {
    console.log('Connecting to ScyllaDB...');
    const db = await connectWithRetry(20);
    console.log('Applying migration...');
    await applyMigration(db);

    // Reconnect with keyspace
    db.keyspace = 'xclone';

    app.listen(PORT, () => {
        console.log(`🚀 X Clone backend running on port ${PORT}`);
    });
}

start().catch(err => {
    console.error('Failed to start:', err.message);
    process.exit(1);
});
