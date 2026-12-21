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
  const rawScraped = JSON.parse(fs.readFileSync('scripts/scraped_dec21_articles.json', 'utf8'));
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

  formattedNew.sort((a, b) => b.date.localeCompare(a.date));
  console.log(`Prepared ${formattedNew.length} unique new articles.`);

  if (formattedNew.length > 0) {
    const updatedDatabase = [...formattedNew, ...currentArticles];
    // Sort top 300 articles chronologically descending
    const topSlice = updatedDatabase.slice(0, 300);
    const restSlice = updatedDatabase.slice(300);
    topSlice.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    const finalDb = [...topSlice, ...restSlice];

    fs.writeFileSync('src/data/articles.json', JSON.stringify(finalDb, null, 2));
    console.log(`Updated src/data/articles.json! New total count: ${finalDb.length}`);
  }

  // Test first Firestore write before attempting all 40+ so we don't hang on expired rules
  let successCount = 0;
  let permissionDenied = false;
  if (formattedNew.length > 0) {
    console.log(`Testing Firebase Firestore write permission...`);
    try {
      await setDoc(doc(db, 'articles', formattedNew[0].id), formattedNew[0], { merge: true });
      successCount = 1;
    } catch (err) {
      if (String(err.message).includes('PERMISSION_DENIED') || String(err.code) === 'permission-denied') {
        permissionDenied = true;
        console.warn(`Firestore PERMISSION_DENIED (skipping remaining cloud writes; local articles.json is fully updated).`);
      } else {
        console.warn(`Firestore write error:`, err.message);
      }
    }

    if (!permissionDenied && formattedNew.length > 1) {
      const rest = formattedNew.slice(1);
      const BATCH = 15;
      for (let i = 0; i < rest.length; i += BATCH) {
        const chunk = rest.slice(i, i + BATCH);
        const results = await Promise.all(chunk.map(async (art) => {
          try {
            await setDoc(doc(db, 'articles', art.id), art, { merge: true });
            return true;
          } catch (err) {
            console.warn(`Firestore error for ${art.id}:`, err.message);
            return false;
          }
        }));
        successCount += results.filter(Boolean).length;
      }
    }
  }

  console.log(`Firestore upload summary: ${successCount}/${formattedNew.length} uploaded${permissionDenied ? ' (PERMISSION_DENIED)' : ''}`);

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
