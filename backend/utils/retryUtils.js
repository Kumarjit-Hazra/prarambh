/**
 * Retry Utilities
 *
 * Provides a generic retry wrapper with exponential backoff.
 * Used by the scraper service to handle transient network failures.
 */

const logger = require('../middleware/logger');

/**
 * Execute an async function with automatic retries and exponential backoff.
 *
 * @param {Function} fn - The async function to execute
 * @param {Object} options - Configuration options
 * @param {number} [options.retries=3] - Max number of retry attempts
 * @param {number} [options.baseDelay=1000] - Initial delay in ms (doubles each retry)
 * @param {string} [options.label='operation'] - Label for logging
 * @returns {Promise<*>} Result of the function
 * @throws {Error} The last error if all retries are exhausted
 *
 * @example
 * const html = await retryAsync(
 *   () => axios.get('https://example.com'),
 *   { retries: 3, label: 'fetch-example' }
 * );
 */
async function retryAsync(fn, { retries = 3, baseDelay = 1000, label = 'operation' } = {}) {
  let lastError;

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;

      if (attempt < retries) {
        // Exponential backoff: 1s → 2s → 4s → ...
        const delay = baseDelay * Math.pow(2, attempt - 1);
        logger.warn(
          `[Retry] ${label} – Attempt ${attempt}/${retries} failed. ` +
          `Retrying in ${delay}ms...`,
          { error: error.message }
        );
        await sleep(delay);
      } else {
        logger.error(
          `[Retry] ${label} – All ${retries} attempts exhausted.`,
          { error: error.message }
        );
      }
    }
  }

  throw lastError;
}

/**
 * Promise-based sleep utility.
 * @param {number} ms - Milliseconds to sleep
 * @returns {Promise<void>}
 */
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

module.exports = { retryAsync, sleep };
