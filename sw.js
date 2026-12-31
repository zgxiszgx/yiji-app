const CACHE = 'yiji-v1.13';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './apple-touch-icon.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;
  // 跨源资源（如 OCR 引擎 CDN / 语言包）直接走网络，避免被缓存兜底成 HTML
  try { if (new URL(req.url).origin !== self.location.origin) return; } catch (_) {}
  if (req.mode === 'navigate' || req.url.indexOf('index.html') >= 0) {
    e.respondWith(
      fetch(req).then(function (res) {
        try { const copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); } catch (_) {}
        return res;
      }).catch(function () { return caches.match(req) || caches.match('./index.html'); })
    );
    return;
  }
  e.respondWith(caches.match(req).then(function (hit) {
    if (hit) return hit;
    return fetch(req).then(function (res) {
      try { const copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); } catch (_) {}
      return res;
    }).catch(function () { return caches.match('./index.html'); });
  }));
});
