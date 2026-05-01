/**
 * Notification Service
 *
 * Sends Firebase Cloud Messaging (FCM) push notifications to users
 * whose preferences match a newly verified opportunity.
 *
 * Flow:
 * 1. Opportunity is verified by admin
 * 2. Query users whose preferences.categories includes the opportunity's category
 * 3. Further filter by preferences.states
 * 4. Send FCM notification to each matching user's device token
 */

const { db, messaging } = require('../config/firebase');
const { USER_COLLECTION } = require('../models/schemas');
const logger = require('../middleware/logger');

/**
 * Send FCM notification to matching users when an opportunity is verified.
 *
 * @param {Object} opportunity - The verified opportunity document
 * @param {string} opportunity.title - Opportunity title
 * @param {string} opportunity.category - Category (e.g., 'UPSC')
 * @param {string} opportunity.state - State (e.g., 'All India')
 * @param {string} opportunity.officialUrl - Link to the opportunity
 * @param {string} opportunity.id - Firestore document ID
 * @returns {Promise<{ sent: number, failed: number, total: number }>}
 */
async function notifyMatchingUsers(opportunity) {
  const { title, category, state, id } = opportunity;

  logger.info(`[Notification] Finding users for: "${title}"`, {
    category,
    state,
    opportunityId: id,
  });

  try {
    // Query users who have this category in their preferences
    // Firestore supports array-contains for single value matching
    let usersQuery = db
      .collection(USER_COLLECTION)
      .where('notificationsEnabled', '==', true)
      .where('preferences.categories', 'array-contains', category);

    const snapshot = await usersQuery.get();

    if (snapshot.empty) {
      logger.info(`[Notification] No matching users found for category: ${category}`);
      return { sent: 0, failed: 0, total: 0 };
    }

    // Filter by state preference (Firestore can't do two array-contains in one query)
    const matchingUsers = [];
    snapshot.forEach((doc) => {
      const user = { id: doc.id, ...doc.data() };
      const userStates = user.preferences?.states || [];

      // User matches if they follow 'All India' or the specific state
      if (userStates.includes('All India') || userStates.includes(state)) {
        matchingUsers.push(user);
      }
    });

    logger.info(`[Notification] ${matchingUsers.length} users match preferences`, {
      category,
      state,
    });

    // Send notifications in batches
    let sent = 0;
    let failed = 0;

    // Collect valid tokens for batch sending
    const tokens = matchingUsers
      .filter((user) => user.fcmToken)
      .map((user) => user.fcmToken);

    if (tokens.length === 0) {
      logger.warn('[Notification] No valid FCM tokens found among matching users');
      return { sent: 0, failed: 0, total: matchingUsers.length };
    }

    // Build notification payload
    const payload = {
      notification: {
        title: `📢 New ${category} Opportunity`,
        body: title.length > 100 ? title.substring(0, 97) + '...' : title,
      },
      data: {
        opportunityId: id,
        category,
        state,
        url: opportunity.officialUrl || '',
        click_action: 'FLUTTER_NOTIFICATION_CLICK',
      },
    };

    // Use sendEachForMulticast for batch sending (up to 500 tokens)
    const batchSize = 500;
    for (let i = 0; i < tokens.length; i += batchSize) {
      const batchTokens = tokens.slice(i, i + batchSize);

      try {
        const response = await messaging.sendEachForMulticast({
          tokens: batchTokens,
          ...payload,
        });

        sent += response.successCount;
        failed += response.failureCount;

        // Log and clean up invalid tokens
        if (response.failureCount > 0) {
          response.responses.forEach((resp, idx) => {
            if (!resp.success) {
              logger.warn(`[Notification] Failed to send to token: ${batchTokens[idx].substring(0, 20)}...`, {
                error: resp.error?.message,
              });
            }
          });
        }
      } catch (batchError) {
        logger.error(`[Notification] Batch send failed`, { error: batchError.message });
        failed += batchTokens.length;
      }
    }

    logger.info(`[Notification] Results: ${sent} sent, ${failed} failed, ${tokens.length} total tokens`);
    return { sent, failed, total: tokens.length };
  } catch (error) {
    logger.error(`[Notification] Error in notifyMatchingUsers`, {
      error: error.message,
      stack: error.stack,
    });

    // Don't throw – notification failure shouldn't break the verification flow
    return { sent: 0, failed: 0, total: 0, error: error.message };
  }
}

/**
 * Send a single FCM notification to a specific device token.
 * Useful for testing or direct user notifications.
 *
 * @param {string} token - FCM device token
 * @param {Object} payload - Notification payload
 * @param {string} payload.title - Notification title
 * @param {string} payload.body - Notification body
 * @param {Object} [payload.data] - Additional data payload
 * @returns {Promise<string>} Message ID on success
 */
async function sendFCM(token, { title, body, data = {} }) {
  try {
    const messageId = await messaging.send({
      token,
      notification: { title, body },
      data,
    });

    logger.info(`[Notification] Sent FCM to token: ${token.substring(0, 20)}...`, {
      messageId,
    });

    return messageId;
  } catch (error) {
    logger.error(`[Notification] Failed to send FCM`, {
      token: token.substring(0, 20),
      error: error.message,
    });
    throw error;
  }
}

module.exports = { notifyMatchingUsers, sendFCM };
