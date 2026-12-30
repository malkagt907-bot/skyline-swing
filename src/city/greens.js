// The big city's own trees, bushes and flowers. Runs after island/mods/foliage.js and replaces its models by name.
// A crown = overlapping ragged clumps. A clump is built like an artichoke: tiers of pointed petals, each tier dark where it slips
// under the one above and bright at its lifted tips. So the outline is leafy without any see-through pixels. `near` lays single
// painted leaves over it. trees.js (climbing trees) uses the same tools.
export const TAU = Math.PI * 2;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v) => Math.max(0, Math.min(1, v)), smooth = (k) => k * k * (3 - 2 * k), mid = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const mix = (a, b, t) => { t = clamp(t); const f = (s) => Math.round(lerp((a >> s) & 255, (b >> s) & 255, t)); return (f(16) << 16) | (f(8) << 8) | f(0); };
/** [sunny top, deep underside] */
export const G = { lime: [0xd2e65a, 0x5c9c36], fresh: [0xa6d44c, 0x44903c], jungle: [0x7cc04e, 0x33804a], deep: [0x5fae5a, 0x2c6c4a], gold: [0xe6d95c, 0x7a9434] };
const PINK = { a: [0xffd3e0, 0xf08fb2], b: [0xffb6cd, 0xe27aa4], c: [0xfff0f2, 0xf7afc8] };
const BARK = 0xa8754a, BARK_D = 0x7a5232, MOSS = 0x7aa63a, STEM = 0x6f9a45;
const hash = (n) => { const v = Math.sin(n) * 43758.5453; return v - Math.floor(v); };

/** How deep p sits in clump q = [x, y, z, r, colours, flat]: under 1 = inside. */
const inside = (p, q) => Math.hypot((p[0] - q[0]) / q[3], (p[1] - q[1]) / (q[3] * (q[5] || 0.82)), (p[2] - q[2]) / q[3]);
const crease = (p, me, all) => { let k = 9; for (const q of all) if (q !== me) k = Math.min(k, inside(p, q)); return k; };
/** One ragged clump. o: n petals a tier, tiers, C centre and R size of the whole crown (light top, dark below), all = clumps for the shade
 *  between them, half = sits on the ground, open = no underside, t tile, sway, m. Triangles: n * (3 * tiers - 1) + 2n - 2 (underside), minus hidden ones. */
export function ragged(b, q, o = {}) {
  const [x, y, z, r, g] = q, flat = q[5] || 0.82, n = o.n || 8, T = o.tiers || 3, all = o.all || [q], C = o.C || [x, y, z], R = o.R || r, s = (o.seed || 1) * 1.7 + x * 1.3 + y * 2.9 + z * 2.1, Q = { t: o.t || 'leaf', sway: o.sway === undefined ? 0.25 : o.sway, m: o.m, shadow: o.shadow }, m = b.mOf(Q), end = o.half ? 0.56 : 0.76, rag = o.rag === undefined ? 1 : o.rag;
  const hid = new Map();
  const V = (th, ph, k, v, tier, dark, bright) => {
    const d = [Math.sin(th) * Math.cos(ph), Math.cos(th), -Math.sin(th) * Math.sin(ph)], p = [x + d[0] * k * r, y + d[1] * k * r * flat * (d[1] < 0 && !o.half ? 0.8 : 1), z + d[2] * k * r];
    const N = norm([d[0], d[1] / flat + 0.18, d[2]]), out = norm(sub(p, C)), e = crease(p, q, all), up = clamp(0.56 + N[1] * 0.4 + ((p[1] - C[1]) / R) * 0.26 + (v - 0.5) * 0.24 + bright * 0.12 - dark * 0.3), c = mix(mix(g[1], g[0], smooth(up)), 0xfff2a0, bright > 0 ? up * up * 0.2 : 0);
    const top = tier === 0, w = top ? th * r : Math.sin(((tier + 0.5) / T) * end * Math.PI) * r, U = top ? (Math.cos(ph) * w) / m + s : (ph * w) / m + s, W = top ? (Math.sin(ph) * w) / m : (-th * r) / m;
    const i = b.vert(p, norm(add([N[0] * 0.8, N[1] * 0.8, N[2] * 0.8], out, 0.35)), U, W + s * 0.37, { ...Q, c }, (1 - dark * 0.45) * (0.5 + 0.5 * clamp((e - 0.8) / 0.4)) * (0.74 + 0.26 * clamp(up * 1.8))); hid.set(i, e < 0.84); return i;
  };
  const tri = (a, c, e) => { if (!(hid.get(a) && hid.get(c) && hid.get(e))) b.tri(a, c, e); }; let low;
  for (let t = 0; t < T; t++) {
    const e1 = Math.PI * end * Math.pow((t + 1) / T, 0.86), e0 = t ? Math.PI * end * Math.pow(t / T, 0.86) - 0.3 : 0, turn = s + t * (Math.PI / n) * 1.15, h = (j, k) => hash(s * 7.1 + t * 31.7 + (j % n) * 12.93 + k * 5.31), a = (j) => turn + ((j + (h(j, 0) - 0.5) * 0.35) / n) * TAU + (j === n ? 0 : 0);
    const ang = Array.from({ length: n + 1 }, (_, j) => (j < n ? a(j) : a(0) + TAU)), apex = t ? null : V(0, 0, 1.04, 0.6, 0, 0, 0.5);
    const root = t ? ang.map((p, j) => V(e0, p, 0.8, h(j, 1), t, 1, 0)) : null, val = ang.map((p, j) => V(e1 - (0.14 + 0.2 * h(j, 2)) * rag, p, 0.86, h(j, 3), t, 0.45, 0)), tip = [];
    for (let j = 0; j < n; j++) tip.push(V(Math.min(3, e1 + (0.06 + 0.2 * h(j, 4)) * rag), (ang[j] + ang[j + 1]) / 2 + (h(j, 7) - 0.5) * 0.25, 1.02 + (0.06 + 0.2 * h(j, 5)) * rag, h(j, 6), t, 0, 1));
    for (let j = 0; j < n; j++) { if (t) { tri(root[j], val[j], tip[j]); tri(root[j], tip[j], root[j + 1]); tri(root[j + 1], tip[j], val[j + 1]); } else { tri(apex, val[j], tip[j]); tri(apex, tip[j], val[j + 1]); } }
    low = { val, tip };
  }
  if (o.half || o.open) return;
  const dn = (i) => { const P = b.pos, k = i * 3; const v = b.vertexCount; b.pos.push(P[k], P[k + 1], P[k + 2]); b.nor.push(b.nor[k] * 0.3, -0.9, b.nor[k + 2] * 0.3); b.uvs.push((P[k]) / m, (P[k + 2]) / m); const c = mix(g[1], 0x4a5a2c, 0.25); b.col.push((c >> 16) & 255, (c >> 8) & 255, c & 255, 190); for (let e = 0; e < 4; e++) b.fx.push(b.fx[i * 4 + e]); hid.set(v, hid.get(i)); return v; };
  const ring = []; for (let j = 0; j < n; j++) ring.push(dn(low.val[j]), dn(low.tip[j]));
  const c = b.vert([x, y - r * flat * (o.belly === undefined ? 0.5 : o.belly), z], [0, -1, 0], x / m, z / m, { ...Q, c: mix(g[1], 0x4a5a2c, 0.25) }, 0.55); hid.set(c, crease([x, y - r * flat * 0.5, z], q, all) < 0.84);
  for (let j = 0; j < 2 * n; j++) tri(c, ring[(j + 1) % (2 * n)], ring[j]);
}
export const crown = (b, clumps, o) => clumps.forEach((q) => ragged(b, q, { ...o, all: o.all || clumps }));

/** One painted leaf (kite): p stalk, dir, N the side that is seen. 2 triangles, 4 with o.both. */
export function leaf(b, p, dir, N, L, W, c, o = {}, ao = 1) {
  const d = norm(dir), s = norm(cross(d, N)), up = cross(s, d), M = add(add(p, d, L * 0.42), up, L * (o.arch === undefined ? 0.1 : o.arch)), tip = add(p, d, L), q = { t: 'leaf_big', sway: 0.4, shadow: false, ...o }, H = o.n || N;
  const i = b.vert(p, H, 0.5, 0.02, { ...q, c: mix(c, 0x2a5a30, 0.3) }, ao * 0.75); b.vert(add(M, s, W / 2), norm(add(H, s, 0.35)), 0.98, 0.45, { ...q, c }, ao); b.vert(tip, norm(add(H, d, 0.3)), 0.5, 0.98, { ...q, c: mix(c, 0xf0ec80, 0.2) }, ao); b.vert(add(M, s, -W / 2), norm(add(H, s, -0.35)), 0.02, 0.45, { ...q, c }, ao);
  b.tri(i, i + 1, i + 2).tri(i, i + 2, i + 3); if (o.both) b.tri(i, i + 2, i + 1).tri(i, i + 3, i + 2);
}
/** `count` single leaves over all clumps. Every second one lies over the clump like a shingle (2 triangles), the others stick out of it, rolled
 *  any way and seen from both sides (4), so the outline is leafy from the side and from below. o.petal = colour of loose blossom petals. */
export function leafage(b, all, o, count, size, r) {
  const sum = all.reduce((k, q) => k + q[3] ** 2, 0), C = o.C, lo = o.half ? 0.1 : -0.55;
  for (const q of all) {
    const n = Math.round((count * q[3] ** 2) / sum), g0 = r() * TAU, f = q[5] || 0.82;
    for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) {
      const y = k ? lerp(lo, 0.95, r()) : lerp(lo, 0.95, (i + r() * 0.8) / n), h = Math.sqrt(1 - y * y), a = g0 + (k ? r() * TAU : i * 2.39996 + r() * 0.5), out = i % 2 === 0, d = [Math.cos(a) * h, y, Math.sin(a) * h], p = [q[0] + d[0] * q[3] * 0.74, q[1] + d[1] * q[3] * 0.74 * f * (y < 0 && !o.half ? 0.8 : 1), q[2] + d[2] * q[3] * 0.74], e = crease(add(p, d, q[3] * 0.26), q, all); if (e < 1) continue;
      const N = norm([d[0], d[1] / f, d[2]]), down = norm(add([0, -1, 0], N, N[1])), sd = cross(N, down), tw = (r() - 0.5) * 1.7 + (y > 0.75 ? r() * TAU : 0), dir = norm(add(add([down[0] * Math.cos(tw), down[1] * Math.cos(tw), down[2] * Math.cos(tw)], sd, Math.sin(tw)), N, 0.5 + r() * 0.5)), L = q[3] * 0.2 + size * (0.8 + r() * 0.5);
      const u = clamp(0.5 + N[1] * 0.4 + ((p[1] - C[1]) / o.R) * 0.26 + (r() - 0.5) * 0.35), roll = (r() - 0.5) * 2.4, lit = norm(add(N, norm(sub(p, C)), 0.4)), D = out ? norm(add(add(N, down, 0.35 + r() * 0.5), sd, (r() - 0.5) * 1.2)) : dir, F = out ? norm(add([0, Math.cos(roll), 0], sd, Math.sin(roll))) : N;
      const pink = o.petal && i % 3, c = pink ? o.petal : mix(q[4][1], q[4][0], smooth(u)); leaf(b, p, D, F, out ? L * 1.05 : L, L * 0.6, o.petal && !pink ? mix(0x4f9440, 0xb4d858, u) : c, { sway: o.sway || 0.35, n: lit, both: out, ...(pink ? { t: 'plain' } : {}) }, (0.6 + 0.4 * clamp((e - 0.95) / 0.3)) * (0.7 + 0.3 * clamp(u * 1.8))); break;
    }
  }
}

/** Trunk, branch or root through points. r(t) radius; grain runs along it and twists a little. c0 → c from foot to tip, a0 → a1 shade, moss = green on the upper/north side at the foot. */
export function limb(b, pts, r, o = {}) {
  const seg = o.seg || 5, n = pts.length, st = b.vertexCount, q = { t: 'bark', ...o }, m = b.mOf(q), per = Math.max(1, Math.round((TAU * r(0)) / m)); let side = null, L = 0;
  for (let i = 0; i < n; i++) {
    const d = norm(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])); if (i) L += Math.hypot(...sub(pts[i], pts[i - 1]));
    if (!side) side = norm(cross(Math.abs(d[0]) > 0.9 ? [0, 1, 0] : [0, 0, -1], d)); else side = norm(add(side, d, -(side[0] * d[0] + side[1] * d[1] + side[2] * d[2])));
    const w = cross(d, side), t = i / (n - 1), R = r(t), c = mix(o.c0 || BARK_D, o.c || BARK, t * 2.2 + 0.1), ao = lerp(o.a0 === undefined ? 0.6 : o.a0, o.a1 === undefined ? 1 : o.a1, clamp(t * (o.af || 1.6)));
    for (let j = 0; j <= seg; j++) { const a = (j / seg) * TAU + (o.twist || 0) * t, N = add([side[0] * Math.cos(a), side[1] * Math.cos(a), side[2] * Math.cos(a)], w, Math.sin(a)), k = 1 + (o.lobe ? [0.42, 0.14, 0.06][Math.min(2, i)] * (((j % seg) % 2) ? -0.45 : 1) : 0); b.vert(add(pts[i], N, R * k), N, (j / seg) * per + L * 0.12, L / m, { ...q, c: o.moss ? mix(c, MOSS, o.moss * clamp(1 - t * 1.5) * clamp(0.6 - N[2] * 0.8)) : c }, ao * (o.lobe && i < 2 && (j % seg) % 2 ? 0.75 : 1)); }
  }
  for (let i = 0; i + 1 < n; i++) for (let j = 0; j < seg; j++) { const a = st + i * (seg + 1) + j, c = a + seg + 1; b.tri(a, a + 1, c + 1); if (r((i + 1) / (n - 1)) > 0.004) b.tri(a, c + 1, c); }
}
export const curve = (P, n) => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * (P.length - 1), k = Math.min(P.length - 2, Math.floor(t)), f = t - k, a = P[Math.max(0, k - 1)], p = P[k], q = P[k + 1], z = P[Math.min(P.length - 1, k + 2)]; return [0, 1, 2].map((j) => 0.5 * (2 * p[j] + (q[j] - a[j]) * f + (2 * a[j] - 5 * p[j] + 4 * q[j] - z[j]) * f * f + (3 * p[j] - a[j] - 3 * q[j] + z[j]) * f * f * f)); });
const roots = (b, r, k, R, len) => { for (let i = 0; i < k; i++) { const a = (i / k) * TAU + r() * 0.6, l = len * (0.75 + r() * 0.5), c = Math.cos(a), s = Math.sin(a); limb(b, [[c * R * 0.35, R * 1.9, s * R * 0.35], [c * R * 1.15, R * 0.55, s * R * 1.15], [c * (R + l), -0.08, s * (R + l)]], (t) => R * lerp(0.42, 0.14, t), { seg: 4, a0: 0.85, a1: 0.65, c0: BARK, c: BARK_D }); } };
/** Long arched blade with a middle fold, painted once over its length (palm: feather, leaf_big: banana). w = widths. Returns its middle line. */
function frond(b, p, az, L, e0, e1, w, o = {}) {
  const n = w.length - 1, h = [Math.cos(az), 0, Math.sin(az)], s = [-h[2], 0, h[0]], M = [p], ang = [];
  for (let i = 0; i <= n; i++) ang.push(lerp(e0, e1, Math.pow(i / n, o.pow || 1)));
  for (let i = 0; i < n; i++) { const a = (ang[i] + ang[i + 1]) / 2; M.push(add(add(M[i], h, (Math.cos(a) * L) / n), [0, 1, 0], (Math.sin(a) * L) / n)); }
  const fold = o.fold === undefined ? 0.35 : o.fold, c0 = o.c0 || 0x3f7d3c, c1 = o.c1 || 0x86b84a, q = { t: o.t || 'palm', shadow: o.shadow };
  for (const face of [1, -1]) {
    const id = [];
    for (let i = 0; i <= n; i++) {
      const N = norm(add([0, Math.cos(ang[i]), 0], h, -Math.sin(ang[i]))), f = w[i] / 2, t = i / n, c = mix(c0, c1, t * 0.8 + 0.2), O = { ...q, sway: (o.sway || 0.5) * t }, ao = face > 0 ? lerp(0.6, 1, clamp(t * 2.5)) : 0.72;
      const v = (P, nn, u) => b.vert(P, face > 0 ? nn : norm([-nn[0], -nn[1] * 0.35, -nn[2]]), u, 0.01 + t * 0.98, { ...O, c }, ao);
      if (f < 0.001) { const k = v(M[i], N, 0.5); id.push([k, k, k]); continue; }
      const dn = [-N[0] * f * fold * 2, -N[1] * f * fold * 2, -N[2] * f * fold * 2];
      id.push([v(add(add(M[i], s, -f), dn), norm(add(N, s, -0.45)), 0.01), v(M[i], N, 0.5), v(add(add(M[i], s, f), dn), norm(add(N, s, 0.45)), 0.99)]);
    }
    const T = (x, y, z) => { if (x !== y && y !== z && x !== z) face > 0 ? b.tri(x, y, z) : b.tri(x, z, y); };
    for (let i = 0; i < n; i++) { const A = id[i], B = id[i + 1]; T(A[1], A[2], B[2]); T(A[1], B[2], B[1]); T(A[0], A[1], B[1]); T(A[0], B[1], B[0]); }
  }
  return { M, s, w, L, n, fold };
}
/** Pointed leaflets along both edges of a frond, seen from both sides (k * 4 triangles). */
function fringe(b, F, k, len, c0, c1, t0 = 0.12) {
  for (let i = 0; i < k; i++) {
    const x = i / (k - 1), t = lerp(t0, 0.93, x) * F.n, j = Math.min(F.n - 1, Math.floor(t)), f = t - j, P = mid(F.M[j], F.M[j + 1], f), hw = lerp(F.w[j], F.w[j + 1], f) / 2, d = norm(sub(F.M[j + 1], F.M[j])), l = len * Math.sin((0.25 + 0.7 * x) * Math.PI) + len * 0.2, g = (F.L * 0.5) / k;
    let N = norm(cross(F.s, d)); if (N[1] < 0) N = [-N[0], -N[1], -N[2]];
    for (const s of [-1, 1]) {
      const e = add(add(P, F.s, s * hw * 0.9), N, -hw * F.fold * 1.8), o = { t: 'leaf_big', sway: 0.5 * (t / F.n), shadow: false }, c = mix(c0, c1, t / F.n), nn = norm(add(N, F.s, s * 0.5));
      const i0 = b.vert(add(e, d, -g), nn, 0.3, 0.3, { ...o, c: mix(c, c0, 0.3) }); b.vert(add(e, d, g), nn, 0.7, 0.3, { ...o, c }); b.vert(add(add(add(e, F.s, s * l * 0.8), d, l * 0.75), [0, -1, 0], l * 0.4), nn, 0.5, 0.98, { ...o, c: mix(c, 0xe0ec80, 0.25) });
      b.tri(i0, i0 + 1, i0 + 2).tri(i0, i0 + 2, i0 + 1);
    }
  }
}
/** Five-petal flower facing N, every petal round: 20 triangles. */
export function flower(b, p, N, r, c, heart = 0xf2c84b) {
  const a = norm(cross(N, [0.31, 0.2, 0.93])), d = cross(N, a), q = { sway: 0.2, shadow: false }, i = b.vert(add(p, N, -r * 0.15), N, 0, 0, { ...q, c: mix(c, heart, 0.75) });
  for (let k = 0; k < 20; k++) { const e = k % 4, t = ((k + (e === 1 ? -0.35 : e === 3 ? 0.35 : 0)) / 20) * TAU, R = r * [0.5, 0.93, 1.02, 0.93][e]; b.vert(add(add(add(p, a, Math.cos(t) * R), d, Math.sin(t) * R), N, r * (e ? 0.25 : 0.12)), norm(add(N, a, Math.cos(t) * 0.3)), 0.025 * k, 0.1, { ...q, c: e ? c : mix(c, heart, 0.35) }); }
  for (let k = 0; k < 20; k++) b.tri(i, i + 1 + k, i + 1 + ((k + 1) % 20));
}
/** Hanging vine: a thin winding stem with pairs of painted leaves. Triangles: 4 + n * (o.one ? 2 : 4). */
export function strand(b, p, L, n, size, c, r, o = {}) {
  const out = o.out || [0, 0, 1], s = norm(cross([0, 1, 0], out)), at = (t) => add(add(p, [0, -L * t, 0]), s, Math.sin(t * 5 + p[0]) * 0.05);
  for (let k = 0; k < 2; k++) { const u = k ? out : s, P = [at(0), at(1)], i = b.vertexCount, q = { t: 'bark', c: 0x6d7f3a, shadow: false }; P.forEach((e, j) => { for (const f of [-1, 1]) b.vert(add(e, u, f * 0.025), k ? s : out, f * 0.05, j * L, { ...q, sway: j * 0.5 }); }); b.tri(i, i + 2, i + 3).tri(i, i + 3, i + 1); }
  for (let i = 0; i < n; i++) { const t = (i + 0.4) / n, k = i % 2 ? 1 : -1, N = norm(add(add(out, [0, 1, 0], 0.5), s, k * 0.45)); leaf(b, at(t), add(add([0, -0.75, 0], s, k * (0.75 + r() * 0.4)), out, 0.2), N, size * (1.15 - 0.4 * t) * (0.85 + r() * 0.3), size * 0.6, mix(c[1], c[0], 0.4 + r() * 0.6), { sway: 0.1 + 0.4 * t, both: !o.one }); }
}
/** Round fruit, 64 triangles. */
export const fruit = (b, x, y, z, q, c) => b.blob(x, y, z, q, q * 1.05, q, { seg: 8, rings: 5, c, ao0: 0.6, sway: 0.25, shadow: false });
/** Cheap copy for far away: clumps [x, y, z, r, colours, flat] with 5 petals in 2 tiers (24 triangles) and a three-sided trunk (6). */
export function farTree(b, H, r, clumps, C, R, o = {}) {
  b.cyl(0, 0, 0, r, r * 0.6, H, { seg: 3, cap: '', t: 'bark', c: BARK }); clumps.forEach((q) => ragged(b, q, { C, R, n: 5, tiers: 2, open: true, ...o, all: clumps }));
}

export function prefabs(w) {
  const R = (n) => w.L.rng(n);
  // ---- round street trees: big clumps in base, small clumps, limbs and single leaves in near
  const tree = (name, T) => {
    const big = T.big, small = T.small, all = big.concat(small), base = { C: T.centre, R: T.R, seed: T.seed, t: T.t, petal: T.petal };
    w.prefab(name, {
      base: (b) => {
        limb(b, curve(T.trunk, T.ts || 4), (t) => lerp(T.r0, T.r1, Math.pow(t, 0.45)), { seg: 6, lobe: true, twist: 0.7, moss: 0.7 });
        for (const q of (T.limbs || []).slice(0, 2)) limb(b, q.p, (t) => lerp(q.r, q.r * 0.45, t), { seg: 4, a0: 0.9, a1: 0.55, af: 1 });
        crown(b, big, { ...base, all, n: T.n || 8, tiers: 3 });
      },
      near: (b) => {
        const r = R(T.seed * 77); crown(b, small, { ...base, all, n: 6, tiers: 2 });
        for (const q of (T.limbs || []).slice(2)) limb(b, q.p, (t) => lerp(q.r, q.r * 0.45, t), { seg: 4, a0: 0.9, a1: 0.5, af: 1 });
        leafage(b, all, base, T.leaves || 62, T.leaf || 0.62, r);
        for (const [x, y, z, s, c] of T.fruit || []) fruit(b, x, y, z, s, c);
      },
      far: (b) => farTree(b, T.centre[1] - T.R * 0.3, T.r0 * 1.1, T.far, T.centre, T.R, { t: T.t }),
      solids: T.solids,
    });
  };
  tree('tree_a', { seed: 3, R: 3.2, centre: [0, 5.1, 0], r0: 0.42, r1: 0.25, trunk: [[0, -0.1, 0], [0.08, 1.4, 0.05], [-0.1, 3, 0], [0.05, 4.4, 0]],
    big: [[0.1, 5.8, -0.1, 1.95, G.lime], [-1.6, 4.75, 0.5, 1.7, G.fresh], [1.45, 4.6, 0.95, 1.65, G.jungle], [0.35, 4.8, -1.6, 1.65, G.fresh]],
    small: [[-0.2, 4.35, 1.75, 1.1, G.lime], [1.9, 5.5, -0.7, 1.05, G.fresh], [-1.35, 5.95, -1.0, 1.05, G.gold]],
    limbs: [{ r: 0.2, p: [[0, 2.4, 0], [-0.7, 3.2, 0.2], [-1.5, 4, 0.5]] }, { r: 0.2, p: [[0, 2.6, 0], [0.7, 3.3, 0.4], [1.4, 4, 0.9]] }, { r: 0.17, p: [[0, 2.7, 0], [0.1, 3.4, -0.6], [0.3, 4, -1.3]] }],
    fruit: [[-1.8, 3.78, 1.4, 0.14, 0xf2913c], [1.2, 3.68, 1.9, 0.14, 0xf2a53c], [0.1, 3.7, 2.35, 0.13, 0xf2913c]],
    far: [[0.1, 5.7, 0, 2.2, G.lime], [0, 4.7, 0, 3.0, G.fresh, 0.6]],
    solids: [[-0.32, 0, -0.32, 0.32, 3.6, 0.32], [-2.1, 3.9, -1.7, 2.1, 5.5, 1.6], [-1.2, 5.5, -1.2, 1.3, 7.0, 1.1]] });
  tree('tree_b', { seed: 8, R: 3.3, centre: [0, 5.3, 0], r0: 0.38, r1: 0.22, trunk: [[0, -0.1, 0], [-0.22, 1.5, 0], [0.12, 3.1, 0.1], [0.25, 4.8, 0.1]],
    big: [[0.45, 6.4, 0.1, 1.6, G.fresh], [-1.35, 5.2, -0.3, 1.6, G.jungle], [1.65, 4.95, -0.2, 1.5, G.lime], [-0.1, 4.5, 1.1, 1.35, G.fresh]],
    small: [[0.4, 5.1, -1.4, 1.3, G.deep], [-0.75, 6.4, 0.65, 0.95, G.lime], [-2.2, 4.3, 0.5, 0.95, G.fresh], [1.45, 4.5, 1.0, 1.0, G.deep]], leaves: 62,
    limbs: [{ r: 0.2, p: [[0, 2.1, 0.05], [-0.7, 3.3, -0.1], [-1.35, 4.6, -0.3]] }, { r: 0.18, p: [[0.1, 2.6, 0.1], [0.9, 3.5, 0], [1.6, 4.3, -0.2]] }],
    far: [[0.4, 6.0, 0, 1.95, G.fresh, 0.95], [0, 4.75, 0, 2.7, G.jungle, 0.62]],
    solids: [[-0.35, 0, -0.3, 0.35, 3.7, 0.4], [-2.1, 4, -1.3, 2.3, 5.8, 1.5], [-0.7, 5.8, -0.9, 1.5, 7.3, 1.1]] });
  tree('tree_small', { seed: 5, R: 1.7, centre: [0, 2.75, 0], r0: 0.18, r1: 0.11, ts: 3, trunk: [[0, -0.05, 0], [0.09, 1, 0], [0, 2.3, 0]], leaf: 0.4, leaves: 54, n: 7,
    big: [[0, 3.05, 0, 1.1, G.lime], [-0.75, 2.4, 0.3, 0.88, G.fresh], [0.72, 2.45, -0.15, 0.9, G.jungle]],
    small: [[0.2, 2.3, 0.8, 0.62, G.fresh], [-0.15, 2.45, -0.85, 0.7, G.jungle], [0.75, 3.15, 0.45, 0.55, G.gold]],
    limbs: [{ r: 0.09, p: [[0.05, 1.2, 0], [-0.3, 1.7, 0.1], [-0.7, 2.1, 0.3]] }, { r: 0.09, p: [[0.05, 1.3, 0], [0.35, 1.8, 0], [0.7, 2.2, -0.1]] }],
    fruit: [[-0.9, 1.88, 0.75, 0.09, 0xe8503c], [0.9, 1.91, 0.35, 0.09, 0xe8503c], [0.2, 1.88, 1.15, 0.09, 0xf07048], [1.25, 1.95, -0.4, 0.09, 0xe8503c]],
    far: [[0, 3.0, 0, 1.2, G.lime], [0, 2.4, 0, 1.55, G.fresh, 0.6]],
    solids: [[-0.15, 0, -0.15, 0.15, 1.9, 0.15], [-1, 2, -0.9, 1, 3.5, 0.9]] });
  tree('tree_blossom', { seed: 12, R: 2.7, centre: [0, 4, 0], r0: 0.33, r1: 0.17, trunk: [[0, -0.1, 0], [0.25, 1.1, 0], [-0.1, 2.3, 0.1], [0.1, 3.5, 0]], leaf: 0.42, leaves: 60, t: 'blossom', petal: 0xffb8cc,
    big: [[0.1, 4.75, 0, 1.45, PINK.c], [-1.4, 3.9, 0.3, 1.35, PINK.a], [1.4, 3.85, 0.35, 1.35, PINK.b], [0, 3.85, -1.3, 1.3, PINK.a]],
    small: [[0, 3.55, 1.35, 0.95, PINK.c], [1.35, 4.75, -0.7, 0.85, PINK.a], [-1.15, 4.85, -0.65, 0.85, PINK.b]],
    limbs: [{ r: 0.17, p: [[0.1, 1.6, 0], [-0.7, 2.4, 0.1], [-1.35, 3.2, 0.3]] }, { r: 0.17, p: [[0.05, 1.7, 0], [0.8, 2.4, 0.2], [1.35, 3.1, 0.35]] }, { r: 0.13, p: [[0, 1.9, 0], [0, 2.7, -0.6], [0, 3.2, -1.1]] }],
    far: [[0, 4.6, 0, 1.65, PINK.c], [0, 3.75, 0, 2.4, PINK.a, 0.6]],
    solids: [[-0.25, 0, -0.25, 0.3, 2.9, 0.25], [-1.8, 3.2, -1.4, 1.8, 4.7, 1.2], [-0.9, 4.7, -0.9, 1, 5.7, 0.9]] });

  // ---- hero: the rooftop jungle tree. Two thick level branches (along +X and -X, underside y 4.2) carry tire swings.
  {
    const big = [[0, 7.4, -0.2, 2.6, G.lime, 0.62], [-3.1, 6.1, 0.2, 2.25, G.fresh, 0.68], [3.2, 6.2, 0.3, 2.25, G.lime, 0.66], [-0.3, 6.0, 2.5, 2.1, G.jungle, 0.7], [0.5, 6.2, -2.7, 2.15, G.fresh, 0.7]];
    const small = [[-2.0, 7.4, 1.3, 1.4, G.lime], [1.9, 7.4, 1.2, 1.4, G.fresh], [-1.7, 7.1, -1.9, 1.35, G.jungle], [2.2, 7.0, -1.7, 1.35, G.lime], [-4.6, 5.5, 0.9, 1.25, G.lime], [4.7, 5.6, -0.4, 1.25, G.fresh], [0.2, 5.2, 3.7, 1.1, G.fresh]];
    const all = big.concat(small), C = { C: [0, 5.9, 0], R: 4.6, seed: 21 };
    w.prefab('tree_big', {
      base: (b) => {
        limb(b, curve([[0, -0.3, 0], [0.12, 1.2, 0.05], [-0.15, 2.8, 0], [0.1, 4.4, 0], [0, 6, 0]], 5), (t) => lerp(0.92, 0.42, Math.pow(t, 0.5)), { seg: 8, lobe: true, twist: 0.6, moss: 0.8 });
        for (const s of [-1, 1]) limb(b, curve([[0, 3.2, 0], [s * 1.2, 4.2, 0.05], [s * 3, 4.55, 0.1], [s * 4.3, 5.2, 0.2]], 3), (t) => lerp(0.44, 0.17, t), { seg: 5, a0: 0.9, a1: 0.65, af: 1 });
        crown(b, big, { ...C, all, n: 9, tiers: 3 });
      },
      near: (b) => {
        const r = R(2121); crown(b, small, { ...C, all, n: 7, tiers: 2 });
        for (const [x, z] of [[-0.3, 2.6], [0.5, -2.6], [2.2, 2.1]]) limb(b, curve([[0, 3.3 + r(), 0], [x * 0.4, 4.6, z * 0.4], [x, 5.6, z]], 2), (t) => lerp(0.3, 0.1, t), { seg: 4, a0: 0.9, a1: 0.6, af: 1 });
        for (let i = 0; i < 7; i++) {      // roots creep out and drop over the edge of a planter or roof
          const a = (i / 7) * TAU + r() * 0.4, c = Math.cos(a), s = Math.sin(a), l = 1.75 + r() * 0.8;
          limb(b, [[c * 0.5, 1.5, s * 0.5], [c * 1.1, 0.5, s * 1.1], [c * l, 0.16, s * l], [c * (l + 0.6), -0.9 - r(), s * (l + 0.6)]], (t) => lerp(0.34, 0.06, t), { seg: 4, a0: 0.9, a1: 0.7, c0: BARK, c: BARK_D });
        }
        leafage(b, all, C, 110, 0.75, r);
        for (let i = 0; i < 6; i++) { const a = i * 2.4 + 0.5, d = 1.9 + r() * 2.2, x = Math.cos(a) * d, z = Math.sin(a) * d * 0.8; strand(b, [x, 5.2, z], 1.5 + r() * 1.4, 6, 0.32, i % 2 ? G.fresh : G.lime, r, { out: norm([x, 0, z]) }); }
        for (let i = 0; i < 12; i++) { const t = i / 12, a = t * 9, y = 0.8 + t * 3, q = 0.84 - t * 0.2, N = [Math.cos(a), 0.25, Math.sin(a)]; leaf(b, [N[0] * q, y, N[2] * q], [-N[2], 0.4, N[0]], N, 0.36, 0.26, i % 3 ? G.fresh[0] : G.jungle[0], { sway: 0 }); }      // climber on the trunk
      },
      far: (b) => farTree(b, 5.2, 0.95, [[0, 7.1, 0, 3.1, G.lime, 0.62], [0, 5.9, 0, 4.9, G.fresh, 0.42]], [0, 5.9, 0], 4.6, { n: 7 }),
      solids: [[-0.65, 0, -0.65, 0.7, 4.4, 0.7], [-4.2, 4.15, -0.3, 4.2, 4.75, 0.4], [-3.9, 5.2, -1.6, 3.9, 6.9, 1.9], [-1.7, 5.2, -3.8, 1.9, 6.8, 3.6], [-1.9, 6.9, -1.7, 1.9, 8.5, 1.4]],
    });
  }

  // ---- palms: feather-painted fronds, ringed trunk, coconuts
  const PC0 = 0x3f8a3c, PC1 = 0xa6d44e;
  const palm = (name, H, L, k, lean, seed) => {
    const T = curve([[0, -0.1, 0], [lean * 0.12, H * 0.3, 0], [lean * 0.5, H * 0.68, 0.05], [lean, H, 0]], 4), top = T[4], s = H / 8, rad = (t) => lerp(0.36, 0.17, Math.pow(t, 0.6)) * (0.45 + 0.55 * s), W = L * 0.34, big = [W * 0.25, W, W * 0.72, 0];
    const each = (sd, n, up, f) => { const r = R(sd); for (let i = 0; i < n; i++) f((i / n) * TAU + r() * 0.35 + (up ? 0.4 : 0), (up ? 0.95 : 0.6) + r() * 0.25, (up ? -0.75 : -1.25) - r() * 0.25); };
    w.prefab(name, {
      base: (b) => { limb(b, T, rad, { seg: 6, m: 1, c0: 0x8f6c46, c: 0xc49a68, twist: 0.4 }); each(seed, k, false, (a, e0, e1) => frond(b, top, a, L, e0, e1, big, { c0: PC0, c1: PC1 })); },
      near: (b) => {
        each(seed + 1, 3, true, (a, e0, e1) => frond(b, add(top, [0, 0.05, 0]), a, L * 0.8, e0, e1, [W * 0.25, W * 0.9, 0], { c0: 0x5b9a41, c1: 0xc0de58 }));
        const tmp = new b.constructor(); let q0 = 0; each(seed, k, false, (a, e0, e1) => { if (q0++ % 2 === 0) fringe(b, frond(tmp, top, a, L, e0, e1, big), 4, L * 0.17, PC0, PC1, 0.3); });
        const n = H > 5 ? 5 : 2; for (let i = 1; i <= n; i++) { const t = i / (n + 1), q = t * 4, j = Math.floor(q), p = mid(T[j], T[j + 1], q - j), d = norm(sub(T[j + 1], T[j])), R0 = rad(t); limb(b, [p, add(p, d, 0.16 * (0.5 + s / 2))], (x) => R0 * lerp(1.0, 1.28, x), { seg: 6, m: 1, c0: 0x8a6a48, c: 0xa98459, a0: 0.75, a1: 1 }); }
        for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.6, q = 0.2 * (0.5 + s / 2); fruit(b, top[0] + Math.cos(a) * q * 1.5, top[1] - q * 1.3, top[2] + Math.sin(a) * q * 1.5, q, 0x8a5c34); }
      },
      far: (b) => { b.push().move(0, 0, 0); limb(b, [T[0], T[2], T[4]], rad, { seg: 3, c: 0xb08c62 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.2, c = Math.cos(a), z = Math.sin(a), q = { t: 'palm', sway: 0.3 }, P = [top, add(top, [c * L * 0.5 - z * W * 0.6, L * 0.16, z * L * 0.5 + c * W * 0.6]), add(top, [c * L * 0.86, -L * 0.36, z * L * 0.86]), add(top, [c * L * 0.5 + z * W * 0.6, L * 0.16, z * L * 0.5 - c * W * 0.6])], n = norm([c * 0.4, 1, z * 0.4]), i0 = b.vertexCount; P.forEach((p, j) => b.vert(p, n, [0.5, 1, 0.5, 0][j], [0, 0.5, 1, 0.5][j], { ...q, c: mix(PC0, PC1, [0.2, 0.7, 1, 0.7][j]) })); b.tri(i0, i0 + 1, i0 + 2).tri(i0, i0 + 2, i0 + 3).tri(i0, i0 + 2, i0 + 1).tri(i0, i0 + 3, i0 + 2); } b.pop(); },
      solids: [[Math.min(0, lean * 0.3) - 0.2 * s - 0.08, 0, -0.25 * s - 0.05, Math.max(0, lean * 0.3) + 0.2 * s + 0.08, H * 0.5, 0.25 * s + 0.05], [Math.min(lean * 0.35, lean) - 0.2, H * 0.5, -0.2, Math.max(lean * 0.35, lean) + 0.2, H, 0.25], [top[0] - L * 0.35, H - 0.05, -L * 0.35, top[0] + L * 0.35, H + 0.2, L * 0.35]],
    });
  };
  palm('palm', 7.2, 3.1, 8, 0.9, 41); palm('palm_small', 3.2, 2.0, 7, -0.35, 47);

  // ---- pine: every tier is a ring of feather-painted boughs drooping over the next
  {
    const tiers = [[1.0, 2.2, 1.9, 9], [2.2, 1.85, 1.9, 9], [3.4, 1.5, 1.8, 8], [4.6, 1.1, 1.7, 7], [5.7, 0.7, 2.0, 6]], lit = [0x4f9a55, 0x5aa656, 0x68b259, 0x7cbe5b, 0x9ccc62], dark = 0x1f5a40;
    const skirt = (b, [y, r, h, n], i) => {
      const r0 = R(700 + i), q = { t: 'palm', sway: 0.15 }, c = lit[i], a0 = i * 0.5, ap = i === 4 ? 0 : r * 0.12, low = [];
      for (let j = 0; j < n; j++) {
        const a = a0 + (j / n) * TAU, st = (0.5 / n) * TAU, k = 0.92 + r0() * 0.22, e = r0() * 0.18 * r, v = (A, R0, Y, u, t, col, ao, up) => b.vert([Math.cos(A) * R0, Y, -Math.sin(A) * R0], norm([Math.cos(A), up, -Math.sin(A)]), u, t, { ...q, c: col }, ao);
        const x = v(a, ap, y + h, 0.5, 0.02, mix(dark, c, 0.5), i === 4 ? 1 : 0.55, 0.8), l = v(a - st, r * 0.74, y + h * 0.3, 0.02, 0.6, mix(dark, c, 0.45), 0.7, 0.5), t = v(a, r * k, y - e, 0.5, 0.98, mix(c, 0xe0e888, 0.22), 1, 0.7), g = v(a + st, r * 0.74, y + h * 0.3, 0.98, 0.6, mix(dark, c, 0.45), 0.7, 0.5); b.tri(x, l, t).tri(x, t, g); low.push([l, t, g]);
      }
      const o = b.vert([0, y + h * 0.35, 0], [0, -1, 0], 0.5, 0.5, { ...q, c: dark }, 0.5); for (const [l, t, g] of low) { const u = [l, t, g].map((m) => { const p = b.pos.slice(m * 3, m * 3 + 3); return b.vert(p, [0, -1, 0], p[0] / 2, p[2] / 2, { ...q, c: dark }, 0.6); }); b.tri(o, u[1], u[0]).tri(o, u[2], u[1]); }
    };
    w.prefab('pine', {
      base: (b) => { limb(b, [[0, -0.1, 0], [0, 0.6, 0], [0, 1.9, 0]], (t) => lerp(0.36, 0.25, t), { seg: 6, lobe: true, moss: 0.6 }); tiers.forEach((q, i) => skirt(b, q, i)); },
      near: (b) => {
        const r = R(99); roots(b, r, 3, 0.3, 0.45);
        tiers.forEach(([y, q, h], i) => { const n = 13 - i * 2; for (let j = 0; j < n; j++) { const a = (j / n) * TAU + r() * 0.3, f = 0.5 + r() * 0.4, c = Math.cos(a), s = Math.sin(a), N = norm([c, 0.7, s]); leaf(b, [c * q * f, y + h * (1 - f) * 0.75 + 0.12, s * q * f], [c, -0.35, s], N, q * 0.42 + 0.2, 0.46 * q ** 0.5, mix(0x3f8f4c, 0x9ccc62, r()), { t: 'palm', sway: 0.2 }); } });
        for (let i = 0; i < 5; i++) { const a = i * 2.4, q = 1.75 - (i % 3) * 0.4; b.cyl(Math.cos(a) * q, 1.0 + (i % 3) * 1.15, Math.sin(a) * q, 0.05, 0.1, 0.26, { seg: 5, t: 'bark', c: 0x9a6236, cap: 'b', shadow: false }); }
      },
      far: (b) => { b.cyl(0, 0, 0, 0.36, 0.3, 1.6, { seg: 3, cap: '', t: 'bark', c: BARK }); [[1, 2.2, 2.6, 7], [2.9, 1.6, 2.4, 6], [4.8, 1.05, 2.8, 5]].forEach(([y, r, h, n], i) => { for (let j = 0; j < n; j++) { const a = (j / n) * TAU + i, st = Math.PI / n, V = (A, R0, Y, u, t, col) => b.vert([Math.cos(A) * R0, Y, -Math.sin(A) * R0], norm([Math.cos(A), 0.6, -Math.sin(A)]), u, t, { t: 'palm', c: col, sway: 0.15 }), c = lit[i * 2], x = V(a, 0, y + h, 0.5, 0, mix(dark, c, 0.7)), l = V(a - st, r * 0.8, y + h * 0.15, 0, 0.6, mix(dark, c, 0.55)), t = V(a, r * 1.03, y - 0.1, 0.5, 1, c), g = V(a + st, r * 0.8, y + h * 0.15, 1, 0.6, mix(dark, c, 0.55)); b.tri(x, l, t).tri(x, t, g); } }); },
      solids: [[-0.28, 0, -0.28, 0.28, 1.5, 0.28], [-1.2, 1.4, -1.2, 1.2, 2.7, 1.2], [-0.85, 2.7, -0.85, 0.85, 4.9, 0.85], [-0.4, 4.9, -0.4, 0.4, 7.2, 0.4]],
    });
  }

  // ---- willow: low dome with hanging leafy curtains
  {
    const W = [G.lime, [0xb0d254, 0x4c8838], [0x90c04c, 0x3f7c3a]], big = [[0, 5.2, 0, 1.95, W[0], 0.75], [-1.35, 4.7, 0.3, 1.45, W[1], 0.8], [1.3, 4.65, -0.2, 1.5, W[1], 0.8]], small = [[0.1, 4.6, 1.35, 1.2, W[0]], [0, 4.6, -1.4, 1.25, W[2]]], all = big.concat(small), C = { C: [0, 4.6, 0], R: 2.6, seed: 31 };
    const ribbon = (b, a, q, y, L, wd, g, dn = 0.12) => {      // one hanging curtain strip with zigzag edges, both sides: 10 triangles
      const c = Math.cos(a), s = Math.sin(a), P = [[q * 0.86, y + 0.35, 0.6], [q * (1 + dn), y - L * 0.35, 1.1], [q * (0.98 + dn), y - L * 0.75, 0.7], [q * (0.93 + dn), y - L, 0]], st = b.vertexCount;
      P.forEach(([R0, Y, k], i) => { for (const e of k ? [-1, 1] : [0]) b.vert([c * R0 - (s * e * k * wd) / 2, Y - (e > 0 ? L * 0.08 : 0), s * R0 + (c * e * k * wd) / 2], norm([c - s * e * 0.4, 0.35, s + c * e * 0.4]), (e * wd) / 3 + a, Y / 2, { t: 'leaf', c: mix(g[0], g[1], [0.35, 0.05, 0.25, 0.4][i]), sway: i * 0.2, shadow: false }, [0.6, 1, 0.95, 0.9][i]); });
      for (const [x, z, v] of [[0, 2, 1], [1, 2, 3], [2, 4, 3], [3, 4, 5], [4, 6, 5]]) b.tri(st + x, st + z, st + v).tri(st + x, st + v, st + z);
    };
    w.prefab('willow', {
      base: (b) => { limb(b, curve([[0, -0.1, 0], [0.3, 1.5, 0], [-0.15, 3, 0], [0, 4.6, 0]], 4), (t) => lerp(0.46, 0.26, Math.pow(t, 0.5)), { seg: 6, lobe: true, twist: 0.8, moss: 0.8 }); crown(b, big, { ...C, all, n: 7, tiers: 3 }); const r = R(311); for (let i = 0; i < 12; i++) ribbon(b, (i / 12) * TAU + r() * 0.25, 2.2 + r() * 0.35, 4.7, 2.3 + r() * 1.2, 0.95, W[i % 3]); },
      near: (b) => { const r = R(312); crown(b, small, { ...C, all, n: 6, tiers: 2 }); for (let i = 0; i < 16; i++) ribbon(b, (i / 16) * TAU + r() * 0.2, (i % 2 ? 2.55 : 1.95) + r() * 0.3, 4.85 + r() * 0.3, 2.2 + r() * 1.6, 0.42, W[(i * 2) % 3], i % 2 ? 0.16 : 0.1); for (const x of [-1, 1]) limb(b, [[0, 2.4, 0], [x * 0.7, 3.5, 0.1], [x * 1.3, 4.5, 0.1]], (t) => lerp(0.22, 0.1, t), { seg: 4, a0: 0.9, a1: 0.6, af: 1 }); leafage(b, all, C, 30, 0.55, r); },
      far: (b) => { farTree(b, 4.6, 0.5, [[0, 5.0, 0, 2.5, W[0], 0.66]], C.C, C.R, { n: 6 }); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU, c = Math.cos(a), s = Math.sin(a), k = b.vertexCount; [[2.4, 5, -0.9], [2.4, 5, 0.9], [2.45, 2.1 + (i % 3) * 0.4, 0]].forEach(([q, y, e], j) => b.vert([c * q - s * e, y, s * q + c * e], [c, 0.3, s], e / 2, y / 2, { t: 'leaf', c: mix(W[i % 3][1], W[i % 3][0], j === 2 ? 0.7 : 0.85), sway: 0.2 })); b.tri(k, k + 2, k + 1).tri(k, k + 1, k + 2); } },
      solids: [[-0.35, 0, -0.35, 0.4, 3.9, 0.35], [-1.7, 4, -1.2, 1.7, 5.4, 1.2], [-1, 5.4, -1, 1, 6.2, 1]],
    });
  }

  // ---- banana plant 3.8 m: soft stems, big ribbed paddles, a bunch of bananas (front)
  {
    const top = [0.05, 1.75, 0], B0 = 0x4a9a3e, B1 = 0xaed958, A = [0.2, 1.25, 2.3, 3.4, 4.35, 5.4], each = (f) => { const r = R(61); for (const a of A) f(a, 2.1 + r() * 0.5, 1.15 - r() * 0.2, -0.75 - r() * 0.4); }, wd = [0.12, 0.52, 0.74, 0.76, 0.56, 0], S0 = { seg: 9, m: 1, c0: 0x8f9048, c: 0xb4c866 }, big = (o) => ({ t: 'leaf_big', c0: B0, c1: B1, fold: 0.22, sway: 0.35, ...o });
    w.prefab('banana_plant', {
      base: (b) => { limb(b, [[0, -0.05, 0], [0.04, 0.9, 0], top], (t) => lerp(0.24, 0.12, t), S0); each((a, L, e0, e1) => frond(b, top, a, L, e0, e1, wd, big())); },
      near: (b) => {
        for (let i = 0; i < 2; i++) frond(b, add(top, [0, 0.03, 0]), i * 2.6 + 0.7, 1.9, 1.4, 0.25 - i * 0.25, [0.08, 0.44, 0.55, 0.42, 0], big({ c0: 0x62a543, c1: 0xcbe466, fold: 0.25 }));
        limb(b, [[0.42, -0.05, 0.22], [0.5, 0.75, 0.3]], () => 0.1, { ...S0, seg: 5 }); for (let i = 0; i < 3; i++) frond(b, [0.5, 0.72, 0.3], i * 2 + 0.4, 1, 1.2, -0.4, [0.06, 0.3, 0.34, 0.2, 0], big());
        limb(b, [top, [0.1, 1.72, 0.48], [0.1, 0.98, 0.55]], () => 0.04, { seg: 3, t: 'plain', c0: STEM, c: STEM });
        for (let k = 0; k < 2; k++) for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + k * 0.6, c = Math.cos(a), s = Math.sin(a), y = 1.28 + k * 0.2, z = 0.55; limb(b, [[0.1 + c * 0.03, y - 0.02, z + s * 0.03], [0.1 + c * 0.11, y - 0.02, z + s * 0.11], [0.1 + c * 0.165, y + 0.05, z + s * 0.165], [0.1 + c * 0.17, y + 0.15, z + s * 0.17], [0.1 + c * 0.15, y + 0.2, z + s * 0.15]], (t) => [0.022, 0.042, 0.046, 0.03, 0.001][Math.round(t * 4)], { seg: 5, t: 'plain', c0: 0xd9b23a, c: 0xf7d44c, a0: 0.7 }); }
        fruit(b, 0.1, 0.92, 0.55, 0.11, 0x9a4468);
      },
      far: (b) => { b.cyl(0, 0, 0, 0.24, 0.14, 1.8, { seg: 3, cap: '', c: 0x93a84e }); for (let i = 0; i < 5; i++) { const a = i * 1.257, c = Math.cos(a), s = Math.sin(a), n = norm([c * 0.4, 1, s * 0.4]), k = b.vertexCount; [[0, 0, 1.75], [1, 0.45, 2.75], [1.95, 0, 2.2], [1, -0.45, 2.75]].forEach(([q, e, y], j) => b.vert([c * q - s * e, y, s * q + c * e], n, [0.5, 1, 0.5, 0][j], [0, 0.5, 1, 0.5][j], { t: 'leaf_big', c: mix(B0, B1, [0.2, 0.7, 1, 0.7][j]), sway: 0.3 })); b.tri(k, k + 2, k + 1).tri(k, k + 3, k + 2).tri(k, k + 1, k + 2).tri(k, k + 2, k + 3); } },
      solids: [[-0.16, 0, -0.16, 0.2, 1.8, 0.16]],
    });
  }

  // ---- low plants
  w.prefab('flowerbed', { near: (b) => {
    const r = R(81), col = [0xef6b5a, 0xf4b43c, 0xf39ab4, 0xfaf1df, 0xb489d6, 0xf2d04c]; b.box(0, -0.04, 0, 1.96, 0.12, 0.96, { t: 'dirt', c: 0x8a6446, bevel: 0.05, no: 'b' });
    for (let i = 0; i < 18; i++) {
      const x = ((i % 6) - 2.5) * 0.32 + (r() - 0.5) * 0.1, z = (Math.floor(i / 6) - 1) * 0.3 + (r() - 0.5) * 0.1, y = 0.28 + r() * 0.2 - Math.abs(z) * 0.2, c = col[(Math.floor(i / 2.4) * 5 + (i % 2)) % 6], a = r() * TAU;
      flower(b, [x, y, z], norm([x * 0.25 + (r() - 0.5) * 0.5, 1, z * 0.6 + 0.2]), 0.12 + r() * 0.035, c, c === 0xf2d04c ? 0xb5642c : 0xf7cf4a);
      for (const s of [0, 2.1, 4.2]) leaf(b, [x, 0.05, z], [Math.cos(a + s), 0.75, Math.sin(a + s)], norm([-Math.cos(a + s) * 0.6, 1, -Math.sin(a + s) * 0.6]), y * 0.85, 0.15, mix(0x3f8240, 0x8abb4a, r()), { sway: 0.15, both: true });
    }
  } });
  w.prefab('fern', { near: (b) => { const r = R(71); for (let i = 0; i < 9; i++) { const up = i > 5; frond(b, [0, 0.02, 0], i * 1.047 + r() * 0.3 + (up ? 0.5 : 0), (up ? 0.8 : 1.0) * (0.85 + r() * 0.3), up ? 1.25 : 0.95, up ? 0.1 : -0.65, [0.1, 0.4, 0], { c0: 0x3d8a40, c1: i % 2 ? 0xb6dc58 : 0x8cc84e, fold: 0.3, sway: 0.35, shadow: false }); } } });
  const bush = (name, flowers) => {
    const big = [[-0.2, 0.18, 0, 0.8, G.fresh, 0.85], [0.52, 0.12, 0.12, 0.64, flowers ? G.deep : G.jungle, 0.85], [0.05, 0.08, -0.45, 0.55, G.lime, 0.85]], small = [[0.1, 0.12, 0.5, 0.5, G.lime], [-0.75, 0.08, 0.3, 0.45, G.jungle]], all = big.concat(small), C = { C: [0, 0.2, 0], R: 0.9, seed: flowers ? 55 : 51, half: true, sway: 0.15, m: 1.4 };
    w.prefab(name, {
      base: (b) => crown(b, big, { ...C, all, n: 7, tiers: 2 }),
      near: (b) => {
        const r = R(C.seed); crown(b, small, { ...C, all, n: 5, tiers: 2 }); leafage(b, all, C, flowers ? 10 : 30, 0.28, r); if (!flowers) return;
        for (let i = 0, g = 0; i < 7 && g < 300; g++) { const q = all[g % all.length], a = r() * TAU, y = 0.2 + r() * 0.75, h = Math.sqrt(1 - y * y), N = [Math.cos(a) * h, y, Math.sin(a) * h], p = [q[0] + N[0] * q[3] * 0.97, q[1] + N[1] * q[3] * 0.8, q[2] + N[2] * q[3] * 0.97]; if (all.some((k) => k !== q && inside(p, k) < 1)) continue; flower(b, p, N, 0.13 + r() * 0.05, [0xf0608a, 0xffb0c4, 0xf4584e, 0xffe6ea][i % 4]); i++; }
      },
    });
  };
  bush('bush', false); bush('bush_flower', true);
}
