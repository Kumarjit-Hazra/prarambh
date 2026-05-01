/**
 * Opportunity Controller
 *
 * Handles CRUD and admin verification for scraped opportunities.
 * Verification triggers FCM notifications to matching users.
 */

const { db } = require('../config/firebase');
const { OPPORTUNITY_COLLECTION } = require('../models/schemas');
const { notifyMatchingUsers } = require('../services/notificationService');
const logger = require('../middleware/logger');

function isFirestoreIndexError(error) {
  const message = error?.message || '';
  return error?.code === 9 || (message.includes('FAILED_PRECONDITION') && message.includes('requires an index'));
}

function toMillis(value) {
  if (!value) return 0;
  if (typeof value.toDate === 'function') return value.toDate().getTime();

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 0 : date.getTime();
}

/**
 * GET /api/opportunities
 * List all opportunities with optional filters.
 *
 * Query params: ?verified=unverified&category=UPSC&limit=50
 */
async function getAllOpportunities(req, res) {
  const { verified, category, state, limit = 50 } = req.query;
  const normalizedLimit = parseInt(limit, 10) || 50;

  let query = db.collection(OPPORTUNITY_COLLECTION);

  if (verified) {
    query = query.where('verified', '==', verified);
  }
  if (category) {
    query = query.where('category', '==', category);
  }
  if (state) {
    query = query.where('state', '==', state);
  }

  let opportunities = [];

  try {
    const snapshot = await query.orderBy('createdAt', 'desc').limit(normalizedLimit).get();
    snapshot.forEach((doc) => {
      opportunities.push({ id: doc.id, ...doc.data() });
    });
  } catch (error) {
    if (!isFirestoreIndexError(error)) {
      throw error;
    }

    logger.warn('[Opportunity] Missing Firestore composite index. Falling back to in-memory filtering.', {
      error: error.message,
      filters: { verified, category, state, limit: normalizedLimit },
    });

    const snapshot = await db.collection(OPPORTUNITY_COLLECTION).get();
    snapshot.forEach((doc) => {
      opportunities.push({ id: doc.id, ...doc.data() });
    });

    if (verified) {
      opportunities = opportunities.filter((opp) => opp.verified === verified);
    }
    if (category) {
      opportunities = opportunities.filter((opp) => opp.category === category);
    }
    if (state) {
      opportunities = opportunities.filter((opp) => opp.state === state);
    }

    opportunities.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
    opportunities = opportunities.slice(0, normalizedLimit);
  }

  res.json({
    success: true,
    count: opportunities.length,
    data: opportunities,
  });
}

/**
 * GET /api/opportunities/:id
 * Get a single opportunity by ID.
 */
async function getOpportunityById(req, res) {
  const { id } = req.params;
  const doc = await db.collection(OPPORTUNITY_COLLECTION).doc(id).get();

  if (!doc.exists) {
    return res.status(404).json({
      success: false,
      error: { message: 'Opportunity not found', statusCode: 404 },
    });
  }

  res.json({
    success: true,
    data: { id: doc.id, ...doc.data() },
  });
}

/**
 * PATCH /api/opportunities/:id/verify
 * Mark an opportunity as verified.
 * This triggers FCM notifications to users with matching preferences.
 */
async function verifyOpportunity(req, res) {
  const { id } = req.params;

  const docRef = db.collection(OPPORTUNITY_COLLECTION).doc(id);
  const doc = await docRef.get();

  if (!doc.exists) {
    return res.status(404).json({
      success: false,
      error: { message: 'Opportunity not found', statusCode: 404 },
    });
  }

  const opportunity = doc.data();

  // Prevent re-verification
  if (opportunity.verified === 'verified') {
    return res.status(400).json({
      success: false,
      error: { message: 'Opportunity is already verified', statusCode: 400 },
    });
  }

  // Update verification status
  await docRef.update({
    verified: 'verified',
    verifiedAt: new Date(),
  });

  logger.info(`[Opportunity] Verified: "${opportunity.title}"`, { id });

  // Trigger notifications to matching users
  const notificationResult = await notifyMatchingUsers({
    ...opportunity,
    id,
    verified: 'verified',
  });

  res.json({
    success: true,
    data: {
      id,
      verified: 'verified',
      verifiedAt: new Date(),
      notifications: notificationResult,
    },
  });
}

/**
 * PATCH /api/opportunities/:id/reject
 * Mark an opportunity as rejected.
 */
async function rejectOpportunity(req, res) {
  const { id } = req.params;
  const { reason } = req.body;

  const docRef = db.collection(OPPORTUNITY_COLLECTION).doc(id);
  const doc = await docRef.get();

  if (!doc.exists) {
    return res.status(404).json({
      success: false,
      error: { message: 'Opportunity not found', statusCode: 404 },
    });
  }

  await docRef.update({
    verified: 'rejected',
    verifiedAt: new Date(),
    rejectionReason: reason || null,
  });

  logger.info(`[Opportunity] Rejected: "${doc.data().title}"`, { id, reason });

  res.json({
    success: true,
    data: {
      id,
      verified: 'rejected',
      reason: reason || null,
    },
  });
}

/**
 * DELETE /api/opportunities/:id
 * Delete an opportunity.
 */
async function deleteOpportunity(req, res) {
  const { id } = req.params;

  const doc = await db.collection(OPPORTUNITY_COLLECTION).doc(id).get();
  if (!doc.exists) {
    return res.status(404).json({
      success: false,
      error: { message: 'Opportunity not found', statusCode: 404 },
    });
  }

  await db.collection(OPPORTUNITY_COLLECTION).doc(id).delete();

  logger.info(`[Opportunity] Deleted: ${id}`);

  res.json({
    success: true,
    message: `Opportunity ${id} deleted successfully`,
  });
}

module.exports = {
  getAllOpportunities,
  getOpportunityById,
  verifyOpportunity,
  rejectOpportunity,
  deleteOpportunity,
};
