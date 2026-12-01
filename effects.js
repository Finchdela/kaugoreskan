export const COLOR_THEMES = {
  cyan: {
    primary: '#22d3ee',
    secondary: '#60a5fa',
    accent: '#f0f9ff',
    bgTint: 'rgba(6, 182, 212, 0.22)',
  },
  violet: {
    primary: '#a855f7',
    secondary: '#ec4899',
    accent: '#f5d0fe',
    bgTint: 'rgba(147, 51, 234, 0.28)',
  },
  crimson: {
    primary: '#f43f5e',
    secondary: '#fb923c',
    accent: '#ffe4e6',
    bgTint: 'rgba(225, 29, 72, 0.26)',
  },
  gold: {
    primary: '#fbbf24',
    secondary: '#f97316',
    accent: '#fef3c7',
    bgTint: 'rgba(245, 158, 11, 0.22)',
  },
  emerald: {
    primary: '#34d399',
    secondary: '#2dd4bf',
    accent: '#ecfdf5',
    bgTint: 'rgba(16, 185, 129, 0.22)',
  },
};

const CLUB_LASER_PALETTE = [
  { main: '#ec4899', tint: 'rgba(236, 72, 153, 0.24)' }, // Pink / Magenta
  { main: '#f59e0b', tint: 'rgba(245, 158, 11, 0.22)' }, // Gold / Orange
  { main: '#22c55e', tint: 'rgba(34, 197, 94, 0.22)' },  // Neon Green
  { main: '#22d3ee', tint: 'rgba(34, 211, 238, 0.22)' }, // Cyan
];

export class SoundFX {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  ensureContext() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTrigger(gesture) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (gesture === 'domain') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.45);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc.start(now);
      osc.stop(now + 0.52);
      return;
    }

    if (gesture === 'love' || gesture === 'hand_heart') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.08);
      osc.frequency.setValueAtTime(783.99, now + 0.16);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.start(now);
      osc.stop(now + 0.36);
      return;
    }

    if (gesture === 'rock_2' || gesture === 'pinch_2' || gesture === 'open_palm') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(720, now + 0.18);
      gain.gain.setValueAtTime(0.13, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.start(now);
      osc.stop(now + 0.28);
      return;
    }

    if (gesture === 'thumbs_down_2') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(120, now + 0.3);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.start(now);
      osc.stop(now + 0.34);
      return;
    }

    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.16);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.start(now);
    osc.stop(now + 0.2);
  }
}

export class EffectsEngine {
  constructor() {
    this.particles = [];
    this.rainDrops = [];
    this.rings = [];
    this.trail = [];
    this.customMedia = new Map();
    this.themeName = 'cyan';
    this.customText = 'DOMAIN EXPANSION';
    this.lastGesture = null;
    this.gestureStartTime = 0;
    this.rotation = 0;
    this.domainIntensity = 0;
    this.rainIntensity = 0;
    this.laserIntensity = 0;
    this.laserPhase = 0;
    this.sound = new SoundFX();
  }

  setTheme(name) {
    if (COLOR_THEMES[name]) {
      this.themeName = name;
    }
  }

  setCustomText(text) {
    this.customText = (text || '').trim() || 'DOMAIN EXPANSION';
  }

  setCustomMedia(gestureId, file) {
    this.clearCustomMedia(gestureId);
    const url = URL.createObjectURL(file);
    if (file.type.startsWith('video/')) {
      const video = document.createElement('video');
      video.src = url;
      video.loop = true;
      video.muted = true;
      video.playsInline = true;
      video.autoplay = true;
      this.customMedia.set(gestureId, { type: 'video', element: video, name: file.name, url });
    } else {
      const img = new Image();
      img.src = url;
      this.customMedia.set(gestureId, { type: 'image', element: img, name: file.name, url });
    }
  }

  clearCustomMedia(gestureId) {
    const existing = this.customMedia.get(gestureId);
    if (existing) {
      if (existing.type === 'video') {
        existing.element.pause();
      }
      URL.revokeObjectURL(existing.url);
      this.customMedia.delete(gestureId);
    }
  }

  getTheme() {
    return COLOR_THEMES[this.themeName] || COLOR_THEMES.cyan;
  }

  spawnParticle(x, y, options = {}) {
    if (this.particles.length > 420) {
      this.particles.shift();
    }
    const angle = options.angle ?? Math.random() * Math.PI * 2;
    const speed = options.speed ?? (1 + Math.random() * 4);
    this.particles.push({
      x,
      y,
      vx: options.vx ?? Math.cos(angle) * speed,
      vy: options.vy ?? Math.sin(angle) * speed,
      size: options.size ?? (2 + Math.random() * 4),
      life: 1,
      decay: options.decay ?? (0.018 + Math.random() * 0.02),
      color: options.color ?? this.getTheme().primary,
      kind: options.kind ?? 'orb',
      targetX: options.targetX ?? null,
      targetY: options.targetY ?? null,
      drag: options.drag ?? 0.97,
    });
  }

  spawnRing(x, y, maxRadius, color) {
    this.rings.push({
      x,
      y,
      radius: 12,
      maxRadius,
      life: 1,
      color,
    });
  }

  onGestureTransition(prevGesture, nextGesture, palmPx, width, height) {
    if (prevGesture && prevGesture !== nextGesture) {
      const prevMedia = this.customMedia.get(prevGesture);
      if (prevMedia?.type === 'video') {
        prevMedia.element.pause();
      }
    }

    if (!nextGesture) return;

    this.gestureStartTime = performance.now();
    this.sound.playTrigger(nextGesture);

    const theme = this.getTheme();
    const cx = palmPx ? palmPx.x : width / 2;
    const cy = palmPx ? palmPx.y : height / 2;

    const nextMedia = this.customMedia.get(nextGesture);
    if (nextMedia?.type === 'video') {
      nextMedia.element.currentTime = 0;
      nextMedia.element.play().catch(() => {});
    }

    if (nextGesture === 'hand_heart') {
      for (let i = 0; i < 22; i += 1) {
        const spreadAngle = -Math.PI / 2 + (Math.random() - 0.5) * 1.4;
        const speed = 2.2 + Math.random() * 4.5;
        this.spawnParticle(cx + (Math.random() - 0.5) * 26, cy + (Math.random() - 0.5) * 20, {
          vx: Math.cos(spreadAngle) * speed,
          vy: Math.sin(spreadAngle) * speed - 1.2,
          size: 16 + Math.random() * 18,
          color: i % 3 === 0 ? '#ef4444' : i % 3 === 1 ? '#f43f5e' : '#dc2626',
          kind: 'heart3d',
          decay: 0.011,
          drag: 0.992,
        });
      }
    } else if (nextGesture === 'point_up_2') {
      this.spawnRing(cx, cy, Math.min(width, height) * 0.3, '#ffffff');
    } else if (nextGesture === 'open_palm') {
      this.spawnRing(cx, cy, Math.min(width, height) * 0.45, theme.primary);
      for (let i = 0; i < 45; i += 1) {
        this.spawnParticle(cx, cy, {
          speed: 3 + Math.random() * 9,
          size: 3 + Math.random() * 5,
          color: i % 2 === 0 ? theme.primary : theme.secondary,
          decay: 0.015,
        });
      }
    } else if (nextGesture === 'domain') {
      this.spawnRing(width / 2, height / 2, Math.max(width, height) * 0.75, theme.primary);
      this.spawnRing(width / 2, height / 2, Math.max(width, height) * 0.5, theme.secondary);
      for (let i = 0; i < 60; i += 1) {
        this.spawnParticle(width / 2, height / 2, {
          speed: 4 + Math.random() * 11,
          size: 2.5 + Math.random() * 5,
          color: i % 3 === 0 ? theme.accent : theme.primary,
          decay: 0.012,
        });
      }
    } else if (nextGesture === 'love') {
      for (let i = 0; i < 16; i += 1) {
        this.spawnParticle(cx + (Math.random() - 0.5) * 70, cy, {
          vx: (Math.random() - 0.5) * 3,
          vy: -2 - Math.random() * 4,
          size: 12 + Math.random() * 12,
          color: i % 2 === 0 ? '#fb7185' : '#f472b6',
          kind: 'heart3d',
          decay: 0.013,
          drag: 0.99,
        });
      }
    }
  }

  updateAndRender(ctx, width, height, detection, dtMs) {
    const dt = Math.min(dtMs / 16.67, 2.5);
    const theme = this.getTheme();
    const { gesture, palm, scale, pointer } = detection;

    const palmPx = palm ? { x: palm.x * width, y: palm.y * height } : null;
    const pointerPx = pointer ? { x: pointer.x * width, y: pointer.y * height } : null;
    const baseSize = Math.max(65, (scale || 0.16) * Math.min(width, height) * 1.15);

    if (gesture !== this.lastGesture) {
      this.onGestureTransition(this.lastGesture, gesture, palmPx, width, height);
      this.lastGesture = gesture;
    }

    this.rotation += 0.03 * dt;

    // 1) Trend Effect: Rain & Cloud (👎👎)
    if (gesture === 'thumbs_down_2') {
      this.rainIntensity = Math.min(1, this.rainIntensity + 0.1 * dt);
    } else if (gesture === 'point_up_2' || gesture === 'hand_heart' || gesture === 'rock_2' || gesture === 'pinch_2') {
      this.rainIntensity = Math.max(0, this.rainIntensity - 0.15 * dt);
    } else {
      this.rainIntensity = Math.max(0, this.rainIntensity - 0.04 * dt);
    }

    if (this.rainIntensity > 0.02) {
      this.updateAndDrawRain(ctx, width, height, dt, this.rainIntensity);
    } else if (this.rainDrops.length > 0) {
      this.rainDrops = [];
    }

    // 2) Trend Effect: Hand Heart Burst (🫶)
    if (gesture === 'hand_heart' && palmPx && Math.random() < 0.52) {
      const spreadAngle = -Math.PI / 2 + (Math.random() - 0.5) * 1.1;
      const speed = 2.0 + Math.random() * 3.8;
      this.spawnParticle(palmPx.x + (Math.random() - 0.5) * 24, palmPx.y, {
        vx: Math.cos(spreadAngle) * speed,
        vy: Math.sin(spreadAngle) * speed - 1.0,
        size: 16 + Math.random() * 18,
        color: Math.random() > 0.45 ? '#ef4444' : '#f43f5e',
        kind: 'heart3d',
        decay: 0.011,
        drag: 0.992,
      });
    }

    // 3) Trend Effect: Club Laser & Disco (🤘🤘 / 🤏🤏)
    if (gesture === 'rock_2' || gesture === 'pinch_2') {
      this.laserIntensity = Math.min(1, this.laserIntensity + 0.12 * dt);
      const speedMul = gesture === 'pinch_2' ? 2.1 : 1.0;
      this.laserPhase += 0.035 * speedMul * dt;
      if (gesture === 'pinch_2' && Math.random() < 0.4) {
        this.spawnParticle(Math.random() * width, Math.random() * height * 0.75, {
          speed: 1.5 + Math.random() * 3.5,
          size: 2.5 + Math.random() * 3.5,
          color: CLUB_LASER_PALETTE[Math.floor(this.laserPhase) % CLUB_LASER_PALETTE.length].main,
          decay: 0.03,
        });
      }
    } else {
      this.laserIntensity = Math.max(0, this.laserIntensity - 0.08 * dt);
    }

    if (this.laserIntensity > 0.02) {
      this.drawClubLasers(ctx, width, height, this.laserIntensity, this.laserPhase, gesture === 'pinch_2');
    }

    // 4) Free Mode effects
    if (gesture === 'point' && pointerPx) {
      this.trail.push({ x: pointerPx.x, y: pointerPx.y, life: 1 });
      if (this.trail.length > 26) this.trail.shift();
      for (let i = 0; i < 2; i += 1) {
        this.spawnParticle(pointerPx.x, pointerPx.y, {
          speed: 0.8 + Math.random() * 2.5,
          size: 2.5 + Math.random() * 3.5,
          color: i === 0 ? theme.accent : theme.primary,
          decay: 0.03,
        });
      }
    } else if (this.trail.length > 0) {
      this.trail.shift();
    }

    if (gesture === 'peace' && palmPx && Math.random() < 0.65) {
      const ang = Math.random() * Math.PI * 2;
      const r = baseSize * 0.95;
      this.spawnParticle(palmPx.x + Math.cos(ang) * r, palmPx.y + Math.sin(ang) * r, {
        speed: 0.6 + Math.random() * 1.5,
        size: 2 + Math.random() * 3,
        color: Math.random() > 0.5 ? theme.primary : theme.secondary,
        decay: 0.032,
      });
    }

    if (gesture === 'love' && palmPx && Math.random() < 0.35) {
      this.spawnParticle(palmPx.x + (Math.random() - 0.5) * 60, palmPx.y - 10, {
        vx: (Math.random() - 0.5) * 1.8,
        vy: -1.8 - Math.random() * 2.6,
        size: 12 + Math.random() * 10,
        color: Math.random() > 0.4 ? '#fb7185' : '#f472b6',
        kind: 'heart3d',
        decay: 0.014,
        drag: 0.995,
      });
    }

    if (gesture === 'open_palm' && palmPx) {
      for (let i = 0; i < 3; i += 1) {
        this.spawnParticle(palmPx.x, palmPx.y, {
          speed: 2 + Math.random() * 5.5,
          size: 2.5 + Math.random() * 4,
          color: i % 2 === 0 ? theme.primary : theme.secondary,
          decay: 0.022,
        });
      }
      if (Math.random() < 0.06) {
        this.spawnRing(palmPx.x, palmPx.y, baseSize * 2.1, theme.primary);
      }
    }

    if (gesture === 'fist' && palmPx) {
      for (let i = 0; i < 4; i += 1) {
        const ang = Math.random() * Math.PI * 2;
        const distR = baseSize * (1.2 + Math.random() * 1.4);
        this.spawnParticle(palmPx.x + Math.cos(ang) * distR, palmPx.y + Math.sin(ang) * distR, {
          vx: -Math.cos(ang + 0.5) * 3.5,
          vy: -Math.sin(ang + 0.5) * 3.5,
          size: 2.5 + Math.random() * 3,
          color: i % 2 === 0 ? theme.secondary : theme.accent,
          kind: 'inward',
          targetX: palmPx.x,
          targetY: palmPx.y,
          decay: 0.03,
          drag: 0.96,
        });
      }
    }

    if (gesture === 'domain') {
      this.domainIntensity = Math.min(1, this.domainIntensity + 0.08 * dt);
      if (Math.random() < 0.55) {
        this.spawnParticle(Math.random() * width, Math.random() * height, {
          vx: (Math.random() - 0.5) * 2,
          vy: -1 - Math.random() * 3,
          size: 2 + Math.random() * 4.5,
          color: Math.random() > 0.4 ? theme.primary : theme.secondary,
          decay: 0.015,
        });
      }
    } else {
      this.domainIntensity = Math.max(0, this.domainIntensity - 0.06 * dt);
    }

    if (this.domainIntensity > 0.01) {
      this.drawDomainEffect(ctx, width, height, theme, this.domainIntensity);
    }
    if (gesture === 'peace' && palmPx) {
      this.drawMagicCircle(ctx, palmPx.x, palmPx.y, baseSize * 1.05, theme);
    }
    if (gesture === 'fist' && palmPx) {
      this.drawBlackHole(ctx, palmPx.x, palmPx.y, baseSize * 0.48, theme);
    }
    if (gesture === 'open_palm' && palmPx) {
      this.drawEnergyCore(ctx, palmPx.x, palmPx.y, baseSize * 0.65, theme);
    }
    if (this.trail.length > 1) {
      this.drawTrail(ctx, theme);
    }

    this.updateAndDrawRings(ctx, dt);
    this.updateAndDrawParticles(ctx, dt);

    if (gesture === 'domain') {
      this.drawDomainBanner(ctx, width, height, theme);
    }

    if (gesture) {
      this.drawCustomMedia(ctx, gesture, palmPx, width, height, baseSize);
    }
  }

  updateAndDrawRain(ctx, width, height, dt, intensity) {
    // Spawn rain streaks
    const targetCount = 135;
    while (this.rainDrops.length < targetCount) {
      this.rainDrops.push({
        x: Math.random() * width,
        y: Math.random() * height,
        len: 45 + Math.random() * 85,
        speed: 18 + Math.random() * 14,
        alpha: 0.18 + Math.random() * 0.35,
        width: 1.2 + Math.random() * 1.8,
      });
    }

    ctx.save();
    // Slight gloomy rain atmosphere
    ctx.fillStyle = `rgba(18, 26, 38, ${0.24 * intensity})`;
    ctx.fillRect(0, 0, width, height);

    // Draw rain streaks
    ctx.lineCap = 'round';
    for (const drop of this.rainDrops) {
      drop.y += drop.speed * dt;
      if (drop.y - drop.len > height) {
        drop.y = height * 0.06 + Math.random() * 30;
        drop.x = Math.random() * width;
      }

      const grad = ctx.createLinearGradient(drop.x, drop.y - drop.len, drop.x, drop.y);
      grad.addColorStop(0, 'rgba(226, 232, 240, 0)');
      grad.addColorStop(1, `rgba(241, 245, 249, ${drop.alpha * intensity})`);
      ctx.strokeStyle = grad;
      ctx.lineWidth = drop.width;
      ctx.beginPath();
      ctx.moveTo(drop.x, drop.y - drop.len);
      ctx.lineTo(drop.x - 3, drop.y);
      ctx.stroke();
    }

    // Draw dark fluffy cloud across the top
    const puffs = [
      { x: 0.12, y: 0.03, r: 0.18 },
      { x: 0.32, y: 0.02, r: 0.22 },
      { x: 0.54, y: 0.03, r: 0.24 },
      { x: 0.76, y: 0.02, r: 0.21 },
      { x: 0.93, y: 0.04, r: 0.17 },
    ];
    for (const puff of puffs) {
      const cx = puff.x * width;
      const cy = puff.y * height;
      const rad = puff.r * width;
      const cGrad = ctx.createRadialGradient(cx, cy, rad * 0.15, cx, cy, rad);
      cGrad.addColorStop(0, `rgba(215, 222, 232, ${0.9 * intensity})`);
      cGrad.addColorStop(0.55, `rgba(148, 163, 184, ${0.72 * intensity})`);
      cGrad.addColorStop(1, 'rgba(100, 116, 139, 0)');
      ctx.fillStyle = cGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawClubLasers(ctx, width, height, intensity, phase, isStrobe) {
    const colorIdx = Math.floor(phase * 0.7) % CLUB_LASER_PALETTE.length;
    const palette = CLUB_LASER_PALETTE[colorIdx];
    const pulse = isStrobe
      ? 0.55 + 0.45 * Math.abs(Math.sin(phase * 4.5))
      : 0.72 + 0.28 * Math.sin(phase * 2.2);

    ctx.save();
    // Club atmosphere color wash
    ctx.fillStyle = palette.tint;
    ctx.globalAlpha = intensity * pulse;
    ctx.fillRect(0, 0, width, height);

    ctx.globalCompositeOperation = 'lighter';
    const origins = [
      { x: width * 0.08, y: 0 },
      { x: width * 0.92, y: 0 },
      { x: 0, y: height * 0.25 },
      { x: width, y: height * 0.25 },
    ];

    origins.forEach((origin, idx) => {
      for (let b = 0; b < 3; b += 1) {
        const swing = Math.sin(phase * 1.4 + idx * 1.3 + b * 0.9) * 0.45;
        const baseAngle = idx % 2 === 0 ? 0.65 : Math.PI - 0.65;
        const ang = baseAngle + swing + (b - 1) * 0.22;
        const len = Math.max(width, height) * 1.4;
        const tx = origin.x + Math.cos(ang) * len;
        const ty = origin.y + Math.sin(ang) * len;

        // Outer neon glow
        ctx.strokeStyle = palette.main;
        ctx.globalAlpha = 0.42 * intensity * pulse;
        ctx.lineWidth = isStrobe ? 16 : 12;
        ctx.shadowColor = palette.main;
        ctx.shadowBlur = 24;
        ctx.beginPath();
        ctx.moveTo(origin.x, origin.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();

        // Crisp bright laser core
        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = 0.85 * intensity * pulse;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(origin.x, origin.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
      }
    });

    // Subtle club fog glow at top
    const topGlow = ctx.createRadialGradient(width / 2, height * 0.08, 10, width / 2, height * 0.08, width * 0.75);
    topGlow.addColorStop(0, palette.main);
    topGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.globalAlpha = 0.35 * intensity * pulse;
    ctx.fillStyle = topGlow;
    ctx.fillRect(0, 0, width, height * 0.65);

    ctx.restore();
  }

  drawDomainEffect(ctx, width, height, theme, intensity) {
    ctx.save();
    const grad = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.12,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.72
    );
    grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(0.6, theme.bgTint);
    grad.addColorStop(1, `rgba(2, 4, 10, ${0.86 * intensity})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.translate(width / 2, height / 2);
    ctx.strokeStyle = theme.primary;
    ctx.globalAlpha = 0.28 * intensity;
    ctx.lineWidth = 2;
    const count = 28;
    const maxR = Math.max(width, height) * 0.75;
    for (let i = 0; i < count; i += 1) {
      const ang = (i / count) * Math.PI * 2 + this.rotation * 0.35;
      const innerR = maxR * (0.36 + 0.1 * Math.sin(this.rotation * 3 + i));
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * innerR, Math.sin(ang) * innerR);
      ctx.lineTo(Math.cos(ang) * maxR, Math.sin(ang) * maxR);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawDomainBanner(ctx, width, height, theme) {
    const elapsed = (performance.now() - this.gestureStartTime) / 1000;
    const pop = Math.min(1, elapsed / 0.25);
    const scale = 0.8 + 0.2 * pop;

    ctx.save();
    ctx.translate(width / 2, height * 0.2);
    ctx.scale(scale, scale);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${Math.round(Math.min(width * 0.068, 42))}px "Space Grotesk", sans-serif`;
    ctx.shadowColor = theme.primary;
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(this.customText, 0, 0);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = theme.primary;
    ctx.strokeText(this.customText, 0, 0);
    ctx.restore();
  }

  drawMagicCircle(ctx, x, y, radius, theme) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalCompositeOperation = 'lighter';
    ctx.shadowColor = theme.primary;
    ctx.shadowBlur = 18;
    ctx.strokeStyle = theme.primary;

    ctx.save();
    ctx.rotate(this.rotation);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([10, 8]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.86, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.rotate(-this.rotation * 1.4);
    ctx.strokeStyle = theme.secondary;
    ctx.lineWidth = 2.2;
    for (let s = 0; s < 2; s += 1) {
      ctx.rotate(Math.PI / 4);
      const side = radius * 1.05;
      ctx.strokeRect(-side / 2, -side / 2, side, side);
    }
    ctx.restore();

    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, radius * 0.6);
    grad.addColorStop(0, theme.accent);
    grad.addColorStop(0.35, theme.bgTint);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawBlackHole(ctx, x, y, radius, theme) {
    ctx.save();
    ctx.translate(x, y);
    const halo = ctx.createRadialGradient(0, 0, radius * 0.35, 0, 0, radius * 1.6);
    halo.addColorStop(0, 'rgba(0, 0, 0, 0.96)');
    halo.addColorStop(0.5, theme.primary);
    halo.addColorStop(0.75, theme.bgTint);
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#030408';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.58, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(this.rotation * 2.5);
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 2.4;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawEnergyCore(ctx, x, y, radius, theme) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const grad = ctx.createRadialGradient(x, y, 4, x, y, radius);
    grad.addColorStop(0, theme.accent);
    grad.addColorStop(0.35, theme.primary);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawTrail(ctx, theme) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 1; i < this.trail.length; i += 1) {
      const p0 = this.trail[i - 1];
      const p1 = this.trail[i];
      const ratio = i / this.trail.length;
      ctx.strokeStyle = theme.primary;
      ctx.globalAlpha = ratio * 0.85;
      ctx.lineWidth = 2 + ratio * 10;
      ctx.shadowColor = theme.primary;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawRedHeart(ctx, x, y, size, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 20, size / 20);
    ctx.globalAlpha = alpha;

    const grad = ctx.createRadialGradient(-3, 5, 1, 0, 10, 14);
    grad.addColorStop(0, '#ff8a8a');
    grad.addColorStop(0.45, color);
    grad.addColorStop(1, '#991b1b');

    ctx.fillStyle = grad;
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.bezierCurveTo(0, 0, -10, 0, -10, 6);
    ctx.bezierCurveTo(-10, 12, 0, 15, 0, 20);
    ctx.bezierCurveTo(0, 15, 10, 12, 10, 6);
    ctx.bezierCurveTo(10, 0, 0, 0, 0, 6);
    ctx.fill();
    ctx.restore();
  }

  updateAndDrawRings(ctx, dt) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = this.rings.length - 1; i >= 0; i -= 1) {
      const r = this.rings[i];
      r.radius += (r.maxRadius - r.radius) * 0.14 * dt;
      r.life -= 0.03 * dt;
      if (r.life <= 0) {
        this.rings.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = r.life;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 4 * r.life;
      ctx.shadowColor = r.color;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  updateAndDrawParticles(ctx, dt) {
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      if (p.kind === 'inward' && p.targetX !== null) {
        p.vx += (p.targetX - p.x) * 0.018 * dt;
        p.vy += (p.targetY - p.y) * 0.018 * dt;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.life -= p.decay * dt;

      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }

      if (p.kind === 'heart3d') {
        this.drawRedHeart(ctx, p.x, p.y - p.size * 0.5, p.size, p.color, Math.min(1, p.life * 1.4));
      } else {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  drawCustomMedia(ctx, gestureId, palmPx, width, height, baseSize) {
    const media = this.customMedia.get(gestureId);
    if (!media) return;

    const el = media.element;
    const isReady =
      media.type === 'video' ? el.readyState >= 2 : el.complete && el.naturalWidth > 0;
    if (!isReady) return;

    const elapsed = (performance.now() - this.gestureStartTime) / 1000;
    const pop = Math.min(1, elapsed / 0.18);
    const boxSize = gestureId === 'domain' ? Math.min(width, height) * 0.44 : baseSize * 1.5;

    const natW = media.type === 'video' ? el.videoWidth : el.naturalWidth;
    const natH = media.type === 'video' ? el.videoHeight : el.naturalHeight;
    const aspect = natW / Math.max(1, natH);
    const drawW = (aspect >= 1 ? boxSize : boxSize * aspect) * (0.75 + 0.25 * pop);
    const drawH = (aspect >= 1 ? boxSize / aspect : boxSize) * (0.75 + 0.25 * pop);

    const targetX = gestureId === 'domain' || !palmPx ? width / 2 : palmPx.x;
    const targetY =
      gestureId === 'domain' || !palmPx
        ? height * 0.52
        : Math.max(drawH / 2 + 16, palmPx.y - baseSize * 0.9);

    ctx.save();
    ctx.globalAlpha = pop;
    ctx.shadowColor = this.getTheme().primary;
    ctx.shadowBlur = 18;
    ctx.drawImage(el, targetX - drawW / 2, targetY - drawH / 2, drawW, drawH);
    ctx.restore();
  }
}
