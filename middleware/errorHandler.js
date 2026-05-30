/**
 * Express error handler returning the project's required error shape.
 * @param {Error} err - The error thrown or forwarded by a route or middleware.
 * @param {Object} req - The Express request object.
 * @param {Object} res - The Express response object.
 * @param {Function} next - The next middleware in the pipeline.
 * @returns {Object} The Express JSON response describing the error.
 */
function errorHandler(err, req, res, next) {
  // Fall back to a generic server error when no status was attached.
  const status = err.status || 500;

  // The project requires every error response to expose id and message.
  return res.status(status).json({
    id: status,
    message: err.message || 'Internal Server Error',
  });
}

module.exports = errorHandler;
