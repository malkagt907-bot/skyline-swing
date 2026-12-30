// The shop that changes with every update (NEW DROP, straight ahead when you come into the mall). PURE.
// For the next update of the game: raise UPDATE by one. That is all: the shop and the stage round the tree then show other cosmetics.
//   Want certain things in one update? Write their names into PICKED, for example 2: ['crown', 'jetpack']. The rest of the places is filled up by itself.
import { WARES } from './wares.js';
export const UPDATE = 1, PLACES_IN_DROP = 14;
export const PICKED = { 1: ['angel_wings', 'viking_helmet', 'star_glasses', 'butterfly_wings', 'ice_cream', 'fox_tail', 'flower_lei'] };
/** All cosmetics in a mixed, but always the same order: kinds follow each other, so every update gets some of everything. */
const mixed = () => { const by = {}; for (const w of WARES) (by[w.place] = by[w.place] || []).push(w.name); return Object.values(by).flatMap((l) => l.map((n, i) => [(i + 0.5) / l.length, n])).sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : 1)).map((q) => q[1]); };
/** What stands in the shop in update n. Nothing that was there in the last three updates comes back by itself. */
export function dropOf(n, count = PLACES_IN_DROP) {
  const all = mixed(), before = []; let out = [];
  for (let u = 1; u <= n; u++) { out = [...new Set(PICKED[u] || [])].filter((q) => all.includes(q)).slice(0, count); for (let i = 0; out.length < count && i < all.length; i++) { const q = all[((u - 1) * count + i) % all.length]; if (!out.includes(q) && !before.slice(-3 * count).includes(q)) out.push(q); } before.push(...out); }
  return out;
}
