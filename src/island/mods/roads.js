// ROADS: the whole ground inside the sea wall (asphalt, kerbs, sidewalks, block floors, park lawns and paths) + street dressing.
// Asphalt is y = 0, every sidewalk and block floor is y = 0.18 (DIM.curb), the park band |z| < 30 is y = 0 again.
// All pieces share their corner points (no cracks, nothing overlaps in one plane); a dark under-layer 15 cm lower hides pinholes.
import { onOutline, edge, STREETS, STADIUM_BLOCK as ST, SITE_BLOCK as SB, LOTS, ALLEYS, rng, DIM } from '../layout.js';

const K = DIM.curb, NS = STREETS.filter((s) => s.dir === 'z').map((s) => s.c), ROW = [33.5, 48.5, 118.5, 125.5];
const Ri = 149, REF = -7.25, RR = 160 + REF, L = 310, ARC = Math.PI * RR, PER = 4 * L + 2 * ARC;     // ring: asphalt edge() -11 .. -3.5
const C = { asphalt: 0x6b6d74, walk: 0xcdc5b6, curb: 0xe6dfd0, white: 0xf1eee4, yellow: 0xe8b53c, grass: 0x7cb552, grassDark: 0x69a348, grassLight: 0x8fc25e, path: 0xdcc7a0, kerb: 0xd2c4a8, jungle: 0x5c9440, iron: 0x4a4d54 };

/** Height of the ground you walk on (inside the sea wall). Also in w.data.groundY. */
export function groundY(x, z) {
  const e = edge(x, z); if (e > -0.6) return 0; if (e > -3.5) return K; if (e > -11) return 0;
  const ax = Math.abs(x), az = Math.abs(z); if (ax < 7.5 || (az > 33.5 && az < 48.5)) return 0;
  if (az <= 33.5) return az < 30 && e < -14 && ax > 11 ? 0 : K;
  if (NS.some((c) => Math.abs(x - c) < 3.5)) return 0;
  return az > 118.5 && az < 125.5 && !(z > 0 && x > 110.5 && x < 219.5) ? 0 : K;
}

// ---------------------------------------------------------------- ring frame: s along the middle of the ring street
const ring = (s, d) => { const p = onOutline(REF, s), k = d - REF; return [p.x + p.nx * k, p.z + p.nz * k]; };
function sOf(x, z) {
  if (Math.abs(x) <= L) return z > 0 ? x + L : 3 * L + ARC - x;
  if (x > L) return 2 * L + (Math.PI / 2 - Math.atan2(z, x - L)) * RR;
  let a = Math.atan2(z, x + L); if (a > 0) a -= 2 * Math.PI; return 4 * L + ARC + (-Math.PI / 2 - a) * RR;
}
const XC = [...NS.flatMap((c) => [c - 3.5, c + 3.5]), -7.5, 7.5].sort((a, b) => a - b), ZC = ROW.flatMap((z) => [-z, z]).sort((a, b) => a - b);
const xAt = (z, R) => L + Math.sqrt(Math.max(0, R * R - z * z)), zAt = (x, R) => { const q = Math.max(0, Math.abs(x) - L); return Math.sqrt(R * R - q * q); };
// every point where a street edge meets the ring + arc samples: shared by blocks, streets, ring and the sea-side sidewalk
const SS = (() => {
  const cut = []; for (const x of XC) for (const k of [-1, 1]) cut.push(sOf(x, k * zAt(x, Ri))); for (const z of ZC) for (const k of [-1, 1]) cut.push(sOf(k * xAt(z, Ri), z));
  for (const s of [0, 2 * L, 2 * L + ARC, 4 * L + ARC]) cut.push(s);
  const all = cut.slice(), N = 60; for (const s0 of [2 * L, 4 * L + ARC]) for (let i = 1; i < N; i++) { const s = s0 + (ARC * i) / N; if (!cut.some((c) => Math.abs(c - s) < 2.5)) all.push(s); }
  for (let i = 1; i < 16; i++) for (const s0 of [0, 2 * L + ARC]) { const s = s0 + (2 * L * i) / 16; if (!cut.some((c) => Math.abs(c - s) < 8)) all.push(s); }
  return all.sort((a, b) => a - b).filter((s, i, A) => !i || s - A[i - 1] > 1e-4);
})();
const CAP = (d) => SS.map((s) => ring(s, d));

// ---------------------------------------------------------------- small polygon tools ([x, z] points)
const area = (P) => { let A = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; A += a[0] * b[1] - b[0] * a[1]; } return A / 2; };
const clean = (P) => P.filter((p, i) => { const q = P[(i + P.length - 1) % P.length]; return P.length < 2 || Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4; });
function clip(S, K2) {      // convex by convex
  const k = area(K2) > 0 ? 1 : -1; let out = S;
  for (let i = 0; i < K2.length && out.length; i++) {
    const a = K2[i], b = K2[(i + 1) % K2.length], f = (p) => k * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, In = out; out = [];
    for (let j = 0; j < In.length; j++) { const p = In[j], q = In[(j + 1) % In.length], fp = f(p) / l, fq = f(q) / l; if (fp >= -1e-6) out.push(p); if ((fp > 1e-6 && fq < -1e-6) || (fp < -1e-6 && fq > 1e-6)) { const t = fp / (fp - fq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }
    out = clean(out);
  }
  return out.length > 2 ? out : [];
}
const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
/** Round the sharp corners (radius r). Returns the loop and the asphalt bits left between the old corner and the curve. */
function roundCorners(P, r) {
  const n = P.length, out = [], bits = [], dir = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, l]; };
  const sharp = P.map((p, i) => { const a = dir(P[(i + n - 1) % n], p), b = dir(p, P[(i + 1) % n]), dot = a[0] * b[0] + a[1] * b[1]; return dot < 0.94 ? Math.acos(Math.max(-1, Math.min(1, -dot))) : 0; });   // inner angle
  const cut = new Set(), corner = new Map();
  for (let i = 0; i < n; i++) if (sharp[i]) {
    const V = P[i], t = Math.min(r / Math.tan(sharp[i] / 2), 6.5);
    const walk = (st) => { let left = t, j = i; const mid = []; for (;;) { const k = (j + st + n) % n, d = dir(P[j], P[k]); const room = sharp[k] ? d[2] * 0.45 : d[2]; if (left < room - 0.3 || sharp[k]) { const q = Math.min(left, room); return { q: [P[j][0] + d[0] * q, P[j][1] + d[1] * q], mid }; } left -= d[2]; cut.add(k); mid.push(P[k]); j = k; } };
    const A = walk(-1), B = walk(1), wt = Math.sin(sharp[i] / 2), pts = [], m = sharp[i] < 2 ? 6 : 4;
    for (let k = 0; k <= m; k++) { const u = k / m, a = (1 - u) * (1 - u), b = 2 * u * (1 - u) * wt, c = u * u, s = a + b + c; pts.push([(A.q[0] * a + V[0] * b + B.q[0] * c) / s, (A.q[1] * a + V[1] * b + B.q[1] * c) / s]); }
    corner.set(i, pts); bits.push([...pts, ...B.mid.slice().reverse(), V, ...A.mid]);
  }
  for (let i = 0; i < n; i++) if (corner.has(i)) out.push(...corner.get(i)); else if (!cut.has(i)) out.push(P[i]);
  return { loop: clean(out), bits };
}
/** Same loop moved d metres inwards. */
function inset(P, d) {
  const k = area(P) > 0 ? 1 : -1, n = P.length;
  return P.map((p, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n], N = (u, v) => { const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [(-k * (v[1] - u[1])) / l, (k * (v[0] - u[0])) / l]; }, u = N(a, p), v = N(p, b), q = 1 + u[0] * v[0] + u[1] * v[1]; return [p[0] + ((u[0] + v[0]) / q) * d, p[1] + ((u[1] + v[1]) / q) * d]; });
}
const nearest = (P, p) => { let best = null, bd = 1e9; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1))), q = [a[0] + dx * t, a[1] + dz * t], d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2; if (d < bd) { bd = d; best = q; } } return best; };
/** Cut the plane along the outlines of all polygons and label every piece: label(x, z) → name or null. Returns [{ label, pts }]. */
function carve(polys, label) {
  const E = []; for (const P of polys) for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if (Math.abs(a[0] - b[0]) > 1e-5) E.push(a[0] < b[0] ? [...a, ...b] : [...b, ...a]); }
  const X = new Set(), add = (x) => X.add(Math.round(x * 1e4) / 1e4), at = (e, x) => e[1] + ((e[3] - e[1]) * (x - e[0])) / (e[2] - e[0]);
  for (const P of polys) for (const p of P) add(p[0]);
  for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) { const a = E[i], b = E[j], x0 = Math.max(a[0], b[0]), x1 = Math.min(a[2], b[2]); if (x1 - x0 < 1e-3) continue; const d0 = at(a, x0) - at(b, x0), d1 = at(a, x1) - at(b, x1); if (d0 * d1 < -1e-9) add(x0 + ((x1 - x0) * d0) / (d0 - d1)); }
  const xs = [...X].sort((a, b) => a - b), done = []; let open = new Map();
  for (let i = 0; i + 1 < xs.length; i++) {
    const xa = xs[i], xb = xs[i + 1], xm = (xa + xb) / 2, now = new Map(); if (xb - xa < 2e-4) continue;
    const A = E.map((e, k) => [e, k]).filter(([e]) => e[0] <= xm && e[2] >= xm).sort((p, q) => at(p[0], xm) - at(q[0], xm));
    for (let j = 0; j + 1 < A.length; j++) {
      const z0 = at(A[j][0], xm), z1 = at(A[j + 1][0], xm); if (z1 - z0 < 1e-4) continue; const l = label(xm, (z0 + z1) / 2); if (!l) continue;
      const key = `${A[j][1]}|${A[j + 1][1]}|${l}`, o = open.get(key); if (o) { o.xb = xb; now.set(key, o); open.delete(key); } else now.set(key, { label: l, xa, xb, lo: A[j][0], hi: A[j + 1][0] });
    }
    done.push(...open.values()); open = now;
  }
  done.push(...open.values());
  return done.map((t) => ({ label: t.label, pts: clean([[t.xa, at(t.hi, t.xa)], [t.xb, at(t.hi, t.xb)], [t.xb, at(t.lo, t.xb)], [t.xa, at(t.lo, t.xa)]]) })).filter((t) => t.pts.length > 2 && Math.abs(area(t.pts)) > 1e-3);
}
const circle = (x, z, r, n = 18) => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.2832 + 0.1) * r, z + Math.sin((i / n) * 6.2832 + 0.1) * r]);
const blobP = (x, z, rx, rz, k) => Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 6.2832 + 0.07, q = 1 + 0.16 * Math.sin(a * 2 + k) + 0.1 * Math.sin(a * 3 + k * 2); return [x + Math.cos(a) * rx * q, z + Math.sin(a) * rz * q]; });
/** Smooth line through points, about `st` metres per piece. */
function spline(P, st = 4.5) {
  const out = []; for (let i = 0; i + 1 < P.length; i++) { const p0 = P[Math.max(0, i - 1)], a = P[i], b = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / st)); for (let k = 0; k < n; k++) { const t = k / n, f = (q) => 0.5 * (2 * a[q] + (b[q] - p0[q]) * t + (2 * p0[q] - 5 * a[q] + 4 * b[q] - p3[q]) * t * t + (3 * a[q] - p0[q] - 3 * b[q] + p3[q]) * t * t * t); out.push([f(0), f(1)]); } }
  out.push(P[P.length - 1]); return out;
}
/** Both sides of a line, w wide: { poly, left, right, line }. axis = direction its ends are cut square to ([ux,uz] per end). */
function ribbon(line, w, e0, e1) {
  const n = line.length, l = [], r = [];
  for (let i = 0; i < n; i++) { const a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)]; let d = [b[0] - a[0], b[1] - a[1]]; if (!i && e0) d = e0; if (i === n - 1 && e1) d = e1; const q = Math.hypot(...d), N = [-d[1] / q, d[0] / q]; l.push([line[i][0] - (N[0] * w) / 2, line[i][1] - (N[1] * w) / 2]); r.push([line[i][0] + (N[0] * w) / 2, line[i][1] + (N[1] * w) / 2]); }
  return { poly: [...l, ...r.slice().reverse()], left: l, right: r, line };
}

// ---------------------------------------------------------------- plan of blocks and street pieces
const XB = [], ZB = [[-160, -125.5], [-118.5, -48.5], [48.5, 118.5], [125.5, 160]];
{ const c = [-480, ...XC, 480]; for (let i = 0; i < c.length; i += 2) XB.push([c[i], c[i + 1]]); }
const isSt = (x0) => x0 === 110.5;
function blocks() {
  const cap = CAP(-11), cap3 = CAP(-14), out = [];
  const add = (x0, x1, z0, z1, kind) => {
    const P = clip(rect(x0, x1, z0, z1), cap); if (P.length < 3 || Math.abs(area(P)) < 12) return;
    out.push({ x0, x1, z0, z1, kind, P, I: clip(rect(x0 + 3.5, x1 - 3.5, z0 + 3.5, z1 - 3.5), cap3) });
  };
  for (const [x0, x1] of XB) for (const [z0, z1] of ZB) { if (isSt(x0) && z0 > 0) continue; add(x0, x1, z0, z1, x0 === 7.5 && z0 === -118.5 ? 'site' : 'city'); }
  add(110.5, 219.5, 48.5, 160, 'stadium'); add(-480, -7.5, -33.5, 33.5, 'park'); add(7.5, 480, -33.5, 33.5, 'park');
  return out;
}
/** Straight street pieces between junctions: { ax, c, h, a, b } (ax = direction it runs in, h = half asphalt width). */
export const LEGS = (() => {
  const out = [], run = (ax, c, h, stops) => { for (let i = 0; i + 1 < stops.length; i++) if (stops[i + 1][0] - stops[i][1] > 4 && !stops[i].gap) out.push({ ax, c, h, a: stops[i][1], b: stops[i + 1][0] }); };
  const zr = (x) => Math.min(zAt(Math.abs(x) + 3.5, Ri), zAt(x, Ri));
  for (const c of [-41, 41]) { const e = xAt(48.5, Ri); run('x', c, 7.5, [[0, -e], ...[...NS, 0].sort((a, b) => a - b).map((x) => (x ? [x - 3.5, x + 3.5] : [-7.5, 7.5])), [e, 0]]); }
  for (const c of [-122, 122]) { const e = xAt(125.5, Ri), st = [[0, -e], ...[...NS, 0].sort((a, b) => a - b).filter((x) => Math.abs(x) < e).map((x) => (x ? [x - 3.5, x + 3.5] : [-7.5, 7.5])), [e, 0]]; if (c > 0) st.find((q) => q[0] === 103.5).gap = true; run('x', c, 3.5, st); }
  for (const x of NS) { const e = zr(x), far = Math.abs(x) + 3.5 - L > xAt(118.5, Ri) - L; run('z', x, 3.5, far ? [[0, 48.5], [e, 0]] : [[0, 48.5], [118.5, 125.5], [e, 0]]); run('z', x, 3.5, far ? [[0, -e], [-48.5, 0]] : [[0, -e], [-125.5, -118.5], [-48.5, 0]]); }
  run('z', 0, 7.5, [[0, -149], [-125.5, -118.5], [-48.5, -33.5], [33.5, 48.5], [118.5, 125.5], [149, 0]]);
  return out;
})();
/** Where streets open into the ring: [[s0, s1], ...] along s. */
const MOUTHS = (() => {
  const m = []; for (const x of [...NS, 0]) for (const k of [-1, 1]) { const h = x ? 3.5 : 7.5, a = sOf(x - h, k * zAt(x - h, Ri)), b = sOf(x + h, k * zAt(x + h, Ri)); m.push([Math.min(a, b), Math.max(a, b)]); }
  for (const [p, q] of [[33.5, 48.5], [118.5, 125.5]]) for (const kx of [-1, 1]) for (const kz of [-1, 1]) { const a = sOf(kx * xAt(p, Ri), kz * p), b = sOf(kx * xAt(q, Ri), kz * q); m.push([Math.min(a, b), Math.max(a, b)]); }
  m.sort((a, b) => a[0] - b[0]); const out = []; for (const q of m) { const l = out[out.length - 1]; if (l && q[0] - l[1] < 18) l[1] = Math.max(l[1], q[1]); else out.push(q.slice()); } return out;
})();

// ---------------------------------------------------------------- park plan
const GATES = [-372, -192, 107, 223], PARKS = [   // my lawns between the neighbours' rectangles
  { x0: -410, x1: -325, main: [[-410, 0], [-396, -3], [-384, -2], [-372, 0], [-358, 4], [-342, 3], [-325, 0]], disc: [[-372, 0, 6.5]], more: [[[-372, -30], [-371, -16], [-372, 0], [-373, 16], [-372, 30]]] },
  { x0: -215, x1: -165, main: [[-215, 0], [-204, 1.5], [-192, 0], [-178, -1.5], [-165, 0]], disc: [[-192, 0, 6]], more: [[[-192, -30], [-193, -15], [-192, 0], [-191, 15], [-192, 30]]] },
  { x0: -55, x1: -11, main: [[-55, 0], [-44, 2.5], [-33, 4], [-22, 2.5], [-11, 0]], disc: [[-33, 1.5, 5]], more: [] },
  { x0: 11, x1: 232, main: [[11, 0], [22, 0], [40, 10], [62, 13], [84, 10], [98, 2], [107, 0], [118, -3], [136, -12], [160, -14], [184, -10], [204, -2], [218, 0], [232, 0]], disc: [[107, 0, 9], [26, 0, 4.5]],
    more: [[[22, 0], [40, -10], [62, -13], [84, -10], [98, -2], [107, 0]], [[107, 0], [118, 3], [136, 12], [160, 14], [184, 10], [204, 2], [214, 0]], [[107, -30], [106, -16], [107, 0]], [[107, 0], [108, 16], [107, 30]], [[223, -30], [221, -18], [213, -8], [206, -2]], [[223, 30], [221, 18], [213, 8], [206, 2]]] },
];
for (const p of PARKS) {
  const E = [[1, 0], [1, 0]], N = [[0, 1], [0, 1]];
  p.paths = [ribbon(spline(p.main), 4, ...E), ...p.more.map((m) => { const end = (q) => (Math.abs(q[1]) === 30 ? [0, 1] : null); return ribbon(spline(m), 3.2, end(m[0]), end(m[m.length - 1])); })];
  p.discs = p.disc.map((d) => circle(d[0], d[1], d[2], 20)); void N;
}
const onPath = (p, x, z) => p.paths.some((q) => inside(q.poly, x, z)) || p.discs.some((d) => inside(d, x, z));

// ---------------------------------------------------------------- build
const up = [0, 1, 0];
function line(b, ax, az, bx, bz, w, y, o) { const l = Math.hypot(bx - ax, bz - az) || 1, rx = (-(bz - az) / l) * (w / 2), rz = ((bx - ax) / l) * (w / 2); b.quad([ax - rx, y, az - rz], [ax + rx, y, az + rz], [bx + rx, y, bz + rz], [bx - rx, y, bz - rz], o); }
const WH = { c: C.white, shadow: false }, YE = { c: C.yellow, shadow: false }, AS = { c: C.asphalt, t: 'asphalt' }, WALK = { c: C.walk, t: 'sidewalk' };

export function build(w) {
  w.data.groundY = groundY;
  streets(w); ringStreet(w); for (const B of blocks()) block(w, B); parkGround(w); eastPaving(w); grove(w); paint(w);
}

/** Street surface with soft dark gutters. */
function streets(w) {
  const cap = CAP(-11), cols = [...NS.map((c) => [c - 3.5, c + 3.5]), [-7.5, 7.5]], big = XC, o = AS;
  const piece = (x0, x1, z0, z1) => {
    const P = clip(rect(x0, x1, z0, z1), cap); if (P.length < 3) return; const x = (Math.max(x0, -460) + Math.min(x1, 460)) / 2, z = (Math.max(z0, -150) + Math.min(z1, 150)) / 2, b = w.base(x, z);
    b.poly(P, 0, o);
  };
  const leg = (ax, c, h, a, b) => {            // rectangle a..b along ax: middle + two shaded gutters
    const g = 0.9, q = 3.5, F = (u, v, k) => [ax === 'x' ? [u, 0, v] : [v, 0, u], k], B = w.base(ax === 'x' ? (a + b) / 2 : c, ax === 'x' ? c : (a + b) / 2), n = Math.max(1, Math.round((b - a) / 64)), us = [a, a + q]; for (let i = 1; i < n; i++) us.push(a + ((b - a) * i) / n); us.push(b - q, b);
    const V = [-h, -h + g, h - g, h], id = us.map((u, i) => V.map((v, j) => { const [p] = F(u, c + v), edgeK = (j === 0 || j === 3) && i > 0 && i < us.length - 1 ? 0.72 : 1; return B.vert(p, up, p[0] / 8, -p[2] / 8, o, edgeK); }));
    for (let i = 0; i + 1 < us.length; i++) for (let j = 0; j < 3; j++) { const A = id[i][j], B1 = id[i + 1][j], C1 = id[i + 1][j + 1], D = id[i][j + 1]; if (ax === 'x') { B.tri(D, C1, B1).tri(D, B1, A); } else B.tri(A, B1, C1).tri(A, C1, D); }
  };
  const ends = xAt(48.5, Ri);
  for (const s of [-1, 1]) {                  // the two long avenues
    const z = s * 41, xs = [-ends, ...big, ends]; for (let i = 0; i + 1 < xs.length; i++) { const open = i % 2 === 1; if (open) piece(xs[i], xs[i + 1], Math.min(s * 33.5, s * 48.5), Math.max(s * 33.5, s * 48.5)); else leg('x', z, 7.5, xs[i], xs[i + 1]); }
    for (const k of [-1, 1]) piece(k < 0 ? -480 : ends, k < 0 ? -ends : 480, Math.min(s * 33.5, s * 48.5), Math.max(s * 33.5, s * 48.5));
    // 14 m rows
    const e2 = xAt(125.5, Ri), x2 = big.filter((x) => Math.abs(x) < e2), z0 = Math.min(s * 118.5, s * 125.5), z1 = Math.max(s * 118.5, s * 125.5), X = [-e2, ...x2, e2];
    for (let i = 0; i + 1 < X.length; i++) { if (i % 2) piece(X[i], X[i + 1], z0, z1); else if (!(s > 0 && X[i] === 110.5)) leg('x', s * 122, 3.5, X[i], X[i + 1]); }
    for (const k of [-1, 1]) piece(k < 0 ? -480 : e2, k < 0 ? -e2 : Math.min(480, 401.5), z0, z1);
  }
  for (const [x0, x1] of cols) for (const s of [-1, 1]) {
    const c = (x0 + x1) / 2, h = (x1 - x0) / 2, e = Math.min(zAt(Math.abs(x0), Ri), zAt(Math.abs(x1), Ri)), far = e < 118.5, S = (a, b) => (s > 0 ? [a, b] : [-b, -a]);
    if (far) { leg('z', c, h, ...S(48.5, e)); piece(x0, x1, ...S(e, 160)); } else { leg('z', c, h, ...S(48.5, 118.5)); if (e - 125.5 > 8) leg('z', c, h, ...S(125.5, e)); else piece(x0, x1, ...S(125.5, e)); if (Math.abs(x1) > L || Math.abs(x0) > L) piece(x0, x1, ...S(e, 160)); }
  }
  leg('z', 0, 7.5, -33.5, 33.5);
  // under-layer against pinholes
  const u = { c: 0x55575d, t: 'asphalt', shadow: false }, U = (x0, x1, z0, z1) => w.base((x0 + x1) / 2, (z0 + z1) / 2).poly(rect(x0, x1, z0, z1), -0.15, u);
  for (const s of [-1, 1]) { U(-452, 452, Math.min(s * 33, s * 49), Math.max(s * 33, s * 49)); U(-392, s > 0 ? 112 : 392, Math.min(s * 118, s * 126), Math.max(s * 118, s * 126)); for (const c of NS) U(c - 4, c + 4, s > 0 ? 49 : -zAt(Math.abs(c) + 4, 150), s > 0 ? zAt(Math.abs(c) + 4, 150) : -49); } U(218, 392, 118, 126); for (const [a, b] of [[-150, -126], [-118, -49], [-33, 33], [49, 118], [126, 150]]) U(-8, 8, a, b);
}

function ringStreet(w) {
  // across: kerb line of the blocks, gutter, crown, gutter, sea-side kerb face, kerb top, sidewalk up to the wall
  const n = SS.length, M = MOUTHS, inMouth = (s) => M.some(([a, b]) => s > a - 4 && s < b + 4);
  const R = (d, y, o, k) => ({ d, y, o, k });
  const rows = [[R(-11, 0, AS, 0.74), R(-10, 0, AS, 1), R(-4.5, 0, AS, 1), R(-3.5, 0, AS, 0.7)]];
  for (let i = 0; i < n; i++) {
    const s0 = SS[i], s1 = i + 1 < n ? SS[i + 1] : SS[0] + PER, mid = (s0 + s1) / 2, pm = ring(mid, REF), b = w.base(...pm);
    const g = (s) => (inMouth(s) ? 1 : 0.74);
    for (const r of rows) for (let j = 0; j + 1 < r.length; j++) {
      const A = r[j], B = r[j + 1], V = (s, q) => { const p = ring(s, q.d), k = q.d === -11 ? g(s) : q.k; return b.vert([p[0], q.y, p[1]], up, p[0] / 8, -p[1] / 8, q.o, k); };
      const a = V(s0, A), c = V(s1, A), d = V(s1, B), e = V(s0, B); b.tri(a, e, d).tri(a, d, c);      // s runs counter-clockwise, d outwards
    }
    const q = (d, y, s) => { const p = ring(s, d); return [p[0], y, p[1]]; }, p0 = onOutline(REF, s0), p1 = onOutline(REF, s1);
    const face = (d0, y0, d1, y1, o, k0, nrm) => { const U = (s) => s / 3, v = (s, d, y, k, p) => b.vert(q(d, y, s), nrm(p), U(s), (d + 20) / 3, o, k); const a = v(s0, d0, y0, k0, p0), c = v(s1, d0, y0, k0, p1), e = v(s1, d1, y1, 1, p1), f = v(s0, d1, y1, 1, p0); b.tri(a, e, c).tri(a, f, e); };
    const CU = { c: C.curb, t: 'concrete' }, inw = (p) => [-p.nx, 0, -p.nz], bev = (p) => [-p.nx * 0.7, 0.7, -p.nz * 0.7];
    face(-3.5, -0.1, -3.5, K - 0.05, CU, 0.62, inw); face(-3.5, K - 0.05, -3.43, K, CU, 1, bev); face(-3.43, K, -3.12, K, CU, 1, () => up); face(-3.12, K, -0.5, K, WALK, 1, () => up);
    const un = (d, s) => { const p = ring(s, d); return [p[0], -0.15, p[1]]; }; b.quad(un(-3, s0), un(-3, s1), un(-11.6, s1), un(-11.6, s0), { c: 0x55575d, t: 'asphalt', shadow: false });
  }
}

function block(w, B) {
  const { loop, bits } = roundCorners(B.P, 3.2), n = loop.length, l1 = inset(loop, 0.06), l2 = inset(loop, 0.38), sgn = area(loop) > 0 ? 1 : -1, cx = (Math.max(B.x0, -440) + Math.min(B.x1, 440)) / 2, cz = (Math.max(B.z0, -145) + Math.min(B.z1, 145)) / 2;
  for (const q of bits) w.base(q[0][0], q[0][1]).poly(q, 0, AS);
  const small = B.I.length < 3 || Math.abs(area(B.I)) < 30, inner = small ? null : l2.map((p) => nearest(B.I, p));
  const CU = { c: C.curb, t: 'concrete' }; let u = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, N = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(sgn * (b[1] - a[1])) / l, 0, (-sgn * (b[0] - a[0])) / l]; };     // outwards
    const pr = loop[(i + n - 1) % n], nx = loop[(j + 1) % n], e = N(loop[i], loop[j]), mix = (a, c) => { if (a[0] * c[0] + a[2] * c[2] < 0.6) return c; const q = [a[0] + c[0], 0, a[2] + c[2]], l = Math.hypot(q[0], q[2]); return [q[0] / l, 0, q[2] / l]; }, n0 = mix(N(pr, loop[i]), e), n1 = mix(N(loop[j], nx), e), len = Math.hypot(loop[j][0] - loop[i][0], loop[j][1] - loop[i][1]);
    const b = w.base((loop[i][0] + loop[j][0]) / 2, (loop[i][1] + loop[j][1]) / 2);
    const strip = (P, yp, Q, yq, o, kp, nn) => { const at = (p, y, N2, uu, v, k) => b.vert([p[0], y, p[1]], N2, uu, v, o, k), W = !nn; const a = at(P[i], yp, W ? up : nn(n0), W ? P[i][0] / 3 : u / 4, W ? -P[i][1] / 3 : 0, kp), c = at(P[j], yp, W ? up : nn(n1), W ? P[j][0] / 3 : (u + len) / 4, W ? -P[j][1] / 3 : 0, kp), d = at(Q[j], yq, W ? up : nn(n1), W ? Q[j][0] / 3 : (u + len) / 4, W ? -Q[j][1] / 3 : 0.1, 1), f = at(Q[i], yq, W ? up : nn(n0), W ? Q[i][0] / 3 : u / 4, W ? -Q[i][1] / 3 : 0.1, 1); if (sgn > 0) b.tri(a, d, c).tri(a, f, d); else b.tri(a, c, d).tri(a, d, f); };
    strip(loop, -0.1, loop, K - 0.05, CU, 0.6, (q) => q); strip(loop, K - 0.05, l1, K, CU, 1, (q) => [q[0] * 0.7, 0.7, q[2] * 0.7]); strip(l1, K, l2, K, CU, 1, () => up);
    if (inner) strip(l2, K, inner, K, WALK, 1);
    u += len;
  }
  if (small) { w.base(cx, cz).poly(l2, K, WALK); return; }
  const I = clean(inner), step = (pts, y0 = -0.1) => { for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; const B1 = w.base((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), o = { c: C.curb, t: 'concrete', ao0: 0.6 }; if (area(pts) < 0) B1.quad([b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], K, a[1]], [b[0], K, b[1]], { ...o }); else B1.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], K, b[1]], [a[0], K, a[1]], o); } };
  B.inner = I;
  if (B.kind === 'park' || B.kind === 'site') { step(I); return; }
  if (B.kind === 'stadium') { step(rect(ST.x0, ST.x1, ST.z0, ST.z1).map(([x, z]) => [x, z])); blockFloor(w, B, clip(I, rect(ST.x0, ST.x1, ST.z1, 160))); return; }
  blockFloor(w, B, I);
}

const PAVES = [{ c: 0xbdb3a1, t: 'cobble' }, { c: 0xb9b2a4, t: 'concrete' }, { c: 0xc3b7a2, t: 'sidewalk' }, { c: 0xb8a88e, t: 'cobble' }];
function blockFloor(w, B, I) {
  const r = rng(Math.round(B.x0 * 7 + B.z0 * 3 + 5000)), lots = LOTS.filter((l) => l.x1 > B.x0 && l.x0 < B.x1 && l.z1 > B.z0 && l.z0 < B.z1), pave = PAVES[Math.floor(r() * PAVES.length)], x = (Math.max(B.x0, -440) + Math.min(B.x1, 440)) / 2, z = (B.z0 + B.z1) / 2;
  const curved = I.some((p) => Math.abs(p[0]) > L + 12 && edge(p[0], p[1]) > -14.8) && Math.abs(x) > 320;
  if (!curved) { w.base(x, z).poly(I, K, pave); return; }
  // round ends of the city: small lawns where no building fits
  const keep = lots.map((l) => rect(l.x0 - 2, l.x1 + 2, l.z0 - 2, l.z1 + 2)), lawn = inset(I, 1.2);
  for (const t of carve([I, lawn, ...keep], (a, c) => (!inside(I, a, c) ? null : inside(lawn, a, c) && !keep.some((q) => inside(q, a, c)) ? 'lawn' : 'pave'))) w.base(...t.pts[0]).poly(t.pts, K, t.label === 'lawn' ? { c: C.grass, t: 'grass' } : pave);
  w.base(x, z).poly(I, K - 0.15, { c: 0x8f8a78, t: 'dirt', shadow: false });
}

function parkGround(w) {
  const r = rng(411);
  for (const p of PARKS) {
    const R = rect(p.x0, p.x1, -30, 30), bl = []; for (let x = p.x0 + 14; x < p.x1 - 8; x += 24 + r() * 10) { bl.push([blobP(x, -18 + r() * 8, 9 + r() * 4, 6 + r() * 4, r() * 6), 'dark']); bl.push([blobP(x + 8, 16 - r() * 6, 8 + r() * 4, 6 + r() * 4, r() * 6), 'light']); }
    const lab = (x, z) => { if (!inside(R, x, z)) return null; if (onPath(p, x, z)) return 'path'; const q = bl.find((k) => inside(k[0], x, z)); return q ? q[1] : 'grass'; };
    const look = { path: { c: C.path, t: 'cobble' }, grass: { c: C.grass, t: 'grass' }, dark: { c: C.grassDark, t: 'grass' }, light: { c: C.grassLight, t: 'grass' } };
    for (const t of carve([R, ...p.paths.map((q) => q.poly), ...p.discs, ...bl.map((q) => q[0])], lab)) w.base(...t.pts[0]).poly(t.pts, 0, look[t.label]);
    w.base((p.x0 + p.x1) / 2, 0).poly(R, -0.15, { c: C.grassDark, t: 'grass', shadow: false });
    // low stone edging along the paths (near)
    const edging = (P, closed) => { for (let i = 0; i + (closed ? 0 : 1) < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; if (Math.abs(m[1]) > 29.3 || m[0] < p.x0 + 0.5 || m[0] > p.x1 - 0.5) continue; const o1 = onPath(p, m[0] + nx * 0.25, m[1] + nz * 0.25), o2 = onPath(p, m[0] - nx * 0.25, m[1] - nz * 0.25); if (o1 === o2) continue; const B = w.near(...m), c = { c: C.kerb, t: 'stone', shadow: false }; B.bar([a[0], 0.02, a[1]], [b[0], 0.02, b[1]], 0.26, { h: 0.16, ends: false, ...c }); } };
    for (const q of p.paths) { edging(q.left); edging(q.right); } for (const d of p.discs) edging(d, true);
  }
  // ramps from the avenue sidewalks (0.18) down to the paths at every gate
  for (const x of GATES) for (const s of [-1, 1]) ramp(w, x, s * 30, 0, -s, 3.2);
  ramp(w, -11, 0, -1, 0, 4); ramp(w, 11, 0, 1, 0, 4);
}
function ramp(w, x, z, dx, dz, wd) { const rx = -dz * (wd / 2), rz = dx * (wd / 2), b = w.base(x + dx, z + dz), o = { c: C.path, t: 'cobble' }, L2 = 1.6; b.quad([x - rx, K, z - rz], [x + rx, K, z + rz], [x + rx + dx * L2, 0.015, z + rz + dz * L2], [x - rx + dx * L2, 0.015, z - rz + dz * L2], o); for (const k of [-1, 1]) { const A = [x + rx * k, 0, z + rz * k], B = [x + rx * k + dx * L2, 0, z + rz * k + dz * L2], T = [x + rx * k, K, z + rz * k]; const i = b.vert(A, [Math.sign(rx * k), 0, Math.sign(rz * k)], 0, 0, o), j = b.vert(B, [Math.sign(rx * k), 0, Math.sign(rz * k)], 0.5, 0, o), q = b.vert(T, [Math.sign(rx * k), 0, Math.sign(rz * k)], 0, 0.1, o); k > 0 ? b.tri(i, j, q) : b.tri(j, i, q); } }

function eastPaving(w) {                      // x 298 .. the ring, round the giant tower
  const cap = CAP(-14), R = clip(rect(298, 480, -30, 30), cap), T = rect(330, 390, -30, 30), bands = [rect(298, 330, -3, 3), rect(309, 311.5, -30, 30), rect(322, 324.5, -30, 30), rect(392, 395, -30, 30), rect(395, 470, -3, 3), rect(424, 427, -30, 30)], disc = circle(440, 0, 7.5, 24), disc2 = circle(440, 0, 5, 24);
  const beds = [rect(300.5, 306.5, -26, -9), rect(300.5, 306.5, 9, 26), rect(431, 437, -24, -12), rect(431, 437, 12, 24)];
  for (const t of carve([R, T, ...bands, disc, disc2, ...beds], (x, z) => (!inside(R, x, z) ? null : inside(T, x, z) ? 'tower' : beds.some((b) => inside(b, x, z)) ? 'bed' : inside(disc2, x, z) ? 'warm' : inside(disc, x, z) ? 'band' : bands.some((b) => inside(b, x, z)) ? 'band' : 'slab')))
    w.base(...t.pts[0]).poly(t.pts, 0, { tower: { c: 0xb9b2a5, t: 'concrete' }, bed: { c: C.grass, t: 'grass' }, warm: { c: 0xd9a877, t: 'cobble' }, band: { c: 0xd8c6a4, t: 'cobble' }, slab: { c: 0xc2bcb0, t: 'sidewalk' } }[t.label]);
  w.base(360, 0).poly(R, -0.15, { c: 0x9d988d, t: 'concrete', shadow: false });
  for (const b of beds) frame(w, b, 0.3);
}
function frame(w, P, h) { for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4], x = a[0] === b[0]; w.base(a[0], a[1]).box((a[0] + b[0]) / 2, -0.02, (a[1] + b[1]) / 2, x ? 0.4 : Math.abs(b[0] - a[0]) + 0.4, h, x ? Math.abs(b[1] - a[1]) - 0.4 : 0.4, { c: C.kerb, t: 'stone', bevel: 0.07, no: 'b' }); } w.solid(P[0][0] - 0.2, 0, P[0][1] - 0.2, P[2][0] + 0.2, h - 0.02, P[2][1] + 0.2); }

// west end of the band: jungle grove with the way up to the station (stairs by monorail.js, foot at x = -418)
const GROVE = { path: [[-426, -5], [-410, -2], [-410, 2], [-426, 5]], yard: circle(-421, 0, 8, 20) };
function grove(w) {
  const R = clip(rect(-480, -410, -30, 30), CAP(-14)), side = [ribbon(spline([[-421, -5], [-428, -14], [-440, -19], [-452, -16.5]]), 2.6, null, null).poly, ribbon(spline([[-421, 5], [-428, 14], [-440, 19], [-452, 16.5]]), 2.6, null, null).poly], bl = [blobP(-436, -8, 9, 5, 1), blobP(-420, 21, 7, 6, 3), blobP(-420, -21, 7, 6, 5), blobP(-438, 9, 9, 4, 2)];
  for (const t of carve([R, GROVE.path, GROVE.yard, ...side, ...bl], (x, z) => (!inside(R, x, z) ? null : inside(GROVE.path, x, z) || inside(GROVE.yard, x, z) ? 'yard' : side.some((s) => inside(s, x, z)) ? 'trail' : bl.some((s) => inside(s, x, z)) ? 'dark' : 'grass')))
    w.base(...t.pts[0]).poly(t.pts, 0, { yard: { c: C.path, t: 'cobble' }, trail: { c: 0xb08e62, t: 'dirt' }, dark: { c: 0x4f8538, t: 'grass' }, grass: { c: C.jungle, t: 'grass' } }[t.label]);
  w.base(-430, 0).poly(R, -0.15, { c: C.jungle, t: 'grass', shadow: false });
}

// ---------------------------------------------------------------- paint on the asphalt, covers, patches
function paint(w) {
  const r = rng(90);
  // near: 2.5 cm above the asphalt; the same marks again for far away, higher up so they never flicker
  const both = (x, z, fn) => { fn(w.near(x, z), 0.025); fn(w.far(x, z), 0.11); };
  const zebra = (x, z, dx, dz, width) => both(x, z, (b, y) => { const rx = -dz, rz = dx, n = Math.floor((width - 0.7) / 1.1), o = (n - 1) / 2; for (let i = 0; i < n; i++) { const k = (i - o) * 1.1, X = x + rx * k, Z = z + rz * k; line(b, X - dx * 1.5, Z - dz * 1.5, X + dx * 1.5, Z + dz * 1.5, 0.56, y, WH); } });
  const bar = (x0, z0, x1, z1, wd, o) => both((x0 + x1) / 2, (z0 + z1) / 2, (b, y) => line(b, x0, z0, x1, z1, wd, y, o));
  const dashes = (f, a, b, on, off, wd, o) => { const n = Math.floor((b - a + off) / (on + off)); if (n < 1) return; const st = (b - a - n * on - (n - 1) * off) / 2; for (let i = 0; i < n; i++) { const p = f(a + st + i * (on + off)), q = f(a + st + i * (on + off) + on); bar(p[0], p[1], q[0], q[1], wd, o); } };
  for (const g of LEGS) {
    const P = (u, v) => (g.ax === 'x' ? [u, g.c + v] : [g.c - v, u]), D = g.ax === 'x' ? [1, 0] : [0, 1], len = g.b - g.a, big = g.h > 5;      // v = to the right of the + direction
    const midPark = g.ax === 'z' && g.c === 0 && g.a === -33.5, gap = 7;
    const two = len > 16; for (const [u, k] of two ? [[g.a + 3.2, -1], [g.b - 3.2, 1]] : [[(g.a + g.b) / 2, 0]]) { const c = P(u, 0); zebra(c[0], c[1], D[0], D[1], g.h * 2); if (k) { const p = P(u - k * 2.4, k * 0.25), q = P(u - k * 2.4, k * (g.h - 0.35)); bar(p[0], p[1], q[0], q[1], 0.4, WH); } }
    if (!two) continue;
    const a = g.a + gap, b = g.b - gap, cuts = midPark ? [[a, -5], [5, b]] : [[a, b]];
    if (midPark) { const c = P(0, 0); zebra(c[0], c[1], D[0], D[1], 15); for (const k of [-1, 1]) { const p = P(-k * 2.6, k * 0.25), q = P(-k * 2.6, k * 7.1); bar(...p, ...q, 0.4, WH); } }
    for (const [x, y] of cuts) { dashes((u) => P(u, 0), x, y, 3, 2.6, 0.2, YE); if (big) for (const v of [-3.75, 3.75]) dashes((u) => P(u, v), x, y, 2.4, 4.2, 0.16, WH); }
    for (const k of [-1, 1]) if (big && len > 34) for (const [v, kind] of [[2, 'left'], [5.6, r() < 0.5 ? 'right' : 'ahead']]) { const e = k > 0 ? g.b : g.a, c = P(e - k * 10.5, k * v); arrow(w.near(...c), c[0], c[1], D[0] * k, D[1] * k, kind); }
    // repairs, manholes, drains
    for (let u = g.a + 9 + r() * 8; u < g.b - 9; u += 15 + r() * 16) {
      const v = (r() < 0.5 ? -1 : 1) * (big ? (r() < 0.5 ? 1.9 : 5.6) : 1.75), c = P(u, v), B = w.near(...c);
      if (r() < 0.45) manhole(B, c[0], 0.02, c[1]); else { const q = 1 + r() * 2.4, z = 0.9 + r() * 1.3, o = { c: r() < 0.6 ? 0x585a61 : 0x7b7d83, t: 'asphalt', shadow: false }, P4 = [[-q, -z / 1.6], [q * 0.8, -z / 2], [q, z / 2], [-q * 0.85, z / 1.8]].map(([a2, b2]) => { const p = P(u + a2, v + b2 * 0.8); return p; }); B.poly(P4, 0.015 + 0.005, o); }
    }
    for (const k of [-1, 1]) for (let u = g.a + 12; u < g.b - 8; u += 34) grate(w, ...P(u, k * (g.h - 0.34)), g.ax);
  }
  // ring street
  const M = MOUTHS, frameAt = (s) => { const p = onOutline(REF, s); return [p.x, p.z, p.nz, -p.nx]; };
  for (let i = 0; i < M.length; i++) {
    const a = M[i][1] + 4.5, b = (i + 1 < M.length ? M[i + 1][0] : M[0][0] + PER) - 4.5; if (b - a < 8) continue;
    for (const [s, k] of [[a + 0.2, -1], [b - 0.2, 1]]) { const [x, z, dx, dz] = frameAt(s); zebra(x, z, dx, dz, 7.5); const f = frameAt(s - k * 2.4), sg = k; const p0 = [f[0] - f[3] * 0.25 * sg, f[1] + f[2] * 0.25 * sg], p1 = [f[0] - f[3] * 3.4 * sg, f[1] + f[2] * 3.4 * sg]; bar(...p0, ...p1, 0.4, WH); }
    dashes((s) => ring(s, REF), a + 4, b - 4, 3, 2.6, 0.2, YE);
    for (let s = a + 10; s < b - 8; s += 20 + r() * 20) { const p = ring(s, REF + (r() < 0.5 ? -1.9 : 1.9)); manhole(w.near(...p), p[0], 0.02, p[1]); }
  }
  // yellow ramps-for-feet where the crossings meet the sidewalks
  const pad = (x, z, dx, dz) => line(w.near(x, z), x - dx * 1.1, z - dz * 1.1, x + dx * 1.1, z + dz * 1.1, 0.7, K + 0.02, { c: 0xe3b24a, t: 'cobble', m: 1.2, shadow: false });
  for (const g of LEGS) if (g.b - g.a > 16) for (const u of [g.a + 3.2, g.b - 3.2]) for (const k of [-1, 1]) { const v = g.h + 0.95, x = g.ax === 'x' ? u : g.c + k * v, z = g.ax === 'x' ? g.c + k * v : u; if (groundY(x, z) > 0.1 && groundY(x + (g.ax === 'x' ? 1 : 0), z + (g.ax === 'x' ? 0 : 1)) > 0.1 && groundY(x - (g.ax === 'x' ? 1 : 0), z - (g.ax === 'x' ? 0 : 1)) > 0.1) pad(x, z, g.ax === 'x' ? 1 : 0, g.ax === 'x' ? 0 : 1); }
  // alleys: gutter down the middle, drains, stains
  for (const A of ALLEYS) {
    const a = LOTS[A.a], b = LOTS[A.b], X = A.ax === 'x', lo = X ? Math.max(a.z0, b.z0) : Math.max(a.x0, b.x0), hi = X ? Math.min(a.z1, b.z1) : Math.min(a.x1, b.x1), c = X ? A.x : A.z, P = (u, v) => (X ? [c + v, u] : [u, c + v]), n = w.near(A.x, A.z);
    line(n, ...P(lo, 0), ...P(hi, 0), 0.5, K + 0.02, { c: 0x8e8779, t: 'cobble', m: 1.2, shadow: false });
    const u = lo + (hi - lo) * (0.3 + r() * 0.4), q = P(u, 0); n.box(q[0], K + 0.01, q[1], 0.75, 0.035, 0.75, { c: C.iron, t: 'metal', m: 0.75, no: 'b', shadow: false });
    for (let i = 0; i < 2; i++) { const s = P(lo + (hi - lo) * r(), (r() < 0.5 ? -1 : 1) * (1.2 + r() * 0.6)), k = 0.4 + r() * 0.5; n.disc(s[0], K + 0.02, s[1], k, { seg: 9, rx: 1.3, c: r() < 0.5 ? 0x7d7567 : 0x948a76, t: 'concrete', shadow: false }); }
  }
}
const manhole = (b, x, y, z) => { b.disc(x, y, z, 0.48, { seg: 12, r0: 0.38, c: 0x83858b, t: 'metal', shadow: false }); b.disc(x, y, z, 0.38, { seg: 12, c: C.iron, t: 'metal', m: 0.5, shadow: false }); };
function grate(w, x, z, ax) { const b = w.near(x, z), a = ax === 'x'; b.box(x, 0.0, z, a ? 1 : 0.46, 0.03, a ? 0.46 : 1, { c: 0x6d7077, t: 'metal', no: 'b', shadow: false }); for (let i = -2; i < 3; i++) line(b, x + (a ? i * 0.18 : -0.16), z + (a ? -0.16 : i * 0.18), x + (a ? i * 0.18 : 0.16), z + (a ? 0.16 : i * 0.18), 0.08, 0.052, { c: 0x2c2e33, shadow: false }); }
function arrow(b, x, z, dx, dz, kind) {          // local frame: -Z is ahead
  b.at(x, 0.025, z, Math.atan2(-dx, -dz), () => {
    const y = 0, p = (P) => b.poly(P, y, WH);
    if (kind === 'ahead') { p([[-0.11, 1.6], [0.11, 1.6], [0.11, -0.5], [-0.11, -0.5]]); p([[-0.45, -0.5], [0.45, -0.5], [0, -1.6]]); return; }
    const k = kind === 'left' ? -1 : 1; p([[-0.11, 1.6], [0.11, 1.6], [0.11, 0.1], [-0.11, -0.12]].map(([a, c]) => [a * k, c])); p([[-0.11, -0.12], [0.11, 0.1], [0.5, 0.1], [0.5, -0.12]].map(([a, c]) => [a * k, c])); p([[0.5, 0.45], [0.5, -0.47], [1.25, -0.01]].map(([a, c]) => [a * k, c]));
  });
}

// ---------------------------------------------------------------- street furniture, trees
export function dress(w) {
  const r = rng(2024), face = (dx, dz) => Math.atan2(dx, dz), used = [];
  const put = (n, x, z, ry, s = 1, o) => w.put(n, x, groundY(x, z), z, ry, s, o), SOL = { solid: false }; void SOL;
  const free = (x, z, d) => used.every((q) => Math.hypot(q[0] - x, q[1] - z) > d);
  // straight kerbs of every street: [start, end, side]
  const cycle = { ave: ['tree', 'bench', 'small', 'tree', 'shop', 'tree', 'small'], st: ['tree', 'small', 'small', 'tree', 'bench'] }; let busN = 0, kS = 0;
  for (const g of LEGS) for (const k of [-1, 1]) {
    const big = g.h > 5, D = g.ax === 'x' ? [1, 0] : [0, 1], O = g.ax === 'x' ? [0, k] : [k, 0], P = (u, v) => (g.ax === 'x' ? [u, g.c + k * v] : [g.c + k * v, u]);       // O = from the street towards the buildings
    const out = face(O[0], O[1]), inn = face(-O[0], -O[1]), a = g.a + 8, b = g.b - 8, v = g.h + 0.85; if (b - a < 6) continue;
    const parkSide = big && g.ax === 'x' && Math.sign(g.c) !== k, rich = big && !parkSide, n = Math.max(1, Math.round((b - a) / (big ? 34 : 42))), st = (b - a) / n, cyc = big ? cycle.ave : cycle.st, bus = big && g.ax === 'x' && !parkSide && b - a > 60 && busN++ % 2 === 0; void D;
    for (let i = 0; i < n; i++) {
      const u = a + st * (i + (k > 0 ? 0.5 : big ? 0.5 : 0.1)); { const p = P(u, v); put('lamp', ...p, inn); }
      for (const q of rich ? [0.25, 0.5, 0.75] : parkSide ? [0.5] : [0.33, 0.68]) {
        const t = u + st * q; if (t > b) continue; const p = P(t, v), kind = cyc[kS++ % cyc.length];
        if (groundY(...p) < 0.1) continue;
        if (bus && i === Math.floor(n / 2) && q === 0.5) { put('bus_stop', ...P(t, v + 0.45), inn); continue; }
        if (kind === 'tree') { if (p[0] < -60 && r() < 0.3) put('palm_small', ...p, r() * 6); else put(r() < 0.82 ? 'tree_small' : 'palm', ...p, r() * 6, 0.9 + r() * 0.2); pit(w, ...p); }
        else if (kind === 'bench') { put('bench', ...P(t, v + 0.1), out); const z = P(t + 1.8, v); if (kS % 2) put('trash', ...z, out); }
        else if (kind === 'shop' && !parkSide) put(kS % 4 ? 'news_stand' : 'fruit_stand', ...P(t, v + 0.35), out);
        else { const s = ['mailbox', 'hydrant', 'planter', 'trash', 'planter'][Math.floor(r() * 5)]; put(s, ...p, s === 'hydrant' ? inn : out); }
      }
    }
  }
  // traffic lights where an avenue meets a street: at the right-hand kerb just before the stop line, arm over the lanes
  for (const g of LEGS) if (g.h > 5 && g.b - g.a > 30) for (const k of [-1, 1]) {
    const e = k > 0 ? g.b : g.a, u = e - k * 5.9, v = k * 8.3, p = g.ax === 'x' ? [u, g.c + v] : [g.c - v, u];
    if (Math.abs(e) > 420 || (g.ax === 'z' && Math.abs(e) > 140) || groundY(...p) < 0.1 || (g.ax === 'x' && Math.abs(e) > 12 && k * Math.sign(g.c) < 0)) continue; put('traffic_light', ...p, g.ax === 'x' ? face(0, -k) : face(k, 0));
  }
  // ring street: lamps at the sea wall, palms at the city side
  for (let i = 0, N = Math.round(PER / 42); i < N; i++) {
    const s = ((i + 0.5) / N) * PER, f = onOutline(REF, s), clear = (q, d) => !MOUTHS.some(([a, b]) => q > a - d && q < b + d); if (clear(s, 2)) put('lamp', ...ring(s, -2.75), face(-f.nx, -f.nz));
    const s2 = s + 21; if (clear(s2, 9)) { const p = ring(s2, -12.95); put(i % 2 ? 'palm' : 'tree_small', ...p, r() * 6, 0.8); pit(w, ...p); } const s3 = s + 10; if (clear(s3, 9) && i % 3 === 0) { const g = onOutline(REF, s3); put('bench', ...ring(s3, -13.2), face(-g.nx, -g.nz)); }
  }
  parkDress(w, r, put, face, free, used);
  // lawns at the round ends
  for (const B of blocks()) if (B.kind === 'city' && B.I.length > 2 && Math.abs((B.x0 + B.x1) / 2) > 320) {
    for (let i = 0, t = 0; i < 260 && t < 16; i++) { const x = B.I[0][0] + (r() - 0.5) * 190, z = B.z0 + r() * (B.z1 - B.z0); if (!inside(inset(B.I, 3), x, z) || LOTS.some((l) => x > l.x0 - 4.5 && x < l.x1 + 4.5 && z > l.z0 - 4.5 && z < l.z1 + 4.5) || !free(x, z, 5.5)) continue; used.push([x, z]); t++; put(['tree_a', 'palm', 'bush', 'tree_b', 'bush_flower', 'palm_small'][t % 6], x, z, r() * 6, 0.8 + r() * 0.3); }
  }
}
function pit(w, x, z) { const b = w.near(x, z), y = groundY(x, z); b.box(x, y, z, 1.2, 0.05, 1.2, { c: C.curb, t: 'concrete', no: 'b', shadow: false }); b.quad([x - 0.5, y + 0.07, z + 0.5], [x + 0.5, y + 0.07, z + 0.5], [x + 0.5, y + 0.07, z - 0.5], [x - 0.5, y + 0.07, z - 0.5], { c: 0x7d5f42, t: 'dirt', shadow: false }); }

/** Clipped hedge along X, centred on x. Big shape, so the park keeps its edge from far away. */
function hedge(w, x, z, l) { w.base(x, z).box(x, 0, z, l, 0.85, 0.75, { c: 0x5f9a45, t: 'leaf', bevel: 0.16, ao0: 0.6, no: 'b' }); w.solid(x - l / 2, 0, z - 0.36, x + l / 2, 0.83, z + 0.36); }

function parkDress(w, r, put, face, free, used) {
  for (const p of PARKS) {
    // fence along both avenues, open at the gates
    for (const s of [-1, 1]) { const n = Math.floor((p.x1 - p.x0) / 3), o = (p.x1 - p.x0 - n * 3) / 2; for (let i = 0; i < n; i++) { const x = p.x0 + o + 1.5 + i * 3; if (GATES.some((g) => Math.abs(g - x) < 3.4)) continue; const gate = GATES.some((g) => g > p.x0 && g < p.x1 && Math.abs(g - x) < 10) || i < 2 || i > n - 3; if (gate) put('fence_park', x, s * 29.6, 0); else if (i % 2) hedge(w, x, s * 29.3, 6.1); else if (GATES.some((g) => Math.abs(g - x + 3) < 10) || i === n - 3) hedge(w, x, s * 29.3, 3); } }
    for (const e of [p.x0, p.x1]) if (Math.abs(e) === 11) for (let i = 0; i < 18; i++) { const z = -28 + 1.5 + i * 3.18; if (Math.abs(z) > 4) put('fence_park', e + Math.sign(e) * 0.5, z, Math.PI / 2); }
    // lamps, benches and flowers along the paths
    for (const q of p.paths) for (let i = 2, d = 0; i < q.line.length - 1; i++) {
      d += Math.hypot(q.line[i][0] - q.line[i - 1][0], q.line[i][1] - q.line[i - 1][1]); if (d < 9) continue; d = 0; const a = q.line[i - 1], b = q.line[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, hw = Math.hypot(q.left[i][0] - q.right[i][0], q.left[i][1] - q.right[i][1]) / 2, side = i % 4 < 2 ? 1 : -1;
      const at = (k) => [q.line[i][0] + nx * side * (hw + k), q.line[i][1] + nz * side * (hw + k)], kind = ['lamp_park', 'bench', 'flowerbed', 'bush_flower'][Math.floor(i / 2) % 4], g = at(kind === 'flowerbed' ? 1.3 : kind === 'bush_flower' ? 1.4 : 0.75);
      if (onPath(p, g[0], g[1]) || Math.abs(g[1]) > 27.5 || g[0] < p.x0 + 1.5 || g[0] > p.x1 - 1.5 || !free(...g, 3)) continue; used.push(g); put(kind, ...g, face(-nx * side, -nz * side));
    }
    // round places: a flower island with a blossom tree in the middle, benches round it
    for (const [x, z, R] of p.disc) { const C1 = R > 8 ? 2.6 : R > 5.5 ? 1.7 : 0; if (C1) { const b = w.base(x, z); b.cyl(x, 0, z, C1 + 0.1, C1, 0.45, { seg: 16, c: C.kerb, t: 'stone', ao0: 0.7, top: { c: C.grassDark, t: 'grass' } }); b.lathe(x, 0.45, z, [[C1 + 0.12, -0.08], [C1 + 0.12, 0.02], [C1 - 0.2, 0.06], [C1 - 0.25, 0]], { seg: 16, c: C.curb, t: 'concrete' }); w.solid(x - C1 * 0.8, 0, z - C1 * 0.8, x + C1 * 0.8, 0.45, z + C1 * 0.8); w.put('tree_blossom', x, 0.45, z, 1, R > 8 ? 1.1 : 0.9); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; w.put('bush_flower', x + Math.cos(a) * C1 * 0.62, 0.45, z + Math.sin(a) * C1 * 0.62, a, 0.6); } } used.push([x, z]);
      if (C1) for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785, q = [x + Math.cos(a) * (R - 0.7), z + Math.sin(a) * (R - 0.7)]; put('bench', ...q, face(-Math.cos(a), -Math.sin(a))); used.push(q); } }
    // trees in loose groups, open lawn kept in the middle of the big ovals
    const want = Math.round((p.x1 - p.x0) / 4); let t = 0;
    for (let i = 0; i < want * 40 && t < want; i++) {
      const x = p.x0 + 4 + r() * (p.x1 - p.x0 - 8), z = (r() < 0.5 ? -1 : 1) * 26.5 * Math.pow(r(), 0.55), near = [[3.6, 0], [-3.6, 0], [0, 3.6], [0, -3.6], [0, 0], [2.5, 2.5], [-2.5, -2.5], [2.5, -2.5], [-2.5, 2.5]].some(([a, b]) => onPath(p, x + a, z + b));
      if (near || Math.sin(x * 0.11 + z * 0.09) < -0.35 || !free(x, z, 6)) continue; used.push([x, z]); t++; put(['tree_a', 'tree_b', 'tree_a', 'tree_blossom', 'tree_b', 'tree_a', 'palm'][Math.floor(r() * 7)], x, z, r() * 6, 0.8 + r() * 0.35);
      if (r() < 0.45) { const a = r() * 6, q = [x + Math.cos(a) * 2.3, z + Math.sin(a) * 2.3]; if (!onPath(p, ...q) && Math.abs(q[1]) < 28) put(r() < 0.5 ? 'bush' : 'fern', ...q, a, 0.9); }
    }
  }
  for (const g of GATES) for (const s of [-1, 1]) for (const k of [-1, 1]) put('planter', g + k * 2.7, s * 29.2, 0);
  // jungle grove at the west end, clear of the station stairs (x -453..-416, |z| < 3.4)
  const R = clip(rect(-480, -410, -30, 30), CAP(-14)), G = inset(R, 2.5), names = ['tree_big', 'palm', 'tree_a', 'banana_plant', 'palm', 'tree_b', 'palm_small', 'banana_plant', 'fern', 'palm']; let t = 0;
  for (let i = 0; i < 1500 && t < 30; i++) { const x = -457 + r() * 46, z = (r() - 0.5) * 56; if (!inside(G, x, z) || Math.hypot(x + 421, z) < 10.5 || (Math.abs(z) < 5.5 && x > -456) || !free(x, z, 4.2)) continue; const n = names[t % names.length]; if (n === 'tree_big' && !free(x, z, 6)) continue; used.push([x, z]); t++; put(n, x, z, r() * 6, n === 'tree_big' ? 0.9 : 0.85 + r() * 0.35); if (t % 2) put(['fern', 'bush', 'rock_b', 'bush_flower'][t % 4], x + 1.6, z + (r() - 0.5) * 2, r() * 6, 0.9); }
  for (const s of [-1, 1]) { put('lamp_park', -413, s * 3.2, 0); put('bench', -420, s * 6.8, face(0, -s)); put('rock_a', -427.5, s * 7.5, s); put('flowerbed', -414.5, s * 5.5, 0); }
  // giant tower forecourt and the east strip
  for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) put('flowerbed', 303.5, s * (11.5 + i * 5), 1.57); put('bench', 313.5, s * 8, face(-1, 0)); put('planter', 326.5, s * 6, 0); put('planter', 326.5, s * 22, 0); put('lamp_park', 316.5, s * 4.6, 0); put('lamp_park', 316.5, s * 25, 0); put('tree_b', 434, s * 15, s, 0.8); put('bench', 440, s * 8.6, face(0, -s)); put('lamp_park', 429, s * 4.6, 0); put('palm', 447, s * 12, 0, 0.9); }
  put('tree_blossom', 440, 0, 0, 1); pit(w, 440, 0);
}
