// LAGOON PARK (x -165..-55, |z| <= 30): figure-of-eight lagoon, arched wooden bridge, curving stone paths, planting, kiosk, jetty.
// Also holds the small ground/paving helpers that fair.js uses.
const RECT = { x0: -165, x1: -55, z0: -30, z1: 30 };
export const GRASS = { t: 'grass', c: 0x6fae4a };
const WOOD = 0xa06a3c, WOOD_D = 0x7d4f2b, WOOD_L = 0xb9824d, STONE = 0xd8cbb0;

// ------------------------------------------------------------ helpers (shared with fair.js)
export const N3 = (v) => { const l = Math.hypot(...v) || 1; return v.map((a) => a / l); };
export const icon = (col, row) => [col / 4 + 0.01, 1 - (row + 1) / 4 + 0.01, (col + 1) / 4 - 0.01, 1 - row / 4 - 0.01];
export const soon = (row) => [0, row / 4 + 0.004, 1, (row + 1) / 4 - 0.004];
/** Closed smooth curve through points, resampled evenly: [{x,z,nx,nz}] with outward normals. */
export function curve(P, n) {
  const raw = [], K = P.length, at = (i) => P[(i + K) % K];
  for (let i = 0; i < K; i++) for (let s = 0; s < 12; s++) {
    const t = s / 12, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    raw.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)));
  }
  const pts = resample([...raw, raw[0]], n).slice(0, n); let A = 0;
  pts.forEach((p, i) => { const q = pts[(i + 1) % n]; A += p[0] * q[1] - q[0] * p[1]; });
  const s = A > 0 ? 1 : -1;
  return pts.map((p, i) => { const a = pts[(i + n - 2) % n], b = pts[(i + 2) % n], d = N3([b[0] - a[0], b[1] - a[1]]); return { x: p[0], z: p[1], nx: d[1] * s, nz: -d[0] * s }; });
}
/** n equal pieces along an open polyline of [x,z]. */
export function resample(pts, n) {
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const out = []; let k = 0;
  for (let i = 0; i <= n; i++) { const d = (L[L.length - 1] * i) / n; while (k < L.length - 2 && L[k + 1] < d) k++; const t = (d - L[k]) / (L[k + 1] - L[k] || 1); out.push([pts[k][0] + (pts[k + 1][0] - pts[k][0]) * t, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * t]); }
  return out;
}
export function offset(C, d, smooth = 2) {
  let o = C.map((p, i) => { const w = typeof d === 'function' ? d(i, p) : d; return [p.x + p.nx * w, p.z + p.nz * w]; });
  for (let s = 0; s < smooth; s++) o = o.map((p, i) => { const a = o[(i + o.length - 1) % o.length], b = o[(i + 1) % o.length]; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]; });
  return o;
}
/** Ground ribbon between two closed rows of [x,z], each with its own height and paint. uv by metres so it continues poly(). */
export function ribbon(b, A, B, ya, yb, oa, ob = oa, closed = true) {
  const n = A.length, st = b.vertexCount, m = b.mOf(oa);
  for (let i = 0; i < n; i++) {
    const a = A[i], c = B[i], f = N3([c[0] - a[0], yb - ya, c[1] - a[1]]), h = Math.hypot(f[0], f[2]) || 1, nn = [(-f[1] * f[0]) / h, h, (-f[1] * f[2]) / h];
    b.vert([a[0], ya, a[1]], nn, a[0] / m, -a[1] / m, oa); b.vert([c[0], yb, c[1]], nn, c[0] / m, -c[1] / m, ob);
  }
  const p = A[0], q = A[1], r = B[0], up = (q[1] - p[1]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[1] - p[1]) > 0;
  for (let i = 0; i < (closed ? n : n - 1); i++) { const a = st + i * 2, d = st + ((i + 1) % n) * 2; if (up) b.tri(a, d, d + 1).tri(a, d + 1, a + 1); else b.tri(a, d + 1, d).tri(a, a + 1, d + 1); }
}
/** Row of separate edge stones along a polyline of [x,z]. */
export function edgeStones(w, pts, r, o = {}) {
  const W = o.w || 0.34, H = o.h || 0.09, step = o.step || 1.6; let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const P = resample(pts, Math.max(1, Math.round(L / step))), cols = o.cols || [0xd6cab2, 0xc6b99f, 0xe0d5bf, 0xcdbfa6], y0 = o.y || 0;
  for (let i = 0; i + 1 < P.length; i++) {
    const a = P[i], c = P[i + 1], d = N3([c[0] - a[0], c[1] - a[1]]), n = [-d[1], d[0]], g = 0.03, k = { c: cols[Math.floor(r() * cols.length)], t: 'plaster' }, h = H * (0.85 + r() * 0.3), q = 0.7;
    const p = (e, s, y) => [e[0] + d[0] * (e === a ? g : -g) + (n[0] * s * W) / 2, y0 + y, e[1] + d[1] * (e === a ? g : -g) + (n[1] * s * W) / 2], b = w.near(a[0], a[1]);
    b.quad(p(a, 1, 0), p(c, 1, 0), p(c, q, h), p(a, q, h), { ...k, ao0: 0.7 }); b.quad(p(a, q, h), p(c, q, h), p(c, -q, h), p(a, -q, h), k); b.quad(p(c, -1, 0), p(a, -1, 0), p(a, -q, h), p(c, -q, h), { ...k, ao0: 0.7 });
  }
}
/** Lawn between a closed path edge O and a rectangle, cut by four straight entrances (half widths [w, n, e, s]; nx, sx = x of the north and south ones).
 *  Returns the four lawn/path border lines (for edge stones). */
export function lawns(w, O, R, half, nx, sx, path, grass = GRASS) {
  const n = O.length, cx = (R.x0 + R.x1) / 2, lines = [];
  const E = [
    { side: (p) => p[0] < cx, lat: (p) => p[1], mk: (l, o) => [o, l], end: R.x0, out: (p) => p[0] }, { side: (p) => p[1] < 0, lat: (p) => p[0] - nx, mk: (l, o) => [nx + l, o], end: R.z0, out: (p) => p[1] },
    { side: (p) => p[0] > cx, lat: (p) => p[1], mk: (l, o) => [o, l], end: R.x1, out: (p) => p[0] }, { side: (p) => p[1] > 0, lat: (p) => p[0] - sx, mk: (l, o) => [sx + l, o], end: R.z1, out: (p) => p[1] }];
  const cut = E.map((e, k) => {        // for each side of the entrance: nearest point on O, then a flared curve out to the edge
    const g = (sg) => {
      let best = -1, bd = 1e9; O.forEach((p, i) => { if (!e.side(p)) return; const l = e.lat(p) * sg, d = Math.abs(l - (half[k] + 1.9)); if (d < bd && Math.abs(e.out(p) - e.end) < 26) { bd = d; best = i; } });
      const P = O[best], o0 = e.out(P), dir = Math.sign(e.end - o0), S = e.mk(sg * half[k], o0 + dir * 2.6), C = e.mk(sg * half[k], o0 + dir * 0.2), f = [];
      for (let s = 1; s <= 5; s++) { const t = s / 5; f.push([0, 1].map((q) => (1 - t) ** 2 * P[q] + 2 * t * (1 - t) * C[q] + t * t * S[q])); }
      f.push(e.mk(sg * half[k], e.end)); return { i: best, f };
    };
    return { m: g(-1), p: g(1) };
  });
  let s = 1; if (((cut[1].m.i - cut[0].m.i + n) % n) > n / 2) s = -1;      // direction along O that goes west, north, east, south
  const walk = (a, b) => { const o = []; for (let i = a; ; i = (i + s + n) % n) { o.push(O[i]); if (i === b) return o; } };
  const Q = [[cut[0].m, cut[1].m, [R.x0, R.z0]], [cut[1].p, cut[2].m, [R.x1, R.z0]], [cut[2].p, cut[3].p, [R.x1, R.z1]], [cut[3].m, cut[0].p, [R.x0, R.z1]]];
  for (const [a, b, corner] of Q) { const line = [...a.f.slice().reverse(), ...walk(a.i, b.i), ...b.f]; w.base(corner[0] * 0.7 + cx * 0.3, 0).poly([...line, corner], 0, grass); lines.push(line); }
  for (const [a, b] of [[cut[0].p, cut[0].m], [cut[1].m, cut[1].p], [cut[2].m, cut[2].p], [cut[3].p, cut[3].m]]) { const m = walk(a.i, b.i); w.base(m[0][0], 0).poly([...a.f.slice().reverse(), ...m, ...b.f], 0, path); }
  return lines;
}
/** Low clipped hedge with stone posts along X. */
export function hedge(w, x0, x1, z, r) {
  const n = Math.max(1, Math.round((x1 - x0) / 7)), s = (x1 - x0) / n;
  for (let i = 0; i < n; i++) { const x = x0 + s * (i + 0.5), h = 0.78 + r() * 0.12; w.base(x, z).box(x, 0, z, s - 0.5, h, 0.85, { t: 'leaf', c: [0x5d9c40, 0x68a748, 0x548f3c][Math.floor(r() * 3)], bevel: 0.2, ao0: 0.55, no: 'b' }); }
  for (let i = 0; i <= n; i++) { const x = x0 + s * i; w.base(x, z).box(x, 0, z, 0.62, 1, 0.95, { t: 'stone', c: STONE, ao0: 0.7, no: 'b' }); w.near(x, z).box(x, 1, z, 0.8, 0.16, 1.1, { t: 'stone', c: 0xe4d8c0, bevel: 0.06 }); }
  w.solid(x0 - 0.3, 0, z - 0.42, x1 + 0.3, 0.84, z + 0.42, 'hedge');
}
/** Sagging cord with cloth flags (or o.bulbs = glowing bulbs) between two points. */
export function bunting(w, a, b, o = {}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = o.n || Math.max(4, Math.round(L / (o.gap || 0.85))), sag = o.sag || L * 0.07, cs = o.cols || [0xd9583f, 0xf0bf4c, 0x4fb0a0, 0xf3e6cc, 0x5fa3cf, 0xe08aa0], nr = w.near((a[0] + b[0]) / 2, (a[2] + b[2]) / 2);
  const P = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t], d = N3([b[0] - a[0], 0, b[2] - a[2]]), N = [d[2], 0, -d[0]];
  const c = []; for (let i = 0; i <= 8; i++) c.push(P(i / 8)); nr.tube(c, 0.022, { c: 0x6b5540, seg: 3, shadow: false });
  for (let i = 0; i < n; i++) {
    const p = P((i + 0.5) / n), k = 0.24;
    if (o.bulbs) { nr.blob(p[0], p[1] - 0.1, p[2], 0.085, 0.11, 0.085, { c: 0xffdf95, glow: 1, seg: 5, rings: 3, shadow: false }); continue; }
    const V = [[p[0] - d[0] * k, p[1], p[2] - d[2] * k], [p[0] + d[0] * k, p[1], p[2] + d[2] * k], [p[0], p[1] - 0.48, p[2]]], q = { c: cs[i % cs.length], shadow: false };
    for (const s of [1, -1]) { const v = V.map((e, j) => nr.vert(e, N.map((x) => x * s), j * 0.1, 0, j === 2 ? { ...q, sway: 0.35 } : q)); if (s > 0) nr.tri(v[0], v[1], v[2]); else nr.tri(v[0], v[2], v[1]); }
  }
}

// ------------------------------------------------------------ the plan
const X = (x) => -110 + (x + 111) * 0.88, hump = (x, d, k) => Math.max(0, 1 - Math.abs(x - d) / k), NP = 110;
const SHORE = curve([[-157, 2], [-153, -7], [-144, -11.6], [-133, -12.2], [-122, -8.6], [-111, -4.7], [-101, -7.6], [-92, -12.6], [-80, -13.2], [-70, -9], [-65.5, -1], [-69, 7], [-78, 10.6], [-89, 10.2], [-100, 6.7], [-110.5, 4.5], [-121, 7.8], [-131, 12.6], [-143, 13], [-153, 9.4]].map(([x, z]) => [X(x), z]), NP);
const bulge = (p) => 1.5 * hump(p.x, -125, 9) + 1.5 * hump(p.x, -93, 9) - 0.3 * hump(p.x, -110, 5);
const PATH_IN = offset(SHORE, (i, p) => 3.9 + bulge(p), 3), PATH_OUT = offset(SHORE, (i, p) => 7.5 + bulge(p), 3);
/** Point d metres outside the shore nearest to (x, z). */
const bank = (x, z, d) => { let b = SHORE[0], bd = 1e9; for (const p of SHORE) { const q = Math.hypot(p.x - x, p.z - z); if (q < bd) { bd = q; b = p; } } return [b.x + b.nx * d, b.z + b.nz * d]; };
const BR = { x: -110, half: 8.5, w: 3.4, rise: 1.75 };
const deckY = (z) => 0.06 + BR.rise * Math.max(0, 1 - (z / BR.half) ** 2) ** 1.1;

// ------------------------------------------------------------ models
const SINK = new Proxy({}, { get: (t, k, r) => () => r });      // swallows the big shapes when only the details are wanted
function snackStand(b, nr) {      // 3.4 x 2.6 m, open counter to +Z; pure white = cart colour and awning stripe
  const P = { t: 'wood', c: 0xffffff }, T = { c: 0xf2e6cc, t: 'plaster' };
  b.box(0, 0.12, 0, 3.4, 1.0, 2.4, { ...P, bevel: 0.07, ao0: 0.7, no: 'b' }); b.box(0, 0, 0, 3.1, 0.14, 2.1, { c: 0x5b4632, no: 'tb' });
  b.box(0, 1.12, 0.08, 3.7, 0.1, 2.72, { t: 'wood', c: 0xc9935a }); b.box(0, 1.22, -1.1, 3.4, 1.5, 0.16, { ...P, no: 'tb' });
  for (const s of [-1, 1]) { b.box(s * 1.6, 1.22, 1.1, 0.16, 1.5, 0.16, { ...T, no: 'tb' }); b.box(s * 1.62, 1.22, -0.55, 0.14, 1.5, 1.1, { ...P, no: 'tb' }); }
  b.box(0, 2.7, 0, 3.8, 0.2, 2.8, { c: 0xe6c27a, bevel: 0.06 }); b.box(0, 2.9, 0, 3.3, 0.34, 2.3, { t: 'plaster', c: 0xffffff, bevel: 0.12, no: 'b' });
  const aw = { t: 'stripe', c: 0xffffff, m: 0.5 };
  b.quad([-1.95, 2.12, 2.25], [1.95, 2.12, 2.25], [1.95, 2.72, 1.38], [-1.95, 2.72, 1.38], aw); b.quad([-1.95, 1.9, 2.26], [1.95, 1.9, 2.26], [1.95, 2.12, 2.25], [-1.95, 2.12, 2.25], aw);
  b.quad([1.95, 2.1, 2.24], [-1.95, 2.1, 2.24], [-1.95, 2.69, 1.38], [1.95, 2.69, 1.38], { ...aw, ao: 0.6 });
  b.box(0, 3.02, 1.46, 3.3, 0.82, 0.12, { c: 0x8a5a34, bevel: 0.05 }); b.quad([-1.56, 3.06, 1.53], [1.56, 3.06, 1.53], [1.56, 3.8, 1.53], [-1.56, 3.8, 1.53], { t: 'soon', uv: soon(3), glow: 0.15 });
  if (!nr) return;
  nr.box(0, 1.24, -0.95, 3.0, 1.3, 0.1, { c: 0x6d4a33, no: 'b' }); nr.box(0, 1.8, -0.75, 2.9, 0.07, 0.4, { c: 0xc9935a }); nr.quad([-1.1, 0.28, 1.24], [1.1, 0.28, 1.24], [1.1, 0.98, 1.24], [-1.1, 0.98, 1.24], { c: 0xf2e6cc, t: 'plaster' });
  [[0, 0], [1, 0], [3, 0]].forEach(([u, v], i) => nr.quad([-1 + i * 0.7, 0.33, 1.265], [-0.4 + i * 0.7, 0.33, 1.265], [-0.4 + i * 0.7, 0.93, 1.265], [-1 + i * 0.7, 0.93, 1.265], { t: 'icons', uv: icon(u, v) }));
  const cs = [0xe0684f, 0xf0bf4c, 0x62b59f, 0xf3e2c4, 0xd98a9c]; for (let i = 0; i < 7; i++) nr.cyl(-1.2 + i * 0.4, 1.87, -0.72, 0.1, 0.12, 0.3, { c: cs[i % 5], seg: 6 });
  for (let i = 0; i < 4; i++) { nr.cyl(-1.2 + i * 0.36, 1.22, 0.95, 0.05, 0.12, 0.2, { c: 0xd9a25c, seg: 6, cap: '' }); nr.blob(-1.2 + i * 0.36, 1.47, 0.95, 0.13, 0.13, 0.13, { c: cs[(i + 2) % 5], seg: 6, rings: 4 }); }
  nr.box(0.9, 1.22, 0.8, 0.7, 0.4, 0.5, { c: 0x7fb7ad, bevel: 0.06 });
  for (let i = 0; i < 9; i++) nr.blob(-1.8 + i * 0.45, 2.78, 1.47, 0.07, 0.07, 0.07, { c: 0xffe2a0, glow: 1, seg: 5, rings: 3 });
}
function picnicTable(b) {
  for (const z of [-0.95, 0, 0.95]) b.box(0, z ? 0.42 : 0.74, z, 2.1, 0.09, z ? 0.36 : 0.86, { t: 'wood', c: WOOD_L });
  for (const x of [-0.75, 0.75]) { b.bar([x, 0, -0.95], [x, 0.74, -0.2], 0.12, { c: WOOD_D, ends: false }); b.bar([x, 0, 0.95], [x, 0.74, 0.2], 0.12, { c: WOOD_D, ends: false }); b.bar([x, 0.36, -1.1], [x, 0.36, 1.1], 0.1, { c: WOOD_D }); }
  b.cyl(-0.3, 0.83, 0.1, 0.24, 0.18, 0.06, { c: 0xe0684f, seg: 8 }); b.blob(0.35, 0.92, -0.05, 0.13, 0.12, 0.13, { c: 0xf0a63c, seg: 6, rings: 4 }); b.blob(0.56, 0.91, 0.1, 0.11, 0.11, 0.11, { c: 0x9bbf4e, seg: 6, rings: 4 });
}
function rowBoat(b) {      // 3.6 m, bow to +Z, waterline y = 0
  const S = [[-1.7, 0.5, 0.42, 0.02], [-0.9, 0.72, 0.36, 0.02], [0, 0.78, 0.34, 0.02], [0.9, 0.6, 0.4, 0.02], [1.6, 0.24, 0.55, 0.12], [1.95, 0.03, 0.68, 0.4]], o = { t: 'wood', c: 0xffffff, ao0: 0.8 }, inn = { t: 'wood', c: 0xc08a54, ao: 0.85 };
  for (let k = 0; k + 1 < S.length; k++) for (const s of [1, -1]) {
    const a = S[k], c = S[k + 1], P = (q, f, y) => [s * q[1] * f, y, q[0]], F = (p0, p1, p2, p3, e) => (s > 0 ? b.quad(p0, p1, p2, p3, e) : b.quad(p1, p0, p3, p2, e));
    F(P(c, 0.6, c[3] - 0.22), P(a, 0.6, a[3] - 0.22), P(a, 1, a[2]), P(c, 1, c[2]), o); F(P(a, 0.6, a[3]), P(c, 0.6, c[3]), P(c, 0.9, c[2]), P(a, 0.9, a[2]), inn);
    F(P(a, 0.88, a[2] + 0.02), P(c, 0.88, c[2] + 0.02), P(c, 1.07, c[2] + 0.02), P(a, 1.07, a[2] + 0.02), { c: 0xf0e2c4 }); F(P(a, 0, a[3]), P(c, 0, c[3]), P(c, 0.6, c[3]), P(a, 0.6, a[3]), inn);
  }
  b.box(0, -0.2, -1.72, 1.0, 0.64, 0.08, o); for (const z of [-1.0, 0.25]) b.box(0, 0.22, z, 1.3, 0.07, 0.34, { t: 'wood', c: 0xd9a566 });
  b.bar([0.5, 0.4, 0.4], [1.2, 0.06, -1.3], 0.07, { c: WOOD_L }); b.bar([-0.35, 0.36, 0.7], [-0.3, 0.34, -1.2], 0.07, { c: WOOD_L }); b.box(-0.3, 0.32, -1.35, 0.2, 0.05, 0.5, { c: WOOD_L });
}
function duck(b, x, z, ry, s, c) {
  b.push().move(x, 0, z).rotY(ry).scale(s); b.blob(0, 0.12, 0, 0.2, 0.17, 0.3, { c, seg: 8, rings: 5, ao0: 0.7 }); b.blob(0, 0.2, -0.28, 0.08, 0.08, 0.14, { c, seg: 5, rings: 3 }); b.blob(0, 0.42, 0.2, 0.13, 0.13, 0.14, { c, seg: 7, rings: 5 });
  b.box(0, 0.37, 0.36, 0.11, 0.05, 0.14, { c: 0xeb9a3a }); for (const q of [-1, 1]) b.box(q * 0.1, 0.44, 0.28, 0.04, 0.05, 0.04, { c: 0x2c2a2c }); b.pop();
}
export function prefabs(w) {
  w.prefab('snack_stand', { base: (b) => snackStand(b), near: (b) => snackStand(SINK, b), solids: [[-1.7, 0, -1.2, 1.7, 1.22, 1.2], [-1.7, 1.22, -1.2, 1.7, 2.7, -1.0], [-1.9, 2.7, -1.4, 1.9, 3.24, 1.4], [-1.65, 3.24, 1.38, 1.65, 3.84, 1.55]] });
  w.prefab('picnic_table', { near: picnicTable, solids: [[-1.05, 0, -0.43, 1.05, 0.83, 0.43], [-1.05, 0, -1.13, 1.05, 0.5, -0.77], [-1.05, 0, 0.77, 1.05, 0.5, 1.13]] });
  w.prefab('rowboat', { near: rowBoat, solids: [[-0.75, -0.2, -1.75, 0.75, 0.3, 1.5]] });
}

// ------------------------------------------------------------ bridge
function bridge(w) {
  const { x, half: H, w: W } = BR, b = w.base(x, 0), nr = w.near(x, 0), n = 14, Z = (i) => -H + (2 * H * i) / n, q = W / 2 - 0.1;
  for (let i = 0; i < n; i++) {      // deck under the planks, and the underside
    const a = Z(i), c = Z(i + 1), ya = deckY(a), yc = deckY(c);
    b.quad([x - q, ya - 0.07, a], [x - q, yc - 0.07, c], [x + q, yc - 0.07, c], [x + q, ya - 0.07, a], { t: 'wood', c: 0x9a6a40 });
    b.quad([x - q, yc - 0.32, c], [x - q, ya - 0.32, a], [x + q, ya - 0.32, a], [x + q, yc - 0.32, c], { t: 'wood', c: WOOD_D, ao: 0.6 });
  }
  const along = (dy, k, ww, hh, c) => { for (let i = 0; i < n; i++) b.bar([x + k, deckY(Z(i)) + dy, Z(i)], [x + k, deckY(Z(i + 1)) + dy, Z(i + 1)], ww, { h: hh, t: 'wood', c, ends: i === 0 || i === n - 1 }); };
  for (const s of [-1, 1]) {      // side beams of two stacked boards, three rails, posts with caps, piers
    along(-0.1, (s * W) / 2, 0.2, 0.3, WOOD); along(-0.42, s * (W / 2 - 0.05), 0.2, 0.3, WOOD_D);
    along(1.14, s * (W / 2 - 0.04), 0.26, 0.13, WOOD_L); along(0.8, s * (W / 2 - 0.04), 0.1, 0.16, WOOD); along(0.45, s * (W / 2 - 0.04), 0.1, 0.16, WOOD);
    for (let i = 0; i <= 8; i++) {
      const z = -H + 0.12 + ((2 * H - 0.24) * i) / 8, y = deckY(z), end = i === 0 || i === 8, t = end ? 0.36 : 0.22, px = x + s * (W / 2 - 0.02), y0 = end ? 0 : y - 0.5, y1 = y + (end ? 1.42 : 1.16);
      b.box(px, y0, z, t, y1 - y0, t, { t: 'wood', c: end ? WOOD_D : 0x8f5c34, no: 'b' });
      nr.box(px, y1, z, t + 0.12, 0.12, t + 0.12, { t: 'wood', c: WOOD_L, bevel: 0.04 }); if (end) nr.blob(px, y1 + 0.22, z, 0.16, 0.14, 0.16, { c: 0xe6c27a, seg: 7, rings: 5 });
    }
    for (const z of [-3.6, 3.6]) b.cyl(x + s * (W / 2 - 0.35), -0.4, z, 0.22, 0.19, deckY(z) + 0.1, { t: 'bark', c: 0x9a6b43, seg: 7, cap: '' });
  }
  for (const z of [-3.6, 3.6]) b.box(x, deckY(z) - 0.78, z, W + 0.5, 0.26, 0.3, { t: 'wood', c: WOOD_D });
  const m = 40, r = w.L.rng(41), cs = [0xb88350, 0xab7544, 0xc2905c, 0xa36f40, 0xb57c48];
  for (let i = 0; i < m; i++) { const z = -H + ((i + 0.5) * 2 * H) / m, sl = Math.atan((deckY(z + 0.1) - deckY(z - 0.1)) / 0.2); nr.push().move(x + (r() - 0.5) * 0.04, deckY(z), z).rotX(-sl); nr.box(0, -0.07, 0, W - 0.16 + r() * 0.08, 0.07 + r() * 0.015, (2 * H) / m - 0.035, { t: 'wood', m: 2.6, c: cs[Math.floor(r() * 5)], no: 'b' }); nr.pop(); }
  // walkable: steps under 0.35 m, and the railings
  const st = 24; for (let i = 0; i < st; i++) { const a = -H + (2 * H * i) / st, c = a + (2 * H) / st, y = Math.max(0.06, deckY((a + c) / 2)); w.solid(x - W / 2, Math.max(0, y - 0.5), a, x + W / 2, y, c, 'bridge'); }
  for (let i = 0; i < 12; i++) { const a = -H + (2 * H * i) / 12, c = a + (2 * H) / 12, y = deckY((a + c) / 2); for (const s of [-1, 1]) w.solid(x + s * (W / 2 - 0.15), y, a, x + s * (W / 2 + 0.1), y + 1.2, c, 'bridge'); }
  for (const s of [-1, 1]) for (const z of [-3.6, 3.6]) { const px = x + s * (W / 2 - 0.35); w.solid(px - 0.2, 0, z - 0.2, px + 0.2, deckY(z) - 0.5, z + 0.2, 'bridge'); }
}
function jetty(w, x, z0, z1) {      // runs along Z over the water
  const n = Math.round((z1 - z0) / 0.36), r = w.L.rng(8), nr = w.near(x, z0); w.base(x, z0).box(x, 0.1, (z0 + z1) / 2, 1.9, 0.11, z1 - z0, { t: 'wood', c: WOOD_D });
  for (let i = 0; i < n; i++) nr.box(x + (r() - 0.5) * 0.06, 0.22, z0 + (i + 0.5) * 0.36, 2.1, 0.07, 0.32, { t: 'wood', c: [0xb58350, 0xa87242, 0xbe8d5a][i % 3], no: 'b' });
  for (const s of [-1, 1]) for (const z of [z0 + 0.3, (z0 + z1) / 2, z1 - 0.3]) { w.base(x, z0).cyl(x + s * 1.02, -0.4, z, 0.15, 0.13, 1.35, { t: 'bark', c: 0xa5774d, seg: 7, top: { t: 'wood', c: 0xd2a671 } }); nr.cyl(x + s * 1.02, 0.6, z, 0.165, 0.165, 0.16, { t: 'rope', c: 0xe0c898, seg: 7, cap: '' }); }
  w.solid(x - 1.05, 0, z0, x + 1.05, 0.29, z1, 'jetty');
}

// ------------------------------------------------------------ water (one draw call)
function water(w) {
  const rows = [0.25, -0.55, -1.5, -3].map((d) => offset(SHORE, d, 1)), pos = [], dep = [], idx = [], n = SHORE.length;
  rows.forEach((r, k) => r.forEach((p) => { pos.push(p[0], -0.12, p[1]); dep.push([0, 0.8, 1.75, 3.2][k]); }));
  for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + ((i + 1) % n); idx.push(a, b, b + n, a, b + n, a + n); }
  w.custom((THREE, group, view) => {
    for (const t of THREE.ShapeUtils.triangulateShape(rows[3].map((p) => new THREE.Vector2(p[0], p[1])), [])) idx.push(...t.map((i) => i + 3 * n));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('dep', new THREE.Float32BufferAttribute(dep, 1)); g.setIndex(idx); g.computeBoundingSphere();
    const u = view.material.uniforms, m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide,
      uniforms: { time: u.time, shadeMap: u.shadeMap, shadeOn: u.shadeOn, sunDir: u.sunDir, fogColor: u.fogColor, fogRange: u.fogRange },
      vertexShader: 'in float dep; out float vD; out vec3 vP; void main(){ vD = dep; vec4 q = modelMatrix * vec4(position, 1.0); vP = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
      fragmentShader: `uniform float time; in float vD; in vec3 vP; layout(location = 0) out vec4 outColor; ${view.lightGLSL}
        float wob(vec2 p) { return sin(p.x * 1.1 + sin(p.y * 0.9 + time * 0.35) * 1.4 + time * 0.4) * sin(p.y * 1.3 + sin(p.x * 0.7 - time * 0.3) * 1.3); }
        void main() {
          vec2 p = vP.xz; float dist = distance(vP, cameraPosition), fine = 1.0 - smoothstep(25.0, 90.0, dist);
          float a = wob(p * 0.28), b = wob(p.yx * 0.62 + 7.0), c = wob(p * 1.5 + a), d = vD + a * 0.22 + b * 0.12;
          vec3 col = mix(vec3(0.50, 0.66, 0.50), vec3(0.11, 0.56, 0.60), smoothstep(0.1, 0.95, d));      // sandy shallows, turquoise, teal
          col = mix(col, vec3(0.022, 0.37, 0.47), smoothstep(0.7, 2.2, d)); col = mix(col, vec3(0.012, 0.25, 0.37), smoothstep(2.0, 3.4, d + a * 0.7) * 0.75);
          float ln = smoothstep(0.10, 0.0, abs(b + c * 0.25 - 0.12)) * smoothstep(-0.2, 0.6, a); col += vec3(0.05, 0.10, 0.10) * ln * (0.25 + 0.75 * fine);      // painted soft light strokes
          float br = wob(vec2(p.x * 0.5, p.y * 1.6) + 3.0); col *= 1.0 + 0.10 * smoothstep(0.1, 0.9, br) - 0.07 * smoothstep(0.1, 0.9, -br);
          vec2 q = p - vec2(-86.0, 1.5); float r = length(q); col += vec3(0.16, 0.2, 0.2) * smoothstep(0.75, 1.0, sin(r * 4.2 - time * 2.2)) * smoothstep(4.2, 0.6, r);      // rings round the little spring
          vec3 V = (cameraPosition - vP) / dist, N = normalize(vec3(-(b * 0.10 + c * 0.07) * 1.1, 1.0, (a * 0.06 - c * 0.08) * 1.1));      // sky on the water and sun glitter
          col = mix(col, vec3(0.42, 0.72, 0.84), pow(1.0 - max(dot(N, V), 0.0), 4.0) * 0.45); col += vec3(1.0, 0.94, 0.76) * smoothstep(0.3, 0.8, pow(max(dot(reflect(-V, N), sunDir), 0.0), 120.0)) * 0.6 * fine;
          float foam = 1.0 - smoothstep(0.05, 0.14, abs(vD - 0.36 - 0.13 * sin(p.x * 1.9 + time * 0.8) * sin(p.y * 2.1 - time * 0.6))); col = mix(col, vec3(0.80, 0.93, 0.88), foam * 0.55);
          vec2 sh = sunShade(vP, vec3(0.0, 1.0, 0.0)); col *= mix(vec3(0.62, 0.72, 0.82), vec3(1.16, 1.12, 1.04), sh.x) * mix(0.8, 1.0, sh.y);
          outColor = linearToOutputTexel(vec4(islandFog(col, dist), 1.0));
        }` });
    const mesh = new THREE.Mesh(g, m); mesh.name = 'lagoon water'; group.add(mesh);
  });
}

export function build(w) {
  const r = w.L.rng(606), C = { t: 'cobble', c: 0xe2d6bf }, ring = (A, B, ya, yb, oa, ob) => ribbon(w.base(-110, 0), A, B, ya, yb, oa, ob);
  // ---- ground
  const lip = (i) => 1.45 + 0.45 * Math.sin(i * 0.7) + 0.35 * Math.sin(i * 0.31 + 1), s0 = offset(SHORE, -0.7, 1), s1 = offset(SHORE, 0.45, 1), s2 = offset(SHORE, lip, 1), s3 = offset(SHORE, (i) => lip(i) + 0.3, 1);
  const wet = { t: 'sand', c: 0xb8935f }, damp = { t: 'sand', c: 0xcaa56e }, dry = { t: 'sand', c: 0xe2c08a };
  ring(s0, s1, -0.34, -0.05, wet, damp); ring(s1, s2, -0.05, 0, damp, dry); ring(s2, s3, 0, 0.09, { ...GRASS, c: 0x55903a, ao: 0.8 }, GRASS); ring(s3, PATH_IN, 0.09, 0, GRASS); ring(PATH_IN, PATH_OUT, 0, 0, C);
  for (const l of lawns(w, PATH_OUT, RECT, [2, 1.7, 2, 1.7], BR.x, BR.x, C)) edgeStones(w, l, r);
  { let run = []; const k0 = PATH_IN.findIndex((p) => Math.abs(p[0] - BR.x) < 2 && p[1] < 0); for (let i = 1; i <= NP; i++) { const p = PATH_IN[(k0 + i) % NP]; if (Math.abs(p[0] - BR.x) < 2) { if (run.length > 1) edgeStones(w, run, r); run = []; } else run.push(p); } if (run.length > 1) edgeStones(w, run, r); }
  water(w); bridge(w);
  // ---- hedges along both avenues, open at the cross paths
  for (const z of [-29.3, 29.3]) { hedge(w, -163.5, -133, z, r); hedge(w, -129, -113, z, r); hedge(w, -107, -89, z, r); hedge(w, -85, -56.5, z, r); }
  // ---- trees: round the outside, the middle stays open towards the Giant Tower
  const T = [['tree_a', -157, -20, 1.1], ['tree_b', -145, -25.5, 1], ['tree_a', -131, -25, 1.1], ['tree_b', -121, -19.5, 1.2], ['tree_a', -99, -20.5, 1.2], ['tree_blossom', -90, -25.5, 1], ['tree_b', -78, -25.2, 1.05], ['tree_a', -62, -21, 1.1],
    ['tree_b', -158, 20, 1.1], ['tree_a', -147, 25.6, 1], ['tree_blossom', -134, 25.4, 1], ['tree_a', -121, 19.5, 1.2], ['tree_b', -88, 24.6, 1.1], ['tree_a', -75, 24.8, 1], ['tree_b', -61.5, 19.5, 1.1]];
  for (const [n, x, z, s] of T) { w.put(n, x, 0, z, r() * 6.28, s); if (r() < 0.8) w.put('bush', x + 2.2, 0, z + (z > 0 ? 1.2 : -1.2), r() * 6, 0.8 + r() * 0.3); if (r() < 0.6) w.put('fern', x - 1.5, 0, z - 1, r() * 6, 1); }
  for (const [x, z] of [[-126, -12], [-95, 12], [-143, 14]]) { const p = bank(x, z, 3.1); w.put('willow', p[0], 0, p[1], r() * 6, 0.85); }
  for (const [n, x, z] of [['palm_small', -163, -9], ['palm_small', -57.5, 9.5], ['banana_plant', -104, -26.5], ['banana_plant', -116, 26.5], ['tree_small', -114.8, -25], ['tree_small', -104.5, 26], ['banana_plant', -69, -26.5]]) w.put(n, x, 0, z, r() * 6, 1);
  // ---- banks: rocks, reeds, lily pads, flowers
  for (const [n, x, z, d, s] of [['rock_a', -116.5, -6.5, 0.5, 0.9], ['rock_b', -118.5, -7.4, 0.7, 0.7], ['rock_b', -103, 5.6, 0.5, 0.8], ['rock_small', -104.8, 5, 0.3, 1], ['rock_a', -72, 5.8, -0.2, 0.8], ['rock_small', -73.5, 7.5, 0.3, 1.1], ['rock_b', -149, 6, 0.1, 0.7], ['rock_small', -147, 9, -0.6, 1], ['rock_small', -83, -13, 0.2, 1.2]]) { const p = bank(x, z, d); w.put(n, p[0], -0.1, p[1], r() * 6, s); }
  for (const [x, z] of [[-149, -5], [-147.5, -7], [-128, 11.5], [-77, -13], [-79, -13.2], [-71, 3], [-100, -8], [-91, 10], [-139, -12]]) { const p = bank(x, z, -0.35); w.put('reeds', p[0], -0.12, p[1], r() * 6, 0.85 + r() * 0.35); }
  for (const [x, z, s] of [[-142, -6, 1.1], [-138.5, -8, 0.8], [-124, 5, 1], [-134, 4.5, 1.1], [-78, -8, 1.2], [-81.5, -9.6, 0.9], [-76, 6, 1], [-96, -6, 0.9], [-93, 6, 0.8], [-145, 2, 0.9]]) w.put('lily', x, -0.105, z, r() * 6, s);
  for (const [x, z] of [[-150.5, 0], [-136, -13], [-131, 12.4], [-101, 6.5], [-85, 10.5], [-70, -5], [-91, -12.5]]) { const p = bank(x, z, 2.9); w.put(r() < 0.6 ? 'bush_flower' : 'bush', p[0], 0, p[1], r() * 6, 0.7 + r() * 0.2); }
  for (const [x, z, a] of [[-116.6, -18.6, 1.57], [-103.4, -18.6, 1.57], [-116.6, 18.6, 1.57], [-162.4, -4.4, 1.57], [-162.4, 4.4, 1.57], [-57.6, -4.4, 1.57], [-57.6, 4.6, 1.57], [-138, -22.6, 0], [-82, 22, 0]]) w.put('flowerbed', x, 0, z, a, 1);
  for (let i = 0; i < 26; i++) { const x = -163 + r() * 106, s = r() < 0.5 ? -1 : 1; if (Math.abs(x - BR.x) < 4 || Math.abs(x + 131) < 2.5 || Math.abs(x + 87) < 2.5) continue; w.put(r() < 0.5 ? 'bush' : r() < 0.5 ? 'bush_flower' : 'fern', x, 0, s * (27 + r()), r() * 6, 0.6 + r() * 0.4); }
  // ---- lamps, benches, bins beside the path (they look at the water)
  const side = (k, d) => { const p = PATH_OUT[k], q = PATH_IN[k], n = N3([p[0] - q[0], p[1] - q[1]]); return [p[0] + n[0] * d, p[1] + n[1] * d, Math.atan2(-n[0], -n[1])]; };
  const free = (x, z) => Math.abs(x - BR.x) > 3.4 && !(Math.abs(z) < 4 && (x < -150 || x > -70)) && !(x > -104 && x < -91 && z > 13);
  for (let i = 0; i < 9; i++) { const [x, z, a] = side(Math.round(((i + 0.45) * NP) / 9) % NP, 0.75); if (free(x, z)) w.put('lamp_park', x, 0, z, a); }
  for (let i = 0; i < 9; i++) { const [x, z, a] = side(Math.round(((i + 0.85) * NP) / 9) % NP, 0.95); if (!free(x, z)) continue; w.put('bench', x, 0, z, a); if (i % 3 === 0) w.put('trash', x + Math.cos(a) * 1.8, 0, z - Math.sin(a) * 1.8, a); }
  // ---- snack corner with its own paved circle, south-east of the bridge
  w.base(-97.5, 20).disc(-97.5, 0.035, 20.2, 5.6, { ...C, seg: 20 }); edgeStones(w, Array.from({ length: 33 }, (_, i) => (i / 32) * Math.PI * 1.1 - 0.16).map((a) => [-97.5 + Math.cos(a) * 5.7, 20.2 + Math.sin(a) * 5.7]), r);
  w.put('snack_stand', -97.5, 0.03, 22.6, Math.PI, 1, { tint: 0x4f9d8c }); w.put('cafe_table', -100.6, 0.03, 18.6, 0.4); w.put('cafe_table', -94.6, 0.03, 18.4, 1.2); w.put('crate_stack', -93.6, 0.03, 22.6, 0.2, 0.8); w.put('trash', -101.4, 0.03, 22, 0);
  { const b = w.base(-104, 18); for (const x of [-105.2, -101.3]) { b.cyl(x, 0, 17.2, 0.1, 0.08, 3, { t: 'wood', c: WOOD_D, seg: 6 }); w.solid(x - 0.1, 0, 17.1, x + 0.1, 3, 17.3); }
    for (const s of [1, -1]) b.quad([-103.25 - s * 1.85, 2, 17.2 + s * 0.03], [-103.25 + s * 1.85, 2, 17.2 + s * 0.03], [-103.25 + s * 1.85, 2.92, 17.2 + s * 0.03], [-103.25 - s * 1.85, 2.92, 17.2 + s * 0.03], { t: 'soon', uv: soon(1) }); }
  // ---- picnic lawn, north-west of the bridge
  w.put('picnic_table', -135.5, 0, -20.2, 0.3); w.put('picnic_table', -88, 0, -20.5, -0.4);
  { const b = w.near(-141.5, -21); b.at(-141.5, 0, -21, 0.4, () => { b.box(0, 0, 0, 2.6, 0.04, 2.2, { c: 0xf1e6d2, no: 'b' }); for (let i = -2; i <= 2; i += 2) { b.box(i * 0.52, 0.04, 0, 0.3, 0.025, 2.2, { c: 0xd9583f, no: 'b' }); b.box(0, 0.04, i * 0.44, 2.6, 0.05, 0.26, { c: 0xe07a5f, no: 'b' }); }
    b.box(0.6, 0.08, 0.4, 0.6, 0.36, 0.42, { t: 'rope', m: 0.6, c: 0xd8a860, bevel: 0.06 }); b.tube([[0.6, 0.4, 0.2], [0.6, 0.72, 0.3], [0.6, 0.72, 0.5], [0.6, 0.4, 0.6]], 0.035, { c: 0xa87242, seg: 4 }); b.blob(-0.5, 0.2, -0.3, 0.2, 0.15, 0.2, { c: 0x6da544, seg: 8, rings: 5 }); b.blob(-0.1, 0.16, -0.5, 0.1, 0.1, 0.1, { c: 0xd9583f, seg: 6, rings: 4 }); }); }
  // ---- jetty, boat, little spring, ducks
  jetty(w, -134, 7.4, 14.6); w.put('rowboat', -131.6, -0.1, 8.6, 0.12, 1, { tint: 0xd9694f }); w.put('rope_coil', -134.5, 0.29, 13, 0, 0.8);
  { const b = w.near(-86, 1.5); b.cyl(-86, -0.14, 1.5, 0.5, 0.36, 0.26, { t: 'stone', c: STONE, seg: 8 }); for (let i = 0; i < 6; i++) { const a = i * 1.05, P = (k, y) => [-86 + Math.cos(a) * k, y, 1.5 + Math.sin(a) * k]; b.tube([P(0, 0.1), P(0.35, 1), P(0.8, 0.75), P(1.05, -0.12)], (t) => 0.07 - t * 0.03, { c: 0xcdeeea, glow: 0.25, seg: 4, shadow: false }); } }
  w.mover('ducks', (b) => { duck(b, 5, 0, 3.14, 1.15, 0xf6efe0); duck(b, 4.7, 1.5, 3.3, 0.6, 0xf2cf63); duck(b, 5.2, 2.2, 3.4, 0.6, 0xf2cf63); duck(b, 4.5, 2.9, 3.5, 0.6, 0xf2cf63); duck(b, -5.2, 0.5, 0.1, 1.1, 0xb98a5a); }, (o, t) => { o.position.set(-137.5, -0.1 + Math.sin(t * 1.7) * 0.015, -1); o.rotation.y = t * 0.07; }, 110);
}
