// Models for the Zoom journey's last two stages: the Atom and the Quantum foam.
// Same colouring-book style as everything else: simple solids, flat colours, ink outlines.
// Sizes are in picture units (a zoom stage's picture is 840 x 630 units); things to find are
// about 5-6 units across. Everything faces +z (the stage turns +z towards the camera).
import { THREE } from '../gl.js';
import { C, def, pick, rr, tint, cached, TARGET_INFO } from '../kit.js';
import { starPts } from '../kit-space.js';

const V3 = THREE.Vector3, M4 = THREE.Matrix4;
const TAU = Math.PI * 2;
const RX90 = new M4().makeRotationX(Math.PI / 2); // turns an upright (y) solid to face +z

export const AT_TARGETS = {
  at_electron: { label: 'Electrons', icon: { rot: 0.785 } },
  at_photon: { label: 'Photons', icon: { rot: 0.785 } },
  at_magnet: { label: 'Magnets', icon: { rot: 0.785 } },
  at_bolt: { label: 'Lightning bolts', icon: { rot: 0.785 } },
  at_bulb: { label: 'Light bulbs', icon: { rot: 0.785 } },
  at_mini: { label: 'Tiny atoms', icon: { rot: 0.785 } },
  at_tile: { label: 'Element tiles', icon: { rot: 0.785 } },
  at_hazard: { label: 'Radiation signs', icon: { rot: 0.785 } },
};
export const QU_TARGETS = {
  qu_quark: { label: 'Quarks', icon: { rot: 0.785 } },
  qu_cat: { label: 'Cats in boxes', icon: { rot: 0.785 } },
  qu_dice: { label: 'Dice', icon: { rot: 0.6 } },
  qu_gluon: { label: 'Gluon springs', icon: { rot: 0.785 } },
  qu_ghost: { label: 'Ghost particles', icon: { rot: 0.785 } },
  qu_question: { label: 'Question marks', icon: { rot: 0.785 } },
  qu_crown: { label: 'Higgs crowns', icon: { rot: 0.785 } },
  qu_wormhole: { label: 'Wormholes', icon: { rot: 0.785 } },
};
Object.assign(TARGET_INFO, AT_TARGETS, QU_TARGETS);

// A smooth tube through points with few sides (cheaper than b.curve for thin lines).
function line(b, key, pts, r, col, seg = 24, sides = 5, closed = false) {
  const g = cached('atLine_' + key, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p)), closed), seg, r, sides, closed));
  return b.add(g, new M4(), col);
}

// A cute face on the front (+z) of something, centred at (x, y), its surface at z, size s.
export function face(b, x, y, z, s, o = {}) {
  const ex = s * 0.34, ey = s * 0.12;
  for (const k of [-1, 1]) {
    b.sph(x + k * ex, y + ey, z, s * 0.12, C.ink, s * 0.15, s * 0.07, 8, 6);
    b.sph(x + k * ex + s * 0.04, y + ey + s * 0.06, z + s * 0.05, s * 0.045, C.white, s * 0.045, s * 0.03, 6, 4);
    if (o.cheeks !== false) b.sph(x + k * s * 0.56, y - s * 0.12, z - s * 0.06, s * 0.13, C.rose, s * 0.09, s * 0.05, 8, 6);
  }
  if (o.mouth === 'o') b.ring(x, y - s * 0.26, z + s * 0.02, s * 0.1, s * 0.035, C.ink, 10);
  else b.arc(x, y - s * 0.12, z + s * 0.01, s * 0.24, s * 0.04, C.ink, 2.3);
}
// A ball with its face on the front, sitting a little sunk so the face shows round the curve.
function faceBall(b, x, y, z, r, col, o) {
  b.ball(x, y, z, r, col, 22, 14);
  b.patch(x, y, z, r, [-0.5, 0.62, 0.6], 0.2, tint(col, 0.45), 14); // a soft shine
  face(b, x, y - r * 0.05, z + r * 0.93, r, o);
}

// ================================================================= the atom: things to find
// An electron: a bright little ball with a face, a minus badge and speed lines behind.
def('at_electron', (b, rng) => {
  const col = pick(rng, ['#62dcff', '#4fc8ff', '#7be3ff']);
  faceBall(b, 0, 0, 0, 2.2, col);
  b.push(new M4().makeTranslation(1.55, 1.6, 0.9));
  b.cyl(0, 0, -0.18, 0.18, 0.8, C.white, 14);
  b.box(-0.45, 0.19, -0.13, 0.45, 0.3, 0.13, C.ink);
  b.pop();
  b.glow();
  for (const [y, l] of [[0.9, 2.2], [0, 3], [-0.9, 2]]) b.tube([-2.4, y, -0.4], [-2.4 - l, y, -0.4], 0.24, tint(col, 0.5), 6);
  b.glow(false);
  return {};
});

// A photon: a wave of light with an arrowhead, in one of the rainbow's colours.
def('at_photon', (b, rng) => {
  const col = pick(rng, [C.red, C.orange, '#ff5fc8', C.lime, C.purple, '#ffb020']);
  const pts = [];
  for (let i = 0; i <= 28; i++) { const x = -3 + i * 5.2 / 28; pts.push([x, Math.sin(i / 28 * TAU * 2.25) * 0.9, 0]); }
  b.curve('photonWave', pts, 0.34, col, 48);
  b.push(new M4().makeTranslation(2.2, pts[28][1], 0).multiply(new M4().makeRotationZ(-Math.PI / 2)));
  b.cone(0, 0, 0, 1.6, 0.85, 0.02, col, 12);
  b.pop();
  b.glow();
  for (let i = 0; i < 5; i++) b.sph(-3 + i * 1.3, 0, -0.6, 0.7, tint(col, 0.6), 0.7, 0.2, 8, 4);
  b.glow(false);
  return {};
});

// A horseshoe magnet: red with silver tips.
def('at_magnet', (b, rng) => {
  const col = pick(rng, [C.red, '#e8463f', '#ff5a4d']);
  b.arc(0, 0.6, 0, 1.7, 0.62, col, Math.PI, Math.PI);
  for (const s of [-1, 1]) {
    b.tube([s * 1.7, 0.6, 0], [s * 1.7, -1.6, 0], 0.62, col, 14);
    b.box(s * 1.7 - 0.64, -2.7, -0.64, s * 1.7 + 0.64, -1.6, 0.64, C.metal);
  }
  return {};
});

// A lightning bolt: a yellow zigzag with an orange edge.
const BOLT = [0.15, 1, -0.55, -0.05, -0.05, -0.05, -0.3, -1, 0.6, 0.12, 0.08, 0.12, 0.45, 1];
def('at_bolt', (b, rng) => {
  const col = pick(rng, [C.yellow, '#ffe14d', '#ffd23a']);
  b.shape('atBolt', BOLT, 0, 0, 3.2, 3.0, -0.35, 0.35, col);
  b.shape('atBolt', BOLT, 0.25, -0.2, 3.2, 3.0, -0.6, -0.35, C.orange);
  return {};
});

// A light bulb: a glowing glass ball on a screw base, with its filament showing.
def('at_bulb', (b, rng) => {
  const glass = pick(rng, ['#fff6b8', '#fff1a0', '#fffbe0']);
  b.lathe('atBulb', [0.001, 4.6, 1.2, 4.4, 1.9, 3.6, 2.0, 2.7, 1.6, 1.8, 0.95, 1.2, 0.85, 0.9], glass, 18);
  b.cyl(0, 0, -0.2, 0.95, 0.85, C.greyL, 12);
  for (const y of [0.05, 0.4, 0.75]) b.ringFlat(0, y, 0, 0.88, 0.12, C.grey, 12);
  b.cone(0, 0, -0.6, -0.2, 0.5, 0.25, C.dark, 10);
  b.arc(0, 2.8, 1.75, 0.55, 0.09, C.orange, 3.2, Math.PI * 1.5 - 1.6);
  b.tube([-0.55, 2.8, 1.6], [-0.35, 1.6, 1.3], 0.07, C.grey, 5);
  b.tube([0.55, 2.8, 1.6], [0.35, 1.6, 1.3], 0.07, C.grey, 5);
  b.patch(0, 3.0, 0, 2.0, [-0.5, 0.6, 0.6], 0.3, C.white, 8);
  return {};
});

// A tiny atom: a little nucleus with three coloured orbits round it and dots on them.
const ORB = cached('atOrbit', () => new THREE.TorusGeometry(1, 0.06, 5, 40));
function orbit(b, R, sy, ang, col, r = 0.06) {
  const g = r === 0.06 ? ORB : cached('atOrbit' + r, () => new THREE.TorusGeometry(1, r, 5, 48));
  return b.add(g, new M4().makeRotationZ(ang).scale(new V3(R, R * sy, R)), col);
}
def('at_mini', (b, rng) => {
  const cols = pick(rng, [[C.lime, C.orange, C.pink], [C.yellow, C.teal, C.pink], [C.orange, C.lime, C.sky], [C.pink, C.yellow, C.lime]]);
  b.inkGroup();
  for (const [x, y, z, c] of [[-0.35, 0.2, 0, C.red], [0.35, 0.2, 0.1, C.slate], [0, -0.3, 0.2, C.red], [0.05, 0.1, 0.5, C.slate]]) b.sph(x, y, z, 0.55, c, 0.55, 0.55, 10, 8);
  b.inkGroup(false);
  for (let k = 0; k < 3; k++) {
    const a = k * Math.PI / 3 + 0.3;
    orbit(b, 2.9, 0.36, a, cols[k]);
    const t = rr(rng, 0, TAU), x = Math.cos(t) * 2.9, y = Math.sin(t) * 2.9 * 0.36;
    b.sph(x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), 0.1, 0.32, cols[k], 0.32, 0.32, 6, 4);
  }
  return {};
});

// An element tile from a chart of the elements: a coloured card with a big blocky letter.
const LETTERS = {
  H: [[0, 0, 0.22, 1], [0.78, 0, 1, 1], [0, 0.4, 1, 0.6]],
  O: [[0, 0, 0.24, 1], [0.76, 0, 1, 1], [0, 0, 1, 0.22], [0, 0.78, 1, 1]],
  C: [[0, 0, 0.24, 1], [0, 0, 1, 0.22], [0, 0.78, 1, 1]],
  N: [[0, 0, 0.22, 1], [0.78, 0, 1, 1], [0.22, 0.45, 0.5, 0.75], [0.5, 0.25, 0.78, 0.55]],
  F: [[0, 0, 0.24, 1], [0, 0.78, 1, 1], [0, 0.4, 0.8, 0.6]],
  K: [[0, 0, 0.24, 1], [0.24, 0.4, 0.6, 0.6], [0.6, 0.6, 0.85, 1], [0.6, 0, 0.85, 0.4]],
};
def('at_tile', (b, rng) => {
  const col = pick(rng, [C.orange, C.pink, C.lime, C.teal, C.purple, '#ffb020', C.red]);
  b.box(-2.3, -2.3, -0.35, 2.3, 2.3, 0.35, col);
  b.box(-1.95, -1.95, 0.35, 1.95, 1.95, 0.45, C.white);
  const L = LETTERS[pick(rng, Object.keys(LETTERS))];
  for (const [x0, y0, x1, y1] of L) b.box(-0.9 + x0 * 1.8, -1.2 + y0 * 2.0, 0.45, -0.9 + x1 * 1.8, -1.2 + y1 * 2.0, 0.7, C.ink);
  for (let i = 0; i < 1 + Math.floor(rng() * 2); i++) b.box(-1.7 + i * 0.35, 1.25, 0.45, -1.48 + i * 0.35, 1.75, 0.62, col);
  return {};
});

// A radiation warning sign: a yellow disc with three black blades.
def('at_hazard', (b, rng) => {
  const col = pick(rng, [C.yellow, '#ffd23a']);
  b.push(RX90);
  b.cyl(0, 0, -0.3, 0.3, 2.6, col, 26);
  b.pop();
  b.ring(0, 0, 0, 2.6, 0.22, C.ink, 26);
  b.sph(0, 0, 0.3, 0.42, C.ink, 0.42, 0.12, 10, 6);
  for (let k = 0; k < 3; k++) {
    const a = Math.PI / 2 + k * TAU / 3, pts = [];
    for (let j = 0; j <= 6; j++) { const t = a - 0.52 + j * 1.04 / 6; pts.push(Math.cos(t) * 0.7, Math.sin(t) * 0.7); }
    for (let j = 6; j >= 0; j--) { const t = a - 0.52 + j * 1.04 / 6; pts.push(Math.cos(t) * 2.0, Math.sin(t) * 2.0); }
    b.shape('atBlade' + k, pts, 0, 0, 1, 1, 0.3, 0.5, C.ink);
  }
  void rng;
  return {};
});

// ================================================================= the atom: scenery
// A proton (red, with a plus) or neutron (blue-grey) for the nucleus, with a face.
def('at_nucleon', (b, rng, o) => {
  const r = o.r || 8, p = o.kind === 'p';
  const col = p ? pick(rng, ['#ef5a4f', '#f26b5a', '#e64c46']) : pick(rng, ['#8d96b5', '#9aa3c0', '#7f89aa']);
  faceBall(b, 0, 0, 0, r, col, { mouth: rng() < 0.25 ? 'o' : 'smile' });
  if (p) { b.box(r * 0.45, r * 0.55, r * 0.6, r * 0.8, r * 0.63, r * 0.75, C.white); b.box(r * 0.585, r * 0.42, r * 0.6, r * 0.665, r * 0.76, r * 0.75, C.white); }
  return {};
});

// A plus or minus sign, floating (a charge).
def('at_sign', (b, rng, o) => {
  const col = o.col || pick(rng, ['#ffb3e6', '#a6ffd8', '#fff0a0', '#b3e6ff', '#d6c2ff']), plus = o.plus ?? rng() < 0.5;
  if (plus) b.shape('atPlus', [-0.5, -1.6, 0.5, -1.6, 0.5, -0.5, 1.6, -0.5, 1.6, 0.5, 0.5, 0.5, 0.5, 1.6, -0.5, 1.6, -0.5, 0.5, -1.6, 0.5, -1.6, -0.5, -0.5, -0.5], 0, 0, 1, 1, -0.4, 0.4, col);
  else b.shape('atMinus', [-1.6, -0.5, 1.6, -0.5, 1.6, 0.5, -1.6, 0.5], 0, 0, 1, 1, -0.4, 0.4, col);
  return {};
});

// A spin arrow (up or down): a fat arrow with a little curl of motion round it.
def('at_spin', (b, rng, o) => {
  const col = o.col || pick(rng, ['#a6ffd8', '#ffb3e6', '#fff0a0', '#d6c2ff']);
  b.inkGroup();
  b.tube([0, -2.0, 0], [0, 0.6, 0], 0.42, col, 10);
  b.cone(0, 0, 0.6, 2.2, 1.0, 0.02, col, 12);
  b.inkGroup(false);
  b.arc(0, -0.5, 0.5, 1.3, 0.24, C.white, 3.6, Math.PI * 1.5 - 1.8);
  void rng;
  return {};
});

// A soft flat cloud of light facing the viewer (no outlines).
def('at_cloud', (b, rng, o) => {
  const r = o.r || 14, cols = o.cols || ['#ffb3e6', '#d6c2ff'];
  b.glow();
  const n = 7 + Math.floor(rng() * 5);
  for (let i = 0; i < n; i++) {
    const a = rng() * TAU, d = rr(rng, 0, r * 0.6), s = rr(rng, 0.3, 0.6) * r;
    b.sph(Math.cos(a) * d, Math.sin(a) * d * 0.7, -i * 0.05, s, cols[i % cols.length], s * 0.8, 0.3, 28, 6);
  }
  b.glow(false);
  return {};
});

// An orbital lobe pair: two glowing teardrops meeting at a point (an electron cloud shape).
def('at_lobe', (b, rng, o) => {
  const r = o.r || 30, col = o.col || '#ffb3e6', col2 = tint(col, 0.35);
  b.glow();
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) {
    const t = (k + 1) / 6, x = s * r * (0.12 + t * 0.62), rad = r * 0.36 * Math.sin(t * Math.PI * 0.92 + 0.1);
    b.sph(x, 0, -k * 0.02, rad, k % 2 ? col2 : col, rad * 0.8, 0.3, 24, 6);
  }
  b.glow(false);
  return {};
});

// A little ball-and-stick molecule: water, carbon dioxide, methane or oxygen.
def('at_molec', (b, rng, o) => {
  const kind = o.kind || pick(rng, ['water', 'co2', 'methane', 'o2', 'water']);
  const O = '#ff6b6b', H = '#f4f4f8', Cc = '#55505e', stick = C.greyL;
  const atom = (x, y, z, r, c) => b.sph(x, y, z, r, c, r, r, 10, 6);
  const bond = (p, q) => b.tube(p, q, 0.22, stick, 6);
  if (kind === 'water') { atom(0, 0, 0, 1.4, O); for (const s of [-1, 1]) { bond([0, 0, 0], [s * 1.7, -1.3, 0]); atom(s * 1.7, -1.3, 0.2, 0.9, H); } }
  else if (kind === 'co2') { atom(0, 0, 0, 1.1, Cc); for (const s of [-1, 1]) { bond([0, 0, 0], [s * 2.3, 0, 0]); atom(s * 2.3, 0, 0, 1.25, O); } }
  else if (kind === 'methane') { atom(0, 0, 0, 1.2, Cc); for (const [x, y, z] of [[0, 1.9, 0], [1.8, -0.6, 0.4], [-1.8, -0.6, 0.4], [0, -0.6, -1.8]]) { bond([0, 0, 0], [x, y, z]); atom(x, y, z, 0.8, H); } }
  else { for (const s of [-1, 1]) atom(s * 1.1, 0, 0, 1.25, O); bond([-1.1, 0.25, 0.9], [1.1, 0.25, 0.9]); b.parts.pop(); }
  return {};
});

// A dotted arc of field line.
def('at_arc', (b, rng, o) => {
  const R = o.r || 6, a = rr(rng, 1.4, 2.6), col = o.col || pick(rng, ['#ffffff', '#fff3c4', '#d9f2ff', '#ffd6ec']);
  b.glow();
  const n = Math.round(R * a / 1.1);
  for (let i = 0; i <= n; i++) { const t = -a / 2 + i * a / n; b.sph(Math.sin(t) * R, Math.cos(t) * R - R, 0, 0.32, col, 0.32, 0.32, 6, 4); }
  b.glow(false);
  return {};
});

// A crystal lattice: a little cube of white balls joined by sticks.
def('at_lattice', (b, rng) => {
  const s = 1.6, col = pick(rng, ['#f3f5ff', '#e0f0ff', '#fff2f8']), stick = C.greyL;
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    b.tube([-s, i * 2 * s - s, j * 2 * s - s], [s, i * 2 * s - s, j * 2 * s - s], 0.15, stick, 5);
    b.tube([i * 2 * s - s, -s, j * 2 * s - s], [i * 2 * s - s, s, j * 2 * s - s], 0.15, stick, 5);
    b.tube([i * 2 * s - s, j * 2 * s - s, -s], [i * 2 * s - s, j * 2 * s - s, s], 0.15, stick, 5);
  }
  for (let k = 0; k < 8; k++) b.sph(k & 1 ? s : -s, k & 2 ? s : -s, k & 4 ? s : -s, 0.6, col, 0.6, 0.6, 8, 6);
  b.sph(0, 0, 0, 0.75, C.lilac, 0.75, 0.75, 10, 8);
  return {};
});

// A glass prism splitting a white beam into a rainbow.
def('at_prism', (b, rng) => {
  b.shape('atPrism', [0, 1.6, -1.5, -1.0, 1.5, -1.0], 0, 0, 1.4, 1.4, -1, 1, '#d9f4ff');
  b.glow();
  b.tube([-6.5, -1.5, 0], [-1.0, 0.2, 0], 0.22, '#ffffff', 6);
  const RAIN = ['#ff5a5a', '#ffa040', '#ffe14d', '#7ce060', '#58b8ff', '#a06bff'];
  RAIN.forEach((c, i) => b.tube([1.1, 0.1 - i * 0.12, 0], [6.5, -0.6 - i * 0.5, 0], 0.16, c, 5));
  b.glow(false);
  void rng;
  return {};
});

// A crinkly sheet of gold foil.
def('at_foil', (b, rng) => {
  const col = pick(rng, ['#f2c744', '#ffd75e', '#e8b93a']);
  for (let i = 0; i < 4; i++) b.box(-3 + i * 1.5, -2.6, -0.15 + (i % 2) * 0.2, -1.5 + i * 1.5, 2.6, 0.05 + (i % 2) * 0.2, i % 2 ? tint(col, -0.12) : col);
  b.box(-3.1, 2.6, -0.2, 3.1, 3.0, 0.3, C.woodD);
  return {};
});

// A particle track: a dotted line that bends where it bounced.
def('at_track', (b, rng, o) => {
  const col = o.col || pick(rng, ['#ffffff', '#ffe6a6', '#ffd0f0']), a = rr(rng, -1.2, 1.2);
  b.glow();
  for (let i = 0; i < 12; i++) b.sph(-7 + i * 0.6, 0, 0, 0.22, col, 0.22, 0.22, 6, 4);
  for (let i = 1; i < 9; i++) b.sph(Math.cos(a) * i * 0.6, Math.sin(a) * i * 0.6, 0, 0.22, col, 0.22, 0.22, 6, 4);
  b.glow(false);
  return {};
});

// A curly cloud-chamber track: a thin spiral of dots.
def('at_curl', (b, rng, o) => {
  const col = o.col || pick(rng, ['#ffffff', '#cfefff', '#ffe0f2']), sg = rng() < 0.5 ? 1 : -1;
  b.glow();
  for (let i = 0; i < 16; i++) { const t = i * 0.6, r = 3.2 * Math.exp(-i * 0.085); b.sph(Math.cos(t * sg) * r, Math.sin(t * sg) * r, 0, 0.24, col, 0.24, 0.24, 5, 3); }
  b.glow(false);
  return {};
});

// A counter for clicks from radiation: a box with a dial and a wand on a wire.
def('at_counter', (b, rng) => {
  const col = pick(rng, [C.orange, C.teal, C.navy]);
  b.box(-2.2, -1.3, -1, 2.2, 1.3, 1, col);
  b.box(-1.6, -0.6, 1, 0.6, 0.9, 1.15, C.cream);
  b.arc(-0.5, -0.35, 1.18, 0.9, 0.06, C.ink, 2.2, Math.PI / 2 - 1.1);
  b.tube([-0.5, -0.35, 1.22], [-0.05, 0.55, 1.22], 0.07, C.red, 5);
  b.cyl(1.4, 1.1, -0.2, 0.15, 0.32, C.dark, 8); b.cyl(1.4, 0, -0.2, 0.15, 0.32, C.red, 8);
  b.capsule([2.4, -0.5, 0], [4.2, -1.5, 0], 0.4, C.greyD);
  b.tube([2.2, 0.8, 0], [3.0, 1.4, 0], 0.08, C.dark, 5);
  void rng;
  return {};
});

// A compass: a round case with a red-and-white needle.
def('at_compass', (b, rng) => {
  b.push(RX90);
  b.cyl(0, 0, -0.4, 0.3, 2.0, pick(rng, [C.brown, C.navy, C.teal]), 22);
  b.cyl(0, 0, 0.3, 0.38, 1.7, C.cream, 22);
  b.pop();
  const a = rr(rng, 0, TAU);
  b.push(new M4().makeRotationZ(a));
  b.shape('atNeedle', [0, 1.4, 0.3, 0, -0.3, 0], 0, 0, 1, 1, 0.4, 0.55, C.red);
  b.shape('atNeedle', [0, 1.4, 0.3, 0, -0.3, 0], 0, 0, 1, -1, 0.4, 0.55, C.white);
  b.pop();
  b.sph(0, 0, 0.6, 0.18, C.ink, 0.18, 0.1, 6, 4);
  b.sph(0, 2.2, 0, 0.35, C.metal, 0.35, 0.35, 8, 6);
  return {};
});

// Iron filings: little dark dashes lined up along a curve.
def('at_filings', (b, rng) => {
  const R = rr(rng, 3, 5);
  for (let i = 0; i < 14; i++) {
    const t = -1.2 + i * 2.4 / 13 + rr(rng, -0.05, 0.05), x = Math.sin(t) * R, y = Math.cos(t) * R - R;
    b.tube([x - Math.cos(t) * 0.4, y + Math.sin(t) * 0.4, 0], [x + Math.cos(t) * 0.4, y - Math.sin(t) * 0.4, 0], 0.14, C.greyD, 4);
  }
  return {};
});

// A battery: a fat cell with a copper top and a plus.
def('at_battery', (b, rng) => {
  const col = pick(rng, [C.green, C.purple, C.orange, C.teal]);
  b.push(new M4().makeRotationZ(rr(rng, -0.4, 0.4)));
  b.cyl(0, 0, -2.2, 0.8, 1.15, col, 16);
  b.cyl(0, 0, 0.8, 2.0, 1.15, C.dark, 16);
  b.cyl(0, 0, 2.0, 2.45, 0.45, '#d9a066', 10);
  b.box(-0.45, -0.9, 1.05, 0.45, -0.7, 1.2, C.white); b.box(-0.1, -1.25, 1.05, 0.1, -0.35, 1.2, C.white);
  b.pop();
  return {};
});

// Energy levels: a little ladder of glowing rungs, one with a dot jumping up.
def('at_ladder', (b, rng) => {
  const col = pick(rng, [C.butter, C.mint, C.rose, C.sky]);
  for (let i = 0; i < 4; i++) b.tube([-2, -2.4 + i * 1.6 - i * i * 0.12, 0], [2, -2.4 + i * 1.6 - i * i * 0.12, 0], 0.2, col, 6);
  b.arc(0.6, -0.1, 0.2, 1.4, 0.12, C.white, 2.2, 0.2);
  b.cone(0, 0, 0, 0.8, 0.4, 0.02, C.white, 8);
  b.parts[b.parts.length - 1].m.premultiply(new M4().makeTranslation(-0.6, 1.2, 0.2));
  return {};
});

// A glowing beam bar (a laser ray), with a little emitter box.
def('at_beam', (b, rng, o) => {
  const col = o.col || pick(rng, ['#ff5a8a', '#6bff9a', '#ffe14d', '#7fd0ff']), L = o.r || 10;
  b.box(-1.4, -0.9, -0.9, 1.0, 0.9, 0.9, C.greyD);
  b.box(1.0, -0.4, -0.4, 1.5, 0.4, 0.4, C.metal);
  b.glow();
  b.tube([1.5, 0, 0], [1.5 + L, 0, 0], 0.28, col, 6);
  b.sph(1.5 + L, 0, 0, 0.7, C.white, 0.7, 0.7, 8, 6);
  b.glow(false);
  return {};
});

// A glass flask of bubbling liquid.
def('at_flask', (b, rng) => {
  const col = pick(rng, [C.lime, C.pink, C.sky, C.orange]);
  b.inkGroup();
  b.lathe('atFlaskL', [0.001, 0, 1.6, 0, 1.75, 0.5, 1.35, 1.2, 0.001, 1.2], col, 16);
  b.lathe('atFlaskG', [1.35, 1.2, 0.55, 2.4, 0.55, 3.4, 0.7, 3.6], '#e6f6ff', 16);
  b.inkGroup(false);
  b.glow();
  for (let i = 0; i < 3; i++) b.sph(rr(rng, -0.3, 0.3), 4.2 + i * 0.8, 0, 0.3 + i * 0.08, '#ffffff', 0.3 + i * 0.08, 0.3 + i * 0.08, 6, 4);
  b.glow(false);
  return {};
});

// A curved arrow (an electron jumping from one level to another).
def('at_jump', (b, rng, o) => {
  const col = o.col || pick(rng, [C.white, C.butter, C.mint]);
  b.arc(0, 0, 0, 2.6, 0.42, col, 2.4, 0.4);
  const a = 0.4 + 2.4;
  b.push(new M4().makeTranslation(Math.cos(a) * 2.6, Math.sin(a) * 2.6, 0).multiply(new M4().makeRotationZ(a)));
  b.cone(0, 0, -0.2, 1.4, 0.95, 0.02, col, 10);
  b.pop();
  void rng;
  return {};
});

// A soft glassy bubble with a shine (no face).
def('qu_bubble', (b, rng, o) => {
  const r = o.r || 2, col = o.col || pick(rng, ['#d9d0ff', '#cdeffd', '#ffd6ec', '#d8f8e6', '#fff1c4']);
  if (o.glow) b.glow();
  b.sph(0, 0, 0, r, col, r, r, 16, 10);
  b.patch(0, 0, 0, r, [-0.5, 0.6, 0.62], 0.28, C.white, 8);
  if (o.glow) b.glow(false);
  return {};
});

// ================================================================= quantum: things to find
// A quark: a round little ball in red, green or blue, with a face and two stubby feet.
def('qu_quark', (b, rng) => {
  const col = pick(rng, ['#ef4f4f', '#45c15a', '#3f86ef']);
  for (const s of [-1, 1]) b.sph(s * 0.9, -2.05, 0.4, 0.62, tint(col, -0.3), 0.36, 0.7, 8, 6);
  faceBall(b, 0, 0, 0, 2.2, col);
  b.cone(0, 0, 2.0, 3.0, 0.4, 0.02, tint(col, -0.2), 8);
  b.parts[b.parts.length - 1].m.premultiply(new M4().makeRotationZ(-0.4));
  return {};
});

// A cat peeking out of an open cardboard box.
def('qu_cat', (b, rng) => {
  const fur = pick(rng, [C.orange, '#8d8d99', '#3d3a44', C.cream, '#b07a4a']);
  const inner = fur === '#3d3a44' ? '#f6b6c8' : C.pink;
  b.box(-2.6, -2.6, -2.0, 2.6, 0.4, 2.0, C.card);
  b.push(new M4().makeTranslation(-2.6, 0.4, 0).multiply(new M4().makeRotationZ(0.5)));
  b.box(-2.0, -0.08, -2.0, 0, 0.08, 2.0, C.cardD); b.pop();
  b.push(new M4().makeTranslation(2.6, 0.4, 0).multiply(new M4().makeRotationZ(-0.6)));
  b.box(0, -0.08, -2.0, 1.9, 0.08, 2.0, C.cardD); b.pop();
  b.push(new M4().makeTranslation(0, 0.4, 2.0).multiply(new M4().makeRotationX(0.9)));
  b.box(-2.5, -0.08, 0, 2.5, 0.08, 1.4, C.card); b.pop();
  // head
  b.sph(0, 1.9, 0.6, 1.65, fur, 1.45, 1.4, 16, 10);
  for (const s of [-1, 1]) {
    b.cone(s * 0.95, 0.6, 2.7, 3.9, 0.6, 0.05, fur, 8);
    b.cone(s * 0.95, 0.75, 2.85, 3.6, 0.32, 0.05, inner, 6);
    b.capsule([s * 0.8, 0.45, 1.9], [s * 0.8, 0.45, 2.3], 0.42, fur);
    for (let k = 0; k < 2; k++) b.tube([s * 0.9, 1.6 - k * 0.22, 1.85], [s * 2.2, 1.75 - k * 0.45, 1.9], 0.03, C.ink, 3);
  }
  face(b, 0, 2.0, 1.95, 1.3, { cheeks: true });
  b.sph(0, 1.72, 2.02, 0.16, inner, 0.12, 0.1, 6, 4);
  return {};
});

// A die: a rounded cube with spots.
def('qu_dice', (b, rng) => {
  const [col, pip] = pick(rng, [[C.white, C.ink], [C.red, C.white], [C.white, C.red], [C.yellow, C.ink], ['#5aa0ff', C.white]]);
  const s = 1.8;
  b.box(-s, -s, -s, s, s, s, col);
  const P = { 1: [[0, 0]], 2: [[-0.5, -0.5], [0.5, 0.5]], 3: [[-0.5, -0.5], [0, 0], [0.5, 0.5]], 4: [[-0.5, -0.5], [0.5, 0.5], [-0.5, 0.5], [0.5, -0.5]], 5: [[-0.5, -0.5], [0.5, 0.5], [-0.5, 0.5], [0.5, -0.5], [0, 0]], 6: [[-0.5, -0.55], [-0.5, 0], [-0.5, 0.55], [0.5, -0.55], [0.5, 0], [0.5, 0.55]] };
  const faces = [[0, 0, 1, 1], [1, 0, 0, 3], [0, 1, 0, 2], [0, 0, -1, 6], [-1, 0, 0, 4], [0, -1, 0, 5]];
  for (const [nx, ny, nz, n] of faces) for (const [a, c] of P[n]) {
    const p = nx ? [nx * s, a * s * 1.1, c * s * 1.1] : ny ? [a * s * 1.1, ny * s, c * s * 1.1] : [a * s * 1.1, c * s * 1.1, nz * s];
    b.sph(p[0], p[1], p[2], nx ? 0.08 : 0.32, pip, ny ? 0.08 : 0.32, nz ? 0.08 : 0.32, 8, 4);
  }
  return {};
});

// A gluon spring: a bright coiled spring with a ball on each end.
const COIL = []; for (let i = 0; i <= 64; i++) { const t = i / 64; COIL.push([-2.6 + t * 5.2, Math.cos(t * TAU * 5) * 0.95, Math.sin(t * TAU * 5) * 0.95]); }
def('qu_gluon', (b, rng) => {
  const col = pick(rng, [C.lime, C.orange, '#ff5fc8', C.yellow, C.teal]);
  line(b, 'quCoil', COIL, 0.32, col, 120, 6);
  for (const s of [-1, 1]) b.sph(s * 3.0, 0, 0, 0.75, C.white, 0.75, 0.75, 10, 8);
  return {};
});

// A ghost particle: a little sheet ghost with a face and waving arms.
def('qu_ghost', (b, rng) => {
  const col = pick(rng, ['#f6f3ff', '#ffffff', '#efeaff']);
  b.inkGroup();
  b.lathe('quGhost', [0.001, 5.2, 1.2, 5.0, 1.9, 4.1, 2.05, 2.8, 2.15, 1.0, 2.3, 0], col, 18);
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; b.sph(Math.cos(a) * 1.95, 0.05, Math.sin(a) * 1.95, 0.55, col, 0.55, 0.55, 8, 6); }
  b.inkGroup(false);
  for (const s of [-1, 1]) b.capsule([s * 1.9, 3.0, 0.4], [s * 2.9, 4.1 - (s + 1) * 0.5, 0.6], 0.4, col);
  b.sph(-0.6, 3.75, 1.85, 0.3, C.ink, 0.38, 0.22, 8, 6); b.sph(0.6, 3.75, 1.85, 0.3, C.ink, 0.38, 0.22, 8, 6);
  b.sph(-0.52, 3.87, 2.03, 0.1, C.white, 0.1, 0.06, 6, 4); b.sph(0.68, 3.87, 2.03, 0.1, C.white, 0.1, 0.06, 6, 4);
  b.ring(0, 3.0, 2.13, 0.26, 0.09, C.ink, 10);
  for (const s of [-1, 1]) b.sph(s * 1.2, 3.25, 1.75, 0.32, '#d9c8ff', 0.24, 0.14, 6, 4);
  return {};
});

// A question mark.
def('qu_question', (b, rng) => {
  const col = pick(rng, [C.orange, '#ff5fc8', C.lime, C.purple, C.yellow, C.teal]);
  b.arc(0, 1.6, 0, 1.3, 0.48, col, 4.2, -1.55);
  b.tube([0, 0.3, 0], [0, -0.9, 0], 0.48, col, 12);
  b.sph(0, -2.0, 0, 0.6, col, 0.6, 0.6, 12, 8);
  return {};
});

// A golden crown with jewels.
def('qu_crown', (b, rng) => {
  const gold = pick(rng, ['#f2c744', '#ffd75e']);
  b.lathe('quCrownBand', [1.9, 0, 2.0, 0, 2.05, 1.3, 1.95, 1.3], gold, 20);
  for (let k = 0; k < 5; k++) {
    const a = Math.PI / 2 + k / 5 * TAU, x = Math.cos(a) * 1.95, z = Math.sin(a) * 1.95;
    b.cone(x, z, 1.2, 3.0, 0.62, 0.05, gold, 8);
    b.sph(x * 1.0, 3.05, z, 0.28, C.white, 0.28, 0.28, 6, 4);
    b.sph(x * 1.04, 0.65, z * 1.04, 0.34, pick(rng, [C.red, C.blue, C.green, C.pink]), 0.34, 0.34, 8, 6);
  }
  return {};
});

// A wormhole: a swirling purple portal in a glowing ring.
def('qu_wormhole', (b, rng) => {
  const col = pick(rng, [C.purple, '#7a4fd6', '#b04fd6']);
  b.ring(0, 0, 0, 2.7, 0.55, col, 28);
  b.push(RX90);
  b.cyl(0, 0, -0.3, 0.1, 2.5, '#2b1f4f', 24);
  b.pop();
  b.glow();
  for (let k = 0; k < 3; k++) b.arc(0, 0, 0.15 + k * 0.02, 0.7 + k * 0.6, 0.1, ['#ff9df0', '#b8a6ff', '#7fe0ff'][k], 3.4, k * 2.1);
  b.sph(0, 0, 0.2, 0.35, C.white, 0.35, 0.1, 8, 4);
  for (let k = 0; k < 4; k++) { const a = rr(rng, 0, TAU), r = rr(rng, 0.9, 2.0); b.sph(Math.cos(a) * r, Math.sin(a) * r, 0.2, 0.12, C.white, 0.12, 0.05, 6, 4); }
  b.glow(false);
  return {};
});

// ================================================================= quantum: scenery
// A closed loop of string, wobbling.
def('qu_loop', (b, rng, o) => {
  const col = o.col || pick(rng, ['#ff8ad8', '#8ad8ff', '#c6ff8a', '#ffd08a', '#d0a6ff']);
  const k = Math.floor(rng() * 3), n = 3 + k;
  const pts = [];
  for (let i = 0; i < 40; i++) { const t = i / 40 * TAU, r = 2.6 + Math.sin(t * n) * 0.6; pts.push([Math.cos(t) * r, Math.sin(t) * r, Math.sin(t * n) * 0.4]); }
  b.glow();
  line(b, 'quLoop' + n, pts, 0.28, col, 44, 5, true);
  b.glow(false);
  return {};
});

// A long rolling wave ribbon (the wave-function sea).
def('qu_wave', (b, rng, o) => {
  const col = o.col || pick(rng, ['#7fd8ff', '#9fb6ff', '#7ff0d8']), k = Math.floor(rng() * 3);
  const pts = [];
  for (let i = 0; i <= 30; i++) { const x = -8 + i * 16 / 30; pts.push([x, Math.sin(i / 30 * TAU * (1 + k * 0.5)) * 1.6 * Math.exp(-((x / 6) ** 2)), 0]); }
  b.glow();
  line(b, 'quWave' + k, pts, 0.42, col, 40, 6);
  b.glow(false);
  return {};
});

// A coin, flipping: heads (a star) or tails (a moon).
def('qu_coin', (b, rng) => {
  b.push(RX90);
  b.cyl(0, 0, -0.25, 0.25, 1.9, '#e8b93a', 20);
  b.pop();
  b.ring(0, 0, 0.26, 1.55, 0.1, '#c99a2a', 20);
  if (rng() < 0.5) b.shape('spark5c', starPts(5, 0.45), 0, 0, 0.9, 0.9, 0.25, 0.4, '#fff0a0');
  else b.arc(0, 0, 0.3, 0.7, 0.22, '#fff0a0', 3.6, 0.9);
  return {};
});

// A playing card with a big heart or diamond.
def('qu_card', (b, rng) => {
  b.box(-1.7, -2.4, -0.1, 1.7, 2.4, 0.1, C.white);
  const col = rng() < 0.7 ? C.red : C.ink;
  if (rng() < 0.5) b.shape('quHeart', [0, -1, 1, 0.1, 0.9, 0.7, 0.5, 0.95, 0, 0.6, -0.5, 0.95, -0.9, 0.7, -1, 0.1], 0, 0.1, 1, 1, 0.1, 0.25, col);
  else b.shape('quDiamond', [0, 1.1, 0.75, 0, 0, -1.1, -0.75, 0], 0, 0, 1, 1, 0.1, 0.25, col);
  b.sph(-1.15, 1.8, 0.15, 0.22, col, 0.22, 0.08, 6, 4); b.sph(1.15, -1.8, 0.15, 0.22, col, 0.22, 0.08, 6, 4);
  return {};
});

// A spinner board with coloured slices and an arrow.
def('qu_spinner', (b, rng) => {
  const cols = [C.red, C.yellow, C.green, C.blue, C.purple, C.orange];
  for (let k = 0; k < 6; k++) {
    const pts = [0, 0];
    for (let j = 0; j <= 4; j++) { const t = k / 6 * TAU + j / 4 * TAU / 6; pts.push(Math.cos(t), Math.sin(t)); }
    b.shape('quSlice' + k, pts, 0, 0, 2.4, 2.4, -0.2, 0.2, cols[k]);
  }
  b.push(new M4().makeRotationZ(rr(rng, 0, TAU)));
  b.shape('quArrow', [-0.25, -0.4, 0.25, -0.4, 0.15, 1.4, 0.45, 1.4, 0, 2.1, -0.45, 1.4, -0.15, 1.4], 0, 0, 1, 1, 0.2, 0.4, C.ink);
  b.pop();
  b.sph(0, 0, 0.45, 0.3, C.white, 0.3, 0.15, 8, 4);
  return {};
});

// A music note.
def('qu_note', (b, rng, o) => {
  const col = o.col || pick(rng, [C.pink, C.butter, C.mint, C.sky, C.lilac, C.white]), two = rng() < 0.4;
  b.sph(0, 0, 0, 0.85, col, 0.65, 0.55, 10, 8);
  b.tube([0.7, 0.1, 0], [0.7, 3.0, 0], 0.22, col, 6);
  if (two) { b.sph(2.2, 0.4, 0, 0.85, col, 0.65, 0.55, 10, 8); b.tube([2.9, 0.5, 0], [2.9, 3.4, 0], 0.22, col, 6); b.box(0.6, 2.7, -0.25, 3.0, 3.4, 0.25, col); }
  else b.box(0.6, 2.3, -0.25, 1.7, 3.0, 0.25, col);
  return {};
});

// A tuning fork, humming.
def('qu_fork', (b, rng) => {
  b.tube([0, -3.2, 0], [0, -0.6, 0], 0.25, C.metal, 8);
  b.arc(0, -0.3, 0, 0.7, 0.22, C.metal, Math.PI, Math.PI);
  for (const s of [-1, 1]) b.tube([s * 0.7, -0.3, 0], [s * 0.7, 2.6, 0], 0.22, C.metal, 8);
  b.glow();
  for (const s of [-1, 1]) for (let k = 0; k < 2; k++) b.arc(s * (1.2 + k * 0.6), 1.6, 0, 0.6 + k * 0.4, 0.08, C.white, 1.6, s > 0 ? -0.8 : Math.PI - 0.8);
  b.glow(false);
  void rng;
  return {};
});

// A clock, sometimes drooping as if time had gone soft.
def('qu_clock', (b, rng) => {
  const col = pick(rng, [C.sky, C.mint, C.rose, C.butter, C.lilac]), soft = rng() < 0.4;
  b.push(new M4().makeScale(1, soft ? 0.75 : 1, 1).multiply(new M4().makeRotationZ(soft ? 0.3 : 0)));
  b.push(RX90);
  b.cyl(0, 0, -0.35, 0.25, 2.2, col, 22);
  b.cyl(0, 0, 0.25, 0.32, 1.85, C.white, 22);
  b.pop();
  for (let k = 0; k < 12; k += 3) { const a = k / 12 * TAU; b.sph(Math.cos(a) * 1.5, Math.sin(a) * 1.5, 0.36, 0.14, C.ink, 0.14, 0.06, 6, 4); }
  const h = rr(rng, 0, TAU), m = rr(rng, 0, TAU);
  b.tube([0, 0, 0.4], [Math.cos(h) * 0.9, Math.sin(h) * 0.9, 0.4], 0.1, C.ink, 5);
  b.tube([0, 0, 0.45], [Math.cos(m) * 1.4, Math.sin(m) * 1.4, 0.45], 0.07, C.red, 5);
  b.pop();
  if (soft) b.capsule([1.6, -1.2, 0], [1.9, -2.6, 0], 0.4, col);
  return {};
});

// A spinning top.
def('qu_top', (b, rng) => {
  const col = pick(rng, [C.red, C.teal, C.orange, C.purple, C.green]);
  b.lathe('quTop', [0.001, 0, 0.3, 0.3, 1.9, 1.6, 2.0, 1.9, 1.2, 2.4, 0.001, 2.5], col, 18);
  b.ringFlat(0, 1.75, 0, 2.0, 0.14, C.white, 20);
  b.cyl(0, 0, 2.4, 3.6, 0.22, C.woodD, 8);
  b.glow();
  b.arc(0, 1.0, 0, 2.8, 0.08, C.white, 1.4, -0.4); b.arc(0, 1.0, 0, 2.8, 0.08, C.white, 1.4, Math.PI - 1.0);
  b.glow(false);
  return {};
});

// A linked pair: two hearts joined by a dotted thread (entangled).
def('qu_pair', (b, rng) => {
  const col = pick(rng, [C.pink, C.red, C.purple, C.orange]), L = rr(rng, 6, 9);
  const H = [0, -1, 1, 0.1, 0.9, 0.7, 0.5, 0.95, 0, 0.6, -0.5, 0.95, -0.9, 0.7, -1, 0.1];
  b.shape('quHeart', H, -L / 2, 0, 1.3, 1.3, -0.3, 0.3, col);
  b.shape('quHeart', H, L / 2, 0, 1.3, 1.3, -0.3, 0.3, col);
  b.glow();
  const n = Math.round(L / 0.7);
  for (let i = 1; i < n; i++) { const x = -L / 2 + i * L / n; b.sph(x, Math.sin(i / n * Math.PI) * 1.0, 0, 0.18, C.white, 0.18, 0.18, 6, 4); }
  b.glow(false);
  return {};
});

// A half-silvered mirror on a stand, with a beam splitting in two.
def('qu_mirror', (b, rng) => {
  b.push(new M4().makeRotationZ(Math.PI / 4));
  b.box(-2.2, -0.15, -0.9, 2.2, 0.15, 0.9, '#dff4ff');
  b.pop();
  b.tube([0, -3.2, 0], [0, -1.1, 0], 0.18, C.greyD, 6);
  b.cyl(0, 0, -3.5, -3.2, 1.0, C.greyD, 12);
  const col = pick(rng, ['#ff5a8a', '#6bff9a', '#ffe14d']);
  b.glow();
  b.tube([-6, 0, 0.4], [0, 0, 0.4], 0.16, col, 5);
  b.tube([0, 0, 0.4], [5, 0, 0.4], 0.16, col, 5);
  b.tube([0, 0, 0.4], [0, 4.5, 0.4], 0.16, col, 5);
  b.glow(false);
  return {};
});

// A bit of brick wall with a ball slipping through it (tunnelling).
def('qu_wall', (b, rng) => {
  const col = pick(rng, ['#d9775a', '#c9664f', '#e08a6a']);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
    const x = -2.1 + c * 1.45 + (r % 2) * 0.7;
    if (x + 1.35 > 2.4) continue;
    b.box(x, -2.4 + r * 1.2, -0.6, x + 1.35, -1.3 + r * 1.2, 0.6, r % 2 && c === 1 ? tint(col, -0.1) : col);
  }
  const bc = pick(rng, [C.sky, C.lime, C.butter]);
  b.sph(-3.2, 0, 0, 0.7, bc, 0.7, 0.7, 10, 8);
  b.sph(3.0, 0.3, 0, 0.7, bc, 0.7, 0.7, 10, 8);
  b.glow();
  for (let i = 0; i < 3; i++) b.sph(-4.3 - i * 0.7, 0, 0, 0.18, C.white, 0.18, 0.18, 6, 4);
  b.glow(false);
  return {};
});

// A floating maths symbol: psi, infinity, a bracket pair or a plank-ish h-bar.
def('qu_glyph', (b, rng, o) => {
  const col = o.col || pick(rng, [C.white, C.butter, C.mint, C.rose, C.sky]), kind = o.kind || pick(rng, ['psi', 'inf', 'ket', 'hbar']);
  const r = 0.34;
  b.glow();
  if (kind === 'psi') {
    b.tube([0, -2, 0], [0, 2, 0], r, col, 6);
    b.arc(0, 0.6, 0, 1.3, r, col, Math.PI, Math.PI);
    b.tube([-1.3, 0.6, 0], [-1.3, 1.8, 0], r, col, 6); b.tube([1.3, 0.6, 0], [1.3, 1.8, 0], r, col, 6);
  } else if (kind === 'inf') {
    b.ring(-1.1, 0, 0, 1.0, r, col, 18); b.ring(1.1, 0, 0, 1.0, r, col, 18);
  } else if (kind === 'ket') {
    b.tube([-1.4, -2, 0], [-1.4, 2, 0], r, col, 6);
    b.tube([0.2, 2, 0], [1.4, 0, 0], r, col, 6); b.tube([1.4, 0, 0], [0.2, -2, 0], r, col, 6);
  } else {
    b.tube([-0.8, -2, 0], [-0.8, 2, 0], r, col, 6);
    b.arc(0, -0.4, 0, 0.8, r, col, Math.PI, 0);
    b.tube([0.8, -0.4, 0], [0.8, -2, 0], r, col, 6);
    b.tube([-1.6, 0.9, 0], [0.4, 1.5, 0], r, col, 6);
  }
  b.glow(false);
  return {};
});

// A flat wobbly grid tile of space-time.
def('qu_grid', (b, rng, o) => {
  const col = o.col || pick(rng, ['#b8a6ff', '#8fe0ff', '#ffb8e6']), n = 3, s = 2.2;
  b.glow();
  for (let i = 0; i <= n; i++) {
    const a = [], c = [];
    for (let j = 0; j <= 8; j++) {
      const t = -n / 2 * s + j * n * s / 8, w = Math.sin(j / 8 * Math.PI) * 0.6;
      a.push([-n / 2 * s + i * s, t, w]); c.push([t, -n / 2 * s + i * s, w]);
    }
    line(b, 'quGridA' + i, a, 0.2, col, 10, 4); line(b, 'quGridB' + i, c, 0.2, col, 10, 4);
  }
  b.glow(false);
  void rng;
  return {};
});

// The "you are here" marker in the middle of the foam: a big glowing star on a pin.
def('qu_here', (b, rng, o) => {
  const r = o.r || 10;
  b.glow();
  for (let k = 0; k < 4; k++) b.sph(0, 0, -r * 0.3 - k, r * (2.4 - k * 0.45), ['#3a2f73', '#5a3f9a', '#8a5fd0', '#c79bff'][k], r * (2.4 - k * 0.45), r * 0.2, 32, 8);
  b.glow(false);
  b.shape('hereStar', starPts(5, 0.45), 0, 0, r, r, -r * 0.15, r * 0.15, '#ffe36a');
  b.shape('hereStar2', starPts(5, 0.45), 0, 0, r * 0.62, r * 0.62, r * 0.15, r * 0.25, '#fff6c8');
  face(b, 0, -r * 0.05, r * 0.27, r * 0.6);
  b.glow();
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; b.tube([Math.cos(a) * r * 1.2, Math.sin(a) * r * 1.2, 0], [Math.cos(a) * r * 1.7, Math.sin(a) * r * 1.7, 0], r * 0.05, '#fff0a8', 5); }
  b.glow(false);
  void rng;
  return {};
});
