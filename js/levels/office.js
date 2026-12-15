// Level 1: one big, busy open-plan office seen from a raised viewpoint, packed with
// desks, animal office workers and clutter. Things lower on the page are closer and
// drawn on top, so hidden objects can peek out from behind furniture.
import { Scene } from '../scene.js';
import { COL, INK, rect, line, tint, circle, fs, blob, poly, mulberry32 } from '../art.js';

export const W = 3200, H = 2400;
const CEIL = 80, FLOOR = 600; // ceiling strip bottom, and where the back wall meets the floor

export const officeLevel = {
  id: 'office2',
  name: 'Busy Office',
  blurb: 'A packed open-plan office full of desks, critters and clutter.',
  targets: ['stapler', 'pen', 'keyboard', 'scissors', 'mug'],
  perType: 20,
  build,
};

const DECOYS = ['paperCup', 'tapeDispenser', 'calculator', 'pencil', 'ruler', 'paperStack', 'book',
  'deskPhone', 'computerMouse', 'stickyNotes', 'envelope', 'folder', 'clipboard', 'glueStick',
  'apple', 'banana', 'smallPlant', 'paperBall'];
const CLUTTER = ['critter', 'box', 'trashBin', 'backpack', 'plant', 'critterWave', 'umbrellaStand', 'simpleChair', 'box', 'backpack',
  'officeChair', 'critter', 'bookStack', 'trashBin', 'pupper', 'floorLamp', 'box'];

// Drawing scale for something standing on the floor at y (further back = smaller).
const D = (y) => 0.95 + 0.35 * Math.max(0, Math.min(1, (y - FLOOR) / (H - FLOOR)));

function build(seed) {
  const sc = new Scene(W, H);
  const at = (name, x, y, o = {}) => sc.put(name, x, y, { s: D(y) * (o.k ?? 1), ...o });
  let wz = 0;
  const wall = (name, x, y, o = {}) => sc.put(name, x, y, { s: 0.9 * (o.k ?? 1), z: FLOOR - 300 + (wz++) * 0.01, ...o });
  const on = (owner, name, lx, ly, o = {}) => sc.put(name, owner.x + lx * owner.s, owner.y + ly * owner.s, { s: owner.s * (o.k ?? 1), on: owner, ...o });

  // ------------------------------------------------------------ back wall and ceiling
  sc.custom([0, 0, W, FLOOR + 4], (c) => {
    rect(c, 0, 0, W, FLOOR, '#f6ecd2', 0);
    c.beginPath(); for (let x = 30; x < W; x += 64) c.rect(x, CEIL, 22, FLOOR - CEIL);
    c.fillStyle = '#f1e3c1'; c.fill();
    rect(c, 0, 0, W, CEIL, '#e4e7ec', 0);
    c.beginPath(); for (let x = 60; x < W; x += 260) c.rect(x, 16, 150, 40);
    fs(c, '#fffbe0', 1.4);
    line(c, [0, CEIL, W, CEIL], 3);
    rect(c, 0, FLOOR - 14, W, 14, COL.white, 1.6);
    // kitchen backsplash
    rect(c, 40, 430, 560, 140, COL.white, 1.4);
    c.beginPath();
    for (let x = 40; x <= 600; x += 28) { c.moveTo(x, 430); c.lineTo(x, 570); }
    for (let y = 430; y <= 570; y += 20) { c.moveTo(40, y); c.lineTo(600, y); }
    c.lineWidth = 1; c.strokeStyle = '#9fd0e0'; c.stroke();
  }, -2e5);

  // big windows with the city outside
  const WX0 = 960, WX1 = 2280, WY0 = 130, WY1 = 440;
  sc.custom([WX0 - 20, WY0 - 20, WX1 + 20, WY1 + 30], (c) => {
    c.save(); c.beginPath(); c.rect(WX0, WY0, WX1 - WX0, WY1 - WY0); c.clip();
    rect(c, WX0, WY0, WX1 - WX0, WY1 - WY0, COL.sky, 0);
    const r = mulberry32(7);
    circle(c, 2120, 200, 46, COL.yellow, 2.2);
    for (const [x, y] of [[1120, 190], [1560, 170], [1900, 230]]) blob(c, [[x - 40, y, 26], [x, y - 14, 34], [x + 42, y, 26]], COL.white, 2);
    const cols = ['#c9d4ea', '#d7cdea', '#cde3e0', '#f3d9c4', '#d4e6c3'];
    let x = WX0 - 20;
    while (x < WX1) {
      const w = 70 + r() * 90, h = 110 + r() * 170, col = cols[Math.floor(r() * cols.length)];
      rect(c, x, WY1 - h, w, h + 4, col, 2);
      c.beginPath();
      for (let yy = WY1 - h + 16; yy < WY1 - 20; yy += 26) for (let xx = x + 12; xx < x + w - 16; xx += 22) c.rect(xx, yy, 10, 14);
      fs(c, tint(col, 0.6), 0.8);
      if (r() < 0.3) { line(c, [x + w / 2, WY1 - h, x + w / 2, WY1 - h - 30], 2); circle(c, x + w / 2, WY1 - h - 32, 4, COL.red, 1.2); }
      x += w + 6 + r() * 20;
    }
    c.restore();
    rect(c, WX0, WY0, WX1 - WX0, WY1 - WY0, null, 3);
    c.beginPath();
    for (let xx = WX0 + 165; xx < WX1 - 10; xx += 165) c.rect(xx - 5, WY0, 10, WY1 - WY0);
    c.rect(WX0, (WY0 + WY1) / 2 - 4, WX1 - WX0, 8);
    fs(c, COL.white, 1.6);
    rect(c, WX0 - 14, WY1, WX1 - WX0 + 28, 16, COL.white, 2);
  }, -1.9e5);

  // ------------------------------------------------------------ floors (different zones)
  sc.custom([0, FLOOR, W, H], (c) => {
    // office carpet tiles
    rect(c, 0, FLOOR, W, H - FLOOR, '#c6d3e6', 0);
    c.beginPath();
    for (let y = FLOOR + 70; y < H; y += 80 + (y - FLOOR) * 0.02) { c.moveTo(0, y); c.lineTo(W, y); }
    for (let x = 0; x < W; x += 110) { c.moveTo(x, FLOOR); c.lineTo(x, H); }
    c.lineWidth = 1.4; c.strokeStyle = '#b3c2d8'; c.stroke();
    // kitchen checker tiles
    const zone = (x0, y0, x1, y1, fill) => { c.save(); c.beginPath(); c.rect(x0, y0, x1 - x0, y1 - y0); c.clip(); fill(); c.restore(); rect(c, x0, y0, x1 - x0, y1 - y0, null, 2.4); };
    zone(0, FLOOR, 930, 1260, () => {
      rect(c, 0, FLOOR, 930, 660, COL.white, 0);
      c.beginPath();
      for (let y = FLOOR, i = 0; y < 1260; y += 60, i++) for (let x = (i % 2) * 60; x < 930; x += 120) c.rect(x, y, 60, 60);
      c.fillStyle = '#a9ddd4'; c.fill();
    });
    // meeting room carpet
    zone(2300, FLOOR, W, 1260, () => {
      rect(c, 2300, FLOOR, 900, 660, '#c4e3b8', 0);
      c.beginPath();
      for (let y = FLOOR + 20, i = 0; y < 1260; y += 34, i++) for (let x = 2310 + (i % 2) * 17; x < W; x += 34) { c.moveTo(x + 3, y); c.arc(x, y, 3, 0, Math.PI * 2); }
      c.fillStyle = '#a9d39a'; c.fill();
    });
    // lounge wooden floor
    zone(0, 1720, 1040, H, () => {
      rect(c, 0, 1720, 1040, H - 1720, '#ebc893', 0);
      const r = mulberry32(3);
      c.beginPath();
      for (let y = 1720; y < H; y += 34) { c.moveTo(0, y); c.lineTo(1040, y); for (let x = r() * 200; x < 1040; x += 160 + r() * 120) { c.moveTo(x, y); c.lineTo(x, y + 34); } }
      c.lineWidth = 1.4; c.strokeStyle = '#c99d62'; c.stroke();
    });
    // copy & storage corner: concrete with hazard stripes
    zone(2240, 1740, W, H, () => {
      rect(c, 2240, 1740, 960, H - 1740, '#d9dde2', 0);
      c.beginPath(); for (let x = 2200; x < W; x += 40) { c.moveTo(x, 1740); c.lineTo(x + 20, 1740); c.lineTo(x + 40, 1764); c.lineTo(x + 20, 1764); c.closePath(); }
      c.fillStyle = COL.yellow; c.fill();
      rect(c, 2240, 1740, 960, 24, null, 1.2);
      const r = mulberry32(5);
      c.beginPath(); for (let i = 0; i < 40; i++) { const x = 2260 + r() * 920, y = 1790 + r() * 600; c.moveTo(x, y); c.lineTo(x + 6 + r() * 10, y + 2); }
      c.lineWidth = 1.2; c.strokeStyle = '#b8bec6'; c.stroke();
    });
  }, -1e5);

  // floor areas hidden objects can be dropped on
  sc.surface(20, W - 20, FLOOR + 14, H - 16, 0.035);

  // ------------------------------------------------------------ wall decorations
  sc.put('logoSign', 1620, 122, { s: 0.75, z: FLOOR - 400 });
  wall('upperCabinet', 300, 400, { pi: 0 });
  const sh1 = wall('wallShelf', 300, 300, { pi: 0, sw: 4 });
  const sh2 = wall('wallShelf', 720, 290, { pi: 0, sw: 4 });
  const sh3 = wall('wallShelf', 720, 400, { pi: 1, sw: 4 });
  on(sh1, 'globe', -50, -17); on(sh1, 'bookStack', 40, -17);
  on(sh2, 'smallPlant', 55, -17, { pi: 1 }); on(sh2, 'bookStack', -50, -17);
  on(sh3, 'smallPlant', -60, -17, { pi: 2 });
  wall('clock', 540, 210, { pi: 0 });
  wall('poster', 860, 540, { pi: 1 });
  wall('pinboard', 110, 260, { seed: 11 });
  wall('painting', 860, 200, { pi: 2, seed: 4 });
  const sh4 = wall('wallShelf', 2420, 290, { pi: 1, sw: 4 });
  const sh5 = wall('wallShelf', 2420, 390, { pi: 0, sw: 4 });
  on(sh4, 'smallPlant', -55, -17, { pi: 0 }); on(sh5, 'globe', 50, -17); on(sh5, 'bookStack', -40, -17);
  wall('whiteboard', 2650, 470);
  wall('tvScreen', 2970, 440);
  wall('clock', 3120, 200, { pi: 1 });
  wall('painting', 2650, 250, { pi: 0, seed: 9 });
  wall('poster', 3130, 330, { pi: 3 });
  wall('pinboard', 2900, 230, { seed: 23, k: 0.85 });

  // ------------------------------------------------------------ along the back wall
  const counter = at('counterE', 300, 650, { pi: 0 });
  on(counter, 'microwave', -105, -112);
  on(counter, 'coffeeMachine', -35, -110);
  on(counter, 'fruitBowl', 128, -110);
  at('fridge', 545, 655);
  at('vendingMachine', 700, 660, { pi: 0 });
  at('waterCooler', 850, 650);
  at('plant', 945, 640, { pi: 1 });
  for (const [x, pi] of [[1020, 0], [1075, 3]]) at('filingCabinet', x, 625, { pi });
  at('plant', 1200, 622, { pi: 3 });
  at('bookshelf', 1300, 630, { pi: 0 });
  at('copier', 1460, 632);
  at('plant', 1590, 622, { pi: 4 });
  at('bookshelf', 1690, 630, { pi: 1, seed: 77 });
  at('bookshelf', 1790, 630, { pi: 0, seed: 78 });
  at('plant', 1910, 622, { pi: 0 });
  at('filingCabinet', 2010, 625, { pi: 1 });
  const fc = at('filingCabinet', 2065, 625, { pi: 2 });
  on(fc, 'printer', 0, -132);
  at('waterCooler', 2160, 640);
  at('vendingMachine', 2245, 660, { pi: 0 });
  at('bookshelf', 2380, 660, { pi: 1, seed: 31 });
  at('bookshelf', 2480, 660, { pi: 0, seed: 32 });
  at('plant', 2575, 650, { pi: 2 });
  at('coatRack', 3150, 680);
  at('filingCabinet', 3070, 660, { pi: 3 });

  // ------------------------------------------------------------ kitchen corner
  at('critterWave', 470, 790, { pi: 4 });
  const cafe = (x, y, pi, who, who2) => {
    at('simpleChair', x - 66, y - 34, { pi });
    at('simpleChair', x + 66, y - 34, { pi: pi + 1, flip: true });
    if (who != null) at('critterSit', x + 62, y - 30, { pi: who });
    if (who2 != null) at('critterSit', x - 62, y - 30, { pi: who2, flip: true });
    return at('cafeTable', x, y, { pi });
  };
  cafe(200, 900, 0, 9, null);
  cafe(560, 1000, 2, 26, 3);
  cafe(220, 1120, 1, null, 45);
  at('critter', 820, 900, { pi: 13 });
  at('critter', 760, 1140, { pi: 38, flip: true });
  at('trashBin', 890, 1150, { pi: 1 });

  // ------------------------------------------------------------ meeting room
  [2560, 2680, 2800, 2920, 3040].forEach((x, i) => at('officeChair', x, 868, { pi: i + 2 }));
  [[2560, 7], [2680, 18], [2920, 35], [3040, 46]].forEach(([x, pi]) => at('critterSit', x, 872, { pi }));
  const mt = at('tableE', 2800, 960, { pi: 0 });
  on(mt, 'laptopBack', -205, -100, { pi: 0 });
  on(mt, 'laptopBack', -70, -104, { pi: 2 });
  on(mt, 'laptopBack', 205, -100, { pi: 3 });
  at('officeChair', 2660, 1040, { pi: 0 });
  at('officeChair', 2940, 1040, { pi: 4 });
  at('critterWave', 2420, 960, { pi: 22, flip: true });
  at('plant', 3160, 1110, { pi: 4 });
  at('floorLamp', 2360, 1150, { pi: 1 });
  at('sofa', 2900, 1190, { pi: 2, k: 0.9 });
  at('critterSit', 2840, 1195, { pi: 27 });
  at('critterSit', 2990, 1195, { pi: 52, flip: true });
  at('coffeeTableE', 2620, 1210, { pi: 1, k: 0.9 });
  at('critter', 2500, 1180, { pi: 41 });

  // ------------------------------------------------------------ desk stations
  const lr = mulberry32(42);
  let sid = 0;
  const station = (x, y, worker, flip) => {
    const s = D(y), i = sid++;
    at('panel', x, y - 98 * s, { pi: i, seed: 100 + i });
    const cx = x + (flip ? 28 : -28) * s;
    at('officeChair', cx, y - 54 * s, { pi: i });
    if (worker) at(lr() < 0.15 ? 'critterWave' : 'critterSit', cx, y - 50 * s, { pi: i * 7 + 5, flip: lr() < 0.5 });
    const d = at('deskE', x, y, { pi: i, flip });
    const mx = flip ? -44 : 44;
    if (i % 3 === 2) on(d, 'laptopBack', mx, -98, { pi: i });
    else on(d, 'monitorBack', mx, -96);
    if (i % 4 === 1) on(d, 'deskLamp', -mx * 1.5, -108, { pi: i, k: 0.9, flip });
    return d;
  };
  const GAP_PROPS = ['plant', 'filingCabinet', 'plant', 'waterCooler', 'trashBin', 'plant', 'floorLamp', 'coatRack'];
  // A row of two-desk pods between xa and xb, with something standing in each gap.
  const row = (xa, xb, y) => {
    const s = D(y), dw = 176 * s, gap = 70 * s + lr() * 50 * s;
    let x = xa + dw / 2;
    while (x + dw * 1.5 < xb) {
      station(x, y, lr() < 0.78, false);
      station(x + dw, y, lr() < 0.78, true);
      const gx = x + dw * 1.5 + gap / 2;
      if (gx < xb - 30) at(GAP_PROPS[Math.floor(lr() * GAP_PROPS.length)], gx, y + 6 * s, { pi: Math.floor(lr() * 5), seed: Math.floor(lr() * 999) });
      x += dw * 2 + gap;
    }
  };
  row(1010, 2290, 850);
  row(960, 2300, 1140);
  row(30, 3190, 1440);
  row(80, 3190, 1745);
  row(1060, 2230, 2060);

  // ------------------------------------------------------------ lounge
  at('bookshelf', 70, 2010, { pi: 1, seed: 5 });
  at('bookshelf', 180, 2010, { pi: 0, seed: 6 });
  at('rugE', 560, 2420, { pi: 0, z: 2000 });
  at('sofa', 560, 2160, { pi: 0 });
  at('critterSit', 470, 2166, { pi: 15 });
  at('critterSit', 650, 2166, { pi: 50 });
  at('coffeeTableE', 560, 2320, { pi: 0 });
  at('floorLamp', 860, 2150, { pi: 0 });
  at('critterSit', 170, 2350, { pi: 31, z: 2359 });
  at('beanBag', 170, 2360, { pi: 1 });
  at('plant', 960, 2300, { pi: 3 });
  at('plant', 30, 2500, { pi: 0, k: 1.5 });

  // ------------------------------------------------------------ middle front
  at('rugRect', 1640, 2440, { pi: 0, z: 2200 });
  at('pupper', 1560, 2350, { pi: 0 });
  at('critter', 1300, 2300, { pi: 20 });
  at('critterWave', 1990, 2330, { pi: 44, flip: true });
  at('plant', 1120, 2520, { pi: 2, k: 1.4 });
  at('coatRack', 2190, 2290);

  // ------------------------------------------------------------ copy & storage corner
  at('copier', 2420, 2010);
  at('filingCabinet', 2565, 1990, { pi: 0 });
  const fc2 = at('filingCabinet', 2622, 1990, { pi: 3 });
  on(fc2, 'printer', 0, -132);
  const shelf = at('metalShelf', 3080, 1990);
  on(shelf, 'box', -40, -10, { pi: 0 });
  on(shelf, 'box', 32, -10, { pi: 2 });
  on(shelf, 'box', -30, -70, { pi: 1 });
  on(shelf, 'box', 40, -130, { pi: 0 });
  on(shelf, 'box', -45, -196, { pi: 2 });
  const b1 = at('box', 2820, 2080, { pi: 0 });
  const b2 = on(b1, 'box', 4, -42, { pi: 1 });
  on(b2, 'box', -6, -42, { pi: 2, k: 0.9 });
  at('box', 2890, 2100, { pi: 2 });
  at('critterWave', 2720, 2160, { pi: 33 });
  at('box', 3060, 2380, { pi: 1, k: 1.2 });
  at('box', 3140, 2400, { pi: 0, k: 1.2 });
  at('critter', 2960, 2270, { pi: 8, flip: true });
  at('plant', 3190, 2520, { pi: 1, k: 1.5 });

  // ------------------------------------------------------------ fill the gaps, then hide things
  sc.scatter(seed ^ 0x5bd1e995, { decoys: CLUTTER, count: 140, depthScale: D, floorOnly: true, minVis: 0.55 });
  sc.scatter(seed, { targets: officeLevel.targets, perType: officeLevel.perType, decoys: DECOYS, count: 420, depthScale: D });

  // picture frame
  sc.custom([0, 0, W, H], (c) => { rect(c, 0, 0, W, H, null, 8); }, 1e9);
  return sc.finish();
}
