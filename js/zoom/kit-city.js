// Models for the Zoom journey's City and Street stages.
//
// City models (ci_*) are drawn in city units: 1 m = 15 units (CU), so a whole town fits in
// one picture and small parts stay light (the kit picks fewer segments for small balls).
// Street models (st_*) are drawn in the building levels' units (1 unit = 1 cm), so the
// street can reuse the gardens, cars and critters of the other levels.
import { THREE } from '../gl.js';
import { C, def, pick, rr, tint, TARGET_INFO, MODELS } from '../kit.js';

const M4 = THREE.Matrix4;
const P = Math.PI;
export const CU = 15; // city units per metre

// ================================================================= city: colours
export const CC = {
  asphalt: '#5b6068', asphaltL: '#6a7079', line: '#f4f1e6', kerb: '#c9c4ba', path: '#d9d3c7', pathD: '#c8c1b3',
  grass: '#86c95c', grassD: '#74b84f', water: '#4aa6d8', waterD: '#3d93c6', dirt: '#b98a55', dirtD: '#a07445',
  plaza: '#e8d9bd', cobble: '#cdb99a', rail: '#8b7b6b', sleeper: '#7a5a3c', roofRed: '#d8644f', roofGrey: '#7f8794',
  glassT: '#9fd3ee', glassD: '#6fb3d9', concrete: '#d8d2c6', brick: '#c9714f', brickL: '#dd8d68', sand: '#f2dca3',
};
const WALLS = ['#f4e6c8', '#f1c9a5', '#cfe3ef', '#e7d0ee', '#d4ecc9', '#f6d6d6', '#fbeec2', '#e9e4da', '#d9e1f0', '#f3d9b8'];
const ROOFS = [CC.roofRed, '#c25b46', CC.roofGrey, '#5f7a99', '#8a6a4f', '#6c9a63', '#b5643f'];
const CARS = [C.red, C.blue, C.green, C.white, C.purple, C.teal, C.pink, C.greyL, C.navy, '#8fd16a', C.orange, C.sky, C.lilac];
const SHIRTS = [C.red, C.blue, C.green, C.purple, C.orange, C.teal, C.pink, C.white, C.sky, C.lime, C.lilac, C.mint, C.yellow];
const SPECIES = ['cat', 'bear', 'bunny', 'mouse', 'dog', 'pig', 'frog', 'fox', 'panda'];
const FUR = { cat: [C.orange, C.grey, C.cream, C.tan], bear: [C.brown, C.woodD, C.tan], bunny: [C.white, C.cream, C.greyL], mouse: [C.grey, C.greyL], dog: [C.tan, C.brown, C.white], pig: [C.pink], frog: [C.green, C.lime], fox: [C.orange], panda: [C.white] };
const rotY = (a) => new M4().makeRotationY(a);

// ================================================================= city: people
// A little critter about 1.3 m tall (20 units): big round head, round body, stubby limbs.
// pose: 'stand' | 'walk' | 'wave' | 'sit' | 'carry'. o.hat adds a hard hat (builders).
function person(b, rng, o = {}) {
  // low-poly on purpose: a town has hundreds of these, each only a few pixels at full view
  const sp = o.sp || pick(rng, SPECIES), fur = pick(rng, FUR[sp]);
  const shirt = o.shirt || pick(rng, SHIRTS), pants = pick(rng, [C.navy, C.greyD, C.brown, C.blue, C.dark, C.slate]);
  const pose = o.pose || 'stand', sit = pose === 'sit', s = o.kid ? 0.72 : 1;
  const ball = (x, y, z, rx, col, ry = rx, rz = rx, n = 7) => b.sph(x, y, z, rx, col, ry, rz, n, n - 2);
  const limb = (p0, p1, col) => b.tube(p0, p1, 1.2, col, 5);
  b.push(new M4().makeScale(s, s, s));
  const hy = sit ? 13 : 16;
  if (sit) for (const x of [-1.6, 1.6]) limb([x, 5.5, 0], [x, 5.5, 5], pants);
  else { const st = pose === 'walk' ? 1.6 : 0; limb([-1.5, 0, st], [-1.5, 6, 0], pants); limb([1.5, 0, -st], [1.5, 6, 0], pants); }
  const by = sit ? 7.5 : 9;
  ball(0, by, 0, 3.9, shirt, 3.9, 3.3);
  if (pose === 'wave') { limb([-3.2, by + 1, 0], [-4.2, by - 2.6, 0.6], shirt); limb([3.2, by + 1, 0], [5.2, by + 5.4, 0.4], shirt); }
  else if (pose === 'carry') { for (const x of [-1, 1]) limb([x * 3.2, by + 1, 0], [x * 2.2, by, 3.6], shirt); b.box(-3, by - 1, 3, 3, by + 3.5, 6, o.box || C.card); }
  else for (const x of [-1, 1]) limb([x * 3.2, by + 1, 0], [x * 4, by - 2.8, 0.4], shirt);
  ball(0, hy, 0.4, 4.4, fur, 4.1, 4);
  const ear = sp === 'bunny' ? 'long' : sp === 'cat' || sp === 'fox' ? 'point' : sp === 'pig' || sp === 'frog' ? 'none' : 'round';
  for (const x of [-1, 1]) {
    if (ear === 'long') b.tube([x * 1.8, hy + 3, 0], [x * 2.4, hy + 8.4, -0.4], 1.1, fur, 5);
    else if (ear === 'point') b.cone(x * 2.6, 0, hy + 2.6, hy + 6, 1.6, 0.2, fur, 5);
    else if (ear === 'round') ball(x * 3, hy + 3, 0, 1.5, sp === 'panda' ? C.ink : fur, 1.5, 1, 5);
  }
  if (sp === 'frog') for (const x of [-1, 1]) ball(x * 1.8, hy + 3.4, 1.4, 1.4, fur, 1.4, 1.4, 5);
  for (const x of [-1, 1]) b.box(x * 1.5 - 0.5, hy + 0.2, 4.2, x * 1.5 + 0.5, hy + 1.3, 4.6, C.ink);
  if (sp === 'pig') ball(0, hy - 0.9, 4.2, 1, tint(fur, -0.15), 0.8, 0.4);
  if (o.hat) { ball(0, hy + 2.6, 0.4, 4.2, C.yellow, 2.2, 4.2); b.box(-4.6, hy + 2.4, -1, 4.6, hy + 2.9, 5, C.yellow); }
  else if (rng() < 0.25) ball(0, hy + 3.4, 0.2, 3.2, pick(rng, SHIRTS), 1.6, 3.2); // a beanie or cap
  b.pop();
  return { solids: [[-5 * s, 0, -5 * s, 5 * s, 22 * s, 6 * s]] };
}
for (const pose of ['stand', 'walk', 'wave', 'sit', 'carry']) {
  def('ci_' + pose, (b, rng, o = {}) => person(b, rng, { ...o, pose }));
  def('ci_kid_' + pose, (b, rng, o = {}) => person(b, rng, { ...o, pose, kid: true }));
}
def('ci_builder', (b, rng, o = {}) => person(b, rng, { ...o, pose: pick(rng, ['stand', 'walk', 'carry']), hat: true, shirt: C.orange }));
def('ci_dog', (b, rng) => {
  const f = pick(rng, [C.tan, C.brown, C.white, C.dark]);
  b.sph(0, 4, 0, 2.4, f, 2.2, 4, 8, 6); b.sph(0, 6.5, 4.2, 2.1, f, 2.1, 2.1, 8, 6);
  for (const x of [-1, 1]) for (const z of [-2.6, 2.6]) b.box(x * 1.3 - 0.6, 0, z - 0.6, x * 1.3 + 0.6, 3.5, z + 0.6, f);
  b.box(-0.6, 5.6, 6, 0.6, 6.6, 6.6, C.ink); b.tube([0, 5, -3.6], [0, 7, -5.2], 0.5, f, 4);
  return { solids: [[-3, 0, -6, 3, 9, 7]] };
});

// ================================================================= city: vehicles
// Side profile of a car body (x along its length, y up), turned so its length is along z.
const CAR_BODY = [-30, 3.5, 30, 3.5, 31, 8.5, 29, 12, 14, 13, 8, 20.5, -12, 20.5, -19, 13, -29, 12.5, -31, 8];
const CAR_WIN = [11.5, 13.2, 7.3, 19.6, -11.4, 19.6, -17.4, 13.2];
function wheels(b, xs, hw, r = 4.2, hub = false) {
  for (const z of xs) for (const s of [-1, 1]) { b.at(s * hw, r, z, 0).rot(0, 0, P / 2).cyl(0, 0, -2.2, 2.2, r, C.dark, 7); if (hub) b.cyl(0, 0, s > 0 ? 2 : -2.4, s > 0 ? 2.4 : -2, r * 0.5, C.greyL, 6); b.pop().pop(); }
}
def('ci_car', (b, rng, o = {}) => {
  const col = o.col || pick(rng, CARS), hw = 12;
  b.push(rotY(-P / 2));
  b.profile('ciCar', CAR_BODY, -hw, hw, col);
  b.profile('ciCarWin', CAR_WIN, -hw - 0.3, hw + 0.3, C.glass);
  b.box(-2, 13, -hw - 0.4, 0, 19.6, hw + 0.4, col);
  b.pop();
  wheels(b, [-18, 18], hw);
  for (const s of [-1, 1]) { b.box(s * 7 - 2, 8, 30.4, s * 7 + 2, 10.5, 31.4, C.yellow); b.box(s * 8 - 2.5, 8, -31.2, s * 8 + 2.5, 10.5, -30.4, C.red); }
  b.box(-6, 6.5, 30.8, 6, 9.5, 31.5, C.greyD);
  if (o.roof) b.box(-8, 20.5, -9, 8, 23, 9, o.roof); // a roof box
  return { solids: [[-hw - 1, 0, -32, hw + 1, 21, 32]], tops: [[-8, 8, -10, 10, 20.5, 0.5, 'carRoof', 1]] };
});
def('ci_van', (b, rng, o = {}) => { // a delivery van with a logo
  const col = o.col || pick(rng, [C.white, C.white, C.cream, C.greyL]), hw = 13;
  b.box(-hw, 4, -34, hw, 30, 18, col);
  b.push(rotY(-P / 2)).profile('ciVanCab', [18, 4, 34, 4, 36, 10, 34, 18, 26, 28, 18, 30], -hw, hw, col).profile('ciVanWin', [26.2, 18, 33.2, 18, 27, 26.4, 26.2, 26.4], -hw - 0.3, hw + 0.3, C.glass).pop();
  const lc = pick(rng, [C.red, C.blue, C.green, C.purple, C.orange]);
  for (const s of [-1, 1]) { b.box(s * (hw + 0.2), 12, -24, s * (hw + 0.6), 24, 8, lc); b.sph(s * (hw + 0.7), 18, -8, 3.4, C.white, 0.5, 3.4); }
  wheels(b, [-22, 24], hw);
  for (const s of [-1, 1]) b.sph(s * 8, 9, 35.4, 2, C.yellow, 2, 1.2);
  return { solids: [[-hw - 1, 0, -35, hw + 1, 31, 37]] };
});
def('ci_truck', (b, rng) => { // a box lorry
  const box = pick(rng, [C.white, C.blue, C.green, C.orange, C.purple]), cab = pick(rng, [C.blue, C.red, C.white, C.green]), hw = 14;
  b.box(-hw, 7, -50, hw, 40, 16, box);
  b.box(-hw + 1, 20, -50.5, hw - 1, 34, -50, tint(box, -0.2));
  b.box(-hw, 4, 18, hw, 26, 42, cab); b.box(-hw + 1, 16, 42, hw - 1, 25, 42.5, C.glass);
  for (const s of [-1, 1]) b.box(s * (hw + 0.1), 16, 22, s * (hw + 0.5), 25, 36, C.glass);
  b.box(-hw, 3, -50, hw, 7, 42, C.greyD);
  wheels(b, [-38, -26, 30], hw, 4.5);
  return { solids: [[-hw - 1, 0, -51, hw + 1, 41, 43]] };
});
def('ci_bus', (b, rng, o = {}) => {
  const col = o.col || pick(rng, [C.blue, C.green, '#2fa37a', C.purple]), hw = 17, L2 = 90;
  b.box(-hw, 5, -L2, hw, 46, L2, col);
  b.box(-hw - 0.3, 24, -L2 + 8, hw + 0.3, 38, L2 - 14, C.glass);
  b.box(-hw + 1, 14, L2, hw - 1, 40, L2 + 0.4, C.glass);
  b.box(-hw + 1, 46, -L2 + 10, hw - 1, 49, L2 - 20, tint(col, -0.2));
  for (let z = -L2 + 20; z < L2 - 14; z += 20) for (const s of [-1, 1]) b.box(s * (hw + 0.35), 24, z, s * (hw + 0.6), 38, z + 1.5, col);
  for (const s of [-1, 1]) for (let z = -L2 + 14; z < L2 - 20; z += 26) if (rng() < 0.7) b.sph(s * (hw - 4), 31, z, 3, pick(rng, [C.orange, C.cream, C.brown, C.grey, C.white]), 3, 3); // passengers
  b.box(-hw + 2, 40, L2 + 0.2, hw - 2, 45, L2 + 0.6, C.ink); b.box(-hw + 6, 41.5, L2 + 0.6, 2, 43.5, L2 + 0.8, C.yellow);
  b.box(-hw - 0.4, 6, -L2 + 6, hw + 0.4, 10, L2 - 2, C.white);
  wheels(b, [-L2 + 22, L2 - 26], hw, 5);
  return { solids: [[-hw - 1, 0, -L2 - 1, hw + 1, 50, L2 + 1]] };
});
def('ci_tram', (b, rng) => { // a two-part city tram
  const col = pick(rng, [C.teal, '#2f8fd0', C.red]), cr = C.cream, hw = 15;
  for (const k of [-1, 1]) {
    const z0 = k < 0 ? -110 : 4, z1 = k < 0 ? -4 : 110;
    b.box(-hw, 5, z0, hw, 20, z1, col); b.box(-hw, 20, z0, hw, 38, z1, cr); b.box(-hw, 38, z0, hw, 42, z1, col);
    b.box(-hw - 0.3, 22, z0 + 6, hw + 0.3, 35, z1 - 6, C.glass);
    for (let z = z0 + 18; z < z1 - 6; z += 18) for (const s of [-1, 1]) b.box(s * (hw + 0.35), 22, z, s * (hw + 0.6), 35, z + 1.5, cr);
  }
  b.box(-hw + 2, 5, -4, hw - 2, 40, 4, C.greyD);
  for (const z of [-110, 110]) b.box(-hw + 1, 20, z - (z < 0 ? 0.4 : 0), hw - 1, 36, z + (z > 0 ? 0.4 : 0), C.glass);
  b.box(-6, 42, -10, 6, 45, 10, C.greyD); b.tube([0, 45, -6], [0, 58, 6], 0.7, C.dark, 5); b.box(-8, 58, 5, 8, 59, 7, C.dark);
  return { solids: [[-hw - 1, 0, -111, hw + 1, 60, 111]] };
});
def('ci_ambulance', (b, rng) => {
  const hw = 14;
  b.box(-hw, 5, -34, hw, 34, 14, C.white);
  b.push(rotY(-P / 2)).profile('ciAmbCab', [14, 5, 34, 5, 36, 11, 34, 19, 24, 29, 14, 30], -hw, hw, C.white).profile('ciAmbWin', [24.2, 19, 33.2, 19, 25, 27.4, 24.2, 27.4], -hw - 0.3, hw + 0.3, C.glass).pop();
  for (const s of [-1, 1]) { b.box(s * (hw + 0.2), 14, -34, s * (hw + 0.6), 19, 14, C.red); b.box(s * (hw + 0.3), 22, -20, s * (hw + 0.7), 32, -18, C.red); b.box(s * (hw + 0.3), 26, -24, s * (hw + 0.7), 28, -14, C.red); }
  b.box(-6, 34, -6, -2, 37, 0, C.blue); b.box(2, 34, -6, 6, 37, 0, C.blue);
  wheels(b, [-22, 22], hw);
  return { solids: [[-hw - 1, 0, -35, hw + 1, 37, 37]] };
});
def('ci_bike', (b, rng) => { // someone riding a bicycle
  const f = pick(rng, [C.red, C.blue, C.green, C.orange]);
  for (const z of [-7, 7]) b.at(0, 4.5, z, 0).rot(0, 0, P / 2).ring(0, 0, 0, 4, 0.5, C.dark, 12).pop().pop();
  b.tube([0, 4.5, -7], [0, 9, 0], 0.5, f, 5); b.tube([0, 9, 0], [0, 4.5, 7], 0.5, f, 5); b.tube([0, 9, 0], [0, 10, -3], 0.5, f, 5);
  b.at(0, 4, -3, 0); person(b, rng, { pose: 'sit' }); b.pop();
  return { solids: [[-5, 0, -12, 5, 26, 12]] };
});
def('ci_train', (b, rng, o = {}) => { // locomotive and carriages along z
  const col = o.col || pick(rng, [C.purple, C.blue, '#2fa37a', C.red]), n = o.n || 3, hw = 16, cl = 150;
  for (let i = 0; i < n; i++) {
    const z0 = -n * cl / 2 + i * cl + 3, z1 = z0 + cl - 6;
    b.box(-hw, 6, z0, hw, 46, z1, i === n - 1 ? col : C.white);
    b.box(-hw, 6, z0, hw, 14, z1, col);
    b.box(-hw - 0.3, 26, z0 + 8, hw + 0.3, 38, z1 - 8, C.glass);
    for (let z = z0 + 24; z < z1 - 8; z += 18) for (const s of [-1, 1]) b.box(s * (hw + 0.35), 26, z, s * (hw + 0.6), 38, z + 1.5, i === n - 1 ? col : C.white);
    b.box(-hw + 2, 46, z0 + 4, hw - 2, 49, z1 - 4, C.greyL);
    wheels(b, [z0 + 18, z1 - 18], hw - 2, 4);
  }
  const zf = n * cl / 2 - 3;
  b.box(-hw + 1, 26, zf, hw - 1, 40, zf + 0.4, C.glass); b.sph(0, 18, zf + 0.5, 3, C.yellow, 3, 1.5);
  return { solids: [[-hw - 1, 0, -n * cl / 2, hw + 1, 50, n * cl / 2]] };
});
def('ci_boat', (b, rng, o = {}) => { // a little ferry or a tug, floating
  const hull = pick(rng, [C.red, C.blue, C.navy, C.green, C.white]), kind = o.kind || pick(rng, ['ferry', 'tug', 'sail', 'row']);
  if (kind === 'row') {
    b.push(rotY(-P / 2)).profile('ciRow', [-16, 0, 16, 0, 20, 6, -20, 6], -6, 6, pick(rng, [C.wood, C.red, C.white])).pop();
    b.at(0, 4, 0, 0); person(b, rng, { pose: 'sit' }); b.pop();
    return { solids: [[-7, 0, -21, 7, 26, 21]] };
  }
  if (kind === 'sail') {
    b.push(rotY(-P / 2)).profile('ciSail', [-26, 0, 22, 0, 34, 9, -30, 9], -9, 9, hull).pop();
    b.box(-8, 9, -14, 8, 11, 18, C.woodL);
    b.cyl(0, 2, 9, 72, 0.9, C.woodD, 6);
    b.push(rotY(P / 2)).shape('ciSailT', [0, 0, 1, 0, 0, 1], -1, 14, 30, 56, -0.4, 0.4, C.white).pop();
    return { solids: [[-10, 0, -31, 10, 72, 35]] };
  }
  const L2 = kind === 'ferry' ? 60 : 36, hw = kind === 'ferry' ? 20 : 15;
  b.push(rotY(-P / 2)).profile(kind === 'ferry' ? 'ciFerry' : 'ciTug', [-L2, 0, L2 - 8, 0, L2 + 6, 13, -L2 - 2, 13], -hw, hw, hull).pop();
  b.box(-hw, 13, -L2, hw, 15, L2, C.white);
  if (kind === 'ferry') {
    b.box(-hw + 3, 15, -L2 + 10, hw - 3, 32, L2 - 18, C.white); b.box(-hw + 2.7, 20, -L2 + 14, hw - 2.7, 28, L2 - 22, C.glass);
    b.box(-hw + 6, 32, -10, hw - 6, 42, 10, C.white); b.cyl(0, -16, 32, 50, 4, C.red, 10);
    for (let i = 0; i < 6; i++) b.sph(rr(rng, -12, 12), 33.5, rr(rng, 14, 36), 2.6, pick(rng, SHIRTS), 2.6, 2.6);
  } else {
    b.box(-9, 15, -6, 9, 32, 14, C.white); b.box(-9.3, 24, -4, 9.3, 30, 12, C.glass); b.cyl(0, -12, 15, 38, 4, C.orange, 10);
    for (const z of [-30, 0, 30]) b.ring(hw + 1, 9, z, 3.6, 1.2, C.dark, 10);
  }
  return { solids: [[-hw - 1, 0, -L2 - 3, hw + 1, 50, L2 + 7]] };
});

// ================================================================= city: buildings
// A tall tower block: glass or stone, with a roof full of tanks, aerials and air units.
// o.w, o.d, o.h; o.style: 'glass' | 'stone' | 'stripe'; o.pad: a helipad on the roof.
def('ci_tower', (b, rng, o = {}) => {
  const w = o.w || 160, d = o.d || 160, h = o.h || 600, style = o.style || pick(rng, ['glass', 'stone', 'stripe']);
  const hw = w / 2, hd = d / 2;
  const base = style === 'glass' ? pick(rng, [CC.glassT, '#a9d8c8', '#b9c8ee']) : pick(rng, WALLS);
  const trim = style === 'glass' ? pick(rng, [C.greyL, C.white, '#5f7a99']) : tint(base, -0.18);
  b.box(-hw, 0, -hd, hw, h, hd, base);
  if (style === 'glass') {
    for (let y = 45; y < h - 10; y += 45) { b.box(-hw - 0.5, y, -hd - 0.5, hw + 0.5, y + 3, hd + 0.5, trim); }
    for (let x = -hw + 30; x < hw - 10; x += 30) { b.box(x, 0, hd, x + 2, h, hd + 0.8, trim); b.box(hw, 0, x * d / w, hw + 0.8, h, x * d / w + 2, trim); }
  } else {
    const wc = style === 'stripe' ? C.glass : pick(rng, [C.glass, '#c8e6f5']);
    for (let y = 18; y < h - 20; y += 45) {
      if (style === 'stripe') { b.box(-hw - 0.4, y, hd, hw + 0.4, y + 16, hd + 0.6, wc); b.box(hw, y, -hd - 0.4, hw + 0.6, y + 16, hd + 0.4, wc); }
      else { b.box(-hw + 6, y, hd, hw - 6, y + 16, hd + 0.5, wc); b.box(hw, y, -hd + 6, hw + 0.5, y + 16, hd - 6, wc); }
    }
    if (style === 'stone') { // piers between the windows, full height, so the panes read as a grid
      for (let x = -hw + 20; x < hw - 10; x += 22) b.box(x, 14, hd, x + 5, h - 20, hd + 1, base);
      for (let z = -hd + 20; z < hd - 10; z += 22) b.box(hw, 14, z, hw + 1, h - 20, z + 5, base);
    }
  }
  // the ground floor: a lobby with doors and an awning
  b.box(-hw + 10, 0, hd, hw - 10, 32, hd + 1, C.glass);
  b.box(-22, 32, hd, 22, 36, hd + 14, trim);
  // the roof
  b.box(-hw - 2, h, -hd - 2, hw + 2, h + 6, hd + 2, trim);
  const tops = [];
  if (o.pad) {
    b.cyl(0, 0, h + 6, h + 7, Math.min(hw, hd) * 0.8, '#4f5560', 24);
    b.ringFlat(0, h + 7, 0, Math.min(hw, hd) * 0.72, 1.5, C.yellow, 24);
    b.box(-14, h + 7, -18, -9, h + 7.4, 18, C.white); b.box(9, h + 7, -18, 14, h + 7.4, 18, C.white); b.box(-9, h + 7, -3, 9, h + 7.4, 3, C.white);
    tops.push([-hw + 4, hw - 4, -hd + 4, hd - 4, h + 7, 1, 'helipad', 1]);
  } else {
    const n = 2 + Math.floor(rng() * 3);
    for (let i = 0; i < n; i++) {
      const x = rr(rng, -hw + 18, hw - 18), z = rr(rng, -hd + 18, hd - 18), k = rng();
      if (k < 0.3) { b.cyl(x, z, h + 6, h + 34, 12, C.woodD, 12); b.cone(x, z, h + 34, h + 44, 13, 1, C.woodD, 12); for (const sx of [-8, 8]) b.tube([x + sx, h + 6, z], [x + sx, h + 20, z], 1, C.greyD, 5); }
      else if (k < 0.55) { b.box(x - 12, h + 6, z - 9, x + 12, h + 20, z + 9, C.greyL); b.cyl(x, z, h + 20, h + 21, 7, C.greyD, 10); }
      else if (k < 0.75) { b.cyl(x, z, h + 6, h + 60, 1.2, C.greyD, 5); b.sph(x, h + 61, z, 2.4, C.red, 2.4, 2.4); }
      else { for (let j = 0; j < 3; j++) b.at(x - 14 + j * 14, h + 6, z, 0).rot(-0.5, 0, 0).box(-6, 0, -8, 6, 1.2, 8, C.navy).pop().pop(); }
    }
    if (rng() < 0.4) { // a billboard on the roof
      const bc = pick(rng, [C.red, C.blue, C.green, C.purple, C.orange]);
      b.box(-hw + 12, h + 6, -hd + 6, -hw + 14, h + 30, -hd + 8, C.greyD);
      b.box(-hw + 6, h + 30, -hd + 6, hw - 20, h + 58, -hd + 9, bc);
      b.box(-hw + 14, h + 38, -hd + 9, hw - 30, h + 48, -hd + 9.6, C.white);
    }
    tops.push([-hw + 6, hw - 6, -hd + 6, hd - 6, h + 6, 0.6, 'roof', 1]);
  }
  return { tops, solids: [[-hw - 2, 0, -hd - 2, hw + 2, h + (o.pad ? 8 : 62), hd + 16]] };
});
// A row of shops with flats above: o.w (along x), o.d, o.floors. Shopfronts on +z.
def('ci_shops', (b, rng, o = {}) => {
  const w = o.w || 300, d = o.d || 90, fl = o.floors || 2 + Math.floor(rng() * 3), hw = w / 2, hd = d / 2;
  const n = Math.max(1, Math.round(w / 75)), sw = w / n;
  const tops = [];
  for (let i = 0; i < n; i++) {
    const x0 = -hw + i * sw, x1 = x0 + sw, f = Math.max(1, fl + (rng() < 0.4 ? (rng() < 0.5 ? -1 : 1) : 0)), h = 40 + f * 42;
    const wall = pick(rng, WALLS), roof = pick(rng, ROOFS);
    b.box(x0, 0, -hd, x1, h, hd, wall);
    // shopfront with an awning and a sign
    const aw = pick(rng, [C.red, C.green, C.blue, C.orange, C.purple, C.teal, C.pink]);
    b.box(x0 + 5, 2, hd, x1 - 5, 30, hd + 0.8, C.glass);
    b.box(x0 + sw / 2 - 6, 2, hd + 0.8, x0 + sw / 2 + 6, 26, hd + 1.2, tint(wall, -0.35));
    b.at(x1 - 3, 33, hd, -P / 2).profile('ciAwn2', [0, 0, 16, -9, 16, -6, 0, 3], 0, sw - 6, aw).pop();
    for (let s = 0; s < sw - 8; s += 8) b.box(x0 + 4 + s, 22.5, hd + 15.5, x0 + 8 + s, 24.5, hd + 16.6, C.white);
    b.box(x0 + 10, 40, hd, x1 - 10, 48, hd + 1, pick(rng, [C.cream, C.white, C.yellow, C.ink]));
    for (let y = 56; y < h - 16; y += 42) for (let x = x0 + 9; x < x1 - 14; x += 22) {
      b.box(x, y, hd, x + 12, y + 18, hd + 0.6, C.glass);
      b.box(x - 1.5, y - 2, hd, x + 13.5, y, hd + 3, tint(wall, -0.25));
      if (rng() < 0.3) b.box(x, y - 2, hd + 3, x + 12, y + 3, hd + 4, pick(rng, [C.leaf, C.pink, C.red])); // window box of flowers
    }
    // roof: pitched or flat with a chimney
    if (rng() < 0.55) {
      b.at(0, h, 0, 0).push(rotY(P / 2)).profile('ciShRoof', [-hd - 3, 0, hd + 3, 0, 0, 26], x0, x1, roof).pop().pop();
      if (rng() < 0.6) b.box(x0 + sw * 0.7, h + 8, -hd * 0.4, x0 + sw * 0.7 + 7, h + 30, -hd * 0.4 + 7, CC.brick);
    } else {
      b.box(x0 - 0.5, h, -hd - 0.5, x1 + 0.5, h + 4, hd + 0.5, tint(wall, -0.2));
      tops.push([x0 + 6, x1 - 6, -hd + 6, hd - 6, h + 4, 0.5, 'roof', 1]);
      if (rng() < 0.5) { b.box(x0 + 10, h + 4, -hd + 10, x0 + 30, h + 16, -hd + 26, C.greyL); }
    }
  }
  return { tops, solids: [[-hw, 0, -hd, hw, 40 + (fl + 1) * 42 + 30, hd + 17]] };
});
// An apartment block with balconies on +z and +x: o.w, o.d, o.floors.
def('ci_apts', (b, rng, o = {}) => {
  const w = o.w || 200, d = o.d || 110, fl = o.floors || 5, hw = w / 2, hd = d / 2, h = 10 + fl * 42;
  const wall = pick(rng, WALLS), acc = pick(rng, [C.orange, C.teal, C.red, C.blue, C.green, C.purple]);
  b.box(-hw, 0, -hd, hw, h, hd, wall);
  b.box(-hw - 1, h, -hd - 1, hw + 1, h + 4, hd + 1, tint(wall, -0.2));
  for (let f = 0; f < fl; f++) {
    const y = 10 + f * 42;
    for (let x = -hw + 12; x < hw - 26; x += 34) {
      b.box(x, y + 8, hd, x + 22, y + 32, hd + 0.6, C.glass);
      if (f > 0) {
        b.box(x - 3, y + 6, hd, x + 25, y + 8, hd + 10, C.greyL);
        b.box(x - 3, y + 8, hd + 9, x + 25, y + 17, hd + 10, acc);
        if (rng() < 0.4) b.sph(x + rr(rng, 2, 20), y + 12, hd + 5, 3.5, C.leaf, 3.5, 3.5);
        if (rng() < 0.15) b.box(x + 4, y + 15, hd + 8, x + 18, y + 22, hd + 9, pick(rng, SHIRTS)); // washing over the rail
      }
    }
    for (let z = -hd + 12; z < hd - 26; z += 34) b.box(hw, y + 8, z, hw + 0.6, y + 32, z + 22, C.glass);
  }
  b.box(-14, 0, hd, 14, 30, hd + 1, C.glass); b.box(-18, 30, hd, 18, 34, hd + 10, acc);
  const tops = [[-hw + 6, hw - 6, -hd + 6, hd - 6, h + 4, 0.5, 'roof', 1]];
  if (rng() < 0.5) for (let j = 0; j < 4; j++) b.at(-hw + 20 + j * 18, h + 4, -hd + 20, 0).rot(-0.5, 0, 0).box(-7, 0, -9, 7, 1.2, 9, C.navy).pop().pop();
  if (rng() < 0.4) { b.cyl(hw - 24, -hd + 24, h + 4, h + 30, 10, C.woodD, 12); b.cone(hw - 24, -hd + 24, h + 30, h + 38, 11, 1, C.woodD, 12); }
  return { tops, solids: [[-hw - 1, 0, -hd - 1, hw + 1, h + 40, hd + 11]] };
});
// A family house with a pitched roof, front door on +z. o.w, o.d, o.col, o.roof.
def('ci_house', (b, rng, o = {}) => {
  const w = o.w || 80, d = o.d || 70, hw = w / 2, hd = d / 2, h = o.storeys === 2 ? 76 : 44;
  const wall = o.col || pick(rng, WALLS), roof = o.roof || pick(rng, ROOFS);
  b.box(-hw, 0, -hd, hw, h, hd, wall);
  b.at(0, h, 0, 0).push(rotY(P / 2)).profile('ciHRoof' + d, [-hd - 6, -1, hd + 6, -1, 0, d * 0.45], -hw - 4, hw + 4, roof).pop().pop();
  b.box(-6, 0, hd, 6, 24, hd + 0.8, pick(rng, [C.red, C.blue, C.green, C.woodD, C.yellow]));
  for (const x of [-hw + 8, hw - 22]) b.box(x, 14, hd, x + 14, 30, hd + 0.6, C.glass);
  if (h > 50) for (const x of [-hw + 10, -7, hw - 22]) b.box(x, 50, hd, x + 12, 66, hd + 0.6, C.glass);
  b.box(hw, 14, -hd + 10, hw + 0.6, 30, -hd + 24, C.glass);
  b.box(hw * 0.4, h + d * 0.2, -4, hw * 0.4 + 8, h + d * 0.5, 4, CC.brick);
  return { solids: [[-hw - 4, 0, -hd - 6, hw + 4, h + d * 0.5, hd + 6]] };
});
// A narrow old timber house with a steep roof (the old town).
def('ci_oldHouse', (b, rng, o = {}) => {
  const w = o.w || 50, d = o.d || 70, hw = w / 2, hd = d / 2, f = 2 + Math.floor(rng() * 2), h = f * 40;
  const wall = pick(rng, ['#f7efd8', '#f3dcc0', '#efe2c4', '#f6d9c7', '#e3edd2']), beam = pick(rng, [C.woodD, C.brown, '#6b4026']);
  b.box(-hw, 0, -hd, hw, h, hd, wall);
  for (let y = 40; y < h; y += 40) b.box(-hw - 0.5, y - 2, hd, hw + 0.5, y + 2, hd + 0.8, beam);
  for (const x of [-hw, -2, hw - 4]) b.box(x, 0, hd, x + 4, h, hd + 0.8, beam);
  for (let y = 0; y < h; y += 40) for (const x of [-hw + 8, 6]) { b.tube([x - 2, y + 6, hd + 0.4], [x + 12, y + 34, hd + 0.4], 1.2, beam, 4); }
  for (let y = 48; y < h; y += 40) b.box(-hw + 10, y, hd, hw - 10, y + 16, hd + 0.6, C.glass);
  b.box(-6, 0, hd, 6, 24, hd + 1, beam);
  b.at(0, h, 0, 0).profile('ciOldRoof' + w, [-hw - 5, -1, hw + 5, -1, 0, w * 0.95], -hd - 3, hd + 3, pick(rng, ROOFS)).pop();
  return { solids: [[-hw - 5, 0, -hd - 3, hw + 5, h + w, hd + 3]] };
});
def('ci_church', (b, rng) => {
  const wall = '#efe6d2', roof = '#6c7a8a';
  b.box(-60, 0, -120, 60, 90, 60, wall);
  b.at(0, 90, 0, 0).profile('ciChRoof', [-66, -1, 66, -1, 0, 70], -124, 64, roof).pop();
  for (let z = -100; z < 50; z += 30) { b.box(60, 30, z, 60.8, 70, z + 12, '#9fd3ee'); b.sph(60.4, 70, z + 6, 0.8, '#9fd3ee', 6, 6); }
  b.box(-34, 0, 60, 34, 200, 128, wall);
  b.cone(0, 94, 200, 300, 40, 1, roof, 4);
  b.box(-12, 0, 128, 12, 50, 129, C.woodD); b.sph(0, 50, 128.5, 12, C.woodD, 12, 1);
  b.cyl(0, 129, 150, 151, 14, C.white, 18); b.box(-0.8, 150, 130, 0.8, 162, 131, C.ink); b.box(-0.8, 150, 130, 8, 151.5, 131, C.ink);
  b.box(-10, 172, 128, 10, 188, 128.6, C.ink);
  b.box(-1.5, 300, 92.5, 1.5, 320, 95.5, C.yellow); b.box(-7, 310, 92.5, 7, 313, 95.5, C.yellow);
  return { solids: [[-62, 0, -122, 62, 160, 62], [-36, 0, 58, 36, 320, 130]] };
});
def('ci_school', (b, rng) => {
  const wall = pick(rng, ['#f6d27a', '#f3b48f', '#cfe3ef']), trim = pick(rng, [C.red, C.blue, C.green]);
  b.box(-180, 0, -60, 180, 90, 40, wall);
  b.box(100, 0, 40, 180, 90, 160, wall);
  b.box(-182, 90, -62, 182, 96, 42, trim); b.box(98, 90, 40, 182, 96, 162, trim);
  for (let x = -170; x < 90; x += 26) for (const y of [16, 56]) b.box(x, y, 40, x + 16, y + 22, 40.6, C.glass);
  for (let z = 52; z < 150; z += 26) for (const y of [16, 56]) b.box(100, y, z, 99.4, y + 22, z + 16, C.glass);
  b.box(-20, 0, 40, 20, 34, 41, C.glass); b.box(-30, 34, 40, 30, 42, 52, trim);
  b.box(-60, 96, -20, 60, 116, -18, C.white); b.box(-50, 100, -18, 50, 110, -17.4, trim);
  b.cyl(-150, 60, 0, 130, 1.2, C.greyL, 6); b.box(-150, 112, 60, -126, 128, 61, pick(rng, [C.red, C.blue, C.green]));
  return { tops: [[-170, 90, -50, 30, 96, 0.4, 'roof', 1]], solids: [[-182, 0, -62, 182, 116, 42], [98, 0, 40, 182, 96, 162]] };
});
def('ci_hospital', (b, rng) => {
  const wall = C.white, acc = '#5cb8c9';
  b.box(-150, 0, -100, 150, 210, 80, wall);
  b.box(-152, 210, -102, 152, 216, 82, acc);
  for (let y = 20; y < 200; y += 38) { b.box(-150, y, 80, 150, y + 20, 80.6, C.glass); b.box(150, y, -100, 150.6, y + 20, 80, C.glass); }
  b.box(-60, 0, 80, 60, 30, 82, C.glass); b.box(-70, 30, 80, 70, 36, 110, acc);
  for (const [x, z, f] of [[0, 80.8, 'z'], [150.8, -10, 'x']]) {
    if (f === 'z') { b.box(x - 16, 150, z, x + 16, 160, z + 1, C.red); b.box(x - 5, 139, z, x + 5, 171, z + 1, C.red); }
    else { b.box(x, 150, z - 16, x + 1, 160, z + 16, C.red); b.box(x, 139, z - 5, x + 1, 171, z + 5, C.red); }
  }
  b.cyl(-60, -20, 216, 217, 60, '#4f5560', 24); b.ringFlat(-60, 217, -20, 54, 1.5, C.yellow, 24);
  b.box(-72, 217, -36, -67, 217.4, -4, C.white); b.box(-53, 217, -36, -48, 217.4, -4, C.white); b.box(-67, 217, -23, -53, 217.4, -17, C.white);
  b.box(50, 216, -60, 110, 236, -20, C.greyL);
  return { tops: [[-118, -2, -78, 38, 217, 1, 'helipad', 1], [20, 140, 0, 70, 216, 0.4, 'roof', 1]], solids: [[-152, 0, -102, 152, 236, 112]] };
});
def('ci_fireStation', (b, rng) => {
  const wall = CC.brick;
  b.box(-150, 0, -60, 150, 90, 50, wall);
  b.box(-152, 90, -62, 152, 96, 52, C.cream);
  for (let i = 0; i < 3; i++) { const x = -110 + i * 80; b.box(x - 32, 0, 50, x + 32, 62, 50.8, tint(C.red, -0.1)); for (let y = 8; y < 60; y += 9) b.box(x - 32, y, 50.8, x + 32, y + 1, 51.2, tint(C.red, -0.3)); }
  b.box(-120, 70, 50, 120, 84, 51, C.white); b.box(-100, 73, 51, 100, 81, 51.5, C.red);
  b.box(110, 0, -60, 150, 160, -20, wall); b.box(108, 160, -62, 152, 166, -18, C.cream);
  b.box(130, 120, -20, 131, 140, -19.4, C.glass);
  return { tops: [[-140, 100, -50, 40, 96, 0.4, 'roof', 1]], solids: [[-152, 0, -62, 152, 96, 52], [108, 0, -62, 152, 166, -18]] };
});
// The railway station: a hall with an arched glass roof over the platforms (along z) and a
// clock tower at the front.
def('ci_station', (b, rng) => {
  const wall = '#e9d3b0', roof = '#9fc9dc';
  b.box(-120, 0, -230, -40, 70, 230, wall);
  b.box(-122, 70, -232, -38, 76, 232, tint(wall, -0.2));
  for (let z = -210; z < 210; z += 30) { b.box(-40, 14, z, -39.4, 50, z + 16, C.glass); b.sph(-39.7, 50, z + 8, 0.6, C.glass, 8, 8); }
  b.box(-102, 0, 230, -58, 130, 270, wall); b.cone(-80, 250, 130, 165, 30, 1, CC.roofGrey, 4);
  b.cyl(-80, 270, 95, 96, 13, C.white, 18); b.box(-80.6, 95, 270.5, -79.4, 105, 271.5, C.ink); b.box(-80.6, 95, 270.5, -73, 96.2, 271.5, C.ink);
  // platform canopy (glass) on posts
  for (let z = -220; z <= 220; z += 55) for (const x of [-30, 40]) b.cyl(x, z, 0, 64, 2, C.greyD, 6);
  b.at(0, 64, 0, 0).profile('ciStRoof', [-44, 0, 54, 0, 54, 4, 5, 22, -44, 4], -228, 228, roof).pop();
  b.box(-38, 0, -228, 40, 6, 228, C.greyL);
  b.box(-38, 6, -228, -34, 6.4, 228, C.yellow);
  return { tops: [[-36, 38, -220, 220, 6, 0.6, 'platform', 3]], solids: [[-122, 0, -232, -38, 76, 232], [-104, 0, 228, -56, 165, 272], [-46, 60, -230, 56, 88, 230]] };
});
// A stadium: an oval of stands round a pitch, with floodlights.
def('ci_stadium', (b, rng) => {
  const A = 300, B2 = 210, col = pick(rng, [C.blue, C.red, C.green, C.purple]);
  b.cyl(0, 0, 0, 4, A - 70, CC.grass, 32, B2 - 70);
  b.box(-150, 4, -80, 150, 4.6, 80, '#9ad46a');
  b.box(-150, 4.6, -1, 150, 5, 1, C.white); b.ringFlat(0, 5, 0, 28, 1, C.white, 20);
  b.box(-150, 4.6, -80, 150, 5, -78, C.white); b.box(-150, 4.6, 78, 150, 5, 80, C.white);
  for (const s of [-1, 1]) b.box(s * 150 - (s > 0 ? 2 : 0), 4.6, -80, s * 150 + (s < 0 ? 2 : 0), 5, 80, C.white);
  for (const s of [-1, 1]) { b.box(s * 150 - 3, 5, -18, s * 150 + 3, 22, -16, C.white); b.box(s * 150 - 3, 5, 16, s * 150 + 3, 22, 18, C.white); b.box(s * 150 - 3, 20, -18, s * 150 + 3, 22, 18, C.white); }
  // stands: a stepped oval ring (a turned profile, squashed along z)
  b.lathe('ciStand', [232, 0, 300, 0, 300, 70, 290, 70, 290, 58, 268, 58, 268, 44, 252, 44, 252, 30, 236, 30, 236, 14, 232, 14, 232, 0], col, 40);
  b.parts[b.parts.length - 1].m.multiply(new M4().makeScale(1, 1, B2 / A));
  b.lathe('ciStandRoof', [296, 70, 300, 70, 300, 74, 250, 92, 248, 90, 296, 72], tint(col, 0.35), 40);
  b.parts[b.parts.length - 1].m.multiply(new M4().makeScale(1, 1, B2 / A));
  // the crowd: dots on the stands
  for (let i = 0; i < 160; i++) {
    const a = rng() * P * 2, k = Math.floor(rng() * 4), r = 240 + k * 16 + rr(rng, 0, 8);
    b.sph(Math.cos(a) * r, 16 + k * 14 + 2, Math.sin(a) * r * B2 / A, 2.8, pick(rng, [...SHIRTS, C.cream, C.brown]), 2.8, 2.8);
  }
  for (const [x, z] of [[-A + 30, -B2 + 30], [A - 30, -B2 + 30], [-A + 30, B2 - 30], [A - 30, B2 - 30]]) {
    b.cyl(x, z, 0, 170, 3, C.greyL, 8); b.box(x - 14, 170, z - 3, x + 14, 186, z + 3, C.greyD); b.box(x - 12, 172, z + 3, x + 12, 184, z + 3.4, C.yellow);
  }
  return { tops: [[-140, 140, -70, 70, 5, 0.3, 'pitch', 2]], solids: [[-A, 0, -B2, A, 80, -B2 + 70], [-A, 0, B2 - 70, A, 80, B2], [-A, 0, -B2, -A + 80, 80, B2], [A - 80, 0, -B2, A, 80, B2]] };
});
// A road bridge over the river (along z, centred on the river): deck, footpaths, railings, arches.
def('ci_bridge', (b) => {
  const L2 = 232;
  b.box(-60, -2, -L2, 60, 1, L2, CC.asphalt);
  for (let z = -L2 + 20; z < L2 - 20; z += 44) b.box(-1.2, 1, z, 1.2, 1.15, z + 22, CC.line);
  for (const s of [-1, 1]) {
    b.box(s * 60, -2, -L2, s * 90, 2, L2, CC.path);
    b.box(s * 88 - 1.5, 2, -L2, s * 88 + 1.5, 12, L2, C.white);
    for (let z = -L2; z < L2; z += 24) b.box(s * 88 - 1, 2, z, s * 88 + 1, 12, z + 2, C.greyL);
    b.box(s * 89 - 2, 12, -L2, s * 89 + 2, 14, L2, '#5f7a99');
  }
  b.box(-90, -8, -L2, 90, -2, L2, '#cdb99a');
  for (const z of [-110, 110]) { b.box(-80, -22, z - 16, 80, -8, z + 16, '#cdb99a'); }
  for (const z of [-170, 0, 170]) for (const s of [-1, 1]) b.at(s * 91, -40, z, 0).rot(0, P / 2, 0).arc(0, 0, 0, 32, 3, '#b8a385', P, 0).pop().pop();
  return { solids: [], tops: [] };
});
def('ci_warehouse', (b, rng, o = {}) => {
  const w = o.w || 220, d = o.d || 120, col = pick(rng, ['#b9c7d4', '#d8b38a', '#9fb7a0', '#c9a9a0']), hw = w / 2, hd = d / 2;
  b.box(-hw, 0, -hd, hw, 70, hd, col);
  b.push(rotY(P / 2)).profile('ciWhRoof' + d, [-hd - 3, 0, hd + 3, 0, 0, 22], -hw - 2, hw + 2, tint(col, -0.25)).pop();
  b.parts[b.parts.length - 1].m.premultiply(new M4().makeTranslation(0, 70, 0));
  for (let x = -hw + 20; x < hw - 40; x += 60) { b.box(x, 0, hd, x + 40, 50, hd + 0.8, C.greyL); for (let y = 6; y < 50; y += 7) b.box(x, y, hd + 0.8, x + 40, y + 1, hd + 1.1, C.grey); }
  for (let x = -hw + 10; x < hw - 10; x += 22) b.box(x, 56, hd, x + 14, 64, hd + 0.6, C.glass);
  b.box(-hw + 20, 46, hd + 0.5, -hw + 80, 54, hd + 1.2, C.white);
  return { solids: [[-hw - 2, 0, -hd - 3, hw + 2, 92, hd + 3]] };
});
def('ci_containers', (b, rng) => { // a stack of shipping containers
  for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) if (k === 0 || rng() < 0.6) {
    const c = pick(rng, [C.red, C.blue, C.green, C.orange, C.teal, C.purple, C.yellow]);
    b.box(-45, k * 20, -16 + i * 34 - 34, 45, k * 20 + 19, 16 + i * 34 - 34, c);
    for (let x = -40; x < 42; x += 6) b.box(x, k * 20 + 2, 16 + i * 34 - 34, x + 2, k * 20 + 17, 16.6 + i * 34 - 34, tint(c, -0.25));
  }
  return { solids: [[-46, 0, -52, 46, 40, 52]] };
});
def('ci_dockCrane', (b, rng) => {
  const c = pick(rng, [C.orange, C.red, C.blue]);
  for (const x of [-30, 30]) for (const z of [-30, 30]) b.box(x - 3, 0, z - 3, x + 3, 160, z + 3, c);
  b.box(-34, 150, -34, 34, 166, 34, c);
  b.box(-6, 166, -40, 6, 176, 200, c); b.box(-14, 170, 30, 14, 200, 60, C.white); b.box(-12, 180, 60, 12, 194, 61, C.glass);
  b.tube([0, 176, 150], [0, 110, 150], 0.6, C.dark, 4); b.box(-8, 104, 144, 8, 110, 156, C.yellow);
  return { solids: [[-36, 0, -42, 36, 200, 202]] };
});
// A tower crane over a building site (scenery; the diggers and mixers are things to find).
def('ci_towerCrane', (b, rng) => {
  const c = C.yellow;
  b.box(-8, 0, -8, 8, 6, 8, C.greyD);
  for (let y = 6; y < 420; y += 20) { b.box(-6, y, -6, 6, y + 2, 6, c); for (const [x, z] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) b.box(x - 1, y, z - 1, x + 1, y + 20, z + 1, c); b.tube([-6, y, 6], [6, y + 20, 6], 0.6, c, 4); }
  b.box(-6, 420, -60, 6, 432, 260, c); b.box(-14, 404, -6, 14, 420, 18, C.white); b.box(-13, 408, 18, 13, 418, 18.6, C.glass);
  b.box(-12, 410, -70, 12, 430, -50, C.greyD);
  b.tube([0, 420, 200], [0, 300, 200], 0.6, C.dark, 4); b.box(-10, 290, 190, 10, 300, 210, C.orange);
  return { solids: [[-12, 0, -12, 12, 400, 12], [-16, 400, -72, 16, 434, 262]] };
});
def('ci_siteBuilding', (b, rng) => { // a half-built block in scaffolding
  b.box(-80, 0, -60, 80, 8, 60, C.greyL);
  for (let f = 0; f < 4; f++) {
    const y = 8 + f * 40;
    for (const x of [-76, -26, 24, 74]) for (const z of [-56, 0, 56]) b.box(x - 3, y, z - 3, x + 3, y + 40, z + 3, CC.concrete);
    b.box(-80, y + 36, -60, 80, y + 40, 60, CC.concrete);
  }
  b.box(-80, 8, -60, 0, 88, -54, CC.brick);
  for (let y = 8; y < 170; y += 20) { b.box(-86, y, 62, 86, y + 1.5, 70, C.orange); b.box(86, y, -66, 94, y + 1.5, 70, C.orange); }
  for (let x = -86; x <= 86; x += 28) b.box(x - 1, 0, 68, x + 1, 170, 70, C.greyD);
  for (let z = -66; z <= 70; z += 28) b.box(92, 0, z - 1, 94, 170, z + 1, C.greyD);
  return { tops: [[-74, 74, -54, 54, 168, 0.4, 'roof', 1]], solids: [[-86, 0, -66, 96, 170, 72]] };
});
def('ci_portacabin', (b, rng) => {
  const c = pick(rng, [C.blue, C.green, C.white]);
  b.box(-36, 2, -14, 36, 30, 14, c); b.box(-36, 30, -15, 36, 32, 15, C.greyD);
  for (const x of [-26, 6]) b.box(x, 12, 14, x + 16, 24, 14.6, C.glass);
  b.box(-6, 2, 14, 4, 26, 14.6, C.greyD);
  return { solids: [[-37, 0, -15, 37, 32, 16]] };
});
def('ci_pipes', (b, rng) => { for (let i = 0; i < 5; i++) b.at(-12 + (i % 3) * 8 + (i > 2 ? 4 : 0), 3.5 + (i > 2 ? 7 : 0), 0, 0).rot(P / 2, 0, 0).cyl(0, 0, -30, 30, 3.8, i % 2 ? C.orange : C.greyL, 10).pop().pop(); return { solids: [[-18, 0, -30, 18, 16, 30]] }; });
def('ci_bricks', (b, rng) => { b.box(-14, 0, -10, 14, 3, 10, C.woodL); for (let i = 0; i < 3; i++) b.box(-12, 3 + i * 6, -8, 12, 9 + i * 6, 8, CC.brick); return { solids: [[-14, 0, -10, 14, 21, 10]] }; });
def('ci_sandPile', (b, rng) => { b.sph(0, 0, 0, 26, pick(rng, [CC.sand, C.greyL, CC.dirtD]), 14, 22); return { solids: [[-26, 0, -22, 26, 14, 22]] }; });
def('ci_cone', (b) => { b.box(-3, 0, -3, 3, 0.8, 3, C.orange); b.cone(0, 0, 0.8, 10, 2.4, 0.3, C.orange, 8); b.cone(0, 0, 4, 6.4, 1.6, 1.2, C.white, 8); return { solids: [[-3, 0, -3, 3, 10, 3]] }; });
def('ci_barrier', (b) => { for (const x of [-18, 18]) b.box(x - 1, 0, -2, x + 1, 14, 2, C.white); b.box(-20, 9, -1, 20, 14, 1, C.red); for (let x = -16; x < 18; x += 8) b.box(x, 9, 1, x + 4, 14, 1.4, C.white); return { solids: [[-21, 0, -3, 21, 14, 3]] }; });
// The fair: a big wheel, a carousel and a circus tent.
def('ci_ferris', (b, rng) => {
  const R = 130, c = pick(rng, [C.white, C.pink, C.sky]);
  for (const s of [-1, 1]) { b.tube([s * 12, 0, -70], [s * 12, 150, 0], 3, C.greyL, 6); b.tube([s * 12, 0, 70], [s * 12, 150, 0], 3, C.greyL, 6); }
  b.push(new M4().makeTranslation(0, 150, 0).multiply(rotY(P / 2)));
  b.ring(0, 0, -10, R, 2.4, c, 40); b.ring(0, 0, 10, R, 2.4, c, 40);
  b.at(0, 0, 0, 0).rot(P / 2, 0, 0).cyl(0, 0, -12, 12, 8, C.greyD, 12).pop().pop();
  for (let i = 0; i < 12; i++) {
    const a = i * P / 6, x = Math.cos(a) * R, y = Math.sin(a) * R;
    b.tube([0, 0, -10], [x, y, -10], 1, c, 4); b.tube([0, 0, 10], [x, y, 10], 1, c, 4);
    b.box(x - 8, y - 18, -8, x + 8, y - 4, 8, pick(rng, [C.red, C.yellow, C.blue, C.green, C.orange, C.purple]));
    b.box(x - 9, y - 4, -9, x + 9, y - 2, 9, C.white);
  }
  b.pop();
  return { solids: [[-24, 0, -150, 24, 300, 150]] };
});
def('ci_carousel', (b, rng) => {
  b.cyl(0, 0, 0, 6, 70, C.cream, 24);
  b.cyl(0, 0, 6, 64, 8, C.yellow, 12);
  for (let i = 0; i < 10; i++) {
    const a = i * P / 5, x = Math.cos(a) * 54, z = Math.sin(a) * 54;
    b.cyl(x, z, 6, 62, 1, C.yellow, 5);
    b.at(x, 22, z, -a).sph(0, 0, 0, 7, pick(rng, [C.white, C.pink, C.sky, C.butter]), 4, 4).sph(0, 5, 6, 3.4, C.white).pop();
  }
  b.cone(0, 0, 62, 100, 78, 4, C.red, 20);
  for (let i = 0; i < 10; i++) { const a = i * P / 5 + 0.3; b.at(Math.cos(a) * 60, 68, Math.sin(a) * 60, -a).box(-2, 0, -14, 2, 24, 14, C.white).pop(); }
  b.sph(0, 104, 0, 6, C.yellow);
  return { solids: [[-78, 0, -78, 78, 110, 78]] };
});
def('ci_bigTop', (b, rng) => {
  const a = pick(rng, [C.red, C.blue, C.purple]);
  b.cyl(0, 0, 0, 50, 110, C.white, 24);
  for (let i = 0; i < 12; i += 2) b.at(0, 0, 0, i * P / 6).box(-26, 0, 108, 26, 50, 110.5, a).pop();
  b.cone(0, 0, 50, 140, 116, 4, C.white, 24);
  for (let i = 0; i < 12; i += 2) b.at(0, 50, 0, i * P / 6).profile('ciTopStripe', [-30, 0, 30, 0, 1.2, 88, -1.2, 88], 112, 114, a).pop();
  b.cyl(0, 0, 140, 172, 1.4, C.greyD, 6); b.box(0, 162, -0.5, 20, 172, 0.5, C.yellow);
  b.box(-20, 0, 108, 20, 44, 112, C.ink);
  return { solids: [[-116, 0, -116, 116, 175, 116]] };
});
def('ci_stall', (b, rng) => { // a market stall with a striped awning and crates of produce
  const aw = pick(rng, [C.red, C.green, C.blue, C.orange, C.purple, C.pink, C.teal]), w = 40;
  b.box(-w / 2, 0, -12, w / 2, 14, 12, C.woodL);
  for (let i = 0; i < 4; i++) {
    const x = -15 + i * 10, c = pick(rng, [C.red, C.orange, C.yellow, C.lime, C.green, C.purple, C.pink]);
    b.box(x - 4.5, 14, -9, x + 4.5, 17, 9, C.woodD);
    b.box(x - 3.6, 17, -7.6, x + 3.6, 19.4, 7.6, c);
  }
  for (const x of [-w / 2 + 1, w / 2 - 1]) for (const z of [-11, 11]) b.box(x - 0.8, 0, z - 0.8, x + 0.8, 34, z + 0.8, C.woodD);
  for (let i = 0; i < 6; i++) b.box(-w / 2 - 2 + i * (w + 4) / 6, 34, -14, -w / 2 - 2 + (i + 1) * (w + 4) / 6, 37, 15, i % 2 ? C.white : aw);
  b.at(0, 4, -18, 0); person(b, rng, { pose: 'stand' }); b.pop();
  return { solids: [[-w / 2 - 2, 0, -24, w / 2 + 2, 37, 15]] };
});
def('ci_fountain', (b, rng) => {
  b.cyl(0, 0, 0, 6, 44, C.greyL, 28); b.cyl(0, 0, 6, 6.6, 40, CC.water, 28);
  b.cyl(0, 0, 6, 22, 6, C.greyL, 12); b.cyl(0, 0, 22, 25, 16, C.greyL, 16); b.cyl(0, 0, 25, 25.5, 14, CC.water, 16);
  b.glow(); for (let i = 0; i < 6; i++) { const a = i * P / 3; b.tube([0, 26, 0], [Math.cos(a) * 20, 8, Math.sin(a) * 20], 1.2, '#cdeefe', 5); } b.sph(0, 34, 0, 4, '#e6f7ff'); b.glow(false);
  return { solids: [[-44, 0, -44, 44, 38, 44]] };
});
def('ci_statue', (b, rng) => {
  b.box(-12, 0, -12, 12, 30, 12, C.greyL); b.box(-14, 30, -14, 14, 33, 14, C.grey);
  const s = '#8fbfa8';
  b.sph(0, 45, 0, 7, s, 9, 6); b.sph(0, 58, 0, 5, s); b.capsule([5, 48, 0], [12, 62, 2], 2, s); b.box(10, 60, 0, 14, 72, 3, s);
  return { solids: [[-14, 0, -14, 14, 72, 14]] };
});
// Trees: a round leafy tree, a cone-shaped one, a blossom tree.
def('ci_tree', (b, rng, o = {}) => {
  const k = o.k || pick(rng, ['round', 'round', 'cone', 'blossom']), s = rr(rng, 0.85, 1.25);
  b.push(new M4().makeScale(s, s, s));
  b.cyl(0, 0, 0, 22, 2.6, C.woodD, 8);
  if (k === 'cone') { b.cone(0, 0, 14, 44, 16, 1, C.leafD, 10); b.cone(0, 0, 28, 58, 12, 1, C.leaf, 10); }
  else { const c = k === 'blossom' ? [C.pink, C.rose] : [C.leaf, C.leafD]; for (let i = 0; i < 3; i++) b.sph(rr(rng, -7, 7), rr(rng, 30, 42), rr(rng, -7, 7), rr(rng, 11, 15), c[i % 2], undefined, undefined, 8, 6); }
  b.pop();
  return { solids: [[-14 * s, 0, -14 * s, 14 * s, 58 * s, 14 * s]] };
});
def('ci_hedge', (b, rng, o = {}) => { const w = o.w || 60; b.box(-w / 2, 0, -5, w / 2, 12, 5, C.leafD); for (let x = -w / 2 + 6; x < w / 2 - 2; x += 12) b.sph(x, 12, 0, 6, C.leaf, 3, 5.4, 6, 4); return { solids: [[-w / 2, 0, -6, w / 2, 16, 6]] }; });
def('ci_lamp', (b) => { b.cyl(0, 0, 0, 52, 0.9, C.greyD, 6); b.tube([0, 52, 0], [0, 54, 8], 0.8, C.greyD, 5); b.sph(0, 52, 9, 2.4, C.butter, 1.4, 2.4); return { solids: [[-2, 0, -2, 2, 56, 12]] }; });
def('ci_lights', (b) => { // traffic lights
  b.cyl(0, 0, 0, 40, 0.9, C.greyD, 6); b.box(-3, 34, -2.5, 3, 52, 2.5, C.dark);
  b.sph(0, 48.5, 2.6, 1.8, C.red, 1.8, 0.8); b.sph(0, 43, 2.6, 1.8, C.yellow, 1.8, 0.8); b.sph(0, 37.5, 2.6, 1.8, C.lime, 1.8, 0.8);
  return { solids: [[-3, 0, -3, 3, 52, 4]] };
});
def('ci_busStop', (b, rng) => {
  b.box(-24, 0, -6, 24, 1, 6, C.greyL);
  for (const x of [-22, 22]) b.box(x - 0.8, 0, -5, x + 0.8, 32, -3, C.greyD);
  b.box(-24, 32, -7, 24, 34, 7, C.greyD); b.box(-22, 2, -5, 22, 30, -4.4, C.glass);
  b.box(-14, 8, -3, 14, 10, 2, C.woodD);
  b.cyl(28, 0, 0, 40, 0.8, C.greyD, 5); b.cyl(28, 0, 40, 41.5, 4, C.red, 12);
  return { solids: [[-25, 0, -7, 33, 41, 7]] };
});
def('ci_bench', (b, rng) => { const c = pick(rng, [C.woodD, C.green, C.red]); b.box(-12, 6, -4, 12, 7.4, 4, c); b.box(-12, 8, -4.4, 12, 15, -3.4, c); for (const x of [-10, 10]) b.box(x - 0.8, 0, -4, x + 0.8, 6, 3, C.dark); return { solids: [[-12, 0, -5, 12, 15, 4]] }; });
def('ci_cafe', (b, rng) => { // a café table with a parasol and chairs
  const c = pick(rng, [C.red, C.green, C.blue, C.orange, C.teal, C.white]);
  b.cyl(0, 0, 0, 11, 0.6, C.greyD, 5); b.cyl(0, 0, 11, 12, 7, C.white, 12);
  b.cyl(0, 0, 12, 34, 0.5, C.greyD, 5); b.cone(0, 0, 30, 37, 18, 1, c, 8);
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + rr(rng, -0.3, 0.3); b.at(Math.cos(a) * 11, 0, Math.sin(a) * 11, -a).box(-3, 6, -3, 3, 7, 3, C.woodD).box(2, 7, -3, 3, 14, 3, C.woodD).pop(); }
  if (rng() < 0.6) { b.at(-12, 0, 6, 1); person(b, rng, { pose: 'sit' }); b.pop(); }
  return { solids: [[-18, 0, -18, 18, 37, 18]] };
});
def('ci_kiosk', (b, rng) => { // a newspaper or flower kiosk
  const c = pick(rng, [C.green, C.blue, C.red, C.purple]);
  b.box(-14, 0, -12, 14, 28, 12, c); b.box(-16, 28, -14, 16, 32, 14, tint(c, -0.2));
  b.box(-12, 10, 12, 12, 24, 12.6, C.glass); b.box(-14, 8, 12, 14, 10, 18, C.woodL);
  for (let x = -11; x < 12; x += 4) b.box(x, 10, 13, x + 3, 14, 17, pick(rng, [C.white, C.pink, C.yellow, C.sky, C.red]));
  return { solids: [[-16, 0, -14, 16, 32, 18]] };
});
def('ci_pond', (b, rng, o = {}) => { // a pond with ducks and lily pads; o.w, o.d
  const w = o.w || 240, d = o.d || 160;
  b.cyl(0, 0, 0, 1.4, w / 2 + 6, C.greyL, 32, d / 2 + 6);
  b.cyl(0, 0, 0, 1.8, w / 2, CC.water, 32, d / 2);
  for (let i = 0; i < 10; i++) { const a = rng() * P * 2, r = rr(rng, 0.2, 0.85); b.cyl(Math.cos(a) * r * w / 2, Math.sin(a) * r * d / 2, 1.8, 2.2, rr(rng, 3, 5), C.leaf, 10); }
  for (let i = 0; i < 8; i++) {
    const a = rng() * P * 2, r = rr(rng, 0.15, 0.8), x = Math.cos(a) * r * w / 2, z = Math.sin(a) * r * d / 2, t = rng() * P * 2;
    b.at(x, 2, z, t).sph(0, 1.5, 0, 2.4, C.white, 1.8, 3.4).sph(0, 3.6, 2.4, 1.4, i % 3 ? C.white : C.leafD).cone(0, 3.4, 3.4, 3.8, 0.7, 0.1, C.orange, 5).pop();
  }
  return { tops: [], solids: [[-w / 2 - 6, 0, -d / 2 - 6, w / 2 + 6, 4, d / 2 + 6]] };
});
def('ci_play', (b, rng) => { // a little playground: slide, swings, roundabout
  b.box(-40, 0, -30, 40, 0.8, 30, CC.sand);
  b.box(-34, 0, -24, -26, 24, -16, C.red); b.box(-36, 24, -26, -24, 26, -14, C.yellow);
  b.tube([-30, 25, -14], [-30, 2, 12], 3, C.blue, 6);
  for (const x of [6, 30]) b.box(x - 1, 0, -24, x + 1, 30, -22, C.greyD); b.box(4, 30, -24, 32, 32, -22, C.greyD);
  for (const x of [12, 24]) { b.tube([x, 30, -23], [x, 10, -23], 0.4, C.dark, 4); b.box(x - 3, 9, -25, x + 3, 10, -21, C.red); }
  b.cyl(20, 14, 0, 3, 12, C.green, 14);
  for (let i = 0; i < 3; i++) if (rng() < 0.7) { b.at(rr(rng, -30, 30), 0.8, rr(rng, 0, 24), rng() * 6); person(b, rng, { pose: pick(rng, ['wave', 'walk', 'stand']), kid: true }); b.pop(); }
  return { solids: [[-40, 0, -30, 40, 32, 30]] };
});
def('ci_court', (b, rng) => {
  const c = pick(rng, ['#e3824f', '#4f93e0', '#5cbf60']);
  b.box(-60, 0, -36, 60, 1, 36, c);
  b.box(-60, 1, -0.6, 60, 1.2, 0.6, C.white); b.ringFlat(0, 1.2, 0, 10, 0.6, C.white, 16);
  for (const s of [-1, 1]) { b.box(s * 58 - 1, 0, -1, s * 58 + 1, 30, 1, C.greyD); b.box(s * 56 - 0.5, 26, -6, s * 56 + 0.5, 34, 6, C.white); b.ring(s * 52, 27, 0, 3, 0.4, C.orange, 10); }
  return { tops: [[-58, 58, -34, 34, 1.2, 0.3, 'court', 2]], solids: [[-60, 0, -36, 60, 34, 36]] };
});
def('ci_pitchSmall', (b) => { // a grass football pitch with goals
  b.box(-110, 0, -64, 110, 0.6, 64, '#9ad46a');
  for (let x = -100; x < 100; x += 40) b.box(x, 0.6, -60, x + 20, 0.7, 60, '#8fca60');
  b.box(-102, 0.7, -60, 102, 0.9, -58, C.white); b.box(-102, 0.7, 58, 102, 0.9, 60, C.white); b.box(-1, 0.7, -60, 1, 0.9, 60, C.white);
  for (const s of [-1, 1]) { b.box(s * 102 - 1, 0.7, -60, s * 102 + 1, 0.9, 60, C.white); b.box(s * 102 - 1, 0, -12, s * 102 + 1, 12, -10, C.white); b.box(s * 102 - 1, 0, 10, s * 102 + 1, 12, 12, C.white); b.box(s * 102 - 1, 10, -12, s * 102 + 1, 12, 12, C.white); }
  b.ringFlat(0, 0.8, 0, 16, 0.8, C.white, 18);
  return { tops: [[-96, 96, -56, 56, 0.9, 0.4, 'pitch', 2]], solids: [[-104, 0, -14, -100, 12, 14], [100, 0, -14, 104, 12, 14]] };
});
def('ci_bandstand', (b, rng) => {
  b.cyl(0, 0, 0, 8, 34, C.white, 8);
  for (let i = 0; i < 8; i++) { const a = i * P / 4; b.cyl(Math.cos(a) * 30, Math.sin(a) * 30, 8, 44, 1.4, C.white, 6); }
  b.cone(0, 0, 44, 66, 38, 2, C.green, 8);
  for (let i = 0; i < 4; i++) { b.at(rr(rng, -16, 16), 8, rr(rng, -16, 16), rng() * 6); person(b, rng, { pose: 'stand', shirt: C.red }); b.pop(); }
  return { solids: [[-38, 0, -38, 38, 66, 38]] };
});
def('ci_blanket', (b, rng) => { // a picnic on a blanket
  b.box(-14, 0, -11, 14, 0.6, 11, pick(rng, [C.red, C.blue, C.yellow, C.pink]));
  for (let x = -12; x < 14; x += 6) b.box(x, 0.6, -11, x + 3, 0.8, 11, C.white);
  b.box(-4, 0.6, -3, 4, 6, 3, C.woodL);
  for (let i = 0; i < 2; i++) { b.at(rr(rng, -10, 10), 0.6, rr(rng, -6, 6), rng() * 6); person(b, rng, { pose: 'sit' }); b.pop(); }
  return { solids: [[-14, 0, -11, 14, 22, 11]] };
});
def('ci_flowerbed', (b, rng, o = {}) => {
  const w = o.w || 50, d = o.d || 20;
  b.box(-w / 2, 0, -d / 2, w / 2, 3, d / 2, C.greyL); b.box(-w / 2 + 1.5, 3, -d / 2 + 1.5, w / 2 - 1.5, 3.4, d / 2 - 1.5, C.brown);
  for (let x = -w / 2 + 4; x < w / 2 - 2; x += 6) for (let z = -d / 2 + 4; z < d / 2 - 2; z += 6) b.box(x - 2, 3.4, z - 2, x + 2, 6.4, z + 2, pick(rng, [C.red, C.pink, C.yellow, C.purple, C.white, C.orange]));
  return { solids: [[-w / 2, 0, -d / 2, w / 2, 7, d / 2]] };
});
def('ci_carPark', (b, rng, o = {}) => { // parking bays (flat lines), along x
  const n = o.n || 6;
  for (let i = 0; i <= n; i++) b.box(-n * 15 + i * 30 - 0.8, 0, -36, -n * 15 + i * 30 + 0.8, 0.3, 36, CC.line);
  return { tops: [], solids: [] };
});
def('ci_lightpole', (b) => { // tall flood light for the car park and the quay
  b.cyl(0, 0, 0, 90, 1.2, C.greyL, 6); b.box(-5, 90, -2, 5, 94, 6, C.greyD); b.box(-4, 89.4, 0, 4, 90, 5, C.butter);
  return { solids: [[-5, 0, -3, 5, 94, 7]] };
});
def('ci_bollard', (b) => { b.cyl(0, 0, 0, 5, 1.6, C.dark, 8); b.cyl(0, 0, 5, 6, 2.2, C.dark, 8); return { solids: [[-2.2, 0, -2.2, 2.2, 6, 2.2]] }; });
def('ci_balloons', (b, rng) => { // a balloon seller
  b.at(0, 0, 0, 0); person(b, rng, { pose: 'wave' }); b.pop();
  for (let i = 0; i < 6; i++) { const x = 5 + rr(rng, -6, 6), y = 34 + rr(rng, 0, 10), z = rr(rng, -5, 5); b.tube([5.4, 22, 0.4], [x, y - 3, z], 0.15, C.ink, 3); b.sph(x, y, z, 2.6, pick(rng, [C.red, C.yellow, C.blue, C.green, C.pink, C.purple]), 3.2, 2.6); }
  return { solids: [[-6, 0, -6, 12, 48, 6]] };
});


// Small things that fill every gap in the town.
def('ci_planter', (b, rng) => { b.box(-6, 0, -6, 6, 6, 6, pick(rng, [C.greyL, C.woodD, C.white])); b.sph(0, 9, 0, 5.4, pick(rng, [C.leaf, C.leafD]), 5, 5.4, 8, 6); if (rng() < 0.5) for (let i = 0; i < 3; i++) b.box(rr(rng, -4, 3), 11, rr(rng, -4, 3), 0, 13, 0, pick(rng, [C.pink, C.red, C.yellow])); return { solids: [[-6, 0, -6, 6, 14, 6]] }; });
def('ci_bin', (b, rng) => { b.cyl(0, 0, 0, 8, 2.6, pick(rng, [C.greyD, C.green, C.navy]), 8); b.cyl(0, 0, 8, 9, 3, C.dark, 8); return { solids: [[-3, 0, -3, 3, 9, 3]] }; });
def('ci_bikeRack', (b, rng) => {
  b.box(-20, 0, -1, 20, 0.6, 1, C.greyD);
  for (let i = 0; i < 4; i++) if (rng() < 0.8) { const x = -15 + i * 10, f = pick(rng, [C.red, C.blue, C.green, C.orange, C.purple]); for (const z of [-6, 6]) b.at(x, 4.5, z, 0).rot(0, 0, P / 2).cyl(0, 0, -0.5, 0.5, 4, C.dark, 8).pop().pop(); b.tube([x, 4.5, -6], [x, 9, 0], 0.5, f, 4); b.tube([x, 9, 0], [x, 4.5, 6], 0.5, f, 4); }
  return { solids: [[-21, 0, -11, 21, 10, 11]] };
});
def('ci_bush', (b, rng) => { const c = pick(rng, [C.leaf, C.leafD, '#7fbf5a']); b.sph(0, 6, 0, 8, c, 7, 8, 8, 6); b.sph(5, 5, 3, 5, tint(c, 0.1), 5, 5, 8, 6); if (rng() < 0.4) for (let i = 0; i < 4; i++) b.box(rr(rng, -6, 6) - 1, 11, rr(rng, -6, 6) - 1, 0, 13, 0, pick(rng, [C.pink, C.white, C.red, C.purple])); return { solids: [[-8, 0, -8, 10, 13, 10]] }; });
def('ci_shed', (b, rng) => { const c = pick(rng, ['#7fa06a', '#a56d3d', '#5f7a99', '#c25b46', C.cream]); b.box(-14, 0, -10, 14, 24, 10, c); b.at(0, 24, 0, 0).push(rotY(P / 2)).profile('ciShed', [-12, -0.5, 12, -0.5, 0, 8], -16, 16, C.greyD).pop().pop(); b.box(-5, 0, 10, 5, 20, 10.6, tint(c, -0.25)); return { solids: [[-16, 0, -12, 16, 32, 12]] }; });
def('ci_tramp', (b, rng) => { const c = pick(rng, [C.blue, C.green, C.red]); for (let i = 0; i < 4; i++) { const a = i * P / 2 + 0.6; b.tube([Math.cos(a) * 16, 0, Math.sin(a) * 16], [Math.cos(a) * 16, 7, Math.sin(a) * 16], 0.6, C.greyL, 4); } b.cyl(0, 0, 7, 8, 17, c, 14); b.cyl(0, 0, 8, 8.3, 14, C.dark, 14); if (rng() < 0.5) { b.at(0, 8.3, 0, rng() * 6); person(b, rng, { pose: 'wave', kid: true }); b.pop(); } return { solids: [[-17, 0, -17, 17, 24, 17]] }; });
def('ci_pool', (b, rng) => { b.box(-26, 0, -15, 26, 2, 15, C.white); b.box(-23, 2, -12, 23, 2.3, 12, '#6fd3f2'); for (let i = 0; i < 2; i++) b.box(30, 0, -12 + i * 14, 44, 2.5, -4 + i * 14, pick(rng, [C.white, C.yellow, C.sky, C.pink])); if (rng() < 0.6) b.ring(rr(rng, -14, 14), 2.6, rr(rng, -6, 6), 3.4, 1.3, pick(rng, [C.pink, C.yellow, C.orange]), 10); return { solids: [[-26, 0, -15, 44, 4, 15]] }; });
def('ci_washline', (b, rng) => { for (const x of [-22, 22]) b.box(x - 0.6, 0, -0.6, x + 0.6, 22, 0.6, C.greyL); b.tube([-22, 21, 0], [22, 21, 0], 0.25, C.greyD, 3); for (let x = -18; x < 18; x += rr(rng, 5, 8)) b.box(x, 13 + rr(rng, 0, 3), -0.4, x + 4.4, 21, 0.4, pick(rng, [C.red, C.blue, C.yellow, C.pink, C.white, C.green, C.purple])); return { solids: [[-23, 0, -2, 23, 22, 2]] }; });
def('ci_veg', (b, rng) => { b.box(-18, 0, -10, 18, 3, 10, C.woodD); b.box(-17, 3, -9, 17, 3.3, 9, '#9b6a42'); for (let r = 0; r < 3; r++) for (let x = -14; x < 15; x += 5) b.box(x - 1.6, 3.3, -6 + r * 6 - 1.6, x + 1.6, 6.4, -6 + r * 6 + 1.6, pick(rng, [C.leaf, C.leafD, C.lime])); return { solids: [[-18, 0, -10, 18, 7, 10]] }; });
def('ci_fenceRun', (b, rng, o = {}) => { const w = o.w || 100, c = o.col || pick(rng, [C.white, C.woodL, C.woodD]); b.box(-w / 2, 0, -0.6, w / 2, 7, 0.6, c); for (let x = -w / 2; x <= w / 2; x += 12) b.box(x - 0.8, 0, -0.9, x + 0.8, 9, 0.9, tint(c, -0.1)); return { solids: [[-w / 2, 0, -1, w / 2, 9, 1]] }; });
def('ci_bigPlanter', (b, rng) => { b.box(-22, 0, -22, 22, 8, 22, C.greyL); b.box(-20, 8, -20, 20, 8.6, 20, '#9b6a42'); b.cyl(0, 0, 8, 26, 2.2, C.woodD, 6); for (let i = 0; i < 3; i++) b.sph(rr(rng, -6, 6), rr(rng, 30, 38), rr(rng, -6, 6), rr(rng, 9, 12), i % 2 ? C.leaf : C.leafD, undefined, undefined, 8, 6); for (let i = 0; i < 6; i++) b.box(rr(rng, -17, 15), 8.6, rr(rng, -17, 15), 0, 11, 0, pick(rng, [C.pink, C.red, C.yellow, C.white])); return { solids: [[-22, 0, -22, 22, 48, 22]] }; });
def('ci_market', (b, rng) => { // a canopy of food stands round a table, with people eating
  b.box(-24, 0, -14, 24, 9, 14, C.woodL); for (let i = 0; i < 4; i++) b.box(-20 + i * 10, 9, -10, -14 + i * 10, 12, 10, pick(rng, [C.white, C.butter, C.pink, C.sky]));
  for (const x of [-22, 22]) for (const z of [-12, 12]) b.box(x - 0.8, 0, z - 0.8, x + 0.8, 30, z + 0.8, C.greyD);
  b.box(-26, 30, -16, 26, 32, 16, pick(rng, [C.white, C.cream, C.teal]));
  for (let i = 0; i < 3; i++) { b.at(rr(rng, -18, 18), 0, pick(rng, [-18, 18]), rng() * 6); person(b, rng, { pose: 'stand' }); b.pop(); }
  return { solids: [[-26, 0, -22, 26, 32, 22]] };
});

// ================================================================= city: things to find
TARGET_INFO.ci_taxi = { label: 'Taxis', icon: { rot: 2.271 } };
TARGET_INFO.ci_iceCream = { label: 'Ice-cream vans', icon: { rot: 2.271 } };
TARGET_INFO.ci_fireEngine = { label: 'Fire engines', icon: { rot: 2.271 } };
TARGET_INFO.ci_heli = { label: 'Helicopters', icon: { rot: 2.171 } };
TARGET_INFO.ci_hotdog = { label: 'Hot dog carts', icon: { rot: 0.6 } };
TARGET_INFO.ci_digger = { label: 'Diggers', icon: { rot: 2.471 } };
TARGET_INFO.ci_mixer = { label: 'Cement mixers', icon: { rot: 2.271 } };
TARGET_INFO.ci_blimp = { label: 'Airships', icon: { rot: 2.071 } };

// A yellow taxi with a chequered band and a sign on the roof.
def('ci_taxi', (b, rng) => {
  const hw = 11.5, col = '#f6c629';
  b.push(rotY(-P / 2));
  b.profile('ciCar', CAR_BODY, -hw, hw, col);
  b.profile('ciCarWin', CAR_WIN, -hw - 0.3, hw + 0.3, C.glass);
  b.box(-2, 13, -hw - 0.4, 0, 19.6, hw + 0.4, col);
  b.pop();
  for (const s of [-1, 1]) for (let i = 0; i < 10; i++) b.box(s * (hw + 0.1), i % 2 ? 9 : 10.5, -22 + i * 4.6, s * (hw + 0.6), i % 2 ? 10.5 : 12, -17.4 + i * 4.6, C.ink);
  b.box(-6, 20.5, -4, 6, 25, 4, C.white); b.box(-5, 21.5, 4, 5, 24, 4.3, C.ink); b.box(-5, 21.5, -4.3, 5, 24, -4, C.ink);
  wheels(b, [-18, 18], hw, 4.2, true);
  for (const s of [-1, 1]) { b.sph(s * 7, 9, 30.6, 2, C.white, 2, 1.4); b.box(s * 8 - 2.5, 8, -31.2, s * 8 + 2.5, 10.5, -30.4, C.red); }
  return { solids: [[-hw - 1, 0, -32, hw + 1, 25, 32]] };
});
// An ice-cream van: pastel body, a serving hatch and a giant cone on the roof.
def('ci_iceCream', (b, rng) => {
  const col = pick(rng, ['#f7b6cf', '#bfe8d0', '#bfe6ff', '#fbe8a6', '#cdb8ec']), hw = 13;
  b.box(-hw, 4, -32, hw, 32, 14, col);
  b.push(rotY(-P / 2)).profile('ciIceCab', [14, 4, 32, 4, 34, 10, 31, 17, 22, 28, 14, 30], -hw, hw, col).profile('ciIceWin', [22.2, 17, 30.2, 17, 23, 26.4, 22.2, 26.4], -hw - 0.3, hw + 0.3, C.glass).pop();
  b.box(-hw - 0.4, 4, -32, hw + 0.4, 9, 33, C.white);
  for (let i = 0; i < 8; i++) b.box(-hw - 0.6, 26, -31 + i * 5.6, hw + 0.6, 30, -28.2 + i * 5.6, i % 2 ? C.white : C.pink);
  b.box(hw, 13, -24, hw + 0.6, 24, 2, C.glass); b.box(hw, 24, -26, hw + 5, 25.5, 4, C.pink);
  // the big cone on the roof
  b.cone(0, -10, 32, 36, 4, 6, C.white, 10);
  b.cone(0, -10, 34, 49, 0.8, 6.4, '#e3b26a', 10);
  for (let i = 0; i < 3; i++) b.ringFlat(0, 38 + i * 4, -10, 2 + i * 1.5, 0.35, '#c9944f', 10);
  b.sph(0, 51, -10, 6.8, pick(rng, [C.pink, C.white, '#a7e3a1', C.butter]), 5.6, 6.8);
  b.sph(0, 57, -10, 1.5, C.red);
  wheels(b, [-20, 20], hw, 4.2, true);
  return { solids: [[-hw - 1, 0, -33, hw + 6, 59, 35]] };
});
// A red fire engine with a ladder on top.
def('ci_fireEngine', (b, rng) => {
  const hw = 14, red = '#e2403a';
  b.box(-hw, 5, -44, hw, 34, 22, red);
  b.push(rotY(-P / 2)).profile('ciFireCab', [22, 5, 42, 5, 44, 12, 42, 30, 34, 36, 22, 36], -hw, hw, red).profile('ciFireWin', [34.2, 22, 41.2, 22, 41.2, 30, 34.6, 34], -hw - 0.3, hw + 0.3, C.glass).pop();
  b.box(-hw - 0.4, 14, -44, hw + 0.4, 17, 43, C.white);
  for (const s of [-1, 1]) for (let z = -38; z < 16; z += 13) b.box(s * (hw + 0.2), 19, z, s * (hw + 0.6), 31, z + 10, tint(red, -0.2));
  // ladder
  for (const x of [-6, 6]) b.box(x - 1, 36, -46, x + 1, 38, 20, C.metal);
  for (let z = -44; z < 20; z += 6) b.box(-6, 36.4, z, 6, 37.6, z + 1.2, C.metal);
  b.box(-4, 34, -6, 4, 36, 4, C.greyD);
  b.box(-8, 36, 22, -3, 39, 26, C.blue); b.box(3, 36, 22, 8, 39, 26, C.blue);
  wheels(b, [-32, -18, 28], hw, 4.6, true);
  b.box(-10, 8, 43, 10, 12, 44.4, C.metal);
  return { solids: [[-hw - 1, 0, -47, hw + 1, 40, 45]] };
});
// A bright helicopter (round body, tail boom, two-blade rotor).
def('ci_heli', (b, rng) => {
  const c = pick(rng, [C.orange, C.teal, C.purple, '#8fd16a', C.blue, C.pink]);
  b.sph(0, 14, 2, 10, c, 9, 15);
  b.sph(0, 16, 11, 7, C.glass, 6.4, 6);
  b.tube([0, 16, -10], [0, 20, -40], 3, c, 8, 1.6);
  b.box(-0.6, 18, -44, 0.6, 30, -38, c);
  b.at(1.4, 24, -41, 0).rot(0, 0, P / 2).cyl(0, 0, 0, 0.6, 6, C.dark, 10).pop().pop();
  for (const s of [-1, 1]) { b.tube([s * 7, 6, -6], [s * 8, 0, -6], 0.6, C.greyD, 4); b.tube([s * 7, 6, 8], [s * 8, 0, 8], 0.6, C.greyD, 4); b.box(s * 8 - 0.8, 0, -12, s * 8 + 0.8, 1.2, 14, C.greyD); }
  b.cyl(0, 2, 23, 27, 2, C.greyD, 8);
  b.at(0, 27, 2, rr(rng, 0, P)).box(-1.6, 0, -36, 1.6, 0.8, 36, C.dark).pop();
  b.box(-10.2, 13, -2, -10, 17, 6, C.white).box(10, 13, -2, 10.2, 17, 6, C.white);
  return { solids: [[-11, 0, -45, 11, 28, 38]] };
});
// A hot dog cart: a cart with a striped umbrella and a giant sausage on top.
def('ci_hotdog', (b, rng) => {
  const c = pick(rng, [C.red, C.blue, C.green, C.white]), u = pick(rng, [C.red, C.yellow, C.blue, C.orange]);
  b.box(-14, 6, -8, 14, 20, 8, c);
  b.box(-15, 20, -9, 15, 21.5, 9, C.metal);
  for (const z of [-8, 8]) b.at(-8, 5, z, 0).rot(P / 2, 0, 0).cyl(0, 0, -1, 1, 5, C.dark, 10).pop().pop();
  b.box(10, 0, -6, 12, 6, 6, C.greyD);
  b.tube([14, 16, 0], [24, 20, 0], 0.8, C.greyD, 5);
  b.cyl(0, 0, 21.5, 44, 0.7, C.greyD, 5);
  b.cone(0, 0, 37, 44, 18, 1.2, u, 8);
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, i * P / 4 + P / 8).tube([-17.6, 37.3, 0], [17.6, 37.3, 0], 0.5, C.white, 4).tube([0, 44.4, 0], [17.2, 37.6, 0], 0.9, C.white, 4).tube([0, 44.4, 0], [-17.2, 37.6, 0], 0.9, C.white, 4).pop();
  // the big hot dog sign
  b.at(0, 23, 0, 0).rot(0, 0, P / 2).capsule([0, -9, 0], [0, 9, 0], 3.4, '#e7b066').pop().pop();
  b.at(0, 25, 0, 0).rot(0, 0, P / 2).capsule([0, -11, 0], [0, 11, 0], 2, '#c8553d').pop().pop();
  b.box(-8, 27, -0.4, 8, 27.6, 0.4, C.yellow);
  return { solids: [[-19, 0, -19, 25, 45, 19]] };
});
// An orange digger: tracks, a cab, and an arm with a toothy bucket.
def('ci_digger', (b, rng) => {
  const c = pick(rng, ['#ff8a1c', '#ffa21c']), hw = 13;
  for (const s of [-1, 1]) { b.box(s * hw - 3.5, 0, -18, s * hw + 3.5, 8, 18, C.dark); for (const z of [-14, 0, 14]) b.at(s * hw, 4, z, 0).rot(0, 0, P / 2).cyl(0, 0, -3.6, 3.6, 3.4, C.greyD, 10).pop().pop(); }
  b.box(-hw + 2, 8, -16, hw - 2, 12, 16, C.greyD);
  b.box(-12, 12, -18, 12, 26, 12, c);
  b.box(-12, 12, -24, 12, 22, -18, C.greyD);
  b.box(-11, 26, -2, 3, 44, 12, c); b.box(-10.4, 30, 12, 2.4, 42, 12.6, C.glass); b.box(3, 30, 0, 3.6, 42, 10, C.glass); b.box(-11.6, 30, 0, -11, 42, 10, C.glass); b.box(-10, 30, -2.6, 2, 42, -2, C.glass);
  for (const s of [-1, 1]) b.box(s * 12 - (s > 0 ? 0 : 0.6), 18, -16, s * 12 + (s > 0 ? 0.6 : 0), 21, 10, C.ink);
  b.box(-12, 44, -3, 4, 46, 13, tint(c, -0.2));
  b.tube([8, 22, 10], [8, 50, 32], 3, c, 8); b.tube([8, 50, 32], [8, 22, 50], 2.6, c, 8);
  b.tube([5, 34, 16], [5, 46, 30], 1, C.metal, 6);
  b.at(8, 18, 52, 0).box(-6, 0, -5, 6, 8, 4, C.greyD).pop();
  for (let i = 0; i < 4; i++) b.cone(4 + i * 2.7, 52 + 4, 14, 18, 1, 0.2, C.metal, 4);
  return { solids: [[-17, 0, -25, 17, 52, 58]] };
});
// A cement mixer lorry with a striped turning drum.
def('ci_mixer', (b, rng) => {
  const cab = pick(rng, [C.blue, C.green, C.purple, C.red]), stripe = pick(rng, [C.orange, C.blue, C.red]), hw = 13;
  b.box(-hw, 4, -42, hw, 9, 42, C.greyD);
  b.box(-hw, 9, 18, hw, 36, 42, cab); b.box(-hw + 1, 22, 42, hw - 1, 33, 42.5, C.glass);
  for (const s of [-1, 1]) b.box(s * (hw + 0.1), 22, 24, s * (hw + 0.5), 33, 38, C.glass);
  b.box(-hw - 0.2, 36, 18, hw + 0.2, 38, 42, tint(cab, -0.2));
  b.push(new M4().makeTranslation(0, 26, -14).multiply(new M4().makeRotationX(-P / 2 + 0.22)));
  b.cone(0, 0, -26, 0, 9, 14, C.white, 14); b.cone(0, 0, 0, 22, 14, 7, C.white, 14);
  for (let i = 0; i < 4; i++) b.cone(0, 0, -24 + i * 12, -20 + i * 12, 9.6 + Math.min(i, 2) * 2.4, 10 + Math.min(i, 2) * 2.4, stripe, 14);
  b.cyl(0, 0, 22, 25, 4, C.greyD, 10);
  b.pop();
  b.tube([0, 22, -38], [0, 12, -48], 2, C.greyL, 6);
  wheels(b, [-32, -20, 30], hw, 4.6, true);
  return { solids: [[-hw - 2, 0, -50, hw + 2, 46, 43]] };
});
// A friendly airship: a long round balloon with fins, a cabin underneath and a banner.
def('ci_blimp', (b, rng) => {
  const c = pick(rng, [C.white, C.sky, C.butter, C.mint, C.lilac]), f = pick(rng, [C.red, C.blue, C.purple, C.orange, C.teal]);
  b.sph(0, 30, 0, 18, c, 17, 56, 20, 12);
  b.box(-0.8, 36, -56, 0.8, 50, -40, f); b.box(-0.8, 10, -56, 0.8, 24, -40, f);
  b.box(6, 29.2, -56, 20, 30.8, -40, f); b.box(-20, 29.2, -56, -6, 30.8, -40, f);
  for (let i = 0; i < 3; i++) b.at(0, 30, -30 + i * 30, 0).ring(0, 0, 0, 18.3 - (i === 1 ? 0 : 3.4), 0.9, f, 24).pop();
  b.box(-5, 8, -10, 5, 14, 14, f); b.box(-5.3, 10, -8, 5.3, 13, 12, C.glass);
  b.box(-18.6, 26, -18, -17.6, 34, 18, f); b.box(17.6, 26, -18, 18.6, 34, 18, f);
  b.box(-18.8, 28.5, -14, -18.5, 31.5, 14, C.white); b.box(18.5, 28.5, -14, 18.8, 31.5, 14, C.white);
  return { solids: [[-19, 0, -57, 19, 49, 57]] };
});

// ================================================================= street (1 unit = 1 cm)
export const SC = { road: '#5d636b', line: '#f3f0e4', path: '#d8d2c4', kerb: '#bdb7ab', grass: '#8ccf62', grassD: '#7cc256', drive: '#c9c3b6', soil: '#9b6a42', paver: '#e3d6bd' };
const HOUSE_WALLS = ['#f4e6c8', '#f1c9a5', '#cfe3ef', '#e7d0ee', '#d4ecc9', '#f6d6d6', '#fbeec2', '#fff3e6', '#d9e1f0', '#f3d9b8', '#c9e6e0'];
const HOUSE_ROOFS = ['#d8644f', '#c25b46', '#7f8794', '#5f7a99', '#8a6a4f', '#6c9a63', '#b5643f', '#4d5c70'];
const TRIM = [C.white, C.cream, '#5f7a99', C.woodD, '#3f9a4a', '#c25b46'];

// A single-storey house with a pitched roof: front (+z) has a porch, door and windows,
// the back (-z) a back door and windows. w along x, d along z. Returns tops for the porch
// and the window sills (cats sit on sills and porch rails).
def('st_house', (b, rng, o = {}) => {
  const w = o.w || 900, d = o.d || 760, hw = w / 2, hd = d / 2, H = 280;
  const wall = o.wall || pick(rng, HOUSE_WALLS), roof = o.roof || pick(rng, HOUSE_ROOFS), trim = pick(rng, TRIM);
  const brick = rng() < 0.35;
  b.box(-hw, 0, -hd, hw, 30, hd, '#cfc8bb'); // footing
  b.box(-hw, 30, -hd, hw, H, hd, brick ? pick(rng, ['#c9714f', '#d98a64', '#b86a4c']) : wall);
  if (brick) for (let y = 50; y < H; y += 30) { b.box(-hw - 0.5, y, hd, hw + 0.5, y + 1.2, hd + 0.6, tint(wall, 0.4)); }
  else for (let y = 46; y < H; y += 18) b.box(-hw - 0.4, y, hd, hw + 0.4, y + 1.6, hd + 0.7, tint(wall, -0.07)); // weatherboards
  b.box(-hw - 2, H - 8, -hd - 2, hw + 2, H, hd + 2, trim);
  // roof: gable along x with overhang; a little dormer sometimes
  b.at(0, H, 0, 0).push(rotY(P / 2)).profile('stRoof' + d, [-hd - 45, -4, hd + 45, -4, 0, d * 0.42], -hw - 30, hw + 30, roof).pop().pop();
  for (let i = 1; i < 7; i++) { const t = i / 7, y = H - 4 + t * d * 0.42, z = hd + 45 - t * (hd + 45); b.box(-hw - 30, y, z - 1, hw + 30, y + 2, z + 1, tint(roof, -0.15)); }
  const chx = rr(rng, -hw * 0.6, hw * 0.6);
  b.box(chx - 28, H + 60, -hd * 0.3 - 28, chx + 28, H + d * 0.42 + 40, -hd * 0.3 + 28, brick ? '#b86a4c' : '#c9714f');
  b.box(chx - 32, H + d * 0.42 + 40, -hd * 0.3 - 32, chx + 32, H + d * 0.42 + 48, -hd * 0.3 + 32, C.greyD);
  // front door, windows with shutters and flower boxes
  const door = pick(rng, [C.red, C.blue, C.green, C.yellow, C.woodD, C.purple, C.teal]);
  const dx = o.doorX ?? rr(rng, -hw * 0.25, hw * 0.25);
  b.box(dx - 50, 30, hd, dx + 50, 236, hd + 2, trim);
  b.box(dx - 44, 30, hd + 2, dx + 44, 230, hd + 4, door);
  b.sph(dx + 30, 130, hd + 6, 4, C.yellow, 4, 3);
  b.box(dx - 30, 180, hd + 4, dx + 30, 220, hd + 4.6, C.glass);
  const sills = [];
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? -hw + 70 : dx + 110, x1 = side < 0 ? dx - 110 : hw - 70;
    for (let x = x0; x + 130 <= x1 + 1; x += 200) {
      b.box(x, 110, hd, x + 130, 230, hd + 2, C.white);
      b.box(x + 8, 118, hd + 2, x + 122, 222, hd + 3, C.glass);
      b.box(x + 63, 118, hd + 2, x + 67, 222, hd + 3.4, C.white);
      b.box(x - 6, 100, hd, x + 136, 108, hd + 22, trim);
      sills.push([x - 4, x + 134, hd + 4, hd + 20, 108]);
      if (rng() < 0.5) for (const sx of [x - 34, x + 134]) b.box(sx, 110, hd, sx + 30, 230, hd + 3, door);
      if (rng() < 0.5) { b.box(x, 108, hd + 4, x + 130, 128, hd + 22, C.woodD); for (let fx = x + 12; fx < x + 124; fx += 18) b.sph(fx, 132, hd + 13, 9, pick(rng, [C.red, C.pink, C.yellow, C.purple, C.white]), 8, 8); sills.pop(); }
    }
  }
  // back: a door with a step, and two windows
  b.box(-60, 30, -hd - 2, 30, 220, -hd, tint(door, -0.1));
  b.box(-80, 0, -hd - 46, 50, 24, -hd, C.woodL);
  for (const x of [-hw + 90, hw - 230]) { b.box(x, 110, -hd - 2, x + 140, 220, -hd, C.white); b.box(x + 8, 118, -hd - 3, x + 132, 212, -hd - 2, C.glass); }
  for (const x of [hw, -hw]) { b.box(x - (x > 0 ? 0 : 2), 110, -80, x + (x > 0 ? 2 : 0), 220, 80, C.white); b.box(x + (x > 0 ? 2 : -3), 118, -72, x + (x > 0 ? 3 : -2), 212, 72, C.glass); }
  // porch: a deck with posts and a little roof over the door
  const tops = [];
  if (o.porch !== false) {
    b.box(dx - 170, 0, hd, dx + 170, 34, hd + 170, C.woodL);
    for (let z = hd + 4; z < hd + 170; z += 18) b.box(dx - 170, 34, z, dx + 170, 34.6, z + 1.2, tint(C.woodL, -0.12));
    for (const x of [dx - 160, dx + 150]) b.box(x, 34, hd + 150, x + 10, 250, hd + 160, trim);
    b.box(dx - 180, 250, hd, dx + 180, 262, hd + 175, roof);
    for (const x of [dx - 165, dx + 60]) { b.box(x, 34, hd + 155, x + 105, 40, hd + 158, trim); b.box(x, 90, hd + 154, x + 105, 96, hd + 159, trim); for (let px = x + 8; px < x + 104; px += 14) b.box(px, 40, hd + 155, px + 4, 90, hd + 158, trim); }
    b.box(dx - 50, 0, hd + 170, dx + 50, 17, hd + 210, C.woodL); // step
    tops.push([dx - 160, dx + 150, hd + 6, hd + 148, 34.6, 1, 'porch', 1]);
  }
  for (const s of sills) tops.push([s[0], s[1], s[2], s[3], s[4], 0.5, 'sill', 1]);
  tops.push([-76, 46, -hd - 44, -hd - 2, 24, 0.6, 'step', 1]);
  const sol = [[-hw, 0, -hd, hw, H, hd], [-hw - 30, H - 10, -hd - 46, hw + 30, H + d * 0.42 + 48, hd + 46], [-80, 0, -hd - 46, 50, 24, -hd]];
  if (o.porch !== false) sol.push([dx - 180, 0, hd, dx + 180, 34.6, hd + 212], [dx - 180, 248, hd, dx + 180, 262, hd + 176], [dx - 162, 34, hd + 148, dx - 148, 250, hd + 162], [dx + 148, 34, hd + 148, dx + 162, 250, hd + 162]);
  return { tops, solids: sol };
});
// The corner shop: a flat-roofed shopfront with an awning, crates of fruit and a sign.
def('st_shop', (b, rng, o = {}) => {
  const w = o.w || 1000, d = 600, hw = w / 2, hd = d / 2, H = 330, aw = pick(rng, [C.red, C.green, C.blue]);
  b.box(-hw, 0, -hd, hw, H, hd, '#f3e3c6');
  b.box(-hw - 4, H, -hd - 4, hw + 4, H + 30, hd + 4, aw);
  b.box(-hw + 40, H + 4, hd + 4, hw - 40, H + 26, hd + 5, C.white);
  for (let i = 0; i < 5; i++) b.box(-hw + 120 + i * 140, H + 8, hd + 5, -hw + 200 + i * 140, H + 22, hd + 5.6, [C.red, C.blue, C.green, C.orange, C.purple][i]);
  b.box(-hw + 40, 20, hd, hw - 40, 250, hd + 2, C.glass);
  b.box(-60, 0, hd + 2, 60, 230, hd + 4, C.woodD);
  for (let x = -hw + 40; x < hw - 40; x += 70) b.box(x, 250, hd, x + 70, 262, hd + 140, x / 70 % 2 ? C.white : aw);
  b.box(-hw + 40, 262, hd + 130, hw - 40, 270, hd + 145, aw);
  const tops = [];
  for (const x of [-hw + 140, hw - 240]) { // fruit and veg crates on stands
    b.box(x, 0, hd + 30, x + 200, 70, hd + 110, C.woodD);
    for (let k = 0; k < 4; k++) { b.box(x + 4 + k * 49, 70, hd + 34, x + 49 + k * 49, 84, hd + 106, C.woodL); const c = pick(rng, [C.red, C.orange, C.yellow, C.lime, C.green, C.purple]); for (let j = 0; j < 7; j++) b.sph(x + 12 + k * 49 + rr(rng, 0, 28), 90, hd + rr(rng, 44, 96), 8, c, 7, 8); }
  }
  b.box(hw - 120, 0, hd + 20, hw - 60, 110, hd + 60, C.red); b.box(hw - 116, 60, hd + 60, hw - 64, 100, hd + 61, C.glass); // ice cream freezer... drinks
  tops.push([-hw + 40, hw - 40, -hd + 40, hd - 40, H + 30, 0.4, 'shopRoof', 1]);
  return { tops, solids: [[-hw - 4, 0, -hd - 4, hw + 4, H + 30, hd + 150]] };
});
def('st_picket', (b, rng, o = {}) => { // a picket fence along x, o.w long
  const w = o.w || 300, col = o.col || C.white;
  for (let x = -w / 2; x <= w / 2 - 10; x += 16) { b.box(x, 0, -2, x + 9, 90, 2, col); b.cone(x + 4.5, 0, 90, 98, 6.4, 0.5, col, 4); }
  for (const y of [25, 65]) b.box(-w / 2, y, -4, w / 2, y + 8, -2, tint(col, -0.08));
  return { tops: [[-w / 2 + 4, w / 2 - 4, -2, 2, 98, 0.3, 'fence', 1]], solids: [[-w / 2, 0, -4, w / 2, 98, 2]] };
});
def('st_paling', (b, rng, o = {}) => { // a tall timber side fence, o.w long
  const w = o.w || 300, col = o.col || pick(rng, ['#b98a52', '#a56d3d', '#c99a62']);
  b.box(-w / 2, 0, -3, w / 2, 170, 3, col);
  for (let x = -w / 2 + 10; x < w / 2; x += 14) b.box(x, 0, 3, x + 1.2, 170, 3.6, tint(col, -0.15));
  b.box(-w / 2, 170, -5, w / 2, 176, 5, tint(col, -0.2));
  return { tops: [[-w / 2 + 6, w / 2 - 6, -4, 4, 176, 0.5, 'fenceTop', 1]], solids: [[-w / 2, 0, -5, w / 2, 176, 5]] };
});
def('st_letterbox', (b, rng) => {
  const c = pick(rng, [C.red, C.blue, C.green, C.white, C.yellow, C.woodD]);
  b.box(-4, 0, -4, 4, 100, 4, C.woodD);
  b.box(-18, 100, -24, 18, 130, 24, c); b.cyl(0, 0, 0, 1, 1, c); b.sph(0, 130, 0, 18, c, 10, 24);
  b.box(-12, 112, 24, 12, 116, 24.6, C.ink); b.box(18, 120, -10, 20, 150, -6, C.red);
  return { solids: [[-20, 0, -25, 21, 150, 25]] };
});
def('st_bin', (b, rng) => { // a wheelie bin with a coloured lid
  const lid = pick(rng, [C.red, C.yellow, C.green]);
  b.box(-30, 6, -35, 30, 105, 35, C.greyD); b.box(-32, 105, -37, 32, 110, 39, lid); b.box(-28, 100, -40, 28, 106, -36, C.greyD);
  for (const x of [-26, 26]) b.at(x, 10, -34, 0).rot(0, 0, P / 2).cyl(0, 0, -4, 4, 10, C.dark, 12).pop().pop();
  return { solids: [[-33, 0, -41, 33, 110, 39]] };
});
def('st_hedgeRow', (b, rng, o = {}) => { const w = o.w || 300; b.box(-w / 2, 0, -30, w / 2, 90, 30, C.leafD); for (let x = -w / 2 + 25; x < w / 2; x += 45) b.sph(x, 90, 0, 32, C.leaf, 18, 30); return { solids: [[-w / 2, 0, -32, w / 2, 110, 32]] }; });
def('st_tree', (b, rng, o = {}) => { // a big garden or street tree
  const k = o.k || pick(rng, ['round', 'round', 'tall', 'blossom', 'fruit']), s = rr(rng, 0.85, 1.2);
  b.push(new M4().makeScale(s, s, s));
  b.cyl(0, 0, 0, 220, 16, C.woodD, 12);
  b.tube([0, 160, 0], [60, 230, 20], 8, C.woodD, 8); b.tube([0, 180, 0], [-50, 250, -10], 7, C.woodD, 8);
  const col = k === 'blossom' ? [C.pink, C.rose] : k === 'tall' ? [C.leafD, '#4d9a52'] : [C.leaf, C.leafD];
  const n = k === 'tall' ? 5 : 7;
  for (let i = 0; i < n; i++) b.sph(rr(rng, -70, 70), rr(rng, 260, k === 'tall' ? 420 : 340) , rr(rng, -70, 70), rr(rng, 70, 100), col[i % 2]);
  if (k === 'fruit') for (let i = 0; i < 12; i++) b.sph(rr(rng, -110, 110), rr(rng, 230, 350), rr(rng, -30, 110), 8, pick(rng, [C.red, C.orange, C.yellow]));
  b.pop();
  // branches a cat or a kite can be in
  return { tops: [[-60 * s, 60 * s, -40 * s, 60 * s, (k === 'tall' ? 520 : 440) * s, 0.4, 'treeTop', 1]], solids: [[-25 * s, 0, -25 * s, 25 * s, 200 * s, 25 * s], [-160 * s, 180 * s, -160 * s, 160 * s, (k === 'tall' ? 520 : 440) * s, 160 * s]] };
});
def('st_shrub', (b, rng) => { const c = pick(rng, [C.leaf, C.leafD, '#7fbf5a']); for (let i = 0; i < 3; i++) b.sph(rr(rng, -20, 20), rr(rng, 26, 40), rr(rng, -20, 20), rr(rng, 26, 36), c); if (rng() < 0.5) for (let i = 0; i < 6; i++) b.sph(rr(rng, -36, 36), rr(rng, 30, 60), rr(rng, -20, 40), 5, pick(rng, [C.pink, C.white, C.red, C.purple])); return { solids: [[-50, 0, -50, 50, 80, 50]] }; });
def('st_flowerBed', (b, rng, o = {}) => {
  const w = o.w || 240, d = o.d || 70;
  b.box(-w / 2, 0, -d / 2, w / 2, 14, d / 2, SC.soil);
  for (let x = -w / 2 + 14; x < w / 2 - 8; x += 22) for (let z = -d / 2 + 14; z < d / 2 - 8; z += 22) {
    const c = pick(rng, [C.red, C.pink, C.yellow, C.purple, C.white, C.orange, C.blue]);
    b.cyl(x, z, 14, 30, 1.2, C.leafD, 4); b.sph(x, 32, z, 6.5, c, 6.5, 4);
  }
  return { solids: [[-w / 2, 0, -d / 2, w / 2, 40, d / 2]] };
});
def('st_veggies', (b, rng) => { // a raised veggie patch with a scarecrow
  b.box(-150, 0, -90, 150, 28, 90, C.woodD); b.box(-144, 28, -84, 144, 30, 84, SC.soil);
  for (let r = 0; r < 4; r++) for (let x = -130; x < 135; x += 26) {
    const z = -62 + r * 42, t = r % 4;
    if (t === 0) b.sph(x, 38, z, 11, C.leaf, 9, 11);
    else if (t === 1) { b.cyl(x, z, 30, 62, 1.2, C.leafD, 4); b.sph(x, 50, z + 6, 5, C.red, 5, 5); }
    else if (t === 2) b.sph(x, 34, z, 9, C.orange, 5, 9);
    else for (let j = 0; j < 3; j++) b.cone(x - 6 + j * 6, z, 30, 52, 2, 0.2, C.leafD, 5);
  }
  // scarecrow
  b.box(-3, 0, 60, 3, 160, 66, C.woodD); b.box(-50, 120, 61, 50, 126, 65, C.woodD);
  b.box(-26, 92, 56, 26, 140, 70, pick(rng, [C.red, C.blue, C.green])); b.sph(0, 156, 63, 18, C.tan); b.cone(0, 63, 168, 196, 24, 2, C.woodL, 10); b.cyl(0, 63, 168, 170, 30, C.woodL, 14);
  return { solids: [[-150, 0, -90, 150, 40, 90], [-52, 0, 55, 52, 200, 72]] };
});
def('st_washing', (b, rng) => { // a rotary clothes line with washing
  b.cyl(0, 0, 0, 190, 3, C.greyL, 8);
  for (let i = 0; i < 4; i++) { const a = i * P / 2 + 0.4; b.tube([0, 185, 0], [Math.cos(a) * 140, 175, Math.sin(a) * 140], 1.5, C.greyL, 5); }
  for (let i = 0; i < 9; i++) {
    const a = rng() * P * 2, r = rr(rng, 50, 130), x = Math.cos(a) * r, z = Math.sin(a) * r;
    const c = pick(rng, [C.red, C.blue, C.yellow, C.pink, C.white, C.green, C.purple, C.sky]);
    b.at(x, 176, z, -a + P / 2);
    if (rng() < 0.5) { b.box(-16, -40, -0.6, 16, 0, 0.6, c); b.box(-22, -14, -0.6, 22, 0, 0.6, c); } else b.box(-20, -34, -0.6, 20, 0, 0.6, c);
    b.pop();
  }
  return { solids: [[-145, 130, -145, 145, 192, 145], [-6, 0, -6, 6, 192, 6]] };
});
def('st_trampoline', (b, rng) => {
  const c = pick(rng, [C.blue, C.green, C.red]);
  for (let i = 0; i < 6; i++) { const a = i * P / 3; b.tube([Math.cos(a) * 170, 0, Math.sin(a) * 170], [Math.cos(a) * 175, 80, Math.sin(a) * 175], 3, C.greyL, 6); }
  b.cyl(0, 0, 76, 82, 180, c, 28); b.cyl(0, 0, 82, 83, 150, C.dark, 28);
  for (let i = 0; i < 8; i++) { const a = i * P / 4; b.tube([Math.cos(a) * 178, 82, Math.sin(a) * 178], [Math.cos(a) * 172, 250, Math.sin(a) * 172], 2.4, C.greyD, 5); }
  b.ring(0, 250, 0, 172, 2, C.greyD, 28); b.parts[b.parts.length - 1].m.multiply(new M4().makeRotationX(P / 2));
  return { tops: [[-100, 100, -100, 100, 83, 0.6, 'tramp', 1]], solids: [[-182, 0, -182, 182, 83, 182]] };
});
def('st_shed', (b, rng) => {
  const c = pick(rng, ['#7fa06a', '#a56d3d', '#5f7a99', '#c25b46', C.cream]);
  b.box(-120, 0, -90, 120, 210, 90, c);
  for (let x = -116; x < 118; x += 16) b.box(x, 0, 90, x + 1.2, 210, 90.6, tint(c, -0.15));
  b.at(0, 210, 0, 0).push(rotY(P / 2)).profile('stShedRoof', [-100, -2, 100, -2, 0, 60], -130, 130, C.greyD).pop().pop();
  b.box(-50, 0, 90.4, 50, 190, 92, tint(c, -0.2)); b.box(-2, 0, 92, 2, 190, 93, C.dark); b.sph(30, 100, 93, 4, C.metal);
  b.box(70, 120, 90.4, 110, 170, 91.4, C.glass);
  return { solids: [[-122, 0, -100, 122, 272, 100]] };
});
def('st_kennel', (b, rng) => {
  const c = pick(rng, [C.red, C.woodL, C.blue]);
  b.box(-50, 0, -60, 50, 80, 60, c);
  b.at(0, 80, 0, 0).push(rotY(P / 2)).profile('stKenRoof', [-70, -2, 70, -2, 0, 50], -60, 60, C.greyD).pop().pop();
  b.box(-26, 0, 60, 26, 56, 61, C.dark); b.sph(0, 56, 60.5, 26, C.dark, 26, 0.6);
  b.box(-30, 66, 61, 30, 78, 62, C.white);
  // the dog lying in front
  const f = pick(rng, [C.tan, C.brown, C.white, C.dark]);
  b.sph(0, 18, 100, 26, f, 18, 34); b.sph(0, 30, 140, 20, f, 18, 18); for (const x of [-14, 14]) b.sph(x, 38, 134, 8, tint(f, -0.25), 12, 5);
  b.sph(-7, 34, 157, 2.4, C.ink); b.sph(7, 34, 157, 2.4, C.ink); b.sph(0, 28, 160, 4, C.ink);
  b.capsule([0, 14, 70], [20, 16, 50], 5, f);
  return { solids: [[-52, 0, -62, 52, 130, 62], [-30, 0, 62, 30, 50, 165]] };
});
def('st_paddling', (b, rng) => { // a paddling pool with a ball
  b.cyl(0, 0, 0, 34, 130, pick(rng, [C.blue, C.pink, C.teal]), 24); b.cyl(0, 0, 34, 35, 118, '#7fd0f0', 24);
  b.ring(0, 34, 0, 124, 9, C.white, 24); b.parts[b.parts.length - 1].m.multiply(new M4().makeRotationX(P / 2));
  b.sph(40, 46, 30, 14, C.red); b.patch(40, 46, 30, 14, [0, 1, 0], 0.8, C.white);
  return { solids: [[-134, 0, -134, 134, 40, 134]] };
});
def('st_hammock', (b, rng) => {
  for (const x of [-170, 170]) b.box(x - 6, 0, -6, x + 6, 160, 6, C.woodD);
  b.curve('stHam', [[-164, 130, 0], [-80, 70, 0], [0, 60, 0], [80, 70, 0], [164, 130, 0]], 22, pick(rng, [C.red, C.blue, C.yellow, C.teal]), 12);
  return { solids: [[-176, 0, -26, 176, 160, 26]] };
});
def('st_mower', (b, rng) => { b.box(-30, 10, -36, 30, 40, 36, C.red); b.box(-26, 40, -26, 26, 48, 20, C.greyD); for (const x of [-30, 30]) for (const z of [-28, 28]) b.at(x, 10, z, 0).rot(0, 0, P / 2).cyl(0, 0, -4, 4, 10, C.dark, 10).pop().pop(); b.tube([-24, 40, -34], [-24, 100, -90], 2, C.greyD, 5); b.tube([24, 40, -34], [24, 100, -90], 2, C.greyD, 5); b.tube([-24, 100, -90], [24, 100, -90], 2.4, C.dark, 5); return { solids: [[-32, 0, -92, 32, 102, 38]] }; });
def('st_birdbath', (b, rng) => { b.cyl(0, 0, 0, 80, 9, C.greyL, 12); b.cone(0, 0, 80, 96, 16, 34, C.greyL, 16); b.cyl(0, 0, 96, 97, 30, '#9fd3ee', 16); b.sph(14, 104, 6, 6, C.sky, 6, 8); b.sph(14, 110, 12, 4, C.sky); return { solids: [[-34, 0, -34, 34, 116, 34]] }; });
def('st_pathStones', (b, rng, o = {}) => { const n = o.n || 5; for (let i = 0; i < n; i++) b.cyl(rr(rng, -10, 10), i * 60 - n * 30, 0, 2, rr(rng, 22, 28), C.greyL, 10); return { solids: [] }; });
def('st_hose', (b, rng) => { b.cyl(0, 0, 0, 60, 4, C.greyD, 8); b.at(0, 40, 0, 0).rot(P / 2, 0, 0).cyl(0, 0, -10, 10, 22, C.green, 18).pop().pop(); b.curve('stHose', [[0, 20, 10], [40, 2, 60], [120, 2, 40], [160, 2, 120]], 2.4, C.green, 12); return { solids: [[-24, 0, -12, 24, 62, 12]] }; });
def('st_lamp', (b, rng) => { b.cyl(0, 0, 0, 480, 6, C.greyD, 8); b.tube([0, 480, 0], [0, 500, 70], 5, C.greyD, 6); b.box(-16, 486, 60, 16, 496, 100, C.greyD); b.box(-12, 484, 64, 12, 486, 96, C.butter); return { solids: [[-10, 0, -10, 10, 500, 104]] }; });
def('st_postbox', (b) => { b.cyl(0, 0, 0, 130, 26, C.red, 16); b.sph(0, 130, 0, 26, C.red, 26, 12); b.box(-14, 100, 25, 14, 104, 27, C.ink); b.box(-10, 70, 25, 10, 84, 26.5, C.white); return { solids: [[-27, 0, -27, 27, 156, 27]] }; });
def('st_bench', (b, rng) => { const c = pick(rng, [C.woodD, C.green, C.woodL]); for (const x of [-80, 80]) b.box(x - 5, 0, -26, x + 5, 44, 24, C.dark); for (let i = 0; i < 3; i++) b.box(-90, 44, -24 + i * 16, 90, 49, -12 + i * 16, c); for (let i = 0; i < 2; i++) b.box(-90, 60 + i * 18, -28, 90, 72 + i * 18, -24, c); return { tops: [[-84, 84, -22, 22, 49, 0.6, 'bench', 1]], solids: [[-92, 0, -28, 92, 49, 26], [-92, 49, -28, 92, 96, -22]] }; });
def('st_roadLines', (b, rng, o = {}) => { const w = o.w || 1000; for (let x = -w / 2; x < w / 2 - 200; x += 400) b.box(x, 0, -6, x + 220, 0.6, 6, SC.line); return { solids: [] }; });
def('st_driveway', (b, rng, o = {}) => { const w = o.w || 320, d = o.d || 600; b.box(-w / 2, 0, -d / 2, w / 2, 1.5, d / 2, SC.drive); for (let z = -d / 2 + 100; z < d / 2; z += 100) b.box(-w / 2, 1.5, z, w / 2, 1.8, z + 2, tint(SC.drive, -0.1)); return { tops: [[-w / 2 + 10, w / 2 - 10, -d / 2 + 10, d / 2 - 10, 1.8, 0.4, 'drive']], solids: [] }; });
def('st_garage', (b, rng, o = {}) => { // a single garage beside the house, door on +z
  const c = o.wall || pick(rng, HOUSE_WALLS), roof = o.roof || pick(rng, HOUSE_ROOFS);
  b.box(-170, 0, -300, 170, 260, 300, c);
  b.box(-174, 260, -304, 174, 280, 304, roof);
  b.box(-140, 0, 300, 140, 220, 302, C.white); for (let y = 20; y < 220; y += 25) b.box(-140, y, 302, 140, y + 2, 303, C.greyL);
  return { tops: [[-160, 160, -290, 290, 280, 0.3, 'garageRoof', 1]], solids: [[-174, 0, -304, 174, 280, 304]] };
});
def('st_swingTree', (b, rng) => { // a tree with a tyre swing
  b.cyl(0, 0, 0, 240, 18, C.woodD, 12); b.tube([0, 200, 0], [140, 270, 0], 9, C.woodD, 8);
  for (let i = 0; i < 7; i++) b.sph(rr(rng, -60, 140), rr(rng, 280, 360), rr(rng, -70, 70), rr(rng, 70, 95), i % 2 ? C.leaf : C.leafD);
  b.tube([110, 252, 0], [110, 80, 0], 1.2, C.tan, 4);
  b.at(110, 66, 0, 0).rot(P / 2, 0, 0).ring(0, 0, 0, 22, 9, C.dark, 14).pop().pop();
  return { solids: [[-22, 0, -22, 22, 240, 22], [-150, 200, -160, 230, 460, 160], [90, 40, -20, 130, 90, 20]] };
});


def('st_chooks', (b, rng) => { // a chicken coop with a run and hens
  b.box(-80, 40, -60, 80, 150, 60, C.red); b.at(0, 150, 0, 0).push(rotY(P / 2)).profile('stCoopRoof', [-75, -2, 75, -2, 0, 50], -90, 90, C.greyD).pop().pop();
  for (const x of [-76, 76]) for (const z of [-56, 56]) b.box(x - 4, 0, z - 4, x + 4, 40, z + 4, C.woodD);
  b.box(-20, 60, 60, 20, 110, 61, C.dark); b.tube([0, 60, 62], [0, 0, 120], 6, C.woodL, 4);
  for (let x = -150; x <= 150; x += 30) b.box(x - 1.5, 0, 70, x + 1.5, 90, 73, C.greyL);
  b.box(-150, 88, 70, 150, 91, 73, C.greyL);
  for (let i = 0; i < 4; i++) { const x = rr(rng, -120, 120), z = rr(rng, 90, 160), c = pick(rng, [C.white, C.brown, C.tan]); b.at(x, 0, z, rng() * 6).sph(0, 16, 0, 12, c, 11, 14).sph(0, 30, 10, 7, c).cone(0, 18, 28, 31, 2, 0.3, C.orange, 5).sph(0, 37, 9, 3, C.red).pop(); }
  return { solids: [[-90, 0, -62, 90, 205, 62], [-152, 0, 62, 152, 92, 175]] };
});
def('st_cubby', (b, rng) => { // a kids' cubby house on legs with a ladder
  const c = pick(rng, [C.yellow, C.pink, C.sky, C.lime]);
  for (const x of [-60, 60]) for (const z of [-60, 60]) b.box(x - 5, 0, z - 5, x + 5, 120, z + 5, C.woodD);
  b.box(-70, 110, -70, 70, 120, 70, C.woodL);
  b.box(-60, 120, -60, 60, 220, 60, c);
  b.at(0, 220, 0, 0).push(rotY(P / 2)).profile('stCubRoof', [-75, -2, 75, -2, 0, 55], -75, 75, C.red).pop().pop();
  b.box(-20, 120, 60, 20, 190, 61, C.woodD); b.box(30, 150, 60, 55, 180, 61, C.glass);
  for (let i = 0; i < 6; i++) b.box(-18, i * 20, 90 - i * 4, 18, i * 20 + 4, 96 - i * 4, C.woodL);
  for (const x of [-20, 20]) b.tube([x, 0, 96], [x, 120, 70], 3, C.woodL, 5);
  return { solids: [[-75, 0, -75, 75, 280, 100]] };
});
def('st_compost', (b, rng) => { for (const x of [-45, 45]) { b.box(x - 40, 0, -40, x + 40, 90, 40, pick(rng, [C.green, C.dark, C.woodD])); b.box(x - 42, 90, -42, x + 42, 96, 42, C.dark); } return { solids: [[-87, 0, -42, 87, 96, 42]] }; });

// ================================================================= street: things to find
TARGET_INFO.st_gnome = { label: 'Garden gnomes', icon: { rot: 0.785 } };
TARGET_INFO.st_cat = { label: 'Cats', icon: { rot: 0.9 } };
TARGET_INFO.st_skateboard = { label: 'Skateboards', icon: { rot: 0.6 } };
TARGET_INFO.st_wateringCan = { label: 'Watering cans', icon: { rot: 0.5 } };
TARGET_INFO.st_birdhouse = { label: 'Birdhouses', icon: { rot: 0.785 } };
TARGET_INFO.st_boots = { label: 'Rubber boots', icon: { rot: 0.6 } };
TARGET_INFO.st_kite = { label: 'Kites', icon: { rot: 0.4 } };
TARGET_INFO.st_bike = { label: 'Kids’ bikes', icon: { rot: 2.471 } };

// A garden gnome: pointy red hat, white beard, round tummy (about 45 cm).
def('st_gnome', (b, rng) => {
  const coat = pick(rng, [C.blue, C.green, C.yellow, C.purple, C.orange]), hat = pick(rng, [C.red, C.red, C.blue, '#e2403a']);
  b.cyl(0, 0, 0, 3, 11, C.greyL, 12);
  for (const x of [-4, 4]) b.sph(x, 5, 3, 3.6, C.woodD, 3, 5);
  b.sph(0, 15, 0, 10, coat, 11, 9); b.box(-10, 13, -9, 10, 15, 9, C.dark);
  b.sph(0, 13, 0, 10.3, coat, 1.4, 9.3);
  for (const x of [-1, 1]) b.capsule([x * 9, 20, 1], [x * 6, 13, 8], 3, coat);
  b.sph(0, 30, 1, 8, C.peach, 8, 8);
  b.sph(0, 25, 6, 7, C.white, 8, 4); b.sph(0, 20, 6.5, 4, C.white, 5, 3);
  b.sph(0, 30, 8.6, 2.6, C.pink, 2.4, 2);
  for (const x of [-3, 3]) b.sph(x, 33, 7.2, 1.2, C.ink);
  b.cone(0, 1, 34, 56, 9, 0.6, hat, 12);
  return { solids: [[-12, 0, -12, 12, 56, 12]] };
});
// A cat: sitting up (o.pose 'sit') or curled up asleep ('curl') or walking ('walk').
def('st_cat', (b, rng, o = {}) => {
  const fur = pick(rng, [C.orange, C.dark, C.grey, '#f3c28b', C.white, '#8a6a4f']), pose = o.pose || pick(rng, ['sit', 'sit', 'walk', 'curl']);
  const stripes = fur === C.orange || fur === C.grey;
  const d = tint(fur, -0.3);
  if (pose === 'curl') {
    b.sph(0, 9, 0, 16, fur, 9, 13);
    b.sph(10, 12, 8, 7.5, fur, 7, 7); for (const s of [-1, 1]) b.cone(10 + s * 4.5, 8, 17, 23, 2.6, 0.3, fur, 6);
    b.capsule([-12, 4, 8], [10, 3, 15], 3, fur);
    for (const x of [-1, 1]) b.box(10 + x * 2.6 - 1, 13, 14.6, 10 + x * 2.6 + 1, 13.6, 15, C.ink);
    if (stripes) for (let i = 0; i < 3; i++) b.patch(0, 9, 0, [16, 9, 13], [-0.6 + i * 0.6, 0.8, -0.2], 0.18, d, 8);
    return { solids: [[-17, 0, -14, 18, 20, 18]] };
  }
  if (pose === 'sit') {
    b.sph(0, 11, 0, 9, fur, 11, 9);
    for (const x of [-4, 4]) b.capsule([x, 2, 6], [x, 10, 5], 2.4, fur);
    b.sph(0, 26, 2, 7.5, fur, 7, 7);
    for (const s of [-1, 1]) b.cone(s * 4.5, 1.5, 31, 38, 2.6, 0.3, fur, 6);
    b.curve('stCatTail', [[0, 3, -8], [8, 2, -6], [12, 6, 2], [10, 14, 8]], 1.8, fur, 10);
    for (const x of [-2.6, 2.6]) b.sph(x, 27, 8.8, 1.3, C.lime, 1.3, 0.8);
    b.sph(0, 25, 9.3, 1, C.pink, 1, 0.6);
    if (stripes) for (let i = 0; i < 3; i++) b.patch(0, 11, 0, [9, 11, 9], [0, 0.4 + i * 0.25, -1], 0.2, d, 8);
    return { solids: [[-11, 0, -11, 13, 38, 11]] };
  }
  b.sph(0, 16, 0, 8, fur, 7.5, 16);
  for (const x of [-4.5, 4.5]) for (const z of [-10, 10]) b.capsule([x, 1, z + (z > 0 ? 2 : -2) * (x > 0 ? 1 : -1)], [x, 13, z], 2.2, fur);
  b.sph(0, 22, 16, 7, fur, 6.6, 6.6);
  for (const s of [-1, 1]) b.cone(s * 4, 15, 26.5, 33, 2.4, 0.3, fur, 6);
  b.curve('stCatTail2', [[0, 18, -15], [0, 26, -20], [2, 34, -18], [4, 36, -12]], 1.8, fur, 10);
  for (const x of [-2.4, 2.4]) b.sph(x, 23, 22.4, 1.2, C.lime, 1.2, 0.8);
  if (stripes) for (let i = 0; i < 4; i++) b.patch(0, 16, 0, [8, 7.5, 16], [0, 1, -0.6 + i * 0.4], 0.22, d, 8);
  return { solids: [[-8, 0, -22, 8, 36, 24]] };
});
// A skateboard with bright wheels and a pattern on the deck.
def('st_skateboard', (b, rng) => {
  const c = pick(rng, [C.red, C.blue, C.green, C.purple, C.orange, C.pink, C.teal]);
  b.capsule([0, 9, -32], [0, 9, 32], 10, c); b.parts[b.parts.length - 1].m.multiply(new M4().makeScale(1, 0.18, 1));
  for (let i = 0; i < 3; i++) b.box(-6, 10.6, -18 + i * 14, 6, 11.2, -12 + i * 14, pick(rng, [C.yellow, C.white, C.lime]));
  for (const z of [-22, 22]) { b.box(-6, 5, z - 2, 6, 8, z + 2, C.metal); for (const x of [-8, 8]) b.at(x, 4, z, 0).rot(0, 0, P / 2).cyl(0, 0, -2.4, 2.4, 4, pick(rng, [C.yellow, C.lime, C.pink, C.white]), 10).pop().pop(); }
  return { solids: [[-12, 0, -42, 12, 12, 42]] };
});
// A watering can with a long spout and a rose.
def('st_wateringCan', (b, rng) => {
  const c = pick(rng, [C.green, C.red, C.blue, C.orange, C.yellow, C.purple]);
  b.cyl(0, 0, 0, 26, 14, c, 16, 11);
  b.cyl(0, 0, 26, 27, 14.6, tint(c, -0.2), 16, 11.6);
  b.arc(-2, 27, 0, 11, 1.8, c, P, 0);
  b.tube([12, 6, 0], [36, 30, 0], 2.2, c, 8, 1.6);
  b.at(37, 31, 0, 0).rot(0, 0, -0.8).cone(0, 0, 0, 4, 2, 5, c, 10).cyl(0, 0, 4, 4.6, 5, C.metal, 10).pop().pop();
  return { solids: [[-15, 0, -13, 42, 44, 13]] };
});
// A birdhouse on a post, with a round door and a bird on the roof.
def('st_birdhouse', (b, rng, o = {}) => {
  const c = pick(rng, [C.red, C.blue, C.yellow, C.teal, C.pink, C.white, C.lime]), r = pick(rng, [C.woodD, C.green, C.red, C.navy]);
  const post = o.post === false ? 0 : 110;
  if (post) b.box(-4, 0, -4, 4, post, 4, C.woodD);
  b.box(-14, post, -12, 14, post + 26, 12, c);
  b.at(0, post + 26, 0, 0).profile('stBhRoof', [-19, -1, 19, -1, 0, 16], -15, 15, r).pop();
  for (const z of [12, -12]) { // a round door front and back (so it reads from any side), with a perch
    b.cyl(0, 0, 0, 1, 1, C.ink, 12); b.parts[b.parts.length - 1].m = new M4().makeTranslation(0, post + 14, z).multiply(new M4().makeRotationX(z > 0 ? P / 2 : -P / 2)).scale(new THREE.Vector3(4.6, 0.5, 4.6));
    b.tube([0, post + 7, z], [0, post + 7, z + Math.sign(z) * 7], 0.8, C.woodD, 5);
  }
  const bird = pick(rng, [C.sky, C.yellow, C.red, C.blue]);
  b.sph(0, post + 47, 0, 4.4, bird, 3.8, 5); b.sph(0, post + 51, 3.6, 2.8, bird); b.cone(0, 6.4, post + 50.4, post + 52, 1.1, 0.1, C.orange, 5); b.box(-0.6, post + 49, -6, 0.6, post + 51, -3, bird);
  return { solids: [[-19, 0, -20, 19, post + 55, 20]] };
});
// A pair of rubber boots.
def('st_boots', (b, rng) => {
  const c = pick(rng, [C.yellow, C.red, C.green, C.pink, C.blue, C.purple]);
  for (const x of [-8, 8]) {
    b.cyl(x, -2, 6, 32, 6.5, c, 12, 7);
    b.capsule([x, 4, -4], [x, 4, 9], 5, c);
    b.box(x - 6, 0, -9, x + 6, 2, 14, C.dark);
    b.cyl(x, -2, 32, 34, 7, tint(c, -0.2), 12, 7.6);
    if (c !== C.yellow) for (let i = 0; i < 3; i++) b.patch(x, 20, -2, [6.5, 6.5, 7], [Math.cos(i * 2), 0.2, Math.sin(i * 2)], 0.35, C.white, 8);
  }
  return { solids: [[-15, 0, -10, 15, 34, 15]] };
});
// A diamond kite with a bow tail: stuck in a tree, on a roof, or held by a kid.
def('st_kite', (b, rng) => {
  const c = pick(rng, [C.red, C.blue, C.yellow, C.green, C.purple, C.orange]), c2 = pick(rng, [C.white, C.yellow, C.sky].filter((k) => k !== c));
  b.push(new M4().makeRotationX(-0.25));
  b.shape('stKite', [0, -1, 0.7, 0.15, 0, 1, -0.7, 0.15], 0, 34, 30, 40, -0.8, 0.8, c);
  b.shape('stKite2', [0, -1, 0.7, 0.15, 0, 0.15], 0, 34, 30, 40, 0.8, 1.2, c2);
  b.shape('stKite3', [0, 0.15, -0.7, 0.15, 0, 1], 0, 34, 30, 40, 0.8, 1.2, c2);
  b.tube([0, -6, 0], [0, 74, 0], 0.6, C.woodD, 4); b.tube([-21, 40, 0], [21, 40, 0], 0.6, C.woodD, 4);
  b.curve('stKiteTail', [[0, -6, 0], [6, -20, 2], [-4, -36, 4], [5, -52, 2]], 0.6, C.ink, 10);
  for (const [x, y] of [[5, -18], [-3, -34], [4, -50]]) b.at(x, y, 2, 0).sph(-3, 0, 0, 2.6, pick(rng, [C.red, C.yellow, C.blue, C.pink]), 2.6, 1).sph(3, 0, 0, 2.6, pick(rng, [C.red, C.yellow, C.blue, C.pink]), 2.6, 1).pop();
  b.pop();
  return { solids: [[-22, -56, -6, 22, 76, 14]] };
});
// A child's bike with training wheels and a bell.
def('st_bike', (b, rng) => {
  const c = pick(rng, [C.red, C.pink, C.blue, C.green, C.purple, C.orange, C.teal]);
  for (const z of [-30, 30]) { b.at(0, 20, z, 0).rot(0, P / 2, 0).ring(0, 0, 0, 18, 3, C.dark, 18).cyl(0, 0, -2, 2, 4, C.greyL, 10).pop().pop(); }
  for (const s of [-1, 1]) b.at(s * 14, 8, -30, 0).rot(0, 0, P / 2).cyl(0, 0, -2, 2, 7, C.white, 10).pop().pop();
  b.tube([0, 20, -30], [0, 40, -4], 2.6, c, 8); b.tube([0, 40, -4], [0, 22, 30], 2.6, c, 8); b.tube([0, 20, -30], [0, 28, 0], 2.6, c, 8); b.tube([0, 28, 0], [0, 40, -4], 2.6, c, 8);
  b.tube([0, 40, -4], [0, 50, -8], 2, C.greyD, 6); b.box(-7, 50, -16, 7, 54, -2, C.dark);
  b.tube([0, 22, 30], [0, 56, 24], 2.4, c, 8); b.tube([-14, 58, 24], [14, 58, 24], 1.8, C.greyD, 6);
  for (const x of [-14, 14]) b.capsule([x * 1.05, 58, 24], [x * 1.3, 58, 24], 2.4, pick(rng, [C.white, C.pink, C.yellow]));
  b.sph(-8, 60, 24, 2.6, C.yellow);
  b.box(-10, 32, 30, 10, 46, 34, C.white); // a basket
  return { solids: [[-17, 0, -50, 17, 62, 50]] };
});
export { MODELS };
