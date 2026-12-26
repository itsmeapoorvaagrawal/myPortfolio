// पूजा की समय-सेटिंग का भंडार: draft -> publish (क्रमांकित संस्करण) -> rollback। ऐप केवल "published" संस्करण पढ़ता है।
// फ़ाइलें .pooja-config/ में (gitignored): draft.json, published.json (सूचक), versions/N.json।
'use strict';
const fs = require('fs'), path = require('path');
const PT = require('./public/pooja-timing.js'), POOJAS = require('./public/poojas.js');
const DIR = path.join(__dirname, '.pooja-config'), VDIR = path.join(DIR, 'versions');
fs.mkdirSync(VDIR, { recursive: true });
const rd = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const wr = (f, o) => { const t = f + '.tmp'; fs.writeFileSync(t, JSON.stringify(o)); fs.renameSync(t, f); };
const vfile = (n) => path.join(VDIR, n + '.json');
const EMPTY = { global: {}, poojas: {} };
let pub = null;   // कैश: {version, ts, note, config}
function loadPub() { const p = rd(path.join(DIR, 'published.json')); pub = p && p.version ? rd(vfile(p.version)) : null; return pub; }
function published() { if (pub === null) loadPub(); return pub; }
function publicConfig() { const p = published(); return p ? { version: p.version, config: p.config } : { version: 0, config: EMPTY }; }
function versions() { return fs.readdirSync(VDIR).map((f) => rd(path.join(VDIR, f))).filter(Boolean).map((v) => ({ version: v.version, ts: v.ts, note: v.note, by: v.by, from: v.from, changes: v.changes })).sort((a, b) => b.version - a.version); }
function draft() { return rd(path.join(DIR, 'draft.json')); }
function saveDraft(cfg) { const s = PT.sanitize(cfg); wr(path.join(DIR, 'draft.json'), { config: s.config, updated: Date.now() }); return { config: s.config, dropped: s.dropped }; }
function discardDraft() { try { fs.unlinkSync(path.join(DIR, 'draft.json')); } catch (e) { /* none */ } }
// दो सेटिंग के बीच बदलाव की सूची (दिखाने और संस्करण के सार के लिए)
function diff(a, b) {
  a = a || EMPTY; b = b || EMPTY; const out = [], name = (id) => (POOJAS.find((p) => p.id === id) || {}).name || id;
  const cmp = (x, y, label) => { new Set([...Object.keys(x || {}), ...Object.keys(y || {})]).forEach((k) => { if (k === 'title') return; if ((x || {})[k] !== (y || {})[k]) out.push({ where: label, key: k, from: (x || {})[k] == null ? null : x[k], to: (y || {})[k] == null ? null : y[k] }); }); };
  cmp(a.global, b.global, 'सब पूजाएँ');
  new Set([...Object.keys(a.poojas || {}), ...Object.keys(b.poojas || {})]).forEach((id) => {
    const x = (a.poojas || {})[id] || {}, y = (b.poojas || {})[id] || {};
    cmp(x.defaults, y.defaults, name(id));
    new Set([...Object.keys(x.steps || {}), ...Object.keys(y.steps || {})]).forEach((n) => cmp((x.steps || {})[n], (y.steps || {})[n], name(id) + ' › चरण ' + n));
  });
  return out;
}
function writeVersion(config, note, by, from) {
  const vs = versions(), n = (vs[0] ? vs[0].version : 0) + 1, prev = published(), changes = diff(prev && prev.config, config);
  const rec = { version: n, ts: Date.now(), note: String(note || '').slice(0, 200), by: by || 'admin', from: from || null, changes: changes.length, config, detail: changes.slice(0, 200) };
  wr(vfile(n), rec); wr(path.join(DIR, 'published.json'), { version: n, ts: rec.ts }); pub = rec; return rec;
}
function publish(note, by) { const d = draft(); if (!d) return null; const rec = writeVersion(PT.sanitize(d.config).config, note, by); discardDraft(); return rec; }
function rollback(version, note, by) { const v = rd(vfile(version)); if (!v) return null; return writeVersion(v.config, note || ('संस्करण ' + version + ' पर वापसी'), by, version); }
function getVersion(n) { return rd(vfile(n)); }
module.exports = { publicConfig, published, draft, saveDraft, discardDraft, publish, rollback, versions, getVersion, diff };
