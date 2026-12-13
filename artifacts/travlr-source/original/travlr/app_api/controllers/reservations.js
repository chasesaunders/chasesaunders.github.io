const mongoose = require('mongoose');
const Reservation = require('../models/reservation');
const Trip = require('../models/travlr');

const parsePrice = (price) => Number(String(price).replace(/[^0-9.]/g, ''));

const createReservation = async (req, res) => {
  const tripCode = String(req.body.tripCode || '').trim();
  const travelers = Number(req.body.travelers);
  if (!tripCode || !Number.isInteger(travelers) || travelers < 1 || travelers > 12) {
    return res.status(400).json({ message: 'Choose a trip and enter between 1 and 12 travelers.' });
  }

  try {
    const trip = await Trip.findOne({ code: tripCode }).exec();
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found.' });
    }
    const pricePerPerson = parsePrice(trip.perPerson);
    if (!Number.isFinite(pricePerPerson)) {
      return res.status(400).json({ message: 'This trip does not have a valid price.' });
    }
    const reservation = await Reservation.create({
      customer: req.user._id,
      tripCode: trip.code,
      tripName: trip.name,
      resort: trip.resort,
      departureDate: trip.start,
      travelers,
      pricePerPerson,
    });
    return res.status(201).json(reservation);
  } catch (error) {
    return res.status(500).json({ message: 'Unable to create the reservation.' });
  }
};

const listMyReservations = async (req, res) => {
  try {
    const reservations = await Reservation.find({ customer: req.user._id }).sort({ departureDate: 1 }).lean().exec();
    return res.json(reservations);
  } catch (error) {
    return res.status(500).json({ message: 'Unable to retrieve your itinerary.' });
  }
};

const cancelReservation = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid reservation id.' });
  }
  try {
    const reservation = await Reservation.findOneAndUpdate(
      { _id: req.params.id, customer: req.user._id, status: 'confirmed' },
      { $set: { status: 'cancelled' } },
      { returnDocument: 'after' },
    ).exec();
    if (!reservation) {
      return res.status(404).json({ message: 'Active reservation not found.' });
    }
    return res.json(reservation);
  } catch (error) {
    return res.status(500).json({ message: 'Unable to cancel the reservation.' });
  }
};

module.exports = { createReservation, listMyReservations, cancelReservation };