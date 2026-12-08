const { convertPrice } = require('./currencyService');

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
            'kayseri', 'istanbul', 'izmir', 'ankara', 'bodrum', 'dalaman', 'diyarbakir', 'diyarbakır', 'trabzon', 'adana',
            'bulgaria', 'bulgaristan', 'sofia', 'sofya', 'varna', 'burgas', 'plovdiv',
            'azerbaijan', 'azerbaycan', 'baku', 'bakü',
            'germany', 'almanya', 'frankfurt', 'berlin', 'munich', 'münih', 'dusseldorf', 'hamburg', 'cologne',
            'france', 'fransa', 'paris', 'nice', 'lyon', 'marseille',
            'italy', 'italya', 'rome', 'roma', 'milan', 'milano', 'venice', 'naples', 'napoli', 'palermo',
            'spain', 'ispanya', 'madrid', 'barcelona', 'malaga', 'valencia',
            'greece', 'yunanistan', 'athens', 'atina', 'thessaloniki', 'selanik',
            'uk', 'united kingdom', 'ingiltere', 'london', 'londra', 'manchester',
            'netherlands', 'hollanda', 'amsterdam', 'rotterdam',
            'austria', 'avusturya', 'vienna', 'viyana', 'innsbruck', 'tyrol', 'tirol', 'belgium', 'belçika', 'brussels',
            'switzerland', 'isviçre', 'zurich', 'zürih', 'geneva',
            'portugal', 'portekiz', 'lisbon', 'porto',
            'poland', 'polonya', 'warsaw', 'krakow',
            'romania', 'romanya', 'bucharest', 'bükreş',
            'georgia', 'gürcistan', 'tbilisi', 'batumi', 'kutaisi',
            'cyprus', 'kıbrıs', 'larnaca', 'paphos', 'ercan', 'girne',
            'serbia', 'sırbistan', 'belgrade', 'belgrad', 'croatia', 'hırvatistan', 'zagreb', 'dubrovnik',
            'albania', 'arnavutluk', 'tirana', 'montenegro', 'karadağ', 'podgorica', 'tivat',
            'bosnia', 'sarajevo', 'moldova', 'hungary', 'budapest', 'czech', 'prague', 'slovakia', 'slovenia'
        ]
    },
    {
        id: 'mideast_africa',
        keywords: [
            'dubai', 'uae', 'united arab emirates', 'birleşik arap emirlikleri', 'abu dhabi', 'sharjah',
            'morocco', 'fas', 'agadir', 'marrakesh', 'marrakech', 'casablanca', 'rabat', 'tangier',
            'jordan', 'ürdün', 'amman', 'oman', 'umman', 'muscat', 'salalah',
            'kenya', 'nairobi', 'mombasa', 'zambia', 'zambiya', 'lusaka', 'livingstone', 'ndola', 'solwezi',
            'mauritius', 'tanzania', 'tanzanya', 'zanzibar', 'dar es salaam',
            'egypt', 'mısır', 'cairo', 'kahire', 'hurghada', 'sharm',
            'qatar', 'katar', 'doha', 'saudi', 'suudi', 'riyadh', 'jeddah', 'cidde', 'medina', 'medine', 'bahrain', 'kuwait', 'kuveyt',
            'tunisia', 'tunus', 'south africa', 'güney afrika', 'cape town', 'johannesburg', 'lebanon', 'beirut'
        ]
    },
    {
        id: 'americas',
        keywords: [
            'usa', 'united states', 'amerika', 'abd', 'miami', 'orlando', 'new york', 'los angeles', 'chicago', 'las vegas', 'san francisco', 'texas', 'florida',
            'mexico', 'meksika', 'cancun', 'cancún', 'mexico city', 'tulum',
            'bahamas', 'nassau', 'freeport', 'barbados', 'bridgetown', 'trinidad', 'tobago',
            'sint maarten', 'sint martin', 'st. maarten', 'st maarten',
            'dominican', 'punta cana', 'santo domingo', 'cuba', 'jamaica', 'aruba', 'curacao', 'willemstad',
            'canada', 'kanada', 'toronto', 'vancouver', 'montreal',
            'brazil', 'brezilya', 'sao paulo', 'rio', 'argentina', 'buenos aires', 'colombia', 'bogota', 'chile', 'peru'
        ]
    },
    {
        id: 'asia_oceania',
        keywords: [
            'australia', 'avustralya', 'sydney', 'melbourne', 'brisbane', 'perth', 'hobart', 'launceston',
            'new zealand', 'yeni zelanda', 'auckland', 'wellington', 'queenstown',
            'malaysia', 'malezya', 'kuala lumpur', 'penang', 'langkawi',
            'sri lanka', 'colombo', 'fiji', 'nadi',
            'thailand', 'tayland', 'bangkok', 'phuket', 'chiang mai',
            'japan', 'japonya', 'tokyo', 'osaka', 'okinawa',
            'korea', 'kore', 'seoul', 'seul', 'busan',
            'china', 'çin', 'beijing', 'shanghai',
            'singapore', 'singapur', 'indonesia', 'endonezya', 'bali', 'jakarta', 'vietnam', 'india', 'hindistan', 'maldives', 'maldivler'
        ]
    }
];

const TURKISH_MONTHS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const QUARTER_MONTH_RANGES = {
    1: 'Oca-Mar',
    2: 'Nis-Haz',
    3: 'Tem-Eyl',
    4: 'Eki-Ara'
};

// Whole-word match ("uk" must not match "Phuket", "georgia" is still fine as a word)
const LETTER = 'a-z0-9çğıöşüâîû';
const keywordRegexCache = new Map();
const keywordMatches = (haystack, kw) => {
    let re = keywordRegexCache.get(kw);
    if (!re) {
        const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        re = new RegExp(`(^|[^${LETTER}])${escaped}($|[^${LETTER}])`, 'i');
        keywordRegexCache.set(kw, re);
    }
    return re.test(haystack);
};

/**
 * Normalizes a reservation's pickup location label and infers its geographical region.
 */
const resolveLocationAndRegion = (record) => {
    const pdPickup = record?.pendingData?.pickupLocation;
    const rawCity = (pdPickup?.city || '').trim();
    const rawAddress = (pdPickup?.address || '').trim();
    const rawStoredLoc = (record?.pickupLocationName || '').trim();

    let locationLabel = 'Belirtilmedi';
    if (rawCity && rawCity !== 'Belirtilmedi') {
        locationLabel = rawCity;
    } else if (rawStoredLoc && rawStoredLoc !== 'Belirtilmedi') {
        locationLabel = rawStoredLoc;
    } else if (rawAddress && rawAddress !== 'Belirtilmedi') {
        locationLabel = rawAddress;
    }

    const searchHaystack = `${rawCity} ${rawAddress} ${rawStoredLoc} ${record?.dropoffLocationName || ''}`.replace(/İ/g, 'i').toLowerCase().normalize('NFC');

    let regionId = 'other';
    for (const group of REGION_KEYWORDS) {
        if (group.keywords.some(kw => keywordMatches(searchHaystack, kw))) {
            regionId = group.id;
            break;
        }
    }

    const regionInfo = REGION_META[regionId] || REGION_META.other;
    return {
        locationLabel,
        regionId: regionInfo.id,
        regionLabel: regionInfo.label,
        regionIcon: regionInfo.icon
    };
};

const extractExtrasInfo = (record) => {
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

/**
 * Calculates total revenue & HW Rental PayPart profit in target currency.
 * PayPart collected amount is treated as HW Rental's direct profit ("bizim karımız").
 */
const extractFinancialMetrics = (record, targetCurrency = 'EUR', rates = null) => {
    const pd = record?.pendingData || {};
    const isTest = String(record?.orderId || '').startsWith('TEST_') || Boolean(pd.testPayload);
    const rawCurrency = (record?.currency || pd.currency || 'EUR').toUpperCase();
    const normalizedSrcCurrency = rawCurrency === 'EURO' ? 'EUR' : rawCurrency;

    const rawTotalPrice = Number(record?.totalPrice ?? pd.totalPrice ?? 0) || 0;
    const rawBasePrice = Number(pd.calculatedBasePrice ?? pd.basePrice ?? 0) || 0;
    const rawDiscount = Number(pd.discountAmount ?? record?.appliedCoupon?.discountAmount ?? 0) || 0;
    const rawCommission = Number(pd.commission ?? (rawBasePrice > 0 ? rawBasePrice * 0.10 : 0)) || 0;

    // Determine exact PayPart / profit amount in source currency
    let rawPayPartProfit = 0;
    let paymentMode = pd.paymentType || 'unknown';

    const hasExplicitPaymentAmt = pd.paymentAmount !== undefined && pd.paymentAmount !== null && !isNaN(Number(pd.paymentAmount));
    const rawPaymentAmt = hasExplicitPaymentAmt ? Number(pd.paymentAmount) : 0;

    if (record?.payPartProfit !== undefined && record?.payPartProfit !== null) {
        rawPayPartProfit = Number(record.payPartProfit) || 0;
        if (paymentMode === 'unknown') {
            paymentMode = (rawTotalPrice > 0 && Math.abs(rawPayPartProfit - rawTotalPrice) < 0.05) ? 'payFull' : 'payPart';
        }
    } else if (hasExplicitPaymentAmt) {
        // When PayPart is selected (paymentAmount < totalPrice - 0.05), paymentAmount IS the PayPart collected!
        if (pd.paymentType === 'payFull' || (rawTotalPrice > 0 && Math.abs(rawPaymentAmt - rawTotalPrice) < 0.05 && rawBasePrice > 0)) {
            paymentMode = 'payFull';
            // Calculate HW Rental's share (10% commission + CDW + SCDW + Extended Free Cancellation - discount)
            let days = 1;
            if (record?.pickupDate && record?.dropoffDate) {
                const diffH = (new Date(record.dropoffDate) - new Date(record.pickupDate)) / (1000 * 60 * 60);
                if (!isNaN(diffH) && diffH > 0) {
                    const whole = Math.floor(diffH / 24);
                    days = Math.max(whole + (diffH % 24 > 2 ? 1 : 0), 1);
                }
            }
            let profitExtras = 0;
            const selected = pd.extras?.selected || {};
            const cfg = Array.isArray(pd.extras?.config) ? pd.extras.config : [];
            for (const key of ['cdw', 'scdw', 'extendedCancellation']) {
                if (selected[key]) {
                    const itemCfg = cfg.find(c => c.key === key);
                    const perDay = itemCfg ? Number(itemCfg.pricePerDay || 0) : (key === 'cdw' ? 6 : (key === 'extendedCancellation' ? 5 : 0));
                    profitExtras += perDay * days;
                }
            }
            rawPayPartProfit = Math.max(0, rawCommission + profitExtras - rawDiscount);
        } else {
            paymentMode = 'payPart';
            rawPayPartProfit = rawPaymentAmt;
        }
    } else if (!isTest && rawCommission > 0) {
        paymentMode = 'payPart';
        rawPayPartProfit = Math.max(0, rawCommission - rawDiscount);
    } else {
        paymentMode = (pd.paymentType === 'payFull') ? 'payFull' : 'payPart';
    }

    const rawPaidAmount = paymentMode === 'payFull' ? rawTotalPrice : (hasExplicitPaymentAmt ? rawPaymentAmt : (rawPayPartProfit || rawCommission));
    const rawRemainingAmount = paymentMode === 'payFull' ? 0 : Math.max(0, rawTotalPrice - rawPaidAmount);

    const convTotal = rates ? convertPrice(rawTotalPrice, normalizedSrcCurrency, targetCurrency, rates) : rawTotalPrice;
    const convProfit = rates ? convertPrice(rawPayPartProfit, normalizedSrcCurrency, targetCurrency, rates) : rawPayPartProfit;
    const convPaid = rates ? convertPrice(rawPaidAmount, normalizedSrcCurrency, targetCurrency, rates) : rawPaidAmount;
    const convRemaining = rates ? convertPrice(rawRemainingAmount, normalizedSrcCurrency, targetCurrency, rates) : rawRemainingAmount;

    return {
        totalRevenue: Number(convTotal.toFixed(2)),
        payPartProfit: Number(convProfit.toFixed(2)),
        rawTotalPrice: Number(rawTotalPrice.toFixed(2)),
        rawPayPartProfit: Number(rawPayPartProfit.toFixed(2)),
        paidAmount: Number(convPaid.toFixed(2)),
        remainingAmount: Number(convRemaining.toFixed(2)),
        rawPaidAmount: Number(rawPaidAmount.toFixed(2)),
        rawRemainingAmount: Number(rawRemainingAmount.toFixed(2)),
        sourceCurrency: normalizedSrcCurrency,
        paymentMode,
        isTest
    };
};

/**
 * Formats a date into a sortable bucket key & display label based on period granularity.
 */
const getPeriodBucket = (dateInput, period = 'monthly') => {
    const d = new Date(dateInput || Date.now());
    const validDate = isNaN(d.getTime()) ? new Date() : d;
    const year = validDate.getFullYear();
    const monthIdx = validDate.getMonth(); // 0..11

    if (period === 'yearly') {
        return {
            key: `${year}`,
            label: `${year}`
        };
    }

    if (period === 'quarterly') {
        const q = Math.floor(monthIdx / 3) + 1;
        return {
            key: `${year}-Q${q}`,
            label: `${year} ${q}. Çeyrek (${QUARTER_MONTH_RANGES[q]})`
        };
    }

    // Default: monthly
    const mm = String(monthIdx + 1).padStart(2, '0');
    return {
        key: `${year}-${mm}`,
        label: `${TURKISH_MONTHS[monthIdx]} ${year}`
    };
};

const enrichReservationRecord = (record, targetCurrency = 'EUR', rates = null) => {
    const loc = resolveLocationAndRegion(record);
    const fin = extractFinancialMetrics(record, targetCurrency, rates);
    const extrasInfo = extractExtrasInfo(record);
    return {
        ...record,
        locationLabel: loc.locationLabel,
        regionId: loc.regionId,
        regionLabel: loc.regionLabel,
        regionIcon: loc.regionIcon,
        displayTotalRevenue: fin.totalRevenue,
        payPartProfit: fin.payPartProfit,
        paymentMode: fin.paymentMode,
        paidAmount: fin.paidAmount,
        remainingAmount: fin.remainingAmount,
        rawPaidAmount: fin.rawPaidAmount,
        rawRemainingAmount: fin.rawRemainingAmount,
        extrasInfo,
        hasCdw: extrasInfo.hasCdw,
        isTest: fin.isTest,
        displayCurrency: targetCurrency
    };
};

/**
 * Computes comprehensive analytics grouped by time period, region, and location.
 */
const computeAdminAnalytics = (reservations = [], options = {}, rates = null) => {
    const {
        period = 'monthly',       // 'monthly' | 'quarterly' | 'yearly'
        region = 'ALL',
        location = 'ALL',
        status = 'ALL',
        startDate = '',
        endDate = '',
        excludeTest = true,
        displayCurrency = 'EUR'
    } = options;

    const allEnriched = reservations.map(r => enrichReservationRecord(r, displayCurrency, rates));

    // Build available filter options across non-test (or all) items
    const optionPool = excludeTest ? allEnriched.filter(r => !r.isTest) : allEnriched;
    const regionMap = new Map();
    const locationMap = new Map();
    optionPool.forEach(r => {
        if (!regionMap.has(r.regionId)) {
            regionMap.set(r.regionId, { id: r.regionId, label: r.regionLabel, icon: r.regionIcon });
        }
        if (region === 'ALL' || r.regionId === region) {
            if (!locationMap.has(r.locationLabel)) {
                locationMap.set(r.locationLabel, { name: r.locationLabel, regionId: r.regionId });
            }
        }
    });

    const excludedTestCount = excludeTest ? allEnriched.filter(r => r.isTest).length : 0;

    // Apply all filters
    const startTs = startDate ? new Date(`${startDate}T00:00:00`).getTime() : null;
    const endTs = endDate ? new Date(`${endDate}T23:59:59.999`).getTime() : null;

    const filtered = allEnriched.filter(item => {
        if (excludeTest && item.isTest) return false;
        if (status !== 'ALL' && item.status !== status) return false;
        if (region !== 'ALL' && item.regionId !== region) return false;
        if (location !== 'ALL' && item.locationLabel !== location) return false;

        if (startTs || endTs) {
            const itemTs = new Date(item.createdAt || item.pickupDate).getTime();
            if (!isNaN(itemTs)) {
                if (startTs && itemTs < startTs) return false;
                if (endTs && itemTs > endTs) return false;
            }
        }
        return true;
    });

    // Summary KPIs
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

        // 1. Time Series bucket (uses createdAt when transaction happened, fallback to pickupDate)
        const refDate = item.createdAt || item.pickupDate;
        const tBucket = getPeriodBucket(refDate, period);
        if (!timeBuckets.has(tBucket.key)) {
            timeBuckets.set(tBucket.key, {
                key: tBucket.key,
                label: tBucket.label,
                count: 0,
                successCount: 0,
                errorCount: 0,
                totalRevenue: 0,
                payPartProfit: 0
            });
        }
        const tb = timeBuckets.get(tBucket.key);
        tb.count += 1;
        if (item.status === 'SUCCESS') tb.successCount += 1;
        else tb.errorCount += 1;
        tb.totalRevenue += item.displayTotalRevenue;
        tb.payPartProfit += item.payPartProfit;

        // 2. Region bucket
        if (!regionBuckets.has(item.regionId)) {
            regionBuckets.set(item.regionId, {
                regionId: item.regionId,
                regionLabel: item.regionLabel,
                regionIcon: item.regionIcon,
                count: 0,
                successCount: 0,
                errorCount: 0,
                totalRevenue: 0,
                payPartProfit: 0
            });
        }
        const rb = regionBuckets.get(item.regionId);
        rb.count += 1;
        if (item.status === 'SUCCESS') rb.successCount += 1;
        else rb.errorCount += 1;
        rb.totalRevenue += item.displayTotalRevenue;
        rb.payPartProfit += item.payPartProfit;

        // 3. Location bucket
        const locKey = `${item.locationLabel}__${item.regionId}`;
        if (!locationBuckets.has(locKey)) {
            locationBuckets.set(locKey, {
                locationLabel: item.locationLabel,
                regionId: item.regionId,
                regionLabel: item.regionLabel,
                regionIcon: item.regionIcon,
                count: 0,
                successCount: 0,
                errorCount: 0,
                totalRevenue: 0,
                payPartProfit: 0
            });
        }
        const lb = locationBuckets.get(locKey);
        lb.count += 1;
        if (item.status === 'SUCCESS') lb.successCount += 1;
        else lb.errorCount += 1;
        lb.totalRevenue += item.displayTotalRevenue;
        lb.payPartProfit += item.payPartProfit;
    });

    const finalizeRow = (row, grandProfit) => ({
        ...row,
        totalRevenue: Number(row.totalRevenue.toFixed(2)),
        payPartProfit: Number(row.payPartProfit.toFixed(2)),
        profitMargin: row.totalRevenue > 0 ? Number(((row.payPartProfit / row.totalRevenue) * 100).toFixed(1)) : 0,
        profitShare: grandProfit > 0 ? Number(((row.payPartProfit / grandProfit) * 100).toFixed(1)) : 0,
        avgProfitPerRes: row.count > 0 ? Number((row.payPartProfit / row.count).toFixed(2)) : 0
    });

    const timeSeries = Array.from(timeBuckets.values())
        .sort((a, b) => a.key.localeCompare(b.key))
        .map(row => finalizeRow(row, payPartProfit));

    const byRegion = Array.from(regionBuckets.values())
        .sort((a, b) => b.payPartProfit - a.payPartProfit || b.totalRevenue - a.totalRevenue)
        .map(row => finalizeRow(row, payPartProfit));

    const byLocation = Array.from(locationBuckets.values())
        .sort((a, b) => b.payPartProfit - a.payPartProfit || b.totalRevenue - a.totalRevenue)
        .map(row => finalizeRow(row, payPartProfit));

    const totalCount = filtered.length;

    return {
        displayCurrency,
        period,
        excludedTestCount,
        summary: {
            totalReservations: totalCount,
            successCount,
            errorCount,
            totalRevenue: Number(totalRevenue.toFixed(2)),
            payPartProfit: Number(payPartProfit.toFixed(2)),
            profitMargin: totalRevenue > 0 ? Number(((payPartProfit / totalRevenue) * 100).toFixed(1)) : 0,
            avgRevenuePerRes: totalCount > 0 ? Number((totalRevenue / totalCount).toFixed(2)) : 0,
            avgProfitPerRes: totalCount > 0 ? Number((payPartProfit / totalCount).toFixed(2)) : 0
        },
        timeSeries,
        byRegion,
        byLocation,
        filters: {
            regions: Array.from(regionMap.values()),
            locations: Array.from(locationMap.values()).sort((a, b) => a.name.localeCompare(b.name))
        }
    };
};

module.exports = {
    REGION_META,
    resolveLocationAndRegion,
    extractExtrasInfo,
    extractFinancialMetrics,
    enrichReservationRecord,
    computeAdminAnalytics
};

