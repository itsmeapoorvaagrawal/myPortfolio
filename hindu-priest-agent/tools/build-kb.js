#!/usr/bin/env node
// OCR के पृष्ठों (knowledge-src/ocr/p*.json) से खोज योग्य अंश बनाता है: knowledge-src/kb.json
//   node tools/build-kb.js
// अंश बनाने के नियम:
//  - हर शीर्षक (heading) से नया खंड शुरू; खंड लंबा हो तो अनुच्छेद-सीमा पर तोड़ते हैं (≈1100 अक्षर)
//  - "…मंत्र पढ़कर—" जैसा परिचय-वाक्य और उसके बाद का मंत्र हमेशा साथ रहते हैं; मंत्र बीच से कभी नहीं टूटता
//  - हर अंश के आगे शीर्ष-पथ (crumb) जुड़ता है; पाद-टिप्पणियाँ अंश के notes में (खोज में हल्के वज़न से)
//  - हर मंत्र का अलग छोटा अंश भी (kind: mantra, parent: उसके खंड का id) ताकि "X का मंत्र" सीधे मिले
const fs = require('fs'), path = require('path');
const DIR = path.join(__dirname, '..', 'knowledge-src');
const MAX = 1100;

const files = fs.existsSync(path.join(DIR, 'ocr')) ? fs.readdirSync(path.join(DIR, 'ocr')).filter((f) => /^p\d+\.json$/.test(f)).sort() : [];
if (!files.length) { console.error('knowledge-src/ocr/ में कोई पृष्ठ नहीं; पहले tools/ocr-book.js चलाइए।'); process.exit(1); }
const dig = (s) => String(s || '').replace(/[०-९]/g, (d) => '०१२३४५६७८९'.indexOf(d));
const clean = (s) => String(s || '').replace(/॥।/g, '॥').replace(/\s+\n/g, '\n').replace(/[ \t]+/g, ' ').trim();
const isBookTitle = (h) => !h || /नित्यकर्म|पूजाप्रकाश/.test(h) || /^\s*विषय\s*$/.test(h);

const chunks = []; const toc = [];
let cur = null, crumb = '', n = 0, lastOnPage = null, lastPage = null, lastPdf = null, skipped = 0;
const open = (title, page, header) => {
  cur = { id: 'c' + (++n), title: title || crumb || header || '', crumb: [header, title].filter((x, i, a) => x && a.indexOf(x) === i).join(' › '), page, paras: [], notes: [], kind: 'vidhi' };
  chunks.push(cur); return cur;
};
const sizeOf = (c) => c.paras.reduce((s, p) => s + p.text.length, 0);

for (const f of files) {
  const pg = JSON.parse(fs.readFileSync(path.join(DIR, 'ocr', f), 'utf8'));
  // विषय-सूची / अनुक्रमणिका वाले पृष्ठ अंश नहीं बनते (वरना उनकी शीर्षक-पंक्तियाँ असली खंडों से ऊपर आ जाती हैं)
  const bl = pg.blocks || [];
  if (/^\s*विषय\s*$/.test(pg.header || '') || bl.filter((b) => b.type === 'toc').length >= Math.max(3, bl.length / 2)) { bl.filter((b) => b.type === 'toc').forEach((b) => { const m = clean(b.text).split('|'); toc.push({ title: clean(m[0]), page: m[1] ? dig(m[1].trim()) : null }); }); skipped++; lastPdf = pg.pdf_page || lastPdf; continue; }
  let page = pg.printed_page ? dig(pg.printed_page) : null;
  if (pg.pdf_page && lastPdf && pg.pdf_page !== lastPdf + 1) lastPage = null;
  if (!page && lastPage) page = String(+lastPage + 1);   // अध्याय के पहले पृष्ठ पर संख्या नहीं छपती
  if (page) lastPage = page;
  const header = isBookTitle(pg.header) ? '' : clean(pg.header);
  if (pg.pdf_page && lastPdf && pg.pdf_page !== lastPdf + 1) { cur = null; crumb = ''; lastPage = null; }   // छूटे पृष्ठ: पिछला खंड आगे न खिंचे
  lastPdf = pg.pdf_page || lastPdf;
  lastOnPage = null;
  for (const b of pg.blocks || []) {
    const text = clean(b.text); if (!text) continue;
    if (b.type === 'toc') { const m = text.split('|'); toc.push({ title: clean(m[0]), page: m[1] ? dig(m[1].trim()) : null }); continue; }
    if (b.type === 'caption') continue;
    if (b.type === 'heading') { crumb = text.replace(/[—\-:]+$/, '').trim(); open(crumb, page, header); lastOnPage = cur; continue; }
    if (!cur) open(header, page, header);
    // बहुत लंबा हो गया हो तो नया टुकड़ा, पर मंत्र उसके परिचय से अलग न हो
    const prev = cur.paras[cur.paras.length - 1];
    const introPending = b.type === 'mantra' && prev && prev.type !== 'mantra';
    if (b.type !== 'mantra' && sizeOf(cur) + text.length > MAX && cur.paras.length && !(prev && /[—:]$/.test(prev.text))) {
      const t = cur.title; open(t, page, header);
    }
    cur.paras.push({ type: b.type, text, intro: introPending ? prev.text : null });
    lastOnPage = cur;
  }
  if (lastOnPage) for (const fn of pg.footnotes || []) lastOnPage.notes.push((fn.mark ? '(' + fn.mark + ') ' : '') + clean(fn.text));
}

// विषय-सूची की पंक्तियाँ उसी पृष्ठ के अंशों के topics बनती हैं (OCR में शीर्षक छूट जाए तब भी खोज मिले)
const tocByPage = new Map();
toc.forEach((t) => { if (t.page && t.title) { const k = t.page; (tocByPage.get(k) || tocByPage.set(k, []).get(k)).push(t.title.replace(/^\(?[०-९क-ङ0-9]+\)?[-\s]*/, '')); } });
const out = [];
for (const c of chunks) {
  if (!c.paras.length) continue;
  const text = c.paras.map((p) => p.text).join('\n');
  const mantras = c.paras.filter((p) => p.type === 'mantra');
  out.push({ id: c.id, kind: 'vidhi', title: c.title, crumb: c.crumb, page: c.page, text, notes: c.notes.join('\n'), hasMantra: mantras.length > 0, topics: (tocByPage.get(c.page) || []).join(' ') });
  mantras.forEach((m, i) => out.push({ id: c.id + 'm' + (i + 1), kind: 'mantra', parent: c.id, title: c.title + ' मंत्र', crumb: c.crumb, page: c.page, text: (m.intro ? m.intro + '\n' : '') + m.text, notes: '' }));
}
fs.writeFileSync(path.join(DIR, 'kb.json'), JSON.stringify({ built: new Date().toISOString(), pages: files.length, toc, chunks: out }, null, 1));
const v = out.filter((c) => c.kind === 'vidhi');
console.log(`${files.length} पृष्ठ (${skipped} विषय-सूची के छोड़े) → ${v.length} खंड + ${out.length - v.length} मंत्र-अंश; विषय-सूची की ${toc.length} पंक्तियाँ`);
console.log('खंड की लंबाई (अक्षर): औसत', Math.round(v.reduce((s, c) => s + c.text.length, 0) / Math.max(1, v.length)), ', अधिकतम', Math.max(...v.map((c) => c.text.length)));
