// Models for the map stages of the Zoom journey (Country, State, County): the scenery of a
// countryside seen closer and closer (fields, farms, villages, roads, ponds, orchards) and
// each stage's things to find. Sizes are in zoom-stage units (0.3 of the building levels');
// a thing to find is about 6 units across, like the galaxy's and the planet's.
import { THREE } from '../gl.js';
import { C, def, rr, pick, tint, TARGET_INFO } from '../kit.js';

const M4 = THREE.Matrix4;
const TAU = Math.PI * 2;

export const MAP_TARGETS = {
  // Country
  cn_heli: { label: 'Helicopters', icon: { rot: 0.6 } },
  cn_tent: { label: 'Tents', icon: { rot: 0.6 } },
  cn_deer: { label: 'Deer', icon: { rot: 0.9 } },
  cn_camper: { label: 'Camper vans', icon: { rot: 0.6 } },
  cn_statue: { label: 'Gold statues', icon: { rot: 0.785 } },
  cn_racecar: { label: 'Racing cars', icon: { rot: 0.6 } },
  cn_chest: { label: 'Treasure chests', icon: { rot: 0.6 } },
  cn_dragon: { label: 'Dragons', icon: { rot: 0.9 } },
  // State
  sa_canoe: { label: 'Canoes', icon: { rot: 0.5 } },
  sa_tractor: { label: 'Tractors', icon: { rot: 0.6 } },
  sa_scarecrow: { label: 'Scarecrows', icon: { rot: 0.785 } },
  sa_turbine: { label: 'Wind turbines', icon: { rot: 0.785 } },
  sa_bear: { label: 'Bears', icon: { rot: 0.9 } },
  sa_fireEngine: { label: 'Fire engines', icon: { rot: 0.6 } },
  sa_blimp: { label: 'Blimps', icon: { rot: 0.5 } },
  sa_bigfoot: { label: 'Bigfoots', icon: { rot: 0.9 } },
  // County
  co_pig: { label: 'Pigs', icon: { rot: 0.9 } },
  co_horse: { label: 'Horses', icon: { rot: 0.9 } },
  co_duck: { label: 'Ducks', icon: { rot: 0.9 } },
  co_beehive: { label: 'Beehives', icon: { rot: 0.6 } },
  co_pumpkin: { label: 'Pumpkins', icon: { rot: 0.6 } },
  co_goat: { label: 'Goats', icon: { rot: 0.9 } },
  co_owl: { label: 'Owls', icon: { rot: 0.785 } },
  co_fox: { label: 'Foxes', icon: { rot: 0.9 } },
};
Object.assign(TARGET_INFO, MAP_TARGETS);

const BRIGHT = [C.red, C.orange, C.yellow, C.blue, C.purple, C.pink, C.teal, C.lime];
// Two shiny eyes looking out of the front (+z) at height y.
function eyes(b, x, y, z, gap, r = 0.22) {
  for (const s of [-1, 1]) { b.sph(x + s * gap, y, z, r, C.ink); b.sph(x + s * gap + r * 0.3, y + r * 0.35, z + r * 0.6, r * 0.32, C.white); }
}

// ================================================================= Country: things to find
// A helicopter, about 6 long (nose along +x).
def('cn_heli', (b, rng) => {
  const col = pick(rng, [C.red, C.orange, C.yellow, C.blue, C.pink, C.teal]);
  b.sph(0.4, 1.9, 0, 1.6, col, 1.25, 1.2);
  b.sph(1.45, 2.05, 0, 0.75, C.glass, 0.7, 0.8);
  b.tube([-0.8, 2.1, 0], [-3.6, 2.4, 0], 0.32, col, 8, 0.2);
  b.box(-3.8, 2.2, -0.08, -3.3, 3.2, 0.08, col);
  b.cyl(-3.55, 0.16, 2.3, 2.4, 0.55, C.greyD, 10); // tail rotor (side)
  b.cyl(0.3, 0, 3.0, 3.5, 0.18, C.greyD, 8);
  const a = rr(rng, 0, 1);
  for (const k of [0, 1]) b.push(new M4().makeTranslation(0.3, 3.5, 0).multiply(new M4().makeRotationY(a + k * Math.PI / 2))).box(-3.1, -0.06, -0.22, 3.1, 0.06, 0.22, C.dark).pop();
  for (const s of [-1, 1]) {
    b.tube([-0.6, 0.6, s * 0.9], [0.8, 0.6, s * 0.9], 0.12, C.greyD, 6);
    b.tube([-1.4, 0.15, s * 1.0], [1.6, 0.15, s * 1.0], 0.12, C.dark, 6);
    b.tube([0, 0.15, s * 1.0], [0, 0.75, s * 0.8], 0.1, C.dark, 6);
  }
  b.box(-0.5, 1.4, 1.15, 0.6, 2.2, 1.2, C.white);
  return {};
});
// A camping tent with a little flag and an open door, about 5 wide.
def('cn_tent', (b, rng) => {
  const col = pick(rng, [C.orange, C.red, C.lime, C.blue, C.yellow, C.purple]);
  b.profile('cnTent', [-2.4, 0, 2.4, 0, 0, 3.4], -2.6, 2.6, col);
  b.profile('cnTentDoor', [-1.1, 0, 1.1, 0, 0, 2.1], 2.6, 2.66, C.dark);
  b.profile('cnTentFlap', [0.1, 0, 1.3, 0, 0.1, 2.0], 2.62, 2.75, tint(col, 0.35));
  b.tube([0, 3.3, 0], [0, 4.8, 0], 0.07, C.greyD, 5);
  b.box(0.05, 4.2, -0.04, 1.1, 4.75, 0.04, pick(rng, [C.red, C.yellow, C.pink]));
  for (const [x, z] of [[-2.6, 2.8], [2.6, 2.8], [-2.6, -2.8], [2.6, -2.8]]) b.tube([x * 0.9, 0.9, z * 0.92], [x, 0, z], 0.04, C.greyL, 4);
  return {};
});
// A deer with antlers and a white tail (front along +x), about 5 long.
def('cn_deer', (b, rng) => {
  const fur = pick(rng, ['#c98a4b', '#b8743c', '#d79a5a']);
  b.sph(0, 2.1, 0, 1.5, fur, 0.8, 0.75);
  for (const [x, z] of [[-1, -0.4], [-1, 0.4], [1, -0.4], [1, 0.4]]) b.capsule([x, 0.2, z], [x, 1.8, z], 0.2, fur);
  for (const [x, z] of [[-1, -0.4], [-1, 0.4], [1, -0.4], [1, 0.4]]) b.sph(x, 0.15, z, 0.24, C.dark);
  b.capsule([1.1, 2.4, 0], [1.6, 3.4, 0], 0.38, fur);
  b.sph(1.9, 3.7, 0, 0.62, fur, 0.55, 0.55);
  b.sph(2.45, 3.6, 0, 0.28, C.dark);
  for (const s of [-1, 1]) {
    b.sph(1.95, 3.85, s * 0.42, 0.13, C.ink); b.sph(2.02, 3.9, s * 0.48, 0.05, C.white);
    b.sph(1.6, 4.2, s * 0.55, 0.3, fur, 0.14, 0.3);
    b.tube([1.85, 4.2, s * 0.25], [1.75, 5.2, s * 0.6], 0.09, C.woodL, 5);
    b.tube([1.75, 5.2, s * 0.6], [1.55, 5.7, s * 0.9], 0.08, C.woodL, 5);
    b.tube([1.78, 4.9, s * 0.5], [2.25, 5.4, s * 0.65], 0.07, C.woodL, 5);
  }
  for (let i = 0; i < 4; i++) b.patch(0, 2.1, 0, [1.5, 0.8, 0.75], [rr(rng, -0.6, 0.6), 1, rr(rng, -0.6, 0.6)], 0.14, C.cream, 8);
  b.sph(-1.5, 2.4, 0, 0.35, C.white);
  return {};
});
// A camper van with a pop-up roof and a surfboard (front along +x), about 6 long.
def('cn_camper', (b, rng) => {
  const col = pick(rng, [C.teal, C.orange, C.yellow, C.pink, C.sky, C.lime]);
  b.box(-2.8, 0.6, -1.2, 2.6, 2.0, 1.2, col);
  b.box(-2.8, 2.0, -1.2, 2.2, 3.0, 1.2, C.white);
  b.profile('cnCamperNose', [2.2, 2.0, 2.6, 2.0, 2.2, 2.9], -1.2, 1.2, C.white);
  b.box(1.4, 2.1, -1.22, 2.1, 2.8, 1.22, C.glass);
  b.box(2.2, 2.05, -1.0, 2.5, 2.7, 1.0, C.glass);
  b.box(-2.0, 2.2, 1.21, 0.8, 2.8, 1.25, C.glass);
  b.box(-2.6, 3.0, -1.0, 1.8, 3.5, 1.0, pick(rng, [C.red, C.white, C.yellow]));
  b.box(-2.4, 3.55, -0.3, 1.2, 3.7, 0.3, pick(rng, [C.blue, C.pink, C.lime]));
  for (const x of [-1.8, 1.6]) for (const s of [-1, 1]) { b.cyl(x, s * 1.2, 0, 0, 0.62, C.dark, 12); b.push(new M4().makeTranslation(x, 0.62, s * 1.15).multiply(new M4().makeRotationX(Math.PI / 2))).cyl(0, 0, -0.18, 0.18, 0.6, C.dark, 12).cyl(0, 0, -0.2, 0.2, 0.26, C.greyL, 8).pop(); }
  b.sph(2.62, 1.2, -0.75, 0.22, C.yellow); b.sph(2.62, 1.2, 0.75, 0.22, C.yellow);
  b.box(2.6, 0.5, -1.1, 2.75, 0.75, 1.1, C.greyL);
  b.box(-0.8, 1.1, 1.2, -0.2, 1.3, 1.26, C.white);
  return {};
});
// A shining gold statue of a hero on a plinth, about 6 tall.
def('cn_statue', (b, rng) => {
  const g = '#f2c230', gd = '#d9a514';
  b.box(-1.4, 0, -1.4, 1.4, 1.0, 1.4, pick(rng, [C.greyL, C.cream, C.white]));
  b.box(-1.6, 0, -1.6, 1.6, 0.35, 1.6, C.grey);
  b.box(-0.7, 0.45, 1.38, 0.7, 0.8, 1.44, gd);
  // the hero, drawn big on its plinth
  b.push(new M4().makeTranslation(0, 1.0, 0).multiply(new M4().makeScale(1.45, 1.45, 1.45)).multiply(new M4().makeTranslation(0, -1.4, 0)));
  b.capsule([-0.3, 1.5, 0], [-0.3, 2.9, 0], 0.26, g); b.capsule([0.3, 1.5, 0], [0.3, 2.9, 0], 0.26, g);
  b.sph(0, 3.5, 0, 0.75, g, 0.95, 0.6);
  b.sph(0, 4.85, 0, 0.55, g);
  b.capsule([-0.6, 4.1, 0], [-1.1, 3.1, 0.2], 0.2, g);
  b.capsule([0.6, 4.1, 0], [1.0, 5.4, 0.1], 0.2, g);
  b.tube([1.0, 5.4, 0.1], [1.05, 6.4, 0.1], 0.09, gd, 6); b.cone(1.05, 0.1, 6.4, 7.0, 0.3, 0.02, gd, 7); // a torch with a flame
  b.sph(1.05, 6.7, 0.1, 0.28, C.orange);
  b.cone(0, 0, 5.3, 5.8, 0.5, 0.15, gd, 7);
  b.box(-0.75, 1.4, -0.35, 0.75, 1.55, 0.35, gd);
  b.pop();
  b.glow(); for (const [x, y] of [[-1.6, 7.0], [2.0, 5.6], [-1.3, 3.0]]) b.sph(x, y, 0.8, 0.16, C.white); b.glow(false);
  return {};
});
// A racing car with a big number and a wing (front along +x), about 6 long.
def('cn_racecar', (b, rng) => {
  const col = pick(rng, [C.red, C.blue, C.yellow, C.green, C.orange, C.pink]), alt = col === C.white ? C.red : C.white;
  b.profile('cnRace', [-2.8, 0.4, 2.9, 0.4, 3.0, 0.7, 1.0, 1.2, -1.4, 1.5, -2.8, 1.3], -0.7, 0.7, col);
  b.box(-2.0, 0.45, -1.0, 0.6, 0.95, 1.0, col);
  b.sph(-0.8, 1.45, 0, 0.42, pick(rng, [C.white, C.yellow, C.sky]));
  b.box(-0.55, 1.3, -0.25, -0.35, 1.55, 0.25, C.dark);
  b.box(-3.2, 1.5, -1.3, -2.4, 1.75, 1.3, alt);
  for (const s of [-1, 1]) b.box(-2.9, 0.6, s * 1.25, -2.6, 1.6, s * 1.3, alt);
  b.box(2.6, 0.3, -1.25, 3.1, 0.45, 1.25, alt);
  for (const x of [-2.0, 1.9]) for (const s of [-1, 1]) b.push(new M4().makeTranslation(x, 0.6, s * 1.15).multiply(new M4().makeRotationX(Math.PI / 2))).cyl(0, 0, -0.32, 0.32, 0.6, C.dark, 12).cyl(0, 0, -0.34, 0.34, 0.22, C.greyL, 8).pop();
  b.cyl(-0.3, 0, 1.0, 1.02, 0.55, C.white, 14).cyl(-0.3, 0, 1.0, 1.04, 0.34, alt === C.white ? C.dark : C.white, 12);
  for (const s of [-1, 1]) b.box(-1.4, 0.6, s * 1.0, 0.2, 0.9, s * 1.03, C.white);
  return {};
});
// An open treasure chest full of gold coins and a gem, about 4 wide.
def('cn_chest', (b, rng) => {
  const wood = pick(rng, [C.woodD, C.brown, '#b0703a']);
  b.box(-1.8, 0, -1.1, 1.8, 1.6, 1.1, wood);
  for (const x of [-1.5, 1.5]) b.box(x - 0.15, -0.02, -1.13, x + 0.15, 1.62, 1.13, '#e0b234');
  b.box(-1.83, 0.7, -1.13, 1.83, 0.9, 1.13, '#e0b234');
  b.box(-0.25, 1.0, 1.1, 0.25, 1.45, 1.2, '#f2c230');
  b.push(new M4().makeTranslation(0, 1.6, -1.1).multiply(new M4().makeRotationX(-1.15)));
  b.profile('cnChestLid', [-1.1, 0, 1.1, 0, 1.0, 0.5, 0.55, 0.9, 0, 1.05, -0.55, 0.9, -1.0, 0.5], -1.8, 1.8, wood);
  b.pop();
  for (let i = 0; i < 14; i++) b.cyl(rr(rng, -1.4, 1.4), rr(rng, -0.7, 0.7), 1.55 + rr(rng, 0, 0.5), 1.68 + rr(rng, 0, 0.5), 0.3, '#f8d34a', 8);
  b.sph(rr(rng, -0.6, 0.6), 2.1, 0.2, 0.38, pick(rng, [C.red, C.teal, C.purple]), 0.45, 0.38);
  return {};
});
// A friendly little dragon with wings and a puff of smoke (front along +x), about 6 long.
def('cn_dragon', (b, rng) => {
  const col = pick(rng, [C.green, C.purple, C.red, C.teal, C.orange]), belly = C.butter;
  b.sph(0, 2.0, 0, 1.6, col, 1.3, 1.15);
  b.sph(0.3, 1.8, 0, 1.2, belly, 1.0, 1.0);
  b.capsule([1.1, 2.6, 0], [1.8, 3.9, 0], 0.55, col);
  b.sph(2.3, 4.3, 0, 0.95, col, 0.85, 0.85);
  b.sph(3.05, 4.1, 0, 0.55, col, 0.45, 0.6);
  for (const s of [-1, 1]) { b.sph(2.6, 4.6, s * 0.45, 0.24, C.white); b.sph(2.75, 4.62, s * 0.5, 0.12, C.ink); b.cone(2.0, s * 0.45, 4.9, 5.6, 0.2, 0.03, C.butter, 6); b.sph(3.5, 4.15, s * 0.25, 0.08, C.ink); }
  for (const s of [-1, 1]) for (const x of [-0.8, 0.8]) b.capsule([x, 0.9, s * 0.8], [x, 0.2, s * 0.9], 0.32, col);
  b.curve('cnDragonTail', [[-1.4, 1.7, 0], [-2.6, 1.2, 0.3], [-3.4, 1.5, 0], [-3.8, 2.3, -0.2]], 0.3, col, 12);
  b.cone(-3.85, -0.2, 2.2, 2.9, 0.4, 0.02, belly, 6);
  for (const s of [-1, 1]) {
    b.push(new M4().makeTranslation(-0.2, 2.9, s * 0.75).multiply(new M4().makeRotationX(s * -0.95)));
    b.profile('cnBatWing', [0.6, 0, 1.2, 1.4, 0.9, 3.4, 0.2, 2.6, -0.5, 3.1, -1.0, 2.2, -1.8, 2.5, -1.6, 1.3, -0.6, 0.2], -0.06, 0.06, tint(col, 0.35));
    for (const [x, y] of [[0.9, 3.4], [-0.5, 3.1], [-1.8, 2.5]]) b.tube([0.2, 0.2, 0], [x, y, 0], 0.09, tint(col, -0.2), 5);
    b.pop();
  }
  for (let i = 0; i < 4; i++) b.cone(-0.6 + i * 0.6, 0, 3.0 + Math.sin(i) * 0.2, 3.6, 0.25, 0.02, C.butter, 5);
  b.glow(); b.sph(3.9, 4.5, 0, 0.32, C.greyL); b.sph(4.4, 4.8, 0, 0.24, C.greyL); b.glow(false);
  return {};
});

// ================================================================= State: things to find
// A canoe with a paddle and a paddler's life jacket (along x), about 6 long.
def('sa_canoe', (b, rng) => {
  const col = pick(rng, [C.red, C.orange, C.yellow, C.green, C.blue]);
  b.sph(0, 0.55, 0, 3.0, col, 0.7, 0.85, 20, 10);
  b.sph(0, 0.95, 0, 2.5, C.woodD, 0.32, 0.62, 18, 8);
  for (const x of [-1.2, 1.2]) b.box(x - 0.15, 0.9, -0.65, x + 0.15, 1.05, 0.65, C.woodL);
  b.tube([0.4, 2.0, -1.4], [-0.4, 0.4, 1.3], 0.07, C.woodD, 5);
  b.sph(-0.42, 0.42, 1.32, 0.3, C.woodD, 0.08, 0.35);
  b.box(0.0, 1.0, -0.4, 0.8, 1.9, 0.4, pick(rng, [C.orange, C.yellow]));
  b.sph(0.4, 2.35, 0, 0.45, C.tan);
  b.sph(0.4, 2.65, 0, 0.42, pick(rng, [C.red, C.blue, C.lime]), 0.25, 0.42);
  return {};
});
// A tractor with big back wheels (front along +x), about 5 long.
def('sa_tractor', (b, rng) => {
  const col = pick(rng, [C.red, C.green, C.blue, C.orange]);
  b.box(-0.3, 1.0, -0.8, 2.3, 2.0, 0.8, col);
  b.box(-1.6, 1.0, -0.9, -0.2, 2.2, 0.9, col);
  b.box(-1.5, 2.2, -0.85, -0.3, 3.6, 0.85, C.glass);
  b.box(-1.7, 3.6, -1.0, -0.1, 3.8, 1.0, col);
  b.cyl(1.6, 0.35, 2.0, 2.9, 0.12, C.greyD, 6);
  b.box(2.2, 1.1, -0.6, 2.4, 1.8, 0.6, C.greyL);
  for (const s of [-1, 1]) {
    b.push(new M4().makeTranslation(-1.0, 1.2, s * 1.0).multiply(new M4().makeRotationX(Math.PI / 2))).cyl(0, 0, -0.35, 0.35, 1.2, C.dark, 14).cyl(0, 0, -0.38, 0.38, 0.55, C.yellow, 10).pop();
    b.push(new M4().makeTranslation(1.6, 0.6, s * 0.85).multiply(new M4().makeRotationX(Math.PI / 2))).cyl(0, 0, -0.25, 0.25, 0.6, C.dark, 12).cyl(0, 0, -0.27, 0.27, 0.28, C.yellow, 8).pop();
  }
  return {};
});
// A scarecrow in a patched shirt and straw hat, about 5.5 tall.
def('sa_scarecrow', (b, rng) => {
  const shirt = pick(rng, [C.red, C.blue, C.purple, C.orange]);
  b.tube([0, 0, 0], [0, 4.6, 0], 0.12, C.woodD, 5);
  b.tube([-2.0, 3.4, 0], [2.0, 3.4, 0], 0.1, C.woodD, 5);
  b.box(-0.8, 2.0, -0.45, 0.8, 3.7, 0.45, shirt);
  b.box(-2.0, 3.15, -0.3, 2.0, 3.65, 0.3, shirt);
  b.box(-0.3, 2.6, 0.44, 0.15, 3.0, 0.5, C.butter);
  b.box(-0.7, 1.1, -0.35, 0.7, 2.05, 0.35, C.blue);
  for (const x of [-2.2, 2.2]) b.cone(x, 0, 3.2, 3.6, 0.3, 0.1, C.yellow, 6);
  b.sph(0, 4.3, 0, 0.62, C.tan);
  b.sph(-0.22, 4.4, 0.55, 0.09, C.ink); b.sph(0.22, 4.4, 0.55, 0.09, C.ink);
  b.arc(0, 4.15, 0.56, 0.22, 0.04, C.ink, 2.2);
  b.cyl(0, 0, 4.7, 4.78, 1.0, C.yellow, 12); b.cone(0, 0, 4.78, 5.5, 0.55, 0.35, C.yellow, 10);
  b.ringFlat(0, 4.85, 0, 0.57, 0.06, C.red, 10);
  b.sph(1.1, 4.7, 0.3, 0.2, C.dark, 0.14, 0.12); // a crow friend on the arm
  return {};
});
// A white wind turbine with three blades, about 7 tall.
def('sa_turbine', (b, rng) => {
  b.cone(0, 0, 0, 5.6, 0.32, 0.14, C.white, 10);
  b.box(-0.35, 5.45, -0.3, 0.55, 5.95, 0.3, C.white);
  b.sph(0, 5.7, 0.42, 0.25, pick(rng, [C.red, C.white, C.blue]));
  const a = rr(rng, 0, TAU);
  b.push(new M4().makeTranslation(0, 5.7, 0.5));
  for (let i = 0; i < 3; i++) b.push(new M4().makeRotationZ(a + i * TAU / 3)).profile('saBlade', [-0.12, 0, 0.12, 0, 0.18, 0.5, 0.05, 2.9, -0.05, 2.9], -0.05, 0.05, C.white).box(-0.06, 2.3, -0.06, 0.06, 2.9, 0.06, C.red).pop();
  b.pop();
  b.box(-0.4, 0, 0.25, 0.4, 0.7, 0.32, C.greyL);
  return {};
});
// A cuddly brown bear on all fours (front along +x), about 5 long.
def('sa_bear', (b, rng) => {
  const fur = pick(rng, ['#8b5a33', '#9a6438', '#6e4528']);
  b.sph(0, 1.8, 0, 1.7, fur, 1.15, 1.05);
  for (const [x, z] of [[-1, -0.6], [-1, 0.6], [1, -0.6], [1, 0.6]]) b.capsule([x, 0.3, z], [x, 1.3, z], 0.42, fur);
  b.sph(1.9, 2.4, 0, 0.95, fur);
  b.sph(2.65, 2.2, 0, 0.45, C.tan, 0.38, 0.42);
  b.sph(3.02, 2.3, 0, 0.16, C.ink);
  for (const s of [-1, 1]) { b.sph(1.95, 3.15, s * 0.6, 0.32, fur); b.sph(2.05, 3.15, s * 0.6, 0.16, C.tan); b.sph(2.55, 2.65, s * 0.38, 0.12, C.ink); b.sph(2.62, 2.7, s * 0.42, 0.04, C.white); }
  b.sph(-1.7, 2.1, 0, 0.3, fur);
  return {};
});
// A fire engine with a ladder and a flashing light (front along +x), about 6 long.
def('sa_fireEngine', (b, rng) => {
  b.box(-2.8, 0.6, -1.0, 1.6, 2.2, 1.0, C.red);
  b.box(1.6, 0.6, -1.0, 2.9, 2.6, 1.0, C.red);
  b.box(2.0, 1.6, -1.02, 2.8, 2.4, 1.02, C.glass);
  b.box(2.85, 1.6, -0.85, 2.92, 2.4, 0.85, C.glass);
  b.box(-2.6, 2.25, -0.35, 1.4, 2.4, -0.25, C.greyL); b.box(-2.6, 2.25, 0.25, 1.4, 2.4, 0.35, C.greyL);
  for (let x = -2.4; x < 1.4; x += 0.45) b.box(x, 2.25, -0.3, x + 0.08, 2.35, 0.3, C.greyL);
  b.box(2.1, 2.6, -0.5, 2.5, 2.85, 0.5, C.blue);
  b.box(-2.8, 1.1, 0.98, 1.4, 1.3, 1.04, C.white);
  b.cyl(-1.0, 1.02, 1.3, 1.32, 0.35, C.yellow, 10);
  for (const x of [-1.9, 2.1]) for (const s of [-1, 1]) b.push(new M4().makeTranslation(x, 0.6, s * 0.95).multiply(new M4().makeRotationX(Math.PI / 2))).cyl(0, 0, -0.2, 0.2, 0.6, C.dark, 12).cyl(0, 0, -0.22, 0.22, 0.25, C.greyL, 8).pop();
  return {};
});
// A blimp with fins and a gondola, about 7 long.
def('sa_blimp', (b, rng) => {
  const col = pick(rng, [C.yellow, C.sky, C.pink, C.lime, C.white]), stripe = pick(rng, [C.red, C.blue, C.purple]);
  b.sph(0, 0, 0, 3.5, col, 1.35, 1.35, 20, 12);
  b.ring(0, 0, 0, 1.37, 0.12, stripe, 18); b.push(new M4().makeRotationY(Math.PI / 2)); b.pop();
  b.push(new M4().makeRotationY(Math.PI / 2)).ring(0, 0, 1.2, 1.25, 0.1, stripe, 16).ring(0, 0, -1.2, 1.25, 0.1, stripe, 16).pop();
  b.box(-0.8, -1.75, -0.35, 0.9, -1.15, 0.35, C.white);
  for (const x of [-0.5, 0, 0.5]) b.box(x - 0.15, -1.6, 0.34, x + 0.15, -1.35, 0.38, C.sky);
  for (const r of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) b.push(new M4().makeTranslation(-3.0, 0, 0).multiply(new M4().makeRotationX(r))).profile('saFin', [0, 0, -1.2, 0, -1.4, 1.4, -0.5, 1.3], -0.06, 0.06, stripe).pop();
  return {};
});
// A shy, shaggy bigfoot waving (front +z), about 6 tall.
def('sa_bigfoot', (b, rng) => {
  const fur = pick(rng, ['#8a6a4a', '#7a5b3e', '#9b7a55']);
  b.sph(0, 2.6, 0, 1.4, fur, 1.7, 1.1);
  b.sph(0, 4.6, 0, 0.95, fur);
  b.sph(0, 4.45, 0.62, 0.62, C.tan, 0.55, 0.4);
  eyes(b, 0, 4.7, 0.98, 0.25, 0.15);
  b.arc(0, 4.3, 1.0, 0.22, 0.05, C.ink, 2.2);
  b.capsule([-1.2, 3.6, 0], [-1.7, 1.8, 0.3], 0.38, fur);
  b.capsule([1.2, 3.6, 0], [1.9, 5.0, 0.2], 0.38, fur);
  b.capsule([-0.55, 0.3, 0], [-0.55, 1.4, 0], 0.45, fur); b.capsule([0.55, 0.3, 0], [0.55, 1.4, 0], 0.45, fur);
  b.sph(-0.55, 0.15, 0.25, 0.5, C.tan, 0.3, 0.6); b.sph(0.55, 0.15, 0.25, 0.5, C.tan, 0.3, 0.6);
  for (let i = 0; i < 9; i++) b.cone(rr(rng, -1.1, 1.1), rr(rng, -0.6, 0.6), 1.2 + rr(rng, 0, 2.6), 1.5 + rr(rng, 0, 2.6), 0.25, 0.02, tint(fur, -0.15), 5);
  return {};
});

// ================================================================= County: things to find
// A pink pig with a curly tail (front +x), about 4 long.
def('co_pig', (b, rng) => {
  const col = pick(rng, ['#f7a8bd', '#f49fb4', '#f8b6c6']);
  b.sph(0, 1.3, 0, 1.6, col, 1.05, 1.0);
  for (const [x, z] of [[-0.9, -0.55], [-0.9, 0.55], [0.9, -0.55], [0.9, 0.55]]) b.cyl(x, z, 0, 0.6, 0.3, col, 8);
  b.sph(1.55, 1.7, 0, 0.85, col);
  b.cyl(2.3, 0, 1.45, 1.85, 0.42, tint(col, -0.1), 10); b.push(new M4().makeTranslation(2.3, 1.65, 0).multiply(new M4().makeRotationZ(Math.PI / 2))).cyl(0, 0, -0.12, 0.12, 0.45, tint(col, -0.12), 10).pop();
  b.sph(2.42, 1.75, 0.15, 0.08, C.ink); b.sph(2.42, 1.75, -0.15, 0.08, C.ink);
  for (const s of [-1, 1]) { b.sph(1.95, 2.0, s * 0.4, 0.13, C.ink); b.sph(2.02, 2.05, s * 0.44, 0.05, C.white); b.cone(1.3, s * 0.45, 2.3, 2.85, 0.32, 0.05, col, 6); }
  b.ring(-1.7, 1.6, 0, 0.25, 0.07, col, 10);
  if (rng() < 0.5) b.patch(0, 1.3, 0, [1.6, 1.05, 1.0], [-0.3, 0.7, 0.6], 0.35, '#a8785a', 10);
  return {};
});
// A horse with a mane and tail (front +x), about 6 long.
def('co_horse', (b, rng) => {
  const col = pick(rng, ['#a0643a', C.white, '#d9a46a', '#5e4030', '#c9c2b8']), mane = col === '#5e4030' ? C.cream : C.dark;
  b.sph(0, 2.6, 0, 1.9, col, 0.95, 0.85);
  for (const [x, z] of [[-1.3, -0.45], [-1.3, 0.45], [1.3, -0.45], [1.3, 0.45]]) { b.capsule([x, 0.25, z], [x, 2.2, z], 0.24, col); b.cyl(x, z, 0, 0.3, 0.28, C.dark, 8); }
  b.capsule([1.5, 3.0, 0], [2.3, 4.4, 0], 0.5, col);
  b.sph(2.75, 4.5, 0, 0.75, col, 0.6, 0.55);
  b.sph(3.35, 4.25, 0, 0.45, tint(col, -0.12), 0.4, 0.45);
  for (const s of [-1, 1]) { b.sph(2.85, 4.75, s * 0.48, 0.12, C.ink); b.sph(2.92, 4.8, s * 0.52, 0.05, C.white); b.cone(2.45, s * 0.3, 5.0, 5.6, 0.18, 0.03, col, 5); }
  b.curve('coMane', [[2.4, 5.0, 0], [2.0, 4.6, 0], [1.6, 3.8, 0], [1.3, 3.2, 0]], 0.22, mane, 10);
  b.curve('coTail', [[-1.85, 2.9, 0], [-2.4, 2.6, 0], [-2.6, 1.8, 0], [-2.5, 1.3, 0]], 0.22, mane, 10);
  if (rng() < 0.5) b.box(-0.6, 3.25, -0.95, 0.6, 3.55, 0.95, pick(rng, [C.red, C.blue, C.purple]));
  return {};
});
// A white farmyard duck with an orange beak (front +x), about 3.5 long.
def('co_duck', (b, rng) => {
  const col = pick(rng, [C.white, C.white, C.yellow, '#c9a46a']);
  b.sph(0, 1.0, 0, 1.4, col, 0.85, 0.95);
  b.cone(-1.5, 0, 1.0, 1.6, 0.45, 0.05, col, 6);
  b.capsule([0.9, 1.4, 0], [1.1, 2.3, 0], 0.4, col);
  b.sph(1.2, 2.55, 0, 0.6, col);
  b.sph(1.85, 2.45, 0, 0.42, C.orange, 0.2, 0.32);
  for (const s of [-1, 1]) { b.sph(1.4, 2.75, s * 0.42, 0.11, C.ink); b.sph(1.46, 2.8, s * 0.46, 0.04, C.white); b.sph(-0.1, 1.15, s * 0.85, 0.75, tint(col, -0.06), 0.45, 0.2); b.box(0.15 - 0.2, 0, s * 0.4 - 0.12, 0.15 + 0.35, 0.08, s * 0.4 + 0.12, C.orange); }
  return {};
});
// A stack of white beehive boxes with bees, about 4 tall.
def('co_beehive', (b, rng) => {
  const col = pick(rng, [C.white, C.butter, C.sky, C.mint]);
  b.box(-1.3, 0, -1.3, 1.3, 0.4, 1.3, C.woodD);
  for (let i = 0; i < 3; i++) b.box(-1.1, 0.4 + i * 1.0, -1.1, 1.1, 1.35 + i * 1.0, 1.1, i === 1 ? tint(col, -0.08) : col);
  b.box(-1.3, 3.35, -1.3, 1.3, 3.7, 1.3, pick(rng, [C.red, C.teal, C.woodD]));
  b.box(-0.5, 0.45, 1.08, 0.5, 0.65, 1.14, C.dark);
  for (let i = 0; i < 4; i++) {
    const x = rr(rng, -1.8, 1.8), y = rr(rng, 1, 4.5), z = rr(rng, 0.6, 1.8);
    b.sph(x, y, z, 0.22, C.yellow, 0.18, 0.15); b.box(x - 0.04, y - 0.16, z - 0.12, x + 0.04, y + 0.16, z + 0.12, C.ink);
    b.glow(); b.sph(x, y + 0.2, z - 0.1, 0.13, C.white, 0.06, 0.12); b.glow(false);
  }
  return {};
});
// A big orange pumpkin with a curly vine, about 3.5 wide.
def('co_pumpkin', (b, rng) => {
  const col = pick(rng, [C.orange, '#f58a2a', '#f0a23a']);
  b.inkGroup();
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; b.sph(Math.cos(a) * 0.75, 1.15, Math.sin(a) * 0.75, 0.95, i % 2 ? col : tint(col, -0.07), 1.1, 0.95); }
  b.inkGroup(false);
  b.cyl(0, 0, 2.0, 2.65, 0.2, C.leafD, 6);
  b.sph(0.6, 2.25, 0.2, 0.45, C.leaf, 0.12, 0.35);
  b.ring(-0.5, 2.3, 0, 0.3, 0.05, C.leafD, 8);
  return {};
});
// A goat with little horns and a beard (front +x), about 4 long.
def('co_goat', (b, rng) => {
  const col = pick(rng, [C.white, C.cream, '#d9cbb8', '#8a6a4a']);
  b.sph(0, 1.8, 0, 1.4, col, 0.75, 0.7);
  for (const [x, z] of [[-0.9, -0.35], [-0.9, 0.35], [0.9, -0.35], [0.9, 0.35]]) { b.capsule([x, 0.2, z], [x, 1.5, z], 0.17, col); b.cyl(x, z, 0, 0.22, 0.19, C.dark, 6); }
  b.capsule([1.0, 2.1, 0], [1.6, 2.9, 0], 0.35, col);
  b.sph(1.95, 3.1, 0, 0.55, col, 0.5, 0.45);
  b.sph(2.4, 2.95, 0, 0.3, tint(col, -0.1));
  b.cone(2.2, 0, 2.2, 2.75, 0.04, 0.16, C.greyL, 5);
  for (const s of [-1, 1]) { b.sph(2.15, 3.25, s * 0.38, 0.1, C.ink); b.tube([1.8, 3.5, s * 0.2], [1.4, 4.0, s * 0.3], 0.1, C.greyD, 5, 0.05); b.sph(1.7, 3.2, s * 0.5, 0.25, col, 0.1, 0.25); }
  b.cone(-1.35, 0, 2.0, 2.5, 0.2, 0.04, col, 5);
  if (rng() < 0.6) b.sph(1.35, 2.3, 0, 0.16, C.yellow);
  return {};
});
// An owl with big eyes, sitting on a fence post, about 4.5 tall.
def('co_owl', (b, rng) => {
  const col = pick(rng, ['#b3875a', '#c9a07a', '#8f6a4a', '#d9c7a8']);
  b.cyl(0, 0, 0, 1.8, 0.45, C.woodD, 8);
  b.sph(0, 2.9, 0, 1.15, col, 1.3, 1.0);
  b.sph(0, 2.6, 0.55, 0.75, C.cream, 0.9, 0.5);
  for (const s of [-1, 1]) {
    b.sph(s * 0.45, 3.45, 0.75, 0.42, C.white);
    b.sph(s * 0.45, 3.45, 1.08, 0.24, C.ink); b.sph(s * 0.45 + 0.08, 3.55, 1.25, 0.07, C.white);
    b.cone(s * 0.65, 0, 3.9, 4.55, 0.25, 0.03, col, 5);
    b.sph(s * 1.0, 2.8, 0, 0.45, tint(col, -0.12), 0.9, 0.5);
  }
  b.cone(0, 1.05, 3.05, 3.3, 0.14, 0.02, C.orange, 5);
  for (const s of [-1, 1]) b.box(s * 0.3 - 0.12, 1.75, 0.2, s * 0.3 + 0.12, 1.85, 0.6, C.orange);
  return {};
});
// A red fox with a white-tipped tail (front +x), about 5 long.
def('co_fox', (b, rng) => {
  const col = pick(rng, [C.orange, '#e9762e', '#f08a3a']);
  b.sph(0, 1.4, 0, 1.3, col, 0.65, 0.6);
  for (const [x, z] of [[-0.8, -0.3], [-0.8, 0.3], [0.8, -0.3], [0.8, 0.3]]) { b.capsule([x, 0.2, z], [x, 1.1, z], 0.16, col); b.sph(x, 0.15, z, 0.2, C.dark); }
  b.sph(1.4, 1.95, 0, 0.62, col);
  b.cone(1.95, 0, 1.8, 2.0, 0.35, 0.05, C.white, 6); b.push(new M4().makeTranslation(1.9, 1.85, 0).multiply(new M4().makeRotationZ(-Math.PI / 2))).cone(0, 0, 0, 0.65, 0.32, 0.06, C.white, 8).pop();
  b.sph(2.58, 1.85, 0, 0.1, C.ink);
  for (const s of [-1, 1]) { b.sph(1.7, 2.15, s * 0.3, 0.1, C.ink); b.sph(1.74, 2.19, s * 0.33, 0.035, C.white); b.cone(1.25, s * 0.3, 2.4, 3.1, 0.25, 0.03, col, 5); b.cone(1.27, s * 0.3, 2.45, 2.9, 0.13, 0.02, C.dark, 5); }
  b.sph(0.4, 1.2, 0, 0.9, C.white, 0.45, 0.45);
  b.curve('coFoxTail', [[-1.2, 1.5, 0], [-2.0, 1.6, 0.2], [-2.6, 2.1, 0.1]], 0.45, col, 10);
  b.sph(-2.75, 2.25, 0.1, 0.42, C.white);
  return {};
});

// ================================================================= the countryside
// Crop field, w x d (along x and z), in rows. kind: wheat, veg, corn, sunflower, lavender,
// ploughed, strawberry, grass.
const CROPS = {
  wheat: ['#e2b85a', '#f2cf6a'], veg: ['#7a5236', C.leaf], corn: ['#7a5236', '#5aa648'], sunflower: ['#6b8f3a', C.yellow],
  lavender: ['#7d8f5a', '#a786d8'], ploughed: ['#8a5a36', '#a6703f'], strawberry: ['#4f8a3a', C.red], grass: ['#7fca5f', '#95d872'], cabbage: ['#7a5236', '#a9d98a'],
};
export const CROP_KINDS = Object.keys(CROPS);
def('mp_field', (b, rng, o) => {
  const w = o.w || 20, d = o.d || 14, kind = o.kind || pick(rng, CROP_KINDS), [base, top] = CROPS[kind];
  b.box(-w / 2, 0, -d / 2, w / 2, 0.25, d / 2, base);
  const along = rng() < 0.5, n = Math.max(3, Math.floor((along ? d : w) / 1.6));
  for (let i = 0; i < n; i++) {
    const t = -0.5 + (i + 0.5) / n;
    if (kind === 'ploughed') { if (i % 2) along ? b.box(-w / 2 + 0.3, 0.25, t * d - 0.35, w / 2 - 0.3, 0.4, t * d + 0.35, top) : b.box(t * w - 0.35, 0.25, -d / 2 + 0.3, t * w + 0.35, 0.4, d / 2 - 0.3, top); continue; }
    if (kind === 'wheat' || kind === 'lavender' || kind === 'grass') {
      along ? b.box(-w / 2 + 0.4, 0.25, t * d - 0.5, w / 2 - 0.4, kind === 'wheat' ? 1.1 : 0.8, t * d + 0.5, top) : b.box(t * w - 0.5, 0.25, -d / 2 + 0.4, t * w + 0.5, kind === 'wheat' ? 1.1 : 0.8, d / 2 - 0.4, top);
      continue;
    }
    const m = Math.max(2, Math.floor((along ? w : d) / 1.8));
    for (let j = 0; j < m; j++) {
      const s = -0.5 + (j + 0.5) / m, x = along ? s * w : t * w, z = along ? t * d : s * d;
      if (kind === 'corn') { b.cyl(x, z, 0.25, 1.9, 0.18, top, 5); b.sph(x, 1.6, z, 0.35, top, 0.4, 0.2); }
      else if (kind === 'sunflower') { b.cyl(x, z, 0.25, 1.7, 0.08, '#4f8a3a', 4); b.cyl(x, z + 0.05, 1.7, 1.8, 0.45, top, 8); b.cyl(x, z + 0.1, 1.72, 1.85, 0.2, C.brown, 6); }
      else b.sph(x, 0.5, z, 0.5, top, 0.35, 0.5);
      if (kind === 'strawberry' && (i + j) % 2) b.sph(x + 0.3, 0.45, z + 0.3, 0.18, C.red);
    }
  }
  return {};
});
// A farmhouse with a porch and a smoking chimney, about 8 wide.
def('mp_farmhouse', (b, rng) => {
  const wall = pick(rng, [C.white, C.cream, C.butter, C.rose, C.sky]), roof = pick(rng, [C.red, C.brown, C.greyD, C.blue]);
  b.box(-3.5, 0, -2.5, 3.5, 3.6, 2.5, wall);
  b.profile('mpFarmRoof', [-4.0, 3.6, 4.0, 3.6, 0, 6.2], -2.9, 2.9, roof);
  b.box(1.8, 4.2, -1.2, 2.6, 6.6, -0.4, C.brown);
  b.glow(); b.sph(2.2, 7.2, -0.8, 0.5, C.greyL); b.sph(2.7, 7.9, -0.9, 0.38, C.greyL); b.glow(false);
  b.box(-0.6, 0, 2.48, 0.6, 2.2, 2.56, C.woodD);
  for (const x of [-2.4, 2.4]) { b.box(x - 0.6, 1.5, 2.48, x + 0.6, 2.6, 2.56, C.sky); b.box(x - 0.85, 1.5, 2.5, x - 0.6, 2.6, 2.6, pick(rng, [C.green, C.red, C.blue])); }
  b.box(-3.5, 2.2, 2.5, 3.5, 2.4, 3.8, roof);
  for (const x of [-3.3, -1.1, 1.1, 3.3]) b.cyl(x, 3.6, 0, 2.2, 0.12, C.white, 6);
  b.box(-3.5, 0, 2.5, 3.5, 0.3, 3.8, C.woodL);
  return {};
});
// A red barn with white trim and a hay loft, about 10 wide.
def('mp_barn', (b, rng) => {
  const col = pick(rng, [C.red, C.red, '#c94a3a', C.blue, C.green]);
  b.box(-4.5, 0, -3.5, 4.5, 4.5, 3.5, col);
  b.profile('mpBarnRoof', [-4.9, 4.5, 4.9, 4.5, 3.6, 6.8, 0, 8.4, -3.6, 6.8], -3.8, 3.8, C.greyD);
  b.profile('mpBarnGable', [-4.5, 4.5, 4.5, 4.5, 3.3, 6.6, 0, 8.0, -3.3, 6.6], 3.48, 3.55, col);
  b.box(-1.8, 0, 3.48, 1.8, 3.6, 3.58, C.white); b.box(-1.55, 0, 3.5, 1.55, 3.35, 3.62, tint(col, -0.12));
  b.tube([-1.5, 0.2, 3.63], [1.5, 3.2, 3.63], 0.12, C.white, 4); b.tube([1.5, 0.2, 3.63], [-1.5, 3.2, 3.63], 0.12, C.white, 4);
  b.box(-0.8, 5.0, 3.5, 0.8, 6.3, 3.62, C.white); b.box(-0.6, 5.1, 3.55, 0.6, 6.15, 3.66, C.woodD);
  b.box(-0.4, 5.15, 3.6, 0.4, 5.7, 3.8, C.butter);
  for (const x of [-4.48, 4.48]) b.box(x - 0.08, 0, -3.5, x + 0.08, 4.5, 3.5, C.white);
  return {};
});
def('mp_silo', (b, rng) => {
  const col = pick(rng, [C.greyL, C.metal, C.white, C.sky]);
  b.cyl(0, 0, 0, 9, 1.8, col, 14);
  b.sph(0, 9, 0, 1.8, pick(rng, [C.red, C.greyD, C.metal]), 1.2, 1.8);
  for (const y of [2.5, 5, 7.5]) b.ringFlat(0, y, 0, 1.82, 0.08, tint(col, -0.2), 14);
  b.box(-0.2, 0, 1.75, 0.2, 9, 1.95, C.greyD);
  return {};
});
def('mp_haybales', (b, rng) => {
  const n = 2 + Math.floor(rng() * 4);
  for (let i = 0; i < n; i++) {
    const x = rr(rng, -2.5, 2.5), z = rr(rng, -2, 2), a = rr(rng, 0, TAU);
    b.push(new M4().makeTranslation(x, 0.9, z).multiply(new M4().makeRotationY(a)).multiply(new M4().makeRotationX(Math.PI / 2)));
    b.cyl(0, 0, -0.9, 0.9, 0.9, '#e6c062', 12); b.cyl(0, 0, -0.92, 0.92, 0.55, '#d4a94a', 10);
    b.pop();
  }
  return {};
});
def('mp_cottage', (b, rng) => {
  const wall = pick(rng, [C.white, C.cream, C.butter, C.rose, C.peach, C.sky, C.mint, C.lilac]), roof = pick(rng, [C.red, C.orange, C.brown, C.blue, C.woodD, C.purple, C.greyD]);
  const w = rr(rng, 2.4, 3.2), h = rr(rng, 2.4, 3.2);
  b.box(-w, 0, -2, w, h, 2, wall);
  b.profile('mpCottRoof' + Math.round(w * 10) + '_' + Math.round(h * 10), [-w - 0.4, h, w + 0.4, h, 0, h + 2.4], -2.3, 2.3, roof);
  b.box(-0.45, 0, 1.98, 0.45, 1.7, 2.05, pick(rng, [C.woodD, C.red, C.blue, C.green]));
  for (const x of [-w * 0.6, w * 0.6]) b.box(x - 0.45, h * 0.45, 1.98, x + 0.45, h * 0.8, 2.05, C.sky);
  if (rng() < 0.6) b.box(w * 0.4, h + 0.6, -0.8, w * 0.4 + 0.6, h + 2.6, -0.2, C.brown);
  if (rng() < 0.5) for (let i = 0; i < 4; i++) b.sph(rr(rng, -w, w), 0.4, 2.4, 0.4, pick(rng, [C.pink, C.red, C.yellow, C.purple]));
  return {};
});
// A village church with a steeple and a clock, about 10 long.
def('mp_church', (b, rng) => {
  const wall = pick(rng, [C.cream, C.greyL, C.white, '#e6d8c0']);
  b.box(-4, 0, -2.4, 3, 4.2, 2.4, wall);
  b.profile('mpChurchRoof', [-4.3, 4.2, 3.3, 4.2, -0.5, 6.8], -2.7, 2.7, C.greyD);
  b.push(new M4().makeRotationY(Math.PI / 2)); b.pop();
  b.box(3, 0, -1.6, 6.2, 8.5, 1.6, wall);
  b.cone(4.6, 0, 8.5, 13, 2.3, 0.1, C.greyD, 4);
  b.cyl(4.6, 1.62, 6.3, 6.35, 0.9, C.white, 14); b.box(4.55, 6.3, 1.65, 4.65, 7.0, 1.7, C.ink); b.box(4.6, 6.25, 1.65, 5.2, 6.35, 1.7, C.ink);
  b.box(4.0, 0, 1.58, 5.2, 2.6, 1.66, C.woodD);
  for (const x of [-3, -1.2, 0.6, 2.2]) b.box(x - 0.4, 1.4, 2.38, x + 0.4, 3.2, 2.46, C.blue);
  b.tube([4.6, 13, 0], [4.6, 14.2, 0], 0.08, C.yellow, 4); b.box(4.25, 13.6, -0.05, 4.95, 13.75, 0.05, C.yellow);
  return {};
});
// A village shop with a striped awning, about 7 wide.
def('mp_shop', (b, rng) => {
  const wall = pick(rng, [C.butter, C.mint, C.rose, C.sky, C.cream]), aw = pick(rng, [C.red, C.green, C.blue, C.orange]);
  b.box(-3.2, 0, -2.2, 3.2, 4.4, 2.2, wall);
  b.box(-3.4, 4.4, -2.4, 3.4, 4.8, 2.4, C.greyD);
  b.box(-2.6, 0.3, 2.18, 2.6, 2.6, 2.26, C.glass);
  for (let i = 0; i < 6; i++) b.box(-3.2 + i * 1.07, 2.7, 2.2, -3.2 + (i + 0.5) * 1.07, 3.0, 3.4, i % 2 ? aw : C.white);
  b.box(-3.2, 3.2, 2.2, 3.2, 3.9, 2.3, aw);
  for (let i = 0; i < 4; i++) b.box(-2.5 + i * 1.4, 0, 2.6, -1.6 + i * 1.4, 0.9, 3.2, pick(rng, [C.woodL, C.card]));
  for (let i = 0; i < 6; i++) b.sph(-2.4 + i * 0.95, 1.0, 2.9, 0.3, pick(rng, [C.red, C.orange, C.lime, C.yellow]));
  return {};
});
// A small car (front along +x), about 3.5 long.
def('mp_car', (b, rng) => {
  const col = o_col(rng);
  b.box(-1.7, 0.35, -0.8, 1.7, 1.0, 0.8, col);
  b.box(-1.0, 1.0, -0.72, 0.8, 1.6, 0.72, col);
  b.box(-0.9, 1.05, -0.74, 0.7, 1.5, 0.74, C.glass);
  b.box(0.75, 1.05, -0.62, 0.85, 1.5, 0.62, C.glass);
  for (const x of [-1.1, 1.1]) for (const s of [-1, 1]) b.cyl(x, s * 0.72, 0, 0.6, 0.35, C.dark, 8);
  b.sph(1.72, 0.7, -0.5, 0.14, C.yellow); b.sph(1.72, 0.7, 0.5, 0.14, C.yellow);
  return {};
});
function o_col(rng) { return pick(rng, [C.red, C.blue, C.yellow, C.white, C.green, C.orange, C.purple, C.sky, C.pink]); }
// A delivery lorry (front +x), about 6 long.
def('mp_truck', (b, rng) => {
  b.box(-3, 0.6, -1.0, 1.4, 3.0, 1.0, pick(rng, [C.white, C.butter, C.sky, C.mint]));
  b.box(1.4, 0.6, -1.0, 3.0, 2.4, 1.0, pick(rng, [C.red, C.blue, C.green, C.orange]));
  b.box(2.0, 1.5, -1.02, 2.9, 2.2, 1.02, C.glass);
  b.box(-2.6, 1.3, 0.98, 0.9, 2.4, 1.04, pick(rng, [C.red, C.lime, C.orange, C.purple]));
  for (const x of [-2.0, 2.2]) for (const s of [-1, 1]) b.cyl(x, s * 0.95, 0, 0.7, 0.4, C.dark, 8);
  return {};
});
// An orchard block of little fruit trees in rows, w x d.
def('mp_orchard', (b, rng, o) => {
  const w = o.w || 18, d = o.d || 12, fruit = pick(rng, [C.red, C.orange, C.yellow, C.pink]);
  b.box(-w / 2, 0, -d / 2, w / 2, 0.2, d / 2, '#8bd06a');
  for (let x = -w / 2 + 2; x <= w / 2 - 1.5; x += 3.2) for (let z = -d / 2 + 2; z <= d / 2 - 1.5; z += 3.2) {
    b.cyl(x, z, 0, 1.2, 0.18, C.woodD, 5);
    b.sph(x, 2.0, z, 1.25, pick(rng, [C.leaf, C.green, '#6cc35e']), 1.0, 1.25, 8, 6);
    for (let k = 0; k < 3; k++) b.sph(x + rr(rng, -0.9, 0.9), 2.0 + rr(rng, -0.5, 0.6), z + 1.0, 0.2, fruit);
  }
  return {};
});
// Vineyard rows, w x d.
def('mp_vineyard', (b, rng, o) => {
  const w = o.w || 18, d = o.d || 12;
  b.box(-w / 2, 0, -d / 2, w / 2, 0.2, d / 2, '#c9a46a');
  for (let z = -d / 2 + 1; z < d / 2; z += 1.8) {
    b.box(-w / 2 + 0.6, 0.2, z - 0.35, w / 2 - 0.6, 1.4, z + 0.35, pick(rng, ['#5aa648', '#6bb552']));
    for (let x = -w / 2 + 1.2; x < w / 2 - 0.6; x += 2.2) b.sph(x, 1.0, z + 0.4, 0.22, pick(rng, [C.purple, '#7b4aa8']));
  }
  return {};
});
// A paddock fence round a w x d patch of grass.
def('mp_paddock', (b, rng, o) => {
  const w = o.w || 14, d = o.d || 10, wood = pick(rng, [C.white, C.woodL, C.wood]);
  b.box(-w / 2, 0, -d / 2, w / 2, 0.15, d / 2, '#9ad97a');
  const rail = (x0, z0, x1, z1) => { b.tube([x0, 0.9, z0], [x1, 0.9, z1], 0.08, wood, 4); b.tube([x0, 0.5, z0], [x1, 0.5, z1], 0.08, wood, 4); };
  rail(-w / 2, -d / 2, w / 2, -d / 2); rail(-w / 2, d / 2, w / 2 * 0.4, d / 2); rail(-w / 2, -d / 2, -w / 2, d / 2); rail(w / 2, -d / 2, w / 2, d / 2);
  for (let x = -w / 2; x <= w / 2 + 0.01; x += 2) { b.box(x - 0.12, 0, -d / 2 - 0.12, x + 0.12, 1.1, -d / 2 + 0.12, wood); if (x < w / 2 * 0.4 + 0.01) b.box(x - 0.12, 0, d / 2 - 0.12, x + 0.12, 1.1, d / 2 + 0.12, wood); }
  for (let z = -d / 2 + 2; z < d / 2; z += 2) for (const x of [-w / 2, w / 2]) b.box(x - 0.12, 0, z - 0.12, x + 0.12, 1.1, z + 0.12, wood);
  b.box(-w / 2 + 1, 0.15, -d / 2 + 1, -w / 2 + 2.6, 0.7, -d / 2 + 1.8, C.greyL); // water trough
  b.box(-w / 2 + 1.1, 0.5, -d / 2 + 1.1, -w / 2 + 2.5, 0.68, -d / 2 + 1.7, C.sky);
  return {};
});
// A hedge row, about L long.
def('mp_hedge', (b, rng, o) => {
  const L = o.L || 12;
  b.box(-L / 2, 0, -0.7, L / 2, 1.3, 0.7, C.leafD);
  for (let x = -L / 2 + 0.8; x < L / 2; x += 1.4) b.sph(x, 1.3, 0, 0.75, pick(rng, [C.leafD, C.leaf, '#4c9e4e']), 0.5, 0.75, 8, 5);
  if (rng() < 0.5) for (let i = 0; i < 4; i++) b.sph(rr(rng, -L / 2, L / 2), rr(rng, 0.6, 1.6), 0.72, 0.15, pick(rng, [C.white, C.pink, C.yellow]));
  return {};
});
// A pond with reeds and lily pads, r across.
def('mp_pond', (b, rng, o) => {
  const r = o.r || 4;
  b.cyl(0, 0, 0, 0.12, r * 1.12, '#a8cf7a', 18, r * 0.82);
  b.cyl(0, 0, 0, 0.22, r, LAND_WATER, 18, r * 0.72);
  for (let i = 0; i < 5; i++) { const a = rr(rng, 0, TAU), q = rr(rng, 0.2, 0.75); b.cyl(Math.cos(a) * r * q, Math.sin(a) * r * 0.72 * q, 0.22, 0.27, 0.45, C.leaf, 8); if (i < 2) b.sph(Math.cos(a) * r * q, 0.4, Math.sin(a) * r * 0.72 * q, 0.18, C.pink); }
  for (let i = 0; i < 7; i++) { const a = rr(rng, 0, TAU); const x = Math.cos(a) * r * 1.02, z = Math.sin(a) * r * 0.74; b.cyl(x, z, 0, 1.6, 0.06, C.leafD, 4); b.capsule([x, 1.4, z], [x, 1.9, z], 0.1, C.brown); }
  return {};
});
const LAND_WATER = '#5cb3e8';
// A few chickens and a little coop.
def('mp_chickens', (b, rng) => {
  b.box(-1.2, 0, -2.2, 1.2, 1.6, -0.6, C.woodL); b.profile('mpCoop', [-1.4, 1.6, 1.4, 1.6, 0, 2.5], -2.3, -0.5, C.red);
  b.box(-0.35, 0.2, -0.62, 0.35, 0.9, -0.56, C.dark);
  for (let i = 0; i < 4; i++) {
    const x = rr(rng, -2, 2), z = rr(rng, 0.2, 2.2), col = pick(rng, [C.white, C.cream, '#c9763a']);
    b.at(x, 0, z, rr(rng, 0, TAU));
    b.sph(0, 0.55, 0, 0.45, col, 0.38, 0.32); b.sph(0.4, 0.95, 0, 0.25, col); b.cone(0.62, 0, 0.92, 0.98, 0.08, 0.01, C.orange, 4); b.box(0.32, 1.15, -0.04, 0.48, 1.3, 0.04, C.red);
    b.tube([0, 0, 0.1], [0, 0.25, 0.1], 0.04, C.orange, 4); b.tube([0, 0, -0.1], [0, 0.25, -0.1], 0.04, C.orange, 4);
    b.pop();
  }
  return {};
});
// An electricity pylon, about 10 tall.
def('mp_pylon', (b) => {
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.tube([x * 1.2, 0, z * 1.2], [x * 0.3, 9, z * 0.3], 0.08, C.greyD, 4);
  for (const y of [2.5, 5, 7.5]) { const k = 1.2 - y / 9 * 0.9; b.box(-k, y - 0.05, -k, k, y + 0.05, k, C.greyD); }
  for (const y of [7, 8.5]) b.box(-2.4, y, -0.08, 2.4, y + 0.15, 0.08, C.greyD);
  for (const x of [-2.3, 2.3]) for (const y of [6.7, 8.2]) b.cyl(x, 0, y, y + 0.3, 0.12, C.white, 6);
  return {};
});
// A picnic table with a sun umbrella.
def('mp_picnic', (b, rng) => {
  b.box(-1.3, 1.0, -0.7, 1.3, 1.15, 0.7, C.wood);
  for (const s of [-1, 1]) { b.box(-1.3, 0.55, s * 1.0 - 0.25, 1.3, 0.65, s * 1.0 + 0.25, C.wood); b.tube([-1, 0, s * 0.9], [-0.6, 1.0, 0], 0.08, C.woodD, 4); b.tube([1, 0, s * 0.9], [0.6, 1.0, 0], 0.08, C.woodD, 4); }
  b.tube([0, 0, 0], [0, 3.0, 0], 0.06, C.white, 4);
  b.cone(0, 0, 2.6, 3.4, 1.9, 0.05, pick(rng, [C.red, C.yellow, C.blue, C.pink]), 8);
  for (let i = 0; i < 3; i++) b.cyl(rr(rng, -0.9, 0.9), rr(rng, -0.4, 0.4), 1.15, 1.25, 0.25, pick(rng, [C.white, C.red, C.yellow]), 8);
  return {};
});
// A stone well with a little roof.
def('mp_well', (b, rng) => {
  b.cyl(0, 0, 0, 1.0, 1.1, C.greyL, 12); b.cyl(0, 0, 0.9, 1.02, 0.85, LAND_WATER, 12);
  for (const s of [-1, 1]) b.box(s * 0.9 - 0.1, 1, -0.1, s * 0.9 + 0.1, 2.6, 0.1, C.woodD);
  b.profile('mpWellRoof', [-1.4, 2.4, 1.4, 2.4, 0, 3.4], -0.8, 0.8, pick(rng, [C.red, C.brown, C.blue]));
  b.cyl(0, 0, 1.6, 2.1, 0.2, C.card, 6);
  return {};
});
// Logs and a woodpile.
def('mp_logs', (b, rng) => {
  for (let i = 0; i < 6; i++) {
    const y = 0.35 + Math.floor(i / 3) * 0.6, z = (i % 3 - 1) * 0.7 + (i >= 3 ? 0.35 : 0);
    if (i === 5) continue;
    b.push(new M4().makeTranslation(0, y, z).multiply(new M4().makeRotationZ(Math.PI / 2))).cyl(0, 0, -1.6, 1.6, 0.35, C.woodD, 8).cyl(0, 0, 1.6, 1.62, 0.28, C.woodL, 8).pop();
  }
  b.box(1.8, 0, -0.3, 2.4, 0.7, 0.3, C.woodL); b.tube([2.1, 0.7, 0], [2.4, 1.5, 0.3], 0.05, C.greyD, 4);
  return {};
});
// A water tower on legs, about 9 tall.
def('mp_waterTower', (b, rng) => {
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.tube([x * 1.3, 0, z * 1.3], [x, 6, z], 0.12, C.greyD, 5);
  b.cyl(0, 0, 6, 8.5, 1.9, pick(rng, [C.sky, C.white, C.greyL, C.mint]), 14);
  b.cone(0, 0, 8.5, 9.8, 2.0, 0.2, C.greyD, 14);
  b.ringFlat(0, 6, 0, 2.0, 0.1, C.greyD, 14);
  return {};
});
// A small factory with chimneys and puffs of steam, about 12 wide.
def('mp_factory', (b, rng) => {
  const col = pick(rng, [C.greyL, C.tan, '#d0b8a0', C.sky]);
  b.box(-6, 0, -3.5, 4, 4.5, 3.5, col);
  for (let i = 0; i < 4; i++) b.profile('mpSaw', [-6 + i * 2.5, 4.5, -3.5 + i * 2.5, 4.5, -3.5 + i * 2.5, 6.2], -3.5, 3.5, C.greyD);
  for (const x of [4.5, 6.2]) { b.cyl(x, -1.5, 0, 9, 0.6, C.red, 10); b.ringFlat(x, 8, -1.5, 0.62, 0.08, C.white, 10); }
  b.glow(); for (const x of [4.5, 6.2]) { b.sph(x, 9.8, -1.5, 0.9, C.white); b.sph(x + 0.6, 10.8, -1.6, 0.7, C.white); } b.glow(false);
  for (let x = -5.2; x < 3.5; x += 1.6) b.box(x, 1.4, 3.48, x + 0.9, 2.8, 3.56, C.glass);
  b.box(-1, 0, 3.48, 1, 2.4, 3.6, C.yellow);
  return {};
});
// A sports ground: an oval track round a green pitch with goals, w x d.
def('mp_sports', (b, rng, o) => {
  const w = o.w || 20, d = o.d || 13;
  b.cyl(0, 0, 0, 0.15, w / 2, '#e07a50', 24, d / 2);
  b.cyl(0, 0, 0, 0.25, w / 2 - 1.5, '#6cc35e', 24, d / 2 - 1.5);
  b.box(-0.05, 0.25, -d / 2 + 2, 0.05, 0.28, d / 2 - 2, C.white);
  b.ringFlat(0, 0.27, 0, 1.6, 0.05, C.white, 16);
  for (const s of [-1, 1]) { const x = s * (w / 2 - 3); b.tube([x, 0, -1.2], [x, 1.2, -1.2], 0.08, C.white, 4); b.tube([x, 0, 1.2], [x, 1.2, 1.2], 0.08, C.white, 4); b.tube([x, 1.2, -1.2], [x, 1.2, 1.2], 0.08, C.white, 4); }
  for (let i = 0; i < 3; i++) b.box(-w / 2 + 2 + i * 0.7, 0, -d / 2 - 1.8 + i * 0.5, w / 2 - 2 - i * 0.7, 0.6 + i * 0.6, -d / 2 - 1.2 + i * 0.5, pick(rng, [C.blue, C.red, C.yellow]));
  return {};
});
// A railway station platform with a little station house.
def('mp_station', (b, rng) => {
  b.box(-6, 0, -1, 6, 0.8, 1.8, C.greyL);
  b.box(-2.5, 0.8, -0.8, 2.5, 3.6, 1.4, pick(rng, [C.cream, C.rose, C.butter]));
  b.profile('mpStRoof', [-3.0, 3.6, 3.0, 3.6, 0, 5.0], -1.2, 1.8, C.red);
  b.box(-5.5, 3.0, 1.4, 5.5, 3.2, 2.6, C.greyD);
  for (const x of [-5, 5]) b.tube([x, 0.8, 2.4], [x, 3.0, 2.4], 0.08, C.greyD, 4);
  b.cyl(0, 1.42, 2.6, 2.62, 0.45, C.white, 12);
  return {};
});
// A little bridge over a stream (along x), about 8 long.
def('mp_bridge', (b, rng) => {
  const col = pick(rng, [C.greyL, '#d8c8a8', C.woodL]);
  b.profile('mpBridge', [-4, 0, -2.6, 0, -1.6, 0.9, 0, 1.3, 1.6, 0.9, 2.6, 0, 4, 0, 4, 1.8, -4, 1.8], -1.3, 1.3, col);
  for (const s of [-1, 1]) b.box(-4, 1.8, s * 1.3 - 0.15, 4, 2.4, s * 1.3 + 0.15, tint(col, -0.1));
  return {};
});
// A signpost with arrows.
def('mp_signpost', (b, rng) => {
  b.tube([0, 0, 0], [0, 3.2, 0], 0.1, C.woodD, 5);
  for (let i = 0; i < 3; i++) b.push(new M4().makeTranslation(0, 2.9 - i * 0.6, 0).multiply(new M4().makeRotationY(rr(rng, 0, TAU)))).profile('mpArrow', [0, -0.2, 1.4, -0.2, 1.7, 0, 1.4, 0.2, 0, 0.2], -0.05, 0.05, pick(rng, [C.white, C.yellow, C.green])).pop();
  return {};
});
// A big round bush.
def('mp_bush', (b, rng) => {
  const col = pick(rng, [C.leaf, C.leafD, C.green, '#7cc96a']);
  b.sph(0, 0.9, 0, 1.4, col, 0.95, 1.2, 8, 6); b.sph(0.9, 0.7, 0.4, 0.9, tint(col, 0.08), 0.7, 0.8, 8, 5);
  if (rng() < 0.5) for (let i = 0; i < 5; i++) b.sph(rr(rng, -1.2, 1.4), rr(rng, 0.5, 1.7), rr(rng, 0.6, 1.2), 0.17, pick(rng, [C.red, C.pink, C.yellow, C.white]));
  return {};
});
// A tall poplar or a birch for variety.
def('mp_poplar', (b, rng) => {
  const s = rr(rng, 0.9, 1.3);
  b.cyl(0, 0, 0, 1.2 * s, 0.2 * s, C.woodD, 6);
  b.sph(0, 3.0 * s, 0, 0.95 * s, pick(rng, ['#5aa648', '#6cbf5a', C.leafD]), 2.4 * s, 0.95 * s, 8, 7);
  return {};
});
def('mp_birch', (b, rng) => {
  const s = rr(rng, 0.9, 1.25);
  b.cyl(0, 0, 0, 2.4 * s, 0.18 * s, C.white, 6);
  for (const y of [0.6, 1.3, 1.9]) b.box(-0.19 * s, y * s, -0.05, 0.19 * s, (y + 0.12) * s, 0.19 * s, C.dark);
  b.sph(0, 2.9 * s, 0, 1.1 * s, pick(rng, [C.lime, '#b6d96a', C.yellow]), 1.2 * s, 1.1 * s, 8, 6);
  return {};
});
// A boat on a lake or river (along x), about 3.5 long.
def('mp_rowboat', (b, rng) => {
  const col = pick(rng, [C.white, C.red, C.blue, C.yellow]);
  b.profile('mpRowboat', [-1.8, 0.6, 1.8, 0.6, 1.3, 0, -1.3, 0], -0.6, 0.6, col);
  b.box(-0.2, 0.3, -0.58, 0.2, 0.55, 0.58, C.woodL);
  b.tube([-0.1, 0.6, -0.6], [0.8, 0.1, -1.4], 0.05, C.woodD, 4);
  return {};
});
// A harbour pier with posts.
def('mp_pier', (b, rng, o) => {
  const L = o.L || 10;
  b.box(-1, 0.8, 0, 1, 1.1, L, C.woodL);
  for (let z = 0.5; z < L; z += 2) for (const x of [-0.9, 0.9]) b.cyl(x, z, -0.5, 1.4, 0.15, C.woodD, 6);
  b.cyl(0.6, L - 0.6, 1.1, 1.6, 0.2, C.greyD, 6);
  return {};
});
// A grassy campfire circle with logs (no tent).
def('mp_campfire', (b, rng) => {
  b.cyl(0, 0, 0, 0.2, 0.9, C.greyL, 10);
  for (let i = 0; i < 4; i++) b.push(new M4().makeRotationY(i * 0.8)).tube([-0.6, 0.3, 0], [0.6, 0.3, 0], 0.13, C.woodD, 5).pop();
  b.cone(0, 0, 0.3, 1.3, 0.45, 0.05, C.orange, 6); b.cone(0, 0, 0.3, 0.9, 0.25, 0.03, C.yellow, 5);
  for (const a of [0.4, 2.3, 4.2]) b.push(new M4().makeRotationY(a)).box(1.4, 0, -0.35, 2.6, 0.55, 0.35, C.woodD).pop();
  return {};
});
// An airfield: a runway with a hangar and a windsock, w long.
def('mp_airfield', (b, rng, o) => {
  const w = o.w || 26;
  b.box(-w / 2, 0, -1.6, w / 2, 0.12, 1.6, C.greyD);
  for (let x = -w / 2 + 1.5; x < w / 2 - 1; x += 3) b.box(x, 0.12, -0.12, x + 1.4, 0.15, 0.12, C.white);
  b.box(-w / 2 + 2, 0, -7, -w / 2 + 9, 3.2, -3, C.greyL);
  b.push(new M4().makeTranslation(-w / 2 + 5.5, 3.2, -5).multiply(new M4().makeRotationY(Math.PI / 2))).profile('mpHangar', [-2, 0, 2, 0, 1.4, 1.4, 0, 1.9, -1.4, 1.4], -3.5, 3.5, C.greyD).pop();
  b.tube([w / 2 - 2, 0, -3], [w / 2 - 2, 3, -3], 0.06, C.greyD, 4); b.cone(w / 2 - 2.6, -3, 2.5, 3.0, 0.25, 0.1, C.orange, 6);
  return {};
});
// A quarry: a stepped pit of rock.
def('mp_quarry', (b, rng, o) => {
  const r = o.r || 8;
  for (let i = 0; i < 4; i++) b.cyl(0, 0, -i * 0.01, 0.5 + i * 0.01, r - i * r * 0.2, i % 2 ? '#c9b9a0' : '#b5a58c', 16, (r - i * r * 0.2) * 0.75);
  b.cyl(0, 0, 0, 0.6, r * 0.25, '#8fbfd8', 12, r * 0.18);
  return {};
});
export { LAND_WATER };
// Tufts of long grass, for bare ground (cheap: a few thin cones).
def('mp_tufts', (b, rng) => {
  const col = pick(rng, ['#5fae4e', '#6cbf5a', '#7ccc62', '#4f9e48']);
  b.glow(); // thin blades would be all ink
  for (let i = 0, n = 3 + Math.floor(rng() * 4); i < n; i++) b.cone(rr(rng, -1.2, 1.2), rr(rng, -0.8, 0.8), 0, rr(rng, 0.6, 1.1), rr(rng, 0.14, 0.22), 0.01, col, 4);
  b.glow(false);
  return {};
});
// A patch of little wildflowers.
def('mp_wildflowers', (b, rng) => {
  const col = pick(rng, [C.white, C.yellow, C.pink, C.lilac, C.purple]);
  b.glow();
  for (let i = 0, n = 4 + Math.floor(rng() * 5); i < n; i++) { const x = rr(rng, -1.4, 1.4), z = rr(rng, -1, 1); b.tube([x, 0, z], [x, 0.5, z], 0.04, C.leafD, 3); b.sph(x, 0.55, z, 0.17, col, 0.1, 0.17); }
  b.glow(false);
  return {};
});
