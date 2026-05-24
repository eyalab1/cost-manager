require('dotenv').config();

const mongoose = require('mongoose');
const app = require('./app');
const { logger } = require('./middleware/logger');

// Read configuration from the environment with local development defaults.
// Hosting platforms inject PORT, so honor it before the local fallback.
const port = Number(process.env.PORT || process.env.LOGS_SERVICE_PORT || 3004);
const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/cost-manager';

/**
 * Logs the bound port once the logs service is listening.
 * @returns {void}
 */
function logLogsServiceStarted() {
  // Report the active port for local development.
  logger.info({ port }, 'logs service listening');
}

/**
 * Connects to MongoDB and starts the logs HTTP server.
 * @returns {Promise<void>} Resolves after the startup attempt finishes.
 */
async function start() {
  try {
    // Connect before listening so the service fails fast on database errors.
    await mongoose.connect(mongoUri);

    // Start accepting HTTP requests only after the database is ready.
    app.listen(port, logLogsServiceStarted);
  } catch (error) {
    // Exit with a failure code when startup cannot complete.
    logger.error({ error: error.message }, 'failed to start logs service');
    process.exit(1);
  }
}

// Start the service when this entrypoint is executed directly.
start();
