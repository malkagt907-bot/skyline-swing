// The 3D maker: adds simple shapes to one big buffer. PURE (no three.js). Every module models with this, so all art
// shares one material, one texture set and one lighting. Units are metres, y up, front faces counter-clockwise.
//
//   const b = ...; b.box(0, 0, 0, 2, 1, 3, { c: 0xd95c41, t: 'plaster', bevel: 0.08 });
//
// Options for every shape (o):
//   c     colour 0xRRGGBB (default white)      t     tile name (default 'plain')      m   metres per repeat (default: the tile's)
//   ao    0..1 darkens all of it (default 1)   ao0   darkness at the BOTTOM of the shape, blends to ao at the top (contact shade)
//   glow  0..1 self-lit (lamps, signs)         sway  0..1 moves in the wind (leaves, flags)
//   vary  0..1 facade tiles: every window cell gets its own brightness/blinds
//   uv    [u0,v0,u1,v1] put this piece of the tile once over each face (signs, crate) instead of repeating by metres
//   shadow false = does not cast a ground shadow (thin or high-up things: cables, bridges, monorail deck)
import { TILE } from './tiles.js';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];   // 3 x 4 rows

/** How much rounder round things are made: 1 = as written. The city sets it for its street props (city/modules.js). Three and four sides stay: those are meant to be square. */
let FINE = 1; export const setFine = (k) => { FINE = k; };
export const finer = (n) => (FINE === 1 || n < 5 || n > 14 ? n : Math.round((n * FINE) / 2) * 2);
export class Builder {
  constructor() { this.pos = []; this.nor = []; this.uvs = []; this.col = []; this.fx = []; this.idx = []; this.M = ID; this.stack = []; }
  get vertexCount() { return this.pos.length / 3; }
  get triangles() { return this.idx.length / 3; }
  // ---- transform stack
  push() { this.stack.push(this.M); return this; }
  pop() { this.M = this.stack.pop(); return this; }
  mul(B) { const A = this.M, R = new Array(12); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) R[i * 4 + j] = A[i * 4] * B[j] + A[i * 4 + 1] * B[4 + j] + A[i * 4 + 2] * B[8 + j] + (j === 3 ? A[i * 4 + 3] : 0); this.M = R; return this; }
  move(x, y, z) { return this.mul([1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z]); }
  rotY(a) { const c = Math.cos(a), s = Math.sin(a); return this.mul([c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]); }
  rotX(a) { const c = Math.cos(a), s = Math.sin(a); return this.mul([1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]); }
  rotZ(a) { const c = Math.cos(a), s = Math.sin(a); return this.mul([c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]); }
  scale(x, y = x, z = x) { return this.mul([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0]); }
  /** Run fn with a local frame: at(x,y,z,rotY, fn). */
  at(x, y, z, ry, fn) { this.push().move(x, y, z); if (ry) this.rotY(ry); fn(this); return this.pop(); }
  // ---- raw vertex: p, n in local space, u v in repeats, k = extra ao factor
  vert(p, n, u, v, o, k = 1) {
    const M = this.M, x = p[0], y = p[1], z = p[2], c = o.c === undefined ? (o.t === 'rooftar' ? 0xa89d8a : 0xffffff) : o.c, t = TILE[o.t || 'plain'];
    if (!t) throw new Error('unknown tile ' + o.t);
    this.pos.push(M[0] * x + M[1] * y + M[2] * z + M[3], M[4] * x + M[5] * y + M[6] * z + M[7], M[8] * x + M[9] * y + M[10] * z + M[11]);
    // normals: cofactor matrix, correct under non-uniform scale
    // (worked out once per matrix and without small arrays: this runs millions of times while the city is built)
    if (this.K !== M) { this.K = M; this.Q = [M[5] * M[10] - M[6] * M[9], M[6] * M[8] - M[4] * M[10], M[4] * M[9] - M[5] * M[8], M[9] * M[2] - M[10] * M[1], M[10] * M[0] - M[8] * M[2], M[8] * M[1] - M[9] * M[0], M[1] * M[6] - M[2] * M[5], M[2] * M[4] - M[0] * M[6], M[0] * M[5] - M[1] * M[4]]; }
    const Q = this.Q, n0 = n[0], n1 = n[1], n2 = n[2], X = Q[0] * n0 + Q[1] * n1 + Q[2] * n2, Y = Q[3] * n0 + Q[4] * n1 + Q[5] * n2, Z = Q[6] * n0 + Q[7] * n1 + Q[8] * n2, l = Math.sqrt(X * X + Y * Y + Z * Z) || 1;
    this.nor.push(X / l, Y / l, Z / l);
    this.uvs.push(u, v);
    const ao = Math.max(0, Math.min(1, (o.ao === undefined ? 1 : o.ao) * k));
    this.col.push((c >> 16) & 255, (c >> 8) & 255, c & 255, Math.round(ao * 255));
    this.fx.push(t.i, Math.round((o.glow || 0) * 255), Math.round((o.sway || 0) * 255), Math.round((o.vary || 0) * 127) + (o.shadow === false ? 128 : 0));
    return this.pos.length / 3 - 1;
  }
  tri(a, b, c) { this.idx.push(a, b, c); return this; }
  mOf(o) { return o.m || TILE[o.t || 'plain'].m; }
  /** Four corners counter-clockwise from outside, starting bottom-left: bl, br, tr, tl. u along bl→br, v along bl→tl. */
  quad(bl, br, tr, tl, o = {}) {
    const n = norm(cross(sub(br, bl), sub(tl, bl))), m = this.mOf(o);
    const w = len(sub(br, bl)) / m, h = len(sub(tl, bl)) / m, q = o.uv || [o.u0 || 0, o.v0 || 0, (o.u0 || 0) + w, (o.v0 || 0) + h];
    const k0 = o.ao0 === undefined ? 1 : o.ao0;
    const i = this.vert(bl, n, q[0], q[1], o, k0); this.vert(br, n, q[2], q[1], o, k0); this.vert(tr, n, q[2], q[3], o); this.vert(tl, n, q[0], q[3], o);
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
    return this;
  }
  /** Building wall: the tile repeats a WHOLE number of bays and floors. (x0,z0)→(x1,z1) runs left to right seen from outside. */
  facade(x0, z0, x1, z1, y0, y1, o = {}) {
    const nb = o.bays || Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / (o.bay || 3))), nf = o.floors || Math.max(1, Math.round((y1 - y0) / (o.floor || 3.2)));
    return this.quad([x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], { ...o, uv: [o.u0 || 0, o.v0 || 0, (o.u0 || 0) + nb, (o.v0 || 0) + nf] });
  }
  /** Four facade walls of a box footprint. */
  facadeBox(x0, z0, x1, z1, y0, y1, o = {}) {
    const no = o.no || '';
    if (!no.includes('s')) this.facade(x0, z1, x1, z1, y0, y1, o);
    if (!no.includes('e')) this.facade(x1, z1, x1, z0, y0, y1, o);
    if (!no.includes('n')) this.facade(x1, z0, x0, z0, y0, y1, o);
    if (!no.includes('w')) this.facade(x0, z0, x0, z1, y0, y1, o);
    return this;
  }
  /** Box standing on y0, centred on (cx, cz). o.bevel = soft rounded edges (44 triangles instead of 12).
   *  o.no = faces to skip, letters of 'tbnsew'. o.top / o.side = other options for the top / the sides. */
  box(cx, y0, cz, w, h, d, o = {}) {
    const x0 = cx - w / 2, x1 = cx + w / 2, y1 = y0 + h, z0 = cz - d / 2, z1 = cz + d / 2, no = o.no || '';
    const g = Math.min(o.bevel || 0, w / 2.01, h / 2.01, d / 2.01), S = { ...o, ...(o.side || {}) }, Tp = { ...o, ...(o.top || {}) };
    const F = [   // letter, axis frame: origin corner bl, br, tr, tl builder with inset g
      ['s', [0, 0, 1], (e) => [[x0 + e, y0 + e, z1], [x1 - e, y0 + e, z1], [x1 - e, y1 - e, z1], [x0 + e, y1 - e, z1]]],
      ['n', [0, 0, -1], (e) => [[x1 - e, y0 + e, z0], [x0 + e, y0 + e, z0], [x0 + e, y1 - e, z0], [x1 - e, y1 - e, z0]]],
      ['e', [1, 0, 0], (e) => [[x1, y0 + e, z1 - e], [x1, y0 + e, z0 + e], [x1, y1 - e, z0 + e], [x1, y1 - e, z1 - e]]],
      ['w', [-1, 0, 0], (e) => [[x0, y0 + e, z0 + e], [x0, y0 + e, z1 - e], [x0, y1 - e, z1 - e], [x0, y1 - e, z0 + e]]],
      ['t', [0, 1, 0], (e) => [[x0 + e, y1, z1 - e], [x1 - e, y1, z1 - e], [x1 - e, y1, z0 + e], [x0 + e, y1, z0 + e]]],
      ['b', [0, -1, 0], (e) => [[x0 + e, y0, z0 + e], [x1 - e, y0, z0 + e], [x1 - e, y0, z1 - e], [x0 + e, y0, z1 - e]]],
    ];
    if (!g) { for (const [k, , f] of F) if (!no.includes(k)) this.quad(...f(0), k === 't' ? { ...Tp, ao0: undefined } : k === 'b' ? { ...S, ao: (o.ao === undefined ? 1 : o.ao) * 0.75, ao0: undefined } : S); return this; }
    const id = {};
    for (const [k, n, f] of F) {
      const c = f(g), q = k === 't' ? Tp : S, m = this.mOf(q), W = len(sub(c[1], c[0])) / m, H = len(sub(c[3], c[0])) / m, uv = q.uv || [0, 0, W, H], kb = k === 't' ? 1 : o.ao0 === undefined ? 1 : o.ao0;
      const i = this.vert(c[0], n, uv[0], uv[1], q, kb); this.vert(c[1], n, uv[2], uv[1], q, kb); this.vert(c[2], n, uv[2], uv[3], q); this.vert(c[3], n, uv[0], uv[3], q);
      id[k] = i; if (!no.includes(k)) this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
    }
    const s = id.s, n = id.n, e = id.e, w_ = id.w, t = id.t, b = id.b;
    const E = (a, b1, c, d1) => this.idx.push(a, b1, c, a, c, d1);
    E(s + 1, e, e + 3, s + 2); E(e + 1, n, n + 3, e + 2); E(n + 1, w_, w_ + 3, n + 2); E(w_ + 1, s, s + 3, w_ + 2);       // vertical edges
    if (!no.includes('t')) { E(s + 3, s + 2, t + 1, t); E(e + 3, e + 2, t + 2, t + 1); E(n + 3, n + 2, t + 3, t + 2); E(w_ + 3, w_ + 2, t, t + 3); this.tri(s + 2, e + 3, t + 1).tri(e + 2, n + 3, t + 2).tri(n + 2, w_ + 3, t + 3).tri(w_ + 2, s + 3, t); }
    if (!no.includes('b')) { E(b + 3, b + 2, s + 1, s); E(b + 2, b + 1, e + 1, e); E(b + 1, b, n + 1, n); E(b, b + 3, w_ + 1, w_); this.tri(s + 1, b + 2, e).tri(e + 1, b + 1, n).tri(n + 1, b, w_).tri(w_ + 1, b + 3, s); }
    return this;
  }
  /** Body of revolution. profile = [[radius, y], ...] from bottom to top, smooth. o.seg sides (12), o.flat = hard edges between
   *  profile rings, o.arc [a0,a1] part of the circle, o.bays = repeats round (facades), o.rx/rz ellipse factors. */
  lathe(cx, y0, cz, profile, o = {}) {
    const seg = o.flat || o.bays ? o.seg || 12 : finer(o.seg || 12), m = this.mOf(o), [a0, a1] = o.arc || [0, Math.PI * 2], rx = o.rx || 1, rz = o.rz || 1;
    const rMax = Math.max(...profile.map((p) => p[0])), U = o.bays || Math.max(1, Math.round((rMax * Math.abs(a1 - a0)) / m)), yTop = profile[profile.length - 1][1], yBot = profile[0][1];
    const segN = [];
    for (let i = 0; i + 1 < profile.length; i++) { const dr = profile[i + 1][0] - profile[i][0], dy = profile[i + 1][1] - profile[i][1], l = Math.hypot(dr, dy) || 1; segN.push([dy / l, -dr / l]); }
    const ring = (p, n, v) => { const st = this.vertexCount; for (let j = 0; j <= seg; j++) { const a = a0 + ((a1 - a0) * j) / seg, c = Math.cos(a), s = Math.sin(a); const k = o.ao0 === undefined ? 1 : o.ao0 + (1 - o.ao0) * ((p[1] - yBot) / (yTop - yBot || 1)); this.vert([cx + c * p[0] * rx, y0 + p[1], cz - s * p[0] * rz], norm([c * n[0] / rx, n[1], -s * n[0] / rz]), (j / seg) * U, v, o, k); } return st; };
    let v = o.v0 || 0; const V = [v]; for (let i = 0; i + 1 < profile.length; i++) { v += o.floors ? (o.floors * (profile[i + 1][1] - profile[i][1])) / (yTop - yBot) : Math.hypot(profile[i + 1][0] - profile[i][0], profile[i + 1][1] - profile[i][1]) / m; V.push(v); }
    const join = (A, B) => { for (let j = 0; j < seg; j++) this.idx.push(A + j, A + j + 1, B + j + 1, A + j, B + j + 1, B + j); };
    if (o.flat) { for (let i = 0; i + 1 < profile.length; i++) join(ring(profile[i], segN[i], V[i]), ring(profile[i + 1], segN[i], V[i + 1])); return this; }
    let prev = null;
    for (let i = 0; i < profile.length; i++) { const a = segN[Math.max(0, i - 1)], b = segN[Math.min(segN.length - 1, i)], n = norm([a[0] + b[0], a[1] + b[1], 0]); const r = ring(profile[i], n, V[i]); if (prev !== null) join(prev, r); prev = r; }
    return this;
  }
  /** Cylinder/cone r0 (bottom) → r1 (top). o.cap = 't','b','tb','' (default 't'), o.top = options for the top disc. */
  cyl(cx, y0, cz, r0, r1, h, o = {}) {
    this.lathe(cx, y0, cz, [[r0, 0], [r1, h]], o);
    const cap = o.cap === undefined ? 't' : o.cap;
    if (cap.includes('t') && r1 > 0.001) this.disc(cx, y0 + h, cz, r1, { seg: o.seg, arc: o.arc, ...o, ...(o.top || {}), ao0: undefined, bays: undefined });
    if (cap.includes('b') && r0 > 0.001) this.disc(cx, y0, cz, r0, { ...o, down: true, ao0: undefined, bays: undefined });
    return this;
  }
  /** Flat disc (or ring with o.r0 inner radius) facing up (o.down = facing down). o.uv maps the tile piece over the disc. */
  disc(cx, y, cz, r, o = {}) {
    const seg = finer(o.seg || 12), m = this.mOf(o), r0 = o.r0 || 0, n = [0, o.down ? -1 : 1, 0], [a0, a1] = o.arc || [0, Math.PI * 2], rx = o.rx || 1, rz = o.rz || 1;
    const P = (R, j) => { const a = a0 + ((a1 - a0) * j) / seg, x = Math.cos(a) * R * rx, z = -Math.sin(a) * R * rz; const u = o.uv ? o.uv[0] + (o.uv[2] - o.uv[0]) * (x / r / 2 + 0.5) : x / m, v = o.uv ? o.uv[1] + (o.uv[3] - o.uv[1]) * (-z / r / 2 + 0.5) : -z / m; return this.vert([cx + x, y, cz + z], n, u, v, o); };
    const st = this.vertexCount;
    if (!r0) { P(0, 0); for (let j = 0; j <= seg; j++) P(r, j); for (let j = 1; j <= seg; j++) o.down ? this.tri(st, st + j + 1, st + j) : this.tri(st, st + j, st + j + 1); } else { for (let j = 0; j <= seg; j++) { P(r0, j); P(r, j); } for (let j = 0; j < seg; j++) { const a = st + j * 2; o.down ? this.tri(a, a + 3, a + 1).tri(a, a + 2, a + 3) : this.tri(a, a + 1, a + 3).tri(a, a + 3, a + 2); } }
    return this;
  }
  /** Smooth ellipsoid, optionally lumpy: o.lump 0..0.4, o.seed, o.seg (10), o.rings (7), o.half = top half only. ao0 shades the underside. */
  blob(cx, cy, cz, rx, ry, rz, o = {}) {
    const seg = finer(o.seg || 10), rings = finer(o.rings || 7), m = this.mOf(o), L = o.lump || 0, s = o.seed || 1, st = this.vertexCount, t0 = o.half ? Math.PI / 2 : Math.PI;
    const R = (d) => 1 + L * (Math.sin(d[0] * 3.1 + s * 1.7) * Math.sin(d[1] * 2.7 + s * 2.3) + Math.sin(d[2] * 3.7 + s * 0.9 + d[0] * 1.3)) * 0.6;
    const P = (d) => { const r = R(d); return [d[0] * rx * r, d[1] * ry * r, d[2] * rz * r]; };
    for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++) {
      const th = t0 * (1 - i / rings), ph = (j / seg) * Math.PI * 2, d = [Math.sin(th) * Math.cos(ph), Math.cos(th), -Math.sin(th) * Math.sin(ph)], p = P(d);
      let n = norm([d[0] / rx, d[1] / ry, d[2] / rz]);
      if (L) { const e = 0.08, ta = norm(Math.abs(d[1]) > 0.9 ? cross(d, [1, 0, 0]) : cross(d, [0, 1, 0])), tb = cross(d, ta); const q = (t) => P(norm([d[0] + t[0] * e, d[1] + t[1] * e, d[2] + t[2] * e])); const c = norm(cross(sub(q(ta), p), sub(q(tb), p))); n = c[0] * d[0] + c[1] * d[1] + c[2] * d[2] < 0 ? [-c[0], -c[1], -c[2]] : c; }
      const k = o.ao0 === undefined ? 1 : o.ao0 + (1 - o.ao0) * Math.min(1, (i / rings) * (o.half ? 1 : 1.25));
      this.vert([cx + p[0], cy + p[1], cz + p[2]], n, ((j / seg) * Math.max(1, Math.round((6.28 * Math.max(rx, rz)) / m))), (i / rings) * Math.max(0.5, (3.14 * ry) / m), o, k);
    }
    for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = st + i * (seg + 1) + j, b = a + seg + 1; if (i > 0 || o.half) this.tri(a, a + 1, b + 1); if (i < rings - 1) this.tri(a, b + 1, b); }
    return this;
  }
  /** Round tube along points [[x,y,z],...]. r = number or (t 0..1) => radius. o.seg (6), o.closed. */
  tube(pts, r, o = {}) {
    const seg = finer(o.seg || 6), n = pts.length, m = this.mOf(o), rad = typeof r === 'function' ? r : () => r, st = this.vertexCount; let side = null, dist = 0;
    for (let i = 0; i < n; i++) {
      const a = pts[o.closed ? (i - 1 + n) % n : Math.max(0, i - 1)], b = pts[o.closed ? (i + 1) % n : Math.min(n - 1, i + 1)], d = norm(sub(b, a));
      if (!side) side = norm(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])); else { const k = side[0] * d[0] + side[1] * d[1] + side[2] * d[2]; side = norm([side[0] - d[0] * k, side[1] - d[1] * k, side[2] - d[2] * k]); }
      const up = cross(side, d), R = rad(i / (n - 1 || 1)); if (i) dist += len(sub(pts[i], pts[i - 1]));
      for (let j = 0; j <= seg; j++) { const t = (j / seg) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), N = [side[0] * c + up[0] * s, side[1] * c + up[1] * s, side[2] * c + up[2] * s]; this.vert([pts[i][0] + N[0] * R, pts[i][1] + N[1] * R, pts[i][2] + N[2] * R], N, dist / m, j / seg, o); }
    }
    const last = o.closed ? n : n - 1;
    for (let i = 0; i < last; i++) for (let j = 0; j < seg; j++) { const a = st + i * (seg + 1) + j, b = st + ((i + 1) % n) * (seg + 1) + j; this.tri(a, b + 1, a + 1).tri(a, b, b + 1); }
    return this;
  }
  /** Bar with a square section between two points (rails, beams, struts). */
  bar(p, q, w, o = {}) {
    const d = sub(q, p), L = len(d), f = norm(d), s = norm(cross(Math.abs(f[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0], f)), u = cross(f, s), h = (o.h || w) / 2, k = w / 2;
    const P = (b, i, j) => [b[0] + s[0] * i * k + u[0] * j * h, b[1] + s[1] * i * k + u[1] * j * h, b[2] + s[2] * i * k + u[2] * j * h];
    const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4]; this.quad(P(p, ...b), P(q, ...b), P(q, ...a), P(p, ...a), o); }
    if (o.ends !== false) { this.quad(P(p, ...c[0]), P(p, ...c[3]), P(p, ...c[2]), P(p, ...c[1]), o); this.quad(P(q, ...c[0]), P(q, ...c[1]), P(q, ...c[2]), P(q, ...c[3]), o); }
    return this;
  }
  /** Flat polygon facing up from [[x,z],...] (any order, may be concave, no holes). uv by metres. */
  poly(pts, y, o = {}) {
    let A = 0; for (let i = 0; i < pts.length; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[(i + 1) % pts.length]; A += x0 * z1 - x1 * z0; }
    const P = A > 0 ? pts.slice().reverse() : pts.slice(), m = this.mOf(o), st = this.vertexCount;      // now counter-clockwise seen from above
    const Y = typeof y === 'function' ? y : () => y;
    for (const [x, z] of P) this.vert([x, Y(x, z), z], [0, 1, 0], x / m, -z / m, o);
    const I = P.map((_, i) => i), cr = (a, b, c) => -((P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]));
    let guard = 0;
    while (I.length > 2 && guard++ < 20000) { let cut = false; for (let i = 0; i < I.length; i++) { const a = I[(i + I.length - 1) % I.length], b = I[i], c = I[(i + 1) % I.length]; if (cr(a, b, c) <= 1e-9) { if (Math.abs(cr(a, b, c)) <= 1e-9) { I.splice(i, 1); cut = true; break; } continue; } let ok = true; for (const q of I) if (q !== a && q !== b && q !== c && cr(a, b, q) > -1e-9 && cr(b, c, q) > -1e-9 && cr(c, a, q) > -1e-9) { ok = false; break; } if (ok) { this.tri(st + a, st + b, st + c); I.splice(i, 1); cut = true; break; } } if (!cut) break; }
    return this;
  }
  /** Straight walls round a polygon [[x,z],...] + lid. o.top = lid options (false = no lid), o.smooth = rounded shading (curved outlines), o.facade {bay, floors} = whole windows. */
  prism(pts, y0, y1, o = {}) {
    let A = 0; for (let i = 0; i < pts.length; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[(i + 1) % pts.length]; A += x0 * z1 - x1 * z0; }
    const P = A > 0 ? pts.slice().reverse() : pts.slice(), n = P.length, m = this.mOf(o);
    const en = P.map((p, i) => { const q = P[(i + 1) % n]; return norm([p[1] - q[1], 0, q[0] - p[0]]); });      // outward normal of edge i
    const L = P.map((p, i) => Math.hypot(P[(i + 1) % n][0] - p[0], P[(i + 1) % n][1] - p[1])), tot = L.reduce((a, b) => a + b, 0);
    const F = o.facade, per = F && o.smooth ? Math.round(tot / (F.bay || 3)) / tot : 0; let u = 0;
    for (let i = 0; i < n; i++) {
      const a = P[i], b = P[(i + 1) % n], na = o.smooth ? norm([en[(i + n - 1) % n][0] + en[i][0], 0, en[(i + n - 1) % n][2] + en[i][2]]) : en[i], nb = o.smooth ? norm([en[i][0] + en[(i + 1) % n][0], 0, en[i][2] + en[(i + 1) % n][2]]) : en[i];
      const u1 = u + (F ? (o.smooth ? L[i] * per : Math.max(1, Math.round(L[i] / (F.bay || 3)))) : L[i] / m), v1 = F ? F.floors || Math.round((y1 - y0) / 3.2) : (y1 - y0) / m, k = o.ao0 === undefined ? 1 : o.ao0;
      const s = this.vert([a[0], y0, a[1]], na, u, 0, o, k); this.vert([b[0], y0, b[1]], nb, u1, 0, o, k); this.vert([b[0], y1, b[1]], nb, u1, v1, o); this.vert([a[0], y1, a[1]], na, u, v1, o);
      this.idx.push(s, s + 1, s + 2, s, s + 2, s + 3); u = F && !o.smooth ? 0 : u1;
    }
    if (o.top !== false) this.poly(P, y1, { ...o, ...(o.top || {}), facade: undefined });
    return this;
  }
  /** Copy another builder in (prefabs). tint multiplies colours where pure white paint was used: prefab colour 0xffffff becomes tint. */
  add(src, x = 0, y = 0, z = 0, ry = 0, s = 1, tint) {
    const base = this.vertexCount; this.push().move(x, y, z).rotY(ry).scale(s); if (src.spin) { const M = this.M; this.spin = (this.spin || []).concat(src.spin.map(([a, e, X, Y, Z]) => [a + base, e + base, M[0] * X + M[1] * Y + M[2] * Z + M[3], M[4] * X + M[5] * Y + M[6] * Z + M[7], M[8] * X + M[9] * Y + M[10] * Z + M[11]])); }
    const M = this.M, P = src.pos, N = src.nor, c = Math.cos(ry), sn = Math.sin(ry);
    for (let i = 0; i < P.length; i += 3) {
      const X = P[i], Y = P[i + 1], Z = P[i + 2]; this.pos.push(M[0] * X + M[1] * Y + M[2] * Z + M[3], M[4] * X + M[5] * Y + M[6] * Z + M[7], M[8] * X + M[9] * Y + M[10] * Z + M[11]);
      const K = this.stack[this.stack.length - 1], a = c * N[i] + sn * N[i + 2], b = N[i + 1], d = -sn * N[i] + c * N[i + 2], n = norm([K[0] * a + K[1] * b + K[2] * d, K[4] * a + K[5] * b + K[6] * d, K[8] * a + K[9] * b + K[10] * d]); this.nor.push(n[0], n[1], n[2]);
    }
    for (let i = 0; i < src.uvs.length; i++) this.uvs.push(src.uvs[i]);
    for (let i = 0; i < src.col.length; i += 4) { const C = src.col; if (tint !== undefined && C[i] === 255 && C[i + 1] === 255 && C[i + 2] === 255) this.col.push((tint >> 16) & 255, (tint >> 8) & 255, tint & 255, C[i + 3]); else this.col.push(C[i], C[i + 1], C[i + 2], C[i + 3]); }
    for (let i = 0; i < src.fx.length; i++) this.fx.push(src.fx[i]);
    for (let i = 0; i < src.idx.length; i++) this.idx.push(base + src.idx[i]);
    return this.pop();
  }
}
