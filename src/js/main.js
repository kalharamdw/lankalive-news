import { i18n } from '../data/i18n.js';
import articlesData from '../data/articles.json';
import { youtubeVideos } from '../data/videos.js';
import { firebaseService } from './firebaseService.js';
import { AdminPanel } from './adminPanel.js';
import { realisticWeatherEngine } from './weatherEngine.js';
import { liveNewsSyncEngine } from './liveNewsSync.js';

// Real-Time Sri Lanka Clock & Day/Night Solar Cycle (Asia/Colombo UTC+5:30)
export function getSriLankanTime() {
  const now = new Date();
  const slString = now.toLocaleTimeString('en-US', { timeZone: 'Asia/Colombo', hour12: false });
  const [hStr, mStr, sStr] = slString.split(':');
  const hours = parseInt(hStr, 10) || 0;
  const minutes = parseInt(mStr, 10) || 0;
  const seconds = parseInt(sStr, 10) || 0;
  const totalMinutes = hours * 60 + minutes;

  // In Sri Lanka (approx 6°–9°N):
  // Dawn / Sunrise: 05:30 to 06:30 (330 to 390 min)
  // Full Daytime: 06:30 to 17:30 (390 to 1050 min)
  // Dusk / Sunset: 17:30 to 18:30 (1050 to 1110 min)
  // Night: 18:30 to 05:30 (<330 or >=1110 min)
  const isDawn = totalMinutes >= 330 && totalMinutes < 390;
  const isDusk = totalMinutes >= 1050 && totalMinutes < 1110;
  const isDay = totalMinutes >= 330 && totalMinutes < 1110;
  const isNight = !isDay;

  let timeOfDay = 'day';
  if (isDawn) timeOfDay = 'dawn';
  else if (isDusk) timeOfDay = 'dusk';
  else if (isNight) timeOfDay = 'night';

  return {
    hours,
    minutes,
    seconds,
    totalMinutes,
    isDay,
    isNight,
    isDawn,
    isDusk,
    timeOfDay
  };
}

class LankaLiveApp {
  constructor() {
    this.articles = this.loadInitialArticles();
    this.videos = firebaseService.getLocalVideos() || [...youtubeVideos];
    this.currentLang = this.getInitialLang();
    this.currentCategory = 'All';
    this.searchQuery = '';
    this.currentArticleId = null;
    this.tickerPaused = false;
    this.tickerMinimized = false;
    this.archivePage = 1;
    this.itemsPerPage = 24;
    this.activeVideoId = this.videos[0]?.id || 'AeH2wN12wfY';
    this.heroIndex = 0;
    this.heroRotatorTimer = null;
    this.mustReadTab = 'popular';
    this.isHeroAnimating = false;
    this.selectedWeatherCity = localStorage.getItem('lanka_live_weather_pref') || 'auto';
    this.currentUsdRate = 332.25;
    this.currentAspi = 12840.5;
    this.liveWeatherInitialized = false;
    this.weatherMode = localStorage.getItem('lanka_live_weather_mode') || 'live';
    this.timeModeOverride = localStorage.getItem('lanka_live_time_mode') || 'auto'; // 'day', 'night', 'auto'

    this.init();
  }

  formatPublishedDate(artOrDate) {
    const raw = typeof artOrDate === 'string'
      ? artOrDate
      : (artOrDate?.date || artOrDate?.createdAt || '');
    if (!raw) return '';

    const str = String(raw).trim();
    // Match YYYY-MM-DD HH:MM(:SS)? (Hours)?
    const m = str.match(/(\d{4}-\d{2}-\d{2})(?:[T\s]+(\d{2}:\d{2}))?/);
    if (m) {
      return m[2] ? `${m[1]} • ${m[2]}` : m[1];
    }
    return str.replace(/\s*Hours?\s*$/i, '').trim();
  }

  normalizeArticleImage(art) {
    if (!art || !art.imageUrl) return art;
    if (typeof art.imageUrl === 'string' && art.imageUrl.startsWith('/assets/images/articles/')) {
      const filename = art.imageUrl.replace('/assets/images/articles/', '');
      return {
        ...art,
        imageUrl: `https://lankalive.lk/apanel/img/static/news/upload/${filename}`
      };
    }
    return art;
  }

  loadInitialArticles() {
    try {
      const deletedIds = firebaseService.getLocalDeletedIds();
      const customArticles = firebaseService.getLocalCustomArticles();

      let list = articlesData
        .filter(a => !deletedIds.includes(a.id))
        .map(a => this.normalizeArticleImage(a));
      customArticles.forEach(custom => {
        const normalizedCustom = this.normalizeArticleImage(custom);
        const idx = list.findIndex(a => a.id === normalizedCustom.id);
        if (idx >= 0) {
          list[idx] = normalizedCustom;
        } else {
          list.unshift(normalizedCustom);
        }
      });
      return list;
    } catch (e) {
      console.warn('Error loading local articles cache, falling back to base articles:', e);
      return articlesData.map(a => this.normalizeArticleImage(a));
    }
  }

  reloadArticles() {
    this.articles = this.loadInitialArticles();
    this.renderAll();
    if (this.currentArticleId) {
      this.renderReaderView(this.currentArticleId);
    }
  }

  getInitialLang() {
    return 'si'; // Permanently locked to Sinhala
  }

  setLang(lang) {
    this.currentLang = 'si';
    document.documentElement.lang = 'si';
    document.body.setAttribute('data-lang', 'si');
    this.updateClock();
    this.updateLanguageUI();
    this.renderAll();
  }

  init() {
    document.documentElement.lang = this.currentLang;
    document.body.setAttribute('data-lang', this.currentLang);

    const urlParams = new URLSearchParams(window.location.search);
    const catParam = urlParams.get('cat');
    if (catParam && (catParam === 'All' || this.articles.some(a => a.category === catParam))) {
      this.currentCategory = catParam;
    }

    const artId = urlParams.get('id');
    if (artId && this.articles.some(a => a.id === artId)) {
      this.currentArticleId = artId;
    }

    this.bindEvents();
    this.initMobileAlerts();
    this.listenForLiveAlerts();
    this.updateClock();
    setInterval(() => this.updateClock(), 60000);
    this.initLiveFinanceAndWeather();

    this.updateLanguageUI();
    this.renderAll();

    window.addEventListener('popstate', () => {
      const params = new URLSearchParams(window.location.search);
      const id = params.get('id');
      const cat = params.get('cat') || 'All';
      this.currentArticleId = id || null;
      this.currentCategory = cat;
      this.renderAll();
    });

    // Live News Sync Engine: Automatically checks https://lankalive.lk for new articles every 3 minutes
    liveNewsSyncEngine.startAutoSync(this, 180000);

    // Continuous Real-Time Firestore Synchronization
    if (firebaseService.isConfigured) {
      const handleRemoteArticles = (fArticles) => {
        if (fArticles && fArticles.length > 0) {
          const deletedIds = firebaseService.getLocalDeletedIds();
          let list = [...this.articles];
          let hasChanges = false;
          fArticles.forEach(fArt => {
            if (!deletedIds.includes(fArt.id)) {
              const idx = list.findIndex(a => {
                if (a.id === fArt.id) return true;
                if (a.originalId && fArt.originalId && a.originalId === fArt.originalId) return true;
                const aPrefix = a.title?.si ? a.title.si.trim().replace(/[\.\s…]+$/g, '').substring(0, 25) : '';
                const fPrefix = fArt.title?.si ? fArt.title.si.trim().replace(/[\.\s…]+$/g, '').substring(0, 25) : '';
                return Boolean(aPrefix && fPrefix && aPrefix === fPrefix);
              });
              if (idx >= 0) {
                const localDate = list[idx].updatedAt || list[idx].date || '';
                const remoteDate = fArt.updatedAt || fArt.date || '';
                if (fArt.id.startsWith('lanka_') || fArt.id.startsWith('custom_') || remoteDate >= localDate) {
                  list[idx] = fArt;
                  hasChanges = true;
                }
              } else {
                list.unshift(fArt);
                hasChanges = true;
              }
            }
          });
          if (hasChanges) {
            this.articles = list;
            this.renderAll();
          }
        }
      };

      firebaseService.fetchFirestoreArticles(50).then(handleRemoteArticles).catch(err => {
        console.warn('Initial Firestore sync notice:', err.message);
      });

      // Real-time Firestore subscription: whenever an article is published or live-synced, all users see it immediately
      firebaseService.listenForArticleUpdates(handleRemoteArticles);

      firebaseService.fetchFirestoreVideos().then(fVideos => {
        if (fVideos && fVideos.length > 0) {
          this.videos = fVideos;
          this.activeVideoId = this.videos[0]?.id || this.activeVideoId;
          this.renderVideoSection();
        }
      }).catch(() => {});

      firebaseService.fetchFirestoreTickerSettings().then(fTicker => {
        if (fTicker) {
          this.renderBottomTicker();
          this.renderBreakingRibbon();
          this.setupHeroAutoRotator();
          if (fTicker.heroAnimationSpeed) {
            this.updateHeroAnimationSpeed(fTicker.heroAnimationSpeed);
          }
        }
      }).catch(() => {});

      firebaseService.fetchFirestoreBreakingEvent().then(bEvent => {
        if (bEvent) {
          this.renderMajorBreakingHero();
        }
      }).catch(() => {});

      firebaseService.listenForBreakingEvent(() => {
        this.renderMajorBreakingHero();
      });
    }
  }

  bindEvents() {
    // Search Input (Desktop Masthead Instant Search)
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.searchQuery = e.target.value.trim().toLowerCase();
        this.archivePage = 1;
        if (this.currentArticleId) {
          this.currentArticleId = null;
          document.body.classList.remove('article-mode-active');
          const url = new URL(window.location);
          url.searchParams.delete('id');
          window.history.pushState({}, '', url);
          this.renderAll();
        } else {
          this.renderArchiveGrid();
        }
        if (this.searchQuery.length > 0) {
          const archiveSection = document.getElementById('archive-section');
          if (archiveSection) {
            archiveSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }
      });

      searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          this.searchQuery = e.target.value.trim().toLowerCase();
          this.archivePage = 1;
          if (this.currentArticleId) {
            this.currentArticleId = null;
            document.body.classList.remove('article-mode-active');
            const url = new URL(window.location);
            url.searchParams.delete('id');
            window.history.pushState({}, '', url);
            this.renderAll();
          } else {
            this.renderArchiveGrid();
          }
          const archiveSection = document.getElementById('archive-section');
          if (archiveSection) {
            archiveSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        } else if (e.key === 'Escape') {
          const mastheadSearchDropdown = document.getElementById('masthead-search-dropdown');
          const mastheadSearchBtn = document.getElementById('masthead-search-btn');
          if (mastheadSearchDropdown) mastheadSearchDropdown.classList.remove('active');
          if (mastheadSearchBtn) mastheadSearchBtn.classList.remove('active');
        }
      });
    }

    // Nav Category Links
    document.querySelectorAll('.nav-menu-link').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const cat = e.currentTarget.getAttribute('data-category');
        this.setCategory(cat);
      });
    });

    // Filter Pill Buttons
    document.querySelectorAll('.filter-pill-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const cat = e.currentTarget.getAttribute('data-category');
        this.setCategory(cat);
      });
    });

    // Bottom Ticker Toggle
    const tickerToggle = document.getElementById('ticker-toggle-btn');
    if (tickerToggle) {
      tickerToggle.addEventListener('click', () => this.toggleTicker());
    }

    // Bottom Ticker Minimize
    const tickerMin = document.getElementById('ticker-minimize-btn');
    if (tickerMin) {
      tickerMin.addEventListener('click', () => this.toggleTickerMinimize());
    }

    // Back to top
    const backToTop = document.getElementById('back-to-top');
    if (backToTop) {
      backToTop.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    // Logo and Scrolled Brand Click to Smooth Scroll to Top & Return to Home
    const logoLinks = document.querySelectorAll('#masthead-logo-link, #mobile-header-logo-link, #drawer-brand-link, #finance-scrolled-brand, #finance-scrolled-brand-right, #finance-logo-link, #finance-scrolled-date, a[aria-label="Lanka Live Home"], .footer-brand-logo');
    logoLinks.forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        document.body.classList.remove('mobile-drawer-open');
        if (this.currentArticleId) {
          this.closeArticle();
        } else {
          this.setCategory('All');
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    // Mobile Navigation & Drawer Setup
    this.initMobileNavigation();

    // Masthead Menu Button to Open Slide Drawer
    const mastheadMenuBtn = document.getElementById('masthead-menu-toggle-btn');
    if (mastheadMenuBtn) {
      mastheadMenuBtn.addEventListener('click', () => {
        document.body.classList.toggle('mobile-drawer-open');
      });
    }

    // Masthead Instant Search Dropdown
    const mastheadSearchBtn = document.getElementById('masthead-search-btn');
    const mastheadSearchDropdown = document.getElementById('masthead-search-dropdown');
    const mastheadSearchClear = document.getElementById('masthead-search-clear-btn');
    if (mastheadSearchBtn && mastheadSearchDropdown) {
      mastheadSearchBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = mastheadSearchDropdown.classList.toggle('active');
        mastheadSearchBtn.classList.toggle('active', isOpen);
        const searchInput = mastheadSearchDropdown.querySelector('input');
        if (searchInput && isOpen) {
          setTimeout(() => searchInput.focus(), 60);
        }
      });

      // Prevent clicks inside the dropdown from closing it
      mastheadSearchDropdown.addEventListener('click', (e) => {
        e.stopPropagation();
      });

      // Close search dropdown on click outside
      document.addEventListener('click', (e) => {
        if (!mastheadSearchDropdown.contains(e.target) && !mastheadSearchBtn.contains(e.target)) {
          mastheadSearchDropdown.classList.remove('active');
          mastheadSearchBtn.classList.remove('active');
        }
      });
    }

    if (mastheadSearchClear && mastheadSearchDropdown) {
      mastheadSearchClear.addEventListener('click', (e) => {
        e.stopPropagation();
        const searchInput = mastheadSearchDropdown.querySelector('input');
        if (searchInput) {
          searchInput.value = '';
          searchInput.focus();
        }
        this.searchQuery = '';
        this.renderArchiveGrid();
      });
    }

    // Parallax Scroll for Hero
    this.setupHeroParallaxScroll();

    // Window Scroll Listener for Dynamic Top Bar (Logo & Date in Top Bar on Scroll)
    window.addEventListener('scroll', () => {
      const scrollPos = window.scrollY || document.documentElement.scrollTop || 0;
      document.body.classList.toggle('is-scrolled', scrollPos > 70);
    }, { passive: true });
  }

  handleNewsletterSubmit(event) {
    if (event) event.preventDefault();
    const emailInput = document.getElementById('footer-newsletter-email');
    const email = emailInput ? emailInput.value.trim() : '';
    if (!email || !email.includes('@') || email.length < 5) {
      alert('කරුණාකර වලංගු විද්‍යුත් තැපැල් ලිපිනයක් ඇතුළත් කරන්න (Please enter a valid email address).');
      return;
    }
    if (emailInput) emailInput.value = '';

    const existingToast = document.getElementById('live-sync-toast');
    if (existingToast) existingToast.remove();

    const toast = document.createElement('div');
    toast.id = 'live-sync-toast';
    toast.className = 'live-sync-toast';
    toast.innerHTML = `
      <span class="sync-toast-icon">✨</span>
      <span class="sync-toast-text">ස්තූතියි! ලංකා ලයිව් සජීවී පුවත් දැනුම්දීම් සඳහා ඔබ සාර්ථකව ලියාපදිංචි විය!</span>
    `;
    document.body.appendChild(toast);
    setTimeout(() => toast.classList.add('show'), 50);
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 400);
    }, 4500);
  }

  setCategory(cat) {
    this.currentCategory = cat || 'All';
    this.currentArticleId = null;
    this.archivePage = 1;
    this.heroIndex = 0;

    document.querySelectorAll('.nav-menu-link, .drawer-nav-link').forEach(link => {
      link.classList.toggle('active', link.getAttribute('data-category') === this.currentCategory);
    });

    document.querySelectorAll('.filter-pill-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-category') === this.currentCategory);
    });

    const url = new URL(window.location);
    url.searchParams.delete('id');
    if (this.currentCategory !== 'All') {
      url.searchParams.set('cat', this.currentCategory);
    } else {
      url.searchParams.delete('cat');
    }
    window.history.pushState({}, '', url);

    this.renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  toggleTicker() {
    this.tickerPaused = !this.tickerPaused;
    const rail = document.getElementById('ticker-rail');
    if (rail) rail.classList.toggle('paused', this.tickerPaused);
    const icon = document.getElementById('ticker-play-icon');
    if (icon) {
      icon.innerHTML = this.tickerPaused ? 
        `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>` : 
        `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>`;
    }
  }

  toggleTickerMinimize() {
    this.tickerMinimized = !this.tickerMinimized;
    const bar = document.getElementById('bottom-ticker-bar');
    if (bar) bar.classList.toggle('minimized', this.tickerMinimized);
  }

  formatSinhalaDate(date = new Date()) {
    const days = ['ඉරිදා', 'සඳුදා', 'අඟහරුවාදා', 'බදාදා', 'බ්‍රහස්පතින්දා', 'සිකුරාදා', 'සෙනසුරාදා'];
    const months = ['ජනවාරි', 'පෙබරවාරි', 'මාර්තු', 'අප්‍රේල්', 'මැයි', 'ජූනි', 'ජූලි', 'අගෝස්තු', 'සැප්තැම්බර්', 'ඔක්තෝබර්', 'නොවැම්බර්', 'දෙසැම්බර්'];
    const dayName = days[date.getDay()];
    const monthName = months[date.getMonth()];
    const dayNum = date.getDate();
    const year = date.getFullYear();
    return `${year} ${monthName} ${dayNum}, ${dayName}`;
  }

  updateClock() {
    const clockEl = document.getElementById('live-clock');
    const mastheadDateEl = document.getElementById('masthead-date-display');
    const mobileDateEl = document.getElementById('mobile-date-display');
    const financeClockEl = document.getElementById('finance-scrolled-date');
    const drawerClockEl = document.getElementById('drawer-live-clock');
    const now = new Date();
    const formatted = this.formatSinhalaDate(now);
    if (clockEl) clockEl.textContent = formatted;
    if (mastheadDateEl) mastheadDateEl.textContent = formatted;
    if (mobileDateEl) mobileDateEl.textContent = formatted;
    if (financeClockEl) financeClockEl.textContent = formatted;
    if (drawerClockEl) drawerClockEl.textContent = formatted;
  }

  updateLanguageUI() {
    const t = i18n.si;
    document.title = t.siteTitle;

    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (t[key]) el.textContent = t[key];
    });

    // Translate Primary Navigation Links
    document.querySelectorAll('.nav-menu-link').forEach(link => {
      const cat = link.getAttribute('data-category');
      if (cat === 'All') {
        link.textContent = t.home;
      } else if (cat === 'News Highlights') {
        link.innerHTML = `<span>${t.categories[cat] || cat}</span> <span class="nav-live-pill"><span class="beacon-dot"></span> LIVE</span>`;
      } else if (cat && t.categories[cat]) {
        link.textContent = t.categories[cat];
      }
    });

    // Translate Drawer Navigation Links
    document.querySelectorAll('.drawer-nav-link').forEach(link => {
      const cat = link.getAttribute('data-category');
      const textEl = link.querySelector('.drawer-link-text');
      if (textEl && cat === 'All') {
        textEl.textContent = t.home;
      } else if (textEl && cat && t.categories[cat]) {
        textEl.textContent = t.categories[cat];
      }
    });

    // Translate Category Filter Pills
    document.querySelectorAll('.filter-pills-bar .filter-pill-btn').forEach(btn => {
      const cat = btn.getAttribute('data-category');
      if (cat && t.categories[cat]) {
        btn.textContent = t.categories[cat];
      }
    });

    // Translate Footer Category Links
    document.querySelectorAll('[data-footer-cat]').forEach(el => {
      const cat = el.getAttribute('data-footer-cat');
      const catTitle = el.querySelector('.f-cat-title');
      if (catTitle && cat && t.categories[cat]) {
        catTitle.textContent = t.categories[cat];
      } else if (cat && t.categories[cat]) {
        el.textContent = `${t.categories[cat]} (${cat})`;
      }
    });

    const searchInput = document.getElementById('search-input');
    if (searchInput) searchInput.placeholder = t.searchPlaceholder;

    if (!this.liveWeatherInitialized) {
      this.initLiveFinanceAndWeather();
    }
  }

  renderAll() {
    if (this.currentArticleId) {
      document.body.classList.add('article-mode-active');
      this.renderReaderView(this.currentArticleId);
    } else {
      document.body.classList.remove('article-mode-active');
      this.renderBreakingRibbon();
      this.renderMajorBreakingHero();

      // Synchronize category link active states
      document.querySelectorAll('.nav-menu-link').forEach(link => {
        link.classList.toggle('active', link.getAttribute('data-category') === this.currentCategory);
      });
      document.querySelectorAll('.filter-pill-btn').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-category') === this.currentCategory);
      });

      const isHome = this.currentCategory === 'All';
      const mustReadSection = document.getElementById('must-read-section');
      const videoSection = document.getElementById('video-broadcast-section');
      const politicsShelf = document.querySelector('.politics-shelf-wrap');
      const businessShelf = document.querySelector('.business-shelf-wrap');
      const dualShelf = document.querySelector('.dual-shelf-wrap');

      if (isHome) {
        if (mustReadSection) mustReadSection.style.display = 'block';
        if (videoSection) videoSection.style.display = 'block';
        if (politicsShelf) politicsShelf.style.display = 'block';
        if (businessShelf) businessShelf.style.display = 'block';
        if (dualShelf) dualShelf.style.display = 'grid';
        this.renderMustReadSection();
        this.renderVideoSection();
        this.renderPoliticsShelf();
        this.renderBusinessShelf();
        this.renderDualShelves();
      } else {
        // When a specific category is chosen, hide unrelated shelf sections
        if (mustReadSection) mustReadSection.style.display = 'none';
        if (videoSection) videoSection.style.display = 'none';
        if (politicsShelf) politicsShelf.style.display = 'none';
        if (businessShelf) businessShelf.style.display = 'none';
        if (dualShelf) dualShelf.style.display = 'none';
      }

      this.renderCinematicHero();
      this.renderArchiveGrid();
    }
    this.renderBottomTicker();
  }

  renderBreakingRibbon() {
    // Top breaking ribbon completely decommissioned per design specifications
    const ribbonContainer = document.querySelector('.breaking-ribbon');
    if (ribbonContainer) ribbonContainer.remove();
  }

  renderMajorBreakingHero() {
    const heroEl = document.getElementById('major-breaking-top-hero');
    const flashEl = document.getElementById('live-breaking-flash-strip');
    const event = firebaseService.getLocalBreakingEvent();
    const hasMajorEvent = !!(event && event.isActive && event.title && event.title.trim());

    // 1. Render Live Breaking Flash Strip ONLY for articles explicitly published as Breaking News from Admin Panel
    if (flashEl) {
      const breakingArticles = (this.articles || []).filter(a => a && a.isBreaking && a.isAdminBreaking && (!hasMajorEvent || a.id !== event.articleId));
      if (breakingArticles.length > 0) {
        const leadBreaking = breakingArticles[0];
        const bTitle = (leadBreaking.title && (leadBreaking.title[this.currentLang] || leadBreaking.title.si)) || '';
        flashEl.style.display = 'block';
        flashEl.innerHTML = `
          <div class="container">
            <div class="breaking-flash-bar" data-art-id="${leadBreaking.id}" role="button" tabindex="0">
              <div class="breaking-flash-sweep"></div>
              <div class="breaking-flash-left">
                <span class="breaking-flash-badge">
                  <span class="breaking-radar-dot"></span>
                  <span>BREAKING</span>
                </span>
                <span class="breaking-flash-text">${bTitle}</span>
              </div>
              <div class="breaking-flash-right">
                ${breakingArticles.length > 1 ? `<span class="breaking-flash-count">+${breakingArticles.length - 1} තවත්</span>` : ''}
                <span class="breaking-flash-cta">දැන් කියවන්න →</span>
              </div>
            </div>
          </div>
        `;
        const barEl = flashEl.querySelector('.breaking-flash-bar');
        if (barEl) {
          const openBreaking = () => this.openArticle(leadBreaking.id);
          barEl.addEventListener('click', openBreaking);
          barEl.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openBreaking();
            }
          });
        }
      } else {
        flashEl.style.display = 'none';
        flashEl.innerHTML = '';
      }
    }

    if (!heroEl) return;

    // 2. Natural Behavior: If Major Breaking Event is not active, hide completely
    if (!hasMajorEvent) {
      heroEl.style.display = 'none';
      heroEl.innerHTML = '';
      return;
    }

    // Active Major Breaking News Broadcast Takeover
    heroEl.style.display = 'block';
    const paragraphs = Array.isArray(event.content)
      ? event.content
      : (event.content ? event.content.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean) : []);

    const updatedDate = event.updatedAt
      ? new Date(event.updatedAt).toLocaleTimeString('si-LK', { hour: '2-digit', minute: '2-digit' })
      : 'දැන් (Just now)';

    heroEl.innerHTML = `
      <div class="container">
        <article class="major-breaking-card">
          <div class="major-breaking-ambient-glow" aria-hidden="true"></div>

          <div class="major-breaking-top-strip">
            <div class="major-breaking-shimmer" aria-hidden="true"></div>
            <div class="major-breaking-tag">
              <span class="major-breaking-stamp">
                <span class="beacon-dot-red-pulse"></span>
                <span>BREAKING NEWS</span>
              </span>
              <span class="major-breaking-label">${event.badgeText || 'විශේෂ උණුසුම් පුවත් සජීවී ආවරණය'}</span>
            </div>
            <div class="major-breaking-time-badge">
              <span class="on-air-dot"></span>
              <span>ON AIR • LIVE UPDATES • ${updatedDate}</span>
            </div>
          </div>

          <div class="major-breaking-body-grid">
            <div class="major-breaking-media-wrap">
              <img src="${event.imageUrl || '/assets/images/placeholder.jpg'}" alt="${event.title}" class="major-breaking-hero-img" onerror="this.src='/assets/images/placeholder.jpg'">
              <div class="major-breaking-tv-bug">
                <span class="tv-bug-dot"></span>
                <span>LIVE DESK</span>
              </div>
              <div class="major-breaking-media-caption">
                <span>📡 Lanka Live Breaking News Desk • සජීවී විකාශය</span>
              </div>
            </div>

            <div class="major-breaking-info-wrap">
              <div class="major-breaking-kicker-line">
                <span class="mb-kicker-pill">⚡ URGENT DISPATCH</span>
                <span class="mb-kicker-sep">•</span>
                <span class="mb-kicker-meta">සජීවී යාවත්කාලීන වේ</span>
              </div>

              <h1 class="major-breaking-headline">${event.title}</h1>
              ${event.subtitle ? `<div class="major-breaking-deck">${event.subtitle}</div>` : ''}

              <div class="major-breaking-article-content">
                ${paragraphs.map(p => `<p>${p}</p>`).join('')}
              </div>

              <div class="major-breaking-bottom-bar">
                <div class="major-breaking-verified-pill">
                  <span class="check-icon">✓</span>
                  <span>ලංකා ලයිව් කර්තෘ මණ්ඩලය සනාථ කළ සජීවී පුවතකි</span>
                </div>
                <div class="major-breaking-actions">
                  <button type="button" class="major-breaking-share-btn" id="mb-quick-share-btn" title="WhatsApp මගින් බෙදාහරින්න">
                    <span>📤 Share</span>
                  </button>
                  ${event.articleId ? `<button type="button" class="major-breaking-link-btn" data-art-id="${event.articleId}">සම්පූර්ණ පුවත කියවන්න →</button>` : ''}
                </div>
              </div>
            </div>
          </div>
        </article>
      </div>
    `;

    const openBtn = heroEl.querySelector('.major-breaking-link-btn');
    if (openBtn && event.articleId) {
      openBtn.addEventListener('click', () => {
        this.openArticle(event.articleId);
      });
    }

    const shareBtn = heroEl.querySelector('#mb-quick-share-btn');
    if (shareBtn) {
      shareBtn.addEventListener('click', () => {
        const shareUrl = event.articleId ? `${window.location.origin}/?id=${encodeURIComponent(event.articleId)}` : window.location.href;
        const shareText = `🚨 BREAKING NEWS | ${event.title}\n${shareUrl}`;
        window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank', 'noopener,noreferrer');
      });
    }
  }

  renderCinematicHero() {
    const stageContainer = document.getElementById('cinematic-hero-stage');
    const topStoriesList = document.getElementById('top-stories-list');
    if (!stageContainer || !topStoriesList) return;

    const t = i18n[this.currentLang] || i18n.si;
    
    // Filter articles based on currentCategory
    let categoryPool = this.articles;
    if (this.currentCategory !== 'All') {
      categoryPool = this.articles.filter(a => a.category === this.currentCategory);
    }
    if (categoryPool.length === 0) categoryPool = this.articles;

    // Top 6 stories for rotation and right top stories panel
    this.heroStories = categoryPool.slice(0, 6);
    if (this.heroStories.length === 0) return;

    if (this.heroIndex >= this.heroStories.length) {
      this.heroIndex = 0;
    }

    const currentLead = this.heroStories[this.heroIndex];

    // Pick 3 sub-stories for the mini preview cards below the main headline
    const miniStories = this.heroStories
      .map((item, idx) => ({ ...item, heroIdx: idx }))
      .filter((_, idx) => idx !== this.heroIndex)
      .slice(0, 3);

    if (miniStories.length < 3) {
      const extra = categoryPool.filter(a => a.id !== currentLead.id && !miniStories.some(m => m.id === a.id));
      extra.slice(0, 3 - miniStories.length).forEach((ex, i) => {
        miniStories.push({ ...ex, heroIdx: (this.heroIndex + i + 1) % this.heroStories.length });
      });
    }

    const categoryLabel = t.categories[currentLead.category] || currentLead.category;
    const isLeadBreaking = !!(currentLead.isBreaking && currentLead.isAdminBreaking);

    // Render Left Cinematic Stage
    stageContainer.innerHTML = `
      <div class="hero-stage-card ${isLeadBreaking ? 'is-breaking-hero' : ''}" data-art-id="${currentLead.id}">
        <!-- High-res background image with moody atmospheric vignette -->
        <div class="hero-stage-bg" style="background-image: url('${currentLead.imageUrl}');"></div>
        <div class="hero-stage-overlay"></div>
        <div class="hero-stage-atmosphere"></div>

        <!-- Animated Hero Stage Content -->
        <div class="hero-stage-content">
          <div class="hero-kicker-row">
            ${isLeadBreaking
              ? `<span class="hero-breaking-pill"><span class="breaking-radar-dot"></span> BREAKING NEWS</span>`
              : `<span class="hero-kicker-beacon"></span>`
            }
            <span class="hero-kicker-cat">${categoryLabel}</span>
            <span class="hero-kicker-sep">•</span>
            <span class="hero-kicker-time">📅 ${this.formatPublishedDate(currentLead)}</span>
          </div>

          <h1 class="hero-headline" title="${currentLead.title[this.currentLang]}">
            ${currentLead.title[this.currentLang]}
          </h1>

          <p class="hero-summary">
            ${currentLead.summary[this.currentLang]}
          </p>

          <!-- 3 Mini Preview Cards (Clicking switches the hero story) -->
          <div class="hero-mini-cards-row">
            ${miniStories.map(ms => `
              <div class="hero-mini-card" data-target-idx="${ms.heroIdx}" title="${ms.title[this.currentLang]}">
                <div class="mini-card-thumb">
                  <img src="${ms.imageUrl}" alt="${ms.title[this.currentLang]}" onerror="this.src='/assets/images/placeholder.jpg'">
                </div>
                <div class="mini-card-caption">
                  <div class="mini-card-title-text">${ms.title[this.currentLang]}</div>
                  <div class="mini-card-date">📅 ${this.formatPublishedDate(ms)}</div>
                </div>
              </div>
            `).join('')}
          </div>

          <!-- Editorial Collection / Sponsor Banner Strip -->
          <div class="hero-editorial-banner" id="hero-editorial-banner">
            <div class="editorial-banner-inner">
              <div class="editorial-banner-left">
                <span class="editorial-banner-badge">LANKA LIVE DOSSIER</span>
                <span class="editorial-banner-title">ශ්‍රී ලංකාවේ ප්‍රමුඛතම ඩිජිටල් ගවේෂණාත්මක වාර්තා එකතුව</span>
              </div>
              <div class="editorial-banner-action">විශේෂ විග්‍රහය කියවන්න →</div>
            </div>
          </div>
        </div>
      </div>
    `;

    // Click on headline to read article
    const headlineEl = stageContainer.querySelector('.hero-headline');
    if (headlineEl) {
      headlineEl.addEventListener('click', (e) => {
        e.stopPropagation();
        this.openArticle(currentLead.id);
      });
    }

    const bannerEl = stageContainer.querySelector('#hero-editorial-banner');
    if (bannerEl) {
      bannerEl.addEventListener('click', (e) => {
        e.stopPropagation();
        this.openArticle(currentLead.id);
      });
    }

    // Mini preview cards click to switch hero with downward animation
    stageContainer.querySelectorAll('.hero-mini-card').forEach(card => {
      card.addEventListener('click', (e) => {
        e.stopPropagation();
        const targetIdx = parseInt(card.getAttribute('data-target-idx'), 10);
        if (!isNaN(targetIdx)) {
          this.setHeroStory(targetIdx);
        }
      });
    });

    // Render Right Low-Opacity TOP STORIES Glass Panel
    topStoriesList.innerHTML = this.heroStories.map((story, idx) => {
      const isActive = idx === this.heroIndex;
      const catName = t.categories[story.category] || story.category;
      const isBreak = !!(story.isBreaking && story.isAdminBreaking);
      return `
        <div class="top-story-row ${isActive ? 'active' : ''} ${isBreak ? 'is-breaking-row' : ''}" data-hero-idx="${idx}" title="${story.title[this.currentLang]}">
          <div class="top-story-cat-wrap">
            <span class="cat-vert-bar">|</span>
            ${isBreak ? `<span class="mini-breaking-tag">● BREAKING</span>` : `<span class="top-story-cat-text">${catName}</span>`}
          </div>
          <div class="top-story-headline-wrap">
            <h4 class="top-story-headline">${story.title[this.currentLang]}</h4>
            <div class="top-story-date">📅 ${this.formatPublishedDate(story)}</div>
          </div>
          <div class="top-story-active-indicator"></div>
        </div>
      `;
    }).join('');

    // Attach click listeners to each row in TOP STORIES
    topStoriesList.querySelectorAll('.top-story-row').forEach(row => {
      row.addEventListener('click', () => {
        const targetIdx = parseInt(row.getAttribute('data-hero-idx'), 10);
        if (!isNaN(targetIdx) && targetIdx !== this.heroIndex) {
          this.setHeroStory(targetIdx);
        } else {
          this.openArticle(this.heroStories[this.heroIndex].id);
        }
      });
    });

    // Setup Auto-Rotator & Hover Pausing
    this.setupHeroAutoRotator();
  }

  setHeroStory(targetIndex) {
    if (this.isHeroAnimating) return;
    this.isHeroAnimating = true;

    const stageCard = document.querySelector('.hero-stage-card');
    if (stageCard) {
      stageCard.classList.add('animating-down-exit');
    }

    const tickerSettings = firebaseService.getLocalTickerSettings();
    const animSpeed = tickerSettings.heroAnimationSpeed || '0.45s';
    const exitTime = animSpeed === '0.25s' ? 180 : (animSpeed === '0.75s' ? 420 : 280);
    const enterTime = animSpeed === '0.25s' ? 300 : (animSpeed === '0.75s' ? 750 : 500);

    setTimeout(() => {
      this.heroIndex = targetIndex;
      this.renderCinematicHero();

      const newStageCard = document.querySelector('.hero-stage-card');
      if (newStageCard) {
        newStageCard.classList.add('animating-down-enter');
        setTimeout(() => {
          newStageCard.classList.remove('animating-down-enter');
          this.isHeroAnimating = false;
        }, enterTime);
      } else {
        this.isHeroAnimating = false;
      }
    }, exitTime);
  }

  setupHeroAutoRotator() {
    if (this.heroRotatorTimer) {
      clearInterval(this.heroRotatorTimer);
      this.heroRotatorTimer = null;
    }

    const tickerSettings = firebaseService.getLocalTickerSettings();
    const interval = tickerSettings.heroRotationInterval !== undefined ? Number(tickerSettings.heroRotationInterval) : 8000;

    // Apply animation speed variable
    this.updateHeroAnimationSpeed(tickerSettings.heroAnimationSpeed || '0.45s');

    if (interval <= 0) {
      // Rotation disabled
      return;
    }

    const heroSection = document.getElementById('cinematic-hero-section');
    let isHovered = false;

    if (heroSection && !heroSection._hasHoverListeners) {
      heroSection._hasHoverListeners = true;
      heroSection.addEventListener('mouseenter', () => { isHovered = true; });
      heroSection.addEventListener('mouseleave', () => { isHovered = false; });
    }

    this.heroRotatorTimer = setInterval(() => {
      if (!isHovered && !document.hidden && this.heroStories && this.heroStories.length > 1) {
        const nextIdx = (this.heroIndex + 1) % this.heroStories.length;
        this.setHeroStory(nextIdx);
      }
    }, interval);
  }

  updateHeroAnimationSpeed(speed = '0.45s') {
    let exitDuration = '0.28s';
    let enterDuration = '0.45s';
    if (speed === '0.25s') {
      exitDuration = '0.18s';
      enterDuration = '0.25s';
    } else if (speed === '0.75s') {
      exitDuration = '0.42s';
      enterDuration = '0.75s';
    }
    document.documentElement.style.setProperty('--hero-exit-duration', exitDuration);
    document.documentElement.style.setProperty('--hero-enter-duration', enterDuration);
  }

  setupHeroParallaxScroll() {
    if (this._hasParallaxListener) return;
    this._hasParallaxListener = true;

    let ticking = false;
    window.addEventListener('scroll', () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const content = document.querySelector('.hero-stage-content');
          const bg = document.querySelector('.hero-stage-bg');
          const heroSec = document.getElementById('cinematic-hero-section');
          if (content && heroSec) {
            const scrollY = window.scrollY || window.pageYOffset || 0;
            if (scrollY < 700) {
              const translateY = scrollY * 0.32;
              const opacity = Math.max(0, 1 - (scrollY / 520));
              content.style.transform = `translateY(${translateY}px)`;
              content.style.opacity = opacity;
              if (bg) {
                bg.style.transform = `translateY(${translateY * 0.45}px) scale(${1 + scrollY * 0.00025})`;
              }
            } else {
              content.style.transform = 'translateY(0)';
              content.style.opacity = '1';
              if (bg) bg.style.transform = 'none';
            }
          }
          ticking = false;
        });
        ticking = true;
      }
    }, { passive: true });
  }

  renderMustReadSection() {
    const portraitContainer = document.getElementById('must-read-portrait');
    const editorialContainer = document.getElementById('must-read-editorial');
    const tabItemsContainer = document.getElementById('must-read-tab-items');
    if (!portraitContainer || !editorialContainer || !tabItemsContainer) return;

    const t = i18n[this.currentLang] || i18n.si;
    const pool = this.articles;
    if (pool.length < 8) return;

    // Pick distinct articles for MUST READ
    const portraitStory = pool[6] || pool[1];
    const editorialStory = pool[7] || pool[2];

    // Col 1: Portrait Story Card
    portraitContainer.innerHTML = `
      <div class="must-read-portrait-card" data-art-id="${portraitStory.id}">
        <div class="portrait-card-bg" style="background-image: url('${portraitStory.imageUrl}');"></div>
        <div class="portrait-card-gradient"></div>
        <div class="portrait-card-content">
          <span class="portrait-badge">${t.categories[portraitStory.category] || portraitStory.category}</span>
          <h2 class="portrait-title">${portraitStory.title[this.currentLang]}</h2>
          <div class="portrait-meta-row">
            <span>📅 ${this.formatPublishedDate(portraitStory)}</span>
            <span class="portrait-read-more">කියවන්න →</span>
          </div>
        </div>
      </div>
    `;

    portraitContainer.querySelector('.must-read-portrait-card').addEventListener('click', () => {
      this.openArticle(portraitStory.id);
    });

    // Col 2: Editorial Story Card
    editorialContainer.innerHTML = `
      <div class="must-read-editorial-card" data-art-id="${editorialStory.id}">
        <div class="editorial-card-media">
          <img src="${editorialStory.imageUrl}" alt="${editorialStory.title[this.currentLang]}" onerror="this.src='/assets/images/placeholder.jpg'">
        </div>
        <div class="editorial-card-body">
          <div class="editorial-meta-tag">${t.categories[editorialStory.category] || editorialStory.category}</div>
          <h3 class="editorial-card-title">${editorialStory.title[this.currentLang]}</h3>
          <p class="editorial-card-excerpt">${editorialStory.summary[this.currentLang]}</p>
          <div class="editorial-footer-row">
            <span>📅 ${this.formatPublishedDate(editorialStory)}</span>
            <span class="editorial-read-link">සම්පූර්ණ පුවත →</span>
          </div>
        </div>
      </div>
    `;

    editorialContainer.querySelector('.must-read-editorial-card').addEventListener('click', () => {
      this.openArticle(editorialStory.id);
    });

    // Col 3: Tabbed News Items (Popular / New / Trendy)
    this.renderMustReadTabItems();

    // Tab buttons event listeners
    document.querySelectorAll('.must-tab-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        document.querySelectorAll('.must-tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.mustReadTab = btn.getAttribute('data-tab');
        this.renderMustReadTabItems();
      });
    });
  }

  renderMustReadTabItems() {
    const tabItemsContainer = document.getElementById('must-read-tab-items');
    if (!tabItemsContainer) return;

    const t = i18n[this.currentLang] || i18n.si;
    let tabArticles = [];

    if (this.mustReadTab === 'popular') {
      tabArticles = [...this.articles].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 3);
    } else if (this.mustReadTab === 'trendy') {
      tabArticles = this.articles.filter(a => a.category === 'Entertainment' || a.category === 'Gossip Live' || a.category === 'News Highlights').slice(0, 3);
      if (tabArticles.length < 3) tabArticles = this.articles.slice(10, 13);
    } else {
      // New
      tabArticles = this.articles.slice(8, 11);
    }

    tabItemsContainer.innerHTML = tabArticles.map(art => `
      <div class="must-read-compact-row" data-art-id="${art.id}">
        <div class="compact-row-body">
          <div class="compact-cat-time">
            <span class="compact-cat">${t.categories[art.category] || art.category}</span>
            <span class="compact-dot">•</span>
            <span class="compact-time">📅 ${this.formatPublishedDate(art)}</span>
          </div>
          <h4 class="compact-row-title">${art.title[this.currentLang]}</h4>
        </div>
        <div class="compact-row-thumb">
          <img src="${art.imageUrl}" alt="${art.title[this.currentLang]}" onerror="this.src='/assets/images/placeholder.jpg'">
        </div>
      </div>
    `).join('');

    tabItemsContainer.querySelectorAll('.must-read-compact-row').forEach(row => {
      row.addEventListener('click', () => {
        const id = row.getAttribute('data-art-id');
        this.openArticle(id);
      });
    });
  }

  renderVideoSection() {
    const playlistContainer = document.getElementById('video-playlist-container');
    const playerIframe = document.getElementById('youtube-embed-player');
    const activeTitleEl = document.getElementById('video-active-title');
    const watchLinkEl = document.getElementById('watch-on-yt-link');
    const activeCatEl = document.getElementById('video-active-cat');
    const activeDurationEl = document.getElementById('video-active-duration');
    const activeDateEl = document.getElementById('video-active-date');
    const counterEl = document.getElementById('v-playlist-counter');
    const copyLinkBtn = document.getElementById('v-copy-link-btn');
    const copyLinkText = document.getElementById('v-copy-btn-text');
    const whatsappBtn = document.getElementById('v-share-whatsapp-btn');
    const filterTabsContainer = document.getElementById('video-cat-filter-tabs');

    if (!playlistContainer || !playerIframe) return;

    if (!this.activeVideoId || !this.videos.some(v => v.id === this.activeVideoId)) {
      this.activeVideoId = this.videos[0]?.id || 'AeH2wN12wfY';
    }

    if (!this.activeVideoCategory) {
      this.activeVideoCategory = 'All';
    }

    // Filter videos based on category tab
    const filteredVideos = (this.activeVideoCategory === 'All')
      ? this.videos
      : this.videos.filter(v => v.category === this.activeVideoCategory);

    if (counterEl) {
      counterEl.textContent = `${filteredVideos.length} වාර්තා`;
    }

    // Update active video metadata & ensure main iframe always shows the active/newest video
    const activeVideo = this.videos.find(v => v.id === this.activeVideoId) || this.videos[0];
    if (activeVideo) {
      if (playerIframe && !playerIframe.src.includes(activeVideo.id)) {
        playerIframe.src = `https://www.youtube.com/embed/${activeVideo.id}?rel=0&enablejsapi=1`;
        playerIframe.title = activeVideo.title || 'Lanka Live Video';
      }
      if (activeTitleEl) activeTitleEl.textContent = activeVideo.title;
      if (activeCatEl) activeCatEl.textContent = activeVideo.category || 'පුවත්';
      if (activeDurationEl) activeDurationEl.textContent = `⏱️ ${activeVideo.duration || '03:30'}`;
      if (activeDateEl) activeDateEl.textContent = `📅 ${activeVideo.date || ''}`;
      if (watchLinkEl) watchLinkEl.href = `https://www.youtube.com/watch?v=${activeVideo.id}`;
    }

    // Render playlist items
    playlistContainer.innerHTML = filteredVideos.map(video => {
      const isActive = video.id === this.activeVideoId;
      return `
        <div class="playlist-item-card ${isActive ? 'active' : ''}" data-video-id="${video.id}">
          <div class="playlist-thumb-wrap">
            <img src="${video.thumbnail}" alt="${video.title}" loading="lazy" onerror="this.src='/assets/images/placeholder.jpg'">
            <span class="playlist-thumb-duration">${video.duration || '03:30'}</span>
            <span class="playlist-play-icon">▶</span>
          </div>
          <div class="playlist-item-details">
            <div class="playlist-item-meta">
              <span class="playlist-item-cat">${video.category || 'පුවත්'}</span>
              ${isActive ? '<span class="playlist-active-indicator">● ධාවනය වේ</span>' : ''}
            </div>
            <div class="playlist-item-title" title="${video.title}">${video.title}</div>
            <div class="playlist-item-date">${video.date || ''}</div>
          </div>
        </div>
      `;
    }).join('');

    // Attach click events on playlist items
    playlistContainer.querySelectorAll('.playlist-item-card').forEach(card => {
      card.addEventListener('click', () => {
        const videoId = card.getAttribute('data-video-id');
        const selectedVideo = this.videos.find(v => v.id === videoId);
        if (selectedVideo) {
          this.activeVideoId = videoId;
          playerIframe.src = `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`;
          if (activeTitleEl) activeTitleEl.textContent = selectedVideo.title;
          if (activeCatEl) activeCatEl.textContent = selectedVideo.category || 'පුවත්';
          if (activeDurationEl) activeDurationEl.textContent = `⏱️ ${selectedVideo.duration || '03:30'}`;
          if (activeDateEl) activeDateEl.textContent = `📅 ${selectedVideo.date || ''}`;
          if (watchLinkEl) watchLinkEl.href = `https://www.youtube.com/watch?v=${videoId}`;

          playlistContainer.querySelectorAll('.playlist-item-card').forEach(c => {
            const isCActive = c.getAttribute('data-video-id') === videoId;
            c.classList.toggle('active', isCActive);
            const ind = c.querySelector('.playlist-active-indicator');
            if (isCActive) {
              if (!ind) {
                const meta = c.querySelector('.playlist-item-meta');
                if (meta) meta.insertAdjacentHTML('beforeend', '<span class="playlist-active-indicator">● ධාවනය වේ</span>');
              }
            } else if (ind) {
              ind.remove();
            }
          });
        }
      });
    });

    // Category Filter Tabs
    if (filterTabsContainer && !filterTabsContainer.dataset.bound) {
      filterTabsContainer.dataset.bound = 'true';
      filterTabsContainer.querySelectorAll('.v-tab').forEach(tab => {
        tab.addEventListener('click', () => {
          filterTabsContainer.querySelectorAll('.v-tab').forEach(t => t.classList.remove('active'));
          tab.classList.add('active');
          this.activeVideoCategory = tab.getAttribute('data-vcat');
          this.renderVideoSection();
        });
      });
    }

    // Copy link button
    if (copyLinkBtn && !copyLinkBtn.dataset.bound) {
      copyLinkBtn.dataset.bound = 'true';
      copyLinkBtn.addEventListener('click', () => {
        const ytUrl = `https://www.youtube.com/watch?v=${this.activeVideoId}`;
        navigator.clipboard.writeText(ytUrl).then(() => {
          if (copyLinkText) copyLinkText.textContent = '✓ Copied!';
          setTimeout(() => {
            if (copyLinkText) copyLinkText.textContent = '📋 Copy Link';
          }, 2000);
        });
      });
    }

    // WhatsApp share button
    if (whatsappBtn && !whatsappBtn.dataset.bound) {
      whatsappBtn.dataset.bound = 'true';
      whatsappBtn.addEventListener('click', () => {
        const selectedVideo = this.videos.find(v => v.id === this.activeVideoId) || this.videos[0];
        const title = selectedVideo ? selectedVideo.title : 'Lanka Live Video';
        const ytUrl = `https://www.youtube.com/watch?v=${this.activeVideoId}`;
        const shareUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(title + ' - Lanka Live: ' + ytUrl)}`;
        window.open(shareUrl, '_blank');
      });
    }
  }

  renderVideoPlaylist() {
    this.renderVideoSection();
  }

  renderPoliticsShelf() {
    const container = document.getElementById('politics-shelf-grid');
    if (!container) return;
    const t = i18n[this.currentLang];

    const polStories = this.articles.filter(a => a.category === 'Political News').slice(0, 4);

    container.innerHTML = polStories.map(item => `
      <div class="politics-card" data-art-id="${item.id}">
        <div class="politics-card-img">
          <img src="${item.imageUrl}" alt="${item.title[this.currentLang]}" loading="lazy">
        </div>
        <div class="politics-card-body">
          <h4 class="politics-card-title">${item.title[this.currentLang]}</h4>
          <div class="politics-card-footer">
            <span>📅 ${this.formatPublishedDate(item)}</span>
          </div>
        </div>
      </div>
    `).join('');

    container.querySelectorAll('.politics-card').forEach(card => {
      card.addEventListener('click', () => {
        const id = card.getAttribute('data-art-id');
        this.openArticle(id);
      });
    });
  }

  renderBusinessShelf() {
    const container = document.getElementById('business-shelf-grid');
    if (!container) return;
    const t = i18n[this.currentLang];

    const busStories = this.articles.filter(a => a.category === 'Business Live').slice(0, 3);

    container.innerHTML = busStories.map(item => `
      <div class="business-feature-card" data-art-id="${item.id}">
        <div class="business-feature-img">
          <img src="${item.imageUrl}" alt="${item.title[this.currentLang]}" loading="lazy">
        </div>
        <div class="business-feature-body">
          <div class="pulse-cat">${t.categories[item.category] || item.category}</div>
          <h4 class="business-feature-title">${item.title[this.currentLang]}</h4>
          <p class="business-feature-desc">${item.summary[this.currentLang]}</p>
          <div class="meta-flex-row">
            <span>📅 ${this.formatPublishedDate(item)}</span>
          </div>
        </div>
      </div>
    `).join('');

    container.querySelectorAll('[data-art-id]').forEach(card => {
      card.addEventListener('click', () => {
        const id = card.getAttribute('data-art-id');
        this.openArticle(id);
      });
    });
  }

  renderDualShelves() {
    const sportsContainer = document.getElementById('sports-shelf-list');
    const cultureContainer = document.getElementById('culture-shelf-list');
    if (!sportsContainer || !cultureContainer) return;
    const t = i18n[this.currentLang];

    const sportsItems = this.articles.filter(a => a.category === 'Sports Live').slice(0, 3);
    sportsContainer.innerHTML = sportsItems.map(item => `
      <div class="standard-news-card" data-art-id="${item.id}">
        <div class="standard-news-thumb">
          <img src="${item.imageUrl}" alt="${item.title[this.currentLang]}" loading="lazy">
        </div>
        <div class="standard-news-body">
          <h4 class="standard-news-title">${item.title[this.currentLang]}</h4>
          <div class="standard-news-date">📅 ${this.formatPublishedDate(item)}</div>
        </div>
      </div>
    `).join('');

    sportsContainer.querySelectorAll('.standard-news-card').forEach(card => {
      card.addEventListener('click', () => {
        const id = card.getAttribute('data-art-id');
        this.openArticle(id);
      });
    });

    const cultureItems = this.articles.filter(a => a.category === 'Entertainment' || a.category === 'Gossip Live').slice(0, 3);
    cultureContainer.innerHTML = cultureItems.map(item => `
      <div class="standard-news-card" data-art-id="${item.id}">
        <div class="standard-news-thumb">
          <img src="${item.imageUrl}" alt="${item.title[this.currentLang]}" loading="lazy">
        </div>
        <div class="standard-news-body">
          <h4 class="standard-news-title">${item.title[this.currentLang]}</h4>
          <div class="standard-news-date">📅 ${this.formatPublishedDate(item)}</div>
        </div>
      </div>
    `).join('');

    cultureContainer.querySelectorAll('.standard-news-card').forEach(card => {
      card.addEventListener('click', () => {
        const id = card.getAttribute('data-art-id');
        this.openArticle(id);
      });
    });
  }

  getFilteredArchiveList() {
    let list = this.articles;
    if (this.currentCategory !== 'All') {
      list = list.filter(a => a.category === this.currentCategory);
    }
    if (this.searchQuery) {
      list = list.filter(a => {
        const title = (a.title && (a.title[this.currentLang] || a.title.si || '')).toLowerCase();
        const summary = (a.summary && (a.summary[this.currentLang] || a.summary.si || '')).toLowerCase();
        return title.includes(this.searchQuery) || summary.includes(this.searchQuery);
      });
    }
    return list;
  }

  goToArchivePage(page) {
    const list = this.getFilteredArchiveList();
    const totalPages = Math.max(1, Math.ceil(list.length / this.itemsPerPage));
    const target = Math.max(1, Math.min(page, totalPages));
    if (target === this.archivePage) return;
    this.archivePage = target;
    this.renderArchiveGrid();

    const archiveSection = document.getElementById('archive-section');
    if (archiveSection) {
      const topOffset = archiveSection.getBoundingClientRect().top + window.scrollY - 130;
      window.scrollTo({ top: Math.max(0, topOffset), behavior: 'smooth' });
    }
  }

  generatePageNumbers(current, total) {
    if (total <= 1) return `<button class="page-num-btn active" data-page="1">1</button>`;

    const pages = [];
    pages.push(1);

    const delta = 2;
    let left = Math.max(2, current - delta);
    let right = Math.min(total - 1, current + delta);

    if (left > 2) pages.push('...');
    for (let i = left; i <= right; i++) pages.push(i);
    if (right < total - 1) pages.push('...');

    if (total > 1) pages.push(total);

    return pages.map(p => {
      if (p === '...') return `<span class="page-num-ellipsis">…</span>`;
      const isActive = p === current;
      return `<button class="page-num-btn ${isActive ? 'active' : ''}" data-page="${p}">${p}</button>`;
    }).join('');
  }

  renderArchiveGrid() {
    const grid = document.getElementById('archive-cards-grid');
    const badge = document.getElementById('archive-count-indicator');
    const paginationWrap = document.getElementById('archive-load-more-wrap');
    const sectionTitle = document.querySelector('#archive-section .section-head-title span:last-child');
    const sectionSubtitle = document.querySelector('#archive-section p');
    if (!grid) return;
    const t = i18n[this.currentLang];

    const list = this.getFilteredArchiveList();
    const totalPages = Math.max(1, Math.ceil(list.length / this.itemsPerPage));
    if (this.archivePage > totalPages) this.archivePage = totalPages;
    if (this.archivePage < 1) this.archivePage = 1;

    const startIndex = (this.archivePage - 1) * this.itemsPerPage;
    const endIndex = Math.min(startIndex + this.itemsPerPage, list.length);
    const visibleItems = list.slice(startIndex, endIndex);

    if (badge) {
      badge.textContent = `${list.length.toLocaleString()} Articles (Page ${this.archivePage}/${totalPages})`;
    }

    if (sectionTitle) {
      sectionTitle.textContent = this.currentCategory === 'All' ? 
        t.allArticlesSection : 
        (t.categories[this.currentCategory] || this.currentCategory);
    }
    if (sectionSubtitle) {
      sectionSubtitle.textContent = this.currentCategory === 'All' ? 
        t.allArticlesSubtitle : 
        `${t.categories[this.currentCategory] || this.currentCategory} — ${list.length.toLocaleString()} Articles`;
    }

    if (list.length === 0) {
      grid.innerHTML = `
        <div style="grid-column: 1 / -1; padding: 48px 0; text-align: center; color: var(--color-text-muted);">
          <h3>${t.noResultsFound}</h3>
        </div>
      `;
      if (paginationWrap) paginationWrap.innerHTML = '';
      return;
    }

    grid.innerHTML = visibleItems.map(item => `
      <article class="archive-card ${item.isBreaking && item.isAdminBreaking ? 'is-breaking-card' : ''}" data-art-id="${item.id}">
        <div class="archive-card-thumb">
          <img src="${item.imageUrl}" alt="${item.title[this.currentLang]}" loading="lazy" onerror="this.src='/assets/images/placeholder.jpg'">
          ${item.isBreaking && item.isAdminBreaking ? `<span class="card-breaking-corner-pill"><span class="breaking-radar-dot"></span> BREAKING</span>` : ''}
        </div>
        <div class="archive-card-body">
          <div class="archive-card-cat">${t.categories[item.category] || item.category}</div>
          <h4 class="archive-card-title">${item.title[this.currentLang]}</h4>
          <p class="archive-card-desc">${item.summary[this.currentLang]}</p>
          <div class="archive-card-meta">
            <span>📅 ${this.formatPublishedDate(item)}</span>
          </div>
        </div>
      </article>
    `).join('');

    grid.querySelectorAll('.archive-card').forEach(card => {
      card.addEventListener('click', () => {
        const id = card.getAttribute('data-art-id');
        this.openArticle(id);
      });
    });

    if (paginationWrap) {
      paginationWrap.innerHTML = `
        <div class="archive-pagination-container">
          <div class="pagination-info">
            <span>${t.paginationShowing || 'Showing'} <strong>${startIndex + 1}–${endIndex}</strong> ${t.paginationOf || 'of'} <strong>${list.length.toLocaleString()}</strong> ${t.allArticlesSection || 'Articles'}</span>
            <span class="pagination-badge-pill">${t.paginationPage || 'Page'} ${this.archivePage} / ${totalPages}</span>
          </div>

          <div class="pagination-controls-row">
            <button class="page-nav-btn page-first-btn" data-page="1" ${this.archivePage === 1 ? 'disabled' : ''} title="${t.paginationFirst || '« First'}">
              ${t.paginationFirst || '« First'}
            </button>
            <button class="page-nav-btn page-prev-btn" data-page="${this.archivePage - 1}" ${this.archivePage === 1 ? 'disabled' : ''} title="${t.paginationPrev || '‹ Prev'}">
              ${t.paginationPrev || '‹ Prev'}
            </button>

            <div class="page-numbers-group">
              ${this.generatePageNumbers(this.archivePage, totalPages)}
            </div>

            <button class="page-nav-btn page-next-btn" data-page="${this.archivePage + 1}" ${this.archivePage === totalPages ? 'disabled' : ''} title="${t.paginationNext || 'Next ›'}">
              ${t.paginationNext || 'Next ›'}
            </button>
            <button class="page-nav-btn page-last-btn" data-page="${totalPages}" ${this.archivePage === totalPages ? 'disabled' : ''} title="${t.paginationLast || 'Last »'}">
              ${t.paginationLast || 'Last »'}
            </button>
          </div>

          <div class="pagination-jump-box">
            <label for="pagination-jump-input">${t.paginationGoTo || 'Go to page'}:</label>
            <input type="number" id="pagination-jump-input" min="1" max="${totalPages}" value="${this.archivePage}">
            <span style="color: var(--color-text-muted); font-size: 0.8125rem;">/ ${totalPages}</span>
            <button id="pagination-jump-btn" class="page-jump-go-btn">${t.paginationGo || 'Go'}</button>
          </div>
        </div>
      `;

      paginationWrap.querySelectorAll('button[data-page]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const p = parseInt(e.currentTarget.getAttribute('data-page'), 10);
          if (p && !isNaN(p)) {
            this.goToArchivePage(p);
          }
        });
      });

      const jumpInput = document.getElementById('pagination-jump-input');
      const jumpBtn = document.getElementById('pagination-jump-btn');

      const executeJump = () => {
        if (!jumpInput) return;
        const val = parseInt(jumpInput.value, 10);
        if (val && !isNaN(val)) {
          this.goToArchivePage(val);
        }
      };

      if (jumpBtn) jumpBtn.addEventListener('click', executeJump);
      if (jumpInput) {
        jumpInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            executeJump();
          }
        });
      }
    }
  }

  renderBottomTicker() {
    const rail = document.getElementById('ticker-rail');
    const badge = document.getElementById('ticker-title-badge-text');
    const bar = document.getElementById('bottom-ticker-bar');
    if (!rail) return;

    const tickerConfig = firebaseService.getLocalTickerSettings();
    const t = i18n[this.currentLang];

    if (tickerConfig && tickerConfig.enabled === false) {
      if (bar) bar.style.display = 'none';
      return;
    } else {
      if (bar) bar.style.display = 'flex';
    }

    if (badge) {
      badge.textContent = (tickerConfig && tickerConfig.badgeText) ? tickerConfig.badgeText : t.breakingNews;
    }

    if (rail && tickerConfig && tickerConfig.speed) {
      rail.style.animationDuration = tickerConfig.speed;
    }

    let items = [];
    const majorEvent = firebaseService.getLocalBreakingEvent();
    if (majorEvent && majorEvent.isActive && majorEvent.title) {
      items.push({
        id: majorEvent.articleId || '',
        title: majorEvent.title,
        isBreaking: true
      });
    }

    if (tickerConfig && tickerConfig.mode === 'custom' && Array.isArray(tickerConfig.customItems) && tickerConfig.customItems.length > 0) {
      items.push(...tickerConfig.customItems.map(item => ({
        id: item.artId || '',
        title: item.text,
        isBreaking: false
      })));
    } else {
      const breakingFirst = this.articles.filter(a => a.isBreaking && a.isAdminBreaking);
      const regularNext = this.articles.filter(a => !(a.isBreaking && a.isAdminBreaking)).slice(0, 14);
      const ordered = [...breakingFirst, ...regularNext].slice(0, 16);
      items.push(...ordered.map(art => ({
        id: art.id,
        title: (art.title && (art.title[this.currentLang] || art.title.si)) || '',
        isBreaking: !!(art.isBreaking && art.isAdminBreaking)
      })));
    }

    let html = '';
    for (let loop = 0; loop < 2; loop++) {
      items.forEach(item => {
        html += `
          <a href="#" class="ticker-link-item ${item.isBreaking ? 'ticker-item-breaking' : ''}" ${item.id ? `data-art-id="${item.id}"` : ''}>
            ${item.isBreaking
              ? `<span class="ticker-breaking-chip">BREAKING</span>`
              : `<span class="ticker-bullet">●</span>`
            }
            <span>${item.title}</span>
          </a>
        `;
      });
    }

    rail.innerHTML = html;

    rail.querySelectorAll('.ticker-link-item[data-art-id]').forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        const id = e.currentTarget.getAttribute('data-art-id');
        if (id) {
          this.openArticle(id);
        }
      });
    });
  }

  openArticle(id) {
    this.currentArticleId = id;
    const url = new URL(window.location);
    url.searchParams.set('id', id);
    window.history.pushState({}, '', url);

    document.body.classList.add('article-mode-active');
    this.renderReaderView(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  renderReaderView(id) {
    const viewContainer = document.getElementById('article-reader-container');
    if (!viewContainer) return;
    const t = i18n[this.currentLang];
    const art = this.articles.find(a => a.id === id) || this.articles[0];
    const curIdx = this.articles.findIndex(a => a.id === art.id);
    const prevArt = this.articles[curIdx - 1] || null;
    const nextArt = this.articles[curIdx + 1] || null;
    const related = this.articles.filter(a => a.category === art.category && a.id !== art.id).slice(0, 4);
    const mainNews = this.articles.filter(a => a.id !== art.id).slice(0, 4);
    const famousNews = this.articles.filter(a => a.id !== art.id && !mainNews.some(m => m.id === a.id)).slice(0, 4);

    const shareUrl = encodeURIComponent(window.location.href);
    const titleText = (art.title && (art.title[this.currentLang] || art.title.si || art.title.en)) || '';
    const shareTitle = encodeURIComponent(titleText);

    // Extract paragraphs safely whether content is array, string, or fallback to summary
    let rawContent = (art.content && art.content[this.currentLang]) || (art.summary && art.summary[this.currentLang]) || '';
    let paragraphs = [];
    if (Array.isArray(rawContent)) {
      paragraphs = rawContent;
    } else if (typeof rawContent === 'string' && rawContent.trim()) {
      paragraphs = rawContent.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
    }
    if (paragraphs.length === 0) {
      paragraphs = [(art.summary && art.summary[this.currentLang]) || titleText];
    }

    const prevTitle = prevArt ? ((prevArt.title && (prevArt.title[this.currentLang] || prevArt.title.si)) || '') : '';
    const nextTitle = nextArt ? ((nextArt.title && (nextArt.title[this.currentLang] || nextArt.title.si)) || '') : '';

    viewContainer.innerHTML = `
      <div class="container reader-container-wrap">
        <!-- Breadcrumbs -->
        <nav class="reader-breadcrumbs">
          <a href="#" id="reader-home-link">🏠 ${t.home}</a>
          <span>›</span>
          <a href="#" id="reader-category-link">${t.categories[art.category] || art.category}</a>
          <span>›</span>
          <span class="reader-breadcrumb-current">${art.id}</span>
        </nav>

        <!-- Main Clicked Article (Full Focused Reading Canvas - No Right Sidebar Gap) -->
        <article class="reader-main" id="reader-main-article">
          <!-- Reader Spotlight Focus Header -->
          <div class="reader-spotlight-ribbon">
            <span class="spotlight-tag">
              <span class="spotlight-dot">●</span> 
              <span>${t.focusTag || 'විශේෂ පුවත් වාර්තාව'}</span>
            </span>
            <span class="spotlight-verified">✓ ${t.verifiedStory || 'සත්‍යාපිත වාර්තාව'}</span>
          </div>

          <div class="reader-cat-tag-wrap">
            <span class="reader-cat-tag">${t.categories[art.category] || art.category}</span>
          </div>

          <h1 class="reader-headline">${titleText}</h1>

          <!-- Toolbar -->
          <div class="reader-toolbar">
            <div class="reader-author-box">
              <div class="reader-author-avatar">LL</div>
              <div>
                <div class="reader-author-name">${t.authorName}</div>
                <div class="reader-publish-date">📅 ${this.formatPublishedDate(art)}</div>
              </div>
            </div>

            <div class="reader-share-actions">
              <a href="https://api.whatsapp.com/send?text=${shareTitle}%20${shareUrl}" target="_blank" rel="noopener noreferrer" class="reader-share-btn share-whatsapp">
                <span>WhatsApp</span>
              </a>
              <a href="https://www.facebook.com/sharer/sharer.php?u=${shareUrl}" target="_blank" rel="noopener noreferrer" class="reader-share-btn share-facebook">
                <span>Facebook</span>
              </a>
              <a href="https://twitter.com/intent/tweet?text=${shareTitle}&url=${shareUrl}" target="_blank" rel="noopener noreferrer" class="reader-share-btn share-x">
                <span>X</span>
              </a>
              <button class="reader-share-btn share-copy" id="reader-copy-btn">
                <span id="reader-copy-text">📋 ${t.copyUrl}</span>
              </button>
            </div>
          </div>

          <!-- Hero Image with Caption -->
          <figure class="reader-hero-figure">
            <img src="${art.imageUrl}" alt="${titleText}" onerror="this.src='/assets/images/placeholder.jpg'">
            <figcaption class="reader-caption">
              📷 Lanka Live Visual Journalism | පළ කළ දිනය: ${this.formatPublishedDate(art)}
            </figcaption>
          </figure>

          <!-- Paragraphs -->
          <div class="reader-paragraphs" id="reader-paragraphs-body">
            ${paragraphs.map(p => `<p>${p}</p>`).join('')}
          </div>

          <!-- Preserved Editorial Ethics & Right of Reply Box -->
          <div class="reader-ethics-panel">
            <strong>${t.editorialNoticeTitle}</strong>
            <p>${t.editorialNoticeText}</p>
            <p style="margin-top: 8px;">
              Email: <a href="mailto:hello@lankalive.lk" style="color: var(--color-crimson); font-weight: 800;">hello@lankalive.lk</a> | Tel: +94 11 268 9441
            </p>
          </div>

          <!-- Prev / Next Navigation -->
          <div class="reader-nav-duo">
            ${prevArt ? `
              <div class="reader-nav-box" id="reader-prev-btn">
                <div class="reader-nav-label">← ${t.prevStory}</div>
                <div class="reader-nav-title">${prevTitle}</div>
              </div>
            ` : '<div></div>'}

            ${nextArt ? `
              <div class="reader-nav-box" id="reader-next-btn" style="text-align: right;">
                <div class="reader-nav-label">${t.nextStory} →</div>
                <div class="reader-nav-title">${nextTitle}</div>
              </div>
            ` : '<div></div>'}
          </div>
        </article>

        <!-- All Other Sections Positioned Directly Below The Main Clicked Article -->
        <div class="reader-discovery-wrap">
          <!-- 1. Related Stories (මේ පිළිබඳ තවත් පුවත්) -->
          ${related.length > 0 ? `
            <section class="reader-discovery-shelf">
              <div class="reader-shelf-head">
                <h3 class="reader-shelf-title">
                  <span class="section-bar-pill"></span>
                  <span>${t.relatedStories} (${t.categories[art.category] || art.category})</span>
                </h3>
              </div>
              <div class="reader-shelf-grid-4">
                ${related.map(item => {
                  const itemTitle = (item.title && (item.title[this.currentLang] || item.title.si)) || '';
                  return `
                    <div class="reader-shelf-card" data-art-id="${item.id}">
                      <div class="reader-shelf-thumb">
                        <img src="${item.imageUrl}" alt="${itemTitle}" loading="lazy" onerror="this.src='/assets/images/placeholder.jpg'">
                        <span class="reader-shelf-cat">${t.categories[item.category] || item.category}</span>
                      </div>
                      <div class="reader-shelf-body">
                        <h4 class="reader-shelf-card-title">${itemTitle}</h4>
                        <div class="reader-shelf-meta">
                          <span>📅 ${this.formatPublishedDate(item)}</span>
                        </div>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </section>
          ` : ''}

          <!-- 2. Main News (ප්‍රධාන පුවත්) -->
          <section class="reader-discovery-shelf">
            <div class="reader-shelf-head">
              <h3 class="reader-shelf-title">
                <span class="beacon-dot"></span>
                <span>${t.topStories} (ප්‍රධාන පුවත්)</span>
              </h3>
            </div>
            <div class="reader-shelf-grid-4">
              ${mainNews.map(item => {
                const itemTitle = (item.title && (item.title[this.currentLang] || item.title.si)) || '';
                return `
                  <div class="reader-shelf-card" data-art-id="${item.id}">
                    <div class="reader-shelf-thumb">
                      <img src="${item.imageUrl}" alt="${itemTitle}" loading="lazy" onerror="this.src='/assets/images/placeholder.jpg'">
                      <span class="reader-shelf-cat">${t.categories[item.category] || item.category}</span>
                    </div>
                    <div class="reader-shelf-body">
                      <h4 class="reader-shelf-card-title">${itemTitle}</h4>
                      <div class="reader-shelf-meta">
                        <span>📅 ${this.formatPublishedDate(item)}</span>
                      </div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </section>

          <!-- 3. Famous / Trending News (ජනප්‍රිය පුවත්) -->
          <section class="reader-discovery-shelf">
            <div class="reader-shelf-head">
              <h3 class="reader-shelf-title">
                <span class="gold-dot"></span>
                <span>${t.trending} (ජනප්‍රිය පුවත්)</span>
              </h3>
            </div>
            <div class="reader-shelf-grid-4">
              ${famousNews.map((item, idx) => {
                const itemTitle = (item.title && (item.title[this.currentLang] || item.title.si)) || '';
                return `
                  <div class="reader-shelf-card" data-art-id="${item.id}">
                    <div class="reader-shelf-thumb">
                      <img src="${item.imageUrl}" alt="${itemTitle}" loading="lazy" onerror="this.src='/assets/images/placeholder.jpg'">
                      <span class="reader-shelf-rank">0${idx + 1}</span>
                      <span class="reader-shelf-cat">${t.categories[item.category] || item.category}</span>
                    </div>
                    <div class="reader-shelf-body">
                      <h4 class="reader-shelf-card-title">${itemTitle}</h4>
                      <div class="reader-shelf-meta">
                        <span>📅 ${this.formatPublishedDate(item)}</span>
                      </div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </section>
        </div>
      </div>
    `;

    // Safeguard: Ensure no font modifier controls exist anywhere in the DOM
    document.querySelectorAll('.reader-font-controls, .reader-font-btn, #reader-font-inc, #reader-font-dec').forEach(el => el.remove());

    document.getElementById('reader-home-link').addEventListener('click', (e) => {
      e.preventDefault();
      this.closeArticle();
    });

    document.getElementById('reader-category-link').addEventListener('click', (e) => {
      e.preventDefault();
      this.setCategory(art.category);
    });

    const copyBtn = document.getElementById('reader-copy-btn');
    const copyText = document.getElementById('reader-copy-text');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(window.location.href).then(() => {
          copyText.textContent = `✓ ${t.urlCopied}`;
          setTimeout(() => {
            copyText.textContent = `📋 ${t.copyUrl}`;
          }, 2000);
        });
      });
    }

    const prevBtn = document.getElementById('reader-prev-btn');
    if (prevBtn && prevArt) prevBtn.addEventListener('click', () => this.openArticle(prevArt.id));
    const nextBtn = document.getElementById('reader-next-btn');
    if (nextBtn && nextArt) nextBtn.addEventListener('click', () => this.openArticle(nextArt.id));

    viewContainer.querySelectorAll('[data-art-id]').forEach(item => {
      item.addEventListener('click', () => {
        const id = item.getAttribute('data-art-id');
        this.openArticle(id);
      });
    });
  }

  initMobileNavigation() {
    const drawerToggleBtn = document.getElementById('mobile-drawer-toggle-btn');
    const overlay = document.getElementById('mobile-drawer-overlay');
    const closeBtn = document.getElementById('drawer-close-btn');

    const openDrawer = () => {
      document.body.classList.add('mobile-drawer-open');
    };

    const closeDrawer = () => {
      document.body.classList.remove('mobile-drawer-open');
    };

    if (drawerToggleBtn) drawerToggleBtn.addEventListener('click', openDrawer);
    if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
    if (overlay) overlay.addEventListener('click', closeDrawer);

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.body.classList.contains('mobile-drawer-open')) {
        closeDrawer();
      }
    });

    // Drawer Category links
    document.querySelectorAll('.drawer-nav-link').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const cat = e.currentTarget.getAttribute('data-category');
        this.setCategory(cat);
        closeDrawer();
      });
    });

    // Mobile Search Toggle
    const searchToggleBtn = document.getElementById('mobile-search-toggle-btn');
    const searchWrap = document.getElementById('mobile-dropdown-search-wrap');
    const mobileSearchInput = document.getElementById('mobile-search-input');
    const mobileSearchClear = document.getElementById('mobile-search-clear-btn');

    if (searchToggleBtn && searchWrap) {
      searchToggleBtn.addEventListener('click', () => {
        const isOpen = searchWrap.classList.toggle('active');
        if (isOpen && mobileSearchInput) {
          setTimeout(() => mobileSearchInput.focus(), 150);
        }
      });
    }

    if (mobileSearchInput) {
      mobileSearchInput.addEventListener('input', (e) => {
        this.searchQuery = e.target.value.trim().toLowerCase();
        this.archivePage = 1;
        this.renderArchiveGrid();
        if (this.searchQuery.length > 1) {
          const archiveSection = document.getElementById('archive-section');
          if (archiveSection) {
            archiveSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }
      });
    }

    if (mobileSearchClear && mobileSearchInput && searchWrap) {
      mobileSearchClear.addEventListener('click', () => {
        mobileSearchInput.value = '';
        this.searchQuery = '';
        this.renderArchiveGrid();
        searchWrap.classList.remove('active');
      });
    }
  }

  initMobileAlerts() {
    const openBtns = document.querySelectorAll('#open-mobile-alerts-btn, #mobile-bell-alerts-btn, #drawer-open-alerts-btn');
    const modal = document.getElementById('mobile-alerts-modal');
    const backdrop = document.getElementById('alerts-modal-backdrop');
    const closeBtn = document.getElementById('alerts-modal-close');
    const pushBtn = document.getElementById('alerts-enable-push-btn');
    const pushBtnText = document.getElementById('alerts-push-btn-text');
    const pushStatus = document.getElementById('alerts-push-status-msg');
    const form = document.getElementById('alerts-subscriber-form');
    const phoneInput = document.getElementById('sub-phone');
    const nameInput = document.getElementById('sub-name');
    const submitBtn = document.getElementById('sub-submit-btn');
    const successView = document.getElementById('alerts-success-view');
    const successCloseBtn = document.getElementById('alerts-success-close-btn');

    if (!modal) return;

    const openModal = () => {
      modal.style.display = 'flex';
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      this.updatePushUIState();
    };

    const closeModal = () => {
      modal.style.display = 'none';
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (successView) successView.style.display = 'none';
      if (form) form.style.display = 'block';
      const pushCard = document.querySelector('.alerts-push-option-card');
      if (pushCard) pushCard.style.display = 'block';
      const divider = document.querySelector('.alerts-modal-divider');
      if (divider) divider.style.display = 'block';
    };

    openBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        document.body.classList.remove('mobile-drawer-open');
        openModal();
      });
    });
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (backdrop) backdrop.addEventListener('click', closeModal);
    if (successCloseBtn) successCloseBtn.addEventListener('click', closeModal);

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.style.display === 'flex') {
        closeModal();
      }
    });

    // Push Notification Button Handling
    this.updatePushUIState = () => {
      if (!pushBtn || !pushBtnText || !pushStatus) return;
      if (!('Notification' in window)) {
        pushBtn.disabled = true;
        pushBtnText.textContent = 'මෙම බ්‍රවුසරයේ Notifications සහාය නොදක්වයි';
        pushStatus.textContent = 'Please use Google Chrome, Safari, or Edge for Push Alerts.';
        pushStatus.style.color = '#e11d48';
        return;
      }

      if (Notification.permission === 'granted') {
        pushBtn.classList.add('granted');
        pushBtnText.textContent = '✓ සජීවී Notifications සක්‍රිය කර ඇත';
        pushStatus.textContent = 'ඔබගේ උපාංගය වෙත Instant Notifications සාර්ථකව සම්බන්ධ කර ඇත.';
        pushStatus.style.color = '#16a34a';
      } else if (Notification.permission === 'denied') {
        pushBtnText.textContent = '⚠️ Notifications අවහිර කර ඇත (Blocked)';
        pushStatus.textContent = 'Browser Settings වෙත ගොස් Notifications "Allow" කරන්න.';
        pushStatus.style.color = '#e11d48';
      } else {
        pushBtn.classList.remove('granted');
        pushBtnText.textContent = 'සජීවී Notifications සක්‍රිය කරන්න';
        pushStatus.textContent = 'නොමිලේ • කිසිදු App එකක් අවශ්‍ය නැත';
        pushStatus.style.color = '#64748b';
      }
    };

    if (pushBtn) {
      pushBtn.addEventListener('click', async () => {
        if (!('Notification' in window)) {
          alert('ඔබගේ බ්‍රවුසරය Web Push Notifications සඳහා සහාය නොදක්වයි.');
          return;
        }

        try {
          const perm = await Notification.requestPermission();
          this.updatePushUIState();

          if (perm === 'granted') {
            await firebaseService.addSubscriber({
              name: 'Push Subscriber',
              phone: '',
              categories: ['All'],
              pushEnabled: true
            });

            try {
              new Notification('🔴 ලංකා ලයිව් සජීවී දැනුම්දීම් සක්‍රියයි!', {
                body: 'නව සහ උණුසුම් පුවත් පළ වූ සැණින් ඔබගේ දුරකථනයටම දැන් ලැබෙනු ඇත.',
                icon: '/assets/logos/logo.png',
                badge: '/assets/logos/logo.png'
              });
            } catch (_) {}
          }
        } catch (err) {
          console.warn('Error requesting notification permission:', err);
        }
      });
    }

    // Form submission for Mobile / WhatsApp Alerts
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const rawPhone = phoneInput ? phoneInput.value.trim() : '';
        const name = nameInput ? nameInput.value.trim() : '';
        const checkedCats = Array.from(form.querySelectorAll('input[name="sub-cat"]:checked')).map(cb => cb.value);

        if (!rawPhone || rawPhone.length < 9) {
          alert('කරුණාකර නිවැරදි දුරකථන අංකයක් ඇතුළත් කරන්න (උදා: 077 123 4567).');
          if (phoneInput) phoneInput.focus();
          return;
        }

        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.innerHTML = '<span>ලියාපදිංචි වෙමින් පවතී...</span>';
        }

        try {
          await firebaseService.addSubscriber({
            name: name || 'ග්‍රාහකයා',
            phone: rawPhone,
            categories: checkedCats.length > 0 ? checkedCats : ['All'],
            pushEnabled: ('Notification' in window && Notification.permission === 'granted')
          });

          // Show success state
          form.style.display = 'none';
          const pushCard = document.querySelector('.alerts-push-option-card');
          if (pushCard) pushCard.style.display = 'none';
          const divider = document.querySelector('.alerts-modal-divider');
          if (divider) divider.style.display = 'none';
          if (successView) {
            successView.style.display = 'block';
          }
        } catch (err) {
          console.error('Subscription error:', err);
          alert('ලියාපදිංචි වීමේදී දෝෂයක් ඇති විය. කරුණාකර නැවත උත්සාහ කරන්න.');
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<span>ලියාපදිංචි වන්න (Subscribe)</span><span class="submit-arrow">→</span>';
          }
        }
      });
    }
  }

  listenForLiveAlerts() {
    firebaseService.listenForLatestNotification((notif) => {
      if (!notif || !notif.id) return;

      const notifTime = notif.timestamp ? new Date(notif.timestamp).getTime() : 0;
      const now = Date.now();
      if (now - notifTime > 300000) return; // Ignore older alerts (> 5 mins)

      const seenKey = `seen_notif_${notif.id}`;
      if (sessionStorage.getItem(seenKey)) return;
      sessionStorage.setItem(seenKey, '1');

      if ('Notification' in window && Notification.permission === 'granted') {
        try {
          const n = new Notification(notif.title || '🔴 ලංකා ලයිව් උණුසුම් පුවතක්', {
            body: notif.body || 'නව පුවතක් පළ විය. දැන්ම කියවන්න.',
            icon: notif.imageUrl || '/assets/logos/logo.png',
            tag: notif.id
          });
          n.onclick = () => {
            window.focus();
            if (notif.articleId) {
              this.openArticle(notif.articleId);
            } else if (notif.url) {
              window.location.href = notif.url;
            }
            n.close();
          };
        } catch (e) {
          console.warn('Native notification display failed:', e);
        }
      }
    });
  }

  // Live Weather & Financial Ticker Initialization
  initLiveFinanceAndWeather() {
    this.liveWeatherInitialized = true;

    // Fetch initial exchange rates and market ticker
    this.fetchLiveExchangeRate();
    setInterval(() => this.fetchLiveExchangeRate(), 300000); // 5 minutes
    this.startMarketTickerPulse();

    // Auto-request location and live weather on page load
    this.requestUserLocationAndWeather(false);

    // Setup periodic weather refresh every 10 minutes
    setInterval(() => this.requestUserLocationAndWeather(false), 600000);

    // Weather Chip Click & Keyboard Interaction -> Directly syncs user location and refreshes weather
    const weatherIndicator = document.getElementById('weather-indicator');
    if (weatherIndicator) {
      weatherIndicator.addEventListener('click', (e) => {
        e.preventDefault();
        this.requestUserLocationAndWeather(true);
      });

      weatherIndicator.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.requestUserLocationAndWeather(true);
        }
      });
    }

    const mobileWeatherIndicator = document.getElementById('mobile-weather-indicator');
    if (mobileWeatherIndicator) {
      mobileWeatherIndicator.addEventListener('click', (e) => {
        e.preventDefault();
        this.requestUserLocationAndWeather(true);
      });
    }
  }

  // Request browser geolocation or retrieve stored location to fetch hyper-local real-time weather
  async requestUserLocationAndWeather(isUserAction = false) {
    const weatherIndicator = document.getElementById('weather-indicator');
    const weatherTextEl = document.getElementById('weather-text-val');

    if (isUserAction) {
      if (weatherIndicator) weatherIndicator.classList.add('locating-pulse');
      if (weatherTextEl) {
        weatherTextEl.innerHTML = '<span class="weather-city-temp">📍 පිහිටීම සොයමින්...</span>';
      }
      const mobileWeatherTextEl = document.getElementById('mobile-weather-text-val');
      if (mobileWeatherTextEl) {
        mobileWeatherTextEl.innerHTML = '<strong>📍 පිහිටීම සොයමින්...</strong>';
      }
    }

    // Check if Geolocation API is supported in the browser
    if ('geolocation' in navigator) {
      try {
        const position = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 9000,
            maximumAge: 120000
          });
        });

        if (position && position.coords) {
          const lat = position.coords.latitude;
          const lon = position.coords.longitude;
          try {
            localStorage.setItem('lanka_live_user_coords', JSON.stringify({
              lat,
              lon,
              timestamp: Date.now()
            }));
          } catch (_) {}

          await this.fetchLiveLocationAndWeather({ lat, lon });
          if (weatherIndicator) weatherIndicator.classList.remove('locating-pulse');
          return;
        }
      } catch (geoErr) {
        // Location denied, dismissed or unavailable - proceed silently to fallback
        console.info('Browser geolocation auto-fallback notice:', geoErr.message);
      }
    }

    if (weatherIndicator) weatherIndicator.classList.remove('locating-pulse');
    await this.fetchLiveLocationAndWeather();
  }

  // Find the closest Sri Lankan city/district based on coordinates
  getNearestSriLankaCity(lat, lon) {
    const SRI_LANKA_CITIES = [
      { name: 'Colombo', nameSi: 'කොළඹ', lat: 6.9271, lon: 79.8612 },
      { name: 'Gampaha', nameSi: 'ගම්පහ', lat: 7.0873, lon: 79.9925 },
      { name: 'Kalutara', nameSi: 'කළුතර', lat: 6.5854, lon: 79.9607 },
      { name: 'Negombo', nameSi: 'මීගමුව', lat: 7.2008, lon: 79.8737 },
      { name: 'Kandy', nameSi: 'මහනුවර', lat: 7.2906, lon: 80.6337 },
      { name: 'Matale', nameSi: 'මාතලේ', lat: 7.4675, lon: 80.6234 },
      { name: 'Nuwara Eliya', nameSi: 'නුවරඑළිය', lat: 6.9497, lon: 80.7891 },
      { name: 'Galle', nameSi: 'ගාල්ල', lat: 6.0535, lon: 80.2210 },
      { name: 'Matara', nameSi: 'මාතර', lat: 5.9549, lon: 80.5550 },
      { name: 'Hambantota', nameSi: 'හම්බන්තොට', lat: 6.1429, lon: 81.1212 },
      { name: 'Jaffna', nameSi: 'යාපනය', lat: 9.6615, lon: 80.0255 },
      { name: 'Kilinochchi', nameSi: 'කිලිනොච්චිය', lat: 9.3803, lon: 80.3770 },
      { name: 'Mannar', nameSi: 'මන්නාරම', lat: 8.9810, lon: 79.9044 },
      { name: 'Vavuniya', nameSi: 'වවුනියාව', lat: 8.7542, lon: 80.4982 },
      { name: 'Mullaitivu', nameSi: 'මුලතිව්', lat: 9.2671, lon: 80.8142 },
      { name: 'Batticaloa', nameSi: 'මඩකලපුව', lat: 7.7310, lon: 81.6747 },
      { name: 'Ampara', nameSi: 'අම්පාර', lat: 7.2882, lon: 81.6724 },
      { name: 'Trincomalee', nameSi: 'ත්‍රිකුණාමලය', lat: 8.5874, lon: 81.2152 },
      { name: 'Kurunegala', nameSi: 'කුරුණෑගල', lat: 7.4818, lon: 80.3609 },
      { name: 'Puttalam', nameSi: 'පුත්තලම', lat: 8.0362, lon: 79.8283 },
      { name: 'Anuradhapura', nameSi: 'අනුරාධපුරය', lat: 8.3114, lon: 80.4037 },
      { name: 'Polonnaruwa', nameSi: 'පොළොන්නරුව', lat: 7.9403, lon: 81.0188 },
      { name: 'Badulla', nameSi: 'බදුල්ල', lat: 6.9934, lon: 81.0550 },
      { name: 'Monaragala', nameSi: 'මොණරාගල', lat: 6.8714, lon: 81.3487 },
      { name: 'Ratnapura', nameSi: 'රත්නපුර', lat: 6.6828, lon: 80.4036 },
      { name: 'Kegalle', nameSi: 'කෑගල්ල', lat: 7.2513, lon: 80.3464 },
      { name: 'Bandarawela', nameSi: 'බණ්ඩාරවෙල', lat: 6.8333, lon: 80.9833 },
      { name: 'Dambulla', nameSi: 'දඹුල්ල', lat: 7.8731, lon: 80.6517 },
      { name: 'Tangalle', nameSi: 'තංගල්ල', lat: 6.0244, lon: 80.7941 },
      { name: 'Panadura', nameSi: 'පානදුර', lat: 6.7132, lon: 79.9074 },
      { name: 'Moratuwa', nameSi: 'මොරටුව', lat: 6.7730, lon: 79.8816 }
    ];

    let nearest = SRI_LANKA_CITIES[0];
    let minDistanceSq = Infinity;
    for (const city of SRI_LANKA_CITIES) {
      const dLat = lat - city.lat;
      const dLon = (lon - city.lon) * Math.cos((lat * Math.PI) / 180);
      const distSq = dLat * dLat + dLon * dLon;
      if (distSq < minDistanceSq) {
        minDistanceSq = distSq;
        nearest = city;
      }
    }
    return nearest;
  }

  // Animated Vector Weather Icons for the Weather Chip (Photorealistic Broadcast Emblems)
  renderAnimatedWeatherIcon(targetEl, type, isDay = true) {
    if (!targetEl) return;
    if (type === 'rain') {
      targetEl.innerHTML = `
        <svg class="anim-weather-icon anim-icon-rain-realistic" viewBox="0 0 36 36" width="20" height="20" aria-hidden="true">
          <defs>
            <linearGradient id="llRainCloud" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#94a3b8"/>
              <stop offset="50%" stop-color="#64748b"/>
              <stop offset="100%" stop-color="#334155"/>
            </linearGradient>
            <linearGradient id="llRainNeedle" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="rgba(186, 230, 253, 0.2)"/>
              <stop offset="60%" stop-color="#38bdf8"/>
              <stop offset="100%" stop-color="#ffffff"/>
            </linearGradient>
            <filter id="llCloudShadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="1.5" stdDeviation="1.5" flood-color="rgba(0,0,0,0.5)"/>
            </filter>
          </defs>
          <path class="realistic-cloud-body" filter="url(#llCloudShadow)" d="M10 21 a5.5 5.5 0 0 1 -1.5 -10.8 a7.5 7.5 0 0 1 14.5 -2.4 a6 6 0 0 1 5 5.7 a6 6 0 0 1 -6 6 z" fill="url(#llRainCloud)"/>
          <line class="realistic-rain-needle needle-1" x1="11" y1="23" x2="8" y2="32" stroke="url(#llRainNeedle)" stroke-width="1.8" stroke-linecap="round"/>
          <line class="realistic-rain-needle needle-2" x1="17" y1="23" x2="14" y2="32" stroke="url(#llRainNeedle)" stroke-width="2" stroke-linecap="round"/>
          <line class="realistic-rain-needle needle-3" x1="23" y1="23" x2="20" y2="32" stroke="url(#llRainNeedle)" stroke-width="1.8" stroke-linecap="round"/>
        </svg>
      `;
    } else if (type === 'sun') {
      if (!isDay) {
        // Night clear sky -> show illuminated moon orb with twinkling stars
        targetEl.innerHTML = `
          <svg class="anim-weather-icon anim-icon-night-realistic" viewBox="0 0 36 36" width="20" height="20" aria-hidden="true">
            <defs>
              <linearGradient id="llMoonGlow" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#fef9c3"/>
                <stop offset="60%" stop-color="#fde047"/>
                <stop offset="100%" stop-color="#ca8a04"/>
              </linearGradient>
              <filter id="llLunarHalo" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="1" result="blur"/>
                <feMerge>
                  <feMergeNode in="blur"/>
                  <feMergeNode in="SourceGraphic"/>
                </feMerge>
              </filter>
            </defs>
            <path class="realistic-moon-orb" filter="url(#llLunarHalo)" d="M23 18 a9 9 0 1 1 -9 -9 a7 7 0 0 0 9 9 z" fill="url(#llMoonGlow)"/>
            <g class="realistic-star star-1" transform="translate(25, 8)">
              <line x1="-3" y1="0" x2="3" y2="0" stroke="#ffffff" stroke-width="0.8"/>
              <line x1="0" y1="-3" x2="0" y2="3" stroke="#ffffff" stroke-width="0.8"/>
              <circle cx="0" cy="0" r="0.8" fill="#ffffff"/>
            </g>
            <g class="realistic-star star-2" transform="translate(28, 16)">
              <line x1="-2" y1="0" x2="2" y2="0" stroke="#ffffff" stroke-width="0.7"/>
              <line x1="0" y1="-2" x2="0" y2="2" stroke="#ffffff" stroke-width="0.7"/>
              <circle cx="0" cy="0" r="0.7" fill="#ffffff"/>
            </g>
          </svg>
        `;
        return;
      }
      targetEl.innerHTML = `
        <svg class="anim-weather-icon anim-icon-sun-realistic" viewBox="0 0 36 36" width="20" height="20" aria-hidden="true">
          <defs>
            <radialGradient id="llSunCore" cx="42%" cy="42%" r="58%">
              <stop offset="0%" stop-color="#ffffff"/>
              <stop offset="30%" stop-color="#fffbeb"/>
              <stop offset="60%" stop-color="#fde047"/>
              <stop offset="85%" stop-color="#f59e0b"/>
              <stop offset="100%" stop-color="#ea580c"/>
            </radialGradient>
            <radialGradient id="llSunCorona" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="rgba(254, 240, 138, 0.6)"/>
              <stop offset="50%" stop-color="rgba(245, 158, 11, 0.25)"/>
              <stop offset="100%" stop-color="rgba(245, 158, 11, 0)"/>
            </radialGradient>
            <filter id="llSolarGlow" x="-50%" y="-50%" width="200%" height="200%">
              <feDropShadow dx="0" dy="0" stdDeviation="1.8" flood-color="#f59e0b" flood-opacity="0.8"/>
            </filter>
          </defs>
          <!-- Soft Corona Atmosphere -->
          <circle cx="18" cy="18" r="15" fill="url(#llSunCorona)" class="realistic-sun-corona"/>
          <!-- Radiating Solar Rays (Cleanly positioned around the outer perimeter) -->
          <g class="realistic-sun-flares">
            <!-- 4 Cardinal Primary Rays -->
            <line x1="18" y1="2.5" x2="18" y2="8" stroke="#f59e0b" stroke-width="2" stroke-linecap="round"/>
            <line x1="18" y1="28" x2="18" y2="33.5" stroke="#f59e0b" stroke-width="2" stroke-linecap="round"/>
            <line x1="2.5" y1="18" x2="8" y2="18" stroke="#f59e0b" stroke-width="2" stroke-linecap="round"/>
            <line x1="28" y1="18" x2="33.5" y2="18" stroke="#f59e0b" stroke-width="2" stroke-linecap="round"/>
            <!-- 4 Diagonal Primary Rays -->
            <line x1="7" y1="7" x2="10.8" y2="10.8" stroke="#f59e0b" stroke-width="1.8" stroke-linecap="round"/>
            <line x1="25.2" y1="25.2" x2="29" y2="29" stroke="#f59e0b" stroke-width="1.8" stroke-linecap="round"/>
            <line x1="7" y1="29" x2="10.8" y2="25.2" stroke="#f59e0b" stroke-width="1.8" stroke-linecap="round"/>
            <line x1="25.2" y1="10.8" x2="29" y2="7" stroke="#f59e0b" stroke-width="1.8" stroke-linecap="round"/>
            <!-- 8 Alternating Secondary Golden Shimmer Rays -->
            <line x1="18" y1="4.5" x2="18" y2="8" stroke="#fde047" stroke-width="1.4" stroke-linecap="round" transform="rotate(22.5 18 18)"/>
            <line x1="18" y1="4.5" x2="18" y2="8" stroke="#fde047" stroke-width="1.4" stroke-linecap="round" transform="rotate(67.5 18 18)"/>
            <line x1="18" y1="4.5" x2="18" y2="8" stroke="#fde047" stroke-width="1.4" stroke-linecap="round" transform="rotate(112.5 18 18)"/>
            <line x1="18" y1="4.5" x2="18" y2="8" stroke="#fde047" stroke-width="1.4" stroke-linecap="round" transform="rotate(157.5 18 18)"/>
            <line x1="18" y1="4.5" x2="18" y2="8" stroke="#fde047" stroke-width="1.4" stroke-linecap="round" transform="rotate(202.5 18 18)"/>
            <line x1="18" y1="4.5" x2="18" y2="8" stroke="#fde047" stroke-width="1.4" stroke-linecap="round" transform="rotate(247.5 18 18)"/>
            <line x1="18" y1="4.5" x2="18" y2="8" stroke="#fde047" stroke-width="1.4" stroke-linecap="round" transform="rotate(292.5 18 18)"/>
            <line x1="18" y1="4.5" x2="18" y2="8" stroke="#fde047" stroke-width="1.4" stroke-linecap="round" transform="rotate(337.5 18 18)"/>
          </g>
          <!-- Glowing Celestial Sun Body -->
          <circle cx="18" cy="18" r="7" fill="url(#llSunCore)" filter="url(#llSolarGlow)" class="realistic-sun-sphere"/>
        </svg>
      `;
    } else if (type === 'thunder') {
      targetEl.innerHTML = `
        <svg class="anim-weather-icon anim-icon-thunder-realistic" viewBox="0 0 36 36" width="20" height="20" aria-hidden="true">
          <defs>
            <linearGradient id="llStormCloud" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#475569"/>
              <stop offset="50%" stop-color="#334155"/>
              <stop offset="100%" stop-color="#1e293b"/>
            </linearGradient>
            <filter id="llElectricGlow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="1.2" result="blur"/>
              <feMerge>
                <feMergeNode in="blur"/>
                <feMergeNode in="SourceGraphic"/>
              </feMerge>
            </filter>
          </defs>
          <circle cx="18" cy="18" r="14" fill="rgba(129, 140, 248, 0.2)" class="realistic-storm-ambient"/>
          <path class="realistic-cloud-body storm" d="M10 21 a5.5 5.5 0 0 1 -1.5 -10.8 a7.5 7.5 0 0 1 14.5 -2.4 a6 6 0 0 1 5 5.7 a6 6 0 0 1 -6 6 z" fill="url(#llStormCloud)"/>
          <line class="realistic-rain-needle needle-1" x1="10" y1="22" x2="7" y2="30" stroke="#38bdf8" stroke-width="1.6" opacity="0.75" stroke-linecap="round"/>
          <line class="realistic-rain-needle needle-3" x1="26" y1="22" x2="23" y2="30" stroke="#38bdf8" stroke-width="1.6" opacity="0.75" stroke-linecap="round"/>
          <polygon class="realistic-electric-bolt" filter="url(#llElectricGlow)" points="19,15 14,23 18,23 15,33 24,21 19.5,21 22,15" fill="#fef08a"/>
        </svg>
      `;
    } else if (type === 'cloudy') {
      targetEl.innerHTML = `
        <svg class="anim-weather-icon anim-icon-cloudy-realistic" viewBox="0 0 36 36" width="20" height="20" aria-hidden="true">
          <defs>
            <linearGradient id="llBackCloud" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#cbd5e1"/>
              <stop offset="50%" stop-color="#94a3b8"/>
              <stop offset="100%" stop-color="#64748b"/>
            </linearGradient>
            <linearGradient id="llFrontCloud" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#f8fafc"/>
              <stop offset="45%" stop-color="#e2e8f0"/>
              <stop offset="100%" stop-color="#94a3b8"/>
            </linearGradient>
            <filter id="llCloudShadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="1.5" stdDeviation="1.5" flood-color="rgba(0,0,0,0.4)"/>
            </filter>
          </defs>
          <!-- Back Layer Cloud (Darker Overcast) -->
          <path class="realistic-cloud-back" d="M16 18 a4.5 4.5 0 0 1 -1.2 -8.8 a6.5 6.5 0 0 1 12.5 -2.1 a5 5 0 0 1 4.2 4.9 a5 5 0 0 1 -5 5 z" fill="url(#llBackCloud)"/>
          <!-- Front Layer Volumetric Cloud -->
          <path class="realistic-cloud-body" filter="url(#llCloudShadow)" d="M8 24 a5.5 5.5 0 0 1 -1.5 -10.8 a7.5 7.5 0 0 1 14.5 -2.4 a6 6 0 0 1 5 5.7 a6 6 0 0 1 -6 6 z" fill="url(#llFrontCloud)"/>
        </svg>
      `;
    } else if (type === 'windy') {
      targetEl.innerHTML = `
        <svg class="anim-weather-icon anim-icon-windy-realistic" viewBox="0 0 36 36" width="20" height="20" aria-hidden="true">
          <defs>
            <linearGradient id="llWindStreamGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="rgba(56, 189, 248, 0.1)"/>
              <stop offset="40%" stop-color="#38bdf8"/>
              <stop offset="85%" stop-color="#e0f2fe"/>
              <stop offset="100%" stop-color="rgba(255, 255, 255, 0)"/>
            </linearGradient>
          </defs>
          <!-- Aerodynamic Wind Gust Streams -->
          <path class="realistic-wind-stream stream-1" d="M3 13 C 12 13, 19 9, 25 12 C 29 14, 30 18, 27 20 C 24 21, 22 18, 24 15" fill="none" stroke="url(#llWindStreamGrad)" stroke-width="1.8" stroke-linecap="round"/>
          <path class="realistic-wind-stream stream-2" d="M2 22 C 10 22, 16 19, 21 21 C 24 22, 25 25, 23 27 C 21 28, 19 26, 21 24" fill="none" stroke="url(#llWindStreamGrad)" stroke-width="1.6" stroke-linecap="round"/>
          <path class="realistic-wind-stream stream-3" d="M6 30 C 14 30, 20 28, 26 30" fill="none" stroke="url(#llWindStreamGrad)" stroke-width="1.4" stroke-linecap="round"/>
          <!-- Tumbling Blowing Leaf 1 (Emerald) -->
          <g class="realistic-wind-leaf leaf-swirl" transform="translate(18, 10)">
            <path d="M-4 0 C-2 -3.2, 2 -3.2, 4 0 C 2 3.2, -2 3.2, -4 0 Z" fill="#16a34a"/>
          </g>
          <!-- Tumbling Blowing Leaf 2 (Golden Amber) -->
          <g class="realistic-wind-leaf leaf-swirl-2" transform="translate(29, 22)">
            <path d="M-3.5 0 C-1.8 -2.8, 1.8 -2.8, 3.5 0 C 1.8 2.8, -1.8 2.8, -3.5 0 Z" fill="#f59e0b"/>
          </g>
        </svg>
      `;
    } else if (type === 'night') {
      targetEl.innerHTML = `
        <svg class="anim-weather-icon anim-icon-night-realistic" viewBox="0 0 36 36" width="20" height="20" aria-hidden="true">
          <defs>
            <linearGradient id="llMoonGlow" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#fef9c3"/>
              <stop offset="60%" stop-color="#fde047"/>
              <stop offset="100%" stop-color="#ca8a04"/>
            </linearGradient>
            <filter id="llLunarHalo" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="1" result="blur"/>
              <feMerge>
                <feMergeNode in="blur"/>
                <feMergeNode in="SourceGraphic"/>
              </feMerge>
            </filter>
          </defs>
          <path class="realistic-moon-orb" filter="url(#llLunarHalo)" d="M23 18 a9 9 0 1 1 -9 -9 a7 7 0 0 0 9 9 z" fill="url(#llMoonGlow)"/>
          <g class="realistic-star star-1" transform="translate(25, 8)">
            <line x1="-3" y1="0" x2="3" y2="0" stroke="#ffffff" stroke-width="0.8"/>
            <line x1="0" y1="-3" x2="0" y2="3" stroke="#ffffff" stroke-width="0.8"/>
            <circle cx="0" cy="0" r="0.8" fill="#ffffff"/>
          </g>
          <g class="realistic-star star-2" transform="translate(28, 16)">
            <line x1="-2" y1="0" x2="2" y2="0" stroke="#ffffff" stroke-width="0.7"/>
            <line x1="0" y1="-2" x2="0" y2="2" stroke="#ffffff" stroke-width="0.7"/>
            <circle cx="0" cy="0" r="0.7" fill="#ffffff"/>
          </g>
        </svg>
      `;
    } else {
      targetEl.textContent = '⛅';
    }
  }

  // Dynamic Weather Atmosphere for Bars (Physics-based Canvas Rain, Risen Sun, Clouds, Wind, Stars)
  applyBarWeatherEffects(type, isDay = null) {
    const topBar = document.getElementById('top-finance-bar');
    const masthead = document.getElementById('site-masthead');
    const mobileHeader = document.getElementById('mobile-app-header');
    const indicator = document.getElementById('weather-indicator');

    const themes = [
      'weather-theme-rain',
      'weather-theme-sun',
      'weather-theme-thunder',
      'weather-theme-cloudy',
      'weather-theme-windy',
      'weather-theme-night'
    ];

    // Determine Day vs Night with Sri Lankan real-time clock synchronization (Asia/Colombo UTC+5:30)
    const slTime = getSriLankanTime();
    let effectiveIsDay = slTime.isDay;
    if (this.timeModeOverride === 'day') effectiveIsDay = true;
    else if (this.timeModeOverride === 'night') effectiveIsDay = false;
    else if (isDay !== null && isDay !== undefined) effectiveIsDay = Boolean(isDay);

    const effectiveTimeOfDay = !effectiveIsDay ? 'night' : (slTime.isDawn ? 'dawn' : (slTime.isDusk ? 'dusk' : 'day'));

    // Update bar theme classes for subtle background ambience and day/night sky gradients
    [topBar, masthead, mobileHeader].forEach(el => {
      if (!el) return;
      themes.forEach(t => el.classList.remove(t));
      el.classList.remove('is-day-time', 'is-night-time');

      el.classList.add(effectiveIsDay ? 'is-day-time' : 'is-night-time');
      el.classList.add(`weather-theme-${type}`);
    });

    // Update weather indicator chip highlights
    if (indicator) {
      indicator.classList.remove('is-rainy', 'is-sunny', 'is-thundery', 'is-cloudy', 'is-windy', 'is-night');
      if (type === 'rain') indicator.classList.add('is-rainy');
      else if (type === 'sun') indicator.classList.add('is-sunny');
      else if (type === 'thunder') indicator.classList.add('is-thundery');
      else if (type === 'cloudy') indicator.classList.add('is-cloudy');
      else if (type === 'windy') indicator.classList.add('is-windy');
      else if (type === 'night') indicator.classList.add('is-night');
    }

    // Activate the High-Fidelity Physics Weather Engine (Hardware-Accelerated Canvas)
    if (realisticWeatherEngine) {
      realisticWeatherEngine.setMode(type, effectiveIsDay, effectiveTimeOfDay);
    }
  }

  translateWeatherCode(code, isDay = 1) {
    const isDayBool = Boolean(isDay);
    // 0: Clear sky
    if (code === 0) {
      if (!isDayBool) return { type: 'night', icon: '🌙', text: 'පැහැදිලි රාත්‍රිය (Clear Night)' };
      return { type: 'sun', icon: '☀️', text: 'පැහැදිලි අව්ව (Sunny)' };
    }
    // 1: Mainly clear
    if (code === 1) {
      if (!isDayBool) return { type: 'night', icon: '🌙', text: 'පැහැදිලි අහස (Clear Sky)' };
      return { type: 'sun', icon: '🌤️', text: 'ප්‍රධාන වශයෙන් පැහැදිලි' };
    }
    // 2, 3: Partly cloudy, overcast
    if (code === 2 || code === 3) {
      return { type: 'cloudy', icon: '⛅', text: isDayBool ? 'අර්ධ වළාකුළු' : 'රාත්‍රී වළාකුළු' };
    }
    // 45, 48: Fog
    if (code === 45 || code === 48) {
      return { type: 'cloudy', icon: '🌫️', text: 'මීදුම් සහිතයි' };
    }
    // 51-55: Drizzle
    if (code >= 51 && code <= 55) {
      return { type: 'rain', icon: '🌦️', text: isDayBool ? 'සිහින් වැසි' : 'රාත්‍රී සිහින් වැසි' };
    }
    // 61-67, 80-82: Rain / Rain showers
    if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
      return { type: 'rain', icon: '🌧️', text: isDayBool ? 'වැසි වාර' : 'රාත්‍රී වැසි' };
    }
    // 71-77: Snow
    if (code >= 71 && code <= 77) {
      return { type: 'rain', icon: '🌨️', text: 'හිම පතනය' };
    }
    // 95-99: Thunderstorm
    if (code >= 95 && code <= 99) {
      return { type: 'thunder', icon: '⛈️', text: isDayBool ? 'ගිගුරුම් වැසි' : 'රාත්‍රී ගිගුරුම් වැසි' };
    }
    return { type: isDayBool ? 'sun' : 'night', icon: isDayBool ? '☀️' : '🌙', text: isDayBool ? 'සාමාන්‍ය කාලගුණය' : 'සාමාන්‍ය රාත්‍රිය' };
  }

  async fetchLiveLocationAndWeather(customCoords = null) {
    const weatherTextEl = document.getElementById('weather-text-val');
    const weatherIndicator = document.getElementById('weather-indicator');
    const drawerWeatherText = document.getElementById('drawer-weather-text-val');
    const drawerWeatherIcon = document.querySelector('.drawer-weather-icon');
    const mobileWeatherText = document.getElementById('mobile-weather-text-val');
    const mobileWeatherIcon = document.getElementById('mobile-weather-icon');
    const weatherIconEl = weatherIndicator ? weatherIndicator.querySelector('.weather-icon') : null;

    // Sri Lanka real-time clock check (Asia/Colombo UTC+5:30)
    const slTime = getSriLankanTime();
    let effectiveIsDay = slTime.isDay;

    let lat = 6.9271;
    let lon = 79.8612;
    let displayName = 'කොළඹ';

    // 1. If coordinates passed directly from geolocation
    if (customCoords && customCoords.lat && customCoords.lon) {
      lat = Number(customCoords.lat);
      lon = Number(customCoords.lon);
    } else {
      // 2. Check cached coordinates in localStorage
      let cached = null;
      try {
        const raw = localStorage.getItem('lanka_live_user_coords');
        if (raw) cached = JSON.parse(raw);
      } catch (_) {}

      if (cached && cached.lat && cached.lon && (Date.now() - (cached.timestamp || 0) < 86400000)) {
        lat = Number(cached.lat);
        lon = Number(cached.lon);
      } else {
        // 3. Fallback to GeoIP auto-detection
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 4000);
          const ipRes = await fetch('https://ipwho.is/', { signal: controller.signal });
          clearTimeout(timeoutId);
          if (ipRes.ok) {
            const ipData = await ipRes.json();
            if (ipData && ipData.success !== false) {
              lat = Number(ipData.latitude) || lat;
              lon = Number(ipData.longitude) || lon;
              if (ipData.city) displayName = ipData.city;
            }
          }
        } catch (err) {
          console.warn('GeoIP auto-location notice, defaulting to Colombo:', err.message);
        }
      }
    }

    // 4. If coordinates are within or around Sri Lanka, match to nearest Sri Lankan city with authentic Sinhala name
    if (lat >= 5.5 && lat <= 10.2 && lon >= 79.2 && lon <= 82.2) {
      const nearest = this.getNearestSriLankaCity(lat, lon);
      if (nearest) {
        displayName = nearest.nameSi;
      }
    }

    // 5. Fetch real-time weather from Open-Meteo for exact lat/lon
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`;
      const wRes = await fetch(url);
      if (wRes.ok) {
        const wData = await wRes.json();
        if (wData && wData.current_weather) {
          const cw = wData.current_weather;
          const temp = Math.round(cw.temperature);

          if (cw.is_day !== undefined) {
            effectiveIsDay = Boolean(cw.is_day);
          }

          let condition = this.translateWeatherCode(cw.weathercode, effectiveIsDay ? 1 : 0);

          // Detect live high wind speed if not storming
          if (cw.windspeed && cw.windspeed > 22 && condition.type !== 'rain' && condition.type !== 'thunder') {
            condition = { type: 'windy', icon: '💨', text: 'සුළං සහිතයි' };
          }

          let effectiveMode = condition.type;
          if (effectiveMode === 'sun' && !effectiveIsDay) {
            effectiveMode = 'night';
          }

          if (weatherTextEl) {
            weatherTextEl.innerHTML = `<span class="weather-city-temp">${displayName}: ${temp}°C</span><span class="weather-cond-sep"> • </span><span class="weather-condition-text">${condition.text}</span>`;
          }

          if (weatherIndicator) {
            weatherIndicator.setAttribute('title', `සජීවී කාලගුණය: ${displayName} (${temp}°C, ${condition.text}) • Click to Sync Location`);
          }

          // Apply animated vector icon
          if (weatherIconEl) this.renderAnimatedWeatherIcon(weatherIconEl, effectiveMode, effectiveIsDay);
          if (drawerWeatherIcon) this.renderAnimatedWeatherIcon(drawerWeatherIcon, effectiveMode, effectiveIsDay);
          if (mobileWeatherIcon) this.renderAnimatedWeatherIcon(mobileWeatherIcon, effectiveMode, effectiveIsDay);

          // Apply bar atmospheric effects (Rain, Sun, Thunder, Clouds, Wind, Night)
          this.applyBarWeatherEffects(effectiveMode, effectiveIsDay);

          if (drawerWeatherText) drawerWeatherText.textContent = `${displayName}: ${temp}°C • ${condition.text}`;
          if (mobileWeatherText) mobileWeatherText.innerHTML = `<strong>${displayName}: ${temp}°C</strong> <span class="m-w-cond">• ${condition.text}</span>`;
          return;
        }
      }
    } catch (err) {
      console.warn('Weather fetch notice:', err.message);
    }

    // Fallback if offline or API delay
    const fallbackCondition = { 
      type: effectiveIsDay ? 'sun' : 'night', 
      icon: effectiveIsDay ? '☀️' : '🌙', 
      text: effectiveIsDay ? 'අර්ධ වළාකුළු' : 'රාත්‍රී වළාකුළු' 
    };

    if (weatherTextEl) {
      weatherTextEl.innerHTML = `<span class="weather-city-temp">${displayName}: 27°C</span><span class="weather-cond-sep"> • </span><span class="weather-condition-text">${fallbackCondition.text}</span>`;
    }
    if (weatherIconEl) this.renderAnimatedWeatherIcon(weatherIconEl, fallbackCondition.type, effectiveIsDay);
    if (drawerWeatherIcon) this.renderAnimatedWeatherIcon(drawerWeatherIcon, fallbackCondition.type, effectiveIsDay);
    if (mobileWeatherIcon) this.renderAnimatedWeatherIcon(mobileWeatherIcon, fallbackCondition.type, effectiveIsDay);
    if (mobileWeatherText) mobileWeatherText.innerHTML = `<strong>${displayName}: 27°C</strong> <span class="m-w-cond">• ${fallbackCondition.text}</span>`;
    this.applyBarWeatherEffects(fallbackCondition.type, effectiveIsDay);
  }

  async fetchLiveExchangeRate() {
    // 1. Fetch live USD/LKR rate
    try {
      const res = await fetch('https://open.er-api.com/v6/latest/USD');
      if (res.ok) {
        const data = await res.json();
        if (data && data.rates && data.rates.LKR) {
          const rate = Number(data.rates.LKR);
          const formattedRate = rate.toFixed(2);
          this.currentUsdRate = rate;

          const chipEl = document.getElementById('chip-usdlkr');
          if (chipEl) {
            chipEl.innerHTML = `<strong>USD/LKR:</strong> <span class="rate-val">${formattedRate}</span> <span class="market-up">▲ LIVE</span>`;
            chipEl.classList.add('tick-flash');
            setTimeout(() => chipEl.classList.remove('tick-flash'), 1000);
          }

          document.querySelectorAll('.m-chip-usdlkr').forEach(el => {
            el.innerHTML = `<strong>USD/LKR:</strong> <span class="rate-val">${formattedRate}</span> <span class="market-up">▲ LIVE</span>`;
          });

          const drawerChip = document.getElementById('drawer-chip-usdlkr');
          if (drawerChip) {
            const valEl = drawerChip.querySelector('.chip-val');
            if (valEl) {
              valEl.innerHTML = `${formattedRate} <span class="market-up">LIVE</span>`;
            }
          }
        }
      }
    } catch (err) {
      console.warn('Silent live exchange rate notice:', err.message);
    }

    // 2. Fetch live 24K Pure Gold Price in LKR (per Sovereign / 8g) via CoinGecko API
    try {
      const goldRes = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=tether-gold&vs_currencies=usd,lkr&include_24hr_change=true');
      if (goldRes.ok) {
        const goldData = await goldRes.json();
        const goldInfo = goldData && goldData['tether-gold'];
        if (goldInfo && goldInfo.lkr) {
          // 1 troy ounce = 31.1034768 grams. Sri Lankan sovereign = 8 grams of 24K gold.
          const lkrPerOz = Number(goldInfo.lkr);
          const sovereignPrice = Math.round((lkrPerOz / 31.1034768) * 8);
          const changePctNum = Number(goldInfo.lkr_24h_change || 0);
          const isUp = changePctNum >= 0;
          const arrow = isUp ? '▲' : '▼';
          const badgeClass = isUp ? 'market-up' : 'market-down';
          const formattedChange = (isUp ? '+' : '') + changePctNum.toFixed(2) + '%';
          const formattedPrice = `Rs ${sovereignPrice.toLocaleString('en-US')}`;

          const goldChip = document.getElementById('chip-gold');
          if (goldChip) {
            goldChip.innerHTML = `<strong><span class="txt-full">Gold (24K):</span><span class="txt-short">Gold:</span></strong> <span class="val">${formattedPrice}</span> <span class="${badgeClass}">${arrow} ${formattedChange}</span>`;
            goldChip.classList.add('tick-flash');
            setTimeout(() => goldChip.classList.remove('tick-flash'), 1000);
          }

          document.querySelectorAll('.m-chip-gold').forEach(el => {
            el.innerHTML = `<strong>Gold (24K):</strong> <span class="val">${formattedPrice}</span> <span class="${badgeClass}">${arrow} ${formattedChange}</span>`;
          });

          const drawerGoldChip = document.getElementById('drawer-chip-gold');
          if (drawerGoldChip) {
            const valEl = drawerGoldChip.querySelector('.chip-val');
            if (valEl) {
              valEl.innerHTML = `${formattedPrice} <span class="${badgeClass}">${formattedChange}</span>`;
            }
          }
        }
      }
    } catch (err) {
      console.warn('Silent live gold price notice:', err.message);
    }
  }

  startMarketTickerPulse() {
    this.currentBrent = 74.20;
    // Subtle realistic financial pulse for CSE ASPI and Brent Crude
    setInterval(() => {
      // 1. CSE ASPI
      const cseEl = document.getElementById('chip-cse');
      if (cseEl) {
        const delta = (Math.random() * 2.2 - 0.9);
        this.currentAspi = Math.round((this.currentAspi + delta) * 10) / 10;
        const pctVal = ((this.currentAspi - 12735) / 12735 * 100);
        const isUp = pctVal >= 0;
        const pct = (isUp ? '+' : '') + pctVal.toFixed(2) + '%';
        const badgeClass = isUp ? 'market-up' : 'market-down';
        const arrow = isUp ? '▲' : '▼';
        cseEl.innerHTML = `<strong><span class="txt-full">CSE ASPI:</span><span class="txt-short">CSE:</span></strong> <span class="val">${this.currentAspi.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</span> <span class="${badgeClass}">${arrow} ${pct}</span>`;
        cseEl.classList.add('tick-flash');
        setTimeout(() => cseEl.classList.remove('tick-flash'), 800);
        document.querySelectorAll('.m-chip-cse').forEach(el => {
          el.innerHTML = `<strong>CSE ASPI:</strong> <span class="val">${this.currentAspi.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</span> <span class="${badgeClass}">${arrow} ${pct}</span>`;
        });
      }

      // 2. Brent Crude
      const brentEl = document.getElementById('chip-brent');
      if (brentEl) {
        const brentDelta = (Math.random() * 0.16 - 0.07);
        this.currentBrent = Math.round((this.currentBrent + brentDelta) * 100) / 100;
        const brentPct = '+' + (((this.currentBrent - 73.4) / 73.4) * 100).toFixed(1) + '%';
        brentEl.innerHTML = `<strong><span class="txt-full">Brent Crude:</span><span class="txt-short">Brent:</span></strong> <span class="val">$${this.currentBrent.toFixed(2)}</span> <span class="market-up">▲ ${brentPct}</span>`;
        brentEl.classList.add('tick-flash');
        setTimeout(() => brentEl.classList.remove('tick-flash'), 800);
        document.querySelectorAll('.m-chip-brent').forEach(el => {
          el.innerHTML = `<strong>Brent Crude:</strong> <span class="val">$${this.currentBrent.toFixed(2)}</span> <span class="market-up">▲ ${brentPct}</span>`;
        });
      }
    }, 12000);
  }

  closeArticle() {
    this.currentArticleId = null;
    const url = new URL(window.location);
    url.searchParams.delete('id');
    window.history.pushState({}, '', url);

    document.body.classList.remove('article-mode-active');
    this.renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function bootstrapLankaLive() {
  if (window.lankaLive) return;
  try {
    console.log('[LankaLive] Bootstrapping application...');
    window.lankaLive = new LankaLiveApp();
    window.adminPanel = new AdminPanel(window.lankaLive);
    console.log('[LankaLive] Application initialized successfully');
  } catch (err) {
    console.error('[LankaLive] Initialization error:', err);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrapLankaLive);
} else {
  bootstrapLankaLive();
}
