/**
 * 12_Menus - v1.8 - 29/12/2026
 * Titre, mode, camp, difficulté, aide, options, médailles, pause et fin de partie.
 * « Qui joue ? », les parties et les noms viennent du socle commun (manette.js).
 */
(function () {
  var DR = window.DR, D = DR.Dessin, O = DR.Outils, F = DR.Decors, S = DR.Son, R = DR.Regles;
  DR.versions['12_Menus'] = '1.8';
  DR.NIVEAUX = [
    { nom: 'Écuyer', texte: 'L\'ennemi est lent, tes troupes t\'aident beaucoup' },
    { nom: 'Chevalier', texte: 'L\'ennemi vise bien et protège sa capitale' },
    { nom: 'Légende', texte: 'L\'ennemi esquive et ne fait aucun cadeau' }
  ];
  DR.MEDAILLES = {
    victoire: ['Conquérant', 'Gagner une partie'], naval: ['Loup de mer', 'Gagner une bataille navale'], debarquement: ['Pied à terre', 'Réussir un débarquement'], donjon: ['Grimpeur', 'Prendre un donjon'],
    tresor: ['Pirate', 'Voler 8 écus d\'un coup'], eclair: ['Éclair', 'Gagner en 8 tours'], maitre: ['Maître du pays', 'Finir avec 12 régions'], legende: ['Légende', 'Gagner en Légende'],
    detective: ['Détective', 'Démasquer un coupable'], limier: ['Fin limier', 'Démasquer les trois coupables'], prise: ['Bonne prise', 'Capturer un chef ennemi'], chevre: ['Ami des chèvres', 'Un secret passe sur la carte…']
  };

  function fond(x, t) {
    x.drawImage(F.mer().c, 0, 0, 1280, 720);
    var i, a, b;
    x.strokeStyle = 'rgba(255,255,255,.22)';
    x.lineWidth = 3;
    for (i = 0; i < 20; i++) {
      a = (i * 223 + t * (16 + i)) % 1450 - 90;
      b = 210 + i * 25;
      x.beginPath();
      x.moveTo(a, b);
      x.quadraticCurveTo(a + 22, b - 8, a + 48, b);
      x.stroke();
    }
    [[0, 180 + Math.sin(t * 0.3) * 24, 430, 1], [1, 1100 - Math.sin(t * 0.27) * 24, 430, -1]].forEach(function (n) {
      D.poser(x, D.navire(n[0], 0), n[1], n[2] + Math.sin(t * 1.6 + n[0]) * 5, n[3], 1.25, Math.sin(t * 1.3 + n[0]) * 0.03);
      x.strokeStyle = 'rgba(255,255,255,.7)';
      x.lineWidth = 5;
      x.beginPath();
      x.moveTo(n[1] - 130, n[2] + 8);
      for (i = 0; i < 9; i++) x.quadraticCurveTo(n[1] - 130 + i * 29 + 14, n[2] - 2 + 5 * Math.sin(t * 3 + i), n[1] - 130 + (i + 1) * 29, n[2] + 8);
      x.stroke();
    });
  }
  /** Écran de menu simple : titre, options, retour. */
  function ecran(k) {
    var s = { t: 0 };
    s.entrer = function () {
      S.jouer('carte');
      s.menu = O.menu(k.options, k.zone, k.choix);
    };
    s.maj = function (cmd) {
      s.t += cmd.dt;
      O.majMenu(s.menu, cmd, k.retour);
    };
    s.dessiner = function (x) {
      fond(x, DR.Jeu.horloge);
      if (!k.clair) O.voile(x, 0.5);
      if (k.avant) k.avant(x, s);
      if (k.titre) O.grandTitre(x, k.titre, 640, 76, 62);
      if (k.sous) O.texte(x, k.sous, 640, 134, { taille: 29, max: 1160, contour: '#00205b' });
      O.dessinerMenu(x, s.menu);
      if (k.retour) O.aides(x, [['a', 'Choisir'], ['b', 'Revenir']], 640, 686);
    };
    return s;
  }
  function aller(n, o) { DR.Jeu.aller(n, o); }

  DR.scenes.titre = function () {
    return ecran({
      clair: true,
      options: [{ t: 'Jouer', f: function () { DR.Jeu.quiJoue(); } }, { t: 'Entraînement', f: function () { DR.Entrainement.ouvrir(); } }, { t: 'Comment jouer', f: function () { aller('aide'); } }, { t: 'Options', f: function () { aller('options', { retour: 'titre' }); } }, { t: 'Quitter', f: function () { DR.Jeu.quitter(); } }],
      zone: { x: 480, y: 350, l: 320, h: 56, ecart: 12 },
      avant: function (x, s) {
        O.grandTitre(x, 'Les Deux Rives', 640, 150 + Math.sin(s.t * 1.4) * 4, 118);
        O.texte(x, 'Vikings contre Anglais', 640, 246, { taille: 42, titre: true, contour: '#00205b' });
        O.texte(x, 'v' + DR.VERSION, 1262, 702, { taille: 20, aligne: 'right', couleur: '#dcebfb' });
        D.poser(x, D.soldat('tireur', 0, 'pose', 0), 400, 636, 1, 1.9);
        D.poser(x, D.soldat('cavalier', 0, 'pose', -1), 230, 650, 1, 1.8);
        D.poser(x, D.soldat('tireur', 1, 'vise', 0), 880, 636, -1, 1.9);
        D.poser(x, D.soldat('cavalier', 1, 'pose', -1), 1050, 650, -1, 1.8);
      }
    });
  };

  DR.scenes.mode = function () {
    function robotine(camp) { return function (x, a, b) { D.poser(x, D.soldat('tireur', camp, 'pose', 0), a, b + 34, camp ? -1 : 1, 0.95); }; }
    function duo(x, a, b) {
      robotine(0)(x, a - 14, b);
      robotine(1)(x, a + 26, b);
    }
    return ecran({
      titre: 'Quel mode ?',
      options: [
        { t: 'Solo', s: 'Toi contre l\'ordinateur', image: robotine(0), f: function () { aller('camp'); } },
        { t: 'Deux joueurs', s: 'L\'un contre l\'autre, chacun sa manette', image: duo, f: function () { aller('deux'); } }
      ],
      zone: { x: 290, y: 210, l: 700, h: 150, ecart: 34 }, retour: function () { aller('titre'); }
    });
  };
  DR.scenes.camp = function () {
    function chef(camp) { return function (x, a, b) { D.poser(x, D.soldat('tireur', camp, 'pose', 0), a, b + 40, 1, 1.1); }; }
    return ecran({
      titre: 'Quel camp ?', sous: 'Les Vikings commencent',
      options: [
        { t: 'Vikings', s: 'Haches, grands cavaliers et drakkars', image: chef(0), f: function () { aller('niveau', { humain: 0, joueurs: 1 }); } },
        { t: 'Anglais', s: 'Archers, chevaliers et navires de guerre', image: chef(1), f: function () { aller('niveau', { humain: 1, joueurs: 1 }); } }
      ],
      zone: { x: 290, y: 210, l: 700, h: 150, ecart: 34 }, retour: function () { aller('mode'); }
    });
  };
  DR.scenes.niveau = function (o) {
    return ecran({ titre: 'Quelle difficulté ?', options: DR.NIVEAUX.map(function (n, i) { return { t: n.nom, s: n.texte, f: function () { aller('histoire', { niveau: i, humain: o.humain, joueurs: o.joueurs }); } }; }), choix: Math.min(2, DR.Jeu.reglages.niveau || 0), zone: { x: 260, y: 190, l: 760, h: 120, ecart: 24 }, retour: function () { aller('camp'); } });
  };
  DR.scenes.histoire = function (o) {
    var textes = ['À l\'ouest, les Vikings. À l\'est, les Anglais.', 'Chaque année, ils soufflaient ensemble dans le Grand Cor.', 'Un matin, le Grand Cor a disparu !', 'Il reste une lettre : « C\'est l\'autre rive. Signé : un ami. »'], s = { t: 0 };
    s.entrer = function () { S.jouer('carte'); };
    s.maj = function (cmd) {
      s.t += cmd.dt;
      if (s.t > 0.4 && (cmd.tous.a || cmd.clics.length) || s.t > 13) DR.Jeu.nouvelle(o);
      else if (cmd.tous.b) aller(o.joueurs === 2 ? 'mode' : 'niveau', o);
    };
    s.dessiner = function (x) {
      x.drawImage(F.carte(), -60 + s.t * 5, -30, 1400, 788);
      O.voile(x, 0.42);
      textes.forEach(function (l, i) {
        x.globalAlpha = Math.max(0, Math.min(1, (s.t - i * 1.5) * 1.6));
        O.texte(x, l, 640, 210 + i * 86, { taille: 46, titre: true, contour: '#00205b', max: 1180 });
      });
      x.globalAlpha = 1;
      O.aides(x, [['a', 'Commencer'], ['b', 'Revenir']], 640, 660);
    };
    return s;
  };
  DR.scenes.deux = function (o) {
    var C = DR.Commandes, s = { t: 0, prets: [false, false] };
    s.entrer = function () {
      C.aDeux(true);
      C.placer(0, -1);
      C.placer(1, -1);
    };
    s.maj = function (cmd) {
      s.t += cmd.dt;
      if (s.t < 0.3) return;
      if (cmd.tous.b) {
        C.aDeux(false);
        DR.Jeu.partie = null;
        aller(o && o.reprise ? 'titre' : 'mode');
        return;
      }
      cmd.manettes.forEach(function (i) {
        if (C.places().indexOf(i) >= 0) return;
        var j = s.prets[0] ? 1 : 0;
        if (s.prets[j]) return;
        C.placer(j, i);
        s.prets[j] = true;
        S.effet('oui');
      });
      cmd.claviers.forEach(function (oui, j) {
        if (!oui || s.prets[j]) return;
        s.prets[j] = true;
        S.effet('oui');
      });
      if (s.prets[0] && s.prets[1]) {
        s.fin = (s.fin || 0) + cmd.dt;
        if (s.fin > 0.8 && o && o.reprise) aller('carte');
        else if (s.fin > 0.8) aller('histoire', { niveau: 1, humain: 0, joueurs: 2 });
      }
    };
    s.dessiner = function (x) {
      fond(x, DR.Jeu.horloge);
      O.voile(x, 0.5);
      O.grandTitre(x, 'Chacun sa manette', 640, 84, 62);
      [0, 1].forEach(function (c) {
        var a = 130 + c * 540;
        O.panneau(x, a, 170, 480, 400, { fond: DR.CAMPS[c].fonce, bord: s.prets[c] ? '#ffd15c' : DR.CAMPS[c].vif, trait: s.prets[c] ? 8 : 4 });
        O.texte(x, 'Joueur ' + (c + 1) + ' : ' + DR.CAMPS[c].nom, a + 240, 214, { taille: 36, titre: true });
        D.poser(x, D.soldat('cavalier', c, s.prets[c] ? 'marche' : 'pose', s.prets[c] ? Math.floor(s.t * 12) % 6 : -1), a + 230, 470, c ? -1 : 1, 1.9);
        O.texte(x, s.prets[c] ? 'Prêt !' : 'Appuie sur A', a + 240, 520, { taille: 38, titre: true, couleur: s.prets[c] ? '#ffd15c' : '#fff' });
      });
      O.texte(x, 'Au clavier : Espace pour le joueur 1, Entrée pour le joueur 2', 640, 616, { taille: 26, contour: '#00205b' });
      O.aides(x, [['b', 'Revenir']], 640, 672);
    };
    return s;
  };

  /** Code des parents, avant d'effacer une partie. */
  DR.scenes.code = function (o) {
    var v = '', s = { t: 0 };
    s.entrer = function () {
      var l = '1234567890'.split('').map(function (c) { return { t: c, f: function () { if (v.length < 4) v += c; } }; });
      l.push({ t: 'Effacer', f: function () { v = v.slice(0, -1); } }, { t: 'OK', f: function () {
        if (v === '0000') o.fini();
        else if (v) S.effet('non');
        v = '';
      } });
      s.menu = O.menu(l, { x: 290, y: 280, l: 160, h: 90, ecart: 20, colonnes: 4 });
    };
    s.maj = function (cmd) {
      s.t += cmd.dt;
      O.majMenu(s.menu, cmd, o.retour);
    };
    s.dessiner = function (x) {
      fond(x, DR.Jeu.horloge);
      O.voile(x, 0.55);
      O.grandTitre(x, 'Code des parents', 640, 76, 58);
      O.panneau(x, 440, 146, 400, 84, { bord: O.CIEL });
      O.texte(x, v.replace(/./g, '•') + (Math.floor(s.t * 2) % 2 ? '_' : ' '), 640, 190, { taille: 50, titre: true });
      O.dessinerMenu(x, s.menu);
      O.aides(x, [['a', 'Choisir'], ['b', 'Revenir']], 640, 672);
    };
    return s;
  };

  DR.scenes.aide = function () {
    var pages = [
      ['Conquiers la capitale ennemie', [['Choisis une armée, puis où elle va.'], ['Les ports rapportent beaucoup d\'écus.'], ['Tes écus paient des armées et des renforts.'], ['L\'île permet d\'attaquer le navire marchand.']]],
      ['La bataille', [['A : ta troupe attaque. B : tu en changes.'], ['Haches et arcs : tirent loin, frappent de près.'], ['Cavaliers : dirige-les, A charge tout droit.'], ['Catapulte : place la cible, A lance le rocher.']]],
      ['En mer et sur les tours', [['Le fleuve se traverse seulement en bateau.'], ['A tire, B donne un coup d\'éperon.'], ['Gagne en mer, puis débarque et bats la garnison.'], ['Donjon : saute deux fois, évite les rochers.']]],
      ['Les écus', [['Un port ou ta capitale : 4 écus par tour.'], ['Les autres régions : 1 écu. Jour de foire : 6.'], ['16 écus : une armée, ou un renfort où tu veux.'], ['Navire marchand : jusqu\'à 10 écus volés.']]],
      ['Le défi de tir', [['Tu perds, et il te manque des écus ? Défie !'], ['Trois tirs chacun, le plus gros total gagne.'], ['Le viseur bouge tout seul : corrige, puis tire.'], ['Le gagnant prend jusqu\'à 8 écus à l\'autre.']]],
      ['Les chefs', [['Olga et Prudence : troupes plus rapides.'], ['Bjorn et Latasse : troupes plus solides.'], ['Armée battue : son chef est capturé.'], ['Il revient après 3 tours, ou contre 8 écus.']]]
    ], n = 0, s = { t: 0 };
    s.entrer = function () {};
    s.maj = function (cmd) {
      s.t += cmd.dt;
      if (s.t < 0.2) return;
      if (cmd.tous.a || cmd.tous.r || cmd.clics.length) {
        S.effet('oui');
        s.t = 0;
        if (++n >= pages.length) {
          n = pages.length - 1;
          aller('titre');
        }
      } else if (cmd.tous.g && n) n--;
      else if (cmd.tous.b) aller('titre');
    };
    s.dessiner = function (x) {
      fond(x, DR.Jeu.horloge);
      O.voile(x, 0.5);
      O.grandTitre(x, pages[n][0], 640, 84, 58);
      O.panneau(x, 100, 150, 1080, 450);
      pages[n][1].forEach(function (l, i) {
        var y = 212 + i * 108, a = 190;
        if (n === 0) [function () { D.poser(x, D.soldat('tireur', 0, 'pose', 0), a, y + 36, 1, 0.9); }, function () { D.poser(x, D.objet('port'), a, y + 26, 1, 1.4); }, function () { O.ecu(x, a, y, 30); }, function () { D.poser(x, D.objet('ile'), a, y + 30, 1, 1.4); }][i]();
        if (n === 1) [function () { O.panneau(x, a - 34, y - 34, 68, 68, { r: 34, fond: '#0077c8' }); O.texte(x, 'A', a, y + 2, { taille: 44, titre: true }); }, function () { D.poser(x, D.soldat('tireur', 1, 'vise', 0), a, y + 38, 1, 0.95); }, function () { D.poser(x, D.soldat('cavalier', 0, 'charge', 1), a, y + 40, 1, 0.85); }, function () { D.poser(x, D.soldat('cata', 1, 'pose', 0), a, y + 38, 1, 0.9); }][i]();
        if (n === 2) [function () { D.poser(x, D.navire(0, 0), a, y + 36, 1, 0.42); }, function () { D.poser(x, D.navire(1, 0), a, y + 36, 1, 0.42); }, function () { D.poser(x, D.soldat('tireur', 0, 'coup', 0), a, y + 38, 1, 0.95); }, function () { D.poser(x, D.grimpeur(1, 'saut', 0), a, y + 40, 1, 0.95); }][i]();
        if (n === 3) [function () { D.poser(x, D.objet('port'), a, y + 26, 1, 1.4); }, function () { D.poser(x, D.objet('hameau'), a, y + 26, 1, 1.4); }, function () { O.ecu(x, a, y, 30); }, function () { D.poser(x, D.navire(1, 1), a, y + 36, 1, 0.42); }][i]();
        if (n === 4) [function () { D.bouclier(x, a, y, 32, 0); }, function () { [[36, '#f6f1e2'], [27, '#3f8fd8'], [18, '#e0483c'], [8, '#ffd15c']].forEach(function (q) { D.rond(x, a, y, q[0], q[0], q[1], 2); }); }, function () { D.poser(x, D.soldat('tireur', 1, 'vise', 0), a, y + 38, 1, 0.95); }, function () { D.poser(x, D.coffre(), a, y + 16, 1, 1.3); }][i]();
        if (n === 5) DR.Histoire.dessinerPersonnage(x, ['olga', 'bjorn', 'latasse', 'prudence'][i], a, y + 46, 1, 0.31);
        O.texte(x, l[0], 280, y, { taille: 35, aligne: 'left', max: 870 });
      });
      O.aides(x, [['a', n < pages.length - 1 ? 'Suite' : 'Compris !'], ['b', 'Revenir']], 640, 654);
    };
    return s;
  };

  DR.scenes.options = function (o) {
    var m = DR.Jeu.reglages;
    function bascule(nom, cle) {
      return { t: function () { return nom + ' : ' + (m[cle] === false ? 'non' : 'oui'); }, g: function () {
        m[cle] = m[cle] === false;
        DR.Jeu.regler();
      } };
    }
    return ecran({
      titre: 'Options', options: [bascule('Musique', 'musique'), bascule('Bruitages', 'sons'), bascule('Histoire', 'histoire'), { t: 'Exporter les parties', f: DR.Jeu.exporter }, { t: 'Importer des parties', f: DR.Jeu.importer }, { t: 'Effacer une partie', f: DR.Jeu.choisirEffacement }, { t: 'Retour', f: function () { aller(o.retour); } }],
      zone: { x: 370, y: 136, l: 540, h: 64, ecart: 12 }, retour: function () { aller(o.retour); }
    });
  };

  DR.scenes.medailles = function (o) {
    var acquis = DR.Jeu.medaillesDe(DR.Jeu.joueur.id), s = { t: 0 };
    s.entrer = function () {};
    s.maj = function (cmd) {
      s.t += cmd.dt;
      if (s.t > 0.2 && (cmd.tous.a || cmd.tous.b || cmd.clics.length)) o.retour();
    };
    s.dessiner = function (x) {
      fond(x, DR.Jeu.horloge);
      O.voile(x, 0.55);
      O.grandTitre(x, 'Médailles de ' + DR.Jeu.joueur.nom, 640, 76, 56);
      Object.keys(DR.MEDAILLES).forEach(function (k, i) {
        var a = 90 + (i % 2) * 560, y = 128 + Math.floor(i / 2) * 86, oui = acquis.indexOf(k) >= 0;
        x.globalAlpha = oui ? 1 : 0.55;
        O.panneau(x, a, y, 540, 76, { bord: oui ? '#ffd15c' : undefined });
        D.rond(x, a + 54, y + 38, 27, 27, oui ? '#ffd15c' : '#5f7396', 3);
        O.texte(x, oui ? '★' : '?', a + 54, y + 41, { taille: 35, couleur: '#7a3410' });
        O.texte(x, DR.MEDAILLES[k][0], a + 100, y + 26, { taille: 30, titre: true, aligne: 'left' });
        O.texte(x, DR.MEDAILLES[k][1], a + 100, y + 55, { taille: 24, aligne: 'left', couleur: '#dcebfb', max: 415 });
        x.globalAlpha = 1;
      });
      O.aides(x, [['a', 'Continuer']], 640, 672);
    };
    return s;
  };

  /** Pause, posée par-dessus la partie. */
  DR.creerPause = function (fermer) {
    if (DR.Jeu.partie.entrainement) return DR.Entrainement.pause(fermer);
    var e = DR.Jeu.partie, l = [
      { t: 'Reprendre', f: fermer },
      { t: function () { return 'Batailles : ' + (e.batailles ? 'je joue' : 'automatiques'); }, g: function () { e.batailles = !e.batailles; } },
      { t: function () { return 'Donjons et raids : ' + (e.raids ? 'je joue' : 'automatiques'); }, g: function () { e.raids = !e.raids; } },
      { t: function () { return 'Musique : ' + (DR.Jeu.reglages.musique === false ? 'non' : 'oui'); }, g: function () { DR.Jeu.reglages.musique = DR.Jeu.reglages.musique === false; DR.Jeu.regler(); } },
      { t: 'Recommencer cette partie', f: function () { fermer(); DR.Jeu.recommencer(); } },
      { t: 'Changer de joueur', f: function () { fermer(); DR.Jeu.quitterPartie(); DR.Jeu.quiJoue(); } },
      { t: 'Quitter', f: function () { DR.Jeu.quitter(); } }
    ];
    return O.menu(l, { x: 370, y: 140, l: 540, h: 64, ecart: 12 });
  };
  DR.dessinerPause = function (x, m) {
    O.voile(x, 0.68);
    O.grandTitre(x, 'Pause', 640, 78, 64);
    O.dessinerMenu(x, m);
    O.aides(x, [['a', 'Choisir'], ['b', 'Reprendre']], 640, 690);
  };

  DR.scenes.fin = function (o) {
    var s = { t: 0, p: [] }, g = o.gagnant, bien = o.bien;
    s.entrer = function () {
      S.jouer('');
      S.effet(bien ? 'victoire' : 'defaite');
      s.fond = F.champ(g ? 'verger' : 'prairie', 11).c;
      var l = [];
      if (bien) l.push({ t: 'Rejouer', f: DR.Jeu.recommencer });
      else {
        if (o.retour) l.push({ t: 'Revenir en arrière', s: 'Reprendre 3 tours plus tôt', f: DR.Jeu.remonter });
        l.push({ t: 'Revanche !', f: DR.Jeu.recommencer });
      }
      l.push({ t: 'Mes médailles', f: function () { aller('medailles', { retour: function () { aller('fin', o); } }); } }, { t: 'Changer de jeu', f: DR.Jeu.quitter });
      s.menu = O.menu(l, { x: 740, y: 330, l: 440, h: 74, ecart: 16 });
    };
    s.maj = function (cmd) {
      s.t += cmd.dt;
      O.majParticules(s.p, cmd.dt);
      if (bien && Math.random() < 0.35) O.eclat(s.p, 4, { x: Math.random() * 1280, y: -10, v: 40, angle: 1.57, g: 90, vie: 4, r: 9, c: ['#ffd15c', DR.CAMPS[g].clair, '#fff', DR.CAMPS[g].vif], forme: 'papier' });
      if (s.t > 0.7) O.majMenu(s.menu, cmd);
    };
    s.dessiner = function (x) {
      x.drawImage(s.fond, 0, 0, 1280, 720);
      [['cavalier', 180, 560, 1.5], ['tireur', 330, 600, 1.7], ['tireur', 90, 640, 1.7], ['cata', 520, 640, 1.4]].forEach(function (u, i) {
        var y = u[2] - Math.abs(Math.sin(s.t * 5 + i)) * (u[0] === 'cata' ? 0 : 20);
        D.ombre(x, u[1], u[2], 46, 13);
        D.poser(x, D.soldat(u[0], g, 'pose', u[0] === 'cavalier' ? -1 : 0), u[1], y, 1, u[3]);
      });
      O.dessinerParticules(x, s.p);
      O.grandTitre(x, 'Victoire des ' + DR.CAMPS[g].nom + ' !', 640, 90, 78);
      O.texte(x, o.texte, 640, 164, { taille: 34, titre: true, contour: '#00205b', max: 1200 });
      O.panneau(x, 60, 214, 560, 190);
      o.lignes.forEach(function (l, i) {
        O.texte(x, l[0], 90, 256 + i * 54, { taille: 30, aligne: 'left' });
        O.texte(x, l[1], 590, 256 + i * 54, { taille: 34, titre: true, aligne: 'right', couleur: '#ffd15c' });
      });
      if (o.nouvelles.length) O.texte(x, 'Nouvelle médaille : ' + o.nouvelles.map(function (k) { return DR.MEDAILLES[k][0]; }).join(', '), 960, 270, { taille: 32, titre: true, couleur: '#ffd15c', contour: '#3b1608', max: 560 });
      if (!bien && o.retour && DR.Jeu.raconte()) {
        DR.Histoire.dessinerPersonnage(x, 'cornelius', 690, 330, 1, 0.42);
        DR.Histoire.bulle(x, 'Psst. Pour un biscuit, je te ramène trois tours en arrière.', '', 760, 206, 470, 29);
      }
      O.dessinerMenu(x, s.menu);
    };
    return s;
  };
})();
