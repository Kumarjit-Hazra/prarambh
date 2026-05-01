/**
 * Winston Logger Configuration
 *
 * Production-grade structured logging with:
 * - Console transport (colorized for development)
 * - File transports (error.log + combined.log)
 * - Timestamp + JSON formatting
 */

const winston = require('winston');
const path = require('path');

// Define log directory (relative to backend root)
const LOG_DIR = path.resolve(__dirname, '..', 'logs');

/**
 * Custom log format for console output.
 * Shows: [TIMESTAMP] LEVEL: message
 */
const consoleFormat = winston.format.combine(
  winston.format.colorize({ all: true }),
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    return `[${timestamp}] ${level}: ${message}${metaStr}`;
  })
);

/**
 * Structured JSON format for file output.
 * Enables machine-readable log parsing in production.
 */
const fileFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

// Create the logger instance
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  defaultMeta: { service: 'prarambh-backend' },
  transports: [
    // Console transport – always active
    new winston.transports.Console({
      format: consoleFormat,
    }),

    // Error log file – only errors
    new winston.transports.File({
      filename: path.join(LOG_DIR, 'error.log'),
      level: 'error',
      format: fileFormat,
      maxsize: 5 * 1024 * 1024, // 5 MB
      maxFiles: 5,
    }),

    // Combined log file – all levels
    new winston.transports.File({
      filename: path.join(LOG_DIR, 'combined.log'),
      format: fileFormat,
      maxsize: 10 * 1024 * 1024, // 10 MB
      maxFiles: 5,
    }),
  ],
});

/**
 * Express middleware to log incoming HTTP requests.
 */
logger.requestLogger = (req, res, next) => {
  const start = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.info(`${req.method} ${req.originalUrl}`, {
      status: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip,
    });
  });

  next();
};

module.exports = logger;
