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
  const actSeconds = (st, scale) => { if (!(scale > 0)) return 0; if (typeof st.act === 'number') return Math.round(st.act * scale); const len = (st.instruction || '').length; return Math.round((T.ACT_BASE_SECONDS + (len > T.ACT_LONG_CHARS) + (len > T.ACT_LONGER_CHARS)) * scale); };
  const letters = (s) => String(s || '').replace(/[^ऀ-ॿ]/g, '').length;
  // एक चरण का क्रम और हर ठहराव (मिलीसेकंड), यजमान के स्लाइडर के अनुसार
  function plan(st, o) {
    o = o || {}; const ps = o.pauseScale == null ? T.PAUSE_SCALE_DEFAULT : o.pauseScale, as = o.actScale == null ? T.ACT_SCALE_DEFAULT : o.actScale, k = ps / T.PAUSE_SCALE_DEFAULT, out = [];
    const parts = sentences(st.instruction);
    if (st.optional) out.push({ kind: 'ask', label: 'वैकल्पिक चरण: यजमान से पूछता है (हाँ/नहीं)' });
    if (st.instruction) {
      const multi = parts.length >= 2 || String(st.instruction).length > T.LONG_INSTRUCTION_CHARS;
      out.push({ kind: 'speak', label: 'निर्देश बोलता है' + (multi ? ' (' + parts.length + ' वाक्य, एक-एक करके)' : '') });
      if (multi) for (let i = 0; i < parts.length - 1; i++) out.push({ kind: 'pause', label: 'वाक्य ' + (i + 1) + ' के बाद', ms: Math.round(T.SENTENCE_GAP_MS * k) });
      out.push({ kind: 'pause', label: 'निर्देश के बाद, श्लोक से पहले', ms: T.AFTER_INSTRUCTION_MS });
    }
    if (st.title === 'संकल्प') { out.push({ kind: 'speak', label: '"अब मैं संकल्प बोलूँगा। आप दोहराइए।"' }); out.push({ kind: 'pause', label: 'संकल्प से पहले', ms: T.SANKALP_LEAD_MS }); out.push({ kind: 'speak', label: 'संकल्प 2-3 शब्दों के टुकड़ों में, यजमान साथ-साथ दोहराता है' }); }
    else if (st.sloka) out.push({ kind: 'speak', label: 'श्लोक/मंत्र बोलता है (रिकॉर्डिंग में पद-ठहराव ' + T.PADA_GAP_MS + ' ms, पंक्ति-ठहराव ' + T.LINE_GAP_MS + ' ms)' });
    if (st.meaning) out.push({ kind: 'optional', label: 'अर्थ सुनाता है (केवल यदि "अर्थ भी सुनाएँ" चुना हो)' });
    let echoMs = 0;
    if (st.echo) { const gap = Math.round((T.ECHO_GAP_BASE_MS + T.ECHO_GAP_PER_LETTER_MS * letters(st.echo)) * k); echoMs = gap * T.ECHO_REPEAT_TIMES; out.push({ kind: 'echo', label: '"आप मेरे साथ दोहराइए": ' + T.ECHO_REPEAT_TIMES + ' बार, हर बार ' + (gap / 1000).toFixed(1) + ' s सुनता है', ms: echoMs, gap, times: T.ECHO_REPEAT_TIMES, phrase: st.echo }); }
    const act = actSeconds(st, as), actMs = Math.max(act * 1000, st.wait || 0) || T.DEFAULT_ACT_WAIT_MS;
    out.push({ kind: 'act', label: act ? 'क्रिया का समय (यजमान पूजा-क्रिया करता है)' + (typeof st.act === 'number' ? ' [चरण में act=' + st.act + ' s]' : '') + (st.wait ? ' [चरण में wait=' + st.wait + ' ms]' : '') : 'डिफ़ॉल्ट चुप्पी (क्रिया का समय 0 है)', ms: actMs });
    const pauseMs = out.reduce((a, x) => a + (x.ms || 0), 0);
    return { steps: out, pauseMs, actMs, echoMs };
  }
  const api = { T, plan, sentences, actSeconds, letters };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.POOJA_TIMING = api;
})(typeof self !== 'undefined' ? self : this);
