import fs from 'fs';

const html = fs.readFileSync('scripts/live_home.html', 'utf8');

// Also let's check articles in src/data/articles.json
const currentArticles = JSON.parse(fs.readFileSync('src/data/articles.json', 'utf8'));
console.log('Current articles in our database:', currentArticles.length);
console.log('Latest 3 articles in our database:');
currentArticles.slice(0, 3).forEach(a => {
  console.log(`- [${a.id}] ${a.date} | ${a.category} | ${a.title?.si}`);
});

// Let's parse cards from live_home.html
const cardRegex = /<a[^>]+href=["']([^"']*Readmore\?newsID=([^"']+))["'][^>]*>([\s\S]*?)<\/a>/gi;
const found = new Map();

for (const match of html.matchAll(cardRegex)) {
  const fullUrl = match[1];
  const newsId = decodeURIComponent(match[2]);
  const inner = match[3];

  const imgMatch = inner.match(/<img[^>]+src=["']([^"']+)["']/i);
  const titleMatch = inner.match(/<(?:h[1-6]|p|div|span)[^>]*class=["'][^"']*(?:title|heading|text)[^"']*["'][^>]*>([\s\S]*?)<\/(?:h[1-6]|p|div|span)>/i) ||
                     inner.match(/<h[1-6][^>]*>([\s\S]*?)<\/h1>/i);
  
  // Clean title
  let title = '';
  if (titleMatch) {
    title = titleMatch[1].replace(/<[^>]+>/g, '').trim();
  } else {
    // try to get non-tag text
    const cleanText = inner.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (cleanText.length > 10) title = cleanText;
  }

  if (newsId && !found.has(newsId)) {
    found.set(newsId, {
      newsId,
      url: fullUrl,
      img: imgMatch ? imgMatch[1] : null,
      rawTitle: title
    });
  }
}

console.log(`Found ${found.size} articles on live homepage.`);
const sample = Array.from(found.values()).slice(0, 10);
sample.forEach(s => {
  console.log(`ID: ${s.newsId.slice(0, 20)}... | Img: ${s.img} | Title: ${s.rawTitle.slice(0, 60)}`);
});
