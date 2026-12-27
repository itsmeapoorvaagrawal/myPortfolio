// /admin/api/content/*: आरती, भजन, मंत्र, पूजा की सामग्री का संपादन (draft -> प्रकाशन -> वापसी)। admin-api.js से बुलाया जाता है; सत्र और CSRF वहीं जाँचे जा चुके होते हैं।
'use strict';
const CS = require('./content-store.js'), OBS = require('./obs.js'), PREVIEW = require('./content-preview.js');
const KINDS = ['aarti', 'bhajan', 'mantra', 'pooja'];
let hooks = { translate: null };
const setHooks = (h) => { hooks = Object.assign(hooks, h); };
const send = (res, code, obj, headers) => { res.writeHead(code, Object.assign({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }, headers || {})); res.end(JSON.stringify(obj)); };
async function body(req) { let b = ''; for await (const c of req) { b += c; if (b.length > 400000) throw new Error('too large'); } try { return b ? JSON.parse(b) : {}; } catch (e) { return {}; } }
async function raw(req, max) { const parts = []; let n = 0; for await (const c of req) { n += c.length; if (n > max) throw new Error('too large'); parts.push(c); } return Buffer.concat(parts); }
const num = (v, d) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : d; };
function state() {
  const p = CS.published(), d = CS.draft();
  return { published: p ? { version: p.version, ts: p.ts, note: p.note, by: p.by } : { version: 0 }, draft: d ? { updated: d.updated, by: d.by, changes: CS.diff(CS.overlay(), d.overlay) } : null, versions: CS.versions().slice(0, 50), previous: CS.previous(), health: CS.health(), meta: CS.meta() };
}
async function handle(req, res, p, q, s) {   // True लौटाता है यदि अनुरोध यहीं निपटा
  if (!p.startsWith('content/')) return false;
  const act = p.slice(8), post = req.method === 'POST', kind = q.get('kind') || '';
  if (act === 'state' && !post) return send(res, 200, state()), true;
  if (act === 'list' && !post) return KINDS.includes(kind) ? (send(res, 200, { items: CS.listFor(kind) }), true) : (send(res, 400, { error: 'kind' }), true);
  if (act === 'item' && !post) { const r = KINDS.includes(kind) && CS.getItem(kind, q.get('id') || ''); return r ? send(res, 200, r) : send(res, 404, { error: 'not_found' }), true; }
  if (act.startsWith('version/') && !post) { const v = CS.getVersion(num(act.slice(8), 0)); return v ? send(res, 200, { version: v.version, ts: v.ts, by: v.by, note: v.note, from: v.from, detail: v.detail || [] }) : send(res, 404, { error: 'not_found' }), true; }
  if (act === 'staged' && !post) { const f = CS.stagedFile(kind, q.get('id') || '', q.get('ext') || ''); if (!f) return send(res, 404, { error: 'not_found' }), true; const fs = require('fs'), st = fs.statSync(f); res.writeHead(200, { 'content-type': { mp3: 'audio/mpeg', m4a: 'audio/mp4', ogg: 'audio/ogg', wav: 'audio/wav', aac: 'audio/aac', jpg: 'image/jpeg', png: 'image/png' }[q.get('ext')] || 'application/octet-stream', 'content-length': st.size, 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(res); return true; }
  if (!post) return false;
  const by = (b) => CS.who(b && b.by);
  if (act === 'save') { const b = await body(req), k = KINDS.includes(b.kind) ? b.kind : ''; if (!k) return send(res, 400, { error: 'kind' }), true; const r = CS.setItem(k, b.item, by(b)); if (r.errors) return send(res, 422, { errors: r.errors }), true; OBS.audit('content_save', { ip: s.ip, by: by(b), kind: k, id: r.item.id }); return send(res, 200, { item: r.item, state: state() }), true; }
  if (act === 'remove') { const b = await body(req); if (!KINDS.includes(b.kind)) return send(res, 400, { error: 'kind' }), true; CS.removeItem(b.kind, String(b.id || ''), by(b)); OBS.audit('content_remove', { ip: s.ip, by: by(b), kind: b.kind, id: String(b.id || '') }); return send(res, 200, { state: state() }), true; }
  if (act === 'revert') { const b = await body(req); if (!KINDS.includes(b.kind)) return send(res, 400, { error: 'kind' }), true; CS.revertItem(b.kind, String(b.id || ''), by(b)); OBS.audit('content_revert', { ip: s.ip, by: by(b), kind: b.kind, id: String(b.id || '') }); return send(res, 200, { state: state() }), true; }
  if (act === 'category') { const b = await body(req), r = CS.setCategory(b.cat, by(b)); if (r.errors) return send(res, 422, r), true; OBS.audit('content_category', { ip: s.ip, by: by(b), id: String(b.cat && b.cat.id) }); return send(res, 200, { state: state(), meta: CS.meta() }), true; }
  if (act === 'discard') { const b = await body(req); CS.discardDraft(); OBS.audit('content_discard', { ip: s.ip, by: by(b) }); return send(res, 200, { state: state() }), true; }
  if (act === 'publish') { const b = await body(req), r = CS.publish(b.note, by(b)); if (r.error === 'no_draft') return send(res, 400, { error: 'no_draft' }), true; if (r.error === 'rights') return send(res, 422, { errors: ['Tick "I have the right to publish this" on: ' + r.items.join(', ')] }), true; OBS.audit('content_publish', { ip: s.ip, by: by(b), version: r.rec.version, note: r.rec.note, changes: r.rec.detail.slice(0, 40) }); return send(res, 200, { state: state() }), true; }
  if (act === 'rollback') { const b = await body(req), r = CS.rollback(num(b.version, 0), b.note, by(b)); if (!r) return send(res, 404, { error: 'not_found' }), true; OBS.audit('content_rollback', { ip: s.ip, by: by(b), to: num(b.version, 0), version: r.version }); return send(res, 200, { state: state() }), true; }
  if (act === 'preview') { const b = await body(req); res.setHeader('set-cookie', b.on === false ? PREVIEW.off() : PREVIEW.cookie(30, process.env.TRUST_PROXY === '1')); return send(res, 200, { ok: true }), true; }
  if (act === 'upload') {
    const buf = await raw(req, 16e6), r = CS.saveUpload(q.get('kind'), q.get('id'), q.get('ext'), buf);
    if (r.error) return send(res, r.error === 'too_big' ? 413 : 422, { error: r.error }), true; OBS.audit('content_upload', { ip: s.ip, by: CS.who(q.get('by')), kind: q.get('kind'), id: q.get('id'), bytes: buf.length }); return send(res, 200, r), true;
  }
  if (act === 'translate') {
    const b = await body(req); if (!hooks.translate) return send(res, 501, { error: 'no_translator' }), true;
    const cur = CS.getItem(b.kind, String(b.id || '')); if (!cur) return send(res, 404, { error: 'not_found' }), true;
    try { const tr = await hooks.translate(b.kind, cur.item); const it = Object.assign({}, cur.item, { tr }); const r = CS.setItem(b.kind, it, by(b)); if (r.errors) return send(res, 422, { errors: r.errors }), true; OBS.audit('content_translate', { ip: s.ip, by: by(b), kind: b.kind, id: String(b.id) }); return send(res, 200, { item: r.item, state: state() }), true; }
    catch (e) { return send(res, 502, { error: 'translate_failed', detail: String(e.message).slice(0, 120) }), true; }
  }
  if (act === 'approve') { const b = await body(req), cur = CS.getItem(b.kind, String(b.id || '')); if (!cur) return send(res, 404, { error: 'not_found' }), true; const tr = JSON.parse(JSON.stringify(cur.item.tr || {})); Object.keys(tr).forEach((l) => { tr[l].ok = b.approve !== false; }); const r = CS.setItem(b.kind, Object.assign({}, cur.item, { tr }), by(b)); if (r.errors) return send(res, 422, { errors: r.errors }), true; OBS.audit('content_translations_' + (b.approve === false ? 'unapproved' : 'approved'), { ip: s.ip, by: by(b), kind: b.kind, id: String(b.id) }); return send(res, 200, { item: r.item, state: state() }), true; }
  return send(res, 404, { error: 'not_found' }), true;
}
module.exports = { handle, setHooks };
