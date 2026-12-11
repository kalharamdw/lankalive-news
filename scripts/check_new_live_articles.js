import fs from 'fs';

const html = fs.readFileSync('scripts/live_home.html', 'utf8');
const ourArticles = JSON.parse(fs.readFileSync('src/data/articles.json', 'utf8'));

// Build lookup sets from our articles
const ourOrigIds = new Set(ourArticles.map(a => a.originalId).filter(Boolean));
const ourTitles = new Set(ourArticles.map(a => a.title?.si?.trim()).filter(Boolean));

// Extract all newsID from live_home
const matches = [...html.matchAll(/Readmore\?newsID=([^"'\s&]+)/gi)];
const liveNewsIds = [...new Set(matches.map(m => decodeURIComponent(m[1])))];

console.log('Total live news IDs on homepage:', liveNewsIds.length);

const missingFromOurDb = [];
for (const id of liveNewsIds) {
  if (!ourOrigIds.has(id)) {
    missingFromOurDb.push(id);
  }
}

console.log(`Of ${liveNewsIds.length} live articles, ${missingFromOurDb.length} are NOT yet in our database!`);
console.log('Missing IDs:', missingFromOurDb);
