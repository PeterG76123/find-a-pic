// Level 2: Santa's Workshop.
// The same 30 m x 30 m floor plan and camera as the office: two full-height outside walls
// meet at the back corner (snowy windows), inside walls are cut away at waist height.
//
// Rooms: the Great Hall with the big tree and a fireplace (back corner), the gingerbread
// bakery and the post room along one outside wall, Santa's office along the other, the toy
// workshop in the middle, a paint and toy-testing room, the reindeer stable and the sleigh
// loading bay at the front. Corridors have red runners.
//
// Objects to find: candy canes, jingle bells and gingerbread men (models in kit-xmas.js),
// 20 of each. Nothing else in the picture looks like them.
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

// Floor props by room: [name, weight, {wall, jitter, face, max, o, kind}]
const walkers = (n) => [['critter', 2, { jitter: P, max: n }], ['critterWave', 0.6, { jitter: P, max: 2 }], ['critterCarry', 1, { jitter: P, max: 2 }],
  ['critterUse_bell', 0.5, { face: 0.75, max: 1 }], ['critterUse_cocoaMug', 0.5, { face: 0.75, max: 1 }]];
const ROOM_FILL = {
  hall: [...walkers(5), ['cocoaSet', 2, { max: 2 }], ['treeCorner', 1.2, { max: 1 }], ['presentPile', 1, { max: 3, jitter: 0.5 }], ['santaSack', 0.8, { max: 2 }],
    ['nutcracker', 0.8, { max: 2 }], ['toyChest', 0.6, { max: 1 }], ['lampPost', 0.6, { max: 2 }], ['rockingHorseBig', 0.5, { max: 1, jitter: P }],
    ['sled', 0.5, { max: 1, jitter: 0.6 }], ['sideTable', 0.6, { kind: 'sideTable', max: 2 }], ['dogBed', 0.4, { max: 1, jitter: P }]],
  bakery: [...walkers(4), ['cocoaSet', 2, { max: 3 }], ['flourSacks', 1, { max: 2, jitter: 0.4 }], ['bakeRack', 1, { max: 2 }], ['presentPile', 0.4, { max: 1 }],
    ['pineTree', 0.6, { max: 1 }], ['woodPile', 0.4, { max: 1 }]],
  post: [...walkers(3), ['mailSack', 2, { max: 4, jitter: P }], ['mailCart', 1, { max: 2, jitter: 0.4 }], ['parcelPile', 1, { max: 2, jitter: 0.5 }],
    ['pigeonholes', 1, { wall: 1, kind: 'pigeonholes', max: 2 }], ['presentPile', 0.6, { max: 1 }], ['pineTree', 0.5, { max: 1 }], ['santaSack', 0.5, { max: 1 }]],
  office: [['treeCorner', 1, { max: 1 }], ['bookshelf', 1.2, { wall: 1, kind: 'bookshelf', max: 2 }], ['globeStand', 0.8, { max: 1 }], ['grandfatherClock', 0.6, { wall: 1, max: 1 }],
    ['santaSack', 0.6, { max: 1 }], ['mailSack', 0.8, { max: 2, jitter: P }], ['presentPile', 0.6, { max: 1 }], ['lampPost', 0.4, { max: 1 }],
    ['dogBed', 0.5, { max: 1, jitter: P }], ['critter', 0.6, { jitter: P, max: 2 }], ['sideTable', 0.6, { kind: 'sideTable', max: 1 }], ['toyShelf', 0.6, { wall: 1, max: 1 }]],
  workshop: [...walkers(8), ['toyShelf', 1.5, { max: 4 }], ['toyChest', 1, { max: 3 }], ['presentPile', 1, { max: 3 }], ['rockingHorseBig', 0.6, { max: 2, jitter: P }],
    ['rollBin', 0.6, { max: 2 }], ['woodPile', 0.6, { max: 2, jitter: 0.4 }], ['santaSack', 0.6, { max: 2 }], ['nutcracker', 0.4, { max: 1 }], ['pineTree', 0.6, { max: 2 }]],
  paint: [...walkers(4), ['dollHouse', 1, { max: 2, jitter: 0.5 }], ['easelArt', 1, { max: 2, jitter: 0.6 }], ['toyChest', 1, { max: 2 }], ['rockingHorseBig', 1, { max: 2, jitter: P }],
    ['toyShelf', 1, { max: 2 }], ['wrapStation', 1.2, { max: 2 }], ['presentPile', 1, { max: 2 }], ['rollBin', 0.8, { max: 2 }]],
  stable: [['hayCorner', 2, { max: 3 }], ['hayBale', 1, { jitter: 0.3, max: 4 }], ['carrotBucket', 1, { max: 3 }], ['trough', 0.8, { max: 2 }],
    ['reindeer', 1.5, { jitter: P, max: 3 }], ['sled', 0.6, { max: 1, jitter: 0.6 }], ['critter', 0.6, { jitter: P, max: 2 }], ['woodPile', 0.6, { max: 1 }], ['lampPost', 0.4, { max: 1 }]],
  loading: [...walkers(4), ['presentPile', 2, { max: 5, jitter: 0.6 }], ['santaSack', 1.5, { max: 4 }], ['wrapStation', 1, { max: 2 }], ['rollBin', 0.6, { max: 1 }],
    ['hayBale', 0.5, { max: 2, jitter: 0.3 }], ['sled', 0.5, { max: 1 }], ['reindeer', 0.6, { jitter: P, max: 1 }]],
  corridor: [...walkers(3), ['nutcracker', 1, { max: 1 }], ['pineTree', 1, { max: 1 }], ['presentPile', 0.8, { max: 1 }], ['santaSack', 0.6, { max: 1 }],
    ['lampPost', 0.8, { max: 1 }], ['toyChest', 0.6, { max: 1 }], ['sled', 0.5, { max: 1, jitter: 0.6 }], ['chalkSign', 0.5, { max: 1, jitter: 0.5 }],
    ['rockingHorseBig', 0.4, { max: 1, jitter: P }], ['woodPile', 0.4, { max: 1, wall: 1 }], ['toyShelf', 0.6, { max: 1, wall: 1, o: { w: 90 } }],
    ['mailSack', 0.4, { max: 1, jitter: P }], ['sideboard', 0.6, { max: 1, wall: 1, kind: 'sideboard', o: { w: 100 } }], ['rollBin', 0.4, { max: 1 }]],
};
const one = (name, wt = 1, o = {}) => [name, wt, { max: 1, ...o }];
const SPARE_BASE = [one('pineTree'), one('santaSack'), one('presentPile', 1, { o: { n: 3 } }), one('nutcracker', 0.6), one('lampPost', 0.6), one('woodPile', 0.5),
  one('toyChest', 0.5), one('critter', 1, { jitter: P }), one('critterCarry', 1, { jitter: P }), one('rollBin', 0.4), one('mailSack', 0.4, { jitter: P })];
const SPARE = {
  hall: SPARE_BASE, bakery: [...SPARE_BASE, one('flourSacks')], post: [...SPARE_BASE, one('parcelPile')], office: SPARE_BASE,
  workshop: SPARE_BASE, paint: SPARE_BASE, stable: [one('hayBale'), one('carrotBucket'), one('woodPile'), one('critter', 1, { jitter: P })],
  loading: SPARE_BASE, corridor: SPARE_BASE,
};
const CAPS = {
  reindeer: 6, nutcracker: 5, lampPost: 6, sled: 3, rockingHorseBig: 3, dollHouse: 2, woodPile: 4, toyChest: 6, santaSack: 8, presentPile: 14,
  pineTree: 10, treeCorner: 3, cocoaSet: 6, hayCorner: 3, mailSack: 8, critterUse_bell: 3, critterUse_cocoaMug: 3, wrapStation: 4, rollBin: 5, toyShelf: 8, chalkSign: 2,
  carrotBucket: 4, trough: 2, sideboard: 4, easelArt: 3, bookshelf: 3, globeStand: 1, grandfatherClock: 1, dogBed: 2, flourSacks: 3, bakeRack: 3,
  mailCart: 2, parcelPile: 3, pigeonholes: 2, hayBale: 6, sideTable: 3,
};

export const xmasLevel = {
  id: 'xmas',
  version: 1,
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

  // ------------------------------------------------------------ floors
  const corridor = (x0, z0, x1, z1) => w.floor(x0, z0, x1, z1, C.cream, { tile: 50, col2: tint(C.cream, -0.07), topW: 0 });
  const room = (x0, z0, x1, z1, col, col2, tile = 100) => w.floor(x0, z0, x1, z1, col, { tile, col2, topW: 0 });
  room(0, 0, 800, 800, C.woodL, tint(C.woodL, -0.08), 50); // great hall
  corridor(800, 0, 1000, L); corridor(1000, 800, L, 1000); corridor(0, 800, 800, 1000);
  corridor(2000, 0, 2200, 800); corridor(2000, 1000, 2200, L); corridor(1000, 2000, 2000, 2200);
  corridor(0, 2000, 800, 2200); corridor(2200, 2000, L, 2200);
  room(1000, 0, 2000, 800, C.white, '#f6c9c3', 50); // bakery
  room(2200, 0, L, 800, C.butter, tint(C.butter, -0.07)); // post room
  room(0, 1000, 800, 2000, '#e9a99b', '#dd9688', 100); // Santa's office
  room(1000, 1000, 2000, 2000, C.wood, tint(C.wood, 0.1), 40); // workshop
  room(2200, 1000, L, 2000, C.mint, tint(C.mint, -0.07)); // paint & test
  room(0, 2200, 800, L, X.hay, tint(X.hay, -0.08), 60); // stable
  room(1000, 2200, 2000, L, C.greyL, tint(C.slate, 0.55)); // loading bay
  room(2200, 2200, L, L, C.butter, tint(C.butter, -0.06));

  // ------------------------------------------------------------ outside walls (snowy windows)
  const BW = L + 16, xc = BW / 2 - 16, wallCol = '#f4e6cc';
  w.put('backWall', xc, 0, 0, 0, {
    w: BW, h: WALL_H, col: wallCol, force: true, kind: 'sill', winter: true,
    windows: [[330, 500], [1520, 1700], [2290, 2470], [2700, 2900]].map(([a, b]) => [a - xc, b - xc]),
  });
  w.put('backWall', 0, 0, xc, P / 2, {
    w: BW, h: WALL_H, col: tint(wallCol, -0.04), force: true, kind: 'sill', winter: true,
    windows: [[1060, 1200], [1350, 1550]].map(([a, b]) => [xc - b, xc - a]),
  });
  const onWallZ = (name, x, y, o = {}) => w.put(name, x, y, 0, 0, { force: true, ...o });
  const onWallX = (name, z, y, o = {}) => w.put(name, 0, y, z, P / 2, { force: true, ...o });

  // Great hall: the big tree in the corner, the fireplace, garlands
  w.put('xmasTree', 150, 0, 150, P / 4, { h: 270 });
  w.put('presentPile', 300, 0, 110, 0.3, { n: 6 });
  w.put('presentPile', 120, 0, 310, -0.4, { n: 5 });
  onWallX('fireplace', 560, 0, { w: 200, kind: 'mantel' });
  w.put('rug', 240, 0, 560, P / 2, { w: 300, d: 200, col: C.red, noSolid: true });
  w.put('santaChair', 300, 0, 430, -P * 0.7);
  w.put('armchair', 300, 0, 690, -P * 0.3, { col: X.pine });
  w.put('coffeeTable', 200, 0, 560, P / 2, { w: 90, d: 50, kind: 'coffeeTable' });
  w.put('critterSit', 300, 0, 690, -P * 0.3);
  w.put('dogBed', 120, 0, 700, 0.3);
  onWallZ('garlandWall', 560, 268, { w: 460 }); onWallX('garlandWall', 260, 268, { w: 420 });
  onWallZ('wreath', 650, 190); onWallZ('clock', 720, 230);
  onWallX('starLights', 760, 270, { w: 120 });
  w.keepClear(80, 380, 140, 740); // hearth

  // Corridor ends
  onWallZ('wreath', 900, 185); onWallX('wreath', 900, 185);
  onWallZ('bunting', 900, 270, { w: 180 }); onWallX('bunting', 900, 270, { w: 180 });

  // Bakery wall: brick oven, cookers, counters
  w.put('brickOven', 1130, 0, 50, 0);
  w.put('range', 1300, 0, 34, 0, { col: C.red });
  w.put('counter', 1460, 0, 33, 0, { w: 200, sinkAt: 40, cab: C.white, top: C.woodL, kind: 'counter' });
  w.put('range', 1630, 0, 34, 0, { col: X.pine });
  w.put('counter', 1800, 0, 33, 0, { w: 200, cab: C.white, top: C.woodL, kind: 'counter' });
  w.put('fridge', 1945, 0, 36, 0, { kind: 'fridge' });
  onWallZ('upperCab', 1800, 150, { w: 200, cab: C.white, kind: 'upperCab' });
  onWallZ('advent', 1460, 175); onWallZ('starLights', 1610, 280, { w: 200 });
  onWallZ('garlandWall', 1800, 272, { w: 260 });
  w.keepClear(1006, 64, 1994, 130);
  // islands with baking trays and cooling racks
  for (const [x, cw] of [[1330, 260], [1700, 240]]) {
    w.put('counter', x, 0, 360, 0, { w: cw, cab: pick(lay, [C.red, X.pine]), top: C.woodL, kind: 'counter' });
    for (let i = 0; i < 2; i++) w.put('bakingTray', x + (i ? 1 : -1) * cw * 0.25, 92, 360 + rr(lay, -6, 6), rr(lay, -0.15, 0.15));
    for (let i = 0; i < Math.round(cw / 70); i++) w.put('stool', x - cw / 2 + 35 + i * 70, 0, 438, 0);
  }
  w.put('bakeRack', 1040, 0, 200, P / 2); w.put('bakeRack', 1040, 0, 280, P / 2);
  // gingerbread decorating table
  w.put('table', 1520, 0, 640, 0, { w: 240, d: 90, col: C.white, kind: 'bakeTable' });
  for (const x of [1440, 1600]) for (const [z, r] of [[575, 0], [705, P]]) {
    w.put('chair', x, 0, z, r, { col: pick(lay, [C.red, X.pine]) });
    if (lay() < 0.6) w.put('critterSit', x, 0, z, r);
  }

  // Post room
  onWallZ('bunting', 2500, 272, { w: 500 }); onWallZ('clock', 2600, 240);
  w.put('table', 2500, 0, 430, 0, { w: 260, d: 100, col: C.woodL, kind: 'sortTable' });
  for (const x of [2410, 2500, 2590]) for (const [z, r] of [[360, 0], [500, P]]) {
    w.put('chair', x, 0, z, r, { col: C.red });
    if (lay() < 0.55) w.put('critterSit', x, 0, z, r);
  }
  w.put('mailSack', 2300, 0, 650, 0.4);

  // Santa's office
  onWallX('fireplace', 1730, 0, { w: 170, kind: 'mantel' });
  onWallX('niceBoard', 1270, 130);
  onWallX('garlandWall', 1500, 272, { w: 500 });
  onWallX('wreath', 1880, 195, { r: 20 });
  w.put('rug', 410, 0, 1450, 0, { w: 420, d: 360, col: C.red, noSolid: true });
  w.put('desk', 410, 0, 1440, -P / 2, { w: 190, d: 90, top: C.woodD, frame: C.wood, kind: 'desk' });
  w.put('santaChair', 300, 0, 1440, P / 2);
  w.put('santaSit', 300, 0, 1440, P / 2);
  w.put('niceList', 420, 75, 1440, P / 2);
  w.put('reindeer', 620, 0, 1230, -P * 0.7, { rudolph: true });
  w.put('chair', 520, 0, 1560, -P / 2, { col: X.pine });
  w.keepClear(80, 1640, 140, 1820); // hearth

  // ------------------------------------------------------------ inside walls (cut away)
  const iw = '#fbf6ea';
  const door = (ax, at, a0, a1) => (ax === 'x' ? w.keepClear(a0, at - 70, a1, at + 70) : w.keepClear(at - 70, a0, at + 70, a1));
  w.wall('z', 0, 800, 1000, { doors: [[540, 660]], col: iw }); door('z', 1000, 540, 660);
  w.wall('x', 1000, 2000, 800, { doors: [[1430, 1550]], col: iw }); door('x', 800, 1430, 1550);
  w.wall('z', 0, 800, 2000, { doors: [[540, 660]], col: iw }); door('z', 2000, 540, 660);
  w.wall('z', 0, 800, 2200, { doors: [[560, 680]], col: iw }); door('z', 2200, 560, 680);
  w.wall('x', 2200, L, 800, { doors: [[2320, 2440]], col: iw }); door('x', 800, 2320, 2440);
  w.wall('x', 0, 800, 1000, { doors: [[430, 550]], col: iw }); door('x', 1000, 430, 550);
  w.wall('z', 1000, 2000, 800, { doors: [[1720, 1840]], col: iw }); door('z', 800, 1720, 1840);
  w.wall('x', 0, 800, 2000, { col: iw });
  w.wall('x', 0, 800, 2200, { doors: [[560, 680]], col: iw }); door('x', 2200, 560, 680);
  w.wall('z', 2200, L, 800, { doors: [[2380, 2500]], col: iw }); door('z', 800, 2380, 2500);

  // red runners and walkways
  const runner = (x0, z0, x1, z1) => {
    const along = x1 - x0 > z1 - z0;
    w.put('rug', (x0 + x1) / 2, 0, (z0 + z1) / 2, along ? 0 : P / 2, { w: Math.max(x1 - x0, z1 - z0), d: Math.min(x1 - x0, z1 - z0), col: X.velvet, noSolid: true });
  };
  runner(855, 40, 945, 760); runner(855, 1040, 945, 1960); runner(855, 2240, 945, 2960);
  runner(40, 855, 760, 945); runner(1040, 855, 1960, 945); runner(2240, 855, 2960, 945);
  runner(2055, 1040, 2145, 1960); runner(1040, 2055, 1960, 2145);
  w.keepClear(860, 0, 940, L); w.keepClear(0, 860, L, 940);
  w.keepClear(2060, 0, 2140, L); w.keepClear(0, 2060, L, 2140);

  // ------------------------------------------------------------ toy workshop: rows of workbenches
  const benchAt = (x, z, rot) => {
    const r = w.put('workbench', x, 0, z, rot, { kind: 'workbench', frame: pick(lay, [C.wood, C.red, X.pine]) });
    if (!r) return;
    const c = Math.cos(rot), s = Math.sin(rot), at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    const k = lay();
    if (k < 0.8) {
      const [ex, ez] = at(rr(lay, -50, 30), 70);
      w.put(k < 0.65 ? 'critter' : 'critterCarry', ex, 0, ez, rot + P + rr(lay, -0.4, 0.4));
    }
  };
  for (const z of [1110, 1370, 1630]) for (const x of [1130, 1375, 1620, 1865]) if (lay() < 0.94) benchAt(x, z, 0);
  w.put('xmasTree', 1500, 0, 1880, P / 4, { h: 200 });
  for (const x of [1220, 1790]) w.put('table', x, 0, 1880, 0, { w: 170, d: 80, col: C.red, kind: 'toyTable' });
  // paint & test room
  w.put('trainSet', 2600, 0, 1560, 0);
  w.put('table', 2330, 0, 1850, 0, { w: 170, d: 80, col: C.yellow, kind: 'toyTable' });
  w.put('table', 2880, 0, 1420, P / 2, { w: 170, d: 80, col: C.sky, kind: 'toyTable' });
  for (const x of [2330, 2600, 2860]) w.put('workbench', x, 0, 1100, 0, { kind: 'paintBench', frame: C.white });
  // stable (its front corner is in the picture)
  w.put('fence', 500, 0, 2400, 0, { w: 300 });
  w.put('fence', 650, 0, 2600, P / 2, { w: 300 });
  w.put('reindeer', 520, 0, 2300, P * 0.3);
  // loading bay: the sleigh and a pair of reindeer
  w.put('sleigh', 1240, 0, 2310, 0);
  w.put('reindeer', 1500, 0, 2270, P / 2); w.put('reindeer', 1500, 0, 2360, P / 2, { rudolph: lay() < 0.3 });

  // ------------------------------------------------------------ fill every leftover patch of floor
  const fill = (region, list, walls, tries = 300) => {
    w.fill(region, ROOM_FILL[list], { walls, tries, caps: CAPS });
    w.fill(region, SPARE[list], { walls, tries: 160, maxFails: 40, caps: CAPS });
  };
  fill([6, 6, 794, 794], 'hall', ['x0', 'z0'], 260);
  fill([1006, 6, 1994, 794], 'bakery', ['x0', 'z0']);
  fill([2206, 6, L, 794], 'post', ['x0', 'z0'], 160);
  fill([6, 1006, 794, 1994], 'office', ['x0', 'z0']);
  fill([1006, 1006, 1994, 1994], 'workshop', [], 160);
  fill([2206, 1006, L, 1994], 'paint', ['z0'], 200);
  fill([6, 2206, 794, L], 'stable', ['z0'], 200);
  fill([1006, 2206, 1994, L], 'loading', ['z0'], 200);
  for (const [a0, a1] of [[6, 794], [1006, 1994], [2206, L]]) {
    fill([806, a0, 994, a1], 'corridor', ['x0'], 120);
    fill([a0, 806, a1, 994], 'corridor', ['z0'], 120);
    fill([2006, a0, 2194, a1], 'corridor', ['x0'], 120);
    fill([a0, 2006, a1, 2194], 'corridor', ['z0'], 120);
  }

  // ------------------------------------------------------------ clutter on every surface
  const decorate = (avoid) => {
    const o = (per, min, max) => ({ per, min, max, avoid });
    // round one leaves room for the objects to find; round two fills in around them
    const r1 = !avoid;
    w.decorate(['workbench'], BENCH, o(r1 ? 2600 : 1500, 1, r1 ? 3 : 5));
    w.decorate(['paintBench'], PAINT, o(r1 ? 2600 : 1500, 1, r1 ? 3 : 5));
    w.decorate(['wrapTable'], WRAP, o(r1 ? 2400 : 1400, 1, r1 ? 3 : 5));
    w.decorate(['counter'], KITCHEN, o(1600, 1, 5));
    w.decorate(['roundTable'], CAFE, o(1500, 1, 3));
    w.decorate(['sortTable', 'table'], SORT, o(1800, 2, 7));
    w.decorate(['bakeTable'], KITCHEN, o(r1 ? 3000 : 1500, 1, r1 ? 2 : 5));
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
  const ODD = { '*': 4 };
  w.placeTargets(TYPES, xmasLevel.perType, {
    candyCane: {
      caps: { ...ODD, workbench: 9, wrapTable: 5 },
      kinds: { workbench: 2.5, paintBench: 1, wrapTable: 2, desk: 2, counter: 1, mantel: 1.5, sill: 1, roundTable: 1.5, coffeeTable: 1.5, shelf: 0.8, shelfTop: 0.5,
        sortTable: 1.5, table: 1, sideTable: 1, sideboard: 1, sleigh: 1.5, pigeonholes: 0.5 },
    },
    bell: {
      slots: [{ name: 'hand_bell', chance: 1 }], caps: { ...ODD, workbench: 7, wrapTable: 5, shelf: 4 },
      kinds: { workbench: 2, paintBench: 1, wrapTable: 2, shelf: 1.5, shelfTop: 0.8, mantel: 1.5, sill: 1, sortTable: 1, desk: 1.2, sleigh: 2.5, table: 1, fence: 0.8,
        roundTable: 0.8, sideboard: 1, bookshelf: 0.6, hay: 0.4 },
    },
    cocoaMug: {
      slots: [{ name: 'hand_cocoaMug', chance: 1 }], caps: { ...ODD, roundTable: 5, counter: 5 },
      kinds: { roundTable: 3, counter: 2, desk: 2, coffeeTable: 2, sideTable: 1.5, workbench: 1.2, paintBench: 0.8, mantel: 1, sill: 1, sortTable: 1.5, wrapTable: 0.8, sideboard: 1 },
    },
    snowmanToy: { caps: { ...ODD, shelf: 6, workbench: 6 }, kinds: { toyTable: 2.5, workbench: 2, paintBench: 1.5, shelf: 2, shelfTop: 1, wrapTable: 1.2, sleigh: 1.5, sortTable: 0.8, mantel: 0.8, sill: 0.8, sideboard: 0.8, coffeeTable: 0.6, sideTable: 0.5, desk: 0.6, roundTable: 0.4, table: 0.6, bookshelf: 0.6, pigeonholes: 0.5 } },
    toyDrum: { caps: { ...ODD, shelf: 6, workbench: 6 }, kinds: { toyTable: 2.5, workbench: 2, paintBench: 1.5, shelf: 2, shelfTop: 1, wrapTable: 1.2, sleigh: 1.5, sortTable: 0.8, mantel: 0.8, sill: 0.8, sideboard: 0.8, coffeeTable: 0.6, sideTable: 0.5, desk: 0.6, roundTable: 0.4, table: 0.6, bookshelf: 0.6, pigeonholes: 0.5, hay: 0.4 } },
    rubberDuck: { caps: { ...ODD, shelf: 5 }, kinds: { toyTable: 2.5, workbench: 2, paintBench: 1.5, shelf: 2, shelfTop: 1, wrapTable: 1.2, sleigh: 1.5, sortTable: 0.8, mantel: 0.8, sill: 0.8, sideboard: 0.8, coffeeTable: 0.6, sideTable: 0.5, desk: 0.6, roundTable: 0.4, table: 0.6, bookshelf: 0.6, pigeonholes: 0.5, counter: 0.8 } },
    jackInBox: { caps: { ...ODD, shelf: 5 }, kinds: { toyTable: 2.5, workbench: 2, paintBench: 1.5, shelf: 2, shelfTop: 1, wrapTable: 1.2, sleigh: 1.5, sortTable: 0.8, mantel: 0.8, sill: 0.8, sideboard: 0.8, coffeeTable: 0.6, sideTable: 0.5, desk: 0.6, roundTable: 0.4, table: 0.6, bookshelf: 0.6, pigeonholes: 0.5 } },
    gingerbread: {
      caps: { ...ODD, counter: 6, tray: 12, roundTable: 4, bakeTable: 8 },
      kinds: { bakeTable: 3, counter: 3, tray: 3, roundTable: 2, table: 1, desk: 1.5, mantel: 1.2, coffeeTable: 1.5, sill: 0.8, workbench: 0.5, sideTable: 1, ovenLedge: 1.5,
        sortTable: 0.6, sideboard: 0.6 },
    },
  }, 0.5);

  // elves whose hands got no bell hold up a lantern instead
  for (const k of ['hand_bell', 'hand_cocoaMug']) for (const sl of w.slots[k] || []) if (!sl.used && sl.fallback) w.drop(sl.fallback, [{}], { slot: sl });
  decorate(w.targets.map((t) => t.pbAbs));
  w.flush();

  return { world: w, pic: PIC, W: PIC.u1 - PIC.u0, H: PIC.v1 - PIC.v0, targets: w.targets, sky: xmasLevel.sky };
}
