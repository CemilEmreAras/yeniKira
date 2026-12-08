const fs = require('fs');
const path = require('path');
const { connectDB, isDBConnected } = require('../config/db');
const Reservation = require('../models/Reservation');

const STORE_FILE = path.join(__dirname, '../data/confirmedReservations.json');
const confirmedReservations = new Map();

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
                data.forEach(item => {
                    if (item.orderId) confirmedReservations.set(item.orderId, item);
                });
            }
            console.log(`✅ Admin Rezervasyon Deposu yerelden yüklendi (${confirmedReservations.size} rezervasyon)`);
        }
    } catch (e) {
        console.error('❌ Admin Rezervasyon Deposu okuma hatası:', e.message);
    }
};

// Diske kaydet (Yedek olarak)
const saveStore = () => {
    try {
        const list = Array.from(confirmedReservations.values()).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        fs.writeFileSync(STORE_FILE, JSON.stringify(list, null, 2), 'utf8');
    } catch (e) {
        console.error('❌ Admin Rezervasyon Deposu yazma hatası:', e.message);
    }
};

// MongoDB ile senkronize et
const syncFromMongoDB = async () => {
    try {
        await connectDB();
        if (isDBConnected()) {
            const dbDocs = await Reservation.find({}).sort({ createdAt: -1 }).lean();
            if (dbDocs && dbDocs.length > 0) {
                dbDocs.forEach(doc => {
                    if (doc.orderId) {
                        confirmedReservations.set(doc.orderId, {
                            ...doc,
                            createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString()
                        });
                    }
                });
                console.log(`🍃 MongoDB'den ${dbDocs.length} rezervasyon hafızaya yüklendi`);
            } else if (confirmedReservations.size > 0) {
                // MongoDB boşsa ama yerelde kayıtlar varsa MongoDB'ye aktar
                console.log(`🚀 Yereldeki ${confirmedReservations.size} rezervasyon MongoDB'ye aktarılıyor...`);
                for (const item of confirmedReservations.values()) {
                    await Reservation.findOneAndUpdate(
                        { orderId: item.orderId },
                        item,
                        { upsert: true, returnDocument: 'after' }
                    );
                }
                console.log(`✅ Yerel rezervasyonlar MongoDB'ye aktarıldı`);
            }
        }
    } catch (err) {
        console.warn('⚠️ Rezervasyon MongoDB senkronizasyon uyarısı:', err.message);
    }
};

// Başlangıçta yereli yükle ve MongoDB senkronizasyonunu başlat
loadStore();
syncFromMongoDB().catch(() => {});

/**
 * Onaylanan veya Türev hatası alan rezervasyonu admin kaydına ekler
 */
const recordReservation = (recordData) => {
    const {
        orderId,
        externalRezId,
        status = 'SUCCESS', // 'SUCCESS' | 'TURVE_ERROR'
        user,
        car,
        pickupDate,
        dropoffDate,
        pickupTime,
        dropoffTime,
        pickupLocation,
        dropoffLocation,
        totalPrice,
        currency,
        errorMessage = null,
        pendingData = null
    } = recordData;

    const record = {
        orderId,
        externalRezId: externalRezId || null,
        status,
        errorMessage,
        user: {
            name: `${user?.firstName || ''} ${user?.lastName || ''}`.trim(),
            email: user?.email || '',
            phone: user?.phone || '',
            country: user?.country || ''
        },
        car: {
            name: car?.name || car?.marka_model || (car?.brand ? `${car.brand} ${car.model || ''}`.trim() : 'Bilinmeyen Araç'),
            group: car?.groupName || car?.grup_adi || car?.group_str || car?.group || 'Standart'
        },
        pickupDate,
        dropoffDate,
        pickupTime: pickupTime || '10:00',
        dropoffTime: dropoffTime || '10:00',
        pickupLocationName: pickupLocation?.city || pickupLocation?.name || pickupLocation?.address || 'Belirtilmedi',
        dropoffLocationName: dropoffLocation?.city || dropoffLocation?.name || dropoffLocation?.address || 'Belirtilmedi',
        totalPrice: totalPrice || 0,
        currency: currency || 'EUR',
        appliedCoupon: recordData.appliedCoupon || pendingData?.appliedCoupon || (pendingData?.couponCode ? { code: pendingData.couponCode, discountAmount: pendingData.discountAmount } : null),
        createdAt: new Date().toISOString(),
        pendingData // Manuel Türeve Göndermek için yedek veri
    };

    // 1. Memory güncelle
    confirmedReservations.set(orderId, record);
    
    // 2. Local disk fallback
    saveStore();

    // 3. MongoDB Atlas'a kaydet / güncelle (recordReservationAsync bunu bekler)
    const saved = (async () => {
        try {
            await connectDB();
            if (isDBConnected()) {
                await Reservation.findOneAndUpdate(
                    { orderId },
                    record,
                    { upsert: true, returnDocument: 'after' }
                );
                console.log(`🍃 Rezervasyon MongoDB'ye kaydedildi: ${orderId}`);
            }
        } catch (dbErr) {
            console.error(`❌ Rezervasyon MongoDB kaydetme hatası (${orderId}):`, dbErr.message);
        }
    })();

    Object.defineProperty(record, 'saved', { value: saved, enumerable: false });
    console.log(`📋 Admin Kaydı Oluşturuldu/Güncellendi: ${orderId} (${status})`);
    return record;
};

/** Same as recordReservation, but waits until the database write has finished. */
const recordReservationAsync = async (recordData) => {
    const record = recordReservation(recordData);
    await record.saved;
    return record;
};

/**
 * Tüm kayıtları getir (Asenkron - MongoDB öncelikli)
 */
const getAllReservations = async () => {
    try {
        await connectDB();
        if (isDBConnected()) {
            const list = await Reservation.find({}).sort({ createdAt: -1 }).lean();
            if (list && list.length > 0) {
                // Hafızayı da güncelle
                list.forEach(item => {
                    if (item.orderId) confirmedReservations.set(item.orderId, item);
                });
                return list;
            }
        }
    } catch (e) {
        console.warn('⚠️ MongoDB getAllReservations uyarısı, bellekten dönülüyor:', e.message);
    }
    return Array.from(confirmedReservations.values()).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
};

/**
 * ID ile tek kayıt getir (Asenkron - MongoDB öncelikli)
 */
const getReservationByOrderId = async (orderId) => {
    if (!orderId) return null;
    try {
        await connectDB();
        if (isDBConnected()) {
            const doc = await Reservation.findOne({ orderId }).lean();
            if (doc) {
                confirmedReservations.set(orderId, doc);
                return doc;
            }
        }
    } catch (e) {
        console.warn('⚠️ MongoDB getReservationByOrderId uyarısı:', e.message);
    }
    return confirmedReservations.get(orderId) || null;
};

/**
 * Rezervasyon sil (Hafıza, disk ve MongoDB Atlas'tan kaldırır)
 */
const deleteReservation = async (orderId) => {
    if (!orderId) return false;
    
    // 1. Hafızadan sil
    const memoryDeleted = confirmedReservations.delete(orderId);
    
    // 2. Disk yedeğinden sil
    saveStore();

    // 3. MongoDB Atlas'tan sil
    let dbDeleted = false;
    try {
        await connectDB();
        if (isDBConnected()) {
            const res = await Reservation.findOneAndDelete({ orderId });
            dbDeleted = Boolean(res);
            console.log(`🍃 Rezervasyon MongoDB'den silindi: ${orderId}`);
        }
    } catch (e) {
        console.error(`❌ Rezervasyon MongoDB silme hatası (${orderId}):`, e.message);
    }

    return memoryDeleted || dbDeleted;
};

/**
 * Update only the given fields of an existing record (keeps createdAt, customer data, etc.).
 * Allowed: status, externalRezId, errorMessage, adminNote, resolvedAt.
 */
const UPDATABLE = ['status', 'externalRezId', 'errorMessage', 'adminNote', 'resolvedAt'];
const updateReservationFields = async (orderId, patch = {}) => {
    const existing = await getReservationByOrderId(orderId);
    if (!existing) return null;
    const changes = {};
    for (const k of UPDATABLE) if (k in patch) changes[k] = patch[k];
    const updated = { ...existing, ...changes, updatedAt: new Date().toISOString() };
    confirmedReservations.set(orderId, updated);
    saveStore();
    try {
        await connectDB();
        if (isDBConnected()) {
            await Reservation.updateOne({ orderId }, { $set: { ...changes, updatedAt: new Date() } });
        }
    } catch (e) {
        console.error(`❌ Rezervasyon güncelleme hatası (${orderId}):`, e.message);
    }
    return updated;
};

module.exports = {
    updateReservationFields,
    recordReservationAsync,
    recordReservation,
    getAllReservations,
    getReservationByOrderId,
    deleteReservation,
    syncFromMongoDB
};
