// Génère sw.js avec la liste complète des fichiers à mettre en cache et une version = empreinte du contenu.
// À relancer après toute modification : node tools/build-sw.mjs
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const INCLUDE_DIRS = ['css', 'js', 'content', 'icons', 'images'];
const ROOT_FILES = ['index.html', 'manifest.webmanifest'];

async function walk(dir) {
  const out = [];
  let entries = []; try { entries = await readdir(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of entries) { const p = join(dir, e.name); if (e.isDirectory()) out.push(...await walk(p)); else out.push(p); }
  return out;
}

const files = [...ROOT_FILES.map(f => join(root, f))];
for (const d of INCLUDE_DIRS) files.push(...await walk(join(root, d)));
const rel = files.map(f => relative(root, f).split('\\').join('/')).sort();
const hash = createHash('sha256');
for (const f of rel) hash.update(f).update(await readFile(join(root, f)));
const version = hash.digest('hex').slice(0, 12);

const sw = `// FICHIER GÉNÉRÉ par tools/build-sw.mjs — ne pas modifier à la main.
// Stratégie : pré-cache complet à l'installation, puis « cache d'abord » (fonctionne sans réseau).
const VERSION = '${version}';
const CACHE = 'coach-conduite-' + VERSION;
const ASSETS = ${JSON.stringify(['./', ...rel.map(f => './' + f)], null, 2)};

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
`;
await writeFile(join(root, 'sw.js'), sw);
console.log(`sw.js généré : ${rel.length} fichiers, version ${version}`);
