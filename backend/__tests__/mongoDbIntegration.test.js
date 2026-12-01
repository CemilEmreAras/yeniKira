const mongoose = require('mongoose');
const { connectDB, isDBConnected } = require('../config/db');
const Reservation = require('../models/Reservation');
const Coupon = require('../models/Coupon');
const PendingReservation = require('../models/PendingReservation');
const { recordReservation, getAllReservations, getReservationByOrderId } = require('../services/reservationStore');
const { createCoupon, validateCoupon, applyCouponUsage, deleteCoupon, getAllCoupons } = require('../services/couponStore');
const { setPendingReservation, getPendingReservation, claimPendingReservation, removePendingReservation, newOrderId } = require('../services/reservationCache');

jest.setTimeout(25000);

// Needs a real database: runs only when MONGODB_URI is set (e.g. a test cluster in CI).
const describeIfMongo = process.env.MONGODB_URI ? describe : describe.skip;

describeIfMongo('MongoDB Atlas Integration & Persistence Tests', () => {
  const createdPendingIds = [];
  beforeAll(async () => {
    await connectDB();
  });

  afterAll(async () => {
    // Test verilerini temizle
    await Reservation.deleteMany({ orderId: { $regex: /^TEST_/ } });
    await Coupon.deleteMany({ code: { $regex: /^TEST_/ } });
    await PendingReservation.deleteMany({ orderId: { $in: createdPendingIds } });
    // Bağlantıyı kapat
    await mongoose.connection.close();
  });

  test('MongoDB Atlas should be connected successfully', () => {
    expect(isDBConnected()).toBe(true);
    expect(mongoose.connection.readyState).toBe(1);
  });

  test('Should record reservation and persist to MongoDB Atlas', async () => {
    const testOrderId = `TEST_REZ_${Date.now()}`;
    const testData = {
      orderId: testOrderId,
      externalRezId: 'TURVE_TEST_123',
      status: 'SUCCESS',
      user: {
        firstName: 'Ahmet',
        lastName: 'Yılmaz',
        email: 'ahmet@example.com',
        phone: '05551234567',
        country: 'TR'
      },
      car: {
        name: 'Renault Clio Test',
        groupName: 'Ekonomik'
      },
      pickupDate: '2026-11-01',
      dropoffDate: '2026-11-05',
      totalPrice: 150,
      currency: 'EUR',
      pendingData: { testPayload: true }
    };

    const recorded = recordReservation(testData);
    expect(recorded.orderId).toBe(testOrderId);

    // MongoDB'ye yazılmasını bekle (kısa gecikme)
    await new Promise(r => setTimeout(r, 1000));

    // MongoDB üzerinden doğrudan sorgula
    const dbDoc = await Reservation.findOne({ orderId: testOrderId }).lean();
    expect(dbDoc).toBeTruthy();
    expect(dbDoc.orderId).toBe(testOrderId);
    expect(dbDoc.externalRezId).toBe('TURVE_TEST_123');
    expect(dbDoc.user.email).toBe('ahmet@example.com');
    expect(dbDoc.totalPrice).toBe(150);

    // Store helper üzerinden de oku
    const fetched = await getReservationByOrderId(testOrderId);
    expect(fetched).toBeTruthy();
    expect(fetched.orderId).toBe(testOrderId);
  });

  test('Should create, validate and persist Coupon in MongoDB Atlas', async () => {
    const testCode = `TEST_DISCOUNT_${Date.now()}`;
    const created = createCoupon({
      code: testCode,
      discountType: 'percentage',
      discountValue: 15,
      maxUsage: 1,
      minAmount: 100
    });

    expect(created.code).toBe(testCode);
    expect(created.discountValue).toBe(15);

    // MongoDB'ye yazılmasını bekle
    await new Promise(r => setTimeout(r, 1000));

    const dbCoupon = await Coupon.findOne({ code: testCode }).lean();
    expect(dbCoupon).toBeTruthy();
    expect(dbCoupon.code).toBe(testCode);
    expect(dbCoupon.discountValue).toBe(15);
    expect(dbCoupon.maxUsage).toBe(1);
    expect(dbCoupon.usedCount).toBe(0);

    // Kupon doğrulama testi
    const validation = validateCoupon(testCode, 200, 'EUR');
    expect(validation.isValid).toBe(true);
    expect(validation.discountAmount).toBe(30);
    expect(validation.finalAmount).toBe(170);

    // Kupon kullanımını uygula (tek seferlik kullanım dolacak)
    const updated = applyCouponUsage(testCode, {
      orderId: 'TEST_ORDER_99',
      customerName: 'Test Müşteri',
      discountAmount: 30,
      finalAmount: 170
    });

    expect(updated.usedCount).toBe(1);
    expect(updated.isActive).toBe(false);

    // İkinci denemede geçersiz olmalı (limit doldu)
    const secondValidation = validateCoupon(testCode, 200, 'EUR');
    expect(secondValidation.isValid).toBe(false);

    // Temizle
    deleteCoupon(testCode);
  });

  test('Should store, read and claim a PendingReservation exactly once via MongoDB Atlas', async () => {
    const pendingOrderId = newOrderId();
    createdPendingIds.push(pendingOrderId);
    await setPendingReservation(pendingOrderId, { orderId: pendingOrderId, amount: 250 });

    const dbPending = await PendingReservation.findOne({ orderId: pendingOrderId }).lean();
    expect(dbPending).toBeTruthy();
    expect(dbPending.status).toBe('PENDING');
    expect(dbPending.data.amount).toBe(250);

    const retrieved = await getPendingReservation(pendingOrderId);
    expect(retrieved.data.amount).toBe(250);

    // Two concurrent claims: only one wins.
    const [a, b] = await Promise.all([claimPendingReservation(pendingOrderId), claimPendingReservation(pendingOrderId)]);
    expect([a, b].filter(Boolean)).toHaveLength(1);

    await removePendingReservation(pendingOrderId);
  });
});
