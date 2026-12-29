/**
 * 15_Entrainement - v1.6 - 29/12/2026
 * S'entraîner sans partie : champ de bataille, combat en mer ou donjon, difficulté et nombre d'unités au choix.
 * Rien n'est sauvegardé, sauf les derniers réglages. Pas de médaille ici.
 */
(function () {
  var DR = window.DR, D = DR.Dessin, O = DR.Outils, F = DR.Decors, S = DR.Son, R = DR.Regles, J, E = DR.Entrainement = {};
  DR.versions['15_Entrainement'] = '1.6';
  var TROUPES = [[['tireur', 'Haches'], ['cavalier', 'Cavaliers'], ['cata', 'Catapultes']], [['tireur', 'Archers'], ['cavalier', 'Chevaliers'], ['cata', 'Catapultes']]];
  // Le plus que le terrain peut accueillir sans se gêner
  var MAX = { bataille: [15, 8, 3], naval: [5] };
  var GENRES = {
    bataille: { nom: 'Champ de bataille', detail: 'Haches, cavaliers et catapultes' },
    naval: { nom: 'Combat en mer', detail: 'Volées de tirs et coups d\'éperon' },
    donjon: { nom: 'Montée du donjon', detail: 'Grimper, sauter, éviter les rochers' }
  };
  function neufs() { return { camp: 0, niveau: 0, bataille: [[8, 4, 1], [8, 4, 1]], naval: [[2], [2]], role: 0, tour: 0 }; }
  /** Derniers réglages, corrigés s'ils sont abîmés. */
  E.reglages = function () {
    var m = DR.Jeu.reglages, r = m.entrainement, n = neufs();
    if (!r || typeof r !== 'object') r = m.entrainement = n;
    Object.keys(n).forEach(function (k) {
      if (!Array.isArray(n[k])) {
        if (!(r[k] >= 0 && r[k] <= (k === 'niveau' ? 2 : 1))) r[k] = n[k];
        return;
      }
      var bon = Array.isArray(r[k]) && r[k].length === 2 && r[k].every(function (l) { return Array.isArray(l) && l.length === MAX[k].length && total(l) > 0 && l.every(function (v, i) { return v >= 0 && v <= MAX[k][i] && v === Math.floor(v); }); });
      if (!bon) r[k] = n[k];
    });
    return r;
  };
  function total(l) { return l.reduce(function (a, b) { return a + b; }, 0); }
  function aller(n, o) { DR.Jeu.aller(n, o); }
  function mer(x) { x.drawImage(F.mer().c, 0, 0, 1280, 720); }

  /** « Entraînement » au titre : on demande qui joue une seule fois. */
  E.ouvrir = function () {
    J = DR.Jeu;
    if (J.joueur) aller('entrainement');
    else J.quiJoue(function () { aller('entrainement'); });
  };

  DR.scenes.entrainement = function () {
    var s = { t: 0 }, images = {
      bataille: function (x, a, b) { D.poser(x, D.soldat('cavalier', 0, 'pose', -1), a + 6, b + 44, 1, 0.95); },
      naval: function (x, a, b) { D.poser(x, D.navire(0, 0), a + 6, b + 40, 1, 0.5); },
      donjon: function (x, a, b) { D.poser(x, D.grimpeur(0, 'saut', 0), a + 6, b + 44, 1, 1.1); }
    }, dernier = Object.keys(GENRES).indexOf(DR.Jeu.reglages.exercice);
    s.entrer = function () {
      DR.Jeu.partie = null;
      S.jouer('carte');
      s.menu = O.menu(Object.keys(GENRES).map(function (g) { return { t: GENRES[g].nom, s: GENRES[g].detail, image: images[g], f: function () { aller('exercice', { genre: g }); } }; }), { x: 290, y: 176, l: 700, h: 134, ecart: 26 }, Math.max(0, dernier));
    };
    s.maj = function (cmd) {
      s.t += cmd.dt;
      O.majMenu(s.menu, cmd, function () { aller('titre'); });
    };
    s.dessiner = function (x) {
      mer(x);
      O.voile(x, 0.5);
      O.grandTitre(x, 'Entraînement', 640, 80, 62);
      O.dessinerMenu(x, s.menu);
      O.aides(x, [['a', 'Choisir'], ['b', 'Revenir']], 640, 686);
    };
    return s;
  };

  /** Réglages d'un exercice. o : genre. Les boutons se choisissent dans les quatre directions. */
  DR.scenes.exercice = function (o) {
    var g = o.genre, r = E.reglages(), s = { t: 0, sx: null, sy: null }, b = [], choisi = 0;
    function bouton(k) {
      b.push(k);
      return b.length - 1;
    }
    function garder() { DR.Jeu.regler(); }
    function changer(c, i, n) {
      var l = r[g][c], v = l[i] + n;
      // Il reste toujours au moins une unité dans chaque camp
      if (v < 0 || v > MAX[g][i] || total(l) + n < 1) return false;
      l[i] = v;
      garder();
      return true;
    }
    s.entrer = function () {
      DR.Jeu.partie = null;
      DR.Jeu.reglages.exercice = g;
      garder();
      S.jouer('carte');
      b = [];
      DR.NIVEAUX.forEach(function (n, i) { bouton({ x: 160 + i * 326, y: 96, l: 308, h: 62, t: n.nom, choix: function () { return r.niveau === i; }, f: function () { r.niveau = i; garder(); } }); });
      if (g === 'donjon') {
        [['role', 0, 'Grimper'], ['role', 1, 'Défendre'], ['tour', 0, 'Donjon'], ['tour', 1, 'Capitale']].forEach(function (k, i) {
          bouton({ x: i < 2 ? 110 : 710, y: 290 + (i % 2) * 118, l: 460, h: 94, t: k[2], s: ['Monter et hisser ton drapeau', 'Lâcher des rochers d\'en haut', 'Une tour normale', 'La plus haute des tours'][i], choix: function () { return r[k[0]] === k[1]; }, f: function () { r[k[0]] = k[1]; garder(); } });
        });
      } else [0, 1].forEach(function (c) {
        r[g][c].forEach(function (n, i) {
          [-1, 1].forEach(function (pas) {
            bouton({ x: 60 + c * 600 + (pas < 0 ? 292 : 456), y: rangee(i) - 36, l: 84, h: 72, t: pas < 0 ? '−' : '+', gros: true, off: function () { return pas < 0 ? r[g][c][i] < 1 || total(r[g][c]) < 2 : r[g][c][i] >= MAX[g][i]; }, f: function () { return changer(c, i, pas); } });
          });
        });
      });
      bouton({ x: 60, y: 588, l: 300, h: 70, t: function () { return 'Camp : ' + DR.CAMPS[r.camp].nom; }, f: function () { r.camp = 1 - r.camp; garder(); } });
      choisi = bouton({ x: 400, y: 582, l: 480, h: 82, t: 'C\'est parti !', f: function () { E.lancer(g); } });
      bouton({ x: 920, y: 588, l: 300, h: 70, t: 'Autre exercice', f: function () { aller('entrainement'); } });
      s.i = choisi;
    };
    function rangee(i) { return g === 'naval' ? 420 : 318 + i * 88; }
    function voisin(dx, dy) {
      var a = b[s.i], ax = a.x + a.l / 2, ay = a.y + a.h / 2, mieux = -1, note = 1e9;
      b.forEach(function (k, i) {
        var ex = k.x + k.l / 2 - ax, ey = k.y + k.h / 2 - ay, avant = ex * dx + ey * dy, cote = Math.abs(ex * dy) + Math.abs(ey * dx);
        // À gauche et à droite, on reste sur la même ligne
        if (avant < 12 || dx && cote > 40) return;
        if (avant * (dy ? 3 : 1) + cote < note) {
          note = avant * (dy ? 3 : 1) + cote;
          mieux = i;
        }
      });
      return mieux;
    }
    function sous(p) {
      for (var i = 0; i < b.length; i++) if (p.x >= b[i].x - 6 && p.x <= b[i].x + b[i].l + 6 && p.y >= b[i].y - 6 && p.y <= b[i].y + b[i].h + 6) return i;
      return -1;
    }
    s.boutons = function () { return b.map(function (k) { return { x: k.x + k.l / 2, y: k.y + k.h / 2, t: typeof k.t === 'function' ? k.t() : k.t }; }); };
    s.maj = function (cmd) {
      var k = cmd.tous, n = -1, clic = -1;
      s.t += cmd.dt;
      if (k.g) n = voisin(-1, 0);
      else if (k.r) n = voisin(1, 0);
      else if (k.h) n = voisin(0, -1);
      else if (k.d) n = voisin(0, 1);
      if (n >= 0) {
        s.i = n;
        S.effet('menu');
      }
      if (cmd.survol && (s.sx === null || Math.abs(s.sx - cmd.survol.x) + Math.abs(s.sy - cmd.survol.y) > 4)) {
        s.sx = cmd.survol.x;
        s.sy = cmd.survol.y;
        if (sous(cmd.survol) >= 0) s.i = sous(cmd.survol);
      }
      if (s.t < 0.18) return;
      cmd.clics.forEach(function (p) { if (sous(p) >= 0) clic = sous(p); });
      if (clic >= 0) s.i = clic;
      if (clic >= 0 || k.a) S.effet(b[s.i].f() === false ? 'non' : 'oui');
      else if (k.b) {
        S.effet('non');
        aller('entrainement');
      }
    };
    s.dessiner = function (x) {
      mer(x);
      O.voile(x, 0.5);
      O.grandTitre(x, GENRES[g].nom, 640, 48, 52);
      O.texte(x, DR.NIVEAUX[r.niveau].texte, 640, 184, { taille: 26, contour: '#00205b', max: 1100 });
      [0, 1].forEach(function (c) {
        var a = 60 + c * 600, camp = c ? 1 - r.camp : r.camp;
        O.panneau(x, a, 210, 560, 354, { bord: g === 'donjon' ? undefined : DR.CAMPS[camp].vif });
        if (g === 'donjon') {
          O.texte(x, c ? 'La tour' : 'Ton rôle', a + 280, 250, { taille: 34, titre: true });
          return;
        }
        D.bouclier(x, a + 44, 248, 24, camp);
        O.texte(x, (c ? 'L\'ennemi : ' : 'Toi : ') + DR.CAMPS[camp].nom, a + 84, 250, { taille: 34, titre: true, aligne: 'left', max: 440 });
        r[g][c].forEach(function (n, i) {
          var y = rangee(i), type = g === 'naval' ? null : TROUPES[camp][i];
          if (type) D.poser(x, D.soldat(type[0], camp, 'pose', type[0] === 'cavalier' ? -1 : 0), a + 54, y + 34, 1, type[0] === 'tireur' ? 0.8 : 0.62);
          else D.poser(x, D.navire(camp, 0), a + 70, y + 40, 1, 0.5);
          O.texte(x, type ? type[1] : 'Navires', a + (type ? 104 : 140), y + 2, { taille: 30, aligne: 'left', max: type ? 180 : 146 });
          O.texte(x, String(n), a + 416, y + 3, { taille: 50, titre: true, couleur: n ? '#ffd15c' : '#9fb6d8' });
        });
      });
      b.forEach(function (k, i) {
        var vise = i === s.i, oui = k.choix && k.choix(), off = k.off && k.off(), e = vise ? 5 : 0, grand = i === choisi;
        x.globalAlpha = off ? 0.4 : 1;
        O.panneau(x, k.x - e, k.y - e, k.l + 2 * e, k.h + 2 * e, { fond: vise ? '#0077c8' : oui ? '#1c5aa8' : 'rgba(22,58,122,.95)', bord: vise ? O.ORANGE : oui ? '#ffd15c' : undefined, trait: vise ? 7 : oui ? 5 : 3 });
        var t = typeof k.t === 'function' ? k.t() : k.t;
        O.texte(x, (oui ? '✓ ' : '') + t, k.x + k.l / 2, k.y + k.h * (k.s ? 0.36 : 0.53), { taille: k.gros ? 52 : grand ? 42 : 32, titre: true, max: k.l - 24, couleur: oui ? '#ffd15c' : '#fff' });
        if (k.s) O.texte(x, k.s, k.x + k.l / 2, k.y + k.h * 0.74, { taille: 25, couleur: '#dcebfb', max: k.l - 24 });
        x.globalAlpha = 1;
      });
      O.aides(x, [['a', 'Choisir'], ['b', 'Revenir']], 640, 694);
    };
    return s;
  };

  /** Lance l'exercice avec les derniers réglages. */
  E.lancer = function (g) {
    var r = E.reglages(), c = r.camp, e = R.nouvelle({ joueurs: 1, niveau: r.niveau, batailles: true, raids: true });
    J = DR.Jeu;
    e.humain = c;
    e.entrainement = g;
    // Pas d'emplacement : aucune partie n'est touchée
    J.emplacement = null;
    J.partie = e;
    // Toujours les Vikings à gauche
    function cotes(l) { return c ? [l[1], l[0]] : [l[0], l[1]]; }
    function resultat(bien) {
      E.score = E.score && E.score.cle === g + r.niveau ? E.score : { cle: g + r.niveau, essais: 0, gagnes: 0 };
      E.score.essais++;
      if (bien) E.score.gagnes++;
      aller('exerciceFini', { genre: g, bien: bien });
    }
    if (g === 'donjon') {
      var a = r.role ? 1 - c : c;
      aller('donjon', { attaquant: a, entrainement: true, capitale: !!r.tour, details: (r.role ? 'défendre' : 'grimper') + (r.tour ? ', capitale' : ''), fini: function (gagne) { resultat(gagne === (a === c)); } });
      return;
    }
    var forces = cotes(r[g]), o = { attaquant: c, entrainement: true, details: r[g][0].join('-') + ' contre ' + r[g][1].join('-'), fini: function (gagnant) { resultat(gagnant === c); } };
    if (g === 'naval') o.forces = forces.map(total);
    else {
      o.forces = [1, 1];
      o.troupes = forces.map(function (l) { return l.slice(); });
    }
    aller(g, o);
  };

  /** Après un exercice : un appui suffit pour recommencer. */
  DR.scenes.exerciceFini = function (o) {
    var s = { t: 0 }, p = E.score;
    s.entrer = function () {
      DR.Jeu.partie = null;
      S.jouer('carte');
      s.menu = O.menu([
        { t: 'Recommencer', f: function () { E.lancer(o.genre); } }, { t: 'Changer les réglages', f: function () { aller('exercice', { genre: o.genre }); } },
        { t: 'Autre exercice', f: function () { aller('entrainement'); } }, { t: 'Revenir au titre', f: function () { aller('titre'); } }
      ], { x: 390, y: 268, l: 500, h: 78, ecart: 18 });
    };
    s.maj = function (cmd) {
      s.t += cmd.dt;
      O.majMenu(s.menu, cmd, function () { aller('exercice', { genre: o.genre }); });
    };
    s.dessiner = function (x) {
      mer(x);
      O.voile(x, 0.5);
      O.grandTitre(x, o.bien ? 'Bien joué !' : 'On réessaie ?', 640, 92, 70);
      O.texte(x, GENRES[o.genre].nom + ', ' + DR.NIVEAUX[E.reglages().niveau].nom, 640, 164, { taille: 32, contour: '#00205b' });
      O.texte(x, p.gagnes + (p.gagnes > 1 ? ' réussis' : ' réussi') + ' sur ' + p.essais, 640, 214, { taille: 34, titre: true, couleur: '#ffd15c', contour: '#00205b' });
      O.dessinerMenu(x, s.menu);
      O.aides(x, [['a', 'Choisir'], ['b', 'Réglages']], 640, 686);
    };
    return s;
  };

  /** Pause pendant un exercice. */
  E.pause = function (fermer) {
    var g = DR.Jeu.partie.entrainement, m = DR.Jeu.reglages;
    function partir(f) {
      return function () {
        fermer();
        window.MesJeux.finir('arrêté');
        f();
      };
    }
    return O.menu([
      { t: 'Reprendre', f: fermer },
      { t: 'Recommencer', f: function () { fermer(); E.lancer(g); } },
      { t: 'Changer les réglages', f: partir(function () { aller('exercice', { genre: g }); }) },
      { t: function () { return 'Musique : ' + (m.musique === false ? 'non' : 'oui'); }, g: function () { m.musique = m.musique === false; DR.Jeu.regler(); } },
      { t: 'Changer de joueur', f: partir(function () { DR.Jeu.partie = null; aller('titre'); DR.Jeu.quiJoue(function () { aller('entrainement'); }); }) },
      { t: 'Revenir au titre', f: partir(function () { DR.Jeu.partie = null; aller('titre'); }) },
      { t: 'Quitter', f: function () { DR.Jeu.quitter(); } }
    ], { x: 370, y: 140, l: 540, h: 64, ecart: 12 });
  };
})();
