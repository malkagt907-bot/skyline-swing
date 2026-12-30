// The elevated railway: concrete deck on pillars, nine stations with roofs and stairs, white trains (one draw call per kind of car).
import { RAIL, CURB, rng } from './layout.js';
import { LOOPS, PILLARS, CORNERS, STATIONS, HALF, PY, carsAt } from './railPlan.js';
const Y = RAIL.y, CON = { t: 'concrete', c: 0xc9c2b4 }, CON_D = { t: 'concrete', c: 0xa9a394 }, STEEL = { t: 'metal', c: 0x7f93a3 }, W2 = RAIL.w / 2, TEAL = 0x2f8f8a, RED = 0xd2553f;

export function prefabs(w) {
  const car = (cab) => ({
    base(b) {
      b.box(0, 0.35, 0, 2.9, 1.25, 9.8, { c: 0xf4f1e8, bevel: 0.16 }); b.box(0, 1.55, 0, 2.82, 1.3, 9.66, { c: 0x2f4c63, bevel: 0.1, no: 'tb', glow: 0.08 }); b.box(0, 2.75, 0, 2.9, 0.75, 9.8, { c: 0xf7f4ec, bevel: 0.24 }); b.box(0, 0.95, 0, 2.96, 0.32, 9.6, { c: TEAL, no: 'tb' }); b.box(0, 3.42, 0, 1.3, 0.31, 5, { c: 0xb9c2c6, t: 'metal', bevel: 0.08, no: 'b' });
      for (const z of [-3.2, 3.2]) b.box(0, 0.02, z, 2.1, 0.4, 2.2, { c: 0x4a5058, no: 't' });
      if (cab) { b.box(0, 0.4, 5.05, 2.7, 1.5, 0.9, { c: 0xf4f1e8, bevel: 0.3 }); b.box(0, 1.85, 4.95, 2.5, 1.1, 0.5, { c: 0x263c4e, bevel: 0.2 }); b.box(0, 0.62, 5.35, 2.74, 0.3, 0.34, { c: TEAL, bevel: 0.05 }); for (const s of [-1, 1]) b.box(s * 0.95, 1.25, 5.46, 0.36, 0.28, 0.12, { c: 0xfff3c4, glow: 1 }); }
    },
    near(b) {
      for (const s of [-1, 1]) { for (const z of [-2.4, 2.4]) { b.box(s * 1.475, 0.55, z, 0.05, 2.3, 1.5, { c: 0xe5e1d6, no: 'tb' }); b.box(s * 1.5, 1.55, z, 0.03, 1.1, 1.2, { c: 0x3f6480, glow: 0.08 }); b.box(s * 1.515, 0.6, z, 0.03, 2.2, 0.06, { c: 0x7b8791 }); } for (const z of [-4.1, -0.8, 0.8, 4.1]) b.box(s * 1.42, 1.55, z, 0.06, 1.25, 0.14, { c: 0xf4f1e8 }); for (const z of [-3.9, -2.5, 2.5, 3.9]) { b.push().move(s * 0.75, 0.3, z).rotZ(Math.PI / 2); b.cyl(0, -0.08, 0, 0.3, 0.3, 0.16, { seg: 10, cap: 'tb', c: 0x5d646c, t: 'metal' }); b.pop(); } }
      b.box(0, 0.6, -4.98, 1.6, 2.4, 0.2, { c: 0x4a5058 });
    },
  });
  w.prefab('metro_cab', car(true)); w.prefab('metro_car', car(false));
  w.prefab('metro_far', { base(b) { b.box(0, 0.1, 0, 2.9, 0.85, 9.9, { c: 0xf4f1e8, no: 't' }); b.box(0, 0.95, 0, 2.94, 0.45, 9.9, { c: TEAL, no: 'tb' }); b.box(0, 1.4, 0, 2.86, 1.35, 9.9, { c: 0x4a677c, no: 'tb', glow: 0.08 }); b.box(0, 2.75, 0, 2.9, 0.7, 9.9, { c: 0xf7f4ec }); } });
}
export function build(w) {
  for (const l of LOOPS) { const st = []; for (const [n, L] of [[Math.round(l.a / 20), l.a], [9, 0], [Math.round(l.b / 10), 2 * l.b], [9, 0], [Math.round(l.a / 10), 2 * l.a], [9, 0], [Math.round(l.b / 10), 2 * l.b], [9, 0], [Math.round(l.a / 20), l.a]]) { const d = L || (Math.PI * RAIL.R) / 2; for (let i = 0; i < n; i++) st.push([d / n, !L]); }
    let s = 0; for (const [d, bend] of st) { piece(w, (q, o) => l.at(q, o), s, s + d, bend, l.stops.some((e) => Math.abs((((s + d / 2 - e) % l.len) + l.len * 1.5) % l.len - l.len / 2) < HALF + 2)); s += d; } }
  const N = RAIL.north, line = (s, o) => ({ x: N.x - o, z: N.z0 - s, nx: -1, nz: 0, tx: 0, tz: -1 }); for (let s = 0; s < 178; s += 17.8) piece(w, line, s, s + 17.8, false, Math.abs(N.z0 - s - 8.9 - N.station) < HALF + 2); for (let s = 178; s < 1120; s += 20) rails(w, line, s, s + 20, w.near);
  { const b = w.base(N.x, N.z0); b.box(N.x, Y, N.z0 + 0.3, RAIL.w, 1.4, 0.6, { t: 'stripe', c: RED }); w.solid(N.x - W2, Y - 1.1, N.z0, N.x + W2, Y + 1.4, N.z0 + 0.6, 'rail'); }
  for (const p of PILLARS) { const b = w.base(p.x, p.z), x = p.ax === 'x', L = 7; b.box(p.x, CURB - 0.02, p.z, 1.9, 0.6, 1.9, { ...CON_D, bevel: 0.12, no: 'b' }); b.box(p.x, CURB + 0.5, p.z, 1.35, Y - 2.4 - CURB, 1.35, { ...CON, bevel: 0.2, no: 'tb', ao0: 0.75 }); b.box(p.x, Y - 2.1, p.z, x ? 1.7 : L, 1.02, x ? L : 1.7, { ...CON, bevel: 0.2 }); w.solid(p.x - 0.95, 0, p.z - 0.95, p.x + 0.95, CURB + 0.58, p.z + 0.95, 'pillar'); w.solid(p.x - 0.68, 0, p.z - 0.68, p.x + 0.68, Y - 2, p.z + 0.68, 'pillar'); w.solid(p.x - (x ? 0.85 : L / 2), Y - 2.1, p.z - (x ? L / 2 : 0.85), p.x + (x ? 0.85 : L / 2), Y - 1.05, p.z + (x ? L / 2 : 0.85), 'pillar'); }
  for (const c of CORNERS) { const b = w.base(c.x, c.z); b.box(c.x, CURB - 0.02, c.z, 1.4, Y - 2.2, 1.4, { ...CON, bevel: 0.2, no: 'b', ao0: 0.75 }); w.solid(c.x - 0.7, 0, c.z - 0.7, c.x + 0.7, Y - 1.1, c.z + 0.7, 'pillar'); const e = [c.to[0] + c.sx * 1.6, c.to[1] + c.sz * 1.6], a = [c.x - c.sx * 0.5, c.z - c.sz * 0.5]; b.bar([a[0], Y - 1.65, a[1]], [e[0], Y - 1.65, e[1]], 1.5, { h: 1, ...CON }); for (let k = 0; k < 6; k++) { const x = a[0] + ((e[0] - a[0]) * (k + 0.5)) / 6, z = a[1] + ((e[1] - a[1]) * (k + 0.5)) / 6; w.solid(x - 0.8, Y - 2.1, z - 0.8, x + 0.8, Y - 1.1, z + 0.8, 'pillar'); } }
  STATIONS.forEach((s, i) => station(w, s, i)); trains(w);
}
/** One piece of deck between s0 and s1. */
function piece(w, at, s0, s1, bend, open) {
  const a = (o, y) => { const p = at(s1, o); return [p.x, y, p.z]; }, c = (o, y) => { const p = at(s0, o); return [p.x, y, p.z]; }, m = at((s0 + s1) / 2, 0), b = w.base(m.x, m.z), q = (o0, y0, o1, y1, o) => b.quad(a(o0, y0), c(o0, y0), c(o1, y1), a(o1, y1), o);      // seen from outside, driving direction to the right
  const T = Y - 1.05; q(W2, T + 0.35, W2, Y + 0.75, CON); q(2.6, T, W2, T + 0.35, { ...CON, ao: 0.7 }); b.quad(c(2.6, T), a(2.6, T), a(-2.6, T), c(-2.6, T), { ...CON, ao: 0.6 }); b.quad(a(-2.6, T), a(-W2, T + 0.35), c(-W2, T + 0.35), c(-2.6, T), { ...CON, ao: 0.7 }); b.quad(c(-W2, T + 0.35), a(-W2, T + 0.35), a(-W2, Y + 0.75), c(-W2, Y + 0.75), CON);
  for (const s of [1, -1]) { const f = (o0, y0, o1, y1, o) => { const p = [a(s * o0, y0), c(s * o0, y0), c(s * o1, y1), a(s * o1, y1)]; s > 0 ? b.quad(p[0], p[1], p[2], p[3], o) : b.quad(p[1], p[0], p[3], p[2], o); }; f(W2, Y + 0.75, W2 - 0.32, Y + 0.75, { ...CON, c: 0xe3dccd }); f(W2 - 0.32, Y + 0.75, W2 - 0.32, Y, { ...CON, ao: 0.85 }); }
  b.quad(a(W2 - 0.32, Y), c(W2 - 0.32, Y), c(-W2 + 0.32, Y), a(-W2 + 0.32, Y), { t: 'asphalt', c: 0xb3a998 }); rails(w, at, s0, s1, w.near);
  if (!bend) { const p = [a(-W2, 0), c(W2, 0)], x0 = Math.min(p[0][0], p[1][0]), x1 = Math.max(p[0][0], p[1][0]), z0 = Math.min(p[0][2], p[1][2]), z1 = Math.max(p[0][2], p[1][2]); w.solid(x0, T, z0, x1, Y, z1, 'rail'); for (const s of [-1, 1]) { const e = a(s * W2, 0), g = c(s * (W2 - 0.32), 0); w.solid(Math.min(e[0], g[0]), Y, Math.min(e[2], g[2]), Math.max(e[0], g[0]), Y + 0.75, Math.max(e[2], g[2]), 'rail'); } }
  else { const n = Math.max(2, Math.ceil((s1 - s0) / 1.5)); for (let i = 0; i < n; i++) { const s = s0 + ((s1 - s0) * (i + 0.5)) / n; for (let k = 0; k < 6; k++) { const p = at(s, -W2 + 0.7 + (k * (2 * W2 - 1.4)) / 5); w.solid(p.x - 0.85, T, p.z - 0.85, p.x + 0.85, Y, p.z + 0.85, 'rail'); } for (const o of [-W2 + 0.16, W2 - 0.16]) { const p = at(s, o); w.solid(p.x - 0.55, Y, p.z - 0.55, p.x + 0.55, Y + 0.75, p.z + 0.55, 'rail'); } } }
}
function rails(w, at, s0, s1, layer) {
  const n = Math.ceil((s1 - s0) / 10); for (let i = 0; i < n; i++) { const u = s0 + ((s1 - s0) * i) / n, v = s0 + ((s1 - s0) * (i + 1)) / n, m = at((u + v) / 2, 0), b = layer.call(w, m.x, m.z); for (const t of [-1, 1]) for (const g of [-0.75, 0.75]) { const p = at(u, t * RAIL.off + g), q = at(v, t * RAIL.off + g); b.bar([p.x, Y + 0.12, p.z], [q.x, Y + 0.12, q.z], 0.12, { h: 0.18, ends: false, ...STEEL }); }
    for (let k = 0; k < 6; k++) { const s = u + ((v - u) * (k + 0.5)) / 6; for (const t of [-1, 1]) { const p = at(s, t * RAIL.off - 1.15), q = at(s, t * RAIL.off + 1.15); b.bar([p.x, Y + 0.035, p.z], [q.x, Y + 0.035, q.z], 0.3, { h: 0.07, ends: false, t: 'wood', c: 0x8d6a4a }); } } }
}
/** Two side platforms with roofs, benches and four stairs. u = along the track, v = across (both sides alike). */
function station(w, s, id) {
  const r = rng(id + 50), col = [TEAL, RED, 0xd99a2f, 0x4f7fb0][id % 4], P = (u, v) => [s.x + s.tx * u + s.tz * v, s.z + s.tz * u - s.tx * v], ry = Math.atan2(s.tz, -s.tx);      // +Z of a model looks to +v
  const box = (u0, u1, v0, v1, y0, y1, o, layer = 'base', solid = true) => { const a = P(u0, v0), c = P(u1, v1), x0 = Math.min(a[0], c[0]), x1 = Math.max(a[0], c[0]), z0 = Math.min(a[1], c[1]), z1 = Math.max(a[1], c[1]); if (o) w[layer]((x0 + x1) / 2, (z0 + z1) / 2).box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, o); if (solid) w.solid(x0, y0, z0, x1, y1, z1, 'station'); };
  /** Railing: posts and three bars along u or v, one simple solid. */
  const rail = (u0, u1, v0, v1) => { box(u0, u1, v0, v1, PY, PY + 1.05, null); for (const [y, h, l] of [[0.95, 0.12, 'base'], [0.55, 0.06, 'near'], [0.12, 0.06, 'near']]) box(u0, u1, v0, v1, PY + y, PY + y + h, { c: col }, l, false); const L = Math.max(u1 - u0, v1 - v0), n = Math.max(1, Math.round(L / 1.6)), al = u1 - u0 > v1 - v0; for (let i = 0; i <= n; i++) { const p = (al ? u0 : v0) + (L * i) / n, m = al ? (v0 + v1) / 2 : (u0 + u1) / 2; al ? box(p - 0.05, p + 0.05, m - 0.05, m + 0.05, PY, PY + 0.95, { c: col, no: 'tb' }, 'base', false) : box(m - 0.05, m + 0.05, p - 0.05, p + 0.05, PY, PY + 0.95, { c: col, no: 'tb' }, 'base', false); } };
  for (const k of [-1, 1]) {
    const v = (a, b) => (k > 0 ? [a, b] : [-b, -a]), B = (u0, u1, a, b, y0, y1, o, l, sol) => box(u0, u1, ...v(a, b), y0, y1, o, l, sol);
    for (let i = 0; i < 2; i++) { const u0 = -HALF + i * HALF, u1 = u0 + HALF; B(u0, u1, 3.72, 8.2, PY - 0.7, PY, { t: 'sidewalk', c: 0xe6dcc8 }); B(u0, u1, 3.76, 4.1, PY, PY + 0.03, { c: 0xe9b63c, no: 'b' }, 'base', false); }
    // supports from the ground beside the lanes are not possible, so brackets hang on the deck
    for (const u of [-18, -9, 0, 9, 18]) B(u - 0.5, u + 0.5, 4, 7.6, PY - 1.6, PY - 0.7, { ...CON_D, bevel: 0.15 });
    // back wall with glass, open where the stairs start
    for (let i = 0; i < 8; i++) { const u0 = -HALF + 4 + i * 4.5, u1 = u0 + 4.5; B(u0, u1, 7.95, 8.2, PY, PY + 0.9, { c: 0xf0e6d0, t: 'plaster' }); if (i % 2) B(u0 + 0.2, u1 - 0.2, 8.02, 8.12, PY + 0.9, PY + 2.7, { c: 0xffffff, t: 'win_glass' }); B(u0 - 0.1, u0 + 0.1, 7.95, 8.2, PY + 0.9, PY + 3.4, { c: 0xf0ede4 }, 'base', false); }
    for (const e of [-1, 1]) rail(e > 0 ? HALF - 0.2 : -HALF, e > 0 ? HALF : -HALF + 0.2, ...v(4.4, 8.2));
    // roof: a gently folded shell on posts
    for (const u of [-15, -7.5, 0, 7.5, 15]) { B(u - 0.14, u + 0.14, 6.1, 6.38, PY, PY + 3.7, { c: 0xf0ede4 }); B(u - 0.12, u + 0.12, 4, 8.4, PY + 3.45, PY + 3.65, { c: 0xd9d3c4 }, 'near', false); }
    for (let i = 0; i < 2; i++) { const u0 = -18 + i * 18; B(u0, u0 + 18, 3.6, 8.7, PY + 3.7, PY + 3.92, { c: col, t: 'corrugated', bevel: 0.06 }); B(u0, u0 + 18, 5.4, 7, PY + 3.92, PY + 4.25, { c: 0xf4efe2, bevel: 0.1 }); }
    for (const u of [-12, -4, 4, 12]) { const p = P(u, k * 5.6); B(u - 1.2, u + 1.2, 5.5, 5.7, PY + 3.58, PY + 3.7, { c: 0xfff0cf, glow: 0.5 }, 'near', false); (w.data.lights = w.data.lights || []).push({ x: p[0], y: PY + 3.5, z: p[1], floor: PY, reach: 7, power: 0.75, color: [1, 0.86, 0.62], halo: 0 }); }      // lamps under the roof
    for (const u of [-11, 11]) { const p = P(u, k * 7.4); w.put('bench', p[0], PY, p[1], ry + (k > 0 ? Math.PI : 0)); } { const p = P(k * 3, k * 7.3); w.put('pot_plant', p[0], PY, p[1], 0); }
    // clock and round sign
    { const p = P(0, k * 4.6), b = w.near(p[0], p[1]); b.box(p[0], PY + 2.75, p[1], Math.abs(s.tz) * 0.2 + Math.abs(s.tx) * 1.6, 0.7, Math.abs(s.tx) * 0.2 + Math.abs(s.tz) * 1.6, { c: 0x2f4c63, bevel: 0.06 }); }
    // stairs: bridge to the sidewalk, then down along the street
    for (const e of [-1, 1]) {
      const U = (a, b) => (e > 0 ? [a, b] : [-b, -a]), n = 28, H = PY - CURB, run = 0.4, u0 = HALF - 2.4; box(...U(u0, HALF), ...v(8.2, 14.4), PY - 0.35, PY, { t: 'sidewalk', c: 0xe6dcc8 }); rail(...U(u0 - 0.12, u0 + 0.06), ...v(8.2, 14.4)); rail(...U(u0, HALF), ...v(14.3, 14.48)); rail(...U(HALF - 0.1, HALF + 0.08), ...v(8.2, 12.35));
      box(...U(u0 + 0.6, u0 + 1.2), ...v(13.1, 13.7), CURB, PY - 0.35, { ...CON, no: 'b' });
      for (let i = 0; i < n; i++) { const y = PY - (H * (i + 1)) / (n + 1), a = HALF + i * run; box(...U(a, a + run + 0.03), ...v(12.45, 14.3), y - 0.32, y, { t: 'concrete', c: 0xdcd2be }); }
      const ends = [HALF, HALF + n * run]; for (const q of [12.38, 14.38]) { const a = P(e * ends[0], k * q), c = P(e * ends[1], k * q), b = w.base((a[0] + c[0]) / 2, (a[1] + c[1]) / 2); for (const [y, h] of [[1.02, 0.12], [0.62, 0.06]]) b.bar([a[0], PY + y - 0.02, a[1]], [c[0], CURB + y + 0.2, c[1]], 0.12, { h, c: col }); for (let i = 0; i <= 7; i++) { const t = i / 7, x = a[0] + (c[0] - a[0]) * t, z = a[1] + (c[1] - a[1]) * t, y = PY + (CURB + 0.2 - PY) * t; b.box(x, y - 0.2, z, 0.1, 1.2, 0.1, { c: col, no: 'tb' }); } for (let i = 0; i < 14; i++) { const t = (i + 0.5) / 14, y = PY + 0.55 + (CURB + 0.75 - PY - 0.55) * t, g = HALF + n * run * t; box(...U(g - 0.42, g + 0.42), ...v(q - 0.07, q + 0.07), y - 0.65, y + 0.5, null); } }
    }
  }
  void r;
}
function trains(w) {
  w.data.trains = { cars: carsAt(0), t: 0 }; const D = w.data.trains, box = D.cars.map(() => ({ min: { x: 0, y: Y + 0.2, z: 0 }, max: { x: 0, y: Y + 3.65, z: 0 }, tag: 'train' }));
  (w.data.moving = w.data.moving || []).push(() => { D.cars.forEach((c, i) => { const s = Math.abs(Math.sin(c.ry)), k = Math.abs(Math.cos(c.ry)), hx = 4.95 * s + 1.45 * k, hz = 4.95 * k + 1.45 * s, b = box[i]; b.min.x = c.x - hx; b.max.x = c.x + hx; b.min.z = c.z - hz; b.max.z = c.z + hz; }); return box; });
  w.custom((THREE, group, view) => {
    const n = D.cars.length, cab = view.instanced('metro_cab', n), mid = view.instanced('metro_car', n), low = view.instanced('metro_far', n), M = new THREE.Matrix4(), q = new THREE.Vector3(), fwd = new THREE.Vector3(); cab.name = 'trains front'; mid.name = 'trains'; low.name = 'trains far'; for (const m of [cab, mid, low]) m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    view.onFrame((t, dt, cam) => {
      D.t = t; carsAt(t, D.cars); cam.getWorldPosition(q); cam.getWorldDirection(fwd); let a = 0, b = 0, f = 0;
      for (const c of D.cars) { const dx = c.x - q.x, dz = c.z - q.z, d = Math.hypot(dx, dz); if (d > 1300 || (d > 30 && dx * fwd.x + dz * fwd.z + (Y - q.y) * fwd.y < -12)) continue; M.makeRotationY(c.ry + (c.end < 0 ? Math.PI : 0)); M.setPosition(c.x, Y + 0.2, c.z); if (d > 90) low.setMatrixAt(f++, M); else if (c.end) cab.setMatrixAt(a++, M); else mid.setMatrixAt(b++, M); }
      cab.count = a; mid.count = b; low.count = f; low.visible = f > 0; low.instanceMatrix.needsUpdate = true; cab.visible = a > 0; mid.visible = b > 0; cab.instanceMatrix.needsUpdate = mid.instanceMatrix.needsUpdate = true;
    });
  });
}
