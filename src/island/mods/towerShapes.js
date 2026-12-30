// Pieces shared by the tower families in towers.js: podium, roofs, planted terraces, crowns, sloping roofs. PURE.
// c = { t: Tower, l: lot, k: how many of this family came before, r: random, n floors, h height, R body rect, su/sf side/front setback, wall, trim, u0 }
import { Y, F, SH, rect } from './towerParts.js';

export const mix = (a, b, f) => { const g = (s) => Math.round(((a >> s) & 255) * (1 - f) + ((b >> s) & 255) * f); return (g(16) << 16) | (g(8) << 8) | g(0); };
export const CREAM = 0xe6d9ba, GOLD = 0xd9a441, COPPER = 0x6fa58c, STEEL = 0x8f9ca8, WHITE = 0xe9e6dc, DARK = 0x56636f;
export const inset = (R, l, f = l, r = l, k = f) => [R[0] + l, R[1] + f, R[2] - r, R[3] - k];
export const W = (R) => R[2] - R[0], D = (R) => R[3] - R[1], cu = (R) => (R[0] + R[2]) / 2, cv = (R) => (R[1] + R[3]) / 2;
export const lerp = (a, b, f) => a + (b - a) * f;
export const tall = (c, f) => Math.max(1, Math.round(c.n * f));

/** Street wall: the full lot up to floor np, leaves a terrace. */
export function podium(c, np, tile, o = {}) {
  const pts = o.pts || rect(...c.R);
  const P = c.t.tier(pts, SH, Y(np), { t: tile, c: o.c || c.wall, trim: o.trim || c.trim, u0: c.u0, reg: true, kind: 'ledge', free: false, rim: { ch: 0.7, rh: 0.65, out: 0.42 }, pier: o.pier, ao0: 0.86 });
  c.pod = { P, np }; return P;
}
/** Lift house on a roof, and register the free part of the roof for the prop builders. */
export function roofTop(c, R, y, house = true) {
  const t = c.t, wd = Math.min(4.4, W(R) * 0.42), dp = Math.min(4, D(R) * 0.36), u0 = c.r() < 0.5 ? R[0] + 1 : R[2] - 1 - wd, v1 = R[3] - 1;
  if (!house || D(R) <= 8) { t.reg(R, y, 'roof'); return; }
  t.box(u0, v1 - dp, u0 + wd, v1, y, y + 3.1, { t: 'plaster', c: mix(c.wall, 0xb8ad9a, 0.4), ao0: 0.75, no: 'b' }, t.b, true);
  t.box(u0 - 0.18, v1 - dp - 0.18, u0 + wd + 0.18, v1 + 0.18, y + 3.1, y + 3.4, { c: c.trim, t: 'concrete' }, t.b, true);
  t.box(u0 + wd / 2 - 0.5, v1 - dp - 0.06, u0 + wd / 2 + 0.5, v1 - dp + 0.02, y, y + 2.1, { c: 0x6e7f86, t: 'metal', no: 'kb' }, t.n);
  t.reg([R[0], R[1], R[2], v1 - dp - 0.3], y, 'roof');
}
/** Slab edges at every `step` floors. */
export function belts(c, P, from, to, step, o = {}) { for (let i = from; i < to; i += step) c.t.belt(P, Y(i) - 0.2, o.h || 0.42, o.out || 0.24, { t: 'concrete', c: o.c || c.trim }); }
/** Planters, a hedge, a small tree and a vine on the street side of a terrace. inner = where the next wall starts. */
export function terrace(c, y, R, inner) {
  const t = c.t, r = c.r, g = [0x7aa84a, 0x6b9a48, 0x8ab458][Math.floor(r() * 3)], v0 = R[1] + 0.5, dep = inner - R[1]; if (dep < 1.6 || r() < 0.25) return;
  const a = R[0] + 0.6, b = R[2] - 0.6, m = a + (b - a) * (0.3 + r() * 0.4);
  for (const [p, q] of [[a, m - 0.8], [m + 0.8, b]]) { if (q - p < 1.2) continue; t.box(p, v0, q, v0 + 0.8, y, y + 0.55, { t: 'wood', c: 0xb0845a, no: 'bt' }, t.n, true); t.hedge(p + 0.06, v0 + 0.06, q - 0.06, v0 + 0.74, y + 0.5, 0.55 + r() * 0.3, g, t.n); }
  if (dep > 2.2) t.put(r() < 0.65 ? 'tree_small' : 'palm_small', r() < 0.5 ? a + 1 : b - 1, R[1] + dep * 0.62, y, r() * 6, 0.8);
  if (r() < 0.6) t.put('vine', lerp(a, b, r()), R[1] - 0.46, y + 0.6, t.ry, 0.9);
}

export const CROWN = {
  /** steep four-sided metal roof with a needle */
  pyramid(c, R, y, col) {
    const t = c.t, h = Math.min(W(R), D(R)) * 0.95, q = inset(R, 0.5);
    t.box(...q, y, y + 1.1, { t: 'stone', c: c.trim, no: 'b' }, t.b, true);
    t.pyramid(q[0] - 0.25, q[1] - 0.25, q[2] + 0.25, q[3] + 0.25, y + 1.1, y + 1.1 + h, 0.9, { t: 'metal', c: col, ao0: 0.85 });
    t.needle(cu(R), cv(R), y + h + 0.6, 5.5, 0.3, { gold: GOLD });
  },
  /** stone steps edged with metal */
  ziggurat(c, R, y, col) {
    const t = c.t, m = Math.min(W(R), D(R)); let q = inset(R, 0.9);
    for (let i = 0; i < 3 && Math.min(W(q), D(q)) > 1.4; i++) { const h = 2.6 - i * 0.3; t.box(...q, y, y + h, { t: 'stone', c: i === 2 ? col : c.trim, no: 'b', ao0: 0.8 }, t.b, true); t.box(...inset(q, -0.15), y + h - 0.4, y + h + 0.03, { c: col }, t.b); y += h; q = inset(q, m * 0.12); }
    t.needle(cu(R), cv(R), y, 6, 0.32, { gold: GOLD });
  },
  /** arched roof room with four capped corner posts */
  fins(c, R, y, col) {
    const t = c.t, q = inset(R, 1.1), P = t.poly(rect(...q));
    t.walls(P, y, y + 3.4, { t: 'win_arch', c: c.wall, floors: 1, ao0: 0.8 }); t.solidPoly(P, y, y + 3.4); t.b.poly(P, y + 3.4, { t: 'metal', c: col }); t.coping(P, y + 3.4, { ch: 0.5, rh: 0.5, out: 0.4, c: col });
    for (const [u, v] of rect(...inset(R, 0.45))) { t.box(u - 0.45, v - 0.45, u + 0.45, v + 0.45, y, y + 2.6, { t: 'stone', c: c.trim, no: 'b' }, t.b, true); t.pyramid(u - 0.55, v - 0.55, u + 0.55, v + 0.55, y + 2.6, y + 3.7, 0.1, { c: col }); }
    t.reg(q, y + 3.4, 'roof', false); t.needle(cu(R), cv(R), y + 3.4, 5, 0.25);
  },
  /** tiered round cap (old skyscraper style) */
  dome(c, R, y, col) {
    const t = c.t, [x, z] = t.p(cu(R), cv(R)), turn = t.front === 'w' || t.front === 'e', m = Math.min(W(R), D(R)) / 2 - 0.4;
    const rx = Math.min((turn ? D(R) : W(R)) / 2 - 0.4, m * 1.3), rz = Math.min((turn ? W(R) : D(R)) / 2 - 0.4, m * 1.3), o = { seg: 12, rx, rz };
    t.b.lathe(x, y, z, [[1, 0], [1, 1.6], [0.95, 1.7], [0.9, m * 0.75 + 1.6], [0.66, m * 1.35 + 1.6], [0.3, m * 1.75 + 1.6], [0.1, m * 2 + 1.6]], { ...o, t: 'metal', c: col, bays: 12, ao0: 0.8 });
    for (const f of [0.75, 1.35]) { const a = f > 1 ? 0.7 : 0.92; t.b.lathe(x, y, z, [[a, m * f + 1.3], [a + 0.07, m * f + 1.6], [a - 0.06, m * f + 1.9]], { ...o, c: c.trim }); }
    for (const [f, a, b] of [[0.82, 0, 0.75], [0.64, 0.75, 1.35], [0.36, 1.35, 1.75]]) t.w.solid(x - rx * f, y + (a ? m * a + 1.6 : 0), z - rz * f, x + rx * f, y + m * b + 1.6, z + rz * f);
    t.needle(cu(R), cv(R), y + m * 1.9 + 1.6, 7, 0.28, { gold: GOLD });
  },
  /** steep tiled roof with dormer windows and a flat walkable top */
  mansard(c, R, y, col) {
    const t = c.t, h = 4, q = inset(R, 1.9), A = rect(...inset(R, 0.35)), B = rect(...q), away = t.P3(cu(R), cv(R), y - 5), P = t.poly(B);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; t.panel([t.P3(...A[i], y), t.P3(...A[j], y), t.P3(...B[j], y + h), t.P3(...B[i], y + h)], away, { t: 'rooftile', c: col, ao0: 0.8 }); }
    t.b.poly(P, y + h, { t: 'rooftar', c: 0xb9ad9c }); t.coping(P, y + h, { ch: 0.2, rh: 0.45, out: 0.3, c: c.trim });
    for (let i = 0; i < 3; i++) t.solid(...inset(R, 0.35 + (1.55 * (i + 0.5)) / 3), y + (h * i) / 3, y + (h * (i + 1)) / 3);
    const nb = Math.max(2, Math.round(W(R) / 4));
    for (const [v, s] of [[R[1] + 0.5, 1], [R[3] - 0.5, -1]]) for (let i = 0; i < nb; i++) {
      const u = R[0] + (W(R) * (i + 0.5)) / nb; t.box(u - 0.95, Math.min(v, v + s * 1.8), u + 0.95, Math.max(v, v + s * 1.8), y + 0.2, y + 2.9, { t: 'plaster', c: c.trim, no: 'b' }, t.b, true);
      t.box(u - 0.7, v - 0.05, u + 0.7, v + 0.05, y + 0.6, y + 2.6, { t: 'win_stone', uv: [0.1, 0.12, 0.9, 0.9], c: c.trim, no: s > 0 ? 'ktblr' : 'ftblr' }, t.b);
    }
    t.reg(q, y + h, 'roof');
  },
};

/** Block whose top slopes along 'u' or 'v' from height ya (low coordinate) to yb: walls, roof skin, rim bars, stepped solids. */
export function wedge(c, R, y0, ya, yb, ax, o = {}) {
  const t = c.t, at = (u, v) => lerp(ya, yb, ax === 'u' ? (u - R[0]) / W(R) : (v - R[1]) / D(R)), C = rect(...R), away = t.P3(cu(R), cv(R), y0), top = C.map(([u, v]) => t.P3(u, v, at(u, v)));
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; t.panel([t.P3(...C[i], y0), t.P3(...C[j], y0), top[j], top[i]], away, { t: o.t || 'win_glass', c: o.c, vary: 1, u0: c.u0 + i * 5, ao0: 0.8 }); }
  t.panel(top, away, { t: 'metal', c: o.frame || WHITE });
  t.panel(rect(...inset(R, 1.1)).map(([u, v]) => t.P3(u, v, at(u, v) + 0.07)), away, { t: 'win_glass', c: 0xbfcbd2, bay: 2.4, vary: 1 });
  const low = (p) => [p[0], p[1] - 0.12, p[2]]; for (let i = 0; i < 4; i++) t.b.bar(low(top[i]), low(top[(i + 1) % 4]), 0.62, { c: o.frame || WHITE, ends: false });
  const n = Math.max(3, Math.round(Math.abs(yb - ya) / 1.1));
  for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, y = lerp(ya, yb, (a + b) / 2) + 0.15; if (ax === 'u') t.solid(lerp(R[0], R[2], a), R[1], lerp(R[0], R[2], b), R[3], y0, y); else t.solid(R[0], lerp(R[1], R[3], a), R[2], lerp(R[1], R[3], b), y0, y); }
}
export { F };
