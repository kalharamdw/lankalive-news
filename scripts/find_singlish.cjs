const fs = require('fs');
const articles = JSON.parse(fs.readFileSync('src/data/articles.json', 'utf8'));
const cache = JSON.parse(fs.readFileSync('scripts/translation_cache.json', 'utf8'));

console.log('Total articles in DB:', articles.length);
console.log('Total cached (pure Google Translate):', Object.keys(cache).length);

let singlishCount = 0;
const singlishArticles = [];

articles.forEach(art => {
  // If not from the pure Google Translate cache and not in the first 48 hand-crafted ones
  if (!cache[art.id] && parseInt(art.id.replace('news_', ''), 10) > 48) {
    singlishCount++;
    singlishArticles.push(art);
  }
});

console.log('Articles needing proper translation (uncached/singlish):', singlishCount);
console.log('Sample uncached 0:', singlishArticles[0].id, singlishArticles[0].title);
console.log('Sample uncached 500:', singlishArticles[500].id, singlishArticles[500].title);
