// Unpacks the finished city beside the main program (see ready.js, nearCells.js), so that no picture waits for it.
//   { city: address } → { part } while it comes (bytes), then { city: ... } | { file: 'mid' | 'near', url } → { file } when it is here | { cell: number, away, layer } → { cell, b, d }
import { openCity, getShape } from './ready.js'; import { drawers, TILE } from '../physics/skin.js'; import { paintLamps } from './lamps.js';
const open = async (blob) => new Uint8Array(await new Response(blob.stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
/** Reads a file piece by piece, tells how far it is, tries again when the line breaks: nothing for 25 s = broken. */
const load = async (u, tell = () => {}) => {
  for (let k = 0; ; k++) try {
    const stop = new AbortController(); let t = setTimeout(() => stop.abort(), 25000); const r = await fetch(u, { signal: stop.signal }); if (!r.ok) throw new Error(u + ' ' + r.status); const all = [], from = r.body.getReader(); let n = 0;
    for (;;) { const { done, value } = await from.read(); clearTimeout(t); if (done) break; t = setTimeout(() => stop.abort(), 25000); all.push(value); n += value.length; tell(n); } return new Blob(all);
  } catch (e) { if (k > 5 || / 404$/.test(e.message)) throw e; await new Promise((q) => setTimeout(q, 700 * (k + 1))); }
};
const files = {}, LISTS = ['pos', 'nor', 'uvs', 'col', 'fx', 'idx'];
onmessage = async ({ data: q }) => {
  try {
    if (q.city) {
      let last = 0; const c = openCity(await open(await load(q.city, (n) => { const t = performance.now(); if (t - last > 250) { last = t; postMessage({ part: n }); } }))), move = [c.B.buffer, c.G.buffer]; postMessage({ part: -1 });
      c.lamps = c.head.glow ? paintLamps(c.head.glow, q.area) : null; if (c.lamps) move.push(c.lamps.data.buffer); if (c.shade) move.push(c.shade.H.buffer, c.shade.dark.buffer); if (c.spots) move.push(c.spots.n.buffer, c.spots.p.buffer); for (const a of c.lit) move.push(a.buffer);
      for (const { b } of c.cells) if (b) for (const k of LISTS) move.push(b[k].buffer); postMessage({ city: c }, move); return;
    }
    if (q.file) { files[q.file] = await load(q.url); postMessage({ file: q.file }); return; }
    const b = getShape({ bytes: await open(files[q.layer].slice(q.away.at, q.away.at + q.away.n)), at: 0 }, q.away), d = drawers(b, TILE);
    postMessage({ cell: q.cell, b, d: { ...d, P: null, I: null } }, [...LISTS.map((k) => b[k].buffer), d.from.buffer, d.list.buffer, d.seen.buffer]);
  } catch (e) { postMessage({ error: String(e && e.message || e), cell: q.cell, file: q.file }); }
};
