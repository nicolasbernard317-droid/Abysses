/**
 * sw - v1.0 - 01/01/2027
 * Garde le jeu sur l'appareil pour y jouer sans réseau. À chaque nouvelle version du jeu, changer VERSION et la liste.
 */
var VERSION = 'sudoku-v1.0';
var FICHIERS = ['./', 'index.html', 'manifest.webmanifest', 'icone-192.png', 'icone-512.png', 'baloo-800.woff2', 'baloo-600.woff2', 'nunito-800.woff2', 'manette.js', '1_Grille_v1.0.js', '2_Ouvrier_v1.0.js', '3_Son_v1.0.js', '4_Papier_v1.0.js', '5_Ecran_v1.0.js', '6_Jeu_v1.0.js'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) {
    return c.addAll(FICHIERS.map(function (f) { return new Request(f, { cache: 'reload' }); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  // Les autres jeux partagent la même adresse : ne supprimer que les anciennes versions de ce jeu
  e.waitUntil(caches.keys().then(function (noms) {
    return Promise.all(noms.filter(function (n) { return n.indexOf('sudoku-') === 0 && n !== VERSION; }).map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || e.request.url.indexOf(self.registration.scope) !== 0) return;
  // La page elle-même vient d'abord du réseau, pour jouer tout de suite à la dernière version ; sans réponse rapide, la copie sert
  if (e.request.mode === 'navigate') {
    e.respondWith(caches.open(VERSION).then(function (c) {
      return c.match('index.html').then(function (copie) {
        if (!copie) return fetch(e.request);
        return new Promise(function (ok) {
          var attente = setTimeout(function () { ok(copie); }, 2500);
          fetch(e.request, { cache: 'no-cache' }).then(function (r) {
            clearTimeout(attente);
            ok(r.ok ? r : copie);
          }, function () {
            clearTimeout(attente);
            ok(copie);
          });
        });
      });
    }));
    return;
  }
  e.respondWith(caches.open(VERSION).then(function (c) {
    return c.match(e.request, { ignoreSearch: true }).then(function (r) {
      return r || fetch(e.request).catch(function () { return Response.error(); });
    });
  }));
});
