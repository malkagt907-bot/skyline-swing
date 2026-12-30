// The oval stadium and its whole block (forecourt, corner lawns, four little shops). See ../README.md
// Everything round is a "ring": a profile of [d, y] points (d = metres inwards from the roof edge) pulled round the oval.
import * as L from '../layout.js';

const G = 0.18, N = 48, A = 50, B = 32.5, E = 2.3, CX = L.ANCHOR.stadium.x, CZ = L.ANCHOR.stadium.z;
const CORAL = 0xd2664b, CORAL_D = 0xb04c38, CONC = 0xc9beab, CONC_D = 0xa99e8d, ROOFC = 0xe9e1d0, STEEL = 0x8795a3, WHITE = 0xf2eee2;
const SEATS = [0xd95c41, 0xe6a94a, 0x4f9fae, 0x5fb38a, 0x5d86bd, 0xd98a7c];
const BAN = [[0x7a5bb0, 0xe07a9a], [0xe58a35, 0xf2cf5b], [0x2f9c96, 0x9fdcb8], [0xd24b5a, 0xf0a65a], [0x3f7fc0, 0x8fd0e0], [0xd86a9c, 0xf3c56a]];
const GATES = [47, 11, 23, 35];                                   // bays on the axes: east, north, west, south
const isGate = (i) => GATES.includes(((i % N) + N) % N);
const icon = (u, v) => [u / 4 + 0.01, 1 - (v + 1) / 4 + 0.01, u / 4 + 0.24, 1 - v / 4 - 0.01];      // picture (column, row from top) of the tile `icons`

// ---- the oval: node(t) for t in bays, even steps along the edge, counter-clockwise from above
const TAB = (() => {
  const M = 4000, p = [], s = [0];
  for (let k = 0; k <= M; k++) {
    const a = (k / M) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a);
    p.push([A * Math.sign(c) * Math.abs(c) ** (2 / E), -B * Math.sign(q) * Math.abs(q) ** (2 / E)]);
    if (k) s.push(s[k - 1] + Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]));
  }
  return { M, p, s, per: s[M] };
})();
const BAY = TAB.per / N, memo = new Map();
function along(u) {
  const S = ((((u + 0.5) * BAY) % TAB.per) + TAB.per) % TAB.per; let lo = 0, hi = TAB.M;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (TAB.s[m] <= S) lo = m; else hi = m; }
  const f = (S - TAB.s[lo]) / (TAB.s[hi] - TAB.s[lo] || 1);
  return [TAB.p[lo][0] + (TAB.p[hi][0] - TAB.p[lo][0]) * f, TAB.p[lo][1] + (TAB.p[hi][1] - TAB.p[lo][1]) * f];
}
function node(t) {                                                // point on the edge + outward direction
  const key = Math.round(t * 64), got = memo.get(key); if (got) return got;
  const u = key / 64, p = along(u), a = along(u - 0.15), b = along(u + 0.15), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const n = { x: p[0], z: p[1], nx: -(b[1] - a[1]) / l, nz: (b[0] - a[0]) / l }; memo.set(key, n); return n;
}
const P = (t, d, y) => { const n = node(t); return [n.x - n.nx * d, y, n.z - n.nz * d]; };
const oval = (d, k = 1) => { const o = []; for (let i = 0; i < N * k; i++) { const p = P(i / k, d, 0); o.push([p[0], p[2]]); } return o; };

/** Pull a profile round the oval. o.skip(bay), o.col(bay, j), o.sub pieces per bay, o.whole = one whole tile (x rep) per bay. */
function ring(b, prof, o = {}) {
  const sub = o.sub || 2, m = b.mOf(o); let v = 0;
  for (let j = 0; j + 1 < prof.length; j++) {
    const [d0, y0] = prof[j], [d1, y1] = prof[j + 1], l = Math.hypot(d1 - d0, y1 - y0), vn = (y1 - y0) / l, vu = (d1 - d0) / l, dv = o.whole ? 1 : l / m, v0 = o.whole ? 0 : v;
    for (let i = 0; i < N; i++) {
      if (o.skip && o.skip(i, j)) continue;
      const q = o.col ? { ...o, c: o.col(i, j) } : o, k0 = o.ao0 === undefined ? 1 : o.ao0;
      for (let s = 0; s < sub; s++) {
        const ta = i + s / sub, tb = i + (s + 1) / sub, na = node(ta), nb = node(tb), NA = [na.nx * vn, vu, na.nz * vn], NB = [nb.nx * vn, vu, nb.nz * vn];
        const f = o.whole ? o.rep || 1 : BAY / m, ua = ta * f, ub = tb * f;
        const a = b.vert(P(ta, d0, y0), NA, ua, v0, q, k0); b.vert(P(tb, d0, y0), NB, ub, v0, q, k0); b.vert(P(tb, d1, y1), NB, ub, v0 + dv, q); b.vert(P(ta, d1, y1), NA, ua, v0 + dv, q);
        b.tri(a, a + 1, a + 2).tri(a, a + 2, a + 3);
      }
    }
    v += l / m;
  }
}
/** Local frame on the oval: +Z points outwards, +X to the right seen from outside, origin on the edge line at height 0. */
const onRing = (b, t, fn) => { const n = node(t); b.at(n.x, 0, n.z, Math.atan2(n.nx, n.nz), fn); };

const LOW0 = 1.3, LOW = 6, LR = 0.5, LD = 0.8, UP0 = 5.6, UP = 6, UR = 0.5, UD = 0.75;       // two tiers of terraces
const lowY = (k) => LOW0 + LR * k, upY = (k) => UP0 + UR * k, lowD = (k) => 13 - LD * k, upD = (k) => 7.2 - UD * k;   // front edge of row k

function bowl(b) {
  // outside, bottom to top
  ring(b, [[3.45, 0], [3.45, 0.55], [3.6, 0.6]], { c: CONC_D, t: 'concrete', ao0: 0.6, skip: isGate });
  for (let i = 0; i < N; i++) if (!isGate(i)) arch(b, i);
  ring(b, [[3.6, 4.35], [1.5, 4.35]], { c: CONC_D, t: 'concrete', ao: 0.6, sub: 1 });
  ring(b, [[1.5, 4.35], [1.4, 4.45], [1.4, 4.95], [1.5, 5.05], [2.5, 5.05]], { c: CONC, t: 'concrete' });
  ring(b, [[2.5, 5.05], [2.35, 6.3], [1.95, 7.4], [1.45, 8.1]], { c: CORAL, t: 'plaster', ao0: 0.8 });
  ring(b, [[1.45, 8.1], [1.2, 8.15], [1.2, 8.6], [2.2, 8.65]], { c: CONC, t: 'concrete' });
  ring(b, [[2.2, 8.65], [2.0, 10.25]], { c: CORAL_D, t: 'win_office', whole: true, rep: 2, vary: 1 });
  ring(b, [[2.0, 10.25], [1.1, 10.3], [0.8, 11.9]], { c: CORAL, t: 'plaster' });
  // roof ring: light, gently rising inwards
  ring(b, [[0.8, 11.9], [-0.3, 12.0], [-0.45, 12.15], [-0.45, 12.65], [-0.25, 12.85]], { c: CONC, t: 'plain' });
  ring(b, [[-0.25, 12.85], [4.2, 13.7], [8.8, 14.05], [9.0, 13.95]], { c: ROOFC, t: 'plaster' });
  ring(b, [[9.0, 13.95], [9.0, 13.1]], { glow: 0.3, col: (i) => [0x4f9fae, 0x4f9fae, 0xe6a94a, 0xd95c41, 0xd95c41, 0x5fb38a][(i + 1) % 6] });
  ring(b, [[9.0, 13.1], [2.7, 11.9]], { c: 0xd8cfbe, t: 'plain', ao: 0.8 });
  ring(b, [[2.7, 11.9], [2.7, 10.2]], { c: CONC, t: 'concrete', sub: 1 });
  ring(b, [[2.7, 10.2], [2.7, upY(UP - 1)]], { c: CORAL, t: 'plaster', sub: 1 });
  // terraces, top to bottom
  const u = []; for (let k = UP - 1; k >= 0; k--) u.push([k === UP - 1 ? 2.7 : upD(k + 1), upY(k)], [upD(k), upY(k)]);
  ring(b, u, { c: CONC, t: 'concrete', sub: 1 });
  ring(b, [[7.2, UP0], [7.2, UP0 + 0.55], [7.35, UP0 + 0.55], [7.35, 4.75]], { col: (i, j) => (j < 2 ? WHITE : SEATS[Math.floor(((i + 1) % N) / 3) % 5]), glow: 0.18 });
  ring(b, [[7.35, 4.75], [7.35, lowY(LOW - 1)]], { c: CONC_D, t: 'concrete', ao: 0.8 });
  const l = []; for (let k = LOW - 1; k >= 0; k--) l.push([k === LOW - 1 ? 7.35 : lowD(k + 1), lowY(k)], [lowD(k), lowY(k)]);
  ring(b, l.slice(0, 2), { c: CONC, t: 'concrete' });                                        // walkway: also the roof of the gate tunnels
  ring(b, l.slice(1), { c: CONC, t: 'concrete', sub: 1, skip: isGate });
  ring(b, [[13, LOW0], [13, LOW0 + 0.5], [13.2, LOW0 + 0.5], [13.2, 0]], { skip: isGate, col: (i, j) => (j < 2 ? WHITE : [0x2f7f9c, 0x2f7f9c, 0xc9523a][((i + 1) >> 1) % 3]) });
  // gate passages: side walls, ceiling, lintel
  for (const i of GATES) {
    const w = { c: 0xdccfb8, t: 'plaster', ao0: 0.75 };
    for (const [t, f] of [[i, 1], [i + 1, 0]]) {
      const wall = (d0, d1, y1) => { const a = P(t, d0, 0), c = P(t, d1, 0), A1 = [a[0], y1, a[2]], C1 = [c[0], y1, c[2]]; if (f) b.quad(a, c, C1, A1, w); else b.quad(c, a, A1, C1, w); };
      wall(3.6, 8.2, 3.35); for (let k = 0; k < LOW - 1; k++) wall(lowD(k + 1), lowD(k), lowY(k));
    }
    b.quad(P(i, 3.6, 3.35), P(i + 1, 3.6, 3.35), P(i + 1, 9, 3.35), P(i, 9, 3.35), { c: 0xc8bca6, ao: 0.6 });      // placeholder order, flipped below
    b.quad(P(i, 9, 3.35), P(i + 1, 9, 3.35), P(i + 1, 3.6, 3.35), P(i, 3.6, 3.35), { c: 0xc8bca6, ao: 0.6 });
    b.quad(P(i + 1, 9, 3.35), P(i, 9, 3.35), P(i, 9, 3.8), P(i + 1, 9, 3.8), { c: 0xe6a94a, glow: 0.2 });
  }
}

/** Ground floor of one bay: a round arch with a lit front behind it. */
function arch(b, i) {
  const S = 5, hw = 0.37, spring = 2.35, top = 3.75, y1 = 4.35, d = 3.6, di = 4.25, pts = [[0.5 - hw, 0.6]];
  for (let k = 0; k <= S; k++) { const a = Math.PI * (1 - k / S); pts.push([0.5 + Math.cos(a) * hw, spring + Math.sin(a) * (top - spring)]); }
  pts.push([0.5 + hw, 0.6]);
  const F = (u, y, dd = d) => P(i + u, dd, y), o = { c: 0xd9ccb5, t: 'plaster' }, c = i % 2 ? 0xc2694c : 0x4d8f92;
  b.quad(F(0, 0.6), F(0.5 - hw, 0.6), F(0.5 - hw, y1), F(0, y1), { ...o, ao0: 0.75 }); b.quad(F(0.5 + hw, 0.6), F(1, 0.6), F(1, y1), F(0.5 + hw, y1), { ...o, ao0: 0.75 });
  for (let k = 1; k < pts.length - 2; k++) b.quad(F(...pts[k]), F(...pts[k + 1]), F(pts[k + 1][0], y1), F(pts[k][0], y1), o);
  for (let k = 0; k + 1 < pts.length; k++) b.quad(F(...pts[k]), F(...pts[k], di), F(...pts[k + 1], di), F(...pts[k + 1]), { c: CORAL, ao: 0.85 });
  b.quad(F(0.5 - hw, 0.55, di), F(0.5 + hw, 0.55, di), F(0.5 + hw, top, di), F(0.5 - hw, top, di), { t: i % 4 === 0 ? 'shop_door' : 'shop_b', c, uv: [0, 0, 2, 1], glow: 0.12 });
}

function ribs(b) {
  const pr = [[0, 1.55, 1.25], [4.4, 1.2, 1.15], [8.3, 0.55, 1.0], [11.9, -0.2, 0.95]], back = 3.7;      // height, how far in, width
  for (let i = 0; i < N; i++) onRing(b, i, () => {
    for (let k = 0; k + 1 < pr.length; k++) {
      const [y0, d0, w0] = pr[k], [y1, d1, w1] = pr[k + 1], g = 0.2, h0 = w0 / 2, h1 = w1 / 2, o = { c: CONC, t: 'concrete', ao0: k ? 1 : 0.65 };
      b.quad([-h0 + g, y0, -d0], [h0 - g, y0, -d0], [h1 - g, y1, -d1], [-h1 + g, y1, -d1], o);
      b.quad([h0 - g, y0, -d0], [h0, y0, -d0 - g], [h1, y1, -d1 - g], [h1 - g, y1, -d1], o); b.quad([-h0, y0, -d0 - g], [-h0 + g, y0, -d0], [-h1 + g, y1, -d1], [-h1, y1, -d1 - g], o);
      b.quad([h0, y0, -d0 - g], [h0, y0, -back], [h1, y1, -back], [h1, y1, -d1 - g], o); b.quad([-h0, y0, -back], [-h0, y0, -d0 - g], [-h1, y1, -d1 - g], [-h1, y1, -back], o);
    }
    const R = [[-0.5, 12.8], [4.2, 13.7], [9.06, 14.08]], h = 0.2, w = 0.2, o = { c: 0xcfc4af };         // roof seam
    for (let k = 0; k < 2; k++) {
      const [d0, y0] = R[k], [d1, y1] = R[k + 1];
      b.quad([-w, y0 + h, -d0], [w, y0 + h, -d0], [w, y1 + h, -d1], [-w, y1 + h, -d1], o);
      b.quad([w, y0 - 0.1, -d0], [w, y1 - 0.1, -d1], [w, y1 + h, -d1], [w, y0 + h, -d0], o); b.quad([-w, y1 - 0.1, -d1], [-w, y0 - 0.1, -d0], [-w, y0 + h, -d0], [-w, y1 + h, -d1], o);
    }
    b.quad([-w, 12.0, 0.5], [w, 12.0, 0.5], [w, 13.0, 0.5], [-w, 13.0, 0.5], o);
  });
}

// ---- banners between the ribs: glowing cloth with big simple pictures
function banners(b) {
  const r = L.rng(31);
  for (let i = 0; i < N; i++) {
    if (isGate(i)) continue;
    const [c0, c1] = BAN[(i * 5 + (i >> 2)) % 6], o = { glow: 0.45, sway: 0.12 }, kind = i % 3;
    onRing(b, i + 0.5, () => {
      const flat = (x0, y0, x1, y1, lift, q) => { const z = (y) => -0.75 + (y - 5.25) * 0.1 + lift; b.quad([x0, y0, z(y0)], [x1, y0, z(y0)], [x1, y1, z(y1)], [x0, y1, z(y1)], { ...o, ...q }); };
      if (kind === 0) {           // wide hanging banner with a wave
        const S = 4, W = 4.1, sag = (u) => Math.sin(u * Math.PI), top = (u) => 7.55 - sag(u) * 0.35, bot = (u) => 5.75 - sag(u) * 0.45, z = (u) => -0.95 + sag(u) * 0.25, X = (u) => (u - 0.5) * W, mid = (u) => bot(u) + 0.6 + 0.3 * Math.sin(u * 7 + i);
        for (let k = 0; k < S; k++) {
          const u = k / S, v = (k + 1) / S;
          b.quad([X(u), bot(u), z(u)], [X(v), bot(v), z(v)], [X(v), mid(v), z(v)], [X(u), mid(u), z(u)], { ...o, c: c1 }); b.quad([X(u), mid(u), z(u)], [X(v), mid(v), z(v)], [X(v), top(v), z(v)], [X(u), top(u), z(u)], { ...o, c: c0 });
        }
      } else if (kind === 1) {    // pair of tall flags
        for (const s of [-1, 1]) { const x = s * 1.15, cc = BAN[(i + s + 6) % 6]; flat(x - 0.6, 5.3, x + 0.6, 8.3, 0, { c: cc[0] }); flat(x - 0.6, 5.3, x + 0.6, 6.2, 0.04, { c: cc[1] }); }
      } else {                    // one flag with a picture
        const a = [[1, 0], [2, 0], [0, 3], [1, 3]][Math.floor(r() * 4)];
        flat(-0.95, 5.25, 0.95, 8.35, 0, { c: c0 }); flat(-0.95, 5.25, 0.95, 5.7, 0.04, { c: c1 }); flat(-0.95, 7.95, 0.95, 8.35, 0.04, { c: c1 }); flat(-0.75, 6.1, 0.75, 7.6, 0.06, { t: 'icons', uv: icon(...a) });
      }
    });
  }
}

/** Big friendly entrance on each of the four sides. */
function portals(b, w) {
  GATES.forEach((i, k) => onRing(b, i + 0.5, () => {
    const c = [0x3d8f95, CORAL, 0xd99a3e, 0x3d8f95][k], hw = 2.95, aw = BAN[k][0];
    for (const s of [-1, 1]) { b.box(s * hw, 0, -1.6, 1.1, 5.4, 3.6, { c, t: 'plaster', bevel: 0.14, no: 'b', ao0: 0.65 }); b.box(s * hw, 0, -1.6, 1.4, 0.7, 3.9, { c: CONC, t: 'stone', bevel: 0.1, no: 'b', ao0: 0.6 }); }
    b.box(0, 3.5, -1.55, 4.9, 1.75, 3.3, { c, t: 'plaster', bevel: 0.1 });
    b.box(0, 5.25, -1.55, 7.5, 0.5, 4.1, { c: CONC, t: 'concrete', bevel: 0.14 });
    [[1, 0], [2, 0], [0, 3], [1, 1]].forEach((q, j) => { const x = -1.65 + j * 1.1; b.quad([x - 0.5, 3.85, 0.13], [x + 0.5, 3.85, 0.13], [x + 0.5, 4.85, 0.13], [x - 0.5, 4.85, 0.13], { t: 'icons', uv: icon(...q), glow: 0.55 }); });
    b.quad([-2.35, 3.0, 1.5], [2.35, 3.0, 1.5], [2.35, 3.62, 0.15], [-2.35, 3.62, 0.15], { c: aw, t: 'stripe' }); b.quad([-2.35, 2.75, 1.5], [2.35, 2.75, 1.5], [2.35, 3.0, 1.5], [-2.35, 3.0, 1.5], { c: aw, t: 'stripe' });
    b.quad([2.35, 2.96, 1.48], [-2.35, 2.96, 1.48], [-2.35, 3.58, 0.13], [2.35, 3.58, 0.13], { c: 0xcbbfa8, ao: 0.7 });
  }));
  for (const i of GATES) {
    const n = node(i + 0.5), x = CX + n.x, z = CZ + n.z;
    if (Math.abs(n.nx) > 0.5) { const s = Math.sign(n.nx); for (const c of [-2.95, 2.95]) w.solid(x - s * 3.4, G, z + c - 0.6, x + s * 0.2, G + 5.75, z + c + 0.6); w.solid(x - s * 3.6, G + 3.45, z - 3.7, x + s * 0.5, G + 5.75, z + 3.7); }
    else { const s = Math.sign(n.nz); for (const c of [-2.95, 2.95]) w.solid(x + c - 0.6, G, z - s * 3.4, x + c + 0.6, G + 5.75, z + s * 0.2); w.solid(x - 3.7, G + 3.45, z - s * 3.6, x + 3.7, G + 5.75, z + s * 0.5); }
  }
}

function seats(near, far) {
  const r = L.rng(5), section = (i) => Math.floor((((i + 1) % N) + N) % N / 3);
  const colour = (i, up, k) => { const s = section(i); return s % 4 === (up ? 2 : 0) && k % 3 === 2 ? WHITE : SEATS[(s + (up ? 2 : 0)) % 5]; };
  for (const up of [false, true]) for (let k = 0; k < (up ? UP : LOW - 1); k++) {
    const y = up ? upY(k) : lowY(k), d = up ? upD(k) : lowD(k), dep = up ? UD : LD;
    ring(far, [[d - dep + 0.12, y + 0.5], [d - 0.1, y + 0.14]], { sub: 1, skip: (i) => !up && isGate(i), col: (i) => colour(i, up, k) });
    for (let i = 0; i < N; i++) {
      if (!up && isGate(i)) continue;
      const a0 = P(i, d - 0.4, 0), a1 = P(i + 1, d - 0.4, 0), len = Math.hypot(a1[0] - a0[0], a1[2] - a0[2]), ex = (a1[0] - a0[0]) / len, ez = (a1[2] - a0[2]) / len;
      const gl = (i + 1) % 3 === 0 ? 0.7 : 0.06, gr = (i + 2) % 3 === 0 ? 0.7 : 0.06, n = Math.max(1, Math.floor((len - gl - gr) / 0.96)), step = (len - gl - gr) / n, o = { c: colour(i, up, k) };
      for (let j = 0; j < n; j++) {
        const s = gl + (j + 0.5) * step, h = 0.36, zb = -0.26, zf = 0.24;
        near.at(a0[0] + ex * s, y, a0[2] + ez * s, Math.atan2(-ez, ex) + Math.PI, () => {            // local +Z = towards the pitch
          near.quad([-h, 0.1, zf], [h, 0.1, zf], [h, 0.3, zf], [-h, 0.3, zf], { ...o, ao0: 0.7 }); near.quad([-h, 0.3, zf], [h, 0.3, zf], [h, 0.25, zb], [-h, 0.25, zb], { ...o, ao: 0.92 });
          near.quad([-h, 0.25, zb], [h, 0.25, zb], [h * 0.86, 0.72, zb - 0.08], [-h * 0.86, 0.72, zb - 0.08], { ...o, ao0: 0.75 }); near.quad([h, 0.1, zb - 0.02], [-h, 0.1, zb - 0.02], [-h * 0.86, 0.72, zb - 0.1], [h * 0.86, 0.72, zb - 0.1], { ...o, ao: 0.8 });
          if (r() < 0.13) near.box(0, 0.28, 0, 0.5, 0.34, 0.16, { c: [0xf2cf5b, 0xe9dcc0, 0xd86a9c, 0x7a5bb0, 0x9cc7a0][Math.floor(r() * 5)], no: 'b' });
        });
      }
    }
    for (let i = 2; i < N; i += 3) {                                 // half steps in the gangways
      if ((!up && (isGate(i) || isGate(i - 1))) || (up && k === UP - 1)) continue;
      const p = P(i, d - dep + 0.18, y), n = node(i); near.at(p[0], y, p[2], Math.atan2(-n.nx, -n.nz), () => near.box(0, 0, 0, 1.1, 0.25, 0.36, { c: 0xd9b25a, t: 'concrete', no: 'bn' }));
    }
  }
}

function pitch(b, near, w) {
  b.poly(oval(13.1, 2), 0.02, { c: 0xc8714f, t: 'plain' }); b.poly(oval(14.5, 2), 0.06, { c: 0x79c04f, t: 'pitch' });
  const PX = 26, PZ = 14, y = 0.1, h = 0.08, W = { c: 0xfaf8ee }, Q = (x0, x1, z0, z1) => b.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], W);
  const H = (x0, x1, z) => Q(Math.min(x0, x1), Math.max(x0, x1), z - h, z + h), V = (x, z) => Q(x - h, x + h, -z, z);
  H(-PX - h, PX + h, -PZ); H(-PX - h, PX + h, PZ); V(0, PZ);
  b.disc(0, y + 0.01, 0, 4.6 + h, { ...W, r0: 4.6 - h, seg: 32 }); b.disc(0, y + 0.01, 0, 0.28, { ...W, seg: 10 });
  for (const s of [-1, 1]) {
    V(s * PX, PZ); V(s * (PX - 8.5), 8); V(s * (PX - 3.4), 4.2); for (const q of [-1, 1]) { H(s * PX, s * (PX - 8.5), q * 8); H(s * PX, s * (PX - 3.4), q * 4.2); }
    const a = Math.acos(2.7 / 4.6), m = s > 0 ? Math.PI : 0; b.disc(s * (PX - 5.8), y + 0.01, 0, 0.24, { ...W, seg: 8 }); b.disc(s * (PX - 5.8), y + 0.01, 0, 4.6 + h, { ...W, r0: 4.6 - h, seg: 12, arc: [m - a, m + a] });
    for (const q of [-1, 1]) {
      const X = s * PX, Z = q * PZ, m2 = s > 0 ? (q > 0 ? Math.PI / 2 : Math.PI) : q > 0 ? 0 : Math.PI * 1.5; b.disc(X, y + 0.01, Z, 1 + h, { ...W, r0: 1 - h, seg: 5, arc: [m2, m2 + Math.PI / 2] });
      near.cyl(X, 0.06, Z, 0.05, 0.05, 1.5, { seg: 5, c: 0xf2cf5b }); for (const f of [[[X, 1.1, Z], [X - s * 0.6, 1.1, Z]], [[X - s * 0.6, 1.1, Z], [X, 1.1, Z]]]) near.quad(f[0], f[1], [f[1][0], 1.5, Z], [f[0][0], 1.5, Z], { c: CORAL, sway: 0.2 });
    }
    // goal
    const x = s * (PX + 0.1), X = s * (PX + 1.9), gw = 3, gh = 2.3, g = { c: 0xd8d6cc, seg: 5 }, net = { c: 0xf6f4ea, ends: false };
    b.tube([[x, 0, -gw], [x, gh - 0.12, -gw], [x, gh, -gw + 0.12], [x, gh, gw - 0.12], [x, gh - 0.12, gw], [x, 0, gw]], 0.13, { c: 0xfaf8ee, seg: 6 });
    for (const q of [-1, 1]) near.tube([[x, gh, q * gw], [x + s * 0.9, gh, q * gw], [X, 0.1, q * gw]], 0.07, g); near.tube([[X, 0.1, -gw], [X, 0.1, gw]], 0.07, g);
    for (let k = 1; k < 8; k++) { const z = -gw + (k * 2 * gw) / 8; near.bar([x + s * 0.9, gh, z], [X, 0.1, z], 0.045, net); near.bar([x, gh, z], [x + s * 0.9, gh, z], 0.045, net); }
    for (const k of [0, 0.25, 0.5, 0.75]) { const u = x + s * (0.9 + 0.9 * k), v = gh - (gh - 0.1) * k; near.bar([u, v, -gw], [u, v, gw], 0.045, net); }
    for (const q of [-1, 1]) w.solid(CX + x - 0.12, G, CZ + q * gw - 0.12, CX + x + 0.12, G + gh, CZ + q * gw + 0.12); w.solid(CX + x - 0.12, G + gh - 0.12, CZ - gw, CX + x + 0.12, G + gh + 0.12, CZ + gw);
  }
  // low picture boards along the south side and behind the goals; dugouts on the north side
  const board = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / 3), ry = Math.abs(x1 - x0) > 1 ? (z0 > 0 ? Math.PI : 0) : x0 > 0 ? -Math.PI / 2 : Math.PI / 2;
    for (let k = 0; k < n; k++) {
      const f = (k + 0.5) / n, x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f;
      b.at(x, 0.06, z, ry, () => b.box(0, 0, 0, len / n - 0.06, 0.95, 0.25, { c: BAN[(k + Math.round(Math.abs(x0))) % 6][0], glow: 0.12, no: 'b', bevel: 0.05 }));
      near.at(x, 0.06, z, ry, () => near.quad([-0.4, 0.1, 0.15], [0.4, 0.1, 0.15], [0.4, 0.86, 0.15], [-0.4, 0.86, 0.15], { t: 'icons', glow: 0.3, uv: icon(...[[1, 0], [2, 0], [0, 3], [1, 3]][k % 4]) }));
    }
    w.solid(CX + Math.min(x0, x1) - 0.13, G, CZ + Math.min(z0, z1) - 0.13, CX + Math.max(x0, x1) + 0.13, G + 1.0, CZ + Math.max(z0, z1) + 0.13);
  };
  board(-22, 16.2, -3.4, 16.2); board(3.4, 16.2, 22, 16.2); for (const s of [-1, 1]) { board(s * 30.6, -10, s * 30.6, -3.6); board(s * 30.6, 3.6, s * 30.6, 10); }
  for (const s of [-1, 1]) {
    const x = s * 9, c = s < 0 ? 0x3d8f95 : CORAL, pr = [[-1.3, 0.2], [-1.35, 1.2], [-1.05, 1.95], [-0.2, 2.3], [0.75, 2.3]];
    b.at(x, 0.06, -17.2, 0, () => {
      b.box(0, 0, -0.25, 7.4, 0.22, 2.3, { c: CONC, t: 'concrete', no: 'b', bevel: 0.05 });
      for (let k = 0; k + 1 < pr.length; k++) { const [z0, y0] = pr[k], [z1, y1] = pr[k + 1]; b.quad([3.6, y0, z0], [-3.6, y0, z0], [-3.6, y1, z1], [3.6, y1, z1], { c, t: 'plaster' }); b.quad([-3.6, y0, z0 + 0.08], [3.6, y0, z0 + 0.08], [3.6, y1 - 0.08, z1 + 0.05], [-3.6, y1 - 0.08, z1 + 0.05], { c: 0xe4d8c0, ao: 0.8 }); }
      b.box(0, 2.16, 0.78, 7.4, 0.24, 0.14, { c: WHITE }); for (const q of [-3.6, 3.6]) b.box(q, 0.2, -0.3, 0.16, 2.1, 2.05, { c: WHITE, ao: 0.95 });
    });
    for (let k = 0; k < 6; k++) { near.box(x - 2.75 + k * 1.1, 0.28, -17.75, 0.8, 0.5, 0.6, { c: 0xe6a94a, bevel: 0.06, no: 'b' }); near.box(x - 2.75 + k * 1.1, 0.78, -18.05, 0.8, 0.6, 0.18, { c: 0xe6a94a, no: 'b' }); }
    w.solid(CX + x - 3.7, G, CZ - 18.6, CX + x + 3.7, G + 0.3, CZ - 16.3); w.solid(CX + x - 3.7, G + 0.3, CZ - 18.6, CX + x + 3.7, G + 1.9, CZ - 18.3); w.solid(CX + x - 3.7, G + 2.1, CZ - 18.3, CX + x + 3.7, G + 2.4, CZ - 16.35);
  }
  // players' tunnel out of the south gate: a striped round cover
  const S = 6, hw = 2.2, z0 = 19.6, z1 = 16.4, X = (q) => Math.cos(q) * hw, Y = (q) => 1.5 + Math.sin(q) * 1.3;
  for (let k = 0; k < S; k++) {
    const a = Math.PI * (k / S), c = Math.PI * ((k + 1) / S);
    b.quad([X(a), Y(a), z0], [X(a), Y(a), z1], [X(c), Y(c), z1], [X(c), Y(c), z0], { c: k % 2 ? CORAL : WHITE, t: 'plaster' }); b.quad([X(a) * 0.97, Y(a) - 0.03, z1], [X(a) * 0.97, Y(a) - 0.03, z0], [X(c) * 0.97, Y(c) - 0.05, z0], [X(c) * 0.97, Y(c) - 0.05, z1], { c: 0xe4d8c0, ao: 0.75 });
  }
  for (const s of [-1, 1]) { b.box(s * hw, 0, (z0 + z1) / 2, 0.22, 1.52, z0 - z1, { c: WHITE, no: 'b', ao0: 0.7 }); w.solid(CX + s * hw - 0.11, G, CZ + z1, CX + s * hw + 0.11, G + 2.0, CZ + z0); }
  w.solid(CX - 1.7, G + 2.5, CZ + z1, CX + 1.7, G + 2.8, CZ + z0);
}

function roofThings(b, near, w) {
  for (let i = 1; i < N; i += 4) {                    // flags
    const [X, , Z] = P(i, 0.9, 0), c = [CORAL, 0xe6a94a, 0x4f9fae, 0x7a5bb0][(i >> 2) % 4], q = [[X, 15.7, Z], [X + 1.9, 15.85, Z + 0.25], [X + 1.9, 16.75, Z + 0.25], [X, 17.0, Z]], o = { c, sway: 0.5, glow: 0.1, shadow: false };
    b.cyl(X, 12.9, Z, 0.09, 0.06, 4.2, { seg: 5, c: WHITE }); b.quad(...q, o); b.quad(q[1], q[0], q[3], q[2], o);
  }
  for (const s of [-1, 1]) {                          // two picture scoreboards, facing the pitch
    const x = s * 43.6; b.at(x, 13.7, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2, () => {
      for (const q of [-3.6, 3.6]) b.box(q, -0.3, -0.5, 0.55, 2, 0.55, { c: STEEL, t: 'metal', no: 'b' });
      b.box(0, 1.5, -0.4, 11.6, 5.2, 0.9, { c: 0x46545f, bevel: 0.16 }); b.box(0, 6.6, -0.4, 12.2, 0.4, 1.3, { c: CORAL, bevel: 0.1 });
      const ic = (cx, cy, h, u, v) => b.quad([cx - h, cy - h, 0.08], [cx + h, cy - h, 0.08], [cx + h, cy + h, 0.08], [cx - h, cy + h, 0.08], { t: 'icons', uv: icon(u, v), glow: 0.7 });
      ic(0, 4.1, 2, 1, 3); ic(-3.9, 4.9, 1.1, 0, 0); ic(3.9, 4.9, 1.1, 1, 0);
      for (let k = 0; k < 3; k++) for (const q of [-1, 1]) { const u = q * 3.9 - 1.1 + k * 0.78; b.quad([u, 2.2, 0.08], [u + 0.62, 2.2, 0.08], [u + 0.62, 2.95, 0.08], [u, 2.95, 0.08], { c: k < (q > 0 ? 2 : 1) ? 0xf2cf5b : 0x6b7a86, glow: 0.7 }); }
    });
    w.solid(CX + x - s * 0.1, G + 15.2, CZ - 5.9, CX + x + s * 0.9, G + 20.7, CZ + 5.9);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {   // floodlights in the four corners
    const x = sx * 45.5, z = sz * 28.8; b.box(x, 0, z, 2, 0.9, 2, { c: CONC, t: 'concrete', bevel: 0.12, no: 'b', ao0: 0.65 }); b.cyl(x, 0.9, z, 0.5, 0.3, 22, { seg: 8, c: 0xd9d3c4, cap: '' });
    b.at(x, 23, z, Math.atan2(-x, -z), () => {
      b.push().rotX(0.35); b.box(0, 0, 0.3, 5.6, 3.6, 0.45, { c: STEEL, t: 'metal', bevel: 0.1 });
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { b.push().move(-2.05 + i * 1.37, 0.95 + j * 1.65, 0.52).rotX(Math.PI / 2); b.cyl(0, 0, 0, 0.52, 0.6, 0.16, { seg: 8, c: 0xe7e2d4, top: { c: 0xfff3c4, glow: 0.95 } }); b.pop(); }
      b.pop();
    });
    w.solid(CX + x - 1, G, CZ + z - 1, CX + x + 1, G + 0.9, CZ + z + 1); w.solid(CX + x - 0.42, G, CZ + z - 0.42, CX + x + 0.42, G + 23.2, CZ + z + 0.42); w.solid(CX + x - 2.4, G + 22.9, CZ + z - 1.9, CX + x + 2.4, G + 26.6, CZ + z + 1.9);
  }
  for (let i = 0; i < N; i++) near.bar(P(i, 2.75, 9.3), P(i, 8.2, 12.9), 0.26, { c: WHITE, ends: false });
}

// ---- collision: terraces, walls and roof as boxes that follow the oval in steps
function solids(w) {
  const curve = (d) => { const q = []; for (let k = 0; k <= 400; k++) { const p = P(-0.5 + (12 * k) / 400, d, 0); q.push([Math.max(0, p[0]), Math.max(0, -p[2])]); } return q; };   // north-east quarter, east axis → north axis
  const zAt = (C, x) => { for (let k = 1; k < C.length; k++) if (C[k][0] <= x) { const a = C[k - 1], b = C[k]; return a[1] + ((b[1] - a[1]) * (a[0] - x)) / (a[0] - b[0] || 1); } return C[C.length - 1][1]; };
  const xAt = (C, z) => { for (let k = 1; k < C.length; k++) if (C[k][1] >= z) { const a = C[k - 1], b = C[k]; return a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1] || 1); } return C[C.length - 1][0]; };
  const steps = (dOut, dIn, y0, y1, err, gap) => {
    const o = curve(dOut), q = curve(dIn); let m = 0; while (m < 400 && Math.abs(node(-0.5 + (12 * m) / 400).nx) > 0.72) m++;   // where the side turns into the end
    const xm = o[m][0], zm = q[m][1], add = (a, b, c, d) => { if (b - a > 0.1 && d - c > 0.1) w.solid(CX + a, G + y0, CZ + c, CX + b, G + y1, CZ + d); };
    const spans = (a, b) => (a > 0.01 ? [[a, b], [-b, -a]] : gap ? [[gap, b], [-b, -gap]] : [[-b, b]]);      // mirrored pair, or one piece across the axis (two with a gate)
    for (let x = 0; x < xm - 0.05;) { let x1 = x; const z = zAt(o, x); while (x1 < xm && z - zAt(o, x1) < err) x1 += 0.25; x1 = Math.min(x1, xm); const c = (x + x1) / 2, zi = zAt(q, Math.min(c, q[0][0])), zo = zAt(o, c); for (const [a, b] of spans(x, x1)) { add(a, b, zi, zo); add(a, b, -zo, -zi); } x = x1; }
    for (let z = 0; z < zm - 0.05;) { let z1 = z; const x = xAt(o, z); while (z1 < zm && x - xAt(o, z1) < err) z1 += 0.25; z1 = Math.min(z1, zm); const c = (z + z1) / 2, xi = xAt(q, c), xo = xAt(o, c); for (const [a, b] of spans(z, z1)) { add(xi, xo, a, b); add(-xo, -xi, a, b); } z = z1; }
  };
  const g = 2.35;
  steps(7.35, 13.1, 0, 2.3, 1.5, g); steps(7.35, 10.6, 2.3, 3.8, 1.5, 0);      // lower tier (the walkway also covers the gate passages)
  steps(2.7, 7.3, 3.4, 6.1, 1.5, 0); steps(2.7, 5.0, 6.1, 7.8, 1.5, 0);        // upper tier
  steps(1.6, 7.35, 0, 3.4, 1.7, g); steps(1.6, 2.9, 3.4, 12, 1.7, 0);          // ground floor, outer wall
  steps(-0.3, 4.2, 12, 13.3, 1.9, 0); steps(4.2, 9, 12.6, 13.95, 1.9, 0);      // roof ring
}

// ---- the block around it
function forecourt(b, near, w) {
  const { x0, x1, z0, z1 } = L.STADIUM_BLOCK;
  b.quad([x0, G, z1], [x1, G, z1], [x1, G, z0], [x0, G, z0], { c: 0xe2d3b4, t: 'cobble' });
  b.push().move(CX, G, CZ); ring(b, [[-0.9, 0.02], [-0.3, 0.02]], { c: 0xc98d63, t: 'stone', skip: isGate }); ring(b, [[1.2, 0.02], [3.5, 0.02]], { c: 0xa69a86, t: 'sidewalk', ao: 0.8 }); b.pop();
  for (const s of [-1, 1]) { const a = CX + s * 3.2, c = CX + s * 5.5; b.quad([a - 0.35, G + 0.02, 61.5], [a + 0.35, G + 0.02, 61.5], [c + 0.35, G + 0.02, z0], [c - 0.35, G + 0.02, z0], { c: 0xc98d63, t: 'stone' }); }
  const lawn = (sx, sz, lim) => {          // corner lawns with a stone edge
    const X = sx < 0 ? x0 + 1 : x1 - 1, Z = sz < 0 ? lim : z1 - 1.2, pts = [];
    for (let t = 0; t <= 12; t += 0.5) { const n = node(-0.5 + t), p = [CX + sx * (Math.abs(n.x) + Math.abs(n.nx) * 3.4), CZ + sz * (Math.abs(n.z) + Math.abs(n.nz) * 3.4)]; if (sx * (X - p[0]) > 0.8 && sz * (Z - p[1]) > 0.8) pts.push(p); }
    if (pts.length < 2) return; const poly = [...pts, [pts[pts.length - 1][0], Z], [X, Z], [X, pts[0][1]]];
    b.prism(poly, G - 0.02, G + 0.42, { c: CONC, t: 'stone', ao0: 0.7 });
    const n = poly.length, inner = poly.map((p, i) => { const a = poly[(i + n - 1) % n], c = poly[(i + 1) % n], u = [p[0] - a[0], p[1] - a[1]], v = [c[0] - p[0], c[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), nx = u[1] / lu + v[1] / lv, nz = -u[0] / lu - v[0] / lv, k = 0.4 / (1 + (u[0] * v[0] + u[1] * v[1]) / (lu * lv)), f = sx * sz; return [p[0] - nx * k * f, p[1] - nz * k * f]; });
    b.poly(inner, G + 0.46, { c: 0x77b84c, t: 'grass' });
    // solid: one box along each side of the corner
    const xs = pts.map((p) => p[0]), far = sx < 0 ? Math.min(...xs) : Math.max(...xs), m = pts[pts.length >> 1]; w.solid(X, G, Z, far, G + 0.44, pts[0][1]); w.solid(far, G, Z, m[0], G + 0.44, m[1]);
  };
  lawn(-1, 1); lawn(1, 1); lawn(-1, -1, 65); lawn(1, -1, 65);
  const GY = G + 0.46, put = (n, x, z, ry = 0, s = 1, y = G) => w.put(n, x, y, z, ry, s);
  for (const s of [-1, 1]) {
    const X = (x) => CX + s * x;
    put('palm', X(47.6), 119.5, 0.6 * s, 1, GY); put('palm', X(41.5), 126, 2.2, 0.9, GY); put('palm_small', X(48), 125.3, 1, 1, GY); put('tree_small', X(45.2), 121.8, 1, 0.9, GY);
    put('bush_flower', X(43.5), 123.6, 0, 1, GY); put('bush', X(48.2), 122.6, 1, 1, GY); put('fern', X(38.6), 126.6, 0, 1, GY); put('flowerbed', X(47), 127, 0, 1, GY);
    put('palm', X(47.4), 71, 1.4, 1, GY); put('bush_flower', X(43.8), 66.2, 0, 1, GY); put('bush', X(48.3), 68.4, 2, 1, GY); put('tree_blossom', X(47.6), 75.5, 0.5, 0.75, GY); put('fern', X(41.6), 65.9, 0, 1, GY);
    for (const [x, z, k] of [[30, 56.5, 1], [14, 55.2, 0.95]]) { planterRing(b, w, X(x), z); put('palm', X(x), z, x * s, k, G + 0.4); put('fern', X(x) + 0.5, z + 0.4, 1, 0.6, G + 0.4); }
    put('bench', X(22), 57.6, Math.PI); put('planter', X(19), 57.6); put('planter', X(25), 57.6); put('lamp_park', X(9.5), 58.2); put('lamp_park', X(33.2), 60.4); put('trash', X(26.8), 57.6);
    put('kiosk', X(20.5), 60.3, Math.PI); put('bench', X(48.9), 104, (-s * Math.PI) / 2); put('lamp_park', X(49.4), 112); put('lamp_park', X(49.4), 79);
    for (let k = 0; k < 6; k++) { const x = X(2.6 + k * 2.4), z = 52.5; near.cyl(x, G, z, 0.2, 0.17, 0.72, { seg: 8, c: 0x8c8375, t: 'stone' }); near.blob(x, G + 0.74, z, 0.2, 0.14, 0.2, { half: true, seg: 8, rings: 3, c: 0xe6a94a }); w.solid(x - 0.19, G, z - 0.19, x + 0.19, G + 0.85, z + 0.19); }
  }
  shops(b, w);
}
function planterRing(b, w, x, z) { b.cyl(x, G, z, 1.45, 1.35, 0.5, { seg: 12, c: CONC, t: 'stone', cap: '', ao0: 0.7 }); b.disc(x, G + 0.5, z, 1.36, { r0: 1.05, seg: 12, c: 0xe4d8c0 }); b.disc(x, G + 0.42, z, 1.08, { seg: 12, c: 0x6fa846, t: 'grass' }); w.solid(x - 1.2, G, z - 1.2, x + 1.2, G + 0.5, z + 1.2); }

function shops(b, w) {
  const S = [   // x0, wall tile, paint, trim, awning
    [114.3, 'win_brick', 0xb9604a, 0xe4d8c0, 0xc94f43], [122.3, 'win_plaster', 0xdfae52, 0xf0e6cf, 0x4d8f92], [199.7, 'win_shutter', 0x5fa99b, 0xf0e6cf, 0xe0a043], [207.7, 'win_arch', 0xc4775c, 0xe4d8c0, 0x4f86b5]];
  S.forEach(([x0, t, c, trim, aw], i) => {
    const x1 = x0 + 8, z0 = 53.3, z1 = 62, H = G + 4.4, top = H + 3.2 + (i % 3 ? 0 : 0.7), R = top + 0.5, cx = x0 + 4, cz = (z0 + z1) / 2, D = z1 - z0, open = ['w', '', '', 'e'][i], f = { bays: 3, floors: 1 };
    b.facade(x1, z0, x0, z0, G, H, { ...f, t: i % 2 ? 'shop_b' : 'shop_a', c: trim, glow: 0.1 }); b.quad([cx + 0.75, G, z0 - 0.05], [cx - 0.75, G, z0 - 0.05], [cx - 0.75, G + 2.9, z0 - 0.05], [cx + 0.75, G + 2.9, z0 - 0.05], { t: 'shop_door', c: aw, uv: [0.12, 0, 0.88, 0.75] });
    b.facade(x1, z0, x0, z0, H, top, { ...f, t, c, u0: i * 5, vary: 1 }); b.facade(x0, z1, x1, z1, H, top, { ...f, t, c, u0: i * 7 + 2, vary: 1 }); b.facade(x0, z1, x1, z1, G, H, { ...f, t: 'win_blank', c, ao0: 0.7 });
    for (const s of ['w', 'e']) { const a = s === 'w' ? [x0, z0, x0, z1] : [x1, z1, x1, z0], op = open === s; b.facade(...a, G, H, { ...f, t: op ? 'shop_b' : 'win_blank', c: op ? trim : c, ao0: 0.75 }); b.facade(...a, H, top, { ...f, t: op ? t : 'win_blank', c, u0: 3 + i, vary: 1 }); }
    b.box(cx, H - 0.22, cz, 8.24, 0.4, D + 0.3, { c: trim, bevel: 0.08, no: 'tb' }); b.box(cx, top, cz, 8.12 + i * 0.02, 0.45, D + 0.55, { c: trim, bevel: 0.12, no: 't' });
    const rim = 0.35, q = { c, t: 'plaster' }; b.box(cx, R, z0 + rim / 2, 8, 0.6, rim, { ...q, no: 'tb' }); b.box(cx, R, z1 - rim / 2, 8, 0.6, rim, { ...q, no: 'tb' }); for (const x of [x0 + rim / 2, x1 - rim / 2]) b.box(x, R, cz, rim, 0.6, D - rim * 2, { ...q, no: 'tbns' });
    for (const z of [z0 + rim / 2, z1 - rim / 2]) b.box(cx, R + 0.6, z, 8.04, 0.16, rim + 0.12, { c: trim, no: 'b' }); for (const x of [x0 + rim / 2, x1 - rim / 2]) b.box(x, R + 0.6, cz, rim + 0.02, 0.14, D - rim * 2, { c: trim, no: 'b' });
    b.quad([x0, R, z1], [x1, R, z1], [x1, R, z0], [x0, R, z0], { t: 'rooftar', c: 0xb9aea0 });
    const y = H - 0.75, zA = z0 - 1.35, a = x0 + 0.3, e = x1 - 0.3, s = { t: 'stripe', c: aw };            // awning + sign
    b.quad([e, y - 0.75, zA], [a, y - 0.75, zA], [a, y, z0 - 0.02], [e, y, z0 - 0.02], s); b.quad([e, y - 1.05, zA], [a, y - 1.05, zA], [a, y - 0.75, zA], [e, y - 0.75, zA], s); b.quad([a, y - 0.8, zA + 0.02], [e, y - 0.8, zA + 0.02], [e, y - 0.05, z0], [a, y - 0.05, z0], { c: 0xb9aea0, ao: 0.65 });
    b.box(cx, H + 0.2, z0 - 0.18, 5.2, 1.3, 0.24, { c: 0x8a5a38, t: 'wood', bevel: 0.06 }); b.quad([cx + 2.4, H + 0.27, z0 - 0.33], [cx - 2.4, H + 0.27, z0 - 0.33], [cx - 2.4, H + 1.43, z0 - 0.33], [cx + 2.4, H + 1.43, z0 - 0.33], { t: 'soon', uv: [0, i / 4, 1, i / 4 + 0.25], glow: 0.35 });
    w.solid(x0, G, z0, x1, R, z1); for (const z of [z0, z1 - rim]) w.solid(x0, R, z, x1, R + 0.75, z + rim); for (const x of [x0, x1 - rim]) w.solid(x, R, z0, x + rim, R + 0.74, z1);
    w.roof(x0 + rim, x1 - rim, z0 + rim, z1 - rim, R, { kind: 'shop' }); w.put('planter', x0 + 0.9, G, z1 + 0.9, 0);
  });
}

export function build(w) {
  const b = w.base(CX, CZ), n = w.near(CX, CZ), f = w.far(CX, CZ);
  forecourt(b, n, w);
  for (const q of [b, n, f]) q.push().move(CX, G, CZ);
  bowl(b); ribs(b); banners(b); portals(b, w); pitch(b, n, w); roofThings(b, n, w); seats(n, f);
  for (const q of [b, n, f]) q.pop();
  solids(w);
}
