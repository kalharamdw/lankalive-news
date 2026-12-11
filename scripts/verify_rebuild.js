import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const articles = JSON.parse(fs.readFileSync(path.join(rootDir, 'src', 'data', 'articles.json'), 'utf8'));

console.log("=== RUNNING FULL REBUILD QUALITY & PRESERVATION AUDIT ===");

let passCount = 0;
let failCount = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`[PASS] ${message}`);
    passCount++;
  } else {
    console.error(`[FAIL] ${message}`);
    failCount++;
  }
}

// 1. Article Count
assert(articles.length === 46, `Preserved all 46 articles (found: ${articles.length})`);

// 2. Multilingual Integrity for Every Article
let missingSi = 0;
let missingEn = 0;
let missingTa = 0;
let missingImages = 0;

articles.forEach((art, i) => {
  if (!art.title.si || !art.content.si || art.content.si.length === 0) missingSi++;
  if (!art.title.en || !art.content.en || art.content.en.length === 0) missingEn++;
  if (!art.title.ta || !art.content.ta || art.content.ta.length === 0) missingTa++;

  const imgPath = path.join(rootDir, 'public', art.imageUrl.replace(/^\//, ''));
  if (!fs.existsSync(imgPath)) {
    missingImages++;
  }
});

assert(missingSi === 0, `All 46 articles have complete Sinhala content`);
assert(missingEn === 0, `All 46 articles have complete English content`);
assert(missingTa === 0, `All 46 articles have complete Tamil content`);
assert(missingImages === 0, `All 46 articles have corresponding local image files`);

// 3. Logo Preservation
const logoPath = path.join(rootDir, 'public', 'assets', 'logos', 'logo.png');
assert(fs.existsSync(logoPath) && fs.statSync(logoPath).size > 1000, `Original logo preserved at public/assets/logos/logo.png`);

// 4. Commercial Ads Preservation
const ads = ['Marikkar100300.jpg', 'Sanjeewa100300.jpg', 'cha.jpeg', 'what.jpeg'];
ads.forEach(ad => {
  const adPath = path.join(rootDir, 'public', 'assets', 'ads', ad);
  assert(fs.existsSync(adPath), `Sponsor ad preserved: ${ad}`);
});

// 5. Build Artifacts Check
const distHtml = path.join(rootDir, 'dist', 'index.html');
const distSitemap = path.join(rootDir, 'dist', 'sitemap.xml');
const distRobots = path.join(rootDir, 'dist', 'robots.txt');

assert(fs.existsSync(distHtml), `Production dist/index.html generated`);
assert(fs.existsSync(distSitemap), `Production dist/sitemap.xml generated`);
assert(fs.existsSync(distRobots), `Production dist/robots.txt generated`);

console.log(`\nAUDIT SUMMARY: ${passCount} PASSED, ${failCount} FAILED.`);
if (failCount > 0) process.exit(1);
