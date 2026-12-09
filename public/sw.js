const CACHE_NAME = 'anti-hustle-lab-v4';
const BASE = '/anti-hustle-experiments/';
const CORE_URLS = [
  BASE,
  `${BASE}index.html`,
  `${BASE}experiments.html`,
  `${BASE}experiment.html`,
  `${BASE}journal.html`,
  `${BASE}stamps.html`,
  `${BASE}report.html`,
  `${BASE}studio.html`,
  `${BASE}new.html`,
  `${BASE}poster.html`,
  `${BASE}data.html`,
  `${BASE}favicon.svg`,
  `${BASE}manifest.webmanifest`,
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_URLS).catch(() => undefined)),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
    ),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone)).catch(() => undefined);
        }
        return response;
      })
      .catch(() => caches.match(request).then((cached) => cached || caches.match(`${BASE}index.html`))),
  );
});
