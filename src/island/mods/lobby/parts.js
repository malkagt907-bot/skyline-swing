// Small shape helpers for the lobby (pure, on top of the kit).
export const WOOD = 0x9a6a3f, DARK = 0x6f4629, LIGHT = 0xc08d55, END = 0xd9ab74, BARK = 0x86603f, ROPE = 0xcfae78, LEAF = 0x4f9a3f, LEAF2 = 0x6fb34a, LEAF3 = 0x3b8e4a;
export const CORAL = 0xd95c41, OCHRE = 0xe6a94a, TEAL = 0x5fb3a1, CREAM = 0xefe2c4, BANANA = 0xf2c53d, SKYB = 0x6fb0d2, ROSE = 0xd98a7c, METAL = 0x7f8c99, GOLD = 0xe8b23a;
export const BEADS = [CORAL, OCHRE, TEAL, CREAM, SKYB];
/** Run fn, then swap U and V of everything it made (grain along the height). */
export function swapUV(b, fn) { const s = b.uvs.length; fn(); for (let i = s; i < b.uvs.length; i += 2) { const u = b.uvs[i]; b.uvs[i] = b.uvs[i + 1]; b.uvs[i + 1] = u; } }
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = (a) => Math.hypot(a[0], a[1], a[2]) || 1, nrm = (a) => { const l = len(a); return [a[0] / l, a[1] / l, a[2] / l]; };
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const mix = (a, b, t) => { const f = (s) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t); return (f(16) << 16) | (f(8) << 8) | f(0); };
/** Local frame with +y along p→q, origin p. fn(length). */
export function along(b, p, q, fn) {
  const L = len(sub(q, p)), y = nrm(sub(q, p)), x = nrm(crs(y, Math.abs(y[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0])), z = crs(x, y);
  b.push().mul([x[0], y[0], z[0], p[0], x[1], y[1], z[1], p[1], x[2], y[2], z[2], p[2]]); fn(L); b.pop();
}
/** Round log with cut ends: bevelled rim, light end grain with a ring. */
export function log(b, p, q, r, o = {}) {
  along(b, p, q, (L) => {
    const seg = o.seg || 8, g = Math.min(0.05, r * 0.25), c = { t: 'bark', c: BARK, seg, ...o, cap: '' };
    b.lathe(0, 0, 0, o.ends === false ? [[r, 0], [r * (o.taper || 1), L]] : [[r - g, 0], [r, g], [r * (o.taper || 1), L - g], [r * (o.taper || 1) - g, L]], c);
    if (o.ends !== false) { const e = { t: 'plain', c: END, seg, ao: o.ao }; const R = r * (o.taper || 1) - g; for (const [y, rr, down] of [[L, R, false], [0, r - g, true]]) { if (down && o.noBottom) continue; b.disc(0, y, 0, rr, { ...e, down, c: mix(END, WOOD, 0.35) }); b.disc(0, y + (down ? -0.006 : 0.006), 0, rr * 0.72, { ...e, down }); if (r > 0.12) b.disc(0, y + (down ? -0.012 : 0.012), 0, rr * 0.3, { ...e, down, c: mix(END, WOOD, 0.45) }); } }
  });
}
/** Rope from p to q with sag. */
export function rope(b, p, q, o = {}) {
  const n = o.n || (o.sag ? 8 : 1), P = []; for (let i = 0; i <= n; i++) { const t = i / n; P.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - (o.sag || 0) * 4 * t * (1 - t), p[2] + (q[2] - p[2]) * t]); }
  b.tube(P, o.r || 0.035, { t: 'rope', c: ROPE, seg: 5, ...o }); return P;
}
/** Rope wound round a post/log at p along direction d. */
export function wrap(b, p, d, r, h = 0.22, c = ROPE) { along(b, p, [p[0] + d[0], p[1] + d[1], p[2] + d[2]], () => { const n = Math.max(2, Math.round(h / 0.075)), P = [[r, 0]]; for (let i = 0; i < n; i++) P.push([r + 0.045, (h * (i + 0.5)) / n], [r + 0.02, (h * (i + 1)) / n]); P.push([r, h]); b.lathe(0, 0, 0, P, { t: 'plain', c, seg: 8 }); }); }
/** Tree limb: tube with bark grain running along it. r(t). */
export function limb(b, pts, r, o = {}) {
  const s = b.uvs.length, rep = Math.max(1, Math.round((6.28 * (typeof r === 'function' ? r(0.4) : r)) / 2)); b.tube(pts, r, { t: 'bark', c: BARK, seg: 8, ...o });
  for (let i = s; i < b.uvs.length; i += 2) { const u = b.uvs[i]; b.uvs[i] = b.uvs[i + 1] * rep; b.uvs[i + 1] = u; }
}
export function smooth(pts, n = 4) { const out = []; for (let i = 0; i + 1 < pts.length; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n; out.push([0, 1, 2].map((a) => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t * t * t))); } } out.push(pts[pts.length - 1]); return out; }
/** Folded leaf, seen from both sides. d = direction, w = half width. */
export function leaf(b, p, d, L, w, c, o = {}) {
  d = nrm(d); const s = nrm(crs(d, Math.abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0])), u = crs(s, d), P = (a, q, h) => [p[0] + d[0] * a + s[0] * q + u[0] * h, p[1] + d[1] * a + s[1] * q + u[1] * h, p[2] + d[2] * a + s[2] * q + u[2] * h];
  const B0 = p, T = P(L, 0, -L * 0.12), M = P(L * 0.45, 0, L * 0.06), l = P(L * 0.42, -w, -w * 0.2), r = P(L * 0.42, w, -w * 0.2), q = { c, t: 'plain', sway: 0.25, ...o };
  for (const [a, e, f] of [[B0, r, M], [r, T, M], [T, l, M], [l, B0, M]]) for (const k of [1, -1]) { const A = k > 0 ? [a, e, f] : [a, f, e], n = nrm(crs(sub(A[1], A[0]), sub(A[2], A[0]))), i = b.vert(A[0], n, 0, 0, { ...q, ao: k > 0 ? 1 : 0.8 }); b.vert(A[1], n, 0.2, 0, q); b.vert(A[2], n, 0.1, 0.1, q); b.tri(i, i + 1, i + 2); }
}
/** Creeper along points with leaves. */
export function vine(b, pts, r, o = {}) {
  b.tube(pts, o.th || 0.035, { c: 0x5b7a3a, seg: 4, t: 'plain', sway: o.sway || 0 }); const L = o.leaf || 0.28, step = o.step || 1;
  pts.forEach((p, i) => { if (i % step) return; for (let k = 0; k < (o.k || 2); k++) { const a = r() * 6.28; leaf(b, p, [Math.cos(a), -0.35 - r() * 0.5, Math.sin(a) ], L * (0.75 + r() * 0.5), L * 0.34, [LEAF, LEAF2, LEAF3][Math.floor(r() * 3)], { sway: o.sway === undefined ? 0.2 : o.sway }); } });
}
export const hang = (x, y, v, L, r, n = 6) => { const P = [], a = r() * 6; for (let i = 0; i <= n; i++) P.push([x + Math.sin(a + i * 0.8) * 0.12, y - (L * i) / n, v + Math.cos(a + i * 0.9) * 0.12]); return P; };
/** One banana (curved), o = origin of the stem; ang = curl plane round y. */
export function banana(b, x, y, v, ang, s = 1, tilt = 0, c = BANANA) {
  b.at(x, y, v, ang, () => { b.rotZ(tilt); const P = []; for (let i = 0; i <= 4; i++) { const t = i / 4, a = -0.9 + t * 1.8; P.push([Math.sin(a) * 0.2 * s, (0.62 - Math.cos(a)) * 0.2 * s + 0.08 * s, 0]); } b.tube(P, (t) => 0.048 * s * Math.sqrt(Math.max(0.1, 1 - Math.pow(Math.abs(t * 2 - 1), 3))), { c, seg: 5 }); b.blob(P[4][0], P[4][1], 0, 0.02 * s, 0.025 * s, 0.02 * s, { c: 0x6b4a26, seg: 4, rings: 2 }); b.blob(P[0][0], P[0][1], 0, 0.018 * s, 0.018 * s, 0.018 * s, { c: 0x4b3622, seg: 4, rings: 2 }); });
}
/** Bunch hanging from y (stem on top). */
export function bunch(b, x, y, v, s = 1, n = 6) {
  b.cyl(x, y - 0.1 * s, v, 0.05 * s, 0.03 * s, 0.14 * s, { c: 0x7a6a2e, seg: 5 });
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.28, P = []; for (let k = 0; k <= 3; k++) { const t = k / 3; P.push([x + Math.cos(a) * (0.04 + Math.sin(t * 2.2) * 0.13) * s, y - (0.04 + t * 0.34) * s, v + Math.sin(a) * (0.04 + Math.sin(t * 2.2) * 0.13) * s]); } b.tube(P, (t) => (t < 0.2 ? 0.025 : t > 0.9 ? 0.018 : 0.048) * s, { c: i % 2 ? BANANA : 0xe9b834, seg: 5 }); }
}
/** Thick 2D shape on the x-y plane, front at z1. pts counter-clockwise or not, may be concave. */
export function plate(b, pts, z0, z1, o = {}) { b.push().rotX(Math.PI / 2); b.prism(pts.map(([x, y]) => [x, -y]), z0, z1, o); b.pop(); }
export const circ = (x, y, r, n = 12, a0 = 0, a1 = Math.PI * 2) => { const P = []; const full = a1 - a0 > 6.2; for (let i = 0; i < (full ? n : n + 1); i++) { const a = a0 + ((a1 - a0) * i) / n; P.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } return P; };
export const ring2 = (x, y, r0, r1, a0, a1, n = 8) => [...circ(x, y, r1, n, a0, a1), ...circ(x, y, r0, n, a0, a1).reverse()];
export const star = (x, y, r, k = 0.45) => Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * k : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; });
export const arrow = (x, y, s, a) => [[0, 0.5], [0.42, 0.05], [0.17, 0.05], [0.17, -0.5], [-0.17, -0.5], [-0.17, 0.05], [-0.42, 0.05]].map(([p, q]) => [x + (p * Math.cos(a) - q * Math.sin(a)) * s, y + (p * Math.sin(a) + q * Math.cos(a)) * s]);
export const bananaPts = (x, y, s) => [...circ(x, y + 0.3 * s, 0.62 * s, 9, Math.PI * 1.12, Math.PI * 1.88), ...circ(x, y + 0.52 * s, 0.62 * s, 7, Math.PI * 1.17, Math.PI * 1.83).reverse()];
/** Open monkey hand (palm, 4 fingers, thumb) as raised shapes. side = 1 right, -1 left. */
export function hand(b, x, y, s, side, z0, z1, o) {
  plate(b, circ(x, y, 0.2 * s, 9), z0, z1, o);
  for (let i = 0; i < 4; i++) { const a = Math.PI / 2 + (i - 1.5) * 0.28 * -side, c = Math.cos(a), n = Math.sin(a), L = (i === 0 || i === 3 ? 0.36 : 0.43) * s, w = 0.055 * s; plate(b, [[x + c * 0.12 * s - n * w, y + n * 0.12 * s + c * w], [x + c * 0.12 * s + n * w, y + n * 0.12 * s - c * w], [x + c * L + n * w, y + n * L - c * w], [x + c * (L + 0.05 * s), y + n * (L + 0.05 * s)], [x + c * L - n * w, y + n * L + c * w]], z0, z1 - 0.004, o); }
  { const a = Math.PI / 2 + side * 1.15, c = Math.cos(a), n = Math.sin(a), L = 0.33 * s, w = 0.06 * s; plate(b, [[x + c * 0.1 * s - n * w, y + n * 0.1 * s + c * w], [x + c * 0.1 * s + n * w, y + n * 0.1 * s - c * w], [x + c * L + n * w, y + n * L - c * w], [x + c * L - n * w, y + n * L + c * w]], z0, z1 - 0.004, o); }
}
/** Wooden picture board centred at (0, cy), front z = 0.09: three rough planks, frame battens, rope corners, nails. */
export function board(b, w, h, cy, o = {}) {
  const n = Math.max(2, Math.round(h / 0.45)), H = h / n;
  for (let i = 0; i < n; i++) b.box(((i * 7) % 3 - 1) * 0.04, cy - h / 2 + i * H + 0.008, 0, w + ((i * 5) % 3) * 0.06, H - 0.016, 0.1, { t: 'wood', c: mix(LIGHT, WOOD, (i % 3) * 0.3), bevel: 0.03 });
  for (const s of [-1, 1]) { swapUV(b, () => b.box(s * (w / 2 - 0.16), cy - h / 2 - 0.05, -0.07, 0.14, h + 0.1, 0.08, { t: 'wood', c: DARK, bevel: 0.02 })); for (let i = 0; i < n; i++) nail(b, s * (w / 2 - 0.16), cy - h / 2 + (i + 0.5) * H, 0.05); }
  b.quad([-w / 2 + 0.3, cy - h / 2 + 0.07, 0.058], [w / 2 - 0.3, cy - h / 2 + 0.07, 0.058], [w / 2 - 0.3, cy + h / 2 - 0.07, 0.058], [-w / 2 + 0.3, cy + h / 2 - 0.07, 0.058], { t: 'plaster', c: o.paint || CREAM });
}
/** Nail head on a surface facing +z. */
export function nail(b, x, y, z, r = 0.028) { b.push().move(x, y, z).rotX(Math.PI / 2); b.lathe(0, 0, 0, [[r, 0], [r * 0.7, r * 0.6], [0.001, r * 0.8]], { c: 0x5c626a, seg: 6 }); b.pop(); }
export function nailUp(b, x, y, v, r = 0.026) { b.lathe(x, y, v, [[r, 0], [r * 0.7, r * 0.45], [0.001, r * 0.55]], { c: 0x565b62, seg: 6 }); }
/** Hanging lantern, y = top ring; returns lamp centre y. */
export function lantern(b, x, y, v, s = 1, c = OCHRE) {
  const k = s; b.cyl(x, y - 0.12 * k, v, 0.03 * k, 0.03 * k, 0.12 * k, { c: DARK, seg: 5 });
  b.lathe(x, y - 0.32 * k, v, [[0.3 * k, 0], [0.31 * k, 0.04 * k], [0.16 * k, 0.16 * k], [0.05 * k, 0.2 * k]], { c, seg: 10, t: 'plain' }); b.disc(x, y - 0.32 * k, v, 0.3 * k, { down: true, c: 0xffc768, glow: 0.7, seg: 10 });
  b.lathe(x, y - 0.8 * k, v, [[0.13 * k, 0], [0.2 * k, 0.08 * k], [0.21 * k, 0.3 * k], [0.15 * k, 0.48 * k]], { c: 0xffd987, glow: 1, seg: 10 });
  b.lathe(x, y - 0.9 * k, v, [[0.02 * k, -0.04 * k], [0.16 * k, 0], [0.22 * k, 0.06 * k], [0.22 * k, 0.12 * k], [0.14 * k, 0.13 * k]], { c, seg: 10 });
  for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.4, X = x + Math.cos(a) * 0.215 * k, V = v + Math.sin(a) * 0.215 * k; b.bar([X, y - 0.8 * k, V], [X, y - 0.3 * k, V], 0.03 * k, { c: DARK, ends: false }); }
  return y - 0.55 * k;
}
/** Wooden barrel-ish pot with a plant prefab or own leaves. */
export function pot(b, x, v, r, h, c) { b.lathe(x, 0, v, [[r * 0.68, 0], [r * 0.74, 0.04], [r, h * 0.8], [r * 1.12, h * 0.82], [r * 1.14, h], [r * 0.98, h]], { c, t: 'plaster', seg: 12, ao0: 0.7 }); b.disc(x, h - 0.05, v, r * 0.98, { t: 'dirt', c: 0x6b4a30, seg: 12 }); b.lathe(x, h * 0.36, v, [[r * 0.865, 0], [r * 0.9, 0.02], [r * 0.95, h * 0.2], [r * 0.925, h * 0.22]], { c: CREAM, seg: 12 }); }
/** Big-leaf plant: n arching leaves. */
export function plant(b, x, y, v, s, r, n = 9) {
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + r() * 0.5, up = 0.5 + r() * 0.7, L = s * (0.7 + r() * 0.5), c = [LEAF, LEAF2, LEAF3][i % 3]; blade(b, x, y, v, a, up, L, L * 0.17, c); }
}
/** Arching long leaf (4 pieces, fold in the middle, both sides). */
export function blade(b, x, y, v, a, up, L, w, c) {
  const C = Math.cos(a), N = Math.sin(a), M = []; let px = 0, py = 0, e = Math.atan(up * 1.6); const wd = [0.25, 0.95, 1, 0.7, 0.04];
  for (let i = 0; i <= 4; i++) { M.push([px, py]); px += (Math.cos(e) * L) / 4; py += (Math.sin(e) * L) / 4; e -= 0.5; }
  for (const s of [1, -1]) for (const f of [1, -1]) {
    const st = b.vertexCount; for (let i = 0; i <= 4; i++) for (const q of [0, 1]) { const W = q * s * w * wd[i], h = q * w * wd[i] * 0.35; b.vert([x + C * M[i][0] - N * W, y + M[i][1] + h, v + N * M[i][0] + C * W], nrm([-C * 0.35 * f + N * s * 0.3 * f, f, -N * 0.35 * f - C * s * 0.3 * f]), i / 4, q * 0.3, { c: q ? c : mix(c, 0xcfe08a, 0.45), ao: f > 0 ? 1 : 0.75, sway: 0.15 }); }
    for (let i = 0; i < 4; i++) { const p = st + i * 2; if (s * f > 0) b.tri(p, p + 1, p + 3).tri(p, p + 3, p + 2); else b.tri(p, p + 3, p + 1).tri(p, p + 2, p + 3); }
  }
}
/** Cushion / beanbag. */
export const cushion = (b, x, y, v, r, h, c, seed = 1) => { b.blob(x, y + h * 0.5, v, r, h * 0.55, r, { c, t: 'plaster', seg: 12, rings: 6, lump: 0.06, seed, ao0: 0.65 }); b.blob(x, y + h * 1.02, v, 0.06, 0.04, 0.06, { c: CREAM, seg: 6, rings: 3 }); };
/** Crate with real frame. */
export function crate(b, x, y, v, s, ry = 0, c = LIGHT) { b.at(x, y, v, ry, () => { b.box(0, 0.02, 0, s * 0.92, s * 0.94, s * 0.92, { t: 'wood', c: mix(c, DARK, 0.25), no: 'b', ao0: 0.75 }); const w = s * 0.13, e = s / 2 - w / 2; for (const i of [-1, 1]) for (const j of [-1, 1]) { swapUV(b, () => b.box(i * e, 0, j * e, w, s, w, { t: 'wood', c, bevel: 0.02, no: 'b' })); } for (const y0 of [0, s - w]) for (const j of [-1, 1]) { b.box(0, y0, j * e, s - 2 * w, w, w * 0.96, { t: 'wood', c }); b.box(j * e, y0, 0, w * 0.96, w, s - 2 * w, { t: 'wood', c }); } for (const j of [-1, 1]) b.bar([-e * 0.85, w, j * (s * 0.475)], [e * 0.85, s - w, j * (s * 0.475)], 0.03, { h: w, t: 'wood', c: mix(c, 0xffffff, 0.1), ends: false }); }); }
