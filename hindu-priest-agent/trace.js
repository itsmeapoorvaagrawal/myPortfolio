// हर उत्तर का "सफ़र" दर्ज करना: प्रश्न → खोजे गए अंश (RAG) → मॉडल को गया संदर्भ → मॉडल का कच्चा उत्तर → पहचाना गया intent।
// केवल इसी कंप्यूटर के लिए: स्मृति में पिछले 200 और .trace/trace.jsonl में सब (gitignored; इसमें यजमान के प्रश्न और पुस्तक के अंश होते हैं)।
const fs = require('fs'), path = require('path');
const DIR = path.join(__dirname, '.trace'), FILE = path.join(DIR, 'trace.jsonl');
const MAX = 200;
let ring = [];
try {
  ring = fs.readFileSync(FILE, 'utf8').split('\n').filter(Boolean).slice(-MAX).map((l) => JSON.parse(l));
} catch (e) { ring = []; }
let seq = ring.length ? Math.max(...ring.map((t) => t.id)) : 0;

function start(init) { return { id: ++seq, ts: new Date().toISOString(), ...init, rag: {}, attempts: [], t0: Date.now() }; }
function finish(T) {
  T.totalMs = Date.now() - T.t0; delete T.t0;
  ring.push(T); if (ring.length > MAX) ring.shift();
  try { fs.mkdirSync(DIR, { recursive: true }); fs.appendFileSync(FILE, JSON.stringify(T) + '\n'); } catch (e) { /* दर्ज न हो तो भी उत्तर चले */ }
}
const list = (limit = 100) => ring.slice(-limit).reverse();
function clear() { ring = []; try { fs.unlinkSync(FILE); } catch (e) {} }
module.exports = { start, finish, list, clear };
