import fs from 'fs';

const categories = [
  { name: 'Political News', url: 'https://lankalive.lk/si/Search/get_data?id=Political News&&type=MTM=' },
  { name: 'Foreign News', url: 'https://lankalive.lk/si/Search/get_data?id=Foreign News&&type=Mw=' },
  { name: 'Gossip Live', url: 'https://lankalive.lk/si/Search/get_data?id=Gossip Live&&type=NA==' },
  { name: 'Sports Live', url: 'https://lankalive.lk/si/Search/get_data?id=Sports Live&&type=NQ==' },
  { name: 'Business Live', url: 'https://lankalive.lk/si/Search/get_data?id=Business Live&&type=Ng==' },
  { name: 'Entertainment', url: 'https://lankalive.lk/si/Search/get_data?id=Entertainment&&type=MTE=' }
];

async function check() {
  const localArticles = JSON.parse(fs.readFileSync('src/data/articles.json', 'utf8'));
  const existingPrefixes = new Set(
    localArticles.map(a => a.title?.si ? a.title.si.trim().toLowerCase().replace(/[\.\s…]+$/g, '').substring(0, 25) : '').filter(Boolean)
  );

  for (const cat of categories) {
    const res = await fetch(cat.url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
    });
    const html = await res.text();
    const readmoreRegex = /href=["']([^"']*Readmore\?newsID=([^"']+))["']/gi;
    let match;
    const catItems = [];

    while ((match = readmoreRegex.exec(html)) !== null) {
      const fullUrl = match[1];
      const newsID = match[2];
      const linkPos = match.index;
      const surrounding = html.substring(Math.max(0, linkPos - 300), Math.min(html.length, linkPos + 600));
      const textMatch = surrounding.match(/<a[^>]+href=["'][^"']*Readmore[^"']*["'][^>]*>([\s\S]*?)<\/a>/i);
      let title = textMatch ? textMatch[1].replace(/<[^>]+>/g, '').trim() : '';
      title = title.replace(/^-\s*/, '').replace(/&nbsp;/g, ' ').trim();
      if (title && title.length > 5) {
        catItems.push({ newsID, title });
      }
    }

    console.log(`\n=== Category: ${cat.name} (${catItems.length} items on lankalive.lk) ===`);
    catItems.slice(0, 5).forEach((item, i) => {
      const prefix = item.title.trim().toLowerCase().replace(/[\.\s…]+$/g, '').substring(0, 25);
      const isPresent = existingPrefixes.has(prefix);
      console.log(`  [${i+1}] [${isPresent ? 'ALREADY IN DB' : 'NEW!'}] ${item.title}`);
    });
  }
}

check();
