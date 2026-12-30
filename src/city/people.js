// Who lives in the big city and where: walkers on the sidewalks, groups in the park, on the plaza, the beach, the promenade and the platforms, builders only on the building sites.
import * as L from './layout.js';
import { STATIONS, PY, HALF } from './railPlan.js';
import { water, MEADOW, PAVILION } from './parkPlan.js';
import { groundY, ground } from './ground.js';
import { WORK, CREW } from './sites.js';
import { places } from './bake.js';
import { dress as npcs } from '../island/mods/npcs.js';
const FAMILY = 'dad_green mom_red kid_cap girl_bow', OLD = 'grandpa grandma', KIDS = 'kid_cap girl_bow';
/** THE SIZE OF ALL MONKEYS in the city: 1 = as in the user's pack, 0.9 = as big as our own monkey in the game (testFolk.size there). Everybody has the same size, children too. Change only this number. */
export const MONKEY_SIZE = 0.9;
export const HOMES = [[L.SPAWN.x + 7, L.SPAWN.y + 0.5, L.SPAWN.z - 4, 6, 'dad_green kid_cap']];
const add = (x, z, r, who, mode, dir) => HOMES.push([x, groundY(x, z) + 0.6, z, r, who, mode, dir]);
// ---- park: parties and picnics on the grass, walkers on the paths
for (const [x, z, who, mode] of [
  [MEADOW.x, MEADOW.z, 'hippie girl_bow hipster kid_cap mom_red baller', 'dance'], [MEADOW.x - 24, MEADOW.z + 6, FAMILY], [MEADOW.x + 26, MEADOW.z - 4, 'kid_cap girl_bow baller'], [MEADOW.x + 6, MEADOW.z + 16, 'mom_red dad_green girl_bow'], [70, 104, 'hippie hipster'],
  [-6, 30, 'tourist dad_green mom_red girl_bow', 'photo'], [-30, 30, FAMILY + ' grandma'], [-70, 34, KIDS], [-96, 40, 'hippie girl_bow'], [-60, 6, 'mom_red kid_cap'], [-20, 142, 'dad_green mom_red kid_cap'], [-60, 154, 'kid_cap girl_bow hippie grandma grandpa', 'dance'], [-100, 60, 'baller hipster'],
  [70, -30, 'hippie mom_red girl_bow'], [104, -30, FAMILY], [60, -60, 'kid_cap baller'], [120, 10, 'mom_red kid_cap'], [-70, -122, 'dad_green girl_bow'], [-30, -130, 'hippie hipster kid_cap', 'dance'], [0, -120, 'mom_red dad_green'], [-128, -84, 'kid_cap girl_bow'], [20, 160, 'baller hipster girl_bow'],
  [-100, -6, 'runner'], [-126, 4, OLD], [-24, -8, 'tourist grandma'], [40, -8, 'runner'], [80, -10, 'grandpa'], [4, 50, 'grandma'], [-22, 104, 'runner'], [2, 160, OLD], [6, -164, 'grandpa'], [30, -118, 'runner'], [118, 84, 'grandma grandpa'], [-128, -112, 'runner'], [134, -84, 'runner'], [-122, 104, 'grandpa'], [84, 86, 'tourist'], [104, -160, 'runner'], [-60, -132, 'grandma'],
]) add(x, z, 9, who, mode);
HOMES.push([PAVILION.x + 3, PAVILION.y + 0.6, PAVILION.z + 2, 6, 'mom_red dad_green']);
for (const [x, z, who, mode] of [[-44, 60, FAMILY], [50, 100, 'baller hipster kid_cap', 'dance'], [100, 128, 'mom_red girl_bow'], [-90, 150, 'hippie hipster'], [-110, -140, FAMILY], [60, -20, 'kid_cap girl_bow hippie'], [-10, 80, 'tourist mom_red kid_cap', 'photo'], [130, 60, 'dad_green kid_cap'], [-140, 60, 'baller girl_bow'], [-40, -150, 'mom_red dad_green girl_bow'], [90, -80, 'hipster hippie'], [-134, -20, 'runner'], [60, 160, 'runner'], [0, -60, 'grandma'], [128, -130, 'tourist'], [-80, 120, 'grandpa kid_cap']]) add(x, z, 9, who, mode);
// ---- the lanes behind the houses: children, families, neighbours
L.YARDS.forEach((y, i) => { const c = Math.hypot(y.x, y.z > 560 ? y.z - 860 : y.z - 40); if (c > 640) return; const who = ['kid_cap girl_bow', FAMILY, 'baller kid_cap hipster', 'grandma grandpa', 'mom_red girl_bow', 'hippie girl_bow kid_cap'][i % 6], b = y.beds[i % 3]; add((b[0] + b[1]) / 2, y.z, 8, who, i % 5 === 0 ? 'dance' : undefined); if (c < 560) add(y.beds[(i + 1) % 3][1] + 2, y.z, 8, ['dad_green', 'hipster mom_red', 'runner', 'tourist girl_bow'][i % 4]); });
for (const { x, z } of L.GARDENS) for (const [a, b, who, mode] of [[-20, 6, FAMILY], [20, -6, 'kid_cap girl_bow baller'], [8, 24, 'hippie girl_bow hipster mom_red', 'dance'], [-10, -26, 'dad_green mom_red kid_cap'], [30, 24, 'hipster hippie'], [-32, 28, OLD], [0, -10, 'tourist'], [-8, 10, 'runner']]) add(x + a, z + b, 9, who, mode);
// ---- plaza: a crowd round the fountain
for (const { x, z } of L.PLAZAS) { for (const [a, b, who, mode] of [[-14, 0, FAMILY], [13, 6, 'tourist dad_green mom_red', 'photo'], [2, 16, 'hippie girl_bow hipster kid_cap baller', 'dance'], [0, -16, OLD], [22, -14, 'kid_cap girl_bow'], [-24, 18, 'mom_red hipster'], [-22, -20, 'baller runner'], [26, 20, 'grandma girl_bow'], [33, -22, 'dad_green']]) add(x + a, z + b, 9, who, mode); }
HOMES.push(...CREW);
// ---- waiting on the platforms
STATIONS.forEach((s, i) => { for (const k of [-1, 1]) for (const [u, who] of [[-6, ['mom_red kid_cap', 'dad_green', 'tourist', 'hipster girl_bow', 'runner'][(i * 2 + (k > 0 ? 1 : 0)) % 5]], [13, ['grandpa', 'dad_green girl_bow', 'baller', 'mom_red', 'hippie'][(i * 2 + (k > 0 ? 1 : 0)) % 5]]]) if (u < 0 || (i + (k > 0 ? 1 : 0)) % 2) HOMES.push([s.x + s.tx * u + s.tz * k * 5.4, PY + 0.4, s.z + s.tz * u - s.tx * k * 5.4, 7, who]); }); void HALF;
// ---- beach and promenade
for (const [z, who, mode] of [[-140, 'mom_red kid_cap'], [-112, 'hippie girl_bow baller'], [-60, FAMILY], [-34, 'tourist mom_red girl_bow', 'photo'], [-6, 'kid_cap girl_bow'], [20, 'hippie hipster kid_cap girl_bow', 'dance'], [48, 'dad_green kid_cap'], [96, 'mom_red girl_bow'], [130, OLD]]) add(-606 - (Math.abs(z) % 3) * 3, z, 9, who, mode);
let pn = 0, last = null; for (const loop of L.shoreLoops(16, 6)) for (const p of loop) { if (last && Math.hypot(p.x - last.x, p.z - last.z) < 125) continue; if (L.edge(p.x, p.z) < -1 && !L.mouth(p.x, p.z, 14)) { last = p; add(p.x, p.z, 9, ['runner', 'dad_green kid_cap', OLD, 'tourist', 'mom_red girl_bow', 'hipster', 'runner', 'hippie'][pn++ % 8]); } }
// ---- sidewalks: everybody goes up and down a whole block
export const WALKS = []; {
  const who = ['mom_red kid_cap | hipster', 'dad_green girl_bow | baller', 'runner | grandma', 'kid_cap | mom_red', 'dad_green mom_red | tourist', 'grandpa | girl_bow', 'hippie | dad_green', 'hipster | mom_red girl_bow', 'grandpa grandma | runner', 'baller | kid_cap girl_bow']; let n = 0;
  for (const b of L.BLOCKS) { if (b.kind === 'plaza') continue; const h = L.rng(b.id * 7 + 3), c = Math.hypot(b.x, b.z > 560 ? b.z - 860 : b.z - 40), sides = [...'nsew'].map((s) => [h(), s]).sort((p, q) => p[0] - q[0]).slice(0, c < 460 ? 4 : 3); for (const [, s] of sides) { const v = s === 'e' || s === 'w', w = c < 330 ? who[n % who.length] + ' | ' + ['runner', 'dad_green', 'tourist', 'mom_red kid_cap', 'hipster'][n % 5] + ' | ' + ['tourist girl_bow', 'dad_green', 'hipster', 'grandpa', 'runner', 'mom_red girl_bow', 'baller'][n % 7] + (n % 2 ? ' | ' + ['kid_cap girl_bow', 'hippie', 'mom_red', 'baller hipster', 'grandma'][(n >> 1) % 5] : '') : c < 460 ? who[n % who.length] + ' | ' + ['tourist', 'hipster', 'mom_red kid_cap', 'runner', 'dad_green'][n % 5] + ' | ' + ['grandma', 'baller', 'dad_green girl_bow', 'hippie', 'mom_red', 'runner', 'hipster'][n % 7] : who[n % who.length]; n++; const q = b.w[s] < 4 ? 2.05 : 2.5; WALKS.push(v ? [s === 'e' ? b.x1 - q : b.x0 + q, b.z, (b.z1 - b.z0) / 2 - 4, w, 'z'] : [b.x, s === 's' ? b.z1 - q : b.z0 + q, (b.x1 - b.x0) / 2 - 4, w]); } }
}
export const MAP = { asphaltAt: L.asphaltAt, ground, edge: L.edge, park: (x, z) => L.inPark(x, z) || L.GARDENS.some((b) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1), keepOut: L.SITES, wet: (x, z, y) => { if (!L.inPark(x, z)) return false; const q = water(x, z); return q.d < 0.8 && y < q.y + 0.25; } };
export function dress(w) { npcs(w, { homes: HOMES, walks: WALKS, works: WORK, rides: [], map: MAP, scale: MONKEY_SIZE, same: true, memo: places(w, [HOMES, WALKS, WORK]) }); }
