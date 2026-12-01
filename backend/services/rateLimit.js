// Small fixed-window rate limiter.
// Note: on serverless each instance keeps its own counters, so this slows abuse down
// rather than giving a hard global limit. Pair it with the bank's own fraud controls.

const buckets = new Map(); // key -> { count, resetAt }

const clientIp = (req) => {
  // On Vercel x-real-ip / x-forwarded-for are set by the platform edge.
  const real = req.headers['x-real-ip'];
  if (typeof real === 'string' && real) return real.trim();
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd) return fwd.split(',')[0].trim();
  return req.socket?.remoteAddress || 'unknown';
};

const hit = (key, limit, windowMs) => {
  const now = Date.now();
  let b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    b = { count: 0, resetAt: now + windowMs };
    buckets.set(key, b);
  }
  b.count += 1;
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (v.resetAt <= now) buckets.delete(k);
  }
  return { allowed: b.count <= limit, retryAfter: Math.ceil((b.resetAt - now) / 1000) };
};

/**
 * Express middleware: `limit` requests per `windowMs` per client IP.
 */
const rateLimit = ({ name, limit, windowMs, message = 'Too many requests, please try again later.' }) => (req, res, next) => {
  if (process.env.NODE_ENV === 'test' && !process.env.RATE_LIMIT_IN_TESTS) return next();
  const { allowed, retryAfter } = hit(`${name}:${clientIp(req)}`, limit, windowMs);
  if (allowed) return next();
  res.set('Retry-After', String(retryAfter));
  return res.status(429).json({ error: message, code: 'RATE_LIMITED' });
};

const resetRateLimits = () => buckets.clear();

module.exports = { rateLimit, hit, clientIp, resetRateLimits };
