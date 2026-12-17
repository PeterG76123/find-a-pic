// Zoom journey stage: the Cell. One big cartoon animal cell, cut open, fills the picture:
// the nucleus in the middle (where the DNA is: the way into the next stage), and round it
// eight districts, each with its own kind of organelle, split by the cytoskeleton's
// highways. The membrane wall runs round it all; outside, in the four corners, is the fluid
// between cells, with the neighbouring cells peeking in.
import { THREE, projU, projV } from '../gl.js';
import { B, C, mulberry32, rr, pick, tint } from '../kit.js';
import { V3, M4, TAU, VIEW, MBB, PW, PH, PIC, atUVy, randDir, T, S1, RZ, RX, RY, Stage, mod } from '../zoom-core.js';
import { CELL } from './kit-cell.js';

const SETS = [['ce_virus', 20], ['ce_motor', 20], ['ce_antibody', 20], ['ce_atp', 20], ['ce_bacterium', 20], ['ce_enzyme', 15], ['ce_phage', 12], ['ce_tardigrade', 10]];
const TYPES = SETS.map((s) => s[0]);
const CE = [368, 268]; // the cell's outline in the picture (half width, half height)
const R_NUC = 0.27, TW = 0.55, NW = 8; // the nucleus (share of the outline), the highways' twist, districts
const LANE = 6, MEMB = 16; // half a highway's width; how far the membrane wall reaches in
const THEMES = {
  mito: '#fbcf9f', rer: '#f5c4dc', golgi: '#c9e3f6', lyso: '#e0cff5',
  vac: '#c9eef0', ser: '#f6e4ad', skel: '#d6efc4', centro: '#f9cdc0',
};
const NAMES = { mito: 'Power plants', rer: 'Protein factory', golgi: 'Post office', lyso: 'Recycling', vac: 'Water tanks', ser: 'Fat works', skel: 'Scaffolding', centro: 'Control tower' };
const YAW = Math.atan2(VIEW.x, VIEW.z); // turns a model's front (+z) towards the camera
const FLOOR = 1.8; // top of the districts' floors

// Which section a picture point (u, v) is in, and how far it is from the section's edge.
// 0 the nucleus, 1-8 the districts, 9-12 the corners outside the cell.
function cellSections(a0) {
  const sec = (u, v) => {
    const x = u / CE[0], y = v / CE[1], rn = Math.hypot(x, y);
    if (rn >= 1) return { i: 9 + (u > 0 ? 1 : 0) + (v > 0 ? 2 : 0), edge: Math.min((rn - 1) * CE[1] - MEMB, PW / 2 - Math.abs(u), PH / 2 - Math.abs(v)) };
    if (rn < R_NUC) return { i: 0, edge: (R_NUC - rn) * CE[1] - 8 };
    const w = TAU / NW, phi = mod(Math.atan2(y, x) - TW * rn - a0, TAU), k = Math.floor(phi / w), f = phi - k * w;
    const side = Math.min(f, w - f) * rn * CE[1] / Math.sqrt(1 + (TW * rn) ** 2) - LANE;
    const rad = Math.min((rn - R_NUC) * CE[1] - 9, (1 - rn) * CE[1] - MEMB);
    return { i: 1 + k, edge: Math.min(side, rad) };
  };
  // a district's floor outline, set in from the highways
  const outline = (i) => {
    const k = i - 1, w = TAU / NW;
    const r0 = R_NUC + 9 / CE[1], r1 = 1 - MEMB / CE[1];
    const dphi = (rn) => LANE * Math.sqrt(1 + (TW * rn) ** 2) / (rn * CE[1]);
    const at = (rn, phi) => { const th = phi + TW * rn + a0; return [Math.cos(th) * rn * CE[0], Math.sin(th) * rn * CE[1]]; };
    const pts = [], N = 22, M = 22;
    for (let j = 0; j <= N; j++) { const rn = r0 + (r1 - r0) * j / N; pts.push(at(rn, k * w + dphi(rn))); }
    for (let j = 1; j < M; j++) pts.push(at(r1, k * w + dphi(r1) + (w - 2 * dphi(r1)) * j / M));
    for (let j = N; j >= 0; j--) { const rn = r0 + (r1 - r0) * j / N; pts.push(at(rn, (k + 1) * w - dphi(rn))); }
    for (let j = M - 1; j > 0; j--) pts.push(at(r0, k * w + dphi(r0) + (w - 2 * dphi(r0)) * j / M));
    return pts;
  };
  // a point along district i's middle (t from the nucleus out to the membrane), or a highway's
  const mid = (i, t, off = 0.5) => {
    const k = i - 1, w = TAU / NW, rn = R_NUC + 0.03 + (1 - R_NUC - 0.08) * t, th = (k + off) * w + TW * rn + a0;
    return [Math.cos(th) * rn * CE[0], Math.sin(th) * rn * CE[1]];
  };
  return { sec, outline, mid };
}

function buildCell(gl, seed) {
  const st = new Stage(gl, seed ^ 0xce11);
  const w = st.w, lay = mulberry32(seed ^ 0xce1a);
  const { sec, outline, mid } = cellSections(lay() * TAU);
  st.sec = sec;
  let avoid = null; // once the things to find are placed: their picture boxes, kept clear
  const put = (name, M, o, opt = {}) => st.put(name, M, o, avoid ? { avoid, ...opt } : opt);
  const plane = (u, v, y = 0) => { const p = atUVy(u, v, y); return [p.x, p.z]; };
  const ground = (u, v, y = FLOOR) => atUVy(u, v, y);

  const themes = Object.keys(THEMES);
  for (let i = themes.length - 1; i > 0; i--) { const j = Math.floor(lay() * (i + 1)); [themes[i], themes[j]] = [themes[j], themes[i]]; }
  const S = [];
  S[0] = { theme: 'nucleus', box: [-CE[0] * R_NUC, -CE[1] * R_NUC, CE[0] * R_NUC, CE[1] * R_NUC] };
  for (let i = 1; i <= NW; i++) {
    const pts = outline(i), us = pts.map((p) => p[0]), vs = pts.map((p) => p[1]);
    S[i] = { theme: themes[i - 1], pts, box: [Math.min(...us), Math.min(...vs), Math.max(...us), Math.max(...vs)] };
  }
  for (let q = 0; q < 4; q++) S[9 + q] = { theme: 'outside', box: [q & 1 ? 0 : -PW / 2, q & 2 ? 0 : -PH / 2, q & 1 ? PW / 2 : 0, q & 2 ? PH / 2 : 0] };
  for (const s of S) { s.track = []; s.mitos = []; }
  const P = (i, m = 8) => {
    const [u0, v0, u1, v1] = S[i].box;
    for (let t = 0; t < 300; t++) { const u = rr(lay, u0, u1), v = rr(lay, v0, v1), s = sec(u, v); if (s.i === i && s.edge >= m) return [u, v]; }
    return null;
  };
  const turnY = (wob = 0.9) => RY(YAW + rr(lay, -wob, wob));
  // n of a model in section i, standing on the floor (y = null) or floating (y = [lo, hi])
  const scatter = (i, name, n, o = () => ({}), opt = {}, y = null, s = () => 1) => {
    let k = 0;
    for (let t = 0; t < n * 5 && k < n; t++) {
      const p = P(i, opt.m ?? 4);
      if (!p) break;
      const oo = o();
      const M = y ? T(ground(p[0], p[1], rr(lay, y[0], y[1]))).multiply(new M4().makeRotationFromEuler(new THREE.Euler(lay() * TAU, lay() * TAU, lay() * TAU))).multiply(S1(s()))
        : T(ground(p[0], p[1], opt.floor ?? FLOOR)).multiply(turnY(Math.PI)).multiply(S1(s()));
      const r = put(name, M, oo, { k: 0.55, sec: i, ...opt });
      if (r) { k++; if (opt.onPut) opt.onPut(r, p); }
    }
    return k;
  };

  // ------------------------------------------------------------ floors and walls
  const ellipse = (cu, cv, ru, rv, n = 160) => { const pts = []; for (let j = 0; j < n; j++) { const a = j / n * TAU; pts.push(...plane(cu + Math.cos(a) * ru, cv + Math.sin(a) * rv)); } return pts; };
  // the neighbouring cells, round the corners
  // each is pushed out from the corner until there is a gap of fluid between it and our cell
  const NB = [0, 1, 2, 3].map((q) => {
    const sx = q & 1 ? 1 : -1, sy = q & 2 ? 1 : -1, r = [rr(lay, 230, 260), rr(lay, 165, 185)];
    let c = [sx * 400, sy * 300];
    const clear = () => { for (let j = 0; j < 64; j++) { const a = j / 64 * TAU, u = c[0] + Math.cos(a) * r[0], v = c[1] + Math.sin(a) * r[1]; if (Math.hypot(u / CE[0], v / CE[1]) < 1 + 40 / CE[1]) return false; } return true; };
    for (let t = 0; t < 60 && !clear(); t++) c = [c[0] * 1.02, c[1] * 1.02];
    return { c, r, col: ['#d7f0c6', '#fbe3b3', '#e6d3f6', '#ffd6dc'][q] };
  });
  {
    const b = new B();
    const m = 80;
    b.slab(`ce_fluid${seed}`, [-PW / 2 - m, -PH / 2 - m, PW / 2 + m, -PH / 2 - m, PW / 2 + m, PH / 2 + m, -PW / 2 - m, PH / 2 + m].reduce((a, _, j, arr) => (j % 2 ? a : a.concat(plane(arr[j], arr[j + 1]))), []), -5, 0, CELL.fluid);
    NB.forEach((nb, q) => b.slab(`ce_nb${seed}_${q}`, ellipse(nb.c[0], nb.c[1], nb.r[0], nb.r[1]), 0, 1.2, nb.col));
    b.slab(`ce_cyto${seed}`, ellipse(0, 0, CE[0], CE[1], 200), 0, 1.2, CELL.cyto);
    for (let i = 1; i <= NW; i++) b.slab(`ce_pad${seed}_${i}`, S[i].pts.flatMap(([u, v]) => plane(u, v)), 1.2, FLOOR, THEMES[S[i].theme]);
    b.slab(`ce_nuc${seed}`, ellipse(0, 0, CE[0] * R_NUC, CE[1] * R_NUC, 90), 1.2, 2.2, CELL.nucleo);
    st.raw(b);
  }
  // A wall of membrane round an ellipse: a fat yellow core with pink heads along both
  // sides, kept clear of other things by a row of spheres. part: only points in the picture.
  const membrane = (cu, cv, ru, rv, R = 2.4, n = 220, both = true) => {
    const b = new B(), pts = [];
    for (let j = 0; j <= n; j++) { const a = j / n * TAU; pts.push([cu + Math.cos(a) * ru, cv + Math.sin(a) * rv]); }
    const inPic = ([u, v]) => Math.abs(u) < PW / 2 + 25 && Math.abs(v) < PH / 2 + 25;
    b.inkGroup();
    for (let j = 0; j < n; j++) {
      if (!inPic(pts[j]) && !inPic(pts[j + 1])) continue;
      const p = ground(pts[j][0], pts[j][1], R), q = ground(pts[j + 1][0], pts[j + 1][1], R);
      b.tube(p.toArray(), q.toArray(), R, CELL.membIn, 10);
      b.sph(q.x, q.y, q.z, R, CELL.membIn, R, R, 10, 8);
    }
    b.inkGroup(false);
    // heads every few units along both faces
    let acc = 0;
    for (let j = 0; j < n; j++) {
      if (!inPic(pts[j])) continue;
      const p = ground(pts[j][0], pts[j][1], R), q = ground(pts[j + 1][0], pts[j + 1][1], R), d = q.clone().sub(p), L = d.length();
      const nrm = new V3(d.z, 0, -d.x).normalize();
      for (; acc < L; acc += R * 1.15) {
        const c = p.clone().addScaledVector(d, acc / L);
        for (const s of both ? [-1, 1] : [1]) b.sph(c.x + nrm.x * s * R * 0.95, c.y + R * 0.15, c.z + nrm.z * s * R * 0.95, R * 0.45, CELL.memb, R * 0.45, R * 0.45, 8, 6);
      }
      acc -= L;
      st.space.add(p.x, p.y, p.z, R * 1.6);
    }
    st.raw(b);
    return pts;
  };
  const mPts = membrane(0, 0, CE[0], CE[1], 4, 260);
  for (const nb of NB) membrane(nb.c[0], nb.c[1], nb.r[0], nb.r[1], 3.4, 200, false);
  // the nucleus's wall: two thin membranes with pores along the top
  const nPts = [];
  {
    const b = new B(), n = 90, R = 3.2;
    for (let j = 0; j <= n; j++) { const a = j / n * TAU; nPts.push([Math.cos(a) * CE[0] * R_NUC, Math.sin(a) * CE[1] * R_NUC]); }
    for (const [k, col] of [[1, '#a98ad8'], [0.965, '#c4a9ec']]) {
      b.inkGroup();
      for (let j = 0; j < n; j++) {
        const p = ground(nPts[j][0] * k, nPts[j][1] * k, 2.2 + R), q = ground(nPts[j + 1][0] * k, nPts[j + 1][1] * k, 2.2 + R);
        b.tube(p.toArray(), q.toArray(), R, col, 10); b.sph(q.x, q.y, q.z, R, col, R, R, 10, 8);
      }
      b.inkGroup(false);
    }
    st.raw(b);
    for (let j = 0; j < n; j += 6) {
      const p = ground(nPts[j][0] * 0.982, nPts[j][1] * 0.982, 2.2 + R * 2);
      st.put('ce_pore', T(p).multiply(RY(lay() * TAU)).multiply(S1(1.8)), {}, { solid: false });
      st.space.add(p.x, p.y - R, p.z, R * 1.8);
    }
  }
  // the highways: beaded microtubules along the lanes between districts, and one down the
  // middle of each district (where the motor proteins walk)
  const track = (pick2, i, store) => {
    const b = new B();
    let prev = null;
    for (let j = 0; j <= 48; j++) {
      const [u, v] = pick2(j / 48), p = ground(u, v, FLOOR + 2.2);
      if (prev) {
        b.tube(prev.toArray(), p.toArray(), 2.2, j % 2 ? CELL.track : CELL.trackD, 10);
        if (store) store.push({ p: prev.clone(), q: p.clone() });
        st.space.add(p.x, p.y, p.z, 2.6);
      }
      prev = p;
    }
    st.raw(b);
  };
  for (let i = 1; i <= NW; i++) {
    track((t) => mid(i, t, 0), i, null);
    track((t) => mid(i, 0.04 + t * 0.92, 0.5), i, S[i].track);
  }

  // ------------------------------------------------------------ the way in: DNA in the nucleus
  let home;
  {
    const hu = rr(lay, -20, 20), hv = rr(lay, -14, 14), p = ground(hu, hv, 2.2);
    st.put('ce_dnaHome', T(p).multiply(RY(YAW + Math.PI / 2 + rr(lay, -0.3, 0.3))), { r: 24 }, { solid: false, noGo: false });
    st.space.add(p.x, p.y + 6, p.z, 28);
    home = { u: projU(p.x, p.y + 6, p.z), v: projV(p.x, p.y + 6, p.z), r: 30 };
    st.noGo.push([home.u, home.v, 30]);
  }

  // ------------------------------------------------------------ the districts' organelles
  const FILL = {
    mito: (i) => { scatter(i, 'ce_mito', 14, () => ({ r: rr(lay, 16, 24), face: lay() < 0.35 }), { k: 0.72, m: 6, onPut: (r, p) => S[i].mitos.push(p) }); scatter(i, 'ce_mito', 10, () => ({ r: rr(lay, 8, 12), face: lay() < 0.2 }), { k: 0.7, onPut: (r, p) => S[i].mitos.push(p) }); scatter(i, 'ce_glyco', 10, () => ({ r: rr(lay, 1.6, 2.4) }), {}, [3, 12]); },
    rer: (i) => { scatter(i, 'ce_er', 8, () => ({ r: rr(lay, 26, 36) }), { k: 0.38, m: 6 }); scatter(i, 'ce_er', 6, () => ({ r: rr(lay, 14, 20) }), { k: 0.4 }); scatter(i, 'ce_ribo', 200, () => ({ r: rr(lay, 0.8, 1.1) }), { solid: false, m: 2 }, [2.5, 10]); },
    golgi: (i) => { scatter(i, 'ce_golgi', 5, () => ({ r: rr(lay, 24, 32) }), { k: 0.4, m: 6 }); scatter(i, 'ce_golgi', 5, () => ({ r: rr(lay, 12, 18) }), { k: 0.4 }); scatter(i, 'ce_vesicle', 90, () => ({ r: rr(lay, 1.5, 4), col: pick(lay, ['#9fd2f2', '#8fdcd2', '#ffe08a', '#ffc1d6']) }), {}, [3, 18]); },
    lyso: (i) => { scatter(i, 'ce_lyso', 18, () => ({ r: rr(lay, 6, 10), face: lay() < 0.3 }), { k: 0.55 }); scatter(i, 'ce_lyso', 14, () => ({ r: rr(lay, 3, 5) }), { k: 0.55 }); scatter(i, 'ce_perox', 12, () => ({ r: rr(lay, 3.5, 5.5) }), { k: 0.55 }); },
    vac: (i) => { scatter(i, 'ce_vacuole', 6, () => ({ r: rr(lay, 26, 40) }), { k: 0.45, m: 6 }); scatter(i, 'ce_vacuole', 8, () => ({ r: rr(lay, 10, 16) }), { k: 0.45 }); scatter(i, 'ce_fat', 16, () => ({ r: rr(lay, 3, 6) }), {}, [3, 12]); },
    ser: (i) => { scatter(i, 'ce_ser', 12, () => ({ r: rr(lay, 18, 26) }), { k: 0.4 }); scatter(i, 'ce_ser', 10, () => ({ r: rr(lay, 10, 14) }), { k: 0.4 }); scatter(i, 'ce_fat', 22, () => ({ r: rr(lay, 2.5, 5) }), {}, [3, 12]); },
    skel: (i) => { scatter(i, 'ce_actin', 50, () => ({}), { k: 0.38, m: 3 }, null, () => rr(lay, 2.4, 3.4)); scatter(i, 'ce_actin', 30, () => ({ col: '#c98ad8' }), { k: 0.38 }, null, () => rr(lay, 1.4, 2)); scatter(i, 'ce_mito', 4, () => ({ r: rr(lay, 10, 14) }), { k: 0.45 }); },
    centro: (i) => {
      const p = P(i, 22);
      if (p) {
        const c = ground(p[0], p[1], FLOOR);
        if (put('ce_centro', T(c).multiply(RY(lay() * TAU)).multiply(S1(4)), {}, { k: 0.5, sec: i })) {
          const b = new B(); // an aster of microtubules round it
          for (let k = 0; k < 14; k++) {
            const a = k / 14 * TAU, L = rr(lay, 40, 70), q = c.clone().add(new V3(Math.cos(a) * L, rr(lay, 2, 5), Math.sin(a) * L));
            if (sec(projU(q.x, q.y, q.z), projV(q.x, q.y, q.z)).i !== i) continue;
            b.tube(c.clone().add(new V3(Math.cos(a) * 16, 6, Math.sin(a) * 16)).toArray(), q.toArray(), 1.1, k % 2 ? CELL.track : CELL.trackD, 8);
          }
          st.raw(b);
        }
      }
      scatter(i, 'ce_vesicle', 60, () => ({ r: rr(lay, 1.5, 4) }), {}, [3, 16]);
      scatter(i, 'ce_mito', 6, () => ({ r: rr(lay, 12, 18) }), { k: 0.45, onPut: (r, q) => S[i].mitos.push(q) });
      scatter(i, 'ce_er', 3, () => ({ r: rr(lay, 16, 22) }), { k: 0.4 });
      scatter(i, 'ce_lyso', 6, () => ({ r: rr(lay, 4, 7) }), { k: 0.55 });
    },
  };
  for (let i = 1; i <= NW; i++) FILL[S[i].theme](i);
  // the nucleus: the nucleolus, curls of chromatin
  {
    const p = P(0, 14);
    if (p) put('ce_nucleolus', T(ground(p[0], p[1], 1.5)), { r: rr(lay, 16, 20) }, { k: 0.5, sec: 0 });
    scatter(0, 'ce_chromatin', 30, () => ({}), { k: 0.38, m: 3, floor: 2.2 }, null, () => rr(lay, 1.6, 2.2));
  }
  // outside: bits of the neighbours' insides, and collagen ropes in the gaps
  for (let q = 9; q <= 12; q++) {
    scatter(q, 'ce_collagen', 6, () => ({}), { k: 0.35, floor: 0.2 }, null, () => rr(lay, 1.8, 2.4));
    scatter(q, 'ce_mito', 3, () => ({ r: rr(lay, 12, 16) }), { k: 0.7, floor: 1.2 });
    scatter(q, 'ce_vacuole', 2, () => ({ r: rr(lay, 12, 18) }), { k: 0.45, floor: 1.2 });
    scatter(q, 'ce_golgi', 1, () => ({ r: rr(lay, 12, 16) }), { k: 0.4, floor: 1.2 });
    scatter(q, 'ce_lyso', 4, () => ({ r: rr(lay, 3, 5) }), { k: 0.55, floor: 1.2 });
  }
  // sugar trees and channels along the outside of the cell's membrane
  for (let j = 0, acc = 0; j < mPts.length - 1; j++) {
    const [u, v] = mPts[j], rn = 1 + 13 / CE[1];
    acc++;
    if (acc % 2 === 0) put('ce_sugarTree', T(ground(u * rn, v * rn, 0.2)).multiply(RY(lay() * TAU)).multiply(S1(rr(lay, 1.4, 2.1))), {}, { solid: false, margin: 4 });
    if (acc % 9 === 0) put('ce_channel', T(ground(u, v, 0)).multiply(S1(2)), {}, { solid: false, margin: 4 });
  }

  // ------------------------------------------------------------ the things to find
  const okFor = {
    ce_virus: () => true,
    ce_bacterium: (i) => i >= 9 || ['lyso', 'vac'].includes(S[i].theme),
    ce_motor: (i) => i >= 1 && i <= NW,
    ce_antibody: (i) => i >= 9 || (i >= 1 && lay() < 0.35),
    ce_atp: (i) => i <= NW,
    ce_enzyme: (i) => i <= NW,
    ce_phage: (i) => i >= 9,
    ce_tardigrade: (i) => i >= 9,
  };
  const order = [];
  for (let i = 0; i <= 12; i++) { const [u0, v0, u1, v1] = S[i].box; const n = Math.max(1, Math.round((u1 - u0) * (v1 - v0) / (i >= 9 ? 9000 : i === 0 ? 7000 : 14000))); for (let k = 0; k < n; k++) order.push(i); }
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(lay() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  let turn = 0;
  const nextSec = (type) => { for (let k = 0; k < order.length; k++) { const i = order[turn++ % order.length]; if (okFor[type](i)) return i; } return 9; };
  const facing = (p, sc, wob = 0.6, yw = 0.6) => T(p).multiply(MBB).multiply(RZ(rr(lay, -wob, wob))).multiply(RY(rr(lay, -yw, yw))).multiply(S1(sc));
  const onFloor = (i, h = 0) => { const p = P(i, 6); return p && ground(p[0], p[1], (i >= 9 ? 1.2 : i === 0 ? 2.2 : FLOOR) + h); };
  const floating = (i, lo = 4, hi = 16) => { const p = P(i, 6); return p && ground(p[0], p[1], rr(lay, lo, hi)); };
  st.placeTargets(TYPES, Object.fromEntries(SETS), (type) => {
    const i = nextSec(type), s = S[i];
    let M = null, ball;
    switch (type) {
      case 'ce_virus': { const p = floating(i, 4, 14); M = p && facing(p, rr(lay, 0.9, 1.25), 0.8); break; }
      case 'ce_bacterium': { const p = lay() < 0.5 ? onFloor(i, 1.15) : floating(i, 3, 10); M = p && T(p).multiply(turnY(0.8)).multiply(RZ(rr(lay, -0.25, 0.25))).multiply(S1(rr(lay, 0.85, 1.1))); break; }
      case 'ce_motor': {
        if (!s.track.length) break;
        const seg = pick(lay, s.track), f = lay(), p = seg.p.clone().lerp(seg.q, f), d = seg.q.clone().sub(seg.p);
        let a = Math.atan2(-d.z, d.x); // walk along the track
        if (Math.sin(a) * VIEW.x + Math.cos(a) * VIEW.z < 0) a += Math.PI; // ... the way that shows its face
        p.y += 2.1;
        const sc = rr(lay, 0.85, 1.05);
        M = T(p).multiply(RY(a)).multiply(S1(sc));
        ball = [p.x, p.y + 4.2 * sc, p.z, 2.3 * sc];
        break;
      }
      case 'ce_antibody': { const p = floating(i, 4, 14); M = p && facing(p, rr(lay, 0.95, 1.2), 1.2); break; }
      case 'ce_atp': {
        let p = null;
        if (s.mitos.length && lay() < 0.7) { const [u, v] = pick(lay, s.mitos), a = lay() * TAU, d = rr(lay, 12, 20); if (sec(u + Math.cos(a) * d, v + Math.sin(a) * d).i === i) p = ground(u + Math.cos(a) * d, v + Math.sin(a) * d * 0.75, FLOOR); }
        p = p || onFloor(i);
        M = p && T(p).multiply(turnY(0.7)).multiply(S1(rr(lay, 0.95, 1.25)));
        break;
      }
      case 'ce_enzyme': { const p = floating(i, 3, 12); M = p && facing(p, rr(lay, 0.95, 1.2), 0.4, 0.25); break; }
      case 'ce_phage': { const p = onFloor(i); M = p && T(p).multiply(turnY(0.6)).multiply(S1(rr(lay, 0.9, 1.1))); break; }
      case 'ce_tardigrade': { const p = onFloor(i); M = p && T(p).multiply(RY(YAW - Math.PI / 2 + rr(lay, -1.0, 1.0))).multiply(S1(rr(lay, 0.95, 1.2))); break; }
    }
    return M && { M, on: i <= NW ? (S[i].theme || 'nucleus') : 'outside', sec: i, ball };
  });

  // ------------------------------------------------------------ everything else, round the things to find
  avoid = w.targets.map((t) => t.pbAbs);
  for (let i = 0; i <= 12; i++) {
    const out = i >= 9, nuc = i === 0;
    const fl = out ? 1.2 : nuc ? 2.2 : FLOOR;
    scatter(i, 'ce_vesicle', nuc ? 30 : 90, () => ({ r: rr(lay, 1.2, 3.2) }), {}, [3, 18]);
    scatter(i, 'ce_protein', nuc ? 32 : 48, () => ({ r: rr(lay, 1.4, 2.4) }), {}, [2.5, 16]);
    scatter(i, 'ce_protein', nuc ? 18 : 34, () => ({ r: rr(lay, 1.5, 2.6) }), { floor: fl + 1 });
    scatter(i, 'ce_ribo', nuc ? 40 : out ? 0 : 90, () => ({ r: rr(lay, 0.8, 1.1) }), { solid: false, m: 2 }, [2.5, 12]);
    scatter(i, 'ce_glyco', out ? 6 : 12, () => ({ r: rr(lay, 1.6, 2.4) }), {}, [3, 14]);
    if (!nuc) scatter(i, 'ce_actin', out ? 6 : 12, () => ({}), { k: 0.38, floor: fl }, null, () => rr(lay, 1.8, 2.6));
    if (!out && !nuc) { scatter(i, 'ce_fat', 8, () => ({ r: rr(lay, 2.2, 4) }), {}, [3, 12]); scatter(i, 'ce_lyso', 4, () => ({ r: rr(lay, 3.5, 5.5) }), { k: 0.55 }); scatter(i, 'ce_mito', 2, () => ({ r: rr(lay, 8, 11) }), { k: 0.45 }); }
    if (out) { scatter(i, 'ce_protein', 30, () => ({ r: rr(lay, 1.4, 2.4) }), {}, [2, 10]); scatter(i, 'ce_glyco', 10, () => ({ r: rr(lay, 1.6, 2.4) }), {}, [2, 10]); scatter(i, 'ce_fat', 8, () => ({ r: rr(lay, 2, 3.5) }), {}, [2, 10]); scatter(i, 'ce_collagen', 8, () => ({}), { k: 0.35, floor: 0.2 }, null, () => rr(lay, 1.6, 2.2)); scatter(i, 'ce_vesicle', 40, () => ({ r: rr(lay, 2, 4.5), col: pick(lay, ['#ffe08a', '#c9f0d4', '#ffd3a8']) }), {}, [2, 12]); }
    if (nuc) scatter(0, 'ce_chromatin', 30, () => ({}), { k: 0.38, m: 2, floor: 2.2 }, null, () => rr(lay, 1.4, 2));
  }
  // a dusting of tiny dots everywhere (ions and small molecules)
  for (let k = 0, n = 0; k < 9000 && n < 1300; k++) {
    const u = rr(lay, -PW / 2, PW / 2), v = rr(lay, -PH / 2, PH / 2), s = sec(u, v);
    if (s.edge < 1) continue;
    if (put('ce_vesicle', T(ground(u, v, rr(lay, 2.5, 12))), { r: rr(lay, 0.45, 0.8), col: pick(lay, ['#ffffff', '#ffe9a8', '#c9f0ff', '#ffd1e0', '#d9ffd0']) }, { solid: false, margin: 2 })) n++;
  }

  return st.scene({ sky: parseInt(CELL.fluid.slice(1), 16), globeR: CE[1], home: { u: home.u - PIC.u0, v: home.v - PIC.v0, r: home.r }, sections: S.map((s) => s.theme) });
}

export const STAGE = {
  id: 'zoom-cell', version: 2, bestFrom: 1, name: 'The Cell', short: 'Cell',
  blurb: 'Inside a cell, cut open: the nucleus, power plants, a protein factory, the post office, recycling and highways between them.',
  targets: TYPES, perType: Object.fromEntries(SETS), active: 3, stars: [25 * 60, 45 * 60], sky: parseInt(CELL.fluid.slice(1), 16),
  build: buildCell,
};
void NAMES; void C; void tint; void randDir; void RX;
