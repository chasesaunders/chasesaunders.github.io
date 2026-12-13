require('dotenv').config();
require('../app_api/models/db');

const mongoose = require('mongoose');
const Trip = require('../app_api/models/travlr');
const { migrateTripPrices } = require('../app_api/services/trip-price-migration');

const run = async () => {
  await mongoose.connection.asPromise();
  const apply = process.argv.includes('--apply');
  const result = await migrateTripPrices(Trip.collection, apply);

  console.log(`Scanned ${result.scanned} trip records.`);
  console.log(`Prices ready to convert: ${result.updates.length}.`);

  if (result.invalidTrips.length > 0) {
    console.error('Migration stopped; these values require manual review:');
    for (const trip of result.invalidTrips) console.error(JSON.stringify(trip));
    process.exitCode = 1;
    return;
  }

  if (!apply) {
    console.log('Dry run only. Re-run with -- --apply to write the numeric prices.');
    return;
  }

  if (!result.applied) {
    console.log('All trip prices are already numeric; no changes were needed.');
    return;
  }

  console.log(`Converted ${result.converted} prices. Verified no string prices remain.`);
};

run()
  .catch((error) => {
    console.error('Trip price migration failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
