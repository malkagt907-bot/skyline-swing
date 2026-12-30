// THE MAP PLAN (pure data, no three.js). Single source of truth for every island module.
// Axes are three.js axes: +X = EAST, -X = WEST, -Z = NORTH, +Z = SOUTH, +Y = up, 1 unit = 1 m.
// (The written spec uses +Z = north; every Z here is already flipped. Never use the spec's Z values directly.)

export const DIM = {
  cityHalfX: 470, cityHalfZ: 160, endR: 160,     // capsule: straight part |x| <= 310, round ends
  beach: 42, oceanY: -2, shoreY: -1.5, wallH: 3, wallT: 1.2,
  deckY: 18, deckW: 2.8, railOut: 8, pillarStep: 32,
  ground: 0, curb: 0.18, floorH: 3.2, shopH: 4.4, bay: 3,   // building height = shopH + n * floorH
};

/** Signed distance to the city edge (sea wall line). < 0 inside the city, 0..42 beach, > 42 sea. */
export function edge(x, z) { return Math.hypot(Math.max(Math.abs(x) - 310, 0), z) - 160; }

/** Closed outline of the capsule grown by d metres: [{x,z,nx,nz,s}] counter-clockwise seen from above (N up), about `step` m apart. */
export function outline(d = 0, step = 8) {
  const R = 160 + d, L = 310, per = 4 * L + 2 * Math.PI * R, n = Math.round(per / step), out = [];
  for (let i = 0; i < n; i++) out.push(onOutline(d, (i / n) * per));
  return out;
}
export const outlineLength = (d) => 4 * 310 + 2 * Math.PI * (160 + d);
/** Point at distance s along the outline. Starts at the south-west (x=-310, z=+R), runs east along the south shore, round the east end, west along the north. */
export function onOutline(d, s) {
  const R = 160 + d, L = 310, arc = Math.PI * R, per = 4 * L + 2 * arc;
  s = ((s % per) + per) % per;
  if (s < 2 * L) return { x: -L + s, z: R, nx: 0, nz: 1, s };
  if (s < 2 * L + arc) { const a = Math.PI / 2 - (s - 2 * L) / R; return { x: L + Math.cos(a) * R, z: Math.sin(a) * R, nx: Math.cos(a), nz: Math.sin(a), s }; }
  if (s < 4 * L + arc) return { x: L - (s - 2 * L - arc), z: -R, nx: 0, nz: -1, s };
  const a = -Math.PI / 2 - (s - 4 * L - arc) / R;
  return { x: -L + Math.cos(a) * R, z: Math.sin(a) * R, nx: Math.cos(a), nz: Math.sin(a), s };
}

// ---------------------------------------------------------------- landmarks (centre x,z + size along x,z)
export const ANCHOR = {
  giantTower:   { x: 360,  z: 0,   w: 60,  d: 60 },
  plaza:        { x: 265,  z: 0,   w: 65,  d: 60 },
  stadium:      { x: 165,  z: 95,  w: 100, d: 65 },      // south-east; owns the whole block STADIUM_BLOCK
  construction: { x: 60,   z: -90, w: 65,  d: 50 },      // north;      owns the whole block SITE_BLOCK
  arrival:      { x: -35,  z: 90,  w: 48,  d: 38, y: 24 },// south;     spawn roof
  lagoon:       { x: -110, z: 0,   w: 110, d: 60 },
  fair:         { x: -270, z: 0,   w: 110, d: 60 },
  lighthouse:   { x: -490, z: 10 },                      // on the west beach, outside the sea wall
  airfield:     { x: -310, z: 242, w: 190, d: 80 },      // pad off the south-west shore, top y = 0
  docks:        { xs: [-260, -90, 80], z0: -195, z1: -245 },
  islet:        { x: -135, z: 265, r: 24, y: 1.8 },
  cliffs:       { x0: 445, x1: 505, z0: -40, z1: 40, y: 16 },
  station:      { x: -476, z: 0 },                       // monorail station, west end
};
export const STADIUM_BLOCK = { x0: 114, x1: 216, z0: 52, z1: 129 };
export const SITE_BLOCK = { x0: 11, x1: 100, z0: -115, z1: -52 };
export const SPAWN = { x: -35, y: 24, z: 90 };

// ---------------------------------------------------------------- streets (wall-to-wall widths, sidewalks included)
export const PARK = { z: 30, x0: -410, x1: 410 };         // park band |z| <= 30
export const SIDEWALK = 3.5;
export const RING = { d0: -14, d1: -0.6 };                // ring street just inside the sea wall (distance band of edge())
export const AVENUES = [                                  // 22 m. dir 'x' runs west-east
  { dir: 'x', c: -41, w: 22 }, { dir: 'x', c: 41, w: 22 }, { dir: 'z', c: 0, w: 22 },
];
const NS = [-372, -282, -192, -102, 107, 223, 318, 405];  // 14 m north-south streets
export const STREETS = [
  ...NS.map((c) => ({ dir: 'z', c, w: 14, skipBand: true })),            // they stop at the two main avenues (do not cross the park)
  { dir: 'x', c: -122, w: 14 }, { dir: 'x', c: 122, w: 14, skip: [114, 216] },   // the stadium swallows a piece
];
/** 'avenue' | 'street' | 'ring' | 'park' | 'block' | 'beach' | 'sea' at a ground point. */
export function zoneAt(x, z) {
  const e = edge(x, z);
  if (e > 42) return 'sea'; if (e > 0) return 'beach'; if (e > RING.d0) return 'ring';
  if (Math.abs(x) <= 11) return 'avenue';
  if (Math.abs(z) <= 52) return Math.abs(z) < 30 ? 'park' : 'avenue';
  for (const s of STREETS) {
    const v = s.dir === 'x' ? z : x, u = s.dir === 'x' ? x : z;
    if (Math.abs(v - s.c) <= s.w / 2 && !(s.skip && u > s.skip[0] && u < s.skip[1])) return 'street';
  }
  return 'block';
}

// ---------------------------------------------------------------- random
export function rng(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---------------------------------------------------------------- blocks and building lots
const COLS = []; { const xs = [-478, ...NS.slice(0, 4).map((c) => c), 0, ...NS.slice(4), 478]; for (let i = 0; i + 1 < xs.length; i++) { const hw = (c) => (c === 0 ? 11 : Math.abs(c) === 478 ? 0 : 7); COLS.push([xs[i] + hw(xs[i]), xs[i + 1] - hw(xs[i + 1])]); } }

/** Height range by x: the skyline climbs to the east. */
export function heightRange(x) { return x < -220 ? [10, 18] : x < 0 ? [18, 36] : x < 220 ? [36, 60] : [60, 84]; }
export const district = (x) => (x < -220 ? 'low' : x < 0 ? 'mid' : x < 220 ? 'high' : 'downtown');

export const PAINTS = { teal: 0x5fb3a1, ochre: 0xe6a94a, coral: 0xd95c41, cream: 0xe9dcc0, brick: 0xb5523c, rust: 0xc4713f, sky: 0x6fb0d2, rose: 0xd98a7c, mint: 0x9cc7a0, stone: 0xc9bda6, sand: 0xdcc08e, slate: 0x7f93a6, bluegrey: 0x8ba6bb };

const FAMILY = {            // who builds it: buildings.js = low/mid, towers.js = high/downtown
  low: ['cottage', 'cottage', 'plaster', 'corner', 'plaster'],
  mid: ['plaster', 'brick', 'brick', 'corner', 'courtyard', 'plaster', 'round', 'brick'],
  high: ['brick', 'deco', 'round', 'plaster', 'office', 'slant', 'deco', 'office'],
  downtown: ['deco', 'glass', 'slant', 'spire', 'round', 'deco', 'office', 'glass'],
};

function makeLots() {
  const r = rng(77), lots = [];
  const add = (x0, x1, z0, z1, fronts, extra = {}) => {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    // every corner must stay clear of the ring street
    for (const x of [x0, x1]) for (const z of [z0, z1]) if (edge(x, z) > RING.d0 - 0.5) return null;
    const D = district(cx), [lo, hi] = heightRange(cx);
    const t = Math.pow(r(), 0.85), raw = extra.h || lo + (hi - lo) * t;
    const floors = Math.max(2, Math.round((raw - DIM.shopH) / DIM.floorH)), h = DIM.shopH + floors * DIM.floorH;
    const fam = extra.family || FAMILY[D][Math.floor(r() * FAMILY[D].length)];
    const names = Object.keys(PAINTS), pal = D === 'downtown' ? ['stone', 'sand', 'slate', 'bluegrey', 'cream', 'rust'] : D === 'high' ? ['brick', 'stone', 'ochre', 'rust', 'cream', 'slate', 'sand'] : names.slice(0, 10);
    const L = { id: lots.length, x0, x1, z0, z1, x: cx, z: cz, w: x1 - x0, d: z1 - z0, h, floors, district: D, family: fam, fronts, paint: PAINTS[pal[Math.floor(r() * pal.length)]], seed: Math.floor(r() * 1e9), comingSoon: false };
    L.corner = (fronts.includes('e') || fronts.includes('w')) && fronts.length > 1;
    lots.push(L); return L;
  };
  // split a strip [x0,x1] into lots ~12-21 m wide, flush, with one 5 m alley at `alley`
  const strip = (x0, x1, z0, z1, side, alley) => {
    const parts = alley ? [[x0, alley - 2.5], [alley + 2.5, x1]] : [[x0, x1]];
    for (const [a, b] of parts) {
      const n = Math.max(1, Math.round((b - a) / (12.6 + r() * 4))), cuts = [a];
      for (let i = 1; i < n; i++) cuts.push(a + ((b - a) * (i + (r() - 0.5) * 0.3)) / n);
      cuts.push(b);
      for (let i = 0; i < n; i++) {
        const f = [side]; if (cuts[i] === x0) f.push('w'); if (cuts[i + 1] === x1) f.push('e');
        add(cuts[i], cuts[i + 1], z0, z1, f);
      }
    }
  };
  for (const [x0, x1] of COLS) for (const s of [-1, 1]) {
    const mid = (x0 + x1) / 2;
    const zz = (a, b) => (s > 0 ? [a, b] : [-b, -a]), inner = s > 0 ? 'n' : 's', outer = s > 0 ? 's' : 'n';
    if (s > 0 && x0 === STADIUM_BLOCK.x0) { strip(x0, x1, ...zz(129.5, 145.5), outer, mid); continue; }
    if (s < 0 && x0 === SITE_BLOCK.x0) { strip(x0, x1, ...zz(129, 145.5), outer, mid); continue; }
    const alley = mid + (r() - 0.5) * 12;
    if (s > 0 && x1 === -11) {            // the arrival-roof block: low shops in front so the view to the north-east stays open
      for (const [a, b, h] of [[-95, -79, 27.2], [-74, -58, 20.4], [-58, -42, 14], [-42, -26, 14], [-26, -11, 10.8]]) add(a, b, 52, 69, b === -11 ? ['n', 'e'] : a === -95 ? ['n', 'w'] : ['n'], { h, family: h < 15 ? 'corner' : 'brick' });
      add(-95, -79, 74, 94, ['w'], { h: 33.6, family: 'brick' }); add(-95, -79, 94, 115, ['w', 's'], { h: 36.8, family: 'round' });
    } else {
      strip(x0, x1, ...zz(52, 81), inner, alley);
      strip(x0, x1, ...zz(86, 115), outer, alley);
    }
    strip(x0, x1, ...zz(129, 145.5), outer, mid);
  }
  // extra towers in the band east of the giant tower
  for (const z of [-16, 16]) add(398, 420, z - 11, z + 11, z < 0 ? ['w', 'n'] : ['w', 's']);
  // COMING SOON shops: 16 corner lots spread over the island
  const want = [[-350, 52], [-300, -52], [-250, 52], [-200, -52], [-150, 52], [-110, -52], [-20, 52], [-11, -52], [100, 52], [114, -52], [216, -52], [230, 52], [310, -52], [325, 52], [-420, -60], [160, 130]];
  for (const [x, z] of want) {
    const c = lots.filter((l) => !l.comingSoon).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
    if (c) c.comingSoon = true;
  }
  return lots;
}
export const LOTS = makeLots();
// Keep the first view clear: from the arrival roof you must see the Giant Tower, so the row in between stays lower.
for (const [id, floors] of [[123, 10], [124, 10], [125, 11], [126, 12]]) { const l = LOTS[id]; l.floors = floors; l.h = DIM.shopH + floors * DIM.floorH; }
/** Alleys (gaps between lots, 4-6 m) good for rope bridges: { x, z, ax:'x'|'z' (direction the bridge spans), gap, y (lower roof), a, b (lot ids) } */
export const ALLEYS = (() => {
  const out = [];
  for (const a of LOTS) for (const b of LOTS) {
    const gx = b.x0 - a.x1, gz = b.z0 - a.z1;
    const oz = Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0), ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
    if (gx > 3.9 && gx < 6 && oz > 6) out.push({ x: a.x1 + gx / 2, z: Math.max(a.z0, b.z0) + oz / 2, ax: 'x', gap: gx, y: Math.min(a.h, b.h), a: a.id, b: b.id });
    if (gz > 3.9 && gz < 6 && ox > 6) out.push({ x: Math.max(a.x0, b.x0) + ox / 2, z: a.z1 + gz / 2, ax: 'z', gap: gz, y: Math.min(a.h, b.h), a: a.id, b: b.id });
  }
  return out;
})();
