// व्यवस्थापक का प्रवेश: एक ही खाता। पासवर्ड कभी कोड या फ़ाइल में नहीं रहता: केवल उसका scrypt-हैश पर्यावरण-चर ADMIN_PASSWORD_HASH में (tools/admin-setup.js बनाता है)।
// वैकल्पिक दूसरा चरण: ऑथेंटिकेटर-ऐप का 6 अंकों वाला कोड (ADMIN_TOTP_SECRET)। हैश न हो तो व्यवस्थापक पृष्ठ बंद रहता है।
'use strict';
const crypto = require('crypto');
const PW_HASH = process.env.ADMIN_PASSWORD_HASH || '', TOTP_SECRET = process.env.ADMIN_TOTP_SECRET || '';
const IDLE_MS = 2 * 3600 * 1000, MAX_MS = 8 * 3600 * 1000, WINDOW = 15 * 60 * 1000, MAX_FAILS = 5, MAX_FAILS_GLOBAL = 40;
const sessions = new Map(), fails = new Map(); let globalFails = [], lastTotp = 0;
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const configured = () => !!PW_HASH;
const needsTotp = () => !!TOTP_SECRET;

function hashPassword(pw) {
  const salt = crypto.randomBytes(16), N = 16384, r = 8, p = 1, h = crypto.scryptSync(pw, salt, 64, { N, r, p });
  return ['scrypt', N, r, p, salt.toString('base64'), h.toString('base64')].join('$');
}
function verifyPassword(pw) {
  const [alg, N, r, p, salt, hash] = PW_HASH.split('$'); if (alg !== 'scrypt' || !hash) return false;
  try { const want = Buffer.from(hash, 'base64'), got = crypto.scryptSync(String(pw), Buffer.from(salt, 'base64'), want.length, { N: +N, r: +r, p: +p }); return crypto.timingSafeEqual(want, got); } catch (e) { return false; }
}
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function b32decode(s) { let bits = '', out = []; for (const c of s.replace(/=+$/, '').toUpperCase()) { const v = B32.indexOf(c); if (v < 0) continue; bits += v.toString(2).padStart(5, '0'); } for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2)); return Buffer.from(out); }
function b32encode(buf) { let bits = '', out = ''; for (const b of buf) bits += b.toString(2).padStart(8, '0'); for (let i = 0; i < bits.length; i += 5) out += B32[parseInt(bits.slice(i, i + 5).padEnd(5, '0'), 2)]; return out; }
const totpAt = (secret, counter) => { const b = Buffer.alloc(8); b.writeBigUInt64BE(BigInt(counter)); const h = crypto.createHmac('sha1', b32decode(secret)).update(b).digest(), o = h[h.length - 1] & 15; return String(((h.readUInt32BE(o) & 0x7fffffff) % 1e6)).padStart(6, '0'); };
function verifyTotp(code) {
  const now = Math.floor(Date.now() / 30000);
  for (const d of [0, -1, 1]) { const c = now + d; if (c > lastTotp && totpAt(TOTP_SECRET, c) === String(code).trim()) { lastTotp = c; return true; } }   // वही कोड दोबारा नहीं चलता
  return false;
}
const newTotpSecret = () => b32encode(crypto.randomBytes(20));

function cookies(req) { const o = {}; String(req.headers.cookie || '').split(';').forEach((p) => { const i = p.indexOf('='); if (i > 0) o[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim()); }); return o; }
const isHttps = (req) => !!req.socket.encrypted || (process.env.TRUST_PROXY === '1' && req.headers['x-forwarded-proto'] === 'https');
const ipOf = (req) => (process.env.TRUST_PROXY === '1' && req.headers['x-forwarded-for'] ? String(req.headers['x-forwarded-for']).split(',')[0].trim() : req.socket.remoteAddress) || '';

function throttled(ip) {
  const now = Date.now(); globalFails = globalFails.filter((t) => now - t < WINDOW);
  const a = (fails.get(ip) || []).filter((t) => now - t < WINDOW); fails.set(ip, a);
  if (a.length >= MAX_FAILS || globalFails.length >= MAX_FAILS_GLOBAL) return Math.ceil((WINDOW - (now - (a[0] || globalFails[0]))) / 1000);
  return 0;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function login(req, body) {
  const ip = ipOf(req); if (!configured()) return { error: 'not_configured', status: 503 };
  const wait = throttled(ip); if (wait) return { error: 'too_many', status: 429, retry: wait };
  const pwOk = verifyPassword(body.password || ''), totpOk = !needsTotp() || verifyTotp(body.otp || '');
  if (!pwOk || !totpOk) { await sleep(700); fails.set(ip, (fails.get(ip) || []).concat(Date.now())); globalFails.push(Date.now()); return { error: 'bad_credentials', status: 401, needsTotp: needsTotp(), ip }; }
  fails.delete(ip);
  const token = crypto.randomBytes(32).toString('hex'), csrf = crypto.randomBytes(16).toString('hex'), now = Date.now();
  sessions.set(sha(token), { created: now, seen: now, csrf, ip });
  const cookie = `acharya_admin=${token}; Path=/admin; HttpOnly; SameSite=Strict; Max-Age=${MAX_MS / 1000}${isHttps(req) ? '; Secure' : ''}`;
  return { ok: true, cookie, csrf, ip };
}
function session(req) {
  const t = cookies(req).acharya_admin; if (!t) return null; const k = sha(t), s = sessions.get(k), now = Date.now();
  if (!s || now - s.created > MAX_MS || now - s.seen > IDLE_MS) { sessions.delete(k); return null; }
  s.seen = now; return s;
}
function logout(req) { const t = cookies(req).acharya_admin; if (t) sessions.delete(sha(t)); return `acharya_admin=; Path=/admin; HttpOnly; SameSite=Strict; Max-Age=0${isHttps(req) ? '; Secure' : ''}`; }
setInterval(() => { const now = Date.now(); sessions.forEach((s, k) => { if (now - s.created > MAX_MS || now - s.seen > IDLE_MS) sessions.delete(k); }); }, 600000).unref();

module.exports = { configured, needsTotp, hashPassword, newTotpSecret, login, session, logout, ipOf };
