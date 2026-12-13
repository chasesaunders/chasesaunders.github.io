const mongoose = require('mongoose');

const tripSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, index: true },
  name: { type: String, required: true, index: true },
  length: { type: String, required: true },
  start: { type: Date, required: true },
  resort: { type: String, required: true },
  perPerson: { type: Number, required: true, min: 0 },
  image: { type: String, required: true },
  description: { type: String, required: true },
});

tripSchema.index(
  { start: 1, code: 1, perPerson: 1 },
  { name: 'trip_search_page_price' },
);

module.exports = mongoose.model('trips', tripSchema);