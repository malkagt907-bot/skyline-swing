// Lobby plan (pure data): sizes, openings, light. Local coordinates: x as in the world, v = z - 900 (north is -v).
export const CX = 0, CZ = 900, HW = 22, HD = 28, EAVE = 7;
export const RIBS = [-28, -20, -12, -4, 4, 12, 20, 28];
/** Roof line from the eaves to the ridge (x >= 0 half). */
export const PROFILE = [[22, 7], [19.4, 10], [15, 12.4], [8, 14.3], [0, 15]];
export function roofY(x) { x = Math.abs(x); for (let i = 0; i + 1 < PROFILE.length; i++) { const [a, ya] = PROFILE[i], [b, yb] = PROFILE[i + 1]; if (x >= b) return yb + ((ya - yb) * (x - b)) / (a - b); } return 15; }
export const SKY = { x0: -4, x1: 4, v0: -3.4, v1: 3.4 };          // skylight in the ridge

export const TREE = { x: -9.5, v: -13 };
export const TABLE = { x: -12.2, v: 0.2, w: 8.8, d: 5.2, y: 0.5 };
export const A = { x0: 12, x1: 22, v0: -4, v1: 1.2, h: 3 }, B = { x0: 12, x1: 22, v0: -21, v1: -15, h: 3 }, LEDGE = { x0: 12, x1: 22, v0: -28, v1: -22.2, h: 7.2 };
export const PIT = { x0: 12, x1: 22, v0: -15, v1: -4 };
export const PORTAL = { x: 0, v: -27.1, y: 0.44, r: 2.1, leg: 2.3 };
export const MIRROR = { v: 16, w: 3.2, y: 0.12, h: 3.5 };
export const BUTTONS = [['sound', 9.8], ['vibration', 8], ['display', 6.2]].map(([id, v]) => ({ id, x: -19.3, y: 0.55, v, r: 0.34 }));

// ---- openings. side 'w' 'e' 'n' 's'; u = v (w/e) or x (n/s)
const arch = (side, u, w, sill, top) => ({ kind: 'arch', side, u, w, sill, top, cy: (sill + top) / 2, area: w * (top - sill) * 0.9 });
const round = (side, u, cy, r) => ({ kind: 'round', side, u, cy, r, area: 3.14 * r * r });
export const OPENINGS = [
  arch('w', -24, 5, 1.35, 5.4), round('w', -16, 3.9, 2.1), arch('w', -8, 5.4, 0.5, 6), arch('w', 0, 6, 0.5, 6.2), round('w', 8, 4.7, 1.5), round('w', 24, 4, 2),
  round('e', 24, 3.8, 2.1), arch('e', 16, 5.6, 0.5, 6), round('e', 8, 5, 1.4), round('e', -1.4, 5.2, 1.35), arch('e', -9.5, 4.4, 0.8, 6), round('e', -18, 5.2, 1.4), arch('e', -24.8, 4, 0.7, 5.6),
  arch('s', -15, 5.6, 0.5, 6), arch('s', 0, 5.6, 0.5, 6), arch('s', 15, 5.6, 0.5, 6), round('s', 0, 10.5, 2.6),
  arch('n', -15.5, 5.4, 1.6, 5.8), arch('n', 17, 5, 0.7, 5.6), round('n', 0, 10.7, 2.3),
];
export function outlineOf(o) {          // convex polygon [[u, y]] counter-clockwise
  const P = [];
  if (o.kind === 'round') { for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; P.push([o.u + Math.cos(a) * o.r, o.cy + Math.sin(a) * o.r]); } return P; }
  const r = o.w / 2, sy = o.top - r; P.push([o.u - r, o.sill], [o.u + r, o.sill]);
  for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI; P.push([o.u + Math.cos(a) * r, sy + Math.sin(a) * r]); }
  return P;
}
function within(o, u, y) {
  if (o.kind === 'round') return (u - o.u) ** 2 + (y - o.cy) ** 2 < o.r * o.r;
  const r = o.w / 2, d = Math.abs(u - o.u); if (d > r || y < o.sill || y > o.top) return false; const s = o.top - r; return y < s || d * d + (y - s) ** 2 < r * r;
}

// ---------------------------------------------------------------- baked light
export const LAMPS = [];       // { x, y, v, p } filled by the builders
const S = [-0.7196, 0.5997, 0.3498], byside = { w: [], e: [], n: [], s: [] }; for (const o of OPENINGS) byside[o.side].push(o);
const OP = OPENINGS.map((o) => (o.side === 'w' ? { p: [-HW, o.cy, o.u], n: [1, 0, 0] } : o.side === 'e' ? { p: [HW, o.cy, o.u], n: [-1, 0, 0] } : o.side === 'n' ? { p: [o.u, o.cy, -HD], n: [0, 0, 1] } : { p: [o.u, o.cy, HD], n: [0, 0, -1] })).map((q, i) => ({ ...q, a: OPENINGS[i].area }));
OP.push({ p: [0, 14.8, 0], n: [0, -1, 0], a: 80 });
export const occ = [];         // boxes that block the sun and make contact shade: [x0,y0,v0,x1,y1,v1]
function sunIn(x, y, v) {
  let t = 1e9, hit = false; const tx = (-HW - x) / S[0], tz = (HD - v) / S[2], ty = (14.75 - y) / S[1];
  const sx = x + S[0] * ty, sv = v + S[2] * ty;
  if (ty < tx && ty < tz && ty > 0 && sx > SKY.x0 && sx < SKY.x1 && sv > SKY.v0 && sv < SKY.v1 && Math.abs(Math.abs(sx) - 1.35) > 0.14 && Math.abs(sv) > 0.14) { t = ty; hit = true; }
  else if (tx < tz) { const yy = y + S[1] * tx, vv = v + S[2] * tx; for (const o of byside.w) if (within(o, vv, yy)) { hit = true; t = tx; } }
  else { const yy = y + S[1] * tz, xx = x + S[0] * tz; for (const o of byside.s) if (within(o, xx, yy)) { hit = true; t = tz; } }
  if (!hit) return 0;
  for (const b of occ) {
    if (x > b[0] - 0.06 && x < b[3] + 0.06 && y > b[1] - 0.06 && y < b[4] + 0.06 && v > b[2] - 0.06 && v < b[5] + 0.06) continue;
    let a = 0, c = t; const P = [x, y, v];
    for (let i = 0; i < 3 && a < c; i++) { const p = (b[i] - P[i]) / S[i], q = (b[i + 3] - P[i]) / S[i]; a = Math.max(a, Math.min(p, q)); c = Math.min(c, Math.max(p, q)); }
    if (a < c) return 0;
  }
  return 1;
}
/** Light arriving at a point with normal n: linear r, g, b (1 = normal daylight on paint). */
export function light(x, y, v, nx, ny, nz) {
  let r = 0.205 + 0.03 * ny, g = 0.165 + 0.03 * ny, b = 0.145 + 0.035 * ny;
  let sky = 0;
  for (const o of OP) {
    const dx = o.p[0] - x, dy = o.p[1] - y, dz = o.p[2] - v, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2) + 1e-6;
    const co = -(dx * o.n[0] + dy * o.n[1] + dz * o.n[2]) / d; if (co <= 0) continue;
    const cs = (dx * nx + dy * ny + dz * nz) / d * 0.75 + 0.25; if (cs <= 0) continue;
    sky += (o.a * co * cs) / (3.14 * d2 + o.a);
  }
  sky = sky / (1 + sky * 0.35);
  r += sky * 0.66; g += sky * 0.70; b += sky * 0.74;
  const d = nx * S[0] + ny * S[1] + nz * S[2];
  if (d > 0 && sunIn(x + nx * 0.03, y + ny * 0.03, v + nz * 0.03)) { const k = d * 1.5; r += k; g += k * 0.84; b += k * 0.58; }
  for (const l of LAMPS) {
    const dx = l.x - x, dy = l.y - y, dz = l.v - v, d2 = dx * dx + dy * dy + dz * dz; if (d2 > 90) continue;
    const D = Math.sqrt(d2) + 1e-6, c = Math.max(0, ((dx * nx + dy * ny + dz * nz) / D) * 0.7 + 0.3), k = (l.p * c) / (1 + d2 / 4) * (1 - d2 / 90);
    const q = l.c || [1, 0.6, 0.27]; r += k * q[0]; g += k * q[1]; b += k * q[2];
  }
  // soft dark in the room corners
  const e = Math.min(HW - Math.abs(x), HD - Math.abs(v)), E = Math.min(1, 0.62 + Math.max(0, e) * 0.22), F = Math.abs(ny) < 0.5 ? Math.min(1, 0.7 + Math.max(0, y) * 0.3) : 1;
  let k = (ny > 0.5 && y < 0.5 ? E : 1) * (e < 1 ? F : 1);
  if (ny > 0.7) for (const q of occ) {                                  // contact shade round things that stand here
    if (q[1] > y + 0.35 || q[4] < y + 0.1 || q[1] < y - 4) continue;
    const ax = Math.max(q[0] - x, 0, x - q[3]), az = Math.max(q[2] - v, 0, v - q[5]), h = Math.min(0.9, 0.3 + (q[4] - y) * 0.4), dd = Math.hypot(ax, az); if (dd < h) k = Math.min(k, 0.5 + 0.5 * Math.sqrt(dd / h));
  }
  return [r * k, g * k, b * k];
}
