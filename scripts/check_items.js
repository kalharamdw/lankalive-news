import fs from 'fs';

const scraped = JSON.parse(fs.readFileSync("scripts/scraped_articles.json", "utf8"));
for (let i = 11; i <= 16; i++) {
  console.log(`[${i}] ID: ${scraped[i].id} | URL: ${scraped[i].originalUrl} | Title: ${scraped[i].titleSi}`);
}
