/**
 * Firestore Collection Schemas
 *
 * Documents the structure of each Firestore collection.
 * These are not enforced by Firestore (it's schemaless),
 * but serve as the single source of truth for data shapes.
 */

/**
 * Collection: "sources"
 *
 * Represents a government website to monitor for new opportunities.
 *
 * @typedef {Object} Source
 * @property {string} id - Auto-generated Firestore document ID
 * @property {string} url - The URL to scrape
 * @property {string} scraperType - Parser strategy identifier (e.g., 'generic', 'upsc', 'ssc')
 * @property {string} name - Human-readable name for the source
 * @property {string} lastHash - SHA-256 hash of the last fetched HTML
 * @property {Date} lastChecked - Timestamp of the last scrape attempt
 * @property {string} status - 'active' | 'inactive' | 'error'
 * @property {number} errorCount - Consecutive error count (resets on success)
 * @property {Date} createdAt - Document creation timestamp
 */
const SOURCE_COLLECTION = 'sources';

/**
 * Collection: "opportunities"
 *
 * Represents a single government job/exam/scholarship opportunity.
 *
 * @typedef {Object} Opportunity
 * @property {string} id - Auto-generated Firestore document ID
 * @property {string} title - Title of the opportunity
 * @property {string} officialUrl - Direct link to the official posting
 * @property {string} postedDate - Date the opportunity was posted (from source)
 * @property {string} category - Category tag (e.g., 'UPSC', 'SSC', 'Banking', 'State')
 * @property {string} state - Geographic scope ('All India' or specific state)
 * @property {string} uniqueId - SHA-256 hash of title + link (for deduplication)
 * @property {string} sourceId - Reference to the source document ID
 * @property {string} verified - 'unverified' | 'verified' | 'rejected'
 * @property {Date} verifiedAt - Timestamp when admin verified/rejected
 * @property {Date} createdAt - Document creation timestamp
 */
const OPPORTUNITY_COLLECTION = 'opportunities';

/**
 * Collection: "users"
 *
 * Represents an app user with notification preferences.
 *
 * @typedef {Object} User
 * @property {string} id - Auto-generated Firestore document ID
 * @property {string} name - User's display name
 * @property {string} email - User's email address
 * @property {Object} preferences - Notification filter preferences
 * @property {string[]} preferences.categories - List of category tags (e.g., ['UPSC', 'SSC'])
 * @property {string[]} preferences.states - List of state filters (e.g., ['All India', 'Maharashtra'])
 * @property {string} fcmToken - Firebase Cloud Messaging device token
 * @property {boolean} notificationsEnabled - Whether to send notifications
 * @property {Date} createdAt - Document creation timestamp
 * @property {Date} updatedAt - Last update timestamp
 */
const USER_COLLECTION = 'users';

/**
 * Collection: "error_logs"
 *
 * Stores scraper error records for monitoring and debugging.
 *
 * @typedef {Object} ErrorLog
 * @property {string} id - Auto-generated Firestore document ID
 * @property {string} sourceId - Reference to the source that errored
 * @property {string} sourceUrl - URL that was being scraped
 * @property {string} errorMessage - Error message
 * @property {string} errorStack - Stack trace
 * @property {Date} timestamp - When the error occurred
 */
const ERROR_LOG_COLLECTION = 'error_logs';

module.exports = {
  SOURCE_COLLECTION,
  OPPORTUNITY_COLLECTION,
  USER_COLLECTION,
  ERROR_LOG_COLLECTION,
};
