// The central park: hills, lakes with sandy shores, a waterfall, winding paths, wooden bridges, a pavilion on the water, woods you can climb and swing through.
import { PARK, CURB, rng } from './layout.js';
import * as P from './parkPlan.js';
import { flat, patch, shade, strip, KERB_V, PARK_TOP } from './roads.js';
const WOOD = 0xa87245, WOOD_D = 0x7d4f2b, WOOD_L = 0xc08a55, STONE = 0xd8cbb0, ROCK = 0xb3a48c;
const mix = (a, b, t) => { const f = (s) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t); return (f(16) << 16) | (f(8) << 8) | f(0); };
const wave = (x, z) => Math.sin(x * 0.061 + 1.2) * Math.sin(z * 0.047 + 0.4) + 0.6 * Math.sin(x * 0.023 - z * 0.031);

export function build(w) {
  ground(w); sidewalk(w); paths(w); lakes(w); crossings(w); pavilion(w); fall(w);
}
/** Colour of the lawn: natural greens in soft patches, deeper under trees, dry towards the shores, sand at the water. q = nearest water. */
const deep = (x, z) => { let d = 1e9; for (const t of P.TREES) { const v = Math.hypot(t.x - x, t.z - z); if (v < d) d = v; } return Math.max(0, Math.min(1, (9 - d) / 5)); };
function lawn(x, z, q = P.water(x, z), y = 1e9) {
  let c = mix(0x86ae50, 0xa8c661, Math.max(0, Math.min(1, 0.5 + wave(x, z) * 0.45))); c = mix(c, 0xc6c872, Math.max(0, patch(x * 1.9 + 40, z * 1.7)) * 0.7); c = mix(c, 0x648f48, deep(x, z) * 0.55); c = shade(c, 1 + 0.07 * patch(z * 2.3, x * 2.1));
  c = mix(c, 0xe6d29c, Math.max(0, Math.min(1, 1.25 - q.d / 3.6))); return y < q.y - 0.4 && q.d < 1 ? mix(c, 0x4d9a90, 0.6) : c;
}
/** One triangle of the shore, cut exactly along the line where the sand ends: a smooth edge instead of steps. */
const SAND = 2.5;
function shore(b, T) {
  for (const t of ['sand', 'grass']) {
    const e = (o) => (t === 'sand' ? SAND - o.d - 0.35 * patch(o.p[0] * 6, o.p[2] * 6) : o.d - SAND + 0.35 * patch(o.p[0] * 6, o.p[2] * 6)), out = []; for (let i = 0; i < 3; i++) { const A = T[i], B = T[(i + 1) % 3], x = e(A), y = e(B); if (x >= 0) out.push(A); if (x * y < 0) { const f = x / (x - y), k = (p, q) => p.map((v, j) => v + (q[j] - v) * f); out.push({ p: k(A.p, B.p), n: k(A.n, B.n), c: mix(A.c, B.c, f) }); } }
    if (out.length < 3) continue; const m = t === 'sand' ? 4 : 3, v = out.map((o) => b.vert(o.p, o.n, o.p[0] / m, -o.p[2] / m, { t, c: o.c })); for (let i = 2; i < v.length; i++) b.tri(v[0], v[i - 1], v[i]);
  }
}
function ground(w) {
  const { NX, NZ, GX, GZ, at, Q, fine } = P.GRID, V = new Map(), look = (i, j, h) => {
    const k = j * 1000 + i; if (V.has(k)) return V.get(k); const x = GX(i), z = GZ(j), y = h === undefined ? at(i, j) : h, q = P.water(x, z), e = h === undefined ? 2 : 1, sx = (P.parkY(x + e, z) - P.parkY(x - e, z)) / (2 * e), sz = (P.parkY(x, z + e) - P.parkY(x, z - e)) / (2 * e), l = Math.hypot(sx, 1, sz);
    const o = { p: [x, y, z], n: [-sx / l, 1 / l, -sz / l], c: lawn(x, z, q, y), d: q.d }; V.set(k, o); return o;
  };
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const F = fine(i, j); if (F) { const b = w.base((GX(i) + GX(i + 1)) / 2, (GZ(j) + GZ(j + 1)) / 2), raw = (u, v) => look(i + u / Q, j + v / Q, F[v * (Q + 1) + u]), coarse = (a, c) => a < 0 || c < 0 || a >= NX || c >= NZ || !fine(a, c), W = coarse(i - 1, j), E = coarse(i + 1, j), N = coarse(i, j - 1), S = coarse(i, j + 1),
        // next to a big square the edge takes the big square's colour and light, else the seam shows as a straight line in the lawn
        ease = (o, a, c, f) => ({ ...o, c: mix(a.c, c.c, f), n: a.n.map((k, m) => k + (c.n[m] - k) * f) }), g = (u, v) => { const o = raw(u, v); if (v % Q && ((u === 0 && W) || (u === Q && E))) return ease(o, raw(u, 0), raw(u, Q), v / Q); if (u % Q && ((v === 0 && N) || (v === Q && S))) return ease(o, raw(0, v), raw(Q, v), u / Q); return o; }; for (let v = 0; v < Q; v++) for (let u = 0; u < Q; u++) { const q = [g(u, v + 1), g(u + 1, v + 1), g(u + 1, v), g(u, v)]; shore(b, [q[0], q[1], q[2]]); shore(b, [q[0], q[2], q[3]]); } continue; }
    const q = [look(i, j + 1), look(i + 1, j + 1), look(i + 1, j), look(i, j)], b = w.base((GX(i) + GX(i + 1)) / 2, (GZ(j) + GZ(j + 1)) / 2), t = q.every((o) => o.d < 2.4) ? 'sand' : 'grass', m = t === 'sand' ? 4 : 3, v = q.map((o) => b.vert(o.p, o.n, o.p[0] / m, -o.p[2] / m, { t, c: o.c })); b.tri(v[0], v[1], v[2]).tri(v[0], v[2], v[3]);      // diagonal from (i, j+1) to (i+1, j), like parkY
  }
}
/** Pavement all round the park, inside the kerb. */
function sidewalk(w) {
  const y = PARK_TOP, o = { t: 'sidewalk', c: 0xe6ddcb, f: (x, z) => shade(0xe6ddcb, 1 + 0.05 * patch(x, z)) }, X = 149.68, Z = 189.68, k = 3.6; const A = [], B = []; for (const [x, z, x1, z1] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) for (let i = 0; i < 5; i++) { const t = i / 5, a = x + (x1 - x) * t, c = z + (z1 - z) * t; A.push([a * 150, c * 190]); B.push([a * X, c * Z]); }
  strip((x, z) => w.base(x, z), A, B, y, KERB_V.top, { t: 'curb', c: 0xdcd4c6 });
  for (const s of [-1, 1]) { for (let z = -Z; z < Z - 0.1; z += Z / 5) { const b = w.base(s * X, z + 9), a = [s * X, s * (X - k)].sort((p, q) => p - q); flat(b, [a[0], y, z], [a[1], y, z], [a[1], y, z + Z / 5], [a[0], y, z + Z / 5], o); } for (let i = 0; i < 6; i++) { const L = 2 * (X - k), x0 = -X + k + (L * i) / 6, x1 = x0 + L / 6, a = [s * Z, s * (Z - k)].sort((p, q) => p - q); flat(w.base(x0 + 5, s * Z), [x0, y, a[0]], [x1, y, a[0]], [x1, y, a[1]], [x0, y, a[1]], o); } }
}
/** Ribbon that follows the ground: earth or paving in the middle, an edge where the lawn grows over it (stones along the paved ones); side points close enough to hug the hills. */
function paths(w) {
  P.PATHS.forEach((p, id) => {
    const o = p.kind === 'stone' ? { t: 'cobble', c: 0xe8d8b8 } : { t: 'dirt', c: 0xe2c394 }, n = p.pts.length, lift = (p.kind === 'stone' ? 0.1 : 0.05) + (id % 5) * 0.008, IX = 146.1, IZ = 186.1, others = P.PATHS.filter((k) => k !== p), e = 0.3 / p.half, X = [-1 - e, -1 + e, -0.3, 0.3, 1 - e, 1 + e], S = 5, base = o.c, eb = p.kind === 'stone' ? [0.012, 0.488] : [0.512, 0.99], rows = [] , O = { ...o, f: (x, z) => shade(base, 1 + 0.08 * patch(x * 2, z * 2)) }; let u = 0;
    for (let i = 0; i < n; i++) { const a = p.pts[Math.max(0, i - 1)], b = p.pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, row = []; for (let s = 0; s <= S; s++) { const h = X[s] * p.half * (1 + (p.kind === 'dirt' ? 0.12 * Math.sin(i * 0.9 + id) : 0)), x = Math.max(-IX, Math.min(IX, p.pts[i][0] + nx * h)), z = Math.max(-IZ, Math.min(IZ, p.pts[i][1] + nz * h)); row.push([x, P.parkY(x, z) + lift, z]); } rows.push([row, nx, nz]); }
    // the middle; it stops at the pavement round the park. The grass edge goes in short steps and leaves out every place where another path joins.
    const out = (q) => Math.abs(q[0]) > IX - 0.02 || Math.abs(q[1]) > IZ - 0.02, joined = (x, z) => { for (const k of others) for (let i = 0; i + 1 < k.pts.length; i++) { const a = k.pts[i], b = k.pts[i + 1]; if (Math.abs(a[0] - x) > 6 || Math.abs(a[1] - z) > 6) continue; const ex = b[0] - a[0], ez = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez || 1))); if (Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t) < k.half - 0.02) return true; } return false; };
    for (let i = 0; i + 1 < n; i++) {
      if (out(p.pts[i]) && out(p.pts[i + 1])) continue; const b = w.base(p.pts[i][0], p.pts[i][1]), l = Math.hypot(p.pts[i + 1][0] - p.pts[i][0], p.pts[i + 1][1] - p.pts[i][1]) / 3; for (let s = 1; s < S - 1; s++) flat(b, rows[i][0][s], rows[i + 1][0][s], rows[i + 1][0][s + 1], rows[i][0][s + 1], O);
      for (const [a, z] of [[0, 1], [5, 4]]) for (let q = 0; q < 4; q++) {
        const f0 = q / 4, f1 = (q + 1) / 4, on = (c, f, up) => { const A = rows[i][0][c], B = rows[i + 1][0][c], x = A[0] + (B[0] - A[0]) * f, z = A[2] + (B[2] - A[2]) * f; return [x, up === null ? A[1] + (B[1] - A[1]) * f : P.parkY(x, z) + up, z]; }, A = on(a, f0, 0.03), B = on(a, f1, 0.03); if (Math.abs(A[0]) >= IX || Math.abs(B[0]) >= IX || Math.abs(A[2]) >= IZ || Math.abs(B[2]) >= IZ || joined(A[0], A[2]) || joined(B[0], B[2])) continue;
        const v = [[A, u + l * f0, eb[1]], [B, u + l * f1, eb[1]], [on(z, f1, null), u + l * f1, eb[0]], [on(z, f0, null), u + l * f0, eb[0]]].map(([q, U, V]) => b.vert(q, [0, 1, 0], U, V, { t: 'grassedge', c: lawn(q[0], q[2]) })); if (a) b.tri(v[0], v[1], v[2]).tri(v[0], v[2], v[3]); else b.tri(v[0], v[2], v[1]).tri(v[0], v[3], v[2]);
      } u = (u + l) % 1;
    }
  });
}
function lakes(w) {
  const r = rng(12); for (const l of P.LAKES) {
    // shore: pebbles, reeds, lilies, a few big rocks to sit on
    const n = l.pts.length; for (let i = 0; i < n; i++) { const p = l.pts[i], k = r(); if (P.pathD(p.x, p.z) < 1.5 || (l.id === 'fall' && p.x > 84) || (l.id === 'pond' && p.x < 104)) continue;
      const out = 0.3 + r() * 0.8, x = p.x + p.nx * out, z = p.z + p.nz * out, y = P.parkY(x, z); if (k < 0.34) w.put('reeds', x, y - 0.1, z, r() * 6, 0.8 + r() * 0.4, { solid: false }); else if (k < 0.52) w.put(k < 0.44 ? 'rock_a' : 'rock_b', x, y - 0.15, z, r() * 6, 0.6 + r() * 0.5); else if (k < 0.8) w.put('rock_small', x, y - 0.05, z, r() * 6, 1); if (k > 0.72 && l.y < 1) w.put('lily', p.x - p.nx * (2 + r() * 3), l.y + 0.03, p.z - p.nz * (2 + r() * 3), r() * 6, 0.9 + r() * 0.5, { solid: false }); }
  }
}
/** Boardwalk on posts with rope rails; long ones rise a little in the middle. */
function crossings(w) {
  for (const [x0, z0, x1, z1, h] of P.CROSSINGS) {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 1), dx = (x1 - x0) / L, dz = (z1 - z0) / L, up = L > 30 ? 2.2 : 0, y0 = Math.max(P.parkY(x0, z0) + 0.12, 0.45), ya = L < 30 ? 0.45 : y0, Y = (t) => ya + up * Math.sin(Math.PI * t) ** 1.2; let last = null;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, y = Y(t), B = w.base(x, z), N = w.near(x, z); B.box(x, y - 0.16, z, dz ? h * 2 : 0.94, 0.16, dz ? 0.94 : h * 2, { t: 'wood', c: i % 3 ? WOOD_L : WOOD }); w.solid(x - (dz ? h : 0.5), y - 0.3, z - (dz ? 0.5 : h), x + (dz ? h : 0.5), y, z + (dz ? 0.5 : h), 'boardwalk');
      if (i % 3 === 1) for (const s of [-1, 1]) { const px = x + dz * s * (h - 0.1), pz = z + dx * s * (h - 0.1), bed = P.parkY(px, pz); B.box(px, bed - 0.2, pz, 0.2, y + 1.05 - bed + 0.2, 0.2, { t: 'bark', c: WOOD_D, no: 'b' }); w.solid(px - 0.1, y, pz - 0.1, px + 0.1, y + 1.05, pz + 0.1, 'post'); }
      if (last && i % 3 === 1) for (const s of [-1, 1]) { const q = (a) => [a.x + dz * s * (h - 0.1), a.y + 0.95, a.z + dx * s * (h - 0.1)], A = q(last), C = q({ x, y, z }); N.tube([A, [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2 - 0.16, (A[2] + C[2]) / 2], C], 0.05, { seg: 5, t: 'rope', c: 0xd9bd8a }); w.solid(Math.min(A[0], C[0]) - 0.06, Math.min(A[1], C[1]) - 0.15, Math.min(A[2], C[2]) - 0.06, Math.max(A[0], C[0]) + 0.06, Math.max(A[1], C[1]) + 0.05, Math.max(A[2], C[2]) + 0.06, 'rope'); }
      if (i % 3 === 1) last = { x, y, z };
    }
    if (up) for (const [e, s] of [[0, -1], [1, 1]]) for (let k = 0; k < 3; k++) { const x = x0 + (x1 - x0) * e + dx * s * (0.35 + k * 0.6), z = z0 + (z1 - z0) * e + dz * s * (0.35 + k * 0.6), g = P.parkY(x, z), y = ya - (ya - g) * ((k + 1) / 4); if (y - g < 0.03) continue; w.base(x, z).box(x, g - 0.2, z, dz ? h * 2 : 0.6, y - g + 0.2, dz ? 0.6 : h * 2, { t: 'wood', c: WOOD, no: 'b' }); w.solid(x - (dz ? h : 0.3), g - 0.2, z - (dz ? 0.3 : h), x + (dz ? h : 0.3), y, z + (dz ? 0.3 : h), 'step'); }
  }
}
/** Round open pavilion on posts in the big lake, with a two-step roof you can climb. */
function pavilion(w) {
  const { x, z, r, y } = P.PAVILION, B = w.base(x, z), N = w.near(x, z), n = 12, S = (R, y0, y1, k = 5) => { for (let i = 0; i < k; i++) { const a = -R + (2 * R * i) / k, b = a + (2 * R) / k, m = Math.max(Math.abs(a), Math.abs(b)) * 0.94, h = Math.sqrt(Math.max(0.2, R * R - m * m)); w.solid(x - h, y0, z + a, x + h, y1, z + b, 'pavilion'); } };
  B.cyl(x, y - 0.35, z, r, r, 0.35, { seg: 24, t: 'wood', c: WOOD_L, top: { t: 'wood', c: WOOD_L } }); S(r, y - 0.35, y, 9); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283, px = x + Math.cos(a) * (r - 0.8), pz = z + Math.sin(a) * (r - 0.8); B.cyl(px, -2.6, pz, 0.22, 0.2, y - 0.3 + 2.6, { seg: 6, cap: '', t: 'bark', c: WOOD_D }); }
  for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * 6.283, px = x + Math.cos(a) * (r - 1.4), pz = z + Math.sin(a) * (r - 1.4); B.cyl(px, y, pz, 0.2, 0.16, 4, { seg: 8, cap: '', c: 0xf0e2c4, t: 'plaster', ao0: 0.8 }); N.cyl(px, y, pz, 0.32, 0.26, 0.35, { seg: 8, c: STONE }); w.solid(px - 0.18, y, pz - 0.18, px + 0.18, y + 4, pz + 0.18, 'post');
    const a2 = ((i + 1.5) / n) * 6.283, qx = x + Math.cos(a2) * (r - 1.4), qz = z + Math.sin(a2) * (r - 1.4); if (i !== 2) { for (const h of [0.9, 0.45]) N.bar([px, y + h, pz], [qx, y + h, qz], 0.09, { t: 'wood', c: WOOD_D }); w.solid(Math.min(px, qx) + 0.1, y + 0.85, Math.min(pz, qz) + 0.1, Math.max(px, qx) - 0.1, y + 0.95, Math.max(pz, qz) - 0.1, 'rail'); } }
  B.lathe(x, y + 3.95, z, [[r + 0.3, -0.1], [r + 0.3, 0.12], [4.2, 1.9]], { seg: 24, t: 'rooftile', c: 0xd0694a }); B.disc(x, y + 3.86, z, r + 0.2, { seg: 24, down: true, t: 'wood', c: WOOD, ao: 0.6 }); B.cyl(x, y + 5.7, z, 4, 4, 0.9, { seg: 16, cap: '', t: 'plaster', c: 0xf0e2c4 }); B.lathe(x, y + 6.6, z, [[4.8, 0], [4.8, 0.14], [2, 1.5], [0.3, 2.6], [0, 2.7]], { seg: 24, t: 'rooftile', c: 0xc75f43 }); B.blob(x, y + 9.4, z, 0.35, 0.42, 0.35, { seg: 8, rings: 5, c: 0xe8b23a });
  for (let k = 0; k < 5; k++) S(r + 0.2 - (k * (r - 4)) / 5, y + 3.9 + k * 0.36, y + 4.26 + k * 0.36, 7); S(4.1, y + 5.6, y + 6.7); for (let k = 0; k < 5; k++) S(4.7 - k * 0.85, y + 6.6 + k * 0.5, y + 7.1 + k * 0.5);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.283 + 0.8; w.put('bench', x + Math.cos(a) * 4.6, y, z + Math.sin(a) * 4.6, -a - Math.PI / 2); }
}
/** Rock cliff with the waterfall (the falling water itself is in water.js). Every rock has its own solid box. */
function fall(w) {
  const F = P.FALL, r = rng(9), rock = (x, y0, z, sx, h, sz) => { const B = w.base(x, z); B.blob(x, y0 + h * 0.42, z, sx * 0.66, h * 0.62, sz * 0.66, { seg: 14, rings: 8, t: 'rock', c: mix(0xcfc5b2, 0xb3aa98, r()), lump: 0.16, seed: x * 3 + z, ao0: 0.6, m: 9 }); w.solid(x - sx * 0.48, y0, z - sz * 0.48, x + sx * 0.48, y0 + h * 0.98, z + sz * 0.48, 'rock'); };
  for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { const z = F.z + s * (F.w / 2 + 1.2 + (k % 3) * 2.1), x = 88 + (k % 4) * 2.6 + r(), top = Math.min(F.y0 + 0.7, 1.2 + (x - 86) * 0.36 + r() * 0.8); rock(x, -1.4, z, 2.6 + r(), top + 1.4, 2.4 + r()); }
  for (let k = 0; k < 4; k++) rock(89.2 + k * 2.5, -1.6, F.z, 2.7, 1.2 + k * 1.5 + 0.35, F.w + 1.6);      // steps behind the water
  for (const [x, z] of [[84, -127.5], [83.4, -118.8], [81, -124]]) rock(x, -1.9, z, 1.8, 1.7 + r() * 0.5, 1.6);
}

export function dress(w) {
  const r = rng(31), G = (x, z) => P.parkY(x, z), dry = (x, z, m) => P.water(x, z).d > m && P.pathD(x, z) > m * 0.6 && Math.abs(x) < 145 && Math.abs(z) < 185, far = (x, z, d) => P.TREES.every((t) => Math.hypot(t.x - x, t.z - z) > d);
  for (const t of P.TREES) w.put(t.name, t.x, G(t.x, t.z) - 0.12, t.z, t.ry, t.s);
  const scatter = (names, n, m, tree, o) => { for (let i = 0, c = 0; i < n * 20 && c < n; i++) { const x = -146 + r() * 292, z = -186 + r() * 372; if (!dry(x, z, m) || !far(x, z, tree) || ((x - P.MEADOW.x) / P.MEADOW.rx) ** 2 + ((z - P.MEADOW.z) / P.MEADOW.rz) ** 2 < 0.8) continue; c++; w.put(names[Math.floor(r() * names.length)], x, G(x, z) - 0.05, z, r() * 6.28, 0.8 + r() * 0.5, o); } };
  scatter(['bush', 'bush', 'fern', 'banana_plant'], 130, 1.6, 2.4, { solid: false }); scatter(['flowerbed'], 26, 2.4, 3.2, { solid: false }); scatter(['rock_a', 'rock_b', 'rock_small'], 26, 2, 3);
  // benches and lamps along the stone paths, both looking at the path
  P.PATHS.forEach((p, id) => { if (p.half < 2) return; for (let i = 6; i < p.pts.length - 4; i += 9) { const a = p.pts[i - 1], b = p.pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), s = (i / 9) % 2 < 1 ? 1 : -1, nx = (-(b[1] - a[1]) / l) * s, nz = ((b[0] - a[0]) / l) * s, d = p.half + 1.1, x = p.pts[i][0] + nx * d, z = p.pts[i][1] + nz * d; if (P.water(x, z).d < 1 || P.pathD(x, z) < 0.7 || !far(x, z, 2.6)) continue; w.put(i % 2 ? 'bench' : 'lamp', x, G(x, z), z, Math.atan2(-nx, -nz)); } });
  for (const [x, z] of [[14, 104], [52, 118], [34, 128], [60, 104], [20, 120]]) w.put('picnic_table', x, G(x, z), z, r() * 3);
  for (const [x, z, a] of [[-10, 150, 1.2], [22, 2, 3.4], [-112, 12, 1.9]]) w.put('snack_stand', x, G(x, z), z, a); for (const [x, z] of [[-80, -70], [-30, -80], [92, 36], [60, 46], [-80, 100]]) w.put('rowboat', x, P.LAKE, z, r() * 6);
}
