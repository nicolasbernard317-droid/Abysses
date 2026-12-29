/**
 * 15_Entrainement - v1.7 - 29/12/2026
 * Camp d'entraînement : champ de bataille, mer, donjon et tir, avec l'adversaire et le nombre d'unités au choix.
 * Force de l'adversaire : -2 mannequins, -1 il ne riposte pas, 0 à 2 les difficultés du jeu.
 * Aucune partie n'est touchée. Gardés sur l'appareil : les derniers réglages et les records.
 */
(function () {
  var DR = window.DR, D = DR.Dessin, O = DR.Outils, F = DR.Decors, S = DR.Son, R = DR.Regles, J, E = DR.Entrainement = {};
  DR.versions['15_Entrainement'] = '1.7';
  var TROUPES = [[['tireur', 'Haches'], ['cavalier', 'Cavaliers'], ['cata', 'Catapultes']], [['tireur', 'Archers'], ['cavalier', 'Chevaliers'], ['cata', 'Catapultes']]];
  // Le plus que le terrain peut accueillir sans se gêner
  var MAX = { bataille: [15, 8, 3], naval: [5] }, TIRS = [3, 5, 10];
  E.PLOTS = ['Petits', 'Grands', 'Géants'];
  var GENRES = {
    bataille: { nom: 'Champ de bataille', detail: 'Haches, cavaliers et catapultes', forces: [-2, -1, 0, 1, 2] },
    naval: { nom: 'Combat en mer', detail: 'Volées de tirs et coups d\'éperon', forces: [-2, -1, 0, 1, 2] },
    donjon: { nom: 'Montée du donjon', detail: 'Grimper, sauter, éviter les rochers', forces: [-1, 0, 1, 2] },
    tir: { nom: 'Lancer de flèches', detail: 'Viser le centre de la cible', forces: [-1, 0, 1, 2] }
  };
  var NOMS = { bataille: ['Mannequins', 'Paisibles'], naval: ['Radeaux', 'Paisibles'], donjon: ['', 'Sans rochers'], tir: ['', 'Tranquille'] };
  var TEXTES = {
    bataille: ['Des mannequins de paille : ils ne bougent pas', 'Ils bougent, mais n\'attaquent jamais'],
    naval: ['Des radeaux avec une cible : ils ne bougent pas', 'Ils naviguent, mais ne tirent jamais'],
    donjon: ['', 'Ni rocher ni balancier, et beaucoup de temps', 'L\'adversaire est lent', 'L\'adversaire est adroit', 'L\'adversaire est redoutable'],
    tir: ['', 'Ni vent ni tremblement', 'Pas de vent, le viseur bouge un peu', 'Du vent, et le viseur bouge', 'Beaucoup de vent, le viseur bouge vite']
  };
  function nomForce(g, f) { return f < 0 ? NOMS[g][f + 2] : DR.NIVEAUX[f].nom; }
  function texteForce(g, f) { return TEXTES[g][f + 2] || DR.NIVEAUX[f].texte; }
  function neufs() { return { camp: 0, forces: { bataille: -2, naval: -2, donjon: 0, tir: 0 }, bataille: [[8, 4, 1], [8, 4, 1]], naval: [[2], [2]], role: 0, tour: 0, arme: 1, tirs: 0, mobile: 0 }; }
  /** Derniers réglages, corrigés s'ils sont abîmés. */
  E.reglages = function () {
    var m = DR.Jeu.reglages, r = m.entrainement, n = neufs();
    if (!r || typeof r !== 'object') r = m.entrainement = n;
    ['camp', 'role', 'tour', 'arme', 'tirs', 'mobile'].forEach(function (k) { if (!(r[k] >= 0 && r[k] <= (k === 'tirs' ? 2 : 1) && r[k] === Math.floor(r[k]))) r[k] = n[k]; });
    if (!r.forces || typeof r.forces !== 'object') r.forces = n.forces;
    Object.keys(GENRES).forEach(function (g) { if (GENRES[g].forces.indexOf(r.forces[g]) < 0) r.forces[g] = n.forces[g]; });
    ['bataille', 'naval'].forEach(function (k) {
      var bon = Array.isArray(r[k]) && r[k].length === 2 && r[k].every(function (l) { return Array.isArray(l) && l.length === MAX[k].length && total(l) > 0 && l.every(function (v, i) { return v >= 0 && v <= MAX[k][i] && v === Math.floor(v); }); });
      if (!bon) r[k] = n[k];
    });
    // Défendre un donjon sans lâcher de rocher n'a pas de sens
    if (r.role && r.forces.donjon < 0) r.forces.donjon = 0;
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
      donjon: function (x, a, b) { D.poser(x, D.grimpeur(0, 'saut', 0), a + 6, b + 44, 1, 1.1); },
      tir: function (x, a, b) { D.poser(x, D.soldat('tireur', 1, 'vise', 0), a + 6, b + 42, 1, 1); }
    }, dernier = Object.keys(GENRES).indexOf(DR.Jeu.reglages.exercice);
    s.entrer = function () {
      DR.Jeu.partie = null;
      S.jouer('carte');
      s.menu = O.menu(Object.keys(GENRES).map(function (g) { return { t: GENRES[g].nom, s: GENRES[g].detail, image: images[g], f: function () { aller('exercice', { genre: g }); } }; }), { x: 290, y: 142, l: 700, h: 114, ecart: 20 }, Math.max(0, dernier));
    };
    s.maj = function (cmd) {
      s.t += cmd.dt;
      O.majMenu(s.menu, cmd, function () { aller('titre'); });
    };
    s.dessiner = function (x) {
      mer(x);
      O.voile(x, 0.5);
      O.grandTitre(x, 'Camp d\'entraînement', 640, 74, 60);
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
      var fl = GENRES[g].forces, large = Math.min(300, (1160 - 14 * (fl.length - 1)) / fl.length), x0 = 640 - (large * fl.length + 14 * (fl.length - 1)) / 2;
      fl.forEach(function (f, i) {
        bouton({ x: x0 + i * (large + 14), y: 96, l: large, h: 62, t: nomForce(g, f), choix: function () { return r.forces[g] === f; }, f: function () {
          r.forces[g] = f;
          if (g === 'donjon' && f < 0) r.role = 0;
          garder();
        } });
      });
      if (g === 'donjon') {
        [['role', 0, 'Grimper'], ['role', 1, 'Défendre'], ['tour', 0, 'Donjon'], ['tour', 1, 'Capitale']].forEach(function (k, i) {
          bouton({ x: i < 2 ? 110 : 710, y: 290 + (i % 2) * 118, l: 460, h: 94, t: k[2], s: ['Monter et hisser ton drapeau', 'Lâcher des rochers d\'en haut', 'Une tour normale', 'La plus haute des tours'][i], choix: function () { return r[k[0]] === k[1]; }, f: function () {
            r[k[0]] = k[1];
            if (r.role && r.forces.donjon < 0) r.forces.donjon = 0;
            garder();
          } });
        });
      } else if (g === 'tir') {
        TIRS.forEach(function (n, i) { bouton({ x: 90 + i * 172, y: 330, l: 156, h: 110, t: String(n), gros: true, choix: function () { return r.tirs === i; }, f: function () { r.tirs = i; garder(); } }); });
        ['Fixe', 'Mobile'].forEach(function (n, i) { bouton({ x: 710, y: 290 + i * 118, l: 460, h: 94, t: n, s: ['La cible ne bouge pas', 'La cible va de gauche à droite'][i], choix: function () { return r.mobile === i; }, f: function () { r.mobile = i; garder(); } }); });
      } else [0, 1].forEach(function (c) {
        r[g][c].forEach(function (n, i) {
          [-1, 1].forEach(function (pas) {
            bouton({ x: 60 + c * 600 + (pas < 0 ? 292 : 456), y: rangee(i) - 36, l: 84, h: 72, t: pas < 0 ? '−' : '+', gros: true, off: function () { return pas < 0 ? r[g][c][i] < 1 || total(r[g][c]) < 2 : r[g][c][i] >= MAX[g][i]; }, f: function () { return changer(c, i, pas); } });
          });
        });
      });
      bouton({ x: 60, y: 588, l: 300, h: 70, t: function () { return g === 'tir' ? 'Arme : ' + (r.arme ? 'flèches' : 'haches') : 'Camp : ' + DR.CAMPS[r.camp].nom; }, f: function () {
        if (g === 'tir') r.arme = 1 - r.arme;
        else r.camp = 1 - r.camp;
        garder();
      } });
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
      O.texte(x, texteForce(g, r.forces[g]), 640, 184, { taille: 26, contour: '#00205b', max: 1100 });
      [0, 1].forEach(function (c) {
        var a = 60 + c * 600, camp = c ? 1 - r.camp : r.camp, plots = c && r.forces[g] === -2;
        O.panneau(x, a, 210, 560, 354, { bord: r[g] ? DR.CAMPS[camp].vif : undefined });
        if (!r[g]) {
          O.texte(x, g === 'tir' ? c ? 'La cible' : 'Combien de tirs ?' : c ? 'La tour' : 'Ton rôle', a + 280, 250, { taille: 34, titre: true });
          return;
        }
        D.bouclier(x, a + 44, 248, 24, camp);
        O.texte(x, plots ? g === 'naval' ? 'Les radeaux' : 'Les mannequins' : (c ? 'L\'ennemi : ' : 'Toi : ') + DR.CAMPS[camp].nom, a + 84, 250, { taille: 34, titre: true, aligne: 'left', max: 440 });
        r[g][c].forEach(function (n, i) {
          var y = rangee(i), type = g === 'naval' ? null : TROUPES[camp][i];
          if (plots && type) DR.dessinerPlot(x, a + 54, y + 33, type[0], 0, [0.72, 0.62, 0.56][i]);
          else if (plots) DR.dessinerRadeau(x, a + 70, y + 34, 0.7);
          else if (type) D.poser(x, D.soldat(type[0], camp, 'pose', type[0] === 'cavalier' ? -1 : 0), a + 54, y + 34, 1, type[0] === 'tireur' ? 0.8 : 0.62);
          else D.poser(x, D.navire(camp, 0), a + 70, y + 40, 1, 0.5);
          O.texte(x, type ? plots ? E.PLOTS[i] : type[1] : plots ? 'Radeaux' : 'Navires', a + (type ? 104 : 140), y + 2, { taille: 30, aligne: 'left', max: type ? 180 : 146 });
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
    var r = E.reglages(), f = r.forces[g], c = g === 'tir' ? r.arme : r.camp, e = R.nouvelle({ joueurs: 1, niveau: Math.max(0, f), batailles: true, raids: true }), forme;
    J = DR.Jeu;
    e.humain = c;
    e.entrainement = g;
    e.nomNiveau = nomForce(g, f);
    // Pas d'emplacement : aucune partie n'est touchée
    J.emplacement = null;
    J.partie = e;
    // Toujours les Vikings à gauche
    function cotes(l) { return c ? [l[1], l[0]] : [l[0], l[1]]; }
    function resultat(bien, valeur) {
      E.score = E.score && E.score.cle === g + f ? E.score : { cle: g + f, essais: 0, gagnes: 0 };
      E.score.essais++;
      if (bien) E.score.gagnes++;
      aller('exerciceFini', { genre: g, bien: bien, record: valeur === undefined ? null : noter(g, f, forme, valeur) });
    }
    if (g === 'donjon') {
      var a = r.role ? 1 - c : c;
      forme = String(r.tour);
      aller('donjon', { attaquant: a, entrainement: true, calme: f < 0, capitale: !!r.tour, details: (r.role ? 'défendre' : 'grimper') + (r.tour ? ', capitale' : ''), fini: function (gagne, j) { resultat(gagne === (a === c), gagne && a === c ? Math.round(j.t * 10) / 10 : undefined); } });
      return;
    }
    if (g === 'tir') {
      var n = TIRS[r.tirs];
      forme = n + '-' + r.mobile;
      aller('defi', { attaquant: c, seul: n, mobile: !!r.mobile, force: f, details: n + ' tirs' + (r.mobile ? ', cible mobile' : ''), consigne: n + ' tirs : vise le centre' + (r.mobile ? ', la cible bouge' : ''), fini: function (gagnant, j) { resultat(j.fini.totaux[c] >= n * 5, j.fini.totaux[c]); } });
      return;
    }
    var forces = cotes(r[g]), nombre = total(r[g][1]), o = { attaquant: c, entrainement: true, details: r[g][0].join('-') + ' contre ' + r[g][1].join('-'), fini: function (gagnant, reste, j) {
      if (f >= 0) resultat(gagnant === c);
      else resultat(!j.fini.horloge, j.fini.horloge ? undefined : Math.round(j.t * 10) / 10);
    } };
    forme = o.details;
    if (f < 0) {
      o.calme = c ? [f < -1 ? 'plots' : 'paix', ''] : ['', f < -1 ? 'plots' : 'paix'];
      o.temps = 180;
      o.consigne = g === 'naval' ? 'Coule ' + (nombre > 1 ? 'les ' + nombre : 'le') + (f < -1 ? ' radeau' : ' navire') + (nombre > 1 ? f < -1 ? 'x' : 's' : '') + ' le plus vite possible' : f < -1 ? 'Touche tous les mannequins le plus vite possible' : 'Fais-les tous fuir : ils ne t\'attaquent pas';
    }
    if (g === 'naval') o.forces = forces.map(total);
    else {
      o.forces = [1, 1];
      o.troupes = forces.map(function (l) { return l.slice(); });
    }
    aller(g, o);
  };
  /** Record du joueur pour cet exercice exact : le temps le plus court, ou le plus de points au tir. */
  function noter(g, f, forme, v) {
    var m = J.reglages, k = [J.joueur ? J.joueur.id : '', g, f, forme].join('|'), l = m.records && typeof m.records === 'object' ? m.records : m.records = {}, avant = l[k], neuf = !(avant >= 0) || (g === 'tir' ? v > avant : v < avant);
    if (neuf) l[k] = v;
    J.regler();
    return { valeur: v, avant: avant >= 0 ? avant : null, neuf: neuf };
  }
  function secondes(v) { return String(v).replace('.', ',') + ' s'; }
  /** Fin d'un exercice sans vrai adversaire. */
  E.bilan = function (j) {
    var c = J.partie.humain;
    if (j.seul) return { bien: j.fini.totaux[c] >= j.tirs * 5, camp: c, titre: j.fini.totaux[c] + ' points !', sous: 'Sur ' + j.tirs * 10 + ' possibles' };
    var tous = !j.fini.horloge;
    return { bien: tous, camp: c, titre: tous ? 'Tous touchés !' : 'Temps écoulé !', sous: tous ? 'En ' + secondes(Math.round(j.t * 10) / 10) : 'Il en restait encore' };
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
      O.texte(x, GENRES[o.genre].nom + ', ' + nomForce(o.genre, E.reglages().forces[o.genre]), 640, 164, { taille: 32, contour: '#00205b' });
      var q = o.record, dire = function (v) { return o.genre === 'tir' ? v + ' points' : secondes(v); };
      O.texte(x, q ? q.neuf ? (q.avant === null ? 'Premier record : ' : 'Nouveau record : ') + dire(q.valeur) + ' !' : dire(q.valeur) + ', record : ' + dire(q.avant) : p.gagnes + (p.gagnes > 1 ? ' réussis' : ' réussi') + ' sur ' + p.essais, 640, 214, { taille: 34, titre: true, couleur: '#ffd15c', contour: '#00205b' });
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
