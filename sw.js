/* Service worker de La Visual MK · Prospectos
   - Guarda el "cascarón" de la app (HTML, íconos, librería de Supabase) para abrir rápido y sin conexión.
   - NUNCA cachea datos: las llamadas a Supabase (datos y login) siempre van directo a la red.
   - Sube VERSION cada vez que cambies index.html para forzar la actualización. */
const VERSION = 'v28';
const CACHE = 'lavisual-prospectos-' + VERSION;
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];
const CDN = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js';

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(async c => {
      await c.addAll(SHELL);
      try { await c.add(CDN); } catch (_) {}
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('lavisual-prospectos-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Datos y autenticación: siempre red, sin cache.
  if (url.hostname.endsWith('.supabase.co')) return;

  // Navegación: red primero (para tener siempre la última versión); si no hay red, el HTML guardado.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put('./index.html', copy));
        return res;
      }).catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Estáticos propios y la librería de Supabase: cache primero.
  if (url.origin === location.origin || req.url === CDN) {
    e.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      }))
    );
  }
});
