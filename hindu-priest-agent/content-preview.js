// पूर्वावलोकन-कुकी: व्यवस्थापक "Preview in app" दबाता है तो 30 मिनट के लिए ऐप को प्रकाशित के बजाय draft सामग्री दिखती है (केवल उसी ब्राउज़र में)।
'use strict';
const crypto = require('crypto'), SECRET = crypto.randomBytes(32);   // सर्वर दोबारा चलने पर पुराने टोकन बेकार
const sign = (exp) => crypto.createHmac('sha256', SECRET).update('preview|' + exp).digest('hex').slice(0, 32);
function cookie(mins, secure) { const exp = Date.now() + mins * 60000; return 'acharya_preview=' + exp + '.' + sign(exp) + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' + mins * 60 + (secure ? '; Secure' : ''); }
const off = () => 'acharya_preview=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0';
function valid(req) { const m = /(?:^|;\s*)acharya_preview=(\d+)\.([a-f0-9]{32})/.exec(req.headers.cookie || ''); if (!m || +m[1] < Date.now()) return false; const a = Buffer.from(sign(m[1])), b = Buffer.from(m[2]); return a.length === b.length && crypto.timingSafeEqual(a, b); }
module.exports = { cookie, off, valid };
