const fs = require('fs');
const articles = JSON.parse(fs.readFileSync('src/data/articles.json', 'utf8'));
const cache = JSON.parse(fs.readFileSync('scripts/translation_cache.json', 'utf8'));

const uncached = articles.filter(a => !cache[a.id] && parseInt(a.id.replace('news_', ''), 10) > 48);

const words = {};
uncached.forEach(a => {
  const tokens = a.title.si.split(/[\s,.:;\"'()\-–—\[\]\/\\!?]+/);
  tokens.forEach(w => {
    const clean = w.trim();
    if (clean && /[\u0D80-\u0DFF]/.test(clean)) {
      words[clean] = (words[clean] || 0) + 1;
    }
  });
});

const sorted = Object.entries(words).sort((a, b) => b[1] - a[1]);
console.log('Total unique Sinhala words in uncached:', sorted.length);
console.log('Top 100 words:', sorted.slice(0, 100).map(x => `${x[0]} (${x[1]})`).join(', '));
