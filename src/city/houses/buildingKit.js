// Shared building parts (shops, awnings, cornices, fire escapes ...). PURE. Used by buildings.js and towers.js.
//
// HOW TO CALL: every part takes (w, r, side, ...) where
//   w    = the World, OR a Frame (see `lotFrame`) when you want to design a building in its own local axes
//   r    = any footprint {x0,x1,z0,z1} (a lot, a setback tier, ...) in w's axes
//   side = 'n' | 's' | 'e' | 'w'   (s = the wall at z1, e = x1, n = z0, w = x0)
// Positions on a wall: u = metres from the LEFT end of that wall seen from outside, y = world height. Parts choose the base/near
// layer and add their own solids. Storeys: ground floor 4.4 m (DIM.shopH), upper floors 3.2 m.
//
//   face(w, r, side)                          → Frame of that wall: x = u (0..len), y up, z = outward. .at('near', b => ...), .solid(x0,y0,z0,x1,y1,z1), .put(...), .len
//   lotFrame(w, lot, side = lot.fronts[0])    → Frame of the whole lot: x 0..W along the front, z 0 (front) .. -D (back). .W .D; local sides are then 's' front, 'e' right, 'n' back, 'w' left
//   kindOf(lot, side)                         → 'front' | 'party' (touches a neighbour) | 'alley';  coverOf(lot, side) → height the neighbour hides (0 = nothing)
//   footprint(r, {se,ne,nw,sw})               → path of points for walls()/band(): each corner {r: radius, seg} or {ch: chamfer}. Edge names p.side: s,e,n,w or the corner name
//   walls(b, fp, y0, y1, (side, edge) => opts|null)     facade walls along a footprint. opts = {t, c, bay, bays, floors, vary, u0, ao0, aoTop, cells: (bay, bays) => tile per bay of a straight wall}; plain tiles repeat by metres
//   band(b, fp, y, profile, o)                sweep a profile [[out, dy], ...] (bottom → top) round a footprint, mitred corners. o.k(side) = outward scale, 0 = skip that wall; o.open = not closed
//   solidPoly(w, fp, y0, y1)                  box solids for a CONVEX footprint
//   cornice(w, fp|r, y, {style:'block'|'simple'|'big', c, k, dentils})  y = roof height. Sticks out ≤ 0.62 (× k(side))
//   parapet(w, r, y, {h, t, c, k(side) → height, fp})     wall round a flat roof, with solids when > 0.3 m
//   roofEdge(w, r, y, {c, k(side) → parapet height, fp, info})   tar lid + parapet + w.roof registration
//   stringCourse(w, fp|r, y, {c, k, h, out})  thin stone band
//   storefront(w, r, side, {seed, u0, u1, shops, soon, signs, aptEvery, awnings, trim, wall, wallT})   complete ground floor (0..4.4 m): shops, doors, awnings, signs. Returns its units
//   awning(w, r, side, u0, u1, y, {c, out, drop, plain})        y = top edge (3.4 over a shop); cloth in base, scallops near
//   awningPath(w, fp, y, {c, k, out, drop})   the same round corners
//   entrance(w, r, side, u, {c, hood, lamps}) apartment door bay: steps, hood, lamps (put a 'door_apt' bay behind it, centre u)
//   comingSoon(w, r, side, u, y, {w, k})      COMING SOON banner, centre u, bottom y, w metres wide (4.6), k = 0..3 colour way
//   vsign(w, r, side, u, y, {h, k, out})      vertical picture sign sticking out, bottom y, k = 0..3 picture
//   fireEscape(w, r, side, u, {y0, n, fh, w, out, c, flip})     n platforms from height y0, zigzag stairs, solids
//   balcony(w, r, side, u, y, {w, out, style:'iron'|'stone'|'plain', c, flowers, seed})
//   railing(b, [[x,z]...], y, h, {c, gap, th})                  iron railing along a path (in b's current axes)
//   windowTrims(w, r, side, {y0, floors, bays, t, style:'key'|'flat'|'thin'|'arch'|'hood', c, fh, ac, boxes, seed, full, skip(bay, floor)})   real sills + lintels, AC boxes, flower boxes
//   acBox(w, r, side, u, y) · flowerBox(w, r, side, u, y, {w, seed})
//   bayWindow(w, r, side, u, y0, y1, {w, out, t, c, trim})      projecting window column with solid
//   quoins(w, r, corner, y0, y1, {c})         stone corner blocks, corner = 'se' | 'ne' | 'nw' | 'sw'
//   vines(w, r, side, [u...], y, {s})         foliage prefab 'vine' hanging from y (skipped while that prefab does not exist)
import * as L from '../../island/layout.js';
import { TILE } from '../../island/tiles.js';

export const STONE = 0xd8cbb0, IRON = 0x4b5056, WOODS = [0x2f7f78, 0xc4553f, 0x3f7196, 0xe9dcc0, 0x5c8f63, 0xd9943c, 0x2f4f63, 0xd98a86, 0x9a5a3c, 0x8fbcc4];
export const AWNINGS = [0xd2493c, 0x3f9268, 0xe8913a, 0x3b8fa3, 0xe3ae3c, 0xdb7f8c, 0x3d6f9e];
// where the painted window sits inside its bay (fractions u0,u1,v0,v1): sills and lintels are modelled on it
export const WIN = { win_plaster: [0.3, 0.7, 0.24, 0.8], win_brick: [0.3, 0.7, 0.24, 0.8], win_arch: [0.3, 0.7, 0.24, 0.84], win_shutter: [0.33, 0.67, 0.22, 0.78], win_balcony: [0.27, 0.73, 0.04, 0.84], win_wide: [0.17, 0.83, 0.24, 0.8], win_loft: [0.13, 0.87, 0.22, 0.82], win_pair: [0.16, 0.84, 0.24, 0.8], win_yard: [0.32, 0.68, 0.29, 0.75], win_stone: [0.16, 0.84, 0.22, 0.82] };
const Q = Math.PI / 2;

// ---------------------------------------------------------------- frames
export class Frame {
  constructor(w, ox, oz, q, cx, cz, len = 0) { this.w = w; this.ox = ox; this.oz = oz; this.q = ((q % 4) + 4) % 4; this.ry = this.q * Q; this.cx = cx; this.cz = cz; this.len = len; this.c = [1, 0, -1, 0][this.q]; this.s = [0, 1, 0, -1][this.q]; this.isFrame = true; }
  pt(x, z) { return [this.ox + this.c * x + this.s * z, this.oz - this.s * x + this.c * z]; }
  at(layer, fn) { const b = this.w[layer](this.cx, this.cz); b.at(this.ox, 0, this.oz, this.ry, () => fn(b)); return this; }
  solid(x0, y0, z0, x1, y1, z1) { const a = this.pt(x0, z0), b = this.pt(x1, z1); this.w.solid(a[0], y0, a[1], b[0], y1, b[1]); return this; }
  roof(x0, x1, z0, z1, y, info) { const a = this.pt(x0, z0), b = this.pt(x1, z1); this.w.roof(Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1]), y, info); }
  put(name, x, y, z, ry = 0, s = 1, opts) { const p = this.pt(x, z); if (this.w.prefabs.has(name)) this.w.put(name, p[0], y, p[1], this.ry + ry, s, opts); }
  face(r, side) {
    const k = 'senw'.indexOf(side), [x, z] = [[r.x0, r.z1], [r.x1, r.z1], [r.x1, r.z0], [r.x0, r.z0]][k], p = this.pt(x, z);
    return new Frame(this.w, p[0], p[1], this.q + k, this.cx, this.cz, k % 2 ? r.z1 - r.z0 : r.x1 - r.x0);
  }
  /** world side letter of a local side letter */
  side(s) { return 'senw'[('senw'.indexOf(s) + this.q) % 4]; }
}
const root = (w, r) => (w.isFrame ? w : new Frame(w, 0, 0, 0, (r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2));
export const face = (w, r, side) => root(w, r).face(r, side);
export function lotFrame(w, lot, side = lot.fronts[0]) { const f = face(w, lot, side); f.W = f.len; f.D = side === 'n' || side === 's' ? lot.z1 - lot.z0 : lot.x1 - lot.x0; return f; }

const near0 = (a, b) => Math.abs(a - b) < 0.6;
const neighbour = (l, side) => (l.all || L.LOTS).filter((o) => {
  if (o === l) return false; const ox = Math.min(l.x1, o.x1) - Math.max(l.x0, o.x0), oz = Math.min(l.z1, o.z1) - Math.max(l.z0, o.z0);
  return side === 'e' ? near0(l.x1, o.x0) && oz > 2 : side === 'w' ? near0(l.x0, o.x1) && oz > 2 : side === 's' ? near0(l.z1, o.z0) && ox > 2 : near0(l.z0, o.z1) && ox > 2;
});
export const kindOf = (l, side) => (l.fronts.includes(side) ? 'front' : neighbour(l, side).length ? 'party' : 'alley');
export function coverOf(l, side) { const n = neighbour(l, side); return n.length && !n.some((o) => ['cottage', 'courtyard', 'round', 'corner'].includes(o.family)) ? Math.min(...n.map((o) => o.h)) : 0; }

// ---------------------------------------------------------------- footprints, walls, swept bands
export function footprint(r, corners = {}) {
  const out = [], C = [['se', r.x1, r.z1, -1, -1, 0, 'e'], ['ne', r.x1, r.z0, -1, 1, 1, 'n'], ['nw', r.x0, r.z0, 1, 1, 2, 'w'], ['sw', r.x0, r.z1, 1, -1, 3, 's']];
  for (const [k, x, z, dx, dz, q, next] of C) {
    const o = corners[k];
    if (!o) { out.push({ x, z, side: next }); continue; }
    const R = o.r || o.ch, n = o.r ? o.seg || 5 : 1, cx = x + dx * R, cz = z + dz * R;
    for (let i = 0; i <= n; i++) { const a = (q + i / n) * Q; out.push({ x: cx + R * Math.sin(a), z: cz + R * Math.cos(a), side: i < n ? k : next, curve: !!o.r && i < n }); }
  }
  return out;
}
const asPath = (p) => (Array.isArray(p) ? p : footprint(p));
/** per edge: outward normal, length, and soft end normals on curves */
function edges(fp, open) {
  const n = fp.length, E = fp.map((p, i) => { const q = fp[(i + 1) % n], dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1; return { a: p, b: q, n: [-dz / l, dx / l], len: l, side: p.side, curve: p.curve, i }; });
  for (const e of E) {
    const p = E[(e.i + n - 1) % n], q = E[(e.i + 1) % n], J = (g) => { const x = g.n[0] + e.n[0], z = g.n[1] + e.n[1], l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
    const soft = (g) => (e.curve || g.curve) && g.n[0] * e.n[0] + g.n[1] * e.n[1] > 0.6;
    e.na = soft(p) ? J(p) : e.n; e.nb = soft(q) ? J(q) : e.n;
  }
  return open ? E.slice(0, n - 1) : E;
}
export function walls(b, fp, y0, y1, style) {
  const E = edges(asPath(fp)); let run = 0, total = 0;
  for (let i = 0; i < E.length; i++) {
    const e = E[i], o = style(e.side, e); if (!o) continue;
    const win = TILE[o.t || 'plain'].m === 1, H = y1 - y0;
    if (i === 0 || E[i - 1].side !== e.side || !e.curve) { run = 0; total = e.len; if (e.curve) for (let j = i + 1; j < E.length && E[j].side === e.side; j++) total += E[j].len; }
    const nb = win ? o.bays || Math.max(1, Math.round(total / (o.bay || 3))) : 0, nf = win ? o.floors || Math.max(1, Math.round(H / 3.2)) : 0, m = o.m || TILE[o.t || 'plain'].m;
    const U = (s) => (o.u0 || 0) + (win ? (s / total) * nb : s / m), V = (y) => (o.v0 || 0) + (win ? ((y - y0) / H) * nf : y / m);
    const rows = [[y0, o.ao0 || 1]]; if (o.ao0 && H > 4) rows.push([y0 + 2.6, 1]); if (o.aoTop && H > 2.5) rows.push([y1 - 1.2, 1]); rows.push([y1, o.aoTop || 1]);
    if (o.cells && win && !e.curve) {      // a tile of its own for every bay: equal neighbours share their triangles
      const N = [e.n[0], 0, e.n[1]], P = (b0) => [e.a.x + ((e.b.x - e.a.x) * b0) / nb, e.a.z + ((e.b.z - e.a.z) * b0) / nb];
      for (let i0 = 0, i1; i0 < nb; i0 = i1) {
        const t = o.cells(i0, nb); for (i1 = i0 + 1; i1 < nb && o.cells(i1, nb) === t;) i1++;
        const q = { ...o, t }, mt = TILE[t].m, A = P(i0), B = P(i1), ua = mt === 1 ? (o.u0 || 0) + i0 : ((i0 / nb) * e.len) / mt, ub = mt === 1 ? (o.u0 || 0) + i1 : ((i1 / nb) * e.len) / mt, W = (y) => (mt === 1 ? V(y) : y / mt); if (mt !== 1) q.vary = 0;
        for (let k = 0; k + 1 < rows.length; k++) { const [ya, ka] = rows[k], [yb, kb] = rows[k + 1], s = b.vert([A[0], ya, A[1]], N, ua, W(ya), q, ka); b.vert([B[0], ya, B[1]], N, ub, W(ya), q, ka); b.vert([B[0], yb, B[1]], N, ub, W(yb), q, kb); b.vert([A[0], yb, A[1]], N, ua, W(yb), q, kb); b.tri(s, s + 1, s + 2).tri(s, s + 2, s + 3); }
      }
      run += e.len; continue;
    }
    const N0 = [e.na[0], 0, e.na[1]], N1 = [e.nb[0], 0, e.nb[1]];
    for (let k = 0; k + 1 < rows.length; k++) {
      const [ya, ka] = rows[k], [yb, kb] = rows[k + 1];
      const s = b.vert([e.a.x, ya, e.a.z], N0, U(run), V(ya), o, ka); b.vert([e.b.x, ya, e.b.z], N1, U(run + e.len), V(ya), o, ka); b.vert([e.b.x, yb, e.b.z], N1, U(run + e.len), V(yb), o, kb); b.vert([e.a.x, yb, e.a.z], N0, U(run), V(yb), o, kb);
      b.tri(s, s + 1, s + 2).tri(s, s + 2, s + 3);
    }
    run += e.len;
  }
}
export function band(b, fp, y, prof, o = {}) {
  fp = asPath(fp); const E = edges(fp, o.open), n = fp.length, kf = o.k || (() => 1), K = E.map((e) => kf(e.side, e)), m = o.m || TILE[o.t || 'plain'].m;
  const off = (i, p) => {       // corner i lies between edge i-1 and edge i
    const A = E[(i + n - 1) % n], B = E[i];
    if (!A || !B) { const q = A || B, k = p < 0 ? 1 : K[q.i]; return [q.n[0] * p * k, q.n[1] * p * k]; }
    const ka = p < 0 ? 1 : K[A.i], kb = p < 0 ? 1 : K[B.i], d = A.n[0] * B.n[0] + A.n[1] * B.n[1];
    if (d > 0.5) { const k = (Math.max(ka, kb) * p) / (1 + d); return [(A.n[0] + B.n[0]) * k, (A.n[1] + B.n[1]) * k]; }
    return [A.n[0] * p * ka + B.n[0] * p * kb, A.n[1] * p * ka + B.n[1] * p * kb];
  };
  const P = (i, j) => { const q = off(i, prof[j][0]); return [fp[i].x + q[0], y + prof[j][1], fp[i].z + q[1]]; };
  let u = 0;
  for (const e of E) {
    if (!K[e.i]) { u = 0; continue; }
    const i1 = (e.i + 1) % n; let v = 0;
    for (let j = 0; j + 1 < prof.length; j++) {
      const dO = prof[j + 1][0] - prof[j][0], dy = prof[j + 1][1] - prof[j][1], l = Math.hypot(dO, dy); if (l < 1e-4) continue;
      const N = (q) => [q[0] * (dy / l), -dO / l, q[1] * (dy / l)], k = -dO / l < -0.3 ? 0.62 : 1, v1 = v + l / m;
      const s = b.vert(P(e.i, j), N(e.na), u, v, o, k); b.vert(P(i1, j), N(e.nb), u + e.len / m, v, o, k); b.vert(P(i1, j + 1), N(e.nb), u + e.len / m, v1, o, k); b.vert(P(e.i, j + 1), N(e.na), u, v1, o, k);
      b.tri(s, s + 1, s + 2).tri(s, s + 2, s + 3); v = v1;
    }
    u += e.len / m;
    if (o.caps !== false) for (const end of [0, 1]) {       // close the open ends
      const g = end ? E[(e.i + 1) % n] : E[(e.i + n - 1) % n]; if (g && K[g.i]) continue;
      const t = [(e.b.x - e.a.x) / e.len, (e.b.z - e.a.z) / e.len], nn = end ? [t[0], 0, t[1]] : [-t[0], 0, -t[1]], i = end ? i1 : e.i, s = b.vertexCount;
      for (let j = 0; j < prof.length; j++) b.vert(P(i, j), nn, prof[j][0] / m, prof[j][1] / m, o, 0.9);
      for (let j = 1; j + 1 < prof.length; j++) end ? b.tri(s, s + j + 1, s + j) : b.tri(s, s + j, s + j + 1);
    }
  }
}
export function solidPoly(w, fp, y0, y1) {
  fp = asPath(fp); const zs = [...new Set(fp.map((p) => +p.z.toFixed(3)))].sort((a, b) => a - b), S = [];
  const R = (z) => { let lo = 1e9, hi = -1e9; fp.forEach((p, i) => { const q = fp[(i + 1) % fp.length]; if ((p.z - z) * (q.z - z) <= 0 && Math.abs(p.z - q.z) > 1e-6) { const x = p.x + ((q.x - p.x) * (z - p.z)) / (q.z - p.z); lo = Math.min(lo, x); hi = Math.max(hi, x); } }); return [lo, hi]; };
  for (let i = 0; i + 1 < zs.length; i++) { const [a, c] = R((zs[i] + zs[i + 1]) / 2), p = S[S.length - 1]; if (p && Math.abs(p[0] - a) < 0.12 && Math.abs(p[1] - c) < 0.12) p[3] = zs[i + 1]; else S.push([a, c, zs[i], zs[i + 1]]); }
  for (const [a, c, z0, z1] of S) if (z1 - z0 > 0.1) w.solid(a, y0, z0, c, y1, z1);
}
const boundsOf = (p) => (Array.isArray(p) ? { x0: Math.min(...p.map((q) => q.x)), x1: Math.max(...p.map((q) => q.x)), z0: Math.min(...p.map((q) => q.z)), z1: Math.max(...p.map((q) => q.z)) } : p);

// ---------------------------------------------------------------- roof lines
const CORNICE = {
  block: [[0.02, -0.95], [0.14, -0.95], [0.14, -0.62], [0.34, -0.42], [0.34, -0.3], [0.56, -0.14], [0.56, 0.12], [0.02, 0.2]],
  simple: [[0.02, -0.55], [0.12, -0.5], [0.36, -0.2], [0.36, 0.1], [0.02, 0.16]],
  big: [[0.02, -1.3], [0.16, -1.3], [0.16, -0.8], [0.4, -0.5], [0.4, -0.36], [0.62, -0.18], [0.62, 0.16], [0.02, 0.28]],
};
export function cornice(w, p, y, o = {}) {
  const f = root(w, boundsOf(p)), st = o.style || 'block', c = o.c || STONE, k = o.k || (() => 1), fp = asPath(p);
  f.at('base', (b) => band(b, fp, y, CORNICE[st], { c, t: 'stone', m: 4, k }));
  if (o.dentils !== false && st !== 'simple') f.at('near', (b) => {
    for (const e of edges(fp)) {
      if (!k(e.side, e) || e.len < 1.2) continue; const n = Math.round(e.len / 1.2), big = st === 'big';
      b.at(e.a.x, 0, e.a.z, Math.atan2(e.n[0], e.n[1]), () => { for (let i = 0; i < n; i++) b.box(((i + 0.5) * e.len) / n, y - (big ? 0.95 : 0.74), 0.24, 0.3, big ? 0.5 : 0.38, big ? 0.36 : 0.3, { c, t: 'stone', no: 'nt', ao0: 0.8 }); });
    }
  });
}
export function parapet(w, r, y, o = {}) {
  const fp = o.fp ? asPath(o.fp) : asPath(r), f = root(w, boundsOf(fp)), kh = typeof o.k === 'function' ? o.k : () => (o.h === undefined ? 0.75 : o.h), c = o.c || STONE, th = 0.32, hs = [...new Set(fp.map((p) => kh(p.side)))].filter((h) => h > 0);
  f.at('base', (b) => { for (const h of hs) band(b, fp, y, h > 0.4 ? [[0, 0], [0, h - 0.16], [0.07, h - 0.16], [0.07, h], [-th - 0.05, h], [-th - 0.05, h - 0.16], [-th, h - 0.16], [-th, 0]] : [[0, 0], [0, h], [-th, h], [-th, 0]], { c, t: o.t || 'plaster', k: (s) => (kh(s) === h ? 1 : 0) }); });
  for (const e of edges(fp)) { const h = kh(e.side); if (h <= 0.3 || e.len < 0.5) continue; const a = e.a, q = e.b, nx = e.n[0] * th, nz = e.n[1] * th; f.solid(Math.min(a.x, q.x, a.x - nx, q.x - nx), y, Math.min(a.z, q.z, a.z - nz, q.z - nz), Math.max(a.x, q.x, a.x - nx, q.x - nx), y + h, Math.max(a.z, q.z, a.z - nz, q.z - nz)); }
}
const LIDS = [0xd8c6a6, 0xc98f74, 0xb9c0bd, 0xa7b89a, 0xe6d9c0, 0xb79c8c, 0x93acae];
export function roofEdge(w, r, y, o = {}) {
  const f = root(w, r), fp = o.fp ? asPath(o.fp) : asPath(r); f.at('base', (b) => b.poly(fp.map((p) => [p.x, p.z]), y, { t: o.lid || 'rooftar', c: o.lidC || LIDS[Math.abs(Math.round(r.x0 * 7 + r.z0 * 3)) % LIDS.length] }));
  parapet(w, r, y, o); if (o.info !== false) f.roof(r.x0 + 0.45, r.x1 - 0.45, r.z0 + 0.45, r.z1 - 0.45, y, o.info || {});
}
export function stringCourse(w, p, y, o = {}) {
  const q = o.out || 0.12, h = o.h || 0.26; root(w, boundsOf(p)).at(o.layer || 'base', (b) => band(b, p, y, [[0.02, -h / 2], [q, -h / 2], [q, h / 3], [0.02, h / 2]], { c: o.c || STONE, t: 'stone', m: 4, k: o.k }));
}
/** Stone blocks up a corner. */
export function quoins(w, r, corner, y0, y1, o = {}) {
  const x = corner[1] === 'e' ? r.x1 : r.x0, z = corner[0] === 's' ? r.z1 : r.z0, sx = corner[1] === 'e' ? -1 : 1, sz = corner[0] === 's' ? -1 : 1, n = Math.max(1, Math.round((y1 - y0) / 0.8)), st = (y1 - y0) / n;
  root(w, r).at('near', (b) => { for (let i = 0; i < n; i++) { const a = i % 2 ? 0.75 : 0.45, d = i % 2 ? 0.45 : 0.75; b.box(x + (sx * a) / 2 - sx * 0.07, y0 + i * st + 0.03, z + (sz * d) / 2 - sz * 0.07, a, st - 0.1, d, { c: o.c || STONE, t: 'stone', m: 3, no: (sx < 0 ? 'w' : 'e') + (sz < 0 ? 'n' : 's') + (i % 2 ? '' : 'b') }); } });
}

// ---------------------------------------------------------------- shop parts
export function awning(w, r, side, u0, u1, y, o = {}) {
  const f = face(w, r, side), out = o.out || 1.15, drop = o.drop || 0.75, c = o.c || AWNINGS[0], t = o.plain ? 'plain' : 'stripe', n = Math.max(2, Math.round((u1 - u0) / 0.8)), val = 0.2, y1 = y - drop, yb = y1 - val, O = { c, t, uv: [0, 0, n, 1] };
  f.at('base', (b) => {
    b.quad([u0, y1, out], [u1, y1, out], [u1, y, 0.06], [u0, y, 0.06], O); b.quad([u0, yb, out], [u1, yb, out], [u1, y1, out], [u0, y1, out], O);
    for (const q of [0, 1]) { const u = q ? u1 : u0, N = [q ? 1 : -1, 0, 0], P = { c, t: 'plain', ao: 0.86 }, s = b.vert([u, yb, out], N, 0, 0, P); b.vert([u, y1, out], N, 0, 0.1, P); b.vert([u, y, 0.06], N, 0.3, 0.3, P); b.vert([u, yb, 0.06], N, 0.3, 0, P); if (q) b.tri(s, s + 3, s + 2).tri(s, s + 2, s + 1); else b.tri(s, s + 2, s + 3).tri(s, s + 1, s + 2); }
  });
  f.at('near', (b) => {
    for (const q of [0, 1]) { const u = q ? u1 - 0.02 : u0 + 0.02, N = [q ? -1 : 1, 0, 0], P = { c, t: 'plain', ao: 0.55 }, z = out - 0.03, s = b.vert([u, yb, z], N, 0, 0, P); b.vert([u, y1, z], N, 0, 0.1, P); b.vert([u, y - 0.04, 0.06], N, 0.3, 0.3, P); b.vert([u, yb, 0.06], N, 0.3, 0, P); if (q) b.tri(s, s + 2, s + 3).tri(s, s + 1, s + 2); else b.tri(s, s + 3, s + 2).tri(s, s + 2, s + 1); }      // the cheeks seen from below the cloth
    const st = (u1 - u0) / n / 2;
    b.quad([u1, y1 - 0.03, out - 0.03], [u0, y1 - 0.03, out - 0.03], [u0, y - 0.07, 0.06], [u1, y - 0.07, 0.06], { c, t, ao: 0.55, uv: [0, 0, n, 1] });
    b.quad([u1, yb, out - 0.03], [u0, yb, out - 0.03], [u0, y1, out - 0.03], [u1, y1, out - 0.03], { c, t, ao: 0.6, uv: [0, 0, n, 1] });
    for (let i = 0; i < n * 2; i++) { const a = u0 + i * st, P = { c: o.plain || i % 2 ? c : 0xf3ece0, t: 'plain' }, s = b.vertexCount; for (const [x, v] of [[a, 0], [a + st, 0], [a + st * 0.78, -0.12], [a + st * 0.22, -0.12]]) b.vert([x, yb + v, out], [0, 0, 1], 0, 0, P); b.tri(s, s + 3, s + 2).tri(s, s + 2, s + 1); }
  });
}
export function awningPath(w, fp, y, o = {}) {
  const out = o.out || 1.15, drop = o.drop || 0.75, c = o.c || AWNINGS[0], f = root(w, boundsOf(fp)), k = o.k, t = o.plain ? 'plain' : 'stripe';
  f.at('base', (b) => band(b, fp, y, [[out, -drop - 0.25], [out, -drop], [0.06, 0]], { c, t, m: 0.8, k }));
  f.at('near', (b) => {       // dark underside: the same sweep seen from below
    const i0 = b.idx.length; band(b, fp, y - 0.04, [[out - 0.03, -drop - 0.21], [out - 0.03, -drop], [0.06, 0]], { c, t, m: 0.8, k, ao: 0.55, caps: false });
    for (let i = i0; i < b.idx.length; i += 3) { const q = b.idx[i + 1]; b.idx[i + 1] = b.idx[i + 2]; b.idx[i + 2] = q; }
  });
}
export function comingSoon(w, r, side, u, y, o = {}) {
  const f = face(w, r, side), W = o.w || 4.6, h = W / 4, k = (o.k || 0) % 4, z = 0.34;
  f.at('base', (b) => { b.box(u, y - 0.1, z - 0.1, W + 0.2, h + 0.2, 0.2, { c: 0x6b4a30, t: 'wood', bevel: 0.05, no: 'n' }); b.quad([u - W / 2, y, z + 0.035], [u + W / 2, y, z + 0.035], [u + W / 2, y + h, z + 0.035], [u - W / 2, y + h, z + 0.035], { t: 'soon', uv: [0, k / 4, 1, (k + 1) / 4] }); });
  f.at('near', (b) => { for (const s of [-1, 1]) { const x = u + s * W * 0.3; b.box(x, y + h + 0.14, 0.42, 0.1, 0.1, 0.84, { c: IRON, no: 'n' }); b.box(x, y + h + 0.02, 0.78, 0.32, 0.16, 0.2, { c: 0x3f6f62 }); b.quad([x - 0.12, y + h + 0.015, 0.7], [x + 0.12, y + h + 0.015, 0.7], [x + 0.12, y + h + 0.015, 0.86], [x - 0.12, y + h + 0.015, 0.86], { c: 0xffe6a8, glow: 1 }); } });
}
export function vsign(w, r, side, u, y, o = {}) {
  const f = face(w, r, side), h = o.h || 3.4, W = h / 4, k = (o.k || 0) % 4, z = (o.out || 0.4) + W / 2, uv = [k / 4, 0, (k + 1) / 4, 1], x = 0.12;
  f.at('near', (b) => {
    b.box(u, y - 0.08, z, 0.18, h + 0.16, W + 0.16, { c: o.c || 0x7a3b2c, t: 'metal', bevel: 0.05 });
    b.quad([u + x, y, z + W / 2], [u + x, y, z - W / 2], [u + x, y + h, z - W / 2], [u + x, y + h, z + W / 2], { t: 'vsign', uv });
    b.quad([u - x, y, z - W / 2], [u - x, y, z + W / 2], [u - x, y + h, z + W / 2], [u - x, y + h, z - W / 2], { t: 'vsign', uv });
    for (const v of [0.15, 0.85]) b.box(u, y + h * v, (z - W / 2) / 2, 0.1, 0.1, z - W / 2, { c: IRON, no: 'ns' });
  });
  f.solid(u - 0.1, y - 0.08, z - W / 2, u + 0.1, y + h + 0.08, z + W / 2);
}
export function entrance(w, r, side, u, o = {}) {
  const f = face(w, r, side), c = o.c || STONE;
  f.at('near', (b) => {
    b.box(u, 0, 0.5, 2.5, 0.16, 1.0, { c, t: 'stone', no: 'nb', ao0: 0.7 }); b.box(u, 0.16, 0.3, 2.0, 0.14, 0.6, { c, t: 'stone', no: 'nb' });
    for (const s of [-1, 1]) { b.box(u + s * 0.98, 0.1, 0.1, 0.3, 3.38, 0.2, { c, t: 'stone', no: 'nt', ao0: 0.75 }); if (o.lamps !== false) { b.box(u + s * 1.12, 2.4, 0.32, 0.2, 0.34, 0.2, { c: 0xffdf9a, glow: 0.85 }); b.box(u + s * 1.12, 2.74, 0.28, 0.28, 0.08, 0.32, { c: IRON }); } }
    if (o.hood !== false) { b.box(u, 3.47, 0.26, 2.5, 0.2, 0.52, { c, t: 'stone', no: 'n' }); b.box(u, 3.67, 0.2, 2.1, 0.2, 0.4, { c, t: 'stone', no: 'nb' }); }
  });
  f.solid(u - 1.25, 0, 0, u + 1.25, 0.16, 1); f.solid(u - 1, 0.16, 0, u + 1, 0.3, 0.6);
}
// what a shop shows in its windows, bay by bay
const LOOKS = [['shop_a', 'shop_b'], ['shop_c', 'shop_c'], ['shop_d', 'shop_d'], ['shop_b', 'shop_b'], ['shop_a', 'shop_a'], ['shop_d', 'shop_a']];
/** Whole ground floor, laid out bay by bay; returns the units [{kind:'shop'|'apt'|'wall', u0, u1}]. */
export function storefront(w, r, side, o = {}) {
  const f = face(w, r, side), a = o.u0 || 0, z = o.u1 === undefined ? f.len : o.u1, rr = L.rng(((o.seed || 1) + side.charCodeAt(0) * 31) % 999983), nb = Math.max(1, Math.round((z - a) / 3)), bw = (z - a) / nb, units = [], trim = o.trim || STONE, H = 4.4;
  let i = 0, shopN = 0; const pick = (A) => A[Math.floor(rr() * A.length)];
  if (o.shops === false) for (; i < nb; i++) units.push({ kind: i === nb >> 1 ? 'apt' : 'wall', i, n: 1, u0: a + i * bw, u1: a + (i + 1) * bw });
  while (i < nb) {
    const left = nb - i, last = units[units.length - 1], apt = shopN > 0 && last.kind !== 'apt' && (shopN % (o.aptEvery || 2) === 0 || left === 1), n = apt ? 1 : left <= 3 ? left : left === 4 ? 2 : 2 + Math.floor(rr() * 2);
    let aw = pick(AWNINGS); const prev = units.filter((q) => q.aw).pop(); if (prev && prev.aw === aw) aw = AWNINGS[(AWNINGS.indexOf(aw) + 1) % AWNINGS.length];
    units.push({ kind: apt ? 'apt' : 'shop', i, n, u0: a + i * bw, u1: a + (i + n) * bw, c: pick(WOODS), aw: apt ? 0 : aw, look: pick(LOOKS), dt: rr() < 0.5 ? 'door_apt' : 'door_apt_b' }); if (!apt) shopN++; i += n;
  }
  const door = (q, k) => q.kind === 'shop' && k === (q.n === 3 ? 1 : q.n - 1);
  f.at('base', (b) => {
    for (const q of units) for (let k = 0; k < q.n; k++) {
      const x = q.u0 + k * bw, t = q.kind === 'apt' ? q.dt || 'door_apt' : q.kind === 'wall' ? o.wallT || 'win_plaster' : door(q, k) ? 'shop_door' : q.look[k % 2];
      if (q.kind === 'wall') { b.quad([x, 0, 0], [x + bw, 0, 0], [x + bw, 3.2, 0], [x, 3.2, 0], { t, c: o.wall || 0xe2d2ae, uv: [0, 0, 1, 1], ao0: 0.8 }); b.quad([x, 3.2, 0], [x + bw, 3.2, 0], [x + bw, H, 0], [x, H, 0], { t: 'plaster', c: o.wall || 0xe2d2ae }); continue; }
      b.quad([x, 0, 0], [x + bw, 0, 0], [x + bw, H, 0], [x, H, 0], { t, c: q.kind === 'shop' ? q.c : o.wall || 0xe2d2ae, uv: [0, 0, 1, 1], ao0: 0.8 });
    }
    for (const q of units) if (q.kind === 'shop') b.box((q.u0 + q.u1) / 2, 3.42, 0.11, q.u1 - q.u0 - 0.3, 0.62, 0.22, { c: q.c, t: 'plain', no: 'n' });
  });
  f.at('near', (b) => {
    for (const q of units) {
      if (q.kind !== 'shop') continue;
      for (const u of [q.u0 + 0.17, q.u1 - 0.17]) { b.box(u, 0, 0.14, 0.34, 4.1, 0.28, { c: q.c, t: 'plain', no: 'nbt', ao0: 0.7, ao: 0.92 }); b.box(u, 0, 0.18, 0.42, 0.5, 0.36, { c: trim, t: 'stone', no: 'nb', ao0: 0.7 }); b.box(u, 3.95, 0.2, 0.42, 0.2, 0.4, { c: trim, t: 'stone', no: 'n' }); }
      const cu = (q.u0 + q.u1) / 2, ic = (q.look[0].charCodeAt(5) - 97) % 4, iu = [1, 0, 2, 3][ic], s = 0.27;      // a picture on the board, and a round-ish sign over the pavement
      if (!(o.soon && q === units[0])) for (const x of [cu - 0.62, cu, cu + 0.62]) { b.box(x, 3.45, 0.235, 0.58, 0.56, 0.05, { c: 0xf6ecd8, no: 'n' }); b.quad([x - s, 3.46, 0.265], [x + s, 3.46, 0.265], [x + s, 4.0, 0.265], [x - s, 4.0, 0.265], { t: 'icons', uv: [iu / 4, 0.75, (iu + 1) / 4, 1] }); }
      if (q.n > 1 && (q.i + ic) % 2) { const x = q.u0 + 0.2, z = 0.85, h = 0.36; b.box(x, 4.62, 0.42, 0.06, 0.07, 0.84, { c: IRON, no: 'n' }); b.box(x, 3.8, z, 0.1, 0.8, 0.8, { c: q.c, t: 'plain' }); for (const g of [1, -1]) b.quad([x + g * 0.057, 3.84, z + g * h], [x + g * 0.057, 3.84, z - g * h], [x + g * 0.057, 4.56, z - g * h], [x + g * 0.057, 4.56, z + g * h], { t: 'icons', uv: [iu / 4, 0.75, (iu + 1) / 4, 1] }); }
      b.box((q.u0 + q.u1) / 2, 4.04, 0.17, q.u1 - q.u0, 0.14, 0.34, { c: trim, t: 'stone', no: 'n' });
      for (let k = 1; k < q.n; k++) b.box(q.u0 + k * bw, 0, 0.07, 0.2, 3.42, 0.14, { c: q.c, t: 'plain', no: 'nbt', ao: 0.85 });
      for (let k = 0; k < q.n; k++) if (!door(q, k)) b.box(q.u0 + (k + 0.5) * bw, 0, 0.1, bw - 0.3, 0.3, 0.16, { c: trim, t: 'stone', no: 'nb', ao0: 0.65 });
    }
  });
  for (const q of units) {
    if (q.kind === 'apt') entrance(w, r, side, (q.u0 + q.u1) / 2, { c: trim });
    if (q.kind === 'shop' && o.awnings !== false) awning(w, r, side, q.u0 + 0.22, q.u1 - 0.22, 3.4, { c: q.aw, out: 1.02 + rr() * 0.16, plain: rr() < 0.18 });
  }
  const shops = units.filter((q) => q.kind === 'shop');
  if (o.soon && shops.length) { const q = o.soon === 'last' ? shops[shops.length - 1] : shops[0]; comingSoon(w, r, side, (q.u0 + q.u1) / 2, 3.46, { w: Math.min(4.8, q.u1 - q.u0 - 0.3), k: Math.floor(rr() * 4) }); }
  if (o.signs !== false && shops.length > (o.soon ? 1 : 0)) { const q = o.soon === 'last' ? shops[0] : shops[shops.length - 1]; vsign(w, r, side, o.soon === 'last' ? q.u0 + 0.25 : q.u1 - 0.25, 4.75, { k: Math.floor(rr() * 4), h: 3.2 }); }
  return units;
}

// ---------------------------------------------------------------- iron work
export function railing(b, pts, y, h, o = {}) {
  const c = o.c || IRON, th = o.th || 0.07, gap = o.gap || 0.42, M = { c, t: 'plain' };
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / gap));
    b.bar([x0, y + h, z0], [x1, y + h, z1], th * 1.3, M); b.bar([x0, y + 0.1, z0], [x1, y + 0.1, z1], th * 0.8, { ...M, ends: false });
    for (let k = i ? 1 : 0; k <= n; k++) { const t = k / n, s = k === 0 || k === n ? th * 1.2 : th * 0.62; b.box(x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t, s, h, s, { ...M, no: 'tb' }); }
  }
}
export function fireEscape(w, r, side, u, o = {}) {
  const f = face(w, r, side), W = o.w || 4.6, out = o.out || 1.14, n = o.n || 4, fh = o.fh || 3.2, y0 = o.y0 || 4.4, c = o.c || IRON, l = u - W / 2, R = u + W / 2, M = { c, t: 'metal' }, inn = 0.56;
  const dirOf = (i) => ((i + (o.flip ? 1 : 0)) % 2 ? 1 : -1);      // the stairs up from platform i run towards this side and arrive there
  const outer = (i) => (dirOf(i) > 0 ? [l + 1.7, R] : [l, R - 1.7]);      // platform i leaves a hole where the stairs from i-1 come up (they ran the other way)
  f.at('near', (b) => {
    for (let i = 0; i < n; i++) {
      const y = y0 + i * fh, dir = dirOf(i), [a, e] = i ? outer(i) : [l, R];
      b.box(u, y - 0.1, inn / 2 + 0.02, W, 0.1, inn, M); b.box((a + e) / 2, y - 0.1, (inn + out) / 2 + 0.02, e - a, 0.1, out - inn, M);
      b.box(u, y - 0.18, out, W + 0.06, 0.18, 0.08, { c });
      for (const x of [l + 0.25, R - 0.25]) b.bar([x, y - 0.14, out - 0.1], [x, y - 1.0, 0.04], 0.09, { c, ends: false });
      railing(b, [[l, 0.05], [l, out], [R, out], [R, 0.05]], y, 0.95, { c });
      if (i < n - 1) {
        const xa = u - dir * (W / 2 - 1.0), xb = u + dir * (W / 2 - 1.0), S = 8, z0 = inn + 0.06, z1 = out - 0.1;
        for (const z of [z0, z1]) b.bar([xa, y, z], [xb, y + fh, z], 0.06, { c, h: 0.2, ends: false });
        b.bar([xa, y + 0.85, z1], [xb, y + fh + 0.85, z1], 0.06, { c, ends: false });
        for (let k = 1; k <= S; k++) { const t = (k - 0.5) / S; b.box(xa + (xb - xa) * t, y + fh * t - 0.03, (z0 + z1) / 2, 0.3, 0.06, z1 - z0, { c, no: 'ns' }); }
      }
    }
  });
  for (let i = 0; i < n; i++) {
    const y = y0 + i * fh, dir = dirOf(i); f.solid(l, y - 0.12, 0, R, y, i ? inn : out);
    if (i) { const [a, e] = outer(i); f.solid(a, y - 0.12, inn, e, y, out); }
    f.solid(l, y + 0.86, out - 0.05, R, y + 1, out + 0.05);
    if (i < n - 1) for (let k = 0; k < 4; k++) { const t = (k + 0.5) / 4, x = u + dir * (W / 2 - 1.0) * (2 * t - 1), d = (W - 2) / 8; f.solid(x - d, y + fh * t - 0.1, inn, x + d, y + fh * t + 0.1, out - 0.08); }
  }
}
export function balcony(w, r, side, u, y, o = {}) {
  const f = face(w, r, side), W = o.w || 2.7, out = o.out || 1, c = o.c || STONE, st = o.style || 'iron', l = u - W / 2, R = u + W / 2;
  f.at('near', (b) => {
    b.box(u, y - 0.2, out / 2, W + 0.1, 0.2, out + 0.1, { c, t: 'stone', no: 'n' });
    for (const x of [l + 0.35, R - 0.35]) b.box(x, y - 0.6, 0.24, 0.24, 0.4, 0.48, { c, t: 'stone', no: 'nt', ao0: 0.8 });
    if (st === 'iron') railing(b, [[l, 0.02], [l, out - 0.02], [R, out - 0.02], [R, 0.02]], y, 0.95, { gap: 0.36 });
    else { const pc = st === 'plain' ? o.wall || 0xe2d2ae : c; b.box(u, y, out - 0.06, W, 0.8, 0.16, { c: pc, t: 'plaster', no: 'b' }); for (const x of [l + 0.07, R - 0.07]) b.box(x, y, out / 2 - 0.07, 0.14, 0.8, out - 0.14, { c: pc, t: 'plaster', no: 'nsb' }); b.box(u, y + 0.8, out - 0.06, W + 0.1, 0.12, 0.28, { c, t: 'stone' }); }
  });
  f.solid(l, y - 0.2, 0, R, y, out); f.solid(l, y + 0.75, out - 0.14, R, y + 0.95, out + 0.04);
  if (o.flowers) flowerBox(w, r, side, u, y + 0.62, { w: W * 0.7, seed: o.seed, z: out + 0.04 });
}

// ---------------------------------------------------------------- window dressing
const FLOWERS = [0xe2574c, 0xf0b23e, 0xe985a8, 0xf4ead6, 0xb57cc9];
export function flowerBox(w, r, side, u, y, o = {}) {
  const f = face(w, r, side), W = o.w || 1.5, z = o.z || 0.04, q = L.rng((o.seed || 1) + Math.round(u * 7 + y * 13)), c = FLOWERS[Math.floor(q() * 5)], n = Math.round(W / 0.36);
  f.at('near', (b) => {
    b.box(u, y, z + 0.17, W, 0.28, 0.34, { c: 0x9a5f3c, t: 'wood', no: 'nb' });
    b.blob(u, y + 0.24, z + 0.2, W * 0.5, 0.26, 0.26, { c: 0x5d9e4c, t: 'leaf', m: 1.2, seg: 6, rings: 2, half: true, ao0: 0.75 });
    for (let i = 0; i < n; i++) b.box(u + ((i + 0.5) / n - 0.5) * W * 0.8, y + 0.36 + q() * 0.08, z + 0.24 + (q() - 0.4) * 0.2, 0.15, 0.13, 0.15, { c, no: 'bn' });
  });
}
export function acBox(w, r, side, u, y) {
  face(w, r, side).at('near', (b) => { b.box(u, y, 0.26, 0.82, 0.52, 0.52, { c: 0xd6d1c2, t: 'metal', no: 'n' }); b.quad([u - 0.34, y + 0.06, 0.545], [u + 0.34, y + 0.06, 0.545], [u + 0.34, y + 0.46, 0.545], [u - 0.34, y + 0.46, 0.545], { t: 'dial', uv: [0.5, 0.5, 0.75, 0.75] }); });
}
export function windowTrims(w, r, side, o = {}) {
  const f = face(w, r, side), n = o.bays || Math.max(1, Math.round(f.len / 3)), fh = o.fh || 3.2, bw = f.len / n, st = o.style || 'key', q = L.rng((o.seed || 1) + 17), y0 = o.y0 === undefined ? 4.4 : o.y0, P = { c: o.c || STONE, t: 'stone', m: 4, no: 'n' };
  for (let j = 0; j < (o.floors || 1); j++) for (let i = 0; i < n; i++) {
    const a = q(), e = q(), t = o.tOf ? o.tOf(i, n) : o.t, W = WIN[t], ww = W ? (W[1] - W[0]) * bw : 0; if (!W || (o.skip && o.skip(i, j))) continue;
    const u = (i + (W[0] + W[1]) / 2) * bw, ys = y0 + (j + W[2]) * fh, yt = y0 + (j + W[3]) * fh, full = j < (o.full || 4);
    f.at('near', (b) => {
      if (t !== 'win_balcony') b.box(u, ys - 0.2, 0.13, ww + 0.36, 0.18, 0.26, P);
      if (t === 'win_arch' || t === 'win_loft' || t === 'win_yard') return;      // their arch is painted, a straight stone would cover it
      if (st === 'thin') b.box(u, yt + 0.02, 0.07, ww + 0.3, 0.2, 0.14, P);
      else {
        b.box(u, yt + 0.02, 0.08, ww + 0.42, 0.32, 0.16, P);
        if (full && (st === 'key' || st === 'arch')) b.box(u, yt - 0.02, 0.12, 0.32, 0.46, 0.24, P);
        if (full && st === 'hood') b.box(u, yt + 0.34, 0.15, ww + 0.62, 0.14, 0.3, P);
      }
    });
    if (t === 'win_balcony') continue; if (full && a < (o.ac || 0)) acBox(w, r, side, u + (e < 0.5 ? -0.12 : 0.12), ys - 0.02); else if (full && e < (o.boxes || 0)) flowerBox(w, r, side, u, ys - 0.06, { w: ww + 0.2, seed: o.seed, z: 0.2 });
  }
}
export function bayWindow(w, r, side, u, y0, y1, o = {}) {
  const f = face(w, r, side), W = o.w || 3, out = o.out || 0.9, s = out * 0.8, c = o.c || 0xe2d2ae, trim = o.trim || STONE, t = o.t || 'win_plaster', nf = Math.max(1, Math.round((y1 - y0) / 3.2)), l = u - W / 2, R = u + W / 2;
  const fp = [{ x: l, z: 0, side: 'l' }, { x: l + s, z: out, side: 'm' }, { x: R - s, z: out, side: 'r' }, { x: R, z: 0, side: 'x' }], k = (q) => (q === 'x' ? 0 : 1);
  f.at('base', (b) => {
    walls(b, fp, y0, y1, (q) => (q === 'x' ? null : q === 'm' ? { t, c, bays: 1, floors: nf, vary: 1, u0: o.u0 || 0, aoTop: 0.8 } : { t: t === 'win_brick' || t === 'win_arch' ? 'brick' : 'plaster', c, ao: 0.95, aoTop: 0.8 }));
    band(b, fp, y1, [[0.02, -0.4], [0.2, -0.2], [0.2, 0.06], [-0.3, 0.3]], { c: trim, t: 'stone', m: 4, k }); b.poly(fp.map((p) => [p.x, p.z]), y1 + 0.1, { c: trim, t: 'stone' });
    band(b, fp, y0, [[-out * 0.7, -0.6], [-0.1, -0.22], [0.12, -0.16], [0.12, 0.1], [0.0, 0.14]], { c: trim, t: 'stone', m: 4, k, caps: false });
  });
  f.at('near', (b) => { for (let i = 1; i < nf; i++) band(b, fp, y0 + i * 3.2, [[0.02, -0.12], [0.1, -0.12], [0.1, 0.12], [0.02, 0.12]], { c: trim, t: 'stone', m: 4, k, caps: false }); });
  f.solid(l + s * 0.5, y0 - 0.2, 0, R - s * 0.5, y1 + 0.2, out);
}
export function vines(w, r, side, us, y, o = {}) { const f = face(w, r, side); for (const u of us) {
  const p = f.pt(u, -0.3), all = (w.isFrame ? w.w : w).boxes; let wall = false; for (let i = all.length - 1; i >= 0 && i > all.length - 600 && !wall; i--) { const q = all[i]; wall = q.min.x < p[0] && q.max.x > p[0] && q.min.z < p[1] && q.max.z > p[1] && q.min.y < y - 2 && q.max.y > y - 1.2; }
  if (wall) f.put('vine', u, y, o.z === undefined ? 0.1 : o.z, 0, o.s || 1, { solid: false });       // never in front of an open terrace
} }

// ---------------------------------------------------------------- back walls and roofs
const GREENS = [0x5f9a4a, 0x4f8a4c, 0x74a84e];
/** Ivy: a wobbly flat carpet of leaves climbing from y0 to y1 round u, with a few thick clumps close by. */
export function ivy(w, r, side, u, y0, y1, wd, seed = 1) {
  const f = face(w, r, side), q = L.rng(seed * 7 + 3), n = Math.max(3, Math.round((y1 - y0) / 1.7)), c = GREENS[seed % 3], O = { c, t: 'leaf', m: 2.2 }, row = [];
  for (let i = 0; i <= n; i++) { const t = i / n, h = wd * (0.32 + 0.24 * Math.sin(t * 7 + seed)) * (1 - t * 0.55), o = Math.sin(t * 5 + seed * 2) * wd * 0.16; row.push([Math.max(0.15, u + o - h), Math.min(f.len - 0.15, u + o + h), y0 + (y1 - y0) * t]); }
  f.at('base', (b) => { for (let i = 0; i < n; i++) { const A = row[i], B = row[i + 1]; b.quad([A[0], A[2], 0.05], [A[1], A[2], 0.05], [B[1], B[2], 0.05], [B[0], B[2], 0.05], { ...O, u0: A[0] / 2.2, v0: A[2] / 2.2 }); } const T = row[n], s = b.vert([T[0], T[2], 0.05], [0, 0, 1], T[0] / 2.2, T[2] / 2.2, O); b.vert([T[1], T[2], 0.05], [0, 0, 1], T[1] / 2.2, T[2] / 2.2, O); b.vert([(T[0] + T[1]) / 2, T[2] + 0.9, 0.05], [0, 0, 1], u / 2.2, (T[2] + 0.9) / 2.2, O); b.tri(s, s + 1, s + 2); });
  f.at('near', (b) => { for (let i = 0; i < n; i++) { const e = i % 2, A = row[i], x = A[e] + (e ? -0.12 : 0.12), R = 0.45 + q() * 0.3; b.blob(x, A[2] + 0.5 + q() * 0.9, 0.02, R, R * 1.15, 0.26, { ...O, m: 1.4, seg: 6, rings: 3 }); } });
}
/** Rain pipe down a wall. */
export function pipe(w, r, side, u, y1, c = 0xb9b2a6) { face(w, r, side).at('near', (b) => { b.box(u, 0.15, 0.11, 0.15, y1 - 0.35, 0.15, { c, t: 'plain', no: 'ntb' }); b.box(u, y1 - 0.5, 0.15, 0.42, 0.36, 0.3, { c, t: 'plain', no: 'n' }); for (let y = 2.4; y < y1 - 1; y += 6.4) b.box(u, y, 0.1, 0.26, 0.1, 0.2, { c, no: 'nb' }); }); }
/** Iron ladder on a wall. */
export function wallLadder(w, r, side, u, y0, y1) { face(w, r, side).at('near', (b) => { for (const s of [-1, 1]) b.box(u + s * 0.27, y0, 0.2, 0.07, y1 - y0, 0.07, { c: IRON, no: 'tb' }); for (let y = y0 + 0.2; y < y1; y += 0.5) b.box(u, y, 0.2, 0.5, 0.07, 0.07, { c: IRON, no: 'ewnb' }); for (const y of [y0 + 0.4, y1 - 0.4]) for (const s of [-1, 1]) b.box(u + s * 0.27, y, 0.09, 0.07, 0.07, 0.18, { c: IRON, no: 'ns' }); }); }
/** Little house on the roof with the stairs inside; its door looks to the front (z +). */
export function roofHut(f, x, z, y, o = {}) {
  const W = 2.5, D = 3, H = 2.5, c = o.c || 0xe9dcc0; f.at('base', (b) => { b.box(x, y, z, W, H, D, { c, t: o.t || 'plaster', no: 'tb', ao0: 0.72 }); b.box(x, y + H, z + 0.1, W + 0.4, 0.2, D + 0.6, { c: o.roof || 0xc4583a, t: 'plain' }); b.quad([x - 0.76, y + 0.02, z + D / 2 + 0.02], [x + 0.76, y + 0.02, z + D / 2 + 0.02], [x + 0.76, y + 2.36, z + D / 2 + 0.02], [x - 0.76, y + 2.36, z + D / 2 + 0.02], { t: 'door_yard', c, uv: [0.14, 0, 0.62, 0.785] }); });
  f.solid(x - W / 2, y, z - D / 2, x + W / 2, y + H + 0.2, z + D / 2);
}
/** Glass roof light: a low box with a sloping window. */
export function skylight(f, x, z, y, o = {}) {
  const W = o.w || 2.2, D = o.d || 1.6, a = 0.35, e = 0.85; f.at('base', (b) => { const M = { c: 0xe6e0d4, t: 'plain', ao0: 0.7 }, l = x - W / 2, R = x + W / 2, s = z + D / 2, n = z - D / 2; b.quad([l, y, s], [R, y, s], [R, y + a, s], [l, y + a, s], M); b.quad([R, y, n], [l, y, n], [l, y + e, n], [R, y + e, n], M); b.quad([R, y, s], [R, y, n], [R, y + e, n], [R, y + a, s], M); b.quad([l, y, n], [l, y, s], [l, y + a, s], [l, y + e, n], M); b.quad([l, y + a, s], [R, y + a, s], [R, y + e, n], [l, y + e, n], { t: 'win_loft', uv: [0.14, 0.23, 0.86, 0.81], vary: 1 }); });
  f.solid(x - W / 2, y, z - D / 2, x + W / 2, y + a + 0.2, z + D / 2);
}
/** Wooden sun deck lying on a roof, with two long flower boxes. */
export function roofDeck(f, x, z, y, W, D, seed = 1) {
  f.at('base', (b) => b.box(x, y, z, W, 0.1, D, { c: 0xc48a58, t: 'wood', no: 'b' }));
  f.at('near', (b) => { const q = L.rng(seed); for (const s of [-1, 1]) { const X = x + s * (W / 2 - 0.3); b.box(X, y + 0.1, z, 0.5, 0.45, D - 0.4, { c: 0x9a5f3c, t: 'wood', no: 'b', ao0: 0.7 }); b.blob(X, y + 0.5, z, 0.36, 0.42, D / 2 - 0.25, { c: 0x5d9e4c, t: 'leaf', m: 1.2, seg: 8, rings: 2, half: true, ao0: 0.7 }); for (let i = 0; i < 7; i++) b.box(X + (q() - 0.5) * 0.4, y + 0.72 + q() * 0.12, z + (i / 6 - 0.5) * (D - 1.2), 0.15, 0.13, 0.15, { c: FLOWERS[(seed + i) % 5], no: 'b' }); } });
}
