import { TILE, TILE_NAMES } from './tiles.js';
// Two different surfaces in exactly the same plane shimmer ("z-fighting"). This last build step finds them and lifts the smaller one 2.5 cm. PURE.
const GAP = 0.006, LIFT = 0.025, MIN = 0.02;
const area2 = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
function overlap(P, Q) {        // area two triangles share
  let o = P; if (area2(Q) < 0) Q = [Q[2], Q[1], Q[0]];
  for (let i = 0; i < 3 && o.length; i++) {
    const a = Q[i], b = Q[(i + 1) % 3], s = (c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), r = [];
    for (let k = 0; k < o.length; k++) { const c = o[k], d = o[(k + 1) % o.length], sc = s(c), sd = s(d); if (sc >= 0) r.push(c); if (sc * sd < 0) { const t = sc / (sc - sd); r.push([c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t]); } } o = r;
  }
  return o.length > 2 ? Math.abs(area2(o)) : 0;
}
/** Calls hit(a, b, area) for every pair of overlapping triangles that look different. a is the bigger one (or the one built first).
 *  only = the triangles to look at ([cell, t] list); without it: all. Returns the triangles that came close to such a pair. */
export function samePlane(w, hit, only) {
  const planes = new Map(), K = [], Q = [], cellsOf = [...w.cells.values()].filter((c) => c.layer !== 'far'), tmp = [0, 0, 0, 0];
  // 1 quick pass: plane number + look number of every triangle; planes with one single look can not flicker
  const plane = (X, i, j, k) => {
    const ex = X[j] - X[i], ey = X[j + 1] - X[i + 1], ez = X[j + 2] - X[i + 2], fx = X[k] - X[i], fy = X[k + 1] - X[i + 1], fz = X[k + 2] - X[i + 2], nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx, l = Math.sqrt(nx * nx + ny * ny + nz * nz);
    tmp[3] = l; if (l < 0.08) return false; tmp[0] = nx / l; tmp[1] = ny / l; tmp[2] = nz / l; return true;
  }, lookOf = (b, v, nf, nc) => { let h = 7; for (let q = 0; q < nf; q++) h = (Math.imul(h, 31) + Math.round(b.fx[v * nf + q] * 64)) | 0; for (let q = 0; q < 3; q++) h = (Math.imul(h, 31) + Math.round(b.col[v * nc + q] * 12)) | 0; return h; };
  const first = new Map(), mixed = new Set(), see = (c, t) => {
    const b = c.b, X = b.pos, I = b.idx; if (!plane(X, I[t] * 3, I[t + 1] * 3, I[t + 2] * 3)) return; const [nx, ny, nz] = tmp, v = I[t], d = nx * X[v * 3] + ny * X[v * 3 + 1] + nz * X[v * 3 + 2], look = lookOf(b, v, b.fx.length / b.vertexCount, b.col.length / b.vertexCount);
    const N = (Math.round(nx * 50) + 50) * 10201 + (Math.round(ny * 50) + 50) * 101 + Math.round(nz * 50) + 50, D = Math.floor(d * 20), n = d * 20 - D > 0.7 ? 2 : 1;
    for (let q = 0; q < n; q++) { const key = N * 65536 + D + q + 32768, o = first.get(key); if (o === undefined) first.set(key, look); else if (o !== look) mixed.add(key); K.push(key); Q.push(c, t, look, tmp[3]); }
  };
  if (only) for (const [c, t] of only) see(c, t); else for (const c of cellsOf) for (let t = 0; t < c.b.idx.length; t += 3) see(c, t);
  // 2 only those planes: exact test
  const again = new Map();
  for (let e = 0; e < K.length; e++) {
    if (!mixed.has(K[e])) continue; const c = Q[e * 4], t = Q[e * 4 + 1], X = c.b.pos, I = c.b.idx, i = I[t] * 3, j = I[t + 1] * 3, k = I[t + 2] * 3; plane(X, i, j, k); const n = tmp.slice(0, 3), u = Math.abs(n[1]) > 0.8 || Math.abs(n[0]) <= 0.7 ? 0 : 1, v = Math.abs(n[1]) > 0.8 || u ? 2 : 1, p = [[X[i + u], X[i + v]], [X[j + u], X[j + v]], [X[k + u], X[k + v]]];
    const T = { c, t, n, d: n[0] * X[i] + n[1] * X[i + 1] + n[2] * X[i + 2], p, look: Q[e * 4 + 2], A: Q[e * 4 + 3] / 2, x0: Math.min(p[0][0], p[1][0], p[2][0]), x1: Math.max(p[0][0], p[1][0], p[2][0]), y0: Math.min(p[0][1], p[1][1], p[2][1]), y1: Math.max(p[0][1], p[1][1], p[2][1]) };
    const l = planes.get(K[e]); l ? l.push(T) : planes.set(K[e], [T]);
  }
  for (const l of planes.values()) {
    if (l.length < 2) continue; l.sort((a, b) => a.x0 - b.x0);
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length && l[j].x0 < l[i].x1 - 0.01; j++) {
      const a = l[i], b = l[j]; if (a.look === b.look || Math.abs(a.d - b.d) > GAP || b.y0 > a.y1 - 0.01 || b.y1 < a.y0 + 0.01) continue;
      for (const q of [a, b]) { let m = again.get(q.c); if (!m) again.set(q.c, (m = new Set())); m.add(q.t); }
      const s = overlap(a.p, b.p); if (s > MIN) a.A > b.A * 1.01 || (a.A > b.A * 0.99 && a.t < b.t) ? hit(a, b, s) : hit(b, a, s);
    }
  }
  const list = []; for (const [c, m] of again) for (const t of m) list.push([c, t]); return list;
}
const ground = (T) => /^(sand|grass|asphalt|dirt)/.test(TILE_NAMES[T.c.b.fx[T.c.b.idx[T.t] * 4]]);
export function unflicker(w) {
  let total = 0, list, full = false; const log = w.data.unflickerLog;      // log = Map(cell → Map(corner → [x, y, z] steps)): what was moved, to do it again without searching
   const order = new Map([...w.cells.values()].map((c, i) => [c, i]));
  for (let pass = 0; pass < 10; pass++) {
    const lift = new Map(); list = samePlane(w, (a, b) => { if (pass > 1 && (a.c === b.c ? a.t > b.t : order.get(a.c) > order.get(b.c))) [a, b] = [b, a]; if (ground(b) && !ground(a)) b = a;      // sand and grass never move, only what lies on them
           // two pieces that keep rising together: only the later one goes on
      let m = lift.get(b.c); if (!m) lift.set(b.c, (m = new Map())); for (let q = 0; q < 3; q++) m.set(b.c.b.idx[b.t + q], b.n); }, list);
    let n = 0; for (const [c, m] of lift) {
      const I = c.b.idx, X = c.b.pos; for (let t = 0; t < I.length; t += 3) { const g = m.get(I[t]) || m.get(I[t + 1]) || m.get(I[t + 2]); if (g) for (let q = 0; q < 3; q++) if (!m.has(I[t + q])) m.set(I[t + q], g); }      // the whole flat piece moves together
      for (const [i, g] of m) { if (log) { if (!log.has(c)) log.set(c, new Map()); const l = log.get(c), o = l.get(i) || [0, 0, 0]; l.set(i, [o[0] + g[0], o[1] + g[1], o[2] + g[2]]); } for (let q = 0; q < 3; q++) X[i * 3 + q] += g[q] * LIFT; n++; }
    }
    total += n; if (!n) { if (full) break; full = true; list = undefined; } else if (pass > 1 && full) full = false;      // done: look once more at everything, a lifted piece may have met a new neighbour
  }
  w.data.unflicker = total;
}

/** Pictures smeared into long lines (a repeating material pulled much longer one way): lay them on again flat, in real metres. */
export const smeared = (b, t) => {      // → metres per tile both ways when the triangle is bad, else null
  const i = b.idx[t], j = b.idx[t + 1], q = b.idx[t + 2], X = b.pos, n = TILE_NAMES[b.fx[i * 4]], T = TILE[n]; if (!T || T.m === 1 || n === 'plain' || n === 'icons' || n === 'stripe' || n === 'soon') return null;
  const ex = X[j * 3] - X[i * 3], ey = X[j * 3 + 1] - X[i * 3 + 1], ez = X[j * 3 + 2] - X[i * 3 + 2], fx = X[q * 3] - X[i * 3], fy = X[q * 3 + 1] - X[i * 3 + 1], fz = X[q * 3 + 2] - X[i * 3 + 2], ee = ex * ex + ey * ey + ez * ez, ff = fx * fx + fy * fy + fz * fz, ef = ex * fx + ey * fy + ez * fz; if (ee * ff - ef * ef < 0.25) return null;
  const U = b.uvs, u1 = U[j * 2] - U[i * 2], v1 = U[j * 2 + 1] - U[i * 2 + 1], u2 = U[q * 2] - U[i * 2], v2 = U[q * 2 + 1] - U[i * 2 + 1], d = u1 * v2 - u2 * v1; if (Math.abs(d) < 1e-7) return [999, 999];
  const lu = Math.sqrt(Math.max(0, ee * v2 * v2 + ff * v1 * v1 - 2 * ef * v1 * v2)) / Math.abs(d), lv = Math.sqrt(Math.max(0, ff * u1 * u1 + ee * u2 * u2 - 2 * ef * u1 * u2)) / Math.abs(d); return Math.max(lu, lv) > T.m * 3.2 || Math.max(lu / lv, lv / lu) > 6 ? [lu, lv] : null;
};
export function unsmear(w) {
  let n = 0;
  for (const c of w.cells.values()) {
    const b = c.b, X = b.pos, I = b.idx;
    for (let t = 0; t < I.length; t += 3) {
      if (!smeared(b, t)) continue; n++; const [i, j, q] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], m = TILE[TILE_NAMES[b.fx[I[t] * 4]]].m;
      const nx = Math.abs((X[j + 1] - X[i + 1]) * (X[q + 2] - X[i + 2]) - (X[j + 2] - X[i + 2]) * (X[q + 1] - X[i + 1])), ny = Math.abs((X[j + 2] - X[i + 2]) * (X[q] - X[i]) - (X[j] - X[i]) * (X[q + 2] - X[i + 2])), nz = Math.abs((X[j] - X[i]) * (X[q + 1] - X[i + 1]) - (X[j + 1] - X[i + 1]) * (X[q] - X[i])), u = ny >= nx && ny >= nz ? 0 : nx > nz ? 2 : 0, v = ny >= nx && ny >= nz ? 2 : 1;
      for (let k = 0; k < 3; k++) { const o = I[t + k], N = b.vertexCount; for (let a = 0; a < 3; a++) { X.push(X[o * 3 + a]); b.nor.push(b.nor[o * 3 + a]); } b.uvs.push(X[o * 3 + u] / m, X[o * 3 + v] / m); for (let a = 0; a < 4; a++) { b.col.push(b.col[o * 4 + a]); b.fx.push(b.fx[o * 4 + a]); } I[t + k] = N; }
    }
  }
  w.data.unsmear = n;
}
