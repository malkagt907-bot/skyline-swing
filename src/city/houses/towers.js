// The tall half of the city (x >= 0): about 100 towers in 8 families, each with several shapes, so no two neighbours look alike.
// Every tower = shops + a wide podium (street wall) + a slimmer tower with ledges you can climb + its own crown.
import { buildGiantTower } from '../../island/mods/giantTower.js';
import { Tower, Y, F, SH, VARY, rect, notched, chamfer, rounded, ellipse } from './towerParts.js';
import { mix, CREAM, GOLD, COPPER, STEEL, WHITE, DARK, inset, W, D, cu, cv, lerp, tall, podium, roofTop, belts, terrace, CROWN, wedge, garden, STONES, BRICKS, GLASSES } from './towerShapes.js';
import { storefront, fireEscape, kindOf, comingSoon, face } from './buildingKit.js';

export function build(w) {
  if (w.L.ANCHOR) buildGiantTower(w);
  const lots = w.L.LOTS.filter((l) => l.district === 'high' || l.district === 'downtown'), count = {};
  let done = 0; for (const l of lots) { if (++done % 8 === 0) w.tidy?.();
    const party = []; for (const o of w.L.LOTS) if (o !== l && Math.min(o.z1, l.z1) - Math.max(o.z0, l.z0) > 1) { if (Math.abs(o.x1 - l.x0) < 0.05) party.push(l.x0); if (Math.abs(o.x0 - l.x1) < 0.05) party.push(l.x1); }
    const front = l.fronts.includes('s') ? 's' : l.fronts.includes('n') ? 'n' : l.fronts[0], t = new Tower(w, l, front, party);
    const has = (u) => { const x = t.p(u, 0)[0]; return party.some((q) => Math.abs(q - x) < 0.05); }, left = has(0), right = has(t.W);
    const old = l.family === 'brick' || l.family === 'plaster', k = (count[l.family] = (count[l.family] || 0) + 1) - 1, c = {
      l, t, k, r: w.L.rng(l.seed), n: l.floors, h: l.h, left, right,
      R: [left ? 0 : 0.5, 0.5, t.W - (right ? 0 : 0.5), t.D - 0.5],          // trim may stick out to the lot line; flush with neighbours
      su: t.W >= 17 ? 2.7 : t.W >= 14 ? 2.1 : 1.5, sf: t.D > 24 ? 3.4 : 2.5, u0: Math.floor(w.L.rng(l.seed + 1)() * 90),
    };
    c.wall = l.family === 'brick' ? BRICKS[k % 6] : old ? mix(l.paint, WHITE, 0.25) : STONES[(k + l.family.length) % 6]; c.trim = mix(c.wall, old ? CREAM : WHITE, old ? 0.8 : 0.62); c.skin = GLASSES[(k + (l.family === 'slant' ? 2 : 0)) % 5];
    FAMILY[l.family](c); ground(c);
  }
}

const old = (l) => l.family === 'brick' || l.family === 'plaster';
/** Entrance hall: warm glass wall, a portal two floors high, a canopy, doors and planters. */
function lobby(c, r, s) {
  const { t, l } = c, f = face(t.w, r, s), L = f.len, m = L / 2, hw = Math.min(L * 0.28, 5.4), H = SH + F, tr = c.trim, met = c.k % 2 ? GOLD : 0x5c6b74, g = { t: 'tw_lobby', c: tr }, nb = Math.max(1, Math.round(L / 3)), nh = Math.round((hw * 2) / 3); void l;
  f.at('base', (b) => {
    b.quad([0, 0, 0], [L, 0, 0], [L, SH, 0], [0, SH, 0], { ...g, uv: [0, 0, nb, 0.58], ao0: 0.9, glow: 0.22 }); b.quad([m - hw, SH, 0.1], [m + hw, SH, 0.1], [m + hw, H - 0.5, 0.1], [m - hw, H - 0.5, 0.1], { ...g, uv: [0, 0.58, nh, 1] });
    for (const k of [-1, 1]) b.box(m + k * (hw + 0.5), 0, 0.23, 1, H, 0.46, { t: 'stone', c: tr, no: 'bn', ao0: 0.8 }); b.box(m, H - 0.6, 0.24, hw * 2 + 2.3, 1, 0.48, { t: 'stone', c: tr, no: 'n' }); b.box(m, H + 0.12, 0.26, hw * 2 + 2.4, 0.22, 0.5, { c: met, t: 'metal', no: 'n' });
    b.box(m, 3.35, 0.75, hw * 2 - 0.3, 0.34, 1.5, { c: met, t: 'metal', no: 'n' });
  });
  f.at('near', (b) => { for (let i = 0; i <= nb; i++) { const x = Math.min(L - 0.1, Math.max(0.1, (L * i) / nb)); if (Math.abs(x - m) > hw + 0.9) b.box(x, 0, 0.07, 0.16, SH - 0.2, 0.16, { c: met, t: 'metal', no: 'nbt' }); } for (const [x0, x1] of [[0, m - hw - 1], [m + hw + 1, L]]) if (x1 - x0 > 1) for (const [y, h] of [[0, 0.35], [3.05, 0.12]]) b.box((x0 + x1) / 2, y, 0.08, x1 - x0, h, 0.18, { c: met, t: 'metal', no: 'nb' }); });      // frames in front of the hall windows
  for (const k of [-1, 1]) f.solid(m + k * (hw + 0.5) - 0.5, 0, 0, m + k * (hw + 0.5) + 0.5, H, 0.46); f.solid(m - hw - 1.15, H - 0.6, 0, m + hw + 1.15, H + 0.4, 0.48); f.solid(m - hw + 0.15, 3.35, 0, m + hw - 0.15, 3.69, 1.5);
  f.at('near', (b) => {
    b.quad([m - 1.5, 0, 0.05], [m + 1.5, 0, 0.05], [m + 1.5, 3.3, 0.05], [m - 1.5, 3.3, 0.05], { t: 'shop_door', c: met, uv: [0, 0, 1, 0.8] }); b.box(m, 3.27, 0.75, hw * 2 - 1.2, 0.08, 0.5, { c: 0xffe6b0, glow: 0.9, no: 'tn' });
    for (const k of [-1, 1]) { const x = m + k * (hw - 0.9); b.box(x, 0, 0.45, 1.3, 0.6, 0.7, { t: 'stone', c: tr, no: 'bn', ao0: 0.7 }); b.box(x, 0.55, 0.45, 1.2, 0.75, 0.62, { t: 'leaf', c: 0x7db24e, bevel: 0.22, no: 'b', ao0: 0.6 }); }
  });
  for (const k of [-1, 1]) f.solid(m + k * (hw - 0.9) - 0.65, 0, 0, m + k * (hw - 0.9) + 0.65, 1.2, 0.8);
}

/** Side walls at street level: windows, back doors and pillars, with a wall lamp now and then. */
function sideWall(c, x0, z0, x1, z1) {
  const { t } = c, L = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / L, dz = (z1 - z0) / L, nx = -dz, nz = dx, n = Math.max(1, Math.round(L / 3.2)), at = (s, o = 0) => [x0 + dx * s + nx * o, z0 + dz * s + nz * o], col = mix(c.wall, c.trim, 0.25), k = c.l.id, a = Math.atan2(nx, nz);
  for (let i = 0; i < n; i++) { const p = at((L * i) / n), q = at((L * (i + 1)) / n), door = (i + k) % 6 === 2 && n > 2, tile = door ? 'door_yard' : (i + k) % 6 === 5 ? 'brick' : 'win_yard'; t.b.quad([p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], SH, q[1]], [p[0], SH, p[1]], tile === 'brick' ? { t: 'brick', c: col, ao0: 0.7 } : { t: tile, c: col, uv: [i, 0, i + 1, 1], ao0: 0.72 }); }
  if (L < 5) return; const m = at(L / 2, 0.16); t.b.at(m[0], 0, m[1], a, () => { t.b.box(0, 0, 0, L, 0.55, 0.3, { t: 'stone', c: c.trim, no: 'nb', ao0: 0.7 }); });
  for (let i = 0; i <= n; i += 2) { const s = Math.min(L - 0.3, Math.max(0.3, (L * i) / n)), p = at(s, 0.12); t.b.at(p[0], 0, p[1], a, () => { t.b.box(0, 0, 0, 0.55, SH - 0.2, 0.26, { t: 'stone', c: c.trim, no: 'nbt', ao0: 0.8 }); }); if (i % 4 === 2) { const q = at(s, 0.42), b = t.w.near(q[0], q[1]); b.at(q[0], 0, q[1], a, () => { b.box(0, 2.75, 0, 0.3, 0.42, 0.3, { c: 0xffdf9a, glow: 0.5 }); b.box(0, 3.17, -0.04, 0.42, 0.1, 0.42, { c: 0x33383d }); }); (t.w.data.lights = t.w.data.lights || []).push({ x: q[0] + nx * 0.6, y: 2.9, z: q[1] + nz * 0.6, floor: 0, reach: 6, power: 0.7, color: [1, 0.62, 0.28], halo: 0.7 }); } }
}
/** Ground floor: shops on the streets, windows and back doors to the alleys. */
function ground(c) {
  const { t, l, pod } = c, a = t.p(c.R[0], c.R[1]), b = t.p(c.R[2], c.R[3]), r = { x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), z0: Math.min(a[1], b[1]), z1: Math.max(a[1], b[1]) };
  t.solidPoly(pod.P, 0, SH, 9); t.belt(pod.P, SH - 0.22, 0.42, 0.3, { c: c.trim, t: 'stone' });
  if (pod.curved) {
    t.walls(pod.P, 0, SH, { t: 'shop_b', c: [0x3f6f72, 0x8a4b33, 0x4c6a86][c.k % 3], floors: 1, u0: c.u0, ao0: 0.8 });
    if (l.comingSoon) comingSoon(t.w, r, t.front, t.W / 2, 3.46, { w: 4.4, k: c.k });
    return;
  }
  const hall = !old(l) && !l.comingSoon && pod.np > 2 && !(l.family === 'deco' && c.k % 2);
  l.fronts.forEach((s, i) => hall && s === t.front ? lobby(c, r, s) : storefront(t.w, r, s, { seed: (l.seed % 9999) + i, soon: l.comingSoon && i === 0, trim: c.trim, wall: c.wall, aptEvery: 2, signs: i === 0 }));
  for (const s of 'nsew') { if (l.fronts.includes(s) || kindOf(l, s) === 'party') continue; const [x0, z0, x1, z1] = { s: [r.x0, r.z1, r.x1, r.z1], n: [r.x1, r.z0, r.x0, r.z0], e: [r.x1, r.z1, r.x1, r.z0], w: [r.x0, r.z0, r.x0, r.z1] }[s]; sideWall(c, x0, z0, x1, z1); }
  if ((l.family === 'brick' || l.family === 'plaster') && l.id % 2) { const s = l.fronts[0], len = s === 'n' || s === 's' ? r.x1 - r.x0 : r.z1 - r.z0; if (len > 11 && !c.court) fireEscape(t.w, r, s, len * (c.k % 2 ? 0.3 : 0.7), { y0: SH + F, n: Math.max(2, Math.min(5, pod.np - 2)) }); }
}

const FAMILY = {
  // -------------------------------------------------------------- stone towers with setbacks and metal crowns
  deco(c) {
    const { t, k, r } = c, np = 4 + Math.floor(r() * 3), col = [GOLD, GOLD, COPPER, GOLD, STEEL][k % 5], tile = k % 4 === 3 ? 'win_stone' : 'win_deco', pier = { w: 0.75, d: 0.28, step: 2, min: 4 };
    podium(c, np, 'win_stone', { pier: { w: 1, d: 0.3, step: 2, min: 4 } });
    let R = inset(c.R, c.su, c.sf), y = Y(np); terrace(c, y, c.R, R[1]);
    const gold = (P, y1) => t.belt(P, y1 - 1.15, 0.28, 0.34, { c: GOLD, t: 'metal' });
    const cuts = W(R) > 9.5 ? [0.62, 0.84, 1] : [0.7, 1], e = Math.min(1.1, W(R) * 0.12);
    cuts.forEach((f, i) => {
      const y1 = Y(tall(c, f)), last = i === cuts.length - 1;
      const Pt = t.tier(notched(...R, e), y, y1, { t: tile, c: c.wall, trim: c.trim, pier, u0: c.u0 + i, rim: { ch: 0.8, rh: last ? 0.8 : 0.55, out: 0.42 }, reg: !last, free: false }); gold(Pt, y1);
      if (W(R) > 8 && !last) {            // raised glass centre bay, one step higher than the shoulders
        const b = W(R) * 0.21, y2 = Math.min(y1 + F * 3, c.h - F);
        for (const s of [0, 1]) { const v = s ? R[3] : R[1], P = t.poly(rect(cu(R) - b, s ? v - 2.2 : v - 0.5, cu(R) + b, s ? v + 0.5 : v + 2.2)); t.walls(P, y, y2, { t: 'tw_bronze', c: 0xf6e2c6, bay: 2.4, vary: VARY, u0: c.u0, minBay: 2.9 }); t.piers(P, y, y2 + 0.9, { w: 0.7, d: 0.22, step: 'ends', min: 3, c: c.trim, cap: true }); t.b.poly(P, y2, { t: 'metal', c: col }); t.solidPoly(P, y, y2); }
      }
      y = y1; if (!last) R = inset(R, Math.min(1.9, W(R) * 0.15), Math.min(2.6, D(R) * 0.16));
    });
    [CROWN.pyramid, CROWN.dome, CROWN.ziggurat, CROWN.pyramid, CROWN.fins][k % 5](c, inset(R, 0.5), y, col);
  },

  // -------------------------------------------------------------- matte blue glass, five shapes
  glass(c) {
    const { t, k, r } = c, np = 3 + Math.floor(r() * 3), sk = c.skin, y0 = Y(np);
    c.trim = mix(sk.f, WHITE, 0.45); podium(c, np, ['win_office', 'tw_grid', 'win_stone'][k % 3], { c: k % 3 === 2 ? c.wall : mix(sk.f, WHITE, 0.5), trim: c.trim });
    const R = inset(c.R, c.su, c.sf); terrace(c, y0, c.R, R[1]); void t;
    GLASS[k % 6](c, R, y0, np, { t: sk.t, c: sk.c, f: sk.f, vary: VARY, u0: c.u0, ao0: 0.8 });
  },

  // -------------------------------------------------------------- diagonal roofs
  slant(c) {
    const { t, k, r } = c, np = 3 + Math.floor(r() * 3), y0 = Y(np), solid = k % 3 === 2, o = { t: solid ? 'tw_grid' : c.skin.t, c: solid ? mix(c.wall, WHITE, 0.3) : c.skin.c, frame: solid ? c.trim : c.skin.f };
    podium(c, np, k % 2 ? 'win_stone' : 'win_office');
    const R = inset(c.R, c.su, c.sf), drop = Math.min(c.h - y0 - 12, 13 + r() * 5), H = c.h; terrace(c, y0, c.R, R[1]);
    if (k % 4 === 0) wedge(c, R, y0, H - drop, H, 'v', o);
    else if (k % 4 === 1) {                              // two blades, back to back
      const m = cv(R) - D(R) * 0.06; wedge(c, [R[0], R[1], R[2], m - 0.9], y0, H - drop * 1.5, H - drop * 0.5, 'v', o); wedge(c, [R[0] + 0.6, m + 0.9, R[2] - 0.6, R[3]], y0, H, H - drop * 0.8, 'v', o);
      t.box(R[0] + 1.2, m - 1, R[2] - 1.2, m + 1, y0, H - drop * 0.5 - 2, { t: 'metal', c: DARK, no: 'fkb' }, t.b, true);
    } else if (k % 4 === 2) { const up = r() < 0.5; wedge(c, R, y0, up ? H - drop : H, up ? H : H - drop, 'u', o); }
    else {                                               // ski slope: the front wall leans back from the terrace to the top
      const top = Math.max(5, D(R) * 0.3), vt = R[3] - top, yb = y0 + (H - y0) * 0.3, n = Math.max(14, Math.round((H - yb) / 1.5)), side = [[R[1], y0], [R[3], y0], [R[3], H], [vt, H], [R[1], yb]], g = { t: o.t, c: o.c, vary: VARY, ao0: 0.8, u0: c.u0 };
      for (const u of [R[0], R[2]]) t.panel(side.map(([q, y]) => t.P3(u, q, y)), t.P3(cu(R), cv(R), y0), g);
      const wall = (u0, v0, u1, v1, ya, yc) => { const a = t.p(u0, v0), b = t.p(u1, v1); t.b.facade(a[0], a[1], b[0], b[1], ya, yc, g); };
      wall(R[0], R[1], R[2], R[1], y0, yb); wall(R[2], R[3], R[0], R[3], y0, H);
      t.panel([t.P3(R[0], R[1], yb), t.P3(R[2], R[1], yb), t.P3(R[2], vt, H), t.P3(R[0], vt, H)], t.P3(cu(R), R[3], y0), { ...g, ao0: 1 });
      for (const u of [R[0] + 0.1, R[2] - 0.1, cu(R)]) t.b.bar(t.P3(u, R[1], yb), t.P3(u, vt, H), 0.6, { c: o.frame, ends: false });
      for (let i = 0; i < n; i++) t.solid(R[0], lerp(R[1], vt, (i + 0.5) / n), R[2], R[3], i ? lerp(yb, H, i / n) : y0, lerp(yb, H, (i + 1) / n));
      const q = [R[0], vt, R[2], R[3]], P = t.poly(rect(...q)); t.b.poly(P, H, { t: 'rooftar', c: 0xc5c0b4 }); t.coping(P, H, { ch: 0.4, rh: 0.6, out: 0.25, c: o.frame, t: 'plain' }); t.reg(q, H, 'roof');
    }
  },

  // -------------------------------------------------------------- slender, ends in a tall needle
  spire(c) {
    const { t, k, r } = c, v = k % 3, np = 4 + Math.floor(r() * 2), col = [STEEL, GOLD, COPPER][v], wall = v === 0 ? 0xf6f8f4 : v === 1 ? 0xf2e3c4 : 0xb4c6d6; c.wall = v === 1 ? wall : c.wall;
    podium(c, np, 'win_stone', { pier: { w: 0.9, d: 0.28, step: 2, min: 4 } });
    let R = inset(c.R, c.su, c.sf + 1), y = Y(np); const s = Math.min(D(R), W(R) * 1.3); R = [R[0], cv(R) - s / 2, R[2], cv(R) + s / 2]; terrace(c, y, c.R, R[1]);
    [0.5, 0.74, 0.9, 1].forEach((f, i) => {
      const y1 = Y(Math.max(np + 2 + i, tall(c, f))), e = W(R) * (0.12 + i * 0.045);
      t.tier(chamfer(...R, e), y, y1, { t: v ? 'win_deco' : 'tw_teal', c: wall, trim: v ? c.trim : WHITE, bay: 2.3, minBay: 1.4, strips: 5, u0: c.u0 + i, rim: { ch: 0.7, rh: 0.5, out: 0.35 }, pier: v ? { w: 0.55, d: 0.22, step: 2, min: 3 } : { w: 0.6, d: 0.35, step: 'ends', min: 3, t: 'plain' }, reg: i < 3, free: false });
      y = y1; if (i < 3) R = inset(R, W(R) * 0.1);
    });
    if (v === 1) return CROWN.dome(c, R, y, GOLD);
    const m = Math.min(W(R), D(R)) / 2, [x, z] = t.p(cu(R), cv(R));
    t.b.lathe(x, y, z, [[m * 0.92, 0], [m * 0.8, 3], [m * 0.46, 8], [m * 0.2, 13]], { seg: 8, flat: true, t: 'metal', c: col, ao0: 0.85 }); t.b.lathe(x, y, z, [[m * 0.5, 7.6], [m * 0.62, 8], [m * 0.46, 8.5]], { seg: 8, c: c.trim });
    for (const [h, a, b] of [[0.62, 0, 4], [0.45, 4, 8], [0.26, 8, 13]]) t.solid(cu(R) - m * h, cv(R) - m * h, cu(R) + m * h, cv(R) + m * h, y + a, y + b);
    t.needle(cu(R), cv(R), y + 12.8, 13, 0.42, { gold: GOLD });
  },

  // -------------------------------------------------------------- round and curved
  round(c) {
    const { t, k, r } = c, v = k % 4, np = 2 + Math.floor(r() * 3), y0 = Y(np), band = mix(c.trim, WHITE, 0.4), gl = v !== 0, tile = gl ? c.skin.t : 'win_office', wall = gl ? c.skin.c : c.wall, turn = t.front === 'w' || t.front === 'e';
    const drum = (R, ya, yb, step, seg) => {
      const P = t.poly(ellipse(cu(R), cv(R), W(R) / 2, D(R) / 2, seg)), [x, z] = t.p(cu(R), cv(R)), rx = (turn ? D(R) : W(R)) / 2, rz = (turn ? W(R) : D(R)) / 2, o = { seg, rx, rz }, q = 1 + 0.35 / rx;
      t.b.lathe(x, ya, z, [[1, 0], [1, yb - ya]], { ...o, t: tile, c: wall, bays: Math.round((Math.PI * (rx + rz)) / 3), floors: Math.round((yb - ya) / F), vary: VARY, ao0: 0.82 }); t.solidPoly(P, ya, yb, 7);
      for (let y = ya + step * F; y < yb - 2; y += step * F) t.b.lathe(x, y - 0.3, z, [[1, 0], [q, 0], [q, 0.6], [1, 0.6]], { ...o, flat: true, c: band });
      t.b.poly(P, yb, { t: 'rooftar', c: 0xc5beb0 }); t.coping(P, yb, { ch: 0.5, rh: 0.6, out: 0.4, c: band, t: 'plain' });
    };
    if (v === 0) {                                       // full drum on a podium, smaller drum on top
      podium(c, np, 'win_stone'); const R = inset(c.R, Math.min(c.su, 1.4), c.sf), a = tall(c, 0.82), q = inset(R, W(R) * 0.16, D(R) * 0.16); terrace(c, y0, c.R, R[1] + 1);
      drum(R, y0, Y(a), 3, 24); t.reg(q, Y(a), 'ledge', false); drum(q, Y(a), c.h, 9, 18); t.reg(inset(q, W(q) * 0.16, D(q) * 0.16), c.h, 'roof');
    } else if (v === 3) {                                // three rounded slabs, each smaller
      podium(c, np, 'tw_balcony', { c: WHITE }); let R = inset(c.R, c.su * 0.8, c.sf), y = y0; terrace(c, y0, c.R, R[1]);
      [0.55, 0.8, 1].forEach((f, i) => { const y1 = Y(tall(c, f)), P = t.tier(rounded(...R, Math.min(W(R) * 0.42, 5), 4), y, y1, { t: tile, c: wall, trim: band, minBay: 0.4, bay: 2, strips: 7, u0: c.u0, rim: { ch: 0.5, rh: 0.6, out: 0.4, t: 'plain' }, reg: i < 2 ? inset(R, 2) : false, free: false }); belts(c, P, Math.round((y - SH) / F) + 3, Math.round((y1 - SH) / F), 4, { c: band, h: 0.55, out: 0.32 }); if (i === 2) roofTop(c, inset(R, 1.5), y1); y = y1; R = [R[0] + 0.9, R[1] + 3, R[2] - 0.9, R[3] - 1]; });
    } else {                                             // street side is one big curve from the pavement up
      const R = c.R, bow = Math.min(6.5, W(R) * 0.42), pts = [], a = tall(c, v === 1 ? 0.72 : 1); for (let i = 0; i <= 12; i++) { const q = Math.PI * (1 - i / 12); pts.push([cu(R) + (Math.cos(q) * W(R)) / 2, R[1] + bow - Math.sin(q) * bow]); } pts.push([R[2], R[3]], [R[0], R[3]]);
      const P = t.poly(pts); t.walls(P, SH, Y(a), { t: tile, c: wall, vary: VARY, u0: c.u0, bay: 2.6, minBay: 0.9, ao0: 0.85 }); t.solidPoly(P, SH, Y(a), 9); t.b.poly(P, Y(a), { t: 'rooftar', c: 0xc5beb0 }); t.coping(P, Y(a), { ch: 0.6, rh: 0.65, out: 0.4, c: band, t: 'plain' }); belts(c, P, 3, a, 3, { c: band, h: 0.6, out: 0.38 }); c.pod = { P, np: 2, curved: true };
      if (v === 2) return roofTop(c, [R[0] + 1, R[1] + bow * 0.6, R[2] - 1, R[3]], c.h);
      const q = [R[0] + c.su, R[1] + bow + 1.5, R[2] - c.su, R[3] - 2.5]; t.reg([R[0] + 2, R[1] + 2, R[2] - 2, q[1] - 0.5], Y(a), 'ledge', false); terrace(c, Y(a), [R[0] + 2.4, R[1] + 2.4, R[2] - 2.4, R[3]], q[1]); t.tier(rect(...q), Y(a), c.h, { t: tile, c: wall, trim: band, u0: c.u0 }); roofTop(c, q, c.h);
    }
  },

  // -------------------------------------------------------------- stone or concrete offices, six shapes
  office(c) {
    const { t, k, r } = c, v = k % 6, np = 3 + Math.floor(r() * 3), y0 = Y(np), wall = v === 2 || v === 5 ? 0xf3f2ee : c.wall, o = { c: wall, trim: c.trim, u0: c.u0 }, R = inset(c.R, c.su, c.sf);
    if (v === 1) return residential(c);
    podium(c, np, v === 5 ? 'tw_grid' : v > 2 ? 'win_office' : 'win_stone', { c: wall, pier: v ? undefined : { w: 1, d: 0.35, step: 1, min: 4 } }); terrace(c, y0, c.R, R[1]);
    if (v === 0) { belts(c, t.tier(rect(...R), y0, c.h, { ...o, t: 'win_stone', pier: { w: 0.8, d: 0.35, step: 1, min: 4 }, rim: { ch: 2.6, rh: 1, out: 0.42, th: 0.5 } }), np + 6, c.n - 3, 7, { h: 0.7, out: 0.46, c: mix(c.trim, 0xffffff, 0.5) }); roofTop(c, R, c.h); }
    else if (v === 2) {                                  // two slabs, one higher, dark slot between
      const m = cv(R), a = tall(c, 0.74), A = [R[0], R[1], R[2] - 1.6, m - 0.8], B = [R[0] + 1.2, m + 0.8, R[2], R[3]];
      t.box(R[0] + 2, m - 1, R[2] - 2, m + 1, y0, Y(a) - 2, { t: 'metal', c: DARK, no: 'fkb' }, t.b, true); t.tier(rect(...A), y0, Y(a), { ...o, t: 'win_office' }); roofTop(c, A, Y(a), false); belts(c, t.tier(rect(...B), y0, c.h, { ...o, t: 'tw_grid', rim: { ch: 1.4, rh: 0.8, out: 0.4 } }), np + 5, c.n - 2, 6, { h: 0.6, out: 0.42 }); roofTop(c, B, c.h);
    } else if (v === 3) {                                // cross-shaped, glass corners that stop lower
      const e = W(R) * 0.2, g = D(R) * 0.18, a = tall(c, 0.8), q = inset(R, 0.7); belts(c, t.tier(notched(...R, e, g), y0, c.h, { ...o, t: 'win_stone', minBay: 1.2, rim: { ch: 0.9, rh: 0.8, out: 0.35 } }), np + 6, c.n - 3, 7, { h: 0.6, out: 0.42 });
      for (const [a0, b0, a1, b1] of [[q[0], q[1], R[0] + e, R[1] + g], [R[2] - e, q[1], q[2], R[1] + g], [q[0], R[3] - g, R[0] + e, q[3]], [R[2] - e, R[3] - g, q[2], q[3]]]) { const P = t.poly(rect(a0, b0, a1, b1)); t.walls(P, y0, Y(a), { t: k % 4 ? 'tw_teal' : 'tw_bronze', c: 0xf6f0e4, vary: VARY, minBay: 1, bay: 2 }); t.b.poly(P, Y(a), { t: 'concrete', c: c.trim }); t.solidPoly(P, y0, Y(a)); }
      roofTop(c, [R[0] + e, R[1], R[2] - e, R[3]], c.h);
    } else if (v === 4) {                                // steps down towards the street, a garden on every step
      let y = y0, q = [c.R[0] + c.su * 0.7, R[1], c.R[2] - c.su * 0.7, R[3]];
      [0.5, 0.75, 1].forEach((f, i) => { const y1 = Y(tall(c, f)); t.tier(rect(...q), y, y1, { ...o, t: 'tw_grid', rim: { ch: 0.8, rh: 0.7, out: 0.4 }, reg: i < 2, free: false }); if (i === 2) roofTop(c, q, y1); else { const nx = [q[0], q[1] + D(q) * 0.22, q[2], q[3]]; garden(c, [q[0] + 1, q[1] + 0.9, q[2] - 1, nx[1] - 1.2], y1); q = nx; } y = y1; });
    } else {                                             // plain shaft with an open frame on top
      const top = c.n - 2, q = inset(R, 2); belts(c, t.tier(rect(...R), y0, Y(top), { ...o, t: 'tw_grid', pier: { w: 0.7, d: 0.4, step: 3, min: 4, c: 0xf3f2ee, t: 'plain' }, reg: R, kind: 'roof', free: false }), np + 4, top - 1, 5, { c: 0xf3f2ee, h: 0.55, out: 0.42 }); t.box(...q, Y(top), Y(top) + 3, { t: 'metal', c: STEEL, no: 'b' }, t.b, true);
      for (const [u, s] of rect(...inset(R, 0.4))) t.box(u - 0.4, s - 0.4, u + 0.4, s + 0.4, Y(top), c.h - 0.6, { c: c.trim, t: 'concrete', no: 'tb' }, t.b, true);
      for (const a of [[R[0], R[1], R[2], R[1] + 0.9], [R[0], R[3] - 0.9, R[2], R[3]], [R[0], R[1] + 0.9, R[0] + 0.9, R[3] - 0.9], [R[2] - 0.9, R[1] + 0.9, R[2], R[3] - 0.9]]) t.box(...a, c.h - 0.6, c.h + 0.4, { c: c.trim, t: 'concrete' }, t.b, true);
    }
  },
  brick(c) { apartments(c, 'win_brick', 'win_arch'); },
  plaster(c) { if (c.k % 2) apartments(c, 'win_plaster', 'win_balcony'); else residential(c); },
};

const GLASS = [
  // slim tower: four corner fins higher than the roof, ledges, a crown that steps back
  (c, R, y0, np, g) => {
    const t = c.t, w = Math.min(W(R), Math.max(12, Math.min(23, c.h / 6))), d = Math.min(D(R), w * 1.45), q = [cu(R) - w / 2, R[1], cu(R) + w / 2, R[1] + d], a = Math.max(np + 2, tall(c, 0.86)), q2 = inset(q, Math.min(2.4, w * 0.13)), P = t.tier(rect(...q), y0, Y(a), { ...g, trim: g.f, rim: { ch: 0.7, rh: 0.6, out: 0.45, t: 'plain' }, pier: { w: 0.45, d: 0.3, step: 2, min: 4, t: 'plain', ends: false }, reg: true, free: false });
    belts(c, P, np + 4, a - 1, 5, { c: g.f, h: 0.5, out: 0.5 });
    for (const [u, v] of rect(...q)) { t.box(u - 0.55, v - 0.55, u + 0.55, v + 0.55, y0, Y(a) + 3.4, { t: 'plain', c: g.f, no: 'b', ao0: 0.85 }, t.b, true); t.box(u - 0.62, v - 0.62, u + 0.62, v + 0.62, Y(a) + 3.4, Y(a) + 3.8, { t: 'metal', c: GOLD, no: 'b' }, t.b, true); }
    t.tier(rect(...q2), Y(a), c.h, { ...g, trim: g.f, pier: { w: 0.5, d: 0.25, step: 2, min: 3, t: 'plain' }, rim: { ch: 0.6, rh: 1.1, out: 0.4, t: 'plain' }, reg: true, free: false }); const m = inset(q2, W(q2) * 0.27, D(q2) * 0.3); t.box(...m, c.h, c.h + 3, { t: 'corrugated', c: g.f, no: 'b' }, t.b, true); t.box(...inset(m, -0.3), c.h + 3, c.h + 3.4, { t: 'plain', c: WHITE }, t.b, true); t.needle(cu(m), cv(m), c.h + 3.4, 12, 0.4, { gold: GOLD });
    if (R[3] - q[3] > 5) garden(c, [R[0] + 0.6, q[3] + 1.8, R[2] - 0.6, Math.min(R[3] - 0.8, q[3] + 15)], y0); if (q[0] - R[0] > 4) for (const [u0, u1] of [[R[0], q[0] - 1.6], [q[2] + 1.6, R[2]]]) garden(c, [u0, q[1] + 0.5, u1, q[3] - 1], y0);
  },
  // a square that turns into a diamond: eight tall triangles
  (c, R, y0, np, g) => {
    const t = c.t, y1 = c.h, s = Math.min(D(R), W(R) * 1.35), q = [R[0], cv(R) - s / 2, R[2], cv(R) + s / 2], B = rect(...q), T = B.map((a, i) => { const b = B[(i + 1) % 4]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }), away = t.P3(cu(q), cv(q), y0), n = Math.max(6, Math.round((y1 - y0) / 1.6));      // solid steps no higher than 1.6 m: you, your webs and the glass meet at the same place
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, b = t.P3(...B[j], y0); t.panel([t.P3(...B[i], y0), b, t.P3(...T[i], y1)], away, g); t.panel([b, t.P3(...T[j], y1), t.P3(...T[i], y1)], away, { ...g, ao0: 1 }); for (const e of [T[i], T[j]]) t.b.bar(b, t.P3(...e, y1), 0.45, { c: g.f, ends: false }); }
    for (let i = 0; i < n; i++) { const f = (i + 0.5) / n; for (const m of [0, 0.2, 0.4, 0.6, 0.8, 1]) { const x = (W(q) / 2) * (1 - f * m), z = (D(q) / 2) * (1 - f * (1 - m)); t.solid(cu(q) - x, cv(q) - z, cu(q) + x, cv(q) + z, lerp(y0, y1, i / n), lerp(y0, y1, (i + 1) / n)); } }
    const P = t.poly(T), [x, z] = t.p(cu(q), cv(q)), w = W(q), h = w * 0.2; t.b.poly(P, y1, { t: 'rooftar', c: 0xc5ccd0 }); t.coping(P, y1, { ch: 0.5, rh: 0.8, out: 0.3, c: g.f, t: 'plain' });
    t.b.cyl(x, y1, z, w * 0.22, h, 2, { seg: 10, c: STEEL, t: 'metal' }); t.b.lathe(x, y1 + 2, z, [[h, 0], [w * 0.27, 0.2], [w * 0.27, 0.6], [h, 0.8]], { seg: 10, c: g.f }); t.solid(cu(q) - h, cv(q) - h, cu(q) + h, cv(q) + h, y1, y1 + 2.7); t.needle(cu(q), cv(q), y1 + 2, 15, 0.45); t.reg([cu(q) - w / 4, cv(q) - D(q) / 4, cu(q) + w / 4, cv(q) + D(q) / 4], y1, 'roof', false);
  },
  // cut corners, a dark recessed floor, a shorter upper part
  (c, R, y0, np, g) => {
    const t = c.t, a = tall(c, 0.6), e = Math.min(2.2, W(R) * 0.2), o = { ...g, trim: g.f, strips: 5, minBay: 0.5 }, R2 = [R[0], R[1] + D(R) * 0.16, R[2], R[3]];
    const fin = { w: 0.34, d: 0.3, step: 2, min: 5, t: 'plain', c: g.f }; belts(c, t.tier(chamfer(...R, e), y0, Y(a), { ...o, pier: fin, rim: { out: 0.4, rh: 0.5, t: 'plain' } }), np + 6, a - 2, 6, { c: g.f, h: 0.5, out: 0.45 }); const Q = inset(R2, 0.9), P = t.poly(chamfer(...Q, e)); t.walls(P, Y(a), Y(a + 1), { t: 'metal', c: DARK, minBay: 0.1 }); t.solidPoly(P, Y(a), Y(a + 1), 5);
    t.panel(chamfer(...R2, e).map((q) => t.P3(...q, Y(a + 1))), t.P3(cu(R2), cv(R2), Y(a + 2)), { c: g.f, ao: 0.6 }); t.tier(chamfer(...R2, e), Y(a + 1), c.h, { ...o, pier: fin, rim: { out: 0.3, rh: 1, t: 'plain' } }); roofTop(c, inset(R2, e * 0.5), c.h);
  },
  // sail: the front wall bends back as it rises
  (c, R, y0, np, g) => {
    const t = c.t, n = 12, H = c.h, top = Math.max(4.5, D(R) * 0.24), at = (f) => R[3] - top - (D(R) - top) * Math.sqrt(Math.max(0, 1 - Math.pow(f, 2.3))), Q = Array.from({ length: n + 1 }, (_, i) => [at(i / n), lerp(y0, H, i / n)]), bays = Math.max(1, Math.round(W(R) / 3));
    for (const u of [R[0], R[2]]) t.panel([[R[3], y0], ...Q, [R[3], H]].map(([v, y]) => t.P3(u, v, y)), t.P3(cu(R), cv(R), y0), g);
    const a0 = t.p(R[2], R[3]), b0 = t.p(R[0], R[3]); t.b.facade(a0[0], a0[1], b0[0], b0[1], y0, H, g);
    let v0 = 0; for (let i = 0; i < n; i++) {
      const [a, ya] = Q[i], [b, yb] = Q[i + 1], v1 = v0 + Math.hypot(b - a, yb - ya) / F; t.b.quad(t.P3(R[0], a, ya), t.P3(R[2], a, ya), t.P3(R[2], b, yb), t.P3(R[0], b, yb), { ...g, ao0: 1, uv: [c.u0, v0, c.u0 + bays, v1] }); v0 = v1;
      for (const u of [R[0] + 0.1, R[2] - 0.1]) t.b.bar(t.P3(u, a, ya), t.P3(u, b, yb), 0.6, { c: g.f, ends: false });
      const m = Math.max(i > 8 ? 4 : 1, Math.round((H - y0) / n / 1.6)); for (let j = 0; j < m; j++) t.solid(R[0], at((i + (j + 0.5) / m) / n), R[2], R[3], lerp(y0, H, (i + j / m) / n), lerp(y0, H, (i + (j + 1) / m) / n));
    }
    const q = [R[0], R[3] - top, R[2], R[3]], P = t.poly(rect(...q)); t.b.poly(P, H, { t: 'rooftar', c: 0xc5ccd0 }); t.coping(P, H, { ch: 0.3, rh: 0.6, out: 0.25, c: g.f, t: 'plain' }); t.reg(q, H, 'roof', false); t.needle(R[2] - 1.6, R[3] - 1.6, H, 9, 0.3);
  },
  // three glass boxes stacked a little out of line
  (c, R, y0, np, g) => {
    const t = c.t, sh = Math.min(1.3, c.su - 0.2); let y = y0;
    for (let i = 0; i < 3; i++) {
      const y1 = i === 2 ? c.h : Y(np + Math.round(((c.n - np) * (i + 1)) / 3)), s = i % 2 ? sh : -sh, q = [R[0] + s, R[1] + [0, -1.4, 2.4][i], R[2] + s, R[3] + [0.8, -1.6, -1.2][i]];
      if (i) { const P = t.poly(rect(...inset(q, 0.8))); t.walls(P, y, y + 1.1, { t: 'metal', c: DARK }); t.solidPoly(P, y, y + 1.1); y += 1.1; t.panel(rect(...q).map((e) => t.P3(...e, y)), t.P3(cu(q), cv(q), y + 9), { c: g.f, ao: 0.6 }); }
      t.tier(rect(...q), y, y1, { ...g, trim: i === 1 ? mix(g.f, WHITE, 0.5) : g.f, pier: { w: 0.34, d: 0.3, step: 2, min: 5, t: 'plain', c: g.f }, rim: { ch: 0.6, rh: 0.5, out: 0.36, t: 'plain' }, reg: i < 2, free: false }); if (i === 2) roofTop(c, q, y1); y = y1;
    }
  },
  // leaning walls, an open frame on top
  (c, R, y0, np, g) => {
    const t = c.t, H = c.h, b = 0.62, at = (f) => { const k = 1 - (1 - b) * f, x = (W(R) / 2) * k, z = (D(R) / 2) * k; return [cu(R) - x, cv(R) - z, cu(R) + x, cv(R) + z]; }, q = at(1), B = rect(...R), T = rect(...q), away = t.P3(cu(R), cv(R), y0 - 9), n = Math.max(9, Math.round((H - y0) / 1.6)), I = rect(...inset(q, 0.3));
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, [u, v] = I[i]; t.panel([t.P3(...B[i], y0), t.P3(...B[j], y0), t.P3(...T[j], H), t.P3(...T[i], H)], away, g); t.b.bar(t.P3(...B[i], y0), t.P3(...T[i], H), 0.8, { c: g.f, ends: false }); t.box(u - 0.4, v - 0.4, u + 0.4, v + 0.4, H - 0.3, H + 5, { c: g.f, no: 'b' }, t.b, true); }
    for (const a of [[q[0], q[1] - 0.1, q[2], q[1] + 0.7], [q[0], q[3] - 0.7, q[2], q[3] + 0.1], [q[0] - 0.1, q[1] + 0.7, q[0] + 0.7, q[3] - 0.7], [q[2] - 0.7, q[1] + 0.7, q[2] + 0.1, q[3] - 0.7]]) t.box(...a, H + 4.4, H + 5.2, { c: g.f }, t.b, true);
    for (let i = 0; i < n; i++) t.solid(...at((i + 0.5) / n), lerp(y0, H, i / n), lerp(y0, H, (i + 1) / n));
    for (const f of [0.34, 0.67]) t.belt(t.poly(rect(...at(f))), lerp(y0, H, f), 0.8, 0.3, { c: g.f });
    t.b.poly(t.poly(T), H, { t: 'rooftar', c: 0xc5ccd0 }); t.reg(q, H, 'roof');
  },
];

/** Homes: two tones, one half higher than the other, green balconies you can land on. */
function residential(c) {
  const { t, k, n } = c, [a, b] = [[0xf4f0e6, 0xd98a68], [0xf4efe2, 0x6fb0ae], [0xf0dcb6, 0xc8674e], [0xf5f3ee, 0x8aa9c8], [0xf2ddd0, 0x9dbb84]][k % 5], np = n > 15 ? 3 : 1, y0 = Y(np), R = inset(c.R, Math.max(1.5, c.su), 2.2, Math.max(1.5, c.su), 1.7), flip = k % 4 > 1, um = lerp(R[0], R[2], flip ? 0.42 : 0.58), nb = Math.max(np + 2, tall(c, 0.8)), g = [0x7fb552, 0x92c25c, 0x6fa84c][k % 3];
  c.wall = a; c.trim = 0xf6f3ea; podium(c, np, 'win_stone', { c: b }); terrace(c, y0, c.R, R[1]);
  const A = flip ? [um, R[1], R[2], R[3]] : [R[0], R[1], um, R[3]], B = flip ? [R[0], R[1] + 1.2, um, R[3] - 1.2] : [um, R[1] + 1.2, R[2], R[3] - 1.2], o = { t: 'tw_balcony', trim: c.trim, u0: c.u0, blank: 'plaster', rim: { ch: 0.7, rh: 0.7, out: 0.4 } };
  t.tier(rect(...A), y0, c.h, { ...o, c: a }); roofTop(c, A, c.h); t.tier(rect(...B), y0, Y(nb), { ...o, c: b, reg: false }); garden(c, inset(B, 1.5), Y(nb));
  const step = n > 13 ? 2 : 1, bal = (Q, top, col) => {
    const w = W(Q), nc = w > 13 ? 2 : 1, bw = Math.min(6.2, (w / nc) * 0.62);
    for (const back of [0, 1]) for (let j = 0; j < nc; j++) for (let i = np + 1; i < top; i += step * (1 + back)) { const u = Q[0] + (w * (j + 0.5)) / nc, v = back ? Q[3] : Q[1] - 1.15; t.box(u - bw / 2, v, u + bw / 2, v + 1.15, Y(i) - 0.28, Y(i) + 0.72, { t: 'plain', c: col, shadow: false, no: back ? 'f' : 'k', top: { t: 'leaf', c: g, m: 2.4 } }, t.b, true); }
  }; bal(A, n - 1, 0xf6f3ea); bal(B, nb - 1, mix(b, 0xffffff, 0.55));
}

/** Big old apartment blocks: heavy cornice, stone corners, belts, courts, roof houses. */
function apartments(c, tile, special) {
  const { t, k } = c, v = k % 5, R = c.R, o = { t: tile, c: c.wall, trim: c.trim, u0: c.u0, rim: { ch: 1.1, rh: 0.6, out: 0.48, th: 0.45 } }, quoin = tile === 'win_brick' ? { w: 0.85, d: 0.24, step: 2, min: 4, t: 'brick', c: mix(c.wall, 0x4a2c28, 0.16) } : { w: 0.9, d: 0.16, step: 'ends', min: 4 }, top = c.n;
  const body = (n, more = {}) => { const P = t.tier(rect(...R), SH, Y(n), { ...o, pier: quoin, ao0: 0.84, ...more }); c.pod = { P, np: n }; belts(c, P, 5, n - 1, 6, { h: 0.5, out: 0.28 }); t.belt(P, Y(n) - F - 0.3, 0.35, 0.3, { t: 'stone', c: c.trim }); return P; };
  if (v === 0) {                                         // two wings with a deep court on the street side, joined above the shops
    const g = W(R) * 0.3, d = D(R) > 24 ? 6 : 4, x0 = cu(R) - g / 2, x1 = cu(R) + g / 2, n0 = Math.min(4, top - 2); c.court = true;
    c.pod = { P: t.tier(rect(...R), SH, Y(n0), { ...o, pier: quoin, reg: [x0, R[1], x1, R[1] + d], free: false }), np: n0 };
    const P = t.tier([[R[0], R[1]], [x0, R[1]], [x0, R[1] + d], [x1, R[1] + d], [x1, R[1]], [R[2], R[1]], [R[2], R[3]], [R[0], R[3]]], Y(n0), c.h, o); belts(c, P, n0 + 4, top - 1, 6, { h: 0.5, out: 0.28 }); roofTop(c, [R[0], R[1] + d, R[2], R[3]], c.h);
  } else if (v === 1) {                                  // setback on the top third with a row of big windows
    const a = tall(c, 0.7), q = inset(R, c.su * 0.9, c.sf); body(a, { reg: true, free: false }); terrace(c, Y(a), R, q[1]); t.tier(rect(...q), Y(a), c.h, { ...o, t: special, rim: { ch: 0.9, rh: 0.6, out: 0.45 } }); roofTop(c, q, c.h);
  } else if (v === 2) { const n = top - 1; body(n, { rim: { ch: 1, rh: 0.15, out: 0.48, th: 0.3 } }); CROWN.mansard(c, inset(R, 0.3), Y(n) + 0.02, k % 2 ? 0xa8604a : COPPER); }
  else if (v === 3) {                                    // corner turret with a pointed cap
    const n = top - 2, s = 2.5; body(n); roofTop(c, [R[0], R[1] + 5.5, R[2], R[3]], Y(n)); const u = c.l.corner ? (c.right ? R[0] + s : R[2] - s) : cu(R), q = [u - s, R[1], u + s, R[1] + 2 * s], [x, z] = t.p(cu(q), cv(q));
    t.tier(chamfer(...q, 1.3), Y(n), c.h, { ...o, t: special, minBay: 0.8, bay: 2, strips: 5, rim: { ch: 0.5, rh: 0.15, out: 0.4 } }); t.b.lathe(x, c.h + 0.1, z, [[s + 0.35, 0], [s * 0.75, 1.6], [s * 0.3, 4.4], [0.05, 6.4]], { seg: 8, t: 'rooftile', c: k % 2 ? COPPER : 0xa8604a, ao0: 0.85 });
    for (const [f, a, b] of [[0.75, 0, 1.6], [0.5, 1.6, 3.2], [0.25, 3.2, 5]]) t.solid(cu(q) - s * f, cv(q) - s * f, cu(q) + s * f, cv(q) + s * f, c.h + a, c.h + b);
  } else {                                               // stepped towards the back, roof house with a tiled cap
    const a = tall(c, 0.82), q = [R[0], R[1] + D(R) * 0.36, R[2], R[3]], m = [cu(q) - W(q) * 0.22, q[3] - 5.5, cu(q) + W(q) * 0.22, q[3] - 1]; body(a, { reg: true, free: false }); terrace(c, Y(a), R, q[1]); t.tier(rect(...q), Y(a), c.h, { ...o, t: special });
    t.box(...m, c.h, c.h + 4.2, { t: tile === 'win_brick' ? 'brick' : 'plaster', c: c.wall, no: 'b', ao0: 0.8 }, t.b, true); t.pyramid(m[0] - 0.3, m[1] - 0.3, m[2] + 0.3, m[3] + 0.3, c.h + 4.2, c.h + 6.4, 1.2, { t: 'rooftile', c: 0xa8604a }); t.reg([q[0], q[1], q[2], m[1] - 0.3], c.h, 'roof');
  }
}
