// Zoom journey stage: the Molecule. A giant DNA double helix, ball-and-stick style, runs
// right across the picture. Along it are four stretches (spools, a copying machine, ...) and
// on either side six patches with their own molecules: a salty lake, a protein forest, the
// shore of a membrane, bubbles, a tangle of chains and a field of sparks. One big glowing
// atom near the middle is the way into the next stage, the Atom.
import { THREE, projU, projV } from '../gl.js';
import { B, C, mulberry32, rr, pick, tint } from '../kit.js';
import { V3, M4, TAU, VIEW, YV, MBB, PW, PH, PIC, atUVy, T, S1, RZ, RY, Stage } from '../zoom-core.js';
import './kit-cell.js';

const SETS = [['mo_water', 20], ['mo_co2', 20], ['mo_benzene', 20], ['mo_salt', 20], ['mo_ammonia', 20], ['mo_crown', 15], ['mo_bucky', 12], ['mo_sandwich', 10]];
const TYPES = SETS.map((s) => s[0]);
const SKY = '#4f4896';
const ALPHA = -0.42; // the helix's direction across the picture
const CA = Math.cos(ALPHA), SA = Math.sin(ALPHA);
const BH = 96, LANE = 4; // half the helix band's width, half a lane's
const BAND_CUTS = [-215, 0, 215], SIDE_CUTS = [-150, 150];
const HH = 64, HR = 50, PITCH = 210; // the helix's height above the floor, radius and turn length
const PADS = {
  spools: '#e3dcf7', copier: '#d8e6f7', zipper: '#e6dcf2', glow: '#dce9f5',
  lake: '#9fd4f0', forest: '#c6e7b2', shore: '#f7c9b8', bubbles: '#d9d0f7', tangle: '#f6c6d6', sparks: '#cfeee6',
};
const YAW = Math.atan2(VIEW.x, VIEW.z);
const toST = (u, v) => [u * CA + v * SA, -u * SA + v * CA];
const toUV = (s, t) => [s * CA - t * SA, s * SA + t * CA];

// Sections: 0-3 the helix's stretches, 4-6 the patches above it, 7-9 those below it.
function sec(u, v) {
  const [s, t] = toST(u, v), pe = Math.min(PW / 2 - Math.abs(u), PH / 2 - Math.abs(v));
  const cuts = Math.abs(t) < BH ? BAND_CUTS : SIDE_CUTS;
  let k = 0; while (k < cuts.length && s > cuts[k]) k++;
  const ds = Math.min(k > 0 ? s - cuts[k - 1] : 1e9, k < cuts.length ? cuts[k] - s : 1e9) - LANE;
  if (Math.abs(t) < BH) return { i: k, edge: Math.min(BH - Math.abs(t) - LANE, ds, pe) };
  return { i: (t < 0 ? 4 : 7) + k, edge: Math.min(Math.abs(t) - BH - LANE, ds, pe) };
}
// A section's floor outline: its (s, t) box set in from the lanes, clipped to the picture.
function padOutline(i) {
  const band = i < 4, cuts = band ? BAND_CUTS : SIDE_CUTS, k = band ? i : (i - (i < 7 ? 4 : 7));
  const s0 = (k > 0 ? cuts[k - 1] : -900) + LANE, s1 = (k < cuts.length ? cuts[k] : 900) - LANE;
  const [t0, t1] = band ? [-BH + LANE, BH - LANE] : i < 7 ? [-900, -BH - LANE] : [BH + LANE, 900];
  let poly = [toUV(s0, t0), toUV(s1, t0), toUV(s1, t1), toUV(s0, t1)];
  const m = 12;
  const clip = (inside, cut) => {
    const out = [];
    for (let j = 0; j < poly.length; j++) {
      const a = poly[j], b = poly[(j + 1) % poly.length], ia = inside(a), ib = inside(b);
      if (ia) out.push(a);
      if (ia !== ib) out.push(cut(a, b));
    }
    poly = out;
  };
  const lerpAt = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  clip((p) => p[0] >= -PW / 2 - m, (a, b) => lerpAt(a, b, (-PW / 2 - m - a[0]) / (b[0] - a[0])));
  clip((p) => p[0] <= PW / 2 + m, (a, b) => lerpAt(a, b, (PW / 2 + m - a[0]) / (b[0] - a[0])));
  clip((p) => p[1] >= -PH / 2 - m, (a, b) => lerpAt(a, b, (-PH / 2 - m - a[1]) / (b[1] - a[1])));
  clip((p) => p[1] <= PH / 2 + m, (a, b) => lerpAt(a, b, (PH / 2 + m - a[1]) / (b[1] - a[1])));
  return poly;
}

function buildMolecule(gl, seed) {
  const st = new Stage(gl, seed ^ 0x3011);
  const w = st.w, lay = mulberry32(seed ^ 0x301a);
  st.sec = sec;
  let avoid = null;
  const put = (name, M, o, opt = {}) => st.put(name, M, o, avoid ? { avoid, ...opt } : opt);
  const plane = (u, v, y = 0) => { const p = atUVy(u, v, y); return [p.x, p.z]; };
  const at = (u, v, y) => atUVy(u, v, y);

  const sideThemes = ['lake', 'forest', 'shore', 'bubbles', 'tangle', 'sparks'];
  for (let i = sideThemes.length - 1; i > 0; i--) { const j = Math.floor(lay() * (i + 1)); [sideThemes[i], sideThemes[j]] = [sideThemes[j], sideThemes[i]]; }
  const bandThemes = ['spools', 'copier', 'zipper', 'glow'];
  for (let i = bandThemes.length - 1; i > 0; i--) { const j = Math.floor(lay() * (i + 1)); [bandThemes[i], bandThemes[j]] = [bandThemes[j], bandThemes[i]]; }
  const S = [];
  for (let i = 0; i < 10; i++) {
    const pts = padOutline(i), us = pts.map((p) => p[0]), vs = pts.map((p) => p[1]);
    S[i] = { theme: i < 4 ? bandThemes[i] : sideThemes[i - 4], pts, box: [Math.min(...us), Math.min(...vs), Math.max(...us), Math.max(...vs)] };
  }
  const P = (i, m = 6) => {
    const [u0, v0, u1, v1] = S[i].box;
    for (let t = 0; t < 300; t++) { const u = rr(lay, u0, u1), v = rr(lay, v0, v1), s = sec(u, v); if (s.i === i && s.edge >= m) return [u, v]; }
    return null;
  };
  const tumble = (p, s = 1) => new M4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(lay() * TAU, lay() * TAU, lay() * TAU)), new V3(s, s, s));
  // n of a model in section i: floating between heights y[0] and y[1] (tumbled), or on the floor
  const scatter = (i, name, n, o = () => ({}), opt = {}, y = [6, 40], s = () => 1) => {
    let k = 0;
    for (let t = 0; t < n * 5 && k < n; t++) {
      const p = P(i, opt.m ?? 4);
      if (!p) break;
      const M = y ? tumble(at(p[0], p[1], rr(lay, y[0], y[1])), s()) : T(at(p[0], p[1], opt.floor ?? 1)).multiply(RY(lay() * TAU)).multiply(S1(s()));
      if (put(name, M, o(), { k: 0.55, sec: i, ...opt })) k++;
    }
    return k;
  };

  // ------------------------------------------------------------ the floor
  {
    const b = new B(), m = 80;
    b.slab(`mo_floor${seed}`, [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([a, c]) => plane(a * (PW / 2 + m), c * (PH / 2 + m))), -5, 0, SKY);
    for (let i = 0; i < 10; i++) b.slab(`mo_pad${seed}_${i}`, S[i].pts.flatMap(([u, v]) => plane(u, v)), 0, 1, PADS[S[i].theme]);
    st.raw(b);
  }

  // ------------------------------------------------------------ the helix
  // Its axis runs along t = 0 at height HH (so the picture shows it down the middle of the band).
  const axis = (s) => { const [u, v] = toUV(s, 0); return at(u, v, HH); };
  const dir = axis(10).sub(axis(-10)).normalize(), side = new V3().crossVectors(dir, YV).normalize();
  const strand = (s, ph) => { const a = s / PITCH * TAU + ph; return axis(s).addScaledVector(YV, Math.cos(a) * HR).addScaledVector(side, Math.sin(a) * HR); };
  {
    const b = new B();
    const s0 = -540, s1 = 540, ds = 9.5;
    for (const [ph, col] of [[0, '#ff9f43'], [Math.PI * 0.8, '#ffd24a']]) {
      let prev = null;
      for (let s = s0, j = 0; s <= s1; s += ds, j++) {
        const p = strand(s, ph);
        b.sph(p.x, p.y, p.z, j % 3 === 0 ? 5.2 : 4.5, j % 3 === 0 ? tint(col, -0.12) : col, undefined, undefined, 16, 11);
        if (prev) b.tube(prev.toArray(), p.toArray(), 1.7, tint(col, -0.25), 8);
        prev = p;
        st.space.add(p.x, p.y, p.z, 5.4);
      }
    }
    // the base pairs: two coloured halves meeting in the middle
    const PAIRS = [['#ef5b5b', '#4f93e0'], ['#7cc957', '#9b6ad6'], ['#4f93e0', '#ef5b5b'], ['#9b6ad6', '#7cc957']];
    for (let s = s0 + 4.75, j = 0; s <= s1; s += 19, j++) {
      const p = strand(s, 0), q = strand(s, Math.PI * 0.8), m = p.clone().lerp(q, 0.5), pc = PAIRS[Math.floor(lay() * 4)];
      const mp = p.clone().lerp(q, 0.46), mq = p.clone().lerp(q, 0.54);
      b.tube(p.toArray(), mp.toArray(), 2.1, pc[0], 10); b.tube(mq.toArray(), q.toArray(), 2.1, pc[1], 10);
      b.sph(mp.x, mp.y, mp.z, 2.5, pc[0], undefined, undefined, 12, 8); b.sph(mq.x, mq.y, mq.z, 2.5, pc[1], undefined, undefined, 12, 8);
      st.space.add(m.x, m.y, m.z, 5);
      for (const f of [0.2, 0.35, 0.65, 0.8]) { const c = p.clone().lerp(q, f); st.space.add(c.x, c.y, c.z, 4); }
    }
    st.raw(b);
  }

  // ------------------------------------------------------------ the way in: one big atom
  let home;
  {
    const hs = rr(lay, -60, 60), p = axis(hs).addScaledVector(YV, HR + 22);
    put('mo_bigAtom', T(p).multiply(MBB), { r: 10 }, { solid: false, noGo: false, margin: 0 });
    st.space.add(p.x, p.y, p.z, 26);
    home = { u: projU(p.x, p.y, p.z), v: projV(p.x, p.y, p.z), r: 24 };
    st.noGo.push([home.u, home.v, 26]);
  }

  // ------------------------------------------------------------ what each section holds
  const helixNear = (i, f) => { // a point on the helix in band section i: [s, t]
    const [u0, , u1] = S[i].box; void u0; void u1;
    const cuts = [-530, ...BAND_CUTS, 530];
    return rr(lay, cuts[i] + 15, cuts[i + 1] - 15) * f;
  };
  const FILL = {
    spools: (i) => {
      for (let k = 0; k < 7; k++) { // histone spools threaded on the helix
        const s = helixNear(i, 1), p = axis(s).addScaledVector(side, rr(lay, -1, 1) * (HR + 16)).addScaledVector(YV, rr(lay, -30, 10));
        put('mo_histone', tumble(p, 1), { r: rr(lay, 10, 14) }, { k: 0.6, sec: i });
      }
      scatter(i, 'mo_histone', 10, () => ({ r: rr(lay, 5, 8) }), {}, [8, 60]);
    },
    copier: (i) => {
      for (let k = 0; k < 3; k++) { const s = helixNear(i, 1), p = axis(s).addScaledVector(side, rr(lay, -0.4, 0.4) * HR).addScaledVector(YV, -HR + 4); put('mo_machine', T(p).multiply(RY(YAW + rr(lay, -0.5, 0.5))), { r: rr(lay, 13, 17) }, { k: 0.55, sec: i }); }
      scatter(i, 'mo_beads', 24, () => ({}), {}, [8, 70], () => rr(lay, 2, 3));
      scatter(i, 'mo_machine', 4, () => ({ r: rr(lay, 6, 9) }), {}, [8, 60]);
    },
    zipper: (i) => { scatter(i, 'mo_beads', 20, () => ({}), {}, [8, 70], () => rr(lay, 2, 3)); scatter(i, 'mo_ion', 40, () => ({ r: rr(lay, 2, 3.5) }), {}, [8, 70]); scatter(i, 'mo_clump', 24, () => ({ r: rr(lay, 3.5, 6) }), {}, [8, 60]); },
    glow: (i) => { scatter(i, 'mo_ion', 60, () => ({ r: rr(lay, 2, 4) }), {}, [8, 80]); scatter(i, 'mo_bubble', 12, () => ({ r: rr(lay, 6, 12) }), {}, [10, 70]); scatter(i, 'sparkle', 30, () => ({ r: rr(lay, 3, 6) }), { k: 0.45 }, [8, 80]); },
    lake: (i) => {
      const b = new B(); // ripples on the water
      for (let k = 0; k < 60; k++) { const p = P(i, 16); if (!p) break; const c = at(p[0], p[1], 1.1); b.ringFlat(c.x, c.y, c.z, rr(lay, 8, 18), 0.6, '#d6f0ff', 40); b.ringFlat(c.x, c.y, c.z, rr(lay, 3, 6), 0.5, '#ffffff', 20); }
      st.raw(b);
      scatter(i, 'mo_ion', 110, () => ({ r: rr(lay, 2, 4) }), {}, [3, 34]);
      scatter(i, 'mo_bubble', 18, () => ({ r: rr(lay, 4, 9) }), {}, [3, 30]);
    },
    forest: (i) => {
      scatter(i, 'mo_ribbon', 34, () => ({}), { k: 0.45, floor: 1 }, null, () => rr(lay, 2.6, 3.8));
      scatter(i, 'mo_ribbon', 30, () => ({}), { k: 0.45, floor: 1 }, null, () => rr(lay, 1.4, 2.2));
      scatter(i, 'mo_beads', 10, () => ({}), {}, [10, 40], () => rr(lay, 2, 2.8));
    },
    shore: (i) => {
      // short rows of lipids standing side by side, heads up, like a membrane's edge
      for (let r = 0; r < 14; r++) {
        const p = P(i, 40);
        if (!p) break;
        const [s0, t0] = toST(p[0], p[1]), col = pick(lay, ['#5f9de0', '#e86f8f', '#56bfa8']), n = 9 + Math.floor(lay() * 8);
        for (let k = 0; k < n; k++) { const [u, v] = toUV(s0 + (k - n / 2) * 4.6, t0); put('mo_lipid', T(at(u, v, 1)).multiply(RY(YAW + rr(lay, -0.3, 0.3))).multiply(S1(2.6)), { col }, { k: 0.35, sec: i, m: 2 }); }
      }
      scatter(i, 'mo_ion', 40, () => ({ r: rr(lay, 2, 3.5) }), {}, [20, 44]);
      scatter(i, 'mo_bubble', 8, () => ({ r: rr(lay, 4, 8) }), {}, [22, 44]);
    },
    bubbles: (i) => { scatter(i, 'mo_bubble', 22, () => ({ r: rr(lay, 12, 22) }), { k: 0.6 }, [14, 44]); scatter(i, 'mo_bubble', 50, () => ({ r: rr(lay, 3, 8) }), {}, [4, 44]); },
    tangle: (i) => { scatter(i, 'mo_beads', 70, () => ({}), { k: 0.4 }, [4, 40], () => rr(lay, 2.4, 3.6)); scatter(i, 'mo_clump', 30, () => ({ r: rr(lay, 3.5, 6) }), {}, [4, 36]); },
    sparks: (i) => { scatter(i, 'mo_ion', 80, () => ({ r: rr(lay, 2, 4) }), {}, [4, 44]); scatter(i, 'sparkle', 70, () => ({ r: rr(lay, 3, 7) }), { k: 0.45 }, [4, 44]); scatter(i, 'mo_machine', 3, () => ({ r: rr(lay, 8, 11) }), {}, [10, 40]); },
  };
  for (let i = 0; i < 10; i++) FILL[S[i].theme](i);

  // ------------------------------------------------------------ the things to find
  const order = [];
  for (let i = 0; i < 10; i++) { const [u0, v0, u1, v1] = S[i].box; const n = Math.max(1, Math.round((u1 - u0) * (v1 - v0) / 14000)); for (let k = 0; k < n; k++) order.push(i); }
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(lay() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  let turn = 0;
  const facing = (p, sc, wob = 0.5) => T(p).multiply(MBB).multiply(RZ(rr(lay, -wob, wob))).multiply(RY(rr(lay, -0.5, 0.5))).multiply(S1(sc));
  st.placeTargets(TYPES, Object.fromEntries(SETS), (type) => {
    const i = order[turn++ % order.length];
    const p0 = P(i, 6);
    if (!p0) return null;
    const p = at(p0[0], p0[1], rr(lay, 6, i < 4 ? 110 : 44));
    let M;
    switch (type) {
      case 'mo_water': M = facing(p, rr(lay, 0.95, 1.2)); break;
      case 'mo_ammonia': M = facing(p, rr(lay, 0.95, 1.2), 0.4); break;
      case 'mo_co2': M = T(p).multiply(MBB).multiply(RZ(lay() * TAU)).multiply(RY(rr(lay, -0.6, 0.6))).multiply(S1(rr(lay, 0.8, 0.95))); break;
      case 'mo_benzene': case 'mo_crown': case 'mo_sandwich': M = T(p).multiply(MBB).multiply(RX2(rr(lay, 0.6, 1.2))).multiply(RY(lay() * TAU)).multiply(S1(rr(lay, 0.9, 1.1))); break;
      default: M = tumble(p, rr(lay, 0.95, 1.15));
    }
    return { M, on: S[i].theme, sec: i };
  });

  // ------------------------------------------------------------ everything else, round them
  avoid = w.targets.map((t) => t.pbAbs);
  for (let i = 0; i < 10; i++) {
    const band = i < 4;
    scatter(i, 'mo_clump', 40, () => ({ r: rr(lay, 2.4, 4.5) }), {}, [5, band ? 100 : 44]);
    scatter(i, 'mo_beads', 14, () => ({}), {}, [5, band ? 100 : 44], () => rr(lay, 1.6, 2.4));
    scatter(i, 'mo_ion', 40, () => ({ r: rr(lay, 1.4, 2.8) }), {}, [5, band ? 100 : 44]);
    scatter(i, 'mo_bubble', 10, () => ({ r: rr(lay, 2.5, 5) }), {}, [5, band ? 100 : 44]);
    scatter(i, 'mo_ribbon', band ? 3 : 8, () => ({}), { k: 0.45, floor: 1 }, null, () => rr(lay, 1.2, 1.8));
    scatter(i, 'sparkle', 20, () => ({ r: rr(lay, 1.6, 3.2) }), { k: 0.45 }, [5, 44]);
    scatter(i, 'mo_clump', 16, () => ({ r: rr(lay, 1.2, 2) }), {}, [5, band ? 100 : 44]);
  }
  // a dusting of glowing dots
  for (let k = 0, n = 0; k < 6000 && n < 1500; k++) {
    const u = rr(lay, -PW / 2, PW / 2), v = rr(lay, -PH / 2, PH / 2);
    if (put('starDot', T(at(u, v, rr(lay, 2, 50))), { r: rr(lay, 0.4, 0.8), col: pick(lay, ['#ffffff', '#fff3c4', '#ffd6ec', '#d9d0ff', '#c9f6ff']) }, { solid: false, margin: 2 })) n++;
  }

  return st.scene({ sky: parseInt(SKY.slice(1), 16), globeR: 240, home: { u: home.u - PIC.u0, v: home.v - PIC.v0, r: home.r }, sections: S.map((s) => s.theme) });
}
const RX2 = (a) => new M4().makeRotationX(a);

export const STAGE = {
  id: 'zoom-molecule', version: 2, bestFrom: 1, name: 'The Molecule', short: 'Molecule',
  blurb: 'Along a giant DNA helix: spools, a copying machine, a salty lake, a protein forest, bubbles and sparks.',
  targets: TYPES, perType: Object.fromEntries(SETS), active: 3, stars: [25 * 60, 45 * 60], sky: parseInt(SKY.slice(1), 16),
  build: buildMolecule,
};
void C;
