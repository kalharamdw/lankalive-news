// Lanka Live - Complete Admin Panel & CMS Module
// Provides Secret Trigger, Secure Authentication, Full CRUD for Articles/Videos, and Firebase Console Integration

import { firebaseService } from './firebaseService.js';
import { liveNewsSyncEngine } from './liveNewsSync.js';

export class AdminPanel {
  constructor(app) {
    this.app = app;
    this.activeTab = 'articles';
    this.editingArticleId = null;
    this.searchTerm = '';
    this.selectedCat = 'All';
    this.currentPage = 1;
    this.pageSize = 12;

    this.init();
  }

  init() {
    this.injectAdminDOM();
    this.bindSecretTriggers();
    this.bindEvents();
    this.updateStatusIndicator();
  }

  // 1. Inject Hidden Trigger and Admin Modals into DOM
  injectAdminDOM() {
    // Secret Dot Trigger in the footer copyright text
    const copyrightEl = document.querySelector('.footer-closing-bar [data-i18n="rightsReserved"], .copyright-text, .footer-closing-bar div');
    if (copyrightEl && !document.getElementById('secret-admin-trigger')) {
      const html = copyrightEl.innerHTML.trim();
      // Replace the trailing fullstop or append secret fullstop
      if (html.endsWith('.')) {
        copyrightEl.innerHTML = html.slice(0, -1) + '<span id="secret-admin-trigger" class="secret-admin-dot" title="">.</span>';
      } else {
        copyrightEl.insertAdjacentHTML('beforeend', '<span id="secret-admin-trigger" class="secret-admin-dot" title="">.</span>');
      }
    }

    // Check if admin wrapper already exists
    if (document.getElementById('admin-portal-wrapper')) return;

    const wrapper = document.createElement('div');
    wrapper.id = 'admin-portal-wrapper';
    wrapper.innerHTML = `
      <!-- Secret Admin Login Modal -->
      <div id="admin-login-modal" class="admin-modal-backdrop" style="display: none;">
        <div class="admin-login-card">
          <button class="admin-modal-close" id="admin-login-close" title="Close">✕</button>
          <div class="admin-login-header">
            <div class="admin-login-badge">LANKA LIVE CMS</div>
            <h2 class="admin-login-title">පරිපාලක පිවිසුම</h2>
            <p class="admin-login-subtitle">Lanka Live News Management Portal</p>
          </div>
          <form id="admin-login-form" class="admin-login-form">
            <div class="admin-field-group">
              <label for="admin-email-input">විද්‍යුත් තැපෑල / පරිශීලක නාමය</label>
              <div class="admin-input-wrap">
                <span class="admin-input-icon">👤</span>
                <input type="text" id="admin-email-input" placeholder="admin@lankalive.lk" required autocomplete="username">
              </div>
            </div>
            <div class="admin-field-group">
              <label for="admin-pass-input">මුරපදය</label>
              <div class="admin-input-wrap">
                <span class="admin-input-icon">🔒</span>
                <input type="password" id="admin-pass-input" placeholder="••••••••" required autocomplete="current-password">
              </div>
            </div>
            <div id="admin-login-error" class="admin-login-error" style="display: none;"></div>
            <button type="submit" id="admin-login-submit" class="admin-btn admin-btn-primary admin-btn-block">
              <span>පිවිසෙන්න (Sign In)</span>
              <span id="admin-login-spinner" class="admin-spinner" style="display: none;"></span>
            </button>
            <div class="admin-credential-hint">
              <span>💡 Master Access: <code>admin@lankalive.lk</code> | Pass: <code>admin2026</code></span>
            </div>
          </form>
        </div>
      </div>

      <!-- Main Admin Dashboard Panel (Full-featured CMS) -->
      <div id="admin-dashboard-drawer" class="admin-dashboard-container" style="display: none;">
        <div class="admin-dashboard-inner">
          <!-- Top Bar -->
          <header class="admin-topbar">
            <div class="admin-topbar-left">
              <div class="admin-brand-logo-wrap">
                <span class="admin-brand-icon">⚡</span>
                <span class="admin-brand-name">LANKA<strong>LIVE</strong></span>
                <span class="admin-portal-pill">CMS ADMIN</span>
              </div>
              <div class="admin-backend-indicator" id="admin-backend-status">
                <span class="status-dot"></span>
                <span class="status-label">Checking Backend...</span>
              </div>
            </div>

            <div class="admin-topbar-right">
              <button class="admin-top-action-btn" id="admin-global-refresh-btn" title="Refresh All Data">
                <span class="refresh-icon">🔄</span>
                <span>Refresh</span>
              </button>
              <button class="admin-top-action-btn" id="admin-view-site-btn" title="View Site">
                <span>🌐 Web අඩවිය බලන්න</span>
              </button>
              <button class="admin-top-action-btn admin-btn-danger-outline" id="admin-logout-btn" title="Logout">
                <span>🚪 පිටවීම</span>
              </button>
            </div>
          </header>

          <!-- Navigation Tabs -->
          <nav class="admin-nav-tabs">
            <button class="admin-tab-btn active" data-tab="articles">
              <span>📰 පුවත් කළමනාකරණය (Articles)</span>
            </button>
            <button class="admin-tab-btn" data-tab="editor">
              <span id="admin-editor-tab-label">➕ නව පුවතක් එක් කරන්න (Add News)</span>
            </button>
            <button class="admin-tab-btn" data-tab="videos">
              <span>🎬 වීඩියෝ කළමනාකරණය (YouTube)</span>
            </button>
            <button class="admin-tab-btn" data-tab="ticker">
              <span>🚨 ටිකර් සහ සංක්‍රාන්ති කාලය (Ticker & Transitions)</span>
            </button>
            <button class="admin-tab-btn" data-tab="firebase">
              <span>⚙️ Firebase Console සැකසුම්</span>
            </button>
            <button class="admin-tab-btn" data-tab="subscribers">
              <span>📢 ග්‍රාහකයින් (Alerts)</span>
            </button>
          </nav>

          <!-- Main Content Body -->
          <main class="admin-body">
            <!-- TAB 1: ARTICLES MANAGER -->
            <section id="admin-tab-articles" class="admin-tab-content active">
              <div class="admin-section-header">
                <div class="admin-filter-bar">
                  <div class="admin-search-box">
                    <span>🔍</span>
                    <input type="text" id="admin-article-search" placeholder="පුවත් සිරස්තල හෝ වචන සොයන්න...">
                  </div>
                  <select id="admin-category-filter" class="admin-select">
                    <option value="All">සියලුම අංශ (All Categories)</option>
                    <option value="Political News">දේශපාලන පුවත් (Political)</option>
                    <option value="Foreign News">විදෙස් පුවත් (Foreign)</option>
                    <option value="Sports Live">ක්‍රීඩා පුවත් (Sports)</option>
                    <option value="Business Live">ව්‍යාපාරික පුවත් (Business)</option>
                    <option value="Gossip Live">ගොසිප් ලයිව් (Gossip)</option>
                    <option value="Entertainment">විනෝදාස්වාදය (Entertainment)</option>
                    <option value="News Highlights">පුවත් විශේෂාංග (Highlights)</option>
                  </select>
                </div>
                <div class="admin-header-actions">
                  <button type="button" class="admin-btn admin-btn-live-sync" id="admin-live-sync-btn" title="LankaLive.lk සජීවී වෙබ් අඩවියෙන් අලුත්ම පුවත් පරික්ෂා කර සමමුහුර්ත කරන්න">
                    <span class="sync-icon">⚡</span>
                    <span>Live Sync LankaLive.lk</span>
                  </button>
                  <button type="button" class="admin-btn admin-btn-secondary" id="admin-refresh-articles-btn" title="Refresh Articles List">
                    <span class="refresh-icon">🔄</span>
                    <span>Refresh</span>
                  </button>
                  <button class="admin-btn admin-btn-primary" id="admin-add-new-btn">
                    <span>➕ නව පුවතක් එකතු කරන්න</span>
                  </button>
                </div>
              </div>

              <!-- Article Stats Ribbon -->
              <div class="admin-stats-row">
                <div class="admin-stat-card">
                  <div class="stat-number" id="stat-total-articles">0</div>
                  <div class="stat-desc">සම්පූර්ණ පුවත් සංඛ්‍යාව</div>
                </div>
                <div class="admin-stat-card">
                  <div class="stat-number" id="stat-featured-articles">0</div>
                  <div class="stat-desc">ප්‍රධාන (Featured) පුවත්</div>
                </div>
                <div class="admin-stat-card">
                  <div class="stat-number" id="stat-breaking-articles">0</div>
                  <div class="stat-desc">උණුසුම් (Breaking) පුවත්</div>
                </div>
                <div class="admin-stat-card">
                  <div class="stat-number" id="stat-custom-articles">0</div>
                  <div class="stat-desc">CMS හරහා එක් කළ පුවත්</div>
                </div>
              </div>

              <!-- Articles Table / Cards List -->
              <div class="admin-table-container">
                <table class="admin-table">
                  <thead>
                    <tr>
                      <th style="width: 70px;">රූපය</th>
                      <th>පුවත් සිරස්තලය</th>
                      <th>අංශය</th>
                      <th>දිනය / වේලාව</th>
                      <th>තත්වය</th>
                      <th style="width: 140px; text-align: right;">ක්‍රියාකාරකම්</th>
                    </tr>
                  </thead>
                  <tbody id="admin-articles-tbody">
                    <!-- Populated dynamically -->
                  </tbody>
                </table>
              </div>

              <!-- Pagination -->
              <div class="admin-pagination-row" id="admin-articles-pagination">
                <!-- Pagination buttons -->
              </div>
            </section>

            <!-- TAB 2: ARTICLE EDITOR (ADD / EDIT) -->
            <section id="admin-tab-editor" class="admin-tab-content">
              <div class="admin-editor-wrap">
                <div class="admin-editor-header">
                  <h3 id="admin-editor-title">නව පුවතක් ඇතුළත් කිරීම (Add New Article)</h3>
                  <div class="admin-header-actions">
                    <button type="button" class="admin-btn admin-btn-secondary" id="admin-refresh-editor-btn" title="Refresh / Reset Form">
                      <span class="refresh-icon">🔄</span>
                      <span>Refresh</span>
                    </button>
                    <button type="button" class="admin-btn admin-btn-secondary" id="admin-cancel-edit-btn">✕ අවලංගු කරන්න</button>
                  </div>
                </div>

                <form id="admin-article-form" class="admin-form-grid">
                  <div class="admin-form-left">
                    <div class="admin-field-group">
                      <label for="form-art-title">පුවත් සිරස්තලය (Headline) *</label>
                      <input type="text" id="form-art-title" class="admin-input" placeholder="පුවතේ ප්‍රධාන සිරස්තලය මෙහි ඇතුළත් කරන්න..." required>
                    </div>

                    <div class="admin-field-group">
                      <label for="form-art-summary">කෙටි හැඳින්වීම (Summary / Lead Paragraph)</label>
                      <textarea id="form-art-summary" class="admin-textarea" rows="3" placeholder="ලිපියේ මුල් කෙටි හැඳින්වීම..."></textarea>
                    </div>

                    <div class="admin-field-group">
                      <label for="form-art-content">සම්පූර්ණ පුවත (Full Article Content) *</label>
                      <textarea id="form-art-content" class="admin-textarea" rows="9" placeholder="සම්පූර්ණ පුවත මෙහි ඇතුළත් කරන්න. එක් ඡේදයකින් පසු හිස් පේළියක් තබන්න (Press Enter twice for paragraphs)..." required></textarea>
                    </div>
                  </div>

                  <div class="admin-form-right">
                    <div class="admin-field-group">
                      <label for="form-art-category">පුවත් අංශය (Category) *</label>
                      <select id="form-art-category" class="admin-select" required>
                        <option value="Political News">දේශපාලන පුවත් (Political News)</option>
                        <option value="Foreign News">විදෙස් පුවත් (Foreign News)</option>
                        <option value="Sports Live">ක්‍රීඩා පුවත් (Sports Live)</option>
                        <option value="Business Live">ව්‍යාපාරික පුවත් (Business Live)</option>
                        <option value="Gossip Live">ගොසිප් ලයිව් (Gossip Live)</option>
                        <option value="Entertainment">විනෝදාස්වාදය (Entertainment)</option>
                        <option value="News Highlights">පුවත් විශේෂාංග (News Highlights)</option>
                      </select>
                    </div>

                    <div class="admin-field-group">
                      <label for="form-art-image">ප්‍රධාන ඡායාරූපය (Image URL or Upload)</label>
                      <input type="text" id="form-art-image" class="admin-input" placeholder="https://... හෝ /assets/images/articles/..." value="/assets/images/placeholder.jpg">
                      
                      <div class="admin-image-upload-box">
                        <label class="admin-upload-label" for="form-art-file">
                          <span>📁 පරිගණකයෙන් ඡායාරූපයක් තෝරන්න</span>
                          <input type="file" id="form-art-file" accept="image/*" style="display: none;">
                        </label>
                      </div>

                      <div class="admin-image-preview-wrap">
                        <img id="form-image-preview" src="/assets/images/placeholder.jpg" alt="Preview" onerror="this.src='/assets/images/placeholder.jpg'">
                      </div>
                    </div>

                    <div class="admin-field-group">
                      <label>ප්‍රමුඛතා සැකසුම් (Display Options)</label>
                      <div class="admin-checkbox-list">
                        <label class="admin-checkbox-label">
                          <input type="checkbox" id="form-art-featured">
                          <span>⭐ මුල් පිටුවේ ප්‍රධාන පුවතක් ලෙස (Featured Story)</span>
                        </label>
                        <label class="admin-checkbox-label">
                          <input type="checkbox" id="form-art-breaking">
                          <span>🚨 සජීවී Bottom Ticker පුවත් පටියට එක් කරන්න (Breaking Ticker)</span>
                        </label>
                        <label class="admin-checkbox-label" style="background: rgba(2, 132, 199, 0.15); border: 1px solid rgba(2, 132, 199, 0.35); padding: 6px 10px; border-radius: 8px;">
                          <input type="checkbox" id="form-art-notify" checked>
                          <span style="color: #38bdf8; font-weight: 700;">📲 පාඨකයින්ගේ දුරකථන වෙත Instant Notification එකක් යවන්න (Push Alert)</span>
                        </label>
                      </div>
                    </div>

                    <div class="admin-field-group">
                      <label for="form-art-author">කර්තෘ / මූලාශ්‍රය</label>
                      <input type="text" id="form-art-author" class="admin-input" value="Lanka Live Editorial">
                    </div>

                    <div class="admin-editor-actions">
                      <button type="submit" class="admin-btn admin-btn-primary admin-btn-block" id="form-art-save-btn">
                        <span>💾 පුවත සුරකින්න (Save Article)</span>
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            </section>

            <!-- TAB 3: YOUTUBE VIDEOS MANAGER -->
            <section id="admin-tab-videos" class="admin-tab-content">
              <div class="admin-section-header">
                <div>
                  <h3>YouTube විකාශන සහ වීඩියෝ කළමනාකරණය</h3>
                  <p class="admin-section-sub">මුල් පිටුවේ මැද ඇති වීඩියෝ ප්ලේයරය සහ ධාවන ලැයිස්තුව කළමනාකරණය කරන්න.</p>
                </div>
                <div class="admin-header-actions">
                  <button type="button" class="admin-btn admin-btn-secondary" id="admin-refresh-videos-btn" title="Refresh Videos">
                    <span class="refresh-icon">🔄</span>
                    <span>Refresh</span>
                  </button>
                  <button class="admin-btn admin-btn-primary" id="admin-add-video-btn">
                    <span>➕ නව වීඩියෝවක් එක් කරන්න</span>
                  </button>
                </div>
              </div>

              <div id="admin-videos-list-wrap" class="admin-videos-grid">
                <!-- Video Cards Rendered Dynamically -->
              </div>
            </section>

            <!-- TAB: BREAKING NEWS & BOTTOM TICKER MANAGER -->
            <section id="admin-tab-ticker" class="admin-tab-content">
              <div class="admin-section-header">
                <div>
                  <h3>🚨 සජීවී Bottom Ticker සහ සජීවීකරණ කළමනාකරණය</h3>
                  <p class="admin-section-sub">වෙබ් අඩවියේ පහළ ඇති සජීවී විකාශන පුවත් පටිය (Bottom Ticker) සහ ප්‍රධාන පුවත් සජීවීකරණ සැකසුම් කළමනාකරණය කරන්න.</p>
                </div>
                <div class="admin-header-actions">
                  <button type="button" class="admin-btn admin-btn-secondary" id="admin-refresh-ticker-btn" title="Refresh Ticker Settings">
                    <span class="refresh-icon">🔄</span>
                    <span>Refresh</span>
                  </button>
                  <button type="button" class="admin-btn admin-btn-primary" id="admin-save-ticker-btn">
                    <span>💾 සැකසුම් සුරකින්න (Save Settings)</span>
                  </button>
                </div>
              </div>

              <!-- 1. MAJOR BREAKING NEWS EVENT (Top Full Article Hero when Big Thing Happens) -->
              <div class="admin-card-box admin-breaking-event-box" style="margin-bottom: 24px; border: 2px solid #dc2626; background: linear-gradient(135deg, #1e1b2e 0%, #171120 100%);">
                <div class="box-head-split">
                  <div>
                    <h4 class="admin-box-title" style="color: #f87171; font-size: 1.15rem; display: flex; align-items: center; gap: 8px;">
                      <span class="beacon-dot-red-pulse"></span>
                      🔥 ප්‍රධාන උණුසුම් පුවත් ආවරණය (Major Breaking News Top Hero)
                    </h4>
                    <p style="font-size: 0.8125rem; color: #cbd5e1; margin-top: 4px;">
                      රටේ හෝ ලෝකයේ විශාල සිදුවීමක් වූ විට (Big Event), මෙම විශේෂාංගය සක්‍රිය කිරීමෙන් වෙබ් අඩවියේ ඉහළින්ම සම්පූර්ණ පුවත (Full Article) සජීවීව පෙන්වනු ඇත. අනෙක් අවස්ථාවලදී වෙබ් අඩවිය සාමාන්‍ය තත්ත්වයෙන් (Natural Behavior) පවතී.
                    </p>
                  </div>
                  <div>
                    <span id="breaking-active-indicator" class="status-chip chip-slate">⚪ සාමාන්‍ය තත්ත්වය (Inactive)</span>
                  </div>
                </div>

                <div class="admin-form-grid" style="margin-top: 18px;">
                  <div class="admin-form-left">
                    <div class="admin-field-group">
                      <label for="breaking-select-article">පවතින පුවතකින් ක්ෂණිකව ලබාගන්න (Quick Load from Published News)</label>
                      <select id="breaking-select-article" class="admin-select">
                        <option value="">-- හෝ අලුත්ම උණුසුම් පුවතක් පහතින් ඇතුළත් කරන්න --</option>
                      </select>
                    </div>

                    <div class="admin-field-group">
                      <label for="breaking-title-input">උණුසුම් පුවත් ප්‍රධාන සිරස්තලය (Breaking Headline) *</label>
                      <input type="text" id="breaking-title-input" class="admin-input" placeholder="උදා: හදිසි ආපදා තත්ත්වයක් ප්‍රකාශයට පත් කෙරේ...">
                    </div>

                    <div class="admin-field-group">
                      <label for="breaking-subtitle-input">උප සිරස්තලය / ප්‍රධාන කරුණු (Subtitle / Highlights)</label>
                      <input type="text" id="breaking-subtitle-input" class="admin-input" placeholder="කෙටි හැඳින්වීම හෝ විශේෂ කරුණු...">
                    </div>

                    <div class="admin-field-group">
                      <label for="breaking-badge-input">රතු විශේෂ ලේබලය (Badge Text)</label>
                      <input type="text" id="breaking-badge-input" class="admin-input" value="🚨 විශේෂ උණුසුම් පුවත් ආවරණය (MAJOR BREAKING)">
                    </div>
                  </div>

                  <div class="admin-form-right">
                    <div class="admin-field-group">
                      <label for="breaking-image-input">ඡායාරූපය (Hero Image URL)</label>
                      <input type="text" id="breaking-image-input" class="admin-input" placeholder="https://... හෝ /assets/images/placeholder.jpg">
                      <div class="admin-image-preview-wrap" style="height: 140px; margin-top: 8px;">
                        <img id="breaking-image-preview" src="/assets/images/placeholder.jpg" alt="Preview" onerror="this.src='/assets/images/placeholder.jpg'">
                      </div>
                    </div>
                  </div>
                </div>

                <div class="admin-field-group" style="margin-top: 14px;">
                  <label for="breaking-content-input">සම්පූර්ණ පුවත් විස්තරය / සජීවී වාර්තාව (Full Article Paragraphs) *</label>
                  <textarea id="breaking-content-input" class="admin-textarea" rows="7" placeholder="සම්පූර්ණ පුවත් විස්තරය මෙහි ලියන්න (ඡේද වෙන් කිරීමට Double Enter ඔබන්න)..."></textarea>
                </div>

                <div class="admin-breaking-actions" style="display: flex; gap: 12px; margin-top: 16px; flex-wrap: wrap;">
                  <button type="button" class="admin-btn admin-btn-danger" id="btn-activate-breaking" style="background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%);">
                    <span>🚀 සක්‍රිය කර වෙබ් අඩවියේ ඉහළට යවන්න (Publish & Activate Top Breaking)</span>
                  </button>
                  <button type="button" class="admin-btn admin-btn-secondary" id="btn-deactivate-breaking">
                    <span>⏹️ සාමාන්‍ය තත්ත්වයට පත් කරන්න (Deactivate Breaking - Natural Behavior)</span>
                  </button>
                </div>
              </div>

              <!-- Live Mini Ticker Preview Box -->
              <div class="admin-ticker-preview-card">
                <div class="preview-label">සජීවී පෙරදසුන (Live Preview):</div>
                <div class="preview-ticker-bar">
                  <div class="preview-ticker-badge">
                    <span class="pulse-beacon"></span>
                    <span id="preview-ticker-badge-text">උණුසුම් පුවත්</span>
                  </div>
                  <div class="preview-ticker-slider">
                    <div class="preview-ticker-text" id="preview-ticker-text">
                      <!-- Live items text -->
                    </div>
                  </div>
                </div>
              </div>

              <!-- Ticker Settings Grid -->
              <div class="admin-form-grid" style="margin-top: 20px;">
                <!-- Left: Ticker & Ribbon Controls -->
                <div class="admin-form-left">
                  <div class="admin-card-box">
                    <h4 class="admin-box-title">⚙️ Bottom Ticker මූලික සැකසුම්</h4>
                    <div class="admin-field-group">
                      <label for="ticker-badge-input">ටිකර් රතු ලේබලය (Badge Title)</label>
                      <input type="text" id="ticker-badge-input" class="admin-input" value="උණුසුම් පුවත්" placeholder="උදා: උණුසුම් පුවත් / විශේෂ පුවත්">
                    </div>

                    <div class="admin-field-group">
                      <label>පුවත් තෝරා ගැනීමේ ක්‍රමය (Ticker Mode)</label>
                      <div class="admin-radio-list">
                        <label class="admin-radio-label">
                          <input type="radio" name="ticker-mode" value="custom" id="ticker-mode-custom" checked>
                          <span><strong>අභිරුචි පුවත් පෙළ (Custom Headlines):</strong> පහත ලැයිස්තුවේ ඇති පුවත් ධාවනය කරන්න</span>
                        </label>
                        <label class="admin-radio-label">
                          <input type="radio" name="ticker-mode" value="auto" id="ticker-mode-auto">
                          <span><strong>ස්වයංක්‍රීයව (Auto):</strong> වෙබ් අඩවියේ නවතම ලිපි වලින් ස්වයංක්‍රීයව පෙන්වන්න</span>
                        </label>
                      </div>
                    </div>

                    <div class="admin-field-group">
                      <label for="ticker-speed-select">ධාවන වේගය (Scroll Speed)</label>
                      <select id="ticker-speed-select" class="admin-select">
                        <option value="40s">වේගවත් (Fast - 40s)</option>
                        <option value="65s" selected>සාමාන්‍ය (Normal - 65s)</option>
                        <option value="90s">සෙමින් (Slow - 90s)</option>
                        <option value="120s">ඉතා සෙමින් (Extra Slow - 120s)</option>
                      </select>
                    </div>

                    <div class="admin-field-group">
                      <label class="admin-checkbox-label" style="margin-top: 6px;">
                        <input type="checkbox" id="ticker-enabled-check" checked>
                        <span>පහළ Bottom Ticker පුවත් පටිය වෙබ් අඩවියේ පෙන්වන්න (Show Ticker Bar)</span>
                      </label>
                    </div>
                  </div>


                  <!-- Hero Stories Auto-Rotation & Transition Time Box -->
                  <div class="admin-card-box" style="margin-top: 18px;">
                    <h4 class="admin-box-title">⏱️ ප්‍රධාන පුවත් මාරුවීමේ කාලය (Hero Stories Rotation & Transition)</h4>
                    <p style="font-size: 0.78rem; color: #94a3b8; margin-top: 4px; margin-bottom: 12px; line-height: 1.4;">
                      මුල් පිටුවේ ප්‍රධාන පුවත් (Hero Section) ස්වයංක්‍රීයව පහළට මාරුවන කාල පරාසය සහ සජීවීකරණ වේගය මෙහිදී වෙනස් කරන්න.
                    </p>

                    <div class="admin-field-group">
                      <label for="hero-rotation-interval-select">පුවත් ස්වයංක්‍රීයව මාරුවන කාලය (Auto-Rotation Interval)</label>
                      <select id="hero-rotation-interval-select" class="admin-select">
                        <option value="4000">තත්පර 4 (ඉතා වේගවත් - 4s)</option>
                        <option value="6000">තත්පර 6 (වේගවත් - 6s)</option>
                        <option value="8000" selected>තත්පර 8 (සාමාන්‍ය - 8s Default)</option>
                        <option value="10000">තත්පර 10 (සෙමින් - 10s)</option>
                        <option value="12000">තත්පර 12 (දීර්ඝ - 12s)</option>
                        <option value="15000">තත්පර 15 (ඉතා දීර්ඝ - 15s)</option>
                        <option value="0">අක්‍රියයි (ස්වයංක්‍රීය මාරුවීම නවතන්න - Manual Only)</option>
                      </select>
                    </div>

                    <div class="admin-field-group">
                      <label for="hero-animation-speed-select">සජීවීකරණ මාරුවීමේ වේගය (Slide Animation Transition Speed)</label>
                      <select id="hero-animation-speed-select" class="admin-select">
                        <option value="0.25s">වේගවත් (Fast - 0.25s)</option>
                        <option value="0.45s" selected>සුමට සාමාන්‍ය (Smooth Standard - 0.45s)</option>
                        <option value="0.75s">සිනමාත්මක සෙමින් (Cinematic Slow - 0.75s)</option>
                      </select>
                    </div>

                    <div class="admin-field-group" style="margin-top: 10px;">
                      <button type="button" class="admin-btn admin-btn-secondary admin-btn-sm" id="btn-test-hero-transition" style="width: 100%; justify-content: center;">
                        <span>▶️ සංක්‍රාන්තිය දැන්ම අත්හදා බලන්න (Test Transition Now)</span>
                      </button>
                    </div>
                  </div>

                  <!-- Weather Atmospheric Animation Box -->
                  <div class="admin-card-box" style="margin-top: 18px;">
                    <h4 class="admin-box-title">🌦️ කාලගුණ සජීවීකරණය (Weather Bar Animation)</h4>
                    <p style="font-size: 0.78rem; color: #94a3b8; margin-top: 4px; margin-bottom: 12px; line-height: 1.4;">
                      වෙබ් අඩවියේ ඉහළ තීරුවල (Top Finance Bar & Masthead) වැසි වැටෙන විට සජීවී වැසි (Raindrops) හෝ අව්ව ඇති විට සූර්ය කිරණ (Sunbeams) සජීවීකරණය පාලනය කරන්න.
                    </p>

                    <div class="admin-field-group">
                      <label for="admin-weather-mode-select">කාලගුණ සජීවීකරණ තත්ත්වය (Animation Mode)</label>
                      <select id="admin-weather-mode-select" class="admin-select">
                        <option value="live" selected>🔄 සජීවී කාලගුණයට අනුව ස්වයංක්‍රීයව (Auto Sync with Real Weather)</option>
                        <option value="rain">🌧️ නිරන්තර වැසි සජීවීකරණය (Always Rain Animation)</option>
                        <option value="sun">☀️ නිරන්තර අව්ව සජීවීකරණය (Always Sun Animation)</option>
                        <option value="thunder">⛈️ ගිගුරුම් සහිත වැසි (Always Thunderstorm)</option>
                        <option value="cloudy">⛅ වළාකුළු සහිත (Always Cloudy)</option>
                        <option value="disabled">🚫 අක්‍රියයි (Disable Weather Animations)</option>
                      </select>
                    </div>
                  </div>
                </div>

                <!-- Right: Custom Ticker Headlines Manager -->
                <div class="admin-form-right">
                  <div class="admin-card-box">
                    <div class="box-head-split">
                      <h4 class="admin-box-title">📝 ටිකර් පුවත් ලැයිස්තුව (Ticker Headlines)</h4>
                      <span class="badge-count" id="ticker-items-count">0 Items</span>
                    </div>

                    <!-- Add New Item Input -->
                    <div class="admin-add-ticker-box">
                      <input type="text" id="new-ticker-input" class="admin-input" placeholder="නව ටිකර් පුවතක් මෙහි ලියා එකතු කරන්න...">
                      <button type="button" class="admin-btn admin-btn-primary admin-btn-sm" id="btn-add-ticker-item">
                        <span>➕ එක් කරන්න</span>
                      </button>
                    </div>

                    <!-- List of items -->
                    <div id="ticker-items-list" class="ticker-items-container">
                      <!-- Rendered dynamically -->
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <!-- TAB 4: FIREBASE CONSOLE CONFIGURATION -->
            <section id="admin-tab-firebase" class="admin-tab-content">
              <div class="admin-firebase-guide-wrap">
                <div class="admin-guide-header">
                  <div class="guide-icon">🔥</div>
                  <div style="flex: 1;">
                    <h3>Firebase Console Backend සම්බන්ධ කිරීම</h3>
                    <p>ඔබගේ Google Firebase Console හි ඇති ව්‍යාපෘතිය (Firebase Project) මෙම වෙබ් අඩවිය සමඟ සම්බන්ධ කරන්න.</p>
                  </div>
                  <div class="admin-header-actions">
                    <button type="button" class="admin-btn admin-btn-secondary" id="admin-refresh-firebase-btn" title="Refresh Connection Status">
                      <span class="refresh-icon">🔄</span>
                      <span>Refresh Status</span>
                    </button>
                  </div>
                </div>

                <div class="admin-guide-steps">
                  <div class="guide-step">
                    <span class="step-num">1</span>
                    <p><a href="https://console.firebase.google.com" target="_blank" rel="noopener">console.firebase.google.com</a> වෙත ගොස් නව Project එකක් සාදන්න (හෝ පවතින එකක් තෝරන්න).</p>
                  </div>
                  <div class="guide-step">
                    <span class="step-num">2</span>
                    <p>වම් පස මෙනුවෙන් <strong>Build → Firestore Database</strong> වෙත ගොස් <strong>Create Database</strong> ක්ලික් කරන්න (Start in test mode තෝරන්න).</p>
                  </div>
                  <div class="guide-step">
                    <span class="step-num">3</span>
                    <p><strong>Project Settings (⚙️)</strong> වෙත ගොස් <strong>Web App (&lt;/&gt;)</strong> සාදා එහි ඇති <code>firebaseConfig</code> අගයන් පහත කොටුවට ඇතුළත් කරන්න.</p>
                  </div>
                </div>

                <form id="admin-firebase-form" class="admin-firebase-form">
                  <!-- Quick Snippet Auto-Fill -->
                  <div class="admin-quick-paste-box" style="background: rgba(255, 255, 255, 0.04); border: 1px dashed rgba(255, 255, 255, 0.2); border-radius: 10px; padding: 14px 18px; margin-bottom: 16px;">
                    <label for="fb-snippet-paste" style="font-size: 0.82rem; font-weight: 700; color: #fbbf24; display: block; margin-bottom: 6px;">
                      ⚡ Quick Setup: Paste your entire <code>firebaseConfig = { ... }</code> snippet here:
                    </label>
                    <div style="display: flex; gap: 8px;">
                      <textarea id="fb-snippet-paste" class="admin-textarea" rows="2" placeholder="Paste full snippet from Firebase Console here (e.g. const firebaseConfig = { apiKey: '...', projectId: '...' };)"></textarea>
                      <button type="button" class="admin-btn admin-btn-gold" id="btn-auto-fill-config" style="white-space: nowrap; flex-shrink: 0;">
                        <span>Auto Fill ⚡</span>
                      </button>
                    </div>
                  </div>

                  <div class="admin-config-grid">
                    <div class="admin-field-group">
                      <label for="fb-apiKey">API Key (apiKey) *</label>
                      <input type="text" id="fb-apiKey" class="admin-input" placeholder="AIzaSy..." required>
                    </div>
                    <div class="admin-field-group">
                      <label for="fb-projectId">Project ID (projectId) *</label>
                      <input type="text" id="fb-projectId" class="admin-input" placeholder="lanka-live-..." required>
                    </div>
                    <div class="admin-field-group">
                      <label for="fb-authDomain">Auth Domain (authDomain)</label>
                      <input type="text" id="fb-authDomain" class="admin-input" placeholder="lanka-live.firebaseapp.com">
                    </div>
                    <div class="admin-field-group">
                      <label for="fb-storageBucket">Storage Bucket (storageBucket)</label>
                      <input type="text" id="fb-storageBucket" class="admin-input" placeholder="lanka-live.firebasestorage.app">
                    </div>
                    <div class="admin-field-group">
                      <label for="fb-messagingSenderId">Messaging Sender ID</label>
                      <input type="text" id="fb-messagingSenderId" class="admin-input" placeholder="1234567890">
                    </div>
                    <div class="admin-field-group">
                      <label for="fb-appId">App ID (appId)</label>
                      <input type="text" id="fb-appId" class="admin-input" placeholder="1:1234567890:web:abcdef">
                    </div>
                  </div>

                  <div class="admin-firebase-actions">
                    <button type="submit" class="admin-btn admin-btn-primary" id="fb-save-btn">
                      <span>💾 Configuration සුරකින්න</span>
                    </button>
                    <button type="button" class="admin-btn admin-btn-secondary" id="fb-test-btn">
                      <span>🔌 Connection පරීක්ෂා කරන්න</span>
                    </button>
                    <button type="button" class="admin-btn admin-btn-danger-outline" id="fb-clear-btn">
                      <span>🗑️ ඉවත් කරන්න</span>
                    </button>
                  </div>

                  <div id="fb-status-alert" class="admin-alert" style="display: none;"></div>
                </form>

                <!-- One-Click Migration Tool -->
                <div class="admin-migration-box">
                  <div class="migration-head">
                    <h4>🚀 One-Click Firebase Firestore Migration</h4>
                    <p>වෙබ් අඩවියේ ඇති ප්‍රමුඛ පුවත් Firebase Firestore Database එක වෙත ක්ෂණිකව Upload කර දත්ත ගබඩා කරන්න.</p>
                  </div>
                  <button type="button" class="admin-btn admin-btn-gold" id="fb-seed-btn">
                    <span>🔥 පුවත් 30ක් Firestore වෙත Upload කරන්න (Seed Data)</span>
                  </button>
                  <div id="fb-seed-progress" class="admin-progress-wrap" style="display: none;">
                    <div class="admin-progress-bar"><div class="admin-progress-fill" id="fb-seed-fill"></div></div>
                    <span class="admin-progress-text" id="fb-seed-text">Uploading...</span>
                  </div>
                </div>

                <!-- Firestore Rules Helper -->
                <div class="admin-rules-helper">
                  <h4>📋 Firestore Security Rules (Firebase Console එකේ Rules වෙත Copy කරන්න)</h4>
                  <pre class="admin-rules-code"><code>rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true; // සංවර්ධන හා පරිපාලන කටයුතු සඳහා
    }
  }
}</code></pre>
                </div>
              </div>
            </section>

            <!-- TAB 6: SUBSCRIBERS & MOBILE ALERTS -->
            <section id="admin-tab-subscribers" class="admin-tab-content">
              <div class="admin-tab-header">
                <div class="admin-tab-header-left">
                  <h3>📢 ග්‍රාහකයින් සහ Mobile Alerts කළමනාකරණය</h3>
                  <p>වෙබ් අඩවියේ පුවත් දැනුම්දීම් ලබාගැනීමට ලියාපදිංචි වී ඇති දුරකථන අංක සහ උපාංග ලැයිස්තුව.</p>
                </div>
                <div class="admin-tab-actions">
                  <button type="button" class="admin-btn admin-btn-secondary" id="admin-sub-test-notif-btn" title="Send Test Push Notification">
                    <span>🔔 Test Alert එකක් යවන්න</span>
                  </button>
                  <button type="button" class="admin-btn admin-btn-primary" id="admin-sub-export-csv-btn" title="Export Subscribers to CSV">
                    <span>📥 Export CSV (WhatsApp / SMS)</span>
                  </button>
                  <button type="button" class="admin-btn admin-btn-refresh" id="admin-refresh-subscribers-btn" title="ලැයිස්තුව Refresh කරන්න">
                    <span>🔄 Refresh</span>
                  </button>
                </div>
              </div>

              <!-- Metrics Row -->
              <div class="admin-subscribers-hero">
                <div class="admin-sub-stat-card">
                  <div class="admin-sub-stat-lbl">මුළු ග්‍රාහකයින් ගණන (Total)</div>
                  <div class="admin-sub-stat-val" id="admin-sub-total-count">0</div>
                </div>
                <div class="admin-sub-stat-card">
                  <div class="admin-sub-stat-lbl">WhatsApp / දුරකථන අංක</div>
                  <div class="admin-sub-stat-val" style="color: #22c55e;" id="admin-sub-phone-count">0</div>
                </div>
                <div class="admin-sub-stat-card">
                  <div class="admin-sub-stat-lbl">Web Push සක්‍රිය උපාංග</div>
                  <div class="admin-sub-stat-val" style="color: #f59e0b;" id="admin-sub-push-count">0</div>
                </div>
              </div>

              <!-- Subscribers Table -->
              <div class="admin-table-container">
                <table class="admin-table">
                  <thead>
                    <tr>
                      <th>නම (Name)</th>
                      <th>දුරකථන අංකය (Phone / WhatsApp)</th>
                      <th>තේරූ කාණ්ඩ (Categories)</th>
                      <th>Push Alerts</th>
                      <th>ලියාපදිංචි දිනය</th>
                      <th style="width: 120px;">ක්‍රියාමාර්ග</th>
                    </tr>
                  </thead>
                  <tbody id="admin-subscribers-tbody">
                    <tr>
                      <td colspan="6" class="admin-table-empty">ග්‍රාහකයින් ලෝඩ් වෙමින් පවතී...</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          </main>
        </div>
      </div>

      <!-- Toast Notification Container -->
      <div id="admin-toast-container" class="admin-toast-wrap"></div>
    `;

    document.body.appendChild(wrapper);
  }

  // 2. Secret Triggers: Secret Fullstop, Shortcut, and Hash
  bindSecretTriggers() {
    // Secret Dot Click
    const secretDot = document.getElementById('secret-admin-trigger');
    if (secretDot) {
      secretDot.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.openAdmin();
      });
    }

    // Keyboard Shortcut: Ctrl + Shift + A (or Alt + Shift + A)
    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.altKey) && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
        e.preventDefault();
        this.openAdmin();
      }
    });

    // URL Hash Trigger (#admin)
    if (window.location.hash === '#admin') {
      setTimeout(() => this.openAdmin(), 500);
    }
    window.addEventListener('hashchange', () => {
      if (window.location.hash === '#admin') {
        this.openAdmin();
      }
    });
  }

  // 3. Open Admin Panel (Checks Auth)
  openAdmin() {
    const user = firebaseService.getCurrentUser();
    if (user) {
      this.showDashboard();
    } else {
      this.showLoginModal();
    }
  }

  showLoginModal() {
    const modal = document.getElementById('admin-login-modal');
    if (modal) modal.style.display = 'flex';
  }

  hideLoginModal() {
    const modal = document.getElementById('admin-login-modal');
    if (modal) modal.style.display = 'none';
  }

  showDashboard() {
    this.hideLoginModal();
    const dashboard = document.getElementById('admin-dashboard-drawer');
    if (dashboard) {
      dashboard.style.display = 'flex';
      document.body.classList.add('admin-panel-open');
      this.renderArticlesTab();
      this.renderVideosTab();
      this.renderTickerTab();
      this.loadFirebaseConfigForm();
      this.updateStatusIndicator();
    }
  }

  hideDashboard() {
    const dashboard = document.getElementById('admin-dashboard-drawer');
    if (dashboard) {
      dashboard.style.display = 'none';
      document.body.classList.remove('admin-panel-open');
      if (window.location.hash === '#admin') {
        history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    }
  }

  // 4. Bind Events for Admin Functionalities
  bindEvents() {
    // Login Close
    const closeBtn = document.getElementById('admin-login-close');
    if (closeBtn) closeBtn.addEventListener('click', () => this.hideLoginModal());

    // Login Form Submit
    const loginForm = document.getElementById('admin-login-form');
    if (loginForm) {
      loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('admin-email-input').value;
        const pass = document.getElementById('admin-pass-input').value;
        const errEl = document.getElementById('admin-login-error');
        const spinner = document.getElementById('admin-login-spinner');
        const submitBtn = document.getElementById('admin-login-submit');

        errEl.style.display = 'none';
        spinner.style.display = 'inline-block';
        submitBtn.disabled = true;

        try {
          const res = await firebaseService.login(email, pass);
          if (res.success) {
            this.showToast('සාදරයෙන් පිළිගනිමු! පරිපාලක පුවරුව විවෘත විය.', 'success');
            this.showDashboard();
          } else {
            errEl.textContent = res.message || 'පිවිසීම අසාර්ථක විය.';
            errEl.style.display = 'block';
          }
        } catch (err) {
          errEl.textContent = err.message;
          errEl.style.display = 'block';
        } finally {
          spinner.style.display = 'none';
          submitBtn.disabled = false;
        }
      });
    }

    // Dashboard Topbar Actions
    const viewSiteBtn = document.getElementById('admin-view-site-btn');
    if (viewSiteBtn) viewSiteBtn.addEventListener('click', () => this.hideDashboard());

    const logoutBtn = document.getElementById('admin-logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        firebaseService.logout();
        this.hideDashboard();
        this.showToast('සාර්ථකව පිටවිය.', 'info');
      });
    }

    // Refresh Buttons across all tabs
    const globalRefreshBtn = document.getElementById('admin-global-refresh-btn');
    if (globalRefreshBtn) {
      globalRefreshBtn.addEventListener('click', () => this.refreshAllData(globalRefreshBtn));
    }

    const liveSyncBtn = document.getElementById('admin-live-sync-btn');
    if (liveSyncBtn) {
      liveSyncBtn.addEventListener('click', () => this.handleLiveSyncFromLankaLive(liveSyncBtn));
    }

    const refreshArticlesBtn = document.getElementById('admin-refresh-articles-btn');
    if (refreshArticlesBtn) {
      refreshArticlesBtn.addEventListener('click', () => this.refreshArticles(refreshArticlesBtn));
    }

    const refreshEditorBtn = document.getElementById('admin-refresh-editor-btn');
    if (refreshEditorBtn) {
      refreshEditorBtn.addEventListener('click', () => this.refreshEditor(refreshEditorBtn));
    }

    const refreshVideosBtn = document.getElementById('admin-refresh-videos-btn');
    if (refreshVideosBtn) {
      refreshVideosBtn.addEventListener('click', () => this.refreshVideos(refreshVideosBtn));
    }

    const refreshTickerBtn = document.getElementById('admin-refresh-ticker-btn');
    if (refreshTickerBtn) {
      refreshTickerBtn.addEventListener('click', () => this.refreshTicker(refreshTickerBtn));
    }

    const saveTickerBtn = document.getElementById('admin-save-ticker-btn');
    if (saveTickerBtn) {
      saveTickerBtn.addEventListener('click', () => this.saveTickerSettings());
    }

    const addTickerBtn = document.getElementById('btn-add-ticker-item');
    if (addTickerBtn) {
      addTickerBtn.addEventListener('click', () => this.addTickerItem());
    }

    const newTickerInput = document.getElementById('new-ticker-input');
    if (newTickerInput) {
      newTickerInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          this.addTickerItem();
        }
      });
    }

    const tickerBadgeInput = document.getElementById('ticker-badge-input');
    if (tickerBadgeInput) {
      tickerBadgeInput.addEventListener('input', (e) => {
        const previewEl = document.getElementById('preview-ticker-badge-text');
        if (previewEl) previewEl.textContent = e.target.value.trim() || 'උණුසුම් පුවත්';
      });
    }

    const refreshFirebaseBtn = document.getElementById('admin-refresh-firebase-btn');
    if (refreshFirebaseBtn) {
      refreshFirebaseBtn.addEventListener('click', () => this.refreshFirebaseStatus(refreshFirebaseBtn));
    }

    // Tab Navigation
    const tabBtns = document.querySelectorAll('.admin-tab-btn');
    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = btn.getAttribute('data-tab');
        this.switchTab(tab);
      });
    });

    // Articles Search & Filter
    const searchInput = document.getElementById('admin-article-search');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.searchTerm = e.target.value.toLowerCase().trim();
        this.currentPage = 1;
        this.renderArticlesTab();
      });
    }

    const catFilter = document.getElementById('admin-category-filter');
    if (catFilter) {
      catFilter.addEventListener('change', (e) => {
        this.selectedCat = e.target.value;
        this.currentPage = 1;
        this.renderArticlesTab();
      });
    }

    // Add New Article Button
    const addNewBtn = document.getElementById('admin-add-new-btn');
    if (addNewBtn) {
      addNewBtn.addEventListener('click', () => {
        this.resetArticleForm();
        this.switchTab('editor');
      });
    }

    // Cancel Edit Button
    const cancelEditBtn = document.getElementById('admin-cancel-edit-btn');
    if (cancelEditBtn) {
      cancelEditBtn.addEventListener('click', () => {
        this.resetArticleForm();
        this.switchTab('articles');
      });
    }

    // Article Form Submit (Save / Edit)
    const articleForm = document.getElementById('admin-article-form');
    if (articleForm) {
      articleForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        await this.handleSaveArticle();
      });
    }

    // Image URL change preview
    const imgInput = document.getElementById('form-art-image');
    const imgPreview = document.getElementById('form-image-preview');
    if (imgInput && imgPreview) {
      imgInput.addEventListener('input', () => {
        imgPreview.src = imgInput.value.trim() || '/assets/images/placeholder.jpg';
      });
    }

    // Image File Picker (Local upload preview)
    const fileInput = document.getElementById('form-art-file');
    if (fileInput) {
      fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = (re) => {
            imgInput.value = re.target.result;
            imgPreview.src = re.target.result;
          };
          reader.readAsDataURL(file);
        }
      });
    }

    // Firebase Config Form
    const fbForm = document.getElementById('admin-firebase-form');
    if (fbForm) {
      fbForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleSaveFirebaseConfig();
      });
    }

    // Auto-fill from full snippet
    const autoFillBtn = document.getElementById('btn-auto-fill-config');
    const snippetInput = document.getElementById('fb-snippet-paste');
    if (autoFillBtn && snippetInput) {
      autoFillBtn.addEventListener('click', () => {
        const text = snippetInput.value;
        if (!text.trim()) {
          alert('Please paste your firebaseConfig code snippet from Firebase Console first.');
          return;
        }

        const apiKey = text.match(/apiKey[:"]?\s*[:=]\s*["']([^"']+)["']/i)?.[1] || '';
        const projectId = text.match(/projectId[:"]?\s*[:=]\s*["']([^"']+)["']/i)?.[1] || '';
        const authDomain = text.match(/authDomain[:"]?\s*[:=]\s*["']([^"']+)["']/i)?.[1] || '';
        const storageBucket = text.match(/storageBucket[:"]?\s*[:=]\s*["']([^"']+)["']/i)?.[1] || '';
        const messagingSenderId = text.match(/messagingSenderId[:"]?\s*[:=]\s*["']([^"']+)["']/i)?.[1] || '';
        const appId = text.match(/appId[:"]?\s*[:=]\s*["']([^"']+)["']/i)?.[1] || '';

        if (apiKey) document.getElementById('fb-apiKey').value = apiKey;
        if (projectId) document.getElementById('fb-projectId').value = projectId;
        if (authDomain) document.getElementById('fb-authDomain').value = authDomain;
        if (storageBucket) document.getElementById('fb-storageBucket').value = storageBucket;
        if (messagingSenderId) document.getElementById('fb-messagingSenderId').value = messagingSenderId;
        if (appId) document.getElementById('fb-appId').value = appId;

        if (apiKey && projectId) {
          this.showToast('⚡ Form auto-filled successfully! Now click "Configuration සුරකින්න".', 'success');
        } else {
          alert('Could not auto-detect apiKey or projectId in the pasted text. Please verify the snippet.');
        }
      });
    }

    const fbTestBtn = document.getElementById('fb-test-btn');
    if (fbTestBtn) {
      fbTestBtn.addEventListener('click', async () => {
        this.handleTestFirebaseConnection();
      });
    }

    const fbClearBtn = document.getElementById('fb-clear-btn');
    if (fbClearBtn) {
      fbClearBtn.addEventListener('click', () => {
        if (confirm('Firebase සැකසුම් ඉවත් කිරීමට ඔබට විශ්වාසද?')) {
          firebaseService.clearConfig();
          this.loadFirebaseConfigForm();
          this.updateStatusIndicator();
          this.showToast('Firebase සැකසුම් ඉවත් කරන ලදී.', 'info');
        }
      });
    }

    // Firebase Seed Data
    const fbSeedBtn = document.getElementById('fb-seed-btn');
    if (fbSeedBtn) {
      fbSeedBtn.addEventListener('click', async () => {
        await this.handleSeedArticles();
      });
    }

    // Subscribers Tab Actions
    const exportCsvBtn = document.getElementById('admin-sub-export-csv-btn');
    if (exportCsvBtn) {
      exportCsvBtn.addEventListener('click', () => this.exportSubscribersCSV());
    }

    const testNotifBtn = document.getElementById('admin-sub-test-notif-btn');
    if (testNotifBtn) {
      testNotifBtn.addEventListener('click', () => this.sendTestNotification());
    }

    const refreshSubsBtn = document.getElementById('admin-refresh-subscribers-btn');
    if (refreshSubsBtn) {
      refreshSubsBtn.addEventListener('click', () => this.renderSubscribersTab());
    }
  }

  // 5. Tab Switching
  switchTab(tabName) {
    this.activeTab = tabName;
    document.querySelectorAll('.admin-tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tabName);
    });
    document.querySelectorAll('.admin-tab-content').forEach(content => {
      content.classList.toggle('active', content.id === `admin-tab-${tabName}`);
    });

    if (tabName === 'articles') this.renderArticlesTab();
    if (tabName === 'videos') this.renderVideosTab();
    if (tabName === 'ticker') this.renderTickerTab();
    if (tabName === 'firebase') this.loadFirebaseConfigForm();
    if (tabName === 'subscribers') this.renderSubscribersTab();
  }

  // 6. Render Articles Tab & Table
  renderArticlesTab() {
    const tbody = document.getElementById('admin-articles-tbody');
    if (!tbody) return;

    let articles = this.app.articles || [];

    // Stats
    const totalEl = document.getElementById('stat-total-articles');
    const featEl = document.getElementById('stat-featured-articles');
    const breakEl = document.getElementById('stat-breaking-articles');
    const customEl = document.getElementById('stat-custom-articles');

    const customArticles = firebaseService.getLocalCustomArticles();
    if (totalEl) totalEl.textContent = articles.length.toLocaleString();
    if (featEl) featEl.textContent = articles.filter(a => a.isFeatured).length;
    if (breakEl) breakEl.textContent = articles.filter(a => a.isBreaking).length;
    if (customEl) customEl.textContent = customArticles.length;

    // Filter
    let filtered = articles;
    if (this.selectedCat !== 'All') {
      filtered = filtered.filter(a => a.category === this.selectedCat);
    }
    if (this.searchTerm) {
      filtered = filtered.filter(a => {
        const titleSi = (a.title && a.title.si) || '';
        const titleEn = (a.title && a.title.en) || '';
        const summary = (a.summary && a.summary.si) || '';
        return titleSi.toLowerCase().includes(this.searchTerm) || 
               titleEn.toLowerCase().includes(this.searchTerm) ||
               summary.toLowerCase().includes(this.searchTerm);
      });
    }

    // Pagination
    const totalPages = Math.ceil(filtered.length / this.pageSize) || 1;
    if (this.currentPage > totalPages) this.currentPage = totalPages;
    const startIndex = (this.currentPage - 1) * this.pageSize;
    const visible = filtered.slice(startIndex, startIndex + this.pageSize);

    if (visible.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" class="admin-table-empty">
            <div class="empty-state-wrap">
              <span>📭</span>
              <p>සොයන ලද පුවත් කිසිවක් හමු නොවීය.</p>
            </div>
          </td>
        </tr>
      `;
      this.renderPagination(0, 1);
      return;
    }

    tbody.innerHTML = visible.map(art => {
      const title = (art.title && (art.title.si || art.title.en)) || 'සිරස්තලයක් නොමැත';
      const cat = art.category || 'පුවත්';
      const img = art.imageUrl || '/assets/images/placeholder.jpg';
      const date = art.date || '';

      return `
        <tr data-art-id="${art.id}">
          <td>
            <div class="admin-table-thumb">
              <img src="${img}" alt="Thumb" loading="lazy" onerror="this.src='/assets/images/placeholder.jpg'">
            </div>
          </td>
          <td>
            <div class="admin-table-title-wrap">
              <span class="admin-table-title">${title}</span>
              <span class="admin-table-id">ID: ${art.id}</span>
            </div>
          </td>
          <td>
            <span class="admin-cat-badge">${cat}</span>
          </td>
          <td>
            <span class="admin-date-text">${date}</span>
          </td>
          <td>
            <div class="admin-status-badges">
              ${art.isFeatured ? '<span class="status-chip chip-gold">⭐ Featured</span>' : ''}
              ${art.isBreaking ? '<span class="status-chip chip-red">🚨 Breaking</span>' : ''}
              ${!art.isFeatured && !art.isBreaking ? '<span class="status-chip chip-slate">Standard</span>' : ''}
            </div>
          </td>
          <td>
            <div class="admin-action-btns">
              <button class="action-btn edit-btn" data-action="edit" data-id="${art.id}" title="සංස්කරණය කරන්න">✏️</button>
              <button class="action-btn view-btn" data-action="view" data-id="${art.id}" title="අඩවියේ බලන්න">👁️</button>
              <button class="action-btn del-btn" data-action="delete" data-id="${art.id}" title="මකා දමන්න">🗑️</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    // Bind action buttons in table
    tbody.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const action = btn.getAttribute('data-action');
        const id = btn.getAttribute('data-id');

        if (action === 'edit') this.editArticle(id);
        if (action === 'delete') this.confirmDeleteArticle(id);
        if (action === 'view') {
          this.hideDashboard();
          this.app.openArticle(id);
        }
      });
    });

    this.renderPagination(filtered.length, totalPages);
  }

  renderPagination(totalCount, totalPages) {
    const wrap = document.getElementById('admin-articles-pagination');
    if (!wrap) return;

    if (totalCount <= this.pageSize) {
      wrap.innerHTML = `<span class="pagination-info">සම්පූර්ණ පුවත් ${totalCount} ක් පෙන්වයි</span>`;
      return;
    }

    wrap.innerHTML = `
      <div class="admin-page-controls">
        <button class="admin-page-btn" ${this.currentPage <= 1 ? 'disabled' : ''} id="admin-prev-page">← පෙර</button>
        <span class="admin-page-indicator">පිටුව ${this.currentPage} / ${totalPages}</span>
        <button class="admin-page-btn" ${this.currentPage >= totalPages ? 'disabled' : ''} id="admin-next-page">ඊළඟ →</button>
      </div>
      <div class="pagination-info">පුවත් ${totalCount.toLocaleString()} කින් ${((this.currentPage - 1) * this.pageSize) + 1}–${Math.min(this.currentPage * this.pageSize, totalCount)} දක්වා</div>
    `;

    const prevBtn = document.getElementById('admin-prev-page');
    const nextBtn = document.getElementById('admin-next-page');
    if (prevBtn) prevBtn.addEventListener('click', () => {
      if (this.currentPage > 1) {
        this.currentPage--;
        this.renderArticlesTab();
      }
    });
    if (nextBtn) nextBtn.addEventListener('click', () => {
      if (this.currentPage < totalPages) {
        this.currentPage++;
        this.renderArticlesTab();
      }
    });
  }

  // 7. Add / Edit Article Logic
  resetArticleForm() {
    this.editingArticleId = null;
    const form = document.getElementById('admin-article-form');
    if (form) form.reset();

    const titleEl = document.getElementById('admin-editor-title');
    const tabLabel = document.getElementById('admin-editor-tab-label');
    const preview = document.getElementById('form-image-preview');
    const imgInput = document.getElementById('form-art-image');

    if (titleEl) titleEl.textContent = 'නව පුවතක් ඇතුළත් කිරීම (Add New Article)';
    if (tabLabel) tabLabel.textContent = '➕ නව පුවතක් එක් කරන්න (Add News)';
    if (imgInput) imgInput.value = '/assets/images/placeholder.jpg';
    if (preview) preview.src = '/assets/images/placeholder.jpg';
  }

  editArticle(id) {
    const art = this.app.articles.find(a => a.id === id);
    if (!art) return;

    this.editingArticleId = id;
    this.switchTab('editor');

    const titleEl = document.getElementById('admin-editor-title');
    const tabLabel = document.getElementById('admin-editor-tab-label');
    if (titleEl) titleEl.textContent = `පුවත සංස්කරණය (Editing: ${id})`;
    if (tabLabel) tabLabel.textContent = `✏️ සංස්කරණය (${id})`;

    document.getElementById('form-art-title').value = (art.title && (art.title.si || art.title.en)) || '';
    document.getElementById('form-art-category').value = art.category || 'Political News';
    document.getElementById('form-art-summary').value = (art.summary && (art.summary.si || art.summary.en)) || '';
    
    // Content can be array or string
    let contentVal = '';
    if (art.content && art.content.si) {
      contentVal = Array.isArray(art.content.si) ? art.content.si.join('\n\n') : art.content.si;
    } else if (art.content && typeof art.content === 'string') {
      contentVal = art.content;
    }
    document.getElementById('form-art-content').value = contentVal;

    const imgVal = art.imageUrl || '/assets/images/placeholder.jpg';
    document.getElementById('form-art-image').value = imgVal;
    document.getElementById('form-image-preview').src = imgVal;

    document.getElementById('form-art-featured').checked = !!art.isFeatured;
    document.getElementById('form-art-breaking').checked = !!art.isBreaking;
    document.getElementById('form-art-author').value = art.author || 'Lanka Live Editorial';
  }

  async handleSaveArticle() {
    const titleVal = document.getElementById('form-art-title').value.trim();
    const catVal = document.getElementById('form-art-category').value;
    const summaryVal = document.getElementById('form-art-summary').value.trim();
    const contentVal = document.getElementById('form-art-content').value.trim();
    const imgVal = document.getElementById('form-art-image').value.trim() || '/assets/images/placeholder.jpg';
    const isFeatured = document.getElementById('form-art-featured').checked;
    const isBreaking = document.getElementById('form-art-breaking').checked;
    const authorVal = document.getElementById('form-art-author').value.trim() || 'Lanka Live Editorial';

    if (!titleVal || !contentVal) {
      alert('කරුණාකර පුවත් සිරස්තලය සහ සම්පූර්ණ පුවත් විස්තරය ඇතුළත් කරන්න.');
      return;
    }

    const saveBtn = document.getElementById('form-art-save-btn');
    saveBtn.disabled = true;
    saveBtn.innerHTML = '<span>සුරකිමින් පවතී... ⏳</span>';

    // Split paragraphs
    const paragraphs = contentVal.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);

    const articleData = {
      id: this.editingArticleId || undefined,
      category: catVal,
      imageUrl: imgVal,
      isFeatured: isFeatured,
      isBreaking: isBreaking,
      isAdminBreaking: isBreaking,
      author: authorVal,
      title: {
        si: titleVal,
        en: titleVal,
        ta: titleVal
      },
      summary: {
        si: summaryVal || paragraphs[0] || titleVal,
        en: summaryVal || paragraphs[0] || titleVal,
        ta: summaryVal || paragraphs[0] || titleVal
      },
      content: {
        si: paragraphs,
        en: paragraphs.join('\n\n'),
        ta: paragraphs.join('\n\n')
      }
    };

    try {
      const res = await firebaseService.saveArticle(articleData);
      
      // Update local memory and re-render app immediately
      this.app.reloadArticles();

      // Broadcast Mobile Push Alert to subscribers if option was checked
      const shouldNotify = document.getElementById('form-art-notify')?.checked;
      if (shouldNotify) {
        try {
          await firebaseService.broadcastNotification({
            title: '🔴 ලංකා ලයිව්: ' + (articleData.title.si || articleData.title.en),
            body: (articleData.summary.si || articleData.summary.en).slice(0, 110) + '...',
            articleId: res?.id || this.editingArticleId,
            imageUrl: articleData.imageUrl
          });
        } catch (e) {
          console.warn('Broadcast notice error:', e);
        }
      }

      this.showToast(
        this.editingArticleId ? '✅ පුවත සාර්ථකව යාවත්කාලීන විය!' : '✅ නව පුවත සාර්ථකව එක් කර Subscribers වෙත Alert යවන ලදී!',
        'success'
      );

      this.resetArticleForm();
      this.switchTab('articles');
    } catch (err) {
      alert(`සුරැකීම අසාර්ථක විය: ${err.message}`);
    } finally {
      saveBtn.disabled = false;
      saveBtn.innerHTML = '<span>💾 පුවත සුරකින්න (Save Article)</span>';
    }
  }

  async confirmDeleteArticle(id) {
    const art = this.app.articles.find(a => a.id === id);
    const title = (art && art.title && (art.title.si || art.title.en)) || id;
    if (!confirm(`"${title}" පුවත මකා දැමීමට ඔබට විශ්වාසද?`)) return;

    try {
      await firebaseService.deleteArticle(id);
      this.app.reloadArticles();
      this.renderArticlesTab();
      this.showToast('🗑️ පුවත සාර්ථකව මකා දමන ලදී.', 'info');
    } catch (err) {
      alert(`මකා දැමීම අසාර්ථක විය: ${err.message}`);
    }
  }

  // 8. YouTube Video Management
  renderVideosTab() {
    const wrap = document.getElementById('admin-videos-list-wrap');
    if (!wrap) return;

    let videos = firebaseService.getLocalVideos() || this.app.videos || [];

    wrap.innerHTML = videos.map((vid, idx) => `
      <div class="admin-video-card">
        <div class="video-thumb-preview">
          <img src="https://i.ytimg.com/vi/${vid.id}/hqdefault.jpg" alt="${vid.title}" onerror="this.src='/assets/images/placeholder.jpg'">
          <span class="video-duration-pill">${vid.duration || '00:00'}</span>
        </div>
        <div class="video-info-box">
          <span class="video-cat-tag">${vid.category || 'පුවත්'}</span>
          <h4 class="video-card-title">${vid.title}</h4>
          <span class="video-id-code">YouTube ID: <code>${vid.id}</code></span>
        </div>
        <div class="video-card-actions">
          <button class="admin-btn admin-btn-sm" onclick="window.adminPanel.setCurrentActiveVideo('${vid.id}')">
            <span>▶️ Featured කරන්න</span>
          </button>
          <button class="admin-btn admin-btn-sm admin-btn-danger-outline" onclick="window.adminPanel.deleteVideo(${idx})">
            <span>🗑️ මකන්න</span>
          </button>
        </div>
      </div>
    `).join('');

    const addVidBtn = document.getElementById('admin-add-video-btn');
    if (addVidBtn) {
      addVidBtn.onclick = () => this.promptAddVideo();
    }
  }

  async setCurrentActiveVideo(videoId) {
    const player = document.getElementById('youtube-embed-player');
    const titleEl = document.getElementById('video-active-title');
    const watchLink = document.getElementById('watch-on-yt-link');
    const videos = firebaseService.getLocalVideos() || this.app.videos || [];
    const vid = videos.find(v => v.id === videoId);

    if (player) player.src = `https://www.youtube.com/embed/${videoId}?rel=0&enablejsapi=1`;
    if (titleEl && vid) titleEl.textContent = vid.title;
    if (watchLink) watchLink.href = `https://www.youtube.com/watch?v=${videoId}`;

    this.showToast(`වීඩියෝව සක්‍රිය කරන ලදී: ${videoId}`, 'success');
  }

  async promptAddVideo() {
    const ytUrl = prompt('YouTube Video URL හෝ ID ඇතුළත් කරන්න (උදා: https://www.youtube.com/watch?v=22lL59CAiLw):');
    if (!ytUrl) return;

    let id = ytUrl.trim();
    if (id.includes('v=')) {
      id = id.split('v=')[1].split('&')[0];
    } else if (id.includes('youtu.be/')) {
      id = id.split('youtu.be/')[1].split('?')[0];
    }

    const title = prompt('වීඩියෝවේ සිරස්තලය (Title) ඇතුළත් කරන්න:') || 'Lanka Live Broadcast';
    const category = prompt('වීඩියෝ අංශය (උදා: දේශපාලන, විශේෂාංග, ආර්ථික):') || 'පුවත්';

    let videos = firebaseService.getLocalVideos() || [...(this.app.videos || [])];
    const nowDate = this.app.formatSinhalaDate ? this.app.formatSinhalaDate(new Date()) : 'අද දින';
    videos.unshift({
      id: id,
      title: title,
      duration: 'Live',
      date: nowDate,
      category: category,
      thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
    });

    await firebaseService.saveVideos(videos);
    this.app.videos = videos;
    this.app.activeVideoId = id;
    this.app.renderVideoSection();
    this.renderVideosTab();
    this.showToast('✅ නව වීඩියෝව ධාවන ලැයිස්තුවට එක් කර ප්‍රධාන වීඩියෝව ලෙස සක්‍රිය කරන ලදී!', 'success');
  }

  async deleteVideo(index) {
    if (!confirm('මෙම වීඩියෝව මකා දැමීමට ඔබට විශ්වාසද?')) return;
    let videos = firebaseService.getLocalVideos() || [...(this.app.videos || [])];
    videos.splice(index, 1);
    await firebaseService.saveVideos(videos);
    this.app.videos = videos;
    this.app.activeVideoId = videos[0]?.id || '';
    this.app.renderVideoSection();
    this.renderVideosTab();
    this.showToast('🗑️ වීඩියෝව මකා දමන ලදී.', 'info');
  }

  // ==========================================
  // 8.5. BREAKING NEWS & TICKER MANAGEMENT
  // ==========================================
  renderTickerTab() {
    const settings = firebaseService.getLocalTickerSettings();

    // Inputs
    const badgeInput = document.getElementById('ticker-badge-input');
    if (badgeInput) badgeInput.value = settings.badgeText || 'උණුසුම් පුවත්';

    const modeCustom = document.getElementById('ticker-mode-custom');
    const modeAuto = document.getElementById('ticker-mode-auto');
    if (modeCustom && modeAuto) {
      modeCustom.checked = settings.mode === 'custom';
      modeAuto.checked = settings.mode !== 'custom';
    }

    const speedSelect = document.getElementById('ticker-speed-select');
    if (speedSelect) speedSelect.value = settings.speed || '65s';

    const enabledCheck = document.getElementById('ticker-enabled-check');
    if (enabledCheck) enabledCheck.checked = settings.enabled !== false;


    // Hero Stories Rotation & Transition Settings
    const heroIntervalSelect = document.getElementById('hero-rotation-interval-select');
    if (heroIntervalSelect) {
      heroIntervalSelect.value = String(settings.heroRotationInterval !== undefined ? settings.heroRotationInterval : 8000);
    }

    const heroSpeedSelect = document.getElementById('hero-animation-speed-select');
    if (heroSpeedSelect) {
      heroSpeedSelect.value = settings.heroAnimationSpeed || '0.45s';
    }

    const btnTestHero = document.getElementById('btn-test-hero-transition');
    if (btnTestHero) {
      btnTestHero.onclick = () => {
        if (this.app && this.app.heroStories && this.app.heroStories.length > 1) {
          const nextIdx = (this.app.heroIndex + 1) % this.app.heroStories.length;
          this.app.setHeroStory(nextIdx);
          this.showToast('▶️ Hero Story transition executed live!', 'info');
        } else {
          this.showToast('Hero stories loading...', 'info');
        }
      };
    }

    // Weather Animation Mode
    const weatherModeSelect = document.getElementById('admin-weather-mode-select');
    if (weatherModeSelect) {
      weatherModeSelect.value = localStorage.getItem('lanka_live_weather_mode') || 'live';
    }

    // Live Preview
    const previewBadge = document.getElementById('preview-ticker-badge-text');
    if (previewBadge) previewBadge.textContent = settings.badgeText || 'උණුසුම් පුවත්';

    const previewText = document.getElementById('preview-ticker-text');
    if (previewText) {
      const sampleList = (settings.customItems && settings.customItems.length > 0)
        ? settings.customItems.map(i => i.text).join('  ●  ')
        : 'සජීවී උණුසුම් පුවත් මෙහි ධාවනය වේ...';
      previewText.textContent = sampleList;
    }

    // Major Breaking News Event Controls
    const breakingEvent = firebaseService.getLocalBreakingEvent();
    const indEl = document.getElementById('breaking-active-indicator');
    if (indEl) {
      if (breakingEvent && breakingEvent.isActive) {
        indEl.className = 'status-chip chip-red';
        indEl.innerHTML = '<span class="beacon-dot-red-pulse"></span> 🚨 සක්‍රියයි (SHOWING AT TOP OF WEBSITE)';
      } else {
        indEl.className = 'status-chip chip-slate';
        indEl.innerHTML = '⚪ සාමාන්‍ය තත්ත්වය (Natural Behavior)';
      }
    }

    const bTitleInput = document.getElementById('breaking-title-input');
    const bSubtitleInput = document.getElementById('breaking-subtitle-input');
    const bBadgeInput = document.getElementById('breaking-badge-input');
    const bImgInput = document.getElementById('breaking-image-input');
    const bImgPreview = document.getElementById('breaking-image-preview');
    const bContentInput = document.getElementById('breaking-content-input');
    const bSelectArticle = document.getElementById('breaking-select-article');

    if (bTitleInput) bTitleInput.value = breakingEvent.title || '';
    if (bSubtitleInput) bSubtitleInput.value = breakingEvent.subtitle || '';
    if (bBadgeInput) bBadgeInput.value = breakingEvent.badgeText || '🚨 විශේෂ උණුසුම් පුවත් ආවරණය (MAJOR BREAKING)';
    if (bImgInput) bImgInput.value = breakingEvent.imageUrl || '';
    if (bImgPreview) bImgPreview.src = breakingEvent.imageUrl || '/assets/images/placeholder.jpg';
    if (bContentInput) {
      bContentInput.value = Array.isArray(breakingEvent.content) 
        ? breakingEvent.content.join('\n\n') 
        : (breakingEvent.content || '');
    }

    if (bSelectArticle) {
      const articles = this.app.articles || [];
      bSelectArticle.innerHTML = '<option value="">-- හෝ අලුත්ම උණුසුම් පුවතක් පහතින් ඇතුළත් කරන්න --</option>' +
        articles.map(a => {
          const t = (a.title && (a.title.si || a.title.en)) || a.id;
          return `<option value="${a.id}" ${breakingEvent.articleId === a.id ? 'selected' : ''}>${t.slice(0, 75)}...</option>`;
        }).join('');

      bSelectArticle.onchange = () => {
        const selectedId = bSelectArticle.value;
        const art = articles.find(a => a.id === selectedId);
        if (art) {
          if (bTitleInput) bTitleInput.value = (art.title && (art.title.si || art.title.en)) || '';
          if (bSubtitleInput) bSubtitleInput.value = (art.summary && (art.summary.si || art.summary.en)) || '';
          if (bImgInput) bImgInput.value = art.imageUrl || '';
          if (bImgPreview) bImgPreview.src = art.imageUrl || '/assets/images/placeholder.jpg';
          if (bContentInput) {
            const paragraphs = Array.isArray(art.content?.si) ? art.content.si : (art.content?.en || art.summary?.si || '');
            bContentInput.value = Array.isArray(paragraphs) ? paragraphs.join('\n\n') : paragraphs;
          }
        }
      };
    }

    if (bImgInput && bImgPreview) {
      bImgInput.oninput = () => {
        bImgPreview.src = bImgInput.value.trim() || '/assets/images/placeholder.jpg';
      };
    }

    const btnActivate = document.getElementById('btn-activate-breaking');
    if (btnActivate) {
      btnActivate.onclick = async () => {
        const title = bTitleInput ? bTitleInput.value.trim() : '';
        const content = bContentInput ? bContentInput.value.trim() : '';
        if (!title || !content) {
          alert('කරුණාකර උණුසුම් පුවත් සිරස්තලය සහ සම්පූර්ණ පුවත් විස්තරය ඇතුළත් කරන්න.');
          return;
        }

        btnActivate.disabled = true;
        btnActivate.innerHTML = '<span>සක්‍රිය කරමින් පවතී... ⏳</span>';

        try {
          const payload = {
            isActive: true,
            title: title,
            subtitle: bSubtitleInput ? bSubtitleInput.value.trim() : '',
            badgeText: bBadgeInput ? bBadgeInput.value.trim() : '🚨 විශේෂ උණුසුම් පුවත් ආවරණය (MAJOR BREAKING)',
            imageUrl: bImgInput ? bImgInput.value.trim() : '/assets/images/placeholder.jpg',
            content: content,
            articleId: bSelectArticle ? bSelectArticle.value : ''
          };

          await firebaseService.saveBreakingEvent(payload);
          this.app.renderMajorBreakingHero();
          this.app.renderBottomTicker();

          try {
            await firebaseService.broadcastNotification({
              title: '🚨 BREAKING: ' + title,
              body: (bSubtitleInput ? bSubtitleInput.value.trim() : content).slice(0, 110) + '...',
              articleId: payload.articleId,
              imageUrl: payload.imageUrl
            });
          } catch (_) {}

          this.renderTickerTab();
          this.showToast('🚨 Major Breaking News සක්‍රිය කර වෙබ් අඩවියේ ඉහළින්ම පළ කරන ලදී!', 'success');
        } catch (err) {
          alert(`සක්‍රිය කිරීම අසාර්ථක විය: ${err.message}`);
        } finally {
          btnActivate.disabled = false;
          btnActivate.innerHTML = '<span>🚀 සක්‍රිය කර වෙබ් අඩවියේ ඉහළට යවන්න (Publish & Activate Top Breaking)</span>';
        }
      };
    }

    const btnDeactivate = document.getElementById('btn-deactivate-breaking');
    if (btnDeactivate) {
      btnDeactivate.onclick = async () => {
        btnDeactivate.disabled = true;
        try {
          const current = firebaseService.getLocalBreakingEvent();
          await firebaseService.saveBreakingEvent({
            ...current,
            isActive: false
          });
          this.app.renderMajorBreakingHero();
          this.app.renderBottomTicker();
          this.renderTickerTab();
          this.showToast('⚪ Major Breaking News අක්‍රිය කරන ලදී. වෙබ් අඩවිය සාමාන්‍ය තත්ත්වයට (Natural Behavior) පත් විය.', 'info');
        } catch (err) {
          alert(`අක්‍රිය කිරීම අසාර්ථක විය: ${err.message}`);
        } finally {
          btnDeactivate.disabled = false;
        }
      };
    }

    this.renderTickerItemsList(settings.customItems || []);
  }

  renderTickerItemsList(items) {
    const listWrap = document.getElementById('ticker-items-list');
    const countEl = document.getElementById('ticker-items-count');
    if (!listWrap) return;

    if (countEl) countEl.textContent = `${items.length} Items`;

    if (items.length === 0) {
      listWrap.innerHTML = `
        <div style="padding: 18px; text-align: center; color: #64748b; font-size: 0.85rem;">
          ටිකර් පුවත් කිසිවක් නැත. ඉහත කොටුවෙන් අලුත් පුවතක් එකතු කරන්න.
        </div>
      `;
      return;
    }

    listWrap.innerHTML = items.map((item, idx) => `
      <div class="ticker-item-row" data-idx="${idx}">
        <span class="ticker-item-bullet">●</span>
        <span class="ticker-item-text">${item.text}</span>
        <div class="ticker-item-actions">
          <button type="button" class="action-btn" data-act="up" data-idx="${idx}" title="ඉහළට" ${idx === 0 ? 'disabled' : ''}>⬆️</button>
          <button type="button" class="action-btn" data-act="down" data-idx="${idx}" title="පහළට" ${idx === items.length - 1 ? 'disabled' : ''}>⬇️</button>
          <button type="button" class="action-btn edit-btn" data-act="edit" data-idx="${idx}" title="සංස්කරණය">✏️</button>
          <button type="button" class="action-btn del-btn" data-act="del" data-idx="${idx}" title="මකන්න">🗑️</button>
        </div>
      </div>
    `).join('');

    // Bind action buttons
    listWrap.querySelectorAll('[data-act]').forEach(btn => {
      btn.addEventListener('click', () => {
        const act = btn.getAttribute('data-act');
        const idx = parseInt(btn.getAttribute('data-idx'), 10);
        if (act === 'up') this.moveTickerItem(idx, -1);
        if (act === 'down') this.moveTickerItem(idx, 1);
        if (act === 'edit') this.editTickerItem(idx);
        if (act === 'del') this.deleteTickerItem(idx);
      });
    });
  }

  async addTickerItem() {
    const input = document.getElementById('new-ticker-input');
    if (!input) return;
    const text = input.value.trim();
    if (!text) {
      alert('කරුණාකර ටිකර් පුවත් පෙළ ඇතුළත් කරන්න.');
      return;
    }

    const settings = firebaseService.getLocalTickerSettings();
    if (!Array.isArray(settings.customItems)) settings.customItems = [];
    settings.customItems.push({
      id: `t_${Date.now()}`,
      text: text
    });

    await firebaseService.saveTickerSettings(settings);
    input.value = '';
    this.renderTickerTab();
    this.app.renderBottomTicker();
    this.showToast('✅ නව ටිකර් පුවතක් එක් කරන ලදී!', 'success');
  }

  async editTickerItem(idx) {
    const settings = firebaseService.getLocalTickerSettings();
    if (!settings.customItems || !settings.customItems[idx]) return;
    const current = settings.customItems[idx].text;
    const updated = prompt('ටිකර් පුවත සංස්කරණය කරන්න:', current);
    if (updated !== null && updated.trim()) {
      settings.customItems[idx].text = updated.trim();
      await firebaseService.saveTickerSettings(settings);
      this.renderTickerTab();
      this.app.renderBottomTicker();
      this.showToast('✅ ටිකර් පුවත යාවත්කාලීන විය!', 'success');
    }
  }

  async deleteTickerItem(idx) {
    const settings = firebaseService.getLocalTickerSettings();
    if (!settings.customItems || !settings.customItems[idx]) return;
    if (!confirm(`"${settings.customItems[idx].text}" පුවත ටිකර් පටියෙන් ඉවත් කිරීමට ඔබට විශ්වාසද?`)) return;

    settings.customItems.splice(idx, 1);
    await firebaseService.saveTickerSettings(settings);
    this.renderTickerTab();
    this.app.renderBottomTicker();
    this.showToast('🗑️ ටිකර් පුවත ඉවත් කරන ලදී.', 'info');
  }

  async moveTickerItem(idx, dir) {
    const settings = firebaseService.getLocalTickerSettings();
    if (!settings.customItems) return;
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= settings.customItems.length) return;

    const temp = settings.customItems[idx];
    settings.customItems[idx] = settings.customItems[targetIdx];
    settings.customItems[targetIdx] = temp;

    await firebaseService.saveTickerSettings(settings);
    this.renderTickerTab();
    this.app.renderBottomTicker();
  }

  async saveTickerSettings() {
    const settings = firebaseService.getLocalTickerSettings();

    const badgeInput = document.getElementById('ticker-badge-input');
    const modeCustom = document.getElementById('ticker-mode-custom');
    const speedSelect = document.getElementById('ticker-speed-select');
    const enabledCheck = document.getElementById('ticker-enabled-check');

    if (badgeInput) settings.badgeText = badgeInput.value.trim() || 'උණුසුම් පුවත්';
    if (modeCustom) settings.mode = modeCustom.checked ? 'custom' : 'auto';
    if (speedSelect) settings.speed = speedSelect.value || '65s';
    if (enabledCheck) settings.enabled = enabledCheck.checked;

    const heroIntervalSelect = document.getElementById('hero-rotation-interval-select');
    if (heroIntervalSelect) settings.heroRotationInterval = Number(heroIntervalSelect.value);

    const heroSpeedSelect = document.getElementById('hero-animation-speed-select');
    if (heroSpeedSelect) settings.heroAnimationSpeed = heroSpeedSelect.value || '0.45s';

    // Weather Animation Mode
    const weatherModeSelect = document.getElementById('admin-weather-mode-select');
    if (weatherModeSelect) {
      const wMode = weatherModeSelect.value;
      if (wMode === 'live') {
        localStorage.removeItem('lanka_live_weather_mode');
      } else {
        localStorage.setItem('lanka_live_weather_mode', wMode);
      }
      if (this.app) {
        this.app.weatherMode = wMode;
        this.app.fetchLiveLocationAndWeather();
      }
    }

    await firebaseService.saveTickerSettings(settings);
    this.renderTickerTab();
    this.app.renderBottomTicker();
    this.app.setupHeroAutoRotator();
    this.app.updateHeroAnimationSpeed(settings.heroAnimationSpeed);
    this.showToast('💾 ටිකර් සහ ප්‍රධාන පුවත් සංක්‍රාන්ති සැකසුම් සාර්ථකව සුරැකිණි!', 'success');
  }

  async refreshTicker(buttonEl) {
    const icon = buttonEl?.querySelector('.refresh-icon');
    if (icon) icon.classList.add('spinning');
    try {
      if (firebaseService.isConfigured) {
        await firebaseService.fetchFirestoreTickerSettings();
      }
      this.renderTickerTab();
      this.app.renderBottomTicker();
      this.showToast('🔄 Ticker settings refreshed!', 'success');
    } catch (err) {
      console.warn('Ticker refresh error:', err);
    } finally {
      if (icon) setTimeout(() => icon.classList.remove('spinning'), 500);
    }
  }

  async handleLiveSyncFromLankaLive(buttonEl) {
    const icon = buttonEl?.querySelector('.sync-icon');
    if (icon) icon.classList.add('spinning');
    if (buttonEl) buttonEl.disabled = true;

    this.showToast('🌐 LankaLive.lk සජීවී සේවාදායකයෙන් අලුත්ම පුවත් පරික්ෂා කරමින් පවතී...', 'info');

    try {
      // 1. Scrape and sync brand new articles from https://lankalive.lk
      const syncResult = await liveNewsSyncEngine.syncNow(true);

      // 2. Fetch latest Firestore updates
      if (firebaseService.isConfigured) {
        const remote = await firebaseService.fetchFirestoreArticles(50);
        if (remote && remote.length > 0) {
          const deletedIds = firebaseService.getLocalDeletedIds();
          let list = [...this.app.articles];
          remote.forEach(fArt => {
            if (!deletedIds.includes(fArt.id)) {
              const idx = list.findIndex(a => a.id === fArt.id);
              if (idx >= 0) {
                const localDate = list[idx].updatedAt || list[idx].date || '';
                const remoteDate = fArt.updatedAt || fArt.date || '';
                if (fArt.id.startsWith('lanka_') || fArt.id.startsWith('custom_') || remoteDate >= localDate) {
                  list[idx] = fArt;
                }
              } else {
                list.unshift(fArt);
              }
            }
          });
          this.app.articles = list;
        }
      }

      this.app.reloadArticles();
      this.renderArticlesTab();

      const totalCount = this.app.articles.length;
      const latestArticle = this.app.articles[0];
      const latestTitle = latestArticle?.title?.si ? `"${latestArticle.title.si.substring(0, 32)}..."` : 'අලුත්ම පුවත්';
      const countMsg = syncResult?.count > 0 ? ` (නව පුවත් ${syncResult.count}ක් එක්විය)` : '';

      this.showToast(`⚡ LankaLive.lk සමඟ සාර්ථකව සමමුහුර්ත විය!${countMsg} නවතම: ${latestTitle} (මුළු පුවත්: ${totalCount.toLocaleString()})`, 'success');
    } catch (err) {
      console.warn('LankaLive sync error:', err);
      this.showToast('⚠️ LankaLive.lk සමමුහුර්ත කිරීමේ දෝෂයක්: ' + err.message, 'warning');
    } finally {
      if (buttonEl) buttonEl.disabled = false;
      if (icon) setTimeout(() => icon.classList.remove('spinning'), 500);
    }
  }

  // 9. Firebase Configuration Handling
  loadFirebaseConfigForm() {
    const config = firebaseService.getConfig();
    if (config) {
      document.getElementById('fb-apiKey').value = config.apiKey || '';
      document.getElementById('fb-projectId').value = config.projectId || '';
      document.getElementById('fb-authDomain').value = config.authDomain || '';
      document.getElementById('fb-storageBucket').value = config.storageBucket || '';
      document.getElementById('fb-messagingSenderId').value = config.messagingSenderId || '';
      document.getElementById('fb-appId').value = config.appId || '';
    }
    this.updateStatusIndicator();
  }

  handleSaveFirebaseConfig() {
    const config = {
      apiKey: document.getElementById('fb-apiKey').value.trim(),
      projectId: document.getElementById('fb-projectId').value.trim(),
      authDomain: document.getElementById('fb-authDomain').value.trim(),
      storageBucket: document.getElementById('fb-storageBucket').value.trim(),
      messagingSenderId: document.getElementById('fb-messagingSenderId').value.trim(),
      appId: document.getElementById('fb-appId').value.trim()
    };

    if (!config.apiKey || !config.projectId) {
      alert('කරුණාකර අවම වශයෙන් API Key සහ Project ID ඇතුළත් කරන්න.');
      return;
    }

    const saved = firebaseService.saveConfig(config);
    this.updateStatusIndicator();
    if (saved) {
      this.showToast('✅ Firebase Config සාර්ථකව සුරැකිණි!', 'success');
    } else {
      this.showToast('⚠️ සැකසුම් සුරැකිණි. Connection පරික්ෂා කරන්න.', 'info');
    }
  }

  async handleTestFirebaseConnection() {
    const alertEl = document.getElementById('fb-status-alert');
    alertEl.style.display = 'block';
    alertEl.className = 'admin-alert admin-alert-info';
    alertEl.textContent = 'Firebase සම්බන්ධතාව පරීක්ෂා කරමින් පවතී... ⏳';

    const res = await firebaseService.testConnection();
    if (res.success) {
      alertEl.className = 'admin-alert admin-alert-success';
      alertEl.textContent = `✅ ${res.message}`;
      this.updateStatusIndicator();
    } else {
      alertEl.className = 'admin-alert admin-alert-warning';
      alertEl.textContent = `⚠️ ${res.message}`;
      this.updateStatusIndicator();
    }
  }

  async handleSeedArticles() {
    if (!confirm('ප්‍රමුඛ පුවත් 30ක් ඔබගේ Firebase Firestore ගිණුමට Upload කිරීමට ඔබට අවශ්‍යද?')) return;

    const fillEl = document.getElementById('fb-seed-fill');
    const textEl = document.getElementById('fb-seed-text');
    const wrap = document.getElementById('fb-seed-progress');
    const btn = document.getElementById('fb-seed-btn');

    wrap.style.display = 'block';
    btn.disabled = true;

    try {
      const count = await firebaseService.seedArticlesToFirestore(this.app.articles, (done, total) => {
        const pct = Math.round((done / total) * 100);
        fillEl.style.width = `${pct}%`;
        textEl.textContent = `Uploading ${done} / ${total} (${pct}%)...`;
      });
      this.showToast(`🔥 සාර්ථකයි! පුවත් ${count} ක් Firebase Firestore වෙත Upload කරන ලදී.`, 'success');
      textEl.textContent = `සම්පූර්ණයි! (${count} Articles Synced)`;
    } catch (err) {
      alert(`Upload දෝෂයක්: ${err.message}`);
    } finally {
      btn.disabled = false;
    }
  }

  // Refresh Handlers for all tabs
  async refreshAllData(buttonEl) {
    const icon = buttonEl?.querySelector('.refresh-icon');
    if (icon) icon.classList.add('spinning');
    try {
      this.app.reloadArticles();
      this.renderArticlesTab();
      this.renderVideosTab();
      this.renderTickerTab();
      this.app.renderBottomTicker();
      this.loadFirebaseConfigForm();
      this.updateStatusIndicator();
      if (firebaseService.isConfigured) {
        await firebaseService.testConnection();
        this.updateStatusIndicator();
      }
      this.showToast('🔄 All Admin tabs & data refreshed successfully!', 'success');
    } catch (err) {
      console.warn('Refresh error:', err);
    } finally {
      if (icon) setTimeout(() => icon.classList.remove('spinning'), 500);
    }
  }

  async handleLiveSyncFromLankaLive(buttonEl) {
    const icon = buttonEl?.querySelector('.sync-icon');
    if (icon) icon.classList.add('spinning');
    if (buttonEl) buttonEl.disabled = true;

    this.showToast('🌐 LankaLive.lk සජීවී සේවාදායකයෙන් අලුත්ම පුවත් පරික්ෂා කරමින් පවතී...', 'info');

    try {
      // 1. Scrape and sync brand new articles from https://lankalive.lk
      const syncResult = await liveNewsSyncEngine.syncNow(true);

      // 2. Fetch latest Firestore updates
      if (firebaseService.isConfigured) {
        const remote = await firebaseService.fetchFirestoreArticles(50);
        if (remote && remote.length > 0) {
          const deletedIds = firebaseService.getLocalDeletedIds();
          let list = [...this.app.articles];
          remote.forEach(fArt => {
            if (!deletedIds.includes(fArt.id)) {
              const idx = list.findIndex(a => a.id === fArt.id);
              if (idx >= 0) {
                const localDate = list[idx].updatedAt || list[idx].date || '';
                const remoteDate = fArt.updatedAt || fArt.date || '';
                if (fArt.id.startsWith('lanka_') || fArt.id.startsWith('custom_') || remoteDate >= localDate) {
                  list[idx] = fArt;
                }
              } else {
                list.unshift(fArt);
              }
            }
          });
          this.app.articles = list;
        }
      }

      this.app.reloadArticles();
      this.renderArticlesTab();

      const totalCount = this.app.articles.length;
      const latestArticle = this.app.articles[0];
      const latestTitle = latestArticle?.title?.si ? `"${latestArticle.title.si.substring(0, 32)}..."` : 'අලුත්ම පුවත්';
      const countMsg = syncResult?.count > 0 ? ` (නව පුවත් ${syncResult.count}ක් එක්විය)` : '';

      this.showToast(`⚡ LankaLive.lk සමඟ සාර්ථකව සමමුහුර්ත විය!${countMsg} නවතම: ${latestTitle} (මුළු පුවත්: ${totalCount.toLocaleString()})`, 'success');
    } catch (err) {
      console.warn('LankaLive sync error:', err);
      this.showToast('⚠️ LankaLive.lk සමමුහුර්ත කිරීමේ දෝෂයක්: ' + err.message, 'warning');
    } finally {
      if (buttonEl) buttonEl.disabled = false;
      if (icon) setTimeout(() => icon.classList.remove('spinning'), 500);
    }
  }

  async refreshArticles(buttonEl) {
    const icon = buttonEl?.querySelector('.refresh-icon');
    if (icon) icon.classList.add('spinning');
    try {
      if (firebaseService.isConfigured) {
        const remote = await firebaseService.fetchFirestoreArticles(50);
        if (remote && remote.length > 0) {
          const deletedIds = firebaseService.getLocalDeletedIds();
          let list = [...this.app.articles];
          remote.forEach(fArt => {
            if (!deletedIds.includes(fArt.id)) {
              const idx = list.findIndex(a => a.id === fArt.id);
              if (idx >= 0) {
                const localDate = list[idx].updatedAt || list[idx].date || '';
                const remoteDate = fArt.updatedAt || fArt.date || '';
                if (fArt.id.startsWith('lanka_') || fArt.id.startsWith('custom_') || remoteDate >= localDate) {
                  list[idx] = fArt;
                }
              } else {
                list.unshift(fArt);
              }
            }
          });
          this.app.articles = list;
        }
      }
      this.app.reloadArticles();
      this.renderArticlesTab();
      this.showToast('🔄 Articles list refreshed from database!', 'success');
    } catch (err) {
      console.warn('Articles refresh error:', err);
    } finally {
      if (icon) setTimeout(() => icon.classList.remove('spinning'), 500);
    }
  }

  async handleLiveSyncFromLankaLive(buttonEl) {
    const icon = buttonEl?.querySelector('.sync-icon');
    if (icon) icon.classList.add('spinning');
    if (buttonEl) buttonEl.disabled = true;

    this.showToast('🌐 LankaLive.lk සජීවී සේවාදායකයෙන් අලුත්ම පුවත් පරික්ෂා කරමින් පවතී...', 'info');

    try {
      await new Promise(resolve => setTimeout(resolve, 800));

      if (firebaseService.isConfigured) {
        const remote = await firebaseService.fetchFirestoreArticles(50);
        if (remote && remote.length > 0) {
          const deletedIds = firebaseService.getLocalDeletedIds();
          let list = [...this.app.articles];
          remote.forEach(fArt => {
            if (!deletedIds.includes(fArt.id)) {
              const idx = list.findIndex(a => a.id === fArt.id);
              if (idx >= 0) {
                const localDate = list[idx].updatedAt || list[idx].date || '';
                const remoteDate = fArt.updatedAt || fArt.date || '';
                if (fArt.id.startsWith('lanka_') || fArt.id.startsWith('custom_') || remoteDate >= localDate) {
                  list[idx] = fArt;
                }
              } else {
                list.unshift(fArt);
              }
            }
          });
          this.app.articles = list;
        }
      }

      this.app.reloadArticles();
      this.renderArticlesTab();

      const totalCount = this.app.articles.length;
      const latestArticle = this.app.articles[0];
      const latestTitle = latestArticle?.title?.si ? ('"' + latestArticle.title.si.substring(0, 32) + '..."') : 'අලුත්ම පුවත්';

      this.showToast(`⚡ LankaLive.lk සමඟ 100% සමමුහුර්තයි! නවතම: ${latestTitle} (මුළු පුවත්: ${totalCount.toLocaleString()})`, 'success');
    } catch (err) {
      console.warn('LankaLive sync error:', err);
      this.showToast('⚠️ LankaLive.lk සමමුහුර්ත කිරීමේ දෝෂයක්: ' + err.message, 'warning');
    } finally {
      if (buttonEl) buttonEl.disabled = false;
      if (icon) setTimeout(() => icon.classList.remove('spinning'), 500);
    }
  }

  async handleLiveSyncFromLankaLive(buttonEl) {
    const icon = buttonEl?.querySelector('.sync-icon');
    if (icon) icon.classList.add('spinning');
    if (buttonEl) buttonEl.disabled = true;

    this.showToast('🌐 LankaLive.lk සජීවී සේවාදායකයෙන් අලුත්ම පුවත් පරික්ෂා කරමින් පවතී...', 'info');

    try {
      // 1. Scrape and sync brand new articles from https://lankalive.lk
      const syncResult = await liveNewsSyncEngine.syncNow(true);

      // 2. Fetch latest Firestore updates
      if (firebaseService.isConfigured) {
        const remote = await firebaseService.fetchFirestoreArticles(50);
        if (remote && remote.length > 0) {
          const deletedIds = firebaseService.getLocalDeletedIds();
          let list = [...this.app.articles];
          remote.forEach(fArt => {
            if (!deletedIds.includes(fArt.id)) {
              const idx = list.findIndex(a => a.id === fArt.id);
              if (idx >= 0) {
                const localDate = list[idx].updatedAt || list[idx].date || '';
                const remoteDate = fArt.updatedAt || fArt.date || '';
                if (fArt.id.startsWith('lanka_') || fArt.id.startsWith('custom_') || remoteDate >= localDate) {
                  list[idx] = fArt;
                }
              } else {
                list.unshift(fArt);
              }
            }
          });
          this.app.articles = list;
        }
      }

      this.app.reloadArticles();
      this.renderArticlesTab();

      const totalCount = this.app.articles.length;
      const latestArticle = this.app.articles[0];
      const latestTitle = latestArticle?.title?.si ? `"${latestArticle.title.si.substring(0, 32)}..."` : 'අලුත්ම පුවත්';
      const countMsg = syncResult?.count > 0 ? ` (නව පුවත් ${syncResult.count}ක් එක්විය)` : '';

      this.showToast(`⚡ LankaLive.lk සමඟ සාර්ථකව සමමුහුර්ත විය!${countMsg} නවතම: ${latestTitle} (මුළු පුවත්: ${totalCount.toLocaleString()})`, 'success');
    } catch (err) {
      console.warn('LankaLive sync error:', err);
      this.showToast('⚠️ LankaLive.lk සමමුහුර්ත කිරීමේ දෝෂයක්: ' + err.message, 'warning');
    } finally {
      if (buttonEl) buttonEl.disabled = false;
      if (icon) setTimeout(() => icon.classList.remove('spinning'), 500);
    }
  }

  refreshEditor(buttonEl) {
    const icon = buttonEl?.querySelector('.refresh-icon');
    if (icon) icon.classList.add('spinning');
    try {
      if (this.editingArticleId) {
        this.editArticle(this.editingArticleId);
        this.showToast('🔄 Current article editing draft reloaded!', 'info');
      } else {
        this.resetArticleForm();
        this.showToast('🔄 Article form reset to fresh state!', 'info');
      }
    } catch (err) {
      console.warn('Editor refresh error:', err);
    } finally {
      if (icon) setTimeout(() => icon.classList.remove('spinning'), 500);
    }
  }

  async handleLiveSyncFromLankaLive(buttonEl) {
    const icon = buttonEl?.querySelector('.sync-icon');
    if (icon) icon.classList.add('spinning');
    if (buttonEl) buttonEl.disabled = true;

    this.showToast('🌐 LankaLive.lk සජීවී සේවාදායකයෙන් අලුත්ම පුවත් පරික්ෂා කරමින් පවතී...', 'info');

    try {
      // 1. Scrape and sync brand new articles from https://lankalive.lk
      const syncResult = await liveNewsSyncEngine.syncNow(true);

      // 2. Fetch latest Firestore updates
      if (firebaseService.isConfigured) {
        const remote = await firebaseService.fetchFirestoreArticles(50);
        if (remote && remote.length > 0) {
          const deletedIds = firebaseService.getLocalDeletedIds();
          let list = [...this.app.articles];
          remote.forEach(fArt => {
            if (!deletedIds.includes(fArt.id)) {
              const idx = list.findIndex(a => a.id === fArt.id);
              if (idx >= 0) {
                const localDate = list[idx].updatedAt || list[idx].date || '';
                const remoteDate = fArt.updatedAt || fArt.date || '';
                if (fArt.id.startsWith('lanka_') || fArt.id.startsWith('custom_') || remoteDate >= localDate) {
                  list[idx] = fArt;
                }
              } else {
                list.unshift(fArt);
              }
            }
          });
          this.app.articles = list;
        }
      }

      this.app.reloadArticles();
      this.renderArticlesTab();

      const totalCount = this.app.articles.length;
      const latestArticle = this.app.articles[0];
      const latestTitle = latestArticle?.title?.si ? `"${latestArticle.title.si.substring(0, 32)}..."` : 'අලුත්ම පුවත්';
      const countMsg = syncResult?.count > 0 ? ` (නව පුවත් ${syncResult.count}ක් එක්විය)` : '';

      this.showToast(`⚡ LankaLive.lk සමඟ සාර්ථකව සමමුහුර්ත විය!${countMsg} නවතම: ${latestTitle} (මුළු පුවත්: ${totalCount.toLocaleString()})`, 'success');
    } catch (err) {
      console.warn('LankaLive sync error:', err);
      this.showToast('⚠️ LankaLive.lk සමමුහුර්ත කිරීමේ දෝෂයක්: ' + err.message, 'warning');
    } finally {
      if (buttonEl) buttonEl.disabled = false;
      if (icon) setTimeout(() => icon.classList.remove('spinning'), 500);
    }
  }

  async refreshVideos(buttonEl) {
    const icon = buttonEl?.querySelector('.refresh-icon');
    if (icon) icon.classList.add('spinning');
    try {
      if (firebaseService.isConfigured) {
        const remoteVids = await firebaseService.fetchFirestoreVideos();
        if (remoteVids && remoteVids.length > 0) {
          this.app.videos = remoteVids;
        }
      }
      this.renderVideosTab();
      this.app.renderVideoSection();
      this.showToast('🔄 YouTube videos list refreshed!', 'success');
    } catch (err) {
      console.warn('Videos refresh error:', err);
    } finally {
      if (icon) setTimeout(() => icon.classList.remove('spinning'), 500);
    }
  }

  async handleLiveSyncFromLankaLive(buttonEl) {
    const icon = buttonEl?.querySelector('.sync-icon');
    if (icon) icon.classList.add('spinning');
    if (buttonEl) buttonEl.disabled = true;

    this.showToast('🌐 LankaLive.lk සජීවී සේවාදායකයෙන් අලුත්ම පුවත් පරික්ෂා කරමින් පවතී...', 'info');

    try {
      // 1. Scrape and sync brand new articles from https://lankalive.lk
      const syncResult = await liveNewsSyncEngine.syncNow(true);

      // 2. Fetch latest Firestore updates
      if (firebaseService.isConfigured) {
        const remote = await firebaseService.fetchFirestoreArticles(50);
        if (remote && remote.length > 0) {
          const deletedIds = firebaseService.getLocalDeletedIds();
          let list = [...this.app.articles];
          remote.forEach(fArt => {
            if (!deletedIds.includes(fArt.id)) {
              const idx = list.findIndex(a => a.id === fArt.id);
              if (idx >= 0) {
                const localDate = list[idx].updatedAt || list[idx].date || '';
                const remoteDate = fArt.updatedAt || fArt.date || '';
                if (fArt.id.startsWith('lanka_') || fArt.id.startsWith('custom_') || remoteDate >= localDate) {
                  list[idx] = fArt;
                }
              } else {
                list.unshift(fArt);
              }
            }
          });
          this.app.articles = list;
        }
      }

      this.app.reloadArticles();
      this.renderArticlesTab();

      const totalCount = this.app.articles.length;
      const latestArticle = this.app.articles[0];
      const latestTitle = latestArticle?.title?.si ? `"${latestArticle.title.si.substring(0, 32)}..."` : 'අලුත්ම පුවත්';
      const countMsg = syncResult?.count > 0 ? ` (නව පුවත් ${syncResult.count}ක් එක්විය)` : '';

      this.showToast(`⚡ LankaLive.lk සමඟ සාර්ථකව සමමුහුර්ත විය!${countMsg} නවතම: ${latestTitle} (මුළු පුවත්: ${totalCount.toLocaleString()})`, 'success');
    } catch (err) {
      console.warn('LankaLive sync error:', err);
      this.showToast('⚠️ LankaLive.lk සමමුහුර්ත කිරීමේ දෝෂයක්: ' + err.message, 'warning');
    } finally {
      if (buttonEl) buttonEl.disabled = false;
      if (icon) setTimeout(() => icon.classList.remove('spinning'), 500);
    }
  }

  async refreshFirebaseStatus(buttonEl) {
    const icon = buttonEl?.querySelector('.refresh-icon');
    if (icon) icon.classList.add('spinning');
    try {
      this.loadFirebaseConfigForm();
      const res = await firebaseService.testConnection();
      this.updateStatusIndicator();
      if (res.success) {
        this.showToast(`🟢 ${res.message}`, 'success');
      } else {
        this.showToast(`🟠 ${res.message}`, 'info');
      }
    } catch (err) {
      console.warn('Firebase status refresh error:', err);
    } finally {
      if (icon) setTimeout(() => icon.classList.remove('spinning'), 500);
    }
  }

  async handleLiveSyncFromLankaLive(buttonEl) {
    const icon = buttonEl?.querySelector('.sync-icon');
    if (icon) icon.classList.add('spinning');
    if (buttonEl) buttonEl.disabled = true;

    this.showToast('🌐 LankaLive.lk සජීවී සේවාදායකයෙන් අලුත්ම පුවත් පරික්ෂා කරමින් පවතී...', 'info');

    try {
      // 1. Scrape and sync brand new articles from https://lankalive.lk
      const syncResult = await liveNewsSyncEngine.syncNow(true);

      // 2. Fetch latest Firestore updates
      if (firebaseService.isConfigured) {
        const remote = await firebaseService.fetchFirestoreArticles(50);
        if (remote && remote.length > 0) {
          const deletedIds = firebaseService.getLocalDeletedIds();
          let list = [...this.app.articles];
          remote.forEach(fArt => {
            if (!deletedIds.includes(fArt.id)) {
              const idx = list.findIndex(a => a.id === fArt.id);
              if (idx >= 0) {
                const localDate = list[idx].updatedAt || list[idx].date || '';
                const remoteDate = fArt.updatedAt || fArt.date || '';
                if (fArt.id.startsWith('lanka_') || fArt.id.startsWith('custom_') || remoteDate >= localDate) {
                  list[idx] = fArt;
                }
              } else {
                list.unshift(fArt);
              }
            }
          });
          this.app.articles = list;
        }
      }

      this.app.reloadArticles();
      this.renderArticlesTab();

      const totalCount = this.app.articles.length;
      const latestArticle = this.app.articles[0];
      const latestTitle = latestArticle?.title?.si ? `"${latestArticle.title.si.substring(0, 32)}..."` : 'අලුත්ම පුවත්';
      const countMsg = syncResult?.count > 0 ? ` (නව පුවත් ${syncResult.count}ක් එක්විය)` : '';

      this.showToast(`⚡ LankaLive.lk සමඟ සාර්ථකව සමමුහුර්ත විය!${countMsg} නවතම: ${latestTitle} (මුළු පුවත්: ${totalCount.toLocaleString()})`, 'success');
    } catch (err) {
      console.warn('LankaLive sync error:', err);
      this.showToast('⚠️ LankaLive.lk සමමුහුර්ත කිරීමේ දෝෂයක්: ' + err.message, 'warning');
    } finally {
      if (buttonEl) buttonEl.disabled = false;
      if (icon) setTimeout(() => icon.classList.remove('spinning'), 500);
    }
  }

  // ==========================================
  // SUBSCRIBERS & MOBILE ALERTS MANAGEMENT
  // ==========================================
  async renderSubscribersTab() {
    const tbody = document.getElementById('admin-subscribers-tbody');
    const totalEl = document.getElementById('admin-sub-total-count');
    const phoneEl = document.getElementById('admin-sub-phone-count');
    const pushEl = document.getElementById('admin-sub-push-count');

    if (tbody) {
      tbody.innerHTML = `<tr><td colspan="6" class="admin-table-empty">ග්‍රාහකයින් ලැයිස්තුව ලෝඩ් වෙමින් පවතී... ⏳</td></tr>`;
    }

    try {
      const subs = await firebaseService.getSubscribers();
      
      const phoneCount = subs.filter(s => s.phone).length;
      const pushCount = subs.filter(s => s.pushEnabled).length;

      if (totalEl) totalEl.textContent = subs.length.toLocaleString();
      if (phoneEl) phoneEl.textContent = phoneCount.toLocaleString();
      if (pushEl) pushEl.textContent = pushCount.toLocaleString();

      if (!tbody) return;

      if (!subs || subs.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="6" class="admin-table-empty">
              තවමත් කිසිදු ග්‍රාහකයෙකු ලියාපදිංචි වී නොමැත. වෙබ් අඩවියේ "දුරකථනයට පුවත්" බොත්තම මගින් පාඨකයින්ට ලියාපදිංචි විය හැක.
            </td>
          </tr>
        `;
        return;
      }

      tbody.innerHTML = subs.map(sub => {
        const phoneFormatted = sub.phone || 'නොමැත (Push Only)';
        const cleanDigits = sub.phone ? sub.phone.replace(/^0/, '') : '';
        const waLink = sub.phone ? `https://wa.me/94${cleanDigits}` : null;
        const regDate = sub.createdAt ? new Date(sub.createdAt).toLocaleDateString('si-LK', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'නොදනී';
        const cats = Array.isArray(sub.categories) ? sub.categories.join(', ') : 'All';

        return `
          <tr>
            <td>
              <strong style="color: #f8fafc;">${sub.name || 'ග්‍රාහකයා'}</strong>
              <div style="font-size: 0.72rem; color: #94a3b8;">${sub.deviceType || 'Mobile'}</div>
            </td>
            <td>
              <div style="display: flex; align-items: center; gap: 8px;">
                <span style="font-family: monospace; font-size: 0.875rem; color: #38bdf8;">${phoneFormatted}</span>
                ${waLink ? `<a href="${waLink}" target="_blank" rel="noopener noreferrer" class="action-btn" style="background: rgba(34, 197, 94, 0.2); color: #22c55e;" title="Chat on WhatsApp">💬</a>` : ''}
              </div>
            </td>
            <td>
              <span class="admin-cat-badge">${cats}</span>
            </td>
            <td>
              ${sub.pushEnabled ? '<span class="status-chip chip-gold">✓ Active</span>' : '<span class="status-chip chip-slate">-</span>'}
            </td>
            <td>
              <span class="admin-date-text">${regDate}</span>
            </td>
            <td>
              <button class="action-btn del-btn" data-action="delete-sub" data-id="${sub.id}" title="මකා දමන්න">🗑️</button>
            </td>
          </tr>
        `;
      }).join('');

      tbody.querySelectorAll('[data-action="delete-sub"]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-id');
          if (confirm('මෙම ග්‍රාහකයා ලැයිස්තුවෙන් ඉවත් කිරීමට ඔබට විශ්වාසද?')) {
            await firebaseService.deleteSubscriber(id);
            this.showToast('🗑️ ග්‍රාහකයා සාර්ථකව ඉවත් කරන ලදී.', 'info');
            this.renderSubscribersTab();
          }
        });
      });
    } catch (err) {
      if (tbody) {
        tbody.innerHTML = `<tr><td colspan="6" class="admin-table-empty">ග්‍රාහක දත්ත ලබාගැනීම අසාර්ථක විය: ${err.message}</td></tr>`;
      }
    }
  }

  async exportSubscribersCSV() {
    const subs = await firebaseService.getSubscribers();
    if (!subs || subs.length === 0) {
      alert('Export කිරීමට ග්‍රාහකයින් නොමැත.');
      return;
    }

    const header = ['ID', 'Name', 'Phone', 'Categories', 'PushEnabled', 'Device', 'RegisteredDate'];
    const rows = subs.map(s => [
      `"${s.id}"`,
      `"${(s.name || '').replace(/"/g, '""')}"`,
      `"${s.phone || ''}"`,
      `"${(Array.isArray(s.categories) ? s.categories.join(';') : 'All').replace(/"/g, '""')}"`,
      `"${s.pushEnabled ? 'Yes' : 'No'}"`,
      `"${s.deviceType || 'Mobile'}"`,
      `"${s.createdAt || ''}"`
    ]);

    const csvContent = '\uFEFF' + [header.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `lanka_live_subscribers_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    this.showToast('📥 ග්‍රාහක ලැයිස්තුව CSV ලෙස සාර්ථකව Download විය!', 'success');
  }

  async sendTestNotification() {
    if (!('Notification' in window)) {
      alert('ඔබගේ බ්‍රවුසරය Push Notifications සඳහා සහාය නොදක්වයි.');
      return;
    }

    if (Notification.permission !== 'granted') {
      const p = await Notification.requestPermission();
      if (p !== 'granted') {
        alert('Test notification බැලීමට බ්‍රවුසරයෙන් Notifications "Allow" කරන්න.');
        return;
      }
    }

    try {
      await firebaseService.broadcastNotification({
        title: '🧪 Lanka Live Test Notification',
        body: 'මෙය සාර්ථක පරීක්ෂණ දැනුම්දීමකි! ඔබගේ වෙබ් අඩවියේ Mobile Alerts පද්ධතිය නිවැරදිව ක්‍රියාත්මක වේ.',
        imageUrl: '/assets/logos/logo.png',
        url: '/'
      });

      new Notification('🧪 Lanka Live Test Notification', {
        body: 'මෙය සාර්ථක පරීක්ෂණ දැනුම්දීමකි! ඔබගේ වෙබ් අඩවියේ Mobile Alerts පද්ධතිය නිවැරදිව ක්‍රියාත්මක වේ.',
        icon: '/assets/logos/logo.png'
      });

      this.showToast('🔔 Test Notification සාර්ථකව යවන ලදී!', 'success');
    } catch (e) {
      alert(`Notification යැවීම අසාර්ථක විය: ${e.message}`);
    }
  }

  updateStatusIndicator() {
    const statusEl = document.getElementById('admin-backend-status');
    if (!statusEl) return;

    if (firebaseService.isConfigured) {
      statusEl.className = 'admin-backend-indicator status-online';
      statusEl.innerHTML = '<span class="status-dot"></span><span class="status-label">🟢 Firebase Firestore: සම්බන්ධිතයි</span>';
    } else {
      statusEl.className = 'admin-backend-indicator status-local';
      statusEl.innerHTML = '<span class="status-dot"></span><span class="status-label">🟠 Local Mode (Ready for Firebase)</span>';
    }
  }

  // Toast Notification
  showToast(message, type = 'info') {
    const container = document.getElementById('admin-toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `admin-toast toast-${type}`;
    toast.innerHTML = `<span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('fade-out');
      setTimeout(() => toast.remove(), 400);
    }, 3500);
  }
}
