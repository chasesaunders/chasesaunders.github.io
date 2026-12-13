const User = require('../models/user');
const Trip = require('../models/travlr');
const { createTripReportService } = require('../services/trip-reports');
const HttpError = require('../errors/http-error');
const tripReportService = createTripReportService(Trip);

const listCustomers = async (req, res) => {
  const customers = await User.find({ role: 'customer' })
    .select('name email active createdAt')
    .sort({ createdAt: -1 })
    .lean()
    .exec();
  return res.json(customers);
};

const updateCustomerStatus = async (req, res) => {
  const customer = await User.findOneAndUpdate(
    { _id: req.validated.params.id, role: 'customer' },
    { $set: { active: req.validated.body.active } },
    { returnDocument: 'after', runValidators: true },
  )
    .select('name email active createdAt')
    .lean()
    .exec();
  if (!customer) throw new HttpError(404, 'Customer not found.', 'CUSTOMER_NOT_FOUND');
  return res.json(customer);
};

const tripsByResort = async (req, res) => {
  const report = await tripReportService.tripsByResort();
  return res.json(report);
};

module.exports = { listCustomers, updateCustomerStatus, tripsByResort };
