// Level 3: Supermarket.
// One wide open hall (no inside walls at all) with a glass shop front and a car park
// outside: fridges and the deli along the back wall, the bakery in the back corner,
// fruit and veg along the side wall, long shelf aisles across the middle, chest freezers
// down the open side, a line of checkouts at the front, the entrance with trolleys and a
// kiddie ride, and an in-store café. Outside: the footpath, parking bays and parked cars.
//
// Things to find are things shoppers lose (and the staff's price guns). The shelves only
// carry generic groceries, so nothing there looks like them.
import { World, pictureFor } from '../world.js';
import { C, TARGET_INFO, pick, rr, tint, mulberry32 } from '../kit.js';
import '../kit-decor.js';
import '../kit-furn.js';
import '../kit-groups.js';
import { setCritterGlasses } from '../kit-critters.js';
import { S, DEPTS } from '../kit-shop.js';
import '../kit-xmas.js';

const SETS = [['carKeys', 20], ['wallet', 20], ['sunglasses', 20], ['phone', 20], ['toyCar', 20], ['teddy', 15], ['umbrellaSmall', 12], ['priceGun', 10]];
const TYPES = SETS.map((s) => s[0]);
const notTarget = (list) => list.filter((n) => !TYPES.includes(n));
TARGET_INFO.phone = { label: 'Phones', icon: { rot: 0.5 } };
TARGET_INFO.toyCar = { label: 'Toy cars', icon: { rot: 0.6 } };
TARGET_INFO.teddy = { label: 'Teddy bears', icon: { rot: 0.785 } };

const L = 3000, WALL_H = 290;
const PIC = pictureFor(L, WALL_H);
const P = Math.PI;
const FRONT = 2000; // the glass shop front; the car park is beyond it

// ---------------------------------------------------------------- what goes where
const GROCERY = notTarget(['cannedTin', 'cannedTin', 'eggBox', 'cheeseWedge', 'milkCarton', 'cerealBox', 'breadLoaf', 'bottle', 'apple', 'banana', 'fruitPile', 'shoppingList', 'donutBox']);
const CAFE = notTarget(['mug', 'mug', 'cupcake', 'sandwich', 'donut', 'plateCookies', 'magazines', 'shoppingList', 'vaseFlowers', 'shoppingBag']);
const LITTER = notTarget(['receipt', 'receipt', 'coupon', 'flyer', 'bananaPeel', 'glove', 'lollipop', 'spill', 'squashedBox', 'fallenFruit', 'shoppingList']);
const SERVICE = notTarget(['inTray', 'notepad', 'stickies', 'deskPhone', 'vaseFlowers', 'candyBowl', 'paperStack', 'mug', 'shoppingList']);

const walkers = (n) => [['critter', 1.5, { jitter: P, max: n }], ['critterCarry', 0.6, { jitter: P, max: 1 }], ['trolleyShopper', 2, { jitter: 0.25, max: n }],
  ['critterStaffCarry', 0.6, { jitter: P, max: 1 }], ['critterUse_phone', 0.4, { face: 0.75, max: 1 }],
  ['kidUse_teddy', 0.35, { face: 0.75, max: 1 }], ['kidUse_toyCar', 0.3, { face: 0.75, max: 1 }], ['kid', 0.6, { jitter: P, max: 1 }],
  ['trolleyFamily', 0.8, { jitter: 0.25, max: 1 }], ['pramParent', 0.5, { jitter: 0.25, max: 1 }]];
const ZONE_FILL = {
  aisle: [...walkers(3), ['rollCage', 0.5, { jitter: 0.2, max: 1 }], ['cleaner', 0.25, { max: 1 }], ['critterUse_priceGun', 0.6, { face: 0.75, max: 1 }], ['shopBasket', 0.5, { jitter: P, max: 1 }], ['trolley', 1.2, { jitter: 0.3, max: 1, kind: 'trolley' }], ['critterStaff', 0.5, { jitter: P, max: 1 }], ['wetFloorSign', 0.2, { max: 1, jitter: 0.6 }], ['boxStack', 0.3, { max: 1, kind: 'boxStack' }]],
  produce: [...walkers(3), ['basketStack', 0.5, { max: 1 }], ['flowerBuckets', 0.6, { max: 1 }]],
  front: [...walkers(4), ['trolleyRow', 1, { max: 2, o: { n: 4 } }], ['basketStack', 1, { max: 2 }], ['gumball', 0.8, { max: 2 }], ['kiddieRide', 0.8, { max: 1 }],
    ['atm', 0.6, { max: 1, wall: 1 }], ['flowerBuckets', 0.6, { max: 1 }], ['plantBig', 0.6, { max: 2 }], ['promoStack', 0.8, { max: 2 }], ['bin', 0.5, { max: 2 }], ['groceryBag', 1, { jitter: P, max: 2 }]],
  cafe: [...walkers(2), ['groceryBag', 1.2, { jitter: P, max: 2 }], ['cafeSet', 2.5, { max: 4 }], ['plantBig', 0.6, { max: 2 }], ['bin', 0.4, { max: 1 }]],
  back: [...walkers(3), ['critterStaff', 0.8, { jitter: P, max: 1 }], ['promoStack', 0.6, { max: 2 }], ['boxStack', 0.6, { max: 2, kind: 'boxStack' }]],
  outside: [['groceryBag', 0.6, { jitter: P, max: 1 }], ['critter', 1, { jitter: P, max: 2 }], ['trolleyShopper', 1.2, { jitter: P, max: 2 }], ['bicycle', 0.5, { max: 1 }], ['bin', 0.5, { max: 1 }], ['carParkTree', 0.4, { max: 1 }]],
};
const CAPS = { trolleyFamily: 5, pramParent: 3, rollCage: 3, cleaner: 1, groceryBag: 10, shopBasket: 5, critterUse_priceGun: 4, kidUse_teddy: 3, kidUse_toyCar: 3, kid: 6, trolley: 8, trolleyShopper: 22, critterUse_phone: 3, trolleyRow: 2, basketStack: 3, gumball: 2, kiddieRide: 1, atm: 1, flowerBuckets: 2, promoStack: 6, cafeSet: 4,
  plantBig: 3, bin: 5, wetFloorSign: 2, boxStack: 4, critterStaff: 6, critterStaffCarry: 4, bicycle: 2, carParkTree: 2 };

export const shopLevel = {
  id: 'shop',
  version: 10,
  name: 'Supermarket',
  blurb: 'Long aisles, fridges, a deli, fruit and veg, checkouts and the car park outside.',
  targets: TYPES,
  perType: Object.fromEntries(SETS),
  active: 3,
  stars: [25 * 60, 45 * 60],
  sky: 0xcfe9f7,
  build,
};

function build(gl, seed) {
  setCritterGlasses(false); // glasses are things to find here
  try { return buildScene(gl, seed); } finally { setCritterGlasses(true); }
}

function buildScene(gl, seed) {
  const w = new World(gl, seed, PIC);
  const lay = mulberry32(seed ^ 0x5409ab1e);

  // ------------------------------------------------------------ floors
  w.floor(0, 0, L, FRONT, C.white, { tile: 60, col2: '#e6ebf0', topW: 0.05, kind: 'shopFloor' });
  w.floor(0, 380, 480, 1500, C.woodL, { tile: 60, col2: tint(C.woodL, -0.07), topW: 0, lift: 0.3 }); // fruit and veg
  w.floor(0, 0, 420, 380, C.peach, { tile: 60, col2: tint(C.peach, -0.07), topW: 0, lift: 0.3 }); // bakery corner
  w.floor(6, 1760, 560, FRONT, C.butter, { tile: 60, col2: tint(C.butter, -0.07), topW: 0, lift: 0.3 }); // café
  w.floor(0, FRONT, L, FRONT + 160, C.greyL, { tile: 80, col2: tint(C.greyL, -0.06), topW: 0 }); // footpath
  w.floor(0, FRONT + 160, L, L, S.asphalt, { tile: 0, topW: 0 });
  w.put('rug', 1530, 0, 1450, 0, { w: 1500, d: 70, col: '#e85a50', noSolid: true }); // red line in front of the tills

  // ------------------------------------------------------------ outside walls
  const BW = L + 16, xc = BW / 2 - 16, wallCol = '#f1ece3';
  w.put('backWall', xc, 0, 0, 0, { w: BW, h: WALL_H, col: wallCol, force: true, kind: 'sill', windows: [] });
  w.put('backWall', 0, 0, xc, P / 2, { w: BW, h: WALL_H, col: tint(wallCol, -0.04), force: true, kind: 'sill', windows: [[1300, 1500], [1650, 1850]].map(([a, b]) => [xc - b, xc - a]) });
  const onWallZ = (name, x, y, o = {}) => w.put(name, x, y, 0, 0, { force: true, ...o });
  const onWallX = (name, z, y, o = {}) => w.put(name, 0, y, z, P / 2, { force: true, ...o });
  // glass shop front with two sets of sliding doors
  w.wall('x', 0, L, FRONT, { glass: true, doors: [[560, 760], [1960, 2160]] });
  w.keepClear(560, FRONT - 120, 760, FRONT + 160); w.keepClear(1960, FRONT - 120, 2160, FRONT + 160);

  // ------------------------------------------------------------ back wall: fridges, deli, cakes
  for (let i = 0; i < 5; i++) w.put('drinksFridge', 480 + i * 120, 0, 36, 0);
  for (let i = 0; i < 2; i++) w.put('uprightFreezer', 1155 + i * 150, 0, 36, 0);
  onWallZ('logoSign', 1000, 232); onWallZ('logoSign', 1950, 232);
  w.put('deliCounter', 1580, 0, 120, 0, { kind: 'deli', w: 300 });
  w.put('fishCounter', 1940, 0, 60, 0, { w: 300 });
  for (const x of [1500, 1660, 1900, 2010]) if (lay() < 0.85) w.put('critterStaff', x, 0, x < 1800 ? 40 : 6, 0);
  w.put('breadRack', 2620, 0, 34, 0, { w: 200 }); w.put('breadRack', 2830, 0, 34, 0, { w: 200 });
  onWallZ('clock', 2200, 240);
  w.keepClear(420, 70, 2960, 200);
  for (const x of [700, 1000, 1500, 2000, 2400]) if (lay() < 0.8) w.put('trolleyShopper', x + rr(lay, -40, 40), 0, 1400, P / 2 + (lay() < 0.5 ? P : 0));
  for (const x of [600, 1100, 1600, 2100, 2500]) if (lay() < 0.7) w.put('trolleyShopper', x + rr(lay, -40, 40), 0, 160, P / 2 + (lay() < 0.5 ? P : 0));
  w.put('palletJack', 1060, 0, 185, P / 2);
  w.put('sampleStand', 1560, 0, 330, 0);
  for (const [x, z, c] of [[480, 430, C.green], [330, 190, C.orange], [1430, 250, C.red]]) w.put('bannerPole', x, 0, z, P / 4, { col: c });
  onWallX('salePoster', 1580, 178, { w: 150 }); onWallX('salePoster', 380, 205, { w: 120 });
  // special-offer tables in the wide back aisle
  for (const x of [820, 1300]) w.put('offerTable', x, 0, 300, 0, { kind: 'display' });
  w.put('summerDisplay', 1820, 0, 330, 0);
  w.put('pickMix', 640, 0, 1560, 0, { kind: 'pickMix' }); w.put('offerTable', 2420, 0, 1560, 0, { kind: 'display' });
  // bakery corner
  w.put('breadRack', 210, 0, 34, 0, { w: 200 }); w.put('breadRack', 34, 0, 210, P / 2, { w: 200 });
  w.put('roundTable', 230, 0, 230, 0, { r: 55, col: C.woodL, kind: 'bakeryTable' });

  // ------------------------------------------------------------ fruit and veg along the side wall
  for (const z of [500, 720, 940, 1160, 1380]) w.put('produceStand', 44, 0, z, P / 2, { w: 200, kind: 'produce' });
  for (const z of [640, 1060]) w.put('produceStand', 330, 0, z, P / 2, { w: 200, kind: 'produce' });
  onWallX('menuBoard', 820, 205); onWallX('menuBoard', 1270, 205);

  // ------------------------------------------------------------ the aisles
  const rows = [480, 740, 1000, 1260];
  const depts = [['breakfast', 'snacks'], ['drinks', 'pantry'], ['cleaning', 'baby'], ['pets', null]];
  const ENDS = ['promoStack', 'pallet', 'dumpBin', 'spinnerRack', 'promoStack', 'pallet'];
  rows.forEach((z, r) => {
    depts[r].forEach((dept, k) => {
      const x = k ? 2170 : 1080;
      if (dept) w.put('gondola', x, 0, z, 0, { w: 900, kind: 'shelf', dept });
      else for (const wx of [1870, 2170, 2470]) w.put('wineRack', wx, 0, z, 0, { w: 290, kind: 'wineTop' });
    });
    for (const x of [590, 2665]) { const e = pick(lay, ENDS); w.put(e, x, 0, z, e === 'pallet' ? P / 2 : 0, { kind: e === 'pallet' ? 'pallet' : e === 'dumpBin' ? 'dumpBin' : undefined }); }
    if (r < 3) {
      w.put('aisleSign', 1625, 0, z + 130, 0, { col: DEPTS[depts[r][0]].sign });
      w.put(r === 1 ? 'spinnerRack' : 'dumpBin', 1625, 0, z + 200, 0, { kind: 'dumpBin' });
    }
  });
  // a peg wall of hanging packets along the produce side, pallets by the tills
  w.put('pegWall', 520, 0, 1440, 0, { w: 160 });
  for (const x of [1030, 1780]) w.put('pallet', x, 0, 1440, 0, { kind: 'pallet' });
  // chest freezers down the open side
  for (const z of [520, 760, 1000, 1240]) w.put('chestFreezer', 2875, 0, z, P / 2, { w: 200 });

  // ------------------------------------------------------------ checkouts
  for (const x of [900, 1150, 1400, 1650, 1900, 2150]) {
    w.put('floorFeet', x - 70, 0, 1460, 0);
    w.put('checkout', x, 0, 1650, -P / 2);
    w.put('candyRack', x + 52, 0, 1580, -P / 2);
    if (lay() < 0.85) w.put('critterStaffSit', x, 0, 1795, P);
    if (lay() < 0.9) w.put('trolleyShopper', x - 70, 0, 1510, 0);
  }
  w.put('receptionDesk', 260, 0, 1580, 0, { kind: 'service' });
  w.put('critterStaff', 260, 0, 1520, 0);
  onWallX('keyHooks', 1578, 110); // lost property hooks behind the service desk
  for (const [x, z] of [[120, 1870], [330, 1870]]) w.put('cafeSet', x, 0, z, 0);

  // ------------------------------------------------------------ outside: footpath and car park
  w.put('parkingLines', 1300, 0, FRONT + 420, 0, { n: 6 });
  for (let i = 0; i < 6; i++) if (lay() < 0.75 && i !== 4) w.put('car', 520 + 130 + i * 260, 0, FRONT + 430, P + rr(lay, -0.05, 0.05));
  w.put('trolleyBay', 1650, 0, FRONT + 250, P / 2);
  // garden centre corner on the footpath
  w.put('plantTiers', 300, 0, FRONT + 80, 0, { kind: 'gardenTier' });
  w.put('compostBags', 420, 0, FRONT + 270, P / 2, { kind: 'pallet' });
  w.put('wateringCans', 450, 0, FRONT + 120, 0);
  w.put('wheelbarrow', 330, 0, FRONT + 300, 0.4);
  w.put('flowerBuckets', 820, 0, FRONT + 100, 0);
  for (const x of [1000, 1560]) w.put('carParkTree', x, 0, FRONT + 90, 0);
  w.put('lampPost', 180, 0, FRONT + 150, 0);
  w.put('dogTied', 900, 0, FRONT + 70, 0);
  w.put('balloonArch', 660, 0, FRONT + 18, 0, { w: 250 });
  w.put('critterGuard', 470, 0, 1900, P / 4);

  // ------------------------------------------------------------ fill the gaps
  const fill = (region, list, walls = [], tries = 200) => w.fill(region, ZONE_FILL[list], { walls, tries, caps: CAPS });
  fill([430, 200, 2960, 430], 'back');
  for (let r = 0; r < 3; r++) fill([620, rows[r] + 50, 2700, rows[r + 1] - 50], 'aisle', [], 240);
  fill([620, rows[3] + 50, 2700, 1420], 'aisle', [], 240);
  fill([110, 380, 480, 1500], 'produce');
  fill([6, 1640, 780, 1760], 'front', ['x0']);
  fill([6, 1760, 560, FRONT - 6], 'cafe');
  fill([2240, 1480, L, FRONT - 6], 'front');
  fill([780, 1820, 2380, FRONT - 6], 'front');
  fill([6, FRONT + 6, L, L], 'outside', [], 140);

  // ------------------------------------------------------------ clutter on the surfaces
  const decorate = (avoid) => {
    const o = (per, min, max) => ({ per, min, max, avoid });
    const r1 = !avoid;
    w.decorate(['checkout'], GROCERY, o(r1 ? 1500 : 700, 1, r1 ? 2 : 4));
    w.decorate(['roundTable', 'bakeryTable'], CAFE, o(1500, 1, 3));
    w.decorate(['service'], SERVICE, o(2000, 2, 5));
    w.decorate(['trolley'], GROCERY, o(r1 ? 9000 : 400, 0, 1));
    w.decorate(['display'], GROCERY, o(r1 ? 2500 : 900, 1, r1 ? 2 : 5));
    w.decorate(['pickMix'], ['lollipop', 'coupon', 'receipt'], o(3000, 0, 1));
    if (!r1) w.decorate(['shopFloor'], LITTER, o(70000, 0, 2));
  };
  decorate(null);
  w.flush();

  // ------------------------------------------------------------ the things to find
  // Each kind of thing goes where it would really be left, in a range of sizes; big ones
  // (a giant teddy, a ride-on car) stand on the floor. Some hang from hooks, some are held,
  // some are tucked into bags or into holes between the products on the shelves.
  const ODD = { '*': 10, shelf: 16, shelfHole: 16 };
  const slot = (name, chance = 1) => ({ name, chance });
  w.placeTargets(TYPES, shopLevel.perType, {
    carKeys: { scale: [0.9, 1.4], slots: [slot('hang_carKeys', 0.5)], caps: ODD, kinds: { pickMix: 1, pallet: 0.5, wineTop: 0.12, gardenTier: 0.8, checkout: 3, service: 3, roundTable: 2, bakeryTable: 1, carRoof: 2, trolley: 1.5, display: 0.8, shelfHole: 0.6, produce: 0.5 } },
    wallet: { scale: [0.85, 1.35], caps: ODD, kinds: { pickMix: 1, pallet: 0.5, checkout: 3, trolley: 2, roundTable: 2, bakeryTable: 1, service: 1.5, display: 1, shelfHole: 1, produce: 0.5, freezer: 0.5 } },
    sunglasses: { caps: ODD, kinds: { gardenTier: 1, wineTop: 0.12, dumpBin: 0.5, roundTable: 2, carRoof: 2, trolley: 1.5, checkout: 1.5, display: 1, shelfHole: 0.8, produce: 0.8, freezer: 0.8, bakeryTable: 1 } },
    phone: { slots: [slot('hand_phone')], caps: ODD, kinds: { pickMix: 1, checkout: 2, roundTable: 2, service: 1.5, trolley: 1.5, shelfHole: 1, display: 1, bakeryTable: 1, deli: 0.6 } },
    toyCar: { scale: [0.6, 4], big: { at: 2, kinds: { shopFloor: 1 } }, slots: [slot('hand_toyCar')], caps: ODD, kinds: { dumpBin: 2.5, trolley: 3, shelfHole: 1.5, display: 1.5, checkout: 1, shelf: 1, roundTable: 0.5 } },
    teddy: { scale: [0.5, 2.5], big: { at: 1.6, kinds: { shopFloor: 1, trolley: 2 } }, slots: [slot('hand_teddy'), slot('tuck_teddy', 0.5)], caps: ODD, kinds: { dumpBin: 2.5, trolley: 3, display: 1.5, shelf: 1, shelfHole: 0.6, roundTable: 0.5, checkout: 0.5 } },
    umbrellaSmall: { scale: [0.8, 1.7], slots: [slot('hang_umbrellaSmall', 0.45)], caps: ODD, kinds: { gardenTier: 1, pallet: 0.6, trolley: 1.5, checkout: 1, service: 1, shelf: 0.6, roundTable: 0.8, display: 0.6 } },
    priceGun: { slots: [slot('hand_priceGun')], caps: ODD, kinds: { pallet: 2, wineTop: 0.2, gardenTier: 0.8, shelfHole: 2, shelf: 2, freezer: 1.5, produce: 1.5, display: 1.5, deli: 1, shelfTop: 0.3 } },
  }, 0.5);
  for (const k of ['hand_phone', 'hand_teddy', 'hand_toyCar', 'hand_priceGun']) for (const sl of w.slots[k] || []) if (!sl.used && sl.fallback) w.drop(sl.fallback, [{}], { slot: sl });
  decorate(w.targets.map((t) => t.pbAbs));
  w.flush();

  return { world: w, pic: PIC, W: PIC.u1 - PIC.u0, H: PIC.v1 - PIC.v0, targets: w.targets, sky: shopLevel.sky };
}
