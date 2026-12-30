// Shared modelling helpers for towers.js and giantTower.js. PURE.
// A Tower works in LOCAL plan coordinates: u = left→right seen from the street, v = depth from the street wall, y up.
// Polygons are lists of [u, v] (any order). Every piece drawn here also gets its matching axis-aligned solids.
const hyp = Math.hypot;
export const F = 3.2, SH = 4.4;                        // storey, shop storey
export const VARY = 0.16;                               // how much windows differ from each other (1 = noisy patches)
export const Y = (n) => SH + n * F;                    // height of floor line n

/** Orient so the outside is on the right-hand side rule used by kit.facade (world [x, z] points). */
function orient(P) { let A = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; A += a[0] * b[1] - b[0] * a[1]; } return A > 0 ? P.slice().reverse() : P; }
const normals = (P) => P.map((p, i) => { const q = P[(i + 1) % P.length], l = hyp(p[1] - q[1], q[0] - p[0]) || 1; return [(p[1] - q[1]) / l, (q[0] - p[0]) / l]; });
/** Move every edge outward by d[i] (negative = inward). */
function grow(P, d) {
  const n = P.length, N = normals(P);
  return P.map((p, i) => {
    const j = (i + n - 1) % n, a = N[j], b = N[i], da = d[j], db = d[i], det = a[0] * b[1] - a[1] * b[0];
    if (Math.abs(det) < 0.02) return [p[0] + b[0] * db, p[1] + b[1] * db];
    return [p[0] + (da * b[1] - db * a[1]) / det, p[1] + (a[0] * db - b[0] * da) / det];
  });
}

export class Tower {
  /** lot = {x0,x1,z0,z1,...}; front = 'n' 's' 'w' 'e'; party = world x planes shared with a neighbour (nothing may stick out there). */
  constructor(w, lot, front, party = []) {
    this.w = w; this.lot = lot; this.front = front; this.party = party;
    this.cx = (lot.x0 + lot.x1) / 2; this.cz = (lot.z0 + lot.z1) / 2;
    this.b = w.base(this.cx, this.cz); this.n = w.near(this.cx, this.cz); this.f = w.far(this.cx, this.cz);
    const turned = front === 'w' || front === 'e';
    this.W = turned ? lot.z1 - lot.z0 : lot.x1 - lot.x0; this.D = turned ? lot.x1 - lot.x0 : lot.z1 - lot.z0;
    this.ry = { s: 0, e: Math.PI / 2, n: Math.PI, w: -Math.PI / 2 }[front];      // turns a +Z-facing model to the street
  }
  p(u, v) { const l = this.lot; return this.front === 's' ? [l.x0 + u, l.z1 - v] : this.front === 'n' ? [l.x1 - u, l.z0 + v] : this.front === 'w' ? [l.x0 + v, l.z0 + u] : [l.x1 - v, l.z1 - u]; }
  P3(u, v, y) { const q = this.p(u, v); return [q[0], y, q[1]]; }
  poly(pts) { return orient(pts.map(([u, v]) => this.p(u, v))); }
  isParty(a, b) { return Math.abs(a[0] - b[0]) < 0.02 && this.party.some((x) => Math.abs(x - a[0]) < 0.05); }
  outs(P, d) { return P.map((p, i) => (this.isParty(p, P[(i + 1) % P.length]) ? 0 : d)); }
  // ------------------------------------------------------------------ solids
  solid(u0, v0, u1, v1, y0, y1) { const a = this.p(u0, v0), b = this.p(u1, v1); this.w.solid(a[0], y0, a[1], b[0], y1, b[1]); }
  /** Cut a polygon into z strips → boxes. Exact for right-angled plans, `n` strips for curved ones. */
  solidPoly(P, y0, y1, n = 6) {
    n = Math.max(n, 14);      // round and slanted plans: fine enough that nobody stands on nothing beside the wall
    const right = P.every((p, i) => { const q = P[(i + 1) % P.length]; return Math.abs(p[0] - q[0]) < 0.01 || Math.abs(p[1] - q[1]) < 0.01; });
    let zs = right ? [...new Set(P.map((p) => +p[1].toFixed(3)))].sort((a, b) => a - b) : null;
    if (!zs) { const a = Math.min(...P.map((p) => p[1])), b = Math.max(...P.map((p) => p[1])); zs = Array.from({ length: n + 1 }, (_, i) => a + (b - a) * (0.5 - 0.5 * Math.cos((Math.PI * i) / n))); }
    for (let i = 0; i + 1 < zs.length; i++) {
      const z = (zs[i] + zs[i + 1]) / 2, xs = [];
      for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length]; if ((a[1] - z) * (b[1] - z) < 0) xs.push(a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1])); }
      xs.sort((a, b) => a - b); for (let k = 0; k + 1 < xs.length; k += 2) this.w.solid(xs[k], y0, zs[i], xs[k + 1], y1, zs[i + 1]);
    }
  }
  // ------------------------------------------------------------------ shapes
  /** Axis-aligned box in local plan. o.no letters: f front, k back, l left, r right, t top, b bottom. */
  box(u0, v0, u1, v1, y0, y1, o = {}, layer = this.b, solid = false) {
    const a = this.p(u0, v0), b = this.p(u1, v1), T = { s: { f: 's', k: 'n', l: 'w', r: 'e' }, n: { f: 'n', k: 's', l: 'e', r: 'w' }, w: { f: 'w', k: 'e', l: 'n', r: 's' }, e: { f: 'e', k: 'w', l: 's', r: 'n' } }[this.front];
    const no = (o.no || '').split('').map((c) => T[c] || c).join('');
    layer.box((a[0] + b[0]) / 2, y0, (a[1] + b[1]) / 2, Math.abs(a[0] - b[0]), y1 - y0, Math.abs(a[1] - b[1]), { ...o, no });
    if (solid) this.solid(u0, v0, u1, v1, y0, y1);
  }
  /** Flat convex polygon in space (world points) with facade or metre UVs. away = a point inside the building. */
  panel(pts, away, o = {}, layer = this.b) {
    let n = [0, 0, 0];
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); }
    const l = hyp(...n) || 1; n = n.map((v) => v / l);
    const c = [0, 1, 2].map((k) => pts.reduce((s, p) => s + p[k], 0) / pts.length);
    if ((c[0] - away[0]) * n[0] + (c[1] - away[1]) * n[1] + (c[2] - away[2]) * n[2] < 0) { n = n.map((v) => -v); pts = pts.slice().reverse(); }
    const h = hyp(n[0], n[2]); let t, s;
    if (h < 0.05) { t = [1, 0, 0]; s = [0, 0, -1]; } else { t = [n[2] / h, 0, -n[0] / h]; s = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]]; }
    const us = pts.map((p) => p[0] * t[0] + p[2] * t[2]), vs = pts.map((p) => p[0] * s[0] + p[1] * s[1] + p[2] * s[2]);
    const u0 = Math.min(...us), v0 = Math.min(...vs), u1 = Math.max(...us), y0 = Math.min(...pts.map((p) => p[1])), y1 = Math.max(...pts.map((p) => p[1]));
    const win = (o.t || '').startsWith('win_'), kU = win ? Math.max(1, Math.round((u1 - u0) / (o.bay || 3))) / (u1 - u0) : 1 / layer.mOf(o), kV = win ? 1 / F : 1 / layer.mOf(o);
    const ids = pts.map((p, i) => layer.vert(p, n, (o.u0 || 0) + (us[i] - u0) * kU, (o.v0 || 0) + (vs[i] - v0) * kV, o, o.ao0 === undefined ? 1 : o.ao0 + (1 - o.ao0) * ((p[1] - y0) / (y1 - y0 || 1))));
    for (let i = 1; i + 1 < ids.length; i++) layer.tri(ids[0], ids[i], ids[i + 1]);
  }
  /** Walls round a plan: whole windows on long edges, blank stone on short ones. */
  walls(P, y0, y1, o = {}, layer = this.b) {
    const n = P.length, u0 = o.u0 === undefined ? 0 : o.u0;
    for (let i = 0; i < n; i++) {
      const a = P[i], b = P[(i + 1) % n], L = hyp(a[0] - b[0], a[1] - b[1]); if (L < 0.05) continue;
      if (L < (o.minBay || 2.1)) layer.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], { t: o.blank || 'stone', c: o.blankC || o.c, ao0: o.ao0 });
      else layer.facade(a[0], a[1], b[0], b[1], y0, y1, { ...o, u0: u0 + i * 7 });
    }
  }
  /** Rim with cornice: hangs `ch` under the roof line y, stands `rh` above it, sticks out `out`, is `th` thick inside the wall line. */
  coping(P, y, { ch = 0.5, rh = 0.6, out = 0.35, th = 0.35, c, t = 'stone', solid = true } = {}, layer = this.b) {
    const O = grow(P, this.outs(P, out)), I = grow(P, P.map(() => -th)), n = P.length, o = { t, c };
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, q = (A, k, yy) => [A[k][0], yy, A[k][1]];
      if (!this.isParty(P[i], P[j])) layer.quad(q(P, i, y - ch), q(P, j, y - ch), q(O, j, y - ch), q(O, i, y - ch), { ...o, ao: 0.62 });
      const lit = y > 45 ? 0.3 : 0; if (lit) layer.quad(q(O, i, y - ch), q(O, j, y - ch), q(O, j, y - ch + lit), q(O, i, y - ch + lit), { ...o, glow: 0.08 });      // a line of light round tall roofs, only at night
      layer.quad(q(O, i, y - ch + lit), q(O, j, y - ch + lit), q(O, j, y + rh), q(O, i, y + rh), o);
      layer.quad(q(O, i, y + rh), q(O, j, y + rh), q(I, j, y + rh), q(I, i, y + rh), o);
      if (rh > 0.05) layer.quad(q(I, j, y), q(I, i, y), q(I, i, y + rh), q(I, j, y + rh), { ...o, ao: 0.85 });
      if (!solid) continue;
      const pts = [O[i], O[j], I[i], I[j]], flat = Math.abs(P[i][0] - P[j][0]) < 0.01 || Math.abs(P[i][1] - P[j][1]) < 0.01, m = flat ? 1 : Math.ceil(hyp(P[i][0] - P[j][0], P[i][1] - P[j][1]) / 1.3);
      for (let k = 0; k < m; k++) { const A = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], s = [A(pts[0], pts[1], k / m), A(pts[0], pts[1], (k + 1) / m), A(pts[2], pts[3], k / m), A(pts[2], pts[3], (k + 1) / m)], X = s.map((e) => e[0]), Z = s.map((e) => e[1]); this.w.solid(Math.min(...X), y - ch, Math.min(...Z), Math.max(...X), y + rh, Math.max(...Z)); }
    }
  }
  /** Belt course: a stone band round the wall. */
  belt(P, y, h = 0.5, out = 0.22, o = {}, layer = this.b) {
    const O = grow(P, this.outs(P, out)), n = P.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, q = (A, k, yy) => [A[k][0], yy, A[k][1]]; if (this.isParty(P[i], P[j])) continue;
      layer.quad(q(P, i, y), q(P, j, y), q(O, j, y), q(O, i, y), { ...o, ao: 0.62 });
      layer.quad(q(O, i, y), q(O, j, y), q(O, j, y + h), q(O, i, y + h), o);
      layer.quad(q(O, i, y + h), q(O, j, y + h), q(P, j, y + h), q(P, i, y + h), o);
    }
  }
  /** Belt you can stand on and hang from: a belt course with solids. */
  ledge(P, y, h = 0.5, out = 0.4, o = {}, layer = this.b) {
    this.belt(P, y, h, out, o, layer); const O = grow(P, this.outs(P, out)), n = P.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n; if (this.isParty(P[i], P[j])) continue; const flat = Math.abs(P[i][0] - P[j][0]) < 0.01 || Math.abs(P[i][1] - P[j][1]) < 0.01, m = flat ? 1 : Math.ceil(hyp(P[i][0] - P[j][0], P[i][1] - P[j][1]) / 1.6);
      for (let k = 0; k < m; k++) { const A = (a, b, q) => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q], s = [A(O[i], O[j], k / m), A(O[i], O[j], (k + 1) / m), A(P[i], P[j], k / m), A(P[i], P[j], (k + 1) / m)], X = s.map((e) => e[0]), Z = s.map((e) => e[1]); this.w.solid(Math.min(...X), y, Math.min(...Z), Math.max(...X), y + h, Math.max(...Z)); }
    }
  }
  /** Vertical piers on every open edge longer than `min`, every `step` bays. skip(midU, midV...) not needed: pass edges to limit. */
  piers(P, y0, y1, { w = 0.8, d = 0.25, step = 1, bay = 3, min = 4, c, t = 'stone', cap = false, ends = true } = {}, layer = this.b) {
    const N = normals(P), n = P.length;
    for (let i = 0; i < n; i++) {
      const a = P[i], b = P[(i + 1) % n], L = hyp(a[0] - b[0], a[1] - b[1]); if (L < min || this.isParty(a, b)) continue;
      const nb = Math.max(1, Math.round(L / bay)), tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L, nx = N[i][0] * d, nz = N[i][1] * d;
      for (let k = 0; k <= nb; k += step === 'ends' ? nb : step) {
        const end = k === 0 || k === nb; if (end && !ends) continue;
        const s = Math.min(Math.max((L * k) / nb, w / 2), L - w / 2), A = [a[0] + tx * (s - w / 2), a[1] + tz * (s - w / 2)], B = [a[0] + tx * (s + w / 2), a[1] + tz * (s + w / 2)], o = { t, c, ao0: 0.85 };
        const q = (e, f, yy) => [e[0] + nx * f, yy, e[1] + nz * f];
        layer.quad(q(A, 1, y0), q(B, 1, y0), q(B, 1, y1), q(A, 1, y1), o);
        layer.quad(q(A, 0, y0), q(A, 1, y0), q(A, 1, y1), q(A, 0, y1), o);
        layer.quad(q(B, 1, y0), q(B, 0, y0), q(B, 0, y1), q(B, 1, y1), o);
        if (cap) layer.quad(q(A, 1, y1), q(B, 1, y1), q(B, 0, y1), q(A, 0, y1), o);
      }
    }
  }
  /** One storey group: walls + cornice rim + roof + solids. pts in local plan. Returns the world polygon. */
  tier(pts, y0, y1, o = {}) {
    const P = this.poly(pts), b = this.b;
    this.walls(P, y0, y1, { t: o.t, c: o.c, ao0: o.ao0 === undefined ? 0.8 : o.ao0, vary: VARY, u0: o.u0, bay: o.bay, minBay: o.minBay, blank: o.blank, blankC: o.trim });
    if (o.pier) this.piers(P, y0, y1 - 0.4, { c: o.trim || o.c, ...o.pier });
    if (o.roof !== false) {
      b.poly(P, y1, { t: 'rooftar', c: [0xd8d4ca, 0xc9cfd2, 0xd9c8b0][this.lot.id % 3], ...(o.roof || {}) });
      this.coping(P, y1, { c: o.trim || o.c, ...(o.rim || {}) });
    }
    if (o.solid !== false) this.solidPoly(P, y0, y1, o.strips);
    if (o.reg) this.reg(o.reg === true ? pts : o.reg, y1, o.kind || 'ledge', o.free);
    return P;
  }
  /** Register a flat area (local plan points or [u0,v0,u1,v1]) for roof dressing. */
  reg(r, y, kind, free = true) {
    let q; if (typeof r[0] === 'number') q = [this.p(r[0], r[1]), this.p(r[2], r[3])]; else q = r.map(([u, v]) => this.p(u, v));
    const xs = q.map((e) => e[0]), zs = q.map((e) => e[1]), m = 0.5; this.w.roof(Math.min(...xs) + m, Math.max(...xs) - m, Math.min(...zs) + m, Math.max(...zs) - m, y, { lot: this.lot.id, kind, free });
  }
  /** Four-sided (or n-sided) pointed roof from a rectangle to a smaller one on top, with stepped solids. */
  pyramid(u0, v0, u1, v1, y0, y1, top, o = {}) {
    const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2, a = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], k = top / Math.max(u1 - u0, v1 - v0), c = a.map(([u, v]) => [cu + (u - cu) * k, cv + (v - cv) * k]), away = this.P3(cu, cv, y0);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.panel([this.P3(...a[i], y0), this.P3(...a[j], y0), this.P3(...c[j], y1), this.P3(...c[i], y1)], away, o); }
    if (top > 0.3) this.panel(c.map((q) => this.P3(...q, y1)), away, o);
    const n = Math.max(2, Math.round((y1 - y0) / 1.4)); for (let i = 0; i < n; i++) { const f = 1 - (1 - k) * ((i + 0.5) / n), hu = ((u1 - u0) / 2) * f, hv = ((v1 - v0) / 2) * f; this.solid(cu - hu, cv - hv, cu + hu, cv + hv, y0 + ((y1 - y0) * i) / n, y0 + ((y1 - y0) * (i + 1)) / n); }
  }
  /** Needle: tapered mast with a ball and rings. */
  needle(u, v, y, h, r, o = {}) {
    const [x, z] = this.p(u, v), c = o.c || 0x9aa6b0, g = o.gold || c;
    this.b.lathe(x, y, z, [[r, 0], [r * 0.8, h * 0.3], [r * 0.42, h * 0.34], [r * 0.3, h * 0.72], [0.05, h]], { seg: 6, c, t: 'plain', shadow: false });
    this.b.blob(x, y + h * 0.33, z, r * 1.5, r * 0.9, r * 1.5, { seg: 8, rings: 4, c: g });
    this.solid(u - r * 0.8, v - r * 0.8, u + r * 0.8, v + r * 0.8, y, y + h * 0.36); this.solid(u - r * 0.35, v - r * 0.35, u + r * 0.35, v + r * 0.35, y + h * 0.36, y + h * 0.9);
  }
  /** Clipped hedge (a chunky painted-leaf box). */
  hedge(u0, v0, u1, v1, y, h = 0.8, c = 0x6f9e4a, layer = this.b) { this.box(u0, v0, u1, v1, y, y + h, { t: 'leaf', c, bevel: layer === this.b ? 0 : 0.22, ao0: 0.6, no: 'b' }, layer); }
  put(name, u, v, y, ry = 0, s = 1, opts) { const [x, z] = this.p(u, v); this.w.put(name, x, y, z, ry, s, opts); }
}
/** Plan shapes in local coordinates. */
export const rect = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
export const notched = (u0, v0, u1, v1, e, g = e) => [[u0 + e, v0], [u1 - e, v0], [u1 - e, v0 + g], [u1, v0 + g], [u1, v1 - g], [u1 - e, v1 - g], [u1 - e, v1], [u0 + e, v1], [u0 + e, v1 - g], [u0, v1 - g], [u0, v0 + g], [u0 + e, v0 + g]];
export const chamfer = (u0, v0, u1, v1, e) => [[u0 + e, v0], [u1 - e, v0], [u1, v0 + e], [u1, v1 - e], [u1 - e, v1], [u0 + e, v1], [u0, v1 - e], [u0, v0 + e]];
export const ellipse = (cu, cv, ru, rv, n = 24) => Array.from({ length: n }, (_, i) => [cu + ru * Math.cos((i / n) * Math.PI * 2), cv + rv * Math.sin((i / n) * Math.PI * 2)]);
/** Rectangle with rounded corners r, k segments each. */
export const rounded = (u0, v0, u1, v1, r, k = 4, corners = [1, 1, 1, 1]) => { const o = []; [[u0 + r, v0 + r, Math.PI], [u1 - r, v0 + r, 1.5 * Math.PI], [u1 - r, v1 - r, 0], [u0 + r, v1 - r, 0.5 * Math.PI]].forEach(([cu, cv, a], q) => { if (!corners[q]) { o.push([[u0, v0], [u1, v0], [u1, v1], [u0, v1]][q]); return; } for (let i = 0; i <= k; i++) { const t = a + (i / k) * (Math.PI / 2); o.push([cu + r * Math.cos(t), cv + r * Math.sin(t)]); } }); return o; };
