const mongoose = require('mongoose');

// One rental-conditions PDF per country. `key` is the normalised country name from the rental system.
const RentalTermsSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true, index: true },
  country: { type: String, required: true },
  fileName: { type: String, default: 'rental-conditions.pdf' },
  size: { type: Number, default: 0 },
  data: { type: Buffer, required: true }
}, {
  timestamps: true,
  collection: 'rental_terms'
});

module.exports = mongoose.models.RentalTerms || mongoose.model('RentalTerms', RentalTermsSchema);
