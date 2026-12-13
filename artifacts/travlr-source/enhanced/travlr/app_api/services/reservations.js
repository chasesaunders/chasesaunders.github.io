const HttpError = require('../errors/http-error');
const parseTripPrice = require('../utils/parse-trip-price');

const createReservationService = ({ Trip, Reservation }) => ({
  async createReservation(customerId, { tripCode, travelers }) {
    const trip = await Trip.findOne({ code: tripCode }).exec();
    if (!trip) throw new HttpError(404, 'Trip not found.', 'TRIP_NOT_FOUND');

    const pricePerPerson = parseTripPrice(trip.perPerson);
    if (pricePerPerson === null) {
      throw new HttpError(400, 'This trip does not have a valid price.', 'INVALID_TRIP_PRICE');
    }

    return Reservation.create({
      customer: customerId,
      tripCode: trip.code,
      tripName: trip.name,
      resort: trip.resort,
      departureDate: trip.start,
      travelers,
      pricePerPerson,
    });
  },

  listCustomerReservations(customerId) {
    return Reservation.find({ customer: customerId }).sort({ departureDate: 1 }).lean().exec();
  },

  async cancelCustomerReservation(customerId, reservationId) {
    const reservation = await Reservation.findOneAndUpdate(
      { _id: reservationId, customer: customerId, status: 'confirmed' },
      { $set: { status: 'cancelled' } },
      { returnDocument: 'after' },
    ).exec();
    if (!reservation) {
      throw new HttpError(404, 'Active reservation not found.', 'RESERVATION_NOT_FOUND');
    }
    return reservation;
  },
});

module.exports = { createReservationService };
