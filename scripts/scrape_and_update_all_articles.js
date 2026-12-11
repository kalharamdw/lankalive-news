import fs from 'fs';
import path from 'path';

const CACHE_FILE = 'scripts/scraped_content_cache.json';
const ARTICLES_FILE = 'src/data/articles.json';
const BACKUP_FILE = 'src/data/articles.backup.json';
const MASTER_FILE = 'scripts/master_cms_database.json';

const enBoilerplate1 = "Lanka Live remains dedicated to objective, independent, and ethical journalism. Our editorial and investigative correspondents continue to monitor developments around the clock.";
const enBoilerplate2 = "In accordance with standard journalistic conventions, any mentioned parties retain full Right of Reply through our Colombo editorial bureau.";

const taBoilerplate1 = "லங்கா லைவ் ஊடக வலையமைப்பு எப்போதும் நடுநிலையான மற்றும் உண்மையான செய்திகளை வழங்குவதில் உறுதியாக உள்ளது. இந்த விவகாரம் தொடர்பான மேலதிக தகவல்கள் எமது செய்திப் பிரிவினால் தொடர்ந்து கண்காணிக்கப்படும்.";
const taBoilerplate2 = "ஊடக நெறிமுறைகளுக்கு அமைவாக பதிலளிக்கும் உரிமையை நாம் முழுமையாக மதிக்கிறோம். மேலதிக விபரங்களுக்கு எமது ஆசிரியர் குழுவை தொடர்பு கொள்ளவும்.";

const siBoilerplate1 = "ලංකා ලයිව් මාධ්‍ය ජාලය නිරන්තරයෙන්ම විශ්වාසනීය සහ සත්‍යාපිත තොරතුරු පාඨකයා වෙත සමීප කිරීමට බැඳී සිටී. අදාළ සිදුවීම සම්බන්ධයෙන් වැඩිදුර වාර්තා අපගේ පුවත් අංශය වෙතින් අඛණ්ඩව යාවත්කාලීන කෙරේ.";
const siBoilerplate2 = "මෙම පුවත සම්බන්ධයෙන් පිළිතුරු ලබාදීමේ අයිතිය සුරක්ෂිත කර ඇති අතර, විමසීම් සඳහා අපගේ කර්තෘ මණ්ඩලය අමතන්න.";

function cleanLanguageContent(contentStr, lang) {
  if (!contentStr) return '';
  let str = Array.isArray(contentStr) ? contentStr.join('\n\n') : contentStr;
  if (lang === 'en') {
    str = str.replace(enBoilerplate1, '').replace(enBoilerplate2, '');
  } else if (lang === 'ta') {
    str = str.replace(taBoilerplate1, '').replace(taBoilerplate2, '');
  } else if (lang === 'si') {
    str = str.replace(siBoilerplate1, '').replace(siBoilerplate2, '');
  }
  return str.trim();
}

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

function extractParagraphs(html) {
  const pMatch = html.match(/<p class=["']align-justify news_read_more["']>([\s\S]*?)<\/p>/i);
  if (!pMatch) return null;
  const rawHtml = pMatch[1];
  const parts = rawHtml.split(/<br\s*\/?>\s*<br\s*\/?>/i);
  const paragraphs = parts
    .map(p => cleanHtml(p.replace(/<br\s*\/?>/gi, ' ')))
    .filter(p => p.length > 5);
  return paragraphs.length > 0 ? paragraphs : null;
}

async function fetchWithRetry(url, maxRetries = 2) {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        },
        signal: controller.signal
      });
      clearTimeout(timer);
      if (res.ok) {
        return await res.text();
      }
    } catch (e) {
      if (attempt === maxRetries) return null;
      await new Promise(r => setTimeout(r, 400 * (attempt + 1)));
    }
  }
  return null;
}

async function main() {
  console.log('=== STARTING COMPLETE ARTICLES SCRAPER & UPDATER ===');
  const articles = JSON.parse(fs.readFileSync(ARTICLES_FILE, 'utf8'));
  const master = JSON.parse(fs.readFileSync(MASTER_FILE, 'utf8'));

  // Build master lookup maps
  const masterByImg = new Map();
  const masterByTitle = new Map();
  for (const m of master) {
    if (m.imageFilename) masterByImg.set(m.imageFilename.trim(), m);
    if (m.title) masterByTitle.set(m.title.trim(), m);
  }

  // Load existing cache
  let cache = {};
  if (fs.existsSync(CACHE_FILE)) {
    try {
      cache = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8'));
      console.log(`Loaded ${Object.keys(cache).length} cached items from ${CACHE_FILE}`);
    } catch (e) {
      console.warn('Could not parse cache file, starting fresh.');
      cache = {};
    }
  }

  // Identify articles to fetch
  const queue = [];
  for (let i = 0; i < articles.length; i++) {
    const art = articles[i];
    const img = art.imageUrl ? art.imageUrl.split('/').pop().trim() : '';
    const title = art.title && art.title.si ? art.title.si.trim() : '';
    const m = masterByImg.get(img) || masterByTitle.get(title);
    const newsId = (m && m.newsId) || art.originalId;

    if (!newsId) {
      console.warn(`No newsId for ${art.id}`);
      continue;
    }

    // Check if we need fetching (if not already genuinely multi-paragraph without boilerplate)
    const siContent = (art.content && art.content.si) ? (Array.isArray(art.content.si) ? art.content.si.join(' ') : art.content.si) : '';
    const hasBoilerplate = siContent.includes(siBoilerplate1) || siContent.includes('විශ්වාසනීය සහ සත්‍යාපිත තොරතුරු');

    queue.push({
      index: i,
      id: art.id,
      newsId,
      hasBoilerplate,
      existingCount: Array.isArray(art.content?.si) ? art.content.si.length : 1
    });
  }

  console.log(`Total articles in dataset: ${articles.length}`);
  console.log(`Queue size: ${queue.length}`);

  // Fetch missing cache items
  const itemsToFetch = queue.filter(q => !cache[q.newsId]);
  console.log(`Already cached: ${queue.length - itemsToFetch.length}, Items to fetch: ${itemsToFetch.length}`);

  const concurrency = 15;
  let idx = 0;
  let successCount = queue.length - itemsToFetch.length;
  let failCount = 0;
  let fetchedCount = 0;
  const startTime = Date.now();
  let lastSaveTime = Date.now();

  function saveCache() {
    fs.writeFileSync(CACHE_FILE, JSON.stringify(cache), 'utf8');
  }

  async function worker() {
    while (idx < itemsToFetch.length) {
      const current = itemsToFetch[idx++];
      const newsId = current.newsId;

      try {
        const url = 'https://lankalive.lk/si/Readmore?newsID=' + newsId;
        const html = await fetchWithRetry(url);
        if (html) {
          const paragraphs = extractParagraphs(html);
          if (paragraphs && paragraphs.length > 0) {
            cache[newsId] = paragraphs;
            successCount++;
          } else {
            failCount++;
          }
        } else {
          failCount++;
        }
      } catch (err) {
        failCount++;
      }

      fetchedCount++;

      // Progress logging every 100 items
      if (fetchedCount % 100 === 0 || fetchedCount === itemsToFetch.length) {
        const elapsedSec = (Date.now() - startTime) / 1000;
        const speed = (fetchedCount / elapsedSec).toFixed(1);
        const remaining = itemsToFetch.length - fetchedCount;
        const etaMins = (remaining / (speed || 1) / 60).toFixed(1);
        const percent = ((fetchedCount / itemsToFetch.length) * 100).toFixed(1);
        console.log(`[${fetchedCount} / ${itemsToFetch.length}] (${percent}%) | Success: ${successCount} | Fail: ${failCount} | Speed: ${speed} art/s | ETA: ${etaMins}m`);
      }

      // Checkpoint save every 200 items or 30 seconds
      if (fetchedCount % 200 === 0 || Date.now() - lastSaveTime > 30000) {
        saveCache();
        lastSaveTime = Date.now();
      }
    }
  }

  if (itemsToFetch.length > 0) {
    console.log(`Spawning ${concurrency} parallel workers...`);
    await Promise.all(Array.from({ length: concurrency }, () => worker()));
    saveCache();
    console.log(`All fetches completed! Success: ${successCount}, Fail: ${failCount}`);
  }

  // Now apply to articles.json
  console.log('Applying authentic paragraphs and cleaning boilerplate across articles.json...');
  let updatedArticlesCount = 0;
  let cleanedEnCount = 0;
  let cleanedTaCount = 0;

  for (let i = 0; i < articles.length; i++) {
    const art = articles[i];
    const img = art.imageUrl ? art.imageUrl.split('/').pop().trim() : '';
    const title = art.title && art.title.si ? art.title.si.trim() : '';
    const m = masterByImg.get(img) || masterByTitle.get(title);
    const newsId = (m && m.newsId) || art.originalId;

    if (newsId) {
      art.originalId = newsId;
      art.originalUrl = 'https://lankalive.lk/si/Readmore?newsID=' + newsId;
    }

    // Set genuine Sinhala paragraphs if in cache
    if (newsId && cache[newsId] && Array.isArray(cache[newsId]) && cache[newsId].length > 0) {
      art.content = art.content || {};
      art.content.si = cache[newsId];
      updatedArticlesCount++;
    } else if (art.content && art.content.si) {
      // If not in cache, strip boilerplate from existing content
      const cleaned = cleanLanguageContent(art.content.si, 'si');
      art.content.si = cleaned.split(/\n\s*\n/).filter(Boolean);
    }

    // Clean English content
    if (art.content && art.content.en) {
      const cleanedEn = cleanLanguageContent(art.content.en, 'en');
      art.content.en = cleanedEn ? cleanedEn.split(/\n\s*\n/).filter(Boolean) : [art.summary?.en || ''];
      cleanedEnCount++;
    }

    // Clean Tamil content
    if (art.content && art.content.ta) {
      const cleanedTa = cleanLanguageContent(art.content.ta, 'ta');
      art.content.ta = cleanedTa ? cleanedTa.split(/\n\s*\n/).filter(Boolean) : [art.summary?.ta || ''];
      cleanedTaCount++;
    }
  }

  // Backup original file
  if (!fs.existsSync(BACKUP_FILE)) {
    fs.copyFileSync(ARTICLES_FILE, BACKUP_FILE);
    console.log(`Created backup at ${BACKUP_FILE}`);
  }

  // Write updated articles.json
  console.log(`Writing updated ${articles.length} articles to ${ARTICLES_FILE}...`);
  fs.writeFileSync(ARTICLES_FILE, JSON.stringify(articles, null, 2), 'utf8');
  console.log(`DONE! Successfully updated ${updatedArticlesCount} articles with full genuine stories!`);
}

main().catch(err => {
  console.error('Fatal error in scraper:', err);
});
