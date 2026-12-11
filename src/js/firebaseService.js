// Lanka Live - Firebase Backend Service
// Robust Firestore & Authentication Integration with Local Storage Fallback

import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getFirestore, 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  setDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  orderBy, 
  limit as firestoreLimit,
  onSnapshot
} from 'firebase/firestore';
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged 
} from 'firebase/auth';

export const DEFAULT_FIREBASE_CONFIG = {
  apiKey: "AIzaSyBMgcyr_fJfG2kGN6GF24ztFwtjjhoq2Ts",
  authDomain: "lanka-live.firebaseapp.com",
  projectId: "lanka-live",
  storageBucket: "lanka-live.firebasestorage.app",
  messagingSenderId: "103442651110",
  appId: "1:103442651110:web:50fbff6c270e6877c56827",
  measurementId: "G-8GV74L3805"
};

const STORAGE_KEYS = {
  FIREBASE_CONFIG: 'lanka_live_firebase_config',
  LOCAL_ARTICLES: 'lanka_live_custom_articles',
  DELETED_ARTICLE_IDS: 'lanka_live_deleted_article_ids',
  CUSTOM_VIDEOS: 'lanka_live_custom_videos',
  TICKER_SETTINGS: 'lanka_live_ticker_settings',
  ADMIN_SESSION: 'lanka_live_admin_auth_user',
  SUBSCRIBERS: 'lanka_live_subscribers',
  BREAKING_EVENT: 'lanka_live_breaking_event'
};

const memoryStore = new Map();

const safeStorage = {
  getItem: (key) => {
    try {
      if (typeof localStorage !== 'undefined') return localStorage.getItem(key);
      return memoryStore.get(key) || null;
    } catch (e) {
      return memoryStore.get(key) || null;
    }
  },
  setItem: (key, val) => {
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(key, val);
      memoryStore.set(key, val);
    } catch (e) {
      memoryStore.set(key, val);
    }
  },
  removeItem: (key) => {
    try {
      if (typeof localStorage !== 'undefined') localStorage.removeItem(key);
      memoryStore.delete(key);
    } catch (e) {
      memoryStore.delete(key);
    }
  }
};

const safeSession = {
  getItem: (key) => {
    try {
      if (typeof sessionStorage !== 'undefined') return sessionStorage.getItem(key);
      return memoryStore.get(`session_${key}`) || null;
    } catch (e) {
      return memoryStore.get(`session_${key}`) || null;
    }
  },
  setItem: (key, val) => {
    try {
      if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(key, val);
      memoryStore.set(`session_${key}`, val);
    } catch (e) {
      memoryStore.set(`session_${key}`, val);
    }
  },
  removeItem: (key) => {
    try {
      if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(key);
      memoryStore.delete(`session_${key}`);
    } catch (e) {
      memoryStore.delete(`session_${key}`);
    }
  }
};

class FirebaseService {
  constructor() {
    this.app = null;
    this.db = null;
    this.auth = null;
    this.isConfigured = false;
    this.init();
  }

  // Load configuration from localStorage or environment
  getConfig() {
    try {
      const stored = safeStorage.getItem(STORAGE_KEYS.FIREBASE_CONFIG);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.warn('Could not parse stored Firebase config:', e);
    }
    return DEFAULT_FIREBASE_CONFIG;
  }

  saveConfig(config) {
    try {
      safeStorage.setItem(STORAGE_KEYS.FIREBASE_CONFIG, JSON.stringify(config));
      return this.init();
    } catch (e) {
      console.error('Failed to save Firebase config:', e);
      return false;
    }
  }

  clearConfig() {
    safeStorage.removeItem(STORAGE_KEYS.FIREBASE_CONFIG);
    this.app = null;
    this.db = null;
    this.auth = null;
    this.isConfigured = false;
  }

  init() {
    const config = this.getConfig();
    if (!config || !config.apiKey || !config.projectId) {
      this.isConfigured = false;
      return false;
    }

    try {
      if (getApps().length === 0) {
        this.app = initializeApp(config);
      } else {
        this.app = getApp();
      }
      this.db = getFirestore(this.app);
      this.auth = getAuth(this.app);
      this.isConfigured = true;
      return true;
    } catch (err) {
      console.warn('Firebase initialization notice (Local fallback active):', err.message);
      this.isConfigured = false;
      return false;
    }
  }

  async testConnection() {
    if (!this.init()) {
      return { success: false, message: 'Firebase configuration is incomplete or missing. Enter valid Firebase Project keys.' };
    }
    try {
      const testCol = collection(this.db, 'system_ping');
      await getDocs(query(testCol, firestoreLimit(1)));
      return { success: true, message: 'Successfully connected to Firebase Cloud Firestore!' };
    } catch (err) {
      return { 
        success: false, 
        message: `Connection attempt returned: ${err.message}. If this is a new project, verify Firestore is enabled and rules allow read/write in Firebase Console.` 
      };
    }
  }

  // Admin Authentication
  async login(email, password) {
    // 1. If Firebase Auth is configured, attempt Firebase login
    if (this.isConfigured && this.auth) {
      try {
        const userCred = await signInWithEmailAndPassword(this.auth, email, password);
        const userData = { email: userCred.user.email, uid: userCred.user.uid, mode: 'firebase' };
        safeSession.setItem(STORAGE_KEYS.ADMIN_SESSION, JSON.stringify(userData));
        return { success: true, user: userData };
      } catch (err) {
        // Fall back to master password if Firebase auth fails or is unconfigured
        console.warn('Firebase auth attempt failed, checking master credential:', err.message);
      }
    }

    // 2. Master Fallback Credential (works out of the box)
    // Username: admin@lankalive.lk or admin | Password: admin2026 or lanka2026
    const validEmails = ['admin@lankalive.lk', 'admin', 'editor@lankalive.lk'];
    const validPass = ['admin2026', 'lanka2026', 'admin123'];

    if (validEmails.includes(email.trim().toLowerCase()) && validPass.includes(password.trim())) {
      const userData = { email: email.trim(), uid: 'master-admin', mode: 'master' };
      safeSession.setItem(STORAGE_KEYS.ADMIN_SESSION, JSON.stringify(userData));
      return { success: true, user: userData };
    }

    return { 
      success: false, 
      message: 'වලංගු නොවන පරිශීලක නාමයක් හෝ මුරපදයකි. (Invalid credentials. Use admin@lankalive.lk / admin2026)' 
    };
  }

  logout() {
    safeSession.removeItem(STORAGE_KEYS.ADMIN_SESSION);
    if (this.isConfigured && this.auth) {
      try {
        signOut(this.auth);
      } catch (e) {}
    }
  }

  getCurrentUser() {
    try {
      const stored = safeSession.getItem(STORAGE_KEYS.ADMIN_SESSION);
      return stored ? JSON.parse(stored) : null;
    } catch (e) {
      return null;
    }
  }

  // Local Storage Helpers
  getLocalCustomArticles() {
    try {
      const stored = safeStorage.getItem(STORAGE_KEYS.LOCAL_ARTICLES);
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      return [];
    }
  }

  saveLocalCustomArticles(articles) {
    try {
      safeStorage.setItem(STORAGE_KEYS.LOCAL_ARTICLES, JSON.stringify(articles));
    } catch (e) {
      console.error('Failed to write local custom articles:', e);
    }
  }

  getLocalDeletedIds() {
    try {
      const stored = safeStorage.getItem(STORAGE_KEYS.DELETED_ARTICLE_IDS);
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      return [];
    }
  }

  addDeletedId(id) {
    const ids = this.getLocalDeletedIds();
    if (!ids.includes(id)) {
      ids.push(id);
      safeStorage.setItem(STORAGE_KEYS.DELETED_ARTICLE_IDS, JSON.stringify(ids));
    }
  }

  // ==========================================
  // ARTICLE CRUD (FIRESTORE + LOCAL PERSISTENCE)
  // ==========================================

  // Save (Create or Update) Article
  async saveArticle(articleData) {
    const isNew = !articleData.id;
    const now = new Date();
    const id = articleData.id || `lanka_${Date.now()}`;
    
    const formattedArticle = {
      ...articleData,
      id: id,
      date: articleData.date || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} Hours`,
      views: articleData.views || Math.floor(Math.random() * 1500) + 500,
      readTime: articleData.readTime || '3 min read',
      updatedAt: now.toISOString()
    };

    // 1. Always update local storage for immediate offline reliability & instant UI update
    let localArticles = this.getLocalCustomArticles();
    const existingIdx = localArticles.findIndex(a => a.id === id);
    if (existingIdx >= 0) {
      localArticles[existingIdx] = formattedArticle;
    } else {
      localArticles.unshift(formattedArticle);
    }
    this.saveLocalCustomArticles(localArticles);

    // Remove from deleted list if it was re-saved
    let deletedIds = this.getLocalDeletedIds().filter(delId => delId !== id);
    safeStorage.setItem(STORAGE_KEYS.DELETED_ARTICLE_IDS, JSON.stringify(deletedIds));

    // 2. If Firebase Firestore is configured, save directly to Firestore
    if (this.isConfigured && this.db) {
      try {
        const articleRef = doc(this.db, 'articles', id);
        await setDoc(articleRef, formattedArticle, { merge: true });
        return { success: true, article: formattedArticle, source: 'firebase' };
      } catch (err) {
        console.warn('Firebase save warning (saved locally):', err.message);
        return { success: true, article: formattedArticle, source: 'local_fallback', note: err.message };
      }
    }

    return { success: true, article: formattedArticle, source: 'local' };
  }

  // Delete Article
  async deleteArticle(id) {
    // 1. Mark as deleted in local storage
    this.addDeletedId(id);
    let localArticles = this.getLocalCustomArticles().filter(a => a.id !== id);
    this.saveLocalCustomArticles(localArticles);

    // 2. Delete from Firestore if configured
    if (this.isConfigured && this.db) {
      try {
        const articleRef = doc(this.db, 'articles', id);
        await deleteDoc(articleRef);
        return { success: true, source: 'firebase' };
      } catch (err) {
        console.warn('Firebase delete warning (deleted locally):', err.message);
        return { success: true, source: 'local_fallback' };
      }
    }

    return { success: true, source: 'local' };
  }

  // Fetch Firestore Articles (Optional live sync)
  async fetchFirestoreArticles(maxCount = 50) {
    if (!this.isConfigured || !this.db) return [];
    try {
      const q = query(collection(this.db, 'articles'), firestoreLimit(maxCount));
      const snap = await getDocs(q);
      const list = [];
      snap.forEach(docSnap => {
        list.push({ id: docSnap.id, ...docSnap.data() });
      });
      return list;
    } catch (err) {
      console.warn('Could not fetch Firestore articles:', err.message);
      return [];
    }
  }

  // Real-time listener for Firestore articles so all visitors get updates automatically
  listenForArticleUpdates(callback) {
    if (!this.isConfigured || !this.db) return null;
    try {
      const q = query(collection(this.db, 'articles'), firestoreLimit(50));
      return onSnapshot(q, (snapshot) => {
        const articles = [];
        snapshot.forEach(docSnap => {
          articles.push({ id: docSnap.id, ...docSnap.data() });
        });
        if (callback && articles.length > 0) {
          callback(articles);
        }
      }, (err) => {
        console.warn('Silent Firestore article snapshot notice:', err.message);
      });
    } catch (e) {
      console.warn('Could not establish Firestore article listener:', e);
      return null;
    }
  }

  // One-Click Migration: Seed Articles into Firestore
  async seedArticlesToFirestore(baseArticles, onProgress) {
    if (!this.isConfigured || !this.db) {
      throw new Error('Firebase Firestore is not configured. Please enter your Firebase configuration in the settings tab first.');
    }

    const itemsToUpload = baseArticles.slice(0, 30); // upload top 30 seed articles
    let count = 0;
    for (const art of itemsToUpload) {
      try {
        const articleRef = doc(this.db, 'articles', art.id);
        await setDoc(articleRef, art, { merge: true });
        count++;
        if (onProgress) onProgress(count, itemsToUpload.length, art.id);
      } catch (e) {
        console.warn(`Failed seeding article ${art.id}:`, e);
      }
    }
    return count;
  }

  // ==========================================
  // YOUTUBE VIDEOS CRUD
  // ==========================================
  getLocalVideos() {
    try {
      const stored = safeStorage.getItem(STORAGE_KEYS.CUSTOM_VIDEOS);
      return stored ? JSON.parse(stored) : null;
    } catch (e) {
      return null;
    }
  }

  async saveVideos(videos) {
    try {
      safeStorage.setItem(STORAGE_KEYS.CUSTOM_VIDEOS, JSON.stringify(videos));
    } catch (e) {}

    if (this.isConfigured && this.db) {
      try {
        const settingsRef = doc(this.db, 'settings', 'videos');
        await setDoc(settingsRef, { list: videos, updatedAt: new Date().toISOString() }, { merge: true });
      } catch (e) {
        console.warn('Failed saving videos to Firestore:', e);
      }
    }
    return true;
  }

  async fetchFirestoreVideos() {
    if (!this.isConfigured || !this.db) return null;
    try {
      const settingsRef = doc(this.db, 'settings', 'videos');
      const snap = await getDoc(settingsRef);
      if (snap.exists() && snap.data().list) {
        return snap.data().list;
      }
    } catch (e) {}
    return null;
  }

  // ==========================================
  // BREAKING NEWS & TICKER SETTINGS
  // ==========================================
  getDefaultTickerSettings() {
    return {
      badgeText: 'උණුසුම් පුවත්',
      mode: 'custom', // 'custom' or 'auto'
      speed: '65s',
      enabled: true,
      ribbonBadge: 'උණුසුම් පුවත්',
      ribbonText: '',
      heroRotationInterval: 8000,
      heroAnimationSpeed: '0.45s',
      customItems: [
        { id: 't_1', text: 'යළි හදන්න ඉඩ දෙන්නේ නෑ - ඉරාන හමුදාව ප්‍රකාශ කරයි' },
        { id: 't_2', text: '2028 වසරේ සිට IPL තරගාවලිය ඔක්තෝබර් සිට අප්‍රේල් දක්වා පැවැත්වීමට යෝජනාවක්' },
        { id: 't_3', text: 'අත්හදා බැලීම් අතේ පත්තු වෙයි - තුන්කොන් තරගාවලියේ ජය පාකිස්තානයට' },
        { id: 't_4', text: 'මහ මැතිවරණයේ ආරක්ෂාව සඳහා පොලිස් නිලධාරීන් 60,000කට වැඩි පිරිසක්' },
        { id: 't_5', text: 'ලෝක වෙළඳපොළේ බොරතෙල් මිලෙහි කැපී පෙනෙන පහත වැටීමක්' }
      ]
    };
  }

  getLocalTickerSettings() {
    try {
      const stored = safeStorage.getItem(STORAGE_KEYS.TICKER_SETTINGS);
      if (stored) {
        return { ...this.getDefaultTickerSettings(), ...JSON.parse(stored) };
      }
    } catch (e) {}
    return this.getDefaultTickerSettings();
  }

  async saveTickerSettings(settings) {
    try {
      safeStorage.setItem(STORAGE_KEYS.TICKER_SETTINGS, JSON.stringify(settings));
    } catch (e) {}

    if (this.isConfigured && this.db) {
      try {
        const docRef = doc(this.db, 'settings', 'ticker');
        await setDoc(docRef, { ...settings, updatedAt: new Date().toISOString() }, { merge: true });
      } catch (e) {
        console.warn('Failed saving ticker settings to Firestore:', e);
      }
    }
    return true;
  }

  async fetchFirestoreTickerSettings() {
    if (!this.isConfigured || !this.db) return null;
    try {
      const docRef = doc(this.db, 'settings', 'ticker');
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        const data = snap.data();
        safeStorage.setItem(STORAGE_KEYS.TICKER_SETTINGS, JSON.stringify(data));
        return data;
      }
    } catch (e) {}
    return null;
  }

  // ==========================================
  // MAJOR BREAKING NEWS TOP HERO EVENT
  // ==========================================
  getLocalBreakingEvent() {
    try {
      const stored = safeStorage.getItem(STORAGE_KEYS.BREAKING_EVENT);
      return stored ? JSON.parse(stored) : { isActive: false };
    } catch (e) {
      return { isActive: false };
    }
  }

  async saveBreakingEvent(eventData) {
    const payload = {
      isActive: Boolean(eventData.isActive),
      title: eventData.title ? eventData.title.trim() : '',
      subtitle: eventData.subtitle ? eventData.subtitle.trim() : '',
      content: Array.isArray(eventData.content) ? eventData.content : (eventData.content ? eventData.content.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean) : []),
      imageUrl: eventData.imageUrl ? eventData.imageUrl.trim() : '/assets/images/placeholder.jpg',
      badgeText: eventData.badgeText ? eventData.badgeText.trim() : '🚨 විශේෂ උණුසුම් පුවත් ආවරණය (MAJOR BREAKING)',
      articleId: eventData.articleId || '',
      updatedAt: new Date().toISOString()
    };

    try {
      safeStorage.setItem(STORAGE_KEYS.BREAKING_EVENT, JSON.stringify(payload));
    } catch (e) {}

    if (this.isConfigured && this.db) {
      try {
        const docRef = doc(this.db, 'settings', 'breaking_event');
        await setDoc(docRef, payload, { merge: true });
      } catch (e) {
        console.warn('Failed saving breaking event to Firestore:', e);
      }
    }

    return payload;
  }

  async fetchFirestoreBreakingEvent() {
    if (!this.isConfigured || !this.db) return this.getLocalBreakingEvent();
    try {
      const docRef = doc(this.db, 'settings', 'breaking_event');
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        const data = snap.data();
        safeStorage.setItem(STORAGE_KEYS.BREAKING_EVENT, JSON.stringify(data));
        return data;
      }
    } catch (e) {
      console.warn('Error fetching breaking event from Firestore:', e);
    }
    return this.getLocalBreakingEvent();
  }

  listenForBreakingEvent(callback) {
    if (!this.isConfigured || !this.db) return null;
    try {
      const docRef = doc(this.db, 'settings', 'breaking_event');
      return onSnapshot(docRef, (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          safeStorage.setItem(STORAGE_KEYS.BREAKING_EVENT, JSON.stringify(data));
          callback(data);
        }
      }, (err) => {
        console.warn('Error listening for breaking event:', err);
      });
    } catch (e) {
      return null;
    }
  }

  // ==========================================
  // MOBILE NEWS ALERTS & SUBSCRIBERS
  // ==========================================
  getLocalSubscribers() {
    try {
      const stored = safeStorage.getItem(STORAGE_KEYS.SUBSCRIBERS);
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      return [];
    }
  }

  saveLocalSubscribers(list) {
    try {
      safeStorage.setItem(STORAGE_KEYS.SUBSCRIBERS, JSON.stringify(list));
    } catch (e) {}
  }

  async addSubscriber(data) {
    const sub = {
      id: data.id || `sub_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      name: data.name ? data.name.trim() : 'ග්‍රාහකයා (Subscriber)',
      phone: data.phone ? data.phone.trim().replace(/\s+/g, '') : '',
      categories: Array.isArray(data.categories) && data.categories.length > 0 ? data.categories : ['All'],
      pushEnabled: Boolean(data.pushEnabled),
      deviceType: /Mobi|Android|iPhone/i.test(navigator.userAgent) ? 'Mobile' : 'Desktop',
      createdAt: new Date().toISOString()
    };

    // Update local cache
    const current = this.getLocalSubscribers();
    const existingIdx = current.findIndex(s => (sub.phone && s.phone === sub.phone) || (s.id === sub.id));
    if (existingIdx >= 0) {
      current[existingIdx] = { ...current[existingIdx], ...sub };
    } else {
      current.unshift(sub);
    }
    this.saveLocalSubscribers(current);

    // Save to Firestore
    if (this.isConfigured && this.db) {
      try {
        const subDoc = doc(this.db, 'subscribers', sub.id);
        await setDoc(subDoc, sub, { merge: true });
      } catch (e) {
        console.warn('Failed saving subscriber to Firestore:', e);
      }
    }

    return sub;
  }

  async getSubscribers() {
    if (this.isConfigured && this.db) {
      try {
        const subRef = collection(this.db, 'subscribers');
        const q = query(subRef, orderBy('createdAt', 'desc'));
        const snap = await getDocs(q);
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        if (list.length > 0) {
          this.saveLocalSubscribers(list);
          return list;
        }
      } catch (e) {
        console.warn('Error fetching subscribers from Firestore, fallback to local:', e);
      }
    }
    return this.getLocalSubscribers();
  }

  async deleteSubscriber(id) {
    let current = this.getLocalSubscribers();
    current = current.filter(s => s.id !== id);
    this.saveLocalSubscribers(current);

    if (this.isConfigured && this.db) {
      try {
        const subDoc = doc(this.db, 'subscribers', id);
        await deleteDoc(subDoc);
      } catch (e) {
        console.warn('Failed deleting subscriber in Firestore:', e);
      }
    }
    return true;
  }

  async broadcastNotification(notification) {
    const payload = {
      id: `notif_${Date.now()}`,
      title: notification.title || 'ලංකා ලයිව් උණුසුම් පුවත්',
      body: notification.body || '',
      articleId: notification.articleId || '',
      url: notification.url || (notification.articleId ? `/?id=${notification.articleId}` : '/'),
      imageUrl: notification.imageUrl || '/assets/logos/logo.png',
      timestamp: new Date().toISOString()
    };

    if (this.isConfigured && this.db) {
      try {
        const notifDoc = doc(this.db, 'settings', 'latest_notification');
        await setDoc(notifDoc, payload);
      } catch (e) {
        console.warn('Failed to broadcast notification:', e);
      }
    }
    return payload;
  }

  listenForLatestNotification(callback) {
    if (!this.isConfigured || !this.db) return null;
    try {
      const notifDoc = doc(this.db, 'settings', 'latest_notification');
      return onSnapshot(notifDoc, (snap) => {
        if (snap.exists()) {
          callback(snap.data());
        }
      }, (err) => {
        console.warn('Error listening for notifications:', err);
      });
    } catch (e) {
      return null;
    }
  }
}

export const firebaseService = new FirebaseService();
