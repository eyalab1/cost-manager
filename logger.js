const pino = require('pino');

// Create one shared structured logger used by every service.
const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
});

// Export the single logger instance so services never log to the console.
module.exports = logger;
