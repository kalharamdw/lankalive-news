import fs from 'fs';

const html = fs.readFileSync('scripts/live_home.html', 'utf8');

// Also let's check category pages
const categories = [
  { name: 'Political News', url: 'https://lankalive.lk/si/Search/get_data?id=Political News&&type=MTM=' },
  { name: 'Business Live', url: 'https://lankalive.lk/si/Search/get_data?id=Business Live&&type=Ng==' },
  { name: 'Foreign News', url: 'https://lankalive.lk/si/Search/get_data?id=Foreign News&&type=Mw==' },
  { name: 'Sports Live', url: 'https://lankalive.lk/si/Search/get_data?id=Sports Live&&type=NQ==' },
  { name: 'Gossip Live', url: 'https://lankalive.lk/si/Search/get_data?id=Gossip Live&&type=NA==' },
  { name: 'Entertainment', url: 'https://lankalive.lk/si/Search/get_data?id=Entertainment&&type=MTE=' },
  { name: 'News Highlights', url: 'https://lankalive.lk/si/Search/get_data?id=News Highlights&&type=Mg==' }
];

async function mapCategories() {
  const catMap = new Map();
  for (const cat of categories) {
    try {
      const res = await fetch(cat.url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      const pageHtml = await res.text();
      const matches = [...pageHtml.matchAll(/Readmore\?newsID=([^"'\s&]+)/gi)];
      matches.forEach(m => {
        const id = decodeURIComponent(m[1]);
        if (!catMap.has(id)) catMap.set(id, cat.name);
      });
    } catch(e) {}
  }
  console.log(`Mapped ${catMap.size} news IDs to categories.`);
  return catMap;
}

mapCategories();
