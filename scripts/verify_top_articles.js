import fs from 'fs';

const articles = JSON.parse(fs.readFileSync('src/data/articles.json', 'utf8'));
console.log('Total articles:', articles.length);
console.log('\nTop 30 Articles & Their Exact Official Categories:');
articles.slice(0, 30).forEach((a, i) => {
  console.log(`[${i+1}] [${a.category}] ${a.title.si}`);
});
