// Two slow searches are done once and kept in baked.js: where the monkeys can stand, and which surfaces must be lifted so they do not flicker.
// tools/bakeCity.mjs writes baked.js. When the city was changed since, the stored answer does not fit (other checksum) and the search runs again: slower, same city.
/** 1.7 MB: a headset that gets the finished city (ready.js) never loads them; when it builds the city itself: await loadBaked() first. In Node they are always there. */
let BAKED = null; export const loadBaked = async () => { BAKED ||= (await import('./baked.js')).BAKED; return BAKED; };
if (typeof document === 'undefined' && typeof process !== 'undefined') await loadBaked();
import { unflicker as search } from '../island/unflicker.js';
import { LOTS } from './layout.js';
const LIFT = 0.025;
/** Checksum of everything built so far: corner positions of the drawn city and all solid boxes. */
export function checksum(w, extra = '') {
  let h = 17; const add = (v) => { h = (Math.imul(h, 31) + Math.round(v * 50)) | 0; };
  for (const [k, c] of w.cells) { add(k.length); add(c.b.pos.length); add(c.b.idx.length); for (let i = 0; i < c.b.pos.length; i += 7) add(c.b.pos[i]); } for (const b of w.boxes) { if (b.max.y < -100) continue;      /* the lobby far below: no monkeys there */ add(b.min.x); add(b.max.y); add(b.max.z); } for (let i = 0; i < extra.length; i++) add(extra.charCodeAt(i)); return h + ':' + LOTS.length;
}
/** Free places of the monkeys: { list, at } from the store, or { found } to be filled by the search. */
export function places(w, lists) {
  if (w.data.stored) { const { n, p } = w.data.stored.spots, list = []; let i = 0; for (const c of n) { const m = new Map(); for (let k = 0; k < c; k++, i += 3) m.set(p[i] + ',' + p[i + 1], { x: p[i] * 0.5, y: p[i + 2] / 500, z: p[i + 1] * 0.5 }); list.push(m); } return { list, at: 0 }; }      // the finished city (ready.js) was made together with the store
  const sum = checksum(w, JSON.stringify(lists)); w.data.spotSum = sum; if (!BAKED || BAKED.spotSum !== sum) return (w.data.spots = { found: [] });
  return spots();
}
function spots() {
  const V = BAKED.spots, list = []; let i = 0; while (i < V.length) { const n = V[i++], m = new Map(); for (let k = 0; k < n; k++, i += 3) m.set(V[i] + ',' + V[i + 1], { x: V[i] * 0.5, y: V[i + 2] / 500, z: V[i + 1] * 0.5 }); list.push(m); } return { list, at: 0 };
}
export function unflicker(w) {
  const sum = checksum(w); w.data.liftSum = sum;
  if (BAKED && BAKED.liftSum === sum) { const V = BAKED.lifts, cells = [...w.cells.values()]; let i = 0; while (i < V.length) { const X = cells[V[i]].b.pos, n = V[i + 1]; i += 2; for (let k = 0, v = 0; k < n; k++, i += 4) { v += V[i]; for (let q = 0; q < 3; q++) X[v * 3 + q] += (V[i + 1 + q] / 1000) * LIFT; } } return; }
  if (w.data.bake) w.data.unflickerLog = new Map(); search(w);
}
/** What tools/bakeCity.mjs stores. */
export function pack(w) {
  const spots = []; for (const m of w.data.spots.found) { spots.push(m.size); for (const [k, p] of m) { const [a, b] = k.split(',').map(Number); spots.push(a, b, Math.round(p.y * 500)); } }
  const lifts = [], cells = [...w.cells.values()]; for (const [c, m] of w.data.unflickerLog) { lifts.push(cells.indexOf(c), m.size); let v = 0; for (const [i, g] of [...m].sort((a, b) => a[0] - b[0])) { lifts.push(i - v, ...g.map((x) => Math.round(x * 1000))); v = i; } }
  return { spotSum: w.data.spotSum, liftSum: w.data.liftSum, spots, lifts };
}
