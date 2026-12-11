import fs from 'fs';

const articles = JSON.parse(fs.readFileSync('src/data/articles.json', 'utf8'));
const wordCount = {};
articles.forEach(a => {
  const words = a.title.si.split(/[\s\-–—:;,\.\?!\(\)\"\'\/]+/);
  words.forEach(w => {
    if (w.length > 2) wordCount[w] = (wordCount[w] || 0) + 1;
  });
});

const sorted = Object.entries(wordCount).sort((a,b) => b[1] - a[1]);
console.log('Total unique words:', sorted.length);
console.log('Top 50 most frequent words in headlines:');
console.log(sorted.slice(0, 50));
