import fs from 'fs';

async function checkOtherCategories() {
  const homeRes = await fetch('https://lankalive.lk/', {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
  });
  const cookies = homeRes.headers.get('set-cookie');

  const otherUrls = [
    { name: 'Highlights', url: 'https://lankalive.lk/si/Search/get_data?id=Highlights&&type=MQ==' },
    { name: 'Inside Stories', url: 'https://lankalive.lk/si/Search/get_data?id=Inside%20Stories&&type=Nw==' },
    { name: 'Web Kolama', url: 'https://lankalive.lk/si/Search/get_data?id=%E0%B7%80%E0%B7%99%E0%B6%B6%E0%B7%82%20%E0%B6%9A%E0%B7%9c%E0%B6%BD%E0%B6%B8%20/%20Web%20Kolama%20&&type=MTQ=' },
    { name: 'Ada Dawasa', url: 'https://lankalive.lk/si/Search/get_data?id=%E0%B6%85%E0%B4%AF%20%E0%B6%AF%E0%B7%80%E0%B7%83%20%20/%20Ada%20Dawasa&&type=MTQ=' }
  ];

  const existing = JSON.parse(fs.readFileSync('scripts/all_live_category_articles.json', 'utf8'));
  const existingIds = new Set(existing.map(a => a.newsId));

  for (const item of otherUrls) {
    try {
      const res = await fetch(item.url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
          'Cookie': cookies || ''
        },
        redirect: 'follow'
      });
      const html = await res.text();
      const regex = /data\.push\(\[\s*([\s\S]*?)\]\);/g;
      let match;
      let count = 0;
      let newCount = 0;
      while ((match = regex.exec(html)) !== null) {
        count++;
        const block = match[1];
        const urlMatch = block.match(/href=["']([^"']*Readmore\?newsID=([^"'\s&]+))/i);
        if (urlMatch && !existingIds.has(urlMatch[2])) {
          newCount++;
        }
      }
      console.log(`[${item.name}] Total: ${count}, New to library: ${newCount}`);
    } catch (e) {
      console.error(item.name, e.message);
    }
  }
}

checkOtherCategories().catch(console.error);
