// East cliffs: terraced rock shelves with grass tops, trees, a waterfall into the sea, and scattered sea rocks.
import { rng, edge } from '../../layout.js';
import { crag, boulder, beachY, mixC, ss } from './shape.js';
export const FALL = { x: 507.4, z: 0, top: 13.35, w: 3.5 };      // lip of the waterfall, half width w, drops to the sea at y = -2
const ROCK = [0xdcbd98, 0xcfb08e, 0xe2c6a2, 0xc9ad90];
// [x, z, rx, rz, top, options]   the deck of the monorail passes over x 474..481 from y 14 up: shelves there stay low
const MAIN = [
  [497, -15.5, 11.5, 11.5, 16], [497.5, 15.5, 11.5, 11.5, 15], [494, -33, 10, 10, 12.2], [494, 33, 10, 9.5, 11], [495.5, 0, 12.2, 8, 13.1],
  [479, -19, 7.6, 10.5, 7.4], [478.5, 1, 6.6, 10, 9], [478.5, 21, 7.4, 10, 6.4], [474.5, -36.5, 7, 7.5, 4.4], [474.5, 37, 7, 7, 3.9],
  [510.5, -22, 7.5, 8, 7], [511.5, 20, 7, 8.5, 8], [513, -10, 4.6, 4.2, 2.4], [512, 9.6, 4.4, 3.7, 3.4], [505.5, -41, 7.5, 6.5, 5.4], [505.5, 41.5, 7.5, 6.5, 6], [489, -46, 7, 5.5, 3.2], [488, 45.5, 7, 5.5, 2.8],
];
export function buildCliffs(w) {
  const r = rng(909), put = (n, x, y, z, s) => w.put(n, x, y - 0.08, z, r() * 6.283, s), solid = (...q) => w.solid(...q);
  const tops = MAIN.map(([x, z, rx, rz, t, o], i) => crag(w, w.base(Math.min(x, 511), z), x, z, rx, rz, x > 500 ? -3.6 : -0.6, t, i + 5, { c: ROCK[i % 4], seg: rx > 8 ? 22 : 16, ...(o || {}) }));
  MAIN.forEach(([x, z, rx, rz, t], i) => { if (x < 486) return; for (let q = 0; q < 2; q++) { const a = r() * 6.283, X = x + Math.cos(a) * rx * 1.08, Z = z + Math.sin(a) * rz * 1.08, k = 1.3 + r() * 1.5, y = Math.max(-2.2, beachY(X, Z)); if (X < 486 || (Math.abs(Z) < 6.5 && X > 500)) continue; boulder(w.base(Math.min(X, 511), Z), X, y + k * 0.35, Z, k * 1.2, k * (0.9 + r() * 0.5), k, i * 9 + q + 50, { c: ROCK[(i + q) % 4], wet: true, moss: r() * 0.6, seg: 9, rings: 6, solid }); } void t; });
  // stream bed on the middle shelf: stones round the spring pool, the water itself is drawn in sea.js
  for (const [x, z, s] of [[488.5, -3.6, 1.5], [487.6, 0.4, 1.8], [488.8, 3.8, 1.4], [492, -4.7, 1.1], [493, 4.8, 1.2], [497, -4.6, 1], [498, 4.6, 0.9], [502, -4.5, 1.2], [502.6, 4.5, 1.1], [506.4, -4.5, 1.35], [506.4, 4.6, 1.3]]) boulder(w.base(x, z), x, 13.35, z, s * 1.2, s * (x < 489 ? 1.5 : 0.8), s, Math.floor(r() * 999), { c: ROCK[Math.floor(r() * 4)], moss: 0.5, solid });
  boulder(w.base(508, 0), 508.2, 5.6, 5.0, 1.8, 2.6, 1.8, 71, { c: ROCK[0], moss: 0.6, solid }); boulder(w.base(508, 0), 508.4, 3.4, -5.2, 2, 3, 2, 72, { c: ROCK[1], moss: 0.6, solid });
  // scree at the foot and rocks in the sea
  const sea = [[521, -18, 2.8], [524, -8, 1.6], [520, 17, 3], [526, 12, 1.8], [531, -24, 2.4], [517, 33, 2.8], [522, 41, 1.7], [514, 52, 2.5], [503, 55, 1.8], [516, -36, 2.6], [521, -46, 2], [508, -54, 2.6], [534, 27, 2.9], [540, -4, 2], [497, -58, 1.7], [519, 60, 1.4], [536, -41, 1.5]];
  for (const [x, z, s] of sea) { const m = 1 + Math.floor(r() * 2.6); for (let i = 0; i < m; i++) { const k = i ? s * (0.35 + r() * 0.25) : s, X = x + (i ? (r() - 0.5) * 7 : 0), Z = z + (i ? (r() - 0.5) * 7 : 0); boulder(w.base(Math.min(X, 511), Z), X, Math.max(-2.2, beachY(X, Z)) + k * 0.12, Z, k * (1.1 + r() * 0.4), k * (0.8 + r() * 0.35), k, Math.floor(r() * 999), { wet: true, c: ROCK[Math.floor(r() * 4)], moss: r() < 0.4 ? 0.35 : 0, solid }); } }
  for (let i = 0; i < 26; i++) { const sd = i % 2 ? 1 : -1, x = 471 + r() * 34, z = sd * (48 + r() * 9), k = 0.5 + r() * 1.1; if (edge(x, z) < 2) continue; const u = Math.hypot(x - 478, 0); if (u < 2.5) continue; boulder(w.base(x, z), x, beachY(x, z) + k * 0.2, z, k * 1.35, k * 0.9, k, i + 400, { c: ROCK[i % 4], moss: r() < 0.5 ? 0.5 : 0, solid: k > 0.6 ? solid : undefined }); }
  // planting
  const [A, B, C, D, S, T1, T2, T3, T4, T5, F1, F2, , , F5, F6, F7, F8] = tops;
  for (const [n, x, y, z, s] of [['tree_a', 496, A, -18, 1.15], ['palm', 502, A, -12, 1], ['bush', 500, A, -20, 1.3], ['tree_a', 491, A, -11, 0.85], ['bush_flower', 504, A, -18, 1.1], ['palm', 494, B, 12, 1.05], ['tree_a', 499, B, 18, 1.1], ['bush', 503, B, 12, 1.2], ['banana_plant', 492, B, 19, 1.2], ['bush_flower', 496, B, 22, 1.1],
    ['palm', 491, C, -35, 1.1], ['tree_a', 497, C, -31, 0.9], ['bush', 493, C, -28, 1.2], ['palm', 496, D, 35, 1.05], ['bush', 490, D, 31, 1.3], ['banana_plant', 497, D, 29, 1.1], ['fern', 490.5, S, -6, 1.2], ['fern', 490, S, 6, 1.2],
    ['bush', 482.5, T1, -22, 1], ['fern', 482, T1, -14, 1.2], ['bush_flower', 476, T1, -25, 1], ['fern', 481.5, T2, 5, 1.2], ['bush', 475.5, T2, -3, 0.9], ['bush', 483, T3, 24, 1.1], ['fern', 475, T3, 17, 1.2], ['bush_flower', 477, T4, -39, 1], ['bush', 472.5, T4, -34, 0.9], ['bush', 472, T5, 35, 1], ['fern', 477, T5, 40, 1.2],
    ['palm', 511, F1, -24, 0.85], ['bush', 508, F1, -19, 1], ['palm', 512, F2, 22, 0.9], ['fern', 509, F2, 17, 1.2], ['bush', 506, F5, -43, 1.1], ['palm_small', 504, F5, -39, 1.2], ['bush_flower', 506, F6, 43, 1.1], ['palm_small', 503, F6, 39, 1.1], ['bush', 489, F7, -47, 1.2], ['fern', 487, F8, 47, 1.3]]) put(n, x, y, z, s);
  // hanging vines over the sea faces
  for (const [x, y, z, ry] of [[508.4, 15.6, -13, Math.PI / 2], [508.8, 14.6, 13, Math.PI / 2], [504, 11.9, -32, Math.PI / 2], [504, 10.7, 31, Math.PI / 2]]) w.put('vine', x, y, z, ry, 1);
  void mixC; void ss;
}
