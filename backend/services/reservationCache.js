// Rezervasyon yapılmış araçları tutmak için in-memory cache
// Key format: `${rezId}_${carsParkId}_${pickupDate}_${dropoffDate}`

const fs = require('fs');
const path = require('path');
const { connectDB, isDBConnected } = require('../config/db');
const PendingReservation = require('../models/PendingReservation');

const CACHE_FILE = path.join(__dirname, '../data/reservedCars.json');
const reservedCars = new Set();

// Cache klasörünü oluştur
const dataDir = path.join(__dirname, '../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Cache'i diskten yükle
const loadCache = () => {
  try {
    if (fs.existsSync(CACHE_FILE)) {
      const data = fs.readFileSync(CACHE_FILE, 'utf8');
      const json = JSON.parse(data);
      json.forEach(item => reservedCars.add(item));
      console.log(`✅ Rezervasyon cache diskten yüklendi (${reservedCars.size} öge)`);
    }
  } catch (error) {
    console.error('Cache yükleme hatası:', error);
  }
};

// Cache'i diske kaydet
const saveCache = () => {
  try {
    const data = JSON.stringify([...reservedCars]);
    fs.writeFileSync(CACHE_FILE, data, 'utf8');
  } catch (error) {
    console.error('Cache kaydetme hatası:', error);
  }
};

// Başlangıçta yükle
loadCache();

// Rezervasyon yapılmış araçları ekle
const addReservedCar = (rezId, carsParkId, pickupDate, dropoffDate) => {
  const key = `${rezId}_${carsParkId}_${pickupDate}_${dropoffDate}`;
  reservedCars.add(key);
  saveCache(); // Değişikliği kaydet
  console.log(`Rezervasyon cache'e eklendi: ${key}`);
};

// Rezervasyon iptal edilmiş araçları çıkar
const removeReservedCar = (rezId, carsParkId, pickupDate, dropoffDate) => {
  if (!rezId || !carsParkId) {
    console.warn('Rezervasyon cache: rezId veya carsParkId eksik');
    return;
  }
  const key = `${rezId}_${carsParkId}_${pickupDate}_${dropoffDate}`;
  reservedCars.delete(key);
  saveCache(); // Değişikliği kaydet
  console.log(`Rezervasyon cache'den çıkarıldı: ${key}`);
};

// Araç rezerve edilmiş mi kontrol et
const isCarReserved = (rezId, carsParkId, pickupDate, dropoffDate) => {
  const key = `${rezId}_${carsParkId}_${pickupDate}_${dropoffDate}`;
  return reservedCars.has(key);
};

// Belirli bir tarih aralığında rezerve edilmiş araçları kontrol et
const getReservedCarsForDateRange = (pickupDate, dropoffDate) => {
  const reserved = [];
  reservedCars.forEach(key => {
    const parts = key.split('_');
    if (parts.length >= 4) {
      const carPickupDate = parts[2];
      const carDropoffDate = parts[3];

      // Tarih çakışması kontrolü
      const carPickup = new Date(carPickupDate);
      const carDropoff = new Date(carDropoffDate);
      const checkPickup = new Date(pickupDate);
      const checkDropoff = new Date(dropoffDate);

      // Tarih aralıkları çakışıyor mu?
      if (!(carDropoff <= checkPickup || carPickup >= checkDropoff)) {
        reserved.push({
          rezId: parts[0],
          carsParkId: parts[1]
        });
      }
    }
  });
  return reserved;
};

// Cache'i temizle (opsiyonel - test için)
const clearCache = () => {
  reservedCars.clear();
  saveCache(); // Değişikliği kaydet
  console.log('Rezervasyon cache temizlendi');
};

// Pending (Ödeme Bekleyen) Rezervasyonlar Deposu (Order ID -> Rezervasyon Verisi)
const pendingReservations = new Map();

const getTmpPath = (orderId) => path.join('/tmp', `pending_rez_${orderId}.json`);

const setPendingReservation = (orderId, data) => {
  const payload = {
    ...data,
    createdAt: Date.now()
  };
  pendingReservations.set(orderId, payload);

  // /tmp fallback
  try {
    fs.writeFileSync(getTmpPath(orderId), JSON.stringify(payload), 'utf8');
  } catch (e) {
    // /tmp hatası sessizce geçilebilir
  }

  // MongoDB Atlas'a kaydet (Sunucusuz lambda ortamlarında farklı instance'lar arası paylaşım sağlar)
  (async () => {
    try {
      await connectDB();
      if (isDBConnected()) {
        await PendingReservation.findOneAndUpdate(
          { orderId },
          { orderId, data: payload, createdAt: new Date() },
          { upsert: true, returnDocument: 'after' }
        );
        console.log(`🍃 Pending rez MongoDB'ye kaydedildi: ${orderId}`);
      }
    } catch (dbErr) {
      console.warn('⚠️ Pending rez MongoDB kaydetme uyarısı:', dbErr.message);
    }
  })();

  console.log(`⏳ Ödeme bekleyen rezervasyon kaydedildi: ${orderId}`);
};

const getPendingReservation = async (orderId) => {
  if (!orderId) return null;
  
  // 1. Önce RAM'e bak
  if (pendingReservations.has(orderId)) {
    return pendingReservations.get(orderId);
  }

  // 2. MongoDB Atlas'a bak
  try {
    await connectDB();
    if (isDBConnected()) {
      const doc = await PendingReservation.findOne({ orderId }).lean();
      if (doc && doc.data) {
        pendingReservations.set(orderId, doc.data);
        console.log(`🍃 Pending rez MongoDB'den getirildi: ${orderId}`);
        return doc.data;
      }
    }
  } catch (dbErr) {
    console.warn('⚠️ Pending rez MongoDB sorgu uyarısı:', dbErr.message);
  }

  // 3. /tmp disk fallback
  try {
    const tmpFile = getTmpPath(orderId);
    if (fs.existsSync(tmpFile)) {
      const content = fs.readFileSync(tmpFile, 'utf8');
      const data = JSON.parse(content);
      pendingReservations.set(orderId, data);
      return data;
    }
  } catch (e) {
    console.warn('⚠️ Pending rez /tmp diskten okunamadı:', e.message);
  }

  return null;
};

const removePendingReservation = (orderId) => {
  if (!orderId) return;
  pendingReservations.delete(orderId);

  // /tmp sil
  try {
    const tmpFile = getTmpPath(orderId);
    if (fs.existsSync(tmpFile)) {
      fs.unlinkSync(tmpFile);
    }
  } catch (e) {}

  // MongoDB sil
  (async () => {
    try {
      await connectDB();
      if (isDBConnected()) {
        await PendingReservation.findOneAndDelete({ orderId });
      }
    } catch (e) {}
  })();

  console.log(`🗑️ Ödeme bekleyen rezervasyon silindi: ${orderId}`);
};

module.exports = {
  addReservedCar,
  removeReservedCar,
  isCarReserved,
  getReservedCarsForDateRange,
  clearCache,
  setPendingReservation,
  getPendingReservation,
  removePendingReservation
};
