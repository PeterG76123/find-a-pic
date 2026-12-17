// Zoom journey stage: Country. The planet's home country as an illustrated map: twelve
// states, each its own colour and kind of land (mountains, forests, farmland, lakes, hills,
// a big city, vineyards, orchards, marshes, desert or snow), rivers running to the sea,
// roads between the states' capitals, the sea round it with boats and islands, and the
// neighbouring countries at the edges. The middle state is the way on.
import { C, rr, pick } from '../kit.js';
import { T, S1, RY, MBB, RZ, pickW } from '../zoom-core.js';
import { buildMap, mapPlan, scatterFill, BIG, FILL, TOP } from './maps.js';
import './kit-maps.js';

const SETS = [['cn_heli', 20], ['cn_tent', 20], ['cn_deer', 20], ['cn_camper', 20], ['cn_statue', 20], ['cn_racecar', 15], ['cn_chest', 12], ['cn_dragon', 10]];
const TYPES = SETS.map((s) => s[0]);
const TSC = 0.82; // the things to find are drawn this size
const KIND = { mountains: 'mountain', forest: 'wood', lake: 'water', village: 'town', city: 'town', farm: 'farm', hill: 'hill', oasis: 'water', pyramids: 'town' };

const spec = {
  types: TYPES,
  perType: Object.fromEntries(SETS),
  big(env) {
    const { ownSecs, area, theme, put, stand, lay, Pin, feat, waters, F } = env;
    for (const s of ownSecs) {
      const th = theme(s), a = area.get(s) / 10000;
      // the state's capital, with its flag
      for (let t = 0; t < 30; t++) {
        const p = Pin(s, 16); if (!p) break;
        const r = put('city', stand(p[0], p[1], F), { r: rr(lay, 6.5, 8) }, { k: 0.55, sec: s });
        if (r) { feat('town', s, p[0], p[1], 9 * F, { capital: true }); put('countryFlag', stand(p[0] + 10 * F, p[1] + 3, F), { cols: [pick(lay, [C.red, C.blue, C.green, C.yellow]), C.white, pick(lay, [C.navy, C.red, C.orange, C.purple])] }, { k: 0.4 }); break; }
      }
      for (const [name, dens, rg] of BIG[0][th]) {
        const n = Math.round(dens * a);
        for (let t = 0, k = 0; t < n * 5 && k < n; t++) {
          const p = Pin(s, 6); if (!p) break;
          const r0 = rr(lay, rg[0], rg[1]);
          if (put(name, stand(p[0], p[1], F), { r: r0 }, { k: 0.55, sec: s })) {
            k++;
            feat(KIND[name] || name, s, p[0], p[1], r0 * F);
            if (name === 'lake' || name === 'oasis') waters.push([p[0], p[1], r0 * F * 0.6]);
          }
        }
      }
    }
  },
  spot(env, type, s) {
    const { features, lay, stand, ground, roadPts, secOf, waters } = env;
    const mine = (kind) => features.filter((f) => f.sec === s && (!kind || f.kind === kind || (Array.isArray(kind) && kind.includes(f.kind))));
    const near = (list, d0 = 2, d1 = 7) => { if (!list.length) return null; const f = pick(lay, list), a = rr(lay, 0, Math.PI * 2), d = f.r * 0.7 + rr(lay, d0, d1); return [f.u + Math.cos(a) * d, f.v + Math.sin(a) * d * 0.8]; };
    const any = () => env.Pin(s, 5);
    const sc = (a, b) => TSC * rr(lay, a, b);
    let p = null, M = null, on = 'land';
    switch (type) {
      case 'cn_heli': p = (lay() < 0.6 && near(mine('town'), 0, 6)) || any(); if (p) { M = T(ground(p[0], p[1], TOP + rr(lay, 5, 11))).multiply(RY(lay() * Math.PI * 2)).multiply(S1(sc(0.85, 1.05))); on = 'sky'; } break;
      case 'cn_tent': p = (lay() < 0.7 && near(mine(['wood', 'water', 'mountain', 'hill']), 1, 5)) || any(); break;
      case 'cn_deer': p = (lay() < 0.8 && near(mine(['wood', 'hill', 'farm']), 0, 4)) || any(); break;
      case 'cn_camper': {
        const rp = roadPts.filter(([u, v]) => secOf(u, v) === s);
        if (rp.length && lay() < 0.6) { const [u, v, a] = pick(lay, rp), side = pick(lay, [-1, 1]); p = [u - Math.sin(a) * side * 5, v + Math.cos(a) * side * 5]; }
        else p = near(mine(['water', 'wood']), 2, 6) || any();
        break;
      }
      case 'cn_statue': p = (lay() < 0.75 && near(mine('town'), 1, 4)) || any(); break;
      case 'cn_racecar': p = any(); break;
      case 'cn_chest': p = (lay() < 0.5 && near(mine(['water', 'mountain']), 1, 4)) || any(); break;
      case 'cn_dragon': p = (lay() < 0.8 && near(mine(['mountain', 'hill']), -2, 3)) || any(); break;
    }
    if (!p) return null;
    if (!M) M = stand(p[0], p[1], sc(0.85, 1.08));
    void waters;
    return { M, on, k: 0.55 };
  },
  fill(env) {
    const { ownSecs, area, theme } = env;
    for (const s of ownSecs) scatterFill(env, s, Math.round(area.get(s) / 44), FILL[0][theme(s)]);
  },
};

export const STAGE = {
  id: 'zoom-country', version: 3, bestFrom: 1, name: 'The Country', short: 'Country',
  blurb: 'One country of the planet as a map: twelve states of mountains, forests, farms, lakes and cities, with rivers, roads and the sea.',
  targets: TYPES, perType: Object.fromEntries(SETS), active: 3, stars: [25 * 60, 45 * 60], sky: 0x57ace6,
  build: (gl, seed) => buildMap(gl, seed, 0, spec),
  title: (seed) => mapPlan(seed).name,
};
void MBB; void RZ; void pickW;
