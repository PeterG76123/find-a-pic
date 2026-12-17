// Hospital: things to find (stethoscopes, clipboards, pill bottles, balloons, grapes and
// get-well cards are new; flower vases and teddies come from the other kits) and the
// hospital itself. Same rules: origin on the floor at the centre of the footprint, front +z.
// None of the things to find appear as scenery (doctors don't wear stethoscopes here).
import { THREE } from './gl.js';
import { C, MODELS, TARGET_INFO, def, pick, rr, tint } from './kit.js';
import { SHAPES } from './kit-decor.js';

const M4 = THREE.Matrix4;
const P = Math.PI;
export const H = { mint: '#cdeee6', mintD: '#a8ddd0', scrub: '#5cb8c9', scrubD: '#3f97a8', theatre: '#9fd8c3', cross: '#e8473f', bedFrame: '#d7dde5', helipad: '#5d6470' };

// ================================================================= things to find
TARGET_INFO.stethoscope = { label: 'Stethoscopes', icon: { rot: 0.4 } };
TARGET_INFO.clipboard = { label: 'Clipboards', icon: { rot: 0.3 } };
TARGET_INFO.pillBottle = { label: 'Pill bottles', icon: { rot: 0.5 } };
TARGET_INFO.balloon = { label: 'Balloons', icon: { rot: 0.785 } };
TARGET_INFO.grapes = { label: 'Bunches of grapes', icon: { rot: 0.5 } };
TARGET_INFO.getWellCard = { label: 'Get-well cards', icon: { rot: 0.785 } };
TARGET_INFO.vaseFlowers = TARGET_INFO.vaseFlowers || { label: 'Flower vases', icon: { rot: 0.785 } };

// A doctor's stethoscope lying flat: two metal ear tubes with black ear tips joining in a Y,
// one coloured tube winding down to the round chest piece. About 22 long.
def('stethoscope', (b, rng) => {
  const col = pick(rng, [C.blue, C.red, C.purple, C.teal, C.pink]), y = 0.6;
  for (const s of [-1, 1]) {
    b.curve('stethEar' + s, [[s * 3.4, y, -11], [s * 3.0, y, -8.5], [s * 1.6, y, -6.2], [0, y, -4.6]], 0.32, C.metal, 12);
    b.sph(s * 3.5, y + 0.25, -11.5, 0.75, C.dark);
  }
  b.sph(0, y, -4.6, 0.6, C.metal);
  b.curve('stethTube', [[0, y, -4.6], [-1.8, y, -1.5], [-2.6, y, 2.5], [-0.5, y, 6], [3.5, y, 6.2], [5.2, y, 3.0], [4.6, y, 0.6]], 0.55, col, 26);
  b.tube([4.6, y, 0.6], [4.6, y, -0.6], 0.42, C.metal, 8);
  b.cyl(4.6, -2.4, 0, 1.3, 2.6, C.metal, 18); b.cyl(4.6, -2.4, 1.3, 1.6, 2.15, C.greyL, 18); b.cyl(4.6, -2.4, 1.6, 1.7, 1.3, C.white, 14);
  return {};
});
def('clipboard', (b, rng) => {
  const col = pick(rng, [C.blue, C.pink, C.red, C.teal]);
  b.box(-6, 0, -9, 6, 0.6, 9, col);
  b.box(-5, 0.6, -7.5, 5, 0.8, 8, C.white);
  b.box(-2.5, 0.6, -9.4, 2.5, 1.8, -7.2, C.metal);
  for (let i = 0; i < 5; i++) b.box(-4, 0.8, -5 + i * 2.6, rr(rng, -1, 3.5), 0.9, -4.5 + i * 2.6, i === 0 ? C.red : C.greyD);
  b.tube([4, 1, -2], [3, 1, 6], 0.3, C.blue, 5);
  return {};
});
def('pillBottle', (b, rng) => {
  b.cyl(0, 0, 0, 7, 2.4, '#f39a3a', 12);
  b.cyl(0, 0, 7, 8.6, 2.6, C.white, 12);
  b.cyl(0, 0, 2, 5.5, 2.46, C.white, 12);
  b.box(-1.2, 3, 2.4, 1.2, 4.5, 2.6, pick(rng, [C.red, C.blue]));
  return {};
});
def('balloon', (b, rng) => { // a get-well balloon on a ribbon, tied to a little weight
  const col = pick(rng, [C.red, C.pink, C.yellow, C.blue, C.purple, C.green, C.orange]);
  b.cyl(0, 0, 0, 3, 2.2, pick(rng, [C.white, C.pink, C.yellow]), 10);
  b.curve('bribbon', [[0, 3, 0], [1.5, 12, 0.5], [-1, 22, 0], [0.5, 30, 0]], 0.25, C.white, 10);
  b.sph(0, 38, 0, 7, col, 8.5, 7, 14, 10);
  b.cone(0, 0, 29.5, 31, 0.8, 1.3, col, 6);
  b.sph(-2.5, 41, 5.5, 1.6, C.white, 2.4, 0.6, 8, 5);
  if (rng() < 0.5) b.at(0, 38, 6.8, 0).shape('heart', SHAPES.HEART, 0, -2, 3, 3, 0, 0.4, C.white).pop();
  return { face: true };
});
def('grapes', (b, rng) => {
  const col = pick(rng, ['#8c5bc4', '#7a4bb0', '#9bd055']);
  b.tube([0, 1, -7], [0, 3, -9], 0.4, C.woodD, 5);
  b.sph(1.5, 3.4, -9, 1.6, C.leaf, 2.2, 0.4, 8, 5);
  const rows = [[0, -6, 3], [-2, -3.5, 4], [2, -3.5, 4], [-3, -0.5, 3], [0, -0.5, 4], [3, -0.5, 3], [-2, 2.5, 3], [2, 2.5, 3], [0, 5, 2]];
  for (const [x, z, n] of rows) for (let k = 0; k < Math.min(2, n - 1); k++) b.sph(x + rr(rng, -0.3, 0.3), 1.6 + k * 2.4, z, 1.7, tint(col, k ? 0.1 : 0), 1.7, 1.7, 8, 6);
  return {};
});
def('getWellCard', (b, rng) => { // a folded card standing up
  const col = pick(rng, [C.yellow, C.pink, C.sky, C.lime, C.orange]);
  b.at(0, 0, -1.5, 0).rot(-0.25, 0, 0).box(-5, 0, -0.2, 5, 13, 0.2, col).pop().pop();
  b.at(0, 0, 1.5, 0).rot(0.25, 0, 0).box(-5, 0, -0.2, 5, 13, 0.2, tint(col, -0.08)).pop().pop();
  b.at(0, 6.5, 3.2, 0).rot(0.25, 0, 0).shape('heart', SHAPES.HEART, 0, 0, 2.6, 2.6, 0, 0.3, C.red).pop().pop();
  b.at(-2.5, 10, 2.6, 0).rot(0.25, 0, 0).box(-1.5, 0, 0, 1.5, 1, 0.3, C.red).pop().pop();
  return { face: true };
});

// ================================================================= small things (scenery)
def('waterJug', (b) => { b.cyl(0, 0, 0, 14, 3.4, C.glass, 12); b.cyl(0, 0, 0.3, 9, 3.1, C.sky, 12); b.box(3.2, 6, -0.6, 5.6, 12, 0.6, C.glass); return {}; });
def('magazineH', (b, rng) => { b.at(0, 0, 0, rng() * P).box(-7, 0, -10, 7, 0.6, 10, pick(rng, [C.red, C.blue, C.yellow, C.green])).box(-5, 0.6, -7, 5, 0.7, -1, C.white).pop(); return {}; });
def('pillTray', (b, rng) => { b.box(-8, 0, -6, 8, 1.5, 6, C.white); for (let i = 0; i < 6; i++) b.cyl(-5 + (i % 3) * 5, -2.5 + Math.floor(i / 3) * 5, 1.5, 2.5, 1.6, C.white, 8); for (let i = 0; i < 4; i++) b.sph(rr(rng, -5, 5), 2.6, rr(rng, -3, 3), 0.6, pick(rng, [C.pink, C.yellow, C.sky])); return {}; });
def('gloveBox', (b, rng) => { b.box(-6, 0, -3.5, 6, 6, 3.5, pick(rng, [C.blue, C.purple, C.white])); b.box(-3, 6, -1, 3, 6.3, 1, C.white); b.sph(0, 6.8, 0, 1.5, C.sky, 2, 0.8, 8, 5); return {}; });
def('handGel', (b) => { b.cyl(0, 0, 0, 10, 2.2, C.white, 10); b.cyl(0, 0, 10, 12, 1.2, C.blue, 8); b.box(0, 11, -0.4, 3.4, 12, 0.4, C.blue); return {}; });
def('kidneyDish', (b) => { b.slab('kidney', [-7, -2, -5, -4, 0, -3, 5, -4, 7, -2, 6, 2, 0, 1, -6, 2], 0, 1.4, C.metal); return {}; });

// ================================================================= furniture
// Hospital bed with a patient lying in it (head at -z), a blanket and a pillow.
def('hospitalBed', (b, rng, o = {}) => {
  const L = 210, W = 100, blanket = o.col || pick(rng, [C.sky, H.mint, C.rose, C.butter, C.lilac]);
  for (const x of [-W / 2 + 6, W / 2 - 6]) for (const z of [-L / 2 + 8, L / 2 - 8]) { b.box(x - 2, 6, z - 2, x + 2, 50, z + 2, C.greyL); b.sph(x, 4, z, 4, C.dark); }
  b.box(-W / 2, 50, -L / 2, W / 2, 56, L / 2, H.bedFrame);
  b.box(-W / 2 + 4, 56, -L / 2 + 4, W / 2 - 4, 68, L / 2 - 4, C.white);
  b.box(-W / 2 - 2, 50, -L / 2 - 4, W / 2 + 2, 100, -L / 2, H.bedFrame);
  b.box(-W / 2 - 2, 50, L / 2, W / 2 + 2, 82, L / 2 + 4, H.bedFrame);
  for (const s of [-1, 1]) b.box(s * (W / 2 + 1) - 1.5, 72, -L / 2 + 30, s * (W / 2 + 1) + 1.5, 84, -L / 2 + 100, C.metal);
  b.sph(0, 74, -L / 2 + 26, 26, C.white, 8, 15);
  if (o.empty) b.box(-W / 2 + 6, 68, -L / 2 + 50, W / 2 - 6, 72, L / 2 - 8, blanket);
  else {
    b.push(new M4().makeTranslation(0, 70, L / 2 - 90).multiply(new M4().makeRotationX(-P / 2))); // head on the pillow
    MODELS.critter(b, rng, {});
    b.pop();
    b.box(-W / 2 + 4, 66, -L / 2 + 78, W / 2 - 4, 92, L / 2 - 4, blanket);
    b.box(-W / 2 + 4, 92, -L / 2 + 78, W / 2 - 4, 93, -L / 2 + 92, C.white);
  }
  b.box(-12, 82, L / 2 + 4, 12, 98, L / 2 + 5, C.white);
  // a clipboard hangs on the foot board, a balloon can be tied to the rail, a teddy tucked
  // in beside the patient
  const slots = { hang_clipboard: [[0, 84, L / 2 + 6, 0, 1.2, P / 2, 0]], hang_balloon: [[W / 2 + 3, 84, -L / 2 + 40, 0, 1]] };
  if (!o.empty) slots.tuck_teddy = [[30, 68, -L / 2 + 40, 0.4, 0.85]];
  // below the over-bed table's height, plus the head and foot boards
  return { slots, solids: [[-W / 2 - 4, 0, -L / 2 - 4, W / 2 + 4, 93, L / 2 + 5], [-W / 2 - 2, 93, -L / 2 - 4, W / 2 + 2, 100, -L / 2]] };
});
def('bedside', (b, rng) => {
  const col = pick(rng, [C.white, C.woodL, H.mint]);
  b.box(-22, 0, -22, 22, 72, 22, col);
  b.box(-20, 50, 22, 20, 68, 23, tint(col, -0.06)); b.box(-6, 58, 23, 6, 60, 25, C.greyD);
  b.box(-20, 6, 22, 20, 44, 23, tint(col, -0.06));
  for (const x of [-18, 18]) for (const z of [-18, 18]) b.sph(x, 2, z, 2.5, C.dark);
  return { tops: [[-20, 20, -20, 20, 72, 1, 'bedside', 2]], solids: [[-22, 0, -22, 22, 72, 25]] };
});
def('dripStand', (b) => {
  b.cyl(0, 0, 0, 3, 16, C.greyD, 5);
  b.cyl(0, 0, 3, 185, 1.4, C.metal, 8);
  b.box(-16, 182, -1, 16, 184, 1, C.metal);
  b.box(-12, 150, -3, -2, 178, 3, '#dff4ff'); b.box(-11, 152, -2.6, -3, 166, 2.6, C.sky);
  b.tube([-7, 150, 0], [-4, 60, 10], 0.4, C.white, 5);
  return { solids: [[-17, 0, -17, 17, 186, 17]] };
});
def('heartMonitor', (b) => {
  b.cyl(0, 0, 0, 3, 18, C.greyD, 5); b.cyl(0, 0, 3, 110, 2, C.metal, 8);
  b.box(-20, 110, -10, 20, 140, 6, C.greyL);
  b.box(-17, 113, 6, 17, 137, 6.4, C.dark);
  const wave = [[-15, 125], [-8, 125], [-6, 131], [-4, 118], [-2, 125], [6, 125], [8, 129], [10, 125], [15, 125]];
  for (let i = 0; i < wave.length - 1; i++) b.tube([wave[i][0], wave[i][1], 6.6], [wave[i + 1][0], wave[i + 1][1], 6.6], 0.5, C.lime, 4);
  b.box(10, 115, 6.4, 15, 119, 6.8, C.red);
  return { solids: [[-21, 0, -18, 21, 141, 18]] };
});
def('wardCurtain', (b, rng, o = {}) => { // a ceiling rail with a gathered curtain (along x)
  const w = o.w || 200, col = o.col || pick(rng, [C.sky, H.mint, C.lilac, C.butter]);
  b.box(-w / 2, 238, -1.5, w / 2, 241, 1.5, C.metal);
  const n = Math.round(w * 0.35 / 8);
  for (let i = 0; i < n; i++) b.box(-w / 2 + i * 8, 40, -3 + (i % 2) * 2, -w / 2 + i * 8 + 8, 236, -1 + (i % 2) * 2, tint(col, i % 2 ? -0.06 : 0));
  return { solids: [[-w / 2, 40, -4, -w / 2 + n * 8, 241, 2]] };
});
def('wheelchair', (b, rng) => {
  const c = pick(rng, [C.blue, C.dark, C.red]);
  for (const s of [-1, 1]) { b.at(s * 26, 30, -4, 0).rot(0, 0, P / 2).ring(0, 0, 0, 28, 1.6, C.dark, 18).pop().pop(); b.sph(s * 18, 6, 26, 5, C.dark); b.box(s * 24 - 1, 40, -8, s * 24 + 1, 70, 16, C.metal); }
  b.box(-22, 44, -18, 22, 49, 18, c);
  b.box(-22, 49, -22, 22, 92, -18, c);
  b.tube([-20, 92, -22], [-20, 98, -32], 1.2, C.metal, 6); b.tube([20, 92, -22], [20, 98, -32], 1.2, C.metal, 6);
  b.box(-16, 14, 24, 16, 16, 34, C.metal);
  return { tops: [[-18, 18, -14, 14, 49, 0.6, 'wheelchair']], solids: [[-30, 0, -34, 30, 44, 36], [-24, 49, -24, 24, 99, -17]] };
});
def('gurney', (b, rng) => {
  for (const x of [-30, 30]) for (const z of [-80, 80]) { b.box(x - 2, 6, z - 2, x + 2, 70, z + 2, C.metal); b.sph(x, 4, z, 4, C.dark); }
  b.box(-34, 70, -95, 34, 78, 95, C.white);
  b.box(-32, 78, -93, 32, 80, 93, H.mint);
  b.sph(0, 84, -75, 18, C.white, 5, 12);
  return { tops: [[-28, 28, -50, 88, 80, 1, 'gurney']], solids: [[-36, 0, -97, 36, 80, 97]] };
});
def('nurseStation', (b, rng, o = {}) => { // curved-front desk with screens (front +z, staff at -z)
  const w = o.w || 320;
  b.box(-w / 2, 0, -40, w / 2, 110, 40, H.mint);
  b.box(-w / 2 - 4, 110, -6, w / 2 + 4, 116, 46, C.woodL);
  b.box(-w / 2, 0, -40, w / 2, 76, -36, C.white);
  b.box(-w / 2 + 4, 72, -36, w / 2 - 4, 76, -4, C.white);
  for (let i = 0; i < Math.round(w / 110); i++) { const x = -w / 2 + 55 + i * 110; b.box(x - 22, 76, -30, x + 22, 106, -26, C.dark); b.box(x - 20, 78, -26, x + 20, 104, -25.6, C.sky); b.box(x - 18, 76, -16, x + 18, 78, -6, C.greyL); }
  b.box(-w / 2 + 10, 40, 40, w / 2 - 10, 60, 40.5, H.scrub);
  b.at(0, 52, 40.6, 0).box(-7, -2, 0, 7, 2, 0.4, C.white).box(-2, -7, 0, 2, 7, 0.4, C.white).pop();
  return { tops: [[-w / 2 + 2, w / 2 - 2, 6, 44, 116, 1, 'nurseDesk'], [-w / 2 + 6, w / 2 - 6, -36, -4, 76, 0.6, 'nurseBack']], solids: [[-w / 2 - 4, 0, -6, w / 2 + 4, 116, 46], [-w / 2, 0, -40, w / 2, 76, -6], [-w / 2, 76, -32, w / 2, 106, -24]] };
});
def('medCart', (b, rng) => {
  const c = pick(rng, [C.blue, H.scrub, C.red, C.yellow]);
  b.box(-30, 10, -22, 30, 100, 22, c);
  for (let i = 0; i < 5; i++) b.box(-28, 16 + i * 16, 22, 28, 28 + i * 16, 23, tint(c, 0.15 + (i % 2) * 0.1));
  b.box(-32, 100, -24, 32, 104, 24, C.white);
  for (const x of [-26, 26]) for (const z of [-18, 18]) b.sph(x, 5, z, 5, C.dark);
  b.tube([-32, 90, -24], [-32, 98, -30], 1, C.metal, 6); b.tube([32, 90, -24], [32, 98, -30], 1, C.metal, 6); b.tube([-32, 98, -30], [32, 98, -30], 1, C.metal, 6);
  return { tops: [[-28, 28, -20, 20, 104, 1, 'cart', 2]], solids: [[-33, 0, -31, 33, 104, 24]] };
});
def('waitingSeats', (b, rng, o = {}) => { // a row of joined seats
  const n = o.n || 4, c = o.col || pick(rng, [C.blue, H.scrub, C.orange, C.green]);
  b.box(-n * 28, 0, -4, n * 28, 4, 4, C.greyD);
  for (const x of [-n * 28 + 10, n * 28 - 10]) b.box(x - 3, 0, -16, x + 3, 40, 16, C.greyD);
  b.box(-n * 28, 38, -20, n * 28, 42, 20, C.metal);
  const tops = [];
  for (let i = 0; i < n; i++) { const x = -n * 28 + 28 + i * 56; b.box(x - 25, 42, -18, x + 25, 48, 20, c); b.box(x - 25, 48, -22, x + 25, 86, -16, c); tops.push([x - 22, x + 22, -14, 18, 48, 0.6, 'seat']); }
  return { tops, solids: [[-n * 28, 0, -22, n * 28, 48, 20], [-n * 28, 48, -22, n * 28, 86, -16]] };
});
def('magazineTable', (b, rng) => {
  b.box(-50, 38, -30, 50, 42, 30, C.woodL);
  for (const x of [-44, 44]) for (const z of [-24, 24]) b.box(x - 2, 0, z - 2, x + 2, 38, z + 2, C.woodD);
  return { tops: [[-48, 48, -28, 28, 42, 1, 'lowTable', 3]], solids: [[-50, 0, -30, 50, 42, 30]] };
});
// Round reception desk (front all the way round, opening at -z).
def('roundDesk', (b, rng, o = {}) => {
  const r = o.r || 130, n = 14;
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5) / n * P * 2;
    if (Math.abs(a - P) < 0.45) continue;
    b.at(Math.sin(a) * r, 0, Math.cos(a) * r, a).box(-r * P / n - 1, 0, -12, r * P / n + 1, 105, 12, i % 2 ? H.mint : tint(H.mint, -0.06)).box(-r * P / n - 2, 105, -16, r * P / n + 2, 110, 16, C.woodL).pop();
  }
  for (let i = 0; i < 3; i++) { const a = -0.8 + i * 0.8; b.at(Math.sin(a) * (r - 30), 76, Math.cos(a) * (r - 30), a + P).box(-18, 0, -2, 18, 26, 2, C.dark).box(-16, 2, -2.4, 16, 24, -2, C.sky).pop(); }
  b.ringFlat(0, 78, 0, r - 26, 14, C.white, 32);
  b.cyl(0, 0, 230, 260, r * 0.7, H.scrub, 24);
  b.at(0, 245, r * 0.7 + 0.2, 0).box(-12, -4, 0, 12, 4, 1, C.white).box(-4, -12, 0, 4, 12, 1, C.white).pop();
  const tops = [];
  for (let i = 0; i < 4; i++) { const a = (i / 4) * P * 2 + P / 4; if (Math.abs(a - P) < 0.6) continue; tops.push([Math.sin(a) * r - 18, Math.sin(a) * r + 18, Math.cos(a) * r - 10, Math.cos(a) * r + 10, 110, 1, 'reception', 2]); }
  return { tops, solids: [[-r - 20, 0, -r - 20, r + 20, 110, r + 20]] };
});
def('pharmacyShelf', (b, rng, o = {}) => { // wall shelves of medicine boxes (no bottles)
  const w = o.w || 200, h = 190, d = 36, tops = [];
  b.box(-w / 2, 0, -d / 2, w / 2, h, -d / 2 + 3, C.white);
  for (const x of [-w / 2, w / 2]) b.box(x - 2, 0, -d / 2, x + 2, h, d / 2, C.white);
  for (let r = 0; r < 5; r++) {
    const y = 10 + r * 36;
    b.box(-w / 2, y - 3, -d / 2, w / 2, y, d / 2, C.white);
    let x = -w / 2 + 4;
    const gap = rr(rng, -w / 2 + 20, w / 2 - 40);
    while (x < w / 2 - 12) {
      if (x > gap && x < gap + 26) { x = gap + 26; continue; }
      const c = pick(rng, [C.white, C.sky, C.pink, C.lime, C.butter]), bw = rr(rng, 8, 14);
      b.box(x, y, -d / 2 + 6, x + bw, y + rr(rng, 10, 20), d / 2 - 8, c); b.box(x, y + 4, d / 2 - 8, x + bw, y + 7, d / 2 - 7.6, pick(rng, [C.red, C.blue, C.green]));
      x += bw + 1;
    }
    tops.push([gap + 2, gap + 24, -d / 2 + 6, d / 2 - 2, y, 1, 'shelf']);
  }
  return { tops, solids: [[-w / 2, 0, -d / 2, w / 2, 2, d / 2], [-w / 2 - 2, 0, -d / 2, -w / 2 + 2, h, d / 2], [w / 2 - 2, 0, -d / 2, w / 2 + 2, h, d / 2], [-w / 2, 0, -d / 2, w / 2, h, -d / 2 + 3]] };
});
def('pharmacyCounter', (b, rng) => {
  b.box(-120, 0, -30, 120, 100, 30, C.white);
  b.box(-124, 100, -34, 124, 106, 34, C.greyL);
  b.box(-120, 30, 30, 120, 60, 30.5, H.scrub);
  b.at(0, 45, 30.6, 0).box(-8, -2.5, 0, 8, 2.5, 0.4, C.white).box(-2.5, -8, 0, 2.5, 8, 0.4, C.white).pop();
  b.box(60, 106, -10, 90, 108, 10, C.dark); b.box(64, 108, -6, 86, 124, -4, C.sky);
  return { tops: [[-118, 50, -28, 30, 106, 1, 'pharmacy']], solids: [[-124, 0, -34, 124, 106, 34], [58, 106, -12, 92, 126, 12]] };
});
def('xrayMachine', (b) => {
  b.box(-50, 0, -100, 50, 70, 100, C.white);
  b.box(-46, 70, -96, 46, 74, 96, H.mint);
  b.box(60, 0, -20, 90, 230, 20, C.greyL);
  b.box(-30, 170, -30, 66, 190, 30, C.greyL);
  b.box(-26, 150, -26, 26, 170, 26, C.white);
  b.box(-12, 146, -12, 12, 150, 12, '#ffe37a');
  return { tops: [], solids: [[-52, 0, -102, 92, 232, 102]] };
});
def('lightbox', (b, rng) => { // x-ray viewing screen on the wall
  b.box(-60, 0, 0, 60, 60, 4, C.greyL);
  for (const x of [-30, 30]) { b.box(x - 26, 6, 4, x + 26, 54, 4.5, '#2b3340'); b.sph(x, 32, 4.6, 12, C.white, 7, 0.2, 10, 6); for (let i = 0; i < 5; i++) b.box(x - 12, 18 + i * 6, 4.6, x + 12, 19.5 + i * 6, 4.8, '#dfe6ef'); }
  return { solids: [[-60, 0, 0, 60, 60, 6]] };
});
def('opTable', (b, rng) => {
  b.cyl(0, 0, 0, 6, 30, C.greyD, 14); b.cyl(0, 0, 6, 70, 8, C.metal, 10);
  b.box(-34, 70, -100, 34, 80, 100, C.greyL); b.box(-32, 80, -98, 32, 84, 98, H.theatre);
  b.push(new M4().makeTranslation(0, 82, 40).multiply(new M4().makeRotationX(-P / 2)));
  MODELS.critter(b, rng, {});
  b.pop();
  b.box(-34, 84, -40, 34, 108, 98, H.theatre);
  return { solids: [[-36, 0, -102, 36, 110, 102]] };
});
def('opLamp', (b) => {
  b.cyl(0, 0, 0, 4, 30, C.greyD, 14); b.cyl(0, 0, 4, 240, 3, C.metal, 8);
  b.tube([0, 240, 0], [70, 230, 0], 2.5, C.metal, 6);
  b.lathe('oplamp', [0.01, 0, 40, 0, 34, 14, 0.01, 18], C.white, 20);
  b.parts[b.parts.length - 1].m.premultiply(new M4().makeTranslation(70, 200, 0));
  for (let i = 0; i < 5; i++) b.sph(70 + Math.sin(i * 1.26) * 20, 199.5, Math.cos(i * 1.26) * 20, 7, '#fff6cf', 7, 1, 10, 6);
  return { solids: [[-30, 0, -30, 30, 240, 30], [30, 195, -42, 112, 240, 42]] };
});
def('instrumentTray', (b, rng) => {
  b.cyl(0, 0, 0, 90, 2, C.metal, 8); b.cyl(0, 0, 0, 3, 20, C.greyD, 12);
  b.box(-35, 90, -25, 35, 94, 25, C.metal);
  b.box(-33, 94, -23, 33, 94.5, 23, C.sky);
  for (let i = 0; i < 5; i++) b.box(-25 + i * 11, 94.5, -12, -22 + i * 11, 95.5, 12, C.greyL);
  return { solids: [[-36, 0, -26, 36, 96, 26]] };
});
def('babyCot', (b, rng) => { // see-through hospital cot with a baby in a blanket
  b.box(-36, 0, -24, 36, 6, 24, C.greyD);
  b.cyl(0, 0, 6, 60, 3, C.metal, 8);
  b.box(-34, 60, -22, 34, 64, 22, C.white);
  for (const z of [-22, 22]) b.box(-34, 64, z - 1, 34, 84, z + 1, '#dff4ff');
  for (const x of [-34, 34]) b.box(x - 1, 64, -22, x + 1, 84, 22, '#dff4ff');
  const c = pick(rng, [C.sky, C.pink, C.butter, H.mint]);
  b.sph(4, 70, 0, 16, c, 6, 11);
  b.sph(-18, 72, 0, 8, pick(rng, [C.tan, C.peach, C.pink, C.white, C.greyL]));
  b.sph(-19, 77, 0, 7, c, 4, 7);
  b.sph(-14, 72, 3, 1, C.ink, 1, 0.5, 6, 4); b.sph(-14, 72, -3, 1, C.ink, 1, 0.5, 6, 4);
  b.box(-36, 84, -23, -6, 90, -22, C.white);
  return { solids: [[-37, 0, -25, 37, 90, 25]] };
});
def('crutches', (b) => { for (const s of [-1, 1]) { b.tube([s * 6, 0, 0], [s * 3, 120, -14], 1.4, C.metal, 6); b.box(s * 3 - 6, 120, -16, s * 3 + 6, 124, -12, C.greyD); b.box(s * 4 - 4, 70, -9, s * 4 + 4, 74, -5, C.greyD); } return { solids: [[-12, 0, -20, 12, 126, 4]] }; });
def('handGelStand', (b) => { b.cyl(0, 0, 0, 3, 18, C.greyD, 10); b.cyl(0, 0, 3, 110, 2, C.greyL, 8); b.box(-10, 110, -6, 10, 140, 6, C.white); b.box(-4, 104, 2, 4, 110, 6, C.greyD); b.box(-8, 126, 6, 8, 136, 6.3, C.blue); return {}; });
def('coffeeKiosk', (b, rng) => {
  b.box(-90, 0, -45, 90, 100, 45, C.woodD);
  b.box(-94, 100, -49, 94, 106, 49, C.woodL);
  b.box(-90, 30, 45, 90, 70, 45.4, C.butter);
  for (const x of [-60, -20]) { b.box(x - 14, 106, -40, x + 14, 146, -14, C.dark); b.box(x - 10, 116, -14, x + 10, 120, -10, C.metal); }
  for (let i = 0; i < 6; i++) b.cyl(30 + (i % 3) * 14, -30 + Math.floor(i / 3) * 14, 106, 118, 5, C.white, 10);
  b.cyl(-90, -45, 0, 220, 3, C.greyD, 8); b.cyl(90, -45, 0, 220, 3, C.greyD, 8);
  b.box(-96, 220, -60, 96, 226, 52, C.red); b.box(-60, 200, -48, 60, 220, -45, C.cream);
  return { tops: [[-88, 10, 10, 46, 106, 1, 'kiosk']], solids: [[-94, 0, -49, 94, 106, 49], [-60, 106, -45, -6, 148, -10], [24, 106, -40, 66, 120, -10], [-96, 196, -60, 96, 226, 52]] };
});
// Outside
def('ambulance', (b, rng) => {
  const L = 560, W = 210;
  b.box(-W / 2, 30, -L / 2, W / 2, 250, L / 2 - 150, C.white);
  b.box(-W / 2 + 4, 30, L / 2 - 150, W / 2 - 4, 170, L / 2 - 10, C.white);
  b.box(-W / 2 + 10, 110, L / 2 - 90, W / 2 - 10, 165, L / 2 - 88, C.glass);
  for (const s of [-1, 1]) {
    b.box(s * W / 2 - s * 0.5, 120, L / 2 - 140, s * W / 2 + s * 0.5, 160, L / 2 - 95, C.glass);
    b.box(s * W / 2 - s * 0.5, 80, -L / 2 + 20, s * W / 2 + s * 0.5, 100, L / 2 - 150, H.cross);
    b.at(s * (W / 2 + 0.6), 175, -40, s * P / 2).box(-24, -7, 0, 24, 7, 0.5, H.cross).box(-7, -24, 0, 7, 24, 0.5, H.cross).pop();
    for (const z of [-L / 2 + 90, L / 2 - 90]) b.at(s * (W / 2 - 10), 38, z, 0).rot(0, 0, P / 2).cyl(0, 0, -14, 14, 38, C.dark, 18).cyl(0, 0, -14.5, 14.5, 18, C.greyL, 12).pop().pop();
  }
  b.box(-70, 250, -60, -30, 266, -20, C.blue); b.box(30, 250, -60, 70, 266, -20, H.cross);
  b.box(-W / 2, 250, -L / 2, W / 2, 252, L / 2 - 150, C.greyL);
  b.box(-W / 2 + 10, 40, L / 2 - 10, W / 2 - 10, 70, L / 2 - 4, C.greyD);
  for (const s of [-1, 1]) b.sph(s * 70, 90, L / 2 - 9, 14, C.yellow, 14, 4);
  return { tops: [], solids: [[-W / 2 - 4, 0, -L / 2, W / 2 + 4, 266, L / 2]] };
});
def('helipad', (b) => {
  b.cyl(0, 0, 0, 3, 400, H.helipad, 40);
  b.ringFlat(0, 3, 0, 360, 8, C.yellow, 40);
  b.box(-70, 3, -110, -40, 4, 110, C.white); b.box(40, 3, -110, 70, 4, 110, C.white); b.box(-40, 3, -15, 40, 4, 15, C.white);
  for (let i = 0; i < 16; i++) { const a = i * P / 8; b.sph(Math.sin(a) * 390, 4, Math.cos(a) * 390, 6, i % 2 ? C.lime : C.white, 6, 3, 8, 5); }
  return { tops: [], solids: [] };
});
def('helicopter', (b, rng) => {
  const c = pick(rng, [C.red, C.yellow, C.orange]);
  b.sph(0, 140, 0, 90, c, 75, 140, 20, 14);
  b.sph(0, 150, 90, 55, C.glass, 50, 60, 16, 10);
  b.tube([0, 160, -120], [0, 190, -340], 22, c, 10, 10);
  b.box(-4, 180, -360, 4, 250, -320, c);
  b.at(10, 220, -340, 0).rot(0, 0, P / 2).cyl(0, 0, 0, 4, 45, C.dark, 12).pop().pop();
  for (const s of [-1, 1]) { b.tube([s * 60, 70, -80], [s * 60, 0, -80], 4, C.greyD, 6); b.tube([s * 60, 70, 80], [s * 60, 0, 80], 4, C.greyD, 6); b.box(s * 60 - 5, 0, -140, s * 60 + 5, 8, 140, C.greyD); }
  b.cyl(0, 0, 210, 240, 14, C.greyD, 12);
  for (let i = 0; i < 4; i++) { const a = i * P / 2 + 0.3; b.at(0, 238, 0, a).box(-8, 0, 0, 8, 3, 330, C.dark).pop(); }
  b.box(-91, 130, -40, -90, 160, 40, C.white).box(90, 130, -40, 91, 160, 40, C.white);
  b.at(91.5, 150, -10, P / 2).box(-20, -6, 0, 20, 6, 0.5, H.cross).box(-6, -20, 0, 6, 20, 0.5, H.cross).pop();
  return { solids: [[-95, 0, -380, 95, 250, 150]] };
});
def('trafficCone', (b) => { b.box(-14, 0, -14, 14, 3, 14, C.orange); b.cone(0, 0, 3, 50, 11, 1.5, C.orange, 12); b.cone(0, 0, 22, 32, 7.3, 5.5, C.white, 12); return {}; });
def('hospitalSign', (b) => {
  for (const x of [-80, 80]) b.box(x - 5, 0, -5, x + 5, 160, 5, C.greyD);
  b.box(-100, 100, -6, 100, 170, 6, C.white);
  b.box(-92, 108, 6, 92, 162, 7, H.scrubD);
  b.at(-60, 135, 7.2, 0).box(-14, -4.5, 0, 14, 4.5, 0.5, C.white).box(-4.5, -14, 0, 4.5, 14, 0.5, C.white).pop();
  for (let i = 0; i < 3; i++) b.box(-30, 150 - i * 14, 7, 70 - i * 18, 156 - i * 14, 7.4, C.white);
  return { solids: [[-102, 0, -8, 102, 172, 8]] };
});

// A patient sitting in a wheelchair.
def('wheelchairPatient', (b, rng) => {
  MODELS.wheelchair(b, rng, {});
  b.at(0, -6, -8, 0); MODELS.critterSit(b, rng, {}); b.pop();
  return { tops: [], solids: [[-30, 0, -34, 30, 150, 36]] };
});

// Over-bed table on wheels (slides across the bed; the top is a surface).
def('overbedTable', (b, rng) => {
  const c = pick(rng, [C.woodL, C.white, H.mint]);
  b.box(-30, 0, -20, -24, 4, 20, C.greyD);
  for (const z of [-16, 16]) b.sph(-27, 3, z, 3, C.dark);
  b.box(-29, 4, -3, -25, 96, 3, C.metal);
  b.box(-34, 96, -22, 34, 100, 22, c);
  return { tops: [[-32, 32, -20, 20, 100, 1, 'overbed', 2]], solids: [[-31, 0, -21, -23, 96, 21], [-34, 96, -22, 34, 100, 22]] };
});

// ================================================================= more hospital life
// Coat stand with white coats; stethoscopes can hang from its hooks.
def('coatStand', (b, rng) => {
  b.cyl(0, 0, 0, 3, 24, C.greyD, 14); b.cyl(0, 0, 3, 180, 2, C.metal, 8);
  const slots = [];
  for (let i = 0; i < 4; i++) {
    const a = i * P / 2 + 0.4;
    b.tube([0, 172, 0], [Math.sin(a) * 14, 176, Math.cos(a) * 14], 1, C.metal, 6);
    if (i < 2) { b.push(new M4().makeTranslation(Math.sin(a) * 12, 0, Math.cos(a) * 12).multiply(new M4().makeRotationY(a))); b.box(-14, 90, -4, 14, 172, 4, C.white); b.box(-3, 110, 4, 3, 170, 5, C.greyL); b.pop(); }
    else slots.push([Math.sin(a) * 15, 150, Math.cos(a) * 15, a, 1.2, P / 2, 0]);
  }
  return { solids: [[-26, 0, -26, 26, 182, 26]], slots: { hang_stethoscope: slots } };
});
def('oxygenTank', (b) => { b.box(-16, 0, -12, 16, 6, 12, C.greyD); for (const z of [-8, 8]) b.sph(-12, 3, z, 3, C.dark); b.cyl(0, 0, 6, 90, 9, C.lime, 14); b.lathe('o2top', [9, 0, 6, 8, 2, 12, 0.01, 12], C.lime, 12); b.parts[b.parts.length - 1].m.premultiply(new M4().makeTranslation(0, 90, 0)); b.cyl(0, 0, 102, 110, 2.4, C.metal, 8); b.cyl(4, 0, 104, 107, 3, C.white, 10); b.tube([-16, 6, 0], [-18, 70, 0], 1.2, C.metal, 6); return {}; });
def('privacyScreen', (b, rng) => { const c = pick(rng, [C.sky, H.mint, C.lilac]); for (let i = 0; i < 3; i++) { const x = -60 + i * 60, a = i === 1 ? 0 : (i ? 0.4 : -0.4); b.at(x, 0, i === 1 ? 0 : 10, a); b.box(-29, 15, -1, 29, 170, 1, c); b.box(-30, 10, -2, 30, 15, 2, C.metal); b.box(-30, 170, -2, 30, 174, 2, C.metal); for (const s of [-1, 1]) b.box(s * 29 - 1, 0, -2, s * 29 + 1, 174, 2, C.metal); b.pop(); } return { solids: [[-92, 0, -14, 92, 175, 24]] }; });
def('mealTrolley', (b, rng) => {
  b.box(-45, 10, -30, 45, 120, 30, C.metal);
  for (let i = 0; i < 6; i++) { b.box(-42, 18 + i * 16, 30, 42, 28 + i * 16, 31, C.greyL); b.box(-38, 26 + i * 16, 30.5, 38, 28 + i * 16, 33, pick(rng, [C.orange, C.blue, C.green])); }
  for (const x of [-38, 38]) for (const z of [-24, 24]) b.sph(x, 5, z, 5, C.dark);
  b.box(-46, 120, -31, 46, 124, 31, C.greyL);
  return { tops: [[-43, 43, -28, 28, 124, 0.8, 'cart', 2]], solids: [[-46, 0, -31, 46, 124, 34]] };
});
def('linenCart', (b, rng) => {
  b.box(-40, 10, -25, 40, 90, 25, C.white); b.box(-40, 70, -25, 40, 90, 25, C.sky);
  for (let i = 0; i < 4; i++) b.box(-34 + i * 17, 90, -18, -20 + i * 17, 90 + rr(rng, 8, 14), 18, pick(rng, [C.white, C.sky, H.mint]));
  for (const x of [-34, 34]) for (const z of [-20, 20]) b.sph(x, 5, z, 5, C.dark);
  return {};
});
def('tissue', (b, rng) => { b.sph(rr(rng, -2, 2), 1.5, 0, 4, C.white, 1.8, 3.4, 10, 6); b.sph(3, 1.2, 2, 2.6, C.white, 1.2, 2.4, 8, 5); return {}; });
def('petals', (b, rng) => { for (let i = 0; i < 6; i++) b.at(rr(rng, -8, 8), 0.2, rr(rng, -8, 8), rng() * P).sph(0, 0, 0, 1.6, pick(rng, [C.pink, C.red, C.yellow, C.white]), 0.2, 1, 6, 4).pop(); return {}; });
def('cottonBalls', (b, rng) => { for (let i = 0; i < 3; i++) b.sph(rr(rng, -4, 4), 1.4, rr(rng, -4, 4), 1.6, C.white); return {}; });
def('wrapper', (b, rng) => { const c = pick(rng, [C.red, C.yellow, C.blue, C.purple]); b.at(0, 0.4, 0, rng() * P).box(-4, 0, -2, 4, 0.6, 2, c).sph(-4.5, 0.3, 0, 1, c, 0.6, 1.4, 6, 4).sph(4.5, 0.3, 0, 1, c, 0.6, 1.4, 6, 4).pop(); return {}; });
