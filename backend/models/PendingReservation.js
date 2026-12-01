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
  // PENDING -> PROCESSING (one callback claimed it) -> DONE / FAILED
  status: {
    type: String,
    enum: ['PENDING', 'PROCESSING', 'DONE', 'FAILED'],
    default: 'PENDING',
    index: true
  },
  // Outcome kept so a repeated bank callback gets the same answer
  result: {
    type: mongoose.Schema.Types.Mixed,
    default: null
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
