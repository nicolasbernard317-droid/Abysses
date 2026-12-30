/**
 * sw - v1.15 - 29/12/2026
 * Garde le jeu sur l'appareil pour y jouer sans réseau. À chaque nouvelle version du jeu, changer VERSION et la liste.
 */
var VERSION = 'belote-v1.15';
var FICHIERS = ['./', 'index.html', 'manifest.webmanifest', 'icone-192.png', 'icone-512.png', 'lilita-one.woff2', 'nunito-800.woff2', 'manette.js', '1_Regles_v1.15.js', '2_Cerveau_v1.15.js', '3_Joueurs_v1.15.js', '4_Ouvrier_v1.15.js', '5_Dessin_v1.15.js', '6_Son_v1.15.js', '7_Table_v1.15.js', '8_Jeu_v1.15.js', '9_Manuel_v1.15.js', '10_Stats_v1.15.js', '11_Note_v1.15.js', '12_Paroles_v1.15.js'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) {
    return c.addAll(FICHIERS.map(function (f) { return new Request(f, { cache: 'reload' }); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  // Les autres jeux partagent la même adresse : ne supprimer que les anciennes versions de ce jeu
  e.waitUntil(caches.keys().then(function (noms) {
    return Promise.all(noms.filter(function (n) { return n.indexOf('belote-') === 0 && n !== VERSION; }).map(function (n) { return caches.delete(n); }));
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
