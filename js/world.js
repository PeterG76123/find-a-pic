// Builds a level's 3D world: places models, merges the fixed scenery into a few big meshes,
// keeps track of flat surfaces and blocking volumes, scatters clutter, and hides the
// objects to find (checking with the GPU that each one is fair to spot).
import { THREE, projBox, projU, projV, UP, RIGHT, TARGET_BASE, GLOW_BASE } from './gl.js';
import { B, MODELS, mulberry32, rr } from './kit.js';

const V3 = THREE.Vector3, M4 = THREE.Matrix4;
const CHUNK = 450;

// Layouts: while a level is generated with REC.on, every piece that goes into the scene is
// written down (named models as name + colour seed + options + matrix; hand-built pieces as
// their parts), so the level can be saved as a fixed layout and edited (see layout.js).
export const REC = { on: false, items: [], geos: new Map() };
// Builds a model with its own colour seed (taken from rng), so a layout can rebuild it exactly.
export function buildModel(name, rng, o = {}) {
  const s = (rng() * 4294967296) >>> 0;
  const b = new B();
  const info = MODELS[name](b, mulberry32(s), o) || {};
  b.src = { n: name, s, o };
  return [b, info];
}
const r4 = (x) => Math.round(x * 10000) / 10000;
const mat12 = (M) => { const e = M.elements; return [e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10], e[12], e[13], e[14]].map(r4); };
export function recordPiece(src) {
  if (src.n) { const it = { n: src.n, s: src.s, m: mat12(src.M) }; if (src.o && Object.keys(src.o).length) it.o = src.o; return it; }
  // a hand-built piece: its parts in world space, with their geometry by key (or as data)
  const parts = [];
  for (const p of src.parts) {
    let gk = p.g.key;
    if (!gk || !/^(box|cyl\d+|cone[\d.]+_\d+|sph\d+_\d+|tor[\d.]+_\d+_\d+|cap[\d.]+_\d+)$/.test(gk)) {
      if (!p.g.rid) p.g.rid = gk || 'g' + REC.geos.size;
      gk = '@' + p.g.rid;
      if (!REC.geos.has(gk)) REC.geos.set(gk, p.g);
    }
    const m = new M4().multiplyMatrices(src.M, p.m);
    const q = [gk, mat12(m), (p.c[0] << 16) | (p.c[1] << 8) | p.c[2]];
    if (p.grp !== undefined || p.glow) q.push(p.grp ?? -1, p.glow ? 1 : 0);
    parts.push(q);
  }
  return { raw: parts };
}
const qY = (a) => new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), a);

// Growable vertex buffers for one merged mesh.
class Buf {
  constructor() { this.n = 0; this.cap = 0; this.ni = 0; this.icap = 0; this.grow(4096); this.growIdx(8192); }
  grow(min) {
    let cap = Math.max(this.cap * 2, min);
    const pos = new Float32Array(cap * 3), nor = new Float32Array(cap * 3), col = new Uint8Array(cap * 3), id = new Float32Array(cap);
    if (this.n) { pos.set(this.pos.subarray(0, this.n * 3)); nor.set(this.nor.subarray(0, this.n * 3)); col.set(this.col.subarray(0, this.n * 3)); id.set(this.id.subarray(0, this.n)); }
    Object.assign(this, { pos, nor, col, id, cap });
  }
  growIdx(min) {
    const icap = Math.max(this.icap * 2, min), ix = new Uint32Array(icap);
    if (this.ni) ix.set(this.ix.subarray(0, this.ni));
    Object.assign(this, { ix, icap });
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setIndex(new THREE.BufferAttribute(this.ix.slice(0, this.ni), 1));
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
export function bake(parts, W) {
  let count = 0, ni = 0;
  for (const p of parts) { count += p.g.n; ni += p.g.idx.length; }
  const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), col = new Uint8Array(count * 3), part = new Uint16Array(count);
  const glow = parts.some((p) => p.glow) ? new Uint8Array(count) : null;
  const idx = new Uint32Array(ni);
  const box = new THREE.Box3();
  let k = 0, j = 0;
  parts.forEach((p, pi) => {
    _mm.multiplyMatrices(W, p.m);
    _nm.getNormalMatrix(_mm);
    const { pos: P, nor: N, n, idx: I } = p.g;
    // a mirroring transform turns triangles inside out: swap their winding back
    const flip = _mm.determinant() < 0;
    for (let i = 0; i < I.length; i += 3) {
      idx[j++] = I[i] + k;
      idx[j++] = I[flip ? i + 2 : i + 1] + k;
      idx[j++] = I[flip ? i + 1 : i + 2] + k;
    }
    for (let i = 0; i < n; i++, k++) {
      _v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(_mm);
      _n.set(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]).applyMatrix3(_nm).normalize();
      pos[k * 3] = _v.x; pos[k * 3 + 1] = _v.y; pos[k * 3 + 2] = _v.z;
      nor[k * 3] = _n.x; nor[k * 3 + 1] = _n.y; nor[k * 3 + 2] = _n.z;
      col[k * 3] = p.c[0]; col[k * 3 + 1] = p.c[1]; col[k * 3 + 2] = p.c[2];
      part[k] = p.grp ?? pi;
      if (p.glow) glow[k] = 1;
      box.expandByPoint(_v);
    }
  });
  return { pos, nor, col, part, count, idx, ni, box, glow };
}

// Tilt (about x, then z) and scale for an object in a slot (hanging from a hook...).
function tiltM(tilt, s) {
  const m = new M4().makeScale(s, s, s);
  if (!tilt) return m;
  return new M4().makeRotationZ(tilt[1]).multiply(new M4().makeRotationX(tilt[0])).multiply(m);
}

// Axis-aligned world box of a local box [x0,y0,z0,x1,y1,z1] under translation + turn.
// People, and the middle of a person's box (no arms or tails) used to keep them apart.
const PERSON = /^(critter|kid(?!neyDish|sArt|dieRide)|santa(Sit|Wave)|cleaner|pramParent|trolleyFamily|trolleyShopper|dogTied|skippingKids|snowballFight|ladderElf)/;
const SITTING = /Sit|sit[A-Z]|^santaSit|patient|Bed/;
function bodyOf(b, k = 0.22) {
  const sx = (b[3] - b[0]) * k, sz = (b[5] - b[2]) * k;
  return [b[0] + sx, b[1] + 2, b[2] + sz, b[3] - sx, b[4], b[5] - sz];
}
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
  hits(b, pad = 0, people = false) {
    for (const k of this.cells(b)) {
      const s = this.map.get(k);
      if (!s) continue;
      for (const o of s) {
        if (people && o.walk) continue; // people may stand in walkways kept clear of furniture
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
    this.placed = []; // every model put in the scene, for the overlap audit (tools/audit.js)
    this.items = []; // every piece appended: {chunk, v0, v1, id0, id1, pb} (the editor uses these)
    this.chunkMesh = new Map();
  }

  inPic(pb, margin = 0) {
    const p = this.pic;
    return pb[2] > p.u0 - margin && pb[0] < p.u1 + margin && pb[3] > p.v0 - margin && pb[1] < p.v1 + margin;
  }
  insidePic(pb, margin = 0) {
    const p = this.pic;
    return pb[0] >= p.u0 + margin && pb[2] <= p.u1 - margin && pb[1] >= p.v0 + margin && pb[3] <= p.v1 - margin;
  }

  append(baked, src = null) {
    const b = baked.box, cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
    const key = Math.floor(cx / CHUNK) + ',' + Math.floor(cz / CHUNK);
    let buf = this.chunks.get(key);
    if (!buf) this.chunks.set(key, buf = new Buf());
    if (REC.on && src && src.li === undefined) REC.items.push(recordPiece(src));
    this.items.push({ chunk: key, gen: this.flushes || 0, v0: buf.n, v1: buf.n + baked.count, id0: this.nextId, pb: projBox(baked.box), src });
    if (buf.n + baked.count > buf.cap) buf.grow(buf.n + baked.count);
    if (buf.ni + baked.ni > buf.icap) buf.growIdx(buf.ni + baked.ni);
    for (let i = 0; i < baked.ni; i++) buf.ix[buf.ni + i] = baked.idx[i] + buf.n;
    buf.ni += baked.ni;
    buf.pos.set(baked.pos, buf.n * 3);
    buf.nor.set(baked.nor, buf.n * 3);
    buf.col.set(baked.col, buf.n * 3);
    const base = this.nextId;
    let maxPart = 0;
    const glow = baked.glow;
    for (let i = 0; i < baked.count; i++) {
      const p = baked.part[i];
      if (p > maxPart) maxPart = p;
      buf.id[buf.n + i] = glow && glow[i] ? GLOW_BASE + ((base + p) & 255) : 1 + ((base + p) % (GLOW_BASE - 2));
    }
    this.nextId = (base + maxPart + 1) % (GLOW_BASE - 2);
    buf.n += baked.count;
    this.items[this.items.length - 1].id1 = base + maxPart;
  }

  // Builds a model and adds it to the fixed scenery. Returns null if it is off the picture.
  // People put by hand wait until the furniture round them is in (the first fill, decorate
  // or hiding), then step aside if they would stand inside something: see placePeople.
  put(name, x, y, z, rot = 0, o = {}) {
    const fn = MODELS[name];
    if (!fn) throw new Error('No model ' + name);
    if (PERSON.test(name) && !this.peopleDone) { (this.peopleQ ||= []).push([name, x, y, z, rot, o]); return null; }
    return this.putPerson(name, x, y, z, rot, o);
  }
  putPerson(name, x, y, z, rot, o) {
    const [b, info] = buildModel(name, this.rng, o);
    if (PERSON.test(name) && !SITTING.test(name) && !o.noClear) {
      // standing: find the nearest spot (up to 1.2 m away) where the body is clear
      const lb = bake(b.parts, new M4()).box, s = o.s || 1;
      const body = (px, pz) => { const w = xformBox([lb.min.x, lb.min.y, lb.min.z, lb.max.x, lb.max.y, lb.max.z], px, y, pz, rot, s); return bodyOf(w); };
      let spot = null;
      for (let r = 0; r <= 120 && !spot; r += 15) for (let k = 0; k < (r ? 12 : 1) && !spot; k++) {
        const a = k * Math.PI / 6, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
        if (!this.solids.hits(body(px, pz), 0.3, true)) spot = [px, pz];
      }
      if (!spot) return null;
      [x, z] = spot;
    }
    return this.putBuilt(b, info, x, y, z, rot, o, name);
  }
  placePeople() {
    if (this.peopleDone) return;
    this.peopleDone = true;
    for (const q of this.peopleQ || []) this.putPerson(...q);
    this.peopleQ = null;
  }

  putBuilt(b, info, x, y, z, rot, o = {}, name = '') {
    const s = o.s || 1;
    const W = new M4().compose(new V3(x, y, z), qY(rot), new V3(s, s, s));
    const baked = bake(b.parts, W);
    const pb = projBox(baked.box);
    if (!o.force && !this.inPic(pb, 30)) return null;
    const id0 = this.nextId;
    this.append(baked, b.src ? { ...b.src, M: W } : { parts: b.parts, M: W });
    const lb = [baked.box.min.x, baked.box.min.y, baked.box.min.z, baked.box.max.x, baked.box.max.y, baked.box.max.z];
    const sol = info.solids ? info.solids.map((sb) => xformBox(sb, x, y, z, rot, s)) : [lb];
    if (!o.noSolid) for (const sb of sol) this.solids.add(sb);
    else if (PERSON.test(name)) { const pb = bodyOf(lb, -0.12); pb.person = true; this.solids.add(pb); } // a little personal space round each person
    this.placed.push({ name, x, y, z, rot, box: lb, sol, noSolid: !!o.noSolid, dropped: !!o.noTops, n: this.placed.length, id0 });
    const square = Math.abs(Math.sin(2 * rot)) < 0.02;
    if (square && !o.noTops) for (const t of info.tops || []) {
      const wb = xformBox([t[0], t[4], t[2], t[1], t[4], t[3]], x, y, z, rot, s);
      this.addTop(wb[0], wb[3], wb[2], wb[5], wb[1], (t[5] ?? 1) * (o.topWeight ?? 1), t[6] || o.kind || name, t[7]);
    }
    if (info.slots) for (const [k, list] of Object.entries(info.slots)) for (const sl of list) {
      const made = this.slot(k, ...xformBox([sl[0], sl[1], sl[2], sl[0], sl[1], sl[2]], x, y, z, rot, s).slice(0, 3), rot + (sl[3] || 0));
      // A hand spot: the object goes exactly there, at the given size.
      if (/^(hand|hang|tuck)_/.test(k)) {
        made.exact = true; made.s = (sl[4] || 1) * s; made.fallback = info.fallback;
        if (sl[5] || sl[6]) made.tilt = [sl[5] || 0, sl[6] || 0];
        made.kindName = k.split('_')[0];
      }
    }
    return { box: baked.box, pbox: pb, info };
  }

  // Builds a model and adds it to the scenery under any transform M (a THREE.Matrix4):
  // the zoom stages stand things on a round planet or float them in space.
  // Returns {box, pbox, info, local} (local: the model's own bounding box) or null if off the picture.
  putMatrix(name, M, o = {}) {
    const [b, info] = buildModel(name, this.rng, o);
    const baked = bake(b.parts, M);
    const pb = projBox(baked.box);
    if (!o.force && !this.inPic(pb, 30)) return null;
    const id0 = this.nextId;
    this.append(baked, { ...b.src, M });
    this.placed.push({ name, x: M.elements[12], y: M.elements[13], z: M.elements[14], rot: 0, box: [baked.box.min.x, baked.box.min.y, baked.box.min.z, baked.box.max.x, baked.box.max.y, baked.box.max.z], sol: [], noSolid: true, n: this.placed.length, id0 });
    return { box: baked.box, pbox: pb, info };
  }
  setVisible(on) { for (const m of this.meshes) m.visible = on; for (const t of this.targets) if (!t.found) t.mesh.visible = on; }

  // cap: how many things to find may go on this surface (default: by its size)
  addTop(x0, x1, z0, z1, y, w = 1, kind = '', cap = undefined) {
    if (x1 - x0 < 6 || z1 - z0 < 6) return;
    this.tops.push({ id: this.tops.length, x0, x1, z0, z1, y, w, kind, cap, area: (x1 - x0) * (z1 - z0) });
  }
  // A named spot (e.g. where a keyboard belongs). res: a box kept free until the spot is used.
  slot(name, x, y, z, rot, res = null) {
    const sl = { x, y, z, rot, res: res ? this.solids.add(xformBox(res, x, y, z, rot)) : null };
    (this.slots[name] ||= []).push(sl);
    return sl;
  }
  // Keeps an area of floor free of filler (walkways, doorways).
  keepClear(x0, z0, x1, z1, h = 250, y = 0) { const b = [x0, y, z0, x1, y + h, z1]; b.walk = true; this.solids.add(b); }

  // A coloured floor area; tile > 0 lays it in tiles (alternating col / col2).
  // lift: raise a floor laid over another one (a rug of tiles, a patch of grass) so the two
  // never share a plane.
  // y: the floor's height (upper storeys); under: how thick the slab below it is.
  floor(x0, z0, x1, z1, col, { tile = 0, col2 = null, topW = 0.035, kind = 'floor', lift = 0, y = 0, under = 3, underCol = '#b9b4aa' } = {}) {
    const b = new B();
    const top = y + lift;
    if (!tile) b.box(x0, y - under, z0, x1, top, z1, col);
    else {
      for (let x = x0, i = 0; x < x1 - 0.1; x += tile, i++) for (let z = z0, j = 0; z < z1 - 0.1; z += tile, j++) {
        b.box(x, y - 3, z, Math.min(x1, x + tile), top, Math.min(z1, z + tile), col2 && (i + j) % 2 ? col2 : col);
      }
      if (under > 3) b.box(x0, y - under, z0, x1, y - 3, z1, underCol);
    }
    this.putBuilt(b, { solids: [] }, 0, 0, 0, 0, { noSolid: true, force: true });
    // a floor's surface comes in patches of about 3 m, so things spread out over it
    if (topW) for (let x = x0 + 15; x < x1 - 15 - 1; x += 300) for (let z = z0 + 15; z < z1 - 15 - 1; z += 300) {
      const n = this.tops.length;
      this.addTop(x, Math.min(x1 - 15, x + 300), z, Math.min(z1 - 15, z + 300), top, topW, kind);
      if (this.tops.length > n) this.tops[n].floor = true; // two balls on a field are fine
    }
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
      if (ax === 'x') this.put(model, mid, o.y || 0, at, 0, { ...o, w: len, kind: 'wallTop', topWeight: 0.3 });
      else this.put(model, at, o.y || 0, mid, Math.PI / 2, { ...o, w: len, kind: 'wallTop', topWeight: 0.3 });
    }
  }

  // Fills the free floor of a room with furniture and props until no more fit.
  // region [x0, z0, x1, z1]; items [[name, weight, {wall, jitter, o, kind, max}]]:
  //   wall: 'back' puts it with its back to one of opts.walls ('x0', 'z0', 'x1', 'z1'),
  //   jitter: random turn in radians (0 = square to the walls).
  // caps: {name: n} limits for the whole level, across all fill calls.
  fill(region, items, { walls = ['x0', 'z0'], tries = 400, maxFails = 60, gap = 1, caps = {}, y = 0 } = {}) {
    this.placePeople();
    const all = (this.fillCounts ||= new Map());
    const [rx0, rz0, rx1, rz1] = region;
    const counts = new Map();
    let tot = 0;
    for (const it of items) tot += it[1];
    let fails = 0, placed = 0;
    for (let t = 0; t < tries && fails < maxFails; t++) {
      let r = this.rng() * tot, it = items[items.length - 1];
      for (const c of items) { r -= c[1]; if (r <= 0) { it = c; break; } }
      const [name, , opt = {}] = it;
      if (opt.max != null && (counts.get(name) || 0) >= opt.max) { fails++; continue; }
      if (caps[name] != null && (all.get(name) || 0) >= caps[name]) { fails++; continue; }
      const [b, info] = buildModel(name, this.rng, opt.o || {});
      const local = bake(b.parts, new M4()).box;
      const lb = [local.min.x, local.min.y, local.min.z, local.max.x, local.max.y, local.max.z];
      let ok = null;
      for (let k = 0; k < 14 && !ok; k++) {
        let x, z, rot;
        if (opt.wall && walls.length) {
          const wall = walls[Math.floor(this.rng() * walls.length)];
          rot = { z0: 0, x0: Math.PI / 2, z1: Math.PI, x1: -Math.PI / 2 }[wall];
          const w0 = xformBox(lb, 0, 0, 0, rot);
          if (wall === 'z0' || wall === 'z1') {
            x = rr(this.rng, rx0 - w0[0], rx1 - w0[3]);
            z = wall === 'z0' ? rz0 + gap - w0[2] : rz1 - gap - w0[5];
          } else {
            z = rr(this.rng, rz0 - w0[2], rz1 - w0[5]);
            x = wall === 'x0' ? rx0 + gap - w0[0] : rx1 - gap - w0[3];
          }
        } else {
          // face: turned roughly towards the viewer (± that much), e.g. someone showing what they hold
          rot = opt.face != null ? Math.PI / 4 + rr(this.rng, -opt.face, opt.face)
            : Math.floor(this.rng() * 4) * Math.PI / 2 + (opt.jitter ? rr(this.rng, -opt.jitter, opt.jitter) : 0);
          const w0 = xformBox(lb, 0, 0, 0, rot);
          x = rr(this.rng, rx0 - w0[0], rx1 - w0[3]);
          z = rr(this.rng, rz0 - w0[2], rz1 - w0[5]);
        }
        if (!(x === x) || !(z === z)) continue;
        const wb = xformBox(lb, x, y, z, rot);
        if (wb[0] < rx0 - 0.5 || wb[3] > rx1 + 0.5 || wb[2] < rz0 - 0.5 || wb[5] > rz1 + 0.5) continue;
        if (this.solids.hits(wb, 0.3)) continue;
        const pb = projBox(new THREE.Box3(new V3(wb[0], wb[1], wb[2]), new V3(wb[3], wb[4], wb[5])));
        if (!this.inPic(pb, -15)) continue;
        ok = { x, z, rot };
      }
      if (!ok) { fails++; continue; }
      fails = 0;
      this.putBuilt(b, info, ok.x, y, ok.z, ok.rot, { kind: opt.kind || name }, name);
      counts.set(name, (counts.get(name) || 0) + 1);
      all.set(name, (all.get(name) || 0) + 1);
      placed++;
    }
    return placed;
  }

  // Puts small things on every surface of the given kinds: about one per `per` cm2,
  // at least min and at most max per surface, no repeats on the same surface.
  // avoid: picture boxes to keep clear (so nothing new hides an object to find).
  decorate(kinds, names, { per = 1500, min = 1, max = 6, avoid = null, maxTries = 12 } = {}) {
    this.placePeople();
    const tops = this.tops.filter((t) => kinds.includes(t.kind));
    let placed = 0;
    for (const t of tops) {
      const n = Math.max(min, Math.min(max, Math.round(t.area / per)));
      const used = new Set();
      for (let i = 0; i < n; i++) {
        let name = names[Math.floor(this.rng() * names.length)];
        for (let k = 0; k < 4 && used.has(name); k++) name = names[Math.floor(this.rng() * names.length)];
        used.add(name);
        if (this.drop(name, [t], { maxTries, avoid })) placed++;
      }
    }
    return placed;
  }

  // Scatter decoy clutter on surfaces.
  scatter(names, count, { kinds = null, floorOnly = false, floorW = 1, maxTries = 30 } = {}) {
    this.placePeople();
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
  // scale: the object's size (things to find come in sizes); a slot may also tilt the object
  // (hanging from a hook) and give its own size.
  findSpot(b, tops, { maxTries = 30, margin = 12, slot = null, rotAny = true, face = false, avoid = null, scale = 1 } = {}) {
    const sc = slot?.s || scale;
    const local = bake(b.parts, slot?.tilt ? tiltM(slot.tilt, 1) : new M4()).box;
    const lb = [local.min.x, local.min.y, local.min.z, local.max.x, local.max.y, local.max.z];
    const lift = Math.max(0, -lb[1]) * sc; // a model dipping below its base is raised to sit on the surface
    for (let t = 0; t < maxTries; t++) {
      let x, y, z, rot, top = null;
      if (slot?.exact) {
        x = slot.x; y = slot.y; z = slot.z; rot = slot.rot;
      } else if (slot) {
        x = slot.x + rr(this.rng, -3, 3); y = slot.y; z = slot.z + rr(this.rng, -2, 2); rot = slot.rot + rr(this.rng, -0.12, 0.12);
      } else {
        top = this.pickTop(tops);
        const narrow = Math.min(top.x1 - top.x0, top.z1 - top.z0) < 45; // shelf gaps: keep square to fit
        rot = face ? Math.PI / 4 + rr(this.rng, -0.7, 0.7)
          : narrow ? Math.floor(this.rng() * 4) * Math.PI / 2 + rr(this.rng, -0.15, 0.15)
            : rotAny ? this.rng() * Math.PI * 2 : 0;
        x = rr(this.rng, top.x0, top.x1); z = rr(this.rng, top.z0, top.z1); y = top.y + lift;
      }
      const wb = xformBox(lb, x, y, z, rot, sc);
      if (top && (wb[0] < top.x0 - 1 || wb[3] > top.x1 + 1 || wb[2] < top.z0 - 1 || wb[5] > top.z1 + 1)) continue;
      if (!slot?.exact && this.solids.hits(wb, 0.05)) continue; // a hand spot sits inside its critter's own space
      const pb = projBox(new THREE.Box3(new V3(wb[0], wb[1], wb[2]), new V3(wb[3], wb[4], wb[5])));
      if (!this.insidePic(pb, margin)) continue;
      if (avoid && avoid.some((o) => o[0] < pb[2] + 2 && o[2] > pb[0] - 2 && o[1] < pb[3] + 2 && o[3] > pb[1] - 2)) continue;
      return { x, y, z, rot, s: sc, tilt: slot?.tilt, wb, pb, on: top ? top.kind : slot?.exact ? slot.kindName || 'hand' : 'slot', topId: top ? top.id : -1 };
    }
    return null;
  }

  drop(name, tops, opts = {}) {
    this.placePeople();
    if (!tops.length) return null;
    const [b, info] = buildModel(name, this.rng, {});
    const spot = this.findSpot(b, tops, { ...opts, face: !!info.face });
    if (!spot) return null;
    const r = this.putBuilt(b, { ...info, solids: null }, spot.x, spot.y, spot.z, spot.rot, { noTops: true }, name);
    if (r) r.spot = spot;
    return r;
  }

  // Turns the merged scenery into meshes.
  flush() {
    this.placePeople();
    const gen = this.flushes || 0;
    for (const [key, buf] of this.chunks) {
      if (!buf.n) continue;
      const mesh = new THREE.Mesh(buf.geometry(), this.gl.colMat);
      mesh.matrixAutoUpdate = false;
      this.gl.scene.add(mesh);
      this.meshes.push(mesh);
      this.chunkMesh.set(gen + ':' + key, mesh);
    }
    this.chunks.clear();
    this.flushes = gen + 1;
  }
  // A target mesh (ids from base) for baked geometry.
  targetMesh(baked, base) {
    const g = new THREE.BufferGeometry();
    g.setIndex(new THREE.BufferAttribute(baked.idx, 1));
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
    return mesh;
  }

  // Hides perType of each target type. prefs[type] = {kinds: {kind: weight}, slot: 'name', slotChance}.
  // perType: one number for all, or {type: n}.
  placeTargets(types, perType, prefs = {}, minVis = 0.5) {
    this.placePeople();
    const want = (t) => (typeof perType === 'number' ? perType : perType[t]);
    const total = types.reduce((n, t) => n + want(t), 0);
    const freeIdx = Array.from({ length: total }, (_, i) => total - 1 - i);
    const pending = [];
    for (let i = 0; i < Math.max(...types.map(want)); i++) for (const t of types) if (i < want(t)) pending.push(t);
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
        if (r.alone >= 30 && r.seen / r.alone >= (c.slot?.exact && c.slot.kindName === 'hand' ? Math.max(vis, 0.6) : vis)) {
          accepted.push(c);
          if (c.slot) c.slot.used = true;
        } else {
          this.gl.scene.remove(c.mesh);
          c.mesh.geometry.dispose();
          this.solids.remove(c.wb);
          if (c.slot) { slotsUsed.delete(c.slot); if (c.slot.res) this.solids.add(c.slot.res); if (c.slot.exact) c.slot.bad = true; }
          freeIdx.push(c.idx);
          pending.push(c.type);
        }
      });
    }
    accepted.sort((a, b) => a.idx - b.idx);
    this.targets = accepted.map((c, i) => {
      const p = this.pic;
      return {
        id: i, type: c.type, mesh: c.mesh, found: false, base: c.base, pbAbs: c.pb, on: c.on, src: c.src,
        box: [c.pb[0] - p.u0, c.pb[1] - p.v0, c.pb[2] - p.u0, c.pb[3] - p.v0],
      };
    });
    return this.targets;
  }

  makeCandidate(type, pref, accepted, cands, slotsUsed, freeIdx) {
    const [b] = buildModel(type, this.rng, {});
    // size: pref.scale = [min, max] (mostly near 1); big ones (over pref.big.at) go where
    // big things go (pref.big.kinds), e.g. a giant teddy on the floor
    let scale = 1;
    if (pref.scale) { const k = this.rng(); scale = k < 0.55 ? rr(this.rng, Math.max(pref.scale[0], 0.85), Math.min(pref.scale[1], 1.15)) : rr(this.rng, pref.scale[0], pref.scale[1]); }
    const big = pref.big && scale > pref.big.at;
    if (big) pref = { ...pref, kinds: pref.big.kinds, slots: [] };
    let tops = this.tops;
    if (pref.kinds) {
      // caps: at most that many of this type on surfaces of one kind (so no shelf full of pens)
      const used = {};
      for (const c of [...accepted, ...cands]) if (c.type === type) used[c.on] = (used[c.on] || 0) + 1;
      const capOf = (k) => pref.caps?.[k] ?? pref.caps?.['*'] ?? Infinity;
      // and at most a few things to find on any one surface, whatever their type
      // and never two of the same type on one surface (two sets of keys on one car looks
      // planted, not lost)
      const onTop = {}, sameTop = new Set();
      for (const c of [...accepted, ...cands]) if (c.topId >= 0) { onTop[c.topId] = (onTop[c.topId] || 0) + 1; if (c.type === type && !this.tops[c.topId]?.floor) sameTop.add(c.topId); }
      const topCap = (t) => t.cap ?? Math.max(1, Math.min(3, Math.round(t.area / 2500)));
      tops = this.tops.map((t) => ({ ...t, w: (used[t.kind] || 0) >= capOf(t.kind) || (onTop[t.id] || 0) >= topCap(t) || sameTop.has(t.id) ? 0 : t.w * (pref.kinds[t.kind] ?? pref.kinds['*'] ?? 0) })).filter((t) => t.w > 0);
    }
    const slotList = pref.slots || (pref.slot ? [{ name: pref.slot, chance: pref.slotChance ?? 0.6 }] : []);
    for (let attempt = 0; attempt < 10; attempt++) {
      let slot = null;
      for (const sd of slotList) {
        if (this.rng() >= sd.chance) continue;
        const free = (this.slots[sd.name] || []).filter((s) => !slotsUsed.has(s) && !s.bad);
        if (free.length) { slot = free[Math.floor(this.rng() * free.length)]; break; }
      }
      if (!slot && !tops.length) return null;
      if (slot?.res) this.solids.remove(slot.res);
      const spot = this.findSpot(b, tops, { maxTries: slot?.exact ? 1 : 20, margin: 20, slot, scale });
      // a hand spot that does not work now never will: stop trying it
      if (!spot) { if (slot?.res) this.solids.add(slot.res); if (slot?.exact) slot.bad = true; continue; }
      const pad = 3;
      const clash = (o) => o.pb[0] < spot.pb[2] + pad && o.pb[2] > spot.pb[0] - pad && o.pb[1] < spot.pb[3] + pad && o.pb[3] > spot.pb[1] - pad;
      if (accepted.some(clash) || cands.some(clash)) { if (slot?.res) this.solids.add(slot.res); if (slot?.exact) slot.bad = true; continue; }
      const idx = freeIdx.pop();
      if (idx === undefined) { if (slot?.res) this.solids.add(slot.res); return null; }
      const base = TARGET_BASE + idx * 64;
      const W = new M4().compose(new V3(spot.x, spot.y, spot.z), qY(spot.rot), new V3(1, 1, 1)).multiply(tiltM(spot.tilt, spot.s));
      const baked = bake(b.parts, W);
      const g = new THREE.BufferGeometry();
      g.setIndex(new THREE.BufferAttribute(baked.idx, 1));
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
      return { type, idx, base, mesh, pb: spot.pb, wb: spot.wb, slot, on: spot.on, topId: spot.topId, src: { ...b.src, M: W } };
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
  g.setIndex(new THREE.BufferAttribute(baked.idx, 1));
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
