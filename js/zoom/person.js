// Zoom journey stage: Person. The family member from the picnic rug, up close: one giant
// cute critter lying back in the sun on a gingham rug, filling the picture, with the picnic
// round them and the grass beyond. Sections: the head, each arm and paw, the tummy in its
// printed t-shirt, each leg and foot, the two halves of the rug, the grass above and below.
// The sticking plaster on one knee is where the next stage (the cells) is.
import { THREE, projU, projV } from '../gl.js';
import { B, C, MODELS, mulberry32, rr, pick, tint } from '../kit.js';
import { Stage, PW, PH, PIC, VIEW, YV, atUVy, T, S1 } from '../zoom-core.js';
import { lyingCritter, personPlan } from './kit-house.js';
import '../kit-decor.js';
import '../kit-shop.js';
import '../kit-school.js';
import '../kit.js';

const V3 = THREE.Vector3, M4 = THREE.Matrix4;
const P = Math.PI, TAU = P * 2;
const SETS = [['pe_ant', 20], ['pe_ladybird', 20], ['pe_bee', 20], ['pe_butterfly', 20], ['pe_caterpillar', 20], ['pe_flea', 15], ['pe_sticker', 12], ['pe_marble', 10]];
const TYPES = SETS.map((s) => s[0]);
const K = 5.1; // the critter's units -> picture units
// the critter's frame on the ground: x to the right of the picture, z towards the viewer
const FX = new V3(1, 0, -1).normalize(), FZ = new V3(1, 0, 1).normalize();

export const STAGE = {
  id: 'zoom-person', version: 2, bestFrom: 1, name: 'Person', short: 'Person',
  blurb: 'One of the family, up close, dozing on a picnic rug: ants on the sandwiches, bees in the daisies and a plaster on one knee.',
  targets: TYPES, perType: Object.fromEntries(SETS), active: 3, stars: [25 * 60, 45 * 60], sky: 0x8fcf6a,
  build, title: (seed) => personPlan(seed).name,
};

function build(gl, seed) {
  const st = new Stage(gl, (seed ^ 0x9e250) >>> 0);
  const w = st.w, lay = mulberry32((seed ^ 0x5e750) >>> 0);
  const plan = personPlan(seed);
  const O = atUVy(0, 33 * K, 0); // the critter's pelvis, on the ground
  const frame = new M4().makeBasis(FX, YV, FZ).setPosition(O);
  const toWorld = (x, y, z) => O.clone().addScaledVector(FX, x).addScaledVector(YV, y).addScaledVector(FZ, z);

  // ------------------------------------------------------------ grass, the rug and the critter
  const RUG = { a: 0.1, w: 640, d: 860, c: toWorld(0, 0, -40 * K * 0.18) };
  const RX = FX.clone().applyAxisAngle(YV, RUG.a), RZ = FZ.clone().applyAxisAngle(YV, RUG.a);
  const rugLocal = (p) => { const d = p.clone().sub(RUG.c); return [d.dot(RX), d.dot(RZ)]; };
  const onRug = (p, m = 0) => { const [x, z] = rugLocal(p); return Math.abs(x) < RUG.w / 2 - m && Math.abs(z) < RUG.d / 2 - m; };
  {
    const b = new B();
    // the lawn: big tiles in two greens
    for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) {
      const p = O.clone().addScaledVector(FX, i * 130).addScaledVector(FZ, j * 130);
      b.push(new M4().makeBasis(FX, YV, FZ).setPosition(p));
      b.box(-65, -3, -65, 65, -0.6, 65, (i + j) % 2 ? '#7ccb5e' : '#86d266');
      b.pop();
    }
    // the gingham rug with a fringe
    b.push(new M4().makeBasis(RX, YV, RZ).setPosition(RUG.c));
    const n = 6, m = 8, sq = RUG.w / n, sz = RUG.d / m;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) b.box(-RUG.w / 2 + i * sq, -0.6, -RUG.d / 2 + j * sz, -RUG.w / 2 + (i + 1) * sq, 0, -RUG.d / 2 + (j + 1) * sz, (i + j) % 2 ? C.white : (i % 2 && j % 2 ? '#c8423c' : C.red));
    for (const s of [-1, 1]) for (let x = -RUG.w / 2 + 6; x < RUG.w / 2; x += 12) b.box(x - 2, -0.6, s * RUG.d / 2, x + 2, -0.2, s * (RUG.d / 2 + 16), C.white);
    b.pop();
    st.raw(b);
  }
  // the critter itself (and its body parts, for putting things on)
  const parts = (() => {
    const b = new B();
    b.push(frame.clone().multiply(S1(K)));
    const list = lyingCritter(b, plan, true);
    b.pop();
    st.raw(b);
    return list.map((p) => ({ ...p, inv: p.M.clone().invert(), nm: new THREE.Matrix3().getNormalMatrix(p.M) }));
  })();
  const part = Object.fromEntries(parts.map((p) => [p.name, p]));
  const buried = (q, self = null, k = 1) => parts.some((o) => o !== self && q.clone().applyMatrix4(o.inv).length() < k);
  // a visible spot on body part p (local dirs filtered by ok): {p, n}
  const onPart = (names, minDot = 0.3, ok = null) => {
    for (let t = 0; t < 40; t++) {
      const pt = part[pick(lay, names)];
      const u = rr(lay, -1, 1), a = lay() * TAU, s = Math.sqrt(1 - u * u), nl = new V3(s * Math.cos(a), u, s * Math.sin(a));
      if (ok && !ok(nl, pt.name)) continue;
      const q = nl.clone().applyMatrix4(pt.M), n = nl.clone().applyMatrix3(pt.nm).normalize();
      if (n.dot(VIEW) < minDot || q.y < 3) continue;
      if (buried(q.clone().addScaledVector(n, 1.5), pt)) continue;
      return { p: q, n, part: pt.name };
    }
    return null;
  };
  // standing on a surface at p with up n, front turned towards the viewer, size s
  const surfM = (p, n, s = 1, spin = 0) => {
    let z = VIEW.clone().addScaledVector(n, -VIEW.dot(n));
    if (z.lengthSq() < 1e-4) z = new V3().crossVectors(FX, n);
    z.normalize();
    const x = new V3().crossVectors(n, z);
    return new M4().makeBasis(x, n, z).setPosition(p).multiply(new M4().makeRotationY(spin)).multiply(S1(s));
  };
  // the head: keep things off the face
  const offFace = (nl, name) => name !== 'head' || nl.z < 0.35;
  // ... or on the parts of the face clear of the eyes, nose and mouth: forehead, outer cheeks, chin
  const faceOk = (nl, name) => name !== 'head' || nl.z < 0.35 || nl.y > 0.42 || Math.abs(nl.x) > 0.72 || nl.y < -0.62;

  // ------------------------------------------------------------ the plaster on the knee (the next stage)
  // the spot on the right leg that faces the viewer most squarely (and is not behind the foot)
  let kp = null, kn = null, best = -1;
  for (let i = 0; i < 400; i++) {
    const u = rr(lay, -0.2, 0.9), a = lay() * TAU, sq = Math.sqrt(1 - u * u), nl = new V3(sq * Math.cos(a), u, sq * Math.sin(a));
    if (nl.z < -0.3 || nl.z > 0.35) continue;
    const q = nl.clone().applyMatrix4(part.legR.M), n = nl.clone().applyMatrix3(part.legR.nm).normalize();
    if (buried(q.clone().addScaledVector(n, 2), part.legR) || n.dot(VIEW) <= best) continue;
    best = n.dot(VIEW); kp = q; kn = n;
  }
  st.put('pe_plaster', surfM(kp.clone().addScaledVector(kn, -0.4), kn, 1.7, 0.5), {}, { k: 0.5, noGo: false });

  // ------------------------------------------------------------ the picnic on the rug
  // big things: kept out of the way of the body; the space under each is noted
  const props = []; // {x, z (world), r}
  const groundAt = (u, v) => atUVy(u, v, 0);
  const freeGround = (p, r) => !buried(p.clone().add(new V3(0, 3, 0)), null, 1.12) && !props.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < o.r + r)
    && !parts.some((o) => { const q = p.clone().add(new V3(0, 6, 0)).applyMatrix4(o.inv); return q.length() < 1 + r / 60; });
  const prop = (name, o, r, s, where) => {
    for (let t = 0; t < 120; t++) {
      const u = rr(lay, where[0], where[1]), v = rr(lay, where[2], where[3]), p = groundAt(u, v);
      if (!onRug(p, r * 0.6) || !freeGround(p, r)) continue;
      const res = st.put(name, new M4().makeRotationY(lay() * TAU).setPosition(p).multiply(S1(s)), o, { solid: false, margin: 5 });
      if (res) { props.push({ x: p.x, z: p.z, r, name, p, s }); return props[props.length - 1]; }
    }
    return null;
  };
  prop('pe_basket', {}, 80, 1, [-400, -150, -300, -40]);
  const plates = [];
  for (const food of ['sandwich', 'cupcake', 'berries', 'donut', 'cheese', 'sandwich', 'berries', 'cupcake']) { const pl = prop('pe_plate', { food, k: K }, 34, 1, lay() < 0.5 ? [-410, -170, -200, 300] : [170, 410, -250, 300]); if (pl) plates.push(pl); }
  prop('milkCartonSmall', {}, 30, K, [150, 400, -280, 0]);
  prop('book', {}, 50, K, [-400, -160, 80, 300]);
  prop('sunglasses', {}, 40, K, [160, 400, 100, 300]);
  prop('pe_sunscreen', {}, 40, 1, [150, 400, -100, 250]);
  prop('pe_frisbee', {}, 36, 1, [-410, 410, -300, 300]);
  prop('apple', {}, 28, K, [-410, 410, -300, 300]);
  prop('banana', {}, 40, K, [-410, 410, -300, 300]);
  prop('lollipop', {}, 30, K, [-410, 410, -300, 300]);
  prop('pe_napkin', {}, 20, 1.4, [-410, 410, -300, 300]);
  prop('pe_napkin', {}, 20, 1.4, [-410, 410, -300, 300]);

  // ------------------------------------------------------------ sections and spots
  // body sections are their parts; the ground is cut into the rug's two halves and the
  // grass above and below the rug
  const SEC = {
    head: { parts: ['head'] }, armL: { parts: ['armL', 'pawL'] }, armR: { parts: ['armR', 'pawR'] }, tummy: { parts: ['tummy'] },
    legL: { parts: ['legL', 'footL'] }, legR: { parts: ['legR', 'footR'] },
    rugL: { rug: true, u: [-PW / 2 + 10, 0] }, rugR: { rug: true, u: [0, PW / 2 - 10] },
    grassTop: { grass: true, v: [-PH / 2 + 10, 0] }, grassBot: { grass: true, v: [0, PH / 2 - 10] },
    plates: { plates: true },
  };
  const groundSpot = (sec, r = 4) => {
    for (let t = 0; t < 60; t++) {
      const u = rr(lay, ...(sec.u || [-PW / 2 + 10, PW / 2 - 10])), v = rr(lay, ...(sec.v || [-PH / 2 + 10, PH / 2 - 10]));
      const p = groundAt(u, v);
      if (sec.rug && !onRug(p, 6)) continue;
      if (sec.grass && onRug(p, -8)) continue;
      if (!freeGround(p, r)) continue;
      return { p, n: YV.clone() };
    }
    return null;
  };
  const plateSpot = () => {
    if (!plates.length) return null;
    const pl = pick(lay, plates), a = lay() * TAU, r = rr(lay, 21, 27);
    return { p: new V3(pl.x + Math.cos(a) * r, pl.p.y + 2.8, pl.z + Math.sin(a) * r), n: YV.clone() };
  };
  const spotIn = (name, minDot = 0.3) => {
    const sec = SEC[name];
    if (sec.parts) return onPart(sec.parts, minDot, offFace);
    if (sec.plates) return plateSpot();
    return groundSpot(sec);
  };

  // ------------------------------------------------------------ the scenery round the edges and on the rug
  let avoid = null;
  const sc = (name, s, where, o = {}, n = 1, opt = {}) => {
    let k2 = 0;
    for (let t = 0; t < n * 4 && k2 < n; t++) {
      const sp = typeof where === 'function' ? where() : spotIn(where, opt.minDot ?? 0.25);
      if (!sp) continue;
      if (st.put(name, surfM(sp.p, sp.n, s * rr(lay, 0.8, 1.2), lay() * TAU), o, { k: 0.5, margin: 3, avoid, ...opt })) k2++;
    }
    return k2;
  };
  const fill = (pass) => {
    const f = pass ? 0.6 : 1;
    // the grass: blades, flowers, clover, pebbles, leaves
    for (const g of ['grassTop', 'grassBot']) {
      sc('pe_grass', 1.4, g, { n: 20 }, 1600 * f);
      sc('pe_daisy', 1.5, g, {}, 150 * f);
      sc('pe_clover', 1.5, g, {}, 280 * f);
      sc('pe_buttercup', 1.5, g, {}, 120 * f);
      sc('pe_dandelion', 1.4, g, {}, 18 * f);
      sc('pe_wildflower', 1.4, g, {}, 170 * f);
      sc('pe_pebble', 1.4, g, {}, 60 * f);
      sc('pe_leaf', 1.6, g, {}, 50 * f);
      sc('pe_twig', 1.6, g, {}, 18 * f);
      sc('pe_acorn', 1.5, g, {}, 18 * f);
      sc('pe_mushroom', 1.4, g, {}, 10 * f);
    }
    // the rug: crumbs, petals, seeds, sprinkles, wrappers, bottle caps, raisins, coins
    for (const r of ['rugL', 'rugR']) {
      sc('pe_crumbs', 1.6, r, {}, 30 * f);
      sc('pe_petal', 1.6, r, {}, 30 * f);
      sc('pe_seed', 1.8, r, {}, 20 * f);
      sc('pe_sprinkles', 1.6, r, {}, 14 * f);
      sc('pe_grass', 0.8, r, { n: 3 }, 40 * f);
      sc('pe_leaf', 1.3, r, {}, 20 * f);
      sc('pe_wrapper', 1.5, r, {}, 10 * f);
      sc('pe_bottleCap', 1.5, r, {}, 10 * f);
      sc('pe_raisin', 1.6, r, {}, 10 * f);
      sc('pe_coin', 1.5, r, {}, 6 * f);
      sc('pe_thread', 1.5, r, {}, 10 * f);
      sc('pe_daisy', 1.2, r, {}, 10 * f);
      sc('pe_cup', 1, r, {}, 4 * f);
      sc('pe_wildflower', 1.1, r, {}, 6 * f);
      sc('pe_patchBadge', 1.4, r, {}, 3 * f);
      sc('pe_button', 1.4, r, {}, 5 * f);
      sc('pe_core', 1.2, r, {}, 3 * f);
      sc('pe_crust', 1.3, r, {}, 8 * f);
      sc('pe_peel', 1.2, r, {}, 5 * f);
      sc('pe_napkin', 0.7, r, {}, 4 * f);
      sc('pe_doodle', 1.6, r, {}, 4 * f);
    }
    // the plates' rims
    sc('pe_crumbs', 1.1, plateSpot, {}, 40 * f); sc('pe_sprinkles', 1, plateSpot, {}, 20 * f); sc('pe_seed', 1.2, plateSpot, {}, 20 * f);
    // on the critter: crumbs on the tummy, petals and grass bits, fur tufts, juice drops
    sc('pe_crumbs', 1.3, () => onPart(['tummy'], 0.35), {}, 8 * f);
    sc('pe_sprinkles', 1.2, () => onPart(['tummy', 'armL', 'armR'], 0.35), {}, 5 * f);
    sc('pe_petal', 1.4, () => onPart(['tummy', 'legL', 'legR', 'head'], 0.35, faceOk), {}, 14 * f);
    sc('pe_grass', 0.6, () => onPart(['legL', 'legR', 'footL', 'footR', 'armL', 'armR'], 0.35), { n: 3 }, 10 * f);
    sc('pe_daisy', 1.1, () => onPart(['tummy', 'head'], 0.4, offFace), {}, 6 * f);
    // fine detail all over the body: doodles, freckles, fur patches, buttons, badges, mends
    const paw = plan.sp === 'panda' ? C.ink : plan.fur, ft = (c) => tint(c, c === C.ink ? 0.25 : -0.1);
    const lt = (c) => tint(c, c === C.ink ? 0.4 : 0.2);
    sc('pe_doodle', 1.3, () => onPart(['pawL', 'pawR', 'footL', 'footR'], 0.4), {}, 18 * f);
    sc('pe_doodle', 1.2, () => onPart(['legL', 'legR', 'armL', 'armR', 'tummy'], 0.45), {}, 18 * f);
    const pale = [C.white, C.cream, C.greyL].includes(plan.fur);
    sc('pe_freckles', 1.4, () => onPart(['head'], 0.35, faceOk), { col: pale ? '#f2b3ac' : tint(plan.fur, 0.3) }, 12 * f);
    sc('pe_freckles', 1.2, () => onPart(['pawL', 'pawR', 'footL', 'footR'], 0.35), { col: ft(paw) }, 18 * f);
    if (!pale && plan.sp !== 'panda') sc('pe_furPatch', 1.6, () => onPart(['head'], 0.35, faceOk), { col: ft(plan.fur) }, 16 * f);
    sc('pe_furPatch', 1.4, () => onPart(['pawL', 'pawR', 'footL', 'footR'], 0.35), { col: lt(paw) }, 18 * f);
    sc('pe_button', 1.1, () => onPart(['tummy', 'legL', 'legR'], 0.45), {}, 14 * f);
    sc('pe_patchBadge', 1.3, () => onPart(['tummy', 'armL', 'armR', 'legL', 'legR'], 0.45), {}, 16 * f);
    sc('pe_stitches', 1.3, () => onPart(['tummy', 'legL', 'legR', 'armL', 'armR'], 0.4), {}, 24 * f);
    sc('pe_leaf', 1, () => onPart(['tummy', 'legL', 'legR', 'head'], 0.4, faceOk), {}, 10 * f);
    sc('pe_petal', 1.3, () => onPart(['head', 'pawL', 'pawR', 'footL', 'footR'], 0.4, faceOk), {}, 16 * f);
    sc('pe_grass', 0.5, () => onPart(['head', 'tummy'], 0.4, faceOk), { n: 2 }, 10 * f);
    sc('pe_crust', 0.6, () => onPart(['tummy'], 0.45), {}, 3 * f);
  };
  fill(0);

  // ------------------------------------------------------------ the things to find
  // each type goes round the sections it suits, in turn
  const WHERE = {
    pe_ant: ['rugL', 'plates', 'rugR', 'grassTop', 'tummy', 'plates', 'armL', 'grassBot', 'armR', 'rugL', 'plates', 'rugR'],
    pe_ladybird: ['grassTop', 'armL', 'legL', 'rugR', 'head', 'grassBot', 'tummy', 'armR', 'legR', 'rugL'],
    pe_bee: ['grassTop', 'plates', 'grassBot', 'head', 'rugL', 'tummy', 'rugR', 'plates'],
    pe_butterfly: ['head', 'grassTop', 'tummy', 'rugL', 'legL', 'armR', 'grassBot', 'rugR', 'armL', 'legR'],
    pe_caterpillar: ['grassBot', 'rugL', 'legL', 'grassTop', 'plates', 'rugR', 'armL', 'legR', 'tummy'],
    pe_flea: ['head', 'legL', 'armL', 'head', 'legR', 'armR'],
    pe_sticker: ['tummy', 'armL', 'rugL', 'legR', 'armR', 'rugR', 'legL', 'tummy'],
    pe_marble: ['rugL', 'grassBot', 'rugR', 'grassTop'],
  };
  const turn = Object.fromEntries(TYPES.map((t) => [t, Math.floor(lay() * 10)]));
  const FUR_ONLY = { pe_flea: true };
  st.placeTargets(TYPES, STAGE.perType, (type) => {
    const list = WHERE[type], secName = list[turn[type]++ % list.length], sec = SEC[secName];
    let sp;
    if (FUR_ONLY[type]) {
      // fleas live in the fur: the head, the paws and the feet
      const names = { head: ['head'], legL: ['footL'], legR: ['footR'], armL: ['pawL'], armR: ['pawR'] }[secName];
      sp = onPart(names, 0.3, offFace);
    } else sp = secName === 'head' ? onPart(['head'], 0.3, faceOk) : spotIn(secName, 0.3);
    if (!sp) return null;
    const flying = (type === 'pe_bee' && lay() < 0.7) || (type === 'pe_butterfly' && lay() < 0.3);
    const p = flying ? sp.p.clone().addScaledVector(sp.n, rr(lay, 4, 12)) : sp.p;
    const n = flying ? YV.clone() : sp.n;
    const s = { pe_ant: 0.95, pe_ladybird: 1, pe_bee: 1, pe_butterfly: 0.95, pe_caterpillar: 0.9, pe_flea: 1.15, pe_sticker: 1, pe_marble: 1.3 }[type] * rr(lay, 0.9, 1.15);
    return { M: surfM(p, n, s, lay() * TAU), on: flying ? 'air' : secName, k: 0.55 };
    void sec;
  }, 0.5);

  // and more of everything round them, keeping them clear
  avoid = w.targets.map((t) => t.pbAbs);
  fill(1);

  // ------------------------------------------------------------ the dive: the plaster on the knee
  const hu = projU(kp.x, kp.y, kp.z) - PIC.u0, hv = projV(kp.x, kp.y, kp.z) - PIC.v0;
  return st.scene({ sky: STAGE.sky, globeR: 285, home: { u: hu, v: hv, r: 16 } });
}
void T; void MODELS; void C;
