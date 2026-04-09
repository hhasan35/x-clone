# X Clone with ScyllaDB

Öğrenci: Hasan Bingöl
Okul No: 23080410026

---

X (Twitter) clone backend built with **Node.js + Express** and **ScyllaDB**, showcasing query-driven schema design, denormalization, bucketing, and counter tables.

## 🚀 Hızlı Başlangıç

```bash
git clone <repo-url>
cd x-clone
docker compose up -d --build
```

ScyllaDB ~30 saniye açılır, sistem en geç **60 saniyede** hazır olur.

**Test:**
```bash
curl http://localhost:3000/health
```

## 📡 API Endpoint Listesi

### Health
```bash
GET /health
```

### Users
```bash
# Kayıt
curl -X POST http://localhost:3000/register \
  -H "Content-Type: application/json" \
  -d '{"username":"alice","display_name":"Alice Yilmaz","bio":"ScyllaDB fan"}'

# Profil
curl http://localhost:3000/users/alice
```

### Tweets
```bash
# Tweet at
curl -X POST http://localhost:3000/tweets \
  -H "Content-Type: application/json" \
  -d '{"user_id":"<USER_ID>","content":"Merhaba dünya! #scylladb #nosql"}'

# Kullanıcının tweet'leri
curl http://localhost:3000/users/alice/tweets
```

### Timeline
```bash
# Home timeline (takip edilenlerin tweet'leri — denormalize)
curl http://localhost:3000/timeline/<USER_ID>
```

### Follow
```bash
# Takip et
curl -X POST http://localhost:3000/follow \
  -H "Content-Type: application/json" \
  -d '{"follower_id":"<USER1_ID>","followee_id":"<USER2_ID>"}'
```

### Likes (COUNTER)
```bash
# Beğen (COUNTER artar)
curl -X POST http://localhost:3000/tweets/<TWEET_ID>/like

# Like sayısı
curl http://localhost:3000/tweets/<TWEET_ID>/likes

# Beğeniyi geri al
curl -X DELETE http://localhost:3000/tweets/<TWEET_ID>/like
```

### Hashtags (Bucketing)
```bash
# Bugünün hashtag tweet'leri
curl http://localhost:3000/hashtags/scylladb

# Belirli gün
curl "http://localhost:3000/hashtags/scylladb?date=2026-04-09"
```

## 🗄️ ScyllaDB Şema Açıklaması

Şema `schema.cql` dosyasında tanımlıdır. Backend ilk kalkışta migration'ı otomatik uygular.

| Tablo | Partition Key | Clustering Key | Amaç |
|-------|--------------|----------------|------|
| `users` | `user_id` | — | Kullanıcı profilleri |
| `users_by_username` | `username` | — | @kullanıcı ile hızlı arama |
| `tweets_by_user` | `user_id` | `tweet_id DESC` | Kullanıcının kendi tweet'leri |
| `home_timeline` | `user_id` | `tweet_id DESC` | Takip edilen feed (denormalize) |
| `following` | `user_id` | `followee_id` | Kim kimi takip ediyor |
| `followers` | `user_id` | `follower_id` | Fanout için ters ilişki |
| `tweets_by_hashtag` | `(hashtag, bucket)` | `tweet_id DESC` | **Bucketing** — hot partition önleme |
| `tweet_likes` | `tweet_id` | — | **COUNTER** tablo — atomik like sayacı |
| `user_stats` | `user_id` | — | **COUNTER** — follower/tweet sayıları |

### Temel Tasarım Kararları

**Denormalizasyon:** `home_timeline` tablosunda yazar bilgisi (`author_username`, `author_avatar`) saklanır. JOIN yapılmaz — fanout-on-write pattern'i.

**Bucketing:** `tweets_by_hashtag` tablosu `(hashtag, bucket)` compound partition key kullanır. `bucket = DATE` (günlük). Böylece viral bir hashtag tüm sistemi çökertemez.

**COUNTER:** ScyllaDB kuralı gereği, `tweet_likes` ve `user_stats` tabloları ayrıdır — COUNTER sütunları başka tip sütunlarla aynı tabloda bulunamaz.

**TIMEUUID:** Tweet ID olarak `TIMEUUID` kullanılır. Hem benzersiz hem de kronolojik sıralıdır — ayrı bir `created_at` sütununa gerek yoktur.

## 🛠️ Tech Stack

| Katman | Teknoloji |
|--------|-----------|
| Database | ScyllaDB (scylladb/scylla:latest) |
| Backend | Node.js 20 + Express |
| DB Driver | cassandra-driver |
| Konteyner | Docker + Docker Compose |
| Frontend | React + Vite (bonus) |

## 🐳 Servisler

| Servis | Port | Açıklama |
|--------|------|----------|
| ScyllaDB | 9042 | Tek node cluster |
| Backend | 3000 | REST API |
| Frontend | 5173 | React SPA (bonus) |
