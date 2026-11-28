const fs = require('fs');
const path = require('path');
const couponStore = require('../services/couponStore');

describe('Coupon Management & Validation Service', () => {
    const testCode1 = 'TESTPERCENT10';
    const testCode2 = 'TESTFIXED25';
    const testCodeSingle = 'TESTSINGLEUSE';

    beforeAll(() => {
        couponStore.deleteCoupon(testCode1);
        couponStore.deleteCoupon(testCode2);
        couponStore.deleteCoupon(testCodeSingle);
    });

    afterAll(() => {
        // Test kuponlarını temizle
        couponStore.deleteCoupon(testCode1);
        couponStore.deleteCoupon(testCode2);
        couponStore.deleteCoupon(testCodeSingle);
    });

    test('should create a percentage coupon successfully', () => {
        const coupon = couponStore.createCoupon({
            code: testCode1,
            discountType: 'percentage',
            discountValue: 10,
            maxUsage: 5,
            minAmount: 50,
            isActive: true
        });

        expect(coupon.code).toBe(testCode1);
        expect(coupon.discountType).toBe('percentage');
        expect(coupon.discountValue).toBe(10);
        expect(coupon.maxUsage).toBe(5);
        expect(coupon.usedCount).toBe(0);
        expect(coupon.isActive).toBe(true);
    });

    test('should prevent creating duplicate coupon code', () => {
        expect(() => {
            couponStore.createCoupon({
                code: testCode1,
                discountType: 'percentage',
                discountValue: 15
            });
        }).toThrow();
    });

    test('should create a fixed discount coupon successfully', () => {
        const coupon = couponStore.createCoupon({
            code: testCode2,
            discountType: 'fixed',
            discountValue: 25,
            maxUsage: 10,
            isActive: true
        });

        expect(coupon.code).toBe(testCode2);
        expect(coupon.discountType).toBe('fixed');
        expect(coupon.discountValue).toBe(25);
    });

    test('should correctly validate and calculate percentage discount', () => {
        const result = couponStore.validateCoupon(testCode1, 150, 'EUR');
        expect(result.isValid).toBe(true);
        expect(result.discountAmount).toBe(15); // 150 * 10% = 15
        expect(result.finalAmount).toBe(135);
    });

    test('should correctly validate and calculate fixed discount', () => {
        const result = couponStore.validateCoupon(testCode2, 100, 'EUR');
        expect(result.isValid).toBe(true);
        expect(result.discountAmount).toBe(25);
        expect(result.finalAmount).toBe(75);
    });

    test('should enforce minimum booking amount', () => {
        // testCode1 has minAmount: 50
        const result = couponStore.validateCoupon(testCode1, 40, 'EUR');
        expect(result.isValid).toBe(false);
        expect(result.reason).toContain('en az 50 EUR');
    });

    test('should reject invalid / non-existent coupon', () => {
        const result = couponStore.validateCoupon('NONEXISTENTCODE', 100, 'EUR');
        expect(result.isValid).toBe(false);
        expect(result.reason).toContain('Geçersiz');
    });

    test('should handle single-use coupon lifecycle strictly', () => {
        const singleCoupon = couponStore.createCoupon({
            code: testCodeSingle,
            discountType: 'percentage',
            discountValue: 20,
            maxUsage: 1, // TEK SEFERLİK
            isActive: true
        });

        expect(singleCoupon.maxUsage).toBe(1);

        // İlk deneme geçerli olmalı
        const firstValidation = couponStore.validateCoupon(testCodeSingle, 200, 'EUR');
        expect(firstValidation.isValid).toBe(true);
        expect(firstValidation.discountAmount).toBe(40); // 200 * 20% = 40
        expect(firstValidation.finalAmount).toBe(160);

        // Kullanım simülasyonu (Ödeme onaylandı)
        couponStore.applyCouponUsage(testCodeSingle, {
            orderId: 'ORD-12345',
            customerName: 'Test Müşteri',
            customerEmail: 'test@example.com',
            discountAmount: 40,
            originalAmount: 200,
            finalAmount: 160
        });

        // 2. Deneme: Artık limit dolduğu için geçersiz olmalı!
        const secondValidation = couponStore.validateCoupon(testCodeSingle, 200, 'EUR');
        expect(secondValidation.isValid).toBe(false);
        expect(secondValidation.reason).toContain('limiti dolmuştur');
    });

    test('should toggle coupon active status', () => {
        couponStore.updateCoupon(testCode1, { isActive: false });
        const validation = couponStore.validateCoupon(testCode1, 100, 'EUR');
        expect(validation.isValid).toBe(false);
        expect(validation.reason).toContain('aktif değil');

        // Geri aktif et
        couponStore.updateCoupon(testCode1, { isActive: true });
        const reValidation = couponStore.validateCoupon(testCode1, 100, 'EUR');
        expect(reValidation.isValid).toBe(true);
    });
});
