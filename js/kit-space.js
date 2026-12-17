// Space models for the Zoom journey's galaxy stage (and the space round a planet).
// Same colouring-book style as everything else: simple solids, flat colours, ink outlines.
// Sizes are in picture units (a zoom stage's picture is about 840 x 630 units).
import { THREE, DIR } from './gl.js';
import { C, def, pick, rr, tint, cached } from './kit.js';

const V3 = THREE.Vector3, M4 = THREE.Matrix4, Q = THREE.Quaternion;
const TAU = Math.PI * 2;
export const SPACE = {
  sky: '#23264f', disc: '#363876', arm: '#6a5fc4', arm2: '#a58ee8', armPink: '#d98ad6', core: '#ffe39a', coreHi: '#fff6d8',
  orbit: '#8f86d8', foil: '#f2c744', panel: '#3f7fd6', lava: '#8a3b2f', ice: '#d8f1ff', rock: '#a3a0b5',
};

// ---------------------------------------------------------------- shared shapes
// A latitude band painted round a ball (polar angles t0..t1 from the top): gas-giant stripes.
export function band(b, x, y, z, r, t0, t1, col, n = 32) {
  const k0 = Math.round(t0 * 50) / 50, k1 = Math.round(t1 * 50) / 50;
  const g = cached(`band${k0}_${k1}_${n}`, () => new THREE.SphereGeometry(1, n, 3, 0, TAU, k0, Math.max(0.02, k1 - k0)));
  return b.add(g, new M4().makeTranslation(x, y, z).scale(new V3(r * 1.012, r * 1.012, r * 1.012)), col);
}
// A thin round loop lying flat (an orbit line), with plenty of segments so big ones stay round.
export function loop(b, x, y, z, R, r, col) {
  const k = Math.max(0.002, Math.round(r / R * 1000) / 1000);
  const n = R > 60 ? 128 : R > 25 ? 80 : 48;
  const g = cached(`loop${k}_${n}`, () => new THREE.TorusGeometry(1, k, 4, n));
  return b.add(g, new M4().makeTranslation(x, y, z).multiply(new M4().makeRotationX(Math.PI / 2)).scale(new V3(R, R, R)), col);
}
// Part of a flat loop (from angle a0 through da), for an orbit with a gap.
export function loopArc(b, x, y, z, R, r, col, a0, da) {
  const k = Math.max(0.002, Math.round(r / R * 1000) / 1000), dk = Math.round(da * 20) / 20;
  const g = cached(`loopArc${k}_${dk}`, () => new THREE.TorusGeometry(1, k, 4, Math.max(8, Math.round(dk * 22)), dk));
  return b.add(g, new M4().makeTranslation(x, y, z).multiply(new M4().makeRotationX(Math.PI / 2)).multiply(new M4().makeRotationZ(a0)).scale(new V3(R, R, R)), col);
}
// A flat washer (planet ring) lying in the x-z plane.
export function washer(b, x, y, z, r0, r1, h, col, tiltX = 0, tiltZ = 0) {
  const k = Math.round(r0 / r1 * 50) / 50;
  const g = cached(`washer${k}`, () => {
    const p = [[k, -0.5], [1, -0.5], [1, 0.5], [k, 0.5], [k, -0.5]].map(([a, c]) => new THREE.Vector2(a, c));
    return new THREE.LatheGeometry(p, 48);
  });
  const m = new M4().makeTranslation(x, y, z).multiply(new M4().makeRotationFromEuler(new THREE.Euler(tiltX, 0, tiltZ))).scale(new V3(r1, h, r1));
  return b.add(g, m, col);
}
// Pointy star outline in the x-y plane (n points, inner radius k), unit size.
export function starPts(n, k) {
  const p = [];
  for (let i = 0; i < n * 2; i++) { const a = Math.PI / 2 + i * Math.PI / n, r = i % 2 ? k : 1; p.push(Math.cos(a) * r, Math.sin(a) * r); }
  return p;
}
// A random direction for a crater or spot, on the side of the ball facing the camera
// (planets are put in the picture unturned, so that is the side people see).
const dirOf = (rng) => {
  const u = rng() * 2 - 1, a = rng() * TAU, s = Math.sqrt(1 - u * u), d = [s * Math.cos(a), u, s * Math.sin(a)];
  return d[0] * DIR.x + d[1] * DIR.y + d[2] * DIR.z > 0.1 ? d.map((v) => -v) : d;
};

// ================================================================= things to find
export const SPACE_TARGETS = {
  rocket: { label: 'Rockets', icon: { rot: 0.5 } },
  astronaut: { label: 'Astronauts', icon: { rot: 0.785 } },
  ufo: { label: 'Flying saucers', icon: { rot: 0.4 } },
  satellite: { label: 'Satellites', icon: { rot: 0.5 } },
  alien: { label: 'Aliens', icon: { rot: 0.785 } },
  rover: { label: 'Moon buggies', icon: { rot: 0.6 } },
  robot: { label: 'Robots', icon: { rot: 0.6 } },
  spaceDog: { label: 'Space dogs', icon: { rot: 0.9 } },
};

// A six-wheeled moon buggy, about 6 units long (front along +x), standing on +y.
def('rover', (b, rng) => {
  const body = pick(rng, [C.orange, C.red, C.white, C.yellow, C.teal, C.lime]);
  const trim = body === C.white ? C.red : C.white;
  b.box(-2.6, 0.9, -1.3, 2.4, 1.7, 1.3, body);
  b.box(-2.7, 0.75, -1.35, 2.5, 0.95, 1.35, C.greyD);
  b.profile('roverNose', [2.4, 0.9, 3.1, 1.0, 2.9, 1.6, 2.4, 1.7], -1.2, 1.2, body);
  b.box(-1.9, 1.7, -1.0, 0.4, 2.7, 1.0, trim);
  b.box(-1.75, 1.95, -1.02, 0.25, 2.5, 1.02, C.sky);
  b.box(0.6, 1.7, -0.9, 0.75, 2.4, 0.9, C.greyD); // a little windscreen frame
  for (const x of [-1.9, 0, 1.9]) for (const s of [-1, 1]) {
    b.push(new M4().makeTranslation(x, 0.72, s * 1.55).multiply(new M4().makeRotationX(Math.PI / 2)));
    b.cyl(0, 0, -0.35, 0.35, 0.72, C.dark, 14);
    b.cyl(0, 0, s > 0 ? 0.34 : -0.38, s > 0 ? 0.38 : -0.34, 0.36, C.greyL, 10);
    b.pop();
  }
  b.tube([-2.2, 1.7, 0.8], [-2.2, 4.1, 0.8], 0.07, C.greyD, 6);
  b.box(-2.2, 3.4, 0.76, -1.1, 4.1, 0.84, pick(rng, [C.yellow, C.pink, C.blue, C.lime]));
  for (const s of [-1, 1]) b.sph(3.0, 1.3, s * 0.65, 0.22, C.butter, 0.12, 0.22);
  return {};
});

// A friendly little robot, about 5 units tall, waving.
def('robot', (b, rng) => {
  const col = pick(rng, [C.metal, C.sky, C.mint, C.butter, C.rose, C.lilac]);
  const acc = pick(rng, [C.red, C.orange, C.blue, C.teal, C.purple]);
  for (const s of [-1, 1]) { b.box(s * 0.75 - 0.3, 0, -0.35, s * 0.75 + 0.3, 1.3, 0.35, tint(col, -0.25)); b.box(s * 0.75 - 0.42, 0, -0.5, s * 0.75 + 0.42, 0.35, 0.55, acc); }
  b.box(-1.25, 1.2, -0.8, 1.25, 3.0, 0.8, col);
  b.box(-0.7, 1.6, 0.78, 0.7, 2.6, 0.84, C.greyD);
  b.sph(-0.35, 2.3, 0.86, 0.14, C.red); b.sph(0, 2.3, 0.86, 0.14, C.yellow); b.sph(0.35, 2.3, 0.86, 0.14, C.lime);
  b.box(-0.45, 1.8, 0.85, 0.45, 1.95, 0.88, C.sky);
  // arms: one up waving, claws at the ends
  b.tube([1.25, 2.7, 0], [2.1, 3.7, 0], 0.18, C.greyD, 6); b.ring(2.2, 3.85, 0, 0.32, 0.1, acc, 10);
  b.tube([-1.25, 2.7, 0], [-1.9, 1.7, 0.2], 0.18, C.greyD, 6); b.ring(-1.95, 1.55, 0.2, 0.32, 0.1, acc, 10);
  b.box(-0.2, 3.0, -0.2, 0.2, 3.3, 0.2, C.greyD);
  b.box(-1.0, 3.3, -0.75, 1.0, 4.75, 0.75, col);
  for (const s of [-1, 1]) {
    b.tube([s * 1.0, 4.05, 0], [s * 1.3, 4.05, 0], 0.3, acc, 10);
    b.sph(s * 0.42, 4.1, 0.76, 0.27, C.white, 0.27, 0.1); b.sph(s * 0.42, 4.1, 0.84, 0.13, C.ink, 0.13, 0.06);
  }
  b.box(-0.45, 3.6, 0.74, 0.45, 3.72, 0.8, C.ink);
  b.tube([0, 4.75, 0], [0, 5.5, 0], 0.06, C.greyD, 6);
  b.sph(0, 5.6, 0, 0.22, acc);
  return { face: true };
});

// A space dog (front along +x), about 5 long: a furry pup in a little space vest with an air
// tank, floppy ears, a big head with goggles up and an antenna, and a wagging tail.
def('spaceDog', (b, rng) => {
  const fur = pick(rng, [C.tan, '#d9a06a', '#f3e2c4', C.wood, '#c98a5a', C.cream]);
  const suit = pick(rng, [C.orange, C.sky, C.red, C.lime, C.purple]);
  const ear = tint(fur, -0.35);
  // body and legs
  b.sph(0, 1.5, 0, 1.55, fur, 0.85, 0.8, 14, 10);
  for (const [x, s] of [[-0.9, -1], [-0.9, 1], [0.9, -1], [0.9, 1]]) { b.capsule([x, 1.2, s * 0.45], [x, 0.3, s * 0.5], 0.28, fur); b.sph(x + 0.12, 0.22, s * 0.5, 0.32, suit, 0.24, 0.3); }
  // the vest and its air tank
  b.sph(0.1, 1.6, 0, 1.25, suit, 0.92, 0.88, 14, 10);
  b.capsule([-0.7, 2.55, 0], [0.5, 2.55, 0], 0.32, C.greyL);
  b.box(0.75, 1.75, 0.82, 1.15, 2.05, 0.9, C.yellow);
  // tail up and wagging
  b.curve('sdTail', [[-1.4, 1.8, 0], [-2.0, 2.4, 0.2], [-2.1, 3.1, 0.4]], 0.2, fur, 8);
  // head: round with a snout, looking out of the front
  b.inkGroup();
  b.sph(1.75, 2.75, 0, 1.05, fur);
  b.sph(2.6, 2.5, 0, 0.6, tint(fur, 0.15), 0.45, 0.52);
  b.inkGroup(false);
  b.sph(3.12, 2.62, 0, 0.2, C.ink);
  b.capsule([2.85, 2.05, 0.05], [2.95, 1.85, 0.1], 0.13, C.pink);
  for (const s of [-1, 1]) {
    b.sph(2.45, 3.1, s * 0.48, 0.17, C.ink); b.sph(2.57, 3.16, s * 0.53, 0.06, C.white);
    b.push(new M4().makeTranslation(1.55, 3.3, s * 0.85).multiply(new M4().makeRotationX(s * 0.5))).sph(0, -0.45, 0, 0.32, ear, 0.75, 0.2).pop();
  }
  // space goggles pushed up, and an antenna with a light
  b.tube([1.6, 3.7, -0.8], [1.6, 3.7, 0.8], 0.14, C.greyD, 8);
  for (const z of [-0.4, 0.4]) { b.ring(1.95, 3.65, z, 0.27, 0.08, C.greyD, 10); b.sph(2.0, 3.65, z, 0.21, C.sky, 0.08, 0.21); }
  b.tube([1.4, 3.75, 0], [1.1, 4.7, 0], 0.06, C.greyD, 6);
  b.sph(1.08, 4.82, 0, 0.24, C.red);
  // a collar with a star tag
  b.ring(2.15, 2.0, 0, 0.75, 0.14, pick(rng, [C.yellow, C.metal]), 16); b.parts[b.parts.length - 1].m.multiply(new M4().makeRotationY(Math.PI / 2)).multiply(new M4().makeRotationX(0.5));
  return {};
});

// A cartoon rocket, about 10 units from flame tip to nose, standing on +y.
def('rocket', (b, rng) => {
  const body = pick(rng, [C.white, C.cream, C.greyL, C.white]);
  const acc = pick(rng, [C.red, C.orange, C.blue, C.teal, C.purple, C.pink, C.green]);
  b.lathe('rocketBody', [0.9, 0, 1.25, 0.2, 1.45, 1.4, 1.5, 3.6, 1.35, 5.2, 1.0, 6.2, 0.01, 6.2], body, 18);
  b.lathe('rocketNose', [1.0, 6.2, 0.82, 7.0, 0.45, 7.7, 0.01, 8.05], acc, 18);
  b.cyl(0, 0, 1.6, 2.15, 1.52, acc, 18);
  b.ring(0, 4.0, 1.38, 0.62, 0.17, C.greyD, 16);
  b.sph(0, 4.0, 1.3, 0.5, C.sky, 0.5, 0.25);
  for (let i = 0; i < 3; i++) {
    b.at(0, 0, 0, i * TAU / 3 + 0.5);
    b.profile('rocketFin', [1.2, 0.2, 2.55, -0.9, 2.6, 0.5, 1.4, 2.6], -0.16, 0.16, acc);
    b.pop();
  }
  b.cone(0, 0, -0.55, 0.05, 0.95, 0.7, C.greyD, 14);
  b.cone(0, 0, -2.0, -0.5, 0.42, 0.95, C.yellow, 12);
  b.cone(0, 0, -3.3, -0.5, 0.1, 0.72, C.orange, 12);
  return {};
});

// A floating astronaut: a little critter in a space suit, about 5 units tall.
def('astronaut', (b, rng) => {
  const suit = pick(rng, [C.white, C.white, C.cream, C.greyL]);
  const trim = pick(rng, [C.orange, C.red, C.blue, C.teal, C.pink, C.yellow]);
  const fur = pick(rng, [C.peach, C.tan, '#c9a27a', '#f3e2c4', C.greyL, '#e8b48a']);
  // legs and boots
  for (const s of [-1, 1]) {
    b.capsule([s * 0.45, 0.6, 0], [s * 0.6, 1.5, 0.1], 0.38, suit);
    b.sph(s * 0.45, 0.42, 0.12, 0.42, trim, 0.32, 0.5);
  }
  b.capsule([0, 1.6, 0], [0, 2.55, 0], 0.85, suit);
  b.box(-0.45, 1.8, 0.7, 0.45, 2.5, 0.92, C.greyL);
  b.sph(-0.2, 2.25, 0.93, 0.1, C.red); b.sph(0.12, 2.25, 0.93, 0.1, C.yellow); b.sph(0.02, 2.0, 0.93, 0.1, C.lime);
  b.box(-0.75, 1.55, -1.3, 0.75, 2.9, -0.65, trim); // backpack
  // arms: one waving
  b.capsule([-0.85, 2.6, 0], [-1.7, 3.3, 0.2], 0.3, suit);
  b.sph(-1.82, 3.45, 0.22, 0.34, trim);
  b.capsule([0.85, 2.5, 0], [1.6, 1.9, 0.35], 0.3, suit);
  b.sph(1.72, 1.8, 0.4, 0.34, trim);
  // helmet with the face showing through the visor, and ears on top
  b.inkGroup();
  b.sph(0, 3.95, 0, 1.25, suit, 1.25, 1.2);
  b.inkGroup(false);
  b.patch(0, 3.95, 0, 1.25, [0, -0.05, 1], 0.86, fur, 18);
  b.ring(0, 3.9, 0.92, 0.88, 0.1, trim, 18);
  b.sph(-0.32, 4.05, 1.12, 0.13, C.ink); b.sph(0.32, 4.05, 1.12, 0.13, C.ink);
  b.sph(-0.27, 4.1, 1.2, 0.04, C.white); b.sph(0.37, 4.1, 1.2, 0.04, C.white);
  b.sph(-0.58, 3.78, 1.0, 0.13, C.rose, 0.13, 0.06); b.sph(0.58, 3.78, 1.0, 0.13, C.rose, 0.13, 0.06);
  b.arc(0, 3.78, 1.15, 0.2, 0.05, C.ink, 2.2);
  for (const s of [-1, 1]) b.sph(s * 0.72, 5.0, 0, 0.32, suit, 0.32, 0.36);
  b.tube([0.6, 4.9, -0.4], [0.9, 5.8, -0.5], 0.06, C.greyD, 6);
  b.sph(0.92, 5.85, -0.5, 0.16, trim);
  return { face: true };
});

// A flying saucer, about 8 units across.
def('ufo', (b, rng) => {
  const hull = pick(rng, [C.metal, C.greyL, C.mint, C.rose, C.lilac, C.butter]);
  const dome = pick(rng, [C.glass, C.mint, '#d6f7c8', C.sky]);
  b.lathe('ufoHull', [0.01, -0.7, 1.8, -0.75, 3.7, -0.05, 4.0, 0.25, 3.7, 0.55, 2.3, 0.95, 0.01, 1.0], hull, 28);
  b.cyl(0, 0, -1.05, -0.65, 1.1, tint(hull, -0.25), 18);
  b.cyl(0, 0, -1.2, -1.0, 0.7, C.yellow, 14);
  b.sph(0, 0.9, 0, 2.0, dome, 2.0, 1.5);
  const lights = [C.yellow, C.red, C.lime, C.sky, C.pink, C.orange];
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; b.sph(Math.cos(a) * 3.55, 0.3, Math.sin(a) * 3.55, 0.3, lights[i % lights.length]); }
  b.tube([0, 2.3, 0], [0, 3.2, 0], 0.08, C.greyD, 6);
  b.sph(0, 3.3, 0, 0.25, C.red);
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.3; b.tube([Math.cos(a) * 1.4, -0.6, Math.sin(a) * 1.4], [Math.cos(a) * 2.4, -1.6, Math.sin(a) * 2.4], 0.12, C.greyD, 6); b.sph(Math.cos(a) * 2.45, -1.65, Math.sin(a) * 2.45, 0.28, C.greyD, 0.28, 0.12); }
  return {};
});

// A satellite with two solar panels, about 9 units across.
def('satellite', (b, rng) => {
  const body = pick(rng, [SPACE.foil, SPACE.foil, C.white, C.orange]);
  const pan = pick(rng, [SPACE.panel, SPACE.panel, C.teal, C.navy]);
  b.box(-1.1, -1.3, -1.1, 1.1, 1.3, 1.1, body);
  b.box(-1.15, -0.4, -1.15, 1.15, 0.4, 1.15, tint(body, -0.18));
  for (const s of [-1, 1]) {
    b.tube([s * 1.1, 0, 0], [s * 1.7, 0, 0], 0.12, C.greyD, 6);
    b.box(s * 1.7, -1.05, -0.08, s * 5.4, 1.05, 0.08, C.greyL);
    b.box(s * 1.8, -0.95, -0.1, s * 5.3, 0.95, 0.1, pan);
    for (let i = 1; i < 4; i++) { const x = s * (1.8 + i * 0.875); b.box(x - 0.05, -0.95, -0.12, x + 0.05, 0.95, 0.12, C.sky); }
    b.box(s * 1.8, -0.04, -0.12, s * 5.3, 0.04, 0.12, C.sky);
  }
  b.tube([0, 1.3, 0], [0, 1.6, 0], 0.15, C.greyD, 6);
  b.push(new M4().makeTranslation(0, 1.55, 0));
  b.lathe('satDish', [0.12, 0, 1.25, 0.75, 1.15, 0.9, 0.01, 0.22], C.white, 18);
  b.pop();
  b.tube([0, 1.8, 0], [0, 2.7, 0], 0.07, C.greyD, 6);
  b.sph(0, 2.75, 0, 0.18, C.red);
  b.tube([0, -1.3, 0], [0.4, -2.6, 0.3], 0.06, C.greyD, 6);
  return {};
});

// A little alien, about 4 units tall, waving.
def('alien', (b, rng) => {
  const skin = pick(rng, [C.lime, C.green, C.pink, C.orange, C.teal, C.yellow]);
  const one = rng() < 0.45;
  for (const s of [-1, 1]) { b.capsule([s * 0.5, 0.25, 0], [s * 0.45, 0.9, 0], 0.26, skin); b.sph(s * 0.55, 0.15, 0.15, 0.34, tint(skin, -0.3), 0.2, 0.42); }
  b.inkGroup();
  b.sph(0, 1.75, 0, 1.05, skin, 1.0, 1.15);
  b.sph(0, 2.75, 0, 0.95, skin, 1.0, 0.85);
  b.inkGroup(false);
  b.sph(0, 1.55, 0.72, 0.55, tint(skin, 0.4), 0.55, 0.6, 12, 8);
  if (one) {
    b.sph(0, 2.85, 0.75, 0.45, C.white); b.sph(0, 2.85, 1.12, 0.22, C.ink); b.sph(0.08, 2.95, 1.3, 0.07, C.white);
  } else {
    for (const s of [-1, 1]) { b.sph(s * 0.36, 2.85, 0.78, 0.3, C.white); b.sph(s * 0.36, 2.85, 1.02, 0.15, C.ink); b.sph(s * 0.36 + 0.05, 2.92, 1.14, 0.05, C.white); }
  }
  b.arc(0, 2.4, 0.86, 0.3, 0.06, C.ink, 2.4);
  for (const s of [-1, 1]) { b.tube([s * 0.35, 3.5, 0], [s * 0.75, 4.35, 0], 0.07, tint(skin, -0.3), 6); b.sph(s * 0.78, 4.45, 0, 0.2, pick(rng, [C.yellow, C.pink, C.red, C.sky])); }
  b.capsule([0.9, 1.9, 0], [1.55, 2.6, 0.2], 0.22, skin);
  b.sph(1.62, 2.72, 0.22, 0.25, skin);
  b.capsule([-0.9, 1.8, 0], [-1.3, 1.2, 0.3], 0.22, skin);
  return { face: true };
});

// ================================================================= scenery
// A sun (o.r), often with a smiling face on its front (+z) and a burst of rays behind.
def('sun', (b, rng, o) => {
  const r = o.r || 14;
  const [col, ray] = o.cols || pick(rng, [[C.yellow, C.orange], [C.orange, C.yellow], ['#ffd76a', '#ff9d5c'], ['#ffe9a3', '#ffc861']]);
  b.ball(0, 0, 0, r, col, 40, 26);
  b.shape('sunRays' + (o.pts || 14), starPts(o.pts || 14, 0.78), 0, 0, r * 1.42, r * 1.42, -0.3, 0.3, ray);
  if (o.face !== false) {
    const ey = r * 0.18, ex = r * 0.32, fz = r * 0.93;
    for (const s of [-1, 1]) {
      b.sph(s * ex, ey, fz, r * 0.09, C.ink, r * 0.09, r * 0.12);
      b.sph(s * ex + r * 0.03, ey + r * 0.04, fz + r * 0.07, r * 0.03, C.white);
      b.sph(s * r * 0.52, -r * 0.12, r * 0.82, r * 0.12, C.rose, r * 0.12, r * 0.06);
    }
    b.arc(0, -r * 0.12, fz + r * 0.02, r * 0.28, r * 0.04, C.ink, 2.3);
  }
  return {};
});

// A planet (o.r, o.kind): rocky, gas, ringed, ice, lava, candy, moon.
def('planet', (b, rng, o) => {
  const r = o.r || 6, kind = o.kind || pick(rng, ['rocky', 'gas', 'ringed', 'ice', 'lava', 'candy', 'moon']);
  const seg = r > 12 ? 40 : r > 6 ? 28 : 18;
  if (kind === 'gas' || kind === 'ringed' || kind === 'candy') {
    const [c1, c2, c3] = kind === 'candy' ? [C.pink, C.white, C.rose] : pick(rng, [[C.orange, C.cream, C.tan], [C.tan, C.wood, C.cream], [C.teal, C.mint, C.sky], [C.purple, C.lilac, C.pink], [C.butter, C.orange, C.cream], [C.sky, C.blue, C.white]]);
    b.ball(0, 0, 0, r, c1, seg, Math.round(seg * 0.65));
    const nb = 3 + Math.floor(rng() * 3);
    for (let i = 0; i < nb; i++) { const t = 0.35 + (i + rr(rng, 0, 0.6)) * (Math.PI - 0.7) / nb; band(b, 0, 0, 0, r, t, t + rr(rng, 0.12, 0.28), i % 2 ? c3 : c2, seg); }
    if (rng() < 0.4) b.patch(0, 0, 0, r, [rr(rng, -0.6, 0.6), -0.2, 1], 0.22, tint(c1, -0.2), 14);
    if (kind === 'ringed') {
      const tx = rr(rng, -0.35, 0.35), tz = rr(rng, 0.15, 0.4) * (rng() < 0.5 ? -1 : 1);
      washer(b, 0, 0, 0, r * 1.3, r * 1.75, r * 0.04, pick(rng, [C.butter, C.cream, C.lilac, C.mint]), tx, tz);
      washer(b, 0, 0, 0, r * 1.8, r * 2.1, r * 0.035, pick(rng, [C.tan, C.rose, C.sky]), tx, tz);
    }
  } else {
    const [base, spot] = {
      rocky: pick(rng, [[C.tan, C.wood], [C.peach, C.brown], ['#c9a98a', '#9a7656'], [C.rose, '#c78a8a']]),
      ice: [SPACE.ice, C.white], lava: [SPACE.lava, C.orange], moon: [C.greyL, C.grey],
      jungle: pick(rng, [[C.lime, C.green], ['#7fd36a', C.teal], [C.mint, C.leafD]]),
    }[kind] || [C.greyL, C.grey];
    b.ball(0, 0, 0, r, base, seg, Math.round(seg * 0.65));
    const n = kind === 'lava' ? 7 : 5 + Math.floor(rng() * 4);
    for (let i = 0; i < n; i++) {
      const d = dirOf(rng), a = rr(rng, 0.12, kind === 'ice' ? 0.42 : 0.3);
      b.patch(0, 0, 0, r, d, a, kind === 'ice' && i % 2 ? C.sky : spot, 12);
    }
  }
  return {};
});

// A lumpy space rock (o.r).
def('asteroid', (b, rng, o) => {
  const r = o.r || 1.5, col = o.col || pick(rng, [SPACE.rock, C.grey, C.tan, '#b9a58f', '#9c94a8']);
  const R = [r * rr(rng, 0.85, 1.2), r * rr(rng, 0.7, 1.0), r * rr(rng, 0.85, 1.15)];
  b.inkGroup();
  b.sph(0, 0, 0, R[0], col, R[1], R[2], 10, 8);
  b.sph(R[0] * 0.45, R[1] * 0.3, 0, r * 0.6, col, r * 0.5, r * 0.55, 8, 6);
  b.inkGroup(false);
  for (let i = 0; i < 2 + Math.floor(rng() * 2); i++) b.patch(0, 0, 0, R, dirOf(rng), rr(rng, 0.2, 0.35), tint(col, -0.2), 10);
  return {};
});

// A comet: an icy head with a long tail streaming along -x.
def('comet', (b, rng, o) => {
  const r = o.r || 2.2, L = r * rr(rng, 8, 12);
  b.sph(0, 0, 0, r, C.white, r, r, 14, 10);
  b.patch(0, 0, 0, r, [1, 0.3, 0.4], 0.5, C.sky, 12);
  b.glow();
  b.tube([0, 0, 0], [-L, 0, 0], r * 1.05, '#bfe9ff', 12, r * 0.12);
  b.tube([0, r * 0.3, 0], [-L * 0.8, r * 1.4, 0], r * 0.55, C.white, 10, r * 0.06);
  b.tube([0, -r * 0.25, 0], [-L * 0.65, -r * 1.2, 0.2], r * 0.45, '#d9c9ff', 10, r * 0.05);
  b.glow(false);
  return {};
});

// A soft nebula cloud: puffs with no outline (o.r, o.cols).
def('nebula', (b, rng, o) => {
  const r = o.r || 14, cols = o.cols || pick(rng, [[C.pink, C.rose], [C.lilac, C.purple], [C.mint, C.teal], ['#ffc2e2', C.lilac], [C.sky, C.lilac]]);
  b.glow();
  const n = 6 + Math.floor(rng() * 6);
  for (let i = 0; i < n; i++) {
    const a = rng() * TAU, d = rr(rng, 0, r * 0.75), s = rr(rng, 0.35, 0.7) * r;
    b.sph(Math.cos(a) * d, rr(rng, -0.2, 0.2) * r, Math.sin(a) * d, s, cols[i % cols.length], s * 0.55, s, 12, 8);
  }
  b.glow(false);
  return {};
});

// Tiny glowing star dot.
def('starDot', (b, rng, o) => {
  const r = o.r || 0.6;
  b.glow();
  b.sph(0, 0, 0, r, o.col || pick(rng, [C.white, C.white, C.butter, '#cfe9ff', '#ffd6ec']), r, r, 6, 4);
  b.glow(false);
  return {};
});

// A twinkly star shape (faces +z): 4 or 5 points.
def('sparkle', (b, rng, o) => {
  const r = o.r || 2, n = o.n || (rng() < 0.6 ? 4 : 5);
  const col = o.col || pick(rng, [C.yellow, C.white, C.butter, '#ffd6ec', '#cfe9ff']);
  b.shape(`spark${n}`, starPts(n, n === 4 ? 0.32 : 0.45), 0, 0, r, r, -0.2, 0.2, col);
  return {};
});

// A space station: a turning ring on spokes round a hub (no solar panels: satellites have those).
def('station', (b, rng) => {
  const col = pick(rng, [C.greyL, C.white, C.cream]), acc = pick(rng, [C.red, C.orange, C.teal, C.blue]);
  b.ringFlat(0, 0, 0, 12, 1.7, col, 40);
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; b.tube([Math.cos(a) * 2.2, 0, Math.sin(a) * 2.2], [Math.cos(a) * 10.6, 0, Math.sin(a) * 10.6], 0.45, C.grey, 6); }
  b.cyl(0, 0, -3.5, 3.5, 2.4, col, 18);
  b.cyl(0, 0, -0.6, 0.6, 2.5, acc, 18);
  b.cone(0, 0, 3.5, 6.0, 1.6, 0.7, C.grey, 12);
  b.tube([0, 6, 0], [0, 8.5, 0], 0.15, C.greyD, 6);
  b.sph(0, 8.7, 0, 0.4, C.red);
  b.cone(0, 0, -6.0, -3.5, 0.7, 1.6, C.grey, 12);
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; b.sph(Math.cos(a) * 12, 1.45, Math.sin(a) * 12, 0.45, i % 4 ? C.butter : acc, 0.45, 0.25); }
  return {};
});

// A chunky cargo freighter (front along +x) with stacked containers.
def('freighter', (b, rng) => {
  const hull = pick(rng, [C.orange, C.greyL, C.teal, C.butter, C.rose]);
  b.box(-7, -1.3, -2.2, 5, 1.3, 2.2, hull);
  b.profile('frNose', [5, -1.3, 8.2, -0.6, 8.2, 0.6, 5, 1.3], -1.9, 1.9, hull);
  b.profile('frCab', [5.4, 1.3, 7.6, 0.75, 7.6, 1.0, 5.6, 2.2, 5.0, 2.2], -1.2, 1.2, C.sky);
  const cc = [C.red, C.blue, C.green, C.yellow, C.purple, C.orange];
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b.box(-6.5 + i * 2.8, 1.3, s > 0 ? 0.1 : -2.0, -4.0 + i * 2.8, 2.9, s > 0 ? 2.0 : -0.1, pick(rng, cc));
  for (const s of [-1, 1]) {
    b.tube([-7, 0, s * 1.3], [-8.4, 0, s * 1.3], 0.95, C.greyD, 12);
    b.glow(); b.cyl(-8.6, s * 1.3, 0, 0.01, 0.7, '#8fe8ff'); b.glow(false);
  }
  b.box(-3, -1.8, -0.4, 2, -1.3, 0.4, tint(hull, -0.25));
  return {};
});

// A cheerful space bus (front along +x).
def('spaceBus', (b, rng) => {
  const col = pick(rng, [C.yellow, C.lime, C.pink, C.sky]);
  b.capsule([-4, 0, 0], [4, 0, 0], 1.9, col);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) b.box(-3.6 + i * 1.6, 0.15, s * 1.75 - 0.15, -2.6 + i * 1.6, 1.1, s * 1.75 + 0.15, C.sky);
  b.sph(4.6, 0.5, 0, 1.2, C.sky, 1.0, 1.0);
  for (const s of [-1, 1]) b.profile('busWing', [-2, -0.4, 1.5, -0.4, 0, -0.3, -2.8, -0.3], s > 0 ? 1.6 : -3.6, s > 0 ? 3.6 : -1.6, tint(col, -0.25));
  b.tube([-5.0, 0, 0], [-5.9, 0, 0], 1.15, C.greyD, 14);
  b.glow(); b.sph(-5.95, 0, 0, 0.8, '#8fe8ff', 0.3, 0.8); b.glow(false);
  return {};
});

// A blinking space buoy.
def('buoy', (b, rng) => {
  const col = pick(rng, [C.red, C.orange, C.yellow]);
  b.cone(0, 0, -1.6, 0, 0.2, 1.1, C.greyL, 12);
  b.cyl(0, 0, 0, 1.8, 1.1, col, 14);
  b.cyl(0, 0, 0.7, 1.1, 1.15, C.white, 14);
  b.tube([0, 1.8, 0], [0, 3, 0], 0.12, C.greyD, 6);
  b.sph(0, 3.2, 0, 0.45, pick(rng, [C.lime, C.yellow, C.red]));
  return {};
});

// A black hole: a dark ball in a glowing swirl.
def('blackHole', (b, rng, o) => {
  const r = o.r || 7;
  b.ball(0, 0, 0, r, '#160f2b', 28, 18);
  washer(b, 0, 0, 0, r * 1.15, r * 1.8, r * 0.05, C.yellow, 0.25, 0.1);
  washer(b, 0, 0, 0, r * 1.85, r * 2.6, r * 0.04, C.orange, 0.25, 0.1);
  washer(b, 0, 0, 0, r * 2.65, r * 3.1, r * 0.03, C.pink, 0.25, 0.1);
  return {};
});

// A little faraway galaxy (flat swirl).
def('galaxyTiny', (b, rng, o) => {
  const r = o.r || 8, col = pick(rng, [C.lilac, C.pink, C.sky, C.mint]);
  b.cyl(0, 0, -0.2, 0.2, r, tint(col, -0.35), 24);
  for (let i = 0; i < 2; i++) b.arc(0, 0.25, 0, r * 0.6, r * 0.12, col, 3.2, i * Math.PI);
  for (const p of b.parts.slice(-2)) p.m.premultiply(new M4().makeRotationX(-Math.PI / 2));
  b.sph(0, 0.2, 0, r * 0.25, C.butter, r * 0.25, r * 0.15);
  return {};
});

// A tiny café on a big rock, for hungry space travellers.
def('spaceCafe', (b, rng) => {
  b.inkGroup();
  b.sph(0, -3, 0, 7, SPACE.rock, 3.5, 6, 18, 12);
  b.inkGroup(false);
  b.patch(0, -3, 0, [7, 3.5, 6], [0.5, -0.4, 0.7], 0.3, tint(SPACE.rock, -0.2));
  b.box(-3, 0, -2, 3, 3, 2, C.pink);
  b.box(-3.3, 3, -2.3, 3.3, 3.5, 2.3, C.white);
  for (let i = 0; i < 3; i++) b.box(-2.4 + i * 1.8, 1.1, 1.98, -1.4 + i * 1.8, 2.3, 2.05, C.sky);
  b.box(-0.6, 3.5, -0.2, 0.6, 5.2, 0.2, C.greyD);
  b.box(-2.2, 5.2, -0.3, 2.2, 6.6, 0.3, C.yellow);
  b.sph(0, 5.9, 0.35, 0.45, C.red, 0.45, 0.45, 10, 8);
  b.cyl(2.4, 2.6, 0, 1.4, 0.35, C.greyD); b.cyl(2.4, 2.6, 1.4, 1.55, 1.1, C.teal);
  return {};
});

// A signpost stuck in a rock.
def('spaceSign', (b, rng) => {
  b.inkGroup(); b.sph(0, -1.2, 0, 2.6, SPACE.rock, 1.6, 2.4, 12, 8); b.inkGroup(false);
  b.tube([0, -0.5, 0], [0, 5, 0], 0.18, C.woodD, 6);
  for (const [y, a, col] of [[4.2, 0.3, C.yellow], [3.1, -0.4, C.lime]]) {
    b.at(0, y, 0, a);
    b.profile('signArrow', [-0.2, -0.45, 2.6, -0.45, 3.3, 0, 2.6, 0.45, -0.2, 0.45], -0.1, 0.1, col);
    b.pop();
  }
  return {};
});

// Space junk: a loose bolt, a crate or a can.
def('junk', (b, rng) => {
  const k = Math.floor(rng() * 3);
  if (k === 0) { b.box(-0.8, -0.8, -0.8, 0.8, 0.8, 0.8, pick(rng, [C.wood, C.card, C.greyL])); b.box(-0.85, -0.2, -0.85, 0.85, 0.2, 0.85, C.greyD); }
  else if (k === 1) { b.cyl(0, 0, -0.9, 0.9, 0.55, pick(rng, [C.red, C.green, C.blue])); b.cyl(0, 0, 0.9, 1.0, 0.45, C.metal); }
  else { b.cyl(0, 0, -0.2, 0.2, 0.7, C.grey, 6); b.cyl(0, 0, 0.2, 1.6, 0.3, C.greyL, 8); }
  return {};
});

// A flag planted in a moon.
def('moonFlag', (b, rng) => {
  b.tube([0, 0, 0], [0, 4.5, 0], 0.09, C.greyL, 6);
  b.box(0, 3.1, -0.04, 2.4, 4.4, 0.04, pick(rng, [C.red, C.blue, C.yellow, C.pink, C.lime]));
  b.sph(1.2, 3.75, 0.08, 0.35, C.white, 0.35, 0.35, 8, 6);
  return {};
});

// A small moon base dome.
def('moonBase', (b, rng) => {
  b.sph(0, 0, 0, 2.2, C.white, 2.2, 1.6, 16, 10);
  b.box(-0.5, 0, 1.8, 0.5, 1.2, 2.5, C.greyL);
  b.box(-0.35, 0.1, 2.5, 0.35, 1.0, 2.55, C.sky);
  b.tube([1.2, 1.2, 0], [2.6, 3.2, 0], 0.08, C.greyD, 6);
  b.sph(2.6, 3.3, 0, 0.25, C.red);
  return {};
});

// A little yellow space taxi (front along +x).
def('spaceTaxi', (b, rng) => {
  const col = pick(rng, [C.yellow, C.yellow, C.orange, C.lime]);
  b.box(-2.4, -0.6, -1.2, 2.2, 0.6, 1.2, col);
  b.profile('taxiCab', [-1.2, 0.6, 1.2, 0.6, 0.7, 1.5, -0.9, 1.5], -1.0, 1.0, C.sky);
  for (let i = 0; i < 6; i++) b.box(-2.4 + i * 0.8, -0.62, -1.22, -2.0 + i * 0.8, -0.2, 1.22, i % 2 ? C.ink : col);
  b.box(-0.5, 1.5, -0.35, 0.5, 1.9, 0.35, C.white);
  b.glow(); b.sph(-2.5, 0, 0, 0.5, '#8fe8ff', 0.25, 0.7); b.glow(false);
  for (const s of [-1, 1]) b.sph(2.25, 0.1, s * 0.75, 0.25, C.white, 0.12, 0.25);
  return {};
});

// A space fuel station: a round deck with pumps.
def('fuelStation', (b, rng) => {
  b.cyl(0, 0, -1, 0, 9, C.greyL, 28);
  b.cyl(0, 0, 0, 0.3, 9.2, C.red, 28);
  b.cone(0, 0, -4, -1, 2, 6, C.grey, 16);
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * TAU, x = Math.cos(a) * 5, z = Math.sin(a) * 5;
    b.box(x - 0.6, 0.3, z - 0.45, x + 0.6, 2.6, z + 0.45, pick(rng, [C.red, C.yellow, C.blue]));
    b.box(x - 0.45, 1.7, z + 0.44, x + 0.45, 2.3, z + 0.5, C.sky);
  }
  b.box(-2, 0.3, -2, 2, 3, 2, C.white);
  b.box(-2.3, 3, -2.3, 2.3, 3.5, 2.3, C.red);
  b.tube([0, 3.5, 0], [0, 7, 0], 0.18, C.greyD, 6);
  b.box(-2.5, 6.2, -0.2, 2.5, 7.8, 0.2, C.yellow);
  b.sph(0, 7, 0.3, 0.5, C.red, 0.5, 0.5, 10, 8);
  return {};
});

// A ring of glowing gas (lies flat).
def('ringNebula', (b, rng, o) => {
  const r = o.r || 12, cols = pick(rng, [[C.pink, C.orange], [C.teal, C.mint], [C.lilac, C.pink], [C.sky, C.mint]]);
  b.glow();
  b.ringFlat(0, 0, 0, r, r * 0.28, cols[0], 32);
  b.ringFlat(0, 0.6, 0, r * 0.9, r * 0.14, cols[1], 32);
  b.sph(0, 0, 0, r * 0.18, C.white, r * 0.18, r * 0.18, 10, 8);
  b.glow(false);
  return {};
});

// A pulsar: a small bright star sending out two beams.
def('pulsar', (b, rng, o) => {
  const r = o.r || 2.5;
  b.sph(0, 0, 0, r, C.white, r, r, 14, 10);
  b.ring(0, 0, 0, r * 1.4, r * 0.12, C.sky, 24);
  b.glow();
  b.cone(0, 0, r * 0.6, r * 9, r * 0.3, r * 1.4, '#cfe9ff', 12);
  b.cone(0, 0, -r * 9, -r * 0.6, r * 1.4, r * 0.3, '#cfe9ff', 12);
  b.glow(false);
  return {};
});

// A star going bang: a big spiky burst (faces +z).
def('supernova', (b, rng, o) => {
  const r = o.r || 10;
  b.shape('nova1', starPts(16, 0.55), 0, 0, r, r, -0.3, 0.3, C.orange);
  b.shape('nova2', starPts(12, 0.6), 0, 0, r * 0.7, r * 0.7, 0.3, 0.6, C.yellow);
  b.sph(0, 0, 0.6, r * 0.28, C.white, r * 0.28, r * 0.12, 14, 8);
  return {};
});

// A constellation: stars joined by faint lines (faces +z). o.pts: [[x, y], ...].
def('constellation', (b, rng, o) => {
  const pts = o.pts || [[0, 0], [5, 3], [10, 1]];
  b.glow();
  for (let i = 1; i < pts.length; i++) b.tube([pts[i - 1][0], pts[i - 1][1], 0], [pts[i][0], pts[i][1], 0], 0.18, '#9fa6ff', 5);
  for (const [x, y] of pts) b.sph(x, y, 0.2, 0.45, C.white, 0.45, 0.45, 6, 4);
  b.glow(false);
  for (const [x, y] of pts) if (rng() < 0.6) b.shape('spark4', starPts(4, 0.32), x, y, rr(rng, 1.1, 1.8), rr(rng, 1.1, 1.8), 0.3, 0.5, pick(rng, [C.yellow, C.white, C.butter]));
  return {};
});

void Q;
