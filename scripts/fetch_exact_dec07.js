import fs from 'fs';

// Order matters: query specific categories FIRST, then News Highlights (type=2), then Top News (type=1 -> maps to News Highlights)
const CATEGORY_MAP = [
  { typeId: '13', name: 'Political News' },
  { typeId: '3',  name: 'Foreign News' },
  { typeId: '4',  name: 'Gossip Live' },
  { typeId: '5',  name: 'Sports Live' },
  { typeId: '6',  name: 'Business Live' },
  { typeId: '11', name: 'Entertainment' },
  { typeId: '2',  name: 'News Highlights' },
  { typeId: '1',  name: 'News Highlights' } // Top News / Breaking on lankalive.lk
];

function normId(rawId) {
  if (!rawId) return '';
  let id = String(rawId).trim();
  try {
    while (id.includes('%')) {
      const dec = decodeURIComponent(id);
      if (dec === id) break;
      id = dec;
    }
  } catch (_) {}
  return id;
}

function normTitle(t) {
  return String(t || '')
    .trim()
    .toLowerCase()
    .replace(/[\.\s…\-–—:,"'‘’“”()]+/g, ' ')
    .trim()
    .substring(0, 32);
}

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/[ \t\r]+/g, ' ')
    .trim();
}

async function fetchCategorySearch(typeId, dateFrom, dateTo) {
  const form = new URLSearchParams({
    article_type: String(typeId),
    dateFrom,
    dateTo
  });
  const res = await fetch('https://lankalive.lk/si/Search/search_data', {
    method: 'POST',
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: form.toString()
  });
  if (!res.ok) return [];
  const html = await res.text();

  const items = [];
  const pushRegex = /data\.push\(\[([\s\S]*?)\]\);/g;
  let m;
  while ((m = pushRegex.exec(html)) !== null) {
    const block = m[1];
    const urlMatch = block.match(/href="([^"]*Readmore\?newsID=([^"&]+))"/i);
    if (!urlMatch) continue;
    const newsID = normId(urlMatch[2]);

    const titleMatch = block.match(/<h5[^>]*>([\s\S]*?)<\/h5>/i);
    const title = titleMatch ? decodeHtmlEntities(titleMatch[1].replace(/<[^>]+>/g, '')) : '';

    const dateMatch = block.match(/(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}(?::\d{2})?)/);
    const date = dateMatch ? dateMatch[1] : '';

    const imgMatch = block.match(/<img[^>]+src="([^"]+)"/i);
    let image = '';
    if (imgMatch) {
      let rawImg = imgMatch[1].replace(/^\.\.\//, '').replace(/^\//, '');
      image = rawImg.startsWith('http') ? rawImg : `https://lankalive.lk/${rawImg}`;
    }

    items.push({ newsID, title, date, image });
  }
  return items;
}

async function fetchHomepageSections() {
  const res = await fetch('https://lankalive.lk/', {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
  });
  const html = await res.text();

  const sections = [
    'News Highlights',
    'Political News',
    'Foreign News',
    'Gossip Live',
    'Sports Live',
    'Business Live',
    'Entertainment'
  ];

  const markers = [];
  for (const sec of sections) {
    const pattern = `<h1 class="bg-white">${sec}</h1>`;
    const idx = html.indexOf(pattern);
    if (idx !== -1) markers.push({ name: sec, idx });
  }
  markers.sort((a, b) => a.idx - b.idx);

  const sectionItems = [];

  // Also grab hero/top stories BEFORE the first section header (maps to News Highlights unless found in a specific section)
  if (markers.length > 0) {
    const heroSlice = html.substring(0, markers[0].idx);
    const seenHero = new Set();
    const linkRegex = /href=["']([^"']*Readmore\?newsID=([^"'&]+))["']/gi;
    let m;
    while ((m = linkRegex.exec(heroSlice)) !== null) {
      const newsID = normId(m[2]);
      if (seenHero.has(newsID)) continue;
      seenHero.add(newsID);
      sectionItems.push({ newsID, category: 'News Highlights', source: 'homepage:Hero/TopNews' });
    }
  }

  for (let i = 0; i < markers.length; i++) {
    const start = markers[i].idx;
    const end = i + 1 < markers.length ? markers[i + 1].idx : html.indexOf('<footer', start);
    const slice = html.substring(start, end === -1 ? html.length : end);

    const seen = new Set();
    const linkRegex = /href=["']([^"']*Readmore\?newsID=([^"'&]+))["']/gi;
    let m;
    while ((m = linkRegex.exec(slice)) !== null) {
      const newsID = normId(m[2]);
      if (seen.has(newsID)) continue;
      seen.add(newsID);
      sectionItems.push({ newsID, category: markers[i].name, source: `homepage:${markers[i].name}` });
    }
  }
  return sectionItems;
}

async function fetchArticleDetail(newsID) {
  const url = `https://lankalive.lk/si/Readmore?newsID=${encodeURIComponent(newsID)}`;
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
    });
    if (!res.ok) return null;
    const html = await res.text();

    const mainEnd = html.indexOf('පිළිතුරු ලබාදීමේ අයිතිය');
    const fallbackEnd = html.indexOf('Top News');
    const cutoff = mainEnd !== -1 ? mainEnd : (fallbackEnd !== -1 ? fallbackEnd : html.length);
    const mainSlice = html.substring(0, cutoff);

    // Title
    const titleMatch = mainSlice.match(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/i);
    const title = titleMatch ? decodeHtmlEntities(titleMatch[1].replace(/<[^>]+>/g, '')) : '';

    // Exact publication timestamp
    const dateMatch = mainSlice.match(/(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}(?::\d{2})?(?:\s*Hours?)?)/i);
    let dateStr = dateMatch ? dateMatch[1].trim() : '';

    // Image
    const imgMatch =
      mainSlice.match(/<img[^>]+src=["']([^"']*apanel\/img\/static\/news\/upload[^"']*)["']/i) ||
      mainSlice.match(/<img[^>]+src=["']([^"']*(?:uploads|news|upload)[^"']*)["']/i);
    let image = '';
    if (imgMatch) {
      let rawImg = imgMatch[1].replace(/^\.\.\//, '').replace(/^\//, '');
      image = rawImg.startsWith('http') ? rawImg : `https://lankalive.lk/${rawImg}`;
    }

    // Extract article body paragraphs cleanly (splitting on <br> and </p> BEFORE collapsing spaces!)
    const readMoreP = mainSlice.match(/<p[^>]*class=["'][^"']*news_read_more[^"']*["'][^>]*>([\s\S]*?)<\/p>/i);
    let rawBlocks = [];
    if (readMoreP) {
      rawBlocks = readMoreP[1]
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/p>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .split(/\n+/)
        .map(s => decodeHtmlEntities(s));
    } else {
      rawBlocks = [...mainSlice.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)]
        .flatMap(m => m[1].replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').split(/\n+/))
        .map(s => decodeHtmlEntities(s));
    }

    const paragraphs = [];
    for (const p of rawBlocks) {
      if (
        p.length > 15 &&
        !/^\d{4}-\d{2}-\d{2}/.test(p) &&
        !p.includes('hello@lankalive.lk') &&
        !p.includes('මෙම වෙබ් අඩවියේ පළකරනු ලබන') &&
        !p.includes('විමසීම් සඳහා අපගේ') &&
        !paragraphs.includes(p)
      ) {
        paragraphs.push(p);
      }
    }

    return { title, dateStr, image, paragraphs, originalUrl: url };
  } catch (err) {
    console.error(`Error fetching Readmore ${newsID}:`, err.message);
    return null;
  }
}

async function run() {
  const localArticles = JSON.parse(fs.readFileSync('src/data/articles.json', 'utf8'));
  const existingIds = new Set(localArticles.map(a => normId(a.originalId)).filter(Boolean));
  const existingTitles = new Set(localArticles.map(a => normTitle(a.title?.si)).filter(Boolean));

  const foundMap = new Map();

  // 1. Fetch from exact category search endpoints (Nov 20 to Dec 08, 2026)
  console.log('=== 1. Querying exact lankalive.lk category search endpoints (2026-11-20 to 2026-12-08) ===');
  for (const cat of CATEGORY_MAP) {
    const items = await fetchCategorySearch(cat.typeId, '2026-11-20', '2026-12-08');
    console.log(`  [${cat.name}] (type=${cat.typeId}): ${items.length} articles returned`);
    for (const item of items) {
      if (!foundMap.has(item.newsID)) {
        foundMap.set(item.newsID, { ...item, category: cat.name, source: `search:type=${cat.typeId}(${cat.name})` });
      }
    }
  }

  // 2. Cross-check homepage sections (specific sections first, then Hero/TopNews)
  console.log('\n=== 2. Cross-checking homepage sections ===');
  const homeSecItems = await fetchHomepageSections();
  // Sort so specific categories come before Hero/TopNews
  homeSecItems.sort((a, b) => (a.source.includes('Hero') ? 1 : 0) - (b.source.includes('Hero') ? 1 : 0));
  console.log(`  Found ${homeSecItems.length} section-tagged items on homepage`);
  for (const item of homeSecItems) {
    if (!foundMap.has(item.newsID)) {
      foundMap.set(item.newsID, {
        newsID: item.newsID,
        title: '',
        date: '',
        image: '',
        category: item.category,
        source: item.source
      });
    }
  }

  console.log(`\nTotal unique articles collected from lankalive.lk: ${foundMap.size}`);

  // 3. Filter out already-existing articles
  const toScrape = [];
  for (const [id, item] of foundMap.entries()) {
    if (existingIds.has(id)) continue;
    const nt = normTitle(item.title);
    if (nt && nt.length > 10 && existingTitles.has(nt)) continue;
    toScrape.push(item);
  }

  console.log(`New candidates to scrape full details for: ${toScrape.length}\n`);

  // Concurrent batched scraping (6 at a time)
  const scraped = [];
  const BATCH_SIZE = 6;
  for (let i = 0; i < toScrape.length; i += BATCH_SIZE) {
    const batch = toScrape.slice(i, i + BATCH_SIZE);
    const details = await Promise.all(batch.map(item => fetchArticleDetail(item.newsID)));
    for (let j = 0; j < batch.length; j++) {
      const item = batch[j];
      const detail = details[j];
      if (!detail || !detail.title) continue;

      const nt = normTitle(detail.title);
      if (nt && nt.length > 10 && existingTitles.has(nt)) continue;

      let finalDate = detail.dateStr || item.date || '';
      if (finalDate) {
        finalDate = finalDate.replace(/(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2})(:\d{2})?(\s*Hours?)?/i, '$1 Hours');
      } else {
        finalDate = '2026-12-07 09:00 Hours';
      }

      scraped.push({
        newsID: item.newsID,
        originalUrl: detail.originalUrl,
        category: item.category,
        source: item.source,
        date: finalDate,
        title: detail.title,
        imageUrl: detail.image || item.image || 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=1200&q=80',
        paragraphs: detail.paragraphs.length > 0 ? detail.paragraphs : [detail.title],
        summary: detail.paragraphs[0] || detail.title
      });
    }
  }

  // Deduplicate within scraped itself by normalized title
  const deduped = [];
  const seenTitles = new Set();
  // Sort newest first
  scraped.sort((a, b) => b.date.localeCompare(a.date));
  for (const a of scraped) {
    const nt = normTitle(a.title);
    if (seenTitles.has(nt)) continue;
    seenTitles.add(nt);
    deduped.push(a);
  }

  console.log(`=== VERIFIED NEW ARTICLES (${deduped.length}) ===`);
  deduped.forEach((r, idx) => {
    console.log(`[${idx + 1}] [${r.category}] [${r.date}] (${r.paragraphs.length} paras) ${r.title}`);
  });

  const counts = {};
  deduped.forEach(a => { counts[a.category] = (counts[a.category] || 0) + 1; });
  console.log('\n=== CATEGORY BREAKDOWN ===');
  console.table(counts);

  fs.writeFileSync('scripts/scraped_dec07_articles.json', JSON.stringify(deduped, null, 2));
}

run();
