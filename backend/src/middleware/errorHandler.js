const ApiError = require('../utils/apiError');

function notFoundHandler(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details || null;
  let code = err.code || null;

  // Invalid MongoDB ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path} value: "${err.value}". Please provide a valid ID.`;
    code = 'INVALID_ID';
  }

  // Mongoose schema validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    message = details.length > 0 ? details[0].message : 'Validation failed.';
    code = 'VALIDATION_ERROR';
  }

  // MongoDB duplicate key error
  if (err.code === 11000) {
    statusCode = 409;
    const keyPattern = err.keyPattern || {};
    if (keyPattern.email) {
      message = 'An account with this email address already exists.';
      code = 'DUPLICATE_EMAIL';
    } else if (keyPattern.event && keyPattern.student) {
      message = 'You are already registered for this event.';
      code = 'DUPLICATE_REGISTRATION';
    } else {
      const fields = Object.keys(keyPattern).join(', ');
      message = fields ? `Duplicate value for field(s): ${fields}.` : 'Duplicate record conflict.';
      code = 'DUPLICATE_KEY';
    }
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token.';
    code = 'INVALID_TOKEN';
  }
  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Authentication token has expired.';
    code = 'TOKEN_EXPIRED';
  }

  // Malformed JSON request body
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Malformed JSON payload in request body.';
    code = 'INVALID_JSON';
  }

  if (statusCode >= 500 && process.env.NODE_ENV === 'production') {
    console.error('[SERVER ERROR]', err);
    message = 'An unexpected server error occurred. Please try again later.';
    details = null;
  } else if (statusCode >= 500) {
    console.error('[SERVER ERROR]', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(code ? { code } : {}),
    ...(details ? { errors: details } : {}),
    ...(process.env.NODE_ENV !== 'production' && statusCode >= 500 ? { stack: err.stack } : {}),
  });
}

module.exports = { notFoundHandler, errorHandler };
