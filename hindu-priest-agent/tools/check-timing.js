#!/usr/bin/env node
// पूजा के ठहराव की जाँच: index.html के स्लाइडरों के शुरुआती मान pooja-timing.js से मेल खाते हैं और कोई ठहराव फिर से कोड में हाथ से नहीं लिखा गया।
const fs = require('fs'), path = require('path'), T = require('../public/pooja-timing.js').T, html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
const bad = [], val = (id) => { const m = new RegExp('id="' + id + '"[^>]*value="([^"]+)"').exec(html); return m ? +m[1] : null; };
if (val('pauseScale') !== T.PAUSE_SCALE_DEFAULT) bad.push('pauseScale default ' + val('pauseScale') + ' != ' + T.PAUSE_SCALE_DEFAULT);
if (val('actScale') !== T.ACT_SCALE_DEFAULT) bad.push('actScale default ' + val('actScale') + ' != ' + T.ACT_SCALE_DEFAULT);
if (val('rate') !== T.RATE_DEFAULT) bad.push('rate default ' + val('rate') + ' != ' + T.RATE_DEFAULT);
[/wait\(tok, \d{3,5}\)/, /REPEAT_TIMES = \d/, /PADA_GAP = \d/].forEach((re) => { const m = re.exec(html); if (m) bad.push('hand-written timing in index.html: ' + m[0]); });
console.log(bad.length ? 'MISMATCH:\n' + bad.join('\n') : 'ok: index.html uses pooja-timing.js and slider defaults match'); process.exit(bad.length ? 1 : 0);
