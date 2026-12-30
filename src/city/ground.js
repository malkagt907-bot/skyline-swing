// Height of what you walk on everywhere (before the solid boxes). PURE.
import { edge, asphaltAt, inPark, CURB, GARDENS, PLAZAS } from './layout.js';
import { parkY, LAKE } from './parkPlan.js';
import { shoreY } from './harborPlan.js';
export function groundY(x, z) {
  const e = edge(x, z); if (e > 0) return shoreY(x, z);
  if (inPark(x, z)) return parkY(x, z);
  if (asphaltAt(x, z)) return 0;
  for (const b of GARDENS) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) return CURB + lawn(b, x, z);
  for (const b of PLAZAS) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) { const d = Math.hypot(x - b.x, z - b.z); return CURB + (d < 19 ? 0.09 : d < 22 ? 0.06 : 0.03); }
  return CURB;
}
/** A garden block: paths 2 cm, lawns 8 cm, the round place in the middle 6 cm (the same shapes as garden() in streets.js draws). */
function lawn(b, X, Z) {
  const x = Math.abs(X - b.x), z = Math.abs(Z - b.z); if (X < b.x0 + b.w.w || X > b.x1 - b.w.e || Z < b.z0 + b.w.n || Z > b.z1 - b.w.s) return 0;
  if (Math.hypot(x, z) < 8.2) return 0.06; const edge = X < b.x0 + b.w.w + 1 || X > b.x1 - b.w.e - 1 || Z < b.z0 + b.w.n + 1 || Z > b.z1 - b.w.s - 1; return edge || x < 1.7 || z < 1.7 || Math.hypot(x, z) < 9 ? 0.02 : 0.08;
}
/** For the walking viewer: in deep water you float with your head above the sea. */
export const ground = (x, z) => Math.max(inPark(x, z) ? LAKE - 1.05 : -3.1, groundY(x, z));      // in the park lakes too
