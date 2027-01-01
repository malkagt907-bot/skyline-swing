// Finds placed models (portals, benches, stands ...) whose flat faces lie in exactly the same height as the ground, a floor or a roof under them: both pictures fight and flicker (v115: the stone foot of the
// portal on the start roof). The city's own surfaces are checked by src/island/unflicker.js. PURE.   settle(city) = build step: lifts them 2 cm;   flat(city) → [{ name, x, y, z, apart, n }]
import { createSkin } from '../physics/skin.js';
export function flat(w, apart = 0.008, each = null) {
  const skin = createSkin({ lists: [...w.cells.values()].filter((c) => c.b && c.layer !== 'far' && c.b.idx.length).map((c) => ({ b: c.b })) }), tops = new Map(), out = new Map();
  for (const [name, p] of w.prefabs) {      // the flat upper faces near the foot of every model, a few points on each
    const l = []; for (const b of [p.base, p.near]) { if (!b) continue; const P = b.pos, I = b.idx; for (let t = 0; t < I.length; t += 3) { const [i, j, k] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], ax = P[j] - P[i], ay = P[j + 1] - P[i + 1], az = P[j + 2] - P[i + 2], bx = P[k] - P[i], by = P[k + 1] - P[i + 1], bz = P[k + 2] - P[i + 2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, a = Math.hypot(nx, ny, nz) / 2; if (a < 0.04 || Math.abs(ny) / 2 / a < 0.995 || P[i + 1] > 0.6) continue;
      for (const [u, v] of [[1 / 3, 1 / 3], [0.7, 0.15], [0.15, 0.7], [0.15, 0.15]]) l.push([P[i] + ax * u + bx * v, P[i + 1] + ay * u + by * v, P[i + 2] + az * u + bz * v]); } } if (l.length) tops.set(name, l); }
  for (const c of w.items.values()) for (const q of c.list) {
    const l = tops.get(q.name); if (!l) continue; const cs = Math.cos(q.ry), sn = Math.sin(q.ry); let n = 0, gap = 9;
    for (const [lx, ly, lz] of l) {
      const x = q.x + (cs * lx + sn * lz) * q.s, z = q.z + (-sn * lx + cs * lz) * q.s, y = q.y + ly * q.s, m = skin.gather(x - 0.01, y - apart, z - 0.01, x + 0.01, y + apart, z + 0.01), T = skin.tris; let top = -9;
      for (let k = 0; k < m; k++) { const o = k * 9, x1 = T[o], z1 = T[o + 2], x2 = T[o + 3], z2 = T[o + 5], x3 = T[o + 6], z3 = T[o + 8], d = (x2 - x1) * (z3 - z1) - (x3 - x1) * (z2 - z1); if (Math.abs(d) < 1e-5) continue; const u = ((x - x1) * (z3 - z1) - (x3 - x1) * (z - z1)) / d, v = ((x2 - x1) * (z - z1) - (x - x1) * (z2 - z1)) / d; if (u < 0 || v < 0 || u + v > 1) continue; top = Math.max(top, T[o + 1] + (T[o + 4] - T[o + 1]) * u + (T[o + 7] - T[o + 1]) * v); }
      if (Math.abs(top - y) < apart) { n++; gap = Math.min(gap, Math.abs(top - y)); }
    }
    if (n && each) each(q, n);
    if (n) { const o = out.get(q.name) || { name: q.name, places: 0, n: 0, x: q.x, y: q.y, z: q.z, apart: 9 }; o.places++; o.n += n; o.apart = Math.min(o.apart, gap); out.set(q.name, o); }
  }
  return [...out.values()].sort((a, b) => b.n - a.n);
}
/** Build step (stored in city.bin, never on the headset): lifts such models until nothing lies in the same height any more. Trees stay: their roots cross the uneven ground anyway. */
export function settle(w) { let all = 0; for (let k = 0; k < 4; k++) { let n = 0; flat(w, 0.008, (q) => { if (/^climb|tree/.test(q.name)) return; q.y += 0.02; n++; }); all += n; if (!n) break; } w.data.settled = all; }
