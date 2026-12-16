// Furniture and room fillers (comms racks, lockers, supply cupboards, plants, bikes,
// cleaning carts ...) and things that hang on walls. Same rules as kit.js: units of 1 cm,
// origin on the floor at the centre of the footprint, front facing +z. Wall things have
// their back on the wall at z = 0 and stick out toward +z.
import { THREE } from './gl.js';
import { C, MODELS, def, pick, rr, tint } from './kit.js';
import { picture, SHAPES } from './kit-decor.js';

const M4 = THREE.Matrix4;
const P = Math.PI;
const PASTEL = [C.butter, C.mint, C.rose, C.sky, C.lilac, C.peach];
const BRIGHT = [C.red, C.orange, C.yellow, C.green, C.teal, C.blue, C.purple, C.pink];

// ================================================================= under and beside desks
def('pcTower', (b, rng) => {
  const col = pick(rng, [C.dark, C.greyD, C.white, C.greyL]);
  b.box(-10, 1, -22, 10, 44, 22, col);
  for (const x of [-8, 8]) for (const z of [-19, 19]) b.box(x - 1.5, 0, z - 1.5, x + 1.5, 1, z + 1.5, C.ink);
  b.box(-8, 30, 22, 8, 40, 22.4, tint(col, -0.15));
  b.cyl(5, 22.2, 24, 25, 1.4, C.greyD, 10);
  b.box(-6, 25, 22, -2, 26, 22.5, pick(rng, [C.blue, C.green, C.lime]));
  for (let i = 0; i < 5; i++) b.box(-7, 4 + i * 3, 22, 7, 5 + i * 3, 22.3, tint(col, -0.2));
  return {};
});

def('backpack', (b, rng) => {
  const col = pick(rng, BRIGHT.concat([C.navy, C.dark]));
  b.sph(0, 20, 0, 13, col, 20, 8, 16, 10);
  b.sph(0, 12, 6.5, 9, tint(col, -0.12), 8, 3.5, 14, 8);
  b.box(-6, 14, 9.6, 6, 15, 10, C.greyD);
  b.arc(0, 38, 0, 4, 1, tint(col, -0.25), P, 0);
  for (const s of [-1, 1]) b.curve('strap' + s, [[s * 8, 34, -6], [s * 10, 24, -10], [s * 8, 8, -7]], 1.4, tint(col, -0.25), 8);
  b.sph(rr(rng, -6, 6), rr(rng, 22, 32), 7.6, 1.8, pick(rng, BRIGHT), 1.8, 0.8, 8, 5);
  return {};
});

def('handbag', (b, rng) => {
  const col = pick(rng, [C.red, C.tan, C.pink, C.dark, C.purple, C.brown]);
  b.profile('hbag', [-14, 0, 14, 0, 11, 18, -11, 18], -6, 6, col);
  b.box(-11, 13, 6, 11, 14, 6.3, tint(col, -0.2));
  b.box(-2, 10, 6, 2, 13, 6.6, C.yellow);
  b.at(0, 18, 0).arc(0, 0, 0, 8, 0.9, tint(col, -0.2), P, 0).pop();
  return {};
});

def('shoppingBag', (b, rng) => {
  const col = pick(rng, [C.white, C.card, C.pink, C.yellow, C.sky]);
  b.box(-12, 0, -6, 12, 28, 6, col);
  b.shape('heart', SHAPES.HEART, 0, 15, 4, 4, 6, 6.3, pick(rng, [C.red, C.blue, C.green]));
  for (const s of [-1, 1]) b.at(0, 28, s * 4).arc(0, 0, 0, 5, 0.5, C.dark, P, 0).pop();
  if (rng() < 0.6) b.capsule([-5, 26, 0], [-3, 36, 0], 2.4, C.tan);
  return {};
});

// ================================================================= storage and machines
def('serverRack', (b, rng, o = {}) => {
  const h = o.h || 200;
  b.box(-32, 0, -45, 32, h, 45, C.dark);
  b.box(-30, 4, 45, 30, h - 4, 46, C.ink);
  const n = Math.floor((h - 30) / 14);
  for (let i = 0; i < n; i++) {
    const y = 12 + i * 14, kind = rng();
    if (kind < 0.12) continue;
    b.box(-27, y, 45, 27, y + 11, 46.6, kind < 0.3 ? C.greyD : C.slate);
    for (let k = 0; k < 6; k++) b.box(-24 + k * 3, y + 4, 46.6, -22.6 + k * 3, y + 6, 47, pick(rng, [C.green, C.green, C.lime, C.orange, C.blue, C.sky]));
    if (kind > 0.75) for (let k = 0; k < 8; k++) {
      const col = pick(rng, [C.blue, C.yellow, C.red, C.green, C.orange]);
      b.box(2 + k * 3, y + 3, 46.6, 3.6 + k * 3, y + 6, 47.6, C.greyD);
      b.at(2.8 + k * 3, y + 4.5, 47.6).curve('rackCable' + (k % 4), [[0, 0, 0], [0.5, -2 - (k % 4), 2], [-1, -6 - (k % 4) * 2, 2.5], [-3, -10 - (k % 4) * 2, 1.4]], 0.45, col, 8).pop();
    }
  }
  b.box(-32, h, -45, 32, h + 3, 45, C.greyD);
  for (let i = 0; i < 4; i++) b.box(-28 + i * 14, h + 3, -20, -20 + i * 14, h + 6, 20, pick(rng, [C.blue, C.yellow, C.dark]));
  b.box(-10, h - 18, 46, 10, h - 8, 46.6, C.greyD);
  b.box(-6, h - 15, 46.6, 6, h - 11, 46.9, C.lime);
  return { tops: [], solids: [[-32, 0, -45, 32, h + 6, 48]] };
});

def('lockers', (b, rng, o = {}) => {
  const n = o.n || 4, w = n * 38, h = 180, base = o.col || pick(rng, [C.blue, C.teal, C.greyL, C.orange, C.green]);
  b.box(-w / 2, 0, -24, w / 2, h, 22, tint(base, -0.1));
  b.box(-w / 2, 0, 22, w / 2, 8, 23, C.dark);
  for (let i = 0; i < n; i++) {
    const x0 = -w / 2 + i * 38 + 1.5, col = rng() < 0.2 ? pick(rng, BRIGHT) : base, two = rng() < 0.4;
    const doors = two ? [[10, 93], [96, 177]] : [[10, 177]];
    for (const [y0, y1] of doors) {
      b.box(x0, y0, 22, x0 + 35, y1, 23, col);
      for (let k = 0; k < 3; k++) b.box(x0 + 8, y1 - 12 - k * 3.5, 23, x0 + 27, y1 - 10.6 - k * 3.5, 23.3, tint(col, -0.3));
      b.box(x0 + 28, (y0 + y1) / 2 - 6, 23, x0 + 31, (y0 + y1) / 2 + 6, 24, C.greyD);
      b.box(x0 + 12, y1 - 24, 23, x0 + 23, y1 - 19, 23.2, C.white);
      if (rng() < 0.25) b.sph(x0 + rr(rng, 9, 26), rr(rng, y0 + 15, y1 - 35), 23.2, 3.5, pick(rng, [C.yellow, C.pink, C.lime, C.sky]), 3.5, 0.3, 10, 5);
    }
  }
  return { tops: [[-w / 2 + 2, w / 2 - 2, -22, 20, h, 0.8]] };
});

def('pigeonholes', (b, rng) => {
  const col = pick(rng, [C.woodL, C.white, C.wood]);
  b.box(-60, 0, -20, 60, 80, 20, col);
  for (const x of [-30, 30]) { b.box(x - 28, 6, 20, x + 28, 74, 21, tint(col, -0.06)); b.box(x - 4, 60, 21, x + 4, 62, 23, C.greyD); }
  b.box(-60, 80, -20, 60, 82, 20, tint(col, -0.1));
  b.box(-60, 82, -20, 60, 178, -17, tint(col, -0.15));
  for (let c = 0; c <= 5; c++) b.box(-60 + c * 24 - (c === 5 ? 1.5 : 0), 82, -17, -58.5 + c * 24 - (c === 5 ? 1.5 : 0), 178, 20, col);
  for (let r = 0; r <= 4; r++) b.box(-60, 82 + r * 24, -17, 60, 83.5 + r * 24, 20, col);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) {
    const x = -58.5 + c * 24, y = 83.5 + r * 24;
    b.box(x + 5, y - 4, 20, x + 17, y - 1.5, 20.4, C.white);
    const k = rng();
    if (k < 0.45) b.box(x + 2, y, -15, x + 20, y + rr(rng, 1.5, 5), 16, pick(rng, [C.paper, C.butter, C.sky]));
    else if (k < 0.65) b.box(x + 3, y, -12, x + 20, y + 8, 14, pick(rng, [C.card, C.paper]));
    else if (k < 0.75) b.box(x + 4, y, -12, x + 18, y + 18, 15, C.paper);
  }
  return { tops: [[-58, 58, -18, 18, 178, 0.5]], solids: [[-60, 0, -20, 60, 178, 23]] };
});

// Open shelving stocked with supplies. Free shelf space is left as surfaces ('supplies').
def('supplyShelf', (b, rng, o = {}) => {
  const w = o.w || 110, h = 190, d = 45, col = o.col || pick(rng, [C.greyL, C.white, C.woodL]);
  b.box(-w / 2, 0, -d / 2, -w / 2 + 3, h, d / 2, col); b.box(w / 2 - 3, 0, -d / 2, w / 2, h, d / 2, col);
  b.box(-w / 2, 0, -d / 2, w / 2, h, -d / 2 + 1.5, tint(col, -0.12));
  const tops = [];
  for (let i = 0; i < 5; i++) {
    const y = 3 + i * 46;
    b.box(-w / 2 + 3, y - 3, -d / 2 + 1.5, w / 2 - 3, y, d / 2, col);
    if (i === 4) { tops.push([-w / 2 + 3, w / 2 - 3, -d / 2 + 3, d / 2 - 3, y, 1]); break; }
    let x = -w / 2 + 5;
    const stop = w / 2 - 5 - (rng() < 0.6 ? rr(rng, 20, 40) : 0);
    while (x < stop - 10) {
      const k = rng();
      let iw;
      if (k < 0.25) { iw = 22; for (let r = 0; r < 4; r++) { b.box(x, y + r * 5.5, -15, x + 21, y + 5 + r * 5.5, 15, C.paper); b.box(x - 0.1, y + 1 + r * 5.5, -15.1, x + 21.1, y + 4 + r * 5.5, 15.1, pick(rng, [C.sky, C.red, C.green, C.yellow])); } }
      else if (k < 0.45) { iw = rr(rng, 25, 35); b.box(x, y, -18, x + iw, y + 25, 18, C.card); b.box(x + 3, y + 10, 18, x + 15, y + 17, 18.3, C.paper); }
      else if (k < 0.65) { iw = 0; for (let j = 0; j < 4; j++) { b.box(x + iw, y, -14, x + iw + 4.5, y + 30, 14, pick(rng, BRIGHT)); iw += 4.8; } }
      else if (k < 0.8) { iw = 18; for (let j = 0; j < 3; j++) b.at(x + 9, y + j * 6.2, 0, rr(rng, -0.2, 0.2)).box(-8, 0, -5, 8, 6, 5, pick(rng, BRIGHT)).pop(); }
      else { iw = 16; for (let j = 0; j < 2; j++) b.at(x + 8, y, -8 + j * 16, 0).cyl(0, 0, 0, 14, 7, C.white, 14).cyl(0, 0, 0, 14.1, 1.6, C.card, 8).pop(); }
      x += iw + 2;
    }
    if (w / 2 - 5 - x > 14) tops.push([x, w / 2 - 5, -d / 2 + 4, d / 2 - 3, y, 1]);
  }
  return { tops, solids: [[-w / 2, 0, -d / 2, w / 2, h, d / 2]] };
});

// Glass-less display shelves with trophies, souvenirs and plants.
def('displayShelf', (b, rng, o = {}) => {
  const w = o.w || 100, h = 180, d = 36, col = o.col || pick(rng, [C.woodD, C.white, C.wood]);
  b.box(-w / 2, 0, -d / 2, w / 2, 12, d / 2, col);
  b.box(-w / 2, 0, -d / 2, -w / 2 + 3, h, d / 2, col); b.box(w / 2 - 3, 0, -d / 2, w / 2, h, d / 2, col);
  b.box(-w / 2, 0, -d / 2, w / 2, h, -d / 2 + 2, tint(col, -0.12));
  b.box(-w / 2, h - 3, -d / 2, w / 2, h, d / 2, col);
  const tops = [];
  const things = ['trophyStar', 'globeDesk', 'eiffel', 'luckyCat', 'snowGlobe', 'teddy', 'windmill', 'pyramid', 'leaningTower', 'bonsai', 'cactus', 'toyRobot', 'dinoToy', 'photoFrame', 'piggyBank', 'hourglass'];
  for (let i = 0; i < 4; i++) {
    const y = 12 + i * 41;
    if (i) b.box(-w / 2 + 3, y - 2.5, -d / 2 + 2, w / 2 - 3, y, d / 2, col);
    const n = 2 + Math.floor(rng() * 2), slot = (w - 10) / (n + 1);
    for (let k = 0; k < n; k++) {
      if (rng() < 0.25) continue;
      b.at(-w / 2 + 5 + slot * (k + 0.7), y, 2, rr(rng, -0.5, 0.5));
      MODELS[pick(rng, things)](b, rng, {});
      b.pop();
    }
    tops.push([w / 2 - 5 - slot * 0.7, w / 2 - 5, -d / 2 + 4, d / 2 - 2, y, 0.6]);
  }
  return { tops, solids: [[-w / 2, 0, -d / 2, w / 2, h, d / 2]] };
});

def('sideboard', (b, rng, o = {}) => {
  const w = o.w || 160, col = o.col || pick(rng, [C.wood, C.white, C.woodD, C.teal]);
  b.box(-w / 2, 8, -22, w / 2, 75, 22, col);
  for (const x of [-w / 2 + 6, w / 2 - 6]) for (const z of [-16, 16]) b.cyl(x, z, 0, 8, 2, C.dark, 8);
  const n = Math.max(2, Math.round(w / 40));
  for (let i = 0; i < n; i++) {
    const x0 = -w / 2 + i * w / n;
    b.box(x0 + 2, 11, 22, x0 + w / n - 2, 72, 23, tint(col, -0.06));
    b.cyl(x0 + w / n / 2 + (i % 2 ? -8 : 8), 23.5, 40, 42, 1.4, C.metal, 8);
  }
  b.box(-w / 2 - 1, 75, -23, w / 2 + 1, 78, 23, tint(col, -0.1));
  return { tops: [[-w / 2 + 2, w / 2 - 2, -20, 20, 78, 1.2]] };
});

def('printerStand', (b, rng) => {
  const col = pick(rng, [C.greyL, C.white, C.slate]);
  b.box(-32, 0, -26, 32, 68, 26, col);
  b.box(-30, 4, 26, 30, 64, 27, tint(col, -0.07));
  b.box(-5, 52, 27, 5, 54, 29, C.greyD);
  b.at(0, 68, -2);
  MODELS.printer(b, rng, {});
  b.pop();
  b.box(16, 68, -22, 30, 68.5, -4, C.paper);
  return { tops: [[18, 30, -22, 22, 68, 0.4]], solids: [[-32, 0, -26, 32, 94, 30]] };
});

def('miniFridge', (b, rng) => {
  const col = pick(rng, [C.white, C.red, C.sky, C.mint]);
  b.box(-25, 0, -25, 25, 85, 25, col);
  b.box(-24, 3, 25, 24, 82, 26, tint(col, -0.04));
  b.box(18, 50, 26, 21, 75, 29, C.greyD);
  for (let i = 0; i < 5; i++) b.sph(rr(rng, -18, 12), rr(rng, 15, 75), 26.3, 2.2, pick(rng, BRIGHT), 2.2, 0.4, 8, 5);
  b.box(-15, 30, 26, -2, 46, 26.3, C.paper);
  return { tops: [[-23, 23, -23, 23, 85, 1]] };
});

def('aquarium', (b, rng) => {
  b.box(-62, 0, -22, 62, 72, 22, C.dark);
  for (const x of [-31, 31]) b.box(x - 29, 4, 22, x + 29, 68, 23, C.greyD);
  b.at(0, 72, 0);
  MODELS.fishTank(b, rng, { w: 124, d: 44, h: 58 });
  b.pop();
  for (let i = 0; i < 2; i++) b.sph(rr(rng, -50, 50), 72 + 6, rr(rng, -12, 12), 4, C.greyL, 3, 4, 10, 6);
  return { solids: [[-62, 0, -22, 62, 130, 23]] };
});

def('flipchart', (b, rng) => {
  for (const [x, z] of [[-30, 10], [30, 10], [0, -30]]) b.tube([x, 0, z], [x * 0.8, 165, z * 0.1], 1.5, C.greyD, 6);
  b.box(-34, 100, 2, 34, 104, 10, C.greyD);
  b.box(-33, 104, 0, 33, 182, 2, C.white);
  b.box(-33, 179, -0.5, 33, 184, 2.6, C.greyD);
  b.box(-26, 168, 2, rr(rng, -5, 20), 171, 2.3, C.blue);
  for (let i = 0; i < 4; i++) { const hh = rr(rng, 10, 45); b.box(-22 + i * 12, 112, 2, -14 + i * 12, 112 + hh, 2.3, pick(rng, BRIGHT)); }
  b.box(-26, 110, 2, 26, 111.5, 2.4, C.ink);
  return { solids: [[-34, 0, -30, 34, 184, 12]] };
});

def('bicycle', (b, rng) => {
  const col = pick(rng, [C.red, C.teal, C.yellow, C.blue, C.pink, C.green]);
  for (const x of [-48, 48]) { b.ring(x, 33, 0, 31, 2.6, C.ink, 26); b.ring(x, 33, 0, 28, 0.8, C.metal, 22); b.cyl(x, 0, 32, 34, 2.5, C.greyD, 10); }
  b.tube([-48, 33, 0], [-14, 33, 0], 1.6, col, 8);
  b.tube([-14, 33, 0], [-24, 74, 0], 1.8, col, 8);
  b.tube([-48, 33, 0], [-24, 70, 0], 1.6, col, 8);
  b.tube([-24, 70, 0], [34, 76, 0], 1.8, col, 8);
  b.tube([-14, 33, 0], [34, 72, 0], 2, col, 8);
  b.tube([48, 33, 0], [36, 90, 0], 1.8, col, 8);
  b.tube([36, 90, -22], [36, 90, 22], 1.4, C.dark, 8);
  for (const z of [-22, 22]) b.capsule([36, 90, z], [34, 90, z * 1.2], 2, C.dark);
  b.tube([-24, 74, 0], [-26, 82, 0], 1.3, C.metal, 6);
  b.sph(-28, 84, 0, 9, C.dark, 2.6, 5, 12, 6);
  b.cyl(-14, 0, 30, 36, 7, C.greyD, 14);
  if (rng() < 0.5) { b.box(36, 72, -12, 56, 74, 12, C.metal); b.box(38, 74, -10, 54, 90, 10, pick(rng, [C.woodL, C.card])); }
  return {};
});

def('cleaningCart', (b, rng) => {
  b.box(-38, 10, -22, 38, 12, 22, C.greyD);
  b.box(-38, 60, -22, 0, 62, 22, C.greyD);
  for (const x of [-36, -2]) for (const z of [-20, 20]) b.tube([x, 10, z], [x, 62, z], 1.2, C.greyD, 6);
  b.tube([-36, 62, -20], [-36, 95, -20], 1.2, C.greyD, 6); b.tube([-36, 62, 20], [-36, 95, 20], 1.2, C.greyD, 6);
  b.tube([-36, 95, -20], [-36, 95, 20], 1.4, C.greyD, 6);
  for (const x of [-34, 34]) for (const z of [-19, 19]) b.sph(x, 5, z, 5, C.dark, 5, 2, 10, 5);
  b.at(18, 12, 0).lathe('bucket', [0, 0, 14, 0, 17, 26, 0, 26], C.yellow, 18).cyl(0, 0, 25, 25.5, 15.5, C.sky, 16).pop();
  b.tube([20, 30, 0], [6, 140, -4], 1.3, C.woodL, 6);
  b.sph(20, 32, 0, 7, C.white, 5, 7, 10, 6);
  for (let i = 0; i < 3; i++) {
    const col = pick(rng, [C.lime, C.sky, C.pink, C.orange]);
    b.at(-28 + i * 11, 62, 0).lathe('spray', [0, 0, 4, 0, 4, 18, 1.5, 21, 0, 21], col, 12).box(-1, 21, -1, 1, 25, 5, C.white).pop();
  }
  b.sph(-20, 32, 0, 15, C.dark, 20, 14, 12, 8);
  return { solids: [[-40, 0, -24, 40, 140, 24]] };
});

def('wetFloorSign', (b) => {
  for (const s of [-1, 1]) {
    b.push(new M4().makeTranslation(0, 0, s * 9).multiply(new M4().makeRotationX(s * 0.24)));
    b.box(-15, 0, -0.8, 15, 58, 0.8, C.yellow);
    b.box(-11, 22, s * 0.8, 11, 24, s * 1.1, C.ink);
    b.shape('tri', SHAPES.TRI, 0, 30, 9, 16, s > 0 ? 0.8 : -1.1, s > 0 ? 1.1 : -0.8, C.ink);
    b.shape('tri', SHAPES.TRI, 0, 32, 6.5, 11.5, s > 0 ? 1.1 : -1.4, s > 0 ? 1.4 : -1.1, C.yellow);
    b.pop();
  }
  b.box(-15, 58, -2, 15, 62, 2, C.yellow);
  return {};
});

def('stepLadder', (b, rng) => {
  const col = pick(rng, [C.metal, C.orange, C.yellow]);
  for (const x of [-20, 20]) { b.tube([x, 0, 22], [x, 120, 2], 1.8, col, 6); b.tube([x, 0, -22], [x, 120, -2], 1.8, col, 6); }
  for (let i = 0; i < 4; i++) { const t = 0.2 + i * 0.22, z = 22 - 20 * t; b.box(-20, 120 * t - 1, z - 5, 20, 120 * t + 1, z + 5, tint(col, -0.1)); }
  b.box(-22, 120, -8, 22, 124, 8, C.dark);
  return { tops: [[-20, 20, -7, 7, 124, 0.3]] };
});

def('stackedChairs', (b, rng) => {
  const col = pick(rng, [C.red, C.orange, C.teal, C.blue, C.white]);
  for (const [x, z] of [[-18, -18], [18, -18], [-18, 18], [18, 18]]) b.tube([x, 0, z], [x * 1.05, 44, z * 1.05], 1.4, C.greyD, 6);
  for (let i = 0; i < 5; i++) {
    const y = 44 + i * 7;
    b.box(-21, y, -21, 21, y + 3, 21, col);
    b.box(-20, y + 3, -22 - i * 0.5, 20, y + 38, -19 - i * 0.5, col);
  }
  return {};
});

def('boxStack', (b, rng) => {
  let y = 0;
  const n = 1 + Math.floor(rng() * 3);
  let tops = [];
  for (let i = 0; i < n; i++) {
    const w = rr(rng, 40, 55) - i * 5, d = rr(rng, 35, 45) - i * 4, h = rr(rng, 25, 40);
    b.at(rr(rng, -3, 3), y, rr(rng, -3, 3), rr(rng, -0.15, 0.15));
    b.box(-w / 2, 0, -d / 2, w / 2, h, d / 2, i % 2 ? C.cardD : C.card);
    b.box(-w / 2 - 0.2, h - 0.1, -3, w / 2 + 0.2, h + 0.2, 3, C.cardD);
    if (rng() < 0.6) b.box(-w / 4, h * 0.35, d / 2, w / 4, h * 0.7, d / 2 + 0.3, pick(rng, [C.paper, C.white]));
    if (rng() < 0.4) b.box(w / 4 - 3, h * 0.5, d / 2, w / 4 + 6, h * 0.8, d / 2 + 0.3, C.red);
    b.pop();
    y += h;
    tops = [[-w / 2 + 6, w / 2 - 6, -d / 2 + 6, d / 2 - 6, y + 0.2, 0.5]];
  }
  return { tops: n === 1 ? tops : [] };
});

def('standingFan', (b, rng) => {
  const col = pick(rng, [C.white, C.sky, C.mint, C.dark]);
  b.cyl(0, 0, 0, 3, 18, col, 20);
  b.tube([0, 3, 0], [0, 110, 0], 1.6, C.metal, 8);
  b.sph(0, 118, -5, 6, col, 6, 7, 12, 8);
  b.push(new M4().makeTranslation(0, 118, 2).multiply(new M4().makeRotationX(-0.15)));
  b.ring(0, 0, 0, 22, 0.8, C.greyL, 28); b.ring(0, 0, -3, 22, 0.6, C.greyL, 28);
  for (let i = 0; i < 4; i++) b.tube([0, 0, 0.5], [Math.cos(i * P / 2) * 22, Math.sin(i * P / 2) * 22, 0.5], 0.4, C.greyL, 4);
  for (let i = 0; i < 3; i++) { b.push(new M4().makeRotationZ(i * P * 2 / 3 + 0.4)); b.sph(10, 0, -1.5, 9, tint(col, -0.12), 5, 0.5, 12, 5); b.pop(); }
  b.sph(0, 0, 0.6, 3, col, 3, 1.5, 10, 6);
  b.pop();
  return {};
});

def('pingPong', (b, rng) => {
  b.box(-137, 72, -76, 137, 76, 76, C.blue);
  b.box(-137, 76, -0.6, 137, 76.2, 0.6, C.white);
  b.box(-1, 76, -76, 1, 76.2, 76, C.white);
  for (const x of [-120, 120]) for (const z of [-60, 60]) b.box(x - 3, 0, z - 3, x + 3, 72, z + 3, C.greyD);
  b.box(-1, 76, -80, 1, 92, 80, C.white);
  for (const z of [-80, 80]) b.box(-2, 70, z - 1, 2, 93, z + 1, C.dark);
  b.at(60, 76, 30, 0.6).cyl(0, 0, 0, 1, 8, C.red, 16).box(-1.5, 0, 7, 1.5, 1, 18, C.woodD).pop();
  b.at(-70, 76, -20, 2).cyl(0, 0, 0, 1, 8, C.dark, 16).box(-1.5, 0, 7, 1.5, 1, 18, C.woodD).pop();
  b.sph(20, 77.5, -10, 1.6, pick(rng, [C.white, C.orange]), 1.6, 1.6, 8, 6);
  return { tops: [[-130, -10, -70, 70, 76, 0.4], [10, 130, -70, 70, 76, 0.4]], solids: [[-137, 0, -80, 137, 93, 80]] };
});

def('arcade', (b, rng) => {
  const col = pick(rng, [C.purple, C.red, C.blue, C.dark]);
  b.profile('arcade', [-35, 0, 35, 0, 35, 88, 18, 100, 28, 150, 35, 160, 35, 185, -35, 185], -32, 32, col);
  b.box(-27, 100, 18, 27, 106, 33, C.greyD);
  for (let i = 0; i < 4; i++) b.cyl(-10 + i * 7, 26, 106, 107.5, 2, pick(rng, [C.red, C.yellow, C.blue, C.green]), 10);
  b.tube([-20, 106, 25], [-20, 114, 25], 0.8, C.dark, 6); b.sph(-20, 115, 25, 2.2, C.red, 2.2, 2.2, 8, 6);
  b.push(new M4().makeTranslation(0, 106, 18).multiply(new M4().makeRotationX(-0.2)));
  b.box(-28, 2, 0, 28, 48, 0.5, C.ink);
  b.box(-24, 6, 0.5, 24, 44, 0.8, C.navy);
  for (let i = 0; i < 5; i++) b.shape('star', SHAPES.STAR, rr(rng, -18, 18), rr(rng, 12, 40), 2.5, 2.5, 0.8, 1, pick(rng, [C.yellow, C.pink, C.lime]));
  b.pop();
  b.box(-31, 162, 35, 31, 182, 36, pick(rng, [C.yellow, C.orange, C.pink]));
  b.box(-20, 168, 36, 20, 176, 36.3, C.red);
  b.box(-12, 20, 32, 12, 40, 33, C.ink);
  b.box(-4, 28, 33, 4, 31, 33.4, C.orange);
  return { solids: [[-35, 0, -32, 35, 185, 36]] };
});

// Cute sleepy dog on a cushion.
def('dogBed', (b, rng) => {
  const bed = pick(rng, [C.red, C.blue, C.purple, C.teal]);
  b.lathe('dbed', [0, 0, 36, 0, 38, 5, 36, 12, 30, 12, 29, 6, 0, 6], bed, 28);
  b.cyl(0, 0, 5.5, 7, 30, tint(bed, 0.4), 24);
  const col = pick(rng, [C.tan, C.brown, C.white, C.wood, C.orange]), dk = tint(col, -0.3), lt = tint(col, 0.45);
  b.sph(-4, 15, 0, 20, col, 9, 15, 18, 10);
  b.sph(14, 15, 6, 11, col, 9.5, 10, 18, 12);
  b.sph(21, 12, 11, 5.5, lt, 4, 4.5, 12, 8);
  b.sph(25.5, 13.5, 13, 1.6, C.ink, 1.3, 1.2, 8, 5);
  for (const s of [-1, 1]) {
    b.arc(14 + s * 4 + 3, 17, 15.2, 1.6, 0.3, C.ink, 2.4, P / 2 - 1.2);
    b.sph(10 + s * 0.5, 17, 6 + s * 10, 4, dk, 9, 2.5, 10, 6);
    b.capsule([18, 8, s * 9 + 4], [28, 7, s * 8 + 6], 3.2, col);
  }
  b.curve('dogTail', [[-22, 14, 0], [-28, 12, 6], [-26, 10, 14]], 2.6, col, 10);
  b.sph(-26, 10, 14, 2.6, col, 2.6, 2.6, 8, 6);
  if (rng() < 0.6) b.sph(-24, 9, -16, 4.5, pick(rng, [C.lime, C.red, C.yellow]), 4.5, 4.5, 12, 8);
  return {};
});

def('magazineRack', (b, rng) => {
  b.box(-30, 0, -15, 30, 4, 15, C.woodD);
  for (const x of [-30, 30]) b.box(x - 1.5, 0, -15, x + 1.5, 100, 15, C.woodD);
  for (let r = 0; r < 3; r++) {
    const y = 20 + r * 28;
    b.box(-30, y, 5 - r * 7, 30, y + 2, 12 - r * 7, C.woodD);
    for (let i = 0; i < 3; i++) b.at(-19 + i * 19, y + 2, 9 - r * 7).rot(-0.2, 0, 0).box(-8, 0, -0.6, 8, 22, 0.6, pick(rng, BRIGHT)).box(-6, 12, 0.6, 6, 19, 0.8, C.white).pop().pop();
  }
  return { solids: [[-31, 0, -15, 31, 100, 15]] };
});

def('statue', (b, rng) => {
  const stone = pick(rng, [C.greyL, C.white, C.yellow]);
  b.box(-22, 0, -22, 22, 90, 22, C.dark);
  b.box(-24, 90, -24, 24, 94, 24, C.greyD);
  b.box(-24, 0, -24, 24, 6, 24, C.greyD);
  b.sph(0, 108, 0, 16, stone, 13, 12, 18, 10);
  b.sph(0, 134, 2, 15, stone, 14, 13, 20, 14);
  for (const s of [-1, 1]) { b.sph(s * 11, 146, -1, 6, stone, 6, 3.5, 12, 8); b.sph(s * 5.5, 136, 14.2, 1.6, tint(stone, -0.4), 2, 0.8, 8, 5); }
  b.sph(0, 129, 14, 6, tint(stone, 0.2), 4.5, 3, 12, 8);
  b.sph(0, 131, 17, 1.6, tint(stone, -0.4), 1.2, 1, 8, 5);
  b.box(-12, 60, 22, 12, 72, 22.4, C.yellow);
  return {};
});

def('golfBag', (b, rng) => {
  const col = pick(rng, [C.red, C.navy, C.white, C.green]);
  b.at(0, 0, 0).rot(0, 0, 0.12);
  b.cyl(0, 0, 0, 80, 11, col, 16);
  b.cyl(0, 0, 0, 10, 11.4, C.dark, 16); b.cyl(0, 0, 70, 80, 11.6, C.dark, 16);
  for (let i = 0; i < 4; i++) { const a = i * 1.6; b.tube([Math.cos(a) * 5, 80, Math.sin(a) * 5], [Math.cos(a) * 7, 102, Math.sin(a) * 7], 0.7, C.metal, 6); b.sph(Math.cos(a) * 7, 104, Math.sin(a) * 7, 3, i % 2 ? C.dark : C.metal, 2, 4, 8, 5); }
  b.box(-4, 30, 10.5, 4, 55, 12.5, tint(col, -0.2));
  b.pop().pop();
  return { solids: [[-14, 0, -14, 22, 108, 14]] };
});

def('globeStand', (b) => {
  for (let i = 0; i < 3; i++) { const a = i * P * 2 / 3; b.tube([0, 30, 0], [Math.cos(a) * 26, 0, Math.sin(a) * 26], 2.2, C.woodD, 6); }
  b.ringFlat(0, 50, 0, 33, 2, C.woodD, 28);
  b.tube([0, 30, 0], [0, 50, 0], 2, C.woodD, 6);
  b.sph(0, 62, 0, 28, C.sky, 28, 28, 24, 16);
  for (const [a, e, s] of [[0.4, 0.4, 13], [2.2, -0.2, 11], [3.6, 0.6, 9], [5, -0.5, 10], [1.2, -0.7, 8]]) b.sph(Math.cos(a) * Math.cos(e) * 24, 62 + Math.sin(e) * 24, Math.sin(a) * Math.cos(e) * 24, s, C.lime, s * 0.8, s, 12, 8);
  b.push(new M4().makeTranslation(0, 62, 0).multiply(new M4().makeRotationZ(0.35)));
  b.arc(0, 0, 0, 31, 1.2, C.yellow, P * 1.3, -P / 2 - P * 0.65);
  b.pop();
  return {};
});

def('grandfatherClock', (b) => {
  b.box(-25, 0, -16, 25, 20, 16, C.woodD);
  b.box(-20, 20, -13, 20, 150, 13, C.wood);
  b.box(-12, 40, 13, 12, 125, 14, C.glass);
  b.tube([0, 125, 14.5], [3, 60, 14.5], 0.6, C.yellow, 6);
  b.cyl(3, 14.6, 52, 60, 6, C.yellow, 16);
  b.box(-26, 150, -17, 26, 205, 17, C.woodD);
  b.push(new M4().makeTranslation(0, 178, 17).multiply(new M4().makeRotationX(P / 2)));
  b.cyl(0, 0, 0, 1, 18, C.yellow, 24); b.cyl(0, 0, 1, 1.3, 15.5, C.cream, 24);
  b.pop();
  b.box(-0.8, 176, 18.3, 0.8, 190, 18.7, C.ink);
  b.push(new M4().makeTranslation(0, 178, 18.7).multiply(new M4().makeRotationZ(-2))); b.box(-0.8, 0, 0, 0.8, 10, 0.4, C.ink); b.pop();
  b.profile('clockTop', [-28, 205, 28, 205, 18, 218, 0, 224, -18, 218], -18, 18, C.woodD);
  return {};
});

def('sideTable', (b, rng) => {
  const col = pick(rng, [C.white, C.wood, C.yellow, C.teal]);
  b.cyl(0, 0, 50, 54, 26, col, 22);
  b.cyl(0, 0, 0, 50, 3, C.greyD, 10);
  b.cyl(0, 0, 0, 2, 18, C.greyD, 16);
  return { tops: [[-17, 17, -17, 17, 54, 1]], solids: [[-26, 0, -26, 26, 54, 26]] };
});

def('tableLamp', (b, rng) => {
  b.lathe('tlamp', [0, 0, 6, 0, 8, 8, 5, 22, 2, 24, 0, 24], pick(rng, [C.teal, C.yellow, C.white, C.pink, C.orange]), 18);
  b.tube([0, 24, 0], [0, 30, 0], 0.6, C.metal, 6);
  b.cone(0, 0, 28, 46, 15, 9, pick(rng, [C.cream, C.butter, C.white, C.peach]), 20);
  return { solids: [[-15, 0, -15, 15, 46, 15]] };
});

// ================================================================= plants
def('plantMonstera', (b, rng) => {
  b.lathe('mpot', [0, 0, 15, 0, 19, 40, 20, 40, 20, 44, 0, 44], pick(rng, [C.white, C.slate, C.teal, C.yellow, C.pink]), 20);
  b.cyl(0, 0, 43, 44, 18.5, C.brown, 18);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, lean = rr(rng, 0.3, 0.9), len = rr(rng, 40, 75);
    const tip = [Math.cos(a) * len * lean, 44 + len, Math.sin(a) * len * lean];
    b.tube([0, 44, 0], tip, 1, C.leafD, 5);
    b.push(new M4().makeTranslation(...tip).multiply(new M4().makeRotationY(-a)).multiply(new M4().makeRotationZ(0.5 + lean * 0.6)));
    b.sph(0, 0, 0, 16, i % 2 ? C.leaf : C.leafD, 2, 12, 12, 6);
    b.pop();
  }
  return { solids: [[-22, 0, -22, 22, 130, 22]] };
});

def('plantSnake', (b, rng) => {
  b.lathe('spot', [0, 0, 13, 0, 13, 32, 14, 32, 14, 35, 0, 35], pick(rng, [C.white, C.dark, C.orange, C.teal]), 4);
  b.cyl(0, 0, 34, 35, 12, C.brown, 12);
  for (let i = 0; i < 9; i++) {
    const x = rr(rng, -8, 8), z = rr(rng, -8, 8), h = rr(rng, 45, 85);
    b.at(x, 35, z, rr(rng, 0, P)).rot(rr(rng, -0.15, 0.15), 0, rr(rng, -0.15, 0.15));
    b.sph(0, h / 2, 0, 3.6, i % 2 ? C.leafD : C.green, h / 2, 1, 8, 6);
    b.box(-3.4, h * 0.3, -1.05, 3.4, h * 0.34, 1.05, C.yellow);
    b.pop().pop();
  }
  return { solids: [[-15, 0, -15, 15, 120, 15]] };
});

def('plantPalm', (b, rng) => {
  b.lathe('ppot', [0, 0, 16, 0, 20, 36, 0, 36], pick(rng, [C.woodL, C.white, C.orange]), 20);
  b.cyl(0, 0, 35, 36, 19.5, C.brown, 18);
  for (const [dx, h] of [[-5, 120], [6, 150], [0, 95]]) {
    b.curve('palmT' + h, [[dx, 36, 0], [dx * 1.5, 36 + h * 0.5, 2], [dx * 2.5, 36 + h, 0]], 2.4, C.woodD, 8);
    for (let i = 0; i < 6; i++) {
      const a = i * P / 3 + h;
      b.push(new M4().makeTranslation(dx * 2.5, 36 + h, 0).multiply(new M4().makeRotationY(a)).multiply(new M4().makeRotationZ(-0.5)));
      b.sph(18, 0, 0, 20, i % 2 ? C.leaf : C.leafD, 1.2, 4.5, 12, 5);
      b.pop();
    }
  }
  void rng;
  return { solids: [[-24, 0, -24, 24, 200, 24]] };
});

def('cactusBig', (b, rng) => {
  b.lathe('cpot', [0, 0, 14, 0, 17, 30, 18, 30, 18, 34, 0, 34], pick(rng, [C.orange, C.white, C.pink]), 20);
  b.cyl(0, 0, 33, 34, 16.5, C.tan, 18);
  b.capsule([0, 34, 0], [0, 120, 0], 9, C.green);
  b.capsule([6, 70, 0], [22, 72, 0], 5, C.green); b.capsule([22, 72, 0], [22, 100, 0], 5, C.green);
  b.capsule([-6, 60, 2], [-19, 62, 2], 4.5, C.green); b.capsule([-19, 62, 2], [-19, 84, 2], 4.5, C.green);
  b.sph(0, 129, 0, 3.6, C.pink, 2.4, 3.6, 10, 6);
  return { solids: [[-24, 0, -18, 28, 132, 18]] };
});

def('planterBox', (b, rng, o = {}) => {
  const w = o.w || 150;
  b.box(-w / 2, 0, -18, w / 2, 45, 18, pick(rng, [C.white, C.slate, C.woodD, C.teal]));
  b.box(-w / 2 + 2, 45, -16, w / 2 - 2, 45.5, 16, C.brown);
  const n = Math.round(w / 16);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + 8 + i * (w - 16) / (n - 1), h = rr(rng, 16, 32);
    b.sph(x, 45 + h * 0.6, rr(rng, -6, 6), rr(rng, 8, 11), i % 2 ? C.leaf : C.leafD, h * 0.6, rr(rng, 8, 11), 12, 8);
    if (rng() < 0.3) b.sph(x + 3, 45 + h * 1.1, 4, 2.6, pick(rng, [C.pink, C.yellow, C.red, C.white]), 2.6, 2.6, 8, 6);
  }
  return { solids: [[-w / 2, 0, -18, w / 2, 80, 18]] };
});

// Umbrella stand, full of umbrellas.
def('umbrellaStand', (b, rng) => {
  b.lathe('ustand', [0, 0, 14, 0, 15, 50, 0, 50], pick(rng, [C.dark, C.teal, C.red, C.metal]), 20);
  b.ringFlat(0, 50, 0, 14.5, 1.2, C.greyD, 20);
  const n = 5 + Math.floor(rng() * 3);
  for (let i = 0; i < n; i++) {
    const a = i * P * 2 / n + rr(rng, -0.2, 0.2), r = i ? 7.5 : 0, col = pick(rng, BRIGHT.concat([C.navy, C.dark]));
    const x = Math.cos(a) * r, z = Math.sin(a) * r, h = rr(rng, 92, 112), lean = 1.9;
    const tip = [x * lean, h, z * lean], mid = [x * 1.45, h - 26, z * 1.45];
    b.tube([x, 18, z], mid, 5.6, col, 8, 1.6);
    b.at(x * 1.25, h - 45, z * 1.25, -a).ringFlat(0, 0, 0, 3.8, 0.8, tint(col, -0.25), 10).pop();
    b.tube(mid, tip, 0.8, C.metal, 6);
    b.push(new M4().makeTranslation(...tip).multiply(new M4().makeRotationY(-a)));
    b.arc(3.4, 0, 0, 3.4, 1.2, pick(rng, [C.dark, C.woodD, C.red, C.brown]), P, 0);
    b.capsule([6.8, 0, 0], [6.8, -2.5, 0], 1.2, C.dark);
    b.pop();
  }
  return { solids: [[-24, 0, -24, 24, 118, 24]] };
});

// Coat stand with coats, a hat and a scarf.
def('coatRack', (b, rng) => {
  b.cyl(0, 0, 0, 3, 22, C.dark, 18);
  b.cyl(0, 0, 3, 175, 2.4, C.woodD, 10);
  b.sph(0, 177, 0, 4, C.woodD);
  for (let i = 0; i < 4; i++) { const a = i * P / 2 + 0.4; b.capsule([0, 158, 0], [Math.sin(a) * 15, 168, Math.cos(a) * 15], 1.4, C.woodD); }
  const n = 1 + Math.floor(rng() * 3);
  for (let i = 0; i < n; i++) {
    const a = i * P / 2 + 0.4, col = pick(rng, [C.red, C.navy, C.tan, C.green, C.orange, C.purple, C.brown]);
    const x = Math.sin(a) * 13, z = Math.cos(a) * 13;
    b.at(x, 0, z, a);
    b.lathe('coat', [0, 70, 15, 70, 13, 120, 7, 155, 3, 160, 0, 160], col, 14);
    b.capsule([-9, 145, 0], [-12, 105, 2], 3.4, col); b.capsule([9, 145, 0], [12, 105, 2], 3.4, col);
    b.box(-1, 85, 12, 1, 140, 14, tint(col, -0.25));
    b.pop();
  }
  if (rng() < 0.6) { const col = pick(rng, [C.dark, C.brown, C.red, C.tan]); b.cyl(-4, -10, 176, 177.5, 14, col, 20); b.cyl(-4, -10, 177, 188, 9, col, 18); b.cyl(-4, -10, 177.5, 180, 9.2, C.ink, 18); }
  if (rng() < 0.6) b.curve('scarf', [[-12, 166, 8], [-15, 140, 10], [-13, 118, 12]], 3, pick(rng, [C.red, C.yellow, C.pink, C.teal]), 10);
  if (rng() < 0.4) b.at(12, 120, -6, 1).box(-10, 0, -4, 10, 22, 4, pick(rng, [C.tan, C.dark, C.red])).arc(0, 22, 0, 6, 0.6, C.dark, P, 0).pop();
  return { tops: [], solids: [[-24, 0, -24, 24, 190, 24]] };
});

// ================================================================= wall things (back on the wall at z = 0)
def('certificate', (b, rng) => {
  b.box(-18, 0, 0, 18, 26, 1.5, pick(rng, [C.woodD, C.dark, C.yellow]));
  b.box(-16, 2, 1.5, 16, 24, 1.8, C.cream);
  for (let i = 0; i < 4; i++) b.box(-11, 18 - i * 3.5, 1.8, 11 - (i % 2) * 5, 19 - i * 3.5, 1.9, i ? C.greyD : C.navy);
  b.shape('star', SHAPES.STAR, 10, 6, 3, 3, 1.8, 2, C.yellow);
  return {};
});

def('wallCalendar', (b, rng) => {
  b.box(-15, 0, 0, 15, 22, 0.6, C.paper);
  b.box(-15, 22, 0, 15, 42, 0.6, C.paper);
  picture(b, rng, -14, 23, 28, 18, 0.6);
  b.box(-14, 17, 0.6, 14, 20.5, 0.7, pick(rng, [C.red, C.blue, C.green]));
  for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) b.box(-13 + c * 3.8, 2 + r * 3, 0.6, -11 + c * 3.8, 3.6 + r * 3, 0.7, rng() < 0.08 ? C.red : C.greyL);
  b.cyl(0, 0.3, 42, 44, 0.8, C.greyD, 6);
  return {};
});

def('worldMap', (b, rng, o = {}) => {
  const w = o.w || 120, h = w * 0.6;
  b.box(-w / 2, 0, 0, w / 2, h, 1.5, C.woodD);
  b.box(-w / 2 + 3, 3, 1.5, w / 2 - 3, h - 3, 1.8, C.sky);
  const land = [[-0.3, 0.65, 0.16, 0.18], [-0.22, 0.32, 0.08, 0.17], [0.03, 0.62, 0.09, 0.1], [0.06, 0.38, 0.09, 0.16], [0.28, 0.6, 0.18, 0.16], [0.33, 0.25, 0.07, 0.06]];
  for (const [x, y, rx, ry] of land) b.sph(x * w, y * h, 1.8, rx * w, C.lime, ry * h, 0.3, 14, 6);
  for (let i = 0; i < 5; i++) b.sph(rr(rng, -0.35, 0.4) * w, rr(rng, 0.25, 0.7) * h, 2.2, 1.3, pick(rng, [C.red, C.yellow, C.blue]), 1.3, 1.3, 8, 5);
  return {};
});

def('firstAid', (b) => {
  b.box(-17, 0, 0, 17, 28, 11, C.white);
  b.box(-16, 1, 11, 16, 27, 12, C.green);
  b.box(-2.5, 6, 12, 2.5, 22, 12.4, C.white); b.box(-8, 11.5, 12, 8, 16.5, 12.4, C.white);
  return {};
});

def('lightSwitch', (b, rng) => {
  b.box(-4, 0, 0, 4, 8, 0.8, C.white);
  b.box(-1, 2.5, 0.8, 1, 5.5, 1.6, C.greyL);
  if (rng() < 0.6) { b.box(6, -30, 0, 18, -22, 0.8, C.white); b.cyl(10, 1, -26.8, -25.2, 0.8, C.greyD, 6); b.box(13.5, -27, 0.8, 14.5, -25, 1, C.greyD); }
  return {};
});

def('thermostat', (b) => {
  b.box(-6, 0, 0, 6, 10, 2, C.white);
  b.box(-4.5, 4, 2, 4.5, 8.5, 2.2, C.mint);
  b.box(-3, 5.5, 2.2, 1, 7, 2.3, C.ink);
  b.cyl(-2, 2.2, 1.6, 2.6, 0.8, C.greyD, 8);
  return {};
});

def('coatHooks', (b, rng, o = {}) => {
  const w = o.w || 110, n = Math.round(w / 22);
  b.box(-w / 2, 0, 0, w / 2, 10, 2.5, C.woodD);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + 11 + i * (w - 22) / Math.max(1, n - 1);
    b.capsule([x, 5, 2.5], [x, 8, 9], 0.9, C.metal);
    const k = rng();
    if (k < 0.4) {
      const col = pick(rng, [C.red, C.navy, C.tan, C.green, C.orange, C.purple]);
      b.at(x, -95, 8).lathe('coatH', [0, 0, 13, 0, 12, 50, 7, 90, 2, 104, 0, 104], col, 14).box(-1, 15, 11, 1, 80, 13, tint(col, -0.25)).pop();
    } else if (k < 0.6) b.at(x, -30, 8).box(-11, 0, -5, 11, 26, 5, pick(rng, BRIGHT)).arc(0, 26, 0, 5, 0.6, C.dark, P, 0).pop();
    else if (k < 0.75) b.at(x, -20, 8).curve('hscarf', [[0, 28, 0], [-3, 10, 2], [2, -20, 3]], 2.6, pick(rng, BRIGHT), 8).pop();
  }
  return {};
});

def('photoWall', (b, rng, o = {}) => {
  const n = o.n || 5;
  for (let i = 0; i < n; i++) {
    const w = rr(rng, 16, 30), h = rr(rng, 14, 26), x = (i - (n - 1) / 2) * 28 + rr(rng, -3, 3), y = (i % 2) * 22 + rr(rng, -2, 2);
    b.box(x - w / 2, y, 0, x + w / 2, y + h, 1.4, pick(rng, [C.woodD, C.white, C.dark, C.yellow, C.pink]));
    picture(b, rng, x - w / 2 + 2, y + 2, w - 4, h - 4, 1.4);
  }
  return {};
});

def('dartboard', (b, rng) => {
  b.push(new M4().makeTranslation(0, 22, 0).multiply(new M4().makeRotationX(P / 2)));
  b.cyl(0, 0, 0, 3, 22, C.dark, 28);
  [[18, C.green], [14, C.cream], [10, C.red], [6, C.cream], [2.5, C.green]].forEach(([r, col], i) => b.cyl(0, 0, 3, 3.2 + i * 0.1, r, col, 24));
  b.pop();
  for (let i = 0; i < 3; i++) { const x = rr(rng, -10, 10), y = 22 + rr(rng, -10, 10); b.tube([x, y, 3], [x + 1, y + 1, 10], 0.5, C.metal, 6); b.shape('tri', SHAPES.TRI, x + 1, y + 1, 1.6, 2.4, 10, 10.3, pick(rng, [C.yellow, C.blue])); }
  return {};
});

def('menuBoard', (b, rng) => {
  b.box(-40, 0, 0, 40, 60, 2, C.woodD);
  b.box(-36, 4, 2, 36, 56, 2.3, C.ink);
  b.box(-20, 46, 2.3, 20, 50, 2.5, C.yellow);
  for (let i = 0; i < 6; i++) { b.box(-30, 38 - i * 6, 2.3, rr(rng, -5, 15), 40 - i * 6, 2.4, C.white); b.box(22, 38 - i * 6, 2.3, 30, 40 - i * 6, 2.4, pick(rng, [C.pink, C.lime, C.sky])); }
  return {};
});

def('plateShelf', (b, rng) => {
  b.box(-60, 0, 0, 60, 3, 24, C.woodL);
  for (const x of [-48, 48]) b.box(x - 1.5, -14, 0, x + 1.5, 0, 20, C.woodD);
  for (let i = 0; i < 5; i++) {
    b.push(new M4().makeTranslation(-50 + i * 9, 13, 8).multiply(new M4().makeRotationX(P / 2 - 0.25)));
    b.cyl(0, 0, -0.5, 0.5, 10, pick(rng, [C.white, C.sky, C.butter, C.rose, C.teal]), 20); b.pop();
  }
  b.at(22, 3, 12).sph(0, 8, 0, 8, pick(rng, [C.red, C.teal, C.yellow]), 7, 8, 14, 10).capsule([7, 7, 0], [13, 13, 0], 1.6, C.cream).sph(0, 15.5, 0, 2, C.dark, 1.5, 2, 8, 5).pop();
  for (let i = 0; i < 3; i++) b.at(42 + i * 6, 3, 12).box(-2.5, 0, -2.5, 2.5, 10, 2.5, pick(rng, [C.red, C.green, C.yellow])).box(-2.6, 10, -2.6, 2.6, 12, 2.6, C.dark).pop();
  return {};
});

def('acUnit', (b) => {
  b.box(-45, 0, 0, 45, 30, 20, C.white);
  b.box(-43, 2, 20, 43, 8, 20.5, C.greyL);
  for (let i = 0; i < 4; i++) b.box(-40, 3 + i * 1.3, 20, 40, 3.6 + i * 1.3, 20.8, C.greyD);
  b.box(28, 20, 20, 34, 23, 20.4, C.lime);
  return {};
});

def('projectorScreen', (b, rng, o = {}) => {
  const w = o.w || 180;
  b.cyl(0, 0, 0, 1, 1, C.white, 4);
  b.push(new M4().makeTranslation(0, 0, 6).multiply(new M4().makeRotationZ(P / 2)));
  b.cyl(0, 0, -w / 2 - 4, w / 2 + 4, 6, C.greyL, 14);
  b.pop();
  b.box(-w / 2, -110, 6, w / 2, 0, 6.6, C.white);
  b.box(-w / 2, -113, 5.6, w / 2, -110, 7, C.greyD);
  for (let i = 0; i < 5; i++) { const h = rr(rng, 20, 75); b.box(-60 + i * 25, -100, 6.6, -45 + i * 25, -100 + h, 6.8, pick(rng, BRIGHT)); }
  b.box(-70, -100, 6.6, 70, -98.5, 6.9, C.ink);
  return {};
});

def('logoSign', (b, rng) => {
  b.box(-80, 0, 0, 80, 46, 3, C.navy);
  b.shape('star', SHAPES.STAR, -55, 23, 15, 15, 3, 6, C.yellow);
  for (let i = 0; i < 4; i++) b.box(-30 + i * 25, 12, 3, -12 + i * 25, 34, 6, pick(rng, [C.white, C.sky]));
  b.box(-30, 6, 3, 70, 8, 5, C.yellow);
  return {};
});

def('hangingPlant', (b, rng) => {
  b.capsule([0, 40, 0], [0, 40, 14], 0.8, C.greyD);
  for (let i = 0; i < 3; i++) { const a = i * P * 2 / 3; b.tube([0, 40, 14], [Math.cos(a) * 9, 10, 14 + Math.sin(a) * 9], 0.25, C.tan, 4); }
  b.at(0, 0, 14).lathe('hpot', [0, 0, 5, 0, 10, 10, 0, 10], pick(rng, [C.white, C.orange, C.teal, C.pink]), 16).pop();
  for (let i = 0; i < 6; i++) b.sph(Math.cos(i) * 6, 12, 14 + Math.sin(i) * 6, 3.6, i % 2 ? C.leaf : C.leafD, 2.6, 3.6, 10, 6);
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) b.sph(s * (9 + (k % 2) * 2), 8 - k * 7, 16 + s * 2, 2.2, C.leaf, 1.5, 1, 8, 5);
  b.at(0, 0, 14).curve('hvL', [[-9, 9, 0], [-11, -5, 2], [-9, -20, 1], [-11, -30, 2]], 0.45, C.leafD, 10).curve('hvR', [[9, 9, 0], [11, -5, 2], [9, -20, 1], [11, -30, 2]], 0.45, C.leafD, 10).pop();
  return {};
});

def('airVent', (b) => {
  b.box(-25, 0, 0, 25, 16, 1, C.white);
  for (let i = 0; i < 5; i++) b.box(-22, 2 + i * 2.8, 1, 22, 3.2 + i * 2.8, 1.6, C.greyL);
  return {};
});

def('commsBox', (b, rng) => {
  b.box(-30, 0, 0, 30, 50, 35, C.dark);
  b.box(-28, 2, 35, 28, 48, 36, C.greyD);
  for (let i = 0; i < 2; i++) {
    b.box(-24, 30 - i * 14, 36, 24, 38 - i * 14, 37, C.slate);
    for (let k = 0; k < 10; k++) {
      const col = pick(rng, [C.blue, C.yellow, C.red, C.green, C.orange]);
      b.box(-22 + k * 4.4, 33 - i * 14, 37, -20 + k * 4.4, 35.5 - i * 14, 38, C.greyD);
      b.at(-21 + k * 4.4, 34 - i * 14, 38).curve('cbc' + (k % 3), [[0, 0, 0], [0.5, -6 - (k % 3) * 3, 2], [-2, -20 - (k % 3) * 5, 2], [-1, -34 - (k % 3) * 4, 1]], 0.45, col, 10).pop();
    }
  }
  b.box(-6, 42, 36, 6, 46, 36.4, C.lime);
  return {};
});

def('noticeBoardFull', (b, rng, o = {}) => {
  const w = o.w || 120, h = o.h || 80;
  b.box(-w / 2, 0, 0, w / 2, h, 2, C.woodD);
  b.box(-w / 2 + 4, 4, 2, w / 2 - 4, h - 4, 2.4, C.card);
  const n = Math.floor(w * h / 500);
  for (let i = 0; i < n; i++) {
    const x = rr(rng, -w / 2 + 12, w / 2 - 12), y = rr(rng, 12, h - 12), z = 2.4 + i * 0.05;
    const k = rng();
    if (k < 0.25) { const pw = rr(rng, 14, 20), ph = pw * 0.75; b.box(x - pw / 2 - 1, y - ph / 2 - 1, z, x + pw / 2 + 1, y + ph / 2 + 1, z + 0.2, C.white); picture(b, rng, x - pw / 2, y - ph / 2, pw, ph, z + 0.2); }
    else { const s = rr(rng, 6, 10); b.box(x - s, y - s * 1.2, z, x + s, y + s * 1.2, z + 0.3, pick(rng, [C.paper, C.butter, C.pink, C.sky, C.lime, C.white])); for (let l = 0; l < 3; l++) b.box(x - s * 0.7, y + s * 0.6 - l * s * 0.5, z + 0.3, x + s * 0.5, y + s * 0.7 - l * s * 0.5 + 0.6, z + 0.35, C.greyD); }
    b.sph(x, y + 8, z + 0.6, 1, pick(rng, [C.red, C.blue, C.green, C.yellow]), 1, 1, 6, 4);
  }
  return {};
});

// Desk divider with a busy pin board on both sides: notes, photos and drawings.
def('panel', (b, rng, o = {}) => {
  const w = o.w || 150, h = o.h || 118, col = o.col || pick(rng, [C.teal, C.lilac, C.sky, C.mint, C.peach, C.butter]);
  b.box(-w / 2, 0, -2.5, w / 2, h, 2.5, col);
  b.box(-w / 2 - 1, h, -3, w / 2 + 1, h + 3, 3, C.greyL);
  b.box(-w / 2 - 1, 0, -3, -w / 2 + 2, h, 3, C.greyL);
  b.box(w / 2 - 2, 0, -3, w / 2 + 1, h, 3, C.greyL);
  for (const side of [0, P]) {
    b.at(0, 0, 0, side);
    const n = Math.round(w / 60) + Math.floor(rng() * 3);
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + 14 + (w - 28) * (i + rr(rng, 0.1, 0.9)) / n, y = rr(rng, h * 0.3, h * 0.7), z = 2.5 + (i % 3) * 0.05;
      const k = rng();
      if (k < 0.35) { // photo with a white border
        const pw = rr(rng, 11, 15), ph = pw * 0.75;
        b.at(x, y, z, 0).rot(0, 0, rr(rng, -0.15, 0.15));
        b.box(-pw / 2 - 1, -ph / 2 - 1, 0, pw / 2 + 1, ph / 2 + 1, 0.2, C.white);
        picture(b, rng, -pw / 2, -ph / 2, pw, ph, 0.2);
        b.pop().pop();
      } else if (k < 0.5) { // child's drawing
        b.at(x, y, z, 0).rot(0, 0, rr(rng, -0.1, 0.1));
        b.box(-9, -7, 0, 9, 7, 0.2, C.paper);
        b.sph(5, 3.5, 0.2, 2.4, C.yellow, 2.4, 0.1, 10, 4);
        b.box(-6, -5, 0.2, 0, 0, 0.35, pick(rng, [C.red, C.blue, C.pink]));
        b.shape('tri', SHAPES.TRI, -3, 0, 4, 3.5, 0.2, 0.35, C.brown);
        b.box(-9, -7, 0.2, 9, -5.5, 0.3, C.green);
        b.pop().pop();
      } else { // note
        const s2 = rr(rng, 4.5, 7);
        b.at(x, y, z, 0).rot(0, 0, rr(rng, -0.2, 0.2));
        b.box(-s2, -s2 * 1.1, 0, s2, s2 * 1.1, 0.3, pick(rng, [C.butter, C.paper, C.pink, C.sky, C.lime, C.orange]));
        for (let l = 0; l < 2; l++) b.box(-s2 * 0.6, s2 * 0.3 - l * s2 * 0.5, 0.3, s2 * 0.5, s2 * 0.3 - l * s2 * 0.5 + 0.5, 0.35, C.greyD);
        b.pop().pop();
      }
      b.sph(x, y + 6, z + 0.6, 0.9, pick(rng, [C.red, C.blue, C.green, C.yellow]), 0.9, 0.9, 6, 4);
    }
    b.pop();
  }
  return { tops: [], solids: [[-w / 2 - 1, 0, -3, w / 2 + 1, h + 3, 3]] };
});

// ================================================================= more corridor things
def('mailCart', (b, rng) => {
  b.box(-35, 14, -25, 35, 17, 25, C.greyD);
  b.box(-35, 17, -25, 35, 60, -23, C.greyL); b.box(-35, 17, 23, 35, 60, 25, C.greyL);
  b.box(-35, 17, -25, -33, 60, 25, C.greyL); b.box(33, 17, -25, 35, 60, 25, C.greyL);
  for (const x of [-30, 30]) for (const z of [-20, 20]) b.sph(x, 6, z, 6, C.dark, 6, 2.5, 10, 6);
  b.tube([35, 60, -20], [48, 95, -20], 1.4, C.greyD, 6); b.tube([35, 60, 20], [48, 95, 20], 1.4, C.greyD, 6);
  b.tube([48, 95, -20], [48, 95, 20], 1.6, C.dark, 6);
  for (let i = 0; i < 5; i++) b.at(rr(rng, -22, 22), 17 + (i % 2) * 18, rr(rng, -10, 10), rr(rng, -0.4, 0.4)).box(-11, 0, -8, 11, rr(rng, 10, 20), 8, pick(rng, [C.card, C.cardD, C.paper, C.yellow])).pop();
  b.box(-20, 60, -24, 20, 62, 24, C.paper);
  return {};
});

def('suitcase', (b, rng) => {
  const col = pick(rng, [C.red, C.teal, C.yellow, C.purple, C.blue, C.orange]);
  b.box(-22, 4, -12, 22, 64, 12, col);
  for (const x of [-16, 16]) b.box(x - 1, 4, 12, x + 1, 64, 12.6, tint(col, -0.2));
  b.tube([-8, 64, 0], [-8, 74, 0], 1, C.greyD, 6); b.tube([8, 64, 0], [8, 74, 0], 1, C.greyD, 6); b.tube([-8, 74, 0], [8, 74, 0], 1.4, C.dark, 6);
  for (const x of [-18, 18]) b.sph(x, 2.5, 0, 2.5, C.dark, 2.5, 2.5, 8, 6);
  // holiday stickers
  for (let i = 0; i < 4; i++) {
    const x = rr(rng, -15, 15), y = rr(rng, 12, 56), k = rng();
    if (k < 0.3) b.shape('star', SHAPES.STAR, x, y, 4, 4, 12, 12.4, pick(rng, [C.yellow, C.white]));
    else if (k < 0.6) b.sph(x, y, 12.1, 4.5, pick(rng, PASTEL), 4.5, 0.3, 12, 5);
    else b.box(x - 5, y - 3.5, 12, x + 5, y + 3.5, 12.4, pick(rng, [C.white, C.butter, C.sky]));
  }
  b.box(-20, 50, -12.4, -8, 58, -12, C.white);
  return {};
});

def('easelArt', (b, rng) => {
  for (const [x, z] of [[-25, 8], [25, 8], [0, -28]]) b.tube([x, 0, z], [x * 0.6, 155, z * 0.15], 1.6, C.woodD, 6);
  b.box(-34, 70, 1, 34, 74, 10, C.woodD);
  b.at(0, 74, 4).rot(-0.1, 0, 0);
  b.box(-32, 0, -1.5, 32, 56, 1.5, pick(rng, [C.woodD, C.yellow, C.dark]));
  picture(b, rng, -29, 3, 58, 50, 1.5);
  b.pop().pop();
  return { solids: [[-34, 0, -28, 34, 160, 12]] };
});

def('sculpture', (b, rng) => {
  b.box(-20, 0, -20, 20, 80, 20, C.white);
  b.box(-22, 80, -22, 22, 84, 22, C.greyL);
  const cols = [C.red, C.yellow, C.blue, C.teal, C.pink];
  b.sph(0, 96, 0, 12, pick(rng, cols), 12, 12, 18, 12);
  b.at(0, 104, 0).rot(0.5, 0, 0.3).ring(0, 12, 0, 13, 2.4, pick(rng, cols), 24).pop().pop();
  b.at(6, 108, 4).cone(0, 0, 0, 22, 6, 0.4, pick(rng, cols), 14).pop();
  return {};
});

def('fishBowlStand', (b, rng) => {
  b.cyl(0, 0, 0, 3, 18, C.dark, 20);
  b.tube([0, 3, 0], [0, 85, 0], 2.4, C.metal, 8);
  b.cyl(0, 0, 85, 88, 14, C.dark, 20);
  b.sph(0, 104, 0, 17, tint(C.sky, 0.15), 15, 17, 22, 14);
  b.cyl(0, 0, 112, 113, 12, C.sky, 20);
  b.cyl(0, 0, 88, 92, 12, C.tan, 18);
  for (let i = 0; i < 2; i++) {
    const a = rr(rng, 0, P * 2), col = pick(rng, [C.orange, C.yellow, C.red]);
    b.sph(Math.cos(a) * 15.6, 102 + i * 5, Math.sin(a) * 15.6, 3, col, 2, 1.4, 10, 6);
  }
  b.sph(-4, 96, 15.5, 1.5, C.leafD, 6, 1, 8, 5);
  return {};
});

def('parcelPile', (b, rng) => {
  for (let i = 0; i < 5; i++) {
    const w = rr(rng, 18, 36), d = rr(rng, 14, 30), h = rr(rng, 10, 22), y = i > 2 ? 22 : 0;
    b.at(rr(rng, -22, 22), y, rr(rng, -14, 14), rr(rng, -0.5, 0.5));
    b.box(-w / 2, 0, -d / 2, w / 2, h, d / 2, pick(rng, [C.card, C.cardD, C.yellow, C.paper]));
    b.box(-w / 2 - 0.1, h - 0.1, -1.5, w / 2 + 0.1, h + 0.2, 1.5, pick(rng, [C.red, C.tan, C.blue]));
    b.box(-w / 4, h, -d / 4, w / 6, h + 0.3, d / 6, C.white);
    b.pop();
  }
  return {};
});

// Wall rack of mug hooks (kitchen): mugs hang by their handles.
def('mugHooks', (b, rng, o = {}) => {
  const n = o.n || 6, w = n * 16 + 10;
  b.box(-w / 2, 0, 0, w / 2, 10, 2.5, C.woodL);
  const slots = [];
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + 13 + i * 16;
    b.box(x - 0.6, 3, 2.5, x + 0.6, 4.2, 7, C.metal); b.box(x - 0.6, 4.2, 6, x + 0.6, 6.5, 7, C.metal);
    slots.push([x, -4.5, 6.5, P / 2, 1, 0, P / 2]);
  }
  return { solids: [[-w / 2, -16, 0, w / 2, 10, 14]], slots: { hang_mug: slots } };
});
// Stationery cupboard (open doors): shelves of paper, boxes and files with gaps (surfaces),
// and a row of hooks inside one door where scissors hang.
def('stationeryCupboard', (b, rng) => {
  const w = 110, h = 200, d = 50, col = pick(rng, [C.greyL, C.white, C.woodL]);
  b.box(-w / 2, 0, -d / 2, w / 2, h, -d / 2 + 3, col);
  for (const x of [-w / 2, w / 2]) b.box(x - 1.5, 0, -d / 2, x + 1.5, h, d / 2, col);
  const tops = [];
  for (let r = 0; r < 5; r++) {
    const y = 5 + r * 38;
    b.box(-w / 2, y - 2.5, -d / 2, w / 2, y, d / 2, col);
    let x = -w / 2 + 4;
    const gap = rr(rng, -w / 2 + 10, w / 2 - 40);
    while (x < w / 2 - 10) {
      if (x > gap && x < gap + 28) { x = gap + 28; continue; }
      const k = rng(), bw = rr(rng, 12, 22);
      if (k < 0.4) for (let i = 0; i < 4; i++) b.box(x, y + i * 5, -d / 2 + 6, x + bw, y + i * 5 + 5, d / 2 - 8, i % 2 ? C.white : C.paper); // reams
      else if (k < 0.7) b.box(x, y, -d / 2 + 6, x + bw, y + rr(rng, 15, 30), d / 2 - 8, pick(rng, [C.card, C.blue, C.red, C.green])); // boxes
      else for (let i = 0; i < 4; i++) b.box(x + i * 4, y, -d / 2 + 8, x + i * 4 + 3.5, y + 28, d / 2 - 10, pick(rng, [C.red, C.blue, C.yellow, C.green])); // files
      x += bw + 2;
    }
    tops.push([gap + 2, gap + 26, -d / 2 + 6, d / 2 - 3, y, 1, 'stationery', 1]);
  }
  // open doors
  b.at(-w / 2, 0, d / 2, -2.2).box(0, 2, -1, w / 2, h - 2, 1, tint(col, -0.05)).pop();
  b.at(w / 2, 0, d / 2, 2.2).box(-w / 2, 2, -1, 0, h - 2, 1, tint(col, -0.05)).pop();
  const slots = [];
  for (let i = 0; i < 3; i++) { const z = d / 2 + 14 + i * 13; b.box(w / 2 + 14, 140, z - 0.5, w / 2 + 19, 141, z + 0.5, C.metal); slots.push([w / 2 + 17, 128, z, P / 2, 1, 0, -P / 2]); }
  return { tops, solids: [[-w / 2 - 2, 0, -d / 2, w / 2 + 2, 2, d / 2], [-w / 2 - 2, 0, -d / 2, -w / 2 + 2, h, d / 2], [w / 2 - 2, 0, -d / 2, w / 2 + 2, h, d / 2], [-w / 2, 0, -d / 2, w / 2, h, -d / 2 + 3]], slots: { hang_scissors: slots } };
});
// Birthday table in the kitchen: a cake, plates, balloons tied to the chairs.
def('partyTable', (b, rng) => {
  MODELS.table(b, rng, { w: 180, d: 90, col: C.white });
  b.cyl(0, 0, 75, 87, 22, C.pink, 20); b.cyl(0, 0, 87, 89, 22.5, C.white, 20);
  for (let i = 0; i < 5; i++) { const a = i * 1.26; b.cyl(Math.sin(a) * 12, Math.cos(a) * 12, 89, 97, 0.8, pick(rng, [C.yellow, C.sky, C.lime]), 6); b.cone(Math.sin(a) * 12, Math.cos(a) * 12, 97, 100, 0.8, 0.1, '#ffb03b', 5); }
  for (let i = 0; i < 6; i++) { const x = -70 + i * 28; b.cyl(x, 28, 75, 76, 9, pick(rng, [C.yellow, C.sky, C.pink]), 14); }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = s * 80 + rr(rng, -6, 6); b.tube([x, 75, -40], [x + rr(rng, -10, 10), 150 + i * 12, -40], 0.3, C.white, 4); b.sph(x + rr(rng, -10, 10), 158 + i * 12, -40, 11, pick(rng, [C.red, C.yellow, C.blue, C.pink]), 13, 11); }
  b.box(-60, 190, -46, 60, 210, -44, C.yellow); for (let i = 0; i < 6; i++) b.box(-54 + i * 19, 194, -44, -42 + i * 19, 206, -43.6, pick(rng, [C.red, C.blue, C.green]));
  for (const s of [-1, 1]) b.box(s * 62 - 1, 75, -46, s * 62 + 1, 210, -44, C.greyD);
  return { tops: [[-86, 86, 20, 43, 75, 1, 'table']], solids: [[-90, 0, -45, 90, 75, 45], [-30, 75, -30, 30, 100, 30], [-95, 75, -50, 95, 212, -34]] };
});
// Litter for office floors.
def('droppedPaper', (b, rng) => { b.at(0, 0, 0, rng() * P).box(-10.5, 0, -14.8, 10.5, 0.2, 14.8, C.paper).box(-8, 0.2, -12, rr(rng, -2, 7), 0.3, -11, C.greyD).box(-8, 0.2, -8, rr(rng, -2, 7), 0.3, -7, C.greyD).pop(); return {}; });
def('stickyNote', (b, rng) => { b.at(0, 0, 0, rng() * P).box(-3.8, 0, -3.8, 3.8, 0.15, 3.8, pick(rng, [C.yellow, C.pink, C.lime, C.sky])).pop(); return {}; });
def('coffeeSpill', (b, rng) => { b.cyl(0, 0, 0, 0.2, rr(rng, 8, 14), C.coffee, 14, rr(rng, 6, 10)); return {}; });
def('rubberBands', (b, rng) => { for (let i = 0; i < 3; i++) b.ringFlat(rr(rng, -4, 4), 0.3, rr(rng, -4, 4), 2, 0.3, pick(rng, [C.red, C.yellow, C.blue]), 10); return {}; });
def('cableTie', (b, rng) => { b.curve('cableBit', [[-12, 0.6, 0], [-4, 0.6, 5], [4, 0.6, -3], [12, 0.6, 2]], 0.6, C.dark, 10); b.box(10, 0, 0, 16, 2.4, 3.6, C.greyL); return {}; });
