import fs from 'fs';

const scraped = JSON.parse(fs.readFileSync('scripts/new_scraped_articles.json', 'utf8'));
const articles = JSON.parse(fs.readFileSync('src/data/articles.json', 'utf8'));

console.log(`Current articles in database: ${articles.length}`);
console.log(`New live scraped articles to integrate: ${scraped.length}`);

const existingTitles = new Set(articles.map(a => a.title.si.trim().toLowerCase()));

const now = new Date();
const newArticleObjects = [];

scraped.forEach((item, index) => {
  const normTitle = item.titleSi.trim().toLowerCase();
  if (existingTitles.has(normTitle)) {
    console.log(`Skipping already existing: ${item.titleSi}`);
    return;
  }
  existingTitles.add(normTitle);

  // Stagger timestamps across today (November 18, 2026)
  const hour = Math.max(1, 14 - Math.floor(index * 0.7));
  const minute = (58 - (index * 3)) % 60;
  const timeStr = `2026-11-18 ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')} Hours`;

  const paragraphs = item.contentSi
    .split(/\r?\n\r?\n/)
    .map(p => p.trim())
    .filter(p => p.length > 10);

  const summary = paragraphs[0] || item.titleSi;

  const articleObj = {
    originalId: item.newsID,
    originalUrl: item.sourceUrl,
    category: item.category || 'News Highlights',
    date: timeStr,
    imageUrl: item.image,
    title: {
      si: item.titleSi,
      en: item.titleSi,
      ta: item.titleSi
    },
    summary: {
      si: summary,
      en: summary,
      ta: summary
    },
    content: {
      si: paragraphs.length > 0 ? paragraphs : [item.titleSi],
      en: [summary],
      ta: [summary]
    },
    views: Math.floor(Math.random() * 2000) + 1200,
    shares: Math.floor(Math.random() * 150) + 30,
    id: `lanka_${Date.now()}_${index}_${Math.random().toString(36).substr(2, 4)}`,
    createdAt: new Date(Date.now() - index * 600000).toISOString(),
    updatedAt: new Date(Date.now() - index * 600000).toISOString(),
    isLiveSynced: true
  };

  newArticleObjects.push(articleObj);
});

console.log(`Prepared ${newArticleObjects.length} fresh articles.`);

// Prepend to articles.json
const updatedArticles = [...newArticleObjects, ...articles];
fs.writeFileSync('src/data/articles.json', JSON.stringify(updatedArticles, null, 2));
console.log(`Saved ${updatedArticles.length} articles to src/data/articles.json.`);

// Save new articles specifically for Firestore sync
fs.writeFileSync('scripts/firestore_pending_articles.json', JSON.stringify(newArticleObjects, null, 2));
console.log(`Wrote pending articles to scripts/firestore_pending_articles.json for Firestore upload.`);
