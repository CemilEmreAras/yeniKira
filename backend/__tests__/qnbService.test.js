const qnbService = require('../services/qnbService');

describe('QNB Finansbank VPOS Service', () => {
    test('create3DPayload should generate valid form fields and SHA-512 ver3 hash', () => {
        const payload = qnbService.create3DPayload({
            amount: 150.00,
            currency: '978',
            orderId: 'TEST-ORD-123',
            userEmail: 'test@example.com',
            installment: '1',
            okUrl: 'http://localhost:5001/api/payments/qnb-callback',
            failUrl: 'http://localhost:5001/api/payments/qnb-callback',
            pan: '4543 6000 0000 0001',
            cv2: '123',
            expMonth: '05',
            expYear: '2028'
        });

        expect(payload).toHaveProperty('vposUrl');
        expect(payload).toHaveProperty('fields');
        expect(payload.fields.MbrId).toBeDefined();
        expect(payload.fields.OrderId).toBe('TEST-ORD-123');
        expect(payload.fields.PurchAmount).toBe('150');
        expect(payload.fields.Hash).toBeDefined();
        expect(payload.fields.Pan).toBe('4543600000000001');
        expect(payload.fields.Expiry).toBe('0528');
    });

    test('verify3DCallback should correctly identify approved bank responses', () => {
        const mockCallbackBody = {
            Response: 'Approved',
            '3DStatus': '1',
            ProcReturnCode: '00',
            AuthCode: '123456',
            oid: 'TEST-ORD-123',
            Err_Msg: ''
        };

        const result = qnbService.verify3DCallback(mockCallbackBody);
        expect(result.isApproved).toBe(true);
        expect(result.orderId).toBe('TEST-ORD-123');
    });

    test('verify3DCallback should reject declined bank responses', () => {
        const mockCallbackBody = {
            Response: 'Declined',
            mdStatus: '0',
            oid: 'TEST-ORD-123',
            Err_Msg: 'Kart bakiyesi yetersiz'
        };

        const result = qnbService.verify3DCallback(mockCallbackBody);
        expect(result.isApproved).toBe(false);
        expect(result.message).toContain('Kart bakiyesi yetersiz');
    });

    test('verify3DCallback should reject tampered callbacks with invalid HASH', () => {
        const mockCallbackBody = {
            Response: 'Approved',
            '3DStatus': '1',
            ProcReturnCode: '00',
            AuthCode: '123456',
            oid: 'TEST-ORD-123',
            HASHPARAMS: 'oid:Response:ProcReturnCode:AuthCode',
            HASH: 'FORGED_INVALID_HASH_VALUE=='
        };

        const result = qnbService.verify3DCallback(mockCallbackBody);
        expect(result.isValid).toBe(false);
        expect(result.isApproved).toBe(false);
        expect(result.message).toContain('Hash Mismatch');
    });
});
