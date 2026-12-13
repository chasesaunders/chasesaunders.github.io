const HttpError = require('../errors/http-error');
const parseTripPrice = require('../utils/parse-trip-price');

const fail = (message) => {
  throw new HttpError(400, message, 'VALIDATION_ERROR');
};

const requireObject = (value, label) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    fail(`${label} must be an object.`);
  }
  return value;
};

const requireText = (value, label) => {
  if (typeof value !== 'string' || value.trim().length === 0) {
    fail(`${label} is required.`);
  }
  return value.trim();
};

const validateTripListQuery = (query) => {
  requireObject(query, 'Query');
  const result = {};
  if (query.location !== undefined && typeof query.location !== 'string') {
    fail('location must be a string.');
  }
  const location = query.location ? query.location.trim() : '';
  if (location) result.location = location;

  if (query.maxPrice !== undefined) {
    if (typeof query.maxPrice !== 'string' && typeof query.maxPrice !== 'number') {
      fail('maxPrice must be a non-negative number.');
    }
    const maxPrice = Number(query.maxPrice);
    if (!Number.isFinite(maxPrice) || maxPrice < 0) {
      fail('maxPrice must be a non-negative number.');
    }
    result.maxPrice = maxPrice;
  }

  if (query.limit !== undefined) {
    if (typeof query.limit !== 'string' && typeof query.limit !== 'number') {
      fail('limit must be an integer from 1 to 50.');
    }
    const limit = Number(query.limit);
    if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
      fail('limit must be an integer from 1 to 50.');
    }
    result.limit = limit;
  } else {
    result.limit = 10;
  }

  if (query.cursor !== undefined && query.beforeCursor !== undefined) {
    fail('Use either cursor or beforeCursor, not both.');
  }
  for (const field of ['cursor', 'beforeCursor']) {
    if (query[field] !== undefined) {
      if (typeof query[field] !== 'string' || query[field].length > 512) {
        fail(`${field} is invalid.`);
      }
      result[field] = query[field];
    }
  }

  return result;
};

const validateRecommendationsQuery = (query) => {
  requireObject(query, 'Query');
  const result = {};

  if (query.destination !== undefined) {
    const destination = requireText(query.destination, 'destination');
    if (destination.length > 100) fail('destination is too long.');
    result.destination = destination;
  }

  if (query.maxPrice !== undefined) {
    if (typeof query.maxPrice !== 'string' && typeof query.maxPrice !== 'number') {
      fail('maxPrice must be a positive number.');
    }
    const maxPrice = Number(query.maxPrice);
    if (!Number.isFinite(maxPrice) || maxPrice <= 0) {
      fail('maxPrice must be a positive number.');
    }
    result.maxPrice = maxPrice;
  }

  if (query.preferredDays !== undefined) {
    if (typeof query.preferredDays !== 'string' && typeof query.preferredDays !== 'number') {
      fail('preferredDays must be an integer from 1 to 90.');
    }
    const preferredDays = Number(query.preferredDays);
    if (!Number.isInteger(preferredDays) || preferredDays < 1 || preferredDays > 90) {
      fail('preferredDays must be an integer from 1 to 90.');
    }
    result.preferredDays = preferredDays;
  }

  if (query.k !== undefined) {
    if (typeof query.k !== 'string' && typeof query.k !== 'number') {
      fail('k must be an integer from 1 to 50.');
    }
    const k = Number(query.k);
    if (!Number.isInteger(k) || k < 1 || k > 50) {
      fail('k must be an integer from 1 to 50.');
    }
    result.k = k;
  } else {
    result.k = 5;
  }

  if (!result.destination && result.maxPrice === undefined && result.preferredDays === undefined) {
    fail('Provide at least one trip preference.');
  }

  return result;
};

const validateTripCode = (params) => {
  requireObject(params, 'Route parameters');
  const tripCode = requireText(params.tripCode, 'Trip code');
  if (tripCode.length > 100) fail('Trip code is too long.');
  return { tripCode };
};

const validateTripPayload = (body) => {
  requireObject(body, 'Request body');
  const fields = ['code', 'name', 'length', 'start', 'resort', 'image', 'description'];
  const trip = Object.fromEntries(fields.map((field) => [field, requireText(body[field], field)]));
  const perPerson = parseTripPrice(body.perPerson);
  if (perPerson === null) fail('perPerson must be a non-negative amount with up to two decimals.');
  trip.perPerson = perPerson;
  if (trip.code.length > 100) fail('Trip code is too long.');
  if (!Number.isFinite(Date.parse(trip.start))) fail('start must be a valid date.');
  return trip;
};

const validateRegistrationPayload = (body) => {
  requireObject(body, 'Request body');
  const name = requireText(body.name, 'Name');
  const email = requireText(body.email, 'Email').toLowerCase();
  if (name.length > 100 || !/^\S+@\S+\.\S+$/.test(email)) {
    fail('Provide a name and a valid email address.');
  }
  if (
    typeof body.password !== 'string' ||
    body.password.length < 10 ||
    body.password.length > 128
  ) {
    fail('Password must be between 10 and 128 characters.');
  }
  return { name, email, password: body.password };
};

const validateLoginPayload = (body) => {
  requireObject(body, 'Request body');
  const email = requireText(body.email, 'Email').toLowerCase();
  if (typeof body.password !== 'string' || body.password.length === 0) {
    fail('Email and password are required.');
  }
  return { email, password: body.password };
};

const validateReservationPayload = (body) => {
  requireObject(body, 'Request body');
  const tripCode = requireText(body.tripCode, 'Trip code');
  const travelers = Number(body.travelers);
  if (!Number.isInteger(travelers) || travelers < 1 || travelers > 12) {
    fail('Choose a trip and enter between 1 and 12 travelers.');
  }
  return { tripCode, travelers };
};

const validateObjectId = (params) => {
  requireObject(params, 'Route parameters');
  if (typeof params.id !== 'string' || !/^[a-f\d]{24}$/i.test(params.id)) {
    fail('Invalid record id.');
  }
  return { id: params.id };
};

const validateCustomerStatusPayload = (body) => {
  requireObject(body, 'Request body');
  if (typeof body.active !== 'boolean') {
    fail('active must be a boolean.');
  }
  return { active: body.active };
};

const validateRequest = (source, validator) => (req, res, next) => {
  try {
    req.validated = req.validated || {};
    req.validated[source] = validator(req[source]);
    return next();
  } catch (error) {
    return next(error);
  }
};

module.exports = {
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
};
