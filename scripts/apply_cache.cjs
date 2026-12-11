const fs = require('fs');
const path = require('path');

const articles = JSON.parse(fs.readFileSync('src/data/articles.json', 'utf8'));
const cache = JSON.parse(fs.readFileSync('scripts/translation_cache.json', 'utf8'));

console.log('Total articles:', articles.length);
console.log('Cache entries:', Object.keys(cache).length);

let updated = 0;
const siRegex = /[\u0D80-\u0DFF]/;

articles.forEach(art => {
  const c = cache[art.id];
  if (c && !siRegex.test(c.enTitle)) {
    art.title.en = c.enTitle;
    art.title.ta = c.taTitle;
    art.summary.en = c.enSummary;
    art.summary.ta = c.taSummary;

    art.content.en = `${c.enSummary}\n\nLanka Live remains dedicated to objective, independent, and ethical journalism. Our editorial and investigative correspondents continue to monitor developments around the clock.\n\nIn accordance with standard journalistic conventions, any mentioned parties retain full Right of Reply through our Colombo editorial bureau.`;

    art.content.ta = `${c.taSummary}\n\nலங்கா லைவ் ஊடக வலையமைப்பு எப்போதும் நடுநிலையான மற்றும் உண்மையான செய்திகளை வழங்குவதில் உறுதியாக உள்ளது. இந்த விவகாரம் தொடர்பான மேலதிக தகவல்கள் எமது செய்திப் பிரிவினால் தொடர்ந்து கண்காணிக்கப்படும்.\n\nஊடக நெறிமுறைகளுக்கு அமைவாக பதிலளிக்கும் உரிமையை நாம் முழுமையாக மதிக்கிறோம். மேலதிக விபரங்களுக்கு எமது ஆசிரியர் குழுவை தொடர்பு கொள்ளவும்.`;

    updated++;
  }
});

console.log('Updated articles from cache:', updated);

fs.writeFileSync('src/data/articles.json', JSON.stringify(articles, null, 2), 'utf8');

const remainingSiInEn = articles.filter(a => siRegex.test(a.title.en)).length;
console.log('Remaining articles with Sinhala in EN title:', remainingSiInEn);
