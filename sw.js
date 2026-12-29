/* 一度開けば通信なしで動く。保存済みを先に返し、つながっていれば裏で更新して次回の起動から反映する。 */
var CACHE = 'clock-v1';
var FILES = ['./', 'index.html', 'style.css', 'holidays.js', 'app.js', 'icon.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(e.request, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(e.request).then(function (r) { if (r.ok) c.put(e.request, r.clone()); return r; });
      if (hit) { net['catch'](function () {}); return hit; }
      return net;
    });
  }));
});
