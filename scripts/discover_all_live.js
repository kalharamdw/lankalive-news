import fs from 'fs';

const categories = [
  'https://lankalive.lk',
  'https://lankalive.lk/si/Search/get_data?id=News Highlights&&type=Mg==',
  'https://lankalive.lk/si/Search/get_data?id=Political News&&type=MTM=',
  'https://lankalive.lk/si/Search/get_data?id=Foreign News&&type=Mw==',
  'https://lankalive.lk/si/Search/get_data?id=Gossip Live&&type=NA==',
  'https://lankalive.lk/si/Search/get_data?id=Sports Live&&type=NQ==',
  'https://lankalive.lk/si/Search/get_data?id=Business Live&&type=Ng==',
  'https://lankalive.lk/si/Search/get_data?id=Entertainment&&type=MTE='
];

async function discoverAll() {
  const allIds = new Set();
  const ourArticles = JSON.parse(fs.readFileSync('src/data/articles.json', 'utf8'));
  const ourOrigIds = new Set(ourArticles.map(a => a.originalId).filter(Boolean));
  const ourTitles = new Set(ourArticles.map(a => a.title?.si?.trim()).filter(Boolean));

  for (const catUrl of categories) {
    try {
      console.log('Fetching', catUrl);
      const res = await fetch(catUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      const html = await res.text();
      const matches = [...html.matchAll(/Readmore\?newsID=([^"'\s&]+)/gi)];
      matches.forEach(m => {
        const id = decodeURIComponent(m[1]);
        allIds.add(id);
      });
    } catch(e) {
      console.error('Error fetching', catUrl, e.message);
    }
  }

  console.log(`Total unique live news IDs found across all categories: ${allIds.size}`);
  
  const brandNew = [];
  for (const id of allIds) {
    if (!ourOrigIds.has(id)) {
      brandNew.push(id);
    }
  }

  console.log(`Brand new articles not in our database: ${brandNew.length}`);
  fs.writeFileSync('scripts/brand_new_ids.json', JSON.stringify(brandNew, null, 2), 'utf8');
}

discoverAll();
