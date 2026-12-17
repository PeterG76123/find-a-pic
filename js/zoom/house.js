// Zoom journey stage: House & yard. One family home with its roof off, like a doll's house:
// an L of rooms along the two back walls (lounge in the corner, kitchen, bathroom, laundry
// and garage along one wall; study, the parents' room and the kids' room along the other),
// and the garden in front: the patio, the back lawn with the picnic rug, the pool and the
// trampoline, the veggie garden with the shed, the driveway, and the front garden.
// One of the family is lying on the picnic rug in the sun: the next stage is them, up close.
import { World, pictureFor } from '../world.js';
import { C, MODELS, pick, rr, tint, mulberry32 } from '../kit.js';
import { projU, projV } from '../gl.js';
import '../kit-decor.js';
import '../kit-furn.js';
import '../kit-groups.js';
import '../kit-critters.js';
import '../kit-xmas.js';
import '../kit-school.js';
import '../kit-hospital.js';
import '../kit-shop.js';
import '../kit-home.js';
import { personPlan } from './kit-house.js';

const SETS = [['ho_gnome', 20], ['ho_snail', 20], ['ho_bone', 20], ['ho_boot', 20], ['ho_kite', 20], ['ho_sunhat', 15], ['ho_yoyo', 12], ['ho_torch', 10]];
const TYPES = SETS.map((s) => s[0]);

const L = 3000, WALL_H = 280;
const PIC = pictureFor(L, 300);
const P = Math.PI;
const D = 650, LX = 1970; // the wings' depth and length

// ---------------------------------------------------------------- what goes where
const KITCHEN = ['plateStack', 'dishRack', 'kettle', 'toaster', 'fruitBowl', 'breadLoaf', 'cerealBox', 'milkCarton', 'soapBottle', 'herbPots', 'teaBox', 'cookieJar', 'mixingBowl', 'cuttingBoard', 'blender', 'paperTowel', 'cakeStand'];
const TABLE = ['fruitBowl', 'vaseFlowers', 'plateCookies', 'candyBowl', 'book', 'magazines', 'breadLoaf', 'milkCarton', 'cupcake', 'sandwich', 'boardGame'];
const SIDE = ['book', 'magazines', 'tissueBox', 'photoFrame', 'vaseFlowers', 'candyBowl', 'smallPlant', 'tableLamp', 'boardGame', 'plateCookies'];
const BEDSIDE = ['tableLamp', 'book', 'photoFrame', 'waterJug', 'tissueBox', 'smallPlant'];
const KIDSTUFF = ['toyRobot', 'dinoToy', 'toyBlocks', 'toyTrain', 'toyBall', 'crayonBox', 'drawingPaper', 'book', 'piggyBank', 'boardGame', 'toyBrick'];
const DESK = ['monitor', 'book', 'pencilPot', 'notepad', 'deskLamp', 'photoFrame', 'stickies', 'globeStand', 'inTray'];
const DRESSER = ['photoFrame', 'vaseFlowers', 'tissueBox', 'smallPlant', 'book', 'candyBowl', 'luckyCat', 'snowGlobe'];
const GARAGE = ['toolbox', 'paintPot', 'cableCoil', 'screwJar', 'archiveBox', 'hammer', 'screwdriver'];
const LAUNDRY = ['soapBottle', 'paperTowel', 'tissueBox', 'smallPlant'];
const PATIO = ['plateStack', 'vaseFlowers', 'fruitBowl', 'candyBowl', 'milkCarton', 'cupcake', 'sandwich', 'magazines'];
const LITTER_IN = ['toyBrick', 'cushion', 'crumbs', 'droppedPaper', 'magazines', 'toyBall', 'book', 'paperPlane', 'crayon', 'boardGame'];
const LITTER_OUT = ['leafLitter', 'leafLitter', 'leafLitter', 'pineCones', 'toyBall', 'fallenFruit', 'paperPlane', 'crayon', 'petals'];

const CAPS = { plantBig: 8, beanBag: 4, armchair: 4, floorLamp: 4, critter: 10, kid: 6, kidWave: 4, critterWave: 3, sleepyCat: 3, schoolTree: 6, planterBox: 8, ho_flowerBed: 10, ho_hedge: 8, toyChest: 2, rockingHorseBig: 1, dollHouse: 1, trainSet: 1, bookshelf: 4, sideTable: 6 };

export const STAGE = {
  id: 'zoom-house', version: 2, bestFrom: 1, name: 'House & yard', short: 'House',
  blurb: 'A family home with the roof off: eight rooms, the back yard with a pool and a trampoline, the veggie garden, the driveway and the front garden.',
  targets: TYPES, perType: Object.fromEntries(SETS), active: 3, stars: [25 * 60, 45 * 60], sky: 0xc8e4fb,
  build, title: (seed) => `The ${personPlan(seed).name} family's house`,
};

function build(gl, seed) {
  const w = new World(gl, (seed ^ 0x40a5e) >>> 0, PIC);
  const lay = mulberry32((seed ^ 0x1a7e5) >>> 0);
  const plan = personPlan(seed);
  const iw = '#fbf5ea', ext = '#f1dcc0';

  // ------------------------------------------------------------ floors
  const room = (r, col, col2, tile, kind) => w.floor(r[0], r[1], r[2], r[3], col, { tile, col2, topW: 0.05, kind, lift: 1.5, under: 4, underCol: '#d9c7a6' });
  const R = {
    lounge: [0, 0, D, D], kitchen: [D, 0, 1200, D], bath: [1200, 0, 1550, 360], laundry: [1200, 360, 1550, D], garage: [1550, 0, LX, D],
    study: [0, D, D, 1100], master: [0, 1100, D, 1530], kids: [0, 1530, D, LX],
  };
  room(R.lounge, C.woodL, tint(C.woodL, -0.07), 50, 'loungeFloor');
  room(R.kitchen, C.white, '#e7c7a8', 50, 'kitchenFloor');
  room(R.bath, C.white, C.sky, 30, 'bathFloor');
  room(R.laundry, C.greyL, tint(C.greyL, -0.06), 40, 'laundryFloor');
  room(R.garage, '#c4c0b8', tint('#c4c0b8', -0.05), 120, 'garageFloor');
  room(R.study, C.lilac, tint(C.lilac, -0.05), 70, 'studyFloor');
  room(R.master, C.peach, tint(C.peach, -0.05), 70, 'bedFloor');
  room(R.kids, C.mint, C.butter, 60, 'kidsFloor');
  // the garden
  w.floor(D, D, 1200, 1000, '#d8cfc0', { tile: 50, col2: '#c9bfae', topW: 0.05, kind: 'patioFloor', lift: 0.8 });
  w.floor(1550, D, LX, L, '#b9b6af', { tile: 150, col2: '#b1aea6', topW: 0.04, kind: 'drive', lift: 0.6 });
  // lawns in mown stripes (each stripe is its own floor, so every one is a place to put things)
  const lawn = (x0, z0, x1, z1, c1, c2, kind, along = 'x') => {
    const n = Math.max(1, Math.round((along === 'x' ? x1 - x0 : z1 - z0) / 110));
    for (let i = 0; i < n; i++) {
      const a0 = (along === 'x' ? x0 : z0) + i * ((along === 'x' ? x1 - x0 : z1 - z0) / n), a1 = a0 + (along === 'x' ? x1 - x0 : z1 - z0) / n;
      if (along === 'x') w.floor(a0, z0, a1, z1, i % 2 ? c2 : c1, { topW: 0.05, kind, lift: 0.4 });
      else w.floor(x0, a0, x1, a1, i % 2 ? c2 : c1, { topW: 0.05, kind, lift: 0.4 });
    }
  };
  lawn(1200, D, 1550, 1000, '#6cc562', '#63bb59', 'lawn');
  lawn(D, 1000, 1550, L, '#6cc562', '#63bb59', 'lawn');
  w.floor(0, LX, D, L, '#a3cf72', { tile: 100, col2: '#98c667', topW: 0.05, kind: 'veggieGround', lift: 0.4 });
  lawn(LX, 0, L, L, '#7ccd6b', '#73c462', 'frontLawn', 'z');

  // ------------------------------------------------------------ walls
  const winRow = (from, to, xc) => { const r = []; for (let a = from; a < to - 150; a += 330) r.push([a - xc, a + 140 - xc, 0]); return r; };
  const xc = LX / 2;
  w.put('backWall', xc, 0, 0, 0, { w: LX, h: WALL_H, col: ext, force: true, kind: 'sill', storeyH: 300, windows: winRow(120, LX, xc) });
  w.put('backWall', 0, 0, xc, P / 2, { w: LX, h: WALL_H, col: tint(ext, -0.04), force: true, kind: 'sill', storeyH: 300, windows: winRow(120, LX, xc).map(([a, b, s]) => [-b, -a, s]) });
  // picket fences along the boundary past the house
  for (let x = LX; x < L; x += 200) w.put('fence', x + 100, 0, 8, 0, { w: 200, force: true });
  for (let z = LX; z < L; z += 200) w.put('fence', 8, 0, z + 100, P / 2, { w: 200, force: true });
  // cut-away walls between the rooms, and the house's front walls with doors to the garden
  const wo = { col: iw, h: 110 };
  w.wall('z', 0, D, D, { ...wo, doors: [[220, 600]] }); // lounge | kitchen (open plan)
  w.wall('z', 0, D, 1200, { ...wo, doors: [[470, 600]] });
  w.wall('x', 1200, 1550, 360, { ...wo, doors: [[1440, 1530]] });
  w.wall('z', 0, D, 1550, { ...wo, doors: [[480, 600]] });
  w.wall('z', 0, D, LX, { ...wo, col: ext });
  w.wall('x', 0, D, D, { ...wo, doors: [[420, 580]] });
  w.wall('x', 0, D, 1100, { ...wo, doors: [[470, 600]] });
  w.wall('x', 0, D, 1530, { ...wo, doors: [[470, 600]] });
  w.wall('x', 0, D, LX, { ...wo, col: ext });
  w.wall('x', D, LX, D, { ...wo, col: ext, doors: [[780, 1000], [1300, 1420], [1580, 1940]] });
  w.wall('z', D, LX, D, { ...wo, col: ext, doors: [[760, 900], [1250, 1360], [1660, 1780]] });

  // ------------------------------------------------------------ the rooms
  const [kx0, , kx1] = R.kitchen;
  w.put('counter', kx0 + 260, 0, 33, 0, { w: 400, sinkAt: -80, cab: pick(lay, [C.white, C.teal, C.sky, C.mint, C.yellow]), kind: 'counter' });
  w.put('fridge', kx1 - 50, 0, 36, 0, { kind: 'fridge' });
  w.put('ho_island', kx0 + 260, 0, 300, 0);
  w.put('ho_dining', kx0 + 270, 0, 520, 0);
  // the lounge: sofa round the TV, a fireplace and the piano
  w.put('homeLounge', 300, 0, 300, P);
  w.put('piano', 40, 0, 560, P / 2, { kind: 'piano' });
  w.put('bookshelf', 560, 0, 30, 0, { kind: 'bookshelf' });
  // bathroom and laundry
  w.put('bathtub', 1300, 0, 45, 0, { kind: 'bathEdge' });
  w.put('vanity', 1490, 0, 32, 0, { kind: 'vanity' });
  w.put('toilet', 1230, 0, 300, P / 2, { kind: 'cistern' });
  w.put('bathCabinet', 1525, 0, 220, -P / 2, { kind: 'bathShelf' });
  w.put('washer', 1240, 0, 400, P / 2, { kind: 'laundry' });
  w.put('washer', 1240, 0, 470, P / 2, { kind: 'laundry' });
  w.put('laundryBasket', 1350, 0, 610, 0);
  w.put('clothesRack', 1450, 0, 480, 0.3);
  // garage: the car, shelves, a workbench and the lawnmower
  w.put('car', 1745, 0, 300, 0, { col: pick(lay, [C.red, C.blue, C.teal, C.yellow, C.purple]) });
  w.put('ho_garageShelf', LX - 30, 0, 140, -P / 2);
  w.put('ho_garageShelf', LX - 30, 0, 330, -P / 2);
  w.put('workbench', 1640, 0, 40, 0, { w: 160, kind: 'workbench' });
  // study
  w.put('desk', 150, 0, D + 60, 0, { kind: 'desk' });
  w.put('officeChair', 150, 0, D + 130, P);
  w.put('bookshelf', 30, 0, 950, P / 2, { kind: 'bookshelf' });
  w.put('filing', 330, 0, D + 40, 0, { kind: 'filing' });
  // parents' room
  w.put('doubleBed', 115, 0, 1315, P / 2, { kind: 'bed', sleeper: false });
  w.put('nightstand', 30, 0, 1170, P / 2, { kind: 'bedside' });
  w.put('nightstand', 30, 0, 1460, P / 2, { kind: 'bedside' });
  w.put('ho_dresser', 560, 0, 1140, 0);
  w.put('wardrobe', 420, 0, 1135, 0);
  // kids' room: bunk beds, a play tent and toys
  w.put('ho_bunkBed', 60, 0, 1660, P / 2);
  w.put('ho_kidBed', 560, 0, 1750, -P / 2);
  w.put('ho_teepee', 300, 0, 1880, 0);
  w.put('desk', 300, 0, 1575, 0, { kind: 'desk', top: C.white, frame: C.pink });

  // ------------------------------------------------------------ the garden
  const picnicAt = [1060, 1270];
  const pic = w.put('ho_picnic', picnicAt[0], 0.6, picnicAt[1], 0.15, { plan });
  w.put('ho_patioSet', 900, 0.8, 830, 0);
  w.put('bbq', 1120, 0.8, 720, 0);
  w.put('ho_trampoline', 1350, 0.4, 1720, 0);
  w.put('pool', 1260, 0.4, 2230, P / 2, { w: 420, d: 260 });
  w.put('ho_clothesline', 1380, 0.4, 1200, 0.4);
  w.put('ho_kennel', 760, 0.4, 1620, P / 2);
  w.put('ho_shed', 160, 0.4, 2120, P / 2);
  w.put('ho_pottingBench', 420, 0.4, 2010, 0);
  w.put('ho_veggiePatch', 330, 0.4, 2380, 0, { w: 260 });
  w.put('ho_veggiePatch', 330, 0.4, 2600, 0, { w: 260 });
  w.put('ho_hoseReel', 560, 0.4, 2200, P);
  // driveway: a hoop, the bins, a bike, hopscotch
  w.put('ho_hoop', LX - 40, 0.6, D + 90, -P / 2);
  w.put('ho_wheelieBins', 1620, 0.6, 1900, P / 2);
  w.put('hopscotch', 1760, 0.6, 1400, 0);
  w.put('ho_kidBike', 1660, 0.6, 1050, 0.6);
  // front garden
  w.put('ho_letterbox', 2300, 0.4, 1550, -P / 4);
  w.put('ho_birdbath', 2350, 0.4, 900, 0);
  w.put('schoolTree', 2650, 0.4, 1150, 0);
  w.put('ho_stones', 2150, 0.4, 1150, P / 2, { n: 6 });
  w.put('ho_doormat', 1100, 0.8, D + 30, 0);
  w.put('ho_doormat', D + 30, 0.8, 830, P / 2);
  w.put('ho_doormat', 1350, 0.8, D + 30, 0);
  w.put('ho_cubby', 1000, 0.4, 2050, 0.2);
  w.put('ho_fruitTree', 760, 0.4, 2350, 0);
  w.put('ho_birdFeeder', 1480, 0.4, 1460, 0);
  w.put('ho_compost', 560, 0.4, 2800, 0);
  w.put('ho_sprinkler', 2450, 0.4, 1350, 0);
  w.put('car', 1760, 0.6, 1500, 0, { col: pick(lay, [C.white, C.green, C.orange, C.sky]) });
  w.put('ho_chalk', 1700, 0.6, 2350, 0);
  w.put('ho_chalk', 1820, 0.6, 1100, 0.7);
  // bath mat, pet bowls, an ironing board, a high chair, a kids' table
  w.put('ho_bathMat', 1300, 1.6, 110, 0);
  w.put('ho_petBowls', 1150, 1.6, 600, 0);
  w.put('ho_highChair', D + 90, 1.6, 600, 0.4);
  w.put('ho_ironing', 1430, 1.6, 600, 0);
  w.put('ho_kidsTable', 360, 1.6, 1760, 0);
  w.put('rug', 330, 1.6, 1330, P / 2, { w: 240, d: 160, noSolid: true });
  w.put('rug', 330, 1.6, 860, 0, { w: 200, d: 150, noSolid: true });
  // climbing plants on the fences and the house's garden walls, garden beds along them
  for (let x = LX + 20; x < L - 100; x += 210) { w.put('ho_vine', x + 100, 0.4, 22, 0, { w: 200, h: 105 }); }
  for (let z = LX + 20; z < L - 100; z += 210) { w.put('ho_vine', 22, 0.4, z + 100, P / 2, { w: 200, h: 105 }); }
  for (const [z0, z1] of [[1000, 1250], [1360, 1660], [1780, 1960]]) w.put('ho_vine', D + 14, 0.4, (z0 + z1) / 2, P / 2, { w: z1 - z0 - 10, h: 95 });
  for (const [x0, x1] of [[1000, 1300], [1420, 1550]]) w.put('ho_vine', (x0 + x1) / 2, 0.4, D + 14, 0, { w: x1 - x0 - 10, h: 95 });
  for (let x = LX + 60; x < L - 150; x += 230) w.put('ho_flowerBed', x + 100, 0.4, 70, 0, { w: 200, d: 60 });
  for (const [z0, z1] of [[1010, 1240], [1370, 1650]]) w.put('ho_flowerBed', D + 50, 0.4, (z0 + z1) / 2, P / 2, { w: z1 - z0 - 20, d: 56 });
  // stepping-stone paths: patio to the cubby, the gate to the front door path
  for (let k = 0; k < 4; k++) w.put('ho_stones', 950 + k * 18, 0.4, 1150 + k * 260, 0.1, { n: 5 });
  for (let k = 0; k < 3; k++) w.put('ho_stones', 2050 + k * 260, 0.4, 600 + k * 120, P / 2 - 0.4, { n: 5 });
  w.put('ho_coop', 2280, 0.4, 560, 0);
  w.put('ho_digDog', 1250, 0.4, 1520, 0.4);
  w.put('ho_firePit', 2650, 0.4, 850, 0);
  w.put('ho_miniGoal', 1400, 0.4, 2550, -P / 2);
  w.put('ho_hammock', 2350, 0.4, 1250, 0.3);

  // ------------------------------------------------------------ fill the rooms and the garden
  const fill = (r, items, o = {}) => w.fill([r[0] + 8, r[1] + 8, r[2] - 8, r[3] - 8], items, { walls: ['x0', 'z0'], tries: 160, caps: CAPS, ...o });
  fill(R.lounge, [['armchair', 1, { max: 1, kind: 'sofa', jitter: 0.4 }], ['floorLamp', 0.6, { max: 1 }], ['plantBig', 0.8, { max: 2 }], ['sideTable', 0.8, { max: 2, kind: 'sideTable' }], ['dogBed', 0.8, { max: 1, jitter: P }], ['sleepyCat', 0.5, { max: 1, jitter: P }], ['kid', 0.8, { max: 1, jitter: P }], ['beanBag', 0.6, { max: 1, jitter: P }], ['catTree', 0.4, { max: 1 }], ['toyChest', 0.4, { max: 1 }], ['ho_flowerPot', 0.6, { max: 2 }], ['magazineRack', 0.4, { max: 1 }], ['kidSit', 0.5, { max: 1 }], ['aquarium', 0.5, { max: 1, wall: 1 }], ['grandfatherClock', 0.4, { max: 1, wall: 1 }], ['guitarStand', 0.4, { max: 1, jitter: 0.5 }], ['recordPlayer', 0.4, { max: 1, wall: 1, kind: 'sideboard' }], ['plantPalm', 0.4, { max: 1 }], ['standingFan', 0.3, { max: 1 }]], { tries: 360 });
  w.put('rug', 330, 1.6, 330, P / 4, { w: 190, d: 150, round: true, noSolid: true });
  fill(R.kitchen, [['critter', 1, { max: 2, jitter: P }], ['kidWave', 0.6, { max: 1, jitter: P }], ['plantBig', 0.5, { max: 1 }], ['bin', 0.5, { max: 1 }], ['recycleBins', 0.4, { max: 1 }], ['sleepyCat', 0.3, { max: 1, jitter: P }], ['ho_flowerPot', 0.4, { max: 1 }]], { tries: 220 });
  fill(R.bath, [['towelRail', 0.6, { max: 1, wall: 1 }], ['plantSnake', 0.5, { max: 1 }], ['bin', 0.4, { max: 1 }], ['laundryBasket', 0.4, { max: 1, jitter: P }]]);
  fill(R.laundry, [['laundryBasket', 1, { max: 1, jitter: P }], ['critterCarry', 0.6, { max: 1, jitter: P }], ['metalShelf', 1, { max: 1, wall: 1, kind: 'laundryShelf', o: { w: 90 } }], ['mopBucket', 0.6, { max: 1, jitter: P }]]);
  fill(R.garage, [['bicycle', 1, { max: 2, jitter: 0.3 }], ['boxStack', 1.2, { max: 4 }], ['stepLadder', 0.5, { max: 1 }], ['ho_lawnmower', 1, { max: 1, jitter: 0.5 }], ['chestFreezer', 0.6, { max: 1, kind: 'freezer', o: { w: 110, d: 60 } }], ['toolbox', 0.8, { max: 2 }], ['critter', 0.4, { max: 1, jitter: P }], ['ho_scooter', 0.6, { max: 1, jitter: P }], ['ho_skateboard', 0.5, { max: 1, jitter: P }], ['golfBag', 0.4, { max: 1 }], ['suitcase', 0.4, { max: 1 }]], { walls: ['z0', 'x1'], tries: 260 });
  fill(R.study, [['readingNook', 0.6, { max: 1, wall: 1 }], ['plantMonstera', 0.6, { max: 1 }], ['critterSit', 0.4, { max: 1 }], ['globeStand', 0.5, { max: 1 }], ['floorLamp', 0.4, { max: 1 }], ['boxStack', 0.4, { max: 1 }], ['printerStand', 0.6, { max: 1, wall: 1 }], ['sleepyCat', 0.4, { max: 1, jitter: P }], ['ho_flowerPot', 0.4, { max: 1 }], ['bookshelf', 0.6, { max: 1, wall: 1, kind: 'bookshelf' }], ['cactusBig', 0.4, { max: 1 }], ['beanBag', 0.3, { max: 1, jitter: P }], ['bin', 0.3, { max: 1 }]], { tries: 320 });
  fill(R.master, [['armchair', 0.6, { max: 1, kind: 'sofa', jitter: 0.4 }], ['plantBig', 0.5, { max: 1 }], ['laundryBasket', 0.6, { max: 1, jitter: P }], ['sleepyCat', 0.4, { max: 1, jitter: P }], ['clothesRack', 0.3, { max: 1 }], ['floorLamp', 0.4, { max: 1 }], ['suitcase', 0.4, { max: 1 }], ['critterSit', 0.4, { max: 1 }], ['exerciseBike', 0.4, { max: 1, jitter: 0.4 }], ['plantSnake', 0.4, { max: 1 }], ['dogBed', 0.4, { max: 1, jitter: P }], ['sideTable', 0.4, { max: 1, kind: 'sideTable' }]], { tries: 320 });
  fill(R.kids, [['toyChest', 1, { max: 1 }], ['rockingHorseBig', 0.8, { max: 1, jitter: P }], ['dollHouse', 0.8, { max: 1, jitter: 0.5 }], ['trainSet', 0.6, { max: 1 }], ['beanBag', 0.8, { max: 1, jitter: P }], ['kid', 1, { max: 2, jitter: P }], ['kidUse_teddy', 0.6, { max: 1, face: 0.6 }], ['easelArt', 0.5, { max: 1, jitter: 0.5 }], ['kidSit', 0.5, { max: 1 }], ['xylophone', 0.4, { max: 1, jitter: P }], ['toyShelf', 0.5, { max: 1, wall: 1 }], ['ho_flowerPot', 0.3, { max: 1 }]], { tries: 320 });
  // the garden
  fill([D, D, 1200, 1000], [['planterBox', 1, { max: 3, o: { w: 100 } }], ['sunLounger', 0.8, { max: 1, kind: 'lounger' }], ['critterWave', 0.6, { max: 1, jitter: P }], ['plantBig', 0.6, { max: 2 }], ['ho_flowerPot', 1.5, { max: 6 }], ['ho_deckChair', 0.6, { max: 1, jitter: 0.5 }]], { tries: 220 });
  const yard = [['schoolTree', 0.6, { max: 2 }], ['kid', 1, { max: 4, jitter: P }], ['kidUse_soccerBall', 0.5, { max: 1, face: 0.6 }], ['ho_paddlingPool', 0.6, { max: 1 }], ['sandpit', 0.5, { max: 1 }], ['ho_flowerBed', 0.8, { max: 3, o: { w: 180 } }], ['sunLounger', 0.6, { max: 2, kind: 'lounger', jitter: 0.4 }], ['critter', 0.6, { max: 3, jitter: P }], ['wheelbarrow', 0.4, { max: 1, jitter: P }], ['parkBench', 0.4, { max: 1, kind: 'parkBench' }],
    ['ho_bush', 1.4, { max: 8 }], ['ho_flowerPot', 1, { max: 6 }], ['ho_bucketSpade', 0.8, { max: 4, jitter: P }], ['ho_toyTruck', 0.6, { max: 2, jitter: P }], ['ho_deckChair', 0.6, { max: 2, jitter: 0.6 }], ['ho_scooter', 0.4, { max: 1, jitter: P }], ['pupper', 0.5, { max: 1, jitter: P }], ['sleepyCat', 0.4, { max: 1, jitter: P }], ['laundryBasket', 0.4, { max: 1, jitter: P }], ['swings', 0.5, { max: 1 }],
    ['ho_cricket', 0.5, { max: 1, jitter: P }], ['ho_rake', 0.6, { max: 2 }], ['ho_spade', 0.6, { max: 2 }], ['ho_hoseReel', 0.4, { max: 1, jitter: P }], ['ho_birdFeeder', 0.4, { max: 1 }], ['ho_sprinkler', 0.4, { max: 1 }], ['kidWave', 0.6, { max: 2, jitter: P }], ['critterCarry', 0.4, { max: 1, jitter: P }], ['critterSit', 0.4, { max: 1 }], ['ho_bucketSpade', 0.6, { max: 3, jitter: P }]];
  fill([D, 1000, 1550, 3000], yard, { walls: [], tries: 700, maxFails: 120 });
  fill([1200, D, 1550, 1000], yard, { walls: [], tries: 120 });
  fill([0, LX, D, L], [['ho_veggiePatch', 1, { max: 1, o: { w: 200, d: 90 } }], ['compostBags', 0.6, { max: 1 }], ['wateringCans', 0.6, { max: 1 }], ['wheelbarrow', 0.6, { max: 1, jitter: P }], ['critter', 0.6, { max: 1, jitter: P }], ['planterBox', 0.6, { max: 2, o: { w: 100 } }], ['ho_bush', 1, { max: 4 }], ['ho_flowerPot', 1, { max: 5 }], ['ho_bucketSpade', 0.4, { max: 1, jitter: P }], ['ho_hutch', 3, { max: 1 }], ['ho_rake', 0.5, { max: 1 }], ['ho_spade', 0.5, { max: 1 }]], { walls: [], tries: 400 });
  fill([LX, 0, L, L], [['ho_flowerBed', 1.5, { max: 6, o: { w: 200 } }], ['ho_hedge', 1, { max: 6, o: { w: 180 } }], ['schoolTree', 0.6, { max: 2 }], ['planterBox', 0.5, { max: 2, o: { w: 100 } }], ['parkBench', 0.4, { max: 1, kind: 'parkBench' }], ['kidWave', 0.6, { max: 2, jitter: P }], ['critter', 0.5, { max: 2, jitter: P }], ['pupper', 0.6, { max: 1, jitter: P }], ['ho_bush', 1.4, { max: 8 }], ['ho_flowerPot', 1, { max: 6 }], ['ho_fruitTree', 0.4, { max: 1 }], ['ho_deckChair', 0.4, { max: 1, jitter: 0.5 }], ['ho_birdbath', 0.3, { max: 1 }],
    ['ho_rake', 0.4, { max: 1 }], ['ho_spade', 0.4, { max: 1 }], ['wheelbarrow', 0.5, { max: 1, jitter: P }], ['ho_lawnmower', 0.5, { max: 1, jitter: P }], ['ho_birdFeeder', 0.5, { max: 1 }], ['critterWave', 0.5, { max: 2, jitter: P }], ['kid', 0.6, { max: 2, jitter: P }], ['ho_kidBike', 0.4, { max: 1, jitter: P }], ['ho_compost', 0.3, { max: 1 }], ['ho_hoseReel', 0.4, { max: 1, jitter: P }], ['wateringCans', 0.4, { max: 1 }]], { walls: [], tries: 900, maxFails: 160 });
  fill([1550, D + 120, LX, L], [['bicycle', 0.6, { max: 1, jitter: 0.4 }], ['kid', 0.6, { max: 2, jitter: P }], ['trafficCone', 0.4, { max: 2 }], ['ho_skateboard', 0.6, { max: 1, jitter: P }], ['ho_scooter', 0.6, { max: 1, jitter: P }], ['critterCarry', 0.5, { max: 1, jitter: P }], ['ho_flowerPot', 0.6, { max: 3 }], ['ho_bucketSpade', 0.3, { max: 1, jitter: P }], ['ho_chalk', 1, { max: 3 }], ['hopscotch', 0.3, { max: 1 }], ['kidWave', 0.5, { max: 1, jitter: P }], ['ho_toyTruck', 0.5, { max: 1, jitter: P }], ['ho_kidBike', 0.4, { max: 1, jitter: P }]], { walls: [], tries: 420 });

  // ------------------------------------------------------------ clutter on the surfaces
  const decorate = (avoid) => {
    const o = (per, min, max) => ({ per, min, max, avoid });
    const r1 = !avoid;
    w.decorate(['counter'], KITCHEN, o(r1 ? 2500 : 1000, 1, r1 ? 3 : 7));
    w.decorate(['dining', 'patioTable'], TABLE, o(r1 ? 2500 : 1500, 1, r1 ? 3 : 5));
    w.decorate(['bedside'], BEDSIDE, o(r1 ? 3000 : 1500, 1, 2));
    w.decorate(['coffeeTable', 'sideTable', 'tvStand', 'piano', 'mantel'], SIDE, o(r1 ? 3000 : 1500, 0, r1 ? 2 : 3));
    w.decorate(['desk'], DESK, o(1800, 1, 3));
    w.decorate(['dresser', 'filing'], DRESSER, o(1800, 1, 3));
    w.decorate(['bed'], ['cushion', 'book', 'toyBall', 'boardGame'], o(6000, 0, 1));
    w.decorate(['workbench', 'garageShelf'], GARAGE, o(r1 ? 2500 : 1500, 0, 2));
    w.decorate(['laundry', 'laundryShelf'], LAUNDRY, o(3000, 0, 1));
    w.decorate(['vanity', 'bathShelf'], ['soapBottle', 'handGel', 'tissueBox', 'smallPlant'], o(3000, 0, 1));
    w.decorate(['bookshelf'], ['book', 'photoFrame', 'smallPlant', 'trophyStar', 'snowGlobe', 'globeDesk', 'bookEnds', 'luckyCat'], o(1000, 1, 3));
    w.decorate(['wallTop', 'fence', 'hedgeTop'], ['smallPlant', 'cactus', 'succulent', 'leafLitter', 'sleepyCat'], o(r1 ? 9000 : 6000, 0, 1));
    w.decorate(['kidsFloor'], KIDSTUFF, o(r1 ? 9000 : 6000, 1, r1 ? 5 : 7));
    w.decorate(['kidsTable', 'cubbyFloor'], ['crayonBox', 'drawingPaper', 'toyBlocks', 'book', 'toyRobot', 'cupcake'], o(1500, 1, 3));
    w.decorate(['lawn', 'frontLawn'], ['ho_bucketSpade', 'toyBall', 'ho_toyTruck', 'paperPlane', 'ho_flowerPot'], o(r1 ? 40000 : 30000, 0, 1));
    w.decorate(['sill'], ['smallPlant', 'cactus', 'succulent', 'photoFrame', 'vaseFlowers'], o(700, 0, 2));
    if (!r1) {
      w.decorate(['loungeFloor', 'studyFloor', 'bedFloor', 'kitchenFloor', 'garageFloor', 'laundryFloor', 'bathFloor'], LITTER_IN, o(12000, 2, 5));
      w.decorate(['drive', 'patioFloor'], ['leafLitter', 'toyBall', 'crayon', 'ho_bucketSpade', 'petals', 'chipPacket'], o(20000, 1, 3));
      w.decorate(['lawn', 'frontLawn', 'veggieGround'], ['ho_tuft', 'ho_flowerClump', 'ho_tuft', 'ho_flowerClump', 'leafLitter'], o(1600, 6, 26));
      w.decorate(['drive'], ['ho_weeds', 'ho_stain', 'ho_crack', 'leafLitter', 'ho_weeds'], o(5000, 2, 10));
      w.decorate(['patioFloor'], ['ho_weeds', 'leafLitter', 'petals', 'ho_flowerPot'], o(6000, 2, 8));
      w.decorate(['coopRun', 'hutchTop', 'hammock'], ['leafLitter', 'magazines', 'book'], o(4000, 0, 2));
      w.decorate(['lawn', 'frontLawn', 'veggieGround'], LITTER_OUT, o(14000, 1, 4));
      w.decorate(['patioTable', 'picnicRug'], PATIO, o(4000, 0, 2));
      w.decorate(['garageFloor', 'drive'], ['leafLitter', 'chipPacket', 'toyBall', 'crayon'], o(60000, 0, 2));
    }
  };
  decorate(null);
  w.flush();

  // ------------------------------------------------------------ the things to find
  const ODD = { '*': 10 };
  w.placeTargets(TYPES, STAGE.perType, {
    ho_gnome: { scale: [0.8, 1.6], caps: { ...ODD, lawn: 6, frontLawn: 7, veggieGround: 5 }, kinds: { frontLawn: 3, lawn: 1, veggieGround: 2.5, veggieEdge: 2, bedEdge: 2.5, pottingBench: 1.5, patioFloor: 0.8, hedgeTop: 1, sill: 0.4, shedFloor: 0.6 } },
    ho_snail: { scale: [0.8, 1.6], caps: ODD, kinds: { veggieEdge: 3, bedEdge: 3, veggieGround: 1.5, lawn: 0.6, frontLawn: 0.6, pottingBench: 2, birdbath: 1.5, hedgeTop: 1.5, patioFloor: 0.6, sill: 0.8, shedFloor: 0.6, fence: 1 } },
    ho_bone: { scale: [0.8, 1.5], caps: ODD, kinds: { kennelYard: 3, lawn: 1.2, loungeFloor: 1.5, kitchenFloor: 0.8, sofa: 1.5, picnicRug: 0.6, patioFloor: 1, frontLawn: 0.5, bed: 0.4, studyFloor: 0.5 } },
    ho_boot: { scale: [0.85, 1.25], caps: ODD, kinds: { laundryFloor: 3, doormat: 3, garageFloor: 2, shedFloor: 2, patioFloor: 1, drive: 0.6, kidsFloor: 0.6, bedFloor: 0.5, veggieGround: 0.8 } },
    ho_kite: { scale: [0.8, 1.2], caps: ODD, kinds: { kidsFloor: 2, bed: 2, lawn: 1.2, garageFloor: 1.5, shedFloor: 1, tramp: 2, frontLawn: 0.8, loungeFloor: 0.4 } },
    ho_sunhat: { scale: [0.8, 1.2], caps: { ...ODD, lawn: 4, frontLawn: 3 }, kinds: { bed: 2, sofa: 1.5, dresser: 2, patioTable: 2, chair: 1.5, picnicRug: 2, counter: 0.6, dining: 1, lounger: 2.5, parkBench: 1.5, lawn: 0.25, frontLawn: 0.2, patioFloor: 0.5, bedFloor: 0.4, kidsFloor: 0.3, cubbyFloor: 1, tramp: 0.6, loungeFloor: 0.2 } },
    ho_yoyo: { scale: [0.9, 1.4], caps: ODD, kinds: { bed: 2, desk: 2, kidsFloor: 1.5, bookshelf: 1, bedside: 1, coffeeTable: 1.5, dresser: 1, dining: 0.5, patioTable: 0.5, sideTable: 1, piano: 1 } },
    ho_torch: { scale: [0.9, 1.3], caps: ODD, kinds: { garageShelf: 3, workbench: 2, shedShelf: 2.5, bedside: 1.5, counter: 1, desk: 1, laundry: 1, laundryShelf: 1.5, dresser: 0.5, freezer: 0.6, garageFloor: 0.3, shedFloor: 0.6, cubbyFloor: 0.6, kidsTable: 0.5, binLid: 0.5 } },
  }, 0.5);
  // hands that are holding nothing to find hold their own thing (a remote, a ball)
  for (const [k, list] of Object.entries(w.slots)) if (k.startsWith('hand_')) for (const sl of list) {
    if (sl.used) continue;
    const own = k.slice(5);
    const name = MODELS[own] && !TYPES.includes(own) ? own : sl.fallback;
    if (name) w.drop(name, [{}], { slot: sl });
  }
  decorate(w.targets.map((t) => t.pbAbs));
  w.flush();

  // the family member on the picnic rug, for the dive into the next stage
  const cx = picnicAt[0], cz = picnicAt[1] - 10;
  const hu = projU(cx, 25, cz) - PIC.u0, hv = projV(cx, 25, cz) - PIC.v0;
  void pic; void rr;
  const W = PIC.u1 - PIC.u0, H = PIC.v1 - PIC.v0;
  return { world: w, pic: PIC, W, H, targets: w.targets, sky: STAGE.sky, globeR: H * 0.45, home: { u: hu, v: hv, r: 70 } };
}
