// A scene is an ordered list of drawable items plus the flat "surfaces" that hidden
// objects can rest on. Items are drawn back-to-front in insertion order.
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

export class Scene {
  constructor(W, H) {
    this.W = W; this.H = H;
    this.items = []; this.surfaces = []; this.targets = [];
  }

  custom(bbox, draw) {
    const it = { bbox, draw };
    this.items.push(it);
    return it;
  }

  surface(x0, x1, y, weight = 1) { this.surfaces.push({ x0, x1, y, w: weight }); }

  put(name, x, y, o = {}) {
    const a = ART[name];
    if (!a) throw new Error('Unknown art: ' + name);
    const s = o.s ?? 1, rot = o.rot ?? 0, flip = o.flip ? -1 : 1;
    const pal = o.pal ?? (a.pals ? a.pals[(o.pi ?? 0) % a.pals.length] : null);
    const seed = o.seed ?? (((Math.round(x) * 73856093) ^ (Math.round(y) * 19349663)) >>> 0);
    const it = { art: a, name, x, y, s, rot, flip, pal, seed };
    it.box = artBox(a, x, y, s, rot);
    it.bbox = pad(it.box, 0.12);
    this.items.push(it);
    if (a.surfaces && !o.noSurf && rot === 0) {
      for (const [lx0, lx1, ly] of a.surfaces) {
        let X0 = x + lx0 * s * flip, X1 = x + lx1 * s * flip;
        if (X0 > X1) [X0, X1] = [X1, X0];
        this.surfaces.push({ x0: X0, x1: X1, y: y + ly * s, w: o.sw ?? 1 });
      }
    }
    return it;
  }

  // Scatter decoys, then hidden targets, onto the surfaces. Deterministic for a seed.
  scatter(seed, targetTypes, perType, decoyTypes, decoyCount) {
    const r = mulberry32(seed);
    const surfs = this.surfaces.filter((s) => s.x1 - s.x0 >= 8);
    const weights = surfs.map((s) => (s.x1 - s.x0) * s.w);
    const total = weights.reduce((a, b) => a + b, 0);
    const pick = () => {
      let v = r() * total;
      for (let i = 0; i < surfs.length; i++) { v -= weights[i]; if (v <= 0) return surfs[i]; }
      return surfs[surfs.length - 1];
    };
    const placed = [];
    const overlaps = (b) => placed.some((p) => b[0] < p[2] && b[2] > p[0] && b[1] < p[3] && b[3] > p[1]);

    const tryPlace = (name, isTarget) => {
      const a = ART[name];
      for (let attempt = 0; attempt < 120; attempt++) {
        const sf = pick();
        const s = 0.8 + r() * 0.4;
        if (sf.x1 - sf.x0 < a.w * s * 0.6) continue;
        let rot;
        if (a.lie && r() < 0.45) rot = (r() - 0.5) * Math.PI * 1.2;
        else rot = (r() - 0.5) * 0.3;
        const flip = r() < 0.5;
        const x = sf.x0 + r() * (sf.x1 - sf.x0);
        const ob = artBox(a, 0, 0, s, rot);
        const y = sf.y - ob[3];
        const box = [x + ob[0] - 1, y + ob[1] - 1, x + ob[2] + 1, y + ob[3] + 1];
        if (box[0] < 2 || box[2] > this.W - 2 || box[1] < 2) continue;
        if (overlaps(box)) continue;
        placed.push(box);
        const it = this.put(name, x, y, { s, rot, flip, pi: Math.floor(r() * 64), noSurf: true });
        if (isTarget) { it.type = name; it.id = this.targets.length; it.found = false; this.targets.push(it); }
        return it;
      }
      return null;
    };

    for (let i = 0; i < decoyCount; i++) tryPlace(decoyTypes[i % decoyTypes.length], false);
    for (let k = 0; k < perType; k++) for (const t of targetTypes) {
      if (!tryPlace(t, true)) console.warn('Could not place', t);
    }
  }
}
