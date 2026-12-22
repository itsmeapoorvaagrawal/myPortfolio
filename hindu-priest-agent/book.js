// विधि-ग्रंथ में खोज (सर्वर-पक्ष): knowledge-src/kb.json हो तो ही चलता है; वरना सब कुछ चुपचाप बंद।
// रैंकिंग: BM25 (शब्द + 3-ग्राम) → मंत्र-अंश को उनके खंड में मिलाना → शीर्षक/शीर्ष-पथ मेल पर बढ़त → सर्वश्रेष्ठ k खंड।
const fs = require('fs'), path = require('path');
const RAG = require('./public/rag.js');
const HING = require('./hinglish.js');
const FILE = path.join(__dirname, 'knowledge-src', 'kb.json');

// प्रचलित पर्यायवाची: प्रश्न के शब्द को पुस्तक के शब्द से जोड़ना
const SYN = [
  ['संध्या', 'संध्योपासन'], ['पूजा', 'पूजन'], ['स्नान', 'नहाना'], ['तिलक', 'त्रिपुण्ड्र'], ['गायत्री', 'सावित्री'],
  ['तर्पण', 'जलांजलि'], ['जनेऊ', 'यज्ञोपवीत'], ['माला', 'करमाला'], ['जाप', 'जप'], ['कुश', 'दर्भ'], ['पितर', 'पितृ'], ['अर्घ्य', 'अर्घ'], ['ब्रह्मा', 'ब्रह्म'], ['माला गिर', 'माला गिर जाय'],
];
const expand = (q) => { let s = q; for (const g of SYN) if (g.some((w) => q.includes(w))) s += ' ' + g.join(' '); return s; };

let lastExpanded = '';
let KB = null, index = null, byId = new Map();
try {
  KB = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  KB.chunks.forEach((c) => byId.set(c.id, c));
  // notes (पाद-टिप्पणी) अलग से, कम वज़न पर: text में नहीं, इसलिए शीर्षक + मूल पाठ ही अनुक्रमित; notes केवल उत्तर में साथ जाएँगे
  index = RAG.build(KB.chunks.map((c) => ({ ...c, title: [c.title, c.crumb, c.topics || ''].join(' '), text: c.text })));
} catch (e) { KB = null; }

// ---- सार (बिना मॉडल): प्रश्न से सबसे मेल खाते वाक्य चुनना, मंत्र और पाद-टिप्पणी के अंक हटाकर, विभक्ति अलग करके ----
const vocab = new Map();   // पुस्तक में हर शब्द कितनी बार आया; चिपकी विभक्ति (जपकी → जप की) अलग करने के लिए
if (KB) KB.chunks.filter((c) => c.kind === 'vidhi').forEach((c) => (c.text.match(/[\u0900-\u097F]+/g) || []).forEach((w) => vocab.set(w, (vocab.get(w) || 0) + 1)));
const POSTS = ['का', 'की', 'के', 'को', 'से', 'में', 'पर', 'ने', 'तक'].sort((a, b) => b.length - a.length);
function splitPost(word) {
  for (const p of POSTS) if (word.length - p.length >= 3 && word.endsWith(p)) { const stem = word.slice(0, -p.length); if ((vocab.get(stem) || 0) >= 2 && (vocab.get(word) || 0) <= (vocab.get(stem) || 0)) return stem + ' ' + p; }
  return word;
}
const modernise = (s) => s.replace(/[\u0900-\u097F]+/g, splitPost).replace(/[¹²³⁴⁵⁶⁷⁸⁹⁰]+/g, '').replace(/(?<=[।?!.])[०-९]+/g, '').replace(/\s+/g, ' ').trim();
const looksMantra = (l) => /॥/.test(l) || (l.length < 110 && /[।]\s*$/.test(l) && !/(है|हैं|करे|करें|चाहिये|चाहिए|जाय|जाता|होता|होती|तो |और |के |की |का )/.test(l));
function summarize(query, chunk, maxChars = 340) {
  const qw = RAG.tokens(expand(HING.convert(query).output)).filter((t) => t[0] !== '#' && t.length >= 3).map((w) => w.slice(0, Math.max(3, Math.ceil(w.length * 0.7))));
  const lines = chunk.text.split('\n').map((l) => l.trim()).filter((l) => l && !looksMantra(l));
  const sents = lines.join(' ').split(/(?<=[।?!])\s+/).map((s) => s.trim()).filter((s) => s.length >= 18);
  if (!sents.length) return { text: '', sentences: [], mode: 'चुने हुए वाक्य', note: 'इस खंड में केवल मंत्र है; सार के लिए गद्य नहीं' };
  const scored = sents.map((s, i) => { const n = RAG.norm(s); return { s, i, sc: qw.filter((w) => n.includes(w)).length * 2 + (i === 0 ? 1 : 0) + (s.length > 220 ? -1 : 0) }; });
  const pick = []; let len = 0;
  for (const x of [...scored].sort((a, b) => b.sc - a.sc || a.i - b.i)) { if (len + x.s.length > maxChars && pick.length) continue; pick.push(x); len += x.s.length; if (pick.length >= 3) break; }
  pick.sort((a, b) => a.i - b.i);
  return { text: modernise(pick.map((x) => x.s).join(' ')), sentences: pick.map((x) => ({ i: x.i, score: x.sc })), mode: 'चुने हुए वाक्य', note: 'पुस्तक के अपने वाक्य, बिना मॉडल; सरल भाषा या अनुवाद के लिए "AI सार" चालू कीजिए' };
}
const get = (id) => byId.get(id);

const MIN_SCORE = 2.5, MIN_RATIO = 0.2;
// कच्चे अंश-अंकों को खंड-स्तर पर जोड़ना: मंत्र-अंश अपने खंड में मिलते हैं, शीर्षक-मेल पर बढ़त
function aggregate(raw, query) {
  const qn = RAG.norm(query), agg = new Map();
  for (const h of raw) {
    const c = h.chunk, pid = c.kind === 'mantra' ? c.parent : c.id;
    const e = agg.get(pid) || { score: 0, mantras: [], why: h.why, via: [] };
    e.via.push({ id: c.id, kind: c.kind, score: +h.score.toFixed(2) });
    e.score = Math.max(e.score, h.score) + (agg.has(pid) ? 0.25 * Math.min(e.score, h.score) : 0);
    if (c.kind === 'mantra') e.mantras.push(c.text);
    agg.set(pid, e);
  }
  return [...agg].map(([id, e]) => {
    const p = byId.get(id); if (!p) return null;
    const t = RAG.norm(p.title);
    const titleHit = t.split(' ').filter((w) => w.length > 2 && qn.includes(w)).length;
    return { chunk: p, mantras: e.mantras, score: e.score * (1 + 0.15 * Math.min(titleHit, 3)), bm25: +e.score.toFixed(2), titleBoost: titleHit, why: e.why, via: e.via };
  }).filter(Boolean).sort((a, b) => b.score - a.score);
}
// केवल अक्षर-समूह (3-ग्राम) के संयोग से आए परिणाम हटाना: प्रश्न का कोई शब्द (या उसका ≥70% आरंभ) अंश के पाठ में वास्तव में हो
function lexOk(expanded, chunk) {
  const hay = RAG.norm([chunk.title, chunk.crumb, chunk.topics, chunk.text].join(' '));
  return RAG.tokens(expanded).filter((t) => t[0] !== '#' && t.length >= 3).some((w) => hay.includes(w.slice(0, Math.max(3, Math.ceil(w.length * 0.7)))));
}
function search(query, k = 3, explain = false) {
  if (!index) return [];
  query = HING.convert(query).output;
  const raw = RAG.search(index, expand(query), 12, { minScore: MIN_SCORE, minRatio: MIN_RATIO, explain });
  lastExpanded = expand(query);
  return aggregate(raw, query).filter((r) => lexOk(lastExpanded, r.chunk)).slice(0, k);
}
// पूरा ऑडिट: हर उम्मीदवार का अंक और उसके चुने/कटने का कारण (मॉडल के बिना सीधे खोज-परीक्षण के लिए)
function audit(origQuery, k = 5) {
  if (!index) return null;
  const hing = HING.convert(origQuery), query = hing.output;
  const t0 = Date.now(), expanded = expand(query);
  const all = RAG.search(index, expanded, 100000, { minScore: 0, minRatio: 0, explain: true });
  const top = all.length ? all[0].score : 0, cutoff = Math.max(MIN_SCORE, top * MIN_RATIO);
  const passRaw = new Set(all.filter((h) => h.score >= cutoff).slice(0, 12).map((h) => h.chunk.id));
  const rows = aggregate(all, query);
  const considered = rows.map((r, i) => {
    const lex = lexOk(expanded, r.chunk), passed = lex && r.via.some((v) => passRaw.has(v.id));
    return { rank: i + 1, id: r.chunk.id, title: r.chunk.title, crumb: r.chunk.crumb, page: r.chunk.page, score: +r.score.toFixed(2), bm25: r.bm25, titleBoost: r.titleBoost, mantras: r.mantras.length, via: r.via, why: r.why,
      status: !lex ? 'कटा: प्रश्न का कोई शब्द अंश में नहीं (केवल अक्षर-समूह का संयोग)' : passed && i < k ? 'चुना' : passed ? 'कटा: शीर्ष-' + k + ' के बाहर' : 'कटा: अंक सीमा (' + cutoff.toFixed(1) + ') से कम' };
  });
  const results = rows.filter((r) => lexOk(expanded, r.chunk) && r.via.some((v) => passRaw.has(v.id))).slice(0, k);
  return {
    results, considered: considered.slice(0, 25), ms: Date.now() - t0,
    meta: { original: origQuery, hinglish: hing.changed ? hing.tokens : null, query, normalized: RAG.norm(query), expanded, queryTokens: RAG.tokens(expanded).filter((t) => t[0] !== '#').filter((t, i, a) => a.indexOf(t) === i), candidates: all.length, top: +top.toFixed(2), cutoff: +cutoff.toFixed(2), minScore: MIN_SCORE, minRatio: MIN_RATIO, k, chunks: KB.chunks.length },
  };
}
// मॉडल को देने योग्य पाठ: स्रोत/पृष्ठ का नाम नहीं, केवल शीर्षक + सामग्री
function context(query, k = 3, pre) {
  const hits = pre || search(query, k);
  if (!hits.length) return '';
  return hits.map(({ chunk: c }) => `[${c.title}]\n${c.text}${c.notes ? '\n(प्रमाण: ' + c.notes.replace(/\n/g, ' ') + ')' : ''}`).join('\n\n');
}
const lastMeta = () => ({ expanded: lastExpanded, ...(RAG.search.last || {}) });
module.exports = { enabled: !!index, search, audit, summarize, get, modernise, context, lastMeta, size: KB ? KB.chunks.length : 0 };
