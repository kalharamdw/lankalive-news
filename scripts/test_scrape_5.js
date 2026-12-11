import fs from 'fs';
import path from 'path';

function cleanHtml(text) {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/<[^>]+>/g, '')
    .trim();
}

function inferCategory(title, text) {
  const all = (title + ' ' + text).toLowerCase();
  if (all.includes('ක්‍රිකට්') || all.includes('ipl') || all.includes('කඩුලු') || all.includes('තරඟ') || all.includes('ක්‍රීඩා') || all.includes('පාකිස්ථාන')) {
    return 'Sports Live';
  }
  if (all.includes('ඩොලර්') || all.includes('සංචිත') || all.includes('ආර්ථික') || all.includes('ව්‍යාපාර') || all.includes('බස් රථ') || all.includes('nvidia') || all.includes('සමාගම') || all.includes('ලාෆ්ස්') || all.includes('ගෑස්')) {
    return 'Business Live';
  }
  if (all.includes('අමෙරිකා') || all.includes('ඉරාන') || all.includes('යුක්‍රේන') || all.includes('ජාත්‍යන්තර') || all.includes('විදෙස්') || all.includes('චීන')) {
    return 'Foreign News';
  }
  if (all.includes('පාර්ලිමේන්තු') || all.includes('ජනපති') || all.includes('මන්ත්‍රී') || all.includes('අගමැති') || all.includes('දේශපාලන') || all.includes('ගෝඨාභය') || all.includes('නාමල්') || all.includes('සජිත්') || all.includes('අනුර')) {
    return 'Political News';
  }
  if (all.includes('ගොසිප්') || all.includes('නිරූපික') || all.includes('විවාහ')) {
    return 'Gossip Live';
  }
  if (all.includes('සිනමා') || all.includes('ගීත') || all.includes('නළු') || all.includes('නිළි')) {
    return 'Entertainment';
  }
  return 'News Highlights';
}

async function downloadImage(imgSrc) {
  if (!imgSrc) return '/assets/images/placeholder.jpg';
  const cleanSrc = imgSrc.replace(/^\.\.\//, '').replace(/^\//, '');
  const fullUrl = 'https://lankalive.lk/' + cleanSrc;
  const filename = path.basename(cleanSrc);
  const localPath = path.join('public/assets/images/articles', filename);

  if (fs.existsSync(localPath) && fs.statSync(localPath).size > 1000) {
    return `/assets/images/articles/${filename}`;
  }

  try {
    const res = await fetch(fullUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (res.ok) {
      const buffer = Buffer.from(await res.arrayBuffer());
      fs.writeFileSync(localPath, buffer);
      return `/assets/images/articles/${filename}`;
    }
  } catch(e) {
    console.warn('Image download failed:', fullUrl, e.message);
  }
  return '/assets/images/placeholder.jpg';
}

async function testScrape5() {
  const newIds = JSON.parse(fs.readFileSync('scripts/brand_new_ids.json', 'utf8')).slice(0, 5);
  console.log('Testing scrape on 5 new IDs...');

  for (const newsId of newIds) {
    const url = 'https://lankalive.lk/si/Readmore?newsID=' + encodeURIComponent(newsId);
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    const html = await res.text();

    const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    const title = h1Match ? cleanHtml(h1Match[1]) : '';

    const dateMatch = html.match(/<p class=["']text-black float-end["']>([\s\S]*?)<\/p>/i) ||
                      html.match(/(\d{4}-\d{2}-\d{2}[^<]*)/i);
    const date = dateMatch ? cleanHtml(dateMatch[1]) : '2026-11-16';

    const imgMatch = html.match(/<img[^>]+src=["']([^"']*(?:upload|articles|news)[^"']*)["']/i);
    const rawImg = imgMatch ? imgMatch[1] : null;
    const localImg = await downloadImage(rawImg);

    const pMatch = html.match(/<p class=["']align-justify news_read_more["']>([\s\S]*?)<\/p>/i);
    let paragraphs = [];
    if (pMatch) {
      paragraphs = pMatch[1]
        .split(/<br\s*\/?>\s*<br\s*\/?>/i)
        .map(p => cleanHtml(p.replace(/<br\s*\/?>/gi, ' ')))
        .filter(p => p.length > 5);
    }

    const category = inferCategory(title, paragraphs.join(' '));

    console.log({
      id: newsId.slice(0, 15) + '...',
      title: title.slice(0, 50),
      date,
      category,
      localImg,
      paragraphsCount: paragraphs.length
    });
  }
}

testScrape5();
