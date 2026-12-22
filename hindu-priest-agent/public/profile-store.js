// इस डिवाइस पर प्रोफ़ाइल (नाम, गोत्र, नगर, फ़ोटो): केवल ब्राउज़र के localStorage में, सर्वर पर नहीं जाती।
// होम, प्रोफ़ाइल, संपर्क और ऐप (आचार्य जी), सब इसी को पढ़ते हैं। साइन आउट = इस डिवाइस का सारा स्थानीय डेटा मिटाना।
(function (root) {
  const KP = 'acharya.profile', KF = 'acharya.photo';
  const safe = (f, d) => { try { return f(); } catch (e) { return d; } };
  const api = {
    get: () => safe(() => JSON.parse(localStorage.getItem(KP) || '{}') || {}, {}),
    save: (p) => safe(() => { localStorage.setItem(KP, JSON.stringify({ name: (p.name || '').trim(), gotra: (p.gotra || '').trim(), place: (p.place || '').trim(), dob: (p.dob || '').trim(), rashi: (p.rashi || '').trim() })); return true; }, false),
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
    initial: () => { const n = (api.get().name || '').trim(); return n ? Array.from(n)[0] : ''; },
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
