// आज का विचार (होम): सरल / गहरा दो रूप, ♥ पसंद, दूसरा विचार, और स्टेटस/स्टोरी के लिए 1080×1920 कार्ड (canvas, फ़ोन पर ही बनता है)।
// सर्वर को केवल गुमनाम संकेत जाते हैं (विचार-id + प्रकार); पसंद और रुचि इसी डिवाइस में रहती है।
(function () {
  const t = (k, v) => I18N.t(k, v), $ = (id) => document.getElementById(id), safe = (f, d) => { try { return f(); } catch (e) { return d; } };
  const esc = (x) => String(x == null ? '' : x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const KL = 'acharya.thought.likes', KT = 'acharya.thought.tone', KS = 'acharya.thought.seen', KO = 'acharya.thought.opts';
  const rd = (k, d) => safe(() => JSON.parse(localStorage.getItem(k) || 'null') || d, d), wr = (k, v) => safe(() => localStorage.setItem(k, JSON.stringify(v)));
  const ymd = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const place = () => safe(() => (JSON.parse(localStorage.getItem('acharya.profile') || '{}').place || '').slice(0, 80), '');
  // पहली बार: 45+ उम्र (प्रोफ़ाइल में जन्म-तिथि हो तो) को "गहरा", बाकी को "सरल"; बाद में अपनी पसंद
  function defaultTone() {
    const v = rd(KT, null); if (v === 'simple' || v === 'deep') return v;
    const dob = safe(() => JSON.parse(localStorage.getItem('acharya.profile') || '{}').dob || '', ''), y = parseInt(String(dob).slice(0, 4), 10);
    return y && new Date().getFullYear() - y >= 45 ? 'deep' : 'simple';
  }
  let DATA = null, idx = 0, tone = defaultTone(), today = ymd(new Date());
  const dayLine = () => (DATA && DATA.weekday ? t('th.shubh', { day: DATA.weekday }) : '');
  const list = () => (DATA ? [DATA.main].concat(DATA.alts || []).filter(Boolean) : []);
  const cur = () => list()[idx % Math.max(1, list().length)];
  const send = (id, type) => safe(() => fetch('/api/thought-signal', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, type }), keepalive: true }).catch(() => {}));
  function seen(id) { const s = rd(KS, {}), k = today + ':' + id; if (s[k]) return; s[k] = 1; const keys = Object.keys(s); if (keys.length > 60) keys.slice(0, keys.length - 60).forEach((x) => delete s[x]); wr(KS, s); send(id, 'view'); }
  const liked = (id) => !!rd(KL, {})[id];

  // ---------- कार्ड ----------
  function paint() {
    const box = $('thought'); if (!box) return; const th = cur();
    if (!th) { box.hidden = true; return; } box.hidden = false; seen(th.id);
    const text = tone === 'deep' ? th.deep : th.simple, l = liked(th.id), line = dayLine();
    box.innerHTML = '<div class="th-top"><span class="th-h">✨ ' + esc(t('th.title')) + '</span>' + (th.deep !== th.simple ? '<span class="th-tone" role="group">' + ['simple', 'deep'].map((k) => '<button type="button" data-tone="' + k + '" aria-pressed="' + (tone === k) + '">' + esc(t('th.' + k)) + '</button>').join('') + '</span>' : '') + '</div>' +
      (line ? '<div class="th-date">' + esc(line) + '</div>' : '') +
      (tone === 'deep' && th.verse ? '<div class="th-verse" lang="sa">' + esc(th.verse) + '</div>' : '') +
      '<p class="th-q">' + esc(text) + '</p>' + (th.src ? '<div class="th-src">— ' + esc(th.src) + '</div>' : '') +
      '<div class="th-act"><button type="button" class="th-main" data-act="share">📤 ' + esc(t('th.share')) + '</button>' +
      '<button type="button" class="th-ic" data-act="like" aria-pressed="' + l + '" aria-label="' + esc(t(l ? 'th.liked' : 'th.like')) + '">' + (l ? '♥' : '♡') + '</button>' +
      '<button type="button" class="th-ic" data-act="next" aria-label="' + esc(t('th.another')) + '">↻</button></div>';
  }
  document.addEventListener('click', (e) => {
    const tn = e.target.closest('[data-tone]'), a = e.target.closest('#thought [data-act]');
    if (tn) { tone = tn.dataset.tone; wr(KT, tone); paint(); }
    if (!a) return; const th = cur(); if (!th) return;
    if (a.dataset.act === 'like') { const L = rd(KL, {}); if (L[th.id]) { delete L[th.id]; send(th.id, 'unlike'); } else { L[th.id] = 1; send(th.id, 'like'); } wr(KL, L); paint(); }
    if (a.dataset.act === 'next') { send(th.id, 'skip'); idx = (idx + 1) % list().length; paint(); }
    if (a.dataset.act === 'share') openShare();
  });

  // ---------- कार्ड की तस्वीर ----------
  const STYLES = [
    { bg: ['#F8A646', '#E2641E', '#A4161A'], fg: '#FFFFFF', soft: 'rgba(255,255,255,.85)', glow: 'rgba(255,224,150,.55)' },
    { bg: ['#1B1038', '#2B1850', '#3A2266'], fg: '#FFE9B8', soft: 'rgba(255,233,184,.8)', glow: 'rgba(160,110,255,.35)' },
    { bg: ['#FFF3DC', '#FFE0B0', '#FFD08A'], fg: '#5A1F12', soft: 'rgba(90,31,18,.75)', glow: 'rgba(255,255,255,.7)' },
    { bg: ['#0F5132', '#17693F', '#1F7A3D'], fg: '#FFFFFF', soft: 'rgba(255,255,255,.85)', glow: 'rgba(200,255,200,.3)' },
    { bg: ['#FFFFFF', '#F7F1E8', '#EFE5D6'], fg: '#3A130C', soft: 'rgba(58,19,12,.7)', glow: 'rgba(255,200,120,.35)' },
  ];
  // फ़ाइल के हर विचार का अपना हल्का रंग (theme color): छठा स्टाइल
  const themed = (c) => ({ bg: [c, c, c], fg: '#4A2A12', soft: 'rgba(74,42,18,.75)', glow: 'rgba(255,255,255,.75)' });
  const styleOf = (th, i) => (i === 5 && th.color ? themed(th.color) : STYLES[i % STYLES.length]);
  const FONT = '"Tiro Devanagari Hindi","Mukta","Noto Sans Devanagari","Noto Sans Tamil","Noto Sans Telugu","Noto Sans Gujarati",serif';
  function wrap(ctx, text, maxW) {
    const words = String(text).split(/\s+/), lines = []; let line = '';
    words.forEach((w) => { const tryL = line ? line + ' ' + w : w; if (ctx.measureText(tryL).width > maxW && line) { lines.push(line); line = w; } else line = tryL; });
    if (line) lines.push(line); return lines;
  }
  function fit(ctx, text, maxW, maxH, from, to, weight) {   // बड़े से छोटे फ़ॉन्ट में तब तक जब तक जगह में न आ जाए
    for (let s = from; s >= to; s -= 2) { ctx.font = weight + ' ' + s + 'px ' + FONT; const L = wrap(ctx, text, maxW); if (L.length * s * 1.5 <= maxH) return { size: s, lines: L }; }
    ctx.font = weight + ' ' + to + 'px ' + FONT; return { size: to, lines: wrap(ctx, text, maxW) };
  }
  function draw(canvas, th, o) {
    const W = 1080, H = 1920, ctx = canvas.getContext('2d'); canvas.width = W; canvas.height = H;
    const dei = deityOf(o.style); if (dei) { drawPhoto(ctx, W, H, dei, th, o); return; }
    const st = styleOf(th, typeof o.style === 'number' ? o.style : 0);
    const g = ctx.createLinearGradient(0, 0, W * 0.4, H); st.bg.forEach((c, i) => g.addColorStop(i / (st.bg.length - 1), c)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const rg = ctx.createRadialGradient(W / 2, 140, 20, W / 2, 140, 760); rg.addColorStop(0, st.glow); rg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = st.soft; ctx.globalAlpha = 0.35; ctx.lineWidth = 3; ctx.strokeRect(54, 54, W - 108, H - 108); ctx.globalAlpha = 1;
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = st.fg; ctx.globalAlpha = 0.14; ctx.font = '700 520px ' + FONT; ctx.fillText('ॐ', W / 2, 760); ctx.globalAlpha = 1;
    const text = o.tone === 'deep' ? th.deep : th.simple; let top = 150;
    if (o.date && o.dateLine) { ctx.fillStyle = st.fg; ctx.font = '700 60px ' + FONT; ctx.fillText(o.dateLine, W / 2, top + 6); }
    // मुख्य पाठ बीच में
    const maxW = 860, deep = o.tone === 'deep', verse = deep && th.verse ? th.verse : '';
    const blocks = []; let total = 0;
    if (verse) { const v = fit(ctx, verse, maxW, 360, 50, 36, '400'); blocks.push({ k: 'v', ...v, h: v.lines.length * v.size * 1.5, color: st.soft }); total += blocks[0].h + 50; }
    const q = deep ? fit(ctx, text, maxW, verse ? 640 : 900, 62, 38, '600') : fit(ctx, text, maxW, 900, 92, 52, '700'); blocks.push({ k: 'q', ...q, h: q.lines.length * q.size * 1.5, color: st.fg }); total += blocks[blocks.length - 1].h;
    let y = Math.max(300, (H - total) / 2 - 20);
    blocks.forEach((b) => { ctx.fillStyle = b.color; ctx.font = (b.k === 'v' ? '400 ' : (deep ? '600 ' : '700 ')) + b.size + 'px ' + FONT; b.lines.forEach((ln) => { y += b.size * 1.5; ctx.fillText(ln, W / 2, y - b.size * 0.3); }); y += b.k === 'v' ? 50 : 0; });
    if (o.src && th.src) { ctx.fillStyle = st.soft; ctx.font = '600 42px ' + FONT; ctx.fillText('— ' + th.src, W / 2, y + 70); }
    if (o.logo) logoBlock(ctx, W, st.soft, H - 262, 86, H - 110, 44);
  }
  // आचार्य जी का लोगो (सफ़ेद गोले में) + नाम
  function logoBlock(ctx, W, soft, cy, r, nameY, size) {
    const cx = W / 2; ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = soft; ctx.globalAlpha = 0.9; ctx.stroke(); ctx.globalAlpha = 1; ctx.clip();
    if (LOGO.complete && LOGO.naturalWidth) ctx.drawImage(LOGO, cx - r + 8, cy - r + 8, (r - 8) * 2, (r - 8) * 2); ctx.restore();
    ctx.fillStyle = soft; ctx.font = '600 ' + size + 'px ' + FONT; ctx.fillText('आचार्य जी', cx, nameY);
  }
  // देवता की तस्वीर वाले स्टाइल: फ़ोटो पूरी पृष्ठभूमि; पाठ नीचे के गहरे परदे पर ताकि देवता का मुख न ढके
  function drawPhoto(ctx, W, H, d, th, o) {
    const iw = d.img.naturalWidth, ih = d.img.naturalHeight, sc = Math.max(W / iw, H / ih), w = iw * sc, h = ih * sc; ctx.drawImage(d.img, (W - w) / 2, (H - h) / 2, w, h);
    let g = ctx.createLinearGradient(0, 0, 0, 340); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 340);
    g = ctx.createLinearGradient(0, H * 0.4, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.45, 'rgba(0,0,0,.62)'); g.addColorStop(1, 'rgba(0,0,0,.9)'); ctx.fillStyle = g; ctx.fillRect(0, H * 0.4, W, H * 0.6);
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    if (o.date && o.dateLine) { ctx.fillStyle = '#fff'; ctx.font = '700 60px ' + FONT; ctx.fillText(o.dateLine, W / 2, 150); }
    const deep = o.tone === 'deep', text = deep ? th.deep : th.simple, q = deep ? fit(ctx, text, 900, 400, 60, 36, '600') : fit(ctx, text, 900, 430, 80, 46, '700');
    const showSrc = o.src && th.src; let y = (showSrc ? 1470 : 1540) - q.lines.length * q.size * 1.5;
    ctx.fillStyle = '#fff'; ctx.font = (deep ? '600 ' : '700 ') + q.size + 'px ' + FONT; q.lines.forEach((ln) => { y += q.size * 1.5; ctx.fillText(ln, W / 2, y - q.size * 0.3); });
    if (showSrc) { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = '600 40px ' + FONT; ctx.fillText('— ' + th.src, W / 2, y + 62); }
    if (o.logo) logoBlock(ctx, W, 'rgba(255,255,255,.9)', H - 205, 62, H - 92, 38);
    if (o.src && d.credit) { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.font = '400 24px ' + FONT; ctx.fillText(t('dd.photo', { c: d.credit }), W / 2, H - 36); }
  }
  // देवता की तस्वीरें: img/deities/manifest.json में दर्ज और सच में मौजूद फ़ाइलें ही दिखती हैं (आज के वार वाले पहले)
  let DEI = null;
  async function deities() {
    if (DEI) return DEI; DEI = [];
    try {
      const m = await (await fetch('img/deities/manifest.json')).json(), wd = new Date().getDay();
      const items = await Promise.all((m.deities || []).map((d) => new Promise((res) => { const im = new Image(); im.onload = () => res(Object.assign({}, d, { img: im })); im.onerror = () => res(null); im.src = 'img/deities/' + d.file; })));
      DEI = items.filter(Boolean).sort((a, b) => (b.days || []).includes(wd) - (a.days || []).includes(wd));
    } catch (e) { /* कोई तस्वीर नहीं: सिर्फ़ रंग वाले स्टाइल */ }
    return DEI;
  }
  const deityOf = (key) => (typeof key === 'string' && key.startsWith('d:') ? (DEI || []).find((d) => 'd:' + d.id === key) : null);
  const LOGO = new Image(); LOGO.src = 'icons/logo.png';
  async function fonts() { try { if (!LOGO.complete) await new Promise((r) => { LOGO.onload = LOGO.onerror = r; }); await Promise.all(['400 40px "Tiro Devanagari Hindi"', '600 40px "Mukta"', '700 40px "Mukta"'].map((f) => document.fonts.load(f, 'अआॐ कख'))); } catch (e) { /* ignore */ } }

  // ---------- शेयर स्क्रीन ----------
  let ov = null; const OPT = Object.assign({ style: 0, date: true, src: true, logo: true }, rd(KO, {}));
  function build() {
    ov = document.createElement('div'); ov.id = 'thShare'; ov.className = 'th-ov'; ov.hidden = true;
    ov.innerHTML = '<div class="th-sheet" role="dialog" aria-modal="true" aria-labelledby="thSh"><div class="th-sh-top"><button type="button" class="th-x" data-x aria-label="' + esc(t('th.close')) + '">✕</button><b id="thSh"></b></div>' +
      '<canvas id="thCv" class="th-cv"></canvas><p class="th-hint"></p><div class="th-lbl" data-l="style"></div><div class="th-sw"></div>' +
      '<div class="th-lbl" data-l="tone"></div><div class="th-row" id="thTone"></div><div class="th-lbl" data-l="show"></div><div class="th-row" id="thShow"></div>' +
      '<p class="th-msg" id="thMsg" role="status"></p><button type="button" class="th-go" data-go="share"></button><button type="button" class="th-sec" data-go="save"></button></div>';
    document.body.appendChild(ov);
    ov.addEventListener('click', (e) => {
      if (e.target === ov || e.target.closest('[data-x]')) close();
      const s = e.target.closest('[data-st]'), tg = e.target.closest('[data-tg]'), tn = e.target.closest('[data-tn]'), go = e.target.closest('[data-go]');
      if (s) { OPT.style = /^\d+$/.test(s.dataset.st) ? +s.dataset.st : s.dataset.st; refresh(); } if (tg) { OPT[tg.dataset.tg] = !OPT[tg.dataset.tg]; refresh(); } if (tn) { tone = tn.dataset.tn; wr(KT, tone); refresh(); paint(); }
      if (go) act(go.dataset.go);
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ov && !ov.hidden) close(); });
  }
  async function refresh() {
    wr(KO, OPT); const th = cur(); if (!th || !ov) return; await fonts(); const dl = await deities(); if (typeof OPT.style === 'string' && !deityOf(OPT.style)) OPT.style = 0;
    ov.querySelector('#thSh').textContent = t('th.make'); ov.querySelector('.th-hint').textContent = t('th.size');
    ov.querySelector('[data-l=style]').textContent = t('th.style'); ov.querySelector('[data-l=tone]').textContent = t('th.simple') + ' / ' + t('th.deep'); ov.querySelector('[data-l=show]').textContent = t('th.show');
    ov.querySelector('.th-sw').innerHTML = STYLES.concat(th.color ? [themed(th.color)] : []).map((s, i) => '<button type="button" data-st="' + i + '" aria-pressed="' + (OPT.style === i) + '" aria-label="' + (i + 1) + '" style="background:linear-gradient(160deg,' + s.bg[0] + ',' + s.bg[s.bg.length - 1] + ')"></button>').join('') +
      dl.map((d) => '<button type="button" data-st="d:' + esc(d.id) + '" aria-pressed="' + (OPT.style === 'd:' + d.id) + '" aria-label="' + esc(d[I18N.lang() === 'en' ? 'en' : 'hi'] || d.id) + '" title="' + esc(d[I18N.lang() === 'en' ? 'en' : 'hi'] || d.id) + '" style="background:url(img/deities/' + encodeURIComponent(d.file) + ') center/cover"></button>').join('');
    const one = th.deep === th.simple; ov.querySelector('[data-l=tone]').hidden = one; ov.querySelector('#thTone').hidden = one;
    ov.querySelector('#thTone').innerHTML = ['simple', 'deep'].map((k) => '<button type="button" class="chip" data-tn="' + k + '" aria-pressed="' + (tone === k) + '">' + esc(t('th.' + k)) + '</button>').join('');
    ov.querySelector('#thShow').innerHTML = [['date', 'th.s.date'], ['src', 'th.s.src'], ['logo', 'th.s.logo']].map(([k, l]) => '<button type="button" class="chip" data-tg="' + k + '" aria-pressed="' + !!OPT[k] + '">' + esc(t(l)) + '</button>').join('');
    ov.querySelector('[data-go=share]').textContent = '📤 ' + t('th.sharebtn'); ov.querySelector('[data-go=save]').textContent = '⬇ ' + t('th.save');
    draw(ov.querySelector('#thCv'), th, { style: OPT.style, tone, date: OPT.date, src: OPT.src, logo: OPT.logo, dateLine: dayLine() });
  }
  let opener = null;
  function openShare() { opener = document.activeElement; if (!ov) build(); ov.hidden = false; document.body.style.overflow = 'hidden'; $('thMsg') && ($('thMsg').textContent = ''); refresh(); ov.querySelector('[data-x]').focus(); }
  function close() { if (!ov) return; ov.hidden = true; document.body.style.overflow = ''; if (opener && opener.focus) opener.focus(); }
  const blob = () => new Promise((res) => ov.querySelector('#thCv').toBlob(res, 'image/png'));
  async function act(kind) {
    const th = cur(), b = await blob(); if (!b) return; const name = 'acharyaji-thought-' + today + '.png', msg = ov.querySelector('#thMsg'); msg.textContent = '';
    if (kind === 'share') {
      const file = new File([b], name, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); send(th.id, 'share'); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
      msg.textContent = t('th.noshare');
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); send(th.id, 'share');
  }

  // ---------- शुरुआत ----------
  async function load() {
    const box = $('thought'); if (!box) return;
    try { const r = await fetch('/api/thought?date=' + today + '&lang=' + I18N.lang() + '&place=' + encodeURIComponent(place())); if (!r.ok) throw new Error('x'); DATA = await r.json(); idx = 0; paint(); }
    catch (e) { box.hidden = true; }
  }
  document.addEventListener('langchange', () => { if (DATA) load(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load); else load();
  window.AcharyaThought = { draw, STYLES };
})();
