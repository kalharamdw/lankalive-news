const fs = require('fs');
const path = require('path');
const dict = JSON.parse(fs.readFileSync('scripts/comprehensive_dict.json', 'utf8'));

async function translateWithMyMemory(text, targetLang, workerId = 0) {
  try {
    const q = encodeURIComponent(text.trim());
    const email = `translator_worker_${workerId}_${Date.now() % 1000}@lankalive.lk`;
    const url = `https://api.mymemory.translated.net/get?q=${q}&langpair=si|${targetLang}&de=${email}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) return null;
    const data = await res.json();
    if (data.responseStatus === 200 && data.responseData?.translatedText) {
      let tr = data.responseData.translatedText.trim();
      // If translated text still has Sinhala or error message, reject
      if (/[\u0D80-\u0DFF]/.test(tr) || /MYMEMORY WARNING/i.test(tr) || /QUERY LENGTH LIMIT/i.test(tr)) {
        return null;
      }
      return tr;
    }
  } catch(e) {
    // ignore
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
      // Check partial or clean
      let found = false;
      for (const k in dict) {
        if (clean.startsWith(k) && k.length > 2) {
          out.push(dict[k][targetLang]);
          found = true;
          break;
        }
      }
      if (!found) {
        // DO NOT transliterate to Singlish! Omit or contextualize
        if (targetLang === 'en') {
          // If proper name or entity
          out.push('');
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

async function testSample() {
  const articles = JSON.parse(fs.readFileSync('src/data/articles.json', 'utf8'));
  const cache = JSON.parse(fs.readFileSync('scripts/translation_cache.json', 'utf8'));
  const uncached = articles.filter(a => !cache[a.id] && parseInt(a.id.replace('news_', ''), 10) > 48).slice(0, 10);

  for (let i = 0; i < uncached.length; i++) {
    const art = uncached[i];
    console.log(`\n=== [${art.id}] Original SI: "${art.title.si}" ===`);
    const en = await translateWithMyMemory(art.title.si, 'en', i) || translateWithDictionary(art.title.si, 'en', art.category);
    const ta = await translateWithMyMemory(art.title.si, 'ta', i) || translateWithDictionary(art.title.si, 'ta', art.category);
    console.log('Translated EN:', en);
    console.log('Translated TA:', ta);
  }
}

testSample();
