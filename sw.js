
const CACHE_NAME = 'money-v15-2';

const APP_FILES = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png'
];

// INSTALL: Siapkan cache aplikasi.
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);

    for (const file of APP_FILES) {
      try {
        const url = new URL(file, self.registration.scope);
        const response = await fetch(url, {
          cache: 'reload'
        });

        if (response.ok) {
          await cache.put(url.href, response.clone());
        }
      } catch (error) {
        // Lanjutkan jika file opsional tidak tersedia.
      }
    }

    await self.skipWaiting();
  })());
});

// ACTIVATE: Hapus cache Money Manager versi lama saja.
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();

    await Promise.all(
      keys
        .filter(key =>
          (key === 'money-v15' ||
           key.startsWith('money-v15-')) &&
          key !== CACHE_NAME
        )
        .map(key => caches.delete(key))
    );

    await self.clients.claim();
  })());
});

// FETCH: Network First untuk halaman, Cache First untuk aset.
self.addEventListener('fetch', event => {
  const request = event.request;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Jangan mengganggu permintaan ke domain lain.
  if (url.origin !== self.location.origin) return;

  // HALAMAN: Network First.
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const indexUrl = new URL(
        'index.html',
        self.registration.scope
      ).href;

      try {
        const response = await fetch(request);

        if (response.ok) {
          await cache.put(indexUrl, response.clone());
        }

        return response;
      } catch (error) {
        return (
          await cache.match(indexUrl)
        ) || Response.error();
      }
    })());

    return;
  }

  // ASET: Cache First.
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);

    const cached = await cache.match(request, {
      ignoreSearch: true
    });

    if (cached) return cached;

    const response = await fetch(request);

    if (response.ok) {
      await cache.put(request, response.clone());
    }

    return response;
  })());
});
