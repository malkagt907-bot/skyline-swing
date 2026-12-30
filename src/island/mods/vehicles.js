// All vehicles of the island: cars, vans, bus, jeep, scooter, boats, plane. Front = +Z, wheels on y = 0 (boats: water at y = 0).
// Bodies are skins over curved cross-sections, not boxes: every car is a SHAPE (numbers below) drawn twice from the same formulas:
//   base = lean, 3 cm smaller    near = fine skin that fully covers the lean one + lights, trim, glass, hubcaps.
// Pure white paint (0xffffff) is the part that takes the tint of w.put().
const PI = Math.PI, WHITE = 0xffffff, TYRE = 0x2e3033, DARK = 0x26292d, CHROME = 0xb9c0c4, CREAM = 0xf3e6c8, YEL = 0xf2b632, RED = 0xc8402f, GLASS0 = 0x2b4053, GLASS1 = 0x66899f, LAMP = 0xfff0c0;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mixC = (a, b, t) => { let r = 0; for (const s of [16, 8, 0]) r |= Math.round(lerp((a >> s) & 255, (b >> s) & 255, clamp(t, 0, 1))) << s; return r; };
const lut = (keys, z) => { if (z <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (z <= keys[i][0]) return lerp(keys[i - 1][1], keys[i][1], (z - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])); return keys[keys.length - 1][1]; };
const V = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit: (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } };

// ---------------------------------------------------------------- skins
/** Smooth skin over grids of points g[i][j]; a face looks towards (step in j) x (step in i). Neighbouring faces that meet at less than
 *  `crease` degrees share soft shading. o.paint(centre, i, j) => other options for that face, or null for a hole. o.c may be (point) => colour. */
function skin(b, g, o = {}) {
  const lim = Math.cos(((o.crease || 48) * PI) / 180), F = [], at = new Map(), key = (p) => `${Math.round(p[0] * 2000)},${Math.round(p[1] * 2000)},${Math.round(p[2] * 2000)}`;
  for (let i = 0; i + 1 < g.length; i++) for (let j = 0; j + 1 < g[i].length; j++) {
    const uv = o.uvs ? [[j, i], [j + 1, i], [j + 1, i + 1], [j, i + 1]] : null, raw = [g[i][j], g[i][j + 1], g[i + 1][j + 1], g[i + 1][j]], P = [], K = [], U = [];
    raw.forEach((p, n) => { const k = key(p); if (!K.includes(k)) { P.push(p); K.push(k); if (uv) U.push(uv[n]); } });
    if (P.length < 3) continue;
    const c = [0, 1, 2].map((a) => P.reduce((s, p) => s + p[a], 0) / P.length), q = o.paint ? o.paint(c, i, j) : {}; if (q === null) continue;
    const n = P.length === 4 ? V.cross(V.sub(P[2], P[0]), V.sub(P[3], P[1])) : V.cross(V.sub(P[1], P[0]), V.sub(P[2], P[0]));
    if (Math.hypot(...n) < 1e-7) continue;
    const f = { P, K, U, n, u: V.unit(n), o: { ...o, ...q } }; F.push(f); for (const k of K) { if (!at.has(k)) at.set(k, []); at.get(k).push(f); }
  }
  const made = new Map(); let oid = 0; const ids = new Map();
  for (const f of F) {
    const tag = `${f.o.c && f.o.c.call ? 'f' + (ids.get(f.o.c) || (ids.set(f.o.c, ++oid), oid)) : f.o.c}|${f.o.t}|${f.o.glow}`;
    const I = f.P.map((p, n) => {
      const s = [0, 0, 0]; for (const h of at.get(f.K[n])) if (V.dot(h.u, f.u) > lim) for (let a = 0; a < 3; a++) s[a] += h.n[a];
      const N = V.unit(s), id = `${f.K[n]}|${N.map((x) => Math.round(x * 50))}|${tag}`; if (!o.uvs && made.has(id)) return made.get(id);
      const m = b.mOf(f.o), [u, v] = o.uvs ? o.uvs(...f.U[n]) : Math.abs(f.u[1]) > 0.75 ? [p[0] / m, -p[2] / m] : Math.abs(f.u[0]) > 0.6 ? [p[2] / m, p[1] / m] : [p[0] / m, p[1] / m];
      const k = o.shade === false ? 1 : lerp(0.6, 1, smooth(0.1, 0.75, p[1])), r = b.vert(p, N, u, v, f.o.c && f.o.c.call ? { ...f.o, c: f.o.c(p) } : f.o, k); made.set(id, r); return r;
    });
    b.tri(I[0], I[1], I[2]); if (I.length === 4) b.tri(I[0], I[2], I[3]);
  }
  return b;
}
/** Body from cross-sections: sections = rings of points going from +x over the top to -x, ordered by growing z. caps close both ends. */
function loft(b, sections, o = {}) {
  const end = (r) => { const m = o.capAt ? o.capAt(r) : [0, (r[0][1] + r[r.length - 1][1]) / 2, r[0][2]]; return r.map((p) => (m.call ? m(p) : m)); };
  return skin(b, o.caps === false ? sections : [end(sections[0]), ...sections, end(sections[sections.length - 1])], o);
}
/** Small panel facing +z (before ry) whose front is inset by e: lights, plates, handles, mirrors. 10 triangles (2 when d = 0). */
function chip(b, x, y, z, w, h, d, ry, o = {}, e = 0.02) {
  b.push().move(x, y, z); if (ry) b.rotY(ry); if (o.tilt) b.rotX(o.tilt);
  const X = w / 2, Y = h / 2, a = [[-X, -Y, 0], [X, -Y, 0], [X, Y, 0], [-X, Y, 0]], f = [[-X + e, -Y + e, d], [X - e, -Y + e, d], [X - e, Y - e, d], [-X + e, Y - e, d]];
  b.quad(...f, o); if (d) for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.quad(a[i], a[j], f[j], f[i], { ...o, ...(o.rim || {}), uv: undefined }); } return b.pop();
}
/** Something turned on a lathe that points along +z (or where rotY turns it): lamps, lenses. */
const knob = (b, x, y, z, ry, prof, o) => { b.push().move(x, y, z); if (ry) b.rotY(ry); b.rotX(PI / 2).lathe(0, 0, 0, prof, o); b.pop(); };
/** Band that runs round corners: path = [[x, z], ...] counter-clockwise from above, prof = [[out, y], ...] upwards. */
function band(b, path, prof, o = {}) {
  const N = path.map((p, i) => { const q = path[Math.max(0, i - 1)], r = path[Math.min(path.length - 1, i + 1)], d = [r[0] - q[0], r[1] - q[1]], l = Math.hypot(...d) || 1; return [-d[1] / l, d[0] / l]; });
  return skin(b, prof.map(([e, y]) => path.map((p, i) => [p[0] + N[i][0] * e, y, p[1] + N[i][1] * e])), { crease: 60, shade: false, ...o });
}
const glass = (y0, y1) => (p) => mixC(GLASS0, GLASS1, smooth(0, 1, (p[1] - y0) / (y1 - y0)) * 0.9);

// ---------------------------------------------------------------- wheels
/** Everything fn builds turns round the axle through (x, y, z): the traffic shader spins it (see view.instanced, ride). */
const spins = (b, x, y, z, fn) => { const s = b.vertexCount, M = b.M, q = (i) => M[i] * x + M[i + 1] * y + M[i + 2] * z + M[i + 3]; fn(); (b.spin = b.spin || []).push([s, b.vertexCount, q(0), q(4), q(8)]); };
/** x = outer side of the tyre, side = +1 / -1. */
const wheel = (b, near, x, y, z, r, side, o = {}) => (y > 0.1 ? spins(b, x, y, z, () => wheelModel(b, near, x, y, z, r, side, o)) : wheelModel(b, near, x, y, z, r, side, o));      // y = 0: the spare on the jeep's back
function wheelModel(b, near, x, y, z, r, side, o) {
  const wd = o.w || 0.24, hub = o.hub || CHROME, seg = near ? o.seg || 10 : 8;
  b.push().move(x - side * wd, y, z).rotZ((-side * PI) / 2);
  if (!near) { b.cyl(0, 0, 0, r, r, wd - 0.05, { seg, c: TYRE, cap: 't' }); if (o.both) b.disc(0, 0, 0, r, { seg, c: TYRE, down: true }); } else {
    b.lathe(0, 0, 0, [[r, wd - 0.05], [r * 0.66, wd]], { seg, c: 0x3a3d41 });
    b.lathe(0, 0, 0, [[r * 0.66, wd], [r * 0.3, wd - 0.035]], { seg, c: hub });
    b.lathe(0, 0, 0, [[r * 0.34, wd - 0.035], [0, wd + 0.03]], { seg: 6, c: o.cap || 0x8d979e });
    for (let i = 0; i < 5; i++) { const y0 = wd + 0.008, y1 = wd - 0.026, a = r * 0.6, c = r * 0.4; b.push().rotY((i / 5) * 2 * PI).quad([-a * 0.3, y0, a], [a * 0.3, y0, a], [c * 0.22, y1, c], [-c * 0.22, y1, c], { c: 0x2f3236 }).pop(); }      // holes between the spokes: you see it turn
  }
  b.pop();
}
const wheels4 = (b, near, S, o = {}) => { for (const z of S.wheels) for (const s of [1, -1]) wheel(b, near, s * (S.W / 2 + (o.out || 0.015)), S.R, z, S.R, s, o); };

// ---------------------------------------------------------------- car bodies
/** S: L, W, R, wheels [front z, rear z], top [[z, y], ...], wide [[z, factor], ...], sill, levels (heights where the side bends / changes paint),
 *  rc corner radius, lean (narrowing per metre above `belt`), bed {z0, z1, floor, t} = open box behind the cab. */
function section(S, z, near, yb, inBed) {
  const e = near ? 0 : 0.03, top = lut(S.top, z) - e, rc = S.rc || 0.15, rr = Math.min(S.ry || 0.1, (top - yb) * 0.45), ys = top - rr, belt = S.belt || 9;
  let fl = 0; for (const q of S.wheels) fl += (S.flare === undefined ? 0.05 : S.flare) * Math.exp(-Math.pow((z - q) / (S.R * 0.85), 4));
  const w = (S.W / 2) * lut(S.wide, z) - e, X = (y) => w * (1 - (S.lean || 0) * Math.max(0, y - belt)) + fl * (1 - smooth(S.R * 1.9, S.R * 2.25, y)) - (y < yb + 0.02 && yb < S.R ? 0.035 : 0);
  const half = [[X(yb), yb]]; for (const l of S.levels) half.push([X(clamp(l, yb, ys)), clamp(l, yb, ys)]); half.push([X(ys), ys]);
  if (inBed) half.push([X(top) - 0.015, top], [X(top) - S.bed.t, top], [X(top) - S.bed.t, S.bed.floor - e], [0, S.bed.floor - e]);
  else { if (near) half.push([X(top) - rc * 0.28, ys + rr * 0.72]); half.push([X(top) - rc, top], [0, top + (S.crown === undefined ? 0.03 : S.crown)]); while (S.bed && half.length < S.levels.length + 6) half.splice(half.length - 1, 0, half[half.length - 2]); }
  const r = half.map(([x, y]) => [x, y, z]); return [...r, ...half.slice(0, -1).reverse().map(([x, y]) => [-x, y, z])];
}
function shell(b, S, near) {
  const A = S.R + 0.05, ends = S.L / 2, e = near ? 0 : 0.035, sill = S.sill || 0.23, B = S.bed, st = new Set(), put = (z) => st.add(Math.round(z * 1000) / 1000);
  const K = near ? [1, 0.84, 0.45, -0.45, -0.84, -1] : [1.1, 0.6, -0.6, -1.1], low = [];
  for (const q of S.wheels) for (const k of K) { put(q + k * A); low.push([q + k * A, near ? (Math.abs(k) === 1 ? sill : S.R + Math.sqrt(1 - k * k) * A) : Math.abs(k) > 1 ? sill + e : S.R + A + 0.03]); }
  for (const s of [1, -1]) for (const d of near ? [0, 0.08, 0.25] : [0, 0.15]) { put(s * (ends - e - d)); if (!S.wheels.some((q) => Math.abs(s * (ends - d) - q) < A)) low.push([s * (ends - e - d), sill + e + (d === 0 ? 0.09 : d < 0.1 ? 0.03 : 0)]); }
  for (const z of (near ? S.more : S.moreB || S.more) || []) put(z);
  if (B) { put(B.z0); put(B.z1); }
  low.sort((a, c) => a[0] - c[0]); const rings = [];
  for (const z of [...st].sort((a, c) => a - c)) { const y = lut(low, z); if (B && z === B.z0) rings.push(section(S, z, near, y)); rings.push(section(S, z, near, y, B && z >= B.z0 && z <= B.z1)); if (B && z === B.z1) rings.push(section(S, z, near, y)); }
  loft(b, rings, { c: WHITE, capAt: () => (p) => [0, p[1], p[2]], ...S.skin, paint: S.paint });
  const hi = Math.min(S.R * 2 + 0.06, B ? B.floor - 0.05 : 9); b.box(0, sill - 0.02, 0, S.under || S.W - 0.62, hi - sill, S.L - 0.5, { c: DARK, no: 't' });
}
/** Where the side of the body is at (z, y). */
const sideX = (S, z, y) => { const r = section(S, z, true, S.sill || 0.23); for (let i = 0; i + 1 < r.length; i++) if (y <= r[i + 1][1] + 1e-6) return lerp(r[i][0], r[i + 1][0], clamp((y - r[i][1]) / (r[i + 1][1] - r[i][1] || 1), 0, 1)); return r[0][0]; };
/** Panel lying on the side of the body: zs along the car, ys upwards, off = how far it stands out. */
function onSide(b, S, side, zs, ys, off, o = {}) {
  const Z = side > 0 ? zs : zs.slice().reverse(), U = Z.length - 1, T = ys.length - 1, q = o.uv;
  return skin(b, Z.map((z) => ys.map((y) => [side * (sideX(S, z, y) + off), y, z])), { shade: !o.uv && undefined, ...o, uvs: q ? (j, i) => [lerp(q[0], q[2], side > 0 ? 1 - i / U : 1 - i / U), lerp(q[1], q[3], j / T)] : undefined });
}
/** Panel lying on the top skin between two z (sloped windscreens, bonnet stripes). f = share of the half width. */
function onTop(b, S, zs, f, off, o = {}) {
  const xs = [1, 0.5, 0, -0.5, -1], row = (z, d) => { const r = section(S, z, true, 0.3), k = (r.length - 1) / 2, T = r[k - 1], C = r[k]; return xs.map((t) => { const x = t * T[0] * f * (d || 1); return [x, lerp(C[1], T[1], Math.abs(x / T[0])), z]; }); };
  const R = zs.slice().sort((p, q) => (p[0] || p) - (q[0] || q)).map((z) => (Array.isArray(z) ? row(z[0], z[1]) : row(z))), s = V.unit([0, R[0][2][2] - R[R.length - 1][2][2] < 0 ? R[R.length - 1][2][2] - R[0][2][2] : 1, R[0][2][1] - R[R.length - 1][2][1]]);
  return skin(b, R.map((r) => r.map((p) => [p[0], p[1] + s[1] * off, p[2] + s[2] * off])), { shade: false, ...o });
}
/** Bumper round the front (s = 1) or the rear (s = -1). */
function bumper(b, S, s, y0, y1, o = {}, out = 0.07) {
  const e = S.L / 2, p = [], zs = [0.42, 0.14, 0]; for (const d of zs) p.push([-(S.W / 2) * lut(S.wide, s * (e - d)) + (d ? 0 : 0.07), s * (e - d)]); const q = [...p, [0, s * (e + 0.03)], ...p.slice().reverse().map(([x, z]) => [-x, z])];
  const path = s > 0 ? q : q.map(([x, z]) => [-x, z]); return band(b, path, [[0, y0], [out, y0 + 0.025], [out, y1 - 0.025], [0, y1]], { c: CHROME, ...o });
}

// ---------------------------------------------------------------- cabins
/** C: y0, y1, zf [bottom, top], zb [bottom, top], w [bottom, top], r corner, bow. Faces: f front, r right (+x), b back, l left. t = 0 belt .. 1 roof edge */
const cabAt = (C, k, a, t, ins = 0, dy = 0) => {
  const w = lerp(C.w[0], C.w[1], Math.pow(t, 1.5)) - ins, zf = lerp(C.zf[0], C.zf[1], t) - ins, zb = lerp(C.zb[0], C.zb[1], t) + ins, r = C.r || 0.12, bw = C.bow === undefined ? 0.1 : C.bow, bb = 0.05, y = lerp(C.y0, C.y1, t) + dy, q = 2 * a - 1;
  if (k === 'f') return [q * (w - r), y, zf - bw * q * q]; if (k === 'b') return [-q * (w - r), y, zb + bb * q * q];
  const z = lerp(zf - bw - r, zb + bb + r, k === 'r' ? a : 1 - a); return [k === 'r' ? w : -w, y, z];
};
const cabRing = (C, t, near, ins, dy) => { const o = []; for (const [k, as] of near ? [['f', [0, 0.25, 0.5, 0.75, 1]], ['r', [0, 1]], ['b', [0, 0.5, 1]], ['l', [0, 1]]] : [['f', [0, 1]], ['r', [0, 1]], ['b', [0, 1]], ['l', [0, 1]]]) for (const a of as) o.push(cabAt(C, k, a, t, ins, dy)); o.push(o[0]); return o; };
function cabin(b, C, near, o = {}) {
  const e = near ? 0 : 0.03, h = C.dome || 0.09, g = (near ? [[0, 0, 0], [0.5, 0, 0], [1, 0, 0], [1, 0.05, h * 0.6], [1, 0.2, h]] : [[0, e, 0], [1, e, -e], [1, 0.16, h - e]]).map(([t, i, d]) => cabRing(C, t, near, i, d)), top = g[g.length - 1];
  g.push(top.map(() => [0, C.y1 + h - e + (near ? 0.015 : 0), (top[0][2] + lerp(C.zb[1], 0, 0)) / 2]));
  skin(b, g, { c: WHITE, shade: false, crease: 55, ...o, paint: (c, i, j) => ({ ...(i >= (near ? 2 : 1) && C.roof !== undefined ? { c: C.roof } : {}), ...(!near && i === 0 && j % 2 === 0 ? { c: 0x3d566b } : {}) }) });
}
/** Glass following the cabin. za/zb for sides: z where the pane starts / ends (number = upright post, 'f' / 'b' = along the sloping pillar). */
function pane(b, C, k, p0, p1, o = {}) {
  const t0 = o.t0 === undefined ? 0.1 : o.t0, t1 = o.t1 === undefined ? 0.93 : o.t1, off = o.off || 0.022, c = 0.05, rows = [[t0, c], [t0 + 0.12, 0], [t1 - 0.12, 0], [t1, c]], m = 0.045;
  const g = rows.map(([t, i]) => {
    if (k === 'f' || k === 'b') return (k === 'f' ? [0, 0.25, 0.5, 0.75, 1] : [0, 0.5, 1]).map((q) => { const a = lerp(p0 + i * 0.5, p1 - i * 0.5, q), P = cabAt(C, k, a, t), s = k === 'f' ? 1 : -1; return [P[0], P[1] + off * 0.6, P[2] + s * off * 0.9]; });
    const A = cabAt(C, 'r', 0, t), B = cabAt(C, 'r', 1, t), z0 = (p0 === 'f' ? A[2] - m + 0.03 : p0) - i * 0.7, z1 = (p1 === 'b' ? B[2] + m - 0.03 : p1) + i * 0.7, s = k === 'r' ? 1 : -1, P = [[s * (A[0] + off), A[1], z0], [s * (A[0] + off), A[1], z1]]; return s > 0 ? P : P.reverse();
  });
  return skin(b, g, { shade: false, c: glass(C.y0, C.y1), ...(o.o || {}) });
}
const mirror = (b, S, C, z, c = WHITE) => { for (const s of [1, -1]) { const x = s * (C.w[0] + 0.09), y = C.y0 + 0.11; chip(b, x, y, z - 0.05, 0.21, 0.16, 0.11, 0, { c }, 0.03); chip(b, x, y, z - 0.054, 0.17, 0.12, 0, PI, { c: GLASS1 }, 0.005); } };
const headlights = (b, S, x, y, r, z, o = {}) => { for (const s of [1, -1]) { knob(b, s * x, y, z, 0, [[r * 1.08, 0], [r * 0.84, 0.08]], { seg: 10, c: o.ring || CHROME }); knob(b, s * x, y, z + 0.075, 0, [[r * 0.86, 0], [0, 0.035]], { seg: 10, c: LAMP, glow: 0.35 }); } };
const plates = (b, S, y, yr = y) => { chip(b, 0, y, S.L / 2 + 0.105, 0.42, 0.13, 0.015, 0, { c: 0xe9e4d2 }, 0.01); chip(b, 0, yr, -S.L / 2 - 0.105, 0.42, 0.13, 0.015, PI, { c: 0xe9e4d2 }, 0.01); };
const handles = (b, S, zs, y, o = {}) => { for (const z of zs) for (const s of [1, -1]) chip(b, s * sideX(S, z, y), y, z, 0.19, 0.045, 0.035, (s * PI) / 2, { c: CHROME, ...o }, 0.012); };
const doorLines = (b, S, zs, y0, y1, c) => { for (const z of zs) for (const s of [1, -1]) onSide(b, S, s, [z - 0.011, z + 0.011], [y0, y1], 0.01, { c }); };
/** Grille: dark mouth with light bars in a frame. */
const grille = (b, y, z, w, h, bars = 3, o = {}) => { chip(b, 0, y, z, w, h, 0.04, 0, { c: 0x2f3439, rim: { c: CHROME }, ...o }, 0.03); for (let i = 0; i < bars; i++) chip(b, 0, y + ((i + 0.5) / bars - 0.5) * (h - 0.06), z + 0.052, w - 0.08, ((h - 0.06) / bars) * 0.45, 0, 0, { c: o.bar || CHROME }); };
const wide = (e, f = 0.86) => [[-e, f], [-e + 0.07, 0.95], [-e + 0.24, 1], [e - 0.3, 1], [e - 0.08, 0.94], [e, f - 0.02]];
const car = (w, name, base, near, solids) => w.prefab(name, { base: (b) => { base(b, false); }, near: (b) => { base(b, true); near(b); }, solids });

/** Free-form panel on the side: rows = [[y, z front, z back], ...] upwards. */
function sidePanel(b, S, side, rows, off, o = {}) {
  return skin(b, rows.map(([y, z0, z1]) => { const P = [z0, z1].map((z) => [side * (sideX(S, z, y) + off), y, z]); return side > 0 ? P : P.reverse(); }), { shade: false, ...o, uvs: o.uv ? (j, i) => [lerp(o.uv[0], o.uv[2], j), lerp(o.uv[1], o.uv[3], i / (rows.length - 1))] : undefined });
}
const roundRows = (y0, y1, f0, f1, b0, b1, c = 0.05) => [[y0, f0 - c, b0 + c], [y0 + c, f0, b0], [y1 - c, f1, b1], [y1, f1 - c, b1 + c]];      // f = front edge bottom/top, b = back edge
/** Lip round the wheel arches. */
function arches(b, S, o = {}) {
  const A = S.R + 0.045, n = 6, t = o.t || 0.07, X = S.W / 2 + (o.out || 0.075);
  for (const q of S.wheels) for (const s of [1, -1]) { const row = (r, x) => Array.from({ length: n + 1 }, (_, i) => { const a = -0.25 + ((PI + 0.5) * i) / n; return [s * x, S.R + Math.sin(a) * r, q - s * Math.cos(a) * r]; });
    skin(b, [row(A, X).reverse(), row(A + t, X - 0.01).reverse(), row(A + t + 0.02, X - 0.09).reverse()], { c: 0x33373b, shade: false, crease: 60, ...o, t: undefined }); }
}
/** Two rows of dark squares along the side. */
function checker(b, S, z0, z1, y0, y1, n = 20) {
  const zs = Array.from({ length: n + 1 }, (_, i) => lerp(z0, z1, i / n)), ys = [y0, (y0 + y1) / 2, y1];
  for (const s of [1, -1]) onSide(b, S, s, zs, ys, 0.014, { shade: false, paint: (c, i, j) => ((i + j) % 2 ? { c: 0x2b2a28 } : null) });
}
const lamps = (b, S, x, y, w, h, c = RED) => { for (const s of [1, -1]) chip(b, s * x, y, -S.L / 2 + 0.02, w, h, 0.06, PI, { c, glow: 0.12 }, 0.025); };
/** Fat banana with the ends bent up, lying along X before ry. */
function banana(b, x, y, z, ry, L, r, seg, n, tip = true) {
  b.push().move(x, y, z); if (ry) b.rotY(ry); const p = [], R = L * 0.62; for (let i = 0; i <= n; i++) { const a = lerp(-0.95, 0.95, i / n); p.push([Math.sin(a) * R, R - Math.cos(a) * R + r, 0]); }
  b.tube(p, (t) => r * (0.32 + 0.68 * Math.pow(Math.sin(PI * clamp(t, 0.04, 0.96)), 0.55)), { seg, c: 0xf4cc3c });
  if (tip) for (const i of [0, n]) { const q = p[i], s = i ? 1 : -1; b.tube([[q[0] - s * 0.02, q[1] - 0.02, 0], [q[0] + s * r * 0.35, q[1] + r * 0.55, 0], [q[0] + s * r * 0.4, q[1] + r * 0.95, 0]], r * 0.36, { seg: 5, c: 0x6d5230 }); b.cyl(q[0] + s * r * 0.4, q[1] + r * 0.9, 0, r * 0.36, r * 0.3, 0.02, { seg: 5, c: 0x4f3b24 }); }
  return b.pop();
}
const circle = (r, n = 7) => Array.from({ length: n }, (_, i) => [Math.cos((i * 2 * PI) / n) * r, 0, Math.sin((i * 2 * PI) / n) * r]);
const steering = (b, x, y, z, tilt) => { b.push().move(x, y, z).rotX(tilt); b.tube(circle(0.17), 0.025, { seg: 4, closed: true, c: DARK }); b.bar([-0.16, 0, 0], [0.16, 0, 0], 0.035, { c: DARK }); b.pop(); };
const seat = (b, x, y, z, w, c, back = 0.7) => { b.box(x, y, z, w, 0.2, 0.5, { c, bevel: 0.06, no: 'b' }); b.push().move(x, y + 0.12, z - 0.25).rotX(-0.15).box(0, 0, 0, w, back, 0.18, { c, bevel: 0.07, no: 'b' }).pop(); };

function cars(w) {
  { // ---------------------------------------------------------- taxi
    const S = { L: 4.4, W: 1.88, R: 0.36, wheels: [1.36, -1.32], wide: wide(2.2, 0.82), levels: [0.58], top: [[-2.2, 0.76], [-2.12, 0.9], [-1.95, 0.97], [-1, 1], [0.9, 1], [1.6, 0.95], [1.95, 0.88], [2.12, 0.81], [2.2, 0.69]], skin: { c: YEL } };
    const C = { y0: 0.96, y1: 1.44, zf: [0.98, 0.42], zb: [-1.36, -0.86], w: [0.83, 0.68] };
    car(w, 'taxi', (b, n) => { shell(b, S, n); cabin(b, C, n, { c: YEL }); wheels4(b, n, S);
      b.box(0, 1.5, -0.2, n ? 0.62 : 0.56, n ? 0.2 : 0.17, n ? 0.26 : 0.2, n ? { c: 0xfff3cf, glow: 0.35, bevel: 0.05, no: 'b' } : { c: 0xf6e3a8, no: 'b' });
    }, (b) => {
      pane(b, C, 'f', 0.02, 0.98); pane(b, C, 'b', 0.04, 0.96);
      for (const k of 'rl') { pane(b, C, k, 'f', -0.12); pane(b, C, k, -0.22, 'b'); }
      bumper(b, S, 1, 0.27, 0.45); bumper(b, S, -1, 0.3, 0.48); grille(b, 0.6, 2.18, 0.72, 0.2); headlights(b, S, 0.58, 0.61, 0.13, 2.14); lamps(b, S, 0.6, 0.68, 0.32, 0.17);
      mirror(b, S, C, 0.78, YEL); handles(b, S, [0.02, -0.82], 0.71); plates(b, S, 0.36, 0.39); checker(b, S, -1.95, 1.9, 0.775, 0.885); doorLines(b, S, [0.86, -0.17], 0.3, 0.76, 0xa87716);
    }, [[-0.94, 0.15, -2.2, 0.94, 0.98, 2.2], [-0.76, 0.98, -1.15, 0.76, 1.53, 0.68]]);
  }
  { // ---------------------------------------------------------- small two-tone hatchback
    const S = { L: 3.5, W: 1.74, R: 0.35, wheels: [1.1, -1.08], wide: wide(1.75, 0.8), levels: [0.56], top: [[-1.75, 0.8], [-1.66, 0.94], [-1.5, 1], [0.8, 1], [1.2, 0.96], [1.5, 0.87], [1.66, 0.76], [1.75, 0.62]], rc: 0.2, ry: 0.13 };
    const C = { y0: 0.96, y1: 1.46, zf: [0.9, 0.42], zb: [-1.62, -1.28], w: [0.77, 0.65], dome: 0.11, roof: CREAM, r: 0.15 };
    car(w, 'car_compact', (b, n) => { shell(b, S, n); cabin(b, C, n); wheels4(b, n, S, { hub: CREAM }); }, (b) => {
      pane(b, C, 'f', 0.02, 0.98); pane(b, C, 'b', 0.04, 0.96); for (const k of 'rl') { pane(b, C, k, 'f', -0.3); pane(b, C, k, -0.4, 'b'); }
      bumper(b, S, 1, 0.26, 0.42); bumper(b, S, -1, 0.28, 0.44); grille(b, 0.5, 1.735, 0.5, 0.13, 2); headlights(b, S, 0.55, 0.64, 0.15, 1.64); lamps(b, S, 0.6, 0.7, 0.18, 0.26);
      mirror(b, S, C, 0.72, CREAM); handles(b, S, [-0.22], 0.74); plates(b, S, 0.34, 0.36); doorLines(b, S, [0.7, -0.36], 0.3, 0.78, 0x57605f); for (const s of [1, -1]) onSide(b, S, s, [-1.5, -1.08, -0.66, 0.68, 1.1, 1.45], [0.79, 0.83], 0.014, { c: CREAM, shade: false });
    }, [[-0.87, 0.15, -1.75, 0.87, 0.98, 1.75], [-0.72, 0.98, -1.5, 0.72, 1.57, 0.65]]);
  }
  { // ---------------------------------------------------------- family estate with wooden sides
    const S = { L: 4.6, W: 1.92, R: 0.37, wheels: [1.42, -1.36], wide: wide(2.3, 0.84), levels: [0.6], top: [[-2.3, 0.84], [-2.22, 0.98], [-2.05, 1.03], [1, 1.03], [1.7, 0.98], [2.05, 0.91], [2.22, 0.82], [2.3, 0.7]] };
    const C = { y0: 0.99, y1: 1.56, zf: [1.04, 0.52], zb: [-2.2, -1.94], w: [0.86, 0.72] }, WOOD = 0xb07a48;
    car(w, 'car_family', (b, n) => { shell(b, S, n); cabin(b, C, n); wheels4(b, n, S); }, (b) => {
      pane(b, C, 'f', 0.02, 0.98); pane(b, C, 'b', 0.04, 0.96); for (const k of 'rl') { pane(b, C, k, 'f', 0.02); pane(b, C, k, -0.08, -0.98); pane(b, C, k, -1.08, 'b'); }
      bumper(b, S, 1, 0.28, 0.46); bumper(b, S, -1, 0.3, 0.48); grille(b, 0.63, 2.28, 0.8, 0.2, 3); headlights(b, S, 0.62, 0.64, 0.13, 2.23); lamps(b, S, 0.7, 0.76, 0.16, 0.28);
      for (const s of [1, -1]) { onSide(b, S, s, [-0.9, 0.95], [0.4, 0.56, 0.8], 0.012, { c: WOOD, t: 'wood', shade: false }); onSide(b, S, s, [-2.02, -1.36, -0.9, 0.95, 1.42, 1.7], [0.82, 0.88], 0.02, { c: CREAM, shade: false }); onSide(b, S, s, [-0.9, 0.95], [0.34, 0.4], 0.02, { c: CREAM, shade: false }); b.bar([s * 0.6, 1.71, 0.3], [s * 0.6, 1.71, -1.8], 0.045, { c: CHROME }); for (const z of [0.2, -1.7]) b.box(s * 0.6, 1.62, z, 0.045, 0.08, 0.08, { c: CHROME, no: 'tb' }); }
      mirror(b, S, C, 0.82); handles(b, S, [0.16, -0.78], 0.71); plates(b, S, 0.37, 0.39); doorLines(b, S, [0.9, 0.0], 0.34, 0.82, 0x5d4630);
    }, [[-0.96, 0.15, -2.3, 0.96, 1.02, 2.3], [-0.8, 1.02, -2.05, 0.8, 1.66, 0.78]]);
  }
  { // ---------------------------------------------------------- pickup with fruit crates
    const S = { L: 4.9, W: 1.96, R: 0.4, sill: 0.28, wheels: [1.52, -1.4], wide: wide(2.45, 0.86), levels: [0.68], top: [[-2.45, 0.98], [-2.36, 1.04], [-0.6, 1.04], [-0.55, 1.08], [1.1, 1.08], [1.8, 1.04], [2.2, 0.98], [2.37, 0.89], [2.45, 0.76]], bed: { z0: -2.33, z1: -0.62, floor: 0.62, t: 0.1 } };
    const C = { y0: 1.04, y1: 1.62, zf: [1.06, 0.56], zb: [-0.54, -0.46], w: [0.85, 0.72], r: 0.14 }, FR = [0xe8862e, 0xd5483a, 0x6fae4a, 0xf0c63c, 0x9b5aa0, 0xe8862e];
    const crates = (b, n) => { let i = 0; for (const z of [-0.95, -1.48, -2.01]) for (const s of [1, -1]) {
      const x = s * 0.4, h = n ? 0.5 : 0.42, y = 0.63 + (i === 2 || i === 5 ? 0.12 : 0), c = FR[i++];
      b.box(x, y, z, n ? 0.72 : 0.66, h, n ? 0.48 : 0.42, { c: 0xc99a62, t: 'crate', uv: [0, 0, 1, 1], no: n ? 'b' : 'bt' }); if (!n) { b.box(x, y + h, z, 0.5, 0.1, 0.3, { c, no: 'b' }); continue; }
      if (i === 4) { for (const d of [-0.1, 0.08]) banana(b, x, y + h - 0.06, z + d, 0.1, 0.52, 0.075, 5, 4, false); continue; }
      for (const [dx, dz, r] of i === 3 ? [[-0.15, 0, 0.17], [0.17, 0.02, 0.16]] : [[-0.2, -0.08, 0.12], [0.05, 0.07, 0.13], [0.22, -0.07, 0.12]]) b.blob(x + dx, y + h, z + dz, r, r, r, { seg: 6, rings: 2, half: true, c }); } };
    car(w, 'pickup_fruit', (b, n) => { shell(b, S, n); cabin(b, C, n); wheels4(b, n, S, { hub: CREAM }); crates(b, n); }, (b) => {
      pane(b, C, 'f', 0.02, 0.98); pane(b, C, 'b', 0.08, 0.92); for (const k of 'rl') pane(b, C, k, 'f', -0.38);
      bumper(b, S, 1, 0.32, 0.52); bumper(b, S, -1, 0.34, 0.52); grille(b, 0.7, 2.425, 0.84, 0.24, 3); headlights(b, S, 0.66, 0.71, 0.14, 2.36); lamps(b, S, 0.8, 0.8, 0.14, 0.26);
      mirror(b, S, C, 0.8, CREAM); handles(b, S, [-0.3], 0.8); plates(b, S, 0.42, 0.43); doorLines(b, S, [0.88, -0.48], 0.36, 0.96, 0x57605f); for (const s of [1, -1]) onSide(b, S, s, [-2.15, -1.83, -1.4, -0.95, 1.07, 1.52, 1.97, 2.15], [0.87, 0.92], 0.014, { c: CREAM, shade: false });
    }, [[-0.98, 0.18, -2.45, 0.98, 1.06, 2.45], [-0.8, 1.06, -0.5, 0.8, 1.7, 0.85]]);
  }
  { // ---------------------------------------------------------- open jungle jeep
    const S = { L: 3.7, W: 1.72, R: 0.42, sill: 0.34, wheels: [1.16, -1.1], wide: [[-1.85, 0.95], [-1.75, 1], [0.5, 1], [0.9, 0.94], [1.7, 0.88], [1.85, 0.83]], flare: 0, rc: 0.1, ry: 0.07, under: 1.05, levels: [0.7], top: [[-1.85, 1.02], [-0.55, 1.02], [-0.38, 0.86], [0.2, 0.86], [0.36, 1.06], [0.6, 1.1], [1.6, 1.06], [1.77, 1.02], [1.85, 0.94]], more: [-0.55, -0.38, 0.2], bed: { z0: -1.77, z1: 0.36, floor: 0.6, t: 0.07 }, moreB: [-0.38, 0.2] };
    const D = 0x3a3f3c, SEAT = 0x9a6a44, bars = (b, n) => { const r = n ? 0.04 : 0.028, o = { seg: n ? 6 : 4, c: D }; for (const z of [-0.5, -1.62]) b.tube([[-0.74, 0.95, z], [-0.72, 1.55, z], [-0.6, 1.68, z], [0.6, 1.68, z], [0.72, 1.55, z], [0.74, 0.95, z]], r, o); if (n) for (const s of [1, -1]) b.tube([[s * 0.66, 1.63, -0.5], [s * 0.66, 1.63, -1.62]], r, { ...o, seg: 5 }); };
    car(w, 'jeep', (b, n) => { shell(b, S, n); wheels4(b, n, S, { out: 0.09, w: 0.28, hub: CREAM }); bars(b, n);
      b.push().move(0, 1.02, -1.87).rotY(PI / 2); wheel(b, n, n ? 0.27 : 0.25, 0, 0, n ? 0.39 : 0.37, 1, { w: 0.24, hub: CREAM }); b.pop();
      if (!n) { for (const s of [1, -1]) b.box(s * 0.38, 0.62, -0.42, 0.46, 0.74, 0.1, { c: SEAT, no: 'b' }); b.bar([-0.7, 1.52, 0.44], [0.7, 1.52, 0.44], 0.05, { c: D, ends: false }); }
    }, (b) => {
      arches(b, S, { out: 0.1, t: 0.08 });
      for (const s of [1, -1]) { seat(b, s * 0.38, 0.6, -0.18, 0.52, SEAT); onSide(b, S, s, [-0.36, 0.18], [0.44, 0.78], 0.012, { c: CREAM }); }
      b.box(0, 0.6, -1.15, 1.2, 0.24, 0.42, { c: SEAT, bevel: 0.06, no: 'b' });
      for (const q of [1.08, 1.56]) b.bar([-0.74, q, 0.44], [0.74, q, 0.44], 0.07, { c: D }); for (const x of [-0.72, 0, 0.72]) b.bar([x, 1.08, 0.44], [x, 1.56, 0.44], x ? 0.07 : 0.04, { c: D, ends: false });
      for (const r of [0, PI]) b.at(0, 1.3, 0.44, r, () => b.quad([-0.7, -0.2, 0.005], [0.7, -0.2, 0.005], [0.7, 0.24, 0.005], [-0.7, 0.24, 0.005], { c: 0x7fa3b5 }));
      steering(b, 0.38, 1.1, 0.2, 1.1);
      chip(b, 0, 0.72, 1.84, 0.66, 0.3, 0.04, 0, { c: 0x2f3439, rim: { c: CREAM } }, 0.03); for (let i = 0; i < 6; i++) chip(b, (i - 2.5) * 0.1, 0.72, 1.89, 0.045, 0.24, 0, 0, { c: CREAM });
      headlights(b, S, 0.53, 0.76, 0.14, 1.83, { ring: CREAM }); b.box(0, 0.36, 1.93, 1.66, 0.17, 0.16, { c: D, bevel: 0.04 }); b.box(0, 0.38, -1.9, 1.6, 0.15, 0.12, { c: D, bevel: 0.04 }); lamps(b, S, 0.7, 0.86, 0.15, 0.2);
    }, [[-0.92, 0.2, -1.95, 0.92, 1.04, 1.95], [-0.76, 1.04, -1.7, 0.76, 1.71, -0.45]]);
  }
}
function vans(w) {
  { // ---------------------------------------------------------- banana van
    const S = { L: 4.9, W: 2.0, R: 0.38, wheels: [1.5, -1.45], sill: 0.25, wide: wide(2.45, 0.84), levels: [0.5, 1.12], rc: 0.2, ry: 0.16, belt: 1.1, lean: 0.06, crown: 0.04, more: [0.62, 0.95, 1.7, -2.28], moreB: [0.9, 1.72],
      top: [[-2.45, 2.06], [-2.36, 2.2], [-2.2, 2.28], [0.62, 2.28], [0.95, 2.16], [1.7, 1.24], [2.1, 1.1], [2.36, 0.98], [2.45, 0.82]], skin: { c: CREAM }, paint: (c) => (c[1] < 1.12 ? { c: YEL } : {}) };
    car(w, 'van_banana', (b, n) => { shell(b, S, n); wheels4(b, n, S);
      if (n) { banana(b, 0, 2.42, -0.75, PI / 2, 2.5, 0.34, 8, 9); for (const z of [-0.2, -1.3]) b.box(0, 2.28, z, 0.5, 0.2, 0.16, { c: 0x8a5a33, no: 'b' }); } else { banana(b, 0, 2.45, -0.75, PI / 2, 2.4, 0.29, 5, 5, false); onTop(b, S, [1.68, 0.97], 0.8, 0, { c: 0x3d566b }); }
    }, (b) => {
      onTop(b, S, [[1.67, 0.94], [1.6, 1], [1.06, 1.02], [0.99, 0.96]], 1.02, 0.025, { c: glass(1.2, 2.2) });
      for (const s of [1, -1]) { sidePanel(b, S, s, roundRows(1.2, 1.95, 1.5, 0.98, 0.3, 0.3), 0.022, { c: glass(1.1, 2) });
        sidePanel(b, S, s, [[1.16, 0.16, -2.12], [1.99, 0.16, -2.12]], 0.012, { c: 0x8fc3b4 }); sidePanel(b, S, s, [[1.17, -0.57, -1.39], [1.98, -0.57, -1.39]], 0.026, { t: 'icons', uv: [0.01, 0.76, 0.24, 0.99] });
        onSide(b, S, s, [-2.2, -1.45, -0.9, 0.95, 1.5, 2.1], [1.08, 1.13], 0.03, { c: 0x8a5a33, shade: false }); }
      for (const x of [0.43, -0.43]) { chip(b, x, 1.62, -2.44, 0.66, 0.5, 0.03, PI, { c: 0x4c6b80, rim: { c: 0x8a5a33 } }, 0.04); chip(b, x * 0.16, 1.02, -2.45, 0.05, 0.2, 0.04, PI, { c: CHROME }); }
      bumper(b, S, 1, 0.28, 0.5); bumper(b, S, -1, 0.28, 0.46); grille(b, 0.7, 2.43, 0.7, 0.22); headlights(b, S, 0.66, 0.74, 0.15, 2.36); lamps(b, S, 0.84, 0.86, 0.12, 0.3);
      mirror(b, S, { w: [1.0], y0: 1.2 }, 1.35, YEL); handles(b, S, [0.42], 0.98); plates(b, S, 0.38); doorLines(b, S, [1.06, 0.24], 0.34, 1.08, 0xa87716);
    }, [[-1, 0.15, -2.45, 1, 1.15, 2.45], [-0.96, 1.15, -2.45, 0.96, 2.3, 1.2]]);
  }
  { // ---------------------------------------------------------- ice cream truck (hatch on the kerb side, -X)
    const PINK = 0xe89a98, MINT = 0xa9d8c2, W2 = 0xfaf1e0;
    const S = { L: 5.2, W: 2.1, R: 0.4, wheels: [1.65, -1.5], sill: 0.27, wide: wide(2.6, 0.86), levels: [0.52, 1.02], rc: 0.22, ry: 0.18, belt: 1.2, lean: 0.03, crown: 0.04, more: [0.95, 1.2, 1.9, -2.42], moreB: [1.12, 1.92],
      top: [[-2.6, 2.3], [-2.51, 2.46], [-2.35, 2.54], [0.95, 2.54], [1.2, 2.42], [1.9, 1.3], [2.25, 1.16], [2.5, 1.02], [2.6, 0.86]], skin: { c: W2 }, paint: (c) => (c[1] < 1.02 ? { c: PINK } : {}) };
    const cone = (b, n) => { const z = -0.6, s = n ? 10 : 6, k = n ? 1 : 0.93; b.cyl(0, 2.55, z, 0.42 * k, 0.5 * k, 0.14, { seg: s, c: 0x8a5a33 }); b.cyl(0, 2.69, z, 0.3 * k, 0.52 * k, 0.62, { seg: s, c: 0xd9a25c, t: 'wood', m: 1, cap: '' });
      if (n) b.lathe(0, 3.2, z, [[0.5, 0], [0.6, 0.04], [0.6, 0.13], [0.5, 0.16]], { seg: s, c: 0xe9b873 });
      b.lathe(0, 3.3, z, n ? [[0.52, 0], [0.62, 0.12], [0.56, 0.3], [0.44, 0.36], [0.47, 0.5], [0.36, 0.66], [0.25, 0.7], [0.24, 0.82], [0, 1.08]] : [[0.5, 0], [0.56, 0.15], [0, 1]], { seg: s, c: 0xf3a9ad }); if (n) b.blob(0.05, 4.4, z, 0.13, 0.13, 0.13, { seg: 7, rings: 4, c: RED }); };
    car(w, 'icecream_truck', (b, n) => { shell(b, S, n); wheels4(b, n, S, { hub: W2, cap: PINK }); cone(b, n); if (n) return;
      const y = 2.2, x = -1.02; b.quad([x - 0.75, y - 0.42, -1.75], [x - 0.75, y - 0.42, 0.35], [x, y, 0.35], [x, y, -1.75], { c: RED, t: 'stripe', m: 0.42 }); b.quad([x - 0.75, y - 0.46, 0.35], [x - 0.75, y - 0.46, -1.75], [x, y - 0.04, -1.75], [x, y - 0.04, 0.35], { c: 0xb9a08a, ao: 0.8 });
      onTop(b, S, [1.88, 1.22], 0.8, 0, { c: 0x3d566b }); sidePanel(b, S, -1, [[1.15, 0.2, -1.6], [1.85, 0.2, -1.6]], -0.01, { c: 0x6b4a3a });
    }, (b) => {
      onTop(b, S, [[1.87, 0.94], [1.8, 1], [1.31, 1.02], [1.24, 0.96]], 1.02, 0.025, { c: glass(1.3, 2.4) });
      for (const s of [1, -1]) { sidePanel(b, S, s, roundRows(1.28, 2.06, 1.68, 1.24, 0.62, 0.62), 0.022, { c: glass(1.2, 2.1) }); onSide(b, S, s, [-2.35, -1.5, -0.9, 1.05, 1.65, 2.25], [0.97, 1.05], 0.03, { c: MINT, shade: false }); }
      // hatch: warm inside, frame, counter, three little cones in a rack; awning with a hanging edge
      sidePanel(b, S, -1, [[1.12, 0.3, -1.7], [2.2, 0.3, -1.7]], 0.016, { c: 0x8a5a33 }); sidePanel(b, S, -1, [[1.2, 0.22, -1.62], [1.6, 0.22, -1.62], [2.12, 0.22, -1.62]], 0.032, { c: (p) => mixC(0xe9b66a, 0x5d3d30, (p[1] - 1.2) / 0.8), glow: 0.12 });
      b.box(-1.2, 1.12, -0.7, 0.34, 0.08, 2.1, { c: MINT, bevel: 0.03 }); b.quad([-1.78, 1.6, -1.75], [-1.78, 1.6, 0.35], [-1.78, 1.79, 0.35], [-1.78, 1.79, -1.75], { c: RED, t: 'stripe', m: 0.42 }); b.quad([-1.77, 1.6, 0.35], [-1.77, 1.6, -1.75], [-1.77, 1.79, -1.75], [-1.77, 1.79, 0.35], { c: 0xb9a08a }); for (const z of [0.3, -1.7]) b.bar([-1.02, 1.45, z], [-1.75, 1.74, z], 0.035, { c: CHROME, ends: false });
      for (const [z, c] of [[-0.1, 0xf3a9ad], [-0.4, W2], [-0.7, MINT]]) { b.cyl(-1.2, 1.2, z, 0.03, 0.08, 0.17, { seg: 6, c: 0xd9a25c, cap: '' }); b.blob(-1.2, 1.39, z, 0.09, 0.1, 0.09, { seg: 6, rings: 3, c }); }
      sidePanel(b, S, 1, [[1.12, 0.3, -1.95], [2.24, 0.3, -1.95]], 0.012, { c: 0x8fc3b4 }); sidePanel(b, S, 1, [[1.15, -0.3, -1.36], [2.21, -0.3, -1.36]], 0.028, { t: 'icons', uv: [0.76, 0.76, 0.99, 0.99] });
      chip(b, 0, 1.5, -2.6, 1.1, 1.0, 0.03, PI, { c: W2, rim: { c: MINT } }, 0.05); chip(b, 0, 1.75, -2.64, 0.8, 0.4, 0.015, PI, { c: 0x4c6b80 });
      bumper(b, S, 1, 0.3, 0.52); bumper(b, S, -1, 0.3, 0.48); grille(b, 0.74, 2.58, 0.72, 0.22); headlights(b, S, 0.7, 0.78, 0.15, 2.5); lamps(b, S, 0.86, 0.86, 0.14, 0.3); mirror(b, S, { w: [1.05], y0: 1.28 }, 1.52, PINK); handles(b, S, [0.72], 0.88); plates(b, S, 0.4);
    }, [[-1.05, 0.15, -2.6, 1.05, 1.2, 2.6], [-1.02, 1.2, -2.6, 1.02, 2.56, 1.35]]);
  }
  { // ---------------------------------------------------------- city bus, 10 m (doors on the kerb side, -X)
    const TEAL = 0x3c93a3, DT = 0x2d7282, S = { L: 10, W: 2.5, R: 0.5, wheels: [3.1, -2.9], sill: 0.32, wide: [[-5, 0.88], [-4.9, 0.96], [-4.7, 1], [4.6, 1], [4.85, 0.96], [5, 0.86]], levels: [0.62, 1.2, 2.45], rc: 0.3, ry: 0.22, belt: 1.3, lean: 0.02, crown: 0.05, flare: 0.02, under: 1.8,
      top: [[-5, 2.8], [-4.92, 2.95], [-4.75, 3.05], [4.5, 3.05], [4.75, 2.99], [4.92, 2.88], [5, 2.7]], skin: { c: TEAL }, paint: (c) => (c[1] > 2.48 ? { c: CREAM } : c[1] < 0.62 ? { c: DT } : {}) };
    car(w, 'bus', (b, n) => { shell(b, S, n); wheels4(b, n, S, { w: 0.3, seg: n ? 14 : 12 });
      for (const [z, l, h] of [[-2.6, 1.9, 0.26], [1.4, 1.3, 0.2]]) b.box(0, 3.05, z, n ? 1.5 : 1.4, n ? h : h - 0.04, n ? l : l - 0.1, { c: 0xe0d6bf, bevel: n ? 0.07 : 0, no: 'b' });
      if (!n) { for (const s of [1, -1]) sidePanel(b, S, s, [[1.35, 4.5, -4.6], [2.35, 4.5, -4.6]], 0, { c: 0x3d566b }); b.quad([-1, 1.2, 4.985], [1, 1.2, 4.985], [1, 2.4, 4.985], [-1, 2.4, 4.985], { c: 0x3d566b }); }
    }, (b) => {
      const g = { c: glass(1.2, 2.5) }, road = [[4.55, 3.5], [3.4, 2.2], [2.1, 0.8], [0.7, -0.6], [-0.7, -2.0], [-2.1, -3.4], [-3.5, -4.6]], kerb = [[4.58, 3.7, 1], [3.5, 2.2], [2.1, 0.8], [0.7, -0.6, 1], [-0.7, -2.0], [-2.1, -3.4], [-3.5, -4.6]];
      for (const s of [1, -1]) { sidePanel(b, S, s, [[1.26, 4.62, -4.68], [2.43, 4.62, -4.68]], 0.02, { c: 0x2f3a42 }); onSide(b, S, s, [-4.6, 4.5], [1.02, 1.14], 0.02, { c: CREAM, shade: false });
        for (const [a, c, door] of s > 0 ? road : kerb) { if (!door) { sidePanel(b, S, s, roundRows(1.34, 2.36, a, a, c, c, 0.07), 0.045, g); continue; }
          const m = (a + c) / 2; sidePanel(b, S, s, [[0.4, a, c], [2.4, a, c]], 0.04, { c: 0x2f3a42 }); for (const [p, q] of [[a - 0.05, m + 0.02], [m - 0.02, c + 0.05]]) sidePanel(b, S, s, roundRows(0.5, 2.33, p, p, q, q, 0.05), 0.062, g); } }
      const fr = (y0, y1, x, z, c, o = {}) => skin(b, [y0, y1].map((y) => [-x, -x * 0.5, 0, x * 0.5, x].map((q) => [q, y, z - 0.07 * (q / x) ** 2])), { shade: false, c, ...o });
      fr(1.22, 2.28, 1.02, 5.08, glass(1.1, 2.4)); fr(2.28, 2.6, 1.02, 5.08, 0x2b2f33); fr(2.34, 2.54, 0.62, 5.1, 0xffc95a, { glow: 0.5 }); fr(1.08, 1.22, 1.02, 5.08, CREAM);
      for (const s of [1, -1]) b.quad(...(s > 0 ? [[1.02, 1.08, 5.01], [1.12, 1.08, 4.93], [1.1, 2.6, 4.93], [1.02, 2.6, 5.01]] : [[-1.12, 1.08, 4.93], [-1.02, 1.08, 5.01], [-1.02, 2.6, 5.01], [-1.1, 2.6, 4.93]]), { c: CREAM });
      skin(b, [[2.6, 0], [2.68, -0.1]].map(([y, d]) => [-1, -0.5, 0, 0.5, 1].map((q) => [q * 1.02, y, 5.08 + d - 0.07 * q * q])), { c: CREAM, shade: false });
      chip(b, 0, 1.85, -5, 1.5, 0.75, 0.03, PI, { c: 0x4c6b80, rim: { c: 0x2f3a42 } }, 0.04); chip(b, 0, 0.95, -5, 1.3, 0.5, 0.05, PI, { c: DT }, 0.04); for (let i = 0; i < 4; i++) chip(b, 0, 0.8 + i * 0.1, -5.065, 1.1, 0.035, 0, PI, { c: DARK });
      bumper(b, S, 1, 0.34, 0.66, { c: 0xd8d2c0 }, 0.12); bumper(b, S, -1, 0.34, 0.62, { c: 0xd8d2c0 }, 0.09); headlights(b, S, 0.85, 0.88, 0.15, 4.97); chip(b, 0, 0.88, 4.98, 1.0, 0.2, 0.05, 0, { c: 0x2f3439, rim: { c: CHROME } }, 0.03); lamps(b, S, 0.92, 1.0, 0.18, 0.4);
      for (const s of [1, -1]) { b.tube([[s * 1.1, 2.6, 4.85], [s * 1.3, 2.6, 5.15], [s * 1.36, 2.25, 5.2]], 0.03, { seg: 5, c: DARK }); b.box(s * 1.36, 1.85, 5.2, 0.22, 0.42, 0.1, { c: DARK, bevel: 0.04 }); chip(b, s * 1.36, 2.06, 5.15, 0.16, 0.34, 0.012, PI, { c: GLASS1 }, 0.01); }
      arches(b, S, { out: 0.045, t: 0.05, c: DT });
    }, [[-1.25, 0.2, -5, 1.25, 3.05, 5], [-0.75, 3.05, -3.55, 0.75, 3.3, -1.65]]);
  }
  { // ---------------------------------------------------------- scooter
    const ring = (z, w, y0, y1) => [[w * 0.8, y0, z], [w, (y0 + y1) / 2, z], [w * 0.75, y1, z], [0, y1 + 0.03, z], [-w * 0.75, y1, z], [-w, (y0 + y1) / 2, z], [-w * 0.8, y0, z]];
    car(w, 'scooter', (b, n) => { const e = n ? 0 : 0.02, k = n ? 1 : 0.92, R = n ? 0.25 : 0.24, s = n ? 14 : 9;
      loft(b, [ring(-0.78 + e, 0.07, 0.5, 0.58 - e), ring(-0.66, 0.17 - e, 0.36, 0.7 - e), ring(-0.4, 0.21 - e, 0.28, 0.74 - e), ring(-0.12, 0.17 - e, 0.26, 0.7 - e), ring(0 - e, 0.12 - e, 0.26, 0.58 - e)], { c: WHITE, shade: false });
      for (const z of [0.62, -0.55]) spins(b, 0, 0.25, z, () => { b.push().move(-0.065 + (n ? 0 : 0.01), 0.25, z).rotZ(-PI / 2).lathe(0, 0, 0, n ? [[R * 0.6, 0], [R, 0.03], [R, 0.1], [R * 0.6, 0.13]] : [[R, 0], [R, 0.11]], { seg: s, c: TYRE }); for (const d of [0, 1]) b.disc(0, d ? (n ? 0.128 : 0.11) : 0.002, 0, R * (n ? 0.6 : 1), { seg: s, c: n ? CHROME : TYRE, down: !d }); b.pop(); });
      b.box(0, 0.24, 0.16, n ? 0.4 : 0.36, n ? 0.08 : 0.06, 0.46, { c: n ? 0x3a3d41 : TYRE, bevel: n ? 0.03 : 0 });
      skin(b, [[0.28, 0.35, 0.17], [0.55, 0.4, 0.19], [0.85, 0.36, 0.17], [1.0, 0.31, 0.09]].map(([y, z, x]) => [[x * k, y, z - 0.05], [-x * k, y, z - 0.05], [-x * k, y, z], [-x * 0.5, y, z + 0.07 * k], [x * 0.5, y, z + 0.07 * k], [x * k, y, z], [x * k, y, z - 0.05]]), { c: WHITE, crease: 60, shade: false });
      b.box(0, 0.75 - e, -0.36, 0.3 - e, 0.09, 0.62 - e, { c: 0x7a4b32, bevel: n ? 0.035 : 0, no: 'b' }); b.tube([[-0.34, 1.07, 0.2], [0, 1.03, 0.3], [0.34, 1.07, 0.2]], n ? 0.025 : 0.018, { seg: 5, c: CHROME });
    }, (b) => {
      b.tube([[0, 0.95, 0.36], [0, 0.5, 0.5], [0, 0.25, 0.62]], 0.035, { seg: 6, c: CHROME });
      for (const s of [1, -1]) { b.tube([[s * 0.24, 1.056, 0.23], [s * 0.39, 1.078, 0.185]], 0.034, { seg: 6, c: DARK }); b.tube([[s * 0.2, 1.05, 0.25], [s * 0.25, 1.2, 0.24]], 0.014, { seg: 4, c: CHROME }); knob(b, s * 0.25, 1.23, 0.24, PI, [[0.06, 0], [0, 0.005]], { seg: 8, c: GLASS1 }); knob(b, s * 0.25, 1.23, 0.24, 0, [[0.065, 0], [0.05, 0.03], [0, 0.045]], { seg: 8, c: WHITE }); b.box(s * 0.16, 0.3, -0.55, 0.05, 0.14, 0.3, { c: CHROME, bevel: 0.02 }); chip(b, s * 0.208, 0.52, -0.42, 0.3, 0.06, 0.012, (s * PI) / 2, { c: CREAM }, 0.01); }
      knob(b, 0, 1.03, 0.28, 0, [[0.1, 0], [0.11, 0.09], [0.09, 0.12]], { seg: 10, c: WHITE }); knob(b, 0, 1.03, 0.39, 0, [[0.092, 0], [0, 0.035]], { seg: 10, c: LAMP, glow: 0.35 });
      b.tube([-0.1, 0.5, 1, 1.6, 2.2, 2.8].map((a) => [0, 0.25 + Math.sin(a) * 0.3, 0.62 + Math.cos(a) * 0.3]), 0.06, { seg: 6, c: WHITE }); b.box(0, 0.86, -0.78, 0.34, 0.28, 0.28, { c: CREAM, bevel: 0.05 }); b.box(0, 0.72, -0.72, 0.2, 0.14, 0.2, { c: DARK, no: 'tb' });
      chip(b, 0, 0.6, -0.755, 0.16, 0.08, 0.04, PI, { c: RED, glow: 0.12 }, 0.015); chip(b, 0, 0.46, -0.77, 0.2, 0.1, 0.02, PI, { c: 0xe9e4d2 }, 0.01); chip(b, 0, 0.68, 0.45, 0.14, 0.2, 0.02, 0, { c: CREAM }, 0.03);
    }, [[-0.21, 0, -0.85, 0.21, 0.84, 0.6], [-0.3, 0.84, 0.15, 0.3, 1.1, 0.42]]);
  }
}

// ---------------------------------------------------------------- boats (water at y = 0)
/** H: beam [[z, half width]], rail [[z, y]], keel [[z, y]], deck height, stern / bow = z of the inner back / front wall, zs + zsB sections, paint(centre). */
function hull(b, H, near) {
  const e = near ? 0 : 0.035, ring = (z, open) => {
    const w = Math.max(0.02, lut(H.beam, z) - e), g = lut(H.rail, z) - e, k = lut(H.keel, z) + e, f = H.chine || 0.82, m = lerp(g, 0.08, 0.35), B = Math.min(0.08, k + 0.4), t = open ? Math.max(0.01, w - (H.t || 0.14) - e) : w - 0.02, d = open ? lut(H.deckAt || [[0, H.deck]], z) - e : g;
    const out = near ? [[w, g], [w * 0.985, m], [w * (0.5 + f / 2), B], [w * f * 0.72, lerp(B, k, 0.6)], [0, k]] : [[w, g], [w * (0.5 + f / 2), B], [0, k]];
    return [...out.map(([x, y]) => [-x, y, z]), ...out.slice(0, -1).reverse().map(([x, y]) => [x, y, z]), [t, g, z], [t, d, z], [0, d, z], [-t, d, z], [-t, g, z], [-w, g, z]];
  };
  const R = []; for (const z of near ? H.zs : H.zsB) { if (z === H.stern) R.push(ring(z, false), ring(z, true)); else if (z === H.bow) R.push(ring(z, true), ring(z, false)); else R.push(ring(z, z > H.stern && z < H.bow)); }
  const outer = near ? 8 : 4; return loft(b, R, { shade: false, crease: 42, capAt: (r) => [0, lerp(r[0][1], r[outer / 2][1], 0.4), r[0][2]], paint: (c, i, j) => (j < outer ? H.paint(c) : c[1] < lut(H.rail, c[2]) - 0.1 ? H.deckPaint : H.railPaint) });
}
/** Painted line along the hull between two heights. */
function onHull(b, H, s, zs, y0, y1, c) {
  const at = (z, y) => { const w = lut(H.beam, z), g = lut(H.rail, z), f = H.chine || 0.82, B = Math.min(0.08, lut(H.keel, z) + 0.4), m = lerp(g, 0.08, 0.35), x = y > m ? lerp(0.985, 1, (y - m) / (g - m)) : lerp(0.5 + f / 2, 0.985, clamp((y - B) / (m - B), 0, 1)); return [s * (w * x + 0.02), y, z]; };
  const Z = s > 0 ? zs : zs.slice().reverse(); skin(b, Z.map((z) => [at(z, y0), at(z, y1)]), { c, shade: false });
}
const railing = (b, pts, h) => { b.tube(pts.map(([x, y, z]) => [x, y + h, z]), 0.03, { seg: 4, c: 0xd5d9da }); for (const [x, y, z] of pts) b.bar([x, y, z], [x, y + h, z], 0.04, { c: 0xd5d9da, ends: false }); };
/** Ring against a wall: fender tyre, lifebuoy. ry = where it faces. */
const ringOn = (b, x, y, z, ry, R, r, c) => { b.push().move(x, y, z).rotY(ry).rotX(PI / 2); b.tube(circle(R, 8), r, { seg: 4, closed: true, c }); b.pop(); };
const twoSided = (b, g, o, back) => { skin(b, g, { shade: false, ...o }); skin(b, g.map((r) => r.slice().reverse().map(([x, y, z]) => [x, y, z - 0.01])), { shade: false, c: back }); };
function boats(w) {
  { // ---------------------------------------------------------- fishing boat, 9.4 m
    const BLUE = 0x2f6d86, H = { beam: [[-4.7, 1.3], [-3.6, 1.55], [-0.5, 1.7], [1.6, 1.5], [3, 1], [4.1, 0.4], [4.7, 0.05]], rail: [[-4.7, 1.25], [-2, 1.1], [0.5, 1.2], [2.6, 1.6], [4.7, 2.3]], keel: [[-4.7, -0.5], [0, -0.8], [3, -0.6], [4.1, 0.1], [4.7, 1.5]], deck: 0.55, deckAt: [[1.3, 0.55], [2.6, 0.9], [4, 1.5]], stern: -4.5, bow: 4.1, t: 0.16, zs: [-4.7, -4.5, -3.2, -1.5, 0.2, 1.6, 2.6, 3.4, 4.1, 4.7], zsB: [-4.7, -4.5, -1.5, 1.6, 3.2, 4.1, 4.7],
      paint: (c) => ({ c: c[1] < 0.08 ? 0xa8453a : BLUE }), deckPaint: { c: 0xb98a5a, t: 'wood' }, railPaint: { c: 0x8a5a33 } };
    const C = { y0: 0.55, y1: 2.75, zf: [1.5, 1.3], zb: [-0.6, -0.55], w: [0.98, 0.9], r: 0.16, bow: 0.12, dome: 0.1 }, RF = 0xd35a3f;
    w.prefab('boat_fishing', { base: (b) => { hull(b, H, false); cabin(b, C, false, { c: CREAM }); b.box(0, 2.82, 0.4, 2.2, 0.14, 2.55, { c: RF }); b.cyl(0, 2.9, -0.2, 0.07, 0.04, 3, { seg: 5, c: 0x8a5a33 }); b.bar([0, 3.4, -0.3], [0, 4.6, -3.6], 0.07, { c: 0x8a5a33 }); },
      near: (b) => { hull(b, H, true); cabin(b, C, true, { c: CREAM }); b.box(0, 2.78, 0.4, 2.36, 0.2, 2.7, { c: RF, bevel: 0.07 });
        const P = { t0: 0.48, t1: 0.9, o: { c: glass(1.5, 2.6) } }; pane(b, C, 'f', 0.02, 0.48, P); pane(b, C, 'f', 0.54, 0.98, P); for (const k of 'rl') { pane(b, C, k, 'f', 0.5, P); pane(b, C, k, 0.38, -0.34, P); }
        chip(b, 0.05, 1.5, -0.6, 0.75, 1.8, 0.05, PI, { c: BLUE }, 0.03); chip(b, 0.05, 1.95, -0.66, 0.45, 0.5, 0.015, PI, { c: GLASS1 }); knob(b, 0, 3.12, 1.2, 0, [[0.1, -0.1], [0.16, 0.08], [0, 0.1]], { seg: 8, c: LAMP, glow: 0.3 });
        for (const s of [1, -1]) { onHull(b, H, s, [-4.65, -3.2, -1.5, 0.2, 1.6, 2.6, 3.4], 0.82, 0.96, CREAM); onHull(b, H, s, [-4.65, -3.2, -1.5, 0.2, 1.6, 2.6, 3.4], 0.1, 0.2, CREAM); for (const z of [-3.2, -1.2, 0.8]) ringOn(b, s * (lut(H.beam, z) + 0.04), 0.6, z, (s * PI) / 2, 0.24, 0.1, TYRE); }
        b.cyl(0, 2.95, -0.2, 0.09, 0.06, 3.1, { seg: 7, c: 0x9a6a3f }); b.tube([[0, 3.4, -0.28], [0, 4.62, -3.65]], 0.07, { seg: 6, c: 0x9a6a3f }); b.box(0, 5.1, -0.2, 1.1, 0.07, 0.07, { c: 0x9a6a3f }); for (const p of [[0, 2.3, 4.6], [-1.45, 1.15, -2], [1.45, 1.15, -2]]) b.tube([[0, 5.9, -0.2], p], 0.018, { seg: 3, c: 0x4a4d50 }); b.tube([[0, 5.9, -0.2], [0, 4.62, -3.65], [0, 3.3, -3.75]], 0.018, { seg: 3, c: 0x4a4d50 });
        b.blob(0.4, 0.55, -3.3, 0.75, 0.55, 0.6, { seg: 9, rings: 3, half: true, lump: 0.25, c: 0x6f8f5a, t: 'rope', m: 0.8 }); for (const [x, z, c] of [[0.75, -3.0, RED], [0.1, -3.6, YEL], [0.9, -3.6, YEL]]) b.blob(x, 0.98, z, 0.14, 0.14, 0.14, { seg: 6, rings: 4, c });
        b.box(-0.85, 0.55, -3.5, 0.75, 0.5, 0.6, { c: 0xc99a62, t: 'crate', uv: [0, 0, 1, 1], no: 'b' }); b.box(-0.8, 1.05, -3.5, 0.6, 0.4, 0.5, { c: 0x6fb0d2, t: 'crate', uv: [0, 0, 1, 1], no: 'b' }); b.cyl(-1.0, 0.55, -2.4, 0.28, 0.28, 0.75, { seg: 10, c: 0x4f8aa0 }); ringOn(b, 1.0, 1.35, -0.12, PI / 2, 0.24, 0.07, RED);
        twoSided(b, [[6.1, 0], [6.4, 0]].map(([y]) => [[0, y, -0.85], [0, y, -0.25]]), { c: YEL }, YEL); b.bar([0, 5.9, -0.22], [0, 6.42, -0.22], 0.04, { c: CHROME });
      }, solids: [[-1.6, -0.6, -4.6, 1.6, 0.75, 3.1], [-1.05, 0.75, -0.7, 1.05, 2.98, 1.7]] });
  }
  { // ---------------------------------------------------------- speed boat, 8 m (hull takes the tint)
    const H = { beam: [[-4, 1.15], [-3, 1.25], [0, 1.3], [1.6, 1.08], [2.8, 0.66], [3.6, 0.28], [4, 0.04]], rail: [[-4, 0.85], [0, 0.95], [4, 1.25]], keel: [[-4, -0.35], [1, -0.45], [2.8, -0.15], [3.6, 0.35], [4, 1]], deck: 0.3, stern: -3.3, bow: 0.9, t: 0.2, chine: 0.78, zs: [-4, -3.3, -1.8, 0, 0.9, 1.8, 2.7, 3.4, 4], zsB: [-4, -3.3, 0, 0.9, 2.4, 3.4, 4],
      paint: (c) => ({ c: c[1] < 0.05 ? 0x35506a : WHITE }), deckPaint: { c: 0xc79a68, t: 'wood' }, railPaint: { c: 0xf8f1df } }, SEAT = 0xf0e2c4, OR = 0xe9862f, dy = (z) => lut(H.rail, z);
    const scr = (e) => { const p = [[-1.02, 0.1], [-0.95, 0.65], [-0.55, 1.1], [0, 1.22], [0.55, 1.1], [0.95, 0.65], [1.02, 0.1]]; return [p.map(([x, z]) => [x, 0.95 - e, z]), p.map(([x, z]) => [x * 0.86, 1.5 - e, z - 0.42])]; };
    w.prefab('boat_speed', { base: (b) => { hull(b, H, false); b.box(0, 0.5, -4.1, 0.42, 0.95, 0.42, { c: 0x33383d, no: 'b' }); b.box(0, 0.3, -2.8, 1.85, 0.5, 0.45, { c: SEAT, no: 'b' }); },
      near: (b) => { hull(b, H, true); twoSided(b, scr(0), { c: glass(0.8, 1.6) }, 0x7fa3b5); b.tube(scr(-0.02)[1], 0.03, { seg: 5, c: CHROME });
        for (const f of [0.5, -0.5]) skin(b, [0.95, 1.8, 2.7, 3.3].map((z) => { const u = lut(H.beam, z); return [[u * (f + 0.14), dy(z) + 0.02, z], [u * (f - 0.14), dy(z) + 0.02, z]]; }), { c: OR, shade: false });
        for (const s of [1, -1]) { onHull(b, H, s, [-3.9, -2, 0, 1.6, 2.8, 3.5], 0.5, 0.72, OR); onHull(b, H, s, [-3.9, -2, 0, 1.6, 2.8], 0.36, 0.46, 0x35506a); seat(b, s * 0.5, 0.3, -0.6, 0.6, SEAT, 0.65); railing(b, [[s * 0.9, dy(1.5), 1.6], [s * 0.62, dy(2.5), 2.55], [s * 0.2, dy(3.4), 3.4]], 0.28); for (const z of [-2.6, 2]) b.box(s * (lut(H.beam, z) - 0.12), dy(z), z, 0.07, 0.08, 0.26, { c: CHROME, bevel: 0.02 }); }
        b.box(0, 0.3, -2.75, 2.0, 0.54, 0.62, { c: SEAT, bevel: 0.08, no: 'b' }); b.box(0, 0.55, -3.08, 2.0, 0.55, 0.2, { c: OR, bevel: 0.07, no: 'b' }); b.box(0.5, 0.75, 0.28, 0.72, 0.3, 0.4, { c: 0x35506a, bevel: 0.06 }); steering(b, 0.5, 1.02, 0.02, 1.15);
        b.push().move(0, 0.95, -4.12); loft(b, [[-0.4, 0.17, 0.4], [-0.26, 0.25, 0.5], [0.12, 0.27, 0.55], [0.3, 0.22, 0.5]].map(([z, x, y]) => [[x, 0, z], [x, y * 0.6, z], [x * 0.6, y, z], [-x * 0.6, y, z], [-x, y * 0.6, z], [-x, 0, z]]), { c: 0x3d444a, shade: false }); b.pop(); b.box(0, 0.82, -4.14, 0.56, 0.14, 0.78, { c: CHROME, bevel: 0.03 }); b.box(0, -0.5, -4.2, 0.46, 1.35, 0.46, { c: 0x33383d, bevel: 0.1 });
      }, solids: [[-1.25, -0.4, -4, 1.25, 0.6, 3.2], [-1.0, 0.6, 0.2, 1.0, 1.5, 1.2]] });
  }
  { // ---------------------------------------------------------- yacht, 12.6 m
    const W2 = 0xf7f0e1, NAVY = 0x2f5673, TAN = 0xd9b37c, CU = 0xf0e2c4, H = { beam: [[-6.3, 1.75], [-5, 1.95], [0, 2.1], [2.6, 1.75], [4.4, 1.05], [5.6, 0.45], [6.3, 0.05]], rail: [[-6.3, 1.25], [-1, 1.4], [3, 1.75], [6.3, 2.2]], keel: [[-6.3, -0.5], [1, -0.8], [4, -0.5], [5.6, 0.4], [6.3, 1.8]], deck: 0.7, stern: -5.4, bow: -2.2, t: 0.22, zs: [-6.3, -5.4, -3.8, -2.2, -0.2, 1.6, 3.2, 4.5, 5.5, 6.3], zsB: [-6.3, -5.4, -2.2, 1.6, 3.6, 5.2, 6.3],
      paint: (c) => ({ c: c[1] < 0.08 ? NAVY : W2 }), deckPaint: { c: 0xc2935f, t: 'wood' }, railPaint: { c: 0xefe3c8 } };
    const C = { y0: 1.35, y1: 2.65, zf: [3.1, 1.5], zb: [-2.3, -2.1], w: [1.55, 1.3], r: 0.3, bow: 0.35, dome: 0.12 }, F = { y0: 2.7, y1: 3.15, zf: [1.0, 0.7], zb: [-1.6, -1.7], w: [1.05, 0.98], r: 0.2, bow: 0.2, dome: 0.03 };
    const scr = [[[-0.95, 3.15, 0.2], [-0.7, 3.15, 0.75], [0, 3.15, 0.9], [0.7, 3.15, 0.75], [0.95, 3.15, 0.2]], [[-0.85, 3.6, 0], [-0.62, 3.6, 0.5], [0, 3.6, 0.65], [0.62, 3.6, 0.5], [0.85, 3.6, 0]]];
    w.prefab('boat_yacht', { base: (b) => { hull(b, H, false); cabin(b, C, false, { c: W2 }); cabin(b, F, false, { c: W2 }); b.box(0, 4.3, -0.4, 2.2, 0.06, 2.3, { c: TAN }); for (const s of [1, -1]) for (const [a, z] of [[0.35, 0.7], [-1.4, -1.5]]) b.bar([s * 1.0, 3.1, a], [s * 1.07, 4.3, z], 0.035, { c: CHROME, ends: false }); },
      near: (b) => { hull(b, H, true); cabin(b, C, true, { c: W2 }); cabin(b, F, true, { c: W2 });
        const P = { t0: 0.3, t1: 0.88 }; pane(b, C, 'f', 0.02, 0.34, P); pane(b, C, 'f', 0.37, 0.63, P); pane(b, C, 'f', 0.66, 0.98, P); for (const k of 'rl') { pane(b, C, k, 'f', 0.75, P); pane(b, C, k, 0.62, -0.7, P); pane(b, C, k, -0.83, 'b', P); } chip(b, 0, 1.95, -2.2, 1.5, 1.2, 0.06, PI, { c: GLASS0, rim: { c: CHROME } }, 0.05);
        twoSided(b, scr, { c: glass(3, 3.7) }, 0x7fa3b5);
        const can = [-1.75, -1.55, 0.75, 0.95].map((z, i) => [1, 0.6, 0, -0.6, -1].map((x) => [x * 1.2, 4.45 - 0.1 * x * x - (i % 3 ? 0 : 0.08), z])); skin(b, can, { c: TAN, shade: false }); skin(b, can.map((r) => r.slice().reverse().map(([x, y, z]) => [x, y - 0.2, z])), { c: 0xb08f62, ao: 0.85, shade: false }); band(b, [[1.2, 0.95], [1.2, -1.75], [-1.2, -1.75], [-1.2, 0.95], [1.2, 0.95]], [[0, 4.17], [0, 4.36]], { c: TAN, crease: 20 });
        for (const s of [1, -1]) { for (const [a, z] of [[0.35, 0.7], [-1.4, -1.5]]) b.tube([[s * 1.0, 3.1, a], [s * 1.08, 4.25, z]], 0.035, { seg: 5, c: CHROME });
          onHull(b, H, s, [-6.2, -4, -1, 1.6, 3.6, 5], 0.86, 1.02, 0xd08a45); onHull(b, H, s, [-6.2, -4, -1, 1.6, 3.6, 5], 0.68, 0.78, NAVY); for (const z of [-0.6, 0.5, 1.6]) knob(b, s * lut(H.beam, z) * 0.99, 1.2, z, (s * PI) / 2, [[0.15, 0], [0.13, 0.04], [0, 0.041]], { seg: 8, c: GLASS0 });
          railing(b, [[s * 1.9, 1.5, 0.3], [s * 1.75, 1.62, 1.8], [s * 1.35, 1.8, 3.4], [s * 0.75, 1.98, 4.8], [s * 0.2, 2.13, 5.9]], 0.55); ringOn(b, s * 2.0, 0.6, -3.6, (s * PI) / 2, 0.2, 0.1, NAVY); b.box(s * 0.45, 1.83, 4.0, 0.6, 0.14, 1.1, { c: CU, bevel: 0.05, no: 'b' }); }
        b.box(0, 3.15, -0.95, 1.5, 0.32, 0.45, { c: TAN, bevel: 0.08, no: 'b' }); b.box(0, 3.2, -1.25, 1.5, 0.6, 0.18, { c: TAN, bevel: 0.06, no: 'b' });
        b.box(0, 0.7, -4.95, 2.6, 0.4, 0.6, { c: CU, bevel: 0.09, no: 'b' }); b.box(0, 0.9, -5.25, 2.6, 0.6, 0.2, { c: CU, bevel: 0.07, no: 'b' }); b.box(0, 0.7, -3.9, 0.9, 0.5, 0.7, { c: 0xb98a5a, bevel: 0.05, no: 'b' }); b.box(0, 0.12, -6.55, 2.8, 0.12, 0.7, { c: 0xb98a5a, t: 'wood', bevel: 0.03 });
        b.cyl(0, 4.4, -1.0, 0.1, 0.08, 0.3, { seg: 6, c: CHROME }); b.blob(0, 4.7, -1.0, 0.26, 0.14, 0.26, { seg: 8, rings: 4, c: W2 });
      }, solids: [[-2, -0.6, -6.2, 2, 1.45, 4.6], [-1.5, 1.45, -2.2, 1.5, 2.78, 2.2]] });
  }
}

// ---------------------------------------------------------------- plane: high wing, 10.2 m span, nose +Z
function plane(w) {
  const W2 = 0xf7f0e1, pw = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.8), Zs = [[-4.1, 2.0, 0.1, 0.16], [-3.4, 1.95, 0.24, 0.32], [-1.8, 1.75, 0.5, 0.6], [-0.5, 1.65, 0.68, 0.78], [1.0, 1.6, 0.7, 0.78], [1.9, 1.5, 0.66, 0.66], [2.75, 1.45, 0.56, 0.55], [3.05, 1.45, 0.42, 0.42]];
  const on = (z, a, off) => { const K = [1, 2, 3].map((k) => lut(Zs.map((q) => [q[0], q[k]]), z)); return [pw(Math.cos(a)) * (K[1] + off), K[0] + pw(Math.sin(a)) * (K[2] + off), z]; };
  const fus = (b, n, e) => loft(b, Zs.map(([z]) => Array.from({ length: n + 1 }, (_, i) => on(z, (i / n) * 2 * PI, -e))), { c: YEL, shade: false, capAt: (r) => [0, r[0][1], r[0][2]], paint: (c) => ({ c: c[1] < lut([[-4, 1.8], [0, 1.45], [3, 1.3]], c[2]) ? W2 : YEL }) });
  const foil = (b, xs, n, lim) => loft(b, xs.map(([x, y, zc, ch, th]) => (n ? [[-0.5, 0], [-0.15, 0.75], [0.25, 1], [0.45, 0.6], [0.5, 0], [0.42, -0.35], [0, -0.4], [-0.5, 0]] : [[-0.5, 0], [0.2, 0.9], [0.5, 0], [0, -0.3], [-0.5, 0]]).map(([u, v]) => [x, y + v * th, zc + u * ch])), { shade: false, crease: 50, capAt: (r) => [r[0][0], r[0][1], (r[0][2] + r[n ? 4 : 2][2]) / 2], paint: (c) => ({ c: Math.abs(c[0]) > lim ? W2 : YEL }) });
  const wing = (b, n) => { const e = n ? 0 : 0.03, half = [[3.9, 2.55, 0.57, 1.6 - e * 2, 0.2 - e], [4.5, 2.58, 0.58, 1.55 - e * 2, 0.19 - e], [5.1 - e, 2.62, 0.62, 0.9, 0.12 - e]]; foil(b, [...half.slice().reverse().map(([x, ...q]) => [-x, ...q]), [0, 2.4, 0.55, 1.75 - e * 2, 0.24 - e], ...half], n, 3.9); };
  const tail = (b, n) => { const e = n ? 0 : 0.02, half = [[1.3, 2.05, -3.7, 0.85 - e, 0.09 - e / 2], [1.75 - e, 2.05, -3.75, 0.55, 0.07 - e / 2]]; foil(b, [...half.slice().reverse().map(([x, ...q]) => [-x, ...q]), [0, 2.02, -3.6, 1.1 - e, 0.1 - e / 2], ...half], n, 1.3); };
  const fin = (b, n) => { const e = n ? 0 : 0.02, g = [[2.05, -4.25 + e, -2.9 - e], [3.0, -4.35 + e, -3.45 - e], [3.45 - e, -4.3 + e, -3.75 - e]].map(([y, a, c], i) => { const m = (a + c) / 2 + 0.1, k = (0.09 - e) * (i === 2 ? 0.6 : 1); return [[k, y, m], [0, y, a], [-k, y, m], [0, y, c], [k, y, m]]; }), t = g[2]; skin(b, [...g, t.map(() => [0, t[0][1] + 0.02, t[0][2]])], { c: YEL, shade: false, paint: (c, i) => (i ? { c: W2 } : {}) }); };
  const prop = (b, n) => { for (let i = 0; i < 3; i++) { b.push().move(0, 1.45, 3.2).rotZ(0.3 + (i * 2 * PI) / 3); const k = n ? 1 : 0.85; skin(b, [[0.1, 0.07], [0.45, 0.13], [0.95, 0.14], [1.15 * k, 0.07]].map(([y, x], j) => { const t = (0.05 - j * 0.009) * k; return [[x * k, y, 0], [0, y, -t], [-x * k, y, 0], [0, y, t], [x * k, y, 0]]; }), { c: 0x6b5138, shade: false, crease: 80, paint: (c, j) => (j === 2 ? { c: YEL } : {}) }); b.pop(); } };
  const legs = (b, n) => { for (const s of [1, -1]) { b.bar([s * 0.5, 1.15, 0.3], [s * 1.02, 0.42, 0.35], n ? 0.12 : 0.09, { c: W2, ends: false }); for (const f of n ? [1, -1] : [1]) wheel(b, n, s * 1.15 + f * 0.1, 0.33, 0.35, n ? 0.33 : 0.32, f, { w: n ? 0.2 : 0.23, both: true }); } b.bar([0, 1.1, 2.35], [0, 0.5, 2.5], n ? 0.11 : 0.08, { c: CHROME, ends: false }); for (const f of n ? [1, -1] : [1]) wheel(b, n, f * 0.1, 0.27, 2.5, n ? 0.27 : 0.26, f, { w: n ? 0.2 : 0.23, both: true }); };
  const all = (b, n) => { fus(b, n ? 12 : 7, n ? 0 : 0.035); wing(b, n); tail(b, n); fin(b, n); legs(b, n); prop(b, n); };
  w.prefab('plane', { base: (b) => all(b, false), near: (b) => { all(b, true);
    knob(b, 0, 1.45, 3.04, 0, [[0.27, 0], [0.25, 0.14], [0.14, 0.34], [0, 0.42]], { seg: 10, c: RED }); knob(b, 0, 1.45, 3.03, 0, [[0.42, 0], [0.38, 0.05], [0.27, 0.06]], { seg: 12, c: 0x5a6066 });
    const patch = (z0, z1, a0, a1, o) => skin(b, [z0, z1].map((z) => [0, 1, 2, 3, 4].map((i) => on(z, lerp(a0, a1, i / 4), 0.035))), { shade: false, ...o });
    patch(1.2, 1.88, 0.55, PI - 0.55, { c: glass(1.8, 2.4) });
    for (const m of [0, 1]) for (const [z0, z1] of [[0.45, 1.1], [-0.35, 0.35], [-1.0, -0.45]]) patch(z0, z1, m ? PI - 0.62 : 0.12, m ? PI - 0.12 : 0.62, { c: glass(1.6, 2.2) });
    for (const s of [1, -1]) { b.bar([s * 0.66, 1.4, 0.75], [s * 2.6, 2.43, 0.75], 0.09, { c: W2, h: 0.16, ends: false }); chip(b, s * 0.72, 1.4, 0.2, 0.16, 0.05, 0.04, (s * PI) / 2, { c: CHROME }, 0.01); knob(b, s * 3.2, 2.56, 1.33, 0, [[0.1, 0], [0.08, 0.05], [0, 0.07]], { seg: 8, c: LAMP, glow: 0.35 }); b.blob(s * 5.12, 2.63, 0.7, 0.07, 0.07, 0.12, { seg: 6, rings: 4, c: s > 0 ? 0x57a05a : RED }); for (const i of [0, 1]) b.tube([[s * 0.5, 1.15 + i * 0.22, 2.35], [s * 0.68, 1.12 + i * 0.22, 2.2]], 0.06, { seg: 6, c: 0x5a6066 }); }
    for (const s of [1, -1]) skin(b, [-3.2, -1.8, -0.5, 1.0, 1.9, 2.7].map((z) => { const K = lut(Zs.map((q) => [q[0], q[1]]), z), r = [on(z, s > 0 ? -0.16 : PI + 0.16, 0.025), on(z, s > 0 ? -0.02 : PI + 0.02, 0.025)]; void K; return s > 0 ? r : r.reverse(); }), { c: RED, shade: false });
  }, solids: [[-0.65, 0.95, -3.4, 0.65, 2.25, 3.05], [-5, 2.25, -0.25, 5, 2.68, 1.35], [-1.6, 1.95, -4.1, 1.6, 2.15, -3.2]] });
}
export function prefabs(w) { cars(w); vans(w); boats(w); plane(w); }
