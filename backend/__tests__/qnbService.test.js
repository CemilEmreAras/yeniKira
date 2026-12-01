const qnbService = require('../services/qnbService');

const CREDS = { QNB_MERCHANT_ID: 'M123', QNB_STORE_KEY: 'storeKeySecret', QNB_USER_CODE: 'apiuser', QNB_MBR_ID: '5' };

const signed = (fields) => {
    const body = { ResponseRnd: 'rnd-abc', ...fields };
    body.ResponseHash = qnbService.computeResponseHash(body, {
        merchantId: CREDS.QNB_MERCHANT_ID, storeKey: CREDS.QNB_STORE_KEY, userCode: CREDS.QNB_USER_CODE
    });
    return body;
};

describe('QNB Finansbank (PayFor) service', () => {
    const saved = {};
    beforeAll(() => {
        for (const k of Object.keys(CREDS)) { saved[k] = process.env[k]; process.env[k] = CREDS[k]; }
    });
    afterAll(() => {
        for (const k of Object.keys(CREDS)) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; }
    });

    test('create3DPayload builds the form with a random Rnd and a hash', () => {
        const payload = qnbService.create3DPayload({
            amount: 150.5, currency: '949', orderId: 'HW261201ABCDEF1234',
            okUrl: 'https://api.example.com/cb', failUrl: 'https://api.example.com/cb',
            pan: '4543 6000 0000 0001', cv2: '123', expMonth: '5', expYear: '2028'
        });
        expect(payload.fields.OrderId).toBe('HW261201ABCDEF1234');
        expect(payload.fields.PurchAmount).toBe('150.5');
        expect(payload.fields.Pan).toBe('4543600000000001');
        expect(payload.fields.Expiry).toBe('0528');
        expect(payload.fields.Rnd).toMatch(/^[0-9a-f]{32}$/);
        expect(payload.fields.Hash).toBeTruthy();
    });

    test('approves only a correctly signed, approved callback', () => {
        const r = qnbService.verify3DCallback(signed({
            OrderId: 'HW261201ABCDEF1234', AuthCode: '123456', ProcReturnCode: '00', '3DStatus': '1', Response: 'Approved'
        }));
        expect(r.isValid).toBe(true);
        expect(r.isApproved).toBe(true);
        expect(r.orderId).toBe('HW261201ABCDEF1234');
    });

    test('rejects a callback with no signature even if it says "Approved"', () => {
        const r = qnbService.verify3DCallback({
            OrderId: 'HW261201ABCDEF1234', AuthCode: '1', ProcReturnCode: '00', '3DStatus': '1', Response: 'Approved'
        });
        expect(r.isValid).toBe(false);
        expect(r.isApproved).toBe(false);
    });

    test('rejects the old HASH/HASHPARAMS style forgery', () => {
        const r = qnbService.verify3DCallback({
            OrderId: 'HW261201ABCDEF1234', AuthCode: '1', ProcReturnCode: '00', '3DStatus': '1', Response: 'Approved',
            HASHPARAMS: 'OrderId:Response', HASH: 'anything'
        });
        expect(r.isApproved).toBe(false);
    });

    test('rejects a signed callback whose fields were changed afterwards', () => {
        const body = signed({ OrderId: 'HW261201ABCDEF1234', AuthCode: '', ProcReturnCode: '05', '3DStatus': '1' });
        body.ProcReturnCode = '00';
        body.AuthCode = '999999';
        const r = qnbService.verify3DCallback(body);
        expect(r.isValid).toBe(false);
        expect(r.isApproved).toBe(false);
    });

    test('a correctly signed decline is valid but not approved', () => {
        const r = qnbService.verify3DCallback(signed({
            OrderId: 'HW261201ABCDEF1234', AuthCode: '', ProcReturnCode: '51', '3DStatus': '1', ErrMsg: 'Yetersiz bakiye'
        }));
        expect(r.isValid).toBe(true);
        expect(r.isApproved).toBe(false);
        expect(r.message).toContain('Yetersiz bakiye');
    });

    test('rejects everything when the gateway is not configured', () => {
        const key = process.env.QNB_STORE_KEY;
        delete process.env.QNB_STORE_KEY;
        const r = qnbService.verify3DCallback({ OrderId: 'HW261201ABCDEF1234', ResponseHash: 'x', ResponseRnd: 'y' });
        process.env.QNB_STORE_KEY = key;
        expect(r.isApproved).toBe(false);
    });
});
