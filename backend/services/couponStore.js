const fs = require('fs');
const path = require('path');
const { connectDB, isDBConnected } = require('../config/db');
const Coupon = require('../models/Coupon');

const STORE_FILE = path.join(__dirname, '../data/coupons.json');
const couponsMap = new Map();

// Data klasörünü kontrol et
const dataDir = path.join(__dirname, '../data');
if (!fs.existsSync(dataDir)) {
    try { fs.mkdirSync(dataDir, { recursive: true }); } catch { /* read-only filesystem (serverless) */ }
}

// Diskten kayıtları yükle
const loadStore = () => {
    try {
        if (fs.existsSync(STORE_FILE)) {
            const content = fs.readFileSync(STORE_FILE, 'utf8');
            const data = JSON.parse(content);
            if (Array.isArray(data)) {
                couponsMap.clear();
                data.forEach(item => {
                    if (item.code) couponsMap.set(item.code.toUpperCase(), item);
                });
            }
            console.log(`✅ Kupon Deposu yerelden yüklendi (${couponsMap.size} kupon)`);
        }
    } catch (e) {
        console.error('❌ Kupon Deposu okuma hatası:', e.message);
    }
};

// Diske kaydet (Yedek)
const saveStore = () => {
    try {
        const list = Array.from(couponsMap.values()).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        fs.writeFileSync(STORE_FILE, JSON.stringify(list, null, 2), 'utf8');
    } catch (e) {
        console.error('❌ Kupon Deposu yazma hatası:', e.message);
    }
};

// MongoDB ile senkronize et (MongoDB otoritedir; silinen kuponları asla yerelden geri yüklemez)
const syncFromMongoDB = async () => {
    try {
        await connectDB();
        if (isDBConnected()) {
            const dbCoupons = await Coupon.find({}).sort({ createdAt: -1 }).lean();
            couponsMap.clear();
            if (Array.isArray(dbCoupons)) {
                dbCoupons.forEach(item => {
                    if (item.code) {
                        couponsMap.set(item.code.toUpperCase(), {
                            ...item,
                            createdAt: item.createdAt ? new Date(item.createdAt).toISOString() : new Date().toISOString()
                        });
                    }
                });
                saveStore();
                console.log(`🍃 MongoDB'den ${dbCoupons.length} kupon hafızaya senkronize edildi`);
            }
        }
    } catch (err) {
        console.warn('⚠️ Kupon MongoDB senkronizasyon uyarısı:', err.message);
    }
};

// Başlangıçta yereli yükle ve MongoDB senkronizasyonunu başlat
loadStore();
syncFromMongoDB().catch(() => {});

/**
 * Tüm kuponları listele (MongoDB öncelikli)
 */
const getAllCoupons = async () => {
    try {
        await connectDB();
        if (isDBConnected()) {
            const dbList = await Coupon.find({}).sort({ createdAt: -1 }).lean();
            couponsMap.clear();
            if (Array.isArray(dbList)) {
                dbList.forEach(item => {
                    if (item.code) couponsMap.set(item.code.toUpperCase(), item);
                });
                saveStore();
                return dbList;
            }
        }
    } catch (e) {
        console.warn('⚠️ MongoDB getAllCoupons uyarısı:', e.message);
    }
    return Array.from(couponsMap.values()).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
};

/**
 * Koda göre kupon getir
 */
const getCouponByCode = async (code) => {
    if (!code) return null;
    const rawCode = code.trim().toUpperCase();
    try {
        await connectDB();
        if (isDBConnected()) {
            const doc = await Coupon.findOne({ code: rawCode }).lean();
            if (doc) {
                couponsMap.set(rawCode, doc);
                return doc;
            }
        }
    } catch (e) {
        console.warn('⚠️ MongoDB getCouponByCode uyarısı:', e.message);
    }
    return couponsMap.get(rawCode) || null;
};

/**
 * Yeni kupon oluştur (Senkron çekirdek)
 */
const buildAndStoreCoupon = (data) => {
    const rawCode = (data.code || '').trim().toUpperCase();
    if (!rawCode) {
        throw new Error('Kupon kodu zorunludur');
    }

    if (couponsMap.has(rawCode)) {
        throw new Error(`'${rawCode}' kodlu bir kupon zaten mevcut!`);
    }

    const discountType = data.discountType === 'fixed' ? 'fixed' : 'percentage';
    const discountValue = Number(data.discountValue);
    if (isNaN(discountValue) || discountValue <= 0) {
        throw new Error('Geçerli bir indirim miktarı girilmelidir');
    }

    if (discountType === 'percentage' && discountValue > 100) {
        throw new Error('Yüzdelik indirim %100 den fazla olamaz');
    }

    const maxUsage = data.maxUsage !== undefined && data.maxUsage !== null && data.maxUsage !== ''
        ? Math.max(1, parseInt(data.maxUsage, 10))
        : 1; // Varsayılan 1 (Tek Seferlik)

    const coupon = {
        code: rawCode,
        discountType,
        discountValue,
        maxUsage,
        usedCount: 0,
        minAmount: Number(data.minAmount) || 0,
        expiresAt: data.expiresAt ? new Date(data.expiresAt).toISOString() : null,
        isActive: data.isActive !== false,
        createdAt: new Date().toISOString(),
        usageHistory: []
    };

    couponsMap.set(rawCode, coupon);
    saveStore();
    return coupon;
};

const createCoupon = (data) => {
    const coupon = buildAndStoreCoupon(data);
    (async () => {
        try {
            await connectDB();
            if (isDBConnected()) {
                await Coupon.findOneAndUpdate(
                    { code: coupon.code },
                    coupon,
                    { upsert: true, returnDocument: 'after' }
                );
                console.log(`🍃 Kupon MongoDB'ye kaydedildi: ${coupon.code}`);
            }
        } catch (dbErr) {
            console.error(`❌ Kupon MongoDB kaydetme hatası (${coupon.code}):`, dbErr.message);
        }
    })();
    return coupon;
};

const createCouponAsync = async (data) => {
    const rawCode = (data.code || '').trim().toUpperCase();
    if (!rawCode) throw new Error('Kupon kodu zorunludur');

    await connectDB();
    if (isDBConnected()) {
        const existingDb = await Coupon.findOne({ code: rawCode }).lean();
        if (existingDb) {
            couponsMap.set(rawCode, existingDb);
            throw new Error(`'${rawCode}' kodlu bir kupon zaten mevcut!`);
        }
        // Yerelde başka eski kopya varsa temizle ki çakışmasın
        if (couponsMap.has(rawCode)) {
            couponsMap.delete(rawCode);
        }
    }

    const coupon = buildAndStoreCoupon(data);
    if (isDBConnected()) {
        await Coupon.findOneAndUpdate(
            { code: coupon.code },
            coupon,
            { upsert: true, returnDocument: 'after' }
        );
        console.log(`🍃 Kupon MongoDB'ye kalıcı kaydedildi: ${coupon.code}`);
    }
    return coupon;
};

/**
 * Kupon güncelle (Senkron + Asenkron)
 */
const applyUpdateToMap = (rawCode, existing, updates) => {
    const updated = {
        ...existing,
        ...updates,
        code: rawCode,
        updatedAt: new Date().toISOString()
    };

    if (updates.discountValue !== undefined) {
        updated.discountValue = Number(updates.discountValue);
    }
    if (updates.maxUsage !== undefined) {
        updated.maxUsage = Math.max(1, parseInt(updates.maxUsage, 10));
    }
    if (updates.minAmount !== undefined) {
        updated.minAmount = Number(updates.minAmount) || 0;
    }

    couponsMap.set(rawCode, updated);
    saveStore();
    return updated;
};

const updateCoupon = (code, updates) => {
    const rawCode = (code || '').trim().toUpperCase();
    const existing = couponsMap.get(rawCode);
    if (!existing) {
        throw new Error('Kupon bulunamadı');
    }

    const updated = applyUpdateToMap(rawCode, existing, updates);

    (async () => {
        try {
            await connectDB();
            if (isDBConnected()) {
                await Coupon.findOneAndUpdate({ code: rawCode }, updated);
                console.log(`🍃 Kupon MongoDB'de güncellendi: ${rawCode}`);
            }
        } catch (dbErr) {
            console.error(`❌ Kupon MongoDB güncelleme hatası (${rawCode}):`, dbErr.message);
        }
    })();

    return updated;
};

const updateCouponAsync = async (code, updates) => {
    const rawCode = (code || '').trim().toUpperCase();
    await connectDB();

    let existing = couponsMap.get(rawCode);
    if (!existing && isDBConnected()) {
        existing = await Coupon.findOne({ code: rawCode }).lean();
    }
    if (!existing) {
        throw new Error('Kupon bulunamadı');
    }

    const updated = applyUpdateToMap(rawCode, existing, updates);
    if (isDBConnected()) {
        await Coupon.findOneAndUpdate({ code: rawCode }, updated, { upsert: true, returnDocument: 'after' });
        console.log(`🍃 Kupon MongoDB'de kalıcı güncellendi: ${rawCode}`);
    }
    return updated;
};

/**
 * Kupon sil (Senkron + Asenkron)
 */
const deleteCoupon = (code) => {
    const rawCode = (code || '').trim().toUpperCase();
    const result = couponsMap.delete(rawCode);
    if (result) {
        saveStore();
        (async () => {
            try {
                await connectDB();
                if (isDBConnected()) {
                    await Coupon.findOneAndDelete({ code: rawCode });
                    console.log(`🍃 Kupon MongoDB'den silindi: ${rawCode}`);
                }
            } catch (dbErr) {
                console.error(`❌ Kupon MongoDB silme hatası (${rawCode}):`, dbErr.message);
            }
        })();
    }
    return result;
};

const deleteCouponAsync = async (code) => {
    const rawCode = (code || '').trim().toUpperCase();
    if (!rawCode) return false;

    const memoryDeleted = couponsMap.delete(rawCode);
    saveStore();

    let dbDeleted = false;
    try {
        await connectDB();
        if (isDBConnected()) {
            const deletedDoc = await Coupon.findOneAndDelete({ code: rawCode });
            dbDeleted = Boolean(deletedDoc);
            console.log(`🍃 Kupon MongoDB'den kalıcı silindi (${rawCode}): dbDeleted=${dbDeleted}`);
        }
    } catch (dbErr) {
        console.error(`❌ Kupon MongoDB silme hatası (${rawCode}):`, dbErr.message);
        throw dbErr;
    }

    return memoryDeleted || dbDeleted;
};

/**
 * Kupon geçerlilik kontrolü ve indirim tutarı hesaplama
 */
const validateCoupon = (code, totalAmount, currency = 'EUR') => {
    if (!code || typeof code !== 'string') {
        return { isValid: false, code: 'INVALID_INPUT', reason: 'Lütfen geçerli bir kupon kodu giriniz.' };
    }
    const rawCode = code.trim().toUpperCase();

    const coupon = couponsMap.get(rawCode);
    if (!coupon) {
        return { isValid: false, code: 'NOT_FOUND', reason: 'Geçersiz kupon kodu.' };
    }

    if (coupon.usedCount >= coupon.maxUsage) {
        return { isValid: false, code: 'USAGE_LIMIT_EXCEEDED', reason: 'Bu kuponun kullanım limiti dolmuştur (Tükendi).' };
    }

    if (!coupon.isActive) {
        return { isValid: false, code: 'INACTIVE', reason: 'Bu kupon kodu şu anda aktif değil.' };
    }

    if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
        return { isValid: false, code: 'EXPIRED', reason: 'Bu kuponun son kullanma tarihi geçmiştir.' };
    }

    const amount = Number(totalAmount) || 0;
    if (coupon.minAmount > 0 && amount < coupon.minAmount) {
        return { 
            isValid: false, 
            code: 'MIN_AMOUNT_NOT_MET',
            minAmount: coupon.minAmount,
            reason: `Bu kupon en az ${coupon.minAmount} ${currency} tutarındaki rezervasyonlarda geçerlidir.` 
        };
    }

    // İndirim tutarı hesaplama
    let discountAmount = 0;
    if (coupon.discountType === 'percentage') {
        discountAmount = Number(((amount * coupon.discountValue) / 100).toFixed(2));
    } else {
        discountAmount = Number(Number(coupon.discountValue).toFixed(2));
    }

    // İndirim toplam tutardan fazla olamaz
    discountAmount = Math.min(discountAmount, amount);
    const finalAmount = Number(Math.max(0, amount - discountAmount).toFixed(2));

    return {
        isValid: true,
        coupon: {
            code: coupon.code,
            discountType: coupon.discountType,
            discountValue: coupon.discountValue,
            maxUsage: coupon.maxUsage,
            usedCount: coupon.usedCount
        },
        discountAmount,
        finalAmount,
        currency
    };
};

/**
 * Ödeme başarılı olduğunda kupon kullanımını işle
 */
const applyCouponUsage = (code, usageDetails = {}) => {
    const rawCode = (code || '').trim().toUpperCase();
    const coupon = couponsMap.get(rawCode);
    if (!coupon) return null;

    coupon.usedCount = (coupon.usedCount || 0) + 1;
    
    // Tek seferlik veya limit dolduysa pasife al
    if (coupon.usedCount >= coupon.maxUsage) {
        coupon.isActive = false;
    }

    if (!coupon.usageHistory) {
        coupon.usageHistory = [];
    }

    const usageItem = {
        orderId: usageDetails.orderId || null,
        usedAt: new Date().toISOString(),
        customerName: usageDetails.customerName || null,
        customerEmail: usageDetails.customerEmail || null,
        discountAmount: usageDetails.discountAmount || 0,
        originalAmount: usageDetails.originalAmount || 0,
        finalAmount: usageDetails.finalAmount || 0
    };

    coupon.usageHistory.push(usageItem);
    couponsMap.set(rawCode, coupon);
    saveStore();

    // MongoDB güncelle
    (async () => {
        try {
            await connectDB();
            if (isDBConnected()) {
                await Coupon.findOneAndUpdate(
                    { code: rawCode },
                    {
                        $inc: { usedCount: 1 },
                        $set: { isActive: coupon.isActive },
                        $push: { usageHistory: usageItem }
                    }
                );
                console.log(`🍃 Kupon kullanımı MongoDB'ye işlendi: ${rawCode}`);
            }
        } catch (dbErr) {
            console.error(`❌ Kupon kullanımı MongoDB işleme hatası:`, dbErr.message);
        }
    })();

    console.log(`🎟️ Kupon kullanımı işlendi: ${rawCode} (Yeni kullanım: ${coupon.usedCount}/${coupon.maxUsage})`);
    return coupon;
};

const validateCouponAsync = async (code, totalAmount, currency = 'EUR') => {
    if (!code || typeof code !== 'string') {
        return { isValid: false, code: 'INVALID_INPUT', reason: 'Lütfen geçerli bir kupon kodu giriniz.' };
    }
    const rawCode = code.trim().toUpperCase();
    await connectDB();
    if (isDBConnected()) {
        const doc = await Coupon.findOne({ code: rawCode }).lean();
        if (doc) {
            couponsMap.set(rawCode, doc);
        } else {
            couponsMap.delete(rawCode);
        }
    }
    return validateCoupon(rawCode, totalAmount, currency);
};

const applyCouponUsageAsync = async (code, usageDetails = {}) => {
    const rawCode = (code || '').trim().toUpperCase();
    await connectDB();

    let coupon = couponsMap.get(rawCode);
    if (!coupon && isDBConnected()) {
        const dbDoc = await Coupon.findOne({ code: rawCode }).lean();
        if (dbDoc) {
            couponsMap.set(rawCode, dbDoc);
            coupon = dbDoc;
        }
    }
    if (!coupon) return null;

    coupon.usedCount = (coupon.usedCount || 0) + 1;
    if (coupon.usedCount >= coupon.maxUsage) {
        coupon.isActive = false;
    }
    if (!coupon.usageHistory) {
        coupon.usageHistory = [];
    }

    const usageItem = {
        orderId: usageDetails.orderId || null,
        usedAt: new Date().toISOString(),
        customerName: usageDetails.customerName || null,
        customerEmail: usageDetails.customerEmail || null,
        discountAmount: usageDetails.discountAmount || 0,
        originalAmount: usageDetails.originalAmount || 0,
        finalAmount: usageDetails.finalAmount || 0
    };

    coupon.usageHistory.push(usageItem);
    couponsMap.set(rawCode, coupon);
    saveStore();

    if (isDBConnected()) {
        // Only count the use while the coupon still has uses left (prevents over-use by parallel orders).
        const updated = await Coupon.findOneAndUpdate(
            { code: rawCode, $expr: { $lt: ['$usedCount', '$maxUsage'] } },
            {
                $inc: { usedCount: 1 },
                $set: { isActive: coupon.isActive },
                $push: { usageHistory: usageItem }
            }
        );
        if (!updated) {
            console.warn(`⚠️ Coupon ${rawCode} was already used up when order ${usageDetails.orderId} completed (over-use).`);
        }
        console.log(`🍃 Kupon kullanımı MongoDB'ye kalıcı işlendi: ${rawCode}`);
    }

    return coupon;
};

module.exports = {
    getAllCoupons,
    getCouponByCode,
    createCoupon,
    createCouponAsync,
    updateCoupon,
    updateCouponAsync,
    deleteCoupon,
    deleteCouponAsync,
    validateCoupon,
    validateCouponAsync,
    applyCouponUsage,
    applyCouponUsageAsync,
    loadStore,
    syncFromMongoDB
};
