// Zoom journey stage: the City. A whole cartoon town seen from the air, filling the picture
// (no sky): a grid of city blocks between roads, a river with bridges and a harbour, a
// railway with a station, downtown towers at the back, and one quiet residential street in
// the middle (the street the next stage dives into).
//
// Each block is a section with its own theme: towers, shops, flats, the home street, a
// market square, the old town round a church, a park with a pond, a school, a hospital, the
// station, the fire station, a building site, the harbour, a stadium, a fair and a car park.
// The things to find are dealt out over the blocks (and the road beside each block).
import { World } from '../world.js';
import { projU, projV } from '../gl.js';
import { B, C, mulberry32, pick, rr } from '../kit.js';
import { CU, CC } from './kit-city.js';
import '../kit-decor.js';

const SETS = [['ci_taxi', 20], ['ci_iceCream', 20], ['ci_fireEngine', 20], ['ci_heli', 20], ['ci_hotdog', 20], ['ci_digger', 15], ['ci_mixer', 12], ['ci_blimp', 10]];
const TYPES = SETS.map((s) => s[0]);
const P = Math.PI;

// The floor is L x L; the picture is the biggest 4:3 rectangle that sees only floor.
// The floor runs from F0 to F1 along both x and z. It is set back from the origin so the
// part in the picture fits the renderer's depth range (its front would be clipped).
const L = 9200, F0 = -2850, F1 = F0 + L;
const PA = 0.32 * L, PB = 0.24 * L, PVC = 0.455 * (F0 + F1);
const PIC = { u0: -PA, u1: PA, v0: PVC - PB, v1: PVC + PB };
const W = PIC.u1 - PIC.u0, H = PIC.v1 - PIC.v0;
const ROAD = [1100, 2500, 3900, 5300, 6700, 8100].map((r) => r + F0); // road centres (the same along x and z)
const RIVER = 4; // the 5th road along x is a river ...
const RAIL = 4; // ... and the 5th along z a railway
const HALF = { road: 90, river: 230, rail: 100 }; // half widths, footpaths included
const AS = 60; // half width of the asphalt
const GY = 1.2; // ground level inside the blocks
const inPicPt = (x, y, z, m = 0) => { const u = projU(x, y, z), v = projV(x, y, z); return u > PIC.u0 - m && u < PIC.u1 + m && v > PIC.v0 - m && v < PIC.v1 + m; };

// The themes of the blocks, by (column i along x, row j along z). Blocks not named are flats
// or towers depending on how far back they are.
const PLAN = {
  '3,3': 'home', '2,3': 'market', '3,2': 'oldtown', '2,4': 'park', '4,2': 'school', '3,4': 'hospital', '4,3': 'station',
  '4,4': 'fire', '1,4': 'site', '2,5': 'harbour', '3,5': 'harbour', '4,5': 'stadium', '5,3': 'fair', '5,4': 'carpark',
  '5,2': 'apts', '4,1': 'shops', '1,3': 'shops', '3,1': 'shops', '1,2': 'towers', '2,1': 'towers', '2,2': 'towers',
  '1,1': 'towers', '0,3': 'towers', '3,0': 'towers', '0,2': 'towers', '2,0': 'towers', '6,3': 'site', '3,6': 'park',
  '1,5': 'apts', '5,1': 'apts', '6,2': 'park', '2,6': 'site', '0,4': 'apts', '4,0': 'shops',
};

export const STAGE = {
  id: 'zoom-city', version: 2, bestFrom: 1, name: 'The City', short: 'City',
  blurb: 'A busy town: towers, a market, a park, a river and harbour, a railway, a stadium and a fair.',
  targets: TYPES, perType: Object.fromEntries(SETS), active: 3, stars: [25 * 60, 45 * 60], sky: 0xcfe9f7,
  build,
};

function build(gl, seed) {
  const w = new World(gl, seed ^ 0xc17e, PIC);
  const lay = mulberry32(seed ^ 0x5c17a);
  const caps = {};
  const fill = (rect, items, o = {}) => w.fill(rect, items, { walls: [], tries: o.tries || 120, maxFails: o.maxFails || 40, caps, y: o.y ?? GY });
  const put = (name, x, z, rot = 0, o = {}, y = GY) => (inPicPt(x, y, z, 700) ? w.put(name, x, y, z, rot, o) : null);
  const top = (x0, x1, z0, z1, y, wt, kind, floor = false) => { const n = w.tops.length; w.addTop(x0, x1, z0, z1, y, wt, kind); if (floor && w.tops.length > n) w.tops[n].floor = true; };

  // ------------------------------------------------------------ the blocks and their sections
  const span = (k, axis) => {
    const half = (i) => (axis === 'z' && i === RIVER ? HALF.river : axis === 'x' && i === RAIL ? HALF.rail : HALF.road);
    return [k === 0 ? F0 : ROAD[k - 1] + half(k - 1), k === 6 ? F1 : ROAD[k] - half(k)];
  };
  const blocks = [];
  for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) {
    const [x0, x1] = span(i, 'x'), [z0, z1] = span(j, 'z');
    // only blocks that show (their ground or a tall building on them)
    let vis = false;
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [(x0 + x1) / 2, (z0 + z1) / 2]]) for (const y of [0, 900]) if (inPicPt(x, y, z, -20)) vis = true;
    if (!vis) continue;
    const theme = PLAN[i + ',' + j] || (i + j < 5 ? 'towers' : 'apts');
    blocks.push({ i, j, x0, x1, z0, z1, theme, sec: blocks.length });
  }
  const blockAt = (i, j) => blocks.find((b) => b.i === i && b.j === j);
  const K = (cat, b) => cat + '@' + b.sec;

  // ------------------------------------------------------------ the ground, roads, river, railway
  {
    // ground under everything (split round the river, which is sunk below it)
    const rz0 = ROAD[RIVER] - 200, rz1 = ROAD[RIVER] + 200;
    w.floor(F0, F0, F1, rz0, CC.path, { topW: 0, y: 0, under: 24 });
    w.floor(F0, rz1, F1, F1, CC.path, { topW: 0, y: 0, under: 24 });
    w.floor(F0, rz0, F1, rz1, CC.water, { topW: 0, y: -12, under: 8 });
  }
  // roads along x (the full length: they own the crossings) and along z (between crossings)
  const lanes = []; // [x0, x1, z0, z1, block] strips the vehicles drive along
  for (let k = 0; k < 6; k++) {
    // along x at z = ROAD[k]
    if (k !== RIVER) {
      const z = ROAD[k];
      w.putBuilt(asphalt('x', F0, F1, z, k === 2), { solids: [] }, 0, 0, 0, 0, { noSolid: true, force: true });
      for (let i = 0; i < 7; i++) {
        const s0 = i === 0 ? F0 : ROAD[i - 1] + (i - 1 === RAIL ? HALF.rail : AS), s1 = i === 6 ? F1 : ROAD[i] - (i === RAIL ? HALF.rail : AS);
        const up = blockAt(i, k), dn = blockAt(i, k + 1);
        if (up) lanes.push([s0 + 10, s1 - 10, z - AS + 8, z - 8, up, 'x']);
        if (dn) lanes.push([s0 + 10, s1 - 10, z + 8, z + AS - 8, dn, 'x']);
      }
    }
    // along z at x = ROAD[k]
    if (k !== RAIL) {
      const x = ROAD[k];
      for (let j = 0; j < 7; j++) {
        const s0 = j === 0 ? F0 : ROAD[j - 1] + (j - 1 === RIVER ? 0 : AS), s1 = j === 6 ? F1 : ROAD[j] - (j === RIVER ? 0 : AS);
        if (j - 1 === RIVER || j === RIVER) {
          // this stretch crosses the river on a bridge
          const r0 = ROAD[RIVER] - 200, r1 = ROAD[RIVER] + 200;
          const sa = j === RIVER ? s0 : r1, sb = j === RIVER ? r0 : s1;
          w.putBuilt(asphalt('z', sa, sb, x, false), { solids: [] }, 0, 0, 0, 0, { noSolid: true, force: true });
          if (j === RIVER) put('ci_bridge', x, ROAD[RIVER], 0, { force: true }, 0);
        } else w.putBuilt(asphalt('z', s0, s1, x, false), { solids: [] }, 0, 0, 0, 0, { noSolid: true, force: true });
        const lf = blockAt(k, j), rt = blockAt(k + 1, j);
        const e0 = s0 + 10, e1 = s1 - 10;
        if (lf) lanes.push([x - AS + 8, x - 8, e0, e1, lf, 'z']);
        if (rt) lanes.push([x + 8, x + AS - 8, e0, e1, rt, 'z']);
      }
    }
  }
  // footpaths round every block (they stop at the crossings, so nothing overlaps)
  for (const b of blocks) {
    const { x0, x1, z0, z1 } = b, f = 30;
    const sides = [[x0, x1, z0 - f, z0, 'x'], [x0, x1, z1, z1 + f, 'x'], [x0 - f, x0, z0, z1, 'z'], [x1, x1 + f, z0, z1, 'z']];
    for (const [a0, a1, c0, c1, ax] of sides) {
      // no footpath on the river or the railway side
      if (ax === 'x' && (Math.abs(c0 - (ROAD[RIVER] - HALF.river)) < 40 || Math.abs(c1 - (ROAD[RIVER] + HALF.river)) < 40)) continue;
      if (ax === 'z' && (Math.abs(a0 - (ROAD[RAIL] - HALF.rail)) < 40 || Math.abs(a1 - (ROAD[RAIL] + HALF.rail)) < 40)) continue;
      w.floor(a0, c0, a1, c1, CC.path, { topW: 0, y: 0, lift: 2, under: 2 });
      // a narrow strip along the footpath for carts, and lamps, trees and people along it
      const narrow = 22;
      if (ax === 'x') top(a0 + 20, a1 - 20, (c0 + c1) / 2 - narrow / 2, (c0 + c1) / 2 + narrow / 2, 2, 1, K('path', b));
      else top((a0 + a1) / 2 - narrow / 2, (a0 + a1) / 2 + narrow / 2, c0 + 20, c1 - 20, 2, 1, K('path', b));
      const len = (ax === 'x' ? a1 - a0 : c1 - c0);
      for (let t = 80; t < len - 60; t += rr(lay, 160, 260)) {
        const along = (ax === 'x' ? a0 : c0) + t, mid = (ax === 'x' ? (c0 + c1) / 2 : (a0 + a1) / 2);
        const out = ax === 'x' ? (c0 < z0 ? c0 + 6 : c1 - 6) : (a0 < x0 ? a0 + 6 : a1 - 6); // the kerb side
        const k2 = lay();
        const px = ax === 'x' ? along : out, pz = ax === 'x' ? out : along;
        if (k2 < 0.28) put('ci_lamp', px, pz, ax === 'x' ? (c0 < z0 ? P : 0) : (a0 < x0 ? -P / 2 : P / 2), {}, 2);
        else if (k2 < 0.5) put('ci_tree', px, pz, lay() * 6, {}, 2);
        else if (k2 < 0.56) put('ci_busStop', ax === 'x' ? along : mid, ax === 'x' ? mid : along, ax === 'x' ? (c0 < z0 ? P : 0) : (a0 < x0 ? -P / 2 : P / 2), {}, 2);
        if (lay() < 0.22) { const s = rr(lay, -8, 8); put(pick(lay, ['ci_walk', 'ci_walk', 'ci_stand', 'ci_walk', 'ci_carry', 'ci_kid_walk', 'ci_dog', 'ci_bike']), ax === 'x' ? along + 40 : mid + s, ax === 'x' ? mid + s : along + 40, ax === 'x' ? (lay() < 0.5 ? P / 2 : -P / 2) : (lay() < 0.5 ? 0 : P), {}, 2); }
      }
    }
  }
  // the railway along z, with a level crossing at each road and a bridge over the river
  {
    const x = ROAD[RAIL];
    w.putBuilt(railway(x, F0, F1), { solids: [] }, 0, 0, 0, 0, { noSolid: true, force: true });
    for (let k = 0; k < 6; k++) if (k !== RIVER) for (const s of [-1, 1]) put('ci_barrier', x + s * (HALF.rail - 8), ROAD[k] + s * (AS + 8), P / 2 * 0, {}, 2);
    // trains
    for (const z of [rr(lay, 2600, 3800), rr(lay, 4600, 5900), rr(lay, 7200, 8600)].map((v) => v + F0)) put('ci_train', x + pick(lay, [-36, 36]), z, lay() < 0.5 ? 0 : P, { n: 3 + Math.floor(lay() * 2) }, 4);
  }
  // the river: boats, and the quays along both sides
  {
    const zc = ROAD[RIVER];
    for (let x = F0 + 300; x < F1 - 300; x += rr(lay, 260, 520)) {
      if (ROAD.some((r) => Math.abs(r - x) < 150) || Math.abs(x - ROAD[RAIL]) < 150) continue;
      put('ci_boat', x, zc + rr(lay, -110, 110), P / 2 + (lay() < 0.5 ? P : 0) + rr(lay, -0.15, 0.15), {}, -12);
    }
    for (const s of [-1, 1]) w.putBuilt(quay(zc + s * 215, s), { solids: [] }, 0, 0, 0, 0, { noSolid: true, force: true });
  }

  // ------------------------------------------------------------ vehicles on the roads
  // Every lane gets a few parked or driving cars, vans, buses and lorries, spaced out so the
  // things to find still have room. Some stretches have roadworks.
  const works = new Set();
  for (let n = 0; n < 14; n++) works.add(Math.floor(lay() * lanes.length));
  lanes.forEach((ln, li) => {
    const [x0, x1, z0, z1, b, ax] = ln;
    const len = ax === 'x' ? x1 - x0 : z1 - z0;
    if (len < 120) return;
    const along = (t) => (ax === 'x' ? [x0 + t, (z0 + z1) / 2] : [(x0 + x1) / 2, z0 + t]);
    const dir = ax === 'x' ? (z0 < ROAD.find((r) => Math.abs(r - (z0 + z1) / 2) < 70) ? -P / 2 : P / 2) : ((x0 + x1) / 2 < ROAD.find((r) => Math.abs(r - (x0 + x1) / 2) < 70) ? 0 : P);
    let t = rr(lay, 20, 140);
    if (works.has(li) && len > 500) {
      // roadworks: a dirt patch fenced with barriers and cones
      const a = rr(lay, 100, len - 360), [cx, cz] = along(a + 130);
      const hx = ax === 'x' ? 130 : 22, hz = ax === 'x' ? 22 : 130;
      w.floor(cx - hx, cz - hz, cx + hx, cz + hz, CC.dirt, { topW: 0, y: 1, lift: 0.4, under: 0.5 });
      top(cx - hx + 4, cx + hx - 4, cz - hz + 2, cz + hz - 2, 1.4, 1.6, K('dirt', b));
      for (let q = -120; q <= 120; q += 40) { const [px, pz] = ax === 'x' ? [cx + q, cz] : [cx, cz + q]; put('ci_cone', ax === 'x' ? px : px + pick(lay, [-26, 26]), ax === 'x' ? pz + pick(lay, [-26, 26]) : pz, 0, {}, 1); }
      put('ci_barrier', ...(ax === 'x' ? [cx - 150, cz] : [cx, cz - 150]), ax === 'x' ? P / 2 : 0, {}, 1);
      put('ci_barrier', ...(ax === 'x' ? [cx + 150, cz] : [cx, cz + 150]), ax === 'x' ? P / 2 : 0, {}, 1);
      put('ci_builder', ...(ax === 'x' ? [cx + rr(lay, -60, 60), cz + 30] : [cx + 30, cz + rr(lay, -60, 60)]), lay() * 6, {}, 1);
      ln.works = [a - 30, a + 300];
    }
    while (t < len - 80) {
      if (ln.works && t > ln.works[0] - 60 && t < ln.works[1]) { t = ln.works[1] + 20; continue; }
      const k = lay(), name = k < 0.62 ? 'ci_car' : k < 0.75 ? 'ci_van' : k < 0.84 ? 'ci_truck' : k < 0.92 && (b.j === 3 || b.i === 3) ? 'ci_bus' : k < 0.96 ? 'ci_ambulance' : 'ci_car';
      const size = name === 'ci_bus' ? 190 : name === 'ci_truck' ? 100 : 70;
      if (t + size > len - 20) break;
      const [px, pz] = along(t + size / 2);
      if (lay() < 0.62) put(name, px, pz, dir + rr(lay, -0.03, 0.03), {}, 1);
      t += size + rr(lay, 60, 260);
    }
    // the lane, for the things to find that drive
    top(x0, x1, z0, z1, 1, 1, K('lane', b));
  });
  // trams on the middle road
  for (const x of [rr(lay, 1500, 3200), rr(lay, 4400, 6000), rr(lay, 7000, 8000)].map((v) => v + F0)) put('ci_tram', x, ROAD[2] + pick(lay, [-30, 30]), P / 2, {}, 1);

  // ------------------------------------------------------------ the blocks
  for (const b of blocks) {
    const h = { put, fill, top, lay, K: (c) => K(c, b), caps };
    THEME[b.theme](w, b, h);
    // then fill every gap left in the block with small things
    const d = DENSE[b.theme];
    if (d) fill([b.x0 + 4, b.z0 + 4, b.x1 - 4, b.z1 - 4], d, { tries: 260, maxFails: 50 });
  }

  // ------------------------------------------------------------ the air: helicopters and airships fly here
  for (const b of blocks) {
    const { x0, x1, z0, z1 } = b;
    top(x0 + 40, x1 - 40, z0 + 40, z1 - 40, 300, 0.6, K('air', b));
    top(x0 + 60, x1 - 60, z0 + 60, z1 - 60, 520, 1, K('sky', b));
  }
  w.flush();

  // ------------------------------------------------------------ the things to find
  const BASE = {
    ci_taxi: { lane: 3, rank: 8, carpark: 1.5 },
    ci_iceCream: { lane: 0.8, parkPath: 3, plaza: 2.5, quay: 2, fair: 2.5, carpark: 0.6 },
    ci_fireEngine: { lane: 3, bay: 10 },
    ci_heli: { helipad: 8, roof: 2.5, air: 1.2 },
    ci_hotdog: { plaza: 3, parkPath: 3, fair: 3, quay: 3, platform: 1.5, carpark: 1, lawn: 0.8 },
    ci_digger: { dirt: 6 },
    ci_mixer: { dirt: 4, lane: 0.8 },
    ci_blimp: { sky: 1 },
  };
  const kinds = [...new Set(w.tops.map((t) => t.kind))];
  const prefs = {};
  for (const type of TYPES) {
    const k = {};
    for (const kind of kinds) { const cat = kind.split('@')[0]; if (BASE[type][cat]) k[kind] = BASE[type][cat]; }
    prefs[type] = { kinds: k, caps: { '*': type === 'ci_digger' ? 7 : type === 'ci_mixer' ? 4 : type === 'ci_hotdog' ? 3 : 2 } };
  }
  w.placeTargets(TYPES, STAGE.perType, prefs, 0.5);
  w.flush();

  const hb = blocks.find((b) => b.theme === 'home');
  const hx = (hb.x0 + hb.x1) / 2, hz = (hb.z0 + hb.z1) / 2;
  const home = { u: projU(hx, 0, hz) - PIC.u0, v: projV(hx, 30, hz) - PIC.v0, r: 0.42 * (hb.x1 - hb.x0) };
  return { world: w, pic: PIC, W, H, targets: w.targets, sky: STAGE.sky, zMax: 8, inkK: CU / 100, globeR: Math.min(W, H) * 0.46, home };
}

// ------------------------------------------------------------ roads, rails and quays
// Asphalt along an axis from a0 to a1, centred at c, with dashed middle lines (and tram rails).
function asphalt(axis, a0, a1, c, tram) {
  const b = new B();
  const box = (p0, p1, q0, q1, y0, y1, col) => (axis === 'x' ? b.box(p0, y0, q0, p1, y1, q1, col) : b.box(q0, y0, p0, q1, y1, p1, col));
  box(a0, a1, c - AS, c + AS, -0.5, 1, CC.asphalt);
  for (let t = a0 + 30; t < a1 - 30; t += 44) box(t, t + 22, c - 1.2, c + 1.2, 1, 1.15, CC.line);
  for (const s of [-1, 1]) box(a0, a1, c + s * (AS - 4) - 0.7, c + s * (AS - 4) + 0.7, 1, 1.15, CC.line);
  if (tram) for (const s of [-30, 30]) for (const d of [-6, 6]) box(a0, a1, c + s + d - 0.6, c + s + d + 0.6, 1, 1.25, C.greyL);
  // zebra crossings at the ends of each stretch that meets a crossing
  for (const r of ROAD) {
    if (axis === 'x') continue; // crossings are drawn on the z stretches next to each crossing
    for (const e of [r - AS - 2, r + AS + 2]) if (e > a0 && e < a1) for (let q = -AS + 6; q < AS - 6; q += 12) box(e - (e < r ? 26 : 0), e + (e > r ? 26 : 0), c + q, c + q + 6, 1, 1.2, C.white);
  }
  return b;
}
function railway(x, a0, a1) {
  const b = new B();
  const rz0 = ROAD[RIVER] - 200, rz1 = ROAD[RIVER] + 200;
  // ballast between the roads (so it never shares a plane with the asphalt)
  let s = a0;
  const cuts = ROAD.map((r, k) => (k === RIVER ? [rz0, rz1] : [r - AS, r + AS]));
  for (const [c0, c1] of cuts) { if (c0 > s) b.box(x - HALF.rail, 0, s, x + HALF.rail, 1.6, c0, '#b3a594'); s = c1; }
  if (a1 > s) b.box(x - HALF.rail, 0, s, x + HALF.rail, 1.6, a1, '#b3a594');
  for (const tx of [x - 36, x + 36]) {
    for (let z = a0 + 5; z < a1; z += 12) if (z < rz0 - 2 || z > rz1 + 2) b.box(tx - 14, 1.6, z, tx + 14, 2.6, z + 5, CC.sleeper);
    for (const d of [-8, 8]) b.box(tx + d - 1, 1.6, a0, tx + d + 1, 4, a1, C.grey);
  }
  // the bridge over the river: a steel truss
  b.box(x - HALF.rail + 10, -2, rz0, x + HALF.rail - 10, 1.6, rz1, C.greyD);
  for (const sx of [-1, 1]) for (let z = rz0; z < rz1; z += 50) { b.box(x + sx * 90 - 1.5, 1.6, z, x + sx * 90 + 1.5, 50, z + 3, '#c25b46'); b.tube([x + sx * 90, 2, z], [x + sx * 90, 50, z + 50], 1.4, '#c25b46', 5); }
  for (const sx of [-1, 1]) b.box(x + sx * 90 - 2, 48, rz0, x + sx * 90 + 2, 52, rz1, '#c25b46');
  for (const z of [rz0 + 130, rz1 - 130]) b.box(x - 30, -20, z - 14, x + 30, 0, z + 14, C.greyL);
  return b;
}
function quay(z, s) {
  const b = new B();
  b.box(F0, 0, z - 15, F1, 3, z + 15, CC.pathD);
  for (let x = F0 + 40; x < F1; x += 80) b.box(x, 3, z - 1, x + 3, 12, z + 1, C.dark);
  b.box(F0, 9, z - s * 13 - 0.8, F1, 11, z - s * 13 + 0.8, C.dark);
  return b;
}

// ------------------------------------------------------------ what each block holds
const mx = (n) => ({ max: n }), mj = (n) => ({ max: n, jitter: P });
const STREET_BITS = [['ci_tree', 3, mx(26)], ['ci_bench', 1.6, mx(12)], ['ci_planter', 2, mx(18)], ['ci_bin', 1.2, mx(8)], ['ci_bikeRack', 0.8, mx(2)], ['ci_lamp', 1, mx(8)], ['ci_flowerbed', 0.8, mx(5)], ['ci_bigPlanter', 0.8, mx(4)], ['ci_walk', 1.2, mj(10)], ['ci_stand', 0.8, mj(6)], ['ci_kid_walk', 0.3, mj(3)]];
const GREEN_BITS = [['ci_tree', 5, mx(40)], ['ci_bush', 4, mx(26)], ['ci_flowerbed', 1, mx(5)], ['ci_bench', 0.8, mx(6)], ['ci_planter', 0.5, mx(4)], ['ci_kid_wave', 0.5, mj(4)], ['ci_walk', 0.6, mj(5)], ['ci_dog', 0.3, mj(2)]];
const DENSE = {
  towers: STREET_BITS, shops: STREET_BITS, station: [...STREET_BITS, ['ci_kiosk', 0.3, mx(2)], ['ci_cafe', 0.6, mx(5)]], hospital: [...STREET_BITS, ...GREEN_BITS], fire: STREET_BITS,
  market: [['ci_planter', 1, mx(10)], ['ci_bin', 0.6, mx(6)], ['ci_walk', 2, mj(16)], ['ci_stand', 1.5, mj(10)], ['ci_carry', 0.8, mj(6)], ['ci_kid_walk', 0.5, mj(4)], ['ci_bench', 0.5, mx(5)], ['ci_market', 0.6, mx(5)]],
  oldtown: [['ci_planter', 2, mx(16)], ['ci_bin', 0.6, mx(6)], ['ci_bench', 0.8, mx(6)], ['ci_walk', 1.5, mj(12)], ['ci_stand', 1, mj(8)], ['ci_bigPlanter', 0.5, mx(4)], ['ci_bikeRack', 0.4, mx(2)]],
  park: GREEN_BITS, apts: [...GREEN_BITS, ['ci_bikeRack', 0.5, mx(2)], ['ci_bin', 0.5, mx(4)], ['ci_washline', 0.3, mx(2)]], school: [...GREEN_BITS, ['ci_kid_walk', 1.5, mj(10)], ['ci_kid_wave', 1, mj(8)]],
  fair: [['ci_tree', 2, mx(16)], ['ci_stall', 1, mx(6)], ['ci_market', 0.5, mx(4)], ['ci_walk', 2, mj(14)], ['ci_kid_wave', 1, mj(8)], ['ci_stand', 1, mj(8)], ['ci_bin', 0.5, mx(5)], ['ci_balloons', 0.3, mx(2)]],
  harbour: [['ci_containers', 1, mx(6)], ['ci_bollard', 0.6, mx(10)], ['ci_walk', 0.6, mj(6)], ['ci_lightpole', 0.3, mx(3)]],
  stadium: [['ci_tree', 1.5, mx(16)], ['ci_walk', 2, mj(14)], ['ci_stand', 1, mj(8)], ['ci_planter', 1, mx(10)], ['ci_bin', 0.6, mx(5)]],
  carpark: [['ci_planter', 0.6, mx(8)], ['ci_walk', 0.6, mj(6)], ['ci_bin', 0.3, mx(3)]],
  home: [['ci_bush', 2, mx(30)], ['ci_tree', 1, mx(14)], ['ci_flowerbed', 0.6, mx(6)]],
};
const people = (n) => [['ci_walk', 3, { jitter: P, max: n }], ['ci_stand', 1.5, { jitter: P, max: n }], ['ci_wave', 0.6, { jitter: P, max: 2 }], ['ci_carry', 0.6, { jitter: P, max: 2 }], ['ci_kid_walk', 0.8, { jitter: P, max: 3 }], ['ci_dog', 0.5, { jitter: P, max: 2 }], ['ci_kid_wave', 0.4, { jitter: P, max: 2 }]];
const THEME = {
  towers(w, b, h) {
    const { x0, x1, z0, z1 } = b, s = (x0 + x1 + z0 + z1) / 2 - 2 * F0;
    w.floor(x0, z0, x1, z1, CC.plaza, { tile: 0, topW: 0, lift: GY });
    const mx = (x0 + x1) / 2 + rr(h.lay, -60, 60), mz = (z0 + z1) / 2 + rr(h.lay, -60, 60), g = 50;
    const lots = [[x0 + 20, mx - g, z0 + 20, mz - g], [mx + g, x1 - 20, z0 + 20, mz - g], [x0 + 20, mx - g, mz + g, z1 - 20], [mx + g, x1 - 20, mz + g, z1 - 20]];
    for (const [a0, a1, c0, c1] of lots) {
      if (a1 - a0 < 120 || c1 - c0 < 120) continue;
      const hgt = Math.max(160, Math.min(1300, (10400 - s) * 0.26)) * rr(h.lay, 0.7, 1.15);
      const pad = h.lay() < 0.28;
      h.put('ci_tower', (a0 + a1) / 2, (c0 + c1) / 2, 0, { w: a1 - a0 - 24, d: c1 - c0 - 40, h: Math.round(hgt / 45) * 45 + 10, pad });
    }
    // the plaza between the towers
    h.put(h.lay() < 0.5 ? 'ci_fountain' : 'ci_statue', mx, mz, 0);
    h.top(x0 + 30, x1 - 30, mz - g + 6, mz + g - 6, GY, 1, h.K('plaza'), true);
    h.fill([x0, mz - g, x1, mz + g], [...people(8), ['ci_tree', 2, { max: 6 }], ['ci_bench', 1, { max: 4 }], ['ci_cafe', 1.5, { max: 4 }], ['ci_kiosk', 0.4, { max: 1 }], ['ci_flowerbed', 1, { max: 3 }]]);
    h.fill([mx - g, z0, mx + g, z1], [...people(6), ['ci_tree', 2, { max: 5 }], ['ci_bench', 1, { max: 3 }], ['ci_flowerbed', 1, { max: 2 }]]);
  },
  shops(w, b, h) {
    const { x0, x1, z0, z1 } = b, d = 90;
    w.floor(x0, z0, x1, z1, CC.pathD, { topW: 0, lift: GY });
    const wx = x1 - x0 - 2 * d - 10, wz = z1 - z0 - 10;
    h.put('ci_shops', (x0 + x1) / 2, z1 - d / 2 - 2, 0, { w: wx, d });
    h.put('ci_shops', (x0 + x1) / 2, z0 + d / 2 + 2, P, { w: wx, d });
    h.put('ci_shops', x1 - d / 2 - 2, (z0 + z1) / 2, P / 2, { w: wz, d });
    h.put('ci_shops', x0 + d / 2 + 2, (z0 + z1) / 2, -P / 2, { w: wz, d });
    // the yard behind the shops: parking and bins
    const ix0 = x0 + d + 30, ix1 = x1 - d - 30, iz0 = z0 + d + 30, iz1 = z1 - d - 30;
    w.floor(ix0, iz0, ix1, iz1, CC.asphaltL, { topW: 0, y: GY, lift: 0.3, under: 0.5 });
    for (let z = iz0 + 60; z < iz1 - 40; z += 150) { h.put('ci_carPark', (ix0 + ix1) / 2, z, 0, { n: Math.floor((ix1 - ix0) / 30) - 1 }, GY + 0.3); for (let x = ix0 + 30; x < ix1 - 30; x += 30) if (h.lay() < 0.5) h.put('ci_car', x, z, h.lay() < 0.5 ? 0 : P, {}, GY + 0.3); }
    h.top(ix0 + 10, ix1 - 10, iz0 + 10, iz1 - 10, GY + 0.3, 0.6, h.K('carpark'), true);
    h.fill([ix0, iz0, ix1, iz1], [...people(4), ['ci_tree', 1, { max: 4 }]], { y: GY + 0.3, tries: 60 });
  },
  apts(w, b, h) {
    const { x0, x1, z0, z1 } = b;
    w.floor(x0, z0, x1, z1, CC.grass, { topW: 0, lift: GY });
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    const fl = 4 + Math.floor(h.lay() * 5);
    h.put('ci_apts', mx - 260, z0 + 110, P, { w: (x1 - x0) / 2 - 60, d: 130, floors: fl });
    h.put('ci_apts', mx + 260, z0 + 110, P, { w: (x1 - x0) / 2 - 60, d: 130, floors: fl + 1 });
    h.put('ci_apts', x1 - 110, mz + 160, P / 2, { w: (z1 - z0) / 2, d: 130, floors: fl - 1 });
    h.put('ci_apts', mx - 200, z1 - 110, 0, { w: (x1 - x0) / 2, d: 130, floors: fl });
    h.put('ci_play', mx - 120, mz, 0);
    h.top(x0 + 30, x1 - 260, mz - 160, mz + 160, GY, 0.5, h.K('lawn'), true);
    // a building plot in the corner, fenced off: new flats on the way
    const px0 = x0 + 30, pz0 = z1 - 320;
    w.floor(px0, pz0, px0 + 280, pz0 + 280, CC.dirt, { topW: 1.2, kind: h.K('dirt'), y: GY, lift: 0.4, under: 0.5 });
    for (let x = px0 + 20; x < px0 + 270; x += 44) { h.put('ci_barrier', x, pz0 + 4, 0); h.put('ci_barrier', x, pz0 + 276, 0); }
    h.put('ci_portacabin', px0 + 230, pz0 + 50, P / 2, {}, GY + 0.4);
    h.put('ci_sandPile', px0 + 60, pz0 + 60, 0, {}, GY + 0.4);
    h.put('ci_builder', px0 + 140, pz0 + 200, h.lay() * 6, {}, GY + 0.4);
    h.fill([x0 + 10, z0 + 200, x1 - 200, z1 - 200], [...people(8), ['ci_tree', 3, { max: 10 }], ['ci_bench', 1, { max: 3 }], ['ci_flowerbed', 1, { max: 3 }], ['ci_blanket', 0.6, { max: 2 }], ['ci_car', 0.6, { max: 3, jitter: 0.1 }], ['ci_hedge', 0.6, { max: 3 }]]);
  },
  home(w, b, h) {
    // The quiet street the journey dives into: a lane through the middle of the block with
    // houses and gardens on both sides.
    const { x0, x1, z0, z1 } = b, zc = (z0 + z1) / 2;
    w.floor(x0, z0, x1, z1, CC.grass, { topW: 0, lift: GY });
    w.floor(x0, zc - 36, x1, zc + 36, CC.asphalt, { topW: 0, y: GY, lift: 0.3, under: 0.5 });
    w.floor(x0, zc - 50, x1, zc - 36, CC.path, { topW: 0, y: GY, lift: 0.6, under: 0.5 });
    w.floor(x0, zc + 36, x1, zc + 50, CC.path, { topW: 0, y: GY, lift: 0.6, under: 0.5 });
    for (let x = x0 + 20; x < x1 - 20; x += 44) w.putBuilt(dash(x, zc), { solids: [] }, 0, 0, 0, 0, { noSolid: true, force: true });
    const n = Math.floor((x1 - x0) / 116), lot = (x1 - x0) / n;
    for (const side of [-1, 1]) for (let k = 0; k < n; k++) {
      const lx = x0 + lot * (k + 0.5), hz = zc + side * 150;
      h.put('ci_house', lx, hz, side < 0 ? 0 : P, { w: 76, d: 66, storeys: h.lay() < 0.3 ? 2 : 1 });
      // front garden: a path, a fence or hedge, a tree; a car in the drive
      h.put(h.lay() < 0.5 ? 'ci_hedge' : 'ci_flowerbed', lx - 30, zc + side * 64, 0, { w: 40 });
      if (h.lay() < 0.6) h.put('ci_car', lx + 42, zc + side * 90, side < 0 ? 0 : P, {}, GY);
      // back garden
      const bz = zc + side * 250;
      const garden = ['ci_shed', 'ci_tramp', 'ci_pool', 'ci_washline', 'ci_veg', 'ci_tree', 'ci_blanket', 'ci_tree'];
      for (let g = 0; g < 3; g++) h.fill([lx - lot / 2 + 6, side < 0 ? zc - 325 : zc + 190, lx + lot / 2 - 6, side < 0 ? zc - 190 : zc + 325], [[pick(h.lay, garden), 1, { max: 1, jitter: 0.2 }]], { tries: 6, maxFails: 6 });
      h.put('ci_fenceRun', lx - lot / 2, zc + side * 255, P / 2, { w: 140 });
      if (h.lay() < 0.6) h.put(pick(h.lay, ['ci_kid_wave', 'ci_dog', 'ci_stand', 'ci_wave', 'ci_kid_walk']), lx + rr(h.lay, -40, 40), bz + side * rr(h.lay, -40, 40), h.lay() * 6);
      h.put('ci_hedge', lx, zc + side * 330, 0, { w: lot - 6 });
    }
    for (let x = x0 + 60; x < x1 - 40; x += rr(h.lay, 120, 220)) h.put(pick(h.lay, ['ci_walk', 'ci_kid_walk', 'ci_dog', 'ci_bike', 'ci_kid_wave']), x, zc + rr(h.lay, -44, 44), h.lay() < 0.5 ? P / 2 : -P / 2, {}, GY + 0.6);
    h.top(x0 + 20, x1 - 20, zc - 30, zc - 8, GY + 0.3, 0.8, h.K('lane'));
    h.top(x0 + 20, x1 - 20, zc + 8, zc + 30, GY + 0.3, 0.8, h.K('lane'));
  },
  market(w, b, h) {
    const { x0, x1, z0, z1 } = b, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    w.floor(x0, z0, x1, z1, CC.cobble, { tile: 60, col2: '#c3ad8b', topW: 0.6, kind: h.K('plaza'), lift: GY });
    h.put('ci_fountain', mx, mz, 0);
    // rows of stalls, back to back, with aisles between the rows
    for (let z = z0 + 90; z < z1 - 60; z += 130) for (let x = x0 + 70; x < x1 - 50; x += 64) {
      if (Math.hypot(x - mx, z - mz) < 170) continue;
      if (h.lay() < 0.78) h.put('ci_stall', x, z, ((z - z0) / 130) % 2 < 1 ? 0 : P);
    }
    h.fill([x0, z0, x1, z1], [...people(30), ['ci_cafe', 1.5, { max: 8 }], ['ci_balloons', 0.4, { max: 2 }], ['ci_kiosk', 0.4, { max: 2 }], ['ci_bench', 0.8, { max: 5 }], ['ci_tree', 0.8, { max: 6 }]], { tries: 260, maxFails: 70 });
  },
  oldtown(w, b, h) {
    const { x0, x1, z0, z1 } = b, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    w.floor(x0, z0, x1, z1, CC.cobble, { tile: 40, col2: '#bea786', topW: 0.4, kind: h.K('plaza'), lift: GY });
    h.put('ci_church', mx, mz - 40, 0);
    for (const [ax, sgn] of [['x', -1], ['x', 1], ['z', -1], ['z', 1]]) {
      const len = ax === 'x' ? x1 - x0 : z1 - z0, n = Math.floor((len - 60) / 56);
      for (let k = 0; k < n; k++) {
        const t = 30 + (k + 0.5) * (len - 60) / n;
        if (ax === 'x') h.put('ci_oldHouse', x0 + t, sgn < 0 ? z0 + 40 : z1 - 40, sgn < 0 ? P : 0, { w: 50 });
        else h.put('ci_oldHouse', sgn < 0 ? x0 + 40 : x1 - 40, z0 + t, sgn < 0 ? -P / 2 : P / 2, { w: 50 });
      }
    }
    h.put('ci_statue', mx - 200, mz + 200, 0.5);
    h.fill([x0 + 90, z0 + 90, x1 - 90, z1 - 90], [...people(20), ['ci_cafe', 1.5, { max: 8 }], ['ci_flowerbed', 1, { max: 5 }], ['ci_tree', 1, { max: 6 }], ['ci_bench', 1, { max: 4 }], ['ci_stall', 0.6, { max: 3 }]], { tries: 200, maxFails: 60 });
  },
  park(w, b, h) {
    const { x0, x1, z0, z1 } = b, mx = (x0 + x1) / 2 + rr(h.lay, -100, 100), mz = (z0 + z1) / 2 + rr(h.lay, -100, 100);
    w.floor(x0, z0, x1, z1, CC.grass, { tile: 0, topW: 0, lift: GY });
    // paths across the park
    w.floor(x0, mz - 22, x1, mz + 22, CC.sand, { topW: 0, y: GY, lift: 0.4, under: 0.5 });
    w.floor(mx - 22, z0, mx + 22, mz - 22, CC.sand, { topW: 0, y: GY, lift: 0.4, under: 0.5 });
    w.floor(mx - 22, mz + 22, mx + 22, z1, CC.sand, { topW: 0, y: GY, lift: 0.4, under: 0.5 });
    h.top(x0 + 20, x1 - 20, mz - 18, mz + 18, GY + 0.4, 1.2, h.K('parkPath'));
    h.top(mx - 18, mx + 18, z0 + 20, mz - 30, GY + 0.4, 1, h.K('parkPath'));
    h.top(mx - 18, mx + 18, mz + 30, z1 - 20, GY + 0.4, 1, h.K('parkPath'));
    const q = [[x0, mx - 22, z0, mz - 22], [mx + 22, x1, z0, mz - 22], [x0, mx - 22, mz + 22, z1], [mx + 22, x1, mz + 22, z1]];
    const pondQ = Math.floor(h.lay() * 4), playQ = (pondQ + 1 + Math.floor(h.lay() * 3)) % 4;
    q.forEach(([a0, a1, c0, c1], i) => {
      if (a1 - a0 < 120 || c1 - c0 < 120) return;
      if (i === pondQ) {
        const pw = Math.min(a1 - a0 - 80, 340), pd = Math.min(c1 - c0 - 80, 240);
        h.put('ci_pond', (a0 + a1) / 2, (c0 + c1) / 2, 0, { w: pw, d: pd });
        for (let k = 0; k < 3; k++) h.put('ci_boat', (a0 + a1) / 2 + rr(h.lay, -pw / 3, pw / 3), (c0 + c1) / 2 + rr(h.lay, -pd / 3, pd / 3), h.lay() * 6, { kind: 'row' }, GY + 1.8);
      } else if (i === playQ) { h.put('ci_play', (a0 + a1) / 2, (c0 + c1) / 2, 0); h.put('ci_bandstand', a0 + 60, c1 - 60, 0); }
      h.fill([a0 + 6, c0 + 6, a1 - 6, c1 - 6], [...people(6), ['ci_tree', 4, { max: 14 }], ['ci_blanket', 1.2, { max: 4 }], ['ci_bench', 1, { max: 3 }], ['ci_flowerbed', 0.8, { max: 3 }], ['ci_kiosk', 0.2, { max: 1 }], ['ci_kid_wave', 0.8, { max: 3 }], ['ci_balloons', 0.3, { max: 1 }]], { tries: 160, maxFails: 50 });
    });
  },
  school(w, b, h) {
    const { x0, x1, z0, z1 } = b, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    w.floor(x0, z0, x1, z1, CC.grass, { topW: 0, lift: GY });
    w.floor(x0 + 20, z0 + 20, mx + 260, mz + 40, CC.asphaltL, { topW: 0, y: GY, lift: 0.3, under: 0.5 });
    h.put('ci_school', mx - 80, z0 + 140, 0);
    h.put('ci_court', mx - 300, mz - 80, 0, {}, GY + 0.3);
    h.put('ci_court', mx + 150, mz - 80, 0, {}, GY + 0.3);
    h.put('ci_play', x0 + 160, z1 - 150, 0);
    h.put('ci_school', x1 - 210, z1 - 120, P);
    h.put('ci_pitchSmall', mx + 60, mz + 170, 0);
    h.top(x0 + 200, x1 - 40, mz + 80, z1 - 40, GY, 0.4, h.K('lawn'), true);
    h.fill([x0 + 20, mz + 40, x1 - 20, z1 - 20], [['ci_kid_walk', 3, { jitter: P, max: 14 }], ['ci_kid_wave', 2, { jitter: P, max: 10 }], ['ci_stand', 0.6, { max: 3 }], ['ci_tree', 2, { max: 8 }], ['ci_bench', 0.6, { max: 3 }], ['ci_blanket', 0.4, { max: 2 }]], { tries: 200 });
    h.fill([x0 + 20, z0 + 20, mx + 260, mz + 40], [['ci_kid_walk', 2, { jitter: P, max: 10 }], ['ci_kid_wave', 1, { jitter: P, max: 6 }]], { y: GY + 0.3, tries: 100 });
  },
  hospital(w, b, h) {
    const { x0, x1, z0, z1 } = b, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    w.floor(x0, z0, x1, z1, CC.pathD, { topW: 0, lift: GY });
    h.put('ci_hospital', mx - 80, mz - 120, 0);
    h.put('ci_apts', x0 + 120, mz + 60, -P / 2, { w: 420, d: 150, floors: 3 });
    h.put('ci_shops', mx + 150, z0 + 50, P, { w: (x1 - mx) - 180, d: 90 });
    w.floor(x0 + 230, mz + 150, mx + 90, z1 - 30, CC.grass, { topW: 0, y: GY, lift: 0.3, under: 0.5 });
    h.put('ci_fountain', (x0 + mx) / 2 + 150, (mz + z1) / 2 + 60, 0, {}, GY + 0.3);
    for (let k = 0; k < 4; k++) h.put('ci_ambulance', mx - 200 + k * 50, mz + 110, 0);
    w.floor(mx + 120, mz + 60, x1 - 20, z1 - 20, CC.asphaltL, { topW: 0, y: GY, lift: 0.3, under: 0.5 });
    for (let z = mz + 120; z < z1 - 40; z += 150) { h.put('ci_carPark', (mx + 120 + x1) / 2, z, 0, { n: 7 }, GY + 0.3); for (let x = mx + 150; x < x1 - 30; x += 30) if (h.lay() < 0.6) h.put('ci_car', x, z, h.lay() < 0.5 ? 0 : P, {}, GY + 0.3); }
    h.top(mx + 130, x1 - 30, mz + 70, z1 - 30, GY + 0.3, 0.5, h.K('carpark'), true);
    h.fill([x0 + 20, mz + 160, mx + 100, z1 - 20], [...people(10), ['ci_tree', 2, { max: 6 }], ['ci_bench', 1, { max: 4 }], ['ci_flowerbed', 1, { max: 3 }], ['ci_kiosk', 0.4, { max: 1 }]], { tries: 120 });
  },
  station(w, b, h) {
    const { x0, x1, z0, z1 } = b, mz = (z0 + z1) / 2;
    w.floor(x0, z0, x1, z1, CC.pathD, { topW: 0, lift: GY });
    h.put('ci_station', x1 + 8, mz, 0);
    // the taxi rank and a bus stop in front of the station
    w.floor(x1 - 290, z0 + 60, x1 - 200, z1 - 60, CC.asphaltL, { topW: 0, y: GY, lift: 0.3, under: 0.5 });
    h.top(x1 - 278, x1 - 236, z0 + 70, z1 - 70, GY + 0.3, 1, h.K('rank'));
    for (let z = z0 + 90; z < z1 - 90; z += rr(h.lay, 110, 220)) if (h.lay() < 0.5) h.put('ci_car', x1 - 257, z, 0, {}, GY + 0.3);
    h.put('ci_busStop', x1 - 310, mz - 300, P / 2);
    h.put('ci_shops', x0 + 50, mz, -P / 2, { w: z1 - z0 - 40, d: 90 });
    h.put('ci_shops', (x0 + x1) / 2 - 160, z0 + 50, P, { w: x1 - x0 - 520, d: 90 });
    h.put('ci_shops', (x0 + x1) / 2 - 160, z1 - 50, 0, { w: x1 - x0 - 520, d: 90 });
    w.floor(x0 + 220, mz - 160, x1 - 420, mz + 160, CC.grass, { topW: 0, y: GY, lift: 0.3, under: 0.5 });
    h.put('ci_fountain', (x0 + x1) / 2 - 100, mz, 0, {}, GY + 0.3);
    h.fill([x0 + 20, z0 + 20, x1 - 320, z1 - 20], [...people(18), ['ci_tree', 1.2, { max: 8 }], ['ci_bench', 1, { max: 5 }], ['ci_kiosk', 0.6, { max: 2 }], ['ci_cafe', 1, { max: 6 }], ['ci_flowerbed', 0.8, { max: 3 }], ['ci_statue', 0.2, { max: 1 }]], { tries: 200, maxFails: 60 });
    h.fill([x1 - 160, z0 + 20, x1 - 2, z1 - 20], [['ci_walk', 2, { max: 10 }], ['ci_stand', 2, { max: 10 }], ['ci_carry', 1, { max: 4 }]], { y: GY + 6, tries: 80 });
  },
  fire(w, b, h) {
    const { x0, x1, z0, z1 } = b, mx = (x0 + x1) / 2;
    w.floor(x0, z0, x1, z1, CC.pathD, { topW: 0, lift: GY });
    h.put('ci_fireStation', mx - 200, z1 - 200, 0);
    w.floor(mx - 360, z1 - 150, mx - 40, z1 - 10, CC.asphaltL, { topW: 0, y: GY, lift: 0.3, under: 0.5 });
    for (const bx of [-310, -230, -150]) h.top(mx + bx - 20, mx + bx + 20, z1 - 145, z1 - 15, GY + 0.3, 1, h.K('bay'));
    h.put('ci_shops', mx, z0 + 50, P, { w: x1 - x0 - 30, d: 90 });
    h.put('ci_shops', x1 - 50, (z0 + z1) / 2 + 60, P / 2, { w: z1 - z0 - 260, d: 90 });
    h.put('ci_apts', x0 + 110, (z0 + z1) / 2 - 80, -P / 2, { w: 520, d: 150, floors: 4 });
    w.floor(x0 + 260, z0 + 140, x1 - 140, z1 - 320, CC.grass, { topW: 0, y: GY, lift: 0.3, under: 0.5 });
    h.fill([x0 + 20, z0 + 120, x1 - 120, z1 - 220], [...people(10), ['ci_tree', 1.5, { max: 8 }], ['ci_car', 1, { max: 6, jitter: 0.05 }], ['ci_bench', 0.6, { max: 3 }], ['ci_cafe', 0.8, { max: 4 }]], { tries: 140 });
  },
  site(w, b, h) {
    const { x0, x1, z0, z1 } = b, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    w.floor(x0, z0, x1, z1, CC.dirt, { tile: 0, topW: 1.2, kind: h.K('dirt'), lift: GY });
    for (let x = x0 + 30; x < x1 - 30; x += 44) { h.put('ci_barrier', x, z0 + 12, 0); h.put('ci_barrier', x, z1 - 12, 0); }
    for (let z = z0 + 30; z < z1 - 30; z += 44) { h.put('ci_barrier', x0 + 12, z, P / 2); h.put('ci_barrier', x1 - 12, z, P / 2); }
    h.put('ci_siteBuilding', mx - 180, mz - 180, 0);
    h.put('ci_towerCrane', mx + 60, mz - 260, P / 2);
    h.put('ci_portacabin', x1 - 100, z0 + 60, 0); h.put('ci_portacabin', x1 - 100, z0 + 100, 0);
    h.fill([x0 + 30, z0 + 30, x1 - 30, z1 - 30], [['ci_pipes', 1, { max: 4 }], ['ci_bricks', 1.5, { max: 6 }], ['ci_sandPile', 1, { max: 4 }], ['ci_cone', 2, { max: 12 }], ['ci_builder', 2.5, { max: 14, jitter: P }], ['ci_truck', 0.4, { max: 2, jitter: 0.1 }]], { tries: 200 });
  },
  harbour(w, b, h) {
    const { x0, x1, z0, z1 } = b, mx = (x0 + x1) / 2;
    w.floor(x0, z0, x1, z1, CC.pathD, { topW: 0, lift: GY });
    const qz = z0 < ROAD[RIVER] + 300 ? z0 + 70 : z1 - 70;
    h.top(x0 + 20, x1 - 20, qz - 40, qz + 40, GY, 1, h.K('quay'), true);
    for (let x = x0 + 60; x < x1 - 40; x += 90) h.put('ci_bollard', x, z0 + 10, 0);
    for (const dx of [-320, 120]) h.put('ci_dockCrane', mx + dx, qz + 10, P);
    h.put('ci_warehouse', mx - 250, z1 - 120, 0, { w: 320 }); h.put('ci_warehouse', mx + 250, z1 - 120, 0, { w: 300 });
    h.fill([x0 + 20, qz + 50, x1 - 20, z1 - 250], [['ci_containers', 2, { max: 8 }], ['ci_truck', 0.8, { max: 3, jitter: 0.05 }], ['ci_builder', 1, { max: 6, jitter: P }], ['ci_lightpole', 0.6, { max: 4 }], ['ci_walk', 1, { max: 6, jitter: P }]], { tries: 160 });
    h.fill([x0 + 20, qz - 40, x1 - 20, qz + 40], [['ci_walk', 2, { max: 8, jitter: P }], ['ci_stand', 1.5, { max: 6, jitter: P }], ['ci_bench', 0.8, { max: 4 }], ['ci_kiosk', 0.3, { max: 1 }], ['ci_balloons', 0.3, { max: 1 }]], { tries: 80 });
  },
  stadium(w, b, h) {
    const { x0, x1, z0, z1 } = b, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    w.floor(x0, z0, x1, z1, CC.asphaltL, { topW: 0, lift: GY });
    h.put('ci_stadium', mx, mz, 0);
    h.top(x0 + 20, x1 - 20, z0 + 20, z0 + 100, GY, 0.6, h.K('carpark'), true);
    h.fill([x0 + 10, z0 + 10, x1 - 10, z1 - 10], [...people(16), ['ci_car', 2, { max: 16, jitter: 0.05 }], ['ci_tree', 1, { max: 8 }], ['ci_lightpole', 0.4, { max: 4 }], ['ci_balloons', 0.3, { max: 2 }], ['ci_kiosk', 0.4, { max: 2 }]], { tries: 200 });
  },
  fair(w, b, h) {
    const { x0, x1, z0, z1 } = b, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    w.floor(x0, z0, x1, z1, CC.grass, { topW: 0, lift: GY });
    w.floor(x0 + 40, mz - 30, x1 - 40, mz + 30, CC.sand, { topW: 0, y: GY, lift: 0.4, under: 0.5 });
    w.floor(mx - 30, z0 + 40, mx + 30, z1 - 40, CC.sand, { topW: 0, y: GY, lift: 0.4, under: 0.5 });
    h.top(x0 + 50, x1 - 50, mz - 26, mz + 26, GY + 0.4, 1.2, h.K('fair'));
    h.top(mx - 26, mx + 26, z0 + 50, mz - 40, GY + 0.4, 1, h.K('fair'));
    h.top(mx - 26, mx + 26, mz + 40, z1 - 50, GY + 0.4, 1, h.K('fair'));
    h.put('ci_ferris', x0 + 250, z0 + 250, P / 4);
    h.put('ci_carousel', x1 - 250, z0 + 250, 0);
    h.put('ci_bigTop', x0 + 280, z1 - 280, 0);
    h.fill([x0 + 10, z0 + 10, x1 - 10, z1 - 10], [...people(26), ['ci_stall', 2, { max: 10 }], ['ci_balloons', 1, { max: 4 }], ['ci_tree', 1, { max: 6 }], ['ci_kiosk', 0.6, { max: 2 }], ['ci_cafe', 0.8, { max: 4 }], ['ci_bench', 0.6, { max: 3 }]], { tries: 260, maxFails: 70 });
  },
  carpark(w, b, h) {
    const { x0, x1, z0, z1 } = b, mx = (x0 + x1) / 2;
    w.floor(x0, z0, x1, z1, CC.asphaltL, { topW: 0, lift: GY });
    h.put('ci_shops', mx, z0 + 60, P, { w: x1 - x0 - 40, d: 110, floors: 1 });
    for (let z = z0 + 220; z < z1 - 60; z += 150) {
      h.put('ci_carPark', mx, z, 0, { n: Math.floor((x1 - x0 - 80) / 30) }, GY);
      for (let x = x0 + 55; x < x1 - 40; x += 30) if (h.lay() < 0.6) h.put('ci_car', x, z, h.lay() < 0.5 ? 0 : P, {}, GY);
      h.put('ci_lightpole', x0 + 20, z + 75, 0);
    }
    h.top(x0 + 30, x1 - 30, z0 + 150, z1 - 30, GY, 0.6, h.K('carpark'), true);
    h.fill([x0 + 10, z0 + 140, x1 - 10, z1 - 10], [['ci_walk', 2, { max: 12, jitter: P }], ['ci_carry', 1.5, { max: 8, jitter: P }], ['ci_kid_walk', 0.6, { max: 4, jitter: P }]], { tries: 100 });
  },
};
function dash(x, z) { const b = new B(); b.box(x, GY + 0.3, z - 1, x + 22, GY + 0.45, z + 1, CC.line); return b; }
