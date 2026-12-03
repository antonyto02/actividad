// Guarda el guion offline en el teléfono para que abra aunque se caiga el internet o el servidor.
// Solo toca estos 3 archivos; el resto del sistema (proyector, guiones en vivo) no pasa por aquí.
const CACHE = 'guion-offline';
const ARCHIVOS = ['/offline', '/guion.js', '/js/offline.js'];

self.addEventListener('install', (ev) => {
  ev.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS)));
  self.skipWaiting();
});
self.addEventListener('activate', (ev) => ev.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (ev) => {
  const url = new URL(ev.request.url);
  if (ev.request.method !== 'GET' || url.origin !== location.origin || !ARCHIVOS.includes(url.pathname)) return;
  // Primero la red, para tener siempre lo último; si no hay red en 4 s, lo guardado.
  ev.respondWith((async () => {
    try {
      const resp = await Promise.race([
        fetch(ev.request),
        new Promise((_, no) => setTimeout(() => no(new Error('lento')), 4000)),
      ]);
      if (resp.ok) {
        const copia = resp.clone();
        caches.open(CACHE).then((c) => c.put(url.pathname, copia));
      }
      return resp;
    } catch {
      return (await caches.match(url.pathname)) || Response.error();
    }
  })());
});
