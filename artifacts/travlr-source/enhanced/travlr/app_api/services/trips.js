const HttpError = require('../errors/http-error');
const parseTripPrice = require('../utils/parse-trip-price');
const { decodeTripCursor, encodeTripCursor } = require('../utils/trip-cursor');
const selectTopK = require('../utils/top-k-recommendations');

const getTripDays = (length) => {
  const match = String(length).match(/(\d+)\s*days?/i);
  return match ? Number(match[1]) : null;
};

const scoreTrip = (trip, { destination, maxPrice, preferredDays }) => {
  let score = 0;
  const price = parseTripPrice(trip.perPerson);
  const days = getTripDays(trip.length);

  if (destination) score += 50;
  if (maxPrice !== undefined && price !== null) {
    score += 30 * (1 - Math.abs(maxPrice - price) / maxPrice);
  }
  if (preferredDays !== undefined && days !== null) {
    score += 20 * Math.max(0, 1 - Math.abs(preferredDays - days) / preferredDays);
  }
  return score;
};

const createTripService = (Trip) => ({
  async listTrips({ location, maxPrice, limit = 10, cursor, beforeCursor }) {
    const query = {};
    if (location) {
      const escapedLocation = location.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.resort = { $regex: escapedLocation, $options: 'i' };
    }
    if (maxPrice !== undefined) query.perPerson = { $lte: maxPrice };

    const isPreviousPage = beforeCursor !== undefined;
    const pageCursor = decodeTripCursor(isPreviousPage ? beforeCursor : cursor);
    if (pageCursor) {
      query.$or = isPreviousPage
        ? [
            { start: { $lt: pageCursor.start } },
            { start: pageCursor.start, code: { $lt: pageCursor.code } },
          ]
        : [
            { start: { $gt: pageCursor.start } },
            { start: pageCursor.start, code: { $gt: pageCursor.code } },
          ];
    }

    let trips = await Trip.find(query)
      .sort({ start: isPreviousPage ? -1 : 1, code: isPreviousPage ? -1 : 1 })
      .limit(limit + 1)
      .lean()
      .exec();
    const hasMore = trips.length > limit;
    if (hasMore) trips = trips.slice(0, limit);
    if (isPreviousPage) trips.reverse();

    const firstTrip = trips[0];
    const lastTrip = trips[trips.length - 1];
    return {
      items: trips,
      limit,
      nextCursor: lastTrip && (isPreviousPage || hasMore) ? encodeTripCursor(lastTrip) : null,
      previousCursor:
        firstTrip && (isPreviousPage ? hasMore : Boolean(cursor))
          ? encodeTripCursor(firstTrip)
          : null,
    };
  },

  async recommendTrips({ destination, maxPrice, preferredDays, k }) {
    const query = {};
    if (destination) {
      const escapedDestination = destination.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const destinationPattern = { $regex: escapedDestination, $options: 'i' };
      query.$or = [{ name: destinationPattern }, { resort: destinationPattern }];
    }

    async function* eligibleTrips() {
      for await (const trip of Trip.find(query).cursor()) {
        if (maxPrice === undefined) {
          yield trip;
          continue;
        }
        const price = parseTripPrice(trip.perPerson);
        if (price !== null && price <= maxPrice) yield trip;
      }
    }

    return selectTopK(
      eligibleTrips(),
      k,
      (trip) => scoreTrip(trip, { destination, maxPrice, preferredDays }),
    );
  },

  async findTrip(tripCode) {
    const trip = await Trip.findOne({ code: tripCode }).exec();
    if (!trip) throw new HttpError(404, 'Trip not found.', 'TRIP_NOT_FOUND');
    return trip;
  },

  createTrip(tripData) {
    return Trip.create(tripData);
  },

  async updateTrip(tripCode, tripData) {
    const updatedTrip = await Trip.findOneAndUpdate(
      { code: tripCode },
      { $set: tripData },
      { returnDocument: 'after', runValidators: true },
    ).exec();
    if (!updatedTrip) throw new HttpError(404, 'Trip not found.', 'TRIP_NOT_FOUND');
    return updatedTrip;
  },

  async deleteTrip(tripCode) {
    const deletedTrip = await Trip.findOneAndDelete({ code: tripCode }).exec();
    if (!deletedTrip) throw new HttpError(404, 'Trip not found.', 'TRIP_NOT_FOUND');
  },
});

module.exports = { createTripService };
