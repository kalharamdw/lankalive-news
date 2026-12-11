import fs from 'fs';

async function fetchOne() {
  const url = 'https://lankalive.lk/si/Readmore?newsID=MTAzOTZmMDUzY2Q2M2E0MDU2YTBkMDkxYTk0Y2EzNDA5YjIzYTdmZA%3D%3D';
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  const html = await res.text();

  const titleMatch = html.match(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/i);
  let title = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, '').trim() : '';

  const imgMatch = html.match(/<img[^>]+src=["']([^"']*(?:uploads|news|images|upload)[^"']*)["'][^>]*>/i);
  let image = '';
  if (imgMatch) {
    let rawImg = imgMatch[1].replace(/^\.\.\//, '').replace(/^\//, '');
    image = rawImg.startsWith('http') ? rawImg : 'https://lankalive.lk/' + rawImg;
  }

  const pMatches = [...html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)]
    .map(m => m[1].replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim())
    .filter(p => p.length > 25 && !p.includes('hello@lankalive.lk') && !p.includes('මෙම වෙබ් අඩවියේ පළකරනු ලබන'));

  const scraped = JSON.parse(fs.readFileSync('scripts/new_scraped_articles.json', 'utf8'));
  scraped.push({
    newsID: 'MTAzOTZmMDUzY2Q2M2E0MDU2YTBkMDkxYTk0Y2EzNDA5YjIzYTdmZA%3D%3D',
    sourceUrl: url,
    titleSi: title || 'ගහෙන් වැටුණු ශ්‍රී ලංකාවට ගොනෙකුත් අනී',
    image: image || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=1200&q=80',
    contentSi: pMatches.join('\n\n') || title,
    category: 'Sports Live'
  });

  // Deduplicate by titleSi
  const seen = new Set();
  const deduped = [];
  for (const item of scraped) {
    const key = item.titleSi.trim().toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      deduped.push(item);
    }
  }

  fs.writeFileSync('scripts/new_scraped_articles.json', JSON.stringify(deduped, null, 2));
  console.log('Final deduped count:', deduped.length);
}

fetchOne();
