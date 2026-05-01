# 🧾 Product Requirements Document (PRD)

## 1. Product Overview
Prarambh is a real-time platform that monitors official government websites (UPSC, SSC, etc.), detects new opportunities, verifies them via admin, and notifies users instantly.

---

## 2. Problem Statement
Government job aspirants frequently miss important updates due to:
- Scattered information sources
- Delayed notifications
- Fake or duplicate listings

---

## 3. Solution
Build an automated system that:
- Continuously monitors official sources
- Detects new updates using hashing
- Extracts structured data
- Removes duplicates
- Notifies users in real-time after admin verification

---

## 4. Target Users
- Government job aspirants (UPSC, SSC, Banking, State)
- Students preparing for competitive exams

---

## 5. Core Features

### 5.1 Source Monitoring
- Configurable sources (Firestore collection)
- Scheduled scraping via cloud function

### 5.2 Change Detection
- Hash comparison (current vs previous HTML)

### 5.3 Data Extraction
- Parse HTML (Cheerio)
- Extract:
  - title
  - link
  - date

### 5.4 Deduplication
- Unique ID generation (hash of title + link)

### 5.5 Admin Verification
- Dashboard to approve/reject opportunities

### 5.6 Notifications
- Firebase Cloud Messaging (FCM)
- Target users based on preferences

### 5.7 User Preferences
- Categories (UPSC, SSC, Banking)
- States (All India, specific states)

---

## 6. Non-Functional Requirements

- Scalability: Support 100K+ users
- Reliability: Retry on failures
- Performance: < 2 min detection-to-notification time
- Security: Authenticated admin panel

---

## 7. Success Metrics

- Notification delivery rate > 90%
- Duplicate rate < 1%
- User retention rate
- Daily active users

---

## 8. Future Enhancements

- AI-based job recommendation
- Multi-language support
- Resume-based job matching