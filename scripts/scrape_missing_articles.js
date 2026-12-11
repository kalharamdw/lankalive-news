import fs from 'fs';

async function fetchArticleDetails(url) {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
    });
    if (!res.ok) return null;
    const html = await res.text();

    // 1. Title
    const titleMatch = html.match(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/i);
    let title = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, '').trim() : '';

    // 2. Image
    const imgMatch = html.match(/<img[^>]+src=["']([^"']*(?:uploads|news|images|upload)[^"']*)["'][^>]*>/i);
    let image = '';
    if (imgMatch) {
      let rawImg = imgMatch[1];
      if (rawImg.startsWith('../')) rawImg = rawImg.replace(/^\.\.\//, '');
      if (rawImg.startsWith('/')) rawImg = rawImg.substring(1);
      image = rawImg.startsWith('http') ? rawImg : `https://lankalive.lk/${rawImg}`;
    }

    // 3. Paragraphs (Story Content)
    const pMatches = [...html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)]
      .map(m => m[1].replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim())
      .filter(p => p.length > 25 && !p.includes('hello@lankalive.lk') && !p.includes('මෙම වෙබ් අඩවියේ පළකරනු ලබන'));

    const fullContent = pMatches.join('\n\n');

    // 4. Exact Category
    let category = 'News Highlights';
    if (title.includes('IPL') || title.includes('ICC') || title.includes('තරග') || title.includes('ක්‍රිකට්') || title.includes('සත්කාරකත්වය')) {
      category = 'Sports Live';
    } else if (title.includes('ශ්‍රේෂ්ඨාධිකරණය') || title.includes('අත්අඩංගුවට') || title.includes('සිර දඬුවම') || title.includes('අල්ලස්') || title.includes('කතානායක') || title.includes('බන්ධනාගාර') || title.includes('රාජපක්ෂ') || title.includes('ආනන්ද පාලිත') || title.includes('ශෂී')) {
      category = 'Political News';
    } else if (title.includes('සංචාරක') || title.includes('සංචිත') || title.includes('ක්‍රිප්ටෝ') || title.includes('මිලත් බහී') || title.includes('ලාෆ්ස්') || title.includes('Four Seasons') || title.includes('ඩොලර්')) {
      category = 'Business Live';
    } else if (title.includes('GTA VI') || title.includes('වීඩියෝ ක්‍රීඩාව') || title.includes('චිත්‍රපට') || title.includes('සිනමා') || title.includes('නිරූපණ')) {
      category = 'Entertainment';
    } else if (title.includes('BBC') || title.includes('Zoom') || title.includes('අක්වාන්') || title.includes('සුළි කුණාටුව') || title.includes('සයිබර්')) {
      category = 'Foreign News';
    } else if (title.includes('පියුමි') || title.includes('TikTok') || title.includes('සමාව ඉල්ලයි')) {
      category = 'Gossip Live';
    }

    return { title, image, content: fullContent, category };
  } catch (err) {
    console.error(`Error fetching ${url}:`, err.message);
    return null;
  }
}

async function run() {
  const localArticles = JSON.parse(fs.readFileSync('src/data/articles.json', 'utf8'));
  const html = fs.readFileSync('scripts/live_home_latest.html', 'utf8');
  const readmoreLinks = [...html.matchAll(/href=["']([^"']*Readmore\?newsID=([^"']+))["']/gi)];

  const uniqueNews = new Map();
  for (const m of readmoreLinks) {
    const fullUrl = m[1];
    const newsID = m[2];
    const linkPos = m.index;
    const surrounding = html.substring(Math.max(0, linkPos - 300), Math.min(html.length, linkPos + 600));
    const textMatch = surrounding.match(/<a[^>]+href=["'][^"']*Readmore[^"']*["'][^>]*>([\s\S]*?)<\/a>/i);
    let title = textMatch ? textMatch[1].replace(/<[^>]+>/g, '').trim() : '';
    title = title.replace(/^-\s*/, '').replace(/&nbsp;/g, ' ').trim();

    if (title && title.length > 5 && !uniqueNews.has(newsID)) {
      uniqueNews.set(newsID, { newsID, title, fullUrl });
    }
  }

  const missing = [];
  for (const [id, item] of uniqueNews) {
    const normTitle = item.title.trim().toLowerCase();
    const match = localArticles.find(a => {
      const t = a.title.si.trim().toLowerCase();
      return t === normTitle || (a.sourceUrl && a.sourceUrl.includes(item.newsID));
    });
    if (!match) {
      missing.push(item);
    }
  }

  console.log(`Scraping ${missing.length} missing articles from lankalive.lk...`);
  const scraped = [];

  for (let i = 0; i < missing.length; i++) {
    const item = missing[i];
    console.log(`[${i+1}/${missing.length}] Scraping: ${item.title}`);
    const details = await fetchArticleDetails(item.fullUrl);
    if (details && details.title) {
      scraped.push({
        newsID: item.newsID,
        sourceUrl: item.fullUrl,
        titleSi: details.title,
        image: details.image || 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=1200&q=80',
        contentSi: details.content || details.title,
        category: details.category
      });
    }
    // Small delay to be polite
    await new Promise(r => setTimeout(r, 400));
  }

  fs.writeFileSync('scripts/new_scraped_articles.json', JSON.stringify(scraped, null, 2));
  console.log(`\nSuccessfully scraped and saved ${scraped.length} articles to scripts/new_scraped_articles.json!`);
}

run();
