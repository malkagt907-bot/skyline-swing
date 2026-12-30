// ARRIVAL ROOF: the first place players see. Brick block 48 x 38 m, roof surface y = 24 (L.SPAWN), garden on top.
// Also exports small hand-made garden shapes (leaf plants, flowers, grass tufts, planters) used by plaza.js.
const X0 = -59, X1 = -11, Z0 = 71, Z1 = 109, Y = 24, CX = -35, CZ = 90;
const WOOD = 0xa9713f, WOOD2 = 0x94602f, WOOD3 = 0xb98450, STONE = 0xd8cbb0, STONE2 = 0xc6b896, BRICK = 0xc0614a, GRASS = 0x7cb551, IRON = 0x56616c;
export const LEAVES = [0x4f9d49, 0x3f8a46, 0x67ad4c, 0x5aa65a, 0x2f7d49], PETALS = [0xe8584f, 0xf2b63c, 0xf6efe2, 0xe67fa6, 0xa06cc4, 0xf08a3c];
const nrm = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };

// ---------------------------------------------------------------- garden shapes
/** One broad arching leaf, seen from both sides. o.lite = flat and cheap (6 triangles), else with a centre fold (20). */
export function leaf(b, x, y, z, a, len, wid, rise, o) {
  const c = Math.cos(a), s = -Math.sin(a), lite = o.lite, N = lite ? 2 : 3, W = lite ? [0.45, 1, 0] : [0.35, 1, 0.8, 0], V = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, h = len * (t * 1.05 - 0.18 * t * t), yy = y + rise * Math.sin(Math.min(1, t * 1.02) * 2.35) / 0.92, w = (wid / 2) * W[i], k = 0.5 + 0.5 * Math.min(1, t * 2), fold = w * 0.35;
    const px = x + c * h, pz = z + s * h, row = [];
    for (const q of i === N ? [0] : lite ? [-1, 1] : [-1, 0, 1]) row.push(b.vert([px - s * q * w, yy + (q ? fold : 0), pz + c * q * w], nrm(c * 0.25 + s * q * 0.45, 1, s * 0.25 - c * q * 0.45), q * 0.2 + 0.5, t, { ...o, sway: (o.sway || 0) * t }, k));
    V.push(row);
  }
  const T = (p, q, r) => b.tri(p, q, r).tri(p, r, q);
  for (let i = 0; i < N; i++) { const A = V[i], B = V[i + 1]; for (let j = 0; j + 1 < A.length; j++) if (B.length === 1) T(A[j], A[j + 1], B[0]); else { T(A[j], A[j + 1], B[j + 1]); T(A[j], B[j + 1], B[j]); } }
}
/** Rosette of leaves. o: n, len, wid, rise, c */
export function plant(b, r, x, y, z, o = {}) {
  const n = o.n || 8, a0 = r() * 6.28, L = o.len || 0.7;
  for (let i = 0; i < n; i++) { const inner = i >= n * 0.6, l = L * (inner ? 0.6 : 0.85 + r() * 0.3); leaf(b, x, y, z, a0 + i * 2.4, l, (o.wid || 0.24) * (inner ? 0.8 : 1), (o.rise || 0.45) * (inner ? 1.35 : 0.75 + r() * 0.4), { c: o.c || LEAVES[(i + Math.floor(a0 * 3)) % 3], sway: 0.25, lite: L < 0.4 }); }
}
/** Open flower head with a bright centre, turned by a and leaning forward. */
export function flower(b, x, y, z, s, c, a = 0, lean = 0.5) {
  b.push().move(x, y, z).rotY(a).rotX(lean); const o = { c, sway: 0.2 }, m = b.vert([0, -s * 0.12, 0], [0, 1, 0], 0, 0, o, 0.8), st = b.vertexCount;
  for (let j = 0; j < 10; j++) { const t = (j / 10) * 6.283, R = j % 2 ? s * 0.5 : s; b.vert([Math.cos(t) * R, s * 0.12, -Math.sin(t) * R], nrm(Math.cos(t) * 0.3, 1, -Math.sin(t) * 0.3), 0.2, 0.2, o); }
  for (let j = 0; j < 10; j++) b.tri(m, st + j, st + ((j + 1) % 10));
  b.cyl(0, -s * 0.05, 0, s * 0.3, 0, s * 0.2, { seg: 5, c: 0xf4c542, sway: 0.2 }); b.pop();
}
/** Tuft of grass blades. */
export function tuft(b, r, x, y, z, h = 0.22, n = 6, c) {
  for (let i = 0; i < n; i++) {
    const a = r() * 6.28, d = r() * h * 0.35, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, w = h * 0.1, H = h * (0.6 + r() * 0.5), l = h * (0.2 + r() * 0.35), t = a + 1.57, o = { c: c || [0x6fae48, 0x84bd55, 0x5c9c42][Math.floor(r() * 3)], sway: 0.15 };
    const A = b.vert([px - Math.cos(t) * w, y, pz - Math.sin(t) * w], [0, 1, 0], 0, 0, o, 0.75), B = b.vert([px + Math.cos(t) * w, y, pz + Math.sin(t) * w], [0, 1, 0], 0.1, 0, o, 0.75), C = b.vert([px + Math.cos(a) * l, y + H, pz + Math.sin(a) * l], nrm(Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3), 0, 0.2, o);
    b.tri(A, B, C).tri(A, C, B);
  }
}
/** Wooden beam: grain runs along its length (local x). (cx, cz) centre, y0 bottom. */
export function board(b, cx, y0, cz, len, h, d, ry, o = {}) { b.push().move(cx, y0, cz); if (ry) b.rotY(ry); b.box(0, 0, 0, len, h, d, { t: 'wood', c: WOOD, ...o }); b.pop(); }
/** Upright wooden post, grain running up, soft edges. */
export function post(b, x, y, z, w, h, o = {}) { b.box(x, y, z, w, h, w, { t: 'bark', m: 3, c: WOOD3, bevel: w * 0.16, no: 'b', ao0: 0.75, ...o }); }
/** Big plank planter full of plants. kind: 'jungle' | 'flowers' | 'mix' */
export function planter(w, x, y, z, len, d, h, seed, kind = 'mix', ry = 0) {
  const b = w.near(x, z), r = w.L.rng(seed), k = 0.16; b.push().move(x, y, z); if (ry) b.rotY(ry);
  const n = 3, bh = (h - 0.08) / n;
  for (let i = 0; i < n; i++) { const c = [WOOD, WOOD2, WOOD3][(i + seed) % 3], y0 = 0.04 + i * bh; for (const s of [-1, 1]) { b.box(0, y0, s * (d / 2 - 0.05), len - 0.1, bh - 0.025, 0.1, { t: 'wood', c, no: 'bew', ao0: i ? 1 : 0.7 }); board(b, s * (len / 2 - 0.05), y0, 0, d - 0.1, bh - 0.025, 0.1, Math.PI / 2, { c, no: 'bew', ao0: i ? 1 : 0.7 }); } }
  b.box(0, 0.05, 0, len - 0.12, h - 0.16, d - 0.12, { c: 0x4a3322, no: 'bt' });
  b.quad([-len / 2 + 0.1, h - 0.1, d / 2 - 0.1], [len / 2 - 0.1, h - 0.1, d / 2 - 0.1], [len / 2 - 0.1, h - 0.1, -d / 2 + 0.1], [-len / 2 + 0.1, h - 0.1, -d / 2 + 0.1], { t: 'dirt', c: 0x9a6a48 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) post(b, sx * (len / 2 - 0.02), 0, sz * (d / 2 - 0.02), k, h + 0.07, { c: WOOD2 });
  const N = Math.max(2, Math.round(len / 0.62));
  for (let i = 0; i < N; i++) {
    const px = -len / 2 + 0.3 + ((len - 0.6) * i) / (N - 1), pz = (r() - 0.5) * (d - 0.65), big = kind !== 'flowers' && i % 2 === seed % 2;
    if (big) plant(b, r, px, h - 0.12, pz, { n: 8, len: 0.55 + r() * 0.3, wid: 0.2 + r() * 0.1, rise: 0.4 + r() * 0.25 });
    else { plant(b, r, px, h - 0.12, pz, { n: 5, len: 0.34, wid: 0.16, rise: 0.2 }); const c = PETALS[Math.floor(r() * 6)]; for (let j = 0; j < (kind === 'jungle' ? 2 : 4); j++) { const a = r() * 6.28, q = 0.08 + r() * 0.16; flower(b, px + Math.cos(a) * q, h + 0.12 + r() * 0.14, pz + Math.sin(a) * q, 0.075 + r() * 0.03, c, r() * 6.28, 0.5); } }
  }
  b.pop(); w.far(x, z).box(x, y, z, ry ? d : len, h + 0.3, ry ? len : d, { c: 0x6d8a45, no: 'b' });
  const a = ry ? d / 2 : len / 2, c = ry ? len / 2 : d / 2; w.solid(x - a, y, z - c, x + a, y + h, z + c);
}
/** Irregular rounded outline. */
export function blobPts(cx, cz, rx, rz, seed, n = 44, box, sq = 0.75) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = 1 + 0.075 * Math.sin(3 * a + seed) + 0.055 * Math.sin(5 * a + seed * 2.1) + 0.03 * Math.sin(11 * a + seed * 3.3);
    let x = cx + Math.sign(c) * Math.pow(Math.abs(c), sq) * rx * q, z = cz + Math.sign(s) * Math.pow(Math.abs(s), sq) * rz * q;
    if (box) { x = Math.max(box[0], Math.min(box[1], x)); z = Math.max(box[2], Math.min(box[3], z)); } out.push([x, z]);
  }
  return out;
}
export function inside(P, x, z) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; }
/** Flat natural stone. */
export function flag(b, r, x, y, z, rx, rz, c = STONE) { b.at(x, y, z, r() * 3, (q) => { q.lathe(0, 0, 0, [[1, 0], [0.99, 0.045], [0.9, 0.07]], { seg: 8, rx, rz, t: 'rock', m: 3, c, ao0: 0.7 }); q.disc(0, 0.07, 0, 0.9, { seg: 8, rx, rz, t: 'rock', m: 3, c }); }); }
/** Striped awning on a wall: local z = 0 is the wall, hangs out to +z. n = scallops per metre. */
export function awning(b, x, y, z, ry, len, out, drop, c, n = 1) {
  b.at(x, y, z, ry, (q) => {
    const h = len / 2, o = { t: 'stripe', c }, u = Math.round(len), A = [-h, 0, 0.02], B = [h, 0, 0.02], C = [h, -drop, out], D = [-h, -drop, out], v = 0.32, e = out - 0.005;
    q.quad(D, C, B, A, { ...o, uv: [0, 0, u, 1] }); q.quad(A, B, C, D, { ...o, uv: [0, 0, u, 1], ao: 0.6 });
    for (let i = 0; i < u * n; i++) {
      const s = len / (u * n), p = -h + s * i, g = { ...o, uv: [i / n, 0, (i + 1) / n, 0.3] };
      q.quad([p + s * 0.12, -drop - v, out], [p + s * 0.88, -drop - v, out], [p + s, -drop, out], [p, -drop, out], g);
      q.quad([p + s * 0.88, -drop - v, e], [p + s * 0.12, -drop - v, e], [p, -drop, e], [p + s, -drop, e], { ...g, ao: 0.6 });
    }
    for (const s of [-1, 1]) { const N = [s, 0, 0], a = q.vert([s * h, 0, 0.02], N, 0, 0, { c }), d = q.vert([s * h, -drop, out], N, 1, 0, { c }), f = q.vert([s * h, -drop, 0.02], N, 0, 1, { c }); q.tri(a, d, f).tri(a, f, d); }
  });
}
/** Four straight bars round a rectangle: from `inn` inside to `out` outside the line. */
export function frame(b, x0, z0, x1, z1, out, inn, y0, y1, o = {}) {
  const t = out + inn, h = y1 - y0, m = (out - inn) / 2, W = x1 - x0 + out * 2, D = z1 - z0 - inn * 2, e = { ...o, no: (o.no || '') + 'ns' };
  b.box((x0 + x1) / 2, y0, z0 - m, W, h, t, o); b.box((x0 + x1) / 2, y0, z1 + m, W, h, t, o); b.box(x0 - m, y0, (z0 + z1) / 2, t, h, D, e); b.box(x1 + m, y0, (z0 + z1) / 2, t, h, D, e);
}
export function frameSolid(w, x0, z0, x1, z1, out, inn, y0, y1) { w.solid(x0 - out, y0, z0 - out, x1 + out, y1, z0 + inn); w.solid(x0 - out, y0, z1 - inn, x1 + out, y1, z1 + out); w.solid(x0 - out, y0, z0 + inn, x0 + inn, y1, z1 - inn); w.solid(x1 - inn, y0, z0 + inn, x1 + out, y1, z1 - inn); }
/** Solid given in a local frame turned by a multiple of 90 degrees. */
export function solidAt(w, x, y, z, ry, q) { const c = Math.round(Math.cos(ry)), s = Math.round(Math.sin(ry)), f = (X, Z) => [x + c * X + s * Z, z - s * X + c * Z], a = f(q[0], q[2]), e = f(q[3], q[5]); w.solid(a[0], y + q[1], a[1], e[0], y + q[4], e[1]); }
/** Clay pot with a plant (kind 0) or flowers (kind 1..5 = colour). */
export function pot(w, r, x, y, z, s, c = 0xc9683f, kind = 0) {
  const n = w.near(x, z); n.lathe(x, y, z, [[0.2 * s, 0], [0.29 * s, 0.4 * s], [0.34 * s, 0.42 * s], [0.34 * s, 0.52 * s], [0.28 * s, 0.52 * s], [0.27 * s, 0.45 * s]], { seg: 10, c, t: 'plaster', flat: true, ao0: 0.7 }); n.disc(x, y + 0.46 * s, z, 0.275 * s, { seg: 10, t: 'dirt', c: 0x8d6244 });
  plant(n, r, x, y + 0.45 * s, z, kind ? { n: 6, len: 0.35 * s, wid: 0.17 * s, rise: 0.25 * s } : { n: 10, len: 0.7 * s, wid: 0.2 * s, rise: 0.75 * s });
  if (kind) for (let i = 0; i < 6; i++) { const a = i * 1.05 + r(); flower(n, x + Math.cos(a) * 0.16 * s, y + (0.68 + r() * 0.12) * s, z + Math.sin(a) * 0.16 * s, 0.09 * s, PETALS[(kind + (i % 2)) % 6], r() * 6, 0.5); }
  w.solid(x - 0.3 * s, y, z - 0.3 * s, x + 0.3 * s, y + 0.52 * s, z + 0.3 * s);
}

// ---------------------------------------------------------------- the building under the garden
const SIDES = [   // wall frames: local x runs left→right seen from outside, local +z points out of the wall
  { k: 's', x: CX, z: Z1, ry: 0, len: 48, bays: 16 }, { k: 'e', x: X1, z: CZ, ry: Math.PI / 2, len: 38, bays: 13 },
  { k: 'n', x: CX, z: Z0, ry: Math.PI, len: 48, bays: 16 }, { k: 'w', x: X0, z: CZ, ry: -Math.PI / 2, len: 38, bays: 13 }];
const fy = (i) => 4.4 + 3.2 * i;                                     // floor line i (0 = first floor above the shops)

function fireEscape(w, S, u) {
  const b = w.near(S.x, S.z), o = { t: 'metal', c: IRON }, W = 5.2, D = 1.35, h = W / 2;
  b.push().move(S.x, 0, S.z).rotY(S.ry).move(u, 0, 0);
  for (let i = 0; i < 6; i++) {
    const y = fy(i) + 0.15; b.box(0, y, D / 2 + 0.05, W, 0.12, D, { ...o, no: 'n' });
    for (const q of [0.5, 0.98]) { b.box(0, y + q, D, W, 0.07, 0.07, o); for (const s of [-1, 1]) b.box(s * (h - 0.035), y + q, D / 2, 0.07, 0.07, D, { ...o, no: 'ns' }); }
    for (let k = 0; k <= 6; k++) b.box(-h + 0.04 + ((W - 0.08) * k) / 6, y + 0.12, D, 0.06, 0.88, 0.06, { ...o, no: 'tb' });
    for (const s of [-1, 1]) b.bar([s * (h - 0.4), y, D - 0.1], [s * (h - 0.4), y - 0.75, 0.03], 0.08, { ...o, ends: false });
    if (i < 5) {
      const d = i % 2 ? -1 : 1, p = [-d * 1.9, y + 0.12], q = [d * 1.5, y + 3.3];
      for (const s of [0.23, 0.87]) b.bar([p[0], p[1], s], [q[0], q[1], s], 0.06, { ...o, h: 0.18, ends: false });
      for (let k = 1; k < 10; k++) b.box(p[0] + ((q[0] - p[0]) * k) / 10, p[1] + ((q[1] - p[1]) * k) / 10, 0.55, 0.3, 0.05, 0.58, { ...o, no: 'ns' });
    }
    solidAt(w, S.x, 0, S.z, S.ry, [u - h, y, 0, u + h, y + 0.12, D + 0.05]); solidAt(w, S.x, 0, S.z, S.ry, [u - h, y + 0.12, D - 0.05, u + h, y + 1.05, D + 0.05]);
  }
  const y = fy(5) + 0.27, x = h - 0.75; for (const s of [-0.25, 0.25]) b.box(x + s, y, 0.75, 0.07, 4.6, 0.07, o); for (let k = 0; k < 11; k++) b.box(x, y + 0.3 + k * 0.4, 0.75, 0.5, 0.06, 0.06, { ...o, no: 'ew' });
  solidAt(w, S.x, 0, S.z, S.ry, [u + x - 0.3, y, 0.7, u + x + 0.3, y + 4.6, 0.82]); b.pop();
}
function balcony(w, S, u, i, r) {
  const b = w.near(S.x, S.z), y = fy(i), W = 2.7, D = 1.15, m = { t: 'metal', c: IRON }; b.push().move(S.x, y, S.z).rotY(S.ry).move(u, 0, 0);
  b.box(0, -0.02, D / 2, W, 0.2, D, { t: 'concrete', c: STONE, bevel: 0.05, no: 'n' });
  for (const s of [-1, 1]) { b.bar([s * 0.95, -0.02, 0.8], [s * 0.95, -0.6, 0.02], 0.16, { t: 'concrete', c: STONE2, ends: false }); for (const q of [0.55, 0.95]) b.box(s * (W / 2 - 0.07), q, D / 2, 0.07, 0.07, D - 0.1, { ...m, no: 'n' }); }
  for (const q of [0.55, 0.95]) b.box(0, q, D - 0.07, W, 0.07, 0.07, m);
  for (let k = 0; k <= 8; k++) b.box(-W / 2 + 0.07 + ((W - 0.14) * k) / 8, 0.18, D - 0.07, 0.05, 0.8, 0.05, { ...m, no: 'tb' });
  b.box(0, 0.62, D + 0.12, W - 0.5, 0.26, 0.3, { t: 'wood', c: WOOD2, no: 'n' });
  for (let k = 0; k < 5; k++) { const x = -W / 2 + 0.5 + (k * (W - 1)) / 4; plant(b, r, x, 0.86, D + 0.12, { n: 5, len: 0.3, wid: 0.15, rise: 0.16 }); flower(b, x + 0.1, 1.06, D + 0.2, 0.09, PETALS[(k + i) % 6], 0, 0.9); }
  b.pop(); solidAt(w, S.x, y, S.z, S.ry, [u - W / 2, -0.02, 0, u + W / 2, 0.18, D]); solidAt(w, S.x, y, S.z, S.ry, [u - W / 2, 0.18, D - 0.12, u + W / 2, 1.02, D]);
}
function building(w) {
  const b = w.base(CX, CZ), n = w.near(CX, CZ), r = w.L.rng(501), st = { t: 'concrete', c: STONE };
  b.facadeBox(X0, Z0, X1, Z1, fy(0), fy(5), { t: 'win_brick', c: BRICK, vary: 1, floors: 5, u0: 7, v0: 3, bay: 2.95 });
  b.facadeBox(X0, Z0, X1, Z1, fy(5), 23.6, { t: 'win_arch', c: BRICK, vary: 1, floors: 1, u0: 19, bay: 2.95 });
  for (const S of SIDES) {
    const street = S.k === 's' || S.k === 'e', bw = S.len / S.bays, h = S.len / 2, e = S.k === 'e' ? 1 : 0;
    for (const q of [b, n]) q.push().move(S.x, 0, S.z).rotY(S.ry);
    if (!street) b.quad([-h, 0, 0], [h, 0, 0], [h, 4.4, 0], [-h, 4.4, 0], { t: 'brick', c: 0xa9543f, ao0: 0.7 });
    else for (let i = 0; i < S.bays; i++) { const g = Math.floor(i / 4), t = i % 4 === 2 ? 'shop_door' : g % 2 ? 'shop_b' : 'shop_a', x = -h + i * bw; b.quad([x, 0, 0], [x + bw, 0, 0], [x + bw, 4.4, 0], [x, 4.4, 0], { t, c: [0x3f8f86, 0xb5523c, 0x5b83a6, 0x8a6a3e][g % 4], uv: [0, 0, 1, 1], ao0: 0.8 }); }
    for (let i = 4; i < S.bays; i += 4) b.box(-h + i * bw, 0, 0.1, 0.55, 23.1, 0.2, { ...st, no: 'tbn', ao0: 0.8 });      // stone piers
    if (street) for (let g = 0; g * 4 < S.bays; g++) {
      const k = Math.min(4, S.bays - g * 4), x = -h + (g * 4 + k / 2) * bw, L = k * bw - 0.9, c = [0x3f9c8f, 0xd95c41, 0x4f86b5, 0xe6a94a][(g + e) % 4]; if (k < 2) continue;
      n.push().move(x, 0, 0); awning(n, 0, 3.35, 0.06, 0, L, 1.7, 0.75, c, 2);
      if (g % 2 === 0) { const v = 0.25 * (g / 2 + e * 2); n.box(0, 3.5, 0.14, 4.6, 0.9, 0.16, { c: 0x6a4a2c, bevel: 0.05, no: 'n' }); n.quad([-1.7, 3.56, 0.235], [1.7, 3.56, 0.235], [1.7, 4.34, 0.235], [-1.7, 4.34, 0.235], { t: 'soon', uv: [0, v, 1, v + 0.25] }); }
      n.pop(); solidAt(w, S.x, 0, S.z, S.ry, [x - L / 2, 2.6, 0, x + L / 2, 2.95, 1.7]);
    }
    for (const s of [-1, 1]) for (let k = 0; k < 25; k++) { const L = k % 2 ? 0.62 : 1.0, y = 0.02 + k * 0.92; n.box(s * (h + 0.06 - L / 2), y, 0.05, L, 0.86, 0.12, { t: 'concrete', c: k % 3 ? STONE : STONE2, no: 'nb' }); }      // corner stones
    for (let k = 0; k < S.len / 0.95 - 0.5; k++) n.box(-h + 0.5 + k * 0.95, 22.92, 0.2, 0.42, 0.38, 0.3, { ...st, c: STONE2, no: 'nt' });      // blocks under the cornice
    b.pop(); n.pop();
    if (street) for (const [bay, i] of e ? [[2, 1], [2, 3], [6, 2], [10, 1], [10, 3]] : [[6, 1], [6, 3], [9, 2], [13, 1], [13, 3]]) balcony(w, S, -h + (bay + 0.5) * bw, i, r);
  }
  // ledges to climb, then the cornice and the stone curb the railing stands on
  for (const [y, h, o] of [[4.22, 0.4, 0.5], [10.68, 0.26, 0.34], [20.28, 0.28, 0.4]]) { frame(b, X0, Z0, X1, Z1, o, 0, y, y + h, st); frameSolid(w, X0, Z0, X1, Z1, o, 0, y, y + h); }
  frame(b, X0, Z0, X1, Z1, 0.3, 0, 23.3, 23.52, { ...st, c: STONE2 }); frame(b, X0, Z0, X1, Z1, 0.55, 0, 23.52, 23.86, st); frame(b, X0, Z0, X1, Z1, 0.42, 0.45, 23.86, 24.15, { ...st, c: 0xe2d7bf, no: 'b' });
  frameSolid(w, X0, Z0, X1, Z1, 0.55, 0, 23.3, 23.86); frameSolid(w, X0, Z0, X1, Z1, 0.42, 0.45, 23.86, 24.15);
  w.solid(X0, 0, Z0, X1, Y, Z1);
  fireEscape(w, SIDES[0], -19.5); fireEscape(w, SIDES[3], 4.4); fireEscape(w, SIDES[2], 16.5);
  for (const [k, u] of [[0, -11], [0, 9], [0, 21], [1, -16], [1, 5], [1, 15], [3, -13], [2, -20], [2, 3]]) { const S = SIDES[k], c = Math.cos(S.ry), s = Math.sin(S.ry), q = 0.62; w.put('vine', S.x + c * u + s * q, 24.1, S.z - s * u + c * q, S.ry, 1); }
}

// ---------------------------------------------------------------- roof garden
const DECK = { x0: -30, x1: -11.45, z0: 71.45, z1: 86 }, DY = 24.16;
const B4 = [X0 + 0.45, X1 - 0.45, Z0 + 0.45, Z1 - 0.45];
const LAWNS = [blobPts(-49.2, 84.5, 9.4, 12.8, 1.3, 52, B4), blobPts(-18.6, 99.6, 6.6, 8.6, 4.1, 44, B4), blobPts(-37.6, 102.6, 5.6, 6, 2.2, 36, [-43.4, -32.4, Z0, Z1 - 0.45]), blobPts(-35.6, 81.2, 4.6, 2.7, 5.2, 30, [-41, -30.3, 77.4, 85])];
const onLawn = (x, z) => LAWNS.some((P) => inside(P, x, z));

function ground(w) {
  const b = w.base(CX, CZ), n = w.near(CX, CZ), f = w.far(CX, CZ), r = w.L.rng(88);
  b.quad([X0, 23.94, Z1], [X1, 23.94, Z1], [X1, 23.94, Z0], [X0, 23.94, Z0], { t: 'dirt', c: 0x9c9070 });
  f.quad([B4[0], 24, B4[3]], [B4[1], 24, B4[3]], [B4[1], 24, B4[2]], [B4[0], 24, B4[2]], { t: 'sidewalk', m: 4.4, c: 0xcfc4ad });
  // big paving slabs: every one a real piece with soft edges
  const nx = 20, nz = 16, sx = (B4[1] - B4[0]) / nx, sz = (B4[3] - B4[2]) / nz, deep = (x, z) => onLawn(x, z) || (x > DECK.x0 && z < DECK.z1);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = B4[0] + (i + 0.5) * sx, z = B4[2] + (j + 0.5) * sz, q = sx / 2, e = sz / 2; if ([[-q, -e], [q, -e], [q, e], [-q, e], [0, -e], [0, e], [-q, 0], [q, 0]].every(([a, c]) => deep(x + a, z + c))) continue;
    const g = 0.025, v = 0.05, a = [x - q + g, x + q - g, z - e + g, z + e - g], c = [0xd6cbb5, 0xcdc2ac, 0xdcd2bd, 0xc8bca4, 0xd2c5ab][Math.floor(r() * 5)], u = r(), vv = r(), o = { t: 'concrete', c };
    const T = [[a[0] + v, Y, a[3] - v], [a[1] - v, Y, a[3] - v], [a[1] - v, Y, a[2] + v], [a[0] + v, Y, a[2] + v]], G = [[a[0], Y - 0.045, a[3]], [a[1], Y - 0.045, a[3]], [a[1], Y - 0.045, a[2]], [a[0], Y - 0.045, a[2]]];
    n.quad(...T, { ...o, uv: [u, vv, u + 0.6, vv + 0.58] }); for (let k = 0; k < 4; k++) n.quad(G[k], G[(k + 1) % 4], T[(k + 1) % 4], T[k], { ...o, ao: 0.78 });
  }
  // lawns: a thick turf edge, tufts along the rim, small wild flowers
  for (const P of LAWNS) {
    b.prism(P, 23.94, 24.06, { t: 'grass', c: GRASS, smooth: true, ao0: 0.6 }); let a = 0;
    for (let i = 0; i < P.length; i++) { const [x0, z0] = P[i], [x1, z1] = P[(i + 1) % P.length], k = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.42); a += (x0 * z1 - x1 * z0) / 2; for (let j = 0; j < k; j++) { const t = (j + r() * 0.7) / k; tuft(n, r, x0 + (x1 - x0) * t, 24.0, z0 + (z1 - z0) * t, 0.13 + r() * 0.1, 5); } }
    const xs = P.map((p) => p[0]), zs = P.map((p) => p[1]), bx = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    for (let i = 0; i < Math.abs(a) * 1.1; i++) { const x = bx[0] + r() * (bx[1] - bx[0]), z = bx[2] + r() * (bx[3] - bx[2]); if (!inside(P, x, z)) continue; tuft(n, r, x, 24.05, z, 0.1 + r() * 0.12, 5); if (r() < 0.16) flower(n, x + 0.05, 24.15, z, 0.035 + r() * 0.015, r() < 0.6 ? 0xfaf6ea : 0xf4c93f, r() * 6, 0.3); }
  }
  // stepping stones: spawn → portal, spawn → tree, deck → bench lawn
  for (const [x, z, s] of [[-42.6, 93.2, 0.62], [-44.3, 94.5, 0.55], [-45.9, 95.6, 0.66], [-47.4, 96.9, 0.52], [-48.8, 98.1, 0.6], [-43.2, 86.5, 0.6], [-44.8, 85.5, 0.5], [-46.2, 86.2, 0.56], [-22.9, 96.3, 0.6], [-21.2, 97.2, 0.52], [-19.8, 98.4, 0.6], [-18.2, 99.2, 0.5]]) flag(n, r, x, onLawn(x, z) ? 24.04 : 23.98, z, s * 1.15, s * 0.85, [0xc9c0ae, 0xbdb39f, 0xd3c9b5][Math.floor(r() * 3)]);
  // pebbles, fallen leaves, weeds in the joints
  for (let i = 0; i < 70; i++) { const P = LAWNS[i % 4], p = P[Math.floor(r() * P.length)], x = p[0] + (r() - 0.5) * 0.8, z = p[1] + (r() - 0.5) * 0.8; if (x < B4[0] + 0.1 || x > B4[1] - 0.1 || z < B4[2] + 0.1 || z > B4[3] - 0.1) continue; const s = 0.03 + r() * 0.05; n.blob(x, Y + (inside(P, x, z) ? 0.06 : 0) + s * 0.2, z, s * 1.2, s * 0.7, s, { seg: 5, rings: 3, half: true, c: [0xb9b0a0, 0xa79d8c, 0xd0c7b6][i % 3] }); }
  for (let i = 0; i < 60; i++) { const x = -57 + r() * 31, z = 73 + r() * 34; leaf(n, x, onLawn(x, z) ? 24.075 : 24.012, z, r() * 6.28, 0.13 + r() * 0.07, 0.07, 0.02, { lite: true, c: [0x7aa644, 0xc99a3a, 0xb8733a, 0x5f9a45][i % 4] }); }
  for (let i = 0; i < 46; i++) { const k = 1 + Math.floor(r() * (nx - 1)), x = B4[0] + k * sx, z = B4[2] + r() * (B4[3] - B4[2]); if (Math.hypot(x - CX, z - CZ) > 1.5 && !deep(x, z)) tuft(n, r, x, 23.97, z, 0.09 + r() * 0.07, 5); }
  // wood deck with single boards and nails
  const W = DECK.x1 - DECK.x0, D = DECK.z1 - DECK.z0, N = 40, pw = D / N, mx = (DECK.x0 + DECK.x1) / 2, mz = (DECK.z0 + DECK.z1) / 2; f.box(mx, 24.0, mz, W, 0.16, D, { t: 'wood', c: WOOD3, no: 'bne' });
  for (let i = 0; i < N; i++) {
    const z = DECK.z0 + (i + 0.5) * pw, cut = DECK.x0 + W * [0.36, 0.7, 0.5][i % 3], h = (pw - 0.022) / 2;
    for (const [a, c] of [[DECK.x0 - 0.06, cut], [cut, DECK.x1]]) {
      const o = { c: [WOOD3, 0xb07a48, 0xc08c58, 0xaa7442][Math.floor(r() * 4)] }, u = r(), v = (Math.floor(r() * 5) + 0.06) / 5, l = a + 0.006, e = c - 0.006, i0 = h - 0.012;
      n.quad([l, DY, z + i0], [e, DY, z + i0], [e, DY, z - i0], [l, DY, z - i0], { t: 'wood', ...o, uv: [u, v, u + (e - l) / 2, v + 0.176] });
      n.quad([l, DY - 0.03, z + h], [e, DY - 0.03, z + h], [e, DY, z + i0], [l, DY, z + i0], { ...o, ao: 0.7 }); n.quad([e, DY - 0.03, z - h], [l, DY - 0.03, z - h], [l, DY, z - i0], [e, DY, z - i0], { ...o, ao: 0.7 });
      for (const x of [a + 0.09, c - 0.09]) for (const s of [-0.09, 0.09]) n.disc(x, DY + 0.004, z + s, 0.017, { seg: 5, c: 0x5a5148 });
    }
  }
  b.box(mx, 23.95, mz, W, 0.16, D, { c: 0x4d3522, no: 'b' });
  board(n, mx, 23.97, DECK.z1 + 0.03, W + 0.1, 0.17, 0.06, 0, { c: WOOD2 }); board(n, DECK.x0 - 0.08, 23.97, mz, D, 0.15, 0.05, Math.PI / 2, { c: WOOD2 });
  w.solid(DECK.x0 - 0.08, Y, DECK.z0, DECK.x1, DY, DECK.z1 + 0.06);
}

function railing(w) {
  const n = w.near(CX, CZ), f = w.far(CX, CZ), r = w.L.rng(9), i0 = 0.18;
  const seen = new Set(), run = (x0, z0, x1, z1) => {
    const L = Math.hypot(x1 - x0, z1 - z0), k = Math.max(1, Math.round(L / 2.5)), alongX = z0 === z1, ry = alongX ? 0 : Math.PI / 2, P = (t) => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t];
    for (let i = 0; i <= k; i++) { const [x, z] = P(i / k), id = x.toFixed(1) + z.toFixed(1); if (seen.has(id)) continue; seen.add(id); post(n, x, 24.14, z, 0.24, 1.04, { c: [WOOD3, WOOD, 0xb07c48][i % 3] }); w.solid(x - 0.12, 24.15, z - 0.12, x + 0.12, 25.18, z + 0.12); }
    for (let i = 0; i < k; i++) { const [x, z] = P((i + 0.5) / k), l = L / k - 0.2; board(n, x, 24.9, z, l, 0.16, 0.13, ry, { c: [WOOD, WOOD3, 0xa66d3a][Math.floor(r() * 3)], bevel: 0.025 }); board(n, x, 24.4 + (r() - 0.5) * 0.02, z, l, 0.14, 0.1, ry, { c: [WOOD2, WOOD, 0xa66d3a][Math.floor(r() * 3)] }); }
    for (const [y, h] of [[24.9, 0.16], [24.4, 0.14]]) { if (alongX) { f.box((x0 + x1) / 2, y, z0, L, h, 0.14, { t: 'wood', c: WOOD }); w.solid(x0, y, z0 - 0.07, x1, y + h, z0 + 0.07); } else { f.box(x0, y, (z0 + z1) / 2, 0.14, h, L, { t: 'wood', c: WOOD }); w.solid(x0 - 0.07, y, z0, x0 + 0.07, y + h, z1); } }
  };
  const a = X0 + i0, b = X1 - i0, c = Z0 + i0, d = Z1 - i0;
  run(a, c, b, c); run(b, c, b, 75.6); run(b, 77.9, b, d); run(a, c, a, d); run(a, d, -36.2, d); run(-33.8, d, b, d);
  const jump = (x, z, ry) => {      // jump-off plank, local +x points out over the street
    n.push().move(x, 24.15, z).rotY(ry);
    for (let i = 0; i < 3; i++) board(n, 1.0 + [0.06, -0.08, 0.02][i], 0.005, (i - 1) * 0.43, 3.5, 0.09, 0.4, 0, { c: [WOOD3, WOOD, 0xb07c48][i], bevel: 0.02 });
    n.box(2.3, -0.1, 0, 0.14, 0.1, 1.3, { t: 'wood', c: WOOD2 });
    for (const s of [-0.45, 0.45]) { n.bar([2.1, -0.06, s], [0.62, -1.05, s], 0.13, { t: 'wood', c: WOOD2, ends: false }); for (const X of [-0.6, 0.6, 2.55]) n.disc(X, 0.1, s, 0.03, { seg: 6, c: 0x5a5148 }); }
    n.pop(); f.box(x + (ry ? 0 : 1), 24.16, z + (ry ? 1 : 0), ry ? 1.25 : 3.5, 0.09, ry ? 3.5 : 1.25, { t: 'wood', c: WOOD3 });
    ry ? w.solid(x - 0.63, 24.15, z - 0.75, x + 0.63, 24.245, z + 2.75) : w.solid(x - 0.75, 24.15, z - 0.63, x + 2.75, 24.245, z + 0.63);
  };
  jump(X1 - 0.05, 76.75, 0); jump(-35, Z1 - 0.05, -Math.PI / 2);
}

function pergola(w) {
  const n = w.near(CX, CZ), f = w.far(CX, CZ), r = w.L.rng(31), x0 = -43.2, x1 = -36.4, z0 = 72.4, z1 = 77.2, h = 2.75, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, W = x1 - x0, D = z1 - z0;
  for (const x of [x0, x1]) for (const z of [z0, z1]) { post(n, x, Y, z, 0.26, h, { c: WOOD }); n.box(x, Y, z, 0.42, 0.22, 0.42, { t: 'concrete', c: STONE2, bevel: 0.04, no: 'b' }); w.solid(x - 0.13, Y, z - 0.13, x + 0.13, Y + h, z + 0.13); const s = x === x0 ? 1 : -1; n.bar([x, Y + h - 0.8, z], [x + s * 0.75, Y + h, z], 0.13, { t: 'wood', c: WOOD2, ends: false }); }
  for (const z of [z0, z1]) board(n, mx, Y + h, z, W + 1, 0.24, 0.18, 0, { c: WOOD2, bevel: 0.03 });
  for (let i = 0; i < 15; i++) board(n, x0 - 0.35 + ((W + 0.7) * i) / 14, Y + h + 0.24, mz, D + 1.1, 0.1, 0.3, Math.PI / 2, { c: [WOOD, WOOD3, 0xa06a3a][i % 3] });
  f.box(mx, Y + h, mz, W + 0.8, 0.3, D + 1, { t: 'wood', c: WOOD }); w.solid(x0 - 0.5, Y + h, z0 - 0.55, x1 + 0.5, Y + h + 0.34, z1 + 0.55);
  // climbing plant over one corner
  n.tube([[x0 + 0.1, Y, z1 + 0.15], [x0 + 0.2, Y + 0.9, z1 + 0.18], [x0 - 0.16, Y + 1.8, z1 + 0.12], [x0 + 0.1, Y + 2.9, z1 + 0.16], [x0 + 1.0, Y + 3.12, z1 - 0.2], [x0 + 2.2, Y + 3.14, z1 - 0.1]], 0.045, { seg: 5, t: 'bark', c: 0x6f7a3c });
  for (let i = 0; i < 46; i++) { const up = r() > 0.45, x = up ? x0 - 0.3 + r() * 3 : x0 + (r() - 0.5) * 0.4, y = up ? Y + 3.1 : Y + 0.3 + r() * 2.6, z = up ? z1 + 0.5 - r() * 1.8 : z1 + 0.16; leaf(n, x, y, z, up ? r() * 6.28 : -1.57 + (r() - 0.5) * 2, 0.3, 0.2, up ? 0.08 : 0.05, { c: LEAVES[i % 5], sway: 0.2, lite: true }); if (i % 6 === 0) flower(n, x, y + 0.12, z + 0.06, 0.09, 0xe67fa6, 0, 0.9); }
  w.put('bench', -39.8, Y, 73.6, 0); w.put('barrel', -35.4, Y, 73.3, 0.4);
}

const PORTAL = { x: -54.2, z: 104.6, ry: 2.214, r: 1.2, y: Y + 1.42 };
function portal(w) {
  const { x, z, ry, r: R, y } = PORTAL, n = w.near(x, z), f = w.far(x, z), r = w.L.rng(64), cols = [0xb9b09c, 0xa69d89, 0xc7beaa, 0xb0a48c];
  n.push().move(x, y, z).rotY(ry);
  for (let i = 0; i < 15; i++) { n.push().rotZ(((i + 0.5) / 15) * Math.PI * 2 - Math.PI).move(0, R + 0.02, (r() - 0.5) * 0.05); n.box(0, 0, 0, 0.56, 0.48 + r() * 0.12, 0.62 + r() * 0.12, { t: 'rock', m: 2.4, c: i === 7 ? 0xd8c79c : cols[i % 4], bevel: 0.07 }); n.pop(); }
  n.push().rotX(-Math.PI / 2).disc(0, 0.22, 0, R + 0.1, { seg: 20, t: 'rock', c: 0x6d6658 }).pop();      // closed back
  n.box(0, -1.42, 0.1, 3.5, 0.16, 1.7, { t: 'stone', c: 0xc9bfa8, bevel: 0.05, no: 'b' }); n.box(0, -1.28, 0.02, 2.9, 0.14, 1.15, { t: 'stone', c: 0xd6ccb5, bevel: 0.05, no: 'b' });
  // thick vines winding round the stones, leaves and blossoms on them
  for (const [a0, a1, ph] of [[-1.35, 2.2, 0], [4.45, 1.2, 2]]) {
    const P = []; for (let i = 0; i <= 20; i++) { const t = i / 20, a = a0 + (a1 - a0) * t, q = R + 0.3 + Math.sin(t * 13 + ph) * 0.3; P.push([Math.cos(a) * q, Math.sin(a) * q, 0.12 + Math.cos(t * 13 + ph) * 0.36]); }
    n.tube(P, (t) => 0.085 - 0.05 * t, { seg: 6, t: 'bark', m: 1, c: 0x7b6a3c });
    for (let i = 1; i < 20; i++) for (let k = 0; k < 2; k++) { const p = P[i]; if (p[2] < 0) continue; leaf(n, p[0], p[1], p[2] + 0.04, -1.57 + (r() - 0.5) * 2.4, 0.26 + r() * 0.12, 0.17, 0.06, { c: LEAVES[(i + k) % 5], sway: 0.15, lite: true }); if (i % 5 === 2 && !k) flower(n, p[0], p[1] + 0.05, p[2] + 0.14, 0.1, PETALS[i % 6], 0, 1.2); }
  }
  for (const s of [-1, 1]) { plant(n, r, s * 1.75, -1.42, 0.55, { n: 9, len: 0.75, wid: 0.22, rise: 0.5 }); for (let i = 0; i < 3; i++) n.blob(s * (1.5 + r() * 0.5), -1.36, 0.95 + r() * 0.3, 0.16 + r() * 0.1, 0.13, 0.15, { seg: 7, rings: 4, half: true, t: 'rock', c: cols[i] }); }
  n.pop();
  f.push().move(x, y, z).rotY(ry).rotX(Math.PI / 2).disc(0, 0.1, 0, R, { seg: 14, c: 0xf29a3a, glow: 1 }).disc(0, 0.12, 0, R + 0.5, { r0: R, seg: 14, c: 0xb0a48c }).pop();
  const c = Math.cos(ry), s = Math.sin(ry), P = (u) => [x + c * u, z - s * u];
  for (const [u, y0, y1, q] of [[-1.47, 0, 2.5, 0.34], [1.47, 0, 2.5, 0.34], [-0.95, 2.3, 2.95, 0.36], [0.95, 2.3, 2.95, 0.36], [0, 2.62, 3.2, 0.45]]) { const p = P(u); w.solid(p[0] - q, Y + y0, p[1] - q, p[0] + q, Y + y1, p[1] + q); }
  w.solid(x - 1.1, Y, z - 1.1, x + 1.1, Y + 0.28, z + 1.1);
  // the swirl: a warm disc with curling arms, turning slowly
  w.data.portal = { x, y, z, ry, r: R };
  w.mover('arrival-swirl', (b) => {
    b.push().rotX(Math.PI / 2); const C = [0xd9601f, 0xec7d26, 0xf6a03a, 0xffc766, 0xffe9ae]; b.disc(0, 0, 0, R + 0.05, { seg: 28, c: C[1], glow: 1 });
    for (let k = 0; k < 6; k++) {
      const st = b.vertexCount, N = 14, o = { c: C[[0, 2, 3, 0, 2, 3][k]], glow: 1 };
      for (let i = 0; i <= N; i++) { const t = i / N, q = R * (1.02 - t * 0.95), a = (k / 6) * 6.283 + t * 4.4, d = 0.42 * Math.sin(Math.min(1, t * 1.15 + 0.12) * 3.1) + 0.02, yy = 0.012 + k * 0.004; b.vert([Math.cos(a) * q, yy, -Math.sin(a) * q], [0, 1, 0], 0, 0, o); b.vert([Math.cos(a + d) * q, yy, -Math.sin(a + d) * q], [0, 1, 0], 0, 0, o); }
      for (let i = 0; i < N; i++) { const a = st + i * 2; b.tri(a, a + 1, a + 3).tri(a, a + 3, a + 2); }
    }
    b.blob(0, 0.03, 0, 0.24, 0.09, 0.24, { seg: 12, rings: 4, half: true, c: C[4], glow: 1 }); b.pop();
  }, (o, t) => { o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.rotateZ(t * 0.7); }, 130);
}

function lanterns(w) {
  const n = w.near(CX, CZ), cols = [0xffd27a, 0xff9a5c, 0xffe3a0, 0xf7b267];
  const line = (p, q, k, sag) => {
    const at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - sag * 4 * t * (1 - t), p[2] + (q[2] - p[2]) * t], P = []; for (let i = 0; i <= 12; i++) P.push(at(i / 12));
    n.tube(P, 0.018, { seg: 4, c: 0x5b4632, shadow: false });
    for (let i = 1; i <= k; i++) { const [x, y, z] = at(i / (k + 1)); n.lathe(x, y - 0.34, z, [[0.05, 0], [0.13, 0.07], [0.145, 0.14], [0.1, 0.24], [0.05, 0.27]], { seg: 7, c: cols[i % 4], glow: 0.85, shadow: false }); n.cyl(x, y - 0.08, z, 0.06, 0.04, 0.08, { seg: 6, c: 0x5b4632, shadow: false }); n.disc(x, y - 0.34, z, 0.05, { seg: 5, down: true, c: 0x5b4632, shadow: false }); }
  };
  // two poles at the back carry the strings so they never hang in the north-east view
  for (const [x, z] of [[-45.2, 98.6], [-31.2, 106.6]]) { post(n, x, Y, z, 0.16, 3.3, { c: WOOD2 }); n.box(x, Y, z, 0.4, 0.2, 0.4, { t: 'concrete', c: STONE2, bevel: 0.04, no: 'b' }); w.solid(x - 0.08, Y, z - 0.08, x + 0.08, Y + 3.3, z + 0.08); }
  line([-42.9, 26.95, 77.2], [-49.6, 28.0, 84], 5, 0.5); line([-49.6, 28, 84.6], [-45.2, 27.25, 98.6], 8, 0.8); line([-45.2, 27.25, 98.6], [-31.2, 27.25, 106.6], 9, 0.8); line([-45.2, 27.25, 98.6], [-54.2, 27.1, 104.6], 5, 0.5);
}

function dressing(w) {
  const r = w.L.rng(77), n = w.near(CX, CZ), G = 24.04;
  // the big tree with a strong branch for the two tyre swings
  const tx = -51, tz = 84; w.put('tree_big', tx, G, tz, 0.6, 1);
  const bp = [[tx, 28.1, tz], [tx + 1.7, 28.75, tz + 0.3], [tx + 3.6, 28.95, tz + 0.5], [tx + 5.6, 28.85, tz + 0.2], [tx + 7.2, 29.15, tz - 0.4]];
  for (const [dx, dy, dz, s, c] of [[7.3, 5.3, -0.3, 1.25, 0x5f9f45], [6.2, 5.75, 0.6, 0.95, 0x70ad4c], [8.0, 4.9, 0.4, 0.8, 0x4f8f42]]) n.blob(tx + dx, Y + dy, tz + dz, s, s * 0.7, s, { seg: 9, rings: 6, t: 'leaf', c, lump: 0.3, seed: s * 9, ao0: 0.6, sway: 0.15 });
  n.tube(bp, (t) => 0.34 - 0.2 * t, { seg: 8, t: 'bark', c: 0x8a6340 }); w.solid(tx, 28.45, tz - 0.1, tx + 7.2, 29.1, tz + 0.6);
  for (const i of [2, 3]) { const p = bp[i], e = i * 0.015; n.push().move(p[0], p[1], p[2]).rotZ(Math.PI / 2).lathe(0, -0.12, 0, [[0.27 - e, 0], [0.31 - e, 0.06], [0.31 - e, 0.18], [0.27 - e, 0.24]], { seg: 8, t: 'rope', c: 0xcaa56a }).pop(); w.put('tire_swing', p[0], p[1] - 0.1, p[2], i === 2 ? 0.3 : -0.25, 0.92); }
  // crates (picture: three in a heap beside the pergola)
  for (const [x, y, z, ry, s] of [[-46.4, 0.03, 75.2, 0.1, 1], [-47.6, 0.03, 75.0, -0.12, 1], [-46.9, 1.03, 75.05, 0.35, 0.95], [-46.2, 0.03, 76.5, 0.5, 0.8], [-26.9, 0, 106.9, 0.2, 1], [-27.1, 1, 106.9, -0.2, 0.8]]) w.put('crate', x, Y + y, z, ry, s);
  w.put('stair_hut', -48.4, Y, 106.4, Math.PI); w.put('solar', -28.4, Y, 98.9, 0); w.put('solar', -28.4, Y, 101.9, 0); w.put('ac_unit', -30.9, Y, 99.4, Math.PI / 2, 0.9, { tint: 0x9fabb0 }); w.put('ac_unit', -30.9, Y, 101.6, Math.PI / 2, 0.9, { tint: 0x9fabb0 }); w.put('barrel', -12.4, Y, 85.2, 1);
  const V = Math.PI / 2;      // planters round the edge
  planter(w, -32.6, Y, 72.3, 4, 1.15, 0.62, 3, 'mix'); planter(w, -57.6, Y, 92.6, 4.4, 1.2, 0.68, 4, 'jungle', V); planter(w, -57.6, Y, 76.5, 4, 1.15, 0.62, 5, 'mix', V); planter(w, -12.4, Y, 89.3, 5, 1.1, 0.5, 6, 'flowers', V);
  planter(w, -12.5, Y, 98.2, 4.4, 1.1, 0.6, 7, 'mix', V); planter(w, -20.6, Y, 107.7, 5, 1.1, 0.6, 8, 'mix'); planter(w, -52.6, Y, 72.4, 4, 1.15, 0.62, 10, 'flowers'); planter(w, -23.6, DY, 72.35, 2.6, 1.0, 0.5, 11, 'flowers');
  w.put('banana_plant', -56.3, G, 81.2, 0.4, 0.8); w.put('fern', -54.6, G, 88.6, 1, 0.9); w.put('bush_flower', -56.2, G, 87.2, 2, 0.8); w.put('bush', -15.2, G, 105.6, 1, 0.85); w.put('bush_flower', -13.6, G, 103.2, 0, 0.8); w.put('palm_small', -14.6, G, 107, 0.5, 0.85); w.put('fern', -38.4, G, 106.6, 0, 0.8);
  pot(w, r, -44.0, Y, 78.2, 1.15); pot(w, r, -35.6, Y, 78.0, 0.9, 0x4f9a98, 1); pot(w, r, -34.9, Y, 77.4, 0.65, 0xd9a24a, 4); pot(w, r, -30.8, Y, 85.6, 1.1, 0x4f86b5); pot(w, r, -31.0, Y, 84.7, 0.7, 0xc9683f, 3); pot(w, r, -12.1, DY, 72.2, 1, 0xd98b3f, 2); pot(w, r, -51.2, Y, 102.0, 0.95, 0xc9683f, 5); pot(w, r, -56.8, Y, 101.4, 1.1, 0x4f9a98); pot(w, r, -45.3, Y, 107.9, 0.8, 0xd9a24a, 2);
  w.put('bench', -19.2, DY, 85.2, Math.PI); w.put('bench', -27.9, DY, 80.2, Math.PI / 2);
  planter(w, -22.4, DY, 85.3, 2.8, 0.9, 0.5, 12, 'mix'); planter(w, -14.2, DY, 85.3, 2.8, 0.9, 0.5, 13, 'flowers'); pot(w, r, -25.2, DY, 85.2, 1, 0x4f9a98, 5);
  // round stone beds and tree-stump seats just outside the free spawn circle
  for (const [x, z, R, s] of [[-39.6, 86.4, 1.05, 1], [-30.6, 93.4, 1.15, 2], [-28.6, 88.4, 0.8, 3]]) {
    n.lathe(x, Y, z, [[R, 0], [R, 0.3], [R - 0.06, 0.38], [R - 0.22, 0.38], [R - 0.26, 0.3]], { seg: 14, t: 'stone', c: 0xd9cdb4, flat: true, ao0: 0.65 }); n.disc(x, Y + 0.31, z, R - 0.24, { seg: 14, t: 'dirt', c: 0x9a6a48 });
    plant(n, r, x, Y + 0.3, z, { n: 11, len: 0.95, wid: 0.26, rise: 0.85 }); for (let i = 0; i < 11; i++) { const a = i * 0.571, q = R - 0.42, c = PETALS[(i + s) % 3 + s - 1]; plant(n, r, x + Math.cos(a) * q, Y + 0.3, z + Math.sin(a) * q, { n: 4, len: 0.28, wid: 0.15, rise: 0.17 }); for (const d of [-0.08, 0.1]) flower(n, x + Math.cos(a + d) * (q + d), Y + 0.53 + r() * 0.1, z + Math.sin(a + d) * (q + d), 0.085, c, r() * 6.28, 0.45); }
    const q = R * 0.76; w.solid(x - q, Y, z - q, x + q, Y + 0.38, z + q);
  }
  for (const [x, z, s] of [[-40.6, 95.2, 0.3], [-39.6, 96.1, 0.27], [-38.0, 95.4, 0.31]]) { n.lathe(x, 23.98, z, [[s * 1.18, 0], [s, 0.1], [s * 0.96, 0.44]], { seg: 9, t: 'bark', m: 1, c: 0x9a6f48, ao0: 0.6 }); n.disc(x, 24.42, z, s * 0.96, { seg: 9, c: 0xdcb47c }); n.disc(x, 24.425, z, s * 0.62, { r0: s * 0.5, seg: 9, c: 0xb98650 }); n.disc(x, 24.425, z, s * 0.26, { seg: 7, c: 0xb98650 }); w.solid(x - s * 0.8, Y, z - s * 0.8, x + s * 0.8, 24.42, z + s * 0.8); }
  for (let i = 0; i < 60; i++) { const a = r() * 6.28, d = 3.2 + r() * 4.5, x = CX + Math.cos(a) * d, z = CZ + Math.sin(a) * d; if (onLawn(x, z) || (x > DECK.x0 && z < DECK.z1)) continue; const gx = B4[0] + Math.round((x - B4[0]) / 2.355) * 2.355; tuft(n, r, gx, 23.97, z, 0.1 + r() * 0.1, 5); if (i % 4 === 0) flower(n, gx + 0.04, 24.1, z, 0.035, i % 8 ? 0xfaf6ea : 0xf4c93f, r() * 6, 0.3); }
  // small stories near the spawn: a watering can, a crate of bananas
  n.at(-40.6, 24, 90.6, 0.8, (b) => { const c = 0x5fa3b0; b.lathe(0, 0, 0, [[0.15, 0], [0.17, 0.03], [0.15, 0.26], [0.11, 0.3]], { seg: 10, t: 'metal', c, ao0: 0.7 }); b.disc(0, 0.28, 0, 0.12, { seg: 10, c: 0x33606b }); b.tube([[0.13, 0.08, 0], [0.28, 0.16, 0], [0.38, 0.32, 0]], 0.03, { seg: 6, c }); b.cyl(0.39, 0.31, 0, 0.035, 0.07, 0.05, { seg: 8, c: 0x4e8c98 }); b.tube([[-0.14, 0.06, 0], [-0.27, 0.15, 0], [-0.26, 0.3, 0], [-0.1, 0.37, 0], [0.04, 0.33, 0]], 0.02, { seg: 5, c: 0x4e8c98 }); });
  w.solid(-40.78, 24, 90.42, -40.42, 24.3, 90.78);
  const bx = -39.2, bz = 94.6; w.put('crate', bx, Y, bz, 0.2, 0.62); for (let i = 0; i < 6; i++) { const a = -0.9 + i * 0.36, q = (d, y) => [bx + Math.cos(a) * d, y, bz + Math.sin(a) * d]; n.tube([[bx, 24.86, bz], q(0.11, 24.82), q(0.2, 24.73), q(0.25, 24.65)], (t) => 0.02 + 0.035 * Math.sin(Math.min(1, t * 1.1) * 3), { seg: 6, c: 0xf2c53d }); } n.blob(bx, 24.86, bz, 0.035, 0.06, 0.035, { seg: 5, rings: 3, c: 0x7a5a2c });
}

export function build(w) { building(w); ground(w); railing(w); pergola(w); portal(w); lanterns(w); dressing(w); }
