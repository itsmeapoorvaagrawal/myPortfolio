// /admin/api/*: व्यवस्थापक के JSON endpoints। लॉगिन के सिवा हर endpoint पर सत्र (cookie) ज़रूरी; बदलाव वाले (POST) पर CSRF-टोकन भी।
'use strict';
const OBS = require('./obs.js'), AUTH = require('./admin-auth.js');
const THOUGHTS = require('./thoughts.js'), CONTENT_API = require('./admin-content-api.js'), PT = require('./public/pooja-timing.js'), POOJAS = require('./public/poojas.js'), CFG = require('./pooja-config.js');
const send = (res, code, obj, headers) => { res.writeHead(code, Object.assign({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex' }, headers || {})); res.end(JSON.stringify(obj)); };
async function body(req) { let b = ''; for await (const c of req) { b += c; if (b.length > 60000) throw new Error('too large'); } try { return b ? JSON.parse(b) : {}; } catch (e) { return {}; } }
const num = (v, d) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : d; };


const TIMING_DESC = {
  PAUSE_SCALE_DEFAULT: ['"Pause" slider start value (0.5 to 3). Sentence gaps and echo gaps are multiplied by value / 1.5.', 'Visitor slider in the app; default here'],
  ACT_SCALE_DEFAULT: ['"Action time" slider start value (0 to 2). 0 turns the action wait off.', 'Visitor slider in the app; default here'],
  RATE_DEFAULT: ['Speaking speed of the browser voice (0.6 to 1.1). Hosted voice and recordings ignore it.', 'App slider "गति"'],
  INTRO_AFTER_MS: ['Silence after the opening (benefit and things to keep in mind), before step 1.', ''],
  SENTENCE_GAP_MS: ['Silence between sentences of a long instruction (each sentence is one action).', ''],
  LONG_INSTRUCTION_CHARS: ['An instruction longer than this, or with 2+ sentences, is spoken sentence by sentence.', ''],
  AFTER_INSTRUCTION_MS: ['Silence after the instruction and before the mantra.', ''],
  SANKALP_LEAD_MS: ['Silence after "now I will say the sankalp, please repeat" in the Sankalp step.', ''],
  ECHO_REPEAT_TIMES: ['How many times the host asks the visitor to repeat in "repeat with me" steps.', ''],
  ECHO_GAP_BASE_MS: ['Echo gap = (this + letters × per-letter) × (pause slider / 1.5): time the app waits for the visitor to repeat.', ''],
  ECHO_GAP_PER_LETTER_MS: ['Extra echo waiting time for every Devanagari letter in the phrase.', ''],
  ACT_BASE_SECONDS: ['Action time for a short instruction (seconds), before the action slider.', ''],
  ACT_LONG_CHARS: ['Instruction longer than this gets +1 second of action time.', ''],
  ACT_LONGER_CHARS: ['Instruction longer than this gets another +1 second. A step can override with its own `act` (seconds).', ''],
  DEFAULT_ACT_WAIT_MS: ['Silence after each step when the action slider is 0. A step `wait` (ms) is never shortened.', ''],
  JAPA_GAP_MS: ['Silence between repeats when a mantra is played again and again from the Mantra pages.', ''],
  PADA_GAP_MS: ['Pause between verse parts when a recording is played back with even pauses.', ''],
  LINE_GAP_MS: ['Pause between verse lines when a recording is played back with even pauses.', ''],
  SILENCE_MIN_S: ['A recording gap shorter than this is not treated as a pause (seconds).', ''],
};
function workflow(q) {
  const src = q.get('cfg') === 'draft' ? (CFG.draft() || {}).config : q.get('cfg') === 'base' ? null : (CFG.published() || {}).config;
  const opt = { pauseScale: parseFloat(q.get('pause')), actScale: parseFloat(q.get('act')) }; if (!(opt.pauseScale > 0)) delete opt.pauseScale; if (!(opt.actScale >= 0)) delete opt.actScale;
  const poojas = POOJAS.map((p) => {
    const steps = (p.steps || []).map((st, i) => { const E = PT.effective(src, p.id, i + 1, st), o2 = Object.assign({}, opt, { T: E, act: E._act, wait: E._wait }), pl = PT.plan(st, o2); return { n: i + 1, tuned: !!(src && src.poojas && src.poojas[p.id] && src.poojas[p.id].steps && src.poojas[p.id].steps[String(i + 1)] && (!src.poojas[p.id].steps[String(i + 1)].title || src.poojas[p.id].steps[String(i + 1)].title === st.title)), stepTitle: st.title, title: st.title, optional: !!st.optional, wait: st.wait || null, act: typeof st.act === 'number' ? st.act : null, instructionChars: (st.instruction || '').length, sentences: PT.sentences(st.instruction).length, slokaChars: (st.sloka || '').length, hasMeaning: !!st.meaning, echo: st.echo || null, plan: pl.steps, pauseMs: pl.pauseMs, echoMs: pl.echoMs, actMs: pl.actMs }; });
    return { id: p.id, name: p.name, fromKB: !!p.fromKB, steps, totals: { steps: steps.length, pauseMs: steps.reduce((a, x) => a + x.pauseMs, 0) + PT.effective(src, p.id, 0, null).INTRO_AFTER_MS, echoMs: steps.reduce((a, x) => a + x.echoMs, 0), actMs: steps.reduce((a, x) => a + x.actMs, 0), echoSteps: steps.filter((x) => x.echo).length, optional: steps.filter((x) => x.optional).length, custom: steps.filter((x) => x.wait || x.act != null).length } };
  });
  return { cfgSource: q.get('cfg') || 'published', timing: Object.entries(PT.T).map(([k, v]) => ({ key: k, value: v, unit: /_MS$/.test(k) ? 'ms' : /_S$|SECONDS$/.test(k) ? 's' : /CHARS$/.test(k) ? 'chars' : /TIMES$/.test(k) ? 'times' : '', what: (TIMING_DESC[k] || [''])[0] })), where: { file: 'public/pooja-timing.js (all numbers)', steps: 'public/poojas.js (per-step wait, act, echo, optional)', runner: 'public/index.html: run(), echoCheckInner(), sayInstruction()', sliders: 'public/index.html: "Pause", "Action time", "Speed" sliders' }, applied: { pauseScale: opt.pauseScale == null ? PT.T.PAUSE_SCALE_DEFAULT : opt.pauseScale, actScale: opt.actScale == null ? PT.T.ACT_SCALE_DEFAULT : opt.actScale }, poojas };
}
// पूजा के असली रन (ग्राहकों के ऐप से आए): चरण-वार रुकावट, योजना बनाम असली समय, कहाँ लोग छोड़ते हैं
function runs(range, poojaId) {
  const recs = OBS.records(range, 'pooja-run').map((r) => r.input).filter((x) => x && x.pooja && (!poojaId || x.pooja === poojaId));
  const by = {};
  recs.forEach((r) => { const b = by[r.pooja] || (by[r.pooja] = { id: r.pooja, name: r.name, runs: 0, completed: 0, abandoned: 0, ms: [], steps: {}, versions: {} });
    b.runs++; if (r.outcome === 'completed') b.completed++; else b.abandoned++; b.versions[r.ver] = (b.versions[r.ver] || 0) + 1; if (r.outcome === 'completed' && r.totalMs) b.ms.push(r.totalMs);
    (r.steps || []).forEach((s) => { const t = b.steps[s.n] || (b.steps[s.n] = { n: s.n, title: s.title, reached: 0, finished: 0, skipped: 0, interrupts: 0, planMs: 0, realMs: 0, timed: 0, overshoot: 0, lastStep: 0 });
      t.reached++; if (s.done) t.finished++; if (s.skipped) t.skipped++; t.interrupts += s.int || 0; if (s.done && s.planMs != null && s.ms != null) { t.timed++; t.planMs += s.planMs; t.realMs += s.ms; if (s.ms > s.planMs * 1.5 + 2000) t.overshoot++; } });
    if (r.outcome !== 'completed' && r.lastStep && by[r.pooja].steps[r.lastStep]) by[r.pooja].steps[r.lastStep].lastStep++; });
  const out = Object.values(by).map((b) => { const steps = Object.values(b.steps).sort((x, y) => x.n - y.n).map((t) => ({ n: t.n, title: t.title, reached: t.reached, finished: t.finished, skipped: t.skipped, interrupts: t.interrupts, abandonedHere: t.lastStep, avgPlanMs: t.timed ? Math.round(t.planMs / t.timed) : null, avgRealMs: t.timed ? Math.round(t.realMs / t.timed) : null, overshootPct: t.timed ? Math.round(100 * t.overshoot / t.timed) : null, interruptRate: t.reached ? +(t.interrupts / t.reached).toFixed(2) : 0, dropPct: b.runs ? Math.round(100 * t.lastStep / b.runs) : 0 }));
    const flags = steps.filter((t) => (t.reached >= 3 && (t.interruptRate >= 0.5 || t.dropPct >= 15))).map((t) => ({ n: t.n, title: t.title, why: [t.interruptRate >= 0.5 ? 'visitors often interrupt here (' + t.interruptRate + ' per visit)' : '', t.dropPct >= 15 ? t.dropPct + '% of runs stop here' : ''].filter(Boolean).join('; ') }));
    return { id: b.id, name: b.name, runs: b.runs, completed: b.completed, abandoned: b.abandoned, completionPct: b.runs ? Math.round(100 * b.completed / b.runs) : 0, medianMs: b.ms.length ? b.ms.sort((x, y) => x - y)[Math.floor(b.ms.length / 2)] : null, versions: b.versions, steps, flags }; }).sort((x, y) => y.runs - x.runs);
  return { total: recs.length, poojas: out };
}
// खोज (ऐप के भीतर): लोग क्या खोजते हैं और किसका परिणाम नहीं मिला: जोड़ने लायक सामग्री की सूची
function searches(range) {
  const recs = OBS.records(range, 'search-log').filter((r) => r.input && r.input.q), by = new Map();
  recs.forEach((r) => { const k = String(r.input.q).toLowerCase().replace(/\s+/g, ' ').trim(), o = r.output || {}, e = by.get(k) || { q: k, times: 0, results: 0, opened: 0, asked: 0, langs: {}, last: 0 };
    e.times++; e.results = Math.max(e.results, o.results || 0); if (o.opened) e.opened++; if (o.ask) e.asked++; e.langs[r.input.lang || '?'] = 1; e.last = Math.max(e.last, r.ts); by.set(k, e); });
  const all = [...by.values()].map((e) => ({ q: e.q, times: e.times, results: e.results, opened: e.opened, asked: e.asked, langs: Object.keys(e.langs).join(' '), last: e.last })).sort((x, y) => y.times - x.times);
  const zero = all.filter((x) => x.results === 0), tot = recs.length, noRes = recs.filter((r) => !((r.output || {}).results > 0)).length, asked = recs.filter((r) => (r.output || {}).ask).length, opened = recs.filter((r) => (r.output || {}).opened).length;
  return { total: tot, unique: all.length, noResultPct: tot ? Math.round(100 * noRes / tot) : 0, openedPct: tot ? Math.round(100 * opened / tot) : 0, askedPct: tot ? Math.round(100 * asked / tot) : 0, top: all.slice(0, 40), zero: zero.slice(0, 40) };
}
function cfgState() { const p = CFG.published(), d = CFG.draft(); return { published: p ? { version: p.version, ts: p.ts, note: p.note, by: p.by, config: p.config } : { version: 0, config: { global: {}, poojas: {} } }, previous: CFG.previous(), health: CFG.health(), draft: d ? { config: d.config, updated: d.updated, by: d.by, changes: CFG.diff(p && p.config, d.config) } : null, versions: CFG.versions().slice(0, 50), ranges: Object.fromEntries(Object.entries(PT.RANGE)), stepKeys: PT.STEP_KEYS, stepExtra: PT.STEP_EXTRA, defaults: PT.T, poojas: POOJAS.map((p) => ({ id: p.id, name: p.name, steps: (p.steps || []).map((st, i) => ({ n: i + 1, title: st.title, chars: (st.instruction || '').length, sentences: PT.sentences(st.instruction).length, echoLetters: st.echo ? PT.letters(st.echo) : 0, wait: st.wait || null, act: typeof st.act === 'number' ? st.act : null, echo: !!st.echo, optional: !!st.optional })) })) }; }
async function handle(req, res) {   // True लौटाता है यदि अनुरोध यहीं निपटा
  const u = new URL(req.url, 'http://x'); if (!u.pathname.startsWith('/admin/api/')) return false;
  const p = u.pathname.slice('/admin/api/'.length), q = u.searchParams;
  try {
    if (p === 'status' && req.method === 'GET') return send(res, 200, { configured: AUTH.configured(), totp: AUTH.needsTotp() }), true;
    if (p === 'login' && req.method === 'POST') {
      const r = await AUTH.login(req, await body(req));
      OBS.audit(r.ok ? 'login_ok' : 'login_fail', { ip: r.ip || AUTH.ipOf(req), reason: r.error });
      if (!r.ok) return send(res, r.status, { error: r.error, retry: r.retry, totp: AUTH.needsTotp() }, r.retry ? { 'retry-after': String(r.retry) } : {}), true;
      return send(res, 200, { ok: true, csrf: r.csrf }, { 'set-cookie': r.cookie }), true;
    }
    const s = AUTH.session(req); if (!s) return send(res, 401, { error: 'unauthorized' }), true;
    if (req.method === 'POST' && req.headers['x-csrf'] !== s.csrf) return send(res, 403, { error: 'csrf' }), true;
    if (p === 'me') return send(res, 200, { ok: true, csrf: s.csrf, totp: AUTH.needsTotp(), since: s.created }), true;
    if (p === 'logout' && req.method === 'POST') { OBS.audit('logout', { ip: s.ip }); return send(res, 200, { ok: true }, { 'set-cookie': AUTH.logout(req) }), true; }
    if (p === 'overview') return send(res, 200, OBS.overview(q.get('range'))), true;
    if (p === 'analytics') return send(res, 200, OBS.analytics(q.get('range'))), true;
    if (p === 'concurrency') return send(res, 200, OBS.concurrency(q.get('range'))), true;
    if (p === 'requests') return send(res, 200, OBS.list({ r: q.get('range'), type: q.get('type') || '', status: q.get('status') || '', q: q.get('q') || '', minMs: num(q.get('minMs'), 0), limit: num(q.get('limit'), 50), offset: num(q.get('offset'), 0) })), true;
    if (p.startsWith('request/')) { const r = OBS.get(p.slice(8)); return r ? send(res, 200, r) : send(res, 404, { error: 'not_found' }), true; }
    if (p.startsWith('prompt/')) { const t = OBS.prompt(p.slice(7)); return t == null ? send(res, 404, { error: 'not_found' }) : send(res, 200, { text: t }), true; }
    if (p === 'export') {
      const fmt = q.get('format') === 'json' ? 'json' : 'csv', name = `acharyaji-requests-${q.get('range') || '24h'}.${fmt}`;
      OBS.audit('export', { ip: s.ip, range: q.get('range'), format: fmt });
      const out = fmt === 'csv' ? OBS.csv(q.get('range'), q.get('type') || '') : JSON.stringify(OBS.list({ r: q.get('range'), type: q.get('type') || '', limit: 500 }).rows);
      res.writeHead(200, { 'content-type': fmt === 'csv' ? 'text/csv; charset=utf-8' : 'application/json; charset=utf-8', 'content-disposition': `attachment; filename="${name}"`, 'cache-control': 'no-store' }); return res.end(out), true;
    }
    if (p === 'workflow') return send(res, 200, workflow(q)), true;
    if (p.startsWith('config/version/') && req.method === 'GET') { const v = CFG.getVersion(num(p.slice(15), 0)); return v ? send(res, 200, { version: v.version, ts: v.ts, by: v.by, note: v.note, from: v.from, detail: v.detail || [] }) : send(res, 404, { error: 'not_found' }), true; }
    if (p.startsWith('content/')) { if (await CONTENT_API.handle(req, res, p, q, s)) return true; }
    if (p === 'config' && req.method === 'GET') return send(res, 200, cfgState()), true;
    if (p === 'config/draft' && req.method === 'POST') { const b = await body(req), by = CFG.who(b.by), r = CFG.saveDraft(b.config, by), st0 = cfgState(); OBS.audit('pooja_config_draft', { ip: s.ip, by, changes: st0.draft ? st0.draft.changes.slice(0, 60) : [] }); return send(res, 200, Object.assign({ dropped: r.dropped }, cfgState())), true; }
    if (p === 'config/discard' && req.method === 'POST') { const by = CFG.who((await body(req)).by); CFG.discardDraft(); OBS.audit('pooja_config_discard', { ip: s.ip, by }); return send(res, 200, cfgState()), true; }
    if (p === 'config/publish' && req.method === 'POST') { const b = await body(req), by = CFG.who(b.by), r = CFG.publish(b.note, by); if (!r) return send(res, 400, { error: 'no_draft' }), true; OBS.audit('pooja_config_publish', { ip: s.ip, by, version: r.version, note: r.note, changes: r.detail.slice(0, 60) }); return send(res, 200, cfgState()), true; }
    if (p === 'config/rollback' && req.method === 'POST') { const b = await body(req), by = CFG.who(b.by), r = CFG.rollback(num(b.version, 0), b.note, by); if (!r) return send(res, 404, { error: 'not_found' }), true; OBS.audit('pooja_config_rollback', { ip: s.ip, by, to: num(b.version, 0), version: r.version, changes: r.detail.slice(0, 60) }); return send(res, 200, cfgState()), true; }
    if (p === 'thoughts' && req.method === 'GET') return send(res, 200, { thoughts: THOUGHTS.adminList() }), true;
    if (p === 'thoughts/flag' && req.method === 'POST') { const b = await body(req); if (!THOUGHTS.setFlag(String(b.id || ''), { hidden: b.hidden, reviewed: b.reviewed })) return send(res, 404, { error: 'not_found' }), true; OBS.audit('thought_flag', { ip: s.ip, id: String(b.id || '').slice(0, 60), hidden: b.hidden, reviewed: b.reviewed }); return send(res, 200, { ok: true }), true; }
    if (p === 'searches') return send(res, 200, searches(q.get('range'))), true;
    if (p === 'runs') return send(res, 200, runs(q.get('range'), q.get('pooja') || '')), true;
    if (p === 'settings' && req.method === 'GET') return send(res, 200, { settings: OBS.getSettings(), audit: OBS.auditList(50) }), true;
    if (p === 'settings' && req.method === 'POST') { const b = await body(req), st = OBS.saveSettings({ redact: b.redact, retentionDays: b.retentionDays }); OBS.audit('settings', { ip: s.ip, settings: st }); return send(res, 200, { settings: st }), true; }
    if (p === 'purge' && req.method === 'POST') { const b = await body(req), n = b.all ? OBS.purgeAll() : OBS.purge(); OBS.audit('purge', { ip: s.ip, all: !!b.all, files: n }); return send(res, 200, { removedFiles: n }), true; }
    return send(res, 404, { error: 'not_found' }), true;
  } catch (e) { console.error('admin:', String(e.message).slice(0, 160)); return send(res, 500, { error: 'server' }), true; }
}
module.exports = { handle, setHooks: CONTENT_API.setHooks };
