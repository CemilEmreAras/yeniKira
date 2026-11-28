const mongoose = require('mongoose');

const CouponUsageSchema = new mongoose.Schema({
  orderId: { type: String, default: null },
  usedAt: { type: Date, default: Date.now },
  customerName: { type: String, default: null },
  customerEmail: { type: String, default: null },
  discountAmount: { type: Number, default: 0 },
  originalAmount: { type: Number, default: 0 },
  finalAmount: { type: Number, default: 0 }
}, { _id: false });

const CouponSchema = new mongoose.Schema({
  code: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    trim: true,
    index: true
  },
  discountType: {
    type: String,
    enum: ['percentage', 'fixed'],
    default: 'percentage'
  },
  discountValue: {
    type: Number,
    required: true,
    min: 0
  },
  maxUsage: {
    type: Number,
    default: 1,
    min: 1
  },
  usedCount: {
    type: Number,
    default: 0,
    min: 0
  },
  minAmount: {
    type: Number,
    default: 0,
    min: 0
  },
  expiresAt: {
    type: Date,
    default: null
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  usageHistory: [CouponUsageSchema],
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true,
  collection: 'coupons'
});

module.exports = mongoose.models.Coupon || mongoose.model('Coupon', CouponSchema);
