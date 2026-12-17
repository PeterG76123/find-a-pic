// Zoom journey stage: County. The middle county of the state, filling the picture: nine
// parishes of countryside close up. Patchwork fields with hedges, farmyards with barns,
// silos, haybales and chickens, paddocks of cows and sheep, woods, ponds with reeds,
// orchards and vineyards, a park, and the village in the middle with its church, shops and
// cottages (the way on, into the town). The neighbouring counties fade round the edges.
import { C, rr, pick } from '../kit.js';
import { V3, T, S1, RY, PIC } from '../zoom-core.js';
import { projU, projV } from '../gl.js';
import { buildMap, mapPlan, scatterFill, town, traffic, TOP, SEC_STATE } from './maps.js';
import { CROP_KINDS } from './kit-maps.js';

const SETS = [['co_pig', 20], ['co_horse', 20], ['co_duck', 20], ['co_beehive', 20], ['co_pumpkin', 20], ['co_goat', 15], ['co_owl', 12], ['co_fox', 10]];
const TYPES = SETS.map((s) => s[0]);
const TSC = 0.95;
const F = 2.6; // the planet's land models (trees, cows, sheep) are drawn this big here

const FILL = {
  fields: [['treeRound', 2], ['mp_bush', 2], ['mp_haybales', 1.2], ['flowers', 1], ['rocks', 0.5], ['mp_signpost', 0.2]],
  farmyard: [['mp_haybales', 2], ['mp_logs', 1], ['treeRound', 1.5], ['mp_bush', 1.2], ['mp_truck', 0.4], ['mp_well', 0.3], ['flowers', 0.8]],
  paddocks: [['treeRound', 2], ['mp_bush', 1.5], ['mp_hedge', 1], ['flowers', 1], ['rocks', 0.6], ['mp_haybales', 0.5]],
  orchard: [['mp_bush', 2], ['treeRound', 1], ['flowers', 1.5], ['mp_picnic', 0.4], ['mp_logs', 0.3]],
  woods: [['treePine', 3], ['treeRound', 3], ['mp_birch', 1.5], ['mp_bush', 1.5], ['rocks', 0.8], ['mp_logs', 0.6], ['mp_signpost', 0.2]],
  pond: [['treeRound', 2], ['mp_bush', 2], ['flowers', 1.5], ['mp_picnic', 0.3], ['rocks', 0.6], ['mp_birch', 0.6]],
  vines: [['mp_poplar', 2], ['mp_bush', 1], ['flowers', 1], ['mp_haybales', 0.4]],
  village: [['treeRound', 1.5], ['mp_bush', 2], ['flowers', 2], ['mp_picnic', 0.3], ['mp_signpost', 0.3]],
  park: [['treeRound', 3], ['mp_bush', 2], ['flowers', 2], ['mp_picnic', 1], ['mp_poplar', 1]],
};
const OUT_FILL = [['treeRound', 3], ['mp_bush', 1.5], ['mp_cottage', 0.5], ['cows', 0.6], ['sheep', 0.6], ['mp_haybales', 0.5]];

// A patchwork of fields over section s: a grid on the ground turned by angle a, with a
// field in every cell that fits inside the section (hedges show between them).
function patchwork(env, s, kinds, cw, cd) {
  const { put, cover, lay, feat, ground, st } = env;
  const bx = env.boxOf(s); if (!bx) return;
  const a = rr(lay, -0.5, 0.5);
  const c = ground((bx[0] + bx[2]) / 2, (bx[1] + bx[3]) / 2);
  const ex = new V3(Math.cos(a), 0, -Math.sin(a)), ez = new V3(Math.sin(a), 0, Math.cos(a));
  const N = Math.ceil(Math.max(bx[2] - bx[0], bx[3] - bx[1]) / Math.min(cw, cd)) + 2;
  const fields = [];
  for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) {
    const p = c.clone().addScaledVector(ex, i * cw).addScaledVector(ez, j * cd);
    const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => p.clone().addScaledVector(ex, x * cw / 2).addScaledVector(ez, z * cd / 2));
    const inside = corners.every((q) => { const r = st.sec(projU(q.x, q.y, q.z), projV(q.x, q.y, q.z)); return r.i === s && r.edge > 2; });
    if (!inside || lay() < 0.12) continue;
    const kind = pick(lay, kinds);
    const M = T(p).multiply(RY(a));
    const r = put(kind === 'orchard' ? 'mp_orchard' : kind === 'vines' ? 'mp_vineyard' : kind === 'paddock' ? 'mp_paddock' : 'mp_field', M, { w: cw - 3, d: cd - 3, kind }, { k: 0.5, sec: s, solid: false, clear: 0.55, cover: true });
    if (!r) continue;
    cover(r);
    const f = { kind: kind === 'paddock' ? 'paddock' : kind === 'orchard' ? 'orchard' : kind === 'vines' ? 'vines' : 'field', crop: kind, sec: s, u: projU(p.x, p.y, p.z), v: projV(p.x, p.y, p.z), r: Math.min(cw, cd) / 2, pb: r.pb, p, a, w: cw - 3, d: cd - 3 };
    env.features.push(f);
    fields.push(f);
    // a hedge along some edges
    if (lay() < 0.45) put('mp_hedge', T(p.clone().addScaledVector(ez, cd / 2)).multiply(RY(a)), { L: cw - 2 }, { k: 0.45, sec: s, cover: true });
  }
  void feat;
  return fields;
}
// A point inside a field or paddock (in picture coords), m from its edge.
function inField(env, f, m = 1.5) {
  const { lay } = env;
  const ex = new V3(Math.cos(f.a), 0, -Math.sin(f.a)), ez = new V3(Math.sin(f.a), 0, Math.cos(f.a));
  const q = f.p.clone().addScaledVector(ex, rr(lay, -f.w / 2 + m, f.w / 2 - m)).addScaledVector(ez, rr(lay, -f.d / 2 + m, f.d / 2 - m));
  return [projU(q.x, q.y, q.z), projV(q.x, q.y, q.z)];
}

const spec = {
  types: TYPES,
  perType: Object.fromEntries(SETS),
  big(env) {
    const { ownSecs, area, theme, put, cover, stand, lay, Pin, feat, waters, features, plan } = env;
    for (const s of ownSecs) {
      const th = theme(s), a = area.get(s) / 10000;
      const one = (name, sc, o = {}, m = 10, extra = {}) => { for (let t = 0; t < 25; t++) { const p = Pin(s, m); if (!p) return null; const r = put(name, stand(p[0], p[1], sc, extra.spin), o, { k: 0.5, sec: s, ...extra }); if (r) return [p, r]; } return null; };
      const farmyard = (n = 1) => {
        for (let k = 0; k < n; k++) {
          const at = one('mp_farmhouse', 1.3, {}, 18); if (!at) return;
          const [p] = at; feat('farmyard', s, p[0], p[1], 14);
          for (const [name, d] of [['mp_barn', 19], ['mp_silo', 16], ['mp_silo', 20], ['mp_chickens', 14], ['mp_haybales', 15], ['mp_logs', 13], ['mp_well', 11], ['mp_truck', 15]]) {
            for (let t = 0; t < 8; t++) { const ang = lay() * Math.PI * 2; if (put(name, stand(p[0] + Math.cos(ang) * d, p[1] + Math.sin(ang) * d * 0.8, 1.3), {}, { k: 0.5, sec: s })) break; }
          }
        }
      };
      if (th === 'village') {
        // the village: the way on into the town
        const c = plan.centres.parish, [cu, cv] = env.toPic(c);
        town(env, s, cu, cv, 44, 1.4);
        feat('village', s, cu, cv, 44);
        farmyard(1);
      } else if (th === 'fields') { patchwork(env, s, ['wheat', 'veg', 'corn', 'sunflower', 'lavender', 'ploughed', 'strawberry', 'cabbage', 'wheat'], rr(lay, 32, 40), rr(lay, 24, 30)); farmyard(1); }
      else if (th === 'farmyard') { farmyard(2); patchwork(env, s, ['paddock', 'veg', 'ploughed', 'paddock', 'cabbage'], 30, 24); }
      else if (th === 'paddocks') { patchwork(env, s, ['paddock', 'paddock', 'paddock', 'grass'], rr(lay, 28, 34), rr(lay, 22, 26)); farmyard(1); }
      else if (th === 'orchard') { patchwork(env, s, ['orchard', 'orchard', 'grass', 'strawberry'], 30, 22); one('mp_cottage', 1.5, {}, 12); }
      else if (th === 'vines') { patchwork(env, s, ['vines', 'vines', 'vines', 'grass'], 30, 22); farmyard(1); }
      else if (th === 'woods') {
        for (let k = 0; k < Math.round(a * 4); k++) one('forest', F * 0.75, { r: rr(lay, 3.5, 5) }, 10);
        for (const name of ['mp_campfire', 'mp_campfire', 'mp_logs', 'mp_logs']) { const at = one(name, 1.3, {}, 6); if (at) feat('woods', s, at[0][0], at[0][1], 8); }
        const at = one('mp_pond', 1, { r: rr(lay, 6, 8) }, 12, { solid: false, clear: 0.6, cover: true }); if (at) { cover(at[1]); waters.push([at[0][0], at[0][1], 5, s]); }
      } else if (th === 'pond') {
        for (const r0 of [rr(lay, 10, 13), rr(lay, 6, 8), rr(lay, 5, 6)]) { const at = one('mp_pond', 1, { r: r0 }, r0 + 6, { solid: false, clear: 0.6, cover: true }); if (at) { cover(at[1]); waters.push([at[0][0], at[0][1], r0 * 0.7, s]); feat('pond', s, at[0][0], at[0][1], r0); } }
        one('mp_picnic', 1.3, {}, 6); one('mp_picnic', 1.3, {}, 6);
      } else if (th === 'park') {
        one('mp_sports', 1.3, { w: 24, d: 15 }, 20);
        const at = one('mp_pond', 1, { r: 7 }, 10, { solid: false, clear: 0.6, cover: true }); if (at) { cover(at[1]); waters.push([at[0][0], at[0][1], 5, s]); feat('pond', s, at[0][0], at[0][1], 7); }
        one('mp_station', 1.3, {}, 14);
      }
      // a duck pond in most parishes
      if (th !== 'pond') for (let k = 0; k < 2; k++) { const r0 = rr(lay, 5, 7.5); const at = one('mp_pond', 1, { r: r0 }, r0 + 5, { solid: false, clear: 0.6, cover: true }); if (at) { cover(at[1]); waters.push([at[0][0], at[0][1], r0 * 0.7, s]); feat('pond', s, at[0][0], at[0][1], r0); } }
      // woodland edges everywhere
      if (th !== 'woods') for (let k = 0; k < Math.round(a * 2); k++) { const at = one('forest', F * 0.7, { r: rr(lay, 2.5, 3.5) }, 8); if (at) feat('woods', s, at[0][0], at[0][1], 9); }
      for (const f of features.filter((x) => x.sec === s && x.kind === 'paddock')) {
        // a few cows or sheep in each paddock
        for (let k = 0; k < 2; k++) { const [u, v] = inField(env, f, 3); put(lay() < 0.5 ? 'cows' : 'sheep', stand(u, v, 2.6), {}, { k: 0.45, sec: s, cover: true }); }
      }
    }
  },
  spot(env, type, s) {
    const { features, lay, stand, ground, onCover, waters, secOf } = env;
    const mine = (kinds) => features.filter((f) => f.sec === s && kinds.includes(f.kind));
    const near = (list, d0 = 1, d1 = 6) => { if (!list.length) return null; const f = pick(lay, list), a = rr(lay, 0, Math.PI * 2), d = f.r * 0.5 + rr(lay, d0, d1); return [f.u + Math.cos(a) * d, f.v + Math.sin(a) * d * 0.8]; };
    const land = () => { for (let t = 0; t < 12; t++) { const p = env.Pin(s, 5); if (p && !onCover(p[0], p[1])) return p; } return null; };
    const ok = (p) => (p && !onCover(p[0], p[1]) ? p : null);
    const sc = (a, b) => TSC * rr(lay, a, b);
    let p = null, cov = false;
    switch (type) {
      case 'co_pig': case 'co_goat': {
        const pads = mine(['paddock']);
        if (pads.length && lay() < 0.6) { p = inField(env, pick(lay, pads), 2.5); cov = true; }
        else p = ok(near(mine(['farmyard', 'village']), 2, 10)) || land();
        break;
      }
      case 'co_horse': { const pads = mine(['paddock']); if (pads.length && lay() < 0.8) { p = inField(env, pick(lay, pads), 3); cov = true; } else p = land(); break; }
      case 'co_duck': {
        const w = waters.filter((x) => secOf(x[0], x[1]) === s);
        if (w.length && lay() < 0.65) { const [u, v, r] = pick(lay, w), a = rr(lay, 0, Math.PI * 2), d = rr(lay, 0, r * 0.75); return { M: T(ground(u + Math.cos(a) * d, v + Math.sin(a) * d * 0.7, TOP + 0.2)).multiply(RY(lay() * Math.PI * 2)).multiply(S1(sc(0.85, 1.05))), on: 'water' }; }
        // waddling on the bank of a pond, or round the farmyard
        p = ok(near(mine(['pond']), 1, 5)) || ok(near(mine(['farmyard', 'village']), 2, 8));
        break;
      }
      case 'co_beehive': p = ok(near(mine(['orchard', 'field', 'vines', 'village']), 0, 5)) || land(); break;
      case 'co_pumpkin': {
        const veg = mine(['field']).filter((f) => ['veg', 'ploughed', 'cabbage', 'strawberry', 'grass'].includes(f.crop));
        if (veg.length && lay() < 0.6) { p = inField(env, pick(lay, veg), 2); cov = true; }
        else p = ok(near(mine(['village', 'farmyard']), 1, 8)) || land();
        break;
      }
      case 'co_owl': case 'co_fox': p = ok(near(mine(['woods']), -2, 5)) || land(); break;
    }
    if (!p) return null;
    void cov;
    return { M: stand(p[0], p[1], sc(0.85, 1.05)), on: type };
  },
  fill(env) {
    const { ownSecs, secs, area, theme } = env;
    traffic(env, 4);
    for (const s of ownSecs) scatterFill(env, s, Math.round(area.get(s) / 46), FILL[theme(s)], F / env.F);
    // and grass tufts and wildflowers over the bare ground that is left
    for (const s of ownSecs) scatterFill(env, s, Math.round(area.get(s) / 55), [['mp_tufts', 3], ['mp_wildflowers', 1.2]], 1);
    for (const s of secs.filter((x) => x >= SEC_STATE)) scatterFill(env, s, Math.round(area.get(s) / 90), OUT_FILL, F / env.F);
  },
};

export const STAGE = {
  id: 'zoom-county', version: 2, bestFrom: 1, name: 'The County', short: 'County',
  blurb: 'One county, close up: patchwork fields, farmyards, paddocks, woods, ponds, orchards and a village in the middle.',
  targets: TYPES, perType: Object.fromEntries(SETS), active: 3, stars: [25 * 60, 45 * 60], sky: 0x57ace6,
  build: (gl, seed) => buildMap(gl, seed, 2, spec),
  title: (seed) => `A county of ${mapPlan(seed).name}`,
};
void C; void PIC; void CROP_KINDS;
