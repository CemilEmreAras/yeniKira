const mongoose = require('mongoose');

const ReservationSchema = new mongoose.Schema({
  orderId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  externalRezId: {
    type: String,
    default: null
  },
  status: {
    type: String,
    enum: ['SUCCESS', 'TURVE_ERROR'],
    default: 'SUCCESS',
    index: true
  },
  errorMessage: {
    type: String,
    default: null
  },
  user: {
    name: { type: String, default: '' },
    email: { type: String, default: '' },
    phone: { type: String, default: '' },
    country: { type: String, default: '' }
  },
  car: {
    name: { type: String, default: '' },
    group: { type: String, default: '' }
  },
  pickupDate: { type: String, default: '' },
  dropoffDate: { type: String, default: '' },
  pickupTime: { type: String, default: '10:00' },
  dropoffTime: { type: String, default: '10:00' },
  pickupLocationName: { type: String, default: 'Belirtilmedi' },
  dropoffLocationName: { type: String, default: 'Belirtilmedi' },
  totalPrice: { type: Number, default: 0 },
  currency: { type: String, default: 'EUR' },
  appliedCoupon: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  pendingData: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  // Admin panel: internal note and "handled" marker (e.g. a Türev error that was fixed by phone)
  adminNote: { type: String, default: '' },
  resolvedAt: { type: Date, default: null },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true,
  collection: 'reservations'
});

module.exports = mongoose.models.Reservation || mongoose.model('Reservation', ReservationSchema);
