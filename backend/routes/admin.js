const express = require('express');
const crypto = require('crypto');
const { clientIp } = require('../services/rateLimit');
const router = express.Router();
const { getAllReservations, getReservationByOrderId, deleteReservation, updateReservationFields } = require('../services/reservationStore');
const { buildTurevBooking, extractRezId } = require('../services/turevBooking');
const { connectDB, isDBConnected } = require('../config/db');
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

// POST /api/admin/retry-turve - Türev'e düşmeyen (ödemesi alınmış) rezervasyonu tekrar gönder
router.post('/retry-turve', authMiddleware, async (req, res) => {
    try {
        const orderId = typeof req.body?.orderId === 'string' ? req.body.orderId : '';
        if (!orderId) {
            return res.status(400).json({ error: 'OrderId gereklidir' });
        }

        const record = await getReservationByOrderId(orderId);
        if (!record || !record.pendingData) {
            return res.status(404).json({ error: "Rezervasyonun ham verisi bulunamadı; Türev'e manuel girilmesi gerekiyor." });
        }
        if (record.status === 'SUCCESS' && record.externalRezId) {
            return res.status(409).json({ error: "Bu rezervasyon zaten Türev'de kayıtlı.", externalRezId: record.externalRezId });
        }

        const pd = record.pendingData;
        const externalReservation = await saveReservation(buildTurevBooking(pd, orderId));
        const externalRezId = extractRezId(externalReservation);
        if (!externalRezId) {
            return res.status(502).json({ error: "Türev rezervasyon numarası döndürmedi." });
        }

        if (pd.rezId && pd.carsParkId) addReservedCar(pd.rezId, pd.carsParkId, pd.pickupDate, pd.dropoffDate);

        const updated = await updateReservationFields(orderId, {
            status: 'SUCCESS',
            externalRezId: String(externalRezId),
            errorMessage: null
        });

        res.json({
            success: true,
            message: "Rezervasyon Türev sistemine aktarıldı.",
            externalRezId,
            reservation: updated
        });
    } catch (error) {
        console.error('❌ Admin Türev tekrar gönderme hatası:', error.message);
        res.status(500).json({ error: 'Türev aktarımı başarısız oldu', details: error.message });
    }
});

// PATCH /api/admin/reservations/:orderId - Yönetici notu / çözüldü işareti
router.patch('/reservations/:orderId', authMiddleware, async (req, res) => {
    try {
        const { orderId } = req.params;
        const patch = {};
        if (typeof req.body?.adminNote === 'string') patch.adminNote = req.body.adminNote.slice(0, 2000);
        if (typeof req.body?.resolved === 'boolean') patch.resolvedAt = req.body.resolved ? new Date().toISOString() : null;
        if (Object.keys(patch).length === 0) {
            return res.status(400).json({ error: 'Güncellenecek alan yok.' });
        }
        const updated = await updateReservationFields(orderId, patch);
        if (!updated) return res.status(404).json({ error: 'Rezervasyon bulunamadı.' });
        res.json({ success: true, reservation: updated });
    } catch (error) {
        console.error('❌ Admin rezervasyon güncelleme hatası:', error.message);
        res.status(500).json({ error: 'Rezervasyon güncellenemedi' });
    }
});

// GET /api/admin/health - Canlıya çıkış kontrol listesi (sadece "tanımlı mı", değer asla dönmez)
router.get('/health', authMiddleware, async (req, res) => {
    const has = (k) => Boolean((process.env[k] || '').trim());
    let dbConnected = false;
    try {
        await connectDB();
        dbConnected = isDBConnected();
    } catch { dbConnected = false; }
    const turevMode = (process.env.TUREV_MODE || 'mock').toLowerCase() === 'live' ? 'live' : 'mock';
    res.set('Cache-Control', 'no-store');
    res.json({
        success: true,
        environment: process.env.NODE_ENV || 'development',
        checks: [
            { key: 'database', label: 'Veritabanı (MongoDB)', ok: has('MONGODB_URI') && dbConnected, configured: has('MONGODB_URI'), required: true,
              hint: 'MONGODB_URI tanımlı ve bağlantı başarılı olmalı. Olmadan online ödeme açılmaz.' },
            { key: 'payments', label: 'QNB sanal POS', ok: has('QNB_MERCHANT_ID') && has('QNB_STORE_KEY') && has('QNB_USER_CODE'), required: true,
              hint: 'QNB_MERCHANT_ID, QNB_USER_CODE ve QNB_STORE_KEY girilmeli.' },
            { key: 'backendUrl', label: 'Banka dönüş adresi (BACKEND_URL)', ok: has('BACKEND_URL') || has('BASE_URL'), required: true,
              hint: 'Örn. https://yenikira-be.vercel.app' },
            { key: 'frontendUrl', label: 'Site adresi (FRONTEND_URL)', ok: has('FRONTEND_URL'), required: true,
              hint: 'Ödeme sonrası müşterinin döneceği site adresi.' },
            { key: 'turev', label: 'Türev bağlantısı', ok: turevMode === 'live' && has('TUREV_API_URL') && has('TUREV_KEY_HACK'), required: true,
              hint: turevMode === 'live' ? 'TUREV_API_URL ve anahtarlar girilmeli.' : 'Şu an örnek (mock) veriyle çalışıyor. Hesap gelince TUREV_MODE=live yapılmalı.' },
            { key: 'smtp', label: 'E-posta (SMTP)', ok: has('SMTP_HOST') && has('SMTP_USER') && has('SMTP_PASS'), required: true,
              hint: 'Onay e-postaları için SMTP_HOST, SMTP_USER, SMTP_PASS.' },
            { key: 'adminKey', label: 'Yönetici anahtarı', ok: (process.env.ADMIN_SECRET_KEY || '').trim().length >= 24, required: false,
              hint: 'En az 24 karakterlik rastgele bir anahtar önerilir.' }
        ],
        turevMode,
        dbConnected
    });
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

// ---- Kiralama koşulları (ülke başına PDF) ----
const { fetchLocations } = require('../services/carService');
const { listTerms, saveTerms, deleteTerms, StoreUnavailableError } = require('../services/rentalTermsStore');
const { countryKey, locationCountry } = require('../utils/countryKey');

const MAX_PDF_BYTES = 4 * 1024 * 1024; // the live server accepts request bodies up to ~4.5 MB

// Countries from the rental system with their document (or null), plus documents of countries
// that are no longer in the system.
router.get('/rental-terms', authMiddleware, async (req, res) => {
    let countries = new Map();
    let locationsError = null;
    try {
        const locations = await fetchLocations();
        (Array.isArray(locations) ? locations : []).forEach((loc) => {
            const name = locationCountry(loc);
            const key = countryKey(name);
            if (!key) return;
            const entry = countries.get(key) || { key, country: name, locationCount: 0 };
            entry.locationCount += 1;
            countries.set(key, entry);
        });
    } catch (e) {
        locationsError = 'Kiralama sisteminden lokasyonlar alınamadı.';
        console.error('Kiralama koşulları: lokasyon hatası', e.message);
    }
    try {
        const docs = await listTerms();
        const byKey = new Map(docs.map((d) => [d.key, d]));
        const list = [...countries.values()]
            .map((c) => ({ ...c, document: byKey.get(c.key) || null }))
            .sort((a, b) => a.country.localeCompare(b.country, 'tr'));
        const orphans = docs.filter((d) => !countries.has(d.key));
        await connectDB();
        res.json({
            countries: list,
            orphans,
            storage: isDBConnected() ? 'database' : (process.env.VERCEL ? 'unavailable' : 'local'),
            locationsError
        });
    } catch (e) {
        console.error('Kiralama koşulları listesi hatası:', e.message);
        res.status(500).json({ error: 'Kiralama koşulları alınamadı.' });
    }
});

router.put('/rental-terms/:key', authMiddleware,
    express.raw({ type: 'application/pdf', limit: MAX_PDF_BYTES }),
    async (req, res) => {
        try {
            const key = countryKey(req.params.key);
            const country = String(req.headers['x-country-name'] ? decodeURIComponent(req.headers['x-country-name']) : '').trim().slice(0, 80);
            const fileName = String(req.headers['x-file-name'] ? decodeURIComponent(req.headers['x-file-name']) : 'kiralama-kosullari.pdf').trim().slice(0, 120);
            const data = req.body;
            if (!key || !country || countryKey(country) !== key) {
                return res.status(400).json({ error: 'Geçersiz ülke.' });
            }
            if (!Buffer.isBuffer(data) || data.length < 5) {
                return res.status(400).json({ error: 'PDF dosyası gönderilmedi.' });
            }
            if (data.subarray(0, 5).toString('latin1') !== '%PDF-') {
                return res.status(400).json({ error: 'Dosya PDF değil.' });
            }
            const saved = await saveTerms({ key, country, fileName, data });
            res.json({ success: true, document: saved });
        } catch (e) {
            if (e instanceof StoreUnavailableError) return res.status(503).json({ error: e.message });
            console.error('Kiralama koşulları yükleme hatası:', e.message);
            res.status(500).json({ error: 'PDF kaydedilemedi.' });
        }
    });

router.delete('/rental-terms/:key', authMiddleware, async (req, res) => {
    try {
        const removed = await deleteTerms(countryKey(req.params.key));
        if (!removed) return res.status(404).json({ error: 'Bu ülke için PDF yok.' });
        res.json({ success: true });
    } catch (e) {
        if (e instanceof StoreUnavailableError) return res.status(503).json({ error: e.message });
        console.error('Kiralama koşulları silme hatası:', e.message);
        res.status(500).json({ error: 'PDF silinemedi.' });
    }
});

module.exports = router;
