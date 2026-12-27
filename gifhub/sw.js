const CACHE_NAME = 'openquiz-srs-pwa-v5-mobile-polish';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(CORE_ASSETS)).catch(() => {})
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Stale-While-Revalidate for same-origin static assets (instant open from cache,
// silent background refresh for the next load). Never caches cross-origin API/Sheet calls.
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let reqUrl;
  try { reqUrl = new URL(req.url); } catch (e) { return; }
  if (reqUrl.origin !== self.location.origin) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(cache =>
      cache.match(req).then(cached => {
        const networkFetch = fetch(req)
          .then(response => {
            if (response && response.status === 200 && response.type === 'basic') {
              cache.put(req, response.clone()).catch(() => {});
            }
            return response;
          })
          .catch(() => cached || (req.mode === 'navigate' ? cache.match('./index.html') : undefined));

        if (cached) {
          event.waitUntil(networkFetch.catch(() => {}));
          return cached;
        }
        return networkFetch;
      })
    )
  );
});
