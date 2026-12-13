const fs = require('fs');
const path = require('path');
const mongoose = require('./db');
const Trip = require('./travlr');

const seed = async () => {
  try {
    await mongoose.connection.asPromise();
    const tripsPath = path.join(__dirname, '..', '..', 'data', 'trips.json');
    const trips = JSON.parse(fs.readFileSync(tripsPath, 'utf8'));
    await Trip.deleteMany({});
    const insertedTrips = await Trip.insertMany(trips);
    console.log(`Seeded ${insertedTrips.length} trips into MongoDB.`);
  } catch (error) {
    console.error('Failed to seed trips:', error);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seed();