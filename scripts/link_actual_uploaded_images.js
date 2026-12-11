import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const articles = JSON.parse(fs.readFileSync(path.join(rootDir, 'src', 'data', 'articles.json'), 'utf8'));
const scraped = JSON.parse(fs.readFileSync(path.join(rootDir, 'scripts', 'scraped_articles.json'), 'utf8'));

const articleImagesDir = path.join(rootDir, 'public', 'assets', 'images', 'articles');
const availableFiles = fs.readdirSync(articleImagesDir);
const fileSet = new Set(availableFiles);

console.log(`Available files in ${articleImagesDir}: ${availableFiles.length}`);

let matchedCount = 0;

articles.forEach((art, i) => {
  // Find matching entry in scraped data
  const sc = scraped.find(s => s.id === art.id || s.titleSi === art.title.si || s.originalUrl === art.originalUrl);
  
  if (sc && sc.originalImageUrl) {
    const rawFilename = path.basename(sc.originalImageUrl.split('?')[0]);
    // URL-decoded filename
    const decodedFilename = decodeURIComponent(rawFilename);

    if (fileSet.has(decodedFilename)) {
      art.imageUrl = `/assets/images/articles/${decodedFilename}`;
      matchedCount++;
      console.log(`[${i+1}] Matched exact file: ${decodedFilename}`);
    } else if (fileSet.has(rawFilename)) {
      art.imageUrl = `/assets/images/articles/${rawFilename}`;
      matchedCount++;
      console.log(`[${i+1}] Matched raw file: ${rawFilename}`);
    } else {
      // Look for any file starting with the same ID prefix (e.g. 65480)
      const prefixMatch = decodedFilename.match(/^(\d{5})/);
      if (prefixMatch) {
        const prefix = prefixMatch[1];
        const candidate = availableFiles.find(f => f.startsWith(prefix));
        if (candidate) {
          art.imageUrl = `/assets/images/articles/${candidate}`;
          matchedCount++;
          console.log(`[${i+1}] Matched by prefix ${prefix}: ${candidate}`);
        } else {
          console.log(`[${i+1}] No file for prefix ${prefix}`);
        }
      }
    }
  } else {
    console.log(`[${i+1}] No originalImageUrl for article: ${art.title.si.substring(0, 30)}`);
  }
});

console.log(`\nTotal matched articles: ${matchedCount} / ${articles.length}`);

fs.writeFileSync(path.join(rootDir, 'src', 'data', 'articles.json'), JSON.stringify(articles, null, 2), 'utf8');
console.log("Updated src/data/articles.json with actual original CMS uploaded image paths!");
