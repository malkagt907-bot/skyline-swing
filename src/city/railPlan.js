// The elevated railway (pure): two loops with two tracks each and a line north over the sea. Trains keep a timetable, so they can never meet.
import { RAIL, MEDIANS } from './layout.js';
export const HALF = 22, PY = RAIL.y + 1.0, CARS = 4, PITCH = 10.1, V = 15, ACC = 1.15, STOP = 6;      // half a platform, platform height, cars per train
const R = RAIL.R, ARC = (Math.PI * R) / 2;
export const LOOPS = RAIL.loops.map(({ id, x: X, z: Z, c: cz0, side }) => {
  const a = X - R, b = Z - R, len = 4 * a + 4 * b + 4 * ARC;
  /** Point on the line: s = metres from the middle of the north side, going east. off > 0 = outside. { x, z, tx, tz, nx, nz } */
  const at = (s, off = 0) => { const p = at0(s, off); p.z += cz0; return p; }, at0 = (s, off) => {
    s = ((s % len) + len) % len; const line = (x, z, tx, tz) => ({ x: x + tz * off, z: z - tx * off, tx, tz, nx: tz, nz: -tx }), arc = (cx, cz, q) => { const t = q / R, c = Math.cos(t), n = Math.sin(t); return [cx, cz, c, n]; }, turn = (cx, cz, a0, q) => { const t = a0 + q / R, nx = Math.cos(t), nz = Math.sin(t); return { x: cx + nx * (R + off), z: cz + nz * (R + off), tx: -nz, tz: nx, nx, nz }; }; void arc;
    if (s < a) return line(s, -Z, 1, 0); s -= a; if (s < ARC) return turn(a, -b, -Math.PI / 2, s); s -= ARC; if (s < 2 * b) return line(X, -b + s, 0, 1); s -= 2 * b; if (s < ARC) return turn(a, b, 0, s); s -= ARC;
    if (s < 2 * a) return line(a - s, Z, -1, 0); s -= 2 * a; if (s < ARC) return turn(-a, b, Math.PI / 2, s); s -= ARC; if (s < 2 * b) return line(-X, b - s, 0, -1); s -= 2 * b; if (s < ARC) return turn(-a, -b, Math.PI, s); s -= ARC; return line(-a + s, -Z, 1, 0);
  };
  const up = side.map((z) => z - cz0 + b), east = up.map((v) => a + ARC + v), west = up.map((v) => 3 * a + 3 * ARC + 4 * b - v).reverse(); return { id, X, Z, c: cz0, a, b, len, at, stops: [0, ...east, 2 * (a + ARC + b), ...west] };
});
/** Way of a train that stops at every station: seconds → metres. */
function timetable(stops, len) {
  const legs = stops.map((s, i) => (i + 1 < stops.length ? stops[i + 1] : len + stops[0]) - s), tA = V / ACC, dA = (V * tA) / 2, time = legs.map((d) => STOP + 2 * tA + (d - 2 * dA) / V), T = time.reduce((x, y) => x + y, 0);
  return { T, at(t) { t = ((t % T) + T) % T; let i = 0; while (i < legs.length - 1 && t >= time[i]) t -= time[i++]; const d = legs[i], s = stops[i]; t -= STOP; if (t <= 0) return s; const run = time[i] - STOP; if (t < tA) return s + (ACC * t * t) / 2; if (t < run - tA) return s + dA + V * (t - tA); const e = Math.max(0, run - t); return s + d - (ACC * e * e) / 2; } };
}
export const TRAINS = []; const N = RAIL.north;
LOOPS.forEach((l, i) => { const tt = timetable(l.stops, l.len), n = i ? 6 : 3; for (const dir of [1, -1]) for (let k = 0; k < n; k++) TRAINS.push({ loop: i, dir, T: tt.T, off: dir * RAIL.off, pos: (t) => dir * tt.at(t + (k * tt.T) / n + (dir > 0 ? 0 : tt.T / (2 * n))) }); });
{ const far = N.station - N.z1 - 24, WAIT = 6, tA = V / ACC, dA = (V * tA) / 2, run = 2 * tA + (far - 2 * dA) / V, T = 2 * (run + WAIT); for (const s of [1, -1]) TRAINS.push({ loop: -1, dir: 1, T, off: s * RAIL.off, pos(t) { t = (((t + (s > 0 ? 0 : T / 2)) % T) + T) % T; const back = t >= T / 2; if (back) t -= T / 2; t -= WAIT; const q = t <= 0 ? 0 : t < tA ? (ACC * t * t) / 2 : t < run - tA ? dA + V * (t - tA) : far - (ACC * Math.max(0, run - t) ** 2) / 2; return back ? far - q : q; } }); }
/** Every car now: { x, z, ry, end } (end = 1 front cab, -1 rear cab, 0 middle). */
export function carsAt(t, out = []) {
  let n = 0; for (const T of TRAINS) { const s0 = T.pos(t); for (let c = 0; c < CARS; c++) {
    const q = out[n] || (out[n] = {}), d = ((CARS - 1) / 2 - c) * PITCH; n++; q.end = c === 0 ? 1 : c === CARS - 1 ? -1 : 0; q.train = T;
    if (T.loop < 0) { q.x = N.x + T.off; q.z = N.station - s0 - d; q.ry = Math.PI; continue; }
    const L = LOOPS[T.loop], s = s0 + d * T.dir, a = L.at(s + 3.2 * T.dir, T.off), b = L.at(s - 3.2 * T.dir, T.off); q.x = (a.x + b.x) / 2; q.z = (a.z + b.z) / 2; q.ry = Math.atan2(a.x - b.x, a.z - b.z);
  } } return out;
}
/** Pillars in the medians: { x, z, ax } (ax = way the track runs), and the four corner pillars per loop { x, z, to:[x, z] }. */
export const PILLARS = [], CORNERS = [];
for (const [x0, x1, z0, z1] of MEDIANS) { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, v = x1 - x0 < 6, a = v ? z0 : x0, b = v ? z1 : x1, on = (p) => (v ? LOOPS.some((l) => Math.abs(Math.abs(cx) - l.X) < 1 && Math.abs(p - l.c) < l.b + 3) || (cx === N.x && p < N.z0 - 1) : LOOPS.some((l) => Math.abs(Math.abs(cz - l.c) - l.Z) < 1 && Math.abs(p) < l.a + 3)); const n = Math.max(1, Math.round((b - a - 4) / 20)); for (let i = 0; i <= n; i++) { const p = a + 2 + ((b - a - 4) * i) / n; if (on(p)) PILLARS.push(v ? { x: cx, z: p, ax: 'z' } : { x: p, z: cz, ax: 'x' }); } }
for (const l of LOOPS) for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const k = R * Math.SQRT1_2, c = [sx * (l.a + k), l.c + sz * (l.b + k)], d = l.id === 'park' ? 4.6 : 7.6; CORNERS.push({ x: c[0] - sx * d, z: c[1] - sz * d, to: c, sx, sz }); }
/** Stations: middle (x, z), direction of the track and of "outside". */
export const STATIONS = [...LOOPS.flatMap((l) => l.stops.map((s) => { const p = l.at(s); return { x: p.x, z: p.z, tx: p.tx, tz: p.tz, loop: l.id }; })), { x: N.x, z: N.station, tx: 0, tz: 1, loop: 'north' }];
/** Is this ground point under a stair or a pillar? pad in metres. Used to keep trees, lamps and benches away. */
export function railFoot(x, z, pad = 0.6) {
  for (const p of PILLARS) if (Math.abs(p.x - x) < 0.8 + pad && Math.abs(p.z - z) < 0.8 + pad) return true; for (const p of CORNERS) if (Math.abs(p.x - x) < 0.8 + pad && Math.abs(p.z - z) < 0.8 + pad) return true;
  for (const s of STATIONS) { const u = (x - s.x) * s.tx + (z - s.z) * s.tz, v = Math.abs((x - s.x) * s.tz - (z - s.z) * s.tx); if (v > 12 - pad && v < 14.8 + pad && Math.abs(u) > HALF - 3 - pad && Math.abs(u) < HALF + 13 + pad) return true; } return false;
}
/** Is something high here in the way of the railway (deck, platforms, wires)? */
export function railOver(x, z, pad = 1) { for (const l of LOOPS) { const dx = Math.abs(x) - l.a, dz = Math.abs(z - l.c) - l.b, d = dx > 0 && dz > 0 ? Math.abs(Math.hypot(dx, dz) - R) : dx > dz ? Math.abs(Math.abs(x) - l.X) : Math.abs(Math.abs(z - l.c) - l.Z); if (d < 4.3 + pad) return true; } if (Math.abs(x - N.x) < 4.3 + pad && z < N.z0 + pad) return true; return STATIONS.some((s) => { const u = (x - s.x) * s.tx + (z - s.z) * s.tz, v = Math.abs((x - s.x) * s.tz - (z - s.z) * s.tx); return Math.abs(u) < HALF + 1 + pad && v < 15 + pad; }); }
