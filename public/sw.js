const cacheName = 'currency-week-v4';
const appShell = [
  '/',
  '/about',
  '/index.html',
  '/about.html',
  '/styles.css',
  '/fonts/golos-text.ttf',
  '/main.js',
  '/manifest.json',
  '/icons/currency-192.svg',
  '/icons/currency-512.svg',
  '/api/rates/USD',
  '/api/rates/EUR',
  '/api/rates/CNY'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(appShell)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key.startsWith('currency-week-') && key !== cacheName)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

async function fetchWithOfflineFallback(request) {
  let response;
  try {
    response = await fetch(request, { cache: 'no-store' });
  } catch {
    const cached = await caches.match(request, { cacheName });
    if (cached) return cached;

    if (request.mode === 'navigate') {
      const home = await caches.match('/', { cacheName });
      if (home) return home;
    }
    return Response.error();
  }

  if (response.ok) {
    try {
      const cache = await caches.open(cacheName);
      await cache.put(request, response.clone());
    } catch (error) {
      console.warn('Could not save the offline response:', error);
    }
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== 'GET' || url.origin !== self.location.origin) {
    return;
  }

  event.respondWith(fetchWithOfflineFallback(request));
});
