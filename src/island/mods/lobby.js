// The lobby: a monkey tree-house clubhouse around (0, 900). Local coordinates x, v (z = 900 + v); light is baked into the colours.
import { Builder } from '../kit.js';
import * as L from '../layout.js';
import { CX, CZ, HW, HD, TABLE, MIRROR, BUTTONS, PORTAL, TREE, LEDGE, PIT, LAMPS, occ } from './lobby/plan.js';
import * as P from './lobby/parts.js';
import { bake, floor, walls, ribs, roof, outside } from './lobby/shell.js';
import { course, tree, portal } from './lobby/course.js';
const { WOOD, DARK, LIGHT, CORAL, OCHRE, TEAL, CREAM, BANANA, GOLD, SKYB } = P;
/** Places the game needs (world metres). */
export const LOBBY = { spawn: { x: 0, y: 0, z: CZ + 21 }, portal: { x: PORTAL.x, y: PORTAL.y, z: CZ + PORTAL.v, r: PORTAL.r }, mirror: { x: 0, ...MIRROR, z: CZ + MIRROR.v }, table: { ...TABLE, z: CZ + TABLE.v }, buttons: BUTTONS.map((b) => ({ ...b, z: CZ + b.v })), bounds: { x0: -HW, x1: HW, z0: CZ - HD, z1: CZ + HD }, ledge: LEDGE, pit: PIT };

function mapTable(b, solid) {
  const { x, v, w, d, y } = TABLE, s = 0.0078;
  b.box(x, 0, v, w - 1.2, y - 0.12, d - 1.2, { t: 'wood', c: DARK, no: 'bt', ao0: 0.5 }); b.box(x, y - 0.14, v, w, 0.14, d, { t: 'wood', c: LIGHT, bevel: 0.05 });
  for (const q of [-1, 1]) { b.box(x, y, v + q * (d / 2 - 0.1), w, 0.1, 0.2, { t: 'wood', c: WOOD, bevel: 0.03, no: 'b' }); b.box(x + q * (w / 2 - 0.1), y, v, 0.2, 0.1, d - 0.4, { t: 'wood', c: WOOD, bevel: 0.03, no: 'b' }); }
  solid(x - w / 2, 0, v - d / 2, x + w / 2, y + 0.1, v + d / 2, 'table');
  b.box(x, y + 0.005, v, w - 0.4, 0.02, d - 0.4, { c: 0x2a9fb8, no: 'b' });
  const ring = (o, y0, y1, c, t) => { const pts = L.outline(o, 26).map((p) => Array.isArray(p) ? [p[0] * s, p[1] * s] : [p.x * s, p.z * s]); b.at(x, y, v, 0, () => b.prism(pts, y0, y1, { c, t: t || 'plain', smooth: true })); };
  ring(50, 0.025, 0.035, 0x66c7c9); ring(40, 0.035, 0.06, 0xecd29a); ring(0, 0.06, 0.085, 0x6d7078);
  const bx = (X, Z, W, D, h, c, y0 = 0.085) => b.box(x + X * s, y + y0, v + Z * s, W * s, h * s, D * s, { c, no: 'b' });
  bx(0, 0, 820, 60, 2, 0x6fae4a); bx(-110, 0, 70, 34, 3, 0x2aa7bd);
  for (const l of L.LOTS) bx(l.x, l.z, l.w, l.d, l.h, l.paint);
  const A = L.ANCHOR, T = [A.giantTower.x, A.giantTower.z]; for (const [q, h0, h] of [[60, 0, 60], [44, 60, 50], [28, 110, 45], [14, 155, 30]]) b.box(x + T[0] * s, y + 0.085 + h0 * s, v + T[1] * s, q * s, h * s, q * s, { c: h0 > 150 ? GOLD : 0xe2d3ae, no: 'b' });
  b.lathe(x + A.stadium.x * s, y + 0.085, v + A.stadium.z * s, [[0.3, 0], [0.33, 0.11], [0.2, 0.03]], { c: CORAL, seg: 14 }); b.disc(x + A.stadium.x * s, y + 0.115, v + A.stadium.z * s, 0.2, { c: 0x58a845, seg: 14 });
  b.push().move(x + A.fair.x * s, y + 0.23, v).rotX(Math.PI / 2); b.lathe(0, -0.015, 0, [[0.13, 0], [0.13, 0.03], [0.1, 0.03], [0.1, 0]], { c: CORAL, seg: 14 }); b.pop();
  bx(A.airfield.x, A.airfield.z, 190, 80, 3, 0x9aa0a0, 0.03); bx(A.lighthouse.x, A.lighthouse.z, 9, 9, 34, 0xe8e0d0); for (const X of A.docks.xs) bx(X, -200, 8, 80, 3, WOOD, 0.04); bx(A.cliffs ? 478 : 478, 0, 44, 110, 16, 0x8d8a7e);
  for (const [X, Z, h, c] of [[L.SPAWN.x, L.SPAWN.z, 60, 0xd2382f], [T[0], T[1], 225, BANANA]]) { const a = x + X * s, e = v + Z * s; b.cyl(a, y + 0.1, e, 0.012, 0.012, h * s + 0.3, { c: CREAM, seg: 5 }); b.blob(a, y + 0.42 + h * s, e, 0.07, 0.07, 0.07, { c, seg: 10, rings: 7, glow: 0.35 }); }
}
function extras(b, solid, r, w) {
  // welcome mat + rug
  b.box(0, 0, 21, 3.4, 0.03, 2.2, { c: CORAL, t: 'thatch', no: 'b' }); b.box(0, 0.03, 21, 2.9, 0.012, 1.7, { c: OCHRE, t: 'thatch', no: 'b' }); b.at(0, 0.044, 21, 0, () => { b.rotX(-Math.PI / 2); for (const s of [-1, 1]) P.hand(b, s * 0.55, -0.1, 0.9, s, -0.01, 0.012, { c: CREAM }); });
  for (const [R, y, c] of [[4.2, 0.02, TEAL], [3.7, 0.034, CREAM], [3.2, 0.048, CORAL], [2, 0.062, OCHRE]]) b.disc(0, y, 3, R, { c, t: 'thatch', seg: 28 });
  P.cushion(b, 2.4, 0.05, 4.4, 0.75, 0.5, TEAL, 2); P.cushion(b, -2.2, 0.05, 5, 0.7, 0.5, CORAL, 3); P.cushion(b, 2.7, 0.05, 1.4, 0.65, 0.45, SKYB, 4); for (const [X, V] of [[2.4, 4.4], [-2.2, 5], [2.7, 1.4]]) solid(X - 0.6, 0, V - 0.6, X + 0.6, 0.48, V + 0.6);
  b.cyl(0, 0.06, 3, 0.75, 0.7, 0.42, { t: 'bark', c: 0x86603f, seg: 12 }); b.disc(0, 0.485, 3, 0.7, { c: 0xd9ab74, t: 'wood', seg: 12 }); P.bunch(b, 0, 0.5, 3, 0.9); solid(-0.7, 0, 2.3, 0.7, 0.5, 3.7);
  // mirror: frame with a calm blue swirl, the game puts the real mirror in it
  { const V = MIRROR.v, X = -9, W = MIRROR.w, H = MIRROR.h; b.at(X, 0, V + 3, Math.PI * 0.93, () => { b.box(0, 0, 0, W + 1, 0.12, 1.3, { t: 'wood', c: DARK, bevel: 0.04, no: 'b' }); b.box(0, 0.4, 0, W, H - 0.5, 0.06, { c: 0x9fd0e0, glow: 0.5 }); for (const s of [-1, 1]) { P.log(b, [s * (W / 2 + 0.1), 0.1, 0], [s * (W / 2 + 0.1), H + 0.25, 0], 0.17); P.wrap(b, [s * (W / 2 + 0.1), 1.4, 0], [0, 1, 0], 0.175, 0.3); } P.log(b, [-W / 2 - 0.5, H, 0], [W / 2 + 0.5, H, 0], 0.18); P.log(b, [-W / 2 - 0.2, 0.32, 0], [W / 2 + 0.2, 0.32, 0], 0.14); }); solid(X - W / 2 - 0.4, 0, V + 2.5, X + W / 2 + 0.4, H + 0.2, V + 3.5, 'mirror'); LOBBY.mirror.x = X; LOBBY.mirror.z = CZ + V + 3; }
  // settings buttons
  BUTTONS.forEach(({ x, y, v, r: R, id }, i) => {
    P.log(b, [x - 0.1, 0, v], [x - 0.1, y - 0.06, v], 0.3, { c: 0x8d6642 }); b.lathe(x - 0.1, y - 0.06, v, [[R + 0.12, 0], [R + 0.12, 0.07], [R + 0.04, 0.1]], { c: 0x7f8c99, t: 'metal', seg: 16 }); b.lathe(x - 0.1, y + 0.02, v, [[R, 0], [R, 0.1], [R * 0.85, 0.16], [0.001, 0.18]], { c: [CORAL, OCHRE, TEAL][i], seg: 16, glow: 0.12 }); solid(x - 0.5, 0, v - 0.4, x + 0.3, y + 0.15, v + 0.4, 'button');
    b.at(x - 1.15, 0, v, Math.PI / 2, () => { P.board(b, 1.35, 1.1, 1.75, { paint: 0xd7e6d2 }); const c = { c: 0x3f4d5c }, z = [0.065, 0.1];
      if (id === 'sound') { P.plate(b, [[-0.35, 1.65], [-0.18, 1.65], [0.05, 1.45], [0.05, 2.05], [-0.18, 1.85], [-0.35, 1.85]], ...z, c); for (const k of [0.18, 0.3]) P.plate(b, P.ring2(0.02, 1.75, k, k + 0.06, -0.8, 0.8, 6), ...z, c); }
      else if (id === 'vibration') { P.plate(b, [[-0.14, 1.45], [0.14, 1.45], [0.14, 2.05], [-0.14, 2.05]], ...z, c); for (const s of [-1, 1]) for (const k of [0.25, 0.38]) P.plate(b, [[s * k - 0.03, 1.6 - k * 0.2], [s * k + 0.03, 1.6 - k * 0.2], [s * k + 0.03, 1.9 + k * 0.2], [s * k - 0.03, 1.9 + k * 0.2]], ...z, c); }
      else { P.plate(b, P.circ(0, 1.75, 0.2, 14), ...z, { c: OCHRE }); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, C = Math.cos(a), N = Math.sin(a); P.plate(b, [[C * 0.26 + N * 0.03, 1.75 + N * 0.26 - C * 0.03], [C * 0.4 + N * 0.03, 1.75 + N * 0.4 - C * 0.03], [C * 0.4 - N * 0.03, 1.75 + N * 0.4 + C * 0.03], [C * 0.26 - N * 0.03, 1.75 + N * 0.26 + C * 0.03]], ...z, { c: OCHRE }); } } });
  });
  // snack bar (north-east of the door), banana pile, crates, barrels, plants
  b.box(-15, 0, 23.4, 6, 0.86, 1.1, { t: 'wood', c: 0xa8774a, no: 'b', bevel: 0.05, ao0: 0.6 }); b.box(-15, 0.86, 23.4, 6.4, 0.1, 1.5, { t: 'wood', c: LIGHT, bevel: 0.04 }); solid(-18.2, 0, 22.65, -11.8, 0.96, 24.15);
  for (let i = 0; i < 6; i++) { const X = -17.4 + i * 0.95; if (i % 3 === 0) P.bunch(b, X, 0.97, 23.4, 0.6); else { b.lathe(X, 0.96, 23.4, [[0.11, 0], [0.16, 0.3], [0.17, 0.34]], { c: [OCHRE, CORAL, TEAL][i % 3], seg: 9 }); b.disc(X, 1.27, 23.4, 0.15, { c: 0xf6d27a, seg: 9 }); b.bar([X, 1.2, 23.4], [X + 0.1, 1.55, 23.4], 0.03, { c: CREAM }); } }
  for (const s of [-1, 1]) P.log(b, [-15 + s * 3, 0, 24], [-15 + s * 3, 2.9, 24], 0.12); for (let i = 0; i < 8; i++) b.quad([-18.2 + i * 0.8, 2.35, 22.6], [-17.4 + i * 0.8, 2.35, 22.6], [-17.4 + i * 0.8, 3, 24.3], [-18.2 + i * 0.8, 3, 24.3], { c: i % 2 ? CREAM : CORAL, t: 'thatch' });
  for (let i = 0; i < 14; i++) { const a = r() * 6.28, R = r() * 0.9; P.banana(b, 7.5 + Math.cos(a) * R, 0.1 + (1 - R) * 0.4, 23.6 + Math.sin(a) * R, a, 1.3, r() * 0.6); }
  for (const [X, V, s, a, y] of [[18.6, 24.6, 1.1, 0.2, 0], [17.2, 25.4, 0.9, 0.6, 0], [18.5, 24.7, 0.8, 0.9, 1.1], [-19.6, -24, 1.1, 0.1, 0], [-18.2, -25.2, 0.9, 0.5, 0], [-19.4, -24.2, 0.75, 0.7, 1.1]]) { P.crate(b, X, y, V, s, a); solid(X - s / 2, y, V - s / 2, X + s / 2, y + s, V + s / 2); }
  for (const [X, V, s] of [[-20, 20, 1.5], [20, 20.6, 1.5], [-20, 3.8, 1.2], [5.6, -25.6, 1.5], [-6, -25.6, 1.5], [20, 4.6, 1.2], [5.5, 25.8, 1.3], [-5.5, 25.8, 1.3]]) { P.pot(b, X, V, 0.5 * s * 0.8, 0.6, [CORAL, TEAL, OCHRE][Math.abs(X | 0) % 3]); P.plant(b, X, 0.55, V, s, r, 10); solid(X - 0.45, 0, V - 0.45, X + 0.45, 0.6, V + 0.45); }
  // hammocks between the ribs, drums
  for (const V of [-8, 8]) { const X = -20.4; for (let i = 0; i < 8; i++) { const t0 = i / 8, t1 = (i + 1) / 8, f = (t) => 1.7 - Math.sin(t * Math.PI) * 0.9, z0 = V - 3.2 + t0 * 6.4, z1 = V - 3.2 + t1 * 6.4, c = i % 2 ? TEAL : CREAM; if (Math.abs(V) > 7 && V > 0) continue; for (const s of [1, -1]) b.quad(...(s > 0 ? [[X - 0.5, f(t0), z0], [X - 0.5, f(t1), z1], [X + 0.5, f(t1), z1], [X + 0.5, f(t0), z0]] : [[X + 0.5, f(t0), z0], [X + 0.5, f(t1), z1], [X - 0.5, f(t1), z1], [X - 0.5, f(t0), z0]]), { c, t: 'thatch' }); } }
  [[9.2, -24.6, 0.6, 0.8, CORAL], [10.6, -25.3, 0.45, 1.05, TEAL], [8, -25.6, 0.4, 0.6, OCHRE]].forEach(([X, V, R, H, c]) => { b.lathe(X, 0, V, [[R * 0.7, 0], [R, H * 0.5], [R * 0.95, H]], { c, t: 'wood', seg: 12, ao0: 0.6 }); b.disc(X, H + 0.005, V, R * 0.95, { c: CREAM, seg: 12 }); solid(X - R, 0, V - R, X + R, H, V + R); });
  for (const X of [-6, 6]) for (const V of [-16, -4, 10, 20]) { b.bar([X, 12.6, V], [X, 6.2, V], 0.035, { t: 'rope', c: 0xcfae78 }); const y = P.lantern(b, X, 6.2, V, 1.5, V % 20 ? OCHRE : CORAL); LAMPS.push({ x: X, y, v: V, p: 0.9 }); }
}
export function build(w) {
  const r = L.rng(90210), I = new Builder(), O = new Builder(), G = new Builder(); LAMPS.length = 0; occ.length = 0;
  const solid = (x0, y0, v0, x1, y1, v1, tag) => { w.solid(x0 + CX, y0, v0 + CZ, x1 + CX, y1, v1 + CZ, tag || 'lobby'); if (tag !== 'shell' && y1 < 7 && x1 - x0 < 12 && Math.abs((x0 + x1) / 2) < HW - 0.4) occ.push([x0, y0, v0, x1, y1, v1]); };
  const part = (n, f) => { try { f(); } catch (e) { (w.errors = w.errors || []).push('lobby ' + n + ': ' + (e.stack || e)); } };
  part('table', () => mapTable(I, solid)); part('extras', () => extras(I, solid, r, w)); part('course', () => course(I, solid, r)); part('tree', () => tree(I, O, solid, r, w)); part('portal', () => portal(I, solid, r, w));
  part('floor', () => floor(I)); part('walls', () => walls(I, O, solid)); part('ribs', () => ribs(I, solid)); part('roof', () => roof(I, O, solid)); part('bake', () => bake(I));
  part('outside', () => outside(G, w, r, solid));
  w.solid(-HW, -1, CZ - HD, HW, 0, CZ + HD, 'lobby');
  for (const b of [I, O, G]) w.near(CX, CZ + 1).add(b, CX, 0, CZ);
}
