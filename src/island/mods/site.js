// The construction site and its whole block: open concrete frame, scaffolding, yellow tower crane, yard. See ../README.md
import * as L from '../layout.js';

const G = 0.18, Q = L.SITE_BLOCK, CX = L.ANCHOR.construction.x, CZ = L.ANCHOR.construction.z;
const X0 = CX - 17, X1 = CX + 17, Z0 = CZ - 13, Z1 = CZ + 13, FH = 3.4, F = 7, SL = 0.32, TOP = G + F * FH;      // frame footprint, slab tops at G + k * FH
const CONC = 0xbfb6a6, CONC_D = 0xa0978a, ORANGE = 0xe07b33, YEL = 0xeeb22f, YEL_D = 0xc98f22, WOOD = 0xb98450, STEEL = 0x8795a3, REBAR = 0x8a5540, BRICK = 0xc06a4c, WHITE = 0xf0eadb;
const COLX = [0, 1, 2, 3, 4, 5].map((i) => X0 + 0.5 + (i * 33) / 5), COLZ = [0, 1, 2, 3, 4].map((i) => Z0 + 0.5 + (i * 25) / 4);
const ST = { x0: 57.2, x1: 62.2, z0: -93, z1: -90.9 };            // stair opening in every slab
const solidBox = (w, cx, y, cz, sx, sy, sz) => w.solid(cx - sx / 2, y, cz - sz / 2, cx + sx / 2, y + sy, cz + sz / 2);

function frame(b, near, w) {
  const r = L.rng(404);
  b.box(CX, G, CZ, 35, 0.12, 27, { c: CONC_D, t: 'concrete', no: 'b' }); w.solid(X0 - 0.5, G, Z0 - 0.5, X1 + 0.5, G + 0.12, Z1 + 0.5);
  // slabs in four pieces round the stair opening
  const parts = [[X0, X1, Z0, ST.z0], [X0, X1, ST.z1, Z1], [X0, ST.x0, ST.z0, ST.z1], [ST.x1, X1, ST.z0, ST.z1]];
  for (let k = 1; k <= F; k++) {
    const y = G + k * FH;
    for (const [x0, x1, z0, z1] of parts) {
      b.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], { c: CONC, t: 'concrete' }); b.quad([x0, y - SL, z0], [x1, y - SL, z0], [x1, y - SL, z1], [x0, y - SL, z1], { c: CONC, t: 'concrete', ao: 0.62 });
      w.solid(x0, y - SL, z0, x1, y, z1);
    }
    const o = { c: CONC, t: 'concrete', no: 'tb' }; b.box(CX, y - SL, CZ, 34, SL, 26, o);
    const e = { c: CONC_D, t: 'concrete' }, ym = y - SL; b.quad([ST.x0, ym, ST.z0], [ST.x1, ym, ST.z0], [ST.x1, y, ST.z0], [ST.x0, y, ST.z0], e); b.quad([ST.x1, ym, ST.z1], [ST.x0, ym, ST.z1], [ST.x0, y, ST.z1], [ST.x1, y, ST.z1], e); b.quad([ST.x0, ym, ST.z1], [ST.x0, ym, ST.z0], [ST.x0, y, ST.z0], [ST.x0, y, ST.z1], e); b.quad([ST.x1, ym, ST.z0], [ST.x1, ym, ST.z1], [ST.x1, y, ST.z1], [ST.x1, y, ST.z0], e);
    // beam lines under the slab, close up only
    for (const z of COLZ) near.box(CX, y - SL - 0.28, z, 33.6, 0.28, 0.36, { c: CONC_D, t: 'concrete', no: 'tew', ao: 0.8 });
    // stairs up to this slab
    const S = 9, rise = FH / S, run = 0.5, y0 = y - FH;
    for (let i = 0; i < S - 1; i++) { const x = ST.x0 + 0.5 + i * run; b.box(x + run / 2, y0 + i * rise, (ST.z0 + ST.z1) / 2, run, rise, 1.5, { c: CONC, t: 'concrete', no: i ? 'n' : 'bn' }); w.solid(x, y0 + i * rise, ST.z0 + 0.3, x + run, y0 + (i + 1) * rise, ST.z1 - 0.3); }
    near.bar([ST.x0 + 0.6, y0 + 1.2, ST.z1 - 0.25], [ST.x1 - 0.4, y0 + FH + 0.8, ST.z1 - 0.25], 0.09, { c: ORANGE }); for (const t of [0.08, 0.5, 0.92]) near.box(ST.x0 + 0.6 + 4 * t, y0 + FH * t * 0.95, ST.z1 - 0.25, 0.09, 1.1, 0.09, { c: ORANGE, no: 'tb' });
  }
  // columns, stubs and rebar ends on top
  COLX.forEach((x, i) => COLZ.forEach((z, j) => {
    const edge = i === 0 || i === 5 || j === 0 || j === 4, h = edge ? 1.5 : 0.9;
    for (let k = 0; k < F; k++) b.box(x, G + k * FH, z, 0.8, FH - SL, 0.8, { c: CONC, t: 'concrete', no: 'tb', ao0: 0.7 });
    b.box(x, TOP, z, 0.8, h, 0.8, { c: CONC, t: 'concrete', bevel: 0.08, no: 'b', ao0: 0.7 }); w.solid(x - 0.4, G, z - 0.4, x + 0.4, TOP + h, z + 0.4);
    for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const B = edge ? b : near; B.box(x + a * 0.25, TOP + h, z + c * 0.25, 0.1, 1.1 + r() * 0.6, 0.1, { c: REBAR, no: 'b' }); }
  }));
  // lift core standing proud of the roof
  const hx = 71.5, hz = -90; b.box(hx, G, hz, 4.4, TOP - G + 3.4, 4.4, { c: 0xcbc2b1, t: 'concrete', bevel: 0.1, no: 'b', ao0: 0.8 }); solidBox(w, hx, G, hz, 4.4, TOP - G + 3.4, 4.4);
  for (let k = 0; k <= F; k++) near.box(hx - 2.21, G + k * FH + 0.02, hz, 0.1, 2.2, 1.5, { c: k % 2 ? 0x4d8f92 : ORANGE, t: 'metal', no: 'be' });
  for (const a of [-1.6, -0.5, 0.5, 1.6]) for (const c of [-1.8, 1.8]) b.box(hx + a, TOP + 3.4, hz + c, 0.1, 1.1, 0.1, { c: REBAR, no: 'b' });
  // safety rails: top rail seen from everywhere, the rest close up. A few bays stay open to swing in.
  for (let k = 1; k <= F; k++) {
    const y = G + k * FH, rail = (x0, z0, x1, z1) => {
      if (Math.hypot(x1 - x0, z1 - z0) < 1) return; const ax = Math.abs(x1 - x0) > 0.1, n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 3.3)), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, lx = ax ? x1 - x0 : 0.1, lz = ax ? 0.1 : z1 - z0;
      b.box(cx, y + 0.95, cz, lx, 0.16, lz, { c: ORANGE }); near.box(cx, y + 0.5, cz, lx, 0.12, lz, { c: ORANGE }); b.box(cx, y, cz, lx, 0.26, lz, { c: 0xd9a35c, t: 'wood', no: 'b' });
      for (let i = 0; i <= n; i++) near.box(x0 + ((x1 - x0) * i) / n, y, z0 + ((z1 - z0) * i) / n, 0.13, 1.14, 0.13, { c: 0xc9652a, no: 'b' });
      w.solid(cx - lx / 2, y, cz - lz / 2, cx + lx / 2, y + 1.11, cz + lz / 2);
    };
    const a = X0 + 0.2, c = X1 - 0.2, p = Z0 + 0.2, q = Z1 - 0.2, g = COLX[1 + (k % 4)], h = COLX[1 + ((k + 2) % 4)];
    if (k !== 2) { rail(a, q, g, q); rail(g + 6.6, q, c + 0.01, q); } rail(a, p, h, p); if (h + 6.6 < c - 1) rail(h + 6.6, p, c, p); if (k % 2) rail(a, p + 0.2, a, COLZ[2]); else rail(a, COLZ[2], a, q - 0.2);
  }
  // unfinished brick walls on the lower floors, with a ragged top
  const wall = (bay, k, side, full) => {
    const x0 = COLX[bay] + 0.4, x1 = COLX[bay + 1] - 0.4, z = side > 0 ? Z1 - 0.55 : Z0 + 0.55, y = G + (k ? k * FH : 0.12), n = 4, dx = (x1 - x0) / n;
    if (full) { const H = FH - SL - (k ? 0 : 0.12), P = [[x0, x0 + 1.7, 0, H], [x1 - 1.7, x1, 0, H], [x0 + 1.7, x1 - 1.7, 0, 0.9], [x0 + 1.7, x1 - 1.7, 2.4, H - 2.4]]; for (const [a, c, yy, h] of P) { b.box((a + c) / 2, y + yy, z, c - a, h, 0.3, { c: BRICK, t: 'brick', no: yy ? 't' : 'b' }); w.solid(a, y + yy, z - 0.15, c, y + yy + h, z + 0.15); } near.box((x0 + x1) / 2, y + 0.9, z, x1 - x0 - 3.2, 0.14, 0.46, { c: WHITE }); } else
      for (let i = 0; i < n; i++) { const h = 0.6 + Math.floor(r() * 5) * 0.3; b.box(x0 + (i + 0.5) * dx, y, z, dx, h, 0.3, { c: BRICK, t: 'brick', no: 'b', top: { c: 0xd08a6c } }); w.solid(x0 + i * dx, y, z - 0.15, x0 + (i + 1) * dx, y + h, z + 0.15); }
  };
  wall(0, 0, 1, true); wall(1, 0, 1, true); wall(3, 0, 1, false); wall(0, 1, 1, true); wall(1, 1, 1, false); wall(4, 0, -1, true); wall(3, 0, -1, true); wall(4, 1, -1, true); wall(3, 1, -1, false); wall(2, 0, -1, false); wall(0, 2, 1, false);
  // cloth sheets hanging at a few openings
  for (const [bay, k, side, c] of [[4, 2, 1, 0x4d93b5], [2, 4, 1, 0x62a878], [0, 5, 1, 0xe9dcc0], [1, 3, -1, 0x4d93b5], [4, 5, -1, 0x62a878]]) { const a = COLX[bay] + 0.5, e = COLX[bay + 1] - 0.5, y1 = G + (k + 1) * FH - SL, z = side > 0 ? Z1 + 0.08 : Z0 - 0.08, y0 = y1 - 2.7, o = { c, sway: 0.25, t: 'plaster', shadow: false, ao0: 0.85 }; b.quad([a, y0, z], [e, y0, z], [e, y1, z], [a, y1, z], o); b.quad([e, y0, z - 0.02], [a, y0, z - 0.02], [a, y1, z - 0.02], [e, y1, z - 0.02], o); }
  // things lying about on the floors
  const pile = (x, y, z, kind) => {
    near.box(x, y, z, 1.5, 0.16, 1.2, { c: WOOD, t: 'wood', no: 'b' });
    if (kind) near.box(x, y + 0.16, z, 1.2, 0.75, 1.0, { c: BRICK, t: 'brick', bevel: 0.04, no: 'b' }); else for (let i = 0; i < 3; i++) near.box(x, y + 0.16 + i * 0.17, z, 1.25 - i * 0.1, 0.15, 1.0, { c: 0xe0d6c2, bevel: 0.05, no: 'b' });
    solidBox(w, x, y, z, 1.4, kind ? 0.9 : 0.66, 1.1);
  };
  for (let k = 0; k <= F; k++) { const y = G + (k ? k * FH : 0.12); pile(48 + ((k * 5) % 9), y, -98 + ((k * 3) % 4), k % 2); pile(66 - ((k * 3) % 6), y, -82.5, (k + 1) % 2); if (k % 2) w.put('barrel', 50 + k * 2, y, -80.5, k); else w.put('cone', 55, y, -86 - k, 0); }
  w.roof(X0 + 1.5, 56, -89, Z1 - 1.5, TOP, { kind: 'site', free: false });
}

function scaffold(b, near, w) {          // on the east side, deck at every floor
  const x0 = X1 + 0.35, x1 = X1 + 2.05, n = 8, dz = 26 / n, H = 6 * FH + 1.2;
  for (let i = 0; i <= n; i++) for (const x of [x0 + 0.08, x1]) b.box(x, G, Z0 + i * dz, 0.15, H, 0.15, { c: i % 2 ? YEL : STEEL, no: 'b' });
  for (let k = 1; k <= 6; k++) {
    const y = G + k * FH; b.box((x0 + x1) / 2, y - 0.14, CZ, x1 - x0, 0.14, 26.4, { c: WOOD, t: 'wood', side: { ao: 0.8 } }); w.solid(x0, y - 0.14, Z0 - 0.2, x1, y, Z1 + 0.2);
    b.box(x1 + 0.04, y + 0.95, CZ, 0.1, 0.12, 26, { c: ORANGE }); w.solid(x1 - 0.02, y + 0.9, Z0, x1 + 0.1, y + 1.07, Z1);
    for (let i = 0; i < n; i += 2) { const z = Z0 + i * dz; near.bar([x1 + 0.1, y - FH + 0.1, z], [x1 + 0.1, y - 0.2, z + dz], 0.09, { c: STEEL, ends: false }); }
    const z = k % 2 ? Z1 - 1.6 : Z1 - 4.8; for (const q of [-0.3, 0.3]) near.bar([x0 + 0.7, y - FH, z + q], [x0 + 0.7, y + 0.9, z + q], 0.09, { c: YEL, ends: false }); for (let j = 1; j < 9; j++) near.box(x0 + 0.7, y - FH + j * 0.4, z, 0.07, 0.07, 0.6, { c: YEL });
  }
  for (const z of [Z0, Z1]) w.solid(x1 - 0.1, G, z - 0.1, x1 + 0.1, G + H, z + 0.1);
}

function crane(b, near, w) {
  const x = 36, z = -90, s = 1.15, y0 = G + 1, yT = 37.4, yA = 38.4, K = 13, dy = (yT - y0) / K, o = { c: YEL, ends: false };      // half width, mast top, arm bottom
  b.box(x, G, z, 5.4, 1, 5.4, { c: CONC, t: 'concrete', bevel: 0.15, no: 'b', ao0: 0.65 }); solidBox(w, x, G, z, 5.4, 1, 5.4);
  for (const a of [-1, 1]) for (const c of [-1, 1]) b.box(x + a * s, y0, z + c * s, 0.36, yT - y0, 0.36, { c: YEL, no: 'tb', ao0: 0.85 });
  for (let k = 0; k < K; k++) {
    const a = y0 + k * dy, c = a + dy, f = k % 2 ? 1 : -1;
    for (const q of [-1, 1]) { b.bar([x - s * f, a, z + q * s], [x + s * f, c, z + q * s], 0.2, o); b.bar([x + q * s, a, z + s * f], [x + q * s, c, z - s * f], 0.2, o); b.box(x, c - 0.1, z + q * s, 2 * s, 0.2, 0.2, { c: YEL_D, no: 'ew' }); b.box(x + q * s, c - 0.1, z, 0.2, 0.2, 2 * s, { c: YEL_D, no: 'ns' }); }
  }
  w.solid(x - s - 0.18, G, z - s - 0.18, x + s + 0.18, yT, z + s + 0.18);
  for (const q of [-0.25, 0.25]) near.bar([x - s - 0.25, y0, z + q], [x - s - 0.25, yT, z + q], 0.08, { c: WHITE, ends: false }); for (let y = y0 + 0.4; y < yT; y += 0.45) near.box(x - s - 0.25, y, z, 0.06, 0.06, 0.5, { c: WHITE, no: 'ns' });
  // turntable, cab, peak
  b.cyl(x, yT - 0.1, z, 1.75, 1.75, 0.75, { seg: 14, c: STEEL, t: 'metal', cap: 'tb' }); b.box(x, yT + 0.6, z, 2.9, 2.0, 2.2, { c: YEL, t: 'metal', bevel: 0.14 }); solidBox(w, x, yT, z, 3, 2.6, 2.6);
  b.box(x + 1.9, yT - 0.9, z + 2.1, 2.3, 2.3, 1.9, { c: YEL, bevel: 0.2 }); b.box(x + 1.9, yT + 1.4, z + 2.1, 2.6, 0.2, 2.2, { c: WHITE, bevel: 0.07 }); solidBox(w, x + 1.9, yT - 0.9, z + 2.1, 2.3, 2.5, 1.9);
  b.box(x + 2.95, yT - 0.1, z + 2.1, 0.3, 1.15, 1.45, { c: 0x7fb4cf, bevel: 0.06, no: 'w' }); b.box(x + 1.95, yT - 0.1, z + 2.98, 1.6, 1.15, 0.2, { c: 0x7fb4cf, bevel: 0.05, no: 'n' });
  const pk = [x, 44.6, z]; for (const a of [-1, 1]) for (const c of [-1, 1]) b.bar([x + a * 0.9, yT + 2.5, z + c * 0.8], [x + a * 0.15, 44.4, z + c * 0.15], 0.24, o); for (const y of [41.2, 42.8]) { const t = (44.6 - y) / 6; b.box(x, y, z, 1.8 * t + 0.4, 0.18, 1.6 * t + 0.4, { c: YEL_D }); }
  b.box(x, 44.3, z, 0.7, 0.4, 0.7, { c: 0xd95c41, bevel: 0.08 }); w.solid(x - 0.5, yT + 2.6, z - 0.5, x + 0.5, 44.7, z + 0.5);
  // arm (east, 38 m) and counter-arm (west): a square lattice with a plank walkway on top
  const truss = (xa, xb, n) => {
    const h = 1.5, t = 0.75, dx = (xb - xa) / n; for (const c of [-1, 1]) { b.box((xa + xb) / 2, yA, z + c * t, Math.abs(xb - xa), 0.26, 0.26, { c: YEL }); b.box((xa + xb) / 2, yA + h - 0.26, z + c * t, Math.abs(xb - xa), 0.26, 0.26, { c: YEL }); }
    for (let i = 0; i < n; i++) { const a = xa + i * dx, m = a + dx / 2, e = a + dx; for (const c of [-1, 1]) { b.bar([a, yA + 0.2, z + c * t], [m, yA + h - 0.2, z + c * t], 0.17, o); b.bar([m, yA + h - 0.2, z + c * t], [e, yA + 0.2, z + c * t], 0.17, o); } b.box(e, yA + 0.04, z, 0.18, 0.18, 2 * t, { c: YEL_D, no: 'ns' }); }
    b.box((xa + xb) / 2, yA + h - 0.1, z, Math.abs(xb - xa), 0.12, 1.2, { c: 0xc9995c, t: 'wood', bevel: 0.02 });
    w.solid(Math.min(xa, xb), yA, z - t - 0.13, Math.max(xa, xb), yA + h + 0.02, z + t + 0.13);
  };
  truss(x + 1.4, x + 38, 13); truss(x - 1.4, x - 12.5, 4);
  b.box(x + 38, yA - 0.1, z, 0.4, 1.75, 1.9, { c: 0xd95c41, bevel: 0.08 });
  for (const [X, k] of [[x + 22, 1], [x + 33, 1], [x - 11, 1]]) for (const c of [-0.5, 0.5]) b.bar([pk[0], pk[1], z + c * 0.4], [X, yA + 1.45, z + c], 0.1, { c: 0x5e6670, ends: false, shadow: false, ao: k });
  for (let i = 0; i < 3; i++) b.box(x - 8 - i * 1.5, yA - 2.1, z, 1.4, 2.7, 1.9, { c: i % 2 ? 0xd3c9b7 : CONC, t: 'concrete', bevel: 0.12 }); w.solid(x - 11.7, yA - 2.1, z - 0.95, x - 7.3, yA + 0.6, z + 0.95);
  // trolley, hook and a load of planks
  const hx = x + 27, hy = 30.5; b.box(hx, yA - 0.35, z, 1.8, 0.35, 1.8, { c: 0xd95c41, bevel: 0.08 }); for (const a of [-0.3, 0.3]) b.bar([hx + a, yA - 0.3, z], [hx + a, hy + 1.5, z], 0.09, { c: 0x4c5259, ends: false, shadow: false });
  b.box(hx, hy + 0.8, z, 0.9, 0.8, 0.5, { c: YEL, bevel: 0.12 }); b.tube([[hx, hy + 0.85, z], [hx, hy + 0.45, z], [hx + 0.25, hy + 0.2, z], [hx, hy, z], [hx - 0.25, hy + 0.2, z]], 0.09, { c: 0x4c5259, seg: 5 });
  for (const a of [-1.5, 1.5]) for (const c of [-0.55, 0.55]) b.bar([hx, hy + 0.15, z], [hx + a, hy - 1.75, z + c], 0.07, { c: 0x4c5259, ends: false, shadow: false });
  for (let i = 0; i < 3; i++) b.box(hx, hy - 2.6 + i * 0.28, z, 4.4 - i * 0.15, 0.25, 1.3, { c: i % 2 ? 0xd8a466 : WOOD, t: 'wood', bevel: 0.03 }); solidBox(w, hx, hy - 2.6, z, 4.4, 0.85, 1.3);
}

// ---- the yard
function excavator(b, w, x, z, ry) {
  b.at(x, G, z, ry, () => {
    for (const s of [-1, 1]) { b.box(s * 0.95, 0, 0, 0.65, 0.85, 3.2, { c: 0x4a4e55, bevel: 0.3, no: 'b' }); for (const q of [-0.95, 0, 0.95]) b.box(s * 1.29, 0.22, q, 0.06, 0.42, 0.42, { c: 0x8a9098, bevel: 0.03 }); }
    b.cyl(0, 0.8, 0, 0.85, 0.85, 0.25, { seg: 10, c: 0x5c626a }); b.box(0.1, 1.05, -0.35, 2.3, 1.0, 2.6, { c: YEL, bevel: 0.28 }); b.box(-0.45, 1.9, 0.15, 1.15, 1.35, 1.4, { c: YEL, bevel: 0.16 }); b.box(-0.45, 3.2, 0.15, 1.35, 0.16, 1.6, { c: WHITE, bevel: 0.06 });
    b.box(-0.45, 2.15, 0.83, 0.85, 0.85, 0.08, { c: 0x8cc3da, bevel: 0.03 }); for (const s of [-1.05, 0.14]) b.box(s, 2.15, 0.15, 0.08, 0.85, 1.0, { c: 0x8cc3da, bevel: 0.03 }); b.box(0.55, 2.0, -1.0, 0.9, 0.3, 0.9, { c: 0x5c626a, bevel: 0.08 });
    b.bar([0.5, 1.7, 0.8], [0.5, 3.9, 2.4], 0.42, { c: YEL }); b.bar([0.5, 3.8, 2.2], [0.5, 2.2, 4.0], 0.34, { c: YEL }); b.bar([0.5, 1.6, 1.1], [0.5, 3.0, 2.0], 0.16, { c: 0xd5d9dc }); b.box(0.5, 1.25, 3.85, 1.1, 0.95, 0.9, { c: 0x6a7078, bevel: 0.2 }); for (const q of [-0.35, 0, 0.35]) b.box(0.5 + q, 1.1, 4.2, 0.18, 0.4, 0.2, { c: 0xd5d9dc });
  });
  solidBox(w, x, G, z, 2.8, 2.0, 3); solidBox(w, x, G + 2, z, 1.6, 1.3, 1.6);
}
function hut(b, w, x, y, z, c, door) {          // site cabin 6 x 2.8, front to the south
  b.box(x, y, z, 6, 2.6, 2.8, { c, t: 'corrugated', bevel: 0.08, no: 'b', ao0: 0.75 }); b.box(x, y + 2.6, z, 6.3, 0.18, 3.1, { c: WHITE, bevel: 0.06 });
  for (const a of [-3, 3]) for (const q of [-1.38, 1.38]) b.box(x + a, y, z + q, 0.24, 2.62, 0.24, { c: WHITE, no: 'b' });
  const f = z + 1.42; b.box(x + door, y + 0.05, f, 1.0, 2.1, 0.1, { c: 0xd9a35c, t: 'wood', bevel: 0.03 }); for (const a of [-door * 0.9 - 0.75, -door * 0.9 + 0.85]) { b.box(x + a, y + 0.95, f, 1.35, 1.05, 0.12, { c: WHITE, bevel: 0.03 }); b.box(x + a, y + 1.05, f + 0.05, 1.15, 0.85, 0.06, { c: 0x86bcd3, glow: 0.08 }); }
  solidBox(w, x, y, z, 6.1, 2.78, 2.9);
}
function yard(b, near, w) {
  const r = L.rng(91), { x0, x1, z0, z1 } = Q, flat = (cx, cz, rx, rz, y, o) => b.disc(cx, G + y, cz, 1, { seg: 14, rx, rz, ...o });
  b.quad([x0, G, z1], [x1, G, z1], [x1, G, z0], [x0, G, z0], { c: 0xc99a68, t: 'dirt' });
  for (const [x, z, a, c, d] of [[34, -66, 7, 4, 0], [22, -100, 6, 5, 0], [88, -84, 5, 9, 0], [64, -68, 9, 3.5, 0], [30, -78, 4, 3, 0]]) flat(x, z, a, c, 0.02 + d, { c: 0xb0825a, t: 'dirt' });
  for (const [x, z, a, c] of [[40, -64.5, 2.2, 1.2], [27, -72, 1.5, 1.1], [85, -76, 1.3, 2.1], [19, -108, 2.1, 1.2]]) { flat(x, z, a + 0.3, c + 0.3, 0.04, { c: 0x8f6746, t: 'dirt' }); flat(x, z, a, c, 0.06, { c: 0x86b3c0 }); }
  for (const s of [-1, 1]) b.quad([34 + s * 1.1 - 0.35, G + 0.05, -52.3], [34 + s * 1.1 + 0.35, G + 0.05, -52.3], [34 + s * 1.1 + 0.35, G + 0.05, -82], [34 + s * 1.1 - 0.35, G + 0.05, -82], { c: 0xa3764f, t: 'dirt' });      // tyre tracks from the gate
  for (let i = 0; i < 9; i++) { const x = 38.5 + i * 1.35; near.box(x, G + 0.02, -74.6 + (r() - 0.5) * 0.3, 1.2, 0.09, 3.2, { c: i % 2 ? WOOD : 0xc99560, t: 'wood', no: 'b' }); }
  // hoarding round the block with two gates
  const PAINT = [0x4d8f92, 0x4d8f92, 0xd2664b, 0xe0a74c, 0x4d8f92, 0xe9dcc0], run = (ax, at, a, c, out) => {
    const n = Math.round((c - a) / 3), l = (c - a) / n, H = 2.2;
    for (let i = 0; i < n; i++) {
      const m = a + (i + 0.5) * l, X = ax === 'x' ? m : at, Z = ax === 'x' ? at : m, ry = ax === 'x' ? (out > 0 ? 0 : Math.PI) : (out * Math.PI) / 2, k = (i * 7 + Math.round(at + 200)) % 9;
      b.at(X, G, Z, ry, () => {
        b.box(0, 0, 0, l, H, 0.12, { c: PAINT[(i + Math.round(at + 200)) % 6], t: 'corrugated', no: 'bew', ao0: 0.7, top: { t: 'plain' } });
        if (k === 2 || k === 6) b.quad([-1.4, 0.75, 0.09], [1.4, 0.75, 0.09], [1.4, 1.95, 0.09], [-1.4, 1.95, 0.09], { t: k === 2 ? 'graffiti_a' : 'graffiti_b', uv: [0, i % 2 ? 0 : 0.5, 1, i % 2 ? 0.5 : 1] }); else if (k === 4) b.quad([-1.4, 1.1, 0.09], [1.4, 1.1, 0.09], [1.4, 1.8, 0.09], [-1.4, 1.8, 0.09], { t: 'soon', uv: [0, (i % 4) / 4, 1, (i % 4) / 4 + 0.25], glow: 0.2 });
      });
      near.at(X, G, Z, ry, () => { near.box(0, 0, 0.1, l, 0.32, 0.1, { c: WHITE, t: 'dial', uv: [0.26, 0.02, 0.49, 0.23], no: 'bn' }); near.box(-l / 2, 0, 0, 0.2, H + 0.16, 0.24, { c: 0x9a6a3f, t: 'wood', no: 'b' }); near.bar([-l / 2, 1.6, -0.1], [-l / 2, 0, -1.1], 0.12, { c: 0x9a6a3f, ends: false }); });
    }
    const t = 0.08; ax === 'x' ? w.solid(a, G, at - t, c, G + H, at + t) : w.solid(at - t, G, a, at + t, G + H, c);
  };
  run('x', z1 - 0.4, x0 + 0.4, 30, 1); run('x', z1 - 0.4, 38, x1 - 0.4, 1); run('x', z0 + 0.4, x0 + 0.4, x1 - 0.4, -1); run('z', x0 + 0.4, z0 + 0.4, -74, -1); run('z', x0 + 0.4, -67, z1 - 0.4, -1); run('z', x1 - 0.4, z0 + 0.4, z1 - 0.4, 1);
  const gate = (x, z, ax, s) => { b.at(x, G, z, ax === 'x' ? 0 : Math.PI / 2, () => { b.box(0, 0, 0, 0.45, 2.7, 0.45, { c: YEL, bevel: 0.07, no: 'b' }); b.box(0, 2.7, 0, 0.6, 0.2, 0.6, { c: 0xd95c41, bevel: 0.06 }); void s; }); solidBox(w, x, G, z, 0.45, 2.8, 0.45); };
  gate(30, z1 - 0.4, 'x'); gate(38, z1 - 0.4, 'x'); gate(x0 + 0.4, -74, 'z'); gate(x0 + 0.4, -67, 'z');
  b.box(34, G + 4.1, z1 - 0.4, 8.9, 1.5, 0.3, { c: WOOD, t: 'wood', bevel: 0.06 }); for (const x of [30, 38]) b.box(x, G + 2.8, z1 - 0.4, 0.3, 2.8, 0.3, { c: WOOD, t: 'wood', no: 'b' }); w.solid(29.6, G + 4.1, z1 - 0.6, 38.4, G + 5.6, z1 - 0.2);
  for (const [f, z] of [[1, z1 - 0.23], [-1, z1 - 0.57]]) b.quad([34 - f * 2.6, G + 4.2, z], [34 + f * 2.6, G + 4.2, z], [34 + f * 2.6, G + 5.5, z], [34 - f * 2.6, G + 5.5, z], { t: 'soon', uv: [0, 0.5, 1, 0.75], glow: 0.35 });
  // raised gate leaves (open, folded inwards)
  for (const x of [30.3, 37.7]) { b.box(x, G + 0.15, z1 - 2.4, 0.1, 2, 3.6, { c: YEL, t: 'corrugated' }); w.solid(x - 0.06, G, z1 - 4.2, x + 0.06, G + 2.15, z1 - 0.6); }
  // cabins: two stacked + one, with outside stairs
  hut(b, w, 17, G, -59, 0x5c9ab8, 1.6); hut(b, w, 17, G + 2.8, -59, 0xe9dcc0, -1.6); hut(b, w, 17, G, -64.5, 0x62a878, 1.6);
  b.box(17, G + 2.7, -56.8, 6.3, 0.14, 1.5, { c: WOOD, t: 'wood' }); w.solid(13.85, G + 2.6, -57.55, 20.15, G + 2.84, -56.05); for (const x of [14, 20]) b.box(x, G, -56.15, 0.16, 2.7, 0.16, { c: STEEL, no: 'tb' }); b.box(17, G + 3.8, -56.1, 6.3, 0.12, 0.12, { c: ORANGE }); for (const x of [14, 16, 18, 20]) near.box(x, G + 2.84, -56.1, 0.1, 1, 0.1, { c: ORANGE, no: 'tb' });
  for (let i = 0; i < 7; i++) { const x = 23.2 - i * 0.44, h = (i + 1) * 0.385; b.box(x, G + h - 0.14, -56.8, 0.5, 0.14, 1.3, { c: STEEL, t: 'metal' }); w.solid(x - 0.25, G + h - 0.14, -57.45, x + 0.25, G + h, -56.15); } for (const z of [-57.4, -56.2]) b.bar([23.5, G + 0.1, z], [20.2, G + 2.75, z], 0.16, { c: STEEL });
  // loos in happy colours, skip, sand and gravel
  for (let i = 0; i < 2; i++) { const x = 24.5 + i * 1.7, c = i ? 0xd98a7c : 0x5fb3a1; b.box(x, G, -62.5, 1.35, 2.3, 1.35, { c, bevel: 0.1, no: 'b', ao0: 0.75 }); b.box(x, G + 2.3, -62.5, 1.5, 0.2, 1.5, { c: WHITE, bevel: 0.08 }); near.box(x, G + 0.15, -61.83, 0.95, 1.95, 0.08, { c: WHITE, bevel: 0.03 }); solidBox(w, x, G, -62.5, 1.35, 2.5, 1.35); }
  const heap = (x, z, a, h, c, t, s) => { b.blob(x, G - 0.05, z, a, h, a * 0.8, { half: true, lump: 0.16, seed: s, seg: 14, rings: 5, c, t, m: 3, ao0: 0.8 }); solidBox(w, x, G, z, a * 1.35, h * 0.5, a * 1.1); solidBox(w, x, G, z, a * 0.75, h * 0.88, a * 0.6); };
  heap(55, -60, 3.6, 2.3, 0xe6c488, 'sand', 3); heap(61.5, -58.5, 2.8, 1.7, 0xb3a796, 'rock', 8); heap(91, -104, 3.8, 2.4, 0xe0bb80, 'sand', 5); heap(17, -83, 3, 1.6, 0xa6764d, 'dirt', 2);
  excavator(b, w, 47.5, -62, 1.15);
  // cement mixer
  b.at(40, G, -71, -0.5, () => { b.box(0, 0.35, 0, 1.1, 0.16, 1.9, { c: 0xd2664b, bevel: 0.04 }); for (const s of [-1, 1]) { b.push().move(s * 0.62, 0.36, -0.6).rotZ(-s * Math.PI / 2); b.cyl(0, 0, 0, 0.36, 0.36, 0.18, { seg: 10, c: 0x4a4e55, cap: 'tb' }); b.pop(); b.bar([s * 0.5, 0.45, 0.2], [s * 0.62, 1.5, 0.1], 0.14, { c: 0xd2664b }); b.box(s * 0.4, 0, 0.8, 0.14, 0.4, 0.14, { c: 0xd2664b }); } b.push().move(0, 1.45, 0).rotX(0.65); b.lathe(0, -0.7, 0, [[0.05, 0], [0.5, 0.05], [0.78, 0.5], [0.78, 0.85], [0.45, 1.45], [0.5, 1.52]], { seg: 12, c: ORANGE }); b.disc(0, 0.76, 0, 0.44, { seg: 12, c: 0xa59b8c, t: 'concrete' }); b.pop(); }); solidBox(w, 40, G, -71, 1.3, 2, 1.5);
  // concrete pipes in a pyramid, steel beams, planks, pallets
  const pipe = (x, y, z, l) => { for (const q of [0, 1]) { b.push().move(x - l / 2, y, z).rotZ(-Math.PI / 2); if (!q) { b.cyl(0, 0, 0, 0.75, 0.75, l, { seg: 12, c: 0xc6bdad, t: 'concrete', cap: '' }); for (const [yy, d] of [[l, 0], [0, 1]]) b.disc(0, yy, 0, 0.75, { seg: 12, r0: 0.56, c: 0xd6cdbd, down: !!d }); for (const [yy, d] of [[l - 0.06, 0], [0.06, 1]]) b.disc(0, yy, 0, 0.57, { seg: 10, c: 0x5d5850, down: !!d }); } b.pop(); } };
  for (const [z, y] of [[-71.5, 0.75], [-70, 0.75], [-68.5, 0.75], [-70.75, 2.05], [-69.25, 2.05]]) pipe(82, G + y, z, 5); solidBox(w, 82, G, -70, 5, 1.45, 4.5); solidBox(w, 82, G + 1.45, -70, 5, 1.3, 3);
  for (let i = 0; i < 5; i++) b.box(91 + (i % 3) * 0.55 + (i > 2 ? 0.27 : 0), G + (i > 2 ? 0.47 : 0.05), -66, 0.42, 0.42, 9, { c: i % 2 ? 0xb5523c : 0xc4713f, t: 'metal', no: 'b' }); solidBox(w, 91.55, G, -66, 1.7, 0.85, 9);
  const pallets = (x, z, n, load) => { for (let i = 0; i < n; i++) { b.box(x, G + i * 0.3 + 0.12, z, 1.8, 0.14, 1.6, { c: i % 2 ? WOOD : 0xcf9d63, t: 'wood' }); for (const q of [-0.65, 0, 0.65]) near.box(x, G + i * 0.3, z + q, 1.7, 0.13, 0.2, { c: 0x8f6238 }); } const y = G + n * 0.3; if (load) b.box(x, y, z, 1.5, 1.1, 1.35, { c: load, t: load === BRICK ? 'brick' : 'plain', bevel: 0.06, no: 'b' }); solidBox(w, x, G, z, 1.8, n * 0.3 + (load ? 1.1 : 0), 1.6); };
  pallets(70, -62, 1, BRICK); pallets(72.4, -62.3, 1, BRICK); pallets(74.8, -61.8, 1, 0xd9cfbb); pallets(70.6, -59.4, 4, 0); pallets(73.4, -59.2, 2, 0); pallets(26, -103, 1, BRICK); pallets(26, -100.6, 3, 0); pallets(85, -92, 1, 0xd9cfbb); pallets(85, -89.5, 1, BRICK); pallets(52, -72.5, 1, BRICK);
  for (let i = 0; i < 4; i++) b.box(64, G + i * 0.2, -73.6, 5 - i * 0.2, 0.17, 1.4 - i * 0.12, { c: i % 2 ? 0xd8a466 : WOOD, t: 'wood', no: 'b' }); solidBox(w, 64, G, -73.6, 5, 0.77, 1.4);
  // skip full of rubble
  b.box(91.5, G + 0.1, -56.5, 4.2, 1.35, 2.2, { c: YEL, t: 'metal', bevel: 0.12, no: 'b', ao0: 0.7 }); b.blob(91.5, G + 1.35, -56.5, 1.8, 0.55, 0.9, { half: true, lump: 0.3, seed: 4, seg: 9, rings: 3, c: 0xb9a78f, t: 'rock', m: 2 }); solidBox(w, 91.5, G, -56.5, 4.2, 1.6, 2.2);
  // light tower
  for (const [x, z, ry] of [[80.5, -59, -0.6], [21, -93, 1.2]]) { b.box(x, G, z, 1.4, 0.9, 1.4, { c: ORANGE, bevel: 0.14, no: 'b' }); b.box(x, G + 0.9, z, 0.22, 5.6, 0.22, { c: STEEL, no: 'b' }); b.at(x, G + 6.4, z, ry, () => { for (const a of [-0.7, 0.7]) { b.box(a, 0, 0.1, 1.2, 0.85, 0.3, { c: 0x5c626a, bevel: 0.06 }); b.quad([a - 0.48, 0.12, 0.27], [a + 0.48, 0.12, 0.27], [a + 0.48, 0.73, 0.27], [a - 0.48, 0.73, 0.27], { c: 0xfff0c0, glow: 0.9 }); } }); solidBox(w, x, G, z, 1.4, 0.9, 1.4); w.solid(x - 0.13, G, z - 0.13, x + 0.13, G + 7.2, z + 0.13); }
  const P = (n, x, z, ry = 0, s = 1) => w.put(n, x, G, z, ry, s);
  for (const [x, z] of [[43.5, -66.5], [51, -66.8], [29.3, -57], [38.8, -57], [12.8, -75.6], [79, -74.5]]) P('cone', x, z); P('barrier', 47.5, -67.6); P('barrier', 79.5, -63.5, 1.2); P('barrier', 33, -82, 0); P('barrel', 24, -68.5); P('barrel', 24.8, -67.8, 1); P('barrel', 25, -69, 2); P('barrel', 83, -98); P('barrel', 83.9, -98.5, 1); P('crate_stack', 94, -90, 0.3); P('crate', 22, -70.5, 0.5); P('crate', 88, -60.5, 0.2); P('crate_stack', 14, -104); 
  P('bush', 96.5, -112, 1); P('bush', 97.6, -109, 2, 0.8); P('tree_small', 15.5, -111, 1, 1.1); P('fern', 18, -112.5); P('palm', 96, -98, 1, 0.85); P('fern', 97, -95.5, 2); P('bush', 13.5, -90, 1, 0.9); P('rock_small', 31, -109, 1); P('rock_small', 74.5, -67, 2); P('palm_small', 13.2, -54.2, 1);
}

export { frame, crane, yard, scaffold };
export function build(w) {
  const b = w.base(CX, CZ), n = w.near(CX, CZ);
  yard(b, n, w); frame(b, n, w); scaffold(b, n, w); crane(b, n, w);
  // hoist cage on the south face, riding a small mast
  const x = 63.2, z = Z1 + 0.35; for (const q of [-0.3, 0.3]) b.box(x + q, G, z, 0.14, TOP - G + 2, 0.14, { c: YEL_D, no: 'b' }); for (let y = 1; y < TOP + 1; y += 0.9) n.box(x, y, z, 0.6, 0.1, 0.1, { c: YEL_D, no: 'ew' });
  b.box(x, G + 2 * FH, z + 1.1, 2.2, 2.3, 1.7, { c: YEL, t: 'corrugated', bevel: 0.1 }); b.box(x, G + 2 * FH + 2.3, z + 1.1, 2.4, 0.18, 1.9, { c: 0xd95c41, bevel: 0.06 }); n.box(x, G + 2 * FH + 0.8, z + 1.97, 1.5, 1.1, 0.06, { c: 0x86bcd3 }); w.solid(x - 1.1, G + 2 * FH, z + 0.25, x + 1.1, G + 2 * FH + 2.48, z + 1.95); w.solid(x - 0.37, G, z - 0.07, x + 0.37, TOP + 2, z + 0.07);
}
