const pino = require('pino');
const Log = require('../models/Log');

// One shared Pino instance used for structured stdout logging.
const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
});

// Identify which service produced each persisted log entry.
const serviceName = process.env.SERVICE_NAME || 'logs-service';

/**
 * Builds the canonical log entry for one finished HTTP request.
 * @param {Object} req - The Express request object.
 * @param {Object} res - The Express response object.
 * @param {number} startedAt - The millisecond timestamp when the request began.
 * @returns {Object} The log entry to persist in MongoDB.
 */
function buildLogEntry(req, res, startedAt) {
  // Compose one record that matches the shared logs schema.
  return {
    level: 'info',
    time: new Date(),
    msg: `${req.method} ${req.originalUrl}`,
    service: serviceName,
    method: req.method,
    url: req.originalUrl,
    status: res.statusCode,
    duration_ms: Date.now() - startedAt,
  };
}

/**
 * Persists one log entry to MongoDB without breaking the request flow.
 * @param {Object} entry - The canonical log entry to store.
 * @returns {Promise<void>} Resolves after the best-effort write completes.
 */
async function persistLogEntry(entry) {
  try {
    // Write the entry to the shared logs collection.
    await Log.create(entry);

    // Mirror the stored entry to stdout for local visibility.
    logger.info(entry);
  } catch (error) {
    // Logging failures must never crash the request that triggered them.
    logger.error({ err: error.message }, 'failed to write log to MongoDB');
  }
}

/**
 * Express middleware that logs every HTTP request to Pino and MongoDB.
 * @param {Object} req - The Express request object.
 * @param {Object} res - The Express response object.
 * @param {Function} next - The next middleware in the pipeline.
 * @returns {void}
 */
function loggerMiddleware(req, res, next) {
  // Capture the start time before any route handler runs.
  const startedAt = Date.now();

  // Defer persistence until the final status code is known.
  res.on('finish', () => {
    // Build the entry once the response has been sent.
    const entry = buildLogEntry(req, res, startedAt);

    // Persist as a fire-and-forget write that handles its own errors.
    persistLogEntry(entry);
  });

  // Continue the normal request pipeline.
  next();
}

module.exports = { logger, loggerMiddleware };
