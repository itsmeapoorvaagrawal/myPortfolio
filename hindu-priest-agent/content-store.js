// व्यवस्थापक द्वारा जोड़ी या बदली गई सामग्री (आरती, भजन, मंत्र, पूजा): draft -> प्रकाशित (क्रमांकित संस्करण) -> वापसी।
// मूल (कोड वाली) सूचियाँ कभी नहीं बदलतीं; प्रकाशित overlay उन पर चढ़ती है (public/content-merge.js)। फ़ाइलें .content/ में (gitignored):
//   draft.json, published.json (सूचक), versions/N.json, last-good.json, previous.json, uploads/<प्रकार>/<id>.<ext> (प्रकाशन से पहले की ऑडियो/चित्र)
'use strict';
const fs = require('fs'), path = require('path');
const POOJAS = require('./public/poojas.js'), MANTRAS = require('./public/mantras.js'), AARTIS = require('./public/aartis.js'), AUDIOKEY = require('./public/audiokey.js');
const DIR = path.join(__dirname, '.content'), VDIR = path.join(DIR, 'versions'), UP = path.join(DIR, 'uploads'), PUB = path.join(__dirname, 'public');
['versions', 'uploads/aarti', 'uploads/mantra', 'uploads/cover'].forEach((d) => fs.mkdirSync(path.join(DIR, d), { recursive: true }));
const rd = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const wr = (f, o) => { const t = f + '.tmp'; fs.writeFileSync(t, JSON.stringify(o)); fs.renameSync(t, f); };
const vfile = (n) => path.join(VDIR, n + '.json');
const EMPTY = () => ({ aarti: {}, mantra: {}, mantraCats: {}, pooja: {} });
const norm = (o) => Object.assign(EMPTY(), o || {});
const clone = (o) => JSON.parse(JSON.stringify(o));
const hooks = []; const onChange = (fn) => hooks.push(fn);
let pub = null, source = 'none';
const valid = (r) => r && Number.isInteger(r.version) && r.overlay && typeof r.overlay === 'object';
function loadPub() {
  const p = rd(path.join(DIR, 'published.json')); let r = p && p.version ? rd(vfile(p.version)) : null;
  if (valid(r)) { pub = r; source = 'version'; return pub; }
  if (p && p.version) console.error('content-store: published version', p.version, 'unreadable; using last-good copy');
  r = rd(path.join(DIR, 'last-good.json')); if (valid(r)) { pub = r; source = 'last-good'; return pub; }
  pub = null; source = 'none'; return null;
}
const published = () => (pub === null ? loadPub() : pub);
const overlay = () => norm(published() && published().overlay);
const health = () => { published(); return { source }; };
function previous() { const r = rd(path.join(DIR, 'previous.json')); return valid(r) ? { version: r.version, ts: r.ts, note: r.note, by: r.by } : null; }
const draft = () => rd(path.join(DIR, 'draft.json'));
const who = (x) => String(x || 'admin').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 40) || 'admin';
function versions() { return fs.readdirSync(VDIR).map((f) => rd(path.join(VDIR, f))).filter(Boolean).map((v) => ({ version: v.version, ts: v.ts, note: v.note, by: v.by, from: v.from, changes: v.changes })).sort((a, b) => b.version - a.version); }
const getVersion = (n) => rd(vfile(n));
// ---- मूल सूचियों पर overlay लगाना (जगह पर, ताकि सर्वर के बाकी हिस्से वही सरणी देखें) ----
function applyAll(ov) { ov = norm(ov); POOJAS.__apply(ov); MANTRAS.__apply(ov); AARTIS.__apply(ov); hooks.forEach((f) => { try { f(); } catch (e) { console.error('content hook:', e.message); } }); }
function init() { applyAll(overlay()); }
// ---- जाँच और सफ़ाई ----
const S = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f<>]/g, '').trim().slice(0, n);
const SL = (a, n, m) => (Array.isArray(a) ? a : []).map((x) => S(x, m)).filter(Boolean).slice(0, n);
const ID = /^[a-z0-9][a-z0-9.-]{1,60}$/;
const LANGS = ['mr', 'gu', 'ta', 'te'];
function cleanTr(tr, fields) { const out = {}; LANGS.forEach((l) => { const t = tr && tr[l]; if (!t || typeof t !== 'object') return; const o = { ok: !!t.ok }; Object.keys(fields).forEach((f) => { const spec = fields[f]; if (spec === 'str') { if (t[f] != null) o[f] = S(t[f], 800); } else if (spec === 'arr') { if (Array.isArray(t[f])) o[f] = t[f].map((x) => S(x, 400)).slice(0, 40); } else if (spec === 'steps') { if (Array.isArray(t[f])) o[f] = t[f].slice(0, 80).map((x) => ({ title: S(x && x.title, 120), instruction: S(x && x.instruction, 800), meaning: S(x && x.meaning, 800) })); } }); out[l] = o; }); return out; }
function cleanAudio(a) { if (!a || typeof a !== 'object') return undefined; const ext = String(a.ext || '').toLowerCase(); if (!/^(mp3|m4a|ogg|wav|aac)$/.test(ext)) return undefined; return { ext, size: Math.max(0, Math.min(2e7, +a.size || 0)), ts: +a.ts || 0 }; }
function sanitize(kind, it, existing) {
  const errors = []; if (!it || typeof it !== 'object') return { errors: ['missing'] };
  const id = S(it.id, 62).toLowerCase(); if (!ID.test(id)) errors.push('ID: use small English letters, digits and - (2 to 60 characters)');
  const out = { id, rights: !!it.rights, by: it.by ? S(it.by, 40) : undefined };
  if (kind === 'aarti' || kind === 'bhajan') {
    out.kind = kind; out.title = S(it.title, 90); if (!out.title) errors.push('Title is required');
    out.deity = S(it.deity, 30); if (!AARTIS.DEITIES[out.deity]) errors.push('Choose a deity from the list');
    out.verses = (Array.isArray(it.verses) ? it.verses : []).map((v) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f<>]/g, '').replace(/[ \t]+\n/g, '\n').trim().slice(0, 1200)).filter(Boolean).slice(0, 60);
    if (!out.verses.length) errors.push('Add at least one verse');
    if (it.credit) out.credit = S(it.credit, 90); if (it.refrain) out.refrain = S(it.refrain, 300); if (kind === 'bhajan' && it.dhun) out.dhun = true;
    const au = cleanAudio(it.audio); if (au) out.audio = au; if (it.cover && /^[a-z0-9-]+\.(jpg|png)$/.test(String(it.cover))) out.cover = String(it.cover);
    out.tr = cleanTr(it.tr, { title: 'str' });
  } else if (kind === 'mantra') {
    out.title = S(it.title, 120); if (!out.title) errors.push('Title is required');
    out.deity = S(it.deity, 30).toLowerCase(); out.text = String(it.text == null ? '' : it.text).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f<>]/g, '').trim().slice(0, 3000); if (!out.text) errors.push('Mantra text is required'); else if (!/[ऀ-ॿ]/.test(out.text)) errors.push('Mantra text should be in Devanagari');
    out.meaning = S(it.meaning, 1500); out.use = S(it.use, 500); out.repeat = Math.max(1, Math.min(1008, parseInt(it.repeat, 10) || 11)); out.japa = it.japa !== false;
    const au = cleanAudio(it.audio); if (au) out.audio = au; out.tr = cleanTr(it.tr, { title: 'str', meaning: 'str', use: 'str' });
    if (existing && existing.id && !out.id) out.id = existing.id;
  } else if (kind === 'pooja') {
    out.name = S(it.name, 90); if (!out.name) errors.push('Pooja name is required'); out.icon = S(it.icon, 6) || '🪔'; out.desc = S(it.desc, 300); out.benefit = S(it.benefit, 500);
    out.samagri = SL(it.samagri, 60, 160); out.prep = SL(it.prep, 30, 240); out.do = SL(it.do, 30, 240); out.dont = SL(it.dont, 30, 240);
    if (!out.samagri.length) errors.push('Add at least one samagri item');
    out.steps = (Array.isArray(it.steps) ? it.steps : []).slice(0, 80).map((st) => { const s = { title: S(st && st.title, 120), instruction: S(st && st.instruction, 800), sloka: String((st && st.sloka) == null ? '' : st.sloka).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f<>]/g, '').trim().slice(0, 3000), meaning: S(st && st.meaning, 1200) }; if (st && st.echo) s.echo = S(st.echo, 300); if (st && st.optional) s.optional = true; if (st && Number.isFinite(+st.act) && st.act !== '' && st.act !== null) s.act = Math.max(0, Math.min(120, +st.act)); if (st && Number.isFinite(+st.wait) && st.wait !== '' && st.wait !== null) s.wait = Math.max(0, Math.min(120000, +st.wait)); return s; }).filter((s) => s.title || s.instruction || s.sloka);
    if (!out.steps.length) errors.push('Add at least one step'); out.steps.forEach((s, i) => { if (!s.title) errors.push('Step ' + (i + 1) + ': title is required'); });
    out.tr = cleanTr(it.tr, { name: 'str', desc: 'str', benefit: 'str', samagri: 'arr', prep: 'arr', do: 'arr', dont: 'arr', steps: 'steps' });
  } else errors.push('Unknown kind');
  Object.keys(out).forEach((k) => out[k] === undefined && delete out[k]);
  return { item: out, errors };
}
// ---- draft ----
const bucket = (kind) => (kind === 'bhajan' ? 'aarti' : kind);
function draftOverlay() { const d = draft(); return norm(d ? d.overlay : overlay()); }
function saveDraftOverlay(ov, by) {
  ov = norm(ov); if (!diff(overlay(), ov).length) { discardDraft(); return null; }
  const d = { overlay: ov, updated: Date.now(), by: who(by) }; wr(path.join(DIR, 'draft.json'), d); return d;
}
function setItem(kind, item, by) {
  const r = sanitize(kind, item); if (r.errors.length) return { errors: r.errors };
  const ov = clone(draftOverlay()), b = bucket(kind); r.item.by = who(by); ov[b][r.item.id] = r.item;
  if (kind === 'mantra' && r.item.deity && !MANTRAS.find(r.item.deity) && !(ov.mantraCats && ov.mantraCats[r.item.deity])) return { errors: ['Choose a category'] };
  saveDraftOverlay(ov, by); return { item: r.item };
}
function removeItem(kind, id, by) { const ov = clone(draftOverlay()), b = bucket(kind), base = baseHas(kind, id); if (base || (overlay()[b] && overlay()[b][id])) ov[b][id] = { id, _removed: true, by: who(by) }; else delete ov[b][id]; saveDraftOverlay(ov, by); }
function revertItem(kind, id, by) { const ov = clone(draftOverlay()); delete ov[bucket(kind)][id]; saveDraftOverlay(ov, by); }
function setCategory(cat, by) { const id = S(cat && cat.id, 30).toLowerCase(), name = S(cat && cat.name, 60); if (!/^[a-z0-9-]{2,30}$/.test(id) || !name) return { errors: ['Category needs a name and a short English id'] }; const ov = clone(draftOverlay()); ov.mantraCats[id] = { id, name, icon: S(cat.icon, 6) || '📿' }; saveDraftOverlay(ov, by); return { ok: true }; }
function discardDraft() { try { fs.unlinkSync(path.join(DIR, 'draft.json')); } catch (e) { /* none */ } }
// मूल (कोड वाली) सूची में है?
let BASE_IDS = null;
function baseSets() { if (BASE_IDS) return BASE_IDS; applyBase(); return BASE_IDS; }
function applyBase() { const cur = overlay(); POOJAS.__apply(null); MANTRAS.__apply(null); AARTIS.__apply(null); BASE_IDS = { pooja: new Set(POOJAS.map((p) => p.id)), aarti: new Set(AARTIS.LIST.map((x) => x.id)), mantra: new Set(MANTRAS.flatMap((d) => d.items.map((i) => i.id))), cats: new Set(MANTRAS.map((d) => d.id)), locked: new Set(POOJAS.filter((p) => p.fromKB).map((p) => p.id)) }; POOJAS.__apply(cur); MANTRAS.__apply(cur); AARTIS.__apply(cur); }
const baseHas = (kind, id) => baseSets()[bucket(kind)].has(id);
const isLocked = (kind, id) => kind === 'pooja' && baseSets().locked.has(id);
// ---- अंतर ----
function titleOf(b, it) { return it && (it.title || it.name || it.id) || ''; }
function diff(a, b) {
  a = norm(a); b = norm(b); const out = [];
  ['aarti', 'mantra', 'pooja', 'mantraCats'].forEach((k) => { new Set([...Object.keys(a[k] || {}), ...Object.keys(b[k] || {})]).forEach((id) => {
    const x = a[k][id], y = b[k][id], sx = JSON.stringify(x || null), sy = JSON.stringify(y || null); if (sx === sy) return;
    const kind = k === 'aarti' ? ((y || x).kind === 'bhajan' ? 'bhajan' : 'aarti') : k === 'mantraCats' ? 'category' : k;
    if (!x) out.push({ kind, id, title: titleOf(k, y), change: y._removed ? 'hidden' : 'added', fields: [] });
    else if (!y) out.push({ kind, id, title: titleOf(k, x), change: 'reverted to built-in', fields: [] });
    else if (y._removed) out.push({ kind, id, title: titleOf(k, x), change: 'hidden', fields: [] });
    else out.push({ kind, id, title: titleOf(k, y), change: 'changed', fields: [...new Set([...Object.keys(x), ...Object.keys(y)])].filter((f) => !['by', 'tr'].includes(f) && JSON.stringify(x[f]) !== JSON.stringify(y[f])) });
  }); });
  return out;
}
// ---- प्रकाशन ----
const AUDIO_EXT = ['mp3', 'm4a', 'ogg', 'wav', 'aac'];
function stagedPath(kind, id, ext) { return path.join(UP, kind === 'mantra' ? 'mantra' : 'aarti', id + '.' + ext); }
function coverPath(id, ext) { return path.join(UP, 'cover', id + '.' + ext); }
function publishAssets(ov) {   // staged ऑडियो/चित्र को असली जगह रखना
  Object.values(ov.aarti || {}).forEach((it) => {
    if (it._removed) return; const dir = path.join(PUB, 'audio', 'aarti');
    if (it.audio && it.audio.ext && fs.existsSync(stagedPath('aarti', it.id, it.audio.ext))) { fs.mkdirSync(dir, { recursive: true }); AUDIO_EXT.forEach((e) => { if (e !== it.audio.ext) try { fs.unlinkSync(path.join(dir, it.id + '.' + e)); } catch (x) { /* none */ } }); fs.copyFileSync(stagedPath('aarti', it.id, it.audio.ext), path.join(dir, it.id + '.' + it.audio.ext)); }
    if (it.cover) { const ext = it.cover.split('.').pop(), cp = coverPath(it.id, ext); if (fs.existsSync(cp)) { const d2 = path.join(PUB, 'img', 'uploads'); fs.mkdirSync(d2, { recursive: true }); fs.copyFileSync(cp, path.join(d2, it.id + '.' + ext)); } }
  });
  const mf = path.join(PUB, 'audio', 'uploads', 'manifest.json'); let man = rd(mf) || {}, changed = false;
  Object.values(ov.mantra || {}).forEach((it) => {
    if (it._removed || !it.audio || !it.audio.ext) return; const sp = stagedPath('mantra', it.id, it.audio.ext); if (!fs.existsSync(sp)) return;
    const key = AUDIOKEY.key(it.text), fn = key + '.' + it.audio.ext; fs.mkdirSync(path.dirname(mf), { recursive: true }); fs.copyFileSync(sp, path.join(path.dirname(mf), fn)); man[key] = 'uploads/' + fn; changed = true;
  });
  if (changed) wr(mf, man);
}
function writeVersion(ov, note, by, from) {
  const vs = versions(), n = (vs[0] ? vs[0].version : 0) + 1, prev = published(), changes = diff(prev && prev.overlay, ov);
  const rec = { version: n, ts: Date.now(), note: S(note, 200), by: who(by), from: from || null, changes: changes.length, detail: changes.slice(0, 300), overlay: ov };
  if (prev) wr(path.join(DIR, 'previous.json'), prev);
  publishAssets(ov); wr(vfile(n), rec); wr(path.join(DIR, 'published.json'), { version: n, ts: rec.ts }); wr(path.join(DIR, 'last-good.json'), rec); pub = rec; source = 'version';
  applyAll(ov); return rec;
}
function publish(note, by) {
  const d = draft(); if (!d) return { error: 'no_draft' }; const ov = norm(d.overlay), cur = overlay();
  const missing = diff(cur, ov).filter((c) => c.change !== 'hidden' && c.change !== 'reverted to built-in' && c.kind !== 'category').filter((c) => { const it = ov[c.kind === 'bhajan' ? 'aarti' : c.kind][c.id]; return it && !it.rights; });
  if (missing.length) return { error: 'rights', items: missing.map((m) => m.title || m.id) };
  const rec = writeVersion(ov, note, by); rec.draftBy = d.by; discardDraft(); return { rec };
}
function rollback(version, note, by) { const v = rd(vfile(version)); if (!valid(v)) return null; return writeVersion(norm(v.overlay), note || ('Rolled back to v' + version), by, version); }
// ---- अपलोड ----
function magicOk(ext, b) {
  const s4 = b.slice(0, 4).toString('latin1'), s3 = b.slice(0, 3).toString('latin1');
  if (ext === 'mp3') return s3 === 'ID3' || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0); if (ext === 'm4a') return b.slice(4, 8).toString('latin1') === 'ftyp'; if (ext === 'ogg') return s4 === 'OggS'; if (ext === 'wav') return s4 === 'RIFF'; if (ext === 'aac') return (b[0] === 0xff && (b[1] & 0xf0) === 0xf0) || s3 === 'ID3';
  if (ext === 'jpg') return b[0] === 0xff && b[1] === 0xd8; if (ext === 'png') return s4 === '\x89PNG'; return false;
}
function saveUpload(kind, id, ext, buf) {
  ext = String(ext || '').toLowerCase(); id = String(id || '').toLowerCase(); if (!ID.test(id)) return { error: 'bad_id' };
  if (kind === 'cover') { if (!/^(jpg|png)$/.test(ext)) return { error: 'bad_type' }; if (buf.length > 3e6) return { error: 'too_big' }; if (!magicOk(ext, buf)) return { error: 'bad_file' }; fs.writeFileSync(coverPath(id, ext), buf); return { ext, size: buf.length, name: id + '.' + ext }; }
  if (!['aarti', 'mantra'].includes(kind) || !AUDIO_EXT.includes(ext)) return { error: 'bad_type' }; if (buf.length > 15e6) return { error: 'too_big' }; if (!magicOk(ext, buf)) return { error: 'bad_file' };
  AUDIO_EXT.forEach((e) => { if (e !== ext) try { fs.unlinkSync(stagedPath(kind, id, e)); } catch (x) { /* none */ } }); fs.writeFileSync(stagedPath(kind, id, ext), buf); return { ext, size: buf.length, ts: Date.now() };
}
const stagedFile = (kind, id, ext) => { const f = kind === 'cover' ? coverPath(id, ext) : stagedPath(kind, id, ext); return fs.existsSync(f) ? f : null; };
// admin सूची-दृश्य: मूल + प्रकाशित + draft मिलाकर
function listFor(kind) {
  baseSets(); const b = bucket(kind), pubOv = overlay(), dr = draft(), dov = norm(dr ? dr.overlay : pubOv), ids = new Set([...Object.keys(pubOv[b] || {}), ...Object.keys(dov[b] || {})]);
  const merged = []; let baseList = [];
  if (kind === 'aarti' || kind === 'bhajan') { AARTIS.__apply(null); baseList = AARTIS.LIST.map((x) => ({ id: x.id, title: x.title, kind: x.kind, deity: x.deity })); AARTIS.__apply(overlay()); baseList.forEach((x) => ids.add(x.id)); }
  if (kind === 'mantra') { MANTRAS.__apply(null); MANTRAS.forEach((d) => d.items.forEach((i) => baseList.push({ id: i.id, title: i.title, deity: d.id }))); MANTRAS.__apply(overlay()); baseList.forEach((x) => ids.add(x.id)); }
  if (kind === 'pooja') { POOJAS.__apply(null); baseList = POOJAS.map((p) => ({ id: p.id, title: p.name, icon: p.icon, steps: p.steps.length, fromKB: !!p.fromKB })); POOJAS.__apply(overlay()); baseList.forEach((x) => ids.add(x.id)); }
  const bm = {}; baseList.forEach((x) => { bm[x.id] = x; });
  ids.forEach((id) => {
    const bs = bm[id], po = (pubOv[b] || {})[id], dr2 = (dov[b] || {})[id], cur = dr2 || po; const ent = cur && !cur._removed ? cur : null;
    const itemKind = (ent && ent.kind) || (bs && bs.kind) || null; if ((kind === 'aarti' || kind === 'bhajan') && (itemKind || 'aarti') !== kind) return;
    const inDraft = JSON.stringify(dr2 || null) !== JSON.stringify(po || null);
    let status = bs ? (cur ? (cur._removed ? 'hidden' : 'edited') : 'built-in') : (cur && cur._removed ? 'hidden' : (po ? 'live' : 'new'));
    if (!bs && cur && cur._removed && !po) return;
    merged.push({ id, title: ent ? (ent.title || ent.name || id) : (bs ? bs.title : id), deity: ent ? ent.deity : bs && bs.deity, icon: ent ? ent.icon : bs && bs.icon, steps: ent ? (ent.steps ? ent.steps.length : undefined) : bs && bs.steps, status, draft: inDraft, hasAudio: !!(ent && ent.audio), locked: isLocked(kind, id), builtin: !!bs });
  });
  return merged.sort((x, y) => String(x.deity || '').localeCompare(String(y.deity || '')) || String(x.title).localeCompare(String(y.title)));
}
function getItem(kind, id) {   // संपादक के लिए: draft में हो तो वह, वरना प्रकाशित, वरना मूल
  baseSets(); const b = bucket(kind), dr = draft(), src = (dr ? norm(dr.overlay) : overlay())[b][id];
  if (src && !src._removed) return { item: clone(src), source: dr && JSON.stringify(src) !== JSON.stringify(overlay()[b][id] || null) ? 'draft' : 'published', builtin: baseHas(kind, id), locked: isLocked(kind, id) };
  let it = null; const cur = overlay();
  POOJAS.__apply(null); MANTRAS.__apply(null); AARTIS.__apply(null);
  if (kind === 'pooja') it = clone(POOJAS.find((p) => p.id === id) || null);
  else if (kind === 'mantra') { const m = MANTRAS.findItem(id); it = m ? Object.assign(clone(m.item), { deity: m.deity.id }) : null; }
  else it = clone(AARTIS.LIST.find((x) => x.id === id) || null);
  POOJAS.__apply(cur); MANTRAS.__apply(cur); AARTIS.__apply(cur);
  return it ? { item: it, source: 'builtin', builtin: true, locked: isLocked(kind, id) } : null;
}
const meta = () => ({ deities: AARTIS.DEITIES, cats: MANTRAS.map((d) => ({ id: d.id, name: d.name, icon: d.icon })) });
module.exports = { init, onChange, overlay, published, draft, previous, health, who, versions, getVersion, diff, setItem, removeItem, revertItem, setCategory, discardDraft, publish, rollback, saveUpload, stagedFile, listFor, getItem, meta, sanitize, draftOverlay, magicOk, DIR };
