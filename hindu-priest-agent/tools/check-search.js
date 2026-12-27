#!/usr/bin/env node
// खोज की जाँच-सूची: हर प्रश्न के परिणामों में अपेक्षित वस्तु आनी चाहिए (वर्तनी की भूल, रोमन, हिंदी)। रिलीज़ से पहले चलाइए।
//   node tools/check-search.js        (Playwright चाहिए: npm i --no-save playwright; कोई Chromium)
// नई सामग्री जुड़ने पर यहाँ उसके प्रश्न भी जोड़िए।
'use strict';
const { spawn } = require('child_process'); let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.error('playwright नहीं मिला'); process.exit(1); }
const CASES = [
  ['गणेश', 'pooja:ganesh'], ['ganpati', 'pooja:ganesh'], ['ganesh pooja', 'pooja:ganesh'], ['ganesh aarti', 'aarti:jai-ganesh-deva'], ['जय गणेश', 'aarti:jai-ganesh-deva'],
  ['hanuman chalsa', 'mantra:hanuman.chalisa'], ['hanuman chalisa', 'mantra:hanuman.chalisa'], ['हनुमान चालीसा', 'mantra:hanuman.chalisa'], ['hanuman aarti', 'aarti:aarti-kije-hanuman-lala-ki'],
  ['lakshmi aarti', 'aarti:om-jai-lakshmi-mata'], ['laxmi puja', 'pooja:lakshmi'], ['satyanarayan katha', 'pooja:satyanarayan'], ['rudrabhishek', 'pooja:shiv'], ['durga puja', 'pooja:durga'],
  ['om namah shivaya', 'mantra:shiv.panchakshari'], ['mahamrityunjay', 'mantra:shiv.mrityunjaya'], ['gayatri', 'mantra:general.gayatri'], ['सरस्वती', 'aarti:jai-saraswati-mata'],
  ['ekadashi', 'panchang:t.10'], ['एकादशी', 'panchang:t.10'], ['diwali', 'panchang:f.दीपावली (लक्ष्मी पूजन)'], ['aaj ka panchang', 'panchang:today'], ['shiv aarti', 'aarti:om-jai-shiv-omkara'], ['hare krishna', 'aarti:hare-krishna-hare-ram'],
];
// परिणाम प्रकार के समूहों में दिखते हैं, इसलिए अपेक्षित वस्तु सूची में कहीं भी हो तो काफ़ी है
const NONE = ['xyzqq', 'qqqwww'];   // इनका कोई परिणाम नहीं आना चाहिए
(async () => {
  const srv = spawn('node', ['server.js'], { env: { ...process.env, PORT: 3033 }, stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 1500));
  const br = await chromium.launch(); const p = await br.newPage(); await p.goto('http://127.0.0.1:3033/home.html'); await p.waitForSelector('.srBtn'); let bad = 0;
  for (const [q, want] of CASES) { const r = await p.evaluate(async (q) => { const r = await AcharyaSearch.search(q); return r.groups.flatMap((g) => g.rows.map((x) => x.it.k + ':' + x.it.id)); }, q); const i = r.indexOf(want); const ok = i >= 0; if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + q.padEnd(22) + (ok ? '#' + (i + 1) : 'want ' + want + ' got ' + r.slice(0, 4).join(','))); }
  for (const q of NONE) { const n = await p.evaluate(async (q) => (await AcharyaSearch.search(q)).total, q); if (n) bad++; console.log((n ? 'FAIL ' : 'ok   ') + q.padEnd(22) + (n ? n + ' results' : 'none')); }
  await br.close(); srv.kill(); console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
})();
