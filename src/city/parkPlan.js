// Shape of the central park (pure): lakes, hills, paths, groves. See park.js for how it looks.
import { CURB, PARK, rng } from './layout.js';
import { curve, resample } from '../island/mods/park.js';
const ss = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const LAKE = -0.45, POND = 5.1;                     // water levels
const wob = (P, n) => curve(P, n);
/** Lakes: closed smooth outlines. y = water level. */
export const LAKES = [
  { id: 'big', y: LAKE, pts: wob([[-104, -62], [-92, -92], [-58, -104], [-22, -100], [4, -84], [20, -58], [6, -36], [-20, -28], [-44, -38], [-66, -26], [-92, -34]], 72) },
  { id: 'east', y: LAKE, pts: wob([[34, 40], [48, 18], [76, 8], [106, 16], [120, 40], [108, 64], [80, 70], [54, 64]], 52) },
  { id: 'west', y: LAKE, pts: wob([[-112, 92], [-98, 70], [-72, 68], [-48, 82], [-46, 104], [-66, 122], [-94, 120]], 44) },
  { id: 'fall', y: LAKE, pts: wob([[44, -112], [52, -132], [74, -136], [88, -122], [86, -102], [66, -92], [50, -96]], 40) },
  { id: 'pond', y: POND, pts: wob([[98, -130], [108, -140], [124, -138], [130, -124], [120, -112], [104, -114]], 28) },
];
for (const l of LAKES) { l.x0 = Math.min(...l.pts.map((p) => p.x)); l.x1 = Math.max(...l.pts.map((p) => p.x)); l.z0 = Math.min(...l.pts.map((p) => p.z)); l.z1 = Math.max(...l.pts.map((p) => p.z)); }
/** Signed distance to a lake's shore (< 0 in the water). */
export function lakeD(l, x, z) {
  if (x < l.x0 - 25 || x > l.x1 + 25 || z < l.z0 - 25 || z > l.z1 + 25) return 25; let d = 1e9, inside = false; const P = l.pts, n = P.length;
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], ex = b.x - a.x, ez = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * ex + (z - a.z) * ez) / (ex * ex + ez * ez))); d = Math.min(d, Math.hypot(x - a.x - ex * t, z - a.z - ez * t)); if ((a.z > z) !== (b.z > z) && x < a.x + (ex * (z - a.z)) / ez) inside = !inside; }
  return inside ? -d : d;
}
/** Nearest water: { d, y }. */
export function water(x, z) { let d = 25, y = LAKE; for (const l of LAKES) { const v = lakeD(l, x, z); if (v < d) { d = v; y = l.y; } } return { d, y }; }
/** The waterfall: from the upper pond west down into the fall lake. */
export const FALL = { x0: 99, x1: 87.6, z: -123, w: 5.5, y0: POND, y1: LAKE };

// ---- hills: [x, z, radius, height]
const HILLS = [[116, -128, 44, 5.3], [118, -128, 26, 0.6], [-122, 20, 30, 3.2], [-120, 160, 34, 3.6], [120, 150, 40, 4.2], [-128, -150, 30, 3], [20, -160, 30, 2.2], [0, 0, 26, 2.2], [128, -40, 24, 2.4]];
const STEP = 4, NX = 75, NZ = 95, GX = (i) => PARK.x0 + (i * 300) / NX, GZ = (j) => PARK.z0 + (j * 380) / NZ, H = new Float32Array((NX + 1) * (NZ + 1));
function raw(x, z) {
  const e = Math.min(x - PARK.x0, PARK.x1 - x, z - PARK.z0, PARK.z1 - z); let h = 0;
  for (const [a, b, R, t] of HILLS) { const q = Math.hypot(x - a, z - b) / R; if (q < 1) h += t * (1 - q * q) * (1 - q * q) * (R > 40 && t > 5 ? 1.18 : 1); }
  const g = CURB + 0.02 + h * ss(5, 22, e);
  let y = g; for (const l of LAKES) { const d = lakeD(l, x, z); if (l.y > 1) { if (d < 7) { const k = ss(-5, 2.5, d); y = Math.max(y * ss(2, 7, d), (l.y + 0.35) * (1 - ss(2, 7, d) * 0.4) - 1.7 * (1 - k)); } } else if (d < 9) { const bed = l.y - 0.2 - 1.5 * ss(0, 9, -d) + 0.42 * Math.max(0, Math.min(1, d / 1.3)); y = d < 0 ? Math.min(y, bed) : bed + (y - bed) * ss(0.6, 9, d); } }      // the water ends about 0.6 m outside the outline, well inside the edge of the water sheet (1.5 m)
  return y;
}
for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) H[j * (NX + 1) + i] = Math.min(GX(i) - PARK.x0, PARK.x1 - GX(i), GZ(j) - PARK.z0, PARK.z1 - GZ(j)) < 5 ? CURB + 0.02 : raw(GX(i), GZ(j));
/** Round the shores the ground is four times finer, so the edge of the water is a smooth line: cell number → 5 x 5 heights (its rim keeps to the coarse neighbours). */
const Q = 4, FINE = new Map(), edgeOf = (i, j) => Math.min(GX(i) - PARK.x0, PARK.x1 - GX(i + 1), GZ(j) - PARK.z0, PARK.z1 - GZ(j + 1));
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) if (edgeOf(i, j) >= 5) { const x = (GX(i) + GX(i + 1)) / 2, z = (GZ(j) + GZ(j + 1)) / 2; if (LAKES.some((l) => { const d = lakeD(l, x, z); return d > -4 && d < 5.2; })) FINE.set(j * NX + i, new Float32Array((Q + 1) * (Q + 1))); }
for (const [k, F] of FINE) { const i = k % NX, j = (k / NX) | 0, c = (a, b) => H[(j + b) * (NX + 1) + i + a], rough = [i === 0 || !FINE.has(k - 1), !FINE.has(k + 1), !FINE.has(k - NX), !FINE.has(k + NX)]; for (let v = 0; v <= Q; v++) for (let u = 0; u <= Q; u++) { const f = u / Q, g = v / Q; let y; if (u === 0 && rough[0]) y = c(0, 0) + (c(0, 1) - c(0, 0)) * g; else if (u === Q && rough[1]) y = c(1, 0) + (c(1, 1) - c(1, 0)) * g; else if (v === 0 && rough[2]) y = c(0, 0) + (c(1, 0) - c(0, 0)) * f; else if (v === Q && rough[3]) y = c(0, 1) + (c(1, 1) - c(0, 1)) * f; else y = raw(GX(i + f), GZ(j + g)); F[v * (Q + 1) + u] = y; } }
/** Ground height: exactly the drawn triangles. */
export function parkY(x, z) {
  const u = Math.max(0, Math.min(NX - 1e-6, ((x - PARK.x0) * NX) / 300)), v = Math.max(0, Math.min(NZ - 1e-6, ((z - PARK.z0) * NZ) / 380)), i = u | 0, j = v | 0, f = u - i, g = v - j, F = FINE.get(j * NX + i);
  if (F) { const p = Math.min(Q - 1, (f * Q) | 0), q = Math.min(Q - 1, (g * Q) | 0), s = f * Q - p, t = g * Q - q, n = q * (Q + 1) + p, a = F[n], b = F[n + 1], c = F[n + Q + 1], d = F[n + Q + 2]; return s + t < 1 ? a + (b - a) * s + (c - a) * t : d + (c - d) * (1 - s) + (b - d) * (1 - t); }
  const k = j * (NX + 1) + i, a = H[k], b = H[k + 1], c = H[k + NX + 1], d = H[k + NX + 2];
  return f + g < 1 ? a + (b - a) * f + (c - a) * g : d + (c - d) * (1 - f) + (b - d) * (1 - g);      // split along b-c
}
export const GRID = { NX, NZ, GX, GZ, at: (i, j) => H[j * (NX + 1) + i], STEP, Q, fine: (i, j) => FINE.get(j * NX + i) };

// ---- paths: [half width, kind, [[x, z], ...]] smooth open lines. 'stone' or 'dirt'
const line = (P) => { const at = (i) => P[Math.max(0, Math.min(P.length - 1, i))], out = []; for (let i = 0; i + 1 < P.length; i++) for (let s = 0; s < 10; s++) { const t = s / 10, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; out.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t))); } out.push(P[P.length - 1]); let L = 0; for (let i = 1; i < out.length; i++) L += Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]); return resample(out, Math.max(2, Math.round(L / 2.2))); };
export const PATHS = [
  [2.6, 'stone', [[-149.6, 0], [-126, 4], [-100, -6], [-60, -6], [-24, -8], [10, -6], [40, -8], [80, -10], [118, -6], [149.6, 0]]],
  [2.6, 'stone', [[0, 189.6], [2, 160], [-14, 134], [-22, 104], [-20, 74], [4, 50], [14, 22], [10, -6]]],
  [2.4, 'stone', [[0, -189.6], [6, -164], [28, -146], [32, -118], [30, -84], [38, -50], [40, -8]]],
  [2, 'dirt', [[-149.6, -120], [-128, -112], [-112, -96], [-116, -62], [-110, -30], [-100, -6]]],
  [2, 'dirt', [[-126, 4], [-130, 40], [-124, 70], [-122, 104], [-108, 134], [-76, 138], [-44, 126], [-22, 104]]],
  [2, 'dirt', [[-149.6, 120], [-136, 116], [-122, 104]]],
  [2, 'dirt', [[118, -6], [132, 24], [134, 60], [118, 84], [84, 86], [48, 80], [24, 66], [4, 50]]],
  [2, 'dirt', [[149.6, 100], [136, 90], [118, 84]]],
  [1.8, 'dirt', [[2, 160], [36, 152], [66, 136], [96, 118], [118, 84]]],
  [1.8, 'dirt', [[6, -164], [40, -160], [72, -158], [104, -160], [134, -150], [140, -120], [134, -84], [112, -62], [94, -36], [80, -10]]],
  [1.8, 'dirt', [[149.6, -100], [139, -100]]],
  [1.8, 'dirt', [[0, -189.6], [-20, -160], [-60, -136], [-100, -124], [-128, -112]]],
  [1.8, 'dirt', [[30, -84], [52, -78], [80, -78], [112, -62]]],
].map(([half, kind, P]) => ({ half, kind, pts: line(P) }));
/** Wooden bridges and boardwalks over water: [x0, z0, x1, z1, half width]. They run straight. */
export const CROSSINGS = [[-60, -6, -60, -20, 1.6], [-60, -20, -60, -40, 1.6], [77, 2, 77, 78, 1.7]];
export const PAVILION = { x: -60, z: -52, r: 8.5, y: 0.45 };
/** Metres to the nearest path edge (< 0 on a path). */
export function pathD(x, z) { let best = 1e9; for (const p of PATHS) { const P = p.pts; for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1]; if (Math.abs(a[0] - x) > best + 6 || Math.abs(a[1] - z) > best + 6) continue; const ex = b[0] - a[0], ez = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez || 1))), d = Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t) - p.half; if (d < best) best = d; } } for (const [x0, z0, x1, z1, h] of CROSSINGS) best = Math.min(best, Math.hypot(Math.max(Math.min(x0, x1) - x, 0, x - Math.max(x0, x1)), Math.max(Math.min(z0, z1) - z, 0, z - Math.max(z0, z1))) - h); return best; }
export const MEADOW = { x: 34, z: 112, rx: 46, rz: 24 };

/** Where the trees stand: { name, x, z, ry, s }. Climbing trees first, close enough to jump from crown to crown. */
export const TREES = (() => {
  const r = rng(77), out = [], R = { climb_giant: 13, climb_big: 8.5, climb_big2: 8.5, climb_mid: 5.5, climb_low: 4.5, tree_big: 5, tree_a: 3.6, tree_b: 3.6, tree_blossom: 3.4, pine: 2.6, willow: 4.5, tree_small: 2, palm: 2.6 };
  const T = { climb_giant: 2.6, climb_big: 1.6, climb_big2: 2, climb_mid: 1.2, climb_low: 1.2 };
  const ok = (name, x, z, k) => {
    const q = R[name], t = T[name] || 0.8; if (x - q * 0.7 < PARK.x0 + 6 || x + q * 0.7 > PARK.x1 - 6 || z - q * 0.7 < PARK.z0 + 6 || z + q * 0.7 > PARK.z1 - 6) return false;
    if (Math.abs(x) > 128 - q * 0.4 && Math.abs(z) > 168 - q * 0.4) return false;      // the railway passes over the corners
    if (water(x, z).d < t + 1.6 || pathD(x, z) < t + 0.9 || ((x - MEADOW.x) / MEADOW.rx) ** 2 + ((z - MEADOW.z) / MEADOW.rz) ** 2 < 1.1) return false;
    if (Math.abs(x - 93) < 14 && Math.abs(z + 123) < 9) return false; if (Math.hypot(x - PAVILION.x, z - PAVILION.z) < 14 + q) return false;
    return out.every((o) => Math.hypot(o.x - x, o.z - z) > (R[o.name] + q) * k);
  };
  const add = (name, x, z, k, s = 1) => { if (!ok(name, x, z, k)) return false; out.push({ name, x, z, ry: T[name] ? Math.floor(r() * 4) * Math.PI / 2 : r() * 6.28, s }); return true; };
  const try1 = (name, n, k, near) => { let c = 0; for (let i = 0; i < n * 120 && c < n; i++) { let x, z; if (near && out.length && r() < near) { const o = out[Math.floor(r() * Math.min(out.length, 90))], a = r() * 6.28, d = (R[o.name] + R[name]) * (k + r() * 0.35); x = o.x + Math.cos(a) * d; z = o.z + Math.sin(a) * d; } else { x = PARK.x0 + r() * 300; z = PARK.z0 + r() * 380; } if (add(name, x, z, k)) c++; } };
  for (const [x, z] of [[-122, -128], [-30, 20], [-92, 28], [62, -40], [104, 112], [-70, 156], [40, 172], [-60, 48], [126, -84], [-26, -136], [70, 160]]) { for (let q = 0; q < 40; q++) if (add('climb_giant', x + (r() - 0.5) * q * 0.7, z + (r() - 0.5) * q * 0.7, 0.8)) break; }
  try1('climb_big', 14, 0.72, 0.85); try1('climb_big2', 11, 0.72, 0.85); try1('climb_mid', 34, 0.72, 0.85); try1('climb_low', 24, 0.75, 0.8);
  try1('willow', 8, 0.8, 0); try1('tree_big', 22, 0.8, 0.3); try1('tree_a', 46, 0.8, 0.3); try1('tree_b', 30, 0.8, 0.3); try1('tree_blossom', 16, 0.85, 0.2); try1('pine', 22, 0.85, 0.3);
  return out;
})();
