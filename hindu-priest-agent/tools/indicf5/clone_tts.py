"""IndicF5 से किसी असली पाठक की आवाज़ का "क्लोन" बनाकर मंत्रों की रिकॉर्डिंग बनाना (अलग, स्वतंत्र मॉड्यूल)।

आपको एक छोटा संदर्भ-ऑडियो (ref) और उसका ठीक-ठीक देवनागरी पाठ चाहिए। मॉडल उसी आवाज़, लय और गति में नया पाठ बोलता है।

चरण (tools/indicf5/README.md में विस्तार से):
  python tools/indicf5/clone_tts.py prep  --in मेरी_क्लिप.m4a                       # ref/ref.wav बनाना (ffmpeg हो तो किसी भी फ़ॉर्मैट से)
  python tools/indicf5/clone_tts.py check --ref-text "ॐ भूर्भुवः स्वः ..."          # मॉडल लोड + एक छोटा वाक्य
  python tools/indicf5/clone_tts.py test  --ref-text "..."                          # 5 परखने वाले मंत्र + तुलना-पेज (out/test/audition.html)
  python tools/indicf5/clone_tts.py batch --ref-text "..." [--only library] [--limit 10]   # बाकी सब, रुककर दोबारा चलाने पर वहीं से
  --dummy जोड़ने पर मॉडल के बिना केवल पाइपलाइन जाँचता है (सरल स्वर बनाता है)।
पहले एक बार: node tools/export-jobs.js   (बनाने वाले पाठों की सूची tools/audio-jobs.json में)
"""
import argparse
import json
import os
import subprocess
import sys
import time

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
REF_DIR = os.path.join(HERE, 'ref')
OUT = os.path.join(HERE, 'out')
MODEL = 'ai4bharat/IndicF5'
SR = 24000
JOBS = os.path.join(ROOT, 'tools', 'audio-jobs.json')


def prep_text(t):
    """मॉडल के लिए पाठ: ॐ → ओम, ॥ → ।, अतिरिक्त खाली स्थान हटाना।"""
    t = t.replace('ॐ', 'ओम').replace('॥', '।').replace('\n', ' ')
    return ' '.join(t.split())


def chunk(text, mx=140):
    """दंडों पर तोड़कर छोटे टुकड़े (क्लोन-मॉडल छोटे वाक्यों पर सबसे अच्छा चलता है)।"""
    parts, buf = [], ''
    for ch in text:
        buf += ch
        if ch in '।':
            parts.append(buf.strip()); buf = ''
    if buf.strip():
        parts.append(buf.strip())
    out, cur = [], ''
    for p in parts:
        if cur and len(cur + ' ' + p) > mx:
            out.append(cur); cur = p
        else:
            cur = (cur + ' ' + p).strip()
    if cur:
        out.append(cur)
    return out or [text]


def to_mp3(audio, kbps=96):
    try:
        import lameenc
    except ImportError:
        return None
    pcm = (np.clip(audio, -1, 1) * 32767).astype(np.int16)
    enc = lameenc.Encoder()
    enc.set_bit_rate(kbps); enc.set_in_sample_rate(SR); enc.set_channels(1); enc.set_quality(2)
    return bytes(enc.encode(pcm.tobytes()) + enc.flush())


def save_audio(path_no_ext, audio, kbps):
    mp3 = to_mp3(audio, kbps)
    if mp3 is not None:
        with open(path_no_ext + '.mp3', 'wb') as f:
            f.write(mp3)
        return path_no_ext + '.mp3'
    import soundfile as sf
    sf.write(path_no_ext + '.wav', audio, SR)
    print('  (lameenc नहीं मिला: WAV बनी; MP3 के लिए pip install lameenc)')
    return path_no_ext + '.wav'


class Engine:
    """IndicF5 के वज़न सीधे f5_tts में लोड करता है (मॉडल का अपना trust_remote_code वाला कोड नहीं चलाता)।
    कारण: transformers लोड करते समय नाम में "gamma/beta" वाले पैरामीटर (GRN और vocoder की layer-scale) को "weight/bias" समझकर
    छोड़ देता है; वे बिना-प्रशिक्षित रह जाते हैं और आवाज़ बकवास बनती है। सीधे लोड करने पर सारी कुंजियाँ ठीक मिलती हैं।"""

    def __init__(self, ref_audio, ref_text, dummy=False, device=None, nfe=None):
        self.ref_audio, self.ref_text, self.dummy = ref_audio, prep_text(ref_text or ''), dummy
        if dummy:
            print('--dummy: मॉडल नहीं लोड होगा; सरल स्वर बनेंगे (केवल पाइपलाइन जाँचने के लिए)')
            return
        import torch
        from huggingface_hub import hf_hub_download
        from safetensors.torch import load_file
        from f5_tts.infer.utils_infer import infer_process, load_model, load_vocoder, preprocess_ref_audio_text
        from f5_tts.model import DiT
        self._infer, self._prep = infer_process, preprocess_ref_audio_text
        self.device = device or ('cuda' if torch.cuda.is_available() else 'cpu')
        t0 = time.time()
        sd = load_file(hf_hub_download(MODEL, 'model.safetensors'))
        vocab = hf_hub_download(MODEL, 'checkpoints/vocab.txt')
        self.model = load_model(DiT, dict(dim=1024, depth=22, heads=16, ff_mult=2, text_dim=512, conv_layers=4),
                                mel_spec_type='vocos', vocab_file=vocab, device=self.device)
        self.vocoder = load_vocoder('vocos', is_local=False, device=self.device)
        for obj, pre in ((self.model, 'ema_model._orig_mod.'), (self.vocoder, 'vocoder._orig_mod.')):
            sub = {k[len(pre):]: v for k, v in sd.items() if k.startswith(pre)}
            r = obj.load_state_dict(sub, strict=False)
            if r.missing_keys or r.unexpected_keys:      # एक भी कुंजी न मिले तो रुक जाइए: वरना आवाज़ बकवास बनेगी
                sys.exit(f'वज़न की कुंजियाँ नहीं मिलीं: missing {r.missing_keys[:3]}, unexpected {r.unexpected_keys[:3]}')
        self.model.to(self.device).eval(); self.vocoder.to(self.device).eval()
        print(f'IndicF5 लोड हुआ ({self.device}) {time.time() - t0:.0f} सेकंड में, सारे वज़न मिले', flush=True)

    def say(self, text):
        text = prep_text(text)
        if self.dummy:
            n = int(SR * (0.4 + 0.045 * len(text)))
            t = np.arange(n) / SR
            return (0.12 * np.sin(2 * np.pi * 180 * t) * np.minimum(1, np.minimum(t * 20, (n / SR - t) * 20))).astype(np.float32)
        ref_audio, ref_text = self._prep(self.ref_audio, self.ref_text)
        audio, _sr, _ = self._infer(ref_audio, ref_text, text, self.model, self.vocoder, mel_spec_type='vocos', speed=1.0, device=self.device)
        audio = np.asarray(audio).astype(np.float32).squeeze()
        peak = float(np.max(np.abs(audio))) if audio.size else 0
        return audio / peak * 0.89 if peak > 0 else audio     # आवाज़ का स्तर बराबर (-1 dB)

    def make(self, text, gap=0.35):
        pieces, g = [], np.zeros(int(SR * gap), dtype=np.float32)
        for c in chunk(prep_text(text)):
            pieces += [self.say(c), g]
        return np.concatenate(pieces[:-1]) if pieces else np.zeros(1, dtype=np.float32)


def need_ref(a):
    ref = a.ref or os.path.join(REF_DIR, 'ref.wav')
    if not a.dummy:
        if not os.path.exists(ref):
            sys.exit(f'संदर्भ ऑडियो नहीं मिला: {ref}\nपहले `prep` चलाइए, या --ref से WAV का पथ दीजिए (README देखें)।')
        if not a.ref_text:
            sys.exit('--ref-text चाहिए: संदर्भ ऑडियो में जो बोला गया है उसका ठीक-ठीक देवनागरी पाठ (एक भी शब्द ऊपर-नीचे नहीं)।')
    return ref


def load_jobs(only=None):
    if not os.path.exists(JOBS):
        sys.exit('tools/audio-jobs.json नहीं मिली: पहले `node tools/export-jobs.js` चलाइए।')
    jobs = json.load(open(JOBS, encoding='utf-8'))
    ends = ('पूजन', 'पूजा', 'रुद्राभिषेक', '(दीपावली)')
    if only == 'library':
        jobs = [j for j in jobs if ' / ' in j['title'] and not j['title'].split(' / ')[0].endswith(ends)]
    elif only == 'poojas':
        jobs = [j for j in jobs if j['title'].split(' / ')[0].endswith(ends)]
    elif only == 'lakshmi':
        jobs = [j for j in jobs if 'लक्ष्मी पूजन (दीपावली)' in j['title']]
    return jobs


def cmd_prep(a):
    os.makedirs(REF_DIR, exist_ok=True)
    out = os.path.join(REF_DIR, 'ref.wav')
    dur = (a.end - a.start) if a.end else a.seconds
    cmd = ['ffmpeg', '-y', '-ss', str(a.start), '-i', a.input, '-t', str(dur), '-ac', '1', '-ar', str(SR), '-af', f'highpass=f=60,afade=t=in:d=0.03,afade=t=out:st={max(0, dur - 0.25):.2f}:d=0.2,loudnorm=I=-20', out]
    try:
        subprocess.run(cmd, check=True, capture_output=True)
    except FileNotFoundError:
        sys.exit('ffmpeg नहीं मिला। या तो ffmpeg लगाइए, या ऑडियो को खुद 24 kHz मोनो WAV (5-12 सेकंड) बनाकर tools/indicf5/ref/ref.wav रख दीजिए।')
    except subprocess.CalledProcessError as e:
        sys.exit('ffmpeg विफल: ' + e.stderr.decode(errors='ignore')[-300:])
    import soundfile as sf
    d, sr = sf.read(out)
    print(f'बन गया: {out} ({len(d) / sr:.1f} सेकंड, {sr} Hz). इसे सुनकर देखिए: साफ़, एक ही व्यक्ति, बिना संगीत/गूँज।')
    if len(d) / sr > 13:
        print('चेतावनी: 13 सेकंड से लंबा संदर्भ मॉडल के लिए भारी है; --end घटाइए।')


def cmd_check(a):
    ref = need_ref(a)
    eng = Engine(ref, a.ref_text, a.dummy)
    t0 = time.time()
    audio = eng.make('ॐ नमः शिवाय।')
    os.makedirs(OUT, exist_ok=True)
    p = save_audio(os.path.join(OUT, 'check'), audio, a.kbps)
    print(f'ठीक: {len(audio) / SR:.1f} सेकंड की आवाज़, {time.time() - t0:.0f} सेकंड में -> {p}')


def cmd_say(a):
    ref = need_ref(a)
    eng = Engine(ref, a.ref_text, a.dummy)
    os.makedirs(OUT, exist_ok=True)
    t0 = time.time()
    audio = eng.make(a.text)
    p = save_audio(os.path.join(OUT, a.name), audio, a.kbps)
    print(f'ठीक: {len(audio) / SR:.1f} सेकंड की आवाज़, {time.time() - t0:.0f} सेकंड में -> {p}')


def audition_html(rows, path):
    esc = lambda s: s.replace('&', '&amp;').replace('<', '&lt;')  # noqa: E731
    cards = []
    for r in rows:
        old = f'<p>अभी की (Aryan)<br><audio controls preload="none" src="{r["old"]}"></audio></p>' if r['old'] else '<p>(Aryan की रिकॉर्डिंग नहीं मिली)</p>'
        cards.append(f'<section><h2>{esc(r["title"])}</h2><p class="t">{esc(r["text"])}</p>{old}<p>क्लोन (IndicF5)<br><audio controls preload="none" src="{r["new"]}"></audio></p></section>')
    html = ('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>आवाज़ तुलना</title>'
            '<style>body{font:16px/26px system-ui,sans-serif;max-width:760px;margin:24px auto;padding:0 16px;background:#FFF9F1;color:#3A130C}'
            'section{background:#fff;border:1px solid #F0CFA6;border-radius:14px;padding:12px 16px;margin:12px 0}h2{font-size:18px;margin:0}.t{color:#7B4B3A;white-space:pre-wrap}audio{width:100%}</style>'
            '<h1>अभी की आवाज़ बनाम क्लोन</h1>' + ''.join(cards))
    open(path, 'w', encoding='utf-8').write(html)


def cmd_test(a):
    ref = need_ref(a)
    jobs = [j for j in load_jobs() if j.get('sample')] or load_jobs()[:5]
    eng = Engine(ref, a.ref_text, a.dummy)
    d = os.path.join(OUT, 'test'); os.makedirs(d, exist_ok=True)
    rows = []
    for i, j in enumerate(jobs, 1):
        t0 = time.time()
        audio = eng.make(j['text'])
        p = save_audio(os.path.join(d, j['key']), audio, a.kbps)
        old = os.path.join(ROOT, 'public', 'audio', j['key'] + '.mp3')
        rows.append({'title': j['title'], 'text': j['text'], 'new': os.path.basename(p), 'old': os.path.relpath(old, d).replace('\\', '/') if os.path.exists(old) else None})
        print(f'[{i}/{len(jobs)}] {j["title"][:50]} ... ठीक ({len(audio) / SR:.0f} सेकंड आवाज़, {time.time() - t0:.0f} सेकंड लगे)', flush=True)
    audition_html(rows, os.path.join(d, 'audition.html'))
    print('तुलना-पेज:', os.path.join(d, 'audition.html'), '(ब्राउज़र में खोलिए)')


def cmd_batch(a):
    ref = need_ref(a)
    jobs = load_jobs(a.only)
    d = os.path.join(OUT, 'audio'); os.makedirs(d, exist_ok=True)
    mf = os.path.join(OUT, 'manifest.json')
    manifest = json.load(open(mf, encoding='utf-8')) if os.path.exists(mf) else {}
    todo = [j for j in jobs if j['key'] not in manifest or not os.path.exists(os.path.join(d, manifest[j['key']]))]
    print(f'कुल {len(jobs)} में बाकी {len(todo)}', flush=True)
    if a.limit:
        todo = todo[:a.limit]
    if not todo:
        print('कुछ बनाना बाकी नहीं।'); return
    eng = Engine(ref, a.ref_text, a.dummy)
    t_all = time.time()
    for i, j in enumerate(todo, 1):
        t0 = time.time()
        try:
            audio = eng.make(j['text'])
            p = save_audio(os.path.join(d, j['key']), audio, a.kbps)
            manifest[j['key']] = os.path.basename(p)
            json.dump(manifest, open(mf, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
            left = (len(todo) - i) * ((time.time() - t_all) / i) / 60
            print(f'[{i}/{len(todo)}] {j["title"][:55]} ... ठीक ({len(audio) / SR:.0f} सेकंड आवाज़, {time.time() - t0:.0f} सेकंड लगे; करीब {left:.0f} मिनट बाकी)', flush=True)
        except Exception as e:  # noqa: BLE001
            print(f'[{i}/{len(todo)}] {j["title"][:55]} ... विफल: {str(e)[:120]}', flush=True)
    print('पूरा। अब: node tools/indicf5/install.js  (पहले बिना --apply के देखिए)')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest='cmd', required=True)
    p = sub.add_parser('prep'); p.add_argument('--in', dest='input', required=True); p.add_argument('--seconds', type=float, default=10); p.add_argument('--start', type=float, default=0, help='क्लिप में कहाँ से काटना (सेकंड)'); p.add_argument('--end', type=float, default=0, help='कहाँ तक (सेकंड); 0 = start+seconds')
    for name in ('check', 'test', 'batch', 'say'):
        q = sub.add_parser(name)
        q.add_argument('--ref', help='संदर्भ WAV (डिफ़ॉल्ट tools/indicf5/ref/ref.wav)')
        q.add_argument('--ref-text', help='संदर्भ में बोले गए शब्द, ठीक-ठीक देवनागरी में')
        q.add_argument('--dummy', action='store_true', help='मॉडल के बिना पाइपलाइन जाँचना')
        q.add_argument('--kbps', type=int, default=96)
        if name == 'say':
            q.add_argument('--text', required=True, help='जो बुलवाना है'); q.add_argument('--name', default='say', help='फ़ाइल का नाम (out/ में)')
        if name == 'batch':
            q.add_argument('--only', choices=['library', 'poojas', 'lakshmi']); q.add_argument('--limit', type=int, default=0)
    a = ap.parse_args()
    {'prep': cmd_prep, 'check': cmd_check, 'test': cmd_test, 'batch': cmd_batch, 'say': cmd_say}[a.cmd](a)


if __name__ == '__main__':
    sys.exit(main())
