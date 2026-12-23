#!/usr/bin/env node
// देवताओं की फ़ोटो मंत्र पेज के लिए: हर देवता के विकिपीडिया लेख की मुख्य तस्वीर (विकिमीडिया कॉमन्स से) उतारकर public/img/deities/ में रखता है।
//   node tools/fetch-deity-images.js                  # सारी
//   node tools/fetch-deity-images.js --only ganesh,shiv --force
//   node tools/fetch-deity-images.js --file hanuman="File:Hanuman_painting.jpg"   # अपनी पसंद की कॉमन्स फ़ाइल
// साथ में credits.html बनती है (लाइसेंस/कलाकार); उसे ऐप में "फ़ोटो साभार" से खोलते हैं। लाइसेंस खुद भी जाँच लीजिए।
// दर सीमा: विकिमीडिया बार-बार माँगने पर 429 देता है, इसलिए धीमे चलता है और खुद दोबारा कोशिश करता है।
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', 'public', 'img', 'deities');
const UA = 'AcharyaJiPortfolio/1.0 (personal project; deity thumbnails)';
const ARTICLES = { ganesh: 'Ganesha', shiv: 'Shiva', vishnu: 'Vishnu', lakshmi: 'Lakshmi', durga: 'Durga', hanuman: 'Hanuman', ram: 'Rama', krishna: 'Krishna', saraswati: 'Saraswati', surya: 'Surya', general: 'Gayatri', satyanarayan: 'Vishnu' };
const args = process.argv.slice(2), opt = (n) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : null; };
const only = (opt('only') || '').split(',').filter(Boolean), force = args.includes('--force');
const files = {}; args.forEach((a, i) => { if (a === '--file' && args[i + 1]) { const [k, v] = args[i + 1].split('='); files[k] = v; } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url, binary) {
  for (let a = 1; a <= 8; a++) {
    const r = await fetch(url, { headers: { 'user-agent': UA } });
    if (r.status === 429 || r.status >= 500) { await sleep(Math.max(8, +r.headers.get('retry-after') || 0) * 1000 * Math.min(a, 3)); continue; }
    if (!r.ok) throw new Error(r.status + ' ' + url.slice(0, 90));
    return binary ? { buf: Buffer.from(await r.arrayBuffer()), type: r.headers.get('content-type') || '' } : r.json();
  }
  throw new Error('बार-बार 429: बाद में दोबारा चलाइए (पूरी हो चुकी फ़ोटो दोबारा नहीं उतरतीं)');
}
const ext = (t) => (/png/.test(t) ? 'png' : /webp/.test(t) ? 'webp' : 'jpg');
const credits = fs.existsSync(path.join(OUT, 'credits.json')) ? JSON.parse(fs.readFileSync(path.join(OUT, 'credits.json'), 'utf8')) : {};
const strip = (h) => String(h || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  for (const [id, art] of Object.entries(ARTICLES)) {
    if (only.length && !only.includes(id)) continue;
    const have = ['jpg', 'png', 'webp'].find((e) => fs.existsSync(path.join(OUT, id + '.' + e)));
    if (have && !force) { console.log(id, 'पहले से है'); continue; }
    try {
      let src, title;
      if (files[id]) {                                              // सीधे चुनी हुई कॉमन्स फ़ाइल
        title = files[id].replace(/^File:/, '').replace(/ /g, '_');
        const info = (await get('https://commons.wikimedia.org/w/api.php?action=query&titles=' + encodeURIComponent('File:' + title) + '&prop=imageinfo&iiprop=url&iiurlwidth=400&format=json'));
        const ii = Object.values(info.query.pages)[0].imageinfo[0]; src = ii.thumburl || ii.url;
      } else {
        const d = await get('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(art));
        const t = d.thumbnail || d.originalimage; if (!t) { console.log(id, 'लेख में मुख्य तस्वीर नहीं'); continue; }
        src = t.source; title = decodeURIComponent((d.originalimage || t).source.split('?')[0].split('/').filter((x) => /\.(jpe?g|png|webp|gif|svg)$/i.test(x)).pop() || '');
        if (d.thumbnail && d.originalimage && d.thumbnail.width < 300) src = d.originalimage.source;
      }
      src = src.replace('https://thumb.wikimedia.org/', 'https://upload.wikimedia.org/');   // दोनों होस्ट पर एक ही पथ चलता है
      const img = await get(src, true);
      const e = ext(img.type);
      ['jpg', 'png', 'webp'].forEach((x) => { try { fs.unlinkSync(path.join(OUT, id + '.' + x)); } catch (er) {} });
      fs.writeFileSync(path.join(OUT, id + '.' + e), img.buf);
      let lic = '', artist = '';
      try {
        const m = await get('https://commons.wikimedia.org/w/api.php?action=query&titles=' + encodeURIComponent('File:' + title) + '&prop=imageinfo&iiprop=extmetadata&format=json');
        const md = Object.values(m.query.pages)[0].imageinfo[0].extmetadata; lic = strip(md.LicenseShortName && md.LicenseShortName.value); artist = strip(md.Artist && md.Artist.value).slice(0, 120);
      } catch (er) { lic = 'जाँचिए'; }
      credits[id] = { article: art, file: title, license: lic, artist, page: 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(title) };
      fs.writeFileSync(path.join(OUT, 'credits.json'), JSON.stringify(credits, null, 1));
      console.log(`${id}: ${title} (${(img.buf.length / 1024).toFixed(0)} KB, ${lic || '?'})`);
    } catch (e) { console.error(id, 'विफल:', String(e.message).slice(0, 120)); }
    await sleep(2500);
  }
  const rows = Object.entries(credits).map(([id, c]) => `<tr><td>${id}</td><td><a href="${c.page}">${c.file}</a></td><td>${c.artist || ''}</td><td>${c.license || ''}</td></tr>`).join('');
  fs.writeFileSync(path.join(OUT, 'credits.html'), `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>फ़ोटो साभार / Image credits</title><style>body{font:16px/26px system-ui,sans-serif;max-width:820px;margin:24px auto;padding:0 16px;background:#FFF9F1;color:#3A130C}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #F0CFA6;padding:8px;text-align:left;vertical-align:top}a{color:#A4161A}</style><h1>फ़ोटो साभार / Image credits</h1><p>Images from Wikimedia Commons (via Wikipedia). Licenses are shown per image.</p><table><tr><th>Deity</th><th>File</th><th>Author</th><th>License</th></tr>${rows}</table>`);
  console.log('credits.html बन गई।');
})();
