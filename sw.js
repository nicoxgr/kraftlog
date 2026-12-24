// Service worker: precache the whole app so it runs offline in the gym.
// Name and list are written by tools/build.mjs. Bump js/version.js with every release.

const CACHE = 'kraftlog-1.0.0';
const ASSETS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/app.css',
  'js/anim/clip.js',
  'js/anim/figure.js',
  'js/anim/gear.js',
  'js/anim/moves/core.js',
  'js/anim/moves/curl.js',
  'js/anim/moves/fly.js',
  'js/anim/moves/hinge.js',
  'js/anim/moves/index.js',
  'js/anim/moves/lib.js',
  'js/anim/moves/press.js',
  'js/anim/moves/pull.js',
  'js/anim/moves/raise.js',
  'js/anim/moves/reha.js',
  'js/anim/moves/row.js',
  'js/anim/moves/squat.js',
  'js/anim/moves/triceps.js',
  'js/anim/moves/whole.js',
  'js/anim/player.js',
  'js/anim/rig.js',
  'js/anim/stage.js',
  'js/app.js',
  'js/calc.js',
  'js/csv.js',
  'js/db.js',
  'js/editor.js',
  'js/format.js',
  'js/live.js',
  'js/nav.js',
  'js/session.js',
  'js/settext.js',
  'js/store.js',
  'js/ui/body.js',
  'js/ui/charts.js',
  'js/ui/custom.js',
  'js/ui/dom.js',
  'js/ui/exdetail.js',
  'js/ui/exlist.js',
  'js/ui/gestures.js',
  'js/ui/icons.js',
  'js/ui/keypad.js',
  'js/ui/parts.js',
  'js/ui/picker.js',
  'js/ui/sheet.js',
  'js/ui/thumb.js',
  'js/ui/tools.js',
  'js/version.js',
  'js/views/edit.js',
  'js/views/learn.js',
  'js/views/library.js',
  'js/views/log.js',
  'js/views/settings.js',
  'js/views/stats.js',
  'js/views/train.js',
  'js/views/workout.js',
  'data/defaults.js',
  'data/exercises.js',
  'data/muscle-map.js',
  'data/plans.js',
  'data/sprites.js',
  'data/texts/core.js',
  'data/texts/curl.js',
  'data/texts/fly.js',
  'data/texts/hinge.js',
  'data/texts/press.js',
  'data/texts/pull.js',
  'data/texts/raise.js',
  'data/texts/reha.js',
  'data/texts/row.js',
  'data/texts/squat.js',
  'data/texts/triceps.js',
  'data/texts/whole.js',
  'data/wissen/aufbau-diaet.js',
  'data/wissen/bewegungsumfang.js',
  'data/wissen/cardio.js',
  'data/wissen/frequenz.js',
  'data/wissen/index.js',
  'data/wissen/intensitaetstechniken.js',
  'data/wissen/pausen.js',
  'data/wissen/prioritaeten.js',
  'data/wissen/progression.js',
  'data/wissen/protein.js',
  'data/wissen/regeneration.js',
  'data/wissen/supplemente.js',
  'data/wissen/tempo-aufwaermen.js',
  'data/wissen/uebungsauswahl.js',
  'data/wissen/versagen.js',
  'data/wissen/volumen.js',
  'data/wissen/wiederholungen.js',
  'vendor/three.core.min.js',
  'vendor/three.module.min.js',
  'img/body.bin',
  'img/muscles.webp',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-mask.png',
  'icons/icon.svg',
];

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
