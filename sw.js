// ==========================================================================
// LIFE OS 4.0 — SERVICE WORKER (OFFLINE-FIRST PARA VIAGENS)
// ==========================================================================

const APP_CACHE = 'lifeos-v4-app-1';
const CDN_CACHE = 'lifeos-v4-cdn-1';

const LOCAL_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/app.css',
  './js/store.js',
  './js/ui.js',
  './js/sync.js',
  './js/main.js',
  './js/views/overview.js',
  './js/views/income.js',
  './js/views/recurring.js',
  './js/views/cards.js',
  './js/views/cofrinhos.js',
  './js/views/travel.js',
  './js/views/tasks.js',
  './js/views/settings.js',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

const EXTERNAL_ASSETS = [
  'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap',
  'https://unpkg.com/lucide@latest',
  'https://cdn.jsdelivr.net/npm/chart.js'
];

const EXTERNAL_HOSTS = [
  'fonts.googleapis.com',
  'fonts.gstatic.com',
  'unpkg.com',
  'cdn.jsdelivr.net'
];

function isCacheable(res) {
  return res && (res.ok || res.type === 'opaque');
}

function isAllowedExternal(url) {
  return EXTERNAL_HOSTS.some((h) => url.hostname === h || url.hostname.endsWith('.' + h));
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    Promise.all([
      caches.open(APP_CACHE).then((cache) => cache.addAll(LOCAL_ASSETS)),
      caches.open(CDN_CACHE).then((cache) =>
        Promise.allSettled(
          EXTERNAL_ASSETS.map((u) =>
            fetch(new Request(u, { mode: 'no-cors' })).then((res) => {
              if (isCacheable(res)) return cache.put(u, res);
            })
          )
        )
      )
    ]).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  const valid = new Set([APP_CACHE, CDN_CACHE]);
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !valid.has(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.hostname === 'api.github.com') return;

  if (url.origin !== self.location.origin) {
    if (!isAllowedExternal(url)) return;
    event.respondWith(
      caches.open(CDN_CACHE).then((cache) =>
        cache.match(req, { ignoreVary: true }).then((cached) => {
          const net = fetch(req).then((res) => {
            if (isCacheable(res)) cache.put(req, res.clone());
            return res;
          }).catch(() => cached);
          return cached || net;
        })
      )
    );
    return;
  }

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(APP_CACHE).then((cache) => cache.put(req, clone));
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then((cached) => {
          if (cached) return cached;
          if (req.mode === 'navigate') return caches.match('./index.html');
        })
      )
  );
});
