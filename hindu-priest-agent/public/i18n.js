// इंटरफ़ेस की भाषा: पेज (होम, प्रोफ़ाइल, संपर्क, ऐप, मंत्र संग्रह) की भाषा 'acharya.lang' (डिफ़ॉल्ट हिन्दी, प्रोफ़ाइल से बदलती है);
// हैमबर्गर मेनू की भाषा अलग 'acharya.menuLang' (डिफ़ॉल्ट English)। पूजा/मंत्र की सामग्री और आचार्य जी की बातचीत हिंदी ही रहती है।
(function (root) {
  const D = {
    en: {
      brand: 'AcharyaJi', tagline: 'Your own Pandit Ji',
      'search.ph': 'Search a pooja or mantra, or ask a question', 'search.label': 'Search', 'search.clear': 'Clear', 'search.mic': 'Search by voice', 'search.sugg': 'Suggestions',
      hint: 'For example: Ganesh pooja, Mahamrityunjaya mantra', 'tiles.label': 'Main topics',
      'nav.sections': 'Main sections', 'd.hello': 'Namaste', 'd.hello.n': 'Namaste, {name}', 'd.tithi': 'Tithi', 'd.nak': 'Nakshatra', 'd.yoga': 'Yoga', 'd.till': 'till {t}', 'd.next': 'tomorrow',
      'd.sunrise': 'Sunrise', 'd.sunset': 'Sunset', 'd.abhijit': 'Abhijit muhurat', 'd.rahu': 'Rahu Kaal', 'd.color': 'Lucky colour', 'd.number': 'Lucky number', 'd.dir': 'Lucky direction',
      'd.upay': "Today's remedy", 'd.ai': '✦ AI summary', 'd.table': 'From the panchang', 'd.fill': 'Fill your profile for a note by rashi', 'd.placeNote': 'Timings are for {city}. Add a listed town in Profile for your own place.', 'd.err': 'Could not load today’s panchang. Check the connection and reopen.',
      'a.aarti': 'Aarti', 'a.bhajan': 'Bhajan', 'a.today': "Today's aarti", 'a.all': 'All', 'a.verses': '{n} verses', 'a.play': 'Play', 'a.pause': 'Pause', 'a.loop': 'Repeat', 'a.size.up': 'Larger text', 'a.size.dn': 'Smaller text',
      'a.noaudio': 'No recording added yet. You can read the lyrics and sing along yourself.', 'a.err': 'The recording could not be played. You can still read the lyrics.', 'a.empty': 'Nothing here yet.', 'a.backlist': 'Back to list', 'a.size': 'Text size', 'a.norec': 'No recording yet', 'a.prev': 'Previous', 'a.next': 'Next',
      'f.rights': '© 2026 AcharyaJi. All rights reserved.', 'f.privacy': 'Privacy Policy', 'f.terms': 'Terms of Service', 'f.contact': 'Contact Us', 'f.legal': 'Legal',
      "lg.draft": "Draft: full details will be added and reviewed before release.",
      "lg.updated": "Last updated: [date to be added]",
      "lg.questions": "Questions? Use Contact Us.",
      "lg.p1.h": "About this app",
      "lg.p1.b": "AcharyaJi is a devotional app for poojas, mantras, aartis and the daily panchang. This page explains in plain words what information it handles.",
      "lg.p2.h": "Kept on your device",
      "lg.p2.b": "Your name, gotra, town, date of birth, rashi, photo and language are saved only in your browser on this device. Signing out erases them.",
      "lg.p3.h": "Sent to our server",
      "lg.p3.b": "What you type or say to AcharyaJi, the name, gotra and town you give during a pooja, and the town and rashi used for the daily note are sent to our server to prepare a reply. To do this, text may be passed to an AI service that writes the reply and to a text-to-speech service that reads it aloud.",
      "lg.p4.h": "Messages you send us",
      "lg.p4.b": "If you use Contact us, your name, contact detail and message are stored so that we can read and reply to them.",
      "lg.p5.h": "Fonts and tracking",
      "lg.p5.b": "The app does not contain advertising or analytics trackers. Fonts are loaded from Google Fonts, so your device contacts Google to fetch them.",
      "lg.p6.h": "Your choices",
      "lg.p6.b": "You can erase everything stored on your device by signing out. To ask us to delete a message you sent, use Contact Us.",
      "lg.p7.h": "Changes",
      "lg.p7.b": "We may update this page. The date below shows when it was last changed.",
      "lg.t1.h": "Using the app",
      "lg.t1.b": "AcharyaJi is for personal devotional use. By using it you agree to these terms.",
      "lg.t2.h": "Guidance only",
      "lg.t2.b": "Panchang times are calculated and can differ by place and tradition. AI-written notes, lucky colours, numbers, directions and remedies are general guidance, not medical, legal, financial or astrological advice. For important rites, please consult your own priest.",
      "lg.t3.h": "Content and recordings",
      "lg.t3.b": "Texts of aartis, mantras and poojas are traditional. Recordings and images belong to their owners. Please do not copy or redistribute them without permission.",
      "lg.t4.h": "Fair use",
      "lg.t4.b": "Please do not misuse the app, try to break or overload it, or use it to send harmful or unlawful content.",
      "lg.t5.h": "Availability and liability",
      "lg.t5.b": "The app is provided as it is, and features may change or be unavailable at times. To the extent the law allows, we are not liable for losses arising from its use.",
      "lg.t6.h": "Changes",
      "lg.t6.b": "We may update these terms. Continued use after a change means you accept the new terms.",
      "h.title": "Need Help?",
      "h.close": "Close",
      "h.ph": "Ask how to use the app…",
      "h.send": "Send",
      "h.thinking": "One moment…",
      "h.fail": "Sorry, I could not answer just now. Please use Contact Us.",
      "h.more": "Still stuck? Contact Us",
      "h.hello": "Namaste! I can help you use the app. Pick a question below or type your own. For questions about a pooja itself, please ask Acharya Ji in Poojan.",
      "h.q1": "How do I change the language?",
      "h.a1": "Open the menu (☰) → Profile, choose a language and press Save. The menu also has its own Language setting.",
      "h.q2": "How do I add my name, gotra and town?",
      "h.a2": "Open the menu (☰) → Profile, fill in the details and press Save. They stay only on this device, and Acharya Ji will not need to ask again during a pooja.",
      "h.q3": "How do I do a pooja?",
      "h.a3": "Open Poojan, pick a pooja or tell Acharya Ji which one you want. He will ask your name and gotra if he does not have them, then guide you step by step. You can stop him at any time by typing or speaking.",
      "h.q4": "How do I listen to mantras?",
      "h.a4": "Open Mantra Jaap, choose a deity, then tap \"Play once\" on a mantra. You can also choose how many times to repeat it or for how many minutes.",
      "h.q5": "How do I play an aarti or bhajan?",
      "h.a5": "Open Aarti & Bhajan and tap an aarti. If a recording has been added you can play it and follow the lyrics; if not, you can still read the lyrics and sing along yourself.",
      "h.q6": "Why does the panchang show a different town?",
      "h.a6": "Timings are calculated for the town in your Profile if it is in our list of towns. Otherwise New Delhi is used. Write the nearest big city in Profile to get closer timings.",
      "h.q7": "How do I sign out or erase my data?",
      "h.a7": "Open the menu (☰) and tap Sign out at the bottom. This erases your profile, photo and settings from this device.",
      "pn.today": "Today",
      "pn.pick": "Pick a month or date",
      "pn.go": "Go",
      "pn.prev": "Previous month",
      "pn.next": "Next month",
      "pn.yprev": "Previous year",
      "pn.ynext": "Next year",
      "pn.date": "Go to a date",
      "pn.hint": "Change the year with ‹ ›, tap a month, or choose a date (1950 to 2100).",
      "pn.purnima": "Purnima",
      "pn.amavasya": "Amavasya",
      "pn.ekadashi": "Ekadashi",
      "pn.krishna": "Krishna paksha",
      "pn.close": "Close",
      "pn.fail": "Could not load the calendar. Check the connection and try again.",
      "pn.cal": "Calendar",
      "pn.vs": "Vikram Samvat",
      "pn.shaka": "Shaka",
      "pn.fest": "Festival",
      "pn.festm": "Festivals this month",
      "pn.karana": "Karana",
      "pn.moonrise": "Moonrise",
      "pn.moonset": "Moonset",
      "pn.yama": "Yamaganda",
      "pn.gulika": "Gulika Kaal",
      "pn.moonsign": "Moon sign (Chandra rashi)",
      "pn.sunsign": "Sun sign (Surya rashi)",
      "pn.cho": "Choghadiya",
      "pn.chod": "Day",
      "pn.chon": "Night",
      "pn.cgood": "Good",
      "pn.cmid": "Neutral",
      "pn.cbad": "Avoid",
      "pn.sig": "About this tithi",
      "pn.sigNote": "Traditional guidance",
      "pn.festnote": "Festival dates are calculated; please confirm with your local panchang or priest.",
      "pn.none": "Not today",
      "pn.more": "More timings and signs",
      'tile.pooja': 'Poojan', 'cap.pooja': 'Step-by-step pooja', 'cap.pooja.n': '{n} poojas, step by step',
      'tile.panchang': 'Panchang', 'cap.panchang': "Today's tithi and auspicious time",
      'tile.bhajan': 'Aarti & Bhajan', 'cap.bhajan': 'Listen and sing along',
      'tile.mantra': 'Mantra Jaap', 'cap.mantra': 'Listen to mantras and shlokas', 'cap.mantra.n': '{n} mantras and shlokas',
      soon: 'Coming soon', 'soon.short': 'soon', 'soon.say': '{name} is coming soon.',
      'menu.open': 'Open menu', 'menu.close': 'Close menu', 'menu.label': 'Menu',
      'me.guest': 'Guest', 'me.create': 'Create your profile', 'me.view': 'View profile', 'me.open': 'Open profile',
      'nav.profile': 'Profile', 'nav.contact': 'Contact us', 'nav.language': 'Language', 'nav.signout': 'Sign out',
      'mic.listening': 'Listening…', 'mic.denied': 'Microphone permission was not granted, or nothing was heard.',
      'signout.confirm': 'Signing out will erase your profile (name, gotra, photo) and settings from this device. Continue?',
      'signout.done': 'Signed out. This device is now in guest mode.',
      back: 'Back to home',
      'p.dob': 'Date of birth', 'p.rashi': 'Rashi (moon sign)', 'p.rashi.none': 'Select your rashi', 'p.rashi.help': 'Not sure of your rashi? Leave it blank.', 'p.lang': 'Language',
      'r.mesha': 'Mesha (Aries)', 'r.vrishabha': 'Vrishabha (Taurus)', 'r.mithuna': 'Mithuna (Gemini)', 'r.karka': 'Karka (Cancer)', 'r.simha': 'Simha (Leo)', 'r.kanya': 'Kanya (Virgo)',
      'r.tula': 'Tula (Libra)', 'r.vrishchika': 'Vrishchika (Scorpio)', 'r.dhanu': 'Dhanu (Sagittarius)', 'r.makara': 'Makara (Capricorn)', 'r.kumbha': 'Kumbha (Aquarius)', 'r.meena': 'Meena (Pisces)',
      'p.title': 'Profile', 'p.photo': 'Photo', 'p.pick': 'Choose photo', 'p.remove': 'Remove', 'p.photoHelp': 'The photo stays on this device only and is never sent anywhere.',
      'p.name': 'Name', 'p.name.ph': 'e.g. Kavish', 'p.gotra': 'Gotra', 'p.gotra.ph': 'Leave blank if you do not know', 'p.place': 'Town or village',
      'p.help': 'AcharyaJi will remember your name, gotra and town during the pooja so he does not ask every time. This information stays on this device.',
      'p.save': 'Save', 'p.saved': 'Saved.', 'p.saveFail': 'Could not save.', 'p.photoSet': 'Photo added.', 'p.photoGone': 'Photo removed.', 'p.photoErr': 'The picture could not be read.', 'p.photoStore': 'Could not save the photo (browser storage full?).',
      'p.signoutHelp': 'Signing out erases the profile, photo and settings from this device.',
      'c.title': 'Contact us', 'c.info': 'Contact details', 'c.intro': 'Have a question, suggestion or correction? Write to us.', 'c.name': 'Your name', 'c.reach': 'Phone or email (optional, for a reply)', 'c.msg': 'Message',
      'c.send': 'Send', 'c.sending': 'Sending…', 'c.thanks': 'Thank you! Your message has been received.', 'c.fail': 'The message could not be sent.', 'c.hp': 'Leave this empty',
      'c.email': 'Email', 'c.phone': 'Phone', 'c.whatsapp': 'WhatsApp', 'c.address': 'Address',
      'err.rate': 'Too many messages too quickly; please try again in a minute.', 'err.invalid': 'Please enter your name and a message of at least 5 characters.',
    },
    hi: {
      brand: 'आचार्य जी', tagline: 'आपके अपने पंडित जी',
      'search.ph': 'पूजा, मंत्र या कोई प्रश्न खोजिए', 'search.label': 'खोजिए', 'search.clear': 'मिटाइए', 'search.mic': 'बोलकर खोजिए', 'search.sugg': 'सुझाव',
      hint: 'जैसे: गणेश पूजा, महामृत्युंजय मंत्र', 'tiles.label': 'मुख्य विषय',
      'nav.sections': 'मुख्य विभाग', 'd.hello': 'नमस्ते', 'd.hello.n': 'नमस्ते, {name} जी', 'd.tithi': 'तिथि', 'd.nak': 'नक्षत्र', 'd.yoga': 'योग', 'd.till': '{t} तक', 'd.next': 'कल',
      'd.sunrise': 'सूर्योदय', 'd.sunset': 'सूर्यास्त', 'd.abhijit': 'अभिजित मुहूर्त', 'd.rahu': 'राहुकाल', 'd.color': 'शुभ रंग', 'd.number': 'शुभ अंक', 'd.dir': 'शुभ दिशा',
      'd.upay': 'आज का उपाय', 'd.ai': '✦ AI सार', 'd.table': 'पंचांग से', 'd.fill': 'राशि के अनुसार संदेश के लिए प्रोफ़ाइल भरें', 'd.placeNote': 'समय {city} के अनुसार हैं। अपने नगर के लिए प्रोफ़ाइल में सूची वाला नगर लिखें।', 'd.err': 'आज का पंचांग नहीं मिला। नेटवर्क देखकर फिर खोलिए।',
      'a.aarti': 'आरती', 'a.bhajan': 'भजन', 'a.today': 'आज की आरती', 'a.all': 'सभी', 'a.verses': '{n} पद', 'a.play': 'चलाइए', 'a.pause': 'रोकें', 'a.loop': 'दोहराएँ', 'a.size.up': 'बड़े अक्षर', 'a.size.dn': 'छोटे अक्षर',
      'a.noaudio': 'इसकी रिकॉर्डिंग अभी नहीं जुड़ी है। आप पाठ देखकर स्वयं गा सकते हैं।', 'a.err': 'रिकॉर्डिंग चल नहीं पाई। आप पाठ देख सकते हैं।', 'a.empty': 'यहाँ अभी कुछ नहीं है।', 'a.backlist': 'सूची पर लौटें', 'a.size': 'अक्षर का आकार', 'a.norec': 'रिकॉर्डिंग अभी नहीं', 'a.prev': 'पिछली', 'a.next': 'अगली',
      'f.rights': '© 2026 आचार्य जी। सर्वाधिकार सुरक्षित।', 'f.privacy': 'गोपनीयता नीति', 'f.terms': 'सेवा की शर्तें', 'f.contact': 'संपर्क करें', 'f.legal': 'कानूनी',
      "lg.draft": "प्रारूप: प्रकाशन से पहले पूरा विवरण जोड़ा और जाँचा जाएगा।",
      "lg.updated": "अंतिम बार बदला गया: [तारीख़ जोड़ी जाएगी]",
      "lg.questions": "कोई प्रश्न? \"संपर्क करें\" का उपयोग कीजिए।",
      "lg.p1.h": "इस ऐप के बारे में",
      "lg.p1.b": "आचार्य जी पूजा, मंत्र, आरती और दैनिक पंचांग का भक्ति-ऐप है। यह पृष्ठ सरल शब्दों में बताता है कि यह कौन-सी जानकारी संभालता है।",
      "lg.p2.h": "आपके डिवाइस पर रहने वाली जानकारी",
      "lg.p2.b": "आपका नाम, गोत्र, नगर, जन्म-तिथि, राशि, फ़ोटो और भाषा केवल इसी डिवाइस के ब्राउज़र में सहेजे जाते हैं। साइन आउट करने पर ये मिट जाते हैं।",
      "lg.p3.h": "हमारे सर्वर को भेजी जाने वाली जानकारी",
      "lg.p3.b": "आचार्य जी से आप जो लिखते या बोलते हैं, पूजा में आपके बताए नाम, गोत्र और नगर, और दैनिक संदेश के लिए नगर व राशि उत्तर तैयार करने हेतु हमारे सर्वर को भेजे जाते हैं। इसके लिए पाठ किसी AI सेवा (जो उत्तर लिखती है) और किसी पाठ-से-आवाज़ सेवा (जो उसे बोलकर सुनाती है) तक पहुँच सकता है।",
      "lg.p4.h": "आपके भेजे संदेश",
      "lg.p4.b": "यदि आप \"संपर्क करें\" से लिखते हैं, तो आपका नाम, संपर्क-विवरण और संदेश सहेजा जाता है ताकि हम उसे पढ़कर उत्तर दे सकें।",
      "lg.p5.h": "फ़ॉन्ट और ट्रैकिंग",
      "lg.p5.b": "ऐप में विज्ञापन या एनालिटिक्स ट्रैकर नहीं हैं। फ़ॉन्ट Google Fonts से आते हैं, इसलिए आपका डिवाइस उन्हें लाने के लिए Google से संपर्क करता है।",
      "lg.p6.h": "आपके विकल्प",
      "lg.p6.b": "साइन आउट करके आप अपने डिवाइस पर सहेजा सब कुछ मिटा सकते हैं। आपके भेजे किसी संदेश को हटवाने के लिए \"संपर्क करें\" का उपयोग कीजिए।",
      "lg.p7.h": "बदलाव",
      "lg.p7.b": "हम इस पृष्ठ को बदल सकते हैं। नीचे की तारीख़ बताती है कि इसे अंतिम बार कब बदला गया।",
      "lg.t1.h": "ऐप का उपयोग",
      "lg.t1.b": "आचार्य जी निजी भक्ति के लिए है। इसका उपयोग करके आप इन शर्तों से सहमत होते हैं।",
      "lg.t2.h": "केवल मार्गदर्शन",
      "lg.t2.b": "पंचांग के समय गणना से निकाले जाते हैं और स्थान व परंपरा के अनुसार अलग हो सकते हैं। AI से लिखे संदेश, शुभ रंग, अंक, दिशा और उपाय सामान्य मार्गदर्शन हैं, चिकित्सकीय, कानूनी, आर्थिक या ज्योतिषीय सलाह नहीं। महत्त्वपूर्ण अनुष्ठानों के लिए अपने पुरोहित से परामर्श कीजिए।",
      "lg.t3.h": "सामग्री और रिकॉर्डिंग",
      "lg.t3.b": "आरती, मंत्र और पूजा के पाठ पारंपरिक हैं। रिकॉर्डिंग और चित्र उनके स्वामियों के हैं। कृपया अनुमति के बिना उनकी प्रतिलिपि या पुनर्वितरण न कीजिए।",
      "lg.t4.h": "उचित उपयोग",
      "lg.t4.b": "कृपया ऐप का दुरुपयोग न कीजिए, इसे बिगाड़ने या इस पर अत्यधिक भार डालने का प्रयास न कीजिए, और इससे हानिकारक या अवैध सामग्री न भेजिए।",
      "lg.t5.h": "उपलब्धता और उत्तरदायित्व",
      "lg.t5.b": "ऐप जैसा है वैसा उपलब्ध कराया जाता है, और सुविधाएँ बदल सकती हैं या कभी-कभी उपलब्ध न हों। कानून जितनी अनुमति देता है, उसके अनुसार इसके उपयोग से हुई हानि के लिए हम उत्तरदायी नहीं हैं।",
      "lg.t6.h": "बदलाव",
      "lg.t6.b": "हम इन शर्तों को बदल सकते हैं। बदलाव के बाद भी उपयोग जारी रखने का अर्थ है कि आप नई शर्तें मानते हैं।",
      "h.title": "सहायता चाहिए?",
      "h.close": "बंद करें",
      "h.ph": "पूछिए, ऐप कैसे चलाएँ…",
      "h.send": "भेजें",
      "h.thinking": "एक क्षण…",
      "h.fail": "क्षमा कीजिए, अभी उत्तर नहीं दे पाया। कृपया \"संपर्क करें\" का उपयोग कीजिए।",
      "h.more": "अब भी कठिनाई है? संपर्क करें",
      "h.hello": "नमस्ते! मैं ऐप चलाने में आपकी सहायता कर सकता हूँ। नीचे से कोई प्रश्न चुनिए या अपना लिखिए। किसी पूजा के बारे में पूछना हो तो \"पूजन\" में आचार्य जी से पूछिए।",
      "h.q1": "भाषा कैसे बदलूँ?",
      "h.a1": "मेनू (☰) → प्रोफ़ाइल खोलिए, भाषा चुनिए और \"सहेजिए\" दबाइए। मेनू की अपनी भाषा का चुनाव भी मेनू में है।",
      "h.q2": "अपना नाम, गोत्र और नगर कैसे जोड़ूँ?",
      "h.a2": "मेनू (☰) → प्रोफ़ाइल खोलिए, विवरण भरिए और \"सहेजिए\" दबाइए। ये केवल इसी डिवाइस पर रहते हैं और पूजा में आचार्य जी को दोबारा नहीं पूछना पड़ेगा।",
      "h.q3": "पूजा कैसे करवाऊँ?",
      "h.a3": "\"पूजन\" खोलिए, कोई पूजा चुनिए या आचार्य जी को बताइए कि कौन-सी चाहिए। नाम और गोत्र न हों तो वे पूछेंगे, फिर चरण-दर-चरण कराएँगे। आप लिखकर या बोलकर उन्हें कभी भी रोक सकते हैं।",
      "h.q4": "मंत्र कैसे सुनूँ?",
      "h.a4": "\"मंत्र जाप\" खोलिए, कोई देवता चुनिए, फिर किसी मंत्र पर \"एक बार सुनें\" दबाइए। आप कितनी बार या कितने मिनट दोहराना है, यह भी चुन सकते हैं।",
      "h.q5": "आरती या भजन कैसे चलाऊँ?",
      "h.a5": "\"आरती और भजन\" खोलिए और कोई आरती चुनिए। रिकॉर्डिंग जुड़ी हो तो उसे चलाकर पाठ के साथ गा सकते हैं; न हो तो पाठ देखकर स्वयं गाइए।",
      "h.q6": "पंचांग में दूसरा नगर क्यों दिखता है?",
      "h.a6": "यदि प्रोफ़ाइल का नगर हमारी सूची में है तो समय उसी के अनुसार निकलते हैं, वरना नई दिल्ली के अनुसार। पास के बड़े शहर का नाम प्रोफ़ाइल में लिखिए ताकि समय अधिक सटीक हों।",
      "h.q7": "साइन आउट या अपना डेटा कैसे मिटाऊँ?",
      "h.a7": "मेनू (☰) खोलकर नीचे \"साइन आउट\" दबाइए। इससे इस डिवाइस से आपकी प्रोफ़ाइल, फ़ोटो और सेटिंग मिट जाती हैं।",
      "pn.today": "आज",
      "pn.pick": "महीना या तारीख़ चुनिए",
      "pn.go": "जाइए",
      "pn.prev": "पिछला महीना",
      "pn.next": "अगला महीना",
      "pn.yprev": "पिछला साल",
      "pn.ynext": "अगला साल",
      "pn.date": "तारीख़ पर जाइए",
      "pn.hint": "साल ‹ › से बदलें, महीना छूएँ, या तारीख़ चुनें (1950 से 2100)।",
      "pn.purnima": "पूर्णिमा",
      "pn.amavasya": "अमावस्या",
      "pn.ekadashi": "एकादशी",
      "pn.krishna": "कृष्ण पक्ष",
      "pn.close": "बंद करें",
      "pn.fail": "कैलेंडर नहीं मिला। नेटवर्क देखकर फिर कोशिश कीजिए।",
      "pn.cal": "कैलेंडर",
      "pn.vs": "विक्रम संवत",
      "pn.shaka": "शक",
      "pn.fest": "पर्व",
      "pn.festm": "इस माह के पर्व",
      "pn.karana": "करण",
      "pn.moonrise": "चंद्रोदय",
      "pn.moonset": "चंद्रास्त",
      "pn.yama": "यमगण्ड",
      "pn.gulika": "गुलिक काल",
      "pn.moonsign": "चंद्र राशि",
      "pn.sunsign": "सूर्य राशि",
      "pn.cho": "चौघड़िया",
      "pn.chod": "दिन",
      "pn.chon": "रात",
      "pn.cgood": "शुभ",
      "pn.cmid": "सामान्य",
      "pn.cbad": "अशुभ",
      "pn.sig": "इस तिथि का महत्व",
      "pn.sigNote": "परंपरागत मार्गदर्शन",
      "pn.festnote": "पर्व की तारीख़ें गणना से निकली हैं; कृपया अपने स्थानीय पंचांग या पुरोहित से मिला लीजिए।",
      "pn.none": "आज नहीं",
      "pn.more": "और समय और राशियाँ",
      'tile.pooja': 'पूजन', 'cap.pooja': 'चरण-दर-चरण पूजा', 'cap.pooja.n': '{n} पूजा, चरण-दर-चरण',
      'tile.panchang': 'पंचांग', 'cap.panchang': 'आज की तिथि और शुभ मुहूर्त',
      'tile.bhajan': 'आरती और भजन', 'cap.bhajan': 'सुनिए और साथ गाइए',
      'tile.mantra': 'मंत्र जाप', 'cap.mantra': 'मंत्र और श्लोक सुनिए', 'cap.mantra.n': '{n} मंत्र और श्लोक',
      soon: 'जल्द आ रहा है', 'soon.short': 'जल्द', 'soon.say': '{name} जल्द आ रहा है।',
      'menu.open': 'मेनू खोलें', 'menu.close': 'मेनू बंद करें', 'menu.label': 'मेनू',
      'me.guest': 'अतिथि', 'me.create': 'प्रोफ़ाइल बनाइए', 'me.view': 'प्रोफ़ाइल देखें', 'me.open': 'प्रोफ़ाइल खोलें',
      'nav.profile': 'प्रोफ़ाइल', 'nav.contact': 'संपर्क करें', 'nav.language': 'भाषा', 'nav.signout': 'साइन आउट',
      'mic.listening': 'सुन रहा हूँ…', 'mic.denied': 'माइक की अनुमति नहीं मिली या आवाज़ नहीं सुनी।',
      'signout.confirm': 'साइन आउट करने पर इस डिवाइस से आपकी प्रोफ़ाइल (नाम, गोत्र, फ़ोटो) और सेटिंग मिट जाएँगी। जारी रखें?',
      'signout.done': 'साइन आउट हो गया। यह डिवाइस अब अतिथि मोड में है।',
      back: 'होम पर लौटें',
      'p.dob': 'जन्म तिथि', 'p.rashi': 'राशि', 'p.rashi.none': 'अपनी राशि चुनिए', 'p.rashi.help': 'राशि पता न हो तो खाली छोड़िए।', 'p.lang': 'भाषा',
      'r.mesha': 'मेष', 'r.vrishabha': 'वृषभ', 'r.mithuna': 'मिथुन', 'r.karka': 'कर्क', 'r.simha': 'सिंह', 'r.kanya': 'कन्या',
      'r.tula': 'तुला', 'r.vrishchika': 'वृश्चिक', 'r.dhanu': 'धनु', 'r.makara': 'मकर', 'r.kumbha': 'कुंभ', 'r.meena': 'मीन',
      'p.title': 'प्रोफ़ाइल', 'p.photo': 'फ़ोटो', 'p.pick': 'फ़ोटो चुनिए', 'p.remove': 'हटाइए', 'p.photoHelp': 'फ़ोटो केवल इसी डिवाइस पर रहती है, कहीं भेजी नहीं जाती।',
      'p.name': 'नाम', 'p.name.ph': 'जैसे: कविश', 'p.gotra': 'गोत्र', 'p.gotra.ph': 'पता न हो तो खाली छोड़िए', 'p.place': 'नगर या गाँव',
      'p.help': 'आचार्य जी पूजा में आपका नाम, गोत्र और नगर याद रखेंगे ताकि बार-बार न पूछें। यह जानकारी इसी डिवाइस पर रहती है।',
      'p.save': 'सहेजिए', 'p.saved': 'सहेज लिया।', 'p.saveFail': 'सहेजा नहीं जा सका।', 'p.photoSet': 'फ़ोटो लग गई।', 'p.photoGone': 'फ़ोटो हटा दी।', 'p.photoErr': 'तस्वीर पढ़ी नहीं जा सकी।', 'p.photoStore': 'फ़ोटो सहेजी नहीं जा सकी (ब्राउज़र की जगह भरी?)।',
      'p.signoutHelp': 'साइन आउट करने पर इस डिवाइस से प्रोफ़ाइल, फ़ोटो और सेटिंग मिट जाती हैं।',
      'c.title': 'संपर्क करें', 'c.info': 'संपर्क की जानकारी', 'c.intro': 'कोई प्रश्न, सुझाव या सुधार हो तो लिखिए।', 'c.name': 'आपका नाम', 'c.reach': 'फ़ोन या ईमेल (उत्तर के लिए, चाहें तो)', 'c.msg': 'संदेश',
      'c.send': 'भेजिए', 'c.sending': 'भेज रहा हूँ…', 'c.thanks': 'धन्यवाद! आपका संदेश मिल गया।', 'c.fail': 'संदेश नहीं जा पाया।', 'c.hp': 'इसे खाली छोड़ें',
      'c.email': 'ईमेल', 'c.phone': 'फ़ोन', 'c.whatsapp': 'WhatsApp', 'c.address': 'पता',
      'err.rate': 'बहुत जल्दी-जल्दी संदेश आए; एक मिनट बाद फिर कोशिश कीजिए।', 'err.invalid': 'नाम और कम से कम 5 अक्षर का संदेश लिखिए।',
    },
  };
  // दो अलग भाषाएँ: पेज की भाषा (प्रोफ़ाइल से; डिफ़ॉल्ट हिन्दी) और हैमबर्गर मेनू की भाषा (डिफ़ॉल्ट English; मेनू की अपनी पट्टी से)
  const KEY = 'acharya.lang', MKEY = 'acharya.menuLang';
  // छह भाषाएँ: en और hi इसी फ़ाइल में; mr, gu, ta, te का अनुवाद i18n-gen/<भाषा>.js में (tools/translate.js बनाता है) और ज़रूरत पर ही लोड होता है
  const NAMES = { en: 'English', hi: 'हिन्दी', mr: 'मराठी', gu: 'ગુજરાતી', ta: 'தமிழ்', te: 'తెలుగు' }, GENL = ['mr', 'gu', 'ta', 'te'];
  const pick = (key, d) => { try { const v = localStorage.getItem(key); return NAMES[v] ? v : d; } catch (e) { return d; } };
  const lang = () => pick(KEY, 'hi'), menuLang = () => pick(MKEY, 'en');
  const langOf = (scope) => (scope === 'menu' ? menuLang() : lang());
  const gen = (l) => (root.I18N_GEN && root.I18N_GEN[l]) || null;
  // पेज बनते समय (parser रुककर) ज़रूरी भाषा-फ़ाइल जोड़ना, ताकि बाद की स्क्रिप्ट को अनुवाद तैयार मिले
  if (typeof document !== 'undefined' && document.readyState === 'loading') {
    new Set([lang(), menuLang()]).forEach((l) => { if (GENL.includes(l) && !gen(l)) document.write('<script src="i18n-gen/' + l + '.js"><\/script>'); });
  }
  function ensure(l, cb) {
    if (!GENL.includes(l) || gen(l)) return cb();
    const sc = document.createElement('script'); sc.src = 'i18n-gen/' + l + '.js'; sc.onload = cb; sc.onerror = cb; document.head.appendChild(sc);
  }
  const t = (k, v, scope) => {
    const L = langOf(scope); let s = GENL.includes(L) ? (gen(L) && gen(L).ui[k]) : (D[L] || D.en)[k];
    if (s == null) s = D.en[k]; if (s == null) return k;
    if (v) Object.keys(v).forEach((x) => { s = s.split('{' + x + '}').join(v[x]); }); return s;
  };
  const scopeOf = (el) => (el.closest && el.closest('[data-i18n-scope="menu"]') ? 'menu' : 'page');
  function apply(scope) {
    const r = scope || document;
    r.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n, null, scopeOf(el)); });
    r.querySelectorAll('[data-i18n-attr]').forEach((el) => el.dataset.i18nAttr.split(';').forEach((p) => { const i = p.indexOf(':'); if (i > 0) el.setAttribute(p.slice(0, i), t(p.slice(i + 1), null, scopeOf(el))); }));
    document.documentElement.lang = lang();
    const tk = document.documentElement.dataset.titleKey; if (tk) document.title = t(tk);
    document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === (b.dataset.langScope === 'menu' ? menuLang() : lang()))));
    document.querySelectorAll('select[data-lang-select]').forEach((s) => { if (!s.options.length) s.innerHTML = Object.keys(NAMES).map((k) => '<option value="' + k + '">' + NAMES[k] + '</option>').join(''); s.value = s.dataset.langSelect === 'menu' ? menuLang() : lang(); });
  }
  function set(l, scope) {
    if (!NAMES[l]) l = 'hi';
    try { localStorage.setItem(scope === 'menu' ? MKEY : KEY, l); } catch (e) {}
    ensure(l, () => { apply(); document.dispatchEvent(new CustomEvent('langchange', { detail: { scope: scope || 'page' } })); });
  }
  // भाषा-बटन [data-lang] और ड्रॉप-डाउन select[data-lang-select]; data-lang-scope="menu" हो तो केवल मेनू की भाषा
  if (typeof document !== 'undefined') {
    document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-lang]'); if (b) set(b.dataset.lang, b.dataset.langScope); });
    document.addEventListener('change', (e) => { const s = e.target; if (s && s.matches && s.matches('select[data-lang-select]')) set(s.value, s.dataset.langSelect === 'menu' ? 'menu' : undefined); });
  }
  // पूजा और मंत्र-संग्रह की सामग्री (नाम, चरण, अर्थ, सामग्री...) चुनी भाषा में; श्लोक/मंत्र का पाठ (sloka, text) कभी नहीं बदलता
  function localize(POOJAS, MANTRAS, AARTIS) {
    const L = lang(), g = GENL.includes(L) && gen(L); if (!g) return;
    const C = g.content, set1 = (o, f, id) => { const v = C[id]; if (v != null && typeof o[f] === 'string') o[f] = v; };
    (POOJAS || []).forEach((p) => {
      ['name', 'desc', 'benefit'].forEach((f) => set1(p, f, 'p.' + p.id + '.' + f));
      ['samagri', 'prep', 'do', 'dont'].forEach((f) => (p[f] || []).forEach((x, i) => { const v = C['p.' + p.id + '.' + f + '.' + i]; if (v != null) p[f][i] = v; }));
      (p.steps || []).forEach((st, i) => ['title', 'instruction', 'meaning'].forEach((f) => set1(st, f, 'p.' + p.id + '.steps.' + i + '.' + f)));
    });
    if (AARTIS) { Object.keys(AARTIS.DEITIES).forEach((d) => { const v = C['a.d.' + d]; if (v != null) AARTIS.DEITIES[d] = v; }); AARTIS.LIST.forEach((x) => set1(x, 'title', 'a.' + x.id + '.title')); }
    (MANTRAS || []).forEach((d) => { set1(d, 'name', 'm.' + d.id + '.name'); d.items.forEach((it) => ['title', 'meaning', 'use'].forEach((f) => set1(it, f, 'm.' + it.id + '.' + f))); });
  }
  const api = { t, lang, menuLang, set, apply, D, localize, NAMES, gen, GENL };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.I18N = api;
})(typeof self !== 'undefined' ? self : this);
