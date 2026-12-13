const { test } = require('node:test');
const assert = require('node:assert/strict');
const HttpError = require('../app_api/errors/http-error');
const {
  validateCustomerStatusPayload,
  validateLoginPayload,
  validateObjectId,
  validateRegistrationPayload,
  validateRequest,
  validateReservationPayload,
  validateRecommendationsQuery,
  validateTripCode,
  validateTripListQuery,
  validateTripPayload,
} = require('../app_api/middleware/validate-request');

const assertValidationError = (callback, message) => {
  assert.throws(callback, (error) => {
    assert.ok(error instanceof HttpError);
    assert.equal(error.statusCode, 400);
    if (message) assert.match(error.message, message);
    return true;
  });
};

test('trip list query is trimmed and converts a valid maximum price', () => {
  assert.deepEqual(validateTripListQuery({ location: '  Reef Bay ', maxPrice: '800' }), {
    location: 'Reef Bay',
    maxPrice: 800,
    limit: 10,
  });
});

test('trip list query rejects invalid maximum prices', () => {
  assertValidationError(() => validateTripListQuery({ maxPrice: 'not-a-price' }), /maxPrice/);
  assertValidationError(() => validateTripListQuery({ maxPrice: '-1' }), /maxPrice/);
  assertValidationError(() => validateTripListQuery({ location: ['Reef'] }), /location/);
});

test('trip list query validates page size and cursor shape', () => {
  assert.deepEqual(validateTripListQuery({ limit: '20', cursor: 'abc' }), {
    limit: 20,
    cursor: 'abc',
  });
  assert.deepEqual(validateTripListQuery({}), { limit: 10 });
  assertValidationError(() => validateTripListQuery({ limit: '51' }), /limit/);
  assertValidationError(
    () => validateTripListQuery({ cursor: 'after', beforeCursor: 'before' }),
    /either cursor or beforeCursor/,
  );
});

test('recommendation query validates preferences and bounds k', () => {
  assert.deepEqual(
    validateRecommendationsQuery({
      destination: ' Reef Bay ',
      maxPrice: '800',
      preferredDays: '7',
      k: '3',
    }),
    { destination: 'Reef Bay', maxPrice: 800, preferredDays: 7, k: 3 },
  );
  assert.deepEqual(validateRecommendationsQuery({ preferredDays: '5' }), {
    preferredDays: 5,
    k: 5,
  });
  assertValidationError(() => validateRecommendationsQuery({}), /at least one/);
  assertValidationError(
    () => validateRecommendationsQuery({ preferredDays: '7', k: '0' }),
    /k must be an integer/,
  );
  assertValidationError(
    () => validateRecommendationsQuery({ maxPrice: '0' }),
    /maxPrice must be a positive number/,
  );
});

test('trip payload contains only validated fields', () => {
  const trip = validateTripPayload({
    code: 'TEST-1',
    name: 'Test Trip',
    length: '7 days',
    start: '2030-04-15',
    resort: 'Reef Bay',
    perPerson: '$750',
    image: 'reef.jpg',
    description: 'A test trip.',
    role: 'admin',
  });

  assert.equal(trip.code, 'TEST-1');
  assert.equal(trip.perPerson, 750);
  assert.equal('role' in trip, false);
  assert.equal(Object.keys(trip).length, 8);
});

test('trip payload rejects missing fields and invalid dates', () => {
  assertValidationError(() => validateTripPayload({}), /code is required/);
  assertValidationError(
    () =>
      validateTripPayload({
        code: 'TEST-1',
        name: 'Test Trip',
        length: '7 days',
        start: 'not-a-date',
        resort: 'Reef Bay',
        perPerson: '$750',
        image: 'reef.jpg',
        description: 'A test trip.',
      }),
    /valid date/,
  );
});

test('registration normalizes email and never accepts a caller-assigned role', () => {
  const registration = validateRegistrationPayload({
    name: ' Test Customer ',
    email: 'CUSTOMER@example.com ',
    password: 'correct-customer-password',
    role: 'admin',
  });
  assert.deepEqual(registration, {
    name: 'Test Customer',
    email: 'customer@example.com',
    password: 'correct-customer-password',
  });
});

test('registration and login reject malformed input', () => {
  assertValidationError(
    () =>
      validateRegistrationPayload({
        name: 'Customer',
        email: 'not-an-email',
        password: 'long-enough-password',
      }),
    /valid email/,
  );
  assertValidationError(
    () =>
      validateRegistrationPayload({
        name: 'Customer',
        email: 'customer@example.com',
        password: 'short',
      }),
    /Password/,
  );
  assertValidationError(
    () => validateLoginPayload({ email: 'customer@example.com', password: '' }),
    /password/,
  );
});

test('reservation payload normalizes traveler count and enforces the supported range', () => {
  assert.deepEqual(validateReservationPayload({ tripCode: 'TEST-1', travelers: '2' }), {
    tripCode: 'TEST-1',
    travelers: 2,
  });
  assertValidationError(
    () => validateReservationPayload({ tripCode: 'TEST-1', travelers: 13 }),
    /between 1 and 12/,
  );
});

test('route parameters and customer status are validated', () => {
  assert.deepEqual(validateTripCode({ tripCode: 'TEST-1' }), { tripCode: 'TEST-1' });
  assert.deepEqual(validateObjectId({ id: '0123456789abcdef01234567' }), {
    id: '0123456789abcdef01234567',
  });
  assert.deepEqual(validateCustomerStatusPayload({ active: false }), { active: false });
  assertValidationError(() => validateObjectId({ id: 'invalid' }), /record id/);
  assertValidationError(() => validateCustomerStatusPayload({ active: 'false' }), /boolean/);
});

test('validation middleware stores the normalized payload before continuing', () => {
  const req = { query: { location: ' Reef ' } };
  let continued = false;
  validateRequest('query', validateTripListQuery)(req, {}, (error) => {
    assert.equal(error, undefined);
    continued = true;
  });

  assert.equal(continued, true);
  assert.deepEqual(req.validated.query, { location: 'Reef', limit: 10 });
});
