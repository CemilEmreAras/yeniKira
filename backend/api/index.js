// The single Express app. Used by Vercel (this file) and by server.js for local development.
const express = require('express');
require('dotenv').config({ path: ['.env.local', '.env'] });
const { connectDB } = require('../config/db');

const app = express();
const isProd = process.env.NODE_ENV === 'production';

app.disable('x-powered-by');
app.set('trust proxy', true);

// ---- Security headers (API responses are JSON, plus the small bank-redirect pages) ----
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  if (isProd) res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
});

// ---- CORS: only our own frontends may call the API from a browser ----
const allowedOrigins = new Set(
  [
    process.env.FRONTEND_URL,
    ...(process.env.CORS_ORIGINS || '').split(','),
    'https://hwmove.com',
    'https://www.hwmove.com',
    'https://yenikira-fe.vercel.app',
    ...(isProd ? [] : ['http://localhost:3000', 'http://127.0.0.1:3000', 'http://localhost:5173'])
  ]
    .map((o) => (o || '').trim().replace(/\/$/, ''))
    .filter(Boolean)
);

app.use((req, res, next) => {
  const origin = req.headers.origin;
  res.setHeader('Vary', 'Origin');
  if (origin && allowedOrigins.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS, PATCH');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, x-admin-key');
    res.setHeader('Access-Control-Max-Age', '86400');
  }
  if (req.method === 'OPTIONS') return res.status(origin && allowedOrigins.has(origin) ? 204 : 403).end();
  next();
});

// ---- Body parsing: small bodies, and flat form fields only (no nested objects from forms) ----
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '50kb', parameterLimit: 200 }));

// ---- MongoDB connection (cached across serverless invocations) ----
app.use(async (req, res, next) => {
  try {
    await connectDB();
  } catch {
    // The app falls back to memory/file storage when MongoDB is unavailable.
  }
  next();
});

// ---- Path normalisation for Vercel rewrites (/cars -> /api/cars) ----
app.use((req, res, next) => {
  if (!isProd) console.log(`🔍 ${req.method} ${req.path}`);
  if (req.url && req.url !== '/' && !req.url.startsWith('/api') && req.url.startsWith('/')) {
    req.url = '/api' + req.url;
  }
  next();
});

app.get('/', (req, res) => {
  res.json({ message: 'HW Move API', timestamp: new Date().toISOString() });
});

app.use('/api/cars', require('../routes/cars'));
app.use('/api/reservations', require('../routes/reservations'));
app.use('/api/auth', require('../routes/auth'));
app.use('/api/images', require('../routes/images'));
app.use('/api/payments', require('../routes/payments'));
app.use('/api/contact', require('../routes/contact'));
app.use('/api/admin', require('../routes/admin'));
app.use('/api/coupons', require('../routes/coupons'));
app.use('/api/rental-terms', require('../routes/rentalTerms'));

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// ---- Errors: log the detail, never send it to the client ----
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err && (err.type === 'entity.too.large' || err.status === 413)) {
    return res.status(413).json({ error: 'Request is too large.' });
  }
  if (err && (err.type === 'entity.parse.failed' || err.status === 400)) {
    return res.status(400).json({ error: 'Invalid request.' });
  }
  console.error(`❌ Unhandled error on ${req.method} ${req.path}:`, err?.message);
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
});

module.exports = app;
