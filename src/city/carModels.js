// The big city's own cars. Runs after island/mods/vehicles.js and replaces its models by name. Front = +Z, wheels on y = 0.
// Every car = body() (a smooth shell over cross-sections S.rings) + cabin() (curved windows and roof standing on it) + wheel() x 4.
//   base = the whole car   near = only extra parts on top of it   far = lowCar(), a few boxes with the same outline and windows.
// Windows, lamps, rims and grilles are painted (paint/cars.js). Pure white paint takes the tint of w.put().
const PI = Math.PI, WHITE = 0xffffff, DARK = 0x33373d, PLASTIC = 0x555b63, CREAM = 0xf6ead0, YEL = 0xf7bb2f, CHROME_C = 0xd3dbe3;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const paint = (c, o) => ({ c, t: 'car_paint', vary: 0.01, ...o }), CHROME = paint(CHROME_C), GLASS = { t: 'car_win', vary: 0.01 };
const FRONT = [0, 0.5, 0.5, 1], REAR = [0.5, 0.5, 1, 1], SCREEN = [0, 0, 1, 0.5];                                  // panes of car_win
const bit = (i, j, w = 1) => [i / 4 + 0.006, 1 - (j + 1) / 4 + 0.006, (i + w) / 4 - 0.006, 1 - j / 4 - 0.006];
const BITS = { round: bit(0, 0), tail: bit(1, 0), lamp: bit(2, 0), tail2: bit(3, 0), grille: bit(0, 1, 2), mesh: bit(2, 1, 2), plate: bit(0, 2), vent: bit(1, 2), mirror: bit(2, 2), amber: bit(3, 2), checker: bit(0, 3, 2), sign: bit(2, 3, 2) };

// ---------------------------------------------------------------- smooth skins
/** Collects faces, turns each one outwards, shares normals between faces that meet at less than `crease` degrees. */
class Skin {
  constructor(b, crease = 50) { this.b = b; this.lim = Math.cos((crease * PI) / 180); this.F = []; this.at = new Map(); }
  /** P = 3 or 4 points round the face, UV the same, out = direction it must face (vector, or centre => vector). */
  face(P, UV, o, out) {
    const K = P.map((p) => p.map((v) => Math.round(v * 2000)).join()), keep = P.map((_, i) => i).filter((i) => K.indexOf(K[i]) === i); if (keep.length < 3) return;
    P = keep.map((i) => P[i]); UV = keep.map((i) => UV[i]); let k = keep.map((i) => K[i]);
    const c = [0, 1, 2].map((a) => P.reduce((s, p) => s + p[a], 0) / P.length), d = typeof out === 'function' ? out(c) : out; let n = P.length === 4 ? cross(sub(P[2], P[0]), sub(P[3], P[1])) : cross(sub(P[1], P[0]), sub(P[2], P[0])); if (Math.hypot(...n) < 1e-7) return;
    if (dot(n, d) < 0) { P = P.reverse(); UV = UV.reverse(); k = k.reverse(); n = n.map((v) => -v); }
    const f = { P, UV, K: k, n, u: unit(n), o }; this.F.push(f); for (const q of k) { if (!this.at.has(q)) this.at.set(q, []); this.at.get(q).push(f); }
  }
  /** rows[i][j] = points, uv(i, j) => [u, v], pick(i, j) => options of that cell (null = hole). */
  grid(rows, uv, pick, out) { for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < rows[i].length; j++) { const o = typeof pick === 'function' ? pick(i, j) : pick; if (o) this.face([rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]], [uv(i, j), uv(i, j + 1), uv(i + 1, j + 1), uv(i + 1, j)], o, out); } }
  end() {
    const made = new Map(), ids = new Map();
    for (const f of this.F) {
      if (!ids.has(f.o)) ids.set(f.o, ids.size);
      const I = f.P.map((p, n) => { const s = [0, 0, 0]; for (const h of this.at.get(f.K[n])) if (dot(h.u, f.u) > this.lim) for (let a = 0; a < 3; a++) s[a] += h.n[a]; const N = unit(s), id = `${f.K[n]}|${N.map((v) => Math.round(v * 60))}|${f.UV[n].map((v) => Math.round(v * 500))}|${ids.get(f.o)}`; if (!made.has(id)) made.set(id, this.b.vert(p, N, f.UV[n][0], f.UV[n][1], f.o, f.o.flat ? 1 : lerp(0.72, 1, clamp((p[1] - 0.15) / 0.5, 0, 1)))); return made.get(id); });
      this.b.tri(I[0], I[1], I[2]); if (I.length === 4) this.b.tri(I[0], I[2], I[3]);
    }
    return this.b;
  }
}

// ---------------------------------------------------------------- body
/** S: rings [[z, half width, height, crown], ...], R wheel radius, wheels [front z, rear z], sill, mid (height of the widest line), bow (how far nose and tail
 *  bulge), c paint, cover [[z0, z1], ...] = no top there (a cabin stands on it, or an open bed). */
const ringAt = (S, z) => { const r = S.rings; if (z <= r[0][0]) return r[0]; for (let i = 1; i < r.length; i++) if (z <= r[i][0]) { const t = (z - r[i - 1][0]) / (r[i][0] - r[i - 1][0]); return [z, lerp(r[i - 1][1], r[i][1], t), lerp(r[i - 1][2], r[i][2], t), lerp(r[i - 1][3] ?? 0.04, r[i][3] ?? 0.04, t)]; } return r[r.length - 1]; };
const midY = (S, top) => Math.min(S.mid, top - 0.12), TUCK = 0.075;
/** Side of the body at height y: how far out. */
const sideX = (S, z, y) => { const [, w, top] = ringAt(S, z), m = midY(S, top); return y < m ? lerp(w - TUCK, w, (y - S.sill) / (m - S.sill)) : y < top - 0.06 ? lerp(w, w - 0.015, (y - m) / (top - 0.06 - m)) : w - 0.015 - 0.075 * ((y - top + 0.06) / 0.06); };
/** Nose (s = 1) or tail (s = -1): z of the skin at x. */
const endZ = (S, s, x) => { const r = s > 0 ? S.rings[S.rings.length - 1] : S.rings[0]; return r[0] + s * S.bow * 0.75 * clamp(2 - (2 * Math.abs(x)) / r[1], 0, 1); };
/** Point i of n on the edge of a wheel opening, front (i = n) to back; t = metres further out. */
const archAt = (S, q, i, n, t = 0) => { const a = PI - (PI * i) / n, A = S.R + (S.gap || 0.055) + t; return [i % n ? S.R + Math.sin(a) * A : S.sill, q + Math.cos(a) * A]; };
function body(b, S) {
  S.rings.sort((p, q) => p[0] - q[0]); const k = new Skin(b, 48), P = S.p || (S.p = paint(S.c ?? WHITE)), half = S.R + (S.gap || 0.055), n = S.archN || 9, inside = (c) => [c[0], (c[1] - 0.55) * 0.9, 0];
  const R = S.rings.map(([z, w, top, cr = 0.04]) => ({ z, w, top, cr, m: midY(S, top) })), arch = [];
  for (const s of [1, -1]) {
    const mid = R.map((r) => [s * r.w, r.m, r.z]), low = [], V = (p, m) => [p[2] / 4, 0.04 + 0.32 * clamp((p[1] - S.sill) / (m - S.sill), 0, 1)];
    for (const r of R) if (!S.wheels.some((q) => Math.abs(r.z - q) < half + 0.02)) low.push([s * (r.w - TUCK), S.sill, r.z]);
    for (const q of S.wheels) { const lip = []; for (let i = 0; i <= n; i++) { const [y, z] = archAt(S, q, i, n); lip.push([s * (sideX(S, z, y) + (S.flare ?? 0.02)), y, z]); } low.push(...lip); arch.push([s, q, lip]); }
    low.sort((p, q) => p[2] - q[2]);
    for (let i = 0, j = 0; i < low.length - 1 || j < mid.length - 1;) { const far = (p, q) => (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2, li = i < low.length - 1 && (j === mid.length - 1 || far(low[i + 1], mid[j]) <= far(low[i], mid[j + 1])), T = li ? [low[i], low[i + 1], mid[j]] : [low[i], mid[j], mid[j + 1]]; k.face(T, T.map((p) => V(p, midY(S, ringAt(S, p[2])[2]))), S.low || P, [s, 0, 0]); li ? i++ : j++; }
    const sh = R.map((r) => [s * (r.w - 0.015), r.top - 0.06, r.z]), ed = R.map((r) => [s * (r.w - 0.09), r.top, r.z]), ce = R.map((r) => [0, r.top + r.cr, r.z]), v = [0.36, 0.45, 0.52, 0.96];
    k.grid([mid, sh, ed, ce], (i, j) => [R[j].z / 4, v[i]], (i, j) => (i === 2 && (S.cover || []).some(([p, q]) => R[j].z >= p - 1e-6 && R[j + 1].z <= q + 1e-6) ? null : i === 2 && S.hood ? S.hood : P), inside);
  }
  for (const s of [1, -1]) {
    const r = s > 0 ? R[R.length - 1] : R[0], fx = [1, 0.5, -0.5, -1], row = (w, y, bw, up = 0) => fx.map((f) => [f * w, y + up * (1 - Math.abs(f)), r.z + s * S.bow * bw * (1 - f * f)]);
    const G = [row(r.w - TUCK, S.sill, 0.7), row(r.w, r.m, 1), row(r.w - 0.015, r.top - 0.06, 0.8), row(r.w - 0.09, r.top, 0, r.cr)], v = [0.04, 0.36, 0.45, 0.52];
    k.grid(G, (i, j) => [G[i][j][0] / 4, v[i]], P, [0, 0, s]); k.face([G[3][1], [0, r.top + r.cr, r.z], G[3][2]], [[0, 0.52], [0.05, 0.53], [0.1, 0.52]], P, [0, 0, s]);
  }
  k.end(); const D = { c: DARK, ao: 0.7 };
  for (const [s, q, lip] of arch) for (let i = 0; i < n; i++) { const p = lip[i], r = lip[i + 1], g = [p, r, [r[0] - s * 0.34, r[1], r[2]], [p[0] - s * 0.34, p[1], p[2]]]; b.quad(...(s > 0 ? g : g.reverse()), D); void q; }
  const e = S.rings[S.rings.length - 1][0], w = S.rings[S.rings.length >> 1][1]; b.box(0, S.sill - 0.03, 0, 2 * w - 0.62, S.under || S.R * 2 + 0.02 - S.sill, 2 * e - 0.3, { ...D, no: 'tns' });
  const Q = [-e, S.wheels[1] - half, S.wheels[1] + half, S.wheels[0] - half, S.wheels[0] + half, e]; for (const i of [0, 2, 4]) { const x = w - TUCK - 0.05; b.quad([-x, S.sill, Q[i]], [x, S.sill, Q[i]], [x, S.sill, Q[i + 1]], [-x, S.sill, Q[i + 1]], D); }
}
/** Open box in the top of the body (pickup bed, jeep tub). */
function tub(b, S, z0, z1, floor, t, o, oFloor = o) {
  const w0 = ringAt(S, z0)[1], w1 = ringAt(S, z1)[1], x0 = w0 - t, x1 = w1 - t, y = ringAt(S, (z0 + z1) / 2)[2], P = S.p; b.quad([-x0, floor, z1], [x1, floor, z1], [x0, floor, z0], [-x0, floor, z0], oFloor);
  b.quad([x1, floor, z1], [-x1, floor, z1], [-x1, y, z1], [x1, y, z1], o).quad([-x0, floor, z0], [x0, floor, z0], [x0, y, z0], [-x0, y, z0], o).quad([x0, floor, z0], [x1, floor, z1], [x1, y, z1], [x0, y, z0], o).quad([-x1, floor, z1], [-x0, floor, z0], [-x0, y, z0], [-x1, y, z1], o);
  const E = (s, z, w) => [s * (w - 0.09), y, z]; for (const s of [1, -1]) { const g = [[s * x1, y, z1], E(s, z1, w1), E(s, z0, w0), [s * x0, y, z0]]; b.quad(...(s > 0 ? g : g.reverse()), { ...P, uv: [0, 0.52, 1, 0.56] }); }
}

// ---------------------------------------------------------------- cabin
/** C: y0, y1, zf [bottom, top] windscreen, zb [bottom, top] rear, w [bottom, top], r corner, bow, dome; sides = [['f' | 'r' | 'p', share, columns], ...] from the front
 *  (f / r = window with / without steering wheel, p = painted panel), sideL = other list for the -X side; back 'p' = no rear window. */
const cabAt = (C, kind, a, t) => { const w = lerp(C.w[0], C.w[1], t ** 1.5), r = C.r ?? 0.1, bow = C.bow ?? 0.12, bb = 0.06, b = 0.035 * Math.sin(PI * t) * (C.y1 - C.y0) * 2, zf = lerp(C.zf[0], C.zf[1], t) + b, zb = lerp(C.zb[0], C.zb[1], t) - b * 0.6, y = lerp(C.y0, C.y1, t);
  if (kind === 'f') { const q = 1 - 2 * a; return [q * (w - r), y, zf - bow * q * q]; } if (kind === 'b') { const q = 2 * a - 1; return [q * (w - r), y, zb + bb * q * q]; }
  return [(kind === 'r' ? 1 : -1) * w, y, lerp(zf - bow - r * 0.8, zb + bb + r * 0.8, a)]; };
function cabin(b, C) {
  const k = new Skin(b, C.crease || 40), P = C.p || (C.p = paint(C.c ?? WHITE)), T = C.roof === undefined ? P : paint(C.roof), ts = [0, 0.5, 1], mz = (C.zf[1] + C.zb[1]) / 2, my = (C.y0 + C.y1) / 2, out = (c) => [c[0], (c[1] - my) * 0.5, (c[2] - mz) * 0.35];
  const pv = (p) => [p[2] / 4 + p[0] / 9, 0.4 + 0.1 * clamp((p[1] - C.y0) / (C.y1 - C.y0), 0, 1)], ring = [];
  const pane = (kind, a0, a1, n, cell, dir) => { const rows = ts.map((t) => Array.from({ length: n + 1 }, (_, i) => cabAt(C, kind, lerp(a0, a1, i / n), t))); k.grid(rows, (i, j) => (cell ? [lerp(cell[0], cell[2], j / n), lerp(cell[1], cell[3], ts[i])] : pv(rows[i][j])), cell ? (C.glass || (C.glass = { ...GLASS, c: C.c ?? WHITE })) : P, dir); return rows; };
  const sides = (kind) => { const L = (kind === 'l' && C.sideL) || C.sides, sum = L.reduce((s, q) => s + q[1], 0); let a = 0; const z = []; for (const [t, share, n = t === 'p' ? 1 : 2] of L) { const e = a + share / sum; pane(kind, a, e, n, t === 'p' ? null : t === 'f' ? FRONT : REAR, [kind === 'r' ? 1 : -1, 0, 0]); for (let i = 0; i < n; i++) z.push(lerp(a, e, i / n)); a = e; } z.push(1); return z; };
  pane('f', 0, 1, C.cols || 4, SCREEN, [0, 0.2, 1]); pane('b', 0, 1, 2, C.back === 'p' ? null : SCREEN, [0, 0.2, -1]); const zr = sides('r'), zl = sides('l');
  for (const [p, q] of [[['f', 0], ['r', 0]], [['f', 1], ['l', 0]], [['b', 1], ['r', 1]], [['b', 0], ['l', 1]]]) { const rows = ts.map((t) => [cabAt(C, ...p, t), cabAt(C, ...q, t)]); k.grid(rows, (i, j) => pv(rows[i][j]), P, out); }
  // roof: round edge, then a gentle dome
  const nf = C.cols || 4, nb = 2; for (let i = 0; i <= nf; i++) ring.push(cabAt(C, 'f', 1 - i / nf, 1)); for (const a of zr) ring.unshift(cabAt(C, 'r', a, 1)); for (const a of zl) ring.push(cabAt(C, 'l', a, 1)); for (let i = 0; i <= nb; i++) ring.push(cabAt(C, 'b', i / nb, 1)); ring.push(ring[0]);
  const h = C.dome ?? 0.1, hx = C.w[1], z0 = C.zb[1] + 0.5 * hx, z1 = C.zf[1] - 0.5 * hx, e = C.edge ?? 0.07, inn = (p) => [p[0] * (1 - e / hx), C.y1 + h * 0.62, mz + (p[2] - mz) * (1 - e / Math.abs(C.zf[1] - mz))], top = (p) => [0, C.y1 + h, z0 < z1 ? clamp(p[2], z0, z1) : mz];
  const G = [ring, ring.map(inn), ring.map(top)]; k.grid(G, (i, j) => [G[i][j][2] / 4 + G[i][j][0] / 9, [0.5, 0.6, 0.95][i]], T, (c) => [c[0] * 0.3, 1, (c[2] - mz) * 0.1]); return k.end();
}

// ---------------------------------------------------------------- wheels
const spins = (b, x, y, z, fn) => { const s = b.vertexCount, M = b.M, q = (i) => M[i] * x + M[i + 1] * y + M[i + 2] * z + M[i + 3]; fn(); (b.spin = b.spin || []).push([s, b.vertexCount, q(0), q(4), q(8)]); };
const TYRE = { t: 'car_tyre', flat: 1 }, RIM = { t: 'car_rim', flat: 1 }, rimCell = (n) => [(n & 1) / 2, n < 2 ? 0.5 : 0, (n & 1) / 2 + 0.5, n < 2 ? 1 : 0.5];
/** x = outer side of the tyre, s = +1 / -1 which way it looks, W = { w width, seg, rim 0..3, white, dish } */
function wheel(b, x, y, z, r, s, W) {
  const n = W.seg || 22, w = W.w || 0.21, q = W.k || 0.68, P = (R, dx, i) => { const a = ((i + 0.5) / n) * 2 * PI; return [x - s * dx, y + Math.sin(a) * R, z + Math.cos(a) * R]; }, row = (R, dx) => Array.from({ length: n + 1 }, (_, i) => P(R, dx, i % n));
  const k = new Skin(b, 100), v = [0.02, 0.5, W.white ? 0.99 : 0.75], G = [row(r, w), row(r, 0.035), row(r * q, 0)], c = [x - s * w * 0.6, y, z]; k.grid(G, (i, j) => [(j / n) * 2, i === 2 ? v[2] : i === 1 ? (W.white ? 0.76 : 0.5) : v[0]], TYRE, (p) => sub(p, c)); k.end();
  const [u0, v0, u1, v1] = rimCell(W.rim || 0), d = new Skin(b, 80), cu = (u0 + u1) / 2, cv = (v0 + v1) / 2, f = (u1 - u0) * 0.49, D = W.dish ?? 0.035, O = [x - s * D, y, z]; for (let i = 0; i < n; i++) { const g = [i, i + 1].map((j) => ((j + 0.5) / n) * 2 * PI); d.face([P(r * q, 0, i), P(r * q, 0, i + 1), O], [...g.map((a) => [cu + Math.cos(a) * f, cv + Math.sin(a) * f]), [cu, cv]], RIM, [s, 0, 0]); } d.end();
}
function wheelTrim(b, x, y, z, r, s, W) { const q = (W.k || 0.68) * r, c = W.cap || CHROME; b.push().move(x, y, z).rotZ((-s * PI) / 2); b.rotY((W.seg || 22) % 4 ? 0 : PI / W.seg); b.lathe(0, 0, 0, [[q * 1.06, -0.004], [q * 1.0, 0.016], [q * 0.92, 0.01], [q * 0.88, -0.03]], { seg: W.seg || 22, ...CHROME }); { const k = [5, 0, 0, 10][W.rim || 0]; for (let i = 0; i < k; i++) { b.push().rotY((i / k) * 2 * PI + (k === 5 ? PI / 2 : 0)); b.box(0, -0.03, q * 0.55, k === 5 ? q * 0.26 : q * 0.09, 0.034, q * 0.74, { c: i ? 0xd5dce3 : 0xbfc8d1, no: 'b' }); b.pop(); } } b.lathe(0, 0, 0, [[r * 0.965, -0.03], [r * 0.93, 0.004], [r * 0.84, 0.012], [q * 1.08, 0.0]], { seg: W.seg || 18, c: 0x3a3d42 }); b.lathe(0, 0, 0, [[q * 0.24, -0.035], [q * 0.2, 0.004], [0, 0.012]], { seg: 7, ...c }); b.pop(); }
const wheels = (b, S, near) => { for (const z of S.wheels) for (const s of [1, -1]) { const x = s * (ringAt(S, z)[1] + (S.out ?? 0.012)); spins(b, x, S.R, z, () => (near ? wheelTrim : wheel)(b, x, S.R, z, S.R, s, S.W || {})); } };

// ---------------------------------------------------------------- parts
/** Small plate with a slanted rim, looking along +z before ry: lamps, grilles, handles. 10 triangles, 2 when d = 0. */
function chip(b, x, y, z, w, h, d, ry, o = {}, rim = o, e = 0.012) {
  b.push().move(x, y, z); if (ry) b.rotY(ry); if (o.tilt) b.rotX(o.tilt); const X = w / 2, Y = h / 2, i = d ? e : 0, a = [[-X, -Y, 0], [X, -Y, 0], [X, Y, 0], [-X, Y, 0]], f = [[-X + i, -Y + i, d], [X - i, -Y + i, d], [X - i, Y - i, d], [-X + i, Y - i, d]];
  b.quad(...f, o); if (d) for (let n = 0; n < 4; n++) { const m = (n + 1) % 4; b.quad(a[n], a[m], f[m], f[n], { ...rim, uv: rim.t === 'car_paint' ? [0, 0.3, 0.05, 0.4] : rim.uv }); } return b.pop();
}
const B = (name, o) => ({ t: 'car_bits', uv: BITS[name], ...o }), RIMMED = { ...CHROME };
/** On nose (s = 1) or tail (s = -1), following its curve. */
const onEnd = (b, S, s, x, y, w, h, d, o, rim) => { const e = 0.05, yaw = Math.atan2(endZ(S, s, x + e) - endZ(S, s, x - e), 2 * e); chip(b, x, y, Math.max(...[0, w * 0.5].map((q) => s * endZ(S, s, Math.max(0, Math.abs(x) - q)))) * s + s * (S.lift || (d ? 0 : 0.008)) - s * (x ? 0.012 : 0), w, h, d, s > 0 ? -yaw : PI - yaw, o, rim); };
const pair = (fn) => { fn(1); fn(-1); };
const roundLamp = (b, S, x, y, r, o = {}) => pair((s) => { b.push().move(s * x, y, endZ(S, 1, x) - 0.055).rotY(s * 0.16).rotX(PI / 2); b.lathe(0, 0, 0, [[r * 1.2, 0], [r * 1.14, 0.06], [r * 0.96, 0.085]], { seg: 16, ...(o.ring || S.p) }); b.disc(0, 0.08, 0, r * 0.99, { seg: 16, t: 'car_bits', uv: BITS.round, glow: 0.15 }); b.pop(); });
/** Bumper round nose or tail. */
function bumper(b, S, s, y0, y1, o = CHROME, out = 0.05) {
  const e = Math.abs(s > 0 ? S.rings[S.rings.length - 1][0] : S.rings[0][0]), w = (d) => ringAt(S, s * (e - d))[1] - 0.045, R = [[w(0.34), e - 0.34, 0.35], [w(0.1) + 0.01, e - 0.1, 0.9], [w(0) - 0.04, e + 0.015, 1], [w(0) * 0.5, e + S.bow * 0.75, 1]], P = [...R, ...R.slice(0, 3).reverse().map(([x, z, k]) => [-x, z, k])];
  const N = P.map((_, i) => { const p = P[Math.max(0, i - 1)], q = P[Math.min(P.length - 1, i + 1)]; return unit([q[1] - p[1], -(q[0] - p[0]), 0]); }), G = [[0, y0], [1, y0 + 0.025], [1, y1 - 0.025], [0, y1]].map(([f, y]) => P.map(([x, z, g], i) => [x + N[i][0] * out * f * g, y, s * (z + N[i][1] * out * f * g)])), k = new Skin(b, 65), v = [0.12, 0.3, 0.44, 0.6];
  k.grid(G, (i, j) => [G[i][j][0] / 4, v[i]], o, (c) => [c[0] * 0.4, (c[1] - (y0 + y1) / 2) * 6, s]); k.end();
}
/** Strip lying on the side: from z0 to z1 between heights, both sides. */
const strip = (b, S, zs, y0, y1, o, off = 0.008) => pair((s) => { for (let i = 0; i + 1 < zs.length; i++) { const p = (z, y) => [s * (sideX(S, z, y) + off), y, z], a = zs[i], c = zs[i + 1], g = [p(a, y0), p(c, y0), p(c, y1), p(a, y1)]; b.quad(...(s > 0 ? [g[1], g[0], g[3], g[2]] : g), o); } });
/** Taxi squares along the side. */
const checker = (b, S) => pair((s) => { const n = 7, z = (i) => lerp(1.2, -1.72, i / n), p = (q, y) => [s * (sideX(S, q, y) + 0.008), y, q]; for (let i = 0; i < n; i++) { const [a, c] = s > 0 ? [z(i), z(i + 1)] : [z(i + 1), z(i)]; b.quad(p(a, 0.75), p(c, 0.75), p(c, 0.835), p(a, 0.835), { t: 'car_bits', uv: BITS.checker }); } });
/** Painted line along the bonnet, following its curve. */
const bonnetLine = (b, S, x, w, zs, o) => { const L = zs.map((z) => { const [, hw, t, c = 0.04] = ringAt(S, z); return [z, t + c * (1 - Math.abs(x) / (hw - 0.09)) + 0.008]; }); for (let i = 0; i + 1 < L.length; i++) b.quad([x - w, L[i + 1][1], L[i + 1][0]], [x + w, L[i + 1][1], L[i + 1][0]], [x + w, L[i][1], L[i][0]], [x - w, L[i][1], L[i][0]], { ...o, uv: [0, 0.8, 0.1, 0.95] }); };
const SEAM = { c: 0x3a3f47, ao: 0.8 };
/** Door gaps: upright dark lines. */
const seams = (b, S, zs, y0 = S.sill + 0.05) => { for (const z of zs) { const [, , top] = ringAt(S, z), m = midY(S, top); strip(b, S, [z - 0.007, z + 0.007], y0, m, SEAM, 0.005); strip(b, S, [z - 0.007, z + 0.007], m, top - 0.06, SEAM, 0.005); } };
const handles = (b, S, zs, y, o = CHROME) => { for (const z of zs) pair((s) => chip(b, s * sideX(S, z, y), y, z, 0.17, 0.04, 0.03, (s * PI) / 2, { ...o, uv: [0, 0.4, 0.05, 0.52] })); };
const mirrors = (b, x, y, z, o = paint(WHITE), k = 1) => pair((s) => { b.bar([s * (x - 0.03), y - 0.03, z + 0.02], [s * (x + 0.06), y + 0.01, z], 0.03, { c: PLASTIC, ends: false }); b.box(s * (x + 0.085), y + 0.035 * k - 0.065 * k * k, z, 0.17 * k, 0.13 * k * k, 0.09, { ...o, bevel: 0.032, uv: [0, 0.3, 0.05, 0.5] }); chip(b, s * (x + 0.085), y + 0.035 * k, z - 0.047, 0.12 * k, 0.095 * k * k, 0, PI, B('mirror')); });
const plates = (b, S, y0, y1) => { onEnd(b, { ...S, lift: 0.052 }, 1, 0, y0, 0.34, 0.11, 0, B('plate')); onEnd(b, { ...S, lift: S.lift || 0.012 }, -1, 0, y1, 0.34, 0.12, 0.012, B('plate'), CHROME); };
const exhaust = (b, S, x, y = S.sill - 0.02) => { const z = S.rings[0][0]; b.push().move(x, y, z + 0.12).rotX(-PI / 2); b.lathe(0, 0, 0, [[0.032, 0], [0.036, 0.19], [0.026, 0.19], [0.022, 0.12]], { seg: 7, ...CHROME }); b.pop(); };
const wipers = (b, C) => { for (const [a, e] of [[0.36, 0.12], [0.72, 0.48]]) { const p = cabAt(C, 'f', a, 0.05), q = cabAt(C, 'f', e, 0.16); for (const v of [p, q]) v[2] += 0.028; b.bar(p, q, 0.014, { c: 0x3c4148, ends: false }); } };
/** Round lip over the wheel openings. */
const lips = (b, S, o, t = 0.06, out = 0.035) => { const n = S.archN || 9; for (const q of S.wheels) pair((s) => { const row = (R, dx) => Array.from({ length: n + 1 }, (_, i) => { const [y, z] = archAt(S, q, i, n, R); return [s * (sideX(S, z, Math.min(y, S.mid)) + (S.flare ?? 0.02) + dx), y, z]; }), k = new Skin(b, 70), G = [row(-0.004, 0), row(0.012, out), row(t, out * 0.7), row(t + 0.015, -0.015)]; k.grid(G, (i, j) => [j / 9, 0.2 + i * 0.1], o, (c) => [s * 3, (c[1] - S.R) * 0.5, 0]); k.end(); }); };
const steering = (b, x, y, z, tilt) => { b.push().move(x, y, z).rotX(tilt); b.tube(Array.from({ length: 8 }, (_, i) => [Math.cos((i * PI) / 4) * 0.17, 0, Math.sin((i * PI) / 4) * 0.17]), 0.02, { seg: 3, closed: true, c: DARK }); b.bar([-0.16, 0, 0], [0.16, 0, 0], 0.03, { c: DARK }); b.bar([0, 0, 0], [0, -0.2, 0], 0.035, { c: DARK, ends: false }); b.pop(); };
const seat = (b, x, y, z, w, c, back = 0.58) => { b.box(x, y, z, w, 0.17, 0.46, { c, no: 'bn' }); b.push().move(x, y + 0.1, z - 0.24).rotX(-0.16).box(0, 0, 0, w, back, 0.15, { c, bevel: 0.06, no: 'b' }).pop(); };
/** Fat banana, ends bent up, lying along Z. */
function banana(b, x, y, z, L, r, seg, n) { const p = [], R = L * 0.62; for (let i = 0; i <= n; i++) { const a = lerp(-0.95, 0.95, i / n); p.push([x, y + R - Math.cos(a) * R + r, z + Math.sin(a) * R]); } b.tube(p, (t) => r * (0.3 + 0.7 * Math.sin(PI * clamp(t, 0.05, 0.95)) ** 0.55), { seg, ...paint(0xffd23e) }); for (const i of [0, n]) { if (seg < 6) break; const q = p[i], s = i ? 1 : -1; b.tube([[x, q[1] - 0.03, q[2] - s * 0.02], [x, q[1] + r * 0.8, q[2] + s * r * 0.4]], r * 0.34, { seg: 5, c: 0x7a5a34 }); } }

// ---------------------------------------------------------------- far copy
/** Outline of the same car in at most 60 triangles. */
function lowCar(b, S, cabs, o = {}) {
  const r = S.rings, n = r.length, pick = (o.rings || [0, Math.round(n * 0.35), Math.round(n * 0.7), n - 1]).map((i) => r[i]), P = S.p, e = S.sill;
  for (let i = 0; i + 1 < pick.length; i++) { const [z0, w0, y0] = pick[i], [z1, w1, y1] = pick[i + 1]; b.quad([w1, e, z1], [w0, e, z0], [w0 - 0.03, y0, z0], [w1 - 0.03, y1, z1], { ...P, uv: [0, 0.05, 0.4, 0.5] }).quad([-w0, e, z0], [-w1, e, z1], [-w1 + 0.03, y1, z1], [-w0 + 0.03, y0, z0], { ...P, uv: [0, 0.05, 0.4, 0.5] }).quad([-w1 + 0.03, y1, z1], [w1 - 0.03, y1, z1], [w0 - 0.03, y0, z0], [-w0 + 0.03, y0, z0], { ...P, uv: [0, 0.6, 0.4, 0.8] }); }
  for (const s of [1, -1]) { const [z, w, y] = s > 0 ? pick[pick.length - 1] : pick[0]; b.quad([-s * w, e, z], [s * w, e, z], [s * w, y, z], [-s * w, y, z], { ...P, uv: [0, 0.05, 0.4, 0.45] }); }
  for (const C of cabs) {
    const q = (x, i, z) => [x * C.w[i], i ? C.y1 + (C.dome ?? 0.1) * 0.6 : C.y0 - 0.03, z[i]], G = C.glass || C.p, win = C.sides[0][0] !== 'p', uv = win ? [0.08, 0.5, 0.92, 1] : [0, 0.4, 0.4, 0.5], zf = C.zf, zb = C.zb, bk = C.back === 'p' ? { ...C.p, uv: [0, 0.4, 0.4, 0.5] } : { ...G, uv: SCREEN };
    let a = 0; for (const [kind, e] of o.side || [[win ? 'w' : 'p', 1]]) { const m = (x, i, t) => { const p = q(x, i, zf), r = q(x, i, zb); return [p[0], p[1], lerp(p[2], r[2], t)]; }, O = kind === 'p' ? { ...C.p, uv: [0, 0.4, 0.4, 0.5] } : { ...G, uv: kind === 'f' ? REAR : uv }; b.quad(m(1, 0, a), m(1, 0, e), m(1, 1, e), m(1, 1, a), O).quad(m(-1, 0, e), m(-1, 0, a), m(-1, 1, a), m(-1, 1, e), O); a = e; }
    b.quad(q(-1, 0, zf), q(1, 0, zf), q(1, 1, zf), q(-1, 1, zf), win ? { ...G, uv: SCREEN } : bk).quad(q(1, 0, zb), q(-1, 0, zb), q(-1, 1, zb), q(1, 1, zb), bk).quad(q(-1, 1, zf), q(1, 1, zf), q(1, 1, zb), q(-1, 1, zb), { ...(C.roof === undefined ? C.p : paint(C.roof)), uv: [0, 0.6, 0.4, 0.9] });
  }
  for (const z of S.wheels) pair((s) => { const x = s * (ringAt(S, z)[1] + 0.02), st = b.vertexCount; for (let i = 0; i < 6; i++) { const a = ((i + 0.5) / 6) * 2 * PI * -s; b.vert([x, S.R + Math.sin(a) * S.R, z + Math.cos(a) * S.R], [s, 0, 0], 0, 0, { c: 0x5a5e65 }); } for (let i = 1; i < 5; i++) b.tri(st, st + i, st + i + 1); });
}

// ---------------------------------------------------------------- the cars
/** D: { S, C: [cabins], base(b), near(b), far(b), solids } */
function car(w, name, D) {
  const S = D.S, C = D.C || []; S.p = paint(S.c ?? WHITE);
  w.prefab(name, { base: (b) => { body(b, S); for (const c of C) cabin(b, c); wheels(b, S, false); if (D.base) D.base(b); }, near: (b) => { wheels(b, S, true); D.near(b); }, far: (b) => { lowCar(b, S, C, D.low); if (D.far) D.far(b); }, solids: D.solids });
}
const TWO = [['f', 0.52], ['r', 0.48]];

function smallCars(w) {
  { const S = { sill: 0.23, mid: 0.76, R: 0.34, wheels: [1.31, -1.27], bow: 0.05, c: YEL, cover: [[-1.25, 0.7]], W: { rim: 2 }, rings: [[2.05, 0.71, 0.7], [1.97, 0.8, 0.79], [1.74, 0.87, 0.86], [0.7, 0.89, 0.95], [-1.25, 0.89, 0.97], [-1.72, 0.87, 0.95], [-1.96, 0.8, 0.9], [-2.05, 0.71, 0.81]] };
    const C = { y0: 0.93, y1: 1.4, zf: [0.98, 0.34], zb: [-1.5, -0.98], w: [0.8, 0.65], sides: TWO, c: YEL };
    car(w, 'taxi', { S, C: [C], base: (b) => { b.box(0, 1.47, -0.3, 0.6, 0.17, 0.2, { t: 'car_bits', uv: BITS.sign, glow: 0.3, no: 'b' }); onEnd(b, S, 1, 0, 0.6, 0.66, 0.2, 0, B('grille')); pair((s) => onEnd(b, S, -1, s * 0.52, 0.68, 0.3, 0.15, 0, B('tail2'))); bumper(b, S, 1, 0.27, 0.44); },
      near: (b) => { bumper(b, S, -1, 0.28, 0.46); roundLamp(b, S, 0.53, 0.61, 0.105); checker(b, S); seams(b, S, [0.84, -0.18, -0.98]); handles(b, S, [0, -0.8], 0.7); mirrors(b, 0.81, 1.0, 0.66, paint(YEL)); plates(b, S, 0.36, 0.55); exhaust(b, S, -0.5); wipers(b, C); b.box(0, 1.445, -0.3, 0.68, 0.03, 0.26, { ...CHROME, no: 'b' }); },
      solids: [[-0.89, 0.15, -2.1, 0.89, 0.96, 2.1], [-0.72, 0.96, -1.2, 0.72, 1.5, 0.6]] }); }
  { const S = { sill: 0.23, mid: 0.75, R: 0.33, wheels: [1.12, -1.1], bow: 0.07, cover: [[-1.6, 0.62]], W: { rim: 1, w: 0.19 }, rings: [[1.72, 0.64, 0.66, 0.06], [1.65, 0.74, 0.77, 0.07], [1.45, 0.81, 0.87, 0.07], [0.62, 0.85, 0.96], [-1.2, 0.85, 0.97], [-1.6, 0.8, 0.95], [-1.72, 0.7, 0.86]] };
    const C = { y0: 0.94, y1: 1.36, zf: [0.9, 0.38], zb: [-1.66, -1.3], w: [0.77, 0.62], dome: 0.12, edge: 0.1, r: 0.13, sides: [['f', 0.55], ['r', 0.45]], roof: CREAM };
    car(w, 'car_compact', { S, C: [C], base: (b) => { onEnd(b, S, 1, 0, 0.5, 0.5, 0.13, 0, B('mesh')); pair((s) => onEnd(b, S, -1, s * 0.5, 0.7, 0.17, 0.2, 0, B('tail'))); bumper(b, S, 1, 0.26, 0.41, paint(CREAM)); },
      near: (b) => { bumper(b, S, -1, 0.27, 0.42, paint(CREAM)); roundLamp(b, S, 0.47, 0.64, 0.125); seams(b, S, [0.68, -0.42]); handles(b, S, [-0.24], 0.74); mirrors(b, 0.78, 1.0, 0.58, paint(CREAM)); plates(b, S, 0.335, 0.55); exhaust(b, S, 0.42); wipers(b, C); strip(b, S, [0.62, -0.62], 0.4, 0.44, CHROME, 0.012); },
      solids: [[-0.85, 0.15, -1.75, 0.85, 0.96, 1.75], [-0.7, 0.96, -1.5, 0.7, 1.48, 0.6]] }); }
  { const S = { sill: 0.24, mid: 0.79, R: 0.35, wheels: [1.38, -1.34], bow: 0.05, cover: [[-1.98, 0.75]], W: { rim: 0 }, rings: [[2.14, 0.72, 0.74], [2.06, 0.82, 0.83], [1.82, 0.88, 0.91], [0.75, 0.905, 1.0], [-1.6, 0.905, 1.02], [-1.98, 0.86, 1.01], [-2.14, 0.76, 0.93]] };
    const C = { y0: 0.98, y1: 1.44, zf: [1.06, 0.42], zb: [-2.06, -1.7], w: [0.82, 0.67], sides: [['f', 0.36], ['r', 0.34, 1], ['r', 0.3]] };
    car(w, 'car_family', { S, C: [C], base: (b) => { onEnd(b, S, 1, 0, 0.64, 0.74, 0.19, 0, B('grille')); pair((s) => { onEnd(b, S, -1, s * 0.62, 0.8, 0.15, 0.27, 0, B('tail2')); onEnd(b, S, 1, s * 0.56, 0.66, 0.28, 0.17, 0, B('lamp')); }); bumper(b, S, 1, 0.27, 0.45, paint(0x6a717a)); },
      near: (b) => { bumper(b, S, -1, 0.28, 0.46, paint(0x6a717a)); pair((s) => { onEnd(b, S, 1, s * 0.56, 0.66, 0.31, 0.2, 0.035, B('lamp', { glow: 0.12 }), CHROME); b.bar([s * 0.56, 1.585, 0.2], [s * 0.56, 1.585, -1.6], 0.035, CHROME); for (const z of [0.1, -0.7, -1.5]) b.box(s * 0.56, 1.5, z, 0.03, 0.08, 0.07, { c: PLASTIC, no: 'tb' }); }); seams(b, S, [0.92, 0.0, -0.92]); handles(b, S, [0.16, -0.72], 0.8); mirrors(b, 0.83, 1.06, 0.72); plates(b, S, 0.36, 0.56); exhaust(b, S, -0.52); wipers(b, C); strip(b, S, [0.85, -0.8], 0.42, 0.48, { c: PLASTIC }, 0.014); },
      solids: [[-0.9, 0.15, -2.18, 0.9, 1.01, 2.18], [-0.74, 1.01, -1.95, 0.74, 1.56, 0.7]] }); }
  { // long low coupe with a painted stripe and a small wing
    const S = { sill: 0.17, mid: 0.73, R: 0.32, wheels: [1.32, -1.3], bow: 0.08, flare: 0.035, cover: [[-1.3, 0.35]], W: { rim: 3, w: 0.26, k: 0.74 }, rings: [[2.03, 0.72, 0.53, 0.03], [1.95, 0.83, 0.66, 0.03], [1.7, 0.9, 0.8, 0.0], [1.2, 0.92, 0.86, -0.02], [0.35, 0.89, 0.85], [-0.7, 0.9, 0.87], [-1.3, 0.93, 0.91], [-1.92, 0.88, 0.88], [-2.08, 0.75, 0.78]] };
    const C = { y0: 0.83, y1: 1.13, zf: [0.78, -0.02], zb: [-1.72, -0.72], w: [0.77, 0.58], dome: 0.08, r: 0.14, sides: [['f', 0.6], ['r', 0.4]] };
    car(w, 'car_sport', { S, C: [C], base: (b) => { onEnd(b, S, 1, 0, 0.33, 0.95, 0.17, 0, B('mesh')); pair((s) => { onEnd(b, S, -1, s * 0.52, 0.71, 0.34, 0.11, 0, B('tail2')); b.box(s * 0.6, 0.88, -1.86, 0.05, 0.13, 0.12, { c: PLASTIC, no: 'tb' }); }); onEnd(b, S, -1, 0, 0.32, 1.1, 0.18, 0, B('vent')); b.push().move(0, 1.0, -1.9).rotX(-0.12).box(0, 0, 0, 1.5, 0.035, 0.26, { ...S.p, uv: [0, 0.4, 0.4, 0.5] }).pop(); },
      near: (b) => { for (const x of [-0.16, 0.16]) bonnetLine(b, S, x, 0.09, [0.72, 1.2, 1.7, 1.95, 2.03], paint(CREAM));
        pair((s) => { chip(b, s * 0.66, 0.6, 1.99, 0.27, 0.12, 0.03, s * 0.42, B('lamp', { glow: 0.12, tilt: -0.45 }), { c: PLASTIC }); chip(b, s * (sideX(S, -0.72, 0.55)), 0.56, -0.74, 0.3, 0.16, 0.012, (s * PI) / 2, B('vent')); exhaust(b, S, s * 0.42, 0.24); }); seams(b, S, [0.62, -0.5]); handles(b, S, [-0.34], 0.7, { c: PLASTIC }); mirrors(b, 0.79, 0.87, 0.42); wipers(b, C); lips(b, S, S.p, 0.05, 0.02); strip(b, S, [0.85, 0, -0.85], 0.17, 0.25, { c: PLASTIC }, 0.02); onEnd(b, S, -1, 0, 0.53, 0.34, 0.11, 0.012, B('plate'), CHROME); },
      solids: [[-0.92, 0.1, -2.12, 0.92, 0.86, 2.12], [-0.68, 0.86, -1.4, 0.68, 1.19, 0.4]] }); }
  { const D2 = paint(0x59606a), S = { sill: 0.32, mid: 0.9, R: 0.39, wheels: [1.4, -1.36], bow: 0.05, cover: [[-1.95, 0.75]], out: 0.02, W: { rim: 0, w: 0.25 }, rings: [[2.14, 0.78, 0.9], [2.06, 0.88, 1.0], [1.85, 0.92, 1.06], [0.75, 0.935, 1.13], [-1.55, 0.935, 1.14], [-1.95, 0.9, 1.13], [-2.12, 0.82, 1.06]] };
    const C = { y0: 1.1, y1: 1.6, zf: [1.08, 0.5], zb: [-2.04, -1.84], w: [0.855, 0.72], sides: [['f', 0.36], ['r', 0.34, 1], ['r', 0.3]] };
    car(w, 'car_suv', { S, C: [C], base: (b) => { onEnd(b, S, 1, 0, 0.76, 0.8, 0.26, 0, B('mesh')); pair((s) => { onEnd(b, S, -1, s * 0.68, 0.94, 0.15, 0.3, 0, B('tail2')); onEnd(b, S, 1, s * 0.61, 0.8, 0.27, 0.2, 0, B('lamp')); }); bumper(b, S, 1, 0.33, 0.56, D2, 0.055); },
      near: (b) => { bumper(b, S, -1, 0.34, 0.56, D2, 0.055); lips(b, S, D2, 0.075, 0.035); strip(b, S, [0.93, 0, -0.89], 0.33, 0.47, D2, 0.025); pair((s) => { onEnd(b, S, 1, s * 0.61, 0.8, 0.3, 0.23, 0.035, B('lamp', { glow: 0.12 }), CHROME); b.bar([s * 0.6, 1.765, 0.3], [s * 0.6, 1.765, -1.7], 0.045, { c: PLASTIC }); for (const z of [0.2, -1.6]) b.box(s * 0.6, 1.66, z, 0.04, 0.1, 0.09, { c: PLASTIC, no: 'tb' }); }); seams(b, S, [0.94, 0.02, -0.9], 0.48); handles(b, S, [0.18, -0.7], 0.93); mirrors(b, 0.87, 1.18, 0.76, paint(WHITE), 1.15); plates(b, S, 0.45, 0.7); exhaust(b, S, 0.55); wipers(b, C); },
      solids: [[-0.93, 0.2, -2.18, 0.93, 1.13, 2.18], [-0.78, 1.13, -1.95, 0.78, 1.74, 0.75]] }); }
  { // round old-timer: two colours, white-wall tyres, much chrome
    const S = { sill: 0.24, mid: 0.74, R: 0.35, wheels: [1.36, -1.3], bow: 0.1, flare: 0.03, cover: [[-1.15, 0.6]], W: { rim: 1, white: 1, k: 0.6, w: 0.19 }, rings: [[2.05, 0.66, 0.74, 0.1], [1.95, 0.77, 0.86, 0.12], [1.68, 0.86, 0.93, 0.12], [0.95, 0.88, 0.96, 0.09], [0.6, 0.88, 0.96, 0.05], [-1.15, 0.89, 0.97, 0.05], [-1.62, 0.87, 0.94, 0.08], [-1.92, 0.77, 0.86, 0.08], [-2.05, 0.62, 0.72, 0.06]] };
    const C = { y0: 0.94, y1: 1.37, zf: [0.86, 0.42], zb: [-1.42, -0.86], w: [0.78, 0.63], dome: 0.14, edge: 0.12, r: 0.15, bow: 0.16, sides: TWO, c: CREAM };
    car(w, 'car_classic', { S, C: [C], base: (b) => { onEnd(b, S, 1, 0, 0.6, 0.56, 0.24, 0, B('grille')); pair((s) => onEnd(b, S, -1, s * 0.44, 0.66, 0.14, 0.2, 0, B('tail'))); bumper(b, S, 1, 0.26, 0.42, CHROME, 0.06); },
      near: (b) => { bumper(b, S, -1, 0.26, 0.42, CHROME, 0.06); roundLamp(b, S, 0.5, 0.7, 0.115); strip(b, S, [1.75, 1.36, 0.6, -0.4, -1.3, -1.75], 0.755, 0.79, CHROME, 0.014); strip(b, S, [0.86, -0.8], 0.27, 0.32, CHROME, 0.02); seams(b, S, [0.72, -0.16, -0.92]); handles(b, S, [0, -0.76], 0.83); mirrors(b, 0.79, 0.99, 0.56, CHROME, 0.85); plates(b, S, 0.34, 0.52); exhaust(b, S, -0.4); wipers(b, C); bonnetLine(b, S, 0, 0.018, [0.75, 0.95, 1.68, 1.95, 2.04], CHROME); lips(b, S, S.p, 0.05, 0.022); },
      solids: [[-0.89, 0.15, -2.12, 0.89, 0.98, 2.12], [-0.72, 0.98, -1.2, 0.72, 1.5, 0.6]] }); }
}
function openCars(w) {
  { const S = { sill: 0.29, mid: 0.87, R: 0.38, wheels: [1.48, -1.42], bow: 0.05, archN: 5, cover: [[-2.2, 0.8]], out: 0.02, W: { rim: 2, w: 0.23 }, rings: [[2.29, 0.76, 0.86], [2.21, 0.87, 0.95], [0.8, 0.935, 1.08], [-0.42, 0.935, 1.08], [-0.47, 0.935, 1.02], [-2.2, 0.925, 1.02], [-2.3, 0.88, 1.0]] };
    const C = { y0: 1.05, y1: 1.56, zf: [1.1, 0.58], zb: [-0.42, -0.34], w: [0.845, 0.71], sides: [['f', 1, 1]] }, FR = [0xf08c2e, 0xdf4a3a, 0x7ab84a, 0xf7c93c, 0xa862ae, 0xf08c2e];
    const crates = (b, near) => { let i = 0; for (const z of [-0.86, -1.36, -1.86]) { const x = 0, y = 0.6 + (i === 1 ? 0.08 : 0), h = 0.44, c = FR[i++]; if (!near) { b.box(x, y, z, 1.48, h, 0.45, { c: 0xd9a868, t: 'crate', uv: [0, 0, 2, 1], no: 'b' }); b.blob(x, y + h - 0.02, z, 0.7, 0.1, 0.19, { seg: 5, rings: 2, half: true, c }); } else for (const [dx, dz] of [[-0.46, -0.01], [0, 0.02], [0.46, -0.02]]) b.blob(x + dx, y + h - 0.01, z + dz, 0.23, 0.2, 0.18, { seg: 7, rings: 2, half: true, c }); } };
    car(w, 'pickup_fruit', { S, C: [C], low: { rings: [0, 1, 3, 6] }, base: (b) => { tub(b, S, -2.2, -0.47, 0.6, 0.14, { ...S.p, ao: 0.75, uv: [0, 0.1, 0.4, 0.3] }, { c: 0x6d737b }); crates(b, false); onEnd(b, S, 1, 0, 0.72, 0.8, 0.22, 0, B('grille')); pair((s) => onEnd(b, S, -1, s * 0.76, 0.78, 0.13, 0.26, 0, B('tail2'))); bumper(b, S, 1, 0.32, 0.52); },
      near: (b) => { crates(b, true); bumper(b, S, -1, 0.32, 0.5); roundLamp(b, S, 0.6, 0.73, 0.115); seams(b, S, [0.9, -0.36]); handles(b, S, [-0.2], 0.9); mirrors(b, 0.86, 1.14, 0.78, paint(CREAM), 1.1); plates(b, S, 0.42, 0.62); exhaust(b, S, 0.6); wipers(b, C); chip(b, 0, 0.93, endZ(S, -1, 0) - 0.01, 0.3, 0.05, 0, PI, CHROME); strip(b, S, [1.9, 1.48, 0.9, -0.3], 0.885, 0.925, paint(CREAM), 0.012); strip(b, S, [-0.52, -1.42, -2.15], 0.885, 0.925, paint(CREAM), 0.012); },
      far: (b) => b.box(0, 1.0, -1.35, 1.45, 0.16, 1.5, { c: 0xe89a3a, no: 'bn' }), solids: [[-0.94, 0.18, -2.35, 0.94, 1.06, 2.35], [-0.78, 1.06, -0.4, 0.78, 1.68, 0.8]] }); }
  { const S = { sill: 0.36, mid: 0.9, R: 0.4, wheels: [1.14, -1.08], bow: 0.03, cover: [[-1.58, 0.42]], out: 0.07, flare: 0.0, W: { rim: 2, w: 0.27, k: 0.6 }, under: 0.36, archN: 5, rings: [[1.78, 0.62, 0.96, 0.02], [1.72, 0.66, 1.0, 0.03], [0.85, 0.72, 1.04, 0.03], [0.42, 0.78, 1.05, 0.02], [0.3, 0.78, 0.98], [-1.58, 0.78, 0.98], [-1.68, 0.76, 0.97]] };
    const FL = paint(0x59606a), SEAT = 0xb9774a, D = { c: 0x4a5058 }, cage = (b, seg) => { for (const z of [-0.5, -1.5]) b.tube([[-0.7, 0.95, z], [-0.68, 1.5, z], [-0.57, 1.63, z], [0.57, 1.63, z], [0.68, 1.5, z], [0.7, 0.95, z]], 0.035, { seg, ...D }); };
    car(w, 'jeep', { S, low: { rings: [0, 2, 3, 6] }, base: (b) => { tub(b, S, -1.58, 0.42, 0.56, 0.15, { ...S.p, ao: 0.75, uv: [0, 0.1, 0.4, 0.3] }, { c: 0x5a6068 }); cage(b, 3); for (const s of [1, -1]) { b.box(s * 0.33, 0.56, -0.5, 0.48, 0.62, 0.15, { c: SEAT, no: 'b' }); b.quad([-0.68, 1.03, 0.46], [0.68, 1.03, 0.46], [0.64, 1.52, 0.34], [-0.64, 1.52, 0.34], { ...GLASS, uv: SCREEN, c: 0x59606a }); if (s < 0) b.quad([0.68, 1.03, 0.455], [-0.68, 1.03, 0.455], [-0.64, 1.52, 0.335], [0.64, 1.52, 0.335], { ...GLASS, uv: SCREEN, c: 0x59606a }); }
        // flat wings over the wheels, bumper beams, spare wheel
        pair((s) => { for (const q of S.wheels) { const x0 = s * 0.6, x1 = s * 0.88, L = [[-0.52, 0.62], [-0.34, 0.86], [0.34, 0.86], [0.52, 0.62]]; for (let i = 0; i < 3; i++) { const [a, y0] = L[i], [c, y1] = L[i + 1], g = [[x0, y0, q + a], [x0, y1, q + c], [x1, y1, q + c], [x1, y0, q + a]]; b.quad(...(s > 0 ? g : g.reverse()), { ...FL, uv: [0, 0.5, 0.1, 0.7] }); b.quad(...(s > 0 ? [[x1, y1 - 0.05, q + c], [x1, y0 - 0.05, q + a], [x1, y0, q + a], [x1, y1, q + c]] : [[x1, y0 - 0.05, q + a], [x1, y1 - 0.05, q + c], [x1, y1, q + c], [x1, y0, q + a]]), D); } } });
        b.box(0, 0.4, 1.8, 1.6, 0.16, 0.16, { ...FL, uv: [0, 0.3, 0.3, 0.5] }); b.box(0, 0.42, -1.75, 1.5, 0.14, 0.12, { ...FL, uv: [0, 0.3, 0.3, 0.5] }); onEnd(b, S, 1, 0, 0.78, 0.62, 0.28, 0.02, B('mesh')); b.push().move(0.12, 0.9, -1.92).rotY(PI / 2); wheel(b, -0.01, 0, 0, 0.35, 1, { rim: 2, w: 0.2, k: 0.6, seg: 7 }); b.pop(); },
      near: (b) => { b.push().move(0.12, 0.9, -1.92).rotY(PI / 2); wheel(b, 0, 0, 0, 0.375, 1, { rim: 2, w: 0.22, k: 0.6, seg: 11 }); b.pop(); roundLamp(b, S, 0.47, 0.8, 0.11); for (const s of [1, -1]) seat(b, s * 0.33, 0.56, -0.24, 0.5, SEAT); b.box(0, 0.56, -1.1, 1.1, 0.22, 0.4, { c: SEAT, no: 'b' }); steering(b, 0.33, 1.02, 0.18, 1.1); b.tube([[-0.7, 1.02, 0.45], [-0.66, 1.54, 0.33], [0.66, 1.54, 0.33], [0.7, 1.02, 0.45]], 0.03, { seg: 4, ...D }); pair((s) => { b.tube([[s * 0.62, 1.6, -0.5], [s * 0.62, 1.6, -1.5]], 0.03, { seg: 5, ...D }); onEnd(b, S, -1, s * 0.62, 0.78, 0.13, 0.2, 0.03, B('tail'), CHROME); chip(b, s * 0.785, 0.97, 1.2, 0.14, 0.05, 0, (s * PI) / 2, CHROME); }); seams(b, S, [0.36, -0.36], 0.45); handles(b, S, [-0.24], 0.84); mirrors(b, 0.74, 1.1, 0.42, paint(WHITE), 0.95); chip(b, -0.42, 0.62, -1.74, 0.32, 0.11, 0.012, PI, B('plate'), CHROME); b.box(0, 0.99, 0.62, 0.5, 0.06, 0.3, { ...S.p, bevel: 0.02, no: 'b' }); },
      far: (b) => { b.box(0, 1.0, -0.5, 1.2, 0.18, 0.1, { c: SEAT, no: 'tbew' }); for (const s of [1, -1]) b.quad([-0.68 * s, 1.03, 0.45], [0.68 * s, 1.03, 0.45], [0.64 * s, 1.52, 0.34], [-0.64 * s, 1.52, 0.34], { ...GLASS, uv: SCREEN, c: 0x59606a }); }, solids: [[-0.9, 0.2, -1.95, 0.9, 1.04, 1.9], [-0.72, 1.04, -1.56, 0.72, 1.66, -0.44]] }); }
}
function vans(w) {
  { const WOOD = paint(0xa9683a), S = { sill: 0.25, mid: 0.84, R: 0.36, wheels: [1.5, -1.42], bow: 0.05, c: YEL, cover: [[-2.24, 1.2]], W: { rim: 1, w: 0.22 }, rings: [[2.29, 0.78, 0.86], [2.21, 0.9, 0.97], [1.85, 0.955, 1.09], [1.2, 0.97, 1.14], [-2.0, 0.97, 1.14], [-2.24, 0.93, 1.14], [-2.3, 0.88, 1.12]] };
    const C = { y0: 1.12, y1: 1.98, zf: [1.78, 1.05], zb: [-2.27, -2.2], w: [0.9, 0.82], dome: 0.13, edge: 0.12, r: 0.13, cols: 3, sides: [['f', 0.32], ['p', 0.68]], c: CREAM };
    car(w, 'van_banana', { S, C: [C], low: { rings: [0, 3, 4, 6], side: [['f', 0.36], ['p', 1]] }, base: (b) => { banana(b, 0, 2.13, -0.7, 2.1, 0.255, 5, 5); onEnd(b, S, 1, 0, 0.68, 0.7, 0.2, 0, B('grille')); pair((s) => onEnd(b, S, -1, s * 0.78, 0.86, 0.13, 0.28, 0, B('tail2'))); bumper(b, S, 1, 0.28, 0.48); },
      near: (b) => { bumper(b, S, -1, 0.28, 0.44); banana(b, 0, 2.125, -0.7, 2.12, 0.265, 7, 6); roundLamp(b, S, 0.62, 0.71, 0.12); strip(b, S, [2.0, 1.6, 0.4, -0.8, -2.1], 1.04, 1.085, WOOD, 0.016); seams(b, S, [1.06, 0.36]); handles(b, S, [0.5, -0.05], 0.94); mirrors(b, 0.92, 1.24, 1.42, paint(YEL), 1.25); plates(b, S, 0.38, 0.56); exhaust(b, S, 0.6); wipers(b, C);
        pair((s) => { chip(b, s * 0.892, 1.54, -0.95, 1.5, 0.66, 0.022, (s * PI) / 2, { c: 0x9fd3bf, tilt: -0.095 }, WOOD, 0.02); chip(b, s * 0.914, 1.545, -0.95, 0.6, 0.6, 0.006, (s * PI) / 2, { t: 'icons', uv: [0.01, 0.76, 0.24, 0.99], tilt: -0.095 }); chip(b, s * 0.1, 1.06, -2.362, 0.05, 0.16, 0, PI, CHROME); b.box(0, 2.08, s * 0.55 - 0.7, 0.42, 0.2, 0.16, { ...WOOD, no: 'b' }); }); chip(b, 0, 0.98, -2.352, 0.012, 0.28, 0, PI, SEAM); },
      far: (b) => b.box(0, 2.1, -0.7, 0.4, 0.38, 1.9, { c: 0xffd23e, no: 'bn' }), solids: [[-0.97, 0.15, -2.35, 0.97, 1.15, 2.35], [-0.92, 1.15, -2.3, 0.92, 2.12, 1.3]] }); }
  { const PINK = 0xf2a0a4, MINT = 0xa6dfc6, W2 = 0xfdf5e4, M = paint(MINT), S = { sill: 0.26, mid: 0.9, R: 0.38, wheels: [1.62, -1.5], bow: 0.05, c: PINK, cover: [[-2.44, 1.4]], W: { rim: 1, w: 0.23, white: 1 }, rings: [[2.48, 0.82, 0.92], [2.4, 0.94, 1.02], [2.12, 0.99, 1.1], [1.75, 1.005, 1.17], [1.4, 1.01, 1.18], [-2.2, 1.01, 1.18], [-2.44, 0.97, 1.18], [-2.5, 0.92, 1.16]] };
    const C = { y0: 1.16, y1: 2.14, zf: [1.95, 1.3], zb: [-2.47, -2.42], w: [0.945, 0.88], dome: 0.13, edge: 0.13, r: 0.14, sides: [['f', 0.28], ['p', 0.36], ['p', 0.36]], c: W2 };
    const cone = (b, n) => { const z = -0.7; b.cyl(0, 2.2, z, 0.4, 0.46, 0.12, { seg: n, ...paint(0xa9683a) }); b.cyl(0, 2.3, z, 0.22, 0.42, 0.5, { seg: n, c: 0xe8b066, t: 'wood', m: 1, cap: '' }); b.lathe(0, 2.76, z, [[0.42, 0], [0.54, 0.12], [0.5, 0.27], [0.36, 0.38], [0.33, 0.52], [0.14, 0.7], [0, 0.86]], { seg: n, ...paint(0xffb3bc) }); };
    car(w, 'icecream_truck', { S, C: [C], low: { rings: [0, 4, 5, 7], side: [['f', 0.33], ['p', 1]] }, base: (b) => { cone(b, 9); onEnd(b, S, 1, 0, 0.72, 0.72, 0.22, 0, B('grille')); pair((s) => onEnd(b, S, -1, s * 0.82, 0.9, 0.13, 0.28, 0, B('tail2'))); bumper(b, S, 1, 0.29, 0.5); bumper(b, S, -1, 0.29, 0.46);
        const x = -0.9, y = 2.08; b.quad([x - 0.62, y - 0.36, -1.6], [x - 0.62, y - 0.36, 0.25], [x, y, 0.25], [x, y, -1.6], { c: 0xe5574a, t: 'stripe', m: 0.4 }); b.quad([x - 0.62, y - 0.39, 0.25], [x - 0.62, y - 0.39, -1.6], [x, y - 0.03, -1.6], [x, y - 0.03, 0.25], { c: 0xcbb39c, ao: 0.85 }); chip(b, -0.945, 1.62, -0.68, 1.7, 0.72, 0.015, -PI / 2, { c: 0x7a5140, tilt: -0.06 }, M); },
      near: (b) => { roundLamp(b, S, 0.66, 0.75, 0.125); strip(b, S, [2.15, 1.6, 0.4, -1, -2.3], 1.06, 1.115, M, 0.016); seams(b, S, [1.2, 0.5]); handles(b, S, [0.64], 0.98); mirrors(b, 0.965, 1.28, 1.6, paint(PINK), 1.25); plates(b, S, 0.4, 0.6); exhaust(b, S, 0.6); wipers(b, C); b.blob(0.03, 3.66, -0.7, 0.11, 0.11, 0.11, { seg: 6, rings: 3, ...paint(0xe0483e) });
        b.lathe(0, 2.74, -0.7, [[0.42, 0], [0.51, 0.06], [0.42, 0.13]], { seg: 9, c: 0xf0bf7a }); b.box(-1.06, 1.24, -0.68, 0.28, 0.06, 1.75, { ...M, uv: [0, 0.4, 0.3, 0.5] }); b.quad([-1.525, 1.56, -1.6], [-1.525, 1.56, 0.25], [-1.52, 1.72, 0.25], [-1.52, 1.72, -1.6], { c: 0xe5574a, t: 'stripe', m: 0.4 });
        for (const z of [0.2, -1.55]) b.bar([-0.92, 1.42, z], [-1.5, 1.7, z], 0.028, { ...CHROME, ends: false }); chip(b, -0.964, 1.64, -0.68, 1.55, 0.58, 0, -PI / 2, { c: 0xf4c98a, glow: 0.12, tilt: -0.06 }); chip(b, -0.972, 1.8, -0.68, 1.5, 0.03, 0.05, -PI / 2, paint(0xa9683a)); for (const [z, c] of [[-0.2, 0xffb3bc], [-0.55, W2], [-0.9, MINT]]) { b.cyl(-1.08, 1.3, z, 0.02, 0.06, 0.15, { seg: 5, c: 0xe8b066, cap: '' }); b.blob(-1.08, 1.47, z, 0.075, 0.085, 0.075, { seg: 6, rings: 3, ...paint(c) }); }
        chip(b, 0.938, 1.64, -0.85, 1.6, 0.76, 0.02, PI / 2, { c: 0x9fd3bf, tilt: -0.06 }, paint(PINK), 0.02); chip(b, 0.958, 1.65, -0.85, 0.68, 0.68, 0.006, PI / 2, { t: 'icons', uv: [0.76, 0.76, 0.99, 0.99], tilt: -0.06 }); chip(b, 0, 1.0, -2.555, 0.012, 0.28, 0, PI, SEAM); },
      far: (b) => b.cyl(0, 2.25, -0.7, 0.45, 0.1, 1.2, { seg: 4, c: 0xf6b7a0, cap: '' }), solids: [[-1.01, 0.15, -2.55, 1.01, 1.18, 2.55], [-0.96, 1.18, -2.5, 0.96, 2.28, 1.5]] }); }
  { // box lorry: cab in the tint, cream box with a coloured belt
    const S = { sill: 0.3, mid: 0.86, R: 0.41, wheels: [1.9, -1.65], bow: 0.05, cover: [[-2.7, 1.6]], W: { rim: 2, w: 0.27 }, rings: [[2.68, 0.84, 1.0], [2.6, 0.95, 1.1], [2.35, 0.99, 1.17], [1.95, 1.0, 1.2], [1.6, 1.0, 1.2], [0.92, 1.0, 1.2], [0.86, 0.99, 0.98], [-2.7, 0.99, 0.98], [-2.75, 0.97, 0.96]] };
    const C = { y0: 1.18, y1: 1.92, zf: [2.2, 1.78], zb: [0.92, 0.95], w: [0.94, 0.84], dome: 0.12, edge: 0.12, r: 0.13, back: 'p', sides: [['f', 0.78], ['p', 0.22]] }, K = { y0: 0.96, y1: 2.6, zf: [0.84, 0.84], zb: [-2.74, -2.74], w: [1.02, 1.02], dome: 0.07, edge: 0.06, r: 0.06, bow: 0.01, crease: 50, back: 'p', cols: 2, sides: [['p', 1, 2]], c: CREAM };
    const boxy = (b, c) => { // plain box with soft corners
      const x = c.w[0], r = 0.07, zf = c.zf[0], zb = c.zb[0], mz = (zf + zb) / 2, L = [[x - r, zf], [x, zf - r], [x, zb + r], [x - r, zb], [r - x, zb], [-x, zb + r], [-x, zf - r], [r - x, zf]]; L.push(L[0]); const s = new Skin(b, 60), rows = [L.map(([a, z]) => [a, c.y0, z]), L.map(([a, z]) => [a, c.y1, z]), L.map(([a, z]) => [a * 0.93, c.y1 + 0.07, mz + (z - mz) * 0.96])], q = rows[2], P = c.p;
      s.grid(rows, (i, j) => [(L[j][1] + L[j][0]) / 4, [0.1, 0.44, 0.52][i]], P, (m) => [m[0], (m[1] - 1.8) * 0.4, (m[2] - mz) * 0.6]); for (const f of [[0, 7, 4, 3], [0, 1, 2, 3], [4, 5, 6, 7]]) s.face(f.map((i) => q[i]), f.map((i) => [q[i][2] / 4, 0.75]), P, [0, 1, 0]); return s.end(); };
    K.p = paint(CREAM); const T = paint(WHITE);
    car(w, 'delivery_truck', { S, C: [C], low: { rings: [0, 6, 5, 8].sort((p, q) => p - q) }, base: (b) => { boxy(b, K); pair((s) => { const x = s * 1.024, g = [[x, 1.1, 0.72], [x, 1.1, -2.62], [x, 1.42, -2.62], [x, 1.42, 0.72]]; b.quad(...(s > 0 ? g : [g[1], g[0], g[3], g[2]]), { ...T, uv: [0, 0.2, 0.8, 0.45] }); onEnd(b, S, -1, s * 0.82, 0.66, 0.24, 0.17, 0, B('tail2')); onEnd(b, S, 1, s * 0.68, 0.78, 0.27, 0.22, 0, B('lamp')); }); onEnd(b, S, 1, 0, 0.78, 0.86, 0.26, 0, B('mesh')); bumper(b, S, 1, 0.31, 0.58, paint(0x59606a), 0.06); },
      near: (b) => { pair((s) => { onEnd(b, S, 1, s * 0.68, 0.78, 0.31, 0.25, 0.035, B('lamp', { glow: 0.12 }), CHROME); chip(b, s * 1.024, 1.98, -0.95, 0.86, 0.86, 0.012, (s * PI) / 2, { t: 'icons', uv: [0.26, 0.76, 0.49, 0.99] }, T); b.box(s * 0.5, 1.02, -2.755, 0.9, 1.5, 0.03, { ...K.p, uv: [0, 0.15, 0.2, 0.44], no: 's' }); b.bar([s * 0.12, 1.06, -2.785], [s * 0.12, 2.48, -2.785], 0.03, CHROME); chip(b, s * 0.12, 1.5, -2.8, 0.05, 0.2, 0.03, PI, { c: PLASTIC }); for (const y of [1.2, 2.3]) chip(b, s * 0.87, y, -2.785, 0.12, 0.05, 0.015, PI, CHROME); b.box(s * 0.94, 0.42, 0.1, 0.05, 0.1, 2.2, { c: PLASTIC }); chip(b, s * 0.55, 1.985, 1.66, 0.12, 0.06, 0.03, 0, B('amber', { glow: 0.2 })); });
        seams(b, S, [1.98, 1.0]); handles(b, S, [1.12], 1.0, { c: PLASTIC }); mirrors(b, 0.96, 1.34, 1.86, { c: PLASTIC }, 1.4); plates(b, S, 0.45, 0.6); exhaust(b, S, -0.7); wipers(b, C); b.box(0, 0.38, -2.78, 1.9, 0.1, 0.1, { c: PLASTIC, bevel: 0.02 }); lips(b, { ...S, wheels: [S.wheels[0]] }, paint(0x59606a), 0.06, 0.03); },
      far: (b) => b.box(0, 0.98, -0.95, 2.04, 1.68, 3.56, { ...K.p, uv: [0, 0.2, 0.4, 0.45], no: 'b' }), solids: [[-1, 0.2, -2.8, 1, 1.2, 2.75], [-0.9, 1.2, 0.9, 0.9, 2.02, 2.0], [-1.03, 0.98, -2.76, 1.03, 2.68, 0.86]] }); }
  { // city bus, doors on the kerb side (-X)
    const TEAL = 0x2f9fb0, S = { sill: 0.3, mid: 1.08, R: 0.47, wheels: [2.95, -2.7], bow: 0.07, c: TEAL, archN: 7, cover: [[-4.55, 4.5]], W: { rim: 2, w: 0.3, seg: 16 }, rings: [[4.62, 1.06, 1.14], [4.5, 1.19, 1.26], [4.2, 1.23, 1.28], [1.0, 1.235, 1.28], [-1.2, 1.235, 1.28], [-4.3, 1.23, 1.28], [-4.55, 1.18, 1.27], [-4.63, 1.1, 1.2]] };
    const C = { y0: 1.24, y1: 2.72, zf: [4.6, 4.42], zb: [-4.6, -4.52], w: [1.165, 1.13], dome: 0.18, edge: 0.18, r: 0.16, bow: 0.14, sides: [['f', 1, 1], ...Array.from({ length: 6 }, () => ['r', 1, 1])], c: CREAM };
    car(w, 'bus', { S, C: [C], low: { rings: [0, 3, 7], side: [['w', 0.33], ['w', 0.67], ['w', 1]] }, base: (b) => { for (const [z, l] of [[-2.5, 1.8], [1.4, 1.2]]) b.box(0, 2.86, z, 1.3, 0.2, l, { ...paint(0xe7ddc6), bevel: 0.05, uv: [0, 0.55, 0.3, 0.8], no: 'b' }); onEnd(b, S, 1, 0, 0.82, 1.1, 0.24, 0, B('mesh')); pair((s) => { onEnd(b, S, 1, s * 0.82, 0.84, 0.3, 0.24, 0, B('lamp')); onEnd(b, S, -1, s * 0.92, 1.0, 0.2, 0.34, 0, B('tail2')); }); bumper(b, S, 1, 0.31, 0.62, paint(0xe7ddc6), 0.07); onEnd(b, S, -1, 0, 0.88, 1.2, 0.4, 0, B('vent')); chip(b, 0, 2.74, 4.42, 1.2, 0.2, 0.07, 0, { t: 'car_bits', uv: BITS.sign, glow: 0.35, tilt: -0.15 }, { c: PLASTIC }); },
      near: (b) => { bumper(b, S, -1, 0.31, 0.58, paint(0xe7ddc6), 0.06); strip(b, S, [4.3, 3.6, 2.2, 0, -1.9, -3.4, -4.4], 1.1, 1.17, paint(CREAM), 0.012);
        for (const [z, h] of [[3.97, 0.235], [0.35, 0.34]]) for (const d of [h, -h]) { const x = -1.255; chip(b, x, 1.28, z + d, h * 2 - 0.02, 1.9, 0.03, -PI / 2, { ...GLASS, c: 0x59606a, uv: REAR, tilt: -0.02 }, { c: PLASTIC }, 0.02); } for (const [z, l] of [[3.97, 0.94], [0.35, 1.36]]) b.box(-1.24, 0.27, z, 0.12, 0.06, l, { c: PLASTIC });
        lips(b, S, paint(0x26818f), 0.06, 0.02); wipers(b, C); pair((s) => { b.tube([[s * 1.02, 2.62, 4.4], [s * 1.2, 2.66, 4.66], [s * 1.27, 2.4, 4.7]], 0.025, { seg: 5, c: PLASTIC }); b.box(s * 1.27, 2.02, 4.7, 0.2, 0.4, 0.09, { c: PLASTIC }); chip(b, s * 1.27, 2.22, 4.65, 0.16, 0.34, 0, PI, B('mirror')); onEnd(b, S, 1, s * 0.82, 0.84, 0.34, 0.27, 0.035, B('lamp', { glow: 0.12 }), CHROME); }); plates(b, S, 0.47, 0.62); exhaust(b, S, 0.8);
        for (const [i, z] of [[1, 2.0], [0, -1.0], [2, -3.9]]) chip(b, 1.236 + (i ? 0 : 0.004), 0.72, z, 0.6, 0.6, 0.006, PI / 2, { t: 'icons', uv: [i * 0.25 + 0.01, 0.76, i * 0.25 + 0.24, 0.99] }, paint(CREAM)); },
      solids: [[-1.23, 0.2, -4.68, 1.23, 2.86, 4.66], [-0.65, 2.86, -3.4, 0.65, 3.06, -1.6]] }); }
}
function scooter(w) {
  const W = { w: 0.055, k: 0.6, seg: 12, rim: 0, dish: 0.012 }, R = 0.235, P = paint(WHITE), hubs = [0.62, -0.56];
  const loop = (z, hw, y0, y1) => { const m = (y0 + y1) / 2; return [[0, y0, z], [hw * 0.8, y0 + 0.02, z], [hw, m, z], [hw * 0.72, y1 - 0.02, z], [0, y1, z], [-hw * 0.72, y1 - 0.02, z], [-hw, m, z], [-hw * 0.8, y0 + 0.02, z], [0, y0, z]]; };
  w.prefab('scooter', {
    base: (b) => {
      for (const z of hubs) spins(b, 0, R, z, () => { for (const s of [1, -1]) wheel(b, s * 0.055, R, z, R, s, W); });
      const k = new Skin(b, 60), G = [[-0.82, 0.03, 0.56, 0.62], [-0.77, 0.12, 0.46, 0.7], [-0.58, 0.19, 0.36, 0.76], [-0.3, 0.19, 0.3, 0.75], [-0.12, 0.15, 0.28, 0.745], [-0.05, 0.1, 0.31, 0.7]].map((q) => loop(...q)); G.push(G[5].map(() => [0, 0.5, -0.03])); G.unshift(G[0].map(() => [0, 0.59, -0.83])); k.grid(G, (i, j) => [G[i][j][2] / 2, 0.1 + 0.42 * clamp((G[i][j][1] - 0.28) / 0.48, 0, 1)], P, (c) => [c[0], c[1] - 0.52, (c[2] + 0.42) * 0.5]);
      const X = [1, 0.6, 0, -0.6, -1], D = [[0.27, 0.36, 0.17], [0.55, 0.42, 0.2], [0.85, 0.37, 0.17], [1.0, 0.31, 0.08]], F = (o) => D.map(([y, z, x]) => X.map((f) => [f * x, y, z + 0.08 * (1 - f * f) - o])), uv = (i, j) => [X[j] / 8, 0.1 + i * 0.13]; k.grid(F(0), uv, P, [0, 0, 1]); k.end(); const q = new Skin(b, 60); q.grid(F(0.03), uv, paint(CREAM), [0, 0, -1]); q.end();
      b.box(0, 0.22, 0.15, 0.36, 0.06, 0.46, { c: PLASTIC, bevel: 0.02 }); b.push().move(0, 0.725, -0.4); b.box(0, 0, 0, 0.29, 0.09, 0.6, { c: 0x9a5c3a, bevel: 0.035, no: 'b' }); b.pop(); b.tube([[-0.33, 1.06, 0.2], [0, 1.02, 0.3], [0.33, 1.06, 0.2]], 0.02, { seg: 5, ...CHROME }); b.tube([[0, 0.94, 0.38], [0, 0.5, 0.52], [0, R, 0.62]], 0.03, { seg: 5, ...CHROME });
    },
    near: (b) => {
      b.tube([-0.2, 0.4, 1.0, 1.6, 2.2, 2.8].map((a) => [0, R + Math.sin(a) * 0.28, 0.62 + Math.cos(a) * 0.28]), (t) => 0.035 + 0.035 * Math.sin(PI * t), { seg: 7, ...P }); b.push().move(0, 1.02, 0.27).rotX(PI / 2); b.lathe(0, 0, 0, [[0, -0.06], [0.09, -0.02], [0.1, 0.07], [0.085, 0.095]], { seg: 11, ...P }); b.disc(0, 0.09, 0, 0.085, { seg: 11, t: 'car_bits', uv: BITS.round, glow: 0.15 }); b.pop();
      pair((s) => { b.tube([[s * 0.23, 1.045, 0.23], [s * 0.37, 1.068, 0.185]], 0.028, { seg: 6, c: DARK }); b.tube([[s * 0.2, 1.05, 0.25], [s * 0.25, 1.2, 0.24]], 0.01, { seg: 4, ...CHROME }); b.blob(s * 0.25, 1.23, 0.25, 0.06, 0.05, 0.03, { seg: 8, rings: 4, ...P }); chip(b, s * 0.25, 1.23, 0.218, 0.09, 0.07, 0, PI, B('mirror')); b.tube([[s * 0.2, 0.5, -0.12], [s * 0.205, 0.55, -0.4], [s * 0.15, 0.6, -0.72]], 0.016, { seg: 5, ...CHROME }); });
      b.push().move(-0.13, 0.27, -0.3).rotX(-PI / 2); b.lathe(0, 0, 0, [[0.025, 0], [0.05, 0.1], [0.05, 0.42], [0.03, 0.44]], { seg: 8, ...CHROME }); b.pop(); b.box(0, 0.78, -0.76, 0.32, 0.25, 0.25, { ...paint(CREAM), bevel: 0.05, uv: [0, 0.2, 0.1, 0.45] }); b.box(0, 0.88, -0.76, 0.325, 0.025, 0.255, CHROME); chip(b, 0, 0.61, -0.8, 0.12, 0.08, 0.035, PI, B('tail'), CHROME); chip(b, 0, 0.47, -0.77, 0.18, 0.1, 0.01, PI, B('plate')); chip(b, 0, 0.72, 0.475, 0.12, 0.16, 0.012, 0, B('vent'));
    },
    far: (b) => { b.box(0, 0.34, -0.45, 0.34, 0.42, 0.7, { ...P, uv: [0, 0.2, 0.2, 0.45], no: 'b' }); b.box(0, 0.28, 0.4, 0.34, 0.74, 0.08, { ...P, uv: [0, 0.2, 0.2, 0.45], no: 'b' }); b.box(0, 0.22, 0.12, 0.3, 0.06, 0.5, { c: PLASTIC, no: 'ns' }); for (const z of hubs) for (const s of [1, -1]) { const st = b.vertexCount; for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI * -s; b.vert([s * 0.05, R + Math.sin(a) * R, z + Math.cos(a) * R], [s, 0, 0], 0, 0, { c: 0x5a5e65 }); } for (let i = 1; i < 5; i++) b.tri(st, st + i, st + i + 1); } },
    solids: [[-0.21, 0, -0.85, 0.21, 0.84, 0.6], [-0.3, 0.84, 0.15, 0.3, 1.1, 0.42]],
  });
}

/** New kinds for the traffic: like TYPES in island/trafficSim.js. */
export const NEW_TYPES = {
  car_sport: { l: 4.3, w: 1.95, h: 1.2, n: 6, v: [8.5, 10] }, car_suv: { l: 4.4, w: 2, h: 1.8, n: 9, v: [8, 10] }, delivery_truck: { l: 5.6, w: 2.1, h: 2.7, n: 5, v: [7, 8.5] }, car_classic: { l: 4.3, w: 1.9, h: 1.5, n: 6, v: [7, 9] },
};
/** Paint colours per kind, like TINTS in island/mods/traffic.js. */
export const NEW_TINTS = {
  car_compact: [0x3fb8a4, 0xf08a4b, 0x5aa9de, 0xf4c542], car_family: [0x86b85a, 0xd9493c, 0x4877c4], jeep: [0x7da344], scooter: [0xe8604a], pickup_fruit: [0x3f9fc0],
  car_sport: [0xe23d35, 0x2f7fd6], car_suv: [0x2f8f7c, 0xe9e4d8, 0x5b6fb8], delivery_truck: [0xe8733a, 0x3f8fd0], car_classic: [0x4fb8b0, 0xd8585c],
};
export function prefabs(w) { smallCars(w); openCars(w); vans(w); scooter(w); }
