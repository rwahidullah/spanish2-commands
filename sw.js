/* Offline support: everything is cached on the first visit, arcade included. */
const CACHE = 'mandatos-v5';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'icons/icon.svg',
  'css/guide.css', 'css/arcade.css',
  'js/guide.js', 'js/practice.js', 'js/maraca.js',
  'js/arcade/core.js', 'js/arcade/sprites.js', 'js/arcade/hub.js', 'js/arcade/intro.js', 'js/arcade/touch.js', 'js/arcade/johns-world.js', 'js/arcade/johns.js', 'js/arcade/kick.js', 'js/arcade/hoops.js', 'js/arcade/ride.js',
  'fonts/fraunces.woff2', 'fonts/fraunces-italic.woff2', 'fonts/inter.woff2', 'fonts/press-start-2p.woff2', 'fonts/vt323.woff2'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(hit => {
      // serve from cache, refresh it in the background
      const net = fetch(req).then(res => {
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      }).catch(() => null);
      if (hit) { e.waitUntil(net); return hit; }
      return net.then(res => res || (req.mode === 'navigate' ? caches.match('index.html') : Response.error()));
    })
  );
});
