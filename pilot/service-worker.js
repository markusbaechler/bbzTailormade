// bbz TM-App Pilot – Service Worker
// Gilt nur für /bbzTailormade/pilot/. Lädt immer frisch vom Server; ohne Netz erscheint die zuletzt geladene Startseite.
// Fasst die Zwischenspeicher der bestehenden App nicht an.

const CACHE = 'bbz-tm-pilot-v1';
const OFFLINE_URL = '/bbzTailormade/pilot/';

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.add(OFFLINE_URL)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k.startsWith('bbz-tm-pilot-') && k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  if (event.request.mode !== 'navigate') return;
  event.respondWith(
    fetch(event.request)
      .then(res => {
        if (res.ok) { const kopie = res.clone(); caches.open(CACHE).then(c => c.put(OFFLINE_URL, kopie)).catch(() => {}); }
        return res;
      })
      .catch(() => caches.match(OFFLINE_URL).then(r => r || Response.error()))
  );
});
