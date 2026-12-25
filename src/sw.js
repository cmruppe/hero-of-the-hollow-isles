// Offline copy of the game. The whole game is the one page (index.html): every picture, sound and
// tune is made on the device by code inside it, so keeping that page is enough to play with the
// server off. Network first, so a reachable server always gives the newest build (and refreshes the
// copy); if it can't be reached within a few seconds, the saved copy is used.
// Browsers run service workers only over HTTPS or on localhost; on plain http this file is unused.
const CACHE = 'hollow-isles';
const PAGE = './index.html';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.add(new Request(PAGE, { cache: 'reload' }))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()); });

const withTimeout = (p, ms) => new Promise((ok, fail) => { const t = setTimeout(() => fail(new Error('timeout')), ms); p.then(v => { clearTimeout(t); ok(v); }, err => { clearTimeout(t); fail(err); }); });

self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  const isPage = req.mode === 'navigate' || /\/(index\.html)?$/.test(url.pathname);
  if (!isPage) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await withTimeout(fetch(req, { cache: 'no-store' }), 4000);
      if (res && res.ok) { cache.put(PAGE, res.clone()); return res; }
      throw new Error('bad response');
    } catch (err) {
      const hit = await cache.match(PAGE);
      if (hit) return hit;
      throw err;
    }
  })());
});
