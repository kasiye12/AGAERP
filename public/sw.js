// TNT Construction & Trading ERP - Progressive Web App Service Worker (v2.5)
const CACHE_NAME = 'tnt-erp-pwa-v2.5';
const STATIC_ASSETS = [
  '/',
  '/manifest.json',
  '/api/company/logo'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS).catch((err) => {
        console.warn('[SW] Pre-caching warning:', err);
      });
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Skip caching for auth sessions, API write mutations, and chrome-extensions
  if (
    event.request.method !== 'GET' ||
    url.pathname.startsWith('/api/auth') ||
    url.pathname.startsWith('/_next/webpack-hmr')
  ) {
    return;
  }

  // Network-first strategy with cache fallback for pages and data
  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        // Cache successful responses for static assets and images
        if (
          networkResponse.status === 200 &&
          (url.pathname.startsWith('/_next/static') ||
            url.pathname.startsWith('/icons') ||
            url.pathname === '/api/company/logo')
        ) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      })
      .catch(async () => {
        // Fallback to cache when offline
        const cachedResponse = await caches.match(event.request);
        if (cachedResponse) {
          return cachedResponse;
        }

        // If navigating to an HTML page while offline, return cached root page
        if (event.request.mode === 'navigate') {
          const rootCached = await caches.match('/');
          if (rootCached) {
            return rootCached;
          }
        }

        return new Response(
          '<html><body style="font-family:sans-serif;text-align:center;padding:40px;background:#0f172a;color:#fff;"><h2>TNT ERP • Offline Mode (መስመር ውጭ)</h2><p>You are currently offline. Cached records and documents remain accessible. Reconnect to sync.</p></body></html>',
          {
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
            status: 503
          }
        );
      })
  );
});
