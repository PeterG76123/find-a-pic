// Models for two Zoom journey stages: the Cell (inside a cut-open animal cell) and the
// Molecule (round a giant DNA helix). Same colouring-book style as everything else.
// Sizes are in picture units (a zoom stage's picture is about 840 x 630 units); the things
// to find are about 5 units across, like the galaxy's.
import { THREE } from '../gl.js';
import { C, def, pick, rr, tint, cached, TARGET_INFO } from '../kit.js';
import { starPts } from '../kit-space.js';

const V3 = THREE.Vector3, M4 = THREE.Matrix4, Q = THREE.Quaternion;
const TAU = Math.PI * 2;

export const CELL = {
  fluid: '#bfe3f2', cyto: '#f7d9c4', nucleo: '#cdb9f0', memb: '#f4a7b4', membIn: '#ffd28a',
  rib: '#7b4fa8', track: '#a9dc8c', trackD: '#5fae5a',
};
export const ATOM = { C: '#5b616b', O: C.red, H: C.white, N: C.blue, S: C.yellow, Na: C.purple, Cl: C.lime, Fe: C.orange, P: C.orange };

export const CELL_TARGETS = {
  ce_virus: { label: 'Viruses', icon: { rot: 0.785 } },
  ce_bacterium: { label: 'Bacteria', icon: { rot: 0.6 } },
  ce_motor: { label: 'Motor proteins', icon: { rot: 0.5 } },
  ce_antibody: { label: 'Antibodies', icon: { rot: 0.785 } },
  ce_atp: { label: 'ATP batteries', icon: { rot: 0.6 } },
  ce_enzyme: { label: 'Chomping enzymes', icon: { rot: 0.4 } },
  ce_phage: { label: 'Phages', icon: { rot: 0.6 } },
  ce_tardigrade: { label: 'Water bears', icon: { rot: 0.5 } },
};
export const MOLECULE_TARGETS = {
  mo_water: { label: 'Water molecules', icon: { rot: 0.785 } },
  mo_co2: { label: 'Carbon dioxide', icon: { rot: 0.4 } },
  mo_benzene: { label: 'Benzene rings', icon: { rot: 0.6 } },
  mo_salt: { label: 'Salt crystals', icon: { rot: 0.6 } },
  mo_ammonia: { label: 'Ammonia', icon: { rot: 0.785 } },
  mo_crown: { label: 'Sulfur crowns', icon: { rot: 0.5 } },
  mo_bucky: { label: 'Buckyballs', icon: { rot: 0.6 } },
  mo_sandwich: { label: 'Sandwich molecules', icon: { rot: 0.5 } },
};
Object.assign(TARGET_INFO, CELL_TARGETS, MOLECULE_TARGETS);

// ---------------------------------------------------------------- shared bits
const hemi = () => cached('ce_hemi', () => new THREE.SphereGeometry(1, 22, 9, 0, TAU, 0, Math.PI / 2));
const ico = () => cached('ce_ico', () => new THREE.IcosahedronGeometry(1, 0));
// Two shiny eyes and a smile on a face at (x, y, z) facing +z, s = face size.
function face(b, x, y, z, s, mood = 'smile') {
  for (const k of [-1, 1]) {
    b.sph(x + k * s * 0.36, y + s * 0.12, z, s * 0.2, C.white, s * 0.24, s * 0.1);
    b.sph(x + k * s * 0.33, y + s * 0.1, z + s * 0.08, s * 0.11, C.ink, s * 0.14, s * 0.06);
    b.sph(x + k * s * 0.3, y + s * 0.17, z + s * 0.13, s * 0.04, C.white);
    b.sph(x + k * s * 0.62, y - s * 0.16, z - s * 0.04, s * 0.13, C.rose, s * 0.09, s * 0.05);
  }
  if (mood === 'grin') b.sph(x, y - s * 0.2, z + s * 0.02, s * 0.2, C.ink, s * 0.12, s * 0.05);
  else b.arc(x, y - s * 0.12, z + s * 0.02, s * 0.22, s * 0.05, C.ink, 2.3);
}
// A ball-and-stick bond between two atoms (with an optional second line for a double bond).
function bond(b, p, q, r, col, dbl = false) {
  if (!dbl) { b.tube(p, q, r, col, 8); return; }
  const d = new V3(...q).sub(new V3(...p)), n = new V3(0, 0, 1).cross(d).normalize().multiplyScalar(r * 1.6);
  if (n.lengthSq() < 1e-6) n.set(0, r * 1.6, 0);
  b.tube([p[0] + n.x, p[1] + n.y, p[2] + n.z], [q[0] + n.x, q[1] + n.y, q[2] + n.z], r * 0.75, col, 8);
  b.tube([p[0] - n.x, p[1] - n.y, p[2] - n.z], [q[0] - n.x, q[1] - n.y, q[2] - n.z], r * 0.75, col, 8);
}
const atom = (b, p, r, col) => b.ball(p[0], p[1], p[2], r, col, r > 0.9 ? 18 : 12, r > 0.9 ? 12 : 8);

// ================================================================= the Cell: things to find
// A cute virus: a ball with knobbly spikes all round and a cheeky face (about 5 across, centred).
def('ce_virus', (b, rng) => {
  const [col, knob] = pick(rng, [[C.lime, C.red], [C.pink, C.yellow], [C.orange, C.blue], [C.teal, C.pink], [C.purple, C.lime], [C.red, C.butter]]);
  const r = 1.7;
  b.ball(0, 0, 0, r, col, 20, 14);
  for (let i = 0; i < 3; i++) b.patch(0, 0, 0, r, [rr(rng, -1, 1), rr(rng, -1, 1), -0.6], 0.25, tint(col, -0.2), 10);
  const n = 14;
  for (let i = 0; i < n; i++) {
    const y = 1 - 2 * (i + 0.5) / n, s = Math.sqrt(1 - y * y), a = i * 2.39996;
    const d = new V3(Math.cos(a) * s, y, Math.sin(a) * s);
    if (d.z > 0.75) continue; // keep the face clear
    const p0 = d.clone().multiplyScalar(r * 0.95), p1 = d.clone().multiplyScalar(r + 0.85);
    b.tube(p0.toArray(), p1.toArray(), 0.13, tint(col, -0.3), 6);
    b.sph(p1.x, p1.y, p1.z, 0.32, knob);
  }
  face(b, 0, 0.05, r * 0.93, 1.2, rng() < 0.5 ? 'grin' : 'smile');
  return { face: true };
});

// A rod-shaped bacterium with a wiggly tail and little hairs, smiling (about 6 long).
def('ce_bacterium', (b, rng) => {
  const col = pick(rng, [C.lime, C.yellow, C.purple, C.orange, C.teal, C.pink]);
  const v = Math.floor(rng() * 4);
  b.capsule([-1.8, 0, 0], [1.6, 0, 0], 1.15, col);
  for (let i = 0; i < 4; i++) b.patch(0, 0, 0, [2.9, 1.15, 1.15], [rr(rng, -0.9, 0.9), rr(rng, -1, 1), rr(rng, -1, 1)], 0.2, tint(col, -0.18), 8);
  for (let i = 0; i < 9; i++) {
    const x = rr(rng, -1.6, 1.4), a = rr(rng, 0, TAU);
    if (Math.sin(a) > 0.6 && x > 0.2) continue;
    const p = [x, Math.cos(a) * 1.1, Math.sin(a) * 1.1], q = [x + rr(rng, -0.2, 0.2), Math.cos(a) * 1.6, Math.sin(a) * 1.6];
    b.tube(p, q, 0.07, tint(col, -0.35), 5);
  }
  const k = [0.5, 0.7, 0.4, 0.6][v];
  b.curve('ce_flag' + v, [[-2.8, 0, 0], [-3.5, k, 0.1], [-4.2, -k, 0], [-4.9, k, -0.1], [-5.5, -k * 0.6, 0]], 0.13, tint(col, -0.35), 24);
  face(b, 1.4, 0.15, 1.12, 0.95);
  return { face: true };
});

// A motor protein walking on its two feet, holding a cargo bubble up over its head (about 6.5 tall).
def('ce_motor', (b, rng) => {
  const col = pick(rng, [C.orange, C.blue, C.red, C.purple, C.teal]);
  const cargo = pick(rng, [C.yellow, C.pink, C.lime, C.sky, C.butter]);
  const dk = tint(col, -0.25);
  // legs mid-stride and round boots
  b.capsule([0.25, 1.5, 0.2], [1.05, 0.45, 0.25], 0.3, col);
  b.capsule([-0.25, 1.5, -0.2], [-0.95, 0.45, -0.25], 0.3, col);
  b.sph(1.25, 0.35, 0.25, 0.5, dk, 0.35, 0.42);
  b.sph(-1.1, 0.35, -0.25, 0.5, dk, 0.35, 0.42);
  b.capsule([0, 1.75, 0], [0, 2.65, 0], 0.88, col);
  face(b, 0.0, 2.3, 0.86, 0.85);
  // arms up, holding the cargo
  b.capsule([0.7, 2.9, 0], [0.8, 4.35, -0.15], 0.22, dk);
  b.capsule([-0.7, 2.9, 0], [-0.8, 4.35, -0.15], 0.22, dk);
  // the cargo: a bubble tied up with ribbon like a parcel
  const cz = -0.7, ribbon = pick(rng, [C.red, C.purple, C.blue, C.green].filter((c) => c !== col));
  b.capsule([0.8, 4.35, -0.15], [0.55, 4.6, cz], 0.2, dk);
  b.capsule([-0.8, 4.35, -0.15], [-0.55, 4.6, cz], 0.2, dk);
  b.ball(0, 5.45, cz, 1.3, cargo, 20, 14);
  b.ring(0, 5.45, cz, 1.32, 0.1, ribbon, 24);
  b.ring(0, 5.45, cz, 1.32, 0.1, ribbon, 24); b.parts[b.parts.length - 1].m.multiply(new M4().makeRotationY(Math.PI / 2));
  b.sph(0, 6.8, cz, 0.28, ribbon); b.sph(-0.3, 6.9, cz, 0.2, ribbon, 0.14, 0.2); b.sph(0.3, 6.9, cz, 0.2, ribbon, 0.14, 0.2);
  return { face: true };
});

// An antibody: a bright Y with ball tips (about 5 tall).
def('ce_antibody', (b, rng) => {
  const [a, c] = pick(rng, [[C.yellow, C.orange], [C.blue, C.sky], [C.pink, C.red], [C.lime, C.green], [C.orange, C.yellow], [C.purple, C.pink]]);
  b.capsule([-0.22, 0, 0], [-0.22, 2.3, 0], 0.3, a);
  b.capsule([0.22, 0, 0], [0.22, 2.3, 0], 0.3, a);
  b.sph(0, 2.4, 0, 0.42, tint(a, -0.2));
  for (const s of [-1, 1]) {
    b.capsule([s * 0.25, 2.5, 0], [s * 1.75, 4.15, 0], 0.32, a);
    b.capsule([s * 0.65, 2.45, 0.32], [s * 2.05, 3.95, 0.32], 0.24, c);
    b.sph(s * 1.95, 4.35, 0.1, 0.38, c);
  }
  return {};
});

// ATP as a little battery with a lightning bolt and a happy face (about 4 tall).
def('ce_atp', (b, rng) => {
  const col = pick(rng, [C.green, C.orange, C.blue, C.red, C.purple]);
  b.cyl(0, 0, 0, 0.45, 1.1, C.greyD, 18);
  b.cyl(0, 0, 0.45, 3.1, 1.1, col, 18);
  b.cyl(0, 0, 3.1, 3.35, 1.1, C.greyL, 18);
  b.cyl(0, 0, 3.35, 3.75, 0.45, C.metal, 12);
  const bolt = [0.15, 1, -0.45, -0.05, -0.05, -0.05, -0.25, -1, 0.45, 0.15, 0.05, 0.15];
  b.shape('ce_bolt', bolt, 0, 1.9, 0.55, 0.85, 1.06, 1.18, C.yellow);
  b.sph(-0.55, 2.75, 0.98, 0.1, C.ink); b.sph(0.55, 2.75, 0.98, 0.1, C.ink);
  b.arc(0, 2.7, 1.04, 0.22, 0.045, C.ink, 2.2);
  return { face: true };
});

// An enzyme chomping like a ball with a big mouth, a crumb in front of it (about 4.5 across).
def('ce_enzyme', (b, rng) => {
  const col = pick(rng, [C.yellow, C.orange, C.pink, C.teal, C.lime]);
  const r = 1.7, open = rr(rng, 0.55, 0.75);
  b.inkGroup(); // the two jaws share one outline (they overlap behind the hinge)
  for (const s of [1, -1]) {
    const m = new M4().makeRotationZ(s * open).multiply(new M4().makeRotationX(s > 0 ? 0 : Math.PI)).scale(new V3(r, r, r));
    b.add(hemi(), m, col);
    b.push(new M4().makeRotationZ(s * open));
    b.cyl(0, 0, -0.04, 0.04, r * 0.96, '#b8414c', 22);
    if (s < 0) b.sph(r * 0.35, 0.08, 0, r * 0.45, C.pink, r * 0.12, r * 0.5);
    b.pop();
  }
  b.inkGroup(false);
  b.push(new M4().makeRotationZ(open));
  b.sph(-0.17, r * 0.55, r * 0.83, 0.32, C.white, 0.32, 0.16);
  b.sph(-0.1, r * 0.57, r * 0.83 + 0.12, 0.17, C.ink, 0.17, 0.08);
  b.pop();
  b.sph(r + 0.9, 0, 0, 0.42, pick(rng, [C.purple, C.blue, C.green]), 0.36, 0.4);
  b.sph(r + 1.5, 0.35, 0.1, 0.22, pick(rng, [C.purple, C.blue, C.green]));
  return { face: true };
});

// A phage: a gem-shaped head on a striped tail and six spidery legs (about 6.5 tall).
def('ce_phage', (b, rng) => {
  const [head, tail] = pick(rng, [[C.purple, C.orange], [C.teal, C.yellow], [C.orange, C.blue], [C.pink, C.teal], [C.blue, C.pink]]);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU + 0.3, k = [Math.cos(a), Math.sin(a)];
    b.tube([k[0] * 0.5, 1.45, k[1] * 0.5], [k[0] * 1.7, 1.0, k[1] * 1.7], 0.08, C.greyD, 5);
    b.tube([k[0] * 1.7, 1.0, k[1] * 1.7], [k[0] * 2.1, 0, k[1] * 2.1], 0.08, C.greyD, 5);
    b.sph(k[0] * 2.1, 0.05, k[1] * 2.1, 0.13, tail);
  }
  b.cyl(0, 0, 1.25, 1.55, 0.75, C.greyD, 6);
  b.cyl(0, 0, 1.55, 3.5, 0.32, tail, 10);
  for (let y = 1.85; y < 3.4; y += 0.4) b.cyl(0, 0, y, y + 0.14, 0.38, tint(tail, -0.25), 10);
  b.cyl(0, 0, 3.5, 3.75, 0.6, C.greyD, 8);
  b.add(ico(), new M4().makeTranslation(0, 5.0, 0).multiply(new M4().makeRotationY(0.4)).scale(new V3(1.45, 1.6, 1.45)), head);
  face(b, 0, 4.85, 1.55, 0.8);
  return { face: true };
});

// A tardigrade (water bear): a chubby bead-segmented body on eight stubby legs (about 5 long).
def('ce_tardigrade', (b, rng) => {
  const col = pick(rng, [C.peach, C.tan, '#f6b8a6', C.mint, '#f3d38a', C.lilac]);
  const dk = tint(col, -0.25);
  b.inkGroup();
  for (let i = 0; i < 4; i++) b.sph(-1.6 + i * 1.05, 1.3, 0, 1.05 - Math.abs(i - 1.6) * 0.06, col, 0.95, 0.95);
  b.sph(2.4, 1.3, 0, 0.85, col, 0.8, 0.8);
  b.inkGroup(false);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    const x = -1.7 + i * 1.12;
    b.capsule([x, 0.75, s * 0.6], [x + 0.1, 0.25, s * 0.85], 0.3, col);
    for (const k of [-1, 0, 1]) b.tube([x + 0.1 + k * 0.12, 0.08, s * 0.95], [x + 0.18 + k * 0.2, 0.0, s * 1.1], 0.04, C.ink, 4);
  }
  b.ring(3.15, 1.25, 0, 0.22, 0.08, dk, 12); b.parts[b.parts.length - 1].m.multiply(new M4().makeRotationY(Math.PI / 2));
  for (const s of [-1, 1]) { b.sph(2.75, 1.75, s * 0.45, 0.14, C.ink); b.sph(2.82, 1.8, s * 0.5, 0.05, C.white); }
  b.sph(2.7, 1.35, 0.7, 0.14, C.rose, 0.1, 0.05);
  return { face: true };
});

// ================================================================= the Cell: scenery
// A mitochondrion cut open: a bean-shaped shell with folds inside (o.r = half length).
def('ce_mito', (b, rng, o) => {
  const L = o.r || 7, W = L * 0.48, H = L * 0.32;
  const shell = pick(rng, ['#f7a35f', '#f9b06a', '#f49864']), inner = '#ffe0a8', fold = '#f7b26c';
  b.add(hemi(), new M4().makeTranslation(0, H, 0).multiply(new M4().makeRotationX(Math.PI)).scale(new V3(L, H, W)), shell);
  const t = L / 7;
  b.cyl(0, 0, H - 0.05 * t, H + 0.25 * t, L * 0.995, tint(shell, -0.15), 28, W * 0.995);
  b.cyl(0, 0, H + 0.2 * t, H + 0.3 * t, L * 0.9, inner, 28, W * 0.86);
  const n = Math.max(3, Math.round(L / 2.2));
  for (let i = 0; i < n; i++) {
    const x = -L * 0.72 + i * L * 1.44 / (n - 1), zz = W * 0.86 * Math.sqrt(Math.max(0, 1 - (x / (L * 0.9)) ** 2));
    const s = i % 2 ? 1 : -1;
    b.box(x - 0.28 * t, H + 0.25 * t, s > 0 ? -zz : -zz * 0.35, x + 0.28 * t, H + 1.2 * t, s > 0 ? zz * 0.35 : zz, fold);
  }
  if (o.face) face(b, L * 0.45, H * 0.6, W * 0.82, Math.min(2.2, W * 0.5));
  return {};
});

// Rough ER: curved stacked sacs dotted with ribosomes (o.r = size).
def('ce_er', (b, rng, o) => {
  const R = o.r || 9, t = R / 9, n = 3 + Math.floor(rng() * 2), span = rr(rng, 1.6, 2.4), a0 = rr(rng, 0, TAU);
  const col = pick(rng, ['#e7a6cf', '#d99ad6', '#f0afc2']);
  for (let k = 0; k < n; k++) {
    const r0 = R * (0.45 + k * 0.16), r1 = r0 + R * 0.1, y = k * 0.55 * t;
    const pts = [], m = 16;
    for (let j = 0; j <= m; j++) { const a = a0 + span * j / m; pts.push(Math.cos(a) * r1, Math.sin(a) * r1); }
    for (let j = m; j >= 0; j--) { const a = a0 + span * j / m; pts.push(Math.cos(a) * r0, Math.sin(a) * r0); }
    const key = `ce_er${Math.round(R)}_${k}_${Math.round(span * 10)}_${Math.round(a0 * 10)}`;
    b.slab(key, pts, y, y + 0.9 * t, k % 2 ? tint(col, 0.12) : col);
    b.cyl(Math.cos(a0) * (r0 + r1) / 2, Math.sin(a0) * (r0 + r1) / 2, y, y + 0.9 * t, R * 0.05, col, 10);
    b.cyl(Math.cos(a0 + span) * (r0 + r1) / 2, Math.sin(a0 + span) * (r0 + r1) / 2, y, y + 0.9 * t, R * 0.05, col, 10);
    for (let j = 0; j < 10 * t; j++) {
      const a = a0 + span * rng(), rad = rng() < 0.5 ? r1 + 0.15 * t : r0 - 0.15 * t;
      b.sph(Math.cos(a) * rad, y + 0.55 * t, Math.sin(a) * rad, 0.3 * t, CELL.rib);
    }
  }
  return {};
});

// Golgi: a stack of curved flat sacs getting smaller, little bubbles budding off (o.r = size).
def('ce_golgi', (b, rng, o) => {
  const R = o.r || 8, t = R / 8, a0 = rr(rng, 0, TAU), cols = pick(rng, [['#6fb7e8', '#9fd2f2'], ['#59c0b5', '#8fdcd2'], ['#7d9ef0', '#adc3f7']]);
  for (let k = 0; k < 5; k++) {
    const span = 2.0 - k * 0.22, r0 = R * (0.55 + k * 0.08), r1 = r0 + R * 0.12, y = k * 0.85 * t;
    const pts = [], m = 14;
    for (let j = 0; j <= m; j++) { const a = a0 - span / 2 + span * j / m; pts.push(Math.cos(a) * r1, Math.sin(a) * r1); }
    for (let j = m; j >= 0; j--) { const a = a0 - span / 2 + span * j / m; pts.push(Math.cos(a) * r0, Math.sin(a) * r0); }
    b.slab(`ce_go${Math.round(R)}_${k}_${Math.round(a0 * 10)}`, pts, y, y + 0.6 * t, cols[k % 2]);
    for (const s of [-1, 1]) { const a = a0 + s * span / 2, rm = (r0 + r1) / 2; b.sph(Math.cos(a) * rm, y + 0.3 * t, Math.sin(a) * rm, R * 0.07, cols[k % 2]); }
  }
  for (let j = 0; j < 6; j++) { const a = a0 + rr(rng, -1.3, 1.3), rad = R * rr(rng, 1.1, 1.4); b.sph(Math.cos(a) * rad, rr(rng, 0.5, 3) * t, Math.sin(a) * rad, rr(rng, 0.35, 0.7) * t, cols[j % 2]); }
  return {};
});

// A lysosome: a purple bubble with darker speckles, sometimes looking grumpy (o.r).
def('ce_lyso', (b, rng, o) => {
  const r = o.r || 3, col = pick(rng, ['#a77fd8', '#b58ae0', '#9a72cf']);
  b.ball(0, r, 0, r, col, 18, 12);
  for (let i = 0; i < 6; i++) b.patch(0, r, 0, r, [rr(rng, -1, 1), rr(rng, -0.2, 1), rr(rng, -1, 1)], rr(rng, 0.1, 0.2), tint(col, -0.25), 8);
  if (o.face) {
    for (const s of [-1, 1]) { b.sph(s * r * 0.3, r * 1.15, r * 0.9, r * 0.1, C.ink); b.box(s * r * 0.3 - r * 0.15, r * 1.32, r * 0.86, s * r * 0.3 + r * 0.15, r * 1.37, r * 0.9, C.ink); }
    b.box(-r * 0.18, r * 0.85, r * 0.97, r * 0.18, r * 0.9, r * 1.02, C.ink);
  }
  return {};
});
// A peroxisome: a pale green bubble with a crystal core showing.
def('ce_perox', (b, rng, o) => {
  const r = o.r || 2.2;
  b.ball(0, r, 0, r, '#bfe6a8', 16, 10);
  b.push(new M4().makeTranslation(0, r * 1.85, 0).multiply(new M4().makeRotationY(0.6)));
  b.box(-r * 0.4, -r * 0.3, -r * 0.4, r * 0.4, r * 0.3, r * 0.4, '#4fa86a');
  b.pop();
  return {};
});
// A vacuole: a big pale-blue bubble with a shine.
def('ce_vacuole', (b, rng, o) => {
  const r = o.r || 10;
  b.ball(0, r * 0.55, 0, [r, r * 0.6, r * 0.85], pick(rng, ['#cfeefc', '#d6f2ef', '#dfe8fb']), 32, 18);
  b.patch(0, r * 0.55, 0, [r, r * 0.6, r * 0.85], [-0.5, 0.7, 0.5], 0.3, C.white, 12);
  b.patch(0, r * 0.55, 0, [r, r * 0.6, r * 0.85], [-0.2, 0.85, 0.35], 0.12, C.white, 10);
  return {};
});
// A little bubble (vesicle) carrying stuff about (o.r).
def('ce_vesicle', (b, rng, o) => {
  const r = o.r || 1.2, col = o.col || pick(rng, ['#ffe08a', '#ffc1d6', '#c9f0d4', '#dcc9f5', '#ffd3a8', '#c8e7ff']);
  b.sph(0, 0, 0, r, col, r, r, 14, 10);
  if (r > 1.3 && rng() < 0.6) b.patch(0, 0, 0, r, [-0.4, 0.6, 0.6], 0.3, C.white, 8);
  if (r > 1.5 && rng() < 0.5) for (let i = 0; i < 3; i++) b.sph(rr(rng, -0.4, 0.4) * r, rr(rng, -0.4, 0.4) * r, r * 0.6, r * 0.15, tint(col, -0.3));
  return {};
});
// A lumpy protein: a few balls stuck together in soft colours.
def('ce_protein', (b, rng, o) => {
  const s = o.r || 1, n = 3 + Math.floor(rng() * 4);
  const cols = pick(rng, [['#f6b3a0', '#f9d3a7'], ['#b9d9f6', '#d4c4f2'], ['#c3e6b4', '#f2e2a3'], ['#f2b8d6', '#d7c0ee'], ['#a8e0d6', '#c9e3f8']]);
  let p = new V3();
  b.inkGroup();
  for (let i = 0; i < n; i++) {
    b.sph(p.x, p.y, p.z, s * rr(rng, 0.45, 0.7), cols[i % 2]);
    p = p.clone().add(new V3(rr(rng, -1, 1), rr(rng, -0.6, 0.6), rr(rng, -1, 1)).normalize().multiplyScalar(s * 0.65));
  }
  b.inkGroup(false);
  return {};
});
// A ribosome: two little lumps, dark purple (the dots all over the rough ER district).
def('ce_ribo', (b, rng, o) => {
  const s = o.r || 0.5;
  b.sph(0, 0, 0, s, CELL.rib); b.sph(s * 0.6, s * 0.7, 0, s * 0.65, tint(CELL.rib, 0.25));
  return {};
});
// A glycogen rosette: tiny pinkish-brown grains round a middle.
def('ce_glyco', (b, rng, o) => {
  const s = o.r || 1;
  b.sph(0, 0, 0, s * 0.45, '#c98a7a');
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; b.sph(Math.cos(a) * s * 0.75, rr(rng, -0.2, 0.2) * s, Math.sin(a) * s * 0.75, s * 0.32, i % 2 ? '#d9a08f' : '#e8b8a6'); }
  return {};
});
// A fat droplet: a yellow ball with a shine.
def('ce_fat', (b, rng, o) => {
  const r = o.r || 2;
  b.ball(0, 0, 0, r, '#ffe27a', 16, 10);
  b.patch(0, 0, 0, r, [-0.4, 0.7, 0.6], 0.32, '#fff6cf', 10);
  return {};
});
// Wiggly filaments (actin): a few cached shapes, two colours of beads twisted along them.
const FIL = Array.from({ length: 8 }, (_, v) => {
  const r = (k) => Math.sin(v * 12.9898 + k * 78.233) * 0.5 + 0.5;
  const pts = []; let x = 0, z = 0, a = r(0) * TAU;
  for (let k = 0; k < 7; k++) { pts.push([x, r(k + 20) * 1.5, z]); a += (r(k + 1) - 0.5) * 1.6; x += Math.cos(a) * 3; z += Math.sin(a) * 3; }
  return pts;
});
def('ce_actin', (b, rng, o) => {
  const v = Math.floor(rng() * FIL.length), col = o.col || pick(rng, ['#e98a8a', '#f0a96b', '#d98bc4']);
  b.curve('ce_fil' + v, FIL[v], 0.4, col, 30);
  b.curve('ce_filB' + v, FIL[v].map(([x, y, z], k) => [x + Math.sin(k * 2.1) * 0.35, y + Math.cos(k * 2.1) * 0.35, z]), 0.28, tint(col, 0.3), 30);
  return {};
});
// Smooth ER: a little net of bendy tubes.
def('ce_ser', (b, rng, o) => {
  const s = o.r || 6, t = s / 6, col = pick(rng, ['#f5c96f', '#f2b86a', '#efd57d']);
  const nodes = [[0, 0]];
  for (let i = 1; i < 6; i++) { const [x, z] = pick(rng, nodes); const a = rr(rng, 0, TAU); nodes.push([x + Math.cos(a) * s * 0.45, z + Math.sin(a) * s * 0.45]); b.tube([x, 0.6 * t, z], [nodes[i][0], 0.6 * t, nodes[i][1]], 0.55 * t, col, 8); }
  for (const [x, z] of nodes) b.sph(x, 0.6 * t, z, 0.75 * t, col);
  return {};
});
// The centrosome: two barrels of nine little rods, at right angles.
def('ce_centro', (b, rng) => {
  const col = '#7dc0a8', dk = '#4b9a82';
  for (const [rot, x] of [[0, -2.2], [1, 2.2]]) {
    b.push(new M4().makeTranslation(x, 2.2, 0).multiply(rot ? new M4().makeRotationZ(Math.PI / 2) : new M4()));
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; b.cyl(Math.cos(a) * 1.3, Math.sin(a) * 1.3, -2, 2, 0.32, i % 2 ? col : dk, 8); }
    b.cyl(0, 0, -0.3, 0.3, 0.5, dk, 8);
    b.pop();
  }
  return {};
});
// A channel in the membrane: a barrel of bright staves.
def('ce_channel', (b, rng) => {
  const col = pick(rng, [C.teal, C.blue, C.purple, C.green]);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.capsule([Math.cos(a) * 1.1, 0, Math.sin(a) * 1.1], [Math.cos(a) * 1.1, 4.2, Math.sin(a) * 1.1], 0.5, i % 2 ? col : tint(col, 0.25)); }
  return {};
});
// Sugar trees on the outside of the membrane: branching strings of beads.
def('ce_sugarTree', (b, rng, o) => {
  const col = pick(rng, ['#9ad46c', '#f2c35f', '#e88fb6', '#7fc8e8']);
  const grow = (p, d, n) => {
    if (n <= 0) return;
    const q = [p[0] + d[0], p[1] + d[1], p[2] + d[2]];
    b.tube(p, q, 0.12, tint(col, -0.3), 5); b.sph(q[0], q[1], q[2], 0.34, col);
    grow(q, [d[0] + rr(rng, -0.5, 0.5), 1, d[2] + rr(rng, -0.5, 0.5)], n - 1);
    if (rng() < 0.45) grow(q, [rr(rng, -1, 1), 0.8, rr(rng, -1, 1)], n - 2);
  };
  grow([0, 0, 0], [0, 1, 0], 4);
  return {};
});
// A nuclear pore: a ring with eight knobs, on the nucleus's wall.
def('ce_pore', (b, rng) => {
  b.ringFlat(0, 0, 0, 1.3, 0.38, '#8f6cc6', 16);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; b.sph(Math.cos(a) * 1.3, 0.25, Math.sin(a) * 1.3, 0.32, '#b391e0'); }
  return {};
});
// Chromatin: beaded purple threads (DNA wound on little spools) curling over the nucleus floor.
def('ce_chromatin', (b, rng) => {
  const v = Math.floor(rng() * FIL.length), col = pick(rng, ['#8a5cc4', '#a05cb8', '#7a5cd0']);
  b.curve('ce_chr' + v, FIL[v].map(([x, y, z]) => [x * 1.2, y * 0.6 + 0.6, z * 1.2]), 0.22, tint(col, 0.3), 30);
  for (let k = 0; k < FIL[v].length; k++) { const [x, y, z] = FIL[v][k]; b.sph(x * 1.2, y * 0.6 + 0.6, z * 1.2, 0.6, col, 0.45, 0.6); }
  return {};
});
// The nucleolus: a big dark speckled lump in the nucleus.
def('ce_nucleolus', (b, rng, o) => {
  const r = o.r || 9;
  b.ball(0, 0, 0, [r, r * 0.6, r * 0.85], '#6a3f9e', 28, 16);
  for (let i = 0; i < 12; i++) b.patch(0, 0, 0, [r, r * 0.6, r * 0.85], [rr(rng, -1, 1), rr(rng, 0, 1), rr(rng, -1, 1)], rr(rng, 0.06, 0.12), '#9a6fd0', 8);
  return {};
});
// Collagen ropes in the space between cells: two twisted strands.
def('ce_collagen', (b, rng) => {
  const v = Math.floor(rng() * FIL.length), col = pick(rng, ['#f3b6a6', '#f5d0a0', '#e9b9d8']);
  const P = FIL[v].map(([x, y, z]) => [x * 2, y * 0.6 + 1, z * 2]);
  b.curve('ce_colA' + v, P, 0.55, col, 40);
  b.curve('ce_colB' + v, P.map(([x, y, z], k) => [x + Math.sin(k * 1.7) * 0.7, y + Math.cos(k * 1.7) * 0.7, z]), 0.4, tint(col, -0.18), 40);
  return {};
});
// A big glowing loop of DNA: the way into the next stage, the Molecule.
def('ce_dnaHome', (b, rng, o) => {
  const L = o.r || 26, R = 4.2, turns = 2.6, n = 60;
  const A = [], Bp = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = -L + 2 * L * t, a = t * turns * TAU;
    A.push([x, 6 + Math.cos(a) * R, Math.sin(a) * R]); Bp.push([x, 6 + Math.cos(a + Math.PI) * R, Math.sin(a + Math.PI) * R]);
  }
  b.glow();
  b.cyl(0, 0, 0, 0.3, L * 1.25, '#fff3b8', 40, 12);
  b.cyl(0, 0, 0.3, 0.5, L * 1.1, '#fffbe0', 40, 9);
  b.glow(false);
  b.curve('ce_dnaA' + L, A, 0.85, '#ff9f43', 120);
  b.curve('ce_dnaB' + L, Bp, 0.85, '#ffd24a', 120);
  const pair = [[C.red, C.blue], [C.lime, C.purple], [C.blue, C.red], [C.purple, C.lime]];
  for (let i = 1; i < n; i += 2) {
    const p = A[i], q = Bp[i], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], pc = pair[(i >> 1) % 4];
    b.tube(p, m, 0.38, pc[0], 6); b.tube(m, q, 0.38, pc[1], 6);
  }
  return {};
});

// ================================================================= the Molecule: things to find
// Water: a big red oxygen with two white hydrogen ears, and a smile.
def('mo_water', (b, rng) => {
  atom(b, [0, 0, 0], 1.7, ATOM.O);
  for (const s of [-1, 1]) { const p = [s * 1.45, 1.25, 0]; b.tube([s * 0.8, 0.6, 0], p, 0.22, C.greyL, 6); atom(b, p, 1.0, ATOM.H); }
  face(b, 0, -0.15, 1.6, 1.15);
  return { face: true };
});
// Carbon dioxide: a straight rod, red - grey - red, with double bonds.
def('mo_co2', (b, rng) => {
  atom(b, [0, 0, 0], 1.25, ATOM.C);
  for (const s of [-1, 1]) { bond(b, [s * 1.0, 0, 0], [s * 2.6, 0, 0], 0.25, C.greyL, true); atom(b, [s * 3.3, 0, 0], 1.15, ATOM.O); }
  return {};
});
// Benzene: a flat hexagon of grey carbons with white hydrogens round it.
def('mo_benzene', (b, rng) => {
  const ring = pick(rng, [ATOM.C, ATOM.C, '#3e7cc4']);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU, a2 = (i + 1) / 6 * TAU, p = [Math.cos(a) * 2, 0, Math.sin(a) * 2], q = [Math.cos(a2) * 2, 0, Math.sin(a2) * 2];
    atom(b, p, 0.6, ring);
    bond(b, p, q, 0.18, C.greyL, false);
    if (i % 2) b.tube([p[0] * 0.78, 0, p[2] * 0.78], [q[0] * 0.78, 0, q[2] * 0.78], 0.12, C.greyL, 6);
    b.tube(p, [Math.cos(a) * 3.1, 0, Math.sin(a) * 3.1], 0.15, C.greyL, 6);
    atom(b, [Math.cos(a) * 3.3, 0, Math.sin(a) * 3.3], 0.45, ATOM.H);
  }
  return {};
});
// Salt: a little crystal cube of purple and green balls.
def('mo_salt', (b, rng) => {
  const k = 1.5;
  for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) for (let z = 0; z < 3; z++) {
    const na = (x + y + z) % 2 === 0, p = [(x - 1) * k, (y - 1) * k, (z - 1) * k];
    b.sph(p[0], p[1], p[2], na ? 0.5 : 0.72, na ? ATOM.Na : ATOM.Cl, na ? 0.5 : 0.72, na ? 0.5 : 0.72, 12, 8);
    if (x < 2) b.tube(p, [p[0] + k, p[1], p[2]], 0.09, C.greyL, 5);
    if (y < 2) b.tube(p, [p[0], p[1] + k, p[2]], 0.09, C.greyL, 5);
    if (z < 2) b.tube(p, [p[0], p[1], p[2] + k], 0.09, C.greyL, 5);
  }
  return {};
});
// Ammonia: a blue nitrogen on three white hydrogen legs, with a face.
def('mo_ammonia', (b, rng) => {
  atom(b, [0, 1.6, 0], 1.35, ATOM.N);
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5, p = [Math.cos(a) * 1.8, 0, Math.sin(a) * 1.8]; b.tube([0, 1.2, 0], p, 0.2, C.greyL, 6); atom(b, p, 0.75, ATOM.H); }
  face(b, 0, 1.65, 1.28, 0.9);
  return { face: true };
});
// A sulfur crown: eight yellow atoms in a zig-zag ring.
def('mo_crown', (b, rng) => {
  const pts = [];
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; pts.push([Math.cos(a) * 2.2, i % 2 ? 1.1 : 0, Math.sin(a) * 2.2]); }
  for (let i = 0; i < 8; i++) { atom(b, pts[i], 0.75, ATOM.S); b.tube(pts[i], pts[(i + 1) % 8], 0.2, '#d4a92a', 6); }
  return {};
});
// A buckyball: a round cage of carbon atoms joined by sticks, like a football.
const BUCKY = (() => {
  const g = new THREE.IcosahedronGeometry(2.4, 1), p = g.attributes.position, idx = [], verts = [];
  const key = (v) => v.toArray().map((x) => x.toFixed(3)).join(',');
  const map = new Map();
  for (let i = 0; i < p.count; i++) { const v = new V3().fromBufferAttribute(p, i), k = key(v); if (!map.has(k)) { map.set(k, verts.length); verts.push(v); } idx.push(map.get(k)); }
  const edges = new Set();
  for (let i = 0; i < idx.length; i += 3) for (const [a, c] of [[0, 1], [1, 2], [2, 0]]) { const x = idx[i + a], y = idx[i + c]; edges.add(x < y ? x + ',' + y : y + ',' + x); }
  let E = [...edges].map((e) => e.split(',').map(Number));
  // put the 12 five-way corners first
  const deg = verts.map(() => 0); for (const [i, j] of E) { deg[i]++; deg[j]++; }
  const order = verts.map((_, i) => i).sort((x, y) => deg[x] - deg[y]), at = new Map(order.map((o, k) => [o, k]));
  E = E.map(([i, j]) => [at.get(i), at.get(j)]);
  return { verts: order.map((o) => verts[o]), edges: E };
})();
def('mo_bucky', (b, rng) => {
  const acc = pick(rng, [C.red, C.orange, C.teal, C.purple, C.blue]);
  // the 12 corners of the cage (where its five-sided rings are) stand out in a bright colour
  BUCKY.verts.forEach((v, k) => b.sph(v.x, v.y, v.z, k < 12 ? 0.55 : 0.42, k < 12 ? acc : '#9aa3ad', undefined, undefined, 10, 7));
  for (const [i, j] of BUCKY.edges) b.tube(BUCKY.verts[i].toArray(), BUCKY.verts[j].toArray(), 0.08, C.greyL, 4);
  return {};
});
// A sandwich molecule (ferrocene): an orange iron atom between two flat five-sided rings.
def('mo_sandwich', (b, rng) => {
  const ring = pick(rng, [C.teal, C.green, C.pink]);
  atom(b, [0, 0, 0], 0.95, ATOM.Fe);
  for (const y of [-1.5, 1.5]) {
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * TAU + (y > 0 ? 0.3 : 0), a2 = (i + 1) / 5 * TAU + (y > 0 ? 0.3 : 0);
      const p = [Math.cos(a) * 1.6, y, Math.sin(a) * 1.6];
      atom(b, p, 0.5, ring);
      b.tube(p, [Math.cos(a2) * 1.6, y, Math.sin(a2) * 1.6], 0.16, tint(ring, -0.2), 6);
      b.tube(p, [Math.cos(a) * 2.5, y * 1.12, Math.sin(a) * 2.5], 0.12, C.greyL, 5);
      atom(b, [Math.cos(a) * 2.65, y * 1.15, Math.sin(a) * 2.65], 0.32, ATOM.H);
    }
    b.tube([0, y * 0.25, 0], [0, y * 0.85, 0], 0.14, C.greyL, 6);
  }
  return {};
});

// ================================================================= the Molecule: scenery
// An ion: one glowing ball with a + or - on it.
def('mo_ion', (b, rng, o) => {
  const r = o.r || 1.3, [col, sign] = o.kind || pick(rng, [['#ffb347', '+'], ['#6fd6e8', '+'], ['#ff8fc7', '-'], ['#c6e86a', '+'], ['#b9a6ff', '-']]);
  b.sph(0, 0, 0, r, col, r, r, 16, 10);
  b.box(-r * 0.45, -r * 0.1, r * 0.95, r * 0.45, r * 0.1, r * 1.02, C.white);
  if (sign === '+') b.box(-r * 0.1, -r * 0.45, r * 0.95, r * 0.1, r * 0.45, r * 1.02, C.white);
  b.glow(); b.sph(0, 0, 0, r * 1.5, tint(col, 0.5), r * 1.5, r * 1.5, 12, 8); b.glow(false);
  return {};
});
// A big see-through bubble with a shine.
def('mo_bubble', (b, rng, o) => {
  const r = o.r || 5;
  b.ball(0, 0, 0, r, pick(rng, ['#d9f3ff', '#e7ddff', '#dcfbe9', '#fff1d6']), 24, 16);
  b.patch(0, 0, 0, r, [-0.5, 0.6, 0.6], 0.28, C.white, 12);
  b.patch(0, 0, 0, r, [0.5, -0.4, 0.75], 0.1, C.white, 8);
  return {};
});
// A protein ribbon: a coiled spring (helix) running into a flat arrow (sheet).
const COILS = Array.from({ length: 6 }, (_, v) => {
  const pts = [], turns = 4 + (v % 3), H = 9 + v;
  for (let i = 0; i <= turns * 10; i++) { const a = i / 10 * TAU; pts.push([Math.cos(a) * 1.2 + Math.sin(i * 0.05 + v) * 0.6, i / (turns * 10) * H, Math.sin(a) * 1.2]); }
  return pts;
});
def('mo_ribbon', (b, rng, o) => {
  const v = Math.floor(rng() * COILS.length), col = pick(rng, ['#f07ab0', '#5fc8c0', '#f5a04a', '#8f7be8', '#7cc957']);
  b.curve('mo_coil' + v, COILS[v], 0.42, col, 200);
  const top = COILS[v][COILS[v].length - 1];
  b.tube([0, 0, 0], [0, -1.2, 0], 0.3, tint(col, -0.2), 6);
  b.push(new M4().makeTranslation(top[0], top[1], top[2]).multiply(new M4().makeRotationY(rr(rng, 0, TAU))));
  b.shape('mo_arrow', [0, -0.5, 3, -0.5, 3, -1.1, 4.6, 0, 3, 1.1, 3, 0.5, 0, 0.5], 0, 0, 1.1, 1.1, -0.18, 0.18, tint(col, 0.25));
  b.pop();
  return {};
});
// A string of beads (a long chain molecule) curling about, all one soft colour.
def('mo_beads', (b, rng, o) => {
  const col = pick(rng, ['#f3b8c8', '#bfe0b0', '#c7c4f3', '#f8d9a0', '#a9dbe8']), n = 9 + Math.floor(rng() * 8);
  let p = new V3(), d = new V3(1, 0, 0);
  for (let i = 0; i < n; i++) {
    b.sph(p.x, p.y, p.z, 0.55, i % 4 === 0 ? tint(col, -0.2) : col, 0.55, 0.55, 10, 8);
    const q = p.clone().add(d.clone().multiplyScalar(1.1));
    if (i < n - 1) b.tube(p.toArray(), q.toArray(), 0.14, tint(col, -0.3), 5);
    p = q; d.add(new V3(rr(rng, -0.6, 0.6), rr(rng, -0.4, 0.4), rr(rng, -0.6, 0.6))).normalize();
  }
  return {};
});
// A phospholipid: a round head with two wavy tails, standing in a row in the membrane shore.
def('mo_lipid', (b, rng, o) => {
  const col = o.col || pick(rng, ['#5f9de0', '#e86f8f', '#56bfa8']);
  b.sph(0, 6.2, 0, 1.05, col, 1.05, 1.05, 14, 10);
  for (const s of [-1, 1]) b.curve('mo_tail' + s, [[s * 0.45, 5.4, 0], [s * 0.7, 4.2, 0], [s * 0.3, 3.0, 0], [s * 0.7, 1.8, 0], [s * 0.4, 0.6, 0]], 0.22, '#f3d27a', 20);
  return {};
});
// A histone spool with DNA wrapped round it ("beads on a string").
def('mo_histone', (b, rng, o) => {
  const r = o.r || 3.5;
  b.ball(0, 0, 0, [r, r * 0.75, r], pick(rng, ['#f4b6d2', '#c9b8f2', '#b8e2f0']), 22, 14);
  b.ring(0, 0, 0, r * 1.04, 0.32, '#ff9f43', 28); b.parts[b.parts.length - 1].m.multiply(new M4().makeRotationX(Math.PI / 2 - 0.25));
  b.ring(0, 0.6, 0, r * 0.98, 0.32, '#ffd24a', 28); b.parts[b.parts.length - 1].m.multiply(new M4().makeRotationX(Math.PI / 2 + 0.2));
  return {};
});
// A big copying machine (polymerase): a lumpy blob with a clamp and a little face.
def('mo_machine', (b, rng, o) => {
  const r = o.r || 7, col = pick(rng, ['#8fd3a8', '#f2b679', '#a9b6f5', '#f29fb9']);
  b.inkGroup();
  b.sph(0, 0, 0, r, col, r * 0.8, r * 0.9, 22, 14);
  b.sph(r * 0.6, r * 0.45, 0, r * 0.55, col);
  b.sph(-r * 0.55, r * 0.35, r * 0.2, r * 0.5, col);
  b.inkGroup(false);
  b.ring(0, -r * 0.1, 0, r * 0.75, r * 0.14, tint(col, -0.25), 24);
  face(b, r * 0.15, r * 0.1, r * 0.86, r * 0.6);
  return {};
});
// A soft clump of small pastel balls (no sticks): background "stuff".
def('mo_clump', (b, rng, o) => {
  const s = o.r || 1.5, col = pick(rng, ['#f6d3e0', '#d8ecd0', '#dcd6f6', '#f8e6c2', '#cfe8f2']);
  b.inkGroup();
  for (let i = 0; i < 7; i++) b.sph(rr(rng, -1, 1) * s, rr(rng, -0.6, 0.6) * s, rr(rng, -1, 1) * s, s * rr(rng, 0.5, 0.8), col);
  b.inkGroup(false);
  return {};
});
// The way into the next stage: one big glowing atom with electron loops round it.
def('mo_bigAtom', (b, rng, o) => {
  const r = o.r || 9;
  b.push(new M4().makeTranslation(0, 0, -r * 1.3).multiply(new M4().makeRotationX(Math.PI / 2)));
  b.glow(); b.cyl(0, 0, -0.3, 0.3, r * 2.4, '#fff3b8', 40); b.cyl(0, 0, 0.3, 0.6, r * 2.0, '#fffbe0', 40); b.glow(false);
  b.pop();
  b.ball(0, 0, 0, r, '#7d8794', 32, 20);
  b.patch(0, 0, 0, r, [-0.4, 0.6, 0.7], 0.3, '#c9d0d8', 12);
  face(b, 0, 0, r * 0.95, r * 0.7);
  for (let k = 0; k < 3; k++) {
    b.push(new M4().makeRotationY(k * Math.PI / 3).multiply(new M4().makeRotationX(1.2)));
    b.glow(); b.ring(0, 0, 0, r * 1.75, 0.22, '#9fe6ff', 48); b.glow(false);
    b.sph(r * 1.75, 0, 0, 0.9, C.sky);
    b.pop();
  }
  for (let i = 0; i < 6; i++) b.shape('mo_spark4', starPts(4, 0.35), Math.cos(i) * r * 2.1, Math.sin(i * 1.7) * r * 1.6, 1.4, 1.4, r * 0.5, r * 0.5 + 0.3, C.yellow);
  return {};
});
