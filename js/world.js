// Builds a level's 3D world: places models, merges the fixed scenery into a few big meshes,
// keeps track of flat surfaces and blocking volumes, scatters clutter, and hides the
// objects to find (checking with the GPU that each one is fair to spot).
import { THREE, projBox, projU, projV, UP, RIGHT, TARGET_BASE } from './gl.js';
import { B, MODELS, mulberry32, rr } from './kit.js';

const V3 = THREE.Vector3, M4 = THREE.Matrix4;
const CHUNK = 450;
const qY = (a) => new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), a);

// Growable vertex buffers for one merged mesh.
class Buf {
  constructor() { this.n = 0; this.cap = 0; this.grow(4096); }
  grow(min) {
    let cap = Math.max(this.cap * 2, min);
    const pos = new Float32Array(cap * 3), nor = new Float32Array(cap * 3), col = new Uint8Array(cap * 3), id = new Float32Array(cap);
    if (this.n) { pos.set(this.pos.subarray(0, this.n * 3)); nor.set(this.nor.subarray(0, this.n * 3)); col.set(this.col.subarray(0, this.n * 3)); id.set(this.id.subarray(0, this.n)); }
    Object.assign(this, { pos, nor, col, id, cap });
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos.slice(0, this.n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nor.slice(0, this.n * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.col.slice(0, this.n * 3), 3, true));
    g.setAttribute('aId', new THREE.BufferAttribute(this.id.slice(0, this.n), 1));
    g.computeBoundingSphere();
    return g;
  }
}

// Transforms a model's parts into world space. Returns flat arrays plus the world bounding box.
const _v = new V3(), _n = new V3(), _nm = new THREE.Matrix3(), _mm = new M4();
function bake(parts, W) {
  let count = 0;
  for (const p of parts) count += p.g.n;
  const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), col = new Uint8Array(count * 3), part = new Uint16Array(count);
  const box = new THREE.Box3();
  let k = 0;
  parts.forEach((p, pi) => {
    _mm.multiplyMatrices(W, p.m);
    _nm.getNormalMatrix(_mm);
    const { pos: P, nor: N, n } = p.g;
    for (let i = 0; i < n; i++, k++) {
      _v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(_mm);
      _n.set(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]).applyMatrix3(_nm).normalize();
      pos[k * 3] = _v.x; pos[k * 3 + 1] = _v.y; pos[k * 3 + 2] = _v.z;
      nor[k * 3] = _n.x; nor[k * 3 + 1] = _n.y; nor[k * 3 + 2] = _n.z;
      col[k * 3] = p.c[0]; col[k * 3 + 1] = p.c[1]; col[k * 3 + 2] = p.c[2];
      part[k] = pi;
      box.expandByPoint(_v);
    }
  });
  return { pos, nor, col, part, count, box };
}

// Axis-aligned world box of a local box [x0,y0,z0,x1,y1,z1] under translation + turn.
function xformBox(bx, x, y, z, rot, s = 1) {
  const c = Math.cos(rot), sn = Math.sin(rot);
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const lx of [bx[0], bx[3]]) for (const lz of [bx[2], bx[5]]) {
    const wx = x + (lx * c + lz * sn) * s, wz = z + (-lx * sn + lz * c) * s;
    x0 = Math.min(x0, wx); x1 = Math.max(x1, wx); z0 = Math.min(z0, wz); z1 = Math.max(z1, wz);
  }
  return [x0, y + bx[1] * s, z0, x1, y + bx[4] * s, z1];
}

class SolidGrid {
  constructor(cell = 100) { this.cell = cell; this.map = new Map(); }
  *cells(b) {
    const c = this.cell;
    for (let i = Math.floor(b[0] / c); i <= Math.floor(b[3] / c); i++)
      for (let j = Math.floor(b[2] / c); j <= Math.floor(b[5] / c); j++) yield i + ',' + j;
  }
  add(b) { for (const k of this.cells(b)) { let s = this.map.get(k); if (!s) this.map.set(k, s = new Set()); s.add(b); } return b; }
  remove(b) { for (const k of this.cells(b)) this.map.get(k)?.delete(b); }
  hits(b, pad = 0) {
    for (const k of this.cells(b)) {
      const s = this.map.get(k);
      if (!s) continue;
      for (const o of s) {
        if (o[0] < b[3] - pad && o[3] > b[0] + pad && o[1] < b[4] - pad && o[4] > b[1] + pad && o[2] < b[5] - pad && o[5] > b[2] + pad) return true;
      }
    }
    return false;
  }
}

export class World {
  // pic: picture rectangle in absolute projected coords {u0, v0, u1, v1}
  constructor(gl, seed, pic) {
    this.gl = gl;
    this.rng = mulberry32(seed);
    this.pic = pic;
    this.chunks = new Map();
    this.solids = new SolidGrid(100);
    this.tops = [];
    this.slots = {};
    this.nextId = 1;
    this.meshes = [];
    this.targets = [];
  }

  inPic(pb, margin = 0) {
    const p = this.pic;
    return pb[2] > p.u0 - margin && pb[0] < p.u1 + margin && pb[3] > p.v0 - margin && pb[1] < p.v1 + margin;
  }
  insidePic(pb, margin = 0) {
    const p = this.pic;
    return pb[0] >= p.u0 + margin && pb[2] <= p.u1 - margin && pb[1] >= p.v0 + margin && pb[3] <= p.v1 - margin;
  }

  append(baked) {
    const b = baked.box, cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
    const key = Math.floor(cx / CHUNK) + ',' + Math.floor(cz / CHUNK);
    let buf = this.chunks.get(key);
    if (!buf) this.chunks.set(key, buf = new Buf());
    if (buf.n + baked.count > buf.cap) buf.grow(buf.n + baked.count);
    buf.pos.set(baked.pos, buf.n * 3);
    buf.nor.set(baked.nor, buf.n * 3);
    buf.col.set(baked.col, buf.n * 3);
    const base = this.nextId;
    let maxPart = 0;
    for (let i = 0; i < baked.count; i++) {
      const p = baked.part[i];
      if (p > maxPart) maxPart = p;
      buf.id[buf.n + i] = 1 + ((base + p) % (TARGET_BASE - 2));
    }
    this.nextId = (base + maxPart + 1) % (TARGET_BASE - 2);
    buf.n += baked.count;
  }

  // Builds a model and adds it to the fixed scenery. Returns null if it is off the picture.
  put(name, x, y, z, rot = 0, o = {}) {
    const fn = MODELS[name];
    if (!fn) throw new Error('No model ' + name);
    const b = new B();
    const info = fn(b, this.rng, o) || {};
    return this.putBuilt(b, info, x, y, z, rot, o, name);
  }

  putBuilt(b, info, x, y, z, rot, o = {}, name = '') {
    const s = o.s || 1;
    const W = new M4().compose(new V3(x, y, z), qY(rot), new V3(s, s, s));
    const baked = bake(b.parts, W);
    const pb = projBox(baked.box);
    if (!o.force && !this.inPic(pb, 30)) return null;
    this.append(baked);
    const lb = [baked.box.min.x, baked.box.min.y, baked.box.min.z, baked.box.max.x, baked.box.max.y, baked.box.max.z];
    if (!o.noSolid) {
      if (info.solids) for (const sb of info.solids) this.solids.add(xformBox(sb, x, y, z, rot, s));
      else this.solids.add(lb);
    }
    const square = Math.abs(Math.sin(2 * rot)) < 0.02;
    if (square && !o.noTops) for (const t of info.tops || []) {
      const wb = xformBox([t[0], t[4], t[2], t[1], t[4], t[3]], x, y, z, rot, s);
      this.addTop(wb[0], wb[3], wb[2], wb[5], wb[1], (t[5] ?? 1) * (o.topWeight ?? 1), o.kind || name);
    }
    if (info.slots) for (const [k, list] of Object.entries(info.slots)) for (const sl of list) this.slot(k, ...xformBox([sl[0], sl[1], sl[2], sl[0], sl[1], sl[2]], x, y, z, rot, s).slice(0, 3), rot + (sl[3] || 0));
    return { box: baked.box, pbox: pb, info };
  }

  addTop(x0, x1, z0, z1, y, w = 1, kind = '') {
    if (x1 - x0 < 6 || z1 - z0 < 6) return;
    this.tops.push({ x0, x1, z0, z1, y, w, kind, area: (x1 - x0) * (z1 - z0) });
  }
  slot(name, x, y, z, rot) { (this.slots[name] ||= []).push({ x, y, z, rot }); }

  // A coloured floor area; tile > 0 lays it in tiles (alternating col / col2).
  floor(x0, z0, x1, z1, col, { tile = 0, col2 = null, topW = 0.035, kind = 'floor' } = {}) {
    const b = new B();
    if (!tile) b.box(x0, -3, z0, x1, 0, z1, col);
    else {
      for (let x = x0, i = 0; x < x1 - 0.1; x += tile, i++) for (let z = z0, j = 0; z < z1 - 0.1; z += tile, j++) {
        b.box(x, -3, z, Math.min(x1, x + tile), 0, Math.min(z1, z + tile), col2 && (i + j) % 2 ? col2 : col);
      }
    }
    this.putBuilt(b, { solids: [] }, 0, 0, 0, 0, { noSolid: true, force: true });
    if (topW) this.addTop(x0 + 15, x1 - 15, z0 + 15, z1 - 15, 0, topW, kind);
  }

  // Wall along x (from x0 to x1 at z) or along z (from z0 to z1 at x), with gaps for doors.
  wall(ax, a0, a1, at, o = {}) {
    const gaps = (o.doors || []).slice().sort((p, q) => p[0] - q[0]);
    let s = a0;
    const segs = [];
    for (const [g0, g1] of gaps) { if (g0 > s) segs.push([s, g0]); s = Math.max(s, g1); }
    if (a1 > s) segs.push([s, a1]);
    for (const [p0, p1] of segs) {
      const mid = (p0 + p1) / 2, len = p1 - p0;
      const model = o.glass ? 'glassWall' : 'wall';
      if (ax === 'x') this.put(model, mid, 0, at, 0, { ...o, w: len, kind: 'wallTop', topWeight: 0.3 });
      else this.put(model, at, 0, mid, Math.PI / 2, { ...o, w: len, kind: 'wallTop', topWeight: 0.3 });
    }
  }

  // Scatter decoy clutter on surfaces.
  scatter(names, count, { kinds = null, floorOnly = false, floorW = 1, maxTries = 30 } = {}) {
    const tops = this.tops.filter((t) => (!floorOnly || t.y < 1) && (!kinds || kinds.includes(t.kind)))
      .map((t) => (t.y < 1 && floorW !== 1 ? { ...t, w: t.w * floorW } : t));
    let placed = 0;
    for (let n = 0; n < count; n++) {
      const name = names[Math.floor(this.rng() * names.length)];
      if (this.drop(name, tops, { maxTries })) placed++;
    }
    return placed;
  }

  pickTop(tops) {
    let tot = 0;
    for (const t of tops) tot += t.w * t.area;
    let r = this.rng() * tot;
    for (const t of tops) { r -= t.w * t.area; if (r <= 0) return t; }
    return tops[tops.length - 1];
  }

  // Finds a free spot for an already-built model on one of the tops.
  findSpot(b, tops, { maxTries = 30, margin = 12, slot = null, rotAny = true } = {}) {
    const local = bake(b.parts, new M4()).box;
    const lb = [local.min.x, local.min.y, local.min.z, local.max.x, local.max.y, local.max.z];
    for (let t = 0; t < maxTries; t++) {
      let x, y, z, rot, top = null;
      if (slot) {
        x = slot.x + rr(this.rng, -3, 3); y = slot.y; z = slot.z + rr(this.rng, -2, 2); rot = slot.rot + rr(this.rng, -0.12, 0.12);
      } else {
        top = this.pickTop(tops);
        rot = rotAny ? this.rng() * Math.PI * 2 : 0;
        x = rr(this.rng, top.x0, top.x1); z = rr(this.rng, top.z0, top.z1); y = top.y;
      }
      const wb = xformBox(lb, x, y, z, rot);
      if (top && (wb[0] < top.x0 - 1 || wb[3] > top.x1 + 1 || wb[2] < top.z0 - 1 || wb[5] > top.z1 + 1)) continue;
      if (this.solids.hits(wb, 0.05)) continue;
      const pb = projBox(new THREE.Box3(new V3(wb[0], wb[1], wb[2]), new V3(wb[3], wb[4], wb[5])));
      if (!this.insidePic(pb, margin)) continue;
      return { x, y, z, rot, wb, pb };
    }
    return null;
  }

  drop(name, tops, opts = {}) {
    if (!tops.length) return null;
    const b = new B();
    const info = MODELS[name](b, this.rng, {}) || {};
    const spot = this.findSpot(b, tops, opts);
    if (!spot) return null;
    return this.putBuilt(b, { ...info, solids: null }, spot.x, spot.y, spot.z, spot.rot, { noTops: true }, name);
  }

  // Turns the merged scenery into meshes.
  flush() {
    for (const buf of this.chunks.values()) {
      if (!buf.n) continue;
      const mesh = new THREE.Mesh(buf.geometry(), this.gl.colMat);
      mesh.matrixAutoUpdate = false;
      this.gl.scene.add(mesh);
      this.meshes.push(mesh);
    }
    this.chunks.clear();
  }

  // Hides perType of each target type. prefs[type] = {kinds: {kind: weight}, slot: 'name', slotChance}.
  placeTargets(types, perType, prefs = {}, minVis = 0.5) {
    const total = types.length * perType;
    const freeIdx = Array.from({ length: total }, (_, i) => total - 1 - i);
    const pending = [];
    for (let i = 0; i < perType; i++) for (const t of types) pending.push(t);
    const accepted = [];
    const slotsUsed = new Set();
    for (let round = 0; round < 40 && pending.length; round++) {
      const vis = round < 10 ? minVis : round < 25 ? minVis * 0.8 : minVis * 0.6;
      const cands = [];
      const retry = [];
      for (const type of pending.splice(0)) {
        const c = this.makeCandidate(type, prefs[type] || {}, accepted, cands, slotsUsed, freeIdx);
        if (c) cands.push(c); else retry.push(type);
      }
      pending.push(...retry);
      if (!cands.length) continue;
      const res = this.gl.measure(cands.map((c) => ({ obj: c.mesh, box: c.pb, base: c.base })));
      cands.forEach((c, i) => {
        const r = res[i];
        if (r.alone >= 30 && r.seen / r.alone >= vis) {
          accepted.push(c);
        } else {
          this.gl.scene.remove(c.mesh);
          c.mesh.geometry.dispose();
          this.solids.remove(c.wb);
          if (c.slot) slotsUsed.delete(c.slot);
          freeIdx.push(c.idx);
          pending.push(c.type);
        }
      });
    }
    accepted.sort((a, b) => a.idx - b.idx);
    this.targets = accepted.map((c, i) => {
      const p = this.pic;
      return {
        id: i, type: c.type, mesh: c.mesh, found: false, base: c.base,
        box: [c.pb[0] - p.u0, c.pb[1] - p.v0, c.pb[2] - p.u0, c.pb[3] - p.v0],
      };
    });
    return this.targets;
  }

  makeCandidate(type, pref, accepted, cands, slotsUsed, freeIdx) {
    const b = new B();
    MODELS[type](b, this.rng, {});
    let tops = this.tops;
    if (pref.kinds) {
      tops = this.tops.map((t) => ({ ...t, w: t.w * (pref.kinds[t.kind] ?? pref.kinds['*'] ?? 1) })).filter((t) => t.w > 0);
    }
    for (let attempt = 0; attempt < 10; attempt++) {
      let slot = null;
      if (pref.slot && this.rng() < (pref.slotChance ?? 0.6)) {
        const free = (this.slots[pref.slot] || []).filter((s) => !slotsUsed.has(s));
        if (free.length) slot = free[Math.floor(this.rng() * free.length)];
      }
      const spot = this.findSpot(b, tops, { maxTries: 20, margin: 20, slot });
      if (!spot) continue;
      const pad = 3;
      const clash = (o) => o.pb[0] < spot.pb[2] + pad && o.pb[2] > spot.pb[0] - pad && o.pb[1] < spot.pb[3] + pad && o.pb[3] > spot.pb[1] - pad;
      if (accepted.some(clash) || cands.some(clash)) continue;
      const idx = freeIdx.pop();
      if (idx === undefined) return null;
      const base = TARGET_BASE + idx * 64;
      const W = new M4().compose(new V3(spot.x, spot.y, spot.z), qY(spot.rot), new V3(1, 1, 1));
      const baked = bake(b.parts, W);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(baked.pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(baked.nor, 3));
      g.setAttribute('color', new THREE.BufferAttribute(baked.col, 3, true));
      const ids = new Float32Array(baked.count);
      for (let i = 0; i < baked.count; i++) ids[i] = base + (baked.part[i] % 64);
      g.setAttribute('aId', new THREE.BufferAttribute(ids, 1));
      g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, this.gl.colMat);
      mesh.matrixAutoUpdate = false;
      this.gl.scene.add(mesh);
      this.solids.add(spot.wb);
      if (slot) slotsUsed.add(slot);
      return { type, idx, base, mesh, pb: spot.pb, wb: spot.wb, slot };
    }
    return null;
  }

  dispose() {
    for (const m of this.meshes) { this.gl.scene.remove(m); m.geometry.dispose(); }
    for (const t of this.targets) { this.gl.scene.remove(t.mesh); t.mesh.geometry.dispose(); }
    this.meshes = []; this.targets = [];
  }
}

// Picture rectangle for a square building of side L whose back corner is at the top
// centre: as wide as possible (aspect w:h) while the bottom corners stay on the floor.
export function pictureFor(L, wallH, aspect = 4 / 3) {
  const top = projV(0, wallH, 0) - 30;
  // floor point under picture coords (u, v) at y = 0
  const det = RIGHT.x * -UP.z - RIGHT.z * -UP.x;
  const floorAt = (u, v) => {
    // u = x*R.x + z*R.z ; v = -(x*U.x + z*U.z)
    const x = (u * -UP.z - RIGHT.z * v) / det;
    const z = (RIGHT.x * v - -UP.x * u) / det;
    return [x, z];
  };
  let lo = 100, hi = projU(L, 0, 0) * 2;
  for (let i = 0; i < 40; i++) {
    const w = (lo + hi) / 2, h = w / aspect;
    const [x, z] = floorAt(-w / 2, top + h);
    const [x2, z2] = floorAt(w / 2, top + h);
    const ok = [x, z, x2, z2].every((c) => c >= 0 && c <= L);
    if (ok) lo = w; else hi = w;
  }
  const w = lo, h = w / aspect;
  return { u0: -w / 2, u1: w / 2, v0: top, v1: top + h };
}

// Picture of a single model (menu icons, HUD counters), drawn the same way as the scene.
export function modelIcon(gl, name, rot, w, h, seed = 7) {
  const b = new B();
  MODELS[name](b, mulberry32(seed), {});
  const baked = bake(b.parts, new M4().makeRotationY(rot));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(baked.pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(baked.nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(baked.col, 3, true));
  const ids = new Float32Array(baked.count);
  for (let i = 0; i < baked.count; i++) ids[i] = 1 + baked.part[i];
  g.setAttribute('aId', new THREE.BufferAttribute(ids, 1));
  const mesh = new THREE.Mesh(g, gl.colMat);
  const [u0, v0, u1, v1] = projBox(baked.box);
  const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2;
  const s = Math.max((u1 - u0) / w, (v1 - v0) / h) * 1.12;
  const img = gl.snapshot(cu - w * s / 2, cu + w * s / 2, cv - h * s / 2, cv + h * s / 2, w, h, { objects: [mesh], ink: Math.max(1, w / 70) });
  g.dispose();
  return img;
}
