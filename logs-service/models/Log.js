const mongoose = require('mongoose');

/*
 * Log schema for the shared logs collection.
 * Every service writes one document here for each HTTP request it handles.
 * The schema defines the canonical fields shared across all four services,
 * and strict mode is disabled so log documents written by other services are
 * still accepted and returned even when their shape differs slightly.
 */
const logSchema = new mongoose.Schema(
  {
    // Severity level produced by Pino (info, warn, error).
    level: {
      type: String,
    },
    // Moment the request finished and the entry was created.
    time: {
      type: Date,
      default: Date.now,
    },
    // Short human-readable summary of the logged request.
    msg: {
      type: String,
    },
    // Name of the service that produced the log entry.
    service: {
      type: String,
    },
    // HTTP method of the logged request.
    method: {
      type: String,
    },
    // Requested URL path of the logged request.
    url: {
      type: String,
    },
    // HTTP status code returned to the client.
    status: {
      type: Number,
    },
    // Time spent handling the request, in milliseconds.
    duration_ms: {
      type: Number,
    },
  },
  {
    // Preserve unexpected fields so cross-service logs are still stored.
    strict: false,
  }
);

// Reuse an already compiled model to avoid OverwriteModelError during tests.
module.exports = mongoose.models.Log || mongoose.model('Log', logSchema);
