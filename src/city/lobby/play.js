// The playground (west) and the learning trail (from the start to the playground). S = solid box, G = things to hold on to (bars.js). Local metres. PURE.
import { GREENS, leaf } from './hall.js';
import { deck, rail, bananas, slide } from './things.js';
import { STATIONS } from './plan.js';
import { bar, ladder } from './bars.js';
import { mix } from './outside.js';
const TAU = Math.PI * 2, HONEY = 0xe0a865, BARK = 0xa9754a, ROPE = 0xecd3a0, RED = 0xd9583f, TEAL = 0x2f9d98, SUNNY = 0xf0b63c, CREAM = 0xf6e7c6, BLUE = 0x3f8fc4, LILAC = 0x8a6bc4, PAINT = [RED, SUNNY, TEAL, 0xf07a45, LILAC, BLUE];
/** Round soft floor in rings, so sun and shade lie on it properly. */
function soft(b, x, z, r, c, y) { const n = Math.max(1, Math.round(r / 1.6)); for (let i = 0; i < n; i++) { const seg = Math.max(16, Math.min(56, Math.round((TAU * r) / 2.2))), a = (r * i) / n, e = (r * (i + 1)) / n; b.disc(x, y, z, e, { r0: a, seg, t: 'plain', c: mix(c, 0xffffff, 0.04 * (i % 2)) }); } }
function ropes(b, S, p, q, r = 0.035) { b.tube([p, q], r, { seg: 5, t: 'rope', c: ROPE }); void S; }

/** Square tower of the castle: posts, floor at y, striped pointed roof. */
function keep(b, S, x, z, y, c, h = 2.6) {
  const e = 2; deck(b, S, x - e, z - e, x + e, z + e, y, []); for (const u of [-1, 1]) for (const v of [-1, 1]) { const X = x + u * 1.85, Z = z + v * 1.85; b.lathe(X, 0, Z, [[0.28, 0], [0.19, 0.4], [0.16, y + h]], { seg: 9, t: 'bark', c: BARK, ao0: 0.6 }); S(X - 0.15, 0, Z - 0.15, X + 0.15, y + h, Z + 0.15); }
  const n = 16; for (let i = 0; i < n; i++) b.lathe(x, y + h, z, [[3.0, -0.12], [2.9, 0], [1.4, 1.25], [0.01, 2.7]], { seg: 1, arc: [(i / n) * TAU, ((i + 1) / n) * TAU], t: 'plaster', c: i % 2 ? CREAM : c, bays: 1 }); b.disc(x, y + h - 0.1, z, 2.95, { seg: 16, down: true, t: 'lobby_plank', c: HONEY }); b.blob(x, y + h + 2.8, z, 0.24, 0.24, 0.24, { seg: 9, rings: 6, t: 'plain', c: SUNNY });
  for (let k = 0; k < 4; k++) { const r = 2.1 - k * 0.5, Y = y + h + k * 0.62; S(x - r, Y, z - r, x + r, Y + 0.62, z + r, k === 0); }
}
/** Rope bridge along z or x between two points of the same height. */
function span(b, S, p, q, w) {
  const l = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.round(l / 0.42), ax = Math.abs(q[0] - p[0]) > Math.abs(q[2] - p[2]), at = (u) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u - 0.3 * Math.sin(u * Math.PI), p[2] + (q[2] - p[2]) * u], d = l / n;
  for (let i = 0; i < n; i++) { const [x, y, z] = at((i + 0.5) / n), W = ax ? d - 0.05 : w, D = ax ? w : d - 0.05; b.box(x, y - 0.07, z, W, 0.07, D, { t: 'lobby_plank', c: [HONEY, 0xd29a58, 0xe6b070][i % 3], bevel: 0.02 }); S(x - (ax ? d : w) / 2, y - 0.14, z - (ax ? w : d) / 2, x + (ax ? d : w) / 2, y, z + (ax ? w : d) / 2); }
  for (const s of [-1, 1]) { const P = (u, h) => { const [x, y, z] = at(u); return [x + (ax ? 0 : (s * w) / 2), y + h, z + (ax ? (s * w) / 2 : 0)]; }; for (const h of [0, 0.7]) b.tube(Array.from({ length: 7 }, (_, i) => P(i / 6, h)), 0.045, { seg: 5, t: 'rope', c: ROPE }); for (let i = 1; i < n; i += 2) b.tube([P(i / n, 0), P(i / n, 0.7)], 0.02, { seg: 3, t: 'rope', c: ROPE }); }
}
function castle(b, S, G) {
  keep(b, S, -60, -4, 3.2, RED); keep(b, S, -60, 6, 4.6, TEAL); keep(b, S, -68, 1, 6.2, SUNNY, 2.4);
  span(b, S, [-60, 3.2, -2], [-60, 4.6, 4], 1.5); span(b, S, [-62, 4.6, 6], [-66, 6.2, 2.2], 1.4);
  // way up: broad steps, a net and a pole
  for (let i = 0; i < 8; i++) { const h = 0.4 * (i + 1), x = -52.6 - i * 0.68; b.box(x, 0, -4, 0.72, h, 2.2, { t: 'lobby_plank', c: PAINT[i % 6], bevel: 0.06, ao0: 0.7, no: 'b' }); S(x - 0.36, 0, -5.1, x + 0.36, h, -2.9, true); }
  { const p = (u, x) => [x, 3.2 * u, -9.2 + 3.2 * u]; for (let i = 0; i <= 5; i++) b.tube([p(0, -61.5 + i * 0.6), p(1, -61.5 + i * 0.6)], i % 5 ? 0.03 : 0.07, { seg: 5, t: i % 5 ? 'rope' : 'bark', c: i % 5 ? ROPE : BARK }); for (let j = 1; j < 9; j++) { b.tube([p(j / 9, -61.5), p(j / 9, -58.5)], 0.035, { seg: 5, t: 'rope', c: ROPE }); const [, y, z] = p(j / 9, 0); S(-61.5, y - 0.1, z - 0.1, -58.5, y + 0.02, z + 0.3); } }
  bar(b, S, G, [-70.8, 0, 1], [-70.8, 9, 1], 0.07, { c: SUNNY }, false); bar(b, S, G, [-70.8, 8.9, 1], [-69.8, 8.9, 1], 0.06, { c: SUNNY }, false);
  // slides: a short straight one, a long winding one
  const A = [[-58, 4.58, 6.2], [-57, 4.1, 6.4], [-55.2, 3.1, 7.0], [-53.4, 2.1, 7.6], [-51.6, 1.2, 7.9], [-50, 0.6, 7.9], [-48.6, 0.34, 7.9]], B = [[-68, 6.18, -1], [-68, 5.7, -2.2], [-67.8, 5.0, -4], [-67, 4.3, -6], [-65.4, 3.6, -7.8], [-63.2, 3.0, -9.6], [-61.6, 2.4, -11.6], [-60.6, 1.7, -13.6], [-59.4, 1.0, -15.2], [-57.6, 0.5, -16], [-55.8, 0.34, -16]];
  slide(b, S, A, [0x2f9d98, 0x3fb3ab], 20); slide(b, S, B, [0xf0b63c, 0xf7cb62], 34); G.slides.push(A, B);
  rail(b, S, [[-58.1, 3.2, -3], [-58.1, 3.2, -2.1]]); rail(b, S, [[-61.9, 3.2, -5.9], [-61.9, 3.2, -4], [-61.9, 3.2, -2.1]]); rail(b, S, [[-58.1, 4.6, 7.9], [-60, 4.6, 7.9], [-61.9, 4.6, 7.9]]); rail(b, S, [[-69.9, 6.2, 2.9], [-68, 6.2, 2.9], [-67.4, 6.2, 2.9]]); rail(b, S, [[-66.1, 6.2, -0.9], [-66.1, 6.2, 0.4]]); bananas(b, -61.2, 4.6, 7.0, 0.4, 6);
}
/** Climbing dome of bars. Every bar can be held. */
function dome(b, S, G, x, z, r) {
  const m = 10, T = [0.02, 0.42, 0.86, 1.3, 1.571], P = (i, j) => { const a = ((j + (i % 2) * 0.5) / m) * TAU, t = T[i]; return [x + Math.cos(a) * Math.cos(t) * r, 0.06 + Math.sin(t) * r * 0.8, z - Math.sin(a) * Math.cos(t) * r]; }, top = [x, 0.06 + r * 0.8, z];
  for (let i = 0; i < 4; i++) for (let j = 0; j < m; j++) { const p = P(i, j), c = PAINT[i]; if (i) bar(b, S, G, p, P(i, j + 1), 0.05, { c }); if (i < 3) { bar(b, S, G, p, P(i + 1, j), 0.05, { c: PAINT[i + 1] }); bar(b, S, G, p, P(i + 1, j + (i % 2 ? 1 : -1)), 0.05, { c: PAINT[i + 1] }); } else if (j % 2 === 0) bar(b, S, G, p, top, 0.05, { c: SUNNY }); }
}
function swings(b, S, G) {
  const y = 4.2, x0 = -51, x1 = -39, Z = 17; bar(b, S, G, [x0, y, Z], [x1, y, Z], 0.12, { c: RED }); for (const x of [x0, -45, x1]) for (const s of [-1, 1]) bar(b, S, G, [x, 0, Z + s * 1.7], [x, y, Z], 0.1, { c: x === -45 ? SUNNY : TEAL }, false);
  for (const [i, x] of [-49.5, -46.8, -43.2, -40.5].entries()) { const a = [0.25, -0.12, 0.3, -0.22][i], h = 0.62, L = y - h, dz = Math.sin(a) * L, dy = y - Math.cos(a) * L; for (const s of [-0.34, 0.34]) ropes(b, S, [x + s, y, Z], [x + s, dy, Z + dz]); b.box(x, dy - 0.05, Z + dz, 0.86, 0.08, 0.34, { t: 'plain', c: PAINT[i], bevel: 0.03 }); S(x - 0.43, dy - 0.05, Z + dz - 0.17, x + 0.43, dy + 0.03, Z + dz + 0.17); }
}
function seesaw(b, S, x, z, c, s) { b.lathe(x, 0, z, [[0.5, 0], [0.16, 0.62]], { seg: 10, t: 'plain', c: LILAC, ao0: 0.6 }); S(x - 0.25, 0, z - 0.25, x + 0.25, 0.6, z + 0.25); const p = (u) => [x + u * 2.1, 0.62 + u * 0.42 * s, z]; b.push().move(x, 0.62, z).rotZ(Math.atan2(0.42 * s, 2.1)); b.box(0, 0, 0, 4.4, 0.1, 0.42, { t: 'plain', c, bevel: 0.04 }); for (const u of [-1, 1]) { b.tube([[u * 1.55, 0.05, 0], [u * 1.55, 0.5, 0]], 0.035, { seg: 6, t: 'metal', c: CREAM }); b.tube([[u * 1.55, 0.5, -0.22], [u * 1.55, 0.5, 0.22]], 0.035, { seg: 6, t: 'metal', c: CREAM }); } b.pop(); for (let i = -5; i < 5; i++) { const [X, Y] = p((i + 0.5) / 5); S(X - 0.22, Y - 0.05, z - 0.2, X + 0.22, Y + 0.12, z + 0.2); } }
/** Banana on a spring to sit on. */
function rocker(b, S, x, z, a, c) { b.at(x, 0, z, a, (q) => { q.tube(Array.from({ length: 25 }, (_, i) => [Math.cos(i * 0.9) * 0.14, i * 0.019, Math.sin(i * 0.9) * 0.14]), 0.028, { seg: 5, t: 'metal', c: 0x8f98a8 }); q.tube(Array.from({ length: 11 }, (_, i) => { const v = i / 5 - 1; return [0, 0.5 + 0.46 * Math.abs(v) ** 2.2, v * 0.72]; }), (u) => 0.05 + 0.19 * Math.sin(Math.PI * Math.min(1, Math.max(0, u))) ** 0.7, { seg: 14, t: 'plain', c }); q.tube([[-0.26, 0.86, 0.36], [0.26, 0.86, 0.36]], 0.035, { seg: 6, t: 'metal', c: RED }); }); S(x - 0.3, 0, z - 0.3, x + 0.3, 0.72, z + 0.3); }
function trampoline(b, S, G, x, z, r, c) { const h = 0.55; b.lathe(x, h - 0.14, z, [[r + 0.02, 0], [r + 0.16, 0.07], [r + 0.02, 0.16], [r - 0.28, 0.15]], { seg: 26, t: 'plain', c }); b.disc(x, h - 0.02, z, r - 0.26, { seg: 24, t: 'plain', c: 0x4a5160 }); b.disc(x, h - 0.012, z, 0.5, { seg: 16, t: 'plain', c: SUNNY }); for (let i = 0; i < 6; i++) { const a = i * 1.047, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; b.cyl(X, 0, Z, 0.07, 0.07, h, { seg: 6, t: 'metal', c: 0x8f98a8 }); } const e = r * 0.72; S(x - e, 0, z - e, x + e, h, z + e); S(x - r, h - 0.3, z - r * 0.4, x + r, h, z + r * 0.4); S(x - r * 0.4, h - 0.3, z - r, x + r * 0.4, h, z + r); G.pads.push([x, h, z, r]); }
function sandpit(b, S, x, z, r) { b.lathe(x, 0, z, [[r + 0.35, 0], [r + 0.3, 0.26], [r, 0.3], [r - 0.1, 0.06]], { seg: 24, t: 'bark', c: 0xb98052 }); b.disc(x, 0.09, z, r, { seg: 24, t: 'sand', c: 0xffe9b8 }); for (let i = 0; i < 16; i++) { const a = ((i + 0.5) / 16) * TAU, X = x + Math.cos(a) * (r + 0.15), Z = z + Math.sin(a) * (r + 0.15); S(X - 0.35, 0, Z - 0.35, X + 0.35, 0.29, Z + 0.35); } for (const [u, v, h] of [[0.8, 0.5, 0.75], [1.35, 0.1, 0.5], [0.5, 1.2, 0.5]]) { b.lathe(x + u, 0.08, z + v, [[0.38, 0], [0.3, h], [0.36, h], [0.36, h + 0.14], [0.01, h + 0.14]], { seg: 12, t: 'sand', c: 0xf5d696 }); } S(x + 0.45, 0, z + 0.2, x + 1.1, 0.85, z + 0.85); b.lathe(x - 1.2, 0.09, z - 0.6, [[0.2, 0], [0.27, 0.42]], { seg: 12, t: 'plain', c: RED }); b.tube([[x - 1.45, 0.5, z - 0.6], [x - 1.2, 0.78, z - 0.6], [x - 0.95, 0.5, z - 0.6]], 0.02, { seg: 4, t: 'metal', c: CREAM }); }

export function playground(b, S, G) {
  soft(b, -46, 0, 23, 0x5fb0c4, 0.03); soft(b, -60, 0, 15.5, 0xe9a45c, 0.055); soft(b, -36, 12, 7, 0xf0c65a, 0.06); soft(b, -34, -13, 8.2, 0x86c06a, 0.06); soft(b, -46, 16.5, 6.4, 0xe58a72, 0.075); for (let i = 0; i < 9; i++) soft(b, -25.6 - i * 2.5, 0.8 * Math.sin(i), 0.62, i % 2 ? CREAM : SUNNY, 0.07);
  castle(b, S, G); dome(b, S, G, -35.5, 11.5, 4); swings(b, S, G);
  // monkey bars: a long straight one with a step at each end, a second one higher
  ladder(b, S, G, -29, -41, -13, -11.2, 2.75, [RED, SUNNY, TEAL], 0); ladder(b, S, G, -41, -29, -17.4, -15.6, 3.3, [LILAC, 0xf07a45, BLUE], 0);
  for (const [x, z, h] of [[-28.2, -12.1, 0.55], [-41.8, -12.1, 0.55], [-28.2, -16.5, 0.6], [-27.2, -16.5, 0.3], [-41.8, -16.5, 0.6], [-42.8, -16.5, 0.3]]) { b.box(x, 0, z, 0.9, h, 1.6, { t: 'plain', c: SUNNY, bevel: 0.08, ao0: 0.7, no: 'b' }); S(x - 0.45, 0, z - 0.8, x + 0.45, h, z + 0.8, true); }
  // turning bars, three heights
  for (const [i, h] of [1.3, 1.9, 2.5].entries()) { const x = -47.4 - i * 2; bar(b, S, G, [x, h, -13], [x - 2, h, -13], 0.05, { c: PAINT[i] }); for (const X of i ? [x - 2] : [x, x - 2]) bar(b, S, G, [X, 0, -13], [X, Math.max(h, i < 2 ? [1.9, 2.5][i] : h) + 0.12, -13], 0.08, { c: TEAL }, false); }
  seesaw(b, S, -46, -6.4, RED, 1); seesaw(b, S, -46, -4.2, BLUE, -1); [[-31, -3.6, 0.6, 0xffd23e], [-33.4, -4.6, 1.2, 0xf5bd2c], [-31.6, 3.4, 2.4, 0xffd23e]].forEach((p) => rocker(b, S, ...p));
  trampoline(b, S, G, -51.5, 0.6, 1.7, RED); trampoline(b, S, G, -46.8, 3.2, 2.1, LILAC); trampoline(b, S, G, -41.6, 1.2, 1.7, TEAL); sandpit(b, S, -28, 9, 2.8);
}

/** Five stations, one thing each; it ends with the slide into the playground. */
export function trail(b, S, G) {
  const Z = 46; for (let i = 0; i < 17; i++) soft(b, -17.6 - i * 1.55, Z + 0.35 * Math.sin(i * 1.1), 0.9 + 0.1 * (i % 2), i % 2 ? 0xf0c65a : 0xf4d98e, 0.03 + 0.004 * (i % 2));
  // 1 move: logs lying across, low
  for (const [i, x] of [-21, -23.4, -25.8].entries()) { const h = [0.3, 0.42, 0.52][i]; b.tube([[x, h / 2, Z - 2], [x, h / 2, Z + 2]], h / 2 + 0.02, { seg: 9, t: 'bark', c: PAINT[i] }); for (const s of [-2, 2]) b.blob(x, h / 2, Z + s, h * 0.5, h * 0.5, 0.12, { seg: 9, rings: 5, t: 'plain', c: CREAM }); S(x - h / 2, 0, Z - 2.05, x + h / 2, h, Z + 2.05, true); }
  // 2 jump: stumps, each one higher
  for (const [i, x] of [-30.2, -32.7, -35.2, -37.7].entries()) { const h = 0.7 * (i + 1), r = 0.98; b.lathe(x, 0, Z, [[r + 0.22, 0], [r, 0.3], [r - 0.06, h - 0.24]], { seg: 14, t: 'bark', c: i % 2 ? BARK : 0xb98052, ao0: 0.55 }); b.lathe(x, h - 0.26, Z, [[r - 0.02, 0], [r + 0.1, 0.07], [r + 0.1, 0.24], [0.01, 0.26]], { seg: 18, t: 'plain', c: PAINT[i] }); const e = r * 0.86; S(x - e, 0, Z - e, x + e, h, Z + e, true); }
  // 3 climb: wall with holds from the first deck to the second
  deck(b, S, -43.6, 43.6, -39.6, 48.4, 3.4, [[-43.3, 48.1], [-39.9, 48.1], [-39.9, 43.9], [-43.3, 43.9]]); rail(b, S, [[-39.8, 3.4, 48.3], [-41.6, 3.4, 48.3], [-43.4, 3.4, 48.3]]); rail(b, S, [[-42, 3.4, 43.7], [-43.4, 3.4, 43.7]]);
  b.box(-44, 0, Z, 0.8, 6.28, 4.8, { t: 'rock', c: 0xb9ab93, bevel: 0.14, ao0: 0.7, no: 'b' }); S(-44.4, 0, Z - 2.4, -43.6, 6.28, Z + 2.4, true); for (let i = 0; i < 16; i++) { const y = 3.8 + Math.floor(i / 3) * 0.48, z = Z - 1.5 + (i % 3) * 1.5 + (Math.floor(i / 3) % 2 ? 0.5 : -0.2); b.blob(-43.56, y, z, 0.12, 0.13, 0.22, { seg: 7, rings: 5, t: 'plain', c: PAINT[i % 6] }); S(-43.62, y - 0.1, z - 0.19, -43.46, y + 0.11, z + 0.19); } G.climbs.push([-43.6, 3.4, Z - 2.4, -43.6, 6.4, Z + 2.4, 1, 0]);
  deck(b, S, -49, 43.6, -44.4, 48.4, 6.4, [[-48.7, 48.1], [-48.7, 43.9], [-45, 48.1], [-45, 43.9]]); rail(b, S, [[-44.6, 6.4, 48.3], [-46.8, 6.4, 48.3], [-48.9, 6.4, 48.3]]); rail(b, S, [[-48.2, 6.4, 43.7], [-48.9, 6.4, 43.7]]);
  // 4 grab: bars over the sand
  ladder(b, S, G, -48.2, -58.6, Z - 0.9, Z + 0.9, 8.75, [RED, SUNNY, TEAL]); for (const x of [-48.4, -58.4]) for (const s of [-1.05, 1.05]) { b.lathe(x, 6.3, Z + s, [[0.13, 0], [0.1, 2.6]], { seg: 7, t: 'bark', c: BARK }); S(x - 0.1, 6.4, Z + s - 0.1, x + 0.1, 8.9, Z + s + 0.1); } b.lathe(-53.4, 0, Z, [[4.5, 0], [4.4, 0.3], [4.1, 0.32], [4, 0.08]], { seg: 24, t: 'bark', c: 0xb98052 }); b.disc(-53.4, 0.1, Z, 4.05, { seg: 24, t: 'sand', c: 0xffe9b8 });
  // 5 swing: across the pond, a big log over the middle; the beam beside it is the way without webs
  deck(b, S, -62.6, 42.4, -57.8, 48.4, 6.4, [[-62.3, 48.1], [-58.1, 48.1], [-62.3, 42.7], [-58.1, 42.7]]); rail(b, S, [[-58, 6.4, 48.3], [-60.2, 6.4, 48.3], [-62.5, 6.4, 48.3]]); rail(b, S, [[-62.5, 6.4, 44], [-62.5, 6.4, 46], [-62.5, 6.4, 48.3]]);
  for (const s of [-1, 1]) { b.tube([[-60 + s * 8.2, 0, 32], [-60 + s * 7.6, 9, 33.6], [-60 + s * 7.2, 16.6, 34.4]], (u) => 0.5 - 0.14 * u, { seg: 9, t: 'bark', c: BARK }); for (let k = 0; k < 8; k++) { const u = (k + 0.5) / 8, X = -60 + s * (8.2 - u), Y = u * 16.6; S(X - 0.45, Y - 1.05, 32 + 2.4 * u - 0.6, X + 0.45, Y + 1.05, 32 + 2.4 * u + 0.6); } }
  b.tube([[-68.2, 16.2, 34.4], [-60, 16.7, 34.4], [-51.8, 16.2, 34.4]], 0.5, { seg: 10, t: 'bark', c: 0xb98052 }); S(-68, 15.8, 33.95, -52, 17.1, 34.85, true); for (let i = 0; i < 5; i++) { const x = -64 + i * 2; b.tube([[x - 0.02, 16.5, 33.8], [x, 17.25, 34.4], [x + 0.02, 16.5, 35], [x, 15.95, 34.4]], 0.09, { seg: 5, closed: true, t: 'rope', c: PAINT[i % 6] }); for (const k of [0, 1, 2]) leaf(b, x, 15.7 - k * 0.3, 34.4, k % 2 ? -0.7 : 3.8, 0.5, GREENS[k]); }
  b.box(-56.6, 6.2, 34.2, 0.62, 0.2, 16.6, { t: 'lobby_plank', c: HONEY, bevel: 0.04 }); S(-56.95, 6.0, 25.8, -56.25, 6.4, 42.6, true); deck(b, S, -58, 42.4, -56, 44.4, 6.4); for (const z of [41.2, 27.2]) { b.cyl(-56.6, 0, z, 0.15, 0.13, 6.2, { seg: 8, t: 'bark', c: BARK }); S(-56.75, 0, z - 0.14, -56.45, 6.2, z + 0.14); }
  deck(b, S, -63, 21.4, -56, 26.2, 6.4, [[-62.7, 25.9], [-56.3, 25.9], [-62.7, 21.7], [-56.3, 21.7]]); rail(b, S, [[-62.9, 6.4, 26], [-62.9, 6.4, 23.8], [-62.9, 6.4, 21.5]]); rail(b, S, [[-60, 6.4, 21.5], [-62.8, 6.4, 21.5]]); bananas(b, -61.8, 6.4, 22.5, 1, 7);
  const K = [[-56.1, 6.38, 23.4], [-55, 5.9, 23.4], [-53, 5.0, 23.6], [-51, 4.1, 24.4], [-49.4, 3.3, 26.2], [-47.4, 2.5, 27.6], [-45, 1.7, 27.4], [-43.2, 1.0, 25.8], [-42, 0.5, 24], [-41.4, 0.34, 22.4]]; slide(b, S, K, [RED, 0xe87a5c], 32); G.slides.push(K);
  // boards of the stations: two posts, the picture is drawn by signs.js
  for (const s of STATIONS) b.at(s.x, s.y, s.z, s.ry ?? Math.PI / 2 - 0.35, (q) => { for (const u of [-0.95, 0.95]) q.lathe(u, 0, 0, [[0.13, 0], [0.09, 0.3], [0.08, 2.75]], { seg: 7, t: 'bark', c: BARK }); q.box(0, 0.75, 0, 2.06, 2.06, 0.1, { t: 'lobby_plank', c: 0x9a673f, bevel: 0.04 }); q.blob(-0.95, 2.8, 0, 0.13, 0.13, 0.13, { seg: 7, rings: 5, t: 'plain', c: PAINT[s.n] }); q.blob(0.95, 2.8, 0, 0.13, 0.13, 0.13, { seg: 7, rings: 5, t: 'plain', c: PAINT[s.n] }); });
}
