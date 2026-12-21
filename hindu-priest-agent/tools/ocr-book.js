#!/usr/bin/env node
// स्कैन की हुई पुस्तक (PDF) को Claude vision से पढ़कर हर पृष्ठ का संरचित JSON बनाता है।
//   (key हो तो) ANTHROPIC_API_KEY=... ; बिना key के Claude Code लॉगिन से चलता है
//   node tools/ocr-book.js "C:\path\book.pdf" [--from 1] [--to 382] [--workers 3] [--dry]
// परिणाम: knowledge-src/ocr/p001.json ... (दोबारा चलाने पर पूरे हो चुके पृष्ठ छोड़ दिए जाते हैं)
// ध्यान: परिणाम कॉपीराइट सामग्री है, knowledge-src/ gitignored है; commit न करें।
const fs = require('fs'), path = require('path');
const { PDFDocument, PDFName, PDFRawStream, PDFDict } = require('pdf-lib');

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--') && !/^\d+$/.test(a));
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const DRY = args.includes('--dry');
const MODEL = process.env.OCR_MODEL || (process.env.ANTHROPIC_API_KEY ? 'claude-sonnet-5-5' : 'sonnet');
const KEY = process.env.ANTHROPIC_API_KEY;
const OUT = path.join(__dirname, '..', 'knowledge-src', 'ocr');
if (!file) { console.error('उपयोग: node tools/ocr-book.js <book.pdf> [--from N] [--to N] [--workers 3] [--dry]'); process.exit(1); }
// ANTHROPIC_API_KEY हो तो सीधे API (तेज़); वरना Claude Agent SDK, यानी आपका Claude Code लॉगिन (धीमा, पर key नहीं चाहिए)।
const USE_API = !!KEY;

const PROMPT = `यह एक हिंदी (देवनागरी) धार्मिक पुस्तक का स्कैन किया हुआ पृष्ठ है। इसे ज्यों-का-त्यों पढ़कर केवल JSON दीजिए, कोई और शब्द नहीं।

नियम:
- छपी हुई वर्तनी बिना बदले लिखिए (जैसे "स्नानकी", "मन्त्र")। अनुमान से सुधार मत कीजिए; अस्पष्ट अक्षर के लिए [?] लिखिए।
- संस्कृत श्लोक/मंत्र में हर मात्रा, अनुस्वार, विसर्ग, ॥ और । ठीक वैसे ही रखिए।
- पृष्ठ पर चित्र हो तो उसका लेबल-सहित छोटा वर्णन "caption" में दीजिए।

JSON का ढाँचा:
{"printed_page":"छपी पृष्ठ-संख्या (अंकों में, न हो तो null)",
 "header":"पृष्ठ-शीर्ष में छपा नाम",
 "blocks":[{"type":"heading|para|mantra|caption|toc","text":"..."}],
 "footnotes":[{"mark":"१","text":"..."}]}

type: heading=मोटे अक्षरों का शीर्षक/उपशीर्षक; para=व्याख्या या विधि का सामान्य गद्य; mantra=अलग से मोटे/मध्य में छपा श्लोक या मंत्र; toc=विषय-सूची की पंक्ति (text में "शीर्षक | पृष्ठ")। blocks पृष्ठ पर दिखने के क्रम में हों। नीचे की टिप्पणियाँ केवल footnotes में जाएँ।`;

const pad = (n) => String(n).padStart(3, '0');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function onePagePdf(src, i) {
  const d = await PDFDocument.create();
  const [p] = await d.copyPages(src, [i]);
  d.addPage(p);
  return Buffer.from(await d.save()).toString('base64');
}

// स्कैन-पुस्तक के हर पृष्ठ में एक JPEG जड़ी होती है; उसे सीधे निकाल लेते हैं (poppler आदि की ज़रूरत नहीं)।
function pageJpeg(src, i) {
  const res = src.getPage(i).node.Resources();
  const xo = res && res.lookup(PDFName.of('XObject'), PDFDict);
  if (xo) for (const [, ref] of xo.entries()) {
    const o = src.context.lookup(ref);
    if (o instanceof PDFRawStream && String(o.dict.get(PDFName.of('Subtype'))) === '/Image' && String(o.dict.get(PDFName.of('Filter'))).includes('DCTDecode'))
      return Buffer.from(o.contents).toString('base64');
  }
  throw new Error('पृष्ठ ' + (i + 1) + ' में JPEG चित्र नहीं मिला');
}

let sdkQuery;
async function ocrSdk(jpegB64) {
  sdkQuery = sdkQuery || (await import('@anthropic-ai/claude-agent-sdk')).query;
  const content = [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: jpegB64 } }, { type: 'text', text: PROMPT }];
  async function* input() { yield { type: 'user', message: { role: 'user', content }, parent_tool_use_id: null }; }
  let text = '';
  for await (const m of sdkQuery({ prompt: input(), options: {
    systemPrompt: 'तुम एक सटीक OCR सहायक हो। केवल माँगा गया JSON दो।', tools: [], maxTurns: 1, persistSession: false, settingSources: [],
    cwd: require('os').tmpdir(), thinking: { type: 'disabled' }, effort: 'low', model: process.env.OCR_MODEL || 'sonnet' } })) {
    if (m.type === 'result') { if (m.subtype !== 'success') throw new Error('Agent SDK: ' + m.subtype); text = m.result; }
  }
  const out = parse(text); out._usage = {}; return out;
}

function parse(text) {
  const t = text.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
  const s = t.indexOf('{'), e = t.lastIndexOf('}');
  return JSON.parse(t.slice(s, e + 1));
}

async function ocr(b64) {
  for (let a = 1; a <= 5; a++) {
    try {
      const r = await fetch((process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com') + '/v1/messages', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': KEY, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({
          model: MODEL, max_tokens: 4096, temperature: 0,
          messages: [{ role: 'user', content: [{ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: b64 } }, { type: 'text', text: PROMPT }] }],
        }),
      });
      if (r.status === 429 || r.status >= 500) { await sleep(2000 * a * a); continue; }
      if (!r.ok) throw new Error(`API ${r.status}: ${(await r.text()).slice(0, 200)}`);
      const j = await r.json();
      const out = parse((j.content || []).map((b) => b.text || '').join(''));
      out._usage = j.usage;
      return out;
    } catch (e) {
      if (a === 5) throw e;
      await sleep(1500 * a);
    }
  }
}

(async () => {
  const src = await PDFDocument.load(fs.readFileSync(file));
  const total = src.getPageCount();
  const from = Math.max(1, +opt('from', 1)), to = Math.min(total, +opt('to', total));
  const workers = Math.max(1, +opt('workers', USE_API ? 3 : 2));
  fs.mkdirSync(OUT, { recursive: true });
  const todo = [];
  for (let p = from; p <= to; p++) if (!fs.existsSync(path.join(OUT, `p${pad(p)}.json`))) todo.push(p);
  console.log(`कुल ${total} पृष्ठ; ${from}-${to} में से ${todo.length} बाकी; मॉडल ${MODEL}${USE_API ? ' [API key]' : ' [Claude Code लॉगिन]'}${DRY ? ' (dry-run)' : ''}`);
  let done = 0, inTok = 0, outTok = 0, failed = [];
  async function worker() {
    while (todo.length) {
      const p = todo.shift();
      try {
        const b64 = USE_API ? await onePagePdf(src, p - 1) : pageJpeg(src, p - 1);
        if (DRY) { console.log(`p${pad(p)}: ${(b64.length * 0.75 / 1024).toFixed(0)} KB`); continue; }
        let out;
        for (let a = 1; a <= 3 && !out; a++) { try { out = USE_API ? await ocr(b64) : await ocrSdk(b64); } catch (e) { if (a === 3) throw e; await sleep(3000 * a); } }
        out.pdf_page = p;
        fs.writeFileSync(path.join(OUT, `p${pad(p)}.json`), JSON.stringify(out, null, 1));
        inTok += out._usage?.input_tokens || 0; outTok += out._usage?.output_tokens || 0;
        done++;
        if (done % 10 === 0 || done === 1) console.log(`${done} पूरे (अभी p${pad(p)}); tokens in ${inTok} / out ${outTok}`);
      } catch (e) { failed.push(p); console.error(`p${pad(p)} विफल: ${e.message}`); }
    }
  }
  await Promise.all(Array.from({ length: workers }, worker));
  console.log(`समाप्त: ${done} पृष्ठ; tokens in ${inTok} / out ${outTok}${failed.length ? '; विफल: ' + failed.sort((a, b) => a - b).join(',') + ' (दोबारा चलाइए)' : ''}`);
})();
