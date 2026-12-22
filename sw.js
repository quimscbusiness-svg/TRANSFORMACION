// Transformación · service worker v2. Al publicar código nuevo, sube VERSION (los datos de data/ no lo necesitan).
const VERSION = '2.1.0';
const STATIC = `tf-static-${VERSION}`;
const DATA = 'tf-data';
const PRECACHE = [
  './', './index.html', './css/app.css', './js/app.js', './js/widgets.js', './manifest.webmanifest', './data/semana.json',
  './icon.svg', './mark.svg', './icon-180.png', './icon-192.png', './icon-512.png', './icon-maskable-512.png',
  './icon-monochrome-512.png', './favicon-32.png',
  './fonts/barlow-condensed-600.woff2', './fonts/barlow-condensed-700.woff2', './fonts/barlow-condensed-800.woff2'
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    await (await caches.open(STATIC)).addAll(PRECACHE);
    // Viniendo de la v1 (caché «transformacion-vN»), que no sabe mostrar el aviso de actualización: activar ya.
    if ((await caches.keys()).some(k => k.startsWith('transformacion-'))) await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== STATIC && k !== DATA) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });

// Datos de la semana: red primero (2,5 s como máximo, lo tapa la pantalla de carga) y, si no, la última copia.
async function networkFirst(req) {
  const cache = await caches.open(DATA);
  try {
    const res = await Promise.race([fetch(req, { cache: 'no-store' }), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 2500))]);
    if (res.ok) await cache.put(req, res.clone());
    return res;
  } catch {
    return (await cache.match(req, { ignoreSearch: true })) || (await caches.match(req, { ignoreSearch: true })) || Response.error();
  }
}

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.includes('/data/')) { e.respondWith(networkFirst(req)); return; }
  if (req.mode === 'navigate') { e.respondWith(caches.match('./index.html').then(r => r || fetch(req))); return; }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(STATIC).then(c => c.put(req, copy)); }
    return res;
  })));
});
