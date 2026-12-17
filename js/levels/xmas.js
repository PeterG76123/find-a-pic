// Level 2: Santa's Workshop.
// A different shape from the office: a staircase-shaped log building (cells of 5 m where
// i + j <= 5 are indoors) with a snowy yard round its front edge, and hardly any walls
// inside. Zones are told apart by their floors and furniture instead:
//   - an L-shaped gingerbread bakery in the back corner, closed off by shop counters,
//   - a round plaza in the middle with the giant tree, a toy train going round it and benches,
//   - the wrapping line along the back wall: a long conveyor belt of presents,
//   - Santa's office (the only walled room) at the far end of the back wall,
//   - the toy workshop along the other back wall, benches in columns,
//   - a toy-testing corner,
//   - outside in the snow: the sleigh runway with the reindeer team, a frozen pond with
//     skating elves, a fenced reindeer paddock, an igloo, pine trees and lamp posts.
// The objects to find and the clutter rules are in kit-xmas.js.
import { World, pictureFor } from '../world.js';
import { C, TARGET_INFO, pick, rr, tint, mulberry32 } from '../kit.js';
import '../kit-decor.js';
import '../kit-furn.js';
import '../kit-groups.js';
import { setCritterTheme } from '../kit-critters.js';
import { X } from '../kit-xmas.js';

// The sets of objects to find, in order (3 on the list at a time). None of these appear as scenery.
const SETS = [['candyCane', 20], ['bell', 20], ['gingerbread', 20], ['cocoaMug', 20], ['snowmanToy', 20], ['toyDrum', 15], ['rubberDuck', 12], ['jackInBox', 10]];
const TYPES = SETS.map((s) => s[0]);
const notTarget = (list) => list.filter((n) => !TYPES.includes(n));
TARGET_INFO.cocoaMug = { label: 'Cocoa mugs', icon: { rot: 0.3 } };
TARGET_INFO.snowmanToy = { label: 'Snowmen', icon: { rot: 0.785 } };
TARGET_INFO.toyDrum = { label: 'Drums', icon: { rot: 0.4 } };
TARGET_INFO.rubberDuck = TARGET_INFO.rubberDuck || { label: 'Rubber ducks', icon: { rot: 0.5 } };
TARGET_INFO.jackInBox = { label: 'Jack-in-the-boxes', icon: { rot: 0.785 } };

const L = 3000, WALL_H = 290;
const PIC = pictureFor(L, WALL_H);
const P = Math.PI;

// ---------------------------------------------------------------- what goes where
const TOYS = notTarget(['toyRobot', 'dinoToy', 'rubberDuck', 'toyCar', 'toySoldier', 'rockingHorse', 'toyTrain', 'toyDrum', 'toyBlocks', 'toyBall', 'jackInBox', 'snowmanToy', 'rubiksCube']);
const BENCH = notTarget([...TOYS, ...TOYS, 'hammer', 'screwdriver', 'paintPot', 'paintPot', 'woodBits', 'screwJar', 'cocoaMug', 'lantern', 'present', 'presentSmall']);
const PAINT = notTarget([...TOYS, 'paintPot', 'paintPot', 'paintPot', 'screwJar', 'cocoaMug', 'woodBits']);
const WRAP = notTarget(['present', 'present', 'presentSmall', 'presentSmall', 'ribbonSpool', 'ribbonSpool', 'paperRoll', 'giftTags', 'scissors', 'stockingSmall', 'cocoaMug']);
const KITCHEN = notTarget(['mixingBowl', 'mixingBowl', 'rollingPin', 'flourBag', 'sprinkleJar', 'sprinkleJar', 'milkGlass', 'cookiePlate', 'cocoaMug', 'cookieJar',
  'cakeStand', 'plateStack', 'herbPots', 'teaBox', 'fruitBowl', 'cupcake', 'poinsettia']);
const CAFE = notTarget(['cocoaMug', 'cocoaMug', 'milkGlass', 'cookiePlate', 'cupcake', 'lantern', 'poinsettia', 'tinyTree', 'pineCones']);
const DESK = notTarget(['niceList', 'quill', 'letterPile', 'letterPile', 'globeDesk', 'snowGlobe', 'lantern', 'cocoaMug', 'milkGlass', 'cookiePlate', 'photoFrame', 'tinyTree', 'book', 'hourglass']);
const SORT = notTarget(['letterPile', 'letterPile', 'letterPile', 'envelope', 'notepad', 'stickies', 'lantern', 'cocoaMug', 'presentSmall', 'book']);
const MANTEL = notTarget(['lantern', 'tinyTree', 'snowGlobe', 'photoFrame', 'pineCones', 'poinsettia', 'toySoldier', 'alarmClock', 'snowmanToy']);
const SHELF = notTarget([...TOYS, 'ornamentBox', 'pineCones', 'book', 'present', 'presentSmall', 'lantern', 'snowGlobe']);
const SILL = notTarget(['poinsettia', 'lantern', 'snowmanToy', 'tinyTree', 'pineCones', 'snowGlobe', 'toySoldier', 'cocoaMug']);
const SIDE = notTarget(['cocoaMug', 'cookiePlate', 'book', 'pineCones', 'lantern', 'poinsettia', 'boardGame', 'snowGlobe', 'tinyTree']);

// Floor props by zone: [name, weight, {wall, jitter, face, max, o, kind}]
const walkers = (n) => [['critter', 2, { jitter: P, max: n }], ['critterWave', 0.6, { jitter: P, max: 2 }], ['critterCarry', 1, { jitter: P, max: 2 }],
  ['critterUse_bell', 0.5, { face: 0.75, max: 1 }], ['critterUse_cocoaMug', 0.5, { face: 0.75, max: 1 }],
  ['critterUse_gingerbread', 0.4, { face: 0.75, max: 1 }], ['critterUse_toyDrum', 0.3, { face: 0.75, max: 1 }], ['critterUse_snowmanToy', 0.25, { face: 0.75, max: 1 }],
  ['critterUse_jackInBox', 0.2, { face: 0.75, max: 1 }], ['ladderElf', 0.25, { max: 1 }]];
const LITTER = notTarget(['paperScrap', 'paperScrap', 'ribbonCurl', 'ribbonCurl', 'tinsel', 'confetti', 'crumbs', 'giftTags', 'pineNeedles']);
const WORKSHOP_LITTER = notTarget(['woodShavings', 'woodShavings', 'paperScrap', 'ribbonCurl', 'crumbs', 'tinsel']);
const ZONE_FILL = {
  bakery: [...walkers(3), ['cocoaSet', 1.5, { max: 2 }], ['flourSacks', 1, { max: 2, jitter: 0.4 }], ['bakeRack', 0.8, { max: 1 }], ['woodPile', 0.4, { max: 1 }]],
  plaza: [...walkers(6), ['cocoaSet', 2, { max: 3 }], ['presentPile', 1, { max: 3, jitter: 0.5 }], ['santaSack', 0.8, { max: 2 }], ['nutcracker', 0.8, { max: 2 }],
    ['toyChest', 0.6, { max: 1 }], ['rockingHorseBig', 0.5, { max: 1, jitter: P }], ['sled', 0.5, { max: 1, jitter: 0.6 }], ['pineTree', 0.6, { max: 2 }]],
  wrap: [...walkers(5), ['wrapStation', 2, { max: 4 }], ['rollBin', 1, { max: 3 }], ['presentPile', 1, { max: 3, jitter: 0.5 }], ['mailSack', 1, { max: 3, jitter: P }],
    ['santaSack', 0.6, { max: 2 }], ['parcelPile', 0.6, { max: 1, jitter: 0.5 }], ['mailCart', 0.5, { max: 1, jitter: 0.4 }]],
  office: [['treeCorner', 1, { max: 1 }], ['globeStand', 0.8, { max: 1 }], ['grandfatherClock', 0.6, { wall: 1, max: 1 }], ['mailSack', 1, { max: 2, jitter: P }],
    ['santaSack', 0.6, { max: 1 }], ['presentPile', 0.6, { max: 1 }], ['dogBed', 0.5, { max: 1, jitter: P }], ['critter', 0.6, { jitter: P, max: 2 }],
    ['sideTable', 0.6, { kind: 'sideTable', max: 1 }], ['pigeonholes', 0.8, { wall: 1, kind: 'pigeonholes', max: 1 }], ['toyShelf', 0.6, { wall: 1, max: 1 }]],
  workshop: [...walkers(6), ['toyShelf', 1.5, { max: 4 }], ['toyChest', 1, { max: 3 }], ['presentPile', 1, { max: 2 }], ['rollBin', 0.6, { max: 1 }],
    ['woodPile', 0.6, { max: 2, jitter: 0.4 }], ['santaSack', 0.5, { max: 1 }], ['rockingHorseBig', 0.5, { max: 1, jitter: P }]],
  play: [...walkers(3), ['dollHouse', 1, { max: 2, jitter: 0.5 }], ['easelArt', 1, { max: 2, jitter: 0.6 }], ['toyChest', 1, { max: 2 }], ['rockingHorseBig', 1, { max: 2, jitter: P }],
    ['toyShelf', 0.8, { max: 1 }], ['presentPile', 0.6, { max: 1 }]],
  outside: [['snowballFight', 0.8, { max: 1 }], ['critter', 1.5, { jitter: P, max: 3 }], ['critterCarry', 0.6, { jitter: P, max: 1 }], ['pineTree', 2, { max: 3 }], ['snowPile', 1.5, { max: 2, jitter: P }],
    ['lampPost', 0.8, { max: 1 }], ['parkBench', 0.8, { max: 1, jitter: 0.5, kind: 'parkBench' }], ['sled', 0.6, { max: 1, jitter: P }], ['woodPile', 0.5, { max: 1, jitter: 0.5 }],
    ['snowballs', 0.6, { max: 1, jitter: P }], ['presentPile', 0.5, { max: 1 }], ['hayBale', 0.4, { max: 1, jitter: 0.5 }], ['stallSign', 0.3, { max: 1 }]],
  paddock: [['reindeer', 2, { jitter: P, max: 3 }], ['hayCorner', 1.5, { max: 1 }], ['hayBale', 1, { jitter: 0.4, max: 2 }], ['carrotBucket', 1, { max: 2 }], ['trough', 0.6, { max: 1 }]],
};
const one = (name, wt = 1, o = {}) => [name, wt, { max: 1, ...o }];
const SPARE_IN = [one('pineTree'), one('santaSack'), one('presentPile', 1, { o: { n: 3 } }), one('nutcracker', 0.6), one('woodPile', 0.5),
  one('toyChest', 0.5), one('critter', 1, { jitter: P }), one('critterCarry', 1, { jitter: P }), one('rollBin', 0.4), one('mailSack', 0.4, { jitter: P })];
const SPARE_OUT = [one('pineTree'), one('snowPile', 1, { jitter: P }), one('snowballs', 0.6), one('critter', 1, { jitter: P }), one('lampPost', 0.5)];
const CAPS = {
  reindeer: 7, nutcracker: 5, lampPost: 12, sled: 4, rockingHorseBig: 3, dollHouse: 2, woodPile: 5, toyChest: 6, santaSack: 8, presentPile: 14,
  pineTree: 18, treeCorner: 2, cocoaSet: 6, hayCorner: 2, mailSack: 8, critterUse_bell: 3, critterUse_cocoaMug: 3, critterUse_gingerbread: 3, critterUse_toyDrum: 2, critterUse_snowmanToy: 2, critterUse_jackInBox: 2, ladderElf: 3, snowballFight: 1, wrapStation: 4, rollBin: 5, toyShelf: 7,
  carrotBucket: 3, trough: 2, easelArt: 2, globeStand: 1, grandfatherClock: 1, dogBed: 1, flourSacks: 2, bakeRack: 3, mailCart: 1, parcelPile: 2,
  pigeonholes: 2, hayBale: 5, sideTable: 2, snowPile: 10, parkBench: 6, snowballs: 4, stallSign: 2,
};

export const xmasLevel = {
  id: 'xmas',
  version: 10,
  name: "Santa's Workshop",
  blurb: 'Elves making, baking and wrapping: the workshop, bakery, post room, stable and sleigh.',
  targets: TYPES,
  perType: Object.fromEntries(SETS),
  active: 3,
  stars: [25 * 60, 45 * 60],
  sky: 0xd6e4f5,
  build,
};

function build(gl, seed) {
  setCritterTheme('elf');
  try { return buildScene(gl, seed); } finally { setCritterTheme(null); }
}

function buildScene(gl, seed) {
  const w = new World(gl, seed, PIC);
  const lay = mulberry32(seed ^ 0x5eed1225);
  const CELL = 500, N = 6;
  const inside = (i, j) => i + j <= 5;
  const ZONES = {
    bakery: [[0, 0], [1, 0], [0, 1]], plaza: [[1, 1], [2, 1], [1, 2], [2, 2]], wrap: [[2, 0], [3, 0], [3, 1]], office: [[4, 0], [5, 0], [4, 1]],
    workshop: [[0, 2], [0, 3], [0, 4], [0, 5], [1, 3], [1, 4]], play: [[2, 3], [3, 2]],
  };
  const zoneOf = {};
  for (const [z, cells] of Object.entries(ZONES)) for (const [i, j] of cells) zoneOf[i + ',' + j] = z;

  // ------------------------------------------------------------ floors: one look per zone, snow outside
  const FLOOR = {
    bakery: [C.white, '#f6c9c3', 50], plaza: [C.woodL, tint(C.woodL, -0.08), 50], wrap: [C.butter, tint(C.butter, -0.07), 100],
    office: ['#e9a99b', '#dd9688', 100], workshop: [C.wood, tint(C.wood, 0.1), 40], play: [C.mint, tint(C.mint, -0.07), 100],
  };
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x0 = i * CELL, z0 = j * CELL;
    if (inside(i, j)) { const zone = zoneOf[i + ',' + j], [c, c2, t] = FLOOR[zone]; w.floor(x0, z0, x0 + CELL, z0 + CELL, c, { tile: t, col2: c2, topW: 0.03, kind: zone === 'workshop' ? 'workFloor' : 'xmasFloor' }); }
    else w.floor(x0, z0, x0 + CELL, z0 + CELL, X.snow, { tile: 125, col2: C.white, topW: 0 });
  }

  // ------------------------------------------------------------ outside walls (snowy windows)
  const BW = L + 16, xc = BW / 2 - 16, wallCol = '#e9cfa6';
  w.put('backWall', xc, 0, 0, 0, {
    w: BW, h: WALL_H, col: wallCol, force: true, kind: 'sill', winter: true,
    windows: [[110, 300], [1080, 1260], [1560, 1740], [2200, 2400]].map(([a, b]) => [a - xc, b - xc]),
  });
  w.put('backWall', 0, 0, xc, P / 2, {
    w: BW, h: WALL_H, col: tint(wallCol, -0.04), force: true, kind: 'sill', winter: true,
    windows: [[620, 800], [1150, 1330], [1600, 1780]].map(([a, b]) => [xc - b, xc - a]),
  });
  const onWallZ = (name, x, y, o = {}) => w.put(name, x, y, 0, 0, { force: true, ...o });
  const onWallX = (name, z, y, o = {}) => w.put(name, 0, y, z, P / 2, { force: true, ...o });

  // the building's front edge: a staircase of log walls (cut away), with doors to the yard
  const LOG = '#c98f5a';
  const door = (ax, at, a0, a1) => (ax === 'x' ? w.keepClear(a0, at - 70, a1, at + 70) : w.keepClear(at - 70, a0, at + 70, a1));
  for (let i = 0; i <= 5; i++) {
    const j = 5 - i, d = (i + 1) % 2 === 0;
    if (i + 1 < N) { const a0 = j * CELL, o = d ? { doors: [[a0 + 190, a0 + 310]] } : {}; w.wall('z', a0, a0 + CELL, (i + 1) * CELL, { ...o, col: LOG }); if (d) door('z', (i + 1) * CELL, a0 + 190, a0 + 310); }
    if (j + 1 < N) { const a0 = i * CELL, o = !d ? { doors: [[a0 + 190, a0 + 310]] } : {}; w.wall('x', a0, a0 + CELL, (j + 1) * CELL, { ...o, col: LOG }); if (!d) door('x', (j + 1) * CELL, a0 + 190, a0 + 310); }
  }
  // Santa's office is the one walled room
  w.wall('z', 0, 2 * CELL, 4 * CELL, { doors: [[620, 740]], col: '#fbf6ea' }); door('z', 4 * CELL, 620, 740);

  // ------------------------------------------------------------ bakery (L-shaped, back corner), closed off by shop counters
  w.put('brickOven', 450, 0, 50, 0);
  w.put('range', 640, 0, 34, 0, { col: C.red });
  w.put('counter', 830, 0, 33, 0, { w: 200, sinkAt: 40, cab: C.white, top: C.woodL, kind: 'counter' });
  w.put('fridge', 962, 0, 36, 0, { kind: 'fridge' });
  w.put('counter', 33, 0, 330, P / 2, { w: 300, cab: C.white, top: C.woodL, kind: 'counter' });
  w.put('range', 34, 0, 590, P / 2, { col: X.pine });
  w.put('counter', 33, 0, 800, P / 2, { w: 240, cab: C.white, top: C.woodL, kind: 'counter' });
  onWallZ('upperCab', 830, 150, { w: 200, cab: C.white, kind: 'upperCab' });
  onWallX('upperCab', 330, 150, { w: 300, cab: C.white, kind: 'upperCab' });
  onWallZ('starLights', 640, 280, { w: 200 }); onWallX('advent', 590, 175); onWallX('garlandWall', 800, 272, { w: 240 });
  w.keepClear(6, 6, 994, 130); w.keepClear(6, 6, 130, 994);
  for (const [x, z, r] of [[760, 466, 0], [466, 760, P / 2]]) { // the shop counters facing the plaza
    w.put('counter', x, 0, z, r, { w: 380, cab: C.red, top: C.woodL, kind: 'counter' });
    for (const k of [-1, 1]) w.put('bakingTray', x + (r ? 0 : k * 95), 92, z + (r ? k * 95 : 0), r + rr(lay, -0.15, 0.15));
    for (let i = 0; i < 4; i++) { const t = -150 + i * 100; w.put('stool', r ? 540 : x + t, 0, r ? z + t : 540, 0); }
  }
  w.put('bakeRack', 968, 0, 180, P / 2); w.put('bakeRack', 968, 0, 260, P / 2);
  w.put('table', 260, 0, 700, P / 2, { w: 220, d: 90, col: C.white, kind: 'bakeTable' }); // gingerbread decorating
  for (const z of [640, 760]) for (const [x, r] of [[185, P / 2], [335, -P / 2]]) {
    w.put('chair', x, 0, z, r, { col: pick(lay, [C.red, X.pine]) });
    if (lay() < 0.6) w.put(lay() < 0.4 ? 'critterSitUse_' + pick(lay, ['gingerbread', 'cocoaMug']) : 'critterSit', x, 0, z, r);
  }

  // ------------------------------------------------------------ the plaza: giant tree, a train going round it, benches
  const PX = 1000, PZ = 1000;
  w.put('rug', PX, 0, PZ, 0, { w: 960, d: 960, col: X.velvet, round: true, noSolid: true });
  w.put('xmasTree', PX, 0, PZ, P / 4, { h: 285 });
  for (let k = 0; k < 4; k++) { const a = P / 4 + k * P / 2; w.put('presentPile', PX + Math.sin(a) * 150, 0, PZ + Math.cos(a) * 150, a, { n: 3 }); }
  w.put('trainSet', PX, 1.3, PZ, 0, { r: 215, cars: 6, car: 2.4 });
  w.put('santaSack', PX + 120, 0, PZ - 95, 0.4); w.put('nutcracker', PX - 150, 0, PZ + 40, P / 4); w.put('nutcracker', PX + 40, 0, PZ - 150, P / 4);
  for (let k = 0; k < 4; k++) {
    const a = k * P / 2, R = 330;
    w.put('parkBench', PX + Math.sin(a) * R, 0, PZ + Math.cos(a) * R, a + P, { kind: 'parkBench' });
    if (lay() < 0.6) w.put('critterSit', PX + Math.sin(a) * (R - 8), 0, PZ + Math.cos(a) * (R - 8), a + P);
    const m = a + P / 4, R2 = 390; // a market stall on each diagonal, facing the tree
    w.put('marketStall', PX + Math.sin(m) * R2, 0, PZ + Math.cos(m) * R2, Math.round((m + P) / (P / 2) + 0.01) * P / 2, { kind: 'stall' });
    if (lay() < 0.8) w.put('critter', PX + Math.sin(m) * (R2 - 72), 0, PZ + Math.cos(m) * (R2 - 72), m + P);
    w.put('lampPost', PX + Math.sin(a) * 455, 0, PZ + Math.cos(a) * 455, 0);
  }

  for (const [x, z] of [[1390, 1390], [1395, 610], [610, 1395]]) w.put('cocoaSet', x, 0, z, 0);

  // ------------------------------------------------------------ wrapping line: conveyor belts along the back wall
  w.put('conveyor', 1500, 0, 270, 0, { w: 880 });
  w.put('conveyor', 1760, 0, 660, P / 2, { w: 560 });
  onWallZ('bunting', 1500, 272, { w: 900 }); onWallZ('wreath', 1410, 190); onWallZ('clock', 1900, 230);
  w.keepClear(1040, 300, 1960, 330);
  // elves reading letters to Santa at little desks beside the belt
  for (const z of [560, 760]) {
    w.put('desk', 1600, 0, z, P / 2, { w: 140, d: 70, top: C.woodL, frame: C.red, kind: 'desk' });
    w.put('chair', 1680, 0, z, -P / 2, { col: X.pine });
    if (lay() < 0.8) w.put('critterSit', 1680, 0, z, -P / 2);
  }

  // ------------------------------------------------------------ Santa's office
  onWallZ('fireplace', 2720, 0, { w: 200, kind: 'mantel' });
  onWallZ('niceBoard', 2150, 125);
  onWallZ('garlandWall', 2450, 272, { w: 500 });
  w.put('rug', 2330, 0, 430, 0, { w: 480, d: 380, col: C.red, noSolid: true });
  w.put('desk', 2300, 0, 370, 0, { w: 190, d: 90, top: C.woodD, frame: C.wood, kind: 'desk' });
  w.put('santaChair', 2300, 0, 280, 0);
  w.put('santaSit', 2300, 0, 280, 0);
  w.put('niceList', 2300, 75, 392, 0);
  w.put('armchair', 2620, 0, 230, P, { col: X.pine }); w.put('armchair', 2830, 0, 230, P, { col: X.pine });
  w.put('critterSit', 2830, 0, 230, P);
  w.put('reindeer', 2300, 0, 800, -P * 0.75, { rudolph: true });
  w.put('bookshelf', 2060, 0, 18, 0, { kind: 'bookshelf' });
  w.keepClear(2580, 60, 2860, 130);

  // ------------------------------------------------------------ toy workshop: columns of benches along the other back wall
  const benchAt = (x, z, rot, kind = 'workbench') => {
    const r = w.put('workbench', x, 0, z, rot, { kind, frame: pick(lay, [C.wood, C.red, X.pine]) });
    if (!r) return;
    const c = Math.cos(rot), s = Math.sin(rot), at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    if (lay() < 0.8) { const [ex, ez] = at(rr(lay, -50, 30), 70); w.put(lay() < 0.8 ? 'critter' : 'critterCarry', ex, 0, ez, rot + P + rr(lay, -0.4, 0.4)); }
  };
  for (const z of [1090, 1310, 1530, 1750, 1970]) { benchAt(52, z, P / 2); if (lay() < 0.9) benchAt(330, z, P / 2); }
  for (const z of [1620, 1840, 2060, 2280]) benchAt(690, z, P / 2);
  onWallX('toolBoard', 1460, 165, { w: 180 }); onWallX('wreath', 1100, 200); onWallX('starLights', 1900, 270, { w: 260 });

  // ------------------------------------------------------------ toy-testing corner
  w.put('trainSet', 1250, 0, 1770, 0, { r: 80 });
  w.put('table', 1250, 0, 1560, 0, { w: 170, d: 80, col: C.yellow, kind: 'toyTable' });
  w.put('workbench', 1760, 0, 1080, 0, { kind: 'paintBench', frame: C.white });
  w.put('table', 1820, 0, 1350, P / 2, { w: 170, d: 80, col: C.sky, kind: 'toyTable' });
  w.put('table', 1600, 0, 1400, P / 2, { w: 150, d: 80, col: C.pink, kind: 'toyTable' });
  w.put('table', 1100, 0, 1880, 0, { w: 150, d: 80, col: C.lime, kind: 'toyTable' });

  // ------------------------------------------------------------ outside: runway, pond, paddock, igloo
  w.put('rug', 2420, 0, 1250, 0, { w: 960, d: 210, col: '#dfe8f2', noSolid: true });
  w.put('sleigh', 2250, 0, 1250, 0);
  w.put('reindeer', 2520, 0, 1205, P / 2); w.put('reindeer', 2520, 0, 1295, P / 2, { rudolph: lay() < 0.4 });
  w.put('reindeer', 2690, 0, 1205, P / 2); w.put('reindeer', 2690, 0, 1295, P / 2);
  for (const x of [2120, 2450, 2780]) { w.put('lampPost', x, 0, 1110, 0); w.put('lampPost', x, 0, 1390, 0); }
  w.put('santaSack', 2700, 0, 760, 0.3); w.put('presentPile', 2580, 0, 640, 0.2, { n: 6 }); w.put('stallSign', 2900, 0, 900, 0);
  w.put('icePond', 1750, 0, 1760, 0, { r: 230 });
  for (let i = 0; i < 4; i++) { const a = rr(lay, 0, P * 2), r = rr(lay, 40, 150); w.put('critter', 1750 + Math.sin(a) * r, 2, 1760 + Math.cos(a) * r * 0.8, rr(lay, -P, P), { noSolid: true }); }
  w.keepClear(1520, 1560, 1980, 1960, 30); // nothing else on the pond (skaters may stand on it)
  w.put('fence', 1250, 0, 2040, 0, { w: 440 }); w.put('fence', 1250, 0, 2470, 0, { w: 440 });
  w.put('fence', 1030, 0, 2255, P / 2, { w: 420 }); w.put('fence', 1470, 0, 2170, P / 2, { w: 250 });
  w.put('igloo', 1800, 0, 2180, -0.4);

  // ------------------------------------------------------------ fill every leftover patch of floor
  const fill = (region, list, walls, tries = 260, spare = SPARE_IN) => {
    w.fill(region, ZONE_FILL[list], { walls, tries, caps: CAPS });
    if (spare.length) w.fill(region, spare, { walls, tries: 120, maxFails: 40, caps: CAPS });
  };
  fill([6, 136, 940, 430], 'bakery', []);
  fill([136, 500, 430, 994], 'bakery', []);
  fill([506, 506, 1494, 1494], 'plaza', []);
  fill([1006, 6, 1994, 236], 'wrap', ['z0']);
  fill([1006, 306, 1730, 494], 'wrap', []);
  fill([1506, 506, 1730, 994], 'wrap', []);
  fill([1790, 506, 1994, 994], 'wrap', []);
  fill([2006, 6, 2994, 494], 'office', ['z0']);
  fill([2006, 506, 2494, 994], 'office', []);
  fill([6, 1006, 494, 2994], 'workshop', ['x0']);
  fill([506, 1506, 994, 2494], 'workshop', []);
  fill([1006, 1506, 1494, 1994], 'play', []);
  fill([1506, 1006, 1994, 1494], 'play', []);
  fill([1045, 2050, 1455, 2455], 'paddock', [], 160, []);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    if (inside(i, j) || i + j > 7) continue;
    fill([i * CELL + 6, j * CELL + 6, i * CELL + CELL - 6, j * CELL + CELL - 6], 'outside', [], 140, SPARE_OUT);
  }

  // ------------------------------------------------------------ clutter on every surface
  const decorate = (avoid) => {
    const o = (per, min, max) => ({ per, min, max, avoid });
    // round one leaves room for the objects to find; round two fills in around them
    const r1 = !avoid;
    w.decorate(['workbench'], BENCH, o(r1 ? 2600 : 1500, 1, r1 ? 3 : 5));
    if (!r1) { w.decorate(['xmasFloor'], LITTER, o(50000, 0, 2)); w.decorate(['workFloor'], WORKSHOP_LITTER, o(35000, 1, 3)); }
    w.decorate(['paintBench'], PAINT, o(r1 ? 2600 : 1500, 1, r1 ? 3 : 5));
    w.decorate(['wrapTable'], WRAP, o(r1 ? 2400 : 1400, 1, r1 ? 3 : 5));
    w.decorate(['counter'], KITCHEN, o(1600, 1, 5));
    w.decorate(['roundTable'], CAFE, o(1500, 1, 3));
    w.decorate(['sortTable', 'table'], SORT, o(1800, 2, 7));
    w.decorate(['bakeTable'], KITCHEN, o(r1 ? 3000 : 1500, 1, r1 ? 2 : 5));
    w.decorate(['stall'], CAFE, o(r1 ? 4000 : 1600, 1, r1 ? 1 : 4));
    w.decorate(['toyTable'], PAINT, o(r1 ? 3000 : 1500, 1, r1 ? 2 : 5));
    w.decorate(['desk'], DESK, o(1300, 3, 6));
    w.decorate(['mantel'], MANTEL, o(800, 2, 6));
    if (!r1) w.decorate(['shelf', 'shelfTop', 'bookshelf', 'pigeonholes', 'displayShelf'], SHELF, o(900, 0, 2));
    w.decorate(['sill'], SILL, o(500, 1, 3));
    w.decorate(['sideTable', 'coffeeTable', 'sideboard'], SIDE, o(1100, 1, 3));
    w.decorate(['upperCab', 'fridge'], ['ornamentBox', 'presentSmall', 'pineCones', 'flourBag'], o(1800, 0, 2));
  };
  decorate(null);
  w.flush();

  // ------------------------------------------------------------ the objects to find
  const ODD = { '*': 5 };
  w.placeTargets(TYPES, xmasLevel.perType, {
    candyCane: {
      scale: [0.7, 1.8], slots: [{ name: 'hang_candyCane', chance: 0.25 }, { name: 'tuck_candyCane', chance: 0.4 }],
      caps: { ...ODD, workbench: 9, wrapTable: 5 },
      kinds: { stall: 2, workbench: 2.5, paintBench: 1, wrapTable: 2, desk: 2, counter: 1, mantel: 1.5, sill: 1, roundTable: 1.5, coffeeTable: 1.5, shelf: 0.8, shelfTop: 0.5,
        sortTable: 1.5, table: 1, sideTable: 1, sideboard: 1, sleigh: 1.5, conveyor: 1.5, parkBench: 0.3, pigeonholes: 0.5 },
    },
    bell: {
      scale: [0.7, 1.8], slots: [{ name: 'hand_bell', chance: 1 }, { name: 'hang_bell', chance: 0.35 }], caps: { ...ODD, workbench: 7, wrapTable: 5, shelf: 4 },
      kinds: { stall: 2, workbench: 2, paintBench: 1, wrapTable: 2, shelf: 1.5, shelfTop: 0.8, mantel: 1.5, sill: 1, sortTable: 1, desk: 1.2, sleigh: 2.5, conveyor: 1.5, table: 1, fence: 0.8,
        roundTable: 0.8, sideboard: 1, bookshelf: 0.6, hay: 0.4 },
    },
    cocoaMug: {
      scale: [0.85, 1.3], slots: [{ name: 'hand_cocoaMug', chance: 1 }], caps: { ...ODD, roundTable: 5, counter: 5 },
      kinds: { stall: 2.5, roundTable: 3, counter: 2, parkBench: 0.8, desk: 2, coffeeTable: 2, sideTable: 1.5, workbench: 1.2, paintBench: 0.8, mantel: 1, sill: 1, sortTable: 1.5, wrapTable: 0.8, sideboard: 1 },
    },
    snowmanToy: { scale: [0.6, 3], big: { at: 1.8, kinds: { xmasFloor: 1, workFloor: 1 } }, slots: [{ name: 'hand_snowmanToy', chance: 1 }, { name: 'tuck_snowmanToy', chance: 0.3 }], caps: { ...ODD, shelf: 6, workbench: 6 }, kinds: { toyTable: 2.5, stall: 1.2, workbench: 2, paintBench: 1.5, shelf: 2, shelfTop: 1, wrapTable: 1.2, sleigh: 1.5, conveyor: 1.5, parkBench: 0.3, sortTable: 0.8, mantel: 0.8, sill: 0.8, sideboard: 0.8, coffeeTable: 0.6, sideTable: 0.5, desk: 0.6, roundTable: 0.4, table: 0.6, bookshelf: 0.6, pigeonholes: 0.5 } },
    toyDrum: { scale: [0.7, 2.5], big: { at: 1.8, kinds: { xmasFloor: 1, workFloor: 1 } }, slots: [{ name: 'hand_toyDrum', chance: 1 }, { name: 'tuck_toyDrum', chance: 0.3 }], caps: { ...ODD, shelf: 6, workbench: 6 }, kinds: { toyTable: 2.5, stall: 1.2, workbench: 2, paintBench: 1.5, shelf: 2, shelfTop: 1, wrapTable: 1.2, sleigh: 1.5, conveyor: 1.5, parkBench: 0.3, sortTable: 0.8, mantel: 0.8, sill: 0.8, sideboard: 0.8, coffeeTable: 0.6, sideTable: 0.5, desk: 0.6, roundTable: 0.4, table: 0.6, bookshelf: 0.6, pigeonholes: 0.5, hay: 0.4 } },
    rubberDuck: { scale: [0.6, 2.5], big: { at: 1.8, kinds: { xmasFloor: 1 } }, slots: [{ name: 'tuck_rubberDuck', chance: 0.3 }], caps: { ...ODD, shelf: 5 }, kinds: { toyTable: 2.5, stall: 1.2, workbench: 2, paintBench: 1.5, shelf: 2, shelfTop: 1, wrapTable: 1.2, sleigh: 1.5, conveyor: 1.5, parkBench: 0.3, sortTable: 0.8, mantel: 0.8, sill: 0.8, sideboard: 0.8, coffeeTable: 0.6, sideTable: 0.5, desk: 0.6, roundTable: 0.4, table: 0.6, bookshelf: 0.6, pigeonholes: 0.5, counter: 0.8 } },
    jackInBox: { scale: [0.8, 1.6], slots: [{ name: 'hand_jackInBox', chance: 1 }, { name: 'tuck_jackInBox', chance: 0.3 }], caps: { ...ODD, shelf: 5 }, kinds: { toyTable: 2.5, stall: 1.2, workbench: 2, paintBench: 1.5, shelf: 2, shelfTop: 1, wrapTable: 1.2, sleigh: 1.5, conveyor: 1.5, parkBench: 0.3, sortTable: 0.8, mantel: 0.8, sill: 0.8, sideboard: 0.8, coffeeTable: 0.6, sideTable: 0.5, desk: 0.6, roundTable: 0.4, table: 0.6, bookshelf: 0.6, pigeonholes: 0.5 } },
    gingerbread: {
      scale: [0.7, 1.6], slots: [{ name: 'hand_gingerbread', chance: 1 }], caps: { ...ODD, counter: 6, tray: 12, roundTable: 4, bakeTable: 8 },
      kinds: { stall: 2.5, bakeTable: 3, counter: 3, tray: 3, roundTable: 2, table: 1, desk: 1.5, mantel: 1.2, coffeeTable: 1.5, sill: 0.8, workbench: 0.5, sideTable: 1, ovenLedge: 1.5,
        sortTable: 0.6, sideboard: 0.6 },
    },
  }, 0.5);

  // elves whose hands got no bell hold up a lantern instead
  for (const [k, list] of Object.entries(w.slots)) if (k.startsWith('hand_')) for (const sl of list) if (!sl.used && sl.fallback) w.drop(sl.fallback, [{}], { slot: sl });
  decorate(w.targets.map((t) => t.pbAbs));
  w.flush();

  return { world: w, pic: PIC, W: PIC.u1 - PIC.u0, H: PIC.v1 - PIC.v0, targets: w.targets, sky: xmasLevel.sky };
}
