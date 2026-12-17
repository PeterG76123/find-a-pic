// The Zoom journey: one picture after another, each found inside the last. Stage 1 is a
// galaxy; when all its objects are found the camera dives into one of its planets, which
// becomes stage 2, a whole round world. (Deeper stages will follow the same pattern.)
//
// Zoom stages are as big as the building levels: 8 sets of things to find (137 in all, 3 sets
// on the list at a time), spread over sections the way the building levels use rooms. Their
// models are drawn at 0.3 of the building levels' units (so inkK = 0.3), which gives the same
// size on screen and the same zoom. Nothing here stands on floors: things float in space or
// stand on a ball, so they are placed with full transforms and kept apart with spheres.
import { THREE, projBox, projU, projV, DIR, RIGHT, UP, TARGET_BASE } from './gl.js';
import { World, bake } from './world.js';
import { B, C, MODELS, TARGET_INFO, mulberry32, rr, pick, cached } from './kit.js';
import { SPACE, SPACE_TARGETS, loop, loopArc } from './kit-space.js';
import { LAND, PLANET_TARGETS, capGeom, haloGeom } from './kit-planet.js';
import './kit-decor.js';
import './kit-home.js';
import './kit-shop.js';
import './kit-xmas.js';

Object.assign(TARGET_INFO, SPACE_TARGETS, PLANET_TARGETS);

const V3 = THREE.Vector3, M4 = THREE.Matrix4, Q = THREE.Quaternion;
const TAU = Math.PI * 2;
const C_WHITE = '#fffdf6';
const YV = new V3(0, 1, 0);
const VIEW = DIR.clone().negate(); // from the scene towards the camera
const MBB = new M4().makeBasis(RIGHT, UP, VIEW); // turns a model's front (+z) to face the camera

export const PW = 840, PH = 630; // picture size, in units 0.3 of the building levels'
const PIC = { u0: -PW / 2, u1: PW / 2, v0: -PH / 2, v1: PH / 2 };
const RG = 285; // the planet stage's globe
const RP = 12; // the same planet seen in the galaxy

// World point at picture position (u, v) (from the picture's centre), d towards the camera.
const atUV = (u, v, d = 0) => new V3().addScaledVector(RIGHT, u).addScaledVector(UP, -v).addScaledVector(VIEW, d);
// ... or at height y above the galaxy's plane.
function atUVy(u, v, y) { const p = atUV(u, v, 0); return p.addScaledVector(VIEW, (y - p.y) / VIEW.y); }
const randDir = (rng) => { const u = rng() * 2 - 1, a = rng() * TAU, s = Math.sqrt(1 - u * u); return new V3(s * Math.cos(a), u, s * Math.sin(a)); };
// Turns direction p by angle ang towards a random side.
function stepDir(p, ang, rng) {
  const t = randDir(rng); t.addScaledVector(p, -t.dot(p)).normalize();
  return p.clone().multiplyScalar(Math.cos(ang)).addScaledVector(t, Math.sin(ang)).normalize();
}
const qUp = (d) => new Q().setFromUnitVectors(YV, d);
const T = (p) => new M4().makeTranslation(p.x, p.y, p.z);
const S1 = (s) => new M4().makeScale(s, s, s);
const RZ = (a) => new M4().makeRotationZ(a), RX = (a) => new M4().makeRotationX(a), RY = (a) => new M4().makeRotationY(a);
// Standing on a ball's surface at direction d, radius rad, turned spin about the up direction.
// stand > 0 tips an upright thing (a castle, a tree) towards the top of the picture, more on
// the middle of the ball, so it shows its side the way an illustrated globe draws landmarks
// and is never seen from straight above; it sinks a little (stand = its base radius) so
// the lifted edge of its base stays on the ground.
function surfaceM(d, rad, spin = 0, s = 1, stand = 0) {
  let up = d;
  let p = d.clone().multiplyScalar(rad);
  if (stand) {
    const t = YV.clone().addScaledVector(d, -d.dot(YV));
    const k = Math.max(0, d.dot(VIEW));
    if (t.lengthSq() > 1e-6 && k > 0) {
      const phi = 0.85 * Math.pow(k, 1.2);
      up = d.clone().multiplyScalar(Math.cos(phi)).addScaledVector(t.normalize(), Math.sin(phi));
      p.addScaledVector(up, -stand * s * Math.sin(phi) * 0.7);
    }
  }
  return new M4().compose(p, qUp(up).multiply(new Q().setFromAxisAngle(YV, spin)), new V3(s, s, s));
}
// Upright things that stand up towards the viewer, with roughly how wide their base is.
const STAND = { treeRound: 0.8, treePine: 0.9, snowPine: 0.9, palm: 0.4, house: 1.2, sheep: 1.5, cows: 1.6, flowers: 1.2, cactus: 1.0, camel: 0.9, igloo: 1.8, penguins: 1.4, polarBear: 1.0, iceBlocks: 1.4, rocks: 1.0, sailboat: 1.0, fishingBoat: 1.2, rowboat: 0.6, buoySea: 0.4, turtle: 0.8, octopus: 1.2, sharkFin: 0.5, iceberg: 1.8 };
// Standing on direction n of a ball at c, its front turned towards the camera.
function standM(c, n, rad, s = 1) {
  let z = VIEW.clone().addScaledVector(n, -VIEW.dot(n));
  if (z.lengthSq() < 1e-4) z = new V3().crossVectors(RIGHT, n);
  z.normalize();
  const x = new V3().crossVectors(n, z);
  return T(c.clone().addScaledVector(n, rad)).multiply(new M4().makeBasis(x, n, z)).multiply(S1(s));
}

// Spheres that keep floating things apart.
class Spheres {
  constructor(cell = 16) { this.cell = cell; this.map = new Map(); }
  *keys(x, y, z, r) {
    const c = this.cell;
    for (let i = Math.floor((x - r) / c); i <= Math.floor((x + r) / c); i++)
      for (let j = Math.floor((y - r) / c); j <= Math.floor((y + r) / c); j++)
        for (let k = Math.floor((z - r) / c); k <= Math.floor((z + r) / c); k++) yield i + ',' + j + ',' + k;
  }
  add(x, y, z, r) { const s = [x, y, z, r]; for (const k of this.keys(x, y, z, r)) { let l = this.map.get(k); if (!l) this.map.set(k, l = []); l.push(s); } return s; }
  remove(s) { for (const k of this.keys(...s)) { const l = this.map.get(k); if (l) { const i = l.indexOf(s); if (i >= 0) l.splice(i, 1); } } }
  hits(x, y, z, r) {
    for (const k of this.keys(x, y, z, r)) for (const o of this.map.get(k) || []) if ((o[0] - x) ** 2 + (o[1] - y) ** 2 + (o[2] - z) ** 2 < (o[3] + r) ** 2) return true;
    return false;
  }
}

// Stage builder state: the world, its spheres, places nothing may cover, and lists of
// things the hidden objects like to be near.
class Stage {
  constructor(gl, seed) {
    this.w = new World(gl, seed, PIC);
    this.space = new Spheres(16);
    this.noGo = []; // picture circles [u, v, r] (absolute picture coords) kept clear
    this.bodies = []; // balls things can stand on: {c, r}
    this.planets = []; // planets and moons: {c, r}
    this.craft = []; // ships and stations: {c, r}
    this.est = new Map(); // rough size of each model (by name and size), to skip ones that cannot fit
  }
  // Builds a model under transform M and adds it if it fits. opt: k (sphere size from the
  // bounding box), solid (false: overlaps allowed), avoid (picture boxes to keep clear).
  put(name, M, o = {}, opt = {}) {
    // a quick test first: things that cannot fit are skipped before they are built
    const key = name + '|' + (o.r != null ? Math.round(o.r * 4) : '');
    const e = this.est.get(key), sc = M.getMaxScaleOnAxis();
    if (e && opt.solid !== false) {
      const q = e.c.clone().applyMatrix4(M);
      if (this.space.hits(q.x, q.y, q.z, e.r * sc * (opt.k ?? 0.62) * 0.75)) return null;
    }
    const b = new B();
    MODELS[name](b, this.w.rng, o);
    const baked = bake(b.parts, M);
    const c = baked.box.getCenter(new V3()), r = baked.box.getSize(new V3()).length() * 0.5 * (opt.k ?? 0.62);
    if (!e) this.est.set(key, { c: c.clone().applyMatrix4(M.clone().invert()), r: baked.box.getSize(new V3()).length() * 0.5 / sc });
    const pb = projBox(baked.box);
    if (!this.w.inPic(pb, opt.margin ?? 25)) return null;
    if (opt.solid !== false && this.space.hits(c.x, c.y, c.z, r)) return null;
    if (opt.noGo !== false && this.noGo.some(([u, v, R]) => Math.hypot(Math.max(pb[0] - u, 0, u - pb[2]), Math.max(pb[1] - v, 0, v - pb[3])) < R)) return null;
    if (opt.avoid && opt.avoid.some((o2) => o2[0] < pb[2] + 2 && o2[2] > pb[0] - 2 && o2[1] < pb[3] + 2 && o2[3] > pb[1] - 2)) return null;
    if (opt.sec !== undefined && !this.inSec(pb, opt.sec)) return null;
    this.w.append(baked);
    if (opt.solid !== false) this.space.add(c.x, c.y, c.z, r);
    return { c, r, pb };
  }
  // True if picture box pb lies inside section i (its corners and middle are all in it).
  inSec(pb, i, m = 1) {
    if (!this.sec) return true;
    const [u0, v0, u1, v1] = pb;
    return [[u0, v0], [u1, v0], [u0, v1], [u1, v1], [(u0 + u1) / 2, (v0 + v1) / 2]].every(([u, v]) => { const s = this.sec(u, v); return s.i === i && s.edge >= m; });
  }
  // Adds a hand-built group of solids (b) at the origin, with no checks.
  raw(b) { this.w.putBuilt(b, { solids: [] }, 0, 0, 0, 0, { noSolid: true, force: true }); }

  // Hides perType[type] of each type. spot(type) proposes {M, on, sec} for a model; spots
  // are kept only if the object is at least half visible (and inside its section, if any).
  placeTargets(types, perType, spot, minVis = 0.5) {
    const w = this.w, need = (t) => (typeof perType === 'number' ? perType : perType[t]);
    const total = types.reduce((n, t) => n + need(t), 0);
    w.flush(); // the scenery must be in the scene, so the visibility check sees what covers things
    const freeIdx = Array.from({ length: total }, (_, i) => total - 1 - i);
    const pending = [];
    for (let i = 0, mx = Math.max(...types.map(need)); i < mx; i++) for (const t of types) if (i < need(t)) pending.push(t);
    const accepted = [];
    for (let round = 0; round < 40 && pending.length; round++) {
      const vis = round < 10 ? minVis : round < 25 ? minVis * 0.8 : minVis * 0.6;
      const cands = [];
      for (const type of pending.splice(0)) {
        const c = this.candidate(type, spot, accepted, cands, freeIdx);
        if (c) cands.push(c); else pending.push(type);
      }
      if (!cands.length) continue;
      const res = w.gl.measure(cands.map((c) => ({ obj: c.mesh, box: c.pb, base: c.base })));
      cands.forEach((c, i) => {
        const r = res[i];
        if (r.alone >= 30 && r.seen / r.alone >= vis) accepted.push(c);
        else { w.gl.scene.remove(c.mesh); c.mesh.geometry.dispose(); this.space.remove(c.sph); freeIdx.push(c.idx); pending.push(c.type); }
      });
    }
    accepted.sort((a, b) => a.idx - b.idx);
    w.targets = accepted.map((c, i) => ({
      id: i, type: c.type, mesh: c.mesh, found: false, base: c.base, pbAbs: c.pb, on: c.on,
      box: [c.pb[0] - PIC.u0, c.pb[1] - PIC.v0, c.pb[2] - PIC.u0, c.pb[3] - PIC.v0],
    }));
    return w.targets;
  }
  candidate(type, spot, accepted, cands, freeIdx) {
    const w = this.w, b = new B();
    MODELS[type](b, w.rng, {});
    for (let attempt = 0; attempt < 14; attempt++) {
      const s = spot(type);
      if (!s) continue;
      const baked = bake(b.parts, s.M);
      const pb = projBox(baked.box);
      if (!w.insidePic(pb, 14)) continue;
      if (s.sec !== undefined && !this.inSec(pb, s.sec, 2)) continue;
      // a thing standing on a rock brings its own collision ball (clear of the rock under it)
      const [cx, cy, cz, r] = s.ball || [...baked.box.getCenter(new V3()).toArray(), baked.box.getSize(new V3()).length() * 0.5 * (s.k ?? 0.62)];
      const c = new V3(cx, cy, cz);
      if (this.space.hits(c.x, c.y, c.z, r)) continue;
      if (this.noGo.some(([u, v, R]) => Math.hypot(Math.max(pb[0] - u, 0, u - pb[2]), Math.max(pb[1] - v, 0, v - pb[3])) < R)) continue;
      const clash = (o) => o.pb[0] < pb[2] + 3 && o.pb[2] > pb[0] - 3 && o.pb[1] < pb[3] + 3 && o.pb[3] > pb[1] - 3;
      if (accepted.some(clash) || cands.some(clash)) continue;
      const idx = freeIdx.pop();
      if (idx === undefined) return null;
      const base = TARGET_BASE + idx * 64;
      const g = new THREE.BufferGeometry();
      g.setIndex(new THREE.BufferAttribute(baked.idx, 1));
      g.setAttribute('position', new THREE.BufferAttribute(baked.pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(baked.nor, 3));
      g.setAttribute('color', new THREE.BufferAttribute(baked.col, 3, true));
      const ids = new Float32Array(baked.count);
      for (let i = 0; i < baked.count; i++) ids[i] = base + (baked.part[i] % 64);
      g.setAttribute('aId', new THREE.BufferAttribute(ids, 1));
      g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, w.gl.colMat);
      mesh.matrixAutoUpdate = false;
      w.gl.scene.add(mesh);
      return { type, idx, base, mesh, pb, on: s.on, sph: this.space.add(c.x, c.y, c.z, r) };
    }
    return null;
  }
  scene(extra) {
    const w = this.w;
    w.flush();
    return { world: w, pic: PIC, W: PW, H: PH, targets: w.targets, zMax: 14 / 0.3, inkK: 0.3, ...extra };
  }
}

// ================================================================= the planet's plan
// Where the land, countries, deserts, forests, ice and islands are on a planet, made from one
// seed so the galaxy can show the same planet (small) that stage 2 shows (big).
const NAMES1 = ['Zib', 'Wum', 'Pop', 'Bloo', 'Kip', 'Tor', 'Mim', 'Fen', 'Gal', 'Nub', 'Quo', 'Ral', 'Sel', 'Yaw', 'Dov', 'Lum'];
const NAMES2 = ['bo', 'ble', 'ton', 'ix', 'ora', 'umba', 'ee', 'opolis', 'aris', 'oon', 'ella', 'ando', 'ino', 'ula'];
// Country colours, like an illustrated map: neighbours never share one.
const COUNTRY_COLS = ['#8fd16a', '#c9dd6b', '#7fd0b0', '#f3b48f', '#cdb8ea', '#f4b6c2'];
const FLAG_COLS = [C.red, C.white, C.blue, C.yellow, C.green, C.orange, C.purple, C.navy, C.pink, C.teal];
export function planetPlan(seed) {
  const rng = mulberry32(seed ^ 0xb10b);
  const plan = { key: seed, sea: pick(rng, [LAND.ocean, '#4aa0dc', '#46a6d6']), conts: [], countries: [], deserts: [], forests: [], islands: [], ice: [] };
  plan.name = pick(rng, NAMES1) + pick(rng, NAMES2);
  // the continents sit on the side we see: one in the middle, five round it, two behind
  for (let k = 0, tries = 0; k < 9 && tries < 1200; tries++) {
    const d = randDir(rng), f = d.dot(VIEW);
    if (k === 0 ? f < 0.9 : k < 7 ? f < 0.28 || f > 0.8 : f > -0.5) continue;
    if (d.y > 0.66 || d.y < -0.8) continue;
    if (!plan.conts.every((o) => o.c.dot(d) < Math.cos(0.56))) continue;
    const caps = [];
    let p = d.clone();
    const n = 13 + Math.floor(rng() * 8);
    for (let i = 0; i < n; i++) {
      caps.push({ d: p.clone(), a: rr(rng, 0.11, 0.25) });
      // a few small bumps along the coast make it less round
      if (rng() < 0.6) caps.push({ d: stepDir(p, rr(rng, 0.12, 0.22), rng), a: rr(rng, 0.03, 0.07) });
      p = stepDir(caps[Math.floor(rng() * caps.length)].d, rr(rng, 0.09, 0.18), rng);
    }
    plan.conts.push({ c: d, caps, rad: Math.max(...caps.map((c) => c.d.angleTo(d) + c.a)) });
    k++;
  }
  // countries: each continent is split into 1-3 countries, each a cluster of its land caps
  for (const ct of plan.conts) {
    const big = ct.caps.filter((c) => c.a > 0.08);
    const nC = Math.min(3, 1 + Math.floor(ct.caps.length / 9));
    const seeds = [pick(rng, big)];
    while (seeds.length < nC) {
      let best = null, bd = -1;
      for (const c of big) { const dd = Math.min(...seeds.map((s) => s.d.angleTo(c.d))); if (dd > bd) { bd = dd; best = c; } }
      if (bd < 0.22) break;
      seeds.push(best);
    }
    const first = plan.countries.length;
    for (const sd of seeds) plan.countries.push({ id: plan.countries.length, d: sd.d.clone(), caps: [] });
    ct.countries = plan.countries.slice(first);
    for (const c of ct.caps) {
      let bi = first, bd = 9;
      for (let k = first; k < plan.countries.length; k++) { const a = plan.countries[k].d.angleTo(c.d); if (a < bd) { bd = a; bi = k; } }
      plan.countries[bi].caps.push(c);
    }
  }
  const touch = (A, B) => A.caps.some((c1) => B.caps.some((c2) => c1.d.angleTo(c2.d) < c1.a + c2.a + 0.01));
  for (const A of plan.countries) A.nb = plan.countries.filter((B) => B !== A && touch(A, B));
  for (const A of plan.countries) {
    const usedC = new Set(A.nb.map((B) => B.col));
    const freeC = COUNTRY_COLS.map((_, i) => i).filter((i) => !usedC.has(i));
    A.col = freeC.length ? pick(rng, freeC) : Math.floor(rng() * COUNTRY_COLS.length);
    const f = []; while (f.length < 3) { const c = pick(rng, FLAG_COLS); if (f[f.length - 1] !== c) f.push(c); }
    A.flag = f;
  }
  for (const ct of plan.conts) {
    const lat = Math.abs(ct.c.y);
    const nd = lat < 0.45 ? 1 + Math.floor(rng() * 2) : 0, nf = 1 + Math.floor(rng() * 3);
    for (let i = 0; i < nd; i++) { const cp = pick(rng, ct.caps); plan.deserts.push({ d: stepDir(cp.d, rr(rng, 0, cp.a * 0.4), rng), a: cp.a * rr(rng, 0.45, 0.75) }); }
    for (let i = 0; i < nf; i++) { const cp = pick(rng, ct.caps); plan.forests.push({ d: stepDir(cp.d, rr(rng, 0, cp.a * 0.5), rng), a: cp.a * rr(rng, 0.35, 0.6) }); }
  }
  // islands, mostly in little chains
  for (let ch = 0; ch < 9; ch++) {
    let p = null;
    for (let t = 0; t < 60 && !p; t++) { const d = randDir(rng); if (d.dot(VIEW) > -0.2 && !onLand(plan, d, -0.05)) p = d; }
    if (!p) continue;
    const n = 1 + Math.floor(rng() * 4);
    for (let i = 0; i < n; i++) { if (!onLand(plan, p, -0.03)) plan.islands.push({ d: p.clone(), a: rr(rng, 0.012, 0.028) }); p = stepDir(p, rr(rng, 0.035, 0.06), rng); }
  }
  // the ice cap at the top, with a wavy edge
  plan.ice.push({ d: YV.clone(), a: 0.33 });
  for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + rr(rng, -0.2, 0.2), t = rr(rng, 0.3, 0.36); plan.ice.push({ d: new V3(Math.cos(a) * Math.sin(t), Math.cos(t), Math.sin(a) * Math.sin(t)).normalize(), a: rr(rng, 0.05, 0.11) }); }
  return plan;
}
const inCaps = (list, d, m) => list.some((c) => d.dot(c.d) > Math.cos(Math.max(0.001, c.a - m)));
// on continent ct's land (a quick test of its whole outline first)
const inCont = (ct, d, m) => d.dot(ct.c) > Math.cos(Math.min(Math.PI, ct.rad - m)) && inCaps(ct.caps, d, m);
function onLand(plan, d, m = 0) { return plan.conts.some((c) => inCont(c, d, m)) || inCaps(plan.forests, d, m) || inCaps(plan.deserts, d, m) || inCaps(plan.ice, d, m); }
// The country at direction d: the land of each continent is shared out between its
// countries by which country's middle is nearest, so borders are clean straight lines.
function countryAt(plan, d, m = 0) {
  let best = null, bd = -2;
  for (const ct of plan.conts) if (inCont(ct, d, m)) for (const c of ct.countries) { const dd = d.dot(c.d); if (dd > bd) { bd = dd; best = c; } }
  return best;
}
// The land of each country as one mesh: every land cap, cut along the borders.
const LAND_MESH = new Map();
function landMeshes(plan) {
  let out = LAND_MESH.get(plan.key);
  if (out) return out;
  const pos = plan.countries.map(() => []);
  const owner = (p) => { const c = countryAt(plan, p, -0.004); return c ? c.id : -1; };
  const clip = (poly, n) => {
    const res = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b2 = poly[(i + 1) % poly.length], da = a.dot(n), db = b2.dot(n);
      if (da >= 0) res.push(a);
      if ((da >= 0) !== (db >= 0)) res.push(a.clone().lerp(b2, da / (da - db)));
    }
    return res;
  };
  for (const ct of plan.conts) for (const c of ct.caps) {
    if (c.d.dot(VIEW) < -0.35) continue; // never seen
    const g = capGeom(c.a, 40), q = qUp(c.d);
    const vs = []; for (let i = 0; i < g.n; i++) vs.push(new V3(g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]).applyQuaternion(q));
    const ow = vs.map(owner);
    for (let t = 0; t < g.idx.length; t += 3) {
      const tri = [vs[g.idx[t]], vs[g.idx[t + 1]], vs[g.idx[t + 2]]];
      const o = [ow[g.idx[t]], ow[g.idx[t + 1]], ow[g.idx[t + 2]]];
      if (o[0] === o[1] && o[1] === o[2]) { if (o[0] >= 0) pos[o[0]].push(...tri); continue; }
      const cand = [...new Set(o)].filter((k) => k >= 0);
      for (const k of cand) {
        let poly = tri;
        for (const j of cand) if (j !== k && poly.length) poly = clip(poly, plan.countries[k].d.clone().sub(plan.countries[j].d));
        for (let i = 1; i + 1 < poly.length; i++) pos[k].push(poly[0], poly[i], poly[i + 1]);
      }
    }
  }
  out = pos.map((list) => {
    const n = list.length, P = new Float32Array(n * 3), idx = new Uint32Array(n);
    list.forEach((v, i) => { P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z; idx[i] = i; });
    return { pos: P, nor: P, n, idx };
  });
  LAND_MESH.set(plan.key, out);
  return out;
}
// How high the ground is at each kind of land (as a share of the radius): every layer of
// paint sits a little above the one under it, so none of them flicker. On a small ball the
// steps are bigger, so even a tiny planet seen from far away keeps its layers apart.
const LIFT = { sea: 1, island: 1.004, grass: 1.004, forest: 1.0064, desert: 1.0074, snow: 1.0084 };
const lift = (kind, R) => 1 + (LIFT[kind] - 1) * Math.max(1, 30 / R);
function biomeAt(plan, d, m = 0) {
  if (inCaps(plan.ice, d, m)) return 'snow';
  if (inCaps(plan.deserts, d, m)) return 'desert';
  if (inCaps(plan.forests, d, m)) return 'forest';
  if (plan.conts.some((c) => inCont(c, d, m))) return 'grass';
  if (inCaps(plan.islands, d, m)) return 'island';
  return 'sea';
}

// Draws the planet into b: sea, countries (each with its own colour and outline), forests,
// deserts, ice and the soft glow of air round it. R: its radius. Used at both sizes, so the
// dive matches.
function drawGlobe(b, plan, R, x = 0, y = 0, z = 0) {
  const at = (d, k) => new M4().makeTranslation(x, y, z).multiply(new M4().makeRotationFromQuaternion(qUp(d))).multiply(S1(R * k));
  b.ball(x, y, z, R, plan.sea, 144, 90);
  // each country is one piece with its own colour, so ink outlines its coast and borders
  landMeshes(plan).forEach((g, k) => { if (g.n) b.add(g, at(YV, lift('grass', R)), COUNTRY_COLS[plan.countries[k].col]); });
  for (const c of plan.islands) { b.inkGroup(); b.add(capGeom(c.a, 16), at(c.d, lift('island', R)), LAND.sand); b.add(capGeom(c.a * 0.55, 12), at(c.d, lift('island', R) + 0.0012 * Math.max(1, 30 / R)), LAND.grass); b.inkGroup(false); }
  for (const c of plan.forests) b.add(capGeom(c.a, 32), at(c.d, lift('forest', R)), LAND.forest);
  for (const c of plan.deserts) b.add(capGeom(c.a, 32), at(c.d, lift('desert', R)), LAND.desert);
  b.inkGroup(); for (const c of plan.ice) b.add(capGeom(c.a, 36), at(c.d, lift('snow', R)), LAND.snow); b.inkGroup(false);
  b.glow();
  b.add(haloGeom(), new M4().makeTranslation(x, y, z).multiply(new M4().makeRotationFromQuaternion(qUp(VIEW))).multiply(new M4().makeScale(R, R * 0.02, R)), '#bfe6ff');
  b.glow(false);
}

// ================================================================= stage 1: the galaxy
// A round spiral galaxy cut into sections, like the rooms of a building: the bright core,
// an inner ring of 4 and an outer ring of 7 curved arms (each a themed cluster with its own
// colour), and the 4 dark corners of deep space round it. Narrow lanes of starlight run
// between the sections.
const GAL_TYPES = ['rocket', 'alien', 'ufo', 'astronaut', 'satellite', 'rover', 'robot', 'spaceDog'];
const GAL_SETS = [['rocket', 20], ['alien', 20], ['ufo', 20], ['astronaut', 20], ['satellite', 20], ['rover', 15], ['robot', 12], ['spaceDog', 10]];
const GE = [412, 306]; // the galaxy's outline in the picture (half width, half height)
const R_CORE = 0.22, R_MID = 0.55, TW = 1.25; // ring radii (share of the outline) and the arms' twist
const LANE = 5; // half the width of the lanes between sections
const THEMES = {
  home: '#434aa3', ice: '#2b789f', lava: '#7d3049', candy: '#8b3f88', giants: '#2a7266', mines: '#68513c',
  port: '#4c5c7e', nursery: '#5f3aa2', hole: '#221b3c', alien: '#3f6e38', comets: '#355a8a',
};
const mod = (a, n) => ((a % n) + n) % n;

// Which section a picture point (u, v) is in, and how far it is from the section's edge.
function galaxySections(lay) {
  const a0 = lay() * TAU, a1 = lay() * TAU;
  const sec = (u, v) => {
    const x = u / GE[0], y = v / GE[1], rn = Math.hypot(x, y);
    if (rn >= 1) return { i: 12 + (u > 0 ? 1 : 0) + (v > 0 ? 2 : 0), edge: Math.min((rn - 1) * GE[1], PW / 2 - Math.abs(u), PH / 2 - Math.abs(v)) };
    if (rn < R_CORE) return { i: 0, edge: (R_CORE - rn) * GE[1] };
    const inner = rn < R_MID, n = inner ? 4 : 7, w = TAU / n;
    const phi = mod(Math.atan2(y, x) - TW * rn - (inner ? a0 : a1), TAU), k = Math.floor(phi / w), f = phi - k * w;
    const side = Math.min(f, w - f) * rn * GE[1] / Math.sqrt(1 + (TW * rn) ** 2);
    const rad = (inner ? Math.min(rn - R_CORE, R_MID - rn) : Math.min(rn - R_MID, 1 - rn)) * GE[1];
    return { i: (inner ? 1 : 5) + k, edge: Math.min(side, rad) };
  };
  // the outline of each ring section, set in from the lanes
  const outline = (i) => {
    const inner = i < 5, k = inner ? i - 1 : i - 5, n = inner ? 4 : 7, w = TAU / n, off = inner ? a0 : a1;
    const r0 = (inner ? R_CORE : R_MID) + LANE / GE[1], r1 = (inner ? R_MID : 1) - LANE / GE[1];
    const dphi = (rn) => LANE * Math.sqrt(1 + (TW * rn) ** 2) / (rn * GE[1]);
    const at = (rn, phi) => { const th = phi + TW * rn + off; return [Math.cos(th) * rn * GE[0], Math.sin(th) * rn * GE[1]]; };
    const pts = [], N = 22, M = inner ? 14 : 24;
    for (let j = 0; j <= N; j++) { const rn = r0 + (r1 - r0) * j / N; pts.push(at(rn, k * w + dphi(rn))); }
    for (let j = 1; j < M; j++) pts.push(at(r1, k * w + dphi(r1) + (w - 2 * dphi(r1)) * j / M));
    for (let j = N; j >= 0; j--) { const rn = r0 + (r1 - r0) * j / N; pts.push(at(rn, (k + 1) * w - dphi(rn))); }
    for (let j = M - 1; j > 0; j--) pts.push(at(r0, k * w + dphi(r0) + (w - 2 * dphi(r0)) * j / M));
    return pts;
  };
  return { sec, outline };
}

function buildGalaxy(gl, seed) {
  const st = new Stage(gl, seed);
  const w = st.w, lay = mulberry32(seed ^ 0x6a1a);
  const plan = planetPlan(seed ^ 0x9e37);
  const { sec, outline } = galaxySections(lay);
  st.sec = sec;
  let avoid = null; // once the things to find are placed: their picture boxes, kept clear
  const put = (name, M, o, opt = {}) => st.put(name, M, o, avoid ? { avoid, ...opt } : opt);
  const plane = (u, v, y = 0) => { const p = atUVy(u, v, y); return [p.x, p.z]; };

  // ------------------------------------------------------------ the sections
  const ringThemes = Object.keys(THEMES);
  for (let i = ringThemes.length - 1; i > 0; i--) { const j = Math.floor(lay() * (i + 1)); [ringThemes[i], ringThemes[j]] = [ringThemes[j], ringThemes[i]]; }
  // the home system goes in the inner ring, so the dive into its planet is easy to follow
  const hi = ringThemes.indexOf('home'), hs = Math.floor(lay() * 4);
  [ringThemes[hi], ringThemes[hs]] = [ringThemes[hs], ringThemes[hi]];
  const S = []; // per section: theme, sampling box, area
  S[0] = { theme: 'core', box: [-GE[0] * R_CORE, -GE[1] * R_CORE, GE[0] * R_CORE, GE[1] * R_CORE] };
  for (let i = 1; i <= 11; i++) {
    const pts = outline(i);
    const us = pts.map((p) => p[0]), vs = pts.map((p) => p[1]);
    S[i] = { theme: ringThemes[i - 1], pts, box: [Math.min(...us), Math.min(...vs), Math.max(...us), Math.max(...vs)] };
  }
  for (let q = 0; q < 4; q++) S[12 + q] = { theme: 'deep', box: [q & 1 ? 0 : -PW / 2, q & 2 ? 0 : -PH / 2, q & 1 ? PW / 2 : 0, q & 2 ? PH / 2 : 0] };
  for (const s of S) { s.bodies = []; s.planets = []; s.craft = []; }
  // a random picture point well inside section i
  const P = (i, m = 8) => {
    const [u0, v0, u1, v1] = S[i].box;
    for (let t = 0; t < 300; t++) { const u = rr(lay, u0, u1), v = rr(lay, v0, v1), s = sec(u, v); if (s.i === i && s.edge >= m) return [u, v]; }
    return null;
  };
  const freeIn = (i, yMin = 8, yMax = 120, m = 8) => { const p = P(i, m); return p && atUVy(p[0], p[1], rr(lay, yMin, yMax)); };
  const addBody = (i, c, r, kind) => { const o = { c, r }; S[i].planets.push(o); if (!['gas', 'ringed', 'candy'].includes(kind)) S[i].bodies.push(o); };
  // n of a model in section i; make(p) returns [matrix, options] for a point p
  const scatter = (i, name, n, make, opt = {}, yr = [8, 120]) => {
    let k = 0;
    for (let t = 0; t < n * 6 && k < n; t++) {
      const p = freeIn(i, yr[0], yr[1], opt.m ?? 6);
      if (!p) break;
      const [M, o] = make(p);
      const r = put(name, M, o, { k: 0.55, sec: i, ...opt });
      if (r) { k++; if (opt.onPut) opt.onPut(r, o, p); }
    }
    return k;
  };
  const tumble = (p, s = 1) => new M4().compose(p, new Q().setFromEuler(new THREE.Euler(lay() * TAU, lay() * TAU, 0)), new V3(s, s, s));

  // the disc under everything; its colour shows in the lanes between the sections
  {
    const b = new B();
    const rim = []; for (let j = 0; j < 160; j++) { const a = j / 160 * TAU; rim.push(...plane(Math.cos(a) * (GE[0] + 3), Math.sin(a) * (GE[1] + 3))); }
    b.slab(`gdisc${seed}`, rim, -6, 0, '#6b62c8');
    for (let i = 1; i <= 11; i++) b.slab(`gsec${seed}_${i}`, S[i].pts.flatMap(([u, v]) => plane(u, v)), 0, 0.8, THEMES[S[i].theme]);
    // the bright middle: soft layers of light with no outlines
    const cr = GE[0] * R_CORE, ck = GE[1] / GE[0];
    const ellip = (r, y) => { const pts = []; for (let j = 0; j < 64; j++) { const a = j / 64 * TAU; pts.push(...plane(Math.cos(a) * r, Math.sin(a) * r * ck)); } return pts; };
    b.slab(`gcore${seed}`, ellip(cr - LANE, 0), 0, 0.8, '#7a5fb8');
    b.glow();
    b.slab(`gcore1_${seed}`, ellip(cr * 0.82, 0), 0.8, 1.2, '#c89ad8');
    b.slab(`gcore2_${seed}`, ellip(cr * 0.62, 0), 1.2, 1.6, '#f3c98a');
    b.ball(0, 0, 0, [cr * 0.44, 9, cr * 0.44], SPACE.core, 48, 24);
    b.ball(0, 0, 0, [cr * 0.3, 14, cr * 0.3], '#fff0bf', 40, 24);
    b.ball(0, 0, 0, [cr * 0.16, 19, cr * 0.16], C_WHITE, 32, 20);
    b.glow(false);
    st.raw(b);
    st.space.add(0, 0, 0, cr * 0.4);
  }

  // ------------------------------------------------------------ solar systems
  // A sun with planets on flat orbits, as big as fits in section i.
  let home = null;
  const system = (i, o = {}) => {
    for (let t = 0; t < 30; t++) {
      const p = P(i, 30);
      if (!p) return;
      const y = rr(lay, 25, 60), c = atUVy(p[0], p[1], y), rs = o.rs ? rr(lay, ...o.rs) : rr(lay, 8, 14);
      if (!put('sun', T(c).multiply(MBB), { r: rs, face: lay() < 0.8, pts: 12 + 2 * Math.floor(lay() * 3), cols: o.sunCols && pick(lay, o.sunCols) }, { k: 0.5, sec: i, m: 4 })) continue;
      const cu = projU(c.x, c.y, c.z), cv = projV(c.x, c.y, c.z);
      const fits = (R) => { if (avoid && avoid.some((o2) => o2[0] < cu + R && o2[2] > cu - R && o2[1] < cv + R && o2[3] > cv - R)) return false; for (let j = 0; j < 16; j++) { const a = j / 16 * TAU, q = c.clone().add(new V3(Math.cos(a) * R, 0, Math.sin(a) * R)), s = sec(projU(q.x, q.y, q.z), projV(q.x, q.y, q.z)); if (s.i !== i || s.edge < 4) return false; } return true; };
      const ob = new B();
      ob.glow();
      let ri = rs * 1.8;
      for (let n = 0; n < (o.orbits || 4); n++) {
        const pr0 = o.home && n === 1 ? RP : (o.big ? rr(lay, 6, 11) : pick(lay, [3, 3.5, 4, 5, 6, 7])) * rr(lay, 0.9, 1.15);
        const step = pr0 + rr(lay, 6, 11);
        if (!fits(ri + step + pr0)) break;
        ri += step;
        const phi = lay() * TAU, pc = c.clone().add(new V3(Math.cos(phi) * ri, 0, Math.sin(phi) * ri));
        if (o.home && n === 1) {
          const gap = (RP * 2.0) / ri;
          loopArc(ob, c.x, c.y, c.z, ri, 0.32, SPACE.orbit, phi + gap, TAU - 2 * gap);
          home = { c: pc, r: RP };
        } else {
          loop(ob, c.x, c.y, c.z, ri, 0.32, SPACE.orbit);
          const kind = pick(lay, o.kinds || ['rocky', 'gas', 'ringed', 'ice', 'lava', 'candy', 'moon', 'rocky', 'gas', 'jungle']);
          if (put('planet', T(pc), { r: pr0, kind }, { k: kind === 'ringed' ? 0.75 : 0.58 })) {
            addBody(i, pc, pr0, kind);
            for (let m = 0; m < (pr0 > 4.5 ? Math.floor(lay() * (o.big ? 5 : 3)) : 0); m++) {
              const md = randDir(lay), mr = rr(lay, 0.9, 1.9), mc = pc.clone().addScaledVector(md, pr0 * (kind === 'ringed' ? 2.2 : 1) + rr(lay, 2.5, 6));
              if (put('planet', T(mc), { r: mr, kind: pick(lay, ['moon', 'moon', 'rocky', 'ice']) }, { k: 0.58 })) addBody(i, mc, mr, 'moon');
            }
          }
        }
        ri += pr0;
      }
      // an asteroid belt round the outside, if there is room
      if (o.belt !== false && fits(ri + 12)) {
        const rb = ri + 7;
        for (let a = 0; a < 70; a++) {
          const ph = lay() * TAU, rad = rb + rr(lay, -3.5, 3.5), ac = c.clone().add(new V3(Math.cos(ph) * rad, rr(lay, -1.5, 1.5), Math.sin(ph) * rad)), ar = rr(lay, 0.5, 2.0);
          if (put('asteroid', tumble(ac), { r: ar, col: o.rockCol }, { k: 0.5 }) && ar > 1.4) S[i].bodies.push({ c: ac, r: ar * 0.8 });
        }
      }
      ob.glow(false);
      st.raw(ob);
      S[i].planets.push({ c, r: rs * 1.3 });
      return c;
    }
  };

  // ------------------------------------------------------------ what each section holds
  const lonePlanets = (i, n, kinds, sz = [2.5, 7]) => scatter(i, 'planet', n, (p) => { const kind = pick(lay, kinds); return [T(p), { r: rr(lay, ...sz), kind }]; }, { k: 0.6, onPut: (r, o, p) => addBody(i, p, o.r, o.kind) });
  const rocks = (i, n, col, sz = [0.7, 3]) => scatter(i, 'asteroid', n, (p) => [tumble(p), { r: rr(lay, ...sz), col: col && pick(lay, col) }], { k: 0.5, onPut: (r, o, p) => { if (o.r > 1.5) S[i].bodies.push({ c: p, r: o.r * 0.8 }); } });
  const field = (i, n, col) => {
    const c = freeIn(i, 15, 100, 25);
    if (!c) return;
    const fr = rr(lay, 16, 26);
    for (let k = 0; k < n; k++) {
      const p = c.clone().addScaledVector(randDir(lay), Math.pow(lay(), 0.7) * fr), ar = rr(lay, 0.5, 2.8) * (k < 3 ? 1.6 : 1);
      if (put('asteroid', tumble(p), { r: ar, col: col && pick(lay, col) }, { k: 0.5, sec: i }) && ar > 1.5) S[i].bodies.push({ c: p, r: ar * 0.8 });
    }
  };
  const craft = (i, name, n, sz) => scatter(i, name, n, (p) => [T(p).multiply(RY(lay() * TAU)).multiply(RX(rr(lay, -0.35, 0.35))).multiply(S1(sz ? rr(lay, ...sz) : 1)), { r: rr(lay, 6, 8) }], { onPut: (r) => S[i].craft.push({ c: r.c, r: r.r }) });
  const puffs = (i, n, cols, sz = [12, 26]) => scatter(i, 'nebula', n, (p) => [T(p).multiply(RY(lay() * TAU)), { r: rr(lay, ...sz), cols }], { k: 0.45 }, [10, 60]);
  const comets = (i, n) => scatter(i, 'comet', n, (p) => { const ang = Math.atan2(-projV(p.x, p.y, p.z), projU(p.x, p.y, p.z)) + Math.PI + rr(lay, -0.6, 0.6); return [T(p).multiply(MBB).multiply(RZ(ang)), { r: rr(lay, 1.4, 2.4) }]; }, { k: 0.4 });
  const SWEETS = ['cupcake', 'lollipop', 'candyCane', 'donut', 'gingerbread', 'iceCream', 'sweetJar'].filter((n) => MODELS[n]);
  const LOST = ['rubberDuck', 'oddSock', 'cupcake', 'umbrellaSmall', 'alarmClock', 'pizzaBox', 'gameController', 'slipper', 'yarnBall', 'sandwich', 'banana'].filter((n) => MODELS[n]);
  const floaters = (i, list, n, sz = [0.25, 0.36]) => { for (let k = 0; k < n; k++) scatter(i, pick(lay, list), 1, (p) => [new M4().compose(p, new Q().setFromEuler(new THREE.Euler(lay() * TAU, lay() * TAU, lay() * TAU)), new V3(1, 1, 1).multiplyScalar(rr(lay, ...sz))), {}], { k: 0.5 }); };
  const onBodies = (i, name, n, minR = 2.5) => {
    const big = S[i].bodies.filter((o) => o.r >= minR);
    for (let k = 0; k < n && big.length; k++) {
      const o = pick(lay, big); let nn = randDir(lay); if (nn.dot(VIEW) < 0.3) nn.addScaledVector(VIEW, 1).normalize();
      put(name, standM(o.c, nn, o.r * 0.96, o.r / 6), {}, { k: 0.5 });
    }
  };
  const FILL = {
    home: (i) => { system(i, { home: true, orbits: 5 }); lonePlanets(i, 4, ['moon', 'rocky']); rocks(i, 14); onBodies(i, 'moonFlag', 3); craft(i, 'spaceTaxi', 2); },
    ice: (i) => { system(i, { sunCols: [['#eaf6ff', '#bfe3ff'], ['#d6f0ff', '#ffffff']], kinds: ['ice', 'ice', 'moon', 'ice', 'gas'], rockCol: ['#e6f3ff', '#cfe3f5'] }); comets(i, 5); rocks(i, 22, ['#e6f3ff', '#cfe3f5', '#b9d5ec']); lonePlanets(i, 5, ['ice', 'moon']); },
    lava: (i) => { system(i, { rs: [13, 18], sunCols: [['#ff8a5c', '#ffb35c'], ['#ff6f4f', '#ffc061']], kinds: ['lava', 'lava', 'rocky', 'lava', 'moon'], rockCol: ['#c0603a', '#8a3b2f'] }); rocks(i, 22, ['#c0603a', '#8a3b2f', '#e0844a']); scatter(i, 'supernova', 1, (p) => [T(p).multiply(MBB).multiply(RZ(lay() * TAU)), { r: rr(lay, 7, 10) }]); lonePlanets(i, 3, ['lava', 'rocky']); },
    candy: (i) => { system(i, { kinds: ['candy', 'candy', 'ringed', 'candy', 'gas'], sunCols: [['#ffd1e6', '#ff9ccd']], belt: false }); puffs(i, 5, [C.pink, C.rose]); puffs(i, 3, [C.lilac, '#ffc2e2']); floaters(i, SWEETS.length ? SWEETS : LOST, 14, [0.3, 0.45]); lonePlanets(i, 3, ['candy']); },
    giants: (i) => { system(i, { big: true, orbits: 3, kinds: ['ringed', 'gas', 'ringed'], belt: false }); lonePlanets(i, 2, ['ringed', 'gas'], [10, 16]); lonePlanets(i, 5, ['moon', 'ice', 'rocky'], [1.5, 3.5]); rocks(i, 10); },
    mines: (i) => { field(i, 60); field(i, 50); rocks(i, 30); onBodies(i, 'moonBase', 6, 2); craft(i, 'freighter', 4); scatter(i, 'junk', 20, (p) => [tumble(p), {}], { k: 0.5 }); scatter(i, 'spaceSign', 2, (p) => [T(p).multiply(RY(lay() * TAU)), {}]); },
    port: (i) => { craft(i, 'station', 2); craft(i, 'fuelStation', 1); craft(i, 'spaceBus', 5); craft(i, 'spaceTaxi', 8); craft(i, 'spaceCafe', 2); scatter(i, 'spaceSign', 2, (p) => [T(p).multiply(RY(lay() * TAU)), {}]); craft(i, 'freighter', 2); scatter(i, 'buoy', 16, (p) => [T(p).multiply(RX(rr(lay, -0.2, 0.2))), {}], { k: 0.5 }); rocks(i, 10); },
    nursery: (i) => { puffs(i, 7, null); scatter(i, 'ringNebula', 2, (p) => [T(p).multiply(RX(rr(lay, -0.4, 0.4))), { r: rr(lay, 8, 12) }], { k: 0.5 }); scatter(i, 'pulsar', 1, (p) => [T(p).multiply(RX(rr(lay, -0.6, 0.6))).multiply(RZ(rr(lay, -0.8, 0.8))), { r: 2.5 }], { k: 0.45 }); scatter(i, 'sun', 5, (p) => [T(p).multiply(MBB), { r: rr(lay, 3, 5.5), face: true, pts: 10 }], { k: 0.5 }); lonePlanets(i, 4, ['rocky', 'gas', 'moon']); },
    hole: (i) => {
      const p = P(i, 45);
      if (p) {
        const c = atUVy(p[0], p[1], 40), r = rr(lay, 10, 13);
        if (put('blackHole', T(c), { r }, { k: 0.6, sec: i })) {
          for (let k = 0; k < 70; k++) { // junk and rocks swirling in
            const a = k * 0.55 + lay() * 0.3, d = r * 3.4 + k * 0.75, q = c.clone().add(new V3(Math.cos(a) * d, rr(lay, -3, 3), Math.sin(a) * d));
            put(lay() < 0.4 ? 'junk' : 'asteroid', tumble(q), { r: rr(lay, 0.6, 1.8) }, { k: 0.5, sec: i });
          }
        }
      }
      scatter(i, 'pulsar', 1, (q) => [T(q).multiply(RX(rr(lay, -0.6, 0.6))), { r: 2.2 }], { k: 0.45 }); comets(i, 2); scatter(i, 'spaceSign', 1, (q) => [T(q).multiply(RY(lay() * TAU)), {}]); lonePlanets(i, 4, ['moon', 'rocky', 'lava']); rocks(i, 14);
    },
    alien: (i) => { system(i, { kinds: ['jungle', 'jungle', 'rocky', 'jungle', 'moon'], sunCols: [['#d7ff8a', '#a6e05a']] }); lonePlanets(i, 5, ['jungle', 'moon']); onBodies(i, 'moonBase', 6, 2.5); onBodies(i, 'moonFlag', 3, 2.5); rocks(i, 14, ['#9fc58a', '#7fa06a']); craft(i, 'spaceTaxi', 2); },
    comets: (i) => { system(i, { rs: [6, 9], orbits: 2, kinds: ['ice', 'moon'] }); comets(i, 9); rocks(i, 34, ['#e6f3ff', SPACE.rock, '#cfe3f5']); lonePlanets(i, 3, ['ice', 'moon']); },
  };
  for (let i = 1; i <= 11; i++) FILL[S[i].theme](i);
  // the core: little bright suns and a ring of sparkles round the middle
  for (let k = 0; k < 18; k++) { const a = k / 18 * TAU + lay() * 0.3, r = rr(lay, 0.55, 0.95) * GE[0] * R_CORE; put('sparkle', T(atUVy(Math.cos(a) * r, Math.sin(a) * r * GE[1] / GE[0], rr(lay, 20, 60))).multiply(MBB), { r: rr(lay, 2, 4), col: pick(lay, ['#fff6d8', '#ffe39a', '#ffffff']) }, { k: 0.5, sec: 0 }); }
  scatter(0, 'sun', 4, (p) => [T(p).multiply(MBB), { r: rr(lay, 3, 5), face: lay() < 0.7, pts: 10 }], { k: 0.5, m: 4 });
  lonePlanets(0, 4, ['rocky', 'moon', 'gas']);
  rocks(0, 10);
  // the dark corners: faraway galaxies, star pictures, comets and lost things
  for (let q = 12; q < 16; q++) {
    scatter(q, 'galaxyTiny', 2, (p) => [T(p).multiply(RX(rr(lay, -0.5, 0.5))).multiply(RY(lay() * TAU)), { r: rr(lay, 6, 11) }], { k: 0.5 }, [-30, 30]);
    for (let k = 0; k < 2; k++) {
      const pts = [[0, 0]];
      for (let j = 1; j < 5 + Math.floor(lay() * 4); j++) { const [px, py] = pick(lay, pts); const a = lay() * TAU, d = rr(lay, 5, 10); pts.push([px + Math.cos(a) * d, py + Math.sin(a) * d]); }
      scatter(q, 'constellation', 1, (p) => [T(p).multiply(MBB), { pts }], { k: 0.4 }, [40, 140]);
    }
    comets(q, 1);
    lonePlanets(q, 4, ['moon', 'rocky', 'ice', 'gas', 'ringed', 'jungle']);
    rocks(q, 12);
    floaters(q, LOST, 4);
    craft(q, pick(lay, ['spaceBus', 'freighter', 'spaceTaxi']), 2);
    scatter(q, 'junk', 4, (p) => [tumble(p), {}], { k: 0.5 });
  }
  // ------------------------------------------------------------ the home planet
  // Its continents and countries match stage 2. Nothing may cover it, so the dive shows it clearly.
  if (!home) home = { c: atUVy(S[1].box[0] + 60, S[1].box[1] + 40, 50), r: RP };
  {
    const b = new B();
    drawGlobe(b, plan, RP, home.c.x, home.c.y, home.c.z);
    st.raw(b);
    st.space.add(home.c.x, home.c.y, home.c.z, RP * 1.3);
    st.noGo.push([projU(home.c.x, home.c.y, home.c.z), projV(home.c.x, home.c.y, home.c.z), RP * 1.9]);
  }

  // ------------------------------------------------------------ stars
  stars(st, lay, 2600, 170, (u, v) => atUVy(u, v, rr(lay, 0.6, 140)));
  // glittering dust along the lanes between the sections
  for (let k = 0, n = 0; k < 20000 && n < 700; k++) {
    const u = rr(lay, -GE[0], GE[0]), v = rr(lay, -GE[1], GE[1]), s = sec(u, v);
    if (s.i >= 12 || s.edge > LANE * 0.8) continue;
    if (put('starDot', T(atUVy(u, v, rr(lay, 1.2, 3))), { r: rr(lay, 0.3, 0.7), col: pick(lay, ['#ffffff', '#fff3c4', '#ffd6ec', '#d9d0ff']) }, { solid: false, margin: 2 })) n++;
  }

  // ------------------------------------------------------------ the things to find
  // Spread over the sections in turn (bigger sections get more), so every one is worth a look.
  const order = [];
  for (let i = 0; i < 16; i++) { const [u0, v0, u1, v1] = S[i].box; const n = Math.max(1, Math.round((u1 - u0) * (v1 - v0) / (i >= 12 ? 26000 : 17000))); for (let k = 0; k < n; k++) order.push(i); }
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(lay() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  let turn = 0;
  const near = (list, gapMin, gapMax) => { const o = pick(lay, list); return o.c.clone().addScaledVector(randDir(lay), o.r + rr(lay, gapMin, gapMax)); };
  // standing on a rock or moon: [matrix, collision ball above the rock]
  let ball = null;
  const standOn = (list, minR, sMul, h = 2.2) => {
    const big = list.filter((o) => o.r >= minR);
    if (!big.length) return null;
    const o = pick(lay, big); let n = randDir(lay); if (n.dot(VIEW) < 0.2) n.addScaledVector(VIEW, 0.8).normalize();
    const sc = sMul(o.r), q = o.c.clone().addScaledVector(n, o.r * 0.95 + h * sc);
    ball = [q.x, q.y, q.z, h * 0.85 * sc];
    return standM(o.c, n, o.r * 0.95, sc);
  };
  st.placeTargets(GAL_TYPES, Object.fromEntries(GAL_SETS), (type) => {
    const i = order[turn++ % order.length], s = S[i];
    ball = null;
    const free = () => freeIn(i, 10, 125, 10);
    const facing = (p, sc, wob = 0.7) => p && T(p).multiply(MBB).multiply(RZ(rr(lay, -wob, wob))).multiply(RY(rr(lay, -0.6, 0.6))).multiply(S1(sc));
    let M = null, on = 'space';
    switch (type) {
      case 'rocket': { const p = free(); M = p && T(p).multiply(MBB).multiply(RZ(lay() * TAU)).multiply(RX(rr(lay, -0.5, 0.5))).multiply(S1(rr(lay, 0.55, 0.9))); break; }
      case 'astronaut': M = facing(s.craft.length && lay() < 0.6 ? near(s.craft, 2, 9) : free(), rr(lay, 0.8, 1.15), 0.9); on = 'craft'; break;
      case 'ufo': { const p = s.planets.length && lay() < 0.7 ? near(s.planets, 4, 12) : free(); M = p && T(p).multiply(RY(lay() * TAU)).multiply(RX(rr(lay, -0.35, 0.35))).multiply(S1(rr(lay, 0.65, 1.0))); on = 'planet'; break; }
      case 'satellite': { const p = s.planets.length && lay() < 0.8 ? near(s.planets, 2, 7) : free(); M = p && T(p).multiply(MBB).multiply(RZ(lay() * TAU)).multiply(RX(rr(lay, -0.6, 0.6))).multiply(S1(rr(lay, 0.55, 0.85))); on = 'orbit'; break; }
      case 'alien': M = (lay() < 0.9 && standOn(s.bodies, 1.4, () => rr(lay, 0.85, 1.2))) || facing(free(), rr(lay, 0.9, 1.2), 1); on = 'rock'; break;
      case 'rover': M = standOn(s.bodies, 1.6, (r) => Math.min(1, r / 2.6) * rr(lay, 0.8, 1), 2.4); on = 'rock'; break;
      case 'robot': M = (lay() < 0.45 && standOn(s.bodies, 1.8, () => rr(lay, 0.8, 1.05))) || facing(s.craft.length && lay() < 0.5 ? near(s.craft, 2, 8) : free(), rr(lay, 0.8, 1.05), 0.9); on = 'robot'; break;
      case 'spaceDog': M = (lay() < 0.35 && standOn(s.bodies, 2, () => rr(lay, 0.8, 1.05))) || facing(s.craft.length && lay() < 0.5 ? near(s.craft, 2, 8) : free(), rr(lay, 0.8, 1.05), 0.8); on = 'dog'; break;
    }
    return M && { M, on, sec: i, ball };
  });

  // then everything else, round the hidden objects without covering them
  avoid = w.targets.map((t) => t.pbAbs);
  // every ring section also gets little systems, soft clouds in its own colours, rocks,
  // planets, sparkles and bits, so none of it is empty
  const PUFF = { home: [C.sky, C.lilac], ice: [C.sky, C.white], lava: [C.orange, C.rose], candy: [C.pink, C.rose], giants: [C.mint, C.teal], mines: [C.tan, C.rose], port: [C.sky, C.mint], nursery: [C.pink, C.lilac], hole: [C.lilac, C.purple], alien: [C.mint, C.lime], comets: [C.sky, C.lilac] };
  for (let i = 1; i <= 11; i++) {
    const th = S[i].theme;
    for (let k = 0; k < 6; k++) system(i, { rs: [3.5, 6], orbits: 2 + (k % 2), belt: false, kinds: th === 'candy' ? ['candy'] : th === 'lava' ? ['lava', 'rocky'] : th === 'ice' ? ['ice', 'moon'] : th === 'alien' ? ['jungle', 'moon'] : undefined, sunCols: th === 'lava' ? [['#ff8a5c', '#ffb35c']] : th === 'ice' ? [['#eaf6ff', '#bfe3ff']] : undefined });
    const rc = th === 'ice' || th === 'comets' ? ['#e6f3ff', '#cfe3f5'] : th === 'lava' ? ['#c0603a', '#8a3b2f', '#e0844a'] : th === 'alien' ? ['#9fc58a', '#7fa06a', SPACE.rock] : th === 'candy' ? ['#f6c1c9', '#cdb8ec', C.butter] : null;
    puffs(i, 5, PUFF[th], [8, 18]);
    field(i, 40, rc); field(i, 40, rc);
    rocks(i, 60, rc);
    lonePlanets(i, 16, th === 'candy' ? ['candy', 'ringed', 'candy'] : th === 'lava' ? ['lava', 'rocky', 'moon'] : th === 'ice' ? ['ice', 'moon'] : th === 'alien' ? ['jungle', 'moon', 'rocky'] : ['moon', 'rocky', 'ice', 'gas', 'ringed', 'jungle', 'moon', 'rocky']);
    scatter(i, 'junk', 12, (p) => [tumble(p), {}], { k: 0.5 });
    floaters(i, th === 'candy' && SWEETS.length ? SWEETS : LOST, th === 'candy' ? 12 : 4);
    comets(i, th === 'comets' || th === 'ice' ? 4 : 1);
    scatter(i, 'sparkle', 25, (p) => [T(p).multiply(MBB).multiply(RZ(rr(lay, -0.3, 0.3))), { r: rr(lay, 1.4, 3.2) }], { k: 0.5 });
    onBodies(i, lay() < 0.5 ? 'moonFlag' : 'moonBase', 4, 2.5);
    if (th === 'port' || th === 'mines') { craft(i, 'spaceTaxi', 4); craft(i, 'freighter', 3); scatter(i, 'buoy', 10, (p) => [T(p), {}], { k: 0.5 }); }
    else craft(i, pick(lay, ['spaceTaxi', 'spaceBus', 'freighter']), 2);
  }

  stars(st, lay, 900, 60, (u, v) => atUVy(u, v, rr(lay, 0.6, 140)), avoid);

  const hu = projU(home.c.x, home.c.y, home.c.z) - PIC.u0, hv = projV(home.c.x, home.c.y, home.c.z) - PIC.v0;
  return st.scene({ sky: parseInt(SPACE.sky.slice(1), 16), home: { u: hu, v: hv, r: home.r }, plan });
}

// Little glowing dots and twinkly stars all over the picture.
function stars(st, lay, nDots, nSparks, at, avoid = null) {
  for (let i = 0; i < nDots; i++) {
    const u = rr(lay, -PW / 2, PW / 2), v = rr(lay, -PH / 2, PH / 2);
    st.put('starDot', T(at(u, v)), { r: rr(lay, 0.35, 0.95) }, { solid: false, margin: 2, avoid });
  }
  for (let i = 0, n = 0; i < nSparks * 4 && n < nSparks; i++) {
    const u = rr(lay, -PW / 2 + 5, PW / 2 - 5), v = rr(lay, -PH / 2 + 5, PH / 2 - 5);
    if (st.put('sparkle', T(at(u, v)).multiply(MBB).multiply(RZ(rr(lay, -0.3, 0.3))), { r: rr(lay, 1.2, 3.4) }, { k: 0.5, margin: 2, avoid })) n++;
  }
}
function bigCyl() {
  return cached('bigCyl', () => new THREE.CylinderGeometry(1, 1, 1, 160).translate(0, 0.5, 0));
}

// ================================================================= stage 2: the planet
// A whole round world, cut into countries like a map: each country has its own colour, its
// outline, a capital with its flag, and its own towns, farms, forests and mountains. The seas
// between them are full of boats and sea life.
const PLANET_TYPES = ['balloon', 'castle', 'whale', 'windmill', 'lighthouse', 'submarine', 'train', 'dinosaur'];
const PLANET_SETS = [['balloon', 20], ['castle', 20], ['whale', 20], ['windmill', 20], ['lighthouse', 20], ['submarine', 15], ['train', 12], ['dinosaur', 10]];
const SC = 0.75; // the things to find are drawn this size, so a whole level's worth fits
const SCF = 0.92; // ... and the scenery this size
const SURFACE = {
  sea: [['wave', 1.2], ['sailboat', 1.4], ['fishingBoat', 0.9], ['cargoShip', 0.45], ['island', 0.7], ['turtle', 0.5], ['octopus', 0.2], ['buoySea', 0.35], ['rowboat', 0.45], ['sharkFin', 0.25]],
  coldSea: [['wave', 2], ['iceberg', 3], ['fishingBoat', 0.4]],
  grass: [['treeRound', 5], ['forest', 2.2], ['house', 1.8], ['sheep', 1.0], ['cows', 0.8], ['flowers', 1.4], ['hill', 0.7], ['rocks', 0.6], ['lake', 0.3], ['village', 1.0], ['farm', 0.9]],
  forest: [['treePine', 5], ['treeRound', 3], ['forest', 1.5], ['rocks', 0.4], ['lake', 0.2]],
  desert: [['dunes', 3], ['cactus', 2.5], ['camel', 0.8], ['rocks', 1], ['pyramids', 0.3]],
  snow: [['iceBlocks', 2], ['igloo', 1.3], ['snowPine', 0.8], ['penguins', 0.5], ['polarBear', 0.7]],
  island: [['palm', 3], ['flowers', 0.5]],
};
const SMALL = { sea: [['wave', 0.4], ['sailboat', 0.15], ['turtle', 0.08], ['rowboat', 0.06]], grass: [['treeRound', 3], ['flowers', 2], ['sheep', 1], ['rocks', 1], ['house', 0.6]], forest: [['treePine', 3], ['treeRound', 1]], desert: [['cactus', 2], ['rocks', 1], ['dunes', 1]], snow: [['iceBlocks', 2], ['snowPine', 0.3]], island: [['palm', 1]], coldSea: [['wave', 2], ['iceberg', 1]] };
const DENSITY = { snow: 0.16, coldSea: 0.5 };
const pickW = (rng, list) => { let t = 0; for (const it of list) t += it[1]; let r = rng() * t; for (const it of list) { r -= it[1]; if (r <= 0) return it[0]; } return list[list.length - 1][0]; };

function buildPlanet(gl, seed) {
  const st = new Stage(gl, seed ^ 0x51a7e);
  const w = st.w, lay = mulberry32(seed ^ 0x77aa);
  const plan = planetPlan(seed ^ 0x9e37);
  const b = new B();
  drawGlobe(b, plan, RG);
  st.raw(b);

  const visDir = (minDot = 0.04) => { for (let t = 0; t < 50; t++) { const d = randDir(lay); if (d.dot(VIEW) > minDot) return d; } return VIEW.clone(); };
  const zone = (d, m = 0) => { const k = biomeAt(plan, d, m); return k === 'sea' && d.y > 0.82 ? 'coldSea' : k; };
  const ground = (d) => RG * lift(biomeAt(plan, d), RG) - 0.25;
  const near = (d, ang, test) => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, t = new V3().crossVectors(d, Math.abs(d.y) < 0.9 ? YV : RIGHT).normalize(); const q = new Q().setFromAxisAngle(d, a); if (test(d.clone().multiplyScalar(Math.cos(ang)).addScaledVector(t.applyQuaternion(q), Math.sin(ang)).normalize())) return true; } return false; };
  const isLand = (k) => k !== 'sea' && k !== 'coldSea';
  const at = (d, h, s = SCF, stand = 0) => surfaceM(d, h, lay() * TAU, s, stand);
  const vis = plan.countries.filter((c) => c.d.dot(VIEW) > 0.15 && c.caps.length);
  // a random direction inside country c (where it is on top), with test(d) true
  const inCountry = (c, test, edge = 0.9) => {
    for (let t = 0; t < 40; t++) {
      const cp = pick(lay, c.caps), d = stepDir(cp.d, rr(lay, 0, cp.a * edge), lay);
      if (d.dot(VIEW) > 0.04 && countryAt(plan, d) === c && test(d)) return d;
    }
    return null;
  };

  // ------------------------------------------------------------ capitals and big features
  for (const c of vis) {
    for (let t = 0; t < 20; t++) {
      const d = inCountry(c, (e) => zone(e, 0.03) === 'grass', 0.5);
      if (!d) break;
      if (!st.put('city', at(d, ground(d), 1), { r: rr(lay, 5, 6.5) * SCF }, { k: 0.55 })) continue;
      const e = stepDir(d, 7.5 * SCF / RG, lay);
      st.put('countryFlag', at(e, ground(e), SCF, 0.3), { cols: c.flag }, { k: 0.4 });
      break;
    }
  }
  const feature = (name, count, ok, sz, tries = 500) => {
    for (let i = 0, n = 0; i < tries && n < count; i++) {
      const d = visDir(0.02), r = rr(lay, sz[0], sz[1]) * SCF;
      if (!ok(d, r / RG)) continue;
      if (st.put(name, at(d, ground(d), 1), { r }, { k: 0.55 })) n++;
    }
  };
  const landDeep = (kinds) => (d, m) => kinds.includes(zone(d, m)) && kinds.includes(zone(d, 0));
  feature('mountains', 34, landDeep(['grass', 'forest', 'desert']), [11, 20]);
  feature('volcano', 7, landDeep(['grass', 'forest', 'desert']), [9, 13]);
  feature('city', 6, landDeep(['grass']), [5, 7]);
  feature('forest', 150, landDeep(['grass', 'forest']), [5, 9], 1500);
  feature('farm', 80, landDeep(['grass']), [4.5, 6.5], 1000);
  feature('village', 70, landDeep(['grass']), [5, 7], 1000);
  feature('hill', 30, landDeep(['grass']), [5, 8]);
  feature('lake', 24, landDeep(['grass', 'forest']), [2.5, 5]);
  feature('pyramids', 5, landDeep(['desert']), [3, 4.5]);
  feature('oasis', 6, landDeep(['desert']), [3, 4]);
  // a volcano island or two out at sea
  for (let i = 0, n = 0; i < 300 && n < 3; i++) {
    const d = visDir(0.15);
    if (zone(d) !== 'sea' || near(d, 0.06, (e) => zone(e) !== 'sea')) continue;
    if (st.put('volcano', at(d, RG - 0.3, 1), { r: rr(lay, 6, 8) * SCF }, { k: 0.55 })) { n++; st.put('island', surfaceM(d, RG - 0.1, 0), { r: 9 * SCF }, { solid: false }); }
  }
  // islands from the plan get palm trees
  for (const c of plan.islands) if (c.d.dot(VIEW) > 0) for (let i = 0; i < 3; i++) { const d = stepDir(c.d, rr(lay, 0, c.a * 0.55), lay); st.put('palm', at(d, RG * lift('island', RG) + 0.1, SCF, STAND.palm), {}, { k: 0.5 }); }

  // ------------------------------------------------------------ everything else
  const fillSurface = (tries, table, avoid = null) => {
    let fails = 0;
    for (let i = 0; i < tries && fails < 2500; i++) {
      const d = visDir(0.0), k = zone(d), list = table[k];
      if (!list) { fails++; continue; }
      if (lay() > (DENSITY[k] ?? 1)) continue; // the ice stays mostly bare and white
      const name = pickW(lay, list);
      const r = st.put(name, at(d, ground(d), SCF, STAND[name] || 0), {}, { k: 0.5, avoid });
      if (r) fails = 0; else fails++;
    }
  };
  fillSurface(8000, SURFACE);
  // clouds, planes and birds in the sky
  for (let i = 0, n = 0; i < 500 && n < 56; i++) { const d = visDir(0.08); if (st.put('cloud', at(d, RG + rr(lay, 8, 16), 1, 0.01), { r: rr(lay, 3.5, 7) * SCF }, { k: 0.5 })) n++; }
  for (let i = 0, n = 0; i < 150 && n < 10; i++) { const d = visDir(0.1); if (st.put('airplane', at(d, RG + rr(lay, 6, 11)), {}, { k: 0.5 })) n++; }
  for (let i = 0, n = 0; i < 150 && n < 20; i++) { const d = visDir(0.1); if (st.put('birds', at(d, RG + rr(lay, 3, 7), SCF, 0.01), {}, { k: 0.4 })) n++; }

  // ------------------------------------------------------------ space round the planet
  {
    const mu = pick(lay, [-1, 1]), mv = pick(lay, [-1, 1]);
    st.put('planet', T(atUV(mu * (PW / 2 - 20), mv * (PH / 2 - 60), -500)), { r: 70, kind: 'moon' }, { k: 0.58, margin: 60 });
    for (let i = 0, n = 0; i < 120 && n < 6; i++) {
      const a = lay() * TAU, rad = RG * rr(lay, 1.08, 1.4), p = atUV(Math.cos(a) * rad, Math.sin(a) * rad, rr(lay, -50, 50));
      if (st.put('satellite', T(p).multiply(MBB).multiply(RZ(lay() * TAU)).multiply(S1(0.8)), {}, { k: 0.5 })) n++;
    }
    for (let i = 0, n = 0; i < 60 && n < 1; i++) {
      const a = lay() * TAU, p = atUV(Math.cos(a) * RG * 1.3, Math.sin(a) * RG * 1.25, 40);
      if (st.put('station', T(p).multiply(RX(0.3)).multiply(S1(0.9)), {}, { k: 0.55 })) n++;
    }
    for (let i = 0, n = 0; i < 60 && n < 3; i++) {
      const p = atUV(rr(lay, -PW / 2, PW / 2), rr(lay, -PH / 2, PH / 2), -300);
      if (Math.hypot(projU(p.x, p.y, p.z), projV(p.x, p.y, p.z)) < RG * 1.15) continue;
      if (st.put('comet', T(p).multiply(MBB).multiply(RZ(lay() * TAU)), { r: 2.4 }, { k: 0.4 })) n++;
    }
    stars(st, lay, 900, 80, (u, v) => atUV(u, v, -RG - 40));
  }

  // ------------------------------------------------------------ the things to find
  // Things on land go to each country in turn, so every country is worth a look.
  const coast = (d) => isLand(zone(d)) && zone(d) !== 'snow' && near(d, 0.016, (e) => !isLand(zone(e)));
  const deepSea = (d) => zone(d) === 'sea' && !near(d, 0.03, (e) => zone(e) !== 'sea');
  const find = (test, minDot = 0.15) => { for (let t = 0; t < 300; t++) { const d = visDir(minDot); if (test(d)) return d; } return null; };
  let turn = Math.floor(lay() * 50);
  const country = () => vis[turn++ % vis.length];
  st.placeTargets(PLANET_TYPES, Object.fromEntries(PLANET_SETS), (type) => {
    const sz = (a, b2) => rr(lay, a, b2) * SC;
    switch (type) {
      case 'balloon': { const c = lay() < 0.8 ? country() : null; const d = c ? inCountry(c, () => true) : find((e) => zone(e) !== 'coldSea', 0.2); return d && { M: at(d, ground(d) + rr(lay, 2.5, 10), sz(0.8, 1.1), 1), on: 'sky' }; }
      case 'lighthouse': { const c = country(); const d = inCountry(c, coast, 1.05) || find(coast); return d && { M: at(d, ground(d), sz(0.8, 1.05), 2.4), on: 'coast' }; }
      case 'whale': { const d = find(deepSea); return d && { M: at(d, RG - 0.15, sz(0.75, 1.05), 2), on: 'sea' }; }
      case 'submarine': { const d = find(deepSea); return d && { M: at(d, RG - 0.35, sz(0.8, 1.05), 2), on: 'sea' }; }
      case 'castle': { const d = inCountry(country(), (e) => ['grass', 'forest'].includes(zone(e, 0.015))); return d && { M: at(d, ground(d), sz(0.8, 1.1), 3.5), on: zone(d) }; }
      case 'windmill': { const d = inCountry(country(), (e) => zone(e, 0.012) === 'grass'); return d && { M: at(d, ground(d), sz(0.8, 1.05), 1.7), on: 'grass' }; }
      case 'train': { const d = inCountry(country(), (e) => zone(e, 0.02) === 'grass'); return d && { M: at(d, ground(d), sz(0.85, 1.0), 3), on: 'grass' }; }
      case 'dinosaur': { const d = inCountry(country(), (e) => ['forest', 'grass'].includes(zone(e, 0.015))); return d && { M: at(d, ground(d), sz(0.75, 0.95), 2.5), on: zone(d) }; }
    }
    return null;
  });

  // fill the gaps that are left, keeping clear of the hidden objects
  fillSurface(4500, SMALL, w.targets.map((t) => t.pbAbs));

  return st.scene({ sky: parseInt(SPACE.sky.slice(1), 16), globeR: RG, plan });
}

// ================================================================= the journey
export const ZOOM_STAGES = [
  {
    id: 'zoom-galaxy', version: 2, name: 'The Galaxy', short: 'Galaxy',
    blurb: 'A spiral galaxy in 16 sections: suns, planets, comets, a space port and a black hole. Find what is hidden, then dive into a planet.',
    targets: GAL_TYPES, perType: Object.fromEntries(GAL_SETS), active: 3, stars: [25 * 60, 45 * 60], sky: parseInt(SPACE.sky.slice(1), 16),
    build: buildGalaxy,
  },
  {
    id: 'zoom-planet', version: 2, name: 'The Planet', short: 'Planet',
    blurb: 'A whole round world cut into countries: seas, islands, mountains, volcanoes, towns and ice.',
    targets: PLANET_TYPES, perType: Object.fromEntries(PLANET_SETS), active: 3, stars: [25 * 60, 45 * 60], sky: parseInt(SPACE.sky.slice(1), 16),
    build: buildPlanet,
  },
];
// What the journey will zoom into next, once those stages are made.
export const ZOOM_COMING = ['Country', 'State', 'County', 'City', 'Street', 'House & yard', 'Person', 'Cell', 'Molecule', 'Atom', 'Quantum'];
export const planetName = (seed) => planetPlan(seed ^ 0x9e37).name;
void projBox;
