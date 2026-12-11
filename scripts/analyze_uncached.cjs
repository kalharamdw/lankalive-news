const fs = require('fs');
const arts = JSON.parse(fs.readFileSync('src/data/articles.json', 'utf8'));
const cache = JSON.parse(fs.readFileSync('scripts/translation_cache.json', 'utf8'));

const uncached = arts.filter(a => !cache[a.id]);
console.log('Uncached count:', uncached.length);

const wordFreq = {};
uncached.forEach(a => {
  const tokens = a.title.si.split(/[\s,.:;\"'()\-–—]+/).map(w => w.trim()).filter(Boolean);
  tokens.forEach(w => {
    wordFreq[w] = (wordFreq[w] || 0) + 1;
  });
});

const sortedWords = Object.entries(wordFreq).sort((a, b) => b[1] - a[1]);
console.log('Total unique words:', sortedWords.length);
console.log('Top 50 words:', sortedWords.slice(0, 50));
