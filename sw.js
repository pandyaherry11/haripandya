const CACHE = 'hp-apps-v2';
const ASSETS = ['./', './index.html', './apps.html', './manifest.json', './launcher.css', './launcher.js', './script.js', './style.css', './styles.css'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const url = e.request.url;
  const fresh = url.includes('apps-data.js') || url.endsWith('.html') || url.endsWith('/');
  if (fresh) {
    e.respondWith(fetch(e.request).then(r => {
      const copy = r.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return r;
    }).catch(() => caches.match(e.request)));
  } else {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
  }
});
