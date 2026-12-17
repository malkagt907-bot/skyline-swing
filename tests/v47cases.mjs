// v47 probe (user 2026-12-17: "we only checked the swing forward and back, not 360 — left, right, half swings, drift:
// fast, close to a building, a web to the right side → take me round right, a half circle, not too sharp").
// The arena street: side walls at x = ±11, the first blocks end at z = −65, cross street z −65…−77.
// You fly down the street (−z) at sp m/s, dist m from the wall on `side` (+1 right, −1 left), and web that wall
// near its corner. Result: did you come round the corner into the cross street on that side?
import { turn } from './v38cases.mjs';
export function drift(cfg, { side = 1, dist = 4, sp = 16, look = 20, webZ = -60, webY = 30, y0 = 18, z0 = -44 } = {}) {
  const r = turn(cfg, { y0, z0, sp, look: look * side, web: [11 * side, webY, webZ], nrm: [-side, 0, 0], x0: side * (11 - dist) });
  const [x, , z] = r.end.split(' ').filter((_, i) => i % 2).map(Number);
  const round = side * x > 12 && z < -63;     // came round the corner on the web's side (into the cross street or over the lower roof beyond)
  return { ...r, round, heading: r.heading * side };
}
export const DRIFTS = [];
for (const side of [1, -1]) for (const dist of [2, 4, 7]) for (const sp of [12, 18]) for (const look of [0, 30, 60]) for (const webZ of [-56, -62])
  DRIFTS.push({ side, dist, sp, look, webZ });
