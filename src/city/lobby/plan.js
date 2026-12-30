// Where everything of the lobby is. PURE. Local metres: x east, z south, y up from the lobby floor; the whole valley sits at y = LOBBY.y, far below the city.
export const LOBBY = { y: -200, rx: 107, rz: 107, wall: 22, top: 60, below: -100 };      // below = everything under this height belongs to the lobby
/** Point on the oval wall. t = angle, 0 = east, 90° = north. k = scale. */
export const oval = (t, k = 1) => [Math.cos(t) * LOBBY.rx * k, -Math.sin(t) * LOBBY.rz * k];
/** Turn for something that stands at the wall and looks into the hall. */
export const inward = (t) => { const x = Math.cos(t) / LOBBY.rx, z = -Math.sin(t) / LOBBY.rz; return Math.atan2(-x, -z); };
/** How far out a point is: 0 middle, 1 wall. */
export const rho = (x, z) => Math.hypot(x / LOBBY.rx, z / LOBBY.rz);
export const roofY = (x, z) => LOBBY.wall + (LOBBY.top - LOBBY.wall) * Math.cos((Math.min(1, rho(x, z)) * Math.PI) / 2);
const D = Math.PI / 180;
/** The city portal stands before the tree, seven smaller ones along the way to it. c = glow colour. */
export const BIG = { id: 'city', name: 'City', x: 0, z: 13.2, r: 2.3, ry: 0, c: [0.20, 0.72, 1.0] };
export const SMALL = [
  { id: 'park', name: 'Park', x: -9, z: 32.5, c: [0.35, 0.92, 0.38] }, { id: 'towers', name: 'Towers', x: -11, z: 27, c: [0.42, 0.52, 1.0] }, { id: 'beach', name: 'Beach', x: -12.4, z: 21.5, c: [1.0, 0.78, 0.25] }, { id: 'south', name: 'South towers', x: -12.6, z: 16, c: [0.86, 0.45, 1.0] },
  { id: 'harbour', name: 'Harbour', x: 9, z: 32.5, c: [0.18, 0.86, 0.84] }, { id: 'train', name: 'Train station', x: 11, z: 27, c: [1.0, 0.42, 0.36] }, { id: 'site', name: 'Building site', x: 12.4, z: 21.5, c: [1.0, 0.56, 0.16] },
].map((p) => ({ ...p, r: 1.55, ry: Math.atan2(-p.x, 8) }));
/** Gates with a name board into the play areas. */
export const AREAS = [
  { x: 0, z: -19, ry: 0, name: 'SWING CANYON', hint: 'Hold the trigger: web. Let go: fly!' }, { x: 16.5, z: 44, ry: -Math.PI / 2, name: 'CLIMBING', hint: 'Walls, ledges and jumps' }, { x: -21, z: 0, ry: Math.PI / 2, name: 'PLAYGROUND', hint: 'Bars, slides, trampolines' }, { x: -15.5, z: 44, ry: Math.PI / 2, name: 'START HERE', hint: 'Learn to move in one minute' },
];
/** Water in the lobby: y = its surface. */
export const POOLS = [{ x0: -34, x1: 34, z0: -46, z1: -34, y: -0.16 }, { x0: -66, x1: -54, z0: 28, z1: 40, y: -0.16 }];
/** The mall (cosmetics): round. x, z = middle, front/back = where the shops begin and end (m from the middle), r = outer wall. Way in: from the west. */
export const MALL = { x: 68, z: 2.5, front: 19.6, back: 32, r: 34.6 };
/** The circle of the mall is cut into this many slices: the way in and the shops. PIE = half the angle of a slice. */
export const SLICES = 10, PIE = Math.PI / SLICES;
/** Shops of the mall, one slice each, open over their whole front. k = 1..9 clockwise from the way in (5 = straight ahead: the shop that changes with every update, drop.js), soon = still empty, a = direction (x = cos, z = sin). */
export const SHOPS = [['hats', 0xd9583f], ['face', 0x2f9d98], ['badges', 0xf0b63c], ['soon1', 0x3f8fc4, 'COMING SOON'], ['drop', 0xe2557f, 'NEW DROP'], ['soon2', 0x3f8fc4, 'COMING SOON'], ['neck', 0x8a6bc4], ['back', 0x5fa845, 'BACK & BODY'], ['hands', 0xf07a45]].map(([id, c, name], i) => ({ id, name: name || id.toUpperCase(), k: i + 1, a: Math.PI + (i + 1) * 2 * PIE, c, soon: id.startsWith('soon') }));
/** Turn of something that stands in direction a and looks to the middle of the mall. */
export const facing = (a) => Math.atan2(-Math.cos(a), -Math.sin(a));
/** Point in a shop: u right, d metres from the middle of the mall. */
export const inShop = (q, u, d) => [MALL.x + Math.cos(q.a) * d - Math.sin(q.a) * u, MALL.z + Math.sin(q.a) * d + Math.cos(q.a) * u];
/** The learning trail next to the start: five stations, one thing each. x, z = where its board stands. */
export const STATIONS = [
  { n: 1, name: 'MOVE', hint: 'Push the floor with your hands', x: -19.4, y: 0, z: 40.4 }, { n: 2, name: 'JUMP', hint: 'Push down fast with both hands', x: -28.6, y: 0, z: 40.4 }, { n: 3, name: 'CLIMB', hint: 'Hold GRIP and pull yourself up', x: -41.6, y: 3.4, z: 44.4 }, { n: 4, name: 'GRAB', hint: 'Hold GRIP on a bar, then the next', x: -46.6, y: 6.4, z: 44.4 }, { n: 5, name: 'SWING', hint: 'Hold TRIGGER: web. Let go: fly!', x: -61.4, y: 6.4, z: 43.4, ry: 0.35 },
];
/** Number of a portal's picture in lobby/pictures.js (3 x 3 pictures); the last one is the lobby itself, for the way back. */
export const picOf = (id) => (id === 'lobby' ? 8 : id === 'city' ? 0 : 1 + SMALL.findIndex((p) => p.id === id));
/** First thing you see: the tree with the big portal, the small ones left and right. */
export const START = [0, 0, 40, 0, 4.2, 0];
/** Stand d metres in front of a portal, back to it. p = { x, y (floor), z, ry } */
export const inFront = (p, d) => { const s = Math.sin(p.ry), c = Math.cos(p.ry); return [p.x + s * d, p.y, p.z + c * d, p.x + s * (d + 6), p.y + 1.3, p.z + c * (d + 6)]; };
/** Pairs of portals → w.data.teleports. city = { id: { x, y (ground), z, ry, r } } */
export function pair(city) {
  const out = [];
  for (const q of [BIG, ...SMALL]) {
    const c = city[q.id]; if (!c) continue; const l = { x: q.x, y: LOBBY.y, z: q.z, ry: q.ry }, big = q === BIG;
    out.push({ id: 'lobby-' + q.id, name: q.name, pic: picOf(q.id), x: l.x, y: l.y + q.r + 0.12, z: l.z, r: q.r, ry: l.ry, c: q.c, to: inFront(c, 2.3) });
    out.push({ id: q.id + '-lobby', name: 'Lobby', pic: picOf('lobby'), x: c.x, y: c.y + c.r + 0.12, z: c.z, r: c.r, ry: c.ry, c: big ? [1.0, 0.70, 0.28] : q.c, to: inFront(l, big ? 3.4 : 2.8) });
  }
  return out;
}
