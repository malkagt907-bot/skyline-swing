// What lies round the lobby: a real valley, no painted picture. Hedge and fence at the edge, hills with trees, mountains, sky, clouds.
// Everything is one piece of ground from your feet to the mountains, so there is no gap to look into. PURE.
import { LOBBY } from './plan.js';
import { GREENS } from './hall.js';
const TAU = Math.PI * 2, R = LOBBY.rx, HAZE = 0xc4e2ee;
export const mix = (a, b, t) => { const f = (s) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * Math.max(0, Math.min(1, t))); return (f(16) << 16) | (f(8) << 8) | f(0); };
const soft = (t) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
/** Height of the land outside at angle a, d metres behind the edge. */
export function hill(a, d) {
  const near = 7 + 2.5 * Math.sin(a * 5 + 1) + 1.5 * Math.sin(a * 9), roll = 12 + 7 * Math.sin(a * 3 + 0.6) + 5 * Math.sin(a * 7 + 2), peak = 58 + 26 * Math.sin(a * 4 + 1.2) + 20 * Math.sin(a * 9 + 0.4) + 12 * Math.sin(a * 17 + 2.1);
  return -0.1 + near * soft((d - 2) / 24) + roll * soft((d - 24) / 70) * (1 - 0.5 * soft((d - 110) / 60)) + peak * soft((d - 150) / 110) * (1 - 0.35 * soft((d - 280) / 80)) + 3 * Math.sin(a * 23 + d * 0.05) * soft((d - 60) / 60);
}
const at = (a, d) => { const r = R + d; return [Math.cos(a) * r, hill(a, d), -Math.sin(a) * r]; };
function land(b) {
  const D = [-1.4, 1.5, 5, 10, 17, 26, 38, 54, 75, 100, 130, 160, 190, 222, 256, 300, 360], N = 108, row = (d, high) => Array.from({ length: N + 1 }, (_, i) => {
    const a = (i / N) * TAU, p = at(a, d), u = at(a, d + 1.5), v = at(a + 0.02, d), e = [u[0] - p[0], u[1] - p[1], u[2] - p[2]], f = [v[0] - p[0], v[1] - p[1], v[2] - p[2]], n = [f[2] * e[1] - f[1] * e[2], f[0] * e[2] - f[2] * e[0], f[1] * e[0] - f[0] * e[1]], s = n[1] < 0 ? -1 : 1;
    const g = mix(0x79a848, 0xa6c85c, 0.5 + 0.5 * Math.sin(a * 11 + d * 0.09)), rock = mix(g, mix(0x86a08a, 0xffffff, (p[1] - 66) / 26), (d - 165) / 40), far = soft((d - 30) / 260);
    const m = high ? 160 : 3; return b.vert(p, n.map((q) => q * s), p[0] / m, -p[2] / m, { t: high ? 'plain' : 'grass', c: mix(rock, HAZE, far * 0.62), glow: far * 0.55, shadow: false });
  });
  // from 160 m on bare mountains: own points, because a point has only one tile
  for (const [list, high] of [[D.filter((d) => d <= 160), false], [D.filter((d) => d >= 160), true]]) { const V = list.map((d) => row(d, high)); for (let j = 0; j + 1 < V.length; j++) for (let i = 0; i < N; i++) b.tri(V[j][i], V[j + 1][i], V[j + 1][i + 1]).tri(V[j][i], V[j + 1][i + 1], V[j][i + 1]); }
}
/** near: 0 far .. 1 close by. */
function tree(b, x, y, z, s, kind, i, far) {
  const c = mix(GREENS[i % 4], HAZE, far * 0.6), o = { t: 'leaf', m: 2.6, c, glow: far * 0.5, ao0: 0.5, seed: i }, w = { t: 'bark', c: mix(0x9c6a42, HAZE, far * 0.6), glow: far * 0.5, seg: 6 }, seg = far > 0.12 ? 6 : 8, rings = far > 0.12 ? 4 : 5;
  if (kind) { b.lathe(x, y - 1, z, [[0.4 * s, 0], [0.26 * s, 3 * s]], w); for (const [h, r, t] of [[1.8, 2.5, 3.4], [3.9, 2.0, 3.0], [5.9, 1.4, 2.8]]) b.lathe(x, y + h * s, z, [[r * s, 0], [r * 0.45 * s, t * 0.55 * s], [0.01, t * s]], { ...o, seg }); return; }
  b.lathe(x, y - 1, z, [[0.55 * s, 0], [0.34 * s, 2.2 * s], [0.3 * s, 5 * s]], w); b.blob(x, y + 5.6 * s, z, 2.9 * s, 2.3 * s, 2.9 * s, { ...o, seg, rings, lump: 0.28 });
  if (far < 0.05) for (const q of [0.4, 2.8]) b.blob(x + Math.cos(q + i) * 1.9 * s, y + (4.4 + 0.5 * Math.sin(q * 3 + i)) * s, z + Math.sin(q + i) * 1.9 * s, 1.8 * s, 1.4 * s, 1.8 * s, { ...o, seg: seg - 2, rings: 4, lump: 0.28, seed: i + q, c: mix(GREENS[(i + 1) % 4], HAZE, far * 0.6) });
}
function forest(b) {
  for (let i = 0; i < 230; i++) { const u = i / 230, d = 7 + 150 * u * u + 3 * Math.sin(i * 5.1), a = i * 2.39996 + 0.2 * Math.sin(i * 1.7), [x, y, z] = at(a, d); tree(b, x, y, z, (d < 40 ? 1.5 : 1.9) + 0.5 * Math.sin(i * 3.3), i % 3 === 0 || (d > 70 && i % 2), i, soft((d - 25) / 230)); }
}
function sky(b) {
  // the dome starts far below the horizon: wherever you look, there is sky behind the mountains
  const L = [[1, -160, HAZE], [1, 20, HAZE], [0.99, 80, 0xa5d8f1], [0.95, 160, 0x7cc4ee], [0.82, 290, 0x57aee8], [0.6, 420, 0x409de0], [0.3, 520, 0x3591d8], [0.001, 550, 0x318cd4]], q = 640, V = L.map(([k, y, c]) => Array.from({ length: 49 }, (_, i) => { const a = (i / 48) * TAU; return b.vert([Math.cos(a) * q * k, y, -Math.sin(a) * q * k], [0, -1, 0], 0, 0, { t: 'plain', c, glow: 1 }); }));
  for (let j = 0; j + 1 < V.length; j++) for (let i = 0; i < 48; i++) b.tri(V[j][i], V[j + 1][i + 1], V[j + 1][i]).tri(V[j][i], V[j][i + 1], V[j + 1][i + 1]);
  for (let i = 0; i < 12; i++) { const a = i * 2.4 + 0.3, r = 330 + 60 * Math.sin(i * 3), y = 190 + 60 * Math.sin(i * 1.9), s = 17 + 6 * Math.sin(i * 2.3), x = Math.cos(a) * r, z = Math.sin(a) * r, t = [-Math.sin(a), Math.cos(a)]; for (const [u, h, k] of [[-1.9, -0.15, 0.7], [-0.9, 0.12, 1], [0.2, 0.35, 1.2], [1.2, 0.05, 0.95], [2.1, -0.18, 0.6]]) b.blob(x + t[0] * u * s, y + h * s, z + t[1] * u * s, s * k, s * k * 0.62, s * k, { seg: 9, rings: 5, t: 'plain', m: 90, c: 0xffffff, glow: 0.72, lump: 0.1, seed: i + u }); }
}
/** Sun in the picture: a warm disc where the light comes from. */
function sun(b) { const d = [0.46, 0.74, 0.58], l = Math.hypot(...d) / 500; b.blob(d[0] / l, d[1] / l, d[2] / l, 24, 24, 24, { seg: 16, rings: 10, t: 'plain', c: 0xfff3c4, glow: 1 }); }
/** Edge of the play area: bushes, round stones and a low log fence; behind them the hill goes up at once. */
function edge(b) {
  const n = 94; for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, r = R - 0.6 + 0.7 * Math.sin(i * 2.1), x = Math.cos(a) * r, z = -Math.sin(a) * r, k = 1 + 0.25 * Math.sin(i * 4.7);
    if (i % 6 === 2) for (const [u, s] of [[0, 1.5], [1.7, 1.0]]) b.blob(x + Math.sin(a) * u, 0.35 * s, z + Math.cos(a) * u, 1.3 * s, 0.95 * s, 1.1 * s, { seg: 8, rings: 5, t: 'rock', c: [0xb9ab93, 0xa89a84, 0xc6b89f][i % 3], lump: 0.18, seed: i + u, ao0: 0.55 });
    else { b.blob(x, 0.85 * k, z, 3.3, 1.75 * k, 2.4, { seg: 8, rings: 5, t: 'leaf', m: 2, c: GREENS[i % 4], lump: 0.26, seed: i, ao0: 0.45 }); if (i % 3 === 0) for (let q = 0; q < 4; q++) { const e = R - 2.9 + 0.2 * q, t = a + (q - 1.5) * 0.012; b.blob(Math.cos(t) * e, 1.0 + (q % 2) * 0.4, -Math.sin(t) * e, 0.2, 0.18, 0.2, { seg: 5, rings: 3, t: 'plain', c: [0xffc83d, 0xff7f6b, 0xffffff, 0xf29ad0][(i + q) % 4] }); } }
  }
}
export function outside(b, S, air) {
  land(b); forest(b); sky(b); sun(b); edge(b);
  // solid: the edge in steps up to the sky. "air" = you cannot see it: hands and body stop there, webs should fly through (tag lobby_air)
  const q = 2; for (let z = 0; z < R; z += q) { const h = (R - 2.2) * Math.sqrt(Math.max(0, 1 - (z / R) ** 2)); for (const s of [-1, 1]) { S(h, -1, s * z, R + 4, 1.6, s * (z + q)); S(-R - 4, -1, s * z, -h, 1.6, s * (z + q)); air(h, 1.6, s * z, R + 4, LOBBY.top + 2, s * (z + q)); air(-R - 4, 1.6, s * z, -h, LOBBY.top + 2, s * (z + q)); } }
  for (let x = 0; x < R; x += q) { const h = (R - 2.2) * Math.sqrt(Math.max(0, 1 - (x / R) ** 2)); for (const s of [-1, 1]) { S(s * x, -1, h, s * (x + q), 1.6, R + 4); S(s * x, -1, -R - 4, s * (x + q), 1.6, -h); air(s * x, 1.6, h, s * (x + q), LOBBY.top + 2, R + 4); air(s * x, 1.6, -R - 4, s * (x + q), LOBBY.top + 2, -h); } }
  air(-R - 4, LOBBY.top, -R - 4, R + 4, LOBBY.top + 2, R + 4);
}
