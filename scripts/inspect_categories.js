import fs from 'fs';

const articles = JSON.parse(fs.readFileSync("src/data/articles.json", "utf8"));
const catCounts = {};
articles.forEach(a => {
  catCounts[a.category] = (catCounts[a.category] || 0) + 1;
});
console.log("Current category counts in articles.json:", catCounts);
articles.forEach((a, i) => {
  console.log(`[${i+1}] ${a.id} | Cat: "${a.category}" | TitleSi: "${a.title.si}"`);
});
