// Camera, renderer and touch/mouse input.
// The whole scene is pre-rendered once into a bitmap for fast zoomed-out viewing; once
// you zoom past that bitmap's resolution, the visible part is redrawn from vectors every
// frame, so it stays perfectly sharp however far in you go.
import { drawEntry } from './scene.js';

const BG = '#2d2a3a';
const Z_MAX = 10; // screen px per world unit at full zoom
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export class View {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.scene = null;
    this.cx = 0; this.cy = 0; this.z = 1;
    this.pointers = new Map();
    this.pinch = null; this.tap = null; this.samples = [];
    this.vx = 0; this.vy = 0;
    this.dirty = true; this.interacting = false;
    this.fly = null; this.attract = false; this.attractT = 0;
    this.pops = []; this.misses = []; this.hint = null;
    this.inputEnabled = false;
    this.onTap = null;
    this.showFound = true;
    this.resize();
    addEventListener('resize', () => this.resize());
    this.bindInput();
    this.lastT = 0;
    requestAnimationFrame((t) => this.frame(t));
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    this.dpr = dpr;
    this.sw = this.canvas.clientWidth || innerWidth;
    this.sh = this.canvas.clientHeight || innerHeight;
    this.canvas.width = Math.round(this.sw * dpr);
    this.canvas.height = Math.round(this.sh * dpr);
    if (this.scene) this.clampView();
    this.dirty = true;
  }

  setScene(scene) {
    this.scene = scene;
    this.pops = []; this.misses = []; this.hint = null; this.fly = null;
    this.buildCache();
    this.fit();
  }

  buildCache() {
    const { W, H } = this.scene;
    const mobile = Math.min(screen.width, screen.height) < 700 || /Mobi|Android/i.test(navigator.userAgent);
    let cw = mobile ? 3000 : 4096;
    const maxArea = mobile ? 6e6 : 12e6;
    if (cw * cw * H / W > maxArea) cw = Math.floor(Math.sqrt(maxArea * W / H));
    const ch = Math.round(cw * H / W);
    if (!this.cache || this.cache.width !== cw || this.cache.height !== ch) {
      this.cache = document.createElement('canvas');
      this.cache.width = cw; this.cache.height = ch;
    }
    const c = this.cache.getContext('2d');
    this.k = cw / W;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, cw, ch);
    c.setTransform(this.k, 0, 0, this.k, 0, 0);
    c.lineJoin = 'round'; c.lineCap = 'round';
    for (const it of this.scene.items) drawEntry(c, it);
    this.dirty = true;
  }

  get zMin() { return this.scene ? Math.min(this.sw / this.scene.W, this.sh / this.scene.H) : 1; }

  fit() {
    this.z = this.zMin;
    this.cx = this.scene.W / 2; this.cy = this.scene.H / 2;
    this.dirty = true;
  }

  clampView() {
    const { W, H } = this.scene;
    this.z = clamp(this.z, this.zMin, Z_MAX);
    const hw = this.sw / 2 / this.z, hh = this.sh / 2 / this.z;
    this.cx = W <= 2 * hw ? W / 2 : clamp(this.cx, hw, W - hw);
    this.cy = H <= 2 * hh ? H / 2 : clamp(this.cy, hh, H - hh);
  }

  toWorld(sx, sy) { return [this.cx + (sx - this.sw / 2) / this.z, this.cy + (sy - this.sh / 2) / this.z]; }

  zoomAt(sx, sy, f) {
    const [wx, wy] = this.toWorld(sx, sy);
    this.z = clamp(this.z * f, this.zMin, Z_MAX);
    this.cx = wx - (sx - this.sw / 2) / this.z;
    this.cy = wy - (sy - this.sh / 2) / this.z;
    this.clampView();
    this.dirty = true;
  }

  flyTo(x, y, z, ms = 600) {
    this.vx = this.vy = 0;
    this.fly = { x0: this.cx, y0: this.cy, z0: this.z, x1: x, y1: y, z1: clamp(z, this.zMin, Z_MAX), t: 0, d: ms / 1000 };
  }
  zoomBy(f) { this.flyTo(this.cx, this.cy, this.z * f, 250); }
  zoomFit() { this.flyTo(this.scene.W / 2, this.scene.H / 2, this.zMin, 400); }
  zoomForSize(worldSize, px) { return clamp(px / worldSize, this.zMin, Z_MAX); }

  touch() {
    this.interacting = true;
    clearTimeout(this.itimer);
    this.itimer = setTimeout(() => { this.interacting = false; this.dirty = true; }, 180);
  }

  // ------------------------------------------------------------------ input
  bindInput() {
    const cv = this.canvas;
    cv.addEventListener('pointerdown', (e) => {
      if (!this.inputEnabled) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      cv.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.fly = null; this.vx = this.vy = 0; this.touch();
      if (this.pointers.size === 1) {
        this.tap = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
        this.samples = [];
      } else {
        this.tap = null;
        this.startPinch();
      }
    });
    cv.addEventListener('pointermove', (e) => {
      const p = this.pointers.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      this.touch();
      if (this.tap && Math.hypot(e.clientX - this.tap.x, e.clientY - this.tap.y) > 9) this.tap = null;
      if (this.pointers.size === 1) {
        this.cx -= dx / this.z; this.cy -= dy / this.z;
        this.clampView();
        const now = performance.now();
        this.samples.push({ t: now, dx, dy });
        while (this.samples.length && now - this.samples[0].t > 90) this.samples.shift();
      } else if (this.pinch) {
        this.updatePinch();
      }
      this.dirty = true;
    });
    const up = (e) => {
      if (!this.pointers.has(e.pointerId)) return;
      this.pointers.delete(e.pointerId);
      const tap = this.tap;
      if (tap && tap.id === e.pointerId && e.type === 'pointerup' && performance.now() - tap.t < 600 && this.pointers.size === 0) {
        this.tap = null;
        const [wx, wy] = this.toWorld(e.clientX, e.clientY);
        if (this.onTap) this.onTap(wx, wy, e.clientX, e.clientY);
      }
      if (this.pointers.size >= 2) this.startPinch();
      else this.pinch = null;
      if (this.pointers.size === 0 && !tap && this.samples.length > 1) {
        const span = Math.max(16, performance.now() - this.samples[0].t);
        let sx = 0, sy = 0;
        for (const s of this.samples) { sx += s.dx; sy += s.dy; }
        this.vx = sx / span * 1000; this.vy = sy / span * 1000;
        if (Math.hypot(this.vx, this.vy) < 120) this.vx = this.vy = 0;
      }
      this.samples = [];
    };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (!this.inputEnabled) return;
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
      this.fly = null; this.vx = this.vy = 0;
      this.zoomAt(e.clientX, e.clientY, Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0018)));
      this.touch();
    }, { passive: false });
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  startPinch() {
    const [a, b] = [...this.pointers.values()];
    const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const [wx, wy] = this.toWorld(m.x, m.y);
    this.pinch = { d: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)), z: this.z, wx, wy };
  }

  updatePinch() {
    const [a, b] = [...this.pointers.values()];
    const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const d = Math.max(10, Math.hypot(a.x - b.x, a.y - b.y));
    this.z = clamp(this.pinch.z * d / this.pinch.d, this.zMin, Z_MAX);
    this.cx = this.pinch.wx - (m.x - this.sw / 2) / this.z;
    this.cy = this.pinch.wy - (m.y - this.sh / 2) / this.z;
    this.clampView();
  }

  // ------------------------------------------------------------------ effects
  addPop(t) { this.pops.push({ t, age: 0 }); }
  addMiss(sx, sy, text) { this.misses.push({ sx, sy, text, age: 0 }); }
  setHint(t, secs = 4) { this.hint = { t, age: 0, life: secs }; }

  // ------------------------------------------------------------------ loop
  frame(t) {
    requestAnimationFrame((tt) => this.frame(tt));
    const dt = Math.min(0.1, this.lastT ? (t - this.lastT) / 1000 : 0.016);
    this.lastT = t;
    if (!this.scene) return;
    let active = false;

    if (this.attract) {
      this.attractT += dt;
      const { W, H } = this.scene, a = this.attractT;
      this.z = Math.max(this.zMin * 1.8, Math.min(this.sw / 900, Z_MAX));
      this.cx = W / 2 + Math.sin(a * 0.045) * W * 0.32;
      this.cy = H * 0.52 + Math.sin(a * 0.07 + 1) * H * 0.25;
      this.clampView();
      active = true;
    }
    if (this.fly) {
      const f = this.fly;
      f.t += dt;
      const e = ease(Math.min(1, f.t / f.d));
      this.z = Math.exp(Math.log(f.z0) + (Math.log(f.z1) - Math.log(f.z0)) * e);
      this.cx = f.x0 + (f.x1 - f.x0) * e;
      this.cy = f.y0 + (f.y1 - f.y0) * e;
      this.clampView();
      if (f.t >= f.d) { this.fly = null; this.dirty = true; }
      active = true;
    }
    if (this.vx || this.vy) {
      this.cx -= this.vx * dt / this.z; this.cy -= this.vy * dt / this.z;
      const k = Math.exp(-dt * 5);
      this.vx *= k; this.vy *= k;
      if (Math.hypot(this.vx, this.vy) < 15) { this.vx = this.vy = 0; this.dirty = true; }
      this.clampView();
      active = true;
    }
    for (const p of this.pops) p.age += dt;
    for (const m of this.misses) m.age += dt;
    this.pops = this.pops.filter((p) => p.age < 0.7);
    this.misses = this.misses.filter((m) => m.age < 0.9);
    if (this.hint) { this.hint.age += dt; if (this.hint.age > this.hint.life) { this.hint = null; this.dirty = true; } }
    if (this.pops.length || this.misses.length || this.hint) active = true;

    if (active || this.dirty) { this.render(active); this.dirty = false; }
  }

  render(moving) {
    const c = this.ctx, sc = this.scene, dpr = this.dpr;
    const cw = this.canvas.width, ch = this.canvas.height;
    const dz = this.z * dpr;
    const ox = cw / 2 - this.cx * dz, oy = ch / 2 - this.cy * dz;
    const vx0 = this.cx - this.sw / 2 / this.z, vx1 = this.cx + this.sw / 2 / this.z;
    const vy0 = this.cy - this.sh / 2 / this.z, vy1 = this.cy + this.sh / 2 / this.z;

    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = BG; c.fillRect(0, 0, cw, ch);

    let useCache = this.attract || dz <= this.k * 1.05;
    if (!useCache && (this.interacting || moving)) {
      let n = 0;
      for (const it of sc.items) { const b = it.bbox; if (b[2] >= vx0 && b[0] <= vx1 && b[3] >= vy0 && b[1] <= vy1) n++; }
      if (n > 220) useCache = true;
    }

    if (useCache) {
      const x0 = Math.max(0, vx0), y0 = Math.max(0, vy0);
      const x1 = Math.min(sc.W, vx1), y1 = Math.min(sc.H, vy1, this.cache.height / this.k);
      if (x1 > x0 && y1 > y0) {
        c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
        c.drawImage(this.cache, x0 * this.k, y0 * this.k, (x1 - x0) * this.k, (y1 - y0) * this.k,
          ox + x0 * dz, oy + y0 * dz, (x1 - x0) * dz, (y1 - y0) * dz);
      }
    } else {
      c.save();
      c.setTransform(dz, 0, 0, dz, ox, oy);
      c.beginPath(); c.rect(0, 0, sc.W, sc.H); c.clip();
      c.lineJoin = 'round'; c.lineCap = 'round';
      for (const it of sc.items) {
        const b = it.bbox;
        if (b[2] < vx0 || b[0] > vx1 || b[3] < vy0 || b[1] > vy1) continue;
        drawEntry(c, it);
      }
      c.restore();
    }

    // ---- overlays (screen space)
    c.setTransform(1, 0, 0, 1, 0, 0);
    const ringR = (t) => Math.max(((t.box[2] - t.box[0]) + (t.box[3] - t.box[1])) * 0.36 * dz, 11 * dpr);
    const centre = (t) => [ox + (t.box[0] + t.box[2]) / 2 * dz, oy + (t.box[1] + t.box[3]) / 2 * dz];
    if (this.showFound) {
      c.lineWidth = 6 * dpr; c.strokeStyle = 'rgba(255,255,255,0.9)';
      c.beginPath();
      const found = [];
      for (const t of sc.targets) {
        if (!t.found) continue;
        const [x, y] = centre(t), r = ringR(t);
        if (x + r < 0 || y + r < 0 || x - r > cw || y - r > ch) continue;
        c.moveTo(x + r, y); c.arc(x, y, r, 0, Math.PI * 2);
        found.push(t);
      }
      c.stroke();
      c.lineWidth = 3 * dpr; c.strokeStyle = '#22b05a'; c.stroke();
    }
    for (const p of this.pops) {
      const [x, y] = centre(p.t), k = p.age / 0.7, r = ringR(p.t) * (1 + 1.5 * (1 - ease(Math.min(1, k * 1.4))));
      c.globalAlpha = 1 - k;
      c.lineWidth = 4 * dpr; c.strokeStyle = '#ffd23f';
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke();
      c.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2, r1 = r * 1.15, r2 = r * (1.35 + k * 0.6);
        c.moveTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); c.lineTo(x + Math.cos(a) * r2, y + Math.sin(a) * r2);
      }
      c.stroke();
      c.globalAlpha = 1;
    }
    if (this.hint) {
      const h = this.hint, [x, y] = centre(h.t);
      const fade = Math.min(1, (h.life - h.age) / 0.5);
      const r = Math.max(ringR(h.t) * 1.5, 26 * dpr) + (Math.sin(h.age * 9) * 0.5 + 0.5) * 12 * dpr;
      c.globalAlpha = fade;
      c.lineWidth = 7 * dpr; c.strokeStyle = 'rgba(255,255,255,0.9)';
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke();
      c.lineWidth = 4 * dpr; c.strokeStyle = '#ff8a1f'; c.setLineDash([10 * dpr, 7 * dpr]); c.lineDashOffset = -h.age * 40 * dpr;
      c.stroke(); c.setLineDash([]);
      c.globalAlpha = 1;
    }
    for (const m of this.misses) {
      const k = m.age / 0.9, x = m.sx * dpr, y = m.sy * dpr, s = 10 * dpr;
      c.globalAlpha = 1 - k;
      c.lineCap = 'round';
      for (const [lw, col] of [[7 * dpr, '#fff'], [4 * dpr, '#e8413a']]) {
        c.lineWidth = lw; c.strokeStyle = col;
        c.beginPath(); c.moveTo(x - s, y - s); c.lineTo(x + s, y + s); c.moveTo(x + s, y - s); c.lineTo(x - s, y + s); c.stroke();
      }
      if (m.text) {
        c.font = `900 ${18 * dpr}px "Trebuchet MS", Arial, sans-serif`; c.textAlign = 'center';
        c.lineWidth = 4 * dpr; c.strokeStyle = '#fff'; c.lineJoin = 'round';
        const ty = y - s - 10 * dpr - k * 30 * dpr;
        c.strokeText(m.text, x, ty); c.fillStyle = '#e8413a'; c.fillText(m.text, x, ty);
      }
      c.globalAlpha = 1;
    }
  }
}
