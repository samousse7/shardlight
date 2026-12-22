// Offline support: network first (so updates show up), cache as fallback.
const CACHE = 'shardlight-v15';
const CORE = ['./', 'index.html', 'manifest.json', 'icon-512.png', 'apple-touch-icon.png',
  'js/engine.js', 'js/audio.js', 'js/art.js', 'js/sprites.js', 'js/data.js', 'js/state.js', 'js/maps.js', 'js/tiles.js', 'js/explore.js', 'js/menu.js', 'js/battle.js', 'js/cards.js', 'js/main.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request).then(m => m || Response.error())));
});
