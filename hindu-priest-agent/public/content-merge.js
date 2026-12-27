// व्यवस्थापक की जोड़ी/बदली सामग्री (overlay) को कोड की मूल सूचियों पर चढ़ाना। सर्वर और ब्राउज़र दोनों यही फ़ाइल लेते हैं।
// overlay का रूप: { aarti: {id: वस्तु}, mantra: {id: वस्तु}, mantraCats: {id: {id,name,icon}}, pooja: {id: वस्तु} };
// किसी वस्तु में _removed: true हो तो वह (मूल हो या नई) सूची से छिप जाती है। मूल वस्तु कभी मिटती नहीं: overlay हटाते ही लौट आती है।
(function (root) {
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const live = (m) => Object.keys(m || {}).map((k) => m[k]).filter((x) => x && !x._removed);
  function aartis(base, ov) {
    const m = (ov && ov.aarti) || {}, out = [];
    base.forEach((x) => { const o = m[x.id]; if (o && o._removed) return; out.push(o ? Object.assign({}, x, clone(o)) : clone(x)); });
    const have = new Set(base.map((x) => x.id)); live(m).forEach((o) => { if (!have.has(o.id)) out.push(clone(o)); });
    return out;
  }
  function mantras(base, ov) {
    const m = (ov && ov.mantra) || {}, cats = (ov && ov.mantraCats) || {}, lib = base.map((d) => ({ id: d.id, name: d.name, icon: d.icon, items: d.items.map(clone) }));
    live(cats).forEach((c) => { if (!lib.some((d) => d.id === c.id)) lib.push({ id: c.id, name: c.name, icon: c.icon || '📿', items: [] }); else { const d = lib.find((x) => x.id === c.id); if (c.name) d.name = c.name; if (c.icon) d.icon = c.icon; } });
    Object.keys(m).forEach((id) => {
      const o = m[id]; lib.forEach((d) => { const i = d.items.findIndex((x) => x.id === id); if (i >= 0 && (o._removed || d.id !== o.deity)) d.items.splice(i, 1); });
      if (o._removed) return; const d = lib.find((x) => x.id === o.deity); if (!d) return;
      const i = d.items.findIndex((x) => x.id === id), it = Object.assign({}, i >= 0 ? d.items[i] : {}, clone(o)); delete it.deity; if (i >= 0) d.items[i] = it; else d.items.push(it);
    });
    return lib;
  }
  function poojas(base, ov) {
    const m = (ov && ov.pooja) || {}, out = [];
    base.forEach((p) => { const o = m[p.id]; if (o && o._removed) return; out.push(o ? clone(o) : clone(p)); });
    const have = new Set(base.map((p) => p.id)); live(m).forEach((o) => { if (!have.has(o.id)) out.push(clone(o)); });
    return out;
  }
  // सूची को जगह पर ही बदलना (सर्वर में दूसरे हिस्सों के पास वही सरणी-वस्तु रहती है)
  const fill = (arr, items) => { arr.length = 0; items.forEach((x) => arr.push(x)); return arr; };
  const api = { aartis, mantras, poojas, fill, clone };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CONTENT_MERGE = api;
})(typeof self !== 'undefined' ? self : this);
