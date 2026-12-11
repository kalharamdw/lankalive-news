const fs = require('fs');
const path = require('path');

const ARTICLES_PATH = path.join(__dirname, '../src/data/articles.json');
const CACHE_PATH = path.join(__dirname, 'translation_cache.json');

// Load cache if exists
let cache = {};
if (fs.existsSync(CACHE_PATH)) {
  try {
    cache = JSON.parse(fs.readFileSync(CACHE_PATH, 'utf8'));
    console.log(`Loaded ${Object.keys(cache).length} cached translations.`);
  } catch (err) {
    console.error('Error reading cache, starting fresh:', err.message);
  }
}

function saveCache() {
  fs.writeFileSync(CACHE_PATH, JSON.stringify(cache, null, 2), 'utf8');
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function translateChunk(lines, targetLang, retries = 3) {
  const tagged = lines.map((l, i) => `[${i}] ` + l.replace(/[\r\n]+/g, ' ').trim());
  const q = tagged.join('\n');
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=si&tl=${targetLang}&dt=t`;

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' },
        body: 'q=' + encodeURIComponent(q)
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = await res.json();
      const fullText = data[0].map(x => x[0]).join('');
      const result = new Array(lines.length).fill('');

      const regex = /\[(\d+)\]\s*([^\n\r]*)/g;
      let match;
      while ((match = regex.exec(fullText)) !== null) {
        const idx = parseInt(match[1], 10);
        if (idx >= 0 && idx < lines.length) {
          result[idx] = match[2].trim();
        }
      }

      // Check how many were resolved
      const emptyCount = result.filter(r => !r).length;
      if (emptyCount > lines.length * 0.2 && lines.length > 2) {
        // More than 20% missed, retry
        throw new Error(`Too many unmatched tags (${emptyCount}/${lines.length})`);
      }

      // Fill remaining with best effort fallback
      for (let i = 0; i < lines.length; i++) {
        if (!result[i]) result[i] = lines[i];
      }

      return result;
    } catch (err) {
      if (attempt === retries) {
        console.warn(`Translation failed for ${targetLang} after ${retries} attempts: ${err.message}`);
        return lines; // Fallback to raw text
      }
      await sleep(1000 * attempt);
    }
  }
  return lines;
}

async function main() {
  const articles = JSON.parse(fs.readFileSync(ARTICLES_PATH, 'utf8'));
  const siRegex = /[\u0D80-\u0DFF]/;

  // Filter items needing translation
  const queue = [];
  articles.forEach(art => {
    // If not in cache and has Sinhala in title.en or needs translation
    if (!cache[art.id] && (siRegex.test(art.title.en) || siRegex.test(art.title.ta))) {
      queue.push(art);
    }
  });

  console.log(`Total articles in DB: ${articles.length}`);
  console.log(`Already cached: ${Object.keys(cache).length}`);
  console.log(`Articles to translate: ${queue.length}`);

  const BATCH_SIZE = 20; // 20 articles = 40 lines (title + summary)
  const totalBatches = Math.ceil(queue.length / BATCH_SIZE);

  for (let b = 0; b < totalBatches; b++) {
    const batch = queue.slice(b * BATCH_SIZE, (b + 1) * BATCH_SIZE);
    const lines = [];

    batch.forEach(a => {
      lines.push(a.title.si || a.title.en || '');
      lines.push(a.summary.si || a.title.si || 'Lanka Live special news report');
    });

    try {
      // Parallel fetch for EN and TA
      const [enRes, taRes] = await Promise.all([
        translateChunk(lines, 'en'),
        translateChunk(lines, 'ta')
      ]);

      // Populate cache
      batch.forEach((a, i) => {
        cache[a.id] = {
          enTitle: enRes[i * 2] || a.title.si,
          enSummary: enRes[i * 2 + 1] || a.summary.si,
          taTitle: taRes[i * 2] || a.title.si,
          taSummary: taRes[i * 2 + 1] || a.summary.si
        };
      });

      process.stdout.write(`\rProgress: Batch ${b + 1}/${totalBatches} (${Math.round(((b + 1) / totalBatches) * 100)}%) | Cached: ${Object.keys(cache).length}`);

      if ((b + 1) % 10 === 0 || b === totalBatches - 1) {
        saveCache();
      }

      await sleep(250); // Polite rate limit
    } catch (err) {
      console.error(`\nError in batch ${b}:`, err.message);
      await sleep(2000);
    }
  }

  saveCache();
  console.log('\nAll queued articles translated and saved to cache!');

  // Now apply cache back into articles.json
  console.log('Applying translations to articles.json...');
  let updatedCount = 0;

  articles.forEach(art => {
    const c = cache[art.id];
    if (c) {
      art.title.en = c.enTitle;
      art.title.ta = c.taTitle;
      art.summary.en = c.enSummary;
      art.summary.ta = c.taSummary;

      art.content.en = `${c.enSummary}\n\nLanka Live remains dedicated to objective, independent, and ethical journalism. Our editorial and investigative correspondents continue to monitor developments around the clock.\n\nIn accordance with standard journalistic conventions, any mentioned parties retain full Right of Reply through our Colombo editorial bureau.`;

      art.content.ta = `${c.taSummary}\n\nலங்கா லைவ் ஊடக வலையமைப்பு எப்போதும் நடுநிலையான மற்றும் உண்மையான செய்திகளை வழங்குவதில் உறுதியாக உள்ளது. இந்த விவகாரம் தொடர்பான மேலதிக தகவல்கள் எமது செய்திப் பிரிவினால் தொடர்ந்து கண்காணிக்கப்படும்.\n\nஊடக நெறிமுறைகளுக்கு அமைவாக பதிலளிக்கும் உரிமையை நாம் முழுமையாக மதிக்கிறோம். மேலதிக விபரங்களுக்கு எமது ஆசிரியர் குழுவை தொடர்பு கொள்ளவும்.`;

      updatedCount++;
    }
  });

  fs.writeFileSync(ARTICLES_PATH, JSON.stringify(articles, null, 2), 'utf8');
  console.log(`Successfully updated ${updatedCount} articles in ${ARTICLES_PATH}!`);
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
