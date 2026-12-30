// The big city's real shapes for your hands (PURE): everything that is drawn as houses, streets, trees, things and the lobby. See src/physics/skin.js.
import { createSkin } from '../physics/skin.js';
import { LOBBY } from './lobby/plan.js';
export const SUNK = 0.12;      // m: the net under the drawn ground lies this much lower (slopes are drawn smooth, their boxes are steps)

export function citySkin(city) {
  const lists = [], models = new Map(), placed = [];
  for (const c of city.cells.values()) if (c.b && c.layer !== 'far' && c.b.idx.length) lists.push({ b: c.b });
  for (const b of city.data.lobbySurfaces || []) if (b.idx.length) lists.push({ b, dy: LOBBY.y });
  for (const [name, p] of city.prefabs) { const L = ['base', 'near'].map((l) => p[l]).filter((b) => b && b.idx.length); if (L.length) models.set(name, L); }
  for (const c of city.items.values()) placed.push(...c.list);
  return createSkin({ lists, models, placed });
}
/** Which box still counts for a hand, and how: b = as it is, another box = that one, null = not at all, undefined = as a net a little smaller (skin.js decides). first = where the ground boxes begin. */
export function behind(first, fixed) {
  return (i, b) => {
    if (i < fixed) return b.tag === 'lobby_air' || b.tag === 'water' ? b : undefined; if (i < first) return b;      // what you cannot see but must not leave; what drives
    if (b.tag === 'water') return b; return b.net || (b.net = { min: b.min, max: { x: b.max.x, y: b.max.y - SUNK, z: b.max.z }, tag: b.tag });
  };
}
