// Streets, sidewalks, medians, road paint, promenade and sea wall.
import * as L from './layout.js';
import { TILE } from '../island/tiles.js';
const { CURB, BLOCKS, PARK, ROUND, MEDIANS, AVE_X, AVE_Z, COLS, ROWS, SEA } = L;
/** Soft patches of light and wear over the whole city, -1..1; neighbours always match because it only depends on the place. */
export const patch = (x, z) => 0.5 * Math.sin(x * 0.043 + 1.7 * Math.sin(z * 0.019)) * Math.cos(z * 0.037 + 0.6) + 0.3 * Math.sin(x * 0.093 - z * 0.071 + 2) + 0.2 * Math.sin(x * 0.17 + z * 0.13);
export const shade = (c, k) => (Math.min(255, Math.round(((c >> 16) & 255) * k)) << 16) | (Math.min(255, Math.round(((c >> 8) & 255) * k)) << 8) | Math.min(255, Math.round((c & 255) * k));
const toned = (t, c, a) => ({ t, c, f: (x, z) => shade(c, 1 + a * patch(x, z)) });
const TAR = 0x8d8f96, ASPH = toned('asphalt', TAR, 0.09), SLAB = toned('sidewalk', 0xe6ddcb, 0.05), PAVE = toned('pave', 0xd8d0c0, 0.07), BORDER = { t: 'cobble', c: 0xb3a797 }, KERB = { t: 'curb', c: 0xdcd4c6 }, GUT = { t: 'curb', c: 0xb3b1ad }, LAWN = toned('grass', 0x92b85a, 0.12);
const Y_GUT = 0.012, Y = 0.025, GUTTER = 0.42;          // the two paint heights: gutter below, everything else on top; nothing on the same height may overlap
/** Rows of the 'curb' tile as [v bottom, v top]: top (road side first), face, gutter (kerb side = top), tactile strip. */
export const KERB_V = { top: [0.79, 0.994], face: [0.644, 0.776], gutter: [0.317, 0.638], dots: [0.006, 0.307] };
/** Rows of 'roadlines'. */
const row = (i, n = 1) => [1 - (i + n) / 8 + 0.006, 1 - i / 8 - 0.006], LINE = { dash: row(0), yellow: row(1), double: row(2), white: row(3), track: row(4, 2) };
/** Pictures of 'roadmarks' as [u0, v0, u1, v1]. */
const px = (x0, y0, x1, y1) => [(x0 + 1) / 512, 1 - (y1 - 1) / 512, (x1 - 1) / 512, 1 - (y0 + 1) / 512], MARK = { ahead: px(0, 0, 128, 320), right: px(128, 0, 256, 320), manhole: px(256, 0, 512, 256), drain: px(256, 256, 384, 384), valve: px(384, 256, 512, 384), repair: px(0, 320, 256, 512), crack: px(256, 384, 512, 512) };
/** Rectangle with round corners: points anticlockwise seen from above. */
export function roundRect(r, R, inset = 0, seg = 5) {
  const x0 = r.x0 + inset, x1 = r.x1 - inset, z0 = r.z0 + inset, z1 = r.z1 - inset, q = Math.max(0.05, R - inset), out = [];
  for (const [cx, cz, a] of [[x1 - q, z1 - q, 0], [x0 + q, z1 - q, 1], [x0 + q, z0 + q, 2], [x1 - q, z0 + q, 3]]) for (let k = 0; k <= seg; k++) { const t = ((a + k / seg) * Math.PI) / 2; out.push([cx + Math.cos(t) * q, cz + Math.sin(t) * q]); }
  return out;
}
/** Flat or sloping band between two closed point lists of equal length. A = outer side when walked with the land on the left. */
export function ribbon(wb, A, B, ya, yb, o, closed = true) { const n = A.length; for (let i = 0; i < (closed ? n : n - 1); i++) { const j = (i + 1) % n, a = A[i], b = A[j], c = B[j], d = B[i]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.02 && Math.hypot(c[0] - d[0], c[1] - d[1]) < 0.02) continue; wb((a[0] + c[0]) / 2, (a[1] + c[1]) / 2).poly4([a[0], ya, a[1]], [b[0], ya, b[1]], [c[0], yb, c[1]], [d[0], yb, d[1]], o); } }
/** Quad with texture by metres of the map, so neighbours match. Any order of corners; faces up unless it is a wall. */
export function flat(b, p, q, r, s, o) {
  const m = b.mOf(o), ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (Math.hypot(nx, ny, nz) < 1e-6) { const wx = s[0] - p[0], wy = s[1] - p[1], wz = s[2] - p[2]; nx = vy * wz - vz * wy; ny = vz * wx - vx * wz; nz = vx * wy - vy * wx; }
  const l = Math.hypot(nx, ny, nz) || 1; let f = 1; if (ny < 0) f = -1; const n = [(nx / l) * f, (ny / l) * f, (nz / l) * f], i = [p, q, r, s].map((v) => b.vert(v, n, v[0] / m, -v[2] / m, o.f ? { ...o, c: o.f(v[0], v[2]) } : o)); if (f > 0) b.tri(i[0], i[1], i[2]).tri(i[0], i[2], i[3]); else b.tri(i[0], i[2], i[1]).tri(i[0], i[3], i[2]);
}
export function rect(b, x0, x1, z0, z1, y, o) { flat(b, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], o); }
/** Big ground in pieces of at most one map cell, so every piece hangs in the right cell. */
function field(w, x0, x1, z0, z1, y, o, step = 80) { const n = Math.max(1, Math.round((x1 - x0) / step)), m = Math.max(1, Math.round((z1 - z0) / step)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n, c = z0 + ((z1 - z0) * j) / m, d = z0 + ((z1 - z0) * (j + 1)) / m; rect(w.base((a + b) / 2, (c + d) / 2), a, b, c, d, y, o); } }
/** Four corners with their own place in the picture, facing up. f = colour by place. */
function lay(b, P, Q, o) { const i = P.map((p, k) => b.vert(p, [0, 1, 0], Q[k][0], Q[k][1], o.f ? { ...o, c: o.f(p[0], p[2]) } : o)), a = (P[1][0] - P[0][0]) * (P[2][2] - P[0][2]) - (P[1][2] - P[0][2]) * (P[2][0] - P[0][0]); if (a < 0) b.tri(i[0], i[1], i[2]).tri(i[0], i[2], i[3]); else b.tri(i[0], i[2], i[1]).tri(i[0], i[3], i[2]); }
/** Band between two point lists that shows one row of a tile, running along the line: v[0] at A, v[1] at B. wb(x, z) → where to draw or null. */
export function strip(wb, A, B, y, v, o, closed = true) {
  const m = o.m || TILE[o.t].m, n = A.length; let u = 0; for (let i = 0; i < (closed ? n : n - 1); i++) {
    const j = (i + 1) % n, a = A[i], b = A[j], c = B[j], d = B[i], l = Math.max(Math.hypot(a[0] - b[0], a[1] - b[1]), Math.hypot(c[0] - d[0], c[1] - d[1])); if (l < 0.02) continue; const w = wb((a[0] + c[0]) / 2, (a[1] + c[1]) / 2), e = u + l / m; if (w) lay(w, [[a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], [d[0], y, d[1]]], [[u, v[0]], [e, v[0]], [e, v[1]], [u, v[1]]], o); u = e % 1;
  }
}
/** Kerb stones along a closed line: the face towards the road. P = points on the road side. */
function kerbs(w, P, y0 = 0, y1 = CURB) { let u = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], l = Math.hypot(a[0] - b[0], a[1] - b[1]) / 2; if (l < 0.01) continue; w.base((a[0] + b[0]) / 2, (a[1] + b[1]) / 2).quad([b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]], { ...KERB, ao0: 0.8, uv: [u + l, KERB_V.face[0], u, KERB_V.face[1]] }); u = (u + l) % 1; } }
/** Everything along the edge of a raised piece: gutter on the road, stones on top, their face. */
function edging(w, r, R, at, top = true) { const P = roundRect(r, R); strip(at, P, roundRect(r, R, -GUTTER), Y_GUT, [KERB_V.gutter[1], KERB_V.gutter[0]], GUT); if (top) strip(at, P, roundRect(r, R, 0.32), CURB, KERB_V.top, KERB); kerbs(w, P, 0, top ? CURB : PARK_TOP); }
const BED = -2.2, SHORE = toned('sand', 0xe0cb98, 0.05), UNDER = -0.3;                                     // deep enough that it never flickers through the ground above it
export const PARK_TOP = 0.245;                          // the pavement round the park (park.js) lies a little higher

export function build(w) {
  // ---- blocks: slab with round corners, asphalt under the cut corners
  for (const b of [...BLOCKS, { ...PARK, x: 0, z: 0, park: true }]) {
    field(w, b.x0, b.x1, b.z0, b.z1, b.park ? BED : UNDER, b.park ? SHORE : SLAB);      // from far away the kerbs, gutters and round corners are not drawn: this plate shows there instead of the sky (v111); under the park it lies below the beds of the lakes, it had covered them (v113)
    edging(w, b, b.park ? 0.05 : ROUND, b.park ? (x, z) => w.base(x, z) : () => w.base(b.x, b.z), !b.park); if (b.park) continue;
    const B = w.base(b.x, b.z), y = { x0: b.x0 + b.w.w, x1: b.x1 - b.w.e, z0: b.z0 + b.w.n, z1: b.z1 - b.w.s }; ribbon(() => shim(B), roundRect(b, ROUND, 0.32), roundRect(y, 0.05), CURB, CURB, SLAB); yard(B, b, y);
    for (const [x, z] of [[b.x0, b.z0], [b.x1 - ROUND, b.z0], [b.x0, b.z1 - ROUND], [b.x1 - ROUND, b.z1 - ROUND]]) { const B = w.base(x + 1, z + 1), cx = x < (b.x0 + b.x1) / 2 ? x + ROUND : x, cz = z < (b.z0 + b.z1) / 2 ? z + ROUND : z, sx = x < (b.x0 + b.x1) / 2 ? -1 : 1, sz = z < (b.z0 + b.z1) / 2 ? -1 : 1, o = [cx + sx * ROUND, cz + sz * ROUND]; for (let k = 0; k < 5; k++) { const t = (q) => (q / 5) * Math.PI / 2, p = [cx + sx * Math.cos(t(k)) * ROUND, cz + sz * Math.sin(t(k)) * ROUND], q = [cx + sx * Math.cos(t(k + 1)) * ROUND, cz + sz * Math.sin(t(k + 1)) * ROUND]; flat(B, [o[0], 0, o[1]], [p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], 0, q[1]], ASPH); } }
  }
  // ---- asphalt between the blocks
  for (const g of L.GAPS) field(w, g.x0, g.x1, g.z0, g.z1, 0, ASPH);
  // ---- the road along the shore, promenade, sea wall
  const S = (d) => L.shoreLoops(d).map((P) => P.map((p) => [p.x, p.z])), mk = (d0, d1, y0, y1, o, skip) => { const A = S(d0), B = S(d1); A.forEach((P, k) => ribbon((x, z) => (skip && skip(x, z) ? NONE : shim(w.base(x, z))), P, B[k], y0, y1, o)); };
  mk(0, 12, 0, 0, ASPH); mk(12.32, 19.2, CURB, CURB, toned('cobble', 0xe2d9c6, 0.06), gate);
  const run = (d0, d1, y, v, o, skip) => { const A = S(d0), B = S(d1); A.forEach((P, k) => strip((x, z) => (skip && skip(x, z) ? null : w.base(x, z)), P, B[k], y, v, o)); };
  run(12, 12.32, CURB, KERB_V.top, KERB, gate); run(11.58, 12, Y_GUT, KERB_V.gutter, GUT, gate); run(5.75, 6.25, Y, LINE.dash, MARKS);
  for (const P of S(12)) for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if (gate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) continue; w.base((a[0] + b[0]) / 2, (a[1] + b[1]) / 2).quad([b[0], 0, b[1]], [a[0], 0, a[1]], [a[0], CURB, a[1]], [b[0], CURB, b[1]], { ...KERB, ao0: 0.8, uv: [0, KERB_V.face[0], Math.max(1, Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) / 2)), KERB_V.face[1]] }); }
  const W0 = S(19.2), W1 = S(20), cap = CURB + 0.75, STONE = { t: 'stone', c: 0xd8cbb0 };
  W1.forEach((P, k) => { for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], c = W0[k][i], d = W0[k][(i + 1) % P.length], x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.02) continue; const B = w.base(x, z);
    const open = L.mouth(x, z, 11.7) || steps(x, z), hi = open ? CURB - 0.02 : cap; B.quad([a[0], -5, a[1]], [b[0], -5, b[1]], [b[0], hi, b[1]], [a[0], hi, a[1]], { ...STONE, ao0: 0.55 });
    if (open) { flat(B, [a[0], CURB, a[1]], [b[0], CURB, b[1]], [d[0], CURB, d[1]], [c[0], CURB, c[1]], STONE); w.solid(Math.min(a[0], c[0]), -5, Math.min(a[1], b[1]), Math.max(a[0], c[0]), gate(x, z) ? 0 : CURB, Math.max(a[1], b[1]), 'seawall'); continue; }
    B.quad([d[0], CURB, d[1]], [c[0], CURB, c[1]], [c[0], cap, c[1]], [d[0], cap, d[1]], STONE); flat(B, [a[0], cap, a[1]], [b[0], cap, b[1]], [d[0], cap, d[1]], [c[0], cap, c[1]], { ...STONE, c: 0xefe4cc });
    const n = Math.max(1, Math.ceil(Math.min(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) / 1.2)); for (let q = 0; q < n; q++) { const X = [a[0] + ((b[0] - a[0]) * q) / n, a[0] + ((b[0] - a[0]) * (q + 1)) / n, c[0] + ((d[0] - c[0]) * q) / n, c[0] + ((d[0] - c[0]) * (q + 1)) / n], Z = [a[1] + ((b[1] - a[1]) * q) / n, a[1] + ((b[1] - a[1]) * (q + 1)) / n, c[1] + ((d[1] - c[1]) * q) / n, c[1] + ((d[1] - c[1]) * (q + 1)) / n]; w.solid(Math.min(...X), -5, Math.min(...Z), Math.max(...X), cap, Math.max(...Z), 'seawall'); }
  } });
  for (const b of L.BRIDGES) if (!b.rail) rect(w.base(b.from - b.dir * 4, b.c), Math.min(b.from, b.from - b.dir * 8), Math.max(b.from, b.from - b.dir * 8), b.c - 9.6, b.c + 9.6, 0, ASPH);
  // ---- medians
  for (const [x0, x1, z0, z1] of MEDIANS) { const r = { x0, x1, z0, z1 }, B = w.base((x0 + x1) / 2, (z0 + z1) / 2), I = roundRect(r, 2.1, 0.32); edging(w, r, 2.1, () => B); B.poly(I, CURB, { t: 'grass', c: LAWN.c }); }
  paint(w);
}
const NONE = { poly4() {} }, shim = (b) => ({ poly4: (a, c, d, e, o) => flat(b, a, c, d, e, o) });
/** Openings in the promenade wall: road bridges. */
const gate = (x, z) => L.mouth(x, z, 9.8);
/** Openings in the wall where the harbour module puts stairs, piers or the beach. */
export const steps = (x, z) => Math.abs(x) > 585 && L.WALL_GAPS.some(([s, a, b]) => Math.sign(x) === s && z > a && z < b);

/** The inside of a block: paving with a stone border; the long court between the two rows of houses gets lawns in stone frames. All pieces lie side by side, nothing overlaps. */
function yard(B, b, y) {
  const e = 0.7, { x0, x1, z0, z1 } = y, R = (a, c, d, f, o) => { if (c - a > 0.01 && f - d > 0.01) rect(B, a, c, d, f, CURB, o); }, frame = (a, c, d, f, t) => { R(a, c, d, d + t, BORDER); R(a, c, f - t, f, BORDER); R(a, a + t, d + t, f - t, BORDER); R(c - t, c, d + t, f - t, BORDER); };
  if (b.kind === 'site') { const a = Math.max(x0, b.x0 + 4), c = Math.min(x1, b.x1 - 4), d = Math.max(z0, b.z0 + 4), f = Math.min(z1, b.z1 - 4); R(x0, x1, z0, d, PAVE); R(x0, x1, f, z1, PAVE); R(x0, a, d, f, PAVE); R(c, x1, d, f, PAVE); return; }      // only the rim: sites.js lays the dirt
  if (b.kind === 'plaza') { R(x0, x1, z0, z1, PAVE); return; } frame(x0, x1, z0, z1, e);
  const X0 = x0 + e, X1 = x1 - e, Z0 = z0 + e, Z1 = z1 - e; if (b.kind === 'downtown') { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) R(X0 + ((X1 - X0) * i) / 3, X0 + ((X1 - X0) * (i + 1)) / 3, Z0 + ((Z1 - Z0) * j) / 3, Z0 + ((Z1 - Z0) * (j + 1)) / 3, PAVE); return; }
  if (b.kind === 'green') {      // small garden: a cross of paved paths, four lawns in stone frames
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, k = 2; R(X0, X1, cz - k, cz + k, PAVE); R(cx - k, cx + k, Z0, cz - k, PAVE); R(cx - k, cx + k, cz + k, Z1, PAVE);
    for (const [p, q] of [[X0, cx - k], [cx + k, X1]]) for (const [g0, g1] of [[Z0, cz - k], [cz + k, Z1]]) { frame(p, q, g0, g1, 0.35); const N = 3, u = (q - p - 0.7) / N, v = (g1 - g0 - 0.7) / N; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) R(p + 0.35 + u * i, p + 0.35 + u * (i + 1), g0 + 0.35 + v * j, g0 + 0.35 + v * (j + 1), LAWN); } return;
  }
  const m = (z0 + z1) / 2, h = b.kind === 'high' ? 3.5 : Math.max(2, (z1 - z0) / 2 - (b.kind === 'dock' ? 33 : 32)), c0 = m - h, c1 = m + h, side = h > 5 ? 2.6 : 1.7, n = 3, gap = 5, len = (X1 - X0 - gap * (n + 1)) / n, t = 0.35;
  R(X0, X1, Z0, c0, PAVE); R(X0, X1, c1, Z1, PAVE); if (h - side < 0.8) { R(X0, X1, c0, c1, PAVE); return; }
  for (let i = 0; i <= n; i++) { const a = X0 + i * (len + gap); R(a, a + gap, c0, c1, PAVE); if (i === n) break; const p = a + gap, q = p + len; R(p, q, c0, c0 + side, PAVE); R(p, q, c1 - side, c1, PAVE); frame(p, q, c0 + side, c1 - side, t); const g0 = c0 + side + t, g1 = c1 - side - t; for (let k = 0; k < 2; k++) R(p + t + ((len - 2 * t) * k) / 2, p + t + ((len - 2 * t) * (k + 1)) / 2, g0, g1, LAWN); }
}

const MARKS = toned('roadlines', TAR, 0.09), PIC = toned('roadmarks', TAR, 0.09), WALKERS = toned('zebra', TAR, 0.09);
/** All paint on the roads. Each piece carries its own bit of asphalt (the tile's tint mask), so lines have worn, soft-edged paint without any transparency. */
function paint(w) {
  // a road runs along u; o = metres to the side of its centre line (+ = south or east)
  for (const g of L.GAPS) {
    const r = L.rng(Math.round(g.x0 * 7 + g.z0 * 13) + 9000), cx = (g.x0 + g.x1) / 2, cz = (g.z0 + g.z1) / 2;
    /** A picture lying on the road: middle, half size, d = the way its top points. */
    const pic = (x, z, hw, hl, d, m) => { const [dx, dz] = d, q = [-dz, dx], at = (a, b) => [x + q[0] * hw * a + dx * hl * b, Y, z + q[1] * hw * a + dz * hl * b]; lay(w.base(x, z), [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], [[m[0], m[1]], [m[2], m[1]], [m[2], m[3]], [m[0], m[3]]], PIC); };
    if (g.ax === 'c') { const hx = (g.x1 - g.x0) / 2, hz = (g.z1 - g.z0) / 2, big = hx > 10 && hz > 10; pic(cx + (r() - 0.5) * hx * 0.5, cz + (r() - 0.5) * hz * 0.5, 0.4, 0.4, [0, 1], MARK.manhole); if (r() < 0.6) pic(cx + hx * 0.6, cz - hz * 0.55, 1.1, 0.82, r() < 0.5 ? [0, 1] : [1, 0], MARK.repair); if (big || r() < 0.5) pic(cx - hx * 0.6, cz + hz * 0.5, 1.5, 0.75, [0, 1], MARK.crack); continue; }
    const V = g.ax === 'z', c = V ? cx : cz, a = V ? g.z0 : g.x0, b = V ? g.z1 : g.x1, wd = V ? g.x1 - g.x0 : g.z1 - g.z0, half = wd / 2, big = wd > 20, at = (u, o) => (V ? [c + o, u] : [u, c + o]), base = (u, o) => w.base(...at(u, o));
    const band = (u0, u1, o0, o1, v, o = MARKS, y = Y) => { const m = TILE[o.t].m, s = v === LINE.dash ? Math.round((u1 - u0) / m) + 0.372 : (u1 - u0) / m, p = (u, q) => { const [x, z] = at(u, q); return [x, y, z]; }; lay(base((u0 + u1) / 2, (o0 + o1) / 2), [p(u0, o0), p(u1, o0), p(u1, o1), p(u0, o1)], [[0, v[0]], [s, v[0]], [s, v[1]], [0, v[1]]], o); };
    /** The same across the road. */
    const cross = (u0, u1, o0, o1, v, o = MARKS, y = Y, ph = 0) => { const m = TILE[o.t].m, s = (o1 - o0) / m, p = (u, q) => { const [x, z] = at(u, q); return [x, y, z]; }; lay(base((u0 + u1) / 2, (o0 + o1) / 2), [p(u0, o0), p(u0, o1), p(u1, o1), p(u1, o0)], [[ph, v[0]], [ph + s, v[0]], [ph + s, v[1]], [ph, v[1]]], o); };
    // crossings: stripes, stop line on the side that arrives (cars keep right), warning dots on the sidewalks
    for (const e of [-1, 1]) {
      const u = e < 0 ? a : b, U = (d0, d1) => (e < 0 ? [u + d0, u + d1] : [u - d1, u - d0]), n = Math.floor((wd - 0.6) / 1.1) * 1.1; cross(...U(1.1, 3.8), -n / 2, n / 2, [0, 1], WALKERS);
      const s = V ? -e : e, in0 = big ? 2.75 : 0.35, in1 = half - (big ? 2.7 : 0.6); cross(...U(4.2, 4.6), Math.min(s * in0, s * in1), Math.max(s * in0, s * in1), LINE.white);
      for (const k of [-1, 1]) { const o = V ? c + k * half : c + k * half, q = V ? [o + k * 3, e < 0 ? a + 2 : b - 2] : [e < 0 ? a + 2 : b - 2, o + k * 3]; if (L.inPark(q[0], q[1])) continue; band(...U(2.6, 4.2), k > 0 ? half + 1.5 : -half - 2.1, k > 0 ? half + 2.1 : -half - 1.5, KERB_V.dots, { t: 'curb', c: 0xffffff }, CURB + 0.02); }
    }
    const A = a + 5.2, Z = b - 5.2, open = big ? 0 : r() < 0.3 ? 1 : 0, patched = r() < 0.5 ? 1 : -1;      // on some small streets one lane was dug up: repairs instead of wheel tracks
    const track = (o) => band(A, Z, o - 0.3, o + 0.3, LINE.track);
    if (big) for (const s of [-1, 1]) {
      const O = (p, q) => (s > 0 ? [p, q] : [-q, -p]); band(A, Z, ...O(2.62, 3.02), LINE.yellow); band(A, Z, ...O(5.7, 6.2), LINE.dash); band(A + 4, Z - 4, ...O(9.35, 9.75), LINE.white); for (const l of [4.05, 7.75]) for (const q of [-0.72, 0.72]) track(s * (l + q));
      const e = V ? -s : s, d = V ? [0, e] : [e, 0], u = e < 0 ? a + 9 : b - 9; pic(...at(u, s * 4.05), 0.42, 1.05, d, MARK.ahead); pic(...at(u, s * 7.75), 0.42, 1.05, d, MARK.right); pic(...at(a + (b - a) * (0.3 + r() * 0.35), s * 7.75), 0.4, 0.4, d, MARK.manhole);
      for (let k = a + 11.9; k < b - 11; k += 6.2) cross(k - 0.2, k + 0.2, ...O(9.75, half - GUTTER), LINE.white);      // parking bays, one car each (cars.js)
      pic(...at(a + 7 + r() * 3, s * 10.6), 0.75, 0.5, d, MARK.crack);
    } else {
      band(A, Z, -0.3, 0.3, LINE.double); for (const s of [-1, 1]) if (!(open && s === patched)) for (const q of [-0.72, 0.72]) track(s * (1.85 + q)); else { pic(...at(a + 22 + r() * 12, s * 1.9), 1.1, 0.82, V ? [0, 1] : [1, 0], MARK.repair); pic(...at(b - 22 - r() * 12, s * 1.9), 1.4, 0.7, V ? [1, 0] : [0, 1], MARK.crack); }
      pic(...at(a + (b - a) * (0.3 + r() * 0.4), -patched * 1.85), 0.4, 0.4, [0, 1], MARK.manhole); if (r() < 0.5) pic(...at(b - 12, patched * 0.57), 0.18, 0.18, [0, 1], MARK.valve);
    }
    for (const s of [-1, 1]) for (const u of [a + 13, b - 13]) pic(...at(u, s * (half - 0.21)), 0.2, 0.2, V ? [0, 1] : [1, 0], MARK.drain);
  }
}
