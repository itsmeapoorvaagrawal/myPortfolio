// मंदिर की आधिकारिक समय-सारणी (data/darshan.json के schedule) से "अगली आरती" निकालना।
// केवल मंदिर के अपने पेज के समय; YouTube के इतिहास से कुछ नहीं। समय भारतीय समय (IST, UTC+5:30) में माने जाते हैं।
// ऋतु के समूह (Winter/Summer) छोड़ दिए जाते हैं, क्योंकि कौन-सा चल रहा है यह मंदिर से पूछे बिना पता नहीं; "Sunset" जैसे समय भी छोड़े जाते हैं।
(function (root) {
  const IST = 330, RE = /(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/gi;
  const toMin = (h, m, ap) => ((+h % 12) + (/pm/i.test(ap) ? 12 : 0)) * 60 + (+m || 0);
  // "7:30 PM - 8:00 PM" → [1170, 1200]; "7:00 AM" → [420, null]; "Sunset" → null
  function parse(s) {
    const a = []; String(s || '').replace(RE, (_, h, m, ap) => { a.push(toMin(h, m, ap)); return ''; });
    return a.length ? [a[0], a.length > 1 ? a[1] : null] : null;
  }
  const isAarti = (r) => /aarti|arti\b/i.test((r.label && (r.label.en || '')) || '');
  // season: {from:'MM-DD', to:'MM-DD'} हो तो उसी अवधि में गिना जाता है (साल पार करने वाली अवधि भी, जैसे 11-11 से 03-24); बिना season वाले ऋतु-समूह (Winter/Summer) छोड़े जाते हैं
  const inSeason = (se, ymd) => { const md = String(ymd || '').slice(5); return se.from <= se.to ? md >= se.from && md <= se.to : md >= se.from || md <= se.to; };
  const usable = (g, dow, ymd) => (g.season ? inSeason(g.season, ymd) : !/winter|summer/i.test((g.title && g.title.en) || '')) && (!g.days || g.days.includes(dow));
  // उस दिन की सभी आरतियाँ, समय के क्रम में
  function aartis(t, dow, ymd) {
    const out = [];
    ((t && t.schedule && t.schedule.groups) || []).forEach((g) => {
      if (!usable(g, dow, ymd || nowIST().ymd)) return;
      (g.rows || []).forEach((r) => { if (!isAarti(r)) return; const p = parse(r.time); if (p) out.push({ label: r.label, time: r.time, start: p[0], end: p[1] }); });
    });
    return out.sort((x, y) => x.start - y.start);
  }
  function nowIST(now) {
    const d = new Date((now == null ? Date.now() : now) + IST * 60000), p = (n) => String(n).padStart(2, '0');
    return { dow: d.getUTCDay(), min: d.getUTCHours() * 60 + d.getUTCMinutes(), ymd: d.getUTCFullYear() + '-' + p(d.getUTCMonth() + 1) + '-' + p(d.getUTCDate()) };
  }
  // अभी चल रही आरती (state 'now') या आज की अगली (state 'next', in = मिनट); आज और नहीं तो null
  function next(t, now) {
    const n = nowIST(now), list = aartis(t, n.dow, n.ymd);
    for (const a of list) {
      const end = a.end != null ? a.end : a.start + 15;
      if (n.min >= a.start && n.min < end) return { item: a, state: 'now', in: 0 };
      if (a.start > n.min) return { item: a, state: 'next', in: a.start - n.min };
    }
    return null;
  }
  const fmt = (m) => { const h = Math.floor(m / 60) % 24, mm = m % 60; return ((h % 12) || 12) + ':' + String(mm).padStart(2, '0') + ' ' + (h < 12 ? 'AM' : 'PM'); };
  // IST की तारीख़ (YYYY-MM-DD) और दिन-के-मिनट से असली समय (ms)
  const ts = (ymd, min) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) + (min - IST) * 60000 : NaN; };
  const api = { parse, aartis, next, nowIST, fmt, ts, isAarti, IST };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DarshanTimes = api;
})(typeof self !== 'undefined' ? self : this);
