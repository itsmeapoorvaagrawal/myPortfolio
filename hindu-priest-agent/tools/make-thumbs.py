#!/usr/bin/env python3
"""public/img/temples/<id>.jpg से छोटे चित्र (480 px चौड़े, ~30-60 KB) public/img/temples/thumb/<id>.jpg में बनाता है।
नया फ़ोटो डालने के बाद एक बार चलाएँ:  python tools/make-thumbs.py   (Pillow चाहिए: pip install pillow)
टाइल में यही छोटा चित्र खुलता है; मंदिर के पन्ने का बड़ा चित्र पूरा रहता है।"""
import os, sys
from PIL import Image
base = os.path.join(os.path.dirname(__file__), '..', 'public', 'img', 'temples'); out = os.path.join(base, 'thumb'); os.makedirs(out, exist_ok=True)
for f in sorted(os.listdir(base)):
    if not f.lower().endswith(('.jpg', '.jpeg')): continue
    im = Image.open(os.path.join(base, f)).convert('RGB'); w, h = im.size
    if w > 480: im = im.resize((480, round(h * 480 / w)), Image.LANCZOS)
    dst = os.path.join(out, os.path.splitext(f)[0] + '.jpg'); im.save(dst, 'JPEG', quality=72, optimize=True, progressive=True)
    print(f, '->', os.path.getsize(dst) // 1024, 'KB')
