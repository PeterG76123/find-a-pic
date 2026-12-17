// Level 4: School.
// An L-shaped school building wrapped round a big outdoor playground (the front of the
// picture is outside): classrooms in a row along each back wall, a covered verandah along
// their inner side, the canteen in the corner. Rooms: art room, a classroom and the science
// lab along one wall; the library, another classroom and the music room along the other.
// Outside: a basketball court, climbing frame and slide, swings, a sandpit, hopscotch,
// a grass field with goals, picnic tables, garden beds, trees and the flagpole.
import { World, pictureFor } from '../world.js';
import { C, TARGET_INFO, pick, rr, tint, mulberry32 } from '../kit.js';
import '../kit-decor.js';
import '../kit-furn.js';
import '../kit-groups.js';
import '../kit-critters.js';
import '../kit-xmas.js';
import { SC } from '../kit-school.js';
import '../kit-shop.js';

const SETS = [['apple', 20], ['lunchbox', 20], ['soccerBall', 20], ['globeDesk', 20], ['trophyStar', 20], ['paintPot', 15], ['alarmClock', 12], ['microscope', 10]];
const TYPES = SETS.map((s) => s[0]);
const notTarget = (list) => list.filter((n) => !TYPES.includes(n));
TARGET_INFO.apple = { label: 'Apples', icon: { rot: 0.4 } };
TARGET_INFO.lunchbox = { label: 'Lunchboxes', icon: { rot: 0.5 } };
TARGET_INFO.globeDesk = { label: 'Globes', icon: { rot: 0.785 } };
TARGET_INFO.trophyStar = { label: 'Trophies', icon: { rot: 0.785 } };
TARGET_INFO.paintPot = { label: 'Paint pots', icon: { rot: 0.4 } };
TARGET_INFO.alarmClock = { label: 'Alarm clocks', icon: { rot: 0.785 } };

const L = 3000, WALL_H = 290;
const PIC = pictureFor(L, WALL_H);
const P = Math.PI;
const D = 760, V = 900; // room depth, and where the verandah ends (the playground starts)

// ---------------------------------------------------------------- what goes where
const PUPIL = notTarget(['exerciseBook', 'exerciseBook', 'pencilCase', 'crayonBox', 'pencilPot', 'drawingPaper', 'book', 'eraser', 'milkCartonSmall']);
const TEACHER = notTarget(['book', 'exerciseBook', 'pencilPot', 'notepad', 'inTray', 'vaseFlowers', 'photoFrame', 'mug', 'stickies']);
const LUNCH = notTarget(['foodTray', 'foodTray', 'milkCartonSmall', 'sandwich', 'banana', 'cupcake']);
const ART = notTarget(['drawingPaper', 'drawingPaper', 'crayonBox', 'pencilPot', 'exerciseBook']);
const LAB = notTarget(['beaker', 'beaker', 'flask', 'flask', 'notepad', 'book']);
const LIBRARY = notTarget(['book', 'book', 'exerciseBook', 'magazines', 'pencilCase']);
const SILL = notTarget(['smallPlant', 'cactus', 'succulent', 'book', 'pencilPot']);
const CUBBY = notTarget(['book', 'exerciseBook', 'pencilCase', 'smallPlant']);
const PICNIC = notTarget(['sandwich', 'foodTray', 'milkCartonSmall', 'banana']);

const kids = (n) => [['kid', 2, { jitter: P, max: n }], ['kidWave', 0.7, { jitter: P, max: 2 }], ['kidCarry', 0.6, { jitter: P, max: 1 }],
  ['kidUse_apple', 0.4, { face: 0.75, max: 1 }], ['kidUse_soccerBall', 0.35, { face: 0.75, max: 1 }], ['kidUse_lunchbox', 0.35, { face: 0.75, max: 1 }], ['kidUse_trophyStar', 0.2, { face: 0.75, max: 1 }]];
const LITTER = notTarget(['paperPlane', 'paperPlane', 'crayon', 'crayon', 'pencilShavings', 'droppedPaper', 'stickyNote', 'paperBall']);
const YARD_LITTER = notTarget(['leafLitter', 'leafLitter', 'chipPacket', 'paperPlane', 'receipt']);
const ZONE_FILL = {
  room: [...kids(3), ['critter', 0.4, { jitter: P, max: 1 }], ['cubbies', 0.8, { wall: 1, max: 1, o: { w: 160 } }], ['plantBig', 0.4, { max: 1 }], ['bin', 0.4, { max: 1 }],
    ['bookshelf', 0.5, { wall: 1, max: 1, kind: 'bookshelf', o: { w: 90 } }], ['beanBag', 0.3, { max: 1, jitter: P }]],
  verandah: [...kids(3), ['cubbies', 1.2, { wall: 1, max: 2, o: { w: 200 } }], ['bench', 0.8, { wall: 1, max: 1, kind: 'bench' }], ['drinkFountain', 0.4, { max: 1 }],
    ['lostProperty', 0.4, { max: 1 }], ['bin', 0.4, { max: 1 }], ['lockers', 0.6, { wall: 1, max: 1, o: { n: 3 }, kind: 'lockers' }]],
  playground: [...kids(10), ['skippingKids', 0.6, { max: 1 }], ['bench', 0.6, { max: 2, kind: 'bench', jitter: 0.3 }], ['drinkFountain', 0.3, { max: 1 }], ['picnicTable', 1, { max: 2, jitter: 0.3 }], ['schoolTree', 0.8, { max: 1 }], ['gardenBed', 0.5, { max: 1 }], ['bin', 0.3, { max: 1 }],
    ['critter', 0.5, { jitter: P, max: 1 }]],
};
const CAPS = { kidUse_apple: 4, kidUse_soccerBall: 4, kidUse_lunchbox: 4, kidUse_trophyStar: 2, skippingKids: 1, kid: 90, kidWave: 20, kidCarry: 10, cubbies: 8, bench: 6, drinkFountain: 2, lostProperty: 2, picnicTable: 8, schoolTree: 6, gardenBed: 3, bookshelf: 6, beanBag: 4, plantBig: 4, lockers: 3, bin: 6 };

export const schoolLevel = {
  id: 'school',
  version: 7,
  name: 'School',
  blurb: 'Classrooms, the art room, science lab, library, music room, canteen and a big playground.',
  targets: TYPES,
  perType: Object.fromEntries(SETS),
  active: 3,
  stars: [25 * 60, 45 * 60],
  sky: 0xc9e6f8,
  build,
};

function build(gl, seed) {
  const w = new World(gl, seed, PIC);
  const lay = mulberry32(seed ^ 0x5c4001);

  // ------------------------------------------------------------ floors
  const room = (x0, z0, x1, z1, c, c2, tile = 50) => w.floor(x0, z0, x1, z1, c, { tile, col2: c2, topW: 0.03, kind: 'schoolFloor' });
  room(0, 0, V, V, C.sky, tint(C.sky, -0.07)); // canteen
  room(V, 0, 1500, D, C.cream, tint(C.cream, -0.07)); // art room
  room(1500, 0, 2150, D, C.lilac, tint(C.lilac, -0.06), 100); // classroom
  room(2150, 0, L, D, C.greyL, tint(C.greyL, -0.08)); // science lab
  room(0, V, D, 1500, C.mint, tint(C.mint, -0.06), 100); // library
  room(0, 1500, D, 2150, C.peach, tint(C.peach, -0.06), 100); // classroom
  room(0, 2150, D, L, C.butter, tint(C.butter, -0.06), 100); // music room
  w.floor(V, D, L, V, C.greyL, { tile: 60, col2: tint(C.greyL, -0.06), topW: 0 }); // verandahs
  w.floor(D, V, V, L, C.greyL, { tile: 60, col2: tint(C.greyL, -0.06), topW: 0 });
  w.floor(V, V, L, L, '#b9bcc2', { tile: 0, topW: 0.03, kind: 'yard' }); // asphalt playground
  w.floor(2000, 1500, L, L, SC.grass, { tile: 120, col2: SC.grassD, topW: 0.05, kind: 'grass', lift: 0.4 }); // the field
  w.floor(1050, 1800, 1900, 2600, SC.mulch, { tile: 0, topW: 0.05, kind: 'mulch', lift: 0.4 }); // under the play equipment

  // ------------------------------------------------------------ outside walls
  const BW = L + 16, xc = BW / 2 - 16, wallCol = '#f4e3c3';
  w.put('backWall', xc, 0, 0, 0, { w: BW, h: WALL_H, col: wallCol, force: true, kind: 'sill',
    windows: [[150, 330], [560, 740], [1080, 1250], [1350, 1520], [1720, 1880], [2100, 2240], [2480, 2650], [2780, 2940]].map(([a, b]) => [a - xc, b - xc]) });
  w.put('backWall', 0, 0, xc, P / 2, { w: BW, h: WALL_H, col: tint(wallCol, -0.04), force: true, kind: 'sill',
    windows: [[1080, 1250], [1380, 1540], [1700, 1860], [2080, 2240], [2450, 2620]].map(([a, b]) => [xc - b, xc - a]) });
  const onWallZ = (name, x, y, o = {}) => w.put(name, x, y, 0, 0, { force: true, ...o });
  const onWallX = (name, z, y, o = {}) => w.put(name, 0, y, z, P / 2, { force: true, ...o });

  // ------------------------------------------------------------ inside walls (cut away): each room opens on to the verandah
  const iw = '#fdf8ec';
  const door = (ax, at, a0, a1) => (ax === 'x' ? w.keepClear(a0, at - 70, a1, at + 70) : w.keepClear(at - 70, a0, at + 70, a1));
  for (const [x0, x1] of [[V, 1500], [1500, 2150], [2150, L]]) { w.wall('x', x0, x1, D, { doors: [[x0 + 80, x0 + 200]], col: iw }); door('x', D, x0 + 80, x0 + 200); }
  for (const [z0, z1] of [[V, 1500], [1500, 2150], [2150, L]]) { w.wall('z', z0, z1, D, { doors: [[z0 + 80, z0 + 200]], col: iw }); door('z', D, z0 + 80, z0 + 200); }
  for (const x of [1500, 2150]) w.wall('z', 0, D, x, { col: iw });
  for (const z of [1500, 2150]) w.wall('x', 0, D, z, { col: iw });
  w.wall('z', 0, D - 150, V, { col: iw }); w.wall('x', 0, D - 150, V, { col: iw }); // canteen, open at the corner
  // verandah roof posts
  for (let x = V + 100; x < L; x += 300) w.put('lampPost', x, 0, V - 10, 0);
  for (let z = V + 100; z < L; z += 300) w.put('lampPost', V - 10, 0, z, 0);

  // ------------------------------------------------------------ canteen (corner)
  w.put('servery', 420, 0, 60, 0, { w: 300, kind: 'servery' });
  w.put('critterStaff', 380, 0, 20, 0); w.put('critterStaff', 500, 0, 20, 0);
  onWallZ('menuBoard', 680, 200); onWallX('alphabet', 420, 230, { w: 360 }); onWallZ('wallClockSchool', 140, 220);
  for (const [x, z] of [[300, 330], [300, 580], [620, 580]]) {
    w.put('lunchTable', x, 0, z, 0, { w: 240, kind: 'lunchTable' });
    for (const s of [-1, 1]) for (const dx of [-80, 0, 80]) if (lay() < 0.5) w.put(lay() < 0.3 ? 'kidSitUse_' + pick(lay, ['apple', 'lunchbox']) : 'kidSit', x + dx, 0, z + s * 58 + s * 4, s > 0 ? P : 0);
  }

  // ------------------------------------------------------------ art room
  onWallZ('kidsArt', 1180, 120, { w: 300 }); onWallZ('alphabet', 1200, 240, { w: 520 });
  w.put('counter', 1380, 0, 33, 0, { w: 200, sinkAt: 50, cab: C.yellow, top: C.white, kind: 'artSink' });
  for (const [x, z] of [[1080, 300], [1330, 360], [1100, 580]]) {
    w.put('artTable', x, 0, z, 0, { kind: 'artTable' });
    for (const [dx, dz, r] of [[-45, -75, 0], [45, -75, 0], [-45, 75, P], [45, 75, P]]) if (lay() < 0.55) { w.put('stool', x + dx, 0, z + dz, 0); w.put('kidSit', x + dx, 0, z + dz, r); }
  }
  w.put('easelArt', 1400, 0, 620, -0.6);

  // ------------------------------------------------------------ classroom along the back wall (pupils face the board)
  onWallZ('chalkboard', 1850, 110, { w: 300 }); onWallZ('wallClockSchool', 1600, 230); onWallZ('bagHooks', 2060, 120, { n: 4 });
  w.put('table', 1560, 0, 690, 0, { w: 100, d: 60, col: C.woodL, kind: 'sideTable' }); w.put('petCage', 1560, 75, 690, 0); onWallZ('alphabet', 1850, 240, { w: 560 });
  w.put('teacherDesk', 1640, 0, 140, 0, { kind: 'teacherDesk' });
  w.put('critter', 1900, 0, 90, 0);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
    const x = 1620 + c * 140, z = 300 + r * 115;
    w.put('pupilDesk', x, 0, z, P, { kind: 'pupilDesk' });
    if (lay() < 0.7) w.put(lay() < 0.12 ? 'kidSitUse_apple' : 'kidSit', x, 0, z + 40, P);
  }

  // ------------------------------------------------------------ science lab
  onWallZ('solarPoster', 2300, 150); onWallZ('chalkboard', 2560, 110, { w: 260 });
  for (const z of [330, 560]) for (const x of [2300, 2540]) {
    w.put('labBench', x, 0, z, 0, { kind: 'labBench' });
    for (const dx of [-50, 50]) if (lay() < 0.6) { w.put('stool', x + dx, 0, z + 70, 0); w.put('kidSit', x + dx, 0, z + 70, P); }
  }
  w.put('skeleton', 2200, 0, 160, P / 4);

  // ------------------------------------------------------------ library
  for (const z of [970, 1070, 1170, 1270, 1370]) w.put('bookshelf', 18, 0, z, P / 2, { kind: 'bookshelf', w: 95, h: 190 });
  w.put('rug', 420, 0, 1200, 0, { w: 300, d: 360, col: C.rose, round: true, noSolid: true });
  for (const [x, z] of [[400, 1020], [430, 1380]]) {
    w.put('table', x, 0, z, 0, { w: 200, d: 90, col: C.woodL, kind: 'libraryTable' });
    for (const dx of [-60, 60]) for (const s of [-1, 1]) if (lay() < 0.5) { w.put('chair', x + dx, 0, z + s * 62, s > 0 ? P : 0, { col: C.green }); w.put('kidSit', x + dx, 0, z + s * 62, s > 0 ? P : 0); }
  }
  for (const [x, z] of [[600, 1200], [250, 1200]]) w.put('beanBag', x, 0, z, rr(lay, -P, P));

  // ------------------------------------------------------------ classroom along the side wall (pupils face the board on the wall)
  onWallX('chalkboard', 1850, 110, { w: 300 }); onWallX('bagHooks', 1600, 120, { n: 5 }); onWallX('kidsArt', 2060, 120, { w: 120 }); onWallX('wallClockSchool', 1600, 230); onWallX('alphabet', 1830, 240, { w: 560 });
  w.put('teacherDesk', 140, 0, 1640, P / 2, { kind: 'teacherDesk' });
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
    const x = 290 + r * 115, z = 1620 + c * 140;
    w.put('pupilDesk', x, 0, z, -P / 2, { kind: 'pupilDesk' });
    if (lay() < 0.7) w.put('kidSit', x + 40, 0, z, -P / 2);
  }

  // ------------------------------------------------------------ music room (its front corner is in the picture)
  w.put('piano', 30, 0, 2350, P / 2, { kind: 'piano' });
  w.put('drumKit', 420, 0, 2300, -P / 4);
  for (const [x, z] of [[330, 2500], [560, 2480], [640, 2300]]) { w.put('musicStand', x, 0, z, -P / 2); if (lay() < 0.7) w.put('kid', x + 40, 0, z, -P / 2); }
  w.put('table', 560, 0, 2620, P / 2, { w: 160, d: 70, col: C.woodL, kind: 'musicTable' });
  onWallX('kidsArt', 2400, 120, { w: 200 });

  // ------------------------------------------------------------ playground
  w.put('courtLines', 1500, 0, 1250, 0, { w: 640, d: 380 });
  w.put('basketHoop', 1500, 0, 1080, 0); w.keepClear(1180, 1060, 1820, 1440);
  w.put('climbFrame', 1250, 0, 2000, 0);
  w.put('swings', 1700, 0, 2350, 0);
  w.put('sandpit', 1250, 0, 2400, 0, { kind: 'sandpit' });
  w.put('hopscotch', 1050, 0, 1650, P / 2);
  w.put('goalPosts', 2500, 0, 1600, 0); w.keepClear(2150, 1560, 2850, 2100);
  w.put('flagpole', 980, 0, 980, 0);
  w.put('bikeRack', 2300, 0, 1000, 0);
  w.put('sportsShed', 2650, 0, 1235, 0);
  w.put('dryingRack', 990, 0, 690, 0);
  for (const [x, z] of [[1100, 1450], [1900, 1650], [2050, 2150]]) w.put('schoolTree', x, 0, z, 0);
  for (const [x, z] of [[1950, 1000], [2550, 1000], [1000, 1250], [1000, 2700]]) w.put('picnicTable', x, 0, z + 80, x === 1000 ? P / 2 : 0, { kind: 'picnic' });
  w.put('gardenBed', 1050, 0, 2250, P / 2, { kind: 'gardenBed' });
  // children at play
  for (const x of [1645, 1700, 1755]) if (lay() < 0.7) w.put('kidSit', x, 8, 2352, rr(lay, -0.3, 0.3), { noSolid: true });
  for (const [x, z] of [[1200, 2380], [1300, 2430]]) w.put('kidSit', x, 14, z, rr(lay, -P, P), { noSolid: true });
  for (let i = 0; i < 6; i++) w.put(lay() < 0.7 ? 'kid' : 'kidWave', 1300 + rr(lay, 0, 400), 0, 1130 + rr(lay, 0, 260), rr(lay, -P, P), { noSolid: true });
  for (const [x, z] of [[1360, 2010], [1150, 2120], [1420, 2160]]) w.put('kid', x, 0, z, rr(lay, -P, P));
  for (let i = 0; i < 4; i++) w.put('kid', 2250 + rr(lay, 0, 450), 0.4, 1700 + rr(lay, 0, 300), rr(lay, -P, P), { noSolid: true });

  // ------------------------------------------------------------ fill the gaps
  const fill = (region, list, walls = [], tries = 160) => w.fill(region, ZONE_FILL[list], { walls, tries, caps: CAPS });
  for (const [x0, x1] of [[V, 1500], [1500, 2150], [2150, L]]) fill([x0 + 6, 6, x1 - 6, D - 6], 'room', ['z0']);
  for (const [z0, z1] of [[V, 1500], [1500, 2150], [2150, L]]) fill([6, z0 + 6, D - 6, z1 - 6], 'room', ['x0']);
  fill([6, 120, V - 6, V - 6], 'room');
  fill([V + 6, D + 6, L, V - 20], 'verandah', ['z0']);
  fill([D + 6, V + 6, V - 20, L], 'verandah', ['x0']);
  fill([V + 30, V + 30, L, L], 'playground', [], 260);

  // ------------------------------------------------------------ clutter on the surfaces
  const decorate = (avoid) => {
    const o = (per, min, max) => ({ per, min, max, avoid });
    const r1 = !avoid;
    w.decorate(['pupilDesk'], PUPIL, o(r1 ? 4000 : 900, r1 ? 0 : 1, r1 ? 1 : 2));
    w.decorate(['teacherDesk'], TEACHER, o(1500, 2, 4));
    w.decorate(['lunchTable'], LUNCH, o(r1 ? 3000 : 1200, 1, r1 ? 3 : 5));
    w.decorate(['artTable'], ART, o(r1 ? 3000 : 1200, 1, r1 ? 3 : 5));
    w.decorate(['labBench'], LAB, o(r1 ? 3000 : 1300, 1, r1 ? 2 : 4));
    w.decorate(['libraryTable', 'musicTable'], LIBRARY, o(1600, 1, 4));
    w.decorate(['sill'], SILL, o(700, 0, 2));
    w.decorate(['cubbyTop'], CUBBY, o(1800, 0, 2));
    w.decorate(['picnic'], PICNIC, o(r1 ? 4000 : 1500, 0, 2));
    if (!r1) { w.decorate(['schoolFloor'], LITTER, o(45000, 0, 2)); w.decorate(['yard'], YARD_LITTER, o(60000, 0, 2)); }
  };
  decorate(null);
  w.flush();

  // ------------------------------------------------------------ the things to find
  const ODD = { '*': 10 };
  w.placeTargets(TYPES, schoolLevel.perType, {
    apple: { scale: [0.8, 1.25], slots: [{ name: 'hand_apple', chance: 1 }], caps: ODD, kinds: { pupilDesk: 3, teacherDesk: 3, lunchTable: 2, picnic: 1.5, servery: 1, libraryTable: 1, cubbyTop: 0.5, sill: 1 } },
    lunchbox: { scale: [0.8, 1.3], slots: [{ name: 'hand_lunchbox', chance: 1 }, { name: 'hang_lunchbox', chance: 0.5 }], caps: ODD, kinds: { lunchTable: 3, picnic: 3, pupilDesk: 3, cubbyTop: 2, bench: 1.5, sill: 0.5, libraryTable: 1, lockers: 1, servery: 0.5 } },
    soccerBall: { scale: [0.7, 1.3], slots: [{ name: 'hand_soccerBall', chance: 1 }], caps: ODD, kinds: { shed: 2, yard: 1, grass: 3, mulch: 1.5, picnic: 1, cubbyTop: 1.5, sandpit: 1, bench: 1, lockers: 1 } },
    globeDesk: { scale: [0.7, 1.6], caps: ODD, kinds: { teacherDesk: 3, libraryTable: 2, bookshelf: 2, sill: 1.5, pupilDesk: 1, labBench: 1, cubbyTop: 1, piano: 1 } },
    trophyStar: { scale: [0.6, 2], slots: [{ name: 'hand_trophyStar', chance: 1 }], caps: ODD, kinds: { cubbyTop: 2, teacherDesk: 2, piano: 2, sill: 2, libraryTable: 1, bookshelf: 1.5, servery: 0.5, lockers: 1 } },
    paintPot: { scale: [0.7, 1.5], caps: ODD, kinds: { artTable: 4, artSink: 1.5, sill: 1, cubbyTop: 1, pupilDesk: 0.5 } },
    alarmClock: { scale: [0.8, 1.6], caps: ODD, kinds: { cageTop: 0.5, sideTable: 1, teacherDesk: 2, piano: 1.5, sill: 2, libraryTable: 1.5, cubbyTop: 1.5, pupilDesk: 0.5, labBench: 1, musicTable: 1 } },
    microscope: { caps: ODD, kinds: { labBench: 4, teacherDesk: 1, libraryTable: 1, sill: 0.8, pupilDesk: 0.4 } },
  }, 0.5);
  for (const [k, list] of Object.entries(w.slots)) if (k.startsWith('hand_')) for (const sl of list) if (!sl.used && sl.fallback) w.drop(sl.fallback, [{}], { slot: sl });
  decorate(w.targets.map((t) => t.pbAbs));
  w.flush();

  return { world: w, pic: PIC, W: PIC.u1 - PIC.u0, H: PIC.v1 - PIC.v0, targets: w.targets, sky: schoolLevel.sky };
}
