import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';

const REGION_META = {
    europe: { id: 'europe', label: 'Avrupa & Türkiye', icon: '🇪🇺' },
    mideast_africa: { id: 'mideast_africa', label: 'Orta Doğu & Afrika', icon: '🌍' },
    americas: { id: 'americas', label: 'Amerika & Karayipler', icon: '🌎' },
    asia_oceania: { id: 'asia_oceania', label: 'Asya & Okyanusya', icon: '🌏' },
    other: { id: 'other', label: 'Diğer / Belirtilmemiş', icon: '📍' }
};

const REGION_KEYWORDS = [
    {
        id: 'europe',
        keywords: [
            'turkey', 'türkiye', 'turkiye', 'antalya', 'nevsehir', 'nevşehir', 'cappadocia', 'kapadokya',
            'kayseri', 'istanbul', 'izmir', 'ankara', 'bodrum', 'dalaman', 'trabzon', 'adana',
            'bulgaria', 'bulgaristan', 'sofia', 'sofya', 'varna', 'burgas', 'plovdiv',
            'azerbaijan', 'azerbaycan', 'baku', 'bakü',
            'turkey', 'türkiye', 'antalya', 'istanbul', 'kayseri', 'nevsehir', 'cappadocia', 'kapadokya', 'dalaman', 'diyarbakir', 'diyarbakır',
            'bulgaria', 'bulgaristan', 'sofia', 'varna', 'azerbaijan', 'azerbaycan', 'baku', 'bakü',
            'germany', 'almanya', 'frankfurt', 'berlin', 'munich', 'münih', 'dusseldorf', 'hamburg',
            'france', 'fransa', 'paris', 'nice', 'italy', 'italya', 'rome', 'milan', 'naples', 'napoli', 'palermo',
            'spain', 'ispanya', 'madrid', 'barcelona', 'greece', 'yunanistan', 'athens',
            'uk', 'united kingdom', 'london', 'netherlands', 'amsterdam', 'austria', 'vienna', 'innsbruck', 'tyrol', 'tirol',
            'poland', 'warsaw', 'romania', 'romanya', 'georgia', 'gürcistan', 'tbilisi', 'batumi', 'kutaisi', 'cyprus', 'kıbrıs', 'larnaca',
            'serbia', 'belgrade', 'croatia', 'albania', 'montenegro'
        ]
    },
    {
        id: 'mideast_africa',
        keywords: [
            'dubai', 'uae', 'united arab emirates', 'abu dhabi', 'morocco', 'fas', 'agadir', 'marrakesh',
            'casablanca', 'rabat', 'jordan', 'ürdün', 'amman', 'oman', 'muscat', 'salalah', 'kenya', 'nairobi', 'mombasa',
            'zambia', 'lusaka', 'livingstone', 'ndola', 'solwezi', 'mauritius', 'tanzania', 'zanzibar',
            'egypt', 'cairo', 'qatar', 'doha', 'saudi', 'riyadh', 'jeddah', 'medina', 'medine', 'south africa', 'cape town'
        ]
    },
    {
        id: 'americas',
        keywords: [
            'usa', 'united states', 'miami', 'orlando', 'new york', 'los angeles', 'mexico', 'cancun',
            'bahamas', 'nassau', 'freeport', 'barbados', 'bridgetown', 'trinidad', 'tobago', 'sint maarten', 'sint martin',
            'curacao', 'willemstad', 'dominican', 'punta cana', 'canada', 'toronto', 'brazil', 'colombia'
        ]
    },
    {
        id: 'asia_oceania',
        keywords: [
            'australia', 'sydney', 'melbourne', 'hobart', 'launceston', 'new zealand', 'auckland', 'malaysia', 'kuala lumpur', 'penang',
            'sri lanka', 'colombo', 'fiji', 'nadi', 'thailand', 'bangkok', 'phuket', 'japan', 'tokyo', 'okinawa',
            'korea', 'seoul', 'china', 'singapore', 'indonesia', 'bali', 'india'
        ]
    }
];

const TURKISH_MONTHS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const QUARTER_RANGES = { 1: 'Oca-Mar', 2: 'Nis-Haz', 3: 'Tem-Eyl', 4: 'Eki-Ara' };
const CURRENCY_SYMBOLS = { EUR: '€', EURO: '€', TRY: '₺', USD: '$', GBP: '£' };

const FALLBACK_RATES = { EUR: 1, TRY: 38.5, USD: 1.08, GBP: 0.85 };

export const formatMoney = (val, currency = 'EUR') => {
    const sym = CURRENCY_SYMBOLS[currency] || '€';
    const num = Number(val || 0);
    return `${sym}${num.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const convertClientPrice = (amount, fromCurr, toCurr, rates) => {
    const num = Number(amount || 0);
    if (!num) return 0;
    const from = (fromCurr || 'EUR').toUpperCase() === 'EURO' ? 'EUR' : (fromCurr || 'EUR').toUpperCase();
    const to = (toCurr || 'EUR').toUpperCase() === 'EURO' ? 'EUR' : (toCurr || 'EUR').toUpperCase();
    if (from === to) return num;
    const r = rates || FALLBACK_RATES;
    const inEur = from === 'EUR' ? num : num / (r[from] || 1);
    return to === 'EUR' ? inEur : inEur * (r[to] || 1);
};

export const resolveClientLocAndRegion = (item) => {
    if (item.locationLabel && item.regionId) {
        return {
            locationLabel: item.locationLabel,
            regionId: item.regionId,
            regionLabel: item.regionLabel || REGION_META[item.regionId]?.label || REGION_META.other.label,
            regionIcon: item.regionIcon || REGION_META[item.regionId]?.icon || '📍'
        };
    }
    const pdPickup = item?.pendingData?.pickupLocation;
    const rawCity = (pdPickup?.city || '').trim();
    const rawAddr = (pdPickup?.address || '').trim();
    const stored = (item?.pickupLocationName || '').trim();

    let locationLabel = 'Belirtilmedi';
    if (rawCity && rawCity !== 'Belirtilmedi') locationLabel = rawCity;
    else if (stored && stored !== 'Belirtilmedi') locationLabel = stored;
    else if (rawAddr && rawAddr !== 'Belirtilmedi') locationLabel = rawAddr;

    const hay = `${rawCity} ${rawAddr} ${stored} ${item?.dropoffLocationName || ''}`.toLowerCase();
    let regionId = 'other';
    for (const grp of REGION_KEYWORDS) {
        if (grp.keywords.some(k => hay.includes(k))) {
            regionId = grp.id;
            break;
        }
    }
    const info = REGION_META[regionId] || REGION_META.other;
    return { locationLabel, regionId: info.id, regionLabel: info.label, regionIcon: info.icon };
};

export const extractClientExtrasInfo = (record) => {
    const pd = record?.pendingData || {};
    const selected = pd.extras?.selected || record?.selectedExtras || pd.selectedExtras || record?.extras?.selected || {};
    const cfg = Array.isArray(pd.extras?.config) ? pd.extras.config : (Array.isArray(record?.extras?.config) ? record.extras.config : []);

    let days = 1;
    if (record?.pickupDate && record?.dropoffDate) {
        const diffH = (new Date(record.dropoffDate) - new Date(record.pickupDate)) / (1000 * 60 * 60);
        if (!isNaN(diffH) && diffH > 0) {
            const whole = Math.floor(diffH / 24);
            days = Math.max(whole + (diffH % 24 > 2 ? 1 : 0), 1);
        }
    }

    const hasCdw = Boolean(selected.cdw || selected.CDW || selected.tamKoruma);
    const hasScdw = Boolean(selected.scdw || selected.SCDW);
    const hasExtendedCancellation = Boolean(selected.extendedCancellation || selected.esnekIptal);
    const hasBabySeat = Boolean(selected.babySeat || selected.bebekKoltugu);
    const hasNavigation = Boolean(selected.navigation || selected.gps);
    const hasAdditionalDriver = Boolean(selected.additionalDriver || selected.ekSurucu);
    const hasYoungDriver = Boolean(selected.youngDriver || selected.gencSurucu);

    const activeExtras = [];
    if (hasCdw) {
        const c = cfg.find(i => i.key === 'cdw');
        const pricePerDay = c?.pricePerDay != null ? Number(c.pricePerDay) : 6;
        activeExtras.push({ key: 'cdw', label: 'CDW (Tam Koruma)', icon: '🛡️', isCdw: true, pricePerDay, totalPrice: pricePerDay * days });
    }
    if (hasScdw) {
        const c = cfg.find(i => i.key === 'scdw');
        const pricePerDay = c?.pricePerDay != null ? Number(c.pricePerDay) : 0;
        activeExtras.push({ key: 'scdw', label: 'SCDW (Süper Koruma)', icon: '🛡️', isCdw: true, pricePerDay, totalPrice: pricePerDay * days });
    }
    if (hasExtendedCancellation) {
        const c = cfg.find(i => i.key === 'extendedCancellation');
        const pricePerDay = c?.pricePerDay != null ? Number(c.pricePerDay) : 5;
        activeExtras.push({ key: 'extendedCancellation', label: 'Esnek İptal (72s)', icon: '⏱️', isCdw: false, pricePerDay, totalPrice: pricePerDay * days });
    }
    if (hasBabySeat) {
        const c = cfg.find(i => i.key === 'babySeat');
        const pricePerDay = c?.pricePerDay != null ? Number(c.pricePerDay) : 5;
        activeExtras.push({ key: 'babySeat', label: 'Bebek Koltuğu', icon: '👶', isCdw: false, pricePerDay, totalPrice: pricePerDay * days });
    }
    if (hasNavigation) {
        const c = cfg.find(i => i.key === 'navigation');
        const pricePerDay = c?.pricePerDay != null ? Number(c.pricePerDay) : 10;
        activeExtras.push({ key: 'navigation', label: 'GPS / Navigasyon', icon: '🧭', isCdw: false, pricePerDay, totalPrice: pricePerDay * days });
    }
    if (hasAdditionalDriver) {
        const c = cfg.find(i => i.key === 'additionalDriver');
        const pricePerDay = c?.pricePerDay != null ? Number(c.pricePerDay) : 15;
        activeExtras.push({ key: 'additionalDriver', label: 'Ek Sürücü', icon: '👤', isCdw: false, pricePerDay, totalPrice: pricePerDay * days });
    }
    if (hasYoungDriver) {
        const c = cfg.find(i => i.key === 'youngDriver');
        const pricePerDay = c?.pricePerDay != null ? Number(c.pricePerDay) : 5;
        activeExtras.push({ key: 'youngDriver', label: 'Genç Sürücü', icon: '⚡', isCdw: false, pricePerDay, totalPrice: pricePerDay * days });
    }

    Object.keys(selected).forEach(k => {
        if (selected[k] && !['cdw', 'scdw', 'extendedCancellation', 'babySeat', 'navigation', 'additionalDriver', 'youngDriver'].includes(k)) {
            activeExtras.push({ key: k, label: k, icon: '✨', isCdw: false, pricePerDay: 0, totalPrice: 0 });
        }
    });

    const calculatedExtrasTotal = activeExtras.reduce((sum, item) => sum + (item.totalPrice || 0), 0);
    const totalExtrasPrice = Number(pd.extras?.totalExtrasPrice ?? record?.extras?.totalExtrasPrice ?? calculatedExtrasTotal) || 0;

    return {
        hasCdw,
        hasScdw,
        hasExtendedCancellation,
        hasBabySeat,
        hasNavigation,
        hasAdditionalDriver,
        hasYoungDriver,
        hasAnyExtra: activeExtras.length > 0,
        activeExtras,
        totalExtrasPrice: Number(totalExtrasPrice.toFixed(2)),
        days,
        rawSelected: selected
    };
};

export const resolveReservationPayment = (record) => {
    const pd = record?.pendingData || {};
    const rawTotal = Number(record?.totalPrice ?? pd.totalPrice ?? 0) || 0;
    const rawPaymentAmt = pd.paymentAmount != null && !isNaN(Number(pd.paymentAmount)) ? Number(pd.paymentAmount) : null;
    const rawPaymentType = pd.paymentType || record?.paymentType;

    let paymentMode = 'payPart';
    if (rawPaymentType === 'payFull' || (rawTotal > 0 && rawPaymentAmt !== null && Math.abs(rawPaymentAmt - rawTotal) < 0.05)) {
        paymentMode = 'payFull';
    } else if (rawPaymentType === 'payPart') {
        paymentMode = 'payPart';
    } else if (rawPaymentAmt !== null && rawTotal > 0 && rawPaymentAmt < rawTotal) {
        paymentMode = 'payPart';
    }

    const paidAmount = paymentMode === 'payFull' ? rawTotal : (rawPaymentAmt !== null ? rawPaymentAmt : 0);
    const remainingAmount = paymentMode === 'payFull' ? 0 : Math.max(0, rawTotal - paidAmount);

    return {
        paymentMode,
        paidAmount: Number(paidAmount.toFixed(2)),
        remainingAmount: Number(remainingAmount.toFixed(2)),
        totalPrice: rawTotal,
        currency: record?.currency || pd.currency || 'EUR'
    };
};

export const computeClientFallbackAnalytics = (reservations, filters, rates) => {
    const { period, region, location, status, startDate, endDate, excludeTest, displayCurrency } = filters;

    const enriched = (reservations || []).map(item => {
        const loc = resolveClientLocAndRegion(item);
        const extrasInfo = item.extrasInfo || extractClientExtrasInfo(item);
        const payInfo = resolveReservationPayment(item);
        const pd = item.pendingData || {};
        const isTest = item.isTest ?? (String(item.orderId || '').startsWith('TEST_') || Boolean(pd.testPayload));
        const srcCurr = (item.currency || pd.currency || 'EUR').toUpperCase();
        const rawTotal = Number(item.totalPrice ?? pd.totalPrice ?? 0) || 0;
        const rawBase = Number(pd.calculatedBasePrice ?? pd.basePrice ?? 0) || 0;
        const rawCommission = Number(pd.commission ?? (rawBase > 0 ? rawBase * 0.10 : 0)) || 0;
        const rawDiscount = Number(pd.discountAmount ?? item.appliedCoupon?.discountAmount ?? 0) || 0;

        let rawProfit = 0;
        if (item.payPartProfit !== undefined && item.displayCurrency === displayCurrency) {
            return {
                ...item,
                ...loc,
                isTest,
                extrasInfo,
                hasCdw: item.hasCdw !== undefined ? item.hasCdw : extrasInfo.hasCdw,
                paymentMode: item.paymentMode || payInfo.paymentMode,
                paidAmount: item.paidAmount !== undefined ? item.paidAmount : payInfo.paidAmount,
                remainingAmount: item.remainingAmount !== undefined ? item.remainingAmount : payInfo.remainingAmount,
                displayTotalRevenue: Number(item.displayTotalRevenue ?? rawTotal),
                payPartProfit: Number(item.payPartProfit)
            };
        }

        if (pd.paymentAmount !== undefined && pd.paymentAmount !== null && !isNaN(Number(pd.paymentAmount))) {
            const pAmt = Number(pd.paymentAmount);
            if (pd.paymentType === 'payFull' || (rawTotal > 0 && Math.abs(pAmt - rawTotal) < 0.05 && rawBase > 0)) {
                rawProfit = Math.max(0, rawCommission - rawDiscount);
            } else {
                rawProfit = pAmt;
            }
        } else if (!isTest && rawCommission > 0) {
            rawProfit = Math.max(0, rawCommission - rawDiscount);
        }

        return {
            ...item,
            ...loc,
            isTest,
            extrasInfo,
            hasCdw: item.hasCdw !== undefined ? item.hasCdw : extrasInfo.hasCdw,
            paymentMode: item.paymentMode || payInfo.paymentMode,
            paidAmount: item.paidAmount !== undefined ? item.paidAmount : payInfo.paidAmount,
            remainingAmount: item.remainingAmount !== undefined ? item.remainingAmount : payInfo.remainingAmount,
            displayTotalRevenue: Number(convertClientPrice(rawTotal, srcCurr, displayCurrency, rates).toFixed(2)),
            payPartProfit: Number(convertClientPrice(rawProfit, srcCurr, displayCurrency, rates).toFixed(2))
        };
    });

    const optionPool = excludeTest ? enriched.filter(r => !r.isTest) : enriched;
    const regionsMap = new Map();
    const locsMap = new Map();
    optionPool.forEach(r => {
        if (!regionsMap.has(r.regionId)) regionsMap.set(r.regionId, { id: r.regionId, label: r.regionLabel, icon: r.regionIcon });
        if (region === 'ALL' || r.regionId === region) {
            if (!locsMap.has(r.locationLabel)) locsMap.set(r.locationLabel, { name: r.locationLabel, regionId: r.regionId });
        }
    });

    const startTs = startDate ? new Date(`${startDate}T00:00:00`).getTime() : null;
    const endTs = endDate ? new Date(`${endDate}T23:59:59.999`).getTime() : null;

    const filtered = enriched.filter(item => {
        if (excludeTest && item.isTest) return false;
        if (status !== 'ALL' && item.status !== status) return false;
        if (region !== 'ALL' && item.regionId !== region) return false;
        if (location !== 'ALL' && item.locationLabel !== location) return false;
        if (startTs || endTs) {
            const ts = new Date(item.createdAt || item.pickupDate).getTime();
            if (!isNaN(ts)) {
                if (startTs && ts < startTs) return false;
                if (endTs && ts > endTs) return false;
            }
        }
        return true;
    });

    let totalRevenue = 0;
    let payPartProfit = 0;
    let successCount = 0;
    let errorCount = 0;
    const timeBuckets = new Map();
    const regionBuckets = new Map();
    const locationBuckets = new Map();

    filtered.forEach(item => {
        totalRevenue += item.displayTotalRevenue;
        payPartProfit += item.payPartProfit;
        if (item.status === 'SUCCESS') successCount += 1;
        else errorCount += 1;

        const d = new Date(item.createdAt || item.pickupDate || Date.now());
        const validD = isNaN(d.getTime()) ? new Date() : d;
        const yr = validD.getFullYear();
        const mo = validD.getMonth();
        let key, label;
        if (period === 'yearly') {
            key = `${yr}`;
            label = `${yr}`;
        } else if (period === 'quarterly') {
            const q = Math.floor(mo / 3) + 1;
            key = `${yr}-Q${q}`;
            label = `${yr} ${q}. Çeyrek (${QUARTER_RANGES[q]})`;
        } else {
            key = `${yr}-${String(mo + 1).padStart(2, '0')}`;
            label = `${TURKISH_MONTHS[mo]} ${yr}`;
        }

        if (!timeBuckets.has(key)) timeBuckets.set(key, { key, label, count: 0, successCount: 0, errorCount: 0, totalRevenue: 0, payPartProfit: 0 });
        const tb = timeBuckets.get(key);
        tb.count += 1;
        if (item.status === 'SUCCESS') tb.successCount += 1;
        else tb.errorCount += 1;
        tb.totalRevenue += item.displayTotalRevenue;
        tb.payPartProfit += item.payPartProfit;

        if (!regionBuckets.has(item.regionId)) regionBuckets.set(item.regionId, { regionId: item.regionId, regionLabel: item.regionLabel, regionIcon: item.regionIcon, count: 0, successCount: 0, errorCount: 0, totalRevenue: 0, payPartProfit: 0 });
        const rb = regionBuckets.get(item.regionId);
        rb.count += 1;
        if (item.status === 'SUCCESS') rb.successCount += 1;
        else rb.errorCount += 1;
        rb.totalRevenue += item.displayTotalRevenue;
        rb.payPartProfit += item.payPartProfit;

        const lk = `${item.locationLabel}__${item.regionId}`;
        if (!locationBuckets.has(lk)) locationBuckets.set(lk, { locationLabel: item.locationLabel, regionId: item.regionId, regionLabel: item.regionLabel, regionIcon: item.regionIcon, count: 0, successCount: 0, errorCount: 0, totalRevenue: 0, payPartProfit: 0 });
        const lb = locationBuckets.get(lk);
        lb.count += 1;
        if (item.status === 'SUCCESS') lb.successCount += 1;
        else lb.errorCount += 1;
        lb.totalRevenue += item.displayTotalRevenue;
        lb.payPartProfit += item.payPartProfit;
    });

    const finalize = (row) => ({
        ...row,
        totalRevenue: Number(row.totalRevenue.toFixed(2)),
        payPartProfit: Number(row.payPartProfit.toFixed(2)),
        profitMargin: row.totalRevenue > 0 ? Number(((row.payPartProfit / row.totalRevenue) * 100).toFixed(1)) : 0,
        profitShare: payPartProfit > 0 ? Number(((row.payPartProfit / payPartProfit) * 100).toFixed(1)) : 0,
        avgProfitPerRes: row.count > 0 ? Number((row.payPartProfit / row.count).toFixed(2)) : 0
    });

    return {
        displayCurrency,
        period,
        excludedTestCount: excludeTest ? enriched.filter(r => r.isTest).length : 0,
        summary: {
            totalReservations: filtered.length,
            successCount,
            errorCount,
            totalRevenue: Number(totalRevenue.toFixed(2)),
            payPartProfit: Number(payPartProfit.toFixed(2)),
            profitMargin: totalRevenue > 0 ? Number(((payPartProfit / totalRevenue) * 100).toFixed(1)) : 0,
            avgRevenuePerRes: filtered.length > 0 ? Number((totalRevenue / filtered.length).toFixed(2)) : 0,
            avgProfitPerRes: filtered.length > 0 ? Number((payPartProfit / filtered.length).toFixed(2)) : 0
        },
        timeSeries: Array.from(timeBuckets.values()).sort((a, b) => a.key.localeCompare(b.key)).map(finalize),
        byRegion: Array.from(regionBuckets.values()).sort((a, b) => b.payPartProfit - a.payPartProfit || b.totalRevenue - a.totalRevenue).map(finalize),
        byLocation: Array.from(locationBuckets.values()).sort((a, b) => b.payPartProfit - a.payPartProfit || b.totalRevenue - a.totalRevenue).map(finalize),
        filters: {
            regions: Array.from(regionsMap.values()),
            locations: Array.from(locsMap.values()).sort((a, b) => a.name.localeCompare(b.name))
        }
    };
};

const AdminAnalytics = ({ reservations, secretKey, getCleanTargetUrl }) => {
    const [period, setPeriod] = useState('monthly'); // 'monthly' | 'quarterly' | 'yearly'
    const [regionFilter, setRegionFilter] = useState('ALL');
    const [locationFilter, setLocationFilter] = useState('ALL');
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [excludeTest, setExcludeTest] = useState(true);
    const [displayCurrency, setDisplayCurrency] = useState('EUR');

    const [analytics, setAnalytics] = useState(null);
    const [loading, setLoading] = useState(false);
    const [hoveredIndex, setHoveredIndex] = useState(null);
    const [activeSubTable, setActiveSubTable] = useState('period'); // 'period' | 'region' | 'location'

    useEffect(() => {
        let isMounted = true;
        const loadAnalytics = async () => {
            setLoading(true);
            try {
                const url = getCleanTargetUrl('/admin/analytics');
                const res = await axios.get(url, {
                    headers: { 'x-admin-key': secretKey },
                    params: {
                        period,
                        region: regionFilter,
                        location: locationFilter,
                        status: statusFilter,
                        startDate,
                        endDate,
                        excludeTest: String(excludeTest),
                        displayCurrency
                    }
                });
                if (isMounted && res.data?.success) {
                    setAnalytics(res.data);
                }
            } catch {
                // Fallback to client-side aggregation if backend analytics endpoint isn't available yet
                if (isMounted) {
                    const fallback = computeClientFallbackAnalytics(reservations, {
                        period,
                        region: regionFilter,
                        location: locationFilter,
                        status: statusFilter,
                        startDate,
                        endDate,
                        excludeTest,
                        displayCurrency
                    }, FALLBACK_RATES);
                    setAnalytics(fallback);
                }
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        loadAnalytics();
        return () => { isMounted = false; };
    }, [period, regionFilter, locationFilter, statusFilter, startDate, endDate, excludeTest, displayCurrency, reservations, secretKey, getCleanTargetUrl]);

    const currentData = useMemo(() => {
        if (analytics) return analytics;
        return computeClientFallbackAnalytics(reservations, {
            period,
            region: regionFilter,
            location: locationFilter,
            status: statusFilter,
            startDate,
            endDate,
            excludeTest,
            displayCurrency
        }, FALLBACK_RATES);
    }, [analytics, reservations, period, regionFilter, locationFilter, statusFilter, startDate, endDate, excludeTest, displayCurrency]);

    const { summary, timeSeries, byRegion, byLocation, filters: filterOpts, excludedTestCount } = currentData;

    const handleResetFilters = () => {
        setRegionFilter('ALL');
        setLocationFilter('ALL');
        setStatusFilter('ALL');
        setStartDate('');
        setEndDate('');
    };

    const handleExportCSV = () => {
        const headers = ['Dönem', 'Rezervasyon Sayısı', 'Başarılı', 'Hatalı', `Toplam Kazanç (${displayCurrency})`, `PayPart Kârımız (${displayCurrency})`, 'Kâr Marjı (%)'];
        const rows = timeSeries.map(r => [
            `"${r.label}"`,
            r.count,
            r.successCount,
            r.errorCount,
            r.totalRevenue.toFixed(2),
            r.payPartProfit.toFixed(2),
            `${r.profitMargin}%`
        ]);
        const locHeaders = ['', '', '', '', '', '', ''];
        const locTitle = ['"--- LOKASYON BAZLI ---"', 'Bölge', 'Rezervasyon', 'Başarılı', `Toplam Kazanç (${displayCurrency})`, `PayPart Kârımız (${displayCurrency})`, 'Kâr Payı (%)'];
        const locRows = byLocation.map(l => [
            `"${l.locationLabel}"`,
            `"${l.regionLabel}"`,
            l.count,
            l.successCount,
            l.totalRevenue.toFixed(2),
            l.payPartProfit.toFixed(2),
            `${l.profitShare}%`
        ]);

        const csvContent = '\uFEFF' + [
            headers.join(','),
            ...rows.map(r => r.join(',')),
            locHeaders.join(','),
            locTitle.join(','),
            ...locRows.map(r => r.join(','))
        ].join('\n');

        const blob = new window.Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = window.URL.createObjectURL(blob);
        link.download = `hwrental-gelir-analizi-${period}-${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
    };

    // SVG Chart Dimensions & Scaling
    const chartHeight = 250;
    const maxChartVal = useMemo(() => {
        if (!timeSeries || timeSeries.length === 0) return 100;
        const maxRev = Math.max(...timeSeries.map(t => Math.max(t.totalRevenue, t.payPartProfit)), 0);
        return maxRev > 0 ? maxRev * 1.18 : 100;
    }, [timeSeries]);

    const periodTitle = period === 'monthly' ? 'Aylık' : period === 'quarterly' ? '3 Aylık (Çeyreklik)' : 'Yıllık';

    return (
        <div className="space-y-6 text-slate-900">
            {/* 1. FİLTRELEME ÇUBUĞU */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                    {/* Dönem Seçici (Aylık / 3 Aylık / Yıllık) */}
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-500 mr-1">Dönem:</span>
                        {[
                            { id: 'monthly', label: '📅 Aylık' },
                            { id: 'quarterly', label: '📊 3 Aylık' },
                            { id: 'yearly', label: '🗓️ Yıllık' }
                        ].map(tab => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setPeriod(tab.id)}
                                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                                    period === tab.id
                                        ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* Para Birimi + Test Filtresi + CSV İndir */}
                    <div className="flex flex-wrap items-center gap-3">
                        <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900 cursor-pointer select-none">
                            <input
                                type="checkbox"
                                checked={excludeTest}
                                onChange={(e) => setExcludeTest(e.target.checked)}
                                className="accent-brand w-3.5 h-3.5 cursor-pointer"
                            />
                            <span>
                                Test kayıtlarını hariç tut
                                {excludedTestCount > 0 && <span className="text-amber-700 font-bold ml-1">({excludedTestCount} gizli)</span>}
                            </span>
                        </label>

                        <select
                            value={displayCurrency}
                            onChange={(e) => setDisplayCurrency(e.target.value)}
                            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer focus:outline-none focus:border-brand"
                        >
                            <option value="EUR">€ EUR (Euro)</option>
                            <option value="TRY">₺ TRY (Türk Lirası)</option>
                            <option value="USD">$ USD (Dolar)</option>
                            <option value="GBP">£ GBP (Sterlin)</option>
                        </select>

                        <button
                            type="button"
                            onClick={handleExportCSV}
                            className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
                        >
                            📥 Rapor İndir (CSV)
                        </button>
                    </div>
                </div>

                {/* Bölge, Lokasyon, Durum ve Tarih Aralığı Filtreleri */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
                    <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                            🌍 Bölge Bazlı Filtre
                        </label>
                        <select
                            value={regionFilter}
                            onChange={(e) => {
                                setRegionFilter(e.target.value);
                                setLocationFilter('ALL');
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 cursor-pointer focus:outline-none focus:border-brand"
                        >
                            <option value="ALL">Tüm Bölgeler</option>
                            {(filterOpts?.regions || []).map(reg => (
                                <option key={reg.id} value={reg.id}>
                                    {reg.icon} {reg.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                            📍 Lokasyon Bazlı Filtre
                        </label>
                        <select
                            value={locationFilter}
                            onChange={(e) => setLocationFilter(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 cursor-pointer focus:outline-none focus:border-brand"
                        >
                            <option value="ALL">Tüm Lokasyonlar</option>
                            {(filterOpts?.locations || []).map(loc => (
                                <option key={loc.name} value={loc.name}>
                                    {loc.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                            ✅ Rezervasyon Durumu
                        </label>
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 cursor-pointer focus:outline-none focus:border-brand"
                        >
                            <option value="ALL">Tümü (Onaylı + Hatalı)</option>
                            <option value="SUCCESS">Sadece Başarılı (Türev Onaylı)</option>
                            <option value="TURVE_ERROR">Sadece Türev Hatalı</option>
                        </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                                Başlangıç
                            </label>
                            <input
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                                Bitiş
                            </label>
                            <input
                                type="date"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800"
                            />
                        </div>
                    </div>

                    <div>
                        <button
                            type="button"
                            onClick={handleResetFilters}
                            className="w-full px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
                        >
                            ↺ Filtreleri Sıfırla
                        </button>
                    </div>
                </div>
            </div>

            {/* 2. ANA FİNANSAL KPI KARTLARI */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* KPI 1: Toplam Kazanç (Ciro) */}
                <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 text-white shadow-md border border-slate-700">
                    <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                        <span>Toplam Kazanç (Brüt Ciro)</span>
                        <span className="px-2 py-0.5 rounded-full bg-white/10 text-[10px]">Hacim</span>
                    </div>
                    <div className="text-2xl sm:text-3xl font-black tracking-tight">
                        {formatMoney(summary.totalRevenue, displayCurrency)}
                    </div>
                    <div className="text-xs text-slate-400 mt-1.5">
                        İşlem başı ort: <strong className="text-slate-200">{formatMoney(summary.avgRevenuePerRes, displayCurrency)}</strong>
                    </div>
                </div>

                {/* KPI 2: PayPart Alınan Miktar (BİZİM KÂRIMIZ) */}
                <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-lg shadow-emerald-600/20 border border-emerald-400/40 relative overflow-hidden">
                    <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-white/15 blur-xl pointer-events-none" />
                    <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-emerald-100 mb-2">
                        <span>PayPart (Bizim Kârımız)</span>
                        <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-black">NET KÂR</span>
                    </div>
                    <div className="text-2xl sm:text-3xl font-black tracking-tight">
                        {formatMoney(summary.payPartProfit, displayCurrency)}
                    </div>
                    <div className="text-xs text-emerald-100 mt-1.5">
                        İşlem başı ort kâr: <strong className="text-white">{formatMoney(summary.avgProfitPerRes, displayCurrency)}</strong>
                    </div>
                </div>

                {/* KPI 3: Kâr Oranı / Marj */}
                <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
                    <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                        <span>PayPart Kâr Marjı</span>
                        <span className="text-brand">%</span>
                    </div>
                    <div className="text-2xl sm:text-3xl font-black text-slate-900">
                        %{summary.profitMargin}
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden mt-2.5">
                        <div
                            className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-500"
                            style={{ width: `${Math.min(100, Math.max(4, summary.profitMargin))}%` }}
                        />
                    </div>
                </div>

                {/* KPI 4: Rezervasyon Adetleri */}
                <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
                    <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                        <span>Filtrelenen İşlemler</span>
                        <span>📋</span>
                    </div>
                    <div className="text-2xl sm:text-3xl font-black text-slate-900">
                        {summary.totalReservations} <span className="text-sm font-semibold text-slate-500">Adet</span>
                    </div>
                    <div className="flex items-center gap-3 text-xs font-bold mt-2">
                        <span className="text-emerald-600">🟢 {summary.successCount} Onaylı</span>
                        <span className="text-red-600">🔴 {summary.errorCount} Hatalı</span>
                    </div>
                </div>
            </div>

            {/* 3. ZAMAN SERİSİ GRAFİĞİ (Aylık / 3 Aylık / Yıllık) */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                    <div>
                        <h3 className="text-base sm:text-lg font-extrabold text-slate-900 m-0">
                            📈 {periodTitle} Toplam Kazanç ve PayPart Kârımız Grafiği
                        </h3>
                        <p className="text-xs text-slate-500 m-0 mt-0.5">
                            Seçili filtrelere göre {periodTitle.toLowerCase()} bazda toplam ciro ve HW Rental net PayPart kâr karşılaştırması
                        </p>
                    </div>
                    <div className="flex items-center gap-4 text-xs font-bold">
                        <span className="inline-flex items-center gap-1.5 text-slate-700">
                            <span className="w-3 h-3 rounded bg-indigo-500 inline-block" /> Toplam Kazanç (Ciro)
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-emerald-700">
                            <span className="w-3 h-3 rounded bg-emerald-500 inline-block" /> PayPart (Bizim Kârımız)
                        </span>
                    </div>
                </div>

                {loading && !analytics ? (
                    <div className="h-[260px] flex items-center justify-center text-sm text-slate-400">Analiz hesaplanıyor...</div>
                ) : timeSeries.length === 0 ? (
                    <div className="h-[220px] flex flex-col items-center justify-center text-sm text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                        <span className="text-2xl mb-1">📭</span>
                        <span>Seçilen filtrelere ait finansal veri bulunamadı.</span>
                    </div>
                ) : (
                    <div className="relative overflow-x-auto pb-2">
                        <div style={{ minWidth: `${Math.max(520, timeSeries.length * 95)}px` }}>
                            <svg viewBox={`0 0 ${Math.max(600, timeSeries.length * 105)} ${chartHeight + 48}`} className="w-full h-[290px] overflow-visible">
                                {/* Horizontal Grid Lines */}
                                {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
                                    const y = chartHeight - ratio * (chartHeight - 25);
                                    const val = maxChartVal * ratio;
                                    return (
                                        <g key={idx}>
                                            <line x1="65" y1={y} x2="100%" y2={y} stroke="#e2e8f0" strokeDasharray="4 4" strokeWidth="1" />
                                            <text x="58" y={y + 4} textAnchor="end" className="text-[10px] fill-slate-400 font-semibold">
                                                {formatMoney(val, displayCurrency)}
                                            </text>
                                        </g>
                                    );
                                })}

                                {/* Grouped Bars */}
                                {timeSeries.map((pt, i) => {
                                    const totalW = Math.max(600, timeSeries.length * 105) - 85;
                                    const slotW = totalW / timeSeries.length;
                                    const centerX = 75 + slotW * i + slotW / 2;
                                    const barW = Math.min(26, Math.max(12, slotW * 0.24));
                                    const revH = Math.max(3, (pt.totalRevenue / maxChartVal) * (chartHeight - 25));
                                    const profH = Math.max(3, (pt.payPartProfit / maxChartVal) * (chartHeight - 25));
                                    const isHovered = hoveredIndex === i;

                                    return (
                                        <g
                                            key={pt.key}
                                            onMouseEnter={() => setHoveredIndex(i)}
                                            onMouseLeave={() => setHoveredIndex(null)}
                                            className="cursor-pointer"
                                        >
                                            {/* Hover highlight backdrop */}
                                            {isHovered && (
                                                <rect
                                                    x={centerX - barW * 1.45}
                                                    y={10}
                                                    width={barW * 2.9}
                                                    height={chartHeight - 5}
                                                    rx="8"
                                                    fill="#f1f5f9"
                                                />
                                            )}

                                            {/* Bar 1: Total Revenue */}
                                            <rect
                                                x={centerX - barW - 2}
                                                y={chartHeight - revH}
                                                width={barW}
                                                height={revH}
                                                rx="5"
                                                fill={isHovered ? '#4338ca' : '#6366f1'}
                                                className="transition-all duration-200"
                                            />

                                            {/* Bar 2: PayPart Profit */}
                                            <rect
                                                x={centerX + 2}
                                                y={chartHeight - profH}
                                                width={barW}
                                                height={profH}
                                                rx="5"
                                                fill={isHovered ? '#047857' : '#10b981'}
                                                className="transition-all duration-200"
                                            />

                                            {/* Value labels above bars when few bars or hovered */}
                                            {(timeSeries.length <= 8 || isHovered) && (
                                                <>
                                                    <text
                                                        x={centerX - barW / 2 - 2}
                                                        y={chartHeight - revH - 6}
                                                        textAnchor="middle"
                                                        className="text-[10px] fill-indigo-700 font-bold"
                                                    >
                                                        {formatMoney(pt.totalRevenue, displayCurrency)}
                                                    </text>
                                                    <text
                                                        x={centerX + barW / 2 + 2}
                                                        y={chartHeight - profH - 6}
                                                        textAnchor="middle"
                                                        className="text-[10px] fill-emerald-700 font-bold"
                                                    >
                                                        {formatMoney(pt.payPartProfit, displayCurrency)}
                                                    </text>
                                                </>
                                            )}

                                            {/* X-Axis Period Label */}
                                            <text
                                                x={centerX}
                                                y={chartHeight + 20}
                                                textAnchor="middle"
                                                className="text-[11px] fill-slate-700 font-bold"
                                            >
                                                {pt.label}
                                            </text>
                                            <text
                                                x={centerX}
                                                y={chartHeight + 35}
                                                textAnchor="middle"
                                                className="text-[10px] fill-slate-400 font-medium"
                                            >
                                                ({pt.count} işlem • %{pt.profitMargin})
                                            </text>
                                        </g>
                                    );
                                })}
                            </svg>
                        </div>
                    </div>
                )}
            </div>

            {/* 4. BÖLGE VE LOKASYON KARŞILAŞTIRMALI GRAFİK PANELLERİ */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Sol: Bölge Bazında Kâr & Ciro Grafiği */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h3 className="text-base font-extrabold text-slate-900 m-0">🌍 Bölge Bazında Kazanç & PayPart Kârı</h3>
                            <p className="text-xs text-slate-500 m-0 mt-0.5">Bölgeye tıklayarak tüm analizi o bölgeye göre daraltabilirsiniz</p>
                        </div>
                        {regionFilter !== 'ALL' && (
                            <button
                                type="button"
                                onClick={() => { setRegionFilter('ALL'); setLocationFilter('ALL'); }}
                                className="text-xs font-bold text-brand hover:underline cursor-pointer"
                            >
                                Tümünü Göster
                            </button>
                        )}
                    </div>

                    {byRegion.length === 0 ? (
                        <div className="py-12 text-center text-xs text-slate-400">Bölge verisi bulunamadı.</div>
                    ) : (
                        <div className="space-y-4">
                            {byRegion.map((reg) => {
                                const maxRegRev = Math.max(...byRegion.map(r => r.totalRevenue), 1);
                                const revPct = Math.max(4, (reg.totalRevenue / maxRegRev) * 100);
                                const profPct = reg.totalRevenue > 0 ? Math.max(2, (reg.payPartProfit / maxRegRev) * 100) : 0;
                                const isActive = regionFilter === reg.regionId;

                                return (
                                    <div
                                        key={reg.regionId}
                                        onClick={() => {
                                            setRegionFilter(isActive ? 'ALL' : reg.regionId);
                                            setLocationFilter('ALL');
                                        }}
                                        className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                                            isActive
                                                ? 'border-brand bg-brand-50/40 ring-2 ring-brand/20'
                                                : 'border-slate-100 bg-slate-50/60 hover:border-slate-300'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between text-xs font-bold mb-2">
                                            <span className="text-slate-900 flex items-center gap-1.5">
                                                <span>{reg.regionIcon}</span>
                                                <span>{reg.regionLabel}</span>
                                                <span className="text-[11px] font-semibold text-slate-500">({reg.count} rez)</span>
                                            </span>
                                            <span className="text-emerald-700">
                                                PayPart Kâr: {formatMoney(reg.payPartProfit, displayCurrency)} <span className="text-slate-400 font-medium">(%{reg.profitShare})</span>
                                            </span>
                                        </div>

                                        {/* Dual Horizontal Progress Bars */}
                                        <div className="space-y-1.5">
                                            <div className="flex items-center gap-2 text-[11px]">
                                                <span className="w-16 text-slate-500 font-medium">Ciro:</span>
                                                <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                                                    <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${revPct}%` }} />
                                                </div>
                                                <span className="w-24 text-right font-bold text-slate-700">{formatMoney(reg.totalRevenue, displayCurrency)}</span>
                                            </div>
                                            <div className="flex items-center gap-2 text-[11px]">
                                                <span className="w-16 text-emerald-700 font-semibold">Kârımız:</span>
                                                <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                                                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${profPct}%` }} />
                                                </div>
                                                <span className="w-24 text-right font-bold text-emerald-700">{formatMoney(reg.payPartProfit, displayCurrency)}</span>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Sağ: Lokasyon Bazında Kâr & Ciro Grafiği */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h3 className="text-base font-extrabold text-slate-900 m-0">📍 Lokasyon Bazında Kazanç & PayPart Kârı</h3>
                            <p className="text-xs text-slate-500 m-0 mt-0.5">En yüksek kâr getiren lokasyonlara göre sıralı performans</p>
                        </div>
                        {locationFilter !== 'ALL' && (
                            <button
                                type="button"
                                onClick={() => setLocationFilter('ALL')}
                                className="text-xs font-bold text-brand hover:underline cursor-pointer"
                            >
                                Tümünü Göster
                            </button>
                        )}
                    </div>

                    {byLocation.length === 0 ? (
                        <div className="py-12 text-center text-xs text-slate-400">Lokasyon verisi bulunamadı.</div>
                    ) : (
                        <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
                            {byLocation.map((loc) => {
                                const maxLocRev = Math.max(...byLocation.map(l => l.totalRevenue), 1);
                                const revPct = Math.max(4, (loc.totalRevenue / maxLocRev) * 100);
                                const profPct = loc.totalRevenue > 0 ? Math.max(2, (loc.payPartProfit / maxLocRev) * 100) : 0;
                                const isActive = locationFilter === loc.locationLabel;

                                return (
                                    <div
                                        key={`${loc.locationLabel}-${loc.regionId}`}
                                        onClick={() => setLocationFilter(isActive ? 'ALL' : loc.locationLabel)}
                                        className={`p-3 rounded-xl border transition-all cursor-pointer ${
                                            isActive
                                                ? 'border-emerald-500 bg-emerald-50/50 ring-2 ring-emerald-500/20'
                                                : 'border-slate-100 bg-slate-50/60 hover:border-slate-300'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                                            <div className="truncate pr-2">
                                                <span className="text-slate-900">{loc.locationLabel}</span>
                                                <span className="text-[10px] text-slate-500 font-medium ml-1.5">({loc.regionLabel} • {loc.count} rez)</span>
                                            </div>
                                            <span className="text-emerald-700 shrink-0">%{loc.profitMargin} Marj</span>
                                        </div>

                                        <div className="grid grid-cols-2 gap-3 text-[11px] items-center">
                                            <div>
                                                <div className="flex justify-between text-slate-600 mb-0.5">
                                                    <span>Toplam:</span>
                                                    <strong>{formatMoney(loc.totalRevenue, displayCurrency)}</strong>
                                                </div>
                                                <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                                                    <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${revPct}%` }} />
                                                </div>
                                            </div>
                                            <div>
                                                <div className="flex justify-between text-emerald-700 mb-0.5">
                                                    <span>PayPart Kâr:</span>
                                                    <strong>{formatMoney(loc.payPartProfit, displayCurrency)}</strong>
                                                </div>
                                                <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                                                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${profPct}%` }} />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* 5. DETAYLI KIRILIM TABLOLARI (DÖNEM / BÖLGE / LOKASYON) */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/70">
                    <div>
                        <h3 className="text-base font-extrabold text-slate-900 m-0">📊 Detaylı Finansal Döküm Tablosu</h3>
                        <p className="text-xs text-slate-500 m-0 mt-0.5">
                            Dönem, Bölge veya Lokasyon sekmeleri arasında geçiş yaparak net PayPart kârınızı inceleyin
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {[
                            { id: 'period', label: `📅 ${periodTitle} Döküm (${timeSeries.length})` },
                            { id: 'region', label: `🌍 Bölge Tablosu (${byRegion.length})` },
                            { id: 'location', label: `📍 Lokasyon Tablosu (${byLocation.length})` }
                        ].map(tab => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveSubTable(tab.id)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer border ${
                                    activeSubTable === tab.id
                                        ? 'bg-brand text-white border-brand'
                                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="overflow-x-auto">
                    {activeSubTable === 'period' && (
                        <table className="w-full text-left border-collapse text-xs sm:text-sm">
                            <thead>
                                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase">
                                    <th className="p-3.5 font-bold">Dönem ({periodTitle})</th>
                                    <th className="p-3.5 font-bold text-center">Rezervasyon</th>
                                    <th className="p-3.5 font-bold text-center">Başarılı / Hatalı</th>
                                    <th className="p-3.5 font-bold text-right">Toplam Kazanç (Ciro)</th>
                                    <th className="p-3.5 font-bold text-right text-emerald-700">PayPart (Bizim Kârımız)</th>
                                    <th className="p-3.5 font-bold text-right">Kâr Oranı</th>
                                    <th className="p-3.5 font-bold text-right">Ort. Kâr / İşlem</th>
                                </tr>
                            </thead>
                            <tbody>
                                {timeSeries.length === 0 ? (
                                    <tr><td colSpan="7" className="p-8 text-center text-slate-400">Kayıt bulunamadı.</td></tr>
                                ) : (
                                    <>
                                        {timeSeries.map(row => (
                                            <tr key={row.key} className="border-b border-slate-100 hover:bg-slate-50/80">
                                                <td className="p-3.5 font-bold text-slate-900">{row.label}</td>
                                                <td className="p-3.5 text-center font-semibold">{row.count}</td>
                                                <td className="p-3.5 text-center text-xs">
                                                    <span className="text-emerald-600 font-bold">{row.successCount}</span> / <span className="text-red-500 font-bold">{row.errorCount}</span>
                                                </td>
                                                <td className="p-3.5 text-right font-bold text-slate-800">{formatMoney(row.totalRevenue, displayCurrency)}</td>
                                                <td className="p-3.5 text-right font-black text-emerald-600">{formatMoney(row.payPartProfit, displayCurrency)}</td>
                                                <td className="p-3.5 text-right font-semibold text-slate-600">%{row.profitMargin}</td>
                                                <td className="p-3.5 text-right font-semibold text-slate-600">{formatMoney(row.avgProfitPerRes, displayCurrency)}</td>
                                            </tr>
                                        ))}
                                        <tr className="bg-slate-900 text-white font-bold">
                                            <td className="p-3.5">GENEL TOPLAM</td>
                                            <td className="p-3.5 text-center">{summary.totalReservations}</td>
                                            <td className="p-3.5 text-center">{summary.successCount} / {summary.errorCount}</td>
                                            <td className="p-3.5 text-right">{formatMoney(summary.totalRevenue, displayCurrency)}</td>
                                            <td className="p-3.5 text-right text-emerald-400 font-black">{formatMoney(summary.payPartProfit, displayCurrency)}</td>
                                            <td className="p-3.5 text-right">%{summary.profitMargin}</td>
                                            <td className="p-3.5 text-right">{formatMoney(summary.avgProfitPerRes, displayCurrency)}</td>
                                        </tr>
                                    </>
                                )}
                            </tbody>
                        </table>
                    )}

                    {activeSubTable === 'region' && (
                        <table className="w-full text-left border-collapse text-xs sm:text-sm">
                            <thead>
                                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase">
                                    <th className="p-3.5 font-bold">Bölge</th>
                                    <th className="p-3.5 font-bold text-center">Rezervasyon</th>
                                    <th className="p-3.5 font-bold text-right">Toplam Kazanç (Ciro)</th>
                                    <th className="p-3.5 font-bold text-right text-emerald-700">PayPart (Bizim Kârımız)</th>
                                    <th className="p-3.5 font-bold text-right">Kâr Payı (%)</th>
                                    <th className="p-3.5 font-bold text-right">Kâr Marjı</th>
                                </tr>
                            </thead>
                            <tbody>
                                {byRegion.length === 0 ? (
                                    <tr><td colSpan="6" className="p-8 text-center text-slate-400">Kayıt bulunamadı.</td></tr>
                                ) : (
                                    <>
                                        {byRegion.map(reg => (
                                            <tr key={reg.regionId} className="border-b border-slate-100 hover:bg-slate-50/80">
                                                <td className="p-3.5 font-bold text-slate-900">{reg.regionIcon} {reg.regionLabel}</td>
                                                <td className="p-3.5 text-center font-semibold">{reg.count}</td>
                                                <td className="p-3.5 text-right font-bold text-slate-800">{formatMoney(reg.totalRevenue, displayCurrency)}</td>
                                                <td className="p-3.5 text-right font-black text-emerald-600">{formatMoney(reg.payPartProfit, displayCurrency)}</td>
                                                <td className="p-3.5 text-right font-bold text-indigo-600">%{reg.profitShare}</td>
                                                <td className="p-3.5 text-right font-semibold text-slate-600">%{reg.profitMargin}</td>
                                            </tr>
                                        ))}
                                        <tr className="bg-slate-900 text-white font-bold">
                                            <td className="p-3.5">GENEL TOPLAM</td>
                                            <td className="p-3.5 text-center">{summary.totalReservations}</td>
                                            <td className="p-3.5 text-right">{formatMoney(summary.totalRevenue, displayCurrency)}</td>
                                            <td className="p-3.5 text-right text-emerald-400 font-black">{formatMoney(summary.payPartProfit, displayCurrency)}</td>
                                            <td className="p-3.5 text-right">%100</td>
                                            <td className="p-3.5 text-right">%{summary.profitMargin}</td>
                                        </tr>
                                    </>
                                )}
                            </tbody>
                        </table>
                    )}

                    {activeSubTable === 'location' && (
                        <table className="w-full text-left border-collapse text-xs sm:text-sm">
                            <thead>
                                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase">
                                    <th className="p-3.5 font-bold">Lokasyon</th>
                                    <th className="p-3.5 font-bold">Bölge</th>
                                    <th className="p-3.5 font-bold text-center">Rezervasyon</th>
                                    <th className="p-3.5 font-bold text-right">Toplam Kazanç (Ciro)</th>
                                    <th className="p-3.5 font-bold text-right text-emerald-700">PayPart (Bizim Kârımız)</th>
                                    <th className="p-3.5 font-bold text-right">Kâr Payı (%)</th>
                                    <th className="p-3.5 font-bold text-right">Ort. Kâr</th>
                                </tr>
                            </thead>
                            <tbody>
                                {byLocation.length === 0 ? (
                                    <tr><td colSpan="7" className="p-8 text-center text-slate-400">Kayıt bulunamadı.</td></tr>
                                ) : (
                                    <>
                                        {byLocation.map(loc => (
                                            <tr key={`${loc.locationLabel}-${loc.regionId}`} className="border-b border-slate-100 hover:bg-slate-50/80">
                                                <td className="p-3.5 font-bold text-slate-900">{loc.locationLabel}</td>
                                                <td className="p-3.5 text-slate-600 text-xs font-semibold">{loc.regionIcon} {loc.regionLabel}</td>
                                                <td className="p-3.5 text-center font-semibold">{loc.count}</td>
                                                <td className="p-3.5 text-right font-bold text-slate-800">{formatMoney(loc.totalRevenue, displayCurrency)}</td>
                                                <td className="p-3.5 text-right font-black text-emerald-600">{formatMoney(loc.payPartProfit, displayCurrency)}</td>
                                                <td className="p-3.5 text-right font-bold text-indigo-600">%{loc.profitShare}</td>
                                                <td className="p-3.5 text-right font-semibold text-slate-600">{formatMoney(loc.avgProfitPerRes, displayCurrency)}</td>
                                            </tr>
                                        ))}
                                        <tr className="bg-slate-900 text-white font-bold">
                                            <td className="p-3.5" colSpan="2">GENEL TOPLAM</td>
                                            <td className="p-3.5 text-center">{summary.totalReservations}</td>
                                            <td className="p-3.5 text-right">{formatMoney(summary.totalRevenue, displayCurrency)}</td>
                                            <td className="p-3.5 text-right text-emerald-400 font-black">{formatMoney(summary.payPartProfit, displayCurrency)}</td>
                                            <td className="p-3.5 text-right">%100</td>
                                            <td className="p-3.5 text-right">{formatMoney(summary.avgProfitPerRes, displayCurrency)}</td>
                                        </tr>
                                    </>
                                )}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AdminAnalytics;
