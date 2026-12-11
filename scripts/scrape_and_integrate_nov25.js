import fs from 'fs';

const candidateList = JSON.parse(fs.readFileSync('scripts/new_candidates_nov25.json', 'utf8'));

// Deduplicate candidateList by normalized title prefix (first 25 chars)
const uniqueCandidates = [];
const seenPrefixes = new Set();

for (const c of candidateList) {
  const norm = c.title.trim().toLowerCase().replace(/[\.\s…]+$/g, '').substring(0, 25);
  if (!seenPrefixes.has(norm)) {
    seenPrefixes.add(norm);
    uniqueCandidates.push(c);
  }
}

console.log(`Deduplicated candidates count: ${uniqueCandidates.length}`);

async function fetchArticleDetail(newsID) {
  try {
    const url = `https://lankalive.lk/si/Readmore?newsID=${encodeURIComponent(newsID)}`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });
    if (!res.ok) return null;
    const html = await res.text();

    // Title
    const titleMatch = html.match(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/i);
    let title = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, '').trim() : '';

    // Image
    const imgMatch = html.match(/<img[^>]+src=["']([^"']*(?:uploads|news|images|upload)[^"']*)["'][^>]*>/i);
    let image = '';
    if (imgMatch) {
      let rawImg = imgMatch[1].replace(/^\.\.\//, '').replace(/^\//, '');
      image = rawImg.startsWith('http') ? rawImg : `https://lankalive.lk/${rawImg}`;
    }

    // Paragraphs
    const paragraphs = [...html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)]
      .map(m => m[1].replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim())
      .filter(p => p.length > 25 && !p.includes('hello@lankalive.lk') && !p.includes('මෙම වෙබ් අඩවියේ පළකරනු ලබන') && !p.includes('විමසීම් සඳහා අපගේ කර්තෘ'));

    // Date
    const dateMatch = html.match(/(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}\s*Hours?)/i) ||
                      html.match(/(\d{4}\s+[^\s<]+\s+\d{1,2})/i);
    let dateStr = dateMatch ? dateMatch[1] : '2026-11-25 15:30 Hours';

    return {
      title,
      image,
      paragraphs,
      dateStr
    };
  } catch (err) {
    console.error(`Error fetching detail for newsID ${newsID}:`, err.message);
    return null;
  }
}

function determineCategory(title, paragraphs = []) {
  const fullText = (title + ' ' + paragraphs.join(' ')).toLowerCase();

  // Sports Live
  if (
    fullText.includes('ක්‍රිකට්') || fullText.includes('තරගාවලි') || fullText.includes('මහේල') ||
    fullText.includes('ipl') || fullText.includes('icc') || fullText.includes('වෝනර්') ||
    fullText.includes('කවාජා') || fullText.includes('ක්‍රීඩක') || fullText.includes('බංග්ලාදේශයෙන්') ||
    fullText.includes('ටෙස්ට් තරග')
  ) {
    return 'Sports Live';
  }

  // Entertainment
  if (
    fullText.includes('gta') || fullText.includes('වීඩියෝ ක්‍රීඩා') || fullText.includes('චිත්‍රපට') ||
    fullText.includes('සිනමා') || fullText.includes('ටයිගර් ෂ්රෝෆ්') || fullText.includes('නළු') ||
    fullText.includes('නිළි')
  ) {
    return 'Entertainment';
  }

  // Gossip Live
  if (
    fullText.includes('යූබට් ඒන්ජල්') || fullText.includes('ලිංගික අතවර') || fullText.includes('ගොසිප්') ||
    fullText.includes('තනිකඩයන්ට මංගල') || fullText.includes('පියුමි') || fullText.includes('ටික්ටොක්') ||
    fullText.includes('tiktok')
  ) {
    return 'Gossip Live';
  }

  // Foreign News
  if (
    fullText.includes('බහරේන') || fullText.includes('ඉරාන') || fullText.includes('හූති') ||
    fullText.includes('fbi') || fullText.includes('රියාද්') || fullText.includes('මිසයිල') ||
    fullText.includes('සුනාමි') || fullText.includes('භූ කම්පන') || fullText.includes('තායිලන්තයේ නිල සංචාර') ||
    fullText.includes('un ') || fullText.includes('එක්සත් ජාතීන්')
  ) {
    return 'Foreign News';
  }

  // Business Live
  if (
    fullText.includes('මූල්‍ය වංචා') || fullText.includes('විදේශ සංචිත') || fullText.includes('ඩොලර් බිලියන') ||
    fullText.includes('භාණ්ඩාගාර') || fullText.includes('ක්‍රිප්ටෝ') || fullText.includes('සංචාරක') ||
    fullText.includes('ලාෆ්ස්') || fullText.includes('acposl') || fullText.includes('පාරිභෝගික අධිකාරි')
  ) {
    return 'Business Live';
  }

  // Political News
  if (
    fullText.includes('ගෝඨා') || fullText.includes('ජොන්ස්ටන්') || fullText.includes('රනිල්') ||
    fullText.includes('අනුර') || fullText.includes('යෝෂිත') || fullText.includes('අලි සබ්‍රි') ||
    fullText.includes('අයවැය') || fullText.includes('ශ්‍රේෂ්ඨාධිකරණ') || fullText.includes('අභියාචනා') ||
    fullText.includes('පාර්ලිමේන්තු') || fullText.includes('වැඩවර්ජන') || fullText.includes('රාජ්‍ය සේවයේ ජාතික විරෝධතා') ||
    fullText.includes('රාජපක්ෂ') || fullText.includes('ටිල්වින්') || fullText.includes('කංචන')
  ) {
    return 'Political News';
  }

  return 'News Highlights';
}

async function scrapeAll() {
  const results = [];

  for (let i = 0; i < uniqueCandidates.length; i++) {
    const item = uniqueCandidates[i];
    console.log(`[${i + 1}/${uniqueCandidates.length}] Scraping newsID: ${item.newsID} (${item.title.substring(0, 35)}...)`);
    const detail = await fetchArticleDetail(item.newsID);

    if (detail && detail.title) {
      const finalTitle = detail.title;
      const paragraphs = detail.paragraphs.length > 0 ? detail.paragraphs : [finalTitle];
      const category = determineCategory(finalTitle, paragraphs);
      const imageUrl = detail.image || item.image || 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=1200&q=80';

      results.push({
        newsID: item.newsID,
        originalUrl: `https://lankalive.lk/si/Readmore?newsID=${encodeURIComponent(item.newsID)}`,
        title: finalTitle,
        category: category,
        imageUrl: imageUrl,
        paragraphs: paragraphs,
        summary: paragraphs[0] || finalTitle,
        date: detail.dateStr || '2026-11-25 15:30 Hours'
      });
    }

    // Small delay to be polite to the server
    await new Promise(r => setTimeout(r, 150));
  }

  console.log(`\nSuccessfully scraped ${results.length} articles!`);
  results.forEach((r, i) => {
    console.log(`[${i + 1}] [${r.category}] [${r.date}] ${r.title}`);
  });

  fs.writeFileSync('scripts/scraped_nov25_articles.json', JSON.stringify(results, null, 2));
}

scrapeAll();
