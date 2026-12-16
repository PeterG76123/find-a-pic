// Level 1: Busy Office.
// A 30 m x 30 m office floor seen from above at an angle (isometric style). The camera
// looks at the back corner, where two full-height outside walls meet (lifts, windows,
// kitchen cupboards). Inside walls are drawn cut away at waist height, like a doll's
// house, so you can see into every room.
//
// Build order: rooms and their main furniture by hand, then every leftover patch of floor
// is filled with things that belong in that room, then every surface gets its clutter,
// then the objects to find are hidden, then a second round of clutter fills the gaps
// around them (keeping clear of the hidden objects so none get covered up).
//
// The picture only shows a diamond of the floor: |x - z| < ~1960 and x + z < ~4030.
// World axes: x runs down-right from the back corner, z runs down-left, y is up. Units: cm.
import { World, pictureFor } from '../world.js';
import { C, TARGET_INFO, pick, rr, tint, mulberry32 } from '../kit.js';
import '../kit-decor.js';
import '../kit-furn.js';
import '../kit-critters.js';
import '../kit-groups.js';
import '../kit-shop.js';

// The sets of objects to find, in the order they come up (3 on the list at a time; when one
// set is done the next takes its place). Nothing in the scenery may be one of these.
const SETS = [['mug', 20], ['stapler', 20], ['pen', 20], ['keyboard', 20], ['scissors', 20], ['rubiksCube', 15], ['rubberDuck', 12], ['lavaLamp', 10]];
const TYPES = SETS.map((s) => s[0]);
const notTarget = (list) => list.filter((n) => !TYPES.includes(n));
TARGET_INFO.rubiksCube = { label: 'Puzzle cubes', icon: { rot: 0.6 } };
TARGET_INFO.rubberDuck = { label: 'Rubber ducks', icon: { rot: 0.5 } };
TARGET_INFO.lavaLamp = { label: 'Lava lamps', icon: { rot: 0.4 } };

const L = 3000, WALL_H = 290;
const PIC = pictureFor(L, WALL_H);
const P = Math.PI;

// ---------------------------------------------------------------- what goes where
const DESK = notTarget(['photoFrame', 'photoFrame', 'vaseFlowers', 'fishTank', 'snowGlobe', 'eiffel', 'luckyCat', 'rubberDuck',
  'cactus', 'succulent', 'globeDesk', 'rubiksCube', 'toyRobot', 'dinoToy', 'teddy', 'trophyStar', 'newtonsCradle',
  'hourglass', 'lavaLamp', 'deskFan', 'headphones', 'nameplate', 'deskCalendar', 'stressBall', 'miniFlag', 'palmIsland',
  'pyramid', 'leaningTower', 'windmill', 'piggyBank', 'toyCar', 'bonsai', 'candyBowl', 'alarmClock', 'bookEnds',
  'magazineFile', 'cupcake', 'sandwich', 'lunchbox', 'sleepyCat', 'stickies', 'stickies', 'notepad', 'book', 'folder',
  'phone', 'envelope', 'apple', 'banana', 'donut', 'bottle', 'smallPlant', 'tissueBox', 'paperStack', 'inTray', 'plantPot', 'deskLamp']);
const KITCHEN = notTarget(['fruitPile', 'dishRack', 'plateStack', 'cuttingBoard', 'breadLoaf', 'cerealBox', 'milkCarton', 'soapBottle',
  'paperTowel', 'blender', 'herbPots', 'cakeStand', 'teaBox', 'donutBox', 'pizzaBox', 'banana', 'apple', 'bottle', 'plateCookies', 'toaster', 'kettle']);
const CAFE = notTarget(['plateCookies', 'donutBox', 'sandwich', 'cupcake', 'apple', 'banana', 'magazines', 'phone', 'bottle', 'fruitPile', 'pizzaBox', 'lunchbox', 'vaseFlowers']);
const MEETING = notTarget(['laptop', 'notepad', 'notepad', 'folder', 'conferencePhone', 'projector', 'bottle', 'plateCookies', 'phone', 'paperStack', 'donutBox']);
const LOUNGE = notTarget(['magazines', 'boardGame', 'remote', 'candyBowl', 'plateCookies', 'donutBox', 'vaseFlowers', 'book', 'succulent', 'pizzaBox', 'sleepyCat', 'tableLamp']);
const SHELF = notTarget(['binders', 'archiveBox', 'bookRow', 'trailingPlant', 'paperReams', 'globeDesk', 'trophyStar', 'smallPlant', 'cactus', 'magazineFile', 'tissueBox', 'toolbox', 'cableCoil', 'box']);
const SILL = notTarget(['smallPlant', 'cactus', 'succulent', 'bonsai', 'sleepyCat', 'rubberDuck', 'photoFrame', 'book', 'vaseFlowers', 'snowGlobe', 'trailingPlant', 'luckyCat']);
const SIDE = notTarget(['vaseFlowers', 'tableLamp', 'bookEnds', 'photoFrame', 'trophyStar', 'globeDesk', 'fruitPile', 'plateCookies', 'bonsai', 'magazines', 'candyBowl', 'snowGlobe']);
const TOPS = notTarget(['trailingPlant', 'archiveBox', 'smallPlant', 'photoFrame', 'cactus', 'tissueBox', 'magazineFile', 'plantPot', 'binders', 'boxStack', 'teddy']);

// Floor props by room: [name, weight, {wall, jitter, max, o, kind}]. Mostly arranged groups
// (see kit-groups.js), each with a limit, so rooms look furnished rather than scattered.
// Some workers are busy using one of the objects to find (sipping from a mug, cutting paper,
// writing on a clipboard...). They stand turned towards the viewer so it is plain to see.
const USERS = ['mug', 'pen', 'stapler', 'keyboard'].map((t) => ['critterUse_' + t, 0.45, { face: 0.75, max: 1 }]);
const walkers = (n) => [['critter', 2, { jitter: P, max: n }], ['critterWave', 0.7, { jitter: P, max: 2 }], ['critterCarry', 1, { jitter: P, max: 2 }], ['critterPhone', 0.7, { jitter: P, max: 2 }], ...USERS,
  ['critterUse_rubiksCube', 0.3, { face: 0.75, max: 1 }], ['critterUse_rubberDuck', 0.2, { face: 0.75, max: 1 }]];
const LITTER = notTarget(['paperBall', 'paperBall', 'droppedPaper', 'stickyNote', 'stickyNote', 'coffeeSpill', 'rubberBands', 'cableTie', 'receipt', 'flyer']);
const ROOM_FILL = {
  lobby: [...walkers(6), ['seatingSet', 3, { max: 2 }], ['cafeSet', 1.5, { max: 2 }], ['plantCorner', 1.5, { max: 3 }], ['benchSet', 1, { max: 2 }],
    ['coatCorner', 1, { max: 1, wall: 1 }], ['waterStation', 1, { max: 1, wall: 1 }], ['magazineRack', 0.6, { wall: 1, max: 1 }], ['statue', 0.6, { max: 1 }],
    ['displayShelf', 0.6, { wall: 1, max: 1, kind: 'displayShelf' }], ['sideboard', 0.6, { wall: 1, max: 1, kind: 'sideboard', o: { w: 120 } }],
    ['dogBed', 0.4, { max: 1, jitter: P }], ['wetFloorSign', 0.4, { jitter: 0.6, max: 1 }], ['bin', 0.5, { max: 2 }], ['beanbagSet', 0.5, { max: 1 }], ['suitcase', 0.6, { max: 2, jitter: 0.8 }], ['sculpture', 0.5, { max: 1 }], ['easelArt', 0.4, { max: 1 }], ['fishBowlStand', 0.4, { max: 1 }]],
  kitchen: [...walkers(5), ['cafeSet', 2, { max: 3 }], ['plantCorner', 1, { max: 2 }], ['bin', 0.6, { max: 2 }], ['wetFloorSign', 0.4, { jitter: 0.6, max: 1 }],
    ['cleaningCart', 0.4, { max: 1 }], ['storageCorner', 0.4, { max: 1, wall: 1 }], ['stackedChairs', 0.4, { max: 1 }], ['waterStation', 0.3, { max: 1 }]],
  meeting: [['plantCorner', 1, { max: 2 }], ['flipchart', 1, { max: 1 }], ['sideboard', 1, { wall: 1, kind: 'sideboard', o: { w: 120 }, max: 2 }],
    ['chair', 0.6, { jitter: P, max: 2 }], ['waterStation', 0.5, { max: 1 }], ['stackedChairs', 0.4, { max: 1 }], ['critter', 0.6, { jitter: P, max: 2 }], ['cafeSet', 0.6, { max: 1 }]],
  manager: [['readingNook', 1, { wall: 1, max: 1 }], ['plantCorner', 1, { max: 3 }], ['globeStand', 0.8, { max: 1 }], ['golfBag', 0.6, { max: 1 }],
    ['miniFridge', 0.6, { wall: 1, kind: 'miniFridge', max: 1 }], ['coatCorner', 0.6, { max: 1 }], ['filingRow', 0.8, { wall: 1, max: 2 }],
    ['cafeSet', 0.8, { max: 1 }], ['aquarium', 0.5, { wall: 1, max: 1 }], ['displayShelf', 0.6, { wall: 1, max: 1, kind: 'displayShelf' }],
    ['floorLamp', 0.5, { max: 1 }], ['critterPhone', 0.4, { jitter: P, max: 1 }], ['bin', 0.4, { max: 1 }], ['storageCorner', 0.3, { max: 1 }]],
  office: [...walkers(8), ['printStation', 1.2, { max: 4 }], ['filingRow', 1.2, { max: 4 }], ['plantCorner', 1, { max: 4 }], ['waterStation', 0.6, { max: 2 }],
    ['coatCorner', 0.6, { max: 2 }], ['planterBox', 0.8, { o: { w: 120 }, max: 4 }], ['lockers', 0.5, { o: { n: 3 }, kind: 'lockers', max: 2 }],
    ['storageCorner', 0.5, { max: 2 }], ['bicycle', 0.3, { max: 1 }], ['dogBed', 0.3, { max: 1, jitter: P }], ['cleaningCart', 0.2, { max: 1 }], ['cleaner', 0.25, { max: 1 }], ['mailCart', 0.3, { max: 1, jitter: 0.4 }],
    ['parcelPile', 0.4, { max: 1, jitter: 0.5 }], ['suitcase', 0.3, { max: 1, jitter: 0.8 }], ['fishBowlStand', 0.3, { max: 1 }]],
  copy: [...walkers(3), ['copier', 1, { kind: 'copier', max: 1 }], ['printStation', 1, { max: 2 }], ['supplyShelf', 1.2, { wall: 1, kind: 'supplyShelf', max: 3 }],
    ['storageCorner', 1.2, { max: 3 }], ['filingRow', 1, { max: 2, wall: 1 }], ['pigeonholes', 0.8, { wall: 1, kind: 'pigeonholes', max: 1 }],
    ['lockers', 0.6, { wall: 1, o: { n: 3 }, kind: 'lockers', max: 1 }], ['serverRack', 0.6, { wall: 1, max: 2 }], ['cleaningCart', 0.4, { max: 1 }], ['recycleBins', 0.5, { max: 1 }], ['mailCart', 0.6, { max: 1, jitter: 0.4 }], ['parcelPile', 0.8, { max: 2, jitter: 0.5 }]],
  lounge: [...walkers(6), ['beanbagSet', 1.2, { max: 2 }], ['gameCorner', 1, { max: 1 }], ['cafeSet', 1, { max: 2 }], ['plantCorner', 1, { max: 3 }],
    ['readingNook', 0.8, { max: 1 }], ['pingPong', 0.6, { max: 1 }], ['magazineRack', 0.5, { max: 1 }], ['dogBed', 0.5, { max: 1, jitter: P }], ['seatingSet', 0.6, { max: 1 }]],
  corridor: [...walkers(3), ['plantCorner', 1, { max: 1 }], ['benchSet', 0.8, { max: 1 }], ['waterStation', 0.5, { max: 1 }], ['fireExt', 0.6, { jitter: 1, max: 1 }],
    ['bin', 0.4, { max: 1 }], ['wetFloorSign', 0.3, { jitter: 0.6, max: 1 }], ['bicycle', 0.4, { max: 1 }], ['cleaningCart', 0.3, { max: 1 }],
    ['filingRow', 0.6, { max: 1, wall: 1 }], ['printStation', 0.5, { max: 1, wall: 1 }], ['planterBox', 0.8, { max: 1, o: { w: 100 } }],
    ['sideboard', 1, { max: 1, wall: 1, kind: 'sideboard', o: { w: 100 } }], ['displayShelf', 0.8, { max: 1, wall: 1, kind: 'displayShelf', o: { w: 80 } }],
    ['lockers', 0.5, { max: 1, wall: 1, o: { n: 2 }, kind: 'lockers' }], ['mailCart', 0.5, { max: 1, jitter: 0.4 }], ['suitcase', 0.6, { max: 1, jitter: 0.8 }],
    ['easelArt', 0.5, { max: 1, jitter: 0.4 }], ['sculpture', 0.4, { max: 1 }], ['fishBowlStand', 0.4, { max: 1 }], ['parcelPile', 0.5, { max: 1, jitter: 0.5 }],
    ['vending', 0.3, { max: 1, wall: 1, kind: 'vending' }], ['magazineRack', 0.4, { max: 1, wall: 1 }], ['bookshelf', 0.5, { max: 1, wall: 1, kind: 'bookshelf', o: { w: 80 } }]],
};

// Second filler pass: single things, each at most once or twice per room, for the gaps
// the groups could not fill.
const one = (name, wt = 1, o = {}) => [name, wt, { max: 1, ...o }];
const two = (name, wt = 1, o = {}) => [name, wt, { max: 2, ...o }];
const SPARE_BASE = [two('plantSnake'), two('plantBig', 1, { jitter: P }), one('plantMonstera'), one('cactusBig'), two('bin', 1, { jitter: P }),
  one('umbrellaStand'), one('coatRack'), one('standingFan', 0.6, { jitter: 1 }), one('floorLamp', 0.6), one('critter', 1, { jitter: P }), one('critterCarry', 1, { jitter: P })];
const SPARE = {
  lobby: [...SPARE_BASE, one('shoppingBag', 1, { jitter: P }), one('handbag', 1, { jitter: P }), one('beanBag'), one('wetFloorSign', 0.6, { jitter: 0.6 }), one('sideTable', 1, { kind: 'sideTable' }), one('magazineRack')],
  kitchen: [...SPARE_BASE, one('stackedChairs'), one('wetFloorSign', 0.8, { jitter: 0.6 }), one('boxStack', 1, { kind: 'boxStack' }), one('recycleBins'), one('paperReams'), one('shoppingBag', 1, { jitter: P })],
  meeting: [...SPARE_BASE, one('stackedChairs'), one('boxStack', 1, { kind: 'boxStack' })],
  manager: [...SPARE_BASE, one('dogBed', 0.5), one('boxStack', 1, { kind: 'boxStack' }), one('handbag', 1, { jitter: P }), one('sideTable', 1, { kind: 'sideTable' }), one('magazineRack')],
  office: [...SPARE_BASE, two('backpack', 1, { jitter: P }), two('handbag', 1, { jitter: P }), one('shoppingBag', 1, { jitter: P }), one('boxStack', 1, { kind: 'boxStack' }),
    one('stepLadder', 0.6), one('cableCoil', 0.6, { jitter: P }), one('toolbox', 0.6, { jitter: 0.5 }), one('paperReams'), one('archiveBox', 1, { jitter: 0.3 }), one('recycleBins')],
  copy: [...SPARE_BASE, two('paperReams'), two('archiveBox', 1, { jitter: 0.3 }), one('toolbox', 1, { jitter: 0.5 }), one('cableCoil', 1, { jitter: P }), one('stepLadder'), two('boxStack', 1, { kind: 'boxStack' })],
  lounge: [...SPARE_BASE, two('beanBag', 1, { jitter: P }), one('sideTable', 1, { kind: 'sideTable' }), one('backpack', 1, { jitter: P }), one('magazineRack'), one('dogBed')],
  corridor: [...SPARE_BASE, one('backpack', 1, { jitter: P }), one('fireExt', 0.8), one('recycleBins', 0.6), one('boxStack', 0.6, { kind: 'boxStack' }), one('shoppingBag', 0.6, { jitter: P })],
};

// Limits for the whole level, so no prop turns up so often that it looks copy-pasted.
const CAPS = {
  waterStation: 5, coatCorner: 4, umbrellaStand: 2, coatRack: 3, fireExt: 5, bicycle: 2, cleaningCart: 2, wetFloorSign: 3,
  dogBed: 3, statue: 1, aquarium: 1, gameCorner: 1, pingPong: 1, benchSet: 4, printStation: 6, standingFan: 3, floorLamp: 4,
  stackedChairs: 2, stepLadder: 2, bin: 16, mailCart: 3, suitcase: 4, easelArt: 3, sculpture: 2, fishBowlStand: 2, parcelPile: 4,
  vending: 1, sideboard: 8, displayShelf: 5, bookshelf: 4, lockers: 3, globeStand: 1, golfBag: 1, magazineRack: 2, cactusBig: 3, plantMonstera: 4,
  plantSnake: 8, plantBig: 8, waterCooler: 2, recycleBins: 3, toolbox: 2, cableCoil: 2, shoppingBag: 3, handbag: 4, backpack: 5,
  critterUse_mug: 3, critterUse_pen: 3, critterUse_stapler: 3, critterUse_keyboard: 2, critterUse_rubiksCube: 2, critterUse_rubberDuck: 2, cleaner: 1, mailCart: 3,
  filingRow: 7, planterBox: 5, storageCorner: 5, readingNook: 2, seatingSet: 4, beanbagSet: 2, cafeSet: 6, plantCorner: 12,
};

export const officeLevel = {
  // id stays the same as the picture changes, so saves and best times carry over;
  // version goes up whenever the picture changes (see loadSave in main.js).
  id: 'office',
  version: 14,
  oldIds: ['office4'],
  name: 'Busy Office',
  blurb: 'A whole office floor: lifts, kitchen, meeting room, desks and a lounge.',
  targets: TYPES,
  perType: Object.fromEntries(SETS),
  active: 3, // sets on the list at a time
  stars: [25 * 60, 45 * 60], // time (s) for 3 stars, for 2 stars
  build,
};

function build(gl, seed) {
  const w = new World(gl, seed, PIC);
  const lay = mulberry32(seed ^ 0x2545f491); // layout details (which desk gets what)
  const corridor = (x0, z0, x1, z1) => w.floor(x0, z0, x1, z1, C.greyL, { tile: 50, col2: tint(C.greyL, 0.45), topW: 0 });

  // ------------------------------------------------------------ floors
  w.floor(0, 0, 800, 800, C.cream, { tile: 60, col2: C.greyL, topW: 0 }); // lift lobby
  corridor(800, 0, 1000, L);
  corridor(1000, 800, L, 1000);
  corridor(0, 800, 800, 1000);
  corridor(2000, 0, 2200, 800);
  corridor(2000, 1000, 2200, L);
  corridor(1000, 2000, 2000, 2200);
  corridor(0, 2000, 800, 2200);
  corridor(2200, 2000, L, 2200);
  const room = (x0, z0, x1, z1, col, col2, tile = 100) => w.floor(x0, z0, x1, z1, col, { tile, col2, topW: 0.03, kind: 'officeFloor' });
  room(1000, 0, 2000, 800, C.paper, C.peach, 40); // kitchen
  room(2200, 0, L, 800, C.mint, tint(C.mint, -0.06)); // meeting room
  room(0, 1000, 800, 2000, C.woodL, tint(C.woodL, -0.08), 50); // manager
  room(1000, 1000, 2000, 2000, C.sky, tint(C.sky, -0.07)); // open plan
  room(2200, 1000, L, 2000, C.lilac, tint(C.lilac, -0.07)); // open plan 2
  room(0, 2200, 800, L, C.greyL, tint(C.slate, 0.55)); // copy room
  room(1000, 2200, 2000, L, C.peach, tint(C.peach, -0.06)); // lounge
  room(2200, 2200, L, L, C.butter, tint(C.butter, -0.06));

  // ------------------------------------------------------------ outside walls (full height)
  const BW = L + 16, xc = BW / 2 - 16;
  w.put('backWall', xc, 0, 0, 0, {
    w: BW, h: WALL_H, col: C.cream, force: true, kind: 'sill',
    windows: [[1300, 1470], [2240, 2420], [2700, 2960], [2040, 2160]].map(([a, b]) => [a - xc, b - xc]),
  });
  w.put('backWall', 0, 0, xc, P / 2, {
    w: BW, h: WALL_H, col: tint(C.cream, -0.03), force: true, kind: 'sill',
    windows: [[1420, 1640], [2260, 2500]].map(([a, b]) => [xc - b, xc - a]),
  });
  const onWallZ = (name, x, y, o = {}) => w.put(name, x, y, 0, 0, { force: true, ...o }); // on the x-running wall
  const onWallX = (name, z, y, o = {}) => w.put(name, 0, y, z, P / 2, { force: true, ...o }); // on the z-running wall

  // Lift lobby: two lifts on each wall, company sign between them
  onWallZ('lift', 190, 0, { up: true }); onWallZ('lift', 500, 0);
  onWallX('lift', 500, 0, { up: true }); onWallX('lift', 190, 0);
  for (const x of [190, 500]) { w.keepClear(x - 70, 0, x + 70, 120); w.keepClear(0, x - 70, 120, x + 70); }
  onWallZ('logoSign', 355, 150); onWallX('worldMap', 355, 135, { w: 140 });
  onWallZ('clock', 690, 245); onWallX('exitSign', 700, 240);
  onWallZ('lightSwitch', 285, 105); onWallX('lightSwitch', 285, 105);
  onWallX('coatHooks', 690, 172, { w: 130 });
  onWallZ('acUnit', 690, 232);
  onWallX('photoWall', 690, 235, { n: 4 });

  // Corridor ends on the outside walls
  onWallZ('noticeBoardFull', 900, 110, { w: 140, h: 90 }); onWallZ('exitSign', 900, 240);
  onWallX('noticeBoardFull', 900, 110, { w: 140, h: 90 }); onWallX('exitSign', 900, 240);
  w.put('fireExt', 975, 0, 12, 0); w.put('fireExt', 12, 0, 975, 0);

  // Kitchen wall: cupboards over the counters, window over the sink
  onWallZ('upperCab', 1160, 150, { w: 250, cab: C.white, kind: 'upperCab' });
  onWallZ('upperCab', 1610, 150, { w: 250, cab: C.white, kind: 'upperCab' });
  onWallZ('mugHooks', 1385, 150, { n: 6 });
  onWallZ('clock', 1080, 247);
  onWallZ('menuBoard', 1915, 205);
  onWallZ('firstAid', 1800, 205);
  onWallZ('hangingPlant', 1385, 255);
  onWallZ('wallCalendar', 1500, 240);
  // Meeting room wall
  onWallZ('wallBoard', 2580, 100, { w: 200, kind: 'boardLedge' });
  onWallZ('acUnit', 2330, 250);
  onWallZ('hangingPlant', 2100, 250);

  // Manager's office wall
  onWallX('worldMap', 1155, 192, { w: 150 });
  onWallX('certificate', 1470, 258); onWallX('certificate', 1590, 258);
  onWallX('photoWall', 1790, 140, { n: 5 });
  onWallX('certificate', 1930, 190);
  onWallX('clock', 1700, 245);
  onWallX('thermostat', 1975, 120);
  // Copy room wall
  onWallX('noticeBoardFull', 2120, 110, { w: 120, h: 80 });
  onWallX('poster', 2600, 120, { w: 60, h: 80 });
  onWallX('commsBox', 2700, 130);

  // ------------------------------------------------------------ inside walls (cut away)
  const wallCol = C.white;
  const door = (ax, at, a0, a1) => (ax === 'x' ? w.keepClear(a0, at - 70, a1, at + 70) : w.keepClear(at - 70, a0, at + 70, a1));
  w.wall('z', 0, 800, 1000, { doors: [[540, 660]], col: wallCol }); door('z', 1000, 540, 660); // kitchen west
  w.wall('x', 1000, 2000, 800, { doors: [[1430, 1550]], col: wallCol }); door('x', 800, 1430, 1550); // kitchen south
  w.wall('z', 0, 800, 2000, { doors: [[540, 660]], col: wallCol }); door('z', 2000, 540, 660); // kitchen east
  w.wall('z', 0, 800, 2200, { doors: [[560, 680]], glass: true }); door('z', 2200, 560, 680); // meeting west
  w.wall('x', 2200, L, 800, { doors: [[2320, 2440]], glass: true }); door('x', 800, 2320, 2440); // meeting south
  w.wall('x', 0, 800, 1000, { doors: [[430, 550]], col: wallCol }); door('x', 1000, 430, 550); // manager north
  w.wall('z', 1000, 2000, 800, { doors: [[1720, 1840]], col: wallCol }); door('z', 800, 1720, 1840); // manager east
  w.wall('x', 0, 800, 2000, { col: wallCol }); // manager south
  w.wall('x', 0, 800, 2200, { doors: [[560, 680]], col: wallCol }); door('x', 2200, 560, 680); // copy room north
  w.wall('z', 2200, L, 800, { doors: [[2380, 2500]], col: wallCol }); door('z', 800, 2380, 2500); // copy room east

  // Runner carpets and walkways down the middle of the corridors
  const runner = (x0, z0, x1, z1, col) => {
    const along = x1 - x0 > z1 - z0;
    w.put('rug', (x0 + x1) / 2, 0, (z0 + z1) / 2, along ? 0 : P / 2, { w: Math.max(x1 - x0, z1 - z0), d: Math.min(x1 - x0, z1 - z0), col, noSolid: true });
  };
  runner(855, 40, 945, 760, C.rose); runner(855, 1040, 945, 1960, C.lilac); runner(855, 2240, 945, 2960, C.sky);
  runner(40, 855, 760, 945, C.butter); runner(1040, 855, 1960, 945, C.mint); runner(2240, 855, 2960, 945, C.peach);
  runner(2055, 1040, 2145, 1960, C.rose); runner(1040, 2055, 1960, 2145, C.lilac);
  w.keepClear(860, 0, 940, L); w.keepClear(0, 860, L, 940);
  w.keepClear(2060, 0, 2140, L); w.keepClear(0, 2060, L, 2140);

  // ------------------------------------------------------------ lift lobby
  w.put('rug', 420, 0, 650, 0, { w: 300, d: 140, col: C.rose, noSolid: true });
  w.put('receptionDesk', 420, 0, 470, 0, { kind: 'reception' });
  w.put('officeChair', 360, 0, 375, 0, {});
  w.put('critterSit', 360, 0, 375, 0);
  w.put('monitor', 330, 114, 450, P);
  w.keepClear(250, 520, 590, 600);
  w.put('aquarium', 690, 0, 23, 0);
  w.put('plantPalm', 60, 0, 760, 0);

  // ------------------------------------------------------------ kitchen
  w.put('counter', 1270, 0, 33, 0, { w: 500, sinkAt: 115, cab: C.teal });
  w.put('counter', 1640, 0, 33, 0, { w: 220, cab: C.teal });
  w.put('fridge', 1800, 0, 36, 0, { kind: 'fridge' });
  w.put('supplyShelf', 1915, 0, 24, 0, { w: 110, col: C.white, kind: 'pantry' });
  w.put('microwave', 1090, 92, 30, 0);
  w.put('coffeeMachine', 1190, 92, 26, 0);
  w.put('kettle', 1560, 92, 22, 0);
  w.put('toaster', 1660, 92, 28, 0);
  w.put('vending', 1046, 0, 120, P / 2, { kind: 'vending' });
  w.put('vending', 1046, 0, 215, P / 2, { kind: 'vending' });
  w.put('waterCooler', 1026, 0, 300, P / 2);
  w.put('partyTable', 1500, 0, 560, 0);
  for (const [x, r] of [[1440, P], [1560, P]]) { w.put('chair', x, 0, 625, r, { col: C.red }); w.put('critterSitUse_' + pick(lay, ['mug', 'mug', 'rubberDuck']), x, 0, 625, r); }
  w.put('miniFridge', 1033, 0, 365, P / 2, { kind: 'miniFridge' });
  w.put('recycleBins', 1030, 0, 465, P / 2);
  w.keepClear(1006, 90, 1500, 130);
  // island with stools
  w.put('counter', 1520, 0, 330, 0, { w: 260, cab: C.butter, top: C.woodL });
  for (const x of [1420, 1487, 1553, 1620]) w.put('stool', x, 0, 405, 0);
  for (const [tx, tz] of [[1220, 640], [1730, 620]]) {
    w.put('roundTable', tx, 0, tz, 0, { kind: 'roundTable' });
    for (const [dx, dz, r] of [[0, -80, 0], [80, 0, -P / 2], [0, 80, P], [-80, 0, P / 2]]) {
      if (lay() < 0.12) continue;
      w.put('chair', tx + dx, 0, tz + dz, r, { col: pick(lay, [C.red, C.yellow, C.teal, C.orange]) });
      if (lay() < 0.5) w.put('critterSit', tx + dx, 0, tz + dz, r);
    }
  }

  // ------------------------------------------------------------ meeting room (only its front half is in the picture)
  w.put('table', 2420, 0, 470, P / 2, { w: 300, d: 110, kind: 'table' });
  for (const z of [370, 470, 570]) {
    for (const [x, r] of [[2312, P / 2], [2528, -P / 2]]) {
      w.put('chair', x, 0, z, r, { col: C.blue, leg: C.greyD });
      if (lay() < 0.6) w.put('critterSit', x, 0, z, r);
    }
  }
  w.put('chair', 2420, 0, 270, 0, { col: C.blue }); w.put('critterSit', 2420, 0, 270, 0);
  w.put('chair', 2420, 0, 680, P, { col: C.blue });

  // ------------------------------------------------------------ manager's office
  w.put('rug', 420, 0, 1500, 0, { w: 420, d: 340, col: C.lilac, noSolid: true });
  w.put('desk', 380, 0, 1480, -P / 2, { w: 180, d: 85, top: C.woodD, frame: C.wood, kind: 'desk' });
  w.put('officeChair', 300, 0, 1480, P / 2, { col: C.dark });
  w.put('critterSit', 300, 0, 1480, P / 2);
  w.put('monitor', 410, 75, 1480, -P / 2);
  w.put('chair', 510, 0, 1420, -P / 2, { col: C.red }); w.put('chair', 510, 0, 1550, -P / 2, { col: C.red });
  if (lay() < 0.6) w.put('critterSit', 510, 0, 1550, -P / 2);
  w.put('bookshelf', 18, 0, 1060, P / 2, { kind: 'bookshelf' });
  w.put('bookshelf', 18, 0, 1155, P / 2, { kind: 'bookshelf' });
  w.put('displayShelf', 20, 0, 1257, P / 2, { kind: 'displayShelf' });
  w.put('grandfatherClock', 18, 0, 1345, P / 2);
  w.put('sideboard', 24, 0, 1530, P / 2, { w: 160, col: C.woodD, kind: 'sideboard' });
  w.put('dogBed', 180, 0, 1800, 0.4);
  w.put('sofa', 640, 0, 1050, 0, { w: 170, kind: 'sofa' });
  w.put('coffeeTable', 640, 0, 1160, 0, { w: 100, d: 55, kind: 'coffeeTable' });
  w.put('critterSit', 600, 0, 1060, 0);

  // ------------------------------------------------------------ copy room (front corner in the picture)
  w.put('copier', 470, 0, 2245, 0, { kind: 'copier' });
  w.put('supplyShelf', 330, 0, 2230, 0, { kind: 'supplyShelf' });
  w.put('printerStand', 730, 0, 2240, 0, { kind: 'printerStand' });
  w.put('shredder', 640, 0, 2380, 0);
  w.put('critter', 560, 0, 2340, P * 0.8);

  // ------------------------------------------------------------ open-plan desks
  const at3 = ([x, z], y) => [x, y, z];
  const station = (x, z, rot) => {
    const c = Math.cos(rot), s = Math.sin(rot);
    const at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    const flip = lay() < 0.5;
    const d = w.put('desk', x, 0, z, rot, { kind: 'desk', top: pick(lay, [C.woodL, C.white, C.woodL, C.butter]), frame: C.greyL, flipPed: flip });
    const chairRot = rot + P + rr(lay, -0.35, 0.35);
    if (lay() < 0.92) {
      const [cx, cz] = at(rr(lay, -15, 15), 66);
      w.put('officeChair', cx, 0, cz, chairRot, {});
      const k = lay();
      if (k < 0.6) w.put(k < 0.07 ? 'critterWave' : k < 0.12 ? 'critterPhone' : k < 0.2 ? 'critterSitUse_' + pick(lay, ['mug', 'mug', 'pen', 'rubiksCube', 'stapler']) : 'critterSit', cx, 0, cz, chairRot);
    }
    if (!d) return;
    if (lay() < 0.62) {
      const mx = rr(lay, -20, 20);
      w.put('monitor', ...at3(at(mx, -24), 75), rot + rr(lay, -0.12, 0.12));
      const [kx, kz] = at(mx + rr(lay, -4, 4), 12);
      w.slot('kb', kx, 75, kz, rot, [-24, 0, -9, 24, 4, 9]);
      if (lay() < 0.15) w.put('monitor', ...at3(at(mx > 0 ? mx - 58 : mx + 58, -22), 75), rot + (mx > 0 ? 0.3 : -0.3));
      if (lay() < 0.7) w.put('pcTower', ...at3(at(flip ? 50 : -50, -8), 0), rot);
    } else {
      w.put('laptop', ...at3(at(rr(lay, -20, 20), -2), 75), rot + rr(lay, -0.3, 0.3));
    }
    const u = lay();
    if (u < 0.35) w.put('bin', ...at3(at(flip ? 30 : -30, -18), 0), 0);
    else if (u < 0.55) w.put(pick(lay, ['backpack', 'handbag', 'shoppingBag']), ...at3(at(flip ? 92 : -92, 20), 0), rot + rr(lay, -0.6, 0.6));
  };
  const pod = (px, pz) => {
    w.put('panel', px, 75, pz, 0, { w: 300, h: 45, kind: 'panel' });
    for (const dx of [-76, 76]) {
      station(px + dx, pz - 40.5, P);
      station(px + dx, pz + 40.5, 0);
    }
  };
  for (const pz of [1170, 1500, 1830]) for (const px of [1170, 1500, 1830]) pod(px, pz);
  for (const pz of [1170, 1500]) for (const px of [2400, 2730]) pod(px, pz);
  w.put('whiteboard', 2560, 0, 1030, 0, { kind: 'board' });
  w.put('stationeryCupboard', 2340, 0, 1040, 0);

  // ------------------------------------------------------------ lounge (back corner in the picture)
  w.put('rug', 1420, 0, 2480, 0, { w: 520, d: 420, col: C.mint, round: true, noSolid: true });
  w.put('sofa', 1420, 0, 2270, 0, { w: 200, col: C.orange, kind: 'sofa' });
  w.put('sofa', 1200, 0, 2500, P / 2, { w: 160, col: C.teal, kind: 'sofa' });
  w.put('coffeeTable', 1420, 0, 2440, 0, { w: 130, d: 70, kind: 'coffeeTable' });
  w.put('critterSit', 1380, 0, 2270, 0);
  w.put('critterSit', 1200, 0, 2540, P / 2);
  w.put('tv', 1640, 0, 2470, -P / 2, { kind: 'tvStand' });
  w.put('foosball', 1120, 0, 2780, P / 2);

  // ------------------------------------------------------------ fill every leftover patch of floor
  const fill = (region, list, walls, tries = 300) => {
    w.fill(region, ROOM_FILL[list], { walls, tries, caps: CAPS });
    w.fill(region, SPARE[list], { walls, tries: 160, maxFails: 40, caps: CAPS });
  };
  fill([6, 6, 794, 794], 'lobby', ['x0', 'z0'], 260);
  fill([1006, 6, 1994, 794], 'kitchen', ['x0', 'z0']);
  fill([2206, 6, L, 794], 'meeting', ['x0', 'z0'], 120);
  fill([6, 1006, 794, 1994], 'manager', ['x0', 'z0']);
  fill([1006, 1006, 1994, 1994], 'office', [], 160);
  fill([2206, 1006, L, 1994], 'office', [], 160);
  fill([6, 2206, 794, L], 'copy', ['x0', 'z0']);
  fill([1006, 2206, 1994, L], 'lounge', [], 200);
  // corridors, a stretch at a time
  for (const [a0, a1] of [[6, 794], [1006, 1994], [2206, L]]) {
    fill([806, a0, 994, a1], 'corridor', ['x0'], 120);
    fill([a0, 806, a1, 994], 'corridor', ['z0'], 120);
    fill([2006, a0, 2194, a1], 'corridor', ['x0'], 120);
    fill([a0, 2006, a1, 2194], 'corridor', ['z0'], 120);
  }

  // ------------------------------------------------------------ clutter on every surface, round one
  const decorate = (avoid) => {
    const o = (per, min, max) => ({ per, min, max, avoid });
    w.decorate(['desk'], DESK, o(avoid ? 1500 : 2600, 2, avoid ? 5 : 4));
    if (avoid) w.decorate(['officeFloor'], LITTER, o(60000, 0, 2));
    w.decorate(['counter'], KITCHEN, o(1600, 1, 5));
    w.decorate(['roundTable'], CAFE, o(1500, 1, 3));
    w.decorate(['table'], MEETING, o(2200, 2, 8));
    w.decorate(['coffeeTable', 'sofa'], LOUNGE, o(1800, 0, 3));
    w.decorate(['sideTable'], ['tableLamp', 'vaseFlowers', 'magazines', 'succulent', 'candyBowl', 'sleepyCat', 'book'], o(900, 1, 1));
    w.decorate(['sideboard'], SIDE, o(1200, 1, 4));
    w.decorate(['reception'], ['vaseFlowers', 'candyBowl', 'nameplate', 'deskCalendar', 'phone', 'notepad', 'photoFrame', 'luckyCat', 'magazines', 'tissueBox'], o(2500, 2, 5));
    w.decorate(['bookshelf', 'shelf', 'supplyShelf', 'pantry', 'displayShelf'], SHELF, o(900, 0, 2));
    w.decorate(['filing', 'lockers', 'pigeonholes', 'miniFridge', 'printerStand', 'boxStack'], TOPS, o(1500, 0, 2));
    w.decorate(['sill'], SILL, o(500, 1, 3));
    w.decorate(['upperCab', 'fridge', 'vending'], ['box', 'archiveBox', 'trailingPlant', 'cerealBox', 'plateStack'], o(1800, 0, 2));
  };
  decorate(null);
  w.flush();

  // ------------------------------------------------------------ the objects to find (never on the floor)
  // Desks are the usual place; anywhere else only a couple of each type, so no surface is full of them.
  // About half of each type sits on desks; the rest are spread over other likely spots.
  const ODD = { '*': 3, desk: 15 };
  const hand = (t) => ({ name: 'hand_' + t, chance: 1 });
  w.placeTargets(TYPES, officeLevel.perType, {
    mug: {
      scale: [0.8, 1.3], slots: [hand('mug'), { name: 'hang_mug', chance: 0.4 }], caps: { ...ODD, counter: 5, table: 4, roundTable: 3, coffeeTable: 3 },
      kinds: { desk: 3, counter: 3, roundTable: 2, table: 2, coffeeTable: 2, sideTable: 1.5, sill: 1, sideboard: 1.5, reception: 1, filing: 0.6, pantry: 0.6, bookshelf: 0.5, shelf: 0.4, printerStand: 0.5, copier: 0.4, boxStack: 0.4, displayShelf: 0.4, lockers: 0.3 },
    },
    stapler: {
      scale: [0.85, 1.4], slots: [hand('stapler')], caps: { ...ODD, copier: 3, supplyShelf: 3, filing: 3 },
      kinds: { stationery: 2, desk: 3, reception: 2, copier: 2, printerStand: 1.5, filing: 2, supplyShelf: 2, shelf: 1, bookshelf: 0.8, table: 1, sideboard: 0.8, pigeonholes: 0.6, sill: 0.4, boxStack: 0.4 },
    },
    keyboard: { slots: [hand('keyboard'), { name: 'kb', chance: 0.8 }], kinds: { desk: 2, supplyShelf: 2, shelf: 1.5, boxStack: 0.5, table: 0.3, bookshelf: 0.4 }, caps: { ...ODD, supplyShelf: 3, desk: 20 } },
    scissors: {
      scale: [0.8, 1.4], slots: [{ name: 'hang_scissors', chance: 0.5 }], caps: { ...ODD, supplyShelf: 3 },
      kinds: { stationery: 1.5, desk: 2.5, counter: 1, reception: 1.5, copier: 1.5, printerStand: 1, supplyShelf: 1.5, filing: 1, table: 1, shelf: 0.8, bookshelf: 0.6, sill: 0.4, sideboard: 0.6, pigeonholes: 0.5, boxStack: 0.4 },
    },
    rubiksCube: { scale: [0.7, 1.5], slots: [hand('rubiksCube'), { name: 'tuck_rubiksCube', chance: 0.25 }], caps: { ...ODD }, kinds: { stationery: 1, desk: 3, coffeeTable: 1.5, sideTable: 1, table: 1, shelf: 1, bookshelf: 0.8, displayShelf: 1, sill: 1, reception: 1, sofa: 0.4, filing: 0.6 } },
    rubberDuck: { scale: [0.6, 2.6], big: { at: 1.9, kinds: { officeFloor: 1, sofa: 1 } }, slots: [hand('rubberDuck'), { name: 'tuck_rubberDuck', chance: 0.4 }], caps: { ...ODD }, kinds: { desk: 3, sill: 1.5, counter: 1, shelf: 1, bookshelf: 0.8, displayShelf: 1, coffeeTable: 1, reception: 0.8, filing: 0.6, sideboard: 0.6 } },
    lavaLamp: { scale: [0.8, 1.6], caps: { ...ODD }, kinds: { desk: 3, sideTable: 1.5, sideboard: 1.2, filing: 1, sill: 1, shelf: 0.8, bookshelf: 0.8, reception: 0.8, coffeeTable: 0.6 } },
    pen: {
      slots: [hand('pen')], caps: { ...ODD, table: 4, reception: 3 },
      kinds: { stationery: 1.5, desk: 3, reception: 2, table: 2, roundTable: 0.6, coffeeTable: 0.6, filing: 1, supplyShelf: 1, sideboard: 0.6, boardLedge: 1.5, board: 1.5, sill: 0.6, bookshelf: 0.6, shelf: 0.5, counter: 0.4, pigeonholes: 0.6, copier: 0.6, printerStand: 0.6, sideTable: 0.4, displayShelf: 0.3 },
    },
  }, 0.5);

  // workers whose hands got no object to find hold something else (or just their paper)
  for (const [name, list] of Object.entries(w.slots)) {
    if (!name.startsWith('hand_')) continue;
    for (const sl of list) if (!sl.used && sl.fallback) w.drop(sl.fallback, [{}], { slot: sl });
  }

  // desks whose keyboard spot went unused get some papers there instead
  for (const sl of w.slots.kb || []) {
    if (sl.used) continue;
    if (sl.res) w.solids.remove(sl.res);
    w.drop(pick(lay, ['notepad', 'folder', 'paperStack', 'magazines', 'envelope']), [{}], { slot: sl });
  }
  // ------------------------------------------------------------ round two: fill the gaps around the hidden objects
  decorate(w.targets.map((t) => t.pbAbs));
  w.flush();

  return {
    world: w, pic: PIC,
    W: PIC.u1 - PIC.u0, H: PIC.v1 - PIC.v0,
    targets: w.targets,
  };
}
