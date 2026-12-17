// Apartments: things to find (balls of wool, game controllers, slippers, toothbrushes,
// reading glasses and odd socks are new; TV remotes and keys come from the other kits) and
// the furniture of the flats. Same rules: origin on the floor at the centre of the
// footprint, front +z. None of the things to find appear as scenery.
import { THREE } from './gl.js';
import { C, MODELS, TARGET_INFO, def, pick, rr, tint } from './kit.js';

const M4 = THREE.Matrix4;
const P = Math.PI;
const BRIGHT = [C.red, C.blue, C.yellow, C.green, C.orange, C.purple, C.teal, C.pink];
const SOFT = [C.butter, C.mint, C.rose, C.sky, C.lilac, C.peach, C.cream];

// ================================================================= things to find
TARGET_INFO.remote = { label: 'TV remotes', icon: { rot: 0.5 } };
TARGET_INFO.yarnBall = { label: 'Balls of wool', icon: { rot: 0.5 } };
TARGET_INFO.gameController = { label: 'Game controllers', icon: { rot: 0.9 } };
TARGET_INFO.slipper = { label: 'Slippers', icon: { rot: 2.2 } };
TARGET_INFO.toothbrush = { label: 'Toothbrushes', icon: { rot: 0.5 } };
TARGET_INFO.specs = { label: 'Reading glasses', icon: { rot: 0.785 } };
TARGET_INFO.oddSock = { label: 'Odd socks', icon: { rot: 0.4 } };
TARGET_INFO.carKeys = TARGET_INFO.carKeys || { label: 'Keys', icon: { rot: 0.4 } };

def('yarnBall', (b, rng) => {
  const c = pick(rng, [C.red, C.pink, C.purple, C.teal, C.yellow, C.lime, C.orange, C.sky]);
  b.sph(0, 5, 0, 5, c, 5, 5, 14, 10);
  for (let i = 0; i < 4; i++) b.at(0, 5, 0, i * 0.8).rot(0.5 + i * 0.3, 0, 0).ring(0, 0, 0, 5.05, 0.35, tint(c, -0.15), 14).pop().pop();
  b.curve('yarnTail', [[4, 1.5, 2], [8, 0.4, 4], [12, 0.4, 2], [15, 0.4, 5]], 0.35, c, 8);
  if (rng() < 0.6) { b.tube([-6, 9, -3], [6, 3, 4], 0.45, C.woodL, 6); b.tube([-5, 3, 5], [6, 9, -4], 0.45, C.woodL, 6); }
  return {};
});
// A game controller (front +z), about 15 wide: a rounded body with two grips curving down,
// a cross pad, four coloured buttons, two thumb sticks and shoulder buttons.
def('gameController', (b, rng) => {
  const c = pick(rng, [C.red, C.blue, C.purple, C.teal, C.lime, C.white]), dk = c === C.white ? C.greyD : tint(c, -0.35);
  b.inkGroup();
  b.sph(0, 1.9, -0.4, 5.6, c, 1.7, 3.0, 18, 10);
  for (const s of [-1, 1]) b.push(new M4().makeTranslation(s * 4.3, 1.5, 2.2).multiply(new M4().makeRotationY(s * 0.45))).sph(0, 0, 0, 2.3, c, 1.6, 3.6, 14, 8).pop();
  b.inkGroup(false);
  b.box(-5.6, 3.4, -1.3, -4.9, 3.95, 0.9, C.dark); b.box(-6.35, 3.4, -0.55, -4.15, 3.95, 0.15, C.dark);
  const bc = [C.green, C.red, C.blue, C.yellow];
  [[4.9, -1.2], [5.9, -0.2], [4.9, 0.8], [3.9, -0.2]].forEach(([x, z], i) => b.sph(x, 3.6, z, 0.55, bc[i], 0.4, 0.55));
  for (const x of [-2.0, 2.0]) { b.cyl(x, 1.4, 3.2, 3.9, 1.05, dk, 12); b.cyl(x, 1.4, 3.9, 4.4, 0.9, C.greyD, 12); }
  b.box(-0.9, 3.5, -1.6, -0.2, 3.65, -1.1, C.greyL); b.box(0.2, 3.5, -1.6, 0.9, 3.65, -1.1, C.greyL);
  for (const s of [-1, 1]) b.box(s * 4.6 - 1.4, 2.3, -3.6, s * 4.6 + 1.4, 3.1, -2.7, dk);
  return {};
});
// A fluffy house slipper (front +z), about 22 long: a thick sole, a soft closed toe, the
// opening at the heel with its pale lining, and a pom-pom on top.
def('slipper', (b, rng) => {
  const c = pick(rng, [C.pink, C.sky, C.lilac, C.red, C.teal, C.lime]);
  b.cyl(0, 0, 0, 1.4, 4.3, tint(c, -0.3), 18, 10.5);
  b.cyl(0, 0, 1.4, 1.9, 4.1, C.cream, 18, 10.2);
  b.sph(0, 1.9, 4.4, 4.2, c, 3.2, 5.2, 16, 10); // the toe, closed over the front
  b.cyl(0, -4.6, 1.9, 2.2, 3.4, tint(c, 0.6), 16, 4.4); // the soft lining at the open heel
  b.box(-4.0, 1.9, -0.9, 4.0, 3.4, 0.0, c); // the edge of the toe cover
  b.sph(0, 5.0, 7.0, 1.4, C.white, 1.2, 1.4, 10, 8);
  return {};
});
def('toothbrush', (b, rng) => {
  const c = pick(rng, BRIGHT);
  b.at(0, 0.7, 0, 0).rot(0, 0, P / 2).cyl(0, 0, -9, 6, 0.75, c, 8).pop().pop();
  b.box(6, 0.2, -0.7, 9.5, 1.2, 0.7, c);
  b.box(6.4, 1.2, -0.6, 9.2, 3, 0.6, C.white);
  b.box(6.4, 2.4, -0.62, 9.2, 3, 0.62, pick(rng, [C.sky, C.white, C.mint]));
  b.box(-6, 1.2, -0.8, -2, 1.6, 0.8, tint(c, 0.4));
  return {};
});
def('specs', (b, rng) => {
  const fr = pick(rng, [C.red, C.blue, C.purple, C.teal, '#e0b84a']);
  for (const s of [-1, 1]) {
    b.ringFlat(s * 3.4, 0.6, 0, 2.6, 0.4, fr, 16);
    b.cyl(s * 3.4, 0, 0.45, 0.6, 2.3, '#e6f6ff', 14);
    b.box(s * 6 - 0.3, 0.3, 0, s * 6 + 0.3, 0.9, 7, fr);
  }
  b.box(-0.9, 0.5, -0.2, 0.9, 0.9, 0.2, fr);
  return { face: true };
});
def('oddSock', (b, rng) => {
  const c = pick(rng, BRIGHT), c2 = pick(rng, [C.white, C.yellow, C.navy]);
  b.slab('sock', [-2.5, -9, 2.5, -9, 2.5, 3, 7.5, 3, 8, 6.5, 2, 7, -2.5, 6], 0, 1.4, c);
  b.box(-2.6, 0, -9.2, 2.6, 1.6, -7, c2);
  for (let i = 0; i < 3; i++) b.box(-2.55, 0.1, -5 + i * 3, 2.55, 1.5, -4 + i * 3, c2);
  b.sph(6.5, 1, 5, 1.6, c2, 1.6, 0.8, 8, 5);
  return {};
});

// ================================================================= furniture
def('doubleBed', (b, rng, o = {}) => { // head at -z
  const W = 160, L = 210, duvet = o.col || pick(rng, [...SOFT, C.blue, C.teal, C.white]), frame = pick(rng, [C.woodL, C.wood, C.white, C.greyD]);
  b.box(-W / 2, 0, -L / 2, W / 2, 30, L / 2, frame);
  b.box(-W / 2, 0, -L / 2 - 6, W / 2, 100, -L / 2, frame);
  b.box(-W / 2 + 3, 30, -L / 2 + 2, W / 2 - 3, 48, L / 2 - 2, C.white);
  for (const s of [-1, 1]) b.sph(s * 38, 54, -L / 2 + 26, 32, C.white, 8, 16);
  b.box(-W / 2 + 1, 46, -L / 2 + 55, W / 2 - 1, 56, L / 2, duvet);
  b.box(-W / 2 + 1, 22, -L / 2 + 55, W / 2 - 1, 46, L / 2 + 1, duvet);
  if (rng() < 0.5) b.box(-W / 2 + 1, 56, L / 2 - 50, W / 2 - 1, 58, L / 2 - 20, tint(duvet, -0.15));
  if (o.sleeper) { b.push(new M4().makeTranslation(rr(rng, -30, 30), 52, L / 2 - 100).multiply(new M4().makeRotationX(-P / 2))); MODELS.critter(b, rng, {}); b.pop(); }
  return { tops: [[-W / 2 + 6, W / 2 - 6, -L / 2 + 62, L / 2 - 8, 56, 0.8, 'bed', 2]], solids: [[-W / 2, 0, -L / 2 - 6, W / 2, 56, L / 2 + 1], [-W / 2, 56, -L / 2 - 6, W / 2, 100, -L / 2]] };
});
def('nightstand', (b, rng) => {
  const c = pick(rng, [C.woodL, C.white, C.wood, C.mint]);
  b.box(-22, 0, -20, 22, 52, 20, c);
  b.box(-20, 30, 20, 20, 48, 21, tint(c, -0.06)); b.box(-4, 38, 21, 4, 40, 23, C.greyD);
  return { tops: [[-20, 20, -18, 18, 52, 1, 'bedside', 2]], solids: [[-22, 0, -20, 22, 52, 21]] };
});
def('wardrobe', (b, rng) => {
  const c = pick(rng, [C.woodL, C.white, C.wood]);
  b.box(-60, 0, -30, 60, 200, 30, c);
  b.box(-1, 8, 30, 1, 192, 31, tint(c, -0.2));
  for (const x of [-8, 8]) b.box(x - 1, 90, 30, x + 1, 110, 33, C.greyD);
  if (rng() < 0.6) for (let i = 0; i < 2; i++) b.box(-50 + i * 50, 200, -20, -10 + i * 50, 200 + rr(rng, 15, 30), 20, pick(rng, [C.card, C.white, C.blue]));
  return { tops: [], solids: [[-60, 0, -30, 60, 230, 33]] };
});
def('tvUnit', (b, rng) => { // low TV unit with a flat TV (front +z)
  const c = pick(rng, [C.woodL, C.white, C.wood, C.mint]);
  b.box(-80, 0, -22, 80, 45, 22, c);
  for (const x of [-40, 40]) b.box(x - 36, 6, 22, x + 36, 40, 23, tint(c, -0.08));
  b.box(-6, 45, -10, 6, 50, 4, C.dark); b.box(-2, 50, -4, 2, 62, 0, C.dark);
  b.box(-60, 62, -6, 60, 130, -2, C.dark); b.box(-56, 66, -2, 56, 126, -1.6, pick(rng, [C.sky, C.navy, C.teal]));
  b.box(30, 45, -16, 55, 52, 0, C.greyD);
  return { tops: [[-78, 78, 2, 20, 45, 1, 'tvStand', 2]], solids: [[-80, 0, -22, 80, 45, 22], [-62, 45, -12, 62, 132, 2]] };
});
def('bathtub', (b, rng) => {
  b.box(-80, 0, -38, 80, 56, 38, C.white);
  b.box(-72, 20, -30, 72, 56.5, 30, '#cfeaf7');
  b.box(-72, 40, -30, 72, 46, 30, C.sky);
  for (let i = 0; i < 5; i++) b.sph(rr(rng, -50, 50), 47, rr(rng, -20, 20), rr(rng, 5, 9), C.white, 4, rr(rng, 5, 9), 10, 6);
  b.tube([-74, 56, 0], [-74, 74, 0], 1.6, C.metal, 8); b.tube([-74, 74, 0], [-64, 74, 0], 1.6, C.metal, 8);
  return { tops: [[-78, 78, 31, 37, 56, 0.6, 'bathEdge'], [-78, -60, -36, 36, 56, 0.6, 'bathEdge']], solids: [[-80, 0, -38, 80, 56, 38]] };
});
def('toilet', (b) => {
  b.box(-18, 0, -30, 18, 80, -14, C.white);
  b.cyl(0, 0, 0, 38, 15, C.white, 14, 20);
  b.cyl(0, 0, 38, 41, 17, C.white, 14, 22);
  b.box(-6, 72, -26, 6, 82, -20, C.metal);
  return { tops: [[-16, 16, -29, -16, 80, 0.6, 'cistern']], solids: [[-18, 0, -30, 18, 41, 22], [-18, 41, -30, 18, 80, -14]] };
});
def('vanity', (b, rng) => { // basin on a cupboard, mirror above (wall unit, back -z)
  const c = pick(rng, [C.white, C.woodL, C.mint, C.sky]);
  b.box(-45, 0, -25, 45, 80, 25, c);
  b.box(-47, 80, -27, 47, 84, 27, C.white);
  b.cyl(0, 0, 84, 90, 16, C.white, 16, 12); b.cyl(0, 0, 88, 90.2, 13, '#cfeaf7', 16, 9);
  b.tube([0, 84, -20], [0, 98, -20], 1.2, C.metal, 6); b.tube([0, 98, -20], [0, 98, -12], 1.2, C.metal, 6);
  b.box(-38, 100, -27, 38, 170, -24, C.glass); b.box(-40, 98, -28, 40, 172, -26, C.metal);
  b.cyl(30, -15, 84, 96, 3, pick(rng, [C.pink, C.lime, C.white]), 10);
  return { tops: [[-44, -18, -24, 24, 84, 1, 'vanity', 2], [18, 44, -24, 6, 84, 1, 'vanity', 1]], solids: [[-47, 0, -27, 47, 84, 27], [-16, 84, -24, 16, 92, 12], [-40, 84, -28, 40, 172, -20]] };
});
def('showerCubicle', (b) => {
  b.box(-45, 0, -45, 45, 8, 45, C.white);
  b.box(-45, 8, 44, 45, 200, 45, '#dff4ff'); b.box(44, 8, -45, 45, 200, 45, '#dff4ff');
  b.tube([-40, 8, -40], [-40, 190, -40], 1.2, C.metal, 6); b.cyl(-34, -34, 182, 186, 8, C.metal, 12);
  return { solids: [[-45, 0, -45, 45, 200, 45]] };
});
def('towelRail', (b, rng) => { b.box(-30, 100, 0, 30, 102, 6, C.metal); b.box(-24, 70, 2, 24, 102, 5, pick(rng, [C.pink, C.sky, C.white, C.yellow, C.mint])); return { solids: [[-30, 70, 0, 30, 102, 6]] }; });
def('washer', (b, rng) => {
  b.box(-30, 0, -30, 30, 85, 30, C.white);
  b.cyl(0, 30, 40, 41, 18, C.greyL, 18); b.at(0, 40, 30.5, 0).rot(P / 2, 0, 0).cyl(0, 0, 0, 1, 18, C.greyL, 18).cyl(0, 0, 1, 1.4, 14, '#9fc8e0', 18).pop().pop();
  b.box(-26, 74, 30, 10, 82, 31, C.greyL); b.cyl(18, 30, 76, 80, 3, C.dark, 10);
  return { tops: [[-28, 28, -28, 28, 85, 1, 'laundry', 2]], solids: [[-30, 0, -30, 30, 85, 31]] };
});
def('laundryBasket', (b, rng) => {
  b.cyl(0, 0, 0, 40, 22, C.cream, 16); b.ringFlat(0, 40, 0, 22, 1.5, C.woodL, 16);
  for (let i = 0; i < 5; i++) b.sph(rr(rng, -12, 12), rr(rng, 38, 48), rr(rng, -12, 12), rr(rng, 8, 12), pick(rng, [...BRIGHT, C.white]), 4, 10);
  return { slots: { tuck_oddSock: [[rr(rng, -6, 6), 47, rr(rng, -6, 6), rng() * P, 1]] } };
});
def('clothesRack', (b, rng) => {
  for (const x of [-60, 60]) { b.tube([x, 0, -20], [x, 100, 0], 1.2, C.metal, 6); b.tube([x, 0, 20], [x, 100, 0], 1.2, C.metal, 6); }
  for (const y of [100, 85]) b.tube([-60, y, y > 90 ? 0 : 10], [60, y, y > 90 ? 0 : 10], 1, C.metal, 6);
  const slots = [];
  for (let i = 0; i < 6; i++) { if (rng() < 0.4) { slots.push([-47 + i * 19, 91, 1, 0, 1, P / 2, 0]); continue; } b.box(-54 + i * 19, 60, -1, -40 + i * 19, 100, 1, pick(rng, [...BRIGHT, C.white])); }
  return { slots: { hang_oddSock: slots } }; // an odd sock can hang on the airer
});
def('catTree', (b, rng) => {
  const c = pick(rng, [C.tan, C.grey, C.cream]);
  b.box(-35, 0, -35, 35, 6, 35, c);
  b.cyl(-10, -10, 6, 130, 6, C.tan, 10); b.cyl(15, 15, 6, 80, 6, C.tan, 10);
  b.cyl(15, 15, 80, 88, 22, c, 16); b.cyl(-10, -10, 130, 138, 25, c, 16);
  b.lathe('catHole', [0.01, 0, 24, 0, 24, 36, 18, 44, 0.01, 46], c, 14); b.parts[b.parts.length - 1].m.premultiply(new M4().makeTranslation(-14, 50, 10));
  b.at(-10, 138, -10, rng() * P); MODELS.sleepyCat(b, rng, {}); b.pop();
  return { solids: [[-36, 0, -36, 36, 150, 36]] };
});
def('weights', (b, rng) => {
  b.box(-50, 0, -15, 50, 40, 15, C.dark);
  for (let i = 0; i < 4; i++) { const x = -36 + i * 24; b.at(x, 44, 0, 0).rot(0, 0, P / 2).cyl(0, 0, -6, 6, 6 + i, C.greyD, 12).pop().pop(); }
  b.box(-60, 0, 30, 60, 1, 90, pick(rng, [C.purple, C.teal, C.pink]));
  return { solids: [[-50, 0, -15, 50, 56, 15]] };
});
def('exerciseBike', (b, rng) => {
  const c = pick(rng, [C.red, C.dark, C.blue]);
  b.box(-10, 0, -50, 10, 6, 50, C.dark);
  b.tube([0, 6, -30], [0, 70, -20], 3, c, 8); b.tube([0, 6, 20], [0, 100, 30], 3, c, 8);
  b.box(-12, 70, -30, 12, 76, -10, C.dark); b.box(-20, 100, 28, 20, 104, 32, C.dark);
  b.at(0, 30, 10, 0).rot(0, 0, P / 2).cyl(0, 0, -4, 4, 18, C.greyD, 16).pop().pop();
  return { solids: [[-22, 0, -52, 22, 106, 52]] };
});
def('easelCanvas', (b, rng) => MODELS.easelArt(b, rng, {}));
def('canvasStack', (b, rng) => { for (let i = 0; i < 4; i++) b.at(0, 0, i * 4, -0.15).box(-30 + i * 2, 0, -1, 30 - i * 2, 60 - i * 6, 1, pick(rng, [C.white, ...SOFT])).pop(); return {}; });
def('guitarStand', (b, rng) => {
  const c = pick(rng, [C.red, C.wood, C.dark, C.yellow]);
  b.box(-15, 0, -10, 15, 4, 10, C.dark); b.tube([0, 4, -8], [0, 30, -8], 1, C.dark, 6);
  b.push(new M4().makeTranslation(0, 10, 0).multiply(new M4().makeRotationX(-0.25)));
  b.sph(0, 18, 0, 17, c, 16, 5); b.sph(0, 40, 0, 13, c, 12, 5);
  b.box(-2.5, 40, 4, 2.5, 90, 7, C.woodD); b.box(-4, 88, 3, 4, 102, 7, C.woodD);
  b.pop();
  return { solids: [[-18, 0, -14, 18, 110, 14]] };
});
def('recordPlayer', (b, rng) => {
  b.box(-60, 0, -22, 60, 60, 22, C.woodD);
  for (let i = 0; i < 10; i++) b.box(-54 + i * 3, 6, -18, -52 + i * 3, 52, 18, pick(rng, [C.red, C.blue, C.yellow, C.dark, C.white]));
  b.box(0, 60, -20, 48, 66, 20, C.dark); b.cyl(22, 0, 66, 67, 16, C.ink, 18); b.cyl(22, 0, 67, 67.5, 5, C.red, 10);
  b.tube([42, 68, -14], [30, 68, 6], 0.8, C.metal, 6);
  return { tops: [[-58, -4, -20, 20, 60, 1, 'sideboard']], solids: [[-60, 0, -22, 60, 70, 22]] };
});
def('pool', (b, rng, o = {}) => {
  const w = o.w || 500, d = o.d || 280;
  b.box(-w / 2 - 20, 0, -d / 2 - 20, w / 2 + 20, 4, d / 2 + 20, C.white);
  b.box(-w / 2, 4, -d / 2, w / 2, 4.5, d / 2, '#5cc6e8');
  for (let i = 0; i < 6; i++) b.ringFlat(rr(rng, -w / 2 + 30, w / 2 - 30), 4.6, rr(rng, -d / 2 + 30, d / 2 - 30), rr(rng, 15, 35), 0.8, '#a8e4f5', 16);
  for (const s of [-1, 1]) b.tube([w / 2 - 30 + s * 12, 4, d / 2 + 6], [w / 2 - 30 + s * 12, 80, d / 2 + 14], 1.4, C.metal, 6);
  b.sph(-w / 4, 6, 0, 22, C.red, 4, 22, 14, 6); b.ringFlat(-w / 4, 8, 0, 22, 6, C.red, 16);
  return { tops: [], solids: [[-w / 2 - 20, 0, -d / 2 - 20, w / 2 + 20, 30, d / 2 + 20]] };
});
def('sunLounger', (b, rng) => {
  const c = pick(rng, [C.white, C.blue, C.yellow, C.orange]);
  b.box(-30, 26, -90, 30, 30, 60, c);
  b.at(0, 30, -90, 0).rot(-1.0, 0, 0).box(-30, 0, -2, 30, 2, 60, c).pop().pop();
  for (const x of [-26, 26]) for (const z of [-80, 50]) b.box(x - 2, 0, z - 2, x + 2, 26, z + 2, C.greyD);
  b.box(-28, 30, -40, 28, 33, 55, pick(rng, [C.pink, C.sky, C.lime, C.butter]));
  return { tops: [[-26, 26, -30, 52, 33, 1, 'lounger', 2]], solids: [[-32, 0, -92, 32, 33, 62], [-32, 33, -92, 32, 84, -60]] };
});
def('parasolTable', (b, rng) => {
  const c = pick(rng, [C.red, C.blue, C.yellow, C.teal]);
  MODELS.roundTable(b, rng, { r: 45, col: C.white });
  b.cyl(0, 0, 75, 200, 2, C.white, 8);
  b.cone(0, 0, 185, 215, 120, 0.05, c, 12);
  return { tops: [[-28, 28, -28, 28, 75, 1.2, 'roundTable']], solids: [[-46, 0, -46, 46, 75, 46], [-4, 75, -4, 4, 200, 4], [-120, 185, -120, 120, 215, 120]] };
});
def('bbq', (b) => {
  b.cyl(0, 0, 0, 60, 3, C.dark, 8);
  for (let i = 0; i < 3; i++) { const a = i * 2.1; b.tube([0, 60, 0], [Math.sin(a) * 30, 0, Math.cos(a) * 30], 1.5, C.dark, 6); }
  b.lathe('kettle', [0.01, 0, 30, 0, 32, 14, 0.01, 16], C.dark, 16); b.parts[b.parts.length - 1].m.premultiply(new M4().makeTranslation(0, 60, 0));
  b.ringFlat(0, 74, 0, 30, 1, C.metal, 16);
  for (let i = 0; i < 3; i++) b.at(-12 + i * 12, 75, 0, 0).rot(0, 0, P / 2).cyl(0, 0, -8, 8, 3, '#b8562f', 8).pop().pop();
  return {};
});
def('flatDoorMat', (b, rng) => { b.box(-30, 0, -18, 30, 1, 18, pick(rng, [C.brown, C.tan, C.red])); return { tops: [], solids: [] }; });
def('balconyRail', (b, rng, o = {}) => { // glass balustrade along x
  const w = o.w || 300;
  b.box(-w / 2, 0, -1, w / 2, 100, 1, '#dff4ff');
  b.box(-w / 2, 100, -3, w / 2, 104, 3, C.metal);
  for (let x = -w / 2; x <= w / 2 + 0.1; x += 100) b.box(x - 2, 0, -2, x + 2, 104, 2, C.metal);
  return { tops: [], solids: [[-w / 2, 0, -3, w / 2, 104, 3]] };
});

// A window in a terrace wall (the wall face is at z = 0, the window faces +z), with
// curtains and a flower box.
def('terraceWindow', (b, rng) => {
  const cur = pick(rng, [C.rose, C.butter, C.sky, C.mint, C.lilac, C.white]);
  b.box(-62, 60, 0, 62, 232, 3, C.white);
  b.box(-56, 66, 3, 56, 226, 3.4, '#bfe0f2');
  b.box(-1.5, 66, 3, 1.5, 226, 4, C.white); b.box(-56, 150, 3, 56, 153, 4, C.white);
  for (const s of [-1, 1]) b.box(s * 56 - (s > 0 ? 18 : 0), 70, 3.4, s * 56 + (s < 0 ? 18 : 0), 222, 5, cur);
  b.box(-58, 48, 3, 58, 62, 20, C.woodD);
  for (let i = 0; i < 7; i++) b.sph(-48 + i * 16, 66, 12, 7, pick(rng, [C.red, C.pink, C.yellow, C.purple, C.white]), 6, 6);
  for (let i = 0; i < 6; i++) b.sph(-40 + i * 16, 62, 15, 6, C.leaf, 4, 6);
  return { solids: [[-62, 48, 0, 62, 232, 20]] };
});

// Bathroom cabinet with towels and toiletries; the top is a surface.
def('bathCabinet', (b, rng) => {
  const c = pick(rng, [C.white, C.mint, C.sky, C.woodL]);
  b.box(-25, 0, -18, 25, 90, 18, c);
  b.box(-23, 10, 18, 23, 80, 19, tint(c, -0.06)); b.box(-3, 44, 19, 3, 50, 21, C.greyD);
  b.box(-22, 90, -15, -4, 104, 0, pick(rng, [C.pink, C.sky, C.yellow])); b.box(-22, 104, -15, -4, 112, 0, pick(rng, [C.white, C.lime]));
  return { tops: [[-24, 24, 2, 17, 90, 1, 'bathShelf', 2]], solids: [[-25, 0, -18, 25, 90, 19], [-23, 90, -16, -3, 113, 1]] };
});

// ================================================================= more home life
// A living-room corner: rug, sofa facing a TV, coffee table, armchair, side table, and the
// people relaxing there (watching TV with the remote, gaming, knitting). A remote can be
// lost down the side of the sofa cushions.
function sub(b, rng, out, name, x, y, z, rot = 0, o = {}, kind = name) {
  b.at(x, y, z, rot);
  const r = MODELS[name](b, rng, o) || {};
  b.pop();
  const c = Math.round(Math.cos(rot)), s = Math.round(Math.sin(rot));
  const tf = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  for (const t of r.tops || []) {
    const [ax, az] = tf(t[0], t[2]), [bx, bz] = tf(t[1], t[3]);
    out.tops.push([Math.min(ax, bx), Math.max(ax, bx), Math.min(az, bz), Math.max(az, bz), t[4] + y, t[5] ?? 1, t[6] || kind, t[7]]);
  }
  for (const [k, list] of Object.entries(r.slots || {})) for (const sl of list) { const [sx, sz] = tf(sl[0], sl[2]); (out.slots[k] ||= []).push([sx, sl[1] + y, sz, (sl[3] || 0) + rot, sl[4], sl[5], sl[6]]); }
  if (o.noSolid) return r;
  for (const sb of r.solids || []) { const [ax, az] = tf(sb[0], sb[2]), [bx, bz] = tf(sb[3], sb[5]); out.solids.push([Math.min(ax, bx), sb[1] + y, Math.min(az, bz), Math.max(ax, bx), sb[4] + y, Math.max(az, bz)]); }
  return r;
}
def('homeLounge', (b, rng) => {
  const out = { tops: [], solids: [], slots: {} }, col = pick(rng, [C.blue, C.red, C.green, C.orange, C.purple, C.teal, C.pink, C.yellow]);
  sub(b, rng, out, 'rug', 0, 0, 0, 0, { w: 230, d: 190, col: pick(rng, [C.butter, C.mint, C.rose, C.sky, C.lilac]), noSolid: true });
  sub(b, rng, out, 'sofa', 0, 0, -58, 0, { w: 160, col }, 'sofa');
  out.solids.push([-80, 0, -100, 80, 82, -16]);
  (out.slots.tuck_remote ||= []).push([rr(rng, -35, 35), 49.5, -44, P / 2 + 0.3, 1]); // down the side of a cushion
  sub(b, rng, out, 'coffeeTable', 0, 0, 25, 0, { w: 90, d: 45 }, 'coffeeTable');
  out.solids.push([-45, 0, 3, 45, 40, 47]);
  sub(b, rng, out, 'tvUnit', 0, 0, 92, P, {}, 'tvStand');
  const who = ['critterSitUse_remote', 'critterSitUse_gameController', 'critterSitUse_yarnBall', 'critterSit'];
  if (rng() < 0.75) sub(b, rng, out, pick(rng, who), rr(rng, -35, 35), 0, -60, 0, { noSolid: true });
  return out;
});
def('knittingBasket', (b, rng) => {
  b.cyl(0, 0, 0, 22, 16, C.woodL, 16); b.ringFlat(0, 22, 0, 16, 1.5, C.wood, 16);
  for (let i = 0; i < 2; i++) b.sph(rr(rng, -6, 6), 20, rr(rng, -6, 6), 6, pick(rng, [C.white, C.cream, C.greyL]), 5, 6); // plain wool skeins
  b.tube([-4, 18, -8], [4, 34, -2], 0.5, C.woodL, 6); b.tube([4, 18, -8], [-2, 34, -2], 0.5, C.woodL, 6);
  return { slots: { tuck_yarnBall: [[6, 20, 6, 0, 1]] } };
});
def('toyBrick', (b, rng) => { for (let i = 0; i < 3; i++) { const c = pick(rng, [C.red, C.blue, C.yellow, C.green]); b.at(rr(rng, -6, 6), 0, rr(rng, -6, 6), rng() * P).box(-3, 0, -1.5, 3, 2, 1.5, c).cyl(-1.5, 0, 2, 2.6, 0.8, c, 8).cyl(1.5, 0, 2, 2.6, 0.8, c, 8).pop(); } return {}; });
def('cushion', (b, rng) => { const c = pick(rng, [C.pink, C.teal, C.yellow, C.purple, C.orange]); b.at(0, 0, 0, rng() * P).sph(0, 5, 0, 20, c, 5, 20, 12, 6).pop(); return {}; });
