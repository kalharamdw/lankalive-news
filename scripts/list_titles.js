import fs from 'fs';

const articles = JSON.parse(fs.readFileSync('src/data/articles.json', 'utf8'));

articles.forEach((a, i) => {
  console.log(`${i+1}. [${a.category}] ${a.title.si}`);
});
