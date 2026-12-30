// Procedural JUNGLE ISLAND CITY from a seed (PURE data, no Three.js). Shared by rendering
// (cityView.js), the lobby map board, and the Node tests.
//
// Look (user's reference pictures, 2026-12-13): bright sunny cartoon city.
// Layout (2026-12-15, from the user's map notes): a LONG island. Tall tower core at the east end going
// down to low blocks and beaches in the west; long straight avenues along the island toward the sun;
// a green park band (with a lagoon) down the middle that leads to the giant landmark tower.
// Painted / brick facades with fire escapes, awnings, billboards; street lamps, benches, palms;
// jungle on top: big trees and gardens on roofs, vines hanging down walls and across streets,
// rope bridges between roofs, tire swings. Ocean, sand beach, rocks and a lighthouse around it.
//
// Collision = axis-aligned boxes (makeBox), exactly what physics/collision.js uses, so movement works
// unchanged. Everything you can touch is in `boxes`; `deco` / vines / ropes / leaves are drawn only.

import { makeBox } from '../physics/collision.js';
import { createDetail } from './cityDetail.js';
import { createLandmarks } from './cityLandmarks.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Facade tiles in the texture atlas (render/cityTextures.js draws them)
export const TILE = { PLASTER: 0, BRICK: 1, BALCONY: 2, FIRE: 3, GLASS: 4, OFFICE: 5, SHOP: 6, SHOP_BRICK: 7, LOBBY: 8 };

const PAINT = [0xf07b5a, 0x3fb6b2, 0xf4c542, 0x5aa9e6, 0xf29e7d, 0x8fd6a8, 0xa98fd8, 0xf39a3c, 0xef6f8a, 0x7fc8f0];
const BRICK = [0xc4553f, 0xd2693c, 0xa8503a, 0xe08a5a, 0xb9603f];
const TOWERS = [0x7fb0d9, 0x5fc4c0, 0xe8c48a, 0xf09a7a, 0xb5a0e0, 0x8fd6a8];
const COL = {
  asphalt: 0x46494f, sidewalk: 0xc9c4bb, grass: 0x6cc04a, plaza: 0xe6d3ae, garden: 0x63b843,
  ac: 0xdfe3e6, tank: 0x9a6b45, wood: 0xa8743f, lamp: 0x2f3a44, bench: 0xb8743a, bin: 0x2f7d4f,
  hydrant: 0xe0393a, planter: 0xb9b2a6, billboardFrame: 0x3a3f48, stone: 0xe8dcc8, rock: 0x8f9499, tower: 0x6fb3e8,
  crown: 0xf5c542, spire: 0xd9dde3, spawn: 0xf4c542, parapet: 0xdcc9a8, red: 0xe0453a, white: 0xf7f4ee,
};
const AWNING = [0xe0453a, 0x2f8fd8, 0x3aa65a, 0xf39a3c, 0x8a5ad8, 0xef6f8a];

const lerp = (a, b, t) => a + (b - a) * t;

/** Island outline = a rounded rectangle (superellipse). City area = A x B half sizes; beach around it. */
export function islandShape(c) {
  const I = c.island;
  return { A: I.halfLength, B: I.halfWidth, p: I.roundness, beach: I.beach };
}
const superV = (x, z, A, B, p) => Math.pow(Math.abs(x) / A, p) + Math.pow(Math.abs(z) / B, p);
/** Inside the city area (m > 0 grows it, m < 0 shrinks it). */
export const inCityArea = (S, x, z, m = 0) => superV(x, z, S.A + m, S.B + m, S.p) <= 1;
/** On the island (city + beach). */
export const onIsland = (S, x, z, m = 0) => superV(x, z, S.A + S.beach + m, S.B + S.beach + m, S.p) <= 1;
/** Half the city's width (z) at this x, and half its length (x) at this z. */
const halfZ = (S, x, m = 0) => (S.B + m) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / (S.A + m), S.p)), 1 / S.p);
const halfX = (S, z, m = 0) => (S.A + m) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(z) / (S.B + m), S.p)), 1 / S.p);
/** Points around the outline (for drawing the beach / grass / map). */
export function outline(S, grow = 0, n = 160) {
  const pts = [], A = S.A + grow, B = S.B + grow;
  for (let i = 0; i < n; i++) {
    const t = i / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
    pts.push([Math.sign(c) * A * Math.pow(Math.abs(c), 2 / S.p), Math.sign(s) * B * Math.pow(Math.abs(s), 2 / S.p)]);
  }
  return pts;
}
const pick = (rnd, arr) => arr[Math.floor(rnd() * arr.length) % arr.length];

/** Split one axis into blocks and streets between fixed streets ({a, b, kind}). */
function splitAxis(fixed, c, rnd) {
  fixed = [...fixed].sort((p, q) => p.a - q.a);
  const blocks = [], streets = [];
  for (let i = 0; i < fixed.length; i++) {
    streets.push(fixed[i]);
    if (i === fixed.length - 1) break;
    const a = fixed[i].b, b = fixed[i + 1].a;
    const avg = (c.blockMin + c.blockMax) / 2, sw = (c.streetMin + c.streetMax) / 2;
    const n = Math.max(1, Math.round((b - a + sw) / (avg + sw)));
    const widths = [];
    for (let k = 0; k < n - 1; k++) widths.push(Math.round(lerp(c.streetMin, c.streetMax, rnd())));
    const free = b - a - widths.reduce((s, w) => s + w, 0);
    const weights = Array.from({ length: n }, () => 0.8 + 0.4 * rnd());
    const wsum = weights.reduce((s, w) => s + w, 0);
    let p = a;
    for (let k = 0; k < n; k++) {
      const len = free * weights[k] / wsum;
      blocks.push({ a: p, b: p + len });
      p += len;
      if (k < n - 1) { streets.push({ a: p, b: p + widths[k], kind: 'street' }); p += widths[k]; }
    }
  }
  return { blocks, streets };
}

export function generateCity(c) {
  const rnd = mulberry32(c.seed);
  const S = islandShape(c), M = c.mainStreet, J = c.jungle, PB = c.parkBand, CORE = c.core;
  const A = S.A, B = S.B, I = Math.max(A, B) + S.beach;
  const out = {
    size: c.size, shape: S, islandRadius: I, islets: [], docks: [], boats: [],
    boxes: [], buildings: [], props: [], deco: [], cyls: [], trees: [], vines: [], ropes: [], tires: [],
    billboards: [], awnings: [], slabs: [], marks: [], blocks: [], streetsX: [], streetsZ: [],
    landmarks: {}, spawn: null, portal: null, roofs: [],
  };

  // --- helpers -----------------------------------------------------------------------------
  const solidBox = (x0, y0, z0, x1, y1, z1) => { const b = makeBox(x0, y0, z0, x1, y1, z1); out.boxes.push(b); return b; };
  const building = (x0, y0, z0, x1, y1, z1, color, style, extra) => {
    const b = solidBox(x0, y0, z0, x1, y1, z1);
    out.buildings.push({ ...b, color, style, extra: [extra[0], extra[1], extra[2], y1] });
    return b;
  };
  const prop = (x0, y0, z0, x1, y1, z1, color) => { const b = solidBox(x0, y0, z0, x1, y1, z1); out.props.push({ ...b, color }); return b; };
  const deco = (x0, y0, z0, x1, y1, z1, color) => out.deco.push({ ...makeBox(x0, y0, z0, x1, y1, z1), color });
  const slab = (x0, z0, x1, z1, color, h = 0.04, y0 = 0) => out.slabs.push({ x0, z0, x1, z1, y0, h, color });
  const mark = (x0, z0, x1, z1, color = 0xf7f4ee) => out.marks.push({ x0, z0, x1, z1, color });
  const cyl = (x, y0, z, r, h, color, solid = true, sides = 10) => {
    out.cyls.push({ x, y0, z, r, h, color, sides });
    if (solid) solidBox(x - r, y0, z - r, x + r, y0 + h, z + r);
  };
  const tree = (x, y, z, kind, s, solid = true) => {
    out.trees.push({ x, y, z, kind, s, seed: Math.floor(rnd() * 1e6) });
    if (solid && kind !== 'bush' && kind !== 'fern') {
      const tr = { palm: 0.22, oak: 0.45, pine: 0.25 }[kind] * s || 0.3 * s, th = { palm: 6, oak: 3.4, pine: 2 }[kind] * s || 3.2 * s;
      solidBox(x - tr, y, z - tr, x + tr, y + th, z + tr);   // trunk only; leaves are soft
    }
  };
  const inCity = (x, z, m = 0) => inCityArea(S, x, z, m);
  const D = createDetail(c, { out, prop, deco, solidBox, cyl });   // detail pass (own random stream)
  const LM = createLandmarks(c, { out, prop, deco, solidBox, cyl, slab, tree, S, halfZ });   // monorail, stadium, fair, airfield... (own random stream)

  // --- street grid inside the island ---------------------------------------------------------
  // x streets run along z (across the island); z streets run along x (the long avenues toward the sun)
  const xs = splitAxis([{ a: -A - 14, b: -A, kind: 'edge' }, { a: -M / 2, b: M / 2, kind: 'main' }, { a: A, b: A + 14, kind: 'edge' }],
    { ...c, blockMin: c.blockAlong[0], blockMax: c.blockAlong[1] }, rnd);
  const zs = splitAxis([{ a: -B - 14, b: -B, kind: 'edge' }, { a: -PB - M, b: -PB, kind: 'main' }, { a: PB, b: PB + M, kind: 'main' }, { a: B, b: B + 14, kind: 'edge' }], c, rnd);
  out.streetsX = xs.streets; out.streetsZ = zs.streets;
  // street surfaces (clipped to the island), lane dashes
  for (const s of xs.streets) {
    const x = (s.a + s.b) / 2, hl = halfZ(S, x, 6);
    if (hl < 1) continue;
    slab(s.a, -hl, s.b, hl, COL.asphalt, 0.06);
    for (let z = -hl + 2; z < hl - 3; z += 7) mark(x - 0.09, z, x + 0.09, z + 3, s.kind === 'main' ? 0xf4c542 : 0xf7f4ee);
  }
  for (const s of zs.streets) {
    const z = (s.a + s.b) / 2, hl = halfX(S, z, 6);
    if (hl < 1) continue;
    slab(-hl, s.a, hl, s.b, COL.asphalt, 0.061);
    for (let x = -hl + 2; x < hl - 3; x += 7) mark(x, z - 0.09, x + 3, z + 0.09, s.kind === 'main' ? 0xf4c542 : 0xf7f4ee);
  }
  // zebra crossings at every intersection inside the island
  for (const sx of xs.streets) for (const sz of zs.streets) {
    const cx = (sx.a + sx.b) / 2, cz = (sz.a + sz.b) / 2;
    if (!inCity(cx, cz, -10)) continue;
    for (const zEdge of [sz.a - 3.2, sz.b + 0.6]) for (let x = sx.a + 0.8; x < sx.b - 0.6; x += 1.1) mark(x, zEdge, x + 0.55, zEdge + 2.6);
    for (const xEdge of [sx.a - 3.2, sx.b + 0.6]) for (let z = sz.a + 0.8; z < sz.b - 0.6; z += 1.1) mark(xEdge, z, xEdge + 2.6, z + 0.55);
    D.intersection(sx, sz, (x, z) => inCity(x, z, -12));
  }

  // --- blocks + districts ----------------------------------------------------------------------
  const cells = [];
  for (const bx of xs.blocks) for (const bz of zs.blocks) {
    const cx = (bx.a + bx.b) / 2, cz = (bz.a + bz.b) / 2;
    const corners = [[bx.a, bz.a], [bx.a, bz.b], [bx.b, bz.a], [bx.b, bz.b]];
    const inside = corners.filter(([x, z]) => inCity(x, z)).length >= 2 && inCity(cx, cz, -8);   // edge blocks: lots outside the city become jungle
    if (!inside && !inCity(cx, cz, 25)) continue;
    const r = Math.hypot(cx - CORE.x, cz - CORE.z), band = Math.abs(cz) < PB;
    const district = !inside ? 'grove' : band ? (cx < CORE.x - 70 ? 'park' : 'core') : r < c.downtownRadius ? 'downtown' : r < c.midriseRadius && inCity(cx, cz, -18) ? 'midrise' : 'low';   // waterfront = low
    cells.push({ x0: bx.a, x1: bx.b, z0: bz.a, z1: bz.b, cx, cz, district, band });
  }
  const nearest = (x, z, ok = () => true) => cells.filter(ok).reduce((best, k) =>
    (!best || Math.hypot(k.cx - x, k.cz - z) < Math.hypot(best.cx - x, best.cz - z) ? k : best), null);
  const isCity = (k) => k.district !== 'grove' && !k.special && !k.band;
  // the park band leads east to the giant landmark; a plaza in front of it; the lagoon in the middle
  const tower = nearest(CORE.x, 0, (k) => k.band && k.district !== 'grove'); tower.district = 'tower'; tower.special = true;
  const plaza = nearest(tower.cx - 80, 0, (k) => k.band && !k.special && k.cx < tower.cx && k.district !== 'grove');
  plaza.district = 'plaza'; plaza.special = true;
  for (const k of cells) if (k.band && k.district === 'core') { k.district = 'downtown'; k.band = false; }   // band blocks past the tower: more towers
  const lagoon = nearest(c.lagoon.x, 0, (k) => k.band && !k.special && k.district === 'park');
  lagoon.district = 'lagoon'; lagoon.special = true;
  const nearRow = (k) => Math.abs(k.cz - c.spawnBlock.z) < 45;   // the row next to the park band: view along the avenue to the landmark
  const spawnCell = nearest(c.spawnBlock.x, c.spawnBlock.z, (k) => isCity(k) && nearRow(k) && k.x1 - k.x0 >= 54 && k.z1 - k.z0 >= 40)
    || nearest(c.spawnBlock.x, c.spawnBlock.z, (k) => isCity(k) && k.x1 - k.x0 >= 40 && k.z1 - k.z0 >= 40) || nearest(c.spawnBlock.x, c.spawnBlock.z, isCity);
  spawnCell.district = 'spawn'; spawnCell.special = true;
  LM.claim(cells, nearest, isCity);

  for (const k of cells) {
    out.blocks.push({ x0: k.x0, z0: k.z0, x1: k.x1, z1: k.z1, district: k.district });
    const s = c.sidewalk, ix0 = k.x0 + s, ix1 = k.x1 - s, iz0 = k.z0 + s, iz1 = k.z1 - s;
    if (k.district === 'grove') { buildGrove(k); continue; }
    slab(k.x0, k.z0, k.x1, k.z1, COL.sidewalk, 0.16);
    streetProps(k);
    if (k.district === 'park') { buildPark(ix0, iz0, ix1, iz1); continue; }
    if (k.district === 'lagoon') { buildLagoon(ix0, iz0, ix1, iz1); continue; }
    if (k.district === 'plaza') { buildPlaza(ix0, iz0, ix1, iz1); continue; }
    if (k.district === 'tower') { buildTower(ix0, iz0, ix1, iz1); continue; }
    if (k.district === 'spawn') { buildSpawn(ix0, iz0, ix1, iz1); continue; }
    if (LM.build(k.district, ix0, iz0, ix1, iz1)) continue;
    buildBlock(k.district, ix0, iz0, ix1, iz1);
  }

  // --- a block of buildings: lots, rope bridges over the alleys --------------------------------
  function buildBlock(district, x0, z0, x1, z1) {
    const alongX = (x1 - x0) >= (z1 - z0);
    const long0 = alongX ? x0 : z0, long1 = alongX ? x1 : z1, short0 = alongX ? z0 : x0, short1 = alongX ? z1 : x1;
    const target = { downtown: 20, midrise: 15, low: 12 }[district];
    const rows = [];
    let rowAlley = 0;
    if (short1 - short0 > 26 && rnd() < 0.7) {
      const mid = lerp(short0, short1, 0.42 + 0.16 * rnd());
      rowAlley = rnd() < c.alleyChance + 0.2 ? c.alley : 0;
      rows.push([short0, mid - rowAlley / 2], [mid + rowAlley / 2, short1]);
    } else rows.push([short0, short1]);
    const lotsByRow = [];
    for (const [r0, r1] of rows) {
      const n = Math.max(1, Math.round((long1 - long0) / target));
      const lots = [];
      let p = long0;
      for (let i = 0; i < n; i++) {
        const q = i === n - 1 ? long1 : Math.min(long1, p + (long1 - long0) / n * (0.8 + 0.4 * rnd()));
        const gap = i < n - 1 && rnd() < c.alleyChance ? c.alley : 0;
        const rect = alongX ? [p, r0, q - gap / 2, r1] : [r0, p, r1, q - gap / 2];
        if (rect[2] - rect[0] > 6 && rect[3] - rect[1] > 6) lots.push({ rect, gapAfter: gap, h: lotHeight(district, rect) });
        p = q + gap / 2;
      }
      lotsByRow.push(lots);
    }
    // rope bridges: neighbours across an alley get the same roof height and a plank bridge
    const bridges = [];
    for (const lots of lotsByRow) for (let i = 0; i < lots.length - 1; i++) {
      if (lots[i].gapAfter > 0 && rnd() < J.ropeBridgeChance) { lots[i + 1].h = lots[i].h; lots[i].flat = lots[i + 1].flat = true; bridges.push([lots[i], lots[i + 1], alongX ? 'x' : 'z']); }
    }
    if (lotsByRow.length === 2 && rowAlley > 0) {
      for (const a of lotsByRow[0]) {
        const b = lotsByRow[1].find((o) => overlap1(a, o, alongX) > 4 && !o.bridged);
        if (b && rnd() < J.ropeBridgeChance * 0.6) { b.h = a.h; a.flat = b.flat = true; b.bridged = true; bridges.push([a, b, alongX ? 'z' : 'x']); }
      }
    }
    for (const lots of lotsByRow) for (const l of lots) lot(district, l, { x0, z0, x1, z1 });
    for (const lots of lotsByRow) for (const l of lots) if (l.gapAfter > 0) {   // alley clutter
      const [a0, b0, a1, b1] = l.rect, g = l.gapAfter;
      const r = alongX ? [a1, b0, a1 + g, b1] : [a0, b1, a1, b1 + g];
      if (inCity((r[0] + r[2]) / 2, (r[1] + r[3]) / 2, -6)) D.alley(...r);
    }
    for (const [a, b, axis] of bridges) ropeBridge(a, b, axis);
  }
  function overlap1(a, b, alongX) { return alongX
    ? Math.min(a.rect[2], b.rect[2]) - Math.max(a.rect[0], b.rect[0])
    : Math.min(a.rect[3], b.rect[3]) - Math.max(a.rect[1], b.rect[1]); }

  function lotHeight(district, [x0, z0, x1, z1]) {
    const [hMin, hMax] = c.heights[district];
    let h = lerp(hMin, hMax, rnd() * 0.6 + rnd() * 0.4);
    if (district === 'downtown') h *= lerp(1.4, 0.75, Math.min(1, Math.hypot((x0 + x1) / 2 - CORE.x, (z0 + z1) / 2 - CORE.z) / c.downtownRadius));   // a 'mountain' of towers
    return Math.max(8, Math.round(h));
  }

  function lot(district, l, block) {
    const [x0, z0, x1, z1] = l.rect, h = l.h;
    if (![[x0, z0], [x0, z1], [x1, z0], [x1, z1]].every(([x, z]) => inCity(x, z))) {   // off the city edge: jungle lot
      slab(x0, z0, x1, z1, COL.grass, 0.22);
      for (let i = 0, n = Math.max(1, Math.round((x1 - x0) * (z1 - z0) / 90)); i < n; i++) {
        const tx = lerp(x0 + 2, x1 - 2, rnd()), tz = lerp(z0 + 2, z1 - 2, rnd());
        if (inCity(tx, tz, 4)) tree(tx, 0.16, tz, rnd() < 0.4 ? 'palm' : 'round', 1 + rnd());
      }
      return;
    }
    const tall = district === 'downtown';
    const brick = !tall && rnd() < 0.4;
    const upper = tall ? pick(rnd, [TILE.GLASS, TILE.OFFICE, TILE.PLASTER, TILE.GLASS]) : brick ? TILE.BRICK : pick(rnd, [TILE.PLASTER, TILE.PLASTER, TILE.BALCONY]);
    const ground = tall ? pick(rnd, [TILE.LOBBY, TILE.SHOP]) : brick ? TILE.SHOP_BRICK : TILE.SHOP;
    const color = tall ? pick(rnd, TOWERS) : brick ? pick(rnd, BRICK) : pick(rnd, PAINT);
    const fire = !tall && rnd() < (brick ? 0.7 : 0.3) ? 3 + Math.floor(rnd() * 2) : 0;
    const glassy = upper === TILE.GLASS;   // glass tile = 2 x 2 panes, so a bigger bay keeps panes chunky
    const style = [glassy ? 5.2 : tall ? 3.4 : 3, glassy ? 7.2 : tall ? 3.8 : 3.3, upper, ground];
    const extra = [fire, 0.55 + rnd() * 0.3, Math.floor(rnd() * 997)];
    let tx0 = x0, tz0 = z0, tx1 = x1, tz1 = z1, y = 0, wallTop = 0;
    const tiers = !l.flat && h > 40 && Math.min(x1 - x0, z1 - z0) > 14 && rnd() < 0.7 ? 2 : 1;
    for (let t = 0; t < tiers; t++) {
      const top = t === tiers - 1 ? h : Math.round(h * lerp(0.6, 0.75, rnd()));
      building(tx0, y, tz0, tx1, top, tz1, color, style, extra);
      if (t === 0) wallTop = top;
      y = top;
      if (t < tiers - 1) { tx0 += 3; tz0 += 3; tx1 -= 3; tz1 -= 3; }
    }
    // street-facing sides (on the block edge): awnings, vines, wall signs
    const sides = [];
    if (Math.abs(x0 - block.x0) < 0.1) sides.push(['x', -1, x0, z0, z1]);
    if (Math.abs(x1 - block.x1) < 0.1) sides.push(['x', 1, x1, z0, z1]);
    if (Math.abs(z0 - block.z0) < 0.1) sides.push(['z', -1, z0, x0, x1]);
    if (Math.abs(z1 - block.z1) < 0.1) sides.push(['z', 1, z1, x0, x1]);
    for (const [axis, f, w, a, b] of sides) {
      if (!tall && rnd() < 0.65) out.awnings.push({ axis, facing: f, at: w, a: a + 1, b: b - 1, y: 3.1, depth: 1.4, color: pick(rnd, AWNING) });
      if (rnd() < J.vineChance) for (let i = 0, n = 1 + Math.floor(rnd() * 3); i < n; i++) hangingVine(axis, f, w, lerp(a + 1, b - 1, rnd()), tiers > 1 ? Math.round(h * 0.6) : h, Math.min(h - 2, 4 + rnd() * 12));
      if (!tall && h > 12 && rnd() < 0.18) wallSign(axis, f, w, (a + b) / 2, Math.min(h - 5, 7 + rnd() * 4), b - a);
    }
    D.facade({ sides, style, wallTop, tall, glassy, district, fire, seed: extra[2] });
    roofTop(district, tx0, tz0, tx1, tz1, y, tiers > 1 ? [] : sides, l.flat);
  }

  function roofTop(district, x0, z0, x1, z1, y, sides, flat) {
    const w = x1 - x0, d = z1 - z0;
    out.roofs.push({ x0, z0, x1, z1, y, district, flat: !!flat });
    if (w < 8 || d < 8) return;
    const rx = (m) => lerp(x0 + m, x1 - m, rnd()), rz = (m) => lerp(z0 + m, z1 - m, rnd());
    if (rnd() < J.roofGardenChance) {
      slab(x0 + 1, z0 + 1, x1 - 1, z1 - 1, COL.garden, 0.15, y);
      for (let i = 0, n = 2 + Math.floor(rnd() * 4); i < n; i++) tree(rx(2), y, rz(2), 'bush', 0.7 + rnd() * 0.6, false);
    }
    if (rnd() < J.roofTreeChance && w > 10 && d > 10) tree(rx(4), y, rz(4), D.kind(rnd() < 0.25 ? 'palm' : 'round', 'roof'), 1.3 + rnd() * 0.9);
    if (!flat && district !== 'downtown' && rnd() < 0.35) {    // wooden water tower on legs
      const r = 1.5 + rnd() * 0.4, x = rx(r + 1), z = rz(r + 1);
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) deco(x + dx * r * 0.7 - 0.12, y, z + dz * r * 0.7 - 0.12, x + dx * r * 0.7 + 0.12, y + 2.2, z + dz * r * 0.7 + 0.12, COL.lamp);
      cyl(x, y + 2.2, z, r, 3.2, COL.tank, false);
      out.cyls.push({ x, y0: y + 5.4, z, r: r * 1.05, h: 1.1, color: 0x6b4a33, sides: 10, cone: true });
      solidBox(x - r, y, z - r, x + r, y + 6.3, z + r);
    }
    for (let i = 0, n = Math.floor(rnd() * 3); i < n; i++) {   // AC units
      const aw = 1.4 + rnd(), ad = 1.2 + rnd(), x = rx(aw), z = rz(ad);
      prop(x - aw / 2, y, z - ad / 2, x + aw / 2, y + 1, z + ad / 2, COL.ac);
    }
    if (rnd() < 0.18 && sides.length) {   // rooftop billboard facing a street
      const [axis, f, wpos, a, b] = sides[0];
      const bw = Math.min(10, (b - a) - 2), bh = bw * 0.5, mid = (a + b) / 2, inset = 2.5;
      if (bw > 5) {
        const p = wpos - f * inset;
        billboard(axis, f, p, mid, y + 2.2, bw, bh);
        for (const o of [-bw / 3, bw / 3]) {   // legs
          if (axis === 'x') deco(p - 0.15, y, mid + o - 0.15, p + 0.15, y + 2.2, mid + o + 0.15, COL.billboardFrame);
          else deco(mid + o - 0.15, y, p - 0.15, mid + o + 0.15, y + 2.2, p + 0.15, COL.billboardFrame);
        }
        if (axis === 'x') deco(p - 0.08, y + 1.1, mid - bw / 3, p + 0.08, y + 1.22, mid + bw / 3, COL.billboardFrame);   // truss brace
        else deco(mid - bw / 3, y + 1.1, p - 0.08, mid + bw / 3, y + 1.22, p + 0.08, COL.billboardFrame);
      }
    }
    D.roof(x0, z0, x1, z1, y, flat);
  }

  function billboard(axis, facing, p, mid, y, w, h) {
    out.billboards.push({ axis, facing, p: p + facing * 0.21, mid, y, w, h, design: Math.floor(rnd() * 8) });
    if (axis === 'x') prop(p - 0.2, y, mid - w / 2, p + 0.2, y + h, mid + w / 2, COL.billboardFrame);
    else prop(mid - w / 2, y, p - 0.2, mid + w / 2, y + h, p + 0.2, COL.billboardFrame);
  }
  function wallSign(axis, f, wpos, mid, y, len) {
    const w = Math.min(7, len - 3), h = w * 0.55;
    if (w < 4) return;
    out.billboards.push({ axis, facing: f, p: wpos + f * 0.06, mid, y, w, h, design: Math.floor(rnd() * 8) });
  }

  function hangingVine(axis, f, wpos, along, top, len) {
    const pts = [], ph = rnd() * 6, w = wpos + f * 0.3;
    for (let t = 0; t <= len; t += 0.7) {
      const sway = Math.sin(ph + t * 0.7) * 0.35;
      pts.push(axis === 'x' ? [w, top - t, along + sway] : [along + sway, top - t, w]);
    }
    out.vines.push({ pts, kind: 'hang' });
  }

  function ropeBridge(a, b, axis) {
    const y = a.h;
    let x0, x1, z0, z1;
    const [ax0, az0, ax1, az1] = a.rect, [bx0, bz0, bx1, bz1] = b.rect;
    if (axis === 'x') {
      const zc = (Math.max(az0, bz0) + Math.min(az1, bz1)) / 2;
      x0 = Math.min(ax1, bx1); x1 = Math.max(ax0, bx0); z0 = zc - 0.8; z1 = zc + 0.8;
    } else {
      const xc = (Math.max(ax0, bx0) + Math.min(ax1, bx1)) / 2;
      z0 = Math.min(az1, bz1); z1 = Math.max(az0, bz0); x0 = xc - 0.8; x1 = xc + 0.8;
    }
    if ((axis === 'x' ? x1 - x0 : z1 - z0) < 1) return;
    solidBox(x0, y - 0.2, z0, x1, y, z1);   // walkable deck (one box)
    const L = axis === 'x' ? x1 - x0 : z1 - z0;
    for (let s = 0.05; s < L - 0.1; s += 0.42) {   // planks (drawn only)
      if (axis === 'x') deco(x0 + s, y - 0.18, z0, x0 + s + 0.34, y + 0.01, z1, COL.wood);
      else deco(x0, y - 0.18, z0 + s, x1, y + 0.01, z0 + s + 0.34, COL.wood);
    }
    // posts (collide: something to grab) + sagging rope rails
    const ends = axis === 'x' ? [[[x0, z0], [x1, z0]], [[x0, z1], [x1, z1]]] : [[[x0, z0], [x0, z1]], [[x1, z0], [x1, z1]]];
    for (const [p0, p1] of ends) {
      for (const [px, pz] of [p0, p1]) prop(px - 0.1, y, pz - 0.1, px + 0.1, y + 1.1, pz + 0.1, COL.wood);
      for (const yy of [y + 1.05, y + 0.55]) {
        const N = 6;
        for (let i = 0; i < N; i++) {
          const t0 = i / N, t1 = (i + 1) / N, s0 = 0.3 * 4 * t0 * (1 - t0), s1 = 0.3 * 4 * t1 * (1 - t1);
          out.ropes.push([lerp(p0[0], p1[0], t0), yy - s0, lerp(p0[1], p1[1], t0), lerp(p0[0], p1[0], t1), yy - s1, lerp(p0[1], p1[1], t1)]);
        }
      }
    }
    out.landmarks.bridges = (out.landmarks.bridges || 0) + 1;
  }

  // --- sidewalks: lamps, benches, bins, hydrants, planters, trees ------------------------------
  function streetProps(k) {
    const edges = [   // curb line [x0, z0, x1, z1, inward nx, nz]
      [k.x0 + 0.7, k.z0 + 0.7, k.x1 - 0.7, k.z0 + 0.7, 0, 1], [k.x0 + 0.7, k.z1 - 0.7, k.x1 - 0.7, k.z1 - 0.7, 0, -1],
      [k.x0 + 0.7, k.z0 + 0.7, k.x0 + 0.7, k.z1 - 0.7, 1, 0], [k.x1 - 0.7, k.z0 + 0.7, k.x1 - 0.7, k.z1 - 0.7, -1, 0],
    ];
    const onMain = (e) => (e[4] === 0 ? Math.abs(Math.abs(e[1]) - PB - M / 2) < M / 2 + 2 : Math.abs(e[0]) < M / 2 + 2);
    for (const e of edges) {
      const L = Math.hypot(e[2] - e[0], e[3] - e[1]), dx = (e[2] - e[0]) / L, dz = (e[3] - e[1]) / L;
      const palms = onMain(e);
      for (let s = 4, i = 0; s < L - 3; s += 11, i++) {
        const x = e[0] + dx * s, z = e[1] + dz * s, slot = i % 4;
        if (!inCity(x, z)) continue;
        if (slot === 0) { prop(x - 0.09, 0, z - 0.09, x + 0.09, 4.4, z + 0.09, COL.lamp); D.lamp(x, z); }
        else if (slot === 2 && (palms || k.district === 'low' || k.district === 'park')) tree(x + e[4] * 0.6, 0.12, z + e[5] * 0.6, D.kind(palms ? 'palm' : 'round', 'street'), palms ? 0.9 + rnd() * 0.2 : 0.75 + rnd() * 0.3);
        else if (slot === 1 && rnd() < 0.5) {   // bench facing the street (a bus stop on the avenue)
          if (palms && D.roll() < 0.35) { D.busStop(x, z, e[4], e[5]); continue; }
          const bx = x + e[4] * 1.4, bz = z + e[5] * 1.4;
          if (e[4] === 0) { prop(bx - 0.9, 0, bz - 0.25, bx + 0.9, 0.45, bz + 0.25, COL.bench); deco(bx - 0.9, 0.45, bz + e[5] * 0.25 - 0.05, bx + 0.9, 0.95, bz + e[5] * 0.25 + 0.05, COL.bench); }
          else { prop(bx - 0.25, 0, bz - 0.9, bx + 0.25, 0.45, bz + 0.9, COL.bench); deco(bx + e[4] * 0.25 - 0.05, 0.45, bz - 0.9, bx + e[4] * 0.25 + 0.05, 0.95, bz + 0.9, COL.bench); }
        } else if (slot === 3) {
          const r = rnd();
          if (r < 0.3) cyl(x, 0.12, z, 0.3, 0.9, COL.bin);
          else if (r < 0.45) cyl(x, 0.12, z, 0.17, 0.7, COL.hydrant);
          else if (r < 0.75) { prop(x - 0.9, 0, z - 0.45, x + 0.9, 0.6, z + 0.45, COL.planter); tree(x - 0.4, 0.6, z, 'bush', 0.55, false); tree(x + 0.45, 0.6, z, 'bush', 0.5, false); }
          D.curbItem(x, z, r, e[4], e[5]);
        }
      }
    }
  }

  // --- landmarks ---------------------------------------------------------------------------------
  function buildTower(x0, z0, x1, z1) {
    const T = c.tower, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    building(x0, 0, z0, x1, 12, z1, 0xe8dcc6, [3, 4, TILE.OFFICE, TILE.LOBBY], [0, 0.7, 11]);   // podium
    slab(x0 + 1, z0 + 1, x1 - 1, z1 - 1, COL.garden, 0.15, 12);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) tree(cx + dx * (x1 - x0) * 0.36, 12, cz + dz * (z1 - z0) * 0.36, 'palm', 1.1);
    const s = Math.min(30, Math.min(x1 - x0, z1 - z0) - 10) / 2, st = [5, 7.2, TILE.GLASS, TILE.GLASS];
    const h1 = Math.round(T.height * 0.7), h2 = Math.round(T.height * 0.9);
    out.cyls.push({ x: cx, y0: T.height + T.spire * 0.55, z: cz, r: 2.2, h: 1.4, color: 0xfff1b8, sides: 12, lamp: true });   // glowing crown light
    tree(cx + s - 9, T.height, cz, 'round', 2.4, false);
    building(cx - s, 12, cz - s, cx + s, h1, cz + s, COL.tower, st, [0, 0.6, 23]);
    building(cx - s + 3, h1, cz - s + 3, cx + s - 3, h2, cz + s - 3, COL.tower, st, [0, 0.6, 37]);
    building(cx - s + 6, h2, cz - s + 6, cx + s - 6, T.height, cz + s - 6, COL.crown, [3, 3.6, TILE.OFFICE, TILE.OFFICE], [0, 0.9, 41]);
    prop(cx - 0.7, T.height, cz - 0.7, cx + 0.7, T.height + T.spire, cz + 0.7, COL.spire);
    slab(cx - s + 3.5, cz - s + 3.5, cx + s - 3.5, cz + s - 3.5, COL.garden, 0.15, h2);
    tree(cx - s + 7, h1, cz - s + 1.5, 'round', 1.8); tree(cx + s - 6, h2, cz + s - 6, 'round', 1.5);
    hangingVine('x', -1, cx - s, cz, h1, 18); hangingVine('z', 1, cz + s, cx - 4, h1, 22); hangingVine('x', 1, cx + s, cz + 5, h1, 14);
    out.landmarks.tower = { x: cx, z: cz, h: T.height + T.spire };
  }

  function buildPlaza(x0, z0, x1, z1) {
    slab(x0 - 1, z0 - 1, x1 + 1, z1 + 1, COL.plaza, 0.22);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    cyl(cx, 0, cz, 6, 0.8, COL.stone, true, 24);                                              // fountain basin
    out.cyls.push({ x: cx, y0: 0.8, z: cz, r: 5.5, h: 0.02, color: 0x5cc8f0, sides: 24 });   // water
    cyl(cx, 0, cz, 0.7, 3.2, COL.stone, true, 12);
    out.cyls.push({ x: cx, y0: 3.2, z: cz, r: 2, h: 0.4, color: COL.stone, sides: 16 });
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      tree(cx + dx * (x1 - x0) * 0.34, 0.14, cz + dz * (z1 - z0) * 0.34, 'round', 1.1);
      const bx = cx + dx * (x1 - x0) * 0.18, bz = cz + dz * (z1 - z0) * 0.34;
      prop(bx - 1, 0, bz - 0.3, bx + 1, 0.45, bz + 0.3, COL.bench);
    }
    out.landmarks.plaza = { x: cx, z: cz };
  }

  function buildPark(x0, z0, x1, z1) {
    slab(x0, z0, x1, z1, COL.grass, 0.22);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    slab(cx - 1.8, z0, cx + 1.8, z1, COL.plaza, 0.28);
    slab(x0, cz - 1.8, x1, cz + 1.8, COL.plaza, 0.29);
    for (let x = x0 + 4; x < x1 - 3; x += 8) for (let z = z0 + 4; z < z1 - 3; z += 8) {
      const tx = x + (rnd() - 0.5) * 4, tz = z + (rnd() - 0.5) * 4;
      if (Math.abs(tx - cx) < 4 || Math.abs(tz - cz) < 4 || Math.hypot(tx - cx - 6, tz - cz - 6) < 7) continue;
      const r = rnd();
      tree(tx, 0.16, tz, D.kind(r < 0.2 ? 'palm' : r < 0.85 ? 'round' : 'bush', 'park'), r < 0.85 ? 1.1 + rnd() * 0.9 : 0.9);
    }
    D.ferns(x0 + 1.5, z0 + 1.5, x1 - 1.5, z1 - 1.5, 0.22, 30, tree);
    D.parkBorder(x0, z0, x1, z1, cx, cz);
    tree(cx + 6, 0.16, cz + 6, 'round', 3.2);   // a big jungle tree with tire swings
    for (const o of [-2.5, 2.5]) tireSwing(cx + 6 + o, 9.5, cz + 9, 0.6);
    if (!out.landmarks.park) out.landmarks.park = { x: cx, z: cz };
  }

  function buildLagoon(x0, z0, x1, z1) {   // open water in the park band: ponds, a wooden footbridge, palms
    slab(x0, z0, x1, z1, COL.grass, 0.22);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
    for (const [px, pz, rx, rz] of [[cx - w * 0.18, cz, w * 0.28, d * 0.34], [cx + w * 0.24, cz + d * 0.08, w * 0.17, d * 0.25]]) {   // ponds (drawn as layered slabs = soft edge)
      slab(px - rx - 1.2, pz - rz - 1.2, px + rx + 1.2, pz + rz + 1.2, 0xf2d79b, 0.23);
      slab(px - rx, pz - rz, px + rx, pz + rz, 0x37b6e8, 0.24);
      slab(px - rx * 0.6, pz - rz * 0.6, px + rx * 0.6, pz + rz * 0.6, 0x2a9fd8, 0.245);
    }
    const by = 0.9;   // footbridge across the big pond (walkable)
    prop(cx - w * 0.18 - 1.6, 0, cz - d * 0.34 - 2, cx - w * 0.18 + 1.6, by, cz + d * 0.34 + 2, COL.wood);
    for (let z = cz - d * 0.34 - 1.8; z < cz + d * 0.34 + 1.8; z += 0.8) deco(cx - w * 0.18 - 1.7, by - 0.08, z, cx - w * 0.18 + 1.7, by + 0.04, z + 0.6, 0xb98552);
    for (const sx of [-1.6, 1.6]) for (let z = cz - d * 0.34 - 2; z <= cz + d * 0.34 + 2; z += 3) deco(cx - w * 0.18 + sx - 0.08, by, z - 0.08, cx - w * 0.18 + sx + 0.08, by + 1, z + 0.08, 0x7a5232);
    for (let i = 0; i < 18; i++) {   // palms + bushes on the shore
      const a = rnd() * 6.28, tx = cx + Math.cos(a) * w * 0.44, tz = cz + Math.sin(a) * d * 0.42;
      tree(tx, 0.22, tz, rnd() < 0.55 ? 'palm' : D.kind('round', 'park'), 0.9 + rnd() * 0.6);
    }
    D.ferns(x0 + 1.5, z0 + 1.5, x1 - 1.5, z1 - 1.5, 0.22, 16, (x, y, z, ...a) => (Math.abs(x - cx) > w * 0.35 || Math.abs(z - cz) > d * 0.38) && tree(x, y, z, ...a));
    out.landmarks.lagoon = { x: cx, z: cz };
    if (!out.landmarks.park) out.landmarks.park = { x: cx, z: cz };
  }

  function buildGrove(k) {   // island edge cells: jungle (on the grass circle)
    for (let x = k.x0 + 4; x < k.x1 - 2; x += 9) for (let z = k.z0 + 4; z < k.z1 - 2; z += 9) {
      const tx = x + (rnd() - 0.5) * 5, tz = z + (rnd() - 0.5) * 5;
      if (!inCity(tx, tz, -2)) continue;
      const r = rnd();
      tree(tx, 0, tz, D.kind(r < 0.35 ? 'palm' : r < 0.85 ? 'round' : 'bush', 'grove'), r < 0.85 ? 1 + rnd() * 1.2 : 1);
    }
    D.ferns(k.x0 + 2, k.z0 + 2, k.x1 - 2, k.z1 - 2, 0.02, 6, (x, y, z, ...a) => inCity(x, z, -2) && tree(x, y, z, ...a));
  }

  function tireSwing(x, topY, z, ropeLen) {
    const y = topY - 0.45 - ropeLen;
    out.ropes.push([x, topY, z, x, y + 0.45, z]);
    out.tires.push({ x, y, z, rot: rnd() * Math.PI });
  }

  function buildSpawn(bx0, bz0, bx1, bz1) {
    // Arrival roof (26 × 30 m, spawnRoofHeight up) at the north edge of its block, view open toward
    // the tower. Neighbours east/west/south at the same height, joined by rope bridges, with taller
    // parts behind = first climbs and webs.
    const h = c.spawnRoofHeight, cxb = (bx0 + bx1) / 2;
    const x0 = cxb - 13, x1 = cxb + 13, z0 = bz0, z1 = bz0 + 30;
    building(x0, 0, z0, x1, h, z1, COL.spawn, [3, 3.4, TILE.PLASTER, TILE.SHOP], [3, 0.6, 5, 0]);
    const t = 0.4, ph = 0.35;
    prop(x0, h, z0, x1, h + ph, z0 + t, COL.parapet); prop(x0, h, z1 - t, x1, h + ph, z1, COL.parapet);
    prop(x0, h, z0 + t, x0 + t, h + ph, z1 - t, COL.parapet); prop(x1 - t, h, z0 + t, x1, h + ph, z1 - t, COL.parapet);
    slab(x0 + 2, z0 + 2, x0 + 9, z0 + 9, COL.garden, 0.15, h); tree(x0 + 5.5, h, z0 + 5.5, 'round', 1.6);
    slab(x1 - 9, z0 + 2, x1 - 2, z0 + 9, COL.garden, 0.15, h); tree(x1 - 5.5, h, z0 + 5.5, 'palm', 1.2);
    const nb = (ax0, az0, ax1, az1, axis, side = 0) => {
      if (ax1 - ax0 < 5 || az1 - az0 < 5) return null;
      const col = pick(rnd, PAINT), st = [3, 3.4, pick(rnd, [TILE.PLASTER, TILE.BALCONY, TILE.BRICK]), TILE.SHOP];
      building(ax0, 0, az0, ax1, h, az1, col, st, [4, 0.6, Math.floor(rnd() * 997)]);
      // taller part away from where the bridge lands (side neighbours: north end; south ones: back half)
      const top = h + 10 + Math.round(rnd() * 14);
      // side neighbours: the far half is taller (the bridge lands on the near half) = something to web at eye height
      if (axis === 'x' && ax1 - ax0 > 10) building(side > 0 ? ax0 + 6 : ax0, h, az0, side > 0 ? ax1 : ax1 - 6, top, az1, col, st, [4, 0.6, Math.floor(rnd() * 997)]);
      else if (axis === 'x') building(ax0, h, az0, ax1, top, az0 + 10, col, st, [4, 0.6, Math.floor(rnd() * 997)]);
      else if (az1 - az0 > 12) building(ax0, h, az0 + 6, ax1, top, az1, col, st, [4, 0.6, Math.floor(rnd() * 997)]);
      return { rect: [ax0, az0, ax1, az1], h, axis };
    };
    const me = { rect: [x0, z0, x1, z1], h };
    const mx = lerp(bx0, bx1, 0.5);
    const west = nb(bx0, bz0, x0 - 5, z1, 'x', -1), east = nb(x1 + 5, bz0, bx1, z1, 'x', 1);
    const sw = nb(bx0, z1 + 5, mx - 2.5, bz1, 'z');
    nb(mx + 2.5, z1 + 5, bx1, bz1, 'z');
    for (const n of [west, east, sw]) if (n) ropeBridge(me, n, n.axis);
    hangingVine('z', -1, z0, x0 + 8, h, 10); hangingVine('z', -1, z0, x1 - 6, h, 14);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    out.portal = { x: cx, y: h, z: z1 - 4, facing: -1, to: 'lobby' };
    out.spawn = { x: cx, y: h, z: cz };
    out.landmarks.spawn = { x: cx, z: cz };
  }

  const onAvenue = (x, z) => (Math.abs(z) > PB - 10 && Math.abs(z) < PB + M + 10) || Math.abs(x) < M / 2 + 10;   // keep the long swing lines clear
  D.workZones(xs.streets, zs.streets, (x, z) => inCity(x, z, -30) && !onAvenue(x, z));

  // --- vines with tire swings across streets (between facing walls) ----------------------------
  const faceAt = (axis, side, wpos, along, y) => out.buildings.find((b) => {
    if (b.max.y < y + 1 || b.min.y > y) return false;
    if (axis === 'x') return Math.abs((side < 0 ? b.max.x : b.min.x) - wpos) < 2 && along > b.min.z + 1 && along < b.max.z - 1;
    return Math.abs((side < 0 ? b.max.z : b.min.z) - wpos) < 2 && along > b.min.x + 1 && along < b.max.x - 1;
  });
  const crossable = (q) => q.kind !== 'edge';
  let tries = 0, made = 0;
  while (tries++ < 1500 && made < J.streetRopes) {
    const alongX = rnd() < 0.5, streets = (alongX ? xs.streets : zs.streets).filter(crossable);
    const s = pick(rnd, streets);
    const along = (rnd() - 0.5) * 2 * (alongX ? B : A) * 0.85, y = 7 + rnd() * 9, axis = alongX ? 'x' : 'z';
    const FA = faceAt(axis, -1, s.a - c.sidewalk, along, y), FB = faceAt(axis, 1, s.b + c.sidewalk, along, y);
    if (!FA || !FB) continue;
    const pa = axis === 'x' ? FA.max.x : FA.max.z, pb = axis === 'x' ? FB.min.x : FB.min.z;
    const sag = 1.2 + rnd() * 1.8, N = 10, pts = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, w = lerp(pa, pb, t), yy = y - sag * 4 * t * (1 - t);
      pts.push(axis === 'x' ? [w, yy, along] : [along, yy, w]);
    }
    out.vines.push({ pts, kind: 'drape' });
    if (rnd() < J.tireChance) {
      const n = 1 + Math.floor(rnd() * 2);
      for (let i = 0; i < n; i++) { const p = pts[Math.round((i + 1) / (n + 1) * N)]; tireSwing(p[0], p[1], p[2], 0.4 + rnd() * 1.2); }
    }
    made++;
  }

  // --- beach: palms, rocks, lighthouse -----------------------------------------------------------
  for (let i = 0, made = 0; i < 4000 && made < 150; i++) {
    const x = (rnd() - 0.5) * 2 * (A + S.beach), z = (rnd() - 0.5) * 2 * (B + S.beach);
    if (inCity(x, z, 8) || !onIsland(S, x, z, -6)) continue;
    made++;
    if (rnd() < 0.6) tree(x, 0, z, 'palm', 0.9 + rnd() * 0.5);
    else { const s = 1 + rnd() * 2.5; out.trees.push({ x, y: 0, z, kind: 'rock', s, seed: Math.floor(rnd() * 1e6) }); solidBox(x - s * 0.8, 0, z - s * 0.8, x + s * 0.8, s * 1.1, z + s * 0.8); }
  }
  {
    const x = -(A + S.beach - 14), z = 18;   // west tip, where the avenues end at the sun
    const stripes = 6, sh = 4;
    out.cyls.push({ x, y0: 0, z, r: 5, h: 1.2, color: COL.rock, sides: 12 });
    for (let i = 0; i < stripes; i++) out.cyls.push({ x, y0: 1.2 + i * sh, z, r: 2.6 - i * 0.15, h: sh, color: i % 2 ? COL.white : COL.red, sides: 12 });
    const top = 1.2 + stripes * sh;
    out.cyls.push({ x, y0: top, z, r: 2.2, h: 2.4, color: 0xfff1b8, sides: 12, lamp: true });
    out.cyls.push({ x, y0: top + 2.4, z, r: 2.6, h: 1.6, color: COL.red, sides: 12, cone: true });
    solidBox(x - 5, 0, z - 5, x + 5, 1.2, z + 5);
    solidBox(x - 2.4, 1.2, z - 2.4, x + 2.4, top + 4, z + 2.4);
    out.landmarks.lighthouse = { x, z };
    D.lighthouse(x, z);
  }
  // --- sand islet off the south shore, wooden docks + boats on the north shore -------------------
  {
    const x = c.islet.x, z = B + S.beach + c.islet.gap, r = c.islet.r;
    out.islets.push({ x, z, r });
    for (let i = 0; i < 5; i++) { const a = rnd() * 6.28, d = rnd() * r * 0.6; tree(x + Math.cos(a) * d, 0, z + Math.sin(a) * d, 'palm', 0.9 + rnd() * 0.5); }
    out.landmarks.islet = { x, z };
  }
  for (const dx of c.docks) {
    const z0 = -halfZ(S, dx, S.beach) + 6, z1 = z0 - 34, w = 3;
    prop(dx - w, 0, z1, dx + w, 0.7, z0, COL.wood);   // deck (solid from the ground: the ground is y 0 everywhere)
    for (let z = z1 + 0.2; z < z0 - 0.3; z += 0.9) deco(dx - w - 0.05, 0.64, z, dx + w + 0.05, 0.78, z + 0.7, 0xb98552);   // planks
    for (let z = z1; z <= z0; z += 6) for (const sx of [-1, 1]) prop(dx + sx * w - 0.18, 0, z - 0.18, dx + sx * w + 0.18, 1.6, z + 0.18, 0x7a5232);   // posts
    out.docks.push({ x: dx, z0, z1 });
    for (const side of [-1, 1]) {   // a little boat on each side
      const bx = dx + side * (w + 3.2), bz = z1 + 8 + rnd() * 16;
      out.boats.push({ x: bx, z: bz, color: pick(rnd, [0xe0453a, 0x2f8fd8, 0xf4c542, 0xf7f4ee]) });
      deco(bx - 1.3, -0.3, bz - 3.2, bx + 1.3, 0.7, bz + 3.2, out.boats[out.boats.length - 1].color);
      deco(bx - 1.1, 0.7, bz - 2.9, bx + 1.1, 0.78, bz + 2.9, 0xb98552);
      deco(bx - 0.08, 0.7, bz - 0.5, bx + 0.08, 6, bz - 0.34, 0x7a5232);   // mast
    }
  }
  out.landmarks.docks = c.docks.length;
  LM.finish();
  return out;
}
