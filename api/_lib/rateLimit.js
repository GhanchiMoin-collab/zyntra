// Tiny in-memory sliding-window rate limiter for serverless functions.
// Best-effort by design: each warm instance keeps its own counters, which is enough to stop one
// client from hammering paid AI endpoints (voice, chat when the database is down) without adding
// a database read to every request. Lives in api/_lib so it does not count as a Vercel function.
export function createLimiter({ max, windowMs, maxKeys = 5000 }) {
  const hits = new Map();
  return {
    // returns { ok, retryAfterSec }
    hit(key, now = Date.now()) {
      const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
      if (arr.length >= max) { hits.set(key, arr); return { ok: false, retryAfterSec: Math.max(1, Math.ceil((windowMs - (now - arr[0])) / 1000)) }; }
      arr.push(now); hits.set(key, arr);
      if (hits.size > maxKeys) { for (const k of hits.keys()) { hits.delete(k); if (hits.size <= maxKeys / 2) break; } }
      return { ok: true, retryAfterSec: 0 };
    }
  };
}
// Vercel sets x-forwarded-for to the real client address (client-supplied values are overwritten).
export function clientKey(req) {
  const xf = String((req.headers && req.headers["x-forwarded-for"]) || "").split(",")[0].trim();
  return xf || (req.socket && req.socket.remoteAddress) || "unknown";
}
