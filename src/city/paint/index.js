// Joins the city's own tiles to the shared texture set. Must be loaded before anything is built (world.js does it).
// A tile is painted like in island/textures.js: paint(P, r) draws colour + height + tint mask on the 512 x 512 pad P, bake() lights it.
import { TILE, TILE_NAMES } from '../../island/tiles.js';
import { TILES as towers } from './towers.js'; import { TILES as ground } from './ground.js'; import { TILES as walls } from './walls.js'; import { TILES as leaves } from './leaves.js'; import { TILES as cars } from './cars.js'; import { TILES as lobby } from './lobby.js';
export const PAINTERS = {};
for (const set of [towers, ground, walls, leaves, cars, lobby]) for (const [name, { m, paint }] of Object.entries(set)) {
  if (!TILE[name]) { TILE[name] = { i: TILE_NAMES.length, m, about: 'city' }; TILE_NAMES.push(name); } else if (m) TILE[name].m = m; PAINTERS[name] = paint;
}
