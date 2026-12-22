// हर लेन-देन (यजमान का एक संदेश) का पूरा सफ़र: ब्राउज़र का इनपुट → सर्वर की हर अवस्था (RAG, संदर्भ, मॉडल, जाँच, intent) → आवाज़ (किस स्रोत से बजी)।
// केवल इसी कंप्यूटर के लिए: स्मृति में पिछले 200 और .trace/trace.jsonl में सब (gitignored; इसमें यजमान के प्रश्न और पुस्तक के अंश होते हैं)।
const fs = require('fs'), path = require('path');
const DIR = path.join(__dirname, '.trace'), FILE = path.join(DIR, 'trace.jsonl');
const MAX = 200;
let ring = [], seq = 0;
const persist = (o) => { try { fs.mkdirSync(DIR, { recursive: true }); fs.appendFileSync(FILE, JSON.stringify(o) + '\n'); } catch (e) { /* दर्ज न हो तो भी उत्तर चले */ } };
try {
  const evs = new Map();
  for (const l of fs.readFileSync(FILE, 'utf8').split('\n').filter(Boolean)) {
    const o = JSON.parse(l);
    if (o.__event) (evs.get(o.trace_id) || evs.set(o.trace_id, []).get(o.trace_id)).push(o.ev);
    else { o.client = []; ring.push(o); seq = Math.max(seq, o.id); }
  }
  ring.forEach((t) => { t.client = evs.get(t.id) || []; });
  ring = ring.slice(-MAX);
} catch (e) { ring = []; }

function start(init) {
  const T = { id: ++seq, ts: new Date().toISOString(), ...init, rag: {}, attempts: [], events: [], client: [], t0: Date.now(), running: true };
  ring.push(T); if (ring.length > MAX) ring.shift();   // चलते समय ही दिखे, ताकि ब्राउज़र की घटनाएँ भी जुड़ सकें
  return T;
}
// सर्वर की घटना: समय (शुरू से मिलीसेकंड), चरण का नाम, विवरण
function ev(T, step, detail) { T.events.push({ ms: Date.now() - T.t0, step, ...(detail === undefined ? {} : { detail }) }); }
function finish(T) {
  T.totalMs = Date.now() - T.t0; delete T.t0; delete T.running;
  persist({ ...T, client: [] });
}
// ब्राउज़र से आई घटना (इनपुट, आवाज़ का स्रोत, TTS)। trace_id न हो तो नया "केवल-ब्राउज़र" लेन-देन बनता है।
function clientEvent(trace_id, e) {
  let T = ring.find((x) => x.id === trace_id);
  const ev = { at: new Date().toISOString(), ...e };
  if (!T) {
    if (e.kind !== 'turn') return null;
    T = { id: ++seq, ts: ev.at, query: e.text || '', mode: 'केवल ब्राउज़र (सर्वर के बिना)', model: '-', state: e.state || {}, rag: {}, attempts: [], events: [], client: [], clientOnly: true,
      result: { intent: e.intent || null, reply: e.reply || '' }, totalMs: 0 };
    ring.push(T); if (ring.length > MAX) ring.shift(); persist({ ...T, client: [] });
    T.client.push(ev); persist({ __event: true, trace_id: T.id, ev });
    return T.id;
  }
  T.client.push(ev); persist({ __event: true, trace_id: T.id, ev });
  return T.id;
}
const get = (id) => ring.find((x) => x.id === id);
const list = (limit = 100) => ring.slice(-limit).reverse();
function clear() { ring = []; try { fs.unlinkSync(FILE); } catch (e) {} }

// पढ़ने योग्य पूरा लॉग (एक लेन-देन का)
function toText(T) {
  const L = [], line = (s = '') => L.push(s), hr = () => line('─'.repeat(70));
  line(`लेन-देन #${T.id}   ${new Date(T.ts).toLocaleString('hi-IN')}   कुल ${(T.totalMs / 1000).toFixed(1)} से.`);
  line(`रास्ता: ${T.mode} · मॉडल: ${T.model}`); hr();
  line('१. यजमान का इनपुट'); line('   प्रश्न: ' + T.query);
  const inp = T.client.find((c) => c.kind === 'input'); if (inp) line(`   माध्यम: ${inp.via || '-'}${inp.quick ? ' · त्वरित आदेश: ' + inp.quick : ''}${inp.conf != null ? ' · पहचान-भरोसा ' + inp.conf : ''}`);
  line('   स्थिति: ' + JSON.stringify(T.state)); hr();
  line('२. सर्वर की समय-रेखा');
  for (const e of T.events) line(`   +${String(e.ms).padStart(5)} ms  ${e.step}${e.detail !== undefined ? '  ' + (typeof e.detail === 'string' ? e.detail : JSON.stringify(e.detail)) : ''}`);
  hr(); line('३. RAG: खोज और अंक');
  for (const [name, rows] of [['लक्ष्मी विधि', T.rag.lakshmi], ['पुस्तक', T.rag.book]]) {
    if (!rows) continue; line('   ' + name + ':');
    rows.forEach((r, i) => { line(`   ${i + 1}. [${r.score}] ${r.title}${r.crumb ? ' › ' + r.crumb : ''}${r.page ? ' (पृ. ' + r.page + ')' : ''}`); if (r.why) line('      क्यों: ' + JSON.stringify(r.why)); });
  }
  if (T.rag.meta) line('   खोज का विवरण: ' + JSON.stringify(T.rag.meta));
  if (T.rag.audit) { line('   सभी उम्मीदवार (चुने और कटे):'); T.rag.audit.forEach((c) => line(`   #${c.rank} [${c.score}] ${c.status} · ${c.title} (पृ. ${c.page || '?'}) · bm25 ${c.bm25} · शीर्षक-बढ़त ${c.titleBoost} · मंत्र-अंश ${c.mantras}${c.why ? ' · ' + JSON.stringify(c.why.words) : ''}`)); }
  hr(); line('४. मॉडल को गया पूरा संदेश'); line(T.prompt || '(नहीं गया)'); hr();
  line('५. मॉडल के प्रयास');
  (T.attempts || []).forEach((a) => { line(`   प्रयास ${a.n} · ${a.ms} ms · JSON ${a.parsed ? 'ठीक' : 'नहीं'}${a.rejected ? ' · अस्वीकार: ' + a.rejected : ''}`); line(a.raw); });
  if (T.error) line('   त्रुटि: ' + T.error); hr();
  const r = T.result || {};
  line('६. निर्णय'); line(`   intent: ${r.intent} · pooja_id: ${r.pooja_id || '-'} · library: ${JSON.stringify(r.library || null)} · yajman: ${JSON.stringify(r.yajman || null)}`);
  line('   क्यों (मॉडल का बताया कारण): ' + (r.why || '(नहीं दिया)')); if (T.note) line('   टिप्पणी: ' + T.note); hr();
  line('७. आचार्य जी का उत्तर'); line('   ' + (r.reply || '-')); hr();
  line('८. ब्राउज़र की घटनाएँ (आवाज़ आदि)');
  T.client.forEach((c) => { const { at, kind, src, text, ...rest } = c; line(`   ${new Date(at).toLocaleTimeString('hi-IN')}  ${kind}${src ? ' → ' + src : ''}${text ? '  «' + text + '»' : ''}${Object.keys(rest).length ? '  ' + JSON.stringify(rest) : ''}`); });
  return L.join('\n');
}
module.exports = { start, ev, finish, clientEvent, get, list, clear, toText };
