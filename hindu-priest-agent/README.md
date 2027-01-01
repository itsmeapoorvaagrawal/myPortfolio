# आचार्य जी: Hindi-only Hindu priest voice agent

Standalone Node app (separate from the Next.js site). Claude plays a Hindu priest
who performs poojas for the Yajman: Hindi-only, shlokas in Hindi/Sanskrit,
text/voice/image input, interrupt-clarify-resume.

## Run
    cd hindu-priest-agent
    npm install
    node server.js
Open http://localhost:3000 in Edge or Chrome (hi-IN voice and mic).

Auth: with `ANTHROPIC_API_KEY` set it calls the API directly; otherwise it uses the
Claude Agent SDK with your Claude login (personal testing only). One-time login:
`node_modules\@anthropic-ai\claude-agent-sdk-win32-x64\claude.exe auth login`.
If neither works the page falls back to a limited keyword-based offline mode.

## Flow
1. Yajman picks one of six ready poojas, or names any other Hindu pooja (Claude
   builds it on the standard skeleton, using only mantras it is sure of).
2. Priest lists the preparation (bath, place, direction, day) and the samagri, and
   waits until the Yajman says "मैं तैयार हूँ". He then states the benefit and the
   do/don't notes.
3. Pooja runs step by step. At a few easy mantras the priest asks the Yajman to
   repeat it and checks the spoken or typed reply; after 3 misses it moves on.
   Longer paath (Rudrashtakam, Hanuman Chalisa, ...) are optional: the priest asks yes/no first.
4. The Yajman can interrupt any time: the priest restates the ask, answers, then resumes.
5. After a pooja finishes, another can be started without repeating the first.

## Recorded voices (optional, better pronunciation)
Mantras and shlokas can be played from audio files instead of the browser voice.
Files are generated with the open-source Indic Parler-TTS through its Hugging Face Space
(no key or GPU needed; free GPU quota is limited, so large runs may need retries).

    node tools/export-jobs.js                      # list of texts to record -> tools/audio-jobs.json
    node tools/generate-audio.js --samples         # a few mantras in 2 voices, then open /samples.html to listen
    node tools/generate-audio.js --all --speaker Aryan   # record everything (resumable)

The app looks up each shloka by a hash of its text in public/audio/manifest.json and plays the file;
if a file is missing or fails it falls back to the browser voice. To use a real pandit's recording,
replace a file in public/audio/ with the same name.

## Lakshmi pooja from a document (RAG)
The Lakshmi (Diwali) pooja follows only one supplied PDF ("दीपावली पूजन विधि और मंत्र", 4 pages).
- `public/knowledge/lakshmi.js` holds that document: samagri, preparation, the 36 ordered steps and the mantras,
  transcribed faithfully (only clear print errors fixed; every deviation is listed in its `notes`).
- The pooja steps, samagri and instructions for Lakshmi come only from it. Nothing is added from outside
  (no echo checks, optional paath, karpur aarti or closing shanti step).
- `public/rag.js` is a small BM25 retriever (no GPU, no external service). For every message about the Lakshmi pooja the
  server retrieves the most relevant passages and gives them to the priest with the full step order; the priest answers only from
  them and says "this is not in the document" otherwise.
- Test retrieval yourself: `node tools/rag-search.js "कलश में क्या रखें"`
- Sankalp placeholders {नाम}, {गोत्र}, {स्थान}: the priest asks the Yajman for name, gotra and city or village before starting.
- If `public/knowledge/lakshmi.js` is missing, the app falls back to the generic Lakshmi pooja.
- The knowledge folder is git-ignored by default (it is derived from a copyrighted article); remove that line from .gitignore to commit it.

## Files
- `server.js`: Claude call (API or Agent SDK), system prompt, Hindi-only guard
- `public/poojas.js`: pooja catalog, shlokas, custom-pooja builder
- `public/index.html`: UI, voice, pooja runner, echo check, interruption handling

## Noise and echo handling (microphone)
The page listens through the browser's speech recognizer, so a cough, a bell, a TV or the priest's own voice coming back
through the speaker could stop the pooja. Settings (top bar):
- **शोर से बचाव** (on by default): the priest is interrupted only by 2+ words spoken for about half a second, or a full sentence
  recognised with decent confidence; stop words ("रुकिए", "रुको", "आचार्य जी") always work. What the priest said in the last
  ~25 s is remembered and anything that matches it (his own echo) is ignored. The mic is ignored while he chants a shloka and
  while you repeat along (sankalp and repeat-after-me steps).
- **पुश-टू-टॉक**: the mic listens only while Space (or the mic button) is held. Best for a noisy room or during aarti.
- After a false stop with no clear command, the pooja resumes by itself in about 4 seconds (`AUTO_RESUME_MS` in `index.html`).
- Headphones remove echo completely.

## पुस्तक से विधि-खोज (RAG)
स्कैन की हुई पुस्तक (कॉपीराइट; `knowledge-src/` gitignored है) से प्रश्नों के उत्तर:
1. `node tools/ocr-book.js <book.pdf>` — हर पृष्ठ का OCR → `knowledge-src/ocr/pNNN.json` (API key हो तो API, वरना Claude Code लॉगिन; दोबारा चलाने पर पूरे पृष्ठ छूट जाते हैं)
2. `node tools/build-kb.js` — शीर्षक-आधारित अंश + अलग मंत्र-अंश → `knowledge-src/kb.json`
3. `node tools/book-search.js "संध्या कैसे करें"` — खोज की जाँच
4. सर्वर चालू होने पर `kb.json` मिलते ही अपने-आप प्रश्नों के साथ संबंधित अंश (`book.js`: BM25 + मंत्र-अंश का खंड में मेल + शीर्षक पर बढ़त) मॉडल को जाते हैं; `kb.json` न हो तो कुछ नहीं बदलता।

## ट्रेस पेज
`http://localhost:3000/trace` (केवल इसी कंप्यूटर से): हर लेन-देन (यजमान का एक संदेश) का पूरा सफ़र —
1. इनपुट: प्रश्न, माध्यम (टाइप / आवाज़ + पहचान-भरोसा / बटन / होम-खोज), पूजा की स्थिति
2. सर्वर की समय-रेखा (हर चरण पर मिलीसेकंड)
3. RAG: खोजा गया रूप, रोक-शब्द हटे शब्द, हर अंश के अंक और *क्यों* (कौन-से शब्द/3-ग्राम, शीर्षक-बढ़त), बस-कटे अंश और कटने की सीमा
4. मॉडल को गया पूरा संदेश, मॉडल के प्रयास और कच्चा उत्तर, हिंदी-जाँच
5. निर्णय: intent, pooja_id, library, और मॉडल का बताया *कारण* (`why`; यह उसका लिखा स्पष्टीकरण है, भीतरी सोच नहीं)
6. अंतिम उत्तर
7. आवाज़: हर पंक्ति किस स्रोत से बजी (हॉस्टेड Google/ElevenLabs / Aryan रिकॉर्डिंग / ब्राउज़र) और क्यों; सर्वर TTS का कैश-हिट/त्रुटि
हर लेन-देन का पूरा लॉग `.txt`/`.json` फ़ाइल के रूप में उतारा जा सकता है। ऊपर "केवल खोज परखें" से बिना मॉडल के RAG जाँचिए। डेटा `.trace/trace.jsonl` में (gitignored, इसमें यजमान के प्रश्न होते हैं)।

## RAG-only परीक्षण मोड (होम पेज)
`public/home.html` में `const RAG_ONLY = true;` रहते होम की खोज (टाइप, सुझाव, माइक) किसी मॉडल को नहीं बुलाती: `/api/search` केवल पुस्तक (और लक्ष्मी विधि) से अंश लौटाती है, मंत्र अलग दिखते हैं, और हर खोज ट्रेस में पूरे ऑडिट के साथ दर्ज होती है। ट्रेस पेज के "पूरा ऑडिट लॉग" टैब में सारी घटनाएँ समय-क्रम में हैं (CSV/JSONL उतार सकते हैं)। पुराना व्यवहार (खोज से आचार्य जी खुलें) चाहिए तो `RAG_ONLY = false`।
शब्द-मेल के बिना केवल अक्षर-समूह के संयोग से आए परिणाम हटाए जाते हैं (ऑडिट में "कटा" स्थिति के साथ दिखते हैं)।

हिंग्लिश (रोमन अक्षरों में) प्रश्न भी चलते हैं: `hinglish.js` शब्दकोश + ध्वनि के आधार पर देवनागरी बनाता है (`sandhya kaise kare` → संध्या कैसे करें) और ट्रेस में "हिंग्लिश → देवनागरी" चरण दिखता है। कोई शब्द न बैठे तो उसे `hinglish.js` के `DICT` में जोड़िए।

## खोज-परिणामों में सार और आवाज़ (होम पेज)
हर परिणाम में ऊपर **सार** (स्पीकर-बटन के साथ) और उसके नीचे **पुस्तक का अंश** है; हर मंत्र के पास भी अपना स्पीकर। डिफ़ॉल्ट सार बिना मॉडल का है: प्रश्न से सबसे मेल खाते वाक्य, चिपकी विभक्ति अलग (`जपकी` → `जप की`)। "AI सार" चालू करने पर (केवल शीर्ष 3 परिणामों के लिए, `/api/summary`) सरल हिंदी या English में नया सार बनता है, यही अकेली जगह है जहाँ मॉडल बुलाया जाता है। आवाज़: हॉस्टेड (Google/ElevenLabs, `/api/tts`), न चले तो ब्राउज़र की आवाज़; English केवल ब्राउज़र की आवाज़ से। सार, भाषा, सुनना शुरू/रुका/पूरा और TTS का कैश/त्रुटि सब ट्रेस में दर्ज होते हैं।

## आवाज़ों की तुलना (Google)
`GOOGLE_TTS_API_KEY=... node tools/voice-audition.js` सारी Chirp 3 HD हिंदी आवाज़ों में वही 5 मंत्र (+ एकदन्तं श्लोक, और `--text` से अपना) बनाकर `tools/samples/voice-audition/audition.html` में एक तालिका देता है (पहली पंक्ति अभी की Aryan रिकॉर्डिंग)। हर आवाज़ को अंक/टिप्पणी दीजिए; "क्रम दिखाइए" जीतने वाली आवाज़ का `GOOGLE_TTS_VOICE` बताता है। विकल्प: `--voices Charon,Aoede,Kore`, `--family all` (Neural2/Wavenet भी), `--rate 0.85` (धीमी गति), `--dry` (केवल गिनती)। बनी फ़ाइलें कैश रहती हैं।

## आवाज़ का क्रम
`public/index.html` में `GOOGLE_EVERYWHERE = true`: बातचीत, पूजा के श्लोक और **मेनू (मंत्र संग्रह) के मंत्र**, सब पहले Google Charon से; वह न चले तो Aryan की रिकॉर्डिंग, फिर ब्राउज़र की आवाज़। मेनू के मंत्र फिर से रिकॉर्डिंग-पहले चाहिए तो `false`।

## मंत्र और श्लोक संग्रह अब पूरा पेज है
होम के "मंत्र जाप" टाइल पर टैप करने पर `index.html#library` खुलता है: साइड-ओवरले नहीं, पूरा पेज (ऊपर बाईं ओर पीछे का तीर होम पर लौटाता है; देवता टाइल-ग्रिड में हैं, मंत्र कार्ड-ग्रिड में; खोज नहीं है; "अनुकूलन" बटन में अर्थ भी बोलना, आवाज़ और गति की पसंद)। ऐप के शीर्ष का हैमबर्गर हटा दिया गया। होम के हैमबर्गर में केवल चार मुख्य पेज हैं: पूजन, पंचांग, भजन कीर्तन, मंत्र जाप।

## प्रोफ़ाइल, संपर्क, साइन आउट (होम के हैमबर्गर में)
- हैमबर्गर के ऊपर उपयोगकर्ता की फ़ोटो और नाम (फ़ोटो न हो तो नाम का पहला अक्षर या कमल), फिर चार मुख्य पेज, फिर "प्रोफ़ाइल" और "संपर्क करें", सबसे नीचे "साइन आउट"।
- `profile.html` (साइन आउट केवल हैमबर्गर में है): फ़ोटो (256 px में काटकर), नाम, गोत्र, नगर। यह **इसी डिवाइस के localStorage** में रहता है (`profile-store.js`), सर्वर पर नहीं जाता। ऐप (आचार्य जी) इसे पढ़कर नाम/गोत्र बार-बार नहीं पूछता, और बातचीत में बताया नाम/गोत्र यहाँ वापस सहेज लेता है।
- **साइन आउट** अभी खाता-लॉगआउट नहीं है (ऐप में लॉगिन है ही नहीं): यह इस डिवाइस का सारा स्थानीय डेटा (प्रोफ़ाइल, फ़ोटो, सेटिंग) मिटाकर अतिथि मोड में लौटाता है। सच्चे खाते (अलग-अलग डिवाइस पर वही प्रोफ़ाइल) के लिए लॉगिन सेवा चाहिए।
- `contact.html`: संदेश-फ़ॉर्म → `/api/contact` → `.contact/messages.jsonl` (gitignored, ईमेल नहीं जाता; एक आईपी से मिनट में 5 तक, छिपे खाने वाला बॉट-फ़िल्टर)। अपने ईमेल/फ़ोन दिखाने के लिए `contact.html` में `CONTACT = {...}` भरिए।

## भाषा (English / हिन्दी): दो अलग सेटिंग
- **पेज की भाषा** (होम, प्रोफ़ाइल, संपर्क, ऐप का प्रवेश/बातचीत/नियंत्रण, मंत्र संग्रह और उसका "अनुकूलन"): **डिफ़ॉल्ट हिन्दी**; प्रोफ़ाइल में "भाषा" चुनकर Save दबाने पर बदलती है (localStorage `acharya.lang`)।
- **हैमबर्गर मेनू की भाषा**: **डिफ़ॉल्ट English**; मेनू की अपनी "Language" पट्टी से बदलती है, पेजों की भाषा पर असर नहीं (`acharya.menuLang`)।
- साइन आउट दोनों को डिफ़ॉल्ट पर लौटा देता है।
- `public/i18n.js`: होम/प्रोफ़ाइल/संपर्क के कुंजी-आधारित शब्दकोश (`data-i18n`); `public/i18n-app.js`: ऐप के हिंदी UI-शब्दों का अंग्रेज़ी शब्दकोश + पैटर्न, जो DOM में अपने-आप लगता है (नया UI-शब्द हो तो वहाँ जोड़िए)।
- **हमेशा हिंदी रहता है**: पूजा के नाम, श्लोक, निर्देश, अर्थ, देवताओं के नाम और आचार्य जी की बातचीत/आवाज़ (पुरोहित हिंदी-केवल हैं)।

## ऐप-आइकन और लोगो
`public/icons/` में दिया हुआ आइकन अलग-अलग आकारों में: ब्राउज़र-टैब (`favicon.ico`, `favicon-16/32/48.png`), होम-स्क्रीन/ऐप (`icon-192.png`, `icon-512.png`, Android `icon-maskable-512.png`, iOS `apple-touch-icon.png`) और पेजों के ऊपर-बाएँ का लोगो (`logo.png`, `logo-96.png`)। `public/manifest.webmanifest` ब्राउज़र में "ऐप जोड़ें/इंस्टॉल" और Android पैकेजिंग के लिए है। होम पेज का तीन-पत्ती कमल जस-का-तस है।

## देवताओं की फ़ोटो (मंत्र पेज)
`public/img/deities/<id>.jpg|png|webp`: मंत्र पेज के हर देवता की गोल फ़ोटो (id: ganesh, shiv, vishnu, lakshmi, durga, hanuman, ram, krishna, saraswati, surya, general, satyanarayan); जो फ़ाइल न हो वहाँ बीज-अक्षर वाला गोला दिखता है। अपनी फ़ोटो उसी नाम से रख दीजिए (पुरानी का दूसरा एक्सटेंशन हो तो उसे हटाइए)। `tools/fetch-deity-images.js` विकिमीडिया कॉमन्स से फ़ोटो उतार सकती है, पर उनके लाइसेंस (कुछ CC BY-SA) में साभार देना होता है।

## Home: today's panchang and AI note

The landing page shows the day's panchang for the town in Profile (a built-in list of Indian cities; anything else uses New Delhi):
tithi, nakshatra, yoga, sunrise/sunset, Abhijit muhurat and Rahu Kaal. These are **computed in code** (`panchang.js`, no
service, no model; Lahiri ayanamsa, purnimanta month names; adhik/kshaya tithi are not handled). The AI part is the short
summary, lucky colour/number/direction and "आज का उपाय": `GET /api/daily` calls the model once per day per
(town, rashi, language) and caches the answer in memory and in the browser. If the model is unavailable the same fields come from a
weekday/tithi table instead (badge says "पंचांग से" instead of "✦ AI सार"). To use a different model, change only
`generateDaily()` in `server.js`; set `DAILY_AI=off` to disable the model call. The four sections are a bottom bar on this page.

## Languages: Hindi, English, Marathi, Gujarati, Tamil, Telugu

Page language is set in Profile (default Hindi); the hamburger menu has its own language (default English).
- **Screens, labels, panchang names, pooja and mantra content** (names, steps, meanings, materials; never the shloka/mantra text itself) are
  translated ahead of time into `public/i18n-gen/<lang>.js|json` by `node tools/translate.js [--lang ta,te,mr,gu]` (uses Claude through your
  login or `ANTHROPIC_API_KEY`; re-runnable, resumes from `tools/i18n-work/`). They are **machine translations: have a native reader check them**.
  After editing Hindi text in `poojas.js`, `mantras.js`, `i18n.js` or `panchang.js`, run the tool again.
- **Priest replies and the daily AI note** are written by the model in the chosen language (`lang` is sent with each chat request);
  mantras and shlokas stay in Devanagari Sanskrit.
- **Voice:** the hosted voice follows the script of the text (Telugu, Tamil, Gujarati, Devanagari → Hindi, Latin → Indian English) by swapping the
  locale in `GOOGLE_TTS_VOICE` (e.g. `hi-IN-Chirp3-HD-Charon` → `te-IN-Chirp3-HD-Charon`). Microphone recognition uses the chosen language.
- Still Hindi everywhere: the Lakshmi pooja book flow (`knowledge/`), and Hindi keyword shortcuts for voice commands (other languages go through the model).

## Aarti & Bhajan page (`aarti.html`)

Tabs for Aarti and Bhajan, an "aaj ki aarti" card by weekday, deity filter, and a sing-along view (lyrics in large text, text size, repeat,
speed, seek, mini-player while browsing). Audio is **your own recordings** in `public/audio/aarti/<id>.mp3` (see the README there); with no
recording the lyrics still show. Lyrics live in `public/aartis.js` (traditional texts; please proofread). Titles and deity names are
translated by `tools/translate.js` like the rest. Audio stops when you leave the page.

## One header on every page

`public/shell.css` defines the shared top bar used by Home, Poojan, Mantra, Aarti & Bhajan, Profile and Contact:
`[← back] [logo] [title] ........ [page buttons]` (Home has the menu button instead of ←). Back goes up one level (a deity page → deity list → home);
page buttons sit on the right (‹ › for deities, text size for aarti lyrics).

## Legal pages

`/privacy`, `/terms` and `/account/support` (the contact form) are served by the app itself (`privacy.html`, `terms.html`, `contact.html`), so
on `z-acharyaji.com` they resolve to `z-acharyaji.com/privacy` etc. The privacy and terms texts are **drafts** written from what the app actually does;
have them reviewed and fill in the "[date to be added]" and any company details. Text lives in `public/i18n.js` (keys `lg.*`); re-run
`node tools/translate.js --only ui` after editing.

## "Need Help?" assistant

A help button at the top right of every page opens a small chat (bottom sheet on phones, panel on desktop). Seven common questions are answered
from fixed texts (translated into all six languages); a typed question goes to `POST /api/help`, which answers only about using the app
(`HELP_SYSTEM` in `server.js` lists what the app does: update it when features change). Limits: 10 questions per minute per visitor, answers cached.
Questions about poojas or mantras are redirected to Acharya Ji in Poojan.

## Panchang page (`panchang.html`)

Month calendar (Sunday first) with each day's sunrise tithi, markers for Purnima, Amavasya and Ekadashi, Krishna-paksha tint, ‹ › month arrows,
"Today", and a jump sheet (tap the month title: pick a year and month, or choose a date; 1950 to 2100). Selecting a day shows its full panchang
below (beside the calendar on wide screens). The AI note appears only for today; other dates use the calculated table text. Month data comes from
`GET /api/panchang-month?month=YYYY-MM&place=`; the selected date is kept in the URL hash (`panchang.html#2027-03-14`).

### What the Panchang details show (tabs: auspicious/avoid times, Moon & Sun, Choghadiya)
Tithi (with end time, paksha, lunar month, Adhik flag), nakshatra, yoga, karana, Vikram Samvat and Shaka year,
sunrise/sunset, moonrise/moonset, Abhijit muhurat, Rahu Kaal, Yamaganda, Gulika Kaal, Choghadiya (day and night), moon sign and sun sign, festivals,
and the lucky colour/number/direction with the summary and remedy. All of it is calculated in `panchang.js` (no service). Festivals are found by
tithi rules (Amanta lunar months, Adhik months skipped, Bhadra avoided for Holika Dahan and Raksha Bandhan); I checked 2025 and 2026 against known dates,
but festival dates can differ by a day between traditions, so the page asks users to confirm with a local panchang. Vikram Samvat follows the Chaitra-start (north Indian) reckoning.

## After a pooja

The closing message ends with the blessing and no longer asks for another pooja; the pooja menu is not shown again in the chat. The user picks the next pooja from the main tiles.

## Admin console (`/admin`)

A separate, password-protected page for logs, traces, AI model requests/responses, internal tool calls, call history, analytics, concurrency, reports and the pooja workflow.

**Set up (once, on the server computer; never paste the password in chat or save it in a file):**
1. `node tools/admin-setup.js --totp` — type the admin password twice (hidden). It prints `ADMIN_PASSWORD_HASH`, `ADMIN_SESSION_SECRET` and `ADMIN_TOTP_SECRET`
   (PowerShell and bash forms). Put them in the server's environment, add the TOTP secret to an authenticator app, restart `node server.js`.
   Without `ADMIN_PASSWORD_HASH` the console stays disabled. Behind an https proxy also set `TRUST_PROXY=1` so cookies get `Secure`.
2. Open `/admin`, sign in with the password and the 6-digit code.

**Security:** scrypt-hashed password, optional TOTP, HttpOnly + SameSite=Strict session cookie (2 h idle / 8 h total), CSRF token on changes, 5 wrong tries lock an address for 15 minutes,
all admin responses `no-store`/`noindex`, admin sign-ins and changes are written to an audit list (Settings tab).

**What is recorded** (in `.admin-logs/`, outside `public/`, gitignored): every API call and page view with duration, status, language, a daily pseudonymous visitor id and a truncated IP;
for chat/daily/help the input and output; every AI call (system prompt by hash, messages, response, tokens, cost when known, errors); internal tool steps (TTS, panchang calculation, RAG search, cache hits);
concurrency per minute. Default retention 30 days (Settings), optional masking of names/emails/phone-like numbers. The Privacy Policy text says logs are kept up to 30 days.
Scale note: logs are plain daily JSONL files, which is fine for thousands of requests a day; use a database if traffic grows much beyond that.

**Pooja workflow tab:** every pause, wait, repeat-after-me and action-time for each pooja, step by step, with sliders to preview the effect. All numbers live in `public/pooja-timing.js` (read by both the app and the console);
per-step `wait`/`act`/`echo` are in `public/poojas.js`. `node tools/check-timing.js` verifies the app still uses them.


**Pooja settings tab (draft → publish → rollback):** change pauses and action times for all poojas, one pooja, or one step (action seconds, minimum wait, pause after instruction, sentence gap, repeat count and echo wait). *Save draft* only stores it in `.pooja-config/draft.json`; *Preview timeline* shows the Pooja workflow tab computed with the draft; *Publish* writes a numbered version (`.pooja-config/versions/N.json`, with a note and a change list) that the app reads from `GET /api/pooja-config`; *Roll back* publishes an older version again as a new version, so history is never lost. Out-of-range values are ignored on save, and a step's setting is ignored if the step's title in `poojas.js` no longer matches (so reordering a pooja cannot apply wrong timings). Every draft, publish and rollback is written to the admin activity list. `.pooja-config/` is gitignored; back it up with the server data.

**Pooja runs tab:** the app sends one record per pooja (`POST /api/pooja-run`: pooja id, settings version, language, outcome completed/abandoned, and per step the time taken, planned silence, interruptions, skipped optional step). No names, gotra, voice or free text are sent. Records follow the same retention as other logs. The tab shows completion rate, where people stop, interruptions per visit, and flags problem steps (at least 3 visits and either 0.5+ interruptions per visit or 15%+ of runs stopping there); use it to decide what to change in Pooja settings.
## Panchang accuracy check

To measure the Panchang calculation against an independent astronomy library, run `npm install --no-save astronomy-engine` and then `node tools/accuracy-check.js [--years 2024-2032] [--json]`. It compares Sun/Moon longitude, tithi end time, sunrise/sunset and moonrise, not festival dates. (The public "method and accuracy" page was removed.)

## App search

A 🔍 button in every header opens search over poojas, mantras, aartis/bhajans, festivals, tithis and help (`public/search.js`, styles in `shell.css`, index built by `search-index.js` and served at `/api/find-index`; `/api/find-fest?year=` gives festival dates for any year 2020 to 2100, `/api/find-log` records searches). Matching runs in the browser with no AI: Hindi, Roman typing and spelling slips are matched through a consonant skeleton ("hanuman chalsa" finds हनुमान चालीसा and shows "did you mean"), titles follow the chosen app language, and "diwali 2027" shows the computed date. "Ask AcharyaJi" appears for questions and empty results and is used only when tapped. Text from the copyrighted Lakshmi book is never indexed. Add nicknames in `ALIASES` in `search-index.js`; add test queries in `tools/check-search.js` and run it before release. Admin → **Searches** lists what visitors look for and which searches found nothing (only the words are stored; emails and long numbers are masked; same retention as other logs). Press `/` on any page to open search.

## Admin content (aarti, bhajan, mantra, pooja)

Admin → **Content** has four pages (Aarti, Bhajan, Mantra, Pooja) to add or edit content without code changes. Flow: edit → **Save to draft** → **Preview in app** (a 30-minute cookie makes the app show the draft in that browser only, with a red banner) → **Publish** (a numbered version with your name and note) → **Roll back** any time (history shows who changed which item and fields; every action is in the admin activity list). Publishing needs your name and, for each new or changed item, the "I have the right to publish this" tick.

- **Storage:** `.content/` (gitignored): `draft.json`, `versions/N.json`, `published.json`, `last-good.json`, `previous.json` and staged uploads. The server applies the published overlay on top of the built-in lists in `poojas.js`, `mantras.js`, `aartis.js` (`public/content-merge.js`); the browser gets it from `/content-overlay.js`. Built-in items are never deleted: editing makes an override, "Revert to built-in" removes it, "Hide" hides it. If the live file is damaged the server falls back to `last-good.json`, then to the built-in lists. Back `.content/` up with the server data.
- **Audio and images:** aarti/bhajan recordings go to `public/audio/aarti/<id>.<ext>` on publish (the same place and naming you already use); a mantra recording is saved as `public/audio/uploads/<hash>.<ext>` and listed in `public/audio/uploads/manifest.json` (plays instead of the generated voice; re-upload if you change the mantra text); covers go to `public/img/uploads/`. Files are checked by type and size (audio 15 MB, image 3 MB). These upload folders are gitignored.
- **Languages:** write in Hindi, press **Auto-translate** for Marathi, Gujarati, Tamil and Telugu, read them, then **Approve all**. Unapproved translations are never shown to visitors (they see Hindi).
- **Everywhere:** new items appear in the Aarti/Bhajan page, the Mantra library, the pooja menu, app search, the Pooja workflow/settings/runs tabs and AcharyaJi's pooja and mantra list, with no restart.
- Book-based poojas (the licensed Lakshmi data) are locked and cannot be edited here.

## Profile: name in your language's script

If the app language is Hindi, Marathi, Gujarati, Tamil or Telugu and the name, gotra or town is typed in English letters, Profile shows an editable spelling in that script (Apoorva → अपूर्वा) from `POST /api/translit` (transliteration by the AI service, rate-limited, text not stored; the request log hides the model text). Both the original and the confirmed spelling are kept in the browser (`loc` in the profile); poojas, the home greeting and AcharyaJi use the spelling in the current language, while lookups such as the Panchang town keep the original. Changing the typed text drops the old spelling. The Privacy text mentions this.

## Live darshan (YouTube)

Bottom-nav **Darshan** (`/darshan`) lists temples from `data/darshan.json` and plays each temple's own YouTube live stream with YouTube's official player. Nothing is downloaded, recorded, proxied or overlaid.

**Add a temple:** add an entry to `data/darshan.json` (restart not needed): `id` (small English letters, digits, -), `hi`, `en`, `place`/`state` ({hi,en}), `channelId` (the `UC…` id of the temple's OFFICIAL YouTube channel), `timings` (text hint), optional `officialUrl`, `deity`. Only add a temple whose official trust runs the channel, and check that its live videos can be embedded (open one on YouTube, Share → Embed). Entries with a bad `id` or `channelId` are ignored.

**How it plays.** The player is created only after the visitor presses *Watch live*, so nothing goes to YouTube before that (autoplay with a tap). With a `YOUTUBE_API_KEY` (run `node tools/set-key.js YOUTUBE_API_KEY`, which asks for it with hidden typing and writes the gitignored `.env.local`) the server asks the YouTube Data API, at most once per temple per 5 minutes and about 2 quota units each, whether the channel is live now, whether that video allows embedding and whether it is marked made for kids (such videos are not embedded; a "Watch on YouTube" link is shown instead). Without a key the page falls back to YouTube's channel live embed (`embed/live_stream?channel=…`), which is not in YouTube's documented parameter list, so a key is recommended. The key never reaches the browser.

**YouTube terms the feature follows** (YouTube API Services Terms, Developer Policies, Required Minimum Functionality; re-read them when they change):
- Use the official embedded player (`youtube-nocookie.com`), unmodified, at least 200×200 (we use 16:9, full width); nothing over or in front of it; no hover/touch actions on it; one autoplaying player at a time; autoplay only after the user's tap.
- Referer must be sent so YouTube can identify us: `referrerpolicy="strict-origin-when-cross-origin"` and the `origin` parameter.
- Do not download, cache, store, separate audio, or play from a background player; do not charge or gate viewing; no ads or sponsorship on or around the player without YouTube's approval.
- Show that YouTube is the source ("Video: YouTube …") and link the YouTube Terms of Service and the Google Privacy Policy; our Terms say users agree to the YouTube Terms of Service when using Live Darshan; our Privacy page discloses the YouTube/Google data collection and ads (both added in this feature and translated; have them reviewed).
- Check embeddability and Made-for-Kids status before embedding (done when a key is set). Made-for-Kids videos may be embedded if tracking is off (Developer Policies III.E.4.j): we use youtube-nocookie.com, the player is created only after the visitor taps, we do not use the IFrame API and send no player events anywhere. Please have this reviewed with the other legal text.
- The temples' channels remain theirs: we link to the channel and the official site, show their timings as a hint, and a stream can be offline or removed at any time.

Search (🔍) finds temples, and the Admin → Requests tab shows `darshan` requests (which temple and whether it was live).

**Tentative timings per temple.** A temple's `schedule` in `data/darshan.json` (groups of label/time rows, optional note, `source` {name, url} and `checked` date) is shown under the player with a "tentative" note. Only add timings read from the temple's OWN official page (or its trust/committee), with the page URL and the date checked; never copy aggregator sites. Do not compute "typical" live hours from YouTube data: YouTube's Developer Policies forbid derived metrics and storing API data beyond 30 days. A temple with no `schedule` simply shows none.

## Mantra Jaap: live counter (full-screen jaap mode)

Starting a jaap (count or minutes) opens a full-screen "जप" view with one ring: the large number is what is **left** (repeats left in count mode, time left in timer mode) and a small line inside the ring gives the other figure ("पूर्ण 3 / 108" in count mode, "अब तक 12 बार" in timer mode). There are no estimate boxes. The number turns red for the last 5 repeats (or 30 seconds); pause shows a "Paused" tag; screen readers are updated every 10 repeats (every minute in timer mode). The screen is kept awake where the browser supports it. Completion shows the total repeats and time with "फिर से करें" / "बंद करें". The ⌄ button minimizes it to a pill at the bottom (above the mantra library, which used to hide the old bar); "पूरी स्क्रीन" reopens it.

## सूचनाएँ, रिमाइंडर और मेरा कैलेंडर

- **कहाँ:** हर पेज के शीर्ष में 🔔 (अपठित गिनती) → `notifications.html`; ☰ मेनू में "सूचनाएँ और रिमाइंडर", "सूचना सेटिंग", "मेरा कैलेंडर"; पंचांग पेज में 📅, "+ रिमाइंडर" और "राहुकाल से पहले याद दिलाएँ"; लाइव दर्शन के मंदिर में "लाइव होने पर बताएँ"।
- **कोड:** `public/notify.js` (इंजन, हर पेज में), `notifications.html` (इनबॉक्स: सभी/आज/आने वाले), `notify-settings.html` (श्रेणी-वार चालू/बंद + समय, शांत समय, परीक्षण), `my-calendar.html` (महीना, तिथि/तारीख़ अनुसार रिमाइंडर, सुझाव, `.ics` निर्यात), `notify.css`।
- **डेटा:** सब कुछ ब्राउज़र के localStorage में (`acharya.notif.*`, `acharya.reminders`); सर्वर पर कोई नाम/तारीख़ नहीं जाती। पंचांग `/api/panchang-month` और `/api/panchang` से।
- **सीमा (वेब):** सूचना तभी दिखती है जब ऐप खुला हो। छूटी हुई सूचनाएँ लौटने पर इनबॉक्स में मूल समय के साथ जुड़ती हैं (सिर्फ़ चालू करने के बाद की)। पीछे चलने वाली सूचना के लिए फ़ोन ऐप (स्थानीय अलार्म + push) चाहिए।
- **व्रत की तारीख़:** सूर्योदय की तिथि से (एकादशी, प्रदोष=त्रयोदशी, संकष्टी=कृष्ण चतुर्थी, पूर्णिमा, अमावस्या)। प्रदोष/संकष्टी का सटीक दिन कभी पिछले दिन हो सकता है; किसी पंचांग से मिलान करवाइए। तिथि-रिमाइंडर में अगर सूर्योदय पर वह तिथि पड़ी ही नहीं (क्षय तिथि), उस माह कोई तारीख़ नहीं दिखती।
- **भाषा:** नई कुंजियाँ `nt.* ns.* nm.* nv.* nc.* sg.* nd.*` (`tools/notify-strings.py` से `public/i18n.js` में); mr/gu/ta/te मशीन-अनुवाद हैं, जानकार से पढ़वाइए।

## लाइव दर्शन (नया रूप)

- **सूची:** खोज, फ़िल्टर (सभी / अभी लाइव / फ़ॉलो किए / राज्य), "अगली आरती" कार्ड (फ़ॉलो किए मंदिरों में, वरना सभी में) उलटी गिनती के साथ, "अभी लाइव" पट्टी, हर मंदिर पर स्थिति-बैज और 🔔 फ़ॉलो।
- **मंदिर पेज:** अगली आरती की उलटी गिनती, "लाइव होने पर बताएँ", "आरती से 10 मिनट पहले याद दिलाएँ", आधिकारिक समय-सारणी (स्रोत और जाँचने की तारीख़), मंदिर की फ़ोटो (हो तो) और उसका श्रेय।
- **आज की सभी आरतियाँ** (`darshan-aarti.html`): सभी मंदिरों की आज की आरतियाँ समय-रेखा में (बीत गई / अभी / आगे), ⏰ से 10 मिनट पहले की याद।
- **समय की गणना:** `public/darshan-times.js`, केवल `data/darshan.json` के `schedule` से और भारतीय समय (IST) में। ऋतु वाले समूह (Winter/Summer) और "Sunset" जैसे समय छोड़े जाते हैं; किसी समूह पर `"season": {"from":"MM-DD","to":"MM-DD"}` लगाकर उसे सिर्फ़ उस अवधि में गिना जा सकता है (साल पार करने वाली भी; बाँके बिहारी का शीतकालीन समूह 11-11 से 03-24), और `"days": [0-6]` (0=रविवार) लगाकर उसे सिर्फ़ उन वारों में गिना जा सकता है (सिद्धिविनायक के मंगलवार वाले समूह में लगा है)।
- **स्थिति की जाँच:** कुछ भी "लाइव" या "लाइव नहीं" दिखाने से पहले हर मंदिर की जाँच होती है (सूची में तब तक "जाँच हो रही है…"; मंदिर पेज पर पहले जाँच, फिर "देखें" बटन या "अभी लाइव नहीं")। चाबी न हो तो "जाँच नहीं हुई"। सर्वर का 5 मिनट का कैश वही है, यानी हर मंदिर के लिए 5 मिनट में एक ही जाँच। मंदिर बहुत बढ़ें तो YouTube कोटा (10,000 इकाई/दिन) देख लें।
- **फ़ोटो:** `public/img/temples/<मंदिर-id>.jpg` (जैसे `somnath.jpg`, चौड़ाई लगभग 1200 px) रखें; न हो तो केसरिया टाइल दिखती है। यह फ़ोल्डर git में जाता है, इसलिए केवल वही फ़ोटो रखें जिनके अधिकार आपके पास हों। श्रेय के लिए `data/darshan.json` में उस मंदिर पर `"imageCredit": "..."` जोड़ें। केवल वही फ़ोटो रखें जिनके अधिकार आपके पास हों।
- **"अभी चल रही आरती":** सूची के "अगली आरती" कार्ड, मंदिर-पेज की गिनती और "आज की सभी आरतियाँ" में "अभी" / LIVE तभी दिखता है जब स्ट्रीम की जाँच में सच में लाइव मिले; वरना कार्ड अगली आने वाली आरती दिखाता है और समय-रेखा में "जाँच हो रही है… / अभी लाइव नहीं / जाँच नहीं हुई"।

## आज का विचार (होम)

- **कार्ड:** होम पर पंचांग के ऊपर। दो रूप: **सरल** (छोटी सीधी पंक्ति, नई पीढ़ी के लिए) और **गहरा** (श्लोक/दोहा + उसका अर्थ, बड़ों के लिए); पसंद याद रहती है। पहली बार प्रोफ़ाइल में जन्म-वर्ष से 45+ हो तो "गहरा", वरना "सरल"। ♥ पसंद, ↻ दूसरा विचार, 📤 स्टेटस/स्टोरी।
- **सूची:** `data/thoughts.json` (42 विचार: 28 ग्रंथ/दोहे सहित, बाकी हमारे अपने शब्दों में)। हर एक में स्रोत, विषय (tags), और वैकल्पिक `day` (वार) या `tithi` (ekadashi/purnima/amavasya)। श्लोक/दोहे परंपरागत हैं; अर्थ और सरल पंक्तियाँ हमारी अपनी हैं। **सभी `reviewed:false` हैं: किसी जानकार से स्रोत और अर्थ जँचवाइए।** पाठ अभी हिंदी और अंग्रेज़ी में है; अन्य भाषाओं में हिंदी दिखती है।
- **चुनाव:** `thoughts.js`। वार के विषय (जैसे मंगलवार: साहस/भक्ति), एकादशी/पूर्णिमा/अमावस्या पर उसी तिथि का विचार मुख्य; पिछले 10 दिन के मुख्य विचार दोहराए नहीं जाते; दिन भर एक ही (`.thoughts/picks.json`)। गुणवत्ता = (पसंद + 2×साझा − 0.5×छोड़ा + 1) / (देखा + 10)।
- **गिनती (गुमनाम):** `POST /api/thought-signal` केवल (विचार-id, प्रकार: view/like/unlike/share/skip); 40 अनुरोध/मिनट/IP की सीमा। `.thoughts/stats.json` (git में नहीं)। पसंद (♥) इसी डिवाइस में रहती है। एडमिन > **Thoughts** में गिनतियाँ, reviewed/hide।
- **तस्वीर:** `public/thought.js` में canvas पर 1080×1920 बनती है (5 स्टाइल; तिथि/स्रोत/लोगो चालू-बंद)। वेब पर "शेयर" फ़ोन की share-sheet खोलता है (WhatsApp स्टेटस / Instagram वहीं से); न हो तो तस्वीर सेव होती है। Instagram Story का सीधा बटन फ़ोन ऐप में।
- **आपकी फ़ाइल (`Hindi_Thoughts_Of_The_Day_100.xlsx`):** `python3 tools/import-thoughts.py <xlsx>` उसके 100 में से 98 विचार `x001…` नाम से `data/thoughts.json` में जोड़ता है (2 हमारी सूची के दोहराव थे: गीता 2.47 और कबीर का "बुरा जो देखन")। इनका अंग्रेज़ी अनुवाद `data/thoughts-en.json` में है (मैंने लिखा, मशीन-अनुवाद की तरह जाँच लें); import-स्क्रिप्ट उसे साथ जोड़ती है। फ़ाइल का "Recommended Day" कमज़ोर पसंद की तरह लगता है (उस वार पर 3× संभावना), रोक की तरह नहीं; "Card Theme Color" शेयर-कार्ड का छठा स्टाइल बनता है।
- **स्रोत-लेबल:** फ़ाइल के "Author / Source" में से मैंने सिर्फ़ 8 गीता वाले विचारों पर "गीता X.Y के भाव पर" दिखाया है (श्लोक से मिलाकर)। बाकी लेबल (जैसे "भगवद् गीता सार", विवेकानंद, कलाम, चाणक्य, रहीम, तुलसीदास, "वैदिक विचार") ऐप में नहीं दिखते, क्योंकि कई वायरल पंक्तियाँ ग़लत नाम से चलती हैं; एडमिन > Thoughts में `srcLabel` के रूप में दिखते हैं ताकि जाँचकर चालू किए जा सकें।



## Poojan tab (poojan.html)

A single hash-routed page (`#/…`) that is now the Poojan tab in the bottom nav (the older chat-with-Acharya-Ji pooja still lives at `index.html` and is reached through "Guided pooja").

- Home: search, two big tiles (Special Poojas, Marwari 12 Months), four small tiles (Daily, Weekly, Tithi Vrat, My Pooja), today's pooja.
- Special Poojas list, pooja page with three ways (do it yourself, guided / Acharya Ji Plus, real pandit ji), reading page with tabs in the order Vidhi > Samagri > Katha. The text-size control (A-/A+, five sizes, remembered in `acharya.fs`) sits bottom right on reading pages; the Hindi | Marwari switch sits top right on the 12-month katha pages only.
- Real pandit ji is "coming soon" (the toggle only stores "tell me when it starts" locally); The Guided pooja card opens the existing Acharya Ji pooja flow directly (no Plus page for now).
- Marwari 12 Months: a wheel that starts at the current purnimanta month at the top, a centre arrow for the direction; the month page lists vrat and festival days for the Shukla / Krishna paksha computed from `/api/panchang-month` (via `AcharyaNotify.monthData`).
- Reminders from Poojan are normal calendar reminders (`pj: true`), so they show in My Calendar.
- Content: `public/poojan-data.js` (short own-words vidhi and samagri for daily/weekly/tithi items; the six fixed poojas read from `poojas.js`). Katha text and katha audio fields exist but are empty; the pages show "coming soon" until they are filled. New UI strings exist in Hindi and English only (other languages show Hindi).

### Vrat-katha content (poojan-content.json)

All Poojan content now lives in documents, `data/vrat/<id>.json` (schema in `data/vrat/SCHEMA.md`), not in code. `node tools/build-vrat.js` validates them and writes `public/poojan-content.json` (what the web page, and later the native app, read) and `data/vrat-rag.jsonl` (chunks for RAG). The lists, order, icons, search aliases and reminders mapping come from each document's `meta`. The content covers: weekdays (7), the 12 months (32, incl. mahi and karwa chauth under chauth), ekadashi (26 kathas in one document), chauth (3), pradosh (7), solah somvar, vaibhav lakshmi, satyanarayan katha, purnima, somoti amavas. The month pages list the documents whose `meta.month` matches. Every document is `reviewed: false` until a scholar checks it. 

Katha voice: katha pages have a "Listen" player that reads the shown text (Hindi or Marwari in Devanagari, both with the Google voice) through the existing `/api/tts`, in sentence-sized chunks that the server caches. The original book vidhi and the Marwari katha text are stored as-is in `vidhi_orig` and `katha.mw`, next to our own-words summaries.

### Temple photo speed

Static images and fonts are now served with `Cache-Control: public, max-age=604800` and an ETag (304 on revalidate); before, everything was `no-store`, so every visit re-downloaded the photos. `/api/darshan` tells the page which temples really have a photo (`photo: {full, thumb}`), so missing photos no longer cause 404 requests. Tiles use a small copy in `public/img/temples/thumb/` (480 px wide, about 30 KB); the temple page keeps the full photo. After adding photos run `python tools/make-thumbs.py` (needs Pillow) and commit the thumbs too.

## Tap jaap (खुद गिनें)

Mantra cards have one "जप शुरू करें" button. The setup screen lets the user pick
**tap mode** (tap anywhere to count; optional vibration and tick sound; undo last)
or **listen mode** (Acharya Ji recites, count advances automatically), and a target:
11 / 21 / 1, 2, 5 mala (108 each) / custom (1–100 mala or 1–10,800 counts).
Mala math: completed malas = floor(count/108); bead in current mala = ((count-1)%108)+1;
remaining = target − count. Progress is kept in localStorage under `acharya.jaap.*`
(`last`, `tap` for resume, `day` for today's total, `prefs`).
