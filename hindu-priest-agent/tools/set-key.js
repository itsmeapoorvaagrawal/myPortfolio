#!/usr/bin/env node
// अपनी चाबी (जैसे YOUTUBE_API_KEY) .env.local में सुरक्षित रखना: चाबी आप अपने टर्मिनल में छिपाकर टाइप करते हैं; न चैट में, न किसी और फ़ाइल में।
//   node tools/set-key.js YOUTUBE_API_KEY
// .env.local gitignored है और server.js इसे हर शुरुआत पर पढ़ता है। उसी नाम की पुरानी पंक्ति बदल जाती है, बाकी पंक्तियाँ बनी रहती हैं।
const fs = require('fs'), path = require('path'), readline = require('readline');
const name = process.argv[2];
if (!/^[A-Z][A-Z0-9_]{2,40}$/.test(name || '')) { console.error('Usage: node tools/set-key.js YOUTUBE_API_KEY'); process.exit(1); }
function ask(prompt) {
  return new Promise((resolve) => {
    if (process.env.SET_KEY_VALUE) return resolve(process.env.SET_KEY_VALUE);   // केवल स्वचालित परीक्षण के लिए
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true }); let muted = false;
    const w = rl._writeToOutput; rl._writeToOutput = function (s) { if (muted && !/\n|\r/.test(s)) return; w.call(rl, s); };
    process.stdout.write(prompt); muted = true; rl.question('', (a) => { muted = false; process.stdout.write('\n'); rl.close(); resolve(a); });
  });
}
(async () => {
  console.log('Paste the value for ' + name + ' and press Enter. Nothing is shown while you paste; that is normal.');
  const v = (await ask('Value: ')).trim().replace(/^['"]|['"]$/g, '');
  if (v.length < 8 || /\s/.test(v)) { console.error('That does not look like a key (too short or has spaces). Nothing was saved. Run the command again.'); process.exit(1); }
  const f = path.join(__dirname, '..', '.env.local'); let lines = []; try { lines = fs.readFileSync(f, 'utf8').split(/\r?\n/).filter((l) => l.trim()); } catch (e) { /* नई फ़ाइल */ }
  lines = lines.filter((l) => !l.startsWith(name + '=')); lines.push(name + '=' + v);
  fs.writeFileSync(f, lines.join('\n') + '\n', { mode: 0o600 });
  console.log('Saved ' + name + ' to .env.local (private, never committed). Restart the server: node server.js');
})();
