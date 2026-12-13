const Trip = require('../models/travlr');
const { createTripService } = require('../services/trips');

const tripService = createTripService(Trip);

const tripsList = async (req, res) => {
  const page = await tripService.listTrips(req.validated.query);
  return res.json(page);
};

const tripsRecommend = async (req, res) => {
  const recommendations = await tripService.recommendTrips(req.validated.query);
  return res.json(recommendations.map(({ trip, score }) => ({ ...trip.toObject(), score })));
};

const tripsReadOne = async (req, res) => {
  const trip = await tripService.findTrip(req.validated.params.tripCode);
  return res.json(trip);
};

const tripsAddOne = async (req, res) => {
  const trip = await tripService.createTrip(req.validated.body);
  return res.status(201).json(trip);
};

const tripsUpdateTrip = async (req, res) => {
  const trip = await tripService.updateTrip(req.validated.params.tripCode, req.validated.body);
  return res.json(trip);
};

const tripsDeleteOne = async (req, res) => {
  await tripService.deleteTrip(req.validated.params.tripCode);
  return res.status(204).end();
};

module.exports = {
  tripsList,
  tripsRecommend,
  tripsReadOne,
  tripsAddOne,
  tripsUpdateTrip,
  tripsDeleteOne,
};
