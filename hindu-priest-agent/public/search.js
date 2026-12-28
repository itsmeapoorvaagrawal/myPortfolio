// पूरे ऐप की खोज: हर शीर्ष-पट्टी में 🔍 बटन। सूचकांक /api/find-index से एक बार (ETag से ताज़ा), खोज ब्राउज़र के भीतर, बिना AI।
// हिंदी/रोमन/वर्तनी की भूल: शब्दों को "व्यंजन-ढाँचे" (hnmn cls) में बदलकर मिलाया जाता है। आचार्य जी (AI) केवल बटन दबाने पर।
(function () {
  const t = (k, v) => (window.I18N ? I18N.t(k, v) : k), esc = (x) => String(x == null ? '' : x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const LOC = { en: 'en-IN', hi: 'hi-IN', mr: 'mr-IN', gu: 'gu-IN', ta: 'ta-IN', te: 'te-IN' };
  const ICON = '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.500" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 16l4.500 4.500" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/></svg>';
  const CATS = [['pooja', '🪔', 's.c.pooja'], ['mantra', '📿', 's.c.mantra'], ['aarti', '🔔', 's.c.aarti'], ['panchang', '📅', 's.c.panchang'], ['darshan', '🛕', 's.c.darshan'], ['help', '❓', 's.c.help']];
  const POPULAR = ['गणेश पूजन', 'लक्ष्मी आरती', 'महामृत्युंजय मंत्र', 'आज की तिथि', 'दिवाली'];
  let IX = null, ixPromise = null, panel = null, opener = null, cat = '', last = { q: '', n: 0, opened: null, ask: false, sent: true }, fest = {}, timer = null, rec = null;

  // ---- वर्तनी-निरपेक्ष "ढाँचा": देवनागरी और रोमन दोनों को एक जैसे व्यंजन-क्रम में ----
  const DV = { 'क': 'k', 'ख': 'k', 'ग': 'g', 'घ': 'g', 'ङ': 'n', 'च': 'c', 'छ': 'c', 'ज': 'j', 'झ': 'j', 'ञ': 'n', 'ट': 't', 'ठ': 't', 'ड': 'd', 'ढ': 'd', 'ण': 'n', 'त': 't', 'थ': 't', 'द': 'd', 'ध': 'd', 'न': 'n', 'प': 'p', 'फ': 'p', 'ब': 'b', 'भ': 'b', 'म': 'm', 'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v', 'श': 's', 'ष': 's', 'स': 's', 'ह': 'h', 'ळ': 'l', 'ड़': 'd', 'ढ़': 'd', 'ज़': 'j', 'फ़': 'p', 'क़': 'k', 'ख़': 'k', 'ग़': 'g' };
  function skel(s) {
    s = String(s || '').normalize('NFC').toLowerCase().replace(/क्ष/g, 'ks').replace(/ज्ञ/g, 'gn').replace(/ं|ँ|ः/g, 'n');
    s = s.replace(/[\u093c]/g, '');
    let out = '';
    s = s.replace(/ksh/g, 'ks').replace(/chh/g, 'c').replace(/ch/g, 'c').replace(/sh/g, 's').replace(/[kgtdpbjc]h/g, (m) => m[0]).replace(/ph/g, 'p').replace(/f/g, 'p').replace(/w/g, 'v').replace(/z/g, 'j').replace(/q/g, 'k').replace(/x/g, 'ks');
    for (const ch of s) { if (DV[ch]) out += DV[ch]; else if (/[bcdghjklmnprstvyk]/.test(ch)) out += ch === 'c' ? 'c' : ch; else if (ch === ' ' || ch === '/' || ch === '-') out += ' '; }
    return out.replace(/(.)\1+/g, '$1').replace(/\s+/g, ' ').trim();
  }
  const norm = (s) => String(s || '').normalize('NFC').toLowerCase().replace(/[\u093c\u0951-\u0954]/g, '').replace(/[।॥,.;:!?()"'\-–]/g, ' ').replace(/\s+/g, ' ').trim();
  function lev(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1; let p = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const c = [i]; let mn = i; for (let j = 1; j <= b.length; j++) { c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); mn = Math.min(mn, c[j]); } if (mn > max) return max + 1; p = c; }
    return p[b.length];
  }
  // ---- सूचकांक ----
  function loadIx() {
    if (IX) return Promise.resolve(IX); if (ixPromise) return ixPromise;
    ixPromise = fetch('/api/find-index', { cache: 'no-cache' }).then((r) => r.json()).then((j) => { IX = prep(j.items); return IX; }).catch(() => { ixPromise = null; return []; });
    return ixPromise;
  }
  const L = () => (window.I18N ? I18N.lang() : 'hi');
  function localTitle(it) {   // चुनी भाषा में नाम: पूजा/मंत्र/आरती के लिए अनुवाद-फ़ाइल से, त्योहार के लिए अंग्रेज़ी/अनुवाद
    const l = L(), g = window.I18N && I18N.gen && I18N.gen(l);
    if (it.k === 'help') return t(it.hq);
    if (l === 'en' && it.en) return it.en;
    if (it.trt && it.trt[l]) return it.trt[l];
    if (g && it.lid && g.content && g.content[it.lid]) return g.content[it.lid];
    if (g && it.pid && g.pan && g.pan[it.hi]) return g.pan[it.hi];
    return it.hi;
  }
  function prep(items) {
    items.forEach((it) => {
      const names = [it.hi, it.en].concat(it.al || []).filter(Boolean).join(' / ').split(' / ');
      it._nm = names.map(norm); it._sk = names.map(skel).filter(Boolean); it._kw = norm(it.kw || ''); it._body = norm(it.body || '');
    });
    return items;
  }
  function wordsOf(it) { const a = new Set(); it._nm.forEach((n) => n.split(' ').forEach((w) => w && a.add(w))); const loc = norm(localTitle(it)); loc.split(' ').forEach((w) => w && a.add(w)); return [...a]; }
  // एक शब्द का अंक (0 = मेल नहीं) और क्या वह "लगभग" मेल है
  function tokScore(tok, sk, it, words, wsk, helpText) {
    let best = 0, fuzzy = false, viaSk = false;
    const locN = norm(localTitle(it)), nm = it._nm.concat([locN]);
    if (nm.some((n) => n === tok)) best = 100; else if (nm.some((n) => n.includes(tok))) best = words.some((w) => w.startsWith(tok)) ? 90 : 70;
    if (best < 60 && sk) { const tol = sk.length >= 8 ? 2 : sk.length >= 5 ? 1 : 0;
      for (const w of wsk) { if (w === sk) { if (best < 75) { best = 75; viaSk = true; } } else if (sk.length >= 3 && w.startsWith(sk)) { if (best < 65) { best = 65; viaSk = true; } } else if (sk.length >= 3 && tol && lev(w, sk, tol) <= tol) { if (best < 50) { best = 50; fuzzy = true; viaSk = true; } } }
    }
    if (best < 40 && tok.length >= 2 && it._kw.includes(tok)) best = 40;
    if (best < 30 && tok.length >= 3 && (it._body.includes(tok) || (helpText && helpText.includes(tok)))) best = 30;
    return { s: best, fuzzy, viaSk: viaSk && best < 80 };
  }
  function search(q) {
    const raw = String(q || '').trim(); if (!raw) return { groups: [], total: 0 };
    const ym = raw.match(/\b(20[2-9]\d)\b/), year = ym ? +ym[1] : null, text = year ? raw.replace(ym[0], ' ') : raw;
    const toks = norm(text).split(' ').filter(Boolean), sks = toks.map(skel);
    const helpTxt = {}; IX.forEach((it) => { if (it.k === 'help') helpTxt[it.id] = norm(t(it.hq) + ' ' + t(it.ha)); });
    const res = [], loose = []; let dym = null;
    IX.forEach((it) => {
      if (it.k === 'help') { it._w = it._w || []; }
      const words = wordsOf(it), wsk = words.map(skel).filter(Boolean).concat(it._sk.flatMap((s) => [s].concat(s.split(' '))));
      let sum = 0, all = true, any = 0, fz = false, vs = 0;
      toks.forEach((tk, i) => { const r = tokScore(tk, sks[i], it, words, wsk, it.k === 'help' ? helpTxt[it.id] : ''); if (r.s > 0) { sum += r.s; any++; if (r.fuzzy) fz = true; if (r.viaSk) vs++; } else all = false; });
      if (!toks.length || !any) return;
      const w = it.k === 'pooja' ? 8 : it.k === 'panchang' ? (year ? 12 : 4) : 0, score = sum / toks.length + w + (all ? 20 : 0);
      if (all) { res.push({ it, score, fuzzy: fz, viaSk: vs === toks.length }); } else if (sum / toks.length >= 20) loose.push({ it, score });
    });
    res.sort((a, b) => b.score - a.score);
    const exactTop = res.length && !res[0].fuzzy; if (res.length && res[0].viaSk && res.length <= 6) dym = localTitle(res[0].it);   // सब शब्द केवल उच्चारण से मिले (वर्तनी अलग): "क्या आप ... खोज रहे थे"
    const filtered = cat ? res.filter((r) => r.it.k === cat) : res, order = ['pooja', 'mantra', 'aarti', 'darshan', 'panchang', 'help'];
    const groups = order.map((k) => ({ k, rows: filtered.filter((r) => r.it.k === k) })).filter((g) => g.rows.length);
    loose.sort((a, b) => b.score - a.score);
    return { groups, total: filtered.length, dym, year, maybe: loose.filter((x) => x.it.k === 'pooja' || x.it.k === 'mantra').slice(0, 2).map((x) => x.it), toks, exactTop };
  }
  // ---- दिखावट ----
  const fmtDate = (d) => { try { return new Date(d + 'T12:00:00').toLocaleDateString(LOC[L()] || 'hi-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return d; } };
  function hl(text, toks) {
    let h = esc(text); toks.filter((x) => x.length >= 2).sort((a, b) => b.length - a.length).forEach((tk) => { const i = norm(text).indexOf(tk); if (i < 0 || norm(text).length !== text.length) return; h = h.replace(new RegExp(tk.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), (m) => '<mark>' + m + '</mark>'); });
    return h;
  }
  function pic(it) {
    if (it.k === 'pooja' || (it.k === 'aarti' && it.im)) { const ok = ['ganesh', 'lakshmi', 'shiv', 'hanuman', 'durga', 'krishna', 'ram', 'saraswati', 'surya', 'vishnu'].includes(it.im); if (ok) return '<span class="sr-ic"><img src="/img/deities/' + it.im + '.jpg" alt="" loading="lazy"></span>'; }
    return '<span class="sr-ic" aria-hidden="true">' + (it.ic || '•') + '</span>';
  }
  function rowHtml(r, toks, year) {
    const it = r.it; let sub = '', url = it.url, title = localTitle(it);
    if (it.k === 'pooja') sub = (it.n ? t('s.steps', { n: it.n }) + ' · ' : '') + (it.sn || '');
    else if (it.k === 'mantra') sub = (it.dn ? it.dn + ' · ' : '') + '▶ ' + t('s.listen');
    else if (it.k === 'aarti') sub = (it.sn || '') + ' · ▶ ' + t('s.listen');
    else if (it.k === 'darshan') { sub = it.sn || ''; }
    else if (it.k === 'panchang') {
      if (it.today) { sub = fmtDate(new Date(Date.now() + 19800000).toISOString().slice(0, 10)); url = '/panchang.html'; }
      else { let d = it.dates && (year ? (fest[year] && fest[year][it.hi]) || it.dates[year] : null); if (!d && it.dates) { const ys = Object.keys(it.dates).filter((x) => x !== 'next').sort(); const today = new Date(Date.now() + 19800000).toISOString().slice(0, 10); d = it.dates.next || ys.map((y) => it.dates[y]).find((x) => x >= today) || it.dates[ys[ys.length - 1]]; }
        if (d) { sub = (it.tithi ? t('s.next') + ' ' : '') + fmtDate(d); url = '/panchang.html#' + d; } }
    } else if (it.k === 'help') { sub = t(it.ha).slice(0, 90) + '…'; }
    return '<a class="sr-row" role="option" href="' + esc(url) + '" data-id="' + esc(it.id) + '" data-k="' + it.k + '"><span class="sr-ic-wrap">' + pic(it) + '</span><span class="sr-tx"><b>' + hl(title, toks) + '</b><small>' + esc(sub) + '</small></span><span class="sr-go" aria-hidden="true">›</span></a>';
  }
  function build() {
    const d = document.createElement('div'); d.id = 'srPanel'; d.hidden = true;
    d.innerHTML = '<div class="sr-scrim"></div><section class="sr-box" role="dialog" aria-modal="true" aria-label="Search"><form class="sr-bar" role="search"><label class="sr-in"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.500" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 16l4.500 4.500" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/></svg><input type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false"></label><button type="button" class="sr-mic" hidden><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button><button type="button" class="sr-x"></button></form><div class="sr-body" aria-live="polite"></div></section>';
    document.body.appendChild(d);
    const inp = d.querySelector('input');
    d.querySelector('.sr-scrim').onclick = close; d.querySelector('.sr-x').onclick = close;
    d.querySelector('form').onsubmit = (e) => { e.preventDefault(); const f = d.querySelector('.sr-row'); if (f) f.click(); else flush(); };
    inp.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => paint(), 60); });
    d.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { const rows = [...d.querySelectorAll('.sr-row')]; if (!rows.length) return; e.preventDefault(); let i = rows.indexOf(document.activeElement); i = e.key === 'ArrowDown' ? Math.min(rows.length - 1, i + 1) : i - 1; if (i < 0) inp.focus(); else rows[i].focus(); }
    });
    d.addEventListener('click', (e) => {
      const r = e.target.closest('.sr-row'); if (r) { last.opened = r.dataset.k + ':' + r.dataset.id; if (r.getAttribute('href').startsWith('#help')) { e.preventDefault(); const n = r.dataset.id.slice(1); close(); openHelp(n); return; } flush(); setTimeout(close, 0); return; }
      const c = e.target.closest('[data-q]'); if (c) { inp.value = c.dataset.q; paint(); inp.focus(); }
      const k = e.target.closest('[data-cat]'); if (k) { cat = k.dataset.cat === cat ? '' : k.dataset.cat; paint(); }
      const m = e.target.closest('[data-more]'); if (m) { moreOpen = true; paint(); }
      if (e.target.closest('.sr-ask')) { last.ask = true; flush(); setTimeout(close, 0); }
      if (e.target.closest('[data-clear]')) { try { localStorage.removeItem('srRecent'); } catch (x) { /* ignore */ } paint(); }
    });
    initMic(d);
    return d;
  }
  let moreOpen = false;
  function openHelp(n) { const b = document.querySelector('.helpBtn'); if (b) b.click(); setTimeout(() => { const q = document.querySelector('#helpPanel .hp-faq button[data-n="' + n + '"]'); if (q) q.click(); }, 120); }
  const recent = () => { try { return JSON.parse(localStorage.getItem('srRecent') || '[]'); } catch (e) { return []; } };
  function saveRecent(q) { q = q.trim(); if (q.length < 2) return; try { localStorage.setItem('srRecent', JSON.stringify([q].concat(recent().filter((x) => x !== q)).slice(0, 6))); } catch (e) { /* ignore */ } }
  function flush() {   // खोज का शब्द (केवल शब्द) व्यवस्थापक के लिए दर्ज: जब कुछ खुला, या बंद होते समय
    if (last.sent || last.q.trim().length < 2) return; last.sent = true; saveRecent(last.q);
    try { navigator.sendBeacon('/api/find-log', new Blob([JSON.stringify({ q: last.q, n: last.n, opened: last.opened, ask: last.ask, lang: L() })], { type: 'application/json' })); } catch (e) { /* ignore */ }
  }
  async function paint() {
    const body = panel.querySelector('.sr-body'), q = panel.querySelector('input').value; await loadIx();
    if (q.trim().length >= 2) { const y = (q.match(/\b(20[2-9]\d)\b/) || [])[1]; if (y && !fest[y]) { fest[y] = {}; try { fest[y] = await (await fetch('/api/find-fest?year=' + y)).json(); } catch (e) { /* ignore */ } } }
    if (panel.querySelector('input').value !== q) return;
    const cats = '<div class="sr-chips">' + CATS.map((c) => '<button type="button" class="sr-chip' + (cat === c[0] ? ' on' : '') + '" data-cat="' + c[0] + '">' + c[1] + ' ' + esc(t(c[2])) + '</button>').join('') + '</div>';
    if (!q.trim()) {
      last = { q: '', n: 0, opened: null, ask: false, sent: true };
      const rc = recent(); body.innerHTML = (rc.length ? '<h3>' + esc(t('s.recent')) + ' <button type="button" class="sr-link" data-clear>' + esc(t('s.clear')) + '</button></h3><div class="sr-chips">' + rc.map((x) => '<button type="button" class="sr-chip" data-q="' + esc(x) + '">⏱ ' + esc(x) + '</button>').join('') + '</div>' : '')
        + '<h3>' + esc(t('s.popular')) + '</h3><div class="sr-chips">' + POPULAR.map((x) => '<button type="button" class="sr-chip" data-q="' + esc(x) + '">' + esc(x) + '</button>').join('') + '</div><h3>' + esc(t('s.bycat')) + '</h3>' + cats + '<p class="sr-hint">' + esc(t('s.hint')) + '</p>'; return;
    }
    const r = search(q), toks = r.toks || []; last = { q, n: r.total, opened: null, ask: false, sent: false };
    const secName = { pooja: 's.c.pooja', mantra: 's.c.mantra', aarti: 's.c.aarti', panchang: 's.c.panchang', darshan: 's.c.darshan', help: 's.c.help' };
    const questionLike = toks.length >= 4 || /[?？]\s*$/.test(q), askCard = '<div class="sr-ask-card"><b>' + esc(t('s.asktitle')) + '</b><p>' + esc(t('s.askbody')) + '</p><a class="sr-ask" href="/index.html#ask=' + encodeURIComponent(q.trim()) + '">💬 ' + esc(t('s.askbtn')) + '</a></div>';
    let html = '<div class="sr-count" role="status">' + esc(t('s.count', { n: r.total })) + '</div>' + cats;
    if (r.dym) html += '<p class="sr-dym">' + esc(t('s.dym')) + ' <b>' + esc(r.dym) + '</b>?</p>';
    const LIM = 3; let shown = 0;
    r.groups.forEach((g) => { const rows = moreOpen ? g.rows : g.rows.slice(0, LIM); shown += rows.length; html += '<h3>' + esc(t(secName[g.k])) + '</h3><div role="listbox" class="sr-list">' + rows.map((x) => rowHtml(x, toks, r.year)).join('') + '</div>'; });
    if (r.total > shown) html += '<button type="button" class="sr-link sr-more" data-more>' + esc(t('s.more', { n: r.total })) + ' ›</button>';
    if (!r.total) { html += (r.maybe.length ? '<h3>' + esc(t('s.maybe')) + '</h3><div class="sr-list">' + r.maybe.map((it) => rowHtml({ it }, [], null)).join('') + '</div>' : '<p class="sr-none">' + esc(t('s.none')) + '</p>') + askCard + '<p class="sr-hint"><a href="/account/support">' + esc(t('s.contact')) + '</a></p>'; }
    else if (questionLike) html += askCard;
    if (r.year) html += '<p class="sr-hint">' + esc(t('s.datenote')) + ' <a href="/methodology">' + esc(t('s.method')) + ' ›</a></p>';
    body.innerHTML = html;
  }
  function initMic(d) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition, b = d.querySelector('.sr-mic'); if (!SR) return; b.hidden = false;
    b.onclick = () => {
      if (rec) { try { rec.stop(); } catch (e) { /* ignore */ } return; }
      rec = new SR(); rec.lang = LOC[L()] || 'hi-IN'; rec.interimResults = true; rec.maxAlternatives = 1; b.classList.add('on');
      rec.onresult = (ev) => { d.querySelector('input').value = Array.from(ev.results).map((r) => r[0].transcript).join(' '); paint(); };
      rec.onend = () => { rec = null; b.classList.remove('on'); }; rec.onerror = () => { rec = null; b.classList.remove('on'); };
      try { rec.start(); } catch (e) { rec = null; b.classList.remove('on'); }
    };
  }
  function label() { if (!panel) return; panel.querySelector('input').placeholder = t('s.ph'); panel.querySelector('input').setAttribute('aria-label', t('s.ph')); panel.querySelector('.sr-x').textContent = t('s.cancel'); panel.querySelector('.sr-mic').setAttribute('aria-label', t('s.voice')); panel.querySelector('[role=dialog]').setAttribute('aria-label', t('s.title')); document.querySelectorAll('.srBtn').forEach((b) => b.setAttribute('aria-label', t('s.title'))); }
  function open() { opener = document.activeElement; panel = panel || build(); label(); cat = ''; moreOpen = false; panel.hidden = false; document.body.classList.add('sr-open'); panel.querySelector('input').value = ''; paint(); loadIx(); setTimeout(() => panel.querySelector('input').focus(), 40); }
  function close() { if (!panel || panel.hidden) return; flush(); if (rec) { try { rec.stop(); } catch (e) { /* ignore */ } } panel.hidden = true; document.body.classList.remove('sr-open'); if (opener && opener.focus) opener.focus(); }
  function mount() {
    document.querySelectorAll('.sh-top .sh-in').forEach((bar) => {
      if (bar.querySelector('.srBtn')) return;
      let act = bar.querySelector('.sh-act'); if (!act) { act = document.createElement('div'); act.className = 'sh-act'; bar.appendChild(act); }
      const b = document.createElement('button'); b.type = 'button'; b.className = 'sh-btn srBtn'; b.innerHTML = ICON; b.onclick = open; act.insertBefore(b, act.firstChild);
    });
    label();
  }
  document.addEventListener('keydown', (e) => { if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '') && !(panel && !panel.hidden)) { e.preventDefault(); open(); } });
  document.addEventListener('langchange', () => { label(); if (panel && !panel.hidden) paint(); });
  window.AcharyaSearch = { open, close, search: (q) => loadIx().then(() => search(q)), skel, _ix: () => IX };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
