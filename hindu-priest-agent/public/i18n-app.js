// ऐप (index.html) की भाषा: पेज की भाषा English हो तो इंटरफ़ेस के हिंदी शब्द (बटन, लेबल, स्थिति-संदेश) अंग्रेज़ी में दिखते हैं।
// पूजा और मंत्र की सामग्री (श्लोक, निर्देश, अर्थ, पूजा के नाम) और आचार्य जी की बातचीत हिंदी ही रहती है: वे इस शब्दकोश में हैं ही नहीं।
// काम: DOM के पाठ-नोड और title/placeholder/aria-label पर शब्दकोश का सटीक मेल (या नीचे के पैटर्न); बदलाव MutationObserver से पकड़े जाते हैं।
(function () {
  const EX = {
    'बार शेष': 'repeats left', 'शेष': 'left', 'पूर्ण': 'Done', 'अब तक': 'So far', 'लगभग शेष समय': 'Time left (about)', 'लगभग और': 'About more', 'मिनट': 'min', 'बार': 'repeats', 'एक मिनट से कम': 'Under a minute', 'गिनती': 'COUNT', 'समय': 'TIMER', 'जप': 'Jaap', 'छोटा करें': 'Minimize', 'पूरी स्क्रीन': 'Full screen', 'स्क्रीन जागती रहेगी': 'The screen stays awake while chanting', 'जप संपन्न': 'Jaap complete', '✔ जप संपन्न': '✔ Jaap complete', 'फिर से करें': 'Do again', 'बंद करें': 'Close', 'रुका है': 'Paused', 'कुल समय': 'Total time',
    'प्रवेश करें': 'Enter', 'आचार्य जी': 'AcharyaJi',
    'पूजा करवाने के लिए आगे बढ़ें। आवाज़ सुनने के लिए ध्वनि चालू रखें। बीच में रोकने और मंत्र दोहराने के लिए माइक का उपयोग करें, और हेडफ़ोन लगाएँ तो बेहतर रहेगा।': 'Continue to have a pooja performed. Keep the sound on to hear the priest. Use the microphone to interrupt and to repeat mantras; headphones work best.',
    'होम पर जाएँ': 'Go to home', 'होम': 'Home', 'होम पर लौटें': 'Back to home',
    'मंत्र और श्लोक संग्रह': 'Mantras and Shlokas', '← सभी देवता': '← All deities', 'अनुकूलन': 'Customization', 'अनुकूलन (आवाज़ और सुनने की पसंद)': 'Customization (voice and listening preferences)', '← मंत्र': '← Mantras', 'मंत्र पर लौटें': 'Back to mantras',
    'मंत्र सुनाते समय अर्थ भी बोलें': 'Speak the meaning too while reciting', 'आवाज़:': 'Voice:', 'सुनें': 'Listen', 'चुनी हुई आवाज़ सुनें': 'Listen to the chosen voice', 'शैली:': 'Style:', 'अपनी पसंद': 'My choice',
    'गुरुजी: गहरा और धीमा': 'Guruji: deep and slow', 'आचार्य: गंभीर': 'Acharya: solemn', 'सौम्य पंडित': 'Gentle pandit', 'गहन वैदिक स्वर': 'Deep Vedic tone',
    'मराठी/नेपाली आवाज़ें भी (देवनागरी पढ़ती हैं)': 'Also Marathi/Nepali voices (they read Devanagari)', 'गंभीरता:': 'Depth:', 'गति:': 'Speed:', 'मंत्र-गति:': 'Chant speed:', 'रिकॉर्डिंग-गति:': 'Recording speed:',
    'रिकॉर्डिंग में ठहराव बराबर करें': 'Even out pauses in recordings', 'रिकॉर्डिंग-ठहराव:': 'Recording pause:', 'ठहराव:': 'Pause:', 'क्रिया का समय:': 'Action time:', 'बंद': 'Off',
    'शोर से बचाव (बीच में टोकना कठिन, गूँज अनदेखी)': 'Noise protection (harder to interrupt, echo ignored)', 'पुश-टू-टॉक (Space या माइक बटन दबाकर बोलें)': 'Push-to-talk (hold Space or the mic button to speak)', 'उच्चारण-सुधार': 'Pronunciation fix',
    'हिंदी आवाज़ नहीं मिली': 'No Hindi voice found', 'कोई पुरुष आवाज़ नहीं मिली: Edge में खोलें, या Windows में हिंदी (Hemant) आवाज़ जोड़ें': 'No male voice found: open in Edge, or add the Hindi (Hemant) voice in Windows',
    'आप मेरे पीछे दोहराइए (बोलकर या लिखकर):': 'Repeat after me (speak or type):', 'मैंने दोहरा दिया': 'I have repeated', 'हाँ, सुनाइए': 'Yes, please', 'नहीं, आगे बढ़ें': 'No, continue', 'सामग्री तैयार है, पूजा आरंभ करें': 'Materials ready, begin the pooja',
    'रोकें': 'Pause', 'आगे बढ़ें': 'Continue', 'दोहराएँ': 'Repeat', 'अगला चरण': 'Next step', 'समाप्त': 'End', 'अर्थ भी सुनाएँ': 'Read the meaning too',
    'चित्र भेजें': 'Send a picture', 'यहाँ लिखें या बोलें…': 'Type or speak here…', 'बोलें': 'Speak', 'भेजें': 'Send',
    'एक बार सुनें': 'Play once', 'जप (बार):': 'Repeats:', 'समय:': 'Time:', 'पहले की तैयारी': 'Preparation first', 'सामग्री': 'Materials',
    'ये कुछ प्रचलित पूजाएँ हैं। इनके अलावा आप कोई भी हिंदू पूजा या व्रत माँग सकते हैं, बस नाम बता दीजिए।': 'These are some common poojas. You can also ask for any Hindu pooja or vrat; just tell me its name.',
    'पूजा आरंभ करने से पहले तैयारी कर लीजिए और नीचे की सब सामग्री अपने पास रख लीजिए।': 'Before starting, get ready and keep all the materials below with you.',
    'रिकॉर्डिंग': 'Recording', 'कोई स्पष्ट आदेश नहीं सुना, पूजा जारी है': 'No clear command heard; the pooja continues',
    'बोलिए… (छोड़ने पर भेजा जाएगा)': 'Speak… (sent when you release)', 'सामग्री एकत्र करके "मैं तैयार हूँ" कहिए या बटन दबाइए': 'Gather the materials, then say "I am ready" or press the button',
    'आपकी बारी: मंत्र दोहराइए…': 'Your turn: repeat the mantra…', 'माइक उपलब्ध नहीं है: लिखकर दोहराइए या बटन दबाइए': 'Microphone not available: type it or press the button', 'हाँ या नहीं कहिए, या बटन दबाइए': 'Say yes or no, or press a button',
    'पूजा चल रही है… बीच में रोकने के लिए बोलें या लिखें': 'The pooja is in progress… speak or type to interrupt', 'अगली पूजा के लिए नाम बताइए': 'Tell me the name of the next pooja', 'आचार्य जी सुन रहे हैं…': 'AcharyaJi is listening…',
    'ऑफ़लाइन मोड: Claude से संपर्क नहीं हो पाया': 'Offline mode: could not reach Claude', 'ऑफ़लाइन मोड: सीमित सुविधाएँ': 'Offline mode: limited features',
    'पूजा रुकी हुई है। संग्रह बंद करके "आगे बढ़ें" दबाइए।': 'The pooja is paused. Close the collection and press "Continue".', 'सामग्री तैयार हो जाए तो "मैं तैयार हूँ" कहिए': 'When the materials are ready, say "I am ready"',
    'पूजा रुकी है। "आगे बढ़ें" दबाएँ या बोलें।': 'The pooja is paused. Press "Continue" or say it.', 'पूजा रुकी हुई है। "आगे बढ़ें" दबाएँ या बोलें।': 'The pooja is paused. Press "Continue" or say it.', 'पूजा रुकी है। जप के बाद "आगे बढ़ें" दबाइए।': 'The pooja is paused. Press "Continue" after the japa.',
    'पूजा रुकी है।': 'The pooja is paused.', 'पूजा रुकी है। संग्रह बंद करके "आगे बढ़ें" दबाइए।': 'The pooja is paused. Close the collection and press "Continue".',
    'इस ब्राउज़र में आवाज़ पहचान नहीं है (Chrome या Edge उपयोग करें)': 'Speech recognition is not available in this browser (use Chrome or Edge)', 'माइक की अनुमति नहीं मिली।': 'Microphone permission was not granted.', 'माइक चालू है, बोलिए…': 'The mic is on, please speak…',
    'पुश-टू-टॉक चालू: Space या माइक बटन दबाकर रखिए और बोलिए': 'Push-to-talk on: hold Space or the mic button and speak', 'आपने रोका है, लिखकर भेजिए…': 'You interrupted; type and send…', 'चित्र जुड़ गया। संदेश लिखें या सीधे भेजें दबाएँ।': 'Picture attached. Write a message or just press Send.',
    'रुका है': 'paused', 'सभी देवता': 'All deities', 'पिछले देवता': 'Previous deity', 'अगले देवता': 'Next deity',
  };
  // ढाँचे वाले पाठ: (regex, बदलने का फ़ंक्शन)
  const RE = [
    [/^अर्थ: ([\s\S]*)$/, (m) => 'Meaning: ' + m[1]],
    [/^(\d+) मिनट$/, (m) => m[1] + ' min'], [/^(\d+) मंत्र$/, (m) => m[1] + ' mantras'],
    [/^(\d+) \/ (\d+) बार$/, (m) => m[1] + ' / ' + m[2] + ' times'], [/^(\d+) बार · शेष (.+?)( · रुका है)?$/, (m) => m[1] + ' times · ' + m[2] + ' left' + (m[3] ? ' · paused' : '')],
    [/^सुन रहा हूँ: ([\s\S]*)$/, (m) => 'Listening: ' + m[1]], [/^दोहराइए: ([\s\S]*)$/, (m) => 'Repeat: ' + m[1]],
    [/^क्रिया कीजिए… (\d+) सेकंड$/, (m) => 'Do the action… ' + m[1] + ' s'], [/^साथ दोहराइए \((\d+)\/(\d+)\)$/, (m) => 'Repeat along (' + m[1] + '/' + m[2] + ')'],
    [/^हॉस्टेड आवाज़ नहीं चली: ([\s\S]*)$/, (m) => 'Hosted voice did not play: ' + m[1]],
    [/^पुरुष · ([\s\S]*)$/, (m) => 'Male · ' + m[1]], [/^स्त्री · ([\s\S]*)$/, (m) => 'Female · ' + m[1]], [/^(\d+) पुरुष आवाज़(?:ें)? मिलीं$/, (m) => m[1] + ' male voice(s) found'],
  ];
  const NOTR = '.msg, #sloka, #stInstr, #stTitle, #meaning, .mcard .t, .mcard h4, .mcard .u, .deity b, #samagri li, .menu, #echoText';
  const NOTR_GEN = NOTR.replace('.msg, ', '');   // ऐप के अपने हिंदी वाक्य (.msg में) भी बदलें; मॉडल का उत्तर चुनी भाषा में आता है, सटीक मेल नहीं बैठता
  const tplCache = {};
  function tpls(L, g) {   // हिंदी ढाँचे ("{1} मिनट") से regex बनाकर उसी भाषा का अनुवाद भरना
    if (tplCache[L]) return tplCache[L];
    return (tplCache[L] = Object.keys(g.app).filter((k) => /\{\d\}/.test(k)).sort((a, b) => b.length - a.length).map((k) => [new RegExp('^' + k.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\\?\{(\d)\\?\}/g, '([\\s\\S]+?)') + '$'), (m) => g.app[k].replace(/\{(\d)\}/g, (x, n) => m[+n] || '')]));
  }
  const tr = (txt, el) => {
    const raw = txt.trim(); if (!raw || !/[ऀ-ॿ]/.test(raw)) return null;
    const L = I18N.lang();
    if (el && el.closest && el.closest(L === 'en' ? NOTR : NOTR_GEN)) return null;
    let out = null;
    if (L !== 'en') {
      const g = I18N.gen(L); if (!g) return null;
      if (g.app[raw] != null) out = g.app[raw]; else for (const [re, f] of tpls(L, g)) { const m = re.exec(raw); if (m) { out = f(m); break; } }
      return out == null ? null : txt.replace(raw, out);
    }
    if (raw === 'रोकें' && el && el.closest && el.closest('[data-a=stop]')) out = 'Stop';
    else if (EX[raw] != null) out = EX[raw];
    else for (const [re, f] of RE) { const m = re.exec(raw); if (m) { out = f(m); break; } }
    return out == null ? null : txt.replace(raw, out);
  };
  const orig = new WeakMap();   // पाठ-नोड → हिंदी मूल (वापस हिंदी करने के लिए)
  let busy = false;
  function node(n, en) {
    if (n.nodeType === 3) {
      const p = n.parentNode; if (p && /^(SCRIPT|STYLE)$/.test(p.nodeName)) return;
      if (en) { const o = orig.has(n) && orig.get(n).en === n.nodeValue ? orig.get(n).hi : n.nodeValue; const r = tr(o, p); if (r != null && r !== n.nodeValue) { orig.set(n, { hi: o, en: r }); n.nodeValue = r; } }
      else if (orig.has(n)) { n.nodeValue = orig.get(n).hi; orig.delete(n); }
    } else if (n.nodeType === 1) {
      ['placeholder', 'title', 'aria-label'].forEach((a) => {
        if (!n.hasAttribute(a)) return; const k = '_hi_' + a, v = n.getAttribute(a);
        if (en) { const o = n[k] && n[k].en === v ? n[k].hi : v; const r = tr(o, n); if (r != null && r !== v) { n[k] = { hi: o, en: r }; n.setAttribute(a, r); } }
        else if (n[k]) { n.setAttribute(a, n[k].hi); n[k] = null; }
      });
      n.childNodes.forEach((c) => node(c, en));
    }
  }
  function run() { busy = true; try { node(document.body, I18N.lang() !== 'hi'); } finally { busy = false; } }
  const obs = new MutationObserver((ms) => {
    if (busy || I18N.lang() === 'hi') return; busy = true;
    try { ms.forEach((m) => { if (m.type === 'characterData') node(m.target, true); else if (m.type === 'attributes') node(m.target, true); else m.addedNodes.forEach((n) => node(n, true)); }); } finally { busy = false; }
  });
  obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title', 'aria-label'] });
  document.addEventListener('langchange', run);
  run();
})();
