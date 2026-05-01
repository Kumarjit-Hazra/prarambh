/**
 * Source Controller
 *
 * Handles CRUD operations for scraper sources.
 * Each source represents a government website to monitor.
 */

const { db } = require('../config/firebase');
const { SOURCE_COLLECTION } = require('../models/schemas');
const logger = require('../middleware/logger');

/**
 * GET /api/sources
 * Retrieve all sources, optionally filtered by status.
 */
async function getAllSources(req, res) {
  const { status } = req.query;

  let query = db.collection(SOURCE_COLLECTION);

  if (status) {
    query = query.where('status', '==', status);
  }

  const snapshot = await query.orderBy('createdAt', 'desc').get();

  const sources = [];
  snapshot.forEach((doc) => {
    sources.push({ id: doc.id, ...doc.data() });
  });

  res.json({
    success: true,
    count: sources.length,
    data: sources,
  });
}

/**
 * GET /api/sources/:id
 * Retrieve a single source by ID.
 */
async function getSourceById(req, res) {
  const { id } = req.params;
  const doc = await db.collection(SOURCE_COLLECTION).doc(id).get();

  if (!doc.exists) {
    return res.status(404).json({
      success: false,
      error: { message: 'Source not found', statusCode: 404 },
    });
  }

  res.json({
    success: true,
    data: { id: doc.id, ...doc.data() },
  });
}

/**
 * POST /api/sources
 * Add a new source to monitor.
 *
 * Body: { url, scraperType, name, category?, state? }
 */
async function addSource(req, res) {
  const { url, scraperType, name, category, state } = req.body;

  // Validation
  if (!url || !scraperType || !name) {
    return res.status(400).json({
      success: false,
      error: {
        message: 'Missing required fields: url, scraperType, name',
        statusCode: 400,
      },
    });
  }

  const sourceDoc = {
    url,
    scraperType,
    name,
    category: category || 'General',
    state: state || 'All India',
    lastHash: '',
    lastChecked: null,
    status: 'active',
    errorCount: 0,
    createdAt: new Date(),
  };

  const docRef = await db.collection(SOURCE_COLLECTION).add(sourceDoc);

  logger.info(`[Source] Created: ${name}`, { id: docRef.id, url });

  res.status(201).json({
    success: true,
    data: { id: docRef.id, ...sourceDoc },
  });
}

/**
 * PUT /api/sources/:id
 * Update an existing source.
 *
 * Body: { url?, scraperType?, name?, category?, state?, status? }
 */
async function updateSource(req, res) {
  const { id } = req.params;
  const updates = req.body;

  // Verify source exists
  const doc = await db.collection(SOURCE_COLLECTION).doc(id).get();
  if (!doc.exists) {
    return res.status(404).json({
      success: false,
      error: { message: 'Source not found', statusCode: 404 },
    });
  }

  // Only allow updating specific fields
  const allowedFields = ['url', 'scraperType', 'name', 'category', 'state', 'status'];
  const sanitized = {};
  for (const field of allowedFields) {
    if (updates[field] !== undefined) {
      sanitized[field] = updates[field];
    }
  }

  await db.collection(SOURCE_COLLECTION).doc(id).update(sanitized);

  logger.info(`[Source] Updated: ${id}`, sanitized);

  res.json({
    success: true,
    data: { id, ...doc.data(), ...sanitized },
  });
}

/**
 * DELETE /api/sources/:id
 * Delete a source.
 */
async function deleteSource(req, res) {
  const { id } = req.params;

  const doc = await db.collection(SOURCE_COLLECTION).doc(id).get();
  if (!doc.exists) {
    return res.status(404).json({
      success: false,
      error: { message: 'Source not found', statusCode: 404 },
    });
  }

  await db.collection(SOURCE_COLLECTION).doc(id).delete();

  logger.info(`[Source] Deleted: ${id}`);

  res.json({
    success: true,
    message: `Source ${id} deleted successfully`,
  });
}

module.exports = {
  getAllSources,
  getSourceById,
  addSource,
  updateSource,
  deleteSource,
};
