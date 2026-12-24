#!/usr/bin/env node
// ऐप की हिंदी सामग्री को मराठी, गुजराती, तमिल और तेलुगु में बदलता है (Claude से), ताकि चारों भाषाएँ बिना मॉडल-कॉल के चलें।
//   node tools/translate.js [--lang ta,te,mr,gu] [--workers 2] [--only ui,app,content,pan] [--limit N]
// key हो तो ANTHROPIC_API_KEY से सीधे API, वरना आपका Claude Code लॉगिन (Agent SDK)। दोबारा चलाने पर हो चुका काम छोड़ दिया जाता है
// (tools/i18n-work/<भाषा>.json)। परिणाम: public/i18n-gen/<भाषा>.json और .js। श्लोक और मंत्र का पाठ कभी नहीं बदला जाता।
// मशीन-अनुवाद है: प्रकाशित करने से पहले उन भाषाओं के जानकार से पढ़वा लीजिए।
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), WORK = path.join(__dirname, 'i18n-work'), OUT = path.join(ROOT, 'public', 'i18n-gen');
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const LANGS = opt('lang', 'mr,gu,ta,te').split(','), WORKERS = +opt('workers', 2), ONLY = opt('only', 'ui,app,content,pan').split(','), LIMIT = +opt('limit', 0);
const NAME = { mr: 'Marathi (मराठी)', gu: 'Gujarati (ગુજરાતી)', ta: 'Tamil (தமிழ்)', te: 'Telugu (తెలుగు)' };
const KEY = process.env.ANTHROPIC_API_KEY, MODEL = process.env.TRANSLATE_MODEL || (KEY ? 'claude-sonnet-5-5' : 'sonnet');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DEVA = /[ऀ-ॿ]/;

// ---- इकाइयाँ: {id, text} ----
function units() {
  const U = [];
  const I = require(path.join(ROOT, 'public', 'i18n.js')), POOJAS = require(path.join(ROOT, 'public', 'poojas.js')), MANTRAS = require(path.join(ROOT, 'public', 'mantras.js')), PAN = require(path.join(ROOT, 'panchang.js'));
  if (ONLY.includes('ui')) for (const [k, v] of Object.entries(I.D.hi)) U.push({ id: 'ui:' + k, text: v, kind: 'ui' });
  if (ONLY.includes('app')) {
    const s = fs.readFileSync(path.join(ROOT, 'public', 'i18n-app.js'), 'utf8'), a = s.indexOf('const EX = {') + 11, b = s.indexOf('\n  };', a) + 4;
    for (const k of Object.keys(eval('(' + s.slice(a, b) + ')'))) U.push({ id: 'app:' + k, text: k, kind: 'app' });
    for (const t of require('./app-templates.json')) U.push({ id: 'app:' + t, text: t, kind: 'app' });
  }
  if (ONLY.includes('pan')) PAN.names().forEach((n) => U.push({ id: 'pan:' + n, text: n, kind: 'pan' }));
  if (ONLY.includes('content')) {
    const add = (id, t) => { if (typeof t === 'string' && t.trim() && DEVA.test(t)) U.push({ id: 'content:' + id, text: t, kind: 'content' }); };
    POOJAS.forEach((p) => {
      ['name', 'desc', 'benefit'].forEach((f) => add(`p.${p.id}.${f}`, p[f]));
      ['samagri', 'prep', 'do', 'dont'].forEach((f) => (p[f] || []).forEach((t, i) => add(`p.${p.id}.${f}.${i}`, t)));
      (p.steps || []).forEach((st, i) => ['title', 'instruction', 'meaning'].forEach((f) => add(`p.${p.id}.steps.${i}.${f}`, st[f])));   // sloka कभी नहीं
    });
    const AAR = require(path.join(ROOT, 'public', 'aartis.js')); Object.entries(AAR.DEITIES).forEach(([k, v]) => add(`a.d.${k}`, v)); AAR.LIST.forEach((x) => add(`a.${x.id}.title`, x.title));
    MANTRAS.forEach((d) => { add(`m.${d.id}.name`, d.name); d.items.forEach((it) => ['title', 'meaning', 'use'].forEach((f) => add(`m.${it.id}.${f}`, it[f]))); });   // text (मंत्र) कभी नहीं
  }
  return LIMIT ? U.slice(0, LIMIT) : U;
}

const SYSTEM = (lang, glossary) => `You translate the text of a Hindu pooja (worship) app from Hindi into ${NAME[lang]}. Readers are ordinary devotees, including elderly people, so use simple, respectful, natural spoken language (not stiff literary language).
Rules:
- Output ONLY one JSON object mapping each given id to its translation. No commentary, no code fences.
- Keep placeholders like {name}, {n}, {t}, {city}, {1}, {2} exactly as they are. Keep numbers, emoji, "→", "←", "·", "…" and punctuation style.
- Do NOT translate or alter any Sanskrit mantra or shloka text that appears inside a string (lines in Devanagari with ॐ, नमः, ॥, । etc.): copy it unchanged in Devanagari.
- Deity names, festival and ritual names: use the standard form in ${NAME[lang]} script (e.g. the usual native spelling of Ganesh, Lakshmi, Hanuman, Satyanarayan). "यजमान" is the person performing the pooja: use the standard local term or a transliteration, consistently. "आचार्य जी" is the priest: keep it as a respectful transliteration.
- Button names quoted inside sentences must match the button label translations in the glossary exactly.
- Keep the same length and tone; do not add explanations; do not drop sentences.
${glossary ? '\nGlossary (Hindi → ' + lang + ') to use exactly:\n' + glossary : ''}`;

let sdkQuery;
async function callModel(system, user) {
  if (KEY) {
    const r = await fetch((process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com') + '/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': KEY, 'anthropic-version': '2023-06-01' }, body: JSON.stringify({ model: MODEL, max_tokens: 16000, temperature: 0, system, messages: [{ role: 'user', content: user }] }) });
    if (!r.ok) throw new Error('API ' + r.status + ' ' + (await r.text()).slice(0, 200));
    return ((await r.json()).content || []).map((b) => b.text || '').join('');
  }
  sdkQuery = sdkQuery || (await import('@anthropic-ai/claude-agent-sdk')).query;
  async function* input() { yield { type: 'user', message: { role: 'user', content: [{ type: 'text', text: user }] }, parent_tool_use_id: null }; }
  let text = '';
  for await (const m of sdkQuery({ prompt: input(), options: { systemPrompt: system, tools: [], maxTurns: 1, persistSession: false, settingSources: [], cwd: require('os').tmpdir(), thinking: { type: 'disabled' }, effort: 'low', model: MODEL } })) {
    if (m.type === 'result') { if (m.subtype !== 'success') throw new Error('Agent SDK: ' + m.subtype); text = m.result; }
  }
  return text;
}
const parse = (t) => { const s = t.indexOf('{'), e = t.lastIndexOf('}'); return JSON.parse(t.slice(s, e + 1)); };
const ph = (s) => (s.match(/\{[a-z0-9]+\}/gi) || []).sort().join(',');

async function translateBatch(lang, batch, glossary) {
  const user = JSON.stringify(Object.fromEntries(batch.map((u) => [u.id, u.text])), null, 0);
  for (let a = 1; a <= 4; a++) {
    try {
      const out = parse(await callModel(SYSTEM(lang, glossary), 'Translate every value:\n' + user));
      const bad = batch.filter((u) => typeof out[u.id] !== 'string' || !out[u.id].trim() || ph(out[u.id]) !== ph(u.text));
      if (bad.length === 0) return out;
      if (a === 4) { const ok = {}; batch.forEach((u) => { if (!bad.includes(u)) ok[u.id] = out[u.id]; }); console.error(lang, 'छोड़े गए (प्लेसहोल्डर/खाली):', bad.map((u) => u.id).join(' | ').slice(0, 200)); return ok; }
      batch = bad;   // केवल गड़बड़ वाले दोबारा
      var partial = Object.assign(partial || {}, Object.fromEntries(Object.entries(out).filter(([k]) => !bad.some((u) => u.id === k))));
      if (a < 4) { const rest = await translateBatch(lang, bad, glossary); return Object.assign(partial, rest); }
    } catch (e) { if (a === 4) throw e; await sleep(2000 * a); }
  }
  return {};
}

async function runLang(lang, all) {
  fs.mkdirSync(WORK, { recursive: true }); fs.mkdirSync(OUT, { recursive: true });
  const wf = path.join(WORK, lang + '.json'); let done = {}; try { done = JSON.parse(fs.readFileSync(wf, 'utf8')); } catch (e) {}
  const save = () => fs.writeFileSync(wf, JSON.stringify(done));
  const todo = all.filter((u) => done[u.id] == null);
  console.log(lang, 'बाकी', todo.length, '/', all.length);
  const glossaryOf = () => all.filter((u) => u.kind === 'app' && u.text.length <= 22 && done[u.id]).slice(0, 70).map((u) => u.text + ' → ' + done[u.id]).join('\n');
  // पहले छोटे बटन/लेबल (शब्दावली), फिर बाकी
  todo.sort((a, b) => (a.kind === 'app' && a.text.length <= 22 ? 0 : 1) - (b.kind === 'app' && b.text.length <= 22 ? 0 : 1));
  const batches = []; let cur = [], chars = 0;
  for (const u of todo) { if (cur.length && (chars + u.text.length > 2600 || cur.length >= 40)) { batches.push(cur); cur = []; chars = 0; } cur.push(u); chars += u.text.length; }
  if (cur.length) batches.push(cur);
  const firstGlossary = batches.length ? batches.shift() : null;
  if (firstGlossary) { Object.assign(done, await translateBatch(lang, firstGlossary, '')); save(); }
  let i = 0, n = 0;
  await Promise.all(Array.from({ length: WORKERS }, async () => {
    while (i < batches.length) {
      const b = batches[i++];
      try { Object.assign(done, await translateBatch(lang, b, glossaryOf())); save(); console.log(lang, ++n + '/' + batches.length); }
      catch (e) { console.error(lang, 'बैच विफल:', String(e.message).slice(0, 160)); }
    }
  }));
  // परिणाम लिखना
  const res = { ui: {}, app: {}, content: {}, pan: {} };   // --only से कम इकाइयाँ चलें तब भी पहले का सारा काम रखना
  for (const [id, v] of Object.entries(done)) { const k = id.slice(0, id.indexOf(':')); if (res[k]) res[k][id.slice(k.length + 1)] = v; }
  fs.writeFileSync(path.join(OUT, lang + '.json'), JSON.stringify(res));
  fs.writeFileSync(path.join(OUT, lang + '.js'), '(self.I18N_GEN = self.I18N_GEN || {}).' + lang + ' = ' + JSON.stringify(res) + ';\n');
  console.log(lang, 'लिख दिया:', Object.values(res).reduce((n, o) => n + Object.keys(o).length, 0), 'पंक्तियाँ,', all.filter((u) => done[u.id] == null).length, 'बाकी');
}
(async () => { const all = units(); console.log('कुल इकाइयाँ', all.length, 'अक्षर', all.reduce((n, u) => n + u.text.length, 0)); await Promise.all(LANGS.map((l) => runLang(l, all))); })();
