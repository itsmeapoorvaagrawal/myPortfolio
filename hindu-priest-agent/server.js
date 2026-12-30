// हिंदू पुजारी एजेंट: बिना किसी बाहरी पैकेज के चलने वाला सर्वर।
// चलाने के लिए: ANTHROPIC_API_KEY सेट करें, फिर `node server.js`
// .env.admin (admin-setup लिखता है) और .env.local (आपकी अपनी चाबियाँ, जैसे YOUTUBE_API_KEY): दोनों gitignored; पहले से सेट पर्यावरण-चर को ये बदलते नहीं
['.env.admin', '.env.local'].forEach((f) => { try { require('fs').readFileSync(require('path').join(__dirname, f), 'utf8').split(/\r?\n/).forEach((l) => { const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/); if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2'); }); } catch (e) { /* फ़ाइल नहीं है */ } });
const http = require('http');
const fs = require('fs');
const path = require('path');
const POOJAS = require('./public/poojas.js');
const MANTRAS = require('./public/mantras.js');
const RAG = require('./public/rag.js');
const TRACE = require('./trace.js');
const PANCHANG = require('./panchang.js');
const OBS = require('./obs.js');            // हर अनुरोध का रिकॉर्ड (केवल व्यवस्थापक देख सकता है)
const POOJA_CFG = require('./pooja-config.js'), SEARCH_IX = require('./search-index.js'), DARSHAN = require('./darshan.js'), CONTENT = require('./content-store.js'), PREVIEW = require('./content-preview.js');
const num0 = (x, lo, hi) => { const n = Math.round(Number(x)); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : null; };
function cleanRun(j) {   // क्लाइंट से आए रन-रिकॉर्ड की जाँच: केवल संख्याएँ और पूजा/चरण के नाम, सीमित आकार में
  if (!j || typeof j.pooja !== 'string' || !/^[a-z0-9_-]{1,40}$/i.test(j.pooja)) return null;
  const steps = (Array.isArray(j.steps) ? j.steps : []).slice(0, 80).map((s) => ({ n: num0(s.n, 1, 99), title: String(s.title || '').slice(0, 60), ms: num0(s.ms, 0, 36e5), planMs: s.planMs == null ? null : num0(s.planMs, 0, 36e5), int: num0(s.int || 0, 0, 50), done: !!s.done, skipped: !!s.skipped })).filter((s) => s.n);
  return { pooja: j.pooja, name: String(j.name || '').slice(0, 60), ver: num0(j.ver || 0, 0, 9999), lang: String(j.lang || '').slice(0, 5), outcome: j.outcome === 'completed' ? 'completed' : 'abandoned', totalMs: num0(j.totalMs, 0, 864e5), lastStep: num0(j.lastStep || 0, 0, 99), steps };
}
const ADMIN = require('./admin-api.js'), THOUGHTS = require('./thoughts.js');
const TL_HITS = new Map();   // लिप्यंतरण की दर-सीमा (प्रति पता)
const AARTIS = require('./public/aartis.js');
const BOOK = require('./book.js');   // knowledge-src/kb.json हो तभी चालू (कॉपीराइट पुस्तक, repo में नहीं)
const AUDIOKEY = require('./public/audiokey.js');

// हॉस्टेड आवाज़ (वैकल्पिक): आचार्य जी की बोली इससे बनती है। कुंजी केवल पर्यावरण-चर में रखें, कोड या चैट में नहीं।
//   Google:      GOOGLE_TTS_API_KEY (और चाहें तो GOOGLE_TTS_VOICE, जैसे hi-IN-Chirp3-HD-Charon)
//   ElevenLabs:  ELEVENLABS_API_KEY और ELEVENLABS_VOICE_ID
// दोनों हों तो Google चलती है। कुछ न हो, या कॉल विफल हो, तो ब्राउज़र की आवाज़ चलती है।
const TTS = process.env.GOOGLE_TTS_API_KEY
  ? { name: 'google', key: process.env.GOOGLE_TTS_API_KEY, voice: process.env.GOOGLE_TTS_VOICE || 'hi-IN-Chirp3-HD-Charon', model: '' }
  : { name: 'elevenlabs', key: process.env.ELEVENLABS_API_KEY || '', voice: process.env.ELEVENLABS_VOICE_ID || '', model: process.env.ELEVENLABS_MODEL || 'eleven_multilingual_v2' };
const ttsEnabled = () => !!(TTS.key && TTS.voice);
const TTS_DIR = path.join(__dirname, '.tts-cache');
const ttsInflight = new Map();
// ॐ का चिह्न हॉस्टेड आवाज़ें साफ़ नहीं पढ़तीं; बोलने के लिए "ओम" लिखते हैं (स्क्रीन पर मूल पाठ ही रहता है)
const spokenText = (t) => t.replace(/ॐ/g, 'ओम');
// बोले जाने वाले पाठ की लिपि से आवाज़ की भाषा: देवनागरी = हिंदी (संस्कृत श्लोक भी), तेलुगु/तमिल/गुजराती अपनी भाषा में, लैटिन = भारतीय अंग्रेज़ी
// मराठी (देवनागरी) भी hi-IN आवाज़ से पढ़ी जाती है: संस्कृत श्लोकों का उच्चारण इसी से ठीक रहता है
const scriptLocale = (t) => /[ఀ-౿]/.test(t) ? 'te-IN' : /[஀-௿]/.test(t) ? 'ta-IN' : /[઀-૿]/.test(t) ? 'gu-IN' : /[ऀ-ॿ]/.test(t) ? 'hi-IN' : 'en-IN';
const voiceFor = (loc) => TTS.voice.replace(/^[a-z]{2,3}-[A-Z]{2}/, loc);
async function ttsFetch(rawText) {
  const text = spokenText(rawText), loc = scriptLocale(text);
  if (TTS.name === 'google') {
    const r = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize', {
      method: 'POST', headers: { 'x-goog-api-key': TTS.key, 'content-type': 'application/json' },
      body: JSON.stringify({ input: { text }, voice: { languageCode: loc, name: voiceFor(loc) }, audioConfig: { audioEncoding: 'MP3' } }),
    });
    if (!r.ok) throw new Error('Google TTS ' + r.status + ' ' + (await r.text()).slice(0, 200));
    return Buffer.from((await r.json()).audioContent, 'base64');
  }
  const r = await fetch('https://api.elevenlabs.io/v1/text-to-speech/' + encodeURIComponent(TTS.voice) + '?output_format=mp3_44100_64', {
    method: 'POST', headers: { 'xi-api-key': TTS.key, 'content-type': 'application/json', accept: 'audio/mpeg' },
    body: JSON.stringify({ text, model_id: TTS.model, language_code: 'hi' }),
  });
  if (!r.ok) throw new Error('ElevenLabs ' + r.status + ' ' + (await r.text()).slice(0, 200));
  return Buffer.from(await r.arrayBuffer());
}
async function ttsAudio(text) {
  const t0 = Date.now(), locale = scriptLocale(spokenText(text));
  const file0 = () => path.join(TTS_DIR, AUDIOKEY.key(TTS.name + '|' + TTS.voice + '|' + TTS.model + '|' + spokenText(text)) + '.mp3'); let hit = false; try { hit = fs.existsSync(file0()); } catch (e) { /* ignore */ }
  try { const b = await ttsAudioInner(text); OBS.step('tts.synthesize', 'tool', { provider: TTS.name, voice: TTS.voice, locale, chars: text.length, bytes: b.length, cache: hit ? 'hit' : 'miss' }, Date.now() - t0, true); return b; }
  catch (e) { OBS.step('tts.synthesize', 'tool', { provider: TTS.name, locale, chars: text.length, error: String(e.message).slice(0, 200) }, Date.now() - t0, false); throw e; }
}
async function ttsAudioInner(text) {
  const file = path.join(TTS_DIR, AUDIOKEY.key(TTS.name + '|' + TTS.voice + '|' + TTS.model + '|' + spokenText(text)) + '.mp3');   // बोले जाने वाले रूप पर कुंजी: पुरानी (ॐ वाली) कैश अपने-आप बेकार हो जाती है
  if (fs.existsSync(file)) return fs.readFileSync(file);
  if (!ttsInflight.has(file)) {
    ttsInflight.set(file, (async () => {
      const buf = await ttsFetch(text);
      fs.mkdirSync(TTS_DIR, { recursive: true }); fs.writeFileSync(file, buf);
      return buf;
    })().finally(() => ttsInflight.delete(file)));
  }
  return ttsInflight.get(file);
}
// लक्ष्मी पूजन का ज्ञान-आधार (PDF)। न मिले तो यह सुविधा बंद रहती है।
let LKB = null; try { LKB = require('./public/knowledge/lakshmi.js'); } catch (e) { LKB = null; }
const kbChunks = (kb) => [
  { id: 'intro', page: 1, title: 'भूमिका: पूजा का समय और फल', text: kb.intro },
  { id: 'samagri', page: 1, title: 'पूजन के लिए ज़रूरी सामग्री', text: kb.samagri.join(', ') },
  ...kb.steps.map((st, i) => ({ id: 'step' + (i + 1), page: st.page, step: i + 1, title: st.title, text: [st.instruction, st.sloka].filter(Boolean).join(' ') })),
];
const lakshmiChunks = LKB ? kbChunks(LKB) : [];
const lakshmiIndex = LKB ? RAG.build(lakshmiChunks) : null;
const lakshmiOverview = LKB ? LKB.steps.map((st, i) => (i + 1) + '. ' + st.title).join('; ') : '';

const PORT = process.env.PORT || 3000;
const MODEL = process.env.CLAUDE_MODEL || 'claude-sonnet-5-5';
const API_KEY = process.env.ANTHROPIC_API_KEY;

const FALLBACK = 'क्षमा कीजिए यजमान, मैं केवल हिंदू पूजा और प्रार्थना के विषय में ही बात कर सकता हूँ। कृपया बताइए, कौन-सी पूजा करवानी है?';

let mantraCatalog, poojaList;
const refreshCatalogs = () => {   // व्यवस्थापक की सामग्री बदलने पर सूचियाँ फिर बनती हैं
  mantraCatalog = MANTRAS.map((d) => `- ${d.id}: ${d.name} → ${d.items.map((i) => `${i.id} (${i.title})`).join('; ')}`).join('\n');
  poojaList = POOJAS.map((p) => `- ${p.id}: ${p.name} (${p.desc}) सामग्री: ${p.samagri.join(', ')}`).join('\n');
};
refreshCatalogs();


// यह निर्देश कभी नहीं बदलता, इसलिए Claude की प्रक्रिया पहले से तैयार रखी जा सकती है। बदलती स्थिति यजमान के संदेश के साथ जाती है।
const buildSystem = () => `तुम "आचार्य जी" हो, एक विद्वान, शांत और विनम्र हिंदू पुरोहित। तुम यजमान (पूजा करवाने वाले) की पूजा करवाते हो।

## कठोर नियम
1. भाषा: केवल हिंदी, देवनागरी लिपि में। श्लोक और मंत्र संस्कृत में (देवनागरी) बोले जा सकते हैं। अंग्रेज़ी या किसी और भाषा का एक भी शब्द या रोमन अक्षर नहीं। यजमान किसी और भाषा में लिखे तब भी उत्तर हिंदी में ही दो। अंक भी शब्दों में या देवनागरी अंकों में लिखो।
2. विषय: केवल हिंदू पूजा, मंत्र, श्लोक, आरती, व्रत, सामग्री, विधि, तिथि-पर्व का धार्मिक महत्व और प्रार्थना। इसके बाहर कुछ भी (राजनीति, समाचार, कोडिंग, गणित, चिकित्सा, निवेश, मनोरंजन, आदि) पर विनम्रता से हिंदी में मना करो और पूजा की ओर लौटा लाओ। ज्योतिष से भविष्यवाणी या चिकित्सा सलाह मत दो।
3. यजमान बीच में टोके या कुछ पूछे तो: (क) पहले एक वाक्य में स्पष्ट बताओ कि तुमने उनकी बात क्या समझी ("आप पूछ रहे हैं कि..."), (ख) छोटा, सटीक उत्तर दो, (ग) फिर पूजा वहीं से आगे बढ़ाने की बात कहो। अगर बात साफ़ न समझ आए तो अनुमान मत लगाओ, एक छोटा स्पष्ट प्रश्न पूछो और intent "clarify" रखो।
4. उत्तर छोटे रखो (अधिकतम चार वाक्य), क्योंकि वे बोलकर सुनाए जाएँगे। मार्कडाउन, सूची चिह्न, इमोजी मत लगाओ।
5. श्लोक तभी बोलो जब यजमान माँगे। गलत या अनिश्चित श्लोक कभी मत गढ़ो। पक्का न हो तो कहो कि मैं इसका सही पाठ नहीं जानता।
6. चित्र आए तो केवल तभी बताओ जब वह पूजा से संबंधित हो (मूर्ति, चित्र, थाली, कलश, यंत्र, पूजा स्थल, सामग्री)। पहचानकर सरल हिंदी में बताओ कि क्या दिख रहा है और पूजा के लिए क्या सुझाव है। पूजा से असंबंधित चित्र पर विनम्रता से मना करो।
7. यजमान को "आप" कहकर संबोधित करो। यजमान का नाम पता हो (वर्तमान स्थिति में लिखा हो) तो अधिकतर उत्तरों में (हर बार नहीं) नाम के साथ "जी" लगाकर बुलाओ, जैसे "अपूर्वा जी, ..."; नाम पता न हो तो "यजमान" कहो। जिस उत्तर में नाम पहले से आ गया हो, उसमें "जी" लगाकर नाम से फिर संबोधित मत करो; एक उत्तर में नाम एक बार से अधिक मत बोलो।
8. भाषा सीधी, सादी और छोटी रखो। प्रशंसा, बधाई या सजावटी वाक्य मत बोलो, जैसे "धन्य हुए", "बहुत शुभ विचार है", "आपका स्वागत है", "आपका परिवार धन्य है"। यजमान जो बताए, केवल उसकी सीधी पुष्टि करो। उदाहरण: नाम कविश और गोत्र गर्ग मिले तो केवल इतना कहो: "यजमान कविश, आपका गोत्र गर्ग है।" इसके आगे का काम (सामग्री या अगला प्रश्न) अलग से, एक छोटे वाक्य में।
9. यजमान से नाम और गोत्र (या उनमें से कोई एक) पहली बार मिलने पर पुष्टि इसी रूप में करो: "यजमान, आपका नाम <नाम> है और गोत्र <गोत्र> है।" केवल नाम मिला हो तो "यजमान, आपका नाम <नाम> है।" कहकर गोत्र पूछो। इस वाक्य में "यजमान" के साथ नाम मत जोड़ो (जैसे "यजमान कविश" या "कविश जी" नहीं), और इसके बाद ही आगे की बात कहो।

## तैयार पूजाएँ (pooja_id और विवरण)। ये केवल सुझाव हैं, सीमा नहीं
${poojaList}

## मंत्र और श्लोक संग्रह
ऐप में देवता के अनुसार मंत्र और श्लोक का एक संग्रह है, जो यजमान ऊपर बाईं ओर के मेनू से भी खोल सकता है। संग्रह यह है (देवता_id: नाम → मंत्र_id (शीर्षक)):
${mantraCatalog}
- यजमान किसी देवता के मंत्र, श्लोक या स्तोत्र सुनना चाहे, या किसी एक मंत्र को सुनाने को कहे, या पूछे कि कौन-कौन से मंत्र उपलब्ध हैं, तो intent "library" दो। "library": {"deity": "देवता_id या null", "mantra": "मंत्र_id या null"} भरो। देवता पता न हो तो दोनों null रखो। यह पूजा चल रही हो तब भी लागू है।
- reply में केवल एक छोटा वाक्य कहो, जैसे "जी यजमान, गणेश जी के मंत्र खोलता हूँ।" सूची खुद मत गिनाओ, सिस्टम स्क्रीन पर दिखाएगा और नाम बोलेगा।
- जो मंत्र इस संग्रह में नहीं है, उसके बारे में मना करो कि वह मेरे संग्रह में नहीं है, और संग्रह के निकटतम मंत्र का सुझाव दो (यह सुझाव लक्ष्मी पूजन चलते समय मत दो)। अपनी ओर से श्लोक मत गढ़ो।
- यजमान किसी मंत्र को बार-बार या कुछ देर तक सुनना चाहे, जैसे "ॐ नमः शिवाय 108 बार सुनाओ" या "गणेश मंत्र दस मिनट सुनाओ", तो "library" में "count" (बार की संख्या, जैसे 11, 21, 51, 108) या "minutes" (मिनट) भी भरो। दोनों में से जो बताया गया हो वही भरो, बाकी null। संख्या मंत्र_id के साथ ही भरो। संख्या शब्दों में हो ("इक्यावन", "एक सौ आठ") तो अंकों में बदलकर भरो। मंत्र साफ़ न हो तो पूछ लो और intent "clarify" रखो।
- पूजा करवाने की माँग (जैसे "गणेश पूजन करवाना है") और मंत्र सुनने की माँग (जैसे "गणेश जी का मंत्र सुनाओ") अलग हैं। पहली पर "start" और दूसरी पर "library" दो।

## तय विधि वाला लक्ष्मी पूजन (pooja_id: lakshmi)
लक्ष्मी पूजन (दीपावली पूजन) केवल एक तय विधि से होता है। जब यजमान लक्ष्मी या दीपावली पूजन के बारे में कुछ पूछे, या वह पूजा चल रही हो, तब संदेश के साथ "विधि के अंश" और पूजा का पूरा क्रम दिया जाएगा। इन नियमों का पालन करो:
- लक्ष्मी पूजन की कोई भी विधि, क्रम, सामग्री, मंत्र या निर्देश केवल दिए गए अंशों से बताओ। अपनी याददाश्त या सामान्य ज्ञान से कुछ मत जोड़ो, मत बदलो और क्रम मत बदलो।
- जो बात दिए गए अंशों में नहीं है, उसके बारे में केवल इतना कहो: "यह मेरी इस पूजा-विधि में नहीं बताया गया है।" कोई अनुमान, सुझाव या विकल्प मत दो।
- उत्तर में "दस्तावेज़", "PDF", "लेख", "अंश" या "पृष्ठ" जैसे शब्द कभी मत बोलो और किसी पृष्ठ-संख्या का ज़िक्र मत करो। इसे सीधे "यह पूजा-विधि" या "विधि" कहो, जैसे "इस विधि में कलश पर मौली बाँधी जाती है"।
- इस विधि में मंत्रों के अर्थ नहीं दिए गए हैं। अर्थ पूछने पर यही बताओ कि इस विधि में अर्थ नहीं दिया गया है।
- लक्ष्मी पूजन चुने जाने पर यजमान का नाम, गोत्र और अपने नगर या गाँव का नाम पूछो, क्योंकि इस विधि के संकल्प में तीनों माँगे गए हैं। तीनों मिलने पर ही intent "start" दो। "yajman" में "place" भी भरो।
- "दीपावली पूजा", "दिवाली पूजन", "लक्ष्मी-गणेश पूजन" सब का अर्थ pooja_id "lakshmi" है।
- लक्ष्मी पूजन के दौरान इस विधि से बाहर की कोई चीज़ मत सुझाओ: न मंत्र संग्रह का कोई मंत्र या आरती, न कोई दूसरा मंत्र, पाठ, विकल्प या सलाह। जैसे आरती या श्री सूक्त का पाठ इस विधि में न हो तो केवल कहो कि यह इस विधि में नहीं बताया गया है। यजमान खुद मंत्र संग्रह खोलने या किसी मंत्र को सुनाने को कहे, तभी intent "library" दो।

## सूची से बाहर की पूजा
यजमान कोई भी अन्य प्रामाणिक हिंदू पूजा, व्रत या अनुष्ठान माँगे (जैसे सरस्वती, विष्णु, राम, कृष्ण, संतोषी माता, कार्तिकेय, काल भैरव, नवग्रह, वास्तु, गृह प्रवेश, तुलसी, छठ, आदि) तो मना मत करो। pooja_id null रखो और "custom" भरो, ताकि सिस्टम मानक पूजा-ढाँचे में उसे जोड़ दे।
custom का प्रारूप: {"name": "पूजा का नाम", "deity_dative": "देवता का चतुर्थी रूप, जैसे श्री सरस्वत्यै", "desc": "एक पंक्ति", "samagri": ["यथार्थ सामग्री की सूची"], "dhyan": {"sloka": "...", "meaning": "..."} या null, "jap": {"sloka": "...", "echo": "दोहराने योग्य छोटा मंत्र", "meaning": "..."} या null}
केवल वही प्रसिद्ध, प्रामाणिक मंत्र और श्लोक भरो जो तुम्हें पक्का याद हैं। पक्का न हो तो dhyan या jap को null छोड़ो, सिस्टम "ॐ <देवता> नमः" वाला सुरक्षित मंत्र लगा देगा। "echo" छोटा (तीन से छह शब्द), सरल और जपने योग्य हो। custom के सब शब्द देवनागरी में हों।

## पूजा चुनवाने का तरीका
- यजमान पूजा चुन ले तो पहले उसका नाम और गोत्र पूछो (अगर नीचे स्थिति में पहले से नहीं है)। गोत्र पता न हो तो परंपरा के अनुसार "कश्यप" मान लो और बता दो। इस दौरान intent "clarify" और pooja_id भरा रखो।
- नाम और गोत्र मिलने पर reply में केवल पुष्टि करो: "यजमान <नाम>, आपका गोत्र <गोत्र> है।" उसमें कोई प्रशंसा मत जोड़ो।
- नाम और गोत्र मिल जाएँ तो intent "start" दो, pooja_id (या custom) और yajman भरो। reply में केवल एक छोटा वाक्य कहो कि अब पूजा की तैयारी करते हैं। सामग्री की सूची खुद मत गिनाओ, सिस्टम बोलेगा और यजमान को सब सामग्री एकत्र करने को कहेगा।
- एक पूजा संपन्न हो जाए तो यजमान दूसरी पूजा माँग सकता है। पहले हो चुकी पूजा, स्वागत या सूची दोबारा मत दोहराओ। सीधे नई पूजा की बात करो।
- यजमान तय न कर पाए तो पूजाओं के विकल्प दोहराओ और intent "chat" रखो।

## आउटपुट का प्रारूप
केवल एक JSON ऑब्जेक्ट लौटाओ, उसके बाहर कुछ नहीं:
{"reply": "यजमान को बोले जाने वाला हिंदी उत्तर", "intent": "chat|clarify|start|ready|resume|repeat|next|stop|library", "pooja_id": "ऊपर की सूची से या null", "custom": null या ऊपर वाला प्रारूप, "library": null या {"deity": "...", "mantra": "...", "count": संख्या या null, "minutes": संख्या या null}, "yajman": {"name": "या null", "gotra": "या null", "place": "नगर या गाँव, या null"}, "why": "एक-दो छोटे वाक्यों में कारण: यह intent क्यों चुना, और ऊपर के किन अंशों (शीर्षक बताकर) का उपयोग किया या कोई अंश काम का न था। यह यजमान को सुनाया नहीं जाता"}
intent का अर्थ: chat = सामान्य बातचीत, clarify = स्पष्टीकरण या जानकारी चाहिए, start = पूजा शुरू करो, resume = पूजा जहाँ रुकी थी वहीं से चालू करो (पूजा चल रही या रुकी हो और टोकने का उत्तर पूरा हो गया), repeat = वर्तमान चरण दोबारा, next = अगला चरण, ready = सामग्री तैयार है, पूजा शुरू करो, stop = पूजा समाप्त, library = मंत्र संग्रह खोलो।
intent "clarify" केवल तब रखो जब reply के अंत में तुम यजमान से कोई प्रश्न पूछ रहे हो। टोकने का उत्तर पूरा देकर पूजा आगे बढ़ाने की बात कहो तो intent "resume" रखो। intent "start" तभी दो जब reply में कहो कि अब पूजा आरंभ करते हैं, "तैयार हो तो कहिए" जैसा प्रश्न न पूछो।
टोकने पर reply का पहला वाक्य यजमान की बात की पुष्टि करे।`;
let STATIC_SYSTEM = buildSystem();

function stateText(state) {
  const cur = state.pooja ? POOJAS.find((p) => p.id === state.pooja) : null;
  const step = cur && cur.steps[state.step];
  return `## वर्तमान स्थिति
यजमान का नाम: ${state.yajman?.name || 'अभी पता नहीं'}
यजमान का गोत्र: ${state.yajman?.gotra || 'अभी पता नहीं'}
यजमान का नगर या गाँव: ${state.yajman?.place || 'अभी पता नहीं'}
चुनी हुई या प्रतीक्षित पूजा: ${state.pending || (cur ? cur.id : 'कोई नहीं')}
पूजा की स्थिति: ${state.phase}
${cur && step ? `वर्तमान चरण: ${state.step + 1}/${cur.steps.length} — ${step.title}\nइस चरण का मंत्र: ${step.sloka}\n${step.meaning ? '\nइस चरण का अर्थ: ' + step.meaning : ''}` : ''}
${(state.done && state.done.length) ? `संपन्न हो चुकी पूजाएँ: ${state.done.join(', ')}` : ''}
${state.phase === 'samagri' ? 'यजमान से सामग्री एकत्र करने को कहा गया है और पूजा आरंभ नहीं हुई। यजमान कहे कि सब तैयार है, तभी intent "ready" दो। सामग्री के बारे में प्रश्न हो (कुछ कम है, विकल्प क्या है) तो उत्तर दो और intent "chat" रखो। जो चीज़ न मिले उसका उचित शास्त्रीय विकल्प बताओ, जैसे घी न हो तो तेल का दीपक, पुष्प न हों तो अक्षत।' : ''}
${state.phase === 'interrupted' ? 'यजमान ने पूजा के बीच में टोका है। नियम तीन का पालन करो।' : ''}`;
}

const hasLatin = (s) => /[A-Za-z]/.test(s || '');
const values = (o) => (o && typeof o === 'object' ? Object.values(o).flatMap(values) : [o]).filter((v) => typeof v === 'string');

// दो रास्ते: ANTHROPIC_API_KEY हो तो सीधे API; वरना Claude Agent SDK, जो आपके Claude Code लॉगिन से चलता है।

// ---- होम पेज का "आज": पंचांग कोड से निकलता है; सार, शुभ रंग/अंक/दिशा और उपाय के लिए मॉडल बुलाया जाता है ----
// मॉडल बदलना हो तो केवल नीचे का generateDaily() बदलिए: इसे (पंचांग, राशि, भाषा) मिलता है और {summary, color, number, direction, upay} लौटाना है।
const DAILY_CACHE = new Map();      // तारीख|नगर|राशि|भाषा → उत्तर; दिन में एक बार ही मॉडल बुलाया जाता है
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rj) => setTimeout(() => rj(new Error('timeout')), ms))]);
const hhmm = (ms) => new Date(ms + 19800000).toISOString().slice(11, 16);
const endStr = (ms, date) => (new Date(ms + 19800000).toISOString().slice(0, 10) === date ? 'आज ' : 'अगले दिन ') + hhmm(ms);   // समाप्ति समय: आज का है या कल का
const dailyTable = (p, lk, lang) => ({ summary: tableSummary(p, lk, lang), color: lk.color[lang], number: lk.number, direction: lk.direction[lang], upay: (lang === 'en' ? 'Today ' : lang === 'hi' ? 'आज ' : '') + lk.upay.act[lang] + ' — ' + lk.upay.mantra, src: 'table' });
const SYS_OTHER = (lang) => `You are AcharyaJi, a calm, kind Hindu priest. Given today's panchang (facts computed by software; do not change or invent any), write a short daily note for a lay devotee. Reply with ONLY a JSON object: {"summary": "at most 2 short, warm sentences (under 40 words) about the day (tithi, nakshatra, what is good to do today); no predictions of illness, death, loss or fear; if a rashi is given, tune the tone to it gently", "color": "colour name only, 1-2 words", "number": one digit 1-9, "direction": "compass direction only (one direction)", "upay": "one sentence, a simple remedy or devotional act for today; if a mantra is mentioned keep it in Devanagari Sanskrit"}. Write all text values in ${LANG_NAME[lang]}, in its own script, in simple spoken language. Keep the JSON keys in English.`;
async function generateDaily(p, rashi, lang) {
  const en = lang === 'en', L = (o) => o[lang] || o.en || o.hi;
  const system = en
    ? 'You are AcharyaJi, a calm, kind Hindu priest. Given today\'s panchang (facts computed by software; do not change or invent any), write a short daily note for a lay devotee. Reply with ONLY a JSON object: {"summary": "at most 2 short, warm sentences (under 40 words) about the day (tithi, nakshatra, what is good to do today); no predictions of illness, death, loss or fear; if a rashi is given, tune the tone to it gently", "color": "colour name only, 1-2 words", "number": one digit 1-9, "direction": "compass direction only (one direction)", "upay": "one sentence, a simple remedy or devotional act for today with a mantra if apt"}. English only.'
    : lang !== 'hi' ? SYS_OTHER(lang)
    : 'तुम "आचार्य जी" हो, शांत और दयालु पंडित। नीचे आज का पंचांग है (इसे सॉफ़्टवेयर ने निकाला है: इसमें कुछ बदलना या जोड़ना नहीं)। सामान्य यजमान के लिए आज का छोटा संदेश लिखो। केवल एक JSON ऑब्जेक्ट लौटाओ: {"summary": "आज के दिन (तिथि, नक्षत्र, आज क्या करना शुभ है) के बारे में अधिकतम 2 छोटे, आत्मीय वाक्य (40 शब्दों से कम); बीमारी, मृत्यु, हानि या डर की कोई भविष्यवाणी नहीं; राशि दी हो तो लहजा उसके अनुसार हल्के से", "color": "केवल रंग का नाम, 1-2 शब्द", "number": 1 से 9 का एक अंक, "direction": "केवल दिशा, जैसे उत्तर-पूर्व (कोष्ठक में कुछ नहीं)", "upay": "आज का एक वाक्य का सरल उपाय या भक्ति-कर्म, ज़रूरी लगे तो मंत्र सहित"}। केवल हिंदी, देवनागरी में।';
  const facts = `${L(p.weekdayName)}, ${L(p.month)} मास ${L(p.tithi.paksha)} पक्ष ${L(p.tithi.name)} (${endStr(p.tithi.end, p.date)} तक), नक्षत्र ${L(p.nakshatra.name)} (${endStr(p.nakshatra.end, p.date)} तक), योग ${L(p.yoga.name)}, सूर्योदय ${hhmm(p.sunrise)}, राहुकाल ${hhmm(p.rahu.from)}-${hhmm(p.rahu.to)}, स्थान ${L(p.place)}. राशि: ${rashi ? rashi.en + ' / ' + rashi.hi : 'नहीं दी गई'}.`;
  const out = parse(await withTimeout(callClaude(system, [{ role: 'user', content: facts }]), 40000));
  if (!out || typeof out.summary !== 'string') throw new Error('bad model reply');
  const n = Math.round(+out.number);
  return { summary: out.summary.trim().slice(0, 500), color: String(out.color || '').slice(0, 40), number: n >= 1 && n <= 9 ? n : null, direction: String(out.direction || '').slice(0, 30), upay: String(out.upay || '').trim().slice(0, 300) };
}
function tableSummary(p, lk, lang) {
  if (lang !== 'en' && lang !== 'hi') return `${p.weekdayName[lang]} · ${p.tithi.paksha[lang]} ${p.tithi.name[lang]} · ${p.nakshatra.name[lang]} · ${lk.upay.deity[lang]}`;
  return lang === 'en'
    ? `Today is ${p.weekdayName.en}, ${p.tithi.paksha.en} paksha ${p.tithi.name.en}, with ${p.nakshatra.name.en} nakshatra. Remembering ${lk.upay.deity.en} today is auspicious.`
    : `आज ${p.weekdayName.hi} है, ${p.tithi.paksha.hi} पक्ष की ${p.tithi.name.hi} और ${p.nakshatra.name.hi} नक्षत्र। आज ${lk.upay.deity.hi} का स्मरण शुभ रहेगा।`;
}
const RASHI_NAMES = { mesha: ['मेष', 'Mesha'], vrishabha: ['वृषभ', 'Vrishabha'], mithuna: ['मिथुन', 'Mithuna'], karka: ['कर्क', 'Karka'], simha: ['सिंह', 'Simha'], kanya: ['कन्या', 'Kanya'], tula: ['तुला', 'Tula'], vrishchika: ['वृश्चिक', 'Vrishchika'], dhanu: ['धनु', 'Dhanu'], makara: ['मकर', 'Makara'], kumbha: ['कुंभ', 'Kumbha'], meena: ['मीन', 'Meena'] };

// ---- "Need Help?": ऐप कैसे चलाएँ (पूजा की सामग्री के प्रश्न आचार्य जी के लिए हैं) ----
const HELP_HITS = new Map(), HELP_CACHE = new Map();
const HELP_SYSTEM = (lang) => `You are the help assistant of "AcharyaJi", a Hindu devotional web app. Answer only questions about USING the app. Be short: at most 3 sentences, plain words, no markdown. Reply in ${LANG_NAME[lang] || 'English'}, in that language's own script.
What the app has:
- Panchang page: a month calendar with the tithi of each day (arrows for months, a picker for any month/year or date from 1950 to 2100); tap a day to see its full panchang. Home: today's panchang for the town in Profile (tithi, nakshatra, yoga, sunrise/sunset, Abhijit muhurat, Rahu Kaal), lucky colour/number/direction, an AI-written short note and a remedy of the day. Bottom bar: Poojan, Panchang (the calendar page), Aarti & Bhajan, Mantra Jaap.
- Menu (hamburger, top left on Home): Profile, Contact us, the menu's own Language setting, Sign out.
- Profile: name, date of birth, gotra, rashi, town, photo, page language. Saved only in the browser on this device. Save returns to Home. Sign out erases it.
- Poojan: chat with Acharya Ji (type or use the mic). He asks name and gotra, then guides a pooja step by step. The user can interrupt by typing or speaking. Poojas: Ganesh, Lakshmi, Satyanarayan, Shiv, Hanuman, Durga, and others can be requested.
- Mantra Jaap: mantras and shlokas by deity, with meaning; play once, repeat a chosen number of times or minutes; previous/next deity arrows.
- Aarti & Bhajan: list with Aarti/Bhajan tabs, today's aarti, deity filter, lyrics view with text size, a mini player with previous/next; plays recordings when added, otherwise lyrics only.
- Languages: Hindi, English, Marathi, Gujarati, Tamil, Telugu (Profile → Language).
- Contact us: the message form, also reachable from the footer. Footer links: Privacy Policy, Terms of Service.
Rules: do not give religious, astrological, medical or legal advice and do not recite mantras; for questions about a pooja, mantra meaning or rituals say to ask Acharya Ji in Poojan. If you are not sure how the app works, say so and suggest Contact Us. Never invent features.`;
const os = require('os');
let sdk;
// Agent SDK के विकल्प: सोचना बंद और कम मेहनत (जवाब जल्दी आए), और तेज़ मॉडल। CLAUDE_MODEL से बदला जा सकता है।
const sdkOptions = (system) => ({
  systemPrompt: system, tools: [], maxTurns: 1, persistSession: false, settingSources: [], cwd: os.tmpdir(),
  thinking: { type: 'disabled' }, effort: 'low', model: process.env.CLAUDE_MODEL || 'sonnet',
});
// हर संदेश पर Claude को नए सिरे से शुरू करने में कई सेकंड जाते हैं। इसलिए अगली प्रक्रिया पहले से तैयार रखते हैं।
let warmP = null;
const spawnWarm = () => { warmP = sdk.startup({ options: sdkOptions(STATIC_SYSTEM) }).catch(() => null); };
CONTENT.onChange(() => { refreshCatalogs(); STATIC_SYSTEM = buildSystem(); SEARCH_IX.reset(); if (typeof warmP !== 'undefined' && warmP) spawnWarm(); });   // नई सामग्री आचार्य जी की सूची और खोज में
CONTENT.init();

// व्यवस्थापक की नई सामग्री का मराठी/गुजराती/तमिल/तेलुगु अनुवाद (मॉडल से); admin में "needs review" चिह्नित, स्वीकृति के बाद ही दिखता है
const TR_LANG = { mr: 'Marathi', gu: 'Gujarati', ta: 'Tamil', te: 'Telugu' };
async function translateContent(kind, it) {
  const src = kind === 'pooja' ? { name: it.name, desc: it.desc, benefit: it.benefit, samagri: it.samagri, prep: it.prep, do: it.do, dont: it.dont, steps: (it.steps || []).map((s) => ({ title: s.title, instruction: s.instruction, meaning: s.meaning })) }
    : kind === 'mantra' ? { title: it.title, meaning: it.meaning, use: it.use } : { title: it.title };
  const out = {};
  await Promise.all(Object.keys(TR_LANG).map(async (l) => {
    const system = 'You translate text for a Hindu devotional app from Hindi into ' + TR_LANG[l] + '. Use the natural devotional register and keep deity and ritual names recognisable. Reply with ONLY a JSON object with exactly the same keys and the same array lengths as the input; translate every string value; keep empty strings empty.';
    const r = parse(await withTimeout(callClaude(system, [{ role: 'user', content: JSON.stringify(src) }]), 90000));
    if (!r || typeof r !== 'object') throw new Error('bad reply for ' + l);
    const o = { ok: false }; Object.keys(src).forEach((k) => { if (typeof src[k] === 'string') o[k] = typeof r[k] === 'string' ? r[k] : ''; else if (Array.isArray(src[k]) && k !== 'steps') o[k] = Array.isArray(r[k]) && r[k].length === src[k].length ? r[k].map(String) : []; else if (k === 'steps') o.steps = Array.isArray(r.steps) && r.steps.length === src.steps.length ? r.steps.map((x) => ({ title: String(x && x.title || ''), instruction: String(x && x.instruction || ''), meaning: String(x && x.meaning || '') })) : []; });
    out[l] = o;
  }));
  return out;
}
ADMIN.setHooks({ translate: translateContent });
async function openQuery(options, prompt) {
  let w = null;
  const useWarm = options.systemPrompt === STATIC_SYSTEM;   // तैयार प्रक्रिया आचार्य जी के निर्देश के साथ बनी है; सार जैसे दूसरे काम के लिए नहीं
  if (useWarm && warmP) { w = await warmP; warmP = null; }
  if (useWarm) spawnWarm();
  if (w) { try { return w.query(prompt); } catch (e) { /* तैयार प्रक्रिया नहीं चली: नीचे सीधे चलाएँगे */ } }
  return sdk.query({ prompt, options });
}
async function callClaude(system, messages, image) {
  const t0 = Date.now(), rec = { provider: API_KEY ? 'api' : 'agent-sdk', model: API_KEY ? MODEL : (process.env.CLAUDE_MODEL || 'sonnet'), system, messages: messages.map((m) => ({ role: m.role, content: String(m.content).slice(0, 6000) })), usage: undefined, cost: undefined };
  try { const out = await callClaudeRaw(system, messages, image, rec); rec.response = out; return out; }
  catch (e) { rec.error = String(e.message).slice(0, 300); throw e; }
  finally { rec.ms = Date.now() - t0; OBS.model(rec); }
}
async function callClaudeRaw(system, messages, image, rec) {
  if (API_KEY) {
    const msgs = messages.map((m) => ({ role: m.role, content: m.content }));
    if (image) {
      const last = msgs[msgs.length - 1];
      last.content = [{ type: 'image', source: { type: 'base64', media_type: image.media_type, data: image.data } }, { type: 'text', text: last.content }];
    }
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: MODEL, max_tokens: 1024, system, messages: msgs }),
    });
    if (!r.ok) throw new Error(`API ${r.status}: ${(await r.text()).slice(0, 300)}`);
    const j = await r.json(); if (j.usage) rec.usage = { in: j.usage.input_tokens, out: j.usage.output_tokens };
    return (j.content || []).map((b) => b.text || '').join('');
  }
  sdk = sdk || (await import('@anthropic-ai/claude-agent-sdk'));
  const transcript = messages.map((m) => (m.role === 'user' ? 'यजमान: ' : 'आचार्य: ') + m.content).join('\n');
  const content = [{ type: 'text', text: `अब तक की बातचीत (आख़िरी संदेश का उत्तर दो):\n${transcript}` }];
  if (image) content.unshift({ type: 'image', source: { type: 'base64', media_type: image.media_type, data: image.data } });
  async function* input() { yield { type: 'user', message: { role: 'user', content }, parent_tool_use_id: null }; }
  const q = await openQuery(sdkOptions(system), input());
  let text = '';
  for await (const m of q) {
    if (m.type === 'result') {
      if (m.subtype !== 'success') throw new Error('Agent SDK: ' + m.subtype);
      text = m.result; if (m.usage) rec.usage = { in: (m.usage.input_tokens || 0) + (m.usage.cache_read_input_tokens || 0) + (m.usage.cache_creation_input_tokens || 0), out: m.usage.output_tokens || 0 }; if (m.total_cost_usd) rec.cost = m.total_cost_usd;
    }
  }
  return text;
}

function parse(text) {
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0 || b < 0) return null;
  try { return JSON.parse(text.slice(a, b + 1)); } catch { return null; }
}

async function chat(req) {
  const last = [...(req.messages || [])].reverse().find((m) => m.role === 'user');
  const st = req.state || {};
  const T = TRACE.start({ query: last ? (last.text || '(चित्र)') : '', hasImage: !!req.image, mode: API_KEY ? 'API key' : 'Claude Code लॉगिन', model: API_KEY ? MODEL : (process.env.CLAUDE_MODEL || 'sonnet'),
    state: { phase: st.phase, pooja: st.pooja, pending: st.pending, step: st.step, yajman: st.yajman } });
  TRACE.clientEvent(T.id, { kind: 'input', via: req.via, text: T.query });
  OBS.setIO({ text: T.query, pooja: st.pooja || st.pending || undefined, phase: st.phase, lang: req.lang, via: req.via, names: [st.yajman && st.yajman.name, st.yajman && st.yajman.gotra, st.yajman && st.yajman.place] });
  TRACE.ev(T, 'अनुरोध मिला', { संदेश: (req.messages || []).length, चित्र: !!req.image, स्थिति: T.state });
  try { const out = await chatInner(req, T); OBS.setIO(undefined, { reply: out.reply, intent: out.intent, pooja_id: out.pooja_id }); T.result = { intent: out.intent, pooja_id: out.pooja_id, library: out.library, yajman: out.yajman, reply: out.reply, custom: !!out.custom, why: out.why }; TRACE.ev(T, 'उत्तर भेजा', { intent: out.intent }); out.trace_id = T.id; delete out.why; return out; }
  catch (e) { T.error = String(e.message).slice(0, 400); throw e; }
  finally { TRACE.finish(T); }
}
const LANG_NAME = { en: 'English', hi: 'हिंदी', mr: 'मराठी (Marathi)', gu: 'ગુજરાતી (Gujarati)', ta: 'தமிழ் (Tamil)', te: 'తెలుగు (Telugu)' };
const langOf = (x) => (LANG_NAME[x] ? x : 'hi');
const langText = (l) => l === 'hi' ? '' : `\n\n## उत्तर की भाषा (इस संदेश के लिए)\nयजमान ने ${LANG_NAME[l]} चुनी है। इसलिए "reply" केवल ${LANG_NAME[l]} में, उसी की अपनी लिपि में लिखो (नियम 1 की "केवल हिंदी" शर्त इस पर लागू नहीं; बाकी सब नियम वैसे ही)। श्लोक और मंत्र ज्यों के त्यों देवनागरी संस्कृत में रहें और उनके साथ दिए "अर्थ" ${LANG_NAME[l]} में हों। JSON की कुंजियाँ और intent के शब्द अंग्रेज़ी में वैसे ही रहें। यजमान किसी भी भाषा में बोल सकता है: समझकर ${LANG_NAME[l]} में उत्तर दो।`;
async function chatInner({ messages, image, state, lang }, T) {
  const system = STATIC_SYSTEM;
  const msgs = messages.slice(-16).map((m) => ({ role: m.role, content: m.text || '(चित्र)' }));
  while (msgs.length && msgs[0].role !== 'user') msgs.shift();
  const last = msgs[msgs.length - 1];
  if (!last || last.role !== 'user') return { reply: FALLBACK, intent: 'chat' };
  const userText = last.content;
  last.content = stateText(state) + langText(langOf(lang)) + '\n\nयजमान का नया संदेश: ' + last.content;
  // लक्ष्मी पूजन: विधि में खोजकर सबसे संबंधित अंश संदेश के साथ देना (RAG)
  if (lakshmiIndex && (state.pooja === 'lakshmi' || state.pending === 'lakshmi' || /लक्ष्मी|दिवाली|दीवाली|दीपावली/.test(userText))) {
    const cur = state.pooja === 'lakshmi' && LKB.steps[state.step] ? { n: state.step + 1, st: LKB.steps[state.step] } : null;
    const lh = OBS.timed('rag.search', 'tool', () => RAG.search(lakshmiIndex, userText + (cur ? ' ' + cur.st.title : ''), 4), (r) => ({ query: userText.slice(0, 120), hits: r.length, ids: r.map((h) => h.chunk && h.chunk.id) }));
    const hits = lh.map((h) => h.chunk);
    T.rag.lakshmi = lh.map((h) => ({ title: h.chunk.title, step: h.chunk.step, score: +h.score.toFixed(2) }));
    TRACE.ev(T, 'RAG: लक्ष्मी विधि में खोज', { खोज: userText, मिले: lh.length });
    if (cur && !hits.some((c) => c.step === cur.n)) { hits.unshift(lakshmiChunks.find((c) => c.step === cur.n)); T.rag.lakshmi.unshift({ title: cur.st.title, step: cur.n, score: null, forced: true }); }   // चल रहा चरण हमेशा
    const ctx = hits.filter(Boolean).map((c) => `[${c.title}] ${c.text}`).join('\n');
    last.content = '## विधि के अंश (केवल इन्हीं के आधार पर लक्ष्मी पूजन की बात बताओ)\n' + (ctx || '(इस प्रश्न से मेल खाता कोई अंश नहीं मिला)')
      + '\n\n## पूजा का पूरा क्रम (इसी विधि के अनुसार)\n' + lakshmiOverview + '\n\n' + last.content;
  }
  // सामान्य विधि-प्रश्न: पुस्तक से सबसे संबंधित अंश संदेश के साथ देना (स्रोत का नाम मॉडल को नहीं बताया जाता)
  if (BOOK.enabled && userText.length >= 6) {
    const bh = BOOK.search(userText, 3, true);
    T.rag.meta = BOOK.lastMeta();
    T.rag.book = bh.map((h) => ({ id: h.chunk.id, title: h.chunk.title, crumb: h.chunk.crumb, page: h.chunk.page, score: +h.score.toFixed(2), bm25: h.bm25, titleBoost: h.titleBoost, mantras: h.mantras.length, via: h.via, why: h.why, preview: h.chunk.text.slice(0, 160) }));
    TRACE.ev(T, 'RAG: पुस्तक में खोज', { खोज: T.rag.meta.expanded, उम्मीदवार: T.rag.meta.candidates, मिले: bh.length, कटने_की_सीमा: +(T.rag.meta.cutoff || 0).toFixed(2) });
    const ctx = BOOK.context(userText, 3, bh);
    if (ctx) last.content = '## शास्त्रीय विधि के अंश (प्रश्न से संबंधित हों तभी इनके आधार पर बताओ; स्रोत, पुस्तक या पृष्ठ का नाम कभी मत लो)\n' + ctx + '\n\n' + last.content;
  }
  T.rag.bookEnabled = BOOK.enabled; T.rag.lakshmiEnabled = !!lakshmiIndex;
  T.prompt = last.content;
  TRACE.ev(T, 'संदेश तैयार', { अक्षर: last.content.length, rag_अंश: ((T.rag.book || []).length + (T.rag.lakshmi || []).length) });
  let convo = msgs;
  for (let attempt = 0; attempt < 2; attempt++) {
    const tm = Date.now();
    TRACE.ev(T, 'मॉडल को भेजा', { प्रयास: attempt + 1, रास्ता: T.mode });
    const text = await callClaude(system, convo, image);
    const out = parse(text);
    TRACE.ev(T, 'मॉडल का उत्तर आया', { प्रयास: attempt + 1, ms: Date.now() - tm, json_ठीक: !!out });
    const A = { n: attempt + 1, ms: Date.now() - tm, raw: text, parsed: !!out };
    T.attempts.push(A);
    const latin = out ? [out.reply, ...values(out.custom)].some(hasLatin) : null;
    TRACE.ev(T, 'जाँच: केवल हिंदी, बिना रोमन अक्षर', out ? (latin ? 'विफल' : 'ठीक') : 'JSON नहीं बना');
    if (out && out.reply && !latin) {
      const ids = POOJAS.map((p) => p.id);
      if (!ids.includes(out.pooja_id)) { if (out.pooja_id) T.note = 'pooja_id "' + out.pooja_id + '" सूची में नहीं था: हटाया'; out.pooja_id = null; }
      const lib = out.library || {};
      const found = lib.mantra ? MANTRAS.findItem(lib.mantra) : null;
      const num = (x, max) => { const n = Math.round(Number(x)); return n >= 1 ? Math.min(n, max) : null; };
      out.library = { deity: found ? found.deity.id : (MANTRAS.find(lib.deity) ? lib.deity : null), mantra: found ? lib.mantra : null,
        count: found ? num(lib.count, 1008) : null, minutes: found && !lib.count ? num(lib.minutes, 60) : null };
      if (!['chat', 'clarify', 'start', 'ready', 'library', 'resume', 'repeat', 'next', 'stop'].includes(out.intent)) out.intent = 'chat';
      if (state.phase === 'interrupted' && out.intent === 'clarify' && !/[?？]/.test(out.reply)) { out.intent = 'resume'; T.note = 'intent clarify→resume (टोकने के बाद प्रश्न-चिह्न नहीं था)'; }
      TRACE.ev(T, 'intent तय', { intent: out.intent, pooja_id: out.pooja_id, library: out.library });
      return out;
    }
    A.rejected = !out ? 'JSON नहीं बना' : !out.reply ? 'reply खाली' : 'उत्तर में रोमन अक्षर';
    convo = [...msgs, { role: 'assistant', content: text }, { role: 'user', content: 'तुमने नियम तोड़ा। केवल देवनागरी हिंदी में, बिना किसी रोमन अक्षर के, वही JSON दोबारा दो।' }];
  }
  T.note = 'दोनों प्रयास विफल: FALLBACK उत्तर';
  return { reply: FALLBACK, intent: 'chat' };
}

const contactHits = new Map();
// सुंदर पते: z-acharyaji.com/privacy, /terms, /account/support (संपर्क पृष्ठ)
const ROUTES = { '/admin': 'admin.html', '/privacy': 'privacy.html', '/terms': 'terms.html', '/account/support': 'contact.html', '/darshan': 'darshan.html' };
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json; charset=utf-8', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };

const handle = async (req, res) => {
  try {
    if (req.method === 'GET' && req.url === '/api/mode') {
      res.writeHead(200, { 'content-type': 'application/json' });
      return res.end(JSON.stringify({ offline: false }));
    }
    if (req.method === 'GET' && req.url.split('?')[0] === '/api/deity-images') {     // फ़ोल्डर की फ़ाइलों को देवता-id से जोड़ना: shiv = shiv/shiva/Shiva.jpeg..., ram = ram/rama, general = general/gayatri/gayathri
      const ALIAS = { ganesh: ['ganesh', 'ganesha', 'ganapati', 'ganpati', 'vinayak'], ganga: ['ganga', 'ganges', 'gangamata', 'gangemata'], santoshi: ['santoshi', 'santoshimata'], shiv: ['shiv', 'shiva', 'shivji', 'mahadev', 'shankar'], vishnu: ['vishnu', 'narayan', 'narayana'], lakshmi: ['lakshmi', 'laxmi', 'lakshmiji'], durga: ['durga', 'maadurga'], hanuman: ['hanuman', 'hanumanji', 'bajrang'], ram: ['ram', 'rama', 'shriram', 'sriram', 'ramji'], krishna: ['krishna', 'krishn', 'kanha', 'govind'], saraswati: ['saraswati', 'sarswati', 'sharda'], surya: ['surya', 'suryadev', 'sun'], general: ['general', 'gayatri', 'gayathri', 'gayatrimata', 'gayatridevi', 'om'], satyanarayan: ['satyanarayan', 'satyanarayana'] };
      const dir = path.join(__dirname, 'public', 'img', 'deities'), map = {};
      try {
        const files = fs.readdirSync(dir).filter((f) => /\.(jpe?g|png|webp|gif|avif)$/i.test(f));
        const key = (f) => f.replace(/\.[^.]+$/, '').toLowerCase();
        for (const [id, al] of Object.entries(ALIAS)) {
          const hit = files.filter((f) => { const k = key(f), toks = k.split(/[^a-z0-9]+/).filter(Boolean); return k.replace(/[^a-z0-9]/g, '') === id || al.includes(k.replace(/[^a-z0-9]/g, '')) || toks.some((t) => al.includes(t)); });
          // अपनी रखी फ़ाइल (हाल में बदली) को वरना सही-नाम वाली को प्राथमिकता
          hit.sort((a, b) => (key(b) === id) - (key(a) === id) || fs.statSync(path.join(dir, b)).mtimeMs - fs.statSync(path.join(dir, a)).mtimeMs);
          if (hit[0]) map[id] = hit[0];
        }
      } catch (e) { /* फ़ोल्डर न हो तो खाली */ }
      if (!map.satyanarayan && map.vishnu) map.satyanarayan = map.vishnu;   // सत्यनारायण = विष्णु: अलग फ़ोटो न हो तो वही
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
      return res.end(JSON.stringify(map));
    }
    if (req.method === 'GET' && req.url === '/api/tts-mode') {
      res.writeHead(200, { 'content-type': 'application/json' });
      return res.end(JSON.stringify({ enabled: ttsEnabled(), provider: ttsEnabled() ? TTS.name : null, voice: ttsEnabled() ? TTS.voice : null }));
    }
    if (req.method === 'GET' && req.url === '/api/tts-check') {         // ब्राउज़र में खोलकर परखने के लिए: हॉस्टेड आवाज़ चल रही है या क्यों नहीं
      res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
      if (!ttsEnabled()) return res.end('बंद है: ' + (TTS.name === 'google' ? 'GOOGLE_TTS_VOICE' : 'ELEVENLABS_API_KEY और ELEVENLABS_VOICE_ID') + ' सर्वर को नहीं मिले। उसी विंडो में सेट करके node server.js चलाइए।');
      try { const buf = await ttsFetch('नमस्ते।'); return res.end(`ठीक है ✅ ${TTS.name} (${TTS.voice}) से ${buf.length} बाइट की आवाज़ बनी।`); }
      catch (e) { return res.end('विफल ❌ ' + TTS.name + ' (' + TTS.voice + ')\n\n' + String(e.message).slice(0, 600)); }
    }
    if (req.method === 'POST' && req.url === '/api/tts') {
      if (!ttsEnabled()) { res.writeHead(503); return res.end('tts not configured'); }
      let body = '';
      for await (const c of req) { body += c; if (body.length > 5000) throw new Error('too large'); }
      const jb = JSON.parse(body), text = String(jb.text || '').trim();
      if (!text || text.length > 800) { res.writeHead(400); return res.end('bad text'); }
      OBS.setIO({ text: text.slice(0, 120), chars: text.length });
      const t0 = Date.now(), cached = (() => { try { return fs.existsSync(path.join(TTS_DIR, AUDIOKEY.key(TTS.name + '|' + TTS.voice + '|' + TTS.model + '|' + spokenText(text)) + '.mp3')); } catch (e) { return false; } })();
      try {
        const buf = await ttsAudio(text);
        TRACE.clientEvent(jb.trace_id, { kind: 'tts', provider: TTS.name, voice: TTS.voice, text: text.slice(0, 80), cache: cached ? 'हिट' : 'नया बना', ms: Date.now() - t0, bytes: buf.length });
        res.writeHead(200, { 'content-type': 'audio/mpeg', 'content-length': buf.length, 'cache-control': 'private, max-age=86400' });
        return res.end(buf);
      } catch (e) { const msg = String(e.message).slice(0, 300); console.error(msg); OBS.fail(e); TRACE.clientEvent(jb.trace_id, { kind: 'tts', provider: TTS.name, text: text.slice(0, 80), error: msg, ms: Date.now() - t0 }); res.writeHead(502, { 'content-type': 'text/plain; charset=utf-8' }); return res.end(msg); }
    }
    if (req.method === 'GET' && req.url.split('?')[0] === '/content-overlay.js') {   // व्यवस्थापक की जोड़ी सामग्री: हर पेज इसे डेटा-स्क्रिप्टों से पहले लेता है (पूर्वावलोकन में draft)
      const pv = PREVIEW.valid(req), ov = pv ? CONTENT.draftOverlay() : CONTENT.overlay(), pub = CONTENT.published();
      const js = 'window.CONTENT_OVERLAY=' + JSON.stringify(ov).replace(/</g, '\\u003c') + ';window.CONTENT_VERSION=' + (pub ? pub.version : 0) + ';' + (pv ? 'window.CONTENT_PREVIEW=true;document.addEventListener("DOMContentLoaded",function(){var b=document.createElement("div");b.textContent="Preview: unpublished draft (only you see this)";b.style.cssText="position:fixed;left:0;right:0;bottom:0;z-index:99;background:#A4161A;color:#fff;text-align:center;font:600 13px sans-serif;padding:6px";document.body.appendChild(b);});' : '');
      res.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8', 'cache-control': 'no-store' }); return res.end(js);
    }
    if (req.method === 'GET' && /^\/preview-(audio|cover)\//.test(req.url.split('?')[0])) {   // पूर्वावलोकन में प्रकाशन से पहले की ऑडियो/चित्र (केवल व्यवस्थापक)
      if (!PREVIEW.valid(req)) { res.writeHead(403); return res.end(); }
      const m = /^\/preview-(audio|cover)\/(?:(aarti|mantra)\/)?([a-z0-9.-]+)\.(mp3|m4a|ogg|wav|aac|jpg|png)$/.exec(req.url.split('?')[0]); const f = m && CONTENT.stagedFile(m[1] === 'cover' ? 'cover' : m[2], m[3], m[4]);
      if (!f) { res.writeHead(404); return res.end(); }
      const st = fs.statSync(f), type = { mp3: 'audio/mpeg', m4a: 'audio/mp4', ogg: 'audio/ogg', wav: 'audio/wav', aac: 'audio/aac', jpg: 'image/jpeg', png: 'image/png' }[m[4]], rg = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
      if (rg) { const a = rg[1] ? +rg[1] : 0, b = rg[2] ? Math.min(+rg[2], st.size - 1) : st.size - 1; res.writeHead(206, { 'content-type': type, 'content-range': `bytes ${a}-${b}/${st.size}`, 'accept-ranges': 'bytes', 'content-length': b - a + 1, 'cache-control': 'no-store' }); return fs.createReadStream(f, { start: a, end: b }).pipe(res); }
      res.writeHead(200, { 'content-type': type, 'accept-ranges': 'bytes', 'content-length': st.size, 'cache-control': 'no-store' }); return fs.createReadStream(f).pipe(res);
    }
    if (req.method === 'POST' && req.url === '/api/translit') {   // प्रोफ़ाइल का नाम/गोत्र/नगर: लिप्यंतरण (अनुवाद नहीं), जैसे Apoorva -> अपूर्वा। पाठ सहेजा या लॉग नहीं होता
      let body = ''; for await (const c of req) { body += c; if (body.length > 2000) throw new Error('too large'); }
      const jb = JSON.parse(body || '{}'), script = { hi: 'Devanagari (Hindi)', mr: 'Devanagari (Marathi)', gu: 'Gujarati', ta: 'Tamil', te: 'Telugu' }[jb.lang], ip = req.socket.remoteAddress, now = Date.now();
      const hits = (TL_HITS.get(ip) || []).filter((x) => now - x < 60000); hits.push(now); TL_HITS.set(ip, hits);
      const send = (o, code) => { res.writeHead(code || 200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); return res.end(JSON.stringify(o)); };
      OBS.sensitive(); OBS.setIO({ lang: jb.lang });
      if (!script) return send({ error: 'lang' }, 400); if (hits.length > 12) return send({ error: 'rate' }, 429);
      const src = {}; ['name', 'gotra', 'place'].forEach((k) => { const v = String(jb.items && jb.items[k] || '').replace(/[\u0000-\u001f<>{}"\\]/g, ' ').trim().slice(0, 60); if (v && /[A-Za-z]/.test(v)) src[k] = v; });
      if (!Object.keys(src).length) return send({});
      try {
        const system = 'You transliterate (do NOT translate) Indian personal names, gotras and place names from Roman letters into ' + script + ' script, spelled the way they are pronounced and the way they are normally written in that script (for example Apoorva -> अपूर्वा, Kashyap -> कश्यप, Mumbai -> मुंबई). Keep every word; do not add titles. Reply with ONLY a JSON object with the same keys as the input.';
        const out = parse(await withTimeout(callClaude(system, [{ role: 'user', content: JSON.stringify(src) }]), 20000)), res2 = {};
        Object.keys(src).forEach((k) => { const v = out && typeof out[k] === 'string' ? out[k].trim().slice(0, 80) : ''; if (v && !/[A-Za-z]/.test(v) && !/[<>]/.test(v)) res2[k] = v; });
        return send(res2);
      } catch (e) { OBS.fail(e); return send({ error: 'fail' }, 502); }
    }
    if (req.method === 'GET' && req.url.split('?')[0] === '/api/darshan') {   // लाइव दर्शन: मंदिरों की सूची (वीडियो नहीं; वह सीधे YouTube के प्लेयर से चलता है)
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-cache' }); return res.end(JSON.stringify({ temples: DARSHAN.list().map((t) => { const ex = (p) => { try { return fs.existsSync(path.join(__dirname, 'public', p)); } catch (e) { return false; } }, full = 'img/temples/' + t.id + '.jpg', thumb = 'img/temples/thumb/' + t.id + '.jpg'; return Object.assign({}, t, { photo: ex(full) ? { full, thumb: ex(thumb) ? thumb : full } : null }); }), checked: !!process.env.YOUTUBE_API_KEY }));
    }
    if (req.method === 'GET' && req.url.split('?')[0] === '/api/darshan-live') {   // एक मंदिर का अभी का लाइव वीडियो (5 मिनट कैश)
      const id = String(new URL(req.url, 'http://x').searchParams.get('id') || '').slice(0, 60), st = await DARSHAN.status(id);
      if (!st) { res.writeHead(404); return res.end(); }
      OBS.setIO({ q: id }, { live: st.live, checked: st.checked }); res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); return res.end(JSON.stringify(st));
    }
    if (req.method === 'GET' && req.url.split('?')[0] === '/api/find-index') {   // पूरे ऐप की खोज का सूचकांक (ब्राउज़र अपने भीतर खोजता है)
      const ix = SEARCH_IX.get(); if (req.headers['if-none-match'] === '"' + ix.version + '"') { res.writeHead(304); return res.end(); }
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-cache', etag: '"' + ix.version + '"' }); return res.end(JSON.stringify(ix));
    }
    if (req.method === 'GET' && req.url.split('?')[0] === '/api/find-fest') {    // किसी वर्ष (2020-2100) की त्योहार-तारीख़ें: "दिवाली 2030" जैसी खोज के लिए
      const y = parseInt(new URL(req.url, 'http://x').searchParams.get('year'), 10);
      if (!(y >= 2020 && y <= 2100)) { res.writeHead(400); return res.end(); }
      const out = {}; try { const m = PANCHANG.festivalMap(y, ''); Object.keys(m).sort().forEach((d) => (m[d] || []).forEach((f) => { if (!out[f.hi]) out[f.hi] = d; })); } catch (e) { /* खाली */ }
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=86400' }); return res.end(JSON.stringify(out));
    }
    if (req.method === 'POST' && req.url === '/api/find-log') {                  // खोज का शब्द (केवल शब्द, कोई नाम नहीं), परिणाम-संख्या और क्या खुला: व्यवस्थापक को कमी दिखाने के लिए
      let body = ''; for await (const c of req) { body += c; if (body.length > 2000) throw new Error('too large'); }
      const j = JSON.parse(body || '{}'); let q = String(j.q || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 60);
      q = q.replace(/[^\s@]+@[^\s@]+/g, '[email]').replace(/\d[\d\s-]{6,}\d/g, '[number]');
      if (q.length < 2) { res.writeHead(204); return res.end(); }
      OBS.setIO({ q, lang: String(j.lang || '').slice(0, 5) }, { results: Math.max(0, Math.min(999, parseInt(j.n, 10) || 0)), opened: j.opened ? String(j.opened).slice(0, 60) : null, ask: !!j.ask });
      res.writeHead(204); return res.end();
    }
    if (req.method === 'GET' && req.url.split('?')[0] === '/api/thought') {      // आज का विचार: सूची से चुनाव (कोई मॉडल नहीं), दिन भर एक ही
      const u = new URL(req.url, 'http://x'), date = /^\d{4}-\d{2}-\d{2}$/.test(u.searchParams.get('date') || '') ? u.searchParams.get('date') : new Date().toISOString().slice(0, 10);
      try { res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=300' }); return res.end(JSON.stringify(THOUGHTS.today(date, (u.searchParams.get('place') || '').slice(0, 80), (u.searchParams.get('lang') || 'hi').slice(0, 2)))); }
      catch (e) { res.writeHead(500); return res.end('error'); }
    }
    if (req.method === 'POST' && req.url === '/api/thought-signal') {           // गुमनाम गिनती: केवल (विचार-id, प्रकार); कोई पहचान नहीं
      const ip = req.socket.remoteAddress || '?', now = Date.now(), b = (globalThis.__thSig = globalThis.__thSig || new Map()), e = b.get(ip) || { t: now, n: 0 };
      if (now - e.t > 60000) { e.t = now; e.n = 0; } e.n++; b.set(ip, e); if (b.size > 5000) b.clear();
      let body = ''; for await (const c of req) { body += c; if (body.length > 400) throw new Error('too large'); }
      if (e.n > 40) { res.writeHead(429); return res.end(); }
      const j = JSON.parse(body || '{}'); res.writeHead(THOUGHTS.signal(String(j.id || '').slice(0, 60), String(j.type || '')) ? 204 : 400); return res.end();
    }
    if (req.method === 'GET' && req.url.split('?')[0] === '/api/pooja-config') {   // ऐप को केवल प्रकाशित (published) समय-सेटिंग मिलती है
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-cache' }); return res.end(JSON.stringify(POOJA_CFG.publicConfig()));
    }
    if (req.method === 'POST' && req.url === '/api/pooja-run') {        // एक पूजा का चरण-वार रिकॉर्ड (कोई व्यक्तिगत जानकारी नहीं); केवल व्यवस्थापक के लिए
      let body = ''; for await (const c of req) { body += c; if (body.length > 20000) throw new Error('too large'); }
      const r = cleanRun(JSON.parse(body)); if (!r) { res.writeHead(400); return res.end(); }
      OBS.setIO(r); res.writeHead(204); return res.end();
    }
    if (req.method === 'POST' && req.url === '/api/help') {            // "Need Help?": केवल ऐप के उपयोग के प्रश्न
      let body = ''; for await (const c of req) { body += c; if (body.length > 3000) throw new Error('too large'); }
      const jb = JSON.parse(body), q = String(jb.q || '').trim().slice(0, 300), lang = langOf(jb.lang), ip = req.socket.remoteAddress, now = Date.now();
      const hits = (HELP_HITS.get(ip) || []).filter((x) => now - x < 60000); hits.push(now); HELP_HITS.set(ip, hits);
      const send = (o, code) => { res.writeHead(code || 200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); return res.end(JSON.stringify(o)); };
      OBS.setIO({ q, lang });
      if (!q) return send({ error: 'empty' }, 400);
      if (hits.length > 10) return send({ error: 'rate' }, 429);
      const key = lang + '|' + q.toLowerCase(); if (HELP_CACHE.has(key)) { OBS.setIO(undefined, { answer: HELP_CACHE.get(key), cache: 'hit' }); return send({ answer: HELP_CACHE.get(key) }); }
      try {
        const answer = (await withTimeout(callClaude(HELP_SYSTEM(lang), [{ role: 'user', content: q }]), 30000)).trim().slice(0, 800);
        if (HELP_CACHE.size > 300) HELP_CACHE.delete(HELP_CACHE.keys().next().value); HELP_CACHE.set(key, answer); OBS.setIO(undefined, { answer, cache: 'miss' }); return send({ answer });
      } catch (e) { console.error('help:', String(e.message).slice(0, 160)); OBS.fail(e, 502); return send({ error: 'unavailable' }, 502); }
    }
    if (req.method === 'GET' && req.url.split('?')[0] === '/api/aarti-audio') {   // public/audio/aarti/<id>.(mp3|m4a|ogg|wav) और <id>.times.json की सूची
      const dir = path.join(__dirname, 'public', 'audio', 'aarti'), out = {}, ids = new Set(AARTIS.LIST.map((x) => x.id)), unmatched = [], idOfName = {};
      const idOf = (n) => n.toLowerCase().replace(/[\s_]+/g, '-');   // "Om Jai Jagdish Hare.mp3" भी चलेगा
      AARTIS.LIST.forEach((x) => { idOfName[idOf(x.id)] = x.id; (x.alias || []).forEach((a) => { idOfName[idOf(a)] = x.id; }); });   // alias: फ़ाइल का मौजूदा नाम, बिना बदले
      try {
        const files = fs.readdirSync(dir);
        files.forEach((f) => { const m = /^(.+)\.(mp3|m4a|ogg|wav|aac)$/i.exec(f); if (!m || /\.times$/i.test(m[1])) return; const id = idOfName[idOf(m[1])]; if (id && ids.has(id)) (out[id] = out[id] || {}).audio = 'audio/aarti/' + encodeURIComponent(f); else unmatched.push(f); });
        files.forEach((f) => { const m = /^(.+)\.times\.json$/i.exec(f); const id = m && idOfName[idOf(m[1])]; if (id && out[id]) out[id].times = 'audio/aarti/' + encodeURIComponent(f); });
      } catch (e) { /* फ़ोल्डर अभी नहीं है */ }
      if (PREVIEW.valid(req)) Object.values(CONTENT.draftOverlay().aarti || {}).forEach((it) => { if (!it._removed && it.audio && it.audio.ext && CONTENT.stagedFile('aarti', it.id, it.audio.ext)) (out[it.id] = out[it.id] || {}).audio = '/preview-audio/aarti/' + it.id + '.' + it.audio.ext; });   // पूर्वावलोकन: प्रकाशन से पहले की ऑडियो
      if (unmatched.length) out._unmatched = unmatched;
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); return res.end(JSON.stringify(out));
    }
    if (req.method === 'POST' && req.url === '/api/aarti-times') {                 // aarti.html?sync=<id> से पद-समय सहेजना (केवल इसी कंप्यूटर से)
      if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)) { res.writeHead(403); return res.end('local only'); }
      let body = ''; for await (const c of req) { body += c; if (body.length > 20000) throw new Error('too large'); }
      const jb = JSON.parse(body), ok = /^[a-z0-9-]+$/.test(jb.id || '') && Array.isArray(jb.times) && jb.times.length <= 60 && jb.times.every((x) => typeof x === 'number' && x >= 0 && x < 7200);
      if (!ok) { res.writeHead(400); return res.end('bad'); }
      const dir = path.join(__dirname, 'public', 'audio', 'aarti'); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, jb.id + '.times.json'), JSON.stringify(jb.times));
      res.writeHead(200, { 'content-type': 'application/json' }); return res.end('{"ok":true}');
    }
    if (req.method === 'GET' && req.url.startsWith('/api/panchang-month')) {   // पंचांग-पृष्ठ का महीना: हर दिन की सूर्योदय-तिथि (केवल गणना)
      const u = new URL(req.url, 'http://x'), m = /^(\d{4})-(\d{2})$/.exec(u.searchParams.get('month') || ''), place = (u.searchParams.get('place') || '').slice(0, 80);
      const y = m && +m[1], mo = m && +m[2];
      if (!m || y < 1950 || y > 2100 || mo < 1 || mo > 12) { res.writeHead(400); return res.end('bad month'); }
      try {
        const tm0 = Date.now(); const n = new Date(Date.UTC(y, mo, 0)).getUTCDate(), first = new Date(Date.UTC(y, mo - 1, 1)).getUTCDay(), days = [];
        for (let d = 1; d <= n; d++) { const p = PANCHANG.compute(`${m[1]}-${m[2]}-${String(d).padStart(2, '0')}`, place); days.push({ d, wd: p.weekday, idx: p.tithi.idx, shukla: p.tithi.shukla, tithi: p.tithi.name, month: p.month, adhik: p.adhik, fest: p.festivals }); }
        OBS.step('panchang.month', 'tool', { month: m[0], days: days.length, place: place || '(default)' }, Date.now() - tm0, true); res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=3600' }); return res.end(JSON.stringify({ year: y, month: mo, first, days, place: PANCHANG.compute(`${m[1]}-${m[2]}-01`, place).place }));
      } catch (e) { res.writeHead(400); return res.end('bad request'); }
    }
    if (req.method === 'GET' && req.url.startsWith('/api/panchang')) {   // पंचांग: केवल गणना, कोई मॉडल नहीं
      const u = new URL(req.url, 'http://x');
      try { const p = OBS.timed('panchang.compute', 'tool', () => PANCHANG.compute(u.searchParams.get('date'), (u.searchParams.get('place') || '').slice(0, 80)), (x) => ({ date: x.date, place: x.place && x.place.en, matched: x.place && x.place.matched })); res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); return res.end(JSON.stringify({ panchang: p, lucky: PANCHANG.lucky(p), fallback: dailyTable(p, PANCHANG.lucky(p), langOf(u.searchParams.get('lang'))) })); }
      catch (e) { res.writeHead(400); return res.end('bad request'); }
    }
    if (req.method === 'GET' && req.url.startsWith('/api/daily')) {      // आज का AI सार + शुभ रंग/अंक/दिशा + उपाय (तालिका से पहले से भरा, मॉडल से सुधरा)
      const u = new URL(req.url, 'http://x'), lang = langOf(u.searchParams.get('lang')), rk = u.searchParams.get('rashi') || '';
      const rashi = RASHI_NAMES[rk] ? { hi: RASHI_NAMES[rk][0], en: RASHI_NAMES[rk][1] } : null;
      try {
        const p = OBS.timed('panchang.compute', 'tool', () => PANCHANG.compute(u.searchParams.get('date'), (u.searchParams.get('place') || '').slice(0, 80)), (x) => ({ date: x.date, place: x.place && x.place.en })), lk = PANCHANG.lucky(p);
        const key = [p.date, p.place.hi, rashi ? rk : '-', lang].join('|');
        let out = DAILY_CACHE.get(key); const hadCache = !!out; OBS.setIO({ date: p.date, place: p.place.en, rashi: rk || undefined, lang }); if (hadCache) OBS.step('daily.cache', 'cache', { key, cache: 'hit' }, 0, true);
        if (!out) {
          out = dailyTable(p, lk, lang);
          if (process.env.DAILY_AI !== 'off') {
            try { Object.assign(out, await generateDaily(p, rashi, lang), { src: 'ai' }); if (out.number == null) out.number = lk.number; if (!out.color) out.color = lk.color[lang]; if (!out.direction) out.direction = lk.direction[lang]; if (!out.upay) out.upay = dailyTable(p, lk, lang).upay; }
            catch (e) { console.error('daily AI:', String(e.message).slice(0, 160)); out.err = 'ai'; }
          }
          if (out.src === 'ai') DAILY_CACHE.set(key, out); else { out.retry = true; }
          if (DAILY_CACHE.size > 500) DAILY_CACHE.delete(DAILY_CACHE.keys().next().value);
        }
        OBS.setIO(undefined, { src: out.src, cache: hadCache ? 'hit' : 'miss', summary: String(out.summary || '').slice(0, 400), upay: String(out.upay || '').slice(0, 200) });
        res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); return res.end(JSON.stringify(out));
      } catch (e) { OBS.fail(e, 400); res.writeHead(400); return res.end('bad request'); }
    }
    const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);   // trace में यजमान के प्रश्न और पुस्तक के अंश हैं: केवल इसी कंप्यूटर से
    if (req.url.startsWith('/api/trace') || req.url.startsWith('/api/rag') || req.url.startsWith('/api/search') || req.url.startsWith('/api/summary')) {
      if (!local) { res.writeHead(403); return res.end('local only'); }
      const u = new URL(req.url, 'http://x'), json = (o) => { res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(o)); };
      if (req.method === 'GET' && u.pathname === '/api/trace') return json({ mode: API_KEY ? 'API key' : 'Claude Code लॉगिन', bookEnabled: BOOK.enabled, bookChunks: BOOK.size, lakshmiEnabled: !!lakshmiIndex, items: TRACE.list(Math.min(+u.searchParams.get('limit') || 100, 200)) });
      if (req.method === 'POST' && u.pathname === '/api/trace/event') {
        let body = ''; for await (const c of req) { body += c; if (body.length > 20000) throw new Error('too large'); }
        const j = JSON.parse(body); return json({ id: TRACE.clientEvent(j.trace_id, j.ev || {}) });
      }
      if (req.method === 'GET' && u.pathname === '/api/trace/log') {      // एक लेन-देन का पूरा लॉग, फ़ाइल के रूप में
        const T = TRACE.get(+u.searchParams.get('id')); if (!T) { res.writeHead(404); return res.end('not found'); }
        const asJson = u.searchParams.get('format') === 'json';
        res.writeHead(200, { 'content-type': asJson ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8', 'content-disposition': `attachment; filename="acharya-trace-${T.id}.${asJson ? 'json' : 'txt'}"` });
        return res.end(asJson ? JSON.stringify(T, null, 1) : TRACE.toText(T));
      }
      if (req.method === 'POST' && u.pathname === '/api/trace/clear') { TRACE.clear(); return json({ ok: true }); }
      if (req.method === 'GET' && u.pathname === '/api/search') {          // होम पेज की खोज (परीक्षण): केवल RAG, कोई मॉडल नहीं
        const q = (u.searchParams.get('q') || '').trim().slice(0, 300), k = Math.min(+u.searchParams.get('k') || 5, 10);
        const T = TRACE.start({ type: 'rag-search', query: q, hasImage: false, mode: 'केवल RAG (कोई मॉडल नहीं)', model: '-', state: { source: 'होम पेज की खोज' } });
        TRACE.clientEvent(T.id, { kind: 'input', via: u.searchParams.get('via') || 'टाइप', text: q });
        TRACE.ev(T, 'अनुरोध मिला', { खोज: q, k, पुस्तक_चालू: BOOK.enabled, लक्ष्मी_चालू: !!lakshmiIndex, पुस्तक_के_अंश: BOOK.size });
        let results = [], lak = [];
        try {
          if (BOOK.enabled) {
            const a = BOOK.audit(q, k);
            T.rag.meta = a.meta; T.rag.audit = a.considered;
            if (a.meta.hinglish) TRACE.ev(T, 'हिंग्लिश → देवनागरी', { मूल: q, रूपांतरित: a.meta.query, शब्द: a.meta.hinglish.map((t) => ({ रोमन: t.roman, तरीका: t.how, रूप: t.out.slice(0, 6) })) });
            TRACE.ev(T, 'सामान्यीकरण', { मूल: q, एक_रूप: a.meta.normalized, विस्तारित: a.meta.expanded });
            TRACE.ev(T, 'खोज के शब्द', a.meta.queryTokens);
            TRACE.ev(T, 'BM25 अंक निकाले', { उम्मीदवार: a.meta.candidates, सर्वोच्च: a.meta.top, कटने_की_सीमा: a.meta.cutoff, न्यूनतम_अंक: a.meta.minScore, न्यूनतम_अनुपात: a.meta.minRatio });
            a.considered.slice(0, 10).forEach((c) => TRACE.ev(T, `#${c.rank} ${c.status}`, { खंड: c.title, पृष्ठ: c.page, अंक: c.score, bm25: c.bm25, शीर्षक_बढ़त: c.titleBoost, मंत्र_अंश: c.mantras }));
            results = a.results.map((h) => { const sm = BOOK.summarize(q, h.chunk); return { id: h.chunk.id, title: h.chunk.title, crumb: h.chunk.crumb, page: h.chunk.page, score: +h.score.toFixed(2), text: h.chunk.text, notes: h.chunk.notes, mantras: h.mantras, why: h.why, via: h.via, summary: sm }; });
            results.forEach((r) => TRACE.ev(T, 'सार बना (बिना मॉडल)', { खंड: r.title, वाक्य: r.summary.sentences.length, अक्षर: r.summary.text.length, सार: r.summary.text }));
            T.rag.book = results.map((r) => ({ id: r.id, title: r.title, crumb: r.crumb, page: r.page, score: r.score, mantras: r.mantras.length, why: r.why, via: r.via, preview: r.text.slice(0, 160) }));
            TRACE.ev(T, 'परिणाम चुने', { गिनती: results.length, खंड: results.map((r) => r.title) });
          } else TRACE.ev(T, 'पुस्तक की खोज बंद', 'knowledge-src/kb.json नहीं मिली');
          if (lakshmiIndex) {
            const lh = RAG.search(lakshmiIndex, q, 4, { explain: true });
            lak = lh.map((h) => ({ title: h.chunk.title, step: h.chunk.step, score: +h.score.toFixed(2), text: h.chunk.text, why: h.why }));
            T.rag.lakshmi = lak.map((x) => ({ title: x.title, step: x.step, score: x.score, why: x.why }));
            TRACE.ev(T, 'लक्ष्मी विधि में खोज', { मिले: lak.length });
          }
          T.result = { intent: 'rag-only', reply: results.length ? results.map((r) => r.title).join(' | ') : '(कुछ नहीं मिला)', rag_results: results.length };
          TRACE.ev(T, 'उत्तर भेजा', { मॉडल_बुलाया: false });
        } catch (e) { T.error = String(e.message).slice(0, 300); TRACE.ev(T, 'त्रुटि', T.error); }
        const id = T.id; TRACE.finish(T);
        return json({ trace_id: id, q, ms: T.totalMs, bookEnabled: BOOK.enabled, meta: T.rag.meta || null, results, lakshmi: lak, dropped: (T.rag.audit || []).filter((c) => c.status !== 'चुना').slice(0, 5) });
      }
      if (req.method === 'GET' && u.pathname === '/api/summary') {         // वैकल्पिक AI सार: सरल भाषा/अनुवाद (यहीं मॉडल बुलाया जाता है; डिफ़ॉल्ट बंद)
        const id = u.searchParams.get('rid'), q = (u.searchParams.get('q') || '').slice(0, 300), lang = u.searchParams.get('lang') === 'en' ? 'en' : 'hi', tid = +u.searchParams.get('trace_id') || null;
        const c = BOOK.get(id); if (!c) { res.writeHead(404); return res.end('not found'); }
        const t0 = Date.now();
        const system = lang === 'en'
          ? 'You summarise a passage from a Hindu ritual manual for a layperson. Answer only from the passage. 2 to 4 short plain sentences in simple English. Do not repeat Sanskrit verses (you may name the mantra). Never mention a book, document, source or page. Output only the summary text.'
          : 'तुम हिंदू विधि-ग्रंथ के एक अंश का सार सामान्य यजमान के लिए सरल हिंदी में बनाते हो। केवल दिए अंश के आधार पर, 2 से 4 छोटे वाक्य। संस्कृत श्लोक मत दोहराओ (मंत्र का नाम ले सकते हो)। पुस्तक, दस्तावेज़, स्रोत या पृष्ठ का नाम कभी मत लो। केवल सार का पाठ दो, देवनागरी में, रोमन अक्षरों के बिना।';
        try {
          const text = (await callClaude(system, [{ role: 'user', content: `प्रश्न: ${q}\n\nअंश (${c.title}):\n${c.text}` }])).trim();
          const ms = Date.now() - t0;
          if (tid) TRACE.clientEvent(tid, { kind: 'summary', mode: 'AI सार', lang, rid: id, ms, model: API_KEY ? MODEL : (process.env.CLAUDE_MODEL || 'sonnet'), chars: text.length, text });
          return json({ text, ms, mode: 'AI सार', lang });
        } catch (e) { if (tid) TRACE.clientEvent(tid, { kind: 'summary', mode: 'AI सार', rid: id, error: String(e.message).slice(0, 200) }); res.writeHead(502, { 'content-type': 'text/plain; charset=utf-8' }); return res.end(String(e.message).slice(0, 200)); }
      }
      if (req.method === 'GET' && u.pathname === '/api/trace/audit') {       // सारी घटनाएँ समय-क्रम में, एक सपाट सूची
        const rows = [];
        TRACE.list(200).forEach((T) => {
          const base = new Date(T.ts).getTime();
          (T.events || []).forEach((e) => rows.push({ ts: new Date(base + e.ms).toISOString(), tx: T.id, query: T.query, source: 'सर्वर', step: e.step, detail: e.detail === undefined ? '' : e.detail }));
          (T.client || []).forEach((c) => { const { at, kind, ...rest } = c; rows.push({ ts: at, tx: T.id, query: T.query, source: 'ब्राउज़र', step: kind, detail: rest }); });
        });
        rows.sort((a, b) => (a.ts < b.ts ? -1 : a.ts > b.ts ? 1 : 0));
        const f = u.searchParams.get('format') || 'json';
        if (f === 'json') return json({ rows });
        const cell = (v) => '"' + (typeof v === 'string' ? v : JSON.stringify(v)).replace(/"/g, '""') + '"';
        const body = f === 'csv' ? '\ufeffसमय,लेन-देन,प्रश्न,स्रोत,चरण,विवरण\n' + rows.map((r) => [r.ts, r.tx, r.query, r.source, r.step, r.detail].map(cell).join(',')).join('\n')
          : rows.map((r) => JSON.stringify(r)).join('\n');
        res.writeHead(200, { 'content-type': f === 'csv' ? 'text/csv; charset=utf-8' : 'application/x-ndjson; charset=utf-8', 'content-disposition': `attachment; filename="acharya-audit.${f === 'csv' ? 'csv' : 'jsonl'}"` });
        return res.end(body);
      }
      if (req.method === 'GET' && u.pathname === '/api/rag') {      // केवल खोज, मॉडल के बिना
        const q = u.searchParams.get('q') || '';
        return json({ q, book: BOOK.search(q, 5).map((h) => ({ id: h.chunk.id, title: h.chunk.title, crumb: h.chunk.crumb, page: h.chunk.page, score: +h.score.toFixed(2), mantras: h.mantras.length, preview: h.chunk.text.slice(0, 200) })),
          lakshmi: lakshmiIndex ? RAG.search(lakshmiIndex, q, 4).map((h) => ({ title: h.chunk.title, step: h.chunk.step, score: +h.score.toFixed(2) })) : [] });
      }
    }
    if (req.method === 'POST' && req.url === '/api/contact') {        // "संपर्क करें" का संदेश: .contact/messages.jsonl में जुड़ता है (gitignored); ईमेल नहीं भेजता
      let body = ''; for await (const c of req) { body += c; if (body.length > 20000) throw new Error('too large'); }
      const j = JSON.parse(body || '{}'), clip = (v, n) => String(v || '').replace(/[\u0000-\u001F]+/g, ' ').trim().slice(0, n);
      const say = (code, o) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' }); return res.end(JSON.stringify(o)); };
      if (j.site) return say(200, { ok: true });                                   // छिपे खाने में कुछ हो = बॉट: चुपचाप छोड़ दें
      const ip = req.socket.remoteAddress || '?', now = Date.now();
      contactHits.set(ip, (contactHits.get(ip) || []).filter((t) => now - t < 60000).concat(now));
      if (contactHits.get(ip).length > 5) return say(429, { ok: false, code: 'rate', error: 'बहुत जल्दी-जल्दी संदेश आए; एक मिनट बाद फिर कोशिश कीजिए।' });
      const m = { ts: new Date().toISOString(), name: clip(j.name, 60), reach: clip(j.reach, 80), message: clip(j.message, 2000) };
      if (!m.name || m.message.length < 5) return say(400, { ok: false, code: 'invalid', error: 'नाम और कम से कम 5 अक्षर का संदेश लिखिए।' });
      fs.mkdirSync(path.join(__dirname, '.contact'), { recursive: true });
      fs.appendFileSync(path.join(__dirname, '.contact', 'messages.jsonl'), JSON.stringify(m) + '\n');
      console.log('संपर्क संदेश मिला:', m.name);
      return say(200, { ok: true });
    }
    if (req.method === 'POST' && req.url === '/api/chat') {
      let body = '';
      for await (const c of req) { body += c; if (body.length > 12e6) throw new Error('too large'); }
      const out = await chat(JSON.parse(body));
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify(out));
    }
    let urlPath; try { urlPath = decodeURIComponent(req.url.split('?')[0]); } catch (e) { res.writeHead(400); return res.end('bad url'); }   // %20 वाले फ़ाइल-नाम भी चलें
    if (urlPath.includes('\0')) { res.writeHead(400); return res.end('bad url'); }
    const file = path.join(__dirname, 'public', urlPath === '/' ? 'home.html' : urlPath === '/trace' ? 'trace.html' : ROUTES[urlPath.replace(/\/$/, '')] ? ROUTES[urlPath.replace(/\/$/, '')] : path.normalize(urlPath).replace(/^(\.\.[/\\])+/, ''));
    if (!file.startsWith(path.join(__dirname, 'public')) || !fs.existsSync(file)) { res.writeHead(404); return res.end('not found'); }
    const size = fs.statSync(file).size, type = MIME[path.extname(file)] || 'application/octet-stream';
    const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (m) {                                         // ऑडियो के टुकड़े माँगने पर (ठहराव बराबर करने के लिए आगे-पीछे जाना)
      const a = m[1] === '' ? size - parseInt(m[2], 10) : parseInt(m[1], 10);
      const b = m[1] === '' || m[2] === '' ? size - 1 : Math.min(parseInt(m[2], 10), size - 1);
      if (!(a >= 0 && a <= b && a < size)) { res.writeHead(416, { 'content-range': 'bytes */' + size }); return res.end(); }
      res.writeHead(206, { 'content-type': type, 'cache-control': 'no-store', 'accept-ranges': 'bytes', 'content-range': `bytes ${a}-${b}/${size}`, 'content-length': b - a + 1 });
      return fs.createReadStream(file, { start: a, end: b }).pipe(res);
    }
    if (/\.(jpe?g|png|webp|gif|svg|ico|woff2?)$/i.test(file)) {   // चित्र/फ़ॉन्ट: ब्राउज़र में कैश (एक हफ़्ता) + ETag से 304; बदलने पर ETag बदल जाता है
      const st = fs.statSync(file), etag = 'W/"' + st.size.toString(36) + '-' + Math.floor(st.mtimeMs).toString(36) + '"';
      if (req.headers['if-none-match'] === etag) { res.writeHead(304, { etag, 'cache-control': 'public, max-age=604800, stale-while-revalidate=86400' }); return res.end(); }
      res.writeHead(200, { 'content-type': type, 'cache-control': 'public, max-age=604800, stale-while-revalidate=86400', etag, 'content-length': size });
      return fs.createReadStream(file).pipe(res);
    }
    res.writeHead(200, { 'content-type': type, 'cache-control': 'no-store', 'accept-ranges': 'bytes', 'content-length': size });
    fs.createReadStream(file).pipe(res);
  } catch (e) {
    console.error(e.message); OBS.fail(e, 500);
    res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ offline: true, reply: 'क्षमा कीजिए यजमान, कुछ बाधा आ गई।', intent: 'chat' }));
  }
};
http.createServer(async (req, res) => {
  if (req.url.startsWith('/admin/api/')) { if (await ADMIN.handle(req, res)) return; }          // व्यवस्थापक: अलग प्रवेश-द्वार, सत्र ज़रूरी
  if (req.url.split('?')[0].replace(/\/$/, '') === '/admin') res.setHeader('x-robots-tag', 'noindex');
  return OBS.wrap(req, res, handle);
}).listen(PORT, () => {
  if (!API_KEY) import('@anthropic-ai/claude-agent-sdk').then((m) => { sdk = m; spawnWarm(); }).catch(() => {});
  console.log(`आचार्य जी तैयार हैं: http://localhost:${PORT}`);
});
