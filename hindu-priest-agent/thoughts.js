// आज का विचार: data/thoughts.json की सूची से दिन के वार/तिथि के अनुसार चुनाव + गुमनाम गिनती (देखा, पसंद, साझा, छोड़ा)।
// कोई नाम/पहचान नहीं रखी जाती; केवल हर विचार की चार गिनतियाँ (.thoughts/stats.json, git में नहीं)।
// चुनाव एक दिन के लिए तय रहता है (.thoughts/picks.json), ताकि सबको उस दिन एक ही मुख्य विचार मिले।
const fs = require('fs'), path = require('path');
const PANCHANG = require('./panchang.js');
const FILE = path.join(__dirname, 'data', 'thoughts.json'), DIR = path.join(__dirname, '.thoughts');
const SF = path.join(DIR, 'stats.json'), FF = path.join(DIR, 'flags.json'), PF = path.join(DIR, 'picks.json');
const readJ = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return d; } };
const writeJ = (f, v) => { try { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(f, JSON.stringify(v)); } catch (e) { /* ignore */ } };
const BANK = () => (readJ(FILE, { thoughts: [] }).thoughts || []);
let stats = readJ(SF, {}), flags = readJ(FF, {}), picks = readJ(PF, {}), dirty = false;
setInterval(() => { if (dirty) { writeJ(SF, stats); dirty = false; } }, 15000).unref();
process.on('exit', () => { if (dirty) writeJ(SF, stats); });

// वार → विषय (tags)
const DAYTAGS = { 0: ['discipline', 'gratitude', 'hope'], 1: ['peace', 'bhakti'], 2: ['courage', 'bhakti'], 3: ['knowledge', 'karma', 'humility'], 4: ['knowledge', 'humility', 'truth'], 5: ['gratitude', 'kindness', 'bhakti'], 6: ['patience', 'discipline', 'karma'] };
const TITHITAGS = ['peace', 'bhakti', 'discipline'];
const tithiKey = (t) => (t.idx === 10 ? 'ekadashi' : t.idx === 14 ? (t.shukla ? 'purnima' : 'amavasya') : '');

// गुणवत्ता: smoothed (पसंद + 2×साझा − 0.5×छोड़ा) / (देखा + 10); नए विचार को भी मौका (prior)
function quality(id) {
  const s = stats[id] || {}, v = s.v || 0, l = s.l || 0, sh = s.s || 0, k = s.k || 0;
  return Math.max(0.05, (l + 2 * sh - 0.5 * k + 1) / (v + 10));
}
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hashStr = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

function eligible(t, wd, tk) {
  if ((flags[t.id] || {}).hidden) return false;
  if (t.day && !t.day.includes(wd)) return false;
  if (t.tithi && !t.tithi.includes(tk)) return false;
  return true;
}
function weightOf(t, wd, tk) {
  const want = new Set([...(DAYTAGS[wd] || []), ...(tk ? TITHITAGS : [])]);
  const overlap = (t.tags || []).filter((x) => want.has(x)).length;
  return quality(t.id) * (1 + 2 * overlap) * (t.day ? 5 : 1) * (t.tithi ? 8 : 1) * (t.prefDay && t.prefDay.includes(wd) ? 3 : 1);
}
function sample(cands, wd, tk, rand, n, avoid) {
  const pool = cands.filter((t) => !(avoid && avoid.has(t.id))), out = [];
  const left = pool.length >= n ? pool.slice() : cands.slice();
  while (out.length < n && left.length) {
    const w = left.map((t) => weightOf(t, wd, tk)), tot = w.reduce((a, b) => a + b, 0); let r = rand() * tot, i = 0;
    for (; i < left.length - 1; i++) { r -= w[i]; if (r <= 0) break; }
    out.push(left.splice(i, 1)[0]);
  }
  return out;
}
function dayInfo(date, place) { const p = PANCHANG.compute(date, place || ''); return { p, wd: p.weekday, tk: tithiKey(p.tithi) }; }
// किसी तारीख़ का (मुख्य, विकल्प) चुनाव; पिछले 10 दिनों के मुख्य विचारों से बचते हैं
function choose(date, place, pl) {
  pl = pl || 'hi'; const key = date + (pl === 'hi' ? '' : '|' + pl), hit = picks[key]; if (hit) return hit;
  const bank = BANK(), { wd, tk } = dayInfo(date, place), cands = bank.filter((t) => t.simple && t.simple[pl] && eligible(t, wd, tk));
  const avoid = new Set(); const d0 = new Date(date + 'T00:00:00Z');
  for (let i = 1; i <= 10; i++) { const d = new Date(d0.getTime() - i * 86400000).toISOString().slice(0, 10), pk = picks[d + (pl === 'hi' ? '' : '|' + pl)]; if (pk) avoid.add(pk.main); }
  const rand = rng(hashStr(date)), special = tk ? cands.filter((t) => t.tithi && t.tithi.includes(tk)) : [];
  // एकादशी/पूर्णिमा/अमावस्या पर उसी तिथि का विचार मुख्य रहता है; बाकी विकल्प में
  const first = special.length ? sample(special, wd, tk, rand, 1) : [], rest = sample(cands.filter((t) => !first.includes(t)), wd, tk, rand, 5 - first.length, avoid);
  const got = first.concat(rest), res = { main: got[0] && got[0].id, alts: got.slice(1).map((t) => t.id) };
  if (res.main) { picks[key] = res; const ks = Object.keys(picks).sort(); while (ks.length > 120) delete picks[ks.shift()]; writeJ(PF, picks); }
  return res;
}
const pickLang = (lang) => (lang === 'en' ? 'en' : 'hi');   // विचार का पाठ अभी हिंदी और अंग्रेज़ी में
const shape = (t, lang) => { if (!t) return t; const l = pickLang(lang), sm = t.simple[l] || t.simple.hi; return { id: t.id, verse: t.verse || '', src: t.src ? (t.src[l] || t.src.hi) : '', simple: sm, deep: (t.deep && (t.deep[l] || t.deep.hi)) || sm, color: t.color || '', textLang: t.simple[l] ? l : 'hi' }; };
function today(date, place, lang) {
  const bank = BANK(), c = choose(date, place, pickLang(lang)), byId = (id) => bank.find((t) => t.id === id), { p } = dayInfo(date, place);
  const L = (o) => (o && (o[lang] || o.en || o.hi)) || '';
  return { date, main: shape(byId(c.main), lang), alts: (c.alts || []).map(byId).filter(Boolean).map((t) => shape(t, lang)), weekday: L(p.weekdayName), tithi: L(p.tithi.name), paksha: L(p.tithi.paksha), festival: L((p.festivals || [])[0]) };
}
// गुमनाम संकेत: view | like | unlike | share | skip
const TYPES = { view: 'v', like: 'l', share: 's', skip: 'k' };
function signal(id, type) {
  if (!BANK().some((t) => t.id === id)) return false;
  const s = stats[id] = stats[id] || { v: 0, l: 0, s: 0, k: 0 };
  if (type === 'unlike') s.l = Math.max(0, s.l - 1); else if (TYPES[type]) s[TYPES[type]]++; else return false;
  dirty = true; return true;
}
// एडमिन: सूची + गिनतियाँ + छिपाना/जाँचा हुआ
function adminList() { return BANK().map((t) => { const s = stats[t.id] || {}, f = flags[t.id] || {}; return { id: t.id, src: t.src ? t.src.hi : '', verse: t.verse || '', simple: t.simple.hi, deep: t.deep ? t.deep.hi : '', srcLabel: t.srcLabel || '', tags: t.tags, day: t.day || null, tithi: t.tithi || null, views: s.v || 0, likes: s.l || 0, shares: s.s || 0, skips: s.k || 0, score: Math.round(quality(t.id) * 1000) / 1000, hidden: !!f.hidden, reviewed: !!f.reviewed || !!t.reviewed }; }); }
function setFlag(id, patch) {
  if (!BANK().some((t) => t.id === id)) return false;
  const f = flags[id] = flags[id] || {}; if (typeof patch.hidden === 'boolean') f.hidden = patch.hidden; if (typeof patch.reviewed === 'boolean') f.reviewed = patch.reviewed;
  writeJ(FF, flags); for (const k of Object.keys(picks)) { if (picks[k].main === id || (picks[k].alts || []).includes(id)) { /* छिपाया तो उस दिन का चुनाव दोबारा बनेगा */ if (f.hidden) delete picks[k]; } } writeJ(PF, picks); return true;
}
module.exports = { today, signal, adminList, setFlag, choose, quality };
