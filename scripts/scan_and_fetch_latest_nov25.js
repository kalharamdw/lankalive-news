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

async function fetchPage(url) {
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8'
      }
    });
    if (!res.ok) return null;
    return await res.text();
  } catch (err) {
    console.error(`Fetch error for ${url}:`, err.message);
    return null;
  }
}

function parseArticlesFromHtml(html, defaultCategory = null) {
  const readmoreRegex = /href=["']([^"']*Readmore\?newsID=([^"']+))["']/gi;
  const items = [];
  let match;

  while ((match = readmoreRegex.exec(html)) !== null) {
    const fullUrl = match[1];
    const newsID = match[2];
    const linkPos = match.index;
    const surrounding = html.substring(Math.max(0, linkPos - 350), Math.min(html.length, linkPos + 650));

    const textMatch = surrounding.match(/<a[^>]+href=["'][^"']*Readmore[^"']*["'][^>]*>([\s\S]*?)<\/a>/i);
    let title = textMatch ? textMatch[1].replace(/<[^>]+>/g, '').trim() : '';
    title = title.replace(/^-\s*/, '').replace(/&nbsp;/g, ' ').trim();

    const imgMatch = surrounding.match(/<img[^>]+src=["']([^"']*(?:uploads|news|images|upload)[^"']*)["'][^>]*>/i);
    let image = '';
    if (imgMatch) {
      let rawImg = imgMatch[1].replace(/^\.\.\//, '').replace(/^\//, '');
      image = rawImg.startsWith('http') ? rawImg : `https://lankalive.lk/${rawImg}`;
    }

    if (title && title.length > 5) {
      items.push({
        newsID,
        title,
        image,
        category: defaultCategory,
        fullUrl: fullUrl.startsWith('http') ? fullUrl : `https://lankalive.lk${fullUrl.startsWith('/') ? '' : '/'}${fullUrl}`
      });
    }
  }
  return items;
}

async function run() {
  console.log('Loading local articles.json...');
  const localArticles = JSON.parse(fs.readFileSync('src/data/articles.json', 'utf8'));
  console.log(`Current local articles count: ${localArticles.length}`);

  const existingOriginalIds = new Set(localArticles.map(a => a.originalId).filter(Boolean));
  const existingPrefixes = new Set(
    localArticles
      .map(a => a.title?.si ? a.title.si.trim().toLowerCase().replace(/[\.\s…]+$/g, '').substring(0, 25) : '')
      .filter(Boolean)
  );

  const candidateMap = new Map();

  // 1. Scan Homepage
  console.log('Fetching homepage https://lankalive.lk/ ...');
  const homeHtml = await fetchPage('https://lankalive.lk/');
  if (homeHtml) {
    const homeItems = parseArticlesFromHtml(homeHtml, null);
    console.log(`Found ${homeItems.length} article links on homepage.`);
    for (const item of homeItems) {
      if (!candidateMap.has(item.newsID)) {
        candidateMap.set(item.newsID, item);
      }
    }
  }

  // 2. Scan all category endpoints
  for (const cat of categories) {
    console.log(`Fetching category: ${cat.name} (${cat.url}) ...`);
    const catHtml = await fetchPage(cat.url);
    if (catHtml) {
      const catItems = parseArticlesFromHtml(catHtml, cat.name);
      console.log(`Found ${catItems.length} article links in ${cat.name}.`);
      for (const item of catItems) {
        if (!candidateMap.has(item.newsID)) {
          candidateMap.set(item.newsID, item);
        } else if (!candidateMap.get(item.newsID).category && cat.name) {
          candidateMap.get(item.newsID).category = cat.name;
        }
      }
    }
  }

  console.log(`Total unique candidate articles scanned: ${candidateMap.size}`);

  // 3. Filter for truly new articles
  const newCandidates = [];
  for (const [newsID, item] of candidateMap.entries()) {
    if (existingOriginalIds.has(newsID)) {
      continue;
    }
    const normPrefix = item.title.trim().toLowerCase().replace(/[\.\s…]+$/g, '').substring(0, 25);
    if (normPrefix && existingPrefixes.has(normPrefix)) {
      continue;
    }
    newCandidates.push(item);
  }

  console.log(`Identified ${newCandidates.length} NEW articles not yet in our website!`);
  newCandidates.forEach((item, i) => {
    console.log(`[${i + 1}] [${item.category || 'To Determine'}] ${item.title}`);
  });

  fs.writeFileSync('scripts/new_candidates_nov25.json', JSON.stringify(newCandidates, null, 2));
}

run();
