class HttpError extends Error {
  constructor(statusCode, message, errorCode, cause) {
    super(message, { cause });
    this.name = 'HttpError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.isOperational = true;
  }
}

module.exports = HttpError;
