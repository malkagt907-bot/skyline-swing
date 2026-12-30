// Keeps the game's files on the headset. An address with ?k=... carries a mark made from what is in the file (tools/stamp.mjs): a changed file has a new address, so a kept copy is
// always the right one and is given at once. Everything else is asked for fresh, the kept copy only serves when there is no network.
// NEVER list the whole store (keys()) while files are loading: up to v106 that was done for every single file, and headsets with many old files loaded for ever.
const CACHE = 'swonkey-2', OLD = ['skyline-swing'], PATIENCE = 4000;      // ms
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
const keep = (req, res) => caches.open(CACHE).then((c) => c.put(req, res)).catch(() => {});
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url); if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  // (While somebody works on the game on this very computer its .js files change without a new mark: always fresh there.)
  if (url.searchParams.get('k') && !(/^(localhost|127\.0\.0\.1)$/.test(url.hostname) && url.pathname.endsWith('.js'))) return e.respondWith((async () => {
    const hit = await caches.open(CACHE).then((c) => c.match(req)).catch(() => null); if (hit) return hit;
    const res = await fetch(req); if (res.ok) e.waitUntil(keep(req, res.clone())); return res;
  })());
  // The page itself: when the line gives no answer in time, the copy of this very address (with its ?v=) is shown; the answer is kept for the next time.
  if (req.mode === 'navigate') return e.respondWith((async () => {
    const net = fetch(req, { cache: 'no-cache' }).then((res) => { if (res.ok && res.status === 200) e.waitUntil(keep(req, res.clone())); return res; }), late = new Promise((r) => setTimeout(r, PATIENCE, null)), first = await Promise.race([net.catch(() => null), late]); e.waitUntil(net.catch(() => {}));
    if (first) return first; const hit = await caches.open(CACHE).then((c) => c.match(req)).catch(() => null); return hit || net;
  })());
  e.respondWith((async () => {
    try { const res = await fetch(req, { cache: 'no-cache' }); if (res.ok && res.status === 200) e.waitUntil(keep(req, res.clone())); return res; }      // asks if the file changed, does not download it again when it did not
    catch (err) { const hit = await caches.open(CACHE).then((c) => c.match(req)).catch(() => null); if (hit) return hit; throw err; }
  })());
});
// The page says when the game runs: only then old files are thrown away. now = the addresses that belong to this version.
self.addEventListener('message', (e) => {
  if (!e.data || !e.data.tidy) return; const now = new Set(e.data.tidy), big = e.data.big || {};
  e.waitUntil((async () => {
    for (const n of OLD) await caches.delete(n); const c = await caches.open(CACHE), paths = new Set([...now].map((u) => new URL(u).pathname));
    for (const r of await c.keys()) { const u = new URL(r.url), m = big[u.pathname.split('/').pop()]; if (m ? u.searchParams.get('k') !== m : u.searchParams.get('k') && paths.has(u.pathname) && !now.has(r.url)) await c.delete(r); }
  })().catch(() => {}));
});
