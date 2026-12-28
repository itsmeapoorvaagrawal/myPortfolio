// पूरे ऐप की खोज का सूचकांक: पूजन, मंत्र, आरती-भजन, त्योहार और तिथियाँ। ब्राउज़र इसे एक बार लेकर अपने भीतर खोजता है।
// कॉपीराइट पुस्तक (public/knowledge) से बनी सामग्री का पाठ इसमें नहीं जाता; केवल नाम।
'use strict';
const POOJAS = require('./public/poojas.js'), MANTRAS = require('./public/mantras.js'), AARTIS = require('./public/aartis.js'), PAN = require('./panchang.js');
const crypto = require('crypto'), DARSHAN = require('./darshan.js');
// रोमन/वैकल्पिक नाम: लोग जैसा लिखते या बोलते हैं (हिंदी नाम के अलावा)। नया जोड़ना हो तो यहीं एक पंक्ति बढ़ाइए।
const ALIASES = {
  'p.ganesh': ['ganesh pooja', 'ganesh puja', 'ganpati puja', 'ganpati', 'ganesha', 'vinayak', 'गणपति पूजा'], 'p.lakshmi': ['lakshmi puja', 'laxmi pooja', 'laxmi puja', 'diwali puja', 'diwali pooja', 'लक्ष्मी पूजा'],
  'p.satyanarayan': ['satyanarayan katha', 'satyanarayan puja', 'satya narayan', 'सत्यनारायण कथा'], 'p.shiv': ['shiv puja', 'shiva pooja', 'rudrabhishek', 'rudrabhishekam', 'mahadev puja', 'शिव पूजा'],
  'p.hanuman': ['hanuman puja', 'bajrangbali', 'bajrang bali', 'हनुमान पूजा'], 'p.durga': ['durga puja', 'durga pooja', 'navratri puja', 'दुर्गा पूजा'],
  'm.ganesh.beej': ['ganesh beej mantra', 'gam mantra'], 'm.ganesh.gayatri': ['ganesh gayatri'], 'm.shiv.panchakshari': ['om namah shivaya', 'namah shivay', 'ॐ नमः शिवाय'], 'm.shiv.mahamrityunjay': ['mahamrityunjaya', 'maha mrityunjay mantra', 'mrityunjay'],
  'm.vishnu.gayatri': ['vishnu gayatri'], 'm.surya.gayatri': ['surya gayatri', 'gayatri mantra'], 'm.general.gayatri': ['gayatri mantra', 'gayatri'],
  'a.jai-ganesh-deva': ['ganesh aarti', 'jai ganesh deva'], 'a.om-jai-shiv-omkara': ['shiv aarti', 'om jai shiv omkara'], 'a.om-jai-jagdish-hare': ['jagdish aarti', 'vishnu aarti', 'om jai jagdish hare'], 'a.om-jai-lakshmi-mata': ['lakshmi aarti', 'laxmi aarti', 'om jai lakshmi mata'],
  'a.aarti-kije-hanuman-lala-ki': ['hanuman aarti', 'aarti kije hanuman lala ki'], 'a.jai-ambe-gauri': ['durga aarti', 'ambe gauri aarti', 'jai ambe gauri'], 'a.jai-saraswati-mata': ['saraswati aarti'], 'a.aarti-kunj-bihari-ki': ['krishna aarti', 'kunj bihari aarti'],
  'a.jai-ganga-mata': ['ganga aarti', 'ganga maiya aarti'], 'a.jai-santoshi-mata': ['santoshi mata aarti'], 'a.hare-krishna-hare-ram': ['hare krishna', 'hare rama hare krishna', 'mahamantra'], 'a.om-namah-shivaya-dhun': ['shiv dhun', 'om namah shivaya dhun'],
};
const TITHI_KEYS = ['pratipada', 'dwitiya', 'tritiya', 'chaturthi', 'panchami', 'shashthi', 'saptami', 'ashtami', 'navami', 'dashami', 'ekadashi', 'dwadashi', 'trayodashi', 'chaturdashi', 'purnima'];
const HELP_Q = [1, 2, 3, 4, 5, 6, 7];
function festivals(now) {   // इस और अगले वर्ष के त्योहार: नाम -> {वर्ष: तारीख़}
  const by = new Map(), y0 = new Date(now).getUTCFullYear();
  [y0, y0 + 1].forEach((y) => { const m = PAN.festivalMap(y, ''); Object.keys(m).sort().forEach((d) => (m[d] || []).forEach((f) => { const e = by.get(f.hi) || { hi: f.hi, en: f.en, dates: {} }; if (!e.dates[y]) e.dates[y] = d; by.set(f.hi, e); })); });
  return [...by.values()];
}
function nextTithis(now) {   // अगले ~32 दिन में हर तिथि की पहली तारीख़ (शुक्ल या कृष्ण, जो पहले आए)
  const out = new Map(); let d = new Date(now + 19800000);
  for (let i = 0; i < 32; i++) { const ds = d.toISOString().slice(0, 10); try { const p = PAN.compute(ds, ''); const k = p.tithi.idx; if (!out.has(k)) out.set(k, { date: ds, name: p.tithi.name, paksha: p.tithi.paksha }); } catch (e) { /* छोड़ें */ } d = new Date(d.getTime() + 864e5); }
  return out;
}
const trt = (o) => { const out = {}; ['mr', 'gu', 'ta', 'te'].forEach((l) => { const t = o && o.tr && o.tr[l]; if (t && t.ok && (t.title || t.name)) out[l] = t.title || t.name; }); return Object.keys(out).length ? out : undefined; };
function build(now) {
  now = now || Date.now(); const items = [];
  const pk = (o) => o && typeof o.hi === 'string' ? o : { hi: String(o || ''), en: '' };
  POOJAS.forEach((p) => {
    const kb = !!p.fromKB;
    items.push({ k: 'pooja', trt: trt(p), id: p.id, hi: p.name, lid: 'p.' + p.id + '.name', al: ALIASES['p.' + p.id] || [], kw: kb ? '' : [p.desc, p.benefit].filter(Boolean).join(' '), sn: p.desc && !kb ? p.desc : '', ic: p.icon, im: p.id, n: kb ? 0 : (p.steps || []).length, url: '/index.html#ask=' + encodeURIComponent('मुझे ' + p.name + ' करवानी है') });
  });
  const lk = POOJAS.find((p) => p.id === 'lakshmi');
  MANTRAS.forEach((d) => d.items.forEach((it) => {
    const kb = d.id === 'lakshmi' && lk && lk.fromKB;
    items.push({ k: 'mantra', trt: trt(it), id: it.id, hi: it.title, lid: 'm.' + it.id + '.title', al: ALIASES['m.' + it.id] || [], kw: [d.name, it.use, kb ? '' : it.meaning].filter(Boolean).join(' '), body: kb ? '' : String(it.text || '').slice(0, 600), sn: it.meaning && !kb ? it.meaning : (it.use || ''), ic: '📿', im: d.id, dn: d.name, url: '/index.html#library=' + encodeURIComponent(d.id + '/' + it.id) });
  }));
  AARTIS.LIST.forEach((a) => items.push({ k: 'aarti', trt: trt(a), id: a.id, hi: a.title, lid: 'a.' + a.id + '.title', al: ALIASES['a.' + a.id] || [], kw: AARTIS.DEITIES[a.deity] || '', body: a.verses.join(' ').slice(0, 1500), sn: (AARTIS.DEITIES[a.deity] || '') + (a.kind === 'bhajan' ? ' · भजन' : ' · आरती'), ic: a.kind === 'bhajan' ? '🎶' : '🔔', im: a.deity, url: '/aarti.html#' + encodeURIComponent(a.id) }));
  festivals(now).forEach((f) => items.push({ k: 'panchang', id: 'f.' + f.hi, hi: f.hi, en: f.en, al: [f.en], pid: 'pan', dates: f.dates, ic: '📅', url: '/panchang.html' }));
  const nt = nextTithis(now);
  nt.forEach((v, idx) => { const n = pk(v.name); const key = TITHI_KEYS[idx % 15]; items.push({ k: 'panchang', id: 't.' + idx, hi: n.hi, en: n.en, al: [n.en, key].filter(Boolean), pid: 'pan', dates: { next: v.date }, tithi: true, paksha: pk(v.paksha), ic: '🌙', url: '/panchang.html' }); });
  DARSHAN.list().forEach((d) => items.push({ k: 'darshan', id: 'dr.' + d.id, hi: d.hi, en: d.en, al: [d.en, 'live darshan', 'लाइव दर्शन'], kw: [(d.place && (d.place.hi + ' ' + d.place.en)) || '', (d.state && (d.state.hi + ' ' + d.state.en)) || ''].join(' '), sn: [(d.place && d.place.hi) || '', (d.state && d.state.hi) || ''].filter(Boolean).join(', ') + ' · LIVE', ic: '🛕', url: '/darshan.html#' + d.id }));
  items.push({ k: 'panchang', id: 'today', hi: 'आज का पंचांग', al: ['aaj ka panchang', 'today panchang', 'panchang', 'पंचांग', 'आज की तिथि', 'tithi today'], pid: 'pan0', ic: '📅', dates: {}, url: '/panchang.html', today: true });
  HELP_Q.forEach((n) => items.push({ k: 'help', id: 'h' + n, hq: 'h.q' + n, ha: 'h.a' + n, hi: '', ic: '❓', url: '#help' + n }));
  const json = JSON.stringify(items), version = crypto.createHash('sha1').update(json).digest('hex').slice(0, 10);
  return { version, day: new Date(now + 19800000).toISOString().slice(0, 10), items };
}
let cache = null;
function get() { const day = new Date(Date.now() + 19800000).toISOString().slice(0, 10); if (!cache || cache.day !== day) cache = build(); return cache; }
const reset = () => { cache = null; };
module.exports = { get, build, reset };
