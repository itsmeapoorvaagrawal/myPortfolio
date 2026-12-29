#!/usr/bin/env python3
# Hindi_Thoughts_Of_The_Day_100.xlsx -> data/thoughts.json (id x001..). दोबारा चलाने पर पुराने x-id बदल जाते हैं; हमारे अपने (गैर-x) विचार वैसे ही रहते हैं।
# उपयोग: python3 tools/import-thoughts.py <xlsx>
import sys, json, openpyxl
SRC = sys.argv[1]; OUT = 'data/thoughts.json'
DAY = {'रविवार': 0, 'सोमवार': 1, 'मंगलवार': 2, 'बुधवार': 3, 'गुरुवार': 4, 'शुक्रवार': 5, 'शनिवार': 6}
CAT = {'आध्यात्मिक और गीता सार': ['bhakti', 'peace', 'knowledge'], 'मोटिवेशनल और सफलता': ['courage', 'karma', 'hope', 'discipline'], 'जीवन और रिश्तों की सीख': ['kindness', 'gratitude', 'unity', 'humility']}
# केवल वही स्रोत दिखाए जाते हैं जिन्हें मैंने श्लोक से मिलाया है (भाव पर आधारित); बाकी लेबल (गीता सार, नाम वाले उद्धरण) जाँच के बाद ही
VERIFIED = {7: 'भगवद् गीता 17.3 के भाव पर', 8: 'भगवद् गीता 2.63 के भाव पर', 10: 'भगवद् गीता 2.20 के भाव पर', 14: 'भगवद् गीता 2.48 के भाव पर', 15: 'भगवद् गीता 6.35 के भाव पर', 19: 'भगवद् गीता 17.20 के भाव पर', 21: 'भगवद् गीता 4.40 के भाव पर', 25: 'भगवद् गीता 6.19 के भाव पर'}
import os
EN = json.load(open('data/thoughts-en.json', encoding='utf-8')) if os.path.exists('data/thoughts-en.json') else {}   # अंग्रेज़ी अनुवाद (id -> पाठ)
SKIP = {9: 'गीता 2.47 का वही भाव, जो हमारी सूची में पहले से है', 12: 'कबीर का वही दोहा, जो हमारी सूची में पहले से है'}
wb = openpyxl.load_workbook(SRC, data_only=True); ws = wb.active
d = json.load(open(OUT, encoding='utf-8')); keep = [t for t in d['thoughts'] if not t['id'].startswith('x')]
new = []
for r in ws.iter_rows(min_row=2, values_only=True):
    i, cat, text, author, tag, color, aud, day = r[:8]
    if not i or not text or i in SKIP: continue
    o = {'id': 'x%03d' % i, 'tags': CAT.get(cat, ['peace']), 'simple': {'hi': text.strip()}, 'srcLabel': author, 'cat': cat, 'shareTag': tag, 'color': color, 'audience': aud, 'reviewed': False}
    if DAY.get(day) is not None: o['prefDay'] = [DAY[day]]
    if str(i) in EN: o['simple']['en'] = EN[str(i)].strip()
    if i in VERIFIED: o['src'] = {'hi': VERIFIED[i], 'en': 'Based on Bhagavad Gita ' + VERIFIED[i].split()[2]}
    new.append(o)
d['thoughts'] = keep + new; json.dump(d, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(keep), 'ours +', len(new), 'imported;', len(VERIFIED), 'with a checked verse reference; skipped', SKIP)
