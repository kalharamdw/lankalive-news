import fs from 'fs';

const localArticles = JSON.parse(fs.readFileSync('src/data/articles.json', 'utf8'));
const localTitles = new Set(localArticles.map(a => a.title.si.trim().toLowerCase()));

const html = fs.readFileSync('scripts/live_home_latest.html', 'utf8');
const readmoreLinks = [...html.matchAll(/href=["']([^"']*Readmore\?newsID=([^"']+))["']/gi)];

const uniqueNews = new Map();

for (const m of readmoreLinks) {
  const fullUrl = m[1];
  const newsID = m[2];
  const linkPos = m.index;
  const surrounding = html.substring(Math.max(0, linkPos - 300), Math.min(html.length, linkPos + 600));
  const textMatch = surrounding.match(/<a[^>]+href=["'][^"']*Readmore[^"']*["'][^>]*>([\s\S]*?)<\/a>/i);
  let title = textMatch ? textMatch[1].replace(/<[^>]+>/g, '').trim() : '';
  title = title.replace(/^-\s*/, '').replace(/&nbsp;/g, ' ').trim();

  const imgMatch = surrounding.match(/<img[^>]+src=["']([^"']+)["'][^>]*>/i);
  let img = imgMatch ? imgMatch[1] : '';

  if (title && title.length > 5 && !uniqueNews.has(newsID)) {
    uniqueNews.set(newsID, { newsID, title, img, fullUrl });
  }
}

const missing = [];
const existing = [];

for (const [id, item] of uniqueNews) {
  const normTitle = item.title.trim().toLowerCase();
  // Check if title or close substring is in localTitles
  const match = localArticles.find(a => {
    const t = a.title.si.trim().toLowerCase();
    return t === normTitle || t.includes(normTitle) || normTitle.includes(t) || (a.sourceUrl && a.sourceUrl.includes(item.newsID));
  });

  if (match) {
    existing.push({ item, match });
  } else {
    missing.push(item);
  }
}

console.log(`Summary:`);
console.log(`Total live homepage items: ${uniqueNews.size}`);
console.log(`Already in local database: ${existing.length}`);
console.log(`Missing from local database: ${missing.length}`);

console.log(`\nNewest Missing Articles from lankalive.lk:`);
missing.forEach((m, i) => {
  console.log(`[${i+1}] ${m.title}`);
  console.log(`     Link: ${m.fullUrl}`);
});
