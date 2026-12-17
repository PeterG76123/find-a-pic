// Zoom journey stage: State. The middle state of the country, filling the picture: ten
// counties, each its own colour and kind of land (mountains with a quarry, forests with
// lakes and campfires, farmland with barns and silos, orchards, vineyards, hills, desert,
// and county towns with churches and shops), the rivers and roads of the country map seen
// closer, and the neighbouring states faded round the edges. The middle county is the way on.
import { C, rr, pick } from '../kit.js';
import { T, S1, RY } from '../zoom-core.js';
import { buildMap, mapPlan, scatterFill, town, traffic, TOP, SEC_STATE } from './maps.js';
import { CROP_KINDS } from './kit-maps.js';

const SETS = [['sa_canoe', 20], ['sa_tractor', 20], ['sa_scarecrow', 20], ['sa_turbine', 20], ['sa_bear', 20], ['sa_fireEngine', 15], ['sa_blimp', 12], ['sa_bigfoot', 10]];
const TYPES = SETS.map((s) => s[0]);
const TSC = 0.85;
const F = 2.4;

// Big features of each kind of county, per 10 000 square units.
const BIG = {
  mountain: [['mountains', 2.2, [6, 9]], ['forest', 3, [3, 4.5]], ['lake', 1.0, [2.4, 3.6]], ['mp_quarry', 0.5, [7, 9]]],
  forest: [['forest', 7, [3, 4.5]], ['lake', 1.6, [2.6, 4]], ['mp_campfire', 1.5, [1, 1]]],
  lakes: [['lake', 3.2, [3, 5]], ['forest', 3.5, [2.6, 4]], ['mp_pier', 1.2, [1, 1]]],
  farm: [['farm', 4, [2.6, 3.6]], ['mp_field', 7, [1, 1]], ['mp_barn', 1.6, [1, 1]], ['mp_silo', 1.4, [1, 1]], ['mp_farmhouse', 1.6, [1, 1]], ['forest', 1, [2.2, 3]]],
  town: [['farm', 2, [2.6, 3.4]], ['mp_field', 3, [1, 1]], ['forest', 1, [2.2, 3]], ['mp_sports', 0.6, [1, 1]], ['mp_station', 0.5, [1, 1]], ['mp_factory', 0.5, [1, 1]]],
  orchard: [['mp_orchard', 5, [1, 1]], ['mp_farmhouse', 1.4, [1, 1]], ['farm', 1.5, [2.6, 3.4]], ['forest', 1, [2.2, 3]]],
  hills: [['hill', 4, [3, 4.5]], ['farm', 2.5, [2.6, 3.4]], ['mp_field', 2, [1, 1]], ['forest', 1.5, [2.2, 3]]],
  wine: [['mp_vineyard', 5.5, [1, 1]], ['hill', 2.5, [3, 4]], ['mp_farmhouse', 1.4, [1, 1]]],
  desert: [['mountains', 1.2, [5, 8]], ['oasis', 1.6, [2.2, 3]], ['mp_quarry', 0.6, [6, 8]]],
};
const FILL = {
  mountain: [['treePine', 4], ['snowPine', 1.5], ['rocks', 2], ['mp_birch', 0.6], ['house', 0.3], ['mp_logs', 0.4]],
  forest: [['treePine', 3], ['treeRound', 3], ['mp_birch', 1], ['mp_bush', 1], ['rocks', 0.4], ['mp_logs', 0.5], ['house', 0.3]],
  lakes: [['treeRound', 3], ['treePine', 2], ['mp_bush', 1], ['house', 0.6], ['flowers', 1], ['mp_picnic', 0.3]],
  farm: [['treeRound', 2], ['cows', 1.5], ['sheep', 1.2], ['mp_haybales', 1.2], ['house', 0.8], ['mp_hedge', 0.8], ['mp_bush', 0.6], ['mp_chickens', 0.3]],
  town: [['house', 3], ['treeRound', 2], ['mp_bush', 1], ['mp_waterTower', 0.15], ['flowers', 0.6]],
  orchard: [['treeRound', 2], ['mp_bush', 1.2], ['house', 0.6], ['sheep', 0.8], ['mp_haybales', 0.6], ['flowers', 0.6]],
  hills: [['treeRound', 2.5], ['sheep', 2], ['cows', 0.8], ['house', 0.6], ['flowers', 1], ['rocks', 0.8], ['mp_hedge', 0.6]],
  wine: [['mp_poplar', 2], ['treeRound', 1], ['house', 0.6], ['mp_bush', 0.8], ['flowers', 0.6]],
  desert: [['cactus', 3], ['dunes', 2], ['rocks', 1.5], ['camel', 0.6]],
};
const OUT_FILL = [['treeRound', 3], ['treePine', 1.5], ['house', 1], ['farm', 0.6], ['forest', 0.5], ['sheep', 0.6], ['cows', 0.6]];
// how each model is sized here, and its options
function sized(name, rg, lay) {
  if (name === 'mp_field') return [0.62, { w: rr(lay, 12, 18), d: rr(lay, 9, 13), kind: pick(lay, CROP_KINDS) }];
  if (name === 'mp_orchard' || name === 'mp_vineyard') return [0.62, { w: rr(lay, 12, 17), d: rr(lay, 9, 12) }];
  if (name === 'mp_quarry') return [0.8, { r: rr(lay, rg[0], rg[1]) }];
  if (name.startsWith('mp_')) return [0.5, {}];
  return [F, { r: rr(lay, rg[0], rg[1]) }];
}
const KIND = { mountains: 'mountain', forest: 'wood', lake: 'water', oasis: 'water', farm: 'farm', mp_field: 'field', mp_barn: 'farm', mp_farmhouse: 'farm', mp_silo: 'farm', mp_orchard: 'farm', mp_vineyard: 'farm', hill: 'hill', mp_campfire: 'wood', mp_quarry: 'mountain', mp_pier: 'water' };
const COVER = new Set(['lake', 'oasis', 'mp_field', 'mp_orchard', 'mp_vineyard', 'farm', 'mp_quarry']);

const spec = {
  types: TYPES,
  perType: Object.fromEntries(SETS),
  big(env) {
    const { ownSecs, area, theme, put, cover, stand, lay, Pin, feat, waters } = env;
    for (const s of ownSecs) {
      const th = theme(s), a = area.get(s) / 10000;
      // the county town
      for (let t = 0; t < 30; t++) { const p = Pin(s, 22); if (!p) break; town(env, s, p[0], p[1], 16, 0.55); break; }
      if (th === 'town') for (let t = 0, k = 0; t < 30 && k < 2; t++) { const p = Pin(s, 18); if (!p) break; town(env, s, p[0], p[1], rr(lay, 10, 13), 0.5); k++; }
      // every county has a lake or two, for canoes and fishing
      const extra = [['lake', (BIG[th].some(([n]) => n === 'lake') ? 1.2 : 2.5) / Math.max(a, 0.4), [3.4, 4.6]]];
      for (const [name, dens, rg] of [...BIG[th], ...extra]) {
        const n = Math.round(dens * a);
        for (let t = 0, k = 0; t < n * 5 && k < n; t++) {
          const p = Pin(s, 6); if (!p) break;
          const [sc, o] = sized(name, rg, lay);
          const isCover = COVER.has(name);
          const r = put(name, stand(p[0], p[1], sc, name === 'mp_pier' ? lay() * Math.PI * 2 : undefined), o, { k: 0.55, sec: s, solid: !isCover });
          if (!r) continue;
          k++;
          if (isCover) cover(r);
          const rad = o.r ? o.r * sc : 6;
          feat(KIND[name] || name, s, p[0], p[1], rad, { pb: r.pb });
          if (name === 'lake' || name === 'oasis') waters.push([p[0], p[1], rad * 0.6, s]);
        }
      }
    }
  },
  spot(env, type, s) {
    const { features, lay, stand, ground, onCover, roadPts, secOf, waters } = env;
    const mine = (kinds) => features.filter((f) => f.sec === s && kinds.includes(f.kind));
    const near = (list, d0 = 1, d1 = 6) => { if (!list.length) return null; const f = pick(lay, list), a = rr(lay, 0, Math.PI * 2), d = f.r * 0.6 + rr(lay, d0, d1); return [f.u + Math.cos(a) * d, f.v + Math.sin(a) * d * 0.8]; };
    const inside = (list) => { if (!list.length) return null; const f = pick(lay, list), b = f.pb; return [rr(lay, b[0] + (b[2] - b[0]) * 0.25, b[2] - (b[2] - b[0]) * 0.25), rr(lay, b[1] + (b[3] - b[1]) * 0.3, b[3] - (b[3] - b[1]) * 0.3)]; };
    const land = () => { for (let t = 0; t < 12; t++) { const p = env.Pin(s, 5); if (p && !onCover(p[0], p[1])) return p; } return null; };
    const sc = (a, b) => TSC * rr(lay, a, b);
    const ok = (p) => p && !onCover(p[0], p[1]) ? p : null;
    switch (type) {
      case 'sa_canoe': {
        const w = waters.filter((x) => secOf(x[0], x[1]) === s);
        if (!w.length) return null;
        const [u, v, r] = pick(lay, w), a = rr(lay, 0, Math.PI * 2);
        if (lay() < 0.3) { // pulled up on the shore
          const q = ok([u + Math.cos(a) * (r * 1.9 + 3), v + Math.sin(a) * (r * 1.5 + 2)]);
          if (q) return { M: stand(q[0], q[1], sc(0.8, 1)), on: 'shore' };
        }
        const d = rr(lay, 0, r * 0.85);
        return { M: T(ground(u + Math.cos(a) * d, v + Math.sin(a) * d * 0.7, TOP + 0.15)).multiply(RY(lay() * Math.PI * 2)).multiply(S1(sc(0.8, 1))), on: 'water' };
      }
      case 'sa_tractor': case 'sa_scarecrow': {
        const p = (lay() < 0.8 && inside(mine(['field', 'farm']))) || land();
        return p && { M: stand(p[0], p[1], sc(0.85, 1.05)), on: 'farm' };
      }
      case 'sa_turbine': { const p = ok(near(mine(['hill', 'farm']), 2, 8)) || land(); return p && { M: stand(p[0], p[1], sc(0.95, 1.1)), on: 'hill' }; }
      case 'sa_bear': case 'sa_bigfoot': { const p = ok(near(mine(['wood', 'mountain']), -2, 4)) || land(); return p && { M: stand(p[0], p[1], sc(0.85, 1.05)), on: 'wood' }; }
      case 'sa_fireEngine': {
        const rp = roadPts.filter(([u, v]) => secOf(u, v) === s);
        let p = null;
        if (rp.length && lay() < 0.6) { const [u, v, a] = pick(lay, rp), side = pick(lay, [-1, 1]); p = ok([u - Math.sin(a) * side * 5, v + Math.cos(a) * side * 5]); }
        p = p || ok(near(mine(['town']), 0, 5)) || land();
        return p && { M: stand(p[0], p[1], sc(0.85, 1.0)), on: 'town' };
      }
      case 'sa_blimp': { const p = env.Pin(s, 8); return p && { M: T(ground(p[0], p[1], TOP + rr(lay, 12, 20))).multiply(RY(lay() * Math.PI * 2)).multiply(S1(sc(0.85, 1.0))), on: 'sky' }; }
    }
    return null;
  },
  fill(env) {
    const { ownSecs, secs, area, theme } = env;
    traffic(env, 5);
    for (const s of ownSecs) scatterFill(env, s, Math.round(area.get(s) / 50), FILL[theme(s)], F / env.F);
    for (const s of ownSecs) scatterFill(env, s, Math.round(area.get(s) / 90), [['mp_tufts', 3], ['mp_wildflowers', 1]], 1);
    for (const s of secs.filter((x) => x >= SEC_STATE)) scatterFill(env, s, Math.round(area.get(s) / 150), OUT_FILL, F / env.F);
  },
};

export const STAGE = {
  id: 'zoom-state', version: 2, bestFrom: 1, name: 'The State', short: 'State',
  blurb: 'One state of the country, closer: ten counties of towns, farms, forests, lakes, hills and orchards.',
  targets: TYPES, perType: Object.fromEntries(SETS), active: 3, stars: [25 * 60, 45 * 60], sky: 0x57ace6,
  build: (gl, seed) => buildMap(gl, seed, 1, spec),
  title: (seed) => `A state of ${mapPlan(seed).name}`,
};
void C;
