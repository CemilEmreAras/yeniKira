const axios = require('axios');
const crypto = require('crypto');
const { HttpsProxyAgent } = require('https-proxy-agent');

/**
 * QNB Finansbank VPOS (NestPay 3D Secure) Service
 */

/**
 * Generate 3D Secure Form Parameters and Hash for QNB VPOS
 * @param {Object} params
 * @returns {Object} Form fields to be submitted to QNB 3D Gateway
 */
const create3DPayload = (params) => {
    const {
        amount,
        currency = '949', // 949 = TRY (TL), 978 = EUR, 840 = USD
        orderId = '',
        userEmail = '',
        installment = '0',
        okUrl,
        failUrl,
        pan = '',
        cv2 = '',
        expMonth = '',
        expYear = '',
        cardHolder = '',
        lang = 'tr'
    } = params;

    const mbrId = process.env.QNB_MBR_ID || '5';
    const merchantId = process.env.QNB_MERCHANT_ID || '';
    const userCode = process.env.QNB_USER_CODE || '';
    const merchantPass = process.env.QNB_STORE_KEY || '';
    const secureType = '3DPay'; // Official 3DPay mode (Automatic capture after 3D)
    const txnType = 'Auth';
    const installmentCount = installment ? installment.toString() : '0';
    const purchAmountStr = typeof amount === 'number' ? amount.toString() : amount;

    // Official PHP Hash Calculation: pack('H*', sha1($hashstr)) in Node.js -> sha1 binary digest encoded in base64
    const rnd = crypto.randomBytes(16).toString('hex');
    const hashstr = `${mbrId}${orderId}${purchAmountStr}${okUrl}${failUrl}${txnType}${installmentCount}${rnd}${merchantPass}`;
    const hash = crypto.createHash('sha1').update(hashstr, 'utf-8').digest('base64');

    const formattedExpMonth = expMonth ? expMonth.toString().padStart(2, '0') : '';
    const formattedExpYear = expYear ? expYear.toString().slice(-2) : '';
    const expiry = `${formattedExpMonth}${formattedExpYear}`;

    return {
        vposUrl: process.env.QNB_VPOS_URL || 'https://vpos.qnb.com.tr/Gateway/Default.aspx',
        fields: {
            MbrId: mbrId,
            MerchantID: merchantId,
            UserCode: userCode,
            SecureType: secureType,
            TxnType: txnType,
            InstallmentCount: installmentCount,
            Currency: currency,
            OkUrl: okUrl,
            FailUrl: failUrl,
            OrderId: orderId,
            OrgOrderId: '',
            PurchAmount: purchAmountStr,
            Lang: ['tr', 'en', 'de', 'es', 'fr', 'it', 'nl', 'pt', 'pl', 'ar', 'ru', 'zh', 'ko', 'th'].includes((lang || '').split('-')[0].toLowerCase()) ? (lang || '').split('-')[0].toUpperCase() : 'TR',
            Rnd: rnd,
            Hash: hash,
            CardHolderName: cardHolder || 'HW RENTAL',
            Pan: pan ? pan.replace(/\s+/g, '') : '',
            Cvv2: cv2 || '',
            Expiry: expiry
        }
    };
};


/**
 * PayFor 3D callback signature:
 *   base64(sha1(MerchantID + StoreKey + OrderId + AuthCode + ProcReturnCode + 3DStatus + ResponseRnd + UserCode))
 * compared with the posted ResponseHash. (Same formula as the mews/pos PayFor integration.)
 */
const computeResponseHash = (body, creds = {}) => {
    const merchantId = creds.merchantId ?? process.env.QNB_MERCHANT_ID ?? '';
    const storeKey = creds.storeKey ?? process.env.QNB_STORE_KEY ?? '';
    const userCode = creds.userCode ?? process.env.QNB_USER_CODE ?? '';
    const s = (v) => (typeof v === 'string' || typeof v === 'number' ? String(v) : '');
    const hashStr = `${merchantId}${storeKey}${s(body.OrderId)}${s(body.AuthCode)}${s(body.ProcReturnCode)}${s(body['3DStatus'])}${s(body.ResponseRnd)}${userCode}`;
    return crypto.createHash('sha1').update(hashStr, 'utf-8').digest('base64');
};

const safeEqual = (a, b) => {
    const ba = Buffer.from(String(a), 'utf8');
    const bb = Buffer.from(String(b), 'utf8');
    return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
};

/**
 * Verify a QNB (PayFor) 3D Secure callback.
 * A callback without a valid ResponseHash is NEVER treated as approved.
 * @returns {{ isValid: boolean, isApproved: boolean, message: string, orderId: string }}
 */
const verify3DCallback = (reqBody = {}) => {
    const body = reqBody || {};
    const orderIdVal = typeof body.OrderId === 'string' ? body.OrderId : '';
    const bankMessage = [body.ErrMsg, body.Err_Msg, body.ErrMsgTxt, body.errMsg]
        .find((m) => typeof m === 'string' && m.trim()) || '';

    if (!process.env.QNB_STORE_KEY || !process.env.QNB_MERCHANT_ID) {
        return { isValid: false, isApproved: false, message: 'Payment gateway is not configured', orderId: orderIdVal };
    }
    if (typeof body.ResponseHash !== 'string' || typeof body.ResponseRnd !== 'string' || !orderIdVal) {
        return { isValid: false, isApproved: false, message: 'Missing bank signature', orderId: orderIdVal };
    }
    if (!safeEqual(computeResponseHash(body), body.ResponseHash)) {
        console.warn('🚨 QNB callback signature mismatch, rejected.');
        return { isValid: false, isApproved: false, message: 'Invalid bank signature', orderId: orderIdVal };
    }

    const procCode = typeof body.ProcReturnCode === 'string' ? body.ProcReturnCode : '';
    const bankResponse = typeof body.Response === 'string' ? body.Response : '';
    const isApproved = procCode === '00'
        && String(body['3DStatus']) === '1'
        && typeof body.AuthCode === 'string' && body.AuthCode.length > 0
        && (!bankResponse || bankResponse.toUpperCase() === 'APPROVED');

    return {
        isValid: true,
        isApproved,
        message: isApproved ? 'Ödeme Başarılı' : (bankMessage || `Banka Yanıtı: ${bankResponse || procCode || 'Ödeme Reddedildi'}`),
        orderId: orderIdVal
    };
};

/**
 * 2. Adım: 3D Kullanıcı Doğrulaması sonrası QNB Gateway'den parayı tahsil etme (3DModelPayment)
 * @param {Object} callbackParams - Bankanın sitemize gönderdiği POST parametreleri
 * @returns {Promise<Object>} { isApproved: boolean, message: string }
 */
const complete3DPayment = async (callbackParams) => {
    const { RequestGuid, OrderId, oid, '3DStatus': status3D } = callbackParams;

    const orderIdVal = OrderId || oid || '';

    // Eğer 3DStatus === '1' (veya ok ise) 2. Adım Çekim İsteği Gönder
    if (status3D?.toString() === '1' || callbackParams.Response === 'Approved') {
        const userCode = process.env.QNB_USER_CODE || '';
        const userPass = process.env.QNB_USER_PASS || '';
        const vposUrl = process.env.QNB_VPOS_URL || 'https://vpos.qnb.com.tr/Gateway/Default.aspx';

        const postData = new URLSearchParams();
        postData.append('RequestGuid', RequestGuid || '');
        postData.append('OrderId', orderIdVal);
        postData.append('UserCode', userCode);
        postData.append('UserPass', userPass);
        postData.append('SecureType', '3DModelPayment');

        try {
            const fixieUrl = process.env.FIXIE_URL;
            const axiosConfig = {
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
            };

            if (fixieUrl) {
                const agent = new HttpsProxyAgent(fixieUrl);
                axiosConfig.httpsAgent = agent;
                axiosConfig.httpAgent = agent;
            }

            const response = await axios.post(vposUrl, postData.toString(), axiosConfig);

            const resultText = typeof response.data === 'string' ? response.data : JSON.stringify(response.data);
            console.log('📥 QNB 2. Adım 3DModelPayment Yanıtı:', resultText);

            // Yanıt formatı key=val;;key2=val2 şeklindedir
            const isApproved = resultText.includes('Response=Approved') || resultText.includes('ProcReturnCode=00') || resultText.includes('3DStatus=1');

            return {
                isApproved,
                message: isApproved ? 'Ödeme Başarılı' : `Banka Tahsilat Hatası: ${resultText}`,
                orderId: orderIdVal
            };
        } catch (err) {
            console.error('❌ QNB 2. Adım Fetch Hatası:', err.message || err);
            return { isApproved: false, message: err.message, orderId: orderIdVal };
        }
    }

    return {
        isApproved: false,
        message: callbackParams.ErrMsg || callbackParams.Err_Msg || '3D Doğrulama Başarısız',
        orderId: orderIdVal
    };
};

module.exports = {
    create3DPayload,
    verify3DCallback,
    computeResponseHash,
    complete3DPayment
};
