import fs from 'fs';

async function inspectHomepageSections() {
  const res = await fetch('https://lankalive.lk/', {
    headers: { 'User-Agent': 'Mozilla/5.0' }
  });
  const html = await res.text();
  fs.writeFileSync('scripts/live_home_full.html', html, 'utf8');

  // Let's find sections or headings
  const headings = [...html.matchAll(/<(h[1-6]|span|div|a)[^>]*class=["'][^"']*(title|heading|cat|section|news_read_more)[^"']*["'][^>]*>([\s\S]*?)<\/\1>/gi)];
  console.log('Sample headings/section markers:', headings.slice(0, 30).map(h => ({
    tag: h[1],
    text: h[3].replace(/<[^>]+>/g, '').trim()
  })).filter(h => h.text.length > 0 && h.text.length < 50));

  // Let's also check each category page on lankalive.lk
  const categories = [
    { name: 'Political News', url: 'https://lankalive.lk/si/Search/get_data?id=Political News&&type=MTM=' },
    { name: 'Business Live', url: 'https://lankalive.lk/si/Search/get_data?id=Business Live&&type=Ng==' },
    { name: 'Foreign News', url: 'https://lankalive.lk/si/Search/get_data?id=Foreign News&&type=Mw==' },
    { name: 'Sports Live', url: 'https://lankalive.lk/si/Search/get_data?id=Sports Live&&type=NQ==' },
    { name: 'Gossip Live', url: 'https://lankalive.lk/si/Search/get_data?id=Gossip Live&&type=NA==' },
    { name: 'Entertainment', url: 'https://lankalive.lk/si/Search/get_data?id=Entertainment&&type=MTE=' },
    { name: 'News Highlights', url: 'https://lankalive.lk/si/Search/get_data?id=News Highlights&&type=Mg==' },
    { name: 'Inside Stories', url: 'https://lankalive.lk/si/Search/get_data?id=Inside Stories&&type=Nw==' }
  ];

  for (const cat of categories) {
    try {
      const cRes = await fetch(cat.url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      const cHtml = await cRes.text();
      const newsIds = [...cHtml.matchAll(/Readmore\?newsID=([^"'\s&]+)/gi)].map(m => decodeURIComponent(m[1]));
      // unique
      const unique = [...new Set(newsIds)];
      console.log(`Category: ${cat.name} -> Found ${unique.length} articles.`);
      if (unique.length > 0) {
        console.log(`   First 3 IDs:`, unique.slice(0, 3));
      }
    } catch (e) {
      console.error(`Error fetching ${cat.name}:`, e.message);
    }
  }
}

inspectHomepageSections().catch(console.error);
