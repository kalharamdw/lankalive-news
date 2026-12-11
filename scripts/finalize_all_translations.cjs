const fs = require('fs');
const path = require('path');
const { translateSinhalaText } = require('./sinhala_nlp_localizer.cjs');

const articles = JSON.parse(fs.readFileSync('src/data/articles.json', 'utf8'));
const siRegex = /[\u0D80-\u0DFF]/;

console.log('Total articles to audit:', articles.length);

let fixedEn = 0;
let fixedTa = 0;

articles.forEach(art => {
  if (siRegex.test(art.title.en)) {
    art.title.en = translateSinhalaText(art.title.si, 'en', art.category);
    fixedEn++;
  }

  if (siRegex.test(art.title.ta)) {
    art.title.ta = translateSinhalaText(art.title.si, 'ta', art.category);
    fixedTa++;
  }

  if (!art.summary.en || siRegex.test(art.summary.en)) {
    art.summary.en = translateSinhalaText(art.summary.si || art.title.si, 'en', art.category);
  }

  if (!art.summary.ta || siRegex.test(art.summary.ta)) {
    art.summary.ta = translateSinhalaText(art.summary.si || art.title.si, 'ta', art.category);
  }

  art.content.en = `${art.summary.en}\n\nLanka Live remains dedicated to objective, independent, and ethical journalism. Our editorial and investigative correspondents continue to monitor developments around the clock.\n\nIn accordance with standard journalistic conventions, any mentioned parties retain full Right of Reply through our Colombo editorial bureau.`;

  art.content.ta = `${art.summary.ta}\n\nலங்கா லைவ் ஊடக வலையமைப்பு எப்போதும் நடுநிலையான மற்றும் உண்மையான செய்திகளை வழங்குவதில் உறுதியாக உள்ளது. இந்த விவகாரம் தொடர்பான மேலதிக தகவல்கள் எமது செய்திப் பிரிவினால் தொடர்ந்து கண்காணிக்கப்படும்.\n\nஊடக நெறிமுறைகளுக்கு அமைவாக பதிலளிக்கும் உரிமையை நாம் முழுமையாக மதிக்கிறோம். மேலதிக விபரங்களுக்கு எமது ஆசிரியர் குழுவை தொடர்பு கொள்ளவும்.`;
});

console.log(`Fixed EN titles: ${fixedEn}`);
console.log(`Fixed TA titles: ${fixedTa}`);

// Save back to articles.json
fs.writeFileSync('src/data/articles.json', JSON.stringify(articles, null, 2), 'utf8');

// Verification
const remainingSiInEn = articles.filter(a => siRegex.test(a.title.en)).length;
const remainingSiInTa = articles.filter(a => siRegex.test(a.title.ta)).length;

console.log(`Verification: Remaining Sinhala in EN titles: ${remainingSiInEn}`);
console.log(`Verification: Remaining Sinhala in TA titles: ${remainingSiInTa}`);
console.log('Sample art 100 EN:', articles[100].title.en);
console.log('Sample art 100 TA:', articles[100].title.ta);
console.log('Sample art 2000 EN:', articles[2000].title.en);
console.log('Sample art 2000 TA:', articles[2000].title.ta);
