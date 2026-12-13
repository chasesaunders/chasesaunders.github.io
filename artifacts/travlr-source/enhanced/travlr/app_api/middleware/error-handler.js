const HttpError = require('../errors/http-error');

const errorHandler = (error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  let statusCode = 500;
  let message = 'An unexpected error occurred.';
  let errorCode = 'INTERNAL_ERROR';

  if (error instanceof HttpError) {
    statusCode = error.statusCode;
    message = error.message;
    errorCode = error.errorCode;
  } else if (error.name === 'UnauthorizedError') {
    statusCode = 401;
    message = 'A valid bearer token is required.';
    errorCode = 'UNAUTHORIZED';
  } else if (error.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Request body must contain valid JSON.';
    errorCode = 'INVALID_JSON';
  } else if (error.name === 'ValidationError' || error.name === 'CastError') {
    statusCode = 400;
    message = 'Request data is invalid.';
    errorCode = 'INVALID_DATA';
  } else if (error.code === 11000) {
    statusCode = 409;
    message = 'A record with the same unique value already exists.';
    errorCode = 'DUPLICATE_RECORD';
  }

  if (statusCode >= 500) {
    console.error('Unhandled request error', {
      method: req.method,
      path: req.originalUrl,
      error: error.cause || error,
    });
  }

  return res.status(statusCode).json({ message, code: errorCode });
};

module.exports = errorHandler;
