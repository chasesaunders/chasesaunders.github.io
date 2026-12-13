require('dotenv').config();
require('../app_api/models/db');

const mongoose = require('mongoose');
const Trip = require('../app_api/models/travlr');

const summarize = (explain) => ({
  nReturned: explain.executionStats.nReturned,
  totalKeysExamined: explain.executionStats.totalKeysExamined,
  totalDocsExamined: explain.executionStats.totalDocsExamined,
  winningPlan: explain.queryPlanner.winningPlan,
});

const run = async () => {
  await mongoose.connection.asPromise();
  await Trip.collection.createIndex(
    { start: 1, code: 1, perPerson: 1 },
    { name: 'trip_search_page_price' },
  );
  const maxPrice = Number(process.env.EXPLAIN_MAX_PRICE || 1000);
  const filter = { perPerson: { $lte: maxPrice } };
  const baseline = await Trip.find(filter)
    .sort({ start: 1, code: 1 })
    .limit(11)
    .hint({ $natural: 1 })
    .explain('executionStats');
  const indexed = await Trip.find(filter)
    .sort({ start: 1, code: 1 })
    .limit(11)
    .hint('trip_search_page_price')
    .explain('executionStats');

  console.log(
    JSON.stringify(
      {
        filter,
        baselineCollectionScan: summarize(baseline),
        compoundIndex: summarize(indexed),
      },
      null,
      2,
    ),
  );
};

run()
  .catch((error) => {
    console.error('Trip query explain failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
