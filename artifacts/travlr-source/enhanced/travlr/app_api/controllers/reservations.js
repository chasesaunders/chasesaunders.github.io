const Reservation = require('../models/reservation');
const Trip = require('../models/travlr');
const { createReservationService } = require('../services/reservations');

const reservationService = createReservationService({ Trip, Reservation });

const createReservation = async (req, res) => {
  const reservation = await reservationService.createReservation(req.user._id, req.validated.body);
  return res.status(201).json(reservation);
};

const listMyReservations = async (req, res) => {
  const reservations = await reservationService.listCustomerReservations(req.user._id);
  return res.json(reservations);
};

const cancelReservation = async (req, res) => {
  const reservation = await reservationService.cancelCustomerReservation(
    req.user._id,
    req.validated.params.id,
  );
  return res.json(reservation);
};

module.exports = { createReservation, listMyReservations, cancelReservation };
