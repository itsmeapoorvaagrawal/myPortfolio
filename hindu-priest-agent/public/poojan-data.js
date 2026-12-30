// पूजन टैब के स्थिर तथ्य (महीनों के नाम) और poojas.js तक पहुँच। सामग्री यहाँ नहीं है: वह data/vrat/*.json में है (देखें data/vrat/SCHEMA.md)।
(function (root) {
  const P = root.POOJAS ? root.POOJAS.POOJAS || root.POOJAS : [];
  const byId = (id) => (Array.isArray(P) ? P : []).find((p) => p.id === id);

  // ---------- बारह महीने (चैत्र = 0) ----------
  const MONTHS = ['चैत्र', 'वैशाख', 'ज्येष्ठ', 'आषाढ़', 'श्रावण', 'भाद्रपद', 'आश्विन', 'कार्तिक', 'मार्गशीर्ष', 'पौष', 'माघ', 'फाल्गुन'];
  const MONTHS_EN = ['Chaitra', 'Vaishakha', 'Jyeshtha', 'Ashadha', 'Shravana', 'Bhadrapada', 'Ashvin', 'Kartika', 'Margashirsha', 'Pausha', 'Magha', 'Phalguna'];

  root.PoojanData = { MONTHS, MONTHS_EN, byId };
})(typeof self !== 'undefined' ? self : this);
