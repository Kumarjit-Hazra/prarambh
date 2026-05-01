/**
 * Global Error Handler Middleware
 *
 * Catches all unhandled errors in Express routes/middleware and returns
 * a structured JSON error response. Prevents the server from crashing
 * on unexpected exceptions.
 */

const logger = require('./logger');

/**
 * Custom application error class.
 * Use this to throw errors with specific HTTP status codes.
 *
 * @example
 * throw new AppError('Source not found', 404);
 */
class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true; // Distinguishes expected errors from bugs

    // Captures proper stack trace (excludes constructor call from trace)
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Express error-handling middleware.
 * Must have 4 parameters (err, req, res, next) to be recognized by Express.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Default to 500 if no status code is set
  const statusCode = err.statusCode || 500;
  const isOperational = err.isOperational || false;

  // Log the error
  if (statusCode >= 500) {
    logger.error(`[${statusCode}] ${err.message}`, {
      stack: err.stack,
      path: req.originalUrl,
      method: req.method,
    });
  } else {
    logger.warn(`[${statusCode}] ${err.message}`, {
      path: req.originalUrl,
      method: req.method,
    });
  }

  // Send structured error response
  res.status(statusCode).json({
    success: false,
    error: {
      message: isOperational ? err.message : 'Internal server error',
      statusCode,
      // Include stack trace only in development
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    },
  });
}

/**
 * Wraps an async route handler to catch rejected promises
 * and forward them to the error handler.
 *
 * @param {Function} fn - Async Express route handler
 * @returns {Function} Wrapped handler
 *
 * @example
 * router.get('/sources', asyncHandler(async (req, res) => {
 *   const sources = await getSources();
 *   res.json(sources);
 * }));
 */
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = { AppError, errorHandler, asyncHandler };
