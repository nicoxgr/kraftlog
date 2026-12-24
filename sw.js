// Service worker: precache the whole app so it runs offline in the gym.
// Name and list are written by tools/build.mjs. Bump js/version.js with every release.

const CACHE = 'kraftlog-1.0.0';
const ASSETS = [];

self.addEventListener('install', (e) => {
  // cache: 'reload' bypasses the HTTP cache. GitHub Pages lets browsers keep files for 10 minutes, which would put stale files into a new cache.
  e.waitUntil((async () => {
    const c = await caches.open(CACHE), list = [...ASSETS];
    await Promise.all(Array.from({ length: 8 }, async () => { for (let url; (url = list.shift());) { const res = await fetch(new Request(url, { cache: 'reload' })); if (!res.ok) throw new Error(`${url}: ${res.status}`); await c.put(url, res); } }));
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('kraftlog-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('message', (e) => { if (e.data === 'skipWaiting') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((res) => { if (res.ok) c.put(req, res.clone()); return res; }))));
});
