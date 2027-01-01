// The monkey people: where they live, walk and what they do. PURE (no three.js).
// They live in groups (families, couples, friends) or alone, around a home spot. A group stands together, talks and gestures, then strolls to another place together.
// Anybody who sees the player come close stops, turns and waves; they also wave at each other when they meet.
// Who walks, walks on paths and sidewalks. On the lawns they stay together: they dance, talk and play there. Nobody stands in water.
// All places they may stand are worked out once, at the start: flat floor, no road, no wall, not over an edge. So walking costs almost nothing.
import { asphaltAt as islandRoad } from './trafficSim.js';
import { ground as islandGround } from './walker.js';
import { TILE } from './tiles.js';
import { rng, edge as islandEdge, SITE_BLOCK, PARK } from './layout.js';
/** The map they live on. Another town passes its own { asphaltAt, ground, edge, park(x, z), keepOut: [{ x0, x1, z0, z1 }] } to createNpcs. */
const ISLE = { asphaltAt: islandRoad, ground: islandGround, edge: islandEdge, park: (x, z) => Math.abs(z) <= PARK.z, keepOut: [SITE_BLOCK] }; let { asphaltAt, ground, edge } = ISLE, town = null;

/** scale: how big everybody is; same = true: grown-ups and children all as big as our own monkey (0.82 in the user's pack). */
export const SCALE = 1.45, OURS = 0.82;         // the pack makes them for the 0.8 m player; the city's doors and benches fit grown-ups of about 1.4 m
/** Models that may get another fur colour in the big city (COATS). None: all of them keep specks of their painted fur at the wrists, some also round the neck and face. */
const REFUR = [];
/** Fur per monkey: 0 = as painted, else the number of a colour in mods/npcs.js (1 white, 2 black, 3 grey, 4 dark brown, 5 gold, 6 ginger, 7 cream). [everybody, old ones] */
const COATS = [[1, 2, 3, 0, 1, 2, 4, 5, 3, 0, 6, 7], [0, 1, 0, 3, 0, 1, 0, 7, 0, 1, 3, 0]];
export const STEP = 0.5, ROOM = 0.55, TALL = 1.6, TIGHT = 0.7; const GAP0 = 1.15, PASS0 = 0.88;      // grid step, free space around a monkey, headroom, smallest distance between two monkeys, when passing on a sidewalk, and when squeezing past in a narrow spot
const STROLL = 24;      // how far path people walk from home
const F4 = 'dad_green mom_red kid_cap girl_bow', OLD = 'grandpa grandma', KIDS = 'kid_cap girl_bow';

/** x, y (highest floor at or under it), z, how far they stroll, who lives here, what they do (dance = a party, photo = the first one takes pictures of the others, queue = a line, looking in the direction of the last number) */
export const HOMES = [
  [-28, 24.5, 88, 8, 'dad_green mom_red kid_cap'],                                                                                         // start roof
  // the park, west to east
  [-430, 1, 10, 9, OLD], [-385, 1, -14, 9, 'baller runner'], [-325, 1, 10, 9, 'mom_red kid_cap girl_bow'], [-285, 1, -8, 9, 'runner'], [-214, 1, 1, 10, F4 + ' grandma'], [-162, 1, 2, 9, 'tourist grandpa grandma', 'photo'], [-110, 1, 27, 9, 'mom_red girl_bow'],
  [-60, 1, 0, 7, 'hippie girl_bow hipster kid_cap mom_red', 'dance'], [-28, 1, -16, 9, 'grandpa'], [42, 1, 12, 10, F4], [82, 1, -12, 10, KIDS], [125, 1, 6, 10, 'grandma girl_bow'], [165, 1, -14, 9, 'hipster'], [205, 1, 10, 9, 'grandpa grandma kid_cap'],
  [235, 1, -8, 9, 'tourist dad_green mom_red girl_bow', 'photo'], [285, 1, 14, 7, 'kid_cap girl_bow hippie grandma grandpa', 'dance'], [325, 1, -5, 10, 'dad_green mom_red kid_cap'], [400, 1, 0, 9, 'grandma'], [435, 1, 14, 9, 'mom_red kid_cap'],
  // south shopping street
  [-365, 1, 52, 9, 'tourist'], [-320, 1, 53, 9, 'dad_green kid_cap'], [-240, 1, 53, 9, 'mom_red girl_bow'], [-200, 1, 52, 9, 'grandpa'], [-80, 1, 53, 9, 'dad_green mom_red'], [-24, 1, 52, 9, 'mom_red girl_bow'], [44, 1, 52, 9, OLD], [84, 1, 52, 9, 'baller'],
  [150, 1, 52, 9, 'dad_green kid_cap'], [200, 1, 53, 9, 'mom_red'], [245, 1, 52, 9, 'hippie'], [300, 1, 52, 9, 'mom_red girl_bow'], [360, 1, 53, 9, 'grandpa'],
  // north shopping street
  [-400, 1, -52, 9, 'runner'], [-320, 1, -53, 9, 'mom_red grandma'], [-240, 1, -53, 9, 'dad_green'], [-160, 1, -52, 9, 'hipster'], [-80, 1, -52, 9, 'grandpa'], [-24, 1, -52, 9, 'grandma mom_red'], [40, 1, -50.5, 9, 'tourist'], [120, 1, -52, 9, 'mom_red kid_cap'],
  [160, 1, -53, 9, KIDS], [245, 1, -52, 9, 'grandma'], [285, 1, -52, 9, 'dad_green mom_red'], [360, 1, -75, 9, 'baller'],
  // back streets and the ring road
  [-160, 1, -122, 9, 'mom_red'], [80, 1, -122, 9, 'hippie'], [200, 1, -122, 9, 'kid_cap'], [-240, 1, 75, 9, 'runner'], [-40, 1, 122, 9, 'dad_green girl_bow'], [120, 1, 122, 9, 'grandpa'], [200, 1, 122, 9, 'mom_red kid_cap'],
  [-320, 1, 157.5, 9, 'hipster'], [0, 1, 157.5, 9, 'kid_cap'], [-120, 1, -157.5, 9, 'tourist'], [120, 1, -157.5, 9, 'grandpa'],
  // more life between them: the park's lawns and the walks along both sides of the park
  [-405, 1, 16, 9, 'mom_red girl_bow'], [-350, 1, -16, 9, 'baller'], [-245, 1, 14, 8, OLD], [-190, 1, -16, 9, 'hipster hippie'], [-140, 1, -20, 8, 'dad_green mom_red'], [-85, 1, 18, 9, 'grandma'], [-85, 1, -18, 9, 'mom_red kid_cap'], [-35, 1, 16, 9, 'dad_green girl_bow'],
  [22, 1, -14, 9, 'mom_red girl_bow'], [62, 1, -8, 9, 'grandpa grandma'], [102, 1, 14, 7, 'baller hippie girl_bow kid_cap dad_green runner', 'dance'], [145, 1, 14, 9, 'mom_red kid_cap girl_bow'], [185, 1, -8, 9, 'baller kid_cap'], [305, 1, 16, 9, OLD], [345, 1, -32, 10, 'hippie'],
  [-300, 1, 32, 10, 'dad_green'], [-180, 1, -32, 10, 'runner'], [-120, 1, 32, 10, 'kid_cap'], [-40, 1, -32, 10, 'dad_green kid_cap'], [40, 1, 32, 10, 'mom_red girl_bow'], [100, 1, -32, 10, 'hipster'], [190, 1, 32, 10, 'dad_green'], [280, 1, -32, 10, 'mom_red kid_cap'],
  [-280, 1, 52, 9, 'tourist'], [-160, 1, 52, 9, 'mom_red'], [-120, 1, 52, 9, 'baller'], [-280, 1, -52, 9, KIDS], [-200, 1, -52, 9, 'dad_green mom_red'], [80, 1, -52, 9, 'grandpa'], [200, 1, -52, 9, 'hippie'], [320, 1, -52, 9, 'girl_bow'],
  // quiet corners: back streets, ring road, both ends of the island
  [-320, 1, -122, 9, 'dad_green kid_cap'], [-240, 1, -122, 9, 'runner'], [-80, 1, -122, 9, 'girl_bow'], [0, 1, -157.5, 9, 'hipster'], [120, 1, -122, 9, 'mom_red'], [280, 1, -122, 9, 'tourist'], [-280, 1, -157.5, 9, 'kid_cap'], [240, 1, -157.5, 9, 'mom_red girl_bow'],
  [-320, 1, 122, 9, 'baller'], [-160, 1, 122, 9, 'grandpa'], [-80, 1, 90, 9, KIDS], [40, 1, 122, 9, 'hippie'], [280, 1, 122, 9, 'dad_green'], [-200, 1, 157.5, 9, 'runner'], [240, 1, 157.5, 9, 'grandma'],
  [-360, 1, -75, 9, 'hipster'], [360, 1, 78, 9, 'dad_green kid_cap'], [400, 1, -53, 9, 'mom_red'], [440, 1, -52, 9, 'dad_green girl_bow'], [440, 1, 52, 9, OLD],
  // docks, beach, airfield
  [-90, 1, -207, 7, 'grandpa kid_cap'], [-260, 1, -207, 7, 'tourist'], [80, 1, -207, 7, 'grandpa'], [-470, 1, 36, 9, 'hippie hipster girl_bow', 'dance'], [-262, 1, 215, 9, 'baller'], [-330, 1, 235, 9, 'mom_red kid_cap'],
  // the Luna Park: a party, a family picture with the big wheel, people waiting for the rides
  [-250, 1, 24, 7, 'baller hippie girl_bow kid_cap mom_red hipster', 'dance'], [-321, 1, -12, 8, 'tourist mom_red dad_green kid_cap', 'photo'], [-295, 1, -10, 9, 'dad_green girl_bow hipster kid_cap', 'queue', -Math.PI / 2], [-226, 1, -18, 9, 'mom_red kid_cap grandpa', 'queue', -Math.PI / 2],
  [-222, 1, 8, 8, 'baller kid_cap'], [-300, 1, 25, 8, 'grandpa grandma girl_bow'], [-262, 1, -13, 8, 'dad_green mom_red kid_cap girl_bow'], [-326, 1, 22, 8, 'hipster'], [-236, 1, 25, 8, 'tourist'], [-245, 1, -26, 8, 'runner mom_red'],
  // the building site: builders who talk things over, point and walk about between the workers
  [33, 1, -58, 8, 'builder builder'], [57, 1, -62, 7, 'builder'], [18, 1, -71, 7, 'builder builder builder'], [80, 1, -84, 8, 'builder builder'], [38, 1, -101, 8, 'builder'], [92, 1, -96, 8, 'builder'], [58, 24, -96, 8, 'builder builder'],
  // visitors looking at the tall buildings
  [262, 1, 8, 9, 'tourist mom_red'], [22, 1, 14, 9, 'tourist'], [200, 1, -14, 9, 'tourist hipster'],
];
/** The builders at work: job, x, floor, z, where they look. Every place is free of walls and piles (tests/islandNpcs.test.js checks it). */
export const WORKS = [
  ['excavator', 26, 0.18, -77, 1.2], ['excavator', 90, 0.18, -76, -1.1], ['excavator', 23.5, 0.18, -107.5, 0.7], ['excavator', 66, 0.18, -66, -0.6], ['jackhammer', 44, 0.18, -57, 0.3], ['jackhammer', 33, 0.18, -72, -0.4], ['jackhammer', 85.5, 0.18, -60, -0.8], ['jackhammer', 30, 0.18, -90, 1], ['jackhammer', 62, 0.18, -108, 0.2], ['jackhammer', 84, 0.18, -104, -0.5], ['bricks', 77.5, 0.18, -65, -0.3], ['bricks', 71.5, 0.18, -67, 0.2], ['bricks', 44, 0.18, -74.5, 0.3], ['bricks', 56, 0.18, -73, -0.2], ['bricks', 30, 0.18, -64, 0.5], ['hammer', 60, 0.18, -70, 0.2], ['hammer', 68, 0.18, -75, -0.3], ['hammer', 22, 0.18, -88, 0.9], ['hammer', 74, 0.18, -72, -0.6], ['welder', 88, 0.18, -68, -1.2], ['welder', 50, 0.18, -70, 0.4], ['welder', 27, 0.18, -96, 0.8], ['welder', 80, 0.18, -108, -0.3],
  ['welder', 49, 3.58, -81.1, 0], ['hammer', 63, 3.58, -80.3, -0.2], ['jackhammer', 72, 3.58, -79.5, 0.3], ['bricks', 46, 3.58, -92, -1.4],
  ['hammer', 51, 6.98, -81.9, 0.35], ['jackhammer', 60, 6.98, -81.1, -0.2], ['bricks', 72, 6.98, -80.3, 0.3], ['welder', 72, 6.98, -98, 3.14],
  ['jackhammer', 47, 10.38, -79.5, -0.35], ['bricks', 63, 10.38, -80.4, -0.2], ['welder', 72, 10.38, -81.1, 0.3], ['hammer', 46, 10.38, -92, -1.4],
  ['bricks', 49, 13.78, -80.3, 0], ['welder', 60, 13.78, -79.5, -0.2], ['hammer', 72, 13.78, -81.9, 0.3], ['jackhammer', 72, 13.78, -98, 3.14],
  ['welder', 51, 17.18, -81.1, 0.35], ['hammer', 63, 17.18, -80.3, -0.2], ['jackhammer', 72, 17.18, -79.5, 0.3], ['bricks', 46, 17.18, -92, -1.4],
  ['hammer', 47, 20.58, -81.9, -0.35], ['jackhammer', 60, 20.58, -81.1, -0.2], ['bricks', 72, 20.58, -80.3, 0.3], ['welder', 72, 20.58, -98, 3.14],
  ['jackhammer', 49, 23.98, -79.5, 0], ['bricks', 61.5, 23.98, -80.4, -0.2], ['welder', 72, 23.98, -81.1, 0.3], ['hammer', 46, 23.98, -92, -1.4], ['hammer', 52, 23.98, -88, -1.57], ['welder', 65, 23.98, -85, 1.57], ['welder', 67.5, 23.98, -96, 1.57],
];
export const WORK_ROOM = { hammer: 0.95, excavator: 2.7, jackhammer: 1, bricks: 1.05, welder: 1.05 };      // free radius per job, before SCALE
/** Street walkers: they go up and down a whole block. x, z = middle of the walk, half its length, who ("a b" walk together, | = the next ones walk on their own). */
export const WALKS = [
  // the two shopping streets
  [-415, -52, 34, 'runner | girl_bow'], [-333, -52, 36, 'mom_red kid_cap | hipster'], [-242, -52, 37, 'kid_cap | runner | mom_red'], [-155, -52, 33, 'dad_green girl_bow | baller'], [-57, -52, 41, 'mom_red | kid_cap girl_bow | tourist'], [55, -52, 47, 'dad_green mom_red | grandpa | hippie'], [165, -52, 54, 'mom_red girl_bow | dad_green | runner'], [271, -52, 43, 'grandpa grandma | kid_cap | hipster'], [362, -52, 40, 'dad_green | runner'],
  [-415, 52, 34, 'mom_red | baller'], [-333, 52, 36, 'dad_green girl_bow | grandpa'], [-242, 52, 37, 'tourist | dad_green kid_cap'], [-155, 52, 35, 'girl_bow | hippie | dad_green'], [-57, 52, 41, 'grandpa grandma | runner | kid_cap'], [55, 52, 47, 'mom_red kid_cap | hipster | girl_bow'], [165, 52, 54, 'dad_green kid_cap girl_bow | runner | grandpa'], [271, 52, 43, 'baller | dad_green | tourist'], [362, 52, 40, 'kid_cap girl_bow | mom_red'],
  // the walks along the park
  [-390, -32, 60, 'hippie'], [-285, -32, 50, 'grandma | runner'], [-170, -32, 60, 'mom_red kid_cap'], [-75, -32, 55, 'grandpa | hipster'], [60, -32, 55, 'dad_green | runner'], [150, -32, 60, 'mom_red | baller'], [250, -32, 40, 'dad_green mom_red'], [370, -32, 60, 'grandpa | tourist'],
  [-390, 32, 60, 'girl_bow'], [-285, 32, 55, 'dad_green mom_red'], [-170, 32, 60, 'hippie | kid_cap'], [-75, 32, 60, 'runner | mom_red girl_bow'], [60, 32, 55, 'grandma | hipster'], [150, 32, 60, 'dad_green girl_bow'], [270, 32, 60, 'mom_red | runner'], [385, 32, 60, 'dad_green | baller'],
  // back streets
  [-333, -127.5, 34, 'mom_red'], [-240, -116, 36, 'tourist'], [-150, -127.5, 36, 'kid_cap'], [-57, -116, 40, 'hippie'], [50, -127.5, 45, 'girl_bow | runner'], [165, -116, 52, 'dad_green kid_cap'], [270, -127.5, 42, 'mom_red'], [360, -116, 38, 'hipster'],
  [-333, 116, 34, 'kid_cap'], [-240, 127.5, 36, 'runner'], [-150, 116, 36, 'dad_green girl_bow'], [-57, 127.5, 40, 'grandma'], [50, 116, 45, 'baller | dad_green'], [165, 127.5, 52, 'tourist'], [270, 116, 42, 'dad_green'], [360, 127.5, 36, 'hippie'],
  // the ring road by the sea
  [-240, -157.5, 65, 'dad_green'], [-60, -157.5, 65, 'mom_red girl_bow'], [130, -157.5, 65, 'runner'], [260, -157.5, 60, 'grandma'], [-240, 157.5, 65, 'hipster'], [-60, 157.5, 65, 'dad_green kid_cap'], [130, 157.5, 65, 'grandpa'], [260, 157.5, 60, 'runner'],
];
const wrap = (d) => Math.atan2(Math.sin(d), Math.cos(d)), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), dist = (a, b) => { const x = a.x - b.x, z = a.z - b.z; return Math.sqrt(x * x + z * z); }, aim = (o, p) => wrap(Math.atan2(p.x - o.x, p.z - o.z) - o.a);

/** boxes = the solid boxes of the map, types = { name: { speed, height, acts, clips } } (npcData.js), geo = the map's builders. Returns { list, groups, update(dt, player) }; player = { x, y, z } or null. */
export function createNpcs(boxes, { homes = HOMES, walks = WALKS, works = WORKS, rides = [], types, seed = 7, geo = [], floors = [], map = ISLE, memo = null, scale = SCALE, same = false } = {}) {
  const near1 = Math.min(1, 0.3 + 0.7 * scale / SCALE), GAP = GAP0 * near1, PASS = Math.max(0.72, PASS0 * near1), CLOSE = Math.max(0.66, TIGHT * near1), hurry = Math.min(1.25, SCALE / scale);      // small monkeys stand closer together and take quicker steps
  const sized = (name, by, kid = 1) => { const q = by * (KIDS.includes(name) ? kid : 1); return same ? OURS / types[name].own : q; };
  ({ asphaltAt, ground, edge } = map); town = map === ISLE ? null : map; const big = !!town; let turn = 0, crew = null, seen = null, fast = 0; const FLY = 7;      // m/s over the ground from which you are flying past
  let clock = 0, jobs = 0; const r = rng(seed), list = [], groups = [], rr = (a, b) => a + (b - a) * r();
  // the map's corners near a home, sorted once in 8 m tiles (the whole map has millions)
  const tiles = new Map(), T8 = (v) => Math.floor(v / 8), want = [...homes.map((h) => [h[0], h[1], h[2], map.park(h[0], h[2]) ? STROLL : h[3], map.park(h[0], h[2]) ? STROLL : h[3]]), ...walks.map((h) => (h[4] === 'z' ? [h[0], 1, h[1], 4, h[2]] : [h[0], 1, h[1], h[2], 4]))]; for (const [x, y, z, rx, rz] of want) for (let a = T8(x - rx - 2); a <= T8(x + rx + 2); a++) for (let b = T8(z - rz - 2); b <= T8(z + rz + 2); b++) { const k = a * 4096 + b; if (!tiles.has(k)) tiles.set(k, { pos: [], low: y - 1.5, top: y + 0.8, box: [a * 8, a * 8 + 8, b * 8, b * 8 + 8] }); else { const t = tiles.get(k); t.low = Math.min(t.low, y - 1.5); t.top = Math.max(t.top, y + 0.8); } }
  const ready = memo && memo.list, find = (...a) => { if (ready) return memo.list[memo.at++]; const q = walkable(...a); if (town && a[7]) { const low = []; for (const [k, p] of q) { const y = onDrawn(a[7], p); if (y - a[7].top(Math.round(p.x / STEP), Math.round(p.z / STEP), p.y)[0] > 0.06) low.push(k); p.y = y; } if (q.size - low.length > 24) for (const k of low) q.delete(k); }      /* not half on a high stone edge */ if (memo) memo.found.push(q); return q; }, near2 = (...a) => (ready ? null : plants(...a));      // memo = the free places worked out before (the big city's baked.js)
  if (!ready) for (const { pos } of geo) for (let i = 0; i < pos.length; i += 3) { const y = pos[i + 1]; if (y > 26) continue; const t = tiles.get(T8(pos[i]) * 4096 + T8(pos[i + 2])); if (t && y <= t.top && y >= t.low) t.pos.push(pos[i], y, pos[i + 2]); }
  const shapes = [...tiles.values()];
  const drawn = ready ? { grass: () => false } : surfaces(floors, [...homes.map((h) => [h[0], h[2], Math.max(h[3], STROLL)]), ...walks.map((h) => [h[0], h[1], h[2]])]), onPath = (x, z, y) => !drawn.grass(x, z, y), onGrass = (x, z, y) => drawn.grass(x, z, y);
  /** Which places lie beside each other: only worked out when somebody of that place wants to walk (at the start nobody waits for all 220,000). */
  const link = (all) => { if (all[0].nb) return; const key = (a, b) => (a + 32768) * 65536 + b + 32768, grid = new Map(); for (const p of all) grid.set(key(Math.round(p.x / STEP), Math.round(p.z / STEP)), p); for (const p of all) { const a = Math.round(p.x / STEP), b = Math.round(p.z / STEP), S = (u, v) => grid.get(key(a + u, b + v)); p.nb = []; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const q = S(u, v); if (q && (!u || !v || (S(u, 0) && S(0, v)))) p.nb.push(q); } } };
  const settle = (hx, hz, spots, who, walk, mode = '', dir = 0) => {
    const all = [...spots.values()]; if (all[0].i === undefined) all.forEach((p, i) => { p.i = i; });
    const G = { spots, all, hx, hz, walk, mode, dir, m: [], go: false, t: rr(1, walk ? 3 : 14), c: { x: 0, z: 0 } }; let mid = walk ? all[Math.floor(r() * all.length)] : all[0];
    let ux = 1, uz = 0; if (mode === 'photo') { let best = -1; for (const p of all) if (p.i % 3 === 0 && Math.hypot(p.x - hx, p.z - hz) < 5) for (let k = 0; k < 8; k++) { const cx = Math.cos(k * 0.785), cz = Math.sin(k * 0.785); let n = 0; for (let a = -1; a <= 1; a += 0.5) for (let b = 1; b <= 4.5; b += 0.5) if (spots.has(`${Math.round((p.x + cx * b - cz * a * 2) / STEP)},${Math.round((p.z + cz * b + cx * a * 2) / STEP)}`)) n++; if (n > best) { best = n; mid = p; ux = cx; uz = cz; } } }      // room for the camera and the family in front of it
    let ax = 1e9, bx = -1e9, az = 1e9, bz = -1e9; for (const p of all) { ax = Math.min(ax, p.x); bx = Math.max(bx, p.x); az = Math.min(az, p.z); bz = Math.max(bz, p.z); } const here = list.filter((o) => o.x > ax - 2 && o.x < bx + 2 && o.z > az - 2 && o.z < bz + 2);
    for (const name of who.split(' ')) {
      const nr = G.m.length, wish = mode === 'queue' ? { x: hx - Math.sin(dir) * 1.45 * near1 * nr, z: hz - Math.cos(dir) * 1.45 * near1 * nr } : mode === 'photo' && nr ? { x: mid.x + ux * 3.4 * near1 - uz * (nr - (who.split(' ').length) / 2) * 1.5 * near1, z: mid.z + uz * 3.4 * near1 + ux * (nr - (who.split(' ').length) / 2) * 1.5 * near1 } : mode === 'dance' ? { x: hx + Math.cos(nr * 2.4) * 2.1 * near1, z: hz + Math.sin(nr * 2.4) * 2.1 * near1 } : mid;
      let at, least = Infinity; for (const q of all) { const d = dist(q, wish); if (d < least && here.every((o) => dist(o, q) > GAP * 1.25 || Math.abs(o.y - q.y) > 2)) { least = d; at = q; } } if (!at) continue; if (!G.m.length) mid = at; const T = types[name];
      const o = { id: list.length, name, T, G, hx, hz, x: at.x, y: at.y, z: at.z, a: r() * 6.283, to: null, path: [], end: null, near: [], look: r(), delay: 0, clip: 'idle', ct: rr(0, 8), prev: 'idle', pt: 0, mix: 1, v: 0, spin: 0, head: 0, hello: 0, seen: 0, act: rr(1, 6), left: 0, stuck: 0, rest: 0, thin: 0, size: sized(name, rr(0.95, 1.05), 0.87), hue: 0, light: rr(0.93, 1.07) };
      o.height = T.height * scale * o.size; o.speed = T.speed * scale * o.size * hurry * (name === 'runner' ? 1.35 : 1); list.push(o); here.push(o); G.m.push(o);
    }
    if (G.m.length) groups.push(G);
  };
  // builders walk round the working places; everybody else stays outside the fence, also when the gate is open
  const slab = (x0, y0, z0, x1, y1, z1) => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } }), inside = [...boxes, ...works.map(([job, x, y, z]) => { const q = WORK_ROOM[job] * SCALE * 0.9; return slab(x - q, y, z - q, x + q, y + 2, z + q); })], outside = [...boxes, ...map.keepOut.map((q) => slab(q.x0 + 0.3, 0.3, q.z0 + 0.3, q.x1 - 0.3, 30, q.z1 - 0.3))];
  for (const [hx, hy, hz, radius, who, mode, dir] of homes) {
    const leaves = near2(shapes, hx, hy, hz, radius), names = who.split(' '), park = (town ? map.park(hx, hz) : hy < 2 && Math.abs(hz) <= PARK.z && (hx < -325 || hx > -215)) && !who.startsWith('builder');
    if (park && (!mode || mode === 'dance')) {      // the park (not the fair): lawn people or path people
      const lawn = mode === 'dance' || (!names.some((n) => n.startsWith('grand')) && !names.includes('runner') && (names.length > 1 || names.includes('hippie') || KIDS.includes(names[0])));
      const spots = lawn ? find(outside, hx, hy, hz, radius, leaves, radius, drawn, onGrass) : find(outside, hx, hy, hz, STROLL, near2(shapes, hx, hy, hz, STROLL), STROLL, drawn, onPath);
      if (spots.size) { settle(hx, hz, spots, who, !lawn, lawn ? mode || 'lawn' : '', dir); continue; }
    }
    const area = who.startsWith('builder') ? inside : outside, walkers = !mode && find(area, hx, hy, hz, radius, leaves, radius, drawn, onPath); if (walkers && walkers.size >= 80) { settle(hx, hz, walkers, who, false, mode, dir); continue; }      // everywhere else too: strolls stay off the grass
    const green = !mode && find(area, hx, hy, hz, radius, leaves, radius, drawn, onGrass), lawn = green && green.size >= 80, spots = lawn ? green : find(area, hx, hy, hz, radius, leaves, radius, drawn, null); if (spots.size) settle(hx, hz, spots, who, false, lawn ? 'lawn' : mode, dir); }
  for (const [hx, hz, half, who, ax] of walks) { const spots = ax === 'z' ? find(outside, hx, 1, hz, half, near2(shapes, hx, 1, hz, 4, half), half, drawn, onPath, 4) : find(outside, hx, 1, hz, half, near2(shapes, hx, 1, hz, half, 4), 4, drawn, onPath); if (spots.size) for (const g of who.split(' | ')) { settle(hx, hz, spots, g, true); if (ax && groups.length) groups[groups.length - 1].ax = ax; } }
  ({ asphaltAt, ground, edge } = ISLE); town = null;
  // people on the rides: rides = [{ who, poses, at(t) → { x, y, z, a } }]
  const riders = rides.map((q, i) => { const T = types[q.who], o = { id: 1000 + i, name: q.who, T, ride: q, x: 0, y: 0, z: 0, a: 0, clip: 'ride', ct: rr(0, 5), prev: 'ride', pt: 0, mix: 1, v: 0, spin: 0, head: 0, left: rr(2, 9), size: sized(q.who, rr(0.95, 1.05), 0.87), hue: 0, light: rr(0.93, 1.07) }; o.height = T.height * scale * o.size; return o; });
  const workers = works.map(([job, x, y, z, a], i) => { const T = types.builder, o = { id: 2000 + i, name: 'builder', job, T, x, y, z, a, clip: job, ct: rr(0, T.clips[job].sec), prev: job, pt: 0, mix: 1, v: 0, spin: 0, head: 0, pace: rr(0.94, 1.06), peek: rr(0, 4), size: sized('builder', rr(0.96, 1.04)), hue: 0, light: rr(0.93, 1.07) }; o.height = T.height * scale * o.size; return o; });
  const twins = {}; for (const o of [...list, ...riders]) { if (o.name === 'builder') continue; const n = (twins[o.name] = (twins[o.name] || 0) + 1); o.hue = [0, 0.33, 0.55, 0.12, 0.72, 0.88, 0.45][n % 7]; if (big && REFUR.includes(o.name)) o.coat = COATS[o.name === 'grandpa' || o.name === 'grandma' ? 1 : 0][(n * 5 + o.name.length * 3) % 12]; }      // same model, other clothes
  for (const o of [...list, ...workers]) if (o.name === 'builder') o.light = 1;      // builders all look the same, exactly as painted: no other fur, clothes or brightness
  const key = (x, z) => Math.round(x / STEP) + ',' + Math.round(z / STEP);
  /** Cutting a corner by a few centimetres is fine: the closest free place around this point. */
  const close = (spots, x, z) => { let best = null, d = 0.5; for (const a of [Math.floor(x / STEP), Math.ceil(x / STEP)]) for (const b of [Math.floor(z / STEP), Math.ceil(z / STEP)]) { const p = spots.get(`${a},${b}`), e = p ? Math.hypot(p.x - x, p.z - z) : 9; if (e < d) { d = e; best = p; } } return best; };
  /** Straight line where every step is a free place. */
  const clear = (o, q) => { const d = dist(o, q), n = Math.ceil(d / 0.2); for (let i = 1; i <= n; i++) if (!o.G.spots.has(key(o.x + ((q.x - o.x) * i) / n, o.z + ((q.z - o.z) * i) / n))) return false; return true; };
  /** Everybody who can ever come near the places of group G (worked out once): groups whose places lie apart never meet. */
  const area = (G) => { if (G.area) return G.area; const A = [1e9, -1e9, 1e9, -1e9], put = (c) => { A[0] = Math.min(A[0], c.x); A[1] = Math.max(A[1], c.x); A[2] = Math.min(A[2], c.z); A[3] = Math.max(A[3], c.z); }; for (const c of G.all || []) put(c); for (const o of G.m || []) put(o); return (G.area = A); };
  const meets = (G) => { if (G.meets && G.meets.n === list.length) return G.meets; const A = area(G), D = GAP * 1.2 + 1; G.meets = list.filter((p) => { const B = area(p.G); return !p.G.all || (B[0] < A[1] + D && B[1] > A[0] - D && B[2] < A[3] + D && B[3] > A[2] - D); }); G.meets.n = list.length; return G.meets; };
  const goal = (o) => (o.to ? o.end || o.to : o), away = (o, q) => meets(o.G).every((p) => p === o || Math.abs(p.y - o.y) > 2 || (Math.hypot(goal(p).x - q.x, goal(p).z - q.z) > GAP * 1.2 && (p.to || dist(p, q) > GAP * 1.2)));
  const gap = (o, p) => (o.thin > 0 && p.G !== o.G ? CLOSE : o.G.walk || p.G.walk ? PASS : GAP);
  const taken = (o, x, z, player) => { const near = (p, gap) => { const d = Math.hypot(p.x - x, p.z - z); return d < gap && Math.abs(p.y - o.y) < 2 && d < dist(p, o); }; for (const p of o.near) if (near(p, gap(o, p))) return true; return !!player && near(player, 1.1); };
  /** The way to a far place: around trees, lamps and (dodge) the monkeys right in front, then pulled straight. Null = no way. */
  function way(o, q, dodge) {
    const S = o.G.spots, all = o.G.all, from = S.get(key(o.x, o.z)) || close(S, o.x, o.z), last = q && S.get(key(q.x, q.z)); if (!from || (q && !last)) return null;      // no goal given = every place that can be reached now
    const crowd = dodge ? o.near.filter((n) => dist(n, o) < 6 && Math.abs(n.y - o.y) < 2) : [], full = (p) => { for (const n of crowd) { const d = dist(n, p); if (d < gap(o, n) + 0.1 && d < dist(n, o)) return true; } return false; };
    link(all); const came = new Int32Array(all.length).fill(-1), todo = [from]; came[from.i] = from.i;
    for (let i = 0; i < todo.length && !(last && came[last.i] >= 0); i++) for (const n of todo[i].nb) if (came[n.i] < 0 && !(crowd.length && dist(n, o) < 5 && full(n))) { came[n.i] = todo[i].i; todo.push(n); }
    if (!last) return todo; if (came[last.i] < 0) return null; const cells = [last]; while (cells[0] !== from) cells.unshift(all[came[cells[0].i]]); const out = [], own = { ...o }; let i = 0;
    while (i < cells.length - 1) { let j = Math.min(cells.length - 1, i + 60); while (j > i + 1 && !(clear(own, cells[j]) && (!dodge || dist(own, o) > 5 || free(own, cells[j], full)))) j = j - i > 8 ? j - 4 : j - 1; out.push(cells[j]); own.x = cells[j].x; own.z = cells[j].z; i = j; }
    return out;
  }
  const free = (a, b, full) => { const n = Math.ceil(dist(a, b) / 0.4); for (let i = 1; i <= n && i < 14; i++) if (full({ x: a.x + ((b.x - a.x) * i) / n, z: a.z + ((b.z - a.z) * i) / n })) return false; return true; };
  const send = (o, q, path) => { o.end = q; o.path = path; o.to = path.shift() || null; };
  /** Street walkers: far down the sidewalk, mostly the way they were going. */
  function wander(G) {
    const c0 = G.m[Math.floor(r() * G.m.length)], open = way(c0, null, true) || []; let q = null, best = -1; if (open.length) for (let k = 0; k < 24; k++) { const c = open[Math.floor(r() * open.length)], dx = G.ax === 'z' ? c.z - c0.z : c.x - c0.x, far = Math.abs(dx) + (Math.sign(dx) === G.dir ? 25 : 0) + r() * 12; if (far > best && dist(c, c0) > (k < 14 ? 6 : 1.5) && away(c0, c)) { best = far; q = c; } }
    if (!q) return false; const order = [...G.m].sort((a, b) => dist(a, q) - dist(b, q)), lead = order[0], p = way(lead, q, true); if (!p || !p.length) { G.dir = -Math.sign(G.ax === 'z' ? q.z - c0.z : q.x - c0.x); return false; }      // the one closest to the goal goes first; no way through = try the other direction
    G.dir = Math.sign(G.ax === 'z' ? q.z - c0.z : q.x - c0.x); lead.delay = 0; send(lead, q, p); let n = 0;
    for (const o of order.slice(1)) { const c = G.all.filter((e) => { const d = dist(e, q); return d > GAP * 1.2 && d < 3.5 && away(o, e); }).sort((a, b) => dist(a, o) - dist(b, o))[0], w = c && way(o, c, false); if (w && w.length) { send(o, c, w); o.delay = 0.6 * ++n; } }
    const v = Math.min(...G.m.map((o) => o.speed)); for (const o of G.m) o.pace = Math.min(o.speed, v * 1.1) * rr(0.96, 1.08); G.go = true; G.t = 260; return true;
  }
  const play = (o, clip, from = 0) => { if (o.clip === clip) return; if (o.mix > 0.4) { o.prev = o.clip; o.pt = o.ct; } o.clip = clip; o.ct = from; o.mix = 0; };
  /** What a group does on the grass. */
  const PLAY = ['dance', 'party', 'talk', 'talk', 'hop', 'dance', 'flex', 'rock'];
  /** The whole group strolls to another place: one picks it, the others find room beside it. */
  function stroll(G) {
    const lead = G.m[Math.floor(r() * G.m.length)]; let q = null;
    for (let k = 0; k < 50 && !q; k++) { const c = G.all[Math.floor(r() * G.all.length)], d = dist(c, lead); if (d > (k < 25 ? 4 : 1.2) && clear(lead, c) && away(lead, c)) q = c; }
    if (!q) return false; lead.to = lead.end = q; lead.path = []; lead.delay = 0;
    for (const o of G.m) if (o !== lead) { const c = G.all.filter((p) => { const d = dist(p, q); return d > GAP * 1.2 && d < 4 && clear(o, p) && away(o, p); }).sort((a, b) => dist(a, q) - dist(b, q)); if (!c.length) c.push(...G.all.filter((p) => dist(p, q) < 7 && dist(p, o) > 1 && clear(o, p) && away(o, p))); if (c.length) { o.to = o.end = c[Math.floor(r() * Math.min(4, c.length))]; o.path = []; o.delay = rr(0.2, 1.4); } }
    const v = Math.min(...G.m.map((o) => o.speed)); for (const o of G.m) o.pace = Math.min(o.speed, v * 1.12) * rr(0.96, 1.04); G.go = true; G.t = 45; return true;
  }
  const turnTo = (o, off, dt) => { const w = o.T.clips.turn.rate * Math.min(1, Math.abs(off) * 3), s = clamp(off, -w * dt, w * dt); o.a += s; o.spin = Math.sign(off); play(o, 'turn'); };
  /** A tall building that can be seen from here (the camera looks up a little). */
  function sight(o) {
    const G = o.G; if (!G.view) G.view = boxes.filter((b) => b.max.y - o.y > 1.6 && b.min.y < o.y + 6 && Math.abs((b.min.x + b.max.x) / 2 - o.x) < 110 && Math.abs((b.min.z + b.max.z) / 2 - o.z) < 110); const tall = G.view.filter((b) => b.max.y > o.y + 12 && b.max.x - b.min.x > 4 && b.max.z - b.min.z > 4); if (!tall.length) return null;
    for (let n = 0; n < 6; n++) { const b = tall[Math.floor(r() * tall.length)], p = { x: clamp(o.x, b.min.x + 1, b.max.x - 1), z: clamp(o.z, b.min.z + 1, b.max.z - 1) }, d = dist(o, p); if (d < 9 || d > 75) continue; const ux = (p.x - o.x) / d, uz = (p.z - o.z) / d; let free = true;
      for (const q of G.view) { if (q === b) continue; let t0 = 0, t1 = d - 2; for (const [c, u, lo, hi] of [[o.x, ux, q.min.x, q.max.x], [o.z, uz, q.min.z, q.max.z]]) { if (Math.abs(u) < 1e-6) { if (c < lo || c > hi) t1 = -1; continue; } const a = (lo - c) / u, e = (hi - c) / u; t0 = Math.max(t0, Math.min(a, e)); t1 = Math.min(t1, Math.max(a, e)); } if (t0 < t1 && q.max.y > o.y + 1.2 + t0 * 0.4 && q.min.y < o.y + 1.2 + t1 * 0.4) { free = false; break; } }
      if (free) return p; }
    return null;
  }
  const greet = (o) => { o.hello = rr(18, 40); o.seen = 0; o.left = o.T.clips.wave.sec; play(o, 'wave'); };

  function one(o, dt, player) {
    const G = o.G, C = o.T.clips, far = player && Math.abs(player.y - o.y) < 2.5 ? dist(player, o) : 99, talkTo = G.m.length > 1; let want = 0, still = true; o.hello -= dt; o.act -= dt;
    if (far < 5 && o.clip !== 'wave') want = aim(o, player);
    const known = o.clip === 'wave' || (o.left > 0 && !C[o.clip].loop); if (o.left > 0) o.left -= dt;
    if (known && o.left > 0) { /* finish the wave or gesture */ }
    else if (far < 4.4 && o.hello <= 0) { o.seen += dt; const off = aim(o, player); if (Math.abs(off) > 0.3) turnTo(o, off, dt); else if (o.seen > 0.25 + (o.id % 3) * 0.3) greet(o); else play(o, 'idle'); }      // you: stop, turn, wave
    else if (o.to && (o.delay -= dt) <= 0) {
      const d = dist(o, o.to), off = aim(o, o.to);
      if (o.path.length && d < 0.3) o.to = o.path.shift();
      else if (d < 0.15) { o.to = null; play(o, 'idle'); }
      else if (Math.abs(off) > 0.55 && o.v < 0.12) turnTo(o, off, dt);
      else {
        const w = C.turn.rate * dt; o.a += clamp(off, -w, w); still = false; const go = (o.pace || o.speed) * clamp(1.3 - Math.abs(off), 0.15, 1) * (o.path.length ? 1 : clamp(d / 0.7, 0.35, 1)); o.v += (go - o.v) * Math.min(1, dt * 3);
        if (G.walk && (o.look -= dt) <= 0 && jobs > 0) {      // somebody in the way? step aside in time
          o.look = 0.45; const ux = (o.to.x - o.x) / d, uz = (o.to.z - o.z) / d; if (o.near.some((p) => { const a = (p.x - o.x) * ux + (p.z - o.z) * uz, b = Math.abs((p.x - o.x) * uz - (p.z - o.z) * ux); return a > 0 && a < Math.min(3.2, d + 1) && b < gap(o, p) + 0.08 && p.G !== G && Math.abs(p.y - o.y) < 2; })) { jobs--; const p = way(o, o.end, true); if (p && p.length) { o.path = p; o.to = p.shift(); return tickAll(o, dt); } }
        }
        const s = Math.min(d, o.v * dt), x = o.x + ((o.to.x - o.x) / d) * s, z = o.z + ((o.to.z - o.z) / d) * s, q = G.spots.get(key(x, z)) || close(G.spots, x, z);
        if (!q || taken(o, x, z, player)) { o.v = 0; still = true; play(o, 'idle'); o.delay = rr(0.5, 1.2); for (const p of o.near) if (p.G !== G && !p.G.go && dist(p, o) < 1.8) p.G.t = Math.min(p.G.t, 0.5); /* excuse me: whoever stands in the way moves on */ if (++o.stuck > 3) { o.stuck = 0; if (G.walk) { for (const p of G.m) p.to = null; G.dir = -(G.dir || 1); } else o.to = null; } /* no room at all: turn back together */ } else { o.x = x; o.z = z; o.y += (q.y - o.y) * Math.min(1, dt * 8); if (o.clip !== 'walk') { play(o, 'walk'); o.stuck = 0; } }
      }
    } else if (!o.to) {
      // someone from another group passes by: hello!
      let face = null; if (o.hello <= 0 && o.clip !== 'talk') for (const p of o.near) if (p.G !== G && (p.v > 0.2 || p.clip === 'wave') && Math.abs(p.y - o.y) < 2 && dist(p, o) < 14) { face = p; break; }
      if (face) { const off = aim(o, face); if (Math.abs(off) > 0.45) turnTo(o, off, dt); else greet(o); }
      else {
        const people = G.mode === 'photo' && G.m.length > 1, snapper = people && o === G.m[0]; if (people) { G.fam = G.fam || { x: 0, z: 0 }; if (snapper) { const n = G.m.length - 1; G.fam.x = G.m.slice(1).reduce((q, p) => q + p.x, 0) / n; G.fam.z = G.m.slice(1).reduce((q, p) => q + p.z, 0) / n; } }
        if (o.sight && o.act > 0) o.sight = null;
        const off = o.sight ? aim(o, o.sight) : G.mode === 'queue' ? wrap(G.dir - o.a) : people ? aim(o, snapper ? G.fam : G.m[0]) : talkTo && !G.go ? aim(o, dist(o, G.c) > 0.3 ? G.c : G.m.find((p) => p !== o)) : 0;                                      // a group stands in a circle
        if (Math.abs(off) > 0.5 || (o.clip === 'turn' && Math.abs(off) > 0.12)) turnTo(o, off, dt);
        else if (o.sight) { o.sight = null; play(o, 'photo'); o.left = C.photo.sec; o.act = rr(9, 20); }
        else if (C[o.clip].loop && !['idle', 'walk', 'turn'].includes(o.clip)) { if (o.left <= 0) { play(o, 'idle'); o.act = rr(1, G.mode === 'lawn' ? 3 : 5); } }
        else if (G.mode === 'dance' && !G.go) { const k = ['dance', 'party', 'dance', 'party', 'hop'][Math.floor(r() * 5)], q = C[k] ? k : 'dance'; play(o, q, C[q].loop ? G.beat % C[q].sec : 0); o.left = C[q].loop ? rr(6, 15) : C[q].sec; }      // all on the same beat
        else if (G.mode === 'lawn' && o.act <= 0) { const k = PLAY[Math.floor(r() * PLAY.length)], q = C[k] && (k !== 'talk' || (talkTo && G.m.filter((p) => p.clip === 'talk').length < 2)) ? k : 'dance'; play(o, q, C[q].loop ? (q === 'talk' ? rr(0, C.talk.sec) : G.beat % C[q].sec) : 0); o.left = C[q].loop ? rr(5, 12) : C[q].sec; o.act = o.left + rr(1, 5); }
        else if (snapper && o.act <= 0) { play(o, 'snap'); o.left = C.snap.sec; o.act = rr(6, 13) + C.snap.sec; }
        else if (people && !snapper && G.m[0].clip === 'snap') { if (o.clip === 'idle') { const k = ['wave', 'party', C.flex ? 'flex' : 'wave', C.hop ? 'hop' : 'party'][Math.floor(r() * 4)]; play(o, k); o.left = C[k].loop ? rr(3, 5) : C[k].sec; } }      // cheese!
        else if (o.T.photo && !people && !G.go && o.act <= 0 && r() < 0.65) { o.sight = sight(o); o.act = o.sight ? 0 : rr(2, 5); }
        else if (o.act <= 0 && G.t > 0) {
          if (talkTo && !G.go && r() < 0.6 && G.m.filter((p) => p.clip === 'talk').length < 2) { play(o, 'talk', rr(0, C.talk.sec)); o.left = rr(4, 9); } else { const k = o.T.acts[Math.floor(r() * o.T.acts.length)]; play(o, k); o.left = C[k].sec; } o.act = rr(2, 8);
        } else play(o, 'idle');
      }
    } else play(o, 'idle');
    o.thin -= dt; if (still) { o.v = 0; o.rest += dt; if (o.rest > 18 && o.near.some((p) => dist(p, o) < 2)) o.thin = 6; if (o.rest > 55 && !o.to && (G.walk || !G.go) && !G.mode) { const c = G.all.filter((p) => dist(p, o) > 0.7 && dist(p, G.c) < 6 && clear(o, p) && away(o, p)); if (c.length) { o.to = o.end = c[Math.floor(r() * c.length)]; o.path = []; o.delay = 0; } o.rest = 40; } } else o.rest = 0;      // nobody stands in one place for ages
    if (!C[o.clip].loop && o.left <= 0) play(o, 'idle');
    o.head += ((Math.abs(want) > 2 ? 0 : clamp(want, -0.95, 0.95)) - o.head) * Math.min(1, dt * 4);
    tickAll(o, dt);
  }
  function tickAll(o, dt) {
    const C = o.T.clips;
    // clip clocks: walking follows the metres walked, so hands never slide; a turn to the right is a turn to the left played backwards
    const tick = (clip, t) => { const c = C[clip]; if (clip === 'walk') return (t + (o.v * dt * c.sec) / (c.stride * scale * o.size)) % c.sec; if (clip === 'turn') return (((t + dt * (o.spin || 1)) % c.sec) + c.sec) % c.sec; return c.loop ? (t + dt) % c.sec : Math.min(c.sec, t + dt); };
    o.ct = tick(o.clip, o.ct); if (o.mix < 1) { o.pt = tick(o.prev, o.pt); o.mix = Math.min(1, o.mix + dt / 0.32); }
  }
  /** Who is around whom, by 16 m squares. */
  function around(L) {
    const m = new Map(), k = (o, i = 0, j = 0) => (Math.floor(o.x / 16) + i) * 4096 + Math.floor(o.z / 16) + j; for (const o of L) { const l = m.get(k(o)); if (l) l.push(o); else m.set(k(o), [o]); }
    for (const o of L) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const p of m.get(k(o, i, j)) || []) if (p !== o && Math.abs(o.x - p.x) < 16 && Math.abs(o.z - p.z) < 16) o.near.push(p);
  }
  return {
    list, groups, riders, workers, scale,
    /** The builders at work: their job goes round and round; now and then they look up at you. */
    work(dt, eye) {
      for (const o of workers) { if (o.real > 1 || (big && eye && Math.abs(o.x - eye.x) + Math.abs(o.z - eye.z) > 240)) continue; o.ct = (o.ct + dt * o.pace) % o.T.clips[o.job].sec; o.peek -= dt; if (o.peek < -2.2) o.peek = rr(4, 9); const off = eye && o.peek < 0 && Math.hypot(eye.x - o.x, eye.y - o.y, eye.z - o.z) < 9 ? aim(o, eye) : 0; o.head += ((Math.abs(off) > 1.9 ? 0 : clamp(off, -0.9, 0.9)) - o.head) * Math.min(1, dt * 4); }
    },
    /** Everybody on the rides; t = the clock that turns them. eye = you. */
    ride(t, dt, eye) {
      for (const o of riders) {
        const p = o.ride.at(t), k = scale * o.size; o.x = p.x; o.z = p.z; o.a = p.a; o.y = p.y - o.T.seat * k; o.left -= dt; if (o.left <= 0) { const q = o.ride.poses[Math.floor(r() * o.ride.poses.length)]; play(o, q, o.T.clips[q].loop ? rr(0, 3) : 0); o.left = o.T.clips[q].loop ? rr(3, 9) : o.T.clips[q].sec; }
        const near = eye && Math.hypot(eye.x - o.x, eye.y - o.y, eye.z - o.z) < 16, off = near ? aim(o, eye) : 0; o.head += ((Math.abs(off) > 2 ? 0 : clamp(off, -0.95, 0.95)) - o.head) * Math.min(1, dt * 4); tickAll(o, Math.min(dt, 0.1));
      }
    },
    /** eye (optional) = the camera: whoever is far out of sight rests. */
    update(dt, player, eye = null) {
      const away = (o) => Math.abs(o.x - eye.x) + Math.abs(o.z - eye.z), rest = (o) => eye && away(o) > (big ? 220 : 420); turn++;
      // thousands live in the big city: only those round you are looked at at all, chosen anew when you have moved on a little (or after a second)
      let mine = list, teams = groups; if (big && eye) { if (!crew || (crew.t -= dt) <= 0 || Math.abs(eye.x - crew.x) + Math.abs(eye.z - crew.z) > 14) { const ok = (o) => away(o) < 240; crew = { t: 1, x: eye.x, z: eye.z, list: list.filter(ok), groups: groups.filter((G) => ok(G.m[0])) }; } mine = crew.list; teams = crew.groups; }
      if (!(dt > 0)) return; dt = Math.min(dt, 0.1); jobs = big ? 1 : 2; if (big && eye) { const v = seen ? Math.hypot(eye.x - seen.x, eye.z - seen.z) / dt : 0; fast += ((v < 60 ? v : 0) - fast) * Math.min(1, dt * 2); seen = { x: eye.x, z: eye.z }; if (fast > FLY) jobs = 0; }      // while you fly past nobody plans a new walk (v115: the longest thoughts of all, in bursts)
      const lazy = fast > FLY;      // at most two searches for a way per picture, one in the big city (v111: they made pictures late while you fly)
     
      for (const G of teams) {
        if (rest(G.m[0])) continue; G.c.x = G.c.z = 0; for (const o of G.m) { G.c.x += o.x / G.m.length; G.c.z += o.z / G.m.length; }
        G.t -= dt; G.beat = (G.beat || 0) + dt; if (G.mode) { G.t = 9; continue; } if (G.go) { if (G.t <= 0) for (const o of G.m) o.to = null; if (G.m.every((o) => !o.to)) { G.go = false; G.t = G.walk ? rr(1.5, 6) : G.m.length > 1 ? rr(9, 22) : rr(4, 12); } }
        else if (G.t <= 0 && G.m.every((o) => (o.clip === 'idle' || o.clip === 'talk') && !o.sight)) { if ((G.walk || big) && jobs <= 0) continue; jobs--; if (!(G.walk ? wander(G) : stroll(G) || wander(G))) { G.t = G.walk ? rr(0.3, 1) : rr(2, 4); for (const o of G.m) for (const p of o.near) if (p.G !== G && !p.G.go && dist(p, o) < 2.2) p.G.t = Math.min(p.G.t, 0.5); } }
      }
      if ((clock -= dt) <= 0) { clock = 0.5; for (const o of mine) o.near.length = 0; if (big) around(eye ? mine.filter((o) => !rest(o)) : list); else for (let i = 0; i < list.length; i++) for (let j = 0; j < i; j++) { const a = list[i], b = list[j]; if (Math.abs(a.x - b.x) < 16 && Math.abs(a.z - b.z) < 16) { a.near.push(b); b.near.push(a); } } }      // who is around, twice a second
      for (const o of mine) {      // in the big city those further away take every sixth picture, with a longer step
        if (o.real > 1) { o.to = null; continue; } if (rest(o)) continue; if (!big || !eye || away(o) < 45) { one(o, dt + (o.owed || 0), o.real ? null : player); o.owed = 0; continue; } o.owed = (o.owed || 0) + dt; if ((o.id + turn) % (lazy ? 12 : 6) === 0 || o.owed > (lazy ? 0.3 : 0.09)) { one(o, Math.min(0.1, o.owed), player); o.owed = 0; }
      }
    },
  };
}
/** Things you can see but not touch (bushes, flowers, ropes): highest point per 25 cm square, up to a monkey's height. geo = the map's builders. */
export function plants(geo, hx, hy, hz, radius, wide = radius) {
  const out = new Map(), R = radius + 1.5, Q = (wide > radius ? wide : Math.min(radius, wide)) + 1.5; for (const { pos, box } of geo) if (!box || (box[0] < hx + R && box[1] > hx - R && box[2] < hz + Q && box[3] > hz - Q)) for (let i = 0; i < pos.length; i += 3) { const x = pos[i], z = pos[i + 2], y = pos[i + 1]; if (Math.abs(x - hx) > R || Math.abs(z - hz) > Q || y > hy + 0.8 || y < hy - 1.5) continue; const k = Math.round(x / 0.25) + ',' + Math.round(z / 0.25); if (!(out.get(k) > y)) out.set(k, y); }
  return out;
}
/** Height of a free place on the drawn ground: never in it, also not with the hands half a step further. */
function onDrawn(d, p) { const i = Math.round(p.x / STEP), j = Math.round(p.z / STEP), h = (a, b) => { const t = d.top(i + a, j + b, p.y)[0]; return t > p.y - 0.02 ? t : p.y; }; return Math.max(h(0, 0), Math.max(h(1, 0), h(-1, 0), h(0, 1), h(0, -1)) - 0.03); }
/** The boxes that may touch hx ± R, hz ± Q, in their own order (32 m squares, sorted once per list). */
const SQUARES = new WeakMap();
function around(boxes, hx, hz, R, Q) {
  const T = (v) => Math.floor(v / 32); let g = SQUARES.get(boxes); if (!g || g.n !== boxes.length) { SQUARES.set(boxes, (g = { n: boxes.length, m: new Map() })); boxes.forEach((b, n) => { for (let i = T(b.min.x); i <= T(b.max.x); i++) for (let j = T(b.min.z); j <= T(b.max.z); j++) { const k = i * 4096 + j, l = g.m.get(k); if (l) l.push(n); else g.m.set(k, [n]); } }); }
  const o = new Set(); for (let i = T(hx - R); i <= T(hx + R); i++) for (let j = T(hz - Q); j <= T(hz + Q); j++) for (const n of g.m.get(i * 4096 + j) || []) o.add(n); return [...o].sort((a, b) => a - b).map((n) => boxes[n]);
}
/** Every free place (0.5 m grid) that can be reached on foot from a home spot, nearest first. */
export function walkable(boxes, hx, hy, hz, radius, leaves = new Map(), wide = radius, drawn = null, pick = null, wideX = radius) {
  const R = radius + 2, Q = Math.min(radius, wide) + 2, near = around(boxes, hx, hz, R, Q).filter((b) => b.min.x < hx + R && b.max.x > hx - R && b.min.z < hz + Q && b.max.z > hz - Q), out = new Map(), W = ROOM;
  const slices = new Map(); for (const b of near) for (let i = Math.floor((b.min.x - 1.2) / 4); i <= Math.floor((b.max.x + 1.2) / 4); i++) { if (!slices.has(i)) slices.set(i, []); slices.get(i).push(b); } const none = [], at = (x) => slices.get(Math.floor(x / 4)) || none;      // only look at the boxes close by
  const floor = (x, z, y) => { let top = ground(x, z); if (top > y + 0.3) return null; for (const b of at(x)) if (b.min.x < x && b.max.x > x && b.min.z < z && b.max.z > z && b.max.y <= y + 0.3) top = Math.max(top, b.max.y); return top; };
  const stand = (x, z, y) => {
    const f = floor(x, z, y); if (f === null || f < y - 0.3) return null; if (f < 0.6 && (z < 500 || town) && (edge(x, z) < 0 ? asphaltAt(x, z, 0.5) : town ? f < -1.6 : ground(x, z) < 0.15 && f < 0.05 && edge(x, z) > 4 && !at(x).some((b) => b.max.y > -0.3 && b.max.y <= f + 0.02 && b.min.x < x && b.max.x > x && b.min.z < z && b.max.z > z))) return null;      // no road, no water
    if (drawn && ((town ? town.wet(x, z, f) : drawn.wet(x, z, f)) || (pick && !pick(x, z, f)))) return null;      // a pond is drawn lower than the ground; path people keep to the path
    for (const b of at(x)) if (b.min.x < x + W && b.max.x > x - W && b.min.z < z + W && b.max.z > z - W && b.min.y < f + TALL && b.max.y > f + 0.12) return null;                       // wall, bench, planter
    const I = Math.round(x / 0.25), J = Math.round(z / 0.25); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (leaves.get(I + i + ',' + (J + j)) > f + 0.3) return null;      // bushes and other soft things
    for (let k = 0; k < 8; k++) { const g = floor(x + Math.cos(k * 0.785) * W, z + Math.sin(k * 0.785) * W, f); if (g === null || Math.abs(g - f) > 0.12) return null; }               // edge of a roof or a kerb
    return f;
  };
  const start = []; const far = pick ? Math.min(44, radius / STEP) : 12; for (let i = -far; i <= far; i++) for (let j = -far; j <= far; j++) start.push([i, j]); start.sort((a, b) => Math.hypot(...a) - Math.hypot(...b)); const I = Math.round(hx / STEP), J = Math.round(hz / STEP);
  for (const [i, j] of start) {
    out.clear(); let y0 = ground((I + i) * STEP, (J + j) * STEP); for (const b of near) { const x = (I + i) * STEP, z = (J + j) * STEP; if (b.min.x < x && b.max.x > x && b.min.z < z && b.max.z > z && b.max.y <= hy + 0.3) y0 = Math.max(y0, b.max.y); }
    const y = stand((I + i) * STEP, (J + j) * STEP, y0); if (y === null) continue; const todo = [[I + i, J + j, y]]; out.set(`${I + i},${J + j}`, { x: (I + i) * STEP, y, z: (J + j) * STEP });
    for (let n = 0; n < todo.length; n++) { const [a, b, h] = todo[n]; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = `${a + u},${b + v}`, x = (a + u) * STEP, z = (b + v) * STEP; if (out.has(k) || Math.hypot(x - hx, z - hz) > radius || Math.abs(z - hz) > wide || Math.abs(x - hx) > wideX) continue; const f = stand(x, z, h); if (f === null) continue; out.set(k, { x, y: f, z }); todo.push([a + u, b + v, f]); } }
    if (out.size >= 40) return out;      // a pocket smaller than 10 m² is no place to live
  }
  out.clear(); return out;
}

const GREEN = [TILE.grass.i, TILE.pitch.i];
/** What is really drawn on the ground: grass(x, z, y) and wet(x, z, y) = the drawn ground lies lower than where you would stand (a pond), here or one step further. floors = the map's builders of the base layer, want = [x, z, radius]. */
export function surfaces(floors, want) {
  const cells = new Map(), tiles = new Set(), T = (v) => Math.floor(v / 8), K = (i, j) => (i + 4000) * 8192 + j + 4000; for (const [x, z, q] of want) for (let a = T(x - q - 2); a <= T(x + q + 2); a++) for (let b = T(z - q - 2); b <= T(z + q + 2); b++) tiles.add(K(a, b));
  for (const { pos, idx, fx } of floors) for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, ax = pos[a], az = pos[a + 2], bx = pos[b], bz = pos[b + 2], cx = pos[c], cz = pos[c + 2], x0 = Math.min(ax, bx, cx), x1 = Math.max(ax, bx, cx), z0 = Math.min(az, bz, cz), z1 = Math.max(az, bz, cz); if (x1 - x0 < 8 && z1 - z0 < 8 && !tiles.has(K(T(x0), T(z0))) && !tiles.has(K(T(x1), T(z1))) && !tiles.has(K(T(x0), T(z1))) && !tiles.has(K(T(x1), T(z0)))) continue;      // not near anybody
    const D = (bz - az) * (cx - ax) - (bx - ax) * (cz - az); if (D < 0.01) continue;      // only faces that look up
    const ay = pos[a + 1], by = pos[b + 1], cy = pos[c + 1]; if (Math.min(ay, by, cy) > 26 || Math.max(ay, by, cy) - Math.min(ay, by, cy) > Math.sqrt(D)) continue;
    const i0 = Math.ceil(x0 / STEP - 1e-6), i1 = Math.floor(x1 / STEP + 1e-6), j0 = Math.ceil(z0 / STEP - 1e-6), j1 = Math.floor(z1 / STEP + 1e-6); if (i1 < i0 || j1 < j0) continue;
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const x = i * STEP, z = j * STEP; if (!tiles.has(K(T(x), T(z)))) continue; const v = ((x - ax) * (bz - az) - (z - az) * (bx - ax)) / D, u = ((z - cz) * (ax - cx) - (x - cx) * (az - cz)) / -D, w = 1 - u - v; if (u < -1e-4 || v < -1e-4 || w < -1e-4) continue;
      const k = K(i, j), y = ay * w + by * u + cy * v; let l = cells.get(k); if (!l) cells.set(k, (l = [])); l.push(y, fx[idx[t] * 4]);
    }
  }
  const top = (i, j, y) => { const l = cells.get(K(i, j)); let h = -99, t = -1; if (l) for (let n = 0; n < l.length; n += 2) if (l[n] <= y + 0.2 && l[n] > h) { h = l[n]; t = l[n + 1]; } return [h, t]; }, at = (v) => Math.round(v / STEP);
  return { cells, top, grass: (x, z, y) => GREEN.includes(top(at(x), at(z), y)[1]), wet: (x, z, y) => { if (y < 0.6 && edge(x, z) < 0 && top(at(x), at(z), y)[0] < -90) return true;      /* nothing drawn = the middle of a pond */ for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const h = top(at(x) + a, at(z) + b, y)[0]; if (h > -90 && h < y - 0.12) return true; } return false; } };
}
