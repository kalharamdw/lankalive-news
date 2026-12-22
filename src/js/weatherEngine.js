/**
 * Realistic Weather Atmosphere Engine for Lanka Live
 * Hardware-accelerated 60 FPS HTML5 Canvas physical simulation
 * Features:
 *  - Real-physics multi-depth slanted rain with velocity motion blur & micro-splashes
 *  - Procedural fractal branched electric lightning & atmospheric cloud illumination
 *  - Volumetric crepuscular God rays, anamorphic optical lens flare & solar dust motes
 *  - Rolling atmospheric fog & drift mist
 *  - Twinkling celestial night sky with realistic scintillation & shooting stars
 */

export class RealisticWeatherEngine {
  constructor() {
    this.currentMode = 'live'; // 'rain', 'sun', 'thunder', 'cloudy', 'windy', 'night'
    this.isDay = true; // Day vs Night (synchronized with Sri Lanka Asia/Colombo UTC+5:30)
    this.timeOfDay = 'day'; // 'dawn', 'day', 'dusk', 'night'
    this.canvases = [];
    this.animationFrameId = null;
    this.isRunning = false;
    this.lastTime = performance.now();

    // Thunder state
    this.thunderTimer = 2.5; // seconds until next strike
    this.thunderActive = false;
    this.thunderFrame = 0;
    this.thunderBolt = null;
    this.thunderFlashAlpha = 0;

    // Sun state
    this.solarTime = 0;

    // Wind state (turbulent gusts)
    this.gustTimer = 3.2;
    this.gustActive = false;
    this.gustDuration = 0;

    // Meteor state (night)
    this.meteorTimer = 8;
    this.meteor = null;

    this.initCanvases();
    this.bindEvents();
  }

  initCanvases() {
    const targets = [
      { id: 'finance-weather-canvas', parentId: 'finance-weather-fx', isTopBar: true, isMobile: false },
      { id: 'masthead-weather-canvas', parentId: 'masthead-weather-fx', isTopBar: false, isMobile: false },
      { id: 'mobile-weather-canvas', parentId: 'mobile-weather-fx', isTopBar: true, isMobile: true }
    ];

    let addedAny = false;
    targets.forEach(t => {
      if (this.canvases.some(c => c.canvas && c.canvas.id === t.id)) return;

      const parent = document.getElementById(t.parentId);
      if (!parent) return;

      // Ensure canvas element exists
      let canvas = document.getElementById(t.id);
      if (!canvas) {
        canvas = document.createElement('canvas');
        canvas.id = t.id;
        canvas.className = 'weather-canvas';
        canvas.setAttribute('aria-hidden', 'true');
        parent.innerHTML = '';
        parent.appendChild(canvas);
      }

      const ctx = canvas.getContext('2d', { alpha: true });
      this.canvases.push({
        canvas,
        ctx,
        isTopBar: t.isTopBar,
        isMobile: Boolean(t.isMobile),
        width: 0,
        height: 0,
        dpr: 1,
        particles: [],
        splashes: [],
        dustMotes: [],
        stars: [],
        clouds: [],
        windStreams: [],
        windLeaves: []
      });
      addedAny = true;
    });

    if (addedAny && this.canvases.length > 0) {
      this.resizeAll();
    }
  }

  resizeItem(item) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const parent = item.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const w = Math.max(rect.width || window.innerWidth, 320);
    const h = Math.max(rect.height || (item.isMobile ? 54 : (item.isTopBar ? 38 : 80)), 20);

    item.dpr = dpr;
    item.width = w;
    item.height = h;

    item.canvas.width = Math.round(w * dpr);
    item.canvas.height = Math.round(h * dpr);
    item.canvas.style.width = `${w}px`;
    item.canvas.style.height = `${h}px`;

    item.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Re-seed particles for new dimensions
    this.seedParticlesForItem(item);
  }

  resizeAll() {
    this.canvases.forEach(item => this.resizeItem(item));
  }

  seedParticlesForItem(item) {
    const w = item.width;
    const h = item.height;
    const isTop = item.isTopBar;

    // 1. Rain Particles
    const rainCount = isTop ? Math.round(w / 28) : Math.round(w / 18);
    item.particles = [];
    for (let i = 0; i < rainCount; i++) {
      item.particles.push({
        x: Math.random() * (w + 100) - 50,
        y: Math.random() * h,
        speed: 14 + Math.random() * 12,
        length: isTop ? (14 + Math.random() * 16) : (22 + Math.random() * 26),
        thickness: 0.75 + Math.random() * 0.75,
        alpha: 0.25 + Math.random() * 0.5,
        wind: -(3 + Math.random() * 3) // Angled rain trajectory
      });
    }

    // 2. Solar Dust Motes
    const moteCount = isTop ? 14 : 26;
    item.dustMotes = [];
    for (let i = 0; i < moteCount; i++) {
      item.dustMotes.push({
        x: Math.random() * w,
        y: Math.random() * h,
        radius: 1.2 + Math.random() * 2.2,
        alpha: 0.15 + Math.random() * 0.45,
        vx: (Math.random() - 0.5) * 0.4,
        vy: -(0.2 + Math.random() * 0.4),
        phase: Math.random() * Math.PI * 2,
        pulseSpeed: 1 + Math.random() * 2
      });
    }

    // 3. Stars (Night)
    const starCount = isTop ? 28 : 50;
    item.stars = [];
    for (let i = 0; i < starCount; i++) {
      item.stars.push({
        x: Math.random() * w,
        y: Math.random() * h,
        radius: 0.6 + Math.random() * 1.2,
        baseAlpha: 0.2 + Math.random() * 0.6,
        twinkleSpeed: 1.5 + Math.random() * 3,
        phase: Math.random() * Math.PI * 2
      });
    }

    // 4. Volumetric Procedural Clouds (Cloudy Mode)
    const cloudCount = isTop ? 4 : 6;
    item.clouds = [];
    for (let c = 0; c < cloudCount; c++) {
      const scale = isTop ? (0.6 + Math.random() * 0.35) : (0.9 + Math.random() * 0.5);
      const puffCount = 6 + Math.floor(Math.random() * 4);
      const puffs = [];
      for (let p = 0; p < puffCount; p++) {
        puffs.push({
          dx: (p - puffCount / 2) * (20 * scale) + (Math.random() - 0.5) * (10 * scale),
          dy: (Math.random() - 0.5) * (8 * scale),
          r: (16 + Math.random() * 16) * scale
        });
      }
      item.clouds.push({
        x: (w / cloudCount) * c + (Math.random() - 0.5) * 60,
        y: isTop ? (h * 0.5) : (h * 0.5 + (Math.random() - 0.5) * 14),
        speed: 10 + Math.random() * 14,
        scale,
        opacity: 0.42 + Math.random() * 0.35,
        puffs
      });
    }

    // 5. Aerodynamic Wind Streams (Windy Mode)
    const streamCount = isTop ? 8 : 15;
    item.windStreams = [];
    for (let s = 0; s < streamCount; s++) {
      item.windStreams.push({
        x: Math.random() * (w + 200) - 100,
        y: Math.random() * h,
        length: isTop ? (60 + Math.random() * 90) : (110 + Math.random() * 160),
        speed: 280 + Math.random() * 240,
        amplitude: 3 + Math.random() * 7,
        frequency: 0.02 + Math.random() * 0.02,
        alpha: 0.25 + Math.random() * 0.4,
        hasCurl: Math.random() < 0.35
      });
    }

    // 6. Tumbling Swirling Foliage Leaves (Windy Mode)
    const leafCount = isTop ? 14 : 24;
    const leafHues = ['#16a34a', '#65a30d', '#f59e0b', '#ea580c', '#b91c1c', '#854d0e'];
    item.windLeaves = [];
    for (let j = 0; j < leafCount; j++) {
      item.windLeaves.push({
        x: Math.random() * (w + 100) - 50,
        y: Math.random() * h,
        vx: 190 + Math.random() * 180,
        vy: (Math.random() - 0.5) * 36,
        size: isTop ? (4.5 + Math.random() * 4) : (7 + Math.random() * 6),
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 7,
        flip: Math.random() * Math.PI * 2,
        flipSpeed: 3 + Math.random() * 5,
        hue: leafHues[Math.floor(Math.random() * leafHues.length)],
        opacity: 0.7 + Math.random() * 0.3
      });
    }

    item.splashes = [];
  }

  // Calculates the unobstructed open gap on the masthead between Logo and Social Icons
  getMastheadSunX(width) {
    try {
      const logoEl = document.getElementById('masthead-logo-link');
      const socialEl = document.querySelector('.masthead-social-group');
      const mastheadEl = document.getElementById('site-masthead');
      if (logoEl && socialEl && mastheadEl) {
        const mRect = mastheadEl.getBoundingClientRect();
        const lRect = logoEl.getBoundingClientRect();
        const sRect = socialEl.getBoundingClientRect();

        const rightOfLogo = lRect.right - mRect.left;
        const leftOfSocial = sRect.left - mRect.left;
        const gap = leftOfSocial - rightOfLogo;

        // If open gap between logo and social group exists, place sun cleanly in the center of the gap
        if (gap > 60) {
          return Math.round(rightOfLogo + gap * 0.5);
        }
      }
      // Check left gap between date and logo
      const dateEl = document.getElementById('masthead-date-display');
      if (dateEl && logoEl && mastheadEl) {
        const mRect = mastheadEl.getBoundingClientRect();
        const dRect = dateEl.getBoundingClientRect();
        const lRect = logoEl.getBoundingClientRect();
        const rightOfDate = dRect.right - mRect.left;
        const leftOfLogo = lRect.left - mRect.left;
        const leftGap = leftOfLogo - rightOfDate;
        if (leftGap > 60) {
          return Math.round(rightOfDate + leftGap * 0.5);
        }
      }
    } catch (e) {
      // Fallback
    }
    return Math.round(width * 0.68);
  }

  setMode(mode, isDay = true, timeOfDay = 'day') {
    if (this.canvases.length < 3) {
      this.initCanvases();
    }
    this.currentMode = mode;
    this.isDay = isDay;
    this.timeOfDay = timeOfDay;
    this.thunderActive = false;
    this.thunderBolt = null;
    this.thunderTimer = 2.5 + Math.random() * 3;
    this.resizeAll();

    if (!this.isRunning && mode !== 'disabled') {
      this.start();
    }
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  stop() {
    this.isRunning = false;
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    // Clear all canvases
    this.canvases.forEach(item => {
      item.ctx.clearRect(0, 0, item.width, item.height);
    });
  }

  bindEvents() {
    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => this.resizeAll(), 150);
    }, { passive: true });

    // Pause when tab is hidden to save 100% battery/CPU
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (this.isRunning) {
          cancelAnimationFrame(this.animationFrameId);
          this.isRunning = false;
        }
      } else {
        if (!this.isRunning && this.currentMode !== 'disabled') {
          this.start();
        }
      }
    });
  }

  loop(currentTime) {
    if (!this.isRunning) return;

    const dt = Math.min((currentTime - this.lastTime) / 1000, 0.1);
    this.lastTime = currentTime;
    this.solarTime += dt;

    if (this.currentMode === 'disabled') {
      this.stop();
      return;
    }

    // Update Thunder State Machine
    if (this.currentMode === 'thunder') {
      this.updateThunder(dt);
    }

    // Update Wind Gust Dynamics
    if (this.currentMode === 'windy') {
      this.gustTimer -= dt;
      if (this.gustTimer <= 0) {
        this.gustActive = true;
        this.gustDuration = 2.4;
        this.gustTimer = 3.8 + Math.random() * 3.5;
      }
      if (this.gustActive) {
        this.gustDuration -= dt;
        if (this.gustDuration <= 0) {
          this.gustActive = false;
        }
      }
    }

    // Update Meteor State (Night)
    if (this.currentMode === 'night') {
      this.updateMeteor(dt);
    }

    // Render Each Visible Canvas (auto-resizes seamlessly on desktop <-> mobile switches)
    this.canvases.forEach(item => {
      const parent = item.canvas?.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      if (Math.abs(rect.width - item.width) > 4 || Math.abs(rect.height - item.height) > 4) {
        this.resizeItem(item);
      }
      this.renderCanvas(item, dt);
    });

    this.animationFrameId = requestAnimationFrame(t => this.loop(t));
  }

  // =========================================================================
  // THUNDER FRACTAL LIGHTNING SIMULATION
  // =========================================================================
  updateThunder(dt) {
    this.thunderTimer -= dt;
    if (this.thunderTimer <= 0 && !this.thunderActive) {
      this.thunderActive = true;
      this.thunderFrame = 0;
      this.thunderTimer = 4.5 + Math.random() * 4.5; // Next strike in 4.5-9s
      this.generateLightningBolt();
    }

    if (this.thunderActive) {
      this.thunderFrame += dt * 60; // 60fps frame counter
      // Realistic multi-stroke lightning sequence
      if (this.thunderFrame < 2) {
        this.thunderFlashAlpha = 0.35; // Pre-discharge flash
      } else if (this.thunderFrame < 4) {
        this.thunderFlashAlpha = 0.08; // Quick dark pause
      } else if (this.thunderFrame < 9) {
        this.thunderFlashAlpha = 0.75; // Main return stroke
      } else if (this.thunderFrame < 13) {
        this.thunderFlashAlpha = 0.2; // Secondary flicker
      } else if (this.thunderFrame < 22) {
        this.thunderFlashAlpha = Math.max(0, 0.45 * (1 - (this.thunderFrame - 13) / 9)); // Smooth rumble fade
      } else {
        this.thunderActive = false;
        this.thunderBolt = null;
        this.thunderFlashAlpha = 0;
      }
    } else {
      this.thunderFlashAlpha = 0;
    }
  }

  generateLightningBolt() {
    const primaryCanvas = this.canvases[0];
    if (!primaryCanvas) return;

    const w = primaryCanvas.width;
    const h = primaryCanvas.height;
    const startX = 0.2 * w + Math.random() * (0.6 * w);
    const startY = 0;

    const segments = [];
    let curX = startX;
    let curY = startY;
    const targetY = h + 10;

    while (curY < targetY) {
      const stepY = 4 + Math.random() * 7;
      const stepX = (Math.random() - 0.5) * 14;
      const nextX = curX + stepX;
      const nextY = Math.min(targetY, curY + stepY);

      segments.push({ x1: curX, y1: curY, x2: nextX, y2: nextY, isBranch: false });

      // Spawn sub-branch occasionally
      if (Math.random() < 0.28 && segments.length > 2) {
        let bX = curX;
        let bY = curY;
        const bSteps = 3 + Math.floor(Math.random() * 3);
        const bDir = stepX > 0 ? 1 : -1;
        for (let b = 0; b < bSteps; b++) {
          const nbX = bX + bDir * (4 + Math.random() * 8);
          const nbY = bY + (3 + Math.random() * 6);
          segments.push({ x1: bX, y1: bY, x2: nbX, y2: nbY, isBranch: true });
          bX = nbX;
          bY = nbY;
        }
      }

      curX = nextX;
      curY = nextY;
    }

    this.thunderBolt = segments;
  }

  // =========================================================================
  // NIGHT SHOOTING STAR SIMULATION
  // =========================================================================
  updateMeteor(dt) {
    this.meteorTimer -= dt;
    if (this.meteorTimer <= 0 && !this.meteor) {
      const c = this.canvases[0];
      if (c) {
        const startX = 0.3 * c.width + Math.random() * (0.5 * c.width);
        this.meteor = {
          x: startX,
          y: -10,
          vx: -16 - Math.random() * 8,
          vy: 8 + Math.random() * 6,
          length: 50 + Math.random() * 40,
          alpha: 1,
          life: 0.45
        };
      }
      this.meteorTimer = 10 + Math.random() * 12; // Next meteor in 10-22s
    }

    if (this.meteor) {
      this.meteor.life -= dt;
      this.meteor.x += this.meteor.vx;
      this.meteor.y += this.meteor.vy;
      this.meteor.alpha = Math.max(0, this.meteor.life / 0.45);
      if (this.meteor.life <= 0) {
        this.meteor = null;
      }
    }
  }

  // =========================================================================
  // CORE RENDER ROUTINE
  // =========================================================================
  renderCanvas(item, dt) {
    const { ctx, width, height } = item;
    ctx.clearRect(0, 0, width, height);

    if (this.currentMode === 'rain' || this.currentMode === 'thunder') {
      this.renderRainScene(item, dt);
    } else if (this.currentMode === 'sun') {
      if (this.isDay) {
        this.renderSunScene(item, dt);
      } else {
        this.renderNightScene(item, dt);
      }
    } else if (this.currentMode === 'cloudy') {
      this.renderCloudyScene(item, dt);
    } else if (this.currentMode === 'windy') {
      this.renderWindyScene(item, dt);
    } else if (this.currentMode === 'night') {
      this.renderNightScene(item, dt);
    }
  }

  // -------------------------------------------------------------------------
  // 1. REALISTIC RAIN & THUNDER SCENE
  // -------------------------------------------------------------------------
  renderRainScene(item, dt) {
    const { ctx, width, height, particles, splashes } = item;
    const isThunder = this.currentMode === 'thunder';
    const isDay = this.isDay;

    // A. Ambient Rain Sky Wash (Daytime Slate vs Nighttime Midnight)
    ctx.save();
    const skyGrad = ctx.createLinearGradient(0, 0, width, height);
    if (isDay) {
      skyGrad.addColorStop(0, 'rgba(56, 189, 248, 0.08)');
      skyGrad.addColorStop(1, 'rgba(148, 163, 184, 0.05)');
    } else {
      skyGrad.addColorStop(0, 'rgba(15, 23, 42, 0.25)');
      skyGrad.addColorStop(1, 'rgba(3, 7, 18, 0.35)');
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();

    // B. Ambient Sheet Lightning Illumination (Thunder Mode)
    if (isThunder && this.thunderFlashAlpha > 0.01) {
      ctx.save();
      const flashGrad = ctx.createLinearGradient(0, 0, width, height);
      flashGrad.addColorStop(0, `rgba(219, 234, 254, ${this.thunderFlashAlpha * (isDay ? 0.45 : 0.65)})`);
      flashGrad.addColorStop(0.5, `rgba(191, 219, 254, ${this.thunderFlashAlpha * 0.95})`);
      flashGrad.addColorStop(1, `rgba(219, 234, 254, ${this.thunderFlashAlpha * 0.5})`);
      ctx.fillStyle = flashGrad;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    // C. Atmospheric Rain Mist Deck (Daytime vs Nighttime)
    ctx.save();
    const mistGrad = ctx.createRadialGradient(width * 0.4, height * 0.5, 10, width * 0.4, height * 0.5, width * 0.6);
    if (isDay) {
      mistGrad.addColorStop(0, 'rgba(224, 242, 254, 0.10)');
      mistGrad.addColorStop(1, 'rgba(224, 242, 254, 0)');
    } else {
      mistGrad.addColorStop(0, 'rgba(147, 197, 253, 0.05)');
      mistGrad.addColorStop(1, 'rgba(147, 197, 253, 0)');
    }
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();

    // D. Physical Raindrops with Velocity Motion Blur
    const windMultiplier = isThunder ? 1.3 : 1.0;
    particles.forEach(p => {
      p.x += p.wind * windMultiplier;
      p.y += p.speed;

      // Draw Motion-Blurred Rain Streak
      ctx.save();
      const streakEndX = p.x + p.wind * (p.length / p.speed) * windMultiplier;
      const streakEndY = p.y + p.length;

      const grad = ctx.createLinearGradient(p.x, p.y, streakEndX, streakEndY);
      if (isDay) {
        grad.addColorStop(0, 'rgba(186, 230, 253, 0)');
        grad.addColorStop(0.4, `rgba(186, 230, 253, ${p.alpha * 0.5})`);
        grad.addColorStop(0.85, `rgba(224, 242, 254, ${p.alpha * 0.9})`);
        grad.addColorStop(1, `rgba(255, 255, 255, ${p.alpha})`);
      } else {
        grad.addColorStop(0, 'rgba(147, 197, 253, 0)');
        grad.addColorStop(0.4, `rgba(147, 197, 253, ${p.alpha * 0.35})`);
        grad.addColorStop(0.85, `rgba(186, 230, 253, ${p.alpha * 0.75})`);
        grad.addColorStop(1, `rgba(255, 255, 255, ${p.alpha * 0.9})`);
      }

      ctx.strokeStyle = grad;
      ctx.lineWidth = p.thickness;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(streakEndX, streakEndY);
      ctx.stroke();
      ctx.restore();

      // Check collision with bottom of the bar -> spawn realistic micro-splash
      if (p.y >= height - 2) {
        if (splashes.length < 35 && Math.random() < 0.65) {
          const splashCount = 2 + Math.floor(Math.random() * 2);
          for (let s = 0; s < splashCount; s++) {
            splashes.push({
              x: streakEndX,
              y: height - 1,
              vx: (Math.random() - 0.5) * 3 + p.wind * 0.2,
              vy: -(1.5 + Math.random() * 2.5),
              radius: 0.6 + Math.random() * 0.8,
              alpha: 0.7 + Math.random() * 0.3,
              gravity: 0.2
            });
          }
        }
        // Reset raindrop to top
        p.y = -p.length - Math.random() * 20;
        p.x = Math.random() * (width + 120) - 40;
      }
    });

    // E. Micro-Splash Physics Particles
    for (let i = splashes.length - 1; i >= 0; i--) {
      const sp = splashes[i];
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.vy += sp.gravity;
      sp.alpha -= 0.055;

      if (sp.alpha <= 0 || sp.y > height) {
        splashes.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.fillStyle = isDay 
        ? `rgba(224, 242, 254, ${sp.alpha})`
        : `rgba(186, 230, 253, ${sp.alpha * 0.85})`;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // F. Draw Procedural Fractal Lightning Bolt (Thunder Mode)
    if (isThunder && this.thunderBolt && this.thunderFlashAlpha > 0.15) {
      ctx.save();
      ctx.shadowColor = '#93c5fd';
      ctx.shadowBlur = 14;

      this.thunderBolt.forEach(seg => {
        const strokeAlpha = seg.isBranch ? this.thunderFlashAlpha * 0.6 : this.thunderFlashAlpha;
        ctx.strokeStyle = `rgba(255, 255, 255, ${strokeAlpha})`;
        ctx.lineWidth = seg.isBranch ? 1.0 : 2.2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'miter';
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.stroke();
      });
      ctx.restore();
    }
  }

  // -------------------------------------------------------------------------
  // 2. REALISTIC RADIANT SUN ATMOSPHERE
  // -------------------------------------------------------------------------
  renderSunScene(item, dt) {
    const { ctx, width, height, dustMotes, isTopBar } = item;
    const t = this.solarTime;

    // Celestial Sun Placement (centered in unobstructed open sky gap, never covering social icons)
    const sunX = item.isMobile ? Math.round(width * 0.19) : (isTopBar ? Math.round(width * 0.76) : this.getMastheadSunX(width));
    const sunY = Math.round(height * 0.5);
    const sunRadius = isTopBar ? 7.5 : 15;
    const rayInner = isTopBar ? 9.5 : 18;
    const rayLong = isTopBar ? 16 : 30;
    const rayShort = isTopBar ? 13 : 24;

    // A. Real Luminous Daytime Sky Wash (Daylight sky, never pitch-black!)
    ctx.save();
    const skyGrad = ctx.createLinearGradient(0, 0, width, height);
    if (this.isDay) {
      skyGrad.addColorStop(0, 'rgba(56, 189, 248, 0.22)'); // Crisp sky-blue daylight
      skyGrad.addColorStop(0.45, 'rgba(125, 211, 252, 0.12)');
      skyGrad.addColorStop(0.80, 'rgba(254, 240, 138, 0.16)'); // Golden morning sunshine
      skyGrad.addColorStop(1, 'rgba(245, 158, 11, 0.10)');
    } else {
      skyGrad.addColorStop(0, 'rgba(15, 23, 42, 0.25)');
      skyGrad.addColorStop(1, 'rgba(10, 15, 30, 0.35)');
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // B. Atmospheric Solar Corona (Multi-layered Natural Glowing Auras)
    // Layer 1: Wide Diffuse Atmospheric Aura
    const outerAuraRadius = isTopBar ? 28 : 50;
    const pulse = 1.0 + 0.06 * Math.sin(t * 1.8);
    const auraGrad = ctx.createRadialGradient(sunX, sunY, sunRadius * 0.4, sunX, sunY, outerAuraRadius * pulse);
    auraGrad.addColorStop(0, 'rgba(254, 240, 138, 0.50)');
    auraGrad.addColorStop(0.35, 'rgba(251, 191, 36, 0.25)');
    auraGrad.addColorStop(0.7, 'rgba(245, 158, 11, 0.08)');
    auraGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');

    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(sunX, sunY, outerAuraRadius * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Layer 2: Radiant Inner Corona
    const innerCoronaRadius = isTopBar ? 14 : 26;
    const innerGrad = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, innerCoronaRadius);
    innerGrad.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
    innerGrad.addColorStop(0.4, 'rgba(254, 240, 138, 0.55)');
    innerGrad.addColorStop(0.85, 'rgba(245, 158, 11, 0.18)');
    innerGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');

    ctx.fillStyle = innerGrad;
    ctx.beginPath();
    ctx.arc(sunX, sunY, innerCoronaRadius, 0, Math.PI * 2);
    ctx.fill();

    // C. 16 Radiating Golden Sun Rays (Clean, Classic Alternating Rays)
    const rayCount = 16;
    const rotOffset = t * 0.08; // Smooth, slow majestic solar rotation
    ctx.lineCap = 'round';

    for (let i = 0; i < rayCount; i++) {
      const isLong = (i % 2 === 0);
      const angle = (i / rayCount) * Math.PI * 2 + rotOffset;
      const rayLen = isLong ? rayLong : rayShort;
      const rayPulse = 0.92 + 0.08 * Math.sin(t * 2.2 + i * 0.8);

      const x1 = sunX + Math.cos(angle) * rayInner;
      const y1 = sunY + Math.sin(angle) * rayInner;
      const x2 = sunX + Math.cos(angle) * (rayInner + (rayLen - rayInner) * rayPulse);
      const y2 = sunY + Math.sin(angle) * (rayInner + (rayLen - rayInner) * rayPulse);

      const rayGrad = ctx.createLinearGradient(x1, y1, x2, y2);
      if (isLong) {
        rayGrad.addColorStop(0, '#ffffff');
        rayGrad.addColorStop(0.3, '#fef08a');
        rayGrad.addColorStop(0.7, '#f59e0b');
        rayGrad.addColorStop(1, 'rgba(234, 88, 12, 0.12)');
      } else {
        rayGrad.addColorStop(0, '#fef08a');
        rayGrad.addColorStop(0.6, '#fde047');
        rayGrad.addColorStop(1, 'rgba(245, 158, 11, 0.15)');
      }

      ctx.strokeStyle = rayGrad;
      ctx.lineWidth = isTopBar ? (isLong ? 1.5 : 1.0) : (isLong ? 2.2 : 1.4);

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.restore();

    // D. The Radiant Sun Disc (Incandescent Celestial Sphere)
    ctx.save();
    ctx.shadowColor = '#f59e0b';
    ctx.shadowBlur = isTopBar ? 8 : 14;

    const sunDiscGrad = ctx.createRadialGradient(
      sunX - sunRadius * 0.25,
      sunY - sunRadius * 0.25,
      0,
      sunX,
      sunY,
      sunRadius
    );
    sunDiscGrad.addColorStop(0, '#ffffff'); // Pure white-hot core
    sunDiscGrad.addColorStop(0.35, '#fffbeb');
    sunDiscGrad.addColorStop(0.65, '#fde047'); // Brilliant solar yellow
    sunDiscGrad.addColorStop(0.88, '#f59e0b'); // Golden amber
    sunDiscGrad.addColorStop(1, '#ea580c');    // Warm limb rim

    ctx.fillStyle = sunDiscGrad;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // E. Atmospheric Solar Dust Motes (Warm floating bokeh particles)
    dustMotes.forEach(m => {
      m.x += m.vx;
      m.y += m.vy;

      if (m.y < -10) {
        m.y = height + 5;
        m.x = Math.random() * width;
      }
      if (m.x < 0) m.x = width;
      if (m.x > width) m.x = 0;

      const alphaPulse = m.alpha * (0.6 + 0.4 * Math.sin(t * m.pulseSpeed + m.phase));

      ctx.save();
      const moteGrad = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.radius);
      moteGrad.addColorStop(0, `rgba(255, 255, 255, ${alphaPulse})`);
      moteGrad.addColorStop(0.45, `rgba(254, 240, 138, ${alphaPulse * 0.8})`);
      moteGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');

      ctx.fillStyle = moteGrad;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  // -------------------------------------------------------------------------
  // 3. REALISTIC VOLUMETRIC CLOUDY & DRIFT MIST SCENE
  // -------------------------------------------------------------------------
  renderCloudyScene(item, dt) {
    const { ctx, width, height, clouds, isTopBar } = item;
    const t = this.solarTime;

    // A. Overcast Atmospheric Sky Tint
    ctx.save();
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
    skyGrad.addColorStop(0, 'rgba(51, 65, 85, 0.16)');
    skyGrad.addColorStop(0.6, 'rgba(71, 85, 105, 0.22)');
    skyGrad.addColorStop(1, 'rgba(51, 65, 85, 0.14)');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // B. Drifting Volumetric Cumulus Cloud Formations
    if (clouds && clouds.length > 0) {
      clouds.forEach(cloud => {
        cloud.x += cloud.speed * dt;
        const maxExtent = 220 * cloud.scale;
        if (cloud.x > width + maxExtent) {
          cloud.x = -maxExtent;
        }

        // Render each procedural puff within the cloud body
        cloud.puffs.forEach(puff => {
          const px = cloud.x + puff.dx;
          const py = cloud.y + puff.dy;
          const pr = puff.r;

          const puffGrad = ctx.createRadialGradient(px, py - pr * 0.35, pr * 0.1, px, py, pr);
          // Highlighted silver-white daylight rim at the top
          puffGrad.addColorStop(0, `rgba(248, 250, 252, ${cloud.opacity * 0.95})`);
          // Soft body of cloud
          puffGrad.addColorStop(0.45, `rgba(203, 213, 225, ${cloud.opacity * 0.75})`);
          // Deeper underside overcast shadow
          puffGrad.addColorStop(0.85, `rgba(100, 116, 139, ${cloud.opacity * 0.45})`);
          puffGrad.addColorStop(1, 'rgba(71, 85, 105, 0)');

          ctx.fillStyle = puffGrad;
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fill();
        });
      });
    }

    // C. Drifting Translucent Fog Strata
    const drift1 = (t * 18) % (width + 400) - 200;
    const g1 = ctx.createRadialGradient(drift1, height * 0.5, 20, drift1, height * 0.5, 280);
    g1.addColorStop(0, 'rgba(148, 163, 184, 0.14)');
    g1.addColorStop(0.7, 'rgba(148, 163, 184, 0.04)');
    g1.addColorStop(1, 'rgba(148, 163, 184, 0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, width, height);

    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // 4. REALISTIC HIGH-VELOCITY WIND & TUMBLING LEAVES SCENE
  // -------------------------------------------------------------------------
  renderWindyScene(item, dt) {
    const { ctx, width, height, windStreams, windLeaves, isTopBar } = item;
    const t = this.solarTime;
    const gustMult = this.gustActive ? 1.65 : 1.0;

    // A. Aerodynamic Wind Velocity Streamlines
    ctx.save();
    if (windStreams && windStreams.length > 0) {
      windStreams.forEach(s => {
        s.x += s.speed * dt * gustMult;
        if (s.x > width + s.length) {
          s.x = -s.length - Math.random() * 50;
          s.y = Math.random() * height;
        }

        const tailX = s.x - s.length;
        const tailY = s.y + Math.sin(tailX * s.frequency + t * 4) * s.amplitude;
        const headX = s.x;
        const headY = s.y + Math.sin(headX * s.frequency + t * 4) * s.amplitude;
        const midX = (tailX + headX) * 0.5;
        const midY = (tailY + headY) * 0.5 + Math.sin(t * 5 + s.x * 0.01) * 4;

        const streamGrad = ctx.createLinearGradient(tailX, tailY, headX, headY);
        streamGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        streamGrad.addColorStop(0.45, `rgba(224, 242, 254, ${s.alpha * (this.gustActive ? 1.3 : 0.85)})`);
        streamGrad.addColorStop(0.85, `rgba(255, 255, 255, ${s.alpha * 1.1})`);
        streamGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

        ctx.strokeStyle = streamGrad;
        ctx.lineWidth = isTopBar ? 1.4 : 1.9;
        ctx.lineCap = 'round';

        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.quadraticCurveTo(midX, midY, headX, headY);
        ctx.stroke();

        // Optional aerodynamic curl loop at stream front
        if (s.hasCurl) {
          ctx.beginPath();
          ctx.arc(headX + 4, headY - 3, 3.5, 0, Math.PI * 1.6);
          ctx.stroke();
        }
      });
    }

    // B. Tumbling, Swirling Tropical & Golden Leaves
    if (windLeaves && windLeaves.length > 0) {
      windLeaves.forEach(leaf => {
        leaf.x += leaf.vx * dt * gustMult;
        leaf.y += Math.sin(t * 3.5 + leaf.x * 0.02) * 22 * dt + leaf.vy * dt;
        leaf.angle += leaf.spin * dt;
        leaf.flip += leaf.flipSpeed * dt;

        // Wrap around when blown off screen
        if (leaf.x > width + 30) {
          leaf.x = -30 - Math.random() * 40;
          leaf.y = Math.random() * height;
        }

        ctx.save();
        ctx.translate(leaf.x, leaf.y);
        ctx.rotate(leaf.angle);
        // 3D flutter/tumble scale
        ctx.scale(Math.cos(leaf.flip), 1);

        // Draw curved organic leaf shape
        const sz = leaf.size;
        ctx.beginPath();
        ctx.moveTo(-sz, 0);
        ctx.bezierCurveTo(-sz * 0.4, -sz * 0.65, sz * 0.4, -sz * 0.65, sz, 0);
        ctx.bezierCurveTo(sz * 0.4, sz * 0.65, -sz * 0.4, sz * 0.65, -sz, 0);
        ctx.fillStyle = leaf.hue;
        ctx.globalAlpha = leaf.opacity;
        ctx.fill();

        // Leaf center vein
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(-sz * 0.75, 0);
        ctx.lineTo(sz * 0.75, 0);
        ctx.stroke();

        ctx.restore();
      });
    }
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // 4. REALISTIC CELESTIAL NIGHT SCENE
  // -------------------------------------------------------------------------
  renderNightScene(item, dt) {
    const { ctx, width, height, stars, isTopBar } = item;
    const t = this.solarTime;

    // A. Atmospheric Night Sky Wash
    ctx.save();
    const skyGrad = ctx.createLinearGradient(0, 0, width, height);
    skyGrad.addColorStop(0, 'rgba(15, 23, 42, 0.25)');
    skyGrad.addColorStop(0.6, 'rgba(30, 41, 59, 0.15)');
    skyGrad.addColorStop(1, 'rgba(10, 15, 30, 0.35)');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // B. Glowing Lunar Crescent in open gap (never overlapping logo or social icons)
    const moonX = item.isMobile ? Math.round(width * 0.19) : (isTopBar ? Math.round(width * 0.76) : this.getMastheadSunX(width));
    const moonY = Math.round(height * 0.5);
    const moonR = isTopBar ? 6.5 : 13;

    // Lunar Glow Aura
    const moonHalo = ctx.createRadialGradient(moonX, moonY, moonR * 0.5, moonX, moonY, moonR * 2.8);
    moonHalo.addColorStop(0, 'rgba(254, 249, 195, 0.35)');
    moonHalo.addColorStop(0.5, 'rgba(253, 224, 71, 0.12)');
    moonHalo.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = moonHalo;
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR * 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Lunar Crescent Orb
    ctx.save();
    ctx.shadowColor = '#fde047';
    ctx.shadowBlur = isTopBar ? 6 : 12;
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR, -Math.PI * 0.45, Math.PI * 0.55, false);
    ctx.arc(moonX + moonR * 0.55, moonY - moonR * 0.2, moonR * 0.85, Math.PI * 0.55, -Math.PI * 0.45, true);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // C. Twinkling Celestial Stars
    stars.forEach(s => {
      const alpha = s.baseAlpha * (0.45 + 0.55 * Math.sin(t * s.twinkleSpeed + s.phase));

      ctx.save();
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = s.radius > 1 ? 4 : 1;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // D. Realistic Meteor (Shooting Star)
    if (this.meteor) {
      const m = this.meteor;
      ctx.save();
      const tailX = m.x - (m.vx * (m.length / 20));
      const tailY = m.y - (m.vy * (m.length / 20));

      const grad = ctx.createLinearGradient(tailX, tailY, m.x, m.y);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      grad.addColorStop(0.7, `rgba(186, 230, 253, ${m.alpha * 0.5})`);
      grad.addColorStop(1, `rgba(255, 255, 255, ${m.alpha})`);

      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(m.x, m.y);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
}

export const realisticWeatherEngine = new RealisticWeatherEngine();
