// The house itself: floor, walls with open windows, ribs, roof, and the little island outside.
import { HW, HD, EAVE, RIBS, PROFILE, roofY, SKY, OPENINGS, outlineOf, light, occ, TABLE } from './plan.js';
import { WOOD, DARK, LIGHT, BARK, LEAF, LEAF2, LEAF3, CORAL, OCHRE, TEAL, CREAM, ROPE, log, rope, wrap, limb, smooth, vine, mix, nailUp, swapUV, lantern, leaf } from './parts.js';
import { LAMPS } from './plan.js';

const T = 0.35;                                  // wall thickness (looks), solids are 0.8 thick outwards
// where feet walk: paler, worn boards
const PATHS = [[0, 27, 0, -25], [0, 12, 12, 17], [0, 4, -6, 1], [0, 14, -17, 14], [0, -18, -14, -20], [12, 12, 17, 4]];
function worn(x, v) { let k = 0; for (const [a, b, c, d] of PATHS) { const l = (c - a) ** 2 + (d - b) ** 2, t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (v - b) * (d - b)) / l)), q = Math.hypot(x - a - (c - a) * t, v - b - (d - b) * t); k = Math.max(k, 1 - q / 2.3); } return k; }

/** Set one vertex to baked light (the same trick as the bake pass, for surfaces that split themselves where light changes). */
export function bake(b, from = 0, to = b.vertexCount, off = [0, 0, 0]) {
  const keepTile = new Set(b.keepTiles || []);
  for (let i = from; i < to; i++) {
    const f = i * 4, p = i * 3; if (b.fx[f + 1] > 0) continue;                                  // already self-lit (lamps) or done
    const x = b.pos[p] + off[0], y = b.pos[p + 1], v = b.pos[p + 2] + off[2], E = light(x, y, v, b.nor[p], b.nor[p + 1], b.nor[p + 2]), ao = 0.3 + 0.7 * (b.col[f + 3] / 255);
    if (keepTile.has(b.fx[f])) { b.col[f + 3] = Math.round(255 * Math.max(0, Math.min(1, ((E[0] + E[1] + E[2]) / 3 * ao - 0.2) * 1.15))); continue; }
    for (let k = 0; k < 3; k++) { const lin = Math.pow(b.col[f + k] / 255, 2.2) * E[k] * ao / 1.15; b.col[f + k] = Math.max(0, Math.min(255, Math.round(255 * Math.pow(lin, 1 / 2.2)))); }
    b.fx[f + 1] = 255; b.col[f + 3] = 255;
  }
}

export function floor(b) {
  const lum = new Map(), at = (x, v) => { const k = Math.round(x * 100) * 10000 + Math.round(v * 100); let q = lum.get(k); if (q === undefined) { const E = light(x, 0, v, 0, 1, 0); q = (E[0] + E[1] + E[2]) / 3; lum.set(k, q); } return q; };
  const cell = (x, v, s) => {
    const c = [at(x, v), at(x + s, v), at(x + s, v + s), at(x, v + s), at(x + s / 2, v + s / 2)], hi = Math.max(...c), lo = Math.min(...c);
    if (s > 0.26 && (hi - lo > (s > 1.5 ? 0.12 : s > 0.6 ? 0.2 : 0.42) || (s > 1.5 && Math.abs(worn(x + 1, v + 1) - 0.5) < 0.45))) { const h = s / 2; cell(x, v, h); cell(x + h, v, h); cell(x, v + h, h); cell(x + h, v + h, h); return; }
    const col = (X, V) => mix(0x93633c, 0xcf9f68, Math.max(0, worn(X, V)) * 0.75 + 0.1), n = [0, 1, 0], m = 2.2;
    const V = (X, Q) => b.vert([X, 0, Q], n, -Q / m, X / m, { t: 'wood', c: col(X, Q) });      // boards run north-south
    const i = V(x, v + s); V(x + s, v + s); V(x + s, v); V(x, v); b.tri(i, i + 1, i + 2).tri(i, i + 2, i + 3);
  };
  for (let x = -HW; x < HW; x += 2) for (let v = -HD; v < HD; v += 2) cell(x, v, 2);
}

const cross2 = (P, c, dx, dy) => { let best = 1e9; for (let i = 0; i < P.length; i++) { const a = P[i], q = P[(i + 1) % P.length], ex = q[0] - a[0], ey = q[1] - a[1], D = dx * ey - dy * ex; if (Math.abs(D) < 1e-9) continue; const t = ((a[0] - c[0]) * ey - (a[1] - c[1]) * ex) / D, s = ((a[0] - c[0]) * dy - (a[1] - c[1]) * dx) / D; if (t > 1e-6 && s > -1e-6 && s < 1 + 1e-6) best = Math.min(best, t); } return best; };
/** Wall piece (convex polygon [[u,y]]) with an optional hole. place(u, y, depth) → [x, y, v]; inward normal n. */
function panel(b, poly, hole, put, n, o, rings = 3) {
  const m = o.m || 2, vert = (u, y, c) => b.vert(put(u, y), n, o.up ? y / m : u / m, o.up ? u / m : y / m, { t: o.t, c: c || (typeof o.c === 'function' ? o.c(u, y) : o.c), ao: o.ao });
  const f = o.flip ? (i, j, k) => b.tri(i, k, j) : (i, j, k) => b.tri(i, j, k);
  if (!hole) { const us = poly.map((p) => p[0]), ys = poly.map((p) => p[1]), u0 = Math.min(...us), u1 = Math.max(...us), y0 = Math.min(...ys), y1 = Math.max(...ys), nu = Math.max(1, Math.round((u1 - u0) / 1.6)), ny = Math.max(1, Math.round((y1 - y0) / 1.5)), st = b.vertexCount; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nu; i++) vert(u0 + ((u1 - u0) * i) / nu, y0 + ((y1 - y0) * j) / ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nu; i++) { const a = st + j * (nu + 1) + i; f(a, a + 1, a + nu + 2); f(a, a + nu + 2, a + nu + 1); } return; }
  const c = [hole.reduce((s, p) => s + p[0], 0) / hole.length, (Math.min(...hole.map((p) => p[1])) + Math.max(...hole.map((p) => p[1]))) / 2];
  const ang = [...hole, ...poly].map(([u, y]) => Math.atan2(y - c[1], u - c[0])).sort((a, q) => a - q).filter((a, i, A) => !i || a - A[i - 1] > 1e-4);
  const st = b.vertexCount, N = ang.length;
  for (const a of [...ang, ang[0]]) { const dx = Math.cos(a), dy = Math.sin(a), t0 = cross2(hole, c, dx, dy), t1 = cross2(poly, c, dx, dy); for (let k = 0; k <= rings; k++) { const t = t0 + (t1 - t0) * (k / rings); vert(c[0] + dx * t, c[1] + dy * t); } }
  const R = rings + 1; for (let i = 0; i < N; i++) for (let k = 0; k < rings; k++) { const p = st + i * R + k, q = p + R; f(p, p + 1, q + 1); f(p, q + 1, q); }
}

const SIDE = {     // put(u, y, out) with out = metres outwards; orientation flag for triangle winding seen from inside
  w: { put: (u, y, d) => [-HW - d, y, u], n: [1, 0, 0], flip: true }, e: { put: (u, y, d) => [HW + d, y, u], n: [-1, 0, 0], flip: false },
  n: { put: (u, y, d) => [u, y, -HD - d], n: [0, 0, 1], flip: false }, s: { put: (u, y, d) => [u, y, HD + d], n: [0, 0, -1], flip: true },
};
const NOFILL = new Set(['n0']);
export function walls(I, O, solid) {
  const bay = (side, u0, u1, idx) => {
    const S = SIDE[side], o = OPENINGS.find((q) => q.side === side && q.u > u0 && q.u < u1 && (q.cy < 7)), H = o && outlineOf(o), P = [[u0, 0], [u1, 0], [u1, EAVE], [u0, EAVE]];
    const woven = idx % 2 === 1, c = woven ? (u, y) => mix(0xc29a62, 0xa87a48, y < 1.3 ? 0.6 : 0) : (u, y) => mix(0xb07a48, 0x8c5d38, y < 1.4 ? 0.7 : 0);
    panel(I, P, H, (u, y) => S.put(u, y, 0), S.n, { t: woven ? 'thatch' : 'wood', up: !woven, m: woven ? 1.6 : 2, c, flip: S.flip });
    panel(O, P, H, (u, y) => S.put(u, y, T), S.n.map((q) => -q), { t: 'wood', up: true, c: 0xa87548, flip: !S.flip, ao: 0.95 }, 1);
    if (o) frame(I, O, o, S);
    solidWall(side, u0, u1, 0, EAVE, o, solid);
    // round palisade logs with a rail along the foot of the wall
    const low = (u) => o && o.kind === 'arch' && o.sill < 1.2 && Math.abs(u - o.u) < o.w / 2 + 0.22;
    if (side === 'n' && u0 === -8) return;
    const r = 0.2; let run = null; const rail = (a, q) => { if (q - a > 0.5) log(I, S.put(a, 1.02, -0.16), S.put(q, 1.02, -0.16), 0.13, { seg: 6, c: 0xa9794b, t: 'wood', noBottom: true }); };
    for (let u = u0 + 0.55; u < u1 - 0.4; u += 0.42) {
      const lo = low(u), top = lo ? o.sill - 0.06 : 0.98; if (!lo && run === null) run = u - 0.3; if (lo && run !== null) { rail(run, u - 0.25); run = null; }
      const p = S.put(u, 0, -0.03), tint = mix(0x8a5c38, 0xb98450, ((u * 7.3) % 1 + 1) % 1), a = side === 'w' ? -Math.PI / 2 : side === 'e' ? Math.PI / 2 : side === 'n' ? -Math.PI : 0;
      swapUV(I, () => I.lathe(p[0], 0, p[2], [[r, 0], [r, top]], { seg: 4, arc: [a, a + Math.PI], t: 'wood', c: tint, ao0: 0.55, m: 1.3 }));
    }
    if (run !== null) rail(run, u1 - 0.4);
  };
  for (const side of ['w', 'e']) for (let i = 0; i < 7; i++) bay(side, RIBS[i], RIBS[i + 1], i);
  for (const side of ['n', 's']) [[-22, -8], [-8, 8], [8, 22]].forEach(([a, q], i) => bay(side, a, q, i * 2));
  // gables above the end walls
  for (const side of ['n', 's']) {
    const S = SIDE[side], P = [...PROFILE.map(([x, y]) => [x, y + 0.05]), ...PROFILE.slice(0, 4).reverse().map(([x, y]) => [-x, y + 0.05])], o = OPENINGS.find((q) => q.side === side && q.cy > 7), H = outlineOf(o);
    panel(I, P, H, (u, y) => S.put(u, y, 0), S.n, { t: 'wood', up: false, c: 0xb98552, flip: S.flip }, 4); panel(O, P, H, (u, y) => S.put(u, y, T), S.n.map((q) => -q), { t: 'wood', c: 0xb07c4c, flip: !S.flip }, 1);
    frame(I, O, o, S); log(I, S.put(-HW, EAVE, -0.12), S.put(HW, EAVE, -0.12), 0.26, { ends: false, seg: 7 }); log(O, S.put(-HW - 0.8, EAVE, T), S.put(HW + 0.8, EAVE, T), 0.3, { seg: 7 });
    solidWall(side, -13, 13, EAVE, 13.2, o, solid); solid(...box(side, -19.4, -13, EAVE, 10.5)); solid(...box(side, 13, 19.4, EAVE, 10.5)); solid(...box(side, -8, 8, 13.2, 15));
  }
}
const box = (side, u0, u1, y0, y1) => (side === 'w' ? [-HW - 0.8, y0, u0, -HW, y1, u1] : side === 'e' ? [HW, y0, u0, HW + 0.8, y1, u1] : side === 'n' ? [u0, y0, -HD - 0.8, u1, y1, -HD] : [u0, y0, HD, u1, y1, HD + 0.8]).concat('shell');
function solidWall(side, u0, u1, y0, y1, o, solid) {
  if (!o) return solid(...box(side, u0, u1, y0, y1));
  const hw = o.kind === 'round' ? o.r : o.w / 2, lo = o.kind === 'round' ? o.cy - o.r : o.sill, hi = o.kind === 'round' ? o.cy + o.r : o.top;
  solid(...box(side, u0, o.u - hw, y0, y1)); solid(...box(side, o.u + hw, u1, y0, y1)); solid(...box(side, o.u - hw, o.u + hw, y0, lo)); solid(...box(side, o.u - hw, o.u + hw, hi, y1));
  const c = hw * 0.3;                               // round corners: small blocks
  for (const s of [-1, 1]) { const a = o.u + s * hw, q = o.u + s * (hw - c); solid(...box(side, Math.min(a, q), Math.max(a, q), hi - c * 1.15, hi)); if (o.kind === 'round') solid(...box(side, Math.min(a, q), Math.max(a, q), lo, lo + c * 1.15)); }
}
/** Chunky window surround: bent-wood hoop inside and out, reveal, a sill you can hold, rope lashings. */
function frame(I, O, o, S) {
  const P = outlineOf(o), n = P.length, cu = P.reduce((s, p) => s + p[0], 0) / n, cy = o.cy;
  const hoop = (b, d, r, c) => b.tube((S.flip ? P : P.slice().reverse()).map(([u, y]) => S.put(u, y, d)), r, { closed: true, seg: 6, t: 'wood', c });
  hoop(I, -0.08, 0.17, 0xc99259); hoop(O, T + 0.04, 0.16, 0x8c5d38);
  for (let i = 0; i < n; i++) { const a = P[i], q = P[(i + 1) % n], nn = [cu - (a[0] + q[0]) / 2, cy - (a[1] + q[1]) / 2], N = S.put(nn[0], nn[1], 0), z = S.put(0, 0, 0), l = Math.hypot(nn[0], nn[1]), nv = [(N[0] - z[0]) / l, (N[1] - z[1]) / l, (N[2] - z[2]) / l];
    const A = S.put(a[0], a[1], 0), B = S.put(q[0], q[1], 0), C = S.put(q[0], q[1], T), D = S.put(a[0], a[1], T), k = { t: 'wood', c: 0xa5713f }, i0 = I.vert(A, nv, 0, 0, k); I.vert(B, nv, 0.4, 0, k); I.vert(C, nv, 0.4, 0.2, k); I.vert(D, nv, 0, 0.2, k); if (S.flip) I.tri(i0, i0 + 1, i0 + 2).tri(i0, i0 + 2, i0 + 3); else I.tri(i0, i0 + 2, i0 + 1).tri(i0, i0 + 3, i0 + 2); }
  if (o.kind === 'arch') {
    const a = S.put(o.u - o.w / 2 - 0.3, o.sill, 0), q = S.put(o.u + o.w / 2 + 0.3, o.sill, 0), w = Math.abs(S.n[0]) > 0.5;       // deep plank sill
    I.box((a[0] + q[0]) / 2 - (w ? Math.sign(a[0]) * 0.02 : 0), o.sill - 0.12, (a[2] + q[2]) / 2 - (w ? 0 : Math.sign(a[2]) * 0.02), w ? 0.62 : o.w + 0.6, 0.13, w ? o.w + 0.6 : 0.62, { t: 'wood', c: 0xd0a06a, bevel: 0.04 });
  }
}

export function ribs(I, solid) {
  RIBS.forEach((v, i) => {
    const end = i === 0 || i === 7, V = end ? Math.sign(v) * (HD - 0.25) : v, r = end ? 0.3 : 0.38;
    for (const s of [-1, 1]) {
      const X = s * (HW - 0.28); limb(I, [[X, -0.05, V], [X, 2.4, V], [X - s * 0.02, 4.8, V], [X - s * 0.05, EAVE, V]], (t) => r * (1.15 - 0.15 * Math.min(1, t * 3)), { seg: 8, c: 0x8a6240 });
      solid(X - 0.36, 0, V - 0.36, X + 0.36, EAVE, V + 0.36);
      wrap(I, [X, 1.35, V], [0, 1, 0], r * 1.02, 0.3); wrap(I, [X - s * 0.03, EAVE - 0.5, V], [0, 1, 0], r * 1.0, 0.45);
      if (!end) { limb(I, smooth([[X - s * 0.1, 4.6, V], [X - s * 1.5, 6.8, V], [X - s * 3.4, 10.2, V]], 3), 0.16, { seg: 6, c: 0x9a7048 }); }        // curved brace
      // stone foot
      I.box(X, 0, V, 1.0, 0.26, 1.0, { t: 'stone', c: 0xcfc3a8, bevel: 0.07, no: 'b' });
    }
    if (end) { const P = []; for (const x of [21.4, 19, 14.8, 8, 0, -8, -14.8, -19, -21.4]) P.push([x, roofY(x) - 0.3, V]); limb(I, smooth(P, 2), 0.28, { seg: 6, c: 0x8a6240 }); return; }
    const P = []; for (const x of [21.9, 19.2, 14.8, 8, 0, -8, -14.8, -19.2, -21.9]) P.push([x, roofY(x) - 0.38, V]); limb(I, smooth(P, 3), (t) => 0.34 + 0.1 * Math.abs(t - 0.5), { seg: 8, c: 0x8a6240 });
    for (const x of [-14.8, 14.8]) wrap(I, [x - 0.18, roofY(x - 0.2) - 0.36, V], [1, x < 0 ? 0.35 : -0.35, 0], 0.38, 0.36);
    for (let x = -20; x < 20; x += 4) solid(x, Math.min(roofY(x), roofY(x + 4)) - 0.75, V - 0.35, x + 4, Math.max(roofY(x), roofY(x + 4)) - 0.1, V + 0.35);
  });
  // long poles from rib to rib
  for (const x of [19.2, 14.8, 8]) for (const s of [-1, 1]) log(I, [s * x, roofY(x) - 0.12, -HD], [s * x, roofY(x) - 0.12, HD], 0.17, { ends: false, seg: 6, c: 0x7d5837 });
  for (const s of [-1, 1]) { log(I, [0, 14.72, s * 4], [0, 14.72, s * HD], 0.24, { ends: false, seg: 6, c: 0x7d5837 }); log(I, [s * (HW - 0.12), EAVE, -HD], [s * (HW - 0.12), EAVE, HD], 0.24, { ends: false, seg: 7 }); }
}

export function roof(I, O, solid) {
  const half = [...PROFILE];
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const [xa, ya] = half[i], [xb, yb] = half[i + 1];
    for (let j = 0; j < 7; j++) for (let k = 0; k < 4; k++) {
      const v0 = RIBS[j] + k * 2, v1 = v0 + 2, hole = i === 3 && j === 3;
      const q = hole ? [[xa, 4 ], ] : [[xa, xb]], seg = hole ? [[xa, 4]] : xa - xb > 5 ? [[xa, (xa + xb) / 2], [(xa + xb) / 2, xb]] : q;
      for (const [p0, p1] of seg) { const y0 = roofY(p0), y1 = roofY(p1), c = mix(0xc29258, 0xa97843, ((k + j + i) % 3) / 2), o = { t: 'wood', c, m: 2 };
        if (s > 0) I.quad([p0, y0, v0], [p0, y0, v1], [p1, y1, v1], [p1, y1, v0], o); else I.quad([-p0, y0, v1], [-p0, y0, v0], [-p1, y1, v0], [-p1, y1, v1], o); }
    }
    // thatch outside: shaggy courses, each with a lip over the one below
    const ext = i === 0 ? 1.12 : 1, X0 = i === 0 ? xb + (xa - xb) * 1.9 : xa, Y0 = i === 0 ? yb + (ya - yb) * 1.9 : ya; void ext;
    const courses = 2; for (let c = 0; c < courses; c++) {
      const t0 = c / courses, t1 = (c + 1) / courses, x0 = X0 + (xb - X0) * t0, y0 = Y0 + (yb - Y0) * t0, x1 = X0 + (xb - X0) * t1, y1 = Y0 + (yb - Y0) * t1, col = (c + i) % 2 ? 0xd8b36a : 0xc9a159, lip = 0.95, thin = 0.55;
      const parts = i === 3 && c === 1 ? [[-HD - 1.2, -3.6], [3.6, HD + 1.2]] : [[-HD - 1.2, HD + 1.2]];
      for (const [va, vb] of parts) { const o = { t: 'thatch', c: col, m: 2.6 }, l = { ...o, c: mix(col, 0x7a5a2c, 0.45) };
        const p = (x, y, v) => [s * x, y, v];
        if (s > 0) { O.quad(p(x0, y0 + lip, vb), p(x0, y0 + lip, va), p(x1, y1 + thin, va), p(x1, y1 + thin, vb), o); O.quad(p(x0 - 0.06, y0 + 0.25, vb), p(x0 - 0.06, y0 + 0.25, va), p(x0, y0 + lip, va), p(x0, y0 + lip, vb), l); }
        else { O.quad(p(x0, y0 + lip, va), p(x0, y0 + lip, vb), p(x1, y1 + thin, vb), p(x1, y1 + thin, va), o); O.quad(p(x0 - 0.06, y0 + 0.25, va), p(x0 - 0.06, y0 + 0.25, vb), p(x0, y0 + lip, vb), p(x0, y0 + lip, va), l); }
        for (const e of [va, vb]) { const N = e > 0 ? 1 : -1, A = p(x0, y0 - 0.02, e), B = p(x1, y1 - 0.02, e), C = p(x1, y1 + thin, e), D = p(x0, y0 + lip, e); if (N * s > 0) O.quad(B, A, D, C, l); else O.quad(A, B, C, D, l); }
      }
    }
    // eave underside
    if (i === 0) { const yE = yb + (ya - yb) * 1.9, o = { t: 'thatch', c: 0x8d6c3a }; if (s > 0) O.quad([X0, yE + 0.25, -HD - 1.2], [X0, yE + 0.25, HD + 1.2], [xa + 0.3, ya, HD + 1.2], [xa + 0.3, ya, -HD - 1.2], o); else O.quad([-X0, yE + 0.25, HD + 1.2], [-X0, yE + 0.25, -HD - 1.2], [-xa - 0.3, ya, -HD - 1.2], [-xa - 0.3, ya, HD + 1.2], o); }
    // stepped solids that follow the slope
    const n = i === 3 ? 2 : 3; for (let k = 0; k < n; k++) { const a = xa + ((xb - xa) * k) / n, q = xa + ((xb - xa) * (k + 1)) / n, y = roofY(a), top = roofY(q) + 0.9, L = Math.min(s * a, s * q), R = Math.max(s * a, s * q); if (i === 3 && k === 1) { solid(L, y, -HD - 1.2, R, top, SKY.v0 - 0.2, 'shell'); solid(L, y, SKY.v1 + 0.2, R, top, HD + 1.2, 'shell'); } else solid(L, y, -HD - 1.2, R, top, HD + 1.2, 'shell'); }
  }
  for (const s of [-1, 1]) log(O, [0, 15.75, s * 3.7], [0, 15.75, s * (HD + 1.6)], 0.34, { t: 'thatch', c: 0xb98d4c, seg: 7 });
  // skylight: timber kerb and two cross poles with creepers
  const y = 14.72, K = { t: 'wood', c: 0xb98552, bevel: 0.05 };
  for (const s of [-1, 1]) { I.box(s * 4.05, 14.0, 0, 0.3, 1.5, 7.4, K); I.box(0, 14.25, s * 3.6, 8.2, 1.35, 0.35, K); log(I, [s * 1.35, y + 0.2, -3.6], [s * 1.35, y + 0.2, 3.6], 0.12, { seg: 6, ends: false }); }
  log(I, [-4, y + 0.1, 0], [4, y + 0.1, 0], 0.12, { seg: 6, ends: false });
}

export function outside(G, w, r, solid) {
  // the islet: lawn, sand, shallow water
  const R = (a, k) => { const c = Math.cos(a), s = Math.sin(a), q = 1 / Math.pow(Math.pow(Math.abs(c) / 44, 2.6) + Math.pow(Math.abs(s) / 50, 2.6), 1 / 2.6); return q + k + Math.sin(a * 3 + 1) * 1.6 + Math.sin(a * 5) * 1.1; };
  const N = 48, ring = (k, y, o, kk) => { const st = G.vertexCount; for (let i = 0; i <= N; i++) { const a = (i / N) * 6.2832, q = R(a, k); G.vert([Math.cos(a) * q, y, -Math.sin(a) * q], [0, 1, 0], (Math.cos(a) * q) / kk, (Math.sin(a) * q) / kk, o); } return st; }, join = (a, b) => { for (let i = 0; i < N; i++) G.tri(a + i, b + i, b + i + 1).tri(a + i, b + i + 1, a + i + 1); };
  const g = { t: 'grass', c: 0x86b457 }, inner = (() => { const st = G.vertexCount; for (let i = 0; i <= N; i++) { const a = (i / N) * 6.2832, q = R(a, -22) ; G.vert([Math.cos(a) * q * 0.6, -0.06, -Math.sin(a) * q * 0.6], [0, 1, 0], Math.cos(a) * q * 0.1, Math.sin(a) * q * 0.1, { ...g, ao: 0.4 }); } return st; })();
  join(inner, ring(-14, -0.06, { ...g, c: 0x6f9f4a, ao: 0.82 }, 6)); join(ring(-14, -0.06, { ...g, c: 0x6f9f4a, ao: 0.82 }, 6), ring(0, -0.12, g, 6)); join(ring(0, -0.1, { t: 'sand', c: 0xe6cf9b }, 8), ring(3.5, -0.9, { t: 'sand', c: 0xefdcae }, 8)); join(ring(3.5, -0.9, { t: 'sand', c: 0xefdcae }, 8), ring(8, -2.15, { t: 'sand', c: 0xd9c58e }, 8));
  solid(-36, -3, -42, 36, -0.06, 42, 'shell'); solid(-42, -3, -30, 42, -0.1, 30, 'shell');
  if (!w.data.seaCovers) { G.disc(0, -1.82, 0, 56, { t: 'plain', c: 0x53cfd0, seg: 40, r0: 34 }); G.disc(0, -1.88, 0, 66, { t: 'plain', c: 0x33b9cb, seg: 40, r0: 40 }); G.disc(0, -1.94, 0, 190, { t: 'plain', c: 0x1aa8c6, seg: 32, r0: 50 }); }
  const P = w.prefabs, put = (names, x, v, ry, s, o = { solid: true }) => { for (const n of names) if (P.has(n)) { w.put(n, x, -0.08, 900 + v, ry, s, o); return true; } return false; };
  // trees so that every window frames something, with sky between them
  const T1 = [[-33, -25, 'tree_a', 1], [-30, -14, 'palm', 1], [-34, -4, 'tree_b', 1], [-29.5, 4.5, 'palm', 0.9], [-35, 11, 'tree_a', 1.05], [-30, 22, 'palm', 1.05], [-34, 29, 'tree_b', 1], [34, 27, 'tree_a', 1], [30, 19.5, 'palm', 1], [35, 11, 'tree_b', 1.05], [29.5, 6, 'palm', 0.9], [33, -5, 'tree_a', 1], [30, -13, 'palm', 1], [35, -22, 'tree_b', 1], [31, -30, 'palm', 0.95], [-19, 37, 'palm', 1], [-9, 39, 'tree_a', 0.95], [5, 35.5, 'palm', 0.85], [12, 39, 'tree_b', 1], [21, 36, 'palm', 1], [-20, -38, 'tree_b', 1], [-11, -35.5, 'palm', 0.9], [1, -38, 'tree_a', 1], [12, -36, 'palm', 1], [21, -39, 'tree_b', 0.95]];
  for (const [x, v, n, s] of T1) { put([n], x, v, r() * 6.28, s); G.disc(x, -0.045, v, 2.6 * s, { c: 0x57873c, t: 'grass', seg: 12 }); }
  for (let i = 0; i < 44; i++) { const a = (i / 44) * 6.28 + r() * 0.1, e = Math.abs(Math.cos(a)) * 40 > Math.abs(Math.sin(a)) * 40 ? 1 : 0, k = 26 + r() * 7, x = e ? Math.sign(Math.cos(a)) * k : Math.cos(a) * 34, v = e ? Math.sin(a) * 40 : Math.sign(Math.sin(a)) * (k + 6); put([['bush_flower', 'fern', 'banana_plant', 'bush', 'fern'][i % 5]], x, v, r() * 6.28, 0.85 + r() * 0.5, { solid: false }); }
  for (const [x, v, n, s] of [[-40, 20, 'rock_a', 1.2], [39, -14, 'rock_b', 1.2], [-38, -20, 'rock_small', 1.5], [25.5, 33, 'rock_small', 1.4], [38, 24, 'rock_small', 1.5]]) put([n], x, v, r() * 6, s);
  // stone footing round the house and creepers up the corners
  for (const s of [-1, 1]) { G.box(s * (HW + T + 0.18), -0.2, 0, 0.5, 0.55, HD * 2 + 1.4, { t: 'stone', c: 0xcabd9f, bevel: 0.1, no: 'b' }); G.box(0, -0.2, s * (HD + T + 0.18), HW * 2 + 1.0, 0.55, 0.5, { t: 'stone', c: 0xcabd9f, bevel: 0.1, no: 'b' }); for (const q of [-1, 1]) log(G, [s * (HW + 0.35), -0.1, q * (HD + 0.35)], [s * (HW + 0.35), EAVE + 0.5, q * (HD + 0.35)], 0.42, { noBottom: true }); }
}
export { occ, LAMPS, TABLE, DARK, WOOD };
