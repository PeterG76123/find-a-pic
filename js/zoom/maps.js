// The map stages of the Zoom journey: one country, seen closer and closer.
//
// The planet's home country is drawn as an illustrated map (Country), split into states.
// The middle state fills the next picture (State), split into counties, and the middle
// county fills the one after (County), split into parishes of farms, woods and villages.
// All three come from one plan made from the journey's seed, in "country coordinates" (the
// Country picture's own). A deeper picture shows the same coast, borders, rivers and roads
// scaled up, so each dive lands on exactly the shape it flew into.
import { THREE, projU, projV } from '../gl.js';
import { B, C, mulberry32, rr, pick, tint, def } from '../kit.js';
import { V3, M4, TAU, MBB, PW, PH, PIC, atUVy, T, S1, RY, RZ, Stage, pickW } from '../zoom-core.js';
import { LAND } from '../kit-planet.js';
import { planetPlan, homeCountry, COUNTRY_COLS } from '../zoom.js';
import { CROP_KINDS, LAND_WATER } from './kit-maps.js';

const SEA = '#57ace6';
const SAND = '#fff6dc'; // the beaches and the border strips between regions
// Map colours for regions (neighbours differ), and the faded colour of land outside the
// region a picture is about.
const REGION_COLS = ['#9fd67a', '#c9e07a', '#8fd6a0', '#f2c48f', '#dcc6ee', '#f4bcc8', '#f6e08a', '#b9e6a0', '#e6d39a'];
const fade = (c) => tint(c, 0.5);
const mix = (a, b, k) => { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16); const ch = (sh) => Math.round(((pa >> sh) & 255) * (1 - k) + ((pb >> sh) & 255) * k); return '#' + ((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1); };
// Shades of one colour for the regions inside it (a country's states, a state's counties).
const shades = (c) => [c, tint(c, 0.3), tint(c, -0.13), mix(c, '#f6d86a', 0.45), mix(c, '#8fd06a', 0.45), mix(c, '#f4a8bc', 0.4), mix(c, '#a8d8c0', 0.42), mix(c, '#d8c0f0', 0.42)];
// Colours for points seeds (neighbours, found by testing the midpoints between them, differ).
function colourRegions(rng, seeds, inside, pal) {
  const nb = seeds.map(() => new Set());
  for (let i = 0; i < seeds.length; i++) for (let j = i + 1; j < seeds.length; j++) {
    const m = [(seeds[i][0] + seeds[j][0]) / 2, (seeds[i][1] + seeds[j][1]) / 2], k = nearest(seeds, m[0], m[1]);
    if ((k === i || k === j) && inside(m[0], m[1])) { nb[i].add(j); nb[j].add(i); }
  }
  const cols = [];
  const order = pal.slice(1).sort(() => rng() - 0.5);
  seeds.forEach((_, i) => { const used = new Set([...nb[i]].map((j) => cols[j])); cols[i] = (i === 0 && !used.has(pal[0]) ? pal[0] : null) || order.find((c) => !used.has(c)) || pal[i % pal.length]; });
  return cols;
}

// ================================================================= shapes
// A star-shaped blob round (cx, cy): radius rx, ry times a wobble with coastline detail.
function blob(rng, cx, cy, rx, ry, amp = 0.17) {
  const h = [];
  for (let k = 2; k <= 9; k++) h.push([k, rr(rng, 0, TAU), amp * rr(rng, 0.35, 1) / Math.pow(k, 0.75)]);
  for (let k = 11; k <= 46; k += 1 + Math.floor(rng() * 3)) h.push([k, rr(rng, 0, TAU), rr(rng, 0.004, 0.011)]);
  const f = (a) => { let s = 1; for (const [k, ph, am] of h) s += am * Math.sin(k * a + ph); return s; };
  return { cx, cy, rx, ry, f };
}
const inBlob = (s, u, v) => { const x = (u - s.cx) / s.rx, y = (v - s.cy) / s.ry; return Math.hypot(x, y) < s.f(Math.atan2(y, x)); };
function blobPoly(s, n) { const p = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, r = s.f(a); p.push([s.cx + s.rx * r * Math.cos(a), s.cy + s.ry * r * Math.sin(a)]); } return p; }
// Keeps the part of polygon P on the side of the bisector nearer to point a than to b.
function clipNear(P, a, b) {
  const nx = b[0] - a[0], ny = b[1] - a[1], c = (b[0] * b[0] + b[1] * b[1] - a[0] * a[0] - a[1] * a[1]) / 2;
  const f = (p) => c - (p[0] * nx + p[1] * ny);
  return clipBy(P, f);
}
function clipBy(P, f) {
  const out = [];
  for (let i = 0; i < P.length; i++) {
    const p = P[i], q = P[(i + 1) % P.length], fp = f(p), fq = f(q);
    if (fp >= 0) out.push(p);
    if ((fp >= 0) !== (fq >= 0)) { const t = fp / (fp - fq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  }
  return out;
}
function clipRect(P, x0, y0, x1, y1) {
  P = clipBy(P, (p) => p[0] - x0); if (P.length) P = clipBy(P, (p) => x1 - p[0]);
  if (P.length) P = clipBy(P, (p) => p[1] - y0); if (P.length) P = clipBy(P, (p) => y1 - p[1]);
  return P;
}
function cell(P, seeds, i) { let Q = P; for (let j = 0; j < seeds.length && Q.length; j++) if (j !== i) Q = clipNear(Q, seeds[i], seeds[j]); return Q; }
const nearest = (list, u, v) => { let bi = 0, bd = Infinity; for (let i = 0; i < list.length; i++) { const d = (list[i][0] - u) ** 2 + (list[i][1] - v) ** 2; if (d < bd) { bd = d; bi = i; } } return bi; };
// n well spread points among candidate points pts (farthest-point picks, then smoothed).
function spread(rng, pts, n) {
  if (!pts.length) return [];
  const S = [pts[Math.floor(rng() * pts.length)].slice()];
  while (S.length < n) {
    let best = null, bd = -1;
    for (let i = 0; i < pts.length; i += 3) { const p = pts[i]; let d = Infinity; for (const s of S) d = Math.min(d, (s[0] - p[0]) ** 2 + (s[1] - p[1]) ** 2); if (d > bd) { bd = d; best = p; } }
    S.push(best.slice());
  }
  for (let it = 0; it < 3; it++) {
    const acc = S.map(() => [0, 0, 0]);
    for (const p of pts) { const k = nearest(S, p[0], p[1]); acc[k][0] += p[0]; acc[k][1] += p[1]; acc[k][2]++; }
    acc.forEach((a, k) => { if (a[2]) { S[k][0] = a[0] / a[2] + rr(rng, -2, 2) * 0; S[k][1] = a[1] / a[2]; } });
  }
  return S;
}
// Middle, reach and size of the points of pts that belong to region test.
function stats(pts, test, area) {
  let n = 0, su = 0, sv = 0;
  const mine = pts.filter((p) => test(p[0], p[1]));
  for (const p of mine) { su += p[0]; sv += p[1]; n++; }
  const cu = su / Math.max(1, n), cv = sv / Math.max(1, n);
  let mu = 1, mv = 1;
  for (const p of mine) { mu = Math.max(mu, Math.abs(p[0] - cu)); mv = Math.max(mv, Math.abs(p[1] - cv)); }
  return { c: [cu, cv], mu: mu * 1.04, mv: mv * 1.04, r: Math.sqrt(area * n / pts.length / Math.PI), mine };
}

// ================================================================= the plan
const NAME_A = ['Bel', 'Mor', 'Tav', 'Lin', 'Sor', 'Pel', 'Cor', 'Dun', 'Ver', 'Ash', 'Kal', 'Rin', 'Gol', 'Fern', 'Ost', 'Wil'];
const NAME_B = ['ovia', 'land', 'aria', 'ania', 'enia', 'ora', 'etta', 'ica', 'onia', 'avia', 'mark', 'ovar'];
const STATE_THEMES = ['mountain', 'forest', 'farm', 'lakes', 'hills', 'metro', 'farm', 'wine', 'orchard', 'marsh', 'forest', 'hills', 'desert', 'snow'];
const plans = new Map();
export function mapPlan(seed) {
  if (plans.has(seed)) return plans.get(seed);
  const rng = mulberry32(seed ^ 0x3a9c11);
  const planet = planetPlan(seed ^ 0x9e37), hc = homeCountry(planet);
  const plan = { seed, name: pick(rng, NAME_A) + pick(rng, NAME_B), col: COUNTRY_COLS[hc.col], flag: hc.flag, sea: SEA };
  plan.coast = blob(rng, 0, 0, 352, 256);
  // neighbouring countries peek in at two or three edges; the rest is open sea
  const sides = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]].sort(() => rng() - 0.5).slice(0, 2 + Math.floor(rng() * 2));
  plan.nbs = sides.map(([x, y], i) => ({ ...blob(rng, x * 560 + rr(rng, -60, 60), y * 430 + rr(rng, -60, 60), 300, 260, 0.2), col: COUNTRY_COLS[(hc.col + 1 + i) % COUNTRY_COLS.length] }));
  // states: twelve well spread seeds inside the coast
  const cand = [];
  for (let i = 0; i < 6000; i++) { const u = rr(rng, -400, 400), v = rr(rng, -300, 300); if (inBlob(plan.coast, u, v)) cand.push([u, v]); }
  plan.S = spread(rng, cand, 12);
  const inState = (i) => (u, v) => inBlob(plan.coast, u, v) && nearest(plan.S, u, v) === i;
  const stS = plan.S.map((_, i) => stats(cand, inState(i), 800 * 600 * cand.length / 6000));
  plan.home = [0];
  // the state the journey goes into: a good-sized one near the middle
  let hs = 0, hb = Infinity;
  stS.forEach((s, i) => { const d = Math.hypot(...s.c) - s.r * 0.6; if (d < hb) { hb = d; hs = i; } });
  plan.homeState = hs;
  const themes = STATE_THEMES.slice().sort(() => rng() - 0.5);
  plan.stateTheme = plan.S.map((_, i) => themes[i % themes.length]);
  plan.stateCol = colourRegions(rng, plan.S, (u, v) => inBlob(plan.coast, u, v), shades(plan.col));
  // counties inside the home state, and parishes inside the home county
  const sCand = [];
  const st = stS[hs];
  for (let i = 0; i < 9000 && sCand.length < 4000; i++) { const u = st.c[0] + rr(rng, -st.mu, st.mu), v = st.c[1] + rr(rng, -st.mv, st.mv); if (inState(hs)(u, v)) sCand.push([u, v]); }
  plan.K = spread(rng, sCand, 10);
  const inCounty = (i) => (u, v) => inState(hs)(u, v) && nearest(plan.K, u, v) === i;
  const stK = plan.K.map((_, i) => stats(sCand, inCounty(i), (2 * st.mu) * (2 * st.mv) * sCand.length / 9000));
  let hk = 0; hb = Infinity;
  stK.forEach((s, i) => { const d = Math.hypot(s.c[0] - st.c[0], s.c[1] - st.c[1]) - s.r * 0.5; if (d < hb) { hb = d; hk = i; } });
  plan.homeCounty = hk;
  plan.countyTheme = plan.K.map(() => pick(rng, SUB[plan.stateTheme[hs]]));
  plan.countyCol = colourRegions(rng, plan.K, inState(hs), shades(plan.stateCol[hs]));
  const ck = stK[hk], kCand = [];
  for (let i = 0; i < 9000 && kCand.length < 4000; i++) { const u = ck.c[0] + rr(rng, -ck.mu, ck.mu), v = ck.c[1] + rr(rng, -ck.mv, ck.mv); if (inCounty(hk)(u, v)) kCand.push([u, v]); }
  plan.R = spread(rng, kCand, 9);
  const inParish = (i) => (u, v) => inCounty(hk)(u, v) && nearest(plan.R, u, v) === i;
  const stR = plan.R.map((_, i) => stats(kCand, inParish(i), (2 * ck.mu) * (2 * ck.mv) * kCand.length / 9000));
  let hp = 0; hb = Infinity;
  stR.forEach((s, i) => { const d = Math.hypot(s.c[0] - ck.c[0], s.c[1] - ck.c[1]) - s.r * 0.4; if (d < hb) { hb = d; hp = i; } });
  plan.homeParish = hp;
  const pt = SUB2[plan.countyTheme[hk]].slice().sort(() => rng() - 0.5);
  plan.parishTheme = plan.R.map((_, i) => (i === hp ? 'village' : pt[i % pt.length]));
  // each picture: centre and scale (picture = (country - c) * k), and its region's size
  const fit = (s) => ({ c: s.c, k: Math.min((PW / 2 * 0.9) / s.mu, (PH / 2 * 0.9) / s.mv) });
  plan.tr = [{ c: [0, 0], k: 1 }, fit(st), fit(ck)];
  plan.regionR = [Math.sqrt(352 * 256), st.r, ck.r, stR[hp].r];
  plan.centres = { state: st.c, county: ck.c, parish: stR[hp].c };
  // rivers: from inland down to the sea, wandering
  plan.rivers = [];
  for (let i = 0; i < 4; i++) {
    let u = rr(rng, -150, 150), v = rr(rng, -110, 110);
    if (!inBlob(plan.coast, u, v)) continue;
    let a = Math.atan2(v, u) + rr(rng, -0.6, 0.6);
    const pts = [[u, v]];
    for (let k = 0; k < 120 && inBlob(plan.coast, u, v); k++) { a += rr(rng, -0.35, 0.35); a = a * 0.85 + Math.atan2(v, u) * 0.15; u += Math.cos(a) * 7; v += Math.sin(a) * 7; pts.push([u, v]); }
    for (let k = 0; k < 4; k++) { u += Math.cos(a) * 7; v += Math.sin(a) * 7; pts.push([u, v]); }
    plan.rivers.push(pts);
  }
  // roads join the states' middles (a tree of the shortest links) and cross the home state
  plan.roads = [];
  const mids = stS.map((s) => s.c), done = [0];
  while (done.length < mids.length) {
    let bi = -1, bj = -1, bd = Infinity;
    for (const i of done) for (let j = 0; j < mids.length; j++) if (!done.includes(j)) { const d = Math.hypot(mids[i][0] - mids[j][0], mids[i][1] - mids[j][1]); if (d < bd) { bd = d; bi = i; bj = j; } }
    done.push(bj);
    plan.roads.push(wiggle(rng, mids[bi], mids[bj], 3));
  }
  for (let i = 0; i < 3; i++) { const a = stK[Math.floor(rng() * stK.length)].c, b = stK[Math.floor(rng() * stK.length)].c; if (a !== b) plan.roads.push(wiggle(rng, a, b, 1.2)); }
  // lanes from the village to the nearest parishes
  stR.filter((s) => s !== stR[hp]).sort((a, b) => Math.hypot(a.c[0] - stR[hp].c[0], a.c[1] - stR[hp].c[1]) - Math.hypot(b.c[0] - stR[hp].c[0], b.c[1] - stR[hp].c[1])).slice(0, 4).forEach((s) => plan.roads.push(wiggle(rng, stR[hp].c, s.c, 0.4)));
  plans.set(seed, plan);
  return plan;
}
function wiggle(rng, a, b, amp) {
  const pts = [], n = 8, nx = -(b[1] - a[1]), ny = b[0] - a[0], L = Math.hypot(nx, ny) || 1;
  for (let i = 0; i <= n; i++) { const t = i / n, w = i && i < n ? rr(rng, -amp, amp) * 3 : 0; pts.push([a[0] + (b[0] - a[0]) * t + nx / L * w, a[1] + (b[1] - a[1]) * t + ny / L * w]); }
  return pts;
}
// What a state's counties and a county's parishes are like.
const SUB = {
  mountain: ['mountain', 'mountain', 'forest', 'lakes', 'town'], forest: ['forest', 'forest', 'lakes', 'farm', 'town'], farm: ['farm', 'farm', 'farm', 'town', 'orchard', 'lakes'],
  lakes: ['lakes', 'lakes', 'forest', 'farm', 'town'], hills: ['hills', 'farm', 'wine', 'town', 'forest'], metro: ['town', 'town', 'farm', 'lakes', 'forest'],
  wine: ['wine', 'wine', 'hills', 'town', 'farm'], orchard: ['orchard', 'farm', 'town', 'hills'], marsh: ['lakes', 'farm', 'forest', 'town'],
  desert: ['desert', 'desert', 'town', 'hills'], snow: ['mountain', 'forest', 'lakes', 'town'],
};
const SUB2 = {
  mountain: ['woods', 'woods', 'pond', 'farmyard', 'fields'], forest: ['woods', 'woods', 'pond', 'fields', 'farmyard'], farm: ['fields', 'fields', 'farmyard', 'paddocks', 'orchard', 'woods', 'pond'],
  lakes: ['pond', 'woods', 'fields', 'paddocks', 'farmyard'], hills: ['paddocks', 'fields', 'woods', 'farmyard', 'orchard'], town: ['fields', 'farmyard', 'paddocks', 'woods', 'park'],
  wine: ['vines', 'vines', 'fields', 'farmyard', 'woods'], orchard: ['orchard', 'orchard', 'fields', 'farmyard', 'paddocks'], desert: ['fields', 'farmyard', 'paddocks', 'woods'],
};

// Which area a country point is in, at picture level L (0 Country, 1 State, 2 County):
// the section number used for that picture (see SEC below), and whether it is the
// picture's own region (where the things to find go).
const SEC_SEA = 20, SEC_NB = 21, SEC_STATE = 30, SEC_COUNTY = 50;
function sectionAt(plan, L, u, v) {
  if (!inBlob(plan.coast, u, v)) { const nb = plan.nbs.findIndex((s) => inBlob(s, u, v)); return nb < 0 ? SEC_SEA : SEC_NB + nb; }
  const s = nearest(plan.S, u, v);
  if (L === 0) return s;
  if (s !== plan.homeState) return SEC_STATE + s;
  const k = nearest(plan.K, u, v);
  if (L === 1) return k;
  if (k !== plan.homeCounty) return SEC_COUNTY + k;
  return nearest(plan.R, u, v);
}

// ================================================================= drawing helpers
function prepG(g) {
  const n = g.attributes.position.count;
  const idx = g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: n }, (_, i) => i);
  return { pos: g.attributes.position.array, nor: g.attributes.normal.array, n, idx };
}
// A flat slab whose top outline, seen from the camera, is picture polygon P (absolute
// picture coords), from height y0 to y1.
function slabPic(b, P, y0, y1, col) {
  if (P.length < 3) return;
  const s = new THREE.Shape();
  P.forEach(([u, v], i) => { const p = atUVy(u, v, y1); i ? s.lineTo(p.x, -p.z) : s.moveTo(p.x, -p.z); });
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 1 }).rotateX(-Math.PI / 2);
  b.add(prepG(g), new M4().makeTranslation(0, y0, 0).scale(new V3(1, y1 - y0, 1)), col);
  g.dispose();
}
// Moves every point of P towards its middle by d (a border strip shows round it).
function inset(P, d) {
  let cu = 0, cv = 0, a = 0;
  for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], w = p[0] * q[1] - q[0] * p[1]; a += w; cu += (p[0] + q[0]) * w; cv += (p[1] + q[1]) * w; }
  if (Math.abs(a) < 1e-6) return P;
  cu /= 3 * a; cv /= 3 * a;
  return P.map(([u, v]) => { const L = Math.hypot(u - cu, v - cv); const k = L > d * 1.5 ? (L - d) / L : 0.33; return [cu + (u - cu) * k, cv + (v - cv) * k]; });
}
// A ribbon (river or road) along picture polyline pts, w wide.
function ribbon(pts, w) {
  const L = [], R = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b2 = pts[Math.min(pts.length - 1, i + 1)];
    let nx = -(b2[1] - a[1]), ny = b2[0] - a[0]; const n = Math.hypot(nx, ny) || 1; nx /= n; ny /= n;
    L.push([pts[i][0] + nx * w / 2, pts[i][1] + ny * w / 2]); R.push([pts[i][0] - nx * w / 2, pts[i][1] - ny * w / 2]);
  }
  return L.concat(R.reverse());
}
// Catmull-Rom smoothing so a line stays smooth however far it is zoomed.
function smooth(pts, step) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const n = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
// Splits a picture polyline into the runs that are inside the picture (with a margin).
function runsIn(pts, m) {
  const runs = []; let cur = [];
  for (const p of pts) { if (Math.abs(p[0]) < PW / 2 + m && Math.abs(p[1]) < PH / 2 + m) cur.push(p); else { if (cur.length > 1) runs.push(cur); cur = []; } }
  if (cur.length > 1) runs.push(cur);
  return runs;
}


// ================================================================= the ground of a map picture
def('mp_ground', (b, rng, o) => { mapGround(b, mapPlan(o.seed), o.L); return {}; });
def('mp_lines', (b, rng, o) => { mapLines(b, mapPlan(o.seed), o.L, [], [], []); return {}; });
function mapGround(b, plan, L) {
  const tr = plan.tr[L], toPic = ([u, v]) => [(u - tr.c[0]) * tr.k, (v - tr.c[1]) * tr.k];
  const R = [-PW / 2 - 30, -PH / 2 - 30, PW / 2 + 30, PH / 2 + 30];
  slabPic(b, [[R[0] - 60, R[1] - 60], [R[2] + 60, R[1] - 60], [R[2] + 60, R[3] + 60], [R[0] - 60, R[3] + 60]], -0.6, 0, plan.sea);
  const nCoast = Math.min(24000, Math.round(1400 * Math.pow(tr.k, 0.85)));
  const coast = blobPoly(plan.coast, nCoast);
  const pic = (P0) => clipRect(P0.map(toPic), ...R);
  for (const nb of plan.nbs) { const p = pic(blobPoly(nb, Math.min(12000, Math.round(900 * Math.pow(tr.k, 0.85))))); slabPic(b, p, 0, TOP - 0.15, fade(nb.col)); }
  slabPic(b, pic(coast), 0, TOP - 0.1, SAND);
  // the regions: own ones in bright map colours, the rest faded
  const regions = []; // [section, polygon]
  if (L === 0) plan.S.forEach((_, i) => regions.push([i, cell(coast, plan.S, i)]));
  else {
    plan.S.forEach((_, i) => { if (i !== plan.homeState) regions.push([SEC_STATE + i, cell(coast, plan.S, i)]); });
    const sp = cell(coast, plan.S, plan.homeState);
    if (L === 1) plan.K.forEach((_, i) => regions.push([i, cell(sp, plan.K, i)]));
    else {
      plan.K.forEach((_, i) => { if (i !== plan.homeCounty) regions.push([SEC_COUNTY + i, cell(sp, plan.K, i)]); });
      const kp = cell(sp, plan.K, plan.homeCounty);
      plan.R.forEach((_, i) => regions.push([i, cell(kp, plan.R, i)]));
    }
  }
  // region colours come from the plan, so a region keeps its colour in every picture
  const colOf = (sec) => (L === 0 ? plan.stateCol[sec] : sec >= SEC_COUNTY ? fade(plan.countyCol[sec - SEC_COUNTY]) : sec >= SEC_STATE ? fade(plan.stateCol[sec - SEC_STATE]) : L === 1 ? plan.countyCol[sec] : PARISH_GROUND[plan.parishTheme[sec]] || '#9ad97a');
  for (const [s, poly] of regions) {
    const p = pic(poly);
    if (p.length < 3) continue;
    slabPic(b, inset(p, 2.2), TOP - 0.1, TOP, colOf(s));
  }
}
// Rivers and roads of map picture L: drawn into b (if given), with the points along them
// (kept clear of things), places on the water and points along the roads.
function mapLines(b, plan, L, lines, waters, roadPts) {
  const tr = plan.tr[L], toPic = ([u, v]) => [(u - tr.c[0]) * tr.k, (v - tr.c[1]) * tr.k];
  const secOf = (u, v) => sectionAt(plan, L, u / tr.k + tr.c[0], v / tr.k + tr.c[1]);
  const rw = [2.2, 4.2, 7][L], dw = [1.3, 2.8, 5][L];
  for (const rv of plan.rivers) for (const run of runsIn(smooth(rv.map(toPic), 4), 30)) {
    if (b) { slabPic(b, ribbon(run, rw + 1.6), TOP - 0.05, TOP + 0.02, '#cfe9b0'); slabPic(b, ribbon(run, rw), TOP, TOP + 0.08, LAND_WATER); }
    for (let i = 0; i < run.length; i += 2) { lines.push([...run[i], rw / 2 + 1.5]); if (i % 6 === 0) waters.push([run[i][0], run[i][1], rw / 2]); }
  }
  for (const rd of plan.roads) for (const run of runsIn(smooth(rd.map(toPic), 4), 30)) {
    // roads stay on the land
    const land = run.filter(([u, v]) => { const s = secOf(u, v); return s !== SEC_SEA && s < SEC_NB || s >= SEC_STATE; });
    if (land.length < 2) continue;
    if (b) {
      slabPic(b, ribbon(land, dw), TOP, TOP + 0.12, L === 2 ? '#8e8a86' : '#b9b2aa');
      if (L >= 1) for (let i = 0; i < land.length - 1; i += 3) { const [u, v] = land[i], [u2, v2] = land[i + 1]; const a = Math.atan2(v2 - v, u2 - u); slabPic(b, ribbon([[u - Math.cos(a) * dw * 0.4, v - Math.sin(a) * dw * 0.4], [u + Math.cos(a) * dw * 0.4, v + Math.sin(a) * dw * 0.4]], dw * 0.12), TOP + 0.12, TOP + 0.16, C.white); }
    }
    for (let i = 0; i < land.length - 1; i += 2) { lines.push([...land[i], dw / 2 + 1.2]); roadPts.push([land[i][0], land[i][1], Math.atan2(land[i + 1][1] - land[i][1], land[i + 1][0] - land[i][0])]); }
  }
}

// ================================================================= building a map picture
// What fills each kind of area, at each level: [model, weight, scale range].
const F = [1.7, 2.4, 2.6]; // how big the planet's land models are drawn, by level
const BIG = { // big features, per 10 000 square units of area: [model, count, r range (planet units)]
  0: {
    mountain: [['mountains', 2.2, [7, 11]], ['lake', 0.8, [2, 3]], ['forest', 3, [3, 5]]],
    forest: [['forest', 7, [3.5, 5.5]], ['lake', 1.2, [2, 3.2]], ['village', 1.2, [3, 4]]],
    farm: [['farm', 7, [3, 4.2]], ['village', 2.2, [3, 4.2]], ['forest', 1.2, [2.5, 3.5]]],
    lakes: [['lake', 3.5, [2.2, 4]], ['forest', 3.5, [3, 4.5]], ['village', 1.5, [3, 4]]],
    hills: [['hill', 4, [3, 5]], ['farm', 3, [3, 4]], ['village', 1.5, [3, 4]], ['forest', 1.2, [2.5, 3.5]]],
    metro: [['city', 3.5, [4, 6]], ['village', 3, [3, 4.2]], ['farm', 1.5, [3, 4]]],
    wine: [['hill', 3, [3, 4.5]], ['village', 1.8, [3, 4]], ['farm', 1.5, [3, 4]]],
    orchard: [['farm', 3, [3, 4]], ['village', 1.8, [3, 4]], ['forest', 1.2, [2.5, 3.5]]],
    marsh: [['lake', 6, [1.5, 2.6]], ['forest', 1.5, [2.5, 3.5]], ['village', 1, [3, 4]]],
    desert: [['oasis', 1.6, [2.2, 3]], ['mountains', 1.2, [6, 9]], ['pyramids', 0.5, [2.2, 3]]],
    snow: [['mountains', 2.2, [7, 10]], ['lake', 0.6, [2, 3]], ['forest', 0.8, [2.5, 3.5]]],
  },
};
const FILL = { // small things, by weight
  0: {
    mountain: [['treePine', 4], ['snowPine', 2], ['rocks', 1.5], ['house', 0.3]],
    forest: [['treeRound', 3], ['treePine', 3], ['mp_birch', 0.6], ['house', 0.3], ['rocks', 0.3]],
    farm: [['treeRound', 2], ['sheep', 1.2], ['cows', 1.2], ['house', 1], ['flowers', 0.8], ['mp_haybales', 0.6]],
    lakes: [['treeRound', 2.5], ['treePine', 1.5], ['house', 0.6], ['flowers', 0.6], ['mp_rowboat', 0.2]],
    hills: [['treeRound', 2.5], ['sheep', 1.5], ['house', 0.7], ['flowers', 1], ['rocks', 0.5]],
    metro: [['house', 3], ['treeRound', 2], ['mp_car', 0.8], ['flowers', 0.5]],
    wine: [['mp_vineyard', 1.6], ['treeRound', 1.2], ['house', 0.6], ['mp_poplar', 0.8]],
    orchard: [['mp_orchard', 1.4], ['treeRound', 1.5], ['house', 0.6], ['sheep', 0.4]],
    marsh: [['flowers', 2], ['treeRound', 1.5], ['mp_bush', 1.5], ['house', 0.3]],
    desert: [['cactus', 3], ['dunes', 2], ['rocks', 1.5], ['camel', 0.6]],
    snow: [['snowPine', 3], ['iceBlocks', 2], ['igloo', 0.5], ['penguins', 0.3], ['rocks', 1]],
  },
};
const SEA_FILL = [['wave', 3], ['sailboat', 1.4], ['fishingBoat', 0.9], ['cargoShip', 0.35], ['rowboat', 0.6], ['turtle', 0.4], ['buoySea', 0.5], ['island', 0.25]];

const TOP = 1.25; // height of the land's top (the sea is at 0)

export function buildMap(gl, seed, L, spec) {
  const plan = mapPlan(seed);
  const tr = plan.tr[L];
  const st = new Stage(gl, seed ^ (0x6e11 + L * 977));
  const w = st.w, lay = mulberry32(seed ^ (0x2b7 + L * 131));
  const toPic = ([u, v]) => [(u - tr.c[0]) * tr.k, (v - tr.c[1]) * tr.k];
  const toCty = (u, v) => [u / tr.k + tr.c[0], v / tr.k + tr.c[1]];
  const secOf = (u, v) => { const [x, y] = toCty(u, v); return sectionAt(plan, L, x, y); };
  const own = (i) => i < SEC_SEA;
  const nOwn = L === 0 ? plan.S.length : L === 1 ? plan.K.length : plan.R.length;

  // ------------------------------------------------------------ the sections, on a grid
  const G = 3, gw = Math.ceil(PW / G), gh = Math.ceil(PH / G);
  const gs = new Int16Array(gw * gh), ge = new Float32Array(gw * gh);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) gs[j * gw + i] = secOf(-PW / 2 + (i + 0.5) * G, -PH / 2 + (j + 0.5) * G);
  // distance (units) from each cell to the nearest cell of another section
  for (let k = 0; k < gs.length; k++) {
    const i = k % gw, j = (k / gw) | 0, s = gs[k];
    ge[k] = (i > 0 && gs[k - 1] !== s) || (i < gw - 1 && gs[k + 1] !== s) || (j > 0 && gs[k - gw] !== s) || (j < gh - 1 && gs[k + gw] !== s) ? G / 2 : 1e9;
  }
  for (let pass = 0; pass < 2; pass++) {
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const k = j * gw + i; if (i) ge[k] = Math.min(ge[k], ge[k - 1] + G); if (j) ge[k] = Math.min(ge[k], ge[k - gw] + G); if (i && j) ge[k] = Math.min(ge[k], ge[k - gw - 1] + G * 1.414); if (j && i < gw - 1) ge[k] = Math.min(ge[k], ge[k - gw + 1] + G * 1.414); }
    for (let j = gh - 1; j >= 0; j--) for (let i = gw - 1; i >= 0; i--) { const k = j * gw + i; if (i < gw - 1) ge[k] = Math.min(ge[k], ge[k + 1] + G); if (j < gh - 1) ge[k] = Math.min(ge[k], ge[k + gw] + G); if (i < gw - 1 && j < gh - 1) ge[k] = Math.min(ge[k], ge[k + gw + 1] + G * 1.414); if (j < gh - 1 && i) ge[k] = Math.min(ge[k], ge[k + gw - 1] + G * 1.414); }
  }
  const gidx = (u, v) => { const i = Math.floor((u + PW / 2) / G), j = Math.floor((v + PH / 2) / G); return i < 0 || j < 0 || i >= gw || j >= gh ? -1 : j * gw + i; };
  st.sec = (u, v) => { const k = gidx(u, v); return k < 0 ? { i: -1, edge: 0 } : { i: gs[k], edge: ge[k] }; };
  const area = new Map();
  for (const s of gs) area.set(s, (area.get(s) || 0) + G * G);
  const theme = (i) => (L === 0 ? (i < SEC_SEA ? plan.stateTheme[i] : null) : L === 1 ? (i < SEC_SEA ? plan.countyTheme[i] : null) : (i < SEC_SEA ? plan.parishTheme[i] : null));
  // a random point well inside section i
  const P = (i, m = 6) => {
    for (let t = 0; t < 200; t++) { const u = rr(lay, -PW / 2, PW / 2), v = rr(lay, -PH / 2, PH / 2), k = gidx(u, v); if (gs[k] === i && ge[k] >= m) return [u, v]; }
    return null;
  };
  // bounding boxes of the sections, to sample them quickly
  const boxes = new Map();
  for (let k = 0; k < gs.length; k++) { const s = gs[k], u = -PW / 2 + (k % gw) * G, v = -PH / 2 + ((k / gw) | 0) * G; const bx = boxes.get(s); if (!bx) boxes.set(s, [u, v, u + G, v + G]); else { bx[0] = Math.min(bx[0], u); bx[1] = Math.min(bx[1], v); bx[2] = Math.max(bx[2], u + G); bx[3] = Math.max(bx[3], v + G); } }
  const Pin = (i, m = 6) => {
    const bx = boxes.get(i); if (!bx) return null;
    for (let t = 0; t < 120; t++) { const u = rr(lay, bx[0], bx[2]), v = rr(lay, bx[1], bx[3]), k = gidx(u, v); if (k >= 0 && gs[k] === i && ge[k] >= m) return [u, v]; }
    return null;
  };

  // ------------------------------------------------------------ the ground, rivers and roads
  // (each drawn as one model, so a layout stores only the plan's seed and the level)
  w.putMatrix('mp_ground', new M4(), { seed, L, force: true });
  const lines = [], waters = [], roadPts = [];
  mapLines(null, plan, L, lines, waters, roadPts);
  w.putMatrix('mp_lines', new M4(), { seed, L, force: true });
  // nothing stands on the rivers and roads
  for (const [u, v, r] of lines) { const p = atUVy(u, v, TOP); st.space.add(p.x, p.y, p.z, r); }

  // ------------------------------------------------------------ helpers for putting things
  let avoid = null;
  // lakes, fields and paddocks are ground cover: things keep off them unless they belong
  // there (opt.cover: a boat on a lake, a cow in its paddock)
  const blockers = [];
  const put = (name, M, o = {}, opt = {}) => {
    const av = opt.cover ? (opt.avoid ?? avoid ?? null) : [...(opt.avoid ?? avoid ?? []), ...blockers];
    return st.put(name, M, o, { ...opt, avoid: av && av.length ? av : undefined });
  };
  const cover = (r) => { if (r) blockers.push(r.pb); return r; };
  const onCover = (u, v) => blockers.some((b2) => u > b2[0] && u < b2[2] && v > b2[1] && v < b2[3]);
  const ground = (u, v, y = TOP) => atUVy(u, v, y);
  const stand = (u, v, s, spin = lay() * TAU, y = TOP) => T(ground(u, v, y)).multiply(RY(spin)).multiply(S1(s));
  const features = []; // {kind, sec, u, v, r}
  const feat = (kind, sec, u, v, r, extra = {}) => features.push({ kind, sec, u, v, r, ...extra });
  const scatter = (i, name, n, s, o = {}, opt = {}) => {
    let k = 0;
    for (let t = 0; t < n * 4 && k < n; t++) {
      const p = Pin(i, opt.m ?? 3);
      if (!p) break;
      const sc = Array.isArray(s) ? rr(lay, s[0], s[1]) : s;
      const r = put(name, stand(p[0], p[1], sc), typeof o === 'function' ? o() : o, { k: 0.5, sec: i, margin: 6, ...opt });
      if (r) { k++; if (opt.onPut) opt.onPut(p, r); }
    }
    return k;
  };

  // ------------------------------------------------------------ the regions' big features
  const secs = [...area.keys()].filter((s) => s >= 0);
  const ownSecs = secs.filter(own).sort((a, b2) => a - b2);
  const env = { L, plan, st, lay, put, cover, onCover, blockers, boxOf: (s) => boxes.get(s), stand, ground, scatter, feat, features, Pin, P, secs, ownSecs, area, theme, own, waters, roadPts, toPic, toCty, secOf, F: F[L], avoidRef: () => avoid };
  spec.big(env);

  // ------------------------------------------------------------ the things to find
  // dealt out to the picture's own regions in turn, bigger ones more often
  const order = [];
  for (const s of ownSecs) { const n = Math.max(1, Math.round((area.get(s) || 0) / 4000)); for (let k = 0; k < n; k++) order.push(s); }
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(lay() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  let turn = 0;
  st.placeTargets(spec.types, spec.perType, (type) => {
    const s = order[turn++ % order.length];
    const r = spec.spot(env, type, s);
    return r && { ...r, sec: s };
  });

  // ------------------------------------------------------------ everything else
  avoid = w.targets.map((t) => t.pbAbs);
  env.avoid = avoid;
  spec.fill(env);
  // the sea: boats, waves and islands
  if (area.get(SEC_SEA)) {
    const n = Math.round(area.get(SEC_SEA) / 150);
    for (let t = 0, k = 0; t < n * 3 && k < n; t++) {
      const p = Pin(SEC_SEA, 4); if (!p) break;
      const name = pickW(lay, SEA_FILL);
      if (put(name, stand(p[0], p[1], F[L] * rr(lay, 0.85, 1.15), lay() * TAU, 0), {}, { k: 0.5, sec: SEC_SEA, margin: 4 })) k++;
    }
  }
  // the neighbours' land
  for (const s of secs.filter((x) => x >= SEC_NB && x < SEC_STATE)) {
    const n = Math.round((area.get(s) || 0) / 160);
    scatterFill(env, s, n, [['treeRound', 3], ['treePine', 2], ['house', 1.2], ['sheep', 0.6], ['flowers', 1], ['farm', 0.4]]);
  }
  // clouds drift over the map (not over the things to find)
  const [hu0, hv0] = toPic(L === 0 ? plan.centres.state : L === 1 ? plan.centres.county : plan.centres.parish);
  const homeR0 = (L < 2 ? plan.regionR[L + 1] : plan.regionR[3] * 0.55) * tr.k;
  if (L < 2) for (let t = 0, k = 0; t < 200 && k < (L ? 14 : 22); t++) {
    const u = rr(lay, -PW / 2, PW / 2), v = rr(lay, -PH / 2, PH / 2);
    if (Math.hypot(u - hu0, v - hv0) < homeR0 + 40) continue; // not over the way on
    if (put('cloud', T(ground(u, v, TOP + 22)).multiply(MBB).multiply(RZ(rr(lay, -0.15, 0.15))), { r: rr(lay, 4, 7) * F[L] * 0.8 }, { k: 0.45, solid: false })) k++;
  }

  // ------------------------------------------------------------ the way on, and where we came in
  const nextC = L === 0 ? plan.centres.state : L === 1 ? plan.centres.county : plan.centres.parish;
  const [hu, hv] = toPic(nextC);
  const home = { u: hu - PIC.u0, v: hv - PIC.v0, r: (L < 2 ? plan.regionR[L + 1] : plan.regionR[3] * 0.55) * tr.k };
  return st.scene({ sky: parseInt(plan.sea.slice(1), 16), globeR: plan.regionR[L] * tr.k, home, plan });
}
const PARISH_GROUND = { fields: '#b7dc84', farmyard: '#a9d67c', paddocks: '#9ad97a', orchard: '#a3d98a', woods: '#7fca6a', pond: '#9fd98c', vines: '#c9d98a', village: '#b9e0a0', park: '#93d77a' };

// The countryside's own models (barns, fields, cars) are drawn at this size, by level; the
// tree-like ones go with the planet's trees.
const MPS = [0.38, 0.55, 1.3];
const TREEISH = new Set(['mp_birch', 'mp_poplar', 'mp_bush']);
const NAME_SCALE = { flowers: 0.5, rocks: 0.75, mp_tufts: 1.6, mp_wildflowers: 1.6 };
// Cars and lorries driving along the roads of the picture's own regions.
export function traffic(env, every = 5) {
  const { roadPts, secOf, own, lay, st, L } = env;
  const s = MPS[L];
  for (let i = 0; i < roadPts.length; i += every) {
    const [u, v, a] = roadPts[i];
    if (!own(secOf(u, v)) || lay() < 0.35) continue;
    const side = lay() < 0.5 ? 1 : -1, w = [1.3, 2.8, 5][L] * 0.22;
    const pu = u - Math.sin(a) * side * w, pv = v + Math.cos(a) * side * w;
    const p0 = atUVy(pu, pv, TOP + 0.12), p1 = atUVy(pu + Math.cos(a), pv + Math.sin(a), TOP + 0.12);
    const ang = Math.atan2(-(p1.z - p0.z), p1.x - p0.x) + (side < 0 ? Math.PI : 0);
    st.put(lay() < 0.15 ? 'mp_truck' : 'mp_car', T(p0).multiply(RY(ang)).multiply(S1(s * rr(lay, 0.9, 1.05))), {}, { solid: false, margin: 4, avoid: env.avoid });
  }
}
// n things from table in section s, wherever they fit.
export function scatterFill(env, s, n, table, sMul = 1, avoidExtra = null) {
  const { put, stand, Pin, lay, F: f } = env;
  let fails = 0;
  for (let k = 0; k < n && fails < 400;) {
    const p = Pin(s, 2); if (!p) return;
    const name = pickW(lay, table);
    const o = name === 'farm' || name === 'forest' || name === 'village' ? { r: rr(lay, 3, 4.2) } : name === 'mp_vineyard' || name === 'mp_orchard' ? { w: rr(lay, 12, 18), d: rr(lay, 9, 13) } : name === 'mp_hedge' ? { L: rr(lay, 8, 14) } : {};
    const sc = (TREEISH.has(name) || !name.startsWith('mp_') ? f : MPS[env.L]) * (NAME_SCALE[name] || 1) * sMul * (name === 'mp_vineyard' || name === 'mp_orchard' ? 1 : rr(lay, 0.85, 1.15));
    if (put(name, stand(p[0], p[1], sc), o, { k: 0.5, sec: s, margin: 4, avoid: avoidExtra ? [...(env.avoid || []), ...avoidExtra] : undefined })) { k++; fails = 0; } else fails++;
  }
}
// A town: a church, shops and a crowd of cottages round a little square, s their size.
export function town(env, sec, u, v, R, s) {
  const { put, stand, lay, feat } = env;
  put('mp_church', stand(u, v - R * 0.1, s * 0.9, lay() < 0.5 ? 0 : Math.PI / 2), {}, { k: 0.5, sec, margin: 4 });
  put('mp_well', stand(u + 6 * s, v + 4 * s, s * 0.8), {}, { k: 0.5, sec, margin: 4 });
  let n = 0;
  for (let t = 0; t < 140 && n < Math.round(R * R / (30 * s * s)); t++) {
    const a = lay() * TAU, d = Math.sqrt(lay()) * R, x = u + Math.cos(a) * d, y = v + Math.sin(a) * d * 0.8;
    const name = lay() < 0.16 ? 'mp_shop' : 'mp_cottage';
    if (put(name, stand(x, y, s * rr(lay, 0.85, 1.05), Math.round(lay() * 4) * Math.PI / 2), {}, { k: 0.5, sec, margin: 4 })) n++;
  }
  for (let t = 0, k = 0; t < 40 && k < 8; t++) { const a = lay() * TAU, d = Math.sqrt(lay()) * R * 1.1; if (put(pick(lay, ['treeRound', 'mp_bush', 'mp_poplar']), stand(u + Math.cos(a) * d, v + Math.sin(a) * d * 0.8, (s > 0.7 ? 2.2 : 1.6) * rr(lay, 0.8, 1.1)), {}, { k: 0.5, sec, margin: 4 })) k++; }
  feat('town', sec, u, v, R);
}
export { SEC_SEA, SEC_NB, SEC_STATE, SEC_COUNTY, TOP, BIG, FILL, F };
