import fs from 'fs';
import path from 'path';

// Load existing articles
const existingArticles = JSON.parse(fs.readFileSync('src/data/articles.json', 'utf8'));
const existingTitles = new Set(existingArticles.map(a => a.title.si.trim()));
const existingImages = new Set(existingArticles.map(a => a.imageUrl.replace('/assets/images/articles/', '')));

// Load all live scraped articles
const allScraped = JSON.parse(fs.readFileSync('scripts/all_live_category_articles.json', 'utf8'));

// Verify image on disk helper
function imageExists(filename) {
  if (!filename) return false;
  return fs.existsSync(path.join('public', 'assets', 'images', 'articles', filename));
}

// Select top 15 candidates per category
const targetCategories = [
  'Political News',
  'Foreign News',
  'Sports Live',
  'Business Live',
  'Entertainment',
  'Gossip Live',
  'News Highlights'
];

const selectedByCategory = {};
targetCategories.forEach(c => selectedByCategory[c] = []);

allScraped.forEach(item => {
  const cat = item.category;
  if (!targetCategories.includes(cat)) return;
  if (selectedByCategory[cat].length >= 15) return;
  if (existingTitles.has(item.title.trim())) return;
  if (existingImages.has(item.imageFilename)) return;
  if (!imageExists(item.imageFilename)) return;
  if (item.title.length < 5 || item.summary.length < 10) return;

  selectedByCategory[cat].push(item);
  existingTitles.add(item.title.trim());
  existingImages.add(item.imageFilename);
});

let totalSelected = 0;
targetCategories.forEach(c => {
  console.log(`Selected for ${c}: ${selectedByCategory[c].length}`);
  totalSelected += selectedByCategory[c].length;
});
console.log(`Total new candidate articles: ${totalSelected}`);

fs.writeFileSync('scripts/selected_new_articles.json', JSON.stringify(selectedByCategory, null, 2));
console.log('Saved scripts/selected_new_articles.json');
