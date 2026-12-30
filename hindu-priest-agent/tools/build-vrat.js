// data/vrat/*.json को जाँचकर दो चीज़ें बनाता है:
//   public/poojan-content.json : वेब और भविष्य के नेटिव ऐप का एक ही स्रोत
//   data/vrat-rag.jsonl        : RAG के लिए टुकड़े (हर दस्तावेज़ के हर खंड का एक पंक्ति-टुकड़ा)
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'data', 'vrat'), out = path.join(__dirname, '..', 'public', 'poojan-content.json'), rag = path.join(__dirname, '..', 'data', 'vrat-rag.jsonl');
const items = {}, errs = [], chunks = [];
const KINDS = ['vrat', 'pooja', 'katha-only'];
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
  let d; try { d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch (e) { errs.push(f + ': JSON नहीं'); continue; }
  const id = d.id; if (!id || f !== id + '.json') errs.push(f + ': id फ़ाइल-नाम से मेल नहीं खाता');
  if (d.schema !== 1) errs.push(f + ': schema 1 नहीं'); if (!KINDS.includes(d.kind)) errs.push(f + ': kind ' + KINDS.join('/') + ' में से हो');
  if (d.kind !== 'katha-only' && !(d.meta && d.meta.name && d.meta.cat)) errs.push(f + ': meta.name और meta.cat चाहिए');
  (d.vidhi || []).forEach((s, i) => { if (!s.t || !s.d) errs.push(f + ': vidhi[' + i + '] में t और d चाहिए'); });
  (d.samagri || []).forEach((s, i) => { if (!s.n) errs.push(f + ': samagri[' + i + '] में n चाहिए'); });
  if (d.kind === 'vrat' && !(d.vidhi && d.vidhi.length)) errs.push(f + ': vrat में vidhi चाहिए');
  const k = d.katha, txt = Array.isArray(k) ? k.map((x) => x.t + '\n' + x.hi).join('\n\n') : typeof k === 'string' ? k : k && (k.hi || k.mw);
  if (Array.isArray(k)) k.forEach((x, i) => { if (!x.t || !x.hi) errs.push(f + ': katha[' + i + '] में t और hi चाहिए'); }); else if (d.katha != null && !txt) errs.push(f + ': katha में hi पाठ चाहिए');
  items[id] = d;
  // RAG टुकड़े: हर टुकड़ा अपने में पूरा (नाम, खंड, पाठ) और आधार दस्तावेज़ का संस्करण साथ में
  const m = d.meta || {}, base = { doc: id, name: m.name || id, cat: m.cat || '', version: d.version, updated: d.updated, reviewed: !!d.reviewed, lang: d.lang || 'hi' };
  if (d.vidhi && d.vidhi.length) chunks.push(Object.assign({ id: id + '#vidhi', section: 'vidhi', text: d.vidhi.map((s, i) => (i + 1) + '. ' + s.t + ': ' + s.d).join('\n') }, base));
  if (d.samagri && d.samagri.length) chunks.push(Object.assign({ id: id + '#samagri', section: 'samagri', text: d.samagri.map((s) => s.n + (s.q ? ' (' + s.q + ')' : '')).join(', ') }, base));
  if (d.vidhi_orig) chunks.push(Object.assign({ id: id + '#vidhi-orig', section: 'vidhi-orig', text: d.vidhi_orig }, base));
  if (k && !Array.isArray(k) && k.mw) k.mw.split(/\n\n+|\n/).filter((x) => x.trim()).forEach((para, i) => chunks.push(Object.assign({}, base, { id: id + '#katha-mw-' + (i + 1), section: 'katha', lang: 'mw', text: para.trim() })));
  if (txt) txt.split(/\n\n+/).forEach((para, i) => chunks.push(Object.assign({ id: id + '#katha-' + (i + 1), section: 'katha', text: para.trim() }, base)));
}
if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
fs.writeFileSync(out, JSON.stringify({ schema: 1, built: new Date().toISOString().slice(0, 10), items }, null, 1));
fs.writeFileSync(rag, chunks.map((c) => JSON.stringify(c)).join('\n') + '\n');
console.log(Object.keys(items).length + ' दस्तावेज़ → public/poojan-content.json · ' + chunks.length + ' RAG टुकड़े → data/vrat-rag.jsonl');
