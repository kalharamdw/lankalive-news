// Lanka Live - Automated Real-Time News Sync Engine
// Synchronizes authentic live news stories from https://lankalive.lk into the application & Firestore

import { firebaseService } from './firebaseService.js';

export class LiveNewsSyncEngine {
  constructor(app = null) {
    this.app = app;
    this.isSyncing = false;
    this.timer = null;
    this.lastSyncTime = null;
    this.syncIntervalMs = 180000; // 3 minutes
  }

  setApp(app) {
    this.app = app;
  }

  // Get accessible endpoint for lankalive.lk
  getEndpoint(path = '') {
    // In local dev, use Vite proxy
    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    if (isLocal) {
      return `/api/lankalive${path}`;
    }
    // In production, fallback to a reliable proxy or direct
    return `https://api.allorigins.win/raw?url=${encodeURIComponent('https://lankalive.lk' + path)}`;
  }

  // Parse HTML string to extract news cards
  parseHomeNews(html) {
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

    return Array.from(items.values());
  }

  // Fetch full details of an article from Readmore page
  async fetchArticleDetail(newsID) {
    try {
      const detailUrl = this.getEndpoint(`/si/Readmore?newsID=${encodeURIComponent(newsID)}`);
      const res = await fetch(detailUrl);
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
        .filter(p => p.length > 25 && !p.includes('hello@lankalive.lk') && !p.includes('මෙම වෙබ් අඩවියේ පළකරනු ලබන'));

      // Category derivation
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

      return {
        title,
        image,
        paragraphs: paragraphs.length > 0 ? paragraphs : [title],
        category
      };
    } catch (e) {
      console.warn(`Could not fetch details for newsID ${newsID}:`, e.message);
      return null;
    }
  }

  // Perform full live sync cycle
  async syncNow(triggerUserToast = false) {
    if (this.isSyncing) return { status: 'already_syncing' };
    this.isSyncing = true;

    try {
      console.log('[LiveNewsSync] Checking https://lankalive.lk for newest articles...');
      const homeUrl = this.getEndpoint('/');
      const res = await fetch(homeUrl);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} from ${homeUrl}`);
      }
      const html = await res.text();
      const liveItems = this.parseHomeNews(html);

      if (!liveItems || liveItems.length === 0) {
        this.isSyncing = false;
        return { count: 0, message: 'No live items parsed' };
      }

      // Check against current articles in memory using both originalId and title prefix (first 25 chars)
      const currentArticles = this.app ? this.app.articles : [];
      const existingOriginalIds = new Set(currentArticles.map(a => a.originalId).filter(Boolean));
      const existingTitlePrefixes = new Set(
        currentArticles
          .map(a => a.title?.si ? a.title.si.trim().toLowerCase().replace(/[\.\s…]+$/g, '').substring(0, 25) : '')
          .filter(Boolean)
      );

      const newItems = liveItems.filter(item => {
        if (item.newsID && existingOriginalIds.has(item.newsID)) {
          return false;
        }
        const normPrefix = item.title.trim().toLowerCase().replace(/[\.\s…]+$/g, '').substring(0, 25);
        if (normPrefix && existingTitlePrefixes.has(normPrefix)) {
          return false;
        }
        return true;
      });

      console.log(`[LiveNewsSync] Found ${liveItems.length} live stories. ${newItems.length} are new.`);

      if (newItems.length === 0) {
        this.lastSyncTime = new Date();
        this.isSyncing = false;
        return { count: 0, message: 'Up to date with LankaLive.lk' };
      }

      const importedArticles = [];
      const now = new Date();

      for (let i = 0; i < Math.min(newItems.length, 10); i++) {
        const item = newItems[i];
        const detail = await this.fetchArticleDetail(item.newsID);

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

        // Save to Firestore and local cache
        await firebaseService.saveArticle(articleObj);
        importedArticles.push(articleObj);

        // Prepend or update in app articles if active
        if (this.app) {
          const existingIdx = this.app.articles.findIndex(a => 
            a.id === articleObj.id || 
            (a.originalId && a.originalId === articleObj.originalId) ||
            (a.title?.si && a.title.si.trim().replace(/[\.\s…]+$/g, '').substring(0, 25) === articleObj.title.si.trim().replace(/[\.\s…]+$/g, '').substring(0, 25))
          );
          if (existingIdx >= 0) {
            this.app.articles[existingIdx] = articleObj;
          } else {
            this.app.articles.unshift(articleObj);
          }
        }
      }

      this.lastSyncTime = new Date();
      this.isSyncing = false;

      // Re-render UI
      if (this.app && importedArticles.length > 0) {
        this.app.renderAll();
        this.showSyncNotification(importedArticles.length);
      }

      return { count: importedArticles.length, articles: importedArticles };
    } catch (err) {
      console.warn('[LiveNewsSync] Sync cycle notice:', err.message);
      this.isSyncing = false;
      return { count: 0, error: err.message };
    }
  }

  showSyncNotification(count) {
    const existingToast = document.getElementById('live-sync-toast');
    if (existingToast) existingToast.remove();

    const toast = document.createElement('div');
    toast.id = 'live-sync-toast';
    toast.className = 'live-sync-toast';
    toast.innerHTML = `
      <span class="sync-toast-icon">⚡</span>
      <span class="sync-toast-text">LankaLive.lk වෙතින් නව පුවත් ${count}ක් සජීවීව යාවත්කාලීන විය!</span>
    `;

    document.body.appendChild(toast);
    setTimeout(() => toast.classList.add('show'), 50);
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 400);
    }, 4500);
  }

  startAutoSync(app, intervalMs = 180000) {
    if (app) this.app = app;
    this.syncIntervalMs = intervalMs;

    // Run first sync shortly after load
    setTimeout(() => this.syncNow(false), 5000);

    // Periodic sync
    if (this.timer) clearInterval(this.timer);
    this.timer = setInterval(() => {
      this.syncNow(false);
    }, this.syncIntervalMs);
  }

  stopAutoSync() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}

export const liveNewsSyncEngine = new LiveNewsSyncEngine();
