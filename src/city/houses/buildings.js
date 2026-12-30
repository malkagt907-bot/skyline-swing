// Low and mid-rise buildings west of x = 0 (districts 'low' and 'mid'). Parts come from buildingKit.js.
// Every building is designed in its own axes (lotFrame): x 0..W along the main street front, z 0 (front) .. -D (back), local sides s front, e right, n back, w left.
import * as K from './buildingKit.js';
const { STONE, AWNINGS } = K, SH = 4.4, FH = 3.2;
// order matters: the second colour of a house is three further on
const PLASTER = [0xe58f68, 0xf2dfb4, 0xa9c39a, 0xe3a49a, 0x8dc0dc, 0xf4ebd9, 0x74b8ac, 0xf0b888, 0xb9dcc8, 0xdb8672];
const BRICK = [0xc4654e, 0xa85243, 0xd58a68, 0xd9b08a, 0xecdcc4, 0x9cb6bc], BACK = [0xf0e2c6, 0xe8cdb0, 0xd8dccb, 0xe9d8d0];
const ROOFS = [0xcf5f3e, 0xb14d39, 0x4f8894, 0xd87a46, 0x66906a], TRIMS = [0xf6ead2, 0xffffff, 0xf4e2bf, 0xfff6e6, 0xf0d4b2];
const isBrick = (t) => t === 'win_brick' || t === 'win_arch' || t === 'win_loft' || t === 'brick';
const dist = (a, b) => Math.hypot((a >> 16) - (b >> 16), ((a >> 8) & 255) - ((b >> 8) & 255), (a & 255) - (b & 255));

/** Roof coverings: felt in several colours, pavers, a lawn. */
const LID = [{ lidC: 0xf0dcb8 }, { lidC: 0xd98e70 }, { lidC: 0xc8d2d2 }, { lid: 'sidewalk', lidC: 0xf2e2c8 }, { lidC: 0xa9c0a0 }, { lidC: 0xfff4e2 }, { lid: 'grass', lidC: 0x86b45c }, { lidC: 0x9db8c0 }, { lid: 'sidewalk', lidC: 0xe0b498 }];
// ---------------------------------------------------------------- which window stands where
const PARTNER = { win_brick: ['win_loft', 'win_arch', 'win_loft'], win_plaster: ['win_wide', 'win_pair', 'win_balcony'], win_shutter: ['win_balcony', 'win_plaster', 'win_wide'] };
/** Window rhythm of a front: the same everywhere, a different middle, different edges, or taking turns. role: 'first' | 'mid' | 'top' storeys. */
function rhythm(C, t, role) {
  const p = PARTNER[t]; if (!p) return () => t; const a = p[C.look % 3], b = p[(C.look + 1) % 3], k = Math.floor(C.look / 3) % 5;
  if (role === 'first') return () => (C.look % 2 ? a : t); if (role === 'top') return () => (C.look % 4 === 1 ? b : t);
  return [() => t, (i, n) => (Math.abs(i - (n - 1) / 2) < (n > 5 ? 1.1 : 0.6) ? a : t), (i, n) => (n > 2 && (i === 0 || i === n - 1) ? a : t), (i) => (i % 2 ? a : t), () => (t === 'win_brick' ? t : a)][k];
}
/** Back and side walls: small windows, bare bays, now and then a big one. */
function backRhythm(C, d, brick, mural) {
  const s = C.seed * 7 + d.charCodeAt(0), A = brick ? ['win_brick', 'brick', 'win_brick', 'win_loft', 'win_brick', 'brick'] : ['win_yard', 'win_plaster', 'win_blank', 'win_yard', 'win_pair', 'win_yard'], bare = brick ? 'brick' : 'win_blank';
  return (i, n) => (mural && Math.abs(i - mural.i - 0.5) < 1 ? bare : n === 1 ? A[0] : A[((i >> 1) * 5 + (s % 6)) % 6]);
}
const YARD = (C, d) => (i, n) => (i === (C.seed + d.charCodeAt(0)) % n ? 'door_yard' : (i + C.seed) % 3 === 0 ? 'win_blank' : 'win_yard');

/** Colour and variant per lot, so that neighbours never look alike. */
function plan(w) {
  const lots = w.L.LOTS.filter((l) => l.district === 'low' || l.district === 'mid'), P = new Map();
  for (const l of lots) {
    const r = w.L.rng(l.seed % 99991), near = lots.filter((o) => P.has(o) && o.x0 - l.x1 < 7 && l.x0 - o.x1 < 7 && o.z0 - l.z1 < 7 && l.z0 - o.z1 < 7), pal = l.family === 'brick' ? BRICK : l.family === 'round' ? [0xb9c2c6, 0xc9bda6, 0x9fb4bc] : PLASTER;
    let best = pal[0], bs = -1; for (const c of pal) { const s = Math.min(150, ...near.map((o) => dist(c, P.get(o).paint))) + r() * 45; if (s > bs) { bs = s; best = c; } }
    const used = near.filter((o) => o.family === l.family).map((o) => P.get(o).v); let v = Math.floor(r() * 5); for (let i = 0; i < 5 && used.includes(v); i++) v = (v + 1) % 5;
    P.set(l, { paint: best, v });
  }
  return P;
}

// ---------------------------------------------------------------- one block: walls, ground floor, cornice, roof, solid
function mass(C, r, y0, y1, s = {}) {
  const { G } = C, cor = s.corners || {}, fp = s.path || K.footprint(r, cor), eps = 0.3;
  const kind = (d) => { if (s.kinds && s.kinds[d]) return s.kinds[d]; if (d.length > 1) return 'front'; const on = d === 's' ? r.z1 > -eps : d === 'n' ? r.z0 < -C.D + eps : d === 'w' ? r.x0 < eps : r.x1 > C.W - eps; return on ? C.kind(d) : 'set'; };
  const ks = (d) => ({ front: 1, set: 0.65, alley: 0.65, court: 0.6, party: 0 }[kind(d)]), kp = (d) => ({ front: s.parapet === undefined ? 0.75 : s.parapet, set: 0.5, court: 0.5, alley: 0.28, party: 0.28 }[kind(d)]);
  const yb = y0 === 0 ? SH : y0, t = s.t || 'win_plaster', c = s.c || C.paint, u0 = 1 + Math.floor(C.r() * 60), plainT = s.plain || (isBrick(t) ? 'brick' : 'plaster'), sideC = s.sideC || c;
  const nf = Math.round((y1 - yb) / FH), plain1 = !s.segs && !s.fix && nf >= 4 && PARTNER[t];
  const segs = (s.segs || (plain1 ? [{ y0: yb, y1: yb + FH, t, c, role: 'first' }, { y0: yb + FH, y1: y1 - FH, t, c }, { y0: y1 - FH, y1, t, c, role: 'top' }] : [{ y0: yb, y1, t, c }])).map((g) => ({ ...g, cells: s.fix ? () => g.t : rhythm(C, g.t, g.role) }));
  const backC = isBrick(t) && C.look % 5 < 2 ? BACK[C.look % 4] : sideC, backB = isBrick(t) && backC === sideC && !s.sideT, wallT = backB ? 'brick' : 'plaster', L_ = (d) => (d === 's' || d === 'n' ? r.x1 - r.x0 : r.z1 - r.z0), bays = (d) => Math.max(1, Math.round(L_(d) / 3.2));
  const open = (d) => kind(d) === 'alley' || (kind(d) === 'party' && !C.cover(d));
  const mural = {}; for (const d of 'enw') if (kind(d) === 'alley' && y1 - y0 > 15 && bays(d) >= 4 && (C.look + d.charCodeAt(0)) % 3 === 0) mural[d] = { i: Math.max(1, (bays(d) >> 1) - 1), k: (C.look >> 2) % 2 };
  G.at('base', (b) => {
    if (y0 === 0) K.walls(b, fp, 0, SH, (d) => { const k = kind(d); if (k === 'front' && d.length === 1) return null; if (k === 'front') return { t: s.cornerShop || 'shop_b', c: s.shopC || C.wood, ao0: 0.8, floors: 1, bay: 3 }; return open(d) || d === 'ce' || d === 'cw' ? null : k === 'court' ? { t: plainT, c, ao0: 0.7 } : { t: wallT, c: backC, ao0: 0.7 }; });
    if (y0 === 0) { K.walls(b, fp, 0, FH, (d) => (open(d) || d === 'ce' || d === 'cw' ? { t: 'win_yard', c: d.length > 1 ? c : backB ? BACK[C.look % 4] : backC, ao0: 0.75, floors: 1, bay: 3.2, vary: 1, cells: YARD(C, d) } : null)); K.walls(b, fp, FH, SH, (d) => (open(d) ? { t: wallT, c: backC } : d === 'ce' || d === 'cw' ? { t: plainT, c } : null)); }
    for (const g of segs) K.walls(b, fp, g.y0, g.y1, (d) => { const k = kind(d); if (k === 'party') return null; if (k === 'alley') return null; const last = g === segs[segs.length - 1]; return { t: g.t, c: g.c, cells: g.cells, bay: 3, vary: 1, u0, aoTop: last ? 0.72 : 1, ao0: y0 && g === segs[0] ? 0.8 : undefined }; });
    K.walls(b, fp, yb, y1, (d) => (kind(d) === 'alley' ? { t: backB ? 'win_brick' : 'win_yard', c: backC, bay: 3.2, vary: 1, u0, cells: backRhythm(C, d, backB, mural[d]) } : null));
    for (const d of 'senw') if (kind(d) === 'party') {      // plain where the neighbour stands, windows above it
      const cut = Math.max(yb, Math.min(y1, yb + Math.ceil((C.cover(d) - yb) / FH - 0.05) * FH));
      const F = (q) => q === d;
      if (cut > yb) K.walls(b, fp, yb, cut, (q) => (F(q) ? { t: wallT, c: backC, aoTop: cut === y1 ? 0.8 : undefined } : null));
      if (y1 - cut > 0.5) K.walls(b, fp, cut, y1, (q) => (F(q) ? { t: backB ? 'win_brick' : 'win_yard', c: backC, bay: 3.2, cells: backRhythm(C, d, backB), vary: 1, u0: u0 + 7, ao0: 0.8, aoTop: 0.75 } : null));
    }
  });
  const cut = (d) => { const q = { ...r }, R = (k) => (cor[k] ? cor[k].r || cor[k].ch : 0); if (d === 's') { q.x0 += R('sw'); q.x1 -= R('se'); } if (d === 'n') { q.x0 += R('nw'); q.x1 -= R('ne'); } if (d === 'e') { q.z0 += R('ne'); q.z1 -= R('se'); } if (d === 'w') { q.z0 += R('nw'); q.z1 -= R('sw'); } return q; };
  let first = true;
  for (const d of 'sewn') {
    const k = kind(d); if (!(k === 'front' || (k === 'set' && s.trimSet)) || (s.path && !s.straight)) continue;
    const rects = d === 's' && s.frontRects ? s.frontRects : s.sideRects && s.sideRects[d] ? [s.sideRects[d]] : [cut(d)];
    rects.forEach((q, i) => {
      if (y0 === 0 && k === 'front') { K.storefront(G, q, d, { seed: C.seed + i, wall: s.groundC || C.ground || c, wallT: t, trim: C.trim, soon: C.l.comingSoon && first ? true : false, shops: s.shops, awnings: s.awnings, signs: s.signs === false ? false : C.r() < 0.7, aptEvery: d === 's' ? 2 : 1 }); first = false; }
      if (s.trims !== false) for (const g of segs) K.windowTrims(G, q, d, { y0: g.y0, floors: Math.round((g.y1 - g.y0) / FH), t: g.t, tOf: g.cells, style: g.style || s.style || 'key', c: C.trim, ac: s.ac, boxes: s.boxes, seed: C.seed + d.charCodeAt(0) + i, skip: s.skip });
    });
  }
  for (const q of Object.keys(cor)) if (cor[q].r && s.trims !== false && kind(q) === 'front') arcTrims(C, r, q, cor[q].r, segs);
  if (s.base !== false && y0 === 0) K.stringCourse(G, fp, SH + 0.12, { c: C.trim, k: (d) => (kind(d) === 'front' ? 1 : 0), h: 0.34, out: 0.16 });
  for (const y of s.courses || []) K.stringCourse(G, fp, y, { c: C.trim, k: ks });
  if (s.cornice !== false) K.cornice(G, fp, y1, { style: s.cornice || 'block', c: s.corniceC || C.trim, k: ks });
  if (s.roof !== false) { K.roofEdge(G, r, y1, { ...LID[C.look % LID.length], fp, k: kp, c: s.corniceC || C.trim, info: s.info === false ? false : { lot: C.l.id, kind: s.roofKind || C.l.family } }); }
  for (const d of 'enw') if (kind(d) === 'alley' && !s.path) yardWall(C, r, d, y0, y1, mural[d], bays(d));
  if (s.roof !== false && s.info !== false && !s.path) roofThings(C, r, y1);
  if (s.solids) for (const q of s.solids) G.solid(q.x0, y0, q.z0, q.x1, y1, q.z1); else K.solidPoly(G, fp, y0, y1);
  return { kind, fp, ks, kp };
}
/** What hangs on a wall towards the yard or an alley: rain pipes, ivy, a ladder, a painting, fans, a cloth roof over the door. */
function yardWall(C, r, d, y0, y1, mural, n) {
  const { G } = C, len = d === 'n' ? r.x1 - r.x0 : r.z1 - r.z0, bw = len / n, q = w => C.r() < w, s = C.seed + d.charCodeAt(0); if (len < 4) return;
  if (mural) { const W = bw * 2 - 0.5, h = Math.min(W * 2, y1 - y0 - 6), a = h / 2, u = (mural.i + 1) * bw, y = Math.max(y0, SH) + 0.5; G.face(r, d).at('base', (b) => b.box(u, y - 0.12, 0.05, a + 0.24, h + 0.24, 0.1, { c: 0xf8eed8, no: 'n' }).quad([u - a / 2, y, 0.105], [u + a / 2, y, 0.105], [u + a / 2, y + h, 0.105], [u - a / 2, y + h, 0.105], { t: 'mural', uv: [mural.k / 2, 0, (mural.k + 1) / 2, 1] })); }
  K.pipe(G, r, d, len - 0.35, y1, C.trim); if (y0) return; const door = (s % n + 0.38) * bw; void door;
  if (q(0.4)) K.ivy(G, r, d, mural ? len * 0.12 + 0.8 : (Math.floor(C.r() * n) + 0.98) * bw, 0, Math.min(y1 - 1, 6 + C.r() * 8), 2.2 + C.r() * 1.6, s % 97);
  else if (y1 > 12 && q(0.5)) K.wallLadder(G, r, d, 0.5, Math.max(2.6, y1 - 12), y1 + 0.3);
  if (q(0.6)) K.awning(G, r, d, door - 1, door + 1, 3.12, { c: AWNINGS[s % AWNINGS.length], out: 0.9, drop: 0.45, plain: s % 2 === 0 });
  for (let j = 0, m = mural ? 0 : Math.min(3, C.nf); j < m; j++) if (q(0.45)) K.acBox(G, r, d, (Math.floor(C.r() * n) + 1) * bw - 0.42 * bw + 0.55, SH + j * FH + 0.25);
}
/** Stair house, roof light, sun deck. Never on the start roof. */
function roofThings(C, r, y) {
  const W = r.x1 - r.x0, D = r.z1 - r.z0; if (C.l.id === C.w.L.SPAWN.lot || W < 7.5 || D < 9) return;
  const k = C.look % 4, x = (r.x0 + r.x1) / 2, back = r.z0 + D * 0.3, wide = W > 12.5; if (k !== 3) K.roofHut(C.G, x, back, y, { c: isBrick(C.wallT || '') ? 0xe9dcc0 : C.paint2, roof: C.roofC });
  if (k === 3 || wide) K.skylight(C.G, k === 3 ? x : r.x0 + W * (C.look % 2 ? 0.84 : 0.5), k === 3 ? back : back + (C.look % 2 ? 0 : 4), y, { w: 2.4 });
  if (D > 15 && C.look % 3 === 0) K.roofDeck(C.G, x, back + 5.6 + (wide && !(C.look % 2) ? 1.4 : 0), y, Math.min(5.5, W - 3), 3.6, C.seed);
}
/** Sills and lintels round a curved corner. */
function arcTrims(C, r, q, R, segs) {
  const cx = q[1] === 'e' ? r.x1 - R : r.x0 + R, cz = q[0] === 's' ? r.z1 - R : r.z0 + R, a0 = { se: 0, ne: 1, nw: 2, sw: 3 }[q] * (Math.PI / 2), n = Math.max(1, Math.round((R * Math.PI) / 2 / 3)), bw = (R * Math.PI) / 2 / n;
  for (const g of segs) {
    const W = K.WIN[g.t] || K.WIN.win_plaster, ww = (W[1] - W[0]) * bw, nf = Math.round((g.y1 - g.y0) / FH);
    C.G.at('near', (b) => { for (let j = 0; j < nf; j++) for (let i = 0; i < n; i++) { const a = a0 + ((i + 0.5) / n) * (Math.PI / 2); b.at(cx + Math.sin(a) * (R - 0.08), 0, cz + Math.cos(a) * (R - 0.08), a, () => { b.box(0, g.y0 + (j + W[2]) * FH - 0.2, 0.1, ww + 0.4, 0.18, 0.4, { c: C.trim, t: 'stone', m: 4, no: 'n' }); b.box(0, g.y0 + (j + W[3]) * FH + 0.02, 0.06, ww + 0.4, 0.32, 0.32, { c: C.trim, t: 'stone', m: 4, no: 'n' }); }); } });
  }
}
const full = (C) => ({ x0: 0, x1: C.W, z0: -C.D, z1: 0 });
const nFloors = (a, b) => Math.round((b - a) / FH);
/** Raised, curved or stepped gable standing on the front parapet. */
function shield(C, x0, x1, z, y, h, o = {}) {
  const w = x1 - x0, cx = (x0 + x1) / 2, pts = o.step ? [[-0.5, 0], [0.5, 0], [0.5, 0.45], [0.3, 0.45], [0.3, 1], [-0.3, 1], [-0.3, 0.45], [-0.5, 0.45]] : [[-0.5, 0], [0.5, 0], [0.5, 0.3], [0.34, 0.36], [0.24, 0.72], [0.12, 0.93], [0, 1], [-0.12, 0.93], [-0.24, 0.72], [-0.34, 0.36], [-0.5, 0.3]], th = 0.4, M = { c: o.c || C.paint, t: 'plaster' };
  C.G.at('base', (b) => {
    const P = pts.map(([a, v]) => [cx + a * w, y + v * h]), N = P.length, mid = [cx, y + h * 0.3];
    for (const q of [1, -1]) { const zz = q > 0 ? z : z - th, s = b.vert([mid[0], mid[1], zz], [0, 0, q], mid[0] / 4, mid[1] / 4, M); for (const p of P) b.vert([p[0], p[1], zz], [0, 0, q], p[0] / 4, p[1] / 4, M); for (let i = 0; i < N; i++) { const a = s + 1 + i, e = s + 1 + ((i + 1) % N); if (q > 0) b.tri(s, a, e); else b.tri(s, e, a); } }
    for (let i = 1; i < N; i++) { const a = P[i], e = P[(i + 1) % N]; b.quad([a[0], a[1], z + 0.07], [a[0], a[1], z - th - 0.05], [e[0], e[1], z - th - 0.05], [e[0], e[1], z + 0.07], { c: C.trim, t: 'stone' }); const d = 0.2, l = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1, nx = (-(e[1] - a[1]) / l) * d, ny = ((e[0] - a[0]) / l) * d; b.quad([a[0], a[1], z + 0.06], [e[0], e[1], z + 0.06], [e[0] + nx, e[1] + ny, z + 0.06], [a[0] + nx, a[1] + ny, z + 0.06], { c: C.trim, t: 'stone' }); }
    if (o.icon !== false) { const R = Math.min(0.62, h * 0.24), cy = y + h * 0.5; b.box(cx, cy - R - 0.1, z + 0.02, 2 * R + 0.2, 2 * R + 0.2, 0.12, { c: C.trim, t: 'stone', no: 'n' }); const k = o.icon || 0, u = (k % 4) / 4, v = 0.75 - Math.floor(k / 4) / 4; b.quad([cx - R, cy - R, z + 0.105], [cx + R, cy - R, z + 0.105], [cx + R, cy + R, z + 0.105], [cx - R, cy + R, z + 0.105], { t: 'icons', uv: [u, v, u + 0.25, v + 0.25] }); }
  });
  C.G.solid(x0, y, z - th, x1, y + h * 0.36, z); C.G.solid(cx - w * 0.26, y + h * 0.36, z - th, cx + w * 0.26, y + h * 0.75, z); C.G.solid(cx - w * 0.14, y + h * 0.75, z - th, cx + w * 0.14, y + h, z);
}
function chimney(C, x, z, y, h, o = {}) {
  const s = o.s || 1; C.G.at('base', (b) => { b.box(x, y, z, 0.9 * s, h, 0.9 * s, { c: 0xa9533f, t: 'brick', no: 'tb', ao0: 0.75 }); b.box(x, y + h, z, 1.15 * s, 0.22, 1.15 * s, { c: C.trim, t: 'stone' }); });
  C.G.at('near', (b) => { for (const q of [-0.2, 0.2]) b.cyl(x + q * s, y + h + 0.2, z, 0.15, 0.12, 0.4, { c: 0xc4713f, seg: 6 }); }); C.G.solid(x - 0.5 * s, y, z - 0.5 * s, x + 0.5 * s, y + h + 0.22, z + 0.5 * s);
}
const vinesOn = (C, r, y, p = 0.4) => { if (C.r() > p) return; const W = r.x1 - r.x0, n = 1 + Math.floor(C.r() * 2), e = C.r() < 0.5; for (let i = 0; i < n; i++) K.vines(C.G, r, 's', [e ? 0.9 + i * 1.5 : W - 0.9 - i * 1.5], y + 0.1, { z: 0.6, s: 0.75 + C.r() * 0.4 }); };

// ---------------------------------------------------------------- families
function brick(C) {
  const { G, W, D, h, v, l } = C, r = full(C), tall = C.nf >= 5, t = 'win_brick', top = h - FH, st = C.r() < 0.5 ? 'key' : 'flat';
  if (v === 3 && tall && D > 20) {                 // setback: terrace over the street
    const y = h - 2 * FH; mass(C, r, 0, y, { t, style: 'key', ac: 0.2, courses: [y - FH], info: false, parapet: 0.8 }); mass(C, { ...r, z1: -4.5 }, y, h, { t, trimSet: true, cornice: 'simple', style: 'flat' });
    G.roof(0.5, W - 0.5, -4.4, -0.5, y, { lot: l.id, kind: 'terrace' }); K.fireEscape(G, r, 's', Math.min(W - 3, W * 0.7), { n: nFloors(SH, y), flip: C.r() < 0.5 });
  } else if (v === 1) {                            // arched top floor, iron balconies, stone corners
    mass(C, r, 0, h, { segs: [{ y0: SH, y1: top, t, c: C.paint }, { y0: top, y1: h, t: 'win_arch', c: C.paint, style: 'arch' }], t, ac: 0.12, courses: [top, SH + FH], cornice: 'big' });
    const n = Math.max(1, Math.round(W / 3)), bw = W / n; for (let j = 1; j < C.nf; j += 1) if (j % 2 || j === C.nf - 1) { const i = n > 3 ? [1, n - 2] : [n >> 1]; for (const q of i) K.balcony(G, r, 's', (q + 0.5) * bw, SH + j * FH + 0.05, { w: bw * 0.95, flowers: C.r() < 0.6, seed: C.seed + j, c: C.trim }); }
    quoinsOn(C, r, h - 1.3);
  } else if (v === 2 && W > 11) {                  // projecting bay windows
    const n = Math.round(W / 3), bw = W / n, a = [0.5, n - 0.5].map((q) => q * bw); mass(C, r, 0, h, { t, style: st, ac: 0.2, cornice: 'block', skip: (i) => i === 0 || i === n - 1 });
    for (const u of a) K.bayWindow(G, r, 's', Math.max(1.7, Math.min(W - 1.7, u)), SH + FH * 0 + 0.7, top, { t, c: C.paint, trim: C.trim, w: 3.1, u0: 3 });
  } else if (v === 4) {                            // stone lower storey, stepped parapet
    mass(C, r, 0, h, { segs: [{ y0: SH, y1: SH + FH, t: 'win_stone', c: C.trim, style: 'thin' }, { y0: SH + FH, y1: h, t, c: C.paint, style: 'hood' }], t, courses: [SH + FH, top], cornice: 'block' });
    shield(C, W / 2 - 3, W / 2 + 3, -0.02, h + 0.2, 1.9, { step: true, icon: Math.floor(C.r() * 8) }); quoinsOn(C, r, h - 1, SH + FH);
  } else {                                         // tenement with the fire escape
    mass(C, r, 0, h, { t, style: 'key', ac: 0.22, courses: [top], cornice: v ? 'big' : 'block' }); K.fireEscape(G, r, 's', W > 13 ? W * (C.r() < 0.5 ? 0.32 : 0.68) : W / 2, { n: C.nf, flip: C.r() < 0.5, w: Math.min(5, W - 4) });
  }
  if (C.kind('e') === 'front' || C.kind('w') === 'front') { const d = C.kind('e') === 'front' ? 'e' : 'w'; if (C.D > 20 && tall) K.fireEscape(G, r, d, C.D * 0.55, { n: C.nf - 1 }); }
  if (C.r() < 0.6 && l.id !== C.w.L.SPAWN.lot) chimney(C, W * 0.2, -D * 0.8, h, 2.2); vinesOn(C, r, h);
}
function quoinsOn(C, r, y, y0 = SH + 0.4) { for (const [q, d] of [['se', 'e'], ['sw', 'w']]) if (C.kind(d) !== 'party' || C.nh(d) < y - 6) K.quoins(C.G, r, q, C.kind(d) === 'party' ? Math.max(y0, C.nh(d)) : y0, y, { c: C.trim }); }
function plaster(C) {
  const { G, W, D, h, v, l } = C, r = full(C), low = l.district === 'low', t = 'win_plaster', top = h - FH, c2 = PLASTER[(PLASTER.indexOf(C.paint) + 3) % PLASTER.length];
  if (low && (v === 0 || v === 4)) {               // beach-town front with a curved gable
    mass(C, r, 0, h, { t: v ? 'win_shutter' : t, style: 'thin', boxes: 0.45, cornice: 'simple' }); shield(C, 0.4, W - 0.4, -0.02, h + 0.1, 2.6, { icon: [0, 1, 6, 7, 3][Math.floor(C.r() * 5)] });
  } else if (v === 3 && C.nf >= 3) {               // set-back top floor behind an open terrace
    mass(C, r, 0, top, { t, style: low ? 'thin' : 'key', boxes: 0.2, ac: 0.12, info: false, cornice: 'simple', parapet: 0.25 }); mass(C, { ...r, z1: -4.2 }, top, h, { t: 'win_balcony', c: c2, trims: false, cornice: 'simple' });
    G.roof(0.5, W - 0.5, -4.1, -0.5, top, { lot: l.id, kind: 'terrace' }); G.at('near', (b) => K.railing(b, [[0.2, -4.1], [0.2, -0.15], [W - 0.2, -0.15], [W - 0.2, -4.1]], top + 0.24, 0.8, { gap: 0.5 })); G.solid(0, top, -0.3, W, top + 1.05, 0);
    if (!low) quoinsOn(C, r, top - 1);
  } else if (v === 2) {                            // balcony house
    mass(C, r, 0, h, { fix: true, t: 'win_balcony', trims: false, cornice: low ? 'simple' : 'block', courses: [top] });
    const n = Math.max(1, Math.round(W / 3)), bw = W / n; for (let j = 0; j < C.nf; j++) for (let i = j % 2; i < n; i += 2) K.balcony(G, r, 's', (i + 0.5) * bw, SH + j * FH + 0.12, { w: bw * 0.92, style: (C.seed >> 3) % 2 ? 'plain' : 'iron', wall: c2, c: C.trim, flowers: C.r() < 0.35, seed: C.seed + i * 5 + j });
  } else if (v === 0 && C.nf >= 5) {               // two colours and a fire escape (the street in the reference)
    const y = SH + Math.ceil(C.nf * 0.6) * FH; mass(C, r, 0, h, { t, segs: [{ y0: SH, y1: y, t, c: C.paint }, { y0: y, y1: h, t, c: c2 }], sideC: c2, ac: 0.3, courses: [y] }); K.fireEscape(G, r, 's', W * 0.66, { n: C.nf, w: Math.min(4.8, W - 5) }); quoinsOn(C, r, h - 1);
  } else if (v === 4) {                            // middle bay window under a small gable
    mass(C, r, 0, h, { t, style: 'hood', boxes: 0.25, courses: [top] }); const n = Math.round(W / 3); K.bayWindow(G, r, 's', n % 2 ? W / 2 : (n / 2 - 0.5) * (W / n), SH + FH, top, { t: 'win_balcony', c: C.paint, trim: C.trim, w: 3.6, out: 1.2 }); shield(C, W / 2 - 2.6, W / 2 + 2.6, -0.02, h + 0.2, 1.9, { step: true, icon: 13 });
  } else {                                         // painted house with stone corners
    mass(C, r, 0, h, { t, style: low ? 'hood' : 'key', ac: low ? 0.08 : 0.3, boxes: low ? 0.35 : 0.1, courses: low ? [] : [SH + FH] }); quoinsOn(C, r, h - 1);
    if (!low) K.fireEscape(G, r, 's', W * 0.35, { n: C.nf, w: Math.min(4.8, W - 5), flip: true });
  }
  if (C.r() < 0.5) chimney(C, W * 0.75, -D * 0.7, h, 1.9); vinesOn(C, r, h, low ? 0.2 : 0.45);
}
function corner(C) {
  const { G, W, D, h, v, l } = C, r = full(C), e = C.kind('e') === 'front', w_ = C.kind('w') === 'front', two = !e && !w_, q = e ? 'se' : 'sw', low = l.district === 'low';
  const R = two ? 2.6 : Math.min(4.6, W * 0.34), o = v === 1 && !two ? { ch: 3.2 } : { r: R, seg: two ? 4 : 6 }, corners = two ? { sw: o, se: o } : { [q]: o }, aw = AWNINGS[Math.floor(C.r() * AWNINGS.length)], t = v === 2 && !low ? 'win_brick' : 'win_plaster', top = h - FH;
  const m = mass(C, r, 0, h, { corners, t, c: t === 'win_brick' ? BRICK[C.seed % BRICK.length] : C.paint, awnings: false, cornerShop: o.ch ? 'shop_door' : 'shop_b', style: v % 2 ? 'flat' : 'key', boxes: 0.18, courses: C.nf > 2 ? [top, SH + FH] : [], cornice: low ? 'simple' : 'block', parapet: 0.85, base: true });
  K.awningPath(G, m.fp, 3.4, { c: aw, k: (d) => (d.length > 1 || C.kind(d) === 'front' ? 1 : 0), plain: v === 3 });
  if (v === 3 || v === 0 || low) {                 // little cloth awnings over the windows
    const n = Math.max(1, Math.round((W - (two ? 2 * R : R)) / 3)), a = two || !e ? R : 0, bw = (W - (two ? 2 * R : R)) / n; for (let j = 0; j < Math.min(C.nf, 4); j += 2) for (let i = 0; i < n; i++) K.awning(G, r, 's', a + (i + 0.5) * bw - 0.85, a + (i + 0.5) * bw + 0.85, SH + (j + 0.86) * FH, { c: aw, out: 0.75, drop: 0.5, plain: true });
  }
  if (!two && !o.ch && v !== 3) {                  // turret on the street corner
    const cx = e ? W - R : R, cz = -R, H = FH, rc = ROOFS[C.seed % 5];
    G.at('base', (b) => { b.lathe(cx, h, cz, [[R - 0.05, 0], [R - 0.05, H]], { t: 'win_arch', c: t === 'win_brick' ? BRICK[C.seed % BRICK.length] : C.paint, seg: 12, bays: Math.round(R * 2), floors: 1, vary: 1 }); b.lathe(cx, h + H, cz, [[R, -0.35], [R + 0.4, -0.05], [R + 0.4, 0.15]], { t: 'stone', c: C.trim, seg: 12, flat: true }); b.lathe(cx, h + H, cz, [[R + 0.42, 0.14], [R * 0.45, 1.9], [0.12, 4]], { t: 'rooftile', c: rc, seg: 12 }); b.blob(cx, h + H + 4.1, cz, 0.28, 0.34, 0.28, { c: 0xe0b04a, seg: 6, rings: 4 }); });
    const k = R * 0.72; G.solid(cx - R, h, cz - k * 0.6, cx + R, h + H, cz + k * 0.6); G.solid(cx - k * 0.6, h, cz - R, cx + k * 0.6, h + H, cz + R); G.solid(cx - k, h, cz - k, cx + k, h + H, cz + k); G.solid(cx - k, h + H, cz - k, cx + k, h + H + 1.2, cz + k); G.solid(cx - k * 0.5, h + H + 1.2, cz - k * 0.5, cx + k * 0.5, h + H + 2.8, cz + k * 0.5);
    const a = G.w.roofs.pop(); void a; const x0 = e ? 0.5 : 2 * R + 0.6, x1 = e ? W - 2 * R - 0.6 : W - 0.5; if (x1 - x0 > 3) G.roof(x0, x1, -2 * R - 0.6, -0.5, h, { lot: l.id, kind: 'corner' }); G.roof(0.5, W - 0.5, -D + 0.5, -2 * R - 0.7, h, { lot: l.id, kind: 'corner' });
  } else if (two && low) shield(C, R + 0.3, W - R - 0.3, -0.02, h + 0.2, 2.1, { icon: [2, 3, 1, 7][C.seed % 4] });
  vinesOn(C, r, h, 0.35);
}
function courtyard(C) {
  const { G, W, D, h, l, v } = C, U = W > 14.5, d = D > 20 ? 9.5 : 6, r = full(C), t = v === 1 || v === 3 ? 'win_brick' : 'win_plaster', c = t === 'win_brick' ? BRICK[C.seed % BRICK.length] : C.paint; let gap = U ? Math.min(6.5, W * 0.36) : Math.min(5.4, W * 0.4), a, e, path, solids, fr;
  const left = C.kind('w') !== 'party' && C.kind('e') === 'party', P = (x, z, side) => ({ x, z, side });
  if (U) { a = (W - gap) / 2; e = a + gap; path = [P(W, 0, 'e'), P(W, -D, 'n'), P(0, -D, 'w'), P(0, 0, 's'), P(a, 0, 'ce'), P(a, -d, 'cs'), P(e, -d, 'cw'), P(e, 0, 's')]; solids = [{ x0: 0, x1: W, z0: -D, z1: -d }, { x0: 0, x1: a, z0: -d, z1: 0 }, { x0: e, x1: W, z0: -d, z1: 0 }]; fr = solids.slice(1); }
  else if (left) { a = 0; e = gap; path = [P(W, 0, 'e'), P(W, -D, 'n'), P(0, -D, 'w'), P(0, -d, 'cs'), P(e, -d, 'cw'), P(e, 0, 's')]; solids = [{ x0: 0, x1: W, z0: -D, z1: -d }, { x0: e, x1: W, z0: -d, z1: 0 }]; fr = [solids[1]]; }
  else { a = W - gap; e = W; path = [P(W, -d, 'e'), P(W, -D, 'n'), P(0, -D, 'w'), P(0, 0, 's'), P(a, 0, 'ce'), P(a, -d, 'cs')]; solids = [{ x0: 0, x1: W, z0: -D, z1: -d }, { x0: 0, x1: a, z0: -d, z1: 0 }]; fr = [solids[1]]; }
  const K2 = { ce: 'court', cs: 'court', cw: 'court' }, style = ['key', 'flat', 'hood', 'key', 'thin'][v], gx = (a + e) / 2, n = Math.max(1, Math.round(gap / 3)), bw = gap / n;
  mass(C, r, 0, h, { path, straight: true, kinds: K2, frontRects: fr, sideRects: U ? null : { [left ? 'w' : 'e']: solids[0] },      // the garden corner has no wall on that side
    t, c, style, boxes: 0.25, ac: 0.12, solids, info: false, courses: [h - FH], cornice: v === 2 ? 'big' : 'block', shops: undefined });
  G.roof(0.5, W - 0.5, -D + 0.5, -d - 0.6, h, { lot: l.id, kind: 'courtyard' }); for (const q of fr) G.roof(q.x0 + 0.5, q.x1 - 0.5, -d, -0.5, h, { lot: l.id, kind: 'wing' });
  const back = { x0: a, x1: e, z0: -D, z1: -d };
  K.windowTrims(G, back, 's', { y0: SH, floors: C.nf, t, style, c: C.trim, boxes: 0.4, seed: C.seed, bays: n });
  G.at('base', (b) => { b.quad([gx - 1.5, 0, -d + 0.03], [gx + 1.5, 0, -d + 0.03], [gx + 1.5, SH, -d + 0.03], [gx - 1.5, SH, -d + 0.03], { t: 'door_apt', c, uv: [0, 0, 1, 1], ao0: 0.8 }); b.box(gx, 0.02, -d / 2, gap - 0.1, 0.12, d - 0.1, { t: 'grass', no: 'b' }); b.box(gx, 0.04, -d / 2, 1.8, 0.16, d - 0.2, { t: 'cobble', no: 'b' }); });
  K.entrance(G, back, 's', gap / 2, { c: C.trim });
  for (let j = 1; j < C.nf; j += 2) K.balcony(G, back, 's', (Math.floor(n / 2) + 0.5) * bw, SH + j * FH + 0.05, { w: 2.5, flowers: true, seed: C.seed + j, c: C.trim });
  for (const s of [-1, 1]) { const x = s < 0 ? a : e, x1 = gx + s * 1.1; G.at('near', (b) => { b.box((x + x1) / 2, 0, -0.25, Math.abs(x - x1), 0.75, 0.35, { c, t: t === 'win_brick' ? 'brick' : 'plaster', no: 'b', ao0: 0.75 }); b.box((x + x1) / 2, 0.75, -0.25, Math.abs(x - x1) + 0.1, 0.12, 0.5, { c: C.trim, t: 'stone', no: 'b' }); b.box(x1, 0, -0.25, 0.5, 1.5, 0.5, { c: C.trim, t: 'stone', no: 'b', ao0: 0.75 }); b.blob(x1, 1.72, -0.25, 0.3, 0.3, 0.3, { c: C.trim, seg: 8, rings: 5 }); b.box((x + x1) / 2, 0.1, -1.0, Math.abs(x - x1) - 0.1, 0.9, 0.8, { c: 0x5d9e4c, t: 'leaf', m: 1.5, bevel: 0.2, no: 'b', ao0: 0.7 }); }); G.solid(Math.min(x, x1), 0, -0.45, Math.max(x, x1), 0.87, -0.05); }
  G.put('tree_small', gx - 1.7, 0.12, -d * 0.55, 0, 0.9); G.put('bush_flower', gx + 1.9, 0.12, -d * 0.7); G.put('bench', gx + 1.8, 0.14, -d * 0.4, -Math.PI / 2);
  if (C.r() < 0.6) chimney(C, W * 0.3, -D * 0.85, h, 2);
}
function round(C) {
  const { G, W, D, h, l, v } = C, r = full(C), e = C.kind('e') === 'front', w_ = C.kind('w') === 'front', bow = !e && !w_, pent = C.nf > 5 && v % 2 === 0, yT = pent ? h - FH : h, glass = v === 4 ? 'win_glass' : 'win_office', side = [0xe3a49a, 0xf2dfb4, 0xf4ebd9, 0x8dc0dc, 0xa9c39a][v]; let path, bz = 0;
  if (bow) { const s = Math.min(3.2, W * 0.22), R = (W * W) / 8 / s + s / 2, A = Math.asin(W / 2 / R), N = 8; path = [{ x: W, z: -s, side: 'e' }, { x: W, z: -D, side: 'n' }, { x: 0, z: -D, side: 'w' }]; for (let i = 0; i < N; i++) { const a = -A + (2 * A * i) / N; path.push({ x: W / 2 + R * Math.sin(a), z: R * Math.cos(a) - R, side: 'ss', curve: true }); } bz = s; }
  else { const R = Math.min(7.5, W * 0.6); path = K.footprint(r, { [e ? 'se' : 'sw']: { r: R, seg: 8 } }); bz = R; }
  const glz = (d) => d.length > 1 || C.kind(d) === 'front', aw = AWNINGS[C.seed % 4], M = { c: 0xaab4b8, t: 'metal' };
  G.at('base', (b) => {
    K.walls(b, path, 0, SH, (d) => (glz(d) ? { t: 'shop_b', c: 0x8d989e, ao0: 0.8, floors: 1 } : C.cover(d) ? { t: 'plaster', c: side, ao0: 0.7 } : null));
    K.walls(b, path, 0, FH, (d) => (!glz(d) && !C.cover(d) ? { t: 'win_yard', c: side, vary: 1, ao0: 0.75, floors: 1, bay: 3.2, cells: YARD(C, d) } : null)); K.walls(b, path, FH, SH, (d) => (!glz(d) && !C.cover(d) ? { t: 'plaster', c: side } : null));
    K.walls(b, path, SH, yT, (d) => (glz(d) ? { t: glass, c: C.paint, vary: 1, u0: 5, aoTop: 0.8 } : C.kind(d) === 'party' && C.cover(d) > yT - 1 ? { t: 'plaster', c: side, aoTop: 0.8 } : { t: 'win_yard', c: side, vary: 1, bay: 3.2, aoTop: 0.8, cells: backRhythm(C, d, false) }));
    K.band(b, path, yT, [[0.02, -0.7], [0.3, -0.55], [0.3, 0.2], [0.02, 0.3]], { ...M, c: 0xc3cacb, k: (d) => (glz(d) ? 1 : 0) }); K.band(b, path, SH, [[0.02, -0.5], [0.28, -0.5], [0.28, 0.3], [0.02, 0.36]], { ...M, c: 0xc3cacb, k: (d) => (glz(d) ? 1 : 0) });
  });
  G.at('near', (b) => { for (let y = SH + FH; y < yT - 1; y += FH) K.band(b, path, y, [[0.02, -0.3], [0.2, -0.3], [0.2, 0.28], [0.02, 0.28]], { ...M, k: (d) => (glz(d) ? 1 : 0) }); });
  K.awningPath(G, path, 3.5, { c: aw, k: (d) => (glz(d) ? 1 : 0), out: 1.15 });
  K.parapet(G, r, yT, { fp: path, c: 0xc3cacb, k: (d) => (glz(d) ? 0.35 : 0.28) });
  G.at('base', (b) => b.poly(path.map((p) => [p.x, p.z]), yT, { t: 'rooftar', c: LID[C.look % 3].lidC })); K.solidPoly(G, path, 0, yT);
  const ring = path.filter((p, i) => glz(p.side) || (i && glz(path[i - 1].side))).map((p) => [Math.max(0.15, Math.min(W - 0.15, p.x)), Math.min(-0.15, Math.max(-D + 0.2, p.z - 0.15))]); if (bow || w_) ring.push([bow ? W - 0.15 : W - 0.15, bow ? -bz : -0.15]);
  if (bow) G.at('near', (b) => K.railing(b, ring, yT + 0.34, 0.75, { gap: 0.7, c: 0x7f8c99 }));
  if (pent) { const q = { x0: 0, x1: W, z0: -D, z1: -bz - 2.6 }; mass(C, q, yT, h, { t: 'win_stone', c: side, trims: false, cornice: 'simple', roofKind: 'round' }); G.roof(1, W - 1, -bz - 2.4, -bz * 0.6, yT, { lot: l.id, kind: 'terrace' }); }
  else G.roof(0.6, W - 0.6, -D + 0.6, -bz, yT, { lot: l.id, kind: 'round' });
  const n = Math.max(1, Math.round(D / 3)); void n;
  if (l.comingSoon) K.comingSoon(G, { x0: 0, x1: W, z0: -D, z1: 0 }, 's', W / 2, 3.6, {});
  else K.vsign(G, r, bow ? 's' : e ? 's' : 's', bow ? W / 2 : e ? 1 : W - 1, 4.9, { k: C.seed % 4, h: 3.4 });
}
// ---------------------------------------------------------------- beach-town houses with tiled roofs
/** Tiled roof over rect r. hip = four slopes, ax = direction of the ridge ('x' along the street, 'z' deep). */
function tiledRoof(C, r, y, rise, ax, o = {}) {
  const { G } = C, cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, LX = ax === 'x' ? r.x1 - r.x0 : r.z1 - r.z0, H = (ax === 'x' ? r.z1 - r.z0 : r.x1 - r.x0) / 2, ov = 0.4, sl = rise / H, c = C.roofC, T = { c, t: 'rooftile' }, ye = y - ov * sl, A = LX / 2 + ov, B = H + ov, RX = o.hip ? Math.max(0.01, LX / 2 - H * 0.9) : A, yr = y + rise, th = 0.22;
  G.at('base', (b) => b.at(cx, 0, cz, ax === 'x' ? 0 : Math.PI / 2, () => {
    b.quad([-A, ye, B], [A, ye, B], [RX, yr, 0], [-RX, yr, 0], T); b.quad([A, ye, -B], [-A, ye, -B], [-RX, yr, 0], [RX, yr, 0], T);
    for (const s of [1, -1]) {
      b.quad([-A * s, ye - th, B * s], [A * s, ye - th, B * s], [A * s, ye, B * s], [-A * s, ye, B * s], { c: 0xf0e6d2, t: 'wood' }); b.quad([A * s, ye - th, B * s], [-A * s, ye - th, B * s], [-A * s, ye - th + 0.02, (H - 0.1) * s], [A * s, ye - th + 0.02, (H - 0.1) * s], { c: 0xd8cbb0, ao: 0.55 });
      if (o.hip) { const i = b.vert([A * s, ye, B * s], [0.6 * s, 0.8, 0], 0, 0, T); b.vert([A * s, ye, -B * s], [0.6 * s, 0.8, 0], B, 0, T); b.vert([RX * s, yr, 0], [0.6 * s, 0.8, 0], B / 2, 3, T); b.tri(i, i + 1, i + 2); b.quad([A * s, ye - th, B * s], [A * s, ye - th, -B * s], [A * s, ye, -B * s], [A * s, ye, B * s], { c: 0xf0e6d2, t: 'wood' }); }
      else {
        const X = (LX / 2) * s, W = { c: o.wall || C.paint, t: 'plaster' }, i = b.vert([X, y, H * s], [s, 0, 0], 0, 0, W); b.vert([X, y, -H * s], [s, 0, 0], H / 2, 0, W); b.vert([X, yr - 0.05, 0], [s, 0, 0], H / 4, rise / 4, W); b.tri(i, i + 1, i + 2);
        for (const q of [1, -1]) { const a = [A * s, ye, B * q], e = [A * s, yr, 0], d = [A * s, yr - th * 1.4, 0], f = [A * s, ye - th, B * q]; if (q * s > 0) b.quad(f, d, e, a, { c: 0xf0e6d2, t: 'wood' }); else b.quad(d, f, a, e, { c: 0xf0e6d2, t: 'wood' }); const X1 = (LX / 2 - 0.05) * s; const g = [X1, yr - th * 1.4, 0], j = [X1, ye - th, B * q]; if (q * s > 0) b.quad(d, f, j, g, { ao: 0.55, c: 0xd8cbb0 }); else b.quad(f, d, g, j, { ao: 0.55, c: 0xd8cbb0 }); }
        if (rise > 2.5) { const k = Math.min(1.1, rise * 0.22), y0 = y + rise * 0.22; b.at(X, 0, 0, (s * Math.PI) / 2, () => { b.box(0, y0 - 0.16, 0.05, 2 * k + 0.4, 2 * k + 0.32, 0.12, { c: C.trim, t: 'stone', no: 'n' }); b.quad([-k, y0, 0.13], [k, y0, 0.13], [k, y0 + 2 * k, 0.13], [-k, y0 + 2 * k, 0.13], { t: 'win_plaster', uv: [0.32, 0.27, 0.68, 0.78], c: C.trim }); }); }
      }
    }
    b.tube([[-RX, yr + 0.02, 0], [RX, yr + 0.02, 0]], 0.17, { c, seg: 5, ao: 0.92 });
  }));
  const n = 4; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, hb = H * (1 - t) + 0.1, la = o.hip ? LX / 2 - (LX / 2 - RX) * t : LX / 2, a = ax === 'x' ? [la, hb] : [hb, la]; G.solid(cx - a[0], y + (rise * i) / n, cz - a[1], cx + a[0], y + (rise * (i + 1)) / n, cz + a[1]); }
}
function cottage(C) {
  const { G, W, D, h, v, l } = C, shop = l.comingSoon || v === 1 || v === 3 || l.fronts.length > 1, g = shop ? 0 : 3.6, steep = h > 17 && D > 20, rise = steep ? 2 * FH : FH, eave = h - rise, dep = Math.min(D - g, D > 20 ? 15 : D - g), inset = (d) => (C.kind(d) === 'party' ? 0.5 : d === 'e' || d === 'w' ? 0.02 : 0);
  const r = { x0: inset('w'), x1: W - inset('e'), z1: -g, z0: -g - dep }, t = v === 2 ? 'win_plaster' : 'win_shutter', hip = v === 2 || v === 4, ax = v === 0 || v === 3 ? 'z' : 'x', kinds = {}; for (const d of 'ew') if (C.kind(d) === 'party') kinds[d] = 'set'; if (g) kinds.s = 'set';
  mass(C, r, 0, eave, { t, style: 'thin', boxes: 0.5, kinds, trimSet: true, cornice: false, roof: false, base: shop });
  if (g) G.at('base', (b) => { const n = Math.max(1, Math.round((r.x1 - r.x0) / 3)), bw = (r.x1 - r.x0) / n, k = n >> 1; for (let i = 0; i < n; i++) b.quad([r.x0 + i * bw, 0, r.z1 + 0.03], [r.x0 + (i + 1) * bw, 0, r.z1 + 0.03], [r.x0 + (i + 1) * bw, 3.3, r.z1 + 0.03], [r.x0 + i * bw, 3.3, r.z1 + 0.03], { t: i === k ? (C.look % 2 ? 'door_apt' : 'door_apt_b') : t, c: C.paint, uv: [0, 0, 1, 1], ao0: 0.8 }); b.box((r.x0 + r.x1) / 2, SH - 0.2, r.z1 + 0.08, r.x1 - r.x0, 0.24, 0.2, { c: C.trim, t: 'stone', no: 'n' }); });
  tiledRoof(C, r, eave, rise, ax, { hip });
  chimney(C, r.x0 + (r.x1 - r.x0) * 0.24, r.z0 + 3.2, eave + rise * 0.2, rise * 0.8 + 0.9);
  if (ax === 'x' && !hip) for (const s of W > 12.5 ? [-1, 1] : [0]) {       // dormers
    const x = (r.x0 + r.x1) / 2 + s * W * 0.22, H = (r.z1 - r.z0) / 2, sl = rise / H, zf = r.z1 - 1.2, y0 = eave + 1.2 * sl, dh = 1.9, len = Math.min(H - 1.4, dh / sl + 0.9); G.at('base', (b) => { b.box(x, y0 - 0.1, zf - len / 2, 2, dh, len, { c: C.paint, t: 'plaster', no: 'tb' }); b.quad([x - 0.7, y0 + 0.2, zf + 0.04], [x + 0.7, y0 + 0.2, zf + 0.04], [x + 0.7, y0 + 1.6, zf + 0.04], [x - 0.7, y0 + 1.6, zf + 0.04], { t: 'win_plaster', uv: [0.3, 0.25, 0.7, 0.78], c: C.trim }); const T = { c: C.roofC, t: 'rooftile' }, a = y0 + dh - 0.25, e = y0 + dh + 0.75, z0 = zf + 0.3, z1 = zf - len; b.quad([x + 1.3, a, z0], [x + 1.3, a, z1], [x, e, z1], [x, e, z0], T); b.quad([x - 1.3, a, z1], [x - 1.3, a, z0], [x, e, z0], [x, e, z1], T); const i = b.vert([x - 1.1, a + 0.1, zf + 0.05], [0, 0, 1], 0, 0, { c: 0xf0e6d2 }); b.vert([x + 1.1, a + 0.1, zf + 0.05], [0, 0, 1], 0, 0, { c: 0xf0e6d2 }); b.vert([x, e - 0.05, zf + 0.05], [0, 0, 1], 0, 0, { c: 0xf0e6d2 }); b.tri(i, i + 1, i + 2); });
    G.solid(x - 1, y0, zf - len, x + 1, y0 + dh, zf);
  }
  const zb = r.z0; if (zb > -D + 4) {              // lower flat wing behind, with a roof terrace
    const yb = Math.max(SH + FH, eave - FH); const q = { x0: 0, x1: W, z0: -D, z1: zb }; mass(C, q, 0, yb, { t: 'win_plaster', c: C.paint2, cornice: 'simple', trims: false, roofKind: 'terrace', kinds: { s: 'alley' } });
  }
  if (g) {                                         // front garden and porch
    const cx = r.x0 + (Math.floor(Math.round((r.x1 - r.x0) / 3) / 2) + 0.5) * ((r.x1 - r.x0) / Math.max(1, Math.round((r.x1 - r.x0) / 3)));
    G.at('base', (b) => { b.box(W / 2, 0.02, -g / 2, W, 0.14, g, { t: 'grass', no: 'b' }); b.box(cx, 0.05, -g / 2, 1.8, 0.16, g, { t: 'cobble', no: 'b' }); b.quad([cx - 2.2, 2.75, -g + 2.1], [cx + 2.2, 2.75, -g + 2.1], [cx + 2.2, 3.6, -g + 0.05], [cx - 2.2, 3.6, -g + 0.05], { c: C.roofC, t: 'rooftile' }); b.box(cx, 2.58, -g + 2.05, 4.4, 0.18, 0.14, { c: 0xf0e6d2, t: 'wood' }); });
    G.at('near', (b) => {
      b.box(cx, 0.1, -g + 1.05, 4.2, 0.3, 2.1, { c: 0x9a6a3f, t: 'wood', no: 'nb' }); b.box(cx, 0.1, -g + 2.35, 2, 0.16, 0.5, { c: STONE, t: 'stone', no: 'nb' }); for (const s of [-1, 1]) { b.box(cx + s * 1.95, 0.4, -g + 1.95, 0.22, 2.2, 0.22, { c: 0xf0e6d2, t: 'wood', no: 'tb' }); for (const y of [0.75, 1.15]) b.box(cx + s * 1.95, y, -g + 1, 0.1, 0.12, 1.8, { c: 0xf0e6d2, no: 'ns' }); const t0 = s < 0 ? 0.15 : cx + 1.1, t1 = s < 0 ? cx - 1.1 : W - 0.15, n = Math.max(2, Math.round((t1 - t0) / 0.5)); for (let i = 0; i <= n; i++) b.box(t0 + ((t1 - t0) * i) / n, 0.1, -0.2, 0.17, 0.95, 0.08, { c: 0xf0e6d2, t: 'wood', no: 'b' }); for (const y of [0.35, 0.75]) b.box((t0 + t1) / 2, y, -0.27, t1 - t0, 0.1, 0.06, { c: 0xe4d8c0, no: 'b' }); b.blob((t0 + t1) / 2, 0.15, -g + 0.75, Math.max(0.6, (t1 - t0) / 2 - 1.3), 0.75, 0.6, { c: 0x5d9e4c, t: 'leaf', m: 1.4, seg: 8, rings: 3, half: true, ao0: 0.65 }); }
      b.quad([cx + 2.2, 2.72, -g + 2.1], [cx - 2.2, 2.72, -g + 2.1], [cx - 2.2, 3.55, -g + 0.05], [cx + 2.2, 3.55, -g + 0.05], { c: 0xd8cbb0, t: 'wood', ao: 0.6 });
    });
    G.solid(cx - 2.1, 0, -g, cx + 2.1, 0.4, -g + 2.1); G.solid(cx - 2.2, 2.6, -g, cx + 2.2, 3.0, -g + 2.1); G.solid(0.1, 0, -0.32, cx - 1, 1.05, -0.14); G.solid(cx + 1, 0, -0.32, W - 0.1, 1.05, -0.14);
    G.put('bush_flower', W - 1.5, 0.15, -1.4); if (C.r() < 0.6) G.put('palm_small', 1.4, 0.15, -1.6);
  }
}
const FAM = { brick, plaster, corner, courtyard, round, cottage };
export function build(w) {
  const P = plan(w); let done = 0;
  for (const [l, p] of P) {
    const G = K.lotFrame(w, l), r = w.L.rng((l.seed % 99991) + 5), nb = (d) => { const s = G.side(d); return w.L.LOTS.filter((o) => o !== l && Math.abs(s === 'e' ? o.x0 - l.x1 : s === 'w' ? o.x1 - l.x0 : s === 's' ? o.z0 - l.z1 : o.z1 - l.z0) < 0.6 && (s === 'e' || s === 'w' ? Math.min(o.z1, l.z1) - Math.max(o.z0, l.z0) > 2 : Math.min(o.x1, l.x1) - Math.max(o.x0, l.x0) > 2)); };
    const kinds = {}, nh = {}, cover = {}; for (const d of 'senw') { kinds[d] = K.kindOf(l, G.side(d)); const o = nb(d), X = 'ns'.includes(G.side(d)), a = X ? 'x0' : 'z0', e = X ? 'x1' : 'z1'; nh[d] = Math.max(0, ...o.map((q) => q.h));
      let at = l[a]; for (const q of o.slice().sort((q1, q2) => q1[a] - q2[a])) if (q[a] < at + 0.4) at = Math.max(at, q[e]); cover[d] = at > l[e] - 0.4 && o.every((q) => (q.district === 'mid' || q.district === 'low') && (q.family === 'brick' || q.family === 'plaster')) ? Math.min(...o.map((q) => q.h - (q.family === 'plaster' ? 3.2 : 0))) : 0; }      // how high the neighbours really hide this wall
    const C = { w, l, G, W: G.W, D: G.D, h: l.h, nf: l.floors, r, seed: l.seed % 99991, paint: p.paint, paint2: PLASTER[(l.seed + 4) % PLASTER.length], v: p.v, trim: TRIMS[l.seed % 3], wood: K.WOODS[l.seed % K.WOODS.length], roofC: ROOFS[(l.seed >> 4) % ROOFS.length], kind: (d) => kinds[d], nh: (d) => nh[d], cover: (d) => cover[d], look: Math.floor(l.seed / 97) % 9973, ground: (l.seed >> 3) % 5 < 2 ? PLASTER[(l.seed >> 6) % PLASTER.length] : 0 };
    FAM[l.family](C); if (++done % 8 === 0) w.tidy?.();
  }
}
