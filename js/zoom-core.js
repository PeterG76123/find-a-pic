// Shared engine of the Zoom journey's stages (see zoom.js for the journey itself).
//
// A stage is a picture of PW x PH units (0.3 of the building levels' units, so inkK = 0.3)
// made by a Stage builder, or any scene shaped like a building level's. Every stage file
// exports a stage definition:
//   { id, version, name, short, blurb, targets, perType, active: 3, stars, sky, build, title? }
// build(gl, seed) gets the journey's seed (derive the stage's own random streams from it
// with a stage-specific xor, so a stage is the same every time for one journey) and returns
// a scene: { world, pic, W, H, targets, sky, zMax?, inkK?, globeR, home }, where
//   globeR: radius (picture units) of the round area in the middle of this picture that the
//           previous stage's home grows into when the camera dives in (and shrinks back
//           to when the player zooms out again);
//   home:   { u, v, r } the place in this picture (from its top-left corner, picture units)
//           that the next stage is inside: something you can see, like a planet or a house.
import { THREE, projBox, projU, projV, DIR, RIGHT, UP, TARGET_BASE } from './gl.js';
import { World, bake, buildModel } from './world.js';
import { B, MODELS, rr, pick } from './kit.js';

export const V3 = THREE.Vector3, M4 = THREE.Matrix4, Q = THREE.Quaternion;
export const TAU = Math.PI * 2;
export const C_WHITE = '#fffdf6';
export const YV = new V3(0, 1, 0);
export const VIEW = DIR.clone().negate(); // from the scene towards the camera
export const MBB = new M4().makeBasis(RIGHT, UP, VIEW); // turns a model's front (+z) to face the camera

export const PW = 840, PH = 630; // picture size, in units 0.3 of the building levels'
export const PIC = { u0: -PW / 2, u1: PW / 2, v0: -PH / 2, v1: PH / 2 };
export const RG = 285; // the planet stage's globe
export const RP = 12; // the same planet seen in the galaxy

// World point at picture position (u, v) (from the picture's centre), d towards the camera.
export const atUV = (u, v, d = 0) => new V3().addScaledVector(RIGHT, u).addScaledVector(UP, -v).addScaledVector(VIEW, d);
// ... or at height y above the galaxy's plane.
export function atUVy(u, v, y) { const p = atUV(u, v, 0); return p.addScaledVector(VIEW, (y - p.y) / VIEW.y); }
export const randDir = (rng) => { const u = rng() * 2 - 1, a = rng() * TAU, s = Math.sqrt(1 - u * u); return new V3(s * Math.cos(a), u, s * Math.sin(a)); };
// Turns direction p by angle ang towards a random side.
export function stepDir(p, ang, rng) {
  const t = randDir(rng); t.addScaledVector(p, -t.dot(p)).normalize();
  return p.clone().multiplyScalar(Math.cos(ang)).addScaledVector(t, Math.sin(ang)).normalize();
}
export const qUp = (d) => new Q().setFromUnitVectors(YV, d);
export const T = (p) => new M4().makeTranslation(p.x, p.y, p.z);
export const S1 = (s) => new M4().makeScale(s, s, s);
export const RZ = (a) => new M4().makeRotationZ(a), RX = (a) => new M4().makeRotationX(a), RY = (a) => new M4().makeRotationY(a);
// Standing on a ball's surface at direction d, radius rad, turned spin about the up direction.
// stand > 0 tips an upright thing (a castle, a tree) towards the top of the picture, more on
// the middle of the ball, so it shows its side the way an illustrated globe draws landmarks
// and is never seen from straight above; it sinks a little (stand = its base radius) so
// the lifted edge of its base stays on the ground.
export function surfaceM(d, rad, spin = 0, s = 1, stand = 0) {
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
export const STAND = { treeRound: 0.8, treePine: 0.9, snowPine: 0.9, palm: 0.4, house: 1.2, sheep: 1.5, cows: 1.6, flowers: 1.2, cactus: 1.0, camel: 0.9, igloo: 1.8, penguins: 1.4, polarBear: 1.0, iceBlocks: 1.4, rocks: 1.0, sailboat: 1.0, fishingBoat: 1.2, rowboat: 0.6, buoySea: 0.4, turtle: 0.8, octopus: 1.2, sharkFin: 0.5, iceberg: 1.8 };
// Standing on direction n of a ball at c, its front turned towards the camera.
export function standM(c, n, rad, s = 1) {
  let z = VIEW.clone().addScaledVector(n, -VIEW.dot(n));
  if (z.lengthSq() < 1e-4) z = new V3().crossVectors(RIGHT, n);
  z.normalize();
  const x = new V3().crossVectors(n, z);
  return T(c.clone().addScaledVector(n, rad)).multiply(new M4().makeBasis(x, n, z)).multiply(S1(s));
}

// Spheres that keep floating things apart.
export class Spheres {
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
export class Stage {
  constructor(gl, seed) {
    this.w = new World(gl, seed, PIC);
    this.space = new Spheres(16);
    this.noGo = []; // picture circles [u, v, r] (absolute picture coords) kept clear
    this.bodies = []; // balls things can stand on: {c, r}
    this.planets = []; // planets and moons: {c, r}
    this.craft = []; // ships and stations: {c, r}
    this.est = new Map(); // rough size of each model (by name and size), to skip ones that cannot fit
    this.placed = []; // picture boxes of everything put so far (to find a clear spot for a home)
    // flatOn: nothing may overlap anything else in the picture (each thing's box, inset by
    // flatInset of its size, is kept apart), so a stage looks laid out rather than piled up
    this.flatOn = false; this.flatInset = 0.16; this.flatGrid = new Map();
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
    const [b] = buildModel(name, this.w.rng, o);
    const baked = bake(b.parts, M);
    const c = baked.box.getCenter(new V3()), r = baked.box.getSize(new V3()).length() * 0.5 * (opt.k ?? 0.62);
    if (!e) this.est.set(key, { c: c.clone().applyMatrix4(M.clone().invert()), r: baked.box.getSize(new V3()).length() * 0.5 / sc });
    const pb = projBox(baked.box);
    if (!this.w.inPic(pb, opt.margin ?? 25)) return null;
    // opt.clear: keeps off solid things without being solid itself (a field round trees)
    if ((opt.solid !== false || opt.clear) && this.space.hits(c.x, c.y, c.z, opt.clear && opt.solid === false ? r * opt.clear : r)) return null;
    if (opt.noGo !== false && this.noGo.some(([u, v, R]) => Math.hypot(Math.max(pb[0] - u, 0, u - pb[2]), Math.max(pb[1] - v, 0, v - pb[3])) < R)) return null;
    if (opt.avoid && opt.avoid.some((o2) => o2[0] < pb[2] + 2 && o2[2] > pb[0] - 2 && o2[1] < pb[3] + 2 && o2[3] > pb[1] - 2)) return null;
    if (opt.sec !== undefined && !this.inSec(pb, opt.sec)) return null;
    const flat = this.flatOn && opt.flat !== false;
    if (flat && this.flatHits(pb)) return null;
    if (flat && opt.flatKeep !== false) this.flatAdd(pb);
    this.w.append(baked, { ...b.src, M });
    if (opt.solid !== false) this.space.add(c.x, c.y, c.z, r);
    this.placed.push(pb);
    return { c, r, pb };
  }
  // True if picture box pb lies inside section i (its corners and middle are all in it).
  inSec(pb, i, m = 1) {
    if (!this.sec) return true;
    const [u0, v0, u1, v1] = pb;
    return [[u0, v0], [u1, v0], [u0, v1], [u1, v1], [(u0 + u1) / 2, (v0 + v1) / 2]].every(([u, v]) => { const s = this.sec(u, v); return s.i === i && s.edge >= m; });
  }
  flatBox(pb) { const ix = (pb[2] - pb[0]) * this.flatInset, iy = (pb[3] - pb[1]) * this.flatInset; return [pb[0] + ix, pb[1] + iy, pb[2] - ix, pb[3] - iy]; }
  *flatKeys(b) { for (let i = Math.floor(b[0] / 24); i <= Math.floor(b[2] / 24); i++) for (let j = Math.floor(b[1] / 24); j <= Math.floor(b[3] / 24); j++) yield i + ',' + j; }
  flatHits(pb) { const b = this.flatBox(pb); for (const k of this.flatKeys(b)) for (const o of this.flatGrid.get(k) || []) if (o[0] < b[2] && o[2] > b[0] && o[1] < b[3] && o[3] > b[1]) return true; return false; }
  flatAdd(pb) { const b = this.flatBox(pb); for (const k of this.flatKeys(b)) { let l = this.flatGrid.get(k); if (!l) this.flatGrid.set(k, l = []); l.push(b); } return b; }
  flatRemove(b) { for (const k of this.flatKeys(b)) { const l = this.flatGrid.get(k); if (l) { const i = l.indexOf(b); if (i >= 0) l.splice(i, 1); } } }
  // True if nothing put so far overlaps the picture circle (u, v, r) (absolute coords).
  clearAt(u, v, r) { return !this.placed.some((b) => Math.hypot(Math.max(b[0] - u, 0, u - b[2]), Math.max(b[1] - v, 0, v - b[3])) < r); }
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
        else { w.gl.scene.remove(c.mesh); c.mesh.geometry.dispose(); this.space.remove(c.sph); if (c.flat) this.flatRemove(c.flat); freeIdx.push(c.idx); pending.push(c.type); }
      });
    }
    accepted.sort((a, b) => a.idx - b.idx);
    w.targets = accepted.map((c, i) => ({
      id: i, type: c.type, mesh: c.mesh, found: false, base: c.base, pbAbs: c.pb, on: c.on, src: c.src,
      box: [c.pb[0] - PIC.u0, c.pb[1] - PIC.v0, c.pb[2] - PIC.u0, c.pb[3] - PIC.v0],
    }));
    return w.targets;
  }
  candidate(type, spot, accepted, cands, freeIdx) {
    const w = this.w, [b] = buildModel(type, w.rng, {});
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
      if (this.flatOn && !s.ball && this.flatHits(pb)) continue; // (a thing standing on a rock may overlap it)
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
      return { type, idx, base, mesh, pb, on: s.on, sph: this.space.add(c.x, c.y, c.z, r), flat: this.flatOn ? this.flatAdd(pb) : null, src: { ...b.src, M: s.M } };
    }
    return null;
  }
  scene(extra) {
    const w = this.w;
    w.flush();
    return { world: w, pic: PIC, W: PW, H: PH, targets: w.targets, zMax: 14 / 0.3, inkK: 0.3, ...extra };
  }
}


// Little glowing dots and twinkly stars all over the picture.
export function stars(st, lay, nDots, nSparks, at, avoid = null) {
  for (let i = 0; i < nDots; i++) {
    const u = rr(lay, -PW / 2, PW / 2), v = rr(lay, -PH / 2, PH / 2);
    st.put('starDot', T(at(u, v)), { r: rr(lay, 0.35, 0.95) }, { solid: false, margin: 2, avoid });
  }
  for (let i = 0, n = 0; i < nSparks * 4 && n < nSparks; i++) {
    const u = rr(lay, -PW / 2 + 5, PW / 2 - 5), v = rr(lay, -PH / 2 + 5, PH / 2 - 5);
    if (st.put('sparkle', T(at(u, v)).multiply(MBB).multiply(RZ(rr(lay, -0.3, 0.3))), { r: rr(lay, 1.2, 3.4) }, { k: 0.5, margin: 2, avoid })) n++;
  }
}
export const pickW = (rng, list) => { let t = 0; for (const it of list) t += it[1]; let r = rng() * t; for (const it of list) { r -= it[1]; if (r <= 0) return it[0]; } return list[list.length - 1][0]; };
export const mod = (a, n) => ((a % n) + n) % n;
