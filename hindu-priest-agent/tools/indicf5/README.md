# IndicF5 से आवाज़ का क्लोन (अलग मॉड्यूल)

एक असली पाठक की छोटी क्लिप से मॉडल उसी आवाज़, लय और गति में सारे मंत्र बोलता है। **ऐप की मौजूदा रिकॉर्डिंग (`public/audio`) तब तक नहीं बदलती जब तक आप `install.js --apply` न चलाएँ।**

> जाँच की स्थिति: असली मॉडल Linux/CPU पर चलाकर देखा गया: लोड ठीक, आवाज़ बनती है (पहली बार 3.5 सेकंड की आवाज़ में ~3 मिनट, उसमें मॉडल का "गरम होना" भी)। Windows पर यह नहीं चलाया गया। मॉडल का लाइसेंस और अनुमति: https://huggingface.co/ai4bharat/IndicF5
> चेतावनी: मॉडल का `trust_remote_code` उसी रिपॉज़िटरी का `model.py` चलाता है; इसे केवल इसी आधिकारिक रिपॉज़िटरी के लिए चलाइए।

## 1. संदर्भ आवाज़ चुनिए (सबसे महत्वपूर्ण)
- **अधिकार:** आवाज़ आपकी अपनी हो या पाठक की लिखित सहमति हो। किसी और की रिकॉर्डिंग से क्लोन मत बनाइए।
- 8-12 सेकंड, एक ही व्यक्ति, शांत कमरा, बिना संगीत/गूँज, मंत्र **उसी गति और शैली में** जैसी आप चाहते हैं (मॉडल गति और लय भी नकल करता है)।
- **उसमें बोले शब्द ठीक-ठीक देवनागरी में** लिखिए (`--ref-text`)। एक शब्द भी अलग हुआ तो आवाज़ बिगड़ती है।

## 1.5 मॉडल की अनुमति (एक बार)
IndicF5 **गेटेड** है: https://huggingface.co/ai4bharat/IndicF5 पर उसी Hugging Face खाते से लॉग-इन करके "Agree / Request access" दबाइए (जिस खाते का `HF_TOKEN` है)। बिना इसके `403 Cannot access gated repo` आता है।

## 2. एक बार की तैयारी (अलग venv)
```
python -m venv tools/indicf5/venv
tools\indicf5\venv\Scripts\activate          # Windows;  Linux/Mac: source tools/indicf5/venv/bin/activate
pip install -r tools/indicf5/requirements.txt
set HF_TOKEN=...                              # PowerShell: $env:HF_TOKEN = "..."  (मॉडल गेटेड हो तो; टोकन कहीं चैट/commit में नहीं)
node tools/export-jobs.js                     # बनाने वाले पाठों की सूची
```
GPU न हो तो CPU पर बहुत धीमा हो सकता है; तब Colab (मुफ़्त GPU) में यही फ़ोल्डर चलाइए।

## 3. चलाइए
```
python tools/indicf5/clone_tts.py prep --in मेरी_क्लिप.m4a --start 12.05 --end 24.7   # ref/ref.wav; --start/--end से केवल वही हिस्सा (ffmpeg चाहिए; या खुद 24 kHz मोनो WAV रखिए)
python tools/indicf5/clone_tts.py check --ref-text "संदर्भ का पाठ"      # मॉडल लोड + छोटा वाक्य
python tools/indicf5/clone_tts.py test  --ref-text "संदर्भ का पाठ"      # 5 मंत्र, फिर out/test/audition.html खोलकर Aryan से तुलना
python tools/indicf5/clone_tts.py batch --ref-text "संदर्भ का पाठ"      # बाकी सब (रुककर फिर चलाने पर वहीं से); --only library, --limit 10
node tools/indicf5/install.js                                          # पूर्वावलोकन
node tools/indicf5/install.js --apply                                  # जिनकी रिकॉर्डिंग नहीं है, जोड़ें
node tools/indicf5/install.js --apply --replace                        # Aryan की जगह क्लोन (पुरानी backup/ में)
```
`--dummy` जोड़ने पर मॉडल के बिना केवल पाइपलाइन जाँचता है।

## सुझाव
- पहले `test` से 5 मंत्र सुनिए; ठीक न लगे तो संदर्भ क्लिप बदलिए (असर सबसे ज़्यादा उसी का है), फिर ही `batch` चलाइए।
- लंबे पाठ दंड (।) पर टुकड़ों में बनते हैं; ॐ को "ओम" और ॥ को । कर दिया जाता है।
- सुनने पर किसी मंत्र का उच्चारण बिगड़ा लगे तो उसका पाठ देवनागरी में थोड़ा बदलकर (जैसे संयुक्ताक्षर तोड़कर) उसी एक को दोबारा बनाइए।
