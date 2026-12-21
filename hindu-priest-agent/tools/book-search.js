#!/usr/bin/env node
// खोज की गुणवत्ता जाँचने के लिए:  node tools/book-search.js "संध्या कैसे करें"
const B = require('../book.js');
if (!B.enabled) { console.error('knowledge-src/kb.json नहीं मिली; पहले tools/build-kb.js चलाइए।'); process.exit(1); }
const q = process.argv.slice(2).join(' ');
B.search(q, 5).forEach((h, i) => console.log(`${i + 1}. [${h.score.toFixed(1)}] p.${h.chunk.page || '?'}  ${h.chunk.crumb}\n   ${h.chunk.text.replace(/\n/g, ' ').slice(0, 140)}…${h.mantras.length ? '\n   मंत्र: ' + h.mantras[0].split('\n').slice(-2).join(' ').slice(0, 100) : ''}`));
