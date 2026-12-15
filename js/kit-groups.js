// Arranged groups of furniture (a sofa set on a rug, a café table with chairs, a plant
// corner ...). The room filler places these as one piece, so rooms look furnished on
// purpose instead of scattered. Each group keeps the surfaces of its parts, with their kinds.
import { C, MODELS, def, partsBox, pick, rr } from './kit.js';

const P = Math.PI;
const PASTEL = [C.butter, C.mint, C.rose, C.sky, C.lilac, C.peach];
const SOFA = [C.blue, C.red, C.green, C.orange, C.purple, C.teal, C.pink, C.yellow];

// Builds model `name` at (x, y, z) turned by rot (a multiple of 90 degrees) into b, and
// collects its surfaces (kind = its own kind or the model name) and blocking boxes into out.
function sub(b, rng, out, name, x, y, z, rot = 0, o = {}, kind = name) {
  const i0 = b.parts.length;
  b.at(x, y, z, rot);
  const r = MODELS[name](b, rng, o) || {};
  b.pop();
  const c = Math.round(Math.cos(rot)), s = Math.round(Math.sin(rot));
  const tf = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  for (const t of r.tops || []) {
    const [ax, az] = tf(t[0], t[2]), [bx, bz] = tf(t[1], t[3]);
    out.tops.push([Math.min(ax, bx), Math.max(ax, bx), Math.min(az, bz), Math.max(az, bz), t[4] + y, t[5] ?? 1, t[6] || kind]);
  }
  if (o.noSolid) return r;
  const boxes = r.solids || [null];
  for (const sb of boxes) {
    if (!sb) { out.solids.push(partsBox(b.parts, i0)); continue; }
    const [ax, az] = tf(sb[0], sb[2]), [bx, bz] = tf(sb[3], sb[5]);
    out.solids.push([Math.min(ax, bx), sb[1] + y, Math.min(az, bz), Math.max(ax, bx), sb[4] + y, Math.max(az, bz)]);
  }
  return r;
}
const acc = () => ({ tops: [], solids: [] });

def('seatingSet', (b, rng) => {
  const out = acc(), col = pick(rng, SOFA), col2 = pick(rng, SOFA);
  sub(b, rng, out, 'rug', 0, 0, -10, 0, { w: 330, d: 250, col: pick(rng, PASTEL), noSolid: true });
  sub(b, rng, out, 'sofa', 0, 0, -88, 0, { w: 180, col }, 'sofa');
  sub(b, rng, out, 'coffeeTable', 0, 0, 15, 0, { w: 100, d: 55 }, 'coffeeTable');
  sub(b, rng, out, 'armchair', -125, 0, 15, P / 2, { col: col2 }, 'sofa');
  sub(b, rng, out, 'armchair', 125, 0, 15, -P / 2, { col: col2 }, 'sofa');
  sub(b, rng, out, 'sideTable', -125, 0, -95, 0, {}, 'sideTable');
  sub(b, rng, out, rng() < 0.5 ? 'floorLamp' : 'plantMonstera', 125, 0, -95, 0);
  if (rng() < 0.7) sub(b, rng, out, 'critterSit', rr(rng, -45, 45), 0, -80, 0);
  if (rng() < 0.4) sub(b, rng, out, 'critterSit', -125, 0, 15, P / 2);
  return out;
});

def('cafeSet', (b, rng) => {
  const out = acc(), col = pick(rng, [C.red, C.yellow, C.teal, C.orange, C.blue]);
  sub(b, rng, out, 'roundTable', 0, 0, 0, 0, { r: 45 }, 'roundTable');
  [[0, -75, 0], [75, 0, -P / 2], [0, 75, P], [-75, 0, P / 2]].forEach(([x, z, r], i) => {
    if (i && rng() < 0.2) return;
    sub(b, rng, out, 'chair', x, 0, z, r, { col });
    if (rng() < 0.45) sub(b, rng, out, 'critterSit', x, 0, z, r);
  });
  return out;
});

def('plantCorner', (b, rng) => {
  const out = acc();
  const big = pick(rng, ['plantBig', 'plantMonstera', 'plantPalm', 'cactusBig']);
  sub(b, rng, out, big, 0, 0, 0, 0);
  sub(b, rng, out, pick(rng, ['plantSnake', 'plantBig', 'plantMonstera']), 46, 0, 24, rr(rng, 0, 3) | 0);
  if (rng() < 0.7) {
    sub(b, rng, out, 'box', -38, 0, 34, 0, { w: 34, d: 34, h: 28 });
    sub(b, rng, out, pick(rng, ['plantPot', 'cactus', 'succulent', 'trailingPlant']), -38, 28.2, 34, 0);
  }
  return out;
});

def('waterStation', (b, rng) => {
  const out = acc();
  sub(b, rng, out, 'waterCooler', 0, 0, 0, 0);
  sub(b, rng, out, 'bin', 34, 0, 4, 0);
  if (rng() < 0.6) sub(b, rng, out, 'plantSnake', -36, 0, 0, 0);
  return out;
});

def('printStation', (b, rng) => {
  const out = acc();
  sub(b, rng, out, 'printerStand', 0, 0, 0, 0, {}, 'printerStand');
  sub(b, rng, out, 'bin', 52, 0, 8, 0);
  if (rng() < 0.6) sub(b, rng, out, 'paperReams', -55, 0, 4, 0);
  else sub(b, rng, out, 'shredder', -58, 0, 6, 0, {}, 'shredder');
  return out;
});

def('benchSet', (b, rng) => {
  const out = acc();
  sub(b, rng, out, 'bench', 0, 0, 0, 0, {}, 'bench');
  sub(b, rng, out, pick(rng, ['plantBig', 'plantSnake']), -105, 0, 0, 0);
  sub(b, rng, out, pick(rng, ['plantSnake', 'bin', 'plantBig']), 100, 0, 0, 0);
  if (rng() < 0.5) sub(b, rng, out, pick(rng, ['backpack', 'handbag', 'shoppingBag']), rr(rng, -50, 50), 46, 0, 0);
  return out;
});

def('beanbagSet', (b, rng) => {
  const out = acc();
  sub(b, rng, out, 'rug', 0, 0, 0, 0, { w: 240, d: 240, round: true, col: pick(rng, PASTEL), noSolid: true });
  sub(b, rng, out, 'coffeeTable', 0, 0, 0, 0, { w: 60, d: 60, col: pick(rng, [C.white, C.yellow, C.teal]) }, 'coffeeTable');
  for (let i = 0; i < 3; i++) {
    const a = i * P * 2 / 3 + 0.4;
    sub(b, rng, out, 'beanBag', Math.cos(a) * 82, 0, Math.sin(a) * 82, 0);
  }
  return out;
});

def('gameCorner', (b, rng) => {
  const out = acc();
  sub(b, rng, out, 'arcade', -38, 0, 0, 0);
  sub(b, rng, out, 'arcade', 38, 0, 0, 0);
  if (rng() < 0.6) sub(b, rng, out, 'critter', 0, 0, 70, P);
  sub(b, rng, out, 'beanBag', 105, 0, 40, 0);
  return out;
});

def('readingNook', (b, rng) => {
  const out = acc();
  sub(b, rng, out, 'bookshelf', 0, 0, -10, 0, { w: 100 }, 'bookshelf');
  sub(b, rng, out, 'armchair', -10, 0, 75, P / 4 * 0, { col: pick(rng, SOFA) }, 'sofa');
  sub(b, rng, out, 'floorLamp', 75, 0, 40, 0);
  sub(b, rng, out, 'sideTable', -90, 0, 60, 0, {}, 'sideTable');
  return out;
});

def('storageCorner', (b, rng) => {
  const out = acc();
  sub(b, rng, out, 'boxStack', 0, 0, 0, 0, {}, 'boxStack');
  sub(b, rng, out, 'boxStack', 62, 0, 6, 0, {}, 'boxStack');
  sub(b, rng, out, pick(rng, ['stepLadder', 'paperReams', 'archiveBox']), -60, 0, 10, 0);
  return out;
});

def('coatCorner', (b, rng) => {
  const out = acc();
  sub(b, rng, out, 'coatRack', 0, 0, 0, 0);
  sub(b, rng, out, 'umbrellaStand', 45, 0, 10, 0);
  return out;
});

def('filingRow', (b, rng) => {
  const out = acc(), n = 2 + Math.floor(rng() * 3), h = rng() < 0.5 ? 2 : 3, col = pick(rng, [C.greyL, C.slate, C.blue, C.white]);
  for (let i = 0; i < n; i++) sub(b, rng, out, 'filing', (i - (n - 1) / 2) * 47, 0, 0, 0, { n: h, col }, 'filing');
  return out;
});
