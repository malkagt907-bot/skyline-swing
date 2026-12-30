// FAIRGROUND (x -325..-215, |z| <= 30): Ferris wheel, carousel, swing ride, teacups, striped tents, snack stands, arches, bunting.
// Only static parts have collision; turning parts (wheel rims, cabins, chairs, cups, animals) do not.
import { curve, offset, edgeStones, lawns, hedge, bunting, icon } from './park.js';
const RECT = { x0: -325, x1: -215, z0: -30, z1: 30 }, TAU = Math.PI * 2;
/** Seats on the turning rides for the monkey people: at(t) = where the seat is at time t (y = top of the seat, a = the way it looks). Same clocks as the movers below. */
export function rideSeats() {
  const out = [], K = 'kid_cap', G = 'girl_bow', spin = (o, w, px, y, pz, a) => (t) => { const q = t * w, c = Math.cos(q), s = Math.sin(q); return { x: o.x + px * c + pz * s, y, z: o.z - px * s + pz * c, a: a + q }; };
  [[0, 'mom_red', K], [1, 'hipster', 'hippie'], [3, 'grandpa', 'grandma'], [4, 'dad_green', G], [6, K, G], [7, 'tourist', 'runner'], [9, 'baller', K], [10, 'mom_red', 'dad_green']].forEach(([i, ...who]) => who.forEach((n, k) => { const s = k ? -1 : 1; out.push({ who: n, poses: ['ride', 'ride', 'wave', 'cheer'], at: (t) => { const a = (i / 12) * TAU + t * 0.06; return { x: WHEEL.x + s * 0.4, y: WHEEL.y + Math.cos(a) * WHEEL.R - 1.98, z: WHEEL.z + Math.sin(a) * WHEEL.R, a: (s * Math.PI) / 2 }; } }); }));
  [[0, K], [1, G], [3, 'mom_red'], [4, K], [6, 'hippie'], [7, 'grandma'], [9, G], [10, 'dad_green'], [11, K]].forEach(([i, who]) => { const a = (i / 12) * TAU, k = i % 2 ? 4.1 : 6, h = a + Math.PI; out.push({ who, poses: ['ride', 'ride', 'cheer'], at: spin(CAR, 0.3, Math.cos(a) * k - Math.sin(h) * 0.34, 2.0 + Math.sin(i * 2.1) * 0.25, -Math.sin(a) * k - Math.cos(h) * 0.34, h) }); });
  [[0, K], [1, 'baller'], [2, G], [4, 'runner'], [5, 'hipster'], [7, K], [8, 'mom_red'], [10, G], [11, 'tourist']].forEach(([i, who]) => { const a = (i / 12) * TAU, k = 6.4, h = a + Math.PI; out.push({ who, poses: ['cheer', 'cheer', 'ride'], at: spin(SWING, 0.45, Math.cos(a) * k, 3.23, -Math.sin(a) * k, h) }); });
  [[0, 'dad_green', K], [1, G, K], [2, 'hippie'], [3, 'mom_red', G], [4, 'grandpa']].forEach(([i, ...who]) => who.forEach((n, k) => { const a = (i / 5) * TAU, h = a + k * Math.PI; out.push({ who: n, poses: ['ride', 'ride', 'cheer'], at: spin(CUPS, -0.35, Math.cos(a) * 3.2 - Math.sin(h) * 0.42, 0.87, Math.sin(a) * 3.2 - Math.cos(h) * 0.42, h) }); }));
  return out;
}
const RED = 0xcf4b3c, YEL = 0xeeb83f, TEAL = 0x3f9f93, CORAL = 0xe2745a, CREAM = 0xf2e6cc, GOLD = 0xe2b04e, BLUE = 0x5a9cc6, PINK = 0xd98299, WOOD = 0xa06a3c, WOOD_D = 0x77492a;
const SINK = new Proxy({}, { get: (t, k, r) => () => r });
const WHEEL = { x: -302, y: 18.4, z: -10.5, R: 15 }, CAR = { x: -263, z: 2, R: 7 }, SWING = { x: -287, z: 18.5 }, CUPS = { x: -234, z: -17.5 };
const bulb = (b, x, y, z, s = 0.13, c = 0xffdf95) => b.blob(x, y, z, s, s, s, { c, glow: 1, seg: 5, rings: 3, shadow: false });
/** Body of revolution with n real painted stripes (crisp from far away, no texture needed). */
const stripes = (b, x, y, z, prof, n, ca, cb, o = {}) => { const [a0, a1] = o.arc || [0, TAU]; for (let i = 0; i < n; i++) b.lathe(x, y, z, prof, { t: 'plaster', ...o, c: i % 2 ? ca : cb, seg: o.sub || 1, bays: 1, arc: [a0 + ((a1 - a0) * i) / n, a0 + ((a1 - a0) * (i + 1)) / n] }); };
/** Picture sign square standing at z, facing +Z. */
const pic = (b, x, y, z, s, col, row) => b.quad([x - s / 2, y, z], [x + s / 2, y, z], [x + s / 2, y + s, z], [x - s / 2, y + s, z], { t: 'icons', uv: icon(col, row) });

// ------------------------------------------------------------ tents and stalls (white = stripe colour)
function tent(b, nr) {        // round, 8 m wide, 7.4 m high, open to +Z
  const R = 3.8, g = 0.5, a0 = -Math.PI / 2 + g, a1 = TAU - Math.PI / 2 - g;
  stripes(b, 0, 0, 0, [[R, 0], [R - 0.12, 2.9]], 17, 0xffffff, CREAM, { arc: [a0, a1], ao0: 0.6 }); stripes(b, 0, 0, 0, [[R - 0.1, 0], [R - 0.2, 2.9]], 11, 0xffffff, CREAM, { arc: [a1, a0], ao: 0.5 });
  stripes(b, 0, 2.8, 0, [[R + 0.42, -0.42], [R + 0.4, 0], [2.3, 1.25], [1.0, 2.6], [0.12, 4.1]], 20, 0xffffff, CREAM); b.disc(0, 2.78, 0, R + 0.38, { seg: 14, down: true, c: 0xc98e62, ao: 0.6 });
  b.blob(0, 7.0, 0, 0.24, 0.24, 0.24, { c: GOLD, seg: 7, rings: 5 }); b.cyl(0, 7.1, 0, 0.05, 0.05, 1.1, { c: WOOD_D, seg: 4 });
  for (const s of [1, -1]) b.quad(...(s > 0 ? [[0, 7.65, 0.02], [0.9, 7.7, 0.02], [0.9, 8.1, 0.02], [0, 8.2, 0.02]] : [[0.9, 7.7, -0.02], [0, 7.65, -0.02], [0, 8.2, -0.02], [0.9, 8.1, -0.02]]), { c: 0xffffff, sway: 0.5 });
  if (!nr) return;
  for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU, q = (i + 1) / 20 * TAU, r = R + 0.43, m = (a + q) / 2, P = (t, y) => [Math.cos(t) * r, y, -Math.sin(t) * r]; nr.quad(P(a + 0.1, 2.16), P(q - 0.1, 2.16), P(q, 2.4), P(a, 2.4), { c: i % 2 ? 0xffffff : CREAM }); void m; }
  nr.lathe(0, 2.74, 0, [[R + 0.45, 0], [R + 0.49, 0.07], [R + 0.45, 0.14]], { c: GOLD, seg: 20 });
  for (const s of [-1, 1]) { nr.cyl(s * 1.9, 0, 3.3, 0.11, 0.09, 2.75, { c: CREAM, seg: 6 }); nr.tube([[s * 1.9, 2.7, 3.35], [s * 1.5, 1.9, 3.45], [s * 1.85, 1.2, 3.35], [s * 2.0, 0, 3.3]], (t) => 0.3 - t * 0.12, { c: 0xffffff, seg: 6 }); nr.box(s * 1.8, 1.2, 3.42, 0.34, 0.14, 0.3, { c: GOLD }); }
  for (let i = 0; i < 6; i++) { const a = 0.5 + i * 1.05 + (i > 3 ? 0.5 : 0), c = Math.cos(a), s = Math.sin(a); nr.bar([c * 4.1, 2.75, -s * 4.1], [c * 5.0, 0.1, -s * 5.0], 0.04, { c: 0xc7ab78, ends: false, shadow: false }); nr.box(c * 5.0, 0, -s * 5.0, 0.12, 0.3, 0.12, { c: WOOD_D }); }
  nr.box(0, 0, -0.6, 3.2, 0.9, 0.7, { t: 'wood', c: 0xb57c48, bevel: 0.06, no: 'b' }); const cs = [RED, YEL, TEAL, PINK, BLUE]; for (let i = 0; i < 6; i++) { nr.blob(-1.25 + i * 0.5, 1.12, -0.6, 0.2, 0.22, 0.2, { c: cs[i % 5], seg: 6, rings: 4 }); nr.blob(-1.25 + i * 0.5, 1.42, -0.56, 0.14, 0.14, 0.14, { c: cs[i % 5], seg: 6, rings: 4 }); }
}
function booth(b, nr) {       // square game stall 4 x 3.4 m, counter to +Z, pyramid striped roof
  const S = { t: 'stripe', c: 0xffffff, m: 0.8 }, X = 2, Z = 1.7, W = { t: 'wood', c: 0xb57c48 };
  for (const [x, z] of [[-X, -Z], [X, -Z], [X, Z], [-X, Z]]) b.box(x, 0, z, 0.2, 2.7, 0.2, { c: CREAM, no: 'tb' });
  b.box(0, 0, Z - 0.1, 3.9, 1.0, 0.4, { ...S, no: 'b', ao0: 0.7 }); b.box(0, 1, Z - 0.1, 4.2, 0.1, 0.7, W); b.box(0, 0, -Z, 3.8, 2.7, 0.12, { ...S, no: 'tb', ao0: 0.7 }); for (const s of [-1, 1]) b.box(s * X, 0, -0.3, 0.12, 2.7, 2.6, { ...S, no: 'tb', ao0: 0.7 });
  const e = 0.45, A = [[-X - e, 2.6, Z + e], [X + e, 2.6, Z + e], [X + e, 2.6, -Z - e], [-X - e, 2.6, -Z - e]], T = [0, 4.6, 0];
  for (let i = 0; i < 4; i++) { const p = A[i], q = A[(i + 1) % 4], M = (k, y) => [p[0] + (q[0] - p[0]) * k, y, p[2] + (q[2] - p[2]) * k], L = Math.hypot(q[0] - p[0], q[2] - p[2]), n = 8, mid = (k) => { const a = M(k, 0); return [a[0] * 0.42, 3.45, a[2] * 0.42]; };
    for (let j = 0; j < n; j++) { const k0 = j / n, k1 = (j + 1) / n, c = { c: j % 2 ? 0xffffff : CREAM, t: 'plaster' }; b.quad(M(k0, 2.6), M(k1, 2.6), mid(k1), mid(k0), c); b.quad(mid(k0), mid(k1), T, T, { ...c, uv: [0, 0, 0.1, 0.1] }); b.quad(M(k0, 2.24), M(k1, 2.24), M(k1, 2.6), M(k0, 2.6), { ...c, ao: 0.93 }); } void L; }
  b.quad([-X - e, 2.58, -Z - e], [X + e, 2.58, -Z - e], [X + e, 2.58, Z + e], [-X - e, 2.58, Z + e], { c: 0xc98e62, ao: 0.6 }); b.blob(0, 4.7, 0, 0.2, 0.24, 0.2, { c: GOLD, seg: 7, rings: 5 });
  if (!nr) return;
  const cs = [RED, YEL, TEAL, PINK, BLUE, 0x9a6b3f]; nr.box(0, 0, 0, 3.7, 0.08, 3.2, { c: 0x9a774e, no: 'b' });
  for (const y of [1.0, 1.7]) { nr.box(0, y - 0.06, -1.35, 3.5, 0.08, 0.5, W); for (let i = 0; i < 6; i++) { const x = -1.45 + i * 0.58, c = cs[(i + (y > 1.5 ? 2 : 0)) % 6]; nr.blob(x, y + 0.2, -1.35, 0.19, 0.2, 0.17, { c, seg: 6, rings: 4 }); nr.blob(x, y + 0.48, -1.32, 0.14, 0.13, 0.13, { c, seg: 6, rings: 4 }); } }
  for (let i = 0; i < 3; i++) nr.cyl(-1 + i, 1.1, 1.55, 0.16, 0.2, 0.26, { c: cs[i], seg: 7 });
  nr.box(0, 2.66, Z + e + 0.02, 1.4, 1.05, 0.1, { c: GOLD, bevel: 0.04 }); pic(nr, 0, 2.74, Z + e + 0.09, 0.88, 2, 3);
  for (let i = 0; i < 9; i++) bulb(nr, -2.2 + i * 0.55, 2.2, Z + e + 0.04, 0.07);
}
function ticket(b, nr) {
  b.box(0, 0, 0, 2.0, 2.5, 2.0, { t: 'stripe', c: 0xffffff, m: 0.5, bevel: 0.08, no: 'tb', ao0: 0.7 }); b.box(0, 2.45, 0, 2.5, 0.18, 2.5, { c: GOLD, bevel: 0.06 }); stripes(b, 0, 2.63, 0, [[1.5, 0], [0.9, 0.55], [0.25, 0.9], [0.05, 1.5]], 12, 0xffffff, CREAM);
  b.box(0, 1.0, 0.96, 1.3, 1.1, 0.14, { c: 0x4a382c }); b.box(0, 0.92, 1.12, 1.6, 0.1, 0.5, { t: 'wood', c: 0xc9935a }); if (!nr) return;
  for (const s of [-1, 1]) nr.box(s * 0.7, 0.98, 1.02, 0.12, 1.2, 0.14, { c: GOLD }); nr.box(0, 2.12, 1.02, 1.55, 0.14, 0.14, { c: GOLD }); nr.blob(0, 4.15, 0, 0.16, 0.16, 0.16, { c: GOLD, seg: 6, rings: 4 }); nr.box(0, 2.8, 1.12, 1.0, 0.9, 0.1, { c: CREAM, bevel: 0.04 }); pic(nr, 0, 2.86, 1.19, 0.78, 2, 3);
}
function arch(b, nr) {        // entrance, 7 m clear, faces +Z
  for (const s of [-1, 1]) {
    b.box(s * 4.1, 0, 0, 1.5, 0.7, 1.5, { t: 'stone', c: 0xd8cbb0, bevel: 0.1, ao0: 0.7, no: 'b' }); for (let i = 0; i < 6; i++) b.cyl(s * 4.1, 0.7 + i * 0.75, 0, 0.5, 0.5, 0.75, { c: i % 2 ? CREAM : RED, t: 'plaster', seg: 12, cap: '' });
    b.cyl(s * 4.1, 5.2, 0, 0.6, 0.75, 0.3, { c: GOLD, seg: 12 }); b.blob(s * 4.1, 6.05, 0, 0.6, 0.6, 0.6, { c: YEL, seg: 10, rings: 7 });
  }
  const n = 12, P = (i, r) => { const a = Math.PI * (0.06 + (0.88 * i) / n); return [-Math.cos(a) * r, 4.5 + Math.sin(a) * r * 0.5]; };
  for (let i = 0; i < n; i++) { const a = P(i, 3.9), c = P(i + 1, 3.9), d = P(i + 1, 5.1), e = P(i, 5.1), o = { c: i % 2 ? TEAL : 0x57b3a5, t: 'plaster' }, z = 0.28;
    b.quad([a[0], a[1], z], [c[0], c[1], z], [d[0], d[1], z], [e[0], e[1], z], o); b.quad([c[0], c[1], -z], [a[0], a[1], -z], [e[0], e[1], -z], [d[0], d[1], -z], o);
    b.quad([e[0], e[1], z], [d[0], d[1], z], [d[0], d[1], -z], [e[0], e[1], -z], { c: GOLD }); b.quad([a[0], a[1], -z], [c[0], c[1], -z], [c[0], c[1], z], [a[0], a[1], z], { c: GOLD, ao: 0.75 }); }
  b.box(0, 5.9, 0, 3.8, 1.7, 0.8, { c: GOLD, bevel: 0.14 }); b.box(0, 6.04, 0, 3.5, 1.42, 0.88, { c: CREAM, bevel: 0.05 });
  for (const s of [1, -1]) b.at(0, 0, 0, s > 0 ? 0 : Math.PI, () => { pic(b, -1.1, 6.25, 0.46, 1, 0, 0); pic(b, 0, 6.25, 0.46, 1, 2, 3); pic(b, 1.1, 6.25, 0.46, 1, 3, 0); });
  if (nr) for (const z of [0.36, -0.36]) for (let i = 0; i <= n; i++) { const p = P(i, 4.5); if (Math.abs(p[0]) > 2) bulb(nr, p[0], p[1], z, 0.12); }
}
function striker(b, nr) {
  b.box(0, 0, 0, 2.2, 0.35, 2.2, { c: TEAL, bevel: 0.08, no: 'b', t: 'plaster' }); for (let i = 0; i < 6; i++) b.box(0, 0.35 + i * 0.95, -0.4, 1.1 - i * 0.05, 0.95, 0.4, { c: [RED, CREAM, YEL, CREAM, TEAL, CREAM][i], t: 'plaster', no: 'b' + (i < 5 ? 't' : '') });
  b.cyl(0, 6.05, -0.4, 0.5, 0.6, 0.2, { c: GOLD, seg: 10 }); b.blob(0, 6.25, -0.4, 0.46, 0.5, 0.46, { c: GOLD, seg: 10, rings: 5, half: true }); b.cyl(0, 0.35, 0.6, 0.35, 0.3, 0.14, { c: RED, seg: 10 });
  if (nr) { nr.box(0, 0.6, -0.17, 0.16, 5.2, 0.08, { c: 0x4a382c }); nr.box(0, 3.6, -0.1, 0.34, 0.22, 0.14, { c: RED }); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) bulb(nr, s * 0.44, 0.8 + i * 0.78, -0.16, 0.08); nr.bar([0.8, 0.4, 0.8], [0.95, 1.5, 0.1], 0.09, { c: WOOD }); nr.box(0.78, 0.36, 0.86, 0.5, 0.34, 0.34, { c: WOOD_D, bevel: 0.05 }); }
}
function hay(b) { b.box(0, 0, 0, 1.2, 0.6, 0.7, { t: 'thatch', c: 0xe6c368, bevel: 0.1, ao0: 0.65, no: 'b' }); for (const x of [-0.3, 0.3]) b.box(x, -0.01, 0, 0.06, 0.63, 0.73, { c: 0xa87a3c, no: 'b' }); }
function balloons(b) {
  b.cyl(0, 0, 0, 0.22, 0.18, 0.3, { c: RED, seg: 8 }); const cs = [RED, YEL, TEAL, PINK, BLUE, CORAL, CREAM];
  for (let i = 0; i < 7; i++) { const a = i * 2.4, k = i ? 0.55 : 0, x = Math.cos(a) * k, z = Math.sin(a) * k, y = 2.3 + (i % 3) * 0.35 + (i ? 0 : 0.6); b.bar([0, 0.3, 0], [x, y - 0.3, z], 0.018, { c: 0xe9dcc0, ends: false, shadow: false }); b.blob(x, y, z, 0.29, 0.36, 0.29, { c: cs[i], seg: 8, rings: 6, sway: 0.25, ao0: 0.75 }); }
}
export function prefabs(w) {
  const two = (name, fn, solids) => w.prefab(name, { base: (b) => fn(b), near: (b) => fn(SINK, b), solids });
  two('fair_tent', tent, [[-3.7, 0, -2.7, -2.1, 2.9, 2.7], [2.1, 0, -2.7, 3.7, 2.9, 2.7], [-2.1, 0, -3.7, 2.1, 2.9, -2.5], [-3.7, 2.5, -3.7, 3.7, 3.3, 3.7], [-2.3, 3.3, -2.3, 2.3, 4.2, 2.3], [-1.1, 4.2, -1.1, 1.1, 5.7, 1.1]]);
  two('fair_booth', booth, [[-2, 0, 1.3, 2, 1.1, 1.9], [-2, 0, -1.8, 2, 2.6, -1.6], [-2.1, 0, -1.6, -1.9, 2.6, 1], [1.9, 0, -1.6, 2.1, 2.6, 1], [-2.4, 2.3, -2.1, 2.4, 2.9, 2.1], [-1.2, 2.9, -1.1, 1.2, 3.6, 1.1]]);
  two('fair_ticket', ticket, [[-1, 0, -1, 1, 2.45, 1], [-1.2, 2.45, -1.2, 1.2, 3.0, 1.2]]);
  two('fair_arch', arch, [[-4.8, 0, -0.7, -3.4, 0.7, 0.7], [3.4, 0, -0.7, 4.8, 0.7, 0.7], [-4.6, 0.7, -0.5, -3.6, 6.5, 0.5], [3.6, 0.7, -0.5, 4.6, 6.5, 0.5], [-3.6, 5.6, -0.3, -1.9, 6.6, 0.3], [1.9, 5.6, -0.3, 3.6, 6.6, 0.3], [-1.9, 5.9, -0.4, 1.9, 7.6, 0.4]]);
  two('high_striker', striker, [[-1.1, 0, -1.1, 1.1, 0.35, 1.1], [-0.5, 0.35, -0.6, 0.5, 6.6, -0.2]]);
  w.prefab('hay_bale', { near: hay, solids: [[-0.6, 0, -0.35, 0.6, 0.6, 0.35]] }); w.prefab('balloons', { near: balloons });
}

// ------------------------------------------------------------ Ferris wheel (axis along x; its face shows from the east and west)
function hoop(b, R, w, h, seg, x, paint) {      // square ring in the y-z plane
  const P = (i, r, k) => { const a = (i / seg) * TAU; return [x + k, Math.cos(a) * r, Math.sin(a) * r]; }, a = R + h / 2, q = R - h / 2, k = w / 2;
  for (let i = 0; i < seg; i++) { const o = { c: paint(i), t: 'plaster' }, j = i + 1; b.quad(P(i, a, -k), P(j, a, -k), P(j, a, k), P(i, a, k), o); b.quad(P(j, q, -k), P(i, q, -k), P(i, q, k), P(j, q, k), { ...o, ao: 0.85 }); b.quad(P(i, q, k), P(i, a, k), P(j, a, k), P(j, q, k), o); b.quad(P(j, q, -k), P(j, a, -k), P(i, a, -k), P(i, q, -k), o); }
}
function wheelMesh(b) {
  const R = WHEEL.R;
  for (const s of [-1, 1]) {
    hoop(b, R, 0.3, 0.55, 48, s * 1.5, (i) => (Math.floor(i / 2) % 2 ? CREAM : RED)); hoop(b, R * 0.62, 0.22, 0.34, 24, s * 1.5, () => YEL); hoop(b, 2.9, 0.25, 0.4, 16, s * 1.5, () => TEAL);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, c = Math.cos(a), n = Math.sin(a); b.bar([s * 1.45, c * 1, n * 1], [s * 1.5, c * (R - 0.2), n * (R - 0.2)], 0.26, { c: i % 2 ? 0xe9a14a : CREAM, t: 'plaster', ends: false });
      const a2 = a + TAU / 24, c2 = Math.cos(a2), n2 = Math.sin(a2); for (const q of [-1, 1]) b.bar([s * 1.5, Math.cos(a2 + (q * TAU) / 24) * R * 0.62, Math.sin(a2 + (q * TAU) / 24) * R * 0.62], [s * 1.5, c2 * (R - 0.2), n2 * (R - 0.2)], 0.15, { c: CREAM, ends: false });
      bulb(b, s * 1.72, c * R * 0.62, n * R * 0.62, 0.2); }
    for (let i = 0; i < 24; i++) { const a = ((i + 0.5) / 24) * TAU; bulb(b, s * 1.74, Math.cos(a) * R, Math.sin(a) * R, 0.2, i % 2 ? 0xffdf95 : 0xffb9a0); }
    b.push().rotZ(-s * Math.PI / 2); b.cyl(0, 1.45, 0, 1.5, 1.35, 0.4, { c: GOLD, seg: 12, t: 'plaster' }); b.cyl(0, 1.85, 0, 0.9, 0.7, 0.25, { c: RED, seg: 12, t: 'plaster' }); b.pop();
  }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, c = Math.cos(a), n = Math.sin(a); b.bar([-1.5, c * R, n * R], [1.5, c * R, n * R], 0.2, { c: GOLD }); b.bar([-1.5, c * R * 0.62, n * R * 0.62], [1.5, c * R * 0.62, n * R * 0.62], 0.16, { c: CREAM, ends: false }); }
  b.push().rotZ(Math.PI / 2); b.cyl(0, -1.5, 0, 0.8, 0.8, 3, { c: 0x8a97a3, t: 'metal', seg: 10, cap: '' }); b.pop();
}
const cabin = (col, roof) => (b) => {      // hangs from y = 0
  b.lathe(0, -2.55, 0, [[0.45, 0], [0.95, 0.18], [1.08, 0.55], [1.08, 1.0]], { c: col, t: 'plaster', seg: 10, ao0: 0.75 }); b.disc(0, -2.55, 0, 0.45, { down: true, seg: 8, c: col }); b.lathe(0, -2.55, 0, [[1.06, 0.95], [1.16, 1.0], [1.06, 1.06]], { c: CREAM, seg: 10 });
  b.lathe(0, -2.55, 0, [[0.98, 1.02], [0.98, 0.4], [0.1, 0.38]], { c: 0xb88a5c, seg: 10, ao: 0.7 });
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) * Math.PI / 2; b.bar([Math.cos(a) * 1.0, -1.6, Math.sin(a) * 1.0], [Math.cos(a) * 0.95, -0.72, Math.sin(a) * 0.95], 0.09, { c: CREAM, ends: false }); }
  b.lathe(0, -0.8, 0, [[1.22, 0], [1.24, 0.1], [0.75, 0.5], [0.12, 0.72], [0.08, 0.95]], { c: roof, t: 'plaster', seg: 10 }); b.disc(0, -0.79, 0, 1.2, { down: true, seg: 10, c: CREAM, ao: 0.75 });
};
function wheel(w) {
  const { x, y, z, R } = WHEEL, b = w.base(x, z), nr = w.near(x, z), LX = 2.9, S = 8.2;
  for (const s of [-1, 1]) {
    const X = x + s * LX;
    for (const q of [-1, 1]) { b.bar([X + s * 0.9, 0.5, z + q * S], [X, y, z + q * 0.4], 0.95, { h: 0.7, c: CORAL, t: 'plaster', ends: false }); b.box(X + s * 0.9, 0, z + q * S, 2, 0.8, 2, { t: 'stone', c: 0xd8cbb0, bevel: 0.12, ao0: 0.7, no: 'b' }); w.solid(X + s * 0.9 - 1, 0, z + q * S - 1, X + s * 0.9 + 1, 0.8, z + q * S + 1);
      for (let i = 0; i < 12; i++) { const t = (i + 0.5) / 12, Y = 0.5 + (y - 0.5) * t, cz = z + q * (S + (0.4 - S) * t), cx = X + s * 0.9 * (1 - t); w.solid(cx - 0.45, Y - 0.75, cz - 0.6, cx + 0.45, Y + 0.75, cz + 0.6); }
      for (let i = 1; i < 9; i++) { const t = i / 9; bulb(nr, X + s * (0.9 * (1 - t) + 0.52), 0.5 + (y - 0.5) * t, z + q * (S + (0.4 - S) * t), 0.14); } }
    const py = 8.6; b.bar([X + s * 0.5, 5, z - 6.3], [X + s * 0.5, 5, z + 6.3], 0.5, { c: CREAM, t: 'plaster', ends: false }); w.solid(X + s * 0.5 - 0.25, 4.75, z - 6, X + s * 0.5 + 0.25, 5.25, z + 6);
    b.box(X + s * 1.0, py, z, 2.2, 0.3, 9, { t: 'wood', c: 0xb57c48 }); w.solid(X + s * 1 - 1.1, py, z - 4.5, X + s * 1 + 1.1, py + 0.3, z + 4.5);      // maintenance deck on the brace
    for (let i = 0; i <= 4; i++) b.box(X + s * 2.02, py + 0.3, z - 4.35 + i * 2.17, 0.14, 1, 0.14, { c: CREAM, no: 'b' }); b.box(X + s * 2.02, py + 1.25, z, 0.2, 0.14, 8.9, { c: YEL }); w.solid(X + s * 2.02 - 0.1, py + 0.3, z - 4.45, X + s * 2.02 + 0.1, py + 1.39, z + 4.45);
    b.push().move(X, y, z).rotZ(-s * Math.PI / 2); b.cyl(0, -0.45, 0, 1.5, 1.5, 1, { c: CORAL, t: 'plaster', seg: 14 }); b.cyl(0, 0.55, 0, 1.05, 0.85, 0.3, { c: GOLD, t: 'plaster', seg: 12 }); b.blob(0, 0.85, 0, 0.55, 0.3, 0.55, { c: YEL, seg: 10, rings: 5, half: true }); b.pop();
  }
  w.solid(x - 3.8, y - 1.3, z - 1.3, x + 3.8, y + 1.3, z + 1.3, 'hub');
  // boarding deck under the wheel, with steps
  b.box(x, 0, z, 4.2, 0.38, 9, { t: 'wood', c: 0xb57c48, no: 'b', ao0: 0.7 }); w.solid(x - 2.1, 0, z - 4.5, x + 2.1, 0.38, z + 4.5); for (const s of [-1, 1]) { b.box(x + s * 2.3, 0, z, 0.5, 0.2, 5, { t: 'wood', c: 0xc9935a, no: 'b' }); w.solid(x + s * 2.3 - 0.25, 0, z - 2.5, x + s * 2.3 + 0.25, 0.2, z + 2.5); }
  const turn = (t) => t * 0.06;
  w.mover('ferris', wheelMesh, (o, t) => { o.position.set(x, y, z); o.rotation.x = turn(t); });
  w.custom((THREE, group, view) => {
    const M = new THREE.Matrix4(), ms = [[RED, CREAM], [TEAL, YEL], [YEL, RED], [BLUE, CREAM]].map(([c, r]) => { const bb = new b.constructor(); cabin(c, r)(bb); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(bb.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(bb.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(bb.uvs, 2)); g.setAttribute('aCol', new THREE.BufferAttribute(new Uint8Array(bb.col), 4, true)); g.setAttribute('aFx', new THREE.BufferAttribute(new Uint8Array(bb.fx), 4, false)); g.setIndex(bb.idx);
      const m = new THREE.InstancedMesh(g, view.material, 3); m.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y, z), 20); group.add(m); return m; });
    view.onFrame((t) => { for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + turn(t); M.makeRotationX(Math.sin(t * 0.8 + i * 1.7) * 0.035); M.setPosition(x, y + Math.cos(a) * R, z + Math.sin(a) * R); ms[i % 4].setMatrixAt(Math.floor(i / 4), M); } for (const m of ms) m.instanceMatrix.needsUpdate = true; });
  });
}

// ------------------------------------------------------------ carousel
function horse(b, c, m) {
  b.blob(0, 0, 0, 0.27, 0.3, 0.58, { c, seg: 8, rings: 6, ao0: 0.8 }); b.tube([[0, 0.08, 0.38], [0, 0.42, 0.6], [0, 0.72, 0.68]], (t) => 0.21 - t * 0.06, { c, seg: 6 }); b.blob(0, 0.76, 0.86, 0.13, 0.15, 0.29, { c, seg: 7, rings: 5 });
  for (const s of [-1, 1]) { b.box(s * 0.08, 0.88, 0.68, 0.07, 0.16, 0.07, { c }); b.box(s * 0.12, 0.8, 0.84, 0.04, 0.07, 0.07, { c: 0x2c2a2c }); b.tube([[s * 0.15, -0.12, 0.38], [s * 0.16, -0.42, 0.58], [s * 0.16, -0.66, 0.42]], 0.075, { c, seg: 5 }); b.tube([[s * 0.15, -0.12, -0.38], [s * 0.16, -0.44, -0.3], [s * 0.16, -0.68, -0.56]], 0.08, { c, seg: 5 }); }
  b.tube([[0, 0.96, 0.66], [0, 0.72, 0.5], [0, 0.3, 0.3]], 0.1, { c: m, seg: 5 }); b.tube([[0, 0.1, -0.54], [0, 0.0, -0.76], [0, -0.35, -0.8]], (t) => 0.12 - t * 0.07, { c: m, seg: 5 }); b.blob(0, 0.25, -0.02, 0.22, 0.1, 0.27, { c: m, seg: 7, rings: 4 }); b.lathe(0, -0.1, 0.0, [[0.3, 0], [0.31, 0.1]], { c: GOLD, seg: 8, rz: 0.5 });
}
function banana(b) { b.tube([[0, 0.55, -0.85], [0, 0.0, -0.6], [0, -0.22, 0], [0, 0.05, 0.6], [0, 0.6, 0.9]], (t) => 0.1 + Math.sin(t * Math.PI) * 0.24, { c: 0xf0c53f, seg: 7 }); b.box(0, 0.52, 0.86, 0.14, 0.22, 0.14, { c: 0x7a5a2c }); b.blob(0, 0.2, 0, 0.24, 0.1, 0.28, { c: RED, seg: 7, rings: 4 }); }
function parrot(b, c) { b.blob(0, 0.05, 0, 0.32, 0.46, 0.4, { c, seg: 8, rings: 6 }); b.blob(0, 0.6, 0.22, 0.25, 0.26, 0.26, { c, seg: 8, rings: 6 }); b.blob(0, 0.54, 0.5, 0.1, 0.12, 0.16, { c: YEL, seg: 6, rings: 4 }); for (const s of [-1, 1]) { b.blob(s * 0.32, 0.05, -0.1, 0.09, 0.34, 0.36, { c: BLUE, seg: 6, rings: 5 }); b.blob(s * 0.17, 0.66, 0.4, 0.07, 0.07, 0.05, { c: 0x2c2a2c, seg: 5, rings: 3 }); } b.box(0, -0.35, -0.6, 0.26, 0.12, 0.6, { c: BLUE, bevel: 0.04 }); }
function carousel(w) {
  const { x, z, R } = CAR, b = w.base(x, z), nr = w.near(x, z);
  b.cyl(x, 0, z, R + 0.9, R + 0.9, 0.3, { t: 'wood', c: 0xc08a54, seg: 24, ao0: 0.7 }); b.lathe(x, 0.3, z, [[R + 0.3, 0], [R + 0.3, 0.3]], { c: RED, t: 'plaster', seg: 24 }); b.disc(x, 0.56, z, R + 0.3, { c: GOLD, seg: 24 });
  stripes(b, x, 5.4, z, [[R + 0.75, -0.1], [R + 0.85, 0.1], [4.6, 1.35], [2.1, 2.7], [0.9, 4.2], [0.3, 4.9]], 24, RED, CREAM); b.lathe(x, 4.55, z, [[R + 0.5, 0], [R + 0.72, 0.45], [R + 0.62, 0.9]], { c: YEL, t: 'plaster', seg: 24 }); b.lathe(x, 4.55, z, [[R + 0.6, 0.9], [R + 0.5, 0]], { c: CREAM, seg: 24, ao: 0.7 }); b.disc(x, 5.3, z, R + 0.6, { down: true, seg: 24, c: 0xd9b98c, ao: 0.7 });
  b.lathe(x, 10.2, z, [[0.36, 0], [0.5, 0.3], [0.2, 0.6], [0.42, 0.95], [0.08, 1.5], [0.03, 2.1]], { c: GOLD, seg: 10 }); b.lathe(x, 0.6, z, [[1.7, 0], [1.7, 4.8]], { c: CREAM, t: 'plaster', seg: 12, flat: true });
  for (let i = 0; i < 24; i++) { const a = ((i + 0.5) / 24) * TAU, c = Math.cos(a), s = Math.sin(a), k = R + 0.74; nr.push().move(x + c * k, 4.6, z - s * k).rotY(a + Math.PI / 2); nr.blob(0, -0.1, 0, 0.82, 0.42, 0.07, { c: i % 2 ? TEAL : CORAL, seg: 8, rings: 5, t: 'plaster' }); if (i % 3 === 0) nr.blob(0, 0.36, 0.06, 0.4, 0.32, 0.05, { c: 0xbfe0e6, glow: 0.25, seg: 8, rings: 5 }); bulb(nr, 0.95, 0.75, 0.06, 0.12); nr.pop(); }
  w.solid(x - 7.2, 0, z - 4.6, x + 7.2, 0.58, z + 4.6); w.solid(x - 4.6, 0, z - 7.2, x + 4.6, 0.58, z + 7.2); w.solid(x - 1.6, 0.58, z - 1.6, x + 1.6, 5.3, z + 1.6); w.solid(x - 7.2, 4.6, z - 4.6, x + 7.2, 5.7, z + 4.6); w.solid(x - 4.6, 4.6, z - 7.2, x + 4.6, 5.7, z + 7.2); w.solid(x - 4.6, 5.7, z - 4.6, x + 4.6, 6.6, z + 4.6); w.solid(x - 2.5, 6.6, z - 2.5, x + 2.5, 8, z + 2.5); w.solid(x - 1, 8, z - 1, x + 1, 10.2, z + 1);
  w.mover('carousel', (m) => {
    m.disc(0, 0.62, 0, R + 0.1, { r0: 1.7, seg: 24, t: 'wood', c: 0xd2a064 });
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, k = i % 2 ? 4.1 : 6, px = Math.cos(a) * k, pz = -Math.sin(a) * k, y = 1.75 + Math.sin(i * 2.1) * 0.25; m.cyl(px, 0.62, pz, 0.055, 0.055, 4.7, { c: GOLD, seg: 5, cap: '' }); m.at(px, y, pz, a + Math.PI, () => { if (i % 6 === 2) banana(m); else if (i % 6 === 5) parrot(m, i === 5 ? RED : 0x5aa64e); else horse(m, [CREAM, 0xb9824d, 0xe9d2ae, BLUE, 0xd9a0a8, CREAM][(i * 5) % 6], [RED, TEAL, CORAL][i % 3]); }); }
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU; m.push().rotY(a).move(1.82, 0, 0).rotY(Math.PI / 2); m.box(0, 1.1, 0, 1.15, 3.6, 0.14, { c: GOLD, no: 'bn', bevel: 0.05 }); m.quad([-0.42, 1.4, 0.09], [0.42, 1.4, 0.09], [0.42, 4.3, 0.09], [-0.42, 4.3, 0.09], { c: i % 2 ? 0xbfe0e6 : CORAL, t: 'plaster', glow: i % 2 ? 0.3 : 0 }); m.pop(); }
  }, (o, t) => { o.position.set(x, 0, z); o.rotation.y = t * 0.3; }, 260);
}

// ------------------------------------------------------------ swing ride, teacups
function swing(w) {
  const { x, z } = SWING, b = w.base(x, z);
  b.cyl(x, 0, z, 3.4, 3.1, 0.35, { c: 0x6f5aa0, t: 'plaster', seg: 18, ao0: 0.7 }); b.cyl(x, 0.35, z, 2.0, 1.6, 0.6, { c: YEL, t: 'plaster', seg: 14 }); b.lathe(x, 0.95, z, [[1.3, 0], [0.85, 1.0], [0.8, 6.5], [1.25, 7.4]], { c: PINK, t: 'plaster', seg: 12 });
  for (const y of [2.4, 4.4, 6.4]) b.lathe(x, y, z, [[0.9, 0], [1.02, 0.12], [1.02, 0.34], [0.9, 0.46]], { c: GOLD, seg: 12 });
  w.solid(x - 2.3, 0, z - 2.3, x + 2.3, 0.35, z + 2.3); w.solid(x - 1.2, 0.35, z - 1.2, x + 1.2, 0.95, z + 1.2); w.solid(x - 0.75, 0.95, z - 0.75, x + 0.75, 8.3, z + 0.75); w.solid(x - 3, 8.3, z - 3, x + 3, 9.5, z + 3);
  w.mover('swingride', (m) => {
    stripes(m, 0, 8.3, 0, [[4.2, 0], [4.4, 0.25], [4.3, 0.8], [3.0, 1.2], [1.2, 2.0], [0.3, 3.0]], 24, TEAL, CREAM); m.lathe(0, 8.3, 0, [[1.1, -0.4], [4.2, 0]].reverse(), { c: CREAM, seg: 18, ao: 0.75 }); m.blob(0, 11.5, 0, 0.35, 0.4, 0.35, { c: GOLD, seg: 8, rings: 5 });
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, c = Math.cos(a), s = -Math.sin(a), A = [c * 4, 8.35, s * 4], k = 6.4, y = 3.1; bulb(m, c * 4.45, 8.65, s * 4.45, 0.14);
      for (const q of [-0.28, 0.28]) m.bar([A[0] - s * q, A[1], A[2] + c * q], [c * k - s * q, y + 0.75, s * k + c * q], 0.045, { c: 0xd9cdb4, ends: false }); m.push().move(c * k, y, s * k).rotY(a + Math.PI).rotX(0); m.box(0, 0, 0, 0.66, 0.12, 0.55, { c: [RED, YEL, BLUE][i % 3], bevel: 0.04 }); m.box(0, 0.1, -0.25, 0.66, 0.62, 0.1, { c: [RED, YEL, BLUE][i % 3], bevel: 0.04 }); m.box(0, 0.36, 0.27, 0.62, 0.08, 0.08, { c: CREAM }); m.pop(); }
  }, (o, t) => { o.position.set(x, 0, z); o.rotation.y = t * 0.45; }, 300);
}
function cups(w) {
  const { x, z } = CUPS, b = w.base(x, z); b.cyl(x, 0, z, 5.2, 5.0, 0.32, { c: 0x57b3a5, t: 'plaster', seg: 24, ao0: 0.7 }); w.solid(x - 4.8, 0, z - 3, x + 4.8, 0.32, z + 3); w.solid(x - 3, 0, z - 4.8, x + 3, 0.32, z + 4.8); w.solid(x - 0.8, 0.32, z - 0.8, x + 0.8, 2.6, z + 0.8);
  w.mover('teacups', (m) => {
    m.disc(0, 0.37, 0, 4.7, { c: CREAM, seg: 24, t: 'plaster' }); m.disc(0, 0.4, 0, 4.3, { r0: 3.9, seg: 24, c: CORAL });
    m.lathe(0, 0.38, 0, [[0.7, 0], [1.1, 0.5], [1.05, 1.1], [0.6, 1.55], [0.7, 1.65], [0.3, 1.95], [0.12, 2.0], [0.18, 2.2], [0.02, 2.35]], { c: PINK, t: 'plaster', seg: 12 }); m.tube([[0.95, 0.95, 0], [1.4, 1.2, 0], [1.6, 1.8, 0]], (t) => 0.2 - t * 0.09, { c: PINK, seg: 6 }); m.tube([[-0.95, 1.6, 0], [-1.5, 1.6, 0], [-1.5, 0.9, 0], [-1.0, 0.8, 0]], 0.09, { c: GOLD, seg: 5 });
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU, c = [RED, YEL, BLUE, 0x7fb56a, CORAL][i]; m.push().move(Math.cos(a) * 3.2, 0.4, Math.sin(a) * 3.2).rotY(i * 1.9); m.lathe(0, 0, 0, [[0.5, 0], [1.12, 0.1], [1.15, 0.16]], { c: CREAM, seg: 12 }); m.lathe(0, 0.1, 0, [[0.5, 0], [0.82, 0.3], [0.95, 0.95]], { c, t: 'plaster', seg: 12 }); m.lathe(0, 0.1, 0, [[0.9, 0.95], [0.78, 0.35], [0.1, 0.34]], { c: CREAM, seg: 12, ao: 0.75 }); m.disc(0, 1.06, 0, 0.97, { r0: 0.88, seg: 12, c: GOLD }); m.tube([[0.88, 0.85, 0], [1.3, 0.8, 0], [1.2, 0.4, 0], [0.8, 0.38, 0]], 0.075, { c, seg: 5 }); m.cyl(0, 0.44, 0, 0.12, 0.3, 0.5, { c: GOLD, seg: 8 }); m.pop(); }
  }, (o, t) => { o.position.set(x, 0, z); o.rotation.y = -t * 0.35; }, 170);
}

export function build(w) {
  const r = w.L.rng(707), sand = { t: 'sand', c: 0xe6cb96 }, pave = { t: 'cobble', c: 0xe6d3ad };
  // ---- ground: a wavy sandy fairground inside grass rims, paved rings round the rides
  const C = curve([[-319.5, 0], [-319, -14], [-311, -25.6], [-292, -26.2], [-270, -24.6], [-248, -26.2], [-229, -24.8], [-221, -14], [-220.4, 0], [-221, 13], [-230, 24.6], [-248, 25.8], [-270, 24.2], [-292, 26.2], [-311, 25], [-318.6, 14]], 96), O = offset(C, 0, 1);
  w.base(-270, 0).poly(O, 0, sand); for (const l of lawns(w, O, RECT, [2, 2.2, 2, 2.2], -263, -263, sand)) edgeStones(w, l, r, { step: 1.6, cols: [0xd9c49c, 0xcab48a, 0xe2d0aa] });
  const ringAt = (x, z, r0, r1, y = 0.03) => { w.base(x, z).disc(x, y, z, r1, { ...pave, r0, seg: 28 }); edgeStones(w, Array.from({ length: 41 }, (_, i) => [x + Math.cos((i / 40) * TAU) * r1, z + Math.sin((i / 40) * TAU) * r1]), r, { step: 1.5, h: 0.07 }); };
  ringAt(CAR.x, CAR.z, CAR.R + 0.5, CAR.R + 4); ringAt(SWING.x, SWING.z, 3, 4.6); ringAt(CUPS.x, CUPS.z, 4.8, 6.3);
  { const b = w.base(-235, 0); for (const [x0, x1] of [[-251.6, -217], [-324, -275]]) { b.quad([x0, 0.03, 1.8], [x1, 0.03, 1.8], [x1, 0.03, -1.8], [x0, 0.03, -1.8], { ...pave, uv: [x0 / 3, -0.6, x1 / 3, 0.6] }); } }
  for (const z of [-29.3, 29.3]) { hedge(w, -323.5, -266.5, z, r); hedge(w, -259.5, -216.5, z, r); }
  wheel(w); carousel(w); swing(w); cups(w);
  // ---- arches, tents, stalls
  w.put('fair_arch', -218.2, 0, 0, Math.PI / 2); w.put('fair_arch', -321.8, 0, 0, -Math.PI / 2);
  for (const [x, z, a, c, s] of [[-281.5, -19.5, 0.15, RED, 1], [-252, -19.8, -0.2, TEAL, 0.95], [-241.5, 18.6, Math.PI + 0.2, RED, 1], [-311, 18.5, Math.PI - 0.5, YEL, 1]]) w.put('fair_tent', x, 0, z, a, s, { tint: c });
  for (const [x, z, a, c] of [[-229.5, 18.5, Math.PI - 0.35, TEAL], [-254.5, 19.5, Math.PI, YEL], [-269.5, -19.8, 0, CORAL], [-226, 7.6, Math.PI + 0.1, YEL], [-316, -20, 0.9, RED], [-241.2, -22.8, 0.1, TEAL]]) w.put('fair_booth', x, 0, z, a, 1, { tint: c });
  w.put('snack_stand', -240, 0, 8.4, Math.PI, 1, { tint: RED }); w.put('snack_stand', -300, 0, 5.8 + 3.2, Math.PI, 1, { tint: YEL }); w.put('snack_stand', -276, 0, 21, Math.PI, 1, { tint: BLUE });
  w.put('fair_ticket', -224.5, 0, -6, Math.PI / 2, 1, { tint: RED }); w.put('fair_ticket', -294, 0, -5, Math.PI / 2, 1, { tint: TEAL }); w.put('high_striker', -286, 0, -9.5, Math.PI / 2);
  // ---- poles with flags and lights
  const P = [[-226, 4], [-226, -10], [-245, 6], [-245, -9], [-275.5, 8], [-275.5, -8.5], [-250, 12.5], [-315, 5]].map(([x, z]) => { const b = w.base(x, z); b.cyl(x, 0, z, 0.15, 0.1, 6, { t: 'wood', c: CREAM, seg: 6, ao0: 0.7 }); b.blob(x, 6.1, z, 0.2, 0.2, 0.2, { c: GOLD, seg: 6, rings: 4 }); w.solid(x - 0.13, 0, z - 0.13, x + 0.13, 6.2, z + 0.13, 'pole'); return [x, 5.9, z]; });
  const A = (i, j, o) => bunting(w, P[i], P[j], o), roofs = (i, z) => bunting(w, P[i], [CAR.x + (P[i][0] > CAR.x ? 7.6 : -7.6), 5.5, z], { bulbs: true, gap: 1 });
  A(0, 1); A(2, 3); A(4, 5); A(0, 2, { bulbs: true, gap: 1.1 }); A(1, 3, { bulbs: true, gap: 1.1 }); roofs(2, 4); roofs(3, 0); roofs(4, 4); roofs(5, 0); bunting(w, P[2], P[6]); bunting(w, P[0], [-218.2, 5.6, 4.2]); bunting(w, P[1], [-218.2, 5.6, -4.2]); bunting(w, P[7], [-321.8, 5.6, 4.2]);
  // ---- dressing
  for (const [x, z, a] of [[-231, -7.4, 0.3], [-232.4, -7.6, 0.2], [-246.5, -13, 1.2], [-290, 8.8, 0], [-317, -9, 1.5], [-317, -10.6, 1.5], [-234.5, 13, 2]]) w.put('hay_bale', x, 0, z, a); w.put('hay_bale', -231.7, 0.6, -7.5, 0.5);
  for (const [x, z] of [[-222.5, 4.6], [-247.5, 13.6], [-291, -0.5], [-274, -14.5]]) w.put('balloons', x, 0, z, r() * 6);
  for (const [x, z] of [[-230, 2.8], [-239, -3], [-251.5, -9.5], [-251.5, 13.4], [-276, 14], [-279, -5], [-312, 3], [-316.5, -16], [-222.4, -12]]) w.put('lamp_park', x, 0, z, 0);
  for (const [x, z, a] of [[-235, 3.2, Math.PI], [-247.6, -5.6, -Math.PI / 2], [-279, 4, Math.PI / 2], [-308, 3.2, Math.PI], [-227, -14.5, -Math.PI / 2], [-262, 15.4, Math.PI]]) w.put('bench', x, 0, z, a);
  for (const [x, z] of [[-237.5, 9.6], [-243, -6], [-278, 17.8], [-302.6, 9]]) w.put('trash', x, 0, z, 0); w.put('cafe_table', -236.5, 0, 6.3, 0); w.put('cafe_table', -297, 0, 6.3, 0.5); w.put('crate_stack', -242.6, 0, 9.4, 0.3, 0.8); w.put('barrel', -272.9, 0, 21, 0, 0.9);
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) * (TAU / 8); w.put('planter', CAR.x + Math.cos(a) * 11.6, 0, CAR.z + Math.sin(a) * 11.6, -a + Math.PI / 2, 0.9); }
  for (const [n, x, z, s] of [['tree_a', -322, -24.5, 0.9], ['tree_b', -302, -27.6, 0.75], ['tree_a', -271, -27, 0.75], ['tree_b', -239, -27.4, 0.75], ['tree_a', -218.8, -23.5, 0.9], ['tree_b', -218.8, 23, 0.9], ['tree_a', -246, 27.6, 0.72], ['tree_b', -272, 27, 0.75], ['tree_a', -300, 27.4, 0.78], ['tree_b', -322, 24, 0.9], ['palm', -219, 9.5, 0.8], ['palm', -219, -9.8, 0.8], ['palm', -321.5, 9.5, 0.8], ['palm', -321.5, -10, 0.8]]) w.put(n, x, 0, z, r() * 6, s);
  for (let i = 0; i < 22; i++) { const x = -322 + r() * 104, s = r() < 0.5 ? -1 : 1; if (Math.abs(x + 263) < 4.5) continue; w.put(r() < 0.5 ? 'bush_flower' : 'bush', x, 0, s * (27.6 + r() * 0.4), r() * 6, 0.55 + r() * 0.3); }
}
