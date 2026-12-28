/**
 * sw - v1.3 - 28/12/2026
 * Garde le jeu sur l'appareil pour y jouer sans réseau. À chaque nouvelle version du jeu, changer VERSION et la liste.
 */
var VERSION = 'deux-rives-v1.3';
var FICHIERS = ['./', 'index.html', 'manifest.webmanifest', 'icone-192.png', 'icone-512.png', 'lilita-one.woff2', 'nunito-800.woff2', 'manette.js', '1_Regles_v1.3.js', '2_Bataille_v1.3.js', '3_MiniJeux_v1.3.js', '4_Commandes_v1.3.js', '5_Son_v1.3.js', '6_Dessin_v1.3.js', '7_Decors_v1.3.js', '8_Naval_v1.3.js', '9_Outils_v1.3.js', '10_Combats_v1.3.js', '11_Carte_v1.3.js', '12_Menus_v1.3.js', '13_Jeu_v1.3.js', '14_Histoire_v1.3.js'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) {
    return c.addAll(FICHIERS.map(function (f) { return new Request(f, { cache: 'reload' }); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (noms) {
    // Les autres jeux partagent la même adresse : ne supprimer que les anciennes versions de ce jeu
    return Promise.all(noms.filter(function (n) { return n.indexOf('deux-rives-') === 0 && n !== VERSION; }).map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || e.request.url.indexOf(self.registration.scope) !== 0) return;
  e.respondWith(caches.open(VERSION).then(function (c) {
    return c.match(e.request, { ignoreSearch: true }).then(function (r) {
      return r || fetch(e.request).catch(function () { return e.request.mode === 'navigate' ? c.match('index.html') : Response.error(); });
    });
  }));
});
