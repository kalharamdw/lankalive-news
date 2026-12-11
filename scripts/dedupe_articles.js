import fs from 'fs';

const articles = JSON.parse(fs.readFileSync('src/data/articles.json', 'utf8'));
console.log('Total before dedupe:', articles.length);

const seenTitles = new Set();
const seenNewsIDs = new Set();
const deduped = [];

for (const a of articles) {
  const title = (a.title && a.title.si ? a.title.si : '').trim();
  const normTitle = title.toLowerCase().replace(/[\s\.\.\-]+/g, '');
  const prefix = normTitle.substring(0, 30);
  const newsID = a.originalId || '';

  if (newsID && seenNewsIDs.has(newsID)) {
    continue;
  }
  if (prefix && seenTitles.has(prefix)) {
    continue;
  }

  if (newsID) seenNewsIDs.add(newsID);
  if (prefix) seenTitles.add(prefix);
  deduped.push(a);
}

console.log('Total after dedupe:', deduped.length);
fs.writeFileSync('src/data/articles.json', JSON.stringify(deduped, null, 2));

console.log('\nTop 15 unique articles:');
deduped.slice(0, 15).forEach((a, i) => {
  console.log(`[${i+1}] [${a.date}] [${a.category}] ${a.title.si}`);
});
