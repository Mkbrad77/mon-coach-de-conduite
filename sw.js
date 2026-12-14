// FICHIER GÉNÉRÉ par tools/build-sw.mjs — ne pas modifier à la main.
// Stratégie : pré-cache complet à l'installation, puis « cache d'abord » (fonctionne sans réseau).
const VERSION = '44bd328690f6';
const CACHE = 'coach-conduite-' + VERSION;
const ASSETS = [
  "./",
  "./content/exam.js",
  "./content/program.js",
  "./content/simulations.js",
  "./content/sources.js",
  "./content/themes.js",
  "./content/week1.js",
  "./content/week2.js",
  "./content/week3.js",
  "./content/week4.js",
  "./css/app.css",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./index.html",
  "./js/app.js",
  "./js/engine.js",
  "./js/examui.js",
  "./js/session.js",
  "./js/sims.js",
  "./js/store.js",
  "./js/svg/scenes.js",
  "./js/svg/signs.js",
  "./js/ui.js",
  "./manifest.webmanifest"
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('coach-conduite-') && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => { if (event.data === 'skipWaiting') self.skipWaiting(); });

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // liens externes (sources officielles) : réseau normal
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (req.mode === 'navigate') {
      return (await cache.match('./index.html')) || fetch(req);
    }
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res.ok) cache.put(req, res.clone());
      return res;
    } catch (e) {
      return new Response('Hors ligne : ressource non disponible', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }
  })());
});
