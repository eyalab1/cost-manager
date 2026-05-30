const express = require('express');
const Log = require('./models/Log');
const { requestLogger } = require('../middleware/requestLogger');
const errorHandler = require('../middleware/errorHandler');

// Create one Express app that tests can import without opening a port.
const app = express();

// Parse JSON request bodies at the HTTP boundary.
app.use(express.json());

// Log every request to Pino and the shared MongoDB logs collection.
app.use(requestLogger);

/**
 * Handles requests for the full list of stored logs.
 * @param {Object} req - The Express request object.
 * @param {Object} res - The Express response object.
 * @param {Function} next - The next middleware used for error forwarding.
 * @returns {Promise<Object>} The Express JSON response with all logs.
 */
async function getLogsHandler(req, res, next) {
  try {
    // Read every log document, oldest first, as plain objects.
    const logs = await Log.find({}, { __v: 0 }).sort({ time: 1 }).lean();

    // Return the logs using the property names of the logs collection.
    return res.json(logs);
  } catch (error) {
    // Forward unexpected database errors to the shared error handler.
    return next(error);
  }
}

// Register the single logs service endpoint.
app.get('/api/logs', getLogsHandler);

// Convert thrown and forwarded errors into the required JSON shape.
app.use(errorHandler);

// Export the app for both the server entrypoint and tests.
module.exports = app;
