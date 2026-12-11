import fs from 'fs';
import path from 'path';

async function extractAllCategories() {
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

  const results = {};

  for (const cat of categories) {
    console.log(`Fetching category: ${cat.name}...`);
    try {
      const res = await fetch(cat.url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
          'Cookie': cookies || ''
        },
        redirect: 'follow'
      });
      const html = await res.text();
      console.log(`  HTML length: ${html.length}`);

      // Extract articles: Look for blocks with Readmore?newsID=
      // In CodeIgniter / Bootstrap search page:
      // Pattern:
      // <a href="...Readmore?newsID=([^"]+)".*?<h5[^>]*>(.*?)<\/h5>.*?<p class="text-muted">(.*?)<\/p>.*?<img src="([^"]+upload\/([^"]+))".*?<div class="col-md-9">\s*<div>(.*?)<\/div>
      
      const articles = [];
      const blocks = html.split('<div class="col-md-12 mb-3">');
      
      for (let i = 1; i < blocks.length; i++) {
        const block = blocks[i];
        const idMatch = block.match(/Readmore\?newsID=([^"'\s&]+)/);
        const titleMatch = block.match(/<h5[^>]*>([\s\S]*?)<\/h5>/i);
        const dateMatch = block.match(/<p class="text-muted">([\s\S]*?)<\/p>/i);
        const imgMatch = block.match(/src=["']([^"']*upload\/([^"'\s]+))["']/i);
        const summaryMatch = block.match(/<div class="col-md-9">[\s\S]*?<div>([\s\S]*?)<\/div>/i);

        if (titleMatch && idMatch) {
          const rawTitle = titleMatch[1].replace(/<[^>]+>/g, '').trim();
          const rawDate = dateMatch ? dateMatch[1].replace(/<[^>]+>/g, '').trim() : '';
          const imgFilename = imgMatch ? path.basename(imgMatch[2]) : null;
          const summary = summaryMatch ? summaryMatch[1].replace(/<[^>]+>/g, '').replace(/\\u([0-9a-fA-F]{4})/g, (m, c) => String.fromCharCode(parseInt(c, 16))).trim() : '';

          articles.push({
            newsId: idMatch[1],
            title: rawTitle,
            date: rawDate,
            imageFilename: imgFilename,
            summary: summary,
            category: cat.name
          });
        }
      }

      console.log(`  Parsed articles: ${articles.length}`);
      results[cat.name] = articles;
    } catch (e) {
      console.error(`  Error in ${cat.name}:`, e.message);
    }
  }

  fs.writeFileSync('scripts/category_articles_extracted.json', JSON.stringify(results, null, 2));
  console.log("Saved scripts/category_articles_extracted.json");
}

extractAllCategories().catch(console.error);
