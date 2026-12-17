// Models for the Zoom journey's planet stage: things that stand on a round world seen from
// space, like an illustrated globe. Each model stands on +y (the ground's "up" where it is
// put) with its front along +z. Sizes are in picture units (the planet is 285 units round).
import { THREE } from './gl.js';
import { C, def, pick, rr, tint, cached } from './kit.js';
import { starPts } from './kit-space.js';

const M4 = THREE.Matrix4, V3 = THREE.Vector3;
const TAU = Math.PI * 2;
export const LAND = { grass: '#8fd16a', grassD: '#6fbf5a', forest: '#4fa95a', desert: '#f0d28c', snow: '#f6fbff', sand: '#f6e2a6', ocean: '#4fa3e0', oceanT: '#3fb3c8', rock: '#a89a8c', mtn: '#a3958a' };

// One gore (segment) of a turned shape, for striped balloons.
function gore(b, key, pts, i, n, col) {
  const g = cached(`gore_${key}_${i}_${n}`, () => {
    const v = []; for (let k = 0; k < pts.length; k += 2) v.push(new THREE.Vector2(Math.max(0.001, pts[k]), pts[k + 1]));
    return new THREE.LatheGeometry(v, 4, i / n * TAU, TAU / n);
  });
  return b.add(g, new M4(), col);
}

// ================================================================= things to find
export const PLANET_TARGETS = {
  balloon: { label: 'Hot-air balloons', icon: { rot: 0.4 } },
  lighthouse: { label: 'Lighthouses', icon: { rot: 0.785 } },
  whale: { label: 'Whales', icon: { rot: 0.9 } },
  castle: { label: 'Castles', icon: { rot: 0.785 } },
  windmill: { label: 'Windmills', icon: { rot: 0.6 } },
  submarine: { label: 'Submarines', icon: { rot: 0.9 } },
  train: { label: 'Steam trains', icon: { rot: 0.7 } },
  dinosaur: { label: 'Dinosaurs', icon: { rot: 0.9 } },
};

// A bright submarine at the surface, about 9 units long (front along +x); the sea hides
// the bottom of its hull.
def('submarine', (b, rng) => {
  const col = pick(rng, [C.yellow, C.yellow, C.orange, C.red, C.lime, C.pink]);
  const trim = col === C.red ? C.yellow : C.red;
  b.capsule([-3.3, 0.2, 0], [3.3, 0.2, 0], 1.45, col);
  b.box(-1.2, 1.2, -0.65, 1.0, 2.8, 0.65, col);
  b.box(-1.3, 2.75, -0.75, 1.1, 3.0, 0.75, trim);
  b.tube([0.4, 3.0, 0], [0.4, 4.1, 0], 0.13, C.greyD, 6);
  b.tube([0.4, 4.1, 0], [1.1, 4.1, 0], 0.13, C.greyD, 6);
  for (const x of [-2.2, -0.9, 0.4, 1.7]) for (const s of [-1, 1]) { b.ring(x, 0.55, s * 1.38, 0.38, 0.1, C.greyD, 12); b.sph(x, 0.55, s * 1.36, 0.3, C.sky, 0.3, 0.08); }
  b.tube([-4.5, 0.25, 0], [-5.05, 0.25, 0], 0.3, C.greyD, 8);
  b.push(new M4().makeTranslation(-5.0, 0.25, 0));
  for (let i = 0; i < 3; i++) { b.push(new M4().makeRotationX(i * TAU / 3)); b.box(-0.1, 0, -0.18, 0.1, 1.1, 0.18, trim); b.pop(); }
  b.pop();
  for (const s of [-1, 1]) b.profile('subFin', [-3.6, 0.2, -2.6, 0.2, -3.2, 1.6, -3.8, 1.6], s > 0 ? 0.0 : -0.12, s > 0 ? 0.12 : 0.0, trim);
  return {};
});

// A little steam engine pulling a carriage, about 10 units long (front along +x).
def('train', (b, rng) => {
  const col = pick(rng, [C.red, C.blue, C.green, C.purple, C.teal, C.orange]);
  const car = pick(rng, [C.yellow, C.butter, C.sky, C.pink, C.mint]);
  const roof = pick(rng, [C.yellow, C.white, C.orange, C.lime]);
  // engine
  b.box(-1.0, 0.6, -0.95, 3.4, 1.0, 0.95, C.dark);
  b.tube([0.4, 1.85, 0], [3.3, 1.85, 0], 0.85, col, 14);
  b.tube([3.3, 1.85, 0], [3.45, 1.85, 0], 0.88, C.dark, 14);
  b.cone(2.6, 0, 2.6, 3.7, 0.32, 0.5, C.dark, 10);
  b.box(-1.1, 0.95, -1.0, 0.6, 3.1, 1.0, col);
  b.box(-1.25, 3.1, -1.15, 0.75, 3.35, 1.15, roof);
  for (const s of [-1, 1]) b.box(-0.8, 1.9, s * 1.0 - 0.03, 0.3, 2.7, s * 1.0 + 0.03, C.sky);
  b.profile('trainGuard', [3.4, 0.6, 4.1, 0.2, 4.1, 0.65, 3.4, 1.0], -0.85, 0.85, C.red);
  for (const [x, r] of [[-0.4, 0.55], [1.2, 0.55], [2.6, 0.45]]) for (const s of [-1, 1]) {
    b.push(new M4().makeTranslation(x, r + 0.1, s * 0.98).multiply(new M4().makeRotationX(Math.PI / 2)));
    b.cyl(0, 0, -0.12, 0.12, r, C.red, 12); b.pop();
  }
  // a puff of smoke
  b.glow();
  for (const [x, y, r] of [[2.6, 4.2, 0.55], [2.0, 4.8, 0.7], [1.1, 5.2, 0.85]]) b.sph(x, y, 0, r, C.white, r, r, 10, 8);
  b.glow(false);
  // carriage
  b.box(-5.7, 0.55, -0.9, -1.7, 2.6, 0.9, car);
  b.box(-5.85, 2.6, -1.05, -1.55, 2.85, 1.05, roof);
  b.box(-5.85, 0.4, -1.0, -1.55, 0.6, 1.0, C.dark);
  for (const x of [-5.1, -3.9, -2.7]) for (const s of [-1, 1]) b.box(x, 1.4, s * 0.9 - 0.03, x + 0.8, 2.2, s * 0.9 + 0.03, C.sky);
  for (const x of [-5.0, -2.4]) for (const s of [-1, 1]) {
    b.push(new M4().makeTranslation(x, 0.5, s * 0.95).multiply(new M4().makeRotationX(Math.PI / 2)));
    b.cyl(0, 0, -0.1, 0.1, 0.42, C.dark, 10); b.pop();
  }
  return {};
});

// A friendly long-necked dinosaur, about 10 units long (head along +x).
def('dinosaur', (b, rng) => {
  const col = pick(rng, [C.lime, C.green, C.teal, C.purple, C.orange, '#e86f9a']);
  const spot = tint(col, -0.28);
  b.inkGroup();
  b.sph(0, 2.6, 0, 2.6, col, 1.8, 1.6, 16, 12);
  const neck = [[1.6, 3.1, 0, 0.75], [3.0, 4.5, 0, 0.6], [3.8, 6.2, 0, 0.5], [4.5, 7.4, 0, 0.45]];
  const tail = [[-2.0, 2.8, 0, 0.7], [-3.8, 2.3, 0, 0.5], [-5.3, 1.5, 0.2, 0.35], [-6.5, 0.9, 0.5, 0.2]];
  for (const ch of [neck, tail]) for (let i = 1; i < ch.length; i++) b.tube(ch[i - 1].slice(0, 3), ch[i].slice(0, 3), ch[i - 1][3], col, 10, ch[i][3]);
  for (const ch of [neck, tail]) for (let i = 1; i < ch.length - 1; i++) b.sph(ch[i][0], ch[i][1], ch[i][2], ch[i][3], col, ch[i][3], ch[i][3], 10, 8);
  b.sph(4.75, 7.6, 0, 0.9, col, 0.7, 0.7);
  b.inkGroup(false);
  for (const [x, z] of [[1.4, 0.9], [1.4, -0.9], [-1.4, 0.9], [-1.4, -0.9]]) { b.cyl(x, z, 0, 2.2, 0.48, col, 10); b.cyl(x, z, 0, 0.3, 0.55, spot, 10); }
  for (const [d, a] of [[[0.2, 1, 0.5], 0.3], [[-0.5, 0.9, 0.6], 0.22], [[0.6, 0.8, -0.4], 0.25], [[-0.2, 0.9, -0.7], 0.2]]) b.patch(0, 2.6, 0, [2.6, 1.8, 1.6], d, a, spot, 10);
  for (let i = 0; i < 5; i++) { const x = 1.2 - i * 0.9; b.cone(x, 0, 4.2 - Math.abs(x) * 0.15, 4.9 - Math.abs(x) * 0.15, 0.32, 0.02, C.orange, 6); }
  for (const s of [-1, 1]) { b.sph(5.05, 7.85, s * 0.45, 0.17, C.white, 0.17, 0.1); b.sph(5.12, 7.85, s * 0.52, 0.09, C.ink, 0.09, 0.05); b.sph(5.15, 7.45, s * 0.5, 0.13, C.rose, 0.13, 0.05); }
  b.at(5.5, 7.4, 0, Math.PI / 2); b.arc(0, 0, 0, 0.3, 0.05, C.ink, 1.8); b.pop();
  return { face: true };
});

// A country's flag on a tall pole, flying over its capital (o.cols: three stripes).
def('countryFlag', (b, rng, o) => {
  const cols = o.cols || [C.red, C.white, C.blue];
  b.tube([0, 0, 0], [0, 7.5, 0], 0.11, C.greyL, 6);
  b.sph(0, 7.6, 0, 0.22, C.yellow);
  for (let i = 0; i < 3; i++) b.box(0.1, 6.9 - (i + 1) * 0.6, -0.05, 3.2, 6.9 - i * 0.6, 0.05, cols[i]);
  return {};
});

// A hot-air balloon, about 8 units tall from the basket up.
def('balloon', (b, rng) => {
  const [c1, c2] = pick(rng, [[C.red, C.yellow], [C.blue, C.white], [C.purple, C.pink], [C.orange, C.butter], [C.green, C.yellow], [C.teal, C.white], [C.pink, C.white], [C.red, C.white]]);
  b.box(-0.7, 0, -0.7, 0.7, 1.0, 0.7, C.wood);
  b.box(-0.78, 0.8, -0.78, 0.78, 1.05, 0.78, C.woodD);
  for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) b.tube([x, 1.0, z], [x * 1.25, 2.9, z * 1.25], 0.05, C.greyD, 4);
  const env = [0.75, 2.75, 1.4, 3.4, 2.3, 4.4, 2.75, 5.6, 2.8, 6.6, 2.45, 7.6, 1.6, 8.35, 0.01, 8.65];
  b.inkGroup();
  for (let i = 0; i < 8; i++) gore(b, 'balloon', env, i, 8, i % 2 ? c2 : c1);
  b.inkGroup(false);
  b.cyl(0, 0, 2.55, 2.85, 0.85, tint(c1, -0.3), 12);
  return {};
});

// A lighthouse on its rocks, about 9 units tall.
def('lighthouse', (b, rng) => {
  const [c1, c2] = pick(rng, [[C.red, C.white], [C.white, C.red], [C.blue, C.white], [C.white, C.navy], [C.yellow, C.dark]]);
  b.inkGroup();
  b.sph(0, 0, 0, 2.4, LAND.rock, 1.0, 2.2, 10, 6);
  b.sph(1.4, 0, 0.8, 1.3, LAND.rock, 0.8, 1.2, 8, 6);
  b.inkGroup(false);
  const r = (y) => 1.35 - y * 0.075;
  for (let i = 0; i < 4; i++) { const y0 = 0.6 + i * 1.5, y1 = y0 + 1.5; b.cone(0, 0, y0, y1, r(y0), r(y1), i % 2 ? c2 : c1, 14); }
  b.cyl(0, 0, 6.6, 6.9, 1.2, C.dark, 14);
  b.cyl(0, 0, 6.9, 8.0, 0.75, C.butter, 12);
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; b.tube([Math.cos(a) * 0.74, 6.9, Math.sin(a) * 0.74], [Math.cos(a) * 0.74, 8.0, Math.sin(a) * 0.74], 0.07, C.dark, 4); }
  b.cone(0, 0, 8.0, 9.0, 0.95, 0.12, c1 === C.white ? c2 : c1, 12);
  b.sph(0, 9.1, 0, 0.18, C.dark);
  b.box(-0.35, 0.6, 1.05, 0.35, 1.8, 1.4, C.woodD);
  return {};
});

// A cartoon whale surfacing (front along +x), about 13 long: a smooth tapering body with a
// pale grooved belly, long flippers, a little dorsal fin, wide tail flukes and a spout.
def('whale', (b, rng) => {
  // (never sea blue: they must stand out from the water)
  const col = pick(rng, ['#5a4a9a', '#4a4a5e', '#6a4a8f', '#3d3f55', '#7a4f86']);
  const belly = tint(col, 0.6);
  b.push(new M4().makeScale(1.1, 1.25, 1.3)); // a chunky, friendly whale
  b.push(new M4().makeTranslation(0, 1.0, 0).multiply(new M4().makeScale(1, 0.85, 1)).multiply(new M4().makeRotationZ(-Math.PI / 2)));
  b.lathe('whaleBody', [0.01, 6.0, 1.5, 5.7, 2.3, 4.6, 2.65, 2.6, 2.6, 0.4, 2.2, -2.2, 1.5, -4.4, 0.8, -6.0, 0.45, -6.9], col, 22);
  b.pop();
  // pale belly with grooves, under the front half
  b.sph(2.2, -0.25, 0, 3.5, belly, 1.05, 2.0, 16, 10);
  for (const z of [-1.0, -0.35, 0.35, 1.0]) b.box(0.4, -1.12, z - 0.06, 4.8, -1.02, z + 0.06, tint(col, 0.25));
  b.push(new M4().makeTranslation(0, 0.5, 0)); // (everything rides as high as the body)
  // flippers, sweeping back
  for (const s of [-1, 1]) b.push(new M4().makeTranslation(1.6, -0.5, s * 2.0).multiply(new M4().makeRotationY(-s * 0.65)).multiply(new M4().makeRotationX(s * 0.35))).sph(-1.5, 0, 0, 2.5, tint(col, -0.08), 0.26, 0.85, 12, 6).pop();
  b.profile('whaleDorsal', [-3.4, 1.6, -1.8, 1.6, -3.0, 2.6], -0.18, 0.18, col);
  // tail flukes, flat and wide, tipped up a little
  b.push(new M4().makeTranslation(-6.6, 0.85, 0).multiply(new M4().makeRotationZ(0.28)));
  b.slab('whaleFluke', [0.4, 0, -0.7, 0.9, -2.1, 3.0, -2.8, 2.7, -2.0, 1.3, -2.4, 0, -2.0, -1.3, -2.8, -2.7, -2.1, -3.0, -0.7, -0.9], -0.16, 0.16, col);
  b.pop();
  // face: shiny eyes and a long smile
  for (const s of [-1, 1]) {
    b.sph(3.9, 0.55, s * 1.95, 0.38, C.white, 0.38, 0.22); b.sph(4.03, 0.6, s * 2.12, 0.2, C.ink, 0.2, 0.1); b.sph(4.08, 0.7, s * 2.2, 0.07, C.white);
    b.curve('whaleSmile' + s, [[5.6, -0.15, s * 0.9], [4.7, -0.35, s * 1.75], [3.4, -0.3, s * 2.15], [2.6, -0.1, s * 2.25]], 0.07, C.ink, 10);
    b.sph(4.3, -0.05, s * 2.0, 0.32, C.rose, 0.18, 0.1);
  }
  // blowhole spout
  b.glow();
  b.tube([2.4, 2.4, 0], [2.4, 3.9, 0], 0.16, '#d8f2ff', 6);
  for (const [x, y, z, r] of [[2.4, 4.3, 0, 0.45], [1.8, 4.0, 0.4, 0.34], [3.0, 4.0, -0.4, 0.34], [2.0, 3.6, -0.5, 0.26], [2.8, 3.6, 0.5, 0.26]]) b.sph(x, y, z, r, '#d8f2ff', r, r, 8, 6);
  b.glow(false);
  b.pop();
  b.pop();
  return {};
});

// A little castle with four towers, about 8 units across.
def('castle', (b, rng) => {
  const wall = pick(rng, [C.greyL, C.cream, C.rose, C.butter, '#d9d2e8']);
  const roof = pick(rng, [C.red, C.blue, C.purple, C.teal, C.pink]);
  b.box(-2.8, 0, -2.8, 2.8, 2.4, 2.8, wall);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
    const x = -2.4 + i * 0.95;
    b.box(x - 0.25, 2.4, s * 2.8 - 0.25, x + 0.25, 2.9, s * 2.8 + 0.25, wall);
    b.box(s * 2.8 - 0.25, 2.4, x - 0.25, s * 2.8 + 0.25, 2.9, x + 0.25, wall);
  }
  b.box(-1.3, 0, -1.3, 1.3, 4.6, 1.3, wall);
  b.cone(0, 0, 4.6, 6.6, 1.7, 0.05, roof, 4);
  b.parts[b.parts.length - 1].m.multiply(new M4().makeRotationY(Math.PI / 4));
  for (const [x, z] of [[-2.8, -2.8], [2.8, -2.8], [-2.8, 2.8], [2.8, 2.8]]) {
    b.cyl(x, z, 0, 3.8, 0.85, wall, 12);
    b.cone(x, z, 3.8, 5.6, 1.05, 0.05, roof, 12);
  }
  b.box(-0.7, 0, 2.75, 0.7, 1.6, 2.9, C.woodD);
  b.cyl(0, 2.83, 1.2, 1.24, 0.7, C.woodD, 10);
  for (const s of [-1, 1]) b.box(s * 0.7 - 0.25, 3.0, 1.28, s * 0.7 + 0.25, 3.7, 1.33, C.sky);
  b.tube([0, 6.5, 0], [0, 8.0, 0], 0.06, C.greyD, 4);
  b.box(0, 7.3, -0.04, 1.1, 7.95, 0.04, pick(rng, [C.yellow, C.red, C.lime, C.pink]));
  return {};
});

// A windmill with four sails, about 9 units tall.
def('windmill', (b, rng) => {
  const body = pick(rng, [C.white, C.cream, C.butter, C.rose]);
  const cap = pick(rng, [C.red, C.brown, C.blue, C.woodD]);
  const sail = pick(rng, [C.white, C.cream, C.wood]);
  b.cone(0, 0, 0, 5.4, 1.7, 1.05, body, 10);
  b.cone(0, 0, 5.4, 6.9, 1.25, 0.15, cap, 10);
  b.box(-0.45, 0, 1.45, 0.45, 1.4, 1.75, C.woodD);
  b.box(-0.3, 3.0, 1.15, 0.3, 3.7, 1.3, C.sky);
  b.tube([0, 5.5, 0.6], [0, 5.5, 1.75], 0.18, C.greyD, 6);
  const spin = rr(rng, 0, Math.PI / 2);
  b.push(new M4().makeTranslation(0, 5.5, 1.8).multiply(new M4().makeRotationZ(spin)));
  b.sph(0, 0, 0, 0.32, C.greyD);
  for (let i = 0; i < 4; i++) {
    b.push(new M4().makeRotationZ(i * Math.PI / 2));
    b.box(-0.08, 0.2, -0.06, 0.08, 4.0, 0.06, C.woodD);
    b.box(0.1, 0.9, -0.04, 0.9, 3.9, 0.04, sail);
    b.pop();
  }
  b.pop();
  return {};
});

// ================================================================= land scenery
def('treeRound', (b, rng, o) => {
  const s = o.s || rr(rng, 0.8, 1.2), col = o.col || pick(rng, [C.leaf, C.leafD, C.green, C.lime, '#7cc96a']);
  b.cyl(0, 0, 0, 1.2 * s, 0.28 * s, C.woodD, 6);
  b.sph(0, 1.9 * s, 0, 1.1 * s, col, 1.05 * s, 1.1 * s, 8, 6);
  return {};
});
def('treePine', (b, rng, o) => {
  const s = o.s || rr(rng, 0.8, 1.3), col = o.col || pick(rng, [C.leafD, '#3e8f4f', C.green]);
  b.cyl(0, 0, 0, 0.7 * s, 0.25 * s, C.woodD, 6);
  b.cone(0, 0, 0.5 * s, 2.3 * s, 1.0 * s, 0.35 * s, col, 7);
  b.cone(0, 0, 1.6 * s, 3.3 * s, 0.7 * s, 0.02, col, 7);
  return {};
});
def('snowPine', (b, rng, o) => {
  const s = o.s || rr(rng, 0.8, 1.2);
  b.cyl(0, 0, 0, 0.7 * s, 0.25 * s, C.woodD, 6);
  b.cone(0, 0, 0.5 * s, 2.3 * s, 1.0 * s, 0.35 * s, '#3e8f4f', 7);
  b.cone(0, 0, 1.6 * s, 3.3 * s, 0.7 * s, 0.02, C.white, 7);
  return {};
});
def('palm', (b, rng, o) => {
  const s = o.s || rr(rng, 0.8, 1.2), lean = rr(rng, -0.4, 0.4);
  const top = [Math.sin(lean) * 1.2 * s, 3.0 * s, 0];
  b.tube([0, 0, 0], top, 0.22 * s, C.wood, 5, 0.16 * s);
  palmTop(b, top, 1.6 * s, rng);
  return {};
});
// Fronds of a palm tree: flat tapering leaves drooping from the top of the trunk.
function palmTop(b, top, L, rng) {
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * TAU + rr(rng, -0.2, 0.2);
    b.tube(top, [top[0] + Math.cos(a) * L, top[1] - L * 0.32, top[2] + Math.sin(a) * L], L * 0.17, C.leaf, 4, L * 0.04);
  }
  b.sph(top[0], top[1] - L * 0.12, top[2], L * 0.14, C.brown, L * 0.14, L * 0.14, 5, 4);
}
// A small wood of mixed trees (o.r round).
def('forest', (b, rng, o) => {
  const r = o.r || 6, n = Math.round(r * r * 0.32);
  const pts = [];
  for (let i = 0; i < n * 3 && pts.length < n; i++) {
    const a = rng() * TAU, d = Math.sqrt(rng()) * r, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (pts.every(([px, pz]) => (px - x) ** 2 + (pz - z) ** 2 > 2.4)) pts.push([x, z]);
  }
  const pine = o.pine ?? rng() < 0.5;
  for (const [x, z] of pts) {
    const s = rr(rng, 0.7, 1.15);
    if (pine || rng() < 0.25) { b.cyl(x, z, 0, 0.6 * s, 0.22 * s, C.woodD, 5); b.cone(x, z, 0.4 * s, 2.1 * s, 0.9 * s, 0.3 * s, '#3e8f4f', 6); b.cone(x, z, 1.4 * s, 3.0 * s, 0.6 * s, 0.02, '#3e8f4f', 6); }
    else { b.cyl(x, z, 0, 1.0 * s, 0.24 * s, C.woodD, 5); b.sph(x, 1.6 * s, z, 0.95 * s, pick(rng, [C.leaf, C.leafD, C.green]), 0.9 * s, 0.95 * s, 7, 5); }
  }
  return {};
});

// A range of mountains (o.r): pointy peaks with snowy tops.
def('mountains', (b, rng, o) => {
  const r = o.r || 9, n = 2 + Math.floor(rng() * 4);
  const col = pick(rng, [LAND.mtn, '#9c8f9e', '#a88f7a', '#8f8f9a']);
  for (let i = 0; i < n; i++) {
    const a = rng() * TAU, d = i ? rr(rng, 0.3, 0.75) * r : 0;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    const R = (i ? rr(rng, 0.35, 0.55) : rr(rng, 0.55, 0.7)) * r, H = R * rr(rng, 1.2, 1.7);
    b.cone(x, z, -0.4, H * 0.62, R, R * 0.38, tint(col, rr(rng, -0.08, 0.06)), 9);
    b.cone(x, z, H * 0.62, H, R * 0.38, 0.02, C.white, 9);
  }
  return {};
});

// A volcano with a glowing crater, lava and smoke.
def('volcano', (b, rng, o) => {
  const r = o.r || 8, H = r * rr(rng, 1.0, 1.3);
  const col = pick(rng, ['#8a6a58', '#7d6a6a', '#946d55']);
  b.cone(0, 0, -0.4, H, r, r * 0.32, col, 14);
  b.cyl(0, 0, H - 0.05, H + 0.02, r * 0.27, C.orange, 12);
  b.cyl(0, 0, H + 0.02, H + 0.06, r * 0.17, C.yellow, 10);
  for (let i = 0; i < 3; i++) {
    const a = rng() * TAU, k = rr(rng, 0.5, 0.85);
    const top = [Math.cos(a) * r * 0.3, H, Math.sin(a) * r * 0.3], bot = [Math.cos(a) * r * (0.32 + 0.68 * k), H * (1 - k) + 0.1, Math.sin(a) * r * (0.32 + 0.68 * k)];
    const out = 0.18;
    b.capsule([top[0] * (1 + out), top[1], top[2] * (1 + out)], [bot[0] * 1.04, bot[1], bot[2] * 1.04], r * 0.07, C.orange);
  }
  for (let i = 0; i < 4; i++) b.sph(rr(rng, -0.6, 0.6) * r * 0.3 + i * 0.4, H + r * 0.35 + i * r * 0.28, rr(rng, -0.3, 0.3), r * (0.22 + i * 0.05), pick(rng, [C.greyL, C.white, C.grey]), r * (0.2 + i * 0.04), r * (0.22 + i * 0.05), 10, 7);
  return {};
});

def('hill', (b, rng, o) => {
  const r = o.r || 5;
  b.sph(0, -r * 0.25, 0, r, o.col || LAND.grassD, r * 0.55, r * rr(rng, 0.7, 1), 14, 8);
  return {};
});

function house(b, rng, x, z, rot, s = 1) {
  const wall = pick(rng, [C.white, C.cream, C.butter, C.rose, C.peach, C.sky, C.mint]);
  const roof = pick(rng, [C.red, C.orange, C.brown, C.blue, C.woodD, C.purple]);
  b.at(x, 0, z, rot, s);
  b.box(-1, 0, -0.8, 1, 1.3, 0.8, wall);
  b.profile('houseRoof', [-1.2, 1.3, 1.2, 1.3, 0, 2.3], -0.95, 0.95, roof);
  b.box(-0.25, 0, 0.78, 0.25, 0.8, 0.84, C.woodD);
  b.box(0.45, 0.6, 0.78, 0.8, 0.95, 0.84, C.sky);
  b.pop();
}
def('house', (b, rng) => { house(b, rng, 0, 0, 0, rr(rng, 0.9, 1.2)); return {}; });
// A village: houses round a little green, with a few trees.
def('village', (b, rng, o) => {
  const r = o.r || 6, n = 4 + Math.floor(rng() * 4);
  const pts = [];
  for (let i = 0; i < 60 && pts.length < n; i++) {
    const a = rng() * TAU, d = rr(rng, 1.5, r), x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (pts.every(([px, pz]) => (px - x) ** 2 + (pz - z) ** 2 > 7)) pts.push([x, z]);
  }
  for (const [x, z] of pts) house(b, rng, x, z, Math.atan2(x, z) + Math.PI, rr(rng, 0.85, 1.1));
  if (rng() < 0.6) { b.box(-0.5, 0, -0.5, 0.5, 2.2, 0.5, C.cream); b.cone(0, 0, 2.2, 3.6, 0.7, 0.02, C.red, 4); }
  for (let i = 0; i < 3; i++) { const a = rng() * TAU; b.cyl(Math.cos(a) * r * 1.1, Math.sin(a) * r * 1.1, 0, 0.8, 0.2, C.woodD, 5); b.sph(Math.cos(a) * r * 1.1, 1.3, Math.sin(a) * r * 1.1, 0.75, C.leaf, 0.7, 0.75, 7, 5); }
  return {};
});
// A city of tall buildings.
def('city', (b, rng, o) => {
  const r = o.r || 6, n = 7 + Math.floor(rng() * 7);
  const cols = [C.sky, C.greyL, C.cream, C.lilac, C.mint, C.butter, '#bcd3f0'];
  const pts = [];
  for (let i = 0; i < 90 && pts.length < n; i++) {
    const a = rng() * TAU, d = Math.sqrt(rng()) * r, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (pts.every(([px, pz]) => Math.abs(px - x) > 1.9 || Math.abs(pz - z) > 1.9)) pts.push([x, z]);
  }
  for (const [x, z] of pts) {
    const w = rr(rng, 0.6, 0.9), h = rr(rng, 2, 7) * (1 - Math.hypot(x, z) / r * 0.5), col = pick(rng, cols);
    b.box(x - w, 0, z - w, x + w, h, z + w, col);
    for (let y = 0.8; y < h - 0.4; y += 0.9) b.box(x - w * 0.7, y, z + w, x + w * 0.7, y + 0.4, z + w + 0.04, C.sky);
    if (rng() < 0.3) b.tube([x, h, z], [x, h + 1.2, z], 0.06, C.greyD, 4);
  }
  return {};
});
// A farm: fields in stripes, a barn and a silo.
def('farm', (b, rng, o) => {
  const r = o.r || 6;
  const crops = [[C.butter, C.yellow], [C.lime, C.leafD], ['#c9a46a', C.brown], [C.leaf, C.lime], ['#e8c48f', '#d0a868']];
  for (const [x0, z0] of [[-r, -r], [0, -r], [-r, 0], [0, 0]]) {
    const [c1, c2] = pick(rng, crops);
    b.box(x0 + 0.15, -0.3, z0 + 0.15, x0 + r - 0.15, 0.08, z0 + r - 0.15, c1);
    for (let k = 0.6; k < r - 0.4; k += 1.1) b.box(x0 + k, 0.08, z0 + 0.4, x0 + k + 0.4, 0.22, z0 + r - 0.4, c2);
  }
  b.at(rr(rng, -2, 2), 0.1, rr(rng, -2, 2), rr(rng, 0, TAU));
  b.box(-1.2, 0, -0.9, 1.2, 1.5, 0.9, C.red);
  b.profile('barnRoof', [-1.35, 1.5, -0.8, 2.3, 0.8, 2.3, 1.35, 1.5], -1.0, 1.0, C.greyD);
  b.box(-0.45, 0, 0.88, 0.45, 1.0, 0.94, C.white);
  b.cyl(1.9, -0.3, 0, 2.6, 0.5, C.greyL, 10); b.sph(1.9, 2.6, -0.3, 0.5, C.grey, 0.5, 0.4, 10, 6);
  b.pop();
  return {};
});
def('sheep', (b, rng) => {
  const n = 2 + Math.floor(rng() * 3);
  for (let i = 0; i < n; i++) {
    b.at(rr(rng, -1.6, 1.6), 0, rr(rng, -1.6, 1.6), rr(rng, 0, TAU));
    b.sph(0, 0.55, 0, 0.55, C.white, 0.42, 0.42, 7, 5);
    b.sph(0.55, 0.65, 0, 0.22, C.dark, 0.2, 0.18, 5, 4);
    for (const x of [-0.25, 0.25]) b.box(x - 0.05, 0, -0.25, x + 0.05, 0.25, 0.25, C.dark);
    b.pop();
  }
  return {};
});
def('cows', (b, rng) => {
  const n = 1 + Math.floor(rng() * 3);
  for (let i = 0; i < n; i++) {
    b.at(rr(rng, -1.8, 1.8), 0, rr(rng, -1.8, 1.8), rr(rng, 0, TAU));
    b.box(-0.6, 0.35, -0.3, 0.6, 0.85, 0.3, C.white);
    b.box(-0.2, 0.36, 0.29, 0.25, 0.75, 0.32, C.dark); b.box(-0.55, 0.5, -0.32, -0.2, 0.8, -0.29, C.dark);
    b.box(0.55, 0.55, -0.2, 0.95, 0.9, 0.2, C.white); b.box(0.85, 0.55, -0.15, 1.0, 0.75, 0.15, C.pink);
    for (const [x, z] of [[-0.45, -0.2], [0.45, -0.2], [-0.45, 0.2], [0.45, 0.2]]) b.box(x - 0.07, 0, z - 0.07, x + 0.07, 0.36, z + 0.07, C.dark);
    b.pop();
  }
  return {};
});
def('lake', (b, rng, o) => {
  const r = o.r || 3;
  b.cyl(0, 0, -0.2, 0.06, r * 1.08, LAND.sand, 18, r * 0.78);
  b.cyl(0, 0, -0.2, 0.12, r, LAND.ocean, 18, r * 0.7);
  if (rng() < 0.5) { b.box(r * 0.2, 0.12, -0.2, r * 0.2 + 1.2, 0.35, 0.2, C.wood); }
  return {};
});
def('flowers', (b, rng) => {
  for (let i = 0; i < 5; i++) {
    const x = rr(rng, -1.4, 1.4), z = rr(rng, -1.4, 1.4);
    b.tube([x, 0, z], [x, 0.6, z], 0.04, C.leafD, 3);
    b.sph(x, 0.7, z, 0.22, pick(rng, [C.red, C.yellow, C.pink, C.white, C.purple, C.orange]), 0.22, 0.18, 5, 4);
  }
  return {};
});
def('rocks', (b, rng) => {
  b.inkGroup();
  for (let i = 0; i < 3; i++) b.sph(rr(rng, -1, 1), 0, rr(rng, -1, 1), rr(rng, 0.5, 1.0), pick(rng, [LAND.rock, C.grey]), 0.6, 0.8, 8, 5);
  b.inkGroup(false);
  return {};
});

// ---------------------------------------------------------------- desert
def('dunes', (b, rng) => {
  for (let i = 0; i < 3; i++) b.sph(rr(rng, -2.5, 2.5), -0.4, rr(rng, -2.5, 2.5), rr(rng, 1.6, 2.8), tint(LAND.desert, rr(rng, -0.12, 0.02)), rr(rng, 0.9, 1.4), rr(rng, 1.1, 1.8), 12, 6);
  return {};
});
def('cactus', (b, rng) => {
  const n = 1 + Math.floor(rng() * 3);
  for (let i = 0; i < n; i++) {
    const x = rr(rng, -1.2, 1.2), z = rr(rng, -1.2, 1.2), h = rr(rng, 1.6, 2.8);
    b.cyl(x, z, 0, h, 0.3, C.green, 6);
    b.sph(x, h, z, 0.3, C.green, 0.3, 0.3, 6, 4);
    b.tube([x + 0.25, h * 0.45, z], [x + 0.75, h * 0.5, z], 0.17, C.green, 5);
    b.cyl(x + 0.75, z, h * 0.5, h * 0.82, 0.17, C.green, 5);
  }
  return {};
});
def('pyramids', (b, rng) => {
  const n = 1 + Math.floor(rng() * 3);
  for (let i = 0; i < n; i++) {
    const s = i ? rr(rng, 1.2, 2) : rr(rng, 2.2, 3), x = i ? rr(rng, -3, 3) : 0, z = i ? rr(rng, -3, 3) : 0;
    b.cone(x, z, -0.2, s * 1.4, s * 1.4, 0.02, '#e6c27a', 4);
    b.parts[b.parts.length - 1].m.multiply(new M4().makeRotationY(Math.PI / 4));
  }
  return {};
});
def('oasis', (b, rng) => {
  b.cyl(0, 0, -0.2, 0.12, 2.2, LAND.oceanT, 16, 1.6);
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * TAU + rr(rng, -0.3, 0.3), x = Math.cos(a) * 2.6, z = Math.sin(a) * 2.0;
    const top = [x + rr(rng, -0.4, 0.4), 2.6, z];
    b.tube([x, 0, z], top, 0.18, C.wood, 5, 0.13);
    palmTop(b, top, 1.3, rng);
  }
  return {};
});
def('camel', (b, rng) => {
  const col = pick(rng, [C.tan, '#d9a66b']);
  b.box(-0.8, 0.9, -0.35, 0.8, 1.5, 0.35, col);
  b.sph(-0.2, 1.6, 0, 0.45, col, 0.4, 0.35, 8, 6);
  b.capsule([0.8, 1.3, 0], [1.2, 2.1, 0], 0.18, col);
  b.box(1.1, 1.95, -0.18, 1.6, 2.25, 0.18, col);
  for (const [x, z] of [[-0.6, -0.25], [0.6, -0.25], [-0.6, 0.25], [0.6, 0.25]]) b.box(x - 0.08, 0, z - 0.08, x + 0.08, 0.95, z + 0.08, tint(col, -0.15));
  return {};
});

// ---------------------------------------------------------------- snow and ice
def('igloo', (b, rng) => {
  b.sph(0, 0, 0, 1.8, C.white, 1.5, 1.8, 14, 8);
  b.box(-0.55, 0, 1.4, 0.55, 0.9, 2.3, C.white);
  b.box(-0.35, 0, 2.28, 0.35, 0.65, 2.32, C.navy);
  for (let y = 0.5; y < 1.5; y += 0.5) b.ringFlat(0, y, 0, Math.sqrt(1 - (y / 1.5) ** 2) * 1.81, 0.04, C.sky, 18);
  return {};
});
def('penguins', (b, rng) => {
  const n = 2 + Math.floor(rng() * 3);
  for (let i = 0; i < n; i++) {
    b.at(rr(rng, -1.4, 1.4), 0, rr(rng, -1.4, 1.4), rr(rng, -0.6, 0.6) + Math.PI / 4);
    b.sph(0, 0.55, 0, 0.42, C.dark, 0.55, 0.38, 7, 5);
    b.sph(0, 0.5, 0.18, 0.32, C.white, 0.42, 0.25, 6, 4);
    b.sph(0, 1.15, 0, 0.3, C.dark, 0.3, 0.3, 6, 4);
    b.tube([0, 1.12, 0.24], [0, 1.1, 0.5], 0.09, C.orange, 6, 0.01);
    b.box(-0.25, 0, 0, 0.25, 0.08, 0.3, C.orange);
    b.pop();
  }
  return {};
});
def('polarBear', (b, rng) => {
  b.capsule([-0.8, 0.75, 0], [0.7, 0.8, 0], 0.55, C.white);
  b.sph(1.25, 0.95, 0, 0.42, C.white, 0.38, 0.36, 8, 6);
  b.sph(1.62, 0.9, 0, 0.12, C.dark); b.sph(1.2, 1.32, 0.22, 0.13, C.white); b.sph(1.2, 1.32, -0.22, 0.13, C.white);
  for (const [x, z] of [[-0.7, -0.3], [0.6, -0.3], [-0.7, 0.3], [0.6, 0.3]]) b.cyl(x, z, 0, 0.5, 0.2, C.white, 6);
  return {};
});
def('iceBlocks', (b, rng) => {
  for (let i = 0; i < 3; i++) { const s = rr(rng, 0.5, 1.1), x = rr(rng, -1.4, 1.4), z = rr(rng, -1.4, 1.4); b.box(x - s, 0, z - s, x + s, s * 1.4, z + s, pick(rng, [C.white, '#dff4ff', C.sky])); }
  return {};
});

// ================================================================= the sea
def('wave', (b, rng) => {
  const n = 1 + Math.floor(rng() * 2);
  b.glow();
  for (let i = 0; i < n; i++) {
    b.at(rr(rng, -1.6, 1.6), 0, rr(rng, -1.6, 1.6), rr(rng, -0.3, 0.3));
    b.slab('waveCrest', [-1.2, 0.2, -0.6, -0.15, 0, -0.3, 0.6, -0.15, 1.2, 0.2, 0.6, 0.05, 0, -0.05, -0.6, 0.05], 0, 0.14, '#e8f6ff');
    b.pop();
  }
  b.glow(false);
  return {};
});
def('sailboat', (b, rng) => {
  const hull = pick(rng, [C.red, C.blue, C.white, C.yellow, C.woodD]);
  b.profile('boatHull', [-1.6, 0.4, 1.8, 0.4, 1.2, -0.3, -1.3, -0.3], -0.55, 0.55, hull);
  b.tube([0, 0.4, 0], [0, 3.3, 0], 0.06, C.woodD, 4);
  b.profile('boatSail', [0.12, 0.7, 1.5, 0.7, 0.12, 3.1], -0.03, 0.03, pick(rng, [C.white, C.cream, C.butter]));
  b.profile('boatJib', [-0.12, 0.8, -1.2, 0.8, -0.12, 2.7], -0.03, 0.03, pick(rng, [C.red, C.white, C.yellow, C.sky]));
  return {};
});
def('fishingBoat', (b, rng) => {
  const hull = pick(rng, [C.red, C.teal, C.orange, C.blue]);
  b.profile('fishHull', [-1.8, 0.6, 2.0, 0.6, 1.5, -0.3, -1.6, -0.3], -0.8, 0.8, hull);
  b.box(-1.0, 0.6, -0.55, 0.2, 1.6, 0.55, C.white);
  b.box(-0.9, 1.1, 0.5, 0.1, 1.45, 0.57, C.sky);
  b.tube([0.9, 0.6, 0], [1.6, 2.3, 0], 0.05, C.greyD, 4);
  b.tube([1.6, 2.3, 0], [2.4, 0.9, 0], 0.025, C.greyD, 4);
  return {};
});
def('cargoShip', (b, rng) => {
  const hull = pick(rng, [C.red, C.navy, C.greyD, C.teal]);
  b.profile('cargoHull', [-4.5, 0.8, 4.0, 0.8, 4.8, 1.0, 4.0, -0.4, -4.3, -0.4], -1.1, 1.1, hull);
  b.box(-4.4, 0.8, -1.0, -2.6, 2.6, 1.0, C.white);
  b.box(-4.3, 1.9, 0.98, -2.7, 2.3, 1.04, C.sky);
  b.cyl(-3.2, 0, 2.6, 3.4, 0.35, C.red, 8);
  const cc = [C.red, C.blue, C.green, C.yellow, C.orange, C.purple, C.teal];
  for (let i = 0; i < 5; i++) for (let k = 0; k < 2; k++) for (const s of [-1, 1]) if (rng() < 0.85) b.box(-2.3 + i * 1.25, 0.8 + k * 0.6, s > 0 ? 0.05 : -0.95, -1.2 + i * 1.25, 1.38 + k * 0.6, s > 0 ? 0.95 : -0.05, pick(rng, cc));
  return {};
});
def('rowboat', (b, rng) => {
  b.profile('rowHull', [-0.9, 0.3, 0.9, 0.3, 0.6, -0.15, -0.7, -0.15], -0.35, 0.35, pick(rng, [C.wood, C.red, C.yellow]));
  b.sph(0, 0.55, 0, 0.25, pick(rng, [C.peach, C.tan]), 0.25, 0.25, 6, 4);
  b.tube([-0.2, 0.35, -0.6], [0.3, 0.35, 0.6], 0.04, C.woodD, 4);
  return {};
});
def('island', (b, rng, o) => {
  const r = o.r || rr(rng, 2, 4);
  b.cyl(0, 0, -0.3, 0.08, r, LAND.sand, 16, r * rr(rng, 0.7, 1));
  b.cyl(0, 0, 0.08, 0.16, r * 0.6, LAND.grass, 14, r * 0.5);
  const n = r > 3 ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const x = rr(rng, -0.4, 0.4) * r, z = rr(rng, -0.3, 0.3) * r, top = [x + rr(rng, -0.5, 0.5), 2.4, z];
    b.tube([x, 0.1, z], top, 0.18, C.wood, 5, 0.13);
    palmTop(b, top, 1.3, rng);
  }
  if (rng() < 0.35) b.box(r * 0.5, 0, -0.3, r * 0.5 + 0.6, 0.5, 0.3, C.wood); // a treasure chest
  return {};
});
def('turtle', (b, rng) => {
  b.sph(0, 0.1, 0, 1.0, C.green, 0.45, 0.85, 10, 6);
  b.patch(0, 0.1, 0, [1.0, 0.45, 0.85], [0, 1, 0], 0.5, C.leafD, 6);
  b.sph(1.15, 0.15, 0, 0.32, C.lime, 0.25, 0.28, 8, 6);
  for (const [x, z] of [[0.6, 0.7], [0.6, -0.7], [-0.6, 0.6], [-0.6, -0.6]]) b.sph(x, 0, z, 0.3, C.lime, 0.1, 0.18, 6, 4);
  return {};
});
def('octopus', (b, rng) => {
  const col = pick(rng, [C.pink, C.orange, C.purple, C.red]);
  b.sph(0, 0.8, 0, 0.9, col, 1.0, 0.9, 12, 8);
  for (const s of [-1, 1]) { b.sph(s * 0.32, 1.0, 0.75, 0.2, C.white); b.sph(s * 0.32, 1.0, 0.9, 0.1, C.ink); }
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * TAU + 0.4, x = Math.cos(a) * 1.6, z = Math.sin(a) * 1.6;
    b.curve('octoArm', [[0, 0, 0], [0.3, 0.6, 0], [0.8, 0.8, 0], [1.0, 0.4, 0]], 0.16, col, 10);
    b.parts[b.parts.length - 1].m.makeTranslation(x * 0.4, 0, z * 0.4).multiply(new M4().makeRotationY(-a));
  }
  return {};
});
def('iceberg', (b, rng) => {
  b.inkGroup();
  b.cone(0, 0, -0.3, 1.6, rr(rng, 1.8, 2.6), 0.9, C.white, 6);
  b.cone(0.5, 0.2, 1.4, 2.6, 0.9, 0.2, '#e6f6ff', 5);
  b.inkGroup(false);
  return {};
});
def('buoySea', (b, rng) => {
  b.cone(0, 0, -0.2, 1.4, 0.5, 0.25, pick(rng, [C.red, C.yellow, C.orange]), 8);
  b.cyl(0, 0, 0.5, 0.75, 0.42, C.white, 8);
  b.sph(0, 1.55, 0, 0.18, C.yellow);
  return {};
});
def('sharkFin', (b, rng) => {
  b.profile('finShark', [-0.6, 0, 0.6, 0, -0.1, 1.2], -0.08, 0.08, C.slate);
  b.slab('finWake', [-1.4, -0.5, 0.9, -0.15, 0.9, 0.15, -1.4, 0.5, -0.8, 0], 0, 0.06, C.white);
  return {};
});

// ================================================================= the sky
def('cloud', (b, rng, o) => {
  const r = o.r || 4;
  b.inkGroup();
  const n = 4 + Math.floor(rng() * 4);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1) - 0.5) * r * 1.8, s = r * rr(rng, 0.35, 0.6) * (1 - Math.abs(i / (n - 1) - 0.5));
    b.sph(x, s * 0.4, rr(rng, -0.3, 0.3) * r, Math.max(r * 0.22, s), C.white, Math.max(r * 0.2, s * 0.8), Math.max(r * 0.22, s * 0.85), 12, 8);
  }
  b.inkGroup(false);
  return {};
});
def('airplane', (b, rng) => {
  const col = pick(rng, [C.white, C.red, C.yellow, C.sky]);
  b.capsule([-1.6, 0, 0], [1.6, 0, 0], 0.35, col);
  b.box(-0.4, -0.08, -1.8, 0.4, 0.08, 1.8, tint(col, -0.15));
  b.profile('planeTail', [-1.9, 0, -1.3, 0, -1.9, 0.9], -0.05, 0.05, C.red);
  b.box(-1.9, -0.05, -0.7, -1.4, 0.05, 0.7, tint(col, -0.15));
  b.glow(); b.tube([-2.0, 0, 0], [-5.5, 0, 0], 0.12, C.white, 6, 0.02); b.glow(false);
  return {};
});
def('birds', (b, rng) => {
  for (let i = 0; i < 3 + Math.floor(rng() * 3); i++) b.arc(rr(rng, -2, 2), rr(rng, -0.5, 0.5), rr(rng, -1, 1), 0.4, 0.06, C.ink, 2.2, Math.PI / 2 - 1.1);
  return {};
});

// ================================================================= the planet itself
// The globe's land comes as patches painted on the sea: each continent is a few
// overlapping round caps sharing one outline. A cap is a piece of a ball.
export function capGeom(a, n) {
  const ka = Math.round(a * 200) / 200, hs = Math.max(3, Math.ceil(ka / 0.05));
  return cached(`zcap${ka}_${n}_${hs}`, () => new THREE.SphereGeometry(1, n, hs, 0, TAU, 0, ka));
}
// A billboard ring facing the camera (the soft glow of air round a planet).
export function haloGeom() {
  return cached('halo', () => {
    const p = [[1, -0.5], [1.04, -0.5], [1.04, 0.5], [1, 0.5], [1, -0.5]].map(([a, c]) => new THREE.Vector2(a, c));
    return new THREE.LatheGeometry(p, 128);
  });
}
void V3; void starPts;
