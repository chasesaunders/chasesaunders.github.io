const HttpError = require('../errors/http-error');

const encodeTripCursor = (trip) =>
  Buffer.from(
    JSON.stringify({
      start: new Date(trip.start).toISOString(),
      code: trip.code,
    }),
  ).toString('base64url');

const decodeTripCursor = (cursor) => {
  if (!cursor) return null;

  try {
    const value = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
    const start = new Date(value.start);
    if (
      Number.isNaN(start.getTime()) ||
      typeof value.code !== 'string' ||
      value.code.length === 0 ||
      value.code.length > 100
    ) {
      throw new Error('Invalid cursor fields.');
    }
    return { start, code: value.code };
  } catch (error) {
    throw new HttpError(400, 'Trip page cursor is invalid.', 'INVALID_CURSOR', error);
  }
};

module.exports = { decodeTripCursor, encodeTripCursor };
