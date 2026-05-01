/**
 * User Controller
 *
 * Handles user registration, preference management, and profile retrieval.
 * Users store their FCM token and notification preferences (categories, states).
 */

const { db } = require('../config/firebase');
const { USER_COLLECTION } = require('../models/schemas');
const logger = require('../middleware/logger');

/**
 * POST /api/users
 * Register a new user.
 *
 * Body: { name, email, fcmToken, preferences? }
 */
async function registerUser(req, res) {
  const { name, email, fcmToken, preferences } = req.body;

  // Validation
  if (!name || !email) {
    return res.status(400).json({
      success: false,
      error: {
        message: 'Missing required fields: name, email',
        statusCode: 400,
      },
    });
  }

  // Check if user with this email already exists
  const existing = await db
    .collection(USER_COLLECTION)
    .where('email', '==', email)
    .limit(1)
    .get();

  if (!existing.empty) {
    return res.status(409).json({
      success: false,
      error: {
        message: 'User with this email already exists',
        statusCode: 409,
      },
    });
  }

  const userDoc = {
    name,
    email,
    fcmToken: fcmToken || null,
    preferences: {
      categories: preferences?.categories || [],
      states: preferences?.states || ['All India'],
    },
    notificationsEnabled: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const docRef = await db.collection(USER_COLLECTION).add(userDoc);

  logger.info(`[User] Registered: ${name} (${email})`, { id: docRef.id });

  res.status(201).json({
    success: true,
    data: { id: docRef.id, ...userDoc },
  });
}

/**
 * GET /api/users/:id
 * Retrieve a user's profile.
 */
async function getUserById(req, res) {
  const { id } = req.params;
  const doc = await db.collection(USER_COLLECTION).doc(id).get();

  if (!doc.exists) {
    return res.status(404).json({
      success: false,
      error: { message: 'User not found', statusCode: 404 },
    });
  }

  res.json({
    success: true,
    data: { id: doc.id, ...doc.data() },
  });
}

/**
 * GET /api/users
 * List all users (admin use).
 */
async function getAllUsers(req, res) {
  const { limit = 50 } = req.query;

  const snapshot = await db
    .collection(USER_COLLECTION)
    .orderBy('createdAt', 'desc')
    .limit(parseInt(limit, 10))
    .get();

  const users = [];
  snapshot.forEach((doc) => {
    users.push({ id: doc.id, ...doc.data() });
  });

  res.json({
    success: true,
    count: users.length,
    data: users,
  });
}

/**
 * PUT /api/users/:id/preferences
 * Update a user's notification preferences.
 *
 * Body: { categories?, states?, notificationsEnabled? }
 */
async function updatePreferences(req, res) {
  const { id } = req.params;
  const { categories, states, notificationsEnabled } = req.body;

  const docRef = db.collection(USER_COLLECTION).doc(id);
  const doc = await docRef.get();

  if (!doc.exists) {
    return res.status(404).json({
      success: false,
      error: { message: 'User not found', statusCode: 404 },
    });
  }

  const updates = { updatedAt: new Date() };

  if (categories !== undefined) {
    updates['preferences.categories'] = categories;
  }
  if (states !== undefined) {
    updates['preferences.states'] = states;
  }
  if (notificationsEnabled !== undefined) {
    updates.notificationsEnabled = notificationsEnabled;
  }

  await docRef.update(updates);

  logger.info(`[User] Preferences updated: ${id}`, updates);

  // Fetch updated document
  const updated = await docRef.get();

  res.json({
    success: true,
    data: { id: updated.id, ...updated.data() },
  });
}

/**
 * PUT /api/users/:id/fcm-token
 * Update a user's FCM device token.
 *
 * Body: { fcmToken }
 */
async function updateFcmToken(req, res) {
  const { id } = req.params;
  const { fcmToken } = req.body;

  if (!fcmToken) {
    return res.status(400).json({
      success: false,
      error: { message: 'fcmToken is required', statusCode: 400 },
    });
  }

  const docRef = db.collection(USER_COLLECTION).doc(id);
  const doc = await docRef.get();

  if (!doc.exists) {
    return res.status(404).json({
      success: false,
      error: { message: 'User not found', statusCode: 404 },
    });
  }

  await docRef.update({
    fcmToken,
    updatedAt: new Date(),
  });

  logger.info(`[User] FCM token updated: ${id}`);

  res.json({
    success: true,
    message: 'FCM token updated successfully',
  });
}

module.exports = {
  registerUser,
  getUserById,
  getAllUsers,
  updatePreferences,
  updateFcmToken,
};
