/**
 * Hashing Utilities
 *
 * Provides cryptographic hash functions for:
 * - HTML change detection (comparing page snapshots)
 * - Opportunity deduplication (generating unique IDs)
 */

const crypto = require('crypto');

/**
 * Generate a SHA-256 hash of any string content.
 * Used to detect changes in scraped HTML.
 *
 * @param {string} content - The content to hash
 * @returns {string} Hex-encoded SHA-256 hash
 *
 * @example
 * const hash = generateHash('<html>...</html>');
 * // => 'a3f2b8c9d4e5...'
 */
function generateHash(content) {
  return crypto.createHash('sha256').update(content, 'utf8').digest('hex');
}

/**
 * Generate a unique ID for an opportunity by hashing title + link.
 * This ensures the same opportunity from different scrape runs
 * produces the same ID, enabling deduplication.
 *
 * @param {string} title - The opportunity title
 * @param {string} link - The opportunity URL
 * @returns {string} Hex-encoded SHA-256 hash (unique ID)
 *
 * @example
 * const uid = generateUniqueId('UPSC CSE 2026', 'https://upsc.gov.in/...');
 * // => 'b7d1e4f2a9c3...'
 */
function generateUniqueId(title, link) {
  const combined = `${(title || '').trim().toLowerCase()}|${(link || '').trim().toLowerCase()}`;
  return generateHash(combined);
}

module.exports = { generateHash, generateUniqueId };
