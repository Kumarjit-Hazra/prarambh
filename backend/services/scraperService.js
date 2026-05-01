/**
 * Scraper Service
 *
 * Responsible for:
 * 1. Fetching HTML content from source URLs
 * 2. Generating a hash of the HTML
 * 3. Comparing with the stored lastHash to detect changes
 * 4. Updating the source document in Firestore
 */

const axios = require('axios');
const http = require('http');
const https = require('https');
const { db } = require('../config/firebase');
const { generateHash } = require('../utils/hashUtils');
const { retryAsync } = require('../utils/retryUtils');
const { SOURCE_COLLECTION, ERROR_LOG_COLLECTION } = require('../models/schemas');
const logger = require('../middleware/logger');

// Keep-alive agents improve reliability for frequently scheduled fetches.
const httpAgent = new http.Agent({
  keepAlive: true,
});

// Strict agent for normal secure requests.
const strictHttpsAgent = new https.Agent({
  keepAlive: true,
});

// Relaxed agent used only as a fallback for certificate/hostname issues.
const relaxedHttpsAgent = new https.Agent({
  keepAlive: true,
  rejectUnauthorized: false,
  checkServerIdentity: () => undefined,
});

function isTlsError(error) {
  const message = (error?.message || '').toLowerCase();
  const code = error?.code || '';

  const tlsCodes = new Set([
    'DEPTH_ZERO_SELF_SIGNED_CERT',
    'ERR_TLS_CERT_ALTNAME_INVALID',
    'SELF_SIGNED_CERT_IN_CHAIN',
    'UNABLE_TO_GET_ISSUER_CERT',
    'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
  ]);

  return (
    tlsCodes.has(code) ||
    message.includes('certificate') ||
    message.includes("cert's altnames") ||
    message.includes('unable to verify') ||
    message.includes('hostname/ip does not match certificate')
  );
}

function shouldStripWww(error, url) {
  const message = (error?.message || '').toLowerCase();
  if (!message.includes("cert's altnames") && !message.includes('hostname/ip does not match certificate')) {
    return false;
  }

  try {
    const parsed = new URL(url);
    return parsed.hostname.startsWith('www.');
  } catch {
    return false;
  }
}

function stripWww(url) {
  const parsed = new URL(url);
  parsed.hostname = parsed.hostname.replace(/^www\./i, '');
  return parsed.toString();
}

async function requestHTML(url, { insecureTLS = false } = {}) {
  const urlObj = new URL(url);

  return axios.get(url, {
    timeout: 40000,
    maxRedirects: 5,
    httpAgent,
    httpsAgent: insecureTLS ? relaxedHttpsAgent : strictHttpsAgent,
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7',
      'Accept-Language': 'en-US,en;q=0.9',
      'Accept-Encoding': 'gzip, deflate, br',
      'Connection': 'keep-alive',
      'Upgrade-Insecure-Requests': '1',
      'Sec-Fetch-Dest': 'document',
      'Sec-Fetch-Mode': 'navigate',
      'Sec-Fetch-Site': 'none',
      'Sec-Fetch-User': '?1',
      'Cache-Control': 'max-age=0',
      'Referer': `${urlObj.protocol}//${urlObj.hostname}/`,
    },
  });
}

/**
 * Fetch HTML from a URL with retry support.
 *
 * @param {string} url - URL to fetch
 * @returns {Promise<string>} Raw HTML string
 */
async function fetchHTML(url) {
  const response = await retryAsync(
    async () => {
      try {
        return await requestHTML(url);
      } catch (error) {
        if (!isTlsError(error)) {
          throw error;
        }

        if (shouldStripWww(error, url)) {
          const fallbackUrl = stripWww(url);
          logger.warn(`[Scraper] TLS hostname mismatch for ${url}. Retrying with ${fallbackUrl}`);
          return requestHTML(fallbackUrl, { insecureTLS: true });
        }

        logger.warn(`[Scraper] TLS verification failed for ${url}. Retrying with relaxed TLS checks`);
        return requestHTML(url, { insecureTLS: true });
      }
    },
    { retries: 3, label: `fetch-${url}` }
  );

  return typeof response.data === 'string' ? response.data : JSON.stringify(response.data);
}

/**
 * Fetch a source URL, compare its HTML hash with the stored hash,
 * and return whether the content has changed.
 *
 * @param {Object} source - Source document from Firestore
 * @param {string} source.id - Document ID
 * @param {string} source.url - URL to scrape
 * @param {string} source.lastHash - Previous HTML hash
 * @returns {Promise<{ changed: boolean, html: string, newHash: string }>}
 */
async function fetchAndCompareHash(source) {
  const { id, url, lastHash } = source;

  logger.info(`[Scraper] Fetching source: ${url}`, { sourceId: id });

  try {
    const html = await fetchHTML(url);
    const newHash = generateHash(html);

    const changed = newHash !== lastHash;

    if (changed) {
      logger.info(`[Scraper] Change detected for source: ${url}`, {
        sourceId: id,
        oldHash: lastHash ? lastHash.substring(0, 12) + '...' : 'none',
        newHash: newHash.substring(0, 12) + '...',
      });
    } else {
      logger.debug(`[Scraper] No change for source: ${url}`, { sourceId: id });
    }

    // Update the source with new hash and timestamp
    await db.collection(SOURCE_COLLECTION).doc(id).update({
      lastHash: newHash,
      lastChecked: new Date(),
      status: 'active',
      errorCount: 0,
    });

    return { changed, html, newHash };
  } catch (error) {
    // Log error and update source status
    logger.error(`[Scraper] Failed to fetch source: ${url}`, {
      sourceId: id,
      error: error.message,
    });

    // Increment error count on the source
    const sourceRef = db.collection(SOURCE_COLLECTION).doc(id);
    const sourceDoc = await sourceRef.get();
    const currentErrors = (sourceDoc.exists && sourceDoc.data().errorCount) || 0;

    await sourceRef.update({
      lastChecked: new Date(),
      status: 'error',
      errorCount: currentErrors + 1,
    });

    // Log error to dedicated error_logs collection
    await db.collection(ERROR_LOG_COLLECTION).add({
      sourceId: id,
      sourceUrl: url,
      errorMessage: error.message,
      errorStack: error.stack,
      timestamp: new Date(),
    });

    throw error;
  }
}

module.exports = { fetchHTML, fetchAndCompareHash };
