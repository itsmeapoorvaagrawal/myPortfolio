// हिंग्लिश (रोमन अक्षरों में हिंदी) → देवनागरी, बिना किसी मॉडल के।
// 1) शब्दकोश: प्रचलित विधि-शब्द और प्रश्न-शब्द सीधे सही रूप में।
// 2) ध्वनि के आधार पर: अक्षर-अक्षर बदलना। हिंग्लिश में "a" कभी "आ" होता है (mala = माला), कभी अ (kar = कर),
//    इसलिए अनिश्चित जगहों के कई रूप (अधिकतम 16) बनाकर सब खोज में डाले जाते हैं।
const DICT = {
  // प्रश्न / सामान्य
  kya: 'क्या', kaise: 'कैसे', kab: 'कब', kahan: 'कहाँ', kahaan: 'कहाँ', kyon: 'क्यों', kyu: 'क्यों', kaun: 'कौन', kitne: 'कितने', kitna: 'कितना', kitni: 'कितनी',
  kare: 'करें', karen: 'करें', karein: 'करें', karna: 'करना', karte: 'करते', karta: 'करता', karni: 'करनी', hai: 'है', hain: 'हैं', hota: 'होता', hoti: 'होती', hote: 'होते',
  ka: 'का', ki: 'की', ke: 'के', ko: 'को', se: 'से', mein: 'में', me: 'में', par: 'पर', aur: 'और', ya: 'या', to: 'तो', ye: 'ये', yeh: 'यह', vo: 'वह', woh: 'वह',
  batao: 'बताओ', bataiye: 'बताइए', batayen: 'बताएं', chahiye: 'चाहिए', jaye: 'जाए', jaaye: 'जाए', jae: 'जाए', gir: 'गिर', gira: 'गिरा', girne: 'गिरने', badle: 'बदले', badlen: 'बदलें', badalna: 'बदलना',
  vidhi: 'विधि', tarika: 'तरीका', niyam: 'नियम', samay: 'समय', mantra: 'मंत्र', mantr: 'मंत्र', mantar: 'मंत्र', shlok: 'श्लोक', shloka: 'श्लोक', arth: 'अर्थ', fal: 'फल', phal: 'फल',
  // पूजा-पाठ
  puja: 'पूजा', pooja: 'पूजा', pujan: 'पूजन', poojan: 'पूजन', sandhya: 'संध्या', sandhyavandan: 'संध्यावंदन', gayatri: 'गायत्री', achaman: 'आचमन', aachman: 'आचमन', pranayam: 'प्राणायाम', pranayama: 'प्राणायाम',
  tarpan: 'तर्पण', tarpana: 'तर्पण', snan: 'स्नान', snaan: 'स्नान', tilak: 'तिलक', tika: 'टीका', janeu: 'जनेऊ', janeo: 'जनेऊ', yagyopavit: 'यज्ञोपवीत', yagyopaveet: 'यज्ञोपवीत', yagya: 'यज्ञ', yajna: 'यज्ञ', havan: 'हवन',
  jap: 'जप', japa: 'जप', jaap: 'जाप', mala: 'माला', maala: 'माला', karmala: 'करमाला', kush: 'कुश', kusha: 'कुश', kusa: 'कुश', darbh: 'दर्भ', ukhadna: 'उखाड़ना', ukhadne: 'उखाड़ने', ukhad: 'उखाड़', ukhaadna: 'उखाड़ना', ukhaadne: 'उखाड़ने',
  pitar: 'पितर', pitra: 'पितृ', pitru: 'पितृ', rishi: 'ऋषि', dev: 'देव', devta: 'देवता', arghya: 'अर्घ्य', argh: 'अर्घ्य', surya: 'सूर्य', suryo: 'सूर्य', upasthan: 'उपस्थान', sankalp: 'संकल्प', viniyog: 'विनियोग', viniyoga: 'विनियोग',
  aasan: 'आसन', asan: 'आसन', shikha: 'शिखा', pavitri: 'पवित्री', paviti: 'पवित्री', tirth: 'तीर्थ', teerth: 'तीर्थ', hath: 'हाथ', haath: 'हाथ', hathon: 'हाथों', dant: 'दाँत', datun: 'दातुन', kshaur: 'क्षौर', mudra: 'मुद्रा', mudrayen: 'मुद्राएँ',
  ganesh: 'गणेश', lakshmi: 'लक्ष्मी', laxmi: 'लक्ष्मी', shiv: 'शिव', vishnu: 'विष्णु', hanuman: 'हनुमान', durga: 'दुर्गा', ram: 'राम', krishna: 'कृष्ण', saraswati: 'सरस्वती', satyanarayan: 'सत्यनारायण',
  aarti: 'आरती', arti: 'आरती', diwali: 'दिवाली', deepawali: 'दीपावली', prakar: 'प्रकार', prakaar: 'प्रकार', vachik: 'वाचिक', upanshu: 'उपांशु', manasik: 'मानसिक', kaal: 'काल', pratah: 'प्रातः', sayam: 'सायं', madhyahn: 'मध्याह्न',
  ahnik: 'आह्निक', nityakarm: 'नित्यकर्म', nitya: 'नित्य', karm: 'कर्म', dosh: 'दोष', mahatva: 'महत्व', avashyakta: 'आवश्यकता', avashyakata: 'आवश्यकता', sthan: 'स्थान', sthaan: 'स्थान', vandana: 'वंदना', vandan: 'वंदना',
};
const CONS = [['ksh', 'क्ष'], ['chh', 'छ'], ['shh', 'ष'], ['kh', 'ख'], ['gh', 'घ'], ['ch', 'च'], ['jh', 'झ'], ['th', ['थ', 'ठ']], ['dh', ['ध', 'ढ']], ['ph', 'फ'], ['bh', 'भ'], ['sh', ['श', 'ष']], ['gy', 'ज्ञ'],
  ['k', 'क'], ['g', 'ग'], ['c', 'क'], ['j', 'ज'], ['t', ['त', 'ट']], ['d', ['द', 'ड']], ['n', 'न'], ['p', 'प'], ['f', 'फ'], ['b', 'ब'], ['m', 'म'], ['y', 'य'], ['r', 'र'], ['l', 'ल'], ['v', 'व'], ['w', 'व'], ['s', 'स'], ['h', 'ह'], ['q', 'क'], ['z', 'ज'], ['x', 'क्स']];
const VOW = [['aa', 'ा', 'आ'], ['ai', 'ै', 'ऐ'], ['au', 'ौ', 'औ'], ['ee', 'ी', 'ई'], ['ii', 'ी', 'ई'], ['oo', 'ू', 'ऊ'], ['ou', 'ौ', 'औ'], ['a', null, 'अ'], ['i', 'ि', 'इ'], ['u', 'ु', 'उ'], ['e', 'े', 'ए'], ['o', 'ो', 'ओ']];
const MAXV = 16;

function units(w) {   // शब्द को व्यंजन/स्वर इकाइयों में तोड़ना
  const out = []; let i = 0;
  while (i < w.length) {
    let hit = null;
    for (const [r, d] of VOW) if (w.startsWith(r, i) && (!hit || r.length > hit[0].length)) hit = [r, d, 'V'];
    if (!hit) for (const [r, d] of CONS) if (w.startsWith(r, i) && (!hit || r.length > hit[0].length)) hit = [r, d, 'C'];
    if (!hit) { i++; continue; }        // अनजान चिह्न छोड़ दें
    out.push(hit.slice(0, 2).concat(hit[2], hit === null ? null : null)); i += hit[0].length;
    if (hit[2] === 'V') out[out.length - 1][1] = { m: hit[1], ind: VOW.find((v) => v[0] === hit[0])[2] };
  }
  return out;
}
function phonetic(word) {
  const u = units(word.toLowerCase());
  // हर इकाई के विकल्प: व्यंजन → [देवनागरी...]; स्वर 'a' → [अंतर्निहित, ा]
  const pts = [];   // अनिश्चित स्थान
  const parts = u.map((x, idx) => {
    if (x[2] === 'C') { const o = Array.isArray(x[1]) ? x[1] : [x[1]]; if (o.length > 1) pts.push(idx); return { t: 'C', o }; }
    return { t: 'V', r: x[0], m: x[1].m, ind: x[1].ind };
  });
  const last = parts.length - 1;
  parts.forEach((p, idx) => { if (p.t === 'V' && p.r === 'a' && idx > 0 && parts[idx - 1].t === 'C') pts.push(idx); });
  const pick = pts.slice(0, 4);
  const build = (choice) => {
    let s = '';
    for (let idx = 0; idx < parts.length; idx++) {
      const p = parts[idx], prev = parts[idx - 1], next = parts[idx + 1];
      if (p.t === 'C') {
        const k = pick.indexOf(idx), c = p.o[k >= 0 ? choice[k] : 0];
        s += c;
        if (next && next.t === 'C') s += '्';           // व्यंजन-संयोग
      } else if (!prev || prev.t === 'V') s += p.ind;      // शब्द के आरंभ या स्वर के बाद: स्वतंत्र स्वर
      else if (p.r === 'a') { const k = pick.indexOf(idx); const longA = k >= 0 ? choice[k] === 1 : false; if (longA) s += 'ा'; }
      else s += p.m;
    }
    return s;
  };
  // 'a' के विकल्प: 0 = अंतर्निहित, 1 = ा; शब्द के अंत में 'a' पहले ा।
  const combos = [];
  const n = pick.length, opts = pick.map((idx) => (parts[idx].t === 'C' ? parts[idx].o.length : 2));
  const rec = (k, cur) => { if (combos.length >= 64) return; if (k === n) { combos.push(cur.slice()); return; } for (let v = 0; v < opts[k]; v++) { cur.push(v); rec(k + 1, cur); cur.pop(); } };
  rec(0, []);
  // सबसे सामान्य रूप पहले: अंत का 'a' → ा, बाकी अंतर्निहित/पहला विकल्प
  const score = (c) => c.reduce((s, v, k) => s + (parts[pick[k]].t === 'V' && pick[k] === last ? (v === 1 ? 0 : 1) : v), 0);
  combos.sort((a, b) => score(a) - score(b));
  return [...new Set(combos.map(build))].slice(0, MAXV);
}
const hasLatin = (s) => /[A-Za-z]/.test(s || '');
// वापसी: {changed, output, tokens:[{roman, how, out:[..]}]}; देवनागरी शब्द ज्यों-के-त्यों
function convert(query) {
  const q = String(query || '');
  if (!hasLatin(q)) return { changed: false, output: q, tokens: [] };
  const tokens = [], outWords = [];
  for (const w of q.split(/\s+/).filter(Boolean)) {
    if (!hasLatin(w)) { outWords.push(w); continue; }
    const clean = w.toLowerCase().replace(/[^a-z]/g, '');
    if (!clean) continue;
    if (DICT[clean]) { tokens.push({ roman: w, how: 'शब्दकोश', out: [DICT[clean]] }); outWords.push(DICT[clean]); continue; }
    const v = phonetic(clean);
    tokens.push({ roman: w, how: 'ध्वनि से', out: v }); outWords.push(v.join(' '));
  }
  return { changed: true, output: outWords.join(' '), tokens };
}
module.exports = { convert, phonetic, hasLatin };
