const express = require('express');
const router = express.Router();
const { validateCouponAsync } = require('../services/couponStore');
const { rateLimit } = require('../services/rateLimit');

// POST /api/coupons/validate - Müşteri ödeme öncesi kupon doğrulaması
router.post('/validate', rateLimit({ name: 'coupon', limit: 15, windowMs: 15 * 60 * 1000, message: 'Too many coupon attempts. Please try again later.' }), async (req, res) => {
    try {
        const { code, amount, currency } = req.body;
        if (!code || typeof code !== 'string' || code.length > 40) {
            return res.status(400).json({ isValid: false, reason: 'Kupon kodu belirtilmedi.' });
        }

        const result = await validateCouponAsync(code, Number(amount) || 0, typeof currency === 'string' ? currency : 'EUR');
        if (!result.isValid) {
            // Don't reveal whether a code exists, is used up or expired (makes guessing codes harder).
            const minAmount = result.code === 'MIN_AMOUNT_NOT_MET' ? { code: result.code, minAmount: result.minAmount, reason: result.reason } : {};
            return res.status(400).json({ isValid: false, reason: 'Bu kupon kodu geçerli değil.', ...minAmount });
        }

        return res.json(result);
    } catch (error) {
        console.error('❌ Kupon doğrulama hatası:', error.message);
        return res.status(500).json({ isValid: false, reason: 'Kupon doğrulanırken bir hata oluştu.' });
    }
});

module.exports = router;
