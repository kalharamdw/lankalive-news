import fs from 'fs';

const categories = [
  { name: 'News Highlights', url: 'https://lankalive.lk/si/Search/get_data?id=News Highlights&&type=Mg==' },
  { name: 'Political News', url: 'https://lankalive.lk/si/Search/get_data?id=Political News&&type=MTM=' },
  { name: 'Foreign News', url: 'https://lankalive.lk/si/Search/get_data?id=Foreign News&&type=Mw==' },
  { name: 'Gossip Live', url: 'https://lankalive.lk/si/Search/get_data?id=Gossip Live&&type=NA==' },
  { name: 'Sports Live', url: 'https://lankalive.lk/si/Search/get_data?id=Sports Live&&type=NQ==' },
  { name: 'Business Live', url: 'https://lankalive.lk/si/Search/get_data?id=Business Live&&type=Ng==' },
  { name: 'Entertainment', url: 'https://lankalive.lk/si/Search/get_data?id=Entertainment&&type=Nw==' }
];

async function scan() {
  const localArticles = JSON.parse(fs.readFileSync('src/data/articles.json', 'utf8'));
  const scrapedNow = JSON.parse(fs.readFileSync('scripts/new_scraped_articles.json', 'utf8'));

  const seenTitles = new Set([
    ...localArticles.map(a => a.title.si.trim().toLowerCase()),
    ...scrapedNow.map(a => a.titleSi.trim().toLowerCase())
  ]);

  const additionalMissing = [];

  for (const cat of categories) {
    try {
      const res = await fetch(cat.url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
      });
      if (!res.ok) continue;
      const html = await res.text();
      const readmoreLinks = [...html.matchAll(/href=["']([^"']*Readmore\?newsID=([^"']+))["']/gi)];

      for (const m of readmoreLinks) {
        const fullUrl = m[1];
        const newsID = m[2];
        const linkPos = m.index;
        const surrounding = html.substring(Math.max(0, linkPos - 300), Math.min(html.length, linkPos + 600));
        const textMatch = surrounding.match(/<a[^>]+href=["'][^"']*Readmore[^"']*["'][^>]*>([\s\S]*?)<\/a>/i);
        let title = textMatch ? textMatch[1].replace(/<[^>]+>/g, '').trim() : '';
        title = title.replace(/^-\s*/, '').replace(/&nbsp;/g, ' ').trim();

        if (title && title.length > 5) {
          const norm = title.toLowerCase();
          if (!seenTitles.has(norm)) {
            seenTitles.add(norm);
            additionalMissing.push({
              newsID,
              sourceUrl: fullUrl,
              title,
              category: cat.name
            });
          }
        }
      }
    } catch (e) {
      console.error('Error scanning ' + cat.name + ':', e.message);
    }
  }

  console.log('Additional missing articles found across category pages:', additionalMissing.length);
  additionalMissing.forEach((a, i) => console.log('[' + (i + 1) + '] [' + a.category + '] ' + a.title));
  fs.writeFileSync('scripts/additional_missing.json', JSON.stringify(additionalMissing, null, 2));
}

scan();
