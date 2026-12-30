// Unpacks the finished city beside the main program (see ready.js, nearCells.js), so that no picture waits for it.
//   { city: address, near: address } → { city: ... } as soon as it is there, later { near: true } | { cell: key, away } → { cell: key, b, d }
import { openCity, getShape } from './ready.js'; import { drawers, TILE } from '../physics/skin.js';
const open = async (blob) => new Uint8Array(await new Response(blob.stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
const load = async (u) => { for (let k = 0; ; k++) try { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return await r.blob(); } catch (e) { if (k > 3) throw e; await new Promise((q) => setTimeout(q, 700 * (k + 1))); } };
let near = null;
onmessage = async ({ data: q }) => {
  try {
    if (q.city) {
      const c = openCity(await open(await load(q.city))), move = [c.B.buffer, c.G.buffer]; if (c.shade) move.push(c.shade.H.buffer, c.shade.dark.buffer); if (c.lamps) move.push(c.lamps.data.buffer); for (const a of c.lit) move.push(a.buffer); for (const { b } of c.cells) if (b) for (const k of ['pos', 'nor', 'uvs', 'col', 'fx', 'idx']) move.push(b[k].buffer);
      postMessage({ city: c }, move); near = load(q.near); await near; postMessage({ near: true }); return;
    }
    const file = await near, b = getShape({ bytes: await open(file.slice(q.away.at, q.away.at + q.away.n)), at: 0 }, q.away), d = drawers(b, TILE);
    postMessage({ cell: q.cell, b, d: { ...d, P: null, I: null } }, [...['pos', 'nor', 'uvs', 'col', 'fx', 'idx'].map((k) => b[k].buffer), d.from.buffer, d.list.buffer, d.seen.buffer]);
  } catch (e) { postMessage({ error: String(e && e.message || e), cell: q.cell }); }
};
