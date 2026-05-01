# 🏗️ System Architecture

## 1. High-Level Flow

[Cloud Scheduler]
        ↓
[Cloud Function: monitorAllSources]
        ↓
[Fetch Source Config (Firestore)]
        ↓
[Scraper Engine]
        ↓
[Hash Comparison]
        ↓
[Parser (Cheerio)]
        ↓
[Deduplication]
        ↓
[Firestore DB]
        ↓
[Admin Verification]
        ↓
[Trigger Function]
        ↓
[FCM Notification]
        ↓
[Flutter App]

---

## 2. Components

### 2.1 Scheduler
- Google Cloud Scheduler (runs every 10–15 mins)

### 2.2 Scraper Service
- Node.js
- Axios (HTTP requests)
- Cheerio (HTML parsing)

### 2.3 Database
- Firestore collections:
  - sources
  - opportunities
  - users

### 2.4 Notification Service
- Firebase Cloud Messaging (FCM)

### 2.5 Admin Panel
- Web dashboard (React / Flutter Web)

---

## 3. Database Schema

### sources
- id
- url
- scraperType
- lastHash
- lastChecked
- status

### opportunities
- id
- title
- officialUrl
- postedDate
- category
- state
- uniqueId
- verified
- createdAt

### users
- id
- preferences
- fcmToken
- notificationsEnabled

---

## 4. Key Algorithms

### Hash Detection
- Generate hash of HTML
- Compare with previous

### Deduplication
- uniqueId = hash(title + link)

---

## 5. Failure Handling

- Retry (3 attempts)
- Timeout handling
- Log errors in Firestore
- Alert admin on repeated failures

---

## 6. Scalability Strategy

- Batch FCM notifications
- Use Pub/Sub (future)
- Horizontal scaling of functions