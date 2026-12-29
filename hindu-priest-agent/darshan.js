// लाइव दर्शन: मंदिर की सूची (data/darshan.json) और उसकी YouTube लाइव स्थिति। वीडियो हम न लेते हैं, न सहेजते हैं: ऐप में केवल YouTube का आधिकारिक प्लेयर (embed) चलता है।
// YOUTUBE_API_KEY हो तो हर मंदिर के चैनल का चालू लाइव वीडियो, उसकी embed-अनुमति और "बच्चों के लिए" स्थिति YouTube Data API से जाँची जाती है (नीतियों के अनुसार); न हो तो स्थिति "अज्ञात" रहती है।
'use strict';
const fs = require('fs'), path = require('path');
const FILE = process.env.DARSHAN_FILE || path.join(__dirname, 'data', 'darshan.json'), API = process.env.YT_API_BASE || 'https://www.googleapis.com/youtube/v3', TTL = 5 * 60000;
let cache = { mtime: 0, temples: [] }; const live = new Map();   // id -> {at, v}
function temples() {
  try { const st = fs.statSync(FILE); if (st.mtimeMs !== cache.mtime) { const j = JSON.parse(fs.readFileSync(FILE, 'utf8')); cache = { mtime: st.mtimeMs, temples: (j.temples || []).filter((t) => t && /^[a-z0-9-]{2,60}$/.test(t.id || '') && /^UC[\w-]{22}$/.test(t.channelId || '') && t.hi && t.en) }; } } catch (e) { /* फ़ाइल न हो तो खाली */ }
  return cache.temples;
}
const publicT = (t) => ({ id: t.id, channelId: t.channelId, hi: t.hi, en: t.en, place: t.place || {}, state: t.state || {}, deity: t.deity || '', timings: t.timings || '', schedule: t.schedule || null, channelUrl: 'https://www.youtube.com/channel/' + t.channelId, officialUrl: t.officialUrl || '', note: t.note || {}, imageCredit: t.imageCredit || '' });
const list = () => temples().map(publicT);
async function yt(pathq) { const r = await fetch(API + pathq + '&key=' + encodeURIComponent(process.env.YOUTUBE_API_KEY), { signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error('youtube ' + r.status); return r.json(); }
// चैनल का अभी चालू लाइव वीडियो। पहले uploads प्लेलिस्ट (UU...) के हाल के वीडियो और उनकी स्थिति (कुल 2 quota इकाइयाँ); न मिले तो, सीमित संख्या में, YouTube की खोज (eventType=live, 100 इकाइयाँ): कुछ चैनलों का चालू लाइव uploads में नहीं दिखता
const vinfo = (x) => ({ checked: true, live: true, videoId: x.id, title: x.snippet && x.snippet.title, embeddable: !!(x.status && x.status.embeddable), madeForKids: !!(x.status && x.status.madeForKids) });
const VFIELDS = '&fields=items(id,snippet(title,liveBroadcastContent),status(embeddable,madeForKids,privacyStatus))';
let searchLog = [];   // पिछले 24 घंटे की खोज-कॉल के समय: quota बचाने की सीमा
async function status(id) {
  const t = temples().find((x) => x.id === id); if (!t) return null;
  const c = live.get(id); if (c && Date.now() - c.at < TTL) return c.v;
  let v;
  if (!process.env.YOUTUBE_API_KEY) v = { checked: false, live: null, channelEmbed: true, via: 'nokey' };   // स्थिति अज्ञात: ब्राउज़र चैनल-embed आज़माएगा
  else {
    try {
      const pl = await yt('/playlistItems?part=contentDetails&maxResults=15&playlistId=UU' + t.channelId.slice(2) + '&fields=items(contentDetails(videoId))');
      const ids = (pl.items || []).map((i) => i.contentDetails && i.contentDetails.videoId).filter(Boolean);
      let hit = null;
      if (ids.length) { const vd = await yt('/videos?part=snippet,status' + '&id=' + ids.join(',') + VFIELDS); hit = (vd.items || []).find((x) => x.snippet && x.snippet.liveBroadcastContent === 'live'); }
      if (hit) v = Object.assign(vinfo(hit), { via: 'uploads', scanned: ids.length });
      else {
        const now = Date.now(); searchLog = searchLog.filter((x) => now - x < 86400000);
        if (searchLog.length < 50) {   // दिन में अधिकतम 50 खोज (5000 इकाइयाँ): YouTube की मुफ़्त सीमा 10,000 इकाइयाँ/दिन में बाकी जाँच (2 इकाइयाँ) भी समाएँ
          searchLog.push(now);
          const sr = await yt('/search?part=id&type=video&eventType=live&maxResults=3&channelId=' + encodeURIComponent(t.channelId) + '&fields=items(id(videoId))');
          const sid = (sr.items || []).map((i) => i.id && i.id.videoId).filter(Boolean);
          if (sid.length) { const vd = await yt('/videos?part=snippet,status&id=' + sid.join(',') + VFIELDS); const h2 = (vd.items || []).find((x) => x.snippet && x.snippet.liveBroadcastContent === 'live'); if (h2) v = Object.assign(vinfo(h2), { via: 'search' }); }
        }
        if (!v) v = { checked: true, live: false, via: 'none', scanned: ids.length };
      }
    } catch (e) { v = { checked: false, live: null, error: String(e.message).slice(0, 60), channelEmbed: true, via: 'error' }; }
  }
  live.set(id, { at: Date.now(), v }); return v;
}
module.exports = { list, status, temples };
