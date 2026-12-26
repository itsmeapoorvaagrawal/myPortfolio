// पूजा के सारे ठहराव और प्रतीक्षा एक ही जगह: ऐप (index.html) और व्यवस्थापक का "पूजा वर्कफ़्लो" दोनों इन्हीं को पढ़ते हैं, इसलिए आँकड़े कभी अलग नहीं होते।
// मान बदलना हो तो केवल यहीं बदलिए (मिलीसेकंड में, जब तक अलग न लिखा हो)। यजमान के स्लाइडर (ठहराव, क्रिया का समय) इन्हें गुणा करते हैं।
(function (root) {
  const T = {
    PAUSE_SCALE_DEFAULT: 1.5,      // "ठहराव" स्लाइडर का शुरुआती मान (0.5 से 3); नीचे के वाक्य-ठहराव और दोहराव-अंतराल इसी से (मान/1.5) गुणा होते हैं
    ACT_SCALE_DEFAULT: 1,          // "क्रिया का समय" स्लाइडर (0 से 2); 0 = क्रिया-प्रतीक्षा बंद
    RATE_DEFAULT: 0.85,            // बोलने की गति (0.6 से 1.1) जब ब्राउज़र की आवाज़ से बोला जाए
    INTRO_AFTER_MS: 1500,          // पूजा के फल/ध्यान-योग्य बातें सुनाने के बाद
    SENTENCE_GAP_MS: 1200,         // लंबे निर्देश के हर वाक्य (हर क्रिया) के बीच, × (ठहराव/1.5)
    LONG_INSTRUCTION_CHARS: 90,    // इससे लंबा या 2+ वाक्य वाला निर्देश वाक्य-वाक्य बोला जाता है
    AFTER_INSTRUCTION_MS: 2000,    // निर्देश के बाद, श्लोक से पहले
    SANKALP_LEAD_MS: 1500,         // "अब मैं संकल्प बोलूँगा" के बाद
    ECHO_REPEAT_TIMES: 5,          // "मेरे साथ दोहराइए" वाले चरणों में कितनी बार
    ECHO_GAP_BASE_MS: 1200,        // दोहराव के बीच का अंतराल = (आधार + अक्षर × प्रति-अक्षर) × (ठहराव/1.5)
    ECHO_GAP_PER_LETTER_MS: 60,
    ACT_BASE_SECONDS: 3,           // क्रिया का समय: छोटा निर्देश 3 सेकंड,
    ACT_LONG_CHARS: 60,            // 60 अक्षर से लंबा +1 सेकंड,
    ACT_LONGER_CHARS: 110,         // 110 अक्षर से लंबा +1 और; या चरण में `act` (सेकंड) लिखा हो तो वही; × "क्रिया का समय" स्लाइडर
    DEFAULT_ACT_WAIT_MS: 3500,     // क्रिया का समय 0 हो तो हर चरण के बाद इतनी चुप्पी; चरण में `wait` (मिलीसेकंड) हो तो उससे कम नहीं
    JAPA_GAP_MS: 900,              // मंत्र-संग्रह में "बार-बार सुनें" (जप) के दो पाठों के बीच
    PADA_GAP_MS: 450,              // रिकॉर्डिंग में श्लोक के चरणों के बीच का ठहराव
    LINE_GAP_MS: 900,              // रिकॉर्डिंग में पंक्तियों के बीच का ठहराव
    SILENCE_MIN_S: 0.16,           // रिकॉर्डिंग में इससे छोटी चुप्पी को ठहराव नहीं माना जाता (सेकंड)
  };
  const sentences = (text) => String(text || '').split(/(?<=[।!?])\s*/).map((x) => x.trim()).filter(Boolean);
  const actSeconds = (st, scale, TT) => { TT = TT || T; if (!(scale > 0)) return 0; if (typeof st.act === 'number') return Math.round(st.act * scale); const len = (st.instruction || '').length; return Math.round((TT.ACT_BASE_SECONDS + (len > TT.ACT_LONG_CHARS) + (len > TT.ACT_LONGER_CHARS)) * scale); };
  const letters = (s) => String(s || '').replace(/[^ऀ-ॿ]/g, '').length;
  // एक चरण का क्रम और हर ठहराव (मिलीसेकंड), यजमान के स्लाइडर के अनुसार
  function plan(st, o) {
    o = o || {}; const TT = o.T || T, ps = o.pauseScale == null ? TT.PAUSE_SCALE_DEFAULT : o.pauseScale, as = o.actScale == null ? TT.ACT_SCALE_DEFAULT : o.actScale, k = ps / T.PAUSE_SCALE_DEFAULT, out = [];
    const parts = sentences(st.instruction), stx = Object.assign({}, st); if (o.act != null) stx.act = o.act; if (o.wait != null) stx.wait = o.wait;
    if (st.optional) out.push({ kind: 'ask', label: 'वैकल्पिक चरण: यजमान से पूछता है (हाँ/नहीं)' });
    if (st.instruction) {
      const multi = parts.length >= 2 || String(st.instruction).length > TT.LONG_INSTRUCTION_CHARS;
      out.push({ kind: 'speak', label: 'निर्देश बोलता है' + (multi ? ' (' + parts.length + ' वाक्य, एक-एक करके)' : '') });
      if (multi) for (let i = 0; i < parts.length - 1; i++) out.push({ kind: 'pause', key: 'SENTENCE_GAP_MS', label: 'वाक्य ' + (i + 1) + ' के बाद', ms: Math.round(TT.SENTENCE_GAP_MS * k) });
      out.push({ kind: 'pause', key: 'AFTER_INSTRUCTION_MS', label: 'निर्देश के बाद, श्लोक से पहले', ms: TT.AFTER_INSTRUCTION_MS });
    }
    if (st.title === 'संकल्प') { out.push({ kind: 'speak', label: '"अब मैं संकल्प बोलूँगा। आप दोहराइए।"' }); out.push({ kind: 'pause', key: 'SANKALP_LEAD_MS', label: 'संकल्प से पहले', ms: TT.SANKALP_LEAD_MS }); out.push({ kind: 'speak', label: 'संकल्प 2-3 शब्दों के टुकड़ों में, यजमान साथ-साथ दोहराता है' }); }
    else if (st.sloka) out.push({ kind: 'speak', label: 'श्लोक/मंत्र बोलता है (रिकॉर्डिंग में पद-ठहराव ' + TT.PADA_GAP_MS + ' ms, पंक्ति-ठहराव ' + TT.LINE_GAP_MS + ' ms)' });
    if (st.meaning) out.push({ kind: 'optional', label: 'अर्थ सुनाता है (केवल यदि "अर्थ भी सुनाएँ" चुना हो)' });
    let echoMs = 0;
    if (st.echo) { const gap = Math.round((TT.ECHO_GAP_BASE_MS + TT.ECHO_GAP_PER_LETTER_MS * letters(st.echo)) * k); echoMs = gap * TT.ECHO_REPEAT_TIMES; out.push({ kind: 'echo', key: 'ECHO_REPEAT_TIMES', label: '"आप मेरे साथ दोहराइए": ' + TT.ECHO_REPEAT_TIMES + ' बार, हर बार ' + (gap / 1000).toFixed(1) + ' s सुनता है', ms: echoMs, gap, times: TT.ECHO_REPEAT_TIMES, phrase: st.echo }); }
    const act = actSeconds(stx, as, TT), actMs = Math.max(act * 1000, stx.wait || 0) || TT.DEFAULT_ACT_WAIT_MS;
    out.push({ kind: 'act', label: act ? 'क्रिया का समय (यजमान पूजा-क्रिया करता है)' + (typeof stx.act === 'number' ? ' [चरण में act=' + stx.act + ' s]' : '') + (stx.wait ? ' [चरण में wait=' + stx.wait + ' ms]' : '') : 'डिफ़ॉल्ट चुप्पी (क्रिया का समय 0 है)', ms: actMs });
    const pauseMs = out.reduce((a, x) => a + (x.ms || 0), 0);
    return { steps: out, pauseMs, actMs, echoMs };
  }
  // ---- व्यवस्थापक की सेटिंग (draft/publish): मान की सीमाएँ, जाँच, और किसी चरण पर लागू अंतिम मान ----
  const RANGE = {};
  Object.keys(T).forEach((k) => { RANGE[k] = /SCALE_DEFAULT$/.test(k) ? (k === 'PAUSE_SCALE_DEFAULT' ? [0.5, 3] : [0, 2]) : k === 'RATE_DEFAULT' ? [0.6, 1.1] : k === 'ECHO_REPEAT_TIMES' ? [1, 12] : /CHARS$/.test(k) ? [10, 400] : k === 'SILENCE_MIN_S' ? [0.05, 1] : /SECONDS$/.test(k) ? [0, 30] : /PER_LETTER_MS$/.test(k) ? [0, 300] : /_MS$/.test(k) ? [0, 30000] : [0, 1000]; });
  const STEP_KEYS = ['AFTER_INSTRUCTION_MS', 'SENTENCE_GAP_MS', 'ECHO_REPEAT_TIMES', 'ECHO_GAP_BASE_MS', 'ECHO_GAP_PER_LETTER_MS', 'DEFAULT_ACT_WAIT_MS', 'SANKALP_LEAD_MS'];
  const STEP_EXTRA = { act: [0, 120], wait: [0, 120000] };   // चरण का अपना act (सेकंड) / wait (मिलीसेकंड)
  const numIn = (v, r) => { const n = Number(v); return Number.isFinite(n) && n >= r[0] && n <= r[1] ? n : null; };
  function sanitize(cfg) {   // अनजान या सीमा से बाहर के मान हटाकर साफ़ सेटिंग लौटाता है
    const out = { global: {}, poojas: {} }, drop = [];
    const take = (src, allowed, dst, where) => { Object.keys(src || {}).filter((k) => k !== 'title').forEach((k) => { const r = allowed[k]; const n = r ? numIn(src[k], r) : null; if (n == null) drop.push(where + '.' + k); else dst[k] = n; }); };
    take(cfg && cfg.global, RANGE, out.global, 'global');
    Object.keys((cfg && cfg.poojas) || {}).forEach((pid) => {
      if (!/^[a-z0-9_-]{1,40}$/i.test(pid)) { drop.push(pid); return; }
      const src = cfg.poojas[pid] || {}, dst = { defaults: {}, steps: {} };
      take(src.defaults, RANGE, dst.defaults, pid + '.defaults');
      Object.keys(src.steps || {}).forEach((n) => {
        if (!/^\d{1,3}$/.test(n)) { drop.push(pid + '.steps.' + n); return; }
        const e = src.steps[n] || {}, d = {}; if (typeof e.title === 'string') d.title = e.title.slice(0, 120);
        const allowed = {}; STEP_KEYS.forEach((k) => { allowed[k] = RANGE[k]; }); Object.assign(allowed, STEP_EXTRA);
        take(e, allowed, d, pid + '.steps.' + n); if (Object.keys(d).filter((k) => k !== 'title').length) dst.steps[n] = d;
      });
      if (Object.keys(dst.defaults).length || Object.keys(dst.steps).length) out.poojas[pid] = dst;
    });
    return { config: out, dropped: drop };
  }
  // किसी चरण पर लागू मान: चरण > पूजा > सब पूजाएँ > डिफ़ॉल्ट; चरण का शीर्षक बदल गया हो तो उस चरण की सेटिंग छोड़ दी जाती है
  function effective(cfg, poojaId, stepNo, st) {
    const E = Object.assign({}, T); if (!cfg) return E;
    Object.assign(E, cfg.global || {}); const pj = cfg.poojas && cfg.poojas[poojaId];
    if (pj) { Object.assign(E, pj.defaults || {}); const e = pj.steps && pj.steps[String(stepNo)]; if (e && (!e.title || !st || e.title === st.title)) STEP_KEYS.concat(['act', 'wait']).forEach((k) => { if (e[k] != null) E[k === 'act' ? '_act' : k === 'wait' ? '_wait' : k] = e[k]; }); }
    return E;
  }
  const api = { T, plan, sentences, actSeconds, letters, RANGE, STEP_KEYS, STEP_EXTRA, sanitize, effective };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.POOJA_TIMING = api;
})(typeof self !== 'undefined' ? self : this);
