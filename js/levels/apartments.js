// Level 6: Apartments.
// A stepped apartment block: three storeys that step back towards the back corner like
// terraces, with every flat's roof taken off so you look down into it. The top storey is
// an L of flats along the two back walls; the middle storey is the next L in; in front,
// at ground level, the shared courtyard with a pool. Each flat belongs to someone with
// their own taste: the cat lover, the gamer, the family, the plant lover, the musician,
// the bookworm, the artist, the fitness fan, the baker, the retired couple, the student.
import { World, pictureFor } from '../world.js';
import { C, TARGET_INFO, pick, rr, tint, mulberry32 } from '../kit.js';
import '../kit-decor.js';
import '../kit-furn.js';
import '../kit-groups.js';
import { setCritterGlasses } from '../kit-critters.js';
import '../kit-xmas.js';
import '../kit-school.js';
import '../kit-hospital.js';
import '../kit-shop.js';
import '../kit-home.js';

const SETS = [['remote', 20], ['slipper', 20], ['toothbrush', 20], ['gameController', 20], ['yarnBall', 20], ['specs', 15], ['oddSock', 12], ['carKeys', 10]];
const TYPES = SETS.map((s) => s[0]);
const notTarget = (list) => list.filter((n) => !TYPES.includes(n));
TARGET_INFO.carKeys = { label: 'Keys', icon: { rot: 0.4 } };

const L = 3000, SH = 300, WALL_H = 3 * SH;
const PIC = pictureFor(L, WALL_H);
const P = Math.PI;
const CELL = 750;

// ---------------------------------------------------------------- what goes where
const SIDE = notTarget(['book', 'magazines', 'tissueBox', 'photoFrame', 'vaseFlowers', 'candyBowl', 'mug', 'smallPlant', 'tableLamp']);
const KITCHEN = notTarget(['plateStack', 'dishRack', 'kettle', 'toaster', 'fruitBowl', 'breadLoaf', 'cerealBox', 'milkCarton', 'soapBottle', 'herbPots', 'teaBox', 'cookieJar', 'mixingBowl']);
const BEDSIDE = notTarget(['tableLamp', 'book', 'alarmClock', 'photoFrame', 'waterJug', 'tissueBox']);
const DESK = notTarget(['monitor', 'book', 'mug', 'pizzaBox', 'headphones', 'stickies', 'lavaLamp', 'bottle']);
const VANITY = notTarget(['soapBottle', 'handGel', 'tissueBox', 'smallPlant']);

const THEMES = {
  cats: [['catTree', 2, { max: 1 }], ['dogBed', 1, { max: 1, jitter: P }], ['armchair', 1, { max: 1, kind: 'sofa' }], ['plantBig', 0.6, { max: 1 }]],
  gamer: [['beanBag', 1.5, { max: 2, jitter: P }], ['pcTower', 1, { max: 1 }], ['boxStack', 0.6, { max: 1 }], ['standingFan', 0.5, { max: 1 }]],
  family: [['kidUse_gameController', 1, { face: 0.75, max: 1 }], ['toyChest', 1.5, { max: 1 }], ['dollHouse', 1, { max: 1, jitter: 0.5 }], ['rockingHorseBig', 1, { max: 1, jitter: P }], ['kid', 1.5, { max: 2, jitter: P }], ['kidWave', 1, { max: 1, jitter: P }]],
  plants: [['plantBig', 2, { max: 3 }], ['plantMonstera', 1.5, { max: 2 }], ['plantSnake', 1.5, { max: 2 }], ['plantPalm', 1, { max: 1 }], ['cactusBig', 1, { max: 1 }], ['planterBox', 1, { max: 1, o: { w: 120 } }]],
  music: [['piano', 1.5, { max: 1, wall: 1, kind: 'piano' }], ['drumKit', 1.2, { max: 1 }], ['guitarStand', 1.2, { max: 2, jitter: 0.6 }], ['musicStand', 0.8, { max: 1, jitter: 0.5 }], ['recordPlayer', 1, { max: 1, wall: 1, kind: 'sideboard' }]],
  books: [['bookshelf', 2, { max: 3, wall: 1, kind: 'bookshelf' }], ['readingNook', 1, { max: 1, wall: 1 }], ['floorLamp', 0.6, { max: 1 }], ['armchair', 1, { max: 1, kind: 'sofa' }]],
  art: [['easelCanvas', 1.5, { max: 2, jitter: 0.6 }], ['canvasStack', 1, { max: 1 }], ['artTable', 1, { max: 1, kind: 'artTable' }], ['plantBig', 0.5, { max: 1 }]],
  fitness: [['weights', 1.5, { max: 1 }], ['exerciseBike', 1.5, { max: 1, jitter: 0.4 }], ['standingFan', 0.8, { max: 1 }], ['plantSnake', 0.6, { max: 1 }]],
  baker: [['counter', 1.5, { max: 1, wall: 1, kind: 'counter', o: { w: 200, cab: C.yellow } }], ['flourSacks', 1, { max: 1 }], ['bakeRack', 1, { max: 1 }], ['cafeSet', 1, { max: 1 }]],
  retired: [['armchair', 1.5, { max: 2, kind: 'sofa', jitter: 0.4 }], ['grandfatherClock', 1, { max: 1, wall: 1 }], ['sideTable', 1, { max: 2, kind: 'sideTable' }], ['displayShelf', 1, { max: 1, wall: 1, kind: 'displayShelf' }], ['dogBed', 0.6, { max: 1 }]],
  student: [['laundryBasket', 1.5, { max: 2, jitter: P }], ['clothesRack', 1, { max: 1, jitter: 0.4 }], ['beanBag', 1.2, { max: 1, jitter: P }], ['boxStack', 1, { max: 1 }], ['guitarStand', 0.6, { max: 1, jitter: 0.6 }], ['bicycle', 0.6, { max: 1 }]],
};
const LITTER = notTarget(['crumbs', 'toyBrick', 'cushion', 'wrapper', 'chipPacket', 'droppedPaper', 'magazines', 'pizzaBox']);
const COMMON = [['homeLounge', 3, { max: 1 }], ['clothesRack', 0.5, { max: 1, jitter: 0.3 }], ['knittingBasket', 0.4, { max: 1, jitter: P }], ['tvUnit', 2, { max: 1, wall: 1, kind: 'tvStand' }], ['cafeSet', 1.5, { max: 1 }], ['wardrobe', 1, { max: 1, wall: 1 }],
  ['washer', 1, { max: 1, wall: 1, kind: 'laundry' }], ['critter', 1.5, { max: 2, jitter: P }], ['critterWave', 0.4, { max: 1, jitter: P }], ['plantBig', 0.5, { max: 1 }],
  ['sideTable', 0.6, { max: 1, kind: 'sideTable' }], ['laundryBasket', 0.4, { max: 1, jitter: P }], ['bin', 0.3, { max: 1 }]];
const OUTSIDE = [['critter', 1.5, { jitter: P, max: 3 }], ['kid', 1.5, { jitter: P, max: 3 }], ['sunLounger', 1.5, { max: 3, jitter: 0.3, kind: 'lounger' }],
  ['parasolTable', 1.2, { max: 2 }], ['schoolTree', 0.8, { max: 1 }], ['planterBox', 0.8, { max: 2, o: { w: 120 } }], ['bicycle', 0.6, { max: 1 }], ['bin', 0.3, { max: 1 }]];
const CAPS = { homeLounge: 14, clothesRack: 8, knittingBasket: 6, seatingSet: 14, tvUnit: 14, piano: 2, drumKit: 2, catTree: 2, readingNook: 2, grandfatherClock: 2, sunLounger: 6, parasolTable: 4, schoolTree: 3, bicycle: 3, kid: 12 };

export const apartmentsLevel = {
  id: 'apartments',
  version: 6,
  name: 'Apartments',
  blurb: 'A stepped apartment block with the roofs off: a dozen flats, each with its own tenant, and a pool.',
  targets: TYPES,
  perType: Object.fromEntries(SETS),
  active: 3,
  stars: [25 * 60, 45 * 60],
  sky: 0xc8e4fb,
  build,
};

// cells (i, j) of 7.5 m: the storey each one's flat is on (2 = top), or -1 for the courtyard
const storeyOf = (i, j) => (i === 0 || j === 0 ? 2 : i === 1 || j === 1 ? 1 : -1);

function build(gl, seed) {
  setCritterGlasses(false); // glasses are things to find here
  try { return buildScene(gl, seed); } finally { setCritterGlasses(true); }
}

function buildScene(gl, seed) {
  const w = new World(gl, seed, PIC);
  const lay = mulberry32(seed ^ 0xa9a27);
  const FLAT_FLOORS = [[C.woodL, tint(C.woodL, -0.07), 50], [C.peach, tint(C.peach, -0.06), 75], [C.mint, tint(C.mint, -0.06), 75], [C.lilac, tint(C.lilac, -0.06), 75],
    [C.butter, tint(C.butter, -0.06), 75], [C.wood, tint(C.wood, 0.1), 50], [C.sky, tint(C.sky, -0.06), 75], [C.rose, tint(C.rose, -0.05), 75]];
  const themes = Object.keys(THEMES).sort(() => lay() - 0.5);
  const flats = [];

  // ------------------------------------------------------------ the block: floors on three storeys, the courtyard in front
  const facadeCol = '#efe2c9';
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const k = storeyOf(i, j), x0 = i * CELL, z0 = j * CELL, x1 = x0 + CELL, z1 = z0 + CELL;
    if (k < 0) { w.floor(x0, z0, x1, z1, C.greyL, { tile: 75, col2: tint(C.greyL, -0.05), topW: 0 }); continue; }
    const [c, c2, t] = FLAT_FLOORS[(i * 5 + j * 3) % FLAT_FLOORS.length];
    const y = k * SH;
    w.floor(x0, z0, x1, z1, c, { tile: t, col2: c2, topW: 0.05, kind: 'flatFloor', y, under: y ? y : 3, underCol: facadeCol });
    flats.push({ x0, z0, x1, z1, y, i, j, theme: themes[flats.length % themes.length] });
  }
  // the courtyard's grass and the facades on the steps (with windows of the rooms behind)
  w.floor(1500, 2600, L, L, C.leaf, { tile: 120, col2: C.leafD, topW: 0, lift: 0.4 });
  w.floor(2600, 1500, L, 2600, C.leaf, { tile: 120, col2: C.leafD, topW: 0, lift: 0.4 });
  for (const [ax, a0, a1, at, y0] of [['z', CELL, L, CELL, SH], ['x', CELL, L, CELL, SH], ['z', 2 * CELL, L, 2 * CELL, 0], ['x', 2 * CELL, L, 2 * CELL, 0]]) {
    // a plain wall with a row of windows on each step
    const len = a1 - a0;
    for (let a = a0 + 80; a < a1 - 150; a += 200) {
      const m = a + 60;
      if (ax === 'z') w.put('terraceWindow', at, y0, m, P / 2, { force: true });
      else w.put('terraceWindow', m, y0, at, 0, { force: true });
    }
    void len;
  }
  // glass balustrades along the edges of the top and middle storeys
  for (const [ax, a0, a1, at, y] of [['z', CELL, L, CELL, 2 * SH], ['x', CELL, L, CELL, 2 * SH], ['z', 2 * CELL, L, 2 * CELL, SH], ['x', 2 * CELL, L, 2 * CELL, SH]]) {
    for (let a = a0; a < a1 - 1; a += 300) {
      const m = Math.min(a1, a + 300), mid = (a + m) / 2;
      if (ax === 'z') w.put('balconyRail', at - 3, y, mid, P / 2, { w: m - a, force: true });
      else w.put('balconyRail', mid, y, at - 3, 0, { w: m - a, force: true });
    }
  }

  // ------------------------------------------------------------ outside back walls, three storeys of windows
  const BW = L + 16, xc = BW / 2 - 16, wallCol = '#f4e8d2';
  const winRow = (n) => { const r = []; for (let s = 0; s < 3; s++) for (let c = 0; c < n; c++) { const a = 140 + c * 375; r.push([a, a + 150, s]); } return r; };
  w.put('backWall', xc, 0, 0, 0, { w: BW, h: WALL_H, col: wallCol, force: true, kind: 'sill', storeyH: SH, windows: winRow(8).map(([a, b, s]) => [a - xc, b - xc, s]) });
  w.put('backWall', 0, 0, xc, P / 2, { w: BW, h: WALL_H, col: tint(wallCol, -0.04), force: true, kind: 'sill', storeyH: SH, windows: winRow(8).map(([a, b, s]) => [xc - b, xc - a, s]) });

  // ------------------------------------------------------------ partition walls between flats (cut away)
  const iw = '#fbf5ea';
  for (const f of flats) {
    const { x0, z0, x1, z1, y } = f;
    if (storeyOf(f.i + 1, f.j) === storeyOf(f.i, f.j)) w.wall('z', z0, z1, x1, { col: iw, y });
    if (storeyOf(f.i, f.j + 1) === storeyOf(f.i, f.j)) w.wall('x', x0, x1, z1, { col: iw, y });
    void x0;
  }

  // ------------------------------------------------------------ each flat: bathroom, kitchen, bed, then the tenant's things
  for (const f of flats) {
    const { x0, z0, x1, z1, y } = f;
    // bathroom in the back corner
    w.floor(x0, z0, x0 + 300, z0 + 260, C.white, { tile: 30, col2: C.sky, topW: 0, lift: 0.3, y });
    w.wall('z', z0, z0 + 260, x0 + 300, { col: iw, y, doors: [[z0 + 150, z0 + 250]] });
    w.wall('x', x0, x0 + 190, z0 + 260, { col: iw, y });
    w.put('bathtub', x0 + 110, y, z0 + 45, 0, { kind: 'bathEdge' });
    w.put('vanity', x0 + 250, y, z0 + 32, 0, { kind: 'vanity' });
    w.put('toilet', x0 + 40, y, z0 + 200, P / 2, { kind: 'cistern' });
    w.put('bathCabinet', x0 + 270, y, z0 + 110, -P / 2, { kind: 'bathShelf' });
    // kitchen along the back
    w.put('counter', x0 + 470, y, z0 + 33, 0, { w: 280, sinkAt: -60, cab: pick(lay, [C.white, C.teal, C.sky, C.mint, C.yellow]), kind: 'counter' });
    w.put('fridge', x0 + 660, y, z0 + 36, 0, { kind: 'fridge' });
    // bed against the side
    w.put('doubleBed', x0 + 115, y, z0 + 450, P / 2, { kind: 'bed', sleeper: lay() < 0.25 });
    w.put('nightstand', x0 + 30, y, z0 + 320, P / 2, { kind: 'bedside' });
    w.put('nightstand', x0 + 30, y, z0 + 580, P / 2, { kind: 'bedside' });
    // key hooks by the door, where the back of the flat is a solid wall
    if (f.i === 0 || (f.i === 1 && f.j >= 1)) w.put('keyHooks', x0, y + 105, z0 + 690, P / 2, { force: true });
    // the gamer's desk goes in first, so the furniture fills round it
    if (f.theme === 'gamer') { w.put('desk', x1 - 120, y, z1 - 60, P, { kind: 'desk', top: C.dark, frame: C.red }); w.put('monitor', x1 - 140, y + 75, z1 - 80, P); w.put('monitor', x1 - 90, y + 75, z1 - 80, P - 0.3); }
    // the rest of the flat
    // (the filler keeps out of the bathroom)
    for (const reg of [[x0 + 6, z0 + 266, x1 - 6, z1 - 6], [x0 + 306, z0 + 70, x1 - 6, z0 + 266]]) {
      w.fill(reg, THEMES[f.theme], { walls: ['z1', 'x1'], tries: 90, caps: CAPS, y });
      w.fill(reg, COMMON, { walls: ['z1', 'x1'], tries: 120, caps: CAPS, y });
    }
  }

  // ------------------------------------------------------------ the courtyard
  w.put('pool', 2250, 0, 2150, 0, { w: 520, d: 300 });
  w.put('bbq', 1700, 0, 2500, 0);
  w.fill([1506, 1506, L, L], OUTSIDE, { walls: [], tries: 220, caps: CAPS });

  // ------------------------------------------------------------ clutter on the surfaces
  const decorate = (avoid) => {
    const o = (per, min, max) => ({ per, min, max, avoid });
    const r1 = !avoid;
    w.decorate(['counter'], KITCHEN, o(r1 ? 3000 : 1500, 1, r1 ? 2 : 4));
    w.decorate(['bedside'], BEDSIDE, o(r1 ? 4000 : 1500, 0, 1));
    w.decorate(['coffeeTable', 'sideTable', 'roundTable'], SIDE, o(r1 ? 3000 : 1500, 0, r1 ? 1 : 3));
    w.decorate(['desk'], DESK, o(1500, 1, 3));
    w.decorate(['vanity'], VANITY, o(4000, 0, 1));
    w.decorate(['tvStand'], ['book', 'photoFrame', 'smallPlant', 'candyBowl'], o(r1 ? 4000 : 2000, 0, 1));
    if (!r1) w.decorate(['flatFloor'], LITTER, o(70000, 0, 1));
  };
  decorate(null);
  w.flush();

  // ------------------------------------------------------------ the things to find
  const ODD = { '*': 12 };
  w.placeTargets(TYPES, apartmentsLevel.perType, {
    remote: { scale: [0.9, 1.2], slots: [{ name: 'hand_remote', chance: 1 }, { name: 'tuck_remote', chance: 0.4 }], caps: ODD, kinds: { coffeeTable: 3, sofa: 3, tvStand: 2, bedside: 1, bed: 0.5, roundTable: 0.8, sideTable: 1 } },
    slipper: { scale: [0.7, 1.4], caps: { ...ODD, flatFloor: 20 }, kinds: { flatFloor: 1, bed: 0.6, sofa: 0.3 } },
    toothbrush: { caps: { ...ODD, vanity: 20, bathShelf: 20 }, kinds: { vanity: 5, bathShelf: 3, bathEdge: 2, cistern: 1.5, counter: 0.5 } },
    gameController: { scale: [0.9, 1.15], slots: [{ name: 'hand_gameController', chance: 1 }], caps: ODD, kinds: { coffeeTable: 2.5, sofa: 2.5, tvStand: 2.5, desk: 3, bed: 1.5, sideTable: 1, roundTable: 0.5, lounger: 0.5 } },
    yarnBall: { scale: [0.6, 1.6], slots: [{ name: 'hand_yarnBall', chance: 1 }, { name: 'tuck_yarnBall', chance: 0.6 }], caps: ODD, kinds: { sofa: 3, coffeeTable: 1.5, bed: 1.5, sideTable: 1, bedside: 1, roundTable: 0.5, lounger: 0.5 } },
    specs: { caps: ODD, kinds: { bedside: 3, coffeeTable: 2, desk: 2, sofa: 1, bookshelf: 1, roundTable: 1, sideTable: 1.5, lounger: 1 } },
    oddSock: { scale: [0.7, 1.4], slots: [{ name: 'hang_oddSock', chance: 0.4 }, { name: 'tuck_oddSock', chance: 0.4 }], caps: ODD, kinds: { bed: 2, flatFloor: 0.6, laundry: 2.5, sofa: 1, lounger: 0.5 } },
    carKeys: { scale: [0.9, 1.4], slots: [{ name: 'hang_carKeys', chance: 0.5 }], caps: ODD, kinds: { counter: 2, bedside: 1.5, coffeeTable: 1.5, roundTable: 1.5, desk: 1, sideboard: 1, tvStand: 1 } },
  }, 0.5);
  for (const [k, list] of Object.entries(w.slots)) if (k.startsWith('hand_')) for (const sl of list) if (!sl.used && sl.fallback) w.drop(sl.fallback, [{}], { slot: sl });
  decorate(w.targets.map((t) => t.pbAbs));
  w.flush();

  return { world: w, pic: PIC, W: PIC.u1 - PIC.u0, H: PIC.v1 - PIC.v0, targets: w.targets, sky: apartmentsLevel.sky };
}
