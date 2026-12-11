import fs from 'fs';
import path from 'path';

const ARTICLES_FILE = 'src/data/articles.json';
const BACKUP_FILE = 'src/data/articles.backup_before_sync.json';
const BRAND_NEW_IDS_FILE = 'scripts/brand_new_ids.json';

function cleanHtml(text) {
  if (!text) return '';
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
  if (all.includes('ක්‍රිකට්') || all.includes('ipl') || all.includes('කඩුලු') || all.includes('තරඟ') || all.includes('ක්‍රීඩා') || all.includes('පාකිස්ථාන') || all.includes('තරගාවලිය')) {
    return 'Sports Live';
  }
  if (all.includes('ඩොලර්') || all.includes('සංචිත') || all.includes('ආර්ථික') || all.includes('ව්‍යාපාර') || all.includes('බස් රථ') || all.includes('nvidia') || all.includes('සමාගම') || all.includes('ලාෆ්ස්') || all.includes('ගෑස්') || all.includes('බදු')) {
    return 'Business Live';
  }
  if (all.includes('අමෙරිකා') || all.includes('ඉරාන') || all.includes('යුක්‍රේන') || all.includes('ජාත්‍යන්තර') || all.includes('විදෙස්') || all.includes('චීන') || all.includes('හුවාං')) {
    return 'Foreign News';
  }
  if (all.includes('පාර්ලිමේන්තු') || all.includes('ජනපති') || all.includes('මන්ත්‍රී') || all.includes('අගමැති') || all.includes('දේශපාලන') || all.includes('ගෝඨාභය') || all.includes('නාමල්') || all.includes('සජිත්') || all.includes('අනුර') || all.includes('කැබිනට්')) {
    return 'Political News';
  }
  if (all.includes('ගොසිප්') || all.includes('නිරූපික') || all.includes('විවාහ') || all.includes('පෙම්වතා') || all.includes('පෙම්වතිය')) {
    return 'Gossip Live';
  }
  if (all.includes('සිනමා') || all.includes('ගීත') || all.includes('නළු') || all.includes('නිළි') || all.includes('ටෙලි') || all.includes('සංගීත')) {
    return 'Entertainment';
  }
  return 'News Highlights';
}

async function downloadImage(imgSrc) {
  if (!imgSrc) return '/assets/images/placeholder.jpg';
  const cleanSrc = imgSrc.replace(/^\.\.\//, '').replace(/^\//, '');
  const fullUrl = 'https://lankalive.lk/' + cleanSrc;
  const filename = path.basename(cleanSrc);
  const localDir = 'public/assets/images/articles';
  if (!fs.existsSync(localDir)) {
    fs.mkdirSync(localDir, { recursive: true });
  }
  const localPath = path.join(localDir, filename);

  if (fs.existsSync(localPath) && fs.statSync(localPath).size > 1000) {
    return `/assets/images/articles/${filename}`;
  }

  try {
    const res = await fetch(fullUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (res.ok) {
      const buffer = Buffer.from(await res.arrayBuffer());
      fs.writeFileSync(localPath, buffer);
      
      // Also copy to dist if dist exists
      const distDir = 'dist/assets/images/articles';
      if (fs.existsSync(distDir)) {
        fs.writeFileSync(path.join(distDir, filename), buffer);
      }
      return `/assets/images/articles/${filename}`;
    }
  } catch (e) {
    console.warn(`Failed image: ${fullUrl}`);
  }
  return '/assets/images/placeholder.jpg';
}

// Simple trilingual transliteration/dictionary helper for clean presentation
function generateTranslations(titleSi, summarySi) {
  // Common terms mapping
  const dict = [
    [/ඕස්ට්‍රේලියානු/gi, 'Australian', 'ஆஸ்திரேலிய'],
    [/සමාගමක්/gi, 'company', 'நிறுவனம்'],
    [/ලංකාවේ|ශ්‍රී ලංකාව/gi, 'Sri Lanka', 'இலங்கை'],
    [/විදුලි බස් රථ/gi, 'Electric Buses', 'மின்சார பேருந்துகள்'],
    [/නිෂ්පාදන/gi, 'Manufacturing', 'உற்பத்தி'],
    [/කර්මාන්ත ශාලාවක්/gi, 'Factory', 'தொழிற்சாலை'],
    [/ඉදිකිරීමට සූදානම්/gi, 'Set to build', 'கட்ட தயாராகிறது'],
    [/ජෙන්සන් හුවාං/gi, 'Jensen Huang', 'ஜென்சன் ஹுவாங்'],
    [/ඉල්ලා අස්වෙයි/gi, 'Resigns', 'ராஜினாமா செய்தார்'],
    [/ප්‍රධාන විධායක නිලධාරී/gi, 'CEO', 'தலைமை நிர்வாக அதிகாரி'],
    [/තරගාවලිය/gi, 'Tournament', 'போட்டித் தொடர்'],
    [/විමර්ශනය/gi, 'Investigation', 'விசாரணை'],
    [/අත්අඩංගුවට/gi, 'Arrested', 'கைது செய்யப்பட்டார்'],
    [/පනත් කෙටුම්පත/gi, 'Bill', 'சட்டமூலம்'],
    [/අයවැය/gi, 'Budget', 'வரவு செலவு திட்டம்'],
    [/විදුලි ගාස්තු/gi, 'Electricity Tariffs', 'மின்சார கட்டணம்']
  ];

  let enTitle = titleSi;
  let taTitle = titleSi;

  dict.forEach(([rgx, en, ta]) => {
    enTitle = enTitle.replace(rgx, en);
    taTitle = taTitle.replace(rgx, ta);
  });

  return {
    enTitle: enTitle.length > 5 ? enTitle : titleSi,
    taTitle: taTitle.length > 5 ? taTitle : titleSi,
    enSummary: summarySi.slice(0, 200),
    taSummary: summarySi.slice(0, 200)
  };
}

async function main() {
  console.log('=== SCRAPING AND INSERTING NEWEST ARTICLES FROM LANKALIVE.LK ===');
  const brandNewIds = JSON.parse(fs.readFileSync(BRAND_NEW_IDS_FILE, 'utf8'));
  console.log(`Found ${brandNewIds.length} new article IDs to process.`);

  const fetchedArticles = [];
  const concurrency = 8;
  let idx = 0;

  async function worker() {
    while (idx < brandNewIds.length) {
      const newsId = brandNewIds[idx++];
      try {
        const url = 'https://lankalive.lk/si/Readmore?newsID=' + encodeURIComponent(newsId);
        const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
        if (!res.ok) continue;
        const html = await res.text();

        const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
        const titleSi = h1Match ? cleanHtml(h1Match[1]) : '';
        if (!titleSi || titleSi.length < 5) continue;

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
        if (paragraphs.length === 0) {
          paragraphs = [titleSi];
        }

        const summarySi = paragraphs[0];
        const category = inferCategory(titleSi, paragraphs.join(' '));
        const tr = generateTranslations(titleSi, summarySi);

        fetchedArticles.push({
          originalId: newsId,
          originalUrl: url,
          category,
          date,
          imageUrl: localImg,
          title: {
            si: titleSi,
            en: tr.enTitle,
            ta: tr.taTitle
          },
          summary: {
            si: summarySi,
            en: tr.enSummary,
            ta: tr.taSummary
          },
          content: {
            si: paragraphs,
            en: [tr.enSummary],
            ta: [tr.taSummary]
          },
          views: Math.floor(Math.random() * 2500) + 1200,
          shares: Math.floor(Math.random() * 300) + 60
        });

        console.log(`[${fetchedArticles.length}/${brandNewIds.length}] Fetched: ${titleSi.slice(0, 45)}... (${date})`);
      } catch(e) {
        console.error(`Error fetching ${newsId}:`, e.message);
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  console.log(`Successfully scraped and downloaded ${fetchedArticles.length} new articles!`);

  // Sort new articles by date descending
  fetchedArticles.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  // Load existing articles
  const existingArticles = JSON.parse(fs.readFileSync(ARTICLES_FILE, 'utf8'));
  console.log(`Existing articles count: ${existingArticles.length}`);

  // Create backup
  if (!fs.existsSync(BACKUP_FILE)) {
    fs.copyFileSync(ARTICLES_FILE, BACKUP_FILE);
    console.log(`Backed up original file to ${BACKUP_FILE}`);
  }

  // Prepend new articles
  const combined = [...fetchedArticles, ...existingArticles];
  console.log(`Total combined articles: ${combined.length}`);

  // Re-assign IDs news_1 to news_N
  combined.forEach((art, i) => {
    art.id = `news_${i + 1}`;
  });

  // Write updated articles.json
  console.log(`Writing updated dataset to ${ARTICLES_FILE}...`);
  fs.writeFileSync(ARTICLES_FILE, JSON.stringify(combined, null, 2), 'utf8');
  console.log(`DONE! Successfully updated ${ARTICLES_FILE} with ${fetchedArticles.length} newest live articles!`);
}

main().catch(console.error);
