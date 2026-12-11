const fs = require('fs');
const articles = JSON.parse(fs.readFileSync('src/data/articles.json', 'utf8'));

// Singlish indicator: vowel digraphs like ae, ee at word end, or transliteration artifacts
const singlishRegex = /\b[a-zA-Z]*(?:ae|oe|uu|ii|kh|gh|jh|chh|th|dh|ph|bh|sh|zh)[a-zA-Z]*\b/i;

let count = 0;
const sampleSinglish = [];

articles.forEach(art => {
  // Check if title.en has obvious singlish words that are not common English words
  const words = art.title.en.split(/\s+/);
  const suspicious = words.filter(w => {
    const clean = w.replace(/[^a-zA-Z]/g, '').toLowerCase();
    // common english words with 'sh' or 'th'
    if (['the', 'this', 'that', 'with', 'south', 'north', 'death', 'month', 'she', 'short', 'show', 'crash', 'fish'].includes(clean)) return false;
    return /ae|oe|vaeve|yanay|rathay|kandayam|namak|veye|veyi|lakveyi|karayi|kiyayi|dena/i.test(clean);
  });

  if (suspicious.length > 0) {
    count++;
    if (sampleSinglish.length < 10) {
      sampleSinglish.push({ id: art.id, si: art.title.si, en: art.title.en, suspicious });
    }
  }
});

console.log('Total articles with detected Singlish:', count);
console.log('Samples:', JSON.stringify(sampleSinglish, null, 2));
