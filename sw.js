// Macht das Spiel installierbar und offline spielbar. Online gewinnt immer die neueste Fassung.
const CACHE = 'sungrazer-5';
const FILES = ['./', 'index.html', 'config.js', 'online.js', 'kosmetik.js', 'social.js', 'firebase-spiel.js', 'rubik.woff2', 'righteous.woff2', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith('sungrazer-') && k !== CACHE).map(k => caches.delete(k)))) // fremde Caches derselben Adresse nicht anfassen
  .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || /admin/.test(u.pathname)) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || Response.error()));
});
