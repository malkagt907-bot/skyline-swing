// Shore outside the sea wall: the beach ground, its waterline and the list of piers. PURE (no three.js).
import { BEACH } from './layout.js';
const END = 40, FLAT = BEACH.z1 - END;                         // the last 40 m of the beach are rounded off
/** Cross section of the beach: [metres out from the wall, height]. */
export const PROFILE = [[0, -0.35], [8, -0.62], [19, -1.3], [30, -2], [38, -2.9], [46, -4], [52, -9]];
const lerpList = (L, v, a, b) => { if (v <= L[0][a]) return L[0][b]; for (let i = 1; i < L.length; i++) if (v <= L[i][a]) return L[i - 1][b] + ((v - L[i - 1][a]) / (L[i][a] - L[i - 1][a])) * (L[i][b] - L[i - 1][b]); return L[L.length - 1][b]; };
/** 1 along the beach, falling to 0 at its two ends. */
export const beachWidth = (z) => { const a = Math.abs(z); return a <= FLAT ? 1 : a >= BEACH.z1 ? 0 : Math.sqrt(1 - ((a - FLAT) / END) ** 2); };
const sink = (w) => 1.6 * (1 - w) * (1 - w);
/** Height of the sand d metres out from the wall at z. */
export function sandY(d, z) { const w = beachWidth(z); if (w <= 0) return -9; const u = d / w; return u >= 52 ? -9 : Math.max(-9, lerpList(PROFILE, u, 0, 1) - sink(w)); }
/** Height of the walkable ground outside the wall (only asked where edge(x, z) > 0). */
export function shoreY(x, z) {
  const d = BEACH.x - x; if (d < -1 || d > 52 || Math.abs(z) >= BEACH.z1) return -9;
  return sandY(Math.max(0, d), z);
}
// ---- waterline
const lineD = (z) => { const w = beachWidth(z); if (w <= 0) return 0; const want = -2 + sink(w); return want >= -0.35 ? 0 : w * lerpList([...PROFILE].reverse(), want, 1, 0); };
const LINE = []; for (let z = BEACH.z0; z <= BEACH.z1; z += 1) LINE.push([lineD(z), z]);
/** Signed distance (m) to the waterline of the beach: < 0 on dry sand, > 0 in the water. */
export function beachEdge(x, z) {
  const d = BEACH.x - x; let best = 1e9; const n = LINE.length, k = Math.max(0, Math.min(n - 1, Math.round(z - LINE[0][1])));
  for (const s of [-1, 1]) for (let i = s < 0 ? k : k + 1; i >= 0 && i < n; i += s) { const [ld, lz] = LINE[i], a = (z - lz) * (z - lz); if (a >= best) break; const q = (d - ld) * (d - ld) + a; if (q < best) best = q; }      // from the nearest point outwards
  return (Math.abs(z) < BEACH.z1 && d < lineD(z) ? -1 : 1) * Math.sqrt(best);
}

// ---------------------------------------------------------------- piers and quays (y = top of the deck)
const R = (id, x0, x1, z0, z1, y, kind = 'wood') => ({ id, x0, x1, z0, z1, y, kind });
export const PIERS = [
  R('beach-north', -652, -594, -98, -92, 0.15), R('pavilion', -666, -652, -102, -88, 0.15), R('beach-south', -650, -594, 69, 75, 0.15),
  R('quay', 594, 662, -160, -20, 0.155, 'quay'),
  R('boardwalk', 594, 599, 6, 158, 0.15),
  R('finger-1', 599, 652, 14, 18, 0.15), R('finger-2', 599, 652, 46, 50, 0.15), R('finger-3', 599, 652, 80, 84, 0.15), R('finger-4', 599, 652, 114, 118, 0.15), R('finger-5', 599, 669, 148, 152, 0.15),
  R('jetty-west', -439, -435, 1026, 1064, -0.6), R('jetty-mid', -111, -107, 1434, 1478, -0.6), R('jetty-east', 107, 111, 1434, 1472, -0.6),
];
export const LIGHTHOUSE = { x: 675, z: 150, r: 8, y: 0.2 };
