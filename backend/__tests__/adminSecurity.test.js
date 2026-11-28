const request = require('supertest');
const express = require('express');

describe('Admin Route Security & Rate Limiting Tests', () => {
    let app;
    const TEST_KEY = 'super_secret_test_admin_key_999!';

    beforeAll(() => {
        process.env.ADMIN_SECRET_KEY = TEST_KEY;
        app = express();
        app.use(express.json());
        app.use('/api/admin', require('../routes/admin'));
    });

    test('Should block access with 401 when no x-admin-key header is provided', async () => {
        const res = await request(app).get('/api/admin/reservations');
        expect(res.status).toBe(401);
        expect(res.body.error).toContain('Yetkisiz erişim');
    });

    test('Should reject old default passwords like "123456" or "admin"', async () => {
        const res1 = await request(app)
            .get('/api/admin/reservations')
            .set('x-admin-key', '123456');
        expect(res1.status).toBe(401);

        const res2 = await request(app)
            .get('/api/admin/reservations')
            .set('x-admin-key', 'admin');
        expect(res2.status).toBe(401);
    });

    test('Should reject key passed in query string (log leakage prevention)', async () => {
        const res = await request(app).get(`/api/admin/reservations?key=${TEST_KEY}`);
        expect(res.status).toBe(401);
    });

    test('Should grant access with 200 when valid ADMIN_SECRET_KEY header is provided', async () => {
        const res = await request(app)
            .get('/api/admin/reservations')
            .set('x-admin-key', TEST_KEY);
        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
    });

    test('Should trigger rate limiting (429) after 5 failed attempts from same IP', async () => {
        const clientIp = '198.51.100.42'; // Test IP

        // 4 kez hatalı şifre dene (401)
        for (let i = 0; i < 4; i++) {
            const failRes = await request(app)
                .get('/api/admin/reservations')
                .set('x-forwarded-for', clientIp)
                .set('x-admin-key', 'wrong_password');
            expect(failRes.status).toBe(401);
        }

        // 5. hatalı deneme (engelleme tetiklenir)
        const fifthRes = await request(app)
            .get('/api/admin/reservations')
            .set('x-forwarded-for', clientIp)
            .set('x-admin-key', 'wrong_password');
        expect(fifthRes.status).toBe(401);

        // 6. deneme: artık 429 Too Many Requests dönmeli!
        const blockedRes = await request(app)
            .get('/api/admin/reservations')
            .set('x-forwarded-for', clientIp)
            .set('x-admin-key', 'any_password');
        expect(blockedRes.status).toBe(429);
        expect(blockedRes.body.error).toContain('Çok fazla hatalı giriş denemesi');
    });

    test('DELETE /api/admin/reservations/:orderId should require authentication', async () => {
        const res = await request(app).delete('/api/admin/reservations/TEST_ANY');
        expect(res.status).toBe(401);
    });

    test('DELETE /api/admin/reservations/:orderId should delete reservation when authorized', async () => {
        const { recordReservation } = require('../services/reservationStore');
        const testOrderId = `TEST_DEL_${Date.now()}`;
        recordReservation({
            orderId: testOrderId,
            totalPrice: 100,
            status: 'SUCCESS'
        });

        const deleteRes = await request(app)
            .delete(`/api/admin/reservations/${testOrderId}`)
            .set('x-admin-key', TEST_KEY);

        expect(deleteRes.status).toBe(200);
        expect(deleteRes.body.success).toBe(true);
        expect(deleteRes.body.message).toContain('başarıyla silindi');
    });
});
