// A scene is a list of drawable items, each with a depth key `z`. The picture is
// drawn back-to-front by z, so things lower on the page cover things behind them,
// like a busy hidden-picture puzzle drawn from a raised viewpoint.
//
// Surfaces are flat 2D areas that hidden objects can rest on: patches of floor, or the
// tops of desks, tables, counters and shelves. Objects resting on a table take the
// table's depth so they are drawn on top of it.
import { ART, mulberry32 } from './art.js';

// Axis-aligned bounds of an art box placed at (x,y) with scale s and rotation rot.
export function artBox(a, x, y, s, rot) {
  const cs = Math.cos(rot), sn = Math.sin(rot);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [lx, ly] of [[-a.w / 2, 0], [a.w / 2, 0], [a.w / 2, -a.h], [-a.w / 2, -a.h]]) {
    const px = (lx * cs - ly * sn) * s, py = (lx * sn + ly * cs) * s;
    if (px < x0) x0 = px; if (px > x1) x1 = px;
    if (py < y0) y0 = py; if (py > y1) y1 = py;
  }
  return [x + x0, y + y0, x + x1, y + y1];
}

function pad(b, f) {
  const p = Math.max(b[2] - b[0], b[3] - b[1]) * f + 2;
  return [b[0] - p, b[1] - p, b[2] + p, b[3] + p];
}

const hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

export function drawEntry(c, it) {
  if (it.art) {
    c.save();
    c.translate(it.x, it.y);
    if (it.rot) c.rotate(it.rot);
    c.scale(it.s * it.flip, it.s);
    it.art.draw(c, it.pal, it.seed);
    c.restore();
  } else {
    it.draw(c);
  }
}

// Depth of something resting on `owner` at world y.
const onZ = (owner, y) => owner.z + 0.002 + Math.max(0, y - owner.box[1]) * 1e-5;

// Scratch canvas used to measure how much of an object is hidden behind others.
let probe = null;
function visibleFrac(it, items) {
  if (!probe) {
    probe = document.createElement('canvas');
    probe.width = probe.height = 72;
    probe.ctx = probe.getContext('2d', { willReadFrequently: true });
  }
  const c = probe.ctx, b = it.box;
  const k = 68 / Math.max(b[2] - b[0], b[3] - b[1]);
  const count = () => {
    const d = c.getImageData(0, 0, 72, 72).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 128) n++;
    return n;
  };
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'source-over';
  c.clearRect(0, 0, 72, 72);
  c.setTransform(k, 0, 0, k, 2 - b[0] * k, 2 - b[1] * k);
  drawEntry(c, it);
  const n0 = count();
  if (!n0) return 0;
  c.globalCompositeOperation = 'destination-out';
  for (const o of items) if (o !== it && o.z > it.z && hit(o.bbox, b)) drawEntry(c, o);
  const n1 = count();
  c.globalCompositeOperation = 'source-over';
  return n1 / n0;
}

export class Scene {
  constructor(W, H) {
    this.W = W; this.H = H;
    this.items = []; this.surfaces = []; this.targets = [];
    this.n = 0;
  }

  add(it, z) { it.z = z; it.ord = this.n++; this.items.push(it); return it; }

  // A custom drawing (backgrounds, floors, walls). Drawn at depth z.
  custom(bbox, draw, z = -1e6) { return this.add({ bbox, draw }, z); }

  // A flat area objects can rest on. y0..y1 is the range of resting points (depth).
  surface(x0, x1, y0, y1, w = 1, owner = null) { this.surfaces.push({ x0, x1, y0, y1, w, owner }); }

  make(name, x, y, o = {}) {
    const a = ART[name];
    if (!a) throw new Error('Unknown art: ' + name);
    const s = o.s ?? 1, rot = o.rot ?? 0, flip = o.flip ? -1 : 1;
    const pal = o.pal ?? (a.pals ? a.pals[(o.pi ?? 0) % a.pals.length] : null);
    const seed = o.seed ?? (((Math.round(x) * 73856093) ^ (Math.round(y) * 19349663)) >>> 0);
    const it = { art: a, name, x, y, s, rot, flip, pal, seed };
    it.box = artBox(a, x, y, s, rot);
    it.bbox = pad(it.box, 0.12);
    return it;
  }

  // Place an art item. Options: s, rot, flip, pi/pal, seed, z (depth), on (item it rests on),
  // noSurf (don't offer its tops as surfaces), sw (surface weight).
  put(name, x, y, o = {}) {
    const it = this.make(name, x, y, o);
    const z = o.z ?? (o.on ? onZ(o.on, y) : y);
    this.add(it, z);
    const a = it.art, s = it.s, f = it.flip;
    if (!o.noSurf && !it.rot) {
      const flat = (lx0, lx1, ly0, ly1) => {
        let X0 = x + lx0 * s * f, X1 = x + lx1 * s * f;
        if (X0 > X1) [X0, X1] = [X1, X0];
        this.surface(X0, X1, y + ly0 * s, y + ly1 * s, o.sw ?? a.sw ?? 1, it);
      };
      for (const [lx0, lx1, ly0, ly1] of a.tops || []) flat(lx0, lx1, ly0, ly1);
      for (const [lx0, lx1, ly] of a.surfaces || []) flat(lx0, lx1, ly - 3, ly);
    }
    return it;
  }

  // Scatter decoys, then the hidden targets, over the surfaces. Deterministic for a seed.
  // depthScale(y) gives the drawing scale for something standing on the floor at y.
  scatter(seed, { targets: targetTypes = [], perType = 0, decoys: decoyTypes, count: decoyCount, depthScale, floorOnly = false, minVis = 0.4 }) {
    const r = mulberry32(seed);
    const surfs = this.surfaces.filter((s) => s.x1 - s.x0 >= 10 && (!floorOnly || !s.owner));
    const weights = surfs.map((s) => (s.x1 - s.x0) * Math.max(6, s.y1 - s.y0) * s.w);
    const total = weights.reduce((a, b) => a + b, 0);
    const pick = () => {
      let v = r() * total;
      for (let i = 0; i < surfs.length; i++) { v -= weights[i]; if (v <= 0) return surfs[i]; }
      return surfs[surfs.length - 1];
    };
    const placed = [];

    const tryPlace = (name, isTarget) => {
      const a = ART[name];
      const need = isTarget ? 0.62 : minVis;
      const big = Math.max(a.w, a.h);
      for (let attempt = 0; attempt < 260; attempt++) {
        const sf = pick();
        const x = sf.x0 + r() * (sf.x1 - sf.x0);
        const y = sf.y0 + r() * (sf.y1 - sf.y0);
        const base = sf.owner ? sf.owner.s : depthScale(y);
        const s = base * (0.85 + r() * 0.35);
        if (sf.x1 - sf.x0 < a.w * s * 0.7) continue;
        let rot;
        if (a.lie && r() < 0.5) rot = (r() - 0.5) * Math.PI * 1.3;
        else if (!sf.owner && big <= 50 && r() < 0.3) rot = (r() < 0.5 ? -1 : 1) * (0.3 + r() * 1.2); // knocked over
        else rot = (r() - 0.5) * (big <= 50 ? 0.3 : 0.08);
        const ob = artBox(a, 0, 0, s, rot);
        const yy = y - ob[3];
        const box = [x + ob[0] - 1, yy + ob[1] - 1, x + ob[2] + 1, yy + ob[3] + 1];
        if (box[0] < 14 || box[2] > this.W - 14 || box[1] < 14 || box[3] > this.H - 14) continue;
        if (placed.some((p) => hit(box, p))) continue;
        const it = this.make(name, x, yy, { s, rot, flip: r() < 0.5, pi: Math.floor(r() * 64) });
        it.z = sf.owner ? onZ(sf.owner, y) : y;
        if (visibleFrac(it, this.items) < need) continue;
        placed.push(box);
        this.add(it, it.z);
        if (isTarget) { it.type = name; it.id = this.targets.length; it.found = false; this.targets.push(it); }
        return it;
      }
      return null;
    };

    for (let k = 0; k < perType; k++) for (const t of targetTypes) {
      if (!tryPlace(t, true)) console.warn('Could not place', t);
    }
    for (let i = 0; i < decoyCount; i++) tryPlace(decoyTypes[i % decoyTypes.length], false);
  }

  // Sort into drawing order once everything is placed.
  finish() {
    this.items.sort((a, b) => a.z - b.z || a.ord - b.ord);
    return this;
  }
}
