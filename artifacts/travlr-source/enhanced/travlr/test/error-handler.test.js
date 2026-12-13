const { test } = require('node:test');
const assert = require('node:assert/strict');
const HttpError = require('../app_api/errors/http-error');
const errorHandler = require('../app_api/middleware/error-handler');

const createResponse = () => ({
  headersSent: false,
  statusCode: undefined,
  body: undefined,
  status(statusCode) {
    this.statusCode = statusCode;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test('error handler returns safe operational error details', () => {
  const response = createResponse();
  errorHandler(
    new HttpError(404, 'Trip not found.', 'TRIP_NOT_FOUND'),
    { method: 'GET', originalUrl: '/api/trips/MISSING' },
    response,
    () => {},
  );

  assert.equal(response.statusCode, 404);
  assert.deepEqual(response.body, { message: 'Trip not found.', code: 'TRIP_NOT_FOUND' });
});

test('error handler does not expose unexpected internal error messages', () => {
  const response = createResponse();
  const originalError = console.error;
  console.error = () => {};
  try {
    errorHandler(
      new Error('database connection string with private details'),
      { method: 'GET', originalUrl: '/api/trips' },
      response,
      () => {},
    );
  } finally {
    console.error = originalError;
  }

  assert.equal(response.statusCode, 500);
  assert.deepEqual(response.body, {
    message: 'An unexpected error occurred.',
    code: 'INTERNAL_ERROR',
  });
  assert.equal(JSON.stringify(response.body).includes('private details'), false);
});
