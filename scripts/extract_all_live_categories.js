import fs from 'fs';
import path from 'path';

async function fetchCategory(cat, cookies) {
  console.log(`Fetching category: ${cat.name}...`);
  const res = await fetch(cat.url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      'Cookie': cookies || ''
    },
    redirect: 'follow'
  });
  const html = await res.text();
  console.log(`  HTML length for ${cat.name}: ${html.length}`);

  const regex = /data\.push\(\[\s*([\s\S]*?)\]\);/g;
  let match;
  const articles = [];

  while ((match = regex.exec(html)) !== null) {
    const block = match[1];
    const urlMatch = block.match(/href=["']([^"']*Readmore\?newsID=([^"'\s&]+))/i);
    const titleMatch = block.match(/<h5[^>]*>([\s\S]*?)<\/h5>/i);
    const dateMatch = block.match(/<p class=["']text-muted["']>([\s\S]*?)<\/p>/i);
    const imgMatch = block.match(/src=["']([^"']*upload\/([^"'\s]+))["']/i);
    const summaryMatch = block.match(/<div class=["']col-md-9["']>[\s\S]*?<div>([\s\S]*?)<\/div>/i);

    if (urlMatch && titleMatch) {
      let rawTitle = titleMatch[1].replace(/<[^>]+>/g, '').trim();
      let rawDate = dateMatch ? dateMatch[1].replace(/<[^>]+>/g, '').trim() : '';
      let imgFilename = imgMatch ? path.basename(imgMatch[2]) : null;
      let summary = summaryMatch ? summaryMatch[1].replace(/<[^>]+>/g, '').trim() : '';

      // Clean JavaScript concat artefacts like ' + "..." + '
      summary = summary.replace(/^['"\s\+]+|['"\s\+]+$/g, '').replace(/^"|"$/g, '').trim();
      try {
        summary = summary.replace(/\\u([0-9a-fA-F]{4})/g, (m, c) => String.fromCharCode(parseInt(c, 16)));
      } catch (e) {}

      articles.push({
        newsId: urlMatch[2],
        title: rawTitle,
        date: rawDate,
        imageFilename: imgFilename,
        summary: summary,
        category: cat.name
      });
    }
  }

  console.log(`  Extracted ${articles.length} articles from ${cat.name}`);
  return articles;
}

async function run() {
  const homeRes = await fetch('https://lankalive.lk/', {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
  });
  const cookies = homeRes.headers.get('set-cookie');

  const categories = [
    { name: 'Political News', url: 'https://lankalive.lk/si/Search/get_data?id=Political%20News&&type=MTM=' },
    { name: 'Foreign News', url: 'https://lankalive.lk/si/Search/get_data?id=Foreign%20News&&type=Mw==' },
    { name: 'Sports Live', url: 'https://lankalive.lk/si/Search/get_data?id=Sports%20Live&&type=NQ==' },
    { name: 'Business Live', url: 'https://lankalive.lk/si/Search/get_data?id=Business%20Live&&type=Ng==' },
    { name: 'Entertainment', url: 'https://lankalive.lk/si/Search/get_data?id=Entertainment&&type=MTE=' },
    { name: 'Gossip Live', url: 'https://lankalive.lk/si/Search/get_data?id=Gossip%20Live&&type=NA==' },
    { name: 'News Highlights', url: 'https://lankalive.lk/si/Search/get_data?id=News%20Highlights&&type=Mg==' },
  ];

  let allExtracted = [];
  for (const cat of categories) {
    const list = await fetchCategory(cat, cookies);
    allExtracted = allExtracted.concat(list);
  }

  console.log(`\nTOTAL EXTRACTED ARTICLES ACROSS ALL CATEGORIES: ${allExtracted.length}`);

  // Deduplicate by newsId
  const uniqueMap = new Map();
  allExtracted.forEach(a => {
    if (!uniqueMap.has(a.newsId)) {
      uniqueMap.set(a.newsId, a);
    }
  });

  const uniqueList = Array.from(uniqueMap.values());
  console.log(`UNIQUE ARTICLES BY newsId: ${uniqueList.length}`);

  // Check matching images on disk
  let onDisk = 0;
  uniqueList.forEach(a => {
    if (a.imageFilename && fs.existsSync(path.join('public', 'assets', 'images', 'articles', a.imageFilename))) {
      onDisk++;
    }
  });
  console.log(`Articles with images confirmed on disk: ${onDisk} / ${uniqueList.length}`);

  fs.writeFileSync('scripts/all_live_category_articles.json', JSON.stringify(uniqueList, null, 2));
  console.log('Saved scripts/all_live_category_articles.json');
}

run().catch(console.error);
