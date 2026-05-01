/**
 * Prarambh Backend – Entry Point
 *
 * Real-time Government Opportunity Intelligence Platform
 *
 * Initializes:
 * - Express server with CORS, JSON parsing, and request logging
 * - All API routes
 * - Cron-based scraper scheduler
 * - Global error handling
 * - Graceful shutdown
 */

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const logger = require('./middleware/logger');
const { errorHandler } = require('./middleware/errorHandler');
const { startScheduler, stopScheduler } = require('./services/schedulerService');

// Import routes
const sourceRoutes = require('./routes/sourceRoutes');
const opportunityRoutes = require('./routes/opportunityRoutes');
const userRoutes = require('./routes/userRoutes');
const scraperRoutes = require('./routes/scraperRoutes');

// ─── Create Express App ──────────────────────────────────────────────
const app = express();
const PORT = process.env.PORT || 3000;

// ─── Middleware ──────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(logger.requestLogger);

// ─── Health Check ────────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({
    name: 'Prarambh API',
    version: '1.0.0',
    description: 'Real-time Government Opportunity Intelligence Platform',
    status: 'running',
    timestamp: new Date().toISOString(),
    endpoints: {
      sources: '/api/sources',
      opportunities: '/api/opportunities',
      users: '/api/users',
      scraper: '/api/scraper',
    },
  });
});

// ─── API Routes ──────────────────────────────────────────────────────
app.use('/api/sources', sourceRoutes);
app.use('/api/opportunities', opportunityRoutes);
app.use('/api/users', userRoutes);
app.use('/api/scraper', scraperRoutes);

// ─── 404 Handler ─────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      message: `Route not found: ${req.method} ${req.originalUrl}`,
      statusCode: 404,
    },
  });
});

// ─── Global Error Handler ────────────────────────────────────────────
app.use(errorHandler);

// ─── Start Server ────────────────────────────────────────────────────
const server = app.listen(PORT, () => {
  logger.info(`
  ╔══════════════════════════════════════════════╗
  ║     🚀 Prarambh Backend Server Started       ║
  ║     Port: ${PORT}                              ║
  ║     Env:  ${process.env.NODE_ENV || 'development'}                    ║
  ╚══════════════════════════════════════════════╝
  `);

  // Start the scraper scheduler
  startScheduler();
});

// ─── Graceful Shutdown ───────────────────────────────────────────────
function gracefulShutdown(signal) {
  logger.info(`${signal} received. Shutting down gracefully...`);

  stopScheduler();

  server.close(() => {
    logger.info('HTTP server closed');
    process.exit(0);
  });

  // Force exit after 10 seconds
  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle unhandled rejections and uncaught exceptions
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', { promise, reason: reason?.message || reason });
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', { error: error.message, stack: error.stack });
  gracefulShutdown('uncaughtException');
});

module.exports = app;
