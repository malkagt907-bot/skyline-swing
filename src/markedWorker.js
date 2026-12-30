// Starts a helper program (module worker) from the files that are kept on the headset (v109). A worker does not know the page's list of marked addresses (import map in index.html), so it asked the
// network for each of its files at every start and waited behind every big download. Here its files are read by their marked addresses and joined with blob addresses.
const IMPORT = /(\bfrom\s*|\bimport\s*)'(\.[^']+\.js)'/g;
/** Text of a file and of everything it imports → one address to start. read(url) → text, wrap(text) → address. PURE apart from those two. */
export async function joined(url, read, wrap, known = new Map()) {
  if (known.has(url)) return known.get(url);
  const p = (async () => { const text = await read(url), subs = new Map(); for (const [, , s] of text.matchAll(IMPORT)) subs.set(s, null); await Promise.all([...subs.keys()].map(async (s) => subs.set(s, await joined(new URL(s, url).href, read, wrap, known)))); return wrap(text.replace(IMPORT, (_, a, s) => `${a}'${subs.get(s)}'`)); })();
  known.set(url, p); return p;
}
let marks = null; const known = new Map();
const marksOf = () => { if (!marks) { marks = new Map(); try { for (const [k, v] of Object.entries(JSON.parse(document.querySelector('script[type=importmap]').textContent).imports)) if (k.endsWith('.js')) marks.set(new URL(k, document.baseURI).href, new URL(v, document.baseURI).href); } catch { /* no list: plain addresses */ } } return marks; };
const read = async (u) => { const r = await fetch(marksOf().get(u) || u); if (!r.ok) throw new Error(u + ' ' + r.status); return r.text(); };
/** url = address of the worker's file without a mark. */
export async function markedWorker(url) {
  const plain = String(url).split('?')[0]; try { return new Worker(await joined(plain, read, (t) => URL.createObjectURL(new Blob([t], { type: 'text/javascript' })), known), { type: 'module' }); } catch (e) { console.warn('worker: ' + e.message); return new Worker(plain, { type: 'module' }); }
}
