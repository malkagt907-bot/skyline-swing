// THE BIG CITY PLAN (pure data, no three.js). Single source of truth for every module in src/city.
// Axes: +X = EAST, -X = WEST, -Z = NORTH, +Z = SOUTH, +Y = up, 1 unit = 1 m. Asphalt is y = 0, sidewalks and park y = CURB.
// A BLOCK is the rectangle inside the kerbs: a sidewalk all round (b.w: 4 m, 3 m along the small streets), lots inside. Small streets are 8 m kerb to kerb, the shore road 12 m, avenues 24 m
// (2.4 m kerb strip for parked cars, two lanes each way, a median that carries the elevated railway).
import { rng, DIM, PAINTS } from '../island/layout.js';
export { rng, DIM, PAINTS };
export const CURB = 0.18, WALK = 4, NARROW = 3, STREET = 12, AVENUE = 24, SEA = -2, PROM = 8, BAND = STREET + PROM, ROUND = 6;      // PROM = sea promenade, ROUND = kerb corner radius

export const COLS = [[-574, -484], [-476, -386], [-362, -272], [-264, -174], [-150, -54], [-46, 46], [54, 150], [174, 264], [272, 362], [386, 476], [484, 574]];
export const ROWS = [[-598, -512], [-504, -418], [-394, -308], [-300, -214], [-190, -102], [-94, -4], [4, 94], [102, 190], [214, 300], [308, 394], [418, 504], [512, 598],
  [622, 708], [716, 802], [826, 912], [920, 1006], [1030, 1116], [1124, 1210], [1234, 1320], [1328, 1414]];      // the long southern half
const MASK = ['...#####...', '..#######..', '.#########.', '###########', '####PPP####', '####PPP####', '####PPP####', '####PPP####', '###########', '.#########.', '.#########.', '.#########.',
  '.#########.', '.#########.', '.#########.', '.#########.', '..#######..', '..#######..', '...#####...', '....###....'];
export const PARK = { x0: -150, x1: 150, z0: -190, z1: 190 };                 // kerb to kerb
export const AVE_X = [-374, -162, 162, 374], AVE_Z = [-406, -202, 202, 406, 610, 814, 1018, 1222];    // centre lines of the avenues
/** Bridges start where an avenue meets the sea wall. dir = way out; to = where it reaches the far shore. rail = trains instead of cars. */
export const BRIDGES = [
  { id: 'west-north', ax: 'x', c: -202, from: -594, to: -1500, dir: -1 }, { id: 'west-south', ax: 'x', c: 202, from: -594, to: -1500, dir: -1 },
  { id: 'east-north', ax: 'x', c: -202, from: 594, to: 1500, dir: 1 }, { id: 'east-south', ax: 'x', c: 202, from: 594, to: 1500, dir: 1 },
  { id: 'north-rail', ax: 'z', c: -162, from: -618, to: -1560, dir: -1, rail: true },
];
export const BEACH = { x: -594, z0: -170, z1: 170, out: 46 };                  // west shore, between the two bridges
export const HARBOR = { x: 594, z0: -160, z1: 160, out: 90 };                  // east shore, between the two bridges
export const RAIL = { y: 7.6, w: 8.4, off: 2.1, R: 34, loops: [{ id: 'park', x: 162, z: 202, c: 0, side: [0] }, { id: 'city', x: 374, z: 712, c: 306, side: [0, 508, 916] }],      // half width, half length, middle (z), stations on the long sides (z)
 
  north: { x: -162, z0: -440, z1: -1700, station: -470 } };                    // the line over the north bridge; y = top of the deck

// ---------------------------------------------------------------- blocks
const GREENS = [[5, 10], [2, 12], [8, 13], [3, 16], [5, 18]];
export const BLOCKS = []; const GRID = new Map();
ROWS.forEach(([z0, z1], j) => COLS.forEach(([x0, x1], i) => {
  if (MASK[j][i] !== '#') return; const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
  const n = (gap, a, c) => (gap < 9 && MASK[c] && MASK[c][a] === '#' ? NARROW : WALK);
  const b = { id: BLOCKS.length, i, j, x0, x1, z0, z1, x, z, kind: kindAt(i, j), w: { w: n(i ? x0 - COLS[i - 1][1] : 99, i - 1, j), e: n(COLS[i + 1] ? COLS[i + 1][0] - x1 : 99, i + 1, j), n: n(j ? z0 - ROWS[j - 1][1] : 99, i, j - 1), s: n(ROWS[j + 1] ? ROWS[j + 1][0] - z1 : 99, i, j + 1) } }; BLOCKS.push(b); GRID.set(i * 100 + j, b);
}));
function kindAt(i, j) {
  if (j >= 12) {      // the southern half: a second, smaller group of towers with a square, houses round it, small parks
    if (i === 7 && j === 14) return 'site'; if (i === 5 && j === 14) return 'plaza'; if (GREENS.some(([a, c]) => a === i && c === j)) return 'green';
    if ((j === 13 || j === 14) && i >= 4 && i <= 6) return 'downtown'; if (j <= 15 && i >= 3 && i <= 7) return 'high'; return j >= 17 ? 'low' : 'mid';
  }
  if (GREENS.some(([a, c]) => a === i && c === j)) return 'green'; if ((i === 7 && j === 3) || (i === 9 && j === 4) || (i === 2 && j === 7) || (i === 8 && j === 8)) return 'site';      // building sites
  if (i === 4 && j === 2) return 'plaza'; if (i >= 9 && j >= 5 && j <= 8) return 'dock';
  if (j <= 3) return Math.abs(i - 4.6) + Math.abs(j - 2) * 0.9 < 3.6 ? 'downtown' : 'high';
  if (j <= 7) return j <= 5 ? 'high' : 'mid'; return j === 8 ? 'mid' : 'low';
}
const near1 = (list, v, pad) => { let best = -1, d = 1e9; list.forEach(([a, b], i) => { const q = Math.max(a - v, v - b, 0); if (q < d) { d = q; best = i; } }); return d <= pad ? best : -1; };
/** The block whose kerb rectangle holds the point, or null. */
export function blockAt(x, z) { const i = near1(COLS, x, 0), j = near1(ROWS, z, 0); return i < 0 || j < 0 ? null : GRID.get(i * 100 + j) || null; }
const RECTS = [...BLOCKS, PARK];
// the closed city: blocks, the park, the streets between neighbours and the crossings between four of them
const has = (i, j) => MASK[j] && MASK[j][i] && MASK[j][i] !== '.', LAND = [...RECTS]; export const GAPS = [];
for (let j = 0; j < ROWS.length; j++) for (let i = 0; i < COLS.length; i++) {
  if (!has(i, j)) continue; const E = has(i + 1, j), S = has(i, j + 1), pp = (a, b) => MASK[a[1]][a[0]] === 'P' && MASK[b[1]][b[0]] === 'P', add = (x0, x1, z0, z1, ax) => { const g = { x0, x1, z0, z1, ax }; LAND.push(g); GAPS.push(g); };
  if (E && !pp([i, j], [i + 1, j])) add(COLS[i][1], COLS[i + 1][0], ROWS[j][0], ROWS[j][1], 'z');
  if (S && !pp([i, j], [i, j + 1])) add(COLS[i][0], COLS[i][1], ROWS[j][1], ROWS[j + 1][0], 'x');
  if (E && S && has(i + 1, j + 1) && !(pp([i, j], [i + 1, j + 1]) && pp([i + 1, j], [i, j + 1]))) add(COLS[i][1], COLS[i + 1][0], ROWS[j][1], ROWS[j + 1][0], 'c');
}
/** The rectangles that can be the nearest one anywhere in this 24 m square (worked out once per square). */
const HASH = new Map(); function close(list, x, z) { let g = HASH.get(list); if (!g || g.n !== list.length) HASH.set(list, (g = { n: list.length, m: new Map() })); const i = Math.floor(x / 24), j = Math.floor(z / 24), k = i * 100003 + j; let l = g.m.get(k); if (!l) { const cx = i * 24 + 12, cz = j * 24 + 12; let d = 1e9; const v = list.map((r) => { const q = sd(r, cx, cz); if (q < d) d = q; return q; }); l = list.filter((_, n) => v[n] <= d + 34.2); if (g.m.size > 60000) g.m.clear(); g.m.set(k, l); } return l; }
const sd = (r, x, z) => { const a = Math.max(r.x0 - x, x - r.x1), b = Math.max(r.z0 - z, z - r.z1); return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0); };
/** Metres to the nearest kerb rectangle (< 0 inside a block or the park). */
const dist = (list, x, z) => { let d = 1e9; if (list.length > 40) list = close(list, x, z); for (const r of list) { if (x < r.x0 - d || x > r.x1 + d || z < r.z0 - d || z > r.z1 + d) continue; const v = sd(r, x, z); if (v < d) d = v; } return d; };
export const kerb = (x, z) => dist(RECTS, x, z);
/** Signed distance to the sea wall: < 0 on land, > 0 water (or beach / harbour). */
export const edge = (x, z) => dist(LAND, x, z) - BAND;
/** The mouth of a road bridge: asphalt runs on over the promenade. */
export const mouth = (x, z, w = 9.6) => BRIDGES.some((b) => !b.rail && (b.ax === 'x' ? Math.abs(z - b.c) < w && (x - b.from) * b.dir > -PROM - 0.5 && (x - b.from) * b.dir < 2 : false));
export const inPark = (x, z, pad = 0) => x > PARK.x0 - pad && x < PARK.x1 + pad && z > PARK.z0 - pad && z < PARK.z1 + pad;

/** Medians: raised strips in the middle of the avenues, stopping before every crossing. [x0, x1, z0, z1] */
export const MEDIAN = 2.2, MEDIANS = GAPS.filter((g) => (g.ax === 'z' && g.x1 - g.x0 > 20) || (g.ax === 'x' && g.z1 - g.z0 > 20)).map((g) => (g.ax === 'z' ? [(g.x0 + g.x1) / 2 - MEDIAN, (g.x0 + g.x1) / 2 + MEDIAN, g.z0 + 4, g.z1 - 4] : [g.x0 + 4, g.x1 - 4, (g.z0 + g.z1) / 2 - MEDIAN, (g.z0 + g.z1) / 2 + MEDIAN]));
const roundCut = (r, x, z, R) => { const dx = Math.max(r.x0 + R - x, x - r.x1 + R), dz = Math.max(r.z0 + R - z, z - r.z1 + R); return dx > 0 && dz > 0 && Math.hypot(dx, dz) > R; };
/** Driving surface? grow > 0 also counts that many metres beyond the kerb. */
export function asphaltAt(x, z, grow = 0) {
  const e = edge(x, z); if (e > -PROM + grow) return mouth(x, z, 9.6 + grow);
  const k = kerb(x, z); if (k < -grow - 3) return false;
  if (k < -grow) { for (const r of RECTS) if (sd(r, x, z) <= 0) return roundCut(r, x, z, Math.max(0.1, ROUND - grow)); return false; }
  for (const [a, b, c, d] of MEDIANS) if (x > a + grow && x < b - grow && z > c + grow && z < d - grow) return false;
  return true;
}
/** 'park' | 'block' | 'walk' | 'road' | 'median' | 'prom' | 'sea' */
export function zoneAt(x, z) {
  const e = edge(x, z); if (e > 0) return 'sea'; if (e > -PROM && !mouth(x, z)) return 'prom'; if (inPark(x, z)) return 'park';
  if (asphaltAt(x, z)) return 'road'; const b = blockAt(x, z); if (!b) return 'median';
  return x - b.x0 < b.w.w || b.x1 - x < b.w.e || z - b.z0 < b.w.n || b.z1 - z < b.w.s ? 'walk' : 'block';
}

// ---------------------------------------------------------------- lots
/** Skyline: highest a little north of the park, falling to the shores. */
export function skyline(x, z) { const d = Math.hypot((x + 30) / 330, (z + 370) / 210); const s = Math.hypot(x / 250, (z - 815) / 190); return 34 + 190 * Math.exp(-d * d * 1.35) + 105 * Math.exp(-s * s * 1.5); }
const FAMILY = {
  downtown: ['glass', 'deco', 'spire', 'glass', 'slant', 'office', 'deco', 'glass', 'round'], high: ['brick', 'deco', 'office', 'glass', 'plaster', 'brick', 'slant', 'round'],
  mid: ['brick', 'plaster', 'brick', 'corner', 'courtyard', 'plaster', 'round', 'brick'], low: ['brick', 'plaster', 'corner', 'brick', 'plaster', 'brick', 'courtyard'],
};
function makeLots() {
  const r = rng(4242), lots = [], last = {};
  const add = (b, x0, x1, z0, z1, fronts, h, tall, family) => {
    const floors = Math.max(2, Math.round((h - DIM.shopH) / DIM.floorH)), list = FAMILY[tall && b.kind !== 'downtown' ? 'high' : b.kind === 'dock' ? 'low' : b.kind] || FAMILY.mid; let fam = family || list[Math.floor(r() * list.length)]; if (fam === last[b.id]) fam = family || list[Math.floor(r() * list.length)]; last[b.id] = fam;
    const pal = tall ? (b.kind === 'downtown' ? ['stone', 'sand', 'slate', 'bluegrey', 'cream', 'rust'] : ['brick', 'stone', 'ochre', 'rust', 'cream', 'slate', 'sand']) : Object.keys(PAINTS).slice(0, 10);
    const l = { id: lots.length, block: b.id, x0, x1, z0, z1, x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, h: DIM.shopH + floors * DIM.floorH, floors, district: tall ? (b.kind === 'downtown' ? 'downtown' : 'high') : 'mid', family: fam, fronts, paint: PAINTS[pal[Math.floor(r() * pal.length)]], seed: Math.floor(r() * 1e9), comingSoon: false };
    l.corner = fronts.length > 1; lots.push(l); return l;
  };
  /** Cut [a, b] into n parts of uneven width. */
  const cuts = (a, b, n) => { const c = [a]; for (let i = 1; i < n; i++) c.push(a + ((b - a) * (i + (r() - 0.5) * 0.34)) / n); c.push(b); return c; };
  for (const b of BLOCKS) {
    const x0 = b.x0 + b.w.w, x1 = b.x1 - b.w.e, z0 = b.z0 + b.w.n, z1 = b.z1 - b.w.s, W = x1 - x0, D = z1 - z0, S = skyline(b.x, b.z);
    if (b.kind === 'site' || b.kind === 'plaza' || b.kind === 'green') continue;
    if (b.kind === 'downtown') {
      // towers with wide gaps between them: room to swing
      const k = Math.floor(r() * 3), g = 9, mx = x0 + W * (0.44 + r() * 0.12), mz = z0 + D * (0.44 + r() * 0.12);
      if (k === 0) { add(b, x0 + 3, mx - g / 2, z0 + 3, z1 - 3, ['w', 's', 'n'], S * (0.75 + r() * 0.4), true); add(b, mx + g / 2, x1 - 3, z0 + 3, mz - g / 2, ['e', 'n'], S * (0.45 + r() * 0.35), true); add(b, mx + g / 2, x1 - 3, mz + g / 2, z1 - 3, ['e', 's'], S * (0.6 + r() * 0.45), true); }
      else { let n = 0; for (const [a, c, fx] of [[x0 + 2, mx - g / 2, 'w'], [mx + g / 2, x1 - 2, 'e']]) for (const [e, f, fz] of [[z0 + 2, mz - g / 2, 'n'], [mz + g / 2, z1 - 2, 's']]) { n++; if (k === 2 && n === 3) continue; add(b, a, c, e, f, [fz, fx], S * (n === 1 + (b.id % 4) ? 0.95 + r() * 0.25 : 0.4 + r() * 0.4), true); } }
      continue;
    }
    if (b.kind === 'high') {
      const g = 7, mz = (z0 + z1) / 2; for (const s of [-1, 1]) { const n = 3, c = cuts(x0, x1, n); for (let i = 0; i < n; i++) { const f = [s < 0 ? 'n' : 's']; if (i === 0) f.push('w'); if (i === n - 1) f.push('e'); add(b, c[i] + (i ? 1.6 : 0), c[i + 1] - (i < n - 1 ? 1.6 : 0), s < 0 ? z0 : mz + g / 2, s < 0 ? mz - g / 2 : z1, f, Math.max(24, S * (0.42 + r() * 0.62)), true); } }
      continue;
    }
    // houses round a courtyard, open on one side now and then
    const mid = b.kind === 'mid', dock = b.kind === 'dock', dep = dock ? 33 : 32, n = dock ? 3 : mid ? 4 : 5, lo = dock ? 10 : mid ? 20 : 13, hi = dock ? 20 : mid ? 46 : 27, H = () => lo + (hi - lo) * Math.pow(r(), 1.3), alley = 2 + Math.floor(r() * (n - 2));
    for (const s of [-1, 1]) { const c = cuts(x0, x1, n); for (let i = 0; i < n; i++) { const f = [s < 0 ? 'n' : 's']; if (i === 0) f.push('w'); if (i === n - 1) f.push('e'); const h = H(); add(b, c[i] + (i === alley ? 1.6 : 0), c[i + 1] - (i === alley - 1 ? 1.6 : 0), s < 0 ? z0 : z1 - dep, s < 0 ? z0 + dep : z1, f, h, h > 38, undefined); } }
  }
  for (const [x, z] of [[-20, 230], [90, -230], [-190, 40], [190, -60], [-300, 330], [300, 440], [0, 560], [420, 250], [-450, -120], [60, -420], [-220, 520], [230, 130], [120, 700], [-160, 960], [200, 1100], [-60, 1260], [-330, 760]]) lots.slice().sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0].comingSoon = true;
  return lots;
}
export const LOTS = makeLots(); for (const l of LOTS) Object.defineProperty(l, 'all', { value: LOTS.filter((o) => o.block === l.block) });
/** The lanes behind the houses: { z, half (half width of the lawns), beds: [[x0, x1]] }. */
export const YARDS = BLOCKS.filter((b) => ['mid', 'low', 'dock'].includes(b.kind)).map((b) => { const l = LOTS.filter((q) => q.block === b.id), a = Math.max(...l.filter((q) => q.z < b.z).map((q) => q.z1)), c = Math.min(...l.filter((q) => q.z > b.z).map((q) => q.z0)), n = 3, x0 = b.x0 + 9, W = b.x1 - b.x0 - 18; return { block: b.id, x: b.x, z: (a + c) / 2, half: Math.max(1, (c - a) / 2 - 3.2), beds: Array.from({ length: n }, (_, i) => [x0 + (W * i) / n + 2, x0 + (W * (i + 1)) / n - 2]) }; });
/** Narrow gaps between two houses: { a, b (lot numbers), ax (which way the gap is crossed), x, z (middle), gap, y (lower roof) }. */
export const ALLEYS = []; for (const l of LOTS) for (const o of l.all) { const g = o.x0 - l.x1, lo = Math.max(l.z0, o.z0), hi = Math.min(l.z1, o.z1); if (g > 2 && g < 7 && hi - lo > 6) ALLEYS.push({ a: l.id, b: o.id, ax: 'x', x: (l.x1 + o.x0) / 2, z: (lo + hi) / 2, gap: g, y: Math.min(l.h, o.h) }); }
export const SITES = BLOCKS.filter((b) => b.kind === 'site'), PLAZAS = BLOCKS.filter((b) => b.kind === 'plaza'), PLAZA = PLAZAS[0], GARDENS = BLOCKS.filter((b) => b.kind === 'green');
/** Middle of the whole city from north to south, and half its length (shore included). */
export const LONG = { z: 408, half: 1026 };
/** Start: the flat roof of a low house at the south edge of the park, looking north over the park to the towers. */
export const SPAWN = (() => { const l = LOTS.filter((q) => q.z > 214 && q.z < 245 && Math.abs(q.x) < 60).sort((a, b) => b.w - a.w)[0]; l.family = 'brick'; l.floors = 6; l.h = DIM.shopH + 6 * DIM.floorH; l.district = 'mid'; return { x: l.x, y: l.h, z: l.z, lot: l.id }; })();

// ---------------------------------------------------------------- shore line
/** Openings in the sea wall for stairs to the beach and the piers: [side, z0, z1]. */
export const WALL_GAPS = [[-1, -155, -131], [-1, -107, -83], [-1, 60, 83], [1, -83, -59], [1, 36, 60]];
const CUTS = [...WALL_GAPS.flatMap(([, a, b]) => [a, b]), ...[-202, 202].flatMap((c) => [c - 11.7, c - 9.8, c + 9.8, c + 11.7])];
/** Closed loops round the city at distance d from its kerb line, all with the same number of points for every d: straight edges, round outer corners, sharp inner corners. */
export const shoreLoops = (() => {
  // corners of the closed city on a grid of break lines
  const X = [...new Set(LAND.flatMap((g) => [g.x0, g.x1]))].sort((a, b) => a - b), Z = [...new Set(LAND.flatMap((g) => [g.z0, g.z1]))].sort((a, b) => a - b), full = (i, j) => i >= 0 && j >= 0 && i + 1 < X.length && j + 1 < Z.length && LAND.some((g) => { const x = (X[i] + X[i + 1]) / 2, z = (Z[j] + Z[j + 1]) / 2; return x > g.x0 && x < g.x1 && z > g.z0 && z < g.z1; });
  const next = new Map(), K = (i, j) => i * 1000 + j; for (let i = 0; i < X.length; i++) for (let j = 0; j < Z.length; j++) { if (!full(i, j)) continue; if (!full(i, j + 1)) next.set(K(i, j + 1), [i + 1, j + 1]); if (!full(i + 1, j)) next.set(K(i + 1, j + 1), [i + 1, j]); if (!full(i, j - 1)) next.set(K(i + 1, j), [i, j]); if (!full(i - 1, j)) next.set(K(i, j), [i, j + 1]); }
  const loops = []; while (next.size) { const [k0] = next.keys(); let k = k0; const P = []; do { const n = next.get(k); next.delete(k); P.push([X[n[0]], Z[n[1]]]); k = K(...n); } while (k !== k0 && next.has(k)); const Q = P.filter((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length]; return Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) > 0.01; }); loops.push(Q); }
  return (d, step = 24) => loops.map((Q) => {      // walks with the city on the left hand: outward = right of the way
    const n = Q.length, out = [], nor = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
    for (let i = 0; i < n; i++) {
      const a = Q[(i + n - 1) % n], p = Q[i], b = Q[(i + 1) % n], u = nor(a, p), v = nor(p, b), cr = (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]);
      if (cr < 0) for (let k = 0; k <= 6; k++) { const t = (k / 6) * Math.PI / 2, nx = u[0] * Math.cos(t) + v[0] * Math.sin(t), nz = u[1] * Math.cos(t) + v[1] * Math.sin(t); out.push({ x: p[0] + nx * d, z: p[1] + nz * d, nx, nz }); }      // outer corner
      else { const nx = u[0] + v[0], nz = u[1] + v[1]; out.push({ x: p[0] + nx * d, z: p[1] + nz * d, nx: nx * 0.7071, nz: nz * 0.7071 }); }
      const L = Math.hypot(b[0] - p[0], b[1] - p[1]), m = Math.max(1, Math.round(L / step)), s = { x: p[0] + v[0] * d + (cr < 0 ? 0 : u[0] * d), z: p[1] + v[1] * d + (cr < 0 ? 0 : u[1] * d) }, c = Q[(i + 2) % n], w = nor(b, c), cr2 = (b[0] - p[0]) * (c[1] - b[1]) - (b[1] - p[1]) * (c[0] - b[0]), e = { x: b[0] + v[0] * d + (cr2 < 0 ? 0 : w[0] * d), z: b[1] + v[1] * d + (cr2 < 0 ? 0 : w[1] * d) };
      const vert = Math.abs(b[0] - p[0]) < 0.01, q0 = vert ? p[1] : p[0], q1 = vert ? b[1] : b[0], g0 = vert ? s.z : s.x, g1 = vert ? e.z : e.x, cut = (vert ? CUTS : []).filter((c) => (c - q0) * (c - q1) < 0 && Math.min(Math.abs(c - q0), Math.abs(c - q1)) > 22), at = []; for (let k = 1; k < m; k++) { const c = q0 + ((q1 - q0) * k) / m; if (cut.every((o) => Math.abs(o - c) > 1.5)) at.push([c, g0 + ((g1 - g0) * k) / m]); }
      for (const c of cut) at.push([c, c]); at.sort((a, b) => (a[0] - b[0]) * Math.sign(q1 - q0)); for (const [, g] of at) out.push({ x: vert ? s.x : g, z: vert ? g : s.z, nx: v[0], nz: v[1] });
    }
    return out;
  });
})();
/** Height of the road on a road bridge, s = metres from the sea wall: a gentle climb, boats pass below. */
export const deckY = (s, len = 906) => { const k = (v) => { const t = Math.max(0, Math.min(1, v / 200)); return t * t * (3 - 2 * t); }; return 13 * Math.min(k(s), k(len - s)); };
