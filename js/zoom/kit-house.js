// Models for two Zoom journey stages: House & yard (a family home, building-level units of
// 1 cm) and Person (one giant critter on a picnic rug, in the zoom stages' picture units).
// House models are prefixed ho_, Person models pe_.
import { THREE } from '../gl.js';
import { C, MODELS, def, pick, rr, tint, TARGET_INFO, mulberry32 } from '../kit.js';

const M4 = THREE.Matrix4;
const P = Math.PI, TAU = P * 2;
const BRIGHT = [C.red, C.orange, C.yellow, C.lime, C.green, C.teal, C.blue, C.purple, C.pink];

// ================================================================= the family member
// The critter on the picnic rug in the back yard is the one the Person stage shows up
// close, so both stages make it from the same plan: species, fur and clothes.
const SPECIES = ['cat', 'bear', 'bunny', 'dog', 'panda', 'fox', 'mouse', 'pig'];
const FUR = { cat: [C.orange, C.grey, C.cream], bear: [C.brown, C.tan, C.woodD], bunny: [C.white, C.cream, C.greyL], dog: [C.tan, C.brown, C.wood], panda: [C.white], fox: [C.orange], mouse: [C.grey, C.greyL], pig: [C.pink] };
const SHIRTS = [C.red, C.blue, C.teal, C.purple, C.yellow, C.green, C.sky, C.orange];
const SHORTS = [C.navy, C.blue, C.greyD, C.brown, C.slate];
const PRINTS = ['heart', 'star', 'rainbow', 'planet', 'flower', 'smile'];
const NAMES = ['Mo', 'Pip', 'Bea', 'Tib', 'Lulu', 'Ozzy', 'Nell', 'Rufus', 'Dot', 'Biscuit', 'Juno', 'Pickle', 'Hazel', 'Ziggy'];
export function personPlan(seed) {
  const rng = mulberry32((seed ^ 0x9e05) >>> 0);
  const sp = pick(rng, SPECIES), fur = pick(rng, FUR[sp]);
  const shirt = pick(rng, SHIRTS.filter((c) => c !== fur));
  return { sp, fur, shirt, shorts: pick(rng, SHORTS), print: pick(rng, PRINTS), name: pick(rng, NAMES), printCol: pick(rng, [C.white, C.yellow, C.pink, C.lime].filter((c) => c !== shirt)) };
}

// A critter lying back on a cushion with its legs stretched out towards +z and its arms
// resting out to the sides, built in the critters' own units (about 1 cm; the head is 23
// across). Returns the places things can sit on it: [{name, M (unit sphere -> ellipsoid)}].
// detail: extra trimmings for the big close-up (fur tufts, stitches, a watch, paw pads).
export function lyingCritter(b, plan, detail = false) {
  const { sp, fur } = plan;
  const light = sp === 'panda' ? C.white : tint(fur, 0.5), dark = sp === 'panda' ? C.ink : tint(fur, -0.3);
  const paw = sp === 'panda' ? C.ink : fur, pad = sp === 'panda' ? '#6b5f6e' : C.pink;
  const parts = [];
  const ell = (name, x, y, z, rx, ry, rz, col, M = null, seg = detail ? [40, 26] : [22, 15]) => {
    const m = (M ? M.clone() : new M4()).multiply(new M4().makeTranslation(x, y, z)).multiply(new M4().makeScale(rx, ry, rz));
    const W = b.m.clone().multiply(m);
    b.add(SPH(seg[0], seg[1]), m, col);
    if (name) parts.push({ name, M: W });
    return W;
  };
  const A = 0.95; // how far the body leans back from upright
  const T = new M4().makeTranslation(0, 12, -4).multiply(new M4().makeRotationX(-A)); // the body's own frame
  // ---- legs stretched out along the rug, soles towards the viewer
  for (const s of [-1, 1]) {
    const L = new M4().makeTranslation(s * 8.5, 6.5, 0).multiply(new M4().makeRotationY(s * 0.12));
    ell(s < 0 ? 'legL' : 'legR', 0, 0, 13, 6.8, 6.2, 15, plan.shorts, L);
    ell(null, 0, 0.5, 21, 6.6, 6.2, 7, fur, L);
    if (detail) { // shorts: a turn-up, a back-pocket flap and stitching down the side seam
      b.push(L.clone().multiply(new M4().makeTranslation(0, 0, 24)).multiply(new M4().makeRotationX(P / 2)));
      b.cyl(0, 0, -1.3, 1.3, 6.5, tint(plan.shorts, 0.25), 22, 6.1);
      b.pop();
      b.push(L);
      for (let k = 0; k < 9; k++) b.patch(0, 0, 13, [6.82, 6.22, 15.02], [s * 1, 0.1, -0.7 + k * 0.17], 0.03, tint(plan.shorts, 0.45), 4);
      b.patch(0, 0, 13, [6.8, 6.2, 15], [s * 0.6, 0.75, -0.55], 0.2, tint(plan.shorts, -0.15), 4);
      b.patch(0, 0, 13, [6.84, 6.24, 15.04], [s * 0.6, 0.78, -0.42], 0.045, tint(plan.shorts, 0.4), 10);
      b.pop();
    }
    if (detail && s < 0) { // a stitched patch on the shorts
      b.push(L);
      b.patch(0, 0, 13, [6.8, 6.2, 15], [0.3, 1, -0.1], 0.32, C.yellow, 4);
      for (let k = 0; k < 12; k++) { const a2 = k * TAU / 12; b.patch(0, 0, 13, [6.85, 6.25, 15.05], [0.3 + Math.cos(a2) * 0.32, 1, -0.1 + Math.sin(a2) * 0.32], 0.025, C.ink, 4); }
      b.pop();
    }
    // the foot, its sole turned up to face the viewer
    const F = L.clone().multiply(new M4().makeTranslation(0, 4, 30)).multiply(new M4().makeRotationX(-0.6));
    ell(s < 0 ? 'footL' : 'footR', 0, 0, 0, 7.4, 9, 5.2, paw, F);
    // paw pads: a big one and three toes
    b.push(F);
    b.patch(0, 0, 0, [7.4, 9, 5.2], [0, -0.25, 1], 0.42, pad, 16);
    for (let k = -1; k <= 1; k++) b.patch(0, 0, 0, [7.4, 9, 5.2], [k * 0.42, 0.62, 0.75], 0.2, pad, 12);
    b.pop();
  }
  // ---- body: hips, round tummy in the shirt
  ell(null, 0, 3, 0, 15.5, 11, 13.5, plan.shorts, T);
  const tum = ell('tummy', 0, 18, 1, 17, 17.5, 14.5, plan.shirt, T, detail ? [48, 32] : [24, 16]);
  // the shirt's print on the tummy, painted on
  b.push(T.clone().multiply(new M4().makeTranslation(0, 18, 1)));
  shirtPrint(b, plan, [17, 17.5, 14.5]);
  if (detail) {
    const r3 = [17, 17.5, 14.5];
    b.patch(0, 0, 0, r3, [0.42, 0.42, 0.8], 0.17, tint(plan.shirt, -0.12), 4); // a pocket
    b.patch(0, 0, 0, r3, [0.42, 0.5, 0.75], 0.05, tint(plan.shirt, -0.3), 4);
    b.patch(0, 0, 0, r3, [-0.45, 0.45, 0.77], 0.09, C.white, 14); b.patch(0, 0, 0, r3, [-0.45, 0.45, 0.77], 0.06, C.red, 14); // badges
    b.patch(0, 0, 0, r3, [-0.55, 0.28, 0.79], 0.07, C.sky, 14); b.patch(0, 0, 0, r3, [-0.55, 0.28, 0.79], 0.035, C.white, 10);
    b.patch(0, 0, 0, r3, [0.3, -0.35, 0.89], 0.08, '#e0874a', 9); b.patch(0, 0, 0, r3, [0.36, -0.42, 0.85], 0.04, '#e0874a', 7); // a juice stain
  }
  b.pop();
  // ---- arms out to the sides, paws palm-up on the rug
  for (const s of [-1, 1]) {
    const sh = new THREE.Vector3(s * 15, 27, 0).applyMatrix4(T);
    const hand = new THREE.Vector3(s * 34, 5, 4);
    const d = hand.clone().sub(sh), L = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
    const AR = new M4().compose(sh.clone().addScaledVector(d, 0.5), q, new THREE.Vector3(1, 1, 1));
    ell(s < 0 ? 'armL' : 'armR', 0, 0, 0, 5.4, L / 2 + 2, 5.4, plan.shirt, AR);
    ell(null, 0, L / 2 - 2, 0, 5.3, 4, 5.3, fur, AR);
    if (detail) {
      b.push(AR);
      if (s > 0) { // a wristwatch
        b.ringFlat(0, L / 2 - 6.5, 0, 5.5, 0.9, C.navy, 28);
        b.push(new M4().makeTranslation(0, L / 2 - 6.5, 0).multiply(new M4().makeRotationZ(-0.2)));
        b.cyl(5.4, 0, -1.6, 1.6, 2.2, C.metal, 18, 2.2); b.cyl(5.6, 0, -1.3, 1.3, 1.8, C.white, 18, 1.8);
        b.pop();
      } else { // a woven friendship band
        b.cyl(0, 0, L / 2 - 7.4, L / 2 - 5.6, 5.5, C.pink, 24);
        for (let k = 0; k < 12; k++) { const a2 = k * TAU / 12; b.at(Math.cos(a2) * 5.5, L / 2 - 6.5, Math.sin(a2) * 5.5, P / 2 - a2).box(-0.35, -0.8, -0.12, 0.35, 0.8, 0.12, k % 2 ? C.yellow : C.teal).pop(); }
      }
      // sleeve stripes and a rolled cuff
      const ry = L / 2 + 2, rad = (y) => 5.4 * Math.sqrt(Math.max(0, 1 - (y / ry) ** 2)) + 0.3;
      for (const y of [-6, -2, 2]) b.cyl(0, 0, y - 0.7, y + 0.7, Math.max(rad(y - 0.7), rad(y + 0.7)), tint(plan.shirt, -0.22), 40);
      b.cyl(0, 0, ry - 9, ry - 6.5, rad(ry - 9) + 0.5, tint(plan.shirt, 0.3), 40);
      for (let k = 0; k < 10; k++) { const a2 = k * TAU / 10, rr2 = rad(ry - 10) + 0.15; b.at(Math.cos(a2) * rr2, ry - 10, Math.sin(a2) * rr2, -a2).box(-0.4, -0.12, -0.1, 0.4, 0.12, 0.1, C.ink).pop(); }
      b.pop();
    }
    const H = new M4().makeTranslation(hand.x, hand.y + 0.5, hand.z).multiply(new M4().makeRotationZ(s * 0.3));
    ell(s < 0 ? 'pawL' : 'pawR', 0, 0, 0, 6.6, 4.6, 6.8, paw, H);
    b.push(H);
    b.patch(0, 0, 0, [6.6, 4.6, 6.8], [0, 1, 0.1], 0.5, pad, 16);
    for (let k = -1; k <= 1; k++) b.patch(0, 0, 0, [6.6, 4.6, 6.8], [k * 0.55, 0.62, 0.6], 0.2, pad, 12);
    b.pop();
  }
  // ---- head, resting on the cushion, face to the sky and the viewer
  const HM = T.clone().multiply(new M4().makeTranslation(0, 52, 2)).multiply(new M4().makeRotationX(0.25));
  const R = 23;
  ell('head', 0, 0, 0, R, R * 0.94, R * 0.92, fur, HM, detail ? [56, 40] : [24, 16]);
  b.push(HM);
  const fz = (x, y) => Math.sqrt(Math.max(0, R * R * 0.82 - x * x - y * y));
  for (const s of [-1, 1]) {
    const ez = fz(8, 1) + 0.6;
    if (sp === 'panda') b.sph(s * 8.6, 0.5, ez - 1.3, 5.4, C.ink, 6.4, 2.4);
    if (detail) { // happy closed eyes, like someone dozing in the sun
      b.arc(s * 8, 1.5, ez + 0.3, 3, 0.7, C.ink, 2.4, P / 2 - 1.2);
    } else {
      b.sph(s * 8, 1, ez, 2.9, C.ink, 3.7, 1.6);
      b.sph(s * 8 - 1, 2.5, ez + 1.2, 1.05, C.white, 1.05, 0.5);
    }
    b.sph(s * 14.5, -5, fz(14.5, -5) - 0.2, 3.6, C.rose, 2.4, 1.1);
  }
  const muz = ['dog', 'bear', 'fox', 'mouse', 'panda', 'cat'].includes(sp);
  const mz = fz(0, -7);
  if (muz) b.sph(0, -7, mz - 2.6, sp === 'fox' || sp === 'mouse' ? 6.5 : 8, light, 5.6, 5);
  if (sp === 'pig') {
    b.push(new M4().makeTranslation(0, -6, mz - 1.5).multiply(new M4().makeRotationX(P / 2)));
    b.cyl(0, 0, 0, 3.4, 6, tint(fur, -0.1), 18, 4.6);
    b.pop();
    for (const s of [-1, 1]) b.sph(s * 2, -6, mz + 1.95, 0.9, tint(fur, -0.45), 1.3, 0.3);
  } else {
    const nz = muz ? mz + 2.2 : fz(0, -3) + 0.6, ny = muz ? -4.5 : -3.5;
    b.sph(0, ny, nz, 2.4, sp === 'bunny' || sp === 'mouse' ? C.pink : C.ink, 1.7, 1.4);
    b.arc(-1.6, ny - 2.6, nz - 0.6, 1.6, 0.42, C.ink, 2.4);
    b.arc(1.6, ny - 2.6, nz - 0.6, 1.6, 0.42, C.ink, 2.4);
  }
  // ears
  for (const s of [-1, 1]) {
    if (sp === 'cat' || sp === 'fox') {
      b.push(new M4().makeTranslation(s * 12.5, 18, 0).multiply(new M4().makeRotationZ(-s * 0.42)));
      b.cone(0, 0, -3, 12, 7.5, 0.18, fur, 14);
      b.push(new M4().makeTranslation(0, 0, 2.6)); b.cone(0, 0, -1, 9, 4.2, 0.12, sp === 'fox' ? C.white : C.pink, 12); b.pop();
      b.pop();
    } else if (sp === 'bear' || sp === 'panda') {
      b.sph(s * 15.5, 16.5, -1, 7.2, dark, 7.2, 4.5);
      b.sph(s * 15.2, 16.2, 2.4, 4, sp === 'panda' ? C.ink : light, 4, 2);
    } else if (sp === 'bunny') {
      b.push(new M4().makeTranslation(s * 9, 15, -6).multiply(new M4().makeRotationZ(-s * 0.9)).multiply(new M4().makeRotationX(-0.5)));
      b.sph(0, 15, 0, 6, fur, 17, 4); b.sph(0, 15, 2.6, 3.2, C.pink, 12, 1.6);
      b.pop();
    } else if (sp === 'mouse') {
      b.sph(s * 18, 14, -2, 11.5, fur, 11.5, 3); b.sph(s * 18, 14, 0.4, 7.5, C.pink, 7.5, 1.2);
    } else if (sp === 'dog') {
      b.push(new M4().makeTranslation(s * 20, 4, 0).multiply(new M4().makeRotationZ(s * 0.25)));
      b.sph(0, -6, 0, 6.5, dark, 13, 4.5);
      b.pop();
    } else if (sp === 'pig') {
      b.push(new M4().makeTranslation(s * 13, 18, 4).multiply(new M4().makeRotationX(0.5)).multiply(new M4().makeRotationZ(-s * 0.3)));
      b.sph(0, 0, 0, 5, fur, 7.5, 2.4);
      b.pop();
    }
  }
  // a sun hat? no: a little flower tucked behind one ear
  for (let i = 0; i < 5; i++) { const a = i * TAU / 5; b.sph(-13 + Math.cos(a) * 2.8, 14 + Math.sin(a) * 2.8, fz(13, 14) - 1, 2.2, C.white, 2.2, 1.2); }
  b.sph(-13, 14, fz(13, 14), 1.6, C.yellow, 1.6, 1.2);
  if (detail) { // freckles, a fluffy tuft on top and a daisy chain round the head
    for (const [x, y] of [[-11, -2], [-12.5, -4.5], [-9.5, -4], [11, -2], [12.5, -4.5], [9.5, -4]]) b.sph(x, y, fz(x, y) + 0.1, 0.55, tint(fur, -0.35), 0.55, 0.25);
    for (let i = 0; i < 5; i++) b.sph(-4 + i * 2, 21.5 + (i % 2), 3, 2.4, fur, 3.2, 2.4);
    for (let i = 0; i < 11; i++) { // a daisy chain like a hairband, over the top of the head
      const a = -1.25 + i / 10 * 2.5, d = new THREE.Vector3(Math.sin(a) * 0.95, 0.72 + Math.cos(a) * 0.08, 0.42).normalize();
      const p = new THREE.Vector3(d.x * R, d.y * R * 0.94, d.z * R * 0.92);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
      b.push(new M4().compose(p, q, new THREE.Vector3(1, 1, 1)));
      for (let k = 0; k < 7; k++) { const t = k * TAU / 7; b.sph(Math.cos(t) * 1.7, 0.2, Math.sin(t) * 1.7, 1.1, i % 4 === 2 ? C.pink : C.white, 0.35, 0.7); }
      b.sph(0, 0.45, 0, 0.8, C.yellow, 0.45, 0.8);
      b.pop();
    }
  }
  b.pop();
  if (detail) {
    // a scarf round the neck, knotted, its tails lying over the shirt
    const sc = plan.printCol === C.yellow ? C.pink : pick(SCARF_RNG(plan), [C.teal, C.pink, C.orange, C.lime, C.purple]);
    b.push(T.clone().multiply(new M4().makeTranslation(0, 33.5, 1.5)).multiply(new M4().makeRotationX(0.2)));
    b.ringFlat(0, 0, 0, 12.5, 2.6, sc, 30);
    for (let k = 0; k < 10; k++) { const a2 = k * TAU / 10; b.at(Math.cos(a2) * 12.5, 0, Math.sin(a2) * 12.5, -a2).box(-0.5, -2.7, -2.7, 0.5, 2.7, 2.7, tint(sc, -0.2)).pop(); }
    b.sph(5, -1, 11.5, 3.4, sc, 3, 2.6);
    b.capsule([5, -2, 12], [8, -12, 13.5], 2.6, sc); b.capsule([5, -2, 12], [2, -13, 14.5], 2.6, sc);
    for (const [x, z] of [[8, 13.5], [2, 14.5]]) for (let k = -1; k <= 1; k++) b.box(x + k * 1.4 - 0.25, -16, z - 0.5, x + k * 1.4 + 0.25, -13, z + 0.5, tint(sc, 0.3));
    b.pop();
    b.push(HM);
    // hair clips: a pair of little bows above one ear, a bar clip above the other
    const clip = pick(SCARF_RNG(plan), [C.yellow, C.sky, C.lime, C.pink]);
    b.at(-15, 15, fz(15, 15) - 1.5, 0.3).rot(0, 0, 0.5).sph(-2.2, 0, 0, 2.2, clip, 1.4, 1).sph(2.2, 0, 0, 2.2, clip, 1.4, 1).sph(0, 0, 0.4, 1, tint(clip, -0.25)).pop().pop();
    b.at(14, 16, fz(14, 16) - 1.2, -0.3).rot(0, 0, -0.6).box(-3.6, -0.7, -0.6, 3.6, 0.7, 0.6, C.purple).pop().pop();
    b.pop();
    // fur patches on the head and the paws, a shade off the fur
    if (sp !== 'panda') {
      b.push(HM); b.patch(0, 0, 0, [R, R * 0.94, R * 0.92], [0.55, 0.62, 0.3], 0.28, tint(fur, -0.12), 16); b.patch(0, 0, 0, [R, R * 0.94, R * 0.92], [-0.7, 0.2, 0.45], 0.18, tint(fur, 0.15), 14); b.pop();
    }
  }
  // the cushion under the head
  ell(null, 0, 6, -56, 26, 8, 16, plan.printCol === C.white ? C.yellow : C.white, null, [24, 14]);
  // tail
  if (sp === 'fox') ell(null, 22, 5, -6, 7, 6, 16, fur);
  if (sp === 'cat') { b.at(20, 3, -4, 0.6).curve('ho_ctail', [[0, 0, 0], [6, 1, 4], [12, 1, 2], [16, 3, 8]], 2.6, fur, 14).pop(); }
  if (sp === 'bunny' || sp === 'bear' || sp === 'panda') ell(null, 0, 3, -16, 5, 5, 5, sp === 'panda' ? C.ink : sp === 'bunny' ? C.white : fur);
  void tum;
  return parts;
}
const SCARF_RNG = (plan) => mulberry32(plan.name.length * 977 + plan.sp.length * 31 + plan.print.length);
const SPH = (w, h) => { const k = 'ho_sph' + w + 'x' + h; return SPH[k] ||= sphGeom(w, h); };
function sphGeom(w, h) {
  const g = new THREE.SphereGeometry(1, w, h);
  const pos = g.attributes.position.array, nor = g.attributes.normal.array, n = g.attributes.position.count;
  return { pos, nor, n, idx: Uint32Array.from(g.index.array) };
}
// A print on the front of the t-shirt (in the tummy ball's own frame, radii r).
function shirtPrint(b, plan, r) {
  const c = plan.printCol, f = [0, 0.05, 1];
  switch (plan.print) {
    case 'heart':
      b.patch(0, 0, 0, r, [-0.13, 0.12, 1], 0.2, c, 16); b.patch(0, 0, 0, r, [0.13, 0.12, 1], 0.2, c, 16); b.patch(0, 0, 0, r, [0, -0.08, 1], 0.2, c, 4);
      break;
    case 'star':
      b.patch(0, 0, 0, r, f, 0.3, c, 5); b.patch(0, 0, 0, r, f, 0.16, C.orange, 5);
      break;
    case 'rainbow':
      [C.red, C.orange, C.yellow, C.green, C.blue].forEach((col, i) => b.patch(0, 0, 0, r, [0, -0.1 + i * 0.001, 1], 0.42 - i * 0.07, col, 22));
      b.patch(0, 0, 0, r, [0, -0.1, 1], 0.12, plan.shirt, 18);
      break;
    case 'planet':
      b.patch(0, 0, 0, r, f, 0.26, c, 20); b.patch(0, 0, 0, r, [0.1, 0.12, 1], 0.08, C.lime, 12);
      break;
    case 'flower':
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6; b.patch(0, 0, 0, r, [Math.cos(a) * 0.2, Math.sin(a) * 0.2 + 0.05, 1], 0.11, c, 12); }
      b.patch(0, 0, 0, r, f, 0.09, C.yellow, 12);
      break;
    default: // smile
      b.patch(0, 0, 0, r, f, 0.3, C.yellow, 22);
      b.patch(0, 0, 0, r, [-0.1, 0.12, 1], 0.04, C.ink, 8); b.patch(0, 0, 0, r, [0.1, 0.12, 1], 0.04, C.ink, 8);
  }
}

// ================================================================= House: the things to find
export const HOUSE_TARGETS = {
  ho_gnome: { label: 'Garden gnomes', icon: { rot: 0.5 } },
  ho_snail: { label: 'Snails', icon: { rot: 0.6 } },
  ho_bone: { label: 'Dog bones', icon: { rot: 0.5 } },
  ho_boot: { label: 'Gumboots', icon: { rot: 0.6 } },
  ho_kite: { label: 'Kites', icon: { rot: 0.4 } },
  ho_sunhat: { label: 'Sun hats', icon: { rot: 0.5 } },
  ho_yoyo: { label: 'Yo-yos', icon: { rot: 0.5 } },
  ho_torch: { label: 'Torches', icon: { rot: 0.7 } },
};
Object.assign(TARGET_INFO, HOUSE_TARGETS);

// Garden gnome: pointy hat, big white beard, round tummy, about 24 cm tall.
def('ho_gnome', (b, rng) => {
  const hat = pick(rng, [C.red, C.blue, C.purple, C.green, C.orange]);
  const coat = pick(rng, [C.blue, C.green, C.red, C.teal, C.purple].filter((c) => c !== hat));
  for (const s of [-1, 1]) b.sph(s * 2.6, 1.4, 1.5, 2.4, C.brown, 1.5, 3.4);
  b.cyl(0, 0, 1.5, 7, 4.6, C.navy, 14);
  b.sph(0, 9, 0, 5.4, coat, 5.2, 4.8);
  b.box(-5.4, 7.5, -4.8, 5.4, 8.8, 4.8, C.ink);
  for (const s of [-1, 1]) { b.capsule([s * 5, 12, 0], [s * 5.6, 8.5, 3], 1.5, coat); b.sph(s * 5.6, 8.2, 3.4, 1.4, C.peach); }
  b.sph(0, 15.6, 0.6, 4.2, C.peach, 4, 4);
  b.sph(0, 12.4, 3, 4, C.white, 4.4, 2.6); // beard
  b.sph(0, 15.4, 4.4, 1.3, C.rose, 1.2, 1.1); // nose
  for (const s of [-1, 1]) b.sph(s * 1.7, 16.8, 3.8, 0.55, C.ink, 0.7, 0.35);
  b.cone(0, 0, 17.4, 26, 4.6, 0.08, hat, 14);
  b.ringFlat(0, 17.6, 0, 4.4, 0.7, tint(hat, -0.2), 14);
  return {};
});

// A cartoon garden snail: spiral shell, soft body, eye stalks. About 12 cm long.
def('ho_snail', (b, rng) => {
  const shell = pick(rng, [C.orange, C.pink, C.yellow, C.purple, C.teal, C.lime]);
  const body = pick(rng, ['#cfe3a0', '#f3d7a6', '#c9d7f0']);
  b.capsule([-4.5, 1.4, 0], [5.5, 1.4, 0], 1.6, body);
  b.sph(6, 2.6, 0, 2, body, 2.2, 1.8);
  for (const s of [-1, 1]) { b.tube([6.4, 4, s * 0.8], [7.6, 7.4, s * 1.6], 0.35, body); b.sph(7.6, 7.6, s * 1.6, 0.8, body); b.sph(7.9, 7.8, s * 1.7, 0.4, C.ink); }
  b.arc(7.2, 2.2, 0, 1, 0.22, C.ink, 2, -P / 2 - 1);
  b.sph(-0.6, 5.6, 0, 4.6, shell, 4.6, 3.2);
  b.ring(-0.6, 5.6, 2.9, 3.1, 0.6, tint(shell, -0.25), 18);
  b.ring(-0.6, 5.6, 3.1, 1.6, 0.5, tint(shell, -0.25), 14);
  b.ring(-0.6, 5.6, -2.9, 3.1, 0.6, tint(shell, -0.25), 18);
  return {};
});

// A chewy dog bone, in bright rubber colours. About 18 cm long.
def('ho_bone', (b, rng) => {
  const col = pick(rng, [C.red, C.blue, C.orange, C.purple, C.lime, C.pink, C.teal]);
  b.capsule([-6, 1.8, 0], [6, 1.8, 0], 1.8, col);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.sph(sx * 7.4, 1.9, sz * 1.9, 2.2, col);
  return {};
});

// A pair of gumboots, standing up. About 28 cm tall.
def('ho_boot', (b, rng) => {
  const col = pick(rng, [C.yellow, C.red, C.green, C.pink, C.blue, C.orange, C.purple]);
  const dots = rng() < 0.5 ? pick(rng, [C.white, C.yellow, C.pink].filter((c) => c !== col)) : null;
  for (const s of [-1, 1]) {
    b.push(new M4().makeTranslation(s * 5.6, 0, 0).multiply(new M4().makeRotationY(s * 0.12)));
    b.box(-4, 0, -4, 4, 2, 8, C.ink);
    b.sph(0, 4, 4, 4, col, 3.4, 4.6);
    b.cyl(0, -1, 2, 24, 4, col, 16, 4.4);
    b.cyl(0, -1, 24, 26, 4.5, tint(col, -0.2), 16, 4.9);
    b.cyl(0, -1, 25.2, 25.8, 3.4, C.ink, 14, 3.8);
    if (dots) for (const [y, a] of [[8, 0.3], [13, -0.5], [18, 0.6], [12, 1.4], [20, 2]]) b.sph(Math.sin(a) * 4.1, y, -1 + Math.cos(a) * 4.5, 1.1, dots, 1.1, 0.4);
    b.pop();
  }
  return {};
});

// A diamond kite with a bow tail, lying flat. About 55 cm long.
def('ho_kite', (b, rng) => {
  const a = pick(rng, BRIGHT), c2 = pick(rng, BRIGHT.filter((c) => c !== a));
  const k = (key, pts, col, y) => b.push(new M4().makeTranslation(0, y, 0).multiply(new M4().makeRotationX(-P / 2))).shape(key, pts, 0, 0, 1, 1, 0, 0.8, col).pop();
  k('ho_k1', [0, 22, 15, 6, 0, 6], a, 0.4); k('ho_k2', [0, 22, 0, 6, -15, 6], c2, 0.4);
  k('ho_k3', [15, 6, 0, -30, 0, 6], c2, 0.4); k('ho_k4', [-15, 6, 0, 6, 0, -30], a, 0.4);
  b.box(-0.6, 1.2, -22, 0.6, 1.8, 30, C.woodD);
  b.box(-15, 1.2, -6.6, 15, 1.8, -5.4, C.woodD);
  for (let i = 0; i < 4; i++) {
    const z = 32 + i * 7, x = Math.sin(i * 1.3) * 3;
    b.box(x - 0.3, 0.2, z - 3.5, x + 0.3, 0.5, z + 3.5, C.ink);
    b.at(x, 0.6, z, 0.5).sph(-2, 0, 0, 2.2, i % 2 ? a : c2, 0.8, 1.4).sph(2, 0, 0, 2.2, i % 2 ? a : c2, 0.8, 1.4).pop();
  }
  return {};
});

// A sun hat with a wide floppy brim and a bright band. About 40 cm across.
def('ho_sunhat', (b, rng) => {
  const col = pick(rng, [C.pink, C.yellow, C.sky, C.white, C.lime, C.orange, C.lilac]);
  const band = pick(rng, [C.red, C.blue, C.purple, C.green].filter((c) => c !== col));
  b.cyl(0, 0, 0, 1.2, 20, col, 28);
  b.ringFlat(0, 0.9, 0, 19.5, 1.2, tint(col, -0.15), 28);
  b.cyl(0, 0, 1, 10, 10, col, 24);
  b.sph(0, 10, 0, 10, col, 5.5, 10);
  b.cyl(0, 0, 1, 5, 10.3, band, 24);
  b.at(9, 4, 4, 0.6).sph(-2, 0, 0, 2.6, band, 2, 1.4).sph(2, 0, 0, 2.6, band, 2, 1.4).pop();
  b.at(-7, 6, 7.5).sph(0, 0, 0, 2.6, C.white).sph(0, 0.2, 1.8, 1.1, C.yellow).pop();
  return {};
});

// A yo-yo with its string. About 7 cm across.
def('ho_yoyo', (b, rng) => {
  const col = pick(rng, BRIGHT), c2 = pick(rng, [C.white, C.yellow, C.ink].filter((c) => c !== col));
  b.push(new M4().makeTranslation(0, 3.6, 0).multiply(new M4().makeRotationX(P / 2)));
  b.cyl(0, 0, -3, -0.6, 3.6, col, 18); b.cyl(0, 0, 0.6, 3, 3.6, col, 18);
  b.cyl(0, 0, -0.6, 0.6, 1.2, c2, 10);
  b.cyl(0, 0, 3, 3.2, 1.8, c2, 12); b.cyl(0, 0, -3.2, -3, 1.8, c2, 12);
  b.pop();
  b.curve('ho_ystr', [[0, 1, 0], [3, 0.2, 2], [7, 0.2, 1], [9, 0.2, -2], [11, 0.3, -1]], 0.25, C.white, 12);
  b.ringFlat(11.6, 0.4, -1, 1, 0.3, C.white, 10);
  return {};
});

// A torch (flashlight), its light on. About 20 cm long, lying along x.
def('ho_torch', (b, rng) => {
  const col = pick(rng, [C.red, C.yellow, C.blue, C.orange, C.green, C.purple]);
  b.push(new M4().makeTranslation(0, 2.4, 0).multiply(new M4().makeRotationZ(P / 2)));
  b.cyl(0, 0, -9, 4, 2.2, col, 14);
  b.cone(0, 0, 4, 8, 2.3, 3.6, col, 16);
  b.cyl(0, 0, 8, 9, 3.6, C.ink, 16);
  b.cyl(0, 0, 9, 9.4, 3.1, '#fff6b0', 16);
  for (let i = 0; i < 4; i++) b.cyl(0, 0, -7 + i * 2.6, -6 + i * 2.6, 2.35, tint(col, -0.3), 14);
  b.box(-1.4, -1, 1, 1.4, 1, 3.4, C.ink);
  b.pop();
  b.glow(); b.cone(-10, 0, 0, 0.1, 3, 0.5, '#fffbd0', 12); b.glow(false);
  return {};
});

// ================================================================= House: scenery
// Garden trampoline with a safety net on posts.
def('ho_trampoline', (b, rng) => {
  const R = 150, col = pick(rng, [C.blue, C.green, C.red, C.purple]);
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8; b.cyl(Math.cos(a) * R, Math.sin(a) * R, 0, 75, 3, C.greyD, 8); b.cyl(Math.cos(a) * R, Math.sin(a) * R, 75, 200, 2.4, col, 8); }
  b.ringFlat(0, 75, 0, R, 6, col, 40);
  b.cyl(0, 0, 73, 76, R - 6, C.dark, 40);
  b.ringFlat(0, 200, 0, R, 2.2, col, 40);
  b.glow();
  for (let i = 0; i < 16; i++) { const a = (i + 0.5) * TAU / 16; b.box(Math.cos(a) * R - 0.4, 78, Math.sin(a) * R - 0.4, Math.cos(a) * R + 0.4, 198, Math.sin(a) * R + 0.4, C.greyL); }
  b.glow(false);
  return { tops: [[-R + 25, R - 25, -R + 25, R - 25, 76, 0.6, 'tramp']], solids: [[-R - 4, 0, -R - 4, R + 4, 205, R + 4]] };
});

// Raised veggie bed: lettuces, carrot tops, tomatoes on stakes, a pumpkin.
def('ho_veggiePatch', (b, rng, o = {}) => {
  const w = o.w || 260, d = o.d || 110;
  b.box(-w / 2, 0, -d / 2, w / 2, 32, d / 2, C.woodD);
  b.box(-w / 2 + 6, 32, -d / 2 + 6, w / 2 - 6, 34, d / 2 - 6, '#6d4a33');
  b.box(-w / 2, 32, -d / 2, w / 2, 36, -d / 2 + 6, C.wood); b.box(-w / 2, 32, d / 2 - 6, w / 2, 36, d / 2, C.wood);
  const rows = Math.floor((d - 20) / 30);
  for (let r = 0; r < rows; r++) {
    const z = -d / 2 + 22 + r * 30, kind = pick(rng, ['lettuce', 'carrot', 'tomato', 'pumpkin', 'cabbage']);
    for (let x = -w / 2 + 22; x < w / 2 - 15; x += kind === 'pumpkin' ? 60 : 26) {
      if (kind === 'lettuce') { b.sph(x, 40, z, 10, C.lime, 7, 10); b.sph(x, 44, z, 6, C.leaf, 5, 6); }
      else if (kind === 'cabbage') { b.sph(x, 41, z, 10, '#9fd38a', 8, 10); b.sph(x, 46, z, 5, '#c8e9b0', 4, 5); }
      else if (kind === 'carrot') { for (let k = 0; k < 3; k++) b.tube([x, 34, z], [x + (k - 1) * 4, 50, z + rr(rng, -3, 3)], 1.3, C.leaf, 6); b.sph(x, 35, z, 3, C.orange, 1.5, 3); }
      else if (kind === 'tomato') { b.cyl(x, z, 34, 95, 1.2, C.woodL, 6); b.sph(x, 60, z, 9, C.leafD, 16, 8); for (let k = 0; k < 4; k++) b.sph(x + rr(rng, -8, 8), rr(rng, 50, 80), z + 8, 3.2, C.red); }
      else { b.sph(x, 44, z, 14, C.orange, 11, 14); b.cyl(x, z, 54, 58, 1.5, C.leafD, 6); b.sph(x + 12, 40, z + 8, 7, C.leaf, 2, 6); }
    }
  }
  return { tops: [[-w / 2 + 2, w / 2 - 2, -d / 2 + 1, -d / 2 + 5, 36, 0.4, 'veggieEdge'], [-w / 2 + 2, w / 2 - 2, d / 2 - 5, d / 2 - 1, 36, 0.4, 'veggieEdge']], solids: [[-w / 2, 0, -d / 2, w / 2, 100, d / 2]] };
});

// Garden shed with its door open: tools on the wall inside, a window box.
def('ho_shed', (b, rng) => {
  const w = 220, d = 170, h = 210, col = pick(rng, [C.green, '#6aa7c9', C.red, '#d9b26f']);
  b.box(-w / 2, 0, -d / 2, w / 2, 6, d / 2, C.woodD);
  b.box(-w / 2, 6, -d / 2, w / 2, h, -d / 2 + 8, col);
  b.box(-w / 2, 6, -d / 2, -w / 2 + 8, h, d / 2, tint(col, -0.08));
  b.box(w / 2 - 8, 6, -d / 2, w / 2, h, d / 2, tint(col, -0.08));
  b.box(-w / 2, 6, d / 2 - 8, -20, h, d / 2, col);
  b.box(60, 6, d / 2 - 8, w / 2, h, d / 2, col);
  b.box(-20, 170, d / 2 - 8, 60, h, d / 2, col);
  // roof (two slopes) seen from above
  b.push(new M4().makeTranslation(0, h + 40, 0).multiply(new M4().makeRotationZ(-0.35)));
  b.box(-4, 0, -d / 2 - 10, w / 2 + 22, 6, d / 2 + 10, '#7d5a4a');
  b.pop();
  b.push(new M4().makeTranslation(0, h + 40, 0).multiply(new M4().makeRotationZ(0.35)));
  b.box(-w / 2 - 22, 0, -d / 2 - 10, 4, 6, d / 2 + 10, '#8e6a58');
  b.pop();
  for (const z of [-d / 2, d / 2 - 8]) b.shape('ho_sgable', [-w / 2, 0, w / 2, 0, 0, 40], 0, h, 1, 1, z, z + 8, col);
  // open door swung out
  b.push(new M4().makeTranslation(60, 6, d / 2).multiply(new M4().makeRotationY(-1.3)));
  b.box(-80, 0, 0, 0, 164, 5, tint(col, 0.15)); b.sph(-72, 85, 6, 2.2, C.metal);
  b.pop();
  // window box
  b.box(-w / 2 - 6, 90, -30, -w / 2, 120, 30, C.white);
  b.box(-w / 2 - 16, 80, -34, -w / 2 - 6, 92, 34, C.woodD);
  for (let i = 0; i < 6; i++) b.sph(-w / 2 - 11, 96, -28 + i * 11, 5, pick(rng, [C.red, C.pink, C.yellow, C.purple]));
  // tools inside: rake, spade, broom
  for (const [x, col2] of [[-60, C.red], [-30, C.greyD], [0, C.yellow]]) { b.cyl(x, -d / 2 + 14, 6, 150, 1.6, C.woodL, 6); b.box(x - 9, 6, -d / 2 + 10, x + 9, 30, -d / 2 + 16, col2); }
  b.box(-w / 2 + 10, 90, -d / 2 + 10, w / 2 - 10, 94, -d / 2 + 50, C.wood);
  return { tops: [[-w / 2 + 14, w / 2 - 14, -d / 2 + 12, -d / 2 + 48, 94, 0.8, 'shedShelf'], [-w / 2 + 12, w / 2 - 12, -d / 2 + 54, d / 2 - 12, 6, 0.6, 'shedFloor']], solids: [[-w / 2, 0, -d / 2, w / 2, h + 40, -d / 2 + 52], [-w / 2, 0, -d / 2, -w / 2 + 10, h, d / 2], [w / 2 - 10, 0, -d / 2, w / 2, h, d / 2], [-w / 2 - 20, 0, -40, -w / 2, 125, 40], [-30, 0, d / 2, 70, 170, d / 2 + 80]] };
});

// Potting bench with pots, seedlings and a watering can.
def('ho_pottingBench', (b, rng) => {
  const w = 140, d = 55;
  b.box(-w / 2, 82, -d / 2, w / 2, 88, d / 2, C.wood);
  b.box(-w / 2, 30, -d / 2, w / 2, 34, d / 2, C.woodD);
  for (const x of [-w / 2 + 4, w / 2 - 4]) for (const z of [-d / 2 + 4, d / 2 - 4]) b.box(x - 3, 0, z - 3, x + 3, 82, z + 3, C.woodD);
  b.box(-w / 2, 88, -d / 2, w / 2, 130, -d / 2 + 4, C.woodD);
  for (let i = 0; i < 5; i++) { const x = -55 + i * 26; b.cone(x, 0, 34, 50, 7, 9, '#c96f4a', 12); b.sph(x, 52, 0, 7, C.leaf, 6, 7); }
  for (let i = 0; i < 3; i++) b.cone(-40 + i * 12, d / 2 - 10, 88, 100, 4, 5.5, '#c96f4a', 10);
  return { tops: [[-w / 2 + 4, w / 2 - 4, -d / 2 + 8, d / 2 - 4, 88, 1, 'pottingBench']], solids: [[-w / 2, 0, -d / 2, w / 2, 130, d / 2]] };
});

// Dog kennel with a name sign; the dog asleep at the door.
def('ho_kennel', (b, rng) => {
  const col = pick(rng, [C.red, C.blue, C.wood, C.teal]);
  b.box(-50, 0, -50, 50, 70, 50, col);
  b.box(-22, 0, 49, 22, 48, 51, C.ink);
  b.push(new M4().makeTranslation(0, 106, 0).multiply(new M4().makeRotationZ(-0.62))); b.box(-3, 0, -56, 68, 6, 56, C.brown); b.pop();
  b.push(new M4().makeTranslation(0, 106, 0).multiply(new M4().makeRotationZ(0.62))); b.box(-68, 0, -56, 3, 6, 56, tint(C.brown, 0.1)); b.pop();
  b.shape('ho_gable', [-52, 0, 52, 0, 0, 36], 0, 70, 1, 1, 49, 51, col);
  b.box(-20, 54, 51, 20, 66, 53, C.white);
  for (let i = 0; i < 4; i++) b.box(-14 + i * 8, 58, 53, -9 + i * 8, 62, 53.5, C.ink);
  // a food bowl and a bone-free water bowl
  b.cyl(40, 70, 0, 6, 10, C.red, 16); b.cyl(40, 70, 5, 6.2, 8, C.tan, 14);
  b.cyl(14, 76, 0, 6, 10, C.blue, 16); b.cyl(14, 76, 5, 6.2, 8.5, C.sky, 14);
  return { tops: [[-30, 30, 54, 90, 0, 0.6, 'kennelYard']], solids: [[-56, 0, -56, 56, 120, 56], [2, 0, 60, 52, 8, 88]] };
});

// Rotary clothes line full of washing.
def('ho_clothesline', (b, rng) => {
  b.cyl(0, 0, 0, 190, 2.6, C.metal, 10);
  for (let i = 0; i < 4; i++) {
    const a = i * P / 2 + 0.3;
    b.tube([0, 175, 0], [Math.cos(a) * 130, 190, Math.sin(a) * 130], 1.4, C.metal, 6);
  }
  for (const R of [50, 90, 125]) for (let i = 0; i < 4; i++) {
    const a0 = i * P / 2 + 0.3, a1 = a0 + P / 2;
    b.tube([Math.cos(a0) * R, 180 + R / 13, Math.sin(a0) * R], [Math.cos(a1) * R, 180 + R / 13, Math.sin(a1) * R], 0.4, C.greyL, 4);
    if (rng() < 0.85) {
      const am = (a0 + a1) / 2, x = Math.cos(am) * R * 0.71, z = Math.sin(am) * R * 0.71, y = 180 + R / 13;
      const col = pick(rng, [C.white, C.sky, C.pink, C.yellow, C.mint, C.lilac, C.red, C.blue]);
      b.push(new M4().makeTranslation(x, y, z).multiply(new M4().makeRotationY(-am + P / 2)));
      const kind = pick(rng, ['towel', 'shirt', 'dress', 'pants', 'sheet']);
      if (kind === 'towel') b.box(-18, -44, -0.8, 18, 0, 0.8, col);
      else if (kind === 'sheet') { b.box(-30, -70, -0.8, 30, 0, 0.8, col); b.box(-30, -60, 0.9, 30, -55, 1.2, tint(col, -0.15)); }
      else if (kind === 'shirt') { b.box(-12, -34, -0.8, 12, 0, 0.8, col); b.box(-20, -12, -0.7, 20, 0, 0.7, col); }
      else if (kind === 'dress') b.shape('ho_dress', [-6, 0, 6, 0, 14, -42, -14, -42], 0, 0, 1, 1, -0.8, 0.8, col);
      else { b.box(-12, -10, -0.8, 12, 0, 0.8, col); b.box(-12, -42, -0.8, -2, -10, 0.8, col); b.box(2, -42, -0.8, 12, -10, 0.8, col); }
      for (const px of [-8, 8]) b.box(px - 1, -2, -1.4, px + 1, 3, 1.4, pick(rng, [C.red, C.green, C.blue, C.yellow]));
      b.pop();
    }
  }
  b.cyl(0, 0, 0, 3, 14, C.greyD, 14);
  return { solids: [[-130, 0, -130, 130, 200, 130]] };
});

// Letterbox on a post, with a bright flag and some post sticking out.
def('ho_letterbox', (b, rng) => {
  const col = pick(rng, [C.red, C.blue, C.green, C.yellow]);
  b.box(-4, 0, -4, 4, 95, 4, C.woodD);
  b.box(-16, 95, -12, 16, 120, 12, col);
  b.cyl(0, 0, 112, 122, 16, col, 18, 12);
  b.box(-10, 108, 12, 10, 112, 12.6, C.ink);
  b.box(16, 105, -2, 18, 135, 0, C.red); b.box(16, 125, 0, 18, 135, 10, C.red);
  b.at(0, 110, 12, 0.1).box(-8, 0, 0, 8, 1, 10, C.paper).pop();
  b.box(-12, 122, -6, -9, 125, 6, C.white);
  return { solids: [[-18, 0, -14, 20, 136, 14]] };
});

// Low clipped hedge.
def('ho_hedge', (b, rng, o = {}) => {
  const w = o.w || 160;
  for (let x = -w / 2 + 20; x <= w / 2 - 20; x += 28) b.sph(x, 44, 0, 26, rng() < 0.5 ? C.leafD : '#4aa85a', 30, 24, 14, 10);
  b.box(-w / 2 + 6, 0, -20, w / 2 - 6, 50, 20, C.leafD);
  if (rng() < 0.5) for (let i = 0; i < 6; i++) b.sph(rr(rng, -w / 2 + 10, w / 2 - 10), rr(rng, 40, 70), rr(rng, 14, 22), 3, pick(rng, [C.white, C.pink, C.yellow]));
  return { tops: [[-w / 2 + 10, w / 2 - 10, -12, 12, 74, 0.3, 'hedgeTop']], solids: [[-w / 2, 0, -28, w / 2, 75, 28]] };
});

// A strip of garden bed with flowers, edged with bricks.
def('ho_flowerBed', (b, rng, o = {}) => {
  const w = o.w || 200, d = o.d || 70;
  b.box(-w / 2, 0, -d / 2, w / 2, 8, d / 2, '#8a5d3f');
  b.box(-w / 2, 0, d / 2 - 6, w / 2, 12, d / 2, '#c56b4f');
  b.box(-w / 2, 0, -d / 2, w / 2, 12, -d / 2 + 6, '#c56b4f');
  for (let i = 0; i < Math.round(w / 22); i++) {
    const x = -w / 2 + 14 + i * 22 + rr(rng, -4, 4), z = rr(rng, -d / 2 + 14, d / 2 - 14), kind = pick(rng, ['tulip', 'daisy', 'bush', 'sunflower', 'lavender']);
    const col = pick(rng, [C.red, C.pink, C.yellow, C.purple, C.orange, C.white]);
    if (kind === 'tulip') { b.cyl(x, z, 8, 34, 0.9, C.leafD, 5); b.sph(x, 37, z, 4.5, col, 5.5, 4.5); b.sph(x + 3, 16, z, 2, C.leaf, 6, 1.4); }
    else if (kind === 'daisy') { b.cyl(x, z, 8, 26, 0.8, C.leafD, 5); for (let k = 0; k < 6; k++) { const a = k * TAU / 6; b.sph(x + Math.cos(a) * 3, 27, z + Math.sin(a) * 3, 2.2, C.white, 0.8, 2.2); } b.sph(x, 28, z, 1.8, C.yellow); }
    else if (kind === 'bush') b.sph(x, 18, z, 14, C.leaf, 12, 12);
    else if (kind === 'sunflower') { b.cyl(x, z, 8, 80, 1.4, C.leafD, 6); b.at(x, 82, z).rot(-0.6, 0, 0).cyl(0, 0, -1, 1, 10, C.yellow, 16).cyl(0, 0, 1, 2.2, 5, C.brown, 12).pop().pop(); }
    else for (let k = 0; k < 4; k++) b.tube([x, 8, z], [x + rr(rng, -6, 6), 30, z + rr(rng, -4, 4)], 1.6, C.purple, 5);
  }
  return { tops: [[-w / 2 + 2, w / 2 - 2, d / 2 - 5, d / 2 - 1, 12, 0.5, 'bedEdge'], [-w / 2 + 2, w / 2 - 2, -d / 2 + 1, -d / 2 + 5, 12, 0.5, 'bedEdge']], solids: [[-w / 2, 0, -d / 2, w / 2, 40, d / 2]] };
});

// Birdbath with a little bird.
def('ho_birdbath', (b, rng) => {
  b.cyl(0, 0, 0, 8, 22, C.greyL, 18);
  b.cone(0, 0, 8, 80, 9, 6, C.greyL, 14);
  b.cone(0, 0, 80, 92, 10, 34, C.greyL, 22);
  b.cyl(0, 0, 91, 92.5, 30, C.sky, 22);
  b.ringFlat(0, 93, 0, 33, 2.4, C.greyL, 24);
  const bc = pick(rng, [C.blue, C.red, C.yellow]);
  b.at(26, 95, 6, -0.6).sph(0, 4, 0, 4, bc, 3.6, 5).sph(0, 8, 4, 3, bc).cone(0, 8, 6.6, 7, 1, 0.1, C.orange, 6).sph(1.6, 9, 6, 0.6, C.ink).pop();
  return { tops: [[-26, 26, -26, 26, 93, 0.3, 'birdbath', 1]], solids: [[-35, 0, -35, 35, 108, 35]] };
});

// Paddling pool with a beach ball and a floating ring.
def('ho_paddlingPool', (b, rng) => {
  const R = 85, col = pick(rng, [C.blue, C.pink, C.teal]);
  b.ringFlat(0, 12, 0, R, 12, col, 32);
  b.ringFlat(0, 34, 0, R, 10, tint(col, 0.35), 32);
  b.cyl(0, 0, 0, 22, R - 6, '#8fd3f3', 32);
  b.ringFlat(30, 23, -15, 16, 6, C.yellow, 18);
  b.sph(-28, 30, 20, 13, C.white);
  for (let i = 0; i < 4; i++) b.patch(-28, 30, 20, 13, [Math.cos(i * P / 2), 0.3, Math.sin(i * P / 2)], 0.45, [C.red, C.yellow, C.blue, C.green][i], 10);
  return { solids: [[-R - 12, 0, -R - 12, R + 12, 46, R + 12]] };
});

// Push lawnmower with a grass box.
def('ho_lawnmower', (b, rng) => {
  const col = pick(rng, [C.red, C.green, C.orange]);
  b.box(-22, 8, -24, 22, 26, 24, col);
  b.box(-18, 26, -14, 18, 36, 10, C.dark);
  b.box(-18, 12, -46, 18, 40, -24, tint(C.greyL, -0.1));
  for (const x of [-24, 24]) for (const z of [-18, 18]) b.push(new M4().makeTranslation(x, 9, z).multiply(new M4().makeRotationZ(P / 2))).cyl(0, 0, -3, 3, 9, C.ink, 14).cyl(0, 0, 3, 3.6, 4, C.greyL, 10).pop();
  b.tube([-14, 30, -30], [-16, 92, -70], 1.6, C.greyD, 6); b.tube([14, 30, -30], [16, 92, -70], 1.6, C.greyD, 6);
  b.tube([-17, 92, -70], [17, 92, -70], 1.8, C.ink, 6);
  return { solids: [[-30, 0, -75, 30, 95, 28]] };
});

// Garden hose wound on a reel.
def('ho_hoseReel', (b, rng) => {
  const col = pick(rng, [C.green, C.yellow, C.orange]);
  b.push(new M4().makeTranslation(0, 34, 0).multiply(new M4().makeRotationZ(P / 2)));
  b.cyl(0, 0, -16, -13, 30, C.greyD, 20); b.cyl(0, 0, 13, 16, 30, C.greyD, 20);
  b.cyl(0, 0, -13, 13, 22, col, 20);
  for (let i = -3; i <= 3; i++) b.ring(0, i * 3.6, 0, 22.6, 1.4, tint(col, -0.15), 20);
  b.pop();
  b.box(-20, 0, -12, 20, 4, 12, C.greyD);
  b.curve('ho_hose', [[0, 12, 22], [10, 2, 50], [40, 2, 70], [70, 2, 60], [90, 2, 80]], 1.6, col, 18);
  b.cyl(92, 82, 0, 5, 3, C.yellow, 8);
  return { solids: [[-22, 0, -18, 22, 70, 20]] };
});

// Stepping stones through the grass.
def('ho_stones', (b, rng, o = {}) => {
  const n = o.n || 5;
  for (let i = 0; i < n; i++) b.cyl(rr(rng, -8, 8), i * 60 - (n - 1) * 30, 0, 4, rr(rng, 20, 26), pick(rng, [C.greyL, '#d8d2c6', '#c9c3b6']), 16, rr(rng, 16, 22));
  return { tops: [], solids: [] };
});

// The picnic rug in the back yard, with the family member who is about to be zoomed into,
// lying back in the sun, and the picnic round them. o.plan: personPlan.
def('ho_picnic', (b, rng, o = {}) => {
  const plan = o.plan || personPlan(1);
  const w = 260, d = 220;
  // red-and-white gingham
  for (let i = 0; i < 10; i++) for (let j = 0; j < 9; j++) b.box(-w / 2 + i * w / 10, 0, -d / 2 + j * d / 9, -w / 2 + (i + 1) * w / 10, 0.8, -d / 2 + (j + 1) * d / 9, (i + j) % 2 ? C.white : (i % 2 && j % 2 ? '#c8423c' : C.red));
  // the family member, lying back with a cushion, the picnic beside them
  b.at(0, 0.8, -10, 0, 1.35);
  lyingCritter(b, plan, false);
  b.pop();
  // basket, plates, a juice box, sandwiches and fruit
  b.at(-95, 0.8, -75, 0.4);
  b.box(-22, 0, -15, 22, 26, 15, '#c99a5b'); for (let i = 0; i < 4; i++) b.box(-22.4, 4 + i * 6, -15.4, 22.4, 5.5 + i * 6, 15.4, '#a87a43');
  b.arc(0, 26, 0, 18, 1.6, '#a87a43', P, 0); b.box(-22, 26, -15, 22, 28, 0, '#d43f3a');
  b.pop();
  b.at(95, 0.8, 70).cyl(0, 0, 0, 1.4, 16, C.white, 20).sph(-4, 4, 0, 6, '#f3d38a', 2.4, 4).box(1, 1.4, -4, 10, 5, 4, '#f3d38a').sph(5, 5, 0, 3, C.lime, 0.8, 3).pop();
  b.at(-90, 0.8, 60).cyl(0, 0, 0, 1.4, 16, C.white, 20).sph(-5, 4, -3, 4, C.red).sph(4, 4, 2, 4, C.red).sph(0, 4, 5, 4, C.green).pop();
  b.at(100, 0.8, -40, 0.3).box(-4, 0, -3, 4, 14, 3, C.orange).cyl(2, 0, 14, 20, 0.5, C.white, 6).pop();
  return { tops: [[-w / 2 + 8, w / 2 - 8, d / 2 - 40, d / 2 - 8, 0.8, 0.5, 'picnicRug', 2], [-w / 2 + 8, -60, -d / 2 + 8, d / 2 - 8, 0.8, 0.4, 'picnicRug', 1]], solids: [[-70, 0, -110, 70, 80, 100], [-120, 0, -95, -70, 32, -55]] };
});

// A child's single bed with a bright quilt and a soft toy.
def('ho_kidBed', (b, rng) => {
  const q = pick(rng, [C.sky, C.pink, C.lime, C.yellow, C.lilac, C.mint]), q2 = pick(rng, [C.white, C.blue, C.red, C.purple]);
  b.box(-48, 0, -100, 48, 34, 100, C.white);
  b.box(-48, 0, -104, 48, 90, -96, pick(rng, [C.blue, C.pink, C.wood]));
  b.box(-46, 34, -96, 46, 44, 98, C.white);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) b.box(-46 + j * 30.6, 44, -40 + i * 23, -46 + (j + 1) * 30.6, 47, -40 + (i + 1) * 23 - 0.6, (i + j) % 2 ? q : q2);
  b.sph(0, 50, -76, 26, C.white, 8, 14);
  b.at(-26, 47, 40).sph(0, 8, 0, 8, C.tan).sph(0, 19, 0, 6.5, C.tan).sph(-5, 25, 0, 2.6, C.tan).sph(5, 25, 0, 2.6, C.tan).sph(0, 18, 5.6, 2.2, C.cream).pop();
  return { tops: [[-40, 40, -30, 90, 47, 1, 'bed']], solids: [[-50, 0, -104, 50, 62, 102]] };
});

// Bunk beds with a ladder.
def('ho_bunkBed', (b, rng) => {
  const fr = pick(rng, [C.wood, C.white, C.blue]);
  for (const x of [-48, 48]) for (const z of [-100, 100]) b.box(x - 4, 0, z - 4, x + 4, 170, z + 4, fr);
  for (const y of [30, 120]) {
    b.box(-48, y - 8, -100, 48, y, 100, fr);
    b.box(-46, y, -96, 46, y + 10, 96, C.white);
    const q = pick(rng, [C.sky, C.pink, C.lime, C.yellow, C.purple]);
    b.box(-46, y + 10, -40, 46, y + 13, 96, q);
    b.box(-46, y + 10.5, -20, 46, y + 13.5, -14, tint(q, -0.2));
    b.sph(0, y + 16, -76, 24, C.white, 7, 14);
  }
  b.box(-48, 150, -100, 48, 158, -96, fr); b.box(44, 150, -100, 52, 158, 100, fr);
  for (let y = 20; y < 125; y += 22) b.box(48, y, 50, 56, y + 3, 80, fr);
  b.box(48, 0, 48, 56, 130, 52, fr); b.box(48, 0, 78, 56, 130, 82, fr);
  return { tops: [[-40, 40, -30, 90, 43, 0.7, 'bed'], [-40, 40, -30, 90, 133, 0.6, 'bed']], solids: [[-52, 0, -104, 58, 172, 104]] };
});

// Play tent (teepee) with bunting and a cushion inside.
def('ho_teepee', (b, rng) => {
  const c1 = pick(rng, [C.white, C.cream]), c2 = pick(rng, [C.pink, C.sky, C.mint, C.yellow]);
  b.cone(0, 0, 0, 160, 62, 0.05, c1, 6);
  b.cone(0, 0, 0, 150, 63, 0.05, c2, 6); // stripes show at the hem
  b.cone(0, 0, 18, 150, 62.6, 0.05, c1, 6);
  b.push(new M4().makeTranslation(0, 0, 0).multiply(new M4().makeRotationY(0.52)));
  b.shape('ho_tpdoor', [-24, 0, 24, 0, 0, 70], 0, 0, 1, 1, 52, 54, C.ink);
  b.pop();
  for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.4; b.tube([Math.cos(a) * 62, 0, Math.sin(a) * 62], [-Math.cos(a) * 8, 185, -Math.sin(a) * 8], 1.6, C.woodD, 6); }
  for (let i = 0; i < 7; i++) { const a = i * 0.55 + 0.6; b.at(Math.cos(a) * 46, 60, Math.sin(a) * 46, -a).shape('ho_flag', [-5, 0, 5, 0, 0, -10], 0, 0, 1, 1, 0, 0.6, [C.red, C.yellow, C.blue, C.green, C.pink][i % 5]).pop(); }
  b.cyl(20, 30, 0, 12, 22, c2, 16);
  return { solids: [[-64, 0, -64, 64, 190, 64]] };
});

// Kitchen island with stools and a fruit bowl.
def('ho_island', (b, rng) => {
  const w = 200, d = 90, cab = pick(rng, [C.white, C.teal, C.sky, C.mint, '#e9a6a6']);
  b.box(-w / 2, 0, -d / 2, w / 2, 88, d / 2, cab);
  b.box(-w / 2 - 4, 88, -d / 2 - 4, w / 2 + 4, 94, d / 2 + 4, C.greyL);
  for (let i = 0; i < 4; i++) b.box(-w / 2 + 8 + i * 48, 50, d / 2, -w / 2 + 48 + i * 48, 84, d / 2 + 0.8, tint(cab, -0.08));
  for (let i = 0; i < 3; i++) { const x = -60 + i * 60; b.cyl(x, d / 2 + 36, 0, 70, 2.4, C.greyD, 8); b.cyl(x, d / 2 + 36, 70, 76, 18, pick(rng, [C.red, C.yellow, C.wood]), 16); }
  return { tops: [[-w / 2, w / 2, -d / 2, d / 2, 94, 1.5, 'counter']], solids: [[-w / 2 - 4, 0, -d / 2 - 4, w / 2 + 4, 94, d / 2 + 60]] };
});

// Dining table with six chairs.
def('ho_dining', (b, rng) => {
  const w = 200, d = 100, col = pick(rng, [C.wood, C.woodL, C.white]);
  b.box(-w / 2, 72, -d / 2, w / 2, 77, d / 2, col);
  for (const x of [-w / 2 + 8, w / 2 - 8]) for (const z of [-d / 2 + 8, d / 2 - 8]) b.box(x - 3, 0, z - 3, x + 3, 72, z + 3, tint(col, -0.2));
  const cc = pick(rng, [C.red, C.teal, C.yellow, C.wood]);
  for (const x of [-60, 0, 60]) for (const s of [-1, 1]) {
    const z = s * (d / 2 + 18);
    b.box(x - 20, 44, z - 18, x + 20, 48, z + 18, cc);
    b.box(x - 20, 48, z + s * 16, x + 20, 92, z + s * 19, cc);
    for (const dx of [-17, 17]) for (const dz of [-15, 15]) b.box(x + dx - 1.5, 0, z + dz - 1.5, x + dx + 1.5, 44, z + dz + 1.5, tint(cc, -0.25));
  }
  b.box(-60, 77, -14, 60, 77.6, 14, C.white);
  return { tops: [[-w / 2 + 4, w / 2 - 4, -d / 2 + 4, d / 2 - 4, 77, 2, 'dining'], [-80, -40, d / 2, d / 2 + 36, 48, 0.3, 'chair'], [40, 80, -d / 2 - 36, -d / 2, 48, 0.3, 'chair']], solids: [[-w / 2 - 22, 0, -d / 2 - 40, w / 2 + 22, 92, d / 2 + 40]] };
});

// Chest of drawers with a mirror.
def('ho_dresser', (b, rng) => {
  const col = pick(rng, [C.white, C.wood, C.mint, C.rose]);
  b.box(-55, 0, -25, 55, 90, 25, col);
  for (let i = 0; i < 3; i++) { b.box(-50, 8 + i * 27, 25, 50, 30 + i * 27, 26, tint(col, -0.06)); for (const x of [-25, 25]) b.sph(x, 19 + i * 27, 27, 2, C.metal); }
  b.box(-40, 90, -24, 40, 160, -20, C.woodD); b.box(-35, 95, -20, 35, 155, -19, C.glass);
  return { tops: [[-52, 52, -16, 22, 90, 1, 'dresser']], solids: [[-56, 0, -26, 56, 162, 26]] };
});

// Garage storage shelves with tubs, paint tins and boxes.
def('ho_garageShelf', (b, rng) => {
  const w = 160, d = 45;
  for (const x of [-w / 2, w / 2 - 4]) for (const z of [-d / 2, d / 2 - 4]) b.box(x, 0, z, x + 4, 200, z + 4, C.greyD);
  const tops = [];
  for (const [k, y] of [40, 90, 140, 190].entries()) {
    b.box(-w / 2, y - 3, -d / 2, w / 2, y, d / 2, C.greyL);
    if (k === 1 || k === 3) { tops.push([-w / 2 + 4, w / 2 - 4, -d / 2 + 4, d / 2 - 4, y, 0.8, 'garageShelf']); continue; }
    for (let x = -w / 2 + 6; x < w / 2 - 30; x += 36) {
      const t = pick(rng, ['tub', 'tin', 'box']);
      if (t === 'tub') { const c = pick(rng, [C.blue, C.red, C.green, C.yellow]); b.box(x, y, -d / 2 + 4, x + 32, y + 28, d / 2 - 4, tint(c, 0.4)); b.box(x - 1, y + 28, -d / 2 + 3, x + 33, y + 32, d / 2 - 3, c); }
      else if (t === 'tin') for (let k2 = 0; k2 < 2; k2++) b.cyl(x + 8 + k2 * 16, 0, y, y + 18, 7, pick(rng, [C.metal, C.white]), 12).cyl(x + 8 + k2 * 16, 0, y + 6, y + 14, 7.2, pick(rng, [C.red, C.blue, C.yellow, C.green]), 12);
      else b.box(x, y, -d / 2 + 4, x + 30, y + 26, d / 2 - 4, C.card);
    }
  }
  return { tops, solids: [[-w / 2, 0, -d / 2, w / 2, 200, d / 2]] };
});

// A doormat by a door, with WELCOME bars.
def('ho_doormat', (b, rng) => {
  b.box(-40, 0, -24, 40, 1.4, 24, '#a77a4a');
  b.box(-34, 1.4, -4, 34, 1.8, 4, pick(rng, [C.red, C.green, C.navy]));
  return { tops: [[-36, 36, -20, 20, 1.8, 1, 'doormat', 1]], solids: [] };
});

// Bins at the end of the driveway.
def('ho_wheelieBins', (b, rng) => {
  for (const [x, lid] of [[-34, C.red], [34, C.yellow]]) {
    b.box(x - 28, 6, -30, x + 28, 104, 30, C.greyD);
    b.box(x - 30, 104, -32, x + 30, 110, 34, lid);
    for (const s of [-1, 1]) b.push(new M4().makeTranslation(x + s * 22, 8, -28).multiply(new M4().makeRotationZ(P / 2))).cyl(0, 0, -3, 3, 8, C.ink, 12).pop();
  }
  return { tops: [[-60, 60, -28, 30, 110, 0.5, 'binLid', 1]], solids: [[-64, 0, -34, 64, 112, 36]] };
});

// A bright kid's bike with training wheels.
def('ho_kidBike', (b, rng) => {
  const col = pick(rng, [C.pink, C.blue, C.red, C.lime, C.purple]);
  for (const z of [-28, 28]) { b.push(new M4().makeTranslation(0, 20, z).multiply(new M4().makeRotationY(P / 2))); b.ring(0, 0, 0, 18, 2.6, C.ink, 20); b.cyl(0, 0, -1, 1, 4, C.metal, 10); b.pop(); }
  b.tube([0, 20, -28], [0, 48, -8], 2, col); b.tube([0, 48, -8], [0, 40, 20], 2, col); b.tube([0, 20, -28], [0, 40, 20], 2, col); b.tube([0, 40, 20], [0, 20, 28], 2, col);
  b.box(-6, 50, -14, 6, 54, -2, C.dark); b.tube([-14, 58, 22], [14, 58, 22], 1.6, C.greyD); b.tube([0, 40, 20], [0, 58, 22], 2, col);
  for (const s of [-1, 1]) { b.push(new M4().makeTranslation(s * 16, 8, -30).multiply(new M4().makeRotationY(P / 2))); b.cyl(0, 0, -2, 2, 7, C.white, 12); b.pop(); }
  for (const s of [-1, 1]) b.tube([s * 14, 58, 22], [s * 18, 54, 30], 0.6, pick(rng, [C.pink, C.yellow]), 4);
  return { solids: [[-20, 0, -48, 20, 62, 48]] };
});

// Outdoor table with an umbrella and chairs on the patio.
def('ho_patioSet', (b, rng) => {
  const col = pick(rng, [C.white, C.wood, C.teal]);
  b.cyl(0, 0, 70, 74, 50, col, 24); b.cyl(0, 0, 0, 70, 3, C.greyD, 8);
  const um = pick(rng, [C.red, C.yellow, C.blue, C.green]);
  b.cyl(0, 0, 74, 220, 1.6, C.greyL, 6);
  for (let i = 0; i < 8; i++) b.push(new M4().makeTranslation(0, 220, 0).multiply(new M4().makeRotationY(i * TAU / 8)).multiply(new M4().makeRotationX(0.38))).shape('ho_um', [-0.41, 0, 0.41, 0, 0, 1], 0, 0, 120, 1, 0, 1, i % 2 ? um : C.white).pop();
  for (let i = 0; i < 4; i++) {
    const a = i * TAU / 4 + 0.4, x = Math.cos(a) * 80, z = Math.sin(a) * 80;
    b.push(new M4().makeTranslation(x, 0, z).multiply(new M4().makeRotationY(-a - P / 2)));
    b.box(-20, 42, -18, 20, 46, 18, col); b.box(-20, 46, -21, 20, 86, -17, col);
    for (const dx of [-17, 17]) for (const dz of [-15, 15]) b.box(dx - 1.5, 0, dz - 1.5, dx + 1.5, 42, dz + 1.5, C.greyD);
    b.pop();
  }
  return { tops: [[-40, 40, -40, 40, 74, 1.5, 'patioTable']], solids: [[-104, 0, -104, 104, 90, 104], [-110, 180, -110, 110, 260, 110]] };
});

// Basketball hoop on a pole, by the garage.
def('ho_hoop', (b) => {
  b.cyl(0, 0, 0, 300, 5, C.greyD, 10);
  b.box(-50, 260, 6, 50, 330, 10, C.white); b.box(-18, 270, 10, 18, 295, 11, C.red);
  b.ringFlat(0, 270, 32, 20, 1.6, C.orange, 18);
  b.glow(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10; b.tube([Math.cos(a) * 20, 270, 32 + Math.sin(a) * 20], [Math.cos(a) * 12, 240, 32 + Math.sin(a) * 12], 0.4, C.white, 4); } b.glow(false);
  b.cyl(0, 0, 0, 10, 26, C.greyD, 16);
  return { solids: [[-30, 0, -30, 30, 335, 60]] };
});

// A family car on the driveway (simpler than the supermarket's, roof-down view).
// (The shop kit's 'car' is used instead; kept here as a reminder that cars carry nothing.)

// ================================================================= Person: the things to find
// Person models are in the zoom stages' picture units: a thing to find is about 6 across.
export const PERSON_TARGETS = {
  pe_ant: { label: 'Ants', icon: { rot: 2.3 } },
  pe_ladybird: { label: 'Ladybirds', icon: { rot: 0.6 } },
  pe_bee: { label: 'Bees', icon: { rot: 0.5 } },
  pe_butterfly: { label: 'Butterflies', icon: { rot: 0.4 } },
  pe_caterpillar: { label: 'Caterpillars', icon: { rot: 0.5 } },
  pe_flea: { label: 'Fleas', icon: { rot: 0.6 } },
  pe_sticker: { label: 'Star stickers', icon: { rot: 0.3 } },
  pe_marble: { label: 'Marbles', icon: { rot: 0.5 } },
};
Object.assign(TARGET_INFO, PERSON_TARGETS);
const eyes = (b, x, y, z, r, gap) => { for (const s of [-1, 1]) { b.sph(x + s * gap, y, z, r, C.white, r, r * 0.7); b.sph(x + s * gap, y, z + r * 0.55, r * 0.55, C.ink, r * 0.55, r * 0.35); } };

// A cartoon ant (front along +z), about 7 long: a big round rear, a thin waist, a small chest
// with six bent legs, and a round head with big eyes and elbowed feelers.
def('pe_ant', (b, rng) => {
  const col = pick(rng, [C.ink, '#4a2b23', '#c9412f']);
  b.sph(0, 1.9, -2.6, 1.55, col, 1.25, 1.85, 14, 10);
  b.capsule([0, 1.55, -0.9], [0, 1.45, -0.3], 0.3, col);
  b.sph(0, 1.55, 0.45, 0.85, col, 0.7, 1.05, 12, 8);
  b.sph(0, 2.0, 2.15, 1.2, col, 1.1, 1.05, 14, 10);
  for (const s of [-1, 1]) b.tube([s * 0.35, 1.5, 3.1], [s * 0.15, 1.3, 3.5], 0.14, col, 5); // jaws
  // six legs from the chest: up to a knee, then down to the ground
  for (const [z, kz, fz] of [[0.85, 1.6, 2.3], [0.45, 0.4, 0.4], [0.05, -0.9, -1.6]]) for (const s of [-1, 1]) {
    const k = [s * 1.7, 2.3, kz], f = [s * 2.5, 0, fz];
    b.tube([s * 0.45, 1.45, z], k, 0.16, col, 5); b.sph(k[0], k[1], k[2], 0.2, col); b.tube(k, f, 0.14, col, 5);
  }
  for (const s of [-1, 1]) { const e = [s * 0.9, 3.9, 2.6], t = [s * 1.6, 4.2, 3.9]; b.tube([s * 0.35, 2.9, 2.5], e, 0.12, col, 5); b.tube(e, t, 0.11, col, 5); b.sph(t[0], t[1], t[2], 0.22, col); }
  eyes(b, 0, 2.35, 3.05, 0.42, 0.48);
  return {};
});

// A ladybird: a spotty dome, a black head with eyes. About 6 across.
def('pe_ladybird', (b, rng) => {
  const col = pick(rng, [C.red, C.red, C.orange, C.yellow]);
  b.sph(0, 0.8, 0, 2.6, col, 2, 3);
  b.box(-0.08, 1.2, -2.8, 0.08, 2.85, 2.6, C.ink);
  for (const [x, z] of [[-1.2, 0.8], [1.2, 0.8], [-1.4, -1], [1.4, -1], [-0.7, -2], [0.7, -2]]) b.patch(0, 0.8, 0, [2.6, 2, 3], [x / 2.6, 0.75, z / 3], 0.17, C.ink, 8);
  b.sph(0, 1, 2.9, 1.2, C.ink, 1, 1);
  eyes(b, 0, 1.5, 3.6, 0.42, 0.5);
  for (let i = -1; i <= 1; i++) for (const s of [-1, 1]) b.tube([s * 1.8, 0.6, i * 1.2], [s * 2.8, 0, i * 1.5], 0.15, C.ink, 4);
  return {};
});

// A fuzzy bumble bee with see-through wings, hovering. About 6 long.
def('pe_bee', (b, rng) => {
  const st = pick(rng, [C.yellow, C.orange]);
  b.sph(0, 2.4, 0, 1.9, st, 1.8, 2.4);
  for (const z of [-1.2, 0.3]) { b.push(new THREE.Matrix4().makeTranslation(0, 2.4, z).multiply(new THREE.Matrix4().makeRotationX(P / 2))); b.cyl(0, 0, -0.35, 0.35, 1.86, C.ink, 18, 1.76); b.pop(); }
  b.sph(0, 2.6, 2.4, 1.2, C.ink);
  eyes(b, 0, 2.9, 3.3, 0.42, 0.5);
  b.cone(0, -2.5, 2.2, 2.4, 0.5, 0.05, C.ink, 8);
  b.glow();
  for (const s of [-1, 1]) b.sph(s * 1.5, 4.4, -0.2, 1.4, '#e6f6ff', 0.25, 2.1);
  b.glow(false);
  for (const s of [-1, 1]) b.ring(s * 1.5, 4.4, -0.2, 1.45, 0.12, C.ink, 14);
  return {};
});

// A butterfly with bright wings held up. About 8 across.
def('pe_butterfly', (b, rng) => {
  const a = pick(rng, [C.blue, C.orange, C.purple, C.pink, C.teal, C.yellow]), c2 = pick(rng, [C.white, C.yellow, C.ink].filter((c) => c !== a));
  b.capsule([0, 1, -2], [0, 1, 2], 0.5, C.ink);
  for (const s of [-1, 1]) {
    b.push(new THREE.Matrix4().makeTranslation(s * 0.4, 1.2, 0).multiply(new THREE.Matrix4().makeRotationZ(s * 0.5)));
    b.sph(s * 2.2, 0, 0.8, 2.4, a, 0.25, 2);
    b.sph(s * 1.8, 0, -1.6, 1.7, a, 0.25, 1.4);
    b.sph(s * 2.4, 0.2, 1, 0.8, c2, 0.15, 0.7);
    b.pop();
    b.tube([s * 0.2, 1.4, 2], [s * 1, 2.6, 3.2], 0.1, C.ink, 4); b.sph(s * 1, 2.6, 3.2, 0.25, C.ink);
  }
  return {};
});

// A stripy caterpillar with a happy face. About 8 long.
def('pe_caterpillar', (b, rng) => {
  const a = pick(rng, [C.lime, C.yellow, C.orange, C.pink, C.sky]), c2 = pick(rng, [C.blue, C.purple, C.red, C.teal].filter((c) => c !== a));
  for (let i = 0; i < 6; i++) b.sph(0, 1.1 + (i % 2 ? 0.35 : 0), -3.2 + i * 1.15, 1.05, i % 2 ? c2 : a);
  b.sph(0, 1.8, 3.8, 1.35, a);
  eyes(b, 0, 2.2, 4.9, 0.36, 0.48);
  b.arc(0, 1.5, 5, 0.5, 0.12, C.ink, 2.2);
  for (const s of [-1, 1]) { b.tube([s * 0.4, 2.9, 3.8], [s * 0.8, 4, 4], 0.1, C.ink, 4); b.sph(s * 0.8, 4, 4, 0.28, c2); }
  return {};
});

// A cute purple flea, mid-hop, with springy back legs. About 5 tall.
def('pe_flea', (b, rng) => {
  const col = pick(rng, [C.purple, '#7a5cd6', C.teal]);
  b.sph(0, 2.4, 0, 1.6, col, 1.9, 1.3);
  eyes(b, 0, 3, 1.1, 0.42, 0.55);
  for (const s of [-1, 1]) {
    b.tube([s * 0.9, 1.6, -0.4], [s * 2, 2.6, -1.4], 0.22, col, 5); b.tube([s * 2, 2.6, -1.4], [s * 2.2, 0, -0.6], 0.22, col, 5);
    b.tube([s * 0.7, 1.4, 0.6], [s * 1.2, 0, 1.2], 0.18, col, 5);
  }
  b.tube([0, 3.2, 1.2], [0, 4.6, 2.2], 0.12, C.ink, 4);
  for (const [x, y] of [[-2.6, 4.4], [2.7, 4.6], [0, 5.6]]) b.sph(x, y, -0.3, 0.18, C.yellow);
  return {};
});

// A shiny star sticker, lying flat. About 6 across.
def('pe_sticker', (b, rng) => {
  const col = pick(rng, ['#f6c232', C.pink, C.sky, C.lime, '#d8d8e8']);
  const pts = []; for (let i = 0; i < 10; i++) { const a = i * P / 5 + P / 2, r = i % 2 ? 1.25 : 3; pts.push(Math.cos(a) * r, Math.sin(a) * r); }
  b.push(new THREE.Matrix4().makeRotationX(-P / 2));
  b.shape('pe_star', pts, 0, 0, 1, 1, 0, 0.35, col);
  b.shape('pe_star', pts, 0, 0, 0.55, 0.55, 0.35, 0.5, tint(col, 0.45));
  b.pop();
  return {};
});

// A glass marble with a twist of colour inside. About 4 across.
def('pe_marble', (b, rng) => {
  const col = pick(rng, [C.blue, C.red, C.green, C.orange, C.purple]);
  b.sph(0, 2, 0, 2, tint(col, 0.55), 2, 2, 18, 12);
  b.patch(0, 2, 0, 2, [0.3, 0.6, 0.7], 0.55, col, 10);
  b.patch(0, 2, 0, 2, [-0.6, 0.2, 0.7], 0.35, col, 10);
  b.patch(0, 2, 0, 2, [0.2, 0.9, 0.5], 0.15, C.white, 8);
  return {};
});

// ================================================================= Person: small scenery
def('pe_grass', (b, rng, o = {}) => { // a clump of grass blades
  const n = o.n || 5, col = pick(rng, [C.leaf, C.leafD, '#7ccf5f']);
  for (let i = 0; i < n; i++) { const a = rng() * TAU, r = rr(rng, 0, 1.6), h = rr(rng, 5, 10); b.tube([Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(a) * r * 2.4 + rr(rng, -1.5, 1.5), h, Math.sin(a) * r * 2.4 + rr(rng, -1.5, 1.5)], 0.45, col, 4, 0.08); }
  return {};
});
def('pe_daisy', (b, rng) => {
  const col = pick(rng, [C.white, C.white, '#fff2a8', C.pink]);
  b.tube([0, 0, 0], [0.4, 5, 0.2], 0.25, C.leafD, 4);
  b.at(0.4, 5, 0.2).rot(-0.5, 0, 0);
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8; b.sph(Math.cos(a) * 1.6, 0, Math.sin(a) * 1.6, 1.1, col, 0.3, 0.6); }
  b.sph(0, 0.3, 0, 0.8, C.yellow, 0.5, 0.8);
  b.pop().pop();
  return {};
});
def('pe_clover', (b, rng) => {
  b.tube([0, 0, 0], [0, 2.4, 0], 0.2, C.leafD, 4);
  for (let i = 0; i < (rng() < 0.08 ? 4 : 3); i++) { const a = i * TAU / 3; b.sph(Math.cos(a) * 1.1, 2.5, Math.sin(a) * 1.1, 1.1, '#5fb85a', 0.25, 1.1); }
  return {};
});
def('pe_buttercup', (b, rng) => { b.tube([0, 0, 0], [0, 4, 0], 0.2, C.leafD, 4); b.sph(0, 4.4, 0, 1.2, C.yellow, 0.8, 1.2); b.sph(0, 4.9, 0, 0.5, '#f7a600', 0.3, 0.5); void rng; return {}; });
def('pe_dandelion', (b, rng) => {
  b.tube([0, 0, 0], [0, 8, 0], 0.22, '#8bbf6a', 4);
  b.glow(); b.sph(0, 9.5, 0, 2.2, C.white, 2.2, 2.2, 12, 8); b.glow(false);
  b.sph(0, 9.5, 0, 0.6, '#c9b98a');
  void rng; return {};
});
def('pe_pebble', (b, rng) => { b.sph(0, 0.6, 0, rr(rng, 1, 2), pick(rng, [C.greyL, '#cdbfa8', C.grey, '#e3d6c0']), rr(rng, 0.6, 1), rr(rng, 0.8, 1.6), 10, 6); return {}; });
def('pe_leaf', (b, rng) => {
  const col = pick(rng, [C.leaf, '#e0a63c', '#d96a3a', C.lime]);
  b.push(new THREE.Matrix4().makeRotationX(-P / 2)).shape('pe_lf', [0, -3, 1.6, -1, 1.4, 1.5, 0, 3, -1.4, 1.5, -1.6, -1], 0, 0, 1, 1, 0, 0.25, col).pop();
  b.box(-0.08, 0.25, -3, 0.08, 0.4, 2.6, tint(col, -0.3));
  return {};
});
def('pe_twig', (b, rng) => { b.tube([-4, 0.4, 0], [4, 0.4, rr(rng, -1, 1)], 0.35, C.woodD, 5); b.tube([1, 0.4, 0], [2.6, 0.4, 1.8], 0.22, C.woodD, 4); return {}; });
def('pe_acorn', (b, rng) => { b.sph(0, 1.4, 0, 1.2, '#c98b45', 1.5, 1.2); b.sph(0, 2.6, 0, 1.3, '#8a5a32', 0.6, 1.3); b.cyl(0, 0, 3, 3.6, 0.2, '#8a5a32', 5); void rng; return {}; });
def('pe_crumbs', (b, rng) => { for (let i = 0; i < 4; i++) b.box(rr(rng, -2, 2) - 0.4, 0, rr(rng, -2, 2) - 0.4, rr(rng, -2, 2) + 0.4, rr(rng, 0.4, 0.9), rr(rng, -2, 2) + 0.4, pick(rng, ['#e8c48f', '#d9a66b', '#f2dcaa'])); return {}; });
def('pe_sprinkles', (b, rng) => { for (let i = 0; i < 5; i++) b.at(rr(rng, -2, 2), 0.2, rr(rng, -2, 2), rng() * P).box(-0.7, 0, -0.18, 0.7, 0.35, 0.18, pick(rng, [C.pink, C.yellow, C.sky, C.lime, C.white])).pop(); return {}; });
def('pe_seed', (b, rng) => { b.sph(0, 0.4, 0, 0.5, pick(rng, ['#3d3028', '#e9dcb5', '#c9a24a']), 0.35, 0.9, 8, 5); return {}; });
def('pe_petal', (b, rng) => { b.sph(0, 0.15, 0, 1.4, pick(rng, [C.pink, C.white, C.rose, '#fff2a8']), 0.15, 0.8, 10, 4); return {}; });
def('pe_thread', (b, rng) => { b.curve('pe_th' + Math.floor(rng() * 3), [[-3, 0.2, 0], [-1, 0.2, 1.4], [1, 0.2, -0.6], [3, 0.2, 0.8]], 0.12, pick(rng, [C.red, C.blue, C.white, C.yellow]), 10); return {}; });
def('pe_wrapper', (b, rng) => { const col = pick(rng, [C.purple, C.red, C.blue, C.lime]); b.box(-2.5, 0, -1.4, 2.5, 0.3, 1.4, col); b.box(-3.2, 0, -1, -2.5, 0.25, 1, tint(col, 0.3)); b.box(2.5, 0, -1, 3.2, 0.25, 1, tint(col, 0.3)); return {}; });
def('pe_bottleCap', (b, rng) => { const col = pick(rng, [C.red, C.blue, C.green, C.white]); b.cyl(0, 0, 0, 1, 2, col, 16); b.cyl(0, 0, 1, 1.1, 1.6, tint(col, 0.3), 14); return {}; });
def('pe_raisin', (b, rng) => { b.sph(0, 0.5, 0, 1, '#4b2a3a', 0.6, 0.8, 8, 5); void rng; return {}; });
def('pe_mushroom', (b, rng) => { b.cyl(0, 0, 0, 3, 0.8, C.cream, 8); b.sph(0, 3, 0, 2.4, pick(rng, ['#b98a5a', '#d9b07a', '#a06b45']), 1.2, 2.4); return {}; });
def('pe_drop', (b, rng) => { b.glow(); b.sph(0, 0.4, 0, 1.2, pick(rng, ['#bfe6ff', '#ffd27a']), 0.5, 1.2, 10, 6); b.glow(false); b.sph(0.3, 0.7, 0.3, 0.3, C.white); return {}; });
// fur tuft / freckle on the critter, painted on
def('pe_tuft', (b, rng, o = {}) => { const col = o.col || C.tan; for (let i = 0; i < 3; i++) b.sph(rr(rng, -1, 1), 0.3, rr(rng, -1, 1), 0.9, col, 0.3, 1.6, 8, 4); return {}; });
def('pe_coin', (b, rng) => { b.cyl(0, 0, 0, 0.5, 2.4, '#e8c04a', 18); b.cyl(0, 0, 0.5, 0.6, 1.7, '#f6d96b', 16); void rng; return {}; });
def('pe_strawberry', (b, rng) => {
  b.push(new THREE.Matrix4().makeTranslation(0, 3, 0).multiply(new THREE.Matrix4().makeRotationX(P)));
  b.cone(0, 0, 0, 5, 3, 0.6, C.red, 12);
  b.pop();
  for (let i = 0; i < 5; i++) { const a = i * TAU / 5; b.sph(Math.cos(a) * 1.4, 3.4, Math.sin(a) * 1.4, 1, C.leaf, 0.3, 0.6); }
  for (let i = 0; i < 8; i++) { const a = i * 2.4, y = 1 + (i % 3); b.sph(Math.cos(a) * (0.8 + y * 0.6), y + 0.5, Math.sin(a) * (0.8 + y * 0.6), 0.16, C.yellow); }
  void rng; return {};
});
def('pe_napkin', (b, rng) => { const col = pick(rng, [C.white, C.yellow, C.sky]); b.at(0, 0, 0, rng()).box(-7, 0, -7, 7, 0.4, 7, col).box(-7, 0.4, -7, 0, 0.8, 0, tint(col, -0.08)).pop(); return {}; });
// the sticking plaster on the knee (home of the next stage): a fabric strip with a pad
def('pe_plaster', (b) => {
  b.box(-9, 0, -3.4, 9, 0.5, 3.4, '#f2c49b');
  b.box(-3.4, 0.5, -3.4, 3.4, 0.9, 3.4, '#fbe3cf');
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) b.sph(s * (4.6 + (i % 3) * 1.4), 0.55, -2 + Math.floor(i / 3) * 4, 0.25, '#d9a47a');
  return {};
});
// sunscreen bottle and a frisbee for the rug (picture units, big things)
def('pe_sunscreen', (b, rng) => { const col = pick(rng, [C.orange, C.yellow, C.sky]); b.push(new THREE.Matrix4().makeTranslation(0, 7, 0).multiply(new THREE.Matrix4().makeRotationZ(P / 2))); b.cyl(0, 0, -26, 18, 7, col, 18, 5); b.cyl(0, 0, 18, 26, 3.6, C.white, 14); b.cyl(0, 0, -10, 6, 7.2, C.white, 18, 5.2); b.pop(); b.sph(-2, 9, 5, 4, C.yellow, 4, 1); return {}; });
def('pe_frisbee', (b, rng) => { const col = pick(rng, [C.pink, C.lime, C.blue, C.orange]); b.cyl(0, 0, 0, 3, 34, col, 32); b.ringFlat(0, 3, 0, 34, 2.4, tint(col, -0.2), 32); b.ringFlat(0, 3.2, 0, 18, 1.2, C.white, 24); return {}; });

// A picnic plate (picture units, about 60 across) with food on it, made from the building
// kit's food at the critter's scale k. Its rim is left clear for little things.
def('pe_plate', (b, rng, o = {}) => {
  const k = o.k || 5.6, col = pick(rng, [C.white, C.sky, C.butter, C.mint]);
  b.cyl(0, 0, 0, 1.6, 30, tint(col, -0.1), 32); b.cyl(0, 0, 1.6, 2.6, 30, col, 32); b.cyl(0, 0, 2.6, 2.8, 20, tint(col, 0.4), 28);
  const food = o.food || pick(rng, ['sandwich', 'cupcake', 'donut', 'cheese', 'berries']);
  b.at(0, 2.8, 0, rng() * TAU, food === 'berries' ? 1 : k);
  if (food === 'cheese') MODELS.cheeseWedge(b, rng, {});
  else if (food === 'berries') { for (let i = 0; i < 5; i++) { const a = i * TAU / 5; b.at(Math.cos(a) * 9, 0, Math.sin(a) * 9, a, 2.6); MODELS.pe_strawberry(b, rng, {}); b.pop(); } }
  else MODELS[food](b, rng, {});
  b.pop();
  return { rim: [21, 28.5, 2.8] };
});
// A wicker picnic basket with a checked cloth, a baguette and a bottle (picture units).
def('pe_basket', (b, rng) => {
  const w = 120, d = 80, h = 70;
  b.box(-w / 2, 0, -d / 2, w / 2, h, d / 2, '#c99a5b');
  for (let i = 0; i < 6; i++) b.box(-w / 2 - 0.8, 6 + i * 11, -d / 2 - 0.8, w / 2 + 0.8, 10 + i * 11, d / 2 + 0.8, '#a87a43');
  for (let i = 0; i < 9; i++) b.box(-w / 2 + 6 + i * 13.5, 0, d / 2, -w / 2 + 9 + i * 13.5, h, d / 2 + 1.4, '#b98a52');
  b.box(-w / 2 + 3, h, -d / 2 + 3, w / 2 - 3, h + 2, d / 2 - 3, '#6d4a33');
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) b.box(-w / 2 + 4 + i * 18.6, h + 2, -d / 2 + 4 + j * 18, -w / 2 + 4 + (i + 1) * 18.6, h + 3, -d / 2 + 4 + (j + 1) * 18, (i + j) % 2 ? C.white : C.blue);
  b.arc(0, h + 2, 0, 50, 3.4, '#a87a43', P, 0);
  b.at(-30, h, 0).rot(0, 0, 0.5).capsule([0, 0, 0], [0, 60, 0], 7, '#e2a95a').pop().pop();
  b.at(30, h, -10).cyl(0, 0, 0, 30, 8, C.green, 16).cyl(0, 0, 30, 44, 3.4, C.green, 10).cyl(0, 0, 44, 48, 3.8, C.red, 10).pop();
  return {};
});

// ================================================================= House: more garden and rooms
def('ho_bush', (b, rng, o = {}) => {
  const r = o.r || rr(rng, 30, 50), col = pick(rng, [C.leaf, C.leafD, '#4aa85a', '#6cc26a']);
  b.sph(0, r * 0.8, 0, r, col, r * 0.85, r, 14, 10);
  b.sph(r * 0.5, r * 0.6, r * 0.3, r * 0.6, tint(col, 0.1), r * 0.55, r * 0.6, 12, 8);
  if (rng() < 0.6) { const f = pick(rng, [C.pink, C.white, C.yellow, C.red, C.purple]); for (let i = 0; i < 9; i++) { const a = rng() * TAU, e = rr(rng, 0.2, 1.2); b.sph(Math.cos(a) * Math.cos(e) * r, r * 0.8 + Math.sin(e) * r * 0.8, Math.sin(a) * Math.cos(e) * r, r * 0.12, f); } }
  return { solids: [[-r, 0, -r, r, r * 1.6, r]] };
});
def('ho_flowerPot', (b, rng) => {
  const pot = pick(rng, ['#c96f4a', '#e3a07a', C.blue, C.white, C.yellow]);
  b.cone(0, 0, 0, 22, 12, 16, pot, 14); b.cyl(0, 0, 20, 24, 17, tint(pot, -0.12), 14);
  const kind = pick(rng, ['flowers', 'fern', 'herb', 'cactus']);
  if (kind === 'flowers') { b.sph(0, 30, 0, 14, C.leaf, 8, 14); const f = pick(rng, [C.red, C.pink, C.yellow, C.purple, C.white]); for (let i = 0; i < 7; i++) { const a = i * TAU / 7; b.sph(Math.cos(a) * 9, 36, Math.sin(a) * 9, 3.4, f); } }
  else if (kind === 'fern') for (let i = 0; i < 7; i++) { const a = i * TAU / 7; b.tube([0, 22, 0], [Math.cos(a) * 20, 40, Math.sin(a) * 20], 2.2, C.leafD, 5, 0.6); }
  else if (kind === 'herb') b.sph(0, 30, 0, 13, C.lime, 9, 13);
  else { b.capsule([0, 22, 0], [0, 50, 0], 7, '#4f9f58'); b.capsule([0, 34, 0], [10, 42, 0], 3.5, '#4f9f58'); }
  return { solids: [[-17, 0, -17, 17, 50, 17]] };
});
def('ho_bucketSpade', (b, rng) => {
  const col = pick(rng, [C.red, C.blue, C.yellow, C.green, C.pink]);
  b.cone(0, 0, 0, 16, 9, 11, col, 14); b.arc(0, 16, 0, 10, 0.7, tint(col, -0.2), P, 0);
  b.cyl(0, 0, 15.6, 16, 10.4, '#f3d79a', 14);
  b.at(16, 1, 4, 0.5).box(-1, 0, -12, 1, 2, 8, pick(rng, [C.yellow, C.orange, C.lime])).box(-5, 0, 8, 5, 1.6, 18, pick(rng, [C.yellow, C.orange, C.lime])).pop();
  return {};
});
def('ho_toyTruck', (b, rng) => {
  const col = pick(rng, [C.yellow, C.red, C.orange]);
  b.box(-14, 6, -10, 14, 18, 10, col); b.box(-14, 18, -10, 0, 30, 10, col); b.box(-12, 20, 10, -2, 28, 10.6, C.glass);
  b.push(new M4().makeTranslation(6, 18, 0).multiply(new M4().makeRotationZ(-0.4))); b.box(0, 0, -9, 18, 10, 9, tint(col, -0.15)); b.pop();
  for (const x of [-9, 9]) for (const z of [-11, 11]) b.push(new M4().makeTranslation(x, 6, z).multiply(new M4().makeRotationX(P / 2))).cyl(0, 0, -2.4, 2.4, 6, C.ink, 14).cyl(0, 0, -2.6, 2.6, 2.6, C.greyL, 10).pop();
  return {};
});
def('ho_scooter', (b, rng) => {
  const col = pick(rng, [C.pink, C.lime, C.sky, C.purple, C.red]);
  b.box(-6, 6, -30, 6, 9, 22, col);
  for (const z of [-28, 24]) b.push(new M4().makeTranslation(0, 5, z).multiply(new M4().makeRotationZ(P / 2))).cyl(0, 0, -2.5, 2.5, 5, C.ink, 14).pop();
  b.tube([0, 9, 22], [0, 78, 28], 1.8, C.greyL); b.tube([-16, 78, 28], [16, 78, 28], 1.8, C.ink);
  return { solids: [[-17, 0, -34, 17, 80, 32]] };
});
def('ho_skateboard', (b, rng) => {
  const col = pick(rng, [C.red, C.blue, C.purple, C.orange]);
  b.capsule([0, 6, -28], [0, 6, 28], 9.5, col);
  b.box(-9, 6.5, -28, 9, 7.2, 28, tint(col, 0.35));
  for (const z of [-20, 20]) for (const x of [-7, 7]) b.push(new M4().makeTranslation(x, 3, z).multiply(new M4().makeRotationZ(P / 2))).cyl(0, 0, -2, 2, 3, C.yellow, 10).pop();
  return {};
});
// A kids' cubby house on legs, with a slide and a ladder.
def('ho_cubby', (b, rng) => {
  const col = pick(rng, [C.yellow, C.sky, C.pink, C.lime]), roof = pick(rng, [C.red, C.blue, C.green]);
  for (const x of [-60, 60]) for (const z of [-60, 60]) b.box(x - 5, 0, z - 5, x + 5, 120, z + 5, C.woodD);
  b.box(-65, 110, -65, 65, 120, 65, C.wood);
  b.box(-60, 120, -60, 60, 200, -52, col); b.box(-60, 120, -60, -52, 200, 60, col); b.box(52, 120, -60, 60, 200, 60, col);
  b.box(-60, 120, 52, -15, 200, 60, col); b.box(25, 120, 52, 60, 200, 60, col); b.box(-15, 175, 52, 25, 200, 60, col);
  b.box(-58, 150, 60, -30, 175, 61, C.glass);
  b.push(new M4().makeTranslation(0, 242, 0).multiply(new M4().makeRotationZ(-0.62))); b.box(-4, 0, -72, 84, 7, 72, roof); b.pop();
  b.push(new M4().makeTranslation(0, 242, 0).multiply(new M4().makeRotationZ(0.62))); b.box(-84, 0, -72, 4, 7, 72, tint(roof, 0.12)); b.pop();
  for (const z of [-60, 52]) b.shape('ho_cgable', [-60, 0, 60, 0, 0, 42], 0, 200, 1, 1, z, z + 8, col);
  // slide down one side, a ladder up the other
  b.push(new M4().makeTranslation(65, 115, 20).multiply(new M4().makeRotationZ(-0.62)));
  b.box(0, -3, -24, 180, 3, 24, pick(rng, [C.red, C.green, C.blue])); b.box(0, 3, -26, 180, 14, -22, C.yellow); b.box(0, 3, 22, 180, 14, 26, C.yellow);
  b.pop();
  for (let y = 15; y < 115; y += 20) b.box(-90, y, -20, -84, y + 4, 20, C.woodL);
  b.box(-92, 0, -22, -82, 120, -18, C.woodD); b.box(-92, 0, 18, -82, 120, 22, C.woodD);
  return { solids: [[-95, 0, -70, 220, 250, 72]], tops: [[-50, 50, -50, 50, 120, 0.6, 'cubbyFloor']] };
});
def('ho_birdFeeder', (b, rng) => {
  b.cyl(0, 0, 0, 150, 2.6, C.woodD, 8);
  b.box(-20, 150, -20, 20, 154, 20, C.wood);
  b.push(new M4().makeTranslation(0, 190, 0).multiply(new M4().makeRotationZ(-0.7))); b.box(-2, 0, -24, 30, 3, 24, C.red); b.pop();
  b.push(new M4().makeTranslation(0, 190, 0).multiply(new M4().makeRotationZ(0.7))); b.box(-30, 0, -24, 2, 3, 24, tint(C.red, 0.1)); b.pop();
  for (const x of [-17, 17]) b.box(x - 1.5, 154, -1.5, x + 1.5, 178, 1.5, C.woodD);
  for (let i = 0; i < 12; i++) b.sph(rr(rng, -15, 15), 155, rr(rng, -15, 15), 1.2, '#d9b26f');
  for (let i = 0; i < 2; i++) { const bc = pick(rng, [C.blue, C.red, C.yellow, C.orange]), x = i ? 14 : -12; b.at(x, 154, i ? -10 : 12, rng() * TAU).sph(0, 4, 0, 4, bc, 3.6, 5).sph(0, 8, 4, 3, bc).cone(0, 8, 6.6, 7, 1, 0.1, C.orange, 6).pop(); }
  return { solids: [[-24, 0, -24, 24, 200, 24]] };
});
def('ho_sprinkler', (b, rng) => {
  b.cyl(0, 0, 0, 6, 8, C.yellow, 12); b.cyl(0, 0, 6, 10, 2, C.greyD, 8);
  b.glow();
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + rng(); b.curve('ho_spr' + i, [[0, 10, 0], [Math.cos(a) * 30, 40, Math.sin(a) * 30], [Math.cos(a) * 60, 10, Math.sin(a) * 60]], 0.8, '#bfe6ff', 10); }
  b.glow(false);
  return { solids: [[-12, 0, -12, 12, 12, 12]] };
});
def('ho_deckChair', (b, rng) => {
  const col = pick(rng, [C.red, C.blue, C.green, C.orange]), c2 = C.white;
  b.tube([-24, 0, 30], [-24, 60, -20], 1.6, C.woodD); b.tube([24, 0, 30], [24, 60, -20], 1.6, C.woodD);
  b.tube([-24, 0, -20], [-24, 40, 30], 1.6, C.woodD); b.tube([24, 0, -20], [24, 40, 30], 1.6, C.woodD);
  for (let i = 0; i < 4; i++) { const t0 = i / 4, t1 = (i + 1) / 4; b.push(new M4().makeTranslation(0, 40 - 30 * t0, 30 - 40 * t0).multiply(new M4().makeRotationX(-0.64))); b.box(-22, 0, 0, 22, 1, 12.5, i % 2 ? c2 : col); b.pop(); void t1; }
  return { tops: [[-18, 18, 0, 20, 22, 0.5, 'chair']], solids: [[-26, 0, -22, 26, 62, 32]] };
});
def('ho_compost', (b, rng) => {
  const col = pick(rng, [C.greyD, C.green, C.dark]);
  b.cone(0, 0, 0, 90, 45, 36, col, 18); b.cyl(0, 0, 90, 96, 40, tint(col, 0.15), 18);
  b.box(-18, 10, 40, 18, 30, 44, tint(col, -0.2));
  b.sph(-40, 8, 30, 10, '#8a5d3f', 6, 10);
  return { solids: [[-46, 0, -46, 46, 98, 46]] };
});
def('ho_chalk', (b, rng) => { // chalk drawings on the driveway
  const kinds = ['sun', 'flower', 'house', 'heart'];
  for (let i = 0; i < 3; i++) {
    const x = rr(rng, -60, 60), z = rr(rng, -60, 60), k = pick(rng, kinds), col = pick(rng, [C.pink, C.yellow, C.sky, C.lime, C.white]);
    if (k === 'sun') { b.cyl(x, z, 0, 0.3, 14, col, 18); for (let j = 0; j < 8; j++) { const a = j * TAU / 8; b.at(x + Math.cos(a) * 22, 0, z + Math.sin(a) * 22, -a).box(-6, 0, -1, 6, 0.3, 1, col).pop(); } }
    else if (k === 'flower') { for (let j = 0; j < 6; j++) { const a = j * TAU / 6; b.cyl(x + Math.cos(a) * 10, z + Math.sin(a) * 10, 0, 0.3, 7, col, 12); } b.cyl(x, z, 0, 0.35, 6, C.yellow, 12); b.box(x - 1, 0, z + 12, x + 1, 0.3, z + 40, C.lime); }
    else if (k === 'heart') { b.cyl(x - 7, z, 0, 0.3, 9, col, 14); b.cyl(x + 7, z, 0, 0.3, 9, col, 14); b.at(x, 0, z + 6, P / 4).box(-9, 0, -9, 9, 0.3, 9, col).pop(); }
    else { b.box(x - 16, 0, z - 8, x + 16, 0.3, z + 18, col); b.at(x, 0, z - 8, P / 4).box(-11, 0, -11, 11, 0.32, 11, pick(rng, [C.red, C.orange])).pop(); }
  }
  return { solids: [] };
});
def('ho_fruitTree', (b, rng) => {
  const fr = pick(rng, [C.yellow, C.orange, C.red]);
  b.cyl(0, 0, 0, 120, 9, C.woodD, 10);
  b.sph(0, 175, 0, 75, C.leafD, 62, 75, 16, 12); b.sph(40, 160, 30, 45, C.leaf, 40, 45, 14, 10); b.sph(-40, 195, -10, 45, C.leaf, 40, 45, 14, 10);
  for (let i = 0; i < 16; i++) { const a = rng() * TAU, e = rr(rng, -0.2, 1); b.sph(Math.cos(a) * Math.cos(e) * 74, 175 + Math.sin(e) * 60, Math.sin(a) * Math.cos(e) * 74, 6, fr); }
  for (let i = 0; i < 4; i++) b.sph(rr(rng, -60, 60), 4, rr(rng, -60, 60), 5, fr);
  return { solids: [[-14, 0, -14, 14, 120, 14], [-80, 110, -80, 80, 250, 80]] };
});
def('ho_ironing', (b, rng) => {
  b.tube([-30, 0, -12], [20, 82, 0], 1.4, C.greyD); b.tube([-30, 0, 12], [20, 82, 0], 1.4, C.greyD);
  b.tube([30, 0, -12], [-20, 82, 0], 1.4, C.greyD); b.tube([30, 0, 12], [-20, 82, 0], 1.4, C.greyD);
  b.capsule([-55, 85, 0], [50, 85, 0], 16, pick(rng, [C.sky, C.pink, C.mint])); b.box(-60, 82, -16, 50, 85, 16, C.white);
  b.at(30, 101, 0, 0.3).box(-10, 0, -6, 10, 4, 6, C.white).box(-6, 4, -2, 6, 10, 2, C.teal).pop();
  b.at(-30, 101, 0, 0.2).box(-14, 0, -10, 14, 1.6, 10, pick(rng, [C.red, C.blue, C.yellow])).pop();
  return { solids: [[-62, 0, -18, 62, 112, 18]] };
});
def('ho_highChair', (b, rng) => {
  const col = pick(rng, [C.white, C.wood, C.mint]);
  for (const x of [-18, 18]) for (const z of [-18, 18]) b.tube([x, 0, z], [x * 0.6, 60, z * 0.6], 1.6, col);
  b.box(-14, 60, -14, 14, 64, 14, col); b.box(-14, 64, -16, 14, 100, -12, col);
  b.box(-18, 76, 8, 18, 79, 24, col);
  b.at(0, 79, 16).cyl(0, 0, 0, 1.4, 6, C.yellow, 12).sph(0, 3, 0, 3, '#f3d38a').pop();
  return { solids: [[-22, 0, -22, 22, 100, 26]] };
});
def('ho_petBowls', (b, rng) => {
  b.box(-26, 0, -12, 26, 1, 12, pick(rng, [C.blue, C.pink, C.red]));
  b.cyl(-12, 0, 1, 7, 9, C.red, 16); b.cyl(-12, 0, 6, 6.6, 7, '#9a6a3c', 14);
  b.cyl(12, 0, 1, 7, 9, C.blue, 16); b.cyl(12, 0, 6, 6.6, 7.5, C.sky, 14);
  return { solids: [] };
});
def('ho_kidsTable', (b, rng) => {
  const col = pick(rng, [C.yellow, C.red, C.blue, C.lime]);
  b.box(-35, 44, -30, 35, 48, 30, C.white);
  for (const x of [-30, 30]) for (const z of [-25, 25]) b.cyl(x, z, 0, 44, 2.4, col, 8);
  for (const [x, z, c2] of [[0, 46, C.red], [0, -46, C.blue], [50, 0, C.green]]) { b.box(x - 13, 26, z - 13, x + 13, 29, z + 13, c2); for (const dx of [-10, 10]) for (const dz of [-10, 10]) b.cyl(x + dx, z + dz, 0, 26, 1.4, c2, 6); }
  return { tops: [[-32, 32, -27, 27, 48, 1.2, 'kidsTable']], solids: [[-64, 0, -60, 64, 48, 60]] };
});
def('ho_bathMat', (b, rng) => { b.box(-35, 0, -22, 35, 1.2, 22, pick(rng, [C.sky, C.pink, C.mint, C.yellow])); b.box(-30, 1.2, -17, 30, 1.6, 17, C.white); return { solids: [] }; });

// ---- fine detail laid on the big critter (picture units, painted-on flat things)
const flat = (b, key, pts, col, y = 0.08, h = 0.12) => b.push(new THREE.Matrix4().makeTranslation(0, y, 0).multiply(new THREE.Matrix4().makeRotationX(-P / 2))).shape(key, pts, 0, 0, 1, 1, 0, h, col).pop();
const ringPts = (r, n = 16, cx = 0, cy = 0) => { const p = []; for (let i = 0; i < n; i++) { const a = i * TAU / n; p.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } return p; };
// pen doodles in biro blue: a heart, a smiley, a spiral, a little house, a zigzag
def('pe_doodle', (b, rng) => {
  const col = pick(rng, ['#3a5bd0', '#3a5bd0', '#d0405a', '#2d8a4a']), k = pick(rng, ['heart', 'smile', 'spiral', 'house', 'zigzag', 'flower']);
  const line = (x0, z0, x1, z1) => { const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz); b.at((x0 + x1) / 2, 0.05, (z0 + z1) / 2, -Math.atan2(dz, dx)).box(-L / 2, 0, -0.17, L / 2, 0.1, 0.17, col).pop(); };
  const circ = (r, cx = 0, cz = 0, a0 = 0, a1 = TAU, n = 14) => { for (let i = 0; i < n; i++) { const t0 = a0 + (a1 - a0) * i / n, t1 = a0 + (a1 - a0) * (i + 1) / n; line(cx + Math.cos(t0) * r, cz + Math.sin(t0) * r, cx + Math.cos(t1) * r, cz + Math.sin(t1) * r); } };
  if (k === 'heart') { circ(1.2, -1.1, -0.6, P, TAU, 7); circ(1.2, 1.1, -0.6, P, TAU, 7); line(-2.3, -0.6, 0, 2.4); line(2.3, -0.6, 0, 2.4); }
  else if (k === 'smile') { circ(2.6); circ(1.4, 0, 0.2, 0.3, P - 0.3, 6); line(-1, -1, -1, -0.6); line(1, -1, 1, -0.6); }
  else if (k === 'spiral') { let pr = [0, 0]; for (let i = 1; i < 26; i++) { const a = i * 0.55, r = i * 0.11, q = [Math.cos(a) * r, Math.sin(a) * r]; line(pr[0], pr[1], q[0], q[1]); pr = q; } }
  else if (k === 'house') { line(-2, 2, 2, 2); line(-2, 2, -2, -0.5); line(2, 2, 2, -0.5); line(-2.6, -0.3, 0, -2.6); line(2.6, -0.3, 0, -2.6); line(-0.6, 2, -0.6, 0.6); line(0.6, 2, 0.6, 0.6); line(-0.6, 0.6, 0.6, 0.6); }
  else if (k === 'flower') { for (let i = 0; i < 5; i++) { const a = i * TAU / 5; circ(0.9, Math.cos(a) * 1.5, Math.sin(a) * 1.5, 0, TAU, 8); } line(0, 1.5, 0.4, 4); }
  else for (let i = 0; i < 6; i++) line(-3 + i, i % 2 ? 0.8 : -0.8, -2 + i, i % 2 ? -0.8 : 0.8);
  return {};
});
// freckles: a cluster of pale flat flecks
def('pe_freckles', (b, rng, o = {}) => {
  const col = o.col || '#d9a07a';
  for (let i = 0; i < 6; i++) { const x = rr(rng, -2.6, 2.6), z = rr(rng, -1.6, 1.6), r = rr(rng, 0.3, 0.55); b.at(x, 0, z, rng() * P).cyl(0, 0, 0, 0.08, r, col, 8, r * 0.7).pop(); }
  return {};
});
// a fur patch: a soft blob a shade off the fur, with a few strokes of fur
def('pe_furPatch', (b, rng, o = {}) => {
  const col = o.col || C.tan;
  b.cyl(0, 0, 0, 0.12, rr(rng, 3, 5), col, 16, rr(rng, 2, 3.5));
  for (let i = 0; i < 5; i++) b.at(rr(rng, -2.5, 2.5), 0.12, rr(rng, -1.6, 1.6), rr(rng, -0.4, 0.4)).box(-0.9, 0, -0.1, 0.9, 0.1, 0.1, tint(col, col === C.ink || col.startsWith('#3') ? 0.2 : -0.12)).pop();
  return {};
});
// a flat sewing button (never red: no ladybirds), with four holes and its thread
def('pe_button', (b, rng) => {
  const col = pick(rng, [C.white, C.sky, C.lime, C.lilac, C.butter]);
  b.cyl(0, 0, 0, 0.5, 2, col, 18); b.cyl(0, 0, 0.5, 0.6, 1.5, tint(col, -0.12), 16);
  b.box(-0.8, 0.6, -0.15, 0.8, 0.75, 0.15, C.ink); b.box(-0.15, 0.6, -0.8, 0.15, 0.75, 0.8, C.ink);
  return {};
});
// a sewn-on badge: a heart, a rainbow, a lightning bolt or a moon, with stitching round it
def('pe_patchBadge', (b, rng) => {
  const k = pick(rng, ['heart', 'rainbow', 'bolt', 'moon', 'flower']), bg = pick(rng, [C.white, C.navy, C.mint, C.butter]);
  flat(b, 'pe_pb_bg', ringPts(3.2, 18), bg, 0, 0.2);
  for (let i = 0; i < 16; i++) { const a = i * TAU / 16; b.at(Math.cos(a) * 2.8, 0.2, Math.sin(a) * 2.8, -a).box(-0.08, 0, -0.3, 0.08, 0.06, 0.3, C.ink).pop(); }
  if (k === 'heart') flat(b, 'pe_pb_h', [0, 1.8, -1.8, 0, -1.8, -0.9, -0.9, -1.6, 0, -0.9, 0.9, -1.6, 1.8, -0.9, 1.8, 0], C.red, 0.2, 0.1);
  else if (k === 'bolt') flat(b, 'pe_pb_b', [0.6, -2, -1.2, 0.3, 0, 0.3, -0.6, 2, 1.2, -0.3, 0, -0.3], C.yellow, 0.2, 0.1);
  else if (k === 'moon') { flat(b, 'pe_pb_m', ringPts(1.8, 16), C.yellow, 0.2, 0.1); flat(b, 'pe_pb_m2', ringPts(1.5, 16, 0.9, -0.5), bg, 0.3, 0.05); }
  else if (k === 'rainbow') [C.red, C.orange, C.yellow, C.lime, C.blue].forEach((c, i) => { for (let j = 0; j < 7; j++) { const a = P + j * P / 6, r = 2.2 - i * 0.35; b.at(Math.cos(a) * r, 0.2 + i * 0.01, Math.sin(a) * r + 0.8, -a).box(-0.2, 0, -0.32, 0.2, 0.1, 0.32, c).pop(); } });
  else for (let i = 0; i < 5; i++) { const a = i * TAU / 5; flat(b, 'pe_pb_f', ringPts(0.8, 10, Math.cos(a) * 1.1, Math.sin(a) * 1.1), C.pink, 0.2, 0.1); }
  return {};
});
// a short row of running stitches (a mended seam)
def('pe_stitches', (b, rng) => { const col = pick(rng, [C.white, C.yellow, C.ink]); for (let i = 0; i < 7; i++) b.at(-3.6 + i * 1.2, 0.05, 0, 0.5).box(-0.4, 0, -0.1, 0.4, 0.1, 0.1, col).pop(); return {}; });
// bits that end up on the rug: a paper cup with a straw, an apple core, a crust, orange peel
def('pe_cup', (b, rng) => { const col = pick(rng, [C.sky, C.pink, C.lime, C.yellow]); b.cone(0, 0, 0, 14, 5, 6.5, col, 16); b.cyl(0, 0, 14, 15, 6.6, C.white, 16); b.tube([1, 12, 0], [3, 22, 1], 0.6, pick(rng, [C.red, C.white]), 6); return {}; });
def('pe_core', (b) => { b.cyl(0, 0, 0, 6, 2, '#f6efd2', 10); b.sph(0, 0.5, 0, 3.2, C.red, 1.6, 3.2); b.sph(0, 6.2, 0, 3, C.red, 1.4, 3); b.cyl(0, 0, 7, 9, 0.4, C.brown, 5); return {}; });
def('pe_crust', (b, rng) => { b.at(0, 0, 0, rng() * P).box(-6, 0, -1, 6, 1.6, 1, '#c58b4a').pop(); return {}; });
def('pe_peel', (b, rng) => { for (let i = 0; i < 3; i++) b.at(rr(rng, -3, 3), 0, rr(rng, -3, 3), rng() * P).box(-2.4, 0, -1.2, 2.4, 0.6, 1.2, C.orange).box(-2.2, 0.6, -1, 2.2, 0.8, 1, '#fff3d6').pop(); return {}; });
// a tall wild flower with leaves (cornflower, poppy-free: no red dots)
def('pe_wildflower', (b, rng) => {
  const col = pick(rng, [C.blue, C.purple, C.white, '#fff2a8', C.pink]), h = rr(rng, 10, 16);
  b.tube([0, 0, 0], [rr(rng, -1, 1), h, rr(rng, -1, 1)], 0.3, C.leafD, 5);
  for (const s of [-1, 1]) b.at(0, h * 0.4, 0, s).sph(s * 1.6, 0, 0, 2, C.leaf, 0.25, 0.8).pop();
  b.at(0, h, 0).rot(-0.4, 0, 0);
  for (let i = 0; i < 10; i++) { const a = i * TAU / 10; b.sph(Math.cos(a) * 1.7, 0, Math.sin(a) * 1.7, 1, col, 0.3, 0.5); }
  b.sph(0, 0.3, 0, 0.8, tint(col, -0.3), 0.5, 0.8);
  b.pop().pop();
  return {};
});

// ================================================================= House: the detail pass
def('ho_tuft', (b, rng) => { // a clump of long grass
  const col = pick(rng, ['#4faa4c', '#5cb956', '#6cc562', '#3f9a4a']);
  for (let i = 0; i < 7; i++) { const a = rng() * TAU, r = rr(rng, 0, 4); b.tube([Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(a) * (r + rr(rng, 3, 7)), rr(rng, 8, 16), Math.sin(a) * (r + rr(rng, 3, 7))], 1, col, 4, 0.15); }
  return {};
});
def('ho_flowerClump', (b, rng) => { // little lawn flowers: daisies, clover, buttercups
  const kind = pick(rng, ['daisy', 'clover', 'buttercup', 'violet']);
  for (let i = 0; i < 5; i++) {
    const x = rr(rng, -8, 8), z = rr(rng, -8, 8);
    if (kind === 'clover') { for (let k = 0; k < 3; k++) { const a = k * TAU / 3; b.sph(x + Math.cos(a) * 1.8, 2, z + Math.sin(a) * 1.8, 1.9, '#4ea84f', 0.4, 1.9); } }
    else {
      b.cyl(x, z, 0, 6, 0.4, C.leafD, 4);
      const col = kind === 'daisy' ? C.white : kind === 'violet' ? C.purple : C.yellow;
      for (let k = 0; k < 6; k++) { const a = k * TAU / 6; b.sph(x + Math.cos(a) * 1.6, 6.2, z + Math.sin(a) * 1.6, 1.2, col, 0.4, 0.7); }
      b.sph(x, 6.5, z, 0.8, kind === 'daisy' ? C.yellow : C.white, 0.5, 0.8);
    }
  }
  return {};
});
def('ho_weeds', (b, rng) => { for (let i = 0; i < 5; i++) b.tube([rr(rng, -3, 3), 0, rr(rng, -3, 3)], [rr(rng, -8, 8), rr(rng, 5, 10), rr(rng, -8, 8)], 0.8, pick(rng, [C.leaf, C.lime]), 4, 0.15); if (rng() < 0.5) b.sph(0, 8, 0, 1.6, C.yellow, 0.6, 1.6); return {}; });
def('ho_stain', (b, rng) => { b.cyl(0, 0, 0, 0.2, rr(rng, 14, 26), '#8f8c86', 16, rr(rng, 10, 18)); b.cyl(rr(rng, -8, 8), rr(rng, -6, 6), 0, 0.25, rr(rng, 4, 8), '#85827c', 12); return {}; });
def('ho_crack', (b, rng) => { let x = -30, z = 0; for (let i = 0; i < 6; i++) { const nx = x + 10, nz = z + rr(rng, -6, 6); b.at((x + nx) / 2, 0, (z + nz) / 2, -Math.atan2(nz - z, 10)).box(-5.5, 0, -0.5, 5.5, 0.25, 0.5, '#6f6c66').pop(); if (rng() < 0.4) b.tube([nx, 0, nz], [nx + rr(rng, -4, 4), 6, nz + rr(rng, -4, 4)], 0.7, C.leaf, 4, 0.15); x = nx; z = nz; } return {}; });
// climbing plants along a fence or wall: leafy runs with flowers, at fence height
def('ho_vine', (b, rng, o = {}) => {
  const w = o.w || 200, h = o.h || 110, col = pick(rng, [C.leafD, '#4aa85a']), fl = pick(rng, [C.pink, C.white, C.purple, C.red, C.yellow]);
  for (let x = -w / 2 + 8; x < w / 2 - 8; x += rr(rng, 9, 15)) { const y = rr(rng, 10, h); b.sph(x, y, 0, rr(rng, 6, 11), rng() < 0.3 ? tint(col, 0.15) : col, rr(rng, 5, 9), 4, 8, 6); if (rng() < 0.45) b.sph(x + rr(rng, -4, 4), y + rr(rng, -4, 4), 4, 2.6, fl, 2.6, 1.6, 8, 5); }
  b.curve('ho_vn' + Math.floor(rng() * 4), [[-w / 2, 0, 1], [-w / 4, h * 0.7, 2], [0, h * 0.3, 2], [w / 4, h * 0.8, 2], [w / 2, h * 0.4, 1]], 0.9, '#6d4a33', 16);
  return { solids: [[-w / 2, 0, -6, w / 2, h + 10, 8]] };
});
// a chicken coop with a run and three hens pecking about
def('ho_coop', (b, rng) => {
  b.box(-60, 40, -40, 20, 110, 40, C.red); b.box(-62, 38, -42, 22, 42, 42, C.white);
  for (const x of [-56, 16]) for (const z of [-36, 36]) b.box(x - 3, 0, z - 3, x + 3, 40, z + 3, C.woodD);
  b.push(new M4().makeTranslation(-20, 140, 0).multiply(new M4().makeRotationZ(-0.65))); b.box(-3, 0, -46, 58, 5, 46, C.brown); b.pop();
  b.push(new M4().makeTranslation(-20, 140, 0).multiply(new M4().makeRotationZ(0.65))); b.box(-58, 0, -46, 3, 5, 46, tint(C.brown, 0.1)); b.pop();
  b.shape('ho_coopg', [-40, 0, 40, 0, 0, 30], -20, 110, 1, 1, 39, 41, C.red);
  b.box(-30, 60, 40, -10, 90, 41, C.ink);
  b.push(new M4().makeTranslation(-20, 40, 41).multiply(new M4().makeRotationX(0.75))); b.box(-8, 0, 0, 8, 2, 50, C.wood); b.pop();
  // the run: wire mesh on posts
  for (const [x, z] of [[20, -40], [110, -40], [110, 40], [20, 40]]) b.box(x - 2, 0, z - 2, x + 2, 70, z + 2, C.woodD);
  b.glow(); for (let x = 25; x < 110; x += 8) { b.box(x - 0.3, 0, -40, x + 0.3, 70, -39.4, C.greyL); b.box(x - 0.3, 0, 39.4, x + 0.3, 70, 40, C.greyL); } for (let z = -36; z < 40; z += 8) b.box(109.4, 0, z - 0.3, 110, 70, z + 0.3, C.greyL); b.glow(false);
  for (let i = 0; i < 3; i++) {
    const hc = pick(rng, [C.white, C.orange, C.brown, C.cream]);
    b.at(40 + i * 24, 0, rr(rng, -25, 25), rng() * TAU);
    b.sph(0, 12, 0, 8, hc, 7, 10); b.sph(0, 20, 8, 5, hc); b.cone(0, 22, 12.5, 13, 1.6, 0.1, C.orange, 6);
    b.sph(0, 26, 8, 2, C.red, 2.4, 3); b.sph(0, 16, 12, 1.4, C.red, 2, 1); b.sph(2.4, 21, 11, 0.7, C.ink); b.sph(-2.4, 21, 11, 0.7, C.ink);
    b.sph(0, 15, -8, 4, tint(hc, -0.1), 5, 3);
    for (const s of [-1, 1]) b.tube([s * 3, 6, 0], [s * 3, 0, 1], 0.6, C.orange, 4);
    b.pop();
  }
  for (let i = 0; i < 14; i++) b.sph(rr(rng, 25, 105), 0.4, rr(rng, -35, 35), 0.9, '#d9b26f');
  return { solids: [[-64, 0, -46, 112, 150, 46]], tops: [[24, 106, -36, 36, 0.4, 0.4, 'coopRun']] };
});
def('ho_hutch', (b, rng) => {
  const col = pick(rng, [C.wood, C.mint, C.sky]);
  b.box(-50, 30, -30, 50, 90, 30, col); for (const x of [-46, 46]) for (const z of [-26, 26]) b.box(x - 3, 0, z - 3, x + 3, 30, z + 3, C.woodD);
  b.box(-54, 90, -34, 54, 96, 34, C.brown);
  b.glow(); for (let x = -40; x < 0; x += 6) b.box(x - 0.3, 34, 30, x + 0.3, 86, 30.6, C.greyL); b.glow(false);
  b.box(2, 34, 30, 46, 86, 31, C.woodL);
  const rc = pick(rng, [C.white, C.tan, C.greyL]);
  b.at(-22, 30, 15, 0.4).sph(0, 7, 0, 7, rc, 6, 9).sph(0, 12, 7, 5, rc).sph(-2, 20, 5, 1.6, rc, 5, 1.2).sph(2, 20, 5, 1.6, rc, 5, 1.2).sph(0, 11, 11.5, 1, C.pink).pop();
  b.at(-30, 30, 20).sph(0, 1, 0, 4, C.orange, 1.2, 1.2).pop();
  return { solids: [[-56, 0, -36, 56, 98, 36]], tops: [[-50, 50, -30, 30, 96, 0.5, 'hutchTop']] };
});
// the dog, digging a hole in the lawn, soil flying
def('ho_digDog', (b, rng) => {
  const col = pick(rng, [C.tan, C.brown, C.white, C.wood]);
  b.cyl(14, 0, 0, 1, 16, '#6d4a33', 16); b.sph(30, 2, 4, 9, '#8a5d3f', 4, 7);
  for (let i = 0; i < 6; i++) b.sph(rr(rng, 26, 40), rr(rng, 6, 20), rr(rng, -8, 12), rr(rng, 1.2, 2.2), '#7a5238');
  b.push(new M4().makeRotationZ(0.35));
  b.sph(0, 18, 0, 13, col, 9, 9); b.sph(12, 24, 0, 8, col); b.sph(19, 22, 0, 3.6, tint(col, 0.4), 3, 3.4); b.sph(22, 23, 0, 1.4, C.ink);
  for (const s of [-1, 1]) { b.sph(12, 27, s * 6, 3, tint(col, -0.3), 6, 2.4); b.sph(15, 26, s * 3, 1, C.ink); }
  b.pop();
  for (const [x, z] of [[-8, -6], [-8, 6], [10, -6], [10, 6]]) b.capsule([x, 12, z], [x + 2, 2, z], 3, col);
  b.capsule([-12, 22, 0], [-20, 34, 0], 2, col);
  return { solids: [[-24, 0, -14, 44, 40, 16]] };
});
def('ho_miniGoal', (b, rng) => {
  const col = pick(rng, [C.white, C.orange, C.blue]);
  b.tube([-60, 0, 0], [-60, 70, 0], 2.4, col); b.tube([60, 0, 0], [60, 70, 0], 2.4, col); b.tube([-60, 70, 0], [60, 70, 0], 2.4, col);
  b.tube([-60, 0, -50], [60, 0, -50], 1.6, col); b.tube([-60, 70, 0], [-60, 0, -50], 1.6, col); b.tube([60, 70, 0], [60, 0, -50], 1.6, col);
  b.glow(); for (let x = -50; x <= 50; x += 12) b.tube([x, 70, 0], [x, 0, -50], 0.3, C.white, 3); b.glow(false);
  return { solids: [[-64, 0, -54, 64, 74, 4]] };
});
def('ho_cricket', (b, rng) => {
  for (const x of [-6, 0, 6]) b.cyl(x, 0, 0, 70, 1.5, C.woodL, 6);
  b.box(-8, 70, -1, 8, 72, 1, C.wood);
  b.at(40, 0, 30, rng()).box(-6, 0, -30, 6, 4, 30, C.woodL).box(-2, 0, 30, 2, 4, 55, C.ink).pop();
  b.sph(20, 4, 50, 4, C.red);
  return { solids: [[-10, 0, -4, 60, 74, 90]] };
});
def('ho_rake', (b, rng) => {
  b.at(0, 1.5, 0, rng() * TAU).tube([0, 0, -70], [0, 0, 60], 1.4, C.woodL, 6).box(-24, -1.5, 60, 24, 1.5, 64, pick(rng, [C.green, C.red, C.greyD])).pop();
  return {};
});
def('ho_spade', (b, rng) => {
  b.at(0, 2, 0, rng() * TAU).tube([0, 0, -50], [0, 0, 40], 1.6, C.woodL, 6).box(-9, -1, 40, 9, 1, 62, C.greyL).box(-7, -1, -58, 7, 2, -50, C.ink).pop();
  return {};
});
def('ho_firePit', (b, rng) => {
  b.cyl(0, 0, 0, 20, 42, C.greyD, 22); b.cyl(0, 0, 18, 21, 36, C.ink, 20);
  for (let i = 0; i < 4; i++) b.at(0, 22, 0, i * P / 2 + 0.3).tube([-18, 0, 0], [18, 4, 0], 3, C.woodD, 6).pop();
  for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.7; b.push(new M4().makeTranslation(Math.cos(a) * 75, 0, Math.sin(a) * 75).multiply(new M4().makeRotationY(-a))); b.box(-14, 0, -30, 14, 40, 30, C.woodD); b.box(-14, 40, -30, 14, 44, 30, C.wood); b.pop(); }
  return { solids: [[-90, 0, -90, 90, 44, 90]], tops: [[-12, 12, 60, 85, 44, 0.4, 'parkBench']] };
});
def('ho_hammock', (b, rng) => {
  const col = pick(rng, [C.orange, C.teal, C.pink]);
  for (const x of [-110, 110]) { b.tube([x, 0, -30], [x * 0.85, 120, 0], 3, C.greyD, 8); b.tube([x, 0, 30], [x * 0.85, 120, 0], 3, C.greyD, 8); }
  for (let i = 0; i < 10; i++) { const t = (i + 0.5) / 10, x = -90 + 180 * t, y = 70 - Math.sin(t * P) * 30; b.box(x - 9.5, y, -26, x + 9.5, y + 2, 26, i % 2 ? col : C.white); }
  b.tube([-94, 120, 0], [-90, 72, 0], 0.6, C.ink); b.tube([94, 120, 0], [90, 72, 0], 0.6, C.ink);
  return { solids: [[-115, 0, -32, 115, 125, 32]], tops: [[-50, 50, -20, 20, 44, 0.5, 'hammock', 1]] };
});
