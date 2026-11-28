const mongoose = require('mongoose');

const PendingReservationSchema = new mongoose.Schema({
  orderId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  data: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now,
    expires: 86400 // Otomatik silinme (TTL: 24 saat)
  }
}, {
  collection: 'pending_reservations'
});

module.exports = mongoose.models.PendingReservation || mongoose.model('PendingReservation', PendingReservationSchema);
