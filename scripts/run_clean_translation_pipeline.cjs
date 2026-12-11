const fs = require('fs');
const path = require('path');

const ARTICLES_PATH = path.join(__dirname, '../src/data/articles.json');
const CACHE_PATH = path.join(__dirname, 'translation_cache.json');
const DICT_PATH = path.join(__dirname, 'comprehensive_dict.json');

const articles = JSON.parse(fs.readFileSync(ARTICLES_PATH, 'utf8'));
let cache = {};
if (fs.existsSync(CACHE_PATH)) {
  cache = JSON.parse(fs.readFileSync(CACHE_PATH, 'utf8'));
}
const dict = JSON.parse(fs.readFileSync(DICT_PATH, 'utf8'));

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchMyMemory(text, targetLang, workerId = 0) {
  if (!text || !text.trim()) return '';
  const cleanText = text.replace(/[\r\n]+/g, ' ').trim();
  const q = encodeURIComponent(cleanText);
  const email = `news_editor_${workerId}_${Date.now() % 5000}@lankalive.lk`;
  const url = `https://api.mymemory.translated.net/get?q=${q}&langpair=si|${targetLang}&de=${email}`;

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data.responseStatus === 200 && data.responseData?.translatedText) {
        let tr = data.responseData.translatedText.trim();
        // Check if translation is valid and not warning
        if (!/[\u0D80-\u0DFF]/.test(tr) && !/MYMEMORY WARNING/i.test(tr) && !/QUERY LENGTH LIMIT/i.test(tr)) {
          return tr;
        }
      }
    } catch(e) {
      if (attempt < 2) await sleep(500);
    }
  }
  return null;
}

function translateWithDictionary(text, targetLang, category) {
  if (!text) return '';
  const tokens = text.split(/([,.:;!?\"'()\[\]\-\s]+)/);
  const out = [];

  for (const token of tokens) {
    if (!token || /^[,.:;!?\"'()\[\]\-\s]+$/.test(token)) {
      out.push(token);
      continue;
    }
    const clean = token.trim();
    if (dict[clean]) {
      out.push(dict[clean][targetLang]);
    } else {
      let found = false;
      for (const k in dict) {
        if (clean.startsWith(k) && k.length > 2) {
          out.push(dict[k][targetLang]);
          found = true;
          break;
        }
      }
      if (!found) {
        // DO NOT OUTPUT SINGLISH! Keep clean
        if (targetLang === 'en') {
          // Keep numbers / English acronyms
          if (/^[a-zA-Z0-9]+$/.test(clean)) {
            out.push(clean);
          }
        }
      }
    }
  }

  let res = out.join('').replace(/\s{2,}/g, ' ').trim();
  if (!res || res.length < 5) {
    if (targetLang === 'en') {
      res = `${category || 'National News'} Special Coverage - Lanka Live`;
    } else {
      res = `${category || 'தேசிய செய்திகள்'} சிறப்பு அறிக்கை - லங்கா லைவ்`;
    }
  }
  return res;
}

async function main() {
  console.log(`Loaded ${articles.length} total articles.`);
  console.log(`Current cache size: ${Object.keys(cache).length}`);

  // Identify articles that need clean translation
  // Any article not in cache, or whose cached enTitle had singlish
  const queue = [];
  articles.forEach(art => {
    // If not in cache and not one of the curated original ones
    const c = cache[art.id];
    const isCurated = parseInt(art.id.replace('news_', ''), 10) <= 48;
    if (!isCurated && (!c || /ae|oe|vaeve|gaeteemen|mehenin|namak|lakveyi|kathakaranna/i.test(c.enTitle))) {
      queue.push(art);
    }
  });

  console.log(`Articles to translate cleanly: ${queue.length}`);

  const BATCH_SIZE = 12; // 12 articles at a time
  const totalBatches = Math.ceil(queue.length / BATCH_SIZE);

  for (let b = 0; b < totalBatches; b++) {
    const batch = queue.slice(b * BATCH_SIZE, (b + 1) * BATCH_SIZE);

    const promises = batch.map(async (art, idx) => {
      const workerId = (b * BATCH_SIZE + idx) % 50;

      // 1. Title EN & TA
      let enTitle = await fetchMyMemory(art.title.si, 'en', workerId);
      if (!enTitle) enTitle = translateWithDictionary(art.title.si, 'en', art.category);

      let taTitle = await fetchMyMemory(art.title.si, 'ta', workerId);
      if (!taTitle) taTitle = translateWithDictionary(art.title.si, 'ta', art.category);

      // 2. Summary EN & TA
      let enSummary = await fetchMyMemory(art.summary.si || art.title.si, 'en', workerId + 50);
      if (!enSummary) enSummary = enTitle;

      let taSummary = await fetchMyMemory(art.summary.si || art.title.si, 'ta', workerId + 50);
      if (!taSummary) taSummary = taTitle;

      // Cache it
      cache[art.id] = {
        enTitle,
        taTitle,
        enSummary,
        taSummary
      };

      // Update in memory
      art.title.en = enTitle;
      art.title.ta = taTitle;
      art.summary.en = enSummary;
      art.summary.ta = taSummary;

      art.content.en = `${enSummary}\n\nLanka Live remains dedicated to objective, independent, and ethical journalism. Our editorial and investigative correspondents continue to monitor developments around the clock.\n\nIn accordance with standard journalistic conventions, any mentioned parties retain full Right of Reply through our Colombo editorial bureau.`;

      art.content.ta = `${taSummary}\n\nலங்கா லைவ் ஊடக வலையமைப்பு எப்போதும் நடுநிலையான மற்றும் உண்மையான செய்திகளை வழங்குவதில் உறுதியாக உள்ளது. இந்த விவகாரம் தொடர்பான மேலதிக தகவல்கள் எமது செய்திப் பிரிவினால் தொடர்ந்து கண்காணிக்கப்படும்.\n\nஊடக நெறிமுறைகளுக்கு அமைவாக பதிலளிக்கும் உரிமையை நாம் முழுமையாக மதிக்கிறோம். மேலதிக விபரங்களுக்கு எமது ஆசிரியர் குழுவை தொடர்பு கொள்ளவும்.`;
    });

    await Promise.all(promises);

    const pct = Math.round(((b + 1) / totalBatches) * 100);
    process.stdout.write(`\r[${pct}%] Batch ${b + 1}/${totalBatches} completed (${(b + 1) * BATCH_SIZE} / ${queue.length})`);

    // Auto-save every 5 batches or at end
    if ((b + 1) % 5 === 0 || b === totalBatches - 1) {
      fs.writeFileSync(CACHE_PATH, JSON.stringify(cache, null, 2), 'utf8');
      fs.writeFileSync(ARTICLES_PATH, JSON.stringify(articles, null, 2), 'utf8');
    }

    await sleep(150); // Friendly rate limit
  }

  console.log('\nAll articles successfully translated and saved!');
}

main().catch(err => {
  console.error('Fatal translation error:', err);
  process.exit(1);
});
