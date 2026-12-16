// Santa's workshop: the three objects to find (candy canes, jingle bells, gingerbread men)
// and everything else in the Christmas level. Same rules as the other kits: origin on the
// floor at the centre of the footprint, front facing +z, wall items with their back at z = 0.
//
// Nothing else in the level may look like the objects to find: no other striped or hooked
// sticks (no striped poles, no candy-cane decorations), nothing else small, gold and
// bell-shaped (baubles are never gold, harnesses have no bells), and no other flat brown
// figures (no teddies, round cookies only).
import { THREE } from './gl.js';
import { C, MODELS, TARGET_INFO, def, partsBox, pick, rr, tint } from './kit.js';
import { SHAPES } from './kit-decor.js';

const M4 = THREE.Matrix4;
const P = Math.PI;

export const X = {
  gold: '#f2c14e', goldD: '#cf9a2c', ginger: '#c97f40', gingerD: '#a1602c', pine: '#3f9d5a', pineD: '#2c7a45', pineL: '#5cb86c',
  snow: '#f3f7ff', brick: '#c9654b', brickD: '#a24b36', hay: '#edc964', hayD: '#c9a23f', velvet: '#d6403a', velvetD: '#a92f2b',
  berry: '#d9333c', night: '#6f8fc9', choc: '#7a4a2b', flame: '#ffb03b', flameL: '#ffe37a',
};
const GIFT = [C.red, C.green, C.blue, C.purple, C.pink, C.teal, C.yellow, C.orange, C.white, C.sky, X.velvet, X.pine];
const RIBBON = [C.red, C.white, C.yellow, C.green, C.pink, C.blue, X.gold];
const BAUBLE = [C.red, C.blue, C.purple, C.pink, C.teal, C.metal, C.white, C.orange]; // never gold: gold is for bells
const TOYCOL = [C.red, C.blue, C.yellow, C.green, C.purple, C.orange, C.teal, C.pink];

// ================================================================= the objects to find
TARGET_INFO.candyCane = { label: 'Candy canes', icon: { rot: -0.6 } };
TARGET_INFO.bell = { label: 'Bells', icon: { rot: 0.785 } };
TARGET_INFO.gingerbread = { label: 'Gingerbread', icon: { rot: 0.3 } };

// A striped candy cane lying flat: a straight stick with a hook, red and white bands.
const CANE = (() => {
  const pts = [];
  for (let i = 0; i <= 8; i++) pts.push([-8 + i * 1.375, 0]);
  for (let i = 1; i <= 7; i++) { const t = (i / 7) * P; pts.push([3 + 3 * Math.sin(t), -3 + 3 * Math.cos(t)]); }
  pts.push([1.7, -6.1]);
  return pts;
})();
def('candyCane', (b, rng) => {
  const r = 1.3, y = r, band = rng() < 0.5 ? C.red : '#e8303a';
  b.inkGroup(); // one outline round the whole cane, so the stripes stay bright
  for (let i = 0; i < CANE.length - 1; i++) b.capsule([CANE[i][0], y, CANE[i][1]], [CANE[i + 1][0], y, CANE[i + 1][1]], r, i % 2 ? C.white : band);
  b.inkGroup(false);
  return {};
});

// A golden jingle bell standing up, with a ribbon bow on top (bow facing the front).
def('bell', (b, rng) => {
  b.lathe('bell', [0.01, 0.9, 3.6, 0.9, 4.5, 0.05, 4.3, 1.3, 3.2, 2.9, 2.8, 4.4, 2.7, 5.5, 2.2, 6.7, 1.2, 7.3, 0.01, 7.5], X.gold, 20);
  b.ringFlat(0, 1.4, 0, 4.15, 0.38, X.goldD, 20);
  b.sph(0, 0.8, 0, 1.35, X.goldD);
  b.ring(0, 8.1, 0, 1.0, 0.35, X.goldD, 10);
  const bow = rng() < 0.75 ? C.red : X.pine;
  for (const s of [-1, 1]) b.sph(s * 2.1, 8.5, 0.9, 2.1, bow, 1.3, 0.8);
  b.sph(0, 8.4, 1.3, 0.95, tint(bow, -0.15));
  b.tube([0, 8.2, 1.6], [-1.5, 5.8, 3.1], 0.45, bow, 8);
  b.tube([0, 8.2, 1.6], [1.4, 5.6, 3.1], 0.45, bow, 8);
  return { face: true };
});

// A gingerbread man lying flat (head towards the back), with white icing and sweet buttons.
const GMAN = [-1.7, -3.4, -6, -3.3, -6.9, -2.6, -6.6, -1.6, -5.6, -1.3, -2.7, -1.2, -2.9, 2.0, -4.7, 5.4, -4.5, 6.6, -3.2, 7.1, -1.9, 6.5, 0, 3.5,
  1.9, 6.5, 3.2, 7.1, 4.5, 6.6, 4.7, 5.4, 2.9, 2.0, 2.7, -1.2, 5.6, -1.3, 6.6, -1.6, 6.9, -2.6, 6, -3.3, 1.7, -3.4];
def('gingerbread', (b, rng) => {
  const g = rng() < 0.5 ? '#a8582a' : '#b8622c', h = 1.5, t = h + 0.2;
  b.inkGroup();
  b.cyl(0, -6.3, 0, h, 3.3, g, 18);
  b.slab('gman', GMAN, 0, h, g);
  const ice = C.white, wave = (pts) => { for (let i = 0; i < pts.length - 2; i += 2) b.tube([pts[i], t, pts[i + 1]], [pts[i + 2], t, pts[i + 3]], 0.32, ice, 6); };
  for (const s of [-1, 1]) {
    wave([s * 5.0, -3.2, s * 5.6, -2.8, s * 5.0, -2.3, s * 5.6, -1.8, s * 5.0, -1.4]);
    wave([s * 4.6, 4.7, s * 3.9, 5.3, s * 3.4, 4.6, s * 2.7, 5.1]);
    b.sph(s * 1.15, t, -6.9, 0.6, C.ink, 0.6, 0.3, 8, 5);
    b.sph(s * 2.2, t - 0.1, -5.6, 0.6, C.rose, 0.6, 0.2, 8, 5);
  }
  wave([-1.3, -5.2, -0.5, -4.75, 0.5, -4.75, 1.3, -5.2]);
  const bt = [C.red, X.pine, C.white, C.yellow, C.blue];
  for (const z of [-1.9, 0.2, 2.2]) b.sph(0, t, z, 0.8, pick(rng, bt), 0.45, 0.8, 8, 5);
  b.inkGroup(false);
  return {};
});

// ================================================================= small things for surfaces
// A wrapped present with a ribbon and a bow. o: w, d, h
def('present', (b, rng, o = {}) => {
  const w = o.w || rr(rng, 9, 22), d = o.d || w * rr(rng, 0.7, 1.1), h = o.h || rr(rng, 7, 18);
  const col = o.col || pick(rng, GIFT), rib = pick(rng, RIBBON.filter((c) => c !== col));
  b.box(-w / 2, 0, -d / 2, w / 2, h - 2, d / 2, col);
  b.box(-w / 2 - 0.5, h - 2.6, -d / 2 - 0.5, w / 2 + 0.5, h, d / 2 + 0.5, tint(col, 0.08));
  const rw = Math.max(1, w * 0.09);
  b.box(-rw, -0.01, -d / 2 - 0.25, rw, h - 2.65, d / 2 + 0.25, rib);
  b.box(-w / 2 - 0.25, -0.01, -rw, w / 2 + 0.25, h - 2.65, rw, rib);
  b.box(-rw, h - 2.65, -d / 2 - 0.75, rw, h + 0.2, d / 2 + 0.75, rib);
  b.box(-w / 2 - 0.75, h - 2.65, -rw, w / 2 + 0.75, h + 0.2, rw, rib);
  if (rng() < 0.45) { // spots on the front
    const sc = tint(col, col === C.white ? -0.25 : 0.45);
    for (let i = 0; i < 4; i++) b.sph(rr(rng, -w / 2 + 2, w / 2 - 2), rr(rng, 2, h - 4), d / 2 + 0.05, Math.min(1.4, w * 0.07), sc, Math.min(1.4, w * 0.07), 0.2, 8, 5);
  }
  const bs = Math.max(1.6, Math.min(w, d) * 0.16);
  for (const s of [-1, 1]) b.at(0, h + bs * 0.55, 0, s * 0.5).sph(s * bs, 0, 0, bs, rib, bs * 0.7, bs * 0.45).pop();
  b.sph(0, h + bs * 0.45, 0, bs * 0.45, tint(rib, -0.15));
  return { tops: [] };
});
def('presentSmall', (b, rng) => MODELS.present(b, rng, { w: rr(rng, 6, 11), h: rr(rng, 5, 9) }));

// Toys (the workshop makes them)
def('toySoldier', (b, rng, o = {}) => {
  const s = o.s || 1, coat = pick(rng, [C.red, C.blue, X.pine]);
  b.push(new M4().makeScale(s, s, s));
  b.cyl(0, 0, 0, 2, 4, C.dark, 12);
  for (const x of [-1.6, 1.6]) b.box(x - 1.2, 2, -1.2, x + 1.2, 9, 1.2, C.navy);
  b.box(-3, 9, -2.2, 3, 17, 2.2, coat);
  b.box(-0.4, 10, 2.2, 0.4, 17, 2.5, X.gold);
  for (const x of [-3.8, 3.8]) b.box(x - 0.8, 10, -1, x + 0.8, 16.5, 1, coat);
  b.cyl(0, 0, 17, 22, 2.6, C.peach, 12);
  b.sph(-0.9, 19.8, 2.5, 0.4, C.ink, 0.4, 0.2, 6, 4); b.sph(0.9, 19.8, 2.5, 0.4, C.ink, 0.4, 0.2, 6, 4);
  b.box(-1.6, 17.6, 2.3, 1.6, 18.6, 2.8, C.white);
  b.cyl(0, 0, 22, 29, 2.8, C.dark, 12);
  b.cyl(0, 0, 22.5, 23.5, 3.0, X.gold, 12);
  b.pop();
  return {};
});
def('rockingHorse', (b, rng, o = {}) => {
  const s = o.s || 1, col = pick(rng, [C.white, C.tan, C.brown, C.pink, C.sky]);
  b.push(new M4().makeScale(s, s, s));
  for (const z of [-4, 4]) b.at(0, 0, z, 0).arc(0, 14.4, 0, 13, 0.9, C.red, 1.6).pop();
  for (const [x, z] of [[-6, -3.5], [6, -3.5], [-6, 3.5], [6, 3.5]]) b.tube([x, 2.5, z], [x * 0.6, 10, z * 0.7], 0.8, col, 6);
  b.sph(0, 12, 0, 9, col, 4.5, 4);
  b.tube([6, 13, 0], [9, 19, 0], 2.4, col, 8);
  b.sph(10.5, 20, 0, 4, col, 3, 3);
  b.sph(13.6, 19, 0, 1.8, tint(col, -0.12));
  b.sph(11.5, 21, 2.6, 0.6, C.ink, 0.6, 0.3, 6, 4); b.sph(11.5, 21, -2.6, 0.6, C.ink, 0.6, 0.3, 6, 4);
  b.box(4, 18, -0.8, 9, 23, 0.8, pick(rng, [C.yellow, C.brown, C.dark]));
  b.box(-4, 15.5, -4.3, 3, 16.8, 4.3, C.red);
  b.tube([-9, 13, 0], [-12, 9, 0], 1.1, pick(rng, [C.yellow, C.brown, C.dark]), 6);
  b.pop();
  return {};
});
def('toyTrain', (b, rng) => {
  const c = pick(rng, [C.red, C.blue, C.green]);
  b.box(-6, 2, -3, 4, 7, 3, c);
  b.box(-6, 7, -3, -1, 12, 3, tint(c, -0.15));
  b.box(-6.5, 12, -3.5, -0.5, 13, 3.5, C.dark);
  b.cyl(2, 0, 7, 11, 1.2, C.dark, 8);
  for (const x of [-4, 2]) for (const z of [-3.3, 3.3]) b.at(x, 2, z, 0).rot(P / 2, 0, 0).cyl(0, 0, -0.6, 0.6, 2, C.yellow, 10).pop().pop();
  b.box(4, 2, -2.6, 6, 4, 2.6, C.yellow);
  return {};
});
def('toyDrum', (b, rng) => {
  const c = pick(rng, [C.red, C.blue, C.green, C.yellow]);
  b.cyl(0, 0, 0, 9, 6, c, 16);
  b.cyl(0, 0, 9, 9.6, 6.2, C.white, 16);
  b.cyl(0, 0, -0.1, 1, 6.3, C.white, 16);
  for (let i = 0; i < 6; i++) { const a = i * P / 3; b.tube([Math.sin(a) * 6.1, 1, Math.cos(a) * 6.1], [Math.sin(a + P / 3) * 6.1, 9, Math.cos(a + P / 3) * 6.1], 0.25, X.gold, 6); }
  b.tube([-2, 10.2, -2], [4, 11, 4], 0.5, C.woodL, 6); b.sph(4, 11, 4, 1, C.white);
  return {};
});
def('toyBlocks', (b, rng) => {
  const n = 3 + Math.floor(rng() * 3);
  for (let i = 0; i < n; i++) {
    const x = i < 3 ? (i - 1) * 4.6 : (i - 3.5) * 4.6, y = i < 3 ? 0 : 4.4, c = pick(rng, TOYCOL);
    b.at(x, y, rr(rng, -0.5, 0.5), rr(rng, -0.3, 0.3)).box(-2.2, 0, -2.2, 2.2, 4.4, 2.2, c).box(-1.2, 1.2, 2.2, 1.2, 3.2, 2.45, C.white).pop();
  }
  return {};
});
def('toyBall', (b, rng) => {
  const c = pick(rng, TOYCOL);
  b.sph(0, 5, 0, 5, c, 5, 5, 14, 10);
  b.ring(0, 5, 0, 5.02, 0.5, C.white, 14);
  b.at(0, 5, 0, 0).rot(0, P / 2, 0).ring(0, 0, 0, 5.02, 0.5, C.white, 14).pop().pop();
  return {};
});
def('jackInBox', (b, rng) => {
  const c = pick(rng, TOYCOL);
  b.box(-5, 0, -5, 5, 10, 5, c);
  b.box(-5.2, 10, -5.5, 5.2, 10.8, 0, tint(c, -0.15));
  b.at(0, 10, -5, 0).rot(-1.9, 0, 0).box(-5.2, 0, -0.4, 5.2, 10, 0.4, tint(c, -0.15)).pop().pop();
  for (let i = 0; i < 4; i++) b.ringFlat(0, 11 + i * 1.6, 0, 2.2, 0.35, C.metal, 10);
  b.sph(0, 19, 0, 3.4, C.white);
  b.cone(0, 0, 21.5, 26, 2.4, 0.1, C.red, 8);
  b.sph(0, 26.3, 0, 0.9, C.yellow);
  b.sph(-1.2, 19.4, 3.1, 0.45, C.ink, 0.45, 0.2, 6, 4); b.sph(1.2, 19.4, 3.1, 0.45, C.ink, 0.45, 0.2, 6, 4);
  b.sph(0, 18.4, 3.3, 0.8, C.red, 0.8, 0.5, 6, 4);
  return { face: true };
});
def('snowmanToy', (b, rng) => {
  b.sph(0, 4, 0, 4.4, C.white); b.sph(0, 10, 0, 3.2, C.white); b.sph(0, 14.4, 0, 2.4, C.white);
  b.cone(0, 0, 14.4, 14.5, 0.1, 0.1, C.white, 4);
  b.push(new M4().makeTranslation(0, 14.4, 2).multiply(new M4().makeRotationX(P / 2))); b.cone(0, 0, 0, 2.6, 0.5, 0.05, C.orange, 6); b.pop();
  b.sph(-0.8, 15, 2.1, 0.35, C.ink, 0.35, 0.2, 6, 4); b.sph(0.8, 15, 2.1, 0.35, C.ink, 0.35, 0.2, 6, 4);
  b.cyl(0, 0, 16.2, 16.7, 3, C.dark, 12); b.cyl(0, 0, 16.7, 19.5, 2, C.dark, 12);
  b.ringFlat(0, 12.3, 0, 2.6, 0.7, pick(rng, [C.red, C.blue, X.pine]), 12);
  return { face: true };
});
def('ornamentBox', (b, rng) => {
  b.box(-10, 0, -7, 10, 4, 7, C.card);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) b.sph(-6.6 + i * 6.6, 4.6, -3.2 + j * 6.4, 2.7, pick(rng, BAUBLE));
  return {};
});
def('pineCones', (b, rng) => {
  b.lathe('pbowl', [0.01, 0, 6, 0, 8, 3.5, 8.3, 4, 0.01, 4], C.woodD, 16);
  for (let i = 0; i < 5; i++) b.at(rr(rng, -3.5, 3.5), 4.5, rr(rng, -3.5, 3.5), rng() * 6).sph(0, 0, 0, 1.9, C.brown, 3, 1.9).sph(0, 1.6, 0, 1.3, tint(C.brown, 0.15)).pop();
  b.sph(-3, 5.5, 3, 1, X.berry); b.sph(-2, 5.8, 3.8, 1, X.berry);
  return {};
});
def('poinsettia', (b, rng) => {
  b.cone(0, 0, 0, 7, 4.5, 5.5, pick(rng, [C.white, C.red, C.cream]), 12);
  b.cyl(0, 0, 7, 7.4, 5.2, C.brown, 12);
  for (let i = 0; i < 6; i++) { const a = i * P / 3; b.at(Math.sin(a) * 4, 9, Math.cos(a) * 4, a).sph(0, 0, 0, 2.2, X.pineD, 1, 4.5).pop(); }
  for (let i = 0; i < 7; i++) { const a = i * P * 2 / 7 + 0.3; b.at(Math.sin(a) * 3, 11, Math.cos(a) * 3, a).sph(0, 0, 0, 1.8, X.berry, 0.9, 4).pop(); }
  b.sph(0, 11.8, 0, 1.1, C.yellow);
  return {};
});
def('tinyTree', (b, rng, o = {}) => {
  const h = o.h || rr(rng, 26, 40), r = h * 0.38, pot = pick(rng, [C.red, C.white, C.card, X.pine]);
  b.cone(0, 0, 0, h * 0.18, r * 0.42, r * 0.5, pot, 12);
  b.cyl(0, 0, h * 0.18, h * 0.26, 1.4, C.brown, 8);
  for (let i = 0; i < 3; i++) b.cone(0, 0, h * (0.24 + i * 0.22), h * (0.24 + i * 0.22) + h * 0.36, r * (1 - i * 0.26), r * 0.1, i % 2 ? X.pine : X.pineL, 12);
  for (let i = 0; i < 7; i++) { const a = rng() * P * 2, k = rr(rng, 0.3, 0.8); b.sph(Math.sin(a) * r * (1 - k * 0.7), h * (0.3 + k * 0.5), Math.cos(a) * r * (1 - k * 0.7), Math.max(0.8, h * 0.035), pick(rng, BAUBLE)); }
  b.at(0, h * 0.98, 0, 0).shape('star', SHAPES.STAR, 0, 0, h * 0.11, h * 0.11, -0.6, 0.6, C.yellow).pop();
  return { face: true };
});
def('lantern', (b, rng) => {
  const c = pick(rng, [C.dark, C.red, X.pine, C.metal]);
  b.box(-4, 0, -4, 4, 1.5, 4, c);
  for (const [x, z] of [[-3.5, -3.5], [3.5, -3.5], [-3.5, 3.5], [3.5, 3.5]]) b.box(x - 0.5, 1.5, z - 0.5, x + 0.5, 12, z + 0.5, c);
  b.box(-3.2, 1.5, -3.2, 3.2, 12, 3.2, C.glass);
  b.cyl(0, 0, 1.5, 6, 1.4, C.cream, 10);
  b.cone(0, 0, 6, 8.5, 0.7, 0.05, X.flame, 6);
  b.cone(0, 0, 12, 15, 5, 0.6, c, 4);
  b.ring(0, 16, 0, 1.4, 0.35, c, 8);
  return {};
});
def('milkGlass', (b) => {
  b.lathe('milkg', [0.01, 0, 2.6, 0, 2.9, 9, 0.01, 9], C.white, 14);
  b.cyl(0, 0, 9, 9.3, 2.7, C.glass, 14);
  return {};
});
def('cocoaMug', (b, rng) => {
  const col = pick(rng, [C.red, X.pine, C.blue, C.orange, C.purple]);
  b.cyl(0, 0, 0, 8, 3.6, col, 16);
  b.cyl(0, 0, 8, 8.2, 3.2, X.choc, 16);
  for (let i = 0; i < 3; i++) b.box(-1.6 + i * 1.1, 8.2, -1 + (i % 2), -0.6 + i * 1.1, 9.1, 0 + (i % 2), C.white);
  b.ring(4, 4.5, 0, 2, 0.6, col, 10);
  return {};
});
def('cookiePlate', (b, rng) => { // round cookies only
  b.cyl(0, 0, 0, 0.8, 9, C.white, 18);
  for (let i = 0; i < 5; i++) { const a = i * P * 2 / 5; b.cyl(Math.sin(a) * 4.5, Math.cos(a) * 4.5, 0.8, 2, 2.6, pick(rng, [C.tan, X.choc, C.woodL]), 12); }
  b.cyl(0, 0, 2, 3.2, 2.6, C.tan, 12);
  return {};
});
def('mixingBowl', (b, rng) => {
  const c = pick(rng, [C.white, C.sky, C.mint, C.rose]);
  b.lathe('mbowl', [0.01, 0, 6, 0, 10, 6, 10.6, 7, 9.6, 7, 5.6, 1, 0.01, 1], c, 20);
  b.sph(0, 5, 0, 7.6, C.tan, 1.6, 7.6);
  b.tube([2, 4, -2], [9, 16, -6], 0.7, C.woodL, 6);
  b.sph(1.5, 4.5, -1.5, 1.8, C.woodL, 0.6, 1.4);
  return {};
});
def('rollingPin', (b, rng) => {
  b.push(new M4().makeTranslation(0, 2.3, 0).multiply(new M4().makeRotationY(rng() * P)).multiply(new M4().makeRotationZ(P / 2)));
  b.cyl(0, 0, -9, 9, 2.3, C.woodL, 12);
  b.cyl(0, 0, -14, -9, 0.9, C.wood, 8); b.cyl(0, 0, 9, 14, 0.9, C.wood, 8);
  b.pop();
  return {};
});
def('flourBag', (b, rng) => {
  b.box(-5, 0, -3.5, 5, 13, 3.5, C.paper);
  b.box(-5.05, 5, -3.55, 5.05, 9, 3.55, pick(rng, [C.blue, C.red, X.pine]));
  b.box(-4.8, 13, -0.8, 4.8, 15, 0.8, C.paper);
  return {};
});
def('sprinkleJar', (b, rng) => {
  b.cyl(0, 0, 0, 8, 3, C.glass, 12);
  b.cyl(0, 0, 0.2, 5.5, 2.7, pick(rng, [C.pink, C.yellow, C.sky, C.lime]), 12);
  b.cyl(0, 0, 8, 9.5, 3.2, pick(rng, [C.red, X.pine, C.white]), 12);
  return {};
});
def('letterPile', (b, rng) => {
  const n = 4 + Math.floor(rng() * 5);
  for (let i = 0; i < n; i++) b.at(rr(rng, -3, 3), i * 0.45, rr(rng, -2, 2), rr(rng, -0.6, 0.6))
    .box(-7.5, 0, -4.5, 7.5, 0.45, 4.5, pick(rng, [C.white, C.paper, C.cream, C.sky, C.rose]))
    .box(3.5, 0.45, -3.6, 6, 0.55, -1.6, pick(rng, [C.red, C.blue, X.pine])).pop();
  return {};
});
def('niceList', (b, rng) => { // Santa's long list, half unrolled
  b.box(-6, 0, -16, 6, 0.3, 14, C.paper);
  for (let i = 0; i < 9; i++) b.box(-4.5, 0.3, -14 + i * 3, rr(rng, -1, 4.5), 0.45, -13.4 + i * 3, i % 3 === 2 ? C.red : C.greyD);
  b.at(0, 2, -17, 0).rot(0, 0, P / 2).cyl(0, 0, -6.5, 6.5, 2, C.paper, 12).pop().pop();
  b.at(0, 1.4, 15, 0).rot(0, 0, P / 2).cyl(0, 0, -6.5, 6.5, 1.4, C.paper, 12).pop().pop();
  b.tube([0, 0.4, 2], [12, 0.6, 9], 0.45, pick(rng, [C.red, C.dark]), 6);
  return {};
});
def('quill', (b) => {
  b.cyl(0, 0, 0, 3, 2.4, C.dark, 12); b.cyl(0, 0, 3, 3.3, 2.6, C.dark, 12);
  b.tube([0, 3, 0], [3, 16, 1], 0.4, C.white, 6);
  b.at(2.2, 12, 0.7, 0.3).sph(0, 0, 0, 1.6, C.white, 4.5, 0.5).pop();
  return {};
});
def('hammer', (b, rng) => {
  b.at(0, 0, 0, rng() * P * 2);
  b.box(-1, 0, -9, 1, 1.6, 4, C.woodL);
  b.box(-3.6, 0, 4, 3.6, 2.6, 7, C.greyD);
  b.pop();
  return {};
});
def('screwdriver', (b, rng) => {
  b.at(0, 1.1, 0, rng() * P * 2).rot(0, 0, P / 2);
  b.cyl(0, 0, -6, 0, 1.1, pick(rng, [C.red, C.yellow, C.blue]), 8);
  b.cyl(0, 0, 0, 7, 0.35, C.metal, 6);
  b.pop().pop();
  return {};
});
def('paintPot', (b, rng) => {
  const c = pick(rng, TOYCOL);
  b.cyl(0, 0, 0, 7, 3.8, C.metal, 14);
  b.cyl(0, 0, 2, 5.5, 3.85, c, 14);
  b.cyl(0, 0, 7, 7.2, 3.4, c, 14);
  b.tube([0, 7, 0], [rr(rng, 1, 3), 15, rr(rng, -1, 1)], 0.5, C.woodL, 6);
  return {};
});
def('woodBits', (b, rng) => {
  for (let i = 0; i < 4; i++) b.at(rr(rng, -4, 4), i * 1.2, rr(rng, -3, 3), rr(rng, -0.8, 0.8)).box(-8, 0, -2, 8, 1.2, 2, pick(rng, [C.woodL, C.wood, C.tan])).pop();
  b.cyl(6, 5, 0, 3, 1.5, C.wood, 8);
  return {};
});
def('screwJar', (b, rng) => {
  b.cyl(0, 0, 0, 7, 3, C.glass, 12);
  b.cyl(0, 0, 0.2, 4, 2.7, C.metal, 12);
  b.cyl(0, 0, 7, 8.4, 3.2, pick(rng, [C.red, C.blue]), 12);
  return {};
});
def('ribbonSpool', (b, rng) => {
  const c = pick(rng, RIBBON);
  b.cyl(0, 0, 0, 3, 4, c, 14);
  b.cyl(0, 0, 3, 3.3, 1.5, C.card, 10);
  b.box(3.8, 0, -1, 10, 0.25, 1, c);
  return {};
});
def('paperRoll', (b, rng) => { // wrapping paper lying down
  const c = pick(rng, GIFT), L = rr(rng, 20, 30);
  b.at(0, 2.6, 0, rng() * P).rot(0, 0, P / 2);
  b.cyl(0, 0, -L / 2, L / 2, 2.6, c, 12);
  b.ringFlat(0, 0, 0, 2.62, 0.3, rng() < 0.5 ? C.white : C.yellow, 12);
  b.pop().pop();
  return {};
});
def('giftTags', (b, rng) => {
  for (let i = 0; i < 3; i++) b.at(rr(rng, -2, 2), i * 0.3, rr(rng, -2, 2), rr(rng, -0.6, 0.6)).box(-3, 0, -2, 3, 0.3, 2, pick(rng, [C.white, C.cream, C.rose])).pop();
  b.tube([-3, 1, 0], [-6, 1, 1.5], 0.2, C.red, 4);
  return {};
});
def('stockingSmall', (b, rng) => { // a finished stocking waiting to be hung, lying down
  const c = pick(rng, [C.red, X.pine, C.blue]);
  b.box(-2.5, 0, -8, 2.5, 2, 3, c);
  b.box(-2.5, 0, 1.5, 7, 2, 5.5, c);
  b.box(-3, 0, -10.5, 3, 2.4, -7.5, C.white);
  return {};
});

// ================================================================= furniture
// Workbench: wooden top, drawers, a vice, a pegboard of tools on the back.
def('workbench', (b, rng, o = {}) => {
  const w = o.w || 170, d = 70, top = C.woodL, frame = o.frame || C.wood;
  b.box(-w / 2, 80, -d / 2, w / 2, 86, d / 2, top);
  for (const x of [-w / 2 + 6, w / 2 - 6]) for (const z of [-d / 2 + 6, d / 2 - 6]) b.box(x - 4, 0, z - 4, x + 4, 80, z + 4, frame);
  b.box(-w / 2 + 6, 14, -d / 2 + 6, w / 2 - 6, 18, d / 2 - 6, frame);
  b.box(-w / 2 + 10, 58, -d / 2 + 8, -w / 2 + 50, 80, d / 2 - 2, tint(frame, 0.1));
  for (const y of [62, 71]) b.box(-w / 2 + 12, y, d / 2 - 2, -w / 2 + 48, y + 7, d / 2 - 1, tint(frame, 0.18)), b.box(-w / 2 + 27, y + 2.5, d / 2 - 1, -w / 2 + 33, y + 4.5, d / 2 + 1, C.greyD);
  // wood offcuts on the low shelf
  for (let i = 0; i < 3; i++) b.box(-w / 2 + 60 + i * 24, 18, -10, -w / 2 + 78 + i * 24, 18 + rr(rng, 3, 9), 12, pick(rng, [C.woodL, C.tan, C.wood]));
  // vice
  b.box(w / 2 - 30, 86, d / 2 - 12, w / 2 - 8, 96, d / 2 - 2, C.blue);
  b.box(w / 2 - 30, 86, d / 2 - 2, w / 2 - 8, 96, d / 2 + 4, C.blue);
  b.tube([w / 2 - 19, 90, d / 2 + 4], [w / 2 - 19, 90, d / 2 + 12], 0.9, C.metal, 6);
  // pegboard with tools
  b.box(-w / 2 + 2, 86, -d / 2, w / 2 - 2, 150, -d / 2 + 3, C.card);
  for (let i = 0; i < 6; i++) {
    const x = -w / 2 + 18 + i * (w - 36) / 5, k = i % 3;
    if (k === 0) { b.box(x - 1, 102, -d / 2 + 3, x + 1, 124, -d / 2 + 4.5, C.woodL); b.box(x - 5, 124, -d / 2 + 3, x + 5, 130, -d / 2 + 5, C.greyD); }
    else if (k === 1) { b.box(x - 1.3, 104, -d / 2 + 3, x + 1.3, 128, -d / 2 + 4.2, C.metal); b.ring(x, 131, -d / 2 + 3.6, 3, 1, C.metal, 10); }
    else { b.box(x - 1.5, 112, -d / 2 + 3, x + 1.5, 126, -d / 2 + 5, pick(rng, [C.red, C.yellow])); b.box(x - 0.4, 98, -d / 2 + 3, x + 0.4, 112, -d / 2 + 4, C.metal); }
  }
  b.box(-w / 2 + 2, 150, -d / 2, w / 2 - 2, 152, -d / 2 + 14, frame);
  for (let i = 0; i < 4; i++) b.cyl(-w / 2 + 20 + i * (w - 40) / 3, -d / 2 + 7, 152, 160, 3.5, C.glass, 10).cyl(-w / 2 + 20 + i * (w - 40) / 3, -d / 2 + 7, 152.2, 156, 3.2, pick(rng, [C.metal, C.red, C.yellow, C.woodL]), 10);
  return {
    tops: [[-w / 2 + 3, w / 2 - 32, -d / 2 + 6, d / 2 - 3, 86, 1]],
    solids: [[-w / 2, 0, -d / 2, w / 2, 86, d / 2 + 12], [-w / 2, 86, -d / 2, w / 2, 160, -d / 2 + 14]],
  };
});

// Shelf unit full of finished toys; gaps left over are tops.
// (no drums, ducks, snowmen or jack-in-the-boxes: those are objects to find in this level)
const SHELF_TOYS = ['toyRobot', 'dinoToy', 'toyCar', 'rubiksCube', 'toySoldier', 'rockingHorse', 'toyTrain', 'toyBlocks', 'toyBall', 'present', 'presentSmall', 'ornamentBox'];
def('toyShelf', (b, rng, o = {}) => {
  const w = o.w || 120, h = o.h || 175, d = 36, col = o.col || pick(rng, [C.red, C.woodL, X.pine, C.white]);
  b.box(-w / 2, 0, -d / 2, -w / 2 + 3, h, d / 2, col);
  b.box(w / 2 - 3, 0, -d / 2, w / 2, h, d / 2, col);
  b.box(-w / 2, 0, -d / 2, w / 2, h, -d / 2 + 2, tint(col, -0.15));
  const levels = 4, step = (h - 4) / levels, tops = [];
  for (let i = 0; i <= levels; i++) {
    const y = 2 + i * step;
    b.box(-w / 2 + 3, y - 2.5, -d / 2 + 2, w / 2 - 3, y, d / 2, col);
    if (i === levels) { tops.push([-w / 2 + 2, w / 2 - 2, -d / 2 + 2, d / 2 - 2, y, 0.8, 'shelfTop']); break; }
    let x = -w / 2 + 5;
    const gapAt = rr(rng, -w / 2 + 10, w / 2 - 30), gapW = rr(rng, 20, 30);
    while (x < w / 2 - 10) {
      if (x > gapAt && x < gapAt + gapW) { x = gapAt + gapW; continue; }
      const name = pick(rng, SHELF_TOYS);
      const i0 = b.parts.length;
      b.at(x + 6, y, rr(rng, -3, 3), rr(rng, -0.3, 0.3) + (name === 'jackInBox' || name === 'snowmanToy' ? 0 : P / 2 * Math.floor(rng() * 2)));
      MODELS[name](b, rng, { s: 0.9 });
      b.pop();
      const bx = partsBox(b.parts, i0);
      if (bx[4] > y + step - 3 || bx[3] > w / 2 - 3) b.parts.length = i0;
      x += Math.max(10, bx[3] - bx[0] + 3);
    }
    tops.push([gapAt + 2, gapAt + gapW - 2, -d / 2 + 4, d / 2 - 4, y, 1, 'shelf']);
  }
  return { tops, solids: [[-w / 2, 0, -d / 2, w / 2, 2, d / 2], [-w / 2, 0, -d / 2, -w / 2 + 3, h, d / 2], [w / 2 - 3, 0, -d / 2, w / 2, h, d / 2], [-w / 2, 0, -d / 2, w / 2, h, -d / 2 + 2]] };
});

// Table for wrapping presents: paper spread out, rolls on a rack at the back.
def('wrapTable', (b, rng, o = {}) => {
  const w = o.w || 170, d = 80;
  MODELS.table(b, rng, { w, d, col: C.woodL });
  const pc = pick(rng, GIFT);
  b.box(-35, 75, -15, 25, 75.3, 30, pc);
  for (let i = 0; i < 6; i++) b.sph(rr(rng, -30, 20), 75.3, rr(rng, -10, 26), 2, tint(pc, 0.45), 2, 0.1, 8, 5);
  b.box(-w / 2 + 4, 75, -d / 2 + 2, w / 2 - 4, 110, -d / 2 + 6, C.wood);
  for (let i = 0; i < 4; i++) {
    const y = 82 + i * 7.5, c = pick(rng, GIFT);
    b.at(0, y, -d / 2 + 10, 0).rot(0, 0, P / 2).cyl(0, 0, -w / 2 + 10, w / 2 - 10, 3, c, 12).ringFlat(0, rr(rng, -40, 40), 0, 3.02, 0.4, C.white, 12).pop().pop();
  }
  return { tops: [[-w / 2 + 4, w / 2 - 4, -d / 2 + 18, d / 2 - 3, 75, 1, 'wrapTable']], solids: [[-w / 2, 0, -d / 2, w / 2, 75, d / 2], [-w / 2 + 4, 75, -d / 2 + 2, w / 2 - 4, 112, -d / 2 + 14]] };
});

// Rolls of wrapping paper standing in a bin.
def('rollBin', (b, rng) => {
  b.cyl(0, 0, 0, 40, 18, C.card, 18);
  b.cyl(0, 0, 40, 42, 18.6, C.cardD, 18);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = i ? 10 : 0, c = pick(rng, GIFT);
    b.cyl(Math.sin(a) * r, Math.cos(a) * r, 0, rr(rng, 70, 110), 3, c, 10);
  }
  return {};
});

// Big pile of presents on the floor.
def('presentPile', (b, rng, o = {}) => {
  const n = o.n || 5 + Math.floor(rng() * 4);
  const placed = [];
  for (let i = 0; i < n; i++) {
    const w = rr(rng, 22, 48), d = rr(rng, 22, 44), h = rr(rng, 16, 40);
    let x = rr(rng, -40, 40), z = rr(rng, -30, 30), y = 0;
    for (const p of placed) if (Math.abs(p.x - x) < (p.w + w) / 2 - 6 && Math.abs(p.z - z) < (p.d + d) / 2 - 6) y = Math.max(y, p.y + p.h + 0.6);
    if (y > 70) continue;
    placed.push({ x, z, y, w, d, h: h + 3 });
    b.at(x, y, z, rr(rng, -0.4, 0.4)); MODELS.present(b, rng, { w, d, h }); b.pop();
  }
  return {};
});

// Santa's sack, bulging with presents.
def('santaSack', (b, rng, o = {}) => {
  const s = o.s || 1, col = o.col || pick(rng, [C.red, X.velvet, C.tan]);
  b.push(new M4().makeScale(s, s, s));
  b.lathe('sack', [0.01, 0, 22, 2, 30, 18, 30, 34, 24, 48, 16, 56, 0.01, 56], col, 18);
  for (let i = 0; i < 4; i++) { b.at(rr(rng, -9, 9), rr(rng, 44, 50), rr(rng, -9, 9), rr(rng, -0.6, 0.6)); MODELS.present(b, rng, { w: rr(rng, 10, 16), h: rr(rng, 10, 18) }); b.pop(); }
  b.ringFlat(0, 50, 0, 17, 1.4, C.tan, 18);
  b.pop();
  const peek = [[rr(rng, -5, 5) * s, 44 * s, rr(rng, -4, 6) * s, rr(rng, -1, 1), 1]];
  return { slots: { tuck_snowmanToy: peek, tuck_toyDrum: peek, tuck_rubberDuck: peek, tuck_jackInBox: peek } };
});

// Sack of letters to Santa, with letters spilling out.
def('mailSack', (b, rng) => {
  const col = pick(rng, [C.greyL, C.cream, C.tan]);
  b.lathe('msack', [0.01, 0, 20, 2, 26, 16, 25, 34, 18, 46, 12, 50, 0.01, 50], col, 16);
  b.box(-12, 20, 23.5, 12, 30, 25, C.red);
  for (let i = 0; i < 5; i++) b.at(rr(rng, -7, 7), 47 + i, rr(rng, -7, 7), rr(rng, -P, P)).rot(rr(rng, -0.5, 0.5), 0, rr(rng, -0.5, 0.5)).box(-7, 0, -4.5, 7, 0.5, 4.5, pick(rng, [C.white, C.sky, C.rose, C.paper])).pop().pop();
  for (let i = 0; i < 6; i++) b.at(rr(rng, -40, 40), 0.3 * (i % 2), rr(rng, 22, 45), rr(rng, -P, P)).box(-7, 0, -4.5, 7, 0.45, 4.5, pick(rng, [C.white, C.sky, C.rose, C.paper])).pop();
  return { solids: [[-27, 0, -27, 27, 52, 27]] };
});

// Hay bale with twine.
def('hayBale', (b, rng, o = {}) => {
  const w = o.w || 90, d = o.d || 45, h = o.h || 40;
  b.box(-w / 2, 0, -d / 2, w / 2, h, d / 2, X.hay);
  for (let i = 0; i < 7; i++) { const x = rr(rng, -w / 2 + 4, w / 2 - 10); b.box(x, rr(rng, 4, h - 10), d / 2, x + rr(rng, 4, 9), rr(rng, 2, 4) + h / 2, d / 2 + 0.4, X.hayD); }
  for (const x of [-w / 4, w / 4]) b.box(x - 1.2, -0.1, -d / 2 - 0.4, x + 1.2, h + 0.4, d / 2 + 0.4, C.cardD);
  for (let i = 0; i < 5; i++) { const x = rr(rng, -w / 2 + 6, w / 2 - 6); b.tube([x, h, rr(rng, -10, 10)], [x + rr(rng, -6, 6), h + rr(rng, 2, 5), rr(rng, -14, 14)], 0.5, X.hayD, 4); }
  return { tops: [[-w / 2 + 4, w / 2 - 4, -d / 2 + 4, d / 2 - 4, h, 0.3, 'hay']] };
});
def('hayStack', (b, rng) => {
  b.at(0, 0, 0, 0); MODELS.hayBale(b, rng); b.pop();
  b.at(0, 0, 47, 0); MODELS.hayBale(b, rng); b.pop();
  b.at(rr(rng, -10, 10), 40, 22, rr(rng, -0.2, 0.2)); MODELS.hayBale(b, rng); b.pop();
  b.tube([50, 0, 50], [60, 120, 40], 1.4, C.woodL, 6);
  for (const dz of [-4, 0, 4]) b.tube([60, 120, 40 + dz], [61, 134, 40 + dz * 1.6], 0.5, C.metal, 4);
  return { tops: [], solids: [[-46, 0, -23, 62, 90, 71]] };
});

// Wooden stall fence (a run of posts and rails along x).
def('fence', (b, rng, o = {}) => {
  const w = o.w || 200, col = o.col || C.wood;
  const n = Math.max(2, Math.round(w / 60));
  for (let i = 0; i <= n; i++) { const x = -w / 2 + i * w / n; b.box(x - 4, 0, -4, x + 4, 110, 4, tint(col, -0.1)); b.box(x - 5, 110, -5, x + 5, 114, 5, tint(col, -0.2)); }
  for (const y of [40, 85]) b.box(-w / 2, y, -2.5, w / 2, y + 10, 2.5, col);
  return { solids: [[-w / 2 - 5, 0, -5, w / 2 + 5, 114, 5]], tops: [[-w / 2 + 6, w / 2 - 6, -4, 4, 114, 0.4, 'fence']] };
});
def('trough', (b, rng) => {
  b.box(-45, 0, -15, 45, 32, 15, C.woodD);
  b.box(-41, 26, -11, 41, 29, 11, C.sky);
  for (let i = 0; i < 3; i++) b.at(rr(rng, -30, 30), 29, rr(rng, -5, 5), rng() * P).push(new M4().makeRotationZ(P / 2)).cone(0, 0, -6, 6, 1.6, 0.3, C.orange, 8).pop().pop();
  return {};
});
def('carrotBucket', (b, rng) => {
  b.cone(0, 0, 0, 24, 13, 15, C.metal, 16);
  b.arc(0, 24, 0, 15, 0.7, C.greyD, P, 0);
  for (let i = 0; i < 7; i++) {
    const a = rng() * P * 2, r = rr(rng, 0, 9), x = Math.sin(a) * r, z = Math.cos(a) * r;
    b.at(x, 24, z, rng() * P).push(new M4().makeRotationZ(rr(rng, -0.5, 0.5))).cone(0, 0, -12, 4, 0.2, 2, C.orange, 8).cone(0, 0, 4, 9, 1.4, 0.2, C.green, 5).pop().pop();
  }
  return {};
});

// A reindeer: round body, thin legs, big eyes, branchy antlers, a fluffy white tail.
def('reindeer', (b, rng, o = {}) => {
  const fur = pick(rng, [C.brown, tint(C.brown, 0.15), C.wood]), light = C.cream;
  const nose = o.rudolph ? C.red : C.dark;
  const sph = (x, y, z, r, col, ry = r, rz = r, w = 14, h = 10) => b.sph(x, y, z, r, col, ry, rz, w, h);
  sph(0, 78, 0, 20, fur, 21, 42, 18, 12);
  sph(0, 72, 8, 14, light, 12, 26);
  for (const [x, z] of [[-10, -26], [10, -26], [-10, 26], [10, 26]]) {
    b.capsule([x, 70, z], [x * 1.05, 10, z * 1.06], 4.5, fur);
    sph(x * 1.05, 4, z * 1.06, 5, C.dark, 4, 5.5);
  }
  b.capsule([0, 88, 32], [0, 116, 44], 9, fur);
  b.ringFlat(0, 98, 37, 9.5, 2, o.collar || C.red, 16);
  sph(0, 124, 50, 15, fur, 14, 15, 18, 12);
  sph(0, 117, 63, 8.5, light, 7.5, 8);
  sph(0, 119, 71, 4.2, nose, 3.8, 3.4);
  for (const s of [-1, 1]) {
    sph(s * 6.5, 127, 62, 2.8, C.ink, 3.4, 1.6);
    sph(s * 6.5 - 0.9, 128.5, 63.3, 1, C.white, 1, 0.5, 8, 5);
    sph(s * 9.5, 120, 60, 2.6, C.rose, 1.8, 1, 8, 5);
    b.push(new M4().makeTranslation(s * 13, 131, 46).multiply(new M4().makeRotationZ(-s * 0.9)));
    sph(0, 5, 0, 3.5, fur, 7, 2.4);
    b.pop();
    const ant = C.woodL;
    b.tube([s * 6, 136, 46], [s * 12, 152, 42], 1.5, ant, 6);
    b.tube([s * 12, 152, 42], [s * 22, 166, 38], 1.3, ant, 6);
    b.tube([s * 9, 146, 44], [s * 4, 160, 50], 1.1, ant, 6);
    b.tube([s * 17, 159, 40], [s * 26, 166, 48], 1.1, ant, 6);
    b.tube([s * 20, 163, 39], [s * 17, 176, 36], 1, ant, 6);
  }
  sph(0, 88, -42, 6, C.white, 7, 5);
  return { solids: [[-24, 0, -46, 24, 176, 78]] };
});

// Santa's sleigh: curly red body with gold trim, a velvet seat, golden runners, a load of presents.
const SLEIGH = [-120, 25, 110, 25, 135, 40, 146, 70, 140, 100, 124, 106, 116, 94, 126, 84, 124, 64, 108, 52, -15, 52, -20, 62, -98, 62, -104, 108, -112, 116, -124, 110, -128, 60];
const RUNNER = [[-132, 8], [-60, 4], [60, 4], [118, 8], [146, 26], [152, 48], [140, 58]];
def('sleigh', (b, rng) => {
  const body = X.velvet;
  b.profile('sleigh', SLEIGH, -58, 58, body);
  for (const s of [-1, 1]) {
    b.box(-15, 50, s * 58 - 0.6, 108, 54, s * 58 + 0.6, X.gold);
    b.box(-128, 58, s * 58 - 0.6, -98, 62, s * 58 + 0.6, X.gold);
    b.ring(128, 88, s * 58.5, 10, 2, X.gold, 16);
    b.ring(-114, 96, s * 58.5, 8, 1.8, X.gold, 14);
    b.sph(50, 38, s * 58.4, 9, X.gold, 9, 0.8);
    b.at(50, 38, s * 59, 0).shape('star', SHAPES.STAR, 0, 0, 6, 6, s * 0.3, s * 1.1, C.white).pop();
    b.curve('runner' + s, RUNNER.map(([x, y]) => [x, y, s * 50]), 2.8, X.gold, 24);
    for (const x of [-95, -20, 50, 100]) b.tube([x, 5, s * 50], [x, 26, s * 50], 1.8, C.metal, 6);
  }
  b.box(-98, 62, -52, -22, 70, 52, C.green);
  b.box(-104, 62, -50, -96, 106, 50, C.green);
  b.box(-60, 70, 20, -35, 74, 44, C.red); // blanket
  // load
  b.at(40, 52, 0, 0.3); MODELS.santaSack(b, rng, { s: 1.2 }); b.pop();
  for (let i = 0; i < 5; i++) { b.at(rr(rng, 0, 100), 52, rr(rng, -40, 40), rr(rng, -0.5, 0.5)); MODELS.present(b, rng, { w: rr(rng, 18, 30), h: rr(rng, 14, 26) }); b.pop(); }
  return { tops: [[-95, -30, -46, 10, 70, 1, 'sleigh']], solids: [[-132, 0, -60, 152, 62, 60], [-128, 62, -60, -96, 116, 60], [-20, 52, -60, 152, 110, 60]] };
});

// Kitchen range: enamel cooker with a glowing oven and pots on the hob.
def('range', (b, rng, o = {}) => {
  const col = o.col || pick(rng, [C.red, X.pine, C.cream]);
  b.box(-50, 0, -32, 50, 90, 30, col);
  b.box(-52, 90, -34, 52, 94, 32, C.greyD);
  b.box(-40, 18, 30, 40, 70, 31.5, tint(col, -0.12));
  b.box(-30, 26, 31.5, 30, 58, 32, C.dark);
  b.box(-26, 30, 32, 26, 44, 32.3, X.flame);
  b.tube([-30, 74, 34], [30, 74, 34], 1.2, C.metal, 8);
  for (let i = 0; i < 4; i++) b.cyl(-36 + i * 24, 30.5, 80, 84, 3, C.white, 10);
  b.box(-52, 94, -34, 52, 120, -30, tint(col, -0.12));
  // pots
  b.cyl(-24, -8, 94, 110, 12, C.metal, 16); b.cyl(-24, -8, 110, 111, 12.5, C.greyD, 16);
  b.tube([-36, 105, -8], [-46, 107, -8], 1.2, C.dark, 6);
  b.cyl(22, 4, 94, 99, 13, C.dark, 16); b.tube([35, 97, 4], [50, 98, 10], 1.3, C.dark, 6);
  for (let i = 0; i < 3; i++) b.cyl(22 + rr(rng, -6, 6), 4 + rr(rng, -6, 6), 99, 100, 3, C.tan, 10);
  return { tops: [], solids: [[-52, 0, -34, 52, 120, 36]] };
});

// Big arched brick oven with a fire inside and a wooden peel leaning on it.
def('brickOven', (b, rng) => {
  b.box(-70, 0, -50, 70, 80, 40, X.brick);
  b.lathe('dome', [0.01, 0, 60, 0, 58, 20, 48, 40, 30, 54, 0.01, 60], X.brick, 22);
  b.parts[b.parts.length - 1].m.multiply(new M4().makeTranslation(0, 80, -5).multiply(new M4().makeScale(1, 1, 0.8)));
  b.box(-12, 120, -20, 12, 190, 4, X.brickD);
  for (let r = 0; r < 6; r++) for (let i = 0; i < 6; i++) { const x = -66 + i * 23 + (r % 2) * 11; if (x > 60) continue; b.box(x, 4 + r * 12.5, 40, x + 20, 14 + r * 12.5, 40.4, tint(X.brick, r % 2 ? 0.08 : -0.04)); }
  b.box(-30, 20, 40.4, 30, 62, 41, C.ink);
  b.arc(0, 62, 41, 30, 3, X.brickD, P, 0);
  for (const x of [-14, 0, 14]) b.tube([x - 8, 24, 30], [x + 8, 26, 34], 3, C.woodD, 6);
  b.cone(-8, 36, 26, 46, 7, 0.4, X.flame, 6); b.cone(6, 36, 26, 52, 8, 0.4, X.flame, 6); b.cone(0, 38, 28, 40, 5, 0.3, X.flameL, 6);
  b.box(-75, 80, 40, 75, 84, 52, C.woodD);
  b.tube([62, 0, 48], [72, 140, 44], 1.6, C.woodL, 6);
  b.at(72, 150, 44, 0).box(-12, 0, -1, 12, 24, 1, C.woodL).pop();
  return { tops: [[-70, 70, 41, 51, 84, 0.6, 'ovenLedge']], solids: [[-75, 0, -50, 82, 84, 54], [-70, 84, -50, 70, 190, 40], [58, 84, 40, 82, 175, 54]] };
});

// Baking tray on a cooling rack: round cookies with room for more.
def('bakingTray', (b, rng) => {
  b.box(-26, 0, -18, 26, 3, 18, C.metal);
  for (const s of [-1, 1]) b.box(-26, 0, s * 18 - 0.8, 26, 4, s * 18 + 0.8, C.slate);
  b.box(-24, 3, -16, 24, 3.2, 16, C.greyL);
  for (let i = 0; i < 4; i++) b.cyl(rr(rng, -20, -4) + (i % 2) * 22, rr(rng, -12, 12), 3.2, 4.4, 3, pick(rng, [C.tan, X.choc]), 12);
  return { tops: [[-22, 22, -14, 14, 3.2, 1, 'tray']] };
});

// Fireplace with a mantel, stockings and a garland (wall unit, back at z = 0).
def('fireplace', (b, rng, o = {}) => {
  const w = o.w || 190;
  b.box(-w / 2, 0, 0, w / 2, 250, 38, X.brick);
  for (let r = 0; r < 18; r++) for (let i = 0; i < Math.ceil(w / 24); i++) {
    const x = -w / 2 + 2 + i * 24 - (r % 2) * 12;
    if (x < -w / 2 || x + 20 > w / 2) continue;
    if (r < 9 && Math.abs(x + 10) < 52) continue;
    b.box(x, 4 + r * 13.5, 38, x + 20, 15 + r * 13.5, 38.4, tint(X.brick, (r + i) % 3 === 0 ? -0.1 : 0.06));
  }
  b.box(-48, 8, 26, 48, 96, 38.5, C.ink);
  b.box(-56, 96, 26, 56, 110, 39, tint(X.brick, -0.15));
  b.box(-w / 2 - 14, 0, 38, w / 2 + 14, 8, 64, C.greyL);
  for (const x of [-22, 0, 22]) b.tube([x - 14, 14, 30], [x + 14, 17, 36], 4, C.woodD, 8);
  b.cone(-16, 33, 18, 52, 11, 0.4, X.flame, 6); b.cone(10, 33, 18, 64, 13, 0.4, X.flame, 6); b.cone(-2, 35, 20, 44, 8, 0.3, X.flameL, 6);
  b.cone(24, 32, 18, 40, 7, 0.3, X.flameL, 6);
  // mantel and its garland
  b.box(-w / 2 - 10, 124, 0, w / 2 + 10, 132, 62, C.woodD);
  b.box(-w / 2 - 6, 112, 38, w / 2 + 6, 124, 46, C.wood);
  const gar = [];
  for (let i = 0; i <= 10; i++) { const x = -w / 2 + i * w / 10; gar.push([x, 118 - Math.sin((i / 10) * P * 4) ** 2 * 10, 64]); }
  b.curve('garland' + w, gar, 3.4, X.pine, 30);
  for (let i = 0; i < 12; i++) { const k = i / 11, j = Math.round(k * 10); b.sph(gar[j][0], gar[j][1] - 2, 67, 1.8, pick(rng, [X.berry, C.yellow, C.sky, C.white])); }
  // stockings (a candy cane can stick out of each)
  const n = Math.max(3, Math.round(w / 45)), stock = [];
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + 25 + i * (w - 50) / (n - 1), c = pick(rng, [C.red, X.pine, C.blue, C.white, C.purple]);
    b.box(x - 7, 82, 62, x + 7, 110, 67, c);
    b.box(x - 7, 76, 62, x + 13, 88, 67, c);
    b.sph(x + 13, 82, 64.5, 6, c, 6, 2.5);
    b.box(x - 8.5, 104, 61, x + 8.5, 114, 68.5, C.white);
    if (rng() < 0.4) b.box(x - 4, 114, 63, x + 3, 122, 66, pick(rng, [C.yellow, C.sky, C.pink]));
    stock.push([x + 2, 110, 64.5, 0, 1.1, 0, P / 2]);
  }
  // a wreath above
  b.at(0, 190, 38.5, 0).ring(0, 0, 0, 22, 6, X.pine, 18).ring(0, 0, 3, 24, 2.5, X.pineL, 18).pop();
  for (let i = 0; i < 8; i++) { const a = i * P / 4; b.sph(Math.sin(a) * 22, 190 + Math.cos(a) * 22, 46, 2.2, X.berry); }
  b.sph(-5, 166, 46, 5, C.red, 4, 2); b.sph(5, 166, 46, 5, C.red, 4, 2); b.sph(0, 166, 47, 2.4, X.velvetD);
  return { slots: { tuck_candyCane: stock }, tops: [[-w / 2 - 6, w / 2 + 6, 40, 60, 132, 1, 'mantel']], solids: [[-w / 2 - 14, 0, 0, w / 2 + 14, 132, 70], [-w / 2, 132, 0, w / 2, 250, 38]] };
});

// The great Christmas tree: layered branches, baubles (never gold), lights, a garland, a star.
def('xmasTree', (b, rng, o = {}) => {
  const h = o.h || 250, R = h * 0.36;
  b.cyl(0, 0, 0, 22, R * 0.38, C.red, 18);
  b.cyl(0, 0, 22, 25, R * 0.42, C.white, 18);
  b.cyl(0, 0, 25, 40, 6, C.brown, 10);
  const L = 5;
  for (let i = 0; i < L; i++) {
    const y0 = 30 + i * (h - 60) / L, y1 = y0 + (h - 60) / L * 1.6, r = R * (1 - i / (L + 0.6));
    b.cone(0, 0, y0, y1, r, r * 0.25, i % 2 ? X.pine : X.pineL, 20);
    b.ringFlat(0, y0 + 1.5, 0, r * 0.98, Math.max(1.5, r * 0.05), X.pineD, 20);
    const nb = Math.round(5 + r / 8);
    for (let k = 0; k < nb; k++) {
      const a = (k / nb) * P * 2 + rng(), rr0 = r * rr(rng, 0.78, 0.92), y = y0 + rr(rng, 3, 10);
      b.sph(Math.sin(a) * rr0, y, Math.cos(a) * rr0, Math.max(2.5, h * 0.018), pick(rng, BAUBLE));
      if (rng() < 0.7) b.sph(Math.sin(a + 0.4) * r * 0.7, y + rr(rng, 10, 20), Math.cos(a + 0.4) * r * 0.7, Math.max(1, h * 0.006), pick(rng, [C.yellow, C.white, C.pink, C.sky]));
    }
  }
  const gp = [];
  for (let i = 0; i <= 40; i++) { const t = i / 40, y = 45 + t * (h - 90), r = R * (1 - (y - 30) / (h - 40)) * 0.95 + 3; gp.push([Math.sin(t * P * 8) * r, y, Math.cos(t * P * 8) * r]); }
  b.curve('tgar' + h, gp, Math.max(1.2, h * 0.008), C.white, 120);
  const sz = h * 0.08;
  b.at(0, h - 8, 0, 0).shape('star', SHAPES.STAR, 0, 0, sz, sz, -2, 2, C.yellow).pop();
  // bells and candy canes can hang from the branch tips
  const bells = [], canes = [];
  for (let i = 0; i < L - 1; i++) {
    const y0 = 30 + i * (h - 60) / L, r = R * (1 - i / (L + 0.6));
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * P * 2 + i * 0.6;
      bells.push([Math.sin(a) * (r + 2), y0 - 10, Math.cos(a) * (r + 2), a, 1]);
      canes.push([Math.sin(a + 0.6) * (r + 1), y0 - 3, Math.cos(a + 0.6) * (r + 1), a + 0.6 + P / 2, 1, 0, P / 2]);
    }
  }
  return { face: true, solids: [[-R, 0, -R, R, h, R]], slots: { hang_bell: bells, hang_candyCane: canes } };
});

// Santa's big red armchair.
def('santaChair', (b, rng) => {
  b.box(-45, 0, -40, 45, 44, 40, X.velvetD);
  b.box(-38, 44, -30, 38, 52, 36, X.velvet);
  b.box(-45, 44, -40, 45, 130, -28, X.velvet);
  b.lathe('chairtop', [0.01, 0, 45, 0, 40, 12, 20, 22, 0.01, 24], X.velvet, 18);
  b.parts[b.parts.length - 1].m.multiply(new M4().makeTranslation(0, 128, -34).multiply(new M4().makeScale(1, 1, 0.14)));
  for (const s of [-1, 1]) { b.box(s * 45 - 8, 44, -40, s * 45 + 1, 76, 40, X.velvet); b.box(s * 45 - 9, 76, -40, s * 45 + 2, 80, 42, X.gold); }
  b.box(-46, 44, -41, 46, 46, -27, X.gold);
  for (const [x, z] of [[-40, -35], [40, -35], [-40, 35], [40, 35]]) b.sph(x, -2, z, 5, X.gold, 4, 5);
  return { solids: [[-47, 0, -42, 47, 136, 42]] };
});

// A big wooden toy chest with toys poking out, and a finished rocking horse.
def('toyChest', (b, rng) => {
  const c = pick(rng, [C.red, C.blue, X.pine, C.woodD]);
  b.box(-45, 0, -25, 45, 42, 25, c);
  for (const x of [-30, 30]) b.box(x - 3, 0, 24.8, x + 3, 42, 26, C.yellow);
  b.at(0, 42, -25, 0).rot(-1.7, 0, 0).box(-46, 0, -1, 46, 50, 4, tint(c, 0.1)).pop().pop();
  const toys = ['toyBall', 'toyRobot', 'dinoToy', 'toySoldier', 'toyCar', 'toyBlocks'];
  for (let i = 0; i < 3; i++) { b.at(-30 + i * 22, rr(rng, 34, 40), rr(rng, -14, 14), rng() * P); MODELS[pick(rng, toys)](b, rng, { s: 1.3 }); b.pop(); }
  const peek = [[30, 36, 4, rr(rng, -1, 1), 1.1]];
  return { solids: [[-46, 0, -28, 46, 42, 26], [-46, 42, -28, 46, 80, -18]], slots: { tuck_snowmanToy: peek, tuck_toyDrum: peek, tuck_rubberDuck: peek, tuck_jackInBox: peek } };
});
def('rockingHorseBig', (b, rng) => { MODELS.rockingHorse(b, rng, { s: 4 }); return { solids: [[-56, 0, -22, 60, 100, 22]] }; });
def('nutcracker', (b, rng) => { MODELS.toySoldier(b, rng, { s: 5.2 }); return { face: true, solids: [[-24, 0, -14, 24, 152, 14]] }; });
def('pineTree', (b, rng) => MODELS.tinyTree(b, rng, { h: rr(rng, 120, 170) }));
def('dollHouse', (b, rng) => {
  const c = pick(rng, [C.pink, C.butter, C.sky, C.mint]);
  b.box(-35, 0, -20, 35, 60, 20, c);
  b.slab('roof', [-40, -24, 40, -24, 40, 24, -40, 24], 60, 62, C.red);
  b.profile('dollGable', [-40, 60, 40, 60, 0, 95], -24, 24, C.red);
  for (const [x, y] of [[-20, 15], [20, 15], [-20, 40], [20, 40]]) { b.box(x - 7, y - 7, 20, x + 7, y + 7, 20.5, C.sky); b.box(x - 8, y - 8, 19.9, x + 8, y + 8, 20.3, C.white); }
  b.box(-6, 0, 20, 6, 20, 20.6, C.woodD);
  return {};
});
def('trainSet', (b, rng, o = {}) => { // a round track on the floor with a little train going round. o.r: radius
  const r = o.r || 65, s = o.car || 1;
  b.ringFlat(0, 0.6, 0, r + 5, 2.4, C.greyD, 48);
  b.ringFlat(0, 0.6, 0, r - 5, 2.4, C.greyD, 48);
  const n = Math.round(r / 3);
  for (let i = 0; i < n; i++) { const a = i * P * 2 / n; b.at(Math.sin(a) * r, 0, Math.cos(a) * r, a).box(-8, 0, -1.6, 8, 0.6, 1.6, C.woodD).pop(); }
  const cars = o.cars || 3;
  for (let i = 0; i < cars; i++) { const a = 0.6 + i * 16 * s / r; b.at(Math.sin(a) * r, 1, Math.cos(a) * r, a + P / 2, s); MODELS.toyTrain(b, rng); b.pop(); }
  return { tops: [], solids: o.ring ? [] : [[-r - 7, 0, -r - 7, r + 7, 14, r + 7]] };
});

// Conveyor belt carrying presents (runs along x). o.w: length
def('conveyor', (b, rng, o = {}) => {
  const w = o.w || 300, d = 46, h = 70;
  for (let x = -w / 2 + 20; x <= w / 2 - 20; x += Math.max(60, (w - 40) / Math.round((w - 40) / 90))) for (const z of [-d / 2 + 4, d / 2 - 4]) b.box(x - 3, 0, z - 3, x + 3, h - 6, z + 3, C.greyD);
  b.box(-w / 2, h - 8, -d / 2, w / 2, h - 2, d / 2, C.slate);
  b.box(-w / 2 + 2, h - 2, -d / 2 + 4, w / 2 - 2, h, d / 2 - 4, C.dark);
  for (const z of [-d / 2, d / 2]) b.box(-w / 2, h - 2, z - 1.5, w / 2, h + 5, z + 1.5, C.yellow);
  for (const x of [-w / 2, w / 2]) b.at(x, h - 5, 0, 0).rot(P / 2, 0, 0).cyl(0, 0, -d / 2, d / 2, 5, C.metal, 12).pop().pop();
  const tops = [];
  let x = -w / 2 + 14;
  while (x < w / 2 - 20) {
    const gap = rng() < 0.4;
    const pw = rr(rng, 14, 26);
    if (gap) { tops.push([x, x + 26, -d / 2 + 6, d / 2 - 6, h, 1, 'conveyor']); x += 30; continue; }
    b.at(x + pw / 2, h, rr(rng, -4, 4), rr(rng, -0.3, 0.3)); MODELS.present(b, rng, { w: pw, d: rr(rng, 14, 26), h: rr(rng, 10, 22) }); b.pop();
    x += pw + rr(rng, 8, 16);
  }
  return { tops, solids: [[-w / 2, 0, -d / 2, w / 2, h, d / 2], [-w / 2, h, -d / 2 - 1.5, w / 2, h + 5, -d / 2 + 1.5], [-w / 2, h, d / 2 - 1.5, w / 2, h + 5, d / 2 + 1.5]] };
});

// Frozen pond (flat): blue ice with snowy edges and skate marks.
def('icePond', (b, rng, o = {}) => {
  const r = o.r || 220;
  b.cyl(0, 0, 0, 1.2, r + 25, C.white, 40, (r + 25) * 0.8);
  b.cyl(0, 0, 1.2, 2, r, '#bfe4f7', 40, r * 0.8);
  for (let i = 0; i < 6; i++) { const a = rng() * P * 2, rr0 = rr(rng, 0.2, 0.7) * r; b.ringFlat(Math.sin(a) * rr0 * 0.6, 2.05, Math.cos(a) * rr0 * 0.45, rr(rng, 20, 50), 0.5, C.white, 18); }
  for (let i = 0; i < 9; i++) { const a = (i / 9) * P * 2; b.sph(Math.sin(a) * (r + 18), 2, Math.cos(a) * (r + 18) * 0.8, rr(rng, 14, 24), C.white, rr(rng, 6, 10), rr(rng, 12, 18), 10, 6); }
  return { tops: [], solids: [] };
});
def('snowPile', (b, rng) => {
  const n = 3 + Math.floor(rng() * 3);
  for (let i = 0; i < n; i++) b.sph(rr(rng, -30, 30), 0, rr(rng, -20, 20), rr(rng, 18, 32), i % 2 ? C.white : X.snow, rr(rng, 12, 26), rr(rng, 16, 26), 12, 8);
  return { solids: [[-50, 0, -40, 50, 26, 40]] };
});
def('igloo', (b, rng) => {
  b.lathe('igloo', [0.01, 0, 90, 0, 86, 30, 72, 58, 46, 80, 0.01, 90], C.white, 24);
  for (let i = 1; i < 4; i++) b.ringFlat(0, i * 22, 0, 90 - i * i * 5 - 2, 0.8, C.greyL, 24);
  b.at(0, 0, 80, 0).rot(P / 2, 0, 0).cyl(0, 0, -30, 0, 32, C.white, 16).pop().pop();
  b.box(-20, 0, 110.5, 20, 38, 111, C.ink);
  b.sph(0, 38, 110.5, 20, C.ink, 14, 0.5);
  return { solids: [[-92, 0, -92, 92, 92, 112]] };
});
def('parkBench', (b, rng) => {
  const c = pick(rng, [C.red, X.pine, C.woodD]);
  for (const x of [-55, 55]) { b.box(x - 3, 0, -18, x + 3, 42, 18, C.dark); }
  for (let i = 0; i < 3; i++) b.box(-65, 40, -18 + i * 12, 65, 44, -9 + i * 12, c);
  for (let i = 0; i < 2; i++) b.box(-65, 52 + i * 14, -20, 65, 60 + i * 14, -17, c);
  b.box(-60, 44, -16, 60, 46, 16, C.white); // snow on the seat
  return { tops: [[-60, 60, -14, 14, 46, 0.6, 'parkBench']], solids: [[-65, 0, -20, 65, 46, 20], [-65, 46, -20, 65, 76, -15]] };
});
def('snowballs', (b, rng) => {
  for (let i = 0; i < 6; i++) b.sph(rr(rng, -14, 14), 6 + (i > 3 ? 9 : 0), rr(rng, -10, 10), 6, C.white);
  b.box(-20, 0, -14, 20, 4, 14, C.woodL);
  return {};
});
def('stallSign', (b, rng) => { // signpost with arrow boards
  b.cyl(0, 0, 0, 170, 4, C.woodD, 10);
  for (let i = 0; i < 3; i++) b.at(0, 120 + i * 18, 0, rr(rng, -1.2, 1.2)).box(0, 0, -2, 50, 13, 2, [C.red, X.pine, C.woodL][i]).slab('arrowTip', [50, -6.5, 58, 0, 50, 6.5], 0, 13, [C.red, X.pine, C.woodL][i]).pop();
  b.sph(0, 172, 0, 6, C.white, 6, 3);
  return { solids: [[-10, 0, -10, 10, 175, 10]] };
});
def('sled', (b, rng) => {
  const c = pick(rng, [C.red, C.blue, X.pine, C.woodL]);
  b.box(-40, 14, -16, 40, 18, 16, c);
  for (const s of [-1, 1]) {
    b.curve('sledrun' + s, [[-44, 2, s * 14], [30, 2, s * 14], [46, 6, s * 14], [50, 18, s * 14], [44, 24, s * 14]], 1.4, C.metal, 16);
    for (const x of [-30, 0, 28]) b.tube([x, 2, s * 14], [x, 14, s * 14], 1, C.metal, 6);
  }
  b.tube([44, 22, -12], [70, 30, 0], 0.6, C.tan, 4); b.tube([44, 22, 12], [70, 30, 0], 0.6, C.tan, 4);
  return {};
});
def('woodPile', (b, rng) => {
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) b.at(-21 + r * 7 + i * 14, 6 + r * 11, 0, 0).rot(P / 2, 0, 0).cyl(0, 0, -22, 22, 6, pick(rng, [C.woodD, C.brown, C.wood]), 10).cyl(0, 0, 22, 22.3, 4.5, C.woodL, 10).pop().pop();
  return {};
});
def('lampPost', (b, rng) => { // a black indoor street lantern on a pole
  b.cyl(0, 0, 0, 6, 14, C.dark, 14);
  b.cyl(0, 0, 6, 150, 3, C.dark, 10);
  b.at(0, 150, 0, 0, 2.4); MODELS.lantern(b, rng); b.pop();
  b.ringFlat(0, 140, 0, 6, 2.5, X.pine, 12);
  b.sph(-4, 138, 5, 2.4, C.red, 2.4, 1.4); b.sph(4, 138, 5, 2.4, C.red, 2.4, 1.4);
  return { solids: [[-14, 0, -14, 14, 190, 14]] };
});
def('chalkSign', (b, rng) => { // A-frame sign
  b.at(0, 0, 0, 0).rot(-0.2, 0, 0).box(-22, 0, -1, 22, 70, 1, C.dark).box(-20, 4, 1, 20, 66, 1.3, C.greyD);
  for (let i = 0; i < 4; i++) b.box(-14, 20 + i * 11, 1.3, rr(rng, -2, 14), 23 + i * 11, 1.6, [C.white, C.yellow, C.pink, C.white][i]);
  b.pop().pop();
  b.at(0, 0, -14, 0).rot(0.2, 0, 0).box(-22, 0, -1, 22, 70, 1, C.dark).pop().pop();
  return {};
});

// ================================================================= wall items (back at z = 0)
def('wreath', (b, rng, o = {}) => {
  const r = o.r || 26;
  b.ring(0, 0, 4, r, r * 0.27, X.pine, 18);
  b.ring(0, 0, 7, r * 1.05, r * 0.1, X.pineL, 18);
  for (let i = 0; i < 9; i++) { const a = i * P * 2 / 9; b.sph(Math.sin(a) * r, Math.cos(a) * r, 11, r * 0.09, pick(rng, [X.berry, X.berry, C.white])); }
  b.sph(-r * 0.25, -r * 0.95, 11, r * 0.22, C.red, r * 0.18, r * 0.08); b.sph(r * 0.25, -r * 0.95, 11, r * 0.22, C.red, r * 0.18, r * 0.08);
  b.tube([0, -r, 11], [-r * 0.2, -r * 1.6, 11], r * 0.05, C.red, 6); b.tube([0, -r, 11], [r * 0.25, -r * 1.55, 11], r * 0.05, C.red, 6);
  return { solids: [[-r * 1.3, -r * 1.7, 0, r * 1.3, r * 1.3, 14]] };
});
// A garland swagged along a wall, with fairy lights. o.w
def('garlandWall', (b, rng, o = {}) => {
  const w = o.w || 300, n = Math.max(2, Math.round(w / 90)), pts = [];
  for (let i = 0; i <= n * 6; i++) { const t = i / (n * 6), x = -w / 2 + t * w; pts.push([x, -(Math.sin(t * P * n) ** 2) * 22, 5]); }
  b.curve('gw' + w, pts, 3.6, X.pine, n * 16);
  for (let i = 0; i < pts.length; i += 2) b.sph(pts[i][0], pts[i][1] - 3, 8.5, 1.6, pick(rng, [C.yellow, C.red, C.sky, C.pink, C.white, C.lime]));
  for (let i = 0; i <= n; i++) { const x = -w / 2 + i * w / n; b.sph(x - 4, 0, 9, 4, C.red, 3.2, 1.8); b.sph(x + 4, 0, 9, 4, C.red, 3.2, 1.8); b.sph(x, -1, 10, 2, X.velvetD); }
  return { solids: [[-w / 2, -30, 0, w / 2, 6, 12]] };
});
def('bunting', (b, rng, o = {}) => {
  const w = o.w || 300, n = Math.round(w / 22);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + 0.5) * w / n, sag = -Math.sin(((i + 0.5) / n) * P) * 14;
    b.shape('tri', SHAPES.TRI, x, sag, 9, -16, 3, 3.6, [C.red, C.white, X.pine, C.yellow][i % 4]);
  }
  b.curve('bun' + w, Array.from({ length: 9 }, (_, i) => [-w / 2 + i * w / 8, -Math.sin((i / 8) * P) * 14, 3.3]), 0.5, C.white, 16);
  return { solids: [[-w / 2, -32, 0, w / 2, 2, 5]] };
});
def('niceBoard', (b, rng) => { // "Naughty or nice" board
  b.box(-75, 0, 0, 75, 100, 3, C.woodD);
  b.box(-70, 5, 3, 70, 95, 3.6, C.dark);
  b.box(-1, 10, 3.6, 1, 88, 4, C.white);
  for (const s of [-1, 1]) {
    b.box(s * 35 - 20, 80, 3.6, s * 35 + 20, 86, 4, s < 0 ? C.lime : C.pink);
    for (let i = 0; i < 6; i++) b.box(s * 35 - 26, 66 - i * 10, 3.6, s * 35 + rr(rng, -8, 22), 69 - i * 10, 4, C.white);
  }
  for (let i = 0; i < 5; i++) b.at(-60 + i * 4, 70 - i * 10, 4, 0).shape('star', SHAPES.STAR, 0, 0, 2.5, 2.5, 0, 0.6, C.yellow).pop();
  return { solids: [[-75, 0, 0, 75, 100, 5]] };
});
def('toolBoard', (b, rng, o = {}) => {
  const w = o.w || 160;
  b.box(-w / 2, 0, 0, w / 2, 80, 2.5, C.card);
  const n = Math.round(w / 24);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + 14 + i * (w - 28) / (n - 1), k = i % 4;
    if (k === 0) { b.box(x - 1.2, 18, 2.5, x + 1.2, 52, 4, C.woodL); b.box(x - 7, 52, 2.5, x + 7, 60, 5, C.greyD); }
    else if (k === 1) { b.box(x - 5, 22, 2.5, x + 5, 58, 3.5, C.metal); b.box(x - 6, 58, 2.5, x + 6, 66, 5, C.red); }
    else if (k === 2) { b.box(x - 1.4, 20, 2.5, x + 1.4, 50, 3.8, C.metal); b.ring(x, 54, 3.2, 4, 1.2, C.metal, 10); }
    else { b.box(x - 2, 40, 2.5, x + 2, 58, 5, pick(rng, [C.yellow, C.red, C.blue])); b.box(x - 0.6, 20, 2.5, x + 0.6, 40, 3.5, C.metal); }
  }
  return { solids: [[-w / 2, 0, 0, w / 2, 80, 6]] };
});
def('advent', (b, rng) => { // advent calendar with little doors
  b.box(-35, 0, 0, 35, 50, 2, C.red);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) b.box(-31 + i * 10.5, 4 + r * 11.5, 2, -24 + i * 10.5, 12 + r * 11.5, 2.6, rng() < 0.3 ? C.yellow : C.white);
  return { solids: [[-35, 0, 0, 35, 50, 3]] };
});
def('starLights', (b, rng, o = {}) => { // hanging paper stars
  const w = o.w || 200, n = Math.round(w / 45);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + 0.5) * w / n, drop = rr(rng, 10, 40);
    b.box(x - 0.2, -drop, 8, x + 0.2, 0, 8.4, C.greyL);
    b.at(x, -drop - 8, 8, 0).shape('star', SHAPES.STAR, 0, 0, 9, 9, -1.5, 1.5, pick(rng, [C.yellow, C.white, C.red, C.sky])).pop();
  }
  return { solids: [[-w / 2, -60, 0, w / 2, 2, 12]] };
});

// ================================================================= arranged groups
function sub(b, rng, out, name, x, y, z, rot = 0, o = {}, kind = name) {
  const i0 = b.parts.length;
  b.at(x, y, z, rot);
  const r = MODELS[name](b, rng, o) || {};
  b.pop();
  const c = Math.round(Math.cos(rot)), s = Math.round(Math.sin(rot));
  const tf = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  for (const t of r.tops || []) {
    const [ax, az] = tf(t[0], t[2]), [bx, bz] = tf(t[1], t[3]);
    out.tops.push([Math.min(ax, bx), Math.max(ax, bx), Math.min(az, bz), Math.max(az, bz), t[4] + y, t[5] ?? 1, t[6] || kind]);
  }
  if (o.noSolid) return r;
  for (const sb of r.solids || [null]) {
    if (!sb) { out.solids.push(partsBox(b.parts, i0)); continue; }
    const [ax, az] = tf(sb[0], sb[2]), [bx, bz] = tf(sb[3], sb[5]);
    out.solids.push([Math.min(ax, bx), sb[1] + y, Math.min(az, bz), Math.max(ax, bx), sb[4] + y, Math.max(az, bz)]);
  }
  return r;
}
const acc = () => ({ tops: [], solids: [] });

def('cocoaSet', (b, rng) => { // round table, chairs, elves having cocoa
  const out = acc(), col = pick(rng, [C.red, X.pine, C.white, C.woodL]);
  sub(b, rng, out, 'roundTable', 0, 0, 0, 0, { r: 45, col: pick(rng, [C.white, C.woodL, C.red]) }, 'roundTable');
  [[0, -75, 0], [75, 0, -P / 2], [0, 75, P], [-75, 0, P / 2]].forEach(([x, z, r], i) => {
    if (i && rng() < 0.2) return;
    sub(b, rng, out, 'chair', x, 0, z, r, { col });
    if (rng() < 0.5) sub(b, rng, out, 'critterSit', x, 0, z, r);
  });
  return out;
});
def('treeCorner', (b, rng) => { // a decorated tree with presents round its feet
  const out = acc();
  sub(b, rng, out, 'xmasTree', 0, 0, 0, 0, { h: rr(rng, 150, 200) });
  for (const [x, z] of [[-55, 50], [50, 55], [65, -20]]) if (rng() < 0.8) sub(b, rng, out, 'present', x, 0, z, rr(rng, -0.5, 0.5), { w: rr(rng, 20, 34), h: rr(rng, 14, 28) });
  return out;
});
def('wrapStation', (b, rng) => {
  const out = acc();
  sub(b, rng, out, 'wrapTable', 0, 0, 0, 0, { w: 170 });
  sub(b, rng, out, 'rollBin', 115, 0, -10, 0);
  if (rng() < 0.7) sub(b, rng, out, 'presentPile', -20, 0, 95, 0, { n: 4 });
  if (rng() < 0.6) sub(b, rng, out, 'critter', rr(rng, -40, 40), 0, 62, P);
  return out;
});
def('hayCorner', (b, rng) => {
  const out = acc();
  sub(b, rng, out, 'hayStack', 0, 0, 0, 0);
  sub(b, rng, out, 'carrotBucket', -70, 0, 50, 0);
  if (rng() < 0.6) sub(b, rng, out, 'trough', 20, 0, 120, 0);
  return out;
});
def('flourSacks', (b, rng) => {
  for (let i = 0; i < 3; i++) {
    b.at(i * 34 - 34 + rr(rng, -3, 3), 0, rr(rng, -4, 4), rr(rng, -0.4, 0.4));
    b.lathe('fsack', [0.01, 0, 15, 1, 18, 14, 16, 34, 9, 42, 0.01, 44], C.paper, 16);
    b.box(-13, 14, 13.5, 13, 24, 16, pick(rng, [C.blue, C.red, X.pine]));
    b.pop();
  }
  return { solids: [[-54, 0, -20, 54, 44, 20]] };
});
// Tall rolling rack of baking trays (the trays are surfaces).
def('bakeRack', (b, rng) => {
  const w = 60, d = 46, tops = [];
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) b.box(x - 1.5, 6, z - 1.5, x + 1.5, 170, z + 1.5, C.metal);
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) b.sph(x, 3, z, 3, C.dark);
  for (let i = 0; i < 5; i++) {
    const y = 20 + i * 33;
    b.box(-w / 2 + 1, y, -d / 2 + 1, w / 2 - 1, y + 2, d / 2 - 1, C.greyL);
    for (let k = 0; k < 2; k++) if (rng() < 0.7) b.cyl(rr(rng, -20, 20), rr(rng, -14, 14), y + 2, y + 3.2, 3, pick(rng, [C.tan, X.choc]), 12);
    if (i > 0) tops.push([-w / 2 + 4, w / 2 - 4, -d / 2 + 4, d / 2 - 4, y + 2, 1, 'tray']);
  }
  return { tops, solids: [[-w / 2 - 2, 0, -d / 2 - 2, w / 2 + 2, 21, d / 2 + 2]].concat([-w / 2, w / 2].flatMap((x) => [-d / 2, d / 2].map((z) => [x - 2, 0, z - 2, x + 2, 172, z + 2]))) };
});

// Christmas market stall: a little wooden hut with a striped-free scalloped awning and a
// counter (the counter is a surface). Front +z.
def('marketStall', (b, rng, o = {}) => {
  const w = o.w || 170, d = 90, col = o.col || pick(rng, [C.woodD, C.wood, '#b5763f']), aw = pick(rng, [C.red, X.pine, C.blue]);
  b.box(-w / 2, 0, -d / 2, w / 2, 6, d / 2, tint(col, -0.15));
  b.box(-w / 2, 6, -d / 2, w / 2, 210, -d / 2 + 6, col);
  for (const x of [-w / 2, w / 2 - 6]) b.box(x, 6, -d / 2, x + 6, 210, d / 2, col);
  b.box(-w / 2 + 6, 6, d / 2 - 22, w / 2 - 6, 92, d / 2 - 2, tint(col, 0.1));
  b.box(-w / 2 + 2, 92, d / 2 - 30, w / 2 - 2, 98, d / 2 + 6, C.woodL);
  // roof and a scalloped awning
  b.profile('stallRoof', [-w / 2 - 14, 0, w / 2 + 14, 0, w / 2 + 14, 6, 0, 46, -w / 2 - 14, 6], -d / 2 - 10, d / 2 + 16, aw);
  b.parts[b.parts.length - 1].m.premultiply(new M4().makeTranslation(0, 210, 0));
  b.box(-w / 2 - 14, 214, -d / 2 - 10, w / 2 + 14, 220, d / 2 + 16, C.white);
  const n = Math.round(w / 22);
  for (let i = 0; i < n; i++) b.sph(-w / 2 - 6 + (i + 0.5) * (w + 12) / n, 200, d / 2 + 16, (w + 12) / n / 2, i % 2 ? C.white : aw, 9, 2, 10, 6);
  b.box(-w / 2 - 14, 200, d / 2 + 14, w / 2 + 14, 210, d / 2 + 17, aw);
  // fairy lights and a sign
  for (let i = 0; i < n * 2; i++) b.sph(-w / 2 - 6 + (i + 0.5) * (w + 12) / (n * 2), 190 - Math.sin((i / (n * 2)) * P * 3) ** 2 * 6, d / 2 + 15, 1.8, pick(rng, [C.yellow, C.red, C.sky, C.white, C.lime]));
  b.box(-36, 164, -d / 2 + 6, 36, 188, -d / 2 + 8, C.cream);
  b.box(-30, 172, -d / 2 + 8, 30, 178, -d / 2 + 8.4, pick(rng, [C.red, X.pine]));
  // goods on the back shelves
  for (const y of [120, 150]) {
    b.box(-w / 2 + 6, y, -d / 2 + 6, w / 2 - 6, y + 3, -d / 2 + 24, C.woodL);
    for (let x = -w / 2 + 16; x < w / 2 - 14; x += rr(rng, 14, 22)) {
      b.at(x, y + 3, -d / 2 + 15, rr(rng, -0.4, 0.4));
      MODELS[pick(rng, ['present', 'ornamentBox', 'pineCones', 'tinyTree', 'lantern', 'poinsettia', 'toySoldier'])](b, rng, { w: 12, d: 12, h: 12, h2: 30 });
      b.pop();
    }
  }
  return { tops: [[-w / 2 + 6, w / 2 - 6, d / 2 - 26, d / 2 + 4, 98, 1, 'stall']], solids: [[-w / 2 - 14, 0, -d / 2 - 10, w / 2 + 14, 98, d / 2 + 17], [-w / 2, 98, -d / 2, w / 2, 210, -d / 2 + 30], [-w / 2 - 14, 186, -d / 2 - 10, w / 2 + 14, 256, d / 2 + 17]] };
});

// ================================================================= litter and goings-on
def('paperScrap', (b, rng) => { const c = pick(rng, GIFT); b.at(0, 0, 0, rng() * P).box(-7, 0, -5, 7, 0.3, 5, c).sph(rr(rng, -4, 4), 0.3, rr(rng, -2, 2), 1.2, tint(c, 0.5), 1.2, 0.1, 6, 4).pop(); if (rng() < 0.5) b.at(rr(rng, 6, 12), 2, 0, 0).sph(0, 0, 0, 3, c, 2.4, 3, 8, 5).pop(); return {}; });
def('ribbonCurl', (b, rng) => { const c = pick(rng, RIBBON); b.curve('rcurl', [[-8, 0.5, 0], [-4, 2.5, 4], [0, 0.5, 0], [4, 2.5, -4], [8, 0.5, 0], [10, 2, 3]], 0.5, c, 16); return {}; });
def('tinsel', (b, rng) => { const c = pick(rng, [C.red, C.lime, C.sky, C.pink, C.metal]); b.curve('tinsel', [[-14, 1, -2], [-6, 1.2, 3], [2, 1, -3], [10, 1.2, 2], [15, 1, -1]], 1.2, c, 16); return {}; });
def('woodShavings', (b, rng) => { for (let i = 0; i < 6; i++) b.at(rr(rng, -10, 10), 0.6, rr(rng, -8, 8), rng() * P).arc(0, 0, 0, 2, 0.5, pick(rng, [C.woodL, C.tan]), 4, 0).pop(); return {}; });
def('crumbs', (b, rng) => { for (let i = 0; i < 7; i++) b.sph(rr(rng, -6, 6), 0.4, rr(rng, -6, 6), rr(rng, 0.6, 1.2), pick(rng, [C.tan, X.choc, C.woodL]), 0.4, rr(rng, 0.6, 1.2), 6, 4); return {}; });
def('confetti', (b, rng) => { for (let i = 0; i < 10; i++) b.at(rr(rng, -10, 10), 0.1, rr(rng, -10, 10), rng() * P).box(-0.8, 0, -0.5, 0.8, 0.15, 0.5, pick(rng, [C.red, C.yellow, C.lime, C.sky, C.pink])).pop(); return {}; });
def('pineNeedles', (b, rng) => { for (let i = 0; i < 8; i++) b.at(rr(rng, -8, 8), 0.3, rr(rng, -8, 8), rng() * P).box(-1.5, 0, -0.2, 1.5, 0.3, 0.2, X.pineD).pop(); return {}; });
// An elf up a step ladder, hanging a garland.
def('ladderElf', (b, rng) => {
  MODELS.stepLadder(b, rng, {});
  b.at(0, 92, 8, 0); MODELS.critterWave(b, rng, {}); b.pop();
  b.curve('ladderGarland', [[-70, 210, 22], [-30, 196, 26], [0, 205, 30], [30, 195, 26], [70, 212, 22]], 3, X.pine, 20);
  for (let i = 0; i < 6; i++) b.sph(-60 + i * 24, 200 + (i % 2) * 6, 28, 2, pick(rng, [X.berry, C.yellow, C.sky]));
  return { solids: [[-75, 0, -40, 75, 240, 40]] };
});
// Elves having a snowball fight behind a snow wall.
def('snowballFight', (b, rng) => {
  for (let i = 0; i < 5; i++) b.sph(-60 + i * 30, 12, 0, 18, C.white, 14, 16, 12, 8);
  for (let i = 0; i < 6; i++) b.sph(rr(rng, -70, 70), 4, rr(rng, 20, 60), 4, C.white);
  b.at(-20, 0, -50, 0); MODELS.critterWave(b, rng, {}); b.pop();
  b.at(40, 0, -45, 0.3); MODELS.critter(b, rng, {}); b.pop();
  b.at(10, 0, 110, P); MODELS.critterWave(b, rng, {}); b.pop();
  b.sph(25, 150, 50, 5, C.white);
  return { solids: [[-80, 0, -80, 80, 150, 140]] };
});
