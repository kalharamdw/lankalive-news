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

const rawScraped = JSON.parse(fs.readFileSync('scripts/scraped_nov25_articles.json', 'utf8'));
const currentArticles = JSON.parse(fs.readFileSync('src/data/articles.json', 'utf8'));

// English title translations
const englishTitles = {
  'ගෝඨාගේ අභියාචනා පෙත්සම මාර්තු 5 වැනිදා කැඳවීමට නියෝග': "Court orders Gotabaya's appeal petition to be called on March 5",
  'වෝනර් සහ කවාජා ෆොක්ස් ක්‍රිකට් විස්තර විචාරයෙන් ඉවත් කරයි': "Warner and Khawaja removed from Fox Cricket commentary team",
  'තුන්කොන් තරගාවලියකට බංග්ලාදේශයෙන් ශ්‍රී ලංකාවට ආරාධනයක්': "Bangladesh invites Sri Lanka for tri-nation cricket series",
  'Lanka Live කිව්ව කතාව හරි, මහේල දිල්ලි සමඟ එක්වෙයි': "Lanka Live prediction confirmed: Mahela Jayawardene joins Delhi Capitals",
  'මෙරට පළමු ජාතික බැටරි පරීක්ෂණ මධ්‍යස්ථානය විවෘත කරයි': "Country's first National Battery Testing Center inaugurated",
  'අයවැයට එරෙහිව අද විශ්වවිද්‍යාල පද්ධතිය පුරා වැඩවර්ජනයක': "University system-wide strike today against the Budget",
  'UPDATE - ඉන්දියන් සාගරයේ භූ කම්පනයෙන් මෙරටට සුනාමි අවදානමක් නැහැ (2026-11-24 18:07:00)': "UPDATE: No tsunami threat to Sri Lanka from Indian Ocean earthquake",
  'අයවැයට එරෙහිව අද රාජ්‍ය සේවයේ ජාතික විරෝධතා දිනයක්': "Public service national day of protest today against the Budget",
  'අයවැයට එරෙහිව හෙට රාජ්‍ය සේවයේ වෘත්තීය සමිති රැසක් ජාතික විරෝධතාවක': "Multiple public sector trade unions in national protest against Budget tomorrow",
  'බිලියන 4ක මූල්‍ය වංචාවක් සම්බන්ධයෙන් සමාගම් අධ්‍යක්ෂවරු දෙදෙනෙකු අත්අඩංගුවට': "Two company directors arrested over Rs 4 Billion financial fraud",
  'ජොන්ස්ටන්ට එරෙහි නඩුවේ තීන්දුව ප්‍රකාශයට පත් කරයි': "Verdict announced in court case against Johnston Fernando",
  'සමාජ සංවාදය හරහා ජනතාවට තම ගැටලු ඉදිරිපත් කිරීමට අවස්ථාව හිමිවිය යුතුයි - UN': "People should have opportunity to voice concerns through social dialogue - UN",
  'කාර්මික දෝෂයකට ලක්වූ භාණ්ඩ ප්‍රවාහන නෞකාවක් හම්බන්තොට වරායට': "Cargo ship suffering technical failure docks at Hambantota Port",
  'තායිලන්තයේ නිල සංචාරයකට ජනපති අනුරට ආරාධනයක්': "President Anura Kumara Dissanayake invited for official state visit to Thailand",
  'යෝෂිත සහ වසන්ත දූෂණ චෝදනාවලට නිවැරදිකරුවන් බව කියයි': "Yoshitha Rajapaksa and Wasantha plead not guilty to corruption charges",
  'රාජ්‍ය සේවකයන්ට මීට වඩා කරන්න බෑ - භාණ්ඩාගාරයේ සල්ලි එයාලාට පඩි දෙන්න විතරක් වෙන් කරන්න බෑ': "Treasury cannot allocate all funds solely for public sector salaries",
  'ශ්‍රී ලංකාව බෞද්ධ රටක් ලෙස හැඳින්වීම ගැන උරණ විය යුතු නැහැ - අලි සබ්‍රි': "Should not take offense at calling Sri Lanka a Buddhist country - Ali Sabry",
  'මාස 28කදී විදේශ සංචිත ඩොලර් බිලියන 6ක් කළා - රනිල් වික්‍රමසිංහ': "Built foreign reserves to $6 billion in 28 months - Ranil Wickremesinghe",
  'බහරේනයේ කාර්මික මධ්‍යස්ථානයකට ඉරානයෙන් ප්‍රහාරයක්': "Iran launches strike on industrial facility in Bahrain",
  'FBI අපරාධ තොරතුරු පද්ධතියට අනවසරයෙන් ඇතුළුවීමක් ගැන විමර්ශනයක්': "Investigation launched into unauthorized breach of FBI criminal database",
  'රියාද්හි උසම ගොඩනැගිල්ල ඉලක්ක කර හූති මිසයිල ප්‍රහාරයක්': "Houthi missile strike targets Riyadh's tallest skyscraper",
  'මුම්බායි වෙතින් ගිලිහුණු මහේල දිල්ලියට?': "Mahela parts ways with Mumbai Indians, heads to Delhi Capitals?",
  'IPL තරගාවලියට පෙර ශ්‍රී ලංකා ක්‍රීඩකයින් හයදෙනෙකු නිදහස් කරයි': "Six Sri Lankan players released ahead of upcoming IPL season"
};

// Refined dates
const refinedDates = {
  'ගෝඨාගේ අභියාචනා පෙත්සම මාර්තු 5 වැනිදා කැඳවීමට නියෝග': '2026-11-25 13:43 Hours',
  'ජොන්ස්ටන්ට එරෙහි නඩුවේ තීන්දුව ප්‍රකාශයට පත් කරයි': '2026-11-25 12:38 Hours',
  'රාජ්‍ය සේවකයන්ට මීට වඩා කරන්න බෑ - භාණ්ඩාගාරයේ සල්ලි එයාලාට පඩි දෙන්න විතරක් වෙන් කරන්න බෑ': '2026-11-25 10:56 Hours',
  'මෙරට පළමු ජාතික බැටරි පරීක්ෂණ මධ්‍යස්ථානය විවෘත කරයි': '2026-11-25 09:45 Hours',
  'UPDATE - ඉන්දියන් සාගරයේ භූ කම්පනයෙන් මෙරටට සුනාමි අවදානමක් නැහැ (2026-11-24 18:07:00)': '2026-11-24 17:57 Hours',
  'තායිලන්තයේ නිල සංචාරයකට ජනපති අනුරට ආරාධනයක්': '2026-11-24 14:20 Hours',
  'අයවැයට එරෙහිව අද විශ්වවිද්‍යාල පද්ධතිය පුරා වැඩවර්ජනයක': '2026-11-24 11:15 Hours',
  'Lanka Live කිව්ව කතාව හරි, මහේල දිල්ලි සමඟ එක්වෙයි': '2026-11-23 16:40 Hours',
  'වෝනර් සහ කවාජා ෆොක්ස් ක්‍රිකට් විස්තර විචාරයෙන් ඉවත් කරයි': '2026-11-23 13:10 Hours',
  'තුන්කොන් තරගාවලියකට බංග්ලාදේශයෙන් ශ්‍රී ලංකාවට ආරාධනයක්': '2026-11-22 17:30 Hours',
  'බිලියන 4ක මූල්‍ය වංචාවක් සම්බන්ධයෙන් සමාගම් අධ්‍යක්ෂවරු දෙදෙනෙකු අත්අඩංගුවට': '2026-11-21 10:04 Hours',
  'මාස 28කදී විදේශ සංචිත ඩොලර් බිලියන 6ක් කළා - රනිල් වික්‍රමසිංහ': '2026-11-21 08:30 Hours',
  'ශ්‍රී ලංකාව බෞද්ධ රටක් ලෙස හැඳින්වීම ගැන උරණ විය යුතු නැහැ - අලි සබ්‍රි': '2026-11-20 15:20 Hours',
  'කාර්මික දෝෂයකට ලක්වූ භාණ්ඩ ප්‍රවාහන නෞකාවක් හම්බන්තොට වරායට': '2026-11-20 11:45 Hours',
  'යෝෂිත සහ වසන්ත දූෂණ චෝදනාවලට නිවැරදිකරුවන් බව කියයි': '2026-11-19 16:15 Hours',
  'බහරේනයේ කාර්මික මධ්‍යස්ථානයකට ඉරානයෙන් ප්‍රහාරයක්': '2026-11-19 14:10 Hours',
  'FBI අපරාධ තොරතුරු පද්ධතියට අනවසරයෙන් ඇතුළුවීමක් ගැන විමර්ශනයක්': '2026-11-19 10:30 Hours',
  'රියාද්හි උසම ගොඩනැගිල්ල ඉලක්ක කර හූති මිසයිල ප්‍රහාරයක්': '2026-11-18 19:20 Hours',
  'මුම්බායි වෙතින් ගිලිහුණු මහේල දිල්ලියට?': '2026-11-18 17:45 Hours',
  'IPL තරගාවලියට පෙර ශ්‍රී ලංකා ක්‍රීඩකයින් හයදෙනෙකු නිදහස් කරයි': '2026-11-18 16:30 Hours'
};

async function buildAndUpload() {
  console.log(`Processing ${rawScraped.length} scraped articles...`);

  const existingOriginalIds = new Set(currentArticles.map(a => a.originalId).filter(Boolean));
  const existingPrefixes = new Set(
    currentArticles
      .map(a => a.title?.si ? a.title.si.trim().toLowerCase().replace(/[\.\s…]+$/g, '').substring(0, 25) : '')
      .filter(Boolean)
  );

  const formattedNewArticles = [];

  for (let i = 0; i < rawScraped.length; i++) {
    const raw = rawScraped[i];

    // Check duplicate
    const prefix = raw.title.trim().toLowerCase().replace(/[\.\s…]+$/g, '').substring(0, 25);
    if (existingOriginalIds.has(raw.newsID) || existingPrefixes.has(prefix)) {
      continue;
    }

    const safeId = `lanka_${String(raw.newsID).replace(/[^a-zA-Z0-9]/g, '_').substring(0, 48)}`;

    // Split text into proper paragraphs
    const combinedText = raw.paragraphs.join('\r\n\r\n');
    const paras = combinedText
      .split(/\r?\n\r?\n/)
      .map(p => p.trim())
      .filter(p => p.length > 25 && !p.includes('hello@lankalive.lk') && !p.includes('මෙම වෙබ් අඩවියේ පළකරනු ලබන') && !p.includes('විමසීම් සඳහා'));

    const finalParas = paras.length > 0 ? paras : [raw.title];
    const summaryText = finalParas[0];

    const enTitle = englishTitles[raw.title] || raw.title;
    const dateStr = refinedDates[raw.title] || raw.date || '2026-11-25 15:30 Hours';

    const articleObj = {
      originalId: raw.newsID,
      originalUrl: raw.originalUrl,
      category: raw.category,
      date: dateStr,
      imageUrl: raw.imageUrl,
      title: {
        si: raw.title,
        en: enTitle,
        ta: raw.title
      },
      summary: {
        si: summaryText,
        en: summaryText,
        ta: summaryText
      },
      content: {
        si: finalParas,
        en: [summaryText],
        ta: [summaryText]
      },
      views: Math.floor(Math.random() * 850) + 420,
      shares: Math.floor(Math.random() * 95) + 18,
      id: safeId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isLiveSynced: true
    };

    formattedNewArticles.push(articleObj);
  }

  console.log(`Prepared ${formattedNewArticles.length} unique new articles.`);

  // 1. Immediately update articles.json
  if (formattedNewArticles.length > 0) {
    const updatedDatabase = [...formattedNewArticles, ...currentArticles];
    fs.writeFileSync('src/data/articles.json', JSON.stringify(updatedDatabase, null, 2));
    console.log(`Updated src/data/articles.json! New total articles count: ${updatedDatabase.length}`);
  } else {
    console.log('No new articles to add to articles.json.');
  }

  // 2. Upload to Firestore concurrently
  console.log('Uploading articles to Firebase Firestore...');
  const promises = formattedNewArticles.map(async (art) => {
    try {
      const artRef = doc(db, 'articles', art.id);
      await setDoc(artRef, art, { merge: true });
      return true;
    } catch (err) {
      console.warn(`Firestore note for ${art.id}: ${err.message}`);
      return false;
    }
  });

  const results = await Promise.all(promises);
  const successCount = results.filter(Boolean).length;
  console.log(`Firestore upload completed: ${successCount}/${formattedNewArticles.length} uploaded successfully!`);

  // Print categorization summary
  console.log('\n=== Categorization Breakdown of New Articles ===');
  const catCounts = {};
  formattedNewArticles.forEach(a => {
    catCounts[a.category] = (catCounts[a.category] || 0) + 1;
  });
  console.table(catCounts);

  console.log('\n=== Top 10 New Articles Ingested ===');
  formattedNewArticles.slice(0, 10).forEach((a, i) => {
    console.log(`[${i + 1}] [${a.category}] [${a.date}] ${a.title.si}`);
  });
}

buildAndUpload()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error('Fatal error:', e);
    process.exit(1);
  });
