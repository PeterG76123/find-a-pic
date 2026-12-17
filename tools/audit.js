// Overlap audit (a developer tool, not part of the game). In the browser console on the
// dev server:
//   const { audit } = await import('/tools/audit.js'); audit(fap, ['school'], [1, 42, 7])
// Builds each level with each seed and lists models that sit inside other models: a child
// standing in a slide, a plant growing through a desk, a chair half inside a wall.
// Things that are meant to overlap (someone sitting on a chair, a chair tucked under a
// table, a rug under furniture, a picture on a wall) are left out.

const CHAR = /critter|kid|elf|santa|nurse|doctor|surgeon|guard|cleaner|pram|trolleyFamily|dog|skipping|snowball|ladderElf|patient|shopper|reindeer|ice ?skat/i;
const SEATED = /sit|santaSit|patient|seated|bed/i;
const SEAT = /chair|sofa|bench|stool|seat|swing|couch|bed|beanbag|picnic|lounge|seatingSet|sleigh|throne|bath|pool|cafe|table|desk|dinner|piano|drum|sandpit|wheelchair|pod/i;
const FLAT = /rug|mat|courtLines|hopscotch|floorFeet|spill|puddle|lines|carpet|runner|shadow|path|road|parking|zebra|tile|grass|pond|ice|snowPatch|floor|litter|leaf|crumbs|petals|confetti|paper|tinsel|needles|shavings|scrap/i;
const WALLY = /wall|window|poster|picture|frame|clock|shelfWall|hooks|board|sign|banner|map|calendar|certificate|art|mirror|tv|aircon|vent|light|lamp|switch|socket|dartboard|coat|hang|curtain|blind/i;
const TUCKS = /chair|stool|bin|bag|tower|pc|trolley|cart|box|basket|bucket|wheelchair/i;

function ov(a, b) {
  const dx = Math.min(a[3], b[3]) - Math.max(a[0], b[0]);
  const dy = Math.min(a[4], b[4]) - Math.max(a[1], b[1]);
  const dz = Math.min(a[5], b[5]) - Math.max(a[2], b[2]);
  if (dx <= 0 || dy <= 0 || dz <= 0) return null;
  return { d: Math.min(dx, dz), dy, vol: dx * dy * dz };
}
const vol = (b) => Math.max(1, (b[3] - b[0]) * (b[4] - b[1]) * (b[5] - b[2]));
// a character's body without arms and tails: the middle of its box
function core(b) {
  const sx = (b[3] - b[0]) * 0.22, sz = (b[5] - b[2]) * 0.22;
  return [b[0] + sx, b[1] + 2, b[2] + sz, b[3] - sx, b[4], b[5] - sz];
}

export function check(world) {
  const P = world.placed.filter((p) => !p.dropped && !FLAT.test(p.name) && p.box[4] - p.box[1] > 8);
  const out = [];
  for (let i = 0; i < P.length; i++) for (let j = 0; j < P.length; j++) {
    if (i === j) continue;
    const A = P[i], B = P[j];
    const aChar = CHAR.test(A.name), bChar = CHAR.test(B.name);
    if (!aChar && (j < i || bChar)) continue; // furniture pairs once; characters checked from their side
    if (B.noSolid && !bChar) continue;
    let hit = null;
    for (const aBox of aChar ? [core(A.box)] : A.sol) for (const s of (bChar ? [core(B.box)] : B.sol)) {
      if (hit) break;
      const o = ov(aBox, s);
      if (!o) continue;
      if (aChar) {
        if (o.d < 10) continue;
        if (SEATED.test(A.name) && SEAT.test(B.name)) continue;
        if (bChar && (SEATED.test(A.name) || SEATED.test(B.name)) && o.d < 25) continue;
      } else {
        if (o.d < 12 || o.dy < 12) continue;
        if (o.vol < 0.15 * Math.min(vol(aBox), vol(s))) continue;
        if ((WALLY.test(A.name) || WALLY.test(B.name)) && o.d < 25) continue;
        if ((TUCKS.test(A.name) && SEAT.test(B.name)) || (TUCKS.test(B.name) && SEAT.test(A.name))) continue;
      }
      hit = { a: A.name, b: B.name, at: [Math.round(A.x), Math.round(A.z)], bat: [Math.round(B.x), Math.round(B.z)], depth: Math.round(o.d), n: A.n };
    }
    if (hit) out.push(hit);
  }
  return out;
}

export function audit(fap, levels = fap.levels.map((l) => l.id), seeds = [1, 42, 7]) {
  const res = {};
  for (const id of levels) for (const seed of seeds) {
    fap.rebuild(seed, id);
    const found = check(fap.view.scene.world);
    for (const f of found) {
      const k = `${id}: ${f.a} in ${f.b}`;
      (res[k] ||= { n: 0, eg: [] }).n++;
      if (res[k].eg.length < 2) res[k].eg.push(`seed ${seed} at ${f.at} / ${f.bat} depth ${f.depth}`);
    }
  }
  return res;
}

// Things standing in mid-air: a model whose bottom is above the ground with nothing under it
// (no floor, table or shelf top within a few cm). Wall-mounted things are left out.
const HUNG = /wall|window|poster|picture|frame|clock|shelfWall|hooks|board|sign|banner|map|calendar|certificate|art|mirror|aircon|vent|light|lamp|garland|bunting|lights|tinsel|wreath|stocking|curtain|blind|mobile|balloon|flag|hang|kidsArt|dartboard|speaker|tv|cctv|fan|roof|awning|bird|star|snowflake|cloud|plane|kite|bubble|heli/i;
export function floating(world) {
  const P = world.placed, out = [];
  for (const A of P) {
    if (A.dropped || !A.name || HUNG.test(A.name) || A.box[1] < 3) continue;
    const y = A.box[1], cx0 = A.box[0], cx1 = A.box[3], cz0 = A.box[2], cz1 = A.box[5];
    const under = P.some((B) => B !== A && B.box[4] >= y - 6 && B.box[4] <= y + 4 && B.box[0] < cx1 && B.box[3] > cx0 && B.box[2] < cz1 && B.box[5] > cz0);
    if (!under) out.push({ a: A.name, at: [Math.round(A.x), Math.round(A.y), Math.round(A.z)] });
  }
  return out;
}
export function auditFloat(fap, levels = fap.levels.map((l) => l.id), seeds = [1, 42, 7]) {
  const res = {};
  for (const id of levels) for (const seed of seeds) {
    fap.rebuild(seed, id);
    for (const f of floating(fap.view.scene.world)) { const k = `${id}: ${f.a}`; (res[k] ||= { n: 0, eg: [] }).n++; if (res[k].eg.length < 2) res[k].eg.push(`seed ${seed} at ${f.at}`); }
  }
  return res;
}

// Zoom journey: builds every stage that is made on a few seeds and checks that all its things
// to find are placed and that each one shows some pixels when the camera is put on it.
// Usage (browser console): A.auditZoom(fap), or A.auditZoom(fap, [1, 2], ['zoom-city'])
export function auditZoom(fap, seeds = [1, 42, 7], ids = null) {
  const v = fap.view, out = [];
  fap.zoom.all.filter((st) => !ids || ids.includes(st.id)).forEach((st) => {
    for (const seed of seeds) {
      const ms = fap.zoom.buildDef(st, seed);
      const sc = v.scene;
      let hidden = 0;
      for (const t of sc.targets) {
        const sz = Math.max(t.box[2] - t.box[0], t.box[3] - t.box[1]);
        v.z = Math.min(v.zMax, 120 / sz); v.cx = (t.box[0] + t.box[2]) / 2; v.cy = (t.box[1] + t.box[3]) / 2;
        v.render();
        const [sx, sy] = v.toScreen(v.cx, v.cy);
        if (!v.gl.pick(sx * v.dpr, sy * v.dpr, 70 * v.dpr, (id) => id >= t.base && id < t.base + 64)) hidden++;
      }
      const need = st.targets.reduce((n, t) => n + (typeof st.perType === 'number' ? st.perType : st.perType[t]), 0);
      out.push(`${st.id} seed ${seed}: ${sc.targets.length}/${need} placed, ${hidden} not visible, built in ${ms} ms`);
    }
  });
  v.fit();
  return out.join('\n');
}
