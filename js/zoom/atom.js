// Zoom journey stage: the Atom. One giant cartoon atom fills the picture: a cluster of
// smiling protons and neutrons in the middle (the next stage is inside it), electron shells
// round it as glowing coloured bands cut into sections, three big orbits crossing them, and
// four little labs in the dark corners round the atom: light, magnets, sparks and gold foil.
import { B, C, mulberry32, rr, pick, tint, cached } from '../kit.js';
import { THREE } from '../gl.js';
import { V3, M4, Q, TAU, MBB, PW, PH, atUV, T, S1, RZ, RX, RY, Stage, stars } from '../zoom-core.js';
import './kit-atom.js';
import '../kit-space.js';

const SETS = [['at_electron', 20], ['at_photon', 20], ['at_magnet', 20], ['at_bolt', 20], ['at_bulb', 20], ['at_mini', 15], ['at_tile', 12], ['at_hazard', 10]];
const TYPES = SETS.map((s) => s[0]);
const SKY = '#1d1f45';
const AX = 405, AY = 300; // the atom's outline (half width, half height of its outer shell)
const R0 = 0.17, R1 = 0.38, R2 = 0.65, R3 = 0.97; // shell edges (share of the outline)
const LANE = 4; // half width of the glowing lanes between sections
const OFF2 = 0.5, OFF3 = 1.3; // where the sectors of shells 2 and 3 start (radians)
const NUC_R = 44; // the nucleus
// Section colours: deep, so the bright things to find stand out on them.
const SEC_COL = [null, '#6a2f6b', '#1f5f63', '#3a357f', '#6b4a24', '#2f5b3a', '#6b2d3d', '#27466f', '#5a2f7f'];
const PUFF = [null, ['#ff9ad8', '#d98ad6'], ['#7ff0d8', '#5fc8c0'], ['#a6a0ff', '#c8b8ff'], ['#ffc27a', '#ffdf9a'], ['#9ff08a', '#c6f5a0'], ['#ff8a9a', '#ffb3b3'], ['#8ac8ff', '#b3dcff'], ['#d08aff', '#e6b8ff']];
const CORNER = ['light', 'magnet', 'spark', 'foil']; // top left, top right, bottom left, bottom right

const mod = (a, n) => ((a % n) + n) % n;
// Which section picture point (u, v) (from the middle) is in, and how far from its edge.
function sec(u, v) {
  const x = u / AX, y = v / AY, rn = Math.hypot(x, y);
  if (rn >= R3) return { i: 9 + (u > 0 ? 1 : 0) + (v > 0 ? 2 : 0), edge: Math.min((rn - R3) * AY, PW / 2 - Math.abs(u), PH / 2 - Math.abs(v)) };
  if (rn < R0) return { i: 0, edge: (R0 - rn) * AY };
  if (rn < R1) return { i: 1, edge: Math.min(rn - R0, R1 - rn) * AY };
  const two = rn < R2, n = two ? 3 : 4, w = TAU / n;
  const phi = mod(Math.atan2(y, x) - (two ? OFF2 : OFF3), TAU), k = Math.floor(phi / w), f = phi - k * w;
  const side = Math.min(f, w - f) * rn * AY;
  const rad = (two ? Math.min(rn - R1, R2 - rn) : Math.min(rn - R2, R3 - rn)) * AY;
  return { i: (two ? 2 : 5) + k, edge: Math.min(side, rad) };
}
// Outline of a shell section (set in from the lanes), as picture points.
function outline(i) {
  const at = (rn, t) => [Math.cos(t) * rn * AX, Math.sin(t) * rn * AY];
  const pts = [];
  if (i === 1) return null;
  const two = i < 5, n = two ? 3 : 4, w = TAU / n, k = two ? i - 2 : i - 5, off = two ? OFF2 : OFF3;
  const r0 = (two ? R1 : R2) + LANE / AY, r1 = (two ? R2 : R3) - LANE / AY;
  const t0 = off + k * w, t1 = off + (k + 1) * w, N = 40;
  const dt = (rn) => LANE / (rn * AY);
  for (let j = 0; j <= N; j++) pts.push(at(r1, t0 + dt(r1) + (t1 - t0 - 2 * dt(r1)) * j / N));
  for (let j = N; j >= 0; j--) pts.push(at(r0, t0 + dt(r0) + (t1 - t0 - 2 * dt(r0)) * j / N));
  return pts;
}
const ellipse = (r, n = 96) => { const p = []; for (let j = 0; j < n; j++) { const a = j / n * TAU; p.push([Math.cos(a) * r * AX, Math.sin(a) * r * AY]); } return p; };
// A picture-plane polygon (picture points) as a flat shape facing the camera, at depth d.
function flat(b, key, pts, d, col, th = 1) {
  b.push(T(atUV(0, 0, d)).multiply(MBB));
  b.shape(key, pts.flatMap(([u, v]) => [u, -v]), 0, 0, 1, 1, 0, th, col);
  b.pop();
}

function buildAtom(gl, seed) {
  const st = new Stage(gl, seed ^ 0xa70a);
  const w = st.w, lay = mulberry32(seed ^ 0xa70b);
  st.sec = sec;
  let avoid = null;
  const put = (name, M, o, opt = {}) => st.put(name, M, o, avoid ? { avoid, ...opt } : opt);

  // ------------------------------------------------------------ section boxes and sizes
  const S = [];
  for (let i = 0; i <= 12; i++) S[i] = { box: [Infinity, Infinity, -Infinity, -Infinity], area: 0 };
  for (let u = -PW / 2 + 3; u < PW / 2; u += 6) for (let v = -PH / 2 + 3; v < PH / 2; v += 6) {
    const s = sec(u, v), o = S[s.i];
    if (s.edge < 2) continue;
    o.area += 36; o.box = [Math.min(o.box[0], u), Math.min(o.box[1], v), Math.max(o.box[2], u), Math.max(o.box[3], v)];
  }
  const P = (i, m = 6) => {
    const [u0, v0, u1, v1] = S[i].box;
    for (let t = 0; t < 200; t++) { const u = rr(lay, u0, u1), v = rr(lay, v0, v1), s = sec(u, v); if (s.i === i && s.edge >= m) return [u, v]; }
    return null;
  };
  const face = (p, s = 1, wob = 0.5) => T(p).multiply(MBB).multiply(RZ(rr(lay, -wob, wob))).multiply(S1(s));
  const spin = (p, s = 1) => T(p).multiply(MBB).multiply(RZ(lay() * TAU)).multiply(S1(s));
  const tumble = (p, s = 1) => new M4().compose(p, new Q().setFromEuler(new THREE.Euler(lay() * TAU, lay() * TAU, 0)), new V3(s, s, s));
  // n of a model in section i; make(p) gives [matrix, options] for a point p
  const scatter = (i, name, n, make, opt = {}, dr = [-8, 8]) => {
    let k = 0;
    for (let t = 0; t < n * 6 && k < n; t++) {
      const q = P(i, opt.m ?? 5);
      if (!q) break;
      const p = atUV(q[0], q[1], rr(lay, dr[0], dr[1]));
      const [M, o] = make(p);
      if (put(name, M, o || {}, { k: 0.55, sec: i, ...opt })) k++;
    }
    return k;
  };

  // ------------------------------------------------------------ the shells
  {
    const b = new B();
    flat(b, 'atBase', ellipse(R3 + 6 / AY, 160), -64, '#7466d0', 2);
    flat(b, 'atShell1d', ellipse(R1 - LANE / AY, 120), -62, SEC_COL[1], 1.5);
    for (let i = 2; i <= 8; i++) flat(b, 'atSec' + i, outline(i), -62, SEC_COL[i], 1.5);
    // soft rings of light along each shell's middle (no outlines)
    b.glow();
    for (const [r, col] of [[(R0 + R1) / 2, '#ff9ad8'], [(R1 + R2) / 2, '#9fe8ff'], [(R2 + R3) / 2, '#d6b8ff']]) {
      const g = cached('atShellLine', () => new THREE.TorusGeometry(1, 0.0035, 4, 160));
      b.push(T(atUV(0, 0, -59)).multiply(MBB));
      b.add(g, new M4().makeScale(r * AX, r * AY, 1), col);
      b.pop();
    }
    // the warm glow round the nucleus
    flat(b, 'atGlow1', ellipse((R0 + 0.02) * 0.98, 64).map(([u, v]) => [u * AY / AX, v]), -60, '#a04f8a', 1);
    flat(b, 'atGlow2', ellipse(R0 * 0.82, 64).map(([u, v]) => [u * AY / AX, v]), -59, '#e07aa0', 1);
    b.glow(false);
    st.raw(b);
  }

  // ------------------------------------------------------------ the nucleus (home)
  {
    const pts = [], n = 30;
    for (let k = 0; k < n; k++) { // a ball of nucleons, packed on a few spheres
      const t = Math.acos(1 - 2 * (k + 0.5) / n), a = k * 2.399963;
      const rad = k < 6 ? 12 : 28;
      pts.push(new V3(Math.sin(t) * Math.cos(a) * rad, Math.cos(t) * rad, Math.sin(t) * Math.sin(a) * rad));
    }
    pts.sort((p, q) => p.z - q.z);
    for (let k = 0; k < pts.length; k++) {
      const p = atUV(pts[k].x, -pts[k].y, pts[k].z + 10);
      st.put('at_nucleon', T(p).multiply(MBB).multiply(RZ(rr(lay, -0.4, 0.4))), { r: rr(lay, 10.5, 12), kind: k % 2 ? 'p' : 'n' }, { solid: false, noGo: false, margin: 2 });
    }
    st.space.add(...atUV(0, 0, 10).toArray(), NUC_R + 6);
    st.noGo.push([0, 0, NUC_R + 8]);
  }

  // ------------------------------------------------------------ three big orbits
  const ORBITS = [0, 1, 2].map((k) => ({ rx: 0.84 * AX, ry: 0.84 * AX * 0.33, a: k * Math.PI / 3 + 0.35, d: 22 }));
  const onOrbit = (o, t) => { const x = Math.cos(t) * o.rx, y = Math.sin(t) * o.ry; return [x * Math.cos(o.a) - y * Math.sin(o.a), x * Math.sin(o.a) + y * Math.cos(o.a)]; };
  {
    const b = new B();
    b.glow();
    for (const o of ORBITS) for (let j = 0; j < 520; j++) {
      const [u, v] = onOrbit(o, j / 520 * TAU);
      if (Math.hypot(u, v) < NUC_R + 12) continue;
      b.sph(...atUV(u, v, o.d).toArray(), 0.9, j % 26 < 2 ? '#ffffff' : '#a9e3ff', 0.9, 0.9, 6, 4);
    }
    b.glow(false);
    st.raw(b);
  }

  // ------------------------------------------------------------ what each section holds
  // Each section is filled from its own table of scenery, chosen at random spots until it is
  // full; one thing in each shell is its speciality and turns up much more often.
  const SPIN = new Set(['at_arc', 'at_jump', 'at_curl', 'at_track', 'at_filings', 'at_beam', 'supernova']);
  const TUMBLE = new Set(['at_lattice', 'at_molec']);
  const make = (name, p, pc) => {
    const s = rr(lay, 0.8, 1.5);
    if (name === 'sparkle') return [face(p, 1, 0.3), { r: rr(lay, 1.2, 3.2), col: lay() < 0.5 ? pick(lay, pc) : undefined }];
    if (name === 'qu_bubble') return [T(p), { r: rr(lay, 1, 3.4), col: pick(lay, pc) }];
    if (name === 'at_sign') return [face(p, s, 0.4), { col: pick(lay, pc) }];
    if (name === 'at_spin') return [T(p).multiply(MBB).multiply(RZ(lay() < 0.5 ? rr(lay, -0.3, 0.3) : Math.PI + rr(lay, -0.3, 0.3))).multiply(S1(s)), { col: pick(lay, pc) }];
    if (name === 'at_arc') return [spin(p), { r: rr(lay, 4, 9), col: lay() < 0.5 ? '#ffffff' : pick(lay, pc) }];
    if (name === 'supernova') return [spin(p), { r: rr(lay, 1.6, 2.6) }];
    if (SPIN.has(name)) return [spin(p, s), {}];
    if (TUMBLE.has(name)) return [tumble(p, s), {}];
    return [face(p, s, 0.35), {}];
  };
  const pickW = (tab) => { let t = 0; for (const k in tab) t += tab[k]; let r = lay() * t; for (const k in tab) { r -= tab[k]; if (r <= 0) return k; } return Object.keys(tab)[0]; };
  const fill = (i, tries, tab) => {
    const pc = [...(PUFF[i] || ['#c8b8ff', '#9fe8ff']), '#ffffff', '#fff0a0', '#ffd6ec'];
    for (let t = 0, fails = 0; t < tries && fails < 500; t++) {
      const q = P(i, 3);
      if (!q) break;
      const name = pickW(tab), [M, o] = make(name, atUV(q[0], q[1], rr(lay, -4, 4)), pc);
      if (put(name, M, o, { k: 0.55, sec: i })) fails = 0; else fails++;
    }
  };
  const SHELL = { sparkle: 3, at_sign: 2, qu_bubble: 1.6, at_spin: 1.1, at_arc: 0.8, at_jump: 0.9, at_curl: 1, at_molec: 1, at_lattice: 0.3 };
  const SPECIAL = ['at_lattice', 'at_jump', 'qu_bubble', 'at_arc', 'at_sign', 'at_curl', 'at_molec', 'at_spin'];
  for (let i = SPECIAL.length - 1; i > 0; i--) { const j = Math.floor(lay() * (i + 1)); [SPECIAL[i], SPECIAL[j]] = [SPECIAL[j], SPECIAL[i]]; }
  const TABLE = [null];
  for (let i = 1; i <= 8; i++) { const t = { ...SHELL }; t[SPECIAL[i - 1]] = (t[SPECIAL[i - 1]] + 0.4) * 2.5; TABLE[i] = t; }
  TABLE[9] = { at_prism: 0.5, at_beam: 1, sparkle: 3, qu_bubble: 1.2, at_sign: 0.8, at_jump: 0.6, at_spin: 0.5 }; // light
  TABLE[10] = { at_compass: 1.4, at_filings: 2.5, at_arc: 1.6, sparkle: 1.5, at_sign: 1, at_spin: 0.8 }; // magnets
  TABLE[11] = { at_battery: 1.4, at_sign: 3, sparkle: 3, at_jump: 1, at_curl: 0.8, at_spin: 0.8 }; // sparks
  TABLE[12] = { at_foil: 0.3, at_track: 2, at_counter: 0.3, at_flask: 1, at_lattice: 0.8, at_molec: 2, sparkle: 1.5 }; // gold foil lab
  // a rainbow in the light lab, big field loops in the magnet lab
  {
    const b = new B();
    b.glow();
    const RAIN = ['#ff5a5a', '#ffa040', '#ffe14d', '#7ce060', '#58b8ff', '#a06bff'];
    const g = cached('atRainArc', () => new THREE.TorusGeometry(1, 0.012, 4, 64, Math.PI * 0.5));
    RAIN.forEach((c, k) => { b.push(T(atUV(-PW / 2, -PH / 2, -47)).multiply(MBB).multiply(RZ(-Math.PI / 2))); b.add(g, new M4().makeScale(150 - k * 4, 150 - k * 4, 1), c); b.pop(); });
    for (let k = 0; k < 5; k++) for (let j = 0; j < 46; j++) {
      const t = j / 46 * Math.PI, R = 40 + k * 18, u = PW / 2 - 70 + Math.cos(t) * R, v = -PH / 2 + 10 + Math.sin(t) * R * 0.9;
      if (sec(u, v).i !== 10) continue;
      b.sph(...atUV(u, v, -47).toArray(), 0.55, '#ffd6ec', 0.55, 0.55, 6, 4);
    }
    b.glow(false);
    st.raw(b);
  }
  for (let i = 1; i <= 12; i++) fill(i, 500, TABLE[i]);

  // ------------------------------------------------------------ the things to find
  // Dealt round the sections in turn (bigger ones get more); a few go to the corner lab
  // they belong in, and electrons ride the big orbits.
  const order = [];
  for (let i = 1; i <= 12; i++) { const n = Math.max(1, Math.round(S[i].area / 4200)); for (let k = 0; k < n; k++) order.push(i); }
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(lay() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  let turn = 0;
  const HOME_CORNER = { at_magnet: 10, at_bulb: 9, at_bolt: 11, at_hazard: 12 };
  st.placeTargets(TYPES, Object.fromEntries(SETS), (type) => {
    let i = order[turn++ % order.length];
    if (HOME_CORNER[type] && lay() < 0.3) i = HOME_CORNER[type];
    const sz = rr(lay, 0.85, 1.1);
    if (type === 'at_electron' && lay() < 0.85) {
      for (let t = 0; t < 40; t++) {
        const o = pick(lay, ORBITS), [u, v] = onOrbit(o, lay() * TAU), s = sec(u, v);
        if (s.i === i && s.edge >= 6) return { M: face(atUV(u, v, o.d + 3), sz, 0.4), on: 'orbit', sec: i };
      }
    }
    const q = P(i, 7);
    if (!q) return null;
    const p = atUV(q[0], q[1], rr(lay, -2, 10));
    switch (type) {
      case 'at_photon': return { M: spin(p, sz), on: 'shell', sec: i };
      case 'at_magnet': case 'at_bolt': return { M: face(p, sz, 0.7), on: 'shell', sec: i };
      case 'at_mini': return { M: T(p).multiply(MBB).multiply(RZ(lay() * TAU)).multiply(RY(rr(lay, -0.4, 0.4))).multiply(S1(sz)), on: 'shell', sec: i };
      default: return { M: face(p, sz, 0.45), on: 'shell', sec: i };
    }
  });

  // ------------------------------------------------------------ fill round them
  avoid = w.targets.map((t) => t.pbAbs);
  for (let i = 1; i <= 12; i++) fill(i, 800, TABLE[i]);
  stars(st, lay, 1400, 100, (u, v) => atUV(u, v, rr(lay, -40, -20)), avoid);
  // glittering dust along the lanes between the sections
  for (let k = 0, n = 0; k < 20000 && n < 600; k++) {
    const u = rr(lay, -AX, AX), v = rr(lay, -AY, AY), s = sec(u, v);
    if (s.i === 0 || s.i >= 9 || s.edge > LANE * 0.8) continue;
    if (put('starDot', T(atUV(u, v, -50)), { r: rr(lay, 0.35, 0.8), col: pick(lay, ['#ffffff', '#fff3c4', '#ffd6ec', '#d9d0ff']) }, { solid: false, margin: 2 })) n++;
  }

  return st.scene({ sky: parseInt(SKY.slice(1), 16), globeR: R3 * AY, home: { u: PW / 2, v: PH / 2, r: NUC_R } });
}

export const STAGE = {
  id: 'zoom-atom', version: 2, bestFrom: 1, name: 'The Atom', short: 'Atom',
  blurb: 'One giant atom: smiling protons and neutrons in the middle, glowing electron shells round them, and four little labs in the dark corners.',
  targets: TYPES, perType: Object.fromEntries(SETS), active: 3, stars: [25 * 60, 45 * 60], sky: parseInt(SKY.slice(1), 16),
  build: buildAtom,
};
void tint; void C; void RY;
