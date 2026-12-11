import fs from 'fs';

async function checkAllCategoryTypes() {
  const discoveredArticles = new Map(); // url -> { title, type }

  for (let i = 1; i <= 20; i++) {
    const typeB64 = Buffer.from(i.toString()).toString('base64');
    const url = `https://lankalive.lk/si/Search/get_data?id=Category&&type=${encodeURIComponent(typeB64)}`;
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      if (!res.ok) continue;
      const html = await res.text();
      
      const matches = [...html.matchAll(/<a[^>]+href=["']([^"']*Readmore\?newsID=[^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi)];
      console.log(`Type ${i} (${typeB64}): found ${matches.length} articles`);

      for (const m of matches) {
        let aUrl = m[1].trim();
        if (aUrl.startsWith('/')) aUrl = 'https://lankalive.lk' + aUrl;
        else if (!aUrl.startsWith('http')) aUrl = 'https://lankalive.lk/' + aUrl;
        const title = m[2].replace(/<[^>]+>/g, '').trim();
        if (title.length > 5 && !discoveredArticles.has(aUrl)) {
          discoveredArticles.set(aUrl, { title, type: i });
        }
      }
    } catch (e) {
      console.error(`Error for type ${i}:`, e.message);
    }
  }

  console.log(`\nTotal unique articles across all categories: ${discoveredArticles.size}`);
  const list = Array.from(discoveredArticles.entries()).map(([url, data]) => ({ url, ...data }));
  fs.writeFileSync('scripts/all_category_articles.json', JSON.stringify(list, null, 2), 'utf8');
}

checkAllCategoryTypes();
