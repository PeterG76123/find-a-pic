// Level 1: Busy Office.
// A 30 m x 30 m office floor seen from above at an angle (isometric style). The camera
// looks at the back corner, where two full-height outside walls meet (lifts, windows,
// kitchen cupboards). Inside walls are drawn cut away at waist height, like a doll's
// house, so you can see into every room.
//
// World axes: x runs down-right from the back corner, z runs down-left, y is up. Units: cm.
import { World, pictureFor } from '../world.js';
import { C, DECOYS, pick, rr, tint, mulberry32 } from '../kit.js';

const L = 3000, WALL_H = 290;
const PIC = pictureFor(L, WALL_H);

const FLOOR_CLUTTER = ['box', 'bin', 'paperBall', 'box', 'paperReams', 'plantPot'];

export const officeLevel = {
  id: 'office3',
  name: 'Busy Office',
  blurb: 'A whole office floor: lifts, kitchen, meeting room, desks and a lounge.',
  targets: ['stapler', 'pen', 'keyboard', 'scissors', 'mug'],
  perType: 20,
  build,
};

function build(gl, seed) {
  const w = new World(gl, seed, PIC);
  const lay = mulberry32(seed ^ 0x2545f491); // layout details (which desk gets what)
  const P = Math.PI;
  const corridor = (x0, z0, x1, z1) => w.floor(x0, z0, x1, z1, C.greyL, { tile: 50, col2: tint(C.greyL, 0.45) });

  // ------------------------------------------------------------ floors
  w.floor(0, 0, 800, 800, C.cream, { tile: 60, col2: C.greyL }); // lift lobby
  corridor(800, 0, 1000, L);
  corridor(1000, 800, L, 1000);
  corridor(0, 800, 800, 1000);
  corridor(2000, 0, 2200, 800);
  corridor(2000, 1000, 2200, L);
  corridor(1000, 2000, 2000, 2200);
  corridor(0, 2000, 800, 2200);
  corridor(2200, 2000, L, 2200);
  w.floor(1000, 0, 2000, 800, C.paper, { tile: 40, col2: C.peach }); // kitchen
  w.floor(2200, 0, L, 800, C.mint, { tile: 100, col2: tint(C.mint, -0.06) }); // meeting room
  w.floor(0, 1000, 800, 2000, C.woodL, { tile: 50, col2: tint(C.woodL, -0.08) }); // manager
  w.floor(1000, 1000, 2000, 2000, C.sky, { tile: 100, col2: tint(C.sky, -0.07) }); // open plan
  w.floor(2200, 1000, L, 2000, C.lilac, { tile: 100, col2: tint(C.lilac, -0.07) }); // open plan 2
  w.floor(0, 2200, 800, L, C.greyL, { tile: 100, col2: tint(C.slate, 0.55) }); // copy room
  w.floor(1000, 2200, 2000, L, C.peach, { tile: 100, col2: tint(C.peach, -0.06) }); // lounge
  w.floor(2200, 2200, L, L, C.butter, { tile: 100, col2: tint(C.butter, -0.06) });

  // ------------------------------------------------------------ outside walls (full height)
  const BW = L + 16, xc = BW / 2 - 16;
  // Wall along x at z = 0 (faces +z). Windows given in world x.
  w.put('backWall', xc, 0, 0, 0, {
    w: BW, h: WALL_H, col: C.cream, force: true, kind: 'sill',
    windows: [[1300, 1470], [2240, 2420], [2700, 2960], [2040, 2160]].map(([a, b]) => [a - xc, b - xc]),
  });
  // Wall along z at x = 0 (faces +x). Its local x runs toward -z.
  w.put('backWall', 0, 0, xc, P / 2, {
    w: BW, h: WALL_H, col: tint(C.cream, -0.03), force: true, kind: 'sill',
    windows: [[1060, 1300], [1420, 1660], [1780, 1960], [2260, 2500]].map(([a, b]) => [xc - b, xc - a]),
  });
  const onWallZ = (name, x, y, o = {}) => w.put(name, x, y, 0, 0, { force: true, ...o }); // on the x-running wall
  const onWallX = (name, z, y, o = {}) => w.put(name, 0, y, z, P / 2, { force: true, ...o }); // on the z-running wall

  // Lift lobby: two lifts on each wall
  onWallZ('lift', 190, 0, { up: true }); onWallZ('lift', 500, 0);
  onWallX('lift', 500, 0, { up: true }); onWallX('lift', 190, 0);
  onWallZ('clock', 680, 245); onWallX('exitSign', 700, 240);
  onWallX('exitSign', 900, 240); onWallZ('poster', 900, 120, { w: 70, h: 95 });
  onWallZ('painting', 345, 240, { w: 70, h: 40 }); onWallX('painting', 345, 240, { w: 70, h: 40 });

  // Kitchen wall: cupboards over the counter, window over the sink
  onWallZ('upperCab', 1160, 150, { w: 250, cab: C.white, kind: 'upperCab' });
  onWallZ('upperCab', 1610, 150, { w: 250, cab: C.white, kind: 'upperCab' });
  onWallZ('clock', 1880, 235);
  onWallZ('noticeBoard', 1880, 110, { w: 120, h: 85 });

  // Meeting room wall
  onWallZ('wallBoard', 2580, 100, { w: 200, kind: 'boardLedge' });

  // Manager's office and copy room walls
  onWallX('painting', 1360, 120, { w: 90, h: 60 });
  onWallX('wallShelf', 1720, 190, { w: 110 });
  onWallX('clock', 1990, 235);
  onWallX('noticeBoard', 2120, 110, { w: 120, h: 80 });
  onWallX('poster', 2600, 120, { w: 60, h: 80 });
  onWallX('wallShelf', 2620, 215, { w: 120 });
  onWallZ('wallShelf', 1890, 215, { w: 110 });

  // ------------------------------------------------------------ inside walls (cut away)
  const wallCol = C.white;
  w.wall('z', 0, 800, 1000, { doors: [[540, 660]], col: wallCol }); // kitchen west
  w.wall('x', 1000, 2000, 800, { doors: [[1430, 1550]], col: wallCol }); // kitchen south
  w.wall('z', 0, 800, 2000, { doors: [[540, 660]], col: wallCol }); // kitchen east
  w.wall('z', 0, 800, 2200, { doors: [[560, 680]], glass: true }); // meeting west
  w.wall('x', 2200, L, 800, { doors: [[2320, 2440]], glass: true }); // meeting south
  w.wall('x', 0, 800, 1000, { doors: [[430, 550]], col: wallCol }); // manager north
  w.wall('z', 1000, 2000, 800, { doors: [[1720, 1840]], col: wallCol }); // manager east
  w.wall('x', 0, 800, 2000, { col: wallCol }); // manager south
  w.wall('x', 0, 800, 2200, { doors: [[560, 680]], col: wallCol }); // copy room north
  w.wall('z', 2200, L, 800, { doors: [[2380, 2500]], col: wallCol }); // copy room east

  // ------------------------------------------------------------ lift lobby
  w.put('rug', 420, 0, 650, 0, { w: 300, d: 140, col: C.rose, noSolid: true });
  w.put('receptionDesk', 420, 0, 470, 0, { kind: 'reception' });
  w.put('officeChair', 360, 0, 380, P, {});
  if (lay() < 0.9) w.put('critterSit', 360, 0, 380, P);
  w.put('monitor', 330, 114, 450, P);
  w.put('plantBig', 60, 0, 720, 0, { kind: 0 });
  w.put('plantBig', 720, 0, 60, 0, { kind: 1 });
  w.put('bench', 70, 0, 560, P / 2);
  w.put('critter', 660, 0, 300, 0.6);
  w.put('critterWave', 250, 0, 700, 0.3);
  w.put('umbrellaStand', 750, 0, 740, 0);

  // ------------------------------------------------------------ kitchen
  w.put('counter', 1270, 0, 33, 0, { w: 500, sinkAt: 115, cab: C.teal });
  w.put('counter', 1640, 0, 33, 0, { w: 220, cab: C.teal });
  w.put('fridge', 1800, 0, 36, 0, { kind: 'fridge' });
  w.put('microwave', 1090, 92, 30, 0);
  w.put('coffeeMachine', 1190, 92, 26, 0);
  w.put('kettle', 1560, 92, 22, 0);
  w.put('toaster', 1660, 92, 28, 0);
  w.put('fruitBowl', 1712, 92, 20, 0);
  w.put('vending', 1046, 0, 300, P / 2, { kind: 'vending' });
  w.put('waterCooler', 1030, 0, 440, P / 2);
  w.put('recycleBins', 1100, 0, 745, P);
  w.put('bin', 1230, 0, 760, 0);
  for (const [tx, tz] of [[1300, 430], [1690, 450]]) {
    w.put('roundTable', tx, 0, tz, 0, { kind: 'roundTable' });
    const seats = [[0, -80, 0], [80, 0, -P / 2], [0, 80, P], [-80, 0, P / 2]];
    for (const [dx, dz, r] of seats) {
      if (lay() < 0.15) continue;
      w.put('chair', tx + dx, 0, tz + dz, r, { col: pick(lay, [C.red, C.yellow, C.teal, C.orange]) });
      if (lay() < 0.4) w.put('critterSit', tx + dx, 0, tz + dz, r);
    }
  }
  w.put('critter', 1470, 0, 160, P * 0.95);
  w.put('critterWave', 1850, 0, 640, -0.4);

  // ------------------------------------------------------------ meeting room
  w.put('table', 2600, 0, 390, 0, { w: 320, d: 120, kind: 'table' });
  for (const x of [2490, 2600, 2710]) {
    for (const [z, r] of [[290, 0], [490, P]]) {
      w.put('chair', x, 0, z, r, { col: C.blue, leg: C.greyD });
      if (lay() < 0.55) w.put('critterSit', x, 0, z, r);
    }
  }
  w.put('chair', 2400, 0, 390, P / 2, { col: C.blue });
  w.put('critterSit', 2400, 0, 390, P / 2);
  w.put('laptop', 2490, 75, 360, 0); w.put('laptop', 2710, 75, 420, P);
  w.put('plantBig', 2260, 0, 80, 0, { kind: 2 });
  w.put('filing', 2960, 0, 600, -P / 2, { n: 2 });
  w.put('critterWave', 2300, 0, 700, 0.5);

  // ------------------------------------------------------------ manager's office
  w.put('rug', 420, 0, 1500, 0, { w: 420, d: 340, col: C.lilac, noSolid: true });
  w.put('desk', 380, 0, 1480, -P / 2, { w: 180, d: 85, top: C.woodD, frame: C.wood, kind: 'desk' });
  w.put('officeChair', 300, 0, 1480, P / 2, { col: C.dark });
  w.put('critterSit', 300, 0, 1480, P / 2);
  w.put('monitor', 410, 75, 1480, -P / 2);
  w.put('deskLamp', 410, 75, 1400, -P / 2);
  w.put('deskPhone', 400, 75, 1560, -P / 2);
  w.put('chair', 510, 0, 1420, -P / 2, { col: C.red }); w.put('chair', 510, 0, 1550, -P / 2, { col: C.red });
  w.put('bookshelf', 18, 0, 1130, P / 2, { kind: 'bookshelf' });
  w.put('bookshelf', 18, 0, 1230, P / 2, { kind: 'bookshelf' });
  w.put('filing', 32, 0, 1820, P / 2, { n: 3 });
  w.put('filing', 32, 0, 1870, P / 2, { n: 2 });
  w.put('plantBig', 80, 0, 1940, 0, { kind: 1 });
  w.put('sofa', 640, 0, 1150, P, { w: 170, kind: 'sofa' });
  w.put('coffeeTable', 640, 0, 1280, 0, { w: 100, d: 55, kind: 'coffeeTable' });
  w.put('critterSit', 600, 0, 1150, P);

  // ------------------------------------------------------------ copy room
  w.put('copier', 560, 0, 2280, 0, { kind: 'copier' });
  w.put('filing', 300, 0, 2260, 0, { n: 3 });
  w.put('printer', 300, 106, 2262, 0, { kind: 'printer' });
  w.put('metalShelf', 760, 0, 2560, -P / 2, { kind: 'shelf' });
  w.put('shredder', 420, 0, 2460, 0);
  w.put('box', 650, 0, 2700, 0.1);
  w.put('paperReams', 520, 0, 2560, 0.2);
  w.put('critter', 620, 0, 2420, P * 0.8);

  // ------------------------------------------------------------ corridors
  w.put('plantBig', 960, 0, 960, 0, {});
  w.put('waterCooler', 880, 0, 1150, P / 2);
  w.put('fireExt', 975, 0, 1950, 0);
  w.put('bench', 960, 0, 1450, -P / 2);
  w.put('coatRack', 880, 0, 2100, 0);
  w.put('plantBig', 2100, 0, 960, 0, { kind: 2 });
  w.put('vending', 2046, 0, 1250, P / 2, { kind: 'vending' });
  w.put('recycleBins', 1350, 0, 930, P);
  w.put('filing', 2140, 0, 1700, -P / 2, { n: 3 });
  w.put('printer', 2140, 106, 1700, -P / 2, { kind: 'printer' });
  w.put('plantBig', 2100, 0, 2100, 0, { kind: 0 });
  w.put('fireExt', 1980, 0, 760, 0);
  w.put('critter', 900, 0, 1700, 0.3);
  w.put('critterWave', 1650, 0, 900, 1.1);
  w.put('critter', 2100, 0, 1450, -0.2);
  w.put('critter', 1400, 0, 2100, 0.7);
  w.put('pupper', 1150, 0, 2090, 0.4);
  w.put('critter', 900, 0, 2600, 1.2);
  w.put('umbrellaStand', 2150, 0, 860, 0);
  w.put('bin', 960, 0, 1250, 0);
  w.put('bin', 1800, 0, 2150, 0);

  // ------------------------------------------------------------ open-plan desks
  const at3 = ([x, z], y) => [x, y, z];
  const station = (x, z, rot) => {
    const c = Math.cos(rot), s = Math.sin(rot);
    const at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    const d = w.put('desk', x, 0, z, rot, { kind: 'desk', top: pick(lay, [C.woodL, C.white, C.woodL]), frame: C.greyL, flipPed: lay() < 0.5 });
    const chairRot = rot + P + rr(lay, -0.35, 0.35);
    if (lay() < 0.92) {
      const [cx, cz] = at(rr(lay, -15, 15), 66);
      w.put('officeChair', cx, 0, cz, chairRot, {});
      if (lay() < 0.55) w.put(lay() < 0.12 ? 'critterWave' : 'critterSit', cx, 0, cz, chairRot);
    }
    if (!d) return;
    const kind = lay();
    if (kind < 0.72) {
      const mx = rr(lay, -25, 25);
      w.put('monitor', ...at3(at(mx, -24), 75), rot + rr(lay, -0.15, 0.15));
      const [kx, kz] = at(mx + rr(lay, -5, 5), 12);
      w.slot('kb', kx, 75, kz, rot);
      if (kind < 0.12) w.put('monitor', ...at3(at(mx > 0 ? mx - 58 : mx + 58, -22), 75), rot + (mx > 0 ? 0.3 : -0.3));
    } else {
      w.put('laptop', ...at3(at(rr(lay, -20, 20), -2), 75), rot + rr(lay, -0.3, 0.3));
    }
    if (lay() < 0.4) w.put('deskLamp', ...at3(at(-58, -22), 75), rot + rr(lay, -0.5, 0.2));
    else if (lay() < 0.5) w.put('plantPot', ...at3(at(-60, -24), 75), 0);
    if (lay() < 0.35) w.put('deskPhone', ...at3(at(58, -20), 75), rot - 0.2);
    else if (lay() < 0.4) w.put('photoFrame', ...at3(at(58, -24), 75), rot - 0.3);
    if (lay() < 0.4) w.put('paperStack', ...at3(at(52, 16), 75), rot + rr(lay, -0.3, 0.3));
    else if (lay() < 0.2) w.put('inTray', ...at3(at(-52, 10), 75), rot);
  };
  const pod = (px, pz) => {
    w.put('panel', px, 75, pz, 0, { w: 300, h: 45, kind: 'panel' });
    for (const dx of [-76, 76]) {
      station(px + dx, pz - 40.5, P);
      station(px + dx, pz + 40.5, 0);
    }
  };
  for (const pz of [1170, 1500, 1830]) for (const px of [1170, 1500, 1830]) pod(px, pz);
  for (const pz of [1170, 1500, 1830]) for (const px of [2400, 2730]) pod(px, pz);

  w.put('whiteboard', 2560, 0, 1030, 0, { kind: 'board' });
  w.put('filing', 1040, 0, 1335, P / 2, { n: 3 });
  w.put('filing', 1040, 0, 1665, P / 2, { n: 2 });
  w.put('printer', 1040, 72, 1665, P / 2, { kind: 'printer' });

  // ------------------------------------------------------------ lounge
  w.put('rug', 1450, 0, 2500, 0, { w: 520, d: 420, col: C.mint, round: true, noSolid: true });
  w.put('sofa', 1450, 0, 2290, 0, { w: 200, col: C.orange, kind: 'sofa' });
  w.put('sofa', 1220, 0, 2520, P / 2, { w: 160, col: C.teal, kind: 'sofa' });
  w.put('armchair', 1700, 0, 2480, -P / 2, { col: C.purple, kind: 'sofa' });
  w.put('coffeeTable', 1450, 0, 2480, 0, { w: 130, d: 70, kind: 'coffeeTable' });
  w.put('critterSit', 1400, 0, 2290, 0);
  w.put('critterSit', 1220, 0, 2560, P / 2);
  w.put('beanBag', 1820, 0, 2300, 0);
  w.put('critter', 1830, 0, 2370, -0.6);
  w.put('foosball', 1150, 0, 2860, 0);
  w.put('critter', 1150, 0, 2760, 0.2);
  w.put('tv', 1060, 0, 2350, P / 2, { kind: 'tvStand' });
  w.put('floorLamp', 1060, 0, 2230, 0);
  w.put('bookshelf', 1980, 0, 2450, -P / 2, { kind: 'bookshelf', w: 100 });
  w.put('plantBig', 1940, 0, 2240, 0, { kind: 2 });
  w.put('bin', 1700, 0, 2700, 0);

  // bottom-right corner
  w.put('beanBag', 2400, 0, 2350, 0.5);
  w.put('plantBig', 2280, 0, 2280, 0, {});
  w.put('table', 2600, 0, 2450, P / 2, { w: 200, d: 90, kind: 'table' });

  // ------------------------------------------------------------ clutter
  w.scatter(FLOOR_CLUTTER, 40, { floorOnly: true });
  w.scatter(DECOYS, 380, { floorW: 0.25 });
  w.flush();

  w.placeTargets(officeLevel.targets, officeLevel.perType, {
    keyboard: { slot: 'kb', slotChance: 0.7, kinds: { desk: 3, table: 1, filing: 1, box: 0.6, floor: 0.25, bookshelf: 0.5, sofa: 0.4, coffeeTable: 1, wallTop: 0.05, '*': 0.3 } },
    mug: { kinds: { desk: 2, counter: 3, roundTable: 2, table: 2, coffeeTable: 2, sill: 1, filing: 1, floor: 0.15, wallTop: 0.15, '*': 0.6 } },
    stapler: { kinds: { desk: 3, filing: 2, copier: 2, printer: 1.5, bookshelf: 1, reception: 2, floor: 0.25, wallTop: 0.15, '*': 0.6 } },
    pen: { kinds: { desk: 3, reception: 2, floor: 0.4, wallTop: 0.2, '*': 1 } },
    scissors: { kinds: { desk: 2, counter: 1.5, copier: 1.5, reception: 1.5, floor: 0.3, wallTop: 0.15, '*': 0.8 } },
  }, 0.5);

  return {
    world: w, pic: PIC,
    W: PIC.u1 - PIC.u0, H: PIC.v1 - PIC.v0,
    targets: w.targets,
  };
}
