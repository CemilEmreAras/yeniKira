const express = require('express');
const router = express.Router();
const axios = require('axios');
const { HttpsProxyAgent } = require('https-proxy-agent');
const paymentService = require('../services/paymentService');
const paytrService = require('../services/paytrService');
const qnbService = require('../services/qnbService');
const { saveReservation } = require('../services/externalApiService');
const { sendReservationConfirmationEmail } = require('../services/mailService');
const { getExchangeRates, convertPrice } = require('../services/currencyService');
const {
    addReservedCar,
    setPendingReservation,
    getPendingReservation,
    removePendingReservation
} = require('../services/reservationCache');
const { recordReservation } = require('../services/reservationStore');
const { applyCouponUsageAsync, validateCouponAsync } = require('../services/couponStore');

// POST /api/payments/create-intent (Stripe)
router.post('/create-intent', async (req, res) => {
    try {
        const { amount, currency, reservationReference } = req.body;

        if (!amount) {
            return res.status(400).json({ error: 'Amount is required' });
        }

        const result = await paymentService.createPaymentIntent(amount, currency, reservationReference);

        res.json(result);
    } catch (error) {
        console.error('Payment intent creation failed:', error);
        res.status(500).json({ error: 'Failed to create payment intent', message: error.message });
    }
});

// POST /api/payments/paytr-token
router.post('/paytr-token', async (req, res) => {
    try {
        const {
            user,
            amount,
            currency,
            reservationReference,
            items
        } = req.body;

        let user_ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
        if (user_ip.includes(',')) user_ip = user_ip.split(',')[0].trim();
        if (user_ip === '::1') user_ip = '127.0.0.1';

        const user_basket = items || [['Car Rental Service', amount.toString(), 1]];
        const payment_amount = Math.round(amount * 100);

        const tokenResult = await paytrService.getPaytrToken({
            user_ip,
            merchant_oid: reservationReference || `ORD-${Date.now()}`,
            email: user.email,
            payment_amount,
            user_basket,
            currency: currency,
            user_name: `${user.firstName} ${user.lastName}`,
            user_address: user.address || 'Dijital Teslimat',
            user_phone: user.phone
        });

        res.json(tokenResult);
    } catch (error) {
        console.error('PayTR Token Error:', error);
        res.status(500).json({ error: error.message });
    }
});

// POST /api/payments/paytr-callback
router.post('/paytr-callback', async (req, res) => {
    try {
        const isValid = paytrService.verifyCallback(req.body);

        if (!isValid) {
            console.error('❌ PayTR Callback Hash Mismatch');
            return res.status(400).send('FAIL');
        }

        const { merchant_oid, status } = req.body;
        console.log(`✅ PayTR Callback: ${merchant_oid} - Status: ${status}`);

        res.send('OK');
    } catch (error) {
        console.error('PayTR Callback Error:', error);
        res.status(500).send('FAIL');
    }
});

// ==========================================
// QNB FINANSBANK VPOS 3D SECURE ENTEGRASYONU
// ==========================================

// POST /api/payments/qnb-init
// Ödeme oturumu başlatma ve 3D Secure Form Payload oluşturma
router.post('/qnb-init', async (req, res) => {
    try {
        const { reservationData, cardData, amount, currency = '949', lang = 'tr' } = req.body;

        const parsedAmount = Number(amount);
        if (!reservationData || !cardData || isNaN(parsedAmount) || parsedAmount <= 0) {
            return res.status(400).json({ error: 'Geçersiz veya eksik ödeme/rezervasyon verisi' });
        }

        // Kupon manipülasyonuna karşı sunucu doğrulaması
        const claimedCoupon = reservationData.couponCode || reservationData.appliedCoupon?.code;
        if (claimedCoupon) {
            const originalTotal = reservationData.originalPrice || reservationData.originalTotalPrice || reservationData.totalPrice || parsedAmount;
            const validation = await validateCouponAsync(claimedCoupon, originalTotal, reservationData.currency || 'EUR');
            if (!validation.isValid) {
                return res.status(400).json({ error: `Kupon geçersiz: ${validation.reason}` });
            }
        }

        const now = new Date();
        const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
        const orderId = `XDRV${Date.now().toString().slice(-6)}${dateStr}`;

        // Ödeme öncesi rezervasyon verisini geçici depoya kaydet (TÜREVE REZ DÜŞMEZ!)
        setPendingReservation(orderId, reservationData);

        const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'http';
        const host = req.headers['x-forwarded-host'] || req.headers.host || `localhost:${process.env.PORT || 5001}`;
        const dynamicBaseUrl = `${protocol}://${host}`;
        const baseUrl = process.env.BACKEND_URL || process.env.BASE_URL || dynamicBaseUrl;
        const okUrl = `${baseUrl}/api/payments/qnb-callback`;
        const failUrl = `${baseUrl}/api/payments/qnb-callback`;

        // GÜNCEL KURLARDAN TL (949) HESAPLAMA
        let amountInTRY = Number(amount);
        const rawCurr = (currency || '').toUpperCase();
        
        let sourceCurrency = 'EUR';
        if (rawCurr === '949' || rawCurr === 'TRY' || rawCurr === 'TL') {
            sourceCurrency = 'TRY';
        } else if (rawCurr === '840' || rawCurr === 'USD') {
            sourceCurrency = 'USD';
        } else if (rawCurr === '826' || rawCurr === 'GBP') {
            sourceCurrency = 'GBP';
        } else {
            sourceCurrency = rawCurr || 'EUR';
        }

        if (sourceCurrency !== 'TRY') {
            try {
                const rates = await getExchangeRates('EUR');
                amountInTRY = Number(convertPrice(amount, sourceCurrency, 'TRY', rates).toFixed(2));
                console.log(`💱 Canlı Kur Hesabı: ${amount} ${sourceCurrency} -> ${amountInTRY} TL (Rates: TRY=${rates.TRY}, ${sourceCurrency}=${rates[sourceCurrency] || 1})`);
            } catch (currErr) {
                console.error('⚠️ Kur API hatası, yaklaşık kur ile TL hesaplanıyor:', currErr.message);
                const fallbackRate = sourceCurrency === 'USD' ? 51.26 : (sourceCurrency === 'GBP' ? 67.8595 : 56.8825);
                amountInTRY = Number((amount * fallbackRate).toFixed(2));
            }
        } else {
            amountInTRY = Number(amountInTRY.toFixed(2));
        }

        const payload = qnbService.create3DPayload({
            amount: amountInTRY,
            currency: '949', // Banka çekim kodu: 949 (TL)
            orderId,
            userEmail: reservationData.user?.email,
            installment: cardData.installment || '',
            okUrl,
            failUrl,
            pan: cardData.cardNumber,
            cv2: cardData.cvc,
            expMonth: cardData.expMonth,
            expYear: cardData.expYear,
            cardHolder: `${reservationData.user?.firstName || ''} ${reservationData.user?.lastName || ''}`.trim() || 'HW RENTAL',
            lang
        });

        // BANKA ZORUNLU KURALI: İlk POST isteği sunucudan (Server IP) başlatılır
        const params = new URLSearchParams();
        Object.keys(payload.fields).forEach(key => {
            params.append(key, payload.fields[key]);
        });

        try {
            const fixieUrl = process.env.FIXIE_URL;
            const axiosConfig = {
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
            };

            if (fixieUrl) {
                const agent = new HttpsProxyAgent(fixieUrl);
                axiosConfig.httpsAgent = agent;
                axiosConfig.httpAgent = agent;
                console.log('🌐 QNB POS İsteği Fixie Static Proxy üzerinden gönderiliyor...');
            }

            const gatewayResponse = await axios.post(payload.vposUrl, params.toString(), axiosConfig);
            const htmlResponseText = typeof gatewayResponse.data === 'string' ? gatewayResponse.data : JSON.stringify(gatewayResponse.data);

            // Bankadan dönen 3D HTML sayfasını istemciye aktar
            const hostUrl = new URL(payload.vposUrl).origin;
            let cleanHtml = htmlResponseText
                .replace(/action="\/([^"]*)"/gi, `action="${hostUrl}/$1"`)
                .replace(/action='\/([^']*)'/gi, `action="${hostUrl}/$1"`)
                .replace(/src="\/([^"]*)"/gi, `src="${hostUrl}/$1"`)
                .replace(/src='\/([^']*)'/gi, `src="${hostUrl}/$1"`)
                .replace(/href="\/([^"]*)"/gi, `href="${hostUrl}/$1"`)
                .replace(/href='\/([^']*)'/gi, `href="${hostUrl}/$1"`);

            const baseAndJquery = `<head><base href="${hostUrl}/"><script src="https://code.jquery.com/jquery-3.6.0.min.js"></script>`;
            if (cleanHtml.includes('<head>')) {
                cleanHtml = cleanHtml.replace('<head>', baseAndJquery);
            } else {
                cleanHtml = baseAndJquery + cleanHtml;
            }

            return res.json({
                success: true,
                orderId,
                htmlContent: cleanHtml
            });
        } catch (serverFetchError) {
            console.error('❌ Sunucudan QNB Gateway POST isteği atılırken hata oluştu:', serverFetchError.message);
            return res.status(500).json({ error: 'Banka sunucusuna bağlanılamadı', message: serverFetchError.message });
        }
    } catch (error) {
        console.error('❌ QNB VPOS Init Error:', error);
        res.status(500).json({ error: 'QNB Sanal POS başlatılamadı', message: error.message });
    }
});

// POST /api/payments/qnb-callback
// QNB 3D Secure Doğrulama Dönüşü (Banka POST isteği)
router.post('/qnb-callback', async (req, res) => {
    try {
        console.log('📥 QNB 3D Secure Callback alındı:', req.body);

        const verification = qnbService.verify3DCallback(req.body);
        const orderId = req.body.OrderId || req.body.oid || verification.orderId;
        let pendingData = await getPendingReservation(orderId);
        if (!pendingData && (req.query?.rezData || req.body?.rezData)) {
            try {
                const rawData = req.query?.rezData || req.body?.rezData;
                pendingData = JSON.parse(Buffer.from(rawData, 'base64url').toString('utf8'));
                console.log(`📦 Rezervasyon verisi URL Base64 parametresinden başarıyla kurtarıldı: ${orderId}`);
            } catch (e) {
                console.error('⚠️ URL rezData parse hatası:', e.message);
            }
        }

        // Dinamik Frontend URL Alımı (Banka origin'ine yönlenmeyi önler)
        const frontendUrl = process.env.FRONTEND_URL || (process.env.NODE_ENV === 'production' ? 'https://hwrental.com' : 'http://localhost:3000');

        if (!verification.isApproved || !pendingData) {
            console.warn(`⚠️ QNB Ödeme Başarısız veya Rezervasyon Bulunamadı: ${orderId} - Hata: ${verification.message}`);
            
            // Müşteri aynı ekranda tekrar deneme yapabileceği için pending veriyi silmiyoruz!
            // if (orderId) removePendingReservation(orderId);

            const failRedirectUrl = `${frontendUrl}/payment-fail?oid=${encodeURIComponent(orderId || '')}&reason=${encodeURIComponent(verification.message || 'Ödeme reddedildi')}`;
            
            // HTML Otomatik Yönlendirme Yanıtı
            return res.send(`
                <!DOCTYPE html>
                <html>
                <head><title>Ödeme Başarısız</title></head>
                <body>
                    <script>
                        window.location.href = "${failRedirectUrl}";
                    </script>
                    <p>Ödeme reddedildi, yönlendiriliyorsunuz... <a href="${failRedirectUrl}">Tıklayın</a></p>
                </body>
                </html>
            `);
        }

        // ÖDEME BAŞARILI! ŞİMDİ TÜREV API'YE REZERVASYON GÖNDERİLİYOR
        console.log(`✅ QNB Ödeme Onaylandı! Türev API'ye rezervasyon aktarılıyor... Order ID: ${orderId}`);

        let {
            pickupId,
            dropoffId,
            user,
            carsParkId,
            groupId,
            rezId,
            pickupDate,
            dropoffDate,
            pickupTime,
            dropoffTime,
            pickupHour,
            pickupMin,
            dropoffHour,
            dropoffMin,
            pickupLocation,
            dropoffLocation,
            currency,
            extras = {},
            calculatedBasePrice,
            car
        } = pendingData;

        // Pickup / Dropoff saatlerini güvenli ayrıştır
        if ((pickupHour === undefined || pickupMin === undefined) && pickupTime && pickupTime.includes(':')) {
            const [h, m] = pickupTime.split(':');
            pickupHour = parseInt(h);
            pickupMin = parseInt(m);
        } else {
            pickupHour = pickupHour !== undefined ? parseInt(pickupHour) : 10;
            pickupMin = pickupMin !== undefined ? parseInt(pickupMin) : 0;
        }

        if ((dropoffHour === undefined || dropoffMin === undefined) && dropoffTime && dropoffTime.includes(':')) {
            const [h, m] = dropoffTime.split(':');
            dropoffHour = parseInt(h);
            dropoffMin = parseInt(m);
        } else {
            dropoffHour = dropoffHour !== undefined ? parseInt(dropoffHour) : 10;
            dropoffMin = dropoffMin !== undefined ? parseInt(dropoffMin) : 0;
        }

        const formattedPickupTime = `${String(pickupHour).padStart(2, '0')}:${String(pickupMin).padStart(2, '0')}`;
        const formattedDropoffTime = `${String(dropoffHour).padStart(2, '0')}:${String(dropoffMin).padStart(2, '0')}`;

        let externalReservation = null;
        let lastTurveError = null;

        try {
            // Türev API'ye kayıt denemesi (Geçici ağ veya servis gecikmelerine karşı 2 deneme)
            for (let attempt = 1; attempt <= 2; attempt++) {
                try {
                    externalReservation = await saveReservation({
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
                        paymentType: 1 // ÖDEME ALINDI!
                    });
                    lastTurveError = null;
                    break; // Başarılı!
                } catch (err) {
                    lastTurveError = err;
                    console.warn(`⚠️ Türev API kayıt denemesi ${attempt} başarısız:`, err.message);
                    if (attempt < 2) {
                        await new Promise(res => setTimeout(res, 1200)); // 1.2 sn bekle ve tekrar dene
                    }
                }
            }

            if (!externalReservation && lastTurveError) {
                throw lastTurveError;
            }

            console.log('🎉 Türev API Rezervasyon Kaydı Başarılı:', externalReservation);

            if (rezId && carsParkId) {
                addReservedCar(rezId, carsParkId, pickupDate, dropoffDate);
            }

            // E-posta gönder
            try {
                const externalRezId = Array.isArray(externalReservation)
                    ? externalReservation[0]?.rez_id
                    : externalReservation?.rez_id;

                await sendReservationConfirmationEmail({
                    reservationId: externalRezId || orderId,
                    user,
                    car,
                    pickupDate,
                    dropoffDate,
                    pickupTime: `${pickupHour}:${pickupMin}`,
                    dropoffTime: `${dropoffHour}:${dropoffMin}`,
                    pickupLocation,
                    dropoffLocation,
                    totalPrice: pendingData.totalPrice || calculatedBasePrice,
                    currency: currency || 'EUR'
                });
            } catch (emailErr) {
                console.error('⚠️ Rezervasyon onay e-postası gönderilemedi:', emailErr.message);
            }

            removePendingReservation(orderId);

            // Kupon kullanılmışsa kupon kullanımını işle
            const usedCouponCode = pendingData?.couponCode || pendingData?.appliedCoupon?.code;
            if (usedCouponCode) {
                try {
                    await applyCouponUsageAsync(usedCouponCode, {
                        orderId,
                        customerName: `${user?.firstName || ''} ${user?.lastName || ''}`.trim(),
                        customerEmail: user?.email,
                        discountAmount: pendingData.discountAmount || pendingData.appliedCoupon?.discountAmount || 0,
                        originalAmount: pendingData.originalTotalPrice || pendingData.totalPrice || calculatedBasePrice,
                        finalAmount: pendingData.totalPrice || calculatedBasePrice
                    });
                } catch (cErr) {
                    console.error('⚠️ Kupon kullanımı işlenirken hata:', cErr.message);
                }
            }

            const externalRezId = Array.isArray(externalReservation)
                ? (externalReservation[0]?.rez_id || externalReservation[0]?.id || externalReservation[0]?.Rez_ID)
                : (externalReservation?.rez_id || externalReservation?.id || externalReservation?.Rez_ID);

            if (!externalRezId) {
                throw new Error('Türev API rezervasyon kaydını onaylamadı (rez_id alınamadı).');
            }

            // Admin Paneli Depolarına Başarılı Kayıt
            try {
                recordReservation({
                    orderId,
                    externalRezId,
                    status: 'SUCCESS',
                    user,
                    car,
                    pickupDate,
                    dropoffDate,
                    pickupTime: formattedPickupTime,
                    dropoffTime: formattedDropoffTime,
                    pickupLocation,
                    dropoffLocation,
                    totalPrice: pendingData.totalPrice || calculatedBasePrice,
                    currency: currency || 'EUR',
                    pendingData
                });
            } catch (recErr) {
                console.error('⚠️ Admin kaydı oluşturulamadı:', recErr.message);
            }

            const successRedirectUrl = `${frontendUrl}/payment-success?oid=${encodeURIComponent(orderId)}&rezId=${encodeURIComponent(externalRezId || orderId)}`;

            return res.send(`
                <!DOCTYPE html>
                <html>
                <head><title>Ödeme Başarılı</title></head>
                <body>
                    <script>
                        window.location.href = "${successRedirectUrl}";
                    </script>
                    <p>Ödemeniz alındı ve rezervasyonunuz onaylandı! Yönlendiriliyorsunuz... <a href="${successRedirectUrl}">Tıklayın</a></p>
                </body>
                </html>
            `);

        } catch (turveErr) {
            console.error('❌ Ödeme alındı, Türev API uyarısı:', turveErr.message);
            removePendingReservation(orderId);
            
            // Admin Paneli Depolarına Hatalı Kayıt (Türev'e Düşmedi Uyarısı ile)
            try {
                recordReservation({
                    orderId,
                    externalRezId: null,
                    status: 'TURVE_ERROR',
                    errorMessage: turveErr.message,
                    user,
                    car,
                    pickupDate,
                    dropoffDate,
                    pickupTime: formattedPickupTime,
                    dropoffTime: formattedDropoffTime,
                    pickupLocation,
                    dropoffLocation,
                    totalPrice: pendingData.totalPrice || calculatedBasePrice,
                    currency: currency || 'EUR',
                    pendingData
                });
            } catch (recErr) {
                console.error('⚠️ Admin kaydı oluşturulamadı:', recErr.message);
            }

            // Ödeme başarılı olduğu için müşteriyi panikletmemek adına yine de ödeme başarı sayfasına yönlendir
            const successRedirectUrl = `${frontendUrl}/payment-success?oid=${encodeURIComponent(orderId)}&rezId=${encodeURIComponent(orderId)}`;
            return res.send(`
                <!DOCTYPE html>
                <html>
                <head><title>Ödeme Başarılı</title></head>
                <body>
                    <script>
                        window.location.href = "${successRedirectUrl}";
                    </script>
                    <p>Ödemeniz başarıyla alındı! Yönlendiriliyorsunuz... <a href="${successRedirectUrl}">Tıklayın</a></p>
                </body>
                </html>
            `);
        }

    } catch (error) {
        console.error('❌ QNB Callback Hata:', error);
        res.status(500).send('Internal Server Error');
    }
});

module.exports = router;
