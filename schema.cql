-- =============================================
-- X Clone — ScyllaDB Schema (Query-Driven Design)
-- =============================================

-- Keyspace
CREATE KEYSPACE IF NOT EXISTS xclone
  WITH replication = {'class': 'SimpleStrategy', 'replication_factor': 1};

USE xclone;

-- ─────────────────────────────────────────────
-- 1. USERS
-- Query: get user by user_id
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  user_id      UUID PRIMARY KEY,
  username     TEXT,
  display_name TEXT,
  bio          TEXT,
  avatar_url   TEXT,
  created_at   TIMESTAMP
);

-- Username → user_id lookup (unique check + login)
-- Query: get user by @username
CREATE TABLE IF NOT EXISTS users_by_username (
  username     TEXT PRIMARY KEY,
  user_id      UUID,
  display_name TEXT,
  bio          TEXT,
  avatar_url   TEXT,
  created_at   TIMESTAMP
);

-- Password hashes (separate table for security)
CREATE TABLE IF NOT EXISTS user_passwords (
  username      TEXT PRIMARY KEY,
  password_hash TEXT
);

-- ─────────────────────────────────────────────
-- Tweet Comments
-- Query: get all comments for a tweet (ASC = chronological)
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tweet_comments (
  tweet_id        TIMEUUID,
  comment_id      TIMEUUID,
  author_id       UUID,
  author_username TEXT,
  content         TEXT,
  created_at      TIMESTAMP,
  PRIMARY KEY ((tweet_id), comment_id)
) WITH CLUSTERING ORDER BY (comment_id ASC);

-- ─────────────────────────────────────────────
-- 2. USER TIMELINE (a user's own tweets)
-- Query: get latest N tweets FROM a user
-- TIMEUUID: automatically chronological, no need for separate timestamp
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tweets_by_user (
  user_id  UUID,
  tweet_id TIMEUUID,
  content  TEXT,
  PRIMARY KEY ((user_id), tweet_id)
) WITH CLUSTERING ORDER BY (tweet_id DESC);

-- ─────────────────────────────────────────────
-- 3. HOME TIMELINE (following feed — DENORMALIZED)
-- Query: get latest N tweets from people user follows
-- Fanout-on-write: new tweet is written to ALL followers' timelines
-- Denormalized: author info stored here → NO JOIN needed
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS home_timeline (
  user_id          UUID,        -- the follower (partition key)
  tweet_id         TIMEUUID,    -- clustering key — DESC = newest first
  author_id        UUID,        -- DENORMALIZED
  author_username  TEXT,        -- DENORMALIZED (no JOIN!)
  author_avatar    TEXT,        -- DENORMALIZED
  content          TEXT,
  PRIMARY KEY ((user_id), tweet_id)
) WITH CLUSTERING ORDER BY (tweet_id DESC);

-- ─────────────────────────────────────────────
-- 4. FOLLOWING (who does user X follow?)
-- Query: get all users that user_id follows
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS following (
  user_id     UUID,
  followee_id UUID,
  followed_at TIMESTAMP,
  PRIMARY KEY ((user_id), followee_id)
);

-- ─────────────────────────────────────────────
-- 5. FOLLOWERS (who follows user X? — for fanout)
-- Query: get all followers of user_id (needed for fanout-on-write)
-- Reverse relationship stored separately — no JOIN, no ALLOW FILTERING
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS followers (
  user_id     UUID,
  follower_id UUID,
  followed_at TIMESTAMP,
  PRIMARY KEY ((user_id), follower_id)
);

-- ─────────────────────────────────────────────
-- 6. HASHTAG TWEETS — BUCKETING (hot partition prevention!)
-- Problem: #nosql could have millions of tweets → one huge partition
-- Solution: compound partition key (hashtag, bucket/date)
--           Each day creates a new partition → bounded size
-- Query: get tweets for hashtag on a specific day
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tweets_by_hashtag (
  hashtag  TEXT,
  bucket   DATE,       -- daily bucket: '2026-04-09'
  tweet_id TIMEUUID,
  user_id  UUID,
  username TEXT,       -- DENORMALIZED
  content  TEXT,
  PRIMARY KEY ((hashtag, bucket), tweet_id)
) WITH CLUSTERING ORDER BY (tweet_id DESC);

-- ─────────────────────────────────────────────
-- 7. LIKE COUNTER (COUNTER table — MUST be separate!)
-- Why separate? ScyllaDB/Cassandra rule: a table with COUNTER columns
-- cannot contain non-counter, non-key columns.
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tweet_likes (
  tweet_id   TIMEUUID PRIMARY KEY,
  like_count COUNTER
);

-- ─────────────────────────────────────────────
-- 8. USER STATS COUNTER
-- Follower/following/tweet counts
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_stats (
  user_id         UUID PRIMARY KEY,
  followers_count COUNTER,
  following_count COUNTER,
  tweets_count    COUNTER
);
