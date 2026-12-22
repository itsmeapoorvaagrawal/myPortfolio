#!/usr/bin/env node
// क्लोन से बनी रिकॉर्डिंग (tools/indicf5/out/audio) को ऐप की public/audio में लगाना।
//   node tools/indicf5/install.js                 # केवल दिखाता है कि क्या बदलेगा (कुछ नहीं बदलता)
//   node tools/indicf5/install.js --apply         # जिनकी रिकॉर्डिंग अभी नहीं है, वे जोड़ता है
//   node tools/indicf5/install.js --apply --replace   # मौजूदा (Aryan) की जगह क्लोन; पुरानी tools/indicf5/backup/ में रखी जाती हैं
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'out'), SRC = path.join(OUT, 'audio'), DEST = path.join(__dirname, '..', '..', 'public', 'audio'), BAK = path.join(__dirname, 'backup');
const apply = process.argv.includes('--apply'), replace = process.argv.includes('--replace');
if (!fs.existsSync(path.join(OUT, 'manifest.json'))) { console.error('out/manifest.json नहीं मिली: पहले clone_tts.py batch चलाइए।'); process.exit(1); }
const mine = JSON.parse(fs.readFileSync(path.join(OUT, 'manifest.json'), 'utf8'));
const mfPath = path.join(DEST, 'manifest.json');
const live = fs.existsSync(mfPath) ? JSON.parse(fs.readFileSync(mfPath, 'utf8')) : {};
let add = 0, rep = 0, skip = 0;
const plan = [];
for (const [k, f] of Object.entries(mine)) {
  if (!fs.existsSync(path.join(SRC, f))) continue;
  const exists = !!live[k];
  if (exists && !replace) { skip++; continue; }
  plan.push([k, f, exists]); exists ? rep++ : add++;
}
console.log(`क्लोन की ${Object.keys(mine).length} रिकॉर्डिंग: जोड़ी जाएँगी ${add}, बदली जाएँगी ${rep}, छोड़ी जाएँगी ${skip}${apply ? '' : '   (यह केवल पूर्वावलोकन है; लगाने के लिए --apply)'}`);
if (!apply) process.exit(0);
fs.mkdirSync(BAK, { recursive: true });
fs.copyFileSync(mfPath, path.join(BAK, 'manifest.' + Date.now() + '.json'));
for (const [k, f, exists] of plan) {
  if (exists && live[k] && fs.existsSync(path.join(DEST, live[k]))) fs.copyFileSync(path.join(DEST, live[k]), path.join(BAK, live[k]));
  const dest = k + path.extname(f);
  fs.copyFileSync(path.join(SRC, f), path.join(DEST, dest));
  if (live[k] && live[k] !== dest) try { fs.unlinkSync(path.join(DEST, live[k])); } catch (e) {}
  live[k] = dest;
}
fs.writeFileSync(mfPath, JSON.stringify(live, null, 1));
console.log('लग गईं। पुराना manifest और बदली गई फ़ाइलें tools/indicf5/backup/ में हैं (वापस लाने के लिए उन्हें public/audio में रख दीजिए)।');
