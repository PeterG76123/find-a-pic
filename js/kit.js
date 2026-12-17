// 3D cartoon model kit.
// Every model is built from simple solids (boxes, cylinders, spheres, rings, extruded
// outlines) in local units of 1 cm, with its origin on the floor at the centre of its
// footprint and its front facing +z. The renderer gives each solid its own ink outline,
// so the hidden objects and the furniture share one colouring-book look.
import { THREE } from './gl.js';

const V3 = THREE.Vector3, M4 = THREE.Matrix4, Q = THREE.Quaternion;

export const C = {
  ink: '#26232a',
  red: '#ec5b53', orange: '#f59b3a', yellow: '#f8d34a', lime: '#a6d34f', green: '#5cbf60',
  leaf: '#62bd5f', leafD: '#3f9a4a', teal: '#3fbab0', sky: '#bfe6ff', blue: '#4f93e0',
  navy: '#3b5b9a', purple: '#9b6ad6', pink: '#f491b6', brown: '#a86b3c', tan: '#e3c08d',
  wood: '#d39a5f', woodD: '#a56d3d', woodL: '#e8c48f', grey: '#a3abb5', greyL: '#d5d9de', greyD: '#5b616b',
  dark: '#3d4148', white: '#fdfdfb', cream: '#fbf3dc', metal: '#cfd5dc', glass: '#cfeefc',
  coffee: '#6b4026', paper: '#fffef6', card: '#d9a66b', cardD: '#b98a52', mint: '#bfe8d0', peach: '#f9c9a3',
  lilac: '#cdb8ec', butter: '#fbe8a6', rose: '#f6c1c9', slate: '#7d8794',
};

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const pick = (rng, a) => a[Math.floor(rng() * a.length)];
export const rr = (rng, a, b) => a + rng() * (b - a);

export function tint(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if (amt >= 0) { r += (255 - r) * amt; g += (255 - g) * amt; b += (255 - b) * amt; } else { r *= 1 + amt; g *= 1 + amt; b *= 1 + amt; }
  return '#' + ((1 << 24) | (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b)).toString(16).slice(1);
}
const RGB = new Map();
function rgb(hex) {
  let v = RGB.get(hex);
  if (!v) { const n = parseInt(hex.slice(1), 16); v = [n >> 16, (n >> 8) & 255, n & 255]; RGB.set(hex, v); }
  return v;
}

// ---------------------------------------------------------------- unit solids
// Unit shapes keep shared vertices (an index), so the GPU transforms each corner once.
function prep(g) {
  const n = g.attributes.position.count;
  let idx = g.index ? Uint32Array.from(g.index.array) : null;
  if (!idx) { idx = new Uint32Array(n); for (let i = 0; i < n; i++) idx[i] = i; }
  return { pos: g.attributes.position.array, nor: g.attributes.normal.array, n, idx };
}
const cache = new Map();
// Shared, cached unit geometry (also used by the zoom stages for their own shapes).
export function cached(key, make) {
  let g = cache.get(key);
  if (!g) { g = prep(make()); g.key = key; cache.set(key, g); }
  return g;
}
// A cached geometry by its key, if it has been made (layouts refer to geometry by key);
// the unit solids can always be made from their key.
export function geomByKey(key) {
  const g = cache.get(key);
  if (g) return g;
  let m;
  if (key === 'box') return G.box();
  if ((m = /^cyl(\d+)$/.exec(key))) return G.cyl(+m[1]);
  if ((m = /^cone([\d.]+)_(\d+)$/.exec(key))) return G.cone(+m[1], +m[2]);
  if ((m = /^sph(\d+)_(\d+)$/.exec(key))) return G.sph(+m[1], +m[2]);
  if ((m = /^tor([\d.]+)_(\d+)_(\d+)$/.exec(key))) return G.torus(+m[1], +m[2], +m[3]);
  if ((m = /^cap([\d.]+)_(\d+)$/.exec(key))) return G.cap(+m[1], +m[2]);
  return null;
}
// Puts geometry data (from a layout file) in the cache under its key.
export function geomFromData(key, d) {
  let g = key && cache.get(key);
  if (g) return g;
  g = { pos: d.pos, nor: d.nor, n: d.pos.length / 3, idx: d.idx, key };
  if (key) cache.set(key, g);
  return g;
}
const G = {
  box: () => cached('box', () => new THREE.BoxGeometry(1, 1, 1)),
  cyl: (n) => cached('cyl' + n, () => new THREE.CylinderGeometry(1, 1, 1, n).translate(0, 0.5, 0)),
  cone: (k, n) => cached(`cone${k}_${n}`, () => new THREE.CylinderGeometry(k, 1, 1, n).translate(0, 0.5, 0)),
  sph: (w, h) => cached(`sph${w}_${h}`, () => new THREE.SphereGeometry(1, w, h)),
  torus: (k, n, m) => cached(`tor${k}_${n}_${m}`, () => new THREE.TorusGeometry(1, k, m, n)),
  // A spherical cap around +y spanning angle a: paint that lies on a ball's surface.
  cap: (a, n) => cached(`cap${a}_${n}`, () => new THREE.SphereGeometry(1, n, 3, 0, Math.PI * 2, 0, a)),
};
const qY = (a) => new Q().setFromAxisAngle(new V3(0, 1, 0), a);
// Fewer segments for small round things: nobody can tell a 1 cm bead has 8 sides, and
// the picture has a lot of them.
function segs(r, n) {
  const cap = r < 1 ? 6 : r < 2.5 ? 8 : r < 5 ? 10 : r < 10 ? 14 : r < 20 ? 18 : 24;
  return Math.min(n, cap);
}
const UPV = new V3(0, 1, 0);

// Collects the solids of one model.
export class B {
  constructor() { this.parts = []; this.stack = [new M4()]; }
  get m() { return this.stack[this.stack.length - 1]; }
  push(m) { this.stack.push(this.m.clone().multiply(m)); return this; }
  // Move / turn (around the vertical) / scale the following solids until pop().
  at(x, y, z, rotY = 0, s = 1) { return this.push(new M4().compose(new V3(x, y, z), qY(rotY), new V3(s, s, s))); }
  rot(ax, ay, az) { return this.push(new M4().makeRotationFromEuler(new THREE.Euler(ax, ay, az))); }
  pop() { this.stack.pop(); return this; }
  add(g, local, col) { this.parts.push({ g, m: this.m.clone().multiply(local), c: rgb(col), grp: this.grp, glow: this.glowOn }); return this; }
  // Parts added between glow() and glow(false) get no ink outline (tiny stars, soft clouds).
  glow(on = true) { this.glowOn = on || undefined; return this; }
  // A smooth ball with exactly w x h segments (sph() uses fewer on small balls); for a
  // ball that will be seen very big, like a planet the camera dives into.
  ball(x, y, z, r, col, w = 64, h = 40) {
    return this.add(G.sph(w, h), new M4().makeTranslation(x, y, z).scale(new V3(...(Array.isArray(r) ? r : [r, r, r]))), col);
  }
  // Parts added between inkGroup() and inkGroup(false) share one outline (no ink lines
  // between them): stripes on a candy cane, icing on a biscuit.
  inkGroup(on = true) { this.grp = on ? this.parts.length : undefined; return this; }

  box(x0, y0, z0, x1, y1, z1, col) {
    const m = new M4().makeTranslation((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
      .scale(new V3(Math.max(0.01, Math.abs(x1 - x0)), Math.max(0.01, Math.abs(y1 - y0)), Math.max(0.01, Math.abs(z1 - z0))));
    return this.add(G.box(), m, col);
  }
  // Vertical cylinder (rz for an oval one).
  cyl(x, z, y0, y1, r, col, n = 16, rz = r) {
    n = segs(Math.max(r, rz), n);
    return this.add(G.cyl(n), new M4().makeTranslation(x, y0, z).scale(new V3(r, y1 - y0, rz)), col);
  }
  // Vertical cone / frustum.
  cone(x, z, y0, y1, r0, r1, col, n = 16) {
    if (n > 5) n = segs(Math.max(r0, r1), n);
    const k = Math.round(r1 / r0 * 20) / 20;
    return this.add(G.cone(k, n), new M4().makeTranslation(x, y0, z).scale(new V3(r0, y1 - y0, r0)), col);
  }
  // Cylinder (or cone if r1 is given) between two points.
  tube(p0, p1, r, col, n = 10, r1 = r) {
    const a = new V3(...p0), d = new V3(...p1).sub(a), L = d.length();
    const q = new Q().setFromUnitVectors(UPV, d.clone().normalize());
    const g = r1 === r ? G.cyl(n) : G.cone(Math.round(r1 / r * 20) / 20, n);
    return this.add(g, new M4().compose(a, q, new V3(r, L, r)), col);
  }
  sph(x, y, z, rx, col, ry = rx, rz = rx, w = 14, h = 10) {
    const m = Math.max(rx, ry, rz);
    w = segs(m, w); h = Math.max(4, Math.min(h, Math.round(w * 0.7)));
    return this.add(G.sph(w, h), new M4().makeTranslation(x, y, z).scale(new V3(rx, ry, rz)), col);
  }
  // A patch painted on the surface of a ball centred at (x, y, z) with radius r: a cap
  // facing direction dir, spanning angle a (radians from its middle to its edge). It sits
  // a hair above the ball, so it reads as a pattern and not a lump. n = 5 makes a pentagon.
  // r may be [rx, ry, rz] for a squashed ball (dir is then the direction on the unit ball).
  patch(x, y, z, r, dir, a, col, n = 12) {
    const d = new V3(...dir).normalize(), q = new Q().setFromUnitVectors(UPV, d);
    const [kx, ky, kz] = (Array.isArray(r) ? r : [r, r, r]).map((v) => v * 1.012);
    const m = new M4().makeTranslation(x, y, z).scale(new V3(kx, ky, kz)).multiply(new M4().makeRotationFromQuaternion(q));
    return this.add(G.cap(Math.round(a * 100) / 100, n), m, col);
  }
  // Ring standing upright in the x-y plane (rotate it for other directions).
  ring(x, y, z, R, r, col, n = 18) {
    n = segs(R, n);
    const k = Math.round(r / R * 40) / 40;
    return this.add(G.torus(k, n, 6), new M4().makeTranslation(x, y, z).scale(new V3(R, R, R)), col);
  }
  // Ring lying flat.
  ringFlat(x, y, z, R, r, col, n = 18) {
    n = segs(R, n);
    const k = Math.round(r / R * 40) / 40;
    return this.add(G.torus(k, n, 6), new M4().makeTranslation(x, y, z).multiply(new M4().makeRotationX(Math.PI / 2)).scale(new V3(R, R, R)), col);
  }
  // Side profile [x, y, x, y, ...] extruded across z0..z1.
  profile(key, pts, z0, z1, col) {
    const g = cached('pr_' + key, () => new THREE.ExtrudeGeometry(shapeOf(pts), { depth: 1, bevelEnabled: false }));
    return this.add(g, new M4().makeTranslation(0, 0, z0).scale(new V3(1, 1, z1 - z0)), col);
  }
  // Rounded rod (capsule) between two points: one smooth part, no seams.
  capsule(p0, p1, r, col) {
    const a = new V3(...p0), d = new V3(...p1).sub(a), L = d.length();
    const k = Math.round(L / r * 4) / 4;
    const g = cached('cap' + k, () => new THREE.CapsuleGeometry(1, Math.max(0.001, k), 4, 10));
    const q = L > 1e-6 ? new Q().setFromUnitVectors(UPV, d.clone().normalize()) : new Q();
    return this.add(g, new M4().compose(a.addScaledVector(d, 0.5), q, new V3(r, r, r)), col);
  }
  // Part of a ring in the x-y plane (a smile, a handle, a rainbow). a = arc length in radians,
  // centred on the bottom unless rotZ says otherwise.
  arc(x, y, z, R, r, col, a = 2.2, rotZ = -Math.PI / 2 - a / 2) {
    const k = Math.round(r / R * 40) / 40, ak = Math.round(a * 20) / 20;
    const g = cached(`arc${k}_${ak}`, () => new THREE.TorusGeometry(1, k, 6, 14, ak));
    return this.add(g, new M4().makeTranslation(x, y, z).multiply(new M4().makeRotationZ(rotZ)).scale(new V3(R, R, R)), col);
  }
  // Turned shape (vase, bowl, bottle): [r, y, r, y, ...] spun round the vertical axis.
  lathe(key, pts, col, n = 18) {
    const g = cached('la_' + key + n, () => {
      const v = []; for (let i = 0; i < pts.length; i += 2) v.push(new THREE.Vector2(Math.max(0.001, pts[i]), pts[i + 1]));
      return new THREE.LatheGeometry(v, n);
    });
    return this.add(g, new M4(), col);
  }
  // Smooth bent tube through points (tails, vines, cables). Cached by key, so the same
  // key must always mean the same points.
  curve(key, pts, r, col, seg = 16) {
    const g = cached('cv_' + key, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p))), seg, r, 8, false));
    return this.add(g, new M4(), col);
  }
  // Flat shape [x, y, ...] in the x-y plane, given in unit size, scaled to sx, sy and
  // extruded from z0 to z1 (for pictures, stars, hearts).
  shape(key, pts, x, y, sx, sy, z0, z1, col) {
    const g = cached('sh_' + key, () => new THREE.ExtrudeGeometry(shapeOf(pts), { depth: 1, bevelEnabled: false }));
    return this.add(g, new M4().makeTranslation(x, y, z0).scale(new V3(sx, sy, Math.max(0.01, z1 - z0))), col);
  }
  // Footprint outline [x, z, x, z, ...] extruded up from y0 to y1.
  slab(key, pts, y0, y1, col) {
    const g = cached('sl_' + key, () => {
      const p = []; for (let i = 0; i < pts.length; i += 2) p.push(pts[i], -pts[i + 1]);
      return new THREE.ExtrudeGeometry(shapeOf(p), { depth: 1, bevelEnabled: false, curveSegments: 16 }).rotateX(-Math.PI / 2);
    });
    return this.add(g, new M4().makeTranslation(0, y0, 0).scale(new V3(1, y1 - y0, 1)), col);
  }
}
function shapeOf(pts) {
  const s = new THREE.Shape();
  s.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) s.lineTo(pts[i], pts[i + 1]);
  s.closePath();
  return s;
}

// Bounding box [x0, y0, z0, x1, y1, z1] of the parts from index i0 on, in model space.
export function partsBox(parts, i0 = 0) {
  const v = new V3(), r = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (let i = i0; i < parts.length; i++) {
    const { g, m } = parts[i];
    for (let k = 0; k < g.n; k++) {
      v.set(g.pos[k * 3], g.pos[k * 3 + 1], g.pos[k * 3 + 2]).applyMatrix4(m);
      if (v.x < r[0]) r[0] = v.x; if (v.y < r[1]) r[1] = v.y; if (v.z < r[2]) r[2] = v.z;
      if (v.x > r[3]) r[3] = v.x; if (v.y > r[4]) r[4] = v.y; if (v.z > r[5]) r[5] = v.z;
    }
  }
  return r;
}

// A model function builds into b and may return:
//   tops:   [[x0, x1, z0, z1, y, weight?]] flat areas where small things can be put down
//   solids: [[x0, y0, z0, x1, y1, z1]] blocking volumes (default: the whole bounding box)
//   slots:  {name: [[x, y, z, rotY]]} special spots (e.g. where a keyboard belongs)
export const MODELS = {};
export const def = (name, fn) => { if (MODELS[name]) console.warn('model defined twice: ' + name); MODELS[name] = fn; };

// ================================================================= hidden objects
export const TARGET_INFO = {
  stapler: { label: 'Staplers', icon: { rot: -0.5 } },
  pen: { label: 'Pens', icon: { rot: -0.55 } },
  keyboard: { label: 'Keyboards', icon: { rot: -0.25 } },
  scissors: { label: 'Scissors', icon: { rot: -0.6 } },
  mug: { label: 'Mugs', icon: { rot: 0.2 } },
};

def('stapler', (b, rng) => {
  const col = pick(rng, [C.red, C.blue, C.dark, C.green, C.purple, C.orange, C.teal]);
  b.box(-7.6, 0, -2, 7.6, 0.9, 2, C.greyD);
  b.profile('stapler', [-7.3, 0.9, 7.0, 0.9, 7.6, 1.5, 7.5, 2.7, 6.7, 3.2, -6.2, 4.9, -7.3, 4.5], -1.7, 1.7, col);
  b.tube([-6.9, 2.5, -1.9], [-6.9, 2.5, 1.9], 1.25, C.greyD, 12);
  b.push(new M4().makeTranslation(0.2, 4.05, 0).multiply(new M4().makeRotationZ(-0.132)));
  b.box(-4.8, -0.05, -1.05, 5.2, 0.3, 1.05, C.metal);
  b.pop();
  return { tops: [] };
});

def('pen', (b, rng) => {
  const body = pick(rng, [C.blue, C.red, C.dark, C.green, C.purple, C.orange]);
  const cap = body === C.white ? pick(rng, [C.blue, C.red, C.dark]) : tint(body, -0.25);
  const r = 0.75, y = r;
  b.tube([-6, y, 0], [5, y, 0], r, body, 10);
  b.tube([5, y, 0], [7.4, y, 0], r, C.metal, 10, 0.15);
  b.tube([-8, y, 0], [-4.2, y, 0], r * 1.12, cap, 10);
  b.box(-7.6, y + r * 0.7, -0.3, -4.6, y + r * 1.35, 0.3, cap);
  b.box(-8.3, y - 0.3, -0.25, -7.6, y + 1.3, 0.25, cap);
  return {};
});

def('keyboard', (b, rng) => {
  const [base, key] = pick(rng, [[C.greyD, C.greyL], [C.dark, C.slate], [C.navy, C.greyL], [C.dark, C.white]]);
  b.box(-22.5, 0, -7.6, 22.5, 2.1, 7.6, base);
  const kw = 2.55, gap = 0.45, x0 = -21.1;
  for (let row = 0; row < 4; row++) {
    const z = -6.2 + row * 3.05;
    const n = row === 0 ? 14 : 13 - (row === 3 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const x = x0 + i * (kw + gap) + (row === 2 ? 0.8 : row === 3 ? 1.6 : 0);
      b.box(x, 2.1, z, x + kw, 3.0, z + 2.5, key);
    }
  }
  b.box(-11, 2.1, 6.0 - 0.3 - 2.3 + 2.3, 9, 3.0, 6.0 + 0.8, key);
  return {};
});

def('scissors', (b, rng) => {
  const col = pick(rng, [C.red, C.blue, C.orange, C.green, C.purple, C.pink, C.dark, C.yellow]);
  const open = rr(rng, 0.08, 0.2);
  const blade = [-1.6, -0.7, 1, -0.85, 9.6, 0.05, 1, 0.65, -1.6, 0.55];
  b.at(0, 0, 0, open); b.slab('blade', blade, 0.2, 0.55, C.metal); b.pop();
  b.at(0, 0, 0, -open); b.slab('blade', blade, 0.55, 0.9, C.metal); b.pop();
  b.cyl(0, 0, 0.9, 1.25, 0.6, C.greyD, 10);
  b.ringFlat(-5.2, 0.6, 2.2, 1.9, 0.6, col);
  b.ringFlat(-5.2, 0.6, -2.2, 1.9, 0.6, col);
  b.tube([-1.2, 0.6, 0.3], [-3.6, 0.6, 1.6], 0.6, col, 8);
  b.tube([-1.2, 0.6, -0.3], [-3.6, 0.6, -1.6], 0.6, col, 8);
  return {};
});

def('mug', (b, rng) => {
  const col = pick(rng, [C.red, C.blue, C.yellow, C.green, C.pink, C.orange, C.teal, C.purple]);
  b.cyl(0, 0, 0, 9.6, 4.3, col, 20);
  b.cyl(0, 0, 9.6, 9.65, 3.6, rng() < 0.75 ? C.coffee : C.cream, 20);
  const style = rng();
  if (style < 0.35) b.cyl(0, 0, 3.2, 5.0, 4.36, col === C.white ? C.red : C.white, 20);
  else if (style < 0.55) for (let i = 0; i < 5; i++) { const a = 0.3 + i * 0.9; b.sph(Math.sin(a) * 4.2, 3 + (i % 2) * 3.5, Math.cos(a) * 4.2, 0.9, C.white, 0.9, 0.9, 8, 6); }
  b.ring(4.7, 5.2, 0, 2.6, 0.8, col);
  return {};
});

// ================================================================= look-alike clutter (decoys)
def('phone', (b, rng) => {
  const col = pick(rng, [C.red, C.pink, C.blue, C.teal, C.purple]);
  b.box(-3.6, 0, -7.4, 3.6, 0.8, 7.4, col);
  b.box(-3.1, 0.8, -6.6, 3.1, 0.85, 6.4, pick(rng, [C.sky, C.mint, C.lilac, C.butter]));
  return {};
});
def('notepad', (b, rng) => {
  const col = pick(rng, [C.butter, C.paper, C.mint, C.rose]);
  b.box(-7, 0, -10, 7, 1.4, 10, col);
  for (let i = 0; i < 6; i++) b.box(-6, 1.4, -6 + i * 2.6, 6, 1.45, -5.6 + i * 2.6, C.sky);
  b.box(-7, 1.4, -10, 7, 1.9, -8.6, pick(rng, [C.red, C.blue, C.dark]));
  return {};
});
def('stickies', (b, rng) => {
  const col = pick(rng, [C.yellow, C.pink, C.lime, C.orange, C.sky]);
  b.box(-3.8, 0, -3.8, 3.8, 3, 3.8, col);
  b.box(-3.8, 3, -3.8, 3.8, 3.15, 3.8, tint(col, 0.35));
  return {};
});
def('envelope', (b, rng) => {
  const col = pick(rng, [C.paper, C.card, C.sky]);
  b.box(-11, 0, -5.5, 11, 0.5, 5.5, col);
  b.slab('flap', [-11, -5.5, 11, -5.5, 0, 1.5], 0.5, 0.6, tint(col, -0.1));
  return {};
});
def('book', (b, rng) => {
  const col = pick(rng, [C.red, C.blue, C.green, C.purple, C.orange, C.teal, C.navy]);
  b.box(-10.5, 0, -7.5, 10.5, 3.5, 7.5, col);
  b.box(-10, 0.4, -7.6, 10, 3.1, 7.2, C.paper);
  b.box(-10.5, 0, 7.2, 10.5, 3.5, 7.8, tint(col, -0.2));
  return {};
});
def('folder', (b, rng) => {
  const col = pick(rng, [C.yellow, C.blue, C.red, C.green, C.orange, C.purple]);
  b.box(-11.5, 0, -15.5, 11.5, 1.2, 15.5, col);
  b.box(-11, 1.2, -15, 10.5, 1.3, 14.5, C.paper);
  b.box(-11.5, 1.3, -15.5, 11.5, 1.6, 15.5, col);
  b.box(-5, 1.2, -16.8, 5, 1.6, -15.5, col);
  return {};
});
def('eraser', (b, rng) => {
  b.box(-2.5, 0, -1.5, 2.5, 1.2, 1.5, pick(rng, [C.pink, C.white, C.sky]));
  b.box(-2.5, 0, -1.6, 0.2, 1.3, 1.6, C.blue);
  return {};
});
def('paperBall', (b, rng) => {
  b.sph(0, 3.2, 0, 3.4, C.paper, 3.1, 3.4, 9, 7);
  b.sph(1.5, 4.6, 1.2, 1.6, C.paper, 1.4, 1.6, 7, 5);
  b.sph(-1.6, 2.8, -1.4, 1.8, C.paper, 1.6, 1.8, 7, 5);
  void rng;
  return {};
});
def('banana', (b) => {
  const pts = [[-7, 3, 0], [-3.5, 1.6, 0.6], [0, 1.2, 1], [3.5, 1.6, 0.6], [7, 3, 0]];
  for (let i = 0; i < 4; i++) b.tube(pts[i], pts[i + 1], 1.5, C.yellow, 8);
  for (let i = 1; i < 4; i++) b.sph(...pts[i], 1.5, C.yellow, 1.5, 1.5, 8, 6);
  b.sph(-7, 3, 0, 0.9, C.brown, 0.9, 0.9, 6, 4);
  b.sph(7, 3, 0, 0.9, C.brown, 0.9, 0.9, 6, 4);
  return {};
});
const LEAF = (() => { const p = []; for (let i = 0; i <= 8; i++) { const t = i / 8; p.push(t, Math.sin(t * Math.PI) * 0.42); } for (let i = 7; i > 0; i--) { const t = i / 8; p.push(t, -Math.sin(t * Math.PI) * 0.42); } return p; })();
def('apple', (b, rng) => {
  const col = pick(rng, [C.red, C.red, C.green, C.lime]), R = [4.2, 3.9, 4.2];
  b.inkGroup(); // the hollow and the shine are paint on the skin: no ink line round them
  b.sph(0, 3.9, 0, R[0], col, R[1], R[2], 18, 12);
  b.patch(0, 3.9, 0, R, [0, 1, 0], 0.4, tint(col, -0.22)); // the hollow round the stalk
  b.patch(0, 3.9, 0, R, [-0.6, 0.55, 0.6], 0.17, tint(col, 0.55)); // shine
  b.inkGroup(false);
  b.curve('appleStalk', [[0, 7.3, 0], [0.2, 8.4, 0], [0.8, 9.4, 0]], 0.38, C.brown, 6);
  b.push(new M4().makeTranslation(0.4, 8.6, 0).multiply(new M4().makeRotationFromEuler(new THREE.Euler(-1.1, rng() * Math.PI * 2, 0.35, 'YXZ'))));
  b.shape('appleLeaf', LEAF, 0, 0, 3.6, 3.6, -0.15, 0.15, C.leaf);
  b.pop();
  return {};
});
def('donut', (b, rng) => {
  b.ringFlat(0, 1.6, 0, 3.6, 1.7, C.tan);
  b.ringFlat(0, 2.2, 0, 3.6, 1.45, pick(rng, [C.pink, C.coffee, C.white]));
  return {};
});
def('bottle', (b, rng) => {
  b.cyl(0, 0, 0, 16, 3.2, pick(rng, [C.glass, C.sky, C.mint]), 14);
  b.cone(0, 0, 16, 19, 3.2, 1.4, C.glass, 14);
  b.cyl(0, 0, 19, 21, 1.5, pick(rng, [C.blue, C.white, C.red]), 12);
  b.cyl(0, 0, 6, 11, 3.25, pick(rng, [C.blue, C.green, C.orange]), 14);
  return {};
});
def('clipBox', (b, rng) => {
  b.box(-4.5, 0, -3, 4.5, 2.2, 3, pick(rng, [C.red, C.blue, C.yellow]));
  b.box(-3.6, 2.2, -2.2, 3.6, 2.3, 2.2, C.glass);
  return {};
});
def('smallPlant', (b, rng) => {
  b.cone(0, 0, 0, 8, 4, 5, pick(rng, [C.orange, C.white, C.pink, C.blue]), 14);
  b.cyl(0, 0, 8, 8.2, 4.6, C.brown, 14);
  for (let i = 0; i < 5; i++) { const a = i * 1.26; b.sph(Math.sin(a) * 2.5, 11 + (i % 2) * 2, Math.cos(a) * 2.5, 2.8, i % 2 ? C.leaf : C.leafD, 3.4, 2.8, 8, 6); }
  return {};
});
def('usb', (b, rng) => {
  b.box(-2.8, 0, -1, 2.8, 0.8, 1, pick(rng, [C.red, C.blue, C.green, C.dark]));
  b.box(2.8, 0.1, -0.7, 4.4, 0.6, 0.7, C.metal);
  return {};
});
def('tissueBox', (b, rng) => {
  b.box(-11, 0, -6, 11, 9, 6, pick(rng, [C.sky, C.pink, C.mint, C.butter]));
  b.sph(0, 9.5, 0, 4, C.white, 2.5, 2.5, 8, 6);
  return {};
});
def('cookieJar', (b) => {
  b.cyl(0, 0, 0, 13, 6, C.glass, 16);
  b.cyl(0, 0, 13, 15, 6.4, C.red, 16);
  for (let i = 0; i < 3; i++) b.cyl(0, 0, 1 + i * 3.5, 4 + i * 3.5, 5.6, C.tan, 16);
  return {};
});

// Small things that share desks and shelves with the hidden objects. Nothing here may look
// like one of the objects to find (no pencils or markers, no cups or pots on a desk).
export const DECOYS = ['ruler', 'phone', 'notepad', 'stickies', 'envelope', 'book', 'folder', 'eraser',
  'banana', 'apple', 'donut', 'bottle', 'clipBox', 'smallPlant', 'photoFrame', 'tissueBox'];

// ================================================================= desk things
def('monitor', (b, rng) => {
  const scr = pick(rng, [C.sky, C.mint, C.lilac, C.butter, C.rose]);
  b.box(-10, 0, -9, 10, 1.2, 6, C.greyD);
  b.box(-2.5, 1.2, -5, 2.5, 24, -2, C.greyD);
  b.box(-27, 14, -3.2, 27, 46, 0, C.dark);
  b.box(-25.5, 15.5, 0, 25.5, 44.5, 0.3, scr);
  // something on the screen
  const kind = Math.floor(rng() * 3);
  b.box(-25.5, 41.5, 0.3, 25.5, 44.5, 0.45, tint(scr, -0.25));
  if (kind === 0) for (let i = 0; i < 5; i++) b.box(-22, 36 - i * 4, 0.3, -22 + rr(rng, 20, 40), 37.6 - i * 4, 0.45, C.white);
  else if (kind === 1) for (let i = 0; i < 5; i++) { const h = rr(rng, 5, 20); b.box(-18 + i * 8, 18, 0.3, -13 + i * 8, 18 + h, 0.45, pick(rng, [C.red, C.blue, C.green, C.orange])); }
  else { b.box(-22, 18, 0.3, -2, 38, 0.45, C.white); b.box(2, 26, 0.3, 22, 38, 0.45, C.white); b.box(2, 18, 0.3, 22, 23, 0.45, pick(rng, [C.orange, C.pink])); }
  // sticky notes on the frame, sometimes a webcam
  const notes = Math.floor(rng() * 4);
  for (let i = 0; i < notes; i++) {
    const right = i % 2 === 0, x = right ? rr(rng, 18, 22) : rr(rng, -25, -20), y = rr(rng, 30, 40);
    b.at(x, y, 0.3, 0).rot(0, 0, rr(rng, -0.25, 0.25)).box(-3.2, -3.2, 0, 3.2, 3.2, 0.25, pick(rng, [C.yellow, C.pink, C.lime, C.orange, C.sky])).pop().pop();
  }
  if (rng() < 0.3) { b.sph(0, 47.4, -1.6, 2.2, C.dark, 1.6, 1.6, 10, 6); b.sph(0, 47.4, 0, 0.8, C.sky, 0.8, 0.3, 6, 4); }
  return { solids: [[-27, 0, -9, 27, 48, 6]] };
});
def('laptop', (b, rng) => {
  const col = pick(rng, [C.greyL, C.dark, C.metal, C.pink]);
  b.box(-16, 0, -11, 16, 1.4, 11, col);
  b.box(-14, 1.4, -9, 14, 1.6, 2, C.greyD);
  b.box(-6, 1.4, 4, 6, 1.6, 9, tint(col, -0.1));
  b.push(new M4().makeTranslation(0, 1.2, -11).multiply(new M4().makeRotationX(-0.28)));
  b.box(-16, 0, -1.2, 16, 22, 0, col);
  b.box(-14.5, 1.5, 0, 14.5, 20.5, 0.2, pick(rng, [C.sky, C.mint, C.lilac]));
  b.pop();
  return { solids: [[-16, 0, -18, 16, 23, 11]] };
});
def('deskLamp', (b, rng) => {
  const col = pick(rng, [C.red, C.yellow, C.teal, C.dark, C.white]);
  b.cyl(0, 0, 0, 2, 7, col, 18);
  b.tube([0, 2, 0], [-4, 30, 0], 1.2, C.greyD, 8);
  b.tube([-4, 30, 0], [10, 38, 0], 1.2, C.greyD, 8);
  b.push(new M4().makeTranslation(10, 38, 0).multiply(new M4().makeRotationZ(-0.45)));
  b.cone(0, 0, -11, 0, 8, 2.5, col, 16);
  b.pop();
  return { solids: [[-7, 0, -8, 20, 40, 8]] };
});
def('deskPhone', (b, rng) => {
  const col = pick(rng, [C.dark, C.greyL, C.white]);
  b.profile('dphone', [-9, 0, 9, 0, 9, 3, -9, 6], -10, 10, col);
  b.box(-8, 6, -9, -3, 9, 9, tint(col, -0.15));
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) b.box(-1 + j * 3, 3.2 + i * 0.0, -6 + i * 3.5, 1 + j * 3, 4.4 - i * 0.9, -4 + i * 3.5, C.greyL);
  return {};
});
def('paperStack', (b, rng) => {
  const n = 2 + Math.floor(rng() * 4);
  for (let i = 0; i < n; i++) b.at(rr(rng, -1, 1), i * 1.2, rr(rng, -1, 1), rr(rng, -0.15, 0.15)).box(-10.5, 0, -14.8, 10.5, 1.2, 14.8, i % 3 === 2 ? C.butter : C.paper).pop();
  return { tops: [] };
});
def('inTray', (b, rng) => {
  const col = pick(rng, [C.dark, C.blue, C.greyL]);
  for (let k = 0; k < 2; k++) {
    const y = k * 8;
    b.box(-13, y, -17, 13, y + 1, 17, col);
    b.box(-13, y, -17, -12, y + 5, 17, col); b.box(12, y, -17, 13, y + 5, 17, col); b.box(-13, y, -17, 13, y + 5, -16, col);
    b.box(-11, y + 1, -15, 11, y + 2 + rng() * 2, 15, C.paper);
  }
  return {};
});
def('plantPot', (b, rng) => {
  b.cone(0, 0, 0, 14, 7, 9, pick(rng, [C.orange, C.white, C.teal, C.pink, C.yellow]), 16);
  b.cyl(0, 0, 14, 14.3, 8.5, C.brown, 16);
  const tall = rng() < 0.5;
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9, r = i ? 5 : 0;
    b.sph(Math.sin(a) * r, 19 + (tall ? i * 1.8 : (i % 2) * 3), Math.cos(a) * r, tall ? 4 : 5.5, i % 2 ? C.leaf : C.leafD, tall ? 7 : 5, tall ? 4 : 5.5, 10, 7);
  }
  return { solids: [[-9, 0, -9, 9, tall ? 38 : 28, 9]] };
});

// ================================================================= furniture
def('desk', (b, rng, o = {}) => {
  const w = o.w || 150, d = o.d || 76, top = o.top || pick(rng, [C.woodL, C.white, C.wood]);
  const frame = o.frame || pick(rng, [C.greyL, C.white, C.greyD]);
  b.box(-w / 2, 71, -d / 2, w / 2, 75, d / 2, top);
  b.box(-w / 2 + 2, 0, -d / 2 + 3, -w / 2 + 5, 71, d / 2 - 3, frame);
  b.box(w / 2 - 5, 0, -d / 2 + 3, w / 2 - 2, 71, d / 2 - 3, frame);
  b.box(-w / 2 + 5, 30, -d / 2 + 3, w / 2 - 5, 68, -d / 2 + 5, frame);
  // drawer pedestal
  const px = o.flipPed ? -w / 2 + 6 : w / 2 - 48;
  b.box(px, 2, -d / 2 + 8, px + 42, 62, d / 2 - 6, frame);
  for (let i = 0; i < 3; i++) {
    b.box(px + 2, 5 + i * 19, d / 2 - 6, px + 40, 21 + i * 19, d / 2 - 5, tint(frame, -0.06));
    b.box(px + 15, 17 + i * 19, d / 2 - 5, px + 27, 18.5 + i * 19, d / 2 - 4, C.greyD);
  }
  return {
    tops: [[-w / 2 + 3, w / 2 - 3, -d / 2 + 3, d / 2 - 3, 75, 1]],
    solids: [[-w / 2, 71, -d / 2, w / 2, 75, d / 2], [-w / 2, 0, -d / 2, -w / 2 + 6, 71, d / 2], [w / 2 - 6, 0, -d / 2, w / 2, 71, d / 2], [px, 0, -d / 2, px + 42, 63, d / 2]],
  };
});

def('officeChair', (b, rng, o = {}) => {
  const col = o.col || pick(rng, [C.blue, C.red, C.dark, C.green, C.purple, C.teal, C.orange]);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5 + 0.3;
    b.tube([0, 5, 0], [Math.sin(a) * 26, 4, Math.cos(a) * 26], 1.8, C.greyD, 6);
    b.sph(Math.sin(a) * 26, 2.5, Math.cos(a) * 26, 2.6, C.dark, 2.6, 2.6, 8, 6);
  }
  b.cyl(0, 0, 4, 40, 2.6, C.metal, 10);
  b.box(-24, 40, -22, 24, 48, 24, col);
  b.box(-22, 54, -27, 22, 104, -20, col);
  b.box(-3, 40, -26, 3, 60, -21, C.greyD);
  if (rng() < 0.6) for (const s of [-1, 1]) {
    b.box(s * 24 - 2, 48, -8, s * 24 + 2, 62, -4, C.greyD);
    b.box(s * 24 - 3, 62, -12, s * 24 + 3, 65, 12, C.dark);
  }
  if (rng() < 0.22) { // a jacket over the back
    const jc = pick(rng, [C.navy, C.tan, C.red, C.green, C.dark, C.purple]);
    b.box(-23, 66, -29, 23, 106, -18.5, jc);
    b.box(-6, 92, -18.5, 6, 106, -17.8, tint(jc, -0.25));
    for (const s of [-1, 1]) b.capsule([s * 22, 100, -24], [s * 25, 58, -24], 4, jc);
  }
  return { tops: [[-20, 20, -18, 20, 48, 0.4]], solids: [[-27, 0, -29, 27, 106, 27]] };
});

def('chair', (b, rng, o = {}) => {
  const col = o.col || pick(rng, [C.red, C.teal, C.yellow, C.blue, C.orange, C.wood]);
  const leg = o.leg || C.greyD;
  for (const [x, z] of [[-18, -18], [18, -18], [-18, 18], [18, 18]]) b.box(x - 1.5, 0, z - 1.5, x + 1.5, 44, z + 1.5, leg);
  b.box(-21, 44, -21, 21, 48, 21, col);
  b.box(-20, 48, -22, 20, 88, -18, col);
  return { tops: [[-18, 18, -16, 19, 48, 0.4]], solids: [[-22, 0, -22, 22, 90, 22]] };
});

def('stool', (b, rng) => {
  const col = pick(rng, [C.red, C.teal, C.yellow, C.dark]);
  b.cyl(0, 0, 0, 2, 18, C.greyD, 16);
  b.cyl(0, 0, 2, 70, 2.5, C.metal, 10);
  b.ringFlat(0, 30, 0, 13, 1.2, C.metal);
  b.cyl(0, 0, 70, 76, 19, col, 18);
  return { tops: [[-12, 12, -12, 12, 76, 0.3]], solids: [[-19, 0, -19, 19, 76, 19]] };
});

def('panel', (b, rng, o = {}) => {
  const w = o.w || 150, h = o.h || 118, col = o.col || pick(rng, [C.teal, C.lilac, C.sky, C.mint, C.peach, C.butter]);
  b.box(-w / 2, 0, -2.5, w / 2, h, 2.5, col);
  b.box(-w / 2 - 1, h, -3, w / 2 + 1, h + 3, 3, C.greyL);
  b.box(-w / 2 - 1, 0, -3, -w / 2 + 2, h, 3, C.greyL);
  b.box(w / 2 - 2, 0, -3, w / 2 + 1, h, 3, C.greyL);
  // notes and pictures pinned on both sides
  for (const s of [-1, 1]) {
    const n = Math.floor(rng() * 5);
    for (let i = 0; i < n; i++) {
      const x = rr(rng, -w / 2 + 12, w / 2 - 12), y = rr(rng, 70, h - 14), sz = rr(rng, 5, 9);
      const z = s * 2.5;
      b.box(x - sz, y - sz * 1.1, z, x + sz, y + sz * 1.1, z + s * 0.4, pick(rng, [C.butter, C.paper, C.pink, C.sky, C.lime, C.orange]));
      b.sph(x, y + sz * 0.8, z + s * 0.4, 0.9, pick(rng, [C.red, C.blue, C.green]), 0.9, 0.9, 6, 4);
    }
  }
  return { tops: [], solids: [[-w / 2 - 1, 0, -3, w / 2 + 1, h + 3, 3]] };
});

def('filing', (b, rng, o = {}) => {
  const col = o.col || pick(rng, [C.greyL, C.slate, C.blue, C.white]);
  const n = o.n || 3, h = n * 34 + 4;
  b.box(-23, 0, -30, 23, h, 30, col);
  for (let i = 0; i < n; i++) {
    b.box(-21, 3 + i * 34, 30, 21, 34 + i * 34, 31, tint(col, -0.07));
    b.box(-7, 26 + i * 34, 31, 7, 28 + i * 34, 33, C.greyD);
    b.box(-5, 30 + i * 34, 31, 5, 33 + i * 34, 31.4, C.paper);
  }
  return { tops: [[-21, 21, -28, 28, h, 1.2]] };
});

def('bookshelf', (b, rng, o = {}) => {
  const w = o.w || 90, h = o.h || 180, d = 32, col = o.col || pick(rng, [C.wood, C.white, C.woodL]);
  b.box(-w / 2, 0, -d / 2, -w / 2 + 3, h, d / 2, col);
  b.box(w / 2 - 3, 0, -d / 2, w / 2, h, d / 2, col);
  b.box(-w / 2, 0, -d / 2, w / 2, h, -d / 2 + 2, tint(col, -0.12));
  const levels = o.levels || 4, step = (h - 6) / levels;
  const tops = [];
  for (let i = 0; i <= levels; i++) {
    const y = 2 + i * step;
    b.box(-w / 2 + 3, y - 2.5, -d / 2 + 2, w / 2 - 3, y, d / 2, col);
    if (i === levels) { tops.push([-w / 2 + 2, w / 2 - 2, -d / 2 + 2, d / 2 - 2, y, 1]); break; }
    // books
    let x = -w / 2 + 4;
    const free = rr(rng, 0.25, 0.6) * (w - 8);
    const gapAt = rng() < 0.5 ? 'left' : 'right';
    let x0 = x, x1 = w / 2 - 4;
    if (gapAt === 'left') { x += free; x0 = -w / 2 + 4; x1 = x; }
    const limit = gapAt === 'left' ? w / 2 - 4 : w / 2 - 4 - free;
    while (x < limit - 3) {
      const bw = Math.min(rr(rng, 3, 6), limit - x), bh = rr(rng, step * 0.55, step * 0.85);
      b.box(x, y, -d / 2 + 4, x + bw, y + bh, d / 2 - 4, pick(rng, [C.red, C.blue, C.green, C.yellow, C.purple, C.orange, C.teal, C.navy, C.pink]));
      x += bw + 0.3;
    }
    if (gapAt === 'right') { x0 = limit; x1 = w / 2 - 4; }
    if (x1 - x0 > 8) tops.push([x0, x1, -d / 2 + 4, d / 2 - 1, y, 0.8]);
  }
  // solids: the base and the frame only, so the shelves can hold things
  return { tops, solids: [[-w / 2, 0, -d / 2, w / 2, 2, d / 2], [-w / 2, 0, -d / 2, -w / 2 + 3, h, d / 2], [w / 2 - 3, 0, -d / 2, w / 2, h, d / 2], [-w / 2, 0, -d / 2, w / 2, h, -d / 2 + 2]] };
});

def('metalShelf', (b, rng, o = {}) => {
  const w = o.w || 100, h = o.h || 170, d = 45;
  for (const x of [-w / 2 + 1.5, w / 2 - 1.5]) for (const z of [-d / 2 + 1.5, d / 2 - 1.5]) b.box(x - 1.5, 0, z - 1.5, x + 1.5, h, z + 1.5, C.greyD);
  const tops = [];
  for (let i = 0; i < 4; i++) {
    const y = 10 + i * (h - 12) / 3;
    b.box(-w / 2, y - 2, -d / 2, w / 2, y, d / 2, C.metal);
    let x = -w / 2 + 3;
    const fill = rng();
    if (i < 3 && fill < 0.75) {
      const bw = rr(rng, 30, 55), bh = rr(rng, 20, Math.min(40, (h - 12) / 3 - 8));
      b.at(x + bw / 2, y, 0).box(-bw / 2, 0, -d / 2 + 4, bw / 2, bh, d / 2 - 4, C.card).box(-bw / 2, bh - 0.1, -2, bw / 2, bh + 0.1, 2, C.cardD).pop();
      x += bw + 3;
    }
    if (w / 2 - 3 - x > 10) tops.push([x, w / 2 - 3, -d / 2 + 3, d / 2 - 3, y, 1]);
  }
  return { tops, solids: [[-w / 2, 0, -d / 2, w / 2, h, d / 2]] };
});

def('printer', (b, rng) => {
  const col = pick(rng, [C.greyL, C.white, C.dark]);
  b.box(-24, 0, -20, 24, 22, 20, col);
  b.box(-20, 22, -18, 20, 26, 10, tint(col, -0.12));
  b.box(-15, 8, 20, 15, 10, 30, tint(col, -0.1));
  b.box(-13, 10, 20, 13, 10.6, 28, C.paper);
  b.box(14, 22, 12, 22, 23, 18, C.dark);
  b.cyl(18, 15, 23, 23.6, 1, C.green, 8);
  return { tops: [[-20, 20, -18, 10, 26, 0.5]], solids: [[-24, 0, -20, 24, 26, 30]] };
});

def('copier', (b, rng) => {
  b.box(-45, 0, -32, 45, 80, 32, C.greyL);
  for (let i = 0; i < 2; i++) b.box(-40, 6 + i * 24, 32, 40, 26 + i * 24, 33, C.white), b.box(-12, 22 + i * 24, 33, 12, 24 + i * 24, 35, C.greyD);
  b.box(-45, 80, -32, 45, 96, 30, C.white);
  b.box(-42, 96, -30, 42, 100, 26, C.greyD);
  b.box(28, 96, 18, 44, 99, 30, C.dark);
  b.box(30, 99, 20, 42, 99.4, 27, C.mint);
  b.box(45, 60, -22, 62, 64, 22, C.greyL);
  b.box(47, 64, -20, 60, 65, 20, C.paper);
  void rng;
  return { tops: [[-42, 26, -30, 26, 100, 0.6]], solids: [[-45, 0, -32, 62, 100, 32]] };
});

def('shredder', (b) => {
  b.box(-20, 0, -14, 20, 55, 14, C.dark);
  b.box(-21, 55, -15, 21, 64, 15, C.greyD);
  b.box(-14, 64, -2, 14, 64.4, 2, C.ink);
  b.box(-16, 10, 14, 16, 45, 14.5, C.glass);
  for (let i = 0; i < 5; i++) b.box(-14 + i * 6, 11, 14.5, -11 + i * 6, 24 + (i % 3) * 5, 14.8, C.paper);
  return { tops: [[-18, 18, -12, 12, 64, 0.4]] };
});

def('waterCooler', (b) => {
  b.box(-17, 0, -17, 17, 95, 17, C.white);
  b.box(-12, 50, 17, 12, 70, 18, C.greyL);
  b.cyl(-5, 19, 60, 64, 1.5, C.blue, 8); b.cyl(5, 19, 60, 64, 1.5, C.red, 8);
  b.box(-10, 45, 17, 10, 47, 24, C.greyD);
  b.cyl(0, 0, 95, 140, 15, C.sky, 18);
  b.cyl(0, 0, 140, 143, 6, C.blue, 12);
  b.ringFlat(0, 110, 0, 15.2, 0.8, C.blue);
  return { tops: [], solids: [[-17, 0, -17, 17, 143, 24]] };
});

def('fridge', (b, rng) => {
  const col = pick(rng, [C.white, C.metal, C.sky]);
  b.box(-35, 0, -33, 35, 185, 33, col);
  b.box(-34, 4, 33, 34, 120, 34, tint(col, -0.04));
  b.box(-34, 124, 33, 34, 182, 34, tint(col, -0.04));
  b.box(24, 70, 34, 28, 112, 38, C.greyD);
  b.box(24, 130, 34, 28, 165, 38, C.greyD);
  for (let i = 0; i < 6; i++) b.box(-28 + i * 8, 140 + (i % 3) * 9, 34, -22 + i * 8, 147 + (i % 3) * 9, 34.6, pick(rng, [C.red, C.yellow, C.green, C.blue, C.pink]));
  b.box(-20, 80, 34, -5, 100, 34.5, C.paper);
  return { tops: [[-33, 33, -31, 31, 185, 0.8]] };
});

// Kitchen counter run: base cupboards with a worktop; sinkAt = x of the sink (or null).
def('counter', (b, rng, o = {}) => {
  const w = o.w || 240, d = 64, top = o.top || C.greyL, cab = o.cab || pick(rng, [C.teal, C.white, C.sky, C.mint]);
  b.box(-w / 2, 0, -d / 2, w / 2, 8, d / 2 - 6, C.greyD);
  b.box(-w / 2, 8, -d / 2, w / 2, 88, d / 2 - 2, cab);
  const n = Math.max(1, Math.round(w / 60));
  for (let i = 0; i < n; i++) {
    const x0 = -w / 2 + i * w / n;
    b.box(x0 + 2, 12, d / 2 - 2, x0 + w / n - 2, 84, d / 2 - 1, tint(cab, -0.06));
    b.box(x0 + w / n / 2 - 6, 74, d / 2 - 1, x0 + w / n / 2 + 6, 76, d / 2 + 1.5, C.greyD);
  }
  b.box(-w / 2 - 1, 88, -d / 2, w / 2 + 1, 92, d / 2 + 1, top);
  const tops = [];
  const sx = o.sinkAt;
  if (sx != null) {
    b.box(sx - 28, 92, -22, sx + 28, 92.3, 20, C.metal);
    b.box(sx - 24, 91.9, -18, sx + 24, 92.4, 16, C.slate);
    b.tube([sx, 92, -26], [sx, 120, -26], 1.6, C.metal, 8);
    b.tube([sx, 120, -26], [sx, 120, -10], 1.6, C.metal, 8);
    b.tube([sx, 120, -10], [sx, 114, -10], 1.6, C.metal, 8);
    tops.push([-w / 2 + 3, sx - 32, -d / 2 + 3, d / 2 - 3, 92, 1]);
    tops.push([sx + 32, w / 2 - 3, -d / 2 + 3, d / 2 - 3, 92, 1]);
  } else tops.push([-w / 2 + 3, w / 2 - 3, -d / 2 + 3, d / 2 - 3, 92, 1]);
  return { tops, solids: [[-w / 2 - 1, 0, -d / 2, w / 2 + 1, 92, d / 2 + 1]] };
});

def('upperCab', (b, rng, o = {}) => {
  const w = o.w || 200, cab = o.cab || C.white;
  b.box(-w / 2, 0, -35, w / 2, 70, 0, cab);
  const n = Math.max(1, Math.round(w / 50));
  for (let i = 0; i < n; i++) {
    const x0 = -w / 2 + i * w / n;
    b.box(x0 + 2, 3, 0, x0 + w / n - 2, 67, 1, tint(cab, -0.06));
    b.box(x0 + w / n / 2 - 1.5, 6, 1, x0 + w / n / 2 + 1.5, 20, 3, C.greyD);
  }
  void rng;
  return { tops: [[-w / 2 + 2, w / 2 - 2, -33, -2, 70, 0.6]], solids: [[-w / 2, 0, -35, w / 2, 70, 3]] };
});

def('microwave', (b) => {
  b.box(-26, 0, -18, 26, 30, 18, C.white);
  b.box(-24, 3, 18, 10, 27, 19, C.dark);
  b.box(-21, 6, 19, 7, 24, 19.3, C.slate);
  b.box(13, 6, 18, 24, 26, 19, C.greyL);
  for (let i = 0; i < 4; i++) b.box(15, 9 + i * 4, 19, 22, 11 + i * 4, 19.5, C.greyD);
  return { tops: [[-24, 24, -16, 16, 30, 0.6]] };
});
def('coffeeMachine', (b, rng) => {
  const col = pick(rng, [C.red, C.dark, C.metal]);
  b.box(-14, 0, -16, 14, 4, 14, C.greyD);
  b.box(-14, 4, -16, 14, 40, -4, col);
  b.box(-14, 30, -4, 14, 40, 10, col);
  b.box(-4, 26, 2, 4, 30, 8, C.greyD);
  b.at(0, 4, 6).lathe('jugC', [0, 0, 5.5, 0, 6, 5.5, 0, 5.5], C.coffee, 14).lathe('jug', [0, 5.5, 6, 5.5, 4, 13, 4.6, 15, 0, 15], C.glass, 14).pop();
  b.cyl(9, 12, 34, 35, 1.6, C.green, 8);
  return { tops: [[-12, 12, -14, 8, 40, 0.4]] };
});
def('kettle', (b, rng) => {
  const col = pick(rng, [C.red, C.white, C.teal, C.yellow]);
  b.cyl(0, 0, 0, 2, 9, C.greyD, 16);
  b.cone(0, 0, 2, 20, 9, 6.5, col, 16);
  b.cyl(0, 0, 20, 22, 4, C.greyD, 12);
  b.tube([8, 6, 0], [13, 16, 0], 1.6, col, 8, 1.0);
  b.ring(-9, 13, 0, 5, 1.2, C.greyD);
  return {};
});
def('toaster', (b, rng) => {
  const col = pick(rng, [C.metal, C.red, C.sky]);
  b.box(-13, 0, -8, 13, 18, 8, col);
  b.box(-10, 18, -4, -2, 18.3, -1, C.dark); b.box(2, 18, -4, 10, 18.3, -1, C.dark);
  b.box(-10, 18, 1, -2, 18.3, 4, C.dark); b.box(2, 18, 1, 10, 18.3, 4, C.dark);
  b.box(13, 10, -2, 15, 14, 2, C.dark);
  return {};
});
def('fruitBowl', (b, rng) => {
  b.cone(0, 0, 0, 8, 8, 14, pick(rng, [C.white, C.teal, C.orange]), 18);
  b.sph(-5, 10, -2, 4.2, C.orange); b.sph(4, 10, -3, 4, C.red); b.sph(0, 10, 4, 4, C.lime);
  b.sph(1, 14, -1, 3.8, C.yellow, 3.4, 3.8);
  return {};
});

def('vending', (b, rng) => {
  const col = pick(rng, [C.red, C.blue, C.orange]);
  b.box(-45, 0, -38, 45, 185, 38, col);
  b.box(-40, 40, 38, 18, 178, 39, C.glass);
  for (let r = 0; r < 5; r++) {
    const y = 50 + r * 25;
    b.box(-40, y - 2, 38, 18, y, 41, C.greyL);
    for (let i = 0; i < 6; i++) b.box(-37 + i * 9.4, y, 36, -31 + i * 9.4, y + 12 + (i % 2) * 4, 38.5, pick(rng, [C.red, C.yellow, C.green, C.blue, C.purple, C.orange, C.pink]));
  }
  b.box(22, 120, 38, 40, 170, 39, C.dark);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) b.box(24 + j * 5.5, 125 + i * 8, 39, 28 + j * 5.5, 130 + i * 8, 40, C.greyL);
  b.box(-38, 10, 38, 16, 32, 39, C.ink);
  return { tops: [[-43, 43, -36, 36, 185, 0.6]] };
});

def('sofa', (b, rng, o = {}) => {
  const w = o.w || 190, col = o.col || pick(rng, [C.blue, C.red, C.green, C.orange, C.purple, C.teal, C.pink]);
  const dk = tint(col, -0.12);
  b.box(-w / 2, 0, -42, w / 2, 8, 42, C.woodD);
  b.box(-w / 2, 8, -42, w / 2, 40, 42, dk);
  b.box(-w / 2, 8, -42, w / 2, 82, -24, col);
  b.box(-w / 2, 8, -42, -w / 2 + 18, 62, 42, col);
  b.box(w / 2 - 18, 8, -42, w / 2, 62, 42, col);
  const n = w > 150 ? 3 : 2, cw = (w - 36) / n;
  for (let i = 0; i < n; i++) {
    const x0 = -w / 2 + 18 + i * cw;
    b.box(x0 + 1, 40, -24, x0 + cw - 1, 50, 40, tint(col, 0.08));
    b.box(x0 + 2, 50, -26, x0 + cw - 2, 76, -15, tint(col, 0.08));
  }
  if (rng() < 0.6) b.at(rr(rng, -w / 2 + 30, w / 2 - 30), 50, -12, rr(rng, -0.3, 0.3)).box(-14, 0, -6, 14, 26, 2, pick(rng, [C.yellow, C.pink, C.white, C.lime])).pop();
  return { tops: [[-w / 2 + 20, w / 2 - 20, -10, 38, 50, 0.5], [-w / 2 + 2, -w / 2 + 16, -38, 38, 62, 0.25], [w / 2 - 16, w / 2 - 2, -38, 38, 62, 0.25]] };
});
def('armchair', (b, rng, o = {}) => {
  const r = MODELS.sofa(b, rng, { w: 100, col: o.col });
  return r;
});
def('coffeeTable', (b, rng, o = {}) => {
  const w = o.w || 110, d = o.d || 60, col = o.col || pick(rng, [C.wood, C.white, C.woodL]);
  b.box(-w / 2, 36, -d / 2, w / 2, 42, d / 2, col);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box(x * (w / 2 - 6) - 2.5, 0, z * (d / 2 - 6) - 2.5, x * (w / 2 - 6) + 2.5, 36, z * (d / 2 - 6) + 2.5, tint(col, -0.15));
  b.box(-w / 2 + 6, 10, -d / 2 + 6, w / 2 - 6, 12, d / 2 - 6, tint(col, -0.1));
  return { tops: [[-w / 2 + 3, w / 2 - 3, -d / 2 + 3, d / 2 - 3, 42, 1.2], [-w / 2 + 8, w / 2 - 8, -d / 2 + 8, d / 2 - 8, 12, 0.5]], solids: [[-w / 2, 0, -d / 2, w / 2, 42, d / 2]] };
});
def('table', (b, rng, o = {}) => {
  const w = o.w || 360, d = o.d || 120, col = o.col || pick(rng, [C.wood, C.white, C.woodL]);
  b.box(-w / 2, 71, -d / 2, w / 2, 75, d / 2, col);
  for (const x of [-w / 2 + 30, w / 2 - 30]) {
    b.box(x - 4, 0, -d / 2 + 15, x + 4, 71, d / 2 - 15, C.greyD);
    b.box(x - 6, 0, -d / 2 + 10, x + 6, 3, d / 2 - 10, C.greyD);
  }
  return { tops: [[-w / 2 + 3, w / 2 - 3, -d / 2 + 3, d / 2 - 3, 75, 2]], solids: [[-w / 2, 71, -d / 2, w / 2, 75, d / 2], [-w / 2 + 24, 0, -d / 2 + 10, -w / 2 + 36, 71, d / 2 - 10], [w / 2 - 36, 0, -d / 2 + 10, w / 2 - 24, 71, d / 2 - 10]] };
});
def('roundTable', (b, rng, o = {}) => {
  const r = o.r || 50, col = o.col || pick(rng, [C.white, C.wood, C.yellow, C.teal]);
  b.cyl(0, 0, 71, 75, r, col, 24);
  b.cyl(0, 0, 0, 71, 4, C.greyD, 10);
  b.cyl(0, 0, 0, 3, 25, C.greyD, 16);
  const s = r * 0.68;
  return { tops: [[-s, s, -s, s, 75, 1.2]], solids: [[-r, 71, -r, r, 75, r], [-25, 0, -25, 25, 71, 25]] };
});

def('rug', (b, rng, o = {}) => {
  const w = o.w || 260, d = o.d || 180, col = o.col || pick(rng, [C.peach, C.lilac, C.mint, C.butter, C.rose]);
  if (o.round) {
    b.cyl(0, 0, 0, 0.6, w / 2, tint(col, -0.15), 32, d / 2);
    b.cyl(0, 0, 0.6, 1, w / 2 - 10, col, 32, d / 2 - 10);
    b.cyl(0, 0, 1, 1.2, w / 2 - 25, tint(col, 0.3), 32, d / 2 - 25);
  } else {
    b.box(-w / 2, 0, -d / 2, w / 2, 0.6, d / 2, tint(col, -0.15));
    b.box(-w / 2 + 10, 0.6, -d / 2 + 10, w / 2 - 10, 1, d / 2 - 10, col);
    b.box(-w / 2 + 25, 1, -d / 2 + 25, w / 2 - 25, 1.2, d / 2 - 25, tint(col, 0.3));
  }
  return { tops: [], solids: [] };
});

def('plantBig', (b, rng, o = {}) => {
  const pot = o.pot || pick(rng, [C.white, C.orange, C.teal, C.slate, C.yellow, C.pink]);
  b.cone(0, 0, 0, 40, 18, 22, pot, 18);
  b.cyl(0, 0, 40, 41, 20.5, C.brown, 18);
  const kind = o.kind ?? Math.floor(rng() * 3);
  if (kind === 0) { // bushy
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, r = i ? rr(rng, 10, 20) : 0;
      b.sph(Math.sin(a) * r, 62 + rr(rng, 0, 40), Math.cos(a) * r, rr(rng, 14, 19), i % 2 ? C.leaf : C.leafD, undefined, undefined, 12, 8);
    }
  } else if (kind === 1) { // tall leaves
    for (let i = 0; i < 8; i++) {
      const a = i * 0.8, lean = rr(rng, 0.3, 0.7);
      const tip = [Math.sin(a) * 45 * lean, 40 + rr(rng, 60, 100), Math.cos(a) * 45 * lean];
      b.tube([0, 40, 0], tip, 4.2, i % 2 ? C.leaf : C.leafD, 6, 1);
    }
  } else { // little tree
    b.tube([0, 40, 0], [0, 110, 0], 3.5, C.woodD, 8);
    for (let i = 0; i < 6; i++) { const a = i * 1.05; b.sph(Math.sin(a) * 16, 115 + (i % 2) * 14, Math.cos(a) * 16, 17, i % 2 ? C.leaf : C.leafD, 15, 17, 12, 8); }
    b.sph(0, 140, 0, 16, C.leaf, 14, 16, 12, 8);
  }
  // a little thing can be tucked into the pot, on the soil at the front
  const tuck = [[9, 41, 11, 0.4, 0.9]];
  return { tops: [], solids: [[-22, 0, -22, 22, 120, 22]], slots: { tuck_rubberDuck: tuck, tuck_rubiksCube: tuck, tuck_snowmanToy: tuck } };
});

def('bin', (b, rng, o = {}) => {
  const col = o.col || pick(rng, [C.greyD, C.blue, C.green, C.dark, C.slate]);
  b.cone(0, 0, 0, 38, 14, 17, col, 18);
  b.cyl(0, 0, 37.9, 38, 15.5, C.ink, 18);
  if (rng() < 0.6) { b.sph(3, 37, 2, 6, C.paper, 4, 6, 8, 6); b.sph(-5, 36, -3, 5, C.paper, 4, 5, 8, 6); }
  return { tops: [], solids: [[-17, 0, -17, 17, 40, 17]] };
});
def('recycleBins', (b) => {
  [[C.blue, -42], [C.green, 0], [C.yellow, 42]].forEach(([col, x]) => {
    b.box(x - 19, 0, -22, x + 19, 75, 22, col);
    b.box(x - 20, 75, -23, x + 20, 80, 23, tint(col, -0.15));
    b.box(x - 10, 77, -4, x + 10, 80.4, 4, C.ink);
    b.box(x - 8, 50, 22, x + 8, 60, 22.5, C.white);
  });
  return { tops: [[-60, 60, -20, 20, 80, 0.3]] };
});

def('box', (b, rng, o = {}) => {
  const w = o.w || rr(rng, 30, 55), d = o.d || rr(rng, 28, 45), h = o.h || rr(rng, 22, 40);
  b.box(-w / 2, 0, -d / 2, w / 2, h, d / 2, C.card);
  b.box(-w / 2 - 0.2, h - 0.1, -3, w / 2 + 0.2, h + 0.2, 3, C.cardD);
  if (rng() < 0.5) b.box(-w / 4, h * 0.4, d / 2, w / 4, h * 0.7, d / 2 + 0.3, C.paper);
  return { tops: [[-w / 2 + 2, w / 2 - 2, -d / 2 + 2, d / 2 - 2, h + 0.2, 0.7]] };
});
def('paperReams', (b, rng) => {
  const n = 2 + Math.floor(rng() * 4);
  for (let i = 0; i < n; i++) {
    b.at(rr(rng, -1.5, 1.5), i * 5.5, rr(rng, -1.5, 1.5), rr(rng, -0.1, 0.1));
    b.box(-11, 0, -15, 11, 5.5, 15, C.paper);
    b.box(-11.1, 1, -15.1, 11.1, 4.5, 15.1, pick(rng, [C.sky, C.red, C.green, C.yellow]));
    b.pop();
  }
  return { tops: [] };
});

def('coatRack', (b, rng) => {
  b.cyl(0, 0, 0, 3, 22, C.dark, 16);
  b.cyl(0, 0, 3, 175, 2.4, C.woodD, 10);
  b.sph(0, 177, 0, 4, C.woodD);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; b.tube([0, 160, 0], [Math.sin(a) * 14, 168, Math.cos(a) * 14], 1.3, C.woodD, 6); }
  if (rng() < 0.7) {
    const col = pick(rng, [C.red, C.navy, C.tan, C.green, C.orange]);
    b.cone(10, 0, 100, 162, 16, 8, col, 12);
    b.box(6, 148, -2, 18, 160, 10, tint(col, -0.1));
  }
  if (rng() < 0.5) { const col = pick(rng, [C.yellow, C.pink, C.blue]); b.cone(-9, 4, 120, 160, 14, 7, col, 12); }
  return { tops: [], solids: [[-22, 0, -22, 22, 180, 22]] };
});
def('umbrellaStand', (b, rng) => {
  b.cyl(0, 0, 0, 50, 13, pick(rng, [C.dark, C.teal, C.red]), 16);
  const cols = [C.red, C.blue, C.yellow, C.green, C.purple];
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 6, col = pick(rng, cols);
    b.tube([x, 20, 0], [x * 1.4, 85, 2], 3.4, col, 8, 1.6);
    b.tube([x * 1.4, 85, 2], [x * 1.4, 95, 2], 0.8, C.dark, 6);
    b.ring(x * 1.4 + 3, 95, 2, 3, 0.8, C.dark, 10);
  }
  return { tops: [], solids: [[-14, 0, -14, 14, 98, 14]] };
});
def('whiteboard', (b, rng) => {
  for (const x of [-60, 60]) { b.box(x - 2, 0, -2, x + 2, 190, 2, C.greyD); b.box(x - 2, 0, -25, x + 2, 4, 25, C.greyD); }
  b.box(-75, 85, -2, 75, 185, 2, C.metal);
  b.box(-72, 88, 2, 72, 182, 2.4, C.white);
  for (let i = 0; i < 4; i++) b.box(-60 + rng() * 20, 165 - i * 18, 2.4, -10 + rng() * 60, 167 - i * 18, 2.6, pick(rng, [C.blue, C.red, C.green, C.dark]));
  b.box(-70, 82, 2, 70, 85, 8, C.metal);
  return { tops: [[-68, 68, 3, 7, 85, 0.6]], solids: [[-75, 0, -25, 75, 190, 8]] };
});
def('receptionDesk', (b, rng) => {
  const col = C.white, acc = pick(rng, [C.teal, C.orange, C.blue]);
  b.box(-150, 0, -40, 150, 110, 40, col);
  b.box(-150, 0, 38, 150, 110, 41, acc);
  b.box(-152, 110, -42, 152, 114, 43, C.woodL);
  b.box(-140, 72, -55, 140, 76, -40, C.woodL);
  for (let i = 0; i < 5; i++) b.box(-120 + i * 55, 40, 41, -90 + i * 55, 75, 42, tint(acc, 0.3));
  return { tops: [[-148, 148, -40, 40, 114, 2], [-138, 138, -54, -41, 76, 0.6]], solids: [[-152, 0, -55, 152, 114, 43]] };
});
def('bench', (b, rng) => {
  const col = pick(rng, [C.wood, C.teal, C.orange]);
  b.box(-80, 40, -20, 80, 46, 20, col);
  for (const x of [-70, 70]) b.box(x - 3, 0, -17, x + 3, 40, 17, C.greyD);
  return { tops: [[-78, 78, -18, 18, 46, 0.7]] };
});
def('fireExt', (b) => {
  b.cyl(0, 0, 0, 50, 8, C.red, 16);
  b.sph(0, 50, 0, 8, C.red, 4);
  b.cyl(0, 0, 52, 58, 2.5, C.dark, 8);
  b.box(-1, 56, -1, 9, 59, 1, C.dark);
  b.tube([2, 56, 0], [10, 40, 6], 1.2, C.dark, 6);
  b.box(-5, 25, 7.9, 5, 35, 8.4, C.white);
  return {};
});
def('floorLamp', (b, rng) => {
  b.cyl(0, 0, 0, 3, 18, C.dark, 16);
  b.cyl(0, 0, 3, 150, 1.6, C.metal, 8);
  b.cone(0, 0, 140, 172, 24, 15, pick(rng, [C.butter, C.cream, C.peach, C.white]), 18);
  return { tops: [], solids: [[-24, 0, -24, 24, 172, 24]] };
});
def('beanBag', (b, rng) => {
  const col = pick(rng, [C.red, C.purple, C.yellow, C.lime, C.orange, C.blue]);
  b.sph(0, 24, 0, 40, col, 26, 40, 16, 10);
  b.sph(0, 38, -18, 26, tint(col, 0.08), 26, 18, 14, 9);
  return { tops: [], solids: [[-40, 0, -40, 40, 60, 40]] };
});
def('tv', (b, rng) => {
  b.box(-60, 0, -20, 60, 45, 20, C.woodD);
  b.box(-58, 5, 20, -2, 40, 21, C.wood); b.box(2, 5, 20, 58, 40, 21, C.wood);
  b.box(-8, 45, -8, 8, 47, 8, C.dark);
  b.box(-3, 47, -4, 3, 58, 0, C.dark);
  b.box(-62, 56, -4, 62, 128, 0, C.ink);
  b.box(-59, 59, 0, 59, 125, 0.3, pick(rng, [C.sky, C.mint, C.butter]));
  b.sph(-20, 85, 0.3, 14, C.green, 10, 0.3, 10, 6);
  b.sph(25, 100, 0.3, 9, C.yellow, 9, 0.3, 10, 6);
  return { tops: [[-58, -10, -18, 18, 45, 1], [10, 58, -18, 18, 45, 1]], solids: [[-62, 0, -20, 62, 128, 21]] };
});
def('foosball', (b) => {
  b.box(-70, 70, -38, 70, 90, 38, C.woodD);
  b.box(-66, 88, -34, 66, 88.5, 34, C.green);
  b.box(-1, 88.5, -34, 1, 88.7, 34, C.white);
  for (const [x, z] of [[-66, -34], [66, -34], [-66, 34], [66, 34]]) b.box(x - 4, 0, z - 4, x + 4, 70, z + 4, C.woodD);
  for (let i = 0; i < 6; i++) {
    const x = -55 + i * 22, col = i % 2 ? C.red : C.blue;
    b.tube([x, 92, -55], [x, 92, 55], 1, C.metal, 6);
    b.cyl(x, -50, 91, 95, 2.5, C.dark, 8);
    for (let k = -1; k <= 1; k++) b.box(x - 2, 84, k * 18 - 2, x + 2, 95, k * 18 + 2, col);
  }
  return { tops: [], solids: [[-72, 0, -55, 72, 96, 55]] };
});
def('pupper', (b, rng) => {
  const col = pick(rng, [C.tan, C.brown, C.white, C.orange]);
  b.sph(0, 14, 0, 22, col, 13, 13, 14, 9);
  b.sph(22, 20, 4, 12, col, 11, 11);
  b.sph(32, 17, 6, 5.5, tint(col, 0.3), 4.5, 5);
  b.sph(37, 18.5, 6, 2, C.ink);
  b.sph(22, 23, 14.5, 1.8, C.ink); b.sph(28, 23, 13, 1.8, C.ink);
  b.sph(16, 24, 9, 4.5, tint(col, -0.3), 9, 3, 8, 6);
  b.sph(18, 22, -5, 4.5, tint(col, -0.3), 9, 3, 8, 6);
  b.tube([-20, 12, 0], [-34, 18, -6], 3, col, 8, 1.5);
  for (const z of [-10, 10]) b.sph(16, 4, z, 7, col, 4, 5);
  return { tops: [], solids: [[-36, 0, -16, 40, 32, 16]] };
});

// ================================================================= walls & building parts
// Straight wall from local x=-w/2..w/2, thickness along z (centred), with a dark top cap.
def('wall', (b, rng, o = {}) => {
  const w = o.w, h = o.h || 100, t = o.t || 12, col = o.col || C.cream, cap = o.cap || C.slate;
  b.box(-w / 2, 0, -t / 2, w / 2, h, t / 2, col);
  b.box(-w / 2, h, -t / 2, w / 2, h + 2, t / 2, cap);
  if (o.skirt !== false) {
    b.box(-w / 2, 0, t / 2, w / 2, 8, t / 2 + 1, tint(col, -0.3));
    b.box(-w / 2, 0, -t / 2 - 1, w / 2, 8, -t / 2, tint(col, -0.3));
  }
  void rng;
  return { tops: o.topSurf ? [[-w / 2 + 1, w / 2 - 1, -t / 2 + 1, t / 2 - 1, h + 2, 0.4]] : [] };
});
// Glass partition (meeting room): low wall with a glass band and frame.
def('glassWall', (b, rng, o = {}) => {
  const w = o.w, t = 8;
  b.box(-w / 2, 0, -t / 2, w / 2, 40, t / 2, C.slate);
  b.box(-w / 2, 40, -1.5, w / 2, 100, 1.5, C.glass);
  b.box(-w / 2, 100, -t / 2, w / 2, 104, t / 2, C.slate);
  for (let x = -w / 2; x <= w / 2 + 0.1; x += Math.max(60, w / Math.max(1, Math.round(w / 120)))) b.box(x - 2, 40, -t / 2, x + 2, 100, t / 2, C.slate);
  for (let i = 0; i < Math.floor(w / 90); i++) b.box(-w / 2 + 30 + i * 90, 66, 1.5, -w / 2 + 50 + i * 90, 72, 1.8, C.white);
  void rng;
  return { tops: [] };
});

// Tall back wall with windows. Local x along the wall, front face at z = 0 (wall sits behind).
def('backWall', (b, rng, o = {}) => {
  const w = o.w, h = o.h || 290, col = o.col || C.cream;
  const T = 16;
  b.box(-w / 2, 0, -T, w / 2, h, 0, col);
  b.box(-w / 2, h, -T, w / 2, h + 4, 2, o.winter ? C.white : C.slate);
  if (o.winter) for (let x = -w / 2 + 20; x < w / 2 - 20; x += rr(rng, 40, 90)) b.sph(x, h + 4, -6, rr(rng, 20, 40), C.white, rr(rng, 4, 7), 9, 10, 6);
  b.box(-w / 2, 0, 0, w / 2, 10, 1.5, tint(col, -0.3));
  // windows: [x0, x1] (or [x0, x1, storey] on a building with o.storeyH)
  for (const win of o.windows || []) {
    const [x0, x1] = win, sy = (win[2] || 0) * (o.storeyH || 0);
    if (sy) b.push(new M4().makeTranslation(0, sy, 0));
    b.box(x0, 95, 0, x1, 250, 0.4, o.winter ? '#9db9e6' : C.sky);
    if (o.winter) { // snowy hills, little pine trees and falling snow outside
      for (let x = x0; x < x1 - 1; x += 30) b.box(x, 95, 0.4, Math.min(x1, x + 30), 95 + rr(rng, 14, 30), 0.7, C.white);
      for (let i = 0; i < Math.round((x1 - x0) / 45); i++) {
        const tx = rr(rng, x0 + 8, x1 - 8), ty = 108 + rr(rng, 0, 10), th = rr(rng, 30, 55);
        b.box(tx - 1.5, ty - 6, 0.7, tx + 1.5, ty + 2, 0.9, C.brown);
        b.shape('tri', [-1, 0, 1, 0, 0, 1], tx, ty, th * 0.32, th, 0.8, 1.0, '#4f9a6a');
        b.shape('tri', [-1, 0, 1, 0, 0, 1], tx, ty + th * 0.62, th * 0.16, th * 0.38, 1.0, 1.1, C.white);
      }
      for (let i = 0; i < Math.round((x1 - x0) / 9); i++) b.sph(rr(rng, x0 + 3, x1 - 3), rr(rng, 125, 246), 1.2, rr(rng, 1, 2), C.white, undefined, 0.3, 6, 4);
      b.sph((x0 + x1) / 2 + rr(rng, -30, 30), 228, 0.6, 9, '#fff6cf', 9, 0.2, 14, 8);
    }
    b.box(x0 - 4, 90, 0, x1 + 4, 95, 9, C.white); // sill
    b.box(x0 - 4, 250, 0, x1 + 4, 255, 2.5, C.white);
    b.box(x0 - 4, 95, 0, x0, 250, 2.5, C.white);
    b.box(x1, 95, 0, x1 + 4, 250, 2.5, C.white);
    const n = Math.max(1, Math.round((x1 - x0) / 80));
    for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n; b.box(x - 2, 95, 0, x + 2, 250, 2, C.white); }
    b.box(x0, 170, 0, x1, 173, 2, C.white);
    // clouds and a far skyline
    for (let i = 0; i < (o.winter ? 0 : n); i++) {
      const cx = x0 + (x1 - x0) * (i + 0.5) / n;
      b.box(cx - 25, 95, 0.4, cx - 8, 95 + rr(rng, 25, 60), 0.6, C.greyL);
      b.box(cx - 4, 95, 0.4, cx + 18, 95 + rr(rng, 30, 70), 0.6, tint(C.sky, -0.12));
      if (rng() < 0.7) b.sph(cx + rr(rng, -15, 15), rr(rng, 205, 235), 0.6, rr(rng, 10, 16), C.white, 6, 0.2, 10, 6);
    }
    if (sy) b.pop();
  }
  const sy = (win) => (win[2] || 0) * (o.storeyH || 0);
  return { tops: (o.windows || []).map((wn) => [wn[0], wn[1], 1, 8.5, 95 + sy(wn), 0.7]), solids: [[-w / 2, 0, -T, w / 2, h + 4, 2]].concat((o.windows || []).map((wn) => [wn[0] - 4, 90 + sy(wn), 0, wn[1] + 4, 95 + sy(wn), 9])) };
});

// Lift doors on a wall face (front at z=0).
def('lift', (b, rng, o = {}) => {
  const arrow = o.up ? 1 : -1;
  b.box(-62, 0, 0, 62, 232, 4, C.greyD);
  b.box(-54, 0, 4, -1, 212, 5, C.metal);
  b.box(1, 0, 4, 54, 212, 5, C.metal);
  b.box(-1, 0, 4, 1, 212, 5.5, C.greyD);
  b.box(-30, 216, 4, 30, 229, 5, C.ink);
  b.slab('arrowUp', [-4, 0, 4, 0, 0, -6], 0, 1, C.orange);
  b.at(-18, 219, 5, 0).rot(-Math.PI / 2, 0, arrow > 0 ? 0 : Math.PI).slab('arrowUp', [-4, 0, 4, 0, 0, -6], 0, 0.4, C.orange).pop().pop();
  b.box(4, 218, 5, 22, 227, 5.3, C.orange);
  b.box(70, 100, 0, 82, 130, 3, C.metal);
  b.cyl(76, 3, 120, 120.1, 2.2, C.white, 10);
  b.cyl(76, 3, 109, 109.1, 2.2, C.white, 10);
  b.box(74, 118, 3, 78, 122, 4.5, C.orange);
  b.box(74, 107, 3, 78, 111, 4.5, C.greyL);
  void rng;
  return { tops: [], solids: [[-62, 0, 0, 82, 232, 6]] };
});

// Wall-mounted things (front face at z=0, sitting on a wall's face).
def('poster', (b, rng, o = {}) => {
  const w = o.w || 60, h = o.h || 80, col = pick(rng, [C.butter, C.mint, C.rose, C.sky, C.lilac, C.peach]);
  b.box(-w / 2, 0, 0, w / 2, h, 1.5, C.dark);
  b.box(-w / 2 + 3, 3, 1.5, w / 2 - 3, h - 3, 1.8, col);
  const k = Math.floor(rng() * 3);
  if (k === 0) { b.sph(0, h * 0.55, 1.8, w * 0.25, pick(rng, [C.orange, C.red, C.blue]), w * 0.25, 0.3, 14, 6); b.box(-w / 3, h * 0.12, 1.8, w / 3, h * 0.2, 2, C.dark); }
  else if (k === 1) { b.slab('mount', [-w / 2 + 3, 0, w / 2 - 3, 0, w * 0.1, -h * 0.55, -w * 0.15, -h * 0.4], 0, 1, C.white); }
  else { for (let i = 0; i < 4; i++) b.box(-w / 2 + 8, h - 15 - i * 12, 1.8, -w / 2 + 8 + rr(rng, 15, w - 16), h - 9 - i * 12, 2, pick(rng, [C.red, C.blue, C.green, C.dark])); }
  return { tops: [], solids: [] };
});
def('clock', (b) => {
  b.push(new M4().makeRotationX(Math.PI / 2));
  b.cyl(0, 0, 0, 3, 17, C.dark, 24);
  b.cyl(0, 0, 3, 3.3, 15, C.white, 24);
  b.pop();
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; b.box(Math.cos(a) * 12.5 - 0.7, Math.sin(a) * 12.5 - 0.7, 3.3, Math.cos(a) * 12.5 + 0.7, Math.sin(a) * 12.5 + 0.7, 3.5, C.ink); }
  b.box(-0.8, -1, 3.4, 0.8, 11, 3.8, C.ink);
  b.push(new M4().makeRotationZ(-1.1)); b.box(-0.8, -1, 3.8, 0.8, 8, 4.2, C.ink); b.pop();
  b.cyl(0, 4.2, -0.5, 0.5, 1.2, C.red, 8);
  return { tops: [], solids: [] };
});
def('noticeBoard', (b, rng, o = {}) => {
  const w = o.w || 120, h = o.h || 80;
  b.box(-w / 2, 0, 0, w / 2, h, 2, C.woodD);
  b.box(-w / 2 + 4, 4, 2, w / 2 - 4, h - 4, 2.4, C.card);
  const n = Math.floor(w * h / 900);
  for (let i = 0; i < n; i++) {
    const x = rr(rng, -w / 2 + 14, w / 2 - 14), y = rr(rng, 14, h - 14), s = rr(rng, 6, 10);
    b.box(x - s, y - s * 1.2, 2.4 + i * 0.05, x + s, y + s * 1.2, 2.7 + i * 0.05, pick(rng, [C.paper, C.butter, C.pink, C.sky, C.lime]));
    b.sph(x, y + s, 2.9 + i * 0.05, 1, pick(rng, [C.red, C.blue, C.green]), 1, 1, 6, 4);
  }
  return { tops: [], solids: [] };
});
def('wallShelf', (b, rng, o = {}) => {
  const w = o.w || 120;
  b.box(-w / 2, 0, 0, w / 2, 3, 26, pick(rng, [C.wood, C.white]));
  b.box(-w / 2 + 10, -12, 0, -w / 2 + 13, 0, 20, C.greyD);
  b.box(w / 2 - 13, -12, 0, w / 2 - 10, 0, 20, C.greyD);
  return { tops: [[-w / 2 + 2, w / 2 - 2, 2, 24, 3, 0.8]], solids: [[-w / 2, -12, 0, w / 2, 3, 26]] };
});
def('tvWall', (b, rng) => {
  b.box(-80, 0, 0, 80, 92, 5, C.ink);
  b.box(-76, 4, 5, 76, 88, 5.3, pick(rng, [C.sky, C.mint]));
  b.box(-60, 50, 5.3, 0, 75, 5.5, C.white);
  for (let i = 0; i < 4; i++) b.box(10 + i * 14, 15, 5.3, 20 + i * 14, 15 + rr(rng, 15, 50), 5.5, pick(rng, [C.red, C.blue, C.orange, C.green]));
  return { tops: [], solids: [] };
});
def('wallBoard', (b, rng, o = {}) => {
  const w = o.w || 180;
  b.box(-w / 2, 0, 0, w / 2, 110, 2, C.metal);
  b.box(-w / 2 + 3, 3, 2, w / 2 - 3, 107, 2.3, C.white);
  for (let i = 0; i < 6; i++) b.box(-w / 2 + 15 + rr(rng, 0, 20), 90 - i * 14, 2.3, -w / 2 + 15 + rr(rng, 40, w - 40), 92 - i * 14, 2.5, pick(rng, [C.blue, C.red, C.green, C.dark]));
  b.box(-w / 2, -6, 0, w / 2, -3, 9, C.metal);
  return { tops: [[-w / 2 + 2, w / 2 - 2, 2, 8, -3, 0.5]], solids: [[-w / 2, -6, 0, w / 2, 110, 9]] };
});
def('exitSign', (b) => {
  b.box(-20, 0, 0, 20, 14, 3, C.green);
  b.box(-14, 4, 3, -4, 10, 3.3, C.white);
  b.slab('arrowUp', [-4, 0, 4, 0, 0, -6], 0, 1, C.white);
  return { tops: [], solids: [] };
});
def('painting', (b, rng, o = {}) => {
  const w = o.w || 90, h = o.h || 65;
  b.box(-w / 2, 0, 0, w / 2, h, 3, pick(rng, [C.woodD, C.dark, C.yellow]));
  b.box(-w / 2 + 5, 5, 3, w / 2 - 5, h - 5, 3.3, C.sky);
  b.box(-w / 2 + 5, 5, 3.3, w / 2 - 5, h * 0.35, 3.5, C.lime);
  b.sph(w * 0.2, h * 0.7, 3.5, h * 0.12, C.yellow, h * 0.12, 0.2, 12, 6);
  b.slab('hill', [-30, 0, 30, 0, 0, -25], 0, 1, C.green);
  return { tops: [], solids: [] };
});

