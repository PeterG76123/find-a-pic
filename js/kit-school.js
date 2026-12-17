// School: things to find (footballs and microscopes are new here; apples, lunchboxes, globes,
// trophies, paint pots and alarm clocks come from the other kits) and the school itself.
// Same rules: origin on the floor at the centre of the footprint, front +z, wall items
// with their back at z = 0. None of the things to find appear as scenery.
import { THREE } from './gl.js';
import { C, MODELS, TARGET_INFO, def, pick, rr, tint } from './kit.js';
import { SHAPES } from './kit-decor.js';

const M4 = THREE.Matrix4;
const P = Math.PI;
export const SC = { board: '#3f6b55', boardD: '#2c4e3d', chalk: '#f4f1e6', court: '#d97a4a', grass: '#8fd16a', grassD: '#7cc25a', sand: '#f0d68a', mulch: '#b07a4e' };
const BRIGHT = [C.red, C.blue, C.yellow, C.green, C.orange, C.purple, C.teal, C.pink];

// ================================================================= things to find
TARGET_INFO.soccerBall = { label: 'Footballs', icon: { rot: 0.4 } };
TARGET_INFO.microscope = { label: 'Microscopes', icon: { rot: 0.6 } };

const ICO = (() => { const t = (1 + Math.sqrt(5)) / 2; return [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]]; })();
def('soccerBall', (b, rng) => {
  const r = 5.6;
  b.push(new M4().makeTranslation(0, r, 0).multiply(new M4().makeRotationFromEuler(new THREE.Euler(rng() * 3, rng() * 3, 0))));
  b.sph(0, 0, 0, r, C.white, r, r, 18, 12);
  const dark = rng() < 0.75 ? C.ink : pick(rng, [C.blue, C.red]);
  for (const d of ICO) b.patch(0, 0, 0, r, d, 0.36, dark, 5); // pentagons painted on the ball
  b.pop();
  return {};
});
// A school microscope (front +z), about 20 tall: a heavy foot, a curved arm, the stage with a
// slide, a turret of lenses, the angled tube with its eyepiece, and focus knobs.
def('microscope', (b, rng) => {
  const col = pick(rng, [C.white, C.blue, C.teal, C.red, C.navy]);
  b.cyl(0, -0.5, 0, 1.6, 5.2, col, 18, 4.2);
  b.cyl(0, -0.5, 1.6, 1.9, 4.6, tint(col, -0.15), 18, 3.6);
  b.curve('microArm', [[0, 1.5, -3.2], [0, 7, -4.4], [0, 13, -3.6], [0, 16.5, -1.2]], 1.15, col, 14);
  b.box(-3.6, 7.0, -1.8, 3.6, 7.8, 3.6, C.dark);
  b.box(-1.8, 7.8, 0.2, 1.8, 7.95, 1.6, C.glass);
  b.box(-0.6, 7.85, 0.35, 0.6, 8.0, 1.45, C.pink);
  for (const s of [-1, 1]) b.box(s * 2.4 - 0.7, 7.8, -1.2, s * 2.4 + 0.7, 8.2, 2.8, C.metal);
  b.sph(0, 5.6, 0.9, 1.2, C.yellow, 0.6, 1.2);
  b.push(new M4().makeTranslation(0, 15.2, 0.4).multiply(new M4().makeRotationX(0.42)));
  b.cyl(0, 0, -1.5, 6.5, 1.45, C.greyD, 14);
  b.cyl(0, 0, 6.5, 8.2, 1.15, C.dark, 12);
  b.cyl(0, 0, 8.2, 8.6, 1.3, C.dark, 12);
  b.pop();
  b.cyl(0, 0.8, 12.0, 13.6, 2.0, C.metal, 14);
  for (const [x, z] of [[-1, 1.6], [1, 1.6], [0, -0.2]]) b.cone(x, z, 9.6, 12.0, 0.55, 0.75, C.metal, 8);
  for (const s of [-1, 1]) b.push(new M4().makeTranslation(s * 1.4, 10, -4.0).multiply(new M4().makeRotationZ(P / 2))).cyl(0, 0, s > 0 ? 0 : -1.3, s > 0 ? 1.3 : 0, 1.4, C.greyL, 14).pop();
  return { face: true };
});

// ================================================================= classroom furniture
// Pupil desk with its chair tucked in behind (front of the desk +z, pupil sits at -z).
def('pupilDesk', (b, rng, o = {}) => {
  const top = o.top || pick(rng, [C.woodL, C.white, C.butter]), frame = o.frame || pick(rng, [C.blue, C.green, C.red, C.orange, C.teal]);
  b.box(-30, 58, -22, 30, 61, 22, top);
  for (const x of [-27, 27]) for (const z of [-19, 19]) b.box(x - 1.5, 0, z - 1.5, x + 1.5, 58, z + 1.5, frame);
  b.box(-28, 46, -20, 28, 48, 20, tint(frame, 0.2));
  // chair
  b.box(-17, 34, -50, 17, 37, -26, frame);
  b.box(-17, 37, -52, 17, 62, -49, frame);
  for (const x of [-15, 15]) for (const z of [-48, -28]) b.box(x - 1.2, 0, z - 1.2, x + 1.2, 34, z + 1.2, C.greyD);
  return { tops: [[-28, 28, -20, 20, 61, 1, 'pupilDesk', 2]], solids: [[-31, 0, -23, 31, 61, 23], [-18, 0, -53, 18, 40, -25]] };
});
def('teacherDesk', (b, rng) => {
  MODELS.desk(b, rng, { w: 150, d: 75, top: C.woodD, frame: C.wood });
  b.at(-45, 75, -15, 0.2).box(-12, 0, -8, 12, 6, 8, C.red).box(-12, 6, -8, 12, 12, 8, C.blue).pop();
  return { tops: [[-30, 72, -34, 34, 75, 1, 'teacherDesk']], solids: [[-75, 0, -38, 75, 75, 38]] };
});
// Chalkboard with chalk writing and sums, and a tray of chalk (wall unit).
def('chalkboard', (b, rng, o = {}) => {
  const w = o.w || 300;
  b.box(-w / 2 - 6, 0, 0, w / 2 + 6, 126, 3, C.woodD);
  b.box(-w / 2, 6, 3, w / 2, 120, 3.6, SC.board);
  for (let i = 0; i < 5; i++) { const y = 98 - i * 18; b.box(-w / 2 + 16, y, 3.6, -w / 2 + 16 + rr(rng, 60, w * 0.5), y + 3, 3.9, SC.chalk); }
  for (let i = 0; i < 3; i++) { const x = w * 0.15 + i * 32; b.box(x, 70, 3.6, x + 20, 73, 3.9, SC.chalk); b.box(x + 8, 62, 3.6, x + 11, 81, 3.9, SC.chalk); }
  b.at(w * 0.3, 30, 3.6, 0).shape('star', SHAPES.STAR, 0, 0, 12, 12, 0, 0.4, C.yellow).pop();
  b.box(-w / 2, 0, 3, w / 2, 3, 10, C.woodD);
  for (let i = 0; i < 4; i++) b.at(-w / 3 + i * 14, 3, 7, 0).rot(0, 0, P / 2).cyl(0, 0, -3, 3, 0.7, pick(rng, [C.white, C.pink, C.yellow, C.sky]), 6).pop().pop();
  return { solids: [[-w / 2 - 6, 0, 0, w / 2 + 6, 126, 10]] };
});
// Alphabet / number banner along a wall.
def('alphabet', (b, rng, o = {}) => {
  const w = o.w || 400, n = Math.round(w / 26);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + 0.5) * w / n, c = BRIGHT[i % BRIGHT.length];
    b.box(x - 11, 0, 0, x + 11, 24, 1.5, c);
    b.box(x - 6, 5, 1.5, x + 6, 8, 2, C.white); b.box(x - 1.5, 5, 1.5, x + 1.5, 19, 2, C.white);
    if (i % 2) b.box(x - 6, 16, 1.5, x + 6, 19, 2, C.white);
  }
  return { solids: [[-w / 2, 0, 0, w / 2, 24, 3]] };
});
def('kidsArt', (b, rng, o = {}) => { // children's paintings pinned to a board
  const w = o.w || 180;
  b.box(-w / 2, 0, 0, w / 2, 90, 2, C.card);
  const n = Math.round(w / 45);
  for (let i = 0; i < n; i++) for (let r = 0; r < 2; r++) {
    const x = -w / 2 + 8 + i * (w - 16) / n, y = 8 + r * 42;
    b.box(x, y, 2, x + 34, y + 32, 2.4, C.white);
    b.sph(x + 17, y + 24, 2.5, 5, C.yellow, 5, 0.3, 8, 5);
    b.box(x + 4, y + 4, 2.45, x + 30, y + 10, 2.7, pick(rng, [C.green, C.lime]));
    b.box(x + rr(rng, 6, 18), y + 10, 2.45, x + rr(rng, 22, 30), y + rr(rng, 18, 26), 2.7, pick(rng, BRIGHT));
    b.box(x + 15, y + 30, 2.4, x + 19, y + 34, 3.2, pick(rng, [C.red, C.blue]));
  }
  return { solids: [[-w / 2, 0, 0, w / 2, 90, 4]] };
});
def('wallClockSchool', (b) => { b.at(0, 0, 0, 0).rot(P / 2, 0, 0).cyl(0, 0, 0, 3, 16, C.red, 20).cyl(0, 0, 3, 3.4, 14, C.white, 20).pop().pop(); b.box(-0.6, 0, 3.4, 0.6, 10, 3.9, C.ink); b.box(0, -0.6, 3.4, 7, 0.6, 3.9, C.ink); return { solids: [[-17, -17, 0, 17, 17, 4]] }; });
// Cubby shelves with school bags and coats (wall unit, back at -z).
def('cubbies', (b, rng, o = {}) => {
  const w = o.w || 200, h = 120, d = 40, col = o.col || C.woodL, n = Math.round(w / 40);
  b.box(-w / 2, 0, -d / 2, w / 2, h, -d / 2 + 2, col);
  for (let i = 0; i <= n; i++) b.box(-w / 2 + i * w / n - 1.5, 0, -d / 2, -w / 2 + i * w / n + 1.5, h, d / 2, col);
  for (const y of [0, 40, 80, h - 3]) b.box(-w / 2, y, -d / 2, w / 2, y + 3, d / 2, col);
  for (let i = 0; i < n; i++) for (let r = 0; r < 3; r++) {
    if (rng() < 0.3) continue;
    const x = -w / 2 + (i + 0.5) * w / n, y = 3 + r * 40, c = pick(rng, BRIGHT);
    if (rng() < 0.6) { b.box(x - 13, y, -10, x + 13, y + 30, 14, c); b.box(x - 10, y + 4, 14, x + 10, y + 16, 17, tint(c, 0.3)); }
    else b.sph(x, y + 16, 0, 14, c, 16, 12);
  }
  return { tops: [[-w / 2 + 2, w / 2 - 2, -d / 2 + 4, d / 2 - 2, h, 1, 'cubbyTop']], solids: [[-w / 2, 0, -d / 2, w / 2, h, d / 2]] };
});
// Science bench: black top, a sink and tap, beakers and test tubes.
def('labBench', (b, rng, o = {}) => {
  const w = o.w || 220, d = 80;
  b.box(-w / 2, 0, -d / 2, w / 2, 86, d / 2, C.white);
  for (let i = 0; i < 4; i++) b.box(-w / 2 + 4 + i * (w - 8) / 4, 10, d / 2, -w / 2 + (i + 1) * (w - 8) / 4, 80, d / 2 + 1, C.greyL);
  b.box(-w / 2, 86, -d / 2, w / 2, 90, d / 2, C.dark);
  b.box(-12, 89.9, -30, 12, 90.2, -10, C.slate);
  b.tube([0, 90, -34], [0, 112, -34], 1.4, C.metal, 8); b.tube([0, 112, -34], [0, 112, -22], 1.4, C.metal, 8);
  for (let i = 0; i < 2; i++) {
    const x = (i ? 1 : -1) * w * 0.32;
    b.box(x - 10, 90, -34, x + 10, 92, -26, C.woodL);
    for (let k = 0; k < 4; k++) { b.cyl(x - 7 + k * 4.5, -30, 92, 104, 1.3, C.glass, 8); b.cyl(x - 7 + k * 4.5, -30, 92, 96 + rr(rng, 0, 6), 1.2, pick(rng, [C.red, C.lime, C.sky, C.purple, C.yellow]), 8); }
  }
  return { tops: [[-w / 2 + 4, w / 2 - 4, -18, d / 2 - 4, 90, 1, 'labBench']], solids: [[-w / 2, 0, -d / 2, w / 2, 90, d / 2 + 1], [-14, 90, -36, 14, 114, -20]] };
});
def('beaker', (b, rng) => { b.cyl(0, 0, 0, 9, 3.6, C.glass, 12); b.cyl(0, 0, 0.2, 5, 3.3, pick(rng, [C.lime, C.sky, C.pink, C.yellow]), 12); b.box(3.4, 8, -0.8, 4.6, 9, 0.8, C.glass); return {}; });
def('flask', (b, rng) => { b.lathe('flask', [0.01, 0, 4.5, 0, 4.6, 1, 1.5, 7, 1.5, 11, 0.01, 11], C.glass, 12); b.lathe('flaskIn', [0.01, 0.3, 4.2, 0.3, 4, 2.8, 0.01, 2.8], pick(rng, [C.purple, C.lime, C.orange]), 12); return {}; });
def('skeleton', (b) => { // classroom skeleton on a stand
  const bone = C.cream;
  b.cyl(0, 0, 0, 3, 18, C.greyD, 12); b.cyl(0, 0, 3, 150, 1.5, C.metal, 8);
  b.sph(0, 152, 2, 10, bone, 11, 10); b.sph(-3.5, 153, 10.5, 2.6, C.ink, 2.6, 1.4, 8, 5); b.sph(3.5, 153, 10.5, 2.6, C.ink, 2.6, 1.4, 8, 5);
  b.box(-5, 143, 8, 5, 145, 10, C.white);
  b.cyl(0, 2, 100, 141, 1.6, bone, 8);
  for (let i = 0; i < 5; i++) b.ringFlat(0, 130 - i * 6, 3, 10 - i * 0.6, 1.1, bone, 14);
  b.sph(0, 98, 3, 10, bone, 5, 6);
  for (const s of [-1, 1]) {
    b.tube([s * 9, 138, 3], [s * 16, 112, 4], 1.3, bone, 6); b.tube([s * 16, 112, 4], [s * 18, 88, 8], 1.2, bone, 6); b.sph(s * 18, 85, 8, 2.4, bone);
    b.tube([s * 6, 94, 3], [s * 7, 52, 4], 1.6, bone, 6); b.tube([s * 7, 52, 4], [s * 7, 12, 4], 1.4, bone, 6); b.sph(s * 7, 9, 7, 3, bone, 2, 4);
  }
  return { face: true, solids: [[-20, 0, -18, 20, 164, 18]] };
});
def('solarPoster', (b, rng, o = {}) => { // planets poster (wall)
  b.box(-60, 0, 0, 60, 80, 1.5, C.navy);
  const cols = [C.yellow, C.grey, C.orange, C.blue, C.red, C.tan, C.butter, C.sky, C.blue];
  cols.forEach((c, i) => b.sph(-50 + i * 12.5, 40, 1.8, i === 0 ? 14 : 3 + (i % 4), c, i === 0 ? 14 : 3 + (i % 4), 0.4, 10, 6));
  b.ringFlat(-50 + 6 * 12.5, 40, 1.9, 8, 0.6, C.tan, 12);
  return { solids: [[-60, 0, 0, 60, 80, 3]] };
});
// Art table: big, splattered, with jars of brushes.
def('artTable', (b, rng) => {
  b.box(-80, 62, -50, 80, 66, 50, C.white);
  for (const x of [-74, 74]) for (const z of [-44, 44]) b.box(x - 2, 0, z - 2, x + 2, 62, z + 2, C.greyD);
  for (let i = 0; i < 9; i++) b.cyl(rr(rng, -70, 70), rr(rng, -42, 42), 66, 66.15, rr(rng, 2, 6), pick(rng, BRIGHT), 10);
  for (let i = 0; i < 2; i++) { const x = i ? 40 : -50, z = -30; b.cyl(x, z, 66, 76, 3.5, C.glass, 10); for (let k = 0; k < 3; k++) b.tube([x, 70, z], [x + rr(rng, -3, 3), 86, z + rr(rng, -3, 3)], 0.5, C.woodL, 5); }
  return { tops: [[-76, 76, -20, 46, 66, 1, 'artTable']], solids: [[-80, 0, -50, 80, 66, 50]] };
});
def('drawingPaper', (b, rng) => { b.box(-10, 0, -7, 10, 0.3, 7, C.white); b.sph(rr(rng, -4, 4), 0.3, rr(rng, -3, 3), 3, pick(rng, BRIGHT), 3, 0.1, 8, 4); b.box(-8, 0.3, 3, 6, 0.4, 4, pick(rng, BRIGHT)); return {}; });
def('crayonBox', (b, rng) => { b.box(-6, 0, -3, 6, 6, 3, C.yellow); for (let i = 0; i < 6; i++) b.cyl(-5 + i * 2, 0, 6, 8.5, 0.8, BRIGHT[i], 6); return {}; });
def('pencilPot', (b, rng) => { b.cyl(0, 0, 0, 8, 3.5, pick(rng, BRIGHT), 12); for (let i = 0; i < 4; i++) b.tube([rr(rng, -1.5, 1.5), 6, rr(rng, -1.5, 1.5)], [rr(rng, -3, 3), 15, rr(rng, -3, 3)], 0.5, pick(rng, BRIGHT), 5); return {}; });
def('exerciseBook', (b, rng) => { const c = pick(rng, BRIGHT); b.at(0, 0, 0, rng() * P).box(-7, 0, -10, 7, 1, 10, c).box(-5, 1, -6, 5, 1.1, -2, C.white).pop(); return {}; });
def('pencilCase', (b, rng) => { const c = pick(rng, BRIGHT); b.at(0, 0, 0, rng() * P).box(-9, 0, -3, 9, 4, 3, c).box(-8, 4, -0.3, 8, 4.4, 0.3, C.greyD).pop(); return {}; });
def('piano', (b) => {
  b.box(-75, 0, -30, 75, 130, 0, C.dark);
  b.box(-75, 60, 0, 75, 75, 30, C.dark);
  b.box(-72, 75, 4, 72, 77, 28, C.white);
  for (let i = 0; i < 20; i++) if (i % 7 !== 2 && i % 7 !== 6) b.box(-70 + i * 7.3, 77, 6, -67 + i * 7.3, 79, 18, C.ink);
  for (const x of [-70, 70]) b.box(x - 4, 0, 0, x + 4, 60, 28, C.dark);
  b.box(-30, 100, 0, 30, 126, 2, C.white);
  return { tops: [[-72, 72, -28, -4, 130, 1, 'piano']], solids: [[-76, 0, -31, 76, 130, 31]] };
});
def('drumKit', (b, rng) => {
  const c = pick(rng, [C.red, C.blue, C.purple]);
  b.at(0, 30, 0, 0).rot(P / 2, 0, 0).cyl(0, 0, -16, 16, 28, c, 18).cyl(0, 0, 16, 16.5, 26, C.white, 18).pop().pop();
  for (const [x, z, h, r] of [[-40, 10, 60, 14], [40, 10, 50, 16], [-20, -25, 70, 11], [22, -25, 72, 12]]) { b.cyl(x, z, 0, h - 16, 1.2, C.metal, 6); b.cyl(x, z, h - 16, h, r, c, 14); b.cyl(x, z, h, h + 0.6, r, C.white, 14); }
  for (const [x, z, h] of [[-55, -15, 100], [55, -10, 95]]) { b.cyl(x, z, 0, h, 1, C.metal, 6); b.cyl(x, z, h, h + 1.2, 22, '#e0b84a', 16); }
  b.cyl(0, -55, 0, 45, 14, C.dark, 12);
  return { solids: [[-78, 0, -70, 78, 102, 40]] };
});
def('musicStand', (b) => { b.cyl(0, 0, 0, 2, 12, C.dark, 8); b.cyl(0, 0, 2, 110, 1, C.dark, 6); b.at(0, 110, 0, 0).rot(-0.4, 0, 0).box(-24, 0, -1, 24, 32, 1, C.dark).box(-20, 4, 1, 20, 28, 1.4, C.white).pop().pop(); return {}; });
def('xylophone', (b) => { b.box(-30, 0, -14, 30, 12, 14, C.woodD); for (let i = 0; i < 8; i++) b.box(-26 + i * 6.8, 12, -12 + i * 0.6, -21 + i * 6.8, 14, 12 - i * 0.6, BRIGHT[i]); return {}; });
// Canteen serving counter with trays of food and a sneeze guard.
def('servery', (b, rng, o = {}) => {
  const w = o.w || 280;
  b.box(-w / 2, 0, -35, w / 2, 88, 35, C.metal);
  b.box(-w / 2, 88, -35, w / 2, 92, 35, C.greyL);
  for (let i = 0; i < Math.round(w / 50); i++) {
    const x = -w / 2 + 25 + i * 50;
    b.box(x - 22, 86, -28, x + 22, 92.5, 4, C.metal);
    const c = pick(rng, [C.orange, C.lime, C.tan, C.red, C.yellow, C.brown]);
    for (let k = 0; k < 5; k++) b.sph(x - 15 + k * 7.5, 92, -12, 5, c, 2.5, 8);
  }
  b.box(-w / 2, 120, -4, w / 2, 122, 12, C.glass);
  for (const x of [-w / 2 + 6, w / 2 - 6]) b.box(x - 1, 92, 6, x + 1, 120, 8, C.metal);
  b.box(-w / 2, 92, 14, w / 2, 94, 40, C.metal);
  return { tops: [[-w / 2 + 4, w / 2 - 4, 16, 38, 94, 1, 'servery']], solids: [[-w / 2, 0, -35, w / 2, 94, 40], [-w / 2, 94, -4, w / 2, 122, 12]] };
});
// Long canteen table with benches either side.
def('lunchTable', (b, rng, o = {}) => {
  const w = o.w || 240, c = o.col || pick(rng, [C.blue, C.green, C.orange, C.red]);
  b.box(-w / 2, 64, -35, w / 2, 68, 35, C.white);
  for (const x of [-w / 2 + 20, w / 2 - 20]) b.box(x - 3, 0, -25, x + 3, 64, 25, C.greyD);
  for (const s of [-1, 1]) {
    b.box(-w / 2, 38, s * 58 - 14, w / 2, 42, s * 58 + 14, c);
    for (const x of [-w / 2 + 20, w / 2 - 20]) b.box(x - 3, 0, s * 58 - 4, x + 3, 38, s * 58 + 4, C.greyD);
  }
  return { tops: [[-w / 2 + 4, w / 2 - 4, -31, 31, 68, 1, 'lunchTable']], solids: [[-w / 2, 0, -35, w / 2, 68, 35], [-w / 2, 0, -73, w / 2, 42, -43], [-w / 2, 0, 43, w / 2, 42, 73]] };
});
def('foodTray', (b, rng) => {
  b.box(-12, 0, -9, 12, 1.5, 9, pick(rng, [C.orange, C.blue, C.green, C.greyL]));
  b.cyl(-5, 0, 1.5, 2.5, 5, C.white, 12); b.sph(-5, 3, 0, 3.5, pick(rng, [C.tan, C.orange, C.lime]), 1.5, 3.5);
  b.cyl(6, -4, 1.5, 7, 2.2, pick(rng, [C.white, C.sky]), 10);
  b.box(3, 1.5, 2, 10, 4, 7, pick(rng, [C.red, C.lime]));
  return {};
});
def('milkCartonSmall', (b, rng) => { b.box(-2.5, 0, -2.5, 2.5, 7, 2.5, C.white); b.profile('mroof', [-2.5, 7, 2.5, 7, 0, 9.5], -2.5, 2.5, pick(rng, [C.blue, C.red, C.pink])); b.box(-2.6, 2, -2.6, 2.6, 5, 2.6, pick(rng, [C.blue, C.red, C.pink])); return {}; });

// ================================================================= playground
def('climbFrame', (b, rng) => {
  const c = pick(rng, [C.red, C.blue, C.green, C.yellow]);
  for (const x of [-60, 60]) for (const z of [-50, 50]) b.cyl(x, z, 0, 180, 4, c, 10);
  b.box(-64, 90, -54, 64, 96, 54, C.woodL);
  for (let i = 0; i < 4; i++) b.tube([-60, 20 + i * 18, 54], [60, 20 + i * 18, 54], 2, C.yellow, 8);
  b.profile('climbRoof', [-70, 0, 70, 0, 0, 45], -56, 56, c);
  b.parts[b.parts.length - 1].m.premultiply(new M4().makeTranslation(0, 180, 0));
  // slide
  b.push(new M4().makeTranslation(64, 90, 0).multiply(new M4().makeRotationZ(-0.65)));
  b.box(0, -3, -20, 150, 0, 20, C.yellow);
  for (const s of [-1, 1]) b.box(0, 0, s * 20 - 2, 150, 8, s * 20 + 2, C.yellow);
  b.pop();
  return { solids: [[-66, 0, -56, 200, 230, 56]] };
});
def('swings', (b, rng) => {
  const c = pick(rng, [C.red, C.blue, C.green]);
  for (const x of [-110, 110]) { b.tube([x, 0, -45], [x, 200, 0], 3.5, c, 8); b.tube([x, 0, 45], [x, 200, 0], 3.5, c, 8); }
  b.tube([-112, 200, 0], [112, 200, 0], 4, c, 10);
  for (const x of [-55, 0, 55]) { if (rng() < 0.2) continue; for (const dx of [-14, 14]) b.box(x + dx - 0.6, 45, -0.6, x + dx + 0.6, 198, 0.6, C.greyD); b.box(x - 18, 42, -10, x + 18, 46, 10, pick(rng, [C.red, C.yellow, C.blue])); }
  return { solids: [[-116, 0, -48, 116, 204, 48]] };
});
def('sandpit', (b, rng) => {
  b.box(-110, 0, -80, 110, 22, -70, C.woodD); b.box(-110, 0, 70, 110, 22, 80, C.woodD);
  b.box(-110, 0, -70, -100, 22, 70, C.woodD); b.box(100, 0, -70, 110, 22, 70, C.woodD);
  b.box(-100, 0, -70, 100, 14, 70, SC.sand);
  for (let i = 0; i < 4; i++) b.sph(rr(rng, -70, 70), 14, rr(rng, -45, 45), rr(rng, 10, 20), tint(SC.sand, -0.06), rr(rng, 4, 8), rr(rng, 10, 18), 10, 6);
  b.lathe('sandBucket', [0.01, 0, 6, 0, 8, 12, 0.01, 12], C.red, 12); b.parts[b.parts.length - 1].m.premultiply(new M4().makeTranslation(-40, 14, 20));
  b.box(30, 14, -10, 46, 16, 6, C.blue);
  return { tops: [[-104, 104, -74, 74, 22, 0.4, 'sandpitEdge']], solids: [[-110, 0, -80, 110, 22, 80]] };
});
def('basketHoop', (b) => {
  b.cyl(0, -30, 0, 280, 5, C.greyD, 10);
  b.box(-55, 250, -28, 55, 320, -24, C.white); b.box(-20, 262, -24, 20, 292, -23.6, C.red);
  b.ringFlat(0, 260, 0, 22, 1.6, C.orange, 16);
  b.cone(0, 0, 232, 259, 16, 21, C.white, 10);
  return { solids: [[-56, 0, -36, 56, 320, 24]] };
});
def('goalPosts', (b) => {
  for (const x of [-180, 180]) b.cyl(x, 0, 0, 200, 4, C.white, 10);
  b.at(0, 200, 0, 0).rot(0, 0, P / 2).cyl(0, 0, -184, 184, 4, C.white, 10).pop().pop();
  b.box(-180, 0, -60, 180, 200, -59, C.greyL);
  return { solids: [[-184, 0, -64, 184, 204, 6]] };
});
def('picnicTable', (b, rng) => {
  const c = pick(rng, [C.woodL, C.green, C.red, C.blue]);
  b.box(-90, 70, -38, 90, 74, 38, c);
  for (const s of [-1, 1]) { b.box(-90, 42, s * 62 - 14, 90, 46, s * 62 + 14, c); b.tube([-70, 0, s * 70], [-70, 70, s * 10], 2.5, C.woodD, 6); b.tube([70, 0, s * 70], [70, 70, s * 10], 2.5, C.woodD, 6); }
  return { tops: [[-86, 86, -34, 34, 74, 1, 'picnic']], solids: [[-90, 0, -38, 90, 74, 38], [-90, 0, -78, 90, 46, -46], [-90, 0, 46, 90, 46, 78]] };
});
def('schoolTree', (b, rng) => {
  b.cyl(0, 0, 0, 150, 9, C.woodD, 12);
  for (let i = 0; i < 6; i++) b.sph(rr(rng, -40, 40), rr(rng, 170, 230), rr(rng, -40, 40), rr(rng, 45, 60), i % 2 ? C.leaf : C.leafD, undefined, undefined, 14, 10);
  b.ringFlat(0, 0.5, 0, 50, 3, C.woodD, 18);
  return { solids: [[-20, 0, -20, 20, 160, 20], [-80, 150, -80, 80, 290, 80]] };
});
def('gardenBed', (b, rng) => {
  b.box(-90, 0, -40, 90, 30, 40, C.woodD);
  b.box(-86, 30, -36, 86, 31, 36, C.brown);
  for (let i = 0; i < 6; i++) for (let k = 0; k < 2; k++) {
    const x = -70 + i * 28, z = -18 + k * 36, t = (i + k) % 3;
    if (t === 0) b.sph(x, 38, z, 9, C.leaf, 7, 9);
    else if (t === 1) { b.sph(x, 37, z, 6, C.red, 6, 6); b.sph(x + 6, 40, z, 5, C.leafD); }
    else for (let j = 0; j < 3; j++) b.cone(x - 4 + j * 4, z, 31, 46, 1.5, 0.2, C.leafD, 5);
  }
  b.cyl(95, 30, 0, 40, 1, C.woodL, 6); b.box(90, 40, 28, 110, 52, 30, C.white);
  return { tops: [[-88, 88, 34, 40, 30, 0.3, 'bedEdge']], solids: [[-90, 0, -40, 112, 52, 40]] };
});
def('bikeRack', (b, rng) => {
  b.box(-120, 0, -4, 120, 3, 4, C.greyD);
  for (let i = 0; i < 6; i++) b.at(-100 + i * 40, 0, 0, 0).rot(0, P / 2, 0).arc(0, 0, 0, 30, 2, C.metal, P, 0).pop().pop();
  for (let i = 0; i < 3; i++) { b.at(-80 + i * 80, 0, 0, P / 2); MODELS.bicycle(b, rng, {}); b.pop(); }
  return { solids: [[-125, 0, -40, 125, 100, 40]] };
});
def('flagpole', (b) => { b.cyl(0, 0, 0, 10, 20, C.greyL, 12); b.cyl(0, 0, 10, 420, 3, C.metal, 8); b.box(4, 360, -0.5, 90, 410, 0.5, C.blue); b.at(40, 385, 0.6, 0).shape('star', SHAPES.STAR, 0, 0, 12, 12, 0, 0.4, C.white).pop(); return { solids: [[-22, 0, -22, 92, 420, 22]] }; });
def('hopscotch', (b) => {
  const sq = [[0, 0], [0, 1], [-0.5, 2], [0.5, 2], [0, 3], [-0.5, 4], [0.5, 4], [0, 5]];
  sq.forEach(([x, z], i) => { b.box(x * 44 - 21, 0, -z * 44 - 21, x * 44 + 21, 0.4, -z * 44 + 21, C.white); b.box(x * 44 - 18, 0.4, -z * 44 - 18, x * 44 + 18, 0.6, -z * 44 + 18, BRIGHT[i % BRIGHT.length]); });
  return { tops: [], solids: [] };
});
def('courtLines', (b, rng, o = {}) => {
  const w = o.w || 600, d = o.d || 360;
  b.box(-w / 2, 0, -d / 2, w / 2, 0.3, d / 2, SC.court);
  const L = (x0, z0, x1, z1) => b.box(Math.min(x0, x1) - 2, 0.3, Math.min(z0, z1) - 2, Math.max(x0, x1) + 2, 0.5, Math.max(z0, z1) + 2, C.white);
  L(-w / 2 + 10, -d / 2 + 10, w / 2 - 10, -d / 2 + 10); L(-w / 2 + 10, d / 2 - 10, w / 2 - 10, d / 2 - 10);
  L(-w / 2 + 10, -d / 2 + 10, -w / 2 + 10, d / 2 - 10); L(w / 2 - 10, -d / 2 + 10, w / 2 - 10, d / 2 - 10); L(0, -d / 2 + 10, 0, d / 2 - 10);
  b.ringFlat(0, 0.4, 0, 50, 2, C.white, 24);
  return { tops: [], solids: [] };
});
def('drinkFountain', (b) => { b.cyl(0, 0, 0, 80, 10, C.metal, 12); b.cyl(0, 0, 80, 86, 18, C.greyL, 14); b.tube([0, 86, -6], [0, 94, -2], 1.2, C.metal, 6); return {}; });
def('lostProperty', (b, rng) => { // lost property box
  b.box(-35, 0, -25, 35, 50, 25, C.card); b.box(-36, 46, -26, 36, 50, 26, C.cardD);
  b.box(-20, 30, 25, 20, 42, 25.4, C.white);
  for (let i = 0; i < 4; i++) b.sph(rr(rng, -22, 22), 50, rr(rng, -14, 14), rr(rng, 8, 12), pick(rng, BRIGHT), 5, 10);
  return {};
});

// ================================================================= more school life
// Row of bag hooks on a wall (verandah): school bags hang there, lunchboxes can too.
def('bagHooks', (b, rng, o = {}) => {
  const n = o.n || 6, w = n * 34;
  b.box(-w / 2, 0, 0, w / 2, 12, 2.5, C.woodL);
  const slots = [];
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + 17 + i * 34;
    b.box(x - 0.8, 4, 2.5, x + 0.8, 6, 9, C.metal);
    if (rng() < 0.55) { const c = pick(rng, BRIGHT); b.box(x - 12, -34, 3, x + 12, 2, 13, c); b.box(x - 9, -28, 13, x + 9, -14, 16, tint(c, 0.3)); }
    else slots.push([x, -14, 8, 0, 1]);
  }
  return { solids: [[-w / 2, -36, 0, w / 2, 12, 18]], slots: { hang_lunchbox: slots } };
});
// Sports shed with its doors open: hoops, cones, bats, skipping ropes; a ball can sit in the bin.
def('sportsShed', (b, rng) => {
  b.box(-100, 0, -60, 100, 6, 60, C.greyL);
  b.box(-100, 6, -60, 100, 200, -56, C.green);
  for (const x of [-100, 100]) b.box(x - 3, 6, -60, x + 3, 200, 60, C.green);
  b.profile('shedRoof', [-110, 0, 110, 0, 0, 40], -66, 66, C.red); b.parts[b.parts.length - 1].m.premultiply(new M4().makeTranslation(0, 200, 0));
  for (const s of [-1, 1]) b.at(s * 100, 6, 60, s * 2.0).box(s > 0 ? -98 : 0, 0, -2, s > 0 ? 0 : 98, 190, 2, tint(C.green, 0.15)).pop();
  for (let i = 0; i < 3; i++) b.at(-60 + i * 12, 6, -45, 0).ring(0, 60, 0, 40, 2, pick(rng, BRIGHT), 18).pop();
  for (let i = 0; i < 5; i++) b.cone(20 + (i % 3) * 14, -30 + Math.floor(i / 3) * 14, 6 + Math.floor(i / 3) * 0, 26, 7, 0.8, C.orange, 10);
  for (let i = 0; i < 3; i++) b.tube([60 + i * 8, 6, -50], [55 + i * 8, 90, -54], 2.5, C.woodL, 6);
  b.box(30, 6, 10, 90, 50, 50, C.blue); for (let i = 0; i < 4; i++) b.box(36 + i * 13, 50, 16, 46 + i * 13, 56, 44, pick(rng, [C.red, C.yellow, C.green]));
  b.curve('rope', [[-80, 120, -55], [-70, 80, -50], [-60, 110, -52], [-50, 70, -50]], 1, C.red, 10);
  return { tops: [[32, 88, 12, 48, 56, 0.8, 'shed', 1]], solids: [[-104, 0, -62, 104, 6, 62], [-104, 6, -62, 104, 200, -54], [-104, 6, -62, -96, 200, 62], [96, 6, -62, 104, 200, 62], [-100, 6, -60, 100, 120, 0], [28, 6, 8, 92, 50, 52], [96, 0, 56, 146, 196, 152], [-146, 0, 56, -96, 196, 152]] };
});
def('paperPlane', (b, rng) => { const c = pick(rng, [C.white, C.sky, C.yellow, C.pink]); b.at(0, 0, 0, rng() * P).slab('plane', [-6, 0, 6, -3, 6, 3], 0, 0.4, c).slab('plane2', [-6, 0, 6, -0.6, 6, 0.6], 0.4, 2.4, tint(c, -0.1)).pop(); return {}; });
def('crayon', (b, rng) => { b.at(0, 1, 0, rng() * P).rot(0, 0, P / 2).cyl(0, 0, -4, 3, 0.9, pick(rng, BRIGHT), 8).cone(0, 0, 3, 5, 0.9, 0.2, C.greyD, 6).pop().pop(); return {}; });
def('pencilShavings', (b, rng) => { for (let i = 0; i < 4; i++) b.at(rr(rng, -4, 4), 0.3, rr(rng, -4, 4), rng() * P).arc(0, 0, 0, 1.6, 0.4, pick(rng, [C.woodL, C.yellow]), 4, 0).pop(); return {}; });
def('leafLitter', (b, rng) => { for (let i = 0; i < 6; i++) b.at(rr(rng, -14, 14), 0.3, rr(rng, -14, 14), rng() * P).sph(0, 0, 0, 3, pick(rng, [C.orange, C.yellow, C.brown, C.lime]), 0.3, 1.6, 8, 4).pop(); return {}; });
def('chipPacket', (b, rng) => { const c = pick(rng, BRIGHT); b.at(0, 1.5, 0, rng() * P).sph(0, 0, 0, 7, c, 1.5, 5, 10, 6).sph(0, 1.4, 0, 2.5, C.white, 0.3, 2.5, 8, 4).pop(); return {}; });
def('petCage', (b, rng) => { // class hamster
  b.box(-40, 0, -25, 40, 6, 25, C.blue); b.box(-38, 6, -23, 38, 7, 23, C.butter);
  for (let x = -40; x <= 40; x += 8) { b.box(x - 0.4, 6, -25, x + 0.4, 50, -24.6, C.metal); b.box(x - 0.4, 6, 24.6, x + 0.4, 50, 25, C.metal); }
  for (let z = -25; z <= 25; z += 8) { b.box(-40, 6, z - 0.4, -39.6, 50, z + 0.4, C.metal); b.box(39.6, 6, z - 0.4, 40, 50, z + 0.4, C.metal); }
  b.box(-40, 50, -25, 40, 52, 25, C.blue);
  b.at(-15, 7, 0, 0).ring(0, 14, 0, 12, 1.4, C.red, 16).pop();
  b.sph(15, 13, 5, 7, C.tan, 6, 9); b.sph(15, 15, 13, 4, C.tan); b.sph(13.5, 17, 16.5, 0.7, C.ink, 0.7, 0.4, 6, 4); b.sph(16.5, 17, 16.5, 0.7, C.ink, 0.7, 0.4, 6, 4);
  return { tops: [[-38, 38, -23, 23, 52, 0.6, 'cageTop', 1]], solids: [[-40, 0, -25, 40, 52, 25]] };
});
def('dryingRack', (b, rng) => { // art drying rack with wet paintings on each shelf
  for (const x of [-35, 35]) for (const z of [-25, 25]) b.box(x - 1.5, 0, z - 1.5, x + 1.5, 110, z + 1.5, C.metal);
  for (let i = 0; i < 7; i++) { const y = 15 + i * 13; b.box(-35, y, -25, 35, y + 0.8, 25, C.greyL); b.box(-28, y + 0.8, -18, 28, y + 1, 18, C.white); for (let k = 0; k < 3; k++) b.sph(rr(rng, -20, 20), y + 1, rr(rng, -12, 12), rr(rng, 4, 8), pick(rng, BRIGHT), 0.2, rr(rng, 4, 8), 8, 4); }
  return {};
});
def('skippingKids', (b, rng) => {
  b.at(-90, 0, 0, P / 2); MODELS.kid(b, rng, {}); b.pop();
  b.at(90, 0, 0, -P / 2); MODELS.kid(b, rng, {}); b.pop();
  b.at(0, 0, 0, 0); MODELS.kidWave(b, rng, {}); b.pop();
  b.curve('skipRope', [[-80, 35, 0], [-40, 75, 6], [0, 95, 8], [40, 75, 6], [80, 35, 0]], 0.8, C.red, 16);
  return { solids: [[-110, 0, -30, 110, 110, 30]] };
});
