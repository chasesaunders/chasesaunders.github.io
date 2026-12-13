const { test } = require('node:test');
const assert = require('node:assert/strict');
const HttpError = require('../app_api/errors/http-error');
const { createReservationService } = require('../app_api/services/reservations');
const { createTripService } = require('../app_api/services/trips');
const { createTripReportService } = require('../app_api/services/trip-reports');
const {
  migrateTripPrices,
  planTripPriceMigration,
} = require('../app_api/services/trip-price-migration');
const parseTripPrice = require('../app_api/utils/parse-trip-price');
const selectTopK = require('../app_api/utils/top-k-recommendations');
const { decodeTripCursor, encodeTripCursor } = require('../app_api/utils/trip-cursor');

test('trip price parser rejects malformed and negative values', () => {
  assert.equal(parseTripPrice('$1,250.50'), 1250.5);
  assert.equal(parseTripPrice(750), 750);
  assert.equal(parseTripPrice('not a price'), null);
  assert.equal(parseTripPrice('-$50'), null);
  assert.equal(parseTripPrice('$$750'), null);
  assert.equal(parseTripPrice('$12,34'), null);
});

test('trip price migration plans valid conversions and reports invalid values', () => {
  const { updates, invalidTrips } = planTripPriceMigration([
    { _id: 'one', code: 'GOOD', perPerson: '$1,250.50' },
    { _id: 'two', code: 'BAD', perPerson: 'price unknown' },
    { _id: 'three', code: 'DONE', perPerson: 750 },
  ]);

  assert.equal(updates.length, 1);
  assert.equal(updates[0].updateOne.update.$set.perPerson, 1250.5);
  assert.deepEqual(invalidTrips, [{ id: 'two', code: 'BAD', value: 'price unknown' }]);
});

test('trip price migration dry-runs and refuses to write when any value is invalid', async () => {
  let writeAttempted = false;
  const collection = {
    find: () => ({
      toArray: async () => [
        { _id: 'one', code: 'GOOD', perPerson: '$750' },
        { _id: 'two', code: 'BAD', perPerson: 'unknown' },
      ],
    }),
    bulkWrite: async () => {
      writeAttempted = true;
      return { modifiedCount: 1 };
    },
  };

  const dryRun = await migrateTripPrices(collection);
  const applyAttempt = await migrateTripPrices(collection, true);

  assert.equal(dryRun.applied, false);
  assert.equal(dryRun.updates.length, 1);
  assert.equal(applyAttempt.applied, false);
  assert.equal(applyAttempt.invalidTrips.length, 1);
  assert.equal(writeAttempted, false);
});

test('trip price migration writes valid amounts and verifies completion', async () => {
  let writeCount = 0;
  const collection = {
    find: () => ({
      toArray: async () => [{ _id: 'one', code: 'GOOD', perPerson: '$750' }],
    }),
    bulkWrite: async (updates) => {
      writeCount = updates.length;
      return { modifiedCount: updates.length };
    },
    countDocuments: async () => 0,
  };

  const result = await migrateTripPrices(collection, true);

  assert.equal(writeCount, 1);
  assert.equal(result.applied, true);
  assert.equal(result.converted, 1);
});

test('trip cursors round-trip stable sort keys and reject malformed input', () => {
  const trip = { start: new Date('2030-04-15T00:00:00.000Z'), code: 'TEST-1' };
  assert.deepEqual(decodeTripCursor(encodeTripCursor(trip)), {
    start: trip.start,
    code: trip.code,
  });
  assert.throws(() => decodeTripCursor('invalid'), { errorCode: 'INVALID_CURSOR' });
});

test('resort report delegates aggregation and returns its grouped results', async () => {
  const pipeline = [];
  const report = createTripReportService({
    aggregate(stages) {
      pipeline.push(...stages);
      return { exec: async () => [{ resort: 'Reef Bay', tripCount: 2, averagePrice: 800 }] };
    },
  });

  assert.deepEqual(await report.tripsByResort(), [
    { resort: 'Reef Bay', tripCount: 2, averagePrice: 800 },
  ]);
  assert.equal(pipeline.some((stage) => stage.$group), true);
});

test('trip service applies price filters in MongoDB and returns a stable page', async () => {
  let receivedQuery;
  let receivedSort;
  let receivedLimit;
  const tripModel = {
    find(query) {
      receivedQuery = query;
      return {
        sort(sort) {
          receivedSort = sort;
          return this;
        },
        limit(limit) {
          receivedLimit = limit;
          return this;
        },
        lean() {
          return this;
        },
        exec: async () => [{ code: 'UNDER', perPerson: 750, start: new Date('2030-01-01') }],
      };
    },
  };
  const service = createTripService(tripModel);

  const page = await service.listTrips({ location: 'Reef.*', maxPrice: 800, limit: 1 });

  assert.deepEqual(receivedQuery, {
    resort: { $regex: 'Reef\\.\\*', $options: 'i' },
    perPerson: { $lte: 800 },
  });
  assert.deepEqual(receivedSort, { start: 1, code: 1 });
  assert.equal(receivedLimit, 2);
  assert.deepEqual(page.items.map((trip) => trip.code), ['UNDER']);
  assert.equal(page.nextCursor, null);
});

test('top-k selector matches full sorting, handles ties, and returns fewer than k', async () => {
  const trips = Array.from({ length: 1000 }, (_, index) => ({
    code: `TRIP-${String(index).padStart(4, '0')}`,
    rating: (index * 37) % 101,
  }));
  const score = (trip) => trip.rating;
  const expected = [...trips]
    .sort((left, right) => right.rating - left.rating || left.code.localeCompare(right.code))
    .slice(0, 7)
    .map((trip) => ({ trip, score: trip.rating }));

  assert.deepEqual(await selectTopK(trips, 7, score), expected);
  assert.deepEqual(await selectTopK([], 4, score), []);
  assert.deepEqual(await selectTopK(trips.slice(0, 2), 5, score), [
    { trip: trips[1], score: trips[1].rating },
    { trip: trips[0], score: trips[0].rating },
  ]);
});

test('recommendation service filters candidates and scores preference matches', async () => {
  let receivedQuery;
  const service = createTripService({
    find(query) {
      receivedQuery = query;
      return {
        async *cursor() {
          yield { code: 'MATCH', name: 'Reef Escape', resort: 'Reef Bay', perPerson: '$750', length: '6 nights / 7 days' };
          yield { code: 'OVER', name: 'Reef Budget', resort: 'Reef Bay', perPerson: '$900', length: '6 nights / 7 days' };
        },
      };
    },
  });

  const recommendations = await service.recommendTrips({
    destination: 'Reef.*',
    maxPrice: 800,
    preferredDays: 7,
    k: 2,
  });

  assert.deepEqual(receivedQuery, {
    $or: [
      { name: { $regex: 'Reef\\.\\*', $options: 'i' } },
      { resort: { $regex: 'Reef\\.\\*', $options: 'i' } },
    ],
  });
  assert.deepEqual(recommendations, [
    {
      trip: {
        code: 'MATCH',
        name: 'Reef Escape',
        resort: 'Reef Bay',
        perPerson: '$750',
        length: '6 nights / 7 days',
      },
      score: 98.125,
    },
  ]);
});

test('trip service reports a missing trip as a not-found error', async () => {
  const service = createTripService({
    findOne: () => ({ exec: async () => null }),
  });

  await assert.rejects(service.findTrip('MISSING'), (error) => {
    assert.ok(error instanceof HttpError);
    assert.equal(error.statusCode, 404);
    assert.equal(error.errorCode, 'TRIP_NOT_FOUND');
    return true;
  });
});

test('reservation service uses the authenticated customer and snapshots trip data', async () => {
  let savedReservation;
  const service = createReservationService({
    Trip: {
      findOne: () => ({
        exec: async () => ({
          code: 'TEST-1',
          name: 'Test Trip',
          resort: 'Reef Bay',
          start: new Date('2030-04-15T00:00:00.000Z'),
          perPerson: '$750',
        }),
      }),
    },
    Reservation: {
      create: async (reservation) => {
        savedReservation = reservation;
        return reservation;
      },
    },
  });

  const reservation = await service.createReservation('customer-id', {
    tripCode: 'TEST-1',
    travelers: 2,
  });

  assert.equal(reservation.customer, 'customer-id');
  assert.equal(reservation.tripCode, 'TEST-1');
  assert.equal(reservation.pricePerPerson, 750);
  assert.equal(savedReservation.travelers, 2);
});

test('reservation service rejects missing trips and invalid legacy prices', async () => {
  const missingTripService = createReservationService({
    Trip: { findOne: () => ({ exec: async () => null }) },
    Reservation: { create: async (value) => value },
  });
  await assert.rejects(
    missingTripService.createReservation('customer-id', { tripCode: 'MISSING', travelers: 1 }),
    {
      statusCode: 404,
    },
  );

  const invalidPriceService = createReservationService({
    Trip: {
      findOne: () => ({
        exec: async () => ({
          code: 'TEST-1',
          name: 'Test Trip',
          resort: 'Reef Bay',
          start: new Date('2030-04-15T00:00:00.000Z'),
          perPerson: 'not a price',
        }),
      }),
    },
    Reservation: { create: async (value) => value },
  });
  await assert.rejects(
    invalidPriceService.createReservation('customer-id', { tripCode: 'TEST-1', travelers: 1 }),
    {
      statusCode: 400,
      errorCode: 'INVALID_TRIP_PRICE',
    },
  );
});
