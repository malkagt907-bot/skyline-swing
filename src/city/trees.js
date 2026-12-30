// Climbable jungle trees for the monkey (0.82 m, reach 0.8 m) + a rope bridge to hang between them. Prefabs only.
// Each tree is a small recipe (trunks, branches, platforms, leaf clumps). The same numbers give the bark you see and
// the boxes you touch, so a hand never stops in thin air. Leaves sway and are never solid.
// The leafy look (ragged clumps, painted leaves, vines) comes from greens.js.
// Climbing: pegs on the +Z face of the (first) trunk every 0.85 m; branches point along ±X / ±Z.
import { G, TAU, flower, fruit, leaf, leafage, limb as twig, mix, ragged, strand } from './greens.js';
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v) => Math.max(0, Math.min(1, v));
const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];      // +X, +Z, -X, -Z
const GS = [G.lime, G.fresh, G.jungle];
const BARK = 0xa8754a, BARK_D = 0x7a5232, BARK_L = 0xc79a68, MOSS = 0x7aa63a, WOOD = 0xc89a62, WOOD_D = 0x9a7144, ROPE = 0xd8bd84;

// ---------------------------------------------------------------- recipes
// trunk: [[y, x, z, radius], ...]; branch: [topY, dir, length, width, rise, side offset, trunk] (length from the bark)
const at = (T, y) => { let i = 0; while (i + 2 < T.length && y > T[i + 1][0]) i++; const a = T[i], b = T[i + 1], t = clamp((y - a[0]) / (b[0] - a[0])); return [lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t)]; };
/** Branch → points along its top [x, y, z, width, thickness], from inside the trunk to the tip. */
function path(S, [y, d, len, wd, rise = 0.4, off = 0, k = 0]) {
  const T = S.trunks[k], [cx, cz, R] = at(T, y), [ux, uz] = DIR[d];
  return [0, 0.3, 0.65, 1].map((t, i) => {
    const s = lerp(R * 0.6, R + len, t), side = off + [0, 0.07, -0.06, 0][i], W = wd * lerp(1, 0.72, t);
    return [cx + ux * s - uz * side, y + rise * t * t, cz + uz * s + ux * side, W, Math.max(0.35, Math.min(0.7, W * 0.85))];
  });
}
const along = (P, f) => { const t = clamp(f) * 3, i = Math.min(2, Math.floor(t)), u = t - i; return P[i].map((v, j) => lerp(v, P[i + 1][j], u)); };

const RECIPES = {
  climb_giant: {
    h: 26, crown: 13, seg: 8, trunks: [[[0, 0, 0, 1.85], [4, 0, 0, 1.65], [8, 0, 0, 1.45], [12, 0, 0, 1.2], [16, 0, 0, 1.0], [20, 0, 0, 0.75], [23, 0, 0, 0.45]]],
    branches: [
      [1.7, 0, 4.6, 0.8, 0.25, -0.5], [2.6, 2, 5.2, 0.8, 0.35, 0.4], [3.6, 3, 4.4, 0.75, 0.3, -0.3], [4.8, 1, 6.0, 0.8, 0.5, -0.9],
      [6.0, 0, 8.2, 0.8, 0.6, 0.6], [7.2, 3, 7.4, 0.75, 0.6, 0.5], [8.4, 2, 8.8, 0.8, 0.7, -0.5], [9.5, 1, 7.6, 0.75, 0.5, 0.7],
      [10.8, 0, 9.0, 0.75, 0.7, -0.4], [12.0, 3, 8.4, 0.7, 0.6, -0.5], [13.2, 2, 8.6, 0.7, 0.6, 0.5], [14.4, 1, 8.0, 0.7, 0.7, -0.4],
      [15.8, 0, 7.2, 0.65, 0.6, 0.2], [17.0, 3, 6.6, 0.65, 0.6, 0.1], [18.3, 2, 6.0, 0.6, 0.6, -0.1], [19.6, 1, 5.4, 0.55, 0.6, 0.1],
    ],
    forks: [[4, 0.55, 1, 3.2], [6, 0.55, 3, 3.0]],      // [branch, where along it, dir, length]
    decks: [[6, 0.5, 1.45], [10, 0.45, 1.3]],            // [branch, where, radius]
    tips: [4, 5, 6, 7, 9, 10, 11, 13, 14, 15], tipR: 3.5,
    tops: [[0, 22.9, 0, 4.4], [-4.8, 20.3, 2.6, 3.8], [4.8, 20.6, -2.4, 3.9], [3.2, 20.0, 5.0, 3.4], [-3.4, 19.6, -5.0, 3.5]],
  },
  climb_big: {
    h: 17, crown: 8.5, seg: 8, trunks: [[[0, 0, 0, 1.2], [4, 0, 0, 1.0], [8, 0, 0, 0.85], [11.5, 0, 0, 0.65], [14.5, 0, 0, 0.4]]],
    branches: [[1.6, 0, 3.6, 0.75, 0.25, -0.3], [2.6, 2, 4.2, 0.75, 0.3, 0.2], [3.7, 1, 4.6, 0.7, 0.4, -0.6], [4.9, 3, 4.8, 0.7, 0.4, 0.4], [6.1, 0, 5.6, 0.7, 0.5, 0.4],
      [7.3, 2, 5.8, 0.65, 0.5, -0.3], [8.5, 1, 5.2, 0.65, 0.5, 0.4], [9.7, 3, 5.0, 0.6, 0.5, -0.3], [10.9, 0, 4.4, 0.6, 0.5, -0.2], [12.2, 2, 4.0, 0.55, 0.5, 0.1], [13.3, 1, 3.6, 0.5, 0.5, 0]],
    decks: [[5, 0.55, 1.25]], tips: [3, 4, 5, 6, 7, 8, 9, 10], tipR: 2.6,
    tops: [[0, 14.6, 0, 3.1], [-2.7, 12.9, -1.8, 2.5], [2.6, 13.1, 1.9, 2.5]],
  },
  climb_big2: {      // forked, leaning: two stems part from one foot
    h: 17, crown: 8.5, seg: 8, trunks: [[[0, 0, 0, 1.15], [2, -0.3, 0, 0.8], [6, -1.2, 0, 0.7], [10, -1.9, -0.2, 0.55], [13.6, -2.3, -0.3, 0.35]],
      [[0, 0.2, 0, 0.9], [2, 0.75, 0, 0.65], [6, 2.1, 0.1, 0.55], [9, 2.8, 0.3, 0.45], [11.4, 3.2, 0.4, 0.3]]],
    branches: [[1.5, 2, 3.6, 0.75, 0.25, 0.3], [2.5, 0, 3.8, 0.7, 0.3, -0.2, 1], [3.6, 1, 4.6, 0.7, 0.4, 0.1], [4.8, 3, 4.4, 0.65, 0.4, 0, 1], [6.0, 2, 4.8, 0.65, 0.5, -0.1],
      [7.0, 0, 4.0, 0.65, 0.4, 0.1, 1], [8.0, 3, 4.6, 0.6, 0.5, -0.1], [9.1, 1, 4.2, 0.6, 0.5, 0.1, 1], [10.2, 0, 3.6, 0.55, 0.4, 0], [11.4, 2, 3.6, 0.5, 0.5, 0.05], [12.4, 1, 3.2, 0.5, 0.5, 0]],
    forks: [[2, 0.6, 0, 2.6]],
    noRootBoxes: true, topSeg: 8, decks: [[4, 0.6, 1.2]], tips: [3, 4, 6, 7, 8, 10], tipR: 2.5,
    tops: [[-2.6, 14.4, -0.3, 3.0], [3.6, 12.4, 0.5, 2.7], [-0.3, 12.6, 1.6, 2.4]],
  },
  climb_mid: {
    h: 10, crown: 5.6, seg: 8, trunks: [[[0, 0, 0, 0.7], [3, 0.12, 0, 0.55], [6, -0.05, 0, 0.42], [8.2, 0, 0, 0.28]]],
    branches: [[1.5, 0, 3.0, 0.65, 0.2, -0.2], [2.4, 2, 3.4, 0.65, 0.3, 0.1], [3.4, 1, 3.6, 0.6, 0.3, -0.25], [4.4, 3, 3.4, 0.6, 0.4, 0.2], [5.4, 0, 3.4, 0.55, 0.4, 0.15], [6.4, 2, 3.2, 0.5, 0.4, -0.1], [7.3, 1, 3.0, 0.45, 0.4, 0]],
    tips: [2, 3, 4, 5, 6], tipR: 1.75,
    tops: [[0, 8.4, 0, 2.3], [-1.6, 7.6, -1.6, 1.7]],
  },
  climb_low: {      // umbrella
    h: 6, crown: 5.5, seg: 8, trunks: [[[0, 0, 0, 0.65], [2, 0, 0, 0.45], [4.6, 0, 0, 0.35]]],
    branches: [[1.2, 0, 3.4, 0.7, 0.3, -0.15], [1.9, 2, 3.8, 0.7, 0.35, 0.1], [2.7, 3, 3.4, 0.65, 0.4, 0], [3.4, 1, 3.6, 0.6, 0.45, -0.2], [4.1, 0, 3.0, 0.55, 0.4, 0.2]],
    tips: [1, 2, 3, 4], tipR: 1.8, flat: 0.5, lift: 1.5, topSeg: 7,
    tops: [[0, 4.9, 0, 2.6], [-2.2, 4.6, -1.6, 1.9], [1.4, 4.5, 2.3, 1.9]],
  },
};
for (const S of Object.values(RECIPES)) {
  S.paths = S.branches.map((q) => path(S, q));
  for (const [i, f, d, len] of S.forks || []) {
    const p = along(S.paths[i], f), [ux, uz] = DIR[d], w = p[3] * 0.85;
    S.paths.push([0, 0.3, 0.65, 1].map((t) => [p[0] + ux * len * t, p[1] + 0.35 * t * t, p[2] + uz * len * t, w * lerp(1, 0.75, t), Math.max(0.35, w * 0.8 * lerp(1, 0.8, t))]));
  }
}
const round = (v) => Math.round(v * 100) / 100;
export const CLIMB = Object.fromEntries(Object.entries(RECIPES).map(([name, S]) => [name, { r: S.trunks[0][0][3], crown: S.crown, h: S.h, branches: S.paths.map((P) => ({ x: round(P[3][0]), y: round(P[3][1]), z: round(P[3][2]) })) }]));
CLIMB.climb_bridge = { r: 0, crown: 6, h: 0.85, branches: [{ x: -6, y: 0, z: 0 }, { x: 6, y: 0, z: 0 }] };

// ---------------------------------------------------------------- shapes
/** Branch or root ridge: ten sides, flat top (so the box fits), a rounded tip. pts = [x, yTop, z, width, thickness]. Moss grows on top near the trunk. */
function limb(b, pts, o = {}) {
  const SEC = [[-0.62, 0], [0.62, 0], [0.9, -0.14], [1, -0.42], [0.88, -0.76], [0.46, -1], [-0.46, -1], [-0.88, -0.76], [-1, -0.42], [-0.9, -0.14]], K = SEC.length, COL = SEC.map(([, v]) => mix(BARK_L, BARK_D, clamp(-v * 1.15))), AO = SEC.map(([, v]) => 1 - 0.5 * clamp(-v) ** 1.5);
  const st = b.vertexCount, n = pts.length, q = { t: 'bark', ...o }, seed = pts[0][1] * 0.37 + pts[0][0] * 0.21; let L = 0, side;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], c = pts[Math.min(n - 1, i + 1)], dx = c[0] - a[0], dz = c[2] - a[2], l = Math.hypot(dx, dz) || 1, p = pts[i];
    side = [-dz / l, dx / l]; if (i) L += Math.hypot(p[0] - pts[i - 1][0], p[2] - pts[i - 1][2]);
    for (let j = 0; j <= K; j++) {
      const [s, v] = SEC[j % K], nl = Math.hypot(s * 0.8, v + 0.45) || 1, green = j % K < 2 ? [0.75, 0.35, 0][Math.min(2, i)] : j % K === 2 ? 0.3 * (i === 0) : 0;
      b.vert([p[0] + (side[0] * s * p[3]) / 2, p[1] + v * p[4], p[2] + (side[1] * s * p[3]) / 2], [(side[0] * s * 0.8) / nl, (v + 0.45) / nl, (side[1] * s * 0.8) / nl], j / K + seed + L * 0.05, L / 2 + seed * 3, { ...q, c: mix(COL[j % K], MOSS, green) }, AO[j % K] * (i ? 1 : 0.7));
    }
  }
  for (let i = 0; i + 1 < n; i++) for (let j = 0; j < K; j++) { const a = st + i * (K + 1) + j, c = a + K + 1; b.tri(a, a + 1, c + 1).tri(a, c + 1, c); }
  // rounded end
  const p = pts[n - 1], a = pts[n - 2], l = Math.hypot(p[0] - a[0], p[2] - a[2]) || 1, f = [(p[0] - a[0]) / l, 0, (p[2] - a[2]) / l], k = st + (n - 1) * (K + 1);
  const e = b.vert([p[0] + f[0] * p[4] * 0.4, p[1] - p[4] * 0.42, p[2] + f[2] * p[4] * 0.4], f, 0.5 + seed, (L + 0.3) / 2 + seed * 3, { ...q, c: mix(BARK_L, WOOD, 0.5) }); for (let j = 0; j < K; j++) b.tri(e, k + j, k + j + 1);
}
/** Trunk: level rings (flat faces to ±X and ±Z when seg = 8), roots flaring at the foot, grain that twists upwards. rings = [y, x, z, r]. */
function stem(b, rings, eight = 8, cap = true) {
  const seg = eight === 8 ? 16 : eight, fine = seg / eight;      // the eight corners stay where the solid boxes want them, one more between two of them makes it round
  const st = b.vertexCount, q = seg + 1, per = Math.max(2, Math.round(rings[0][3] * 3));
  rings.forEach(([y, x, z, r], i) => { for (let j = 0; j <= seg; j++) { const a = ((j / fine + 0.5) / eight) * TAU, c = Math.cos(a), s = -Math.sin(a), odd = fine > 1 ? 0.5 - 0.5 * Math.cos((j * Math.PI) / fine) : j % 2, k = (j % fine ? 0.99 : 1.04) * (i ? 1 - odd * 0.03 : odd ? 0.88 : 1.22), green = clamp(0.95 - y / 3.2) * (0.15 + 0.45 * clamp(0.5 - s)); b.vert([x + c * r * k, y, z + s * r * k], [c, i ? 0.05 : 0.35, s], (j / seg) * per + y * 0.09, y / 2, { t: 'bark', c: mix(mix(BARK_D, BARK, i / 1.5 + 0.3 + (1 - odd) * 0.3), MOSS, green) }, i ? 1 - odd * 0.16 : 0.55); } });
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < seg; j++) { const a = st + i * q + j; b.tri(a, a + 1, a + q + 1).tri(a, a + q + 1, a + q); }
  if (cap) { const t = st + (rings.length - 1) * q; for (let j = 1; j < seg - 1; j++) b.tri(t, t + j, t + j + 1); }
}
/** Eight-sided wooden deck with its flat sides on ±X / ±Z; a = half width. */
const deckAt = (S, [i, f, a]) => { const p = along(S.paths[i], f), P = S.paths[i]; return { x: p[0], y: p[1] + 0.08, z: p[2], a, alongX: Math.abs(P[3][0] - P[0][0]) > Math.abs(P[3][2] - P[0][2]) }; };
function deck(b, D) {
  const r = D.a / 0.924;
  b.push().move(D.x, D.y - 0.2, D.z).rotY(Math.PI / 8);
  b.lathe(0, 0, 0, [[r * 0.93, 0], [r, 0.2]], { seg: 8, flat: true, t: 'wood', c: WOOD_D });
  b.disc(0, 0.2, 0, r, { seg: 8, t: 'wood', c: WOOD });
  b.pop();
}
/** Low rail on the two sides the branch does not cross: [centre x, z, half length, runs along x?]. */
const rails = (D) => [-1, 1].map((s) => (D.alongX ? { x: D.x, z: D.z + s * (D.a - 0.08), lx: D.a * 0.41, lz: 0 } : { x: D.x + s * (D.a - 0.08), z: D.z, lx: 0, lz: D.a * 0.41 }));
const pegs = (S) => {
  const T = S.trunks[0], top = Math.max(...S.branches.filter((q) => !q[6]).map((q) => q[0])) - 0.3, out = [];
  for (let i = 0, y = 0.7; y <= top; i++, y += 0.85) { const [x, z, r] = at(T, y); out.push({ x: x + (i % 2 ? 1 : -1) * Math.min(0.3, r * 0.45), y, z: z + r * 0.93 }); }
  return out;
};
/** Root ridges along the four axes. */
const roots = (S) => { const [, x, z, r] = S.trunks[0][0]; return DIR.map(([ux, uz], i) => { const L = r * (i % 2 ? 0.7 : 0.85); return [[0, 0.62], [0.5, 0.2], [1, 0.02]].map(([t, h]) => { const s = r * 0.6 + (r * 0.4 + L) * t, y = h * Math.min(1.5, r + 0.3); return [x + ux * s, y, z + uz * s, r * lerp(0.75, 0.35, t), y + 0.15]; }); }); };

// ---------------------------------------------------------------- solids
function solids(S) {
  const out = [], box = (x0, y0, z0, x1, y1, z1) => out.push([x0, y0, z0, x1, y1, z1].map(round));
  const octo = (x, z, a, y0, y1) => { if (a < 0.75) { box(x - a * 0.9, y0, z - a * 0.9, x + a * 0.9, y1, z + a * 0.9); return; } box(x - a, y0, z - a * 0.41, x + a, y1, z + a * 0.41); box(x - a * 0.41, y0, z - a, x + a * 0.41, y1, z + a); box(x - a * 0.74, y0, z - a * 0.74, x + a * 0.74, y1, z + a * 0.74); };
  S.trunks.forEach((T) => {
    const H = T[T.length - 1][0], wide = T[0][3] > 1.5;
    for (let y = 0; y < H - 0.01;) {
      // one box set while the trunk hardly moves or thins
      let step = wide ? 4 : 3.2; const fits = (h) => { const a = at(T, y), c = at(T, y + h); return Math.abs(a[0] - c[0]) < 0.3 && Math.abs(a[2] - c[2]) < 0.2; };
      while (step > 0.8 && !fits(step)) step -= 0.4;
      const y1 = Math.min(H, y + step), [x, z, r] = at(T, (y + y1) / 2); octo(x, z, r, y, y1); y = y1;
    }
  });
  S.paths.forEach((P) => {
    const len = Math.hypot(P[3][0] - P[0][0], P[3][2] - P[0][2]), k = Math.max(1, Math.min(5, Math.ceil(Math.max((P[3][1] - P[0][1]) / 0.25, len / 3.4))));
    const t0 = Math.min(0.2, 0.3 / len);
    for (let i = 0; i < k; i++) {
      const a = along(P, lerp(t0, 1, i / k)), c = along(P, lerp(t0, 1, (i + 1) / k)), m = along(P, lerp(t0, 1, (i + 0.5) / k)), h = m[3] * 0.45, y1 = m[1], y0 = m[1] - m[4] * 0.9;
      if (Math.abs(c[0] - a[0]) > Math.abs(c[2] - a[2])) box(Math.min(a[0], c[0]), y0, m[2] - h, Math.max(a[0], c[0]), y1, m[2] + h);
      else box(m[0] - h, y0, Math.min(a[2], c[2]), m[0] + h, y1, Math.max(a[2], c[2]));
    }
  });
  for (const p of pegs(S)) box(p.x - 0.22, p.y - 0.16, p.z - 0.05, p.x + 0.22, p.y, p.z + 0.34);
  for (const D of (S.decks || []).map((q) => deckAt(S, q))) {
    octo(D.x, D.z, D.a, D.y - 0.2, D.y);
    for (const q of rails(D)) box(q.x - q.lx - 0.05, D.y + 0.4, q.z - q.lz - 0.05, q.x + q.lx + 0.05, D.y + 0.5, q.z + q.lz + 0.05);
  }
  if (S.trunks[0][0][3] > 0.6 && !S.noRootBoxes) for (const P of roots(S)) { const a = P[0], c = P[1], h = P[1][3] * 0.45, y = (a[1] + c[1]) / 2; box(Math.min(a[0], c[0]) - (a[0] === c[0] ? h : 0), 0, Math.min(a[2], c[2]) - (a[2] === c[2] ? h : 0), Math.max(a[0], c[0]) + (a[0] === c[0] ? h : 0), y, Math.max(a[2], c[2]) + (a[2] === c[2] ? h : 0)); }
  return out;
}

// ---------------------------------------------------------------- layers
/** Leaf clumps at the branch ends (above, a bit further out) and on the crown's top: [x, y, z, r, flat, green]. */
const crownOf = (S) => {
  const flat = S.flat || 0.66, tips = S.tips.map((i, k) => { const P = S.paths[i], e = P[3], l = Math.hypot(e[0] - P[0][0], e[2] - P[0][2]) || 1, r = S.tipR * (1 + 0.12 * Math.sin(k * 2.7)); return [e[0] + ((e[0] - P[0][0]) / l) * r * 0.25, e[1] + r * flat * 0.55 + (S.lift || 0) * 0.6, e[2] + ((e[2] - P[0][2]) / l) * r * 0.25, r, flat, GS[k % 3]]; });
  return { tips, tops: S.tops.map(([x, y, z, r], k) => [x, y, z, r, Math.min(flat + 0.04, (S.h - y) / (r * 1.1)), GS[k % 3 === 2 ? 1 : 0]]) };
};
/** The crown for the leaf tools of greens.js: big clumps, small ones that round it off, all together (shade between them), centre and size. */
function leafy(S) {
  const C = crownOf(S), big = S.h > 12, Q = ([x, y, z, r, flat, g]) => [x, y, z, r, g, flat], tips = C.tips.map(Q), tops = C.tops.map(Q), small = [];
  C.tips.forEach(([x, y, z, q], k) => { const a = Math.atan2(z, x) + (k % 2 ? 0.9 : -0.9); small.push([x + Math.cos(a) * q * 0.75, y - q * 0.08, z + Math.sin(a) * q * 0.75, q * 0.55, GS[(k + 1) % 3], 0.68]); });
  C.tops.forEach(([x, y, z, q], k) => { for (let i = 0; i < 2; i++) { const a = k * 1.9 + (i * TAU) / 2; small.push([x + Math.cos(a) * q * 0.82, y - q * 0.05 + (i % 2) * q * 0.2, z + Math.sin(a) * q * 0.82, q * 0.46, i ? G.gold : GS[k % 3], 0.68]); } });
  const main = tips.concat(tops), lo = Math.min(...main.map((q) => q[1])), hi = Math.max(...main.map((q) => q[1] + q[3] * 0.5));
  return { tips, tops, small, big, o: { C: [0, lerp(lo, hi, 0.45), 0], R: Math.max(S.crown * 0.75, hi - lo), seed: S.h, all: main.concat(small), m: big ? 2.6 : 2.1 } };
}
function base(b, S) {
  S.trunks.forEach((T) => stem(b, [[-0.15, T[0][1], T[0][2], T[0][3] * 1.3], [1, ...at(T, 1)], ...T.slice(1)], S.seg));
  for (const P of S.paths) limb(b, [P[0], P[2], P[3]].map((p, i) => (i === 1 ? along(P, 0.6) : p)));
  for (const q of S.decks || []) deck(b, deckAt(S, q));
  const C = leafy(S), giant = S.h > 20;
  C.tips.forEach((c) => ragged(b, c, { ...C.o, n: S.h > 8 ? 7 : 8, tiers: giant ? 2 : 3, rag: 1.25 })); C.tops.forEach((c) => ragged(b, c, { ...C.o, n: giant ? 8 : 9, tiers: 3 }));
}
function near(b, S, L) {
  const r = L.rng(Math.round(S.h * 97 + S.paths.length)), big = S.h > 12;
  for (const P of roots(S)) if (S.trunks[0][0][3] > 0.6) limb(b, P);
  // wooden pegs
  for (const p of pegs(S)) { b.box(p.x, p.y - 0.16, p.z + 0.1, 0.44, 0.16, 0.48, { t: 'wood', c: 0xe2bb7e, no: 'n' }); }
  // deck underside
  for (const D of (S.decks || []).map((q) => deckAt(S, q))) { b.push().move(D.x, D.y - 0.2, D.z).rotY(Math.PI / 8); b.disc(0, 0, 0, (D.a / 0.924) * 0.93, { seg: 8, t: 'wood', c: WOOD_D, down: true }); b.pop(); }
  // deck rails: posts + a bar on each open side
  for (const D of (S.decks || []).map((q) => deckAt(S, q))) for (const q of rails(D)) {
    for (const e of [-1, 0, 1]) b.box(q.x + q.lx * e, D.y, q.z + q.lz * e, 0.09, 0.42, 0.09, { t: 'wood', c: WOOD_D, no: 'b' });
    b.bar([q.x - q.lx, D.y + 0.45, q.z - q.lz], [q.x + q.lx, D.y + 0.45, q.z + q.lz], 0.1, { t: 'rope', c: ROPE });
  }
  // small leaf clumps round off the crown, single painted leaves break up its outline
  const K = leafy(S), giant = S.h > 20;
  K.small.forEach((c, i) => { if (!big || i % 2) ragged(b, c, { ...K.o, n: 6, tiers: 2 }); });
  leafage(b, K.tips.concat(K.tops), K.o, giant ? 150 : big ? 105 : 85, giant ? 0.75 : big ? 0.62 : 0.5, r);
  // lower branches: a little sprig beyond the tip, so they stay open
  S.paths.forEach((P, i) => {
    if (S.tips.includes(i)) return; const e = P[3], l = Math.hypot(e[0] - P[0][0], e[2] - P[0][2]);
    const ux = (e[0] - P[0][0]) / l, uz = (e[2] - P[0][2]) / l;      // a leafy twig that grows on from the tip: a fan of single leaves
    for (let k = 0; k < 5; k++) { const a = (k - 2) * 0.55, dx = ux * Math.cos(a) - uz * Math.sin(a), dz = uz * Math.cos(a) + ux * Math.sin(a); leaf(b, [e[0] - ux * 0.1, e[1] - 0.12 + (k % 2) * 0.1, e[2] - uz * 0.1], [dx, k % 2 ? 0.55 : 0.05, dz], [-dx * 0.3, 1, -dz * 0.3], (big ? 0.85 : 0.62) * (k % 2 ? 0.8 : 1), big ? 0.42 : 0.32, mix(GS[i % 3][1], GS[i % 3][0], 0.55 + r() * 0.45), { both: true, sway: 0.2 }); }
  });
  // vines with leaves under the branches
  const nv = giant ? 8 : big ? 5 : 3;
  for (let i = 0; i < nv; i++) { const P = S.paths[(i * 5 + 3) % S.paths.length], p = along(P, 0.5 + r() * 0.4), len = Math.min(0.8 + r() * (big ? 1.8 : 0.8), Math.max(0.3, p[1] - 1)), al = Math.abs(P[3][0] - P[0][0]) > Math.abs(P[3][2] - P[0][2]); strand(b, [p[0], p[1] - p[4] * 0.8, p[2]], len, Math.max(3, Math.round(len * 2.4)), 0.3, GS[i % 3], r, { out: al ? [0, 0, 1] : [1, 0, 0] }); }
  // broken twigs, a few blossoms or fruit
  for (let i = 1; i < S.paths.length; i += 3) { const P = S.paths[i], p = along(P, 0.45), al = Math.abs(P[3][0] - P[0][0]) > Math.abs(P[3][2] - P[0][2]), s = i % 2 ? 1 : -1, y = p[1] - p[4] * 0.45, w = p[3] * 0.4; twig(b, [[p[0] + (al ? 0 : s * w), y, p[2] + (al ? s * w : 0)], [p[0] + (al ? 0.12 : s * (w + 0.3)), y + 0.13, p[2] + (al ? s * (w + 0.3) : 0.12)]], (t) => lerp(0.085, 0.05, t), { seg: 4, c0: BARK, c: WOOD }); }
  K.tips.forEach(([x, y, z, q], k) => { if (k % 2 && giant) return; const a = Math.atan2(z, x) + (k % 2 ? 0.5 : -0.5), c = Math.cos(a), u = Math.sin(a); if (S.h === 10 || S.h === 26) fruit(b, x + c * q * 0.6, y - q * (S.flat || 0.66) * 0.66, z + u * q * 0.6, 0.15, k % 4 ? 0xf2913c : 0xf2b53c); else flower(b, [x + c * q * 0.8, y + q * (S.flat || 0.66) * 0.42, z + u * q * 0.8], [c * 0.9, 0.45, u * 0.9], 0.24, [0xff9fbd, 0xfff0d8, 0xffc4d6][k % 3]); });
  // knots, shelf mushrooms and moss cushions on the trunk (not on the peg face)
  const T = S.trunks[0];
  for (let i = 0; i < (giant ? 6 : 4); i++) {
    const y = 0.55 + (i % 3) * 0.35 + r() * S.h * 0.3 * (i > 1), [x, z, q] = at(T, y), d = [0, 2, 3][i % 3], [ux, uz] = DIR[d], px = x + ux * q * 0.98, pz = z + uz * q * 0.98;
    if (i % 2) { const a = Math.atan2(-uz, ux); for (let k = 0; k < 3; k++) { const q1 = 0.27 - k * 0.05; b.lathe(px + uz * (k - 1) * 0.17, y + k * 0.17, pz + ux * (k - 1) * 0.17, [[0.05, -0.07], [q1, 0], [q1 * 0.7, 0.06], [0.001, 0.09]], { seg: 5, arc: [a - 1.75, a + 1.75], c: [0xe8703c, 0xf0a04c, 0xf7c878][k], ao0: 0.55, shadow: false }); } }
    else b.push().move(px, y, pz).rotY(Math.atan2(ux, uz)).rotX(1.25).cyl(0, -0.08, 0, 0.15, 0.1, 0.34, { seg: 6, t: 'bark', m: 1, c: BARK, top: { t: 'plain', c: 0xe0b983 } }).pop();
  }
}
const FAR = {      // [x, y, z, r, colours, flat], up to four clumps of 7 petals
  climb_giant: [[0, 22, 0, 6.2, G.lime, 0.6], [-6, 16.3, 2.5, 5.8, G.fresh, 0.6], [6, 15.6, -2.5, 5.8, G.jungle, 0.6]],
  climb_big: [[0, 14, 0, 4.4, G.lime, 0.62], [-2.6, 10.6, 1.8, 4.4, G.fresh, 0.62], [2.8, 9.6, -1.4, 4.4, G.jungle, 0.62]], climb_big2: [[-2.7, 13.6, 0, 3.9, G.lime, 0.66], [3.4, 11.4, 0.4, 3.7, G.fresh, 0.7], [0, 8.8, 0.4, 5.2, G.jungle, 0.5]],
  climb_mid: [[-0.4, 8.1, -0.4, 2.7, G.lime, 0.68], [0.4, 5.8, 0.3, 4.1, G.fresh, 0.45]], climb_low: [[0, 4.5, 0, 4.8, G.lime, 0.36]],
};
function far(b, S, name) {
  const T = S.trunks[0], top = T[T.length - 2], C = leafy(S).o, all = FAR[name];
  b.lathe(0, 0, 0, [[T[0][3] * 1.15, 0], [T[0][3] * 0.6, top[0]]], { seg: 4, t: 'bark', c: BARK });
  all.forEach((q) => ragged(b, q, { ...C, all, n: name === 'climb_low' ? 9 : 7, tiers: 2, open: name === 'climb_low' ? false : true }));
}

// ---------------------------------------------------------------- rope bridge
const BRIDGE = { solids: [[-6, -0.14, -0.7, 6, 0, 0.7], [-6, 0.74, -0.76, 6, 0.84, -0.66], [-6, 0.74, 0.66, 6, 0.84, 0.76]] };
function bridge(w) {
  w.prefab('climb_bridge', {
    base: (b) => {
      for (let i = 0; i < 18; i++) b.box(-6 + (i + 0.5) * (12 / 18), -0.12, 0, 0.62, 0.12, 1.4 - (i % 3) * 0.04, { t: 'wood', c: mix(WOOD_D, WOOD, ((i * 7) % 5) / 4), no: 'b' });
      for (const z of [-0.55, 0.55]) b.bar([-6, -0.13, z], [6, -0.13, z], 0.1, { t: 'rope', c: ROPE, ends: false, shadow: false });
    },
    near: (b) => {
      for (const z of [-0.71, 0.71]) {
        b.tube([[-6, 0.79, z], [-2, 0.79, z], [2, 0.79, z], [6, 0.79, z]], 0.06, { seg: 5, t: 'rope', c: ROPE, shadow: false });
        for (let i = 0; i <= 6; i++) b.box(-5.94 + i * 1.98, -0.14, z, 0.12, 0.98, 0.12, { t: 'wood', c: WOOD_D, no: 'b' });
        for (let i = 0; i < 12; i++) b.bar([-5.5 + i, 0.78, z], [-5.5 + i + (i % 2 ? 0.22 : -0.22), -0.08, z * 0.96], 0.035, { t: 'rope', c: ROPE, ends: false, shadow: false });
      }
    },
    solids: BRIDGE.solids,
  });
}

export function prefabs(w) {
  for (const [name, S] of Object.entries(RECIPES)) w.prefab(name, { base: (b) => base(b, S), near: (b) => near(b, S, w.L), far: (b) => far(b, S, name), solids: solids(S) });
  bridge(w);
}
