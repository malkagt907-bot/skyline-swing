// The big round meadow of the lobby (168 m wide): ground and paths, swing canyon over a pool (north), climbing walls (south-east), great trees, portals from the start to the tree.
// The rest: outside.js valley and sky, mall.js, play.js playground and learning trail. S(x0,y0,z0,x1,y1,z1, throwsShade) = solid box.
import { LOBBY, BIG, SMALL, POOLS, AREAS, MALL } from './plan.js';
import { leaf, GREENS } from './hall.js';
import { deck, rail, plank, lantern } from './things.js';
import { ring } from './portal.js';
const TAU = Math.PI * 2, R = LOBBY.rx;
const HONEY = 0xe0a865, BARK = 0xa9754a, ROPE = 0xecd3a0, RED = 0xd9583f, TEAL = 0x2f9d98, SUNNY = 0xf0b63c, CREAM = 0xf6e7c6, ROCK = [0xb9ab93, 0xa89a84, 0xc6b89f], PAINT = [RED, SUNNY, TEAL, 0xf07a45, 0x8a6bc4];
const mix = (a, b, t) => { const f = (s) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t); return (f(16) << 16) | (f(8) << 8) | f(0); };

export function ground(b, S) {
  const st = 2, tone = (x, z) => { const d = Math.hypot(x, z), v = 0.5 + 0.5 * Math.sin(x * 0.21 + 1.3 * Math.sin(z * 0.13)) * Math.cos(z * 0.17); return mix(mix(0x86b44e, 0xa9c95f, v), 0x5f9444, Math.max(0, (d - R + 9) / 9) * 0.6); };
  const o = (x, z) => ({ t: 'grass', c: tone(x, z) }), n = Math.ceil(R / st), clip = (x, z) => { const d = Math.hypot(x, z), k = d > R + 0.5 ? (R + 0.5) / d : 1; return [x * k, -0.05, z * k]; };
  for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) {
    const x = i * st, z = j * st, q = [[x, z + st], [x + st, z + st], [x + st, z], [x, z]], near = Math.min(...q.map(([a, c]) => Math.hypot(a, c))), far = Math.max(...q.map(([a, c]) => Math.hypot(a, c))); if (near >= R || far < 15.4) continue;
    if (POOLS.some((p) => x >= p.x0 && x < p.x1 && z >= p.z0 && z < p.z1) || Math.hypot(x + 1 - MALL.x, z + 1 - MALL.z) < MALL.r - 2) continue; const v = q.map(([a, c]) => { const p = clip(a, c); return b.vert(p, [0, 1, 0], p[0] / 3, -p[2] / 3, o(a, c)); }); b.tri(v[0], v[1], v[2]).tri(v[0], v[2], v[3]);
  }
  // wooden round floor under the tree: rings of boards
  for (let k = 0; k < 11; k++) { const r0 = k * 1.45, r1 = r0 + 1.45, m = Math.max(16, Math.round((TAU * r1) / 2.4)); for (let i = 0; i < m; i++) { const a = (i / m) * TAU, c = ((i + 1) / m) * TAU, P = (r, t) => [Math.cos(t) * r, 0, -Math.sin(t) * r], col = [HONEY, 0xd59c5b, 0xe8b473, 0xcf9455, 0xdda463][(i * 3 + k * 2) % 5], O = { t: 'lobby_plank', c: col }, v = [[r0, a, 0, 0], [r1, a, 0, 0.2], [r1, c, 1, 0.2], [r0, c, 1, 0]].map(([r, t, u, w]) => b.vert(P(r, t), [0, 1, 0], u * 1.1 + i * 0.37, w + (i % 5) / 5, O)); b.tri(v[0], v[1], v[2]).tri(v[0], v[2], v[3]); } }
  b.tube(Array.from({ length: 56 }, (_, i) => { const a = (i / 56) * TAU; return [Math.cos(a) * 16, 0, Math.sin(a) * 16]; }), 0.14, { seg: 6, closed: true, t: 'bark', c: 0x9a673f });
  // paved way: start square, avenue of the portals, round the tree to the canyon and to both sides
  const pave = (x0, z0, x1, z1, y = 0.0) => { const nx = Math.max(1, Math.round(Math.abs(x1 - x0) / 2.2)), nz = Math.max(1, Math.round(Math.abs(z1 - z0) / 2.2)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = x0 + ((x1 - x0) * i) / nx, c = x0 + ((x1 - x0) * (i + 1)) / nx, d = z0 + ((z1 - z0) * j) / nz, e = z0 + ((z1 - z0) * (j + 1)) / nz; const v = [[a, e], [c, e], [c, d], [a, d]].map(([p, q]) => b.vert([p, y, q], [0, 1, 0], p / 2, -q / 2, { t: 'cobble', c: 0xe6d8bb })); b.tri(v[0], v[1], v[2]).tri(v[0], v[2], v[3]); } };
  pave(-4.4, 15.6, 4.4, 33, 0.0); b.disc(0, 0.012, 39, 7, { seg: 48, t: 'cobble', c: 0xe6d8bb }); b.disc(0, 0.03, 39, 3.4, { seg: 48, t: 'lobby_rug', uv: [0, 0, 1, 1] });
  pave(15.6, -3.3, 36, 3.3); b.disc(28, 0.02, MALL.z, 7, { seg: 40, t: 'cobble', c: 0xf0dfbb }); pave(-24, -2, -15.6, 2.4); pave(-2.2, -34, 2.2, -15.6); pave(6.4, 41.8, 25, 46.2); pave(-16, 41.8, -6.4, 46.2);
  // solid: everything but the pool
  const e = R + 3, [p, q] = POOLS, F = (x0, z0, x1, z1) => S(x0, -2.5, z0, x1, 0, z1); F(-e, -e, e, p.z0); F(-e, p.z0, p.x0, p.z1); F(p.x1, p.z0, e, p.z1); F(-e, p.z1, e, q.z0); F(-e, q.z0, q.x0, q.z1); F(q.x1, q.z0, e, q.z1); F(-e, q.z1, e, e);
}
function pool(b, S, { x0, x1, z0, z1 }) {
  const D = -1.35, m = Math.round((x1 - x0) / 4); S(x0 - 1, -2.6, z0 - 1, x1 + 1, D, z1 + 1);
  for (let i = 0; i < m; i++) { const a = x0 + ((x1 - x0) * i) / m, c = x0 + ((x1 - x0) * (i + 1)) / m; for (let j = 0; j < 3; j++) { const d = z0 + ((z1 - z0) * j) / 3, e = z0 + ((z1 - z0) * (j + 1)) / 3; b.quad([a, D, e], [c, D, e], [c, D, d], [a, D, d], { t: 'sand', c: 0x8fd6cf }); } b.quad([a, D, z0], [c, D, z0], [c, 0, z0], [a, 0, z0], { t: 'stone', c: 0xbfe0d8 }); b.quad([c, D, z1], [a, D, z1], [a, 0, z1], [c, 0, z1], { t: 'stone', c: 0xbfe0d8 }); }
  b.quad([x0, D, z1], [x0, D, z0], [x0, 0, z0], [x0, 0, z1], { t: 'stone', c: 0xbfe0d8 }); b.quad([x1, D, z0], [x1, D, z1], [x1, 0, z1], [x1, 0, z0], { t: 'stone', c: 0xbfe0d8 });
  // steps to walk out on both long sides, a rim of round stones
  for (const s of [-1, 1]) for (const [h, w] of [[-0.45, 0.8], [-0.9, 1.6]]) { const Z = s < 0 ? z0 : z1, a = Math.min(Z, Z - s * w), e = Math.max(Z, Z - s * w); b.box(0, D, (a + e) / 2, x1 - x0, h - D, w, { t: 'stone', c: 0xc4ddd2, no: 'b' }); S(x0, D, a, x1, h, e); }
  for (const [ax, az, bx, bz] of [[x0, z0, x1, z0], [x0, z1, x1, z1], [x0, z0, x0, z1], [x1, z0, x1, z1]]) { const l = Math.hypot(bx - ax, bz - az), k = Math.round(l / 1.7); for (let i = 0; i < k; i++) { const u = (i + 0.5) / k; b.box(ax + (bx - ax) * u, -0.16, az + (bz - az) * u, bx === ax ? 0.8 : l / k - 0.06, 0.24, bx === ax ? l / k - 0.06 : 0.8, { t: 'stone', c: ROCK[i % 3], bevel: 0.07, no: 'b' }); } }
}
/** Gate with a name board over the way into an area. */
function gate(b, S, a) { b.at(a.x, 0, a.z, a.ry, (q) => { for (const s of [-1, 1]) { q.lathe(s * 3.1, 0, 0, [[0.5, 0], [0.3, 0.5], [0.26, 4.4]], { seg: 10, t: 'bark', c: BARK, ao0: 0.6 }); q.blob(s * 3.1, 4.6, 0, 0.9, 0.7, 0.9, { seg: 9, rings: 5, t: 'leaf', m: 2, c: GREENS[1], lump: 0.3, seed: a.x + s, ao0: 0.5 }); } q.tube([[-3.4, 4.35, 0], [0, 4.55, 0], [3.4, 4.35, 0]], 0.2, { seg: 8, t: 'bark', c: 0xb98052 }); q.box(0, 2.95, 0.05, 5.0, 1.25, 0.12, { t: 'lobby_plank', c: 0xc98f50, bevel: 0.04 }); for (const s of [-1, 1]) q.tube([[s * 1.9, 4.2, 0.05], [s * 1.9, 4.5, 0]], 0.04, { seg: 4, t: 'rope', c: ROPE }); }); const c = Math.cos(a.ry), s = Math.sin(a.ry); for (const k of [-3.1, 3.1]) S(a.x + c * k - 0.3, 0, a.z - s * k - 0.3, a.x + c * k + 0.3, 4.4, a.z - s * k + 0.3); }
/** Square practice tower with a leaf roof: painted walls with wooden bands, something to web, climb and land on. */
function tower(b, S, x, z, w, h, c) {
  b.box(x, 0, z, w + 0.5, 1.3, w + 0.5, { t: 'stone', c: ROCK[1], bevel: 0.12, ao0: 0.6 }); b.box(x, 1.3, z, w, h - 1.3, w, { t: 'plaster', c, bevel: 0.15, no: 'bt', ao0: 0.8 }); S(x - w / 2 - 0.25, 0, z - w / 2 - 0.25, x + w / 2 + 0.25, 1.3, z + w / 2 + 0.25); S(x - w / 2, 0, z - w / 2, x + w / 2, h, z + w / 2, true);
  for (let y = 5; y < h - 1.5; y += 4.6) { b.box(x, y, z, w + 0.36, 0.32, w + 0.36, { t: 'lobby_plank', c: 0x9a673f, bevel: 0.05 }); S(x - w / 2 - 0.18, y, z - w / 2 - 0.18, x + w / 2 + 0.18, y + 0.32, z + w / 2 + 0.18); }
  for (const s of [-1, 1]) for (const u of [-1, 1]) b.box(x + s * (w / 2 - 0.08), 1.3, z + u * (w / 2 - 0.08), 0.36, h - 1.3, 0.36, { t: 'bark', c: 0xa06d44, no: 'bt' });
  for (let y = 7.2; y < h - 2; y += 4.6) for (let f = 0; f < 4; f++) b.at(x, y, z, f * Math.PI / 2, (q) => { q.push().move(0, 0, w / 2 + 0.03).rotX(Math.PI / 2); q.cyl(0, 0, 0, 0.72, 0.72, 0.07, { cap: 't', seg: 10, t: 'bark', c: 0x7d5133 }); q.cyl(0, 0.03, 0, 0.56, 0.56, 0.07, { cap: 't', seg: 10, t: 'plain', c: 0x3f7f96 }); q.pop(); q.box(0, -0.03, w / 2 + 0.12, 1.1, 0.07, 0.05, { t: 'bark', c: 0x7d5133 }); q.box(0, -0.55, w / 2 + 0.12, 0.07, 1.1, 0.05, { t: 'bark', c: 0x7d5133 }); });
  b.box(x, h - 0.05, z, w + 1.2, 0.4, w + 1.2, { t: 'lobby_plank', c: HONEY, bevel: 0.08 }); S(x - w / 2 - 0.6, h - 0.05, z - w / 2 - 0.6, x + w / 2 + 0.6, h + 0.35, z + w / 2 + 0.6, true); for (const [u, v, r] of [[-0.3, -0.3, 0.9], [0.32, 0.25, 0.7]]) b.blob(x + u * w, h + 0.7, z + v * w, r, r * 0.8, r, { seg: 8, rings: 5, t: 'leaf', m: 2, c: GREENS[Math.round(h) % 4], lump: 0.3, seed: x + u, ao0: 0.5 });
}
/** The swing canyon: two rows of towers left and right of the pool, logs across it to hang webs on, rings to fly through, a high start deck at each end. */
function canyon(b, S) {
  const XS = [-28, -14, 14, 28], C = [0xf2cf9a, 0xe59a72, 0xbfd9cf, 0xf0dcae, 0xd98a6f, 0xa9cfd6, 0xf3c36b, 0xcfe0b4];
  XS.forEach((x, i) => { const n = Math.abs(x) > 20; tower(b, S, x, n ? -18.4 : -19.2, 5, 17 + 3 * (i % 2), C[i]); tower(b, S, x, n ? -41 : -45.4 + 1, 5, 20 + 2.4 * ((i + 1) % 2), C[i + 4]); }); tower(b, S, 0, -45.6, 5.4, 25, 0xf6e2b8);
  // logs high over the water
  for (const [x, y] of [[-28, 15.4], [-14, 16.6], [0, 18], [14, 16.6], [28, 15.4]]) { const z0 = x ? -20 : -17, z1 = -43; if (!x) { for (const s of [-1, 1]) { b.tube([[s * 6, 0, -18.6], [s * 3.2, 9, -18.2], [0, 18.4, -17.8]], (u) => 0.55 - 0.15 * u, { seg: 9, t: 'bark', c: BARK }); for (let k = 0; k < 9; k++) { const u = (k + 0.5) / 9; S(s * 6 * (1 - u) - 0.55, u * 18.4 - 1.05, -18.9, s * 6 * (1 - u) + 0.55, u * 18.4 + 1.05, -17.6); } } } b.tube([0, 0.33, 0.66, 1].map((u) => [x, y + 0.5 * Math.sin(u * Math.PI), z0 + (z1 - z0) * u]), 0.48, { seg: 10, t: 'bark', c: 0xb98052 }); S(x - 0.45, y - 0.4, z1, x + 0.45, y + 0.85, z0, true); for (const u of [0.2, 0.4, 0.6, 0.8]) { const z = z0 + (z1 - z0) * u; b.tube([[x - 0.52, y + 0.3, z], [x, y + 0.98, z], [x + 0.52, y + 0.3, z], [x, y - 0.12, z]], 0.07, { seg: 4, closed: true, t: 'rope', c: ROPE }); for (let k = 1; k < 4; k++) leaf(b, x + 0.3 * (k % 2 ? 1 : -1), y - 0.3 * k, z, k % 2 ? -0.6 : 3.7, 0.5, GREENS[k]); } }
  // balconies on the inner towers to land on, bunting between the logs
  for (const [x, z, y, c] of [[-14, -22.9, 8.6, RED], [14, -22.9, 8.6, TEAL], [-14, -40.7, 11, SUNNY], [14, -40.7, 11, 0x8a6bc4], [0, -41.7, 9.4, 0xf07a45], [-28, -37.3, 9, TEAL], [28, -37.3, 9, RED]]) { const s = z > -30 ? -1 : 1; b.box(x, y - 0.25, z, 3.6, 0.25, 2.6, { t: 'plain', c, bevel: 0.06 }); b.box(x, y, z, 2.6, 0.02, 1.7, { t: 'plain', c: CREAM, no: 'b' }); S(x - 1.8, y - 0.25, z - 1.3, x + 1.8, y + 0.02, z + 1.3, true); for (const u of [-1.4, 1.4]) b.tube([[x + u, y - 0.2, z - s * 0.6 + s * 1.5], [x + u, y - 1.5, z - s * 1.3]], 0.08, { seg: 5, t: 'bark', c: BARK }); }
  for (const [x0, x1, y] of [[-28, -14, 15.6], [-14, 0, 17], [0, 14, 17], [14, 28, 15.6]]) for (const Z of [-24, -33]) { const P = (u) => [x0 + (x1 - x0) * u, y - 1.3 * Math.sin(u * Math.PI), Z]; b.tube([0, 0.25, 0.5, 0.75, 1].map(P), 0.03, { seg: 3, t: 'rope', c: ROPE }); for (let i = 0; i < 11; i++) { const [a, h] = P((i + 0.5) / 11), o = { t: 'plain', c: PAINT[i % 5], sway: 0.08 }; for (const s of [-1, 1]) { const v = [[a - 0.32 * s, h, Z], [a, h - 0.75, Z], [a + 0.32 * s, h, Z]].map((p) => b.vert(p, [0, 0, s], 0, 0, o)); b.tri(v[0], v[1], v[2]); } } }
  // start decks at both ends with stairs
  for (const s of [-1, 1]) { const X = s * 40.5, Y = 7.5, x0 = X - 3, x1 = X + 3; deck(b, S, x0, -32, x1, -24, Y, [[x0 + 0.3, -31.7], [x1 - 0.3, -31.7], [x0 + 0.3, -24.3], [x1 - 0.3, -24.3], [X, -28]]); rail(b, S, [[X + s * 2.9, Y, -31.8], [X + s * 2.9, Y, -28], [X + s * 2.9, Y, -24.2]]); rail(b, S, [[X - 2.8, Y, -31.8], [X, Y, -31.8], [X + 2.8, Y, -31.8]]);
    const n = 15; for (let i = 0; i < n; i++) { const h = Y * ((i + 1) / (n + 1)), z = -10.2 - i * 0.92; b.box(X, h - 0.14, z, 2.6, 0.14, 0.86, { t: 'lobby_plank', c: [HONEY, 0xd29a58][i % 2], bevel: 0.03 }); S(X - 1.3, h - 0.14, z - 0.46, X + 1.3, h, z + 0.46); } for (const k of [-1, 1]) b.tube([[X + k * 1.25, 0.05, -9.4], [X + k * 1.25, Y / 2 - 0.15, -16.8], [X + k * 1.25, Y - 0.2, -24]], 0.17, { seg: 7, t: 'bark', c: BARK }); for (const z of [-15, -20]) for (const k of [-1, 1]) { const h = Y * ((-9.6 - z) / 14.4) - 0.2; b.cyl(X + k * 1.25, 0, z, 0.16, 0.14, h, { seg: 7, t: 'bark', c: BARK }); } }
}
/** East: a long rock wall with coloured holds, two walls close together, free-standing slabs. */
function climbing(b, S) {
  // the big wall, looking west, with ledges you can really stand on
  const X = 43, Z0 = 2, Z1 = 26, n = 8, d = (Z1 - Z0) / n; for (let i = 0; i < n; i++) { const z = Z0 + (i + 0.5) * d, h = [8, 10.5, 12, 13.5, 12.5, 11, 9, 6.5][i], w = 3 + (i % 3) * 0.5; b.box(X + 1.5 - w / 2 + 0.5, 0, z, w, h, d + 0.02, { t: 'rock', c: ROCK[i % 3], bevel: 0.3, ao0: 0.65, no: 'b' }); S(X + 2 - w, 0, z - d / 2, X + 2, h, z + d / 2, true); b.blob(X + 1, h + 0.15, z, 1.3, 0.7, 1.5, { seg: 8, rings: 5, t: 'leaf', m: 2, c: GREENS[i % 4], lump: 0.3, seed: i, ao0: 0.5 }); }
  const front = (z) => { const i = Math.max(0, Math.min(n - 1, Math.floor((z - Z0) / d))); return X + 2 - (3 + (i % 3) * 0.5); };
  for (const [a, k] of [[4.6, 0], [12, 1], [19.4, 2]]) for (let i = 0; i < 10; i++) { const y = 0.85 + i * 0.95, z = a + (i % 2 ? 0.75 : -0.75) + 0.25 * Math.sin(i * 2.3), x = front(z), lim = [8, 10.5, 12, 13.5, 12.5, 11, 9, 6.5][Math.floor((z - Z0) / d)]; if (y > lim - 0.3) break; b.box(x - 0.28, y - 0.24, z, 0.62, 0.24, 1.25, { t: 'plain', c: PAINT[k], bevel: 0.09 }); S(x - 0.6, y - 0.24, z - 0.62, x + 0.1, y, z + 0.62); }
  // small round holds between them, for the hands
  for (let i = 0; i < 46; i++) { const z = Z0 + 0.8 + ((i * 7.31) % (Z1 - Z0 - 1.6)), y = 0.9 + ((i * 3.77) % 6.4), x = front(z); b.blob(x - 0.06, y, z, 0.17, 0.14, 0.2, { seg: 6, rings: 4, c: PAINT[i % 5] }); S(x - 0.2, y - 0.12, z - 0.17, x, y + 0.12, z + 0.17); }
  // two walls close together: climb between them
  for (const [x, c] of [[29.6, 0xe59a72], [32.4, 0xbfd9cf]]) { b.box(x, 0, 17, 0.9, 9, 9, { t: 'brick', c, bevel: 0.1, ao0: 0.7, no: 'b' }); S(x - 0.45, 0, 12.5, x + 0.45, 9, 21.5, true); b.box(x, 9, 17, 1.2, 0.3, 9.3, { t: 'lobby_plank', c: HONEY, bevel: 0.05 }); S(x - 0.6, 9, 12.35, x + 0.6, 9.3, 21.65); }
  deck(b, S, 30.2, 20.4, 31.8, 21.4, 7.4); 
  // slabs, one higher than the other: jump from wall to wall
  [[25, 27, 4.4, 5], [31, 31, 4.4, 6.5], [36.5, 27.6, 4, 4.4]].forEach(([x, z, w, h], i) => { b.box(x, 0, z, w, h, 0.9, { t: 'plaster', c: PAINT[i], bevel: 0.12, ao0: 0.7, no: 'b' }); b.box(x, h, z, w + 0.3, 0.25, 1.2, { t: 'lobby_plank', c: HONEY, bevel: 0.05 }); S(x - w / 2, 0, z - 0.45, x + w / 2, h, z + 0.45, true); S(x - w / 2 - 0.15, h, z - 0.6, x + w / 2 + 0.15, h + 0.25, z + 0.6); });
}
/** The portals: carved stone rings on steps, each with its name. */
export function gates(b, S, lamps) {
  for (const p of [BIG, ...SMALL]) { const big = p === BIG, r = p.r; b.at(p.x, 0, p.z, p.ry, (q) => { ring(q, r, true, big ? 40 : 30, p.c); if (big) q.disc(0, 0.016, 1.6, 3.2, { seg: 40, t: 'lobby_rug', uv: [0, 0, 1, 1] }); plank(q, 0, 2 * r + 1.35, 0.12, big ? 3.2 : 2.5, big ? 0.8 : 0.62, false); });
    const s = Math.sin(p.ry), c = Math.cos(p.ry), e = r + 0.4; for (const u of [-1, 1]) { const x = p.x + c * u * e, z = p.z - s * u * e; S(x - 0.3, 0, z - 0.3, x + 0.3, 2 * r + 0.2, z + 0.3); } S(p.x - 0.6, 2 * r + 0.15, p.z - 0.4, p.x + 0.6, 2 * r + 0.75, p.z + 0.4);
    lamps.push([p.x + s * 1.2, r + 1, p.z + c * 1.2, 0.5]); }
  for (const s of [-1, 1]) for (const z of [31.4, 25.4, 19.4]) { const x = s * 5.4; b.lathe(x, 0, z, [[0.22, 0], [0.1, 0.35], [0.08, 2.9]], { seg: 8, t: 'bark', c: BARK }); b.tube([[x, 2.85, z], [x - s * 0.3, 3.15, z], [x - s * 0.7, 3.05, z]], 0.05, { seg: 5, t: 'bark', c: BARK }); lantern(b, lamps, x - s * 0.7, 2.5, z, 3.05, 1); S(x - 0.1, 0, z - 0.1, x + 0.1, 3, z + 0.1); b.blob(x + s * 0.2, 0.3, z, 0.8, 0.5, 0.8, { seg: 8, rings: 4, t: 'leaf', m: 2, c: GREENS[(z | 0) % 4], lump: 0.3, seed: z + s, ao0: 0.5 }); }
}
/** Runs fn with everything moved by x, z. */
const moved = (b, S, x, z, fn) => { b.push().move(x, 0, z); fn(b, (x0, y0, z0, x1, y1, z1, s) => S(x0 + x, y0, z0 + z, x1 + x, y1, z1 + z, s)); b.pop(); };
export function swingArea(b, S) { pool(b, S, POOLS[0]); moved(b, S, 0, -12, canyon); }
export function climbArea(b, S) { moved(b, S, 2, 32, climbing); }
export function pond(b, S) { pool(b, S, POOLS[1]); }
export function boards(b, S) { for (const a of AREAS) gate(b, S, a); }
/** Four great trees in the corners with thick branches: to climb, to web to. */
export function grove(b, S) {
  [[-52, -52, 1], [52, -50, 2], [-14, -72, 3], [18, -73, 4]].forEach(([x, z, n]) => {
    b.lathe(x, 0, z, [[2.5, 0], [1.6, 1.4], [1.25, 5], [1.1, 14], [0.7, 21]], { seg: 14, t: 'bark', c: 0xa06d44, m: 2.6, ao0: 0.6 }); S(x - 1.05, 0, z - 1.05, x + 1.05, 20, z + 1.05, true);
    for (let i = 0; i < 7; i++) { const a = i * 2.4 + n, y = 4 + i * 2.1, l = 7.2 - i * 0.45, c = Math.cos(a), s = Math.sin(a), at = (u) => [x + c * l * u, y + 1.5 * u * u + 0.4 * u, z + s * l * u]; b.tube([0, 0.35, 0.7, 1].map(at), (u) => 0.5 - 0.27 * u, { seg: 8, t: 'bark', c: BARK }); for (let k = 0; k < 12; k++) { const p = at((k + 1) / 12.5), r = 0.4 - 0.014 * k; S(p[0] - r, p[1] - r, p[2] - r, p[0] + r, p[1] + r, p[2] + r); } const [ex, ey, ez] = at(1); b.blob(ex, ey + 0.6, ez, 2.7, 1.6, 2.7, { seg: 9, rings: 6, t: 'leaf', m: 2.6, c: GREENS[(i + n) % 4], lump: 0.3, seed: i + n * 7, ao0: 0.5 }); }
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + n, r = i ? 3 : 0; b.blob(x + Math.cos(a) * r, 21 + (i ? 0 : 1.8), z + Math.sin(a) * r, 3.7, 2.5, 3.7, { seg: 9, rings: 6, t: 'leaf', m: 2.6, c: GREENS[(i + n) % 4], lump: 0.28, seed: i + n, ao0: 0.5 }); }
  });
}
