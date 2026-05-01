/**
 * Scheduler Service
 *
 * Sets up a node-cron job that simulates Google Cloud Scheduler.
 * Periodically iterates all active sources and runs the scraper pipeline:
 *
 *   Fetch HTML → Hash Compare → Parse → Deduplicate → Save
 *
 * The cron expression is configurable via SCRAPER_CRON env variable.
 * Default: every 15 minutes.
 */

const cron = require('node-cron');
const { db } = require('../config/firebase');
const { SOURCE_COLLECTION } = require('../models/schemas');
const { fetchAndCompareHash } = require('./scraperService');
const { parseOpportunities } = require('./parserService');
const { deduplicateAndSave } = require('./deduplicationService');
const logger = require('../middleware/logger');

// Track whether the scheduler is running to prevent overlapping runs
let isRunning = false;
let schedulerTask = null;
const sourceProcessingSet = new Set();

/**
 * Run the full scraper pipeline for a single source.
 *
 * @param {Object} source - Source document with id, url, scraperType, etc.
 * @returns {Promise<{ sourceId: string, changed: boolean, saved: number, duplicates: number }>}
 */
async function processSource(source) {
  const result = {
    sourceId: source.id,
    sourceName: source.name || source.url,
    changed: false,
    saved: 0,
    duplicates: 0,
  };

  if (sourceProcessingSet.has(source.id)) {
    logger.warn(`[Scheduler] Source already in progress, skipping duplicate run: ${source.name || source.url}`, {
      sourceId: source.id,
    });

    result.skipped = true;
    result.reason = 'source_already_running';
    return result;
  }

  sourceProcessingSet.add(source.id);

  try {
    // Step 1: Fetch and compare hash
    const { changed, html } = await fetchAndCompareHash(source);
    result.changed = changed;

    if (!changed) {
      logger.debug(`[Scheduler] No changes for: ${source.name || source.url}`);
      return result;
    }

    // Step 2: Parse opportunities from HTML
    const opportunities = parseOpportunities(html, source.scraperType, source.url);

    if (opportunities.length === 0) {
      logger.info(`[Scheduler] No opportunities parsed from: ${source.name || source.url}`);
      return result;
    }

    // Step 3: Deduplicate and save
    const { saved, duplicates } = await deduplicateAndSave(
      opportunities,
      source.id,
      source.category || 'General',
      source.state || 'All India'
    );

    result.saved = saved;
    result.duplicates = duplicates;

    return result;
  } catch (error) {
    logger.error(`[Scheduler] Error processing source: ${source.name || source.url}`, {
      sourceId: source.id,
      error: error.message,
    });

    // Return result with error info – don't throw to prevent other sources from being skipped
    result.error = error.message;
    return result;
  } finally {
    sourceProcessingSet.delete(source.id);
  }
}

/**
 * Run the scraper pipeline for ALL active sources.
 * This is called by the cron job and can also be triggered manually.
 *
 * @returns {Promise<Array>} Results for each source
 */
async function scrapeAllSources() {
  if (isRunning) {
    logger.warn('[Scheduler] Previous scrape cycle still running, skipping this run');
    return [];
  }

  isRunning = true;
  const startTime = Date.now();

  logger.info('[Scheduler] ════════ Starting scrape cycle ════════');

  try {
    // Fetch all active sources
    const snapshot = await db
      .collection(SOURCE_COLLECTION)
      .where('status', '!=', 'inactive')
      .get();

    if (snapshot.empty) {
      logger.info('[Scheduler] No active sources found');
      return [];
    }

    const sources = [];
    snapshot.forEach((doc) => sources.push({ id: doc.id, ...doc.data() }));

    logger.info(`[Scheduler] Processing ${sources.length} active source(s)`);

    // Process sources sequentially to be respectful to target servers
    const results = [];
    for (const source of sources) {
      const result = await processSource(source);
      results.push(result);

      // Small delay between sources to avoid overwhelming target servers
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }

    // Summary
    const totalSaved = results.reduce((sum, r) => sum + r.saved, 0);
    const totalDupes = results.reduce((sum, r) => sum + r.duplicates, 0);
    const totalChanged = results.filter((r) => r.changed).length;
    const totalErrors = results.filter((r) => r.error).length;
    const duration = ((Date.now() - startTime) / 1000).toFixed(1);

    logger.info(
      `[Scheduler] ════════ Scrape cycle complete (${duration}s) ════════\n` +
      `  Sources processed: ${sources.length}\n` +
      `  Sources changed: ${totalChanged}\n` +
      `  Opportunities saved: ${totalSaved}\n` +
      `  Duplicates skipped: ${totalDupes}\n` +
      `  Errors: ${totalErrors}`
    );

    return results;
  } catch (error) {
    logger.error('[Scheduler] Critical error in scrape cycle', {
      error: error.message,
      stack: error.stack,
    });
    return [];
  } finally {
    isRunning = false;
  }
}

/**
 * Start the cron-based scheduler.
 * Runs the scraper pipeline at the interval specified by SCRAPER_CRON.
 *
 * @returns {Object} The cron task instance
 */
function startScheduler() {
  const cronExpression = process.env.SCRAPER_CRON || '*/15 * * * *';

  // Validate cron expression
  if (!cron.validate(cronExpression)) {
    logger.error(`[Scheduler] Invalid cron expression: "${cronExpression}"`);
    return null;
  }

  schedulerTask = cron.schedule(cronExpression, async () => {
    logger.info(`[Scheduler] Cron triggered at ${new Date().toISOString()}`);
    await scrapeAllSources();
  });

  logger.info(`[Scheduler] Started with cron: "${cronExpression}"`);
  return schedulerTask;
}

/**
 * Stop the cron scheduler.
 */
function stopScheduler() {
  if (schedulerTask) {
    schedulerTask.stop();
    logger.info('[Scheduler] Stopped');
  }
}

function isScrapeCycleRunning() {
  return isRunning;
}

function isSourceBeingProcessed(sourceId) {
  return sourceProcessingSet.has(sourceId);
}

module.exports = {
  processSource,
  scrapeAllSources,
  startScheduler,
  stopScheduler,
  isScrapeCycleRunning,
  isSourceBeingProcessed,
};
