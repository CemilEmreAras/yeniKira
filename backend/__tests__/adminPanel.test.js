// Admin panel endpoints: health, notes/resolved, retry to Türev (mock).
process.env.MONGODB_URI = '';
process.env.TUREV_MODE = 'mock';

const request = require('supertest');
const express = require('express');
const { recordReservationAsync, getReservationByOrderId, deleteReservation } = require('../services/reservationStore');

const KEY = 'admin-panel-test-key-0123456789';
const ORDER = 'HW261208ABCDEF0123';

describe('Admin panel endpoints', () => {
    let app;
    const saved = {};
    beforeAll(async () => {
        for (const k of ['ADMIN_SECRET_KEY', 'QNB_STORE_KEY', 'SMTP_PASS']) saved[k] = process.env[k];
        process.env.ADMIN_SECRET_KEY = KEY;
        process.env.QNB_STORE_KEY = 'super-secret-store-key-value';
        process.env.SMTP_PASS = 'super-secret-smtp-password';
        app = express();
        app.use(express.json());
        app.use('/api/admin', require('../routes/admin'));

        await recordReservationAsync({
            orderId: ORDER,
            externalRezId: null,
            status: 'TURVE_ERROR',
            errorMessage: 'External API Rezervasyon Hatası: test',
            user: { firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com', phone: '+905551112233', country: 'TR' },
            car: { brand: 'Fiat', model: 'Egea' },
            pickupDate: '2030-01-10', dropoffDate: '2030-01-13', pickupTime: '10:00', dropoffTime: '10:00',
            pickupLocation: { city: 'Antalya' }, dropoffLocation: { city: 'Antalya', sameLocation: true },
            totalPrice: 110.4, currency: 'EUR',
            pendingData: {
                orderId: ORDER, pickupId: '103', dropoffId: '103', carsParkId: '901030', groupId: '1', rezId: 'XML-901030',
                pickupDate: '2030-01-10', dropoffDate: '2030-01-13', pickupTime: '10:00', dropoffTime: '10:00',
                user: { firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com', phone: '+905551112233' },
                extras: { selected: { cdw: true }, totalExtrasPrice: 18 }, basePrice: 84, totalPrice: 110.4, paymentAmount: 26.4, paymentType: 'payPart'
            }
        });
    });

    afterAll(async () => {
        await deleteReservation(ORDER);
        for (const [k, v] of Object.entries(saved)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
    });

    const auth = (req) => req.set('x-admin-key', KEY);

    test('health needs the admin key', async () => {
        const res = await request(app).get('/api/admin/health');
        expect(res.status).toBe(401);
    });

    test('health lists checks but never returns secret values', async () => {
        const res = await auth(request(app).get('/api/admin/health'));
        expect(res.status).toBe(200);
        expect(Array.isArray(res.body.checks)).toBe(true);
        const text = JSON.stringify(res.body);
        expect(text).not.toContain('super-secret-store-key-value');
        expect(text).not.toContain('super-secret-smtp-password');
        expect(text).not.toContain(KEY);
    });

    test('saves an internal note and the resolved marker', async () => {
        const res = await auth(request(app).patch(`/api/admin/reservations/${ORDER}`)).send({ adminNote: 'Müşteri arandı', resolved: true });
        expect(res.status).toBe(200);
        const rec = await getReservationByOrderId(ORDER);
        expect(rec.adminNote).toBe('Müşteri arandı');
        expect(rec.resolvedAt).toBeTruthy();

        await auth(request(app).patch(`/api/admin/reservations/${ORDER}`)).send({ resolved: false });
        expect((await getReservationByOrderId(ORDER)).resolvedAt).toBeNull();
    });

    test('retry sends to Türev and keeps the customer and creation date', async () => {
        const before = await getReservationByOrderId(ORDER);
        const res = await auth(request(app).post('/api/admin/retry-turve')).send({ orderId: ORDER });
        expect(res.status).toBe(200);
        expect(res.body.externalRezId).toBeTruthy();

        const after = await getReservationByOrderId(ORDER);
        expect(after.status).toBe('SUCCESS');
        expect(after.user.name).toBe('Ada Lovelace');
        expect(after.createdAt).toBe(before.createdAt);
        expect(after.adminNote).toBe('Müşteri arandı');

        // a second retry is refused (would create a duplicate booking)
        const again = await auth(request(app).post('/api/admin/retry-turve')).send({ orderId: ORDER });
        expect(again.status).toBe(409);
    });
});
