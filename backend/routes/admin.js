const express = require('express');
const crypto = require('crypto');
const { clientIp } = require('../services/rateLimit');
const router = express.Router();
const { getAllReservations, getReservationByOrderId, recordReservation, deleteReservation } = require('../services/reservationStore');
const { saveReservation } = require('../services/externalApiService');
const { addReservedCar } = require('../services/reservationCache');
const { getExchangeRates } = require('../services/currencyService');
const { computeAdminAnalytics, enrichReservationRecord } = require('../services/analyticsService');

// Brute-force ve kaba kuvvet saldırılarına karşı IP bazlı koruma
const loginAttempts = new Map(); // ip -> { count: number, blockedUntil: number, firstAttempt: number }

const rateLimitCheck = (ip) => {
    const now = Date.now();
    const attempt = loginAttempts.get(ip);
    if (attempt) {
        if (attempt.blockedUntil && attempt.blockedUntil > now) {
            const waitSeconds = Math.ceil((attempt.blockedUntil - now) / 1000);
            return { blocked: true, waitSeconds };
        }
        if (now - attempt.firstAttempt > 300000) { // 5 dakikada bir sıfırla
            loginAttempts.delete(ip);
        }
    }
    return { blocked: false };
};

const recordFailedAttempt = (ip) => {
    const now = Date.now();
    const attempt = loginAttempts.get(ip) || { count: 0, firstAttempt: now, blockedUntil: 0 };
    attempt.count += 1;
    if (attempt.count >= 5) { // 5 hatalı denemede IP'yi 15 dakika engelle
        attempt.blockedUntil = now + 15 * 60 * 1000;
        console.warn(`🚨 Admin paneline çok fazla hatalı giriş denemesi! IP ${ip} 15 dakika engellendi.`);
    }
    loginAttempts.set(ip, attempt);
};

const resetAttempts = (ip) => {
    loginAttempts.delete(ip);
};

// Constant-time comparison (compares SHA-256 digests so lengths never leak).
const keysMatch = (given, expected) => {
    const a = crypto.createHash('sha256').update(String(given)).digest();
    const b = crypto.createHash('sha256').update(String(expected)).digest();
    return crypto.timingSafeEqual(a, b);
};

const authMiddleware = (req, res, next) => {
    const ip = clientIp(req);
    // Only a real loopback connection (local development) skips the lockout.
    const remote = req.socket?.remoteAddress || '';
    const isLocalhost = !req.headers['x-forwarded-for'] && !req.headers['x-real-ip']
        && (remote === '127.0.0.1' || remote === '::1' || remote === '::ffff:127.0.0.1');

    // 1. Brute-force lockout
    if (!isLocalhost) {
        const { blocked, waitSeconds } = rateLimitCheck(ip);
        if (blocked) {
            return res.status(429).json({
                error: `Çok fazla hatalı giriş denemesi yapıldı. Güvenlik nedeniyle IP adresiniz geçici olarak kilitlendi. Lütfen ${waitSeconds} saniye sonra tekrar deneyin.`
            });
        }
    }

    // 2. Key only from the header; the panel is disabled when ADMIN_SECRET_KEY is not set.
    const key = (typeof req.headers['x-admin-key'] === 'string' ? req.headers['x-admin-key'] : '').trim();
    const envKey = (process.env.ADMIN_SECRET_KEY || '').trim();
    const isValid = Boolean(envKey) && Boolean(key) && keysMatch(key, envKey);

    if (!isValid) {
        if (!isLocalhost) recordFailedAttempt(ip);
        return res.status(401).json({ error: 'Yetkisiz erişim. Geçersiz Admin Anahtarı.' });
    }

    resetAttempts(ip);
    next();
};

// GET /api/admin/reservations - Tüm onaylanan/hatalı rezervasyonları getir (bölge, lokasyon ve PayPart kâr bilgisi ile zenginleştirilmiş)
router.get('/reservations', authMiddleware, async (req, res) => {
    try {
        const displayCurrency = (req.query.displayCurrency || 'EUR').toUpperCase();
        const [reservations, rates] = await Promise.all([
            getAllReservations(),
            getExchangeRates('EUR').catch(() => null)
        ]);
        const enriched = reservations.map(r => enrichReservationRecord(r, displayCurrency, rates));
        res.json({
            success: true,
            count: enriched.length,
            reservations: enriched
        });
    } catch (error) {
        console.error('❌ Admin rezervasyon listesi hatası:', error.message);
        res.status(500).json({ error: 'Rezervasyonlar yüklenemedi' });
    }
});

// GET /api/admin/analytics - Lokasyon, Bölge ve Dönem (Aylık / 3 Aylık / Yıllık) bazlı finansal analiz
router.get('/analytics', authMiddleware, async (req, res) => {
    try {
        const {
            period = 'monthly',
            region = 'ALL',
            location = 'ALL',
            status = 'ALL',
            startDate = '',
            endDate = '',
            excludeTest = 'true',
            displayCurrency = 'EUR'
        } = req.query;

        const [reservations, rates] = await Promise.all([
            getAllReservations(),
            getExchangeRates('EUR').catch(() => null)
        ]);

        const analytics = computeAdminAnalytics(reservations, {
            period: ['monthly', 'quarterly', 'yearly'].includes(period) ? period : 'monthly',
            region,
            location,
            status,
            startDate,
            endDate,
            excludeTest: excludeTest !== 'false',
            displayCurrency: ['EUR', 'TRY', 'USD', 'GBP'].includes(displayCurrency.toUpperCase())
                ? displayCurrency.toUpperCase()
                : 'EUR'
        }, rates);

        res.json({
            success: true,
            ...analytics,
            rates: rates || { EUR: 1, TRY: 38.5, USD: 1.08, GBP: 0.85 }
        });
    } catch (error) {
        console.error('❌ Admin analiz hatası:', error.message);
        res.status(500).json({ error: 'Analiz verileri hesaplanamadı' });
    }
});

// POST /api/admin/retry-turve - Türev API'ye düşmeyen rezervasyonu manuel tekrar gönder
router.post('/retry-turve', authMiddleware, async (req, res) => {
    try {
        const { orderId } = req.body;
        if (!orderId) {
            return res.status(400).json({ error: 'OrderId gereklidir' });
        }

        const record = await getReservationByOrderId(orderId);
        if (!record || !record.pendingData) {
            return res.status(404).json({ error: 'Rezervasyon veya ham ham veri bulunamadı' });
        }

        const pendingData = record.pendingData;
        console.log(`🔄 Admin manuel Türev API tekrar gönderme başlatıldı: ${orderId}`);

        const {
            pickupId,
            dropoffId,
            user,
            carsParkId,
            groupId,
            rezId,
            pickupDate,
            dropoffDate,
            pickupHour = 10,
            pickupMin = 0,
            dropoffHour = 10,
            dropoffMin = 0,
            pickupLocation,
            dropoffLocation,
            currency,
            extras = {},
            calculatedBasePrice,
            car
        } = pendingData;

        const externalReservation = await saveReservation({
            pickupId,
            dropoffId,
            name: user.firstName,
            surname: user.lastName,
            mobilePhone: user.phone,
            mailAddress: user.email,
            rentalId: user.licenseNumber || user.passportNo || '',
            carsParkId,
            groupId,
            rezId,
            pickupDate,
            dropoffDate,
            pickupHour,
            pickupMin,
            dropoffHour,
            dropoffMin,
            address: pickupLocation?.address || '',
            district: pickupLocation?.district || '',
            city: pickupLocation?.city || '',
            country: user.country || '',
            flightNumber: user.flightNumber || '',
            currency: currency || car?.currency || 'EURO',
            babySeat: extras.babySeat ? 'ON' : 'OFF',
            navigation: extras.navigation ? 'ON' : 'OFF',
            additionalDriver: extras.additionalDriver ? 'ON' : 'OFF',
            cdw: extras.cdw ? 'ON' : 'OFF',
            scdw: extras.scdw ? 'ON' : 'OFF',
            lcf: extras.lcf ? 'ON' : 'OFF',
            youngDriver: extras.youngDriver ? 'ON' : 'OFF',
            yourRezId: orderId,
            yourRentPrice: calculatedBasePrice || 0,
            yourExtraPrice: extras.totalExtraPrice || 0,
            yourDropPrice: dropoffLocation?.sameLocation ? 0 : (car?.drop || 0),
            paymentType: 1
        });

        const externalRezId = Array.isArray(externalReservation)
            ? (externalReservation[0]?.rez_id || externalReservation[0]?.id)
            : (externalReservation?.rez_id || externalReservation?.id || orderId);

        if (rezId && carsParkId) {
            addReservedCar(rezId, carsParkId, pickupDate, dropoffDate);
        }

        // Güncellenmiş başarılı kaydı kaydet
        recordReservation({
            ...record,
            externalRezId,
            status: 'SUCCESS',
            errorMessage: null
        });

        res.json({
            success: true,
            message: 'Rezervasyon Türev Sistemine başarıyla aktarıldı!',
            externalRezId
        });

    } catch (error) {
        console.error('❌ Admin manuel Türev gonderme hatasi:', error.message);
        res.status(500).json({ error: 'Türev API aktarımı başarısız oldu', details: error.message });
    }
});

// DELETE /api/admin/reservations/:orderId - Rezervasyon kaydını sil
router.delete('/reservations/:orderId', authMiddleware, async (req, res) => {
    try {
        const { orderId } = req.params;
        if (!orderId) {
            return res.status(400).json({ error: 'OrderId gereklidir' });
        }

        const deleted = await deleteReservation(orderId);
        if (!deleted) {
            return res.status(404).json({ error: 'Rezervasyon bulunamadı veya zaten silinmiş.' });
        }

        res.json({
            success: true,
            message: `${orderId} numaralı rezervasyon başarıyla silindi.`
        });
    } catch (error) {
        console.error('❌ Admin rezervasyon silme hatası:', error.message);
        res.status(500).json({ error: 'Rezervasyon silinemedi', details: error.message });
    }
});

// ==========================================
// KUPON YÖNETİMİ ENDPOINTLERİ
// ==========================================

const {
    getAllCoupons,
    createCouponAsync,
    updateCouponAsync,
    deleteCouponAsync
} = require('../services/couponStore');

// GET /api/admin/coupons - Tüm kuponları listele
router.get('/coupons', authMiddleware, async (req, res) => {
    try {
        res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        const coupons = await getAllCoupons();
        res.json({
            success: true,
            coupons
        });
    } catch (error) {
        console.error('❌ Admin kupon listesi hatası:', error.message);
        res.status(500).json({ error: 'Kuponlar yüklenemedi' });
    }
});

// POST /api/admin/coupons - Yeni kupon oluştur
router.post('/coupons', authMiddleware, async (req, res) => {
    try {
        const { code, discountType, discountValue, maxUsage, minAmount, expiresAt, isActive } = req.body;
        const coupon = await createCouponAsync({
            code,
            discountType,
            discountValue,
            maxUsage,
            minAmount,
            expiresAt,
            isActive
        });
        res.status(201).json({
            success: true,
            message: 'Kupon başarıyla oluşturuldu.',
            coupon
        });
    } catch (error) {
        console.error('❌ Kupon oluşturma hatası:', error.message);
        res.status(400).json({ error: error.message });
    }
});

// PUT /api/admin/coupons/:code/toggle - Kupon durumunu aktif/pasif yap
router.put('/coupons/:code/toggle', authMiddleware, async (req, res) => {
    try {
        const { code } = req.params;
        const { isActive } = req.body;
        const updated = await updateCouponAsync(code, { isActive });
        res.json({
            success: true,
            message: `Kupon ${updated.isActive ? 'aktif' : 'pasif'} duruma getirildi.`,
            coupon: updated
        });
    } catch (error) {
        console.error('❌ Kupon durum güncelleme hatası:', error.message);
        res.status(400).json({ error: error.message });
    }
});

// DELETE /api/admin/coupons/:code - Kupon sil
router.delete('/coupons/:code', authMiddleware, async (req, res) => {
    try {
        const { code } = req.params;
        const deleted = await deleteCouponAsync(code);
        if (!deleted) {
            return res.status(404).json({ error: 'Kupon bulunamadı' });
        }
        res.json({
            success: true,
            message: 'Kupon başarıyla silindi.'
        });
    } catch (error) {
        console.error('❌ Kupon silme hatası:', error.message);
        res.status(400).json({ error: error.message });
    }
});

module.exports = router;
