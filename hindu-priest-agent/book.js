// विधि-ग्रंथ में खोज (सर्वर-पक्ष): knowledge-src/kb.json हो तो ही चलता है; वरना सब कुछ चुपचाप बंद।
// रैंकिंग: BM25 (शब्द + 3-ग्राम) → मंत्र-अंश को उनके खंड में मिलाना → शीर्षक/शीर्ष-पथ मेल पर बढ़त → सर्वश्रेष्ठ k खंड।
const fs = require('fs'), path = require('path');
const RAG = require('./public/rag.js');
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

function search(query, k = 3, explain = false) {
  if (!index) return [];
  const raw = RAG.search(index, expand(query), 12, { minScore: 2.5, minRatio: 0.2, explain });
  const qn = RAG.norm(query);
  const agg = new Map();
  for (const h of raw) {
    const c = h.chunk, pid = c.kind === 'mantra' ? c.parent : c.id;
    const e = agg.get(pid) || { score: 0, mantras: [], why: h.why, via: [] };
    e.via.push({ id: c.id, kind: c.kind, score: +h.score.toFixed(2) });
    e.score = Math.max(e.score, h.score) + (agg.has(pid) ? 0.25 * Math.min(e.score, h.score) : 0);
    if (c.kind === 'mantra') e.mantras.push(c.text);
    agg.set(pid, e);
  }
  lastExpanded = expand(query);
  const out = [...agg].map(([id, e]) => {
    const p = byId.get(id); if (!p) return null;
    const t = RAG.norm(p.title);
    const titleHit = t.split(' ').filter((w) => w.length > 2 && qn.includes(w)).length;
    return { chunk: p, mantras: e.mantras, score: e.score * (1 + 0.15 * Math.min(titleHit, 3)), bm25: +e.score.toFixed(2), titleBoost: titleHit, why: e.why, via: e.via };
  }).filter(Boolean).sort((a, b) => b.score - a.score);
  return out.slice(0, k);
}
// मॉडल को देने योग्य पाठ: स्रोत/पृष्ठ का नाम नहीं, केवल शीर्षक + सामग्री
function context(query, k = 3, pre) {
  const hits = pre || search(query, k);
  if (!hits.length) return '';
  return hits.map(({ chunk: c }) => `[${c.title}]\n${c.text}${c.notes ? '\n(प्रमाण: ' + c.notes.replace(/\n/g, ' ') + ')' : ''}`).join('\n\n');
}
const lastMeta = () => ({ expanded: lastExpanded, ...(RAG.search.last || {}) });
module.exports = { enabled: !!index, search, context, lastMeta, size: KB ? KB.chunks.length : 0 };
