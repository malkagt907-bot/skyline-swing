// Fetches the monkeys' big data (assets/city/npcs.bin, made by tools/packNpcs.mjs) and unpacks one model after the other, so that the game goes on in between.
// The address carries the file's own mark (npcMark.js): the service worker (sw.js) keeps such a file, so only the first start downloads it.
import { unshuffle, FIELDS } from './npcPack.js'; import { marked } from '../marks.js'; import { inTurn } from '../turns.js';
let whole = null, turn = Promise.resolve();
const get = () => (whole ||= inTurn('people', async () => { for (let k = 0; ; k++) try { const r = await fetch(marked(new URL('../../assets/city/npcs.bin', import.meta.url))); if (!r.ok) throw new Error('npcs.bin ' + r.status); return await r.arrayBuffer(); } catch (e) { if (k > 3) throw e; await new Promise((s) => setTimeout(s, 1000 * 2 ** k)); } }));
const open = async (all, [at, n]) => new Uint8Array(await new Response(new Blob([new Uint8Array(all, at, n)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
/** One model: { pose: Uint16Array, lods: [{ pos, nor, ... }], tex: Blob | null }. The models come one at a time. */
export function unpackNpc(n) {
  const mine = turn.then(async () => {
    const all = await get(), pose = unshuffle(await open(all, n.pose), n.cols * 4, Uint16Array); await new Promise((r) => setTimeout(r, 0));
    const mesh = await open(all, n.mesh); let at = 0;
    const lods = n.lods.map((l) => Object.fromEntries(FIELDS.filter(([k]) => l[k]).map(([k, s, T]) => { const a = unshuffle(mesh.subarray(at, at + l[k]), s, T); at += l[k]; return [k, a]; })));
    return { pose, lods, tex: n.tex ? new Blob([new Uint8Array(all, ...n.tex)], { type: 'image/webp' }) : null };
  }); turn = mine.catch(() => {}).then(() => new Promise((r) => setTimeout(r, 30))); return mine;
}
