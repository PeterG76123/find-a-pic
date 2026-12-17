// Fixed layouts: a level or zoom stage saved as the list of everything in it, so every player
// sees the same picture and the level editor can move, add and remove things.
//
// A layout is JSON:
//   { fmt: 1, id, v (level version), seed, meta: {pic, W, H, sky, zMax, inkK, globeR, home},
//     items:   [{n: model, s: colour seed, o?: options, m: [12 numbers: 3x3 + position]}
//               | {raw: [[geometry key, m, colour, group?, glow?], ...]}],   (hand-built pieces)
//     targets: [{n: type, s, o?, m, on}],
//     geos:    {'@key': {p, n, i}} (geometry data for raw pieces, base64) }
import { THREE, projBox, TARGET_BASE } from './gl.js';
import { B, MODELS, mulberry32, geomByKey } from './kit.js';
import { World, bake, REC, recordPiece } from './world.js';

const M4 = THREE.Matrix4;
export const LAYOUT_FMT = 1;

export const m12ToM4 = (m) => new M4().set(m[0], m[3], m[6], m[9], m[1], m[4], m[7], m[10], m[2], m[5], m[8], m[11], 0, 0, 0, 1);
const b64 = (arr) => { const u = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = (str, T) => { const s = atob(str), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new T(u.buffer, 0, u.length / T.BYTES_PER_ELEMENT); };

// Geometry as compact data: shared corners merged, normals as bytes, small indices as shorts.
function packGeom(g) {
  const map = new Map(), pos = [], nor = [], idx = new Uint32Array(g.idx.length), remap = new Int32Array(g.n);
  for (let i = 0; i < g.n; i++) {
    const p = [g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]], n = [g.nor[i * 3], g.nor[i * 3 + 1], g.nor[i * 3 + 2]].map((v) => Math.max(-127, Math.min(127, Math.round(v * 127))));
    const key = p.map((v) => v.toFixed(4)).join(',') + '|' + n.join(',');
    let j = map.get(key);
    if (j === undefined) { j = pos.length / 3; map.set(key, j); pos.push(...p); nor.push(...n); }
    remap[i] = j;
  }
  for (let i = 0; i < g.idx.length; i++) idx[i] = remap[g.idx[i]];
  const small = pos.length / 3 < 65536;
  return { p: b64(new Float32Array(pos)), n: b64(new Int8Array(nor)), i: b64(small ? new Uint16Array(idx) : idx), s: small ? 1 : 0 };
}
function unpackGeom(d) {
  const pos = unb64(d.p, Float32Array), n8 = unb64(d.n, Int8Array), nor = new Float32Array(n8.length);
  for (let i = 0; i < n8.length; i++) nor[i] = n8[i] / 127;
  const idx = d.s ? Uint32Array.from(unb64(d.i, Uint16Array)) : unb64(d.i, Uint32Array);
  return { pos, nor, idx, n: pos.length / 3 };
}
// Builds level lv from seed while writing down every piece: returns {layout, scene}.
export function recordLevel(gl, lv, seed) {
  REC.on = true; REC.items = []; REC.geos = new Map();
  let scene;
  try { scene = lv.build(gl, seed); } finally { REC.on = false; }
  const geos = {};
  for (const [k, g] of REC.geos) geos[k] = packGeom(g);
  const meta = { pic: scene.pic, W: scene.W, H: scene.H, sky: scene.sky ?? null, zMax: scene.zMax ?? null, inkK: scene.inkK ?? null, globeR: scene.globeR ?? null, home: scene.home ?? null };
  const layout = {
    fmt: LAYOUT_FMT, id: lv.id, v: lv.version, seed, meta, items: REC.items,
    targets: scene.targets.map((t) => ({ ...recordPiece(t.src), on: t.on || '' })), geos,
  };
  REC.items = []; REC.geos = new Map();
  return { layout, scene };
}

// Rebuilds one named piece (model + seed + options) under matrix M.
export function buildPiece(it, M = m12ToM4(it.m)) {
  const fn = MODELS[it.n];
  if (!fn) return null;
  const b = new B();
  fn(b, mulberry32(it.s), it.o ? JSON.parse(JSON.stringify(it.o)) : {});
  return bake(b.parts, M);
}

// The scene a layout describes (the same shape of scene a level's build returns).
export function replayLayout(gl, L) {
  const w = new World(gl, 1, L.meta.pic);
  const geo = new Map();
  for (const [k, d] of Object.entries(L.geos || {})) geo.set(k, unpackGeom(d));
  const missing = new Set();
  L.items.forEach((it, i) => { if (it) appendItem(w, it, i, geo, missing); });
  w.flush();
  // (the editor leaves null where something was deleted)
  let k = 0;
  L.targets.forEach((t, li) => { if (t && addTarget(w, t, k, li)) k++; });
  if (missing.size) console.warn('layout ' + L.id + ': missing models ' + [...missing].join(', '));
  const m = L.meta;
  return { world: w, pic: m.pic, W: m.W, H: m.H, targets: w.targets, sky: m.sky ?? undefined, zMax: m.zMax ?? undefined, inkK: m.inkK ?? undefined, globeR: m.globeR ?? undefined, home: m.home ?? undefined, layout: L, layoutGeo: geo };
}
// Adds layout item it (number i) to world w.
export function appendItem(w, it, i, geo = new Map(), missing = new Set()) {
  if (it.raw) {
    const parts = [];
    for (const q of it.raw) {
      const g = q[0][0] === '@' ? geo.get(q[0]) : geomByKey(q[0]);
      if (!g) continue;
      const c = q[2];
      parts.push({ g, m: m12ToM4(q[1]), c: [(c >> 16) & 255, (c >> 8) & 255, c & 255], grp: q[3] >= 0 ? q[3] : undefined, glow: q[4] ? true : undefined });
    }
    if (!parts.length) return;
    w.append(bake(parts, it.mx ? m12ToM4(it.mx) : new M4()), { li: i }); // (mx: moved in the editor)
    return;
  }
  const baked = buildPiece(it);
  if (!baked) { missing.add(it.n); return; }
  w.append(baked, { li: i });
}
// The parts of a layout item baked under matrix M (named models and hand-built pieces).
export function bakeItem(it, geo, M = null) {
  if (!it.raw) return buildPiece(it, M || m12ToM4(it.m));
  const parts = [];
  for (const q of it.raw) {
    const g = q[0][0] === '@' ? geo.get(q[0]) : geomByKey(q[0]);
    if (!g) continue;
    const c = q[2];
    parts.push({ g, m: m12ToM4(q[1]), c: [(c >> 16) & 255, (c >> 8) & 255, c & 255], grp: q[3] >= 0 ? q[3] : undefined, glow: q[4] ? true : undefined });
  }
  return parts.length ? bake(parts, M || (it.mx ? m12ToM4(it.mx) : new M4())) : null;
}
// Adds target t as the i-th thing to find (li: its number in the layout).
export function addTarget(w, t, i, li = i) {
  const baked = buildPiece(t);
  if (!baked) return null;
  const base = TARGET_BASE + i * 64, pb = projBox(baked.box), p = w.pic;
  const mesh = w.targetMesh(baked, base);
  const tg = { id: i, type: t.n, mesh, found: false, base, pbAbs: pb, on: t.on, li, box: [pb[0] - p.u0, pb[1] - p.v0, pb[2] - p.u0, pb[3] - p.v0] };
  w.targets[i] = tg;
  return tg;
}
