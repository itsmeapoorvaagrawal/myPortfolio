# data/vrat: व्रत-कथा दस्तावेज़

हर फ़ाइल एक पूजा, व्रत या कथा है (`<id>.json`)। वेब और भविष्य का नेटिव ऐप दोनों यही दस्तावेज़ पढ़ते हैं; इसलिए इनमें किसी पन्ने की बनावट नहीं, केवल सामग्री है।

```
{
  "schema": 1,                 // ढाँचे का संस्करण
  "id": "w-1",                 // poojan-data.js की वस्तु का id (या नई वस्तु: solah-somvar आदि)
  "lang": "hi",                // पाठ की मूल भाषा
  "kind": "vrat" | "pooja" | "katha-only",   // pooja: विधि poojas.js की तय पूजा से; katha-only: केवल कथा जोड़ता है
  "version": 1, "updated": "YYYY-MM-DD", "reviewed": false,
  "meta": {                    // ऐप में कहाँ और कैसे दिखे (कोड में कुछ भी तय नहीं)
    "cat": "vishesh|daily|week|tithi", "order": 1, "name": "...", "icon": "🪔", "sub": "...",
    "desc": "...", "tag": "popular", "soon": true, "pooja": "poojas.js का id", "day": 0-6, "sg": "eka|sank|purn|amav",
    "tithi": [[तिथि-क्रमांक 0-14, शुक्ल true/false]], "aliases": ["खोज के वैकल्पिक शब्द"]
  },
  "source": { "ref": "...", "note": "..." },
  "vidhi":   [ { "t": "शीर्षक", "d": "वर्णन" } ],
  "samagri": [ { "n": "नाम", "q": "मात्रा (वैकल्पिक)" } ],
  "katha":   "हिंदी पाठ (अपने शब्दों में)" | { "hi": "...", "mw": "मारवाड़ी (हमारा लिखा)", "audio": { "hi": "audio/katha/x.mp3", "mw": "..." } }
}
```

नियम: साइट का शब्द या उसका मारवाड़ी पाठ न लें; `reviewed: true` केवल जानकार की जाँच के बाद; व्यावसायिक उपयोग से पहले मारवाड़ी समाज की लिखित अनुमति।

बनाना: `node tools/build-vrat.js` सारी फ़ाइलों को जाँचकर `public/poojan-content.json` बनाता है (वेब और नेटिव ऐप यही एक फ़ाइल पढ़ें)। नेटिव ऐप में बाद में `/poojan-content.json` को सीधे ले सकते हैं, या `version` और `updated` से ताज़ा होने की जाँच कर सकते हैं।

## RAG

`node tools/build-vrat.js` एक साथ `data/vrat-rag.jsonl` भी बनाता है: हर पंक्ति एक टुकड़ा `{id, doc, name, cat, section: vidhi|samagri|katha, text, version, updated, reviewed, lang}`। कथा अनुच्छेद-अनुच्छेद कटी है। इसे `rag.js` जैसे किसी भी खोज/एम्बेडिंग में डाल सकते हैं; उत्तर देते समय `doc` और `reviewed` देखें (जँचे नहीं हुए टुकड़ों को "अभी जाँच बाकी" कहकर ही दें)। नया दस्तावेज़ जोड़ना हो तो बस नई `<id>.json` डालें और build चलाएँ; ऐप की सूची और खोज अपने आप उसे दिखाएँगे।
