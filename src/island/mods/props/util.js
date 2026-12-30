// Shared little helpers for the props. PURE.
export const C = {
  green: 0x2f6b50, greenD: 0x24533f, iron: 0x454e57, dark: 0x2f353b, yellow: 0xe8b233, yellowD: 0xc08a22, wood: 0x9a6a3f, woodD: 0x6f4a2c, woodL: 0xb98a55, rope: 0xc9a468,
  metal: 0x8d99a3, metalL: 0xb4bdc2, stone: 0xcfc3aa, stoneD: 0xa89c86, blue: 0x3b76a8, blueD: 0x2c5a84, red: 0xc94a36, redD: 0x9c3527, cream: 0xeee3c8, teal: 0x4fa396, ochre: 0xe0a648,
  clay: 0xc0703f, clayD: 0x9d5730, dirt: 0x5d4330, leaf: 0x4c9a45, leafD: 0x35793c, leafL: 0x74b44e, pink: 0xdf7f98, violet: 0x8f74b8, warm: 0xffdc8c, rubber: 0x34373c,
};
const P = Math.PI;
/** Piece (col, row from the top) of a 4 x 4 picture tile. */
export const cell = (c, r, e = 0.008) => [c / 4 + e, 1 - (r + 1) / 4 + e, (c + 1) / 4 - e, 1 - r / 4 - e];
/** Local frame whose +Y points along the direction `ry` (0 = +Z, PI/2 = +X) at x,y,z: for lenses, wheels, caps. */
export const face = (b, x, y, z, ry, fn) => { b.push().move(x, y, z); if (ry) b.rotY(ry); b.rotX(P / 2); fn(b); b.pop(); };
/** Upright picture: centre x,y on plane z, size w x h, facing +Z. */
export const pic = (b, x, y, z, w, h, o) => b.quad([x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z], o);
/** Post without hidden faces, optional wider cap. */
export const post = (b, x, y, z, w, h, o = {}) => b.box(x, y, z, w, h, w, { t: 'wood', c: C.wood, no: 'b', ao0: 0.65, ...o });
/** Hanging rope between two points, n pieces. Returns the points. */
export const sagPts = (a, c, sag, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - 4 * sag * t * (1 - t), a[2] + (c[2] - a[2]) * t]; });
export const rope = (b, pts, r = 0.045, o = {}) => b.tube(pts, r, { t: 'rope', c: C.rope, seg: 4, shadow: false, ...o });
/** Both sides of a thin cloth / sign. */
export const two = (b, p, o) => { b.quad(p[0], p[1], p[2], p[3], o); b.quad(p[1], p[0], p[3], p[2], o); };
/** A few broad arching leaves growing from one point (agave / fern look). */
export function leaves(b, x, y, z, n, len, o = {}) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * P * 2 + (o.turn || 0.3) + (i % 2) * 0.25, L = len * (0.82 + ((i * 7) % 5) * 0.08), lift = (o.lift || 0.75) + (i % 3) * 0.12, w = (o.w || 0.17) * len * 1.4;
    b.push().move(x, y, z).rotY(a);
    const q = [[0, 0], [0.45 * L, 0.75 * L * lift], [L, 0.55 * L * lift]], c = { t: 'leaf', c: i % 2 ? C.leaf : C.leafL, sway: 0.25, ao0: 0.6, ...o.o, uv: [0.1, 0.1, 0.4, 0.4] };
    const A = [[q[0][0], q[0][1], w * 0.3], [q[1][0], q[1][1], w], [q[1][0], q[1][1], -w], [q[0][0], q[0][1], -w * 0.3]], T = [q[2][0], q[2][1], 0];
    two(b, A, c);
    const n1 = [-0.3, 0.95, 0], c2 = { ...c, ao0: undefined }, v = (p, N, u, t) => b.vert(p, N, u, t, c2);
    b.tri(v(A[1], n1, 0.1, 0.1), v(T, n1, 0.3, 0.4), v(A[2], n1, 0.4, 0.1)); b.tri(v(A[2], [0.3, -0.95, 0], 0.4, 0.1), v(T, [0.3, -0.95, 0], 0.3, 0.4), v(A[1], [0.3, -0.95, 0], 0.1, 0.1));
    b.pop();
  }
}
export const ball = (b, x, y, z, r, o) => b.blob(x, y, z, r, r, r, { seg: 5, rings: 3, ...o });
