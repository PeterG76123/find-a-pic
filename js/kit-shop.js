// Supermarket: the lost things to find (car keys, wallets, sunglasses, umbrellas, price
// guns; phones, toy cars and teddies come from the other kits) and the shop itself.
// Same rules as the other kits: origin on the floor at the centre of the footprint, front +z.
// Nothing in the scenery may look like an object to find: no keys, wallets, glasses,
// umbrellas, phones, toy cars or teddies on the shelves.
import { THREE } from './gl.js';
import { C, MODELS, TARGET_INFO, def, pick, rr, tint } from './kit.js';

const M4 = THREE.Matrix4;
const P = Math.PI;

export const S = {
  asphalt: '#6e737c', asphaltL: '#7b8089', line: '#f4f4ef', apron: '#3fa463', tag: '#f2c14e', chrome: '#dfe4ea', fridge: '#e8f4fb',
  cheese: '#f7cf4d', ham: '#f08a8a', bread: '#d9984f', breadD: '#b8743a', melon: '#7cc45a', orange: '#f7a23b', lemon: '#f7e04b', grape: '#8c5bc4',
};
const PACK = [C.red, C.blue, C.yellow, C.green, C.orange, C.purple, C.teal, C.pink, C.white, C.sky, C.lime, C.navy];

// ================================================================= the objects to find
TARGET_INFO.carKeys = { label: 'Car keys', icon: { rot: 0.4 } };
TARGET_INFO.wallet = { label: 'Wallets', icon: { rot: 0.5 } };
TARGET_INFO.sunglasses = { label: 'Sunglasses', icon: { rot: 0.785 } };
TARGET_INFO.umbrellaSmall = { label: 'Umbrellas', icon: { rot: -0.6 } };
TARGET_INFO.priceGun = { label: 'Price guns', icon: { rot: 0.5 } };

def('carKeys', (b, rng) => {
  b.ringFlat(0, 0.4, 0, 2.4, 0.4, C.metal, 14);
  const fob = pick(rng, [C.dark, C.red, C.blue]);
  b.at(-4.2, 0, 1.2, 0.5).box(-2.6, 0, -1.7, 2.6, 1.5, 1.7, fob).sph(-1, 1.5, 0, 0.6, C.greyL, 0.6, 0.2, 6, 4).sph(1, 1.5, 0, 0.6, C.greyL, 0.6, 0.2, 6, 4).pop();
  for (const [a, col] of [[0.3, C.metal], [-0.5, '#e0b84a']]) {
    b.at(2.2, 0, 0, a);
    b.cyl(1.8, 0, 0, 0.7, 1.7, col, 12);
    b.box(3.4, 0, -0.5, 9.5, 0.6, 0.5, col);
    for (let i = 0; i < 3; i++) b.box(5 + i * 1.5, 0, 0.5, 5.8 + i * 1.5, 0.6, 1.1, col);
    b.pop();
  }
  b.at(0.5, 0, -2.6, 0).sph(0, 0.9, 0, 1.8, pick(rng, [C.pink, C.yellow, C.lime, C.sky, C.orange]), 1.8, 0.9).pop(); // a bright key ring tag
  return {};
});
def('wallet', (b, rng) => {
  const col = pick(rng, [C.brown, '#8a3b2c', C.red, C.teal, C.pink]);
  b.box(-5.5, 0, -4.4, 5.5, 2.2, 4.4, col);
  b.box(-5.6, 0.9, -4.5, 5.6, 1.1, 4.5, tint(col, -0.2));
  b.box(-4, 2.2, -2.8, 2.5, 2.35, 3.2, tint(col, 0.15));
  if (rng() < 0.7) b.box(-3, 1.2, -5.4, 3.5, 2.0, -3.6, pick(rng, [C.sky, C.yellow, C.lime]));
  b.box(5.5, 0.6, -0.8, 6, 1.6, 0.8, C.metal);
  return {};
});
def('sunglasses', (b, rng) => {
  const fr = pick(rng, [C.red, C.white, C.pink, C.blue, '#e0b84a', C.lime]);
  for (const s of [-1, 1]) {
    b.cyl(s * 3.6, 0, 0.6, 1.4, 3.1, fr, 16, 2.6);
    b.cyl(s * 3.6, 0, 1.4, 1.6, 2.5, C.dark, 16, 2.0);
    b.sph(s * 3.6 - 0.8, 1.65, -0.8, 0.6, C.white, 0.6, 0.1, 6, 4);
    b.box(s * 6.6 - 0.4, 0.6, -2, s * 6.6 + 0.4, 1.4, 6, fr); // folded arms
  }
  b.box(-0.9, 1.0, -0.4, 0.9, 1.5, 0.4, fr);
  return { face: true };
});
def('umbrellaSmall', (b, rng) => { // a folded umbrella lying down, with a hook handle
  const col = pick(rng, [C.red, C.blue, C.purple, C.yellow, C.green, C.pink]);
  b.push(new M4().makeTranslation(0, 2.6, 0).multiply(new M4().makeRotationZ(-P / 2)));
  b.cone(0, 0, -12, 10, 2.6, 0.6, col, 10);
  b.cyl(0, 0, 10, 13, 0.4, C.metal, 6);
  b.cyl(0, 0, -14, -12, 1.2, C.dark, 8);
  b.ringFlat(0, 2, 0, 2.8, 0.25, tint(col, -0.2), 10);
  b.pop();
  b.tube([-14, 2.6, 0], [-19, 2.6, 0], 0.9, C.woodD, 8);
  b.at(-19, 2.6, 2, 0).rot(P / 2, 0, 0).arc(0, 0, 0, 2.1, 0.9, C.woodD, P, P / 2).pop().pop();
  return {};
});
def('priceGun', (b, rng) => { // a label gun: chunky body, grip, a roll of stickers
  const col = pick(rng, [C.orange, C.yellow, C.red, C.blue]);
  b.box(-6, 1.6, -2, 6, 6.5, 2, col);
  b.box(2, 0, -1.6, 5.5, 3, 1.6, col);
  b.box(-7.5, 2.2, -1.6, -6, 5, 1.6, C.dark);
  b.at(-1.5, 6.5, 0, 0).rot(P / 2, 0, 0).cyl(0, 0, -1.4, 1.4, 3, C.white, 14).cyl(0, 0, -1.5, 1.5, 1.1, C.greyD, 8).pop().pop();
  b.box(-5, 3, 2, 1, 5.5, 2.3, C.greyD);
  b.box(4, 0, -2, 7.5, 1.2, 2, C.greyD);
  return { face: true };
});

// ================================================================= stock (scenery)
function packet(b, rng, x, y, z, w, h, d, col) { // a box of something with a label band
  b.box(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, col);
  b.box(x - w / 2 - 0.05, y + h * 0.35, z + d / 2, x + w / 2 + 0.05, y + h * 0.7, z + d / 2 + 0.15, tint(col, 0.55));
}
// A run of one product across a shelf, from x0 to x1 at height y, front at z, filling the
// shelf d deep: the front row in full detail, the rows behind it simpler (only their tops
// and a sliver of their sides ever show). Shelves are a bit messy: now and then a couple of
// products are missing from the front (a hole, recorded in holes so things can be tucked
// in there), one has fallen over, or one from another shelf has been put back wrong.
function frontItem(b, rng, kind, x, y, z, w, maxH, col, col2) {
  if (kind === 0) packet(b, rng, x, y, z - 8, w, Math.min(maxH, 26), 16, col); // cereal boxes
  else if (kind === 1) { b.cyl(x, z - 4, y, y + Math.min(maxH, 11), 3.4, col, 10); b.cyl(x, z - 4, y + 3, y + 8, 3.45, col2, 10); } // tins
  else if (kind === 2) { const h = Math.min(maxH, 24); b.cyl(x, z - 3.5, y, y + h * 0.7, 2.8, col, 10); b.cone(x, z - 3.5, y + h * 0.7, y + h, 2.8, 0.35, col, 10); b.cyl(x, z - 3.5, y + h, y + h + 1.5, 1, C.white, 6); } // bottles
  else if (kind === 3) { b.cyl(x, z - 4, y, y + Math.min(maxH, 10), 3.6, C.glass, 10); b.cyl(x, z - 4, y + 0.3, y + Math.min(maxH, 7), 3.3, col, 10); b.cyl(x, z - 4, y + Math.min(maxH, 10), y + Math.min(maxH, 11.5), 3.7, col2, 10); } // jars
  else if (kind === 4) { b.box(x - w / 2, y, z - 13, x + w / 2, y + Math.min(maxH, 16), z - 1, col); b.sph(x, y + Math.min(maxH, 16), z - 7, w * 0.45, col, 1.2, 5); } // bags
  else { packet(b, rng, x, y, z - 6, w, Math.min(maxH, 8), 12, col); packet(b, rng, x, y + Math.min(maxH, 8), z - 6, w, Math.min(maxH, 8), 12, col2); } // stacked packs
}
function stock(b, rng, x0, x1, y, z, maxH, d = 30, holes = null) {
  const kind = Math.floor(rng() * 6), col = pick(rng, PACK), col2 = pick(rng, PACK);
  const w = [9, 7, 6, 8, 10, 12][kind], dep = [16, 7.2, 5.8, 7.6, 12, 12][kind];
  const rows = Math.max(1, Math.floor(d / (dep + 0.8)));
  const short = rng() < 0.3 ? Math.floor(rng() * rows) : rows; // part of the run already sold
  const holeRows = Math.min(rows, Math.ceil(15 / (dep + 0.8)));
  let skip = 0, skipRows = 0;
  for (let x = x0 + w / 2; x <= x1 - w / 2; x += w + 0.6) {
    if (!skip && holes && x + w * 1.5 + 0.6 <= x1 && rng() < 0.07) { // a hole two products wide
      skip = 2; skipRows = holeRows;
      holes.push([x - w / 2 - 0.3, x + w * 1.5 + 0.9, z - holeRows * (dep + 0.8), z, y, 1, 'shelfHole', 1]);
    }
    const inHole = skip > 0;
    if (skip) skip--;
    if (!inHole) {
      const m = rng();
      if (m < 0.025 && kind !== 1 && kind !== 3) b.at(x, y, z - 6, rr(rng, -0.4, 0.4)).box(-w / 2 - 6, 0, -5, w / 2 + 6, w * 0.8, 5, col).box(-w / 2 - 6.05, w * 0.3, 5, w / 2 + 6.05, w * 0.55, 5.15, tint(col, 0.55)).pop(); // fallen over
      else if (m < 0.05) frontItem(b, rng, Math.floor(rng() * 6), x, y, z, w, maxH, pick(rng, PACK), pick(rng, PACK)); // put back in the wrong place
      else frontItem(b, rng, kind, x, y, z, w, maxH, col, col2);
    }
    // the rows behind
    const n = (x - x0) % 23 < 11 ? short : rows;
    for (let r = inHole ? skipRows : 1; r < n; r++) {
      const zc = z - (dep + 0.8) * r - dep / 2 - (kind === 0 ? 0 : 0.5);
      if (kind === 0) b.box(x - w / 2, y, zc - 8, x + w / 2, y + Math.min(maxH, 26), zc + 8, col);
      else if (kind === 1) b.cyl(x, zc, y, y + Math.min(maxH, 11), 3.4, col, 8);
      else if (kind === 2) { const h = Math.min(maxH, 24); b.cyl(x, zc, y, y + h * 0.7, 2.8, col, 8); b.cone(x, zc, y + h * 0.7, y + h, 2.8, 0.35, col, 8); }
      else if (kind === 3) b.cyl(x, zc, y, y + Math.min(maxH, 11.5), 3.6, col2, 8);
      else if (kind === 4) b.box(x - w / 2, y, zc - 6, x + w / 2, y + Math.min(maxH, 17), zc + 6, col);
      else b.box(x - w / 2, y, zc - 6, x + w / 2, y + Math.min(maxH, 16), zc + 6, r % 2 ? col2 : col);
    }
  }
}

// Double-sided shelf unit (gondola) running along x. Only the front (+z) face is stocked:
// the camera never sees the back. Gaps left on the shelves are tops.
def('gondola', (b, rng, o = {}) => {
  const w = o.w || 400, d = 90, h = 172, col = o.col || C.white, tops = [];
  b.box(-w / 2, 0, -d / 2, w / 2, 12, d / 2, C.greyD);
  b.box(-w / 2, 12, -3, w / 2, h, 3, col);
  for (const x of [-w / 2, w / 2]) b.box(x - 2, 0, -d / 2, x + 2, h, d / 2, col);
  const levels = [12, 52, 92, 132];
  for (const y of levels) {
    for (const s of [-1, 1]) b.box(-w / 2, y - 3, s > 0 ? 3 : -d / 2, w / 2, y, s > 0 ? d / 2 : -3, col);
    b.box(-w / 2, y - 3, d / 2, w / 2, y + 2, d / 2 + 1, S.tag); // price strip
    let x = -w / 2 + 3;
    while (x < w / 2 - 10) {
      const run = rr(rng, 40, 90), gap = rng() < 0.12;
      const x1 = Math.min(w / 2 - 3, x + run);
      if (gap && x1 - x > 26) tops.push([x + 2, x + 30, 8, d / 2 - 3, y, 1, 'shelf']);
      else stock(b, rng, x, x1, y, d / 2 - 2, 36, d / 2 - 6, tops);
      x = x1 + 1;
    }
  }
  b.box(-w / 2, h, -d / 2 + 10, w / 2, h + 3, d / 2 - 10, col);
  tops.push([-w / 2 + 4, w / 2 - 4, -d / 2 + 14, d / 2 - 14, h + 3, 0.4, 'shelfTop']);
  // solids: the plinth, the middle panel and the ends, so the shelves themselves stay usable
  return { tops, solids: [[-w / 2 - 2, 0, -d / 2, w / 2 + 2, 12, d / 2 + 1], [-w / 2, 0, -3, w / 2, h + 3, 3], [-w / 2 - 2, 0, -d / 2, -w / 2 + 2, h + 3, d / 2], [w / 2 - 2, 0, -d / 2, w / 2 + 2, h + 3, d / 2]] };
});

// Glass-door drinks fridge (wall unit): frames only so the drinks inside show.
def('drinksFridge', (b, rng, o = {}) => {
  const w = o.w || 120, h = 210, d = 70;
  b.box(-w / 2, 0, -d / 2, w / 2, h, -d / 2 + 4, S.fridge);
  b.box(-w / 2, 0, -d / 2, w / 2, 12, d / 2, C.greyD);
  b.box(-w / 2, h - 22, -d / 2, w / 2, h, d / 2, C.blue);
  b.box(-w / 2 + 8, h - 17, d / 2, w / 2 - 8, h - 6, d / 2 + 0.3, C.white);
  for (const x of [-w / 2, 0, w / 2]) b.box(x - 2, 12, d / 2 - 4, x + 2, h - 22, d / 2, S.chrome);
  for (const x of [-w / 2, w / 2]) b.box(x - 2, 12, -d / 2, x + 2, h - 22, d / 2, S.chrome);
  for (const y of [12, 55, 98, 141]) {
    b.box(-w / 2 + 2, y, -d / 2 + 4, w / 2 - 2, y + 2, d / 2 - 6, S.chrome);
    for (const half of [-1, 1]) stock(b, rng, half < 0 ? -w / 2 + 3 : 2, half < 0 ? -2 : w / 2 - 3, y + 2, d / 2 - 8, 38, d - 14);
  }
  for (const x of [-12, 12]) b.box(x - 1, 70, d / 2, x + 1, 120, d / 2 + 3, S.chrome);
  return { tops: [], solids: [[-w / 2, 0, -d / 2, w / 2, h, d / 2 + 3]] };
});

// Chest freezer with a sliding glass lid (shown open-topped so the ice cream shows); the
// rim and lid are a surface.
def('chestFreezer', (b, rng, o = {}) => {
  const w = o.w || 200, d = 90;
  b.box(-w / 2, 0, -d / 2, w / 2, 82, d / 2, C.white);
  b.box(-w / 2 + 6, 70, -d / 2 + 6, w / 2 - 6, 82.2, d / 2 - 6, '#cfe7f3');
  for (let x = -w / 2 + 12; x < w / 2 - 14; x += 16) for (const z of [-20, 0, 20]) {
    const c = pick(rng, PACK);
    b.cyl(x + 6, z, 72, 82.4, 6.5, c, 12); b.cyl(x + 6, z, 82.4, 83.4, 6.8, tint(c, 0.4), 12);
  }
  b.box(-w / 2, 82, -d / 2, w / 2, 86, -d / 2 + 6, S.chrome); b.box(-w / 2, 82, d / 2 - 6, w / 2, 86, d / 2, S.chrome);
  b.box(-w / 2 + 2, 30, d / 2, w / 2 - 2, 46, d / 2 + 0.3, pick(rng, [C.sky, C.blue]));
  return { tops: [[-w / 2 + 2, w / 2 - 2, d / 2 - 6, d / 2, 86, 0.4, 'freezer'], [-w / 2 + 2, w / 2 - 2, -d / 2, -d / 2 + 6, 86, 0.4, 'freezer']], solids: [[-w / 2, 0, -d / 2, w / 2, 86, d / 2]] };
});

// Deli counter (front +z, staff side -z): glass case of cheeses, hams and salads, scales on top.
def('deliCounter', (b, rng, o = {}) => {
  const w = o.w || 360, d = 90;
  b.box(-w / 2, 0, -d / 2, w / 2, 80, d / 2, C.white);
  b.box(-w / 2, 0, d / 2 - 1, w / 2, 70, d / 2 + 1, '#e85a50');
  b.box(-w / 2, 80, -d / 2, w / 2, 84, d / 2, S.chrome);
  for (const x of [-w / 2, w / 2]) b.box(x - 2, 84, d / 2 - 30, x + 2, 130, d / 2 - 4, S.chrome);
  b.box(-w / 2, 128, d / 2 - 34, w / 2, 132, d / 2 - 26, S.chrome);
  for (let x = -w / 2 + 20; x < w / 2 - 20; x += 34) {
    const k = Math.floor(rng() * 4);
    b.box(x - 15, 84, -4, x + 15, 86, 26, C.white);
    if (k === 0) { b.cyl(x, 10, 86, 96, 12, S.cheese, 14); b.box(x - 1, 86, -2, x + 12, 96, 10, S.cheese); }
    else if (k === 1) b.sph(x, 92, 10, 12, S.ham, 7, 9);
    else if (k === 2) { b.cyl(x, 10, 86, 92, 13, C.white, 14); b.sph(x, 92, 10, 11, pick(rng, [C.lime, C.orange, C.pink, C.tan]), 3, 11); }
    else for (let i = 0; i < 4; i++) b.at(x - 9 + i * 6, 86, 10, 0).rot(0, 0, P / 2).cyl(0, 0, -3, 3, 2.6, pick(rng, [C.red, C.tan, '#c46a4a']), 8).pop().pop();
  }
  b.box(w / 2 - 50, 84, -40, w / 2 - 10, 92, -10, C.greyL); b.box(w / 2 - 40, 92, -36, w / 2 - 20, 104, -32, C.dark);
  return { tops: [[-w / 2 + 60, w / 2 - 60, -d / 2 + 4, -14, 84, 1, 'deli']], solids: [[-w / 2, 0, -d / 2, w / 2, 84, d / 2 + 1], [-w / 2, 84, d / 2 - 34, w / 2, 132, d / 2 + 1]] };
});

// Bakery shelves: slanted racks of loaves, rolls and baguettes (wall unit, front +z).
def('breadRack', (b, rng, o = {}) => {
  const w = o.w || 200, d = 60, tops = [];
  b.box(-w / 2, 0, -d / 2, w / 2, 190, -d / 2 + 4, C.woodD);
  for (const x of [-w / 2, w / 2]) b.box(x - 3, 0, -d / 2, x + 3, 190, d / 2, C.woodD);
  for (const [i, y] of [[0, 20], [1, 70], [2, 120]].map((v) => v)) {
    b.at(0, y, 0, 0).rot(0.25, 0, 0).box(-w / 2 + 3, 0, -d / 2 + 4, w / 2 - 3, 3, d / 2, C.wood);
    for (let x = -w / 2 + 14; x < w / 2 - 12; x += 22) {
      const k = (i + Math.floor(x / 22)) % 3;
      if (k === 0) b.sph(x, 9, 4, 10, S.bread, 7, 14);
      else if (k === 1) for (const dz of [-10, 8]) b.sph(x, 7, dz, 6, S.breadD, 5, 6);
      else b.at(x, 6, 4, 0.2).rot(0, 0, P / 2).cyl(0, 0, -10, 10, 4, S.bread, 10).pop().pop();
    }
    b.pop().pop();
    void i;
  }
  b.box(-w / 2, 170, -d / 2, w / 2, 174, d / 2, C.woodD);
  tops.push([-w / 2 + 4, w / 2 - 4, -d / 2 + 6, d / 2 - 4, 174, 0.3, 'shelfTop']);
  b.box(-40, 176, -d / 2 + 2, 40, 196, -d / 2 + 5, C.cream);
  return { tops, solids: [[-w / 2 - 3, 0, -d / 2, w / 2 + 3, 174, d / 2 + 10], [-40, 174, -d / 2 + 2, 40, 196, -d / 2 + 5]] };
});

// Fruit and veg: tilted crates on a stand (front +z), a flat ledge at the front.
const PRODUCE = [
  (b, rng, x, y, z) => { for (let i = 0; i < 6; i++) b.sph(x - 12 + (i % 3) * 12, y + 5, z - 6 + Math.floor(i / 3) * 12, 5.5, pick(rng, [C.red, '#d8453b'])); }, // apples
  (b, rng, x, y, z) => { for (let i = 0; i < 6; i++) b.sph(x - 12 + (i % 3) * 12, y + 5.5, z - 6 + Math.floor(i / 3) * 12, 6, S.orange); },
  (b, rng, x, y, z) => { for (let i = 0; i < 6; i++) b.sph(x - 12 + (i % 3) * 12, y + 4.5, z - 6 + Math.floor(i / 3) * 12, 5, S.lemon, 4, 6); },
  (b, rng, x, y, z) => { for (let i = 0; i < 2; i++) b.sph(x - 9 + i * 18, y + 9, z, 10, S.melon, 9, 11); },
  (b, rng, x, y, z) => { for (let i = 0; i < 5; i++) { b.tube([x - 14 + i * 7, y + 3, z - 10], [x - 14 + i * 7, y + 3, z + 10], 2.2, C.orange, 8, 0.6); b.cone(x - 14 + i * 7, z - 10, y + 2, y + 9, 1.5, 0.2, C.green, 5); } }, // carrots
  (b, rng, x, y, z) => { for (let i = 0; i < 4; i++) { const px = x - 12 + (i % 2) * 22, pz = z - 6 + Math.floor(i / 2) * 12; b.cyl(px, pz, y, y + 5, 1.5, C.lime, 6); b.sph(px, y + 8, pz, 5, C.green, 4, 5); } }, // broccoli
  (b, rng, x, y, z) => { for (let i = 0; i < 6; i++) b.sph(x - 12 + (i % 3) * 12, y + 4, z - 6 + Math.floor(i / 3) * 12, 3.6, S.grape, 3.6, 3.6, 8, 5); }, // grapes
  (b, rng, x, y, z) => { for (let i = 0; i < 3; i++) b.sph(x - 12 + i * 12, y + 5, z, 4, '#7a3f9e', 4, 9); }, // eggplants
];
def('produceStand', (b, rng, o = {}) => {
  const w = o.w || 200, n = Math.round(w / 48);
  b.box(-w / 2, 0, -40, w / 2, 70, 40, C.woodD);
  for (let r = 0; r < 2; r++) {
    const y = 70 + r * 22, z = 20 - r * 34;
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + (i + 0.5) * w / n;
      b.at(x, y, z, 0).rot(0.3, 0, 0);
      b.box(-w / n / 2 + 1, 0, -16, w / n / 2 - 1, 8, 16, C.wood);
      PRODUCE[(i * 3 + r * 5 + Math.floor(rng() * 2)) % PRODUCE.length](b, rng, 0, 6, 0);
      b.pop().pop();
    }
  }
  b.box(-w / 2, 64, 40, w / 2, 70, 52, C.woodL);
  for (let i = 0; i < n; i++) b.box(-w / 2 + (i + 0.5) * w / n - 8, 60, 52, -w / 2 + (i + 0.5) * w / n + 8, 70, 52.5, C.white);
  return { tops: [[-w / 2 + 4, w / 2 - 4, 41, 51, 70, 1, 'produce']], solids: [[-w / 2, 0, -40, w / 2, 118, 40], [-w / 2, 0, 40, w / 2, 70, 52]] };
});

// Checkout: belt, divider, scanner, till, bagging shelf, the cashier's stool (runs along x, cashier at +x end).
def('checkout', (b, rng, o = {}) => {
  const w = 230, d = 60;
  b.box(-w / 2, 0, -d / 2, w / 2, 82, d / 2, C.white);
  b.box(-w / 2, 0, d / 2, w / 2, 70, d / 2 + 0.5, '#e85a50');
  b.box(-w / 2, 82, -d / 2, w / 2 - 60, 86, d / 2, C.greyD);
  b.box(-w / 2 + 4, 86, -d / 2 + 6, w / 2 - 64, 87, d / 2 - 6, C.dark);
  b.box(-w / 2, 86, -d / 2, w / 2 - 60, 92, -d / 2 + 4, S.chrome);
  // groceries on the belt
  let x = -w / 2 + 10;
  while (x < w / 2 - 80) {
    const k = rng();
    if (k < 0.3) packet(b, rng, x + 5, 87, 0, 10, 20, 7, pick(rng, PACK));
    else if (k < 0.55) { b.cyl(x + 4, 0, 87, 97, 3.4, pick(rng, PACK), 10); }
    else if (k < 0.7) b.sph(x + 6, 93, 0, 6, pick(rng, [C.red, S.orange, S.melon]));
    else if (k < 0.85) b.at(x + 8, 87, 0, 0).rot(0, 0, P / 2).cyl(0, 0, -8, 8, 4, S.bread, 10).pop().pop();
    x += rr(rng, 13, 22);
  }
  b.box(w / 2 - 60, 82, -d / 2, w / 2, 90, d / 2, C.greyL);
  b.box(w / 2 - 40, 90, -10, w / 2 - 20, 92, 10, C.dark);
  b.box(w / 2 - 30, 92, -20, w / 2 - 4, 108, 4, C.greyD);
  b.box(w / 2 - 28, 108, -18, w / 2 - 6, 124, -16, C.sky);
  b.box(w / 2 - 56, 90, 14, w / 2 - 46, 98, 24, C.dark);
  b.cyl(w / 2 - 30, -d / 2 - 2, 0, 150, 1.5, C.greyD, 8);
  b.box(w / 2 - 44, 150, -d / 2 - 6, w / 2 - 16, 168, -d / 2 + 2, C.yellow);
  b.box(w / 2 - 36, 154, -d / 2 + 2, w / 2 - 24, 164, -d / 2 + 2.4, C.dark);
  b.at(w / 2 + 30, 0, 0, 0); MODELS.stool(b, rng, {}); b.pop();
  return { tops: [[w / 2 - 58, w / 2 - 34, -d / 2 + 4, d / 2 - 4, 90, 1, 'checkout'], [-w / 2 + 4, -w / 2 + 40, -d / 2 + 8, d / 2 - 6, 87, 0.5, 'checkout']], solids: [[-w / 2, 0, -d / 2 - 6, w / 2, 82, d / 2 + 1], [w / 2 - 33, 0, -d / 2 - 6, w / 2 - 27, 170, -d / 2 + 2], [w / 2 - 30, 82, -21, w / 2 - 4, 124, 5], [w / 2 + 10, 0, -16, w / 2 + 50, 62, 16]] };
});

// Rack of sweets beside a checkout.
def('candyRack', (b, rng) => {
  b.box(-30, 0, -14, 30, 120, -10, C.red);
  for (let r = 0; r < 4; r++) {
    b.box(-30, 20 + r * 25, -10, 30, 22 + r * 25, 14, S.chrome);
    for (let i = 0; i < 5; i++) packet(b, rng, -24 + i * 12, 22 + r * 25, 4, 10, 14, 4, pick(rng, PACK));
  }
  return { solids: [[-31, 0, -14, 31, 122, 15]] };
});

// Shopping trolley full of groceries (handle at -z). The child seat is a surface.
def('trolley', (b, rng, o = {}) => {
  const full = o.empty ? 0 : 1, col = o.col || pick(rng, [C.red, C.blue, C.green, C.greyD]);
  for (const [x, z] of [[-20, -32], [20, -32], [-18, 34], [18, 34]]) { b.cyl(x, z, 0, 3, 3.2, C.dark, 8); b.box(x - 1, 3, z - 1, x + 1, 30, z + 1, S.chrome); }
  b.box(-24, 28, -36, 24, 31, 38, S.chrome);
  // wire basket: frame and a few bars
  b.box(-26, 44, -38, 26, 46, 40, S.chrome);
  b.box(-26, 84, -38, 26, 86, 40, S.chrome);
  for (const x of [-26, 26]) for (const z of [-38, 40]) b.box(x - 1, 44, z - 1, x + 1, 86, z + 1, S.chrome);
  for (let i = 1; i < 5; i++) { b.box(-26, 44 + i * 8, 39, 26, 45 + i * 8, 40, S.chrome); b.box(25, 44 + i * 8, -38, 26, 45 + i * 8, 40, S.chrome); }
  b.box(-24, 44, -36, 24, 45, 38, C.greyL);
  b.box(-24, 86, -46, 24, 92, -42, col);
  for (const x of [-22, 22]) b.box(x - 1, 84, -46, x + 1, 90, -38, S.chrome);
  b.box(-22, 74, -38, 22, 86, -24, tint(col, 0.2));
  if (full) for (let i = 0; i < 7; i++) {
    const k = rng(), x = rr(rng, -16, 16), z = rr(rng, -14, 30);
    if (k < 0.35) packet(b, rng, x, 45, z, 10, rr(rng, 14, 26), 7, pick(rng, PACK));
    else if (k < 0.6) b.cyl(x, z, 45, 45 + rr(rng, 10, 24), 3.4, pick(rng, PACK), 10);
    else if (k < 0.8) b.sph(x, 52, z, 7, pick(rng, [C.red, S.orange, S.melon, S.lemon]));
    else b.at(x, 50, z, rng() * P).rot(0, 0, P / 2).cyl(0, 0, -12, 12, 5, S.bread, 10).pop().pop();
  }
  // an umbrella can hang by its hook from the basket's side rail (upright, hook at the top)
  return { tops: [[-20, 20, -36, -26, 86, 1, 'trolley']], solids: [[-27, 0, -47, 27, 44, 41]], slots: { hang_umbrellaSmall: [[29, 66, 6, P / 2, 1, 0, -P / 2]] } };
});
// A row of empty trolleys pushed together.
def('trolleyRow', (b, rng, o = {}) => {
  const n = o.n || 5, col = pick(rng, [C.red, C.blue, C.green]);
  for (let i = 0; i < n; i++) { b.at(0, 0, -i * 22, 0); MODELS.trolley(b, rng, { empty: true, col }); b.pop(); }
  return { solids: [[-28, 0, -(n - 1) * 22 - 47, 28, 92, 41]] };
});
def('basketStack', (b, rng) => {
  const col = pick(rng, [C.red, C.green, C.blue]);
  for (let i = 0; i < 6; i++) {
    b.box(-22, i * 7, -15, 22, i * 7 + 6, 15, col);
    b.box(-20, i * 7 + 2, 15, 20, i * 7 + 4, 15.3, tint(col, 0.4));
  }
  b.tube([-14, 42, 0], [-10, 56, 0], 1, C.dark, 6); b.tube([14, 42, 0], [10, 56, 0], 1, C.dark, 6); b.tube([-10, 56, 0], [10, 56, 0], 1, C.dark, 6);
  return {};
});

// Cartoon car (front +z): a curved side profile (bonnet, windscreen, roof, boot) with wheel
// arches cut out, extruded across the car's width, then glass, lights and wheels.
const CAR = (() => {
  const arch = (cx, from, to) => { const p = []; for (let i = 0; i <= 8; i++) { const a = from + (to - from) * i / 8; p.push(cx + Math.cos(a) * 38, 33 + Math.sin(a) * 38); } return p; };
  const body = [
    -186, 26, ...arch(-122, P, 0).map((v, i) => v).slice(0, 0),
  ];
  void body;
  const pts = [];
  const add = (...v) => pts.push(...v);
  // underside from the back to the front, with the two arches
  add(-188, 27);
  add(...arch(-122, P, 0).reduce((a, v, i, src) => (i % 2 ? a : a.concat([src[i], Math.max(27, src[i + 1])])), []));
  add(...arch(122, P, 0).reduce((a, v, i, src) => (i % 2 ? a : a.concat([src[i], Math.max(27, src[i + 1])])), []));
  // nose, bonnet, shoulder, boot, tail
  add(188, 27, 198, 34, 203, 46, 202, 58, 196, 67, 180, 74, 150, 80, 110, 84, 80, 86, -110, 86, -150, 84, -178, 79, -196, 70, -202, 58, -201, 42, -196, 32);
  const cabin = [-112, 86, 76, 86, 64, 96, 44, 120, 30, 128, 0, 131, -60, 131, -84, 127, -98, 116, -112, 92];
  const side = [-100, 92, -86, 118, -62, 124, 26, 124, 40, 118, 60, 94, 52, 92];
  const screen = [77, 86.5, 65, 96.5, 45, 121, 31, 129, 28, 127.5, 42, 119, 62, 95, 73, 86];
  const rear = [-112.5, 91, -99, 116.5, -85, 128, -82, 126, -96, 115, -110, 90];
  return { pts, cabin, side, screen, rear };
})();
def('car', (b, rng, o = {}) => {
  const col = o.col || pick(rng, [C.red, C.blue, C.yellow, C.green, C.white, C.orange, C.purple, C.teal, C.pink, C.greyL]);
  const W = 176, hw = W / 2;
  b.push(new M4().makeRotationY(-P / 2)); // profiles are drawn side-on: local x is the car's length
  b.profile('carBody', CAR.pts, -hw, hw, col);
  b.profile('carCabin', CAR.cabin, -hw + 12, hw - 12, col);
  for (const s of [-1, 1]) b.profile('carSide', CAR.side, s > 0 ? hw - 12 : -hw + 11.4, s > 0 ? hw - 11.4 : -hw + 12, C.glass);
  b.profile('carScreen', CAR.screen, -hw + 16, hw - 16, C.glass);
  b.profile('carRear', CAR.rear, -hw + 16, hw - 16, C.glass);
  for (const s of [-1, 1]) {
    const zz = s * (hw - 11.6);
    b.box(-14, 92, zz - 0.8, -8, 124, zz + 0.8, col); // door pillar
    b.box(-12, 50, s * hw - 0.5 * s, -11, 84, s * hw + 0.3 * s, tint(col, -0.25)); // door line
    b.box(-30, 74, s * hw, -20, 77, s * hw + 1.2 * s, C.greyD); // handles
    b.box(56, 76, s * hw, 66, 79, s * hw + 1.2 * s, C.greyD);
    b.sph(70, 92, s * (hw + 4), 6, col, 4, 5); // mirrors
  }
  b.pop();
  // wheels with hub caps
  for (const s of [-1, 1]) for (const z of [-122, 122]) {
    b.at(s * (hw - 14), 33, z, 0).rot(0, 0, P / 2).cyl(0, 0, -13, 13, 33, C.dark, 20).cyl(0, 0, s > 0 ? 12 : -13.5, s > 0 ? 13.5 : -12, 18, C.greyL, 14).cyl(0, 0, s > 0 ? 13.4 : -14, s > 0 ? 14 : -13.4, 6, C.metal, 10).pop().pop();
  }
  // lights, grille, bumpers, number plates
  for (const s of [-1, 1]) {
    b.sph(s * 58, 60, 199, 13, C.yellow, 10, 5);
    b.sph(s * 58, 60, 201, 7, C.white, 6, 3);
    b.box(s * 62 - 14, 56, -201.5, s * 62 + 14, 68, -199, C.red);
  }
  b.box(-34, 40, 201, 34, 54, 203.5, C.greyD);
  for (let i = 0; i < 4; i++) b.box(-30, 42 + i * 3, 203.4, 30, 43 + i * 3, 203.8, C.dark);
  b.capsule([-hw + 6, 32, 200], [hw - 6, 32, 200], 5, C.greyL);
  b.capsule([-hw + 6, 34, -199], [hw - 6, 34, -199], 5, C.greyL);
  b.box(-20, 40, -202.5, 20, 50, -201.5, C.white);
  return { tops: [[-hw + 18, hw - 18, -56, 0, 131, 0.6, 'carRoof']], solids: [[-hw - 8, 0, -205, hw + 8, 131, 206]] };
});
// Parking bay lines (flat), a bay is 260 wide along x, 500 deep along z.
def('parkingLines', (b, rng, o = {}) => {
  const n = o.n || 4, bw = 260, d = 500;
  for (let i = 0; i <= n; i++) b.box(-n * bw / 2 + i * bw - 5, 0, -d / 2, -n * bw / 2 + i * bw + 5, 0.4, d / 2, S.line);
  return { tops: [], solids: [] };
});
def('trolleyBay', (b, rng) => {
  b.box(-60, 0, -130, -56, 100, 130, S.chrome); b.box(56, 0, -130, 60, 100, 130, S.chrome);
  b.box(-60, 96, -130, 60, 100, -126, S.chrome);
  b.box(-60, 150, -140, 60, 156, 140, C.blue);
  for (const x of [-58, 58]) for (const z of [-130, 130]) b.box(x - 2, 0, z - 2, x + 2, 152, z + 2, C.greyD);
  for (let i = 0; i < 4; i++) { b.at(0, 0, 80 - i * 22, 0); MODELS.trolley(b, rng, { empty: true }); b.pop(); }
  return { solids: [[-62, 0, -142, 62, 158, 142]] };
});
def('carParkTree', (b, rng) => {
  b.box(-40, 0, -40, 40, 30, 40, C.greyL);
  b.box(-36, 30, -36, 36, 32, 36, C.brown);
  b.cyl(0, 0, 32, 120, 5, C.woodD, 10);
  for (let i = 0; i < 5; i++) b.sph(rr(rng, -20, 20), rr(rng, 140, 170), rr(rng, -20, 20), rr(rng, 30, 40), i % 2 ? C.leaf : C.leafD);
  return { solids: [[-42, 0, -42, 42, 200, 42]] };
});

// Hanging aisle sign on a pole.
def('aisleSign', (b, rng, o = {}) => {
  const col = o.col || pick(rng, [C.red, C.blue, C.green, C.orange, C.purple, C.teal]);
  b.cyl(0, 0, 0, 230, 2.5, C.greyD, 8);
  b.cyl(0, 0, 0, 3, 14, C.greyD, 12);
  b.box(-45, 220, -2, 45, 258, 2, col);
  b.box(-38, 226, 2, -14, 252, 2.4, C.white);
  for (let i = 0; i < 3; i++) b.box(-8, 246 - i * 9, 2, rr(rng, 10, 38), 249 - i * 9, 2.4, C.white);
  return { solids: [[-15, 0, -15, 15, 260, 15]] };
});
def('kiddieRide', (b, rng) => {
  const col = pick(rng, [C.red, C.blue, C.yellow]);
  b.box(-45, 0, -30, 45, 20, 30, C.greyD);
  b.box(-40, 20, -22, 40, 50, 22, col);
  b.box(-20, 50, -18, 25, 80, 18, col);
  b.box(-18, 55, -18.5, 22, 75, 18.5, C.glass);
  b.box(-36, 50, -14, -22, 56, 14, tint(col, 0.3));
  for (const s of [-1, 1]) for (const x of [-26, 26]) b.at(x, 22, s * 22, 0).rot(P / 2, 0, 0).cyl(0, 0, -4, 4, 10, C.dark, 12).pop().pop();
  b.sph(-38, 40, 12, 4, C.yellow, 4, 2); b.sph(-38, 40, -12, 4, C.yellow, 4, 2);
  b.box(30, 20, -6, 42, 40, 6, C.yellow);
  return {};
});
def('gumball', (b, rng) => {
  b.cyl(0, 0, 0, 4, 14, C.red, 14);
  b.cyl(0, 0, 4, 80, 4, C.red, 10);
  b.box(-12, 80, -12, 12, 100, 12, C.red);
  b.box(-4, 86, 12, 4, 92, 13, S.chrome);
  b.sph(0, 118, 0, 20, '#d8eef8');
  for (let i = 0; i < 14; i++) { const a = rng() * P * 2, r = rr(rng, 6, 16); b.sph(Math.sin(a) * r, rr(rng, 104, 128), Math.cos(a) * r + 6, 4, pick(rng, PACK)); }
  b.cyl(0, 0, 136, 141, 6, C.red, 12);
  return {};
});
def('flowerBuckets', (b, rng) => {
  b.box(-60, 0, -25, 60, 50, 25, C.woodD);
  b.box(-60, 50, -30, 60, 54, 30, C.wood);
  for (let i = 0; i < 4; i++) {
    const x = -45 + i * 30, c = pick(rng, [C.red, C.pink, C.yellow, C.white, C.purple, C.orange]);
    b.cyl(x, 0, 54, 76, 11, C.metal, 12);
    for (let k = 0; k < 6; k++) { const a = k * 1.05, px = x + Math.sin(a) * 5, pz = Math.cos(a) * 5; b.tube([px, 74, pz], [px * 1.04, 98 + k * 2, pz * 1.4], 0.6, C.green, 4); b.sph(px * 1.04, 100 + k * 2, pz * 1.4, 4, c); }
  }
  return { solids: [[-62, 0, -32, 62, 112, 32]] };
});
def('atm', (b) => {
  b.box(-35, 0, -25, 35, 160, 25, C.greyL);
  b.box(-30, 100, 25, 30, 140, 26, C.blue);
  b.box(-22, 108, 26, 22, 134, 26.4, C.sky);
  b.box(-26, 80, 25, 26, 98, 32, C.greyD);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) b.box(-14 + i * 10, 98.2, 26 + r * 2, -8 + i * 10, 99, 27.6 + r * 2, C.white);
  b.box(-34, 150, -26, 34, 160, 26, C.green);
  return {};
});
def('promoStack', (b, rng) => { // a pyramid of tins with a sale sign
  const c = pick(rng, PACK), c2 = pick(rng, PACK);
  for (let r = 0; r < 4; r++) for (let i = 0; i <= 3 - r; i++) for (let k = 0; k <= 3 - r; k++) {
    const x = (i - (3 - r) / 2) * 9, z = (k - (3 - r) / 2) * 9, y = r * 11;
    b.cyl(x, z, y, y + 11, 4.2, c, 10); b.cyl(x, z, y + 3, y + 8, 4.25, c2, 10);
  }
  b.cyl(22, 20, 0, 70, 1.2, C.greyD, 6);
  b.box(8, 70, 19, 36, 90, 21, C.yellow);
  b.box(12, 74, 21, 32, 86, 21.4, C.red);
  return {};
});

// Small grocery things for belts, trolleys and the café (no lookalikes of the objects to find).
def('cannedTin', (b, rng) => { const c = pick(rng, PACK); b.cyl(0, 0, 0, 11, 3.6, c, 12); b.cyl(0, 0, 3, 8, 3.65, pick(rng, PACK), 12); return {}; });
def('eggBox', (b) => { b.box(-8, 0, -5, 8, 5, 5, C.card); for (let i = 0; i < 3; i++) b.sph(-5 + i * 5, 5.3, 0, 2, C.cardD, 2, 1); return {}; });
def('cheeseWedge', (b) => { b.slab('wedge', [-6, -5, 6, -5, -6, 5], 0, 5, S.cheese); b.sph(-2, 5, -1, 0.9, C.butter, 0.9, 0.3, 6, 4); return {}; });
def('shoppingList', (b, rng) => { b.box(-4, 0, -6, 4, 0.3, 6, C.paper); for (let i = 0; i < 5; i++) b.box(-3, 0.3, -4.5 + i * 2, rr(rng, -1, 3), 0.45, -4 + i * 2, C.blue); return {}; });

// A shopper pushing a full trolley (the trolley's child seat is still a surface).
def('trolleyShopper', (b, rng) => {
  const r = MODELS.trolley(b, rng, {});
  b.at(0, 0, -74, 0); MODELS.critterPush(b, rng, {}); b.pop();
  return { tops: r.tops, slots: r.slots, solids: [[-27, 0, -47, 27, 44, 41], [-24, 0, -100, 24, 150, -50]] };
});

// Special-offer table: a skirted table with a sign; the top is a surface.
def('offerTable', (b, rng) => {
  const c = pick(rng, [C.red, C.yellow, C.blue, C.green]);
  b.box(-80, 0, -45, 80, 72, 45, c);
  b.box(-82, 72, -47, 82, 76, 47, C.white);
  b.box(-80, 20, 45, 80, 40, 45.4, tint(c, 0.5));
  b.cyl(70, -38, 76, 140, 1.2, C.greyD, 6);
  b.box(50, 140, -40, 90, 166, -36, C.yellow);
  b.box(56, 146, -36, 84, 160, -35.6, C.red);
  for (let i = 0; i < 3; i++) { b.at(-50 + i * 30, 76, -25, 0); MODELS.cannedTin(b, rng); b.pop(); }
  return { tops: [[-78, 78, -10, 44, 76, 1, 'display']], solids: [[-82, 0, -47, 82, 76, 47], [48, 76, -42, 92, 166, -34]] };
});

// Board of hooks at the service desk (lost property): keys can hang from the hooks.
def('keyHooks', (b, rng) => {
  b.box(-45, 0, 0, 45, 50, 2.5, C.woodL);
  b.box(-40, 42, 2.5, 40, 48, 2.8, C.red);
  const slots = [];
  for (let i = 0; i < 6; i++) {
    const x = -37 + i * 14.8;
    b.box(x - 0.6, 30, 2.5, x + 0.6, 31.2, 6, C.metal); b.box(x - 0.6, 31.2, 5, x + 0.6, 33, 6, C.metal);
    slots.push([x, 31, 6, 0, 1, -P / 2, -P / 2]);
    if (rng() < 0.35) { b.box(x - 4, 14, 3, x + 4, 30, 3.6, pick(rng, [C.white, C.yellow, C.sky])); } // a ticket
  }
  return { solids: [[-45, 0, 0, 45, 50, 7]], slots: { hang_carKeys: slots } };
});
// Grocery bag (paper or reusable) with things poking out; a teddy can be tucked in.
def('groceryBag', (b, rng) => {
  const reuse = rng() < 0.5, c = reuse ? pick(rng, [C.green, C.blue, C.red, C.purple]) : C.card;
  b.box(-14, 0, -9, 14, 32, 9, c);
  if (reuse) for (const s of [-1, 1]) b.at(0, 32, s * 8, 0).rot(P / 2, 0, 0).arc(0, 0, 0, 8, 0.9, tint(c, -0.2), P, 0).pop().pop();
  else b.box(-14, 30, -9.2, 14, 32, 9.2, C.cardD);
  const pick2 = [() => b.at(-5, 28, 2, 0.3).rot(0.3, 0, 0).cyl(0, 0, 0, 18, 3, S.bread, 10).pop().pop(), () => b.cyl(6, -2, 26, 40, 2.4, pick(rng, PACK), 10).cone(6, -2, 40, 46, 2.4, 0.4, pick(rng, PACK), 8),
    () => b.box(-10, 26, -5, 0, 44, 3, pick(rng, PACK)), () => b.tube([5, 26, 3], [9, 50, -2], 1.6, C.lime, 6).sph(9, 52, -2, 3.5, C.leaf)];
  pick(rng, pick2)(); if (rng() < 0.6) pick(rng, pick2)();
  return { solids: [[-15, 0, -10, 15, 32, 10]], slots: { tuck_teddy: [[2, 27, 2, 0.6, 0.8]] } };
});
// A shopping basket left on the floor, a few things in it.
def('shopBasket', (b, rng) => {
  const c = pick(rng, [C.red, C.green, C.blue]);
  b.box(-22, 0, -15, 22, 20, 15, c);
  b.box(-20, 2, -13, 20, 20.2, 13, tint(c, -0.25));
  for (let i = 0; i < 3; i++) packet(b, rng, rr(rng, -12, 12), 2, rr(rng, -6, 6), 8, rr(rng, 10, 20), 6, pick(rng, PACK));
  b.tube([-14, 20, 0], [-10, 34, 0], 1, C.dark, 6); b.tube([14, 20, 0], [10, 34, 0], 1, C.dark, 6); b.tube([-10, 34, 0], [10, 34, 0], 1, C.dark, 6);
  return {};
});
// Litter and lost bits on the floor: one-offs that are not things to find, so an odd
// object on its own is not a giveaway.
def('receipt', (b, rng) => { b.at(0, 0, 0, rng() * P).box(-3, 0, -8, 3, 0.2, 8, C.white).box(-2, 0.2, -6, rr(rng, -1, 2), 0.3, -5.5, C.greyD).box(-2, 0.2, -3, rr(rng, -1, 2), 0.3, -2.5, C.greyD).pop(); return {}; });
def('coupon', (b, rng) => { b.at(0, 0, 0, rng() * P).box(-6, 0, -4, 6, 0.2, 4, C.yellow).box(-4, 0.2, -2, 4, 0.3, 0, C.red).pop(); return {}; });
def('bananaPeel', (b, rng) => { b.at(0, 0, 0, rng() * P); for (let i = 0; i < 3; i++) b.at(0, 0.8, 0, i * 2.1).sph(4, 0, 0, 4.5, '#f2d24a', 0.8, 1.6, 8, 5).pop(); b.sph(0, 1.2, 0, 1.6, C.brown); b.pop(); return {}; });
def('glove', (b, rng) => { const c = pick(rng, [C.red, C.blue, C.purple, C.green]); b.at(0, 0, 0, rng() * P).box(-4, 0, -5, 4, 1.4, 4, c); for (let i = 0; i < 4; i++) b.box(-3.6 + i * 2, 0, 4, -2.4 + i * 2, 1.2, 8, c); b.box(4, 0, -2, 7, 1.2, 0, c); b.box(-4.2, 0, -7, 4.2, 1.6, -5, tint(c, 0.4)); b.pop(); return {}; });
def('lollipop', (b, rng) => { b.at(0, 0, 0, rng() * P).tube([0, 0.5, 0], [10, 0.5, 0], 0.4, C.white, 6).cyl(12, 0, 0, 1, 3, pick(rng, [C.red, C.pink, C.lime, C.orange]), 12).pop(); return {}; });
def('spill', (b, rng) => { const c = pick(rng, [C.tan, C.yellow, C.butter]); for (let i = 0; i < 8; i++) b.sph(rr(rng, -10, 10), 0.6, rr(rng, -8, 8), rr(rng, 1, 1.8), c, 0.6, rr(rng, 1, 1.8), 6, 4); b.box(-6, 0, -4, 4, 2, 3, pick(rng, PACK)); return {}; });
def('squashedBox', (b, rng) => { const c = pick(rng, PACK); b.at(0, 0, 0, rng() * P).rot(0, 0, 0.1).box(-8, 0, -5, 8, 3, 5, c).box(-6, 3, -3, 6, 3.2, 1, tint(c, 0.5)).pop().pop(); return {}; });
def('fallenFruit', (b, rng) => { b.sph(0, 4, 0, 4, pick(rng, [C.red, S.orange, S.lemon, C.lime])); return {}; });
def('flyer', (b, rng) => { b.at(0, 0, 0, rng() * P).box(-7, 0, -10, 7, 0.2, 10, C.white).box(-6, 0.2, -9, 6, 0.3, -2, pick(rng, [C.red, C.blue, C.green])).box(-6, 0.2, 0, 2, 0.3, 8, C.yellow).pop(); return {}; });
