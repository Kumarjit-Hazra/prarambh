# 🚀 Prarambh – Real-time Government Opportunity Intelligence Platform

A production-ready, full-stack platform that monitors official government websites (UPSC, SSC, Banking, etc.), detects new opportunities, verifies them through an admin panel, and notifies users instantly via push notifications.

---

## 📋 Table of Contents

- [Architecture Overview](#architecture-overview)
- [Tech Stack](#tech-stack)
- [Folder Structure](#folder-structure)
- [Setup & Installation](#setup--installation)
- [API Reference](#api-reference)
- [Database Schema](#database-schema)
- [Sample Data](#sample-data)
- [Configuration](#configuration)
- [How It Works](#how-it-works)

---

## 🏗️ Architecture Overview

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│  Cloud Scheduler │────▶│  Scraper Engine   │────▶│  Hash Compare   │
│  (node-cron)     │     │  (Axios)          │     │  (SHA-256)      │
└─────────────────┘     └──────────────────┘     └────────┬────────┘
                                                          │ changed?
                                                          ▼
                        ┌──────────────────┐     ┌─────────────────┐
                        │  Deduplication   │◀────│  HTML Parser    │
                        │  (hash check)    │     │  (Cheerio)      │
                        └────────┬─────────┘     └─────────────────┘
                                 │ new items
                                 ▼
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│  Flutter App    │◀────│  FCM Push        │◀────│  Admin Panel    │
│  (Mobile)       │     │  Notifications   │     │  (React)        │
└─────────────────┘     └──────────────────┘     └─────────────────┘
                                                          │
                                                          ▼
                                                 ┌─────────────────┐
                                                 │  Firestore DB   │
                                                 └─────────────────┘
```

---

## 🛠️ Tech Stack

| Component          | Technology                     |
|--------------------|--------------------------------|
| **Backend API**    | Node.js + Express              |
| **Database**       | Firebase Firestore             |
| **Scraper**        | Axios + Cheerio                |
| **Scheduler**      | node-cron (Cloud Scheduler)    |
| **Notifications**  | Firebase Cloud Messaging (FCM) |
| **Admin Panel**    | React + Vite                   |
| **Mobile App**     | Flutter                        |
| **Logging**        | Winston                        |

---

## 📂 Folder Structure

```
prarambh/
├── backend/
│   ├── config/
│   │   └── firebase.js          # Firebase Admin SDK initialization
│   ├── controllers/
│   │   ├── sourceController.js      # Source CRUD
│   │   ├── opportunityController.js # Opportunity CRUD + verification
│   │   ├── userController.js        # User management
│   │   └── scraperController.js     # Manual scrape triggers
│   ├── middleware/
│   │   ├── logger.js            # Winston logger + request logging
│   │   └── errorHandler.js      # Global error handling + AppError class
│   ├── models/
│   │   └── schemas.js           # Firestore collection schemas (JSDoc)
│   ├── routes/
│   │   ├── sourceRoutes.js
│   │   ├── opportunityRoutes.js
│   │   ├── userRoutes.js
│   │   └── scraperRoutes.js
│   ├── services/
│   │   ├── scraperService.js        # HTML fetching + hash comparison
│   │   ├── parserService.js         # Cheerio parsing (strategy pattern)
│   │   ├── deduplicationService.js  # Duplicate detection
│   │   ├── notificationService.js   # FCM push notifications
│   │   └── schedulerService.js      # Cron-based scheduler
│   ├── utils/
│   │   ├── hashUtils.js         # SHA-256 hashing functions
│   │   └── retryUtils.js        # Exponential backoff retry
│   ├── index.js                 # Express entry point
│   ├── package.json
│   ├── .env.example
│   └── sample-data.json         # Sample Firestore documents
│
├── admin_panel/                 # React + Vite admin dashboard
│   ├── src/
│   │   ├── components/          # Sidebar, StatsBar, Cards
│   │   ├── pages/               # Dashboard, Opportunities, Sources, Users
│   │   ├── services/            # API client (axios)
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css            # Design system
│   ├── index.html
│   └── package.json
│
├── frontend_flutter/            # Flutter mobile app
│   ├── lib/
│   │   ├── models/              # Opportunity model
│   │   ├── screens/             # Home, Detail, Preferences
│   │   ├── services/            # API client, Notifications
│   │   ├── widgets/             # OpportunityCard
│   │   └── main.dart
│   └── pubspec.yaml
│
├── Architecture.md
├── prd.md
└── README.md
```

---

## ⚡ Setup & Installation

### Prerequisites

- Node.js 18+
- Firebase project with Firestore enabled
- (Optional) Flutter SDK 3.2+

### 1. Backend

```bash
# Navigate to backend
cd backend

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Add your Firebase service account key
# Download from: Firebase Console → Project Settings → Service Accounts → Generate New Private Key
# Save as: backend/serviceAccountKey.json

# Start the server
npm run dev
```

The server starts at `http://localhost:3000` with the scheduler running every 15 minutes.

### 2. Admin Panel

```bash
# Navigate to admin panel
cd admin_panel

# Install dependencies
npm install

# Start dev server
npm run dev
```

Opens at `http://localhost:5173`. Ensure the backend is running at port 3000.

### 3. Flutter App

```bash
# Navigate to flutter project
cd frontend_flutter

# Get dependencies
flutter pub get

# Run on device/emulator
flutter run
```

> **Note**: Update the `baseUrl` in `lib/services/api_service.dart` to match your backend:
> - Android Emulator: `http://10.0.2.2:3000/api`
> - iOS Simulator: `http://localhost:3000/api`
> - Physical Device: Use your machine's local IP

---

## 📡 API Reference

### Sources

| Method | Endpoint              | Description            |
|--------|-----------------------|------------------------|
| GET    | `/api/sources`        | List all sources       |
| GET    | `/api/sources/:id`    | Get source by ID       |
| POST   | `/api/sources`        | Create a new source    |
| PUT    | `/api/sources/:id`    | Update a source        |
| DELETE | `/api/sources/:id`    | Delete a source        |

**Create Source Body:**
```json
{
  "name": "UPSC Active Examinations",
  "url": "https://www.upsc.gov.in/examinations/active-examinations",
  "scraperType": "upsc",
  "category": "UPSC",
  "state": "All India"
}
```

### Opportunities

| Method | Endpoint                           | Description                 |
|--------|------------------------------------|-----------------------------|
| GET    | `/api/opportunities`               | List with filters           |
| GET    | `/api/opportunities/:id`           | Get by ID                   |
| PATCH  | `/api/opportunities/:id/verify`    | Verify (triggers FCM)       |
| PATCH  | `/api/opportunities/:id/reject`    | Reject                      |
| DELETE | `/api/opportunities/:id`           | Delete                      |

**Query Params:** `?verified=unverified&category=UPSC&limit=50`

### Users

| Method | Endpoint                        | Description              |
|--------|---------------------------------|--------------------------|
| GET    | `/api/users`                    | List all users           |
| GET    | `/api/users/:id`                | Get user by ID           |
| POST   | `/api/users`                    | Register user            |
| PUT    | `/api/users/:id/preferences`    | Update preferences       |
| PUT    | `/api/users/:id/fcm-token`      | Update FCM token         |

**Register User Body:**
```json
{
  "name": "Rahul Sharma",
  "email": "rahul@example.com",
  "fcmToken": "...",
  "preferences": {
    "categories": ["UPSC", "SSC"],
    "states": ["All India"]
  }
}
```

### Scraper

| Method | Endpoint                    | Description                |
|--------|-----------------------------|----------------------------|
| POST   | `/api/scraper/run`          | Scrape all sources         |
| POST   | `/api/scraper/run/:sourceId`| Scrape single source       |

**Query:** `?wait=true` to block until scrape completes.

---

## 🗄️ Database Schema

### `sources` Collection

| Field        | Type      | Description                           |
|--------------|-----------|---------------------------------------|
| url          | string    | URL to scrape                         |
| scraperType  | string    | Parser strategy (generic/upsc/ssc)    |
| name         | string    | Human-readable name                   |
| category     | string    | Category tag                          |
| state        | string    | Geographic scope                      |
| lastHash     | string    | SHA-256 of last HTML                  |
| lastChecked  | timestamp | Last scrape attempt                   |
| status       | string    | active / inactive / error             |
| errorCount   | number    | Consecutive errors                    |

### `opportunities` Collection

| Field        | Type      | Description                           |
|--------------|-----------|---------------------------------------|
| title        | string    | Opportunity title                     |
| officialUrl  | string    | Direct link to posting                |
| postedDate   | string    | Date from source                      |
| category     | string    | UPSC / SSC / Banking / State          |
| state        | string    | All India or specific state           |
| uniqueId     | string    | SHA-256(title + link) – dedup key     |
| sourceId     | string    | Reference to source doc               |
| verified     | string    | unverified / verified / rejected      |
| verifiedAt   | timestamp | When admin acted                      |

### `users` Collection

| Field                | Type      | Description                    |
|----------------------|-----------|--------------------------------|
| name                 | string    | Display name                   |
| email                | string    | Email address                  |
| preferences.categories | array  | Category filters               |
| preferences.states    | array    | State/region filters           |
| fcmToken             | string    | FCM device token               |
| notificationsEnabled | boolean   | Notification opt-in            |

---

## 📊 Sample Data

See `backend/sample-data.json` for example Firestore documents including:
- 3 sample sources (UPSC, SSC, IBPS)
- 3 sample opportunities (verified, unverified, verified)
- 2 sample users with preferences

---

## ⚙️ Configuration

### Environment Variables (`backend/.env`)

| Variable                      | Description                        | Default            |
|-------------------------------|------------------------------------|--------------------|
| `PORT`                        | Server port                        | 3000               |
| `NODE_ENV`                    | Environment                        | development        |
| `GOOGLE_APPLICATION_CREDENTIALS` | Path to service account JSON   | ./serviceAccountKey.json |
| `FIREBASE_PROJECT_ID`        | Firebase project ID                | prarambh-demo      |
| `SCRAPER_CRON`               | Cron expression for scheduler      | */15 * * * *       |
| `LOG_LEVEL`                   | Winston log level                  | info               |

---

## 🔄 How It Works

1. **Scheduler** (node-cron) triggers every 15 minutes
2. **Scraper** fetches HTML from each active source via Axios
3. **Hash Compare** detects if page content changed (SHA-256)
4. **Parser** (Cheerio) extracts opportunities from changed pages
5. **Deduplication** checks `uniqueId = hash(title + link)` against Firestore
6. **Storage** saves new opportunities as `unverified` in Firestore
7. **Admin** reviews and verifies opportunities via the React dashboard
8. **Notification** – verification triggers FCM push to matching users
9. **Flutter App** displays verified opportunities and receives push notifications

### Error Handling

- **Retry**: 3 attempts with exponential backoff for network requests
- **Logging**: Winston logs to console + file (error.log + combined.log)
- **Error tracking**: Failed scrapes logged to `error_logs` collection
- **Graceful shutdown**: SIGTERM/SIGINT handling with server drain
- **Global error handler**: All uncaught errors return structured JSON

---

## 📜 License

MIT
# prarambh
