// All trees, plants and rocks (prefabs only; other modules place them).
// Idea: a crown = a few overlapping lumpy clumps. Each corner gets its colour from where it sits (light top, deep underside)
// and is darkened where clumps meet, so the crown reads as painted volumes. Triangles hidden inside other clumps are dropped.
const TAU = Math.PI * 2;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
import { finer } from '../kit.js';
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v) => Math.max(0, Math.min(1, v)), mid = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const mix = (a, b, t) => { t = clamp(t); const f = (s) => Math.round(lerp((a >> s) & 255, (b >> s) & 255, t)); return (f(16) << 16) | (f(8) << 8) | f(0); };

// [sunny top, deep underside]
const G = { lime: [0xabc956, 0x4c7f36], fresh: [0x8cb84c, 0x396f38], jungle: [0x6ba54a, 0x2b6038], deep: [0x55954c, 0x25533a] };
const PINK = { a: [0xffc9d6, 0xc9708f], b: [0xf7a9c0, 0xb45c82], c: [0xffdde2, 0xd98aa4] };
const BARK = 0x9a6c46, BARK_D = 0x74502f, STEM = 0x6f9a45;

/** Closed lumpy shape: f(direction) → point. Normals are measured from the shape. o.paint(p, n) → [colour, ao, normal?]. o.skip(p) = hidden. */
function ball(b, f, o) {
  const seg = o.puff ? o.seg || 8 : finer(o.seg || 8), rings = o.puff || seg === (o.seg || 8) ? o.rings || 5 : (o.rings || 5) + 3, st = b.vertexCount, m = b.mOf(o), t0 = o.half ? Math.PI * 0.56 : Math.PI, hid = [];
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++) {
    const th = t0 * (1 - i / rings), ph = ((j + (i % 2) * 0.5) / seg) * TAU + (o.turn || 0), d = [Math.sin(th) * Math.cos(ph), Math.cos(th), -Math.sin(th) * Math.sin(ph)]; let p = f(d);
    const ta = norm(Math.abs(d[1]) > 0.9 ? cross(d, [1, 0, 0]) : cross(d, [0, 1, 0])), tb = cross(d, ta), q = (t, k) => f(norm(add(d, t, k)));
    let n = norm(cross(sub(q(ta, 0.12), q(ta, -0.12)), sub(q(tb, 0.12), q(tb, -0.12)))); if (n[0] * d[0] + n[1] * d[1] + n[2] * d[2] < 0) n = [-n[0], -n[1], -n[2]];
    // puffs: every third corner of the net bulges out (and hangs a little), the ones between stay back and dark = leafy clusters. seg must divide by 3
    let kp = 1; if (o.puff) { const pk = (((j % seg) - (i >> 1) - i) % 3 + 3) % 3 === 0 && i > 0 && i < rings, wob = 0.75 + 0.5 * Math.sin(i * 2.3 + j * 4.1 + (o.turn || 0)) ** 2; p = add(p, d, (pk ? o.puff * wob : 0) * o.size); if (pk) p[1] -= o.puff * 0.35 * o.size; kp = pk ? 1 : 0.62; n = norm(add(n, [0, 1, 0], pk ? 0.4 : -0.4)); }
    const [c, ao0, n2] = o.paint(p, n, kp), ao = ao0 * kp, s = (th * (o.size || 1)) / m;      // texture laid over the shape from above: no pinch on top
    b.vert(p, n2 || n, Math.cos(ph) * s + (o.u || 0), Math.sin(ph) * s + (o.v || 0), { ...o, c }, ao); hid.push(o.skip ? o.skip(p) : false);
  }
  const T = (a, c, e) => { if (!(hid[a - st] && hid[c - st] && hid[e - st])) b.tri(a, c, e); };
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) {
    const a = st + i * (seg + 1) + j, c = a + seg + 1;
    if (i % 2) { if (i > 0 || o.half) T(a, a + 1, c + 1); if (i < rings - 1) T(a, c + 1, c); } else { if (i > 0 || o.half) T(a, a + 1, c); if (i < rings - 1) T(a + 1, c + 1, c); }
  }
}
const lumps = (d, s, L) => 1 + L * (Math.sin(d[0] * 3.1 + s * 1.7) * Math.sin(d[1] * 2.7 + s * 2.3) + Math.sin(d[2] * 3.7 + s * 0.9 + d[0] * 1.3) * 0.7);

/** clumps: [x, y, z, r, colour pair, flat = 0.82]. o.all = every clump of the tree (for crease shade and hidden parts). */
const inside = (p, q) => Math.hypot((p[0] - q[0]) / q[3], (p[1] - q[1]) / (q[3] * (q[5] || 0.82)), (p[2] - q[2]) / q[3]);
const seedOf = (q, o) => (o.seed || 1) + q[0] * 1.3 + q[1] * 2.9 + q[2] * 2.1;
const surf = (q, o, d, f = 1) => { const k = f * q[3] * lumps(d, seedOf(q, o), o.lump === undefined ? 0.13 : o.lump); return [q[0] + d[0] * k, q[1] + d[1] * k * (q[5] || 0.82), q[2] + d[2] * k]; };
function crown(b, clumps, o) {
  const all = o.all || clumps, C = o.centre, depth = (p, me) => { let k = 9; for (const q of all) if (q !== me) k = Math.min(k, inside(p, q)); return k; };
  clumps.forEach((q) => {
    const r = q[3], g = q[4], s = seedOf(q, o);
    ball(b, (d) => surf(q, o, d, o.k), {
      t: 'leaf', m: o.m, seg: o.seg, rings: o.rings, half: o.half, size: r, puff: o.puff, sway: o.sway || 0.25, turn: s, u: s * 0.37, v: s * 0.61,
      skip: (p) => depth(p, q) < 0.86,
      paint: (p, n, kp) => {
        const out = norm(sub(p, C)), k = clamp((o.puff ? (kp - 0.8) * 0.8 : 0) + n[1] * 0.42 + 0.5 + ((p[1] - C[1]) / o.R) * 0.26), e = depth(p, q);
        return [mix(g[1], g[0], k * k * (3 - 2 * k)), (0.5 + 0.5 * clamp((e - 0.82) / 0.42)) * (0.62 + 0.38 * clamp(k * 1.9)), norm(add([n[0] * 0.75, n[1] * 0.75, n[2] * 0.75], out, 0.35))];
      },
    });
  });
}

/** Trunk, branch or root through points. r(t) radius; bark grain runs along it. c0 → c from foot to tip, a0 → a1 shade. */
function limb(b, pts, r, o = {}) {
  const seg = o.seg || 5, n = pts.length, st = b.vertexCount, q = { t: 'bark', ...o }, m = b.mOf(q), per = Math.max(1, Math.round((TAU * r(0)) / m)); let side = null, L = 0;
  for (let i = 0; i < n; i++) {
    const d = norm(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])); if (i) L += Math.hypot(...sub(pts[i], pts[i - 1]));
    if (!side) side = norm(cross(Math.abs(d[0]) > 0.9 ? [0, 1, 0] : [0, 0, -1], d)); else side = norm(add(side, d, -(side[0] * d[0] + side[1] * d[1] + side[2] * d[2])));
    const w = cross(d, side), t = i / (n - 1), R = r(t), c = mix(o.c0 || BARK_D, o.c || BARK, t * 2.2 + 0.1), ao = lerp(o.a0 === undefined ? 0.6 : o.a0, o.a1 === undefined ? 1 : o.a1, clamp(t * (o.af || 1.6)));
    for (let j = 0; j <= seg; j++) { const a = (j / seg) * TAU, N = add([side[0] * Math.cos(a), side[1] * Math.cos(a), side[2] * Math.cos(a)], w, Math.sin(a)), k = 1 + (o.lobe && i < 2 ? (0.16 / (i + 1)) * Math.cos(a * 3 + 0.6) : 0); b.vert(add(pts[i], N, R * k), N, (j / seg) * per, L / m, { ...q, c }, ao); }
  }
  for (let i = 0; i + 1 < n; i++) for (let j = 0; j < seg; j++) { const a = st + i * (seg + 1) + j, c = a + seg + 1; b.tri(a, a + 1, c + 1); if (r((i + 1) / (n - 1)) > 0.004) b.tri(a, c + 1, c); }
}
/** Smooth curve through a few points. */
const curve = (P, n) => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * (P.length - 1), k = Math.min(P.length - 2, Math.floor(t)), f = t - k, a = P[Math.max(0, k - 1)], p = P[k], q = P[k + 1], z = P[Math.min(P.length - 1, k + 2)]; return [0, 1, 2].map((j) => 0.5 * (2 * p[j] + (q[j] - a[j]) * f + (2 * a[j] - 5 * p[j] + 4 * q[j] - z[j]) * f * f + (3 * p[j] - a[j] - 3 * q[j] + z[j]) * f * f * f)); });

/** One leaf: folded diamond, seen from both sides, lit like the crown it grows on (N). 4 triangles (2 with one:true). */
function leaf(b, p, dir, N, len, wid, c, o = {}) {
  const d = norm(dir), s = norm(cross(d, N)), up = cross(s, d), M = add(p, d, len * 0.42), tip = add(add(p, d, len), up, -len * (o.droop === undefined ? 0.25 : o.droop));
  const q = { t: 'plain', sway: 0.45, shadow: false, ...o }, r = add(add(M, s, wid / 2), up, len * 0.04), l = add(add(M, s, -wid / 2), up, len * 0.04), dk = mix(c, 0x1f4a30, 0.35);
  const i = b.vert(p, N, 0, 0, { ...q, c: dk }, 0.8); b.vert(r, norm(add(N, s, 0.35)), 0.2, 0.1, { ...q, c }); b.vert(tip, norm(add(N, d, 0.3)), 0, 0.3, { ...q, c: mix(c, 0xd8e078, 0.18) }); b.vert(l, norm(add(N, s, -0.35)), -0.2, 0.1, { ...q, c });
  b.tri(i, i + 1, i + 2).tri(i, i + 2, i + 3); if (!o.one) b.tri(i, i + 2, i + 1).tri(i, i + 3, i + 2);
}
/** Shingles of broad leaves over every clump, tips lifted: hides the polygons and gives a ragged leafy outline. 2 triangles each. */
function leafage(b, all, o, size, r, per = 1) {
  const lo = o.half ? 0.05 : -0.62;
  for (const q of all) {
    const n = Math.max(5, Math.round((per * 11 * q[3] * q[3]) / (size * size))), g0 = r() * TAU;
    for (let i = 0; i < n; i++) {
      const y = lerp(lo, 0.97, (i + r() * 0.8) / n), h = Math.sqrt(1 - y * y), a = g0 + i * 2.39996 + r() * 0.5, d = [Math.cos(a) * h, y, Math.sin(a) * h], p = surf(q, o, d); let e = 9; for (const k of all) if (k !== q) e = Math.min(e, inside(p, k)); if (e < 1) continue;
      const N = norm([d[0], d[1] / (q[5] || 0.82), d[2]]), out = norm(sub(p, o.centre)), down = norm(add([0, -1, 0], N, N[1])), sd = cross(N, down), tw = (r() - 0.5) * 1.5 + (y > 0.8 ? r() * TAU : 0), dir = norm(add(add([down[0] * Math.cos(tw), down[1] * Math.cos(tw), down[2] * Math.cos(tw)], sd, Math.sin(tw)), N, 0.25 + r() * 0.25)), s = norm(cross(dir, N)), L = size * (0.85 + r() * 0.5), W = L * 0.34;
      const root = add(add(p, dir, -L * 0.45), N, -0.02), m = add(add(p, dir, -L * 0.1), N, size * 0.1), tip = add(p, dir, L * 0.62), u = clamp(N[1] * 0.42 + 0.5 + ((p[1] - o.centre[1]) / o.R) * 0.26), k = u * u * (3 - 2 * u), c = mix(q[4][1], q[4][0], k + (r() - 0.5) * 0.3), n1 = norm(add(N, out, 0.5)), ao = (0.6 + 0.4 * clamp((e - 0.95) / 0.35)) * (0.66 + 0.34 * clamp(u * 1.9)), Q = { t: 'leaf', m: o.m, sway: o.sway ? 0.25 : 0.4, shadow: false }, M = b.mOf(Q), th = (Math.acos(d[1]) * q[3]) / M, ta = Math.atan2(-d[2], d[0]), se = seedOf(q, o), U = Math.cos(ta) * th + se * 0.37, V = Math.sin(ta) * th + se * 0.61;
      const v = b.vert(root, n1, U, V, { ...Q, c: mix(c, q[4][1], 0.6) }, ao * 0.78); b.vert(add(m, s, W), norm(add(n1, s, 0.3)), U + W / M, V + 0.1, { ...Q, c }, ao); b.vert(tip, norm(add(n1, dir, 0.25)), U, V + L / M, { ...Q, c: mix(c, q[4][0], 0.45) }, ao); b.vert(add(m, s, -W), norm(add(n1, s, -0.3)), U - W / M, V + 0.1, { ...Q, c }, ao);
      b.tri(v, v + 1, v + 2).tri(v, v + 2, v + 3);
    }
  }
}
/** Long arched blade with a middle fold (palm, fern, banana, reed). w = widths along it (last = 0: pointed). Returns its middle line for extras. */
function frond(b, p, az, L, e0, e1, w, o = {}) {
  const n = w.length - 1, h = [Math.cos(az), 0, Math.sin(az)], s = [-h[2], 0, h[0]], M = [p], ang = [];
  for (let i = 0; i <= n; i++) ang.push(lerp(e0, e1, Math.pow(i / n, o.pow || 1)));
  for (let i = 0; i < n; i++) { const a = (ang[i] + ang[i + 1]) / 2; M.push(add(add(M[i], h, (Math.cos(a) * L) / n), [0, 1, 0], (Math.sin(a) * L) / n)); }
  const fold = o.fold === undefined ? 0.35 : o.fold, c0 = o.c0 || 0x3f7d3c, c1 = o.c1 || 0x86b84a, q = { t: 'plain', shadow: o.shadow };
  for (const face of [1, -1]) {
    const id = [];
    for (let i = 0; i <= n; i++) {
      const N = norm(add([0, Math.cos(ang[i]), 0], h, -Math.sin(ang[i]))), f = w[i] / 2, t = i / n, c = mix(c0, c1, t * 0.8 + 0.2), O = { ...q, sway: (o.sway || 0.5) * t }, ao = face > 0 ? lerp(0.6, 1, clamp(t * 2.5)) : 0.72;
      const v = (P, nn, cc, u) => b.vert(P, face > 0 ? nn : norm([-nn[0], -nn[1] * 0.35, -nn[2]]), u, (t * L) / b.mOf(q), { ...O, c: cc }, ao);
      if (f < 0.001) { const k = v(M[i], N, c, 0); id.push([k, k, k]); continue; }
      const dn = [-N[0] * f * fold * 2, -N[1] * f * fold * 2, -N[2] * f * fold * 2];
      id.push([v(add(add(M[i], s, -f), dn), norm(add(N, s, -0.45)), mix(c, c0, 0.25), -f), v(M[i], N, o.rib || mix(c, 0xd9e58a, 0.35), 0), v(add(add(M[i], s, f), dn), norm(add(N, s, 0.45)), mix(c, c0, 0.25), f)]);
    }
    const T = (x, y, z) => { if (x !== y && y !== z && x !== z) face > 0 ? b.tri(x, y, z) : b.tri(x, z, y); };
    for (let i = 0; i < n; i++) { const A = id[i], B = id[i + 1]; T(A[1], A[2], B[2]); T(A[1], B[2], B[1]); T(A[0], A[1], B[1]); T(A[0], B[1], B[0]); }
  }
  return { M, s, w, L, n, fold };
}
/** Pointed fringe along both edges of a frond. */
function fringe(b, F, k, len, c0, c1, t0 = 0.12) {
  for (let i = 0; i < k; i++) {
    const x = i / (k - 1), t = lerp(t0, 0.93, x) * F.n, j = Math.min(F.n - 1, Math.floor(t)), f = t - j, P = mid(F.M[j], F.M[j + 1], f), hw = lerp(F.w[j], F.w[j + 1], f) / 2, d = norm(sub(F.M[j + 1], F.M[j])), l = len * Math.sin((0.25 + 0.7 * x) * Math.PI) + len * 0.2, g = (F.L * 0.5) / k;
    let N = norm(cross(F.s, d)); if (N[1] < 0) N = [-N[0], -N[1], -N[2]];
    for (const s of [-1, 1]) {
      const e = add(add(P, F.s, s * hw * 0.9), N, -hw * F.fold * 1.8), o = { t: 'plain', sway: 0.5 * (t / F.n), shadow: false }, c = mix(c0, c1, t / F.n), nn = norm(add(N, F.s, s * 0.5));
      const i0 = b.vert(add(e, d, -g), nn, 0, 0, { ...o, c: mix(c, c0, 0.3) }); b.vert(add(e, d, g), nn, 0.1, 0, { ...o, c }); b.vert(add(add(add(e, F.s, s * l * 0.8), d, l * 0.75), [0, -1, 0], l * 0.4), nn, 0, 0.2, { ...o, c: mix(c, 0xcfe07a, 0.2) });
      b.tri(i0, i0 + 1, i0 + 2).tri(i0, i0 + 2, i0 + 1);
    }
  }
}
/** Five-petal flower facing N: 10 triangles. */
function flower(b, p, N, r, c, heart = 0xf2c84b) {
  const a = norm(cross(N, [0.31, 0.2, 0.93])), d = cross(N, a), q = { sway: 0.2, shadow: false }, i = b.vert(add(p, N, -r * 0.15), N, 0, 0, { ...q, c: mix(c, heart, 0.75) });
  for (let k = 0; k < 10; k++) { const t = (k / 10) * TAU, R = k % 2 ? r : r * 0.62; b.vert(add(add(add(p, a, Math.cos(t) * R), d, Math.sin(t) * R), N, r * 0.25), norm(add(N, a, Math.cos(t) * 0.3)), 0.05 * k, 0.1, { ...q, c: k % 2 ? c : mix(c, heart, 0.25) }); }
  for (let k = 0; k < 10; k++) b.tri(i, i + 1 + k, i + 1 + ((k + 1) % 10));
}
const roots = (b, r, k, R, len) => { for (let i = 0; i < k; i++) { const a = (i / k) * TAU + r() * 0.6, l = len * (0.75 + r() * 0.5), c = Math.cos(a), s = Math.sin(a); limb(b, [[c * R * 0.35, R * 1.9, s * R * 0.35], [c * R * 1.15, R * 0.55, s * R * 1.15], [c * (R + l), -0.08, s * (R + l)]], (t) => R * lerp(0.42, 0.14, t), { seg: 4, a0: 0.85, a1: 0.65, c0: BARK, c: BARK_D }); } };
/** Hanging strand with pairs of leaves. */
function strand(b, p, L, n, size, c, r, o = {}) {
  const out = o.out || [0, 0, 1], s = norm(cross([0, 1, 0], out));
  for (let i = 0; i < n; i++) { const y = (-(i + 0.5) / n) * L, k = i % 2 ? 1 : -1, q = add(add(p, [0, 1, 0], y), s, Math.sin(i * 1.7) * 0.04), N = norm(add(add(out, [0, 1, 0], 0.5), s, k * 0.45)); leaf(b, q, add(add([0, -0.75, 0], s, k * (0.75 + r() * 0.4)), out, 0.2), N, size * (1.1 - 0.4 * (i / n)) * (0.85 + r() * 0.3), size * 0.75, mix(c[1], c[0], 0.35 + r() * 0.6), { sway: 0.15 + 0.45 * (i / n), droop: 0.12, ...o }); }
}

export function prefabs(w) {
  const R = (n) => w.L.rng(n);
  /** Round tree from a recipe: trunk points, big clumps (base) and small clumps (near), limbs that carry them. */
  const tree = (name, T) => {
    const big = T.big, small = T.small, all = big.concat(small), base = { centre: T.centre, R: T.R, seed: T.seed, lump: T.lump, m: T.m };
    w.prefab(name, {
      base: (b) => { limb(b, curve(T.trunk, T.ts || 3), (t) => lerp(T.r0, T.r1, Math.pow(t, 0.45)), { seg: 5, lobe: true }); crown(b, big, { ...base, k: 0.94, seg: 6, rings: 4 }); },
      near: (b) => {
        const r = R(T.seed * 77); crown(b, big, { ...base, all, seg: 9, rings: 5, puff: 0.16 }); crown(b, small, { ...base, all, seg: 6, rings: 4, puff: 0.17 });
        for (const q of T.limbs || []) limb(b, curve(q.p, 3), (t) => lerp(q.r, q.r * 0.45, t), { seg: 3, a0: 0.9, a1: 0.5, af: 1 });
        roots(b, r, T.roots || 3, T.r0 * 0.8, T.r0 * 1.1); leafage(b, all, base, T.leaf || 0.8, r, 0.13);
      }, solids: T.solids,
    });
  };
  tree('tree_a', { seed: 3, R: 3.2, centre: [0, 5.1, 0], r0: 0.52, r1: 0.27, trunk: [[0, -0.1, 0], [0.08, 1.4, 0.05], [-0.1, 3, 0], [0.05, 4.4, 0]],
    big: [[0.1, 5.9, -0.1, 2.0, G.lime], [-1.6, 4.75, 0.5, 1.75, G.fresh], [1.45, 4.6, 0.95, 1.7, G.jungle], [0.35, 4.8, -1.6, 1.7, G.fresh]],
    small: [[-0.2, 4.35, 1.75, 1.15, G.lime], [1.9, 5.5, -0.7, 1.1, G.fresh], [-1.35, 5.95, -1.0, 1.1, G.jungle]],
    limbs: [{ r: 0.2, p: [[0, 2.5, 0], [-0.7, 3.2, 0.2], [-1.5, 4, 0.5]] }, { r: 0.2, p: [[0, 2.7, 0], [0.7, 3.3, 0.4], [1.4, 4, 0.9]] }, { r: 0.17, p: [[0, 2.8, 0], [0.1, 3.4, -0.6], [0.3, 4, -1.3]] }],
    solids: [[-0.32, 0, -0.32, 0.32, 3.6, 0.32], [-2.1, 3.9, -1.7, 2.1, 5.5, 1.6], [-1.2, 5.5, -1.2, 1.3, 7.0, 1.1]] });
  tree('tree_b', { seed: 8, R: 3.3, centre: [0, 5.3, 0], r0: 0.48, r1: 0.24, trunk: [[0, -0.1, 0], [-0.22, 1.5, 0], [0.12, 3.1, 0.1], [0.25, 4.8, 0.1]],
    big: [[0.45, 6.5, 0.1, 1.6, G.fresh], [-1.35, 5.2, -0.3, 1.65, G.jungle], [1.65, 4.95, -0.2, 1.5, G.lime], [-0.1, 4.4, 1.1, 1.35, G.fresh]],
    small: [[0.4, 5.1, -1.4, 1.3, G.deep], [-0.75, 6.4, 0.65, 1.0, G.lime], [-2.2, 4.3, 0.5, 0.95, G.fresh], [1.45, 4.5, 1.0, 1.0, G.deep]],
    limbs: [{ r: 0.2, p: [[0, 2.2, 0.05], [-0.7, 3.3, -0.1], [-1.35, 4.6, -0.3]] }, { r: 0.18, p: [[0.1, 2.7, 0.1], [0.9, 3.5, 0], [1.6, 4.3, -0.2]] }],
    solids: [[-0.35, 0, -0.3, 0.35, 3.7, 0.4], [-2.1, 4, -1.3, 2.3, 5.8, 1.5], [-0.7, 5.8, -0.9, 1.5, 7.3, 1.1]] });
  tree('tree_small', { seed: 5, R: 1.7, centre: [0, 2.75, 0], r0: 0.24, r1: 0.12, ts: 2, trunk: [[0, -0.05, 0], [0.09, 1, 0], [0, 2.3, 0]], leaf: 0.45, roots: 3, m: 2,
    big: [[0, 3.05, 0, 1.12, G.lime], [-0.75, 2.4, 0.3, 0.88, G.fresh], [0.72, 2.45, -0.15, 0.9, G.jungle]],
    small: [[0.2, 2.3, 0.8, 0.62, G.fresh], [-0.15, 2.45, -0.85, 0.7, G.jungle], [0.75, 3.15, 0.45, 0.55, G.fresh]],
    limbs: [{ r: 0.09, p: [[0.05, 1.3, 0], [-0.3, 1.7, 0.1], [-0.7, 2.1, 0.3]] }, { r: 0.09, p: [[0.05, 1.4, 0], [0.35, 1.8, 0], [0.7, 2.2, -0.1]] }],
    solids: [[-0.15, 0, -0.15, 0.15, 1.9, 0.15], [-1, 2, -0.9, 1, 3.5, 0.9]] });
  tree('tree_blossom', { seed: 12, R: 2.7, centre: [0, 4, 0], r0: 0.4, r1: 0.18, trunk: [[0, -0.1, 0], [0.25, 1.1, 0], [-0.1, 2.3, 0.1], [0.1, 3.5, 0]], leaf: 0.6,
    big: [[0.1, 4.8, 0, 1.5, PINK.c], [-1.4, 3.9, 0.3, 1.35, PINK.a], [1.4, 3.85, 0.35, 1.35, PINK.b], [0, 3.85, -1.3, 1.3, PINK.a]],
    small: [[0, 3.55, 1.35, 0.95, PINK.c], [1.35, 4.75, -0.7, 0.85, PINK.a], [-1.15, 4.85, -0.65, 0.85, PINK.b]],
    limbs: [{ r: 0.17, p: [[0.1, 1.7, 0], [-0.7, 2.4, 0.1], [-1.35, 3.2, 0.3]] }, { r: 0.17, p: [[0.05, 1.8, 0], [0.8, 2.4, 0.2], [1.35, 3.1, 0.35]] }, { r: 0.13, p: [[0, 2, 0], [0, 2.7, -0.6], [0, 3.2, -1.1]] }],
    solids: [[-0.25, 0, -0.25, 0.3, 2.9, 0.25], [-1.8, 3.2, -1.4, 1.8, 4.7, 1.2], [-0.9, 4.7, -0.9, 1, 5.7, 0.9]] });

  // ---- hero: the rooftop jungle tree. Two thick level branches (along +X and -X, underside y 4.2) carry tire swings.
  {
    const big = [[0, 7.5, -0.2, 2.6, G.lime, 0.62], [-3.1, 6.1, 0.2, 2.3, G.fresh, 0.68], [3.2, 6.2, 0.3, 2.3, G.lime, 0.66], [-0.3, 6.0, 2.5, 2.1, G.jungle, 0.7], [0.5, 6.2, -2.7, 2.2, G.fresh, 0.7]];
    const small = [[-2.0, 7.45, 1.3, 1.45, G.lime], [1.9, 7.5, 1.2, 1.45, G.fresh], [-1.7, 7.2, -1.9, 1.4, G.jungle], [2.2, 7.1, -1.7, 1.4, G.lime], [-4.6, 5.5, 0.9, 1.3, G.lime], [4.7, 5.6, -0.4, 1.3, G.fresh], [-2.4, 5.4, 2.2, 1.25, G.fresh], [2.0, 5.5, 2.4, 1.3, G.lime], [-2.5, 5.5, -2.0, 1.3, G.deep], [3.0, 5.4, -2.1, 1.25, G.jungle], [0.2, 5.2, 3.7, 1.1, G.fresh], [0.2, 8.6, 0.3, 1.2, G.lime]];
    const all = big.concat(small), C = { centre: [0, 5.9, 0], R: 4.6, seed: 21, lump: 0.11 };
    w.prefab('tree_big', {
      base: (b) => {
        limb(b, curve([[0, -0.3, 0], [0.12, 1.2, 0.05], [-0.15, 2.8, 0], [0.1, 4.4, 0], [0, 6, 0]], 5), (t) => lerp(1.05, 0.42, Math.pow(t, 0.5)), { seg: 7, lobe: true });
        for (const s of [-1, 1]) limb(b, curve([[0, 3.2, 0], [s * 1.2, 4.2, 0.05], [s * 3, 4.55, 0.1], [s * 4.3, 5.2, 0.2]], 3), (t) => lerp(0.44, 0.17, t), { seg: 5, a0: 0.9, a1: 0.65, af: 1 });
        crown(b, big, { ...C, k: 0.95, seg: 8, rings: 4 });
      },
      near: (b) => {
        const r = R(2121); crown(b, big, { ...C, all, seg: 12, rings: 6, puff: 0.14 }); crown(b, small, { ...C, all, seg: 6, rings: 5, puff: 0.14 });
        for (const [x, z] of [[-0.3, 2.6], [0.5, -2.6], [-2.4, -1.9], [2.2, 2.1], [2.4, -1.9]]) limb(b, curve([[0, 3.3 + r(), 0], [x * 0.4, 4.6, z * 0.4], [x, 5.6, z]], 3), (t) => lerp(0.3, 0.1, t), { seg: 5, a0: 0.9, a1: 0.6, af: 1 });
        for (let i = 0; i < 9; i++) {      // roots creep out and drop over the edge of a planter or roof
          const a = (i / 9) * TAU + r() * 0.4, c = Math.cos(a), s = Math.sin(a), l = 1.75 + r() * 0.8, k = 0.35 * (r() - 0.5), q = [-s * k, 0, c * k];
          limb(b, curve([[c * 0.5, 1.5, s * 0.5], [c * 1.1, 0.5, s * 1.1], add([c * l, 0.16, s * l], q), add([c * (l + 0.45), 0.02, s * (l + 0.45)], q, 2), add([c * (l + 0.6), -0.9 - r(), s * (l + 0.6)], q, 2)], 5), (t) => lerp(0.36, 0.06, t), { seg: 4, a0: 0.9, a1: 0.7, c0: BARK, c: BARK_D });
        }
        leafage(b, all, C, 0.85, r, 0.12);
        for (let i = 0; i < 6; i++) { const a = i * 2.4 + 0.5, d = 1.9 + r() * 2.2, x = Math.cos(a) * d, z = Math.sin(a) * d * 0.8; strand(b, [x, 5.2, z], 1.5 + r() * 1.6, 7, 0.3, i % 2 ? G.fresh : G.lime, r, { out: norm([x, 0, z]) }); }
        for (let i = 0; i < 12; i++) { const t = i / 12, a = t * 9, y = 0.8 + t * 3, q = 0.84 - t * 0.2, N = [Math.cos(a), 0.25, Math.sin(a)]; leaf(b, [N[0] * q, y, N[2] * q], [-N[2], 0.4, N[0]], N, 0.34, 0.3, i % 3 ? G.fresh[0] : G.jungle[0], { sway: 0, one: true }); }      // climber on the trunk
      },
      solids: [[-0.65, 0, -0.65, 0.7, 4.4, 0.7], [-4.2, 4.15, -0.3, 4.2, 4.75, 0.4], [-3.9, 5.2, -1.6, 3.9, 6.9, 1.9], [-1.7, 5.2, -3.8, 1.9, 6.8, 3.6], [-1.9, 6.9, -1.7, 1.9, 8.5, 1.4]],
    });
  }

  // ---- palms
  const PC0 = 0x3c7f3d, PC1 = 0x93c24d;
  const palm = (name, H, L, k, lean, seed) => {
    const T = curve([[0, -0.1, 0], [lean * 0.12, H * 0.3, 0], [lean * 0.5, H * 0.68, 0.05], [lean, H, 0]], 4), top = T[4], s = H / 8, rad = (t) => lerp(0.34, 0.17, Math.pow(t, 0.6)) * (0.45 + 0.55 * s), W = L * 0.23, big = [W * 0.35, W, 0];
    const each = (sd, n, up, f) => { const r = R(sd); for (let i = 0; i < n; i++) f((i / n) * TAU + r() * 0.35 + (up ? 0.4 : 0), (up ? 0.95 : 0.6) + r() * 0.25, (up ? -0.75 : -1.25) - r() * 0.25); };
    w.prefab(name, {
      base: (b) => { limb(b, T, rad, { seg: 5, c0: 0x8a6a48, c: 0xb08c62 }); each(seed, k, false, (a, e0, e1) => frond(b, top, a, L, e0, e1, big, { c0: PC0, c1: PC1 })); },
      near: (b) => {
        const tmp = new b.constructor(); each(seed, k, false, (a, e0, e1) => fringe(b, frond(tmp, top, a, L, e0, e1, big), 6, L * 0.26, PC0, PC1));
        each(seed + 1, k > 7 ? 4 : 3, true, (a, e0, e1) => frond(b, add(top, [0, 0.05, 0]), a, L * 0.8, e0, e1, [W * 0.3, W * 0.9, W * 0.6, 0], { c0: 0x5b9a41, c1: 0xaed057 }));
        const n = H > 5 ? 7 : 4; for (let i = 1; i <= n; i++) { const t = i / (n + 1), q = t * 4, j = Math.floor(q), p = mid(T[j], T[j + 1], q - j), d = norm(sub(T[j + 1], T[j])), R0 = rad(t); limb(b, [p, add(p, d, 0.14 * (0.5 + s / 2))], (x) => R0 * lerp(1.02, 1.3, x), { seg: 6, t: 'plain', c0: 0x8a6a48, c: 0x9c7a52, a0: 0.75, a1: 1 }); }
        for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.6, q = 0.19 * (0.5 + s / 2); ball(b, (d) => [top[0] + Math.cos(a) * q * 1.5 + d[0] * q, top[1] - q * 1.3 + d[1] * q * 1.1, top[2] + Math.sin(a) * q * 1.5 + d[2] * q], { seg: 5, rings: 4, size: q, paint: (p, m) => [0x7d5532, 0.6 + 0.4 * clamp(m[1] + 0.6)] }); }
      },
      solids: [[Math.min(0, lean * 0.3) - 0.2 * s - 0.08, 0, -0.25 * s - 0.05, Math.max(0, lean * 0.3) + 0.2 * s + 0.08, H * 0.5, 0.25 * s + 0.05], [Math.min(lean * 0.35, lean) - 0.2, H * 0.5, -0.2, Math.max(lean * 0.35, lean) + 0.2, H, 0.25], [top[0] - L * 0.35, H - 0.05, -L * 0.35, top[0] + L * 0.35, H + 0.2, L * 0.35]],
    });
  };
  palm('palm', 7.2, 3.1, 8, 0.9, 41); palm('palm_small', 3.2, 2.0, 7, -0.35, 47);

  // ---- pine: skirts of needles, each tier drooping over the next
  {
    const tiers = [[1.1, 2.15, 2.6], [2.7, 1.75, 2.4], [4.2, 1.35, 2.2], [5.6, 0.9, 2.4]], top = [0x5b9a50, 0x62a352, 0x70ae55, 0x86bb58];
    const skirt = (b, y, r, h, i, k) => {
      const seg = 8, q = seg + 1, st = b.vertexCount, ring = (R0, Y, n, c, ao) => { for (let j = 0; j <= seg; j++) { const a = (j / seg) * TAU + i * 0.4, z = j % 2 ? 1.06 : 0.9; b.vert([Math.cos(a) * R0 * z, Y - (j % 2 ? 0.06 : 0) * r, -Math.sin(a) * R0 * z], norm([Math.cos(a), n, -Math.sin(a)]), (j / seg) * 4, Y / 3, { t: 'leaf', c, sway: 0.15 }, ao); } };
      ring(r, y, 0.15, G.deep[1], 0.8); ring(r * 0.52, y + h * 0.42, 0.7, mix(G.deep[1], k, 0.75), 1); ring(i === 3 ? 0.001 : r * 0.16, y + h, 0.8, k, i === 3 ? 1 : 0.6); ring(0.15, y + h * 0.2, -1, 0x22503a, 0.45);
      for (let j = 0; j < seg; j++) { const a = st + j; b.tri(a, a + 1, a + q + 1).tri(a, a + q + 1, a + q).tri(a + q, a + q + 1, a + 2 * q + 1); if (i < 3) b.tri(a + q, a + 2 * q + 1, a + 2 * q); b.tri(a + 1, a, a + 3 * q); }
    };
    w.prefab('pine', {
      base: (b) => { limb(b, [[0, -0.1, 0], [0, 1.9, 0]], (t) => lerp(0.4, 0.28, t), { seg: 5 }); tiers.forEach(([y, r, h], i) => skirt(b, y, r, h, i, top[i])); },
      near: (b) => { const r = R(99); roots(b, r, 4, 0.3, 0.45); tiers.forEach(([y, q, h], i) => { const n = 10 - i * 2; for (let j = 0; j < n; j++) { const a = (j / n) * TAU + r() * 0.3, f = 0.55 + r() * 0.35, N = norm([Math.cos(a), 0.6, Math.sin(a)]); leaf(b, [Math.cos(a) * q * f, y + h * (1 - f) * 0.85 + 0.1, Math.sin(a) * q * f], [Math.cos(a), -0.45, Math.sin(a)], N, q * 0.42 + 0.15, 0.5 * q ** 0.5, mix(0x3f8146, 0x83b85a, r()), { droop: 0.1, sway: 0.2 }); } }); },
      solids: [[-0.28, 0, -0.28, 0.28, 1.5, 0.28], [-1.2, 1.4, -1.2, 1.2, 2.7, 1.2], [-0.85, 2.7, -0.85, 0.85, 4.9, 0.85], [-0.4, 4.9, -0.4, 0.4, 7.2, 0.4]],
    });
  }

  // ---- willow: low dome with hanging curtains
  {
    const W = [[0xaecb58, 0x5d8c38], [0x98bf4e, 0x4c8038], [0x83b149, 0x41763a]], big = [[0, 5.2, 0, 1.95, W[0], 0.75], [-1.35, 4.7, 0.3, 1.45, W[1], 0.8], [1.3, 4.65, -0.2, 1.5, W[1], 0.8]], small = [[0.1, 4.6, 1.35, 1.2, W[0]], [0, 4.6, -1.4, 1.25, W[2]], [-0.9, 5.7, -0.5, 0.9, W[1]]], all = big.concat(small), C = { centre: [0, 4.6, 0], R: 2.6 };
    const ribbon = (b, a, q, y, L, wd, g, dn = 0.12) => {      // one hanging curtain strip, both sides
      const c = Math.cos(a), s = Math.sin(a), P = [[q * 0.86, y + 0.35, 0.6], [q * (1 + dn), y - L * 0.35, 1], [q * (0.98 + dn), y - L * 0.75, 0.8], [q * (0.93 + dn), y - L, 0]], st = b.vertexCount;
      P.forEach(([R0, Y, k], i) => { for (const e of k ? [-1, 1] : [0]) b.vert([c * R0 - (s * e * k * wd) / 2, Y, s * R0 + (c * e * k * wd) / 2], norm([c - s * e * 0.4, 0.35, s + c * e * 0.4]), (e * wd) / 4 + a, Y / 2, { t: 'leaf', m: 2, c: mix(g[0], g[1], [0.15, 0.1, 0.4, 0.7][i]), sway: i * 0.2, shadow: false }, [0.7, 1, 0.95, 0.85][i]); });
      for (const [x, z, v] of [[0, 2, 1], [1, 2, 3], [2, 4, 3], [3, 4, 5], [4, 6, 5]]) b.tri(st + x, st + z, st + v).tri(st + x, st + v, st + z);
    };
    w.prefab('willow', {
      base: (b) => { limb(b, curve([[0, -0.1, 0], [0.3, 1.5, 0], [-0.15, 3, 0], [0, 4.6, 0]], 3), (t) => lerp(0.55, 0.26, Math.pow(t, 0.5)), { seg: 5, lobe: true }); crown(b, big, { ...C, seed: 31, seg: 7, rings: 4 }); const r = R(311); for (let i = 0; i < 9; i++) ribbon(b, (i / 9) * TAU + r() * 0.25, 2.25 + r() * 0.35, 4.7, 2.5 + r() * 0.9, 1.15, W[i % 3]); },
      near: (b) => { const r = R(312); crown(b, big, { ...C, seed: 31, all, k: 1.04, seg: 9, rings: 6, puff: 0.08 }); crown(b, small, { ...C, seed: 33, all, seg: 6, rings: 4, puff: 0.1 }); roots(b, r, 4, 0.45, 0.6); for (let i = 0; i < 15; i++) ribbon(b, (i / 15) * TAU + r() * 0.2, (i % 2 ? 2.55 : 1.95) + r() * 0.3, 4.85 + r() * 0.3, 2.2 + r() * 1.6, 0.5, W[(i * 2) % 3], i % 2 ? 0.16 : 0.1); for (const x of [-1, 1]) limb(b, curve([[0, 2.4, 0], [x * 0.7, 3.5, 0.1], [x * 1.3, 4.5, 0.1]], 2), (t) => lerp(0.22, 0.1, t), { seg: 4, a0: 0.9, a1: 0.5 }); },
      solids: [[-0.35, 0, -0.35, 0.4, 3.9, 0.35], [-1.7, 4, -1.2, 1.7, 5.4, 1.2], [-1, 5.4, -1, 1, 6.2, 1]],
    });
  }

  // ---- banana plant 3.8 m: soft stems, big split paddles, a bunch of bananas (front)
  {
    const top = [0.05, 1.75, 0], B0 = 0x4a8f3e, B1 = 0x9cca52, A = [0.2, 1.25, 2.3, 3.4, 4.35, 5.4], each = (f) => { const r = R(61); for (const a of A) f(a, 2.1 + r() * 0.5, 1.15 - r() * 0.2, -0.75 - r() * 0.4); }, wd = [0.1, 0.72, 0], S0 = { seg: 5, t: 'plain', c0: 0x7d7a3e, c: 0x93a84e };
    w.prefab('banana_plant', {
      base: (b) => { limb(b, [[0, -0.05, 0], [0.04, 0.9, 0], top], (t) => lerp(0.22, 0.12, t), S0); each((a, L, e0, e1) => frond(b, top, a, L, e0, e1, wd, { c0: B0, c1: B1, fold: 0.22, rib: 0xd5df86, sway: 0.35 })); },
      near: (b) => {
        const g = new b.constructor(); each((a, L, e0, e1) => fringe(b, frond(g, top, a, L, e0, e1, wd, { fold: 0.22 }), 5, 0.3, B0, B1, 0.3));
        for (let i = 0; i < 3; i++) frond(b, add(top, [0, 0.03, 0]), i * 2.1 + 0.7, 1.9, 1.4, 0.25 - i * 0.25, [0.08, 0.5, 0.62, 0.45, 0], { c0: 0x62a543, c1: 0xb6d95c, fold: 0.25, rib: 0xe2e796, sway: 0.35 });
        limb(b, [[0.42, -0.05, 0.22], [0.5, 0.75, 0.3]], () => 0.1, S0); for (let i = 0; i < 3; i++) frond(b, [0.5, 0.72, 0.3], i * 2 + 0.4, 1, 1.2, -0.4, [0.06, 0.34, 0], { c0: B0, c1: 0xaed65a, fold: 0.22 });
        limb(b, curve([top, [0.1, 1.85, 0.35], [0.1, 1.55, 0.55], [0.1, 0.98, 0.55]], 3), () => 0.04, { seg: 4, t: 'plain', c0: STEM, c: STEM });
        for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + k * 0.5, c = Math.cos(a), s = Math.sin(a), y = 1.28 + k * 0.2, z = 0.55; limb(b, [[0.1 + c * 0.04, y, z + s * 0.04], [0.1 + c * 0.17, y + 0.04, z + s * 0.17], [0.1 + c * 0.19, y + 0.21, z + s * 0.19]], (t) => [0.03, 0.05, 0.001][Math.round(t * 2)], { seg: 3, t: 'plain', c0: 0xd9b23a, c: 0xf2cf4a, a0: 0.7 }); }
        ball(b, (d) => [0.1 + d[0] * 0.09, 0.92 + d[1] * 0.17, 0.55 + d[2] * 0.09], { seg: 5, rings: 4, size: 0.1, paint: (p, n) => [0x8e3f63, 0.7 + 0.3 * n[1]] });
      },
      solids: [[-0.16, 0, -0.16, 0.2, 1.8, 0.16]],
    });
  }

  // ---- low plants
  w.prefab('fern', { near: (b) => { const r = R(71); for (let i = 0; i < 8; i++) { const up = i > 4; frond(b, [0, 0.02, 0], i * 1.26 + r() * 0.3 + (up ? 0.6 : 0), (up ? 0.8 : 1.0) * (0.85 + r() * 0.3), up ? 1.25 : 0.95, up ? 0.1 : -0.65, [0.1, 0.3, 0], { c0: 0x3d8040, c1: i % 2 ? 0x9cc953 : 0x7cb54c, fold: 0.3, sway: 0.35, shadow: false }); } } });
  const bush = (name, flowers) => {
    const big = [[-0.2, 0.2, 0, 0.82, G.fresh, 0.85], [0.5, 0.14, 0.12, 0.66, G.jungle, 0.85]], small = [[0.1, 0.12, 0.5, 0.5, G.lime], [-0.75, 0.08, 0.3, 0.45, G.jungle], [-0.2, 0.12, -0.6, 0.5, G.deep]], all = big.concat(small), C = { centre: [0, 0.2, 0], R: 0.9, seed: flowers ? 55 : 51, m: 1.5, half: true, sway: 0.15 };
    w.prefab(name, {
      base: (b) => crown(b, big, { ...C, k: 0.95, seg: 6, rings: 3 }),
      near: (b) => {
        const r = R(C.seed); crown(b, big, { ...C, all, seg: 9, rings: 4, puff: 0.12 }); crown(b, small, { ...C, all, seg: 6, rings: 3, puff: 0.14 }); leafage(b, all, C, 0.3, r, 0.25); if (!flowers) return;
        for (let i = 0, g = 0; i < 8 && g < 300; g++) { const q = all[g % all.length], a = r() * TAU, y = 0.2 + r() * 0.75, h = Math.sqrt(1 - y * y), N = [Math.cos(a) * h, y, Math.sin(a) * h], p = [q[0] + N[0] * q[3] * 1.04, q[1] + N[1] * q[3] * 0.88, q[2] + N[2] * q[3] * 1.04]; if (all.some((k) => k !== q && inside(p, k) < 1.1)) continue; flower(b, p, N, 0.1 + r() * 0.04, [0xe8708f, 0xf4a3b8, 0xef5f74, 0xf7d3da][i % 4]); i++; }
      },
    });
  };
  bush('bush', false); bush('bush_flower', true);
  w.prefab('flowerbed', { near: (b) => {
    const r = R(81), col = [0xef6b5a, 0xf4b43c, 0xf39ab4, 0xfaf1df, 0xb489d6, 0xf2d04c];
    b.box(0, -0.04, 0, 1.96, 0.12, 0.96, { t: 'dirt', c: 0x8a6446, bevel: 0.05, no: 'b' });
    for (let i = 0; i < 21; i++) {
      const x = ((i % 7) - 3) * 0.28 + (r() - 0.5) * 0.12, z = (Math.floor(i / 7) - 1) * 0.3 + (r() - 0.5) * 0.12, y = 0.3 + r() * 0.22 - Math.abs(z) * 0.2, c = col[(Math.floor(i / 2.4) * 5 + (i % 2)) % 6], a = r() * TAU; flower(b, [x, y, z], norm([x * 0.25, 1, z * 0.5 + 0.25]), 0.1 + r() * 0.035, c, c === 0xf2d04c ? 0xb5642c : 0xf7cf4a);
      for (const s of [0, 2.2]) leaf(b, [x, 0.06, z], [Math.cos(a + s) * 0.8, 1, Math.sin(a + s) * 0.8], norm([-Math.cos(a + s) * 0.4, 1, -Math.sin(a + s) * 0.4]), y * 0.95, 0.17, mix(0x3f8240, 0x8abb4a, r()), { sway: 0.15 });
    }
  } });
  w.prefab('lily', { near: (b) => {
    const r = R(91), P = [[0, 0, 0.5], [0.95, 0.25, 0.4], [0.35, -0.85, 0.42], [-0.85, 0.5, 0.36], [-0.75, -0.6, 0.3], [0.55, 1.0, 0.3]];
    P.forEach(([x, z, q], i) => { const n = 9, a0 = r() * TAU, y = 0.03 + (i % 3) * 0.006, c = [0x6fb24a, 0x8cc252, 0x5aa048][i % 3], st = b.vert([x, y, z], [0, 1, 0], 0, 0, { c: mix(c, 0x3b7a3c, 0.4), shadow: false }); for (let j = 0; j <= n; j++) { const a = a0 + 0.22 + (j / n) * (TAU - 0.44); b.vert([x + Math.cos(a) * q, y + 0.02, z - Math.sin(a) * q], norm([Math.cos(a) * 0.15, 1, 0]), j * 0.1, 0.2, { c: j % 2 ? c : mix(c, 0xd6e27a, 0.25), shadow: false }); } for (let j = 0; j < n; j++) b.tri(st, st + 1 + j, st + 2 + j); });
    for (const [x, z, s, c] of [[0.12, 0.05, 1, 0xfbeef0], [0.42, -0.8, 0.8, 0xf6a8c0]]) for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + k * 0.5, e = k ? 1.3 : 0.45; leaf(b, [x, 0.06, z], [Math.cos(a), e, Math.sin(a)], norm([-Math.cos(a) * e * 0.5, 1, -Math.sin(a) * e * 0.5]), 0.24 * s, 0.13 * s, k ? mix(c, 0xf7cf4a, 0.15) : c, { sway: 0, droop: -0.2 }); }
  } });
  w.prefab('reeds', { near: (b) => {
    const r = R(95); for (let i = 0; i < 12; i++) { const a = i * 2.4, q = 0.12 + r() * 0.3, L = 1 + r() * 0.8; frond(b, [Math.cos(a) * q, -0.15, Math.sin(a) * q], a + r(), L, 1.45, 0.75 - r() * 0.5, [0.07, 0.085, 0], { c0: 0x4d8840, c1: 0xa3c658, fold: 0.15, sway: 0.5, shadow: false, pow: 2 }); }
    for (let i = 0; i < 4; i++) { const x = (r() - 0.5) * 0.6, z = (r() - 0.5) * 0.5, h = 1.35 + r() * 0.45, q = [x * 1.2, h, z * 1.2]; limb(b, [[x, -0.15, z], q], () => 0.014, { seg: 3, t: 'plain', c0: 0x5f9344, c: 0x9aaf55, sway: 0.3, shadow: false }); b.cyl(q[0], h - 0.02, q[2], 0.05, 0.045, 0.28, { seg: 5, c: 0x7a4c2c, sway: 0.3, shadow: false }); }
  } });

  // ---- wall vine: hangs 4 m down from y = 0, wall at z = 0
  w.prefab('vine', {
    base: (b) => { [[-0.52, 2.5, 0.42], [-0.1, 3.7, 0.5], [0.4, 2.0, 0.46], [0.7, 3.0, 0.3]].forEach(([x, L, wd], i) => { const g = [G.jungle, G.fresh, G.jungle, G.deep][i], z = 0.05 + (i % 2) * 0.03, st = b.vertexCount; [[0.08, 1, 0.12], [-0.45, 0.95, 0.02], [-0.8, 0.7, 0], [-1, 0, 0]].forEach(([t, k, dz], j) => { for (const e of k ? [-1, 1] : [0]) b.vert([x + (e * k * wd) / 2 + (j === 2 ? 0.05 : 0), t > 0 ? t : t * L, z + dz], norm([e * 0.4, 0.4, 1]), (x + (e * k * wd) / 2) / 1.5, (t * L) / 1.5, { t: 'leaf', c: mix(g[0], g[1], [0, 0.35, 0.55, 0.6][j]), sway: 0.1 * j, shadow: false }, [1, 0.85, 0.8, 0.8][j]); }); b.tri(st, st + 2, st + 3).tri(st, st + 3, st + 1).tri(st + 2, st + 4, st + 5).tri(st + 2, st + 5, st + 3).tri(st + 4, st + 6, st + 5); }); },
    near: (b) => {
      const r = R(101); [[-0.7, 2.2], [-0.45, 2.9], [-0.15, 4.0], [0.1, 3.3], [0.42, 2.4], [0.72, 3.3]].forEach(([x, L], i) => strand(b, [x, 0.1, 0.16 + (i % 2) * 0.05], L, Math.round(L * 2.9), 0.34, [G.fresh, G.lime, G.jungle][i % 3], r, { one: true }));
      for (let i = 0; i < 9; i++) leaf(b, [-0.85 + i * 0.21, 0.1, 0.05], [(r() - 0.5) * 0.8, 0.1, 1], [0, 0.9, 0.45], 0.42, 0.34, mix(G.fresh[1], G.lime[0], 0.5 + r() * 0.5), { droop: 0.5, sway: 0.1, one: true });
    },
  });

  // ---- rocks: rounded boulders, squarer than a ball, sitting in the ground
  const rock = (b, x, y, z, rx, ry, rz, s, seg, rings) => { const P = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.72); ball(b, (d) => { const k = lumps(d, s, 0.1); return [x + P(d[0]) * rx * k, y + P(d[1]) * ry * k, z + P(d[2]) * rz * k]; }, { t: 'rock', half: true, size: rx, m: 4, turn: s, u: s, seg, rings, paint: (p, n) => [mix(0x8d8478, mix(0xcfc5b2, 0xbcbbb2, (s * 0.37) % 1), n[1] * 0.5 + 0.55), 0.55 + 0.45 * clamp((p[1] + 0.05) / (ry * 0.8))] }); };
  w.prefab('rock_a', { base: (b) => { rock(b, -0.25, 0.45, 0, 1.2, 1.05, 0.95, 2.1, 8, 4); rock(b, 1.05, 0.2, 0.35, 0.75, 0.6, 0.7, 4.6, 6, 3); }, near: (b) => { rock(b, -1.2, 0.08, 0.65, 0.5, 0.38, 0.42, 7.2, 6, 3); rock(b, 0.35, 0.05, 0.95, 0.35, 0.25, 0.3, 3.4, 5, 3); }, solids: [[-1.25, 0, -0.8, 0.75, 1.4, 0.8], [0.6, 0, -0.2, 1.65, 0.75, 0.9]] });
  w.prefab('rock_b', { base: (b) => rock(b, 0, 0.3, 0, 0.9, 0.65, 0.7, 5.3, 8, 4), near: (b) => { rock(b, 0.75, 0.05, 0.45, 0.38, 0.3, 0.34, 1.4, 6, 3); rock(b, -0.7, 0.03, 0.5, 0.25, 0.18, 0.22, 2.7, 5, 3); }, solids: [[-0.75, 0, -0.55, 0.75, 0.88, 0.55]] });
  w.prefab('rock_small', { base: (b) => rock(b, 0, 0.12, 0, 0.38, 0.26, 0.32, 3.9, 6, 3), solids: [[-0.3, 0, -0.24, 0.3, 0.34, 0.24]] });
}
