// The lobby (a green valley with a monkey tree house, far below the city), the start roof and the teleports. Parts: lobby/plan.js numbers, big.js meadow, canyon, climbing, portals, outside.js the valley round it, mall.js, play.js playground and trail, bars.js + grab.js holding on, hall.js the tree, things.js tree house and furniture,
// portal.js ring + places in the city, teleport.js the rule for walking through, bake.js light, draw.js meshes, roof.js start roof.
import { Builder } from '../island/kit.js';
import { LOBBY, MALL, SMALL, pair } from './lobby/plan.js';
import { tree, grain } from './lobby/hall.js';
import { course, mapTable, props, SLIDE } from './lobby/things.js';
import { ground, swingArea, climbArea, pond, grove, boards, gates } from './lobby/big.js';
import { outside } from './lobby/outside.js';
import { mall } from './lobby/mall.js';
import { playground, trail } from './lobby/play.js';
import { makeGrabs } from './lobby/bars.js';
import { prefab, citySpots } from './lobby/portal.js';
import { bakeLight } from './lobby/bake.js';
import { startRoof } from './lobby/roof.js';
import { draw } from './lobby/draw.js';
import { makeCloset } from './lobby/closet.js';
import { createGrid, raycast } from '../physics/collision.js';
import { keepLobby } from './materials.js';
export function prefabs(w) { prefab(w); }
/** Is something solid of the mall nearer than t? (you cannot choose through walls; shelf boards do not count) */
function solidBefore(w) { let grid = null; const hit = {}; return (o, d, t) => { if (t <= 0) return false; grid = grid || createGrid(w.boxes.filter((b) => b.tag === 'lobby' && b.max.y - b.min.y > 0.3 && b.min.x > MALL.x - MALL.r - 12), 4); return !!raycast(grid, o, d, t, null, hit); }; }
/** What stands on the ground goes a little into it: the meadow lies 5 cm lower than the paths, and a rounded box has no lower edge (walls seemed to float). */
function sink(b) { for (let i = 0; i < b.vertexCount; i++) if (Math.abs(b.pos[i * 3 + 1]) < 0.025 && b.nor[i * 3 + 1] < 0.6) b.pos[i * 3 + 1] = -0.3; }
export function dress(w) {
  startRoof(w);
  const spots = citySpots(w); for (const [id, p] of Object.entries(spots)) { if (!p) { console.warn('no room for the portal: ' + id); delete spots[id]; continue; } const q = SMALL.find((s) => s.id === id), c = q ? q.c : [1, 0.7, 0.28]; w.put('portal', p.x, p.y, p.z, p.ry, 1, { tint: c.reduce((h, v) => h * 256 + Math.round(v * 254), 0) }); }
  const list = (w.data.teleports = pair(spots)), occ = [], contact = [], lamps = [];
  const S = (x0, y0, z0, x1, y1, z1, shade) => { if (x0 > x1) [x0, x1] = [x1, x0]; if (z0 > z1) [z0, z1] = [z1, z0]; w.solid(x0, y0 + LOBBY.y, z0, x1, y1 + LOBBY.y, z1, 'lobby'); if (shade) occ.push([x0, y0, z0, x1, y1, z1]); if (y0 < 0.3 && y1 > 0.3 && y0 > -0.5 && Math.abs(x0) < LOBBY.rx && Math.abs(x1) < LOBBY.rx && x1 - x0 < 6) contact.push([x0, y0, z0, x1, y1, z1]); };
  // rough boxes (v111): web = webs hold there, your body meets only what is drawn in it; leaf = only for webs; shape = only says that what is drawn in it is solid for your body
  for (const n of ['web', 'leaf', 'shape', 'full']) S[n] = (x0, y0, z0, x1, y1, z1) => w.solid(Math.min(x0, x1), y0 + LOBBY.y, Math.min(z0, z1), Math.max(x0, x1), y1 + LOBBY.y, Math.max(z0, z1), 'lobby_' + n);
  const air = (x0, y0, z0, x1, y1, z1) => w.solid(Math.min(x0, x1), y0 + LOBBY.y, Math.min(z0, z1), Math.max(x0, x1), y1 + LOBBY.y, Math.max(z0, z1), 'lobby_air');
  // one piece per area, so what is behind you is not drawn
  const G = makeGrabs(), stands = [], fit = { slots: [], buttons: [], boards: [] }, parts = [], piece = (name, ...fns) => { const b = grain(new Builder()); for (const f of fns) f(b); if (name !== 'valley' && name !== 'ground') sink(b); parts.push({ name, b }); }; G.slides.push(SLIDE);
  piece('valley', (b) => outside(b, S, air)); piece('ground', (b) => ground(b, S)); piece('tree', (b) => course(b, S, lamps, tree(b, S))); piece('things', (b) => gates(b, S, lamps), (b) => mapTable(b, S), (b) => props(b, S, lamps), (b) => boards(b, S));
  piece('swing', (b) => swingArea(b, S)); piece('climb', (b) => climbArea(b, S)); piece('grove', (b) => grove(b, S)); piece('playground', (b) => playground(b, S, G)); piece('trail', (b) => pond(b, S), (b) => trail(b, S, G)); const goods = grain(new Builder()); piece('mall', (b) => mall(b, goods, S, G, lamps, stands, fit)); parts.push({ name: 'goods', b: goods, near: [MALL.x, 0, MALL.z, 58] });
  parts[0].slices = 6; const lit = w.data.stored?.lit; w.data.lobbyLit = parts.map((p, i) => (p.lit = lit && lit[i] && lit[i].length === p.b.vertexCount * 3 ? lit[i] : bakeLight(p.b, lamps, occ, contact)));
  w.data.lobby = { triangles: Object.fromEntries(parts.map((p) => [p.name, p.b.triangles])), lamps: lamps.length, grabs: G, stands, fit, closet: makeCloset(stands, solidBefore(w), undefined, fit) }; w.data.lobbySurfaces = keepLobby(parts); w.custom(draw(parts, list, w.data.lobby));
}
