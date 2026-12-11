import fs from 'fs';
import path from 'path';

const scraped = JSON.parse(fs.readFileSync('scripts/scraped_articles.json', 'utf8'));
const currentArticles = JSON.parse(fs.readFileSync('src/data/articles.json', 'utf8'));

console.log("Analyzing original image URLs in scraped articles...");
scraped.slice(0, 15).forEach(a => {
  console.log(`Title: ${a.titleSi.substring(0, 40)}...`);
  console.log(`Original Image URL: ${a.originalImageUrl}`);
  if (a.originalImageUrl) {
    const filename = path.basename(a.originalImageUrl.split('?')[0]);
    const exists = fs.existsSync(path.join('public', 'assets', 'images', 'articles', filename));
    console.log(`Filename: ${filename} -> Exists in uploaded files: ${exists}`);
  }
  console.log('---');
});
