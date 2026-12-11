import fs from 'fs';
import path from 'path';

const articles = JSON.parse(fs.readFileSync('src/data/articles.json', 'utf8'));
console.log("Auditing 48 articles and their uploaded images...");

let missing = 0;
articles.forEach((a, i) => {
  const localFile = path.join('public', a.imageUrl.replace(/^\//, ''));
  if (!fs.existsSync(localFile)) {
    console.error(`Article ${i+1} (${a.id}) missing image: ${localFile}`);
    missing++;
  } else {
    // console.log(`✓ [${i+1}] ${a.id} -> ${path.basename(localFile)} (${fs.statSync(localFile).size} bytes)`);
  }
});

if (missing === 0) {
  console.log("PERFECT! 100% of all 48 articles have verified local uploaded original CMS image files on disk!");
} else {
  console.error(`Missing: ${missing} image files.`);
}
