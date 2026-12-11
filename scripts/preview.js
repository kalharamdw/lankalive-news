import fs from 'fs';

const articles = JSON.parse(fs.readFileSync("scripts/scraped_articles.json", "utf8"));
console.log("Total articles:", articles.length);
articles.forEach((a, i) => {
  console.log(`[${i+1}] ID: ${a.id} | Cat: ${a.category} | Date: ${a.date} | Title: ${a.titleSi}`);
});
