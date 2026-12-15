// Rental-conditions PDFs per country.
// Stored in MongoDB (the live server's disk is read-only); in local development without a
// database they are kept under data/rental-terms/ instead.
const fs = require('fs');
const path = require('path');
const { connectDB, isDBConnected } = require('../config/db');
const RentalTerms = require('../models/RentalTerms');

const LOCAL_DIR = path.join(__dirname, '../data/rental-terms');
const LOCAL_INDEX = path.join(LOCAL_DIR, 'index.json');
const isServerless = Boolean(process.env.VERCEL);

class StoreUnavailableError extends Error {}

const useDb = async () => {
  await connectDB();
  if (isDBConnected()) return true;
  if (isServerless) {
    throw new StoreUnavailableError('Veritabanı bağlı değil. PDF saklamak için sunucuya MONGODB_URI tanımlanmalı.');
  }
  return false;
};

const readLocalIndex = () => {
  try { return JSON.parse(fs.readFileSync(LOCAL_INDEX, 'utf8')); } catch { return {}; }
};
const writeLocalIndex = (idx) => {
  fs.mkdirSync(LOCAL_DIR, { recursive: true });
  fs.writeFileSync(LOCAL_INDEX, JSON.stringify(idx, null, 2));
};

const meta = (d) => ({
  key: d.key,
  country: d.country,
  fileName: d.fileName,
  size: d.size,
  updatedAt: d.updatedAt ? new Date(d.updatedAt).toISOString() : null
});

/** All documents without the file contents. Returns [] when no store is available. */
async function listTerms() {
  try {
    if (await useDb()) {
      const docs = await RentalTerms.find({}, { data: 0 }).sort({ country: 1 }).lean();
      return docs.map(meta);
    }
  } catch (e) {
    if (e instanceof StoreUnavailableError) return [];
    throw e;
  }
  return Object.values(readLocalIndex()).map(meta).sort((a, b) => a.country.localeCompare(b.country));
}

async function getTerms(key) {
  if (await useDb()) {
    const doc = await RentalTerms.findOne({ key }).lean();
    return doc ? { ...meta(doc), data: Buffer.from(doc.data.buffer || doc.data) } : null;
  }
  const entry = readLocalIndex()[key];
  if (!entry) return null;
  try {
    return { ...meta(entry), data: fs.readFileSync(path.join(LOCAL_DIR, `${key}.pdf`)) };
  } catch {
    return null;
  }
}

async function saveTerms({ key, country, fileName, data }) {
  const fields = { key, country, fileName, size: data.length };
  if (await useDb()) {
    const doc = await RentalTerms.findOneAndUpdate(
      { key },
      { $set: { ...fields, data } },
      { upsert: true, new: true, projection: { data: 0 }, setDefaultsOnInsert: true }
    ).lean();
    return meta(doc);
  }
  fs.mkdirSync(LOCAL_DIR, { recursive: true });
  fs.writeFileSync(path.join(LOCAL_DIR, `${key}.pdf`), data);
  const idx = readLocalIndex();
  idx[key] = { ...fields, updatedAt: new Date().toISOString() };
  writeLocalIndex(idx);
  return meta(idx[key]);
}

async function deleteTerms(key) {
  if (await useDb()) {
    const r = await RentalTerms.deleteOne({ key });
    return r.deletedCount > 0;
  }
  const idx = readLocalIndex();
  if (!idx[key]) return false;
  delete idx[key];
  writeLocalIndex(idx);
  try { fs.unlinkSync(path.join(LOCAL_DIR, `${key}.pdf`)); } catch { /* already gone */ }
  return true;
}

module.exports = { listTerms, getTerms, saveTerms, deleteTerms, StoreUnavailableError };
