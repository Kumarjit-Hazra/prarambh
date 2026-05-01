/**
 * Scraper Controller
 *
 * Provides manual trigger endpoints for the scraper pipeline.
 * Useful for testing and admin-initiated scrapes.
 */

const { db } = require('../config/firebase');
const { SOURCE_COLLECTION } = require('../models/schemas');
const {
  scrapeAllSources,
  processSource,
  isScrapeCycleRunning,
  isSourceBeingProcessed,
} = require('../services/schedulerService');
const logger = require('../middleware/logger');

/**
 * POST /api/scraper/run
 * Trigger a full scrape cycle for all active sources.
 */
async function triggerScrapeAll(req, res) {
  if (isScrapeCycleRunning()) {
    return res.status(409).json({
      success: false,
      error: {
        message: 'A scrape cycle is already running. Please wait for it to finish.',
        statusCode: 409,
      },
    });
  }

  logger.info('[Scraper] Manual scrape triggered for all sources');

  // Run async – don't block the response
  const resultsPromise = scrapeAllSources();

  // If client wants to wait for results
  if (req.query.wait === 'true') {
    const results = await resultsPromise;
    return res.json({
      success: true,
      message: 'Scrape cycle completed',
      data: results,
    });
  }

  // Otherwise return immediately
  res.json({
    success: true,
    message: 'Scrape cycle started in background',
  });
}

/**
 * POST /api/scraper/run/:sourceId
 * Trigger scraping for a single source by ID.
 */
async function triggerScrapeOne(req, res) {
  const { sourceId } = req.params;

  if (isSourceBeingProcessed(sourceId)) {
    return res.status(409).json({
      success: false,
      error: {
        message: 'This source is already being scraped. Please wait for the current run to finish.',
        statusCode: 409,
      },
    });
  }

  // Fetch the source
  const doc = await db.collection(SOURCE_COLLECTION).doc(sourceId).get();

  if (!doc.exists) {
    return res.status(404).json({
      success: false,
      error: { message: 'Source not found', statusCode: 404 },
    });
  }

  const source = { id: doc.id, ...doc.data() };

  logger.info(`[Scraper] Manual scrape triggered for: ${source.name || source.url}`, {
    sourceId,
  });

  const result = await processSource(source);

  if (result.error) {
    return res.status(502).json({
      success: false,
      error: {
        message: result.error,
        statusCode: 502,
      },
      data: result,
    });
  }

  if (result.skipped) {
    return res.status(409).json({
      success: false,
      error: {
        message: 'Scrape request skipped because this source is already running.',
        statusCode: 409,
      },
      data: result,
    });
  }

  res.json({
    success: true,
    message: `Scrape completed for: ${source.name || source.url}`,
    data: result,
  });
}

module.exports = {
  triggerScrapeAll,
  triggerScrapeOne,
};
