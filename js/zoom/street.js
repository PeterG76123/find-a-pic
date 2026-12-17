// Zoom journey stage: the Street. One suburban street running across the picture, with the
// houses on both sides: front gardens, driveways and letterboxes by the footpath, and deep
// back gardens full of sheds, trampolines, pools, veggie patches and washing. One end has
// the corner shop, the other side a little playground. The house in the middle (its front
// porch facing us) is the one the next stage dives into.
//
// Each lot is a section; the road and the two footpaths are sections too. Drawn in the
// building levels' units (1 unit = 1 cm), so the gardens reuse their furniture and critters.
import { World } from '../world.js';
import { projU, projV } from '../gl.js';
import { C, MODELS, def, mulberry32, pick, rr } from '../kit.js';
import { SC } from './kit-city.js';
import '../kit-decor.js';
import '../kit-furn.js';
import '../kit-home.js';
import '../kit-school.js';
import '../kit-shop.js';
import '../kit-critters.js';

const SETS = [['st_gnome', 20], ['st_cat', 20], ['st_skateboard', 20], ['st_wateringCan', 20], ['st_birdhouse', 20], ['st_boots', 15], ['st_kite', 12], ['st_bike', 10]];
const TYPES = SETS.map((s) => s[0]);
const P = Math.PI;

// The floor is L x L; the picture is the biggest 4:3 rectangle that sees only floor (so the
// street runs corner to corner). It is set back from the origin to fit the depth range.
const L = 8000, F0 = -2540, F1 = F0 + L;
const PA = 0.32 * L, PB = 0.24 * L, PVC = 0.455 * (F0 + F1);
const PIC = { u0: -PA, u1: PA, v0: PVC - PB, v1: PVC + PB };
const W = PIC.u1 - PIC.u0, H = PIC.v1 - PIC.v0;
const o = (v) => v + F0; // local layout coordinates (0..L) to world
// The street along x: road, kerbs and footpaths (local z), then the lots on each side.
const RZ0 = 3950, RZ1 = 4650; // the road
const FB = 3750, FF = 4850; // footpaths: back side from FB to RZ0, front side from RZ1 to FF
const LOT = 1300, LOT0 = 3350; // lot width, and where the middle (home) lot starts
const inPicPt = (x, y, z, m = 0) => { const u = projU(x, y, z), v = projV(x, y, z); return u > PIC.u0 - m && u < PIC.u1 + m && v > PIC.v0 - m && v < PIC.v1 + m; };

// Neighbours: the critters of the other levels, but no cat people here (cats are to find).
const NOCAT = ['bear', 'bunny', 'mouse', 'dog', 'pig', 'frog', 'fox', 'panda', 'bunny', 'bear'];
for (const [n, base] of [['st_critter', 'critter'], ['st_critterWave', 'critterWave'], ['st_critterCarry', 'critterCarry'], ['st_critterSit', 'critterSit'], ['st_kid', 'kid'], ['st_kidWave', 'kidWave'], ['st_kidCarry', 'kidCarry']]) {
  def(n, (b, rng, op = {}) => MODELS[base](b, rng, { ...op, sp: pick(rng, NOCAT) }));
}

export const STAGE = {
  id: 'zoom-street', version: 2, bestFrom: 1, name: 'The Street', short: 'Street',
  blurb: 'One suburban street: front gardens, driveways, back yards with pools and sheds, a corner shop and a playground.',
  targets: TYPES, perType: Object.fromEntries(SETS), active: 3, stars: [25 * 60, 45 * 60], sky: 0xcfe9f7,
  build,
};

function build(gl, seed) {
  const w = new World(gl, seed ^ 0x57ee7, PIC);
  const lay = mulberry32(seed ^ 0x5eed5);
  const caps = {};
  const put = (name, x, z, rot = 0, op = {}, y = 0) => (inPicPt(o(x), y, o(z), 600) ? w.put(name, o(x), y, o(z), rot, op) : null);
  const fill = (r, items, op = {}) => w.fill([o(r[0]), o(r[1]), o(r[2]), o(r[3])], items, { walls: op.walls || [], tries: op.tries || 80, maxFails: op.maxFails || 30, caps, y: op.y ?? 0 });
  const floor = (x0, z0, x1, z1, col, op = {}) => w.floor(o(x0), o(z0), o(x1), o(z1), col, op);
  const sections = []; // [kind suffix] by index
  // Tops added between mark() and tag(k) get '@k' added to their kind (the section they are in).
  let mark = 0;
  const begin = () => { mark = w.tops.length; };
  const tag = (k) => { for (let i = mark; i < w.tops.length; i++) if (!w.tops[i].kind.includes('@')) w.tops[i].kind += '@' + k; mark = w.tops.length; };

  // ------------------------------------------------------------ ground, road, footpaths
  floor(0, 0, L, L, SC.grass, { topW: 0, under: 6 });
  floor(0, RZ0, L, RZ1, SC.road, { topW: 0, lift: 1, under: 2 });
  for (let x = 120; x < L - 200; x += 400) put('st_roadLines', x + 110, (RZ0 + RZ1) / 2, 0, { w: 220, force: true, noSolid: true }, 1);
  floor(0, FB, L, RZ0, SC.path, { topW: 0, lift: 14, under: 2 });
  floor(0, RZ1, L, FF, SC.path, { topW: 0, lift: 14, under: 2 });
  for (const [z0, z1] of [[FB, RZ0], [RZ1, FF]]) { floor(0, z0 + (z0 === FB ? 0 : 120), L, z0 + (z0 === FB ? 80 : 200), SC.grassD, { topW: 0, y: 14, lift: 0.6, under: 0.5 }); }
  // the road and footpaths are sections of their own
  const secRoad = sections.push('road') - 1, secPathB = sections.push('pathB') - 1, secPathF = sections.push('pathF') - 1;
  begin();
  w.addTop(o(0), o(L), o(FB + 90), o(RZ0 - 10), 14, 0.5, 'path@' + secPathB);
  w.addTop(o(0), o(L), o(RZ1 + 10), o(FF - 130), 14, 0.5, 'path@' + secPathF);
  // street trees, lamps, a bus stop and a postbox on the nature strips
  for (let x = 200; x < L - 100; x += rr(lay, 360, 560)) {
    const back = lay() < 0.5, z = back ? FB + 40 : FF - 160 + 0;
    const k = lay();
    if (k < 0.45) put('st_tree', x, back ? FB + 40 : RZ1 + 160, lay() * 6, {}, 14);
    else if (k < 0.75) put('st_lamp', x, back ? RZ0 - 30 : RZ1 + 30, back ? 0 : P, {}, 14);
    void z;
  }
  put('st_postbox', 2600, RZ1 + 60, 0, {}, 14);
  put('st_bench', 5200, FB + 60, 0, {}, 14);
  tag(secPathB);
  // cars parked along both kerbs, some driving; a few neighbours on the footpaths
  begin();
  for (const side of [-1, 1]) for (let x = rr(lay, 100, 500); x < L - 300; x += rr(lay, 650, 1300)) {
    const z = side < 0 ? RZ0 + 115 : RZ1 - 115;
    put('car', x, z, side < 0 ? P / 2 : -P / 2, { col: pick(lay, [C.red, C.blue, C.green, C.white, C.purple, C.teal, C.greyL, C.navy, C.pink]) }, 1);
  }
  fill([0, FB + 90, L, RZ0 - 10], [['st_critter', 2, { jitter: P, max: 6 }], ['st_critterWave', 1, { jitter: P, max: 3 }], ['st_kid', 1, { jitter: P, max: 3 }], ['pramParent', 0.6, { jitter: 0.3, max: 2 }], ['st_critterCarry', 0.6, { jitter: P, max: 2 }]], { y: 14, tries: 60 });
  fill([0, RZ1 + 10, L, FF - 130], [['st_critter', 2, { jitter: P, max: 6 }], ['st_kidWave', 1, { jitter: P, max: 3 }], ['dogTied', 0.4, { max: 1 }], ['st_critterCarry', 0.6, { jitter: P, max: 2 }]], { y: 14, tries: 60 });
  w.addTop(o(0), o(L), o(RZ0 + 40), o(RZ1 - 40), 1, 0.15, 'road@' + secRoad);
  tag(secRoad);

  // ------------------------------------------------------------ the lots
  const lots = [];
  for (let k = -3; k <= 3; k++) {
    const x0 = LOT0 + k * LOT, x1 = x0 + LOT;
    if (x1 < -200 || x0 > L + 200) continue;
    for (const side of ['back', 'front']) {
      const zFront = side === 'back' ? FB : FF; // where the lot meets the footpath
      // is enough of the lot in the picture?
      const zMid = side === 'back' ? FB - 1200 : FF + 1200;
      if (!inPicPt(o((x0 + x1) / 2), 0, o(zMid), -100) && !inPicPt(o((x0 + x1) / 2), 0, o(zFront + (side === 'back' ? -300 : 300)), -50)) continue;
      lots.push({ x0, x1, side, k, zFront });
    }
  }
  // the corner shop and the playground take one lot each, away from the middle
  const shopLot = lots.find((l) => l.side === 'back' && l.k === 2) || lots.find((l) => l.side === 'back' && l.k === -2);
  const playLot = lots.find((l) => l.side === 'front' && l.k === -1) || lots.find((l) => l.side === 'front' && l.k === 1);
  let homeHouse = null;
  for (const lot of lots) {
    const sec = sections.push('lot') - 1;
    begin();
    const kind = lot === shopLot ? 'shop' : lot === playLot ? 'play' : 'house';
    const r = buildLot(lot, kind, { put, fill, floor, lay, w, o });
    if (lot.k === 0 && lot.side === 'back') homeHouse = r;
    tag(sec);
  }

  w.flush();

  // ------------------------------------------------------------ the things to find
  const BASE = {
    st_gnome: { lawnF: 3, lawnB: 3, bed: 1.5, porch: 1, drive: 0.3, play: 0.5 },
    st_cat: { step: 1.5, porch: 3, sill: 3, fence: 2, fenceTop: 2.5, carRoof: 2, lawnB: 0.8, lawnF: 0.6, tramp: 1.5, garageRoof: 1.5, shopRoof: 1, bench: 1.5, path: 0.3 },
    st_skateboard: { drive: 3, path: 2.5, porch: 1.5, lawnF: 0.8, lawnB: 0.6, play: 2, road: 0.4 },
    st_wateringCan: { lawnB: 2.5, lawnF: 1.5, bed: 2, porch: 1, veg: 3, drive: 0.4 },
    st_birdhouse: { lawnB: 3, lawnF: 2, play: 1 },
    st_boots: { porch: 4, step: 4, lawnB: 1, lawnF: 1, drive: 0.6, path: 0.4 },
    st_kite: { treeTop: 4, garageRoof: 2, shopRoof: 1, lawnB: 1, play: 1.5 },
    st_bike: { drive: 3, lawnF: 1.2, lawnB: 1, path: 1.5, play: 2 },
  };
  const kinds = [...new Set(w.tops.map((t) => t.kind))];
  const prefs = {};
  for (const type of TYPES) {
    const k = {};
    for (const kind of kinds) { const cat = kind.split('@')[0]; if (BASE[type][cat]) k[kind] = BASE[type][cat]; }
    prefs[type] = { kinds: k, caps: { '*': 2 }, scale: type === 'st_kite' ? [0.9, 1.3] : type === 'st_gnome' ? [0.9, 1.6] : [0.9, 1.25] };
  }
  w.placeTargets(TYPES, STAGE.perType, prefs, 0.5);
  w.flush();

  const hx = homeHouse ? homeHouse.x : 4000, hz = homeHouse ? homeHouse.z : 2950;
  const home = { u: projU(o(hx), 250, o(hz)) - PIC.u0, v: projV(o(hx), 250, o(hz)) - PIC.v0, r: 620 };
  return { world: w, pic: PIC, W, H, targets: w.targets, sky: STAGE.sky, globeR: Math.min(W, H) * 0.46, home };
}

// One lot: kind 'house' | 'shop' | 'play'. Back lots face +z (the road is in front of them),
// front lots face -z. Returns where the house is.
function buildLot(lot, kind, h) {
  const { x0, x1, side } = lot, { put, fill, floor, lay } = h;
  const back = side === 'back', s = back ? 1 : -1; // s: the direction towards the road
  const xc = (x0 + x1) / 2;
  const zF = lot.zFront; // footpath edge
  const zyard = zF - s * 400; // front garden depth 4 m
  const zh0 = zyard - s * 800; // house depth 8 m
  const zEnd = back ? 0 : 8000; // the far end of the back garden (cropped by the picture)
  const rot = back ? 0 : P; // houses face the road
  const lz = (a, b2) => [Math.min(a, b2), Math.max(a, b2)];
  // lawns: front garden, back garden
  const [fz0, fz1] = lz(zF, zyard), [bz0, bz1] = lz(zh0, zEnd);
  if (kind === 'play') {
    floor(x0 + 10, Math.min(zF, zEnd), x1 - 10, Math.max(zF, zEnd), '#93d46a', { topW: 0.8, kind: 'play', lift: 0.6, under: 0.5 });
    put('climbFrame', xc - 250, zF + s * -700, rot);
    put('swings', xc + 300, zF + s * -700, rot + P / 2);
    put('sandpit', xc - 300, zF + s * -1500, 0);
    put('picnicTable', xc + 280, zF + s * -1500, P / 2);
    put('st_tree', x0 + 150, zF - s * 300, 0); put('st_tree', x1 - 150, zF - s * 2100, 0); put('st_swingTree', xc, zF - s * 2300, 0);
    put('st_bench', xc, zF - s * 120, rot);
    fill([x0 + 30, Math.min(zF, zEnd) + 30, x1 - 30, Math.max(zF, zEnd) - 30], [['st_kid', 2, { jitter: P, max: 6 }], ['st_kidWave', 2, { jitter: P, max: 5 }], ['st_critter', 1, { jitter: P, max: 3 }], ['st_shrub', 2, { max: 6 }], ['st_flowerBed', 0.6, { max: 2 }], ['st_birdbath', 0.3, { max: 1 }], ['pramParent', 0.4, { max: 1 }]], { tries: 140 });
    put('st_paling', x0 + 4, (zF + zEnd) / 2, P / 2, { w: Math.abs(zEnd - zF), col: '#b98a52' });
    return { x: xc, z: zF - s * 900 };
  }
  floor(x0 + 6, fz0, x1 - 6, fz1, '#8fd062', { topW: 0.6, kind: 'lawnF', lift: 0.6, under: 0.5 });
  floor(x0 + 6, bz0, x1 - 6, bz1, '#8ccf62', { topW: 0.6, kind: 'lawnB', lift: 0.6, under: 0.5 });
  if (kind === 'shop') {
    // the corner shop sits right on the footpath, with its car park beside it
    put('st_shop', xc, zF - s * 330, rot, { w: 1100 });
    put('st_bench', xc + 350, zF - s * 40, rot, {}, 14);
    put('dogTied', xc - 420, zF + s * 40, rot, {}, 14);
    put('st_bin', xc + 500, zF - s * 20, rot, {}, 14);
    fill([x0 + 40, Math.min(zF + s * 10, zF + s * 90), x1 - 40, Math.max(zF + s * 10, zF + s * 90)], [['st_critter', 2, { jitter: P, max: 5 }], ['st_critterCarry', 2, { jitter: P, max: 3 }], ['st_kid', 1, { jitter: P, max: 2 }]], { y: 14, tries: 50 });
    // behind the shop: crates, a delivery van... and the back yard
    const zb = zF - s * 900;
    fill([x0 + 60, Math.min(zb, zEnd) + 60, x1 - 60, Math.max(zb, zEnd) - 60], [['boxStack', 2, { max: 5 }], ['pallet', 1, { max: 3 }], ['st_bin', 1.5, { max: 4 }], ['st_tree', 1, { max: 3 }], ['car', 0.8, { max: 2, jitter: 0.05 }], ['st_critterCarry', 1, { jitter: P, max: 2 }], ['wheelbarrow', 0.5, { max: 1 }], ['st_shrub', 1.5, { max: 6 }]], { tries: 140 });
    put('st_paling', x0 + 4, (zb + zEnd) / 2, P / 2, { w: Math.abs(zEnd - zb) });
    return { x: xc, z: zF - s * 330 };
  }
  // ---------------------------------------------------------------- a house
  const hw = rr(lay, 700, 800), hx = xc - 150 + rr(lay, -30, 30);
  const zc = (zyard + zh0) / 2;
  put('st_house', hx, zc, rot, { w: hw, d: 760 });
  // driveway and garage (or a carport) beside the house
  const dx = hx + hw / 2 + 175; // the driveway is always on the right, so neighbours' never meet
  put('st_driveway', dx, zF - s * 600, 0, { w: 300, d: 1180 }, 0.7);
  if (lay() < 0.6) put('st_garage', dx, zh0 + s * 300 + s * 10, rot, { w: 340 });
  if (lay() < 0.75) put('car', dx, zF - s * 330, back ? 0 : P, { col: pick(lay, [C.red, C.blue, C.green, C.white, C.purple, C.teal, C.greyL, C.navy, C.orange]) }, 2.4);
  // front garden: fence or hedge, letterbox, path, flower beds, a tree, the bins out
  const fenceZ = zF - s * 12;
  if (lay() < 0.6) { put('st_picket', (x0 + Math.min(hx, dx) - 160) / 2 + 40, fenceZ, 0, { w: Math.max(200, Math.min(hx, dx) - 160 - x0 - 40) }); }
  else put('st_hedgeRow', (x0 + Math.min(hx, dx) - 160) / 2 + 40, fenceZ - s * 30, 0, { w: Math.max(200, Math.min(hx, dx) - 160 - x0 - 40) });
  put('st_letterbox', hx + 80, zF - s * 50, rot);
  put('st_pathStones', hx, (zF + zyard) / 2, 0, { n: 5 });
  put('st_flowerBed', hx - hw / 2 + 140, zyard - s * 90, rot, { w: 220, d: 70 });
  if (lay() < 0.6) put('st_tree', x0 + 180, (zF + zyard) / 2 + s * 40, lay() * 6);
  else put('st_shrub', x0 + 150, (zF + zyard) / 2, 0);
  put('st_bin', dx + 120 * (dx > hx ? 1 : -1), zF - s * 50, rot);
  // side fences down the lot
  put('st_paling', x0 + 4, (zyard + zEnd) / 2, P / 2, { w: Math.abs(zEnd - zyard) });
  // the back garden: a few big things, then small ones, all different from lot to lot
  const BIG = [['st_shed', 1], ['st_trampoline', 1], ['pool', 0.8], ['st_veggies', 1], ['st_washing', 1], ['st_kennel', 0.8], ['st_paddling', 0.5], ['st_hammock', 0.6], ['st_swingTree', 0.6], ['st_tree', 1.6], ['parasolTable', 0.8], ['st_chooks', 0.7], ['st_cubby', 0.6]];
  const bigList = [];
  while (bigList.length < 5) { const it = pick(lay, BIG); if (!bigList.some((b2) => b2[0] === it[0])) bigList.push([it[0], 1, { max: 1, jitter: 0.1 }]); }
  const ry = [Math.min(zh0 - s * 60, zEnd), Math.max(zh0 - s * 60, zEnd)];
  fill([x0 + 30, ry[0] + 20, x1 - 30, ry[1] - 20], bigList, { tries: 40, maxFails: 15 });
  fill([x0 + 30, ry[0] + 20, x1 - 30, ry[1] - 20], [['st_tree', 1.5, { max: 3 }], ['st_shrub', 2, { max: 6 }], ['st_flowerBed', 1, { max: 3 }], ['sunLounger', 0.6, { max: 2 }], ['bbq', 0.5, { max: 1 }], ['st_birdbath', 0.4, { max: 1 }], ['st_mower', 0.4, { max: 1 }], ['wheelbarrow', 0.4, { max: 1 }], ['st_hose', 0.5, { max: 1 }], ['st_compost', 0.4, { max: 1 }],
    ['st_critter', 0.8, { jitter: P, max: 2 }], ['st_kid', 0.8, { jitter: P, max: 2 }], ['st_kidWave', 0.6, { jitter: P, max: 2 }], ['st_critterWave', 0.4, { jitter: P, max: 1 }], ['st_critterSit', 0.3, { max: 1 }]], { tries: 120, maxFails: 40 });
  // and a few in the front garden
  fill([x0 + 30, fz0 + 20, x1 - 30, fz1 - 20], [['st_shrub', 1, { max: 3 }], ['st_flowerBed', 0.6, { max: 1 }], ['st_critter', 0.5, { jitter: P, max: 1 }], ['st_kid', 0.4, { jitter: P, max: 1 }], ['st_birdbath', 0.2, { max: 1 }]], { tries: 30, maxFails: 12 });
  return { x: hx, z: zc };
}
