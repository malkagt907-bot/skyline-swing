// Sea wall: 3 m rounded concrete wall on the city edge, graffiti on the beach side, gaps with stairs up to the wall top.
import { onOutline, rng } from '../../layout.js';
import { PER, sSouth, sNorth, sWest, sEast, mixC } from './shape.js';

export const STAIRS = { s: [-192, -102, 0, 107, 223, 318], n: [-192, 0, 223, 318] };       // x of the beach stairs on the south / north shore
export const DOCK_X = [-260, -90, 80];
const GAP = 3.2;
export const OPEN = [[0, 8, 'causeway'], ...STAIRS.s.map((x) => [sSouth(x), GAP, 'stairs']), ...STAIRS.n.map((x) => [sNorth(x), GAP, 'stairs']), ...DOCK_X.map((x) => [sNorth(x), 6, 'dock']), [sWest, 9, 'station'], [sEast, 43.5, 'cliff']].sort((a, b) => a[0] - b[0]);
const CON = 0xc9c3b6, CAP = 0xdcd6c8;
const PROF = [[0.82, -0.12], [0.82, 0.3], [0.62, 0.5], [0.6, 2.5], [0.72, 2.56], [0.72, 2.78], [0.5, 2.96], [0, 3.0], [-0.5, 2.96], [-0.72, 2.78], [-0.72, 2.56], [-0.6, 2.5], [-0.6, -0.12]];      // [outwards, up]
const curved = (s) => { const p = onOutline(0, s); return Math.abs(p.nz) < 0.9999; };

export function buildWall(w) {
  const r = rng(501);
  for (let i = 0; i < OPEN.length; i++) {
    const a = OPEN[i], z = OPEN[(i + 1) % OPEN.length], s0 = a[0] + a[1], s1 = z[0] + (i + 1 === OPEN.length ? PER : 0) - z[1];
    span(w, s0, s1, r, a[2] !== 'cliff', z[2] !== 'cliff');
  }
  for (const [s, hw, kind] of OPEN) if (kind !== 'cliff' && kind !== 'causeway') apron(w, s, hw, kind);
  for (const x of STAIRS.s) stairs(w, x, 1); for (const x of STAIRS.n) stairs(w, x, -1);
}

function span(w, s0, s1, r, postA, postB) {
  const S = [s0]; while (S[S.length - 1] < s1 - 0.01) { const s = S[S.length - 1], st = curved(s + 1) || curved(s + 12) ? 6 : 12; S.push(s1 - s - st < 3 ? s1 : s + st); }
  const len = []; let v = 0; for (let k = 0; k < PROF.length; k++) { if (k) v += Math.hypot(PROF[k][0] - PROF[k - 1][0], PROF[k][1] - PROF[k - 1][1]); len.push(v / 4); }
  for (let i = 0; i + 1 < S.length; i++) {
    const A = onOutline(0, S[i]), B = onOutline(0, S[i + 1]), b = w.base((A.x + B.x) / 2, (A.z + B.z) / 2);
    for (let k = 0; k + 1 < PROF.length; k++) {                // crisp profile, smooth along the curve
      const [d0, y0] = PROF[k], [d1, y1] = PROF[k + 1], l = Math.hypot(d1 - d0, y1 - y0), nd = (y1 - y0) / l, ny = -(d1 - d0) / l, cap = k >= 3 && k <= 10, c = cap ? CAP : CON;
      const V = (P, s, d, y, q) => b.vert([P.x + P.nx * d, y, P.z + P.nz * d], [P.nx * nd, ny, P.nz * nd], s / 4, q, { t: 'concrete', c, ao: y < 0.4 ? 0.62 : y < 2.52 && y > 2.4 ? 0.82 : 1 });
      const a = V(A, S[i], d0, y0, len[k]), e = V(B, S[i + 1], d0, y0, len[k]), f = V(B, S[i + 1], d1, y1, len[k + 1]), g = V(A, S[i], d1, y1, len[k + 1]);
      b.tri(a, e, f).tri(a, f, g);
    }
  }
  // collision
  for (let s = s0; s < s1 - 0.05;) { const p = onOutline(0, s + 1), k = Math.abs(p.nx * p.nz), st = k < 0.001 ? (curved(s + 24) ? 4 : 24) : Math.max(2, Math.min(5, 0.85 / k)), e = Math.min(s1, s + st); const A = onOutline(0, s), B = onOutline(0, e), xs = [], zs = []; for (const P of [A, B]) for (const d of [-0.6, 0.6]) { xs.push(P.x + P.nx * d); zs.push(P.z + P.nz * d); } w.solid(Math.min(...xs), -0.5, Math.min(...zs), Math.max(...xs), 3, Math.max(...zs), 'seawall'); s = e; }
  // end posts, buttresses, graffiti
  for (const [s, on] of [[s0, postA], [s1, postB]]) if (on) { const p = onOutline(0, s); w.base(p.x, p.z).at(p.x, 0, p.z, Math.atan2(p.nx, p.nz), (b) => { b.box(0, -0.1, 0, 1.9, 3.35, 1.9, { c: CON, t: 'concrete', bevel: 0.18, ao0: 0.6, no: 'b' }); b.box(0, 3.2, 0, 2.2, 0.42, 2.2, { c: CAP, t: 'concrete', bevel: 0.16 }); }); w.solid(p.x - 1, -0.5, p.z - 1, p.x + 1, 3.6, p.z + 1, 'seawall'); }
  const nb = Math.max(1, Math.round((s1 - s0) / 14));
  for (let i = 1; i < nb; i++) { const p = onOutline(0, s0 + ((s1 - s0) * i) / nb); w.near(p.x, p.z).at(p.x, 0, p.z, Math.atan2(p.nx, p.nz), (b) => { b.box(0, -0.1, 0.74, 0.8, 2.62, 0.42, { c: mixC(CON, CAP, 0.5), t: 'concrete', bevel: 0.1, ao0: 0.6, no: 'bn' }); b.box(0, -0.1, -0.7, 0.8, 2.62, 0.3, { c: CON, t: 'concrete', bevel: 0.08, ao0: 0.6, no: 'bs' }); }); }
  const sp = (s1 - s0) / nb;
  for (let i = 0; i < nb; i++) {
    const p0 = onOutline(0, s0 + sp * (i + 0.5)), south = p0.z > 120, want = south ? 0.72 : 0.3; if (r() > want) continue;
    const W = 4, n = r() < 0.55 ? 3 : 2, st = s0 + sp * (i + 0.5) - (n * W) / 2;
    for (let j = 0; j < n; j++) {
      const half = r() < 0.5 ? 0 : 0.5, t = r() < 0.5 ? 'graffiti_a' : 'graffiti_b', cut = Math.abs(p0.nz) < 0.9999 ? 2 : 1;
      for (let q = 0; q < cut; q++) { const fix = (s) => { const c = onOutline(0, s); return [c.x + c.nx * 0.665, c.z + c.nz * 0.665]; }; const a = fix(st + j * W + (W * q) / cut), e = fix(st + j * W + (W * (q + 1)) / cut); w.base(a[0], a[1]).quad([a[0], 0.52, a[1]], [e[0], 0.52, e[1]], [e[0], 2.48, e[1]], [a[0], 2.48, a[1]], { t, uv: [q / cut, half + 0.004, (q + 1) / cut, half + 0.496], ao0: 0.85 }); }
    }
  }
}

function apron(w, s, hw, kind) {           // paved threshold in the gap
  const p = onOutline(0, s), out = kind === 'stairs' ? 5.2 : 4.2;
  w.base(p.x, p.z).at(p.x, 0, p.z, Math.atan2(p.nx, p.nz), (b) => { const x = hw - 0.9; b.box(0, -0.2, (out - 0.62) / 2, x * 2, 0.23, out + 0.62, { t: 'sidewalk', c: 0xcfc8b8, bevel: 0.06, no: 'b' }); });
}

function stairs(w, cx, sz) {               // two flights up to the wall top, one on each side of the gap
  const N = 10, run = 0.46, rise = 3 / N, w0 = 0.6, w1 = 2.9, zc = sz * (160 + (w0 + w1) / 2), dz = w1 - w0, zr = sz * (160 + w1 + 0.02);
  const step = { c: CAP, t: 'concrete' };
  for (const d of [-1, 1]) {
    const x0 = cx + d * (GAP + 1.05), xe = x0 + d * N * run, b = w.near(cx, sz * 162), f = w.far(cx, sz * 162), L = 2.4;
    for (let i = 0; i < N; i++) {
      const x = x0 + d * (i + 0.5) * run, h = rise * (i + 1);
      b.box(x, h - rise - 0.06, zc, run + 0.06, rise + 0.06, dz, { ...step, c: i % 2 ? CAP : 0xd5cfc0, bevel: 0.05, no: d > 0 ? 'be' : 'bw', ao0: 0.72 });
      f.box(x, 0, zc, run, h, dz, { ...step, no: (d > 0 ? 'be' : 'bw') + (sz > 0 ? 'n' : 's'), ao0: 0.7 });
      w.solid(x - run / 2, -0.4, sz * (160 + w0), x + run / 2, h, sz * (160 + w1), 'stairs');
    }
    const B = w.base(cx, sz * 162), xl = xe + (d * L) / 2;
    B.box(xl, -0.1, zc, L, 3.1, dz + 0.3, { c: CON, t: 'concrete', bevel: 0.1, ao0: 0.6, no: sz > 0 ? 'bn' : 'bs', top: { c: CAP } });
    w.solid(xe, -0.4, sz * (160 + w0), xe + d * L, 3, sz * (160 + w1 + 0.15), 'stairs');
    // side wall of the flight: one sloped slab
    const X = [x0 - d * 0.3, xe + d * 0.05], P = [[X[0], -0.1], [X[1], -0.1], [X[1], 3.55], [X[1] - d * 0.2, 3.6], [X[0] + d * 0.1, 0.75], [X[0], 0.6]], th = 0.34;
    const za = zr + sz * 0.16, zb = za - sz * th, o = { c: CON, t: 'concrete' };
    const ring = (z) => P.map(([x, y]) => [x, y, z]), RA = ring(za), RB = ring(zb), ccw = d * sz > 0;
    const face = (R, n, flip) => { const st = B.vertexCount; R.forEach((p) => B.vert(p, n, p[0] / 4, p[1] / 4, { ...o, ao: p[1] < 0 ? 0.65 : 1 })); for (let i = 1; i + 1 < R.length; i++) flip ? B.tri(st, st + i + 1, st + i) : B.tri(st, st + i, st + i + 1); };
    face(RA, [0, 0, sz], !ccw); face(RB, [0, 0, -sz], ccw);
    for (let i = 1; i < P.length; i++) { const j = (i + 1) % P.length, q = [RA[i], RB[i], RB[j], RA[j]]; if (ccw) B.quad(q[0], q[1], q[2], q[3], { ...o, c: CAP }); else B.quad(q[1], q[0], q[3], q[2], { ...o, c: CAP }); }
    for (let i = 0; i < 5; i++) { const k = i / 5, k1 = (i + 1) / 5, xa = X[0] + (X[1] - X[0]) * k, xb = X[0] + (X[1] - X[0]) * k1; w.solid(xa, -0.4, za, xb, 0.6 + 3 * (k + k1) / 2, zb, 'stairs'); }
    // hand rail: chunky posts and one round rail
    const rail = { c: 0x5f7f8f, t: 'metal' }, zm = (za + zb) / 2, pts = [[X[0] + d * 0.3, 1.55, zm], [X[1], 4.35, zm], [xe + d * (L - 0.15), 4.35, zm]];
    b.tube([[pts[0][0], 0.6, zm], pts[0], pts[1], pts[2], [pts[2][0], 3.0, zm]], 0.07, { ...rail, seg: 6 });
    for (const [x, y0, y1] of [[(X[0] + X[1]) / 2, 2.0, 3.0], [X[1], 3.5, 4.35], [xe + d * L * 0.5, 2.95, 4.35]]) b.cyl(x, y0, zm, 0.06, 0.06, y1 - y0, { ...rail, seg: 6, cap: '' });
    b.box(xe + d * L * 0.55, 2.98, zm, L * 0.9, 0.3, 0.3, { c: CAP, t: 'concrete', bevel: 0.06, no: 'b' });
  }
}
