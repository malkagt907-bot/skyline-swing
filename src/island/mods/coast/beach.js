// Beach ring with grass fringe, dune grass, jungle groves at the rounded ends, sun beds, rocks and small beach things.
import { onOutline, outline, edge, rng, ANCHOR } from '../../layout.js';
import { PER, beachPoint, beachY, profileY, mixC, ss, boulder } from './shape.js';
import { sandC } from './pad.js';
import { STAIRS, DOCK_X } from './wall.js';

const bump = (s, c, h, e) => ss(c - h, c - h + e, s) * (1 - ss(c + h - e, c + h, s));
const aNW = (x, z) => ss(-250, -340, x) * ss(-28, -60, z), aSW = (x, z) => ss(-300, -360, x) * ss(45, 85, z) * (1 - ss(120, 165, z) * 0.5), aNE = (x, z) => ss(290, 350, x) * ss(-52, -80, z), aSE = (x, z) => ss(300, 350, x) * ss(52, 80, z), aW = (x, z) => ss(-440, -462, x) * (1 - ss(26, 60, Math.abs(z)));
/** Width of the green strip outside the wall. */
export function greenW(s) {
  const p = onOutline(0, s), n = Math.sin(s * 0.043) * 0.6 + Math.sin(s * 0.117 + 2) * 0.4, j = Math.max(aNW(p.x, p.z), aNE(p.x, p.z), aSW(p.x, p.z) * 0.85, aSE(p.x, p.z) * 0.75);
  const base = p.z < -120 ? 6.5 + n * 2 : p.z > 120 ? 2.2 + n * 1.3 : 6 + n * 2; let g = base * (1 - j) + (22 + n * 3.5) * j;
  for (const x of DOCK_X) if (p.z < -150 && Math.abs(p.x - x) < 14) g *= ss(5, 14, Math.abs(p.x - x));
  if (p.x < -460 && Math.abs(p.z) < 18) g *= 0.6;
  return Math.max(0.9, g);
}
const Q = [12, 20, 27, 32, 36.5, 40, 43, WATERQ(), 51, 62]; function WATERQ() { return 46; }

export function buildBeach(w) {
  const n = Math.round(PER / 9), pts = [];
  for (let i = 0; i < n; i++) {
    const s = (i / n) * PER, g = greenW(s), q = [0.2, g * 0.55, g, ...Q.map((v) => (v <= 20 ? g + (27 - g) * (v === 12 ? 0.33 : 0.66) : v))];
    pts.push({ s, q, p: q.map((v) => beachPoint(s, v)) });
  }
  for (let i = 0; i < n; i++) {
    const A = pts[i], B = pts[(i + 1) % n], mx = (A.p[4].x + B.p[4].x) / 2, mz = (A.p[4].z + B.p[4].z) / 2, b = w.base(mx, mz), nq = A.q.length;
    const V = (P, k, t, c, ao = 1) => { const a = P.p[k], sl = (profileY(P.q[k] - 1) - profileY(P.q[k] + 1)) / 2, l = Math.hypot(1, sl), m = t === 'grass' ? 6 : 8; return b.vert([a.x, profileY(P.q[k]), a.z], [(a.nx * sl) / l, 1 / l, (a.nz * sl) / l], a.x / m, -a.z / m, { t, c, ao }); };
    const row = (P, from, to, t, col) => { const o = []; for (let k = from; k <= to; k++) o.push(V(P, k, t, col(P.q[k], k), k === 0 ? 0.6 : 1)); return o; };
    const strip = (a, e) => { for (let k = 0; k + 1 < a.length; k++) b.tri(a[k], a[k + 1], e[k + 1]).tri(a[k], e[k + 1], e[k]); };
    const gc = (q, k) => (k === 2 ? 0xb3b765 : k === 1 ? 0x8fb457 : 0x7fa94e);
    strip(row(A, 0, 2, 'grass', gc), row(B, 0, 2, 'grass', gc)); strip(row(A, 2, nq - 1, 'sand', sandC), row(B, 2, nq - 1, 'sand', sandC));
  }
}

// ---- dressing
function tuft(b, x, y, z, s, r, c) {       // dune grass: 5 chunky curved blades
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 6.283 + r(), h = s * (0.55 + r() * 0.45), l = h * (0.35 + r() * 0.35), wd = 0.095 * s, cx = Math.cos(a), cz = Math.sin(a), sx = -cz * wd, sz = cx * wd, k = { t: 'leaf', c: mixC(c, 0xd6c77a, r() * 0.45), sway: 0.25 }, d = { ...k, sway: 0.02 };
    const p = [x + cx * 0.06 * s, y - 0.04, z + cz * 0.06 * s], m = [x + cx * l * 0.4, y + h * 0.72, z + cz * l * 0.4], t = [x + cx * l, y + h * 0.93, z + cz * l], N = [cx * 0.35, 0.9, cz * 0.35];
    for (const f of [1, -1]) { const A = b.vert([p[0] + sx * f, p[1], p[2] + sz * f], N, 0, 0, d, 0.6), B = b.vert([p[0] - sx * f, p[1], p[2] - sz * f], N, 0.1, 0, d, 0.6), C = b.vert([m[0] - sx * f * 0.9, m[1], m[2] - sz * f * 0.9], N, 0.1, 0.3, k), D = b.vert([m[0] + sx * f * 0.9, m[1], m[2] + sz * f * 0.9], N, 0, 0.3, k), E = b.vert(t, N, 0.05, 0.5, k); b.tri(A, B, C).tri(A, C, D).tri(D, C, E); }
  }
}
const CLEAR = [];                          // [x, z, r] places to keep free
export const pillars = () => { const out = []; for (const p of outline(8, 32)) out.push([p.x, p.z]); return out; };
function free(x, z, r) { for (const [a, b, c] of CLEAR) if (Math.hypot(x - a, z - b) < c + r) return false; return true; }

export function dressBeach(w) {
  CLEAR.length = 0; const r = rng(311), A = ANCHOR.airfield;
  const L = ANCHOR.lighthouse; CLEAR.push([L.x, L.z, 25], [ANCHOR.station.x, 0, 27], [ANCHOR.station.x, -22, 16], [ANCHOR.station.x, 22, 10]);
  for (const x of STAIRS.s) CLEAR.push([x, 163, 6], [x - 7, 162, 4], [x + 7, 162, 4], [x, 172, 5]); for (const x of STAIRS.n) CLEAR.push([x, -163, 6], [x - 7, -162, 4], [x + 7, -162, 4], [x, -172, 5]);
  for (const x of DOCK_X) for (let z = -162; z > -205; z -= 6) CLEAR.push([x, z, 7]); for (let z = 162; z < 205; z += 6) CLEAR.push([A.x, z, 9]);
  for (const [x, z] of pillars()) CLEAR.push([x, z, 2.2]);
  const cliff = (x, z) => x > 440 && Math.abs(z) < 56, pad = (x, z) => x > A.x - A.w / 2 - 2 && x < A.x + A.w / 2 + 2 && z > 198;
  const spots = [], far = (x, z, d) => { for (const q of spots) if (Math.hypot(q[0] - x, q[1] - z) < (d + q[2]) / 2) return false; return true; };
  const put = (n, x, z, s, o) => w.put(n, x, beachY(x, z) - 0.04, z, r() * 6.283, s, o);
  for (const [x, z] of [[60, 181], [268, 183], [160, 185], [-60, 186], [150, -185]]) CLEAR.push([x, z, 6.5]);
  // groves
  const grove = (dens, cnt) => {
    let k = 0; for (let t = 0; t < 9000 && k < cnt; t++) {
      const s = r() * PER, p0 = onOutline(0, s), j = dens(p0.x, p0.z); if (r() > j) continue;
      const g = greenW(s), e = 2.4 + r() * (g - 1.5), p = onOutline(e, s + 0), big = e > 11 || e < 4.6, u = r(), x = p.x, z = p.z;
      const d = big ? 4.6 : 2.3; if (cliff(x, z) || !free(x, z, big ? 2.2 : 1) || !far(x, z, d)) continue;
      k++; spots.push([x, z, d]);
      if (!big) put(u < 0.35 ? 'bush' : u < 0.6 ? 'fern' : u < 0.8 ? 'banana_plant' : 'bush_flower', x, z, 0.9 + r() * 0.6);
      else if (e > g - 4) put(u < 0.75 ? 'palm' : 'palm_small', x, z, 0.8 + r() * 0.35);
      else put(u < 0.36 ? 'tree_a' : u < 0.56 ? 'palm' : u < 0.72 ? 'banana_plant' : u < 0.88 ? 'bush' : 'fern', x, z, u < 0.56 ? 0.85 + r() * 0.35 : 1.2 + r() * 0.6);
    }
  };
  grove(aNW, 135); grove(aNE, 100); grove((x, z) => aSW(x, z) * 0.9, 56); grove(aSE, 56);
  // palms, bushes and dune grass all along
  for (let s = 6; s < PER; s += 8 + r() * 13) {
    const g = greenW(s), e = Math.max(12.5, g + 1 + r() * 5), p = onOutline(e, s); if (cliff(p.x, p.z) || pad(p.x, p.z) || !free(p.x, p.z, 1.5) || !far(p.x, p.z, 6)) continue;
    if (r() < 0.36) { spots.push([p.x, p.z, 5]); put(r() < 0.75 ? 'palm' : 'palm_small', p.x, p.z, 0.8 + r() * 0.35); const q = onOutline(e + 1.2, s + 1.6); if (free(q.x, q.z, 1)) put(r() < 0.5 ? 'fern' : 'bush', q.x, q.z, 0.6 + r() * 0.4); }
  }
  for (let s = 0; s < PER; s += 4.2) {
    const g = greenW(s), e = g < 4 ? 1.6 + r() * 3 : g - 2.5 + r() * 5.5, p = onOutline(e, s + r() * 3); if (cliff(p.x, p.z) || !free(p.x, p.z, -1)) continue;
    const m = 1 + Math.floor(r() * 3); for (let i = 0; i < m; i++) { const x = p.x + (r() - 0.5) * 1.8, z = p.z + (r() - 0.5) * 1.8; if (edge(x, z) > 1.1) tuft(w.near(x, z), x, beachY(x, z), z, 0.6 + r() * 0.65, r, r() < 0.5 ? 0x7da24a : 0x9fb157); }
  }
  // sun beds: rows on the sunny beaches
  const cols = [0xd95c41, 0x3fa7b5, 0xe6a94a, 0x6db36a, 0xd98a7c], sets = [];
  for (let x = -196; x < 400; x += 15 + r() * 14) sets.push([x, 1]); for (let x = -200; x < 330; x += 34 + r() * 26) sets.push([x, -1]);
  for (const [x0, sz] of sets) {
    const s = sz > 0 ? x0 + 310 : 620 + Math.PI * 160 + 310 - x0, p = onOutline(19 + r() * 8, s), c = cols[Math.floor(r() * cols.length)], ry = sz > 0 ? 0 : Math.PI; if (!free(p.x, p.z, 4) || !far(p.x, p.z, 7) || cliff(p.x, p.z) || pad(p.x, p.z)) continue;
    spots.push([p.x, p.z, 7]); const at = (n, dx, dz, t) => w.put(n, p.x + dx, beachY(p.x + dx, p.z + dz) - 0.01, p.z + dz, ry + (r() - 0.5) * 0.25, 1, { tint: t });
    at('umbrella_beach', 0, 0, c); at('sunbed', -1.5, 0.3 * sz, c); if (r() < 0.75) at('sunbed', 1.5, 0.3 * sz, c);
    const t = r(), nx = p.x + 3.4, nz = p.z + 1.5 * sz; if (t < 0.28) castle(w.near(nx, nz), nx, beachY(nx, nz), nz); else if (t < 0.55) ball(w.near(nx, nz), nx, beachY(nx, nz), nz); else if (t < 0.72) boards(w, nx, nz, r);
  }
  // loose rocks, driftwood, shells by the water
  const solid = (...q) => w.solid(...q);
  for (let s = 10; s < PER; s += 24 + r() * 40) {
    const q = 33 + r() * 20, p = beachPoint(s, q); if (pad(p.x, p.z) || cliff(p.x, p.z) || !free(p.x, p.z, 3)) continue; const m = 1 + Math.floor(r() * 3.4), big = q > 44;
    for (let i = 0; i < m; i++) { const k = (big ? 0.9 : 0.45) + r() * (big ? 1.7 : 0.7), x = p.x + (r() - 0.5) * 6 * i, z = p.z + (r() - 0.5) * 6 * i, y = Math.max(-2.3, beachY(x, z)); boulder(k > 0.8 ? w.base(x, z) : w.near(x, z), x, y + k * 0.18, z, k * (1.1 + r() * 0.5), k * (0.75 + r() * 0.3), k, Math.floor(r() * 999), { wet: true, seg: k > 1.4 ? 11 : 9, rings: k > 1.4 ? 7 : 6, c: mixC(0xb79d82, 0xa3917f, r()), solid: k > 0.5 ? solid : undefined }); }
  }
  for (let s = 30; s < PER; s += 95 + r() * 70) { const p = beachPoint(s, 28 + r() * 5); if (pad(p.x, p.z) || cliff(p.x, p.z) || !free(p.x, p.z, 3) || !far(p.x, p.z, 6)) continue; const b = w.near(p.x, p.z), a = Math.atan2(p.nz, p.nx) + 1.2 + r() * 0.6, l = 1.5 + r(), P = (t, u) => [p.x + Math.cos(a) * l * t, beachY(p.x, p.z) + 0.2 + u, p.z + Math.sin(a) * l * t]; b.tube([P(-1, -0.12), P(-0.5, 0.02), P(0.2, 0), P(0.8, 0.12), P(1.05, 0.2)], (t) => 0.26 - 0.17 * t, { t: 'bark', c: 0xcbb596, seg: 7 }); b.tube([P(0.1, 0.05), [P(0.35, 0)[0] + 0.3, P(0, 0.55)[1], P(0.35, 0)[2] + 0.2]], (t) => 0.11 - 0.07 * t, { t: 'bark', c: 0xcbb596, seg: 5 }); const q = [P(-0.9, 0), P(0.9, 0)]; w.solid(q[0][0], q[0][1] - 0.25, q[0][2], q[1][0], q[0][1] + 0.15, q[1][2], 'log'); }
  for (let s = 4; s < PER; s += 7 + r() * 9) { const p = beachPoint(s, 26 + r() * 13); if (pad(p.x, p.z) || cliff(p.x, p.z)) continue; const c = [0xf2e3cf, 0xe8a58f, 0xe9c27e, 0xd9776a][Math.floor(r() * 4)], y = beachY(p.x, p.z), b = w.near(p.x, p.z); if (r() < 0.45) star(b, p.x, y, p.z, 0.2 + r() * 0.1, r() * 6, c); else b.blob(p.x, y, p.z, 0.16, 0.1, 0.13, { c, half: true, seg: 6, rings: 3 }); }
  lifeguard(w, 160, 183, 0); lifeguard(w, -60, 184, 0); lifeguard(w, 150, -183, Math.PI); net(w, 60, 181); net(w, 268, 183);
}
function star(b, x, y, z, s, a0, c) { const top = b.vert([x, y + s * 0.4, z], [0, 1, 0], 0.5, 0.5, { c }), st = b.vertexCount; for (let i = 0; i < 10; i++) { const a = a0 + (i / 10) * 6.2832, k = i % 2 ? 0.42 : 1; b.vert([x + Math.cos(a) * s * k, y + 0.02, z - Math.sin(a) * s * k], [Math.cos(a) * 0.5, 0.85, -Math.sin(a) * 0.5], 0, 0, { c, ao: 0.85 }); } for (let i = 0; i < 10; i++) b.tri(top, st + i, st + ((i + 1) % 10)); }
function castle(b, x, y, z) { const o = { t: 'sand', c: 0xe6c68c, seg: 10, ao0: 0.7 }; b.blob(x, y, z, 1.05, 0.28, 0.95, { ...o, half: true, rings: 3 }); for (const [dx, dz, h] of [[-0.45, -0.35, 0.62], [0.45, -0.3, 0.62], [0, 0.38, 0.5], [0.02, -0.12, 0.95]]) { b.cyl(x + dx, y + 0.1, z + dz, 0.25, 0.19, h, o); b.cyl(x + dx, y + 0.1 + h, z + dz, 0.23, 0.02, 0.26, { ...o, cap: '' }); } b.box(x + 0.02, y + 1.28, z - 0.12, 0.03, 0.34, 0.03, { c: 0x9a6a3f }); b.box(x + 0.15, y + 1.46, z - 0.12, 0.25, 0.16, 0.025, { c: 0xd95c41 }); b.cyl(x + 1.15, y, z + 0.5, 0.15, 0.21, 0.32, { c: 0x3fa7b5, seg: 9 }); }
function ball(b, x, y, z) { const R = 0.34, C = [0xd95c41, 0xf2ead8, 0x3fa7b5, 0xf2ead8, 0xe6a94a, 0xf2ead8]; for (let i = 0; i < 6; i++) b.lathe(x, y + R, z, [[0.001, -R], [R * 0.64, -R * 0.77], [R, 0], [R * 0.64, R * 0.77], [0.001, R]], { c: C[i], seg: 2, arc: [(i / 6) * 6.2832, ((i + 1) / 6) * 6.2832], ao0: 0.7 }); }
function boards(w, x, z, r) {              // three surf boards stuck in the sand
  const b = w.near(x, z), C = [[0xe6a94a, 0xf2ead8], [0x3fa7b5, 0xf2ead8], [0xd95c41, 0xf0d58a]]; for (let i = 0; i < 3; i++) { const y = beachY(x, z); b.push().move(x + i * 0.95, y - 0.15, z).rotY((r() - 0.5) * 0.5).rotX(-0.1 - r() * 0.1); b.blob(0, 1.05, 0, 0.3, 1.15, 0.065, { c: C[i][0], seg: 10, rings: 8 }); b.blob(0, 1.05, 0.02, 0.1, 1.1, 0.058, { c: C[i][1], seg: 6, rings: 8 }); b.pop(); }
  w.solid(x - 0.25, -0.2, z - 0.15, x + 2.15, 1.9, z + 0.15, 'boards');
}
function lifeguard(w, x, z, ry) {          // red and white hut on stilts with a ramp, climbable
  const y = beachY(x, z) - 0.1, W = { t: 'wood', c: 0xa9764a }, sz = ry ? -1 : 1;
  w.base(x, z).at(x, y, z, ry, (b) => {
    for (const X of [-1.5, 1.5]) for (const Z of [-1.3, 1.3]) b.cyl(X, -0.6, Z, 0.17, 0.15, 2.7, { ...W, seg: 7, cap: '', ao0: 0.6 });
    b.box(0, 2.0, 0.35, 4.0, 0.22, 4.1, { ...W, bevel: 0.07 });
    b.box(0, 2.2, -0.35, 2.7, 1.15, 2.2, { c: 0xf0e8d8, t: 'wood', bevel: 0.07, ao0: 0.7, no: 'b' }); b.box(0, 3.3, -1.35, 2.7, 1.0, 0.2, { c: 0xd95c41, t: 'wood', bevel: 0.05 });
    for (const X of [-1.25, 1.25]) b.box(X, 3.3, 0.65, 0.18, 1.0, 0.18, { c: 0xf0e8d8, t: 'wood' }); b.box(0, 2.35, 0.77, 1.5, 0.42, 0.06, { c: 0xd95c41, bevel: 0.02 });
    b.push().move(0, 4.28, -0.1).rotX(0.1).box(0, 0, 0, 3.5, 0.24, 3.4, { c: 0xd95c41, t: 'corrugated', bevel: 0.08 }).pop();
    b.bar([1.1, -0.2, 5.9], [1.1, 2.12, 2.3], 1.1, { ...W, h: 0.16 });
    b.tube([[-1.9, 2.2, 2.3], [-1.9, 2.95, 2.3], [0.35, 2.95, 2.3], [0.35, 2.2, 2.3]], 0.06, { c: 0xf0e8d8, seg: 6 }); for (const X of [-1.9, 1.9]) b.tube([[X, 2.95, 2.3], [X, 2.95, -1.5], [X, 2.2, -1.5]], 0.06, { c: 0xf0e8d8, seg: 6 });
    b.cyl(-1.2, 4.4, -1.1, 0.05, 0.04, 1.5, { c: 0xf0e8d8, seg: 6 }); b.box(-0.78, 5.35, -1.1, 0.8, 0.5, 0.05, { c: 0xe6a94a, bevel: 0.02 });
  });
  const S = (a, b, c, d, e, f) => w.solid(x + a * sz, y + b, z + c * sz, x + d * sz, y + e, z + f * sz, 'lifeguard');
  S(-2, 2, -1.7, 2, 2.22, 2.4); S(-1.35, 2.2, -1.45, 1.35, 3.35, 0.75); S(-1.75, 4.2, -1.8, 1.75, 4.6, 1.6); for (const X of [-1.5, 1.5]) for (const Z of [-1.3, 1.3]) S(X - 0.16, -0.6, Z - 0.16, X + 0.16, 2, Z + 0.16);
  for (let i = 0; i < 5; i++) S(0.55, -0.3, 2.4 + i * 0.7, 1.65, 2.0 - i * 0.45, 3.1 + i * 0.7);
}
function net(w, x, z) {                    // volleyball net
  const y = beachY(x, z), b = w.near(x, z), P = { c: 0xa9764a, t: 'wood', seg: 8 };
  for (const X of [-4.5, 4.5]) { b.cyl(x + X, y - 0.2, z, 0.12, 0.1, 2.9, P); w.solid(x + X - 0.12, y, z - 0.12, x + X + 0.12, y + 2.7, z + 0.12, 'net'); }
  b.box(x, y + 2.35, z, 8.8, 0.14, 0.05, { c: 0xf2ead8 }); b.box(x, y + 1.5, z, 8.8, 0.12, 0.05, { c: 0xe6a94a });
  for (let i = 1; i < 12; i++) b.box(x - 4.4 + i * 0.733, y + 1.6, z, 0.035, 0.76, 0.02, { c: 0xe8e0cc, no: 'tb' }); for (let i = 1; i < 3; i++) b.box(x, y + 1.6 + i * 0.25, z, 8.8, 0.035, 0.02, { c: 0xe8e0cc, no: 'ew' });
  ball(b, x + 2, y, z + 2.4);
}
