// ऑब्ज़र्वेबिलिटी: हर अनुरोध का पूरा रिकॉर्ड (समय-रेखा, AI मॉडल का अनुरोध/उत्तर, भीतरी "टूल" कॉल, त्रुटि), समवर्तीता (concurrency) की माप,
// और उनसे बने सारांश/विश्लेषण/रिपोर्ट। केवल व्यवस्थापक पृष्ठ (admin-api.js) इन्हें पढ़ता है।
// भंडारण: .admin-logs/ में दिन-वार JSONL (डिफ़ॉल्ट 30 दिन रखे जाते हैं), कोई बाहरी डेटाबेस नहीं। यह फ़ोल्डर public/ के बाहर है और gitignored है।
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { AsyncLocalStorage } = require('async_hooks');
const DIR = process.env.ADMIN_LOG_DIR || path.join(__dirname, '.admin-logs');
fs.mkdirSync(path.join(DIR, 'prompts'), { recursive: true });
const als = new AsyncLocalStorage();
const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return d; } };
const SETTINGS_FILE = path.join(DIR, 'settings.json');
let settings = Object.assign({ redact: false, retentionDays: 30 }, readJson(SETTINGS_FILE, {}));
const SECRET = process.env.ADMIN_SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);
const newId = () => Date.now().toString(36) + crypto.randomBytes(3).toString('hex');
const idTs = (id) => parseInt(String(id).slice(0, 8), 36);

// ---- अनुरोध का वर्गीकरण: कौन-सा लॉग हो ----
const API_TYPES = { '/api/chat': 'chat', '/api/daily': 'daily', '/api/help': 'help', '/api/tts': 'tts', '/api/panchang': 'panchang', '/api/panchang-month': 'panchang-month', '/api/contact': 'contact', '/api/search': 'search', '/api/summary': 'summary', '/api/pooja-run': 'pooja-run', '/api/find-log': 'search-log', '/api/translit': 'translit', '/api/darshan-live': 'darshan' };
const PAGES = new Set(['/', '/index.html', '/home.html', '/aarti.html', '/panchang.html', '/profile.html', '/contact.html', '/privacy', '/terms', '/account/support', '/privacy.html', '/terms.html', '/methodology', '/methodology.html', '/darshan', '/darshan.html']);
function classify(req) {
  const u = req.url.split('?')[0].replace(/\/$/, '') || '/';
  if (u.startsWith('/admin')) return null;
  if (API_TYPES[u]) return { type: API_TYPES[u], route: u };
  if (req.method === 'GET' && PAGES.has(u)) return { type: 'page', route: u };
  return null;
}

// ---- चालू अनुरोध और समवर्तीता ----
const inflight = new Map(), ring = [];
let curMin = null; const minutes = [];
const MIN_FILE = path.join(DIR, 'concurrency.jsonl');
function minuteTick(now) {
  const t = Math.floor(now / 60000) * 60000;
  if (!curMin || curMin.t !== t) {
    if (curMin) { const m = { t: curMin.t, max: curMin.max, avg: +(curMin.sum / Math.max(1, curMin.n)).toFixed(2), byType: curMin.byType }; minutes.push(m); try { fs.appendFileSync(MIN_FILE, JSON.stringify(m) + '\n'); } catch (e) { /* ignore */ } }
    curMin = { t, max: inflight.size, sum: 0, n: 0, byType: {} };
  }
  return curMin;
}
function sample() {
  const c = minuteTick(Date.now()); c.sum += inflight.size; c.n++; c.max = Math.max(c.max, inflight.size);
  const by = {}; inflight.forEach((x) => { by[x.type] = (by[x.type] || 0) + 1; }); Object.keys(by).forEach((k) => { c.byType[k] = Math.max(c.byType[k] || 0, by[k]); });
}
setInterval(sample, 5000).unref();
(function loadMinutes() { try { fs.readFileSync(MIN_FILE, 'utf8').split('\n').filter(Boolean).forEach((l) => { try { minutes.push(JSON.parse(l)); } catch (e) { /* ignore */ } }); } catch (e) { /* none */ } })();

const visitorOf = (req) => { const ip = req.socket.remoteAddress || '', ua = req.headers['user-agent'] || ''; return crypto.createHmac('sha256', SECRET + dayOf(Date.now())).update(ip + '|' + ua).digest('hex').slice(0, 10); };   // रोज़ बदलने वाला छद्म-नाम
const maskIp = (ip) => String(ip || '').replace(/^::ffff:/, '').replace(/(\d+\.\d+\.\d+)\.\d+$/, '$1.x').replace(/(:[0-9a-f]*){2}$/i, ':x:x');
const shortUa = (ua) => { ua = String(ua || ''); const b = /(Edg|OPR|Chrome|Firefox|Safari)\/[\d.]+/.exec(ua); const os = /Windows|Android|iPhone|iPad|Mac OS X|Linux/.exec(ua); return ((b ? b[1] : 'other') + (os ? ' / ' + os[0] : '')).replace('Edg', 'Edge').replace('OPR', 'Opera'); };

function begin(req, info) {
  const u = new URL(req.url, 'http://x'), now = Date.now();
  const q = {}; ['date', 'place', 'month', 'rashi', 'lang'].forEach((k) => { if (u.searchParams.get(k)) q[k] = u.searchParams.get(k).slice(0, 60); });
  const ctx = { id: newId(), ts: now, type: info.type, route: info.route, method: req.method, query: Object.keys(q).length ? q : undefined, lang: q.lang, visitor: visitorOf(req), ip: maskIp(req.socket.remoteAddress), ua: shortUa(req.headers['user-agent']), steps: [], model: { count: 0, ms: 0, tokensIn: 0, tokensOut: 0, cost: 0 }, _t0: process.hrtime.bigint() };
  inflight.set(ctx.id, ctx); const c = minuteTick(now); c.max = Math.max(c.max, inflight.size);
  return ctx;
}
const current = () => als.getStore() || null;
function setIO(input, output) { const c = current(); if (!c) return; if (input !== undefined) c.input = Object.assign(c.input || {}, input); if (output !== undefined) c.output = Object.assign(c.output || {}, output); if (input && input.lang) c.lang = input.lang; }
function step(name, kind, detail, ms, ok) { const c = current(); if (!c) return; c.steps.push({ n: c.steps.length + 1, name, kind: kind || 'tool', at: Date.now() - c.ts, ms: ms == null ? null : Math.round(ms), ok: ok !== false, detail }); }
function timed(name, kind, fn, detailOf) { const t0 = Date.now(); try { const r = fn(); step(name, kind, detailOf ? detailOf(r) : undefined, Date.now() - t0, true); return r; } catch (e) { step(name, kind, { error: String(e.message).slice(0, 200) }, Date.now() - t0, false); throw e; } }
function promptRef(system) { const h = crypto.createHash('sha256').update(String(system)).digest('hex').slice(0, 12), f = path.join(DIR, 'prompts', h + '.txt'); if (!fs.existsSync(f)) { try { fs.writeFileSync(f, String(system)); } catch (e) { /* ignore */ } } return { hash: h, chars: String(system).length }; }
function sensitive() { const c = current(); if (c) c.sensitive = true; }   // इस अनुरोध की मॉडल-बातचीत लॉग में न रखें (निजी नाम)
function model(rec) {   // AI मॉडल का अनुरोध/उत्तर (callClaude से)
  const c = current(); const ms = rec.ms;
  if (c && c.sensitive) rec = Object.assign({}, rec, { messages: '[hidden: personal text]', response: '[hidden: personal text]' });
  if (c) { c.model.count++; c.model.ms += ms || 0; c.model.tokensIn += rec.usage && rec.usage.in || 0; c.model.tokensOut += rec.usage && rec.usage.out || 0; c.model.cost += rec.cost || 0; }
  step('model.' + (rec.provider || 'call'), 'model', { provider: rec.provider, model: rec.model, system: rec.system ? promptRef(rec.system) : undefined, messages: rec.messages, response: rec.response, usage: rec.usage, cost: rec.cost, error: rec.error }, ms, !rec.error);
}
function fail(e, status) { const c = current(); if (!c) return; c.error = String(e && e.message || e).slice(0, 300); if (status) c.statusOverride = status; }

// ---- गोपनीयता: मास्क ----
const PII = [[/[\w.+-]+@[\w-]+\.[\w.]+/g, '[email]'], [/(?:\+?\d[\s-]?){9,}/g, '[number]']];
function mask(text, names) {
  let s = String(text == null ? '' : text); PII.forEach(([re, to]) => { s = s.replace(re, to); });
  (names || []).filter((n) => n && String(n).length > 1).forEach((n) => { s = s.split(String(n)).join('[name]'); });
  return s;
}
function redactRecord(r) {
  const names = r.input && r.input.names || [];
  const walk = (v) => (typeof v === 'string' ? mask(v, names) : Array.isArray(v) ? v.map(walk) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)])) : v);
  ['input', 'output', 'query'].forEach((k) => { if (r[k]) r[k] = walk(r[k]); });
  r.steps = (r.steps || []).map((s) => (s.detail ? { ...s, detail: walk(s.detail) } : s));
  return r;
}

// ---- समाप्ति और भंडारण ----
const dayFile = (d) => path.join(DIR, d + '.jsonl'), cache = new Map();
function finish(ctx, status, bytes) {
  if (ctx._done) return; ctx._done = true; inflight.delete(ctx.id);
  const rec = { id: ctx.id, ts: ctx.ts, type: ctx.type, route: ctx.route, method: ctx.method, query: ctx.query, status: ctx.statusOverride || status, ms: Math.round(Number(process.hrtime.bigint() - ctx._t0) / 1e6), bytes, lang: ctx.lang, visitor: ctx.visitor, ip: ctx.ip, ua: ctx.ua, error: ctx.error, input: ctx.input, output: ctx.output, steps: ctx.steps, model: ctx.model };
  if (rec.model.cost) rec.model.cost = +rec.model.cost.toFixed(5);
  const out = settings.redact ? redactRecord(JSON.parse(JSON.stringify(rec))) : rec;
  fs.appendFile(dayFile(dayOf(ctx.ts)), JSON.stringify(out) + '\n', () => {});
  ring.push(summ(out)); if (ring.length > 200) ring.shift();
}
function wrap(req, res, handler) {
  const info = classify(req); if (!info) return handler(req, res);
  const ctx = begin(req, info);
  const done = () => finish(ctx, res.statusCode, Number(res.getHeader('content-length')) || undefined);
  res.on('finish', done); res.on('close', done);
  return als.run(ctx, () => handler(req, res));
}
const summ = (r) => ({ id: r.id, ts: r.ts, type: r.type, route: r.route, status: r.status, ms: r.ms, lang: r.lang, visitor: r.visitor, error: r.error, model: r.model && r.model.count ? { count: r.model.count, ms: r.model.ms, in: r.model.tokensIn, out: r.model.tokensOut, cost: r.model.cost } : undefined, steps: (r.steps || []).length, snippet: ((r.input && (r.input.text || r.input.q)) || (r.query && (r.query.date || r.query.month)) || '').toString().slice(0, 90) });

// ---- पढ़ना ----
function readDay(d) {
  const f = dayFile(d); let st; try { st = fs.statSync(f); } catch (e) { return []; }
  const c = cache.get(d); if (c && c.mtime === st.mtimeMs && c.size === st.size) return c.rows;
  const rows = []; fs.readFileSync(f, 'utf8').split('\n').forEach((l) => { if (l) { try { rows.push(JSON.parse(l)); } catch (e) { /* अधूरी पंक्ति */ } } });
  cache.set(d, { mtime: st.mtimeMs, size: st.size, rows }); if (cache.size > 40) cache.delete(cache.keys().next().value);
  return rows;
}
function between(from, to) {
  const out = []; for (let d = new Date(dayOf(from) + 'T00:00:00Z').getTime(); d <= to; d += 864e5) readDay(dayOf(d)).forEach((r) => { if (r.ts >= from && r.ts <= to) out.push(r); });
  return out;
}
const RANGES = { '1h': 36e5, '6h': 216e5, '24h': 864e5, '7d': 6048e5, '30d': 2592e6 };
const rangeOf = (r) => { const ms = RANGES[r] || RANGES['24h'], to = Date.now(); return { from: to - ms, to, ms, key: RANGES[r] ? r : '24h' }; };
const pct = (arr, p) => { if (!arr.length) return 0; const s = [...arr].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };
const bucketFor = (ms) => (ms <= 36e5 ? 60000 : ms <= 216e5 ? 300000 : ms <= 864e5 ? 900000 : ms <= 6048e5 ? 3600000 : 86400000);

function list(o) {
  const { from, to } = o.range || rangeOf(o.r); let rows = between(from, to);
  if (o.type) rows = rows.filter((r) => r.type === o.type);
  if (o.status === 'error') rows = rows.filter((r) => r.status >= 400 || r.error); else if (o.status === 'ok') rows = rows.filter((r) => r.status < 400 && !r.error);
  if (o.minMs) rows = rows.filter((r) => r.ms >= o.minMs);
  if (o.q) { const q = String(o.q).toLowerCase(); rows = rows.filter((r) => JSON.stringify([r.input, r.output, r.error, r.id, r.route, r.visitor, r.steps && r.steps.map((s) => s.detail && s.detail.response)]).toLowerCase().includes(q)); }
  rows.sort((a, b) => b.ts - a.ts);
  const total = rows.length, off = o.offset || 0, lim = Math.min(o.limit || 50, 500);
  return { total, rows: rows.slice(off, off + lim).map(summ) };
}
function records(r, type) { const { from, to } = rangeOf(r); return between(from, to).filter((x) => x.type === type); }
function get(id) { const t = idTs(id); if (!t) return null; for (const d of [dayOf(t), dayOf(t - 864e5), dayOf(t + 864e5)]) { const r = readDay(d).find((x) => x.id === id); if (r) return r; } const live = inflight.get(id); return live ? { ...live, _t0: undefined, live: true } : null; }
function prompt(hash) { if (!/^[a-f0-9]{12}$/.test(hash)) return null; try { return fs.readFileSync(path.join(DIR, 'prompts', hash + '.txt'), 'utf8'); } catch (e) { return null; } }

function overview(r) {
  const rg = rangeOf(r), rows = between(rg.from, rg.to), ok = rows.filter((x) => x.status < 400 && !x.error), api = rows.filter((x) => x.type !== 'page'), ms = api.map((x) => x.ms);
  const mrows = rows.filter((x) => x.model && x.model.count), mmsPerCall = mrows.map((x) => x.model.ms / x.model.count);
  const byType = {}; rows.forEach((x) => { byType[x.type] = (byType[x.type] || 0) + 1; });
  const mins = minutes.filter((m) => m.t >= rg.from);
  return {
    range: rg.key, now: Date.now(), inflight: inflight.size, inflightByType: (() => { const b = {}; inflight.forEach((x) => { b[x.type] = (b[x.type] || 0) + 1; }); return b; })(),
    total: rows.length, errors: rows.length - ok.length, errorRate: rows.length ? +(((rows.length - ok.length) / rows.length) * 100).toFixed(2) : 0,
    visitors: new Set(rows.map((x) => x.visitor)).size, pageViews: rows.filter((x) => x.type === 'page').length,
    latency: { p50: pct(ms, 0.5), p95: pct(ms, 0.95), p99: pct(ms, 0.99), avg: ms.length ? Math.round(ms.reduce((a, b) => a + b, 0) / ms.length) : 0 },
    model: { calls: mrows.reduce((a, x) => a + x.model.count, 0), p50: Math.round(pct(mmsPerCall, 0.5)), p95: Math.round(pct(mmsPerCall, 0.95)), tokensIn: mrows.reduce((a, x) => a + x.model.tokensIn, 0), tokensOut: mrows.reduce((a, x) => a + x.model.tokensOut, 0), cost: +mrows.reduce((a, x) => a + (x.model.cost || 0), 0).toFixed(4) },
    concurrency: { peak: Math.max(inflight.size, curMin ? curMin.max : 0, ...mins.map((m) => m.max), 0), avg: mins.length ? +(mins.reduce((a, m) => a + m.avg, 0) / mins.length).toFixed(2) : 0 },
    byType, recent: ring.slice(-15).reverse(),
  };
}
function analytics(r) {
  const rg = rangeOf(r), rows = between(rg.from, rg.to), step = bucketFor(rg.ms), series = new Map();
  for (let t = Math.floor(rg.from / step) * step; t <= rg.to; t += step) series.set(t, { t, total: 0, errors: 0, ms: [] });
  rows.forEach((x) => { const b = series.get(Math.floor(x.ts / step) * step); if (b) { b.total++; if (x.status >= 400 || x.error) b.errors++; if (x.type !== 'page') b.ms.push(x.ms); } });
  const count = (arr, f) => { const m = {}; arr.forEach((x) => { const k = f(x); if (k != null && k !== '') m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 12); };
  const chat = rows.filter((x) => x.type === 'chat'), steps = rows.flatMap((x) => (x.steps || []).map((s) => ({ ...s, rt: x.type })));
  const models = {}; steps.filter((s) => s.kind === 'model').forEach((s) => { const k = (s.detail && s.detail.model) || s.name; const m = models[k] = models[k] || { calls: 0, ms: 0, in: 0, out: 0, cost: 0, errors: 0 }; m.calls++; m.ms += s.ms || 0; m.in += s.detail && s.detail.usage && s.detail.usage.in || 0; m.out += s.detail && s.detail.usage && s.detail.usage.out || 0; m.cost += s.detail && s.detail.cost || 0; if (!s.ok) m.errors++; });
  const tools = {}; steps.filter((s) => s.kind !== 'model').forEach((s) => { const m = tools[s.name] = tools[s.name] || { calls: 0, ms: 0, errors: 0, hits: 0 }; m.calls++; m.ms += s.ms || 0; if (!s.ok) m.errors++; if (s.detail && s.detail.cache === 'hit') m.hits++; });
  const perDayVisitors = {}; rows.forEach((x) => { const d = dayOf(x.ts); (perDayVisitors[d] = perDayVisitors[d] || new Set()).add(x.visitor); });
  return {
    range: rg.key, step, series: [...series.values()].map((b) => ({ t: b.t, total: b.total, errors: b.errors, p95: pct(b.ms, 0.95) })),
    byType: count(rows, (x) => x.type), byLang: count(rows.filter((x) => x.type !== 'page'), (x) => x.lang), byPage: count(rows.filter((x) => x.type === 'page'), (x) => x.route), byStatus: count(rows, (x) => String(x.status)),
    intents: count(chat, (x) => x.output && x.output.intent), poojas: count(chat, (x) => x.input && x.input.pooja), helpQuestions: count(rows.filter((x) => x.type === 'help'), (x) => x.input && x.input.q && x.input.q.toLowerCase()),
    dailySource: count(rows.filter((x) => x.type === 'daily'), (x) => x.output && x.output.src), errors: count(rows.filter((x) => x.error), (x) => x.error.slice(0, 100)),
    models: Object.entries(models).map(([k, m]) => ({ model: k, ...m, avgMs: Math.round(m.ms / m.calls), cost: +m.cost.toFixed(4) })), tools: Object.entries(tools).map(([k, m]) => ({ tool: k, ...m, avgMs: Math.round(m.ms / m.calls) })).sort((a, b) => b.calls - a.calls),
    visitorsPerDay: Object.entries(perDayVisitors).map(([d, s]) => ({ day: d, visitors: s.size })).sort((a, b) => a.day.localeCompare(b.day)),
    slowest: rows.filter((x) => x.type !== 'page').sort((a, b) => b.ms - a.ms).slice(0, 10).map(summ),
  };
}
function concurrency(r) {
  const rg = rangeOf(r), step = bucketFor(rg.ms), arr = [...minutes, ...(curMin ? [{ t: curMin.t, max: curMin.max, avg: curMin.n ? +(curMin.sum / curMin.n).toFixed(2) : 0, byType: curMin.byType }] : [])].filter((m) => m.t >= rg.from);
  const b = new Map(); arr.forEach((m) => { const k = Math.floor(m.t / step) * step, x = b.get(k) || { t: k, max: 0, sum: 0, n: 0 }; x.max = Math.max(x.max, m.max); x.sum += m.avg; x.n++; b.set(k, x); });
  const byType = {}; arr.forEach((m) => Object.entries(m.byType || {}).forEach(([k, v]) => { byType[k] = Math.max(byType[k] || 0, v); }));
  return { range: rg.key, now: inflight.size, series: [...b.values()].map((x) => ({ t: x.t, max: x.max, avg: +(x.sum / x.n).toFixed(2) })), peak: Math.max(0, ...arr.map((m) => m.max)), byTypePeak: byType, active: [...inflight.values()].map((x) => ({ id: x.id, type: x.type, route: x.route, ageMs: Date.now() - x.ts })) };
}
function csv(r, type) {
  const rg = rangeOf(r), rows = between(rg.from, rg.to).filter((x) => !type || x.type === type).sort((a, b) => a.ts - b.ts);
  const esc = (v) => { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  const head = ['time_utc', 'id', 'type', 'route', 'status', 'ms', 'lang', 'visitor', 'model_calls', 'model_ms', 'tokens_in', 'tokens_out', 'cost_usd', 'steps', 'error', 'input_text'];
  return [head.join(',')].concat(rows.map((x) => [new Date(x.ts).toISOString(), x.id, x.type, x.route, x.status, x.ms, x.lang, x.visitor, x.model && x.model.count, x.model && x.model.ms, x.model && x.model.tokensIn, x.model && x.model.tokensOut, x.model && x.model.cost, (x.steps || []).length, x.error, x.input && (x.input.text || x.input.q)].map(esc).join(','))).join('\n');
}

// ---- सेटिंग, रखरखाव, ऑडिट ----
const getSettings = () => ({ ...settings });
function saveSettings(p) { if (typeof p.redact === 'boolean') settings.redact = p.redact; if (Number.isFinite(p.retentionDays)) settings.retentionDays = Math.max(1, Math.min(365, Math.round(p.retentionDays))); fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings)); return getSettings(); }
function purge(days) {
  const cutoff = Date.now() - (days || settings.retentionDays) * 864e5; let n = 0;
  fs.readdirSync(DIR).forEach((f) => { const m = /^(\d{4}-\d{2}-\d{2})\.jsonl$/.exec(f); if (m && new Date(m[1] + 'T23:59:59Z').getTime() < cutoff) { try { fs.unlinkSync(path.join(DIR, f)); cache.delete(m[1]); n++; } catch (e) { /* ignore */ } } });
  const keep = minutes.filter((m) => m.t >= cutoff); minutes.length = 0; keep.forEach((m) => minutes.push(m)); try { fs.writeFileSync(MIN_FILE, keep.map((m) => JSON.stringify(m)).join('\n') + (keep.length ? '\n' : '')); } catch (e) { /* ignore */ }
  return n;
}
function purgeAll() { let n = 0; fs.readdirSync(DIR).forEach((f) => { if (/^\d{4}-\d{2}-\d{2}\.jsonl$/.test(f)) { try { fs.unlinkSync(path.join(DIR, f)); n++; } catch (e) { /* ignore */ } } }); cache.clear(); ring.length = 0; return n; }
function audit(event, detail) { try { fs.appendFileSync(path.join(DIR, 'audit.jsonl'), JSON.stringify({ ts: Date.now(), event, ...detail }) + '\n'); } catch (e) { /* ignore */ } }
function auditList(n) { try { return fs.readFileSync(path.join(DIR, 'audit.jsonl'), 'utf8').split('\n').filter(Boolean).slice(-(n || 100)).reverse().map((l) => JSON.parse(l)); } catch (e) { return []; } }
purge(); setInterval(() => purge(), 6 * 3600 * 1000).unref();

module.exports = { sensitive, records, wrap, current, setIO, step, timed, model, fail, list, get, prompt, overview, analytics, concurrency, csv, getSettings, saveSettings, purge, purgeAll, audit, auditList, DIR, SECRET };
