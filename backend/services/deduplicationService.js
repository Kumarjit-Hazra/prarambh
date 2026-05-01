/**
 * Deduplication Service
 *
 * Ensures each opportunity is stored only once in Firestore.
 * Uses a SHA-256 hash of (title + link) as the unique identifier.
 */

const { db } = require('../config/firebase');
const { generateUniqueId } = require('../utils/hashUtils');
const { OPPORTUNITY_COLLECTION } = require('../models/schemas');
const logger = require('../middleware/logger');

/**
 * Check if an opportunity with the given uniqueId already exists in Firestore.
 *
 * @param {string} uniqueId - SHA-256 hash of title + link
 * @returns {Promise<boolean>} True if duplicate exists
 */
async function isDuplicate(uniqueId) {
  const snapshot = await db
    .collection(OPPORTUNITY_COLLECTION)
    .where('uniqueId', '==', uniqueId)
    .limit(1)
    .get();

  return !snapshot.empty;
}

/**
 * Process and save a batch of parsed opportunities with deduplication.
 *
 * For each opportunity:
 * 1. Generate uniqueId = hash(title + link)
 * 2. Check if it already exists in Firestore
 * 3. If new → save to Firestore
 * 4. If duplicate → skip
 *
 * @param {Array<{ title: string, link: string, date: string|null }>} opportunities - Parsed opportunities
 * @param {string} sourceId - ID of the source document
 * @param {string} category - Category tag (e.g., 'UPSC', 'SSC')
 * @param {string} state - Geographic scope (e.g., 'All India')
 * @returns {Promise<{ saved: number, duplicates: number, savedItems: Array }>}
 */
async function deduplicateAndSave(opportunities, sourceId, category = 'General', state = 'All India') {
  let saved = 0;
  let duplicates = 0;
  const savedItems = [];

  for (const opp of opportunities) {
    const uniqueId = generateUniqueId(opp.title, opp.link);

    // Check for duplicates
    const exists = await isDuplicate(uniqueId);

    if (exists) {
      duplicates++;
      logger.debug(`[Dedup] Duplicate skipped: "${opp.title.substring(0, 50)}..."`, {
        uniqueId: uniqueId.substring(0, 12),
      });
      continue;
    }

    // Build the opportunity document
    const opportunityDoc = {
      title: opp.title,
      officialUrl: opp.link,
      postedDate: opp.date || null,
      category,
      state,
      uniqueId,
      sourceId,
      verified: 'unverified',  // Default: requires admin verification
      verifiedAt: null,
      createdAt: new Date(),
    };

    // Save to Firestore
    const docRef = await db.collection(OPPORTUNITY_COLLECTION).add(opportunityDoc);
    savedItems.push({ id: docRef.id, ...opportunityDoc });
    saved++;

    logger.info(`[Dedup] New opportunity saved: "${opp.title.substring(0, 50)}..."`, {
      docId: docRef.id,
      uniqueId: uniqueId.substring(0, 12),
    });
  }

  logger.info(`[Dedup] Batch result: ${saved} saved, ${duplicates} duplicates skipped`, {
    sourceId,
  });

  return { saved, duplicates, savedItems };
}

module.exports = { isDuplicate, deduplicateAndSave, generateUniqueId };
