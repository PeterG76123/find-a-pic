// Level 5: Hospital.
// A square building (22 m) with outside space along its two front sides. Inside, a big
// atrium with a round reception desk in the middle and waiting areas around it; along the
// back walls the pharmacy, X-ray and the operating theatre (glass walls), a ward, the
// baby nursery and the staff room; a second ward opens off the atrium. Outside: the
// ambulance bay on one side, the helipad with a rescue helicopter on the other.
import { World, pictureFor } from '../world.js';
import { C, TARGET_INFO, pick, rr, tint, mulberry32 } from '../kit.js';
import '../kit-decor.js';
import '../kit-furn.js';
import '../kit-groups.js';
import '../kit-critters.js';
import '../kit-xmas.js';
import '../kit-school.js';
import '../kit-shop.js';
import { H } from '../kit-hospital.js';

const SETS = [['stethoscope', 20], ['clipboard', 20], ['vaseFlowers', 20], ['teddy', 20], ['pillBottle', 20], ['balloon', 15], ['grapes', 12], ['getWellCard', 10]];
const TYPES = SETS.map((s) => s[0]);
const notTarget = (list) => list.filter((n) => !TYPES.includes(n));
TARGET_INFO.vaseFlowers = { label: 'Flower vases', icon: { rot: 0.785 } };
TARGET_INFO.teddy = { label: 'Teddy bears', icon: { rot: 0.785 } };

const L = 3000, WALL_H = 290;
const PIC = pictureFor(L, WALL_H);
const P = Math.PI;
const B = 2200; // the building is 0..B on both axes; outside beyond

// ---------------------------------------------------------------- what goes where
const BEDSIDE = notTarget(['waterJug', 'waterJug', 'magazineH', 'tissueBox', 'book', 'photoFrame', 'milkGlass']);
const NURSE = notTarget(['pillTray', 'gloveBox', 'handGel', 'notepad', 'deskPhone', 'stickies', 'mug', 'kidneyDish']);
const CART = notTarget(['pillTray', 'gloveBox', 'kidneyDish', 'handGel']);
const RECEPTION = notTarget(['deskPhone', 'notepad', 'inTray', 'handGel', 'stickies', 'mug']);
const LOWTABLE = notTarget(['magazineH', 'magazineH', 'magazines', 'tissueBox', 'toyBlocks', 'book']);
const KIOSK = notTarget(['mug', 'mug', 'cupcake', 'donut', 'sandwich', 'plateCookies']);
const STAFF = notTarget(['mug', 'sandwich', 'magazines', 'donutBox', 'cupcake']);

const LITTER = notTarget(['tissue', 'tissue', 'glove', 'petals', 'cottonBalls', 'wrapper', 'receipt', 'flyer']);
const people = (n) => [['critterUse_clipboard', 0.6, { face: 0.75, max: 1 }], ['critterUse_stethoscope', 0.5, { face: 0.75, max: 1 }], ['kidUse_teddy', 0.4, { face: 0.75, max: 1 }],
  ['coatStand', 0.4, { max: 1 }], ['oxygenTank', 0.4, { max: 1, jitter: 0.6 }], ['mealTrolley', 0.4, { max: 1, kind: 'cart' }], ['linenCart', 0.3, { max: 1 }], ['cleaner', 0.15, { max: 1 }],['critter', 1.5, { jitter: P, max: n }], ['critterNurse', 1, { jitter: P, max: 2 }], ['critterDoctor', 0.8, { jitter: P, max: 2 }],
  ['critterNurseCarry', 0.4, { jitter: P, max: 1 }], ['critterUse_balloon', 0.5, { face: 0.75, max: 1 }], ['critterUse_vaseFlowers', 0.4, { face: 0.75, max: 1 }]];
const ZONE_FILL = {
  atrium: [...people(6), ['waitingSeats', 1.2, { max: 3, o: { n: 3 } }], ['magazineTable', 0.8, { max: 2, kind: 'lowTable' }], ['wheelchairPatient', 0.8, { jitter: P, max: 2 }],
    ['gurney', 0.5, { jitter: 0.3, max: 1, kind: 'gurney' }], ['plantBig', 0.8, { max: 3 }], ['handGelStand', 0.5, { max: 2 }], ['bin', 0.4, { max: 2 }], ['crutches', 0.3, { max: 1, jitter: P }]],
  ward: [['privacyScreen', 0.6, { max: 1, jitter: 0.3 }], ['oxygenTank', 0.6, { max: 1, jitter: 0.6 }], ['critterUse_clipboard', 0.5, { face: 0.75, max: 1 }], ['critterNurse', 1, { jitter: P, max: 1 }], ['critter', 1, { jitter: P, max: 1 }], ['dripStand', 0.8, { max: 1 }], ['wheelchair', 0.6, { max: 1, jitter: P, kind: 'wheelchair' }],
    ['handGelStand', 0.4, { max: 1 }], ['medCart', 0.6, { max: 1, kind: 'cart' }]],
  room: [['critterNurse', 1, { jitter: P, max: 1 }], ['critterDoctor', 0.8, { jitter: P, max: 1 }], ['medCart', 0.8, { max: 1, kind: 'cart' }], ['plantBig', 0.4, { max: 1 }],
    ['handGelStand', 0.4, { max: 1 }], ['bin', 0.3, { max: 1 }]],
  outside: [['critter', 1.2, { jitter: P, max: 2 }], ['critterNurse', 0.5, { jitter: P, max: 1 }], ['schoolTree', 1, { max: 1 }], ['bench', 0.6, { max: 1, kind: 'bench', jitter: 0.3 }],
    ['trafficCone', 0.8, { max: 2, jitter: P }], ['bin', 0.4, { max: 1 }], ['wheelchairPatient', 0.4, { max: 1, jitter: P }]],
};
const CAPS = { critterUse_clipboard: 4, critterUse_stethoscope: 3, kidUse_teddy: 3, coatStand: 3, oxygenTank: 4, mealTrolley: 2, linenCart: 2, cleaner: 1, privacyScreen: 3, waitingSeats: 6, magazineTable: 5, wheelchairPatient: 4, gurney: 3, plantBig: 6, handGelStand: 5, bin: 5, crutches: 2, dripStand: 4, wheelchair: 3, medCart: 5,
  schoolTree: 5, bench: 4, trafficCone: 6, critterUse_balloon: 3, critterUse_vaseFlowers: 3, critterDoctor: 8 };

export const hospitalLevel = {
  id: 'hospital',
  version: 7,
  name: 'Hospital',
  blurb: 'A round reception, wards, the nursery, X-ray, an operating theatre, and a helicopter outside.',
  targets: TYPES,
  perType: Object.fromEntries(SETS),
  active: 3,
  stars: [25 * 60, 45 * 60],
  sky: 0xcfe7f6,
  build,
};

function build(gl, seed) {
  const w = new World(gl, seed, PIC);
  const lay = mulberry32(seed ^ 0x40591a1);

  // ------------------------------------------------------------ floors
  const fl = (x0, z0, x1, z1, c, c2, tile = 60, o = {}) => w.floor(x0, z0, x1, z1, c, { tile, col2: c2, topW: 0.03, kind: 'hospFloor', ...o });
  fl(650, 650, B, B, C.white, '#e9eef2'); // atrium
  fl(0, 0, 650, 650, C.peach, tint(C.peach, -0.06), 100); // staff room
  fl(650, 0, 1200, 650, H.mint, tint(H.mint, -0.05)); // pharmacy
  fl(1200, 0, 1750, 650, C.lilac, tint(C.lilac, -0.06)); // x-ray
  fl(1750, 0, B, 650, H.theatre, tint(H.theatre, -0.06)); // theatre
  fl(0, 650, 650, 1450, C.sky, tint(C.sky, -0.06), 100); // ward A
  fl(0, 1450, 650, B, C.rose, tint(C.rose, -0.05), 100); // nursery
  fl(0, B, L, L, '#9aa0a8', null, 0); // outside: tarmac
  fl(B, 0, L, B, '#9aa0a8', null, 0);
  w.put('rug', 1350, 0, 1300, 0, { w: 980, d: 980, col: H.mintD, round: true, noSolid: true });
  w.put('rug', 900, 0, 1950, 0, { w: 260, d: 220, col: C.butter, noSolid: true }); // children's corner

  // ------------------------------------------------------------ outside walls
  const BW = L + 16, xc = BW / 2 - 16, wallCol = '#eef3f5';
  w.put('backWall', xc, 0, 0, 0, { w: BW, h: WALL_H, col: wallCol, force: true, kind: 'sill', windows: [[150, 450], [800, 1050], [1300, 1500], [2350, 2600], [2700, 2900]].map(([a, b]) => [a - xc, b - xc]) });
  w.put('backWall', 0, 0, xc, P / 2, { w: BW, h: WALL_H, col: tint(wallCol, -0.04), force: true, kind: 'sill', windows: [[150, 450], [800, 1000], [1150, 1350], [1600, 1800], [2350, 2600]].map(([a, b]) => [xc - b, xc - a]) });
  const onWallZ = (name, x, y, o = {}) => w.put(name, x, y, 0, 0, { force: true, ...o });
  const onWallX = (name, z, y, o = {}) => w.put(name, 0, y, z, P / 2, { force: true, ...o });
  // glass front walls with entrance doors
  w.wall('x', 0, B, B, { glass: true, doors: [[880, 1120]] });
  w.wall('z', 0, B, B, { glass: true, doors: [[880, 1080]] });
  w.keepClear(880, B - 140, 1120, B + 200); w.keepClear(B - 140, 880, B + 200, 1080);

  // ------------------------------------------------------------ inside walls (cut away)
  const iw = '#f8fbfc';
  const door = (ax, at, a0, a1) => (ax === 'x' ? w.keepClear(a0, at - 70, a1, at + 70) : w.keepClear(at - 70, a0, at + 70, a1));
  w.wall('x', 650, 1200, 650, { doors: [[860, 980]], col: iw }); door('x', 650, 860, 980);
  w.wall('x', 1200, 1750, 650, { doors: [[1420, 1540]], col: iw }); door('x', 650, 1420, 1540);
  w.wall('x', 1750, B, 650, { doors: [[1920, 2040]], glass: true }); door('x', 650, 1920, 2040);
  w.wall('z', 0, 650, 1200, { col: iw }); w.wall('z', 0, 650, 1750, { glass: true });
  w.wall('z', 650, 1450, 650, { doors: [[980, 1100]], col: iw }); door('z', 650, 980, 1100);
  w.wall('z', 1450, B, 650, { doors: [[1700, 1820]], glass: true }); door('z', 650, 1700, 1820);
  w.wall('x', 0, 650, 1450, { col: iw });
  w.wall('x', 0, 650, 650, { doors: [[420, 540]], col: iw }); door('x', 650, 420, 540);
  w.wall('z', 0, 650, 650, { col: iw });
  // ward B off the atrium
  w.wall('x', 650, 1250, 1700, { doors: [[1100, 1220]], col: iw }); door('x', 1700, 1100, 1220);

  // ------------------------------------------------------------ staff room (back corner)
  w.put('counter', 300, 0, 33, 0, { w: 260, sinkAt: 70, cab: C.white, kind: 'counter' });
  w.put('coffeeMachine', 380, 92, 26, 0);
  w.put('sofa', 33 + 45, 0, 330, P / 2, { w: 180, col: C.teal, kind: 'sofa' });
  w.put('cafeSet', 380, 0, 400, 0);
  w.put('lockers', 600, 0, 30, 0, { n: 3, kind: 'lockers' });
  onWallZ('noticeBoardFull', 160, 120, { w: 140, h: 90 });
  w.put('critterDoctorSit', 78, 0, 300, P / 2);

  // ------------------------------------------------------------ pharmacy
  for (const x of [770, 990]) w.put('pharmacyShelf', x, 0, 20, 0, { w: 210, kind: 'shelf' });
  w.put('pharmacyCounter', 925, 0, 430, 0, { kind: 'pharmacy' });
  w.put('critterDoctor', 860, 0, 330, 0); w.put('critterNurse', 1020, 0, 330, 0);
  w.put('critter', 900, 0, 540, P);

  // ------------------------------------------------------------ X-ray
  w.put('xrayMachine', 1430, 0, 330, P / 2);
  onWallZ('lightbox', 1330, 120); onWallZ('lightbox', 1600, 120);
  w.put('critterDoctor', 1640, 0, 360, -P / 2);
  w.put('wheelchair', 1300, 0, 560, 0.4, { kind: 'wheelchair' });

  // ------------------------------------------------------------ operating theatre (glass walls)
  w.put('opTable', 1975, 0, 330, P / 2);
  w.put('opLamp', 1830, 0, 130, 0);
  w.put('instrumentTray', 2110, 0, 200, 0);
  w.put('heartMonitor', 2130, 0, 470, -P / 2);
  for (const [x, z, r] of [[1900, 450, P], [2050, 450, P], [1975, 200, 0]]) w.put('critterSurgeon', x, 0, z, r);

  // ------------------------------------------------------------ ward A (beds along the side wall)
  for (const z of [770, 1010, 1250]) {
    w.put('hospitalBed', 115, 0, z, P / 2, { empty: lay() < 0.2 });
    w.put('bedside', 40, 0, z + 85, 0, { kind: 'bedside' });
    w.put(lay() < 0.5 ? 'dripStand' : 'heartMonitor', 40, 0, z - 80, 0);
    w.put('chair', 280, 0, z + 40, -P / 2, { col: C.blue });
    if (lay() < 0.6) w.put(lay() < 0.4 ? 'critterSitUse_' + pick(lay, ['vaseFlowers', 'grapes', 'balloon']) : 'critterSit', 280, 0, z + 40, -P / 2);
    w.put('wardCurtain', 120, 0, z + 120, 0, { w: 220 });
    w.put('overbedTable', 150, 0, z - 10, P / 2, { kind: 'overbed' });
  }
  onWallX('wallCalendar', 900, 170);

  // ------------------------------------------------------------ baby nursery
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) w.put('babyCot', 140 + c * 140, 0, 1560 + r * 150, 0);
  w.put('armchair', 560, 0, 2080, -P / 2, { col: C.pink }); w.put('critterSit', 560, 0, 2080, -P / 2);
  w.put('critterNurse', 520, 0, 1620, -P / 2);
  onWallX('photoWall', 1800, 160, { n: 4 }); onWallX('alphabet', 1800, 245, { w: 500 });

  // ------------------------------------------------------------ ward B
  for (const x of [760, 960, 1160]) {
    w.put('hospitalBed', x, 0, 1820, 0, { empty: lay() < 0.2 });
    w.put('bedside', x + 75, 0, 1745, 0, { kind: 'bedside' });
    w.put('overbedTable', x + 10, 0, 1850, 0, { kind: 'overbed' });
    if (lay() < 0.6) { w.put('chair', x - 75, 0, 1900, P / 2, { col: C.green }); w.put(lay() < 0.4 ? 'critterSitUse_' + pick(lay, ['vaseFlowers', 'grapes']) : 'critterSit', x - 75, 0, 1900, P / 2); }
  }
  w.put('nurseStation', 900, 0, 800, 0, { w: 320, kind: 'nurseStation' });
  w.put('critterNurse', 840, 0, 730, 0); w.put('critterDoctor', 960, 0, 735, 0.3);

  // ------------------------------------------------------------ atrium: round reception and waiting areas
  w.put('roundDesk', 1350, 0, 1300, 0, { r: 140 });
  for (const [x, z] of [[1310, 1270], [1390, 1330]]) w.put('critterNurse', x, 0, z, rr(lay, -P, P), { noClear: true }); // inside the ring
  w.put('waitingSeats', 1350, 0, 1720, P, { n: 4 });
  w.put('waitingSeats', 1790, 0, 1300, -P / 2, { n: 4 });
  w.put('waitingSeats', 1350, 0, 880, 0, { n: 4 });
  w.put('waitingSeats', 910, 0, 1300, P / 2, { n: 4 });
  w.put('magazineTable', 1350, 0, 1830, 0, { kind: 'lowTable' });
  w.put('magazineTable', 1900, 0, 1300, P / 2, { kind: 'lowTable' });
  w.put('magazineTable', 1350, 0, 770, 0, { kind: 'lowTable' }); w.put('magazineTable', 800, 0, 1300, P / 2, { kind: 'lowTable' });
  for (const [x, z, r] of [[480, 1360, 0], [1180, 2010, P / 2], [2080, 1460, 0], [780, 1060, P / 2], [1560, 1560, 0]]) w.put('medCart', x, 0, z, r, { kind: 'cart' });
  // consultation desks: a doctor behind, a patient in front
  for (const z of [1110, 1500]) {
    w.put('desk', 2070, 0, z, P / 2, { w: 150, d: 75, top: C.white, frame: H.scrubD, kind: 'docDesk' });
    w.put('monitor', 2090, 75, z + 30, -P / 2);
    w.put('officeChair', 2145, 0, z, -P / 2, {}); w.put('critterDoctorSit', 2145, 0, z, -P / 2);
    w.put('chair', 1990, 0, z, P / 2, { col: C.blue }); if (lay() < 0.7) w.put('critterSit', 1990, 0, z, P / 2);
  }
  // day room: tables where patients and visitors sit together
  for (const [x, z] of [[1100, 1050], [1600, 1060], [2000, 1990]]) w.put('cafeSet', x, 0, z, 0);
  w.put('coffeeKiosk', 1700, 0, 880, 0, { kind: 'kiosk' });
  for (const x of [1330, 1530, 1730]) {
    w.put('hospitalBed', x, 0, 2070, P, { col: pick(lay, [C.yellow, C.pink, C.lime, C.sky]) });
    w.put('bedside', x + 75, 0, 2140, 0, { kind: 'bedside' });
    w.put('overbedTable', x - 10, 0, 1980, P, { kind: 'overbed' });
    if (lay() < 0.6) { w.put('chair', x - 80, 0, 1960, -P / 2, { col: C.orange }); w.put('critterSit', x - 80, 0, 1960, -P / 2); }
  }
  w.put('nurseStation', 1900, 0, 1650, P, { w: 260, kind: 'nurseStation' });
  w.put('critterNurse', 1860, 0, 1720, P);
  w.put('vending', 2150, 0, 800, -P / 2, { kind: 'vending' }); w.put('waterCooler', 2160, 0, 920, -P / 2);
  // children's corner
  for (const n of ['toyBlocks', 'toyBall', 'toyTrain', 'rockingHorse']) w.put(n, 820 + rr(lay, 0, 170), 1, 1880 + rr(lay, 0, 130), rr(lay, -P, P), { noSolid: true });
  w.put('kid', 900, 0, 1980, 0.5);

  // ------------------------------------------------------------ outside: ambulance bay and helipad
  w.put('ambulance', 1000, 0, B + 380, 0);
  w.put('ambulance', 1330, 0, B + 330, 0.05);
  w.put('hospitalSign', 560, 0, B + 160, 0);
  w.put('helipad', 2620, 0, 1030, 0);
  w.put('helicopter', 2620, 0, 1080, P / 2);
  for (const z of [480, 1580]) w.put('trafficCone', 2300, 0, z, 0);

  // ------------------------------------------------------------ fill the gaps
  const fill = (region, list, walls = [], tries = 180) => w.fill(region, ZONE_FILL[list], { walls, tries, caps: CAPS });
  fill([656, 900, B - 6, B - 6], 'atrium');
  fill([1206, 656, B - 6, 1050], 'atrium');
  fill([6, 656, 644, 1444], 'ward', ['x0']);
  fill([656, 1706, 1244, B - 6], 'ward');
  fill([656, 6, 1194, 644], 'room'); fill([1206, 6, 1744, 644], 'room'); fill([6, 6, 644, 644], 'room');
  fill([6, B + 6, L, L], 'outside', [], 160);
  fill([B + 6, 6, L, B], 'outside', [], 160);

  // ------------------------------------------------------------ clutter on the surfaces
  const decorate = (avoid) => {
    const o = (per, min, max) => ({ per, min, max, avoid });
    const r1 = !avoid;
    w.decorate(['bedside'], BEDSIDE, o(r1 ? 3000 : 800, 1, r1 ? 1 : 2));
    if (!r1) w.decorate(['overbed'], BEDSIDE, o(3000, 0, 1));
    w.decorate(['nurseDesk', 'nurseBack'], NURSE, o(1500, 1, 4));
    w.decorate(['cart'], CART, o(1200, 1, 2));
    w.decorate(['reception'], RECEPTION, o(900, 0, 1));
    w.decorate(['lowTable'], LOWTABLE, o(r1 ? 3000 : 1200, 1, 3));
    w.decorate(['kiosk'], KIOSK, o(1200, 1, 3));
    w.decorate(['roundTable', 'counter'], STAFF, o(1500, 1, 3));
    w.decorate(['pharmacy'], ['pillTray', 'gloveBox', 'handGel', 'notepad'], o(1500, 1, 3));
    if (!r1) w.decorate(['hospFloor'], LITTER, o(55000, 0, 2));
  };
  decorate(null);
  w.flush();

  // ------------------------------------------------------------ the things to find
  const ODD = { '*': 10 };
  const hand = (t) => ({ name: 'hand_' + t, chance: 1 });
  w.placeTargets(TYPES, hospitalLevel.perType, {
    stethoscope: { slots: [hand('stethoscope'), { name: 'hang_stethoscope', chance: 0.5 }], caps: ODD, kinds: { docDesk: 3, chair: 1, armchair: 1, roundTable: 1, overbed: 1.5, seat: 1.5, sofa: 1.5, nurseDesk: 3, nurseBack: 2, bedside: 1.5, cart: 2.5, reception: 1.5, gurney: 1, pharmacy: 1, lowTable: 0.5, wheelchair: 0.5, counter: 0.5 } },
    clipboard: { scale: [0.9, 1.2], slots: [hand('clipboard'), { name: 'hang_clipboard', chance: 0.45 }], caps: ODD, kinds: { docDesk: 3, chair: 1, armchair: 1, roundTable: 1, seat: 1.5, overbed: 1.5, sofa: 1.5, nurseDesk: 3, cart: 2, bedside: 2, reception: 2, pharmacy: 1.5, gurney: 1.5, lowTable: 1, kiosk: 0.5, counter: 0.5 } },
    vaseFlowers: { scale: [0.8, 1.4], slots: [hand('vaseFlowers')], caps: ODD, kinds: { docDesk: 1, overbed: 3, seat: 0.8, chair: 0.8, bedside: 4, reception: 2, lowTable: 2, nurseDesk: 1, kiosk: 0.5, sill: 1, roundTable: 1 } },
    teddy: { scale: [0.5, 2.2], big: { at: 1.6, kinds: { hospFloor: 1, seat: 2, chair: 1, sofa: 1 } }, slots: [hand('teddy'), { name: 'tuck_teddy', chance: 0.4 }], caps: ODD, kinds: { overbed: 2, seat: 2, chair: 1.5, armchair: 1, bedside: 2, lowTable: 1.5, wheelchair: 2, gurney: 1.5, reception: 1, sill: 1, sofa: 1 } },
    pillBottle: { scale: [0.8, 1.4], caps: { ...ODD, shelf: 12 }, kinds: { docDesk: 1.5, overbed: 2, pharmacy: 3, shelf: 3, cart: 3, bedside: 2, nurseDesk: 1, nurseBack: 1 } },
    balloon: { scale: [0.8, 1.5], slots: [hand('balloon'), { name: 'hang_balloon', chance: 0.4 }], caps: ODD, kinds: { overbed: 1.5, seat: 2, chair: 2, armchair: 1, bedside: 2, reception: 1, lowTable: 1, wheelchair: 1, sill: 0.5 } },
    grapes: { scale: [0.8, 1.3], slots: [hand('grapes')], caps: ODD, kinds: { overbed: 4, seat: 0.6, bedside: 4, lowTable: 2, kiosk: 1, roundTable: 1.5, reception: 0.5, counter: 0.6 } },
    getWellCard: { scale: [0.8, 1.8], caps: ODD, kinds: { overbed: 3, seat: 1, chair: 1, bedside: 4, sill: 2, reception: 1, lowTable: 1.5, nurseDesk: 1 } },
  }, 0.5);
  for (const [k, list] of Object.entries(w.slots)) if (k.startsWith('hand_')) for (const sl of list) if (!sl.used && sl.fallback) w.drop(sl.fallback, [{}], { slot: sl });
  decorate(w.targets.map((t) => t.pbAbs));
  w.flush();

  return { world: w, pic: PIC, W: PIC.u1 - PIC.u0, H: PIC.v1 - PIC.v0, targets: w.targets, sky: hospitalLevel.sky };
}
