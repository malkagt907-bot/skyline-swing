// Second floor of the mall, over the way in: two stairs along the walls, a big mirror at the back, the bag on the left, the wardrobe on the right, the checkout desk at the balcony. PURE.
// Fills fit = { mirror: { x, y, z, w, h } (looks to +x), slots, buttons, boards, middle }: slots = 8 places for what is in your bag, buttons = { act, ... , btn: { x, y, z, ry, r } }, boards = { x, y, z, ry, w, h, cell }.
import { MALL as M, PIE as H, facing } from './plan.js';
import { PLACES } from './goods.js';
import { BAG } from './closet.js';
const UP = 4.95, W = 2.35, FRONT = M.front + 0.1, TOP = M.back, N = 18, FOOT = M.front + 2.4, BACK = M.r - 25.2, P = { t: 'plain' }, WOOD = 0xd29a58, DARK = 0x7d5133, CREAM = 0xfff6e2, WHITE = 0xffffff, TEAL = 0x2f9d98, RED = 0xd9583f, SUNNY = 0xf0b63c, VIOLET = 0x8a6bc4;
export const FLOOR2 = UP;
/** v along the wall between two shops (m from the middle), w away from it → [sideways, outwards] seen from the middle line. */
const pt = (v, w) => [v * Math.sin(H) - w * Math.cos(H), v * Math.cos(H) + w * Math.sin(H)];
/** Is there floor at x, z (from the middle of the mall)? */
export function upFloor(x, z) { const r = Math.hypot(x, z), d = H - Math.abs(Math.atan2(z, -x)); if (d < 0 || r > M.r - 0.35 || -x < FRONT) return false; const v = r * Math.cos(d), w = r * Math.sin(d); return w > W || v > TOP; }
export function upstairs(b, T, S, stands, lamps, fit, { frame, plate }) {
  const F = frame(b, T, S, stands, M.x, M.z, facing(Math.PI)), A = pt((FRONT - W * Math.sin(H)) / Math.cos(H), W), B = pt(TOP, W), C = pt(TOP, 0.12), D = pt(M.r - 0.45, 0.12), R = M.r - 0.42;
  plate(S, upFloor, UP - 0.35, UP, 0.4, true);
  // floor and ceiling below: two fields on each side, cut small for the light
  const field = (s, y, up, [a, c, d, e], n, m, col, col2, t) => { const L = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([x, z]) => { const [u, v] = L(L(a, c, x / n), L(e, d, x / n), z / m); return [s * u, y, -v]; }); b.quad(...((s > 0) === up ? q : q.reverse()), { t, c: up ? col : col2 }); const k = b.uvs.length - 8; ((s > 0) === up ? q : q).forEach((p, n) => { b.uvs[k + n * 2] = p[0] / 2.2; b.uvs[k + n * 2 + 1] = p[2] / 2.2; }); } };      // one pattern over the whole floor
  F.draw(() => {
    for (const s of [-1, 1]) for (const [y, up, c, d, t] of [[UP, true, 0xe9b877, 0xdfaa66, 'lobby_plank'], [UP - 0.36, false, CREAM, CREAM, 'plaster']]) { field(s, y, up, [[0, FRONT], A, B, [0, B[1]]], 4, 8, c, d, t); field(s, y, up, [[0, B[1]], B, [B[0], Math.sqrt(R * R - B[0] ** 2)], [0, R]], 5, 3, c, d, t); field(s, y, up, [B, C, D, [B[0], Math.sqrt(R * R - B[0] ** 2)]], 2, 3, c, d, t); }
    b.disc(0, UP + 0.012, -20.4 - BACK, 1.7, { ...P, c: SUNNY, seg: 36 }); b.disc(0, UP + 0.024, -20.4 - BACK, 1.5, { ...P, c: 0xe8c98a, seg: 36 }); lamps.push([M.x - 27.8, UP + 3.2, M.z, 3.6], [M.x - 22.5, UP + 3, M.z, 2.4]); for (const s of [-1, 1]) lamps.push([M.x - 27, UP + 2.8, M.z + s * 5.4, 2.6]);
    // balcony to the tree
    b.box(0, UP - 0.62, -FRONT, 2 * A[0] + 0.3, 0.72, 0.22, { t: 'plaster', c: RED, bevel: 0.05 }); b.box(0, UP + 0.62, -FRONT - 0.1, 2 * A[0] + 0.3, 0.1, 0.2, { t: 'lobby_plank', c: WOOD, bevel: 0.03 }); for (let i = 0; i <= 14; i++) b.box(-A[0] + (i * A[0]) / 7, UP, -FRONT - 0.1, 0.07, 0.62, 0.07, { ...P, c: i % 7 ? CREAM : DARK }); F.sol(-A[0], UP, -FRONT - 0.2, A[0], UP + 0.72, -FRONT, false);
    // wall behind the mirror; it also closes the gap over the gate
    b.push().move(0, 0, -BACK); b.box(0, UP - 0.55, -24.8, 11.6, 0.62, 0.8, { t: 'plaster', c: RED, bevel: 0.04 }); b.box(0, UP, -23.72, 11.2, 2.2, 0.36, { t: 'plaster', c: 0xbfe0da, bevel: 0.04 }); b.box(0, UP + 2.2, -23.72, 7.9, 1.65, 0.36, { t: 'plaster', c: 0xbfe0da, bevel: 0.04 }); b.box(0, UP + 2.2, -23.7, 11.4, 0.14, 0.44, { t: 'plaster', c: CREAM, bevel: 0.03 }); F.sol(-5.6, UP, -23.9 - BACK, 5.6, UP + 2.3, -23.54 - BACK, true); F.sol(-3.95, UP + 2.3, -23.9 - BACK, 3.95, UP + 3.9, -23.54 - BACK, true);
    const m = (fit.mirror = { x: M.x - 23.5 - BACK, y: UP + 1.72, z: M.z, w: 6.6, h: 3.2 }), y0 = m.y - m.h / 2; for (const s of [-1, 1]) b.box(s * (m.w / 2 + 0.13), y0 - 0.1, -23.46, 0.28, m.h + 0.2, 0.2, { ...P, c: SUNNY, bevel: 0.07 }); b.box(0, y0 - 0.12, -23.46, m.w + 0.5, 0.14, 0.2, { ...P, c: SUNNY, bevel: 0.05 }); b.box(0, y0 + m.h, -23.46, m.w + 0.5, 0.28, 0.2, { ...P, c: SUNNY, bevel: 0.07 });
    for (let i = 0; i < 9; i++) b.blob(-m.w / 2 + (i * m.w) / 8, y0 + m.h + 0.14, -23.32, 0.09, 0.09, 0.07, { ...P, seg: 8, rings: 4, c: 0xfff0b4, glow: 1 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.blob(s * (m.w / 2 + 0.13), y0 + 0.4 + i * 0.8, -23.32, 0.07, 0.09, 0.07, { ...P, seg: 8, rings: 4, c: 0xfff0b4, glow: 1 });
    b.pop(); for (const [u, v] of [[0, -23.6], [-3.6, -28.6], [3.6, -28.6], [0, -32.4]]) F.lamp(lamps, u, UP - 0.48, v, 2);
    // checkout desk at the balcony: you stand with your back to the mirror
    const v = -FRONT - 1.65; b.box(0, UP, v, 3.4, 0.74, 0.7, { t: 'lobby_plank', c: WOOD, bevel: 0.05, no: 'b' }); b.box(0, UP + 0.74, v, 3.6, 0.09, 0.9, { t: 'plaster', c: TEAL, bevel: 0.03 }); F.sol(-1.75, UP, v - 0.42, 1.75, UP + 0.83, v + 0.42, true); b.box(0, UP + 0.83, v + 0.3, 1.7, 1.42, 0.1, { ...P, c: DARK, bevel: 0.03 });
    { const [x, z] = F.to(0, v + 0.24); fit.boards.push({ x, y: UP + 1.55, z, ry: facing(Math.PI) + Math.PI, w: 1.56, h: 1.3, cell: [1536, 0, 512, 427] }); for (const [s, act, col] of [[1, 'out', 0x4caf50], [-1, 'back', 0xe0533d]]) { const [X, Z] = F.to(s * 1.28, v - 0.1); T.lathe(s * 1.28, UP + 0.83, v - 0.1, [[0.3, 0], [0.3, 0.04], [0.26, 0.06], [0.01, 0.06]], { ...P, c: WHITE, seg: 20 }); fit.buttons.push({ act, big: true, col, btn: { x: X, y: UP + 0.93, z: Z, ry: facing(Math.PI) + Math.PI, r: 0.2, flat: true } }); const [LX, LZ] = F.to(s * 1.28, v - 0.46); fit.boards.push({ x: LX, y: UP + 0.55, z: LZ, ry: facing(Math.PI) + Math.PI, w: 0.86, h: 0.24, cell: [act === 'out' ? 1536 : 1792, 440, 256, 72] }); } }
  });
  // stairs left and right, with the sign that shows the way
  for (const s of [-1, 1]) {
    const a = Math.PI - s * H, K = frame(b, T, S, stands, M.x, M.z, facing(a)), up = UP / N, go = (TOP - FOOT) / N, U = (q) => s * q, box = (u0, y0, v0, u1, y1, v1, o) => b.box(U((u0 + u1) / 2), y0, (v0 + v1) / 2, u1 - u0, y1 - y0, Math.abs(v1 - v0), o), sol = (u0, y0, v0, u1, y1, v1, sh) => K.sol(Math.min(U(u0), U(u1)), y0, Math.min(v0, v1), Math.max(U(u0), U(u1)), y1, Math.max(v0, v1), sh);
    K.draw(() => {
      for (let i = 0; i < N; i++) { const y = (i + 1) * up, v = -FOOT - i * go; box(0.16, Math.max(0, y - 1.3), v - go, W - 0.12, y - 0.06, v, { ...P, c: i % 2 ? 0x54b3ad : TEAL, no: i ? '' : 'b' }); box(0.16, y - 0.06, v - go - 0.02, W - 0.06, y, v + 0.04, { t: 'lobby_plank', c: 0xe9b877, bevel: 0.015 }); sol(0.16, 0, v - go, W - 0.1, y - (i === N - 1 ? 0.01 : 0), v, i % 3 === 0); if (i % 2 === 0) box(W - 0.13, y, v - go / 2 - 0.035, W - 0.06, y + 0.62, v - go / 2 + 0.035, { ...P, c: CREAM }); }
      b.tube([[U(W - 0.095), up + 0.62, -FOOT - 0.1], [U(W - 0.095), UP + 0.62, -TOP + 0.1]], 0.055, { ...P, c: SUNNY, seg: 8 });
      // edge of the upper floor along the opening
      box(W, UP - 0.42, -TOP, W + 0.12, UP + 0.03, -FRONT - 0.5, { t: 'plaster', c: RED, bevel: 0.03 }); box(W, UP + 0.6, -TOP + 0.3, W + 0.14, UP + 0.7, -FRONT - 0.6, { t: 'lobby_plank', c: WOOD, bevel: 0.03 }); for (let i = 0; i < 15; i++) { const v = -FRONT - 0.7 - i * 0.78; box(W + 0.03, UP, v - 0.035, W + 0.1, UP + 0.6, v + 0.035, { ...P, c: CREAM }); } sol(W, UP, -TOP + 0.35, W + 0.1, UP + 0.7, -FRONT - 0.6, false);
      const HV = -FRONT - 1.4; b.tube([[U(0.3), 4.3, HV], [U(2.6), 4.3, HV]], 0.07, { ...P, c: DARK, seg: 6 }); box(0.62, 3.42, HV - 0.06, 2.42, 4.2, HV + 0.06, { t: 'lobby_plank', c: 0x9a673f, bevel: 0.03 });
    });
    // console along the opening, looks to the middle: bag on one side, wardrobe on the other
    const [X, Z] = K.to(U(W + 0.2), -26.6), G = frame(b, T, S, stands, X, Z, facing(a) + (s * Math.PI) / 2), ry = facing(a) + (s * Math.PI) / 2, at = (u, y, v) => { const [x, z] = G.to(u, v); return { x, y, z, ry }; };
    G.draw(() => {
      if (s > 0) {      // bag
        b.box(0, UP, 0.36, 5.1, 0.52, 0.66, { t: 'lobby_plank', c: WOOD, bevel: 0.05, no: 'b' }); b.box(0, UP + 0.52, 0.36, 5.25, 0.08, 0.8, { t: 'plaster', c: RED, bevel: 0.03 }); G.sol(-2.55, UP, 0.02, 2.55, UP + 0.6, 0.72, true); b.box(0, UP + 1.42, 0.08, 4.9, 0.92, 0.1, { ...P, c: DARK, bevel: 0.03 }); for (const u of [-2.3, 2.3]) b.box(u, UP + 0.5, 0.05, 0.14, 1.9, 0.1, { t: 'lobby_plank', c: WOOD }); fit.boards.push({ ...at(0, UP + 1.88, 0.145), w: 4.74, h: 0.79, cell: [0, 0, 1536, 256] });
        for (let i = 0; i < BAG; i++) { const u = (i - (BAG - 1) / 2) * 0.62; T.lathe(u, UP + 0.6, 0.36, [[0.24, 0], [0.24, 0.03], [0.2, 0.05], [0.01, 0.05]], { ...P, c: WHITE, seg: 16 }); T.box(u, UP + 0.2, 0.7, 0.24, 0.24, 0.03, { ...P, c: CREAM, bevel: 0.01 }); const q = at(u, UP + 0.65, 0.36); fit.slots.push({ id: 'bag-' + (i + 1), shop: 'bag', kind: 'slot', item: null, ...q, h: 0.56, r: 0.26, btn: { ...at(u, UP + 0.32, 0.72), r: 0.085 } }); }
      } else {      // wardrobe
        const w = 4.5, h = 2.25, y = UP + 0.3, rh = h / 6; b.box(0, UP, 0.16, 4.9, 0.3, 0.42, { ...P, c: VIOLET, bevel: 0.04, no: 'b' }); b.box(0, y, 0.12, 4.8, h + 0.1, 0.2, { t: 'lobby_plank', c: WOOD, bevel: 0.04 }); b.box(0, y + h + 0.1, 0.14, 5, 0.12, 0.34, { ...P, c: VIOLET, bevel: 0.04 }); G.sol(-2.45, UP, -0.02, 2.45, y + h + 0.2, 0.3, true); fit.boards.push({ ...at(0, y + 0.05 + h / 2, 0.235), w, h, cell: [0, 256, 1536, 768] });
        [...PLACES, 'off'].forEach((p, i) => { const col = i < 6 ? -1 : 1, Y = y + 0.05 + h - ((i % 6) + 0.5) * rh, mid = (col * w) / 4; if (p === 'off') fit.buttons.push({ act: 'off', col: 0xe0533d, btn: { ...at(mid - 0.93, Y, 0.25), r: 0.1 } }); else for (const dir of [-1, 1]) fit.buttons.push({ act: 'wear', place: p, dir, col: 0xffc21a, btn: { ...at(mid + dir * 0.93, Y, 0.25), r: 0.1, dir } }); });
      }
    });
  }
  fit.middle = [M.x - 20.4 - BACK, UP, M.z];
}
