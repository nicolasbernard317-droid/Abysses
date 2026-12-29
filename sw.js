/**
 * sw - v3.16 - 29/12/2026
 * Garde le jeu sur l'appareil pour y jouer sans réseau. À chaque nouvelle version du jeu, changer VERSION et la liste.
 */
var VERSION = 'abysses-v3.16-socle2.6';
var FICHIERS = ['./', 'index.html', 'manifest.webmanifest', 'icone-192.png', 'icone-512.png', 'jeux/manette.js', '1_Moteur_v3.16.js', '2_Table_v3.16.js', '3_Robot_v3.16.js', '4_Affichage_v3.16.js', '6_Mesures_v3.16.js', '7_Regles_v3.16.js', '8_Dessin_v3.16.js', '9_Ouvrier_v3.16.js', '10_Dessin3D_v3.16.js', 'three-0.160.0.min.js', 'jeux/qrcode-2.0.4.js', 'jeux/partage.js', 'jeux/robot.js'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) {
    return c.addAll(FICHIERS.map(function (f) { return new Request(f, { cache: 'reload' }); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  var ancienne = false;
  e.waitUntil(caches.keys().then(function (noms) {
    ancienne = noms.some(function (n) { return /^abysses-v3\.([0-9]|1[0-5])\b/.test(n); });
    // Les autres jeux partagent la même adresse : ne supprimer que les anciennes versions d'Abysses
    return Promise.all(noms.filter(function (n) { return n.indexOf('abysses-') === 0 && n !== VERSION; }).map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }).then(function () {
    // Avant la v3.16, une page déjà ouverte restait sur l'ancienne version : la relancer une fois, sans toucher aux autres jeux
    return ancienne ? self.clients.matchAll({ type: 'window' }) : [];
  }).then(function (pages) {
    pages.filter(function (p) { return /^(index\.html)?$/.test(p.url.replace(/[?#].*$/, '').slice(self.registration.scope.length)); }).forEach(function (p) { p.navigate(p.url).catch(function () { return null; }); });
  }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || e.request.url.indexOf(self.registration.scope) !== 0) return;
  e.respondWith(caches.open(VERSION).then(function (c) {
    return c.match(e.request, { ignoreSearch: true }).then(function (copie) {
      if (!copie) return fetch(e.request).catch(function () { return e.request.mode === 'navigate' ? c.match('index.html') : Response.error(); });
      if (e.request.mode !== 'navigate') return copie;
      // La page elle-même vient d'abord du réseau, pour jouer tout de suite à la dernière version ; sans réponse rapide, la copie sert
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
});
