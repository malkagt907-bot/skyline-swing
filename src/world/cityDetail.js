// City DETAIL pass (PURE data, no Three.js), from the user's asset sheet (2026-12-13):
// shop signs, vertical HOTEL signs, window AC units, roof huts + antennas, lantern street lamps,
// traffic lights, STOP / crossing signs, bus stops, mailboxes, bollards, park walls with iron fences,
// hedges and graffiti, construction zones (jersey + orange barriers, crowd fences, cones),
// alley clutter (crates, barrels, dumpsters), and the tree mix (oak, pine, pink blossom, ferns).
//
// It uses its OWN random stream, so the layout (streets, buildings, spawn) stays exactly as before.
// Everything solid is still an axis-aligned box. Signs are flat pictures: out.signs
// { x, y, z (centre), yaw, roll, w, h, design } with design = a name in render/cityTextures.js SIGNS.

import { mulberry32 } from './cityGen.js';

const C_ = {
  stone: 0xd9d2c4, stoneCap: 0xf1ebdf, iron: 0x2c3038, hedge: 0x4f9e3a, brick: 0xc4553f, wood: 0xb07a45,
  woodDark: 0x7e5330, metal: 0xb4bcc6, ac: 0xe3e7ea, grill: 0x9aa3ad, lamp: 0x2b3038, jersey: 0xd3cfc6,
  orange: 0xf06a2a, white: 0xf7f4ee, yellow: 0xf5c518, black: 0x2a2a2e, mailbox: 0x2f6fd0, barrelBlue: 0x2f6fd0,
  barrelRed: 0xd8432f, dumpster: 0x3a8a4e, bus: 0x2c7fb8, glass: 0xbfe3f5, hut: 0xe9e1d3, door: 0x8a5530,
};
const SHOPS = ['SHOP', 'CAFE', 'PIZZA', 'BAKERY', 'BANANAS', 'TOYS', 'BOOKS', 'DONUTS', 'SURF', 'ARCADE', 'FLOWERS', 'GYM'];
const VERTICAL = ['HOTEL', 'OPEN'];
const GRAFFITI = ['G_JUNGLE', 'G_SWING', 'G_MONKEY', 'G_WOW'];
const POSTERS = ['P_DREAM', 'P_SWING'];

export function createDetail(c, h) {
  const { out, prop, deco, solidBox, cyl } = h;
  const dr = mulberry32(c.seed * 7919 + 13);
  const pick = (arr) => arr[Math.floor(dr() * arr.length) % arr.length];
  const lerp = (a, b, t) => a + (b - a) * t;
  out.signs = [];
  // a flat sign on a wall / pole. (fx, fz) = the way it faces.
  const sign = (x, y, z, fx, fz, w, hh, design, roll = 0) => out.signs.push({ x, y, z, yaw: Math.atan2(fx, fz), roll, w, h: hh, design });
  // box from a point along a wall: axis 'x' = wall at x = wpos (facing f), along = z
  const wallBox = (axis, f, wpos, along, halfW, y0, y1, out0, out1, color, solid = false) => {
    const p0 = wpos + f * out0, p1 = wpos + f * out1;
    const a0 = Math.min(p0, p1), a1 = Math.max(p0, p1);
    const fn = solid ? prop : deco;
    if (axis === 'x') fn(a0, y0, along - halfW, a1, y1, along + halfW, color);
    else fn(along - halfW, y0, a0, along + halfW, y1, a1, color);
  };
  const wallPoint = (axis, f, wpos, along, off) => (axis === 'x' ? [wpos + f * off, along] : [along, wpos + f * off]);
  const faceVec = (axis, f) => (axis === 'x' ? [f, 0] : [0, f]);

  // --- crates, barrels, dumpsters, cones ---
  const crate = (x, y, z, s = 1) => {
    prop(x - 0.5 * s, y, z - 0.5 * s, x + 0.5 * s, y + s, z + 0.5 * s, C_.wood);
    deco(x - 0.52 * s, y + 0.45 * s, z - 0.52 * s, x + 0.52 * s, y + 0.55 * s, z + 0.52 * s, C_.woodDark);   // plank band
    deco(x - 0.08 * s, y, z - 0.52 * s, x + 0.08 * s, y + s, z + 0.52 * s, C_.woodDark);
  };
  const barrel = (x, y, z) => {
    const col = dr() < 0.6 ? C_.barrelBlue : C_.barrelRed;
    cyl(x, y, z, 0.32, 0.95, col, true, 12);
    out.cyls.push({ x, y0: y + 0.28, z, r: 0.335, h: 0.06, color: 0x1f2833, sides: 12 });
    out.cyls.push({ x, y0: y + 0.68, z, r: 0.335, h: 0.06, color: 0x1f2833, sides: 12 });
  };
  const cone = (x, z) => {
    out.cyls.push({ x, y0: 0.06, z, r: 0.28, h: 0.75, color: C_.orange, sides: 10, cone: true });
    out.cyls.push({ x, y0: 0.32, z, r: 0.18, h: 0.12, color: C_.white, sides: 10 });
    deco(x - 0.3, 0.06, z - 0.3, x + 0.3, 0.12, z + 0.3, C_.orange);
  };
  const acUnit = (x, y, z) => {
    prop(x - 0.6, y, z - 0.45, x + 0.6, y + 0.9, z + 0.45, C_.ac);
    out.cyls.push({ x, y0: y + 0.9, z, r: 0.32, h: 0.05, color: C_.grill, sides: 12 });
  };

  return {
    roll: () => dr(),
    /** Street-facing walls of one building: shop sign, AC units under windows, vertical sign. */
    facade({ sides, style, wallTop, tall, glassy, district, fire, seed }) {
      const [colW, floorH] = style;
      for (const [axis, f, w, a, b] of sides) {
        const [fx, fz] = faceVec(axis, f);
        if (!tall && b - a > 6 && dr() < 0.8) {   // shop sign above the awning
          const sw = Math.min(5, b - a - 2.5), along = lerp(a + 1.2 + sw / 2, b - 1.2 - sw / 2, dr());
          wallBox(axis, f, w, along, sw / 2 + 0.12, 3.32, 4.18, 0, 0.12, pick([C_.white, C_.woodDark, 0x2c3e50]));
          const [x, z] = wallPoint(axis, f, w, along, 0.13);
          sign(x, 3.75, z, fx, fz, sw, 0.72, pick(SHOPS));
        }
        if (!glassy && wallTop > 9 && dr() < 0.6) {   // window AC units on brackets (never on fire-escape columns)
          const floors = Math.floor(wallTop / floorH) - 1;
          for (let i = 0, n = 1 + Math.floor(dr() * 4); i < n; i++) {
            const bay = Math.floor(lerp(a + 1, b - 1, dr()) / colW), along = (bay + 0.5) * colW;
            if (along < a + 1 || along > b - 1) continue;
            if (fire > 0.5 && ((bay + seed) % fire + fire) % fire < 0.5) continue;
            const fl = 1 + Math.floor(dr() * Math.max(1, floors - 1)), y0 = (fl + 0.25) * floorH - 0.85;
            if (y0 + 1 > wallTop - 1) continue;
            wallBox(axis, f, w, along, 0.45, y0, y0 + 0.55, 0, 0.5, C_.ac);
            wallBox(axis, f, w, along, 0.38, y0 + 0.08, y0 + 0.47, 0.5, 0.53, C_.grill);
            wallBox(axis, f, w, along, 0.5, y0 - 0.06, y0, 0, 0.55, C_.metal);   // bracket shelf
          }
        }
        if (!glassy && district !== 'low' && wallTop >= 18 && b - a > 10 && dr() < 0.22) {   // vertical sign near a corner
          const along = dr() < 0.5 ? a + 2.2 : b - 2.2, y0 = 5.5, hh = Math.min(7, wallTop - 8);
          if (hh < 4) continue;
          wallBox(axis, f, w, along, 0.16, y0, y0 + hh, 0.25, 1.75, pick([0xe0453a, 0xe2558e, 0x2f8fd8]));
          wallBox(axis, f, w, along, 0.08, y0 + 0.4, y0 + 0.55, 0, 0.3, C_.iron);   // brackets
          wallBox(axis, f, w, along, 0.08, y0 + hh - 0.55, y0 + hh - 0.4, 0, 0.3, C_.iron);
          const d = pick(VERTICAL), mid = y0 + hh / 2;
          for (const s of [-1, 1]) {   // both sides of the board, facing along the street
            const [x, z] = wallPoint(axis, f, w, along + s * 0.17, 1.0);
            const [sx, sz] = axis === 'x' ? [0, s] : [s, 0];
            sign(x, mid, z, sx, sz, hh - 0.5, 1.25, d, Math.PI / 2);
          }
        }
      }
    },

    /** Roof: stair hut with a door, antenna, crates, extra AC. */
    roof(x0, z0, x1, z1, y, flat) {
      const w = x1 - x0, d = z1 - z0;
      if (flat || w < 10 || d < 10) return;
      if (dr() < 0.5) {
        const cx = dr() < 0.5 ? x0 + 2.8 : x1 - 2.8, cz = dr() < 0.5 ? z0 + 2.8 : z1 - 2.8;
        prop(cx - 1.4, y, cz - 1.3, cx + 1.4, y + 2.7, cz + 1.3, C_.hut);
        deco(cx - 1.55, y + 2.7, cz - 1.45, cx + 1.55, y + 2.92, cz + 1.45, C_.stoneCap);
        const s = cz < (z0 + z1) / 2 ? 1 : -1;   // door faces the roof middle
        deco(cx - 0.5, y, cz + s * 1.3 - 0.04, cx + 0.5, y + 2.05, cz + s * 1.3 + 0.04, C_.door);
      }
      if (dr() < 0.35) {
        const ax = lerp(x0 + 2, x1 - 2, dr()), az = lerp(z0 + 2, z1 - 2, dr()), ah = 3 + dr() * 3;
        deco(ax - 0.06, y, az - 0.06, ax + 0.06, y + ah, az + 0.06, C_.metal);
        deco(ax - 0.7, y + ah * 0.75, az - 0.04, ax + 0.7, y + ah * 0.75 + 0.08, az + 0.04, C_.metal);
        deco(ax - 0.45, y + ah * 0.9, az - 0.04, ax + 0.45, y + ah * 0.9 + 0.08, az + 0.04, C_.metal);
      }
      if (dr() < 0.25) { const cx = lerp(x0 + 2, x1 - 2, dr()), cz = lerp(z0 + 2, z1 - 2, dr()); crate(cx, y, cz); crate(cx + 1.1, y, cz + 0.2, 0.8); }
    },

    /** Lantern street lamp look (the pole collision box is made by cityGen). */
    lamp(x, z) {
      deco(x - 0.2, 0.16, z - 0.2, x + 0.2, 0.75, z + 0.2, C_.lamp);           // base
      deco(x - 0.13, 4.25, z - 0.13, x + 0.13, 4.4, z + 0.13, C_.lamp);         // collar
      out.cyls.push({ x, y0: 4.4, z, r: 0.2, h: 0.55, color: 0xfff1b8, sides: 8, lamp: true });
      out.cyls.push({ x, y0: 4.95, z, r: 0.32, h: 0.38, color: C_.lamp, sides: 8, cone: true });
    },

    /** Mailbox, bollards, nicer hydrant/bin (slot 3 of the sidewalk). r = cityGen's own roll. */
    curbItem(x, z, r, nx, nz) {
      if (r < 0.3) out.cyls.push({ x, y0: 1.02, z, r: 0.33, h: 0.08, color: 0x1f5a38, sides: 12 });   // bin lid
      else if (r < 0.45) {   // hydrant cap + side nozzles
        out.cyls.push({ x, y0: 0.82, z, r: 0.2, h: 0.08, color: 0xb82c2c, sides: 10 });
        out.cyls.push({ x, y0: 0.9, z, r: 0.1, h: 0.12, color: 0xb82c2c, sides: 8 });
        deco(x - 0.3, 0.48, z - 0.07, x + 0.3, 0.6, z + 0.07, 0xb82c2c);
      } else if (r >= 0.75 && r < 0.87) {   // mailbox
        prop(x - 0.3, 0.16, z - 0.28, x + 0.3, 1.1, z + 0.28, C_.mailbox);
        out.cyls.push({ x, y0: 1.1, z, r: 0.3, h: 0.12, color: C_.mailbox, sides: 12 });
        deco(x - 0.2 + nx * 0.29, 0.85, z - 0.2 + nz * 0.29, x + 0.2 + nx * 0.29, 0.9, z + 0.2 + nz * 0.29, 0x1b2a40);
      } else if (r >= 0.87) {   // three bollards
        for (const o of [-1.2, 0, 1.2]) {
          const bx = x + nz * o, bz = z + nx * o;
          cyl(bx, 0.16, bz, 0.12, 0.8, 0x3a3f48, true, 10);
          out.cyls.push({ x: bx, y0: 0.96, z: bz, r: 0.14, h: 0.08, color: 0xf5c518, sides: 10 });
        }
      }
    },

    /** Bus stop on the main avenue (replaces a bench). (nx, nz) points away from the street. */
    busStop(x, z, nx, nz) {
      const tx = nz, tz = nx;   // along the curb
      const at = (u, v) => [x + tx * u + nx * v, z + tz * u + nz * v];
      const bx = (u0, v0, u1, v1, y0, y1, color, solid) => {
        const [ax, az] = at(u0, v0), [cx, cz] = at(u1, v1);
        (solid ? prop : deco)(Math.min(ax, cx), y0, Math.min(az, cz), Math.max(ax, cx), y1, Math.max(az, cz), color);
      };
      for (const u of [-1.7, 1.7]) bx(u - 0.06, 1.9, u + 0.06, 2.02, 0.16, 2.6, C_.metal, true);      // back posts
      bx(-1.9, 0.4, 1.9, 2.15, 2.6, 2.72, C_.bus, false);                                               // roof
      bx(-1.7, 1.93, 1.7, 1.99, 0.5, 2.5, C_.glass, false);                                             // back glass
      bx(-1.2, 1.3, 1.2, 1.8, 0.16, 0.6, C_.wood, true);                                                // bench
      bx(1.7, 0.7, 1.76, 1.9, 0.5, 2.4, C_.bus, false);                                                 // side panel
      const [px, pz] = at(1.67, 1.3);
      sign(px, 1.45, pz, -tx, -tz, 1.0, 1.7, pick(POSTERS));                                            // poster inside the side panel
      const [sx, sz] = at(-2.4, 0.3);
      prop(sx - 0.05, 0.16, sz - 0.05, sx + 0.05, 2.9, sz + 0.05, C_.metal);
      sign(sx - nx * 0.06, 2.6, sz - nz * 0.06, -nx, -nz, 0.6, 0.6, 'BUS');
      sign(sx + nx * 0.06, 2.6, sz + nz * 0.06, nx, nz, 0.6, 0.6, 'BUS');
    },

    /** One street crossing: traffic lights on the avenue, STOP / crossing signs elsewhere. */
    intersection(sx, sz, inside) {
      const main = sx.kind === 'main' || sz.kind === 'main';
      const corners = [[sx.a - 1.3, sz.a - 1.3, 1, 1], [sx.b + 1.3, sz.b + 1.3, -1, -1], [sx.a - 1.3, sz.b + 1.3, 1, -1], [sx.b + 1.3, sz.a - 1.3, -1, 1]];
      if (main) {
        for (const [x, z, dx, dz] of corners.slice(0, 2)) {
          if (!inside(x, z)) continue;
          prop(x - 0.1, 0.16, z - 0.1, x + 0.1, 4.6, z + 0.1, C_.lamp);
          // arm reaches over the street along x, housing faces traffic coming along z
          const ax = x + dx * 3.2;
          deco(Math.min(x, ax), 4.35, z - 0.06, Math.max(x, ax), 4.47, z + 0.06, C_.lamp);
          deco(ax - 0.2, 3.25, z - 0.17, ax + 0.2, 4.35, z + 0.17, C_.black);
          for (const [i, col] of [[0, 0xff3b30], [1, 0xffcc00], [2, 0x34c759]]) {
            const y = 4.05 - i * 0.33;
            deco(ax - 0.12, y - 0.12, z - dz * 0.2 - 0.03, ax + 0.12, y + 0.12, z - dz * 0.2 + 0.03, col);
          }
          deco(x - 0.2, 2.2, z - 0.17, x + 0.2, 3.0, z + 0.17, C_.black);   // pedestrian light on the pole
        }
        return;
      }
      const [x, z, dx, dz] = corners[Math.floor(dr() * 4)];
      if (inside(x, z) && dr() < 0.75) {
        prop(x - 0.05, 0.16, z - 0.05, x + 0.05, 2.7, z + 0.05, C_.metal);
        sign(x, 2.35, z + dz * 0.07, 0, dz, 0.75, 0.75, 'STOP');
        sign(x, 2.35, z - dz * 0.07, 0, -dz, 0.75, 0.75, 'STOP_BACK');
      }
      const [x2, z2, dx2] = corners[(Math.floor(dr() * 4))];
      if ((x2 !== x || z2 !== z) && inside(x2, z2) && dr() < 0.6) {
        prop(x2 - 0.05, 0.16, z2 - 0.05, x2 + 0.05, 2.7, z2 + 0.05, C_.metal);
        sign(x2 + dx2 * 0.07, 2.35, z2, dx2, 0, 0.7, 0.7, 'WALK');
        sign(x2 - dx2 * 0.07, 2.35, z2, -dx2, 0, 0.7, 0.7, 'STOP_BACK');
      }
    },

    /** Alley between two buildings: crates, barrels, a dumpster, AC units. Rect = the gap. */
    alley(x0, z0, x1, z1) {
      const alongX = x1 - x0 > z1 - z0, L = alongX ? x1 - x0 : z1 - z0;
      if (L < 6) return;
      const at = (t, side) => (alongX ? [lerp(x0 + 2, x1 - 2, t), side < 0 ? z0 + 0.9 : z1 - 0.9] : [side < 0 ? x0 + 0.9 : x1 - 0.9, lerp(z0 + 2, z1 - 2, t)]);
      for (let i = 0, n = 1 + Math.floor(dr() * 3); i < n; i++) {
        const [x, z] = at(dr(), dr() < 0.5 ? -1 : 1), r = dr();
        if (r < 0.35) { crate(x, 0.16, z); if (dr() < 0.5) crate(x, 1.16, z, 0.8); }
        else if (r < 0.6) { barrel(x, 0.16, z); barrel(x + 0.7, 0.16, z + 0.2); }
        else if (r < 0.8) { prop(x - 0.9, 0.16, z - 0.6, x + 0.9, 1.4, z + 0.6, C_.dumpster); deco(x - 0.95, 1.4, z - 0.65, x + 0.95, 1.5, z + 0.65, 0x2c6b3c); }
        else acUnit(x, 0.16, z);
      }
    },

    /** Park border: stone pillars, low wall + iron fence, hedges, a graffiti wall, gaps for the paths. */
    parkBorder(x0, z0, x1, z1, cx, cz) {
      const t = 0.35, inset = 0.4;
      const edges = [   // [fixed axis, fixed value, from, to, outward sign, path centre]
        ['z', z0 + inset, x0, x1, -1, cx], ['z', z1 - inset, x0, x1, 1, cx],
        ['x', x0 + inset, z0, z1, -1, cz], ['x', x1 - inset, z0, z1, 1, cz],
      ];
      for (const [axis, v, from, to, o, pathC] of edges) {
        const seg = (a, b) => {   // one wall run between pillars
          const kind = dr(), box = (lo, hi, y0, y1, color, solid = true, th = t) => (axis === 'z'
            ? (solid ? prop : deco)(lo, y0, v - th / 2, hi, y1, v + th / 2, color)
            : (solid ? prop : deco)(v - th / 2, y0, lo, v + th / 2, y1, hi, color));
          if (kind < 0.55) {                       // low wall + iron fence
            box(a, b, 0.2, 0.75, C_.stone);
            for (let s = a + 0.2; s < b - 0.1; s += 0.32) box(s - 0.025, s + 0.025, 0.75, 1.85, C_.iron, false, 0.05);
            box(a, b, 1.72, 1.8, C_.iron, false, 0.07); box(a, b, 0.95, 1.01, C_.iron, false, 0.07);
            if (axis === 'z') solidBox(a, 0.75, v - 0.05, b, 1.85, v + 0.05); else solidBox(v - 0.05, 0.75, a, v + 0.05, 1.85, b);
          } else if (kind < 0.8) {                 // hedge
            box(a, b, 0.2, 1.4, C_.hedge, true, 0.9);
          } else {                                 // solid wall: brick or stone with graffiti
            const brick = dr() < 0.4;
            box(a, b, 0.2, 1.75, brick ? C_.brick : C_.stone);
            box(a - 0.02, b + 0.02, 1.75, 1.88, C_.stoneCap, false, t + 0.08);
            if (!brick && b - a > 3) {
              const mid = (a + b) / 2, gw = Math.min(b - a - 0.6, 4.5);
              if (axis === 'z') sign(mid, 0.98, v + o * (t / 2 + 0.02), 0, o, gw, gw * 0.42, pick(GRAFFITI));
              else sign(v + o * (t / 2 + 0.02), 0.98, mid, o, 0, gw, gw * 0.42, pick(GRAFFITI));
            }
          }
        };
        const pillar = (p) => {
          const [x, z] = axis === 'z' ? [p, v] : [v, p];
          prop(x - 0.35, 0.2, z - 0.35, x + 0.35, 2.15, z + 0.35, C_.stone);
          deco(x - 0.45, 2.15, z - 0.45, x + 0.45, 2.32, z + 0.45, C_.stoneCap);
          deco(x - 0.3, 2.32, z - 0.3, x + 0.3, 2.45, z + 0.3, C_.stoneCap);
        };
        // runs from each end to the path gap
        for (const [a, b] of [[from + 0.4, pathC - 2.6], [pathC + 2.6, to - 0.4]]) {
          if (b - a < 2) continue;
          const n = Math.max(1, Math.round((b - a) / 6)), step = (b - a) / n;
          for (let i = 0; i <= n; i++) pillar(a + i * step);
          for (let i = 0; i < n; i++) seg(a + i * step + 0.35, a + (i + 1) * step - 0.35);
        }
      }
    },

    /** A few road-works spots on side streets, next to the curb. */
    workZones(streetsX, streetsZ, inside) {
      const side = [...streetsX.map((s) => ['x', s]), ...streetsZ.map((s) => ['z', s])].filter(([, s]) => s.kind === 'street');
      for (let n = 0, tries = 0; n < 5 && tries < 60; tries++) {
        const [axis, s] = pick(side), along = (dr() - 0.5) * 2 * 200, curb = dr() < 0.5 ? s.a + 1.2 : s.b - 1.2;
        const P = (u, w) => (axis === 'x' ? [w, u] : [u, w]);   // u = along the street, w = across
        const [cx, cz] = P(along, curb);
        if (!inside(cx, cz)) continue;
        if (out.boxes.some((b) => cx > b.min.x - 4 && cx < b.max.x + 4 && cz > b.min.z - 4 && cz < b.max.z + 4 && b.min.y < 1)) continue;
        n++;
        const across = curb < (s.a + s.b) / 2 ? 1 : -1;
        const piece = (u0, w0, u1, w1, y0, y1, color, solid = true) => {
          const [ax, az] = P(along + u0, curb + across * w0), [bx, bz] = P(along + u1, curb + across * w1);
          (solid ? prop : deco)(Math.min(ax, bx), y0, Math.min(az, bz), Math.max(ax, bx), y1, Math.max(az, bz), color);
        };
        for (const u of [-3, -1, 1]) {   // jersey barriers with yellow/black stripes
          piece(u, 1.1, u + 1.9, 1.6, 0.06, 0.85, C_.jersey);
          for (let k = 0; k < 4; k++) piece(u + 0.1 + k * 0.45, 1.08, u + 0.32 + k * 0.45, 1.1, 0.5, 0.78, k % 2 ? C_.black : C_.yellow, false);
        }
        piece(3.2, 0.2, 4.4, 0.6, 0.06, 0.95, C_.orange);                       // orange barrier with white band
        piece(3.15, 0.18, 4.45, 0.62, 0.55, 0.7, C_.white, false);
        piece(-5.4, 0.1, -3.6, 0.16, 0.95, 1.05, C_.metal, false);              // crowd fence
        for (let k = 0; k < 6; k++) piece(-5.35 + k * 0.33, 0.1, -5.31 + k * 0.33, 0.16, 0.2, 1.0, C_.metal, false);
        piece(-5.4, 0.1, -3.6, 0.16, 0.18, 0.24, C_.metal, false);
        for (const u of [-6.2, 5.2]) { const [x, z] = P(along + u, curb + across * 0.6); cone(x, z); }
        const [bx, bz] = P(along + 5.4, curb + across * 1.8); barrel(bx, 0.06, bz);
      }
    },

    /** Tree mix like the sheet: oak, pine, pink blossom among the round trees. */
    kind(base, where) {
      if (base !== 'round') return base;
      const r = dr();
      if (where === 'park') return r < 0.3 ? 'blossom' : r < 0.6 ? 'oak' : 'round';
      if (where === 'grove') return r < 0.35 ? 'pine' : r < 0.6 ? 'oak' : 'round';
      if (where === 'street') return r < 0.3 ? 'blossom' : 'round';
      if (where === 'roof') return r < 0.2 ? 'blossom' : 'round';
      return base;
    },
    /** Ferns and small plants scattered on lawns. */
    ferns(x0, z0, x1, z1, y, n, tree) {
      for (let i = 0; i < n; i++) tree(lerp(x0, x1, dr()), y, lerp(z0, z1, dr()), 'fern', 0.8 + dr() * 0.6, false);
    },
    /** Keeper's house + big rocks at the lighthouse. */
    lighthouse(x, z) {
      const a = Math.atan2(-z, -x), hx = x + Math.cos(a) * 9, hz = z + Math.sin(a) * 9;
      prop(hx - 3, 0, hz - 2.5, hx + 3, 3.4, hz + 2.5, C_.white);
      for (let i = 0; i < 4; i++) deco(hx - 3.3 + i * 0.45, 3.4 + i * 0.5, hz - 2.8, hx + 3.3 - i * 0.45, 3.9 + i * 0.5, hz + 2.8, 0xd8432f);
      deco(hx - 0.5, 0, hz - 2.55, hx + 0.5, 2.1, hz - 2.45, C_.door);
      for (const [dx, dz] of [[-1.8, -2.55], [1.8, -2.55]]) deco(hx + dx - 0.45, 1.3, hz + dz - 0.06, hx + dx + 0.45, 2.3, hz + dz + 0.04, 0x79c3f2);
    },
  };
}
