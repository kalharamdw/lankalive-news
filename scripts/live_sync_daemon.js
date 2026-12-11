// Lanka Live - Automated Background Sync Daemon
// Continuously monitors https://lankalive.lk and syncs new articles into Firestore & articles.json

import fs from 'fs';
import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc } from 'firebase/firestore';

const config = {
  apiKey: "AIzaSyBMgcyr_fJfG2kGN6GF24ztFwtjjhoq2Ts",
  authDomain: "lanka-live.firebaseapp.com",
  projectId: "lanka-live",
  storageBucket: "lanka-live.firebasestorage.app",
  messagingSenderId: "103442651110",
  appId: "1:103442651110:web:50fbff6c270e6877c56827"
};

const app = initializeApp(config);
const db = getFirestore(app);

const SYNC_INTERVAL_MS = 180000; // 3 minutes

async function fetchArticleDetails(url) {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
    });
    if (!res.ok) return null;
    const html = await res.text();

    const titleMatch = html.match(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/i);
    let title = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, '').trim() : '';

    const imgMatch = html.match(/<img[^>]+src=["']([^"']*(?:uploads|news|images|upload)[^"']*)["'][^>]*>/i);
    let image = '';
    if (imgMatch) {
      let rawImg = imgMatch[1].replace(/^\.\.\//, '').replace(/^\//, '');
      image = rawImg.startsWith('http') ? rawImg : `https://lankalive.lk/${rawImg}`;
    }

    const pMatches = [...html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)]
      .map(m => m[1].replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim())
      .filter(p => p.length > 25 && !p.includes('hello@lankalive.lk') && !p.includes('මෙම වෙබ් අඩවියේ පළකරනු ලබන'));

    let category = 'News Highlights';
    if (title.includes('IPL') || title.includes('ICC') || title.includes('තරග') || title.includes('ක්‍රිකට්')) {
      category = 'Sports Live';
    } else if (title.includes('ශ්‍රේෂ්ඨාධිකරණය') || title.includes('අත්අඩංගුවට') || title.includes('සිර දඬුවම') || title.includes('අල්ලස්') || title.includes('කතානායක') || title.includes('බන්ධනාගාර') || title.includes('රාජපක්ෂ') || title.includes('ආනන්ද පාලිත') || title.includes('ශෂී')) {
      category = 'Political News';
    } else if (title.includes('සංචාරක') || title.includes('සංචිත') || title.includes('ක්‍රිප්ටෝ') || title.includes('මිලත් බහී') || title.includes('ලාෆ්ස්') || title.includes('Four Seasons') || title.includes('ඩොලර්')) {
      category = 'Business Live';
    } else if (title.includes('GTA VI') || title.includes('වීඩියෝ ක්‍රීඩාව') || title.includes('චිත්‍රපට') || title.includes('සිනමා')) {
      category = 'Entertainment';
    } else if (title.includes('BBC') || title.includes('Zoom') || title.includes('අක්වාන්') || title.includes('සුළි කුණාටුව') || title.includes('සයිබර්')) {
      category = 'Foreign News';
    } else if (title.includes('පියුමි') || title.includes('TikTok')) {
      category = 'Gossip Live';
    }

    return { title, image, paragraphs: pMatches.length > 0 ? pMatches : [title], category };
  } catch (err) {
    return null;
  }
}

async function performSync() {
  const timestamp = new Date().toLocaleTimeString('en-US', { timeZone: 'Asia/Colombo' });
  console.log(`[${timestamp}] Checking https://lankalive.lk for live updates...`);

  try {
    const res = await fetch('https://lankalive.lk/', {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
    });
    if (!res.ok) return;
    const html = await res.text();

    const readmoreRegex = /href=["']([^"']*Readmore\?newsID=([^"']+))["']/gi;
    const items = new Map();
    let match;

    while ((match = readmoreRegex.exec(html)) !== null) {
      const fullUrl = match[1];
      const newsID = match[2];
      const linkPos = match.index;
      const surrounding = html.substring(Math.max(0, linkPos - 350), Math.min(html.length, linkPos + 600));

      const textMatch = surrounding.match(/<a[^>]+href=["'][^"']*Readmore[^"']*["'][^>]*>([\s\S]*?)<\/a>/i);
      let title = textMatch ? textMatch[1].replace(/<[^>]+>/g, '').trim() : '';
      title = title.replace(/^-\s*/, '').replace(/&nbsp;/g, ' ').trim();

      const imgMatch = surrounding.match(/<img[^>]+src=["']([^"']*(?:uploads|news|images|upload)[^"']*)["'][^>]*>/i);
      let image = '';
      if (imgMatch) {
        let rawImg = imgMatch[1].replace(/^\.\.\//, '').replace(/^\//, '');
        image = rawImg.startsWith('http') ? rawImg : `https://lankalive.lk/${rawImg}`;
      }

      if (title && title.length > 5 && !items.has(newsID)) {
        items.set(newsID, { newsID, title, image, fullUrl });
      }
    }

    const localArticles = JSON.parse(fs.readFileSync('src/data/articles.json', 'utf8'));
    const existingOriginalIds = new Set(localArticles.map(a => a.originalId).filter(Boolean));
    const existingTitlePrefixes = new Set(
      localArticles
        .map(a => a.title?.si ? a.title.si.trim().toLowerCase().replace(/[\.\s…]+$/g, '').substring(0, 25) : '')
        .filter(Boolean)
    );

    const newItems = Array.from(items.values()).filter(item => {
      if (item.newsID && existingOriginalIds.has(item.newsID)) {
        return false;
      }
      const normPrefix = item.title.trim().toLowerCase().replace(/[\.\s…]+$/g, '').substring(0, 25);
      if (normPrefix && existingTitlePrefixes.has(normPrefix)) {
        return false;
      }
      return true;
    });

    if (newItems.length === 0) {
      console.log(`[${timestamp}] All articles up to date. No new stories found.`);
      return;
    }

    console.log(`[${timestamp}] Detected ${newItems.length} new stories on LankaLive.lk! Syncing...`);
    const newArticles = [];
    const now = new Date();

    for (let i = 0; i < Math.min(newItems.length, 10); i++) {
      const item = newItems[i];
      const detail = await fetchArticleDetails(item.fullUrl);

      const title = detail?.title || item.title;
      const image = detail?.image || item.image || 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=1200&q=80';
      const paragraphs = detail?.paragraphs || [title];
      const summary = paragraphs[0] || title;
      const category = detail?.category || 'News Highlights';

      const timeStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} Hours`;

      const articleObj = {
        originalId: item.newsID,
        originalUrl: item.fullUrl,
        category: category,
        date: timeStr,
        imageUrl: image,
        title: { si: title, en: title, ta: title },
        summary: { si: summary, en: summary, ta: summary },
        content: { si: paragraphs, en: [summary], ta: [summary] },
        views: Math.floor(Math.random() * 800) + 300,
        shares: Math.floor(Math.random() * 80) + 10,
        id: `lanka_${String(item.newsID).replace(/[^a-zA-Z0-9]/g, '_').substring(0, 48)}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        isLiveSynced: true
      };

      // Upload to Firestore
      try {
        const articleRef = doc(db, 'articles', articleObj.id);
        await setDoc(articleRef, articleObj, { merge: true });
      } catch (err) {
        console.warn('Firestore upload note:', err.message);
      }

      newArticles.push(articleObj);
    }

    // Update local articles.json
    const updated = [...newArticles, ...localArticles];
    fs.writeFileSync('src/data/articles.json', JSON.stringify(updated, null, 2));
    console.log(`[${timestamp}] Successfully synced ${newArticles.length} new articles to Firestore & articles.json!`);

  } catch (err) {
    console.error(`[${timestamp}] Sync error:`, err.message);
  }
}

// Run
async function start() {
  await performSync();
  if (process.argv.includes('--daemon')) {
    console.log(`LankaLive Background Sync Daemon active (polling every 3 minutes)...`);
    setInterval(performSync, SYNC_INTERVAL_MS);
  } else {
    process.exit(0);
  }
}

start();
