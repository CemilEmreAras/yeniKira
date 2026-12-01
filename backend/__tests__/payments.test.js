// End-to-end tests for the payment flow, using the Türev mock (no network, no database).
process.env.MONGODB_URI = '';
process.env.TUREV_MODE = 'mock';
process.env.BACKEND_URL = 'http://localhost:5001';
process.env.FRONTEND_URL = 'http://localhost:3000';

jest.mock('../services/mailService', () => ({
    sendReservationConfirmationEmail: jest.fn(),
    sendReservationEmail: jest.fn(),
    sendContactEmail: jest.fn(),
    sendFranchiseEmail: jest.fn()
}));

const request = require('supertest');
const axios = require('axios');
const app = require('../api/index');
const mailService = require('../services/mailService');
const qnbService = require('../services/qnbService');
const { getReservationByOrderId } = require('../services/reservationStore');
const { getPendingReservation } = require('../services/reservationCache');

jest.setTimeout(20000);

const CREDS = { QNB_MERCHANT_ID: 'M123', QNB_STORE_KEY: 'storeKeySecret', QNB_USER_CODE: 'apiuser', QNB_MBR_ID: '5' };
const FALLBACK_TRY = 56.8825; // currencyService fallback rate used when the FX API is unreachable

const ymd = (d) => d.toISOString().slice(0, 10);
const inDays = (n) => { const d = new Date(); d.setUTCDate(d.getUTCDate() + n); return ymd(d); };

// Mock fleet: pickupId 103, first group = FIAT EGEA at 28 EUR/day -> carsParkId 901030.
const booking = (overrides = {}) => ({
    pickupId: '103', dropoffId: '103',
    pickupDate: inDays(10), pickupTime: '10:00',
    dropoffDate: inDays(13), dropoffTime: '10:00',
    carsParkId: '901030', groupId: '1', rezId: 'XML-901030',
    extras: { selected: { cdw: true } },
    paymentType: 'payPart',
    user: { firstName: 'Ada', lastName: 'Test', email: 'ada@example.com', phone: '+905551112233', country: 'TR' },
    pickupLocation: { name: 'Antalya', city: 'Antalya', address: 'Airport' },
    ...overrides
});
// 3 days: base 84 + cdw 18 + commission 8.4 = 110.4 total; pay part = 8.4 + 18 = 26.4
const card = { cardNumber: '4543600000000001', expMonth: '05', expYear: '2030', cvc: '123' };

const signedCallback = (fields) => {
    const body = { ResponseRnd: 'r-' + Math.random().toString(36).slice(2), ...fields };
    body.ResponseHash = qnbService.computeResponseHash(body);
    return body;
};

const init = (reservationData, amount = 26.4, currency = 'EUR') =>
    request(app).post('/api/payments/qnb-init').send({ reservationData, cardData: card, amount, currency });

describe('Payments: price, init and bank callback', () => {
    const saved = {};
    beforeAll(() => {
        for (const k of Object.keys(CREDS)) { saved[k] = process.env[k]; process.env[k] = CREDS[k]; }
    });
    afterAll(() => {
        for (const k of Object.keys(CREDS)) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; }
    });
    beforeEach(() => {
        // FX API unreachable in tests -> deterministic fallback rates
        jest.spyOn(axios, 'get').mockRejectedValue(new Error('offline'));
        // Bank gateway returns its 3D page
        jest.spyOn(axios, 'post').mockResolvedValue({ data: '<html><head></head><body>3D page</body></html>' });
    });

    test('quote is computed on the server', async () => {
        const res = await request(app).post('/api/payments/quote').send({ ...booking(), currency: 'EUR' });
        expect(res.status).toBe(200);
        expect(res.body.days).toBe(3);
        expect(res.body.totalEUR).toBeCloseTo(110.4, 2);
        expect(res.body.dueEUR).toBeCloseTo(26.4, 2);
    });

    test('init charges the server price in TRY and returns the bank page', async () => {
        const res = await init(booking());
        expect(res.status).toBe(200);
        expect(res.body.orderId).toMatch(/^HW\d{6}[0-9A-F]{10}$/);
        const expectedTRY = Math.round(26.4 * FALLBACK_TRY * 100) / 100;
        expect(res.body.amountTRY).toBeCloseTo(expectedTRY, 2);

        const sent = new URLSearchParams(axios.post.mock.calls[0][1]);
        expect(Number(sent.get('PurchAmount'))).toBeCloseTo(expectedTRY, 2);
        expect(sent.get('OrderId')).toBe(res.body.orderId);
        expect(res.body.htmlContent).toContain('integrity="sha256-');
    });

    test('a tampered amount is refused before contacting the bank', async () => {
        const res = await init(booking(), 1);
        expect(res.status).toBe(409);
        expect(res.body.code).toBe('PRICE_CHANGED');
        expect(axios.post).not.toHaveBeenCalled();
    });

    test('client-side prices and unknown extras are ignored', async () => {
        const res = await init(booking({
            extras: { selected: { cdw: true, navigation: true, hacker: true } }, totalPrice: 1, paymentAmount: 1
        }));
        expect(res.status).toBe(200); // navigation is not offered by this car, so the price is unchanged
    });

    test('return before pickup is rejected', async () => {
        const d = inDays(10);
        const res = await init(booking({ pickupDate: d, dropoffDate: d, pickupTime: '14:00', dropoffTime: '10:00' }));
        expect(res.status).toBe(400);
        expect(res.body.code).toBe('RETURN_BEFORE_PICKUP');
    });

    test('init is refused when the gateway is not configured', async () => {
        const key = process.env.QNB_STORE_KEY;
        delete process.env.QNB_STORE_KEY;
        const res = await init(booking());
        process.env.QNB_STORE_KEY = key;
        expect(res.status).toBe(503);
    });

    test('a forged "Approved" callback without a signature does not book anything', async () => {
        const { body: { orderId } } = await init(booking());
        const res = await request(app).post('/api/payments/qnb-callback').type('form')
            .send({ OrderId: orderId, Response: 'Approved', '3DStatus': '1', AuthCode: '1', ProcReturnCode: '00' });
        expect(res.text).toContain('/payment-fail');
        expect(await getReservationByOrderId(orderId)).toBeFalsy();
        expect((await getPendingReservation(orderId)).status).toBe('PENDING');
        expect(mailService.sendReservationConfirmationEmail).not.toHaveBeenCalled();
    });

    test('client-supplied booking data in the callback is ignored (old rezData fallback is gone)', async () => {
        const fake = Buffer.from(JSON.stringify(booking())).toString('base64url');
        const res = await request(app).post('/api/payments/qnb-callback?rezData=' + fake).type('form')
            .send(signedCallback({ OrderId: 'HW261201AAAAAAAAAA', AuthCode: '1', ProcReturnCode: '00', '3DStatus': '1' }));
        // Signed but unknown order: recorded for staff follow-up, never booked from the client data.
        expect(res.text).toContain('/payment-success');
        const rec = await getReservationByOrderId('HW261201AAAAAAAAAA');
        expect(rec.status).toBe('TURVE_ERROR');
        expect(rec.errorMessage).toContain('PAID_NO_DATA');
        expect(mailService.sendReservationConfirmationEmail).not.toHaveBeenCalled();
    });

    test('injection-style OrderId is rejected', async () => {
        const res = await request(app).post('/api/payments/qnb-callback').type('form')
            .send('OrderId[$ne]=x&Response=Approved&3DStatus=1&AuthCode=1&ProcReturnCode=00');
        expect(res.text).toContain('/payment-fail');
    });

    test('a signed approval books once, even if the bank calls back twice at the same time', async () => {
        const { body: { orderId, amountTRY } } = await init(booking());
        const cb = signedCallback({ OrderId: orderId, AuthCode: '654321', ProcReturnCode: '00', '3DStatus': '1', Response: 'Approved', PurchAmount: String(amountTRY) });

        const [r1, r2] = await Promise.all([
            request(app).post('/api/payments/qnb-callback').type('form').send(cb),
            request(app).post('/api/payments/qnb-callback').type('form').send(cb)
        ]);
        expect(r1.text).toContain('/payment-success');
        expect(r2.text).toContain('/payment-success');

        const r3 = await request(app).post('/api/payments/qnb-callback').type('form').send(cb);
        expect(r3.text).toContain('/payment-success');

        expect(mailService.sendReservationConfirmationEmail).toHaveBeenCalledTimes(1);
        const rec = await getReservationByOrderId(orderId);
        expect(rec.status).toBe('SUCCESS');
        expect(rec.pendingData.paymentAmount).toBeCloseTo(26.4, 2); // server amount, in EUR
        expect(rec.pendingData.extras.selected.cdw).toBe(true);
        expect((await getPendingReservation(orderId)).status).toBe('DONE');
    });

    test('a signed approval for a different amount is not booked', async () => {
        const { body: { orderId } } = await init(booking());
        const res = await request(app).post('/api/payments/qnb-callback').type('form')
            .send(signedCallback({ OrderId: orderId, AuthCode: '1', ProcReturnCode: '00', '3DStatus': '1', PurchAmount: '1.00' }));
        expect(res.text).toContain('/payment-fail');
        const rec = await getReservationByOrderId(orderId);
        expect(rec.errorMessage).toContain('AMOUNT_MISMATCH');
        expect(mailService.sendReservationConfirmationEmail).not.toHaveBeenCalled();
    });

    test('a signed decline is not booked', async () => {
        const { body: { orderId } } = await init(booking());
        const res = await request(app).post('/api/payments/qnb-callback').type('form')
            .send(signedCallback({ OrderId: orderId, AuthCode: '', ProcReturnCode: '51', '3DStatus': '1' }));
        expect(res.text).toContain('/payment-fail');
        expect(res.text).toContain('code=DECLINED');
        expect((await getPendingReservation(orderId)).status).toBe('FAILED');
    });
});

describe('Removed and hardened public endpoints', () => {
    test('booking without payment is gone', async () => {
        const res = await request(app).post('/api/reservations').send(booking());
        expect(res.status).toBe(410);
    });

    test('public cancel is gone', async () => {
        const res = await request(app).put('/api/reservations/123/cancel').send({ externalRezId: 'x', externalId: '1' });
        expect(res.status).toBe(410);
    });

    test('contact form rejects a list of email addresses', async () => {
        const res = await request(app).post('/api/contact')
            .send({ name: 'A', email: ['a@example.com', 'b@example.com'], subject: 'Hi', message: 'Hello', privacyAccepted: true });
        expect(res.status).toBe(400);
        expect(mailService.sendContactEmail).not.toHaveBeenCalled();
    });

    test('CORS is only granted to our own frontend', async () => {
        const ok = await request(app).get('/').set('Origin', 'http://localhost:3000');
        expect(ok.headers['access-control-allow-origin']).toBe('http://localhost:3000');
        const evil = await request(app).get('/').set('Origin', 'https://evil.example');
        expect(evil.headers['access-control-allow-origin']).toBeUndefined();
    });

    test('security headers are set', async () => {
        const res = await request(app).get('/');
        expect(res.headers['x-content-type-options']).toBe('nosniff');
        expect(res.headers['x-frame-options']).toBe('DENY');
        expect(res.headers['x-powered-by']).toBeUndefined();
    });
});
