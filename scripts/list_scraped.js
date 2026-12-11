import fs from 'fs';
const data = JSON.parse(fs.readFileSync('scripts/new_scraped_articles.json', 'utf8'));
console.log('Total scraped:', data.length);
data.forEach((d, i) => console.log('[' + (i + 1) + '] [' + d.category + '] ' + d.titleSi));
