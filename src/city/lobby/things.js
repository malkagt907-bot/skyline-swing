// Everything to climb on, sit on and look at in the lobby. S(x0,y0,z0,x1,y1,z1, throwsShade) = solid box. Ledges at most 1.1 m, gaps at least 0.8 m.
import * as L from '../layout.js';
import { leaf, GREENS } from './hall.js';
const TAU = Math.PI * 2, HONEY = 0xe0a865, DARK = 0x8c5a36, BARK = 0xa9754a, ROPE = 0xecd3a0, RED = 0xd9583f, TEAL = 0x2f9d98, SUNNY = 0xf0b63c, CREAM = 0xf6e7c6;
const WOODS = [HONEY, 0xd29a58, 0xe6b070, 0xc98f50];
/** Wooden platform from boards, round logs along its edge, on posts. */
export function deck(b, S, x0, z0, x1, z1, y, posts = []) {
  const n = Math.round((z1 - z0) / 0.36), d = (z1 - z0) / n; for (let i = 0; i < n; i++) b.box((x0 + x1) / 2, y - 0.12, z0 + (i + 0.5) * d, x1 - x0 - (i % 3) * 0.04, 0.12, d - 0.025, { t: 'lobby_plank', c: WOODS[(i * 7) % 4], uv: [0, (i % 5) / 5, (x1 - x0) / 2.2, (i % 5) / 5 + 0.2] });
  for (const [p, q] of [[[x0 - 0.1, z0], [x1 + 0.1, z0]], [[x0 - 0.1, z1], [x1 + 0.1, z1]], [[x0, z0 - 0.1], [x0, z1 + 0.1]], [[x1, z0 - 0.1], [x1, z1 + 0.1]]]) b.tube([[p[0], y - 0.17, p[1]], [(p[0] + q[0]) / 2, y - 0.17, (p[1] + q[1]) / 2], [q[0], y - 0.17, q[1]]], 0.12, { seg: 7, t: 'bark', c: BARK });
  S(x0, y - 0.3, z0, x1, y, z1, true); for (const [x, z] of posts) { b.lathe(x, 0, z, [[0.24, 0], [0.17, 0.3], [0.15, y - 0.5], [0.22, y - 0.12]], { seg: 8, t: 'bark', c: BARK }); S(x - 0.15, 0, z - 0.15, x + 0.15, y - 0.3, z + 0.15); }
}
/** Rope railing through posts [[x, y, z], ...]. */
export function rail(b, S, pts) {
  for (const [x, y, z] of pts) { b.cyl(x, y - 0.1, z, 0.075, 0.06, 0.85, { seg: 7, t: 'bark', c: 0xb98052 }); b.blob(x, y + 0.77, z, 0.1, 0.08, 0.1, { seg: 7, rings: 4, t: 'bark', c: 0xcf9560 }); S(x - 0.07, y, z - 0.07, x + 0.07, y + 0.82, z + 0.07); }
  for (let i = 0; i + 1 < pts.length; i++) { const p = pts[i], q = pts[i + 1]; for (const [h, s] of [[0.66, 0.1], [0.34, 0.07]]) b.tube([0, 0.25, 0.5, 0.75, 1].map((u) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u + h - Math.sin(u * Math.PI) * s, p[2] + (q[2] - p[2]) * u]), 0.032, { seg: 5, t: 'rope', c: ROPE }); }
}
function bridge(b, S, x0, y0, x1, y1, z, w) {
  const n = Math.round((x1 - x0) / 0.4), at = (u) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - 0.34 * Math.sin(u * Math.PI)], d = (x1 - x0) / n;
  for (let i = 0; i < n; i++) { const [x, y] = at((i + 0.5) / n); b.box(x, y - 0.07, z, d - 0.05, 0.07, w - (i % 2) * 0.08, { t: 'lobby_plank', c: WOODS[(i * 3) % 4], bevel: 0.02 }); S(x - d / 2, y - 0.14, z - w / 2, x + d / 2, y, z + w / 2, i % 2 === 0); }
  for (const s of [-1, 1]) { const Z = z + (s * w) / 2, line = (h, r) => b.tube(Array.from({ length: 9 }, (_, i) => { const [x, y] = at(i / 8); return [x, y + h, Z]; }), r, { seg: 5, t: 'rope', c: ROPE }); line(-0.03, 0.05); line(0.62, 0.04); for (let i = 1; i < n; i += 2) { const [x, y] = at(i / n); b.tube([[x, y - 0.03, Z], [x, y + 0.62, Z]], 0.018, { seg: 4, t: 'rope', c: ROPE }); } }
}
function tire(b, S, x, y, z, ry, top, c = 0x4a4550) {
  const s = Math.sin(ry), k = Math.cos(ry), R = 0.44; b.at(x, y, z, ry, (q) => { q.push().rotX(Math.PI / 2); q.lathe(0, 0, 0, [[0.30, -0.13], [0.5, -0.17], [0.62, -0.1], [0.645, 0], [0.62, 0.1], [0.5, 0.17], [0.30, 0.13], [0.27, 0], [0.30, -0.13]], { seg: 22, t: 'plain', c }); q.pop(); for (const u of [-0.12, 0.12]) q.box(u * 0, 0.6, u, 0.16, 0.06, 0.03, { t: 'rope', c: ROPE, no: 'b' }); });
  b.tube([[x, y + 0.42, z], [x, (y + top) / 2, z], [x, top, z]], 0.035, { seg: 5, t: 'rope', c: ROPE }); for (const [u, v, a] of [[-0.64, -0.3, 0], [0.34, -0.3, 0], [-0.4, -0.64, 1], [-0.4, 0.34, 1]]) { const p = a ? 0.8 : 0.3, h = a ? 0.3 : 0.6, X = [k * u - s * 0.15, k * (u + p) + s * 0.15, k * u + s * 0.15, k * (u + p) - s * 0.15], Z = [-s * u - k * 0.15, -s * (u + p) + k * 0.15, -s * u + k * 0.15, -s * (u + p) - k * 0.15]; S(x + Math.min(...X), y + v, z + Math.min(...Z), x + Math.max(...X), y + v + h, z + Math.max(...Z)); } void R;
}
export function lantern(b, lamps, x, y, z, top, k = 1) {
  b.tube([[x, y + 0.3, z], [x, top, z]], 0.02, { seg: 4, t: 'rope', c: ROPE }); b.blob(x, y - 0.02, z, 0.2, 0.22, 0.2, { seg: 8, rings: 5, c: 0xffe2a4, glow: 1 }); b.lathe(x, y - 0.02, z, [[0.205, -0.02], [0.213, 0], [0.205, 0.02]], { seg: 8, t: 'metal', c: 0xd9a950 }); b.lathe(x, y, z, [[0.27, 0.14], [0.2, 0.23], [0.07, 0.31], [0, 0.33]], { seg: 9, t: 'metal', c: 0xa66a3a }); b.cyl(x, y - 0.3, z, 0.1, 0.13, 0.07, { seg: 7, t: 'metal', c: 0xa66a3a, cap: 'tb' }); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.4; b.tube([[x + Math.cos(a) * 0.12, y - 0.25, z + Math.sin(a) * 0.12], [x + Math.cos(a) * 0.215, y, z + Math.sin(a) * 0.215], [x + Math.cos(a) * 0.17, y + 0.2, z + Math.sin(a) * 0.17]], 0.011, { seg: 3, c: 0xa66a3a }); } lamps.push([x, y - 0.1, z, k]);
}
/** String of small lights between two points. */
function lights(b, p, q, n, sag = 0.6) { const at = (u) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u - Math.sin(u * Math.PI) * sag, p[2] + (q[2] - p[2]) * u]; b.tube(Array.from({ length: 9 }, (_, i) => at(i / 8)), 0.014, { seg: 3, c: 0x5d4030 }); for (let i = 1; i < n; i++) { const [x, y, z] = at(i / n); b.blob(x, y - 0.085, z, 0.06, 0.08, 0.06, { seg: 5, rings: 3, c: [0xffc552, 0xff8a52, 0xffe08a, 0x7fe0b8][i % 4], glow: 0.95 }); } }
/** Cloth picture between two sticks: [tile, column, row], 2 x 2 pictures per tile. */
function picture(b, w, h, pic, frame) { const [t, i, j, n = 2] = pic, k = 1 / n, u = i * k, v = 1 - (j + 1) * k, e = 0.004; b.quad([-w / 2, 0, 0.05], [w / 2, 0, 0.05], [w / 2, h, 0.05], [-w / 2, h, 0.05], { t, uv: [u + e, v + e, u + k - e, v + k - e], glow: 0.12 }); if (frame) for (const [p, q] of [[[-w / 2 - 0.09, 0], [w / 2 + 0.09, 0]], [[-w / 2 - 0.09, h], [w / 2 + 0.09, h]], [[-w / 2, -0.09], [-w / 2, h + 0.09]], [[w / 2, -0.09], [w / 2, h + 0.09]]]) b.tube([[...p, 0.05], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0.05], [...q, 0.05]], 0.07, { seg: 6, t: 'bark', c: 0xc08850 }); }
export function crate(b, S, x, y, z, s, ry, c = 0xe0a660) { b.at(x, y, z, ry, (q) => q.box(0, 0, 0, s, s, s, { t: 'crate', c, uv: [0, 0, 1, 1], bevel: 0.03, ao0: 0.7 })); const e = (s / 2) * (Math.abs(Math.sin(ry)) + Math.abs(Math.cos(ry))) * 0.94; S(x - e, y, z - e, x + e, y + s, z + e, true); }
export const bananas = (b, x, y, z, ry, n = 5) => b.at(x, y, z, ry, (q) => { for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 1.5, s = Math.sin(a), c = Math.cos(a); q.tube([[0, 0.17, 0], [s * 0.13, 0.13, c * 0.13], [s * 0.25, 0.02, c * 0.25], [s * 0.32, 0.03 + 0.03 * (i % 2), c * 0.32]], (u) => 0.055 * Math.sin(0.5 + u * 2.3), { seg: 5, c: i % 2 ? 0xffd23e : 0xf5bd2c }); } q.cyl(0, 0.13, 0, 0.05, 0.03, 0.1, { seg: 5, c: 0x8a6a2c }); });

/** Middle line of the slide at the tree. */
export const SLIDE = [[9.3, 4.38, 3.2], [9.2, 3.95, 4.2], [8.6, 3.25, 5.35], [7.5, 2.45, 6.25], [6.3, 1.65, 6.8], [5.1, 0.95, 7.05], [4.1, 0.48, 7.1], [3.2, 0.3, 7.1]];
/** Open slide along the points K. */
export function slide(b, S, K, c = [0xe8623f, 0xf07a45], n = 26) {
  const cr = (u) => { const k = Math.min(K.length - 1.001, u * (K.length - 1)), i = Math.floor(k), f = k - i, g = (j) => K[Math.max(0, Math.min(K.length - 1, j))];
    return [0, 1, 2].map((q) => { const [a, h, d, e] = [g(i - 1)[q], g(i)[q], g(i + 1)[q], g(i + 2)[q]]; return 0.5 * (2 * h + (d - a) * f + (2 * a - 5 * h + 4 * d - e) * f * f + (3 * h - a - 3 * d + e) * f * f * f); }); };
    const pr = [[-0.56, 0.34], [-0.5, 0.3], [-0.36, 0.06], [0, 0], [0.36, 0.06], [0.5, 0.3], [0.56, 0.34]], row = [], under = [];
    for (let i = 0; i <= n; i++) { const p = cr(i / n), q = cr(Math.min(1, i / n + 0.01)), o = cr(Math.max(0, i / n - 0.01)), dx = q[0] - o[0], dz = q[2] - o[2], l = Math.hypot(dx, dz), sx = -dz / l, sz = dx / l, nu = (k) => [-sx * k, 0.8, -sz * k], O = { t: 'plain', c: c[i % 2] }; row.push(pr.map(([u, h], j) => b.vert([p[0] + sx * u, p[1] + h, p[2] + sz * u], nu(u * 2.2), j / 6, i / 4, O))); under.push(pr.map(([u, h], j) => b.vert([p[0] + sx * u * 1.04, p[1] + h - 0.07, p[2] + sz * u * 1.04], [sx * u * 1.6, -0.8, sz * u * 1.6], j / 6, i / 4, { t: 'plain', c: 0xb84a30 }))); if (i % 7 === 3 && p[1] > 0.7) { b.lathe(p[0], 0, p[2], [[0.2, 0], [0.13, 0.25], [0.12, p[1] - 0.02]], { seg: 7, t: 'bark', c: BARK }); S(p[0] - 0.12, 0, p[2] - 0.12, p[0] + 0.12, p[1] - 0.2, p[2] + 0.12); } S.shape(p[0] - 0.7, p[1] - 0.3, p[2] - 0.7, p[0] + 0.7, p[1] + 0.5, p[2] + 0.7); S.web(p[0] - 0.42, p[1] - 0.2, p[2] - 0.42, p[0] + 0.42, p[1] + 0.02, p[2] + 0.42); }
    for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { const a = row[i][j], c = row[i][j + 1], d = row[i + 1][j], e = row[i + 1][j + 1]; b.tri(a, c, e).tri(a, e, d); const f = under[i][j], g = under[i][j + 1], h = under[i + 1][j], k = under[i + 1][j + 1]; b.tri(f, k, g).tri(f, h, k); }
    for (const s of [-1, 1]) b.tube(Array.from({ length: 14 }, (_, i) => { const u = i / 13, p = cr(u), q = cr(Math.min(1, u + 0.01)), o = cr(Math.max(0, u - 0.01)), l = Math.hypot(q[0] - o[0], q[2] - o[2]); return [p[0] - ((q[2] - o[2]) / l) * 0.56 * s, p[1] + 0.33, p[2] + ((q[0] - o[0]) / l) * 0.56 * s]; }), 0.06, { seg: 6, c: 0xffc94d });
}

export function course(b, S, lamps, ends) {
  // ---- west: stumps, low deck, crates, high deck
  for (const [x, z, h, r] of [[-6.3, 7.0, 0.62, 0.46], [-7.6, 6.75, 1.25, 0.46]]) { b.lathe(x, 0, z, [[r + 0.14, 0], [r, 0.16], [r - 0.03, h - 0.05]], { seg: 11, t: 'bark', c: BARK, ao0: 0.6 }); b.disc(x, h - 0.03, z, r + 0.01, { seg: 11, t: 'lobby_rug', c: 0xe8c08a, uv: [0.36, 0.36, 0.64, 0.64] }); S(x - r * 0.85, 0, z - r * 0.85, x + r * 0.85, h, z + r * 0.85, true); }
  deck(b, S, -10.6, 2.9, -7.3, 6.0, 1.9, [[-7.5, 5.8], [-7.5, 3.1], [-10.3, 4.6]]); rail(b, S, [[-10.4, 1.9, 5.85], [-8.4, 1.9, 5.85]]); rail(b, S, [[-7.4, 1.9, 5.0], [-7.4, 1.9, 3.1]]);
  crate(b, S, -9.75, 1.9, 4.2, 0.66, 0.08); crate(b, S, -9.75, 1.9, 3.3, 0.68, -0.05); crate(b, S, -9.75, 2.58, 3.3, 0.62, 0.12); bananas(b, -9.75, 2.56, 4.2, 0.5);
  deck(b, S, -11.2, 0.1, -7.9, 2.9, 3.9, [[-8.1, 0.3], [-8.1, 2.7]]); rail(b, S, [[-8.0, 3.9, 0.2], [-9.6, 3.9, 0.2], [-11.0, 3.9, 0.2]]); rail(b, S, [[-8.0, 3.9, 1.75], [-8.0, 3.9, 2.8], [-8.9, 3.9, 2.8]]);
  bridge(b, S, -7.9, 3.9, -3.4, 4.0, 0.95, 1.15);
  // ---- deck round the tree
  { const y = 4.0, pt = [[-3.4, 1.9], [-1.9, 3.4], [1.9, 3.4], [3.4, 1.9], [3.4, -1.9], [1.9, -3.4], [-1.9, -3.4], [-3.4, -1.9]], w = (z) => (Math.abs(z) <= 1.9 ? 3.4 : 3.4 - (Math.abs(z) - 1.9)), n = 18;
    for (let i = 0; i < n; i++) { const z = -3.4 + ((i + 0.5) * 6.8) / n, h = Math.min(w(z - 0.19), w(z + 0.19)), u = Math.abs(z) < 1.5 ? Math.sqrt(1.5 * 1.5 - z * z) : 0, o = { t: 'lobby_plank', c: WOODS[(i * 7) % 4] }; if (u > 0.3) for (const s of [-1, 1]) b.box((s * (h + u)) / 2, y - 0.12, z, h - u, 0.12, 0.355, o); else for (const s of [-1, 1]) b.box((s * h) / 2, y - 0.12, z, h, 0.12, 0.355, o); }
    b.tube(pt.map(([x, z]) => [x, y - 0.18, z]), 0.15, { seg: 7, closed: true, t: 'bark', c: BARK }); S(-3.4, y - 0.3, -1.9, 3.4, y, 1.9, true); S(-1.9, y - 0.3, -3.4, 1.9, y, 3.4, true); S(-2.65, y - 0.3, -2.65, 2.65, y, 2.65, true);
    for (const [x, z] of pt) { const k = 0.52; b.tube([[x * 0.95, y - 0.2, z * 0.95], [x * 0.72, y - 0.75, z * 0.72], [x * k * 0.95, y - 1.4, z * k * 0.95]], 0.13, { seg: 6, t: 'bark', c: 0x9a673f }); }
    const e = (x, z) => [x * 0.97, y, z * 0.97]; rail(b, S, [e(-3.4, 1.7), e(-1.9, 3.4), e(0, 3.4), e(1.9, 3.4), e(3.4, 1.7)]); rail(b, S, [e(-3.4, 0.2), e(-3.4, -1.9)]); rail(b, S, [e(3.4, 0.2), e(3.4, -1.9), e(1.9, -3.4), e(0.95, -3.4)]);
    for (const [x, z] of [[-1.05, 3.05], [1.05, 3.05], [2.9, -0.9], [-2.9, -0.9], [0, -3.1]]) lantern(b, lamps, x, y - 0.75, z, y - 0.12, 0.8); }
  // ---- north: climbing net up to the deck
  { const p = (u, x) => [x, 4.0 * u + 0.02, -5.7 + 2.3 * u]; for (let i = 0; i <= 5; i++) { const x = -1.3 + i * 0.44; b.tube([p(0, x), p(0.5, x), p(1, x)], i % 5 ? 0.028 : 0.06, { seg: i % 5 ? 4 : 6, t: i % 5 ? 'rope' : 'bark', c: i % 5 ? ROPE : BARK }); } for (let j = 1; j < 10; j++) b.tube([p(j / 10, -1.3), p(j / 10, -0.2), p(j / 10, 0.9)], 0.028, { seg: 4, t: 'rope', c: ROPE }); for (let j = 1; j <= 7; j++) { const [, y, z] = p(j / 7.6, 0); S(-1.3, y - 0.12, z - 0.1, 0.9, y, z + 0.3); } }
  // ---- nest: up from the deck
  deck(b, S, -5.0, -4.8, -2.8, -2.7, 5.5); b.lathe(-2.35, 4.0, -2.3, [[0.36, 0], [0.33, 0.75]], { seg: 10, t: 'bark', c: BARK }); b.disc(-2.35, 4.75, -2.3, 0.34, { seg: 10, t: 'lobby_plank', c: HONEY }); S(-2.65, 4, -2.6, -2.05, 4.75, -2.0); rail(b, S, [[-4.9, 5.5, -2.8], [-4.9, 5.5, -4.7], [-2.9, 5.5, -4.7]]); for (const [x, z] of [[-4.8, -4.6], [-3.0, -4.6], [-4.8, -2.9]]) b.tube([[x, 5.3, z], [x * 0.75, 4.3, z * 0.75], [x * 0.42, 3.3, z * 0.42]], 0.13, { seg: 6, t: 'bark', c: BARK }); bananas(b, -4.3, 5.5, -4.1, 1, 6);
  // ---- east: bridge, deck, slide
  bridge(b, S, 3.4, 4.0, 7.9, 4.4, 0.95, 1.15); deck(b, S, 7.9, 0.1, 11.0, 3.3, 4.4, [[8.1, 0.3], [8.1, 3.1]]); rail(b, S, [[8.0, 4.4, 0.2], [9.5, 4.4, 0.2], [10.8, 4.4, 0.2]]); rail(b, S, [[8.0, 4.4, 1.75], [8.0, 4.4, 3.2]]);
  slide(b, S, SLIDE);
  // ---- tires on ropes, vines, lights
  const drop = (i, u) => { const p = ends[i], k = Math.min(3.99, u * 4), j = Math.floor(k), f = k - j; return p[j].map((v, q) => v + (p[j + 1][q] - v) * f); };
  for (const [i, u, y, ry, c] of [[1, 0.78, 1.35, 0.4], [2, 0.8, 1.5, -0.5], [4, 0.9, 3.15, 0.6, 0xd9583f], [5, 0.9, 3.25, -0.5, 0x2f9d98]]) { const [x, t, z] = drop(i, u); tire(b, S, x, y, z, ry, t, c); }
  { const [x, t, z] = drop(1, 0.5); tire(b, S, x, 2.7, z, 1.2, t); } { const [x, t, z] = drop(2, 0.5); tire(b, S, x, 2.8, z, 0.9, t, 0xf0b63c); }
  ends.forEach((p, i) => { for (const u of [0.35, 0.62, 0.92]) { const [x, y, z] = drop(i, u), l = 1 + ((i * 7 + u * 30) % 1.3); b.tube([[x, y, z + 0.1], [x + 0.06, y - l * 0.5, z + 0.12], [x, y - l, z + 0.1]], 0.026, { seg: 4, t: 'leaf', c: 0x4f9544 }); for (let q = 1; q < 5; q++) leaf(b, x, y - (l * q) / 4.4, z + 0.12, q % 2 ? -0.5 : 3.6, 0.22, GREENS[(q + i) % 4]); } });
  for (let i = 0; i < 8; i++) { const t = 0.39 + i * 0.785, x = Math.cos(t) * 15.2, z = -Math.sin(t) * 15.2; b.lathe(x, 0, z, [[0.3, 0], [0.16, 0.4], [0.12, 5.6]], { seg: 8, t: 'bark', c: BARK }); b.blob(x, 5.7, z, 0.2, 0.2, 0.2, { seg: 7, rings: 4, t: 'bark', c: 0xcf9560 }); S(x - 0.14, 0, z - 0.14, x + 0.14, 5.7, z + 0.14); lights(b, [Math.cos(t) * 1.6, 9.0, -Math.sin(t) * 1.6], [x, 5.6, z], 16, 1.2); lantern(b, lamps, x * 0.94, 4.1, z * 0.94, 5.5, 1.1); }
  for (const [x, z, y] of [[5.6, -1.6, 3.6], [-5.8, -1.4, 3.6], [0, 6.6, 4.6], [-5.2, 5.0, 3.3], [5.4, 4.6, 3.5], [0, -7.6, 3.8], [6.4, -6.0, 3.8], [-6.4, -6.0, 3.8], [-10.6, -1.6, 4.4], [10.6, -1.6, 4.4]]) lantern(b, lamps, x, y, z, 10.4, 1.15);
  lantern(b, lamps, 9.4, 3.3, 1.7, 4.3, 0.8); lantern(b, lamps, -9.4, 3.0, 1.5, 3.7, 0.7);
}

/** The city on a round table: every house a small box, the park green, water blue, little lights where the portals lead. */
export function mapTable(b, S) {
  const X = 13.2, Z = 15.6, Y = 0.72, lo = Math.min(...L.BLOCKS.map((g) => g.z0)), hi = Math.max(...L.BLOCKS.map((g) => g.z1)), wide = Math.max(...L.BLOCKS.map((g) => g.x1)), mz = (lo + hi) / 2, RL = 2.05, RW = Math.max(1.12, Math.min(1.7, RL * 1.12 * (wide * 2) / (hi - lo))), k = Math.min((RL * 0.87) / ((hi - lo) / 2), (RW * 0.80) / wide);      // oval table, the long side of the city lies east-west on it: north is left
  for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.5, p = Math.cos(a) * RL, q = Math.sin(a) * RW; b.tube([[X + p * 0.78, 0, Z + q * 0.78], [X + p * 0.62, 0.35, Z + q * 0.62], [X + p * 0.76, 0.66, Z + q * 0.76]], 0.12, { seg: 7, t: 'bark', c: BARK }); }
  b.lathe(X, 0, Z, [[0.88, Y - 0.14], [0.975, Y - 0.1], [1, Y], [0.975, Y + 0.09], [0.92, Y + 0.09], [0.9, Y + 0.01]], { seg: 36, rx: RL, rz: RW, m: 1, t: 'bark', c: 0xc08850 }); b.disc(X, Y - 0.13, Z, 0.9, { seg: 20, rx: RL, rz: RW, down: true, t: 'lobby_plank', c: DARK });
  b.disc(X, Y + 0.02, Z, 0.915, { seg: 36, rx: RL, rz: RW, c: 0x2fa9c4 }); b.push().move(X, Y + 0.02, Z).rotY(Math.PI / 2).scale(k, k, k).move(0, 0, -mz);
  for (const g of L.BLOCKS) b.box(g.x, -4, g.z, g.x1 - g.x0, 14, g.z1 - g.z0, { c: g.kind === 'site' ? 0xe0b060 : 0xe9ddc2, no: 'b' }); for (const g of L.GAPS) b.quad([g.x0, 6, g.z1], [g.x1, 6, g.z1], [g.x1, 6, g.z0], [g.x0, 6, g.z0], { c: 0x8d8b90 });
  b.box(0, 0, 0, 300, 13, 380, { c: 0x7cc04e, no: 'b' }); b.disc(-42, 14, -3, 30, { rx: 1.9, seg: 12, c: 0x3fb4cc }); b.disc(-20, 14, 95, 26, { rx: 3, seg: 12, c: 0x3fb4cc }); for (let i = 0; i < 22; i++) { const a = i * 2.4, r = 40 + (i % 5) * 26; b.blob(Math.cos(a) * r, 22, Math.sin(a) * r * 1.2, 15, 14, 15, { seg: 5, rings: 3, c: GREENS[i % 4] }); }
  const TONE = [0xf3d9ab, 0xe39a6a, 0xd9785a, 0xbfd3d6, 0xe9c27c, 0xc9b6a2]; const N = 1 + Math.floor(L.LOTS.length / 560), last = new Map();      // a long city: low houses side by side become one box, so the table stays cheap
  const sets = []; for (const l of L.LOTS) { const key = l.block + (l.z < L.BLOCKS[l.block].z ? 'n' : 's'), q = last.get(key); if (N > 1 && l.h < 60 && q && q.n < 4 && q.h < 60 && Math.abs(q.z0 - l.z0) < 2 && Math.abs(q.z1 - l.z1) < 2) { q.x0 = Math.min(q.x0, l.x0); q.x1 = Math.max(q.x1, l.x1); q.h = Math.max(q.h, l.h); q.n++; } else { const g = { x0: l.x0, x1: l.x1, z0: l.z0, z1: l.z1, h: l.h, id: l.id, seed: l.seed, n: 1 }; sets.push(g); last.set(key, g); } }
  for (const g of sets) { const l = { ...g, x: (g.x0 + g.x1) / 2, z: (g.z0 + g.z1) / 2, w: g.x1 - g.x0, d: g.z1 - g.z0 }; b.box(l.x, 8, l.z, l.w * 0.94, l.h * 1.05, l.d * 0.94, { c: l.h > 70 ? [0x7fc0d8, 0x9fd0dc, 0xe6d2a8, 0x86a9c9][l.id % 4] : TONE[l.seed % 6], no: 'b', ao0: 0.6, top: { c: 0xfff0d2 } }); }
  for (const [x, z, w, d] of [[-612, 0, 40, 330], [628, 0, 60, 16], [628, 90, 60, 16], [628, -90, 60, 16]]) b.box(x, -4, z, w, 8, d, { c: x < 0 ? 0xf2dca0 : 0xb98a5a, no: 'b' }); for (const q of L.BRIDGES) if (q.ax === 'x') b.box((q.from + q.dir * 660) / 2, 4, q.c, Math.abs(q.dir * 660 - q.from), 7, 20, { c: 0xd9d2c4 });
  b.pop(); for (const [x, z, h, c] of [[-31, 234, 40, 0x35b8ff], [34, 118, 24, 0x59eb61], [-60, -320, 170, 0x6b85ff], [-610, 40, 10, 0xffc740], [600, -30, 12, 0x2edbd6], [150, 10, 26, 0xff6b5c], [-317, 150, 60, 0xff8f29], [0, 860, hi > 1000 ? 130 : -900, 0xdb73ff]]) { if (h < 0) continue; const a = X + (z - mz) * k, d = Z - x * k, y = Y + 0.03 + h * k; b.tube([[a, y, d], [a, y + 0.16, d]], 0.008, { seg: 3, c: 0xfff4d8 }); b.blob(a, y + 0.2, d, 0.045, 0.055, 0.045, { seg: 7, rings: 5, c, glow: 0.9 }); }
  for (const [u, v] of [[0.95, 0.36], [0.72, 0.7], [0.4, 0.94]].map(([p, q]) => [p * RL, q * RW])) S(X - u, 0, Z - v, X + u, Y + 0.08, Z + v, true);
}

/** Name board: a plank with round ends, on two ropes. The writing is drawn by signs.js, 6 cm in front of its middle. */
export function plank(b, x, y, z, w, h, ropes = true) { b.box(x, y - h / 2, z, w - h * 0.7, h, 0.09, { t: 'lobby_plank', c: 0xc98f50, bevel: 0.02 }); for (const s of [-1, 1]) { b.push().move(x + s * (w - h * 0.7) / 2, y, z - 0.045).rotX(Math.PI / 2); b.cyl(0, 0, 0, h / 2, h / 2, 0.09, { seg: 20, t: 'lobby_plank', c: 0xc98f50, cap: 'tb' }); b.pop(); if (ropes) b.tube([[x + s * w * 0.36, y + h / 2 - 0.03, z], [x + s * w * 0.36, y + h / 2 + 0.45, z - 0.1]], 0.03, { seg: 5, t: 'rope', c: ROPE }); } }
export function props(b, S, lamps) {
  // rugs
  b.disc(0, 0.02, 5.4, 2.2, { seg: 48, t: 'lobby_rug', uv: [0, 0, 1, 1] }); b.disc(0, 0.02, -11.6, 3.0, { seg: 56, t: 'lobby_rug', uv: [0, 0, 1, 1] }); for (let i = 0; i < 7; i++) { const a = i * 0.898 + 0.2, x = Math.cos(a) * 2.5, z = -11.6 + Math.sin(a) * 2.5; b.lathe(x, 0, z, [[0.36, 0], [0.3, 0.12], [0.31, 0.4]], { seg: 16, t: 'bark', c: BARK, ao0: 0.6 }); b.lathe(x, 0.38, z, [[0.3, 0], [0.44, 0.05], [0.42, 0.14], [0.01, 0.2]], { seg: 18, t: 'plaster', c: [RED, SUNNY, TEAL][i % 3] }); S(x - 0.34, 0, z - 0.34, x + 0.34, 0.54, z + 0.34, true); } b.disc(8.2, 0.02, 2.7, 2.2, { seg: 48, t: 'lobby_rug', uv: [0, 0, 1, 1] });
  // lounge under the east deck: bean bags round a stump table
  for (const [x, z, c, r] of [[6.75, 3.3, RED, 0.6], [8.6, 4.05, SUNNY, 0.56], [6.9, 1.5, TEAL, 0.58], [9.9, 2.9, 0x8a6bc4, 0.55]]) { const a = Math.atan2(8.2 - x, 2.6 - z); b.at(x, 0, z, a, (q) => { q.lathe(0, 0, 0, [[r * 0.8, 0], [r * 1.02, r * 0.22], [r * 0.98, r * 0.5], [r * 0.66, r * 0.72], [0.01, r * 0.66]], { seg: 14, t: 'plaster', c, ao0: 0.55, rz: 1.05 }); q.blob(0, r * 0.82, -r * 0.42, r * 0.8, r * 0.62, r * 0.46, { seg: 12, rings: 7, t: 'plaster', c, lump: 0.06, ao0: 0.7 }); q.blob(0, r * 1.45, -r * 0.5, 0.07, 0.07, 0.07, { seg: 6, rings: 4, c: CREAM }); }); S(x - r * 0.8, 0, z - r * 0.8, x + r * 0.8, r * 0.7, z + r * 0.8, true); }
  b.lathe(8.3, 0, 2.55, [[0.5, 0], [0.42, 0.12], [0.4, 0.34], [0.5, 0.42]], { seg: 14, t: 'bark', c: BARK, ao0: 0.6 }); b.disc(8.3, 0.42, 2.55, 0.5, { seg: 14, t: 'lobby_plank', c: HONEY }); S(7.9, 0, 2.15, 8.7, 0.42, 2.95, true); bananas(b, 8.2, 0.42, 2.6, 0.7, 6);
  for (const [x, z, c] of [[8.55, 2.3, 0x8a5b38], [8.5, 2.75, 0x9a6840]]) { b.blob(x, 0.52, z, 0.1, 0.1, 0.1, { seg: 8, rings: 5, t: 'bark', c }); b.tube([[x, 0.58, z], [x + 0.05, 0.76, z]], 0.012, { seg: 4, c: RED }); }
  // crates with bananas at the walls
  for (const [x, z, s, r, y] of [[5.4, -15.6, 0.8, 0.2, 0], [6.35, -15.3, 0.72, -0.3, 0], [5.8, -15.5, 0.66, 0.5, 0.8], [-5.6, -15.5, 0.8, -0.2, 0], [-6.5, -15.2, 0.62, 0.3, 0], [8.9, 14.2, 0.72, 0.4, 0], [-8.6, 14.3, 0.8, 0.15, 0], [-9.45, 13.9, 0.66, -0.3, 0]]) crate(b, S, x, y, z, s, r);
  for (const [x, y, z, a] of [[6.35, 0.72, -15.3, 0], [5.8, 1.46, -15.5, 2], [-5.6, 0.8, -15.5, 1], [8.9, 0.72, 14.2, 3], [-8.6, 0.8, 14.3, 4]]) { bananas(b, x, y, z, a, 6); bananas(b, x + 0.05, y + 0.02, z - 0.08, a + 2.6, 5); }
  // mushrooms by the roots glow a little
  for (const [x, z, s] of [[2.9, 1.5, 1], [3.25, 1.75, 0.7], [-3.0, 1.35, 1.1], [-3.3, 1.8, 0.65]]) { b.cyl(x, 0, z, 0.05 * s, 0.04 * s, 0.2 * s, { seg: 6, c: CREAM }); b.blob(x, 0.18 * s, z, 0.15 * s, 0.13 * s, 0.15 * s, { seg: 9, rings: 4, half: true, c: 0xffa14d, glow: 0.55 }); }
  void lamps;
}

