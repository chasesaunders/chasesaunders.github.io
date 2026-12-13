const Trip = require('../models/travlr');

const numericPrice = (value) => Number(String(value).replace(/[^0-9.]/g, '')) || 0;

const tripsList = async (req, res) => {
  try {
    const query = {};
    const location = String(req.query.location || '').trim();
    if (location) {
      const escapedLocation = location.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.resort = { $regex: escapedLocation, $options: 'i' };
    }
    let trips = await Trip.find(query).exec();
    if (req.query.maxPrice !== undefined) {
      const maxPrice = Number(req.query.maxPrice);
      if (!Number.isFinite(maxPrice) || maxPrice < 0) {
        return res.status(400).json({ message: 'maxPrice must be a non-negative number.' });
      }
      trips = trips.filter((trip) => numericPrice(trip.perPerson) <= maxPrice);
    }
    return res.json(trips);
  } catch (error) {
    return res.status(500).json({ message: 'Unable to retrieve trips.' });
  }
};

const tripsReadOne = async (req, res) => {
  try {
    const trip = await Trip.findOne({ code: req.params.tripCode }).exec();
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found.' });
    }
    return res.json(trip);
  } catch (error) {
    return res.status(500).json({ message: 'Unable to retrieve trip.' });
  }
};

const tripsAddOne = async (req, res) => {
  try {
    const trip = await Trip.create(req.body);
    return res.status(201).json(trip);
  } catch (error) {
    return res.status(400).json({ message: 'Unable to add trip.', error: error.message });
  }
};

const tripsUpdateTrip = async (req, res) => {
  try {
    const updatedTrip = await Trip.findOneAndUpdate(
      { code: req.params.tripCode },
      {
        $set: {
          code: req.body.code,
          name: req.body.name,
          length: req.body.length,
          start: req.body.start,
          resort: req.body.resort,
          perPerson: req.body.perPerson,
          image: req.body.image,
          description: req.body.description,
        },
      },
      { returnDocument: 'after', runValidators: true },
    ).exec();

    if (!updatedTrip) {
      return res.status(404).json({ message: 'Trip not found.' });
    }

    return res.json(updatedTrip);
  } catch (error) {
    return res.status(400).json({ message: 'Unable to update trip.', error: error.message });
  }
};

const tripsDeleteOne = async (req, res) => {
  try {
    const deletedTrip = await Trip.findOneAndDelete({ code: req.params.tripCode }).exec();
    if (!deletedTrip) {
      return res.status(404).json({ message: 'Trip not found.' });
    }
    return res.status(204).end();
  } catch (error) {
    return res.status(500).json({ message: 'Unable to delete trip.' });
  }
};

module.exports = { tripsList, tripsReadOne, tripsAddOne, tripsUpdateTrip, tripsDeleteOne };