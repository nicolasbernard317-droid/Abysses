/**
 * sw - v3.1 - 01/01/2027
 * Garde la bibliothèque sur l'appareil. La version en ligne passe toujours d'abord, la copie sert sans réseau.
 */
var VERSION = 'bibliotheque-v3.1';
var FICHIERS = ['./', 'index.html', 'manette.js', 'robot.js', 'synchro.js', 'mesures.html', 'partage.js', 'qrcode-2.0.4.js', 'manifest.webmanifest', 'icone-192.png', 'icone-512.png', 'baloo-800.woff2', 'nunito-800.woff2', 'v-abysses.jpg', 'v-belote.jpg', 'v-bulles.jpg', 'v-deux-rives.jpg', 'v-mosaique.jpg', 'v-orbite-zero.jpg', 'v-sudoku.jpg', 'v-super-pain-d-epices.jpg'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FICHIERS); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (noms) {
    return Promise.all(noms.filter(function (n) { return n.indexOf('bibliotheque-') === 0 && n !== VERSION; }).map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || e.request.url.indexOf(self.registration.scope) !== 0) return;
  e.respondWith(fetch(e.request).then(function (r) {
    if (r.ok) {
      var copie = r.clone();
      e.waitUntil(caches.open(VERSION).then(function (c) { return c.put(e.request, copie); }));
    }
    return r;
  }).catch(function () {
    return caches.open(VERSION).then(function (c) { return c.match(e.request, { ignoreSearch: true }); }).then(function (r) { return r || Response.error(); });
  }));
});
