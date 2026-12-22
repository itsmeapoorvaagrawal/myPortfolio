#!/usr/bin/env node
// Google की हिंदी आवाज़ों को एक ही मंत्रों पर बजवाकर साथ-साथ परखने का पेज बनाता है (Chirp 3 HD, और चाहें तो Neural2/Wavenet)।
//   GOOGLE_TTS_API_KEY=... node tools/voice-audition.js                 # सारी Chirp 3 HD आवाज़ें × 6 पाठ
//   node tools/voice-audition.js --voices Charon,Aoede,Kore,Fenrir       # केवल चुनी हुई
//   node tools/voice-audition.js --family all --rate 0.85                # Neural2/Wavenet भी, और धीमी गति
//   node tools/voice-audition.js --dry                                   # केवल गिनती और अक्षर (बिना बनाए)
//   node tools/voice-audition.js --text "अपना श्लोक"                      # एक पाठ और जोड़ना
// परिणाम: tools/samples/voice-audition/audition.html (ब्राउज़र में खोलिए; हर आवाज़ को अंक और टिप्पणी दे सकते हैं)।
// बन चुकी फ़ाइलें दोबारा नहीं बनतीं (कैश), इसलिए रुककर फिर चलाना या और आवाज़ें जोड़ना सस्ता है।
const fs = require('fs'), path = require('path');
const { key: audioKey } = require('../public/audiokey.js');

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const KEY = process.env.GOOGLE_TTS_API_KEY;
const BASE = process.env.TTS_BASE || 'https://texttospeech.googleapis.com';
const DRY = args.includes('--dry');
const RATE = opt('rate') ? parseFloat(opt('rate')) : null;
const FAMILY = (opt('family', 'chirp3') || 'chirp3').toLowerCase();
const OUT = path.join(__dirname, 'samples', 'voice-audition');
if (!KEY && !DRY) { console.error('पहले GOOGLE_TTS_API_KEY सेट कीजिए (उसी विंडो में)।'); process.exit(1); }

// ऐप जैसा ही: ॐ को "ओम" बोलवाना
const spoken = (t) => t.replace(/ॐ/g, 'ओम');
let texts = [];
try { texts = JSON.parse(fs.readFileSync(path.join(__dirname, 'audio-jobs.json'), 'utf8')).filter((j) => j.sample).map((j) => ({ title: j.title, text: j.text, key: j.key })); } catch (e) { /* सूची न हो तो नीचे के पाठ */ }
if (!texts.length) console.warn('tools/audio-jobs.json नहीं मिली (node tools/export-jobs.js); केवल अपने पाठ परखे जाएँगे।');
const extra = [['एकदन्तं महाकायं', 'एकदन्तं महाकायं लम्बोदरं गजाननम्। विघ्ननाशकरं देवं हेरम्बं प्रणमाम्यहम्॥']];
args.forEach((a, i) => { if (a === '--text' && args[i + 1]) extra.push(['आपका पाठ', args[i + 1]]); });
extra.forEach(([title, text]) => texts.push({ title, text, key: audioKey(text) }));

const famOf = (n) => (/Chirp3-HD/.test(n) ? 'chirp3' : /Chirp-HD/.test(n) ? 'chirphd' : /Neural2/.test(n) ? 'neural2' : /Wavenet/.test(n) ? 'wavenet' : /Studio/.test(n) ? 'studio' : /Standard/.test(n) ? 'standard' : 'other');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function api(p, body) {
  for (let a = 1; a <= 4; a++) {
    const r = await fetch(BASE + p, { method: body ? 'POST' : 'GET', headers: { 'x-goog-api-key': KEY || 'dry', 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    if (r.status === 429 || r.status >= 500) { await sleep(1500 * a); continue; }
    if (!r.ok) throw new Error(r.status + ' ' + (await r.text()).slice(0, 220));
    return r.json();
  }
  throw new Error('बार-बार विफल: ' + p);
}

(async () => {
  let voices = [];
  if (!KEY) { console.log('--dry बिना key: आवाज़ों की सूची नहीं मिल सकती'); }
  else voices = ((await api('/v1/voices?languageCode=hi-IN')).voices || []).map((v) => ({ name: v.name, gender: v.ssmlGender }));
  const want = (opt('voices') || '').split(',').map((s) => s.trim()).filter(Boolean);
  voices = voices.filter((v) => (want.length ? want.some((w) => v.name === w || v.name.endsWith('-' + w)) : FAMILY === 'all' || famOf(v.name) === FAMILY));
  const chars = texts.reduce((n, t) => n + spoken(t.text).length, 0);
  console.log(`${voices.length} आवाज़ें × ${texts.length} पाठ = ${voices.length * texts.length} फ़ाइलें, लगभग ${voices.length * chars} अक्षर${RATE ? `, गति ${RATE}` : ''}`);
  console.log('(अक्षरों पर बिल लगता है; Google की मौजूदा कीमत/मुफ़्त सीमा उनके pricing पेज पर देखिए। कैश के कारण दोहराने पर दोबारा बिल नहीं।)');
  if (DRY || !voices.length) return;

  fs.mkdirSync(OUT, { recursive: true });
  const jobs = [];
  for (const v of voices) for (const t of texts) jobs.push({ v, t, file: path.join(OUT, v.name.replace(/^hi-IN-/, ''), t.key + (RATE ? '-r' + RATE : '') + '.mp3') });
  let done = 0, fail = 0;
  const q = jobs.filter((j) => !fs.existsSync(j.file));
  console.log(`बनाना बाकी: ${q.length} (बाकी कैश में हैं)`);
  async function worker() {
    while (q.length) {
      const j = q.shift();
      try {
        const body = { input: { text: spoken(j.t.text) }, voice: { languageCode: 'hi-IN', name: j.v.name }, audioConfig: { audioEncoding: 'MP3', ...(RATE ? { speakingRate: RATE } : {}) } };
        const res = await api('/v1/text:synthesize', body);
        fs.mkdirSync(path.dirname(j.file), { recursive: true });
        fs.writeFileSync(j.file, Buffer.from(res.audioContent, 'base64'));
        done++; if (done % 10 === 0) console.log(`${done} बन गईं…`);
      } catch (e) { fail++; console.error(`विफल ${j.v.name} / ${j.t.title}: ${String(e.message).slice(0, 140)}`); }
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  console.log(`बनीं: ${done}, विफल: ${fail}`);

  // तुलना-पेज
  const rel = (f) => path.relative(OUT, f).split(path.sep).join('/');
  const current = (t) => { const f = path.join(__dirname, '..', 'public', 'audio', t.key + '.mp3'); return fs.existsSync(f) ? rel(f) : null; };
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const head = texts.map((t) => `<th><div class="tt">${esc(t.title)}</div><div class="tx">${esc(t.text)}</div></th>`).join('');
  const cell = (src) => (src ? `<td><audio controls preload="none" src="${src}"></audio></td>` : '<td class="na">—</td>');
  const rowId = (n) => n.replace(/^hi-IN-/, '');
  const rows = [
    `<tr data-id="aryan"><th class="v">अभी की (Aryan रिकॉर्डिंग)<br><small>संदर्भ</small></th>${texts.map((t) => cell(current(t))).join('')}<td class="rt"></td></tr>`,
    ...voices.map((v) => `<tr data-id="${esc(rowId(v.name))}"><th class="v">${esc(rowId(v.name))}<br><small>${esc(v.gender || '')} · ${famOf(v.name)}</small></th>${texts.map((t) => { const f = path.join(OUT, rowId(v.name), t.key + (RATE ? '-r' + RATE : '') + '.mp3'); return cell(fs.existsSync(f) ? rel(f) : null); }).join('')}<td class="rt"><select aria-label="अंक"><option value="">अंक</option>${[5, 4, 3, 2, 1].map((n) => `<option>${n}</option>`).join('')}</select><input placeholder="टिप्पणी" aria-label="टिप्पणी"></td></tr>`),
  ].join('');
  const html = `<!doctype html><html lang="hi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>आवाज़ तुलना</title>
<style>:root{--bg:#FFF9F1;--card:#fff;--ink:#3A130C;--soft:#7B4B3A;--line:#F0CFA6;--kum:#A4161A}body{margin:0;background:var(--bg);color:var(--ink);font:16px/24px system-ui,sans-serif;padding:16px}
h1{font-size:22px;margin:0 0 4px}p.s{color:var(--soft);margin:0 0 12px}.wrap{overflow:auto;border:1px solid var(--line);border-radius:14px;background:var(--card)}
table{border-collapse:collapse;min-width:900px;width:100%}th,td{padding:8px 10px;border-bottom:1px solid var(--line);vertical-align:top;text-align:left}thead th{position:sticky;top:0;background:#FFE9CF;z-index:1;font-weight:600}
.tt{font-size:14px}.tx{font-size:12px;color:var(--soft);font-weight:400;max-width:260px}th.v{position:sticky;left:0;background:var(--card);min-width:150px;border-right:1px solid var(--line)}th.v small{color:var(--soft);font-weight:400}
audio{width:230px;height:36px}.na{color:var(--soft)}.rt select,.rt input{font:inherit;min-height:36px;margin:0 4px 4px 0;border:1px solid #A9714A;border-radius:8px;background:#fff;color:var(--ink);padding:0 6px}.rt input{width:140px}
button{font:inherit;min-height:44px;padding:0 16px;border-radius:999px;border:1px solid #A9714A;background:#F28C28;color:#3A130C;cursor:pointer;margin:12px 8px 0 0}pre{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px;white-space:pre-wrap}</style>
<h1>आवाज़ तुलना${RATE ? ` (गति ${RATE})` : ''}</h1><p class="s">हर पंक्ति एक आवाज़ है, हर स्तंभ एक मंत्र। पहली पंक्ति अभी की Aryan रिकॉर्डिंग है। अंक/टिप्पणी इसी ब्राउज़र में सहेजे जाते हैं।</p>
<div class="wrap"><table><thead><tr><th class="v">आवाज़</th>${head}<th>आपका अंक</th></tr></thead><tbody>${rows}</tbody></table></div>
<button id="rank" type="button">अंक के हिसाब से क्रम दिखाइए</button><button id="clear" type="button" style="background:transparent">अंक मिटाइए</button><pre id="out" hidden></pre>
<script>
const K='acharya.voiceAudition';let S={};try{S=JSON.parse(localStorage.getItem(K)||'{}')}catch(e){}
const save=()=>{try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}};
document.querySelectorAll('tr[data-id]').forEach(tr=>{const id=tr.dataset.id,sel=tr.querySelector('select'),inp=tr.querySelector('input');if(!sel)return;
 const s=S[id]||{};sel.value=s.r||'';inp.value=s.n||'';const upd=()=>{S[id]={r:sel.value,n:inp.value};save()};sel.onchange=upd;inp.oninput=upd});
document.getElementById('rank').onclick=()=>{const rows=Object.entries(S).filter(([,v])=>v.r).sort((a,b)=>b[1].r-a[1].r);const o=document.getElementById('out');o.hidden=false;
 o.textContent=rows.length?rows.map(([k,v],i)=>(i+1)+'. '+k+'  — '+v.r+'/5  '+(v.n||'')).join('\\n')+'\\n\\nचुनी हुई आवाज़ के लिए (PowerShell):\\n$env:GOOGLE_TTS_VOICE = "hi-IN-'+rows[0][0]+'"\\nफिर node server.js दोबारा चलाइए।':'अभी कोई अंक नहीं दिया।'};
document.getElementById('clear').onclick=()=>{if(confirm('सारे अंक मिटा दें?')){S={};save();location.reload()}};
</script></html>`;
  fs.writeFileSync(path.join(OUT, 'audition.html'), html);
  console.log('तुलना-पेज:', path.join(OUT, 'audition.html'), '(ब्राउज़र में खोलिए)');
})().catch((e) => { console.error(String(e.message)); process.exit(1); });
