// The big city for the map page (PURE data), taken from the plan the city itself is built from (src/city/layout.js and its neighbours): every house with
// its real place, height and colour, and what lies on the ground. Only loaded when that city is there (mapPicture.js). North = -z.
import { SPAWN, LOTS, BLOCKS, GAPS, MEDIANS, BRIDGES, BEACH, PARK, STREET, BAND } from '../city/layout.js';
import { LAKES, PATHS, TREES, PAVILION } from '../city/parkPlan.js';
import { PIERS, beachWidth } from '../city/harborPlan.js';
import { LOOPS, STATIONS } from '../city/railPlan.js';
import { ground } from '../city/ground.js';
import { LOBBY } from '../city/lobby/plan.js';

const C = { shore: '#ecd9a8', road: '#66748a', kerb: '#4f5c70', walk: '#efe3c8', yard: '#cfd6b0', lawn: '#86c765', park: '#7cc15f', path: '#efe0b8', dirt: '#dcc08a', water: '#4fb4de', bank: '#d9e6b4', plaza: '#f3d9a0', site: '#dfb878', sand: '#f7e3aa', wood: '#c08a55', stone: '#c9c3b8', bridge: '#8d95a3', line: '#ffe08a', white: '#ffffff', rail: '#d9583f', track: '#f4c9b8' };
export const SEA = '#48aeda';
const LAND = [...BLOCKS, PARK, ...GAPS], shapes = [], put = (s) => shapes.push(s);
const rect = (x0, z0, x1, z1, fill, r = 0) => put({ x0, z0, x1, z1, fill, r });
const around = (pts, by = 0) => ({ x0: Math.min(...pts.map((p) => p[0])) - by, x1: Math.max(...pts.map((p) => p[0])) + by, z0: Math.min(...pts.map((p) => p[1])) - by, z1: Math.max(...pts.map((p) => p[1])) + by });
const poly = (pts, fill) => put({ ...around(pts), pts, fill });
const line = (pts, w, stroke) => put({ ...around(pts, w), pts, w, stroke });
const dot = (x, z, r, fill) => put({ x0: x - r, x1: x + r, z0: z - r, z1: z + r, dot: r, fill });

const EDGE = { x0: -740, x1: 740, z0: -690, z1: 1510 };   // the part of the world on the picture
// the bridges run out of the picture; the beach; then the land: shore path, shore road, streets
for (const b of BRIDGES) { const w = b.rail ? 5 : 10, to = b.ax === 'x' ? (b.dir < 0 ? EDGE.x0 : EDGE.x1) : EDGE.z0, a = Math.min(b.from, to), e = Math.max(b.from, to); if (b.ax === 'x') { rect(a, b.c - w, e, b.c + w, C.kerb); rect(a, b.c - w + 1.5, e, b.c + w - 1.5, C.bridge); } else rect(b.c - w, a, b.c + w, e, C.bridge); }
const sand = [[BEACH.x + 4, BEACH.z1]]; for (let z = BEACH.z1; z >= BEACH.z0; z -= 5) sand.push([BEACH.x - BEACH.out * beachWidth(z), z]); sand.push([BEACH.x + 4, BEACH.z0]); poly(sand, C.sand);
for (const l of LAND) rect(l.x0 - BAND, l.z0 - BAND, l.x1 + BAND, l.z1 + BAND, C.shore, 10);
for (const l of LAND) rect(l.x0 - STREET, l.z0 - STREET, l.x1 + STREET, l.z1 + STREET, C.road, 8);
for (const p of PIERS) rect(p.x0, p.z0, p.x1, p.z1, p.kind === 'quay' ? C.stone : C.wood, 1);
for (const [x0, x1, z0, z1] of MEDIANS) rect(x0, z0, x1, z1, C.lawn, 2);
/** Middle lines of the small streets and the crossings at the end of every street, one shape for each street. */
for (const g of GAPS) {
  if (g.ax === 'c') continue; const up = g.ax === 'z', wide = up ? g.x1 - g.x0 : g.z1 - g.z0, a = up ? g.z0 : g.x0, e = up ? g.z1 : g.x1, m = up ? (g.x0 + g.x1) / 2 : (g.z0 + g.z1) / 2, s = up ? g.x0 : g.z0, marks = [], stripes = [];
  if (wide < 20) for (let q = a + 8; q < e - 8; q += 9) marks.push(up ? [m - 0.35, q, m + 0.35, q + 4.5] : [q, m - 0.35, q + 4.5, m + 0.35]);
  for (const q of [a + 1, e - 4]) for (let t = s + 1; t < s + wide - 1; t += 2) stripes.push(up ? [t, q, t + 1.1, q + 3] : [q, t, q + 3, t + 1.1]);
  put({ x0: g.x0, x1: g.x1, z0: g.z0, z1: g.z1, many: marks, fill: C.line }); put({ x0: g.x0, x1: g.x1, z0: g.z0, z1: g.z1, many: stripes, fill: C.white });
}
for (const b of BLOCKS) {
  rect(b.x0 - 0.6, b.z0 - 0.6, b.x1 + 0.6, b.z1 + 1.2, C.kerb, 5); rect(b.x0, b.z0, b.x1, b.z1, C.walk, 4.5); const i = [b.x0 + b.w.w, b.z0 + b.w.n, b.x1 - b.w.e, b.z1 - b.w.s];
  if (b.kind === 'green') { rect(...i, C.lawn, 3); rect(b.x - 2, i[1], b.x + 2, i[3], C.path); rect(i[0], b.z - 2, i[2], b.z + 2, C.path); dot(b.x, b.z, 9, C.path); }
  else if (b.kind === 'plaza') { rect(...i, C.plaza, 3); dot(b.x, b.z, 22, C.walk); dot(b.x, b.z, 17, C.plaza); dot(b.x, b.z, 8, C.stone); dot(b.x, b.z, 6.5, C.water); }
  else rect(...i, b.kind === 'site' ? C.site : C.yard, 2);
}
rect(PARK.x0 - 0.6, PARK.z0 - 0.6, PARK.x1 + 0.6, PARK.z1 + 1.2, C.kerb, 5); rect(PARK.x0, PARK.z0, PARK.x1, PARK.z1, C.park, 4.5);
for (const p of PATHS) line(p.pts, p.half * 2, p.kind === 'stone' ? C.path : C.dirt);
for (const l of LAKES) { const pts = l.pts.map((p) => [p.x, p.z]); line([...pts, pts[0]], 4, C.bank); poly(pts, C.water); }
dot(PAVILION.x, PAVILION.z, PAVILION.r, C.wood); dot(PAVILION.x, PAVILION.z, PAVILION.r * 0.7, C.rail);
const BIG = { climb_giant: 9, climb_big: 7.5, climb_big2: 7.5, climb_mid: 6, tree_big: 6.5, willow: 6 }, LEAF = { tree_blossom: ['#d97fa8', '#f0a3c4', '#f8c3da'], pine: ['#2f7d52', '#3f9563', '#58ab74'] };
for (const t of [...TREES].sort((a, b) => a.z - b.z)) { const r = (BIG[t.name] || 4.5) * (t.s || 1), [a, b, c] = LEAF[t.name] || ['#3f9150', '#55ad5c', '#79c86d']; put({ x0: t.x - r, x1: t.x + r * 1.3, z0: t.z - r, z1: t.z + r * 1.3, tree: r, x: t.x, z: t.z, leaf: [a, b, c] }); }
for (const l of LOOPS) { const pts = []; for (let s = 0; s <= l.len; s += 8) { const p = l.at(s); pts.push([p.x, p.z - 1.5]); } pts.push(pts[0]); line(pts, 5.5, C.rail); line(pts, 2.2, C.track); }
line([[-162, EDGE.z0], [-162, -440]], 5.5, C.rail); line([[-162, EDGE.z0], [-162, -440]], 2.2, C.track);
for (const s of STATIONS) { const w = s.tx ? 22 : 6, h = s.tx ? 6 : 22; rect(s.x - w, s.z - h - 1.5, s.x + w, s.z + h - 1.5, C.kerb, 2); rect(s.x - w + 1, s.z - h - 0.5, s.x + w - 1, s.z + h - 2.5, '#fff3d6', 1.5); }

/** What the map page needs: the picture's part of the world, every house (as boxes) and its colour, the shapes on the ground from the bottom to the top, what lies around it; where you come up from the lobby, how high the ground is, how far down the lobby begins. */
export const PLAN = { start: { x: SPAWN.x, z: SPAWN.z }, height: ground, below: LOBBY.below, range: EDGE, sea: SEA, shapes, boxes: LOTS.map((l) => ({ min: { x: l.x0, y: 0, z: l.z0 }, max: { x: l.x1, y: l.h, z: l.z1 } })), houses: LOTS.map((l) => l.paint) };
