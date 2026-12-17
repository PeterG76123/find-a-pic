// The Zoom journey: one picture after another, each found inside the last. Stage 1 is a
// galaxy; when all its objects are found the camera dives into one of its planets, which
// becomes stage 2, a whole round world. (Deeper stages will follow the same pattern.)
//
// Zoom stages are smaller pictures than the building levels (about 30% as wide and tall),
// with 5 sets of 5 things to find. Nothing here stands on floors: things float in space or
// stand on a ball, so they are placed with full transforms and kept apart with spheres.
import { THREE, projBox, projU, projV, DIR, RIGHT, UP, TARGET_BASE } from './gl.js';
import { World, bake } from './world.js';
import { B, MODELS, TARGET_INFO, mulberry32, rr, pick, cached } from './kit.js';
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

export const PW = 840, PH = 630; // picture size: 30% of the building levels'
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
const S = (s) => new M4().makeScale(s, s, s);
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
  return T(c.clone().addScaledVector(n, rad)).multiply(new M4().makeBasis(x, n, z)).multiply(S(s));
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
  }
  // Builds a model under transform M and adds it if it fits. opt: k (sphere size from the
  // bounding box), solid (false: overlaps allowed), avoid (picture boxes to keep clear).
  put(name, M, o = {}, opt = {}) {
    const b = new B();
    MODELS[name](b, this.w.rng, o);
    const baked = bake(b.parts, M);
    const pb = projBox(baked.box);
    if (!this.w.inPic(pb, opt.margin ?? 25)) return null;
    const c = baked.box.getCenter(new V3()), r = baked.box.getSize(new V3()).length() * 0.5 * (opt.k ?? 0.62);
    if (opt.solid !== false && this.space.hits(c.x, c.y, c.z, r)) return null;
    if (opt.noGo !== false && this.noGo.some(([u, v, R]) => Math.hypot(Math.max(pb[0] - u, 0, u - pb[2]), Math.max(pb[1] - v, 0, v - pb[3])) < R)) return null;
    if (opt.avoid && opt.avoid.some((o2) => o2[0] < pb[2] + 2 && o2[2] > pb[0] - 2 && o2[1] < pb[3] + 2 && o2[3] > pb[1] - 2)) return null;
    this.w.append(baked);
    if (opt.solid !== false) this.space.add(c.x, c.y, c.z, r);
    return { c, r, pb };
  }
  // Adds a hand-built group of solids (b) at the origin, with no checks.
  raw(b) { this.w.putBuilt(b, { solids: [] }, 0, 0, 0, 0, { noSolid: true, force: true }); }

  // Hides perType of each type. spot(type) proposes {M, on} for a model; spots are kept
  // only if the object is at least half visible.
  placeTargets(types, perType, spot, minVis = 0.5) {
    const w = this.w, total = types.length * perType;
    w.flush(); // the scenery must be in the scene, so the visibility check sees what covers things
    const freeIdx = Array.from({ length: total }, (_, i) => total - 1 - i);
    const pending = [];
    for (let i = 0; i < perType; i++) pending.push(...types);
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
      const c = baked.box.getCenter(new V3()), r = baked.box.getSize(new V3()).length() * 0.5 * 0.62;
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
    return { world: w, pic: PIC, W: PW, H: PH, targets: w.targets, zMax: 30, inkK: 0.3, ...extra };
  }
}

// ================================================================= the planet's plan
// Where the land, deserts, forests, ice and islands are on a planet, made from one seed so
// the galaxy can show the same planet (small) that stage 2 shows (big).
const NAMES1 = ['Zib', 'Wum', 'Pop', 'Bloo', 'Kip', 'Tor', 'Mim', 'Fen', 'Gal', 'Nub', 'Quo', 'Ral', 'Sel', 'Yaw', 'Dov', 'Lum'];
const NAMES2 = ['bo', 'ble', 'ton', 'ix', 'ora', 'umba', 'ee', 'opolis', 'aris', 'oon', 'ella', 'ando', 'ino', 'ula'];
export function planetPlan(seed) {
  const rng = mulberry32(seed ^ 0xb10b);
  const plan = { sea: pick(rng, [LAND.ocean, '#4aa0dc', '#46a6d6']), conts: [], deserts: [], forests: [], islands: [], ice: [] };
  plan.name = pick(rng, NAMES1) + pick(rng, NAMES2);
  for (let k = 0, tries = 0; k < 7 && tries < 400; tries++) {
    const d = randDir(rng);
    const facing = k < 5 ? 0.1 : -0.7;
    if (d.dot(VIEW) < facing || d.y > 0.68 || d.y < -0.8) continue;
    if (!plan.conts.every((o) => o.c.dot(d) < Math.cos(0.6))) continue;
    const caps = [];
    let p = d.clone();
    const n = 7 + Math.floor(rng() * 7);
    for (let i = 0; i < n; i++) {
      caps.push({ d: p.clone(), a: rr(rng, 0.09, 0.23) });
      // a few small bumps along the coast make it less round
      if (rng() < 0.6) caps.push({ d: stepDir(p, rr(rng, 0.12, 0.22), rng), a: rr(rng, 0.03, 0.07) });
      p = stepDir(caps[Math.floor(rng() * caps.length)].d, rr(rng, 0.09, 0.18), rng);
    }
    plan.conts.push({ c: d, caps });
    k++;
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
function onLand(plan, d, m = 0) { return plan.conts.some((c) => inCaps(c.caps, d, m)) || inCaps(plan.forests, d, m) || inCaps(plan.deserts, d, m) || inCaps(plan.ice, d, m); }
// How high the ground is at each kind of land (as a share of the radius): every layer of
// paint sits a hair above the one under it, so none of them flicker.
const LIFT = { sea: 1, island: 1.004, grass: 1.004, forest: 1.006, desert: 1.007, snow: 1.009 };
function biomeAt(plan, d, m = 0) {
  if (inCaps(plan.ice, d, m)) return 'snow';
  if (inCaps(plan.deserts, d, m)) return 'desert';
  if (inCaps(plan.forests, d, m)) return 'forest';
  if (plan.conts.some((c) => inCaps(c.caps, d, m))) return 'grass';
  if (inCaps(plan.islands, d, m)) return 'island';
  return 'sea';
}

// Draws the planet into b: sea, land caps (each continent shares one outline), ice and the
// soft glow of air round it. R: its radius. Used at both sizes, so the dive matches.
function drawGlobe(b, plan, R, x = 0, y = 0, z = 0) {
  const at = (d, k) => new M4().makeTranslation(x, y, z).multiply(new M4().makeRotationFromQuaternion(qUp(d))).multiply(S(R * k));
  b.ball(x, y, z, R, plan.sea, 144, 90);
  b.inkGroup(); // all the land shares one outline: where continents meet there is no line
  for (const ct of plan.conts) for (const c of ct.caps) b.add(capGeom(c.a, 40), at(c.d, LIFT.grass), LAND.grass);
  b.inkGroup(false);
  for (const c of plan.islands) { b.inkGroup(); b.add(capGeom(c.a, 16), at(c.d, LIFT.island), LAND.sand); b.add(capGeom(c.a * 0.55, 12), at(c.d, LIFT.island + 0.0012), LAND.grass); b.inkGroup(false); }
  for (const c of plan.forests) b.add(capGeom(c.a, 32), at(c.d, LIFT.forest), LAND.forest);
  for (const c of plan.deserts) b.add(capGeom(c.a, 32), at(c.d, LIFT.desert), LAND.desert);
  b.inkGroup(); for (const c of plan.ice) b.add(capGeom(c.a, 36), at(c.d, LIFT.snow), LAND.snow); b.inkGroup(false);
  b.glow();
  b.add(haloGeom(), new M4().makeTranslation(x, y, z).multiply(new M4().makeRotationFromQuaternion(qUp(VIEW))).multiply(new M4().makeScale(R, R * 0.02, R)), '#bfe6ff');
  b.glow(false);
}

// ================================================================= stage 1: the galaxy
const GAL_TYPES = ['rocket', 'astronaut', 'ufo', 'satellite', 'alien'];

function buildGalaxy(gl, seed) {
  const st = new Stage(gl, seed);
  const w = st.w, lay = mulberry32(seed ^ 0x6a1a);
  const plan = planetPlan(seed ^ 0x9e37);

  // ------------------------------------------------------------ the galaxy's disc
  const R = 560;
  const arms = [];
  {
    const b = new B();
    b.add(bigCyl(), new M4().makeTranslation(0, -6, 0).scale(new V3(R, 6, R)), SPACE.disc);
    const na = 2 + Math.floor(lay() * 2), turn = rr(lay, 2.6, 3.4), th0 = lay() * TAU;
    for (let k = 0; k < na; k++) {
      for (const [layer, wk, y0, y1, col] of [[0, 1, 0, 0.8, SPACE.arm], [1, 0.42, 0.8, 1.5, k % 2 ? SPACE.armPink : SPACE.arm2]]) {
        const L = [], Rr = [];
        for (let i = 0; i <= 48; i++) {
          const t = i / 48, th = th0 + k * TAU / na + t * turn, r = 55 + t * (R * 0.92 - 55);
          const wd = 150 * wk * Math.pow(Math.sin(Math.PI * Math.min(t * 1.08, 1)), 0.7) * (0.3 + 0.7 * t) + 3;
          const cx = Math.cos(th), cz = Math.sin(th);
          L.push([(r - wd / 2) * cx, (r - wd / 2) * cz]); Rr.push([(r + wd / 2) * cx, (r + wd / 2) * cz]);
        }
        const pts = [...L, ...Rr.reverse()].flat();
        b.slab(`arm${seed}_${k}_${layer}`, pts, y0, y1, col);
        if (layer === 0) arms.push({ th0: th0 + k * TAU / na, turn });
      }
    }
    // thin wisps of dust between the arms
    for (let k = 0; k < 7; k++) {
      const a0 = lay() * TAU, tw = rr(lay, 1.2, 2.2), r0 = rr(lay, 90, 200), r1 = rr(lay, 330, 520), wd = rr(lay, 8, 20);
      const L = [], Rr = [];
      for (let i = 0; i <= 30; i++) {
        const t = i / 30, th = a0 + t * tw, r = r0 + t * (r1 - r0), wt = wd * Math.sin(Math.PI * t) + 1;
        L.push([(r - wt / 2) * Math.cos(th), (r - wt / 2) * Math.sin(th)]); Rr.push([(r + wt / 2) * Math.cos(th), (r + wt / 2) * Math.sin(th)]);
      }
      b.slab(`wisp${seed}_${k}`, [...L, ...Rr.reverse()].flat(), 0, 0.4, k % 2 ? '#4a4796' : '#57509f');
    }
    // the bright middle: soft layers of light with no outlines
    b.glow();
    b.ball(0, 0, 0, [88, 22, 88], '#f3c98a', 48, 20);
    b.ball(0, 0, 0, [66, 34, 66], SPACE.core, 48, 24);
    b.ball(0, 0, 0, [42, 46, 42], '#fff0bf', 40, 24);
    b.ball(0, 0, 0, [22, 56, 22], C_WHITE, 32, 20);
    b.glow(false);
    st.raw(b);
    st.space.add(0, 0, 0, 62);
  }
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + lay() * 0.3, r = rr(lay, 50, 95); st.put('sparkle', T(atUVy(Math.cos(a) * r, Math.sin(a) * r * 0.64 - 20, rr(lay, 20, 60))).multiply(MBB), { r: rr(lay, 2, 4), col: pick(lay, ['#fff6d8', '#ffe39a', '#ffffff']) }, { k: 0.5 }); }

  // ------------------------------------------------------------ solar systems
  const sys = [];
  for (let t = 0; t < 900 && sys.length < 11; t++) {
    const u = rr(lay, -PW / 2 + 55, PW / 2 - 55), v = rr(lay, -PH / 2 + 60, PH / 2 - 50);
    if (Math.hypot(u, v * 1.3) < 115) continue;
    if (sys.some((s) => Math.hypot(s.u - u, s.v - v) < (sys.length < 6 ? 190 : 150))) continue;
    sys.push({ u, v });
  }
  // the home planet goes in the system nearest the middle (so the dive is easy to follow)
  sys.sort((a, b) => Math.hypot(a.u, a.v) - Math.hypot(b.u, b.v));
  let home = null;
  sys.forEach((s, si) => {
    const small = si >= 6, y = rr(lay, 30, 70), c = atUVy(s.u, s.v, y), rs = small ? rr(lay, 6, 10) : rr(lay, 10, 17);
    st.put('sun', T(c).multiply(MBB), { r: rs, face: lay() < 0.75, pts: 12 + 2 * Math.floor(lay() * 3) }, { k: 0.5, margin: 60 });
    let ri = rs * 1.9;
    const n = small ? 1 + Math.floor(lay() * 2) : 2 + Math.floor(lay() * 3);
    const ob = new B();
    ob.glow();
    for (let i = 0; i < n; i++) {
      ri += small ? rr(lay, 9, 14) : rr(lay, 13, 20);
      const isHome = si === 0 && i === 1;
      const pr = isHome ? RP : pick(lay, [3, 4, 5, 6, 7, 9]) * rr(lay, 0.9, 1.15);
      const phi = isHome ? Math.PI * 0.25 + rr(lay, -0.4, 0.4) : lay() * TAU;
      const pc = c.clone().add(new V3(Math.cos(phi) * ri, 0, Math.sin(phi) * ri));
      if (isHome) {
        const gap = (pr * 2.0) / ri;
        loopArc(ob, c.x, c.y, c.z, ri, 0.35, SPACE.orbit, phi + gap, TAU - 2 * gap);
        home = { c: pc, r: pr };
      } else {
        loop(ob, c.x, c.y, c.z, ri, 0.35, SPACE.orbit);
        const kind = pick(lay, ['rocky', 'gas', 'ringed', 'ice', 'lava', 'candy', 'moon', 'rocky', 'gas']);
        const r = st.put('planet', T(pc), { r: pr, kind }, { k: kind === 'ringed' ? 0.75 : 0.58 });
        if (r) {
          st.planets.push({ c: pc, r: pr });
          if (kind !== 'gas' && kind !== 'ringed' && kind !== 'candy') st.bodies.push({ c: pc, r: pr });
          for (let m = 0; m < (pr > 5 ? Math.floor(lay() * 3) : 0); m++) {
            const md = randDir(lay), mr = rr(lay, 0.9, 1.8), mc = pc.clone().addScaledVector(md, pr + rr(lay, 3, 7));
            if (st.put('planet', T(mc), { r: mr, kind: 'moon' }, { k: 0.58 })) st.bodies.push({ c: mc, r: mr });
          }
        }
      }
      // an asteroid belt in some systems
      if (si > 0 && i === n - 1 && lay() < 0.7) {
        const rb = ri + rr(lay, 10, 16);
        for (let a = 0; a < (small ? 40 : 80); a++) {
          const ph = lay() * TAU, rad = rb + rr(lay, -4, 4), ac = c.clone().add(new V3(Math.cos(ph) * rad, rr(lay, -2, 2), Math.sin(ph) * rad));
          const ar = rr(lay, 0.6, 2.2);
          if (st.put('asteroid', new M4().compose(ac, new Q().setFromEuler(new THREE.Euler(lay() * TAU, lay() * TAU, 0)), new V3(1, 1, 1)), { r: ar }, { k: 0.5 }) && ar > 1.5) st.bodies.push({ c: ac, r: ar * 0.8 });
        }
      }
    }
    ob.glow(false);
    st.raw(ob);
    st.planets.push({ c, r: rs * 1.3 });
  });

  // ------------------------------------------------------------ the home planet
  // Its continents match stage 2. Nothing may cover it, so the dive shows it clearly.
  if (!home) home = { c: atUVy(60, 40, 50), r: RP };
  {
    const b = new B();
    drawGlobe(b, plan, RP, home.c.x, home.c.y, home.c.z);
    st.raw(b);
    st.space.add(home.c.x, home.c.y, home.c.z, RP * 1.3);
    st.noGo.push([projU(home.c.x, home.c.y, home.c.z), projV(home.c.x, home.c.y, home.c.z), RP * 1.9]);
  }

  // ------------------------------------------------------------ nebulae, comets, ships
  const freeAt = (yMin = 8, yMax = 120, m = 30) => atUVy(rr(lay, -PW / 2 + m, PW / 2 - m), rr(lay, -PH / 2 + m, PH / 2 - m), rr(lay, yMin, yMax));
  for (let i = 0, n = 0; i < 90 && n < 12; i++) if (st.put('nebula', T(freeAt(15, 70)).multiply(RY(lay() * TAU)), { r: rr(lay, 14, 30) }, { k: 0.45 })) n++;
  for (let i = 0, n = 0; i < 60 && n < 3; i++) if (st.put('ringNebula', T(freeAt(15, 90)).multiply(RX(rr(lay, -0.4, 0.4))), { r: rr(lay, 8, 14) }, { k: 0.5 })) n++;
  for (let i = 0, n = 0; i < 60 && n < 2; i++) if (st.put('pulsar', T(freeAt(20, 100)).multiply(RX(rr(lay, -0.6, 0.6))).multiply(RZ(rr(lay, -0.8, 0.8))), { r: rr(lay, 2, 3) }, { k: 0.45 })) n++;
  for (let i = 0, n = 0; i < 60 && n < 2; i++) if (st.put('supernova', T(freeAt(20, 100)).multiply(MBB).multiply(RZ(lay() * TAU)), { r: rr(lay, 8, 12) }, { k: 0.5 })) n++;
  // constellations: little star pictures joined by lines
  for (let i = 0, n = 0; i < 80 && n < 6; i++) {
    const pts = [[0, 0]];
    for (let k = 1; k < 5 + Math.floor(lay() * 4); k++) { const [px, py] = pick(lay, pts); const a = lay() * TAU, d = rr(lay, 5, 11); pts.push([px + Math.cos(a) * d, py + Math.sin(a) * d]); }
    if (st.put('constellation', T(freeAt(40, 140)).multiply(MBB), { pts }, { k: 0.4 })) n++;
  }
  for (let i = 0, n = 0; i < 120 && n < 9; i++) {
    const p = freeAt(20, 110), ang = Math.atan2(-projV(p.x, p.y, p.z), projU(p.x, p.y, p.z)) + Math.PI + rr(lay, -0.5, 0.5);
    if (st.put('comet', T(p).multiply(MBB).multiply(RZ(ang)), { r: rr(lay, 1.5, 2.6) }, { k: 0.4 })) n++;
  }
  const ships = [['fuelStation', 1], ['station', 3], ['freighter', 7], ['spaceBus', 5], ['spaceTaxi', 7], ['buoy', 14], ['spaceSign', 4], ['spaceCafe', 2], ['blackHole', 1]];
  for (const [name, count] of ships) {
    for (let i = 0, n = 0; i < 120 && n < count; i++) {
      const p = freeAt(15, 110);
      const M = T(p).multiply(RY(lay() * TAU)).multiply(RX(rr(lay, -0.35, 0.35)));
      const r = st.put(name, M, { r: rr(lay, 6, 8) }, { k: 0.55 });
      if (r) { n++; if (name !== 'buoy' && name !== 'blackHole') st.craft.push({ c: r.c, r: r.r }); }
    }
  }
  // faraway galaxies out in the dark corners
  for (let i = 0, n = 0; i < 200 && n < 6; i++) {
    const u = rr(lay, -PW / 2 + 15, PW / 2 - 15), v = rr(lay, -PH / 2 + 15, PH / 2 - 15);
    if ((u / R) ** 2 + (v / (R * 0.64)) ** 2 < 1.05) continue;
    if (st.put('galaxyTiny', T(atUVy(u, v, rr(lay, -30, 30))).multiply(RX(rr(lay, -0.5, 0.5))).multiply(RY(lay() * TAU)), { r: rr(lay, 6, 11) }, { k: 0.5 })) n++;
  }
  // lone rocks and moons, junk, and a few flags and bases on the bigger moons
  // asteroid fields: clumps of rocks of all sizes
  for (let f = 0, nf = 0; f < 40 && nf < 8; f++) {
    const fc = freeAt(15, 110), fr = rr(lay, 14, 26);
    if (st.space.hits(fc.x, fc.y, fc.z, fr * 0.6)) continue;
    nf++;
    for (let i = 0; i < 34; i++) {
      const p = fc.clone().addScaledVector(randDir(lay), Math.pow(lay(), 0.7) * fr), ar = rr(lay, 0.5, 2.6) * (i < 3 ? 1.6 : 1);
      if (st.put('asteroid', new M4().compose(p, new Q().setFromEuler(new THREE.Euler(lay() * TAU, lay() * TAU, 0)), new V3(1, 1, 1)), { r: ar }, { k: 0.5 }) && ar > 1.5) st.bodies.push({ c: p, r: ar * 0.8 });
    }
  }
  // things that got lost in space
  const LOST = ['rubberDuck', 'teddy', 'oddSock', 'cupcake', 'umbrellaSmall', 'alarmClock', 'toyCar', 'pizzaBox', 'gameController', 'slipper', 'snowmanToy', 'jackInBox', 'yarnBall', 'sandwich', 'banana'].filter((n) => MODELS[n]);
  for (let i = 0, n = 0; i < 200 && n < 16; i++) {
    const name = LOST[n % LOST.length];
    if (st.put(name, new M4().compose(freeAt(10, 120), new Q().setFromEuler(new THREE.Euler(lay() * TAU, lay() * TAU, lay() * TAU)), new V3(1, 1, 1).multiplyScalar(rr(lay, 0.25, 0.36))), {}, { k: 0.5 })) n++;
  }
  for (let i = 0, n = 0; i < 400 && n < 60; i++) {
    const p = freeAt(5, 130), ar = rr(lay, 0.8, 3.2);
    if (st.put('asteroid', new M4().compose(p, new Q().setFromEuler(new THREE.Euler(lay() * TAU, lay() * TAU, 0)), new V3(1, 1, 1)), { r: ar }, { k: 0.5 })) { n++; if (ar > 1.8) st.bodies.push({ c: p, r: ar * 0.8 }); }
  }
  for (let i = 0, n = 0; i < 160 && n < 18; i++) {
    const p = freeAt(10, 110), pr = rr(lay, 2.5, 7), kind = pick(lay, ['moon', 'rocky', 'ice', 'gas', 'ringed', 'lava', 'candy', 'moon']);
    if (st.put('planet', T(p), { r: pr, kind }, { k: kind === 'ringed' ? 0.75 : 0.58 })) { n++; if (!['gas', 'ringed', 'candy'].includes(kind)) st.bodies.push({ c: p, r: pr }); st.planets.push({ c: p, r: pr }); }
  }
  for (let i = 0, n = 0; i < 200 && n < 45; i++) if (st.put('junk', new M4().compose(freeAt(8, 120), new Q().setFromEuler(new THREE.Euler(lay() * TAU, lay() * TAU, 0)), new V3(1, 1, 1)), {}, { k: 0.5 })) n++;
  for (const body of st.bodies.filter((o) => o.r >= 3).slice(0, 4)) {
    const n = new V3(rr(lay, -0.4, 0.4), 1, rr(lay, -0.4, 0.4)).normalize();
    st.put(lay() < 0.5 ? 'moonFlag' : 'moonBase', standM(body.c, n, body.r * 0.97, body.r / 6), {}, { k: 0.5 });
  }

  // ------------------------------------------------------------ stars
  stars(st, lay, 2200, 170, (u, v) => atUVy(u, v, rr(lay, 0.6, 140)));
  // glittering dust along the arms
  for (const arm of arms) for (let i = 0; i < 26; i++) {
    const t = rr(lay, 0.12, 0.95), th = arm.th0 + t * arm.turn, r = 55 + t * (R * 0.92 - 55);
    const cx = Math.cos(th) * r, cz = Math.sin(th) * r;
    for (let k = 0; k < 14; k++) {
      const p = new V3(cx + rr(lay, -22, 22), rr(lay, 1.6, 6), cz + rr(lay, -22, 22));
      st.put('starDot', T(p), { r: rr(lay, 0.3, 0.8), col: pick(lay, ['#ffffff', '#fff3c4', '#ffd6ec', '#d9d0ff']) }, { solid: false, margin: 2 });
    }
  }

  // ------------------------------------------------------------ the things to find
  const near = (list, gapMin, gapMax) => { const o = pick(lay, list); return o.c.clone().addScaledVector(randDir(lay), o.r + rr(lay, gapMin, gapMax)); };
  st.placeTargets(GAL_TYPES, 5, (type) => {
    switch (type) {
      case 'rocket': return { M: T(freeAt(10, 125, 20)).multiply(MBB).multiply(RZ(lay() * TAU)).multiply(RX(rr(lay, -0.5, 0.5))).multiply(S(rr(lay, 0.55, 0.9))), on: 'space' };
      case 'astronaut': {
        const p = st.craft.length && lay() < 0.65 ? near(st.craft, 2, 9) : freeAt(10, 120, 20);
        return { M: T(p).multiply(MBB).multiply(RZ(rr(lay, -0.9, 0.9))).multiply(RY(rr(lay, -0.7, 0.7))).multiply(S(rr(lay, 0.8, 1.15))), on: 'craft' };
      }
      case 'ufo': {
        const p = st.planets.length && lay() < 0.7 ? near(st.planets, 4, 12) : freeAt(10, 120, 20);
        return { M: T(p).multiply(RY(lay() * TAU)).multiply(RX(rr(lay, -0.35, 0.35))).multiply(S(rr(lay, 0.65, 1.0))), on: 'planet' };
      }
      case 'satellite': {
        const p = st.planets.length && lay() < 0.8 ? near(st.planets, 2, 7) : freeAt(10, 120, 20);
        return { M: T(p).multiply(MBB).multiply(RZ(lay() * TAU)).multiply(RX(rr(lay, -0.6, 0.6))).multiply(S(rr(lay, 0.55, 0.85))), on: 'orbit' };
      }
      case 'alien': {
        const big = st.bodies.filter((o) => o.r >= 1.4);
        if (!big.length || lay() < 0.1) return { M: T(freeAt(10, 120, 20)).multiply(MBB).multiply(RZ(rr(lay, -1, 1))).multiply(S(rr(lay, 0.9, 1.2))), on: 'space' };
        const o = pick(lay, big);
        let n = randDir(lay);
        if (n.dot(VIEW) < 0.2) n.addScaledVector(VIEW, 0.8).normalize();
        return { M: standM(o.c, n, o.r * 0.95, rr(lay, 0.85, 1.2)), on: 'rock' };
      }
    }
    return null;
  });

  // more stars round the hidden objects, without covering them
  const avoid = w.targets.map((t) => t.pbAbs);
  stars(st, lay, 800, 60, (u, v) => atUVy(u, v, rr(lay, 0.6, 140)), avoid);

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
const PLANET_TYPES = ['balloon', 'lighthouse', 'whale', 'castle', 'windmill'];
const SURFACE = {
  sea: [['wave', 6], ['sailboat', 1.4], ['fishingBoat', 0.9], ['cargoShip', 0.45], ['island', 0.7], ['turtle', 0.5], ['octopus', 0.2], ['buoySea', 0.35], ['rowboat', 0.45], ['sharkFin', 0.25]],
  coldSea: [['wave', 6], ['iceberg', 3], ['fishingBoat', 0.4]],
  grass: [['treeRound', 5], ['forest', 1.4], ['house', 1.4], ['sheep', 1.0], ['cows', 0.8], ['flowers', 1.4], ['hill', 0.7], ['rocks', 0.6], ['lake', 0.3], ['village', 0.5], ['farm', 0.5]],
  forest: [['treePine', 5], ['treeRound', 3], ['forest', 1.5], ['rocks', 0.4], ['lake', 0.2]],
  desert: [['dunes', 3], ['cactus', 2.5], ['camel', 0.8], ['rocks', 1], ['pyramids', 0.3]],
  snow: [['iceBlocks', 2], ['igloo', 1.3], ['snowPine', 0.8], ['penguins', 0.5], ['polarBear', 0.7]],
  island: [['palm', 3], ['flowers', 0.5]],
};
const SMALL = { sea: [['wave', 1], ['sailboat', 0.1], ['turtle', 0.05]], grass: [['treeRound', 3], ['flowers', 2], ['sheep', 1], ['rocks', 1]], forest: [['treePine', 3], ['treeRound', 1]], desert: [['cactus', 2], ['rocks', 1], ['dunes', 1]], snow: [['iceBlocks', 2], ['snowPine', 0.3]], island: [['palm', 1]], coldSea: [['wave', 2], ['iceberg', 1]] };
const DENSITY = { snow: 0.3, coldSea: 0.6 };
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
  const ground = (d) => RG * LIFT[biomeAt(plan, d)] - 0.25;
  const near = (d, ang, test) => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, t = new V3().crossVectors(d, Math.abs(d.y) < 0.9 ? YV : RIGHT).normalize(); const q = new Q().setFromAxisAngle(d, a); if (test(d.clone().multiplyScalar(Math.cos(ang)).addScaledVector(t.applyQuaternion(q), Math.sin(ang)).normalize())) return true; } return false; };
  const isLand = (k) => k !== 'sea' && k !== 'coldSea';

  // ------------------------------------------------------------ big features first
  const feature = (name, count, ok, sz, tries = 400) => {
    for (let i = 0, n = 0; i < tries && n < count; i++) {
      const d = visDir(0.02), r = rr(lay, sz[0], sz[1]);
      if (!ok(d, r / RG)) continue;
      if (st.put(name, surfaceM(d, ground(d), lay() * TAU), { r }, { k: 0.55 })) n++;
    }
  };
  const landDeep = (kinds) => (d, m) => kinds.includes(zone(d, m)) && kinds.includes(zone(d, 0));
  feature('mountains', 18, landDeep(['grass', 'forest', 'desert']), [11, 20]);
  feature('volcano', 5, landDeep(['grass', 'forest', 'desert']), [9, 13]);
  feature('city', 5, landDeep(['grass']), [6, 8]);
  feature('forest', 45, landDeep(['grass', 'forest']), [5, 9]);
  feature('farm', 22, landDeep(['grass']), [4.5, 6.5]);
  feature('village', 16, landDeep(['grass']), [5, 7]);
  feature('lake', 12, landDeep(['grass', 'forest']), [2.5, 5]);
  feature('pyramids', 3, landDeep(['desert']), [3, 4.5]);
  feature('oasis', 3, landDeep(['desert']), [3, 4]);
  // a volcano island or two out at sea
  for (let i = 0, n = 0; i < 300 && n < 2; i++) {
    const d = visDir(0.15);
    if (zone(d) !== 'sea' || near(d, 0.06, (e) => zone(e) !== 'sea')) continue;
    if (st.put('volcano', surfaceM(d, RG - 0.3, lay() * TAU), { r: rr(lay, 6, 8) }, { k: 0.55 })) { n++; st.put('island', surfaceM(d, RG - 0.1, 0), { r: 9 }, { solid: false }); }
  }
  // islands from the plan get palm trees
  for (const c of plan.islands) if (c.d.dot(VIEW) > 0) for (let i = 0; i < 2; i++) { const d = stepDir(c.d, rr(lay, 0, c.a * 0.5), lay); st.put('palm', surfaceM(d, RG * LIFT.island + 0.1, lay() * TAU, 1, STAND.palm), {}, { k: 0.5 }); }

  // ------------------------------------------------------------ everything else
  const fillSurface = (tries, table, avoid = null) => {
    let fails = 0;
    for (let i = 0; i < tries && fails < 1500; i++) {
      const d = visDir(0.0), k = zone(d), list = table[k];
      if (!list) { fails++; continue; }
      if (lay() > (DENSITY[k] ?? 1)) continue; // the ice stays mostly bare and white
      const name = pickW(lay, list);
      const r = st.put(name, surfaceM(d, ground(d), lay() * TAU, 1, STAND[name] || 0), {}, { k: 0.5, avoid });
      if (r) fails = 0; else fails++;
    }
  };
  fillSurface(6000, SURFACE);
  // clouds, planes and birds in the sky
  for (let i = 0, n = 0; i < 300 && n < 34; i++) { const d = visDir(0.08); if (st.put('cloud', surfaceM(d, RG + rr(lay, 10, 20), lay() * TAU, 1, 0.01), { r: rr(lay, 3.5, 7) }, { k: 0.5 })) n++; }
  for (let i = 0, n = 0; i < 100 && n < 7; i++) { const d = visDir(0.1); if (st.put('airplane', surfaceM(d, RG + rr(lay, 7, 14), lay() * TAU), {}, { k: 0.5 })) n++; }
  for (let i = 0, n = 0; i < 100 && n < 12; i++) { const d = visDir(0.1); if (st.put('birds', surfaceM(d, RG + rr(lay, 4, 9), lay() * TAU, 1, 0.01), {}, { k: 0.4 })) n++; }

  // ------------------------------------------------------------ space round the planet
  {
    const mu = pick(lay, [-1, 1]), mv = pick(lay, [-1, 1]);
    st.put('planet', T(atUV(mu * (PW / 2 - 20), mv * (PH / 2 - 60), -500)), { r: 70, kind: 'moon' }, { k: 0.58, margin: 60 });
    for (let i = 0, n = 0; i < 80 && n < 4; i++) {
      const a = lay() * TAU, rad = RG * rr(lay, 1.08, 1.4), p = atUV(Math.cos(a) * rad, Math.sin(a) * rad, rr(lay, -50, 50));
      if (st.put('satellite', T(p).multiply(MBB).multiply(RZ(lay() * TAU)).multiply(S(0.8)), {}, { k: 0.5 })) n++;
    }
    for (let i = 0, n = 0; i < 60 && n < 1; i++) {
      const a = lay() * TAU, p = atUV(Math.cos(a) * RG * 1.3, Math.sin(a) * RG * 1.25, 40);
      if (st.put('station', T(p).multiply(RX(0.3)).multiply(S(0.9)), {}, { k: 0.55 })) n++;
    }
    for (let i = 0, n = 0; i < 40 && n < 2; i++) {
      const p = atUV(rr(lay, -PW / 2, PW / 2), rr(lay, -PH / 2, PH / 2), -300);
      if (Math.hypot(projU(p.x, p.y, p.z), projV(p.x, p.y, p.z)) < RG * 1.15) continue;
      if (st.put('comet', T(p).multiply(MBB).multiply(RZ(lay() * TAU)), { r: 2.4 }, { k: 0.4 })) n++;
    }
    stars(st, lay, 700, 70, (u, v) => atUV(u, v, -RG - 40));
  }

  // ------------------------------------------------------------ the things to find
  const coast = (d) => isLand(zone(d)) && zone(d) !== 'snow' && near(d, 0.022, (e) => !isLand(zone(e)));
  const deepSea = (d) => zone(d) === 'sea' && !near(d, 0.035, (e) => zone(e) !== 'sea');
  const find = (test, minDot = 0.15) => { for (let t = 0; t < 300; t++) { const d = visDir(minDot); if (test(d)) return d; } return null; };
  st.placeTargets(PLANET_TYPES, 5, (type) => {
    switch (type) {
      case 'balloon': { const d = find((e) => zone(e) !== 'coldSea', 0.2); return d && { M: surfaceM(d, ground(d) + rr(lay, 3, 13), lay() * TAU, rr(lay, 0.75, 1.1), 1), on: 'sky' }; }
      case 'lighthouse': { const d = find(coast); return d && { M: surfaceM(d, ground(d), lay() * TAU, rr(lay, 0.75, 1.05), 2.4), on: 'coast' }; }
      case 'whale': { const d = find(deepSea); return d && { M: surfaceM(d, RG - 0.15, lay() * TAU, rr(lay, 0.7, 1.05), 2), on: 'sea' }; }
      case 'castle': { const d = find((e) => ['grass', 'forest'].includes(zone(e, 0.02))); return d && { M: surfaceM(d, ground(d), lay() * TAU, rr(lay, 0.75, 1.1), 3.5), on: zone(d) }; }
      case 'windmill': { const d = find((e) => zone(e, 0.015) === 'grass'); return d && { M: surfaceM(d, ground(d), lay() * TAU, rr(lay, 0.75, 1.05), 1.7), on: 'grass' }; }
    }
    return null;
  });

  // fill the gaps that are left, keeping clear of the hidden objects
  fillSurface(3500, SMALL, w.targets.map((t) => t.pbAbs));

  return st.scene({ sky: parseInt(SPACE.sky.slice(1), 16), globeR: RG, plan });
}

// ================================================================= the journey
export const ZOOM_STAGES = [
  {
    id: 'zoom-galaxy', version: 1, name: 'The Galaxy', short: 'Galaxy',
    blurb: 'Suns, planets, comets and space ships. Find what is hidden, then dive into a planet.',
    targets: GAL_TYPES, perType: 5, active: 5, stars: [5 * 60, 9 * 60], sky: parseInt(SPACE.sky.slice(1), 16),
    build: buildGalaxy,
  },
  {
    id: 'zoom-planet', version: 1, name: 'The Planet', short: 'Planet',
    blurb: 'A whole round world: seas, islands, mountains, volcanoes, towns and ice.',
    targets: PLANET_TYPES, perType: 5, active: 5, stars: [5 * 60, 9 * 60], sky: parseInt(SPACE.sky.slice(1), 16),
    build: buildPlanet,
  },
];
// What the journey will zoom into next, once those stages are made.
export const ZOOM_COMING = ['Country', 'State', 'County', 'City', 'Street', 'House & yard', 'Person', 'Cell', 'Molecule', 'Atom', 'Quantum'];
export const planetName = (seed) => planetPlan(seed ^ 0x9e37).name;
void projBox;
