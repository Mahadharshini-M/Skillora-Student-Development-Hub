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
  let statusCode = err.statusCode || (res.statusCode === 200 ? 500 : res.statusCode);
  let message = err.message || 'Internal Server Error';

  if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid identifier format.';
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    const firstKey = err.errors ? Object.keys(err.errors)[0] : '';
    message = (firstKey && err.errors[firstKey].message) || 'Validation failed.';
  } else if (err.code === 11000) {
    statusCode = 409;
    message = 'A duplicate record already exists.';
  }

  res.status(statusCode).json({
    success: false,
    message,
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
