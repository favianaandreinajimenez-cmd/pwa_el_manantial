const CACHE_NAME = 'pwa-el-manantial-v12';

// Rutas relativas a la carpeta public. Mantén aquí solo archivos que existan.
const APP_FILES = [
  '/',
  '/login.html',
  '/index.html',
  '/ordeno.html',
  '/inventario.html',
  '/salud.html',
  '/reportes.html',
  '/historial.html',
  '/unidad.html',
  '/usuarios.html',
  '/manifest.json',
  '/imagenes/icono_logo.svg',
  '/css/custom.css',
  '/css/input.css',
  '/js/app.js',
  '/js/sync.js',
  '/js/db-sqlite.js',
  '/local-db-fallback.js'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);

    // Si algún archivo no existe, no debe impedir la instalación del worker.
    await Promise.all(APP_FILES.map(async path => {
      try {
        await cache.add(path);
      } catch (error) {
        console.warn(`No se pudo precargar ${path}:`, error);
      }
    }));

    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const cacheNames = await caches.keys();

    await Promise.all(cacheNames.map(name => {
      if (name.startsWith('pwa-el-manantial-') && name !== CACHE_NAME) {
        return caches.delete(name);
      }
    }));

    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);

  // Cache API y Service Workers requieren HTTP/HTTPS; ignora file:// y otras URL.
  if (
    request.method !== 'GET' ||
    !['http:', 'https:'].includes(url.protocol) ||
    url.pathname.includes('/api/')
  ) {
    return;
  }

  event.respondWith((async () => {
    const cachedResponse = await caches.match(request);
    if (cachedResponse) return cachedResponse;

    try {
      const networkResponse = await fetch(request);

      if (networkResponse.ok && (networkResponse.type === 'basic' || networkResponse.type === 'cors')) {
        const responseToCache = networkResponse.clone();

        // No dejes que un fallo al guardar el caché rompa la respuesta al usuario.
        event.waitUntil(
          caches.open(CACHE_NAME)
            .then(cache => cache.put(request, responseToCache))
            .catch(error => console.warn('No se pudo guardar en caché:', error))
        );
      }

      return networkResponse;
    } catch (error) {
      if (request.headers.get('accept')?.includes('text/html')) {
        const offlinePage = await caches.match('./login.html');
        if (offlinePage) return offlinePage;
      }

      return new Response('Sin conexión', {
        status: 503,
        statusText: 'Sin conexión'
      });
    }
  })());
});
