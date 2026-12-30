// What is this spot made of? PURE (no three.js). For sounds (and later: slippery glass, dust ...).
//   const materialAt = makeMaterialAt(world);  materialAt(x, y, z, nx, ny, nz, box) -> one name of MATERIALS
// It looks for the painted surface closest to the hand and then which part of that picture was hit, so a window and the brick around it differ.
// box = the solid box that was hit (or its tag); (nx, ny, nz) = direction out of the surface. Both may be left out, with them the answer is better.
import { TILE_NAMES } from '../island/tiles.js';
import { CELL, SMALL, Packed } from './world.js';
import { LOBBY } from './lobby/plan.js';
import { waterTop, groundKind } from './waters.js';
import { groundY } from './ground.js';

export const MATERIALS = ['brick', 'stone', 'plaster', 'concrete', 'glass', 'metal', 'sheetmetal', 'wood', 'crate', 'bark', 'leaves', 'grass', 'dirt', 'sand', 'rock', 'asphalt', 'sidewalk', 'paving', 'roof', 'rooftile', 'cloth', 'rope', 'sign', 'plastic', 'rubber', 'car', 'carpet', 'trampoline', 'monkey', 'water'];
/** Pictures that are one material all over. */
const ONE = {
  brick: 'brick', stone: 'stone', plaster: 'plaster', win_blank: 'plaster', mural: 'plaster', concrete: 'concrete', graffiti_a: 'concrete', graffiti_b: 'concrete', win_glass: 'glass', tw_teal: 'glass', car_win: 'glass', solar: 'glass',
  metal: 'metal', dial: 'metal', garage: 'sheetmetal', corrugated: 'sheetmetal', wood: 'wood', lobby_plank: 'wood', crate: 'crate', bark: 'bark', leaf: 'leaves', leaf_big: 'leaves', palm: 'leaves', blossom: 'leaves', thatch: 'leaves', grass: 'grass', grassedge: 'grass', pitch: 'grass',
  dirt: 'dirt', sand: 'sand', rock: 'rock', asphalt: 'asphalt', roadlines: 'asphalt', roadmarks: 'asphalt', zebra: 'asphalt', sidewalk: 'sidewalk', curb: 'sidewalk', pave: 'paving', cobble: 'paving', rooftar: 'roof', rooftile: 'rooftile', stripe: 'cloth', rope: 'rope',
  soon: 'sign', vsign: 'sign', bill_a: 'sign', bill_b: 'sign', icons: 'sign', lobby_view: 'sign', lobby_pics_a: 'sign', lobby_pics_b: 'sign', car_paint: 'car', car_bits: 'car', car_rim: 'metal', car_tyre: 'rubber', lobby_rug: 'carpet',
};
/** Pictures with several materials: the wall, then [x0, y0, x1, y1, material] measured on the picture, y DOWN; the last one that fits counts. */
const shop = ['wood', [0.07, 0.24, 0.93, 0.77, 'glass']], G = 'glass';
const PARTS = {
  win_office: ['stone', [0, 0.14, 1, 0.68, G]], win_stone: ['stone', [0.13, 0.17, 0.47, 0.8, G], [0.53, 0.17, 0.87, 0.8, G]], win_deco: ['stone', [0.11, 0.1, 0.89, 1, 'metal'], [0.13, 0.13, 0.43, 0.72, G], [0.56, 0.13, 0.87, 0.72, G]],
  win_brick: ['brick', [0.25, 0.12, 0.77, 0.82, 'stone'], [0.33, 0.2, 0.7, 0.74, G]], win_loft: ['brick', [0.14, 0.17, 0.86, 0.75, G]], win_arch: ['brick', [0.25, 0.12, 0.78, 0.8, 'stone'], [0.32, 0.2, 0.7, 0.75, G]],
  win_yard: ['plaster', [0.36, 0.28, 0.7, 0.7, G]], win_plaster: ['plaster', [0.27, 0.12, 0.76, 0.8, 'stone'], [0.35, 0.22, 0.68, 0.73, G]], win_pair: ['plaster', [0.19, 0.2, 0.45, 0.75, G], [0.57, 0.2, 0.83, 0.75, G]], win_wide: ['plaster', [0.16, 0.19, 0.82, 0.74, G]],
  win_shutter: ['plaster', [0.1, 0.2, 0.9, 0.75, 'wood'], [0.32, 0.2, 0.68, 0.75, G]], win_balcony: ['plaster', [0.3, 0.12, 0.72, 0.62, G], [0.27, 0.62, 0.77, 0.95, 'metal']],
  tw_bronze: ['metal', [0, 0, 1, 0.8, G]], tw_grid: ['concrete', [0.17, 0.12, 0.9, 0.83, G]], tw_balcony: ['concrete', [0.12, 0.1, 0.65, 0.62, G], [0.65, 0.1, 0.9, 0.62, 'wood'], [0, 0.63, 1, 0.92, G]], tw_lobby: ['stone', [0.06, 0.05, 0.92, 0.95, G]],
  shop_a: shop, shop_b: shop, shop_c: shop, shop_d: shop, shop_door: ['wood', [0.04, 0.22, 0.2, 0.78, G], [0.8, 0.22, 0.96, 0.78, G], [0.24, 0.22, 0.76, 0.37, G], [0.28, 0.44, 0.45, 0.8, G], [0.54, 0.44, 0.71, 0.8, G]],
  door_yard: ['plaster', [0.16, 0.28, 0.6, 1, 'wood'], [0.7, 0.37, 0.92, 0.66, G]], door_apt: ['plaster', [0.22, 0.1, 0.8, 1, 'stone'], [0.35, 0.2, 0.66, 0.34, G], [0.33, 0.34, 0.68, 1, 'wood']], door_apt_b: ['plaster', [0.2, 0.1, 0.8, 1, 'stone'], [0.29, 0.2, 0.71, 0.34, G], [0.29, 0.34, 0.71, 0.95, 'wood']],
};
/** The plain painted picture says nothing by itself: what it is made of depends on the thing it belongs to. */
const PLAIN = {
  'houses:build': 'plaster', 'towers:build': 'metal', bridge: 'metal', harbor: 'wood', boardwalk: 'wood', fountain: 'stone', seawall: 'stone', pavilion: 'wood', lobby: 'wood', portal: 'stone', chimney: 'brick', pot_plant: 'plaster', planter: 'wood', flowerbed: 'dirt', palm: 'bark', palm_small: 'bark',
  trampoline: 'trampoline', cone: 'plastic', barrier: 'plastic', barrel: 'plastic', trash: 'plastic', trash_bags: 'plastic', rowboat: 'wood', sunbed: 'cloth', parasol: 'metal', umbrella_beach: 'metal', bench: 'metal', step: 'wood', pergola: 'wood', clothes_line: 'cloth', alley_clothes: 'cloth', alley_tires: 'rubber', lifebuoy: 'plastic', snack_stand: 'wood',
};
/** What the solid itself says when no painted surface is close (things that drive, sail or walk). */
const TAG = { train: 'metal', boat: 'plastic', npc: 'monkey', steel: 'metal', crane: 'metal', cabin: 'sheetmetal', pipe: 'concrete', fence: 'wood', floor: 'concrete', rail: 'concrete', pillar: 'concrete', station: 'concrete', rope: 'rope', rock: 'rock', lawn: 'grass', roof: 'roof', seawall: 'stone', 'houses:build': 'plaster', 'towers:build': 'glass', 'sites:build': 'concrete' };
const plain = (n) => PLAIN[n] || (/^(tree|climb|pine|willow|banana)/.test(n || '') ? 'bark' : /^(car|taxi|jeep|van|pickup|delivery|bus$|scooter)/.test(n || '') ? 'car' : 'metal');

/** Material of a picture at (u, v) as stored in the geometry (v UP). from = tag or model name, for the plain picture. */
export function materialOf(tile, u, v, from) {
  if (tile === 'plain') return plain(from); if (tile === 'plaster' && (from === 'alley_tires' || from === 'trampoline')) return from === 'trampoline' ? 'trampoline' : 'rubber';
  const P = PARTS[tile]; if (!P) return ONE[tile] || 'concrete';
  const x = u - Math.floor(u), y = 1 - (v - Math.floor(v)); let m = P[0]; for (let i = 1; i < P.length; i++) { const r = P[i]; if (x >= r[0] && y >= r[1] && x <= r[2] && y <= r[3]) m = r[4]; } return m;
}
export const known = (tile) => tile === 'plain' || !!ONE[tile] || !!PARTS[tile];

/** Keeps the lobby's surfaces (its builders are thrown away after drawing). */
export const keepLobby = (parts) => parts.map(({ b }) => new Packed(b.pos.length / 3, b.idx.length).add(b));

const REACH = 0.8, near = { d: 0, u: 0, v: 0 };
/** Closest point of triangle abc to the origin (corners already moved): squared distance and place on the triangle. */
function toTriangle(ax, ay, az, bx, by, bz, cx, cy, cz) {
  const e1x = bx - ax, e1y = by - ay, e1z = bz - az, e2x = cx - ax, e2y = cy - ay, e2z = cz - az, d1 = -(e1x * ax + e1y * ay + e1z * az), d2 = -(e2x * ax + e2y * ay + e2z * az); let u, v;
  const d3 = -(e1x * bx + e1y * by + e1z * bz), d4 = -(e2x * bx + e2y * by + e2z * bz), d5 = -(e1x * cx + e1y * cy + e1z * cz), d6 = -(e2x * cx + e2y * cy + e2z * cz), vc = d1 * d4 - d3 * d2, vb = d5 * d2 - d1 * d6, va = d3 * d6 - d5 * d4;
  if (d1 <= 0 && d2 <= 0) u = v = 0; else if (d3 >= 0 && d4 <= d3) { u = 1; v = 0; } else if (d6 >= 0 && d5 <= d6) { u = 0; v = 1; }
  else if (vc <= 0 && d1 >= 0 && d3 <= 0) { u = d1 / (d1 - d3); v = 0; } else if (vb <= 0 && d2 >= 0 && d6 <= 0) { u = 0; v = d2 / (d2 - d6); }
  else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { v = (d4 - d3) / (d4 - d3 + d5 - d6); u = 1 - v; } else { const k = 1 / (va + vb + vc); u = vb * k; v = vc * k; }
  const x = ax + e1x * u + e2x * v, y = ay + e1y * u + e2y * v, z = az + e1z * u + e2z * v; near.u = u; near.v = v; near.d = x * x + y * y + z * z; return near.d;
}

export function makeMaterialAt(world) {
  const best = { d: 0, tile: 0, u: 0, v: 0, from: null }, soft = TILE_NAMES.map((n) => ONE[n] === 'leaves'), radius = new Map();
  /** Looks through one list of surfaces; the point is given in its own space. */
  const scan = (b, x, y, z, nx, ny, nz, from, size) => {
    const P = b.pos, I = b.idx, F = b.fx, U = b.uvs, N = b.nor, nk = b.nk || 1; if (!P) return;
    for (let t = 0; t < I.length; t += 3) {
      const i = I[t], j = I[t + 1], k = I[t + 2], a = i * 3, c = j * 3, e = k * 3, ay = P[a + 1] - y, by = P[c + 1] - y, cy = P[e + 1] - y; if ((ay > REACH && by > REACH && cy > REACH) || (ay < -REACH && by < -REACH && cy < -REACH)) continue;
      const ax = P[a] - x, bx = P[c] - x, cx = P[e] - x; if ((ax > REACH && bx > REACH && cx > REACH) || (ax < -REACH && bx < -REACH && cx < -REACH)) continue;
      const az = P[a + 2] - z, bz = P[c + 2] - z, cz = P[e + 2] - z; if ((az > REACH && bz > REACH && cz > REACH) || (az < -REACH && bz < -REACH && cz < -REACH)) continue;
      let d = Math.sqrt(toTriangle(ax, ay, az, bx, by, bz, cx, cy, cz)) * size; const tile = F[i * 4];
      if (nx || ny || nz) d += 0.25 * (1 - Math.max(0, (N[a] * nx + N[a + 1] * ny + N[a + 2] * nz) * nk));      // a surface that looks another way is not the one you hit
      if (soft[tile]) d += 0.3;                                                                        // leaves are not solid: the branch behind them is
      if (d < best.d) { const u = near.u, v = near.v, w = 1 - u - v; best.d = d; best.tile = tile; best.from = from; best.u = U[i * 2] * w + U[j * 2] * u + U[k * 2] * v; best.v = U[i * 2 + 1] * w + U[j * 2 + 1] * u + U[k * 2 + 1] * v; }
    }
  };
  const cell = (layer, C, x, y, z, nx, ny, nz, tag) => { const i0 = Math.floor((x - REACH) / C), i1 = Math.floor((x + REACH) / C), j0 = Math.floor((z - REACH) / C), j1 = Math.floor((z + REACH) / C); for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const c = world.cells.get(`${layer}|${i}|${j}`); if (c && c.b) scan(c.b, x, y, z, nx, ny, nz, tag, 1); } };
  const reachOf = (name) => { let r = radius.get(name); if (r === undefined) { r = 0; const p = world.prefabs.get(name); for (const l of ['base', 'near']) if (p[l]) for (let i = 0; i < p[l].pos.length; i += 3) r = Math.max(r, Math.hypot(p[l].pos[i], p[l].pos[i + 2])); radius.set(name, r); } return r; };
  return (x, y, z, nx = 0, ny = 0, nz = 0, box = null) => {
    const tag = box && typeof box === 'object' ? box.tag : box; if (tag === 'train' || tag === 'boat' || tag === 'npc') return TAG[tag]; if (box && box.vx !== undefined) return plain(tag);
    { const s = waterTop(x, y, z); if (s !== null && y < s + 0.06) return 'water'; }
    if (y > -100 && !tag && ny > 0.6 && Math.abs(y - groundY(x, z)) < 0.12) return groundKind(x, z);      // open ground: the plan of the city knows it for sure
    best.d = REACH; best.tile = -1;
    if (y < -100) { for (const b of world.data.lobbySurfaces || []) scan(b, x, y - LOBBY.y, z, nx, ny, nz, 'lobby', 1); }
    else {
      for (const l of ['base', 'mid']) cell(l, CELL, x, y, z, nx, ny, nz, tag); cell('near', SMALL, x, y, z, nx, ny, nz, tag);
      for (let i = Math.floor((x - 14) / CELL); i <= Math.floor((x + 14) / CELL); i++) for (let j = Math.floor((z - 14) / CELL); j <= Math.floor((z + 14) / CELL); j++) for (const q of (world.items.get(`${i}|${j}`) || { list: [] }).list) {
        const X = x - q.x, Z = z - q.z; if (Math.abs(X) > 14 || Math.abs(Z) > 14 || Math.hypot(X, Z) > reachOf(q.name) * q.s + REACH) continue;
        const c = Math.cos(q.ry), s = Math.sin(q.ry), k = 1 / q.s, p = world.prefabs.get(q.name); for (const l of ['base', 'near']) if (p[l]) scan(p[l], (c * X - s * Z) * k, (y - q.y) * k, (s * X + c * Z) * k, c * nx - s * nz, ny, s * nx + c * nz, q.name, q.s);
      }
    }
    return best.tile < 0 ? TAG[tag] || (tag ? plain(tag) : 'stone') : best.from == null && TILE_NAMES[best.tile] === 'plain' ? 'stone' : materialOf(TILE_NAMES[best.tile], best.u, best.v, best.from);
  };
}
