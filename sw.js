// Always-fresh loader: the Quest browser kept old game files (GitHub Pages lets browsers cache them
// for 10 minutes, sometimes longer). This service worker fetches every game file fresh from the
// network first; the cached copy is only used when you're offline.
const CACHE = 'skyline-swing';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // ?h=... in the address: the file's own mark, a changed file gets a new address. So the kept copy is always the right one and big files are downloaded once.
  const url = new URL(req.url), mark = url.searchParams.get('h');
  if (mark) return e.respondWith((async () => {
    const c = await caches.open(CACHE), hit = await c.match(req); if (hit) return hit;
    const res = await fetch(req); if (res.ok) { for (const k of await c.keys()) if (new URL(k.url).pathname === url.pathname) await c.delete(k); await c.put(req, res.clone()); }
    return res;
  })());
  e.respondWith((async () => {
    try {
      const res = await fetch(req, { cache: 'no-store' });
      if (res.ok) { const c = await caches.open(CACHE); c.put(req, res.clone()); }
      return res;
    } catch (err) {
      const hit = await caches.match(req);
      if (hit) return hit;
      throw err;
    }
  })());
});
