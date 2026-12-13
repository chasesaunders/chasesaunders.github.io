const parseTripPrice = require('../utils/parse-trip-price');

const planTripPriceMigration = (trips) => {
  const updates = [];
  const invalidTrips = [];

  for (const trip of trips) {
    const price = parseTripPrice(trip.perPerson);
    if (price === null) {
      invalidTrips.push({
        id: String(trip._id),
        code: trip.code,
        value: trip.perPerson,
      });
    } else if (typeof trip.perPerson !== 'number') {
      updates.push({
        updateOne: {
          filter: { _id: trip._id },
          update: { $set: { perPerson: price } },
        },
      });
    }
  }

  return { updates, invalidTrips };
};

const migrateTripPrices = async (collection, apply = false) => {
  const trips = await collection.find({}).toArray();
  const { updates, invalidTrips } = planTripPriceMigration(trips);
  if (invalidTrips.length > 0) {
    return { scanned: trips.length, updates, invalidTrips, applied: false };
  }
  if (!apply || updates.length === 0) {
    return { scanned: trips.length, updates, invalidTrips, applied: false };
  }

  const result = await collection.bulkWrite(updates, { ordered: true });
  const remainingStrings = await collection.countDocuments({ perPerson: { $type: 'string' } });
  if (remainingStrings !== 0) {
    throw new Error(`Migration verification failed: ${remainingStrings} string prices remain.`);
  }
  return {
    scanned: trips.length,
    converted: result.modifiedCount,
    updates,
    invalidTrips,
    applied: true,
  };
};

module.exports = { migrateTripPrices, planTripPriceMigration };
