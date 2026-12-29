// सूचनाएँ और रिमाइंडर: सब कुछ इसी डिवाइस में (localStorage); सर्वर पर कोई नाम/तारीख़ नहीं जाती।
// हर पेज पर: शीर्ष में 🔔 (अपठित गिनती), ☰ मेनू में तीन कड़ियाँ। वेब पर सूचना तब आती है जब ऐप खुला हो;
// छूटी हुई सूचनाएँ लौटने पर इनबॉक्स में अपने मूल समय के साथ जुड़ जाती हैं (फ़ोन ऐप में यही काम पीछे चलेगा)।
// व्रत की तारीख़ें सूर्योदय की तिथि से निकलती हैं (/api/panchang-month); प्रदोष/संकष्टी का सटीक दिन पंचांग से मिलाकर देखें।
(function (root) {
  const t = (k, v, s) => (root.I18N ? root.I18N.t(k, v, s) : k);
  const K = { prefs: 'acharya.notif.prefs', rem: 'acharya.reminders', inbox: 'acharya.notif.inbox', done: 'acharya.notif.done', pc: 'acharya.notif.cache' };
  const safe = (f, d) => { try { return f(); } catch (e) { return d; } };
  const read = (k, d) => safe(() => JSON.parse(localStorage.getItem(k) || 'null') || d, d);
  const write = (k, v) => safe(() => { localStorage.setItem(k, JSON.stringify(v)); return true; }, false);
  const DAY = 86400000, pad = (n) => String(n).padStart(2, '0');
  const ymd = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parse = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
  const at = (day, hhmm) => { const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm || ''); return new Date(day.getFullYear(), day.getMonth(), day.getDate(), m ? +m[1] : 7, m ? +m[2] : 0).getTime(); };
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const lang = () => (root.I18N && root.I18N.lang()) || 'hi';
  const L = (o) => (o && typeof o === 'object' ? o[lang()] || o.en || o.hi || '' : o || '');
  const hm = (ms) => new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const place = () => safe(() => (JSON.parse(localStorage.getItem('acharya.profile') || '{}').place || '').slice(0, 80), '');

  // ---- सेटिंग ----
  const DEF = () => ({
    pan: { on: false, time: '06:30' }, rahu: { on: false }, vrat: { on: false }, fest: { on: false },
    pooja: { on: false, time: '07:00' }, aarti: { on: false, am: '06:45', pm: '19:00' }, jaap: { on: false, time: '05:30' },
    dar: { on: false, temples: [], pre: [] }, quiet: { on: true, from: '22:00', to: '05:00' },
  });
  const getPrefs = () => { const d = DEF(), s = read(K.prefs, {}); Object.keys(d).forEach((k) => { d[k] = Object.assign(d[k], s[k] || {}); }); return d; };
  const setPrefs = (p) => { write(K.prefs, p); document.dispatchEvent(new CustomEvent('notifychange')); };
  function setCat(cat, patch) { const p = getPrefs(); const was = p[cat].on; Object.assign(p[cat], patch); if (patch.on && !was) p[cat].since = Date.now(); setPrefs(p); }
  const inQuiet = (ms) => { const q = getPrefs().quiet; if (!q.on) return false; const d = new Date(ms), n = d.getHours() * 60 + d.getMinutes(), c = (s) => { const m = /^(\d+):(\d+)/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : 0; }, a = c(q.from), b = c(q.to); return a <= b ? n >= a && n < b : n >= a || n < b; };

  // ---- रिमाइंडर ----
  const getRem = () => read(K.rem, []);
  const setRem = (r) => { write(K.rem, r); document.dispatchEvent(new CustomEvent('notifychange')); };
  const newId = () => 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  // ---- इनबॉक्स ----
  const getInbox = () => read(K.inbox, []);
  const setInbox = (a) => { write(K.inbox, a); document.dispatchEvent(new CustomEvent('notifychange')); };
  const unread = () => getInbox().filter((x) => !x.read).length;
  function addInbox(it) {
    const a = getInbox(); if (a.some((x) => x.id === it.id)) return false;
    a.unshift({ id: it.id, ts: it.ts, cat: it.cat, title: it.title, body: it.body || '', href: it.href || '', read: false });
    a.sort((x, y) => y.ts - x.ts); const cut = Date.now() - 30 * DAY; setInbox(a.filter((x) => x.ts > cut).slice(0, 200)); return true;
  }
  const markRead = (id) => { const a = getInbox(); a.forEach((x) => { if (!id || x.id === id) x.read = true; }); setInbox(a); };
  const permission = () => (typeof Notification === 'undefined' ? 'unsupported' : Notification.permission);
  const askPermission = () => (typeof Notification === 'undefined' ? Promise.resolve('unsupported') : Notification.requestPermission().then((r) => { document.dispatchEvent(new CustomEvent('notifychange')); return r; }));
  function system(it) {
    if (permission() !== 'granted') return;
    try { const n = new Notification(it.title, { body: it.body || '', tag: it.id, icon: 'icons/logo-96.png', silent: false }); n.onclick = () => { try { root.focus(); } catch (e) { /* ignore */ } if (it.href) root.location.href = it.href; n.close(); }; } catch (e) { /* कुछ फ़ोन ब्राउज़र सीधे Notification नहीं बनाने देते */ }
  }
  // ऐप के भीतर की घटना (जप पूर्ण, दर्शन लाइव): इनबॉक्स + (अनुमति हो तो) सिस्टम सूचना
  function push(it, opt) { it.ts = it.ts || Date.now(); if (addInbox(it) && !(opt && opt.silent) && !inQuiet(it.ts)) system(it); }

  // ---- पंचांग-डेटा (कैश) ----
  const mem = {};
  function cached(key, ttl, fetcher) {
    const c = read(K.pc, {}), e = c[key];
    if (e && Date.now() - e.at < ttl) return Promise.resolve(e.v);
    if (mem[key]) return mem[key];
    return (mem[key] = fetcher().then((v) => {
      const c2 = read(K.pc, {}); c2[key] = { at: Date.now(), v }; const ks = Object.keys(c2); if (ks.length > 60) ks.sort((a, b) => c2[a].at - c2[b].at).slice(0, ks.length - 60).forEach((k) => delete c2[k]);
      write(K.pc, c2); delete mem[key]; return v;
    }).catch((e) => { delete mem[key]; throw e; }));
  }
  const monthData = (y, m) => cached('m|' + y + '-' + pad(m) + '|' + place(), 7 * DAY, () => fetch('/api/panchang-month?month=' + y + '-' + pad(m) + '&place=' + encodeURIComponent(place())).then((r) => { if (!r.ok) throw new Error('month'); return r.json(); }));
  const dayData = (ds) => cached('d|' + ds + '|' + place(), 6 * 3600000, () => fetch('/api/panchang?date=' + ds + '&place=' + encodeURIComponent(place())).then((r) => { if (!r.ok) throw new Error('day'); return r.json(); }).then((j) => j.panchang));
  async function dayInfo(d) { const md = await monthData(d.getFullYear(), d.getMonth() + 1); return md && md.days && md.days[d.getDate() - 1]; }

  const VRAT = (x) => { const o = []; if (x.idx === 10) o.push('eka'); if (x.idx === 12) o.push('prad'); if (x.idx === 3 && !x.shukla) o.push('sank'); if (x.idx === 14) o.push(x.shukla ? 'purn' : 'amav'); return o; };
  const PAGE = { vrat: 'panchang.html', fest: 'panchang.html', pan: 'panchang.html', rahu: 'panchang.html', pooja: 'index.html', aarti: 'aarti.html', jaap: 'index.html#library', rem: 'my-calendar.html' };

  // ---- मेरे रिमाइंडर की तारीख़ें [from, to] में ----
  async function dates(rem, from, to) {
    const out = [], f = new Date(from.getFullYear(), from.getMonth(), from.getDate()), e = new Date(to.getFullYear(), to.getMonth(), to.getDate());
    if (rem.by === 'date') {
      const b = parse(rem.date); if (!b) return out;
      for (let d = new Date(f); d <= e; d = addDays(d, 1)) {
        const same = rem.repeat === 'once' ? ymd(d) === rem.date : rem.repeat === 'year' ? d.getMonth() === b.getMonth() && d.getDate() === b.getDate() : rem.repeat === 'month' ? d.getDate() === b.getDate() : d.getDay() === b.getDay();
        if (same) out.push(ymd(d));
      }
      return out;
    }
    const seen = new Set();
    for (let y = f.getFullYear(), m = f.getMonth() + 1; y < e.getFullYear() || (y === e.getFullYear() && m <= e.getMonth() + 1); m === 12 ? (y++, m = 1) : m++) {
      let md; try { md = await monthData(y, m); } catch (er) { continue; }
      (md.days || []).forEach((x) => {
        const d = new Date(y, m - 1, x.d); if (d < f || d > e) return;
        if (x.idx !== rem.idx || !!x.shukla !== !!rem.shukla) return;
        if (rem.repeat === 'year' && (rem.month && (x.month || {}).en !== rem.month || x.adhik)) return;
        const k = ymd(d); if (!seen.has(k)) { seen.add(k); out.push(k); }
      });
    }
    return out;
  }

  // ---- अगले दिनों की सूचनाओं की सूची ----
  // आरती से 10 मिनट पहले: मंदिर की समय-सारणी (/api/darshan) और darshan-times.js से (समय IST में)
  let TLIST = null, DTP = null;
  const loadDT = () => (root.DarshanTimes ? Promise.resolve(root.DarshanTimes) : DTP || (DTP = new Promise((res) => { const e = document.createElement('script'); e.src = 'darshan-times.js'; e.onload = () => res(root.DarshanTimes); e.onerror = () => res(null); document.head.appendChild(e); })));
  async function preItems(P, from, to, items) {
    if (!P.dar.pre || !P.dar.pre.length) return;
    const DT = await loadDT(); if (!DT) return;
    if (!TLIST) TLIST = (await (await fetch('/api/darshan')).json()).temples || [];
    for (let d = new Date(from.getFullYear(), from.getMonth(), from.getDate()); d <= to; d = addDays(d, 1)) {
      const dow = d.getDay(), day = ymd(d);
      P.dar.pre.forEach((id) => {
        const tp = TLIST.find((x) => x.id === id); if (!tp) return;
        DT.aartis(tp, dow, day).forEach((a) => {
          const ts = DT.ts(day, a.start - 10), nm = L({ hi: tp.hi, en: tp.en }) + ' · ' + L(a.label);
          if (P.dar.preSince && ts < P.dar.preSince) return;
          items.push({ id: 'dpre:' + id + ':' + day + ':' + a.start, ts, cat: 'dar', title: nm, body: t('dd.pre.b'), href: 'darshan.html#' + id });
        });
      });
    }
  }
  async function build(from, to) {
    const P = getPrefs(), R = getRem(), items = [];
    const add = (cat, key, ts, title, body, href, since) => { if (since && ts < since) return; items.push({ id: cat + ':' + key + ':' + ymd(new Date(ts)), ts, cat, title, body, href }); };
    const today = addDays(new Date(), 0);
    for (let d = new Date(from.getFullYear(), from.getMonth(), from.getDate()); d <= to; d = addDays(d, 1)) {
      const nxt = addDays(d, 1);
      if (P.vrat.on || P.fest.on) {
        const x = await dayInfo(d).catch(() => null), x1 = await dayInfo(nxt).catch(() => null), x7 = await dayInfo(addDays(d, 7)).catch(() => null);
        const vr = (info, when) => VRAT(info || { idx: -1 }).forEach((v) => {
          if (!P.vrat.on) return;
          const nm = t('nv.' + v); if (when === 0) add('vrat', v, at(d, '06:00'), t('nm.t0', { name: nm }), t('nm.vrat.b'), PAGE.vrat, P.vrat.since); else add('vrat', v + '+1', at(d, '18:00'), t('nm.t1', { name: nm }), t('nm.vrat.b'), PAGE.vrat, P.vrat.since);
        });
        if (x) vr(x, 0); if (x1) vr(x1, 1);
        if (P.fest.on) {
          (x && x.fest || []).forEach((f) => add('fest', (f.en || '') + '0', at(d, '06:00'), t('nm.t0', { name: L(f) }), t('nm.vrat.b'), PAGE.fest, P.fest.since));
          (x1 && x1.fest || []).forEach((f) => add('fest', (f.en || '') + '1', at(d, '18:00'), t('nm.t1', { name: L(f) }), t('nm.vrat.b'), PAGE.fest, P.fest.since));
          (x7 && x7.fest || []).forEach((f) => add('fest', (f.en || '') + '7', at(d, '09:00'), t('nm.t7', { name: L(f) }), t('nm.vrat.b'), PAGE.fest, P.fest.since));
        }
      }
      if (P.pooja.on) add('pooja', 'd', at(d, P.pooja.time), t('nm.pooja.t'), t('nm.pooja.b'), PAGE.pooja, P.pooja.since);
      if (P.aarti.on) { add('aarti', 'am', at(d, P.aarti.am), t('nm.aarti.am'), t('nm.aarti.b'), PAGE.aarti, P.aarti.since); add('aarti', 'pm', at(d, P.aarti.pm), t('nm.aarti.pm'), t('nm.aarti.b'), PAGE.aarti, P.aarti.since); }
      if (P.jaap.on) add('jaap', 'd', at(d, P.jaap.time), t('nm.jaap.t'), t('nm.jaap.b'), PAGE.jaap, P.jaap.since);
      if ((P.pan.on || P.rahu.on) && d >= today && d <= addDays(today, 2)) {
        const p = await dayData(ymd(d)).catch(() => null);
        if (p) {
          const rahu = p.rahu ? hm(p.rahu.from) + '–' + hm(p.rahu.to) : '';
          if (P.pan.on) add('pan', 'd', at(d, P.pan.time), t('nm.pan.t', { tithi: L(p.tithi.name) }), t('nm.pan.b', { paksha: L(p.tithi.paksha), nak: L(p.nakshatra && p.nakshatra.name), rahu }), PAGE.pan, P.pan.since);
          if (P.rahu.on && p.rahu) add('rahu', 'd', p.rahu.from - 15 * 60000, t('nm.rahu.t'), t('nm.rahu.b', { rahu }), PAGE.rahu, P.rahu.since);
        }
      }
    }
    for (const r of R) {
      if (r.off) continue;
      const ds = await dates(r, addDays(from, 0), addDays(to, 1)).catch(() => []);
      ds.forEach((s) => {
        const d = parse(s), time = r.time || '07:00';
        if (d >= from && d <= to) add('rem', r.id + 'a', at(d, time), r.name, t('nm.rem.0', { time: hm(at(d, time)) }), PAGE.rem + '#' + s, r.created);
        if (r.lead === 1) { const p = addDays(d, -1); if (p >= from && p <= to) add('rem', r.id + 'b', at(p, time), r.name, t('nm.rem.1', { time: hm(at(d, time)) }), PAGE.rem + '#' + s, r.created); }
      });
    }
    await preItems(P, from, to, items).catch(() => {});
    return items.sort((a, b) => a.ts - b.ts);
  }

  let ticking = false;
  async function tick() {
    if (ticking) return; ticking = true;
    try {
      const now = Date.now(), done = read(K.done, {}), today = addDays(new Date(), 0);
      const list = await build(addDays(today, -2), addDays(today, 1));
      let any = false;
      list.forEach((it) => {
        if (it.ts > now || done[it.id]) return; done[it.id] = now; any = true;
        if (addInbox(it) && now - it.ts < 15 * 60000 && !inQuiet(it.ts)) system(it);
      });
      if (any) { const cut = now - 40 * DAY; Object.keys(done).forEach((k) => { if (done[k] < cut) delete done[k]; }); write(K.done, done); }
    } catch (e) { /* सूचना कभी ऐप नहीं रोकती */ } finally { ticking = false; }
  }

  // ---- चुने हुए मंदिरों की आरती लाइव है? ऐप खुला हो तब हर 5 मिनट (सर्वर का कैश भी 5 मिनट; YouTube कोटा बचता है) ----
  let TL = null, lastPoll = 0;
  async function pollDarshan() {
    const P = getPrefs(); if (!P.dar.on || !P.dar.temples.length || Date.now() - lastPoll < 290000) return; lastPoll = Date.now();
    try {
      if (!TL) TL = (await (await fetch('/api/darshan')).json()).temples || [];
      for (const id of P.dar.temples.slice(0, 6)) {
        const tp = TL.find((x) => x.id === id); if (!tp) continue;
        const s = await (await fetch('/api/darshan-live?id=' + encodeURIComponent(id))).json();
        if (s && s.live === true && s.videoId) push({ id: 'dar:' + id + ':' + s.videoId, cat: 'dar', title: t('nm.dar.t', { temple: L({ hi: tp.hi, en: tp.en }) }), body: t('nm.dar.b'), href: 'darshan.html#' + id });
      }
    } catch (e) { /* ignore */ }
  }
  const upcoming = (days) => { const now = Date.now(), today = addDays(new Date(), 0); return build(today, addDays(today, days || 7)).then((l) => l.filter((x) => x.ts > now)); };

  // ---- .ics ----
  async function exportIcs(rems, years) {
    const out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//AcharyaJi//Reminders//EN', 'CALSCALE:GREGORIAN'], from = addDays(new Date(), 0), to = new Date(from.getFullYear() + (years || 2), from.getMonth(), from.getDate());
    const esc = (s) => String(s).replace(/[\\;,]/g, (c) => '\\' + c).replace(/\n/g, '\\n'), stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    for (const r of rems) {
      for (const s of await dates(r, from, to)) {
        const d = parse(s), time = r.time || '07:00', st = new Date(at(d, time)), en = new Date(st.getTime() + 30 * 60000), f = (x) => x.getFullYear() + pad(x.getMonth() + 1) + pad(x.getDate()) + 'T' + pad(x.getHours()) + pad(x.getMinutes()) + '00';
        out.push('BEGIN:VEVENT', 'UID:' + r.id + '-' + s + '@acharyaji', 'DTSTAMP:' + stamp, 'DTSTART:' + f(st), 'DTEND:' + f(en), 'SUMMARY:' + esc(r.name), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(r.name), 'TRIGGER:-PT0M', 'END:VALARM');
        if (r.lead === 1) out.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(r.name), 'TRIGGER:-P1D', 'END:VALARM');
        out.push('END:VEVENT');
      }
    }
    out.push('END:VCALENDAR'); return out.join('\r\n');
  }

  // ---- शीर्ष की 🔔 और ☰ की कड़ियाँ ----
  const BELL = '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 17V11a6 6 0 0 1 12 0v6l1.500 2H4.500zM10 21a2 2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function paintBell() {
    const n = unread(); document.querySelectorAll('.ntBell').forEach((b) => {
      let c = b.querySelector('.nt-dot'); if (!c) { c = document.createElement('span'); c.className = 'nt-dot'; c.setAttribute('aria-hidden', 'true'); b.appendChild(c); }
      c.textContent = n > 9 ? '9+' : String(n); c.hidden = !n; b.setAttribute('aria-label', t('nt.bell') + (n ? ' · ' + t('nt.unread', { n }) : ''));
    });
  }
  function mount() {
    document.querySelectorAll('.sh-top .sh-in').forEach((bar) => {
      if (bar.querySelector('.ntBell') || (document.body && document.body.dataset.noBell)) return;
      let act = bar.querySelector('.sh-act'); if (!act) { act = document.createElement('div'); act.className = 'sh-act'; bar.appendChild(act); }
      const a = document.createElement('a'); a.className = 'sh-btn ntBell'; a.href = 'notifications.html'; a.innerHTML = BELL;
      if (/notifications\.html$/.test(root.location.pathname)) a.setAttribute('aria-current', 'page');
      const help = act.querySelector('.helpBtn'); if (help) act.insertBefore(a, help); else act.appendChild(a);
    });
    const nav = document.querySelector('#drawer nav');
    if (nav && !nav.querySelector('[data-nt-menu]')) {
      const prof = nav.querySelector('a[href="profile.html"]'), mk = (href, key) => { const a = document.createElement('a'); a.href = href; a.dataset.ntMenu = '1'; a.dataset.i18n = key; a.textContent = t(key, null, 'menu'); return a; };
      const els = [mk('notifications.html', 'nt.menu'), mk('notify-settings.html', 'nt.settings'), mk('my-calendar.html', 'nt.calendar')];
      let ref = prof; els.forEach((a) => { nav.insertBefore(a, ref ? ref.nextSibling : nav.firstChild); ref = a; });
    }
    paintBell();
  }
  document.addEventListener('notifychange', paintBell); document.addEventListener('langchange', paintBell);
  root.addEventListener('storage', (e) => { if (e.key === K.inbox) paintBell(); });
  const start = () => { mount(); setTimeout(mount, 400); setTimeout(() => { tick(); pollDarshan(); }, 1500); setInterval(() => { if (!document.hidden) { tick(); pollDarshan(); } }, 60000); document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  root.AcharyaNotify = { getPrefs, setPrefs, setCat, getRem, setRem, newId, getInbox, markRead, unread, push, permission, askPermission, system, tick, upcoming, dates, dayInfo, monthData, exportIcs, VRAT, ymd, parse, at, addDays, hm, L, inQuiet, DEF };
})(typeof self !== 'undefined' ? self : this);
