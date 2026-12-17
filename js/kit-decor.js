// Small decorations: desk knick-knacks, holiday souvenirs, kitchen things, shelf and table
// clutter. Same rules as kit.js: units of 1 cm, origin at the centre of the footprint on
// the surface the thing stands on, front facing +z. A model that returns {face: true} is
// turned roughly toward the viewer when it is put down (photos, calendars, fish tanks).
//
// None of these may look like an object the player is hunting for: no pens or pencils, no
// cups, mugs, pots or jars on desks, nothing stapler-shaped and nothing with rows of keys.
import { THREE } from './gl.js';
import { C, def, pick, rr, tint } from './kit.js';

const M4 = THREE.Matrix4;
const P = Math.PI;
const PASTEL = [C.butter, C.mint, C.rose, C.sky, C.lilac, C.peach];
const BRIGHT = [C.red, C.orange, C.yellow, C.green, C.teal, C.blue, C.purple, C.pink];

// ---------------------------------------------------------------- unit outlines
const TRI = [-1, 0, 1, 0, 0, 1];
const HEART = (() => {
  const p = [];
  for (let i = 0; i < 28; i++) {
    const t = i / 28 * P * 2;
    p.push(16 * Math.sin(t) ** 3 / 17, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17);
  }
  return p;
})();
const STAR = (() => {
  const p = [];
  for (let i = 0; i < 10; i++) { const a = P / 2 + i * P / 5, r = i % 2 ? 0.45 : 1; p.push(Math.cos(a) * r, Math.sin(a) * r); }
  return p;
})();
export const SHAPES = { TRI, HEART, STAR };

// A little picture in the x-y plane: lower-left corner at (x, y), size w x h, at depth z.
export function picture(b, rng, x, y, w, h, z, kind = Math.floor(rng() * 8)) {
  const z1 = z + 0.15, z2 = z + 0.3, z3 = z + 0.45;
  const cx = x + w / 2;
  switch (kind) {
    case 0: // beach
      b.box(x, y, z, x + w, y + h, z1, C.sky);
      b.box(x, y, z1, x + w, y + h * 0.45, z2, C.blue);
      b.box(x, y, z2, x + w, y + h * 0.2, z3, C.tan);
      b.sph(x + w * 0.72, y + h * 0.72, z2, h * 0.13, C.yellow, h * 0.13, 0.1, 12, 6);
      break;
    case 1: // mountains
      b.box(x, y, z, x + w, y + h, z1, C.sky);
      b.shape('tri', TRI, x + w * 0.35, y, w * 0.38, h * 0.75, z1, z2, C.slate);
      b.shape('tri', TRI, x + w * 0.35, y + h * 0.55, w * 0.11, h * 0.2, z2, z3, C.white);
      b.shape('tri', TRI, x + w * 0.75, y, w * 0.3, h * 0.5, z1, z2, C.greyD);
      b.box(x, y, z2, x + w, y + h * 0.15, z3, C.green);
      break;
    case 2: { // a pet
      b.box(x, y, z, x + w, y + h, z1, pick(rng, PASTEL));
      const fur = pick(rng, [C.orange, C.grey, C.tan, C.brown, C.white]), r = Math.min(w, h) * 0.28;
      b.sph(cx, y + h * 0.45, z1, r, fur, r * 0.9, 0.2, 14, 6);
      for (const s of [-1, 1]) {
        b.sph(cx + s * r * 0.7, y + h * 0.45 + r * 0.8, z1, r * 0.35, fur, r * 0.45, 0.15, 10, 6);
        b.sph(cx + s * r * 0.35, y + h * 0.5, z2, r * 0.11, C.ink, r * 0.13, 0.1, 8, 5);
      }
      b.sph(cx, y + h * 0.38, z2, r * 0.12, C.pink, r * 0.09, 0.1, 8, 5);
      break;
    }
    case 3: // heart
      b.box(x, y, z, x + w, y + h, z1, C.rose);
      b.shape('heart', HEART, cx, y + h * 0.55, w * 0.3, h * 0.3, z1, z2, C.red);
      break;
    case 4: // flower
      b.box(x, y, z, x + w, y + h, z1, C.butter);
      b.box(cx - w * 0.03, y, z1, cx + w * 0.03, y + h * 0.55, z2, C.green);
      for (let i = 0; i < 6; i++) {
        const a = i * P / 3;
        b.sph(cx + Math.cos(a) * h * 0.13, y + h * 0.62 + Math.sin(a) * h * 0.13, z1, h * 0.09, C.pink, h * 0.09, 0.1, 8, 5);
      }
      b.sph(cx, y + h * 0.62, z2, h * 0.08, C.orange, h * 0.08, 0.1, 8, 5);
      break;
    case 5: // family photo
      b.box(x, y, z, x + w, y + h, z1, C.mint);
      for (let i = 0; i < 3; i++) {
        const px = x + w * (0.22 + i * 0.28), s = i === 1 ? 1 : 0.8, col = pick(rng, [C.orange, C.tan, C.grey, C.white, C.brown]);
        b.sph(px, y, z1, w * 0.12 * s, pick(rng, BRIGHT), h * 0.25 * s, 0.1, 10, 6);
        b.sph(px, y + h * 0.42 * s, z2, w * 0.09 * s, col, w * 0.09 * s, 0.1, 10, 6);
      }
      break;
    case 6: // night sky
      b.box(x, y, z, x + w, y + h, z1, C.navy);
      b.sph(x + w * 0.3, y + h * 0.65, z1, h * 0.15, C.butter, h * 0.15, 0.1, 12, 6);
      for (let i = 0; i < 5; i++) b.shape('star', STAR, x + w * rr(rng, 0.5, 0.92), y + h * rr(rng, 0.15, 0.9), h * 0.05, h * 0.05, z1, z2, C.yellow);
      break;
    default: // rainbow
      b.box(x, y, z, x + w, y + h, z1, C.sky);
      [C.red, C.orange, C.yellow, C.green, C.blue].forEach((col, i) => b.arc(cx, y + h * 0.1, z1 + i * 0.01, w * (0.42 - i * 0.06), w * 0.028, col, P, 0));
      break;
  }
}

// ================================================================= desk knick-knacks
def('photoFrame', (b, rng) => {
  const land = rng() < 0.55, w = land ? 16 : 12, h = land ? 12 : 16;
  const fr = pick(rng, [C.wood, C.white, C.dark, C.pink, C.yellow, C.teal, C.woodD]);
  b.push(new M4().makeRotationX(-0.18));
  b.box(-w / 2, 0, -0.8, w / 2, h, 0.8, fr);
  picture(b, rng, -w / 2 + 1.6, 1.6, w - 3.2, h - 3.2, 0.8);
  b.pop();
  b.box(-1, 0, -4, 1, h * 0.6, -1.6, tint(fr, -0.2));
  return { face: true };
});

def('vaseFlowers', (b, rng) => {
  const vc = pick(rng, [C.white, C.blue, C.yellow, C.teal, C.rose, C.glass]);
  b.lathe('vase', [0, 0, 3.4, 0, 4.4, 4, 4, 9, 2.2, 14, 2.6, 17, 0, 17], vc, 18);
  const kind = rng() < 0.5, fc = pick(rng, [C.red, C.pink, C.yellow, C.orange, C.purple, C.white]);
  const n = 5 + Math.floor(rng() * 3);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, r = i ? rr(rng, 3, 6.5) : 0, top = [Math.cos(a) * r, rr(rng, 27, 34), Math.sin(a) * r];
    b.tube([0, 15, 0], top, 0.45, C.leafD, 5);
    if (kind) { b.sph(top[0], top[1] + 1.6, top[2], 2.4, fc, 3, 2.4, 10, 7); b.cone(top[0], top[2], top[1] + 2.5, top[1] + 4.6, 2.3, 0.2, fc, 5); }
    else {
      for (let k = 0; k < 6; k++) { const q = k * P / 3; b.sph(top[0] + Math.cos(q) * 2.3, top[1], top[2] + Math.sin(q) * 2.3, 1.6, C.white, 0.5, 1.6, 8, 4); }
      b.sph(top[0], top[1] + 0.3, top[2], 1.3, C.yellow, 0.7, 1.3, 8, 5);
    }
    if (i % 2) b.sph(top[0] * 0.6, 21 + i, top[2] * 0.6, 1.2, C.leaf, 0.4, 3, 6, 4);
  }
  return { solids: [[-7, 0, -7, 7, 38, 7]] };
});

// Glass tank: water box with fish, plants and gravel drawn on the faces you can see.
def('fishTank', (b, rng, o = {}) => {
  const w = o.w || 30, d = o.d || 18, h = o.h || 20, f = 0.4;
  b.box(-w / 2, 0, -d / 2, w / 2, 2, d / 2, C.dark);
  b.box(-w / 2 + 0.5, 2, -d / 2 + 0.5, w / 2 - 0.5, h - 2.5, d / 2 - 0.5, tint(C.sky, 0.1));
  b.box(-w / 2 + 0.5, 2, -d / 2 + 0.5, w / 2 - 0.5, 5, d / 2 - 0.5, C.tan);
  const rim = Math.max(0.8, Math.min(w, d) * 0.05);
  b.box(-w / 2, h - 0.8, -d / 2, w / 2, h, -d / 2 + rim, C.dark); b.box(-w / 2, h - 0.8, d / 2 - rim, w / 2, h, d / 2, C.dark);
  b.box(-w / 2, h - 0.8, -d / 2, -w / 2 + rim, h, d / 2, C.dark); b.box(w / 2 - rim, h - 0.8, -d / 2, w / 2, h, d / 2, C.dark);
  b.sph(rr(rng, -w / 4, w / 4), h - 2.4, rr(rng, -d / 4, d / 4), Math.min(w, d) * 0.08, C.orange, 0.3, Math.min(w, d) * 0.05, 10, 4);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box(x * w / 2 - 0.6, 2, z * d / 2 - 0.6, x * w / 2 + 0.6, h, z * d / 2 + 0.6, C.dark);
  // on the front (+z) and right (+x) glass
  const fishCols = [C.orange, C.yellow, C.red, C.blue, C.pink];
  const n = Math.max(2, Math.round(w / 9));
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + w * (i + 0.5) / n + rr(rng, -2, 2), y = rr(rng, 7, h - 6), col = pick(rng, fishCols), dir = rng() < 0.5 ? 1 : -1;
    b.sph(x, y, d / 2 - 0.5 + f, 2.2, col, 1.5, 0.35, 10, 6);
    b.shape('tri', TRI, x - dir * 2.2, y, 1.4, dir * 1.6, d / 2 - 0.5, d / 2 - 0.5 + f * 1.4, col);
    b.sph(x + dir * 1.1, y + 0.4, d / 2 - 0.2 + f, 0.35, C.ink, 0.35, 0.2, 6, 4);
  }
  for (let i = 0; i < 3; i++) {
    const x = rr(rng, -w / 2 + 3, w / 2 - 3);
    b.sph(x, 5 + h * 0.18, d / 2 - 0.5 + f * 0.5, 1.2, C.leafD, h * 0.22, 0.2, 8, 5);
  }
  for (let i = 0; i < 2; i++) {
    const z = rr(rng, -d / 2 + 3, d / 2 - 3);
    b.sph(w / 2 - 0.5 + f, rr(rng, 7, h - 6), z, 0.35, pick(rng, fishCols), 1.5, 2.2, 8, 5);
    b.sph(w / 2 - 0.5 + f * 0.5, 5 + h * 0.18, z + 3, 0.2, C.leaf, h * 0.2, 1.2, 8, 5);
  }
  for (let i = 0; i < 4; i++) b.sph(rr(rng, -w / 2 + 2, w / 2 - 2), rr(rng, 8, h - 3), d / 2 - 0.5 + f * 0.3, 0.6, C.white, 0.6, 0.2, 6, 4);
  b.box(-w / 2 + 2, 2, -d / 2 + 2, -w / 2 + 4, 4.5, -d / 2 + 4, C.greyL);
  return { face: true };
});

def('snowGlobe', (b, rng) => {
  b.lathe('sgBase', [0, 0, 5, 0, 5.2, 1, 4.2, 4, 0, 4], pick(rng, [C.woodD, C.red, C.navy]), 18);
  b.sph(0, 9, 0, 5.4, tint(C.sky, 0.25), 5.4, 5.4, 16, 12);
  b.cone(0, 3.8, 6.5, 12.5, 2.4, 0.2, C.leafD, 8);
  b.cone(-2.5, 4.5, 5, 9.5, 1.6, 0.2, C.leaf, 8);
  for (let i = 0; i < 8; i++) { const a = rng() * P * 2, e = rr(rng, -0.3, 1.2); b.sph(Math.cos(a) * Math.cos(e) * 5.3, 9 + Math.sin(e) * 5.3, Math.sin(a) * Math.cos(e) * 5.3, 0.45, C.white, 0.45, 0.45, 6, 4); }
  return {};
});

def('eiffel', (b, rng) => {
  const col = pick(rng, [C.brown, C.greyD, C.yellow]);
  b.box(-5, 0, -5, 5, 0.8, 5, C.dark);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    b.tube([x * 4.2, 0.8, z * 4.2], [x * 1.8, 11, z * 1.8], 0.55, col, 6);
    b.tube([x * 1.8, 11, z * 1.8], [x * 0.6, 22, z * 0.6], 0.4, col, 6);
  }
  b.box(-3.4, 6, -3.4, 3.4, 6.8, 3.4, col);
  b.box(-2, 12, -2, 2, 12.6, 2, col);
  b.cone(0, 0, 22, 30, 0.7, 0.1, col, 6);
  for (const x of [-1, 1]) b.arc(x * 2.9, 0.8, 4.2, 1.8, 0.35, col, P, 0);
  return {};
});

def('luckyCat', (b, rng) => {
  const col = pick(rng, [C.white, C.yellow, C.white]);
  b.sph(0, 6, 0, 5.4, col, 6, 4.6, 16, 10);
  b.sph(0, 14.5, 0.5, 5, col, 4.6, 4.4, 16, 10);
  for (const s of [-1, 1]) {
    b.sph(s * 3.2, 18.6, 0.2, 1.6, col, 2.4, 1, 8, 6);
    b.sph(s * 3.2, 18.4, 0.9, 0.9, C.pink, 1.5, 0.4, 8, 5);
    b.arc(s * 1.9, 15.4, 4.6, 0.9, 0.22, C.ink, 2, P / 2 - 1);
  }
  b.arc(0, 13, 4.7, 0.9, 0.2, C.ink, 2.4);
  b.ringFlat(0, 10.5, 0.4, 3.9, 0.55, C.red, 16);
  b.sph(0, 10.2, 4.3, 0.9, C.yellow, 0.9, 0.6, 8, 5);
  b.capsule([4, 9, 1], [5.4, 15.5, 1.6], 1.4, col);
  b.sph(-2.6, 6.5, 4.6, 2.6, C.yellow, 1.8, 0.6, 12, 6);
  b.sph(0, 2, 0, 5.8, C.red, 0.9, 5, 14, 5);
  return { face: true };
});

def('rubberDuck', (b, rng) => {
  const col = pick(rng, [C.yellow, C.yellow, C.pink, C.blue]);
  b.sph(0, 4.2, -0.5, 6, col, 4.3, 5, 16, 10);
  b.sph(0, 6, -5, 2.4, col, 2.4, 2, 8, 6);
  b.sph(0, 10, 2.2, 3.6, col, 3.5, 3.5, 14, 10);
  b.sph(0, 9.4, 5.9, 2, C.orange, 0.8, 1.6, 10, 6);
  for (const s of [-1, 1]) { b.sph(s * 1.5, 11.2, 5.2, 0.6, C.ink, 0.75, 0.4, 8, 5); b.sph(s * 4.6, 5.2, 0.5, 1.4, tint(col, -0.1), 2.2, 3, 8, 6); }
  return { face: true };
});

def('cactus', (b, rng) => {
  b.lathe('tpot', [0, 0, 3.2, 0, 4.2, 6, 4.6, 6, 4.6, 7.5, 0, 7.5], pick(rng, [C.orange, C.white, C.pink, C.teal]), 16);
  b.cyl(0, 0, 7.4, 7.6, 4, C.brown, 14);
  b.capsule([0, 7.5, 0], [0, 19, 0], 3, C.green);
  b.capsule([2, 11, 0], [5, 12, 0], 1.3, C.green);
  b.capsule([5, 12, 0], [5, 16, 0], 1.3, C.green);
  if (rng() < 0.5) { b.capsule([-2, 12.5, 0], [-4.6, 13, 0], 1.1, C.green); b.capsule([-4.6, 13, 0], [-4.6, 15.5, 0], 1.1, C.green); }
  b.sph(0, 22.3, 0, 1.6, pick(rng, [C.pink, C.red, C.yellow]), 1.1, 1.6, 10, 6);
  return {};
});

def('succulent', (b, rng) => {
  b.lathe('bowl', [0, 0, 3.5, 0, 6.5, 4, 6.8, 4.5, 0, 4.5], pick(rng, [C.white, C.slate, C.teal, C.yellow]), 18);
  b.cyl(0, 0, 4.3, 4.5, 6.2, C.brown, 16);
  const col = pick(rng, [C.mint, C.lime, C.leaf]);
  for (let k = 0; k < 2; k++) for (let i = 0; i < 7; i++) {
    const a = i * P * 2 / 7 + k * 0.45, r = k ? 2 : 4;
    b.push(new M4().makeTranslation(Math.cos(a) * r, 5 + k * 1.5, Math.sin(a) * r).multiply(new M4().makeRotationY(-a)).multiply(new M4().makeRotationZ(0.6)));
    b.sph(0, 0, 0, 2.6, k ? tint(col, 0.2) : col, 1, 1.4, 8, 5);
    b.pop();
  }
  return {};
});

def('globeDesk', (b, rng) => {
  b.cyl(0, 0, 0, 1.2, 5, C.woodD, 16);
  b.tube([0, 1.2, 0], [0, 4, 0], 0.7, C.yellow, 6);
  b.push(new M4().makeTranslation(0, 12, 0).multiply(new M4().makeRotationZ(0.4)));
  const R = 7.5;
  b.sph(0, 0, 0, R, C.blue, R, R, 18, 12);
  // continents painted on: each is a few overlapping patches sharing one outline
  const spin = rng() * P * 2;
  const lands = [[0.3, 0.5, 0.5, 3], [1.9, 0.35, 0.42, 3], [2.4, -0.45, 0.36, 2], [4.0, 0.4, 0.55, 3], [4.6, -0.3, 0.3, 2], [5.6, -0.6, 0.28, 2], [3.2, 1.2, 0.3, 2]];
  for (const [lon, lat, size, n] of lands) {
    b.inkGroup();
    for (let i = 0; i < n; i++) {
      const lo = lon + spin + rr(rng, -size, size) * 0.8, la = Math.max(-1.3, Math.min(1.3, lat + rr(rng, -size, size) * 0.7));
      b.patch(0, 0, 0, R * (1 + i * 0.002), [Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo)], size * rr(rng, 0.55, 0.85), i === n - 1 && rng() < 0.3 ? C.tan : C.green);
    }
    b.inkGroup(false);
  }
  b.patch(0, 0, 0, R, [0, 1, 0], 0.28, C.white); b.patch(0, 0, 0, R, [0, -1, 0], 0.32, C.white); // ice caps
  b.arc(0, 0, 0, 8.6, 0.5, C.yellow, P * 1.2, -P * 0.6 - P / 2);
  b.pop();
  return {};
});

def('rubiksCube', (b, rng) => {
  const cols = [C.red, C.orange, C.yellow, C.green, C.blue, C.white];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) {
    const x = -2.7 + i * 1.8, y = j * 1.8, z = -2.7 + k * 1.8;
    b.box(x, y, z, x + 1.8, y + 1.8, z + 1.8, pick(rng, cols));
  }
  return {};
});

def('toyRobot', (b, rng) => {
  const col = pick(rng, [C.metal, C.red, C.blue, C.teal]);
  for (const s of [-1, 1]) { b.box(s * 2.2 - 1.2, 0, -1.4, s * 2.2 + 1.2, 5, 1.4, C.greyD); b.capsule([s * 4.6, 10, 0], [s * 5.6, 6.5, 1], 0.9, C.greyD); }
  b.box(-4, 5, -2.5, 4, 12, 2.5, col);
  b.box(-2, 7, 2.5, 2, 10, 2.8, C.yellow);
  b.box(-3.2, 12.5, -2.6, 3.2, 17.5, 2.6, col);
  for (const s of [-1, 1]) b.sph(s * 1.4, 15.3, 2.7, 0.9, C.sky, 0.9, 0.3, 8, 5);
  b.tube([0, 17.5, 0], [0, 20, 0], 0.3, C.greyD, 5);
  b.sph(0, 20.5, 0, 0.9, C.red, 0.9, 0.9, 8, 6);
  return { face: true };
});

def('dinoToy', (b, rng) => {
  const col = pick(rng, [C.green, C.lime, C.purple, C.orange, C.teal]);
  b.sph(0, 6, 0, 6, col, 4.4, 3.6, 14, 10);
  b.capsule([4, 8, 0], [7, 14, 0], 1.8, col);
  b.sph(8.5, 15.5, 0, 2.8, col, 2.2, 2.2, 12, 8);
  b.curve('dinoTail', [[-4, 6, 0], [-8, 5, 0], [-11, 3, 1], [-13, 1.5, 2.5]], 1.3, col, 10);
  for (const x of [-2.5, 2.5]) for (const z of [-2, 2]) b.capsule([x, 4, z], [x, 0.8, z], 1.2, col);
  for (let i = 0; i < 5; i++) b.cone(-3 + i * 1.8, 0, 9.6 - Math.abs(i - 2) * 0.4, 12 - Math.abs(i - 2) * 0.6, 0.9, 0.1, C.yellow, 5);
  b.sph(9.2, 16.4, 1.7, 0.45, C.ink, 0.45, 0.3, 6, 4); b.sph(9.2, 16.4, -1.7, 0.45, C.ink, 0.45, 0.3, 6, 4);
  return {};
});

def('teddy', (b, rng) => {
  const col = pick(rng, [C.brown, C.pink, C.sky, C.white, C.lilac]), lt = tint(col, 0.4);
  b.sph(0, 6, 0, 5, col, 5.5, 4.4, 14, 10);
  b.sph(0, 6.5, 3.4, 3, lt, 3.4, 1.4, 10, 6);
  b.sph(0, 14, 0.6, 4.4, col, 4, 4, 14, 10);
  for (const s of [-1, 1]) {
    b.sph(s * 3.4, 17.6, 0, 1.6, col, 1.6, 1.1, 10, 6);
    b.capsule([s * 4, 8.5, 0.5], [s * 5.8, 5, 2.5], 1.5, col);
    b.capsule([s * 2.5, 2, 1], [s * 3.2, 1.6, 5], 1.7, col);
    b.sph(s * 1.6, 15, 4.2, 0.55, C.ink, 0.6, 0.3, 6, 4);
  }
  b.sph(0, 13.2, 4.3, 1.6, lt, 1.2, 0.9, 8, 6);
  b.sph(0, 13.6, 5.1, 0.6, C.ink, 0.45, 0.4, 6, 4);
  b.ringFlat(0, 10.6, 0.5, 3.2, 0.5, pick(rng, [C.red, C.blue, C.yellow]), 14);
  return { face: true };
});

def('trophyStar', (b, rng) => {
  const gold = pick(rng, [C.yellow, C.yellow, C.metal, C.orange]);
  b.box(-4.5, 0, -4.5, 4.5, 4, 4.5, C.woodD);
  b.box(-3, 1.4, 4.5, 3, 2.8, 4.7, gold);
  b.box(-1.8, 4, -1.8, 1.8, 5.2, 1.8, gold);
  b.tube([0, 5, 0], [0, 10, 0], 0.8, gold, 8);
  b.shape('star', STAR, 0, 15, 5, 5, -0.9, 0.9, gold);
  return { face: true };
});

def('newtonsCradle', (b) => {
  b.box(-8, 0, -4.5, 8, 1.2, 4.5, C.dark);
  for (const x of [-7, 7]) for (const z of [-3.6, 3.6]) b.tube([x, 1.2, z], [x, 12, z * 0.2], 0.3, C.metal, 6);
  for (const z of [-0.7, 0.7]) b.tube([-7, 12, z], [7, 12, z], 0.3, C.metal, 6);
  for (let i = 0; i < 5; i++) {
    const x = -3.2 + i * 1.6;
    b.sph(x, 4, 0, 0.8, C.metal, 0.8, 0.8, 10, 8);
    b.tube([x, 4.6, 0], [x, 12, -0.7], 0.07, C.greyD, 4);
    b.tube([x, 4.6, 0], [x, 12, 0.7], 0.07, C.greyD, 4);
  }
  return {};
});

def('hourglass', (b, rng) => {
  const wood = pick(rng, [C.woodD, C.wood, C.dark]);
  b.cyl(0, 0, 0, 1.2, 4.5, wood, 14); b.cyl(0, 0, 14.8, 16, 4.5, wood, 14);
  for (let i = 0; i < 3; i++) { const a = i * P * 2 / 3; b.tube([Math.cos(a) * 3.8, 1.2, Math.sin(a) * 3.8], [Math.cos(a) * 3.8, 14.8, Math.sin(a) * 3.8], 0.4, wood, 6); }
  b.lathe('hglass', [0, 1.2, 3, 1.2, 3.1, 4, 0.5, 8, 3.1, 12, 3, 14.8, 0, 14.8], C.glass, 16);
  b.cone(0, 0, 1.25, 4, 2.9, 0.4, C.tan, 14);
  b.cone(0, 0, 9.5, 12, 0.9, 2.4, C.tan, 12);
  return {};
});

def('lavaLamp', (b, rng) => {
  const goo = pick(rng, [C.orange, C.pink, C.lime, C.yellow]), glass = pick(rng, [C.purple, C.blue, C.red]);
  b.lathe('lavaB', [0, 0, 4, 0, 2.6, 7, 0, 7], C.metal, 16);
  b.lathe('lavaG', [0, 7, 2.6, 7, 3.2, 13, 1.8, 22, 0, 22], tint(glass, 0.35), 16);
  b.lathe('lavaT', [0, 22, 1.8, 22, 1.1, 26, 0, 26], C.metal, 16);
  b.sph(0.6, 10, 2.6, 1.6, goo, 1.8, 1, 10, 6);
  b.sph(-1.6, 16, 1.6, 1.2, goo, 1.4, 0.8, 10, 6);
  b.sph(1.6, 18.5, 0.4, 1, goo, 1.2, 0.9, 10, 6);
  return {};
});

def('deskFan', (b, rng) => {
  const col = pick(rng, [C.white, C.teal, C.pink, C.yellow, C.sky]);
  b.cyl(0, 0, 0, 1.5, 6, col, 18);
  b.tube([0, 1.5, 0], [0, 12, 0], 0.8, col, 8);
  b.sph(0, 15, -2.5, 2.6, col, 2.6, 3.2, 12, 8);
  b.push(new M4().makeTranslation(0, 15, 0));
  b.ring(0, 0, 0, 7.5, 0.4, C.greyL, 24);
  b.ring(0, 0, -0.8, 7.5, 0.3, C.greyL, 24);
  for (let i = 0; i < 3; i++) { const a = i * P * 2 / 3 + 0.3; b.push(new M4().makeRotationZ(a)); b.sph(3.6, 0, 0, 3.2, tint(col, -0.1), 1.6, 0.25, 10, 5); b.pop(); }
  b.cyl(0, -0.6, 0, 0.8, 1.3, col, 10);
  b.pop();
  return { face: true };
});

def('headphones', (b, rng) => {
  const col = pick(rng, [C.dark, C.red, C.white, C.pink, C.blue]);
  for (const s of [-1, 1]) {
    b.push(new M4().makeTranslation(s * 6.5, 3.5, 0).multiply(new M4().makeRotationZ(P / 2)));
    b.cyl(0, 0, -2, 2, 3.6, col, 16); b.cyl(0, 0, s > 0 ? -2.5 : 2, s > 0 ? -2 : 2.5, 2.8, C.greyD, 14);
    b.pop();
  }
  b.arc(0, 3.5, 0, 8.6, 0.8, col, P * 0.95, P * 0.025);
  return {};
});

def('nameplate', (b, rng) => {
  const col = pick(rng, [C.woodD, C.dark, C.wood]);
  b.profile('wedge', [-10, 0, 10, 0, 10, 0.6, -10, 0.6], -2.5, 2.5, col);
  b.box(-10, 0, -2.5, 10, 0.6, 2.5, col);
  b.push(new M4().makeRotationX(-0.35));
  b.box(-9.5, 0.6, -0.6, 9.5, 6, 0.6, col);
  b.box(-8.5, 1.4, 0.6, 8.5, 5.2, 0.8, pick(rng, [C.yellow, C.metal]));
  b.box(-6, 2.8, 0.8, rr(rng, 0, 6), 3.8, 0.9, C.ink);
  b.pop();
  return { face: true };
});

def('deskCalendar', (b, rng) => {
  const col = pick(rng, [C.red, C.blue, C.green, C.purple, C.orange]);
  b.profile('tent', [-7, 0, 7, 0, 0.6, 11, -0.6, 11], -5, 5, col);
  b.push(new M4().makeTranslation(0, 0, 0).multiply(new M4().makeRotationX(-0.3)));
  b.box(-6.5, 1.5, 2.2, 6.5, 10.2, 2.4, C.paper);
  b.box(-6.5, 8.2, 2.4, 6.5, 10.2, 2.5, col);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) b.box(-5.4 + c * 1.9, 2.4 + r * 1.4, 2.4, -4.4 + c * 1.9, 3.2 + r * 1.4, 2.5, r === 1 && c === 3 ? C.red : C.greyL);
  b.pop();
  return { face: true };
});

def('stressBall', (b, rng) => {
  const col = pick(rng, [C.yellow, C.orange, C.lime, C.pink]);
  b.sph(0, 3.4, 0, 3.6, col, 3.4, 3.6, 16, 10);
  b.sph(-1.1, 4.4, 3.3, 0.45, C.ink, 0.6, 0.3, 6, 4); b.sph(1.1, 4.4, 3.3, 0.45, C.ink, 0.6, 0.3, 6, 4);
  b.arc(0, 3.1, 3.4, 1.2, 0.22, C.ink, 2.4);
  return { face: true };
});

def('miniFlag', (b, rng) => {
  b.cyl(0, 0, 0, 1, 2.6, C.dark, 12);
  b.tube([0, 1, 0], [0, 19, 0], 0.3, C.yellow, 6);
  b.sph(0, 19.4, 0, 0.6, C.yellow, 0.6, 0.6, 8, 5);
  const [a, c] = pick(rng, [[C.red, C.white], [C.blue, C.yellow], [C.green, C.white], [C.purple, C.butter], [C.orange, C.green]]);
  b.box(0.3, 12.5, -0.15, 10, 18.5, 0.15, a);
  b.box(0.3, 14.5, 0.15, 10, 16.5, 0.25, c);
  return { face: true };
});

def('palmIsland', (b, rng) => {
  b.cyl(0, 0, 0, 1, 7, C.blue, 18, 5);
  b.sph(0, 1, 0, 5, C.tan, 2.6, 3.6, 14, 8);
  b.curve('palmTrunk', [[0, 2, 0], [0.8, 7, 0], [2.2, 12, 0], [3.6, 15.5, 0]], 0.7, C.woodD, 8);
  for (let i = 0; i < 6; i++) {
    const a = i * P / 3;
    b.push(new M4().makeTranslation(3.6, 15.5, 0).multiply(new M4().makeRotationY(a)).multiply(new M4().makeRotationZ(-0.45)));
    b.sph(3.8, 0, 0, 4.2, i % 2 ? C.leaf : C.leafD, 0.5, 1.2, 10, 5);
    b.pop();
  }
  b.sph(3, 14.6, 0.8, 0.8, C.brown, 0.8, 0.8, 8, 5);
  void rng;
  return {};
});

def('pyramid', (b, rng) => {
  b.box(-6, 0, -6, 6, 0.8, 6, C.dark);
  b.at(0, 0.8, 0, P / 4).cone(0, 0, 0, 9, 6.6, 0.05, pick(rng, [C.tan, C.yellow, C.butter]), 4).pop();
  b.capsule([-3.5, 1.8, 4], [-3.5, 3.5, 4], 0.8, C.leaf);
  return {};
});

def('leaningTower', (b) => {
  b.box(-4.5, 0, -4.5, 4.5, 0.8, 4.5, C.dark);
  b.push(new M4().makeTranslation(0, 0.8, 0).multiply(new M4().makeRotationZ(-0.12)));
  for (let i = 0; i < 6; i++) {
    b.cyl(0, 0, i * 3.2, i * 3.2 + 3, 3 - i * 0.05, C.white, 16);
    b.cyl(0, 0, i * 3.2 + 2.6, i * 3.2 + 3.2, 3.35 - i * 0.05, C.cream, 16);
  }
  b.cyl(0, 0, 19.2, 22, 2, C.white, 14);
  b.pop();
  return {};
});

def('windmill', (b, rng) => {
  const col = pick(rng, [C.red, C.white, C.woodL]);
  b.cone(0, 0, 0, 16, 5, 3.4, col, 8);
  b.cone(0, 0, 16, 20, 3.8, 0.4, C.dark, 8);
  b.box(-1, 0, 4.4, 1, 3, 4.8, C.woodD);
  b.push(new M4().makeTranslation(0, 15.5, 4.2).multiply(new M4().makeRotationZ(rr(rng, 0, 1.5))));
  for (let i = 0; i < 4; i++) { b.push(new M4().makeRotationZ(i * P / 2)); b.box(-0.5, 0, 0, 0.5, 10, 0.4, C.woodD); b.box(0.5, 3, 0, 3, 10, 0.3, C.paper); b.pop(); }
  b.sph(0, 0, 0.4, 0.9, C.dark, 0.9, 0.9, 8, 5);
  b.pop();
  return { face: true };
});

def('piggyBank', (b, rng) => {
  const col = pick(rng, [C.pink, C.pink, C.sky, C.yellow]);
  b.sph(0, 6, 0, 5.2, col, 4.6, 7, 16, 10);
  b.push(new M4().makeTranslation(0, 6.6, 6.6).multiply(new M4().makeRotationX(P / 2)));
  b.cyl(0, 0, 0, 1.4, 2.4, tint(col, -0.1), 14, 1.9);
  b.pop();
  b.sph(-0.8, 6.6, 8.05, 0.35, C.ink, 0.5, 0.1, 6, 4); b.sph(0.8, 6.6, 8.05, 0.35, C.ink, 0.5, 0.1, 6, 4);
  for (const s of [-1, 1]) {
    b.sph(s * 2.4, 10, 4.6, 1.4, col, 1.8, 0.7, 8, 6);
    b.sph(s * 1.9, 8.2, 6.1, 0.5, C.ink, 0.6, 0.3, 6, 4);
    for (const z of [-3.5, 3.5]) b.capsule([s * 2.6, 2.8, z], [s * 2.6, 1, z], 1.1, col);
  }
  b.box(-1.6, 10.4, -1.5, 1.6, 10.7, 1.5, C.ink);
  b.curve('pigTail', [[0, 6.5, -6.8], [0.8, 7.5, -8], [0, 8.4, -8.4], [-0.6, 7.6, -7.7]], 0.35, col, 10);
  return { face: true };
});

// A chunky toy car (front along +z), about 16 long: a rounded body, a bubble cabin with
// windows, fat wheels with white hubs, headlights and a number on the door.
def('toyCar', (b, rng) => {
  const col = pick(rng, BRIGHT), trim = col === C.white ? C.red : C.white;
  b.sph(0, 3.4, 0, 4.4, col, 2.0, 8.2, 18, 10);
  b.sph(0, 5.2, -0.8, 3.4, col, 2.5, 4.4, 16, 10);
  for (const s of [-1, 1]) b.patch(0, 5.2, -0.8, [3.4, 2.5, 4.4], [s, 0.45, 0.15], 0.55, C.glass, 10);
  b.patch(0, 5.2, -0.8, [3.4, 2.5, 4.4], [0, 0.55, 1], 0.6, C.glass, 10);
  b.patch(0, 5.2, -0.8, [3.4, 2.5, 4.4], [0, 0.5, -1], 0.55, C.glass, 10);
  for (const x of [-4.1, 4.1]) for (const z of [-4.8, 4.8]) {
    b.push(new M4().makeTranslation(x, 2.3, z).multiply(new M4().makeRotationZ(P / 2)));
    b.cyl(0, 0, -1.3, 1.3, 2.3, C.ink, 16); b.cyl(0, 0, x > 0 ? 1.3 : -1.42, x > 0 ? 1.42 : -1.3, 1.1, C.white, 12);
    b.pop();
  }
  for (const s of [-1, 1]) { b.sph(s * 2.4, 3.6, 7.9, 0.75, C.yellow); b.sph(s * 2.6, 3.6, -7.9, 0.6, C.red); }
  b.box(-3.6, 1.8, 7.6, 3.6, 2.6, 8.4, trim); b.box(-3.6, 1.8, -8.4, 3.6, 2.6, -7.6, trim);
  for (const s of [-1, 1]) b.cyl(s * 4.3, 0.6, 3.2, 3.3, 1.2, trim, 12);
  return {};
});

def('bonsai', (b, rng) => {
  b.box(-9, 0, -5, 9, 3.5, 5, pick(rng, [C.slate, C.teal, C.navy, C.brown]));
  b.box(-8.4, 3.5, -4.4, 8.4, 3.7, 4.4, C.brown);
  b.curve('bonsaiT', [[0, 3.5, 0], [-2, 7, 0], [1, 10, 0], [3.5, 13, 0]], 1.1, C.woodD, 10);
  b.tube([-1, 8, 0], [-5.5, 11, 0], 0.6, C.woodD, 6);
  for (const [x, y, s] of [[3.5, 14, 4.5], [-5.5, 12, 3.6], [0.5, 16.5, 3.4]]) b.sph(x, y, 0, s, C.leafD, s * 0.45, s * 0.8, 12, 7);
  b.sph(-5, 4, 2.5, 1.2, C.greyL, 0.8, 1.2, 8, 5);
  return {};
});

def('candyBowl', (b, rng) => {
  b.lathe('cbowl', [0, 0, 3, 0, 6, 2, 7.5, 5, 0, 5], pick(rng, [C.glass, C.white, C.teal]), 18);
  for (let i = 0; i < 12; i++) {
    const a = rng() * P * 2, r = rr(rng, 0, 5.5), col = pick(rng, BRIGHT);
    b.sph(Math.cos(a) * r, 5 + rr(rng, -0.3, 2.2) - r * 0.25, Math.sin(a) * r, 1.3, col, 1, 1, 8, 6);
  }
  return {};
});

def('alarmClock', (b, rng) => {
  const col = pick(rng, [C.red, C.teal, C.yellow, C.blue]);
  for (const s of [-1, 1]) b.capsule([s * 2.5, 0.5, 0], [s * 3.4, 2.2, 0], 0.5, C.greyD);
  b.push(new M4().makeTranslation(0, 7.5, 0).multiply(new M4().makeRotationX(P / 2)));
  b.cyl(0, 0, -2.4, 2.4, 5.6, col, 20);
  b.cyl(0, 0, 2.4, 2.6, 4.6, C.white, 20);
  b.pop();
  b.box(-0.25, 7.3, 2.6, 0.25, 10.8, 2.8, C.ink);
  b.push(new M4().makeTranslation(0, 7.5, 2.8).multiply(new M4().makeRotationZ(-1.2))); b.box(-0.25, -0.2, 0, 0.25, 2.6, 0.2, C.ink); b.pop();
  for (const s of [-1, 1]) b.sph(s * 3.4, 13, 0, 2.2, C.metal, 1.6, 2.2, 12, 6);
  b.tube([-3.4, 14.5, 0], [3.4, 14.5, 0], 0.3, C.metal, 6);
  return { face: true };
});

def('bookEnds', (b, rng) => {
  const col = pick(rng, [C.greyD, C.woodD, C.teal]);
  const n = 4 + Math.floor(rng() * 4);
  let x = -n * 1.7;
  b.box(x - 1.5, 0, -6, x, 15, 6, col); b.box(x - 1.5, 0, -6, x + 3, 0.6, 6, col);
  for (let i = 0; i < n; i++) {
    const t = rr(rng, 2.2, 3.6), h = rr(rng, 15, 21);
    b.box(x, 0.6, -5.5, x + t, h, 5.5, pick(rng, BRIGHT.concat([C.navy, C.cream])));
    b.box(x + 0.3, h * 0.7, 5.5, x + t - 0.3, h * 0.78, 5.6, C.paper);
    x += t + 0.15;
  }
  b.box(x, 0, -6, x + 1.5, 15, 6, col); b.box(x - 3, 0, -6, x + 1.5, 0.6, 6, col);
  return {};
});

def('magazineFile', (b, rng) => {
  const col = pick(rng, [C.dark, C.white, C.blue, C.red]);
  b.profile('magfile', [-4, 0, 4, 0, 4, 28, -4, 14], -5, 5, col);
  for (let i = 0; i < 3; i++) b.box(-3.5, 1, -4 + i * 2.8, 2.5 + rng() * 2, rr(rng, 20, 29), -2.4 + i * 2.8, pick(rng, BRIGHT));
  return {};
});

def('cupcake', (b, rng) => {
  b.lathe('cupW', [0, 0, 2.6, 0, 3.4, 4, 0, 4], pick(rng, [C.pink, C.sky, C.yellow, C.white]), 14);
  b.sph(0, 4.6, 0, 3.6, pick(rng, [C.pink, C.white, C.coffee, C.lime]), 1.8, 3.6, 14, 8);
  b.sph(0, 6.6, 0, 2.3, tint(C.pink, 0.2), 1.3, 2.3, 12, 7);
  b.sph(0, 8.5, 0, 1, C.red, 1, 1, 8, 6);
  return {};
});

def('sandwich', (b, rng) => {
  const plate = pick(rng, [C.white, C.sky, C.butter]);
  b.cyl(0, 0, 0, 0.8, 9, plate, 20);
  b.at(0, 0.8, 0, rr(rng, 0, 1));
  b.box(-6, 0, -5, 6, 1.4, 5, C.tan); b.box(-6.4, 1.4, -5.4, 6.4, 2, 5.4, C.lime);
  b.box(-5.5, 2, -4.6, 5.5, 2.7, 4.6, C.red); b.box(-6, 2.7, -5, 6, 4.2, 5, C.tan);
  b.pop();
  return {};
});

def('lunchbox', (b, rng) => {
  const col = pick(rng, BRIGHT);
  b.box(-9, 0, -6, 9, 9, 6, col);
  b.box(-9.3, 8, -6.3, 9.3, 10, 6.3, tint(col, -0.12));
  b.arc(0, 10, 0, 4, 0.6, C.greyD, P, 0);
  b.box(-1.5, 4, 6, 1.5, 9, 6.6, C.metal);
  b.sph(-4, 4.5, 6.1, 1.6, C.white, 1.6, 0.3, 10, 6);
  return {};
});

def('donutBox', (b, rng) => {
  b.box(-12, 0, -12, 12, 5, 12, C.pink);
  b.box(-11.5, 5, -12.6, 11.5, 5.4, -12, C.pink);
  b.at(0, 5, -12).rot(-1.7, 0, 0).box(-12, 0, 0, 12, 0.5, 24, C.rose).pop().pop();
  for (let i = 0; i < 4; i++) {
    const x = i % 2 ? 5.5 : -5.5, z = i < 2 ? -5.5 : 5.5;
    b.ringFlat(x, 4.5, z, 3.2, 1.6, C.tan); b.ringFlat(x, 5.3, z, 3.2, 1.3, pick(rng, [C.pink, C.coffee, C.white, C.yellow]));
  }
  return {};
});

def('pizzaBox', (b, rng) => {
  b.box(-17, 0, -17, 17, 4, 17, C.card);
  b.box(-15.5, 4, -15.5, 15.5, 4.4, 15.5, C.orange);
  b.box(-14.5, 4.4, -14.5, 14.5, 4.6, 14.5, C.yellow);
  for (let i = 0; i < 8; i++) b.cyl(rr(rng, -11, 11), rr(rng, -11, 11), 4.6, 4.9, 1.8, C.red, 10);
  b.at(0, 4, -17).rot(-1.75, 0, 0).box(-17, 0, 0, 17, 0.6, 34, C.cardD).pop().pop();
  return {};
});

// Office cat asleep, curled up.
def('sleepyCat', (b, rng) => {
  const col = pick(rng, [C.orange, C.grey, C.dark, C.cream, C.white, C.tan]), lt = tint(col, 0.4);
  b.sph(0, 6, 0, 13, col, 6.5, 10, 18, 10);
  b.sph(7, 7, 6, 6.6, col, 5.8, 6, 16, 10);
  for (const s of [-1, 1]) {
    b.push(new M4().makeTranslation(7 + s * 3.8, 12, 5).multiply(new M4().makeRotationZ(-s * 0.35)));
    b.sph(0, 0, 0, 2.2, col, 3.2, 1.2, 10, 6);
    b.sph(0, -0.2, 0.7, 1.3, C.pink, 2, 0.5, 8, 5);
    b.pop();
    b.arc(7 + s * 2.4, 7.8, 11.6, 1.2, 0.25, C.ink, 2.4, P / 2 - 1.2);
  }
  b.sph(7, 5.6, 12.2, 2.6, lt, 1.8, 1, 10, 6);
  b.sph(7, 6.6, 12.9, 0.6, C.pink, 0.45, 0.4, 6, 4);
  b.curve('catCurl', [[-11, 4, -3], [-12, 4, 5], [-6, 3.5, 10], [1, 3, 12]], 2, col, 14);
  b.sph(1, 3, 12, 2, tint(col, -0.15), 2, 2, 8, 6);
  return {};
});

def('plateCookies', (b, rng) => {
  b.cyl(0, 0, 0, 0.7, 10, pick(rng, [C.white, C.sky, C.rose]), 22);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.1, r = i ? 5 : 0;
    b.cyl(Math.cos(a) * r, Math.sin(a) * r, 0.7 + (i ? 0 : 0.9), 1.6 + (i ? 0 : 0.9), 3, C.tan, 14);
    b.sph(Math.cos(a) * r + 0.8, 1.7 + (i ? 0 : 0.9), Math.sin(a) * r, 0.5, C.coffee, 0.3, 0.5, 6, 4);
  }
  return {};
});

def('magazines', (b, rng) => {
  const n = 2 + Math.floor(rng() * 4);
  for (let i = 0; i < n; i++) {
    b.at(rr(rng, -1.5, 1.5), i * 0.7, rr(rng, -1.5, 1.5), rr(rng, -0.4, 0.4));
    const col = pick(rng, BRIGHT);
    b.box(-10.5, 0, -14, 10.5, 0.7, 14, col);
    b.box(-8, 0.7, -12, 8, 0.75, -9, C.white);
    b.sph(rr(rng, -4, 4), 0.72, rr(rng, -4, 8), 4, pick(rng, PASTEL), 0.05, 4, 10, 4);
    b.pop();
  }
  return {};
});

def('boardGame', (b, rng) => {
  const col = pick(rng, BRIGHT);
  b.box(-20, 0, -20, 20, 1.2, 20, col);
  b.box(-18, 1.2, -18, 18, 1.4, 18, C.cream);
  for (let i = 0; i < 6; i++) b.box(-18 + i * 6, 1.4, -18, -15 + i * 6, 1.5, 18, pick(rng, PASTEL));
  for (let i = 0; i < 4; i++) b.cone(rr(rng, -14, 14), rr(rng, -14, 14), 1.5, 5, 1.4, 0.6, pick(rng, BRIGHT), 10);
  b.box(6, 1.5, 6, 8.4, 3.9, 8.4, C.white);
  return {};
});

def('remote', (b, rng) => {
  b.box(-2.4, 0, -8, 2.4, 1.6, 8, C.dark);
  b.sph(0, 1.6, -5.8, 0.8, C.red, 0.3, 0.8, 8, 4);
  for (let i = 0; i < 3; i++) for (const x of [-1, 1]) b.box(x * 1 - 0.5, 1.6, -2 + i * 2.2, x * 1 + 0.5, 1.9, -1 + i * 2.2, C.greyL);
  void rng;
  return {};
});

def('conferencePhone', (b) => {
  b.slab('confPh', [0, -12, 10.4, 6, -10.4, 6], 0, 2.6, C.dark);
  b.cyl(0, 0, 2.6, 3.2, 4.5, C.greyD, 18);
  for (let i = 0; i < 3; i++) { const a = -P / 2 + i * P * 2 / 3; b.sph(Math.cos(a) * 7.5, 2.6, Math.sin(a) * -7.5, 1.1, C.green, 0.4, 1.1, 8, 4); }
  return {};
});

def('projector', (b, rng) => {
  b.box(-12, 1, -10, 12, 9, 10, pick(rng, [C.white, C.greyL]));
  for (const x of [-9, 9]) for (const z of [-7, 7]) b.cyl(x, z, 0, 1, 1, C.dark, 8);
  b.push(new M4().makeTranslation(6, 5, 10).multiply(new M4().makeRotationX(P / 2)));
  b.cyl(0, 0, 0, 1.5, 3.5, C.dark, 16); b.cyl(0, 0, 1.5, 1.8, 2.6, C.sky, 14);
  b.pop();
  b.box(-10, 9, -6, -4, 9.3, -2, C.greyD);
  return {};
});

// ================================================================= kitchen counter things
def('dishRack', (b, rng) => {
  b.box(-14, 0, -9, 14, 1, 9, C.greyL);
  for (const x of [-14, 14]) b.box(x - 0.4, 1, -9, x + 0.4, 9, 9, C.metal);
  for (let i = 0; i < 5; i++) {
    b.push(new M4().makeTranslation(-10 + i * 3.6, 9, 0).multiply(new M4().makeRotationZ(P / 2)).multiply(new M4().makeRotationZ(0.1)));
    b.cyl(0, 0, -0.35, 0.35, 8, pick(rng, [C.white, C.sky, C.butter, C.rose]), 18);
    b.pop();
  }
  b.box(6, 1, -7, 13, 7, 7, C.metal);
  b.box(7, 7, -2, 8, 10, -1, C.red); b.box(9, 7, 1, 10, 11, 2, C.metal);
  return {};
});

def('plateStack', (b, rng) => {
  const col = pick(rng, [C.white, C.sky, C.butter, C.rose]);
  for (let i = 0; i < 6; i++) b.at(0, i * 1.25, 0).lathe('plate', [0, 0, 6.5, 0, 10, 1.2, 0, 1.2], i % 2 ? col : C.white, 22).pop();
  return {};
});

def('cuttingBoard', (b, rng) => {
  b.box(-16, 0, -11, 16, 1.6, 11, C.woodL);
  b.box(14, 0.4, -2, 19, 1.2, 2, C.woodL);
  for (let i = 0; i < 3; i++) b.capsule([-12 + i * 3, 2.6, -6], [-6 + i * 3, 2.6, 4], 1.1, C.orange);
  b.sph(5, 3.8, -3, 3.4, C.red, 3, 3.4, 12, 8); b.sph(5, 7, -3, 0.8, C.green, 0.4, 0.8, 6, 4);
  b.sph(10, 3, 5, 2.6, C.lime, 2.2, 2.6, 10, 7);
  for (let i = 0; i < 4; i++) b.cyl(-2 + i * 2.6, 6.5, 1.6, 2, 1.2, C.green, 10);
  void rng;
  return {};
});

def('breadLoaf', (b) => {
  b.sph(0, 5, 0, 9, C.tan, 5.5, 6, 16, 10);
  for (let i = 0; i < 4; i++) b.box(-6 + i * 4, 9.6, -3.5, -5.2 + i * 4, 10.2, 3.5, C.wood);
  return {};
});

def('cerealBox', (b, rng) => {
  const col = pick(rng, [C.yellow, C.red, C.blue, C.orange, C.green]);
  b.box(-9, 0, -3.5, 9, 28, 3.5, col);
  b.box(-7, 18, 3.5, 7, 25, 3.7, C.white);
  b.lathe('cbowlS', [0, 0, 3, 0, 5.5, 4, 0, 4], C.white, 14);
  b.at(0, 6, 3.6).sph(0, 0, 0, 4.5, C.butter, 4.5, 0.2, 12, 6).pop();
  for (let i = 0; i < 6; i++) b.sph(rr(rng, -5, 5), rr(rng, 3, 10), 3.9, 0.9, C.tan, 0.9, 0.3, 6, 4);
  return { face: true };
});

def('milkCarton', (b, rng) => {
  b.box(-4, 0, -4, 4, 16, 4, C.white);
  b.profile('gable', [-4, 16, 4, 16, 0, 20], -4, 4, C.white);
  b.box(-0.6, 19.4, -4, 0.6, 21, 4, C.white);
  b.box(-4.05, 4, -4.05, 4.05, 10, 4.05, pick(rng, [C.blue, C.red, C.green]));
  return {};
});

def('soapBottle', (b, rng) => {
  b.lathe('soap', [0, 0, 3, 0, 3.2, 10, 1.4, 13, 0, 13], pick(rng, [C.lime, C.pink, C.sky, C.yellow]), 14);
  b.cyl(0, 0, 13, 15, 0.9, C.white, 10);
  b.box(-0.6, 15, -0.6, 3.4, 16, 0.6, C.white);
  b.box(-1.5, -0.01, 3.1, 4, 0.8, 7, C.yellow);
  b.box(-1.5, 0.8, 3.1, 4, 1.8, 7, C.green);
  return {};
});

def('paperTowel', (b) => {
  b.cyl(0, 0, 0, 1, 6, C.metal, 16);
  b.tube([0, 1, 0], [0, 30, 0], 0.6, C.metal, 6);
  b.cyl(0, 0, 2, 26, 5.5, C.white, 18);
  b.box(-0.2, 3, 5.4, 6, 24, 5.6, C.white);
  return {};
});

def('blender', (b, rng) => {
  const col = pick(rng, [C.red, C.white, C.dark, C.teal]);
  b.box(-6, 0, -6, 6, 10, 6, col);
  b.cyl(-2, 6.1, 4, 6, 1.1, C.greyL, 8, 0.3);
  b.lathe('blendJ', [0, 10, 3.2, 10, 5.6, 28, 0, 28], C.glass, 14);
  b.cyl(0, 0, 28, 30, 5.8, C.dark, 14);
  b.lathe('blendF', [0, 10.5, 3.6, 10.5, 4.8, 19, 0, 19], pick(rng, [C.pink, C.orange, C.lime]), 14);
  return {};
});

def('herbPots', (b) => {
  b.box(-18, 0, -5, 18, 8, 5, C.white);
  b.box(-17.4, 8, -4.4, 17.4, 8.2, 4.4, C.brown);
  for (let i = 0; i < 3; i++) {
    const x = -11 + i * 11, col = [C.leaf, C.lime, C.leafD][i];
    for (let k = 0; k < 6; k++) { const a = k * 1.05; b.sph(x + Math.cos(a) * 2.5, 12 + (k % 2) * 3, Math.sin(a) * 2, 2.3, col, 2.6, 1.8, 8, 6); }
  }
  return {};
});

def('cakeStand', (b, rng) => {
  b.lathe('cstand', [0, 0, 5, 0, 1.2, 1.5, 1, 7, 12, 7.5, 12, 8.3, 0, 8.3], C.white, 22);
  const col = pick(rng, [C.pink, C.white, C.coffee, C.butter]);
  b.cyl(0, 0, 8.3, 16, 9.5, col, 22);
  b.cyl(0, 0, 16, 17.5, 9.6, C.white, 22);
  for (let i = 0; i < 8; i++) { const a = i * P / 4; b.sph(Math.cos(a) * 6.5, 18.4, Math.sin(a) * 6.5, 1.2, C.red, 1.2, 1.2, 8, 6); }
  b.box(-0.2, 8.3, 9, 8, 15.5, 9.6, tint(col, -0.15));
  return {};
});

def('teaBox', (b, rng) => {
  const col = pick(rng, [C.green, C.red, C.purple, C.teal]);
  b.box(-7, 0, -4, 7, 9, 4, col);
  b.box(-5, 3, 4, 5, 7, 4.2, C.cream);
  b.sph(0, 5, 4.25, 1.4, tint(col, -0.2), 1.4, 0.1, 8, 4);
  return {};
});

def('fruitPile', (b, rng) => {
  b.lathe('fbowl', [0, 0, 6, 0, 13, 6, 12.5, 6.5, 0, 6.5], pick(rng, [C.woodL, C.white, C.teal]), 20);
  const fruit = [[C.orange, 4], [C.red, 3.8], [C.lime, 3.6], [C.yellow, 3.4], [C.purple, 2]];
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = i ? 7 : 0, [c, s] = pick(rng, fruit);
    b.sph(Math.cos(a) * r, 7.5 + (i ? 0 : 3.5), Math.sin(a) * r, s, c, s * 0.95, s, 12, 8);
  }
  b.curve('banB', [[-8, 9, 2], [-3, 12.5, 4], [3, 12.5, 4], [8, 9.5, 2]], 1.6, C.yellow, 10);
  return {};
});

// ================================================================= shelves and storage
def('binders', (b, rng) => {
  const n = 4 + Math.floor(rng() * 5), base = pick(rng, [C.blue, C.red, C.dark, C.green, null]);
  let x = -n * 2.5;
  for (let i = 0; i < n; i++) {
    const col = base || pick(rng, BRIGHT);
    b.box(x, 0, -14, x + 4.6, 30, 14, col);
    b.box(x + 0.8, 18, 14, x + 3.8, 26, 14.2, C.white);
    b.cyl(x + 2.3, 14.3, 7, 7.1, 1.2, C.metal, 10);
    x += 5;
  }
  return {};
});

def('archiveBox', (b, rng) => {
  const col = pick(rng, [C.card, C.white, C.card]);
  b.box(-16, 0, -12, 16, 26, 12, col);
  b.box(-16.5, 22, -12.5, 16.5, 27, 12.5, tint(col, -0.06));
  b.box(-5, 15, 12, 5, 18, 12.5, C.ink);
  b.box(-10, 5, 12, 0, 11, 12.3, C.paper);
  return { tops: [[-14, 14, -10, 10, 27, 0.6]] };
});

def('bookRow', (b, rng) => {
  const w = 30 + rng() * 25;
  let x = -w / 2;
  while (x < w / 2 - 2) {
    const t = rr(rng, 2.2, 4.5), h = rr(rng, 18, 28), lean = x > w / 2 - 6 && rng() < 0.5;
    if (lean) { b.at(x + 2, 0, 0).rot(0, 0, -0.3).box(0, 0, -9, t, h, 9, pick(rng, BRIGHT)).pop().pop(); break; }
    b.box(x, 0, -9, x + t, h, 9, pick(rng, BRIGHT.concat([C.navy, C.cream, C.brown])));
    b.box(x + 0.4, h * 0.75, 9, x + t - 0.4, h * 0.8, 9.1, C.yellow);
    x += t + 0.1;
  }
  return {};
});

def('trailingPlant', (b, rng) => {
  b.lathe('tpot2', [0, 0, 5, 0, 6.5, 10, 0, 10], pick(rng, [C.white, C.teal, C.orange, C.yellow]), 16);
  b.cyl(0, 0, 9.8, 10, 6.2, C.brown, 16);
  for (let i = 0; i < 6; i++) b.sph(Math.cos(i) * 4, 11.5, Math.sin(i) * 4, 3, i % 2 ? C.leaf : C.leafD, 2.2, 3, 10, 6);
  for (const s of [-1, 1]) {
    b.at(s * 6, 9, 3, 0).curve('vine' + s, [[0, 0, 0], [s * 2, -6, 1], [s * 1, -14, 2], [s * 3, -22, 1]], 0.4, C.leafD, 12).pop();
    for (let k = 0; k < 4; k++) b.sph(s * (6 + (k % 2) * 2), 8 - k * 6, 4, 1.8, C.leaf, 1.2, 0.8, 8, 5);
  }
  return { solids: [[-7, 0, -7, 7, 15, 7]] };
});

def('toolbox', (b, rng) => {
  const col = pick(rng, [C.red, C.blue, C.yellow]);
  b.box(-17, 0, -8, 17, 12, 8, col);
  b.box(-17.5, 12, -8.5, 17.5, 14, 8.5, tint(col, -0.15));
  b.arc(0, 14, 0, 6, 0.8, C.dark, P, 0);
  b.box(-2, 7, 8, 2, 11, 8.5, C.metal);
  return {};
});

def('cableCoil', (b, rng) => {
  const col = pick(rng, [C.blue, C.yellow, C.dark, C.green]);
  for (let i = 0; i < 4; i++) b.ringFlat(rr(rng, -0.6, 0.6), 0.6 + i * 1.1, rr(rng, -0.6, 0.6), 6, 0.6, col, 18);
  b.box(5.6, 0, -1, 9, 1.2, 1, C.greyD);
  return {};
});
