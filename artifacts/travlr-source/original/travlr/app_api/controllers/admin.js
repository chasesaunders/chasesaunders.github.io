const mongoose = require('mongoose');
const User = require('../models/user');

const listCustomers = async (req, res) => {
  try {
    const customers = await User.find({ role: 'customer' })
      .select('name email active createdAt')
      .sort({ createdAt: -1 })
      .lean()
      .exec();
    return res.json(customers);
  } catch (error) {
    return res.status(500).json({ message: 'Unable to retrieve customers.' });
  }
};

const updateCustomerStatus = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id) || typeof req.body.active !== 'boolean') {
    return res.status(400).json({ message: 'Provide a valid customer id and active status.' });
  }
  try {
    const customer = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'customer' },
      { $set: { active: req.body.active } },
      { returnDocument: 'after', runValidators: true },
    ).select('name email active createdAt').lean().exec();
    if (!customer) {
      return res.status(404).json({ message: 'Customer not found.' });
    }
    return res.json(customer);
  } catch (error) {
    return res.status(500).json({ message: 'Unable to update customer status.' });
  }
};

module.exports = { listCustomers, updateCustomerStatus };