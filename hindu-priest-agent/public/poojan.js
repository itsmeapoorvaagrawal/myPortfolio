// पूजन टैब: एक पन्ना, #/ रास्तों से (होम, विशेष पूजा, पूजा पन्ना, विधि-सामग्री-कथा, बारह महीने, सूचियाँ, मेरी पूजा)
(function () {
  const PD = window.PoojanData, POOJAS = window.POOJAS || [], AN = window.AcharyaNotify;
  const $ = (id) => document.getElementById(id);
  const esc = (x) => String(x == null ? '' : x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const isEn = () => I18N.lang() === 'en';
  // इस पन्ने की पंक्तियाँ: हिन्दी और अंग्रेज़ी; बाकी भाषाओं में हिन्दी दिखती है
  const ST = {
    hi: { title: 'पूजन', ph: 'पूजा, व्रत या कथा खोजें… जैसे सत्यनारायण, एकादशी', vishesh: 'विशेष पूजा', vishesh_s: 'सत्यनारायण, लक्ष्मी, गणेश, शिव…', barah: 'मारवाड़ी बारह महीने', barah_s: 'हर महीने के व्रत, त्योहार, कथा', more: 'और पूजाएँ', daily: 'दैनिक पूजा', daily_s: 'रोज़ की सरल पूजा', week: 'साप्ताहिक', week_s: 'वार के देवता', tithi: 'तिथि व्रत', tithi_s: 'एकादशी, चतुर्थी…', meri: 'मेरी पूजा', meri_s: 'सहेजी · याद दिलाएँ', today: 'आज की पूजा', popular: 'लोकप्रिय', soon: 'जल्द', coming: 'जल्द आ रहा है', free: 'मुफ़्त', plus: 'आचार्य जी प्लस', ways: 'करने के चार तरीके', self: 'खुद करें', self_d: 'सामग्री-सूची, विधि, कथा, आरती: आप पढ़कर करें', guided: 'गाइडेड पूजा', guided_d: 'आचार्य जी की आवाज़, चरण-दर-चरण और टाइमर के साथ', pandit: 'असली पंडित जी बुक करें', pandit_d: 'सत्यापित पंडित जी आपके घर आएँगे', buy: 'सामग्री खरीदें', buy_d: 'पूरी पूजा सामग्री किट घर पहुँचे', start: 'पूजा शुरू करें', save: '♡ सहेजें', saved: '♥ सहेजी', remind: '🔔 याद दिलाएँ', vidhi: 'विधि', samagri: 'सामग्री', katha: 'कथा', hi: 'हिन्दी', mw: 'मारवाड़ी', none: 'कुछ नहीं मिला', none_d: 'दूसरा शब्द आज़माएँ, या नीचे से चुनें।', suggest: 'हमें बताएँ कौन सी पूजा चाहिए', res: 'परिणाम', no_vidhi: 'इस पूजा की विधि जल्द जोड़ी जाएगी।', no_sam: 'इस पूजा की सामग्री-सूची जल्द जोड़ी जाएगी।', no_katha: 'इस कथा का पाठ जल्द जोड़ा जाएगा।', mw_audio: 'मारवाड़ी आवाज़ जल्द आएगी', audio: 'आचार्य जी की आवाज़', ready: 'तैयार', tick: 'टिक करने पर याद रहता है', plus_t: 'पूजा, आचार्य जी के साथ', plus_1: 'सभी गाइडेड पूजाएँ, आवाज़ के साथ', plus_2: 'बिना विज्ञापन', plus_3: 'याद दिलाने की अधिक सुविधाएँ', plus_4: 'नई पूजाएँ सबसे पहले', monthly: 'मासिक', yearly: 'वार्षिक', price_tbd: 'कीमत तय होना बाकी', plus_buy: 'आचार्य जी प्लस लें', try: 'अभी मुफ़्त आज़माएँ (आचार्य जी से पूजा)', plus_note: 'खुद करें वाला हिस्सा हमेशा मुफ़्त रहेगा।', pandit_t: 'असली पंडित जी', pandit_p: 'सत्यापित पंडित जी को घर बुलाने की सुविधा तैयार हो रही है। शुरू होते ही आपको बता देंगे।', buy_t: 'सामग्री खरीदें', buy_p: 'पूजा सामग्री किट घर तक पहुँचाने की सुविधा तैयार हो रही है। तब तक सामग्री-सूची से तैयारी करें।', notify: 'शुरू होने पर बताएँ', notify_s: 'ऐप की सूचना में', btn_pandit: 'पंडित जी बुक करें · अभी बंद', btn_buy: 'किट मँगवाएँ · अभी बंद', see_list: 'सामग्री-सूची देखें', wheel_hint: 'किसी भी महीने पर टैप करें', shukla: 'शुक्ल पक्ष', krishna: 'कृष्ण पक्ष', vrat_t: 'व्रत और त्योहार', no_days: 'इस पक्ष में कोई व्रत या त्योहार नहीं।', loading: 'लोड हो रहा है…', err: 'अभी लोड नहीं हो सका। थोड़ी देर बाद फिर कोशिश करें।', month_katha: 'इस महीने की कथाएँ', month_k1: 'की महिमा', saved_tab: 'सहेजी हुई', rem_tab: 'याद दिलाएँ', recent_tab: 'हाल में की', no_saved: '♡ से सहेजें, यहाँ मिलेगा।', no_rem: 'अभी कोई याद नहीं लगी है।', no_recent: 'अभी कोई पूजा नहीं खुली।', new_rem: '+ नई याद (कैलेंडर में)', when: 'कब याद दिलाएँ?', next_t: 'अगली तिथि पर', every_t: 'हर बार इस तिथि पर', on_date: 'अपनी तारीख़', every_w: 'हर हफ़्ते इस वार', time: 'समय', ok: 'ठीक है', cancel: 'रद्द', rem_set: 'याद लग गई', rem_nodate: 'अगली तिथि नहीं मिली', pick_date: 'तारीख़ चुनें', next_d: 'अगली', now: 'अभी', sat: 'शनि', today_b: 'आज', shape: 'चरण', open_cal: 'कैलेंडर में देखें', date_unk: 'तारीख़ पंचांग से', rest: 'बाकी', page: 'पन्ना', fest_p: 'इस पर्व की विधि और कथा जल्द जोड़ी जाएगी।', adhik: 'अधिक' },
    en: { title: 'Poojan', ph: 'Search a pooja, vrat or katha… e.g. Satyanarayan, Ekadashi', vishesh: 'Special Poojas', vishesh_s: 'Satyanarayan, Lakshmi, Ganesh, Shiv…', barah: 'Marwari 12 Months', barah_s: 'Vrat, festivals and katha of every month', more: 'More poojas', daily: 'Daily Pooja', daily_s: 'Simple everyday pooja', week: 'Weekly', week_s: 'Deity of the day', tithi: 'Tithi Vrat', tithi_s: 'Ekadashi, Chaturthi…', meri: 'My Pooja', meri_s: 'Saved · Reminders', today: "Today's pooja", popular: 'Popular', soon: 'Soon', coming: 'Coming soon', free: 'Free', plus: 'Acharya Ji Plus', ways: 'Four ways to do it', self: 'Do it yourself', self_d: 'Samagri list, vidhi, katha, aarti: read and do', guided: 'Guided pooja', guided_d: "With Acharya Ji's voice, step by step and a timer", pandit: 'Book a real pandit ji', pandit_d: 'A verified pandit ji comes to your home', buy: 'Buy samagri', buy_d: 'The full pooja kit delivered home', start: 'Start the pooja', save: '♡ Save', saved: '♥ Saved', remind: '🔔 Remind me', vidhi: 'Vidhi', samagri: 'Samagri', katha: 'Katha', hi: 'Hindi', mw: 'Marwari', none: 'Nothing found', none_d: 'Try another word, or pick below.', suggest: 'Tell us which pooja you need', res: 'results', no_vidhi: 'The vidhi for this pooja will be added soon.', no_sam: 'The samagri list for this pooja will be added soon.', no_katha: 'The katha text will be added soon.', mw_audio: 'Marwari voice is coming soon', audio: "Acharya Ji's voice", ready: 'ready', tick: 'Ticks are remembered', plus_t: 'Pooja, with Acharya Ji', plus_1: 'All guided poojas, with voice', plus_2: 'No ads', plus_3: 'More reminder options', plus_4: 'New poojas first', monthly: 'Monthly', yearly: 'Yearly', price_tbd: 'Price not decided yet', plus_buy: 'Get Acharya Ji Plus', try: 'Try free now (pooja with Acharya Ji)', plus_note: 'The do-it-yourself part will always stay free.', pandit_t: 'Real pandit ji', pandit_p: 'Booking a verified pandit ji for your home is being prepared. We will tell you when it starts.', buy_t: 'Buy samagri', buy_p: 'Home delivery of pooja kits is being prepared. Until then, prepare from the samagri list.', notify: 'Tell me when it starts', notify_s: 'In app notifications', btn_pandit: 'Book pandit ji · not yet', btn_buy: 'Order kit · not yet', see_list: 'See samagri list', wheel_hint: 'Tap any month', shukla: 'Shukla paksha', krishna: 'Krishna paksha', vrat_t: 'Vrat and festivals', no_days: 'No vrat or festival in this paksha.', loading: 'Loading…', err: 'Could not load now. Please try again shortly.', month_katha: "This month's kathas", month_k1: ' glory', saved_tab: 'Saved', rem_tab: 'Reminders', recent_tab: 'Recent', no_saved: 'Save with ♡ and it appears here.', no_rem: 'No reminders yet.', no_recent: 'No pooja opened yet.', new_rem: '+ New reminder (in Calendar)', when: 'When to remind?', next_t: 'On the next tithi', every_t: 'Every time on this tithi', on_date: 'My own date', every_w: 'Every week on this day', time: 'Time', ok: 'OK', cancel: 'Cancel', rem_set: 'Reminder set', rem_nodate: 'No upcoming date found', pick_date: 'Pick a date', next_d: 'Next', now: 'Now', sat: '', today_b: 'Today', shape: 'Step', open_cal: 'View in Calendar', date_unk: 'Date from Panchang', rest: 'rest', page: 'page', fest_p: 'The vidhi and katha for this festival will be added soon.', adhik: 'Adhik' },
  };
  const T = (k) => (ST[isEn() ? 'en' : 'hi'][k] != null ? ST[isEn() ? 'en' : 'hi'][k] : ST.hi[k] != null ? ST.hi[k] : k);

  // ---------- भंडार: सहेजी, हाल में की, "जल्द" की सूचना ----------
  const LS = { get: (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* निजी ब्राउज़िंग */ } } };
  const savedIds = () => LS.get('acharya.poojan.saved', []), recents = () => LS.get('acharya.poojan.recent', []);
  const toggleSave = (id) => { const a = savedIds(), i = a.indexOf(id); if (i >= 0) a.splice(i, 1); else a.unshift(id); LS.set('acharya.poojan.saved', a); return i < 0; };
  const pushRecent = (id) => { const a = recents().filter((x) => x !== id); a.unshift(id); LS.set('acharya.poojan.recent', a.slice(0, 20)); };
  const soonOn = (k) => LS.get('acharya.poojan.soon', []).includes(k);
  const soonToggle = (k) => { const a = LS.get('acharya.poojan.soon', []), i = a.indexOf(k); if (i >= 0) a.splice(i, 1); else a.push(k); LS.set('acharya.poojan.soon', a); };

  // ---------- सारी वस्तुएँ: एक जैसे रूप में ----------
  const CAT = {}; const ALIAS = { satyanarayan: 'satyanarayan katha vishnu', lakshmi: 'laxmi lakshmi diwali', ganesh: 'ganesh ganpati', shiv: 'shiv shiva rudrabhishek mahadev', hanuman: 'hanuman bajrang', durga: 'durga devi navratri', 't-ekadashi': 'ekadashi', 't-sankashti': 'sankashti chaturthi', 't-pradosh': 'pradosh', 't-purnima': 'purnima poonam', 't-amavasya': 'amavasya amavas' };
  const ITEMS = {}; const ORDER = [];
  const fixPh = (s) => String(s || '').replace(/\{नाम\}/g, 'आपका नाम').replace(/\{गोत्र\}/g, 'आपका गोत्र').replace(/\{[^}]+\}/g, '');
  function addItem(o, cat) { o.cat = cat; ITEMS[o.id] = o; ORDER.push(o.id); return o; }
  PD.VISHESH.forEach((v) => { const p = v.pooja && PD.byId(v.pooja); addItem({ id: v.id, name: p ? p.name : v.name, icon: p ? p.icon : v.icon, sub: v.sub, tag: v.tag, soon: !!v.soon, pooja: v.pooja, desc: p && p.desc }, 'vishesh'); });
  PD.DAILY.forEach((x) => addItem(x, 'daily')); PD.WEEK.forEach((x) => addItem(x, 'week')); PD.TITHI.forEach((x) => addItem(x, 'tithi'));
  const TT = { 't-ekadashi': [[10, true], [10, false]], 't-sankashti': [[3, false]], 't-pradosh': [[12, true], [12, false]], 't-purnima': [[14, true]], 't-amavasya': [[14, false]] };
  function content(it) {   // विधि, सामग्री, कथा का रूप
    const p = it.pooja && PD.byId(it.pooja), o = { vidhi: [], samagri: [], katha: it.katha || null };
    if (p) { o.vidhi = (p.steps || []).map((s) => ({ t: s.title, d: fixPh(s.instruction), sl: s.sloka && !/\{/.test(s.sloka) ? s.sloka : '', m: s.meaning })); o.samagri = (p.samagri || []).map((n) => ({ n, q: '' })); }
    else { o.vidhi = (it.vidhi || []).map((s) => ({ t: s.t, d: s.d })); o.samagri = it.samagri || []; }
    return o;
  }
  const todayItem = () => ITEMS['w-' + new Date().getDay()];
  const target = (it) => (it.soon ? '' : it.cat === 'vishesh' || it.pooja ? '#/p/' + it.id : '#/r/' + it.id);

  // ---------- आज की तिथि और महीना (पूर्णिमांत) ----------
  const MN = PD.MONTHS, MNEN = PD.MONTHS_EN, DAYMS = 86400000;
  const ymd = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const pmon = (day) => { const a = MNEN.indexOf(((day.month || {}).en) || ''); return a < 0 ? -1 : day.shukla ? a : (a + 1) % 12; };   // मारवाड़ी (पूर्णिमांत) महीना
  let CUR = null;
  async function curMonth() {
    if (CUR != null) return CUR;
    try { const n = new Date(), md = await AN.monthData(n.getFullYear(), n.getMonth() + 1), d = (md.days || []).find((x) => x.d === n.getDate()); const m = d ? pmon(d) : -1; CUR = m >= 0 ? m : 9; } catch (e) { CUR = 9; }
    return CUR;
  }
  async function monthWindow(idx) {   // उस महीने के दिन (अभी का या आने वाला), पक्ष सहित
    const cur = await curMonth(), k = (idx - cur + 12) % 12, now = new Date(), center = new Date(now.getTime() + (k === 0 ? 0 : k * 29.53 * DAYMS));
    const keys = new Set(); [-30, 0, 30].forEach((o) => { const d = new Date(center.getTime() + o * DAYMS); keys.add(d.getFullYear() + '|' + (d.getMonth() + 1)); });
    const days = []; for (const key of [...keys].sort()) { const [y, m] = key.split('|').map(Number); try { const md = await AN.monthData(y, m); (md.days || []).forEach((x) => days.push(Object.assign({}, x, { date: new Date(y, m - 1, x.d) }))); } catch (e) { /* छूटा महीना */ } }
    days.sort((a, b) => a.date - b.date);
    const groups = []; let g = null; days.forEach((x) => { if (pmon(x) === idx) { if (g && x.date - g[g.length - 1].date <= DAYMS * 1.5) g.push(x); else { g = [x]; groups.push(g); } } });
    if (!groups.length) return [];
    const mid = (a) => a[Math.floor(a.length / 2)].date.getTime();
    groups.sort((a, b) => Math.abs(mid(a) - center.getTime()) - Math.abs(mid(b) - center.getTime())); return groups[0];
  }
  const DOW = ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'], DOWEN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MABB = ['जन', 'फ़र', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अग', 'सित', 'अक्तू', 'नवं', 'दिसं'], MABBEN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const fdate = (d) => (isEn() ? DOWEN[d.getDay()] + ', ' + d.getDate() + ' ' + MABBEN[d.getMonth()] : DOW[d.getDay()] + ', ' + d.getDate() + ' ' + MABB[d.getMonth()]);
  const loc = (o) => (o && (isEn() ? o.en || o.hi : o.hi || o.en)) || '';
  const mname = (i) => (isEn() ? MNEN[i] : MN[i]);
  async function nextTithi(idx, shukla) {   // अगली आने वाली तिथि की तारीख़
    const now = new Date(), t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    for (let k = 0; k < 3; k++) { const d = new Date(now.getFullYear(), now.getMonth() + k, 1); try { const md = await AN.monthData(d.getFullYear(), d.getMonth() + 1), x = (md.days || []).find((y) => y.idx === idx && !!y.shukla === !!shukla && new Date(d.getFullYear(), d.getMonth(), y.d) >= t0); if (x) return new Date(d.getFullYear(), d.getMonth(), x.d); } catch (e) { /* अगला महीना */ } }
    return null;
  }

  // ---------- सामान्य बनावट ----------
  const app = $('app'), ttl = $('ttl'), topact = $('topact'), fsBox = $('fs');
  const SIZES = [0.85, 1, 1.15, 1.3, 1.5]; let fsi = LS.get('acharya.fs', 1); if (!(fsi >= 0 && fsi < SIZES.length)) fsi = 1;
  function applyFs() { app.style.setProperty('--fs', SIZES[fsi]); $('fsm').disabled = fsi === 0; $('fsp').disabled = fsi === SIZES.length - 1; }
  $('fsm').onclick = () => { if (fsi > 0) { fsi--; LS.set('acharya.fs', fsi); applyFs(); } }; $('fsp').onclick = () => { if (fsi < SIZES.length - 1) { fsi++; LS.set('acharya.fs', fsi); applyFs(); } };
  const lr = (ic, t, s, href, extra) => '<a class="lr' + (extra && extra.today ? ' today' : '') + '" href="' + (href || '#') + '"' + (href ? '' : ' aria-disabled="true"') + '><span class="ic" aria-hidden="true">' + ic + '</span><span class="t"><b>' + esc(t) + (extra && extra.bd ? ' <span class="bd ' + (extra.bc || '') + '">' + esc(extra.bd) + '</span>' : '') + '</b><span>' + esc(s || '') + '</span></span><span class="go" aria-hidden="true">›</span></a>';
  const toast = (m) => { const d = document.createElement('div'); d.className = 'toast'; d.textContent = m; document.body.appendChild(d); setTimeout(() => d.remove(), 2200); };
  const itemRow = (it) => lr(it.icon, it.name, it.sub, target(it), { bd: it.soon ? T('soon') : it.tag === 'popular' ? T('popular') : '', bc: it.soon ? 's' : 'k' });
  function head(title, opts) { ttl.textContent = title; topact.innerHTML = opts && opts.right || ''; document.body.classList.toggle('has-lt', !!(opts && opts.right)); fsBox.hidden = !(opts && opts.fs); document.body.classList.toggle('has-fs', !!(opts && opts.fs)); if (opts && opts.fs) applyFs(); }
  const parentOf = (path) => {
    const [a, b] = path.split('/');
    if (!a) return '/'; if (['vishesh', 'daily', 'week', 'tithi', 'meri', 'barah'].includes(a)) return '#/';
    if (a === 'p') return '#/' + ((ITEMS[b] || {}).cat || 'vishesh'); if (a === 'r') { const it = ITEMS[b]; return it && it.pooja ? '#/p/' + b : '#/' + (it ? it.cat : ''); }
    if (a === 'plus' || a === 'pandit' || a === 'buy') return '#/' + (hash().q.from || ''); if (a === 'm') return '#/barah'; if (a === 'f') return '#/m/' + (hash().q.m || '0'); return '#/';
  };

  // ---------- होम ----------
  function home() {
    head(T('title'));
    const td = todayItem();
    app.innerHTML = '<div class="srchbox"><span aria-hidden="true">🔍</span><input id="q" type="search" autocomplete="off" placeholder="' + esc(T('ph')) + '" aria-label="' + esc(T('ph')) + '"></div><div id="hb">' +
      '<div class="big2"><a class="bt g1" href="#/vishesh"><span class="e" aria-hidden="true">🪔</span><b>' + esc(T('vishesh')) + '</b><small>' + esc(T('vishesh_s')) + '</small></a><a class="bt g2" href="#/barah"><span class="e" aria-hidden="true">🗓️</span><b>' + esc(T('barah')) + '</b><small>' + esc(T('barah_s')) + '</small></a></div>' +
      '<div class="hd2">' + esc(T('more')) + '</div><div class="tg">' + [['🌅', 'daily', '#/daily'], ['📿', 'week', '#/week'], ['🌙', 'tithi', '#/tithi'], ['⭐', 'meri', '#/meri']].map((x) => '<a class="tl" href="' + x[2] + '"><span class="e" aria-hidden="true">' + x[0] + '</span><b>' + esc(T(x[1])) + '</b><small>' + esc(T(x[1] + '_s')) + '</small></a>').join('') + '</div>' +
      '<div class="hd2">' + esc(T('today')) + '</div>' + lr(td.icon, td.name, td.sub, target(td)) + '</div><div id="sr"></div>';
    $('q').oninput = search;
  }
  function search() {
    const q = $('q').value.trim().toLowerCase(), hb = $('hb'), sr = $('sr'); if (!q) { hb.hidden = false; sr.innerHTML = ''; return; }
    hb.hidden = true;
    const rows = [];
    ORDER.forEach((id) => { const it = ITEMS[id]; if ((it.name + ' ' + (it.sub || '') + ' ' + id + ' ' + (ALIAS[id] || '')).toLowerCase().includes(q)) rows.push(itemRow(it)); });
    MN.forEach((m, i) => { if ((m + ' ' + MNEN[i]).toLowerCase().includes(q)) rows.push(lr('🗓️', mname(i), T('barah'), '#/m/' + i)); });
    sr.innerHTML = rows.length ? '<div class="hd2">' + rows.length + ' ' + esc(T('res')) + '</div>' + rows.join('') : '<div class="empty"><div class="e">🔎</div><h3>' + esc(T('none')) + '</h3><p>' + esc(T('none_d')) + '</p></div><div class="big2"><a class="tl" href="#/vishesh"><b>' + esc(T('vishesh')) + '</b></a><a class="tl" href="#/barah"><b>' + esc(T('barah')) + '</b></a></div><a class="btn" href="/account/support">' + esc(T('suggest')) + '</a>';
  }

  // ---------- सूचियाँ ----------
  function listPage(cat, title) {
    head(title); const items = ORDER.map((i) => ITEMS[i]).filter((x) => x.cat === cat);
    app.innerHTML = items.map((it) => { const today = cat === 'week' && it.day === new Date().getDay(); return lr(it.icon, it.name, it.sub + (it.pooja && cat === 'week' ? '' : ''), target(it), { today, bd: today ? T('today_b') : it.soon ? T('soon') : it.tag === 'popular' ? T('popular') : '', bc: today ? 'k' : it.soon ? 's' : 'k' }); }).join('');
    if (cat === 'tithi') items.forEach((it) => { const tt = TT[it.id]; if (!tt) return; Promise.all(tt.map((x) => nextTithi(x[0], x[1]))).then((ds) => { const d = ds.filter(Boolean).sort((a, b) => a - b)[0]; const a = [...app.querySelectorAll('a.lr')].find((e) => e.getAttribute('href') === target(it)); if (a && d) a.querySelector('.t span').textContent = T('next_d') + ': ' + fdate(d); }); });
  }

  // ---------- विशेष पूजा: चार तरीकों वाला पन्ना ----------
  function poojaPage(id) {
    const it = ITEMS[id]; if (!it) return home(); head(it.name); const saved = savedIds().includes(id);
    app.innerHTML = '<p class="meta">' + esc(it.desc || it.sub || '') + '</p><div class="hd2">' + esc(T('ways')) + '</div>' +
      '<a class="way" href="#/r/' + id + '"><span class="ic" aria-hidden="true">📖</span><span><b>' + esc(T('self')) + ' <span class="bd g">' + esc(T('free')) + '</span></b><span class="d">' + esc(T('self_d')) + '</span></span></a>' +
      '<a class="way" href="#/plus?from=p/' + id + '&p=' + id + '"><span class="ic" aria-hidden="true">🎙️</span><span><b>' + esc(T('guided')) + ' <span class="bd pl">' + esc(T('plus')) + '</span></b><span class="d">' + esc(T('guided_d')) + '</span></span></a>' +
      '<a class="way cs" href="#/pandit?from=p/' + id + '"><span class="ic" aria-hidden="true">🧑‍🦱</span><span><b>' + esc(T('pandit')) + ' <span class="bd s">' + esc(T('coming')) + '</span></b><span class="d">' + esc(T('pandit_d')) + '</span></span></a>' +
      '<a class="way cs" href="#/buy?from=p/' + id + '"><span class="ic" aria-hidden="true">🛒</span><span><b>' + esc(T('buy')) + ' <span class="bd s">' + esc(T('coming')) + '</span></b><span class="d">' + esc(T('buy_d')) + '</span></span></a>' +
      '<a class="btn" href="#/r/' + id + '">' + esc(T('start')) + '</a><div style="display:flex;gap:8px"><button class="btn o" id="sv" type="button">' + esc(T(saved ? 'saved' : 'save')) + '</button><button class="btn o" id="rm" type="button">' + esc(T('remind')) + '</button></div>';
    $('sv').onclick = () => { $('sv').textContent = T(toggleSave(id) ? 'saved' : 'save'); }; $('rm').onclick = () => remSheet(it);
  }

  // ---------- पढ़ने का पन्ना: विधि › सामग्री › कथा ----------
  let TAB = 'vidhi', LNG = 'hi', TICK = {};
  function readPage(id, q) {
    const it = ITEMS[id]; if (!it) return home(); if (id !== 'fx') pushRecent(id);
    const c = content(it), mw = q.mw === '1', title = q.n || it.name;
    TAB = q.t || TAB || 'vidhi'; if (!['vidhi', 'samagri', 'katha'].includes(TAB)) TAB = 'vidhi';
    if (!mw) LNG = 'hi';
    const lt = mw ? '<div class="lt" role="group"><button type="button" data-l="hi" aria-pressed="' + (LNG === 'hi') + '">' + esc(T('hi')) + '</button><button type="button" data-l="mw" aria-pressed="' + (LNG === 'mw') + '">' + esc(T('mw')) + '</button></div>' : '';
    head(title, { fs: true, right: lt });
    const paint = () => {
      const saved = savedIds().includes(id), tk = TICK[id] || (TICK[id] = LS.get('acharya.poojan.tick.' + id, []));
      let body = '';
      if (TAB === 'vidhi') body = c.vidhi.length ? c.vidhi.map((s, i) => '<div class="st"><span class="n">' + (i + 1) + '</span><div><b>' + esc(s.t) + '</b><p>' + esc(s.d) + '</p>' + (s.sl ? '<span class="sl">' + esc(s.sl) + '</span>' : '') + (s.m ? '<em>' + esc(s.m) + '</em>' : '') + '</div></div>').join('') : '<div class="empty"><div class="e">🪔</div><p>' + esc(T('no_vidhi')) + '</p></div>';
      else if (TAB === 'samagri') body = c.samagri.length ? '<p class="meta">' + tk.length + '/' + c.samagri.length + ' ' + esc(T('ready')) + ' · ' + esc(T('tick')) + '</p>' + c.samagri.map((s, i) => '<button type="button" class="ck' + (tk.includes(i) ? ' on' : '') + '" data-ck="' + i + '"><i aria-hidden="true">' + (tk.includes(i) ? '✓' : '') + '</i><span>' + esc(s.n) + '</span>' + (s.q ? '<small>' + esc(s.q) + '</small>' : '') + '</button>').join('') + '<a class="btn d" href="#/buy?from=r/' + id + '">🛒 ' + esc(T('buy')) + ' · ' + esc(T('coming')) + '</a>' : '<div class="empty"><div class="e">🧺</div><p>' + esc(T('no_sam')) + '</p></div>';
      else { const k = c.katha, tx = k && (k[LNG] || (LNG === 'hi' ? k.hi : '')), au = k && k.audio && k.audio[LNG];
        body = (au ? '<div class="aud"><audio controls preload="none" src="' + esc(au) + '"></audio></div>' : '<div class="aud off">🎙️ ' + esc(LNG === 'mw' ? T('mw_audio') : T('audio') + ' · ' + T('coming')) + '</div>') + (tx ? '<div class="tx">' + esc(tx) + '</div>' : '<div class="empty"><div class="e">📖</div><p>' + esc(T('no_katha')) + '</p></div>'); }
      app.innerHTML = '<div class="tabs" role="tablist">' + ['vidhi', 'samagri', 'katha'].map((k) => '<button type="button" role="tab" data-t="' + k + '" aria-pressed="' + (TAB === k) + '">' + esc(T(k)) + '</button>').join('') + '</div><div class="rd" id="rd">' + body + '</div><div style="display:flex;gap:8px;margin-top:10px"><button class="btn o" id="sv" type="button">' + esc(T(saved ? 'saved' : 'save')) + '</button><button class="btn o" id="rm" type="button">' + esc(T('remind')) + '</button></div>';
      app.querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => { TAB = b.dataset.t; paint(); }; });
      app.querySelectorAll('[data-ck]').forEach((b) => { b.onclick = () => { const i = +b.dataset.ck, j = tk.indexOf(i); if (j >= 0) tk.splice(j, 1); else tk.push(i); LS.set('acharya.poojan.tick.' + id, tk); paint(); }; });
      $('sv').onclick = () => { $('sv').textContent = T(toggleSave(id) ? 'saved' : 'save'); }; $('rm').onclick = () => remSheet(it);
      topact.querySelectorAll('[data-l]').forEach((b) => { b.onclick = () => { LNG = b.dataset.l; topact.querySelectorAll('[data-l]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.l === LNG))); paint(); }; });
    };
    paint();
  }

  // ---------- "जल्द आ रहा है" और आचार्य जी प्लस ----------
  function soonPage(kind, from) {
    const pan = kind === 'pandit'; head(T(pan ? 'pandit_t' : 'buy_t'));
    const on = soonOn(kind);
    app.innerHTML = '<div class="empty"><div class="e">' + (pan ? '🧑‍🦱' : '🛒') + '</div><h3>' + esc(T('coming')) + '</h3><p>' + esc(T(pan ? 'pandit_p' : 'buy_p')) + '</p></div><div class="row"><div><b>' + esc(T('notify')) + '</b><br><small class="meta">' + esc(T('notify_s')) + '</small></div><button class="sw" id="sw" type="button" aria-pressed="' + on + '" aria-label="' + esc(T('notify')) + '"></button></div><div class="btn d">' + esc(T(pan ? 'btn_pandit' : 'btn_buy')) + '</div>' + (pan ? '' : '<a class="btn o" href="#/' + (from || 'vishesh') + '">' + esc(T('see_list')) + '</a>');
    $('sw').onclick = () => { soonToggle(kind); $('sw').setAttribute('aria-pressed', String(soonOn(kind))); };
  }
  function plusPage(q) {
    head(T('plus'));
    const p = q.p && ITEMS[q.p], tryHref = 'index.html#ask=' + encodeURIComponent('मुझे ' + (p ? p.name : 'पूजा') + ' करवानी है');
    app.innerHTML = '<div class="empty" style="padding-bottom:4px"><div class="e">🪔</div><h3>' + esc(T('plus_t')) + '</h3></div>' + ['plus_1', 'plus_2', 'plus_3', 'plus_4'].map((k) => '<div class="ck on" style="cursor:default"><i aria-hidden="true">✓</i><span>' + esc(T(k)) + '</span></div>').join('') +
      '<div class="row" style="margin-top:8px"><div><b>' + esc(T('monthly')) + '</b><br><small class="meta">' + esc(T('price_tbd')) + '</small></div></div><div class="row"><div><b>' + esc(T('yearly')) + '</b><br><small class="meta">' + esc(T('price_tbd')) + '</small></div></div><div class="btn d">' + esc(T('plus_buy')) + ' · ' + esc(T('coming')) + '</div><a class="btn" href="' + tryHref + '">' + esc(T('try')) + '</a><p class="meta" style="text-align:center">' + esc(T('plus_note')) + '</p>';
  }

  // ---------- बारह महीने: चक्र ----------
  async function wheelPage() {
    head(T('barah')); app.innerHTML = '<p class="meta" style="text-align:center">' + esc(T('loading')) + '</p>';
    const cur = await curMonth(), cx = 150, cy = 150, R = 142, r = 64;
    const P = (rr, a) => [cx + rr * Math.cos(a), cy + rr * Math.sin(a)];
    let svg = '<svg class="wheel" viewBox="0 0 300 300" role="group" aria-label="' + esc(T('barah')) + '">';
    for (let k = 0; k < 12; k++) {
      const idx = (cur + k) % 12, a0 = (-90 + k * 30) * Math.PI / 180, a1 = (-90 + (k + 1) * 30) * Math.PI / 180, [x0, y0] = P(R, a0), [x1, y1] = P(R, a1), [x2, y2] = P(r, a1), [x3, y3] = P(r, a0);
      const fill = k === 0 ? '#F28C28' : k % 2 === 0 ? '#FFE9CF' : '#FFF3E3';
      svg += '<a href="#/m/' + idx + '" aria-label="' + esc(mname(idx)) + '"><path d="M' + x0.toFixed(1) + ',' + y0.toFixed(1) + ' A' + R + ',' + R + ' 0 0 1 ' + x1.toFixed(1) + ',' + y1.toFixed(1) + ' L' + x2.toFixed(1) + ',' + y2.toFixed(1) + ' A' + r + ',' + r + ' 0 0 0 ' + x3.toFixed(1) + ',' + y3.toFixed(1) + 'Z" fill="' + fill + '" stroke="#F0CFA6" stroke-width="1.2"/></a>';
    }
    for (let k = 0; k < 12; k++) { const a = (-90 + k * 30 + 15) * Math.PI / 180, [tx, ty] = P(103, a); svg += '<text x="' + tx.toFixed(1) + '" y="' + ty.toFixed(1) + '" text-anchor="middle" dominant-baseline="middle" font-size="' + (isEn() ? 11 : 14) + '" font-weight="700" fill="#3A130C">' + esc(mname((cur + k) % 12)) + '</text>'; }
    // बीच का घेरा और आगे की दिशा का तीर
    const A0 = -125 * Math.PI / 180, A1 = -35 * Math.PI / 180, [ax0, ay0] = P(47, A0), [ax1, ay1] = P(47, A1), tx = -Math.sin(A1), ty = Math.cos(A1), hp = (deg) => { const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180); return [-tx * c + ty * s, -tx * s - ty * c]; }, h1 = hp(35), h2 = hp(-35);
    const c3 = (p) => (ax1 + 9 * p[0]).toFixed(1) + ',' + (ay1 + 9 * p[1]).toFixed(1);
    svg += '<circle cx="150" cy="150" r="' + (r - 6) + '" fill="#fff" stroke="#F0CFA6" stroke-width="2"/><path d="M' + ax0.toFixed(1) + ',' + ay0.toFixed(1) + ' A47,47 0 0 1 ' + ax1.toFixed(1) + ',' + ay1.toFixed(1) + '" fill="none" stroke="#A4161A" stroke-width="4" stroke-linecap="round"/><path d="M' + c3(h1) + ' L' + ax1.toFixed(1) + ',' + ay1.toFixed(1) + ' L' + c3(h2) + '" fill="none" stroke="#A4161A" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>';
    const lines = isEn() ? ['12', 'Months'] : ['बारह', 'महीने'];
    svg += '<text x="150" y="146" text-anchor="middle" font-size="17" font-weight="700" fill="#A4161A">' + lines[0] + '</text><text x="150" y="170" text-anchor="middle" font-size="17" font-weight="700" fill="#A4161A">' + lines[1] + '</text></svg>';
    app.innerHTML = svg + '<p class="meta" style="text-align:center">' + esc(T('wheel_hint')) + '</p>';
  }

  // ---------- महीने का पन्ना ----------
  let PAKSHA = null;
  async function monthPage(idx) {
    idx = +idx; if (!(idx >= 0 && idx < 12)) return wheelPage(); head(mname(idx));
    app.innerHTML = '<p class="meta" style="text-align:center">' + esc(T('loading')) + '</p>';
    let days; try { days = await monthWindow(idx); } catch (e) { days = []; }
    if (hash().path !== 'm/' + idx) return;
    if (!days.length) { app.innerHTML = '<div class="empty"><div class="e">🗓️</div><p>' + esc(T('err')) + '</p></div>'; return; }
    const now = new Date(), t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (PAKSHA == null || !days.some((x) => !!x.shukla === (PAKSHA === 's'))) PAKSHA = days.find((x) => x.date >= t0 && x.idx >= 0) ? (days.find((x) => x.date >= t0).shukla ? 's' : 'k') : 's';
    const paint = () => {
      const sh = PAKSHA === 's', rows = [];
      days.filter((x) => !!x.shukla === sh).forEach((x) => {
        const names = (x.fest || []).map(loc), t = loc(x.tithi), q = (n) => '&n=' + encodeURIComponent(n) + '&mw=1&m=' + idx;
        const tid = x.idx === 10 ? 't-ekadashi' : x.idx === 3 && !x.shukla ? 't-sankashti' : x.idx === 12 ? 't-pradosh' : x.idx === 14 ? (x.shukla ? 't-purnima' : 't-amavasya') : '';
        const sub = fdate(x.date) + ' · ' + t + (x.adhik ? ' · ' + T('adhik') : '');
        names.forEach((n) => rows.push(lr('🪔', n, sub, '#/f/' + encodeURIComponent(n) + '?d=' + ymd(x.date) + '&m=' + idx, {})));
        if (tid && !names.length) rows.push(lr(ITEMS[tid].icon, ITEMS[tid].name, sub, '#/r/' + tid + '?mw=1&m=' + idx + '&n=' + encodeURIComponent((mname(idx) + ' ' + ITEMS[tid].name).trim())));
        else if (tid && names.length) rows.push(lr(ITEMS[tid].icon, ITEMS[tid].name, sub, '#/r/' + tid + '?mw=1&m=' + idx + '&n=' + encodeURIComponent(ITEMS[tid].name)));
      });
      app.innerHTML = '<div class="seg" role="group"><button type="button" data-p="s" aria-pressed="' + sh + '">' + esc(T('shukla')) + '</button><button type="button" data-p="k" aria-pressed="' + !sh + '">' + esc(T('krishna')) + '</button></div><div class="hd2">' + esc(T('vrat_t')) + '</div>' + (rows.join('') || '<p class="meta">' + esc(T('no_days')) + '</p>') + '<div class="hd2">' + esc(T('month_katha')) + '</div>' + lr('📖', mname(idx) + (isEn() ? '' : ' ') + T('month_k1'), T('hi') + ' | ' + T('mw'), '#/f/' + encodeURIComponent('mk' + idx) + '?m=' + idx + '&n=' + encodeURIComponent(mname(idx)));
      app.querySelectorAll('[data-p]').forEach((b) => { b.onclick = () => { PAKSHA = b.dataset.p; paint(); }; });
    };
    paint();
  }
  function festPage(key, q) {   // किसी पर्व या महीने की कथा का पन्ना: विधि-सामग्री-कथा के ढाँचे में
    const name = q.n || key, d = q.d ? new Date(q.d + 'T00:00:00') : null;
    ITEMS['fx'] = { id: 'fx', name, icon: '🪔', sub: d ? fdate(d) : '', cat: 'tithi', vidhi: [], samagri: [], katha: null };
    readPage('fx', { n: name, mw: '1', t: 'katha' }); const rd = $('rd'); if (rd && d && !app.querySelector('.meta.fx')) app.insertAdjacentHTML('afterbegin', '<p class="meta fx">' + esc(fdate(d)) + '</p>');
  }

  // ---------- मेरी पूजा ----------
  let MTAB = 'saved';
  function meriPage() {
    head(T('meri'));
    const paint = () => {
      let body = '';
      if (MTAB === 'saved') { const a = savedIds().map((i) => ITEMS[i]).filter(Boolean); body = a.length ? a.map(itemRow).join('') : '<p class="meta">' + esc(T('no_saved')) + '</p>'; }
      else if (MTAB === 'recent') { const a = recents().map((i) => ITEMS[i]).filter(Boolean); body = a.length ? a.map(itemRow).join('') : '<p class="meta">' + esc(T('no_recent')) + '</p>'; }
      else { const rs = (AN ? AN.getRem() : []).filter((r) => r.pj); body = (rs.length ? rs.map((r) => lr('🔔', r.name, (r.time || '') + ' · ' + (r.by === 'date' ? (r.date || '') : (r.shukla ? T('shukla') : T('krishna'))), 'my-calendar.html', { bd: r.off ? 'off' : '', bc: 's' })).join('') : '<p class="meta">' + esc(T('no_rem')) + '</p>') + '<a class="btn o" href="my-calendar.html">' + esc(T('new_rem')) + '</a>'; }
      app.innerHTML = '<div class="seg" role="tablist">' + [['saved', 'saved_tab'], ['rem', 'rem_tab'], ['recent', 'recent_tab']].map((x) => '<button type="button" data-mt="' + x[0] + '" aria-pressed="' + (MTAB === x[0]) + '">' + esc(T(x[1])) + '</button>').join('') + '</div>' + body;
      app.querySelectorAll('[data-mt]').forEach((b) => { b.onclick = () => { MTAB = b.dataset.mt; paint(); }; });
    };
    paint();
  }

  // ---------- याद दिलाएँ (कैलेंडर के रिमाइंडर में जुड़ता है; पूजन से बने रिमाइंडर पर pj: true) ----------
  function remSheet(it) {
    if (!AN) return; const tt = TT[it.id], sh = $('sheet'); let mode = tt ? 'next' : it.day != null ? 'week' : 'date';
    const modes = [].concat(tt ? [['next', 'next_t'], ['every', 'every_t']] : [], it.day != null ? [['week', 'every_w']] : [], [['date', 'on_date']]);
    const d0 = new Date(); d0.setDate(d0.getDate() + 1);
    const paint = () => { sh.innerHTML = '<div class="bx" role="dialog" aria-label="' + esc(T('when')) + '"><h3>' + esc(T('when')) + '</h3><div class="chips">' + modes.map((m) => '<button type="button" data-m="' + m[0] + '" aria-pressed="' + (mode === m[0]) + '">' + esc(T(m[1])) + '</button>').join('') + '</div>' + (mode === 'date' ? '<input class="inp" type="date" id="rd0" value="' + ymd(d0) + '" aria-label="' + esc(T('pick_date')) + '">' : '') + '<label class="meta" for="rt">' + esc(T('time')) + '</label><input class="inp" type="time" id="rt" value="07:00"><button class="btn" id="rok" type="button">' + esc(T('ok')) + '</button><button class="btn o" id="rno" type="button">' + esc(T('cancel')) + '</button></div>'; sh.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => { mode = b.dataset.m; paint(); }; }); $('rno').onclick = close; $('rok').onclick = save; };
    const close = () => { sh.hidden = true; sh.innerHTML = ''; };
    sh.onclick = (e) => { if (e.target === sh) close(); };
    const save = async () => {
      const time = $('rt').value || '07:00', base = { id: AN.newId(), name: it.name, type: tt ? 'vrat' : 'other', time, lead: 0, created: Date.now(), off: false, pj: true, pid: it.id }, list = AN.getRem();
      if (mode === 'date') { const dv = $('rd0').value; if (!dv) return; list.push(Object.assign(base, { by: 'date', date: dv, repeat: 'once' })); }
      else if (mode === 'week') list.push(Object.assign(base, { by: 'date', date: ymd(new Date()), repeat: 'week' }));
      else if (mode === 'every') tt.forEach((x, i) => list.push(Object.assign({}, base, { id: i ? AN.newId() : base.id, by: 'tithi', idx: x[0], shukla: x[1], repeat: 'month' })));
      else { const ds = (await Promise.all(tt.map((x) => nextTithi(x[0], x[1])))).filter(Boolean).sort((a, b) => a - b); if (!ds.length) { toast(T('rem_nodate')); return; } list.push(Object.assign(base, { by: 'date', date: ymd(ds[0]), repeat: 'once' })); }
      AN.setRem(list); AN.tick(); close(); toast(T('rem_set'));
    };
    sh.hidden = false; paint();
  }

  // ---------- रास्ते ----------
  function hash() { const h = location.hash.replace(/^#\/?/, ''), [p, qs] = h.split('?'), q = {}; (qs || '').split('&').forEach((x) => { if (x) { const [k, v] = x.split('='); q[k] = decodeURIComponent(v || ''); } }); return { path: decodeURIComponent(p || ''), q }; }
  let seq = 0;
  async function route() {
    const { path, q } = hash(), [a, b] = path.split('/'), my = ++seq; window.scrollTo(0, 0); $('sheet').hidden = true; fsBox.hidden = true; topact.innerHTML = ''; document.body.classList.remove('has-lt', 'has-fs');
    if (!a) home(); else if (a === 'vishesh') listPage('vishesh', T('vishesh')); else if (a === 'daily') listPage('daily', T('daily')); else if (a === 'week') listPage('week', T('week')); else if (a === 'tithi') listPage('tithi', T('tithi'));
    else if (a === 'meri') meriPage(); else if (a === 'p') { const it = ITEMS[b]; if (it && it.soon) location.replace('#/vishesh'); else poojaPage(b); } else if (a === 'r') readPage(b, q); else if (a === 'plus') plusPage(q); else if (a === 'pandit') soonPage('pandit', q.from); else if (a === 'buy') soonPage('buy', q.from);
    else if (a === 'barah') await wheelPage(); else if (a === 'm') await monthPage(b); else if (a === 'f') festPage(b, q); else home();
    if (my !== seq) return; document.title = ttl.textContent + ' · AcharyaJi';
  }
  $('backBtn').addEventListener('click', (e) => { const { path } = hash(); if (!path) return; e.preventDefault(); location.hash = parentOf(path); });
  window.addEventListener('hashchange', route); document.addEventListener('langchange', route);
  I18N.apply(); route();
})();
