// The big city's real shapes for your hands (PURE): everything that is drawn as houses, streets, trees, things and the lobby. See src/physics/skin.js.
import { createSkin } from '../physics/skin.js';
import { TILE_NAMES } from '../island/tiles.js';
import { LOBBY } from './lobby/plan.js';
export const SUNK = 0.12;      // m: the net under the drawn ground lies this much lower (slopes are drawn smooth, their boxes are steps)

export function citySkin(city) {
  const lists = [], models = new Map(), placed = [];
  for (const c of city.cells.values()) if (c.b && c.layer !== 'far' && c.b.idx.length) lists.push({ b: c.b });
  for (const b of city.data.lobbySurfaces || []) if (b.idx.length) lists.push({ b, dy: LOBBY.y });
  for (const [name, p] of city.prefabs) { const L = ['base', 'near'].map((l) => p[l]).filter((b) => b && b.idx.length); if (L.length) models.set(name, L); }
  for (const c of city.items.values()) placed.push(...c.list);
  return createSkin({ lists, models, placed, soft: new Set(['leaf', 'leaf_big', 'palm', 'blossom'].map((n) => TILE_NAMES.indexOf(n))) });
}
/** Which box still counts for a hand, and how: b = as it is, another box = that one, null = not at all, undefined = as a net a little smaller (skin.js decides). first = where the ground boxes begin. */
export function behind(first, fixed) {
  return (i, b) => {
    if (i < fixed) return b.tag === 'lobby_air' || b.tag === 'water' ? b : b.tag === 'lobby_shape' || b.tag === 'lobby_web' || b.tag === 'lobby_leaf' ? null : undefined; if (i < first) return b;      // what you cannot see but must not leave; what drives
    if (b.tag === 'water') return b; return b.net || (b.net = { min: b.min, max: { x: b.max.x, y: b.max.y - SUNK, z: b.max.z }, tag: b.tag });
  };
}
/** v111 trueBody: how a box counts for your body and head (skin.js bodyOverlap): 0 = as it is (houses, ground, what drives, the edge of the lobby), 1 = only what is drawn inside it (placed models; lobby_web and lobby_shape = rough boxes round a dome or a hat, webs hold at the first and fly through the second), 2 = the drawn surface with a smaller box behind it (the lobby), 3 = not at all (lobby_leaf: only webs hold there, you brush through leaves). */
export function solidAs(fixed, models) {
  return (i, b) => (i >= fixed || b.tag === 'lobby_air' || b.tag === 'water' ? 0 : b.tag === 'lobby' ? 2 : b.tag === 'lobby_leaf' ? 3 : b.tag === 'lobby_shape' || b.tag === 'lobby_web' || models.has(b.tag) ? 1 : 0);
}
