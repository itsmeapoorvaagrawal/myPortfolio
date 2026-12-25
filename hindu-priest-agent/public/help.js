// "Need Help?" सहायक: हर पेज के शीर्ष के दाहिने कोने में बटन; खुलने पर नीचे से (फ़ोन) या दाहिनी ओर (डेस्कटॉप) एक छोटा चैट।
// तय प्रश्नों के उत्तर बिना मॉडल के; खुला प्रश्न /api/help को जाता है (केवल ऐप के उपयोग के बारे में)।
(function () {
  const t = (k, v) => (window.I18N ? I18N.t(k, v) : k), esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const FAQ = [1, 2, 3, 4, 5, 6, 7];
  let panel = null, busy = false, last = 0;
  const ICON = '<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-6l-4.500 3.500V17H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9.700 9.600a2.300 2.300 0 1 1 3.300 2.050c-.7.400-1 .800-1 1.500M12 14.900v.1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  function build() {
    const d = document.createElement('div'); d.id = 'helpPanel'; d.hidden = true;
    d.innerHTML = '<div class="hp-scrim"></div><section class="hp-box" role="dialog" aria-modal="true" aria-labelledby="hpTitle"><header><h2 id="hpTitle"></h2><button type="button" class="sh-btn plain hp-x" aria-label="Close"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" fill="none"/></svg></button></header><div class="hp-log" aria-live="polite"></div><div class="hp-faq"></div><form class="hp-form" autocomplete="off"><input type="text" maxlength="300"><button class="hp-send" type="submit"></button></form><p class="hp-foot"><a href="/account/support"></a></p></section>';
    document.body.appendChild(d);
    d.querySelector('.hp-scrim').onclick = close; d.querySelector('.hp-x').onclick = close;
    d.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    d.querySelector('form').onsubmit = (e) => { e.preventDefault(); const i = d.querySelector('input'), q = i.value.trim(); if (q) { i.value = ''; ask(q); } };
    return d;
  }
  function paint() {
    panel.querySelector('#hpTitle').textContent = t('h.title');
    panel.querySelector('.hp-x').setAttribute('aria-label', t('h.close'));
    panel.querySelector('input').placeholder = t('h.ph'); panel.querySelector('input').setAttribute('aria-label', t('h.ph'));
    panel.querySelector('.hp-send').textContent = t('h.send');
    panel.querySelector('.hp-foot a').textContent = t('h.more');
    panel.querySelector('.hp-faq').innerHTML = FAQ.map((n) => '<button type="button" data-n="' + n + '">' + esc(t('h.q' + n)) + '</button>').join('');
    panel.querySelectorAll('.hp-faq button').forEach((b) => { b.onclick = () => { add('me', t('h.q' + b.dataset.n)); add('bot', t('h.a' + b.dataset.n)); }; });
    const log = panel.querySelector('.hp-log'); if (!log.children.length) add('bot', t('h.hello'));
    labels();
  }
  function labels() { document.querySelectorAll('.helpBtn').forEach((b) => { b.setAttribute('aria-label', t('h.title')); b.querySelector('.lbl').textContent = t('h.title'); }); }
  function add(who, text) {
    const log = panel.querySelector('.hp-log'), m = document.createElement('div'); m.className = 'hp-m ' + who; m.textContent = text; log.appendChild(m); log.scrollTop = log.scrollHeight; return m;
  }
  async function ask(q) {
    if (busy) return; if (Date.now() - last < 1500) return; last = Date.now(); busy = true;
    add('me', q); const w = add('bot', t('h.thinking')); w.classList.add('wait');
    try {
      const r = await fetch('/api/help', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q, lang: window.I18N ? I18N.lang() : 'hi', page: location.pathname }) });
      if (!r.ok) throw new Error(r.status); const j = await r.json(); w.classList.remove('wait'); w.textContent = j.answer || t('h.fail');
    } catch (e) { w.classList.remove('wait'); w.textContent = t('h.fail'); }
    busy = false; panel.querySelector('.hp-log').scrollTop = 1e6;
  }
  let opener = null;
  function open() { opener = document.activeElement; panel = panel || build(); paint(); panel.hidden = false; document.body.classList.add('hp-open'); setTimeout(() => panel.querySelector('input').focus(), 50); }
  function close() { if (!panel) return; panel.hidden = true; document.body.classList.remove('hp-open'); if (opener && opener.focus) opener.focus(); }
  function mount() {   // हर शीर्ष-पट्टी में (index.html में दो हैं: बातचीत और मंत्र-संग्रह)
    document.querySelectorAll('.sh-top .sh-in').forEach((bar) => {
      if (bar.querySelector('.helpBtn')) return;
      let act = bar.querySelector('.sh-act'); if (!act) { act = document.createElement('div'); act.className = 'sh-act'; bar.appendChild(act); }
      const b = document.createElement('button'); b.type = 'button'; b.className = 'sh-btn help helpBtn'; b.innerHTML = ICON + '<span class="lbl"></span>'; b.onclick = open; act.appendChild(b);
    });
    labels();
  }
  document.addEventListener('langchange', () => { labels(); if (panel) { panel.querySelector('.hp-log').textContent = ''; paint(); } });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
