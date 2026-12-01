const express = require('express');
const router = express.Router();
const axios = require('axios');
const { HttpsProxyAgent } = require('https-proxy-agent');
const qnbService = require('../services/qnbService');
const { saveReservation } = require('../services/externalApiService');
const { sendReservationConfirmationEmail } = require('../services/mailService');
const {
    addReservedCar,
    setPendingReservation,
    getPendingReservation,
    claimPendingReservation,
    completePendingReservation,
    newOrderId,
    isValidOrderId
} = require('../services/reservationCache');
const { recordReservationAsync } = require('../services/reservationStore');
const { applyCouponUsageAsync } = require('../services/couponStore');
const { computeQuote, clientAmountMatches, PricingError } = require('../services/pricingService');
const { rateLimit } = require('../services/rateLimit');

// ==========================================
// QNB FINANSBANK VPOS (PayFor) 3D SECURE
// ==========================================
// Security model:
//  - The amount charged is computed on the server (pricingService), never taken from the browser.
//  - Everything needed after payment is stored server-side under an unguessable order id.
//  - The bank callback is only trusted when its ResponseHash verifies, and each order is
//    processed exactly once (atomic PENDING -> PROCESSING claim).

const ALLOWED_EXTRA_KEYS = ['additionalDriver', 'babySeat', 'navigation', 'scdw', 'youngDriver', 'cdw', 'extendedCancellation'];

const clean = (v, max = 120) => (typeof v === 'string' || typeof v === 'number' ? String(v).replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, max) : '');
const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]{1,64}@[^\s@<>()[\]\\,;:"]{1,255}\.[A-Za-z]{2,}$/;

const sanitizeUser = (u = {}) => ({
    firstName: clean(u.firstName, 60),
    lastName: clean(u.lastName, 60),
    email: clean(u.email, 254).toLowerCase(),
    phone: clean(u.phone, 32),
    flightNumber: clean(u.flightNumber, 16),
    country: clean(u.country, 60),
    licenseNumber: clean(u.licenseNumber, 40),
    age: Number.isFinite(Number(u.age)) ? Math.min(Math.max(Number(u.age), 18), 99) : null
});

const sanitizeLocation = (l = {}) => ({
    name: clean(l.name || l.location_name, 120),
    address: clean(l.address, 200),
    city: clean(l.city, 80),
    district: clean(l.district, 80)
});

const requestedExtras = (extras) => {
    const src = extras && typeof extras === 'object' ? (extras.selected && typeof extras.selected === 'object' ? extras.selected : extras) : {};
    const out = {};
    for (const k of ALLOWED_EXTRA_KEYS) out[k] = src[k] === true;
    return out;
};

const htmlRedirect = (url, text) => {
    const safeUrl = JSON.stringify(url).replace(/</g, '\\u003c');
    const attrUrl = url.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>HW Rental</title><meta http-equiv="refresh" content="0;url=${attrUrl}"></head><body><script>window.location.replace(${safeUrl});</script><p>${text} <a href="${attrUrl}">Continue</a></p></body></html>`;
};

const frontendBase = () => process.env.FRONTEND_URL || (process.env.NODE_ENV === 'production' ? 'https://hwrental.com' : 'http://localhost:3000');

const failRedirect = (res, orderId, reasonCode) => {
    const url = `${frontendBase()}/payment-fail?oid=${encodeURIComponent(orderId || '')}&code=${encodeURIComponent(reasonCode || 'DECLINED')}`;
    return res.status(200).send(htmlRedirect(url, 'Payment was not completed.'));
};

const successRedirect = (res, orderId, rezId) => {
    const url = `${frontendBase()}/payment-success?oid=${encodeURIComponent(orderId)}&rezId=${encodeURIComponent(rezId || orderId)}`;
    return res.status(200).send(htmlRedirect(url, 'Payment received.'));
};

// Map a bank decline to a short code the frontend translates (never echo raw bank text into the URL).
const declineCode = (verification) => {
    if (!verification.isValid) return 'VERIFY_FAILED';
    const msg = (verification.message || '').toLowerCase();
    if (msg.includes('3d')) return 'THREE_D_FAILED';
    return 'DECLINED';
};

// POST /api/payments/quote — server price for the current checkout (shown before paying)
router.post('/quote', rateLimit({ name: 'quote', limit: 60, windowMs: 10 * 60 * 1000 }), async (req, res) => {
    try {
        const b = req.body || {};
        const quote = await computeQuote({
            pickupId: b.pickupId, dropoffId: b.dropoffId,
            pickupDate: b.pickupDate, pickupTime: b.pickupTime,
            dropoffDate: b.dropoffDate, dropoffTime: b.dropoffTime,
            carsParkId: b.carsParkId, groupId: b.groupId,
            extras: requestedExtras(b.extras), paymentType: b.paymentType,
            couponCode: b.couponCode, currency: b.currency
        });
        return res.json({
            days: quote.days,
            currency: quote.displayCurrency,
            dueNow: quote.dueInDisplayCurrency,
            total: quote.totalInDisplayCurrency,
            dueEUR: quote.dueEUR,
            totalEUR: quote.totalAfterDiscountEUR,
            discountEUR: quote.discountEUR
        });
    } catch (err) {
        if (err instanceof PricingError) return res.status(err.status).json({ error: err.message, code: err.code });
        console.error('❌ Quote error:', err.message);
        return res.status(500).json({ error: 'Price could not be calculated.', code: 'QUOTE_FAILED' });
    }
});

// POST /api/payments/qnb-init — start a 3D Secure payment
router.post('/qnb-init', rateLimit({ name: 'qnb-init', limit: 8, windowMs: 15 * 60 * 1000, message: 'Too many payment attempts. Please wait a few minutes and try again.' }), async (req, res) => {
    try {
        const { reservationData, cardData, amount, currency = 'EUR', lang = 'tr' } = req.body || {};
        if (!reservationData || typeof reservationData !== 'object' || !cardData || typeof cardData !== 'object') {
            return res.status(400).json({ error: 'Missing payment or booking data.', code: 'INVALID_REQUEST' });
        }

        const user = sanitizeUser(reservationData.user);
        if (!user.firstName || !user.lastName || !EMAIL_RE.test(user.email) || !user.phone) {
            return res.status(400).json({ error: 'Please check your name, email and phone number.', code: 'INVALID_CUSTOMER' });
        }

        const pan = clean(cardData.cardNumber, 24).replace(/\s+/g, '');
        const cvc = clean(cardData.cvc, 4);
        const expMonth = clean(cardData.expMonth, 2);
        const expYear = clean(cardData.expYear, 4);
        if (!/^\d{13,19}$/.test(pan) || !/^\d{3,4}$/.test(cvc) || !/^\d{1,2}$/.test(expMonth) || !/^\d{2,4}$/.test(expYear)) {
            return res.status(400).json({ error: 'Please check your card details.', code: 'INVALID_CARD' });
        }

        if (!process.env.QNB_MERCHANT_ID || !process.env.QNB_STORE_KEY || !process.env.QNB_USER_CODE) {
            return res.status(503).json({ error: 'Online payment is not available yet.', code: 'PAYMENT_NOT_CONFIGURED' });
        }
        // On serverless, the bank callback can reach a different instance than this request.
        // Without a shared database the order data could be lost after the card is charged.
        if (process.env.NODE_ENV === 'production' && !process.env.MONGODB_URI) {
            console.error('❌ MONGODB_URI is not set; refusing to take payments in production.');
            return res.status(503).json({ error: 'Online payment is not available yet.', code: 'PAYMENT_NOT_CONFIGURED' });
        }

        // 1) Price is computed here, from Türev data.
        const quote = await computeQuote({
            pickupId: reservationData.pickupId,
            dropoffId: reservationData.dropoffId,
            pickupDate: reservationData.pickupDate,
            pickupTime: reservationData.pickupTime,
            dropoffDate: reservationData.dropoffDate,
            dropoffTime: reservationData.dropoffTime,
            carsParkId: reservationData.carsParkId,
            groupId: reservationData.groupId,
            extras: requestedExtras(reservationData.extras),
            paymentType: reservationData.paymentType,
            couponCode: reservationData.couponCode || reservationData.appliedCoupon?.code,
            currency
        });

        // 2) If what the customer saw differs from our price, stop and let them review.
        if (!clientAmountMatches(quote, amount, currency)) {
            return res.status(409).json({
                error: 'The price has changed. Please review the new total before paying.',
                code: 'PRICE_CHANGED',
                dueNow: quote.dueInDisplayCurrency,
                currency: quote.displayCurrency
            });
        }

        // 3) Store everything needed after payment, server-side.
        const orderId = newOrderId();
        const car = quote.car || {};
        const pickupLocation = sanitizeLocation(reservationData.pickupLocation);
        const sameLocation = String(reservationData.pickupId) === String(reservationData.dropoffId);
        const dropoffLocation = { ...sanitizeLocation(reservationData.dropoffLocation || reservationData.pickupLocation), sameLocation };
        const selected = {};
        for (const k of ALLOWED_EXTRA_KEYS) selected[k] = Boolean(quote.selectedExtras[k]);
        const days = quote.days;

        const pending = {
            orderId,
            user,
            car: {
                brand: clean(car.brand, 60), model: clean(car.model, 60), name: clean(`${car.brand || ''} ${car.model || ''}`, 120),
                category: clean(car.category, 60), group_str: clean(car.group_str, 60), image: clean(car.image, 300),
                drop: Number(car.drop) || 0
            },
            pickupId: String(reservationData.pickupId), dropoffId: String(reservationData.dropoffId),
            pickupDate: String(reservationData.pickupDate), pickupTime: String(reservationData.pickupTime || '10:00'),
            dropoffDate: String(reservationData.dropoffDate), dropoffTime: String(reservationData.dropoffTime || '10:00'),
            carsParkId: quote.carsParkId, groupId: quote.groupId, rezId: quote.rezId,
            pickupLocation, dropoffLocation,
            // Money: all in EUR, all computed by pricingService.
            currency: 'EUR',
            displayCurrency: quote.displayCurrency,
            displayTotal: quote.totalInDisplayCurrency,
            displayDueNow: quote.dueInDisplayCurrency,
            days,
            basePrice: quote.baseEUR,
            calculatedBasePrice: quote.baseEUR,
            commission: quote.commissionEUR,
            originalTotalPrice: quote.totalEUR,
            totalPrice: quote.totalAfterDiscountEUR,
            paymentAmount: quote.dueEUR,
            paymentType: quote.paymentType,
            discountAmount: quote.discountEUR,
            couponCode: quote.coupon?.code || null,
            appliedCoupon: quote.coupon ? { ...quote.coupon, discountAmount: quote.discountEUR } : null,
            extras: {
                selected,
                totalExtrasPrice: quote.extrasEUR,
                config: Object.entries(quote.selectedExtras).map(([key, total]) => ({ key, pricePerDay: Number((total / days).toFixed(2)) }))
            },
            amountTRY: quote.amountTRY,
            language: clean(reservationData.language || lang, 10)
        };
        await setPendingReservation(orderId, pending);

        const baseUrl = process.env.BACKEND_URL || process.env.BASE_URL;
        if (!baseUrl && process.env.NODE_ENV === 'production') {
            console.error('❌ BACKEND_URL is not set; refusing to build bank callback URL from request headers.');
            return res.status(503).json({ error: 'Online payment is not available right now.', code: 'PAYMENT_NOT_CONFIGURED' });
        }
        const callbackUrl = `${(baseUrl || `http://localhost:${process.env.PORT || 5001}`).replace(/\/$/, '')}/api/payments/qnb-callback`;

        const payload = qnbService.create3DPayload({
            amount: quote.amountTRY,
            currency: '949',
            orderId,
            userEmail: user.email,
            installment: '',
            okUrl: callbackUrl,
            failUrl: callbackUrl,
            pan,
            cv2: cvc,
            expMonth,
            expYear,
            cardHolder: clean(cardData.cardHolder, 60) || `${user.firstName} ${user.lastName}`.trim(),
            lang
        });

        // Bank requires the first POST to come from the server IP.
        const params = new URLSearchParams();
        Object.keys(payload.fields).forEach((key) => params.append(key, payload.fields[key]));
        const axiosConfig = { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, timeout: 20000, maxRedirects: 3 };
        if (process.env.FIXIE_URL) {
            const agent = new HttpsProxyAgent(process.env.FIXIE_URL);
            axiosConfig.httpsAgent = agent;
            axiosConfig.httpAgent = agent;
        }

        let gatewayResponse;
        try {
            gatewayResponse = await axios.post(payload.vposUrl, params.toString(), axiosConfig);
        } catch (gwErr) {
            console.error('❌ QNB gateway request failed:', gwErr.message);
            return res.status(502).json({ error: 'Could not reach the bank. Please try again.', code: 'BANK_UNREACHABLE' });
        }

        const htmlResponseText = typeof gatewayResponse.data === 'string' ? gatewayResponse.data : '';
        if (!htmlResponseText) {
            return res.status(502).json({ error: 'Unexpected response from the bank.', code: 'BANK_BAD_RESPONSE' });
        }
        const hostUrl = new URL(payload.vposUrl).origin;
        let cleanHtml = htmlResponseText
            .replace(/action="\/([^"]*)"/gi, `action="${hostUrl}/$1"`)
            .replace(/action='\/([^']*)'/gi, `action="${hostUrl}/$1"`)
            .replace(/src="\/([^"]*)"/gi, `src="${hostUrl}/$1"`)
            .replace(/src='\/([^']*)'/gi, `src="${hostUrl}/$1"`)
            .replace(/href="\/([^"]*)"/gi, `href="${hostUrl}/$1"`)
            .replace(/href='\/([^']*)'/gi, `href="${hostUrl}/$1"`);
        // The bank's 3D page expects jQuery; load the exact file with an integrity check.
        const baseTag = `<head><base href="${hostUrl}/"><script src="https://code.jquery.com/jquery-3.6.0.min.js" integrity="sha256-/xUj+3OJU5yExlq6GSYGSHk7tPXikynS7ogEvDej/m4=" crossorigin="anonymous"></script>`;
        cleanHtml = cleanHtml.includes('<head>') ? cleanHtml.replace('<head>', baseTag) : `${baseTag}</head>${cleanHtml}`;

        return res.json({ success: true, orderId, amountTRY: quote.amountTRY, htmlContent: cleanHtml });
    } catch (error) {
        if (error instanceof PricingError) {
            return res.status(error.status).json({ error: error.message, code: error.code });
        }
        console.error('❌ QNB init error:', error.message);
        return res.status(500).json({ error: 'Payment could not be started. Please try again.', code: 'PAYMENT_INIT_FAILED' });
    }
});

// POST /api/payments/qnb-callback — bank posts here after 3D Secure
router.post('/qnb-callback', rateLimit({ name: 'qnb-callback', limit: 30, windowMs: 10 * 60 * 1000 }), async (req, res) => {
    const body = req.body || {};
    const orderId = typeof body.OrderId === 'string' && isValidOrderId(body.OrderId) ? body.OrderId : '';

    try {
        const verification = qnbService.verify3DCallback(body);
        console.log(`📥 QNB callback: order=${orderId || 'invalid'} valid=${verification.isValid} approved=${verification.isApproved} proc=${clean(body.ProcReturnCode, 4)}`);

        if (!orderId || !verification.isValid) {
            return failRedirect(res, orderId, 'VERIFY_FAILED');
        }

        // Same order already handled (bank retry / double submit): answer the same way again.
        const existing = await getPendingReservation(orderId);
        if (existing && existing.status === 'DONE') {
            return successRedirect(res, orderId, existing.result?.externalRezId);
        }

        if (!verification.isApproved) {
            if (existing && existing.status === 'PENDING') {
                await completePendingReservation(orderId, 'FAILED', { reason: declineCode(verification) });
            }
            return failRedirect(res, orderId, declineCode(verification));
        }

        // Signed bank approval. Claim the order so it is processed exactly once.
        const pendingData = await claimPendingReservation(orderId);
        if (!pendingData) {
            if (existing && (existing.status === 'PROCESSING' || existing.status === 'DONE')) {
                return successRedirect(res, orderId, existing.result?.externalRezId);
            }
            // Money was taken but we have no booking data: never show "failed" silently.
            console.error(`🚨 PAID_NO_DATA order=${orderId}`);
            await recordReservationAsync({
                orderId, externalRezId: null, status: 'TURVE_ERROR',
                errorMessage: 'PAID_NO_DATA: Bank approved the payment but no booking data was found. Contact the customer and refund or book manually.',
                user: {}, car: {}, totalPrice: Number(body.PurchAmount) || 0, currency: 'TRY', pendingData: null
            }).catch((e) => console.error('⚠️ Could not record PAID_NO_DATA:', e.message));
            return successRedirect(res, orderId, orderId);
        }

        // Charged amount must be the one we asked for (if the bank echoes it).
        if (body.PurchAmount !== undefined && Math.abs(Number(body.PurchAmount) - Number(pendingData.amountTRY)) > 0.01) {
            console.error(`🚨 Amount mismatch order=${orderId} bank=${clean(body.PurchAmount, 20)} expected=${pendingData.amountTRY}`);
            await recordReservationAsync({
                orderId, externalRezId: null, status: 'TURVE_ERROR',
                errorMessage: `AMOUNT_MISMATCH: bank=${clean(body.PurchAmount, 20)} TRY expected=${pendingData.amountTRY} TRY. Not sent to Türev.`,
                user: pendingData.user, car: pendingData.car, pickupDate: pendingData.pickupDate, dropoffDate: pendingData.dropoffDate,
                pickupTime: pendingData.pickupTime, dropoffTime: pendingData.dropoffTime,
                pickupLocation: pendingData.pickupLocation, dropoffLocation: pendingData.dropoffLocation,
                totalPrice: pendingData.totalPrice, currency: 'EUR', pendingData
            });
            await completePendingReservation(orderId, 'FAILED', { reason: 'AMOUNT_MISMATCH' });
            return failRedirect(res, orderId, 'VERIFY_FAILED');
        }

        return await finalizePaidOrder(res, orderId, pendingData);
    } catch (error) {
        console.error('❌ QNB callback error:', error.message);
        return failRedirect(res, orderId, 'ERROR');
    }
});

const finalizePaidOrder = async (res, orderId, pd) => {
    const [pickupHour, pickupMin] = String(pd.pickupTime || '10:00').split(':').map((n) => parseInt(n, 10) || 0);
    const [dropoffHour, dropoffMin] = String(pd.dropoffTime || '10:00').split(':').map((n) => parseInt(n, 10) || 0);
    const sel = pd.extras?.selected || {};
    const onOff = (k) => (sel[k] ? 'ON' : 'OFF');

    let externalReservation = null;
    let lastError = null;
    for (let attempt = 1; attempt <= 2; attempt++) {
        try {
            externalReservation = await saveReservation({
                pickupId: pd.pickupId, dropoffId: pd.dropoffId,
                name: pd.user.firstName, surname: pd.user.lastName,
                mobilePhone: pd.user.phone, mailAddress: pd.user.email,
                rentalId: pd.user.licenseNumber || '',
                carsParkId: pd.carsParkId, groupId: pd.groupId, rezId: pd.rezId,
                pickupDate: pd.pickupDate, dropoffDate: pd.dropoffDate,
                pickupHour, pickupMin, dropoffHour, dropoffMin,
                address: pd.pickupLocation?.address || '', district: pd.pickupLocation?.district || '', city: pd.pickupLocation?.city || '',
                country: pd.user.country || '', flightNumber: pd.user.flightNumber || '',
                currency: 'EURO',
                babySeat: onOff('babySeat'), navigation: onOff('navigation'), additionalDriver: onOff('additionalDriver'),
                cdw: onOff('cdw'), scdw: onOff('scdw'), lcf: 'OFF', youngDriver: onOff('youngDriver'),
                yourRezId: orderId,
                yourRentPrice: pd.basePrice || 0,
                yourExtraPrice: pd.extras?.totalExtrasPrice || 0,
                yourDropPrice: pd.dropoffLocation?.sameLocation ? 0 : (pd.car?.drop || 0),
                paymentType: 1
            });
            lastError = null;
            break;
        } catch (err) {
            lastError = err;
            console.warn(`⚠️ Türev save attempt ${attempt} failed: ${err.message}`);
            if (attempt < 2) await new Promise((r) => setTimeout(r, 1200));
        }
    }

    const first = Array.isArray(externalReservation) ? externalReservation[0] : externalReservation;
    const externalRezId = first?.rez_id || first?.id || first?.Rez_ID || null;
    const base = {
        orderId, user: pd.user, car: pd.car,
        pickupDate: pd.pickupDate, dropoffDate: pd.dropoffDate, pickupTime: pd.pickupTime, dropoffTime: pd.dropoffTime,
        pickupLocation: pd.pickupLocation, dropoffLocation: pd.dropoffLocation,
        totalPrice: pd.totalPrice, currency: 'EUR', pendingData: pd
    };

    if (!externalRezId) {
        const message = lastError?.message || 'Türev did not return a reservation id';
        console.error(`❌ Paid but Türev booking failed order=${orderId}: ${message}`);
        await recordReservationAsync({ ...base, externalRezId: null, status: 'TURVE_ERROR', errorMessage: message });
        await completePendingReservation(orderId, 'DONE', { externalRezId: null, turevError: true });
        // Payment succeeded; the team completes the booking manually from the admin panel.
        return successRedirect(res, orderId, orderId);
    }

    if (pd.rezId && pd.carsParkId) addReservedCar(pd.rezId, pd.carsParkId, pd.pickupDate, pd.dropoffDate);

    await recordReservationAsync({ ...base, externalRezId, status: 'SUCCESS' });
    await completePendingReservation(orderId, 'DONE', { externalRezId });

    if (pd.couponCode) {
        try {
            await applyCouponUsageAsync(pd.couponCode, {
                orderId,
                customerName: `${pd.user.firstName} ${pd.user.lastName}`.trim(),
                customerEmail: pd.user.email,
                discountAmount: pd.discountAmount || 0,
                originalAmount: pd.originalTotalPrice || 0,
                finalAmount: pd.totalPrice || 0
            });
        } catch (cErr) {
            console.error('⚠️ Coupon usage could not be recorded:', cErr.message);
        }
    }

    try {
        await sendReservationConfirmationEmail({
            reservationId: externalRezId,
            user: pd.user,
            car: pd.car,
            pickupDate: pd.pickupDate,
            dropoffDate: pd.dropoffDate,
            pickupTime: pd.pickupTime,
            dropoffTime: pd.dropoffTime,
            pickupLocation: pd.pickupLocation,
            dropoffLocation: pd.dropoffLocation,
            totalPrice: pd.displayTotal ?? pd.totalPrice,
            paymentAmount: pd.displayDueNow ?? pd.paymentAmount,
            currency: pd.displayCurrency || 'EUR',
            language: pd.language
        });
    } catch (emailErr) {
        console.error('⚠️ Confirmation email failed:', emailErr.message);
    }

    return successRedirect(res, orderId, externalRezId);
};

module.exports = router;
