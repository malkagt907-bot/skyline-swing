// Moving traffic (island/trafficSim.js on this city's streets) and cars parked in the kerb strips of the avenues.
import * as L from './layout.js';
import { cityMap } from './trafficMap.js';
import { build as traffic, TINTS } from '../island/mods/traffic.js';
import { TYPES } from '../island/trafficSim.js';
import { groundY } from './ground.js';
import { untie } from './tie.js';
import { NEW_TYPES, NEW_TINTS } from './carModels.js';
Object.assign(TYPES, NEW_TYPES); Object.assign(TINTS, NEW_TINTS);
export const build = (w) => traffic(w, { map: w.data.stored?.net ? { ...cityMap, net: untie(w.data.stored.net) } : cityMap, scale: 8 });
/** Parked cars: { x, z, ry, type, tint }. Only in the 2.4 m strips beside the avenues, well away from every crossing. */
export const PARKED = (() => {
  const out = [], r = L.rng(77), kinds = ['car_family', 'taxi', 'car_compact', 'jeep', 'car_compact', 'van_banana', 'car_family', 'pickup_fruit', 'car_sport', 'car_suv', 'car_classic', 'car_suv', 'car_classic', 'delivery_truck'];
  for (const g of L.GAPS) {
    const v = g.ax === 'z', wide = v ? g.x1 - g.x0 : g.z1 - g.z0; if (g.ax === 'c' || wide < 20) continue; const a = (v ? g.z0 : g.x0) + 15, b = (v ? g.z1 : g.x1) - 15, c = v ? (g.x0 + g.x1) / 2 : (g.z0 + g.z1) / 2;
    for (const s of [-1, 1]) for (let u = a; u < b; u += 6.2) { if (r() < 0.45) continue; const type = kinds[Math.floor(r() * kinds.length)], T = TINTS[type], off = s * 10.85; out.push({ x: v ? c + off : u, z: v ? u : c + off, ry: v ? (s > 0 ? Math.PI : 0) : s > 0 ? Math.PI / 2 : -Math.PI / 2, type, tint: T && T[Math.floor(r() * T.length)] }); }
  }
  return out;
})();
export function dress(w) {
  const T = w.data.traffic ? w.data.traffic.types : TYPES; w.data.parked = []; const cell = new Map(); for (const b of w.boxes) if (b.max.y > 0.05 && b.min.y < 3 && b.max.x - b.min.x < 200) for (let i = Math.floor(b.min.x / 16); i <= Math.floor(b.max.x / 16); i++) for (let j = Math.floor(b.min.z / 16); j <= Math.floor(b.max.z / 16); j++) { const k = i * 1000 + j; if (!cell.has(k)) cell.set(k, []); cell.get(k).push(b); }
  const near = (x, z) => [-3, 3].flatMap((a) => [-3, 3].flatMap((c) => cell.get(Math.floor((x + a) / 16) * 1000 + Math.floor((z + c) / 16)) || []));
  for (const q of PARKED) { const t = T[q.type], v = Math.abs(Math.sin(q.ry)) < 0.5, hx = (v ? t.w : t.l) / 2 + 0.15, hz = (v ? t.l : t.w) / 2 + 0.15; if (near(q.x, q.z).some((b) => b.min.x < q.x + hx && b.max.x > q.x - hx && b.min.z < q.z + hz && b.max.z > q.z - hz && b.max.y > 0.05 && b.min.y < t.h + 0.2)) continue; w.put(q.type, q.x, groundY(q.x, q.z), q.z, q.ry, 1, { tint: q.tint }); w.data.parked.push(q); }
}
