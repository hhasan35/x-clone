-- =============================================
-- X Clone — ScyllaDB Schema (Query-Driven Design)
-- =============================================

-- Create keyspace with SimpleStrategy for dev
CREATE KEYSPACE IF NOT EXISTS xclone
  WITH replication = {'class': 'SimpleStrategy', 'replication_factor': 1};

USE xclone;

-- ─────────────────────────────────────────────
-- USERS
-- Query: get user by user_id
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  user_id     UUID,
  username    TEXT,
  display_name TEXT,
  bio         TEXT,
  avatar_url  TEXT,
  created_at  TIMESTAMP,
  PRIMARY KEY (user_id)
);

-- Query: get user by @username (login, profile URL)
CREATE TABLE IF NOT EXISTS users_by_username (
  username    TEXT,
  user_id     UUID,
  display_name TEXT,
  bio         TEXT,
  avatar_url  TEXT,
  password_hash TEXT,
  created_at  TIMESTAMP,
  PRIMARY KEY (username)
);

-- ─────────────────────────────────────────────
-- TWEETS
-- Query: get tweet by tweet_id
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tweets (
  tweet_id    UUID,
  user_id     UUID,
  username    TEXT,
  display_name TEXT,
  avatar_url  TEXT,
  content     TEXT,
  image_url   TEXT,
  hashtags    LIST<TEXT>,
  retweet_of  UUID,         -- NULL if original tweet
  created_at  TIMESTAMP,
  PRIMARY KEY (tweet_id)
);

-- ─────────────────────────────────────────────
-- HOME TIMELINE  (Denormalized — no JOIN!)
-- Query: get latest N tweets for user feed
-- Stores full tweet data + author info
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS home_timeline (
  user_id      UUID,
  tweet_created_at TIMESTAMP,
  tweet_id     UUID,
  author_id    UUID,
  author_username TEXT,
  author_display_name TEXT,
  author_avatar_url TEXT,
  content      TEXT,
  image_url    TEXT,
  hashtags     LIST<TEXT>,
  is_retweet   BOOLEAN,
  retweeted_by TEXT,
  PRIMARY KEY (user_id, tweet_created_at, tweet_id)
) WITH CLUSTERING ORDER BY (tweet_created_at DESC, tweet_id DESC);

-- ─────────────────────────────────────────────
-- USER TIMELINE
-- Query: get tweets posted by a specific user
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_timeline (
  user_id      UUID,
  tweet_created_at TIMESTAMP,
  tweet_id     UUID,
  content      TEXT,
  image_url    TEXT,
  hashtags     LIST<TEXT>,
  is_retweet   BOOLEAN,
  PRIMARY KEY (user_id, tweet_created_at, tweet_id)
) WITH CLUSTERING ORDER BY (tweet_created_at DESC, tweet_id DESC);

-- ─────────────────────────────────────────────
-- TWEET LIKES COUNT  (COUNTER table — separate!)
-- Reason: counter columns cannot be mixed with
-- non-counter, non-key columns in ScyllaDB
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tweet_like_counts (
  tweet_id UUID,
  likes_count COUNTER,
  retweet_count COUNTER,
  PRIMARY KEY (tweet_id)
);

-- ─────────────────────────────────────────────
-- USER STATS  (COUNTER table)
-- Query: get follower/following/tweet count
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_stats (
  user_id        UUID,
  followers_count COUNTER,
  following_count COUNTER,
  tweets_count    COUNTER,
  PRIMARY KEY (user_id)
);

-- ─────────────────────────────────────────────
-- USER LIKES  (did this user like this tweet?)
-- Query: check if user liked tweet; list user's likes
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_likes (
  user_id  UUID,
  tweet_id UUID,
  created_at TIMESTAMP,
  PRIMARY KEY (user_id, tweet_id)
);

-- ─────────────────────────────────────────────
-- FOLLOWERS / FOLLOWING
-- Query: who follows user X  /  who does X follow
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS followers (
  user_id     UUID,    -- the person being followed
  follower_id UUID,    -- the follower
  created_at  TIMESTAMP,
  PRIMARY KEY (user_id, follower_id)
);

CREATE TABLE IF NOT EXISTS following (
  user_id    UUID,    -- the person doing the following
  followee_id UUID,   -- who they follow
  created_at  TIMESTAMP,
  PRIMARY KEY (user_id, followee_id)
);

-- ─────────────────────────────────────────────
-- HASHTAG TWEETS  (Bucketing — hot partition fix!)
-- Problem: millions of tweets per tag → huge partition
-- Solution: bucket by week  (hashtag + YYYYWW)
-- Query: trending tweets for a hashtag
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS hashtag_tweets (
  hashtag    TEXT,
  bucket     TEXT,      -- e.g. '2024W15' (year + ISO week)
  created_at TIMESTAMP,
  tweet_id   UUID,
  user_id    UUID,
  username   TEXT,
  content    TEXT,
  PRIMARY KEY ((hashtag, bucket), created_at, tweet_id)
) WITH CLUSTERING ORDER BY (created_at DESC, tweet_id DESC);

-- ─────────────────────────────────────────────
-- TRENDING HASHTAGS  (COUNTER + bucketing)
-- Query: top hashtags this week
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS trending_hashtags (
  bucket  TEXT,       -- weekly bucket e.g. '2024W15'
  hashtag TEXT,
  tweet_count COUNTER,
  PRIMARY KEY (bucket, hashtag)
);

-- ─────────────────────────────────────────────
-- NOTIFICATIONS  (Bonus)
-- Query: get all notifications for a user
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notifications (
  user_id    UUID,
  created_at TIMESTAMP,
  notif_id   UUID,
  type       TEXT,     -- 'like', 'follow', 'mention', 'retweet'
  actor_id   UUID,
  actor_username TEXT,
  tweet_id   UUID,
  is_read    BOOLEAN,
  PRIMARY KEY (user_id, created_at, notif_id)
) WITH CLUSTERING ORDER BY (created_at DESC, notif_id DESC);

-- ─────────────────────────────────────────────
-- RETWEETS  (Bonus)
-- Query: has this user retweeted this tweet?
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS retweets (
  tweet_id  UUID,
  user_id   UUID,
  created_at TIMESTAMP,
  PRIMARY KEY (tweet_id, user_id)
);
