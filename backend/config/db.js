require('dotenv').config({ path: ['.env.local', '.env'] });
const mongoose = require('mongoose');

// Global cache for serverless environments (Vercel)
let cached = global.mongoose;
if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

/**
 * MongoDB Atlas bağlantısını kurar veya mevcut bağlantıyı döndürür.
 * Vercel Serverless Function'larda her istekte yeni bağlantı açılmasını engeller.
 */
async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    console.warn('⚠️ MONGODB_URI çevre değişkeni bulunamadı. Yerel bellek/dosya modu devrede.');
    return null;
  }

  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    };

    cached.promise = mongoose.connect(uri, opts).then((m) => {
      console.log('🍃 MongoDB Atlas veritabanı bağlantısı başarılı.');
      return m;
    }).catch((err) => {
      console.error('❌ MongoDB Atlas bağlantı hatası:', err.message);
      cached.promise = null;
      return null;
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    console.error('❌ MongoDB bağlantı vaadi çözümlenemedi:', e.message);
  }

  return cached.conn;
}

function isDBConnected() {
  return mongoose.connection && mongoose.connection.readyState === 1;
}

module.exports = {
  connectDB,
  isDBConnected
};
