import fs from 'fs';
import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyBMgcyr_fJfG2kGN6GF24ztFwtjjhoq2Ts",
  authDomain: "lanka-live.firebaseapp.com",
  projectId: "lanka-live",
  storageBucket: "lanka-live.firebasestorage.app",
  messagingSenderId: "103442651110",
  appId: "1:103442651110:web:50fbff6c270e6877c56827"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

function normId(rawId) {
  if (!rawId) return '';
  let id = String(rawId).trim();
  try {
    while (id.includes('%')) {
      const dec = decodeURIComponent(id);
      if (dec === id) break;
      id = dec;
    }
  } catch (_) {}
  return id;
}

function normTitle(t) {
  return String(t || '')
    .trim()
    .toLowerCase()
    .replace(/[\.\s…\-–—:,"'‘’“”()]+/g, ' ')
    .trim()
    .substring(0, 32);
}

async function buildAndUpload() {
  const rawScraped = JSON.parse(fs.readFileSync('scripts/scraped_dec07_articles.json', 'utf8'));
  const currentArticles = JSON.parse(fs.readFileSync('src/data/articles.json', 'utf8'));

  console.log(`Loaded ${rawScraped.length} scraped articles and ${currentArticles.length} existing local articles.`);

  const existingIds = new Set(currentArticles.map(a => normId(a.originalId)).filter(Boolean));
  const existingTitles = new Set(currentArticles.map(a => normTitle(a.title?.si)).filter(Boolean));

  const formattedNew = [];
  const nowIso = new Date().toISOString();

  for (const raw of rawScraped) {
    const cleanId = normId(raw.newsID);
    const nt = normTitle(raw.title);
    if (existingIds.has(cleanId) || (nt && nt.length > 10 && existingTitles.has(nt))) {
      continue;
    }
    existingIds.add(cleanId);
    if (nt) existingTitles.add(nt);

    const safeId = `lanka_${cleanId.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 48)}`;
    const paras = Array.isArray(raw.paragraphs) && raw.paragraphs.length > 0 ? raw.paragraphs : [raw.title];
    const summaryText = paras[0] || raw.title;

    formattedNew.push({
      originalId: cleanId,
      originalUrl: raw.originalUrl,
      category: raw.category,
      date: raw.date,
      imageUrl: raw.imageUrl,
      title: {
        si: raw.title,
        en: raw.title,
        ta: raw.title
      },
      summary: {
        si: summaryText,
        en: summaryText,
        ta: summaryText
      },
      content: {
        si: paras,
        en: [summaryText],
        ta: [summaryText]
      },
      views: Math.floor(Math.random() * 900) + 450,
      shares: Math.floor(Math.random() * 110) + 20,
      id: safeId,
      createdAt: nowIso,
      updatedAt: nowIso,
      isLiveSynced: true
    });
  }

  // Sort formattedNew newest first
  formattedNew.sort((a, b) => b.date.localeCompare(a.date));

  console.log(`Prepared ${formattedNew.length} unique new articles.`);

  if (formattedNew.length > 0) {
    const updatedDatabase = [...formattedNew, ...currentArticles];
    // Sort the top 200 articles by date descending so Nov 20-25 and Nov 26-Dec 07 interleave in exact chronological order
    const topSlice = updatedDatabase.slice(0, 200);
    const restSlice = updatedDatabase.slice(200);
    topSlice.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    const finalDb = [...topSlice, ...restSlice];

    fs.writeFileSync('src/data/articles.json', JSON.stringify(finalDb, null, 2));
    console.log(`Updated src/data/articles.json! New total count: ${finalDb.length}`);
  }

  // Upload to Firestore in batches of 15
  console.log(`Uploading ${formattedNew.length} articles to Firebase Firestore...`);
  let successCount = 0;
  const BATCH = 15;
  for (let i = 0; i < formattedNew.length; i += BATCH) {
    const chunk = formattedNew.slice(i, i + BATCH);
    const results = await Promise.all(chunk.map(async (art) => {
      try {
        const artRef = doc(db, 'articles', art.id);
        await setDoc(artRef, art, { merge: true });
        return true;
      } catch (err) {
        console.warn(`Firestore error for ${art.id}:`, err.message);
        return false;
      }
    }));
    successCount += results.filter(Boolean).length;
  }

  console.log(`Firestore upload completed: ${successCount}/${formattedNew.length} uploaded successfully!`);

  const catCounts = {};
  formattedNew.forEach(a => { catCounts[a.category] = (catCounts[a.category] || 0) + 1; });
  console.log('\n=== Category Breakdown ===');
  console.table(catCounts);

  console.log('\n=== Newest 10 Articles ===');
  formattedNew.slice(0, 10).forEach((a, i) => {
    console.log(`[${i+1}] [${a.date}] [${a.category}] ${a.title.si}`);
  });
}

buildAndUpload()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Fatal error:', err);
    process.exit(1);
  });
