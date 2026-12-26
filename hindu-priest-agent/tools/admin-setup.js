#!/usr/bin/env node
// व्यवस्थापक का पासवर्ड-हैश (और वैकल्पिक 2FA-गुप्त) बनाता है। पासवर्ड आप अपने टर्मिनल में छिपाकर टाइप करते हैं: न चैट में भेजिए, न किसी फ़ाइल में लिखिए।
//   node tools/admin-setup.js            पासवर्ड का हैश और सत्र-गुप्त
//   node tools/admin-setup.js --totp     ऊपर का सब + ऑथेंटिकेटर-ऐप का गुप्त (QR के बदले otpauth लिंक)
// आउटपुट की पंक्तियाँ अपने सर्वर के पर्यावरण-चर में रखिए (नीचे Windows PowerShell और Linux/macOS दोनों रूप छपते हैं)।
const readline = require('readline'), crypto = require('crypto');
process.env.ADMIN_PASSWORD_HASH = ''; const AUTH = require('../admin-auth.js');
function ask(prompt) {
  return new Promise((resolve) => {
    if (process.env.ADMIN_SETUP_PASSWORD) return resolve(process.env.ADMIN_SETUP_PASSWORD);   // केवल स्वचालित परीक्षण के लिए
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true }); const out = rl.output; let muted = false;
    const w = rl._writeToOutput; rl._writeToOutput = function (s) { if (muted && !/\n|\r/.test(s)) return; w.call(rl, s); };
    process.stdout.write(prompt); muted = true; rl.question('', (a) => { muted = false; process.stdout.write('\n'); rl.close(); resolve(a); });
  });
}
(async () => {
  console.log('Choose an admin password (at least 12 characters). Typing is hidden: you will not see any characters, just type and press Enter.');
  const a = await ask('New password / नया पासवर्ड: '); if (a.length < 12) { console.error('Too short: the password needs at least 12 characters. Run the command again.\nबहुत छोटा: कम से कम 12 अक्षर रखिए।'); process.exit(1); }
  const b = await ask('Type it again / फिर से लिखिए: '); if (a !== b) { console.error('The two entries do not match. Run the command again.\nदोनों मेल नहीं खाते।'); process.exit(1); }
  const vars = { ADMIN_PASSWORD_HASH: AUTH.hashPassword(a), ADMIN_SESSION_SECRET: crypto.randomBytes(32).toString('hex') };
  if (process.argv.includes('--totp')) vars.ADMIN_TOTP_SECRET = AUTH.newTotpSecret();
  const fs = require('fs'), path = require('path'), f = path.join(__dirname, '..', '.env.admin');
  fs.writeFileSync(f, Object.entries(vars).map(([k, v]) => `${k}=${v}`).join('\n') + '\n', { mode: 0o600 });
  console.log('\nDONE. Saved the admin settings to .env.admin (private, never committed).\nNow just start the server:  node server.js   then open http://localhost:3000/admin\nNo copying or pasting is needed. Re-run this script any time to change the password.');
  if (vars.ADMIN_TOTP_SECRET) console.log('\nAuthenticator app: add a key by hand with this secret (time based, 6 digits):\n' + vars.ADMIN_TOTP_SECRET);
  if (!process.argv.includes('--print')) return;
  console.log('\n--- Windows PowerShell (उसी विंडो में, सर्वर चलाने से पहले) ---');
  Object.entries(vars).forEach(([k, v]) => console.log(`$env:${k}="${v}"`));
  console.log('\n--- Linux / macOS ---');
  Object.entries(vars).forEach(([k, v]) => console.log(`export ${k}='${v}'`));
  if (vars.ADMIN_TOTP_SECRET) console.log(`\nऑथेंटिकेटर-ऐप में "हाथ से कुंजी डालें" चुनकर यह गुप्त जोड़िए (समय-आधारित, 6 अंक):\n${vars.ADMIN_TOTP_SECRET}\nया यह लिंक: otpauth://totp/AcharyaJi%20Admin?secret=${vars.ADMIN_TOTP_SECRET}&issuer=AcharyaJi`);
  console.log('\nइन मानों को गुप्त रखिए (पासवर्ड-मैनेजर में)। हैश बदलते ही पुराना पासवर्ड बेकार हो जाता है।');
})();
