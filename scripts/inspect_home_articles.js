import fs from 'fs';

const html = fs.readFileSync('scripts/live_home_latest.html', 'utf8');

// Find all Readmore links
const readmoreLinks = [...html.matchAll(/href=["']([^"']*Readmore\?newsID=([^"']+))["']/gi)];
console.log('Total Readmore occurrences:', readmoreLinks.length);

const uniqueNews = new Map();

for (const m of readmoreLinks) {
  const fullUrl = m[1];
  const newsID = m[2];

  // Try to find context around this link
  const linkPos = m.index;
  const surrounding = html.substring(Math.max(0, linkPos - 300), Math.min(html.length, linkPos + 600));

  // Extract title
  const textMatch = surrounding.match(/<a[^>]+href=["'][^"']*Readmore[^"']*["'][^>]*>([\s\S]*?)<\/a>/i);
  let title = textMatch ? textMatch[1].replace(/<[^>]+>/g, '').trim() : '';
  title = title.replace(/^-\s*/, '').trim();

  // Extract image
  const imgMatch = surrounding.match(/<img[^>]+src=["']([^"']+)["'][^>]*>/i);
  let img = imgMatch ? imgMatch[1] : '';

  if (title && title.length > 5 && !uniqueNews.has(newsID)) {
    uniqueNews.set(newsID, { newsID, title, img, fullUrl });
  }
}

console.log('Unique articles found on live homepage:', uniqueNews.size);
let count = 0;
for (const [id, item] of uniqueNews) {
  count++;
  console.log(`[${count}] ${item.title}`);
  console.log(`     Image: ${item.img}`);
  console.log(`     ID: ${item.newsID.substring(0, 30)}...`);
  if (count >= 15) break;
}
