import fs from 'fs';
import path from 'path';

const categoryTypeMap = {
  1: 'News Highlights',
  2: 'News Highlights',
  3: 'Foreign News',
  4: 'Gossip Live',
  5: 'Sports Live',
  6: 'Business Live',
  11: 'Entertainment',
  12: 'News Highlights',
  13: 'Political News',
  14: 'News Highlights'
};

async function fetchAllTypes() {
  const homeRes = await fetch('https://lankalive.lk/', {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
  });
  const cookies = homeRes.headers.get('set-cookie');

  const typesToFetch = [1, 2, 3, 4, 5, 6, 11, 12, 13, 14];
  const allArticles = [];

  for (const typeId of typesToFetch) {
    const b64 = Buffer.from(String(typeId)).toString('base64');
    const catName = categoryTypeMap[typeId] || 'News Highlights';
    const url = `https://lankalive.lk/si/Search/get_data?id=${encodeURIComponent(catName)}&&type=${encodeURIComponent(b64)}`;
    
    console.log(`Fetching Type ${typeId} (${catName})...`);
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
          'Cookie': cookies || ''
        },
        redirect: 'follow'
      });
      const html = await res.text();
      console.log(`  HTML length: ${html.length}`);

      const regex = /data\.push\(\[\s*([\s\S]*?)\]\);/g;
      let match;
      let count = 0;

      while ((match = regex.exec(html)) !== null) {
        count++;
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

          summary = summary.replace(/^['"\s\+]+|['"\s\+]+$/g, '').replace(/^"|"$/g, '').trim();
          try {
            summary = summary.replace(/\\u([0-9a-fA-F]{4})/g, (m, c) => String.fromCharCode(parseInt(c, 16)));
          } catch (e) {}

          if (rawTitle.length > 2) {
            allArticles.push({
              newsId: urlMatch[2],
              title: rawTitle,
              date: rawDate,
              imageFilename: imgFilename,
              summary: summary,
              category: catName,
              typeId: typeId
            });
          }
        }
      }
      console.log(`  Extracted ${count} articles from Type ${typeId}`);
    } catch (e) {
      console.error(`  Error fetching Type ${typeId}:`, e.message);
    }
  }

  console.log(`\nTOTAL RAW ARTICLES EXTRACTED: ${allArticles.length}`);

  // Deduplicate by newsId (or title if newsId identical)
  const uniqueMap = new Map();
  allArticles.forEach(a => {
    if (!uniqueMap.has(a.newsId)) {
      uniqueMap.set(a.newsId, a);
    }
  });

  const uniqueArticles = Array.from(uniqueMap.values());
  console.log(`UNIQUE ARTICLES AFTER DEDUPLICATION: ${uniqueArticles.length}`);

  // Verify images on disk
  let withImage = 0;
  uniqueArticles.forEach(a => {
    if (a.imageFilename && fs.existsSync(path.join('public', 'assets', 'images', 'articles', a.imageFilename))) {
      withImage++;
    }
  });
  console.log(`Articles with verified images on disk: ${withImage} / ${uniqueArticles.length}`);

  fs.writeFileSync('scripts/master_cms_database.json', JSON.stringify(uniqueArticles, null, 2));
  console.log('Saved scripts/master_cms_database.json');
}

fetchAllTypes().catch(console.error);
