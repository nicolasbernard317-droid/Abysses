/**
 * sw - v1.6 - 29/12/2026
 * Garde le jeu sur l'appareil pour y jouer sans réseau. À chaque nouvelle version du jeu, changer VERSION et la liste.
 */
var VERSION = 'deux-rives-v1.6';
var FICHIERS = ['./', 'index.html', 'manifest.webmanifest', 'icone-192.png', 'icone-512.png', 'lilita-one.woff2', 'nunito-800.woff2', 'manette.js', '1_Regles_v1.6.js', '2_Bataille_v1.6.js', '3_MiniJeux_v1.6.js', '4_Commandes_v1.6.js', '5_Son_v1.6.js', '6_Dessin_v1.6.js', '7_Decors_v1.6.js', '8_Naval_v1.6.js', '9_Outils_v1.6.js', '10_Combats_v1.6.js', '11_Carte_v1.6.js', '12_Menus_v1.6.js', '13_Jeu_v1.6.js', '14_Histoire_v1.6.js', '15_Entrainement_v1.6.js'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) {
    return c.addAll(FICHIERS.map(function (f) { return new Request(f, { cache: 'reload' }); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  var ancienne = false;
  e.waitUntil(caches.keys().then(function (noms) {
    ancienne = noms.some(function (n) { return /^deux-rives-v1\.[0-3]$/.test(n); });
    // Les autres jeux partagent la même adresse : ne supprimer que les anciennes versions de ce jeu
    return Promise.all(noms.filter(function (n) { return n.indexOf('deux-rives-') === 0 && n !== VERSION; }).map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }).then(function () {
    // Avant la v1.4, une page déjà ouverte restait sur l'ancienne version : la relancer une fois
    return ancienne ? self.clients.matchAll({ type: 'window' }) : [];
  }).then(function (pages) {
    // Sans attendre la fin : la page attend elle-même que cette version soit prête, les deux se bloqueraient
    pages.forEach(function (p) { p.navigate(p.url).catch(function () { return null; }); });
  }));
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
