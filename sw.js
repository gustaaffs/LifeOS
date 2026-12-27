// ==========================================================================
// LIFE OS — SERVICE WORKER (PWA OFFLINE PARA VIAGENS + CACHE DE CDNs)
// ==========================================================================

const APP_CACHE = 'lifeos-app-v5';
const CDN_CACHE = 'lifeos-cdn-v1';

const LOCAL_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './js/state.js',
  './js/sync.js',
  './js/home.js',
  './js/finance.js',
  './js/travel.js',
  './js/tasks.js',
  './js/study.js',
  './js/app.js',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

const EXTERNAL_ASSETS = [
  'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap',
  'https://cdn.tailwindcss.com',
  'https://unpkg.com/lucide@latest',
  'https://cdn.jsdelivr.net/npm/chart.js'
];

const CACHEABLE_EXTERNAL_HOSTS = [
  'fonts.googleapis.com',
  'fonts.gstatic.com',
  'cdn.tailwindcss.com',
  'unpkg.com',
  'cdn.jsdelivr.net'
];

function isCacheableResponse(response) {
  return response && (response.ok || response.type === 'opaque');
}

function isExternalCacheable(url) {
  return CACHEABLE_EXTERNAL_HOSTS.some((host) => url.hostname === host || url.hostname.endsWith('.' + host));
}

// Instalação: pré-cache do app shell (obrigatório) + CDNs (melhor esforço)
self.addEventListener('install', (event) => {
  event.waitUntil(
    Promise.all([
      caches.open(APP_CACHE).then((cache) => cache.addAll(LOCAL_ASSETS)),
      caches.open(CDN_CACHE).then((cache) =>
        Promise.allSettled(
          EXTERNAL_ASSETS.map((assetUrl) =>
            fetch(new Request(assetUrl, { mode: 'no-cors' }))
              .then((res) => {
                if (isCacheableResponse(res)) {
                  return cache.put(assetUrl, res);
                }
              })
          )
        )
      )
    ]).then(() => self.skipWaiting())
  );
});

// Ativação: remove caches antigos
self.addEventListener('activate', (event) => {
  const validCaches = new Set([APP_CACHE, CDN_CACHE]);
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !validCaches.has(key))
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

// Interceptação de requisições
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // GitHub API e requisições de sincronização sempre vão direto para a rede
  if (url.hostname === 'api.github.com') return;

  // CDNs e Google Fonts: stale-while-revalidate (abre rápido e funciona offline)
  if (url.origin !== self.location.origin) {
    if (!isExternalCacheable(url)) return;

    event.respondWith(
      caches.open(CDN_CACHE).then((cache) =>
        cache.match(req, { ignoreVary: true }).then((cached) => {
          const networkPromise = fetch(req)
            .then((networkRes) => {
              if (isCacheableResponse(networkRes)) {
                cache.put(req, networkRes.clone());
              }
              return networkRes;
            })
            .catch(() => cached);

          return cached || networkPromise;
        })
      )
    );
    return;
  }

  // Arquivos locais do Life OS: network-first com fallback para cache offline
  event.respondWith(
    fetch(req)
      .then((networkRes) => {
        if (networkRes && networkRes.status === 200 && networkRes.type === 'basic') {
          const clone = networkRes.clone();
          caches.open(APP_CACHE).then((cache) => cache.put(req, clone));
        }
        return networkRes;
      })
      .catch(() =>
        caches.match(req).then((cached) => {
          if (cached) return cached;
          if (req.mode === 'navigate') {
            return caches.match('./index.html');
          }
        })
      )
  );
});
