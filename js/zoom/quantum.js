// Zoom journey stage: the Quantum foam, the end of the journey (inside the atom's nucleus).
// The picture is a froth of big coloured bubbles, each its own little world: rolling waves,
// probability clouds, warped space, a casino of chance, the string orchestra, soft clocks,
// spinning tops, entangled pairs, tunnelling walls, beam splitters and floating symbols.
// In the middle, a glowing star marks "you are here": the smallest place of all.
import { B, mulberry32, rr, pick, tint } from '../kit.js';
import { THREE } from '../gl.js';
import { V3, M4, Q, TAU, MBB, PW, PH, atUV, T, S1, RZ, RX, RY, Stage, stars } from '../zoom-core.js';
import './kit-atom.js';
import '../kit-space.js';

const SETS = [['qu_quark', 20], ['qu_cat', 20], ['qu_dice', 20], ['qu_gluon', 20], ['qu_ghost', 20], ['qu_question', 15], ['qu_crown', 12], ['qu_wormhole', 10]];
const TYPES = SETS.map((s) => s[0]);
const SKY = '#170f33';
const RC = 165; // the middle bubble
const LANE = 4; // half width of the froth between bubbles
const FROTH = '#e9ddff';
const THEMES = {
  waves: '#1e5a6b', clouds: '#3b2a6e', warp: '#2a3e6b', chance: '#6b2a4a', strings: '#5a1e6b', clocks: '#6b4a1e',
  spins: '#2a6b3e', tangle: '#6b1e3a', tunnel: '#5a3a24', mirrors: '#1e6b5f', symbols: '#4a2a6b',
};
const PAL = {
  waves: ['#7fd8ff', '#7ff0d8'], clouds: ['#c8b8ff', '#ffb8e6'], warp: ['#8fe0ff', '#b8a6ff'], chance: ['#ffd08a', '#ff9ab8'], strings: ['#e0a6ff', '#ffb8e6'], clocks: ['#ffe39a', '#ffc27a'],
  spins: ['#a6ffb8', '#d8ff8a'], tangle: ['#ff9ab8', '#ffc2d6'], tunnel: ['#ffc29a', '#ffe0b8'], mirrors: ['#8affe0', '#b8fff0'], symbols: ['#d0b8ff', '#ffffff'],
};

// Bubble seeds: seven round the middle, four in the corners, nudged a little per journey.
function plan(seed) {
  const rng = mulberry32(seed ^ 0x9a17);
  const S = [];
  for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + rng() * 0.3; S.push([Math.cos(a) * 285 + rr(rng, -15, 15), Math.sin(a) * 215 + rr(rng, -12, 12)]); }
  for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) S.push([x * (PW / 2 - 40) + rr(rng, -10, 10), y * (PH / 2 - 35) + rr(rng, -8, 8)]);
  const th = Object.keys(THEMES);
  for (let i = th.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [th[i], th[j]] = [th[j], th[i]]; }
  return { seeds: S, themes: th };
}
// Which bubble picture point (u, v) is in (0 is the middle), and how far from its edge.
function sections(pl) {
  const S = pl.seeds;
  return (u, v) => {
    const r = Math.hypot(u, v), box = Math.min(PW / 2 - Math.abs(u), PH / 2 - Math.abs(v));
    if (r < RC) return { i: 0, edge: RC - r };
    let i1 = 0, d1 = Infinity, i2 = 0, d2 = Infinity;
    S.forEach(([x, y], i) => { const d = (u - x) ** 2 + (v - y) ** 2; if (d < d1) { i2 = i1; d2 = d1; i1 = i; d1 = d; } else if (d < d2) { i2 = i; d2 = d; } });
    const sep = Math.hypot(S[i1][0] - S[i2][0], S[i1][1] - S[i2][1]);
    return { i: 1 + i1, edge: Math.min((d2 - d1) / (2 * sep), r - RC, box) };
  };
}
// The outline of bubble i (clipped by its neighbours' halfway lines, set in from the froth).
function cellPoly(pl, i) {
  const S = pl.seeds, [sx, sy] = S[i];
  const m = LANE;
  let poly = [[-PW / 2 + m, -PH / 2 + m], [PW / 2 - m, -PH / 2 + m], [PW / 2 - m, PH / 2 - m], [-PW / 2 + m, PH / 2 - m]];
  S.forEach(([x, y], j) => {
    if (j === i) return;
    const nx = x - sx, ny = y - sy, L = Math.hypot(nx, ny), mx = (x + sx) / 2 - nx / L * m, my = (y + sy) / 2 - ny / L * m;
    const keep = (p) => (p[0] - mx) * nx + (p[1] - my) * ny <= 0;
    const out = [];
    for (let k = 0; k < poly.length; k++) {
      const a = poly[k], b = poly[(k + 1) % poly.length], ka = keep(a), kb = keep(b);
      if (ka) out.push(a);
      if (ka !== kb) { const da = (a[0] - mx) * nx + (a[1] - my) * ny, db = (b[0] - mx) * nx + (b[1] - my) * ny, t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    poly = out;
  });
  // round the corners, so the cells look like bubbles in a froth
  const out = [];
  for (let k = 0; k < poly.length; k++) {
    const a = poly[(k + poly.length - 1) % poly.length], b = poly[k], c = poly[(k + 1) % poly.length];
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const ta = Math.min(14 / la, 0.4), tc = Math.min(14 / lc, 0.4);
    const p1 = [b[0] + (a[0] - b[0]) * ta, b[1] + (a[1] - b[1]) * ta], p2 = [b[0] + (c[0] - b[0]) * tc, b[1] + (c[1] - b[1]) * tc];
    for (let j = 0; j <= 6; j++) { const t = j / 6, m = 1 - t; out.push([m * m * p1[0] + 2 * m * t * b[0] + t * t * p2[0], m * m * p1[1] + 2 * m * t * b[1] + t * t * p2[1]]); }
  }
  poly = out;
  return poly;
}
// A picture-plane polygon (picture points) as a flat shape facing the camera, at depth d.
function flat(b, key, pts, d, col, th = 1) {
  b.push(T(atUV(0, 0, d)).multiply(MBB));
  b.shape(key, pts.flatMap(([u, v]) => [u, -v]), 0, 0, 1, 1, 0, th, col);
  b.pop();
}
const circle = (r, n = 120) => { const p = []; for (let j = 0; j < n; j++) { const a = j / n * TAU; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return p; };

function buildQuantum(gl, seed) {
  const st = new Stage(gl, seed ^ 0x9a70);
  const w = st.w, lay = mulberry32(seed ^ 0x9a71);
  const pl = plan(seed), sec = sections(pl), NS = pl.seeds.length;
  st.sec = sec;
  const theme = (i) => (i === 0 ? 'middle' : pl.themes[i - 1]);
  let avoid = null;
  const put = (name, M, o, opt = {}) => st.put(name, M, o, avoid ? { avoid, ...opt } : opt);

  // ------------------------------------------------------------ bubble boxes and sizes
  const S = [];
  for (let i = 0; i <= NS; i++) S[i] = { box: [Infinity, Infinity, -Infinity, -Infinity], area: 0 };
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

  // ------------------------------------------------------------ the bubbles
  {
    const b = new B();
    flat(b, 'quBase', [[-PW / 2, -PH / 2], [PW / 2, -PH / 2], [PW / 2, PH / 2], [-PW / 2, PH / 2]], -66, '#b9a6ef', 1);
    for (let i = 0; i < NS; i++) flat(b, `quCell${seed}_${i}`, cellPoly(pl, i), -64, THEMES[pl.themes[i]], 1.5);
    flat(b, 'quMidRim', circle(RC + LANE, 140), -62, '#b9a6ef', 1);
    flat(b, 'quMid', circle(RC - LANE, 140), -61, '#2b2260', 1);
    b.glow();
    flat(b, 'quMid1', circle(RC * 0.7, 100), -60, '#3a2f7a', 0.5);
    flat(b, 'quMid2', circle(RC * 0.42, 80), -59.4, '#4a3a92', 0.5);
    b.glow(false);
    st.raw(b);
  }
  // the "you are here" star in the very middle
  st.put('qu_here', T(atUV(0, 0, 14)).multiply(MBB), { r: 13 }, { solid: false, noGo: false, margin: 2 });
  st.space.add(...atUV(0, 0, 14).toArray(), 26);
  st.noGo.push([0, 0, 34]);

  // ------------------------------------------------------------ what each bubble holds
  const SPIN = new Set(['qu_loop', 'qu_wave', 'qu_pair', 'at_arc', 'at_curl', 'qu_grid']);
  const make = (name, p, pc) => {
    const s = rr(lay, 0.8, 1.4);
    if (name === 'sparkle') return [face(p, 1, 0.3), { r: rr(lay, 1.2, 3.2), col: lay() < 0.6 ? pick(lay, pc) : undefined }];
    if (name === 'qu_bubble') return [T(p), { r: rr(lay, 0.9, 3.2), col: pick(lay, pc) }];
    if (name === 'qu_glyph' || name === 'qu_note' || name === 'at_sign') return [face(p, s, 0.45), { col: pick(lay, pc) }];
    if (name === 'qu_loop' || name === 'qu_wave') return [spin(p, s), { col: pick(lay, pc) }];
    if (name === 'qu_grid') return [T(p).multiply(MBB).multiply(RZ(lay() * TAU)).multiply(RX(rr(lay, -0.5, 0.5))).multiply(S1(s * 0.9)), { col: pick(lay, pc) }];
    if (name === 'at_arc') return [spin(p), { r: rr(lay, 4, 8), col: pick(lay, pc) }];
    if (name === 'qu_coin') return [T(p).multiply(MBB).multiply(RY(rr(lay, -1.2, 1.2))).multiply(RZ(rr(lay, -0.4, 0.4))).multiply(S1(s)), {}];
    if (name === 'qu_top' || name === 'qu_mirror') return [T(p).multiply(MBB).multiply(RZ(rr(lay, -0.35, 0.35))).multiply(RX(0.35)).multiply(S1(s)), {}];
    if (SPIN.has(name)) return [spin(p, s), {}];
    if (name === 'at_molec') return [tumble(p, s), {}];
    return [face(p, s, 0.4), {}];
  };
  const pickW = (tab) => { let t = 0; for (const k in tab) t += tab[k]; let r = lay() * t; for (const k in tab) { r -= tab[k]; if (r <= 0) return k; } return Object.keys(tab)[0]; };
  const BASE = { sparkle: 2.4, qu_bubble: 2.2, qu_glyph: 0.9, qu_loop: 0.6, at_arc: 0.5, at_curl: 0.6, qu_note: 0.25 };
  const SPECIAL = {
    middle: { sparkle: 2, qu_bubble: 1.5, qu_glyph: 0.8 },
    waves: { qu_wave: 4, qu_bubble: 2 },
    clouds: { qu_bubble: 4, at_curl: 2, sparkle: 2 },
    warp: { qu_grid: 2.4, at_arc: 2, qu_clock: 0.4 },
    chance: { qu_coin: 2.2, qu_card: 2, qu_spinner: 1 },
    strings: { qu_loop: 3.2, qu_note: 2.4, qu_fork: 0.7 },
    clocks: { qu_clock: 3, at_spin: 0.4 },
    spins: { qu_top: 2.6, at_spin: 2 },
    tangle: { qu_pair: 2.5, qu_loop: 0.8 },
    tunnel: { qu_wall: 1.6, at_curl: 1 },
    mirrors: { qu_mirror: 1.4, sparkle: 2 },
    symbols: { qu_glyph: 4, at_sign: 1.5 },
  };
  const TABLE = [];
  for (let i = 0; i <= NS; i++) { const t = { ...BASE }; for (const [k, v] of Object.entries(SPECIAL[theme(i)])) t[k] = (t[k] || 0) + v; TABLE[i] = t; }
  const fill = (i, tries) => {
    const pc = [...(PAL[theme(i)] || ['#c8b8ff', '#ffe39a']), '#ffffff', '#fff0a0'];
    for (let t = 0, fails = 0; t < tries && fails < 500; t++) {
      const q = P(i, 3);
      if (!q) break;
      const name = pickW(TABLE[i]), [M, o] = make(name, atUV(q[0], q[1], rr(lay, -4, 4)), pc);
      if (put(name, M, o, { k: 0.55, sec: i })) fails = 0; else fails++;
    }
  };
  // probability clouds: soft glows behind, in the cloud bubble and a few elsewhere
  for (let i = 1; i <= NS; i++) {
    const n = theme(i) === 'clouds' ? 8 : 0;
    for (let k = 0, m = 0; k < 30 && m < n; k++) {
      const q = P(i, 12);
      if (q && st.put('at_cloud', T(atUV(q[0], q[1], -50)).multiply(MBB), { r: rr(lay, 8, 16), cols: ['#a98fe8', '#c9a6f0', '#8f7fd8'] }, { solid: false, sec: i, margin: 2 })) m++;
    }
  }
  for (let i = 0; i <= NS; i++) fill(i, Math.round(S[i].area / 95));

  // ------------------------------------------------------------ the things to find
  // Dealt round the bubbles in turn (bigger ones get more); some go where they belong:
  // dice to the casino, ghosts to the tunnelling walls, wormholes to warped space.
  const order = [];
  for (let i = 0; i <= NS; i++) { const n = Math.max(1, Math.round(S[i].area / 4200)); for (let k = 0; k < n; k++) order.push(i); }
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(lay() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  let turn = 0;
  const HOME = { qu_dice: 'chance', qu_ghost: 'tunnel', qu_wormhole: 'warp', qu_gluon: 'strings', qu_cat: 'clocks' };
  const homeOf = (th) => 1 + pl.themes.indexOf(th);
  st.placeTargets(TYPES, Object.fromEntries(SETS), (type) => {
    let i = order[turn++ % order.length];
    if (HOME[type] && lay() < 0.3) i = homeOf(HOME[type]);
    const q = P(i, 7);
    if (!q) return null;
    const p = atUV(q[0], q[1], rr(lay, -2, 10)), sz = rr(lay, 0.85, 1.1);
    switch (type) {
      case 'qu_dice': return { M: tumble(p, sz * 0.95), on: theme(i), sec: i };
      case 'qu_gluon': return { M: spin(p, sz), on: theme(i), sec: i };
      case 'qu_crown': case 'qu_cat': return { M: T(p).multiply(MBB).multiply(RX(0.35)).multiply(RZ(rr(lay, -0.3, 0.3))).multiply(S1(sz)), on: theme(i), sec: i };
      default: return { M: face(p, sz, 0.45), on: theme(i), sec: i };
    }
  });

  // ------------------------------------------------------------ fill round them
  avoid = w.targets.map((t) => t.pbAbs);
  for (let i = 0; i <= NS; i++) fill(i, Math.round(S[i].area / 78));
  stars(st, lay, 1200, 80, (u, v) => atUV(u, v, rr(lay, -45, -25)), avoid);
  // froth: little shiny bubbles all along the walls between the big bubbles
  for (let k = 0, n = 0; k < 30000 && n < 900; k++) {
    const u = rr(lay, -PW / 2, PW / 2), v = rr(lay, -PH / 2, PH / 2), s = sec(u, v);
    if (s.edge > LANE * 0.9) continue;
    if (put('qu_bubble', T(atUV(u, v, -40)), { r: rr(lay, 0.6, 2.2), col: pick(lay, [FROTH, '#ffffff', '#ffe0f4', '#dff4ff']), glow: true }, { solid: false, margin: 1 })) n++;
  }

  return st.scene({ sky: parseInt(SKY.slice(1), 16), globeR: RC, home: null });
}

export const STAGE = {
  id: 'zoom-quantum', version: 2, bestFrom: 1, name: 'The Quantum Foam', short: 'Quantum',
  blurb: 'The smallest place of all: a froth of bubbling worlds full of waves, clouds, dice, cats in boxes and wormholes. The end of the journey!',
  targets: TYPES, perType: Object.fromEntries(SETS), active: 3, stars: [25 * 60, 45 * 60], sky: parseInt(SKY.slice(1), 16),
  build: buildQuantum,
};
