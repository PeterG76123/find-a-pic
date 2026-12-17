// Camera and touch/mouse input. The 3D world is drawn by gl.js through a fixed
// orthographic camera; this class only decides which part of the picture is on screen
// (centre cx, cy in picture units and zoom z = screen px per unit), and draws the 2D
// effects (hint ring, misses, objects flying to their counter) on an overlay canvas.
import { GL, TARGET_BASE } from './gl.js';

const BG = 0x2d2a3a;
const SKY = 0xcfe9f7;
const Z_MAX = 14; // screen px per cm at full zoom
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export class View {
  constructor(canvas, fx) {
    this.canvas = canvas;
    this.gl = new GL(canvas);
    this.fx = fx;
    this.fctx = fx.getContext('2d');
    this.scene = null;
    this.cx = 0; this.cy = 0; this.z = 1;
    this.pointers = new Map();
    this.pinch = null; this.tap = null; this.samples = [];
    this.vx = 0; this.vy = 0;
    this.dirty = true;
    this.fly = null; this.attract = false; this.attractT = 0;
    this.pops = []; this.misses = []; this.flyers = []; this.hint = null; this.sparks = []; this.bursts = [];
    this.inputEnabled = false;
    this.onTap = null;
    this.resize();
    addEventListener('resize', () => this.resize());
    this.bindInput();
    this.lastT = 0;
    requestAnimationFrame((t) => this.frame(t));
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.dpr = dpr;
    this.sw = this.canvas.clientWidth || innerWidth;
    this.sh = this.canvas.clientHeight || innerHeight;
    this.gl.setSize(this.sw * dpr, this.sh * dpr);
    this.fx.width = Math.round(this.sw * dpr);
    this.fx.height = Math.round(this.sh * dpr);
    if (this.scene) this.clampView();
    this.dirty = true;
  }

  setScene(scene) {
    this.scene = scene;
    this.pops = []; this.misses = []; this.flyers = []; this.hint = null; this.fly = null; this.sparks = []; this.bursts = [];
    this.diving = null; this.rising = null; this.inkMul = 1; this.door = null; this.outPush = 0;
    this.fit();
  }
  // How far in this picture can zoom, and how its ink scales (zoom stages use bigger units).
  get zMax() { return this.scene?.zMax ?? Z_MAX; }
  get inkK() { return (this.scene?.inkK ?? 1) * (this.inkMul ?? 1); }

  // The Zoom journey's dive: flies into a planet of this picture (home: its centre u, v and
  // radius r in picture units) until it is as big as the next picture's globe will be when
  // that picture is shown whole. Then onSwap() puts the next picture in, and the last frame
  // of this one fades away over it, so the two meet without a jump.
  dive(home, next, onSwap, secs = this.diveSecs || 2.8) {
    const a = this.area, zfit = Math.min((a.x1 - a.x0) / next.W, (a.y1 - a.y0) / next.H);
    const z1 = next.globeR * zfit / home.r;
    const [sx, sy] = this.toScreen(home.u, home.v), mx = (a.x0 + a.x1) / 2, my = (a.y0 + a.y1) / 2;
    this.fly = null; this.vx = this.vy = 0;
    this.diving = { home, z0: this.z, z1, s0x: sx - mx, s0y: sy - my, mx, my, t: 0, d: secs, onSwap, k1: home.r / next.globeR * ((next.inkK ?? 1) / (this.scene.inkK ?? 1)) };
  }

  // The reverse of a dive: the player zoomed out of this picture. onSwap() puts the outer
  // picture (outer) in; it starts with its home exactly where this picture's entry circle
  // was, the same size, and pulls back to show the whole outer picture, while the last frame
  // of this one fades away.
  diveOut(outer, onSwap, secs = 1.7) {
    const cur = this.scene, home = outer.home;
    this.render();
    const img = document.createElement('canvas');
    img.width = this.canvas.width; img.height = this.canvas.height;
    img.getContext('2d').drawImage(this.canvas, 0, 0);
    const [gx, gy] = this.toScreen(cur.W / 2, cur.H / 2), gr = Math.max(4, (cur.globeR || Math.min(cur.W, cur.H) / 2) * this.z);
    // the outer picture's ink starts as fine as it was at the end of the dive in (see dive)
    const k0 = home.r / (cur.globeR || 1) * ((cur.inkK ?? 1) / (outer.inkK ?? 1));
    onSwap();
    const z0 = gr / home.r;
    this.z = z0;
    this.cx = home.u - (gx - this.sw / 2) / z0; this.cy = home.v - (gy - this.sh / 2) / z0;
    const [x1, y1] = this.centreFor(this.zMin);
    this.fly = null; this.vx = this.vy = 0;
    this.rising = { z0, x0: this.cx, y0: this.cy, x1, y1, t: 0, d: secs, k0 };
    this.inkMul = this.rising.k0;
    this.fade = { img, age: 0, dur: 0.9 };
    this.dirty = true;
  }
  // The way into the next stage (null if it isn't open): {u, v, r, label} in picture units.
  // It glows, and zooming right into it dives in; zooming out past the whole picture goes
  // back out. onEdge('in' | 'out') is told when the player does either.
  setDoor(d) { this.door = d; this.doorT = 0; this.dirty = true; }
  // A zoom of factor f centred on screen point (sx, sy) was asked for: true if it took the
  // player into the next stage or out to the last one instead.
  edge(f, sx, sy, pinch = false) {
    if (!this.onEdge || this.diving || this.rising || !this.scene) return false;
    const a = this.area, short = Math.min(a.x1 - a.x0, a.y1 - a.y0);
    if (f > 1) {
      this.outPush = 0;
      const d = this.door;
      if (!d) return false;
      const [x, y] = this.toScreen(d.u, d.v), r = d.r * this.z;
      const aimed = Math.hypot(sx - x, sy - y) < Math.max(r * 1.15, 40);
      if (aimed && (r >= 0.3 * short || this.z >= this.zMax * 0.98)) { this.onEdge('in'); return true; }
      return false;
    }
    if (f < 1 && this.z <= this.zMin * 1.002) {
      this.outPush = pinch ? Math.log(f) : (this.outPush || 0) + Math.log(f);
      if (this.outPush < Math.log(0.72)) { this.outPush = 0; this.onEdge('out'); return true; }
    }
    return false;
  }

  // Screen margins (CSS px) covered by the HUD. Every part of the picture can be moved
  // into the clear area between them, and "fit" shows the whole picture inside it.
  setInsets(top = 0, bottom = 0) {
    const wasFit = this.scene && this.z <= this.zMin * 1.001;
    this.insets = { top, bottom };
    if (!this.scene || this.diving || this.rising) return;
    if (wasFit) this.fit(); else this.clampView();
    this.dirty = true;
  }
  get area() {
    const i = this.insets || { top: 0, bottom: 0 };
    return { x0: 0, x1: this.sw, y0: i.top, y1: Math.max(i.top + 50, this.sh - i.bottom) };
  }
  get zMin() {
    if (!this.scene) return 1;
    const a = this.area;
    return Math.min((a.x1 - a.x0) / this.scene.W, (a.y1 - a.y0) / this.scene.H);
  }
  // View centre that puts the middle of the picture in the middle of the clear area.
  centreFor(z) {
    const a = this.area;
    return [this.scene.W / 2 - ((a.x0 + a.x1) / 2 - this.sw / 2) / z, this.scene.H / 2 - ((a.y0 + a.y1) / 2 - this.sh / 2) / z];
  }

  fit() {
    this.z = this.zMin;
    [this.cx, this.cy] = this.centreFor(this.z);
    this.dirty = true;
  }

  clampView() {
    const { W, H } = this.scene, a = this.area;
    this.z = clamp(this.z, this.zMin, this.zMax);
    const z = this.z, [mx, my] = this.centreFor(z);
    // the picture's edges may come as far in as the edges of the clear area
    const lo = (s0, half) => (half - s0) / z;
    if (W * z <= a.x1 - a.x0) this.cx = mx;
    else this.cx = clamp(this.cx, lo(a.x0, this.sw / 2), W - (a.x1 - this.sw / 2) / z);
    if (H * z <= a.y1 - a.y0) this.cy = my;
    else this.cy = clamp(this.cy, lo(a.y0, this.sh / 2), H - (a.y1 - this.sh / 2) / z);
  }

  toWorld(sx, sy) { return [this.cx + (sx - this.sw / 2) / this.z, this.cy + (sy - this.sh / 2) / this.z]; }
  toScreen(wx, wy) { return [(wx - this.cx) * this.z + this.sw / 2, (wy - this.cy) * this.z + this.sh / 2]; }

  zoomAt(sx, sy, f) {
    if (this.edge(f, sx, sy)) return;
    const [wx, wy] = this.toWorld(sx, sy);
    this.z = clamp(this.z * f, this.zMin, this.zMax);
    this.cx = wx - (sx - this.sw / 2) / this.z;
    this.cy = wy - (sy - this.sh / 2) / this.z;
    this.clampView();
    this.dirty = true;
  }

  flyTo(x, y, z, ms = 600) {
    this.vx = this.vy = 0;
    this.fly = { x0: this.cx, y0: this.cy, z0: this.z, x1: x, y1: y, z1: clamp(z, this.zMin, this.zMax), t: 0, d: ms / 1000 };
  }
  zoomBy(f) { if (this.edge(f, this.sw / 2, (this.area.y0 + this.area.y1) / 2)) return; this.flyTo(this.cx, this.cy, this.z * f, 250); }
  zoomFit() { const [x, y] = this.centreFor(this.zMin); this.flyTo(x, y, this.zMin, 400); }

  // ------------------------------------------------------------------ input
  bindInput() {
    const cv = this.canvas;
    cv.addEventListener('pointerdown', (e) => {
      if (!this.inputEnabled) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      cv.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.fly = null; this.vx = this.vy = 0;
      if (this.pointers.size === 1) {
        this.tap = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
        this.samples = [];
        // the level editor may take a drag that starts on the selected thing
        this.dragging = !!(this.onDragStart && this.onDragStart(e.clientX, e.clientY));
      } else {
        if (this.dragging) { this.dragging = false; this.onDragEnd?.(); }
        this.tap = null;
        this.startPinch();
      }
    });
    cv.addEventListener('pointermove', (e) => {
      const p = this.pointers.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (this.tap && Math.hypot(e.clientX - this.tap.x, e.clientY - this.tap.y) > 9) this.tap = null;
      if (this.pointers.size === 1 && this.dragging) {
        this.onDragMove(dx, dy, e.clientX, e.clientY);
      } else if (this.pointers.size === 1) {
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
        if (this.onTap) this.onTap(e.clientX, e.clientY);
      }
      if (this.dragging && this.pointers.size === 0) { this.dragging = false; this.onDragEnd?.(); this.samples = []; return; }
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
    const want = this.pinch.z * d / this.pinch.d;
    if ((want > this.z * 1.002 || want < this.zMin) && this.edge(want > this.z ? want / this.z : want / this.zMin, m.x, m.y, true)) {
      this.pinch = null; this.pointers.clear(); this.tap = null;
      return;
    }
    this.z = clamp(want, this.zMin, this.zMax);
    this.cx = this.pinch.wx - (m.x - this.sw / 2) / this.z;
    this.cy = this.pinch.wy - (m.y - this.sh / 2) / this.z;
    this.clampView();
  }

  // ------------------------------------------------------------------ picking
  // Hidden object under a screen point (css px), or null. Generous when zoomed in, tight
  // when zoomed out so you can't find things by tapping blindly.
  pickTarget(sx, sy) {
    if (!this.scene) return null;
    if (this.dirty) this.render();
    const dpr = this.dpr;
    const rad = Math.min(12, 3 * this.z * this.inkK) * dpr;
    const id = this.gl.pick(sx * dpr, sy * dpr, rad, (i) => i >= TARGET_BASE);
    if (!id) return null;
    const base = TARGET_BASE + ((id - TARGET_BASE) & ~63);
    return this.scene.targets.find((t) => t.base === base && !t.found) || null;
  }

  // ------------------------------------------------------------------ effects
  addPop(t) { this.pops.push({ t, age: 0 }); }
  addMiss(sx, sy, text) { this.misses.push({ sx, sy, text, age: 0 }); }
  setHint(t, secs = 4) { this.hint = { t, age: 0, life: secs }; }

  // A quick fireworks show over the picture (play carries on underneath). x, y: CSS px of
  // the counter that was completed; the bursts go off across the top half of the screen.
  fireworks(x, y) {
    const spots = [[x, y - 40], [this.sw * 0.25, this.sh * 0.3], [this.sw * 0.72, this.sh * 0.22], [this.sw * 0.5, this.sh * 0.42], [this.sw * 0.15, this.sh * 0.5], [this.sw * 0.85, this.sh * 0.45]];
    spots.forEach(([bx, by], i) => this.bursts.push({ x: bx, y: by, delay: i * 0.22 }));
  }
  burst(x, y) {
    const cols = ['#ff5b5b', '#ffd23f', '#5cd05f', '#4fb3ff', '#ff8ad1', '#b78cff', '#ffffff', '#ff9f43'];
    const c1 = cols[Math.floor(Math.random() * cols.length)], c2 = cols[Math.floor(Math.random() * cols.length)];
    const n = 34, sp = 150 + Math.random() * 90;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.2, v = sp * (0.75 + Math.random() * 0.4);
      this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: 0.9 + Math.random() * 0.5, col: i % 2 ? c1 : c2 });
    }
  }

  // Lifts a found object out of the picture and flies it to (tx, ty) on screen.
  flyAway(t, tx, ty, onLand) {
    const p = this.scene.pic, dpr = this.dpr;
    const pad = 4;
    const u0 = p.u0 + t.box[0] - pad, u1 = p.u0 + t.box[2] + pad, v0 = p.v0 + t.box[1] - pad, v1 = p.v0 + t.box[3] + pad;
    const wCss = Math.max(18, (u1 - u0) * this.z), hCss = Math.max(18 * (v1 - v0) / (u1 - u0), (v1 - v0) * this.z);
    const k = Math.min(1, 520 / Math.max(wCss * dpr, hCss * dpr));
    const img = this.gl.snapshot(u0, u1, v0, v1, wCss * dpr * k, hCss * dpr * k, {
      objects: [t.mesh], ink: clamp(0.42 * this.z * this.inkK, 0.6, 2.4) * dpr * k,
    });
    t.mesh.visible = false;
    this.dirty = true;
    const [sx, sy] = this.toScreen((t.box[0] + t.box[2]) / 2, (t.box[1] + t.box[3]) / 2);
    this.flyers.push({ img, sx, sy, w: wCss, h: hCss, tx, ty, age: 0, dur: 0.95, onLand, spin: (Math.random() - 0.5) * 1.2 });
  }

  // ------------------------------------------------------------------ loop
  frame(t) {
    requestAnimationFrame((tt) => this.frame(tt));
    const dt = Math.min(0.1, this.lastT ? (t - this.lastT) / 1000 : 0.016);
    this.lastT = t;
    if (!this.scene) return;

    if (this.attract) {
      this.attractT += dt;
      const { W, H } = this.scene, a = this.attractT;
      this.z = Math.max(this.zMin * 1.7, Math.min(this.sw / 1100, this.zMax));
      this.cx = W / 2 + Math.sin(a * 0.045) * W * 0.32;
      this.cy = H * 0.5 + Math.sin(a * 0.07 + 1) * H * 0.25;
      this.clampView();
      this.dirty = true;
    }
    if (this.diving) {
      const dv = this.diving;
      dv.t += dt;
      const e = ease(Math.min(1, dv.t / dv.d));
      this.z = Math.exp(Math.log(dv.z0) + (Math.log(dv.z1) - Math.log(dv.z0)) * e);
      this.inkMul = Math.pow(dv.k1, e);
      // the planet slides to the middle of the screen as it grows
      const px = dv.mx + dv.s0x * (1 - e), py = dv.my + dv.s0y * (1 - e);
      this.cx = dv.home.u - (px - this.sw / 2) / this.z;
      this.cy = dv.home.v - (py - this.sh / 2) / this.z;
      this.dirty = true;
      if (dv.t >= dv.d) {
        this.render();
        const img = document.createElement('canvas');
        img.width = this.canvas.width; img.height = this.canvas.height;
        img.getContext('2d').drawImage(this.canvas, 0, 0);
        this.diving = null;
        dv.onSwap();
        this.inkMul = 1;
        this.fade = { img, age: 0, dur: 0.8 };
        this.dirty = true;
      }
    }
    if (this.rising) {
      const r = this.rising;
      r.t += dt;
      const e = ease(Math.min(1, r.t / r.d));
      this.z = Math.exp(Math.log(r.z0) + (Math.log(this.zMin) - Math.log(r.z0)) * e);
      this.cx = r.x0 + (r.x1 - r.x0) * e; this.cy = r.y0 + (r.y1 - r.y0) * e;
      this.inkMul = Math.pow(r.k0, 1 - e);
      this.dirty = true;
      if (r.t >= r.d) { this.rising = null; this.inkMul = 1; this.fit(); }
    }
    if (this.door) this.doorT += dt;
    if (this.fade) { this.fade.age += dt; if (this.fade.age >= this.fade.dur) { this.fade = null; this.fxShown = true; } }
    if (this.fly) {
      const f = this.fly;
      f.t += dt;
      const e = ease(Math.min(1, f.t / f.d));
      this.z = Math.exp(Math.log(f.z0) + (Math.log(f.z1) - Math.log(f.z0)) * e);
      this.cx = f.x0 + (f.x1 - f.x0) * e;
      this.cy = f.y0 + (f.y1 - f.y0) * e;
      this.clampView();
      if (f.t >= f.d) this.fly = null;
      this.dirty = true;
    }
    if (this.vx || this.vy) {
      this.cx -= this.vx * dt / this.z; this.cy -= this.vy * dt / this.z;
      const k = Math.exp(-dt * 5);
      this.vx *= k; this.vy *= k;
      if (Math.hypot(this.vx, this.vy) < 15) this.vx = this.vy = 0;
      this.clampView();
      this.dirty = true;
    }
    for (const p of this.pops) p.age += dt;
    for (const b of this.bursts) { b.delay -= dt; if (b.delay <= 0) this.burst(b.x, b.y); }
    this.bursts = this.bursts.filter((b) => b.delay > 0);
    for (const s of this.sparks) {
      s.age += dt; s.x += s.vx * dt; s.y += s.vy * dt;
      s.vy += 220 * dt; const k = Math.exp(-dt * 2.2); s.vx *= k; s.vy *= k;
    }
    this.sparks = this.sparks.filter((s) => s.age < s.life);
    for (const m of this.misses) m.age += dt;
    for (const f of this.flyers) {
      f.age += dt;
      if (f.age >= f.dur && !f.landed) { f.landed = true; if (f.onLand) f.onLand(); }
    }
    this.pops = this.pops.filter((p) => p.age < 0.7);
    this.misses = this.misses.filter((m) => m.age < 0.9);
    this.flyers = this.flyers.filter((f) => !f.landed);
    if (this.hint) { this.hint.age += dt; if (this.hint.age > this.hint.life) this.hint = null; }
    const fx = this.sel || this.door || this.pops.length || this.misses.length || this.hint || this.flyers.length || this.sparks.length || this.bursts.length || this.fade || this.fxShown;

    const moved = this.dirty;
    if (this.dirty) this.render();
    if (fx || moved) this.drawFx();
  }

  render() {
    const { pic, W, H } = this.scene, dpr = this.dpr, z = this.z;
    const hw = this.sw / 2 / z, hh = this.sh / 2 / z;
    const u0 = pic.u0 + this.cx - hw, u1 = pic.u0 + this.cx + hw;
    const v0 = pic.v0 + this.cy - hh, v1 = pic.v0 + this.cy + hh;
    const [px, py] = this.toScreen(0, 0);
    const clip = [px * dpr, py * dpr, W * z * dpr, H * z * dpr];
    const raw = 0.42 * z * dpr * this.inkK;
    const ink = { rad: clamp(raw, 1, 2.4 * dpr), alpha: clamp(0.3 + raw * 0.9, 0.3, 1) };
    this.gl.draw(u0, u1, v0, v1, clip, ink, BG, this.scene.sky ?? SKY);
    this.dirty = false;
  }

  drawFx() {
    const c = this.fctx, dpr = this.dpr;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.fx.width, this.fx.height);
    this.fxShown = false;
    if (!this.scene) return;
    if (this.fade) {
      const k = this.fade.age / this.fade.dur;
      c.globalAlpha = 1 - k * k;
      c.drawImage(this.fade.img, 0, 0, this.fx.width, this.fx.height);
      c.globalAlpha = 1;
      this.fxShown = true;
    }
    const z = this.z;
    const centre = (t) => this.toScreen((t.box[0] + t.box[2]) / 2, (t.box[1] + t.box[3]) / 2).map((v) => v * dpr);
    const ringR = (t) => Math.max(((t.box[2] - t.box[0]) + (t.box[3] - t.box[1])) * 0.36 * z * dpr, 11 * dpr);

    if (this.door && !this.diving) {
      // the way into the next stage: a glowing, breathing ring with its name
      const d = this.door, [x, y] = this.toScreen(d.u, d.v).map((v) => v * dpr);
      const r = Math.max(d.r * z * dpr * 1.25, 16 * dpr) + Math.sin(this.doorT * 3) * 3 * dpr;
      c.lineWidth = 8 * dpr; c.strokeStyle = 'rgba(255,255,255,0.55)';
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke();
      c.lineWidth = 4 * dpr; c.strokeStyle = '#ffd23f'; c.setLineDash([14 * dpr, 9 * dpr]); c.lineDashOffset = -this.doorT * 30 * dpr;
      c.stroke(); c.setLineDash([]);
      if (d.label) {
        c.font = `900 ${14 * dpr}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
        const tw = c.measureText(d.label).width + 18 * dpr, ty = y - r - 16 * dpr;
        c.fillStyle = '#ffd23f'; c.strokeStyle = '#26232a'; c.lineWidth = 3 * dpr;
        c.beginPath(); c.roundRect(x - tw / 2, ty - 12 * dpr, tw, 24 * dpr, 12 * dpr); c.fill(); c.stroke();
        c.fillStyle = '#26232a'; c.fillText(d.label, x, ty + 1 * dpr);
      }
      this.fxShown = true;
    }
    if (this.sel) {
      // the level editor's selected thing
      const p = this.scene.pic, [x0, y0] = this.toScreen(this.sel[0] - p.u0, this.sel[1] - p.v0).map((v) => v * dpr), [x1, y1] = this.toScreen(this.sel[2] - p.u0, this.sel[3] - p.v0).map((v) => v * dpr);
      c.lineWidth = 5 * dpr; c.strokeStyle = 'rgba(255,255,255,0.9)'; c.strokeRect(x0 - 4 * dpr, y0 - 4 * dpr, x1 - x0 + 8 * dpr, y1 - y0 + 8 * dpr);
      c.lineWidth = 2.5 * dpr; c.strokeStyle = '#ff3fa4'; c.setLineDash([8 * dpr, 5 * dpr]); c.strokeRect(x0 - 4 * dpr, y0 - 4 * dpr, x1 - x0 + 8 * dpr, y1 - y0 + 8 * dpr); c.setLineDash([]);
      this.fxShown = true;
    }
    for (const p of this.pops) {
      const [x, y] = centre(p.t), k = p.age / 0.7, r = ringR(p.t) * (1 + 1.5 * ease(Math.min(1, k * 1.4)));
      c.globalAlpha = 1 - k;
      c.lineWidth = 4 * dpr; c.strokeStyle = '#ffd23f'; c.lineCap = 'round';
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke();
      c.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2, r1 = r * 1.15, r2 = r * (1.35 + k * 0.6);
        c.moveTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); c.lineTo(x + Math.cos(a) * r2, y + Math.sin(a) * r2);
      }
      c.stroke();
      c.globalAlpha = 1;
      this.fxShown = true;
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
      this.fxShown = true;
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
      this.fxShown = true;
    }
    for (const s of this.sparks) {
      const k = s.age / s.life;
      c.globalAlpha = k < 0.7 ? 1 : (1 - k) / 0.3;
      c.strokeStyle = s.col; c.lineCap = 'round'; c.lineWidth = 3.2 * dpr * (1 - k * 0.5);
      c.beginPath(); c.moveTo(s.x * dpr, s.y * dpr); c.lineTo((s.x - s.vx * 0.05) * dpr, (s.y - s.vy * 0.05) * dpr); c.stroke();
      if (Math.random() < 0.3) { c.fillStyle = '#fff'; c.fillRect(s.x * dpr - dpr, s.y * dpr - dpr, 2 * dpr, 2 * dpr); }
      c.globalAlpha = 1;
      this.fxShown = true;
    }
    for (const f of this.flyers) {
      const k = Math.min(1, f.age / f.dur);
      // Pop up a little, then swoop down to the counter while shrinking.
      const lift = Math.min(1, k / 0.22);
      const m = ease(Math.max(0, (k - 0.22) / 0.78));
      const big = Math.max(f.w, f.h);
      const endScale = Math.min(1.2, 34 / Math.max(1, big));
      const startScale = 1 + 0.3 * Math.sin(lift * Math.PI / 2);
      const scale = startScale * (1 - m) + endScale * m;
      const cxp = f.sx + (f.tx - f.sx) * 0.2, cyp = Math.min(f.sy, f.ty) - 140;
      const sy = f.sy - 16 * lift;
      const bx = (1 - m) * (1 - m) * f.sx + 2 * (1 - m) * m * cxp + m * m * f.tx;
      const by = (1 - m) * (1 - m) * sy + 2 * (1 - m) * m * cyp + m * m * f.ty;
      c.save();
      c.translate(bx * dpr, by * dpr);
      c.rotate(f.spin * m);
      const w = f.w * scale * dpr, h = f.h * scale * dpr;
      c.globalAlpha = k > 0.94 ? Math.max(0, (1 - k) / 0.06) : 1;
      c.shadowColor = 'rgba(0,0,0,0.35)'; c.shadowBlur = 10 * dpr; c.shadowOffsetY = 4 * dpr;
      c.drawImage(f.img, -w / 2, -h / 2, w, h);
      c.restore();
      this.fxShown = true;
    }
  }

  // Picture of the whole level (for menus).
  thumbnail(w, h) {
    const p = this.scene.pic;
    return this.gl.snapshot(p.u0, p.u1, p.v0, p.v1, w, h, { sky: this.scene.sky ?? SKY, ink: 0.7 });
  }
}
