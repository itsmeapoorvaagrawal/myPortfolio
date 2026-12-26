#!/usr/bin/env node
// पंचांग की गणना की जाँच: हमारे सूत्रों की तुलना एक स्वतंत्र खगोल-पुस्तकालय (astronomy-engine) से।
//   npm install --no-save astronomy-engine     (केवल जाँच के लिए; ऐप की निर्भरता नहीं)
//   node tools/accuracy-check.js [--years 2024-2032] [--json]
// यह केवल खगोलीय मात्राओं (सूर्य/चंद्र की स्थिति, तिथि के अंत का समय, सूर्योदय/सूर्यास्त, चंद्रोदय) की तुलना करती है;
// त्योहारों की तिथियाँ और परंपरा-आधारित नियम (अधिक मास, क्षय तिथि, भद्रा) इससे सिद्ध नहीं होते।
'use strict';
let A; try { A = require('astronomy-engine'); } catch (e) { console.error('पहले चलाइए: npm install --no-save astronomy-engine'); process.exit(1); }
const P = require('../panchang.js'), I = P.internals;
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const [y0, y1] = String(arg('--years', '2024-2032')).split('-').map(Number);
const CITY = ['delhi', 'mumbai', 'chennai', 'kolkata', 'jaipur'].map((n) => P.findCity(n)).filter(Boolean);
const stat = (a) => { if (!a.length) return { n: 0 }; const s = [...a].sort((x, y) => x - y); return { n: a.length, mean: +(a.reduce((p, c) => p + c, 0) / a.length).toFixed(4), p95: +s[Math.floor(s.length * 0.95)].toFixed(4), max: +s[s.length - 1].toFixed(4) }; };
const dAng = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
const R = { sunDeg: [], moonDeg: [], tithiEndMin: [], sunriseMin: [], sunsetMin: [], moonriseMin: [] };
const step = 7 * 864e5;
for (let t = Date.UTC(y0, 0, 3, 6); t < Date.UTC(y1 + 1, 0, 1); t += step) {   // हर सप्ताह एक नमूना
  const d = new Date(t);
  R.sunDeg.push(dAng(I.sunLon(t), A.SunPosition(d).elon));
  R.moonDeg.push(dAng(I.moonLon(t), A.EclipticGeoMoon(d).lon));
  // तिथि का अंत: चंद्र-सूर्य के बीच के कोण का अगला 12° का गुणज
  const ours = I.nextCross(I.elong, t, 12), target = (Math.floor(I.elong(t) / 12) + 1) * 12 % 360;
  if (ours) { const th = A.SearchMoonPhase(target, new Date(ours - 36e5 * 8), 1); if (th) R.tithiEndMin.push(Math.abs(th.date.getTime() - ours) / 6e4); }
  const dt = new Date(t), y = dt.getUTCFullYear(), m = dt.getUTCMonth() + 1, dd = dt.getUTCDate();
  CITY.forEach((c) => {
    const st = I.sunTimes(y, m, dd, c.lat, c.lon), obs = new A.Observer(c.lat, c.lon, 0), day0 = new Date(Date.UTC(y, m - 1, dd) - 19800000);
    if (st) {
      const rise = A.SearchRiseSet(A.Body.Sun, obs, +1, day0, 1), set = A.SearchRiseSet(A.Body.Sun, obs, -1, day0, 1);
      if (rise) R.sunriseMin.push(Math.abs(rise.date.getTime() - st.rise) / 6e4); if (set) R.sunsetMin.push(Math.abs(set.date.getTime() - st.set) / 6e4);
    }
    const mr = I.moonRiseSet(y, m, dd, c.lat, c.lon), mrA = A.SearchRiseSet(A.Body.Moon, obs, +1, day0, 1);
    if (mr.rise && mrA && Math.abs(mrA.date.getTime() - day0.getTime()) < 864e5) R.moonriseMin.push(Math.abs(mrA.date.getTime() - mr.rise) / 6e4);
  });
}
const out = { years: [y0, y1], samplesPerWeek: 1, cities: CITY.map((c) => c.en), library: 'astronomy-engine', 'sun_longitude_deg': stat(R.sunDeg), 'moon_longitude_deg': stat(R.moonDeg), 'tithi_end_minutes': stat(R.tithiEndMin), 'sunrise_minutes': stat(R.sunriseMin), 'sunset_minutes': stat(R.sunsetMin), 'moonrise_minutes': stat(R.moonriseMin) };
if (process.argv.includes('--json')) console.log(JSON.stringify(out, null, 1));
else { console.log(`पंचांग जाँच ${y0}-${y1}, नगर: ${out.cities.join(', ')}`); Object.entries(out).filter(([k]) => /_deg$|_minutes$/.test(k)).forEach(([k, v]) => console.log(k.padEnd(20), `n=${v.n}  mean=${v.mean}  p95=${v.p95}  max=${v.max}`)); }
