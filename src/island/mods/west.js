// West shore: lighthouse + keeper's house, two boardwalks with beach shops, the small airfield.
// The small helpers at the top (Frame, gable, awning, boulder ...) are also used by docks.js.
import { rng } from '../layout.js';

export const C = {
  white: 0xf1ebdd, cream: 0xe9dcc0, coral: 0xd4583e, red: 0xc94a38, teal: 0x58ab9c, mint: 0x9ccfb0, sky: 0x74b3d0, blue: 0x3f7fa8, navy: 0x35506b,
  ochre: 0xe6a94a, yellow: 0xeebd4e, rose: 0xe39a96, wood: 0xa8764a, woodL: 0xc39564, woodD: 0x7b5435, rope: 0xd9bf8c, stone: 0xd8cbb0,
  dark: 0x4a4f55, metal: 0x8c99a5, leaf: 0x4f9a4c, rock: 0xb08d6c, lamp: 0xffd98a, paint: 0xf3eee0, glass: 0x6fa9c4,
};
export const DECKS = [0xb07c4e, 0xa87349, 0xb98657, 0x9f6b42, 0xb37f55, 0xc08e5f];
const PI = Math.PI;

/** A local place: draw with f.base(b=>…) / f.near(b=>…), collide with f.solid(local box). Front is local +Z. */
export class Frame {
  constructor(w, x, y, z, ry = 0) { Object.assign(this, { w, x, y, z, ry }); }
  base(fn) { this.w.base(this.x, this.z).at(this.x, this.y, this.z, this.ry, fn); return this; }
  near(fn) { this.w.near(this.x, this.z).at(this.x, this.y, this.z, this.ry, fn); return this; }
  pt(x, z) { const c = Math.cos(this.ry), s = Math.sin(this.ry); return [this.x + c * x + s * z, this.z - s * x + c * z]; }
  put(name, x, y, z, ry = 0, s = 1, o) { const [X, Z] = this.pt(x, z); this.w.put(name, X, this.y + y, Z, this.ry + ry, s, o); }
  sub(x, y, z, ry = 0) { const [X, Z] = this.pt(x, z); return new Frame(this.w, X, this.y + y, Z, this.ry + ry); }
  /** Local box → world boxes. Turned frames get a patchwork of small boxes. */
  solid(x0, y0, z0, x1, y1, z1) {
    const q = this.ry / (PI / 2);
    if (Math.abs(q - Math.round(q)) < 1e-4) { const a = this.pt(x0, z0), b = this.pt(x1, z1); this.w.solid(a[0], this.y + y0, a[1], b[0], this.y + y1, b[1]); return; }
    const cell = 1.5, nx = Math.max(1, Math.round((x1 - x0) / cell)), nz = Math.max(1, Math.round((z1 - z0) / cell)), hx = (x1 - x0) / nx / 2, hz = (z1 - z0) / nz / 2, c = Math.abs(Math.cos(this.ry)), s = Math.abs(Math.sin(this.ry)), k = 0.86;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const [X, Z] = this.pt(x0 + hx * (2 * i + 1), z0 + hz * (2 * j + 1)), ex = (c * hx + s * hz) * k, ez = (s * hx + c * hz) * k; this.w.solid(X - ex, this.y + y0, Z - ez, X + ex, this.y + y1, Z + ez); }
  }
}
/** Gable roof, ridge along X, centred on (cx, cz): thick slabs, closed gable walls (gw = gable options). */
export function gable(b, cx, y, cz, w, d, rise, o, gw, over = 0.45, th = 0.16) {
  const X0 = cx - w / 2 - over, X1 = cx + w / 2 + over, k = rise / (d / 2), ze = d / 2 + over, ye = y - over * k, yr = y + rise, E = { ...o, t: 'plain', ao: 0.92, ...(o.edge || {}) }, e = th * Math.hypot(1, k);
  for (const s of [1, -1]) {
    const P = (x, z, up) => [s > 0 ? x : cx * 2 - x, up, cz + s * z];
    b.quad(P(X0, ze, ye + e), P(X1, ze, ye + e), P(X1, 0, yr + e), P(X0, 0, yr + e), o);
    b.quad(P(X0, ze, ye), P(X1, ze, ye), P(X1, ze, ye + e), P(X0, ze, ye + e), E);
    b.quad(P(X0, 0, yr), P(X1, 0, yr), P(X1, ze, ye), P(X0, ze, ye), { ...E, ao: 0.6 });
    b.quad(P(X1, ze, ye), P(X1, 0, yr), P(X1, 0, yr + e), P(X1, ze, ye + e), E);
    b.quad(P(X0, 0, yr), P(X0, ze, ye), P(X0, ze, ye + e), P(X0, 0, yr + e), E);
  }
  if (gw) { const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2; b.quad([x1, y, z1], [x1, y, z0], [x1, yr, cz], [x1, yr, cz], gw); b.quad([x0, y, z0], [x0, y, z1], [x0, yr, cz], [x0, yr, cz], gw); }
}
/** Cloth awning on a wall at z, sticking out to +Z. */
export function awning(b, cx, y, z, w, out, drop, o) {
  const x0 = cx - w / 2, x1 = cx + w / 2, zo = z + out, yo = y - drop, u = { ...o, ao: 0.7 };
  b.quad([x0, yo, zo], [x1, yo, zo], [x1, y, z], [x0, y, z], o).quad([x0, y - 0.03, z], [x1, y - 0.03, z], [x1, yo - 0.03, zo], [x0, yo - 0.03, zo], u);
  b.quad([x0, yo - 0.26, zo], [x1, yo - 0.26, zo], [x1, yo, zo], [x0, yo, zo], o).quad([x1, yo - 0.26, zo], [x0, yo - 0.26, zo], [x0, yo, zo], [x1, yo, zo], u);
}
/** One flat-shaded triangle. */
function flatTri(b, p, q, s, o, uv, k = () => 1) {
  const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [s[0] - p[0], s[1] - p[1], s[2] - p[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1, N = n.map((a) => a / l), i = b.vertexCount;
  for (const t of [p, q, s]) { const [a, c] = uv ? uv(t) : [0, 0]; b.vert(t, N, a, c, o, k(t)); } b.tri(i, i + 1, i + 2);
}
/** Chunky faceted boulder. */
export function boulder(b, x, y, z, rx, ry, rz, seed, o = {}) {
  const r = rng(seed * 7 + 3), seg = o.seg || 7, P = [], a0 = r() * 6, O = { t: 'rock', c: C.rock, ...o };
  for (const [k, h] of [[1, 0], [1.02, 0.38], [0.8, 0.78], [0.38, 1]]) { const ring = []; for (let j = 0; j < seg; j++) { const a = a0 + (j / seg) * PI * 2, q = k * (0.84 + r() * 0.3); ring.push([x + Math.cos(a) * rx * q, y + ry * (h + (h ? (r() - 0.5) * 0.14 : 0)), z - Math.sin(a) * rz * q]); } P.push(ring); }
  const uv = (t) => [(t[0] + t[2] * 0.6) / 5, (t[1] * 1.2 + t[2] * 0.5) / 5], T = (p, q, s, k) => flatTri(b, p, q, s, O, uv, (t) => (t[1] < y + ry * 0.2 ? 0.62 : k));
  for (let i = 0; i < 3; i++) for (let j = 0; j < seg; j++) { const p = P[i][j], q = P[i][(j + 1) % seg], s = P[i + 1][(j + 1) % seg], t = P[i + 1][j], k = 0.88 + r() * 0.12; T(p, q, s, k); T(p, s, t, k); }
  for (let j = 0; j < seg; j++) T(P[3][j], P[3][(j + 1) % seg], [x, y + ry * 1.04, z], 1);
}
/** Round wooden post with a lighter top; rope wrap round it. */
export function piling(b, x, y0, z, h, r, c = C.wood) { b.cyl(x, y0, z, r * 1.06, r * 0.96, h, { c, t: 'bark', m: 1.4, seg: 8, ao0: 0.6, top: { c: 0xd9b587, t: 'plain' } }); }
export function ropeWrap(b, x, y, z, r, n = 3) { b.lathe(x, y, z, [[r * 1.02, 0], [r * 1.2, 0.05], [r * 1.2, 0.09 * n], [r * 1.02, 0.09 * n + 0.05]], { c: C.rope, t: 'rope', m: 0.3, seg: 8 }); }
const sag = (p, q, d, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - d * 4 * t * (1 - t), p[2] + (q[2] - p[2]) * t]; });
/** Hanging rope between two points. */
export function sagRope(b, p, q, d, r = 0.045, n = 5) { b.tube(sag(p, q, d, n), r, { c: C.rope, t: 'rope', seg: 5, shadow: false }); }
/** Bunting: little flags on a string. */
export function bunting(b, p, q, d, n = 9) {
  const P = sag(p, q, d, n), K = [C.coral, C.yellow, C.teal, C.white, C.sky, C.rose]; b.tube(P, 0.02, { c: C.white, seg: 3, shadow: false });
  for (let i = 0; i < n; i++) { const a = P[i], e = P[i + 1], L = (t) => [0, 1, 2].map((k) => a[k] + (e[k] - a[k]) * t), m = L(0.5), o = { c: K[i % 6], sway: 0.2, shadow: false }; m[1] -= 0.44; flatTri(b, L(0.1), m, L(0.9), o); flatTri(b, L(0.9), m, L(0.1), o); }
}
/** Sign board 4:1 facing +Z reading COMING SOON (k = 0..3 colour way), framed. */
export function soonSign(b, x, y, z, w, k = 0) { const h = w / 4, e = z + 0.085; b.box(x, y - h / 2 - 0.08, z, w + 0.2, h + 0.16, 0.1, { c: C.woodD, t: 'wood', bevel: 0.03 }); b.quad([x - w / 2, y - h / 2, e], [x + w / 2, y - h / 2, e], [x + w / 2, y + h / 2, e], [x - w / 2, y + h / 2, e], { t: 'soon', uv: [0, k * 0.25, 1, k * 0.25 + 0.25] }); }
const iconUV = (col, row) => [col / 4 + 0.01, 1 - (row + 1) / 4 + 0.01, (col + 1) / 4 - 0.01, 1 - row / 4 - 0.01];
/** Square picture sign from the icons tile: col, row from the top. */
export function iconSign(b, x, y, z, s, col, row, c = C.white) { const e = z + 0.085, h = s / 2; b.box(x, y - h - 0.07, z, s + 0.14, s + 0.14, 0.1, { c, bevel: 0.04 }); b.quad([x - h, y - h, e], [x + h, y - h, e], [x + h, y + h, e], [x - h, y + h, e], { t: 'icons', uv: iconUV(col, row) }); }
/** Framed window plate on a wall at z = 0, bottom middle at (x, y). */
export function pane(b, x, y, z, w, h, frame = C.white, glass = C.glass) { b.box(x, y, z, w, h, 0.18, { c: frame, bevel: 0.04 }); b.box(x, y + 0.14, z + 0.07, w - 0.28, h - 0.28, 0.1, { c: glass, no: 'bn' }); b.box(x, y + 0.14, z + 0.1, 0.09, h - 0.28, 0.1, { c: frame, no: 'bn' }); }
export function lifebuoy(b, x, y, z, R = 0.45) { for (let k = 0; k < 4; k++) b.tube(Array.from({ length: 4 }, (_, i) => { const a = (k * 3 + i) / 6 * PI + 0.26; return [x + Math.cos(a) * R, y + Math.sin(a) * R, z]; }), R * 0.27, { c: k % 2 ? C.white : C.coral, seg: 6 }); }
export function anchor(b, h, c) {
  b.box(0, 0.15 * h, 0, 0.13 * h, 0.72 * h, 0.12 * h, { c, t: 'metal', bevel: 0.02 }); b.box(0, 0.66 * h, 0, 0.5 * h, 0.11 * h, 0.13 * h, { c: C.woodL, t: 'wood', bevel: 0.02 });
  b.tube(Array.from({ length: 9 }, (_, i) => { const a = PI * (1.08 + 0.84 * i / 8); return [Math.cos(a) * 0.4 * h, 0.5 * h + Math.sin(a) * 0.42 * h, 0]; }), (t) => h * (0.045 + 0.03 * Math.sin(t * PI)), { c, seg: 6 });
  for (const s of [1, -1]) b.push().move(s * 0.4 * h, 0.4 * h, 0).rotZ(s * -0.35).lathe(0, 0, 0, [[0.11 * h, 0], [0.01, 0.2 * h]], { c, seg: 4 }).pop();
  b.tube(Array.from({ length: 8 }, (_, i) => [Math.cos(i / 4 * PI) * 0.09 * h, 0.95 * h + Math.sin(i / 4 * PI) * 0.09 * h, 0]), 0.03 * h, { c, seg: 5, closed: true });
}
export function lanternPost(f, x, z, y, ry = 0) { f.near((q) => q.at(x, y, z, ry, (b) => { b.cyl(0, 0, 0, 0.14, 0.1, 3.3, { t: 'wood', c: C.woodD, seg: 7, ao0: 0.7 }); b.blob(0, 3.4, 0, 0.14, 0.14, 0.14, { c: C.yellow, seg: 6, rings: 4 }); b.box(0, 2.85, 0.35, 0.1, 0.1, 0.8, { c: C.woodD }); b.box(0, 2.3, 0.6, 0.28, 0.38, 0.28, { c: C.lamp, glow: 0.85, bevel: 0.05 }); b.box(0, 2.68, 0.6, 0.38, 0.1, 0.38, { c: C.dark }); })); f.solid(x - 0.14, y, z - 0.14, x + 0.14, y + 3.4, z + 0.14); }

// ================================================================ lighthouse
const LH = { x: -494, z: 8, y: 1.7 }, GARDEN = { x: -494, z: 14, rx: 11, rz: 17 };       // y = lawn height
function lighthouse(w) {
  const { x, z, y } = LH, b = w.base(x, z), n = w.near(x, z), r = rng(881);
  const ring = (k, N = 22) => Array.from({ length: N }, (_, i) => { const a = (i / N) * PI * 2, q = k * (1 + 0.05 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 5)); return [GARDEN.x + Math.cos(a) * GARDEN.rx * q, GARDEN.z + Math.sin(a) * GARDEN.rz * q]; });
  b.prism(ring(0.97), -1.2, y, { t: 'rock', c: C.rock, ao0: 0.6, smooth: true, top: { t: 'grass', c: 0x86b858, ao: 1 } });
  for (let i = 0; i < 25; i++) {
    const a = (i / 25) * PI * 2 + (r() - 0.5) * 0.1, east = Math.cos(a) > 0.75, s = east ? 1.2 + r() * 0.4 : 1.7 + r() * 1.0, X = GARDEN.x + Math.cos(a) * (GARDEN.rx * 0.98 + (east ? -0.2 : 0.4)), Z = GARDEN.z + Math.sin(a) * (GARDEN.rz * 0.98 + 0.3);
    if (Math.abs(a - PI * 1.5) < 0.2 || (east && Math.abs(Z - 13) < 2.6)) continue;         // steps
    boulder(b, X, -0.9, Z, s, 2.3 + r() * 0.8, s * (0.9 + r() * 0.3), i + 1, { c: [0xb08d6c, 0xa5846a, 0xba9a78][i % 3] }); w.solid(X - s * 0.7, -1, Z - s * 0.7, X + s * 0.7, 1.75, Z + s * 0.7);
  }
  for (const [X, Z, s, h] of [[-510, 2, 1.9, 2], [-512.5, 12, 1.2, 1.2], [-509.5, 27, 1.6, 1.5], [-516, 20, 2.4, 2.6], [-519, 6, 1.5, 1.7], [-505, 35, 1.5, 1.4], [-514, -9, 2.1, 2.2], [-523, 28, 2.8, 2.6], [-506.5, -7, 1.1, 1]]) { const sea = X < -512, g = sea ? -2.6 : -0.9; boulder(b, X, g, Z, s, h + (sea ? 1.6 : 0.6), s * 0.9, Math.round(-X + Z), { c: sea ? 0x9b7f66 : C.rock }); w.solid(X - s * 0.7, g, Z - s * 0.6, X + s * 0.7, g + (h + 1) * 0.85, Z + s * 0.6); }
  for (let i = 0; i < 7; i++) { const a = i * 2 / 7 - 1, zm = a + 1 / 7, hw = Math.sqrt(1 - zm * zm) * GARDEN.rx * 0.95; w.solid(GARDEN.x - hw, -1.2, GARDEN.z + a * GARDEN.rz, GARDEN.x + hw, y, GARDEN.z + (a + 2 / 7) * GARDEN.rz); }
  // tower: stripes, the red ones stand out a little so the colour edges read as shape
  const R = (h) => 4.1 - 1.35 * Math.pow(h / 18.6, 0.8), S = 20, bands = [1.7, 5.1, 8.5, 11.9, 15.3, 18.6];
  b.lathe(x, y, z, [[4.75, 0], [4.75, 0.5], [4.5, 0.62], [4.45, 1.5], [4.1, 1.7]], { t: 'stone', c: 0xb7836a, seg: S, ao0: 0.65, flat: true });
  for (let i = 0; i < 5; i++) { const a = bands[i], e = bands[i + 1], k = i % 2 ? 0.1 : 0; b.lathe(x, y, z, [[R(a) - 0.02, a], [R(a) + k, a + 0.1], [R((a + e) / 2) + k, (a + e) / 2], [R(e) + k, e - 0.1], [R(e) - 0.02, e]], { t: 'plaster', c: i % 2 ? C.red : C.white, seg: S, ao0: i ? 0.96 : 0.82 }); }
  const G = y + 18.6, g = G + 1.6;                                              // corbel, gallery floor
  b.lathe(x, G, z, [[2.75, 0], [2.95, 0.25], [3.1, 0.5], [4.1, 1.15], [4.25, 1.2], [4.25, 1.6]], { t: 'plaster', c: C.red, seg: S, ao0: 0.8 }); b.disc(x, g, z, 4.25, { r0: 1.9, seg: S, t: 'concrete', c: 0xb9b0a2 });
  b.lathe(x, g, z, [[2.05, 0], [2.05, 0.8], [2.2, 0.85], [2.2, 1.0], [0.6, 1.0]], { t: 'plaster', c: C.red, seg: 16, flat: true });
  b.lathe(x, g + 1, z, [[0.75, 0], [1.05, 0.5], [1.15, 1.1], [1.05, 1.7], [0.7, 2.2]], { c: 0xffe3a0, glow: 0.85, seg: 12 });       // the great lamp
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 4 * PI; b.at(x + Math.cos(a) * 1.95, g + 1, z - Math.sin(a) * 1.95, a, (q) => q.box(0, 0, 0, 0.2, 2.3, 0.2, { c: C.white, no: 'tb' })); }
  b.lathe(x, g + 3.25, z, [[0.1, 0], [2.55, 0], [2.6, 0.22], [2.2, 0.55], [1.75, 1.15], [1.05, 1.65], [0.35, 1.9], [0.3, 2.15], [0.34, 2.3], [0.16, 2.55], [0.05, 3.5]], { t: 'metal', c: C.red, seg: 16 });
  for (let i = 0; i < 4; i++) n.lathe(x, g + 1.3 + i * 0.42, z, [[1.1, 0], [1.28, 0.1], [1.1, 0.2]], { c: 0xfff0c4, glow: 0.9, seg: 12 });
  const circ = (rad, yy, N) => Array.from({ length: N }, (_, i) => [x + Math.cos(i / N * PI * 2) * rad, yy, z + Math.sin(i / N * PI * 2) * rad]);
  n.tube(circ(2.02, g + 2.15, 16), 0.06, { c: C.white, seg: 4, closed: true });
  b.tube(circ(4.05, g + 1.05, 16), 0.08, { c: C.white, seg: 4, closed: true }); for (const [X, , Z] of circ(4.05, 0, 16)) b.cyl(X, g, Z, 0.07, 0.07, 1.05, { c: C.white, seg: 4, cap: '' });
  n.tube(circ(4.05, g + 0.55, 16), 0.045, { c: C.white, seg: 4, closed: true });
  for (let i = 0; i < 12; i++) n.at(x, G + 0.25, z, i / 6 * PI, (q) => { q.box(3.3, 0, 0, 0.75, 0.2, 0.22, { c: C.white, bevel: 0.04 }); q.box(3.5, 0.2, 0, 0.8, 0.55, 0.22, { c: C.white, bevel: 0.04 }); });
  const win = (q) => { q.box(0, -0.12, 0.08, 1.15, 0.14, 0.45, { c: C.stone, bevel: 0.03 }); q.box(0, 0, 0.05, 1.0, 1.25, 0.22, { c: C.stone }); q.quad([-0.33, 0.12, 0.175], [0.33, 0.12, 0.175], [0.33, 1.25, 0.175], [-0.33, 1.25, 0.175], { c: 0x4b7897 }); q.push().move(0, 1.25, 0).rotX(PI / 2); q.cyl(0, -0.06, 0, 0.5, 0.5, 0.22, { c: C.stone, seg: 8, arc: [0, PI] }); q.disc(0, 0.175, 0, 0.33, { c: 0x4b7897, seg: 8, arc: [0, PI] }); q.pop(); q.box(0, 0.12, 0.17, 0.08, 1.4, 0.06, { c: C.white }); q.box(0, 0.7, 0.17, 0.66, 0.08, 0.06, { c: C.white }); };
  for (const [h, a] of [[7.1, -PI / 2], [13.3, -PI / 2], [10.3, 0.6], [16.2, 2.6], [10.3, PI - 0.5], [4.6, 0.9], [14, PI / 2], [6, PI]]) { const rr = R(h) - 0.02; n.at(x + Math.sin(a) * rr, y + h, z + Math.cos(a) * rr, a, (q) => { q.push().rotX(-0.06); win(q); q.pop(); }); }
  const door = new Frame(w, x - 4.15, y, z, -PI / 2);
  door.base((q) => { q.box(0, 0, 0, 2.1, 2.95, 1.1, { t: 'stone', c: C.stone, bevel: 0.08, ao0: 0.7 }); gable(q, 0, 2.95, 0.15, 2.2, 1.3, 0.55, { c: 0xd2623f, t: 'rooftile' }, { c: C.stone }, 0.15, 0.16); });
  door.near((q) => { q.box(0, 0.35, 0.52, 1.2, 2.15, 0.16, { t: 'wood', c: 0x9b5f38, bevel: 0.04 }); q.blob(0.4, 1.35, 0.64, 0.08, 0.08, 0.08, { c: C.yellow, seg: 6, rings: 4 }); q.box(0, 0, 0.95, 2.4, 0.35, 0.9, { t: 'stone', c: C.stone, bevel: 0.06 }); q.box(0, 0, 1.7, 2.8, 0.18, 0.7, { t: 'stone', c: C.stone, bevel: 0.05 }); q.box(0.85, 2.1, 0.66, 0.26, 0.4, 0.26, { c: C.lamp, glow: 0.8, bevel: 0.06 }); });
  door.solid(-1.05, 0, -0.5, 1.05, 3.1, 0.6); door.solid(-1.2, 0, 0.5, 1.2, 0.35, 1.45);
  for (let h = 1, k = 0; h < 18.4; h += 0.6, k++) { const zz = z + R(h) + (h < 1.7 ? 0.75 : 0.22); n.bar([x - 0.36, y + h, zz], [x + 0.36, y + h, zz], 0.1, { c: C.dark }); for (const s of [-0.36, 0.36]) n.box(x + s, y + h - 0.05, zz - 0.15, 0.1, 0.1, 0.35, { c: C.dark, no: 'sn' }); if (k % 2) w.solid(x - 0.4, y + h - 0.06, zz - 0.2, x + 0.4, y + h + 0.06, zz + 0.05); }
  const stack = (rad, y0, y1) => { const a = rad * 0.92, c = rad * 0.39, d = rad * 0.7; w.solid(x - a, y0, z - c, x + a, y1, z + c); w.solid(x - c, y0, z - a, x + c, y1, z + a); w.solid(x - d, y0, z - d, x + d, y1, z + d); };
  stack(4.7, y, y + 1.6); for (let i = 0; i < 5; i++) stack(R((bands[i] + bands[i + 1]) / 2), y + bands[i], y + bands[i + 1]);
  stack(3.2, G, G + 1); stack(4.4, G + 1.1, g); stack(2.1, g, g + 1); stack(1.3, g + 1, g + 3.3); stack(2.6, g + 3.25, g + 3.7); stack(1.6, g + 3.7, g + 4.9);
  for (let i = 0; i < 12; i++) { const a = i / 6 * PI, X = x + Math.cos(a) * 4.05, Z = z + Math.sin(a) * 4.05, q = 0.14 + 0.75 * Math.abs(Math.sin(a)), v = 0.14 + 0.75 * Math.abs(Math.cos(a)); w.solid(X - q, g, Z - v, X + q, g + 1.1, Z + v); }
  // slow, faint light beam (both ways)
  w.custom((THREE, group, view) => {
    const geo = new THREE.CylinderGeometry(3.2, 0.5, 34, 14, 1, true); geo.translate(0, 18, 0); geo.rotateZ(-PI / 2); const back = geo.clone().rotateY(PI), all = new THREE.BufferGeometry(), k = geo.attributes.position.count;
    all.setAttribute('position', new THREE.BufferAttribute(new Float32Array([...geo.attributes.position.array, ...back.attributes.position.array]), 3)); all.setIndex([...geo.index.array, ...[...back.index.array].map((i) => i + k)]);
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float d; void main(){ d = abs(position.x); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float d; void main(){ gl_FragColor = vec4(1.0, 0.86, 0.55, 0.14 * pow(max(0.0, 1.0 - d / 35.0), 1.6)); }' });
    const m = new THREE.Mesh(all, mat); m.position.set(x, g + 2.1, z); group.add(m); view.onFrame((t) => { m.rotation.y = t * 0.35; });
  });
  keeper(w, r);
}
function keeper(w, r) {
  const y = LH.y, f = new Frame(w, -494.5, y, 21.5, -PI / 2), W = 8.6, D = 6.4, H = 3.1, roof = { t: 'rooftile', c: 0xd2623f, edge: { c: 0xb9502f } };     // front looks west to the sea
  f.base((b) => {
    b.box(0, 0, 0, W + 0.3, 0.35, D + 0.3, { t: 'stone', c: 0xbfae93, ao0: 0.7, no: 'b' }); b.box(0, 0.35, 0, W, H - 0.35, D, { t: 'plaster', c: C.white, ao0: 0.85, no: 'tb' });
    gable(b, 0, H, 0, W, D, 2.5, roof, { t: 'plaster', c: C.white }, 0.5, 0.22);
    b.box(2.5, H + 0.9, -1.4, 1.1, 2.9, 1.1, { t: 'brick', c: 0xb5654a, no: 'b' }); b.box(2.5, H + 3.8, -1.4, 1.4, 0.25, 1.4, { c: C.stone, bevel: 0.05 }); b.cyl(2.5, H + 4.05, -1.4, 0.25, 0.2, 0.4, { c: 0xb9502f, seg: 8 });
    b.box(-1.6, 0.35, D / 2 + 0.02, 1.5, 2.45, 0.22, { c: C.stone, bevel: 0.05 }); gable(b, -1.6, 2.95, D / 2 + 0.5, 2.0, 1.4, 0.6, roof, { c: C.white }, 0.12, 0.14);
  });
  f.near((b) => {
    b.tube([[-W / 2 - 0.5, H + 2.78, 0], [W / 2 + 0.5, H + 2.78, 0]], 0.17, { t: 'rooftile', c: 0xc4532f, seg: 6 });
    const dz = D / 2 + 0.14; b.box(-1.6, 0.35, dz, 1.15, 2.15, 0.14, { t: 'wood', c: 0x4b86ad, bevel: 0.04 }); b.box(-1.6, 1.65, dz + 0.06, 0.6, 0.55, 0.06, { c: 0xffe2a0, glow: 0.35 }); b.blob(-1.18, 1.35, dz + 0.1, 0.07, 0.07, 0.07, { c: C.yellow, seg: 6, rings: 4 });
    for (const x of [-2.45, -0.75]) b.bar([x, 2.95, D / 2 + 1.1], [x, 2.3, D / 2 + 0.12], 0.13, { c: C.woodD });
    b.box(-1.6, 0, D / 2 + 0.75, 2.2, 0.3, 1.2, { t: 'stone', c: C.stone, bevel: 0.06 }); b.box(-0.45, 2.15, D / 2 + 0.15, 0.2, 0.32, 0.22, { c: C.lamp, glow: 0.85, bevel: 0.05 });
    const win = (x, z, ry) => b.at(x, 1.15, z, ry, (q) => {
      pane(q, 0, 0, 0, 1.45, 1.35); q.box(0, 0.64, 0.1, 1.2, 0.08, 0.1, { c: C.white, no: 'n' }); for (const a of [-1, 1]) q.box(a * 1.02, -0.02, 0.03, 0.5, 1.4, 0.1, { t: 'wood', c: 0x4b86ad, bevel: 0.03 });
      q.box(0, -0.42, 0.24, 1.5, 0.36, 0.42, { t: 'wood', c: C.wood, bevel: 0.05 }); for (let i = 0; i < 5; i++) q.blob((i - 2) * 0.29, 0.03, 0.26, 0.2, 0.17, 0.2, { t: 'leaf', m: 1, c: 0x63a64f, seg: 6, rings: 4 }); for (let i = 0; i < 6; i++) q.blob((i - 2.5) * 0.25, 0.14 + (i % 2) * 0.05, 0.36, 0.085, 0.085, 0.085, { c: [0xe8685a, 0xf2c14e, 0xf3eee0][i % 3], seg: 5, rings: 3 });
    });
    win(1.8, D / 2, 0); win(W / 2, 0.2, PI / 2); win(-W / 2, 0.2, -PI / 2); win(-2, -D / 2, PI); win(2, -D / 2, PI);
    for (const s of [1, -1]) b.push().move(s * (W / 2), H + 1.25, 0).rotZ(-s * PI / 2).cyl(0, 0, 0, 0.5, 0.48, 0.1, { c: C.white, seg: 12 }).disc(0, 0.13, 0, 0.36, { c: C.glass, seg: 12 }).pop();
    for (const x of [-W / 2 + 0.12, W / 2 - 0.12]) for (const z of [D / 2 - 0.1, -D / 2 + 0.1]) for (let i = 0; i < 5; i++) b.box(x, 0.36 + i * 0.54, z, i % 2 ? 0.62 : 0.42, 0.42, i % 2 ? 0.42 : 0.62, { c: i % 2 ? 0xcdbd9f : 0xd9cbb0 });
    b.at(-W / 2 - 0.1, 2.0, -2.3, -PI / 2, (q) => lifebuoy(q, 0, 0, 0.05, 0.45));
    for (let i = 0; i < 6; i++) b.push().move(W / 2 + 0.75, 0.2 + (i > 2 ? 0.3 : 0), -2.2 + (i % 3) * 0.36 + (i > 2 ? 0.18 : 0)).rotZ(PI / 2).cyl(0, -0.5, 0, 0.18, 0.18, 1, { t: 'bark', c: C.wood, seg: 7, cap: 'tb', top: { c: 0xd9b587 } }).pop();
  });
  f.solid(-W / 2, 0, -D / 2, W / 2, H, D / 2); for (let i = 0; i < 5; i++) { const q = (D / 2 + 0.45) * (1 - (i + 0.5) / 5); f.solid(-W / 2 - 0.45, H - 0.25 + i * 0.52, -q, W / 2 + 0.45, H + 0.35 + i * 0.52, q); }
  f.solid(1.9, H, -2, 3.1, H + 4.1, -0.8); f.solid(-2.7, 0, D / 2, -0.5, 0.3, D / 2 + 1.35);
  // picket fence round the lawn
  const b = w.near(GARDEN.x, GARDEN.z), N = 46; let prev = null;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * PI * 2, X = GARDEN.x + Math.cos(a) * GARDEN.rx * 0.83, Z = GARDEN.z + Math.sin(a) * GARDEN.rz * 0.87;
    if ((Math.cos(a) > 0.9 && Z < 15.5 && Z > 10.5) || Math.abs(a - PI * 1.5) < 0.17) { prev = null; continue; }
    b.box(X, y, Z, 0.2, 1.1, 0.2, { c: C.white, t: 'wood', ao0: 0.7, no: 'tb' }); b.lathe(X, y + 1.1, Z, [[0.16, 0], [0.01, 0.16]], { c: C.white, seg: 4 });
    if (prev) { for (const h of [0.32, 0.78]) b.bar([prev[0], y + h, prev[1]], [X, y + h, Z], 0.07, { c: C.white, h: 0.13, ends: false }); for (let k = 1; k < 5; k++) b.at(prev[0] + (X - prev[0]) * k / 5, y + 0.12, prev[1] + (Z - prev[1]) * k / 5, Math.atan2(prev[1] - Z, X - prev[0]), (q) => q.box(0, 0, 0, 0.2, 0.84, 0.07, { c: C.white, no: 'b' })); w.solid(Math.min(prev[0], X) - 0.08, y, Math.min(prev[1], Z) - 0.08, Math.max(prev[0], X) + 0.08, y + 1.05, Math.max(prev[1], Z) + 0.08); }
    prev = [X, Z];
  }
  // stepping stones, steps down to the east and north, path over the sand to the sea wall
  [[-500.8, 8], [-501.6, 9.6], [-501.4, 11.4], [-500.6, 13], [-500, 14.8], [-499.4, 16.6], [-499, 18.4], [-499, 20], [-498.9, 21.6], [-498, 14], [-496, 14.3], [-494, 14.4], [-492, 14.2], [-490, 13.8], [-488, 13.3], [-486.2, 13], [-500.4, 6], [-499.6, 4], [-498, 2.2], [-496, 0.8], [-494.4, -0.6]].forEach(([X, Z], i) => b.cyl(X, y - 0.02, Z, 0.6, 0.54, 0.09, { t: 'cobble', c: i % 2 ? 0xd9cbb0 : 0xcbbd9f, seg: 8 }));
  for (let i = 0; i < 4; i++) { const h = 1.65 - i * 0.42, o = { t: 'stone', c: C.stone, ao0: 0.7, no: 'b' }, B = w.base(-484, 13); B.box(-484 + i * 0.62, -0.1, 13, 0.75, h, 2.6, o); w.solid(-484.38 + i * 0.62, -0.1, 11.7, -483.62 + i * 0.62, h - 0.1, 14.3); B.box(-494, -0.1, -2 - i * 0.62, 2.6, h, 0.75, o); w.solid(-495.3, -0.1, -2.38 - i * 0.62, -492.7, h - 0.1, -1.62 - i * 0.62); }
  for (let i = 0; i < 8; i++) b.cyl(-480.6 + i * 1.3, -0.06, 13 + (i % 2 ? 0.35 : -0.3), 0.72, 0.64, 0.14, { t: 'cobble', c: i % 2 ? 0xd9cbb0 : 0xcbbd9f, seg: 8 });
  for (const [nm, X, Z, s] of [['bush_flower', -498.8, 17.2, 0.6], ['bush_flower', -500, 25.5, 0.7], ['bush', -489.5, 4, 0.8], ['bush_flower', -488.6, 8, 0.6], ['bush', -487.6, 20, 0.8], ['bush', -489.6, 27.3, 0.9], ['fern', -498.3, 27.5, 0.9], ['bush_flower', -497.6, 3, 0.5]]) w.put(nm, X, y, Z, r() * 6, s);
  w.put('flowerbed', -498.9, y, 24.4, PI / 2); w.put('palm', -487.5, y - 0.1, 1.5, 1, 0.85); w.put('palm', -487, -0.1, 35, 2.2, 1); w.put('palm_small', -502, y - 0.1, 22.8, 0.4, 0.8); w.put('palm', -506, -0.1, -10, 4, 0.95);
  w.put('mailbox', -482, 0, 15.6, PI / 2); w.put('bench', -501.8, y, 5.2, -PI / 2); w.put('barrel', -490.5, y, 17); w.put('rope_coil', -499.2, y, 11.6);
  b.at(-501.6, y - 0.1, 15.9, -PI / 2, (q) => { q.push().rotX(-0.3); anchor(q, 1.5, C.navy); q.pop(); });
  for (const [X, Z, s] of [[-502, 33.5, 0.7], [-498, 34.6, 0.5], [-484.4, 31, 0.6], [-508, 17, 0.6], [-508, 8.4, 0.5], [-500.5, -5.5, 0.6]]) boulder(b, X, -0.3, Z, s, s * 1.1, s, Math.round(Z * 9), { seg: 6 });
}

// ================================================================ beach shops
const toys = {   // big friendly things on the roofs
  surf(b) { for (const [x, rz, c, s] of [[-0.45, 0.32, C.coral, C.white], [0.45, -0.32, C.sky, C.white]]) b.push().move(x, 0.9, x * 0.25).rotZ(rz).blob(0, 0.4, 0, 0.36, 1.6, 0.09, { c, seg: 10, rings: 8 }).box(0, -0.9, 0, 0.1, 2.6, 0.2, { c: s }).pop(); },
  orange(b) { b.blob(0, 0.95, 0, 1.05, 1, 1.05, { c: 0xf09a36, seg: 12, rings: 8, t: 'plaster', ao0: 0.8 }); b.cyl(0, 1.85, 0, 0.07, 0.05, 0.35, { c: C.woodD, seg: 5 }); b.push().move(0.35, 2.05, 0).rotZ(-0.35).blob(0, 0, 0, 0.42, 0.06, 0.22, { c: C.leaf, seg: 8, rings: 4 }).pop(); b.bar([0.3, 1.5, 0.3], [0.75, 3.0, 0.55], 0.13, { c: C.white }); b.bar([0.75, 3.0, 0.55], [1.25, 3.05, 0.65], 0.13, { c: C.coral }); },
  cone(b) { b.lathe(0, 0, 0, [[0.12, 0], [0.78, 1.7], [0.86, 1.72], [0.86, 1.95]], { c: 0xd99a55, t: 'crate', m: 0.5, seg: 12 }); b.blob(0, 2.3, 0, 0.95, 0.72, 0.95, { c: 0xf2b3b0, seg: 12, rings: 7, lump: 0.1, ao0: 0.8 }); b.blob(0, 3.05, 0, 0.72, 0.6, 0.72, { c: 0xf6ead0, seg: 12, rings: 7, lump: 0.1, seed: 3, ao0: 0.85 }); b.blob(0, 3.72, 0, 0.2, 0.2, 0.2, { c: C.red, seg: 8, rings: 5 }); b.bar([0.4, 3.2, 0], [0.85, 4.0, 0.1], 0.14, { c: 0xa66a3d }); },
  shell(b) { for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.36; b.push().move(0, 0.15, 0).rotZ(-a).blob(0, 1.0 - Math.abs(a) * 0.12, 0, 0.27, 0.98 - Math.abs(a) * 0.12, 0.26, { c: i % 2 ? 0xf3c7b0 : 0xe99a86, seg: 8, rings: 6, ao0: 0.7 }).pop(); } b.box(0, 0, 0, 0.9, 0.34, 0.42, { c: 0xe99a86, bevel: 0.12 }); },
  banana(b) { for (const [z, k, c] of [[-0.25, 0.9, 0xe9b63c], [0.2, 1, 0xf4cb52]]) b.tube(Array.from({ length: 8 }, (_, i) => { const a = PI * (1.12 + 0.76 * i / 7); return [Math.cos(a) * 1.5 * k, 1.75 * k + Math.sin(a) * 1.35 * k, z]; }), (t) => 0.34 * Math.sqrt(Math.max(0.03, Math.sin(PI * (0.06 + t * 0.9)))), { c, seg: 7 }); b.blob(1.46, 1.45, 0, 0.16, 0.22, 0.3, { c: C.woodD, seg: 6, rings: 4 }); },
  ring(b) { lifebuoy(b, 0, 1.05, 0, 0.95); },
  parasol(b) { b.cyl(0, 0, 0, 0.1, 0.1, 2.2, { c: C.white, seg: 6 }); for (let i = 0; i < 8; i++) b.lathe(0, 1.6, 0, [[1.7, 0], [1.3, 0.45], [0.6, 0.78], [0.02, 0.9]], { c: i % 2 ? C.white : C.coral, seg: 2, arc: [i / 4 * PI, (i + 1) / 4 * PI] }); b.blob(0, 2.55, 0, 0.12, 0.12, 0.12, { c: C.yellow, seg: 6, rings: 4 }); },
};
/** One beach shop, floor at y = 0, front +Z, centred; width w, depth 4.2. */
export function shop(f, o) {
  const W = o.w, D = 4.2, H = o.h || 3.15, z1 = D / 2, dw = 1.3, side = o.flip ? -1 : 1, rise = o.rise || 1.35, trim = o.trim || C.white, wh = 2.65, wall = { t: o.wall || 'wood', c: o.c, ao0: 0.78 };
  const dx = side * (W / 2 - 0.35 - dw / 2), winW = W - 0.7 - dw - 0.35, wx = -side * (W / 2 - 0.35 - winW / 2);
  f.base((b) => {
    b.box(0, 0, 0, W, H, D, { ...wall, no: 'tbs' });
    const Q = (x0, x1, y0, y1, oo) => b.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], oo), m0 = Math.min(dx + dw / 2, wx + winW / 2), m1 = Math.max(dx - dw / 2, wx - winW / 2), e = W / 2 - 0.35;      // front out of pieces that touch
    Q(-W / 2, -e, 0, wh, wall); Q(m0, m1, 0, wh, wall); Q(e, W / 2, 0, wh, wall); Q(-W / 2, W / 2, wh, H, { ...wall, ao0: 1 });
    const n = Math.max(1, Math.round(winW / 2.6)); for (let i = 0; i < n; i++) Q(wx - winW / 2 + winW * i / n, wx - winW / 2 + winW * (i + 1) / n, 0, wh, { t: o.win || 'shop_a', c: trim, uv: [0, 0, 1, 1] });
    Q(dx - dw / 2, dx + dw / 2, 0, wh, { t: 'shop_door', c: o.door || C.coral, uv: [0, 0, 1, 1] });
    const ro = { t: o.roof || 'rooftile', c: o.rc, m: o.rm, edge: { c: trim } };
    if (o.roof === 'flat') { b.box(0, H, 0, W + 0.5, 0.35, D + 0.5, { c: trim, bevel: 0.08 }); b.box(0, H + 0.35, 0, W + 0.1, 0.5, D + 0.1, { t: 'wood', c: o.rc, bevel: 0.06, no: 'b', top: { t: 'rooftar', c: 0xcabfae } }); }
    else if (o.turn) b.at(0, 0, 0, PI / 2, (q) => gable(q, 0, H, 0, D, W, rise, ro, wall, 0.45, 0.17)); else gable(b, 0, H, 0, W, D, rise, ro, wall, 0.5, 0.17);
    awning(b, o.turn ? 0 : wx, 2.86, z1 + 0.03, o.turn ? W - 0.5 : winW + 0.3, 1.25, 0.5, { t: 'stripe', c: o.ac || C.coral, m: 0.9 });
    if (o.soon !== undefined) soonSign(b, 0, H + 0.62, z1 + 0.74, Math.min(W - 1, 4.6), o.soon);
    if (o.toy) { const [tx, ty, tz, ts, tr] = o.at; b.push().move(tx, ty, tz).rotY(tr || 0).scale(ts); toys[o.toy](b); b.pop(); }
  });
  f.near((b) => {
    for (const x of [-W / 2, W / 2]) for (const z of [-D / 2, D / 2]) b.box(x, 0, z, 0.26, H, 0.26, { c: trim, no: 'tb', ao0: 0.7 });
    b.box(0, 0, 0, W + 0.16, 0.22, D + 0.16, { t: 'stone', c: 0xbfb09a, no: 'tb', ao0: 0.6 });
    b.box(wx, 0.86, z1 + 0.2, winW + 0.1, 0.12, 0.5, { t: 'wood', c: C.woodL, bevel: 0.03 }); for (const s of [-1, 1]) b.bar([wx + s * (winW / 2 - 0.15), 0.84, z1 + 0.4], [wx + s * (winW / 2 - 0.15), 0.5, z1 + 0.03], 0.09, { c: trim });      // counter
    for (const x of [wx - winW / 2, wx + winW / 2, dx - dw / 2, dx + dw / 2]) b.box(x, 0, z1 + 0.04, 0.16, wh, 0.14, { c: trim, no: 'tbn' }); b.box(0, wh, z1 + 0.06, W, 0.16, 0.16, { c: trim, no: 'n' });
    for (const s of [-1, 1]) b.at(s * (W / 2 + 0.03), 1.0, 0, s * PI / 2, (q) => pane(q, 0, 0, 0, 1.4, 1.3, trim));
    b.box(dx, 0, z1 + 0.55, 1.3, 0.05, 0.8, { t: 'thatch', c: 0xc9a46a, m: 1, no: 'b' }); b.box(dx, 2.2, z1 + 0.14, 0.22, 0.3, 0.22, { c: C.lamp, glow: 0.85, bevel: 0.05 });
    if (o.icon) { iconSign(b, dx, 3.35, z1 + 0.78, 0.95, o.icon[0], o.icon[1], trim); b.box(dx, 2.95, z1 + 0.4, 0.1, 0.1, 0.8, { c: trim }); }
    if (o.extra) o.extra(b, { W, D, H, z1, wx, winW, dx, side });
  });
  f.solid(-W / 2, 0, -D / 2, W / 2, H, D / 2); const I = [0, 1, 2], ys = (i) => [H - 0.05 + i * rise / 3, H + 0.25 + (i + 0.6) * rise / 3];
  if (o.roof === 'flat') f.solid(-W / 2 - 0.2, H, -D / 2 - 0.2, W / 2 + 0.2, H + 0.85, D / 2 + 0.2);
  else for (const i of I) { const k = 1 - (i + 0.4) / 3, [a, e] = ys(i), X = (W / 2 + 0.45) * (o.turn ? k : 1), Z = (D / 2 + 0.45) * (o.turn ? 1 : k); f.solid(-X, a, -Z, X, e, Z); }
}
const board = (b, x, z, rz, c, s, h = 2.5) => b.push().move(x, 0.02, z).rotX(-0.16).rotZ(rz).blob(0, h / 2, 0, 0.3, h / 2, 0.07, { c, seg: 8, rings: 8 }).box(0, h * 0.12, 0, 0.09, h * 0.76, 0.155, { c: s }).pop();
const menu = (b, x, z, ry, col, row) => b.at(x, 0, z, ry, (q) => { for (const s of [1, -1]) { q.push(); if (s < 0) q.rotY(PI); q.move(0, 0, 0.22).rotX(-0.22); q.box(0, 0, 0, 0.75, 1.15, 0.07, { t: 'wood', c: C.wood, bevel: 0.02 }); q.box(0, 0.12, 0.03, 0.6, 0.92, 0.06, { c: 0x46545a }); q.quad([-0.24, 0.4, 0.068], [0.24, 0.4, 0.068], [0.24, 0.88, 0.068], [-0.24, 0.88, 0.068], { t: 'icons', uv: iconUV(col, row) }); q.pop(); } });
const stool = (b, x, z, c) => { b.cyl(x, 0, z, 0.2, 0.06, 0.12, { c: C.woodD, seg: 7 }); b.cyl(x, 0.1, z, 0.05, 0.05, 0.6, { c: C.woodD, seg: 5, cap: '' }); b.lathe(x, 0.66, z, [[0.2, 0], [0.24, 0.05], [0.22, 0.12], [0, 0.13]], { c, seg: 9 }); };
const basket = (b, x, z, cols) => { b.cyl(x, 0, z, 0.26, 0.36, 0.42, { t: 'thatch', m: 0.6, c: 0xd2aa6c, seg: 9, top: { c: 0x6b4b30, t: 'plain' } }); cols.forEach((c, i) => b.blob(x + Math.cos(i * 1.3) * 0.17, 0.46, z + Math.sin(i * 1.3) * 0.17, 0.14, 0.13, 0.14, { c, seg: 6, rings: 4 })); };
const SHOPS = [
  { w: 7.2, c: 0x5fb3a4, roof: 'stripe', rm: 1.6, rc: C.yellow, toy: 'surf', at: [2.1, 4.35, 0.2, 1.05], icon: [3, 1], extra: (b, s) => { board(b, -s.W / 2 - 0.5, 1.7, 0.06, C.coral, C.white); board(b, -s.W / 2 - 1.15, 1.6, -0.05, C.yellow, C.navy, 2.2); board(b, s.W / 2 + 0.6, 1.7, 0.05, C.sky, C.white, 2.7); menu(b, 0.8, 3.6, 0.3, 3, 1); } },
  { w: 6, c: 0xe8b25a, roof: 'thatch', rc: 0xd9b36f, rise: 1.9, turn: true, ac: 0x7fb85f, toy: 'orange', at: [0, 5.2, 0.4, 0.95, 0.3], win: 'shop_b', extra: (b, s) => { for (let i = 0; i < 3; i++) stool(b, s.wx - s.winW / 2 + 0.5 + i * 0.95, s.z1 + 0.85, i % 2 ? C.coral : C.white); basket(b, s.dx + 0.2, s.z1 + 1.25, [0xf09a36, 0xf09a36, 0xeebd4e, 0xd95c41, 0x9cbf56]); for (let i = 0; i < 4; i++) { const x = s.wx - 1 + i * 0.6; b.cyl(x, 0.98, s.z1 + 0.25, 0.08, 0.11, 0.26, { c: [0xf09a36, 0xe8685a, 0xf4cb52, 0xb7d36a][i], seg: 7 }); b.bar([x, 1.2, s.z1 + 0.25], [x + 0.07, 1.42, s.z1 + 0.27], 0.03, { c: C.white }); } } },
  { w: 6.6, c: 0xd9735b, rc: 0x4f8f97, ac: C.teal, soon: 0, door: C.ochre, toy: 'parasol', at: [-2.2, 4.0, -0.6, 0.8], extra: (b, s) => menu(b, s.dx, 3.5, -0.3, 2, 0) },
  { w: 6.2, c: 0xeaa6a4, roof: 'stripe', rm: 1.5, rc: 0x86c9b4, ac: 0xe98a86, toy: 'cone', at: [0, 4.35, 0.3, 1.05, 0.4], flip: true, wall: 'plaster', icon: [3, 0], door: 0x7cc2ad, extra: (b, s) => { menu(b, -0.9, 3.6, 0.25, 3, 0); for (let i = 0; i < 4; i++) { const x = s.wx - 0.9 + i * 0.6; b.lathe(x, 0.98, s.z1 + 0.25, [[0.03, 0], [0.1, 0.22]], { c: 0xd99a55, seg: 7 }); b.blob(x, 1.27, s.z1 + 0.25, 0.12, 0.11, 0.12, { c: [0xf2b3b0, 0xf6ead0, 0xa7d8c4, 0xa87350][i], seg: 7, rings: 5 }); } } },
  { w: 5.8, c: 0x7db6d2, rc: 0xc9694a, rise: 1.7, turn: true, ac: C.sky, toy: 'shell', at: [0, 4.8, 0.9, 0.95], trim: 0xf4ead2, extra: (b, s) => { basket(b, s.dx, s.z1 + 1.5, [0xf3c7b0, 0xe99a86, 0xf6ead0, 0xf3c7b0]); basket(b, s.wx - 1.2, s.z1 + 1.0, [0xf6ead0, 0xd9b0c8, 0xf3c7b0]); b.push().move(s.wx + 0.6, 1.0, s.z1 + 0.28).scale(0.22); toys.shell(b); b.pop(); } },
  { w: 6.4, c: 0x97ccb0, roof: 'stripe', rm: 1.6, rc: C.coral, ac: C.yellow, soon: 1, flip: true, extra: (b, s) => basket(b, s.dx, s.z1 + 1.4, [0xd95c41, 0xeebd4e, 0x9cbf56]) },
  { w: 6.8, c: 0xefe0bd, rc: 0x5f9d62, ac: 0x6aa85b, toy: 'banana', at: [-1.4, 4.5, 0, 1.0], win: 'shop_b', icon: [0, 0], extra: (b, s) => { for (let i = 0; i < 3; i++) { b.push().move(s.wx - 1.2 + i * 1.1, 0, s.z1 + 0.95); b.box(0, 0.1, 0, 0.95, 0.4, 0.6, { t: 'wood', c: C.woodL, bevel: 0.03 }); for (let k = 0; k < 6; k++) b.blob(-0.3 + (k % 3) * 0.3, 0.55, -0.13 + (k > 2 ? 0.27 : 0), 0.15, 0.13, 0.15, { c: [0xf4cb52, 0xd95c41, 0x9cbf56][i], seg: 6, rings: 4 }); b.pop(); } } },
  { w: 6, c: 0x9d8fc0, roof: 'flat', rc: 0xefe3cb, ac: 0x9d8fc0, soon: 2, door: C.yellow, extra: (b, s) => menu(b, s.dx, 3.5, 0.2, 2, 3) },
  { w: 6.6, c: 0xf0e8d8, rc: 0x3f86a8, rise: 1.6, ac: 0x3f86a8, toy: 'ring', at: [0, 4.85, 0.1, 1.05], trim: 0x3f86a8, extra: (b, s) => { for (let i = 0; i < 3; i++) { b.push().move(-s.W / 2 - 0.7, 0.14 + i * 0.26, 0.6).rotX(PI / 2); lifebuoy(b, 0, 0, 0, 0.42); b.pop(); } menu(b, 0.6, 3.6, -0.2, 3, 1); } },
];
/** A straight piece of boardwalk: local X along the shore, z 0 = back edge (near the wall), z = 9.2 the sea edge with the railing. */
function deckPiece(f, L, gaps, r, arc) {
  const D = 9.2, T = 0.36, n = Math.round(L / 3.6), m = Math.round(L / 2.2);
  f.base((b) => { for (let i = 0; i < n; i++) b.box(-L / 2 + L * (i + 0.5) / n, -0.5, D / 2, L / n + (arc ? 0.5 : 0), 0.5 + T - (i % 2 ? 0 : arc ? 0.04 : 0), D, { t: 'wood', c: DECKS[Math.floor(r() * 6)], no: arc ? 'b' : 'bew', ao0: 0.5 }); if (!arc) for (const s of [-1, 1]) b.box(s * (L / 2 + 0.05), -0.5, D / 2, 0.12, 0.84, D, { t: 'wood', c: C.woodD, no: 'b' }); });
  f.solid(-L / 2, -0.5, 0, L / 2, T, D);
  f.near((b) => {
    b.box(0, T - 0.3, D + 0.06, L, 0.26, 0.14, { t: 'wood', c: C.woodD });
    for (let x = -L / 2 + 1; x < L / 2; x += 3) b.cyl(x, -0.6, D + 0.2, 0.17, 0.16, 0.86, { t: 'bark', c: C.woodD, seg: 7, ao0: 0.6, top: { c: 0xd9b587 } });
    let p = null;
    for (let i = 0; i <= m; i++) { const x = -L / 2 + 0.15 + (L - 0.3) * i / m; if (gaps.some(([a, e]) => x > a && x < e)) { p = null; continue; } b.box(x, T, D - 0.12, 0.18, 1.05, 0.18, { t: 'wood', c: C.woodL, ao0: 0.7, no: 'tb' }); b.box(x, T + 1.05, D - 0.12, 0.26, 0.1, 0.26, { c: C.woodL }); if (p !== null) { b.box((p + x) / 2, T + 0.86, D - 0.12, x - p, 0.13, 0.1, { t: 'wood', c: C.woodL, no: 'ew' }); sagRope(b, [p, T + 0.5, D - 0.12], [x, T + 0.5, D - 0.12], 0.09, 0.045, 2); } p = x; }
    for (const [a, e] of gaps) b.box((a + e) / 2, -0.35, D + 0.45, e - a - 0.3, 0.53, 0.75, { t: 'wood', c: C.woodL, bevel: 0.04 });
  });
  let x = -L / 2; for (const [a, e] of [...gaps, [L / 2, L / 2]]) { if (a - x > 0.5) f.solid(x, T, D - 0.2, a, T + 1.1, D - 0.04); if (e > a) f.solid(a + 0.15, -0.3, D, e - 0.15, 0.18, D + 0.8); x = e; }
}
// south-west boardwalk: [shop index, x along the deck]
const SW = { x: -252, len: 78, gaps: [[-27, -23], [-2, 2], [23, 27]], shops: [[0, -33], [1, -19], [2, -8.5], [3, 9], [4, 18]], posts: [-38.5, -28, -22, -12, -3, 3, 13, 22, 28, 38.5],
  things: [['cafe_table', -19, 7.2], ['cafe_table', -15.2, 6.7, 0.7], ['parasol', -15.2, 6.7, 0, C.yellow], ['parasol', -19, 7.2, 0, C.coral], ['cafe_table', 6.5, 7.2, 0.3], ['parasol', 6.5, 7.2, 0, C.rose], ['cafe_table', 11.4, 7.0, 1], ['parasol', 11.4, 7, 0, C.mint],
    ['bench', -7.5, 7.8, PI], ['bench', 18.5, 7.8, PI], ['planter', -26, 1], ['planter', 24, 1], ['palm_small', -25, 2.4], ['palm_small', 0, 1.6], ['cafe_table', 28.5, 2.6], ['parasol', 28.5, 2.6, 0, C.teal], ['cafe_table', 33.2, 3.4, 0.6], ['parasol', 33.2, 3.4, 0, C.coral], ['trash', 2.8, 5.2], ['crate_stack', 36.5, 1.4], ['barrel', -13.5, 1], ['bush_flower', -2.6, 1.3]] };
function boardwalks(w) {
  const r = rng(404), T = 0.36, A = new Frame(w, SW.x, 0, 171.6, 0);
  deckPiece(A, SW.len, SW.gaps, r); for (const [i, x] of SW.shops) shop(A.sub(x, T, 2.45), SHOPS[i]);
  SW.posts.forEach((x) => lanternPost(A, x, 8.4, T)); A.near((b) => { for (let i = 0; i + 1 < SW.posts.length; i++) bunting(b, [SW.posts[i], T + 3.1, 8.4], [SW.posts[i + 1], T + 3.1, 8.4], 0.5, Math.round((SW.posts[i + 1] - SW.posts[i]) / 0.85)); });
  for (const [n, x, z, ry, c] of SW.things) A.put(n, x, T, z, ry || 0, 1, c ? { tint: c } : undefined);
  // west: following the round shore from the lighthouse to the palm grove. Pieces of ~11 m.
  const N = 6, a0 = 0.232, a1 = 0.60, at = (a, R) => new Frame(w, -310 - Math.cos(a) * R, 0, Math.sin(a) * R, Math.atan2(-Math.cos(a), Math.sin(a)));
  for (let i = 0; i < N; i++) {
    const f = at(a0 + (a1 - a0) * (i + 0.5) / N, 171.6), len = 176.2 * (a1 - a0) / N, k = [5, 6, null, 7, 8, null][i];
    deckPiece(f, len, i === 2 ? [[-1.6, 1.6]] : i === 5 ? [[0, 2.6]] : [], r, true); lanternPost(f, -len / 2, 8.3, T); f.near((b) => bunting(b, [-len / 2, T + 3.1, 8.3], [len / 2 + 0.2, T + 3.1, 8.3], 0.6, 12));
    if (k === null) { f.put('cafe_table', -2.2, T, 2.6, 0.4); f.put('parasol', -2.2, T, 2.6, 0, 1, { tint: i === 2 ? C.coral : C.teal }); f.put('cafe_table', 2, T, 4.4, 1.2); f.put('parasol', 2, T, 4.4, 0, 1, { tint: C.yellow }); f.put('planter', 0, T, 0.8); f.put('palm_small', 3.9, T, 0.9, i, 0.9); }
    else { shop(f.sub(0, T, 2.45), SHOPS[k]); f.put(i % 2 ? 'bench' : 'cafe_table', i % 2 ? -3 : 3.4, T, 7.6, i % 2 ? PI : 0.5); if (i % 2 === 0) f.put('parasol', 3.4, T, 7.6, 0, 1, { tint: C.sky }); f.put('planter', len / 2 - 0.5, T, 4.4, PI / 2); }
  }
  for (const [a, d, c] of [[0.3, 25.5, C.coral], [0.36, 27, C.yellow], [0.45, 25, C.teal], [0.53, 26.5, C.sky]]) { const f = at(a, 160 + d); f.put('umbrella_beach', 0, 0, 0, 0, 1, { tint: c }); f.put('sunbed', -1.1, 0, 0.2); f.put('sunbed', 1.1, 0, 0.2); }
}

// ================================================================ airfield
const AF = { x0: -405, x1: -215, z0: 202, z1: 282, y: 0.2 }, RW = { z0: 252, z1: 270, x0: -399, x1: -221 };
function roundRect(x0, z0, x1, z1, rad, n = 4) { const P = []; for (const [cx, cz, a0] of [[x1 - rad, z1 - rad, 0], [x0 + rad, z1 - rad, 1], [x0 + rad, z0 + rad, 2], [x1 - rad, z0 + rad, 3]]) for (let i = 0; i <= n; i++) { const a = (a0 + i / n) * PI / 2; P.push([cx + Math.cos(a) * rad, cz + Math.sin(a) * rad]); } return P; }
/** Flat rectangle facing up, texture by world metres, cut at the map cells. */
function slab(w, x0, z0, x1, z1, y, o) { const c = [x0, ...[-384, -256].filter((k) => k > x0 && k < x1), x1]; for (let i = 0; i + 1 < c.length; i++) w.base((c[i] + c[i + 1]) / 2, (z0 + z1) / 2).poly([[c[i], z0], [c[i + 1], z0], [c[i + 1], z1], [c[i], z1]], y, o); }
function digit(b, n, cx, h, y, o) {       // seven-segment number, reading towards local +Z
  const t = h * 0.17, k = h * 0.3, R = { a: [0, -h / 2 + t / 2, 1], d: [0, h / 2 - t / 2, 1], g: [0, 0, 1], f: [-k, -h / 4, 0], b: [k, -h / 4, 0], e: [-k, h / 4, 0], c: [k, h / 4, 0] };
  for (const s of { 0: 'abcdef', 2: 'abged', 7: 'abc', 9: 'abcdfg' }[n]) { const [x, z, H] = R[s], W = H ? k * 2 + t : t, D = H ? t : h / 2 - t * 0.45, v = y + (H ? 0.006 : 0); b.quad([cx + x - W / 2, v, z + D / 2], [cx + x + W / 2, v, z + D / 2], [cx + x + W / 2, v, z - D / 2], [cx + x - W / 2, v, z - D / 2], o); }
}
function airfield(w) {
  const Y = AF.y, M = Y + 0.035, r = rng(1234), asph = { t: 'asphalt', c: 0xb9bcc2 }, apr = { t: 'concrete', c: 0xb3b0aa }, white = { t: 'plaster', c: C.paint }, yel = { t: 'plaster', c: C.yellow }, X0 = AF.x0 + 1.3, X1 = AF.x1 - 1.3, Z0 = AF.z0 + 0.6, Z1 = AF.z1 - 1.3, curb = { c: 0xc9bfac, t: 'concrete', ao0: 0.6 };
  w.solid(X0, -0.5, Z0, X1, Y, Z1);
  for (const [a, e] of [[X0, -256], [-256, X1]]) w.base((a + e) / 2, 240).quad([a, -0.3, Z1], [e, -0.3, Z1], [e, Y, Z1], [a, Y, Z1], curb).quad([e, -0.3, Z0], [a, -0.3, Z0], [a, Y, Z0], [e, Y, Z0], curb);
  w.base(X0, 240).quad([X0, -0.3, Z0], [X0, -0.3, Z1], [X0, Y, Z1], [X0, Y, Z0], curb); w.base(X1, 240).quad([X1, -0.3, Z1], [X1, -0.3, Z0], [X1, Y, Z0], [X1, Y, Z1], curb);
  // paved plate in strips that touch (no overlap = no flicker from far away)
  slab(w, X0, Z0, X1, RW.z0, Y, apr); slab(w, X0, RW.z1, X1, Z1, Y, apr); slab(w, X0, RW.z0, RW.x0, RW.z1, Y, apr); slab(w, RW.x1, RW.z0, X1, RW.z1, Y, apr);
  const strip = (za, zb, l) => { for (const [a, e, o] of l) if (e > a) slab(w, a, za, e, zb, Y, o); }; let z = RW.z0;
  for (const [h, kind] of [[0.5, 0], [0.35, 1], [3.15, 0], [4.2, 2], [0.5, 0], [0.6, 3], [0.5, 0], [4.2, 2], [3.15, 0], [0.35, 1], [0.5, 0]]) {       // 18 m wide
    const za = z, zb = z + h; z = zb;
    if (kind === 0) strip(za, zb, [[RW.x0, RW.x1, asph]]);
    else if (kind === 1) strip(za, zb, [[RW.x0, RW.x0 + 2, asph], [RW.x0 + 2, RW.x1 - 2, white], [RW.x1 - 2, RW.x1, asph]]);
    else if (kind === 3) { const l = [[RW.x0, -376, asph]]; let x = -376; while (x < -246) { l.push([x, x + 6, white], [x + 6, x + 11, asph]); x += 11; } l.push([x, RW.x1, asph]); strip(za, zb, l); }
    else for (let i = 0; i < 7; i++) { const u = h / 7, on = i % 2 ? asph : white; strip(za + i * u, za + (i + 1) * u, [[RW.x0, RW.x0 + 3, asph], [RW.x0 + 3, RW.x0 + 13, on], [RW.x0 + 13, RW.x1 - 13, asph], [RW.x1 - 13, RW.x1 - 3, on], [RW.x1 - 3, RW.x1, asph]]); }
  }
  const cz = 261, nb = w.near(-375, cz), ne = w.near(-245, cz), mark = (b, x0, z0, x1, z1, y, o) => b.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], o);
  nb.at(-380.5, 0, cz, -PI / 2, (b) => { digit(b, 0, -2.2, 5, M, white); digit(b, 9, 2.2, 5, M, white); }); ne.at(-239.5, 0, cz, PI / 2, (b) => { digit(b, 2, -2.2, 5, M, white); digit(b, 7, 2.2, 5, M, white); });
  for (const [x, b] of [[-352, nb], [-268, ne]]) for (const s of [-4, 4]) mark(b, x - 5, cz + s - 1, x + 5, cz + s + 1, M, white);
  for (let i = 0; i < 7; i++) { const x = -372 + r() * 18, zz = cz + (r() - 0.5) * 5; mark(nb, x, zz - 0.16, x + 7 + r() * 9, zz + 0.16, M - 0.012, { t: 'asphalt', c: 0x8a8c91 }); }      // tyre marks
  // raised lawns with a stone curb
  const lawn = (x0, z0, x1, z1, rad) => { const b = w.base((x0 + x1) / 2, (z0 + z1) / 2), P = roundRect(x0, z0, x1, z1, rad), q = roundRect(x0 + 0.35, z0 + 0.35, x1 - 0.35, z1 - 0.35, rad - 0.35); b.prism(P, Y - 0.1, Y + 0.28, { t: 'concrete', c: 0xd9cfba, ao0: 0.7, smooth: true, top: false }); b.poly(q, Y + 0.28, { t: 'grass', c: 0x86b858 }); for (let i = 0; i < P.length; i++) { const j = (i + 1) % P.length, V = (p) => [p[0], Y + 0.28, p[1]]; b.quad(V(P[j]), V(P[i]), V(q[i]), V(q[j]), { t: 'concrete', c: 0xe2d8c4 }); } w.solid(x0 + rad * 0.3, 0, z0 + rad * 0.3, x1 - rad * 0.3, Y + 0.28, z1 - rad * 0.3); };
  lawn(-385, 240.5, -358, 249, 3.5); lawn(-341, 243.5, -272, 249, 2.6); lawn(-255, 240.5, -233, 249, 3.5); lawn(X0 + 0.8, 206, -374.5, 235, 3); lawn(-232, 206, X1 - 0.8, 235, 3); lawn(X0 + 0.8, 273, -311, Z1 - 0.8, 1.6); lawn(-309, 273, X1 - 0.8, Z1 - 0.8, 1.6);
  // yellow taxi line with bends, hold bars, parking circle for the plane
  const line = (b, p) => { for (let i = 0; i + 1 < p.length; i++) { const [ax, az] = p[i], [ex, ez] = p[i + 1], l = Math.hypot(ex - ax, ez - az), nx = -(ez - az) / l * 0.15, nz = (ex - ax) / l * 0.15; b.quad([ax + nx, M, az + nz], [ex + nx, M, ez + nz], [ex - nx, M, ez - nz], [ax - nx, M, az - nz], yel); } };
  const bend = (cx, c, R, a0, a1) => Array.from({ length: 7 }, (_, i) => { const a = a0 + (a1 - a0) * i / 6; return [cx + Math.cos(a) * R, c + Math.sin(a) * R]; });
  line(nb, [[-349.5, 251.6], ...bend(-342.5, 244, 7, PI, PI * 1.5), [-300, 237]]); line(ne, [[-300, 237], ...bend(-270.5, 244, 7, PI * 1.5, PI * 2), [-263.5, 251.6]]);
  for (const [b, x] of [[nb, -349.5], [ne, -263.5]]) for (const d of [0, 0.7]) mark(b, x - 7, 249.7 - d, x + 7, 250 - d, M + 0.006, yel);
  const pk = w.near(-296, 226); pk.disc(-296, M, 224, 8.4, { r0: 8.05, seg: 28, ...yel }); line(pk, [[-296, 237], [-296, 218]]); line(pk, [[-299, 219], [-293, 219]]);
  hangar(w); tower(w); fieldThings(w, r);
}
function hangar(w) {
  const cx = -326, z0 = 205, z1 = 229, Y = AF.y, b = w.base(cx, 217), n = w.near(cx, 217), RX = 15, RY = 9.5, W0 = 3.2, N = 14, zm = 217, O = 9.6, OH = 7.6, ochre = { c: C.ochre, t: 'metal' }, blue = { c: 0x8ba6bb, t: 'metal' };
  const arc = (k = 0) => Array.from({ length: N + 1 }, (_, i) => { const a = PI * (1 - i / N); return [cx + Math.cos(a) * (RX + k), Y + W0 + Math.sin(a) * (RY + k), Math.cos(a), Math.sin(a) * RX / RY]; });
  const skin = (k, za, zb, o, inside) => { const P = arc(k), st = b.vertexCount, m = o.m || 2, g = inside ? -1 : 1; let d = 0; P.forEach((p, i) => { if (i) d += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]); const l = Math.hypot(p[2], p[3]) * g, nn = [p[2] / l, p[3] / l, 0], kk = inside ? 1 : 0.86 + 0.14 * p[3]; b.vert([p[0], p[1], zb], nn, zb / m, d / m, o, kk); b.vert([p[0], p[1], za], nn, za / m, d / m, o, kk); }); for (let i = 0; i < N; i++) { const a = st + i * 2; inside ? b.tri(a, a + 1, a + 3).tri(a, a + 3, a + 2) : b.tri(a, a + 3, a + 1).tri(a, a + 2, a + 3); } };
  const rim = (k0, k1, z, dir, o) => { const A = arc(k0), E = arc(k1); for (let i = 0; i < N; i++) { const V = (p) => [p[0], p[1], z], a = V(A[i]), c = V(A[i + 1]), d = V(E[i + 1]), e = V(E[i]); dir > 0 ? b.quad(a, c, d, e, o) : b.quad(c, a, e, d, o); } };
  skin(0, z0, z1, { t: 'corrugated', c: 0x9fb4bf, m: 2.4 }); skin(-0.35, z0, z1, { t: 'corrugated', c: 0x8d9aa0, m: 2.4, ao: 0.75 }, true);
  for (const s of [-1, 1]) { b.box(cx + s * (RX - 0.17), Y, zm, 0.36, W0, z1 - z0, { t: 'corrugated', c: 0x8ba6bb, no: 'tb', ao0: 0.7 }); b.box(cx + s * (RX + 0.05), Y, zm, 0.8, 0.7, z1 - z0 + 0.3, { t: 'concrete', c: 0xbdb3a2, bevel: 0.08, no: 'b' }); }
  for (const [za, zb, k, o] of [[z1 - 0.6, z1 + 0.5, 0.45, ochre], [z0 - 0.3, z0 + 0.7, 0.35, blue], [212.4, 213, 0.2, blue], [220, 220.6, 0.2, blue]]) { skin(k, za, zb, o); rim(k > 0.4 ? -0.35 : 0, k, zb, 1, o); rim(0, k, za, -1, o); if (k > 0.3) for (const s of [-1, 1]) b.box(cx + s * (RX + k / 2 - 0.2), Y, (za + zb) / 2, k + 0.4, W0, zb - za, { ...o, no: 'tb', ao0: 0.7 }); }
  // back wall and front wall with the big opening
  const top = (x) => Y + W0 + RY * Math.sqrt(Math.max(0, 1 - ((x - cx) / (RX - 0.3)) ** 2)) - 0.2, span = (a, e, k) => Array.from({ length: k + 1 }, (_, i) => a + (e - a) * i / k), cw = { t: 'corrugated', c: 0xe3dac6 }, dim = { ...cw, c: 0xbab3a4, ao: 0.75 };
  const wall = (xs, yb, z, dir, o) => { for (let i = 0; i + 1 < xs.length; i++) { const a = xs[i], e = xs[i + 1], st = b.vertexCount; for (const p of [[a, yb, z], [e, yb, z], [e, top(e), z], [a, top(a), z]]) b.vert(p, [0, 0, dir], p[0] / 2.4, p[1] / 2.4, o, p[1] < Y + 0.1 ? 0.75 : 1); dir > 0 ? b.tri(st, st + 1, st + 2).tri(st, st + 2, st + 3) : b.tri(st, st + 2, st + 1).tri(st, st + 3, st + 2); } }, L = cx - RX + 0.31, Rr = cx + RX - 0.31;
  wall(span(L, Rr, 12), Y, z0 + 0.15, -1, cw); wall(span(L, Rr, 12), Y, z0 + 0.4, 1, dim);
  for (const [z, d, o] of [[z1 - 0.1, 1, cw], [z1 - 0.4, -1, dim]]) { wall(span(L, cx - O, 4), Y, z, d, o); wall(span(cx + O, Rr, 4), Y, z, d, o); wall(span(cx - O, cx + O, 8), Y + OH, z, d, o); }
  b.box(cx, Y + OH - 0.5, z1 - 0.1, O * 2 + 1, 0.6, 0.7, { ...ochre, bevel: 0.08 }); for (const s of [-1, 1]) b.box(cx + s * (O + 0.15), Y, z1 - 0.1, 0.5, OH, 0.6, { ...ochre, no: 'tb', ao0: 0.7 });
  for (const s of [-1, 1]) for (const k of [0, 1]) { const px = cx + s * (O + 1.9 - k * 2.6), pz = z1 + 0.55 - k * 0.22; b.box(px, Y + 0.1, pz, 3.4, OH - 0.7, 0.18, { t: 'metal', c: k ? 0x5f97ae : 0x6ea8bd, ao0: 0.7, bevel: 0.04 }); n.box(px, Y + 4.6, pz + 0.1, 2.2, 1.2, 0.08, { c: 0xbfe0ea }); n.box(px, Y + 4.6, pz + 0.12, 0.12, 1.2, 0.09, { c: C.cream }); n.bar([px - 1.4, Y + 0.7, pz + 0.12], [px + 1.4, Y + 4, pz + 0.12], 0.16, { c: 0x4f8aa3, h: 0.08 }); }
  iconSign(b, cx, Y + 10.0, z1 + 0.1, 2.5, 2, 1, C.ochre);
  for (const s of [-1, 1]) n.at(cx + s * 4.6, Y + 8.6, z1 + 0.15, 0, (q) => { q.box(0, 0.5, 0.35, 0.12, 0.12, 0.8, { c: C.dark }); q.lathe(0, 0, 0.75, [[0.5, 0], [0.35, 0.3], [0.12, 0.6]], { c: C.coral, seg: 10 }); q.disc(0, 0.05, 0.75, 0.42, { c: C.lamp, glow: 0.8, seg: 10, down: true }); });
  // workshop inside
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) n.box(cx + s * 5, Y + 10, 208.5 + i * 8, 0.5, 0.22, 3, { c: 0xfff1cf, glow: 0.8 });
  for (let i = 0; i < 4; i++) n.tube(arc(-0.6).filter((_, j) => j % 2 === 0).map((p) => [p[0], p[1], 207.5 + i * 5.6]), 0.14, { c: 0xd9a24a, t: 'metal', seg: 4 });
  n.box(cx - 8.5, Y, 206.4, 8, 0.95, 1.2, { t: 'wood', c: C.wood, bevel: 0.05 }); n.box(cx - 8.5, Y + 1.3, 205.6, 7.5, 1.8, 0.12, { t: 'wood', c: 0xc79f72 });
  for (let i = 0; i < 8; i++) n.box(cx - 11.6 + i * 0.85, Y + 1.6 + (i % 2) * 0.4, 205.75, 0.16, 0.8, 0.12, { c: [C.coral, C.metal, C.yellow, C.teal][i % 4] }); for (let i = 0; i < 3; i++) n.box(cx - 11 + i * 2.3, Y + 0.95, 206.4, 0.8, 0.4, 0.5, { c: [C.coral, C.blue, C.yellow][i], bevel: 0.06 });
  n.box(cx + 8.5, Y, 206.2, 5, 2.6, 0.9, { t: 'metal', c: 0x6f8794, bevel: 0.05 }); for (let i = 0; i < 12; i++) n.box(cx + 6.8 + (i % 4) * 1.15, Y + 0.25 + Math.floor(i / 4) * 0.8, 206.75, 0.75, 0.5, 0.4, { t: 'crate', uv: [0, 0, 1, 1], c: C.woodL, no: 'bn' });
  const py = { c: C.yellow, t: 'plaster', no: 'b' }; for (const k of [208, 226]) n.box(cx, Y, k, 18, 0.05, 0.35, py); for (const s of [-9, 9]) n.box(cx + s, Y, 217, 0.35, 0.05, 17.6, py);
  for (const [nm, x, z] of [['barrel', cx - 12, 211], ['barrel', cx - 11.1, 210.6], ['crate_stack', cx + 11.5, 212], ['crate', cx - 12, 220]]) w.put(nm, x, Y, z);
  for (let i = 0; i < 3; i++) b.at(cx, Y + W0 + RY - 0.1, 209.5 + i * 7.2, 0, (q) => { q.cyl(0, 0, 0, 0.55, 0.45, 0.8, { ...blue, seg: 9, cap: '' }); q.lathe(0, 0.75, 0, [[0.1, 0], [0.85, 0], [0.6, 0.3], [0.02, 0.5]], { c: C.ochre, seg: 9 }); });
  // solids: side walls, back, front, roof in steps
  for (const s of [-1, 1]) { w.solid(cx + s * (RX - 0.4), 0, z0, cx + s * (RX + 0.1), Y + W0 + 2, z1); w.solid(cx + s * O, 0, z1 - 0.5, cx + s * RX, Y + OH, z1 + 0.7); }
  w.solid(cx - RX, 0, z0, cx + RX, Y + W0 + 1.5, z0 + 0.45); w.solid(cx - 12.5, 0, z0, cx + 12.5, Y + W0 + 5, z0 + 0.45); w.solid(cx - 12, Y + OH - 0.5, z1 - 0.5, cx + 12, Y + OH + 0.8, z1 + 0.3); w.solid(cx - 8, Y + OH, z1 - 0.5, cx + 8, Y + W0 + 8, z1 + 0.3);
  for (let i = 0; i < 12; i++) { const a = cx - RX + i * 2.5, h = (q) => Math.sqrt(Math.max(0, 1 - ((q - cx) / RX) ** 2)) * RY; w.solid(a, Y + W0 + Math.max(0, Math.min(h(a), h(a + 2.5)) - 0.6), z0, a + 2.5, Y + W0 + h(a + 1.25), z1 + 0.4); }
  w.solid(cx - 12.5, 0, 205.8, cx - 4.5, Y + 0.95, 207); w.solid(cx + 6, 0, 205.8, cx + 11, Y + 2.6, 206.7);
  // office next to it
  const ox = cx + RX + 4.9, f = new Frame(w, ox, Y, 213.2, 0), S = { t: 'plaster', c: 0xe7a88c, ao0: 0.8 };
  f.base((q) => { const F = (a, e, y0, y1, o) => q.quad([a, y0, 4.5], [e, y0, 4.5], [e, y1, 4.5], [a, y1, 4.5], o); q.box(0, 0, 0, 8.2, 3.6, 9, { ...S, no: 'tbs' }); F(-4.1, -3.4, 0, 2.7, S); F(-3.4, -1.9, 0, 2.7, { t: 'shop_door', c: C.teal, uv: [0, 0, 1, 1] }); F(-1.9, -1.2, 0, 2.7, S); F(-1.2, 3.4, 0, 2.7, { t: 'shop_b', c: C.white, uv: [0, 0, 2, 1] }); F(3.4, 4.1, 0, 2.7, S); F(-4.1, 4.1, 2.7, 3.6, { ...S, ao0: 1 });
    q.box(0, 3.6, 0, 8.8, 0.4, 9.6, { c: C.white, bevel: 0.1, top: { t: 'rooftar', c: 0xc9c0b0 } }); soonSign(q, 0, 4.75, 4.6, 5.6, 1); awning(q, 1.1, 3.0, 4.53, 4.8, 1.3, 0.45, { t: 'stripe', c: C.teal, m: 0.9 }); });
  f.near((q) => { for (const s of [-2, 2]) q.bar([s, 4, 3.9], [s, 5, 4.55], 0.12, { c: C.dark }); for (const z of [-2.6, 0.2, 2.6]) q.at(4.12, 1.0, z, PI / 2, (p) => pane(p, 0, 0, 0, 1.5, 1.4)); q.box(-2.65, 0, 5.1, 1.9, 0.12, 1, { t: 'stone', c: C.stone, bevel: 0.04 }); });
  f.solid(-4.3, 0, -4.7, 4.3, 4, 4.7); w.put('ac_unit', ox - 1.8, Y + 4, 211.5); w.put('planter', ox + 3.2, Y, 218.8); w.put('bench', ox + 0.6, Y, 218.8); radar(w, ox + 1.8, Y + 4, 210.8);
}
function radar(w, x, y, z) {
  w.base(x, z).cyl(x, y, z, 0.5, 0.35, 1.3, { c: C.metal, t: 'metal', seg: 8 }); w.solid(x - 0.6, y, z - 0.6, x + 0.6, y + 1.4, z + 0.6);
  w.mover('west-radar', (b) => { b.box(0, 0, 0, 0.6, 0.4, 0.6, { c: C.dark, bevel: 0.06 }); b.box(0, 0.3, -0.1, 0.22, 0.8, 0.22, { c: C.dark }); b.push().move(0, 1.1, 0).rotX(PI / 2 - 0.4); b.lathe(0, -0.08, 0, [[0.02, 0], [1.1, 0.25], [1.75, 0.8]], { c: 0xe9e2d4, t: 'metal', seg: 14 }); b.lathe(0, 0, 0, [[1.75, 0.76], [1.1, 0.22], [0.02, 0]], { c: 0xd9d2c4, seg: 14 }); for (const a of [0.5, 2.6, 4.7]) b.bar([Math.cos(a) * 1.4, 0.45, Math.sin(a) * 1.4], [0, 1.6, 0], 0.07, { c: C.coral }); b.blob(0, 1.6, 0, 0.18, 0.2, 0.18, { c: C.coral, seg: 7, rings: 5 }); b.pop(); }, (o, t) => { o.position.set(x, y + 1.3, z); o.rotation.y = t * 0.5; }, 420);
}
function tower(w) {
  const x = -357, z = 218, Y = AF.y, b = w.base(x, z), n = w.near(x, z), S = 8, A = { seg: S, flat: true }, H = 12.5, G = Y + H - 0.75, P = (a, R) => [x + Math.cos(a) * R, z - Math.sin(a) * R], K = Math.cos(PI / S);
  b.box(x, Y, z + 0.2, 9.4, 3.6, 8, { t: 'plaster', c: C.cream, ao0: 0.75, no: 'tb' }); b.box(x, Y + 3.6, z + 0.2, 10, 0.4, 8.6, { c: C.ochre, bevel: 0.1, top: { t: 'rooftar', c: 0xc9c0b0 } });
  b.lathe(x, Y + 4, z, [[2.95, 0], [2.6, H - 8.6], [2.6, H - 7.6], [3.6, H - 5.2]], { ...A, t: 'plaster', c: 0xf0e8d8, ao0: 0.8 }); b.lathe(x, Y + 6.8, z, [[2.7, 0], [2.95, 0], [2.95, 1.1], [2.6, 1.1]], { ...A, c: C.coral });
  b.lathe(x, G - 0.45, z, [[3.4, 0], [4.35, 0], [4.35, 0.45], [2.8, 0.45]], { ...A, t: 'concrete', c: 0xd9cfba });
  b.lathe(x, G, z, [[3.0, 0], [3.0, 0.85]], { ...A, t: 'plaster', c: 0xf0e8d8 }); b.lathe(x, G + 0.85, z, [[3.05, 0], [3.85, 2.3]], { ...A, c: 0x5d9fc2, ao0: 0.72 });      // slanted matte blue glass
  for (let i = 0; i < S; i++) for (const [a, k, t, B] of [[i / 4 * PI, 1, 0.22, b], [(i + 0.5) / 4 * PI, K, 0.1, n]]) { const p = P(a, 3.06 * k), q = P(a, 3.87 * k); B.bar([p[0], G + 0.85, p[1]], [q[0], G + 3.15, q[1]], t, { c: C.white, ends: false }); }
  b.lathe(x, G + 3.1, z, [[3.0, 0], [4.35, 0], [4.45, 0.35], [4.2, 0.6], [0.02, 1.05]], { ...A, t: 'metal', c: C.coral });
  b.cyl(x, G + 4, z, 0.12, 0.07, 3.3, { c: C.white, seg: 6 }); b.blob(x, G + 7.35, z, 0.2, 0.2, 0.2, { c: 0xff6a4d, glow: 0.8, seg: 7, rings: 5 }); for (const [h, l] of [[6, 0.9], [6.5, 0.6]]) n.bar([x - l, G + h, z], [x + l, G + h, z], 0.07, { c: C.white });
  for (let i = 0; i < S * 2; i++) { const p = P(i / 8 * PI, i % 2 ? 4.2 * K : 4.2); n.cyl(p[0], G, p[1], 0.05, 0.05, 1, { c: C.ochre, seg: 5, cap: '' }); } for (const h of [0.5, 1]) n.tube(Array.from({ length: S }, (_, i) => { const p = P(i / 4 * PI, 4.2); return [p[0], G + h, p[1]]; }), 0.055, { c: C.ochre, seg: 4, closed: true });
  n.at(x, Y, z + 4.2, 0, (q) => { q.box(-2.6, 0, 0.02, 1.5, 2.4, 0.2, { c: C.white, bevel: 0.04 }); q.box(-2.6, 0, 0.1, 1.15, 2.15, 0.16, { t: 'wood', c: C.blue, bevel: 0.03 }); pane(q, 0.4, 1, 0, 1.8, 1.5); pane(q, 2.7, 1, 0, 1.8, 1.5); iconSign(q, 0, 4.75, 0.2, 1.3, 2, 1, C.ochre); });
  for (const s of [-1, 1]) for (const zz of [-2, 2]) n.at(x + s * 4.7, Y, z + zz, s * PI / 2, (q) => pane(q, 0, 1, 0, 1.7, 1.5));
  for (const [h, a] of [[5, PI / 8], [8.2, PI / 8], [5, -PI * 0.375], [8.2, PI * 0.625]]) { const R = 2.78 * K; n.at(x + Math.sin(a) * R, Y + h, z + Math.cos(a) * R, a, (q) => pane(q, 0, 0, 0, 0.95, 1.2, C.stone, 0x4f86a3)); }
  const st = (r, a, e) => { const p = r * 0.92, q = r * 0.4, d = r * 0.68; w.solid(x - p, a, z - q, x + p, e, z + q); w.solid(x - q, a, z - p, x + q, e, z + p); w.solid(x - d, a, z - d, x + d, e, z + d); };
  w.solid(x - 5, 0, z - 4.1, x + 5, Y + 4, z + 4.5); st(2.85, Y + 4, Y + H - 2); st(4.3, Y + H - 1.2, G); st(3.5, G, G + 3.1); st(4.4, G + 3.1, G + 3.75); st(2.2, G + 3.75, G + 4.1);
}
function fieldThings(w, r) {
  const Y = AF.y, put = (n, x, z, ry, s, o) => w.put(n, x, Y, z, ry || 0, s || 1, o), x = -276, z = 209.5, b = w.base(x, z), n = w.near(x, z);
  put('plane', -296, 225, 0.25);
  // fuel tank on a cradle
  b.push().move(x, Y + 1.95, z).rotZ(PI / 2).lathe(0, -3.6, 0, [[0.02, 0], [0.9, 0.12], [1.4, 0.6], [1.5, 1], [1.5, 6.2], [1.4, 6.6], [0.9, 7.08], [0.02, 7.2]], { t: 'metal', c: 0xf0e8d8, seg: 14 }).lathe(0, -0.8, 0, [[1.49, 0], [1.56, 0.05], [1.56, 1.55], [1.49, 1.6]], { c: C.coral, seg: 14 }).pop();
  for (const s of [-2.3, 2.3]) b.box(x + s, Y, z, 0.7, 0.95, 2.6, { t: 'concrete', c: 0xbdb3a2, bevel: 0.08 }); b.box(x, Y, z, 8.6, 0.16, 4.2, { t: 'concrete', c: 0xcfc6b4, no: 'b' });
  n.box(x + 5.2, Y, z + 1.4, 0.9, 1.7, 0.7, { c: C.coral, t: 'metal', bevel: 0.08 }); n.box(x + 5.2, Y + 1.0, z + 1.77, 0.6, 0.45, 0.06, { c: C.white }); n.tube([[x + 4.8, Y + 1.2, z + 1.7], [x + 4.4, Y + 0.5, z + 2], [x + 4.6, Y + 0.12, z + 2.4], [x + 5.6, Y + 0.1, z + 2.5], [x + 5.8, Y + 1, z + 1.8]], 0.06, { c: C.dark, seg: 5 }); n.cyl(x - 1.8, Y + 3.4, z, 0.35, 0.35, 0.25, { c: C.metal, seg: 9 });
  for (let i = 0; i < 6; i++) n.box(x + 3.95, Y + 0.5 + i * 0.5, z, 0.08, 0.08, 0.7, { c: C.ochre }); for (const s of [-0.35, 0.35]) n.box(x + 3.95, Y, z + s, 0.1, 3.6, 0.1, { c: C.ochre });
  w.solid(x - 3.6, 0, z - 1.4, x + 3.6, Y + 3.3, z + 1.4); w.solid(x + 4.7, 0, z + 1, x + 5.7, Y + 1.7, z + 1.8);
  // windsock on the long lawn
  const wx = -288, wz = 246, ws = w.base(wx, wz); ws.cyl(wx, Y + 0.2, wz, 0.5, 0.4, 0.5, { t: 'concrete', c: 0xcfc6b4, seg: 8 }); ws.cyl(wx, Y + 0.5, wz, 0.14, 0.09, 6.4, { c: C.white, seg: 7 }); w.solid(wx - 0.2, 0, wz - 0.2, wx + 0.2, Y + 6.8, wz + 0.2);
  for (let i = 0; i < 5; i++) { const a = wx + 0.25 + i * 0.85; ws.tube([[a, Y + 6.5 - i * 0.1, wz], [a + 0.85, Y + 6.4 - i * 0.1, wz]], (t) => 0.62 - (i + t) * 0.065, { c: i % 2 ? C.white : 0xee7a3a, seg: 8, sway: 0.2 }); }
  // service cart with two luggage wagons
  const cart = new Frame(w, -282, Y, 232.5, 0.15); cart.near((q) => {
    q.box(0, 0.35, 0, 2.6, 0.55, 1.4, { c: C.yellow, t: 'metal', bevel: 0.12 }); q.box(0.85, 0.9, 0, 0.75, 0.5, 1.2, { c: C.yellow, bevel: 0.12 }); q.box(-0.35, 0.9, 0, 0.7, 0.3, 1.1, { c: C.navy, bevel: 0.08 }); q.box(-0.75, 1.1, 0, 0.18, 0.6, 1.1, { c: C.navy, bevel: 0.06 });
    for (const [a, e] of [[-1.1, 0.6], [-1.1, -0.6], [0.5, 0.6], [0.5, -0.6]]) q.box(a, 0.9, e, 0.09, 1.25, 0.09, { c: C.white, no: 'tb' }); q.box(-0.3, 2.15, 0, 1.95, 0.12, 1.5, { c: C.white, bevel: 0.05 });
    for (let k = 0; k < 2; k++) { const X = -3.2 - k * 2.9; q.box(X, 0.42, 0, 2.2, 0.16, 1.4, { c: C.blue, bevel: 0.05 }); q.box(X + 1.35, 0.42, 0, 0.7, 0.09, 0.12, { c: C.dark }); for (let j = 0; j < 4; j++) q.box(X - 0.55 + (j % 2) * 1.02, 0.58 + (j > 1 ? 0.5 : 0), j % 2 ? 0.1 : -0.1, 0.95, 0.48, 1.05, { c: [0xa8764a, C.coral, C.teal, C.ochre][(j + k) % 4], bevel: 0.09 }); }
    for (const X of [0.85, -0.85, -2.5, -3.9, -5.4, -6.8]) for (const Z of [-0.68, 0.68]) q.push().move(X, 0.3, Z).rotX(PI / 2).cyl(0, -0.11, 0, 0.3, 0.3, 0.22, { c: 0x3c4147, seg: 8, cap: Z > 0 ? 't' : 'b', top: { c: C.white } }).pop(); });
  cart.solid(-1.3, 0, -0.7, 1.3, 1.2, 0.7); cart.solid(-7.2, 0, -0.7, -2.1, 1.4, 0.7);
  for (const [a, c] of [[-305.5, 234.5], [-304.4, 235.4], [-303.4, 234.6], [-286.5, 219], [-287, 229.5], [-346, 232], [-344.8, 232.4]]) put('cone', a, c);
  for (const [nm, a, c, ry, s] of [['crate_stack', -266, 209, 0.1], ['crate', -264, 211.5, 0.5], ['crate', -262.8, 209.4, 0.1], ['crate_stack', -344.8, 208.5], ['barrel', -268.8, 207.5], ['barrel', -267.9, 207], ['barrel', -345, 211.6], ['barrier', -258, 216, 0.2], ['barrier', -254.5, 216.4, 0.2], ['jeep', -254, 211, 1.2], ['bench', -365.5, 222.8], ['planter', -351, 223.4], ['trash', -300.8, 219.2]]) put(nm, a, c, ry, s);
  for (const [nm, a, c, s] of [['palm', -397, 212, 1], ['palm', -390, 226, 0.9], ['palm_small', -381, 211, 1], ['bush', -386, 209, 1], ['bush_flower', -394, 231, 1], ['bush', -379, 232, 1], ['palm', -224, 212, 1], ['palm', -219.6, 229, 0.9], ['bush_flower', -228, 209.5, 1], ['bush', -221, 219, 1], ['bush', -378, 245, 0.9], ['bush_flower', -250, 244.5, 0.9], ['palm_small', -243, 245, 0.9], ['tree_small', -385, 218, 1]]) w.put(nm, a, Y + 0.25, c, r() * 6, s);
  for (let i = 0; i <= 15; i++) for (const zz of [RW.z0 - 0.9, RW.z1 + 0.9]) { const X = -396 + i * 11.6, q = w.near(X, zz); q.cyl(X, Y, zz, 0.2, 0.16, 0.22, { c: C.ochre, seg: 7 }); q.blob(X, Y + 0.22, zz, 0.14, 0.16, 0.14, { c: i % 15 ? 0xfff0b8 : 0xff7a5a, glow: 0.9, seg: 6, rings: 3, half: true }); }
  // hedge rim on the sea side
  for (let i = 0; i < 28; i++) { if (i % 5 === 3) continue; const X = -401 + (i + 0.5) * 6.5, Z = 277.6, h = 0.85 + r() * 0.35; w.base(X, Z).box(X, Y + 0.25, Z, 6.35, h, 1.4, { t: 'leaf', m: 2, c: [0x5ba552, 0x4f9a4c, 0x68ae55][i % 3], bevel: 0.28, ao0: 0.55, no: 'b' }); w.solid(X - 2.9, Y, Z - 0.6, X + 2.9, Y + 0.2 + h, Z + 0.6); }
}

export function build(w) { lighthouse(w); boardwalks(w); airfield(w); }
