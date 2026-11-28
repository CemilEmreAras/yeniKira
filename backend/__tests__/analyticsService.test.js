const { computeAdminAnalytics, resolveLocationAndRegion, extractFinancialMetrics, extractExtrasInfo, enrichReservationRecord } = require('../services/analyticsService');

describe('Admin Analytics Service', () => {
    const sampleReservations = [
        {
            orderId: 'XDRV-1',
            status: 'SUCCESS',
            pickupLocationName: 'Sofia, Bulgaria',
            pickupDate: '2026-10-15',
            dropoffDate: '2026-10-18',
            totalPrice: 120,
            currency: 'EUR',
            createdAt: '2026-10-14T10:00:00.000Z',
            pendingData: {
                pickupLocation: { city: 'Sofia Airport (SOF)', address: 'Sofia, Bulgaria' },
                basePrice: 100,
                paymentAmount: 46, // %10 komisyon (10) + 3 gün CDW (36)
                paymentType: 'payPart'
            }
        },
        {
            orderId: 'XDRV-2',
            status: 'SUCCESS',
            pickupLocationName: 'Dubai Airport',
            pickupDate: '2026-11-05',
            dropoffDate: '2026-11-07',
            totalPrice: 220,
            currency: 'EURO',
            createdAt: '2026-11-02T12:00:00.000Z',
            pendingData: {
                pickupLocation: { city: 'Dubai Airport (DXB)', address: 'Dubai, UAE' },
                basePrice: 200,
                paymentAmount: 20,
                paymentType: 'payPart'
            }
        },
        {
            orderId: 'XDRV-3',
            status: 'TURVE_ERROR',
            pickupLocationName: 'Miami Airport',
            pickupDate: '2026-07-10',
            dropoffDate: '2026-07-12',
            totalPrice: 300,
            currency: 'EUR',
            createdAt: '2026-07-05T15:00:00.000Z',
            pendingData: {
                pickupLocation: { city: 'Miami Airport (MIA)', address: 'Miami, USA' },
                basePrice: 250,
                paymentAmount: 25,
                paymentType: 'payPart'
            }
        },
        {
            orderId: 'TEST_REZ_999',
            status: 'SUCCESS',
            pickupLocationName: 'Belirtilmedi',
            totalPrice: 150,
            currency: 'EUR',
            createdAt: '2026-10-14T13:00:00.000Z',
            pendingData: { testPayload: true }
        }
    ];

    test('should resolve regions and canonical locations accurately', () => {
        expect(resolveLocationAndRegion(sampleReservations[0])).toMatchObject({
            locationLabel: 'Sofia Airport (SOF)',
            regionId: 'europe',
            regionLabel: 'Avrupa & Türkiye'
        });
        expect(resolveLocationAndRegion(sampleReservations[1])).toMatchObject({
            locationLabel: 'Dubai Airport (DXB)',
            regionId: 'mideast_africa',
            regionLabel: 'Orta Doğu & Afrika'
        });
        expect(resolveLocationAndRegion(sampleReservations[2])).toMatchObject({
            locationLabel: 'Miami Airport (MIA)',
            regionId: 'americas',
            regionLabel: 'Amerika & Karayipler'
        });
    });

    test('should treat PayPart collected amount as HW Rental profit', () => {
        const fin = extractFinancialMetrics(sampleReservations[0], 'EUR');
        expect(fin.totalRevenue).toBe(120);
        expect(fin.payPartProfit).toBe(46);
        expect(fin.paymentMode).toBe('payPart');
    });

    test('should aggregate monthly, quarterly and yearly totals excluding test records', () => {
        const monthly = computeAdminAnalytics(sampleReservations, { period: 'monthly', excludeTest: true });
        expect(monthly.excludedTestCount).toBe(1);
        expect(monthly.summary.totalReservations).toBe(3);
        expect(monthly.summary.totalRevenue).toBe(640);
        expect(monthly.summary.payPartProfit).toBe(91); // 46 + 20 + 25
        expect(monthly.timeSeries).toHaveLength(3); // 2026-07, 2026-10, 2026-11

        const quarterly = computeAdminAnalytics(sampleReservations, { period: 'quarterly', excludeTest: true });
        expect(quarterly.timeSeries).toHaveLength(2); // 2026-Q3 and 2026-Q4
        expect(quarterly.timeSeries[1].key).toBe('2026-Q4');
        expect(quarterly.timeSeries[1].payPartProfit).toBe(66); // 46 + 20

        const yearly = computeAdminAnalytics(sampleReservations, { period: 'yearly', excludeTest: true });
        expect(yearly.timeSeries).toHaveLength(1);
        expect(yearly.timeSeries[0].key).toBe('2026');
        expect(yearly.timeSeries[0].totalRevenue).toBe(640);
        expect(yearly.timeSeries[0].payPartProfit).toBe(91);
    });

    test('should filter correctly by region and location', () => {
        const europeOnly = computeAdminAnalytics(sampleReservations, {
            period: 'monthly',
            region: 'europe',
            excludeTest: true
        });
        expect(europeOnly.summary.totalReservations).toBe(1);
        expect(europeOnly.summary.payPartProfit).toBe(46);
        expect(europeOnly.byLocation[0].locationLabel).toBe('Sofia Airport (SOF)');
    });

    test('should extract extras info and identify CDW correctly', () => {
        const rezWithCdw = {
            orderId: 'XDRV-CDW',
            pendingData: {
                paymentType: 'payPart',
                paymentAmount: 50,
                extras: {
                    selected: { cdw: true, babySeat: true },
                    config: [
                        { key: 'cdw', name: 'Tam Güvence (CDW)', pricePerDay: 15 },
                        { key: 'babySeat', name: 'Bebek Koltuğu', pricePerDay: 5 }
                    ]
                }
            },
            pickupDate: '2026-10-10',
            dropoffDate: '2026-10-12',
            totalPrice: 150
        };

        const extras = extractExtrasInfo(rezWithCdw);
        expect(extras.hasCdw).toBe(true);
        expect(extras.activeExtras).toHaveLength(2);
        expect(extras.activeExtras[0].key).toBe('cdw');
        expect(extras.activeExtras[0].totalPrice).toBe(30); // 15 * 2 days

        const enriched = enrichReservationRecord(rezWithCdw, 'EUR');
        expect(enriched.paymentMode).toBe('payPart');
        expect(enriched.paidAmount).toBe(50);
        expect(enriched.remainingAmount).toBe(100);
        expect(enriched.hasCdw).toBe(true);
    });
});

