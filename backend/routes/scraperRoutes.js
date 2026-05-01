/**
 * Scraper Routes
 *
 * Maps HTTP endpoints to scraper controller methods.
 * Provides manual trigger points for the scraping pipeline.
 */

const express = require('express');
const router = express.Router();
const { asyncHandler } = require('../middleware/errorHandler');
const {
  triggerScrapeAll,
  triggerScrapeOne,
} = require('../controllers/scraperController');

router.post('/run', asyncHandler(triggerScrapeAll));
router.post('/run/:sourceId', asyncHandler(triggerScrapeOne));

module.exports = router;
