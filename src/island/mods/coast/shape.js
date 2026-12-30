// Coast maths and rock shapes shared by the coast files. PURE (no three.js).
import { edge, onOutline, ANCHOR, rng } from '../../layout.js';

// ---- the shoreline. The same formulas live in the sea shader (SHORE_GLSL): keep them identical.
export const WATER = 46;                                    // "beach coordinate" q where the sand dips under the sea (y = -2)
export const wob = (x, z) => 2.4 * Math.sin(x * 0.021 + 1.3) + 1.9 * Math.sin(z * 0.034 + x * 0.013 + 0.5) + 1.1 * Math.sin(x * 0.053 - z * 0.041) - 1.2 + 15 * ss(440, 480, x) * Math.exp((-z * z) / 1300);      // last part: a cove under the cliffs
export const iwob = (dx, dz) => 1.7 * Math.sin(dx * 0.15 + 1.0) + 1.5 * Math.sin(dz * 0.17 + dx * 0.06 + 2.2);
export const SHORE_GLSL = /* glsl */`
float wob(vec2 p) { return 2.4 * sin(p.x * 0.021 + 1.3) + 1.9 * sin(p.y * 0.034 + p.x * 0.013 + 0.5) + 1.1 * sin(p.x * 0.053 - p.y * 0.041) - 1.2 + 15.0 * smoothstep(440.0, 480.0, p.x) * exp(-p.y * p.y / 1300.0); }
float iwob(vec2 p) { return 1.7 * sin(p.x * 0.15 + 1.0) + 1.5 * sin(p.y * 0.17 + p.x * 0.06 + 2.2); }
float shoreMain(vec2 p) { return length(vec2(max(abs(p.x) - 310.0, 0.0), p.y)) - 160.0 + wob(p) - ${WATER}.0; }
float shoreIslet(vec2 p) { vec2 q = p - vec2(${ANCHOR.islet.x}.0, ${ANCHOR.islet.z}.0); return length(q) + iwob(q) - ${ANCHOR.islet.r}.0; }
`;
const ss = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export { ss };
/** Beach coordinate: 0 at the wall, WATER at the waterline (irregular), metres in between. */
export const beachQ = (x, z) => { const e = edge(x, z); return e + wob(x, z) * ss(8, 32, e); };
const PROFILE = [[0, -0.01], [20, -0.03], [29, -0.12], [34, -0.42], [39, -0.98], [43, -1.52], [46, -2], [52, -2.9], [62, -4.4]];
export function profileY(q) { for (let i = 1; i < PROFILE.length; i++) if (q <= PROFILE[i][0]) { const [a, ya] = PROFILE[i - 1], [b, yb] = PROFILE[i]; return ya + ((yb - ya) * Math.max(0, q - a)) / (b - a); } return -4.4; }
/** Height of the sand at a ground point. */
export const beachY = (x, z) => profileY(beachQ(x, z));
/** Point on the beach at outline distance s (measured along the wall, d = 0) with beach coordinate q. */
export function beachPoint(s, q) { let e = q; const p0 = onOutline(0, s), at = (d) => [p0.x + p0.nx * d, p0.z + p0.nz * d]; for (let i = 0; i < 12; i++) { const [x, z] = at(e); e += (q - beachQ(x, z)) * 0.65; } const [x, z] = at(e); return { x, z, e, nx: p0.nx, nz: p0.nz }; }
const isletF = (r, a) => { const dx = Math.cos(a) * r, dz = -Math.sin(a) * r; return r + iwob(dx, dz) * ss(4, 18, r); };
export function isletR(f, a) { let r = f; for (let i = 0; i < 6; i++) r += f - isletF(r, a); return r; }
const IP = [[0, 1.8], [7, 1.66], [11, 1.2], [15, 0.45], [19, -0.7], [24, -2], [31, -3.3], [40, -4.6]];
export const isletProfile = (f) => { for (let i = 1; i < IP.length; i++) if (f <= IP[i][0]) { const [a, ya] = IP[i - 1], [b, yb] = IP[i]; return ya + ((yb - ya) * (f - a)) / (b - a); } return -4.6; };
export const isletY = (x, z) => { const dx = x - ANCHOR.islet.x, dz = z - ANCHOR.islet.z; return isletProfile(isletF(Math.hypot(dx, dz), Math.atan2(-dz, dx))); };

// ---- outline distances (along the wall line)
export const ARC = Math.PI * 160, PER = 1240 + 2 * ARC;
export const sSouth = (x) => x + 310, sNorth = (x) => 620 + ARC + 310 - x, sWest = 1240 + ARC * 1.5, sEast = 620 + ARC / 2;

export const mixC = (a, b, t) => { const f = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t); return (f(16) << 16) | (f(8) << 8) | f(0); };
const norm = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };

/** Smooth skin over rings of points. rows[r][c] = [x,y,z], bottom to top, columns counter-clockwise seen from above (closed).
 *  paint(r, c, p, n) → { c, ao } optional. */
export function loft(b, rows, o, paint) {
  const R = rows.length, C = rows[0].length, m = b.mOf(o), st = b.vertexCount, per = [];
  for (const q of rows) { let l = 0; for (let c = 0; c < C; c++) { const a = q[c], d = q[(c + 1) % C]; l += Math.hypot(a[0] - d[0], a[2] - d[2]); } per.push(l); }
  const U = Math.max(1, Math.round(Math.max(...per) / m)); let v = 0;
  for (let r = 0; r < R; r++) {
    if (r) { let s = 0; for (let c = 0; c < C; c++) s += Math.hypot(rows[r][c][0] - rows[r - 1][c][0], rows[r][c][1] - rows[r - 1][c][1], rows[r][c][2] - rows[r - 1][c][2]); v += s / C / m; }
    for (let c = 0; c <= C; c++) {
      const k = c % C, p = rows[r][k], a = rows[r][(k + C - 1) % C], d = rows[r][(k + 1) % C], lo = rows[Math.max(0, r - 1)][k], hi = rows[Math.min(R - 1, r + 1)][k];
      let t = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; const u = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]];
      let n = norm(t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]);
      if (Math.hypot(...t) < 1e-4) n = [0, r ? 1 : -1, 0];
      const q = paint ? { ...o, ...paint(r, c, p, n) } : o;
      b.vert(p, n, (c / C) * U, v, q);
    }
  }
  for (let r = 0; r + 1 < R; r++) for (let c = 0; c < C; c++) { const A = st + r * (C + 1) + c, B = A + C + 1; b.tri(A, A + 1, B + 1).tri(A, B + 1, B); }
}

/** Chunky boulder: an ellipsoid with soft flat cuts. 2·seg·(rings-1) triangles. Centre (x,y,z), half sizes rx ry rz. */
export function boulder(b, x, y, z, rx, ry, rz, seed, o = {}) {
  const r = rng(seed * 7 + 3), P = [], seg = o.seg || 11, rings = o.rings || 7;
  for (let i = 0; i < 12; i++) { const u = r() * 2 - 1, a = r() * 6.283, s = Math.sqrt(1 - u * u); P.push([Math.cos(a) * s, u, Math.sin(a) * s, 0.74 + r() * 0.2]); }
  P.push([0, 1, 0, 0.8]);
  const rad = (d) => { let s = 1; for (const p of P) { const k = d[0] * p[0] + d[1] * p[1] + d[2] * p[2]; if (k > 0.2) s += Math.pow(k / p[3], 14); } return Math.pow(s, -1 / 14); };
  const rows = [], half = o.half ? 0.62 : 1;
  for (let i = 0; i <= rings; i++) { const th = Math.PI * half * (1 - i / rings), q = []; for (let j = 0; j < seg; j++) { const a = ((j + (i % 2) * 0.35) / seg) * 6.2832, d = [Math.sin(th) * Math.cos(a), Math.cos(th), -Math.sin(th) * Math.sin(a)], k = rad(d); q.push([x + d[0] * k * rx, y + d[1] * k * ry, z + d[2] * k * rz]); } rows.push(q); }
  const c = o.c || 0xb79d82;
  loft(b, rows, { t: 'rock', m: o.m || 6, c }, (i, j, p, n) => ({ c: o.wet && p[1] < -1.1 ? mixC(c, 0x5d6a5c, 0.6) : o.moss && n[1] > 0.75 ? mixC(c, 0x7f9c4e, o.moss) : c, ao: 0.62 + 0.38 * ss(-0.9, 0.35, (p[1] - y) / ry) }));
  if (o.solid) { const k = 0.66, top = rows[rings][0][1]; o.solid(x - rx * 0.8, y - ry, z - rz * k, x + rx * 0.8, top - ry * 0.12, z + rz * k, 'rock'); o.solid(x - rx * 0.5, y - ry, z - rz * 0.8, x + rx * 0.5, top, z + rz * 0.8, 'rock'); }
}

/** Rock shelf: upright chunky rock with soft corners and (usually) a lush grass cap. */
export function crag(w, b, x, z, rx, rz, y0, y1, seed, o = {}) {
  const r = rng(seed * 13 + 1), K = 5 + Math.floor(r() * 3), off = r() * 6.28, P = [], C = o.seg || 18, H = y1 - y0;
  for (let i = 0; i < K; i++) P.push([off + ((i + (r() - 0.5) * 0.5) / K) * 6.2832, 0.84 + r() * 0.14]);
  const cracks = [0, 1, 2].map(() => [r() * 6.28, 0.05 + r() * 0.06]);
  const P2 = P.map(([f, h], i) => [f + 0.5 + (r() - 0.5) * 0.5, Math.min(1, h + (i % 2 ? 0.07 : -0.04))]), jit = Array.from({ length: C }, () => (r() - 0.5) * 0.07);
  const rad = (a, up) => { let s = 1; for (const [f, h] of up ? P2 : P) { const k = Math.cos(a - f); if (k > 0.2) s += Math.pow(k / h, 24); } let q = Math.pow(s, -1 / 24) + jit[Math.round((a / 6.2832) * C) % C]; for (const [f, d] of cracks) { const k = Math.cos(a - f); if (k > 0.9) q -= d * ss(0.93, 1, k); } return q; };
  const ring = (k, y, dy, up = true) => { const q = []; for (let j = 0; j < C; j++) { const a = (j / C) * 6.2832, R = rad(a, up) * k; q.push([x + Math.cos(a) * R * rx, y + (dy ? dy(a, j) : 0), z - Math.sin(a) * R * rz]); } return q; };
  const tilt = (k) => (a) => Math.sin(a * 2 + seed) * H * 0.06 * k;
  const led = 0.35 + r() * 0.25, c = o.c || 0xd6b995, lo = mixC(c, 0x7d6f66, 0.55);
  const rows = [ring(1.2, y0, null, false), ring(1.14, y0 + H * 0.16, tilt(0.3), false), ring(1.1, y0 + H * (led - 0.07), tilt(1), false), ring(1.0, y0 + H * led, tilt(1), false), ring(0.96, y0 + H * (led + 0.03), tilt(1)), ring(1.0, y0 + H * (led + 0.2), tilt(0.5)), ring(0.985, y1 - Math.min(1.1, H * 0.18)), ring(0.93, y1 - 0.3), ring(0.82, y1 - 0.02)];
  if (o.bare) rows.push(ring(0.4, y1 + 0.05), ring(0.001, y1 + 0.05));
  loft(b, rows, { t: 'rock', m: 7, c }, (i, j, p, n) => { const g = (p[1] - y0) / H; return { c: p[1] < -0.9 ? mixC(c, 0x5d6a5c, 0.6) : mixC(lo, c, ss(0, 0.8, g)), ao: (0.66 + 0.34 * ss(0, 0.5, g)) * (i === 4 ? 0.72 : 1) }; });
  if (!o.bare) {
    const lip = (a, j) => -0.35 - 0.55 * Math.abs(Math.sin(j * 2.4 + seed));
    const g = [ring(1.0, y1, lip), ring(1.05, y1 - 0.12), ring(0.97, y1 + 0.16), ring(0.6, y1 + 0.2), ring(0.001, y1 + 0.2)], G = o.grass || 0x86b152;
    loft(b, g, { t: 'grass', c: G }, (i) => ({ c: i === 0 ? mixC(G, 0x3b6b34, 0.6) : i < 3 ? mixC(G, 0xb4cf6a, 0.25) : G, ao: i === 0 ? 0.65 : 1 }));
  }
  const top = y1 + (o.bare ? 0 : 0.18);                       // three boxes that follow the rounded plan
  for (const [kx, kz] of [[0.9, 0.5], [0.72, 0.72], [0.5, 0.9]]) w.solid(x - rx * kx, y0, z - rz * kz, x + rx * kx, top, z + rz * kz, 'cliff');
  return top;
}
