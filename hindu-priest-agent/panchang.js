// पंचांग की गणना, बिना किसी बाहरी सेवा या मॉडल के: सूर्य-चंद्र की स्थिति (कम-सटीकता वाले मीयस सूत्र, लगभग 0.02° तक)
// से तिथि, नक्षत्र, योग और चंद्र-मास; और सूर्योदय/सूर्यास्त से राहुकाल व अभिजित मुहूर्त।
// अंतर्निहित सीमाएँ: अधिक मास/क्षय तिथि नहीं देखी जाती; स्थान केवल नीचे की नगर-सूची से मिलता है (न मिले तो नई दिल्ली)।
'use strict';
const fs = require('fs'), path = require('path');
const GEN_LANGS = ['mr', 'gu', 'ta', 'te'];
// tools/translate.js की बनाई चार भाषाओं (मराठी, गुजराती, तमिल, तेलुगु) की नाम-सूची; न हो तो अंग्रेज़ी नाम चलता है
const GEN = {}; GEN_LANGS.forEach((l) => { try { GEN[l] = JSON.parse(fs.readFileSync(path.join(__dirname, 'public', 'i18n-gen', l + '.json'), 'utf8')).pan || {}; } catch (e) { GEN[l] = {}; } });
function loc(x) {   // {hi, en, ...} वाली हर वस्तु में बाकी चार भाषाएँ जोड़ना
  if (Array.isArray(x)) return x.map(loc);
  if (x && typeof x === 'object') {
    if (typeof x.hi === 'string' && typeof x.en === 'string') { const r = { ...x }; GEN_LANGS.forEach((l) => { r[l] = GEN[l][x.hi] || x.en; }); return r; }
    const r = {}; for (const k of Object.keys(x)) r[k] = loc(x[k]); return r;
  }
  return x;
}
const RAD = Math.PI / 180, DAY = 86400000;
const norm360 = (x) => ((x % 360) + 360) % 360;
const jd = (ms) => ms / DAY + 2440587.5;
const T = (ms) => (jd(ms) - 2451545) / 36525;

function sunLon(ms) {                       // सायन सूर्य-देशांतर (अंश)
  const t = T(ms), L0 = 280.46646 + 36000.76983 * t, M = (357.52911 + 35999.05029 * t) * RAD;
  const C = (1.914602 - 0.004817 * t) * Math.sin(M) + (0.019993 - 0.000101 * t) * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M);
  return norm360(L0 + C - 0.00569 - 0.00478 * Math.sin((125.04 - 1934.136 * t) * RAD));
}
const MOON_TERMS = [ // [D, M, M', F, गुणांक (1e-6°)]
  [0, 0, 1, 0, 6288774], [2, 0, -1, 0, 1274027], [2, 0, 0, 0, 658314], [0, 0, 2, 0, 213618], [0, 1, 0, 0, -185116], [0, 0, 0, 2, -114332],
  [2, 0, -2, 0, 58793], [2, -1, -1, 0, 57066], [2, 0, 1, 0, 53322], [2, -1, 0, 0, 45758], [0, 1, -1, 0, -40923], [1, 0, 0, 0, -34720],
  [0, 1, 1, 0, -30383], [2, 0, 0, -2, 15327], [0, 0, 1, 2, -12528], [0, 0, 1, -2, 10980], [4, 0, -1, 0, 10675], [0, 0, 3, 0, 10034],
  [4, 0, -2, 0, 8548], [2, 1, -1, 0, -7888], [2, 1, 0, 0, -6766], [1, 0, -1, 0, -5163], [1, 1, 0, 0, 4987], [2, -1, 1, 0, 4036],
  [2, 0, 2, 0, 3994], [4, 0, 0, 0, 3861], [2, 0, -3, 0, 3665],
];
function moonLon(ms) {                      // सायन चंद्र-देशांतर (अंश)
  const t = T(ms), Lp = 218.3164477 + 481267.88123421 * t, D = (297.8501921 + 445267.1114034 * t) * RAD,
    M = (357.5291092 + 35999.0502909 * t) * RAD, Mp = (134.9633964 + 477198.8675055 * t) * RAD, F = (93.272095 + 483202.0175233 * t) * RAD,
    E = 1 - 0.002516 * t;
  let s = 0;
  for (const [d, m, mp, f, c] of MOON_TERMS) s += c * (Math.abs(m) === 1 ? E : 1) * Math.sin(d * D + m * M + mp * Mp + f * F);
  return norm360(Lp + s / 1e6);
}
const ayanamsa = (ms) => 23.85306 + 1.39694 * T(ms);        // लाहिरी (चित्रपक्ष)
const elong = (ms) => norm360(moonLon(ms) - sunLon(ms));
const sidMoon = (ms) => norm360(moonLon(ms) - ayanamsa(ms)), sidSun = (ms) => norm360(sunLon(ms) - ayanamsa(ms));

function sunTimes(y, m, d, lat, lon) {      // (सूर्योदय, दोपहर, सूर्यास्त) UTC मिलीसेकंड में, NOAA सूत्र
  let noon = Date.UTC(y, m - 1, d, 12) - lon * 4 * 60000;
  for (let i = 0; i < 2; i++) {
    const t = T(noon), L0 = 280.46646 + 36000.76983 * t, e = 0.016708634 - 0.000042037 * t, M = (357.52911 + 35999.05029 * t) * RAD;
    const eps = (23.439291 - 0.0130042 * t) * RAD, y2 = Math.tan(eps / 2) ** 2;
    const eq = 4 / RAD * (y2 * Math.sin(2 * L0 * RAD) - 2 * e * Math.sin(M) + 4 * e * y2 * Math.sin(M) * Math.cos(2 * L0 * RAD) - 0.5 * y2 * y2 * Math.sin(4 * L0 * RAD) - 1.25 * e * e * Math.sin(2 * M));
    noon = Date.UTC(y, m - 1, d, 12) - lon * 4 * 60000 - eq * 60000;
  }
  const dec = Math.asin(Math.sin(23.439291 * RAD) * Math.sin(sunLon(noon) * RAD)), la = lat * RAD;
  const c = (Math.cos(90.833 * RAD) - Math.sin(la) * Math.sin(dec)) / (Math.cos(la) * Math.cos(dec));
  if (c < -1 || c > 1) return null;
  const ha = Math.acos(c) / RAD * 4 * 60000;
  return { rise: Math.round(noon - ha), noon: Math.round(noon), set: Math.round(noon + ha) };
}

// जब कोण (अंश) पहली बार `step` का अगला गुणज पार करे; f(ms) ∈ [0,360)
function nextCross(f, ms, step) {
  const target = (Math.floor(f(ms) / step) + 1) * step; let lo = ms, hi = ms;
  const ok = (x) => { const v = f(x); return (v - target + 540) % 360 - 180 >= 0 || v < f(ms) - 1; };   // पार हो गया?
  for (let i = 0; i < 80; i++) { hi += 1800000; if (((f(hi) - target + 540) % 360) - 180 >= 0 && f(hi) < target + 90 && f(hi) >= target % 360 - 1e-9) break; if (i === 79) return null; }
  lo = hi - 1800000;
  for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; ((f(mid) - target + 540) % 360) - 180 >= 0 ? (hi = mid) : (lo = mid); }
  return Math.round(hi);
}

const N = (hi, en) => ({ hi, en });
const TITHI = [N('प्रतिपदा', 'Pratipada'), N('द्वितीया', 'Dwitiya'), N('तृतीया', 'Tritiya'), N('चतुर्थी', 'Chaturthi'), N('पंचमी', 'Panchami'), N('षष्ठी', 'Shashthi'), N('सप्तमी', 'Saptami'), N('अष्टमी', 'Ashtami'), N('नवमी', 'Navami'), N('दशमी', 'Dashami'), N('एकादशी', 'Ekadashi'), N('द्वादशी', 'Dwadashi'), N('त्रयोदशी', 'Trayodashi'), N('चतुर्दशी', 'Chaturdashi')];
const NAK = [['अश्विनी', 'Ashwini'], ['भरणी', 'Bharani'], ['कृत्तिका', 'Krittika'], ['रोहिणी', 'Rohini'], ['मृगशिरा', 'Mrigashira'], ['आर्द्रा', 'Ardra'], ['पुनर्वसु', 'Punarvasu'], ['पुष्य', 'Pushya'], ['आश्लेषा', 'Ashlesha'], ['मघा', 'Magha'], ['पूर्वा फाल्गुनी', 'Purva Phalguni'], ['उत्तरा फाल्गुनी', 'Uttara Phalguni'], ['हस्त', 'Hasta'], ['चित्रा', 'Chitra'], ['स्वाति', 'Swati'], ['विशाखा', 'Vishakha'], ['अनुराधा', 'Anuradha'], ['ज्येष्ठा', 'Jyeshtha'], ['मूल', 'Mula'], ['पूर्वाषाढ़ा', 'Purva Ashadha'], ['उत्तराषाढ़ा', 'Uttara Ashadha'], ['श्रवण', 'Shravana'], ['धनिष्ठा', 'Dhanishta'], ['शतभिषा', 'Shatabhisha'], ['पूर्वाभाद्रपद', 'Purva Bhadrapada'], ['उत्तराभाद्रपद', 'Uttara Bhadrapada'], ['रेवती', 'Revati']].map((x) => N(...x));
const YOGA = [['विष्कम्भ', 'Vishkambha'], ['प्रीति', 'Priti'], ['आयुष्मान', 'Ayushman'], ['सौभाग्य', 'Saubhagya'], ['शोभन', 'Shobhana'], ['अतिगण्ड', 'Atiganda'], ['सुकर्मा', 'Sukarma'], ['धृति', 'Dhriti'], ['शूल', 'Shula'], ['गण्ड', 'Ganda'], ['वृद्धि', 'Vriddhi'], ['ध्रुव', 'Dhruva'], ['व्याघात', 'Vyaghata'], ['हर्षण', 'Harshana'], ['वज्र', 'Vajra'], ['सिद्धि', 'Siddhi'], ['व्यतीपात', 'Vyatipata'], ['वरीयान', 'Variyan'], ['परिघ', 'Parigha'], ['शिव', 'Shiva'], ['सिद्ध', 'Siddha'], ['साध्य', 'Sadhya'], ['शुभ', 'Shubha'], ['शुक्ल', 'Shukla'], ['ब्रह्म', 'Brahma'], ['ऐन्द्र', 'Aindra'], ['वैधृति', 'Vaidhriti']].map((x) => N(...x));
const MONTH = [['चैत्र', 'Chaitra'], ['वैशाख', 'Vaishakha'], ['ज्येष्ठ', 'Jyeshtha'], ['आषाढ़', 'Ashadha'], ['श्रावण', 'Shravana'], ['भाद्रपद', 'Bhadrapada'], ['आश्विन', 'Ashwin'], ['कार्तिक', 'Kartika'], ['मार्गशीर्ष', 'Margashirsha'], ['पौष', 'Pausha'], ['माघ', 'Magha'], ['फाल्गुन', 'Phalguna']].map((x) => N(...x));
const WEEKDAY = [['रविवार', 'Sunday'], ['सोमवार', 'Monday'], ['मंगलवार', 'Tuesday'], ['बुधवार', 'Wednesday'], ['गुरुवार', 'Thursday'], ['शुक्रवार', 'Friday'], ['शनिवार', 'Saturday']].map((x) => N(...x));
const RASHIS = ['mesha', 'vrishabha', 'mithuna', 'karka', 'simha', 'kanya', 'tula', 'vrishchika', 'dhanu', 'makara', 'kumbha', 'meena'];

// (नगर, अक्षांश, देशांतर), सब भारतीय मानक समय में; मिलान हिंदी या अंग्रेज़ी नाम के किसी हिस्से से
const CITIES = [
  ['नई दिल्ली', 'delhi', 28.6139, 77.209, 'दिल्ली'], ['मुंबई', 'mumbai', 19.076, 72.8777, 'bombay'], ['पुणे', 'pune', 18.5204, 73.8567], ['कोलकाता', 'kolkata', 22.5726, 88.3639, 'calcutta'],
  ['चेन्नई', 'chennai', 13.0827, 80.2707, 'madras'], ['बेंगलुरु', 'bengaluru', 12.9716, 77.5946, 'bangalore', 'बैंगलोर'], ['हैदराबाद', 'hyderabad', 17.385, 78.4867], ['अहमदाबाद', 'ahmedabad', 23.0225, 72.5714],
  ['जयपुर', 'jaipur', 26.9124, 75.7873], ['लखनऊ', 'lucknow', 26.8467, 80.9462], ['कानपुर', 'kanpur', 26.4499, 80.3319], ['वाराणसी', 'varanasi', 25.3176, 82.9739, 'banaras', 'काशी', 'बनारस'],
  ['प्रयागराज', 'prayagraj', 25.4358, 81.8463, 'allahabad', 'इलाहाबाद'], ['आगरा', 'agra', 27.1767, 78.0081], ['मथुरा', 'mathura', 27.4924, 77.6737], ['वृंदावन', 'vrindavan', 27.5806, 77.7006],
  ['हरिद्वार', 'haridwar', 29.9457, 78.1642], ['ऋषिकेश', 'rishikesh', 30.0869, 78.2676], ['देहरादून', 'dehradun', 30.3165, 78.0322], ['चंडीगढ़', 'chandigarh', 30.7333, 76.7794], ['अमृतसर', 'amritsar', 31.634, 74.8723],
  ['भोपाल', 'bhopal', 23.2599, 77.4126], ['इंदौर', 'indore', 22.7196, 75.8577], ['उज्जैन', 'ujjain', 23.1765, 75.7885], ['जबलपुर', 'jabalpur', 23.1815, 79.9864], ['ग्वालियर', 'gwalior', 26.2183, 78.1828],
  ['रायपुर', 'raipur', 21.2514, 81.6296], ['पटना', 'patna', 25.5941, 85.1376], ['गया', 'gaya', 24.7914, 85.0002], ['रांची', 'ranchi', 23.3441, 85.3096], ['भुवनेश्वर', 'bhubaneswar', 20.2961, 85.8245], ['पुरी', 'puri', 19.8135, 85.8312],
  ['गुवाहाटी', 'guwahati', 26.1445, 91.7362], ['नागपुर', 'nagpur', 21.1458, 79.0882], ['नासिक', 'nashik', 19.9975, 73.7898], ['सूरत', 'surat', 21.1702, 72.8311], ['वडोदरा', 'vadodara', 22.3072, 73.1812, 'baroda'], ['राजकोट', 'rajkot', 22.3039, 70.8022],
  ['द्वारका', 'dwarka', 22.2394, 68.9678], ['जोधपुर', 'jodhpur', 26.2389, 73.0243], ['उदयपुर', 'udaipur', 24.5854, 73.7125], ['कोटा', 'kota', 25.2138, 75.8648], ['अजमेर', 'ajmer', 26.4499, 74.6399], ['पुष्कर', 'pushkar', 26.4897, 74.5511],
  ['अयोध्या', 'ayodhya', 26.7922, 82.1998], ['गोरखपुर', 'gorakhpur', 26.7606, 83.3732], ['मेरठ', 'meerut', 28.9845, 77.7064], ['नोएडा', 'noida', 28.5355, 77.391], ['गुरुग्राम', 'gurugram', 28.4595, 77.0266, 'gurgaon', 'गुड़गांव'],
  ['कोच्चि', 'kochi', 9.9312, 76.2673, 'cochin'], ['तिरुवनंतपुरम', 'thiruvananthapuram', 8.5241, 76.9366, 'trivandrum'], ['मदुरै', 'madurai', 9.9252, 78.1198], ['कोयंबटूर', 'coimbatore', 11.0168, 76.9558], ['तिरुपति', 'tirupati', 13.6288, 79.4192],
  ['विशाखापत्तनम', 'visakhapatnam', 17.6868, 83.2185, 'vizag'], ['मैसूरु', 'mysuru', 12.2958, 76.6394, 'mysore'], ['गोवा', 'goa', 15.4909, 73.8278, 'panaji'], ['श्रीनगर', 'srinagar', 34.0837, 74.7973], ['जम्मू', 'jammu', 32.7266, 74.857],
].map(([hi, en, lat, lon, ...alias]) => ({ hi, en, lat, lon, keys: [hi, en, ...alias].map((x) => x.toLowerCase()) }));
const DEFAULT_CITY = CITIES[0];
function findCity(place) {
  const p = String(place || '').toLowerCase().trim();
  if (!p) return null;
  return CITIES.find((c) => c.keys.some((k) => p.includes(k))) || null;
}


// ---- अतिरिक्त: चंद्र का उदय/अस्त, करण, राशियाँ, संवत, यमगण्ड/गुलिक, चौघड़िया, अधिक मास और पर्व ----
const MOON_LAT = [[0, 0, 0, 1, 5128122], [0, 0, 1, 1, 280602], [0, 0, 1, -1, 277693], [2, 0, 0, -1, 173237], [2, 0, -1, 1, 55413], [2, 0, -1, -1, 46271], [2, 0, 0, 1, 32573], [0, 0, 2, 1, 17198], [2, 0, 1, -1, 9266], [0, 0, 2, -1, 8822], [2, -1, 0, -1, 8216], [2, 0, -2, -1, 4324], [2, 0, 1, 1, 4200], [2, 1, 0, -1, -3359]];
function moonLat(ms) {
  const t = T(ms), D = (297.8501921 + 445267.1114034 * t) * RAD, M = (357.5291092 + 35999.0502909 * t) * RAD, Mp = (134.9633964 + 477198.8675055 * t) * RAD, F = (93.272095 + 483202.0175233 * t) * RAD, E = 1 - 0.002516 * t;
  let s = 0; for (const [d, m, mp, f, c] of MOON_LAT) s += c * (Math.abs(m) === 1 ? E : 1) * Math.sin(d * D + m * M + mp * Mp + f * F);
  return s / 1e6;
}
function moonAlt(ms, lat, lon) {
  const lam = moonLon(ms) * RAD, beta = moonLat(ms) * RAD, eps = (23.4393 - 0.0130042 * T(ms)) * RAD;
  const ra = Math.atan2(Math.sin(lam) * Math.cos(eps) - Math.tan(beta) * Math.sin(eps), Math.cos(lam)), dec = Math.asin(Math.sin(beta) * Math.cos(eps) + Math.cos(beta) * Math.sin(eps) * Math.sin(lam));
  const gmst = norm360(280.46061837 + 360.98564736629 * (jd(ms) - 2451545)), ha = (gmst + lon) * RAD - ra, la = lat * RAD;
  return Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(ha)) / RAD;
}
function moonRiseSet(y, mo, d, lat, lon) {     // भारतीय तारीख़ के भीतर (00:00–24:00 IST) चंद्रोदय/चंद्रास्त; न हो तो null
  const t0 = Date.UTC(y, mo - 1, d) - 19800000, H0 = 0.125, f = (x) => moonAlt(x, lat, lon) - H0, out = { rise: null, set: null };
  let a = t0, fa = f(a);
  for (let x = t0 + 600000; x <= t0 + DAY; x += 600000) {
    const fb = f(x);
    if ((fa < 0) !== (fb < 0)) { let lo = a, hi = x; for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; ((f(mid) < 0) === (fa < 0)) ? (lo = mid) : (hi = mid); } const r = Math.round(hi); if (fa < 0 && out.rise == null) out.rise = r; else if (fa >= 0 && out.set == null) out.set = r; }
    a = x; fa = fb;
  }
  return out;
}
const KARANA_REP = [N('बव', 'Bava'), N('बालव', 'Balava'), N('कौलव', 'Kaulava'), N('तैतिल', 'Taitila'), N('गर', 'Gara'), N('वणिज', 'Vanija'), N('विष्टि (भद्रा)', 'Vishti (Bhadra)')];
const KARANA_FIX = { 0: N('किंस्तुघ्न', 'Kimstughna'), 57: N('शकुनि', 'Shakuni'), 58: N('चतुष्पद', 'Chatushpada'), 59: N('नाग', 'Naga') };
const karanaName = (k) => KARANA_FIX[k] || KARANA_REP[(k - 1) % 7];
const RASHI_NAME = [N('मेष', 'Mesha'), N('वृषभ', 'Vrishabha'), N('मिथुन', 'Mithuna'), N('कर्क', 'Karka'), N('सिंह', 'Simha'), N('कन्या', 'Kanya'), N('तुला', 'Tula'), N('वृश्चिक', 'Vrishchika'), N('धनु', 'Dhanu'), N('मकर', 'Makara'), N('कुंभ', 'Kumbha'), N('मीन', 'Meena')];
const YAMA_SEG = [5, 4, 3, 2, 1, 7, 6], GULIKA_SEG = [7, 6, 5, 4, 3, 2, 1];
const CHO = [N('उद्वेग', 'Udveg'), N('चल', 'Chal'), N('लाभ', 'Labh'), N('अमृत', 'Amrit'), N('काल', 'Kaal'), N('शुभ', 'Shubh'), N('रोग', 'Rog')], CHO_DAY_START = [0, 3, 6, 2, 5, 1, 4], CHO_KIND = ['bad', 'mid', 'good', 'good', 'bad', 'good', 'bad'];
function choghadiya(wd, rise, set, nextRise) {
  const mk = (start, a, b) => Array.from({ length: 8 }, (_, i) => { const idx = (start + i) % 7; return { name: CHO[idx], kind: CHO_KIND[idx], from: Math.round(a + ((b - a) / 8) * i), to: Math.round(a + ((b - a) / 8) * (i + 1)) }; });
  return { day: mk(CHO_DAY_START[wd], rise, set), night: mk((CHO_DAY_START[wd] + 5) % 7, set, nextRise) };
}
const newMoonBefore = (ms) => { let t = ms - (elong(ms) / 12.19) * DAY; for (let i = 0; i < 4; i++) { const e = ((elong(t) + 180) % 360) - 180; t -= (e / 12.19) * DAY; } return t; };
const newMoonAfter = (tn) => { let t = tn + 29.53 * DAY; for (let i = 0; i < 4; i++) { const e = ((elong(t) + 180) % 360) - 180; t -= (e / 12.19) * DAY; } return t; };
function lunarMonthAt(ms) {   // अमांत मास का क्रमांक (0 चैत्र ... 11 फाल्गुन) और अधिक मास का संकेत (बिना संक्रांति वाला चंद्र-मास)
  const tn = newMoonBefore(ms), nn = newMoonAfter(tn), s0 = Math.floor(sidSun(tn) / 30), s1 = Math.floor(sidSun(nn) / 30);
  return { idx: (s0 + 1) % 12, adhik: s0 === s1, tn: Math.round(tn / 3600000) };
}
const ADHIK = N('अधिक', 'Adhik');
// पर्व: [हिंदी, English, अमांत मास (0-11), तिथि क्रमांक (1-30), समय-नियम]। नियम: sunrise, madhyahna, aparahna, pradosh, nishitha
const FEST = [
  ['गुड़ी पड़वा / उगादि / चैत्र नवरात्रि आरंभ', 'Gudi Padwa / Ugadi / Chaitra Navratri begins', 0, 1, 'sunrise'], ['रामनवमी', 'Ram Navami', 0, 9, 'madhyahna'], ['हनुमान जयंती', 'Hanuman Jayanti', 0, 15, 'sunrise'],
  ['अक्षय तृतीया', 'Akshaya Tritiya', 1, 3, 'madhyahna'], ['बुद्ध पूर्णिमा', 'Buddha Purnima', 1, 15, 'sunrise'], ['जगन्नाथ रथ यात्रा', 'Jagannath Rath Yatra', 3, 2, 'sunrise'], ['गुरु पूर्णिमा', 'Guru Purnima', 3, 15, 'sunrise'],
  ['नाग पंचमी', 'Nag Panchami', 4, 5, 'madhyahna'], ['रक्षा बंधन', 'Raksha Bandhan', 4, 15, 'aparahna', 'day'], ['कृष्ण जन्माष्टमी', 'Krishna Janmashtami', 4, 23, 'nishitha'],
  ['हरतालिका तीज', 'Hartalika Teej', 5, 3, 'sunrise'], ['गणेश चतुर्थी', 'Ganesh Chaturthi', 5, 4, 'madhyahna'], ['राधा अष्टमी', 'Radha Ashtami', 5, 8, 'madhyahna'], ['अनंत चतुर्दशी', 'Anant Chaturdashi', 5, 14, 'sunrise'],
  ['शारदीय नवरात्रि आरंभ', 'Sharad Navratri begins', 6, 1, 'sunrise'], ['दुर्गा अष्टमी', 'Durga Ashtami', 6, 8, 'sunrise'], ['महानवमी', 'Maha Navami', 6, 9, 'sunrise'], ['विजयादशमी (दशहरा)', 'Vijayadashami (Dussehra)', 6, 10, 'aparahna'], ['शरद पूर्णिमा', 'Sharad Purnima', 6, 15, 'pradosh'],
  ['करवा चौथ', 'Karwa Chauth', 6, 19, 'pradosh'], ['धनतेरस', 'Dhanteras', 6, 28, 'pradosh'], ['दीपावली (लक्ष्मी पूजन)', 'Diwali (Lakshmi Pujan)', 6, 30, 'pradosh'],
  ['गोवर्धन पूजा', 'Govardhan Puja', 7, 1, 'sunrise'], ['भाई दूज', 'Bhai Dooj', 7, 2, 'aparahna'], ['छठ पूजा (संध्या अर्घ्य)', 'Chhath Puja (evening arghya)', 7, 6, 'pradosh'], ['देवउठनी एकादशी', 'Dev Uthani Ekadashi', 7, 11, 'sunrise'], ['कार्तिक पूर्णिमा', 'Kartik Purnima', 7, 15, 'pradosh'],
  ['गीता जयंती', 'Gita Jayanti', 8, 11, 'sunrise'], ['तुलसी विवाह', 'Tulsi Vivah', 7, 12, 'sunrise'], ['वैकुंठ एकादशी', 'Vaikuntha Ekadashi', 9, 11, 'sunrise'], ['रथ सप्तमी', 'Ratha Saptami', 10, 7, 'sunrise'], ['महालया (सर्वपितृ) अमावस्या', 'Mahalaya (Sarva Pitru) Amavasya', 5, 30, 'aparahna'], ['वसंत पंचमी', 'Vasant Panchami', 10, 5, 'madhyahna'], ['महाशिवरात्रि', 'Maha Shivratri', 10, 29, 'nishitha'], ['होलिका दहन', 'Holika Dahan', 11, 15, 'pradosh', 'night'],
].map(([hi, en, month, tithi, rule, noBhadra]) => ({ name: N(hi, en), month, tithi, rule, noBhadra }));

// ---- तिथि का महत्व: परंपरागत, सर्वमान्य मान्यताएँ संक्षेप में (कृष्ण पक्ष में अलग हो तो SIG_K) ----
const SIG = [
  N('पक्ष का पहला दिन। नए कार्य और संकल्प आरंभ करने के लिए शुभ; अग्नि देव और चंद्र देव का स्मरण।', 'First day of the paksha. Good for starting new work and resolutions; remember Agni and the Moon.'),
  N('ब्रह्मा जी की तिथि। सामान्य शुभ कार्य, पूजा-पाठ और सात्विक कर्म के लिए अनुकूल।', 'Tithi of Brahma. Favourable for ordinary auspicious work, worship and good deeds.'),
  N('गौरी (पार्वती) की उपासना की तिथि। तीज और अक्षय तृतीया जैसे पर्व इसी तिथि पर आते हैं; दान-पुण्य का विशेष फल माना गया है।', 'Tithi of Gauri (Parvati). Festivals like Teej and Akshaya Tritiya fall on it; charity is held to give special merit.'),
  N('विनायक चतुर्थी: गणेश जी की पूजा, दूर्वा और मोदक अर्पण, विघ्न दूर करने के लिए व्रत।', 'Vinayaka Chaturthi: worship Ganesh with durva and modak, and fast to remove obstacles.'),
  N('नाग देवता और देवी (सरस्वती, लक्ष्मी) की उपासना। वसंत पंचमी और नाग पंचमी इसी तिथि पर आती हैं।', 'Worship of the Nagas and the Goddess (Saraswati, Lakshmi). Vasant Panchami and Nag Panchami fall on it.'),
  N('कार्तिकेय (स्कंद) और षष्ठी देवी की पूजा; संतान की रक्षा और सुख के लिए व्रत (जैसे छठ)।', 'Worship of Kartikeya (Skanda) and Shashthi Devi; fasts for the welfare of children (such as Chhath).'),
  N('सूर्य उपासना की तिथि: सूर्योदय पर जल से अर्घ्य और सूर्य मंत्र या आदित्य हृदय का पाठ।', 'Tithi of Surya: offer water to the rising Sun and recite a Surya mantra or the Aditya Hridayam.'),
  N('माँ दुर्गा की तिथि: नवरात्रि की अष्टमी पर कन्या पूजन और हवन।', 'Tithi of Goddess Durga: kanya pujan and havan on the Ashtami of Navratri.'),
  N('दुर्गा पूजन और कन्या भोज (महानवमी)। चैत्र शुक्ल नवमी को रामनवमी भी मनाई जाती है।', 'Durga puja and kanya bhoj (Maha Navami). Ram Navami is celebrated on Chaitra Shukla Navami.'),
  N('धर्म और विजय की तिथि (विजयादशमी)। दान-पुण्य और शुभ कार्यों के आरंभ के लिए मान्य।', 'Tithi of dharma and victory (Vijayadashami). Held good for charity and starting auspicious work.'),
  N('भगवान विष्णु का व्रत: अन्न त्यागकर या फलाहार से उपवास, तुलसी-दल से पूजा, विष्णु सहस्रनाम या भजन। व्रत का पारण द्वादशी को सूर्योदय के बाद।', 'Vishnu\'s fast: abstain from grain (or take only fruit), worship with tulsi leaves, Vishnu Sahasranama or bhajans. Break the fast on Dwadashi after sunrise.'),
  N('द्वादशी (बारस): एकादशी व्रत का पारण (व्रत खोलना) सूर्योदय के बाद; विष्णु पूजन, तुलसी सेवा और ज़रूरतमंद को दान।', 'Dwadashi (Baras/Barah): break the Ekadashi fast after sunrise; Vishnu puja, tulsi seva and charity to those in need.'),
  N('प्रदोष व्रत: शाम को (सूर्यास्त के आसपास) शिव जी का अभिषेक और पूजन। धनतेरस भी इसी तिथि पर होती है।', 'Pradosh vrat: abhishek and worship of Shiva in the evening around sunset. Dhanteras also falls on this tithi.'),
  N('शिव उपासना की तिथि। कृष्ण पक्ष में मासिक शिवरात्रि; शुक्ल पक्ष में नृसिंह चतुर्दशी और अनंत चतुर्दशी जैसे पर्व।', 'Tithi of Shiva worship. Masik Shivratri in Krishna paksha; Narasimha and Anant Chaturdashi in Shukla paksha.'),
];
const SIG_K = { 3: N('संकष्टी चतुर्थी: गणेश जी का व्रत; चंद्रोदय पर अर्घ्य देकर व्रत खोला जाता है।', 'Sankashti Chaturthi: Ganesh fast, broken after offering arghya at moonrise.'),
  7: N('कृष्ण अष्टमी: कालाष्टमी पर कालभैरव की पूजा; श्रावण कृष्ण अष्टमी को श्रीकृष्ण जन्माष्टमी।', 'Krishna Ashtami: Kalabhairava puja on Kalashtami; Krishna Janmashtami falls on Shravana Krishna Ashtami.') };
const SIG_PURNIMA = N('पूर्ण चंद्र की तिथि: नदी स्नान और दान, सत्यनारायण कथा, लक्ष्मी-विष्णु पूजन और कई व्रत।', 'Full-moon tithi: river bath and charity, Satyanarayan katha, Lakshmi-Vishnu puja and many fasts.');
const SIG_AMAVASYA = N('पितरों की तिथि: तर्पण, श्राद्ध, दान और दीपदान। इस दिन नए कार्य आरंभ करने से बचा जाता है; दीपावली की अमावस्या पर लक्ष्मी पूजन।', 'Tithi of the ancestors: tarpan, shraddha, charity and lamp offerings. New ventures are usually avoided; Lakshmi puja on Diwali Amavasya.');
const tithiNote = (idx, shukla) => (idx === 14 ? (shukla ? SIG_PURNIMA : SIG_AMAVASYA) : (!shukla && SIG_K[idx]) || SIG[idx]);
const HOLI = N('होली (धुलेंडी)', 'Holi (Dhulandi)'), SANKRANTI = N('मकर संक्रांति / पोंगल / उत्तरायण / माघ बिहू', 'Makar Sankranti / Pongal / Uttarayan / Magh Bihu'), LOHRI = N('लोहड़ी / भोगी', 'Lohri / Bhogi'), MESHA = N('मेष संक्रांति (बैसाखी / विशु / पुथांडु)', 'Mesha Sankranti (Baisakhi / Vishu / Puthandu)'), ONAM = N('ओणम (तिरुवोणम)', 'Onam (Thiruvonam)');
const FEST_CACHE = new Map();
function festivalMap(year, place) {   // {'YYYY-MM-DD': [नाम...]}: पूरे वर्ष के लिए एक बार गणना
  const city = findCity(place) || DEFAULT_CITY, key = year + '|' + city.hi;
  if (FEST_CACHE.has(key)) return FEST_CACHE.get(key);
  const out = {}, add = (date, n) => { (out[date] = out[date] || []).push(n); }, iso = (ms) => new Date(ms).toISOString().slice(0, 10);
  const rows = []; for (let ms = Date.UTC(year, 0, 1) - DAY; ms <= Date.UTC(year, 11, 31) + DAY; ms += DAY) {
    const dt = new Date(ms), st = sunTimes(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate(), city.lat, city.lon); if (!st) continue;
    rows.push({ date: iso(ms), rise: st.rise, set: st.set, mon: lunarMonthAt(st.rise) });
  }
  const tAt = (ms) => Math.floor(elong(ms) / 12) + 1;
  const when = (r, rule, nextRise) => ({ sunrise: r.rise, madhyahna: r.rise + (r.set - r.rise) * 0.5, aparahna: r.rise + (r.set - r.rise) * 0.7, pradosh: r.set + 4320000, nishitha: r.set + ((nextRise || r.rise + DAY) - r.set) / 2 })[rule];
  const kOf = (x) => Math.floor(elong(x) / 6), isBhadra = (x) => { const k = kOf(x); return k >= 1 && k <= 56 && (k - 1) % 7 === 6; };
  FEST.forEach((f) => {
    // हर चंद्र-मास में: नियम-समय पर तिथि; भद्रा रोके तो (भद्रा रात में ही उतर जाए तो उसी रात, नहीं तो अगला दिन); वरना सूर्योदय की तिथि; वरना दिन में कभी भी
    const ok = (x) => { if (tAt(x) !== f.tithi) return null; const m = lunarMonthAt(x); return !m.adhik && m.idx === f.month ? m : null; };
    const groups = new Map(), G = (m) => { if (!groups.has(m.tn)) groups.set(m.tn, { strict: null, blocked: null, rise: null, day: null }); return groups.get(m.tn); };
    rows.forEach((r, i) => {
      const nr = rows[i + 1] ? rows[i + 1].rise : r.rise + DAY, wt = when(r, f.rule, nr);
      const ms = ok(wt);
      if (ms) { const g = G(ms); if (f.noBhadra && isBhadra(wt)) { let e = wt; while (e < nr && isBhadra(e)) e += 600000; g.blocked = (f.noBhadra === 'night' && e <= r.set + (nr - r.set) * 0.5 && ok(e)) ? { same: i } : { next: i + 1 }; } else if (g.strict == null) g.strict = i; }
      const mr = ok(r.rise); if (mr) { const g = G(mr); if (g.rise == null) g.rise = i; }
      for (const q of [0.25, 0.5, 0.75, 1]) { const m2 = ok(r.rise + (r.set - r.rise) * q); if (m2) { const g = G(m2); if (g.day == null) g.day = i; break; } }
    });
    groups.forEach((g) => {
      const i = g.strict != null ? g.strict : g.blocked ? (g.blocked.same != null ? g.blocked.same : g.blocked.next) : g.rise != null ? g.rise : g.day;
      if (i != null && rows[i] && rows[i].date.slice(0, 4) === String(year)) add(rows[i].date, f.name);
    });
    if (f.name.en === 'Holika Dahan') { const day = Object.keys(out).find((k) => out[k].includes(f.name)); if (day) add(iso(Date.parse(day) + DAY), HOLI); }
  });
  // सौर पर्व: सूर्य के प्रवेश का दिन (प्रवेश दिन में सूर्यास्त से पहले हो तो उसी दिन, वरना अगले दिन)
  const sankranti = (test, name, extra) => rows.forEach((r, i) => { const nx = rows[i + 1]; if (nx && r.date.slice(0, 4) === String(year) && test(sidSun(r.rise), sidSun(nx.rise))) { let lo = r.rise, hi = nx.rise; for (let k = 0; k < 30; k++) { const mid = (lo + hi) / 2; test(sidSun(r.rise), sidSun(mid)) ? (hi = mid) : (lo = mid); } const day = hi <= r.set ? r.date : nx.date; add(day, name); if (extra) add(iso(Date.parse(day) - DAY), extra); } });
  sankranti((a0, a1) => a0 < 270 && a1 >= 270 && a1 < 280, SANKRANTI, LOHRI);
  sankranti((a0, a1) => a0 > 350 && (a1 < 10 || a1 >= 360), MESHA);
  rows.forEach((r) => { if (r.date.slice(0, 4) !== String(year)) return; const sl = sidSun(r.rise); if (sl >= 120 && sl < 150 && Math.floor(sidMoon(r.rise + (r.set - r.rise) / 2) / (360 / 27)) === 21 && !(out[iso(Date.parse(r.date) - DAY)] || []).includes(ONAM)) add(r.date, ONAM); });
  FEST_CACHE.set(key, out); if (FEST_CACHE.size > 40) FEST_CACHE.delete(FEST_CACHE.keys().next().value);
  return out;
}

function ist(ms) { return new Date(ms + 19800000); }       // भारतीय समय के घटक पढ़ने के लिए
function compute(dateStr, place) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr || ''); if (!m) throw new Error('bad date');
  const [y, mo, d] = [+m[1], +m[2], +m[3]];
  const city = findCity(place), c = city || DEFAULT_CITY, st = sunTimes(y, mo, d, c.lat, c.lon);
  if (!st) throw new Error('no sunrise');
  const wd = new Date(Date.UTC(y, mo - 1, d)).getUTCDay(), at = st.rise;
  const el = elong(at), tNo = Math.floor(el / 12) + 1, shukla = tNo <= 15, ti = (tNo - 1) % 15;
  const tithi = ti === 14 ? (shukla ? N('पूर्णिमा', 'Purnima') : N('अमावस्या', 'Amavasya')) : TITHI[ti];
  const tEnd = nextCross(elong, at, 12), sm = sidMoon(at), nIdx = Math.floor(sm / (360 / 27)), nEnd = nextCross(sidMoon, at, 360 / 27);
  const yIdx = Math.floor(norm360(sm + sidSun(at)) / (360 / 27));
  // चंद्र-मास: पिछली अमावस्या पर सूर्य जिस राशि में था (अमांत), उत्तर भारत की पूर्णिमांत परंपरा में कृष्ण पक्ष अगले मास का गिना जाता है
  let tn = at - (el / 12.19) * DAY; for (let i = 0; i < 4; i++) { const e = ((elong(tn) + 180) % 360) - 180; tn -= (e / 12.19) * DAY; }
  const amanta = (Math.floor(sidSun(tn) / 30) + 1) % 12, month = MONTH[(amanta + (shukla ? 0 : 1)) % 12];
  const dayLen = st.set - st.rise, seg = dayLen / 8, RAHU = [8, 2, 7, 5, 6, 4, 3][wd], mu = dayLen / 15;
  const nxt = (() => { const n = new Date(Date.UTC(y, mo - 1, d + 1)), q = sunTimes(n.getUTCFullYear(), n.getUTCMonth() + 1, n.getUTCDate(), c.lat, c.lon); return q ? q.rise : st.rise + DAY; })();
  const kIdx = Math.floor(el / 6), kEnd = nextCross(elong, at, 6), mr = moonRiseSet(y, mo, d, c.lat, c.lon), seg8 = (n) => ({ from: Math.round(st.rise + seg * (n - 1)), to: Math.round(st.rise + seg * n) });
  const lm = lunarMonthAt(at), gm = mo, vsYear = (lm.idx <= 8 || gm >= 10) && (lm.idx <= 8 ? true : gm >= 10) ? y + 57 : y + 56;
  const moonSign = Math.floor(sm / 30), sunSign = Math.floor(sidSun(at) / 30), moonSignEnd = nextCross(sidMoon, at, 30);
  const tz = 'Asia/Kolkata';
  return loc({
    date: dateStr, weekday: wd, weekdayName: WEEKDAY[wd], tz,
    place: { hi: c.hi, en: c.en === 'delhi' ? 'New Delhi' : c.en.replace(/^./, (x) => x.toUpperCase()), matched: !!city },
    tithi: { note: tithiNote(ti, shukla), no: tNo, idx: ti, name: tithi, paksha: shukla ? N('शुक्ल', 'Shukla') : N('कृष्ण', 'Krishna'), shukla, end: tEnd },
    nakshatra: { idx: nIdx, name: NAK[nIdx], end: nEnd }, yoga: { idx: yIdx, name: YOGA[yIdx] }, month,
    sunrise: st.rise, sunset: st.set,
    rahu: { from: Math.round(st.rise + seg * (RAHU - 1)), to: Math.round(st.rise + seg * RAHU) },
    abhijit: { from: Math.round(st.rise + mu * 7), to: Math.round(st.rise + mu * 8) },
    yamaganda: seg8(YAMA_SEG[wd]), gulika: seg8(GULIKA_SEG[wd]),
    karana: { name: karanaName(kIdx), end: kEnd }, moonrise: mr.rise, moonset: mr.set,
    moonSign: { name: RASHI_NAME[moonSign], end: moonSignEnd }, sunSign: { name: RASHI_NAME[sunSign] },
    samvat: { vikram: vsYear, shaka: vsYear - 135 }, adhik: lm.adhik ? ADHIK : null,
    choghadiya: choghadiya(wd, st.rise, st.set, nxt),
    festivals: (festivalMap(y, place)[dateStr] || []),
  });
}

// ---- शुभ रंग/अंक/दिशा और आज का उपाय: वार और तिथि से तय की हुई तालिका (मॉडल बंद हो तब भी यही चलती है) ----
const DAYTAB = [ // रंग, अंक, दिशा, देवता, मंत्र
  [N('लाल / केसरिया', 'Red / saffron'), 1, N('पूर्व', 'East'), N('सूर्य देव', 'Surya Dev'), N('ताँबे के लोटे से सूर्य को जल चढ़ाएँ', 'offer water to the Sun from a copper pot'), 'ॐ घृणि सूर्याय नमः'],
  [N('सफ़ेद', 'White'), 2, N('उत्तर-पश्चिम', 'North-west'), N('शिव जी', 'Lord Shiva'), N('शिवलिंग पर जल या कच्चा दूध चढ़ाएँ', 'offer water or raw milk on the Shivling'), 'ॐ नमः शिवाय'],
  [N('लाल', 'Red'), 9, N('दक्षिण', 'South'), N('हनुमान जी', 'Lord Hanuman'), N('हनुमान जी को सिंदूर-चोला या गुड़-चना अर्पित करें', 'offer sindoor or jaggery and gram to Hanuman'), 'ॐ हनुमते नमः'],
  [N('हरा', 'Green'), 5, N('उत्तर', 'North'), N('गणेश जी', 'Lord Ganesh'), N('गणेश जी को दूर्वा चढ़ाएँ', 'offer durva grass to Ganesh'), 'ॐ गं गणपतये नमः'],
  [N('पीला', 'Yellow'), 3, N('उत्तर-पूर्व', 'North-east'), N('भगवान विष्णु', 'Lord Vishnu'), N('विष्णु जी को पीले फूल या पीली मिठाई अर्पित करें', 'offer yellow flowers or sweets to Vishnu'), 'ॐ नमो भगवते वासुदेवाय'],
  [N('सफ़ेद / गुलाबी', 'White / pink'), 6, N('दक्षिण-पूर्व', 'South-east'), N('माँ लक्ष्मी', 'Goddess Lakshmi'), N('माँ लक्ष्मी के आगे घी का दीपक जलाएँ', 'light a ghee lamp before Goddess Lakshmi'), 'ॐ श्रीं महालक्ष्म्यै नमः'],
  [N('नीला', 'Blue'), 8, N('पश्चिम', 'West'), N('शनि देव और हनुमान जी', 'Shani Dev and Hanuman'), N('पीपल के नीचे सरसों के तेल का दीपक जलाएँ', 'light a mustard-oil lamp under a peepal tree'), 'ॐ शं शनैश्चराय नमः'],
];
const TITHITAB = { 3: [N('गणेश जी', 'Lord Ganesh'), N('गणेश जी को दूर्वा चढ़ाएँ', 'offer durva grass to Ganesh'), 'ॐ गं गणपतये नमः'], 7: [N('माँ दुर्गा', 'Goddess Durga'), N('माँ दुर्गा को लाल पुष्प अर्पित करें', 'offer red flowers to Goddess Durga'), 'ॐ दुं दुर्गायै नमः'],
  10: [N('भगवान विष्णु', 'Lord Vishnu'), N('विष्णु जी को तुलसी-दल अर्पित करें और संभव हो तो व्रत रखें', 'offer tulsi leaves to Vishnu and keep a fast if you can'), 'ॐ नमो भगवते वासुदेवाय'], 12: [N('शिव जी', 'Lord Shiva'), N('प्रदोष काल में शिवलिंग पर जल चढ़ाएँ', 'offer water on the Shivling at pradosh time'), 'ॐ नमः शिवाय'] };
function lucky(p) {
  const row = DAYTAB[p.weekday], t = TITHITAB[p.tithi.idx];
  const special = p.tithi.idx === 14 ? (p.tithi.shukla ? [N('श्री सत्यनारायण / चंद्र देव', 'Lord Satyanarayan / Chandra'), N('सत्यनारायण जी का स्मरण करें और खीर या दूध का दान करें', 'remember Satyanarayan and donate kheer or milk'), 'ॐ नमो नारायणाय'] : [N('पितृ देव', 'the ancestors'), N('संध्या को दीपक जलाएँ और ज़रूरतमंद को भोजन कराएँ', 'light a lamp at dusk and feed someone in need'), 'ॐ पितृ देवताभ्यो नमः']) : null;
  const u = special || t || [row[3], row[4], row[5]];
  return loc({ color: row[0], number: row[1], direction: row[2], upay: { deity: u[0], act: u[1], mantra: u[2] }, src: 'table' });
}
// अनुवाद के लिए: सभी हिंदी नाम और वाक्यांश (tools/translate.js इन्हें पढ़ता है)
function names() {
  const out = new Set(), add = (x) => { if (x && typeof x.hi === 'string') out.add(x.hi); };
  [TITHI, NAK, YOGA, MONTH, WEEKDAY].forEach((a) => a.forEach(add));
  ['पूर्णिमा', 'अमावस्या', 'शुक्ल', 'कृष्ण'].forEach((h) => out.add(h));
  CITIES.forEach((c) => out.add(c.hi));
  DAYTAB.forEach((r) => [r[0], r[2], r[3], r[4]].forEach(add));
  Object.values(TITHITAB).forEach((r) => [r[0], r[1]].forEach(add));
  add(DAYTAB[0][3]); out.add('श्री सत्यनारायण / चंद्र देव'); out.add('सत्यनारायण जी का स्मरण करें और खीर या दूध का दान करें'); out.add('पितृ देव'); out.add('संध्या को दीपक जलाएँ और ज़रूरतमंद को भोजन कराएँ');
  SIG.forEach(add); Object.values(SIG_K).forEach(add); add(SIG_PURNIMA); add(SIG_AMAVASYA); KARANA_REP.forEach(add); Object.values(KARANA_FIX).forEach(add); RASHI_NAME.forEach(add); CHO.forEach(add); add(ADHIK); add(HOLI); add(SANKRANTI); add(LOHRI); add(MESHA); add(ONAM); FEST.forEach((f) => add(f.name));
  return [...out];
}
module.exports = { compute, lucky, findCity, RASHIS, CITIES, names, festivalMap };
