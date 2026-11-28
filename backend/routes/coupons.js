const express = require('express');
const router = express.Router();
const { validateCouponAsync } = require('../services/couponStore');

// POST /api/coupons/validate - Müşteri ödeme öncesi kupon doğrulaması
router.post('/validate', async (req, res) => {
    try {
        const { code, amount, currency } = req.body;
        if (!code) {
            return res.status(400).json({ isValid: false, reason: 'Kupon kodu belirtilmedi.' });
        }

        const result = await validateCouponAsync(code, amount, currency);
        if (!result.isValid) {
            return res.status(400).json(result);
        }

        return res.json(result);
    } catch (error) {
        console.error('❌ Kupon doğrulama hatası:', error.message);
        return res.status(500).json({ isValid: false, reason: 'Kupon doğrulanırken bir hata oluştu.' });
    }
});

module.exports = router;
