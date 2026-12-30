// Four building sites, each with cranes. Three use the island's concrete frame; the one beside the park is a tall steel tower you can swing through.
import { SITES, CURB, rng } from './layout.js';
import { shifted } from './shift.js';
import { SITE_BLOCK as Q } from '../island/layout.js';
import { build as concrete, crane } from '../island/mods/site.js';
import { WORKS } from '../island/npcSim.js';
const YEL = 0xeeb22f, STEEL = 0xc9583a, ORANGE = 0xe07b33;
const TOWER = SITES[0], FL = 22, FH = 4.4, HX = 17, HZ = 15;
/** Where each concrete site stands: how far it moves from its place on the island. */
export const MOVES = SITES.slice(1).map((b, i) => ({ b, dx: b.x - (Q.x0 + Q.x1) / 2, dz: (i % 2 ? b.z1 - 1 - Q.z1 : b.z0 + 1 - Q.z0) }));
/** Builders who walk about, carry news and talk things over: [x, floor, z, radius, who]. */
export const CREW = [...MOVES.flatMap((m) => [[33, -58, 8, 3], [57, -62, 7, 2], [18, -71, 7, 3], [80, -84, 8, 3], [38, -101, 8, 2], [92, -96, 8, 2], [70, -110, 8, 3], [24, -84, 7, 2]].map(([x, z, r, n]) => [x + m.dx, 1, z + m.dz, r, Array(n).fill('builder').join(' ')])), ...[[-26, 18, 3], [26, 28, 3], [26, 2, 2], [-28, -24, 3], [10, -30, 2], [-8, 28, 2], [30, -14, 2]].map(([x, z, n]) => [TOWER.x + x, 1, TOWER.z + z, 8, Array(n).fill('builder').join(' ')])];
export const topY = CURB + FL * FH;
/** The pieces of floor k of the steel tower, [x0, x1, z0, z1] from its middle. Finished low down; higher up only part of them, so you can swing through. */
const slabs = (k) => {
  if ([8, 12, 16].includes(k)) return [[-HX, HX, 5, HZ], [-HX / 3, HX, -HZ, -5]];
  return k < 5 || k === FL ? [[-HX, HX, -HZ, HZ]] : k % 3 === 0 ? [[-HX, HX, 5, HZ]] : k % 3 === 1 ? [[-HX, -HX / 3, -HZ, HZ]] : [[HX / 3, HX, -HZ, HZ]];
};
/** A working place on floor k: the wished one, or else one on the floor that is there. n = 0, 1, 2 along it. */
const onSlab = (k, x, z, n) => { const S = slabs(k); if (S.some((p) => x > p[0] + 1 && x < p[1] - 1 && z > p[2] + 1 && z < p[3] - 1)) return [x, z]; const [a, b, c, d] = S[n % S.length], f = [0.22, 0.42, 0.8][n]; return b - a > d - c ? [a + (b - a) * f, (c + d) / 2] : [(a + b) / 2, c + (d - c) * f]; };
const DIRT = CURB + 0.03;
/** Builders: [job, x, y, z, turn]. Every site is full of them. */
export const WORK = [...MOVES.flatMap((m) => WORKS.map(([j, x, y, z, a]) => [j, x + m.dx, y < 0.2 ? DIRT : y, z + m.dz, a])),
  ...Array.from({ length: FL }, (_, i) => i + 1).flatMap((k) => [['welder', -12.6, 9.6, 0.4], ['hammer', 12.4, 9.4, -0.3], ['bricks', 6.5, -9.6, 2.8]].map(([j, x, z, a], n) => { const [u, v] = onSlab(k, x, z, n); return [j, TOWER.x + u, CURB + k * FH, TOWER.z + v, a]; })),
  ['excavator', TOWER.x - 32, DIRT, TOWER.z + 26, 0.8], ['excavator', TOWER.x + 31, DIRT, TOWER.z - 28, -2], ['jackhammer', TOWER.x - 30, DIRT, TOWER.z - 10, 1.5], ['jackhammer', TOWER.x + 27, DIRT, TOWER.z + 20, -0.6], ['bricks', TOWER.x - 27, DIRT, TOWER.z + 8, 1.2], ['hammer', TOWER.x + 8, DIRT, TOWER.z + 30, 0.2]];

export function build(w) {
  for (const { b, dx, dz } of MOVES) {
    w.base(b.x, b.z).poly([[b.x0 + 4, b.z0 + 4], [b.x1 - 4, b.z0 + 4], [b.x1 - 4, b.z1 - 4], [b.x0 + 4, b.z1 - 4]], CURB + 0.03, { t: 'dirt', c: 0xd9bd92 });
    const s = shifted(w, dx, dz); concrete(s); s.done();
    // the strip the island site does not fill: site cabins and pipes behind a fence
    const n = dz + Q.z0 > b.z0 + 5, z0 = n ? b.z0 + 5 : dz + Q.z1 + 2, z1 = n ? dz + Q.z0 - 2 : b.z1 - 5, z = (z0 + z1) / 2; if (z1 - z0 > 7) { cabins(w, b.x - 26, z, 3); pipes(w, b.x + 8, z); pipes(w, b.x + 26, z); }
    fence(w, b, n ? 'n' : 's', n ? [b.z0 + 4.4, dz + Q.z0] : [dz + Q.z1, b.z1 - 4.4]);
  }
  tower(w);
}
function cabins(w, x, z, n) { for (let i = 0; i < n; i++) { const X = x + i * 6.4 - (i === 2 ? 9.6 : 0), Y = CURB + (i === 2 ? 2.7 : 0), b = w.base(X, z); b.box(X, Y, z, 6, 2.6, 2.6, { c: [0x5f94a8, 0xd9a13c, 0xe9e0cc][i], t: 'corrugated', bevel: 0.08 }); w.solid(X - 3, Y, z - 1.3, X + 3, Y + 2.6, z + 1.3, 'cabin'); const N = w.near(X, z); N.box(X - 1.6, Y + 0.1, z + 1.3, 0.95, 2.05, 0.08, { c: 0xf0ead8 }); for (const q of [0.4, 1.9]) N.box(X + q, Y + 1, z + 1.3, 1, 0.9, 0.08, { c: 0x4a6f8a }); } }
function pipes(w, x, z) { for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) { const X = x + (i - (3 - r) / 2) * 1.12, Y = CURB + 0.55 + r * 0.95, b = w.base(X, z); b.push().move(X, Y, z - 2.5).rotX(Math.PI / 2); b.cyl(0, 0, 0, 0.55, 0.55, 5, { seg: 10, cap: '', c: 0xb9b2a4, t: 'concrete' }); b.pop(); w.near(X, z).push().move(X, Y, z + 2.52).rotX(Math.PI / 2).disc(0, 0, 0, 0.4, { seg: 10, c: 0x4a4640 }).pop(); w.solid(X - 0.5, Y - 0.5, z - 2.5, X + 0.5, Y + 0.45, z + 2.5, 'pipe'); } }
/** Board fence along one street side and the two short ends. */
function fence(w, b, side, zz) {
  const bar = (x0, z0, x1, z1) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 6)); for (let i = 0; i < n; i++) { const a = [x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n], c = [x0 + ((x1 - x0) * (i + 1)) / n, z0 + ((z1 - z0) * (i + 1)) / n], X = (a[0] + c[0]) / 2, Z = (a[1] + c[1]) / 2, v = Math.abs(x1 - x0) < 0.1; w.base(X, Z).box(X, CURB, Z, v ? 0.12 : c[0] - a[0], 2.3, v ? c[1] - a[1] : 0.12, { t: 'corrugated', c: i % 3 ? 0x4f8f86 : 0xe9e0cc, no: 'b' }); w.solid(Math.min(a[0], c[0]) - 0.08, CURB, Math.min(a[1], c[1]) - 0.08, Math.max(a[0], c[0]) + 0.08, CURB + 2.3, Math.max(a[1], c[1]) + 0.08, 'fence'); } };
  const x0 = b.x0 + 4.4, x1 = b.x1 - 4.4; if (zz) { bar(x0, side === 'n' ? zz[0] : zz[1], x1, side === 'n' ? zz[0] : zz[1]); bar(x0, zz[0], x0, zz[1]); bar(x1, zz[0], x1, zz[1]); return; }
  bar(x0, b.z0 + 4.4, x1, b.z0 + 4.4); bar(x0, b.z0 + 4.4, x0, b.z1 - 4.4); bar(x1, b.z0 + 4.4, x1, b.z1 - 4.4); bar(x0, b.z1 - 4.4, b.x - 6, b.z1 - 4.4); bar(b.x + 6, b.z1 - 4.4, x1, b.z1 - 4.4);
}
function tower(w) {
  const { x, z } = TOWER, b = w.base(x, z), N = w.near(x, z), X = [-HX, -HX / 3, HX / 3, HX], Z = [-HZ, 0, HZ], o = { t: 'metal', c: STEEL }, r = rng(8);
  b.poly([[TOWER.x0 + 4, TOWER.z0 + 4], [TOWER.x1 - 4, TOWER.z0 + 4], [TOWER.x1 - 4, TOWER.z1 - 4], [TOWER.x0 + 4, TOWER.z1 - 4]], CURB + 0.03, { t: 'dirt', c: 0xd9bd92 }); fence(w, TOWER);
  const top = (i, j) => FL * FH + CURB + (i === 0 || j === 2 ? 0 : i === 3 ? 6 : 3);      // some columns already stick out for the next floor
  X.forEach((a, i) => Z.forEach((c, j) => { const h = top(i, j) - CURB; b.box(x + a, CURB, z + c, 0.75, h, 0.75, { ...o, no: 'b' }); w.solid(x + a - 0.375, CURB, z + c - 0.375, x + a + 0.375, CURB + h, z + c + 0.375, 'steel'); }));
  for (let k = 1; k <= FL; k++) {
    const y = CURB + k * FH; for (const c of Z) { b.box(x, y - 0.75, z + c, 2 * HX, 0.5, 0.42, { ...o, no: 'ew' }); w.solid(x - HX, y - 0.75, z + c - 0.21, x + HX, y - 0.25, z + c + 0.21, 'steel'); } for (const a of X) { b.box(x + a, y - 0.75, z, 0.42, 0.5, 2 * HZ, { ...o, no: 'ns' }); w.solid(x + a - 0.21, y - 0.75, z - HZ, x + a + 0.21, y - 0.25, z + HZ, 'steel'); }
    for (const [x0, x1, z0, z1] of slabs(k)) { b.box(x + (x0 + x1) / 2, y - 0.24, z + (z0 + z1) / 2, x1 - x0, 0.24, z1 - z0, { t: 'concrete', c: 0xc6bdac }); w.solid(x + x0, y - 0.25, z + z0, x + x1, y, z + z1, 'floor'); }
    if (k > 4 && k < FL - 1 && k % 2) for (const s of [-1, 1]) { const A = [x + s * HX, y - 0.5, z - HZ], B = [x + s * HX, y + FH - 0.5, z]; b.bar(A, B, 0.3, { ...o, ends: false }); }
    if (k < 4) for (const s of [-1, 1]) b.box(x + s * (HX - 0.05), y, z, 0.1, 1.05, 2 * HZ, { c: ORANGE, t: 'stripe' }), w.solid(x + s * HX - 0.1, y, z - HZ, x + s * HX, y + 1.05, z + HZ, 'rail');
  }
  cabins(w, x - 24, TOWER.z0 + 9, 3); pipes(w, x + 14, TOWER.z0 + 10); for (let i = 0; i < 5; i++) { const Y = CURB + 0.2 + i * 0.42; N.box(x + 27, Y, z + 8, 0.4, 0.38, 9, o); } w.solid(x + 26.7, CURB, z + 3.5, x + 27.3, CURB + 2.3, z + 12.5, 'steel');
  // one crane rides on the top floor, a second one stands beside the tower
  const a = shifted(w, x - 36 - 5, z + 90 - 4, topY - CURB); crane(a.base(36, -90), a.near(36, -90), a); a.done();
  const c = shifted(w, TOWER.x0 + 10 - 36, TOWER.z1 - 11 + 90, 26); crane(c.base(36, -90), c.near(36, -90), c); c.done(); { const mx = TOWER.x0 + 10, mz = TOWER.z1 - 11, m = w.base(mx, mz); for (const p of [-1, 1]) for (const q of [-1, 1]) m.box(mx + p * 1.9, CURB, mz + q * 1.9, 0.5, 26, 0.5, { c: YEL, no: 'b' }); for (let k = 0; k < 8; k++) for (const p of [-1, 1]) { const y = CURB + k * 3.25, f = k % 2 ? 1 : -1; m.bar([mx - 1.9 * f, y, mz + p * 1.9], [mx + 1.9 * f, y + 3.25, mz + p * 1.9], 0.26, { c: YEL, ends: false }); m.bar([mx + p * 1.9, y, mz + 1.9 * f], [mx + p * 1.9, y + 3.25, mz - 1.9 * f], 0.26, { c: YEL, ends: false }); } w.solid(mx - 2.15, CURB, mz - 2.15, mx + 2.15, CURB + 26, mz + 2.15, 'crane'); } void r;
}
