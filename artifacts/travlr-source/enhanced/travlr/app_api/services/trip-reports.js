const createTripReportService = (Trip) => ({
  tripsByResort() {
    return Trip.aggregate([
      { $match: { perPerson: { $type: 'number', $gte: 0 } } },
      {
        $group: {
          _id: '$resort',
          tripCount: { $sum: 1 },
          averagePrice: { $avg: '$perPerson' },
        },
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          resort: '$_id',
          tripCount: 1,
          averagePrice: { $round: ['$averagePrice', 2] },
        },
      },
    ]).exec();
  },
});

module.exports = { createTripReportService };
