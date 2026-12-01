/**
 * 404 Route Not Found Middleware
 */
function notFoundHandler(req, res, next) {
  const error = new Error(`Resource not found on this server: ${req.method} ${req.originalUrl}`);
  res.status(404);
  next(error);
}

/**
 * Global Error Handler Middleware
 */
function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || (res.statusCode === 200 ? 500 : res.statusCode);

  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal Server Error',
    path: req.originalUrl,
    method: req.method,
    timestamp: new Date().toISOString(),
    stack: process.env.NODE_ENV === 'production' ? undefined : err.stack,
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
