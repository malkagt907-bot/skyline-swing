// Where water is, and what the open ground is made of. PURE. One rule for sounds, splashes and (later) swimming.
//   waterTop(x, y, z) → height of the water surface you can touch near (x, y, z), or null       groundKind(x, z) → a name of MATERIALS (materials.js) or 'water'
import * as L from './layout.js';
import { groundY } from './ground.js';
import { LAKES, lakeD, water, PATHS, pathD } from './parkPlan.js';
import { POOLS, LOBBY } from './lobby/plan.js';
const BOWL = 8.3, BOWL_Y = L.CURB + 0.62;
export function waterTop(x, y, z) {
  if (y < LOBBY.below) { for (const p of POOLS) if (x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1) return LOBBY.y + p.y; return null; }
  if (L.inPark(x, z)) { for (const l of LAKES) if (Math.abs(l.y - y) < 4 && x > l.x0 - 2 && x < l.x1 + 2 && z > l.z0 - 2 && z < l.z1 + 2 && lakeD(l, x, z) < 1.5 && groundY(x, z) < l.y) return l.y; return null; }
  for (const p of L.PLAZAS) if (Math.hypot(x - p.x, z - p.z) < BOWL && y < BOWL_Y + 1.5) return BOWL_Y;
  return L.edge(x, z) > 0 && groundY(x, z) < L.SEA && y < L.SEA + 6 ? L.SEA : null;
}
/** Metres to the nearest path and what it is paved with. */
const onPath = (x, z) => { let best = null, bd = 0; for (const p of PATHS) for (let i = 0; i + 1 < p.pts.length; i++) { const a = p.pts[i], b = p.pts[i + 1]; if (Math.abs(a[0] - x) > 6 || Math.abs(a[1] - z) > 6) continue; const ex = b[0] - a[0], ez = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez || 1))), d = Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t) - p.half; if (d < bd || (p.kind === 'stone' && d < 0)) { bd = d; best = p.kind; } } return best; };
export function groundKind(x, z) {
  if (L.inPark(x, z)) {
    if (Math.min(x - L.PARK.x0, L.PARK.x1 - x, z - L.PARK.z0, L.PARK.z1 - z) < 3.9) return 'sidewalk';
    if (pathD(x, z) < 0) { const k = onPath(x, z); return k === 'stone' ? 'paving' : k ? 'dirt' : 'wood'; } return water(x, z).d < 1.6 ? 'sand' : 'grass';
  }
  if (L.edge(x, z) > 0) return 'sand'; const y = groundY(x, z);
  for (const b of L.GARDENS) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) return y > L.CURB + 0.07 ? 'grass' : 'paving';
  const q = L.zoneAt(x, z); return q === 'road' ? 'asphalt' : q === 'median' ? 'grass' : q === 'walk' ? 'sidewalk' : L.SITES.some((b) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) ? 'dirt' : 'paving';
}
