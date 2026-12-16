// Cute cartoon animal office workers: big round heads, round bodies, stubby limbs, smiles
// and rosy cheeks, built from smooth spheres and rounded rods so they read as soft and
// curvy rather than blocky. Facing +z, origin on the floor between the feet.
import { THREE } from './gl.js';
import { C, def, pick, rr, tint } from './kit.js';

const M4 = THREE.Matrix4;
const P = Math.PI;

const SPECIES = ['cat', 'bear', 'bunny', 'mouse', 'dog', 'pig', 'frog', 'fox', 'panda', 'cat', 'bunny', 'bear'];
const FUR = {
  cat: [C.orange, C.grey, C.cream, C.dark, C.tan], bear: [C.brown, C.woodD, C.tan], bunny: [C.white, C.cream, C.greyL, C.tan],
  mouse: [C.grey, C.greyL, C.tan], dog: [C.tan, C.brown, C.white, C.wood], pig: [C.pink], frog: [C.green, C.lime],
  fox: [C.orange], panda: [C.white],
};
const SHIRT = [C.red, C.blue, C.green, C.yellow, C.purple, C.orange, C.teal, C.pink, C.white, C.sky, C.lime, C.lilac, C.mint];
const PANTS = [C.navy, C.greyD, C.dark, C.brown, C.blue, C.slate];
const S_HI = [18, 12], S_MD = [12, 8], S_LO = [8, 5];

// Dress code for the level being built: null (office clothes) or 'elf' (Santa's workshop).
let THEME = null;
export function setCritterTheme(t) { THEME = t; }
// Levels where glasses are among the things to find turn critters' glasses off, so a
// pair on someone's face is never mistaken for one that can be found.
let NO_GLASSES = false;
export function setCritterGlasses(on) { NO_GLASSES = !on; }
const ELF_SHIRT = [C.green, C.red, '#2f8a4e', C.green, '#c8423c'];
const ELF_PANTS = [C.red, C.green, C.brown, '#2f8a4e', C.dark];

// pose: 'stand' | 'wave' | 'sit' | 'carry' | 'phone', or 'use' with o.use = the object type
// being used (mug, scissors, pen, stapler, keyboard). A critter using something leaves a
// 'hand_<type>' slot where that object goes, held big and clear in front of its tummy.
// Hand spots, in the critter's own coordinates for a standing critter: [x, y, z, turn, scale].
const PY = 34;
export const HOLD = {
  mug: [4, PY + 21, 23, 0, 1.35],
  scissors: [1, PY + 22, 25, Math.PI, 1.55],
  pen: [-2, PY + 21.7, 25, Math.PI - 0.35, 1.35],
  stapler: [-1, PY + 20.4, 25, 0.35, 1.35],
  keyboard: [0, PY + 19.5, 24, 0, 1],
  bell: [21, PY + 27, 15, 0.5, 1.4], // rung up beside the head
  cocoaMug: [4, PY + 21, 23, 0, 1.35],
  phone: [0, PY + 23, 22, P / 2, 1.4], // reading a phone held in both paws
  balloon: [31, PY + 21, 8, 0, 1], // holding a balloon's ribbon out to the side
  vaseFlowers: [0, PY + 14, 30, 0, 1], // carrying flowers in front
  teddy: [0, PY + 10, 22, 0, 1.1], // hugged to the tummy
  toyCar: [0, PY + 22, 25, P / 2, 1.6], // held up in both paws
  priceGun: [17, PY + 24, 22, -0.4, 1.3], // pricing stock
  // [x, y, z, turn, scale, tilt about x, tilt about z]; held in both paws unless the
  // pose below says otherwise
  rubiksCube: [0, PY + 22, 23, 0.5, 1.4],
  rubberDuck: [0, PY + 14, 24, 0, 1.3],
  gingerbread: [11, PY + 31, 21, 0, 1.4, P / 2, 0], // about to take a bite
  toyDrum: [0, PY + 4, 23, 0, 1.4],
  snowmanToy: [0, PY + 14, 25, 0, 1.0],
  jackInBox: [0, PY + 12, 25, 0, 0.9],
  apple: [12, PY + 29, 20, 0, 1.4],
  soccerBall: [0, PY + 16, 25, 0, 1.6],
  lunchbox: [0, PY + 15, 25, 0, 1.1],
  clipboard: [0, PY + 22, 24, 0, 1.4, -0.7, 0],
  stethoscope: [12, PY + 20, 22, 0.4, 1.3],
  yarnBall: [0, PY + 14, 25, 0, 1.2],
  gameController: [0, PY + 22, 24, 0, 1.7],
  remote: [10, PY + 24, 22, -0.5, 1.4],
  globeDesk: [0, PY + 12, 25, 0.785, 1.0],
  trophyStar: [0, PY + 22, 24, 0.785, 1.0], // held up proudly
  grapes: [0, PY + 16, 25, 0, 1.4],
};
function critter(b, rng, pose, o = {}) {
  const santa = !!o.santa, elf = THEME === 'elf' && !santa;
  const sp = santa ? 'bear' : o.sp || pick(rng, SPECIES), fur = santa ? C.tan : pick(rng, FUR[sp]);
  const light = sp === 'panda' ? C.white : tint(fur, 0.5);
  const dark = sp === 'panda' ? C.ink : tint(fur, -0.3);
  let shirt = pick(rng, SHIRT), pants = pick(rng, PANTS);
  const paw = sp === 'panda' ? C.ink : fur;
  if (elf) { shirt = pick(rng, ELF_SHIRT); pants = pick(rng, ELF_PANTS.filter((c) => c !== shirt)); }
  if (santa) { shirt = C.red; pants = C.red; }
  if (o.scrubs) { shirt = o.scrubs; pants = o.scrubs; }
  if (o.coat) { shirt = C.white; pants = pick(rng, [C.navy, C.greyD, C.dark]); }
  const sit = pose === 'sit' || !!o.seated; // seated: sitting down while using something
  const py = sit ? 54 : 34; // pelvis
  const sph = (x, y, z, rx, col, ry = rx, rz = rx, s = S_MD) => b.sph(x, y, z, rx, col, ry, rz, s[0], s[1]);

  // ---- legs and feet
  const shoe = pick(rng, [C.ink, C.dark, C.red, C.white, C.brown, paw]);
  for (const s of [-1, 1]) {
    if (sit) {
      b.capsule([s * 7.5, py, 2], [s * 7.5, py - 1, 24], 6.5, pants);
      b.capsule([s * 7.5, py - 1, 25], [s * 7.5, 9, 27], 5.8, pants);
      sph(s * 7.5, 4.5, 30, 5.8, shoe, 4.2, 7.5);
    } else {
      b.capsule([s * 7.5, py - 2, 0], [s * 7.5, 8, 1], 6.2, pants);
      sph(s * 7.5, 4, 4, 6, shoe, 4.2, 8);
    }
  }
  // ---- body: round hips and a round tummy
  sph(0, py + 3, 0, 15.5, pants, 11, 13.5, S_HI);
  sph(0, py + 18, 0, 16.5, shirt, 17, 14, S_HI);
  if (!elf && !santa && !['frog', 'pig'].includes(sp) && rng() < 0.5) sph(0, py + 16, 9.5, 9, tint(shirt, 0.35), 10, 4.5);
  if (santa) { // fur trim, black belt with a buckle
    b.cyl(0, 0, py + 4, py + 9, 17.2, C.white, 22, 14.6);
    b.cyl(0, 0, py + 13, py + 18, 17.6, C.ink, 22, 15);
    b.box(-4, py + 12.4, 14.4, 4, py + 18.6, 15.6, '#f2c14e');
    b.box(-2.2, py + 18.6, 12.6, 2.2, py + 33, 14.4, C.white);
  }
  if (elf) { // pointed elf collar
    const cc = shirt === C.green || shirt === '#2f8a4e' ? C.red : C.green;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * P * 2 + 0.2;
      b.push(new M4().makeTranslation(Math.sin(a) * 10, py + 32.5, Math.cos(a) * 9).multiply(new M4().makeRotationY(a)).multiply(new M4().makeRotationX(0.9)));
      b.cone(0, 0, 0, 8, 3.2, 0.05, i % 2 ? cc : C.white, 4);
      b.pop();
    }
  }
  if (o.coat) { // doctor's white coat: open front, long tails
    b.box(-17, py - 4, -14, 17, py + 10, 14, C.white);
    b.box(-3, py - 4, 13, 3, py + 30, 15.5, tint(shirt, -0.08));
    b.box(6, py + 22, 13.6, 12, py + 26, 14.4, C.sky);
  }
  if (o.apron) { // shop staff: a green apron and a name badge
    sph(0, py + 13, 10.5, 13.5, '#3fa463', 17, 6, S_HI);
    b.box(-2, py + 26, 8, 2, py + 36, 12.5, '#3fa463');
    b.box(4, py + 24, 13.8, 10, py + 28, 14.6, C.yellow);
  }
  if (o.backpack) { // a school bag on the back
    const bc = pick(rng, [C.red, C.blue, C.yellow, C.green, C.purple, C.pink, C.orange]);
    b.box(-11, py + 8, -24, 11, py + 34, -12, bc);
    b.box(-9, py + 10, -26, 9, py + 22, -24, tint(bc, 0.25));
    for (const s of [-1, 1]) b.box(s * 9 - 1.5, py + 14, -13, s * 9 + 1.5, py + 34, 13.5, tint(bc, -0.2));
  }
  const tie = !elf && !santa && !o.apron && !o.kid && rng() < 0.3;
  if (tie) {
    const tc = pick(rng, [C.red, C.navy, C.yellow, C.green, C.pink]);
    b.push(new M4().makeTranslation(0, py + 30, 12.6).multiply(new M4().makeRotationX(-0.45)));
    b.sph(0, 0, 0, 2.2, tc, 1.8, 1.2, 8, 5);
    b.shape('tie', [-1, 0, 1, 0, 1.6, -9, 0, -12, -1.6, -9], 0, -1.6, 1.4, 1, 0, 0.9, tc);
    b.pop();
  } else if (rng() < 0.5) {
    for (const s of [-1, 1]) b.at(s * 3.4, py + 32.5, 10.5, -s * 0.5).sph(0, 0, 0, 3.6, C.white, 1.4, 2.6, 10, 6).pop();
  }
  // ---- arms
  const sh = [15, py + 27, 0];
  let hands;
  switch (pose) {
    case 'sit': hands = [[-11, py + 20, 25], [11, py + 20, 25]]; break;
    case 'wave': hands = [[-20, py + 6, 6], [25, py + 48, 6]]; break;
    case 'carry': hands = [[-13, py + 18, 20], [13, py + 18, 20]]; break;
    case 'push': hands = [[-15, py + 52, 27], [15, py + 52, 27]]; break;
    case 'phone': hands = [[-20, py + 6, 6], [13, py + 46, 15]]; break;
    case 'use':
      switch (o.use) {
        case 'mug': case 'cocoaMug': hands = [[-6, py + 20, 22], [14.5, py + 26, 23]]; break; // left paw under the mug, right on its handle
        case 'scissors': hands = [[-17, py + 21, 24], [14.5, py + 23, 25.5]]; break;
        case 'pen': hands = [[-15, py + 19, 24], [13, py + 24.5, 30]]; break;
        case 'stapler': hands = [[-13, py + 18, 24], [7.5, py + 26, 25]]; break;
        case 'keyboard': hands = [[-24, py + 20.5, 24], [24, py + 20.5, 24]]; break;
        case 'phone': hands = [[-9, py + 24, 22], [9, py + 24, 22]]; break;
        case 'teddy': hands = [[-12, py + 22, 22], [12, py + 22, 22]]; break;
        case 'toyCar': hands = [[-10, py + 24, 25], [10, py + 24, 25]]; break;
        case 'priceGun': hands = [[-20, py + 6, 5], [19, py + 27, 22]]; break;
        case 'balloon': hands = [[-20, py + 6, 5], [31, py + 24, 8]]; break;
        case 'vaseFlowers': hands = [[-9, py + 20, 30], [9, py + 20, 30]]; break;
        case 'bell': hands = [[-20, py + 6, 5], [22.6, py + 40.5, 15.5]]; break;
        case 'gingerbread': case 'apple': case 'stethoscope': case 'remote': { const h = HOLD[o.use]; hands = [[-20, py + 6, 5], [h[0] + 2, py + (h[1] - PY) - 3, h[2]]]; break; }
        case 'toyDrum': hands = [[-9, py + 28, 26], [9, py + 28, 26]]; break; // drumming
        default: { // both paws either side of the thing
          const h = HOLD[o.use];
          hands = h ? [[h[0] - 11, py + (h[1] - PY) + 4, h[2]], [h[0] + 11, py + (h[1] - PY) + 4, h[2]]] : [[-20, py + 6, 5], [20, py + 6, 5]];
        }
      }
      break;
    default: hands = [[-20, py + 6, 5], [20, py + 6, 5]];
  }
  hands.forEach((h, i) => {
    const s = i ? 1 : -1;
    b.capsule([s * sh[0], sh[1], sh[2]], h, 5, shirt);
    sph(...h, 5.6, paw, 5.2, 5.6);
  });
  if (pose === 'carry') {
    if (rng() < 0.5) { b.box(-14, py + 14, 15, 14, py + 34, 34, C.card); b.box(-14.2, py + 33.8, 22, 14.2, py + 34.2, 26, C.cardD); }
    else for (let i = 0; i < 4; i++) b.at(rr(rng, -1, 1), py + 21 + i * 2.4, 24, rr(rng, -0.15, 0.15)).box(-11, 0, -7, 11, 2.3, 7, pick(rng, [C.yellow, C.blue, C.red, C.green, C.paper])).pop();
  }
  if (pose === 'phone') b.box(10, py + 48, 14, 15, py + 58, 16, pick(rng, [C.dark, C.pink, C.white]));
  if (pose === 'use') {
    if (o.use === 'scissors') { // a sheet of paper being cut, with a cut line
      b.at(-16, py + 21.2, 25, 0.15).box(-8, 0, -8, 7, 0.5, 8, C.paper).box(-1, 0.5, -0.3, 7, 0.7, 0.3, C.greyL).pop();
    } else if (o.use === 'pen') { // a clipboard to write on
      b.at(-4, py + 20, 25, 0.1);
      b.box(-12, 0, -9, 12, 1.2, 9, C.wood).box(-10.5, 1.2, -8, 10.5, 1.6, 8, C.paper);
      b.box(-4, 1.2, -9.5, 4, 2.6, -6.5, C.metal);
      for (let i = 0; i < 4; i++) b.box(-8, 1.6, -4 + i * 3, rr(rng, 0, 7), 1.75, -3.4 + i * 3, C.greyL);
      b.pop();
    } else if (o.use === 'stapler') { // a stack of papers being stapled
      b.at(-4, py + 17.5, 25, 0.2);
      for (let i = 0; i < 4; i++) b.box(-11 + rr(rng, -0.6, 0.6), i * 0.7, -8 + rr(rng, -0.6, 0.6), 11, i * 0.7 + 0.7, 8, i % 2 ? C.paper : C.white);
      b.pop();
    }
  }

  // ---- head
  const hy = py + 54, hz = 2, R = 23;
  sph(0, hy, hz, R, fur, R * 0.94, R * 0.92, [22, 15]);
  const fz = (x, y) => hz + Math.sqrt(Math.max(0, R * R * 0.85 - x * x - y * y)); // roughly the face surface
  // eyes: big shiny ovals
  const eyeY = hy + 1, eyeX = 8;
  const sleepy = rng() < 0.08;
  for (const s of [-1, 1]) {
    const ez = fz(eyeX, 1) + 0.6;
    if (sp === 'panda') sph(s * (eyeX + 0.6), eyeY - 0.5, ez - 1.3, 5.4, C.ink, 6.4, 2.4);
    if (sleepy) b.arc(s * eyeX, eyeY + 1, ez + 0.4, 2.6, 0.55, C.ink, 2.4, P / 2 - 1.2);
    else {
      sph(s * eyeX, eyeY, ez, 2.9, C.ink, 3.7, 1.6);
      sph(s * eyeX - 1, eyeY + 1.5, ez + 1.2, 1.05, C.white, 1.05, 0.5, S_LO);
      sph(s * eyeX + 1, eyeY - 1.4, ez + 1.2, 0.5, C.white, 0.5, 0.3, S_LO);
    }
    // rosy cheeks
    sph(s * 14.5, hy - 6, fz(14.5, -6) - 0.2, 3.6, C.rose, 2.4, 1.1, S_LO);
  }
  // muzzle, nose and smile
  const muz = ['dog', 'bear', 'fox', 'mouse', 'panda', 'cat'].includes(sp);
  const mz = fz(0, -7);
  if (muz) sph(0, hy - 7, mz - 2.6, sp === 'fox' || sp === 'mouse' ? 6.5 : 8, light, 5.6, 5);
  if (sp === 'pig') {
    b.push(new M4().makeTranslation(0, hy - 6, mz - 1.5).multiply(new M4().makeRotationX(P / 2)));
    b.cyl(0, 0, 0, 3.4, 6, tint(fur, -0.1), 18, 4.6);
    b.pop();
    for (const s of [-1, 1]) sph(s * 2, hy - 6, mz + 1.95, 0.9, tint(fur, -0.45), 1.3, 0.3, S_LO);
    b.arc(0, hy - 12, fz(0, -12) + 0.3, 2.6, 0.5, C.ink, 2.2);
  } else if (sp === 'frog') {
    b.arc(0, hy - 2, fz(0, -6) + 0.2, 9, 0.7, C.ink, 2.2);
  } else {
    const nz = muz ? mz + 2.2 : fz(0, -3) + 0.6;
    const ny = muz ? hy - 4.5 : hy - 3.5;
    sph(0, ny, nz, 2.4, sp === 'bunny' || sp === 'mouse' ? C.pink : C.ink, 1.7, 1.4, S_LO);
    b.arc(-1.6, ny - 2.6, nz - 0.6, 1.6, 0.42, C.ink, 2.4);
    b.arc(1.6, ny - 2.6, nz - 0.6, 1.6, 0.42, C.ink, 2.4);
    if (rng() < 0.35) sph(0, ny - 5, nz - 1, 1.6, C.pink, 1.3, 0.8, S_LO);
  }
  // ---- ears
  for (const s of [-1, 1]) {
    switch (sp) {
      case 'cat': case 'fox':
        b.push(new M4().makeTranslation(s * 12.5, hy + 18, 0).multiply(new M4().makeRotationZ(-s * 0.42)));
        b.cone(0, 0, -3, 12, 7.5, 0.18, fur, 14);
        b.sph(0, 9.6, 0, 1.4, fur, 1.4, 1.4, 8, 5);
        b.push(new M4().makeTranslation(0, 0, 2.6)); b.cone(0, 0, -1, 9, 4.2, 0.12, sp === 'fox' ? C.white : C.pink, 12); b.pop();
        b.pop();
        break;
      case 'bear': case 'panda':
        sph(s * 15.5, hy + 16.5, -1, 7.2, dark, 7.2, 4.5);
        sph(s * 15.2, hy + 16.2, 2.4, 4, sp === 'panda' ? C.ink : light, 4, 2);
        break;
      case 'bunny':
        b.push(new M4().makeTranslation(s * 7.5, hy + 18, -2).multiply(new M4().makeRotationZ(-s * (0.12 + rng() * 0.25))));
        sph(0, 15, 0, 6, fur, 17, 4);
        sph(0, 15, 2.6, 3.2, C.pink, 12, 1.6);
        b.pop();
        break;
      case 'mouse':
        sph(s * 18, hy + 14, -2, 11.5, fur, 11.5, 3);
        sph(s * 18, hy + 14, 0.4, 7.5, C.pink, 7.5, 1.2);
        break;
      case 'dog':
        b.push(new M4().makeTranslation(s * 20, hy + 4, 0).multiply(new M4().makeRotationZ(s * 0.25)));
        sph(0, -6, 0, 6.5, dark, 13, 4.5);
        b.pop();
        break;
      case 'pig':
        b.push(new M4().makeTranslation(s * 13, hy + 18, 4).multiply(new M4().makeRotationX(0.5)).multiply(new M4().makeRotationZ(-s * 0.3)));
        sph(0, 0, 0, 5, fur, 7.5, 2.4);
        b.pop();
        break;
      case 'frog':
        sph(s * 10, hy + 17, 6, 8, fur, 7.5, 7.5, S_HI);
        break;
      default: break;
    }
  }
  if (sp === 'frog') for (const s of [-1, 1]) {
    sph(s * 10, hy + 18, 12.6, 4.6, C.white, 4.6, 2.2);
    sph(s * 10, hy + 18, 14.6, 2.4, C.ink, 2.8, 1.1);
    sph(s * 9, hy + 19.4, 15.6, 0.8, C.white, 0.8, 0.4, S_LO);
  }
  // ---- tails
  const tb = sit ? -10 : -12;
  switch (sp) {
    case 'cat': b.at(0, py, tb).curve('ctail', [[0, 0, 0], [0, 2, -10], [4, 14, -16], [9, 26, -12], [8, 31, -6]], 2.6, fur, 18).sph(8, 31, -6, 2.6, fur, 2.6, 2.6, 8, 6).pop(); break;
    case 'fox': b.push(new M4().makeTranslation(0, py + 4, tb - 10).multiply(new M4().makeRotationX(-0.9))); sph(0, 0, 0, 7, fur, 14, 7); sph(0, 12, 0, 4.5, C.white, 5, 4.5); b.pop(); break;
    case 'bunny': sph(0, py + 2, tb - 2, 6, C.white, 6, 6); break;
    case 'mouse': b.at(0, py - 2, tb).curve('mtail', [[0, 0, 0], [3, -6, -8], [-4, -10, -16], [2, -8, -24]], 1, C.pink, 14).pop(); break;
    case 'pig': b.at(0, py + 4, tb - 2).ring(0, 0, 0, 2.4, 0.7, C.pink, 12).pop(); break;
    case 'dog': b.capsule([0, py + 6, tb], [0, py + 16, tb - 8], 2.4, fur); break;
    case 'bear': case 'panda': sph(0, py + 2, tb - 1, 4, sp === 'panda' ? C.ink : fur, 4, 4, S_LO); break;
    default: break;
  }
  // ---- accessories
  const acc = elf || santa ? 2 : rng();
  if (elf || santa) { // floppy pointed hat with a fur band and a pompom
    const hc = santa ? C.red : pick(rng, shirt === C.red || shirt === '#c8423c' ? [C.green, '#2f8a4e'] : [C.red, '#c8423c']);
    const lean = (rng() < 0.5 ? -1 : 1) * rr(rng, 0.35, 0.6);
    b.cyl(0, 0, hy + 8, hy + 15, R * 0.97, santa ? C.white : tint(hc, 0.55), 22);
    b.push(new M4().makeTranslation(0, hy + 14, hz).multiply(new M4().makeRotationZ(lean)));
    b.cone(0, 0, 0, santa ? 26 : 34, R * 0.9, 0.06, hc, 16);
    sph(0, santa ? 27 : 35, 0, 4.6, C.white, 4.6, 4.6, S_LO);
    b.pop();
    if (santa) { // beard and moustache
      sph(0, hy - 13, hz + 12, 15, C.white, 12, 9, S_HI);
      for (const s of [-1, 1]) sph(s * 5, hy - 6.5, fz(0, -6) + 1.5, 5.5, C.white, 2.8, 2.4);
      for (const s of [-1, 1]) b.ring(s * eyeX, eyeY, fz(eyeX, 1) + 1.8, 4.2, 0.6, '#f2c14e', 16);
    }
  } else if (acc < 0.18 && sp !== 'frog' && !NO_GLASSES) { // round glasses
    for (const s of [-1, 1]) b.ring(s * eyeX, eyeY, fz(eyeX, 1) + 1.8, 4.6, 0.7, C.ink, 16);
    b.box(-3.4, eyeY + 0.4, fz(0, 1) + 0.4, 3.4, eyeY + 1.4, fz(0, 1) + 1.4, C.ink);
  } else if (acc < 0.34) { // bow
    const col = pick(rng, [C.red, C.pink, C.yellow, C.purple, C.teal]);
    b.push(new M4().makeTranslation(9, hy + 17, 8).multiply(new M4().makeRotationZ(-0.4)));
    sph(-4, 0, 0, 4.4, col, 3, 2); sph(4, 0, 0, 4.4, col, 3, 2); sph(0, 0, 0.5, 2, tint(col, -0.15), 2, 2, S_LO);
    b.pop();
  } else if (acc < 0.44) { // beanie
    const col = pick(rng, [C.red, C.yellow, C.teal, C.purple, C.orange]);
    sph(0, hy + 9, hz, R * 0.96, col, R * 0.62, R * 0.94, S_HI);
    b.ringFlat(0, hy + 9, hz, R * 0.93, 2.2, tint(col, -0.15), 24);
    sph(0, hy + 24, hz, 4.2, C.white, 4.2, 4.2, S_LO);
  } else if (acc < 0.52) { // headphones
    const col = pick(rng, [C.dark, C.red, C.white, C.pink]);
    b.arc(0, hy + 3, hz, R + 1.5, 1.4, col, P, 0);
    for (const s of [-1, 1]) b.push(new M4().makeTranslation(s * (R + 1), hy - 1, hz).multiply(new M4().makeRotationZ(P / 2))).cyl(0, 0, -3, 3, 6, col, 16).pop();
  } else if (acc < 0.6) { // flower
    const col = pick(rng, [C.pink, C.yellow, C.white]);
    for (let i = 0; i < 5; i++) { const a = i * P * 2 / 5; sph(-13 + Math.cos(a) * 2.8, hy + 13 + Math.sin(a) * 2.8, fz(13, 13) - 1, 2.2, col, 2.2, 1.2, S_LO); }
    sph(-13, hy + 13, fz(13, 13), 1.6, C.yellow, 1.6, 1.2, S_LO);
  }
  if (o.mask) { // surgeon's mask and cap
    sph(0, hy - 6, fz(0, -6) - 1.5, 11, C.sky, 7, 4);
    sph(0, hy + 10, hz, R * 0.95, o.scrubs || C.sky, R * 0.55, R * 0.93, S_HI);
  }
  const top = hy + R + (elf ? 32 : sp === 'bunny' ? 34 : sp === 'cat' || sp === 'fox' ? 14 : 8);
  const out = { tops: [], solids: [[-24, 0, -24, 24, top, sit ? 36 : 24]] };
  if (pose === 'use' && HOLD[o.use]) {
    const h = HOLD[o.use];
    out.solids.push([o.use === 'keyboard' ? -32 : -26, py + 12, 10, o.use === 'keyboard' ? 32 : 26, py + 36, 42]);
    out.slots = { ['hand_' + o.use]: [[h[0], h[1] - PY + py, h[2], h[3], h[4], h[5] || 0, h[6] || 0]] };
    // if no object to find ends up in its hands, it holds this instead
    out.fallback = { mug: 'cupcake', cocoaMug: 'cupcake', keyboard: 'pizzaBox', bell: 'lantern', phone: 'shoppingList', vaseFlowers: 'cupcake', teddy: 'rubberDuck', toyCar: 'toyRobot', priceGun: 'notepad', gingerbread: 'cupcake', toyDrum: 'present', snowmanToy: 'presentSmall', jackInBox: 'presentSmall', rubiksCube: 'book', rubberDuck: 'book', soccerBall: 'book', trophyStar: 'book', globeDesk: 'book', stethoscope: 'notepad', grapes: 'book', apple: 'sandwich', lunchbox: 'book', clipboard: 'notepad', remote: 'book', gameController: 'book', yarnBall: 'book' }[o.use] || null;
  }
  return out;
}
def('critter', (b, rng, o) => critter(b, rng, 'stand', o));
def('critterWave', (b, rng, o) => critter(b, rng, 'wave', o));
def('critterSit', (b, rng, o) => critter(b, rng, 'sit', o));
def('critterCarry', (b, rng, o) => critter(b, rng, 'carry', o));
def('critterPhone', (b, rng, o) => critter(b, rng, 'phone', o));
// Children: the same critters, smaller, often with a school bag.
const kid = (pose, bag, use) => (b, rng, o = {}) => {
  b.push(new M4().makeScale(0.7, 0.7, 0.7));
  const r = critter(b, rng, pose, { ...o, kid: true, backpack: bag && rng() < 0.6, use });
  b.pop();
  r.solids = r.solids.map((s) => s.map((v) => v * 0.7));
  if (r.slots) for (const k of Object.keys(r.slots)) r.slots[k] = r.slots[k].map((sl) => [sl[0] * 0.7, sl[1] * 0.7, sl[2] * 0.7, sl[3], (sl[4] || 1) * 0.7, sl[5] || 0, sl[6] || 0]);
  return r;
};
def('kid', kid('stand', true));
def('kidWave', kid('wave', true));
def('kidSit', kid('sit', false));
def('kidCarry', kid('carry', false));
def('kidUse_teddy', kid('use', false, 'teddy')); // a child hugging a teddy (a small one)
def('kidUse_toyCar', kid('use', false, 'toyCar'));
for (const t of ['apple', 'soccerBall', 'lunchbox', 'rubberDuck', 'snowmanToy', 'gingerbread', 'gameController', 'teddy', 'trophyStar', 'globeDesk']) {
  def('kidUse_' + t, kid('use', false, t));
  def('kidSitUse_' + t, (b, rng, o = {}) => kid('use', false, t)(b, rng, { ...o, seated: true }));
}
def('critterPush', (b, rng, o) => critter(b, rng, 'push', o));
def('critterNurse', (b, rng, o) => critter(b, rng, 'stand', { ...o, scrubs: '#5cb8c9' }));
def('critterNurseCarry', (b, rng, o) => critter(b, rng, 'carry', { ...o, scrubs: '#5cb8c9' }));
def('critterDoctor', (b, rng, o) => critter(b, rng, 'stand', { ...o, coat: true }));
def('critterDoctorSit', (b, rng, o) => critter(b, rng, 'sit', { ...o, coat: true }));
def('critterSurgeon', (b, rng, o) => critter(b, rng, 'stand', { ...o, scrubs: '#5aa58a', mask: true }));
def('critterStaff', (b, rng, o) => critter(b, rng, 'stand', { ...o, apron: true }));
def('critterGuard', (b, rng, o) => critter(b, rng, 'stand', { ...o, scrubs: '#2f3b55' }));
def('critterStaffSit', (b, rng, o) => critter(b, rng, 'sit', { ...o, apron: true }));
def('critterStaffCarry', (b, rng, o) => critter(b, rng, 'carry', { ...o, apron: true }));
def('santaSit', (b, rng, o) => critter(b, rng, 'sit', { ...o, santa: true }));
def('santaWave', (b, rng, o) => critter(b, rng, 'wave', { ...o, santa: true }));
for (const t of Object.keys(HOLD)) {
  def('critterUse_' + t, (b, rng, o) => critter(b, rng, 'use', { ...o, use: t, apron: o?.apron ?? t === 'priceGun', scrubs: o?.scrubs ?? (t === 'clipboard' ? '#5cb8c9' : undefined), coat: o?.coat ?? t === 'stethoscope' }));
  def('critterSitUse_' + t, (b, rng, o) => critter(b, rng, 'use', { ...o, use: t, seated: true }));
}
