/* School HR · Service worker (v4.7 · modo sin conexión, §50)
   - La app abre sin internet: guarda en el celular el HTML, CSS, JS, íconos, fuentes y librerías.
   - Archivos propios: primero la red (para ver siempre la última versión) y, si no hay, la copia guardada.
   - Librerías externas (CDN, fuentes, Firebase): primero la copia guardada (no cambian por versión).
   - No toca Firestore, el asistente (/api) ni nada que no sea GET. */
const CACHE = 'shr-v4.7.0';
const SHELL = ['./', './index.html', './css/tokens.css', './css/app.css', './js/app.js', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];
const LIBS = [
  'https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css',
  'https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css',
  'https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js',
  'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js',
  'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js',
  'https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth-compat.js',
  'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore-compat.js',
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap'
];
const STATIC_HOSTS = ['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com', 'www.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(SHELL);
    // Las librerías se guardan una por una: si alguna falla, la app igual queda instalada
    await Promise.all(LIBS.map(u => fetch(u, { mode: 'cors' }).then(r => r.ok && c.put(u, r)).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

const save = async (req, res) => { if (res && (res.ok || res.type === 'opaque')) { const c = await caches.open(CACHE); await c.put(req, res.clone()); } return res; };

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Archivos propios (no la función del asistente): red primero, copia guardada si no hay conexión
  if (url.origin === location.origin) {
    if (url.pathname.startsWith('/api/')) return;
    e.respondWith((async () => {
      try {
        const res = await Promise.race([fetch(req), new Promise((_, ko) => setTimeout(() => ko(new Error('lento')), 4000))]);
        return await save(req, res);
      } catch (_) {
        const hit = await caches.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' && await caches.match('./index.html'));
        return hit || new Response('Sin conexión', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      }
    })());
    return;
  }

  // Librerías y fuentes: copia guardada primero; si no está, se descarga y se guarda
  if (STATIC_HOSTS.includes(url.hostname)) {
    e.respondWith((async () => {
      const hit = await caches.match(req);
      if (hit) return hit;
      try { return await save(req, await fetch(req)); }
      catch (_) { return new Response('', { status: 504 }); }
    })());
  }
});
