// इस डिवाइस पर प्रोफ़ाइल (नाम, गोत्र, नगर, फ़ोटो): केवल ब्राउज़र के localStorage में, सर्वर पर नहीं जाती।
// होम, प्रोफ़ाइल, संपर्क और ऐप (आचार्य जी), सब इसी को पढ़ते हैं। साइन आउट = इस डिवाइस का सारा स्थानीय डेटा मिटाना।
(function (root) {
  const KP = 'acharya.profile', KF = 'acharya.photo';
  const safe = (f, d) => { try { return f(); } catch (e) { return d; } };
  const api = {
    get: () => safe(() => JSON.parse(localStorage.getItem(KP) || '{}') || {}, {}),
    save: (p) => safe(() => {
      const old = api.get(), n = { name: (p.name || '').trim(), gotra: (p.gotra || '').trim(), place: (p.place || '').trim(), dob: (p.dob || '').trim(), rashi: (p.rashi || '').trim() }, loc = {}, from = p.loc || old.loc || {};
      Object.keys(from).forEach((l) => { Object.keys(from[l] || {}).forEach((f) => { const e = from[l][f]; if (e && e.val && e.src === n[f]) (loc[l] = loc[l] || {})[f] = e; }); });   // मूल पाठ बदलने पर पुरानी वर्तनी हटती है
      if (Object.keys(loc).length) n.loc = loc; localStorage.setItem(KP, JSON.stringify(n)); return true;
    }, false),
    // नाम/गोत्र/नगर को चुनी लिपि में (जैसे Apoorva → अपूर्वा), अगर बनाया जा चुका हो; वरना जैसा लिखा था। पूजा के पाठ, बोलने और अभिवादन के लिए
    local: (f, lang) => { const p = api.get(), l = lang || (root.I18N && root.I18N.lang && root.I18N.lang()) || 'hi', e = p.loc && p.loc[l] && p.loc[l][f]; return e && e.val && e.src === p[f] ? e.val : (p[f] || ''); },
    setLocal: (lang, f, src, val) => safe(() => { const p = api.get(); p.loc = p.loc || {}; (p.loc[lang] = p.loc[lang] || {})[f] = { src, val }; localStorage.setItem(KP, JSON.stringify(p)); return true; }, false),
    // किस लिपि में बदलना है: अंग्रेज़ी में कुछ नहीं; पाठ में पहले से उसी भाषा के अक्षर हों तो भी नहीं
    scriptOf: (lang) => ({ hi: 'Devanagari', mr: 'Devanagari', gu: 'Gujarati', ta: 'Tamil', te: 'Telugu' }[lang] || ''),
    needsLocal: (text, lang) => !!api.scriptOf(lang) && /[A-Za-z]/.test(text || '') && !/[\u0900-\u0DFF]/.test(text || ''),
    photo: () => safe(() => localStorage.getItem(KF) || '', ''),
    setPhoto: (d) => safe(() => { if (d) localStorage.setItem(KF, d); else localStorage.removeItem(KF); return true; }, false),
    // चुनी हुई तस्वीर को बीच से वर्गाकार काटकर 256 px की छोटी JPEG बनाना (localStorage में कम जगह लगे)
    fileToAvatar: (file, size) => new Promise((res, rej) => {
      size = size || 256;
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        const s = Math.min(img.width, img.height), c = document.createElement('canvas'); c.width = c.height = size;
        c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
        URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('तस्वीर पढ़ी नहीं जा सकी')); };
      img.src = url;
    }),
    initial: () => { const n = (api.local('name') || '').trim(); return n ? Array.from(n)[0] : ''; },
    signedIn: () => !!(api.get().name || api.photo()),
    signOut: () => { safe(() => localStorage.clear()); safe(() => sessionStorage.clear()); },
    // अवतार का HTML-रहित भराव: फ़ोटो हो तो वह, वरना पहला अक्षर, वरना कमल
    paint: (el) => {
      const ph = api.photo(), ini = api.initial();
      el.textContent = ''; el.classList.toggle('has-photo', !!ph);
      if (ph) { const i = document.createElement('img'); i.alt = ''; i.src = ph; el.appendChild(i); }
      else if (ini) el.textContent = ini;
      else el.innerHTML = '<svg width="26" height="13" viewBox="0 0 48 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M24 22C18 18 16 11 24 3c8 8 6 15 0 19z"/><path d="M24 22C14 21 8 14 10 8c8 1 13 6 14 14z"/><path d="M24 22c10-1 16-8 14-14-8 1-13 6-14 14z"/></g></svg>';
    },
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PROFILE = api;
})(typeof self !== 'undefined' ? self : this);
