// Shared logic for the hub's server functions.
// Files starting with "_" in /api are not exposed as routes on Vercel.
const crypto = require('crypto');

const COOKIE = 'hub_session';
const SESSION_DAYS = 7;
const TOKEN_MINUTES = 5;
const MAX_FAILS = 5;
const WINDOW_MS = 10 * 60 * 1000;

/* ---------------- secrets and settings ---------------- */
function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 30) throw new Error('SESSION_SECRET is missing or too short (use 30+ characters).');
  return s;
}
function leaders() {
  return (process.env.LEADER_NAMES || '').split(',').map(s => s.trim()).filter(Boolean);
}

/* ---------------- signing ---------------- */
const sign = v => crypto.createHmac('sha256', secret()).update(String(v)).digest('base64url');
function safeEqual(a, b) {
  const x = crypto.createHash('sha256').update(String(a)).digest();
  const y = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
}
function pack(obj) {
  const payload = Buffer.from(JSON.stringify(obj)).toString('base64url');
  return payload + '.' + sign(payload);
}
function unpack(token) {
  if (typeof token !== 'string') return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  try {
    if (!safeEqual(sig, sign(payload))) return null;
    return JSON.parse(Buffer.from(payload, 'base64url').toString());
  } catch { return null; }
}

/* ---------------- passcode, then name ---------------- */
function checkPasscode(p) {
  const real = process.env.HUB_PASSCODE;
  if (!real) throw new Error('HUB_PASSCODE is not set.');
  return typeof p === 'string' && p.length > 0 && p.length <= 200 && safeEqual(p, real);
}
// Proof that the passcode was right, good for a few minutes, so the name picker can follow.
function passToken(now = Date.now()) { return pack({ k: 'pass', e: now + TOKEN_MINUTES * 60e3 }); }
function readPassToken(token, now = Date.now()) {
  const d = unpack(token);
  return !!(d && d.k === 'pass' && d.e > now);
}

/* ---------------- the signed-in session ---------------- */
function makeSession(name, now = Date.now()) {
  return pack({ k: 'session', n: name, e: now + SESSION_DAYS * 864e5 });
}
// Returns { name } or null. A name removed from LEADER_NAMES stops working immediately.
function readSession(token, now = Date.now()) {
  const d = unpack(token);
  if (!d || d.k !== 'session' || typeof d.n !== 'string' || !(d.e > now)) return null;
  if (!leaders().includes(d.n)) return null;
  return { name: d.n };
}
function sessionCookie(name) {
  const secure = process.env.LOCAL_DEV ? '' : ' Secure;';
  return `${COOKIE}=${makeSession(name)}; Path=/; HttpOnly;${secure} SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}`;
}
function clearCookie() { return `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`; }
function who(req) {
  const raw = (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith(COOKIE + '='));
  return raw ? readSession(raw.slice(COOKIE.length + 1)) : null;
}

/* ---------------- slowing down guessers ---------------- */
// Best effort: on Vercel each server instance keeps its own count, so this slows guessing
// down without being a perfect lock. A long passcode is the real protection.
const fails = new Map();
function isLimited(ip, now = Date.now()) {
  const f = fails.get(ip);
  if (!f) return false;
  if (now - f.first > WINDOW_MS) { fails.delete(ip); return false; }
  return f.count >= MAX_FAILS;
}
function noteFail(ip, now = Date.now()) {
  if (fails.size > 5000) fails.clear();
  const f = fails.get(ip);
  if (!f || now - f.first > WINDOW_MS) fails.set(ip, { first: now, count: 1 });
  else f.count++;
}
function clearFails(ip) { fails.delete(ip); }
function clientIp(req) {
  const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return fwd || (req.socket && req.socket.remoteAddress) || 'unknown';
}

/* ---------------- http helpers ---------------- */
function send(res, code, obj, headers = {}) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  res.end(JSON.stringify(obj));
}
function body(req) {
  if (!req.body) return {};
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch { return {}; } }
  return req.body;
}

module.exports = {
  COOKIE, MAX_FAILS, WINDOW_MS,
  leaders, checkPasscode, passToken, readPassToken, makeSession, readSession,
  sessionCookie, clearCookie, who, isLimited, noteFail, clearFails, clientIp, send, body,
};
