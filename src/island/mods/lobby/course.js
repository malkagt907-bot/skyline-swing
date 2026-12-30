// Practice course (east side), the giant tree with its crow's nest, and the portal.
import { HW, HD, A, B, LEDGE, PIT, PORTAL, TREE, LAMPS, light } from './plan.js';
import * as P from './parts.js';
const { WOOD, DARK, LIGHT, CORAL, OCHRE, TEAL, CREAM, SKYB, ROSE, BANANA, GOLD, LEAF, LEAF2, LEAF3 } = P;

/** Station sign on two legs: picture + 1..4 dots. draw(b) paints on the board, front z = 0.06. */
export function station(b, solid, x, v, ry, n, paint, draw, y = 0, w = 1.7) {
  b.at(x, y, v, ry, () => {
    for (const s of [-1, 1]) { P.log(b, [s * (w / 2 - 0.1), -0.02, -0.16], [s * (w / 2 - 0.1), 2.15, -0.16], 0.085, { seg: 6, noBottom: true }); P.wrap(b, [s * (w / 2 - 0.1), 0.72, -0.16], [0, 1, 0], 0.088, 0.16); }
    P.board(b, w, 1.3, 1.25, { paint });
    draw(b);
    b.box(0, 1.98, -0.03, n * 0.26 + 0.2, 0.34, 0.12, { t: 'wood', c: DARK, bevel: 0.05 });
    for (let i = 0; i < n; i++) { b.push().move((i - (n - 1) / 2) * 0.26, 2.15, 0.03).rotX(Math.PI / 2); b.lathe(0, 0, 0, [[0.1, 0], [0.095, 0.03], [0.06, 0.05], [0.001, 0.055]], { c: BANANA, seg: 10 }); b.pop(); }
  });
  const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry)), hx = (w / 2) * c + 0.12, hz = (w / 2) * s + 0.12; solid(x - hx, y, v - hz, x + hx, y + 2.1, v + hz, 'sign');
}
const M = 0x7a4a2c, FACE = 0xe8b98c;
/** Little monkey figure (flat, chunky) used on the pictures. */
export function monkey(b, x, y, s, z = 0.06) {
  P.plate(b, P.circ(x, y, 0.15 * s, 12), z, z + 0.035, { c: M }); for (const k of [-1, 1]) P.plate(b, P.circ(x + k * 0.15 * s, y + 0.01, 0.055 * s, 8), z, z + 0.025, { c: M });
  P.plate(b, P.circ(x, y - 0.035 * s, 0.1 * s, 10), z + 0.036, z + 0.05, { c: FACE }); P.plate(b, [[x - 0.15 * s, y + 0.03 * s], [x + 0.15 * s, y + 0.03 * s], [x + 0.14 * s, y + 0.08 * s], [x - 0.14 * s, y + 0.08 * s]], z + 0.036, z + 0.056, { c: 0xd2382f });
}
const line = (b, x0, y0, x1, y1, w, c, z0 = 0.06, z1 = 0.085) => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), nx = (-dy / l) * w / 2, ny = (dx / l) * w / 2; P.plate(b, [[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]], z0, z1, { c }); };

export function course(b, solid, r) {
  // ---- 1 push-off log
  const LV = 16.6; P.log(b, [9.6, 0.5, LV], [16.4, 0.5, LV], 0.42, { seg: 12, c: 0x8d6642 });
  for (const x of [10.8, 15.2]) { b.box(x, 0, LV, 0.5, 0.2, 1.25, { t: 'wood', c: DARK, bevel: 0.05, no: 'b' }); P.wrap(b, [x - 0.2, 0.5, LV], [1, 0, 0], 0.425, 0.4); }
  solid(9.6, 0.08, LV - 0.38, 16.4, 0.9, LV + 0.38);
  for (const x of [12.2, 13.8]) b.at(x, 0.922, LV, 0, () => { b.rotX(-Math.PI / 2); P.hand(b, 0, -0.05, 0.75, x > 13 ? 1 : -1, -0.02, 0.012, { c: OCHRE }); });       // painted hands: push here
  for (const [x, v, c] of [[11.6, 13.6, TEAL], [14.2, 13.6, CORAL]]) { b.box(x, 0, v, 2.4, 0.2, 1.8, { t: 'plaster', c, bevel: 0.08, no: 'b' }); for (const s of [-0.6, 0.6]) b.box(x + s, 0.2, v, 0.1, 0.012, 1.6, { c: CREAM, no: 'b' }); solid(x - 1.2, 0, v - 0.9, x + 1.2, 0.2, v + 0.9); }
  station(b, solid, 7.4, 15.4, -0.5, 1, 0xbfe0c4, () => { for (const s of [-1, 1]) P.hand(b, s * 0.4, 1.28, 0.85, s, 0.06, 0.1, { c: M }); line(b, -0.62, 0.8, 0.62, 0.8, 0.1, WOOD); P.plate(b, P.arrow(0, 1.36, 0.6, 0), 0.06, 0.1, { c: CORAL }); });
  // ---- 2 climbing steps along the east wall
  const C = [CORAL, OCHRE, TEAL, ROSE, SKYB], V0 = 11.2, D = 2; for (let i = 0; i < 5; i++) {
    const h = 0.5 * (i + 1), v1 = V0 - i * D, v0 = v1 - D, x0 = 15.4, x1 = HW, cx = (x0 + x1) / 2;
    b.box(cx, 0, (v0 + v1) / 2, x1 - x0 - 0.02, h, D - 0.04, { t: 'wood', c: C[i], bevel: 0.07, no: 'be', ao0: 0.7 });
    b.box(cx, h - 0.16, v1 - 0.01, x1 - x0 + 0.05, 0.18, 0.14, { t: 'wood', c: CREAM, bevel: 0.05 });                 // pale nose: shows the edge
    b.at(x0 - 0.005, h - 0.3, (v0 + v1) / 2, -Math.PI / 2, () => { if (h > 0.6) { P.plate(b, i % 2 ? P.star(0, 0, 0.22) : P.circ(0, 0, 0.18, 12), 0, 0.04, { c: CREAM }); } });
    b.at(18.7, h + 0.002, (v0 + v1) / 2, 0, () => { b.rotX(-Math.PI / 2); for (const s of [-1, 1]) P.hand(b, s * 0.5, -0.05, 0.75, s, 0, 0.012, { c: CREAM }); });
    solid(x0, 0, v0, x1, h, v1);
  }
  station(b, solid, 14.1, 11.2, -0.15, 2, 0xf1dcae, () => { for (let i = 0; i < 4; i++) P.plate(b, [[-0.6 + i * 0.3, 0.72], [-0.3 + i * 0.3, 0.72], [-0.3 + i * 0.3, 0.86 + i * 0.17], [-0.6 + i * 0.3, 0.86 + i * 0.17]], 0.06, 0.1, { c: C[i] }); monkey(b, -0.45, 1.16, 0.95); P.plate(b, P.arrow(-0.02, 1.58, 0.42, -0.95), 0.06, 0.1, { c: CORAL }); });
  // ---- platforms: log-clad blocks with a plank deck
  for (const [Q, sides] of [[A, 'wsn'], [B, 'wsn']]) {
    const cx = (Q.x0 + Q.x1) / 2, cv = (Q.v0 + Q.v1) / 2, W = Q.x1 - Q.x0, Dv = Q.v1 - Q.v0; solid(Q.x0, 0, Q.v0, Q.x1, Q.h, Q.v1);
    for (let y = 0; y < 6; y++) { const yy = 0.24 + y * 0.46, c = P.mix(0x8a5c38, 0xb07d4b, (y * 0.37) % 1); for (const v of [Q.v0 + 0.2, Q.v1 - 0.2]) P.log(b, [Q.x0 - 0.15, yy, v], [Q.x1, yy, v], 0.24, { seg: 7, c }); P.log(b, [Q.x0 + 0.2, yy + 0.02, Q.v0 - 0.12], [Q.x0 + 0.2, yy + 0.02, Q.v1 + 0.12], 0.24, { seg: 7, c }); }
    const n = Math.round(W / 0.62); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) b.box(Q.x0 + (i + 0.5) * (W / n) - 0.06, Q.h - 0.16, Q.v0 - 0.1 + (k + 0.5) * ((Dv + 0.2) / 3), W / n - 0.02, 0.165 + (i % 3) * 0.004, (Dv + 0.2) / 3 - 0.004, { t: 'wood', c: P.mix(0xc89a62, 0xae7c49, (i * 0.41) % 1), no: 'b', bevel: 0.02 });
    for (const v of [Q.v0 - 0.12, Q.v1 + 0.12]) P.log(b, [Q.x0 - 0.2, Q.h - 0.09, v], [Q.x1, Q.h - 0.09, v], 0.1, { seg: 6, t: 'plaster', c: BANANA });
    for (const v of [Q.v0 + 0.3, Q.v1 - 0.3]) { P.log(b, [Q.x0 + 0.1, 0, v], [Q.x0 + 0.1, Q.h + 0.8, v], 0.17, { seg: 7, noBottom: true }); P.wrap(b, [Q.x0 + 0.1, Q.h + 0.42, v], [0, 1, 0], 0.175, 0.2); solid(Q.x0 - 0.06, Q.h, v - 0.16, Q.x0 + 0.26, Q.h + 0.8, v + 0.16); }
    if (Q === A) { P.rope(b, [Q.x0 + 0.1, Q.h + 0.52, Q.v0 + 0.3], [Q.x0 + 0.1, Q.h + 0.52, Q.v1 - 0.3], { sag: 0.2, r: 0.045 }); b.at(Q.x0 - 0.06, 0, cv, -Math.PI / 2, () => { P.plate(b, P.bananaPts(0, 1.25, 1.1), 0, 0.08, { c: BANANA }); P.plate(b, P.circ(0, 1.5, 1.05, 20), -0.05, 0.0, { c: TEAL, t: 'wood' }); }); }
  }
  // stairs down from B to the floor (west side)
  for (let i = 0; i < 5; i++) { const h = 2.5 - i * 0.5, x1 = B.x0 - 0.04 - i * 0.62, x0 = x1 - 0.62; b.box((x0 + x1) / 2, h - 0.2, -18, 0.66, 0.2, 2.4, { t: 'wood', c: P.mix(0xc89a62, 0xae7c49, (i * 0.4) % 1), bevel: 0.05 }); for (const s of [-1, 1]) P.log(b, [(x0 + x1) / 2, 0, -18 + s * 0.95], [(x0 + x1) / 2, h - 0.18, -18 + s * 0.95], 0.14, { seg: 6, ends: false }); solid(x0, 0, -19.2, x1, h, -16.8); }
  // ---- 3 banana pit
  for (let i = 0; i < 3; i++) P.log(b, [PIT.x0 - 0.1, 0.22, PIT.v0 + 0.25 + i * 3.52], [PIT.x0 - 0.1, 0.22, PIT.v0 + 3.75 + i * 3.52], 0.26, { seg: 8, c: 0x9a7048 }); solid(PIT.x0 - 0.35, 0, PIT.v0, PIT.x0 + 0.15, 0.46, PIT.v1);
  for (let i = 0; i < 46; i++) { const x = PIT.x0 + 0.8 + r() * 9, v = PIT.v0 + 0.5 + r() * 10, s = 0.7 + r() * 0.5; b.blob(x, 0.04, v, s, 0.2 + r() * 0.12, s, { c: [0xf0c94f, 0xe9b63a, 0xf5d772][i % 3], half: true, seg: 8, rings: 3, t: 'plaster', ao0: 0.6 }); }
  for (let i = 0; i < 95; i++) P.banana(b, PIT.x0 + 0.6 + r() * 9, 0.14 + r() * 0.16, PIT.v0 + 0.4 + r() * 10.2, r() * 6.28, 1.5 + r() * 0.8, r() * 2.4 - 1.2, r() > 0.5 ? BANANA : 0xf7d766);
  station(b, solid, 13.6, -3.2, 0.25 - 0.4, 3, 0xbcdcec, () => { line(b, -0.7, 1.72, 0.7, 1.76, 0.1, WOOD); for (const p of [P.leaf]) { p(b, [-0.5, 1.7, 0.1], [0.2, -1, 0], 0.25, 0.08, LEAF2); p(b, [0.6, 1.72, 0.1], [-0.2, -1, 0], 0.25, 0.08, LEAF); } line(b, 0.05, 1.7, -0.3, 1.2, 0.035, CREAM); monkey(b, -0.34, 1.12, 1.05); P.plate(b, P.ring2(0.05, 1.62, 0.78, 0.85, 4.55, 5.5, 8), 0.06, 0.085, { c: CORAL }); P.plate(b, P.arrow(0.64, 1.08, 0.3, -0.75), 0.06, 0.09, { c: CORAL }); P.plate(b, P.bananaPts(0.1, 0.72, 0.28), 0.06, 0.1, { c: BANANA }); }, A.h, 1.8);
  // ---- 4 banana ledge with the prize
  const L = LEDGE, cx = (L.x0 + L.x1) / 2, cv = (L.v0 + L.v1) / 2; solid(L.x0, L.h - 0.6, L.v0, L.x1, L.h, L.v1);
  for (let i = 0; i < 12; i++) b.box(L.x0 + (i + 0.5) * (10 / 12), L.h - 0.16, cv, 10 / 12 - 0.02, 0.16, L.v1 - L.v0, { t: 'wood', c: P.mix(0xc89a62, 0xae7c49, (i * 0.41) % 1), bevel: 0.025, no: 't' === '' ? '' : '' });
  for (let i = 0; i < 5; i++) P.log(b, [L.x0 + 0.5 + i * 2.2, L.h - 0.38, L.v0], [L.x0 + 0.5 + i * 2.2, L.h - 0.38, L.v1 + 0.3], 0.22, { seg: 7 });
  P.log(b, [L.x0 - 0.3, L.h - 0.12, L.v1 + 0.02], [L.x1, L.h - 0.12, L.v1 + 0.02], 0.2, { t: 'plaster', c: BANANA });
  for (const x of [L.x0 + 0.3, 17]) { P.log(b, [x, 0, L.v1 - 0.2], [x, L.h - 0.5, L.v1 - 0.2], 0.26, { noBottom: true }); P.wrap(b, [x, L.h - 1.1, L.v1 - 0.2], [0, 1, 0], 0.265, 0.4); solid(x - 0.24, 0, L.v1 - 0.44, x + 0.24, L.h - 0.5, L.v1 + 0.04); P.limb(b, P.smooth([[x, L.h - 2.2, L.v1 - 0.2], [x, L.h - 1.2, L.v1 - 0.6], [x, L.h - 0.5, L.v1 - 1.8]], 3), 0.12, { seg: 6 }); }
  { // trophy: golden banana on a stone block, crates of fruit, glow
    const x = 18, v = -25.8; b.box(x, L.h, v, 1.3, 0.45, 1.3, { t: 'stone', c: 0xd8cbb0, bevel: 0.08, no: 'b' }); b.cyl(x, L.h + 0.45, v, 0.42, 0.34, 0.3, { t: 'wood', c: DARK, seg: 10 }); solid(x - 0.65, L.h, v - 0.65, x + 0.65, L.h + 0.75, v + 0.65);
    b.at(x, L.h + 0.8, v, 0.4, () => { const Q = []; for (let i = 0; i <= 8; i++) { const a = -1 + (i / 8) * 2; Q.push([Math.sin(a) * 0.75, 0.75 - Math.cos(a) * 0.7, 0]); } b.tube(Q, (t) => 0.17 * Math.sqrt(Math.max(0.06, 1 - Math.pow(Math.abs(t * 2 - 1), 3))), { c: 0xffd044, seg: 8 }); for (const i of [0, 8]) b.blob(Q[i][0], Q[i][1], 0, 0.06, 0.07, 0.06, { c: 0x8a5a24, seg: 6, rings: 3 }); });
    LAMPS.push({ x, y: L.h + 2.6, v: v + 1.2, p: 1.6, c: [1, 0.75, 0.35] });
    for (const [X, V, s] of [[13.2, -26.8, 0.9], [14.4, -27, 0.8], [21, -24, 0.9]]) { P.crate(b, X, L.h, V, s, r() * 0.3 - 0.15); solid(X - s / 2, L.h, V - s / 2, X + s / 2, L.h + s, V + s / 2); for (let i = 0; i < 7; i++) P.banana(b, X + (r() - 0.5) * s * 0.6, L.h + s * 0.9, V + (r() - 0.5) * s * 0.6, r() * 6, 1.3, r() * 1.6 - 0.8); }
  }
  // cargo net from platform B up to the ledge
  { const x0 = 12.8, x1 = 15.6, n = 5, m = 8, p0 = [0, 3.02, -21.1], p1 = [0, L.h - 0.1, L.v1 + 0.2]; for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; P.rope(b, [x, p0[1], p0[2]], [x, p1[1], p1[2]], { seg: 4, r: 0.035 }); } for (let k = 1; k < m; k++) { const t = k / m, y = p0[1] + (p1[1] - p0[1]) * t, v = p0[2] + (p1[2] - p0[2]) * t; P.rope(b, [x0, y, v], [x1, y, v], { seg: 4, r: 0.035 }); } for (let k = 0; k < 4; k++) { const y0 = 3 + k * 1.02; solid(x0, y0, -21.3 - k * 0.25, x1, y0 + 1.02, -21.1 - k * 0.25, 'net'); } }
  station(b, solid, 19.9, -15.9, -0.6, 4, 0xf0c9b8, () => { P.plate(b, [[-0.05, 1.5], [0.7, 1.5], [0.7, 1.62], [-0.05, 1.62]], 0.06, 0.1, { c: WOOD }); P.plate(b, P.bananaPts(0.33, 1.72, 0.26), 0.06, 0.11, { c: BANANA }); line(b, -0.38, 1.1, 0.05, 1.5, 0.035, CREAM); monkey(b, -0.45, 1.0, 1.05); P.plate(b, P.arrow(0.25, 1.1, 0.55, -0.35), 0.06, 0.1, { c: CORAL }); }, B.h);
}

export function tree(b, O, solid, r, w) {
  const { x, v } = TREE, pts = P.smooth([[x, -0.2, v], [x + 0.15, 2.5, v + 0.1], [x - 0.1, 6, v - 0.1], [x - 0.5, 10, v], [x - 0.7, 14.2, v + 0.2]], 4);
  P.limb(b, pts, (t) => 1.15 + 1.15 * Math.pow(Math.max(0, 1 - t * 4.5), 2) - t * 0.35, { seg: 14, c: 0x8c6644 });
  for (const [y0, y1, h] of [[0, 0.9, 1.7], [0.9, 7, 1.0], [7, 13.5, 0.95]]) solid(x - h, y0, v - h, x + h, y1, v + h);
  for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.2, L = 2.9 + (i % 3) * 0.55, Q = []; for (let k = 0; k <= 5; k++) { const t = k / 5, d = 1.1 + t * L; Q.push([x + Math.cos(a + Math.sin(t * 4 + i) * 0.12) * d, 1.15 * Math.pow(1 - t, 2.4) + 0.02, v + Math.sin(a + Math.sin(t * 4 + i) * 0.12) * d]); } P.limb(b, Q, (t) => 0.5 * (1 - t) + 0.07, { seg: 7, c: 0x84603e }); const c = Q[2]; solid(c[0] - 0.4, 0, c[2] - 0.4, c[0] + 0.4, 0.4, c[2] + 0.4, 'root'); }
  // glowing round door + window in the trunk
  b.at(x + 0.95, 0, v + 1.32, 0.62, () => { P.plate(b, P.circ(0, 0.72, 0.62, 16), -0.5, 0.36, { t: 'wood', c: 0xa5713f }); P.plate(b, P.circ(0, 0.72, 0.48, 16), 0, 0.4, { t: 'wood', c: TEAL }); P.plate(b, P.circ(0, 0.92, 0.17, 10), 0, 0.42, { c: 0xffd987, glow: 1 }); P.plate(b, P.circ(0.3, 0.64, 0.05, 8), 0, 0.46, { c: GOLD }); b.box(0, 0, 0.62, 0.9, 0.12, 0.5, { t: 'stone', c: 0xd8cbb0, bevel: 0.04, no: 'b' }); });
  // the great branch across the hall (station 3 swings from it)
  const G = P.smooth([[x + 0.3, 6.0, v], [x + 2.6, 7.6, v + 0.6], [-2, 8.8, -11.6], [5, 9.5, -10.4], [12, 9.3, -9.6], [21.9, 9.7, -9.3]], 4); P.limb(b, G, (t) => 0.82 - t * 0.42, { seg: 9, c: 0x8c6644 });
  for (let i = 1; i < G.length; i++) { const p = G[i - 1], q = G[i], h = 0.62 - (i / G.length) * 0.3; solid(Math.min(p[0], q[0]), Math.min(p[1], q[1]) - h, Math.min(p[2], q[2]) - h, Math.max(p[0], q[0]), Math.max(p[1], q[1]) + h, Math.max(p[2], q[2]) + h, 'branch'); }
  for (const [p, q, s] of [[[x, 7.4, v], [-16, 9.8, -16.5], 0.5], [[x - 0.3, 8.6, v], [-12.5, 11.4, -6.5], 0.45], [[x, 9.6, v], [-5, 12.4, -17.5], 0.4]]) { P.limb(b, P.smooth([p, [(p[0] + q[0]) / 2, p[1] + 0.8, (p[2] + q[2]) / 2], q], 4), (t) => s * (1 - t * 0.6), { seg: 7, c: 0x8c6644 }); for (let k = 0; k < 4; k++) clump(b, q[0] + (r() - 0.5) * 2.6, q[1] + (r() - 0.3) * 1.2, q[2] + (r() - 0.5) * 2.6, 0.9 + r() * 0.7, r); }
  for (const i of [7, 9, 12, 15, 18]) clump(b, G[i][0], G[i][1] + 0.65, G[i][2] + (i % 2 ? 0.4 : -0.5), 0.75 + r() * 0.3, r);
  for (const i of [6, 8, 11, 14, 17, 19]) { const p = G[i]; P.vine(b, P.hang(p[0], p[1] - 0.4, p[2] + 0.2, 1.3 + r() * 1.6, r), r, {}); }
  // canopy outside, above the roof
  P.limb(O, [[x - 0.7, 13.2, v + 0.2], [x - 0.9, 16.5, v], [x - 0.6, 19, v]], (t) => 0.9 - t * 0.3, { seg: 9 }); for (let i = 0; i < 9; i++) { const a = i * 0.7, d = i ? 3.4 : 0; O.blob(x - 0.7 + Math.cos(a) * d, 19.4 + (i % 3) * 1.1, v + Math.sin(a) * d, 2.7, 2.1, 2.7, { t: 'leaf', c: [0x6aa544, 0x7db650, 0x5c973d][i % 3], lump: 0.2, seed: i + 1, seg: 11, rings: 7, ao0: 0.55 }); }
  b.lathe(x - 0.6, 13.2, v + 0.1, [[1.0, 0], [1.35, 0.1], [1.35, 0.5], [1.0, 0.8]], { t: 'rope', c: P.ROPE, seg: 14 });
  // crow's nest
  const H = 3.4; { const n = 14, R = 3.3; for (let i = 0; i < n; i++) { const a0 = (i / n) * 6.2832 + 0.01, a1 = ((i + 1) / n) * 6.2832 - 0.01, q = [a0, a1].flatMap((a, k) => (k ? [[x + Math.cos(a) * R, v + Math.sin(a) * R], [x + Math.cos(a) * 1.0, v + Math.sin(a) * 1.0]] : [[x + Math.cos(a) * 1.0, v + Math.sin(a) * 1.0], [x + Math.cos(a) * R, v + Math.sin(a) * R]])); b.prism(q, H - 0.16, H, { t: 'wood', c: P.mix(0xc89a62, 0xa97643, (i * 0.43) % 1) }); b.push().move(0, 0, 0); const Q = q.slice().map(([X, Z]) => [X, H - 0.16, Z]); b.quad(Q[0], Q[1], Q[2], Q[3], { t: 'wood', c: 0x8c6038 }); b.pop(); } }
  solid(x - 3.1, H - 0.2, v - 2.2, x + 3.1, H, v + 2.2); solid(x - 2.2, H - 0.2, v - 3.1, x + 2.2, H, v + 3.1);
  { const n = 10, pp = []; for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832 + 0.3, c = Math.cos(a), s = Math.sin(a), X = x + c * 3.12, V = v + s * 3.12; P.log(b, [X, H - 0.3, V], [X, H + 0.85, V], 0.085, { seg: 6 }); solid(X - 0.08, H, V - 0.08, X + 0.08, H + 0.85, V + 0.08); pp.push([X, V, a]); if (i % 2) P.limb(b, [[x + c * 1.0, 1.9, v + s * 1.0], [x + c * 1.9, 2.5, v + s * 1.9], [x + c * 2.8, H - 0.15, v + s * 2.8]], 0.12, { seg: 6 }); } for (let i = 0; i < n; i++) { if (i === 2) continue; const p = pp[i], q = pp[(i + 1) % n]; for (const y of [0.4, 0.74]) P.rope(b, [p[0], H + y, p[1]], [q[0], H + y, q[1]], { sag: 0.07, n: 3 }); } }
  for (let i = 0; i < 6; i++) { const a = -0.72 + i * 0.36, R = i === 5 ? 4.0 : 4.15, X = x + Math.cos(a) * R, V = v + Math.sin(a) * R, h = 0.5 * (i + 1); P.log(b, [X, h - 0.22, V], [X, h, V], 0.7, { seg: 11, t: 'bark' }); P.log(b, [X, 0, V], [X, h - 0.2, V], 0.2, { seg: 7, ends: false }); solid(X - 0.6, h - 0.24, V - 0.6, X + 0.6, h, V + 0.6); solid(X - 0.18, 0, V - 0.18, X + 0.18, h - 0.2, V + 0.18); }
  P.cushion(b, x - 2.3, H, v - 0.3, 0.5, 0.3, CORAL, 3); b.at(x - 1.2, H, v + 2.3, 2.5, () => { for (let i = 0; i < 3; i++) { const a = i * 2.094; b.bar([Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3], [0, 0.62, 0], 0.05, { t: 'wood', c: DARK }); } P.along(b, [0, 0.6, -0.35], [0, 0.82, 0.5], (L) => { b.lathe(0, 0, 0, [[0.06, 0], [0.06, 0.35], [0.085, 0.36], [0.085, 0.68], [0.11, 0.7], [0.11, L]], { c: GOLD, seg: 10 }); b.disc(0, L, 0, 0.09, { c: 0x4d7f9c }); }); });
  // tyre swings
  for (const [X, i, R] of [[-3.6, 7, 0.4], [5.6, 12, -0.5]]) { const p = G.reduce((a, q) => (Math.abs(q[0] - X) < Math.abs(a[0] - X) ? q : a)), y = 1.05; P.rope(b, [p[0], p[1] - 0.3, p[2]], [p[0], y + 0.52, p[2]], { r: 0.045 }); P.wrap(b, [p[0] - 0.15, p[1], p[2]], [1, 0, 0], 0.66, 0.3); void i; b.at(p[0], y, p[2], R, () => { b.tube(P.circ(0, 0, 0.46, 16).map(([a, c]) => [a, c, 0]), 0.17, { closed: true, c: 0x454950, seg: 8 }); b.tube(P.circ(0, 0, 0.6, 16).map(([a, c]) => [a, c, 0]), 0.05, { closed: true, c: 0x35383e, seg: 5 }); }); solid(p[0] - 0.55, y - 0.6, p[2] - 0.22, p[0] + 0.55, y + 0.6, p[2] + 0.22, 'tyre'); }
}
export function clump(b, x, y, v, s, r) {
  b.blob(x, y, v, s, s * 0.72, s, { t: 'leaf', c: [0x5f9c40, 0x75ad4b, 0x4f8f3c][Math.floor(r() * 3)], lump: 0.22, seed: r() * 50, seg: 9, rings: 5, ao0: 0.55 });
  for (let i = 0; i < 9; i++) { const a = r() * 6.28, e = r() * 1.4 - 0.5, d = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)]; P.leaf(b, [x + d[0] * s * 0.85, y + d[1] * s * 0.6, v + d[2] * s * 0.85], [d[0], d[1] - 0.3, d[2]], s * 0.55, s * 0.19, [LEAF, LEAF2, LEAF3][i % 3]); }
}

export function portal(b, solid, r, w) {
  const { x, v, y, r: R, leg } = PORTAL, st = { t: 'stone', m: 1.6 }, tone = () => P.mix(0xd8cbb0, 0xb8ab90, r());
  for (const [rr, h] of [[4.9, 0.22], [4.0, 0.44]]) { const q = []; for (let i = 0; i <= 18; i++) { const a = (i / 18) * Math.PI; q.push([Math.cos(a) * rr * 1.12, -HD + Math.sin(a) * rr]); } b.prism(q, h - 0.22, h, { t: 'stone', c: h > 0.3 ? 0xd2c5a8 : 0xc2b598, top: { t: 'cobble', c: h > 0.3 ? 0xe0d4b8 : 0xd0c4a8 }, smooth: true }); for (let i = 0; i < 4; i++) { const z = (i + 0.5) / 4 * rr, hw = Math.sqrt(1 - Math.pow((i + 0.5) / 4, 2)) * rr * 1.12; solid(-hw, 0, -HD + i * rr / 4, hw, h, -HD + (i + 1) * rr / 4); void z; } }
  const block = (X, Y, w2, h, a = 0, d = 1.5, c) => { b.push().move(X, Y, -HD + d / 2).rotZ(a); b.box(0, -h / 2, 0, w2, h, d, { ...st, c: c || tone(), bevel: 0.09 }); b.pop(); };
  for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) block(s * (R + 0.58), y + 0.32 + i * 0.6, 1.12 + (i % 2) * 0.14, 0.58); block(s * (R + 0.6), y + leg + 0.12, 1.5, 0.3, 0, 1.75, 0xe2d7bb); solid(Math.min(s * R, s * (R + 1.3)), y, -HD, Math.max(s * R, s * (R + 1.3)), y + leg + 0.3, -HD + 1.5);
    // outer columns with lamps
    for (let i = 0; i < 3; i++) block(s * 4.15, y + 0.35 + i * 0.7, 0.95, 0.68, 0, 0.95); block(s * 4.15, y + 2.2, 1.2, 0.24, 0, 1.2, 0xe2d7bb); solid(s * 4.15 - 0.5, y, -HD, s * 4.15 + 0.5, y + 2.3, -HD + 1);
    b.lathe(s * 4.15, y + 2.32, -HD + 0.6, [[0.2, 0], [0.42, 0.2], [0.46, 0.34], [0.38, 0.36]], { ...st, c: 0xb8ab90, seg: 10 }); b.lathe(s * 4.15, y + 2.55, -HD + 0.6, [[0.32, 0], [0.3, 0.18], [0.14, 0.5], [0.001, 0.78]], { c: 0xffb347, glow: 1, seg: 8 }); b.lathe(s * 4.15, y + 2.62, -HD + 0.66, [[0.2, 0], [0.2, 0.18], [0.08, 0.42], [0.001, 0.55]], { c: 0xffe9a6, glow: 1, seg: 7 }); LAMPS.push({ x: s * 4.15, y: y + 3.2, v: -HD + 1.8, p: 1.5 }); }
  const n = 9; for (let i = 0; i < n; i++) { if (i === 4) continue; const a = ((i + 0.5) / n) * Math.PI; block(Math.cos(a) * (R + 0.58), y + leg + 0.3 + Math.sin(a) * (R + 0.58), 0.94, 1.14 + (i % 2) * 0.12, a - Math.PI / 2 + (Math.PI / 2) * 0, 1.5); }
  for (let i = 0; i < 5; i++) { const a0 = (i / 5) * Math.PI, a1 = ((i + 1) / 5) * Math.PI, xs = [Math.cos(a0), Math.cos(a1)].map((c) => c * (R + 1)), top = y + leg + 0.3 + Math.max(Math.sin(a0), Math.sin(a1)) * (R + 1.1), lo = y + leg + 0.3 + Math.min(Math.sin(a0), Math.sin(a1)) * R; solid(xs[1], i === 2 ? y + leg + 0.2 + R : lo, -HD, xs[0], top, -HD + 1.5); }
  // keystone: carved monkey head with a red band
  const ky = y + leg + 0.3 + R + 0.75; b.push().move(0, ky, -HD + 1.25); b.blob(0, 0, 0, 0.78, 0.74, 0.6, { ...st, c: 0xd8cbb0, seg: 14, rings: 9 }); for (const s of [-1, 1]) { b.blob(s * 0.8, 0.05, -0.05, 0.28, 0.3, 0.16, { ...st, c: 0xc8bb9e, seg: 10, rings: 6 }); b.blob(s * 0.8, 0.05, 0.06, 0.16, 0.18, 0.1, { c: 0xe9c9a0, seg: 8, rings: 5 }); b.blob(s * 0.24, 0.14, 0.56, 0.13, 0.15, 0.08, { c: 0xf5eedc, seg: 9, rings: 5 }); b.blob(s * 0.22, 0.13, 0.625, 0.06, 0.075, 0.04, { c: 0x2c2420, seg: 7, rings: 4 }); } b.blob(0, -0.26, 0.4, 0.46, 0.33, 0.34, { c: 0xe9d3ac, t: 'stone', seg: 12, rings: 7 }); b.lathe(0, 0.26, 0, [[0.74, 0], [0.75, 0.02], [0.7, 0.24], [0.66, 0.25]], { c: 0xc8443a, seg: 16, rz: 0.8 }); b.tube([[-0.2, -0.34, 0.7], [-0.1, -0.41, 0.74], [0.1, -0.41, 0.74], [0.2, -0.34, 0.7]], 0.022, { c: 0x6b4a33, seg: 5 }); for (const s of [-1, 1]) b.blob(s * 0.07, -0.14, 0.72, 0.035, 0.03, 0.03, { c: 0x6b4a33, seg: 5, rings: 3 }); for (let i = -2; i <= 2; i++) P.leaf(b, [i * 0.13, 0.62, 0.05], [i * 0.35, 1, 0.1], 0.5, 0.12, [LEAF, LEAF2, LEAF3][(i + 3) % 3]); b.pop();
  // moss, ferns and creepers hugging the stones
  for (const [X, Y, s] of [[-3.1, y + leg + 0.3, 0.5], [3.0, y + leg + 0.32, 0.45], [-2.2, y + 4.75, 0.5], [2.4, y + 4.6, 0.55], [-4.5, 0.95, 0.35], [4.5, 2.7, 0.28]]) b.blob(X, Y, -HD + 1.0, s, s * 0.3, s * 1.1, { t: 'leaf', c: 0x6fa346, seg: 9, rings: 4, lump: 0.2, seed: X });
  for (const s of [-1, 1]) { const Q = []; for (let i = 0; i <= 14; i++) { const t = i / 14, a = t * 2.4; Q.push(t < 0.5 ? [s * (R + 0.6 + Math.sin(t * 22) * 0.45), y + t * 2 * (leg + 0.3), -HD + 1.58] : [s * Math.cos((t - 0.5) * 2.5) * (R + 0.65 + Math.sin(t * 25) * 0.25), y + leg + 0.3 + Math.sin((t - 0.5) * 2.5) * (R + 0.65), -HD + 1.58]); void a; } P.vine(b, Q, r, { th: 0.05, leaf: 0.34, k: 3, sway: 0.05 }); for (let i = 0; i < 3; i++) P.vine(b, P.hang(s * (1.0 + i * 1.2), y + leg + 2.1 - i * 0.5, -HD + 1.65, 0.9 + r() * 1.0, r), r, { leaf: 0.26 }); P.plant(b, s * 3.2, y, -HD + 1.9, 0.75, r, 8); P.plant(b, s * 5.7, 0, -HD + 0.9, 1.5, r, 10); }
  for (let i = 0; i < 3; i++) LAMPS.push({ x: 0, y: y + 1 + i * 1.4, v: -25.8, p: 0.9, c: [0.25, 1, 0.75] });
  w.custom((T, group, view) => {
    const q = []; q.push([-R - 0.1, y - 0.02], [R + 0.1, y - 0.02]); for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI; q.push([Math.cos(a) * (R + 0.1), y + leg + 0.3 + Math.sin(a) * (R + 0.1)]); }
    const g = new T.ShapeGeometry(new T.Shape(q.map(([a, c]) => new T.Vector2(a, c)))), m = new T.ShaderMaterial({ uniforms: { t: { value: 0 }, c: { value: new T.Vector2(0, y + 2.35) } },
      vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float t; uniform vec2 c; varying vec2 p; void main(){ vec2 d = (p - c) * vec2(1.0, 0.82); float r = length(d), a = atan(d.y, d.x);
        float s = sin(a * 3.0 + r * 4.2 - t * 1.5) * 0.5 + 0.5, s2 = sin(a * 5.0 - r * 6.0 + t * 0.9) * 0.5 + 0.5; float e = smoothstep(1.5, 2.2, r);
        vec3 k = mix(vec3(0.02, 0.33, 0.36), vec3(0.10, 0.72, 0.55), smoothstep(0.35, 0.75, s)); k = mix(k, vec3(0.62, 0.95, 0.55), smoothstep(0.72, 0.95, s * 0.7 + s2 * 0.42)); k = mix(vec3(1.0, 0.98, 0.78), k, smoothstep(0.05, 0.95, r)); k = mix(k, vec3(0.75, 1.0, 0.8), e * 0.55);
        gl_FragColor = vec4(k, 1.0); #include <colorspace_fragment>
      }`.replace('#include <colorspace_fragment>', '\n#include <colorspace_fragment>\n') });
    const o = new T.Mesh(g, m); o.position.set(x, 0, 900 + v); group.add(o); view.onFrame((t) => { m.uniforms.t.value = t; });
  });
}
void light; void DARK; void LIGHT;
