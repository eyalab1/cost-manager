const mongoose = require('mongoose');
const logger = require('../logger');

/**
 * Builds the persisted request log document.
 * @param {Object} req - The Express request object.
 * @param {number} statusCode - The HTTP response status code.
 * @param {number} durationMs - The request duration in milliseconds.
 * @param {string} serviceName - The service that handled the request.
 * @param {Date} time - The moment the request finished.
 * @returns {Object} The log document stored in MongoDB.
 */
function buildRequestLog(req, statusCode, durationMs, serviceName, time) {
  // Store endpoint access with enough metadata for audit checks.
  return {
    level: 'info',
    time,
    msg: `${req.method} ${req.originalUrl}`,
    service: serviceName,
    // HTTP method, path, status and duration describe the request itself.
    method: req.method,
    url: req.originalUrl,
    status: statusCode,
    duration_ms: durationMs,
  };
}

/**
 * Persists one request log document when MongoDB is connected.
 * @param {Object} requestLog - The request log document.
 * @returns {Promise<void>} Resolves after the best-effort write completes.
 */
async function saveRequestLog(requestLog) {
  // Tests may import apps before a database connection exists.
  if (mongoose.connection.readyState !== 1) {
    return;
  }

  // Write directly to the required logs collection.
  await mongoose.connection.collection('logs').insertOne(requestLog);
}

/**
 * Express middleware that logs every HTTP request to Pino and MongoDB.
 * @param {Object} req - The Express request object.
 * @param {Object} res - The Express response object.
 * @param {Function} next - The Express next callback.
 * @returns {void}
 */
function requestLogger(req, res, next) {
  // Measure endpoint duration from middleware entry to response finish.
  const startedAt = Date.now();

  // Persist and emit the log only after the final status code is known.
  res.on('finish', () => {
    // Read time and service at the boundary so buildRequestLog stays pure.
    const serviceName = process.env.SERVICE_NAME || 'service';
    const durationMs = Date.now() - startedAt;
    const requestLog = buildRequestLog(req, res.statusCode, durationMs, serviceName, new Date());
    logger.info(requestLog, 'http request');

    // Logging must never break the endpoint response.
    saveRequestLog(requestLog).catch((error) => {
      logger.error({ err: error.message }, 'failed to save request log');
    });
  });

  // Continue normal request handling after registering the listener.
  next();
}

// Export the single request-logging middleware used by every service.
module.exports = { requestLogger };
