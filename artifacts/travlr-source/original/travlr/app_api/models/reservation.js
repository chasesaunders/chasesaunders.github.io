const mongoose = require('mongoose');

const reservationSchema = new mongoose.Schema({
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  tripCode: { type: String, required: true, index: true },
  tripName: { type: String, required: true },
  resort: { type: String, required: true },
  departureDate: { type: Date, required: true },
  travelers: { type: Number, min: 1, max: 12, required: true },
  pricePerPerson: { type: Number, min: 0, required: true },
  status: { type: String, enum: ['confirmed', 'cancelled'], default: 'confirmed' },
}, { timestamps: true });

module.exports = mongoose.model('Reservation', reservationSchema);