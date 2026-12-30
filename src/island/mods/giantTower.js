// The Giant Tower (#1): 60 x 60 m stepped art-deco landmark, 175 m + 28 m glowing spire = 203 m. Entrance faces west (the plaza).
// Local plan: u = north→south, v = west→east, centre (30, 30). Ledges at 16, 38, 52, 72, 88, 108, 122, 140, 150, 160, 175 m.
import { Tower, rect, notched, chamfer } from './towerParts.js';
const STONE = 0xe2d0a6, TRIM = 0xf1e3c2, GOLD = 0xe3a93a, WARM = 0xffd27a, GLASS = 0xdfe8ea, SOIL = 0x8a6a4a, C = 30;

/** Arch outline points (u, y) from the left foot over the top to the right foot. */
const arch = (cu, hw, y0, spring, n = 8) => { const p = [[cu - hw, y0]]; for (let i = 0; i <= n; i++) { const a = Math.PI * (1 - i / n); p.push([cu + Math.cos(a) * hw, spring + Math.sin(a) * hw]); } p.push([cu + hw, y0]); return p; };

export function buildGiantTower(w) {
  const A = w.L.ANCHOR.giantTower, lot = { x0: A.x - 30, x1: A.x + 30, z0: A.z - 30, z1: A.z + 30, id: 'giantTower' };
  const t = new Tower(w, lot, 'w'), b = t.b, n = t.n;
  // a side frame: face(k) maps (s along the side, o outward from the centre) to local plan. k 0 west 1 south 2 east 3 north
  const side = (k, s, o) => [[C + s, C - o], [C + o, C + s], [C - s, C + o], [C - o, C - s]][k];
  const face = (k) => [-Math.PI / 2, 0, Math.PI / 2, Math.PI][k];
  const sbox = (k, s0, o0, s1, o1, y0, y1, o, layer, solid) => { const a = side(k, s0, o0), c = side(k, s1, o1); t.box(Math.min(a[0], c[0]), Math.min(a[1], c[1]), Math.max(a[0], c[0]), Math.max(a[1], c[1]), y0, y1, o, layer, solid); };
  const S3 = (k, s, o, y) => t.P3(...side(k, s, o), y), in3 = (y) => [A.x, y, A.z];

  // ---------------------------------------------------------------- tiers: half size, from, to, corner notch
  const T = [[29.35, 0, 16, 2.2], [25, 16, 38, 3], [20.5, 38, 72, 2.6], [16, 72, 108, 2.2], [12, 108, 140, 1.8], [8.2, 140, 160, 1.3]];
  T.forEach(([a, y0, y1, e], i) => {
    const pts = notched(C - a, C - a, C + a, C + a, e), P = t.poly(pts);
    if (i === 0) {       // arcade storey: stone, one row of windows above; a niche for the entrance in the west wall
      const N = P.slice(), cut = [[C + 4.5, C - a], [C + 4.5, 5.6], [C - 4.5, 5.6], [C - 4.5, C - a]].map(([u, v]) => t.p(u, v));
      const at = N.findIndex((p, j) => { const q = N[(j + 1) % N.length]; return Math.abs(p[0] - q[0]) < 0.01 && Math.abs(p[0] - (A.x - a)) < 0.01; });
      const q = N[at], c2 = Math.hypot(q[0] - cut[0][0], q[1] - cut[0][1]) < Math.hypot(q[0] - cut[3][0], q[1] - cut[3][1]) ? cut : cut.slice().reverse();
      N.splice(at + 1, 0, ...c2);
      t.walls(N, 0, 12, { t: 'stone', c: STONE, ao0: 0.72 }); t.solidPoly(N, 0, 10.6); t.solidPoly(P, 10.6, 16);
      t.panel([[C - 4.6, 0.6], [C + 4.6, 0.6], [C + 4.6, 5.6], [C - 4.6, 5.6]].map(([u, v]) => t.P3(u, v, 10.7)), in3(99), { c: TRIM, ao: 0.6 });
      t.walls(P, 12, 16, { t: 'win_stone', c: STONE, floors: 1, vary: 1, ao0: 0.9 }); t.belt(P, 11.7, 0.6, 0.35, { t: 'stone', c: TRIM }); t.belt(P, 0, 0.9, 0.3, { t: 'stone', c: 0xb9a888 });
    } else {
      t.walls(P, y0, y1, { t: 'win_deco', c: STONE, vary: 1, u0: i * 5, ao0: 0.78, blank: 'stone' });
      t.piers(P, y0, y1 + 0.5, { w: 1.05, d: 0.42, step: 2, min: 5, c: TRIM }); t.solidPoly(P, y0, y1);
    }
    b.poly(P, y1, { t: i < 2 ? 'cobble' : 'rooftar', c: i < 2 ? 0xd9cdb4 : 0xd0c2a6 });
    t.coping(P, y1, { ch: i ? 0.9 : 0.8, rh: 0.7, out: 0.55, th: 0.5, c: TRIM });
    if (i) t.belt(P, y1 - 4.2, 0.35, 0.5, { c: GOLD }, b);
    t.reg(pts, y1, 'ledge', false);
    // stepped corner pylons with gold caps stand in the notches of the upper tiers
    if (i >= 2) for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const s = 1.5 - i * 0.12, d = a - s * 0.5 - 0.1, u = C + x * d, v = C + z * d, h = 4.6 - i * 0.35;
      t.box(u - s / 2, v - s / 2, u + s / 2, v + s / 2, y1 - 6, y1 + h, { t: 'stone', c: TRIM, no: 'b' }, b, true);
      t.pyramid(u - s / 2 - 0.12, v - s / 2 - 0.12, u + s / 2 + 0.12, v + s / 2 + 0.12, y1 + h, y1 + h + s * 1.5, 0.1, { c: GOLD });
    }
  });
  // ---------------------------------------------------------------- centre bays on the north, east and south: blue glass, one step higher than the flanks
  const BAY = [[1, 9.6, 16, 52], [2, 7.4, 38, 88], [3, 5.6, 72, 122], [4, 4, 108, 150]];
  for (const k of [1, 2, 3]) for (const [i, hw, y0, y1] of BAY) {
    const a = T[i][0] + 0.75, inA = T[i + 1][0] - 0.5, q = [side(k, -hw, inA), side(k, hw, inA), side(k, hw, a), side(k, -hw, a)], P = t.poly(q);
    const back = P.map((p, j) => { const r = P[(j + 1) % 4]; return Math.hypot((p[0] + r[0]) / 2 - A.x, (p[1] + r[1]) / 2 - A.z); }), jb = back.indexOf(Math.min(...back));
    for (let j = 0; j < 4; j++) { if (j === jb) continue; const p = P[j], r = P[(j + 1) % 4], L = Math.hypot(p[0] - r[0], p[1] - r[1]); if (L > hw * 1.9 && j !== jb) b.facade(p[0], p[1], r[0], r[1], y0, y1, { t: 'win_glass', c: GLASS, vary: 1, u0: i * 3 + k, bay: 2.4, ao0: 0.8 }); else b.facade(p[0], p[1], r[0], r[1], y0, y1, { t: 'stone', c: STONE }); }
    for (const s of [-1, -1 / 3, 1 / 3, 1]) sbox(k, s * (hw - 0.45) - 0.45, a - 0.1, s * (hw - 0.45) + 0.45, a + 0.4, y0, y1 + (Math.abs(s) < 0.5 ? 2 : 1.1), { t: 'stone', c: TRIM, no: 'b' });
    b.poly(P, y1, { t: 'rooftar', c: 0xd0c2a6 }); t.solidPoly(P, y0, y1); t.coping(P, y1, { ch: 0.7, rh: 0.6, out: 0.3, th: 0.4, c: TRIM }); t.reg(q, y1, 'ledge', false);
    sbox(k, -hw + 0.9, a - 0.05, hw - 0.9, a + 0.16, y1 - 2.6, y1 - 1, { c: GOLD, no: 'b' });
  }
  // ---------------------------------------------------------------- west: the curved glass bay, three drums
  const drum = (cv, r, y0, y1, seg) => {
    const [x, z] = t.p(C, cv), o = { seg, arc: [Math.PI / 2, 1.5 * Math.PI] };
    b.lathe(x, y0, z, [[r, 0], [r, y1 - y0]], { ...o, t: 'win_office', c: STONE, bays: Math.round((Math.PI * r) / 2.4), floors: Math.round((y1 - y0) / 3.4), vary: 1, ao0: 0.8 });
    for (let y = y0 + 6.8; y < y1 - 3; y += 6.8) b.lathe(x, y - 0.35, z, [[r, 0], [r + 0.32, 0], [r + 0.32, 0.7], [r, 0.7]], { ...o, flat: true, c: TRIM, t: 'stone' });
    b.lathe(x, y1 - 0.9, z, [[r, 0], [r + 0.6, 0.25], [r + 0.6, 1.6], [r - 0.1, 1.6], [r - 0.1, 0.9]], { ...o, flat: true, c: TRIM, t: 'stone' });
    b.disc(x, y1, z, r, { ...o, t: 'rooftar', c: 0xd0c2a6 });
    const m = 5; for (let i = 0; i < m; i++) { const s0 = -r + (2 * r * i) / m, s1 = s0 + (2 * r) / m, s = Math.max(Math.abs(s0), Math.abs(s1)) === r ? (Math.abs(s0) + Math.abs(s1)) / 2 : (s0 + s1) / 2, d = Math.sqrt(Math.max(0, r * r - s * s)); t.solid(C + s0, cv - d, C + s1, cv + 3, y0, y1); t.solid(C + s0, cv - d - 0.5, C + s1, cv - d + 0.2, y1 - 0.9, y1 + 0.7); }
    for (const s of [-1, 1]) t.box(C + s * (r + 0.55) - 0.75, cv - 1.3, C + s * (r + 0.55) + 0.75, cv + 2, y0, y1 + 1.8, { t: 'stone', c: TRIM, no: 'b' }, b, true);
    t.reg([C - r * 0.7, cv - r * 0.7, C + r * 0.7, cv + 0.5], y1, 'ledge', false);
  };
  drum(9.8, 7.8, 16, 91, 16); drum(14.2, 5.8, 72, 126, 14); drum(18.2, 4, 108, 153, 10);

  // ---------------------------------------------------------------- crown lantern 160-175 and spire 175-203
  const oct = (r) => chamfer(C - r, C - r, C + r, C + r, r * 0.586), P6 = t.poly(oct(5));
  t.walls(P6, 160, 174, { t: 'win_glass', c: GOLD, floors: 3, bay: 2, ao0: 1, glow: 0.35, minBay: 0.5 }); t.solidPoly(P6, 160, 175, 4);
  for (const p of P6) b.box(p[0], 160, p[1], 0.75, 14.2, 0.75, { c: GOLD, no: 'tb' });
  t.belt(P6, 166.8, 0.6, 0.45, { c: GOLD }); t.belt(P6, 160, 1.4, 0.5, { c: TRIM, t: 'stone' });
  b.poly(P6, 175, { t: 'rooftar', c: 0xd9c9a0 }); t.coping(P6, 175, { ch: 1.1, rh: 0.6, out: 0.9, th: 0.2, c: TRIM }); t.reg([C - 4, C - 4, C + 4, C + 4], 175, 'ledge', false);
  const [sx, sz] = t.p(C, C);
  b.lathe(sx, 175, sz, [[3.1, 0], [3.1, 1.2], [2.75, 1.5]], { seg: 8, flat: true, c: TRIM });
  b.lathe(sx, 175, sz, [[2.7, 1.5], [2.35, 5], [1.65, 10], [0.95, 14.5]], { seg: 8, c: 0xa9e2ee, t: 'plain', glow: 0.55 });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, q = (r, y) => [sx + Math.cos(a) * r, 175 + y, sz - Math.sin(a) * r]; b.bar(q(2.8, 1.4), q(1.75, 10), 0.28, { c: GOLD, ends: false }); b.bar(q(1.75, 10), q(1, 14.6), 0.22, { c: GOLD, ends: false }); }
  b.lathe(sx, 175, sz, [[1.95, 9.6], [2.05, 10], [1.7, 10.4]], { seg: 8, c: GOLD });
  b.lathe(sx, 175, sz, [[1, 14.4], [1.5, 14.9], [1.2, 15.8], [0.5, 16.6], [0.42, 21], [0.2, 25.5], [0.04, 28]], { seg: 8, c: 0xf2c04e, glow: 0.35 });
  b.blob(sx, 196.2, sz, 0.85, 0.85, 0.85, { seg: 8, rings: 5, c: WARM, glow: 0.9 });
  for (const [h, y0, y1] of [[2.7, 175, 178], [2.2, 178, 182], [1.6, 182, 186], [1.2, 186, 191.5], [0.4, 191.5, 201]]) t.solid(C - h, C - h, C + h, C + h, y0, y1);

  // ---------------------------------------------------------------- arcade: tall arched windows round the podium
  const arches = []; for (const k of [0, 1, 2, 3]) for (let i = 0; i < 8; i++) { const s = (i - 3.5) * 6.55; if (k === 0 && Math.abs(s) < 10) continue; arches.push([k, s]); }
  for (const [k, s] of arches) {
    const a = 29.35, out = arch(s, 2.45, 0.9, 7.6), inn = arch(s, 1.95, 1.3, 7.6);
    t.panel(out.map(([q, y]) => S3(k, q, a + 0.04, y)), in3(5), { t: 'plain', c: TRIM }); t.panel(inn.map(([q, y]) => S3(k, q, a + 0.08, y)), in3(5), { t: 'win_glass', c: 0xcdb98a, vary: 1, bay: 2, u0: (k * 9 + Math.round(s)) | 0 });
    for (let i = 0; i + 1 < out.length; i++) {
      const O = out[i], O2 = out[i + 1], I = inn[i], I2 = inn[i + 1], away = in3(5), f = a + 0.5, mid = S3(k, s, a + 0.3, 5);
      t.panel([S3(k, O[0], f, O[1]), S3(k, O2[0], f, O2[1]), S3(k, I2[0], f, I2[1]), S3(k, I[0], f, I[1])], away, { c: TRIM, t: 'stone' }, n);
      t.panel([S3(k, O[0], f, O[1]), S3(k, O2[0], f, O2[1]), S3(k, O2[0], a, O2[1]), S3(k, O[0], a, O[1])], mid, { c: TRIM }, n);
      const m2 = [S3(k, I[0], f, I[1]), S3(k, I2[0], f, I2[1]), S3(k, I2[0], a, I2[1]), S3(k, I[0], a, I[1])], c = [0, 1, 2].map((q) => m2.reduce((z, p) => z + p[q], 0) / 4); t.panel(m2, c.map((v, q) => v * 2 - mid[q]), { c: TRIM, ao: 0.7 }, n);
    }
    sbox(k, s - 0.35, a, s + 0.35, a + 0.62, 9.3, 10.6, { c: GOLD, no: 'b' }, n);
  }
  for (const k of [0, 1, 2, 3]) for (let i = 0; i <= 8; i++) { const s = (i - 4) * 6.55; if (k === 0 && Math.abs(s) < 9) continue; sbox(k, s - 0.55, 29.3, s + 0.55, 29.72, 0, 11.7, { t: 'stone', c: TRIM, no: 'tb', ao0: 0.75 }); }

  // ---------------------------------------------------------------- the entrance: stepped portal with an arch, gold fins and a warm hall
  const front = (u, v, y) => t.P3(u, v, y), hw = 4.5, sp = 5.9, ar = arch(C, hw, 0, sp, 10), V = 0.12, away = in3(8);
  for (let i = 1; i + 2 < ar.length; i++) { const p = ar[i], q = ar[i + 1]; t.panel([front(p[0], V, p[1]), front(q[0], V, q[1]), front(q[0], V, 12), front(p[0], V, 12)], away, { t: 'stone', c: TRIM }); }
  for (const s of [-1, 1]) t.box(Math.min(C + s * hw, C + s * 8.4), V, Math.max(C + s * hw, C + s * 8.4), 2.6, 0, 12, { t: 'stone', c: TRIM, ao0: 0.75, no: 'b' }, b, true);
  t.solid(C - hw, V, C + hw, 2.6, 10.4, 12); t.solid(C - hw, V, C - 3.2, 2.6, 8.4, 10.4); t.solid(C + 3.2, V, C + hw, 2.6, 8.4, 10.4);
  for (let i = 0; i + 1 < ar.length; i++) { const p = ar[i], q = ar[i + 1], m = [front(p[0], V, p[1]), front(q[0], V, q[1]), front(q[0], 5.6, q[1]), front(p[0], 5.6, p[1])], c = [0, 1, 2].map((k) => m.reduce((z, e) => z + e[k], 0) / 4), o = front(C, 2, 5); t.panel(m, c.map((v, k) => v * 2 - o[k]), { t: 'plain', c: STONE, ao: 0.8 }); }
  for (const [r, d, c] of [[0.0, 0.1, GOLD], [0.75, 0.04, 0x7fb6c9]]) { const o1 = arch(C, hw + r + 0.5, 0, sp, 10), i1 = arch(C, hw + r, 0, sp, 10); for (let i = 0; i + 1 < o1.length; i++) t.panel([front(...[o1[i][0], V - d], o1[i][1]), front(o1[i + 1][0], V - d, o1[i + 1][1]), front(i1[i + 1][0], V - d, i1[i + 1][1]), front(i1[i][0], V - d, i1[i][1])], away, { c }); }
  t.box(C - 4.5, 5.45, C + 4.5, 5.6, 0, 10.6, { c: 0xf3c878, glow: 0.45, no: 'tblrk' });                       // warm hall
  for (const u of [-3, -1, 1, 3]) t.box(C + u - 0.88, 5.2, C + u + 0.88, 5.42, 0.2, 3.5, { t: 'shop_door', c: GOLD, uv: [0, 0, 1, 1], no: 'kb' });
  t.box(C - 4.5, 5.0, C + 4.5, 5.45, 3.5, 4.1, { c: GOLD, no: 'k' }); for (const u of [-4.3, -2, 0, 2, 4.3]) t.box(C + u - 0.12, 5.1, C + u + 0.12, 5.4, 0.1, 10, { c: GOLD, no: 'ktb' });
  t.box(C - 4.5, V, C + 4.5, 5.6, 0, 0.2, { t: 'cobble', c: 0xd9b98a, no: 'b' }, b, true);
  // stepped slab above the arch
  const step = [[8.4, 12, 15.6], [6.2, 15.6, 20], [3.9, 20, 25.4]];
  for (const [h, y0, y1] of step) { t.box(C - h, V, C + h, 1.9, y0, y1, { t: 'stone', c: TRIM, no: 'b' }, b, true); t.box(C - h - 0.12, V - 0.1, C + h + 0.12, 2, y1 - 0.45, y1 + 0.05, { c: GOLD }, b); }
  t.box(C - 8.8, V - 0.1, C + 8.8, 2.7, 11.4, 12.1, { c: GOLD }, b);
  for (const u of [-2, 0, 2]) { t.box(C + u - 0.62, V - 0.06, C + u + 0.62, V, 12.9, u ? 21.5 : 23.9, { t: 'win_glass', c: GOLD, uv: [0, 0, 1, 3], glow: 0.15, no: 'ktb' }); }
  for (const u of [-3, -1, 1, 3]) t.box(C + u - 0.2, V - 0.11, C + u + 0.2, V + 0.05, 12.6, Math.abs(u) > 2 ? 21 : 24.6, { c: GOLD, no: 'kb' });
  // two big lanterns beside the door
  for (const s of [-1, 1]) { const u = C + s * 6.6; t.box(u - 0.35, V - 0.1, u + 0.35, V + 0.1, 4.2, 6.6, { c: WARM, glow: 0.9, no: 'k' }); t.box(u - 0.5, V - 0.11, u + 0.5, V + 0.1, 3.9, 4.2, { c: GOLD }); t.box(u - 0.5, V - 0.11, u + 0.5, V + 0.1, 6.6, 6.95, { c: GOLD }); }

  garden(t, side, face, sbox, T);
  // cheap gold sparkle stays in base; nothing else needed far away
}

/** Planters, trees, hedges and hanging vines on every ledge. */
function garden(t, side, face, sbox, T) {
  const r = t.w.L.rng(360), put = (name, k, s, o, y, sc = 1, ry = r() * 6.28) => t.put(name, ...side(k, s, o), y, ry, sc);
  const GREEN = [0x7fae4c, 0x6a9a45, 0x8cb955];
  T.forEach(([a, , y, e], i) => {
    if (i === 5) return; const inner = T[i + 1][0], mid = (a + inner) / 2 + 0.55, len = a - e - 1.2;
    const bay = [[9.8, 8.6], [8.2, 10.9], [6.4, 8.2], [4.8, 6.6], [4, 5]][i];      // half width kept free by the centre bays: [others, west]
    for (const k of [0, 1, 2, 3]) {
      const free = bay[k ? 0 : 1] + (i === 0 && !k ? 1.6 : 0.6);
      for (const s of [-1, 1]) {
        // a long planter box against the rim with a hedge, broken in two so there is always a way through
        const s0 = free + 0.6, s1 = len - 0.4; if (s1 - s0 < 1.6) continue;
        const cut = s0 + (s1 - s0) * (0.4 + r() * 0.2), parts = s1 - s0 > 8 ? [[s0, cut - 0.9], [cut + 0.9, s1]] : [[s0, s1]];
        for (const [p0, p1] of parts) {
          const q0 = s > 0 ? p0 : -p1, q1 = s > 0 ? p1 : -p0, o1 = a - 0.55, o0 = o1 - (i < 3 ? 1.15 : 0.9), h = 0.75;
          sbox(k, q0, o0, q1, o1, y, y + h, { t: 'stone', c: 0xcdb992, no: 'bt' }, t.b, true);
          sbox(k, q0 + 0.08, o0 + 0.08, q1 - 0.08, o1 - 0.06, y + h - 0.1, y + h + 0.5 + r() * 0.5, { t: 'leaf', c: GREEN[Math.floor(r() * 3)], no: 'b', ao0: 0.7 }, t.b);
          const m = Math.max(1, Math.floor((q1 - q0) / 2.6));
          for (let j = 0; j < m; j++) { const ss = q0 + ((j + 0.5) * (q1 - q0)) / m; const [u, v] = side(k, ss + (r() - 0.5), (o0 + o1) / 2), [x, z] = t.p(u, v); t.n.blob(x, y + h + 0.45, z, 0.9 + r() * 0.4, 0.55 + r() * 0.35, 0.9 + r() * 0.3, { t: 'leaf', c: GREEN[Math.floor(r() * 3)], seg: 7, rings: 5, lump: 0.25, seed: j + y, ao0: 0.6, half: true }); }
          const nv = Math.max(1, Math.round((q1 - q0) / 3.4));
          for (let j = 0; j < nv; j++) if (r() < 0.8) put('vine', k, q0 + ((j + 0.3 + r() * 0.4) * (q1 - q0)) / nv, a + 0.62, y + 0.72, 0.8 + r() * 0.55, face(k));
        }
        // one tree near the corner, sometimes a palm or a banana plant by the bay
        const big = ['tree_small', 'tree_small', 'tree_small', 'tree_small', 'bush'][i], sc = [1.35, 1.15, 1, 0.8, 0.9][i];
        if (i < 4 || k % 2) put(big, k, s * (len - 1.6), mid - 0.5 - (i < 3 ? 0.35 : 0), y, sc);
        if (i < 2) put(i ? 'palm_small' : 'palm', k, s * (free + 3), mid - 0.9, y, i ? 1 : 0.7);
        if (i < 3) put(r() < 0.5 ? 'banana_plant' : 'bush_flower', k, s * (free + (len - free) * 0.55), inner + 0.95, y, 0.85);
      }
    }
  });
  // on the curved bays and the higher steps of the glass bays
  for (const [cv, y, s] of [[6.2, 91, 1], [12, 126, 0.75]]) { t.put('tree_small', 30 - 3 * s, cv, y, r() * 6, 0.8 * s); t.put('bush', 30 + 2.6 * s, cv - 0.5, y, 0, s); t.put('bush_flower', 30, cv - 1.8 * s, y, 0, s); for (const u of [-3, 0.4, 3.4]) t.put('vine', 30 + u * s, (y > 100 ? 14.2 : 9.8) - Math.sqrt((y > 100 ? 33.6 : 60.8) - u * u * s * s) - 0.62, y + 0.6, -Math.PI / 2 + (u * s) * -0.12, s); }
  for (const k of [1, 2, 3]) for (const [i, y, hw] of [[1, 52, 9.6], [2, 88, 7.4], [3, 122, 5.6]]) {
    const a = T[i][0]; put('tree_small', k, (k - 2) * 2 + hw * 0.45, a - 1.8, y, 0.85 - i * 0.07); put('bush', k, -hw * 0.5, a - 1.3, y, 1);
    for (const s of [-0.75, -0.2, 0.45, 0.8]) put('vine', k, s * hw, a + 1.22, y + 0.6, 0.85 + r() * 0.4, face(k));
  }
}
