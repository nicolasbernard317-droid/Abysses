/**
 * 14_Histoire - v1.8 - 29/12/2026
 * L'affaire du Grand Cor : personnages, scènes à bulles, coupable de la partie, chèvre de la carte et petites phrases.
 * Dans la partie : histoire = { coupable: 0 à 2, vues: [scènes déjà montrées], tour: tour de la dernière scène }.
 */
(function () {
  var DR = window.DR, D = DR.Dessin, O = DR.Outils, F = DR.Decors, S = DR.Son, R = DR.Regles, TRAIT = '#20202c';
  DR.versions['14_Histoire'] = '1.8';
  DR.scenes = DR.scenes || {};
  var H = DR.Histoire = {}, TOPAZE = 0, CORBEAU = 1, CHEVRE = 2;
  function hasard(l) { return l[Math.floor(Math.random() * l.length)]; }

  H.NOMS = { olga: 'Olga Grelotte', bjorn: 'Bjorn Tangue', latasse: 'Sir Archibald Latasse', prudence: 'Prudence Millepieds', cornelius: 'Cornélius', topaze: 'Madame Topaze', biscotte: 'Biscotte' };

  // Petites phrases, tirées au hasard. Elles ne changent rien au jeu
  var PHRASES = {
    banquet: ['Le cuisinier a dit : encore une petite part.', 'Concours de saucisses. Tout le monde a gagné.'],
    foire: ['Biscotte a gagné le concours de beauté.', 'Lancer de bottes : record battu, botte perdue.'],
    brume: ['Bjorn a salué un rocher pendant une heure.', 'Deux navires se sont excusés sans se voir.'],
    'prison olga': ['Elle demande une couverture.', 'Elle demande un sixième bonnet.'],
    'prison bjorn': ['Il a le mal de mer dans sa cellule.'],
    'prison latasse': ['Il exige du thé.', 'Il trouve la cellule charmante.'],
    'prison prudence': ['Elle note tous leurs secrets.'],
    renfort: ['Ils s\'étaient trompés de rive.', 'Ils finissaient leur soupe.'],
    'Bataille gagné': ['Biscotte a mangé leur drapeau.', 'Ils ont oublié une botte.'],
    'Bataille perdu': ['On n\'a pas perdu, on recule en avant.', 'On reviendra. Après le goûter.'],
    'Combat en mer gagné': ['Bjorn n\'a rien vu, il avait les yeux fermés.'],
    'Combat en mer perdu': ['Le bateau a une fuite. Enfin, une grande.'],
    'Donjon gagné': ['La clé était sous le paillasson.'],
    'Donjon perdu': ['Ils avaient fermé à clé.'],
    'Défi gagné': ['La cible demande à changer de métier.', 'Biscotte applaudit avec les cornes.', 'Même la cible n\'a rien vu venir.'],
    'Défi perdu': ['Le vent a triché.', 'La cible a bougé. Si, si.', 'C\'était un échauffement.'],
    'tir raté': ['Biscotte l\'a échappé belle !', 'Un nuage a été touché.', 'À côté ! La cible ricane.', 'Pauvre buisson !'],
    'Poursuite gagné': ['Madame Topaze demande un reçu.']
  };
  PHRASES['Poursuite perdu'] = PHRASES['Poursuite gagné'];
  H.phrase = function (quoi) { return PHRASES[quoi] ? hasard(PHRASES[quoi]) : ''; };
  var CRIS = [['Mon casque !', 'Il fait froid !', 'Pas la barbe !'], ['Shocking !', 'Et mon thé ?', 'Après vous !']], TOUS = ['Au secours !', 'Je rentre !', 'Aïe !', 'Maman !', 'On se replie !'];
  H.cri = function (camp) { return hasard(TOUS.concat(CRIS[camp])); };
  H.criMer = function () { return hasard(['À l\'eau !', 'J\'ai pied !', 'Non, j\'ai pas pied !']); };

  // Scènes : trois bulles au plus, une idée par bulle
  var INDICES = [
    'Chef ! Une facture : 200 casques à cornes et 200 casques sans cornes !',
    'Chef ! Une plume noire est collée sur la lettre !',
    'Chef ! La lettre est toute mâchouillée !'
  ], FAUX = [
    [['latasse', 'Cornélius, vous vendez nos secrets aux deux camps. Au cachot !'], ['cornelius', 'Les secrets, oui. Le Cor, non ! Je veux un mot d\'excuse.'], ['prudence', 'C\'est noté : ce n\'est pas lui.']],
    [['olga', 'Madame Topaze, vous vendez des casques aux deux camps. Au cachot !'], ['topaze', 'Fouillez mon bateau ! Et je veux un mot d\'excuse.'], ['bjorn', 'J\'ai tout fouillé, chef. Enfin, un peu. J\'avais le mal de mer.']],
    [['prudence', 'Bjorn a de la paille dans la barbe. Il y en avait sous le Cor !'], ['bjorn', 'Je faisais la sieste à l\'étable ! Je veux un mot d\'excuse.'], ['olga', '« Pardon Bjorn. Signé : Olga. » Voilà. Au suivant !']]
  ], AVEUX = [
    [['topaze', 'Bon, d\'accord. J\'ai caché le Cor pour vendre des casques. Je vous fais un prix d\'ami ?'], ['prudence', 'Je l\'avais noté le troisième jour. Page 12.']],
    [['cornelius', 'C\'était moi. Le Cor me réveillait chaque année ! Je voulais faire la grasse matinée.'], ['prudence', 'Je l\'avais noté le troisième jour. Page 12.']],
    [['biscotte', 'Bêêê ! (Le Grand Cor est sur sa tête. Depuis le début.)'], ['cornelius', 'Elle passait sur la carte tous les jours. Personne n\'a rien dit.']]
  ];
  var SCENES = {
    lettre: function () {
      return [['olga', 'Une lettre ! « C\'est l\'autre rive. » Ce sont les Anglais !'], ['latasse', 'Une lettre ! « C\'est l\'autre rive. » Ce sont les Vikings !'], ['cornelius', 'Tiens. C\'est la même écriture. Je dis ça pour un biscuit.']];
    },
    indice: function (e, h) {
      var viking = e.joueurs === 2 ? h.coupable === CORBEAU : e.humain === 0;
      return [[viking ? 'bjorn' : 'prudence', INDICES[h.coupable]], viking ? ['olga', 'Pas le temps, j\'ai froid. À l\'attaque !'] : ['latasse', 'Plus tard, très chère. C\'est l\'heure du thé.'], ['biscotte', 'Bêêê. (Elle vient de manger l\'indice.)']];
    },
    ile: function () {
      return [['cornelius', 'Les pierres de l\'île parlent : « Qui souffle seul dans le Cor… » La suite est cassée.'], ['olga', 'Qui souffle seul… a froid ! C\'est clair.'], ['latasse', 'Qui souffle seul… refroidit son thé. C\'est limpide.']];
    },
    faux: function (e, h) { return FAUX[h.coupable]; },
    verite: function (e, h) { return [[e.fini && e.fini.gagnant ? 'olga' : 'latasse', 'Bien joué ! J\'avais la fin du message : « …n\'entend que lui-même. »']].concat(AVEUX[h.coupable]); },
    secret: function () {
      return [['cornelius', 'Tu as démasqué les trois coupables. Voici le secret des pierres.'], ['prudence', 'Les fondateurs des deux rives étaient frère et sœur, fâchés pour une part de tarte !'], ['cornelius', 'La recette était au dos des pierres. Depuis mille ans.']];
    },
    sommeil: function () {
      return [['cornelius', 'Tour 25. Plus personne n\'attaque. Tout le monde s\'est endormi.'], ['biscotte', 'POUÊÊÊT ! (Elle a soufflé dans le Grand Cor.)'], ['bjorn', 'Debout ! On compte les régions !']];
    },
    banquet: function () {
      return [['olga', 'Banquet pour les deux rives ! J\'enlève mes bonnets. Il y en avait onze.'], [hasard(['bjorn', 'latasse']), ''], ['cornelius', 'Chut… Un autre cor répond, très loin dans la brume. Il y a une troisième rive ?']].map(function (b) {
        return b[1] ? b : [b[0], b[0] === 'bjorn' ? 'Pas de soupe pour moi. Elle bouge. J\'ai le mal de mer.' : 'Du thé pour tout le monde. Et pour la chèvre.'];
      });
    }
  };
  H.SCENES = Object.keys(SCENES);

  /** L'histoire d'une partie. Une partie d'avant cette version en reçoit une. */
  H.de = function (e) {
    if (!e.histoire) {
      // D'abord les coupables que le joueur n'a pas encore trouvés
      var vus = DR.Jeu.coupables(), l = [TOPAZE, CORBEAU, CHEVRE].filter(function (c) { return vus.indexOf(c) < 0; });
      e.histoire = { coupable: hasard(l.length ? l : [TOPAZE, CORBEAU, CHEVRE]), vues: [], tour: 0 };
    }
    return e.histoire;
  };
  function marquer(h, nom, tour) {
    h.vues.push(nom);
    h.tour = tour;
  }
  /** Scène à montrer au début de ce tour, ou rien. Jamais deux dans le même tour, jamais deux fois la même. */
  H.duTour = function (e, humain) {
    if (!DR.Jeu.raconte()) return '';
    var h = H.de(e), nom = [['lettre', true], ['indice', e.tour >= 3 && humain], ['ile', humain && (e.prop[R.ILE] >= 0 || e.tour >= 5)], ['faux', e.tour >= 7 && humain]].filter(function (s) { return s[1] && h.vues.indexOf(s[0]) < 0; })[0];
    if (!nom || h.tour === e.tour) return '';
    marquer(h, nom[0], e.tour);
    return nom[0];
  };
  /** Scènes de fin. trouves : coupables déjà démasqués par ce joueur, celui-ci compris. */
  H.deFin = function (e, bien, secret) {
    if (!DR.Jeu.raconte()) return [];
    var l = e.fini.raison === 'regions' ? ['sommeil'] : bien ? ['verite'] : [];
    if (bien && secret) l.push('secret');
    return bien ? l.concat('banquet') : l;
  };

  // Dessins : bustes de 260 sur 300, posés en bas au milieu, tournés vers la droite
  function oeil(x, a, b, r) {
    D.rond(x, a, b, r, r * 1.25, TRAIT, 0);
    D.rond(x, a + r * 0.35, b - r * 0.4, r * 0.35, r * 0.4, '#fff', 0);
  }
  function courbe(x, p, couleur, trait) {
    x.beginPath();
    x.moveTo(p[0], p[1]);
    for (var i = 2; i < p.length; i += 4) x.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]);
    if (couleur) {
      x.fillStyle = couleur;
      x.fill();
    }
    x.lineWidth = trait || 5;
    x.strokeStyle = TRAIT;
    x.stroke();
  }
  function epaules(x, a, b, l) { courbe(x, [-l, 4, -l, -78, -48, -92, 0, -106, 48, -92, l, -78, l, 4, 0, 10, -l, 4], D.degrade(x, -l, -90, l, 0, a, b)); }
  function visage(x, a, b) { D.rond(x, 0, -150, 56, 60, D.degrade(x, -50, -200, 50, -100, a || '#ffdcb8', b || '#e8a878'), 5); }
  function grandCor(x) {
    courbe(x, [-46, 0, -10, 34, 40, -8, 52, -22, 44, -44, 66, -40, 84, -14, 66, 10, 30, 52, -40, 34, -46, 0], D.degrade(x, -40, -30, 60, 40, '#fff0c4', '#c98b46'), 4);
    D.membre(x, [6, 13, 16, 30], '#e4b33c', 6);
    D.rond(x, 68, -15, 10, 24, '#7a4a24', 4, -0.45);
  }
  var PORTRAITS = {
    olga: function (x, n) {
      epaules(x, '#3fc6c4', '#12797c', 92);
      courbe(x, [-70, -80, -40, -116, 0, -112, 40, -116, 70, -80, 0, -58, -70, -80], '#d9b98c');
      [-1, 1].forEach(function (c) { D.membre(x, [c * 52, -140, c * 66, -100, c * 58, -52], '#eba93a', 20); D.membre(x, [c * 64, -72, c * 54, -68], '#c8283c', 6); });
      visage(x);
      D.rond(x, 34, -134, 12, 7, 'rgba(255,90,90,.5)', 0);
      D.rond(x, 50, -146, 11, 9, '#f28a7a', 3);
      oeil(x, 6, -160, 6); oeil(x, 34, -160, 6);
      D.membre(x, [-6, -178, 14, -172], '#b9741a', 5); D.membre(x, [28, -172, 44, -178], '#b9741a', 5);
      courbe(x, [8, -122, 24, -110, 40, -124], '#fff', 4);
      // Un bonnet de plus à chaque scène
      ['#c8283c', '#2f7fd0', '#e0a21c', '#7a4fb0', '#2f9a58', '#e0709a'].slice(0, n).forEach(function (c, i) {
        var y = -184 - i * 11;
        courbe(x, [-56, y, -52, y - 46, 0, y - 46, 52, y - 46, 56, y, 0, y - 18, -56, y], c, 4);
      });
      var h = -188 - n * 11;
      courbe(x, [-50, h, -46, h - 44, 0, h - 46, 46, h - 44, 50, h, 0, h - 16, -50, h], D.degrade(x, -40, h - 40, 40, h, '#eef4f8', '#76869a'));
      D.membre(x, [-50, h, 0, h - 9, 50, h], '#d9a441', 7);
    },
    bjorn: function (x) {
      epaules(x, '#8a6a48', '#4f3a26', 116);
      visage(x, '#e9efbf', '#a9bf7c');
      courbe(x, [-56, -150, -70, -50, 6, -36, 82, -50, 58, -146, 40, -112, 20, -130, -20, -108, -56, -150], D.degrade(x, 0, -150, 0, -40, '#d2641e', '#8a3410'));
      D.membre(x, [-30, -78, -38, -58], '#f0d469', 4); D.membre(x, [30, -84, 44, -66], '#f0d469', 4);
      D.rond(x, 32, -142, 13, 10, '#c2cf8a', 4);
      oeil(x, 4, -164, 5); oeil(x, 36, -164, 5);
      D.membre(x, [-10, -184, 12, -178], '#8a3410', 7); D.membre(x, [28, -178, 48, -186], '#8a3410', 7);
      courbe(x, [2, -112, 10, -120, 18, -112, 26, -104, 34, -112], null, 4);
      courbe(x, [-62, -176, -60, -238, 0, -242, 60, -238, 62, -176, 0, -196, -62, -176], D.degrade(x, -50, -230, 50, -180, '#dfe7ee', '#66758a'));
      [-1, 1].forEach(function (c) { courbe(x, [c * 56, -204, c * 96, -206, c * 92, -256, c * 74, -232, c * 50, -226], '#fff0c4', 4); });
      D.membre(x, [-62, -178, 0, -192, 62, -178], '#b9803a', 8);
    },
    latasse: function (x) {
      epaules(x, '#e8485a', '#8a1528', 90);
      D.forme(x, [-26, -98, 26, -98, 12, -60, 0, -72, -12, -60], '#fff', 4);
      visage(x);
      oeil(x, 4, -158, 5.5); oeil(x, 36, -158, 5.5);
      D.rond(x, 36, -158, 17, 17, null, 4);
      D.membre(x, [52, -150, 58, -110], '#e4b33c', 2);
      D.membre(x, [-6, -180, 12, -182], '#6a6f7c', 5); D.membre(x, [28, -186, 46, -182], '#6a6f7c', 5);
      D.rond(x, 48, -140, 10, 9, '#f0b284', 4);
      courbe(x, [20, -128, 4, -140, -26, -112, -2, -112, 20, -122, 44, -110, 68, -112, 42, -140, 20, -128], '#8d93a2', 4);
      courbe(x, [-60, -176, -58, -236, 0, -240, 58, -236, 60, -176, 0, -192, -60, -176], D.degrade(x, -50, -230, 50, -180, '#f4f8fb', '#7d8ca0'));
      courbe(x, [-8, -236, -30, -286, -78, -262, -44, -252, -24, -226], '#ff6a78', 4);
      // Sa tasse, toujours à la main
      D.membre(x, [66, -34, 88, -58], '#8a1528', 20);
      courbe(x, [72, -92, 74, -58, 96, -58, 118, -58, 120, -92, 96, -86, 72, -92], '#fff', 4);
      D.rond(x, 122, -78, 8, 9, null, 5);
      D.membre(x, [86, -104, 90, -116], 'rgba(255,255,255,.8)', 3); D.membre(x, [102, -104, 106, -120], 'rgba(255,255,255,.8)', 3);
    },
    prudence: function (x) {
      epaules(x, '#d23a4c', '#7c1022', 80);
      courbe(x, [-62, -90, -88, -230, 6, -226, 70, -220, 56, -120, 60, -84, -62, -90], D.degrade(x, -60, -220, 50, -90, '#e8485a', '#8a1528'));
      D.rond(x, 8, -150, 47, 52, D.degrade(x, -40, -200, 50, -100, '#ffdcb8', '#e8a878'), 4);
      courbe(x, [-38, -166, -20, -206, 18, -200, 50, -192, 54, -166, 24, -184, -38, -166], '#7a4a24', 4);
      oeil(x, 10, -152, 5.5); oeil(x, 38, -152, 5.5);
      D.rond(x, 10, -152, 14, 14, null, 3.5); D.rond(x, 40, -152, 13, 14, null, 3.5);
      courbe(x, [14, -118, 28, -110, 40, -122], null, 4);
      courbe(x, [-30, -212, -60, -274, -92, -258, -64, -238, -42, -204], '#ffd75e', 4);
      // Son carnet
      x.save(); x.translate(76, -46); x.rotate(0.15);
      D.boite(x, -28, -36, 56, 70, 6); x.fillStyle = '#fff6da'; x.fill(); x.lineWidth = 5; x.strokeStyle = TRAIT; x.stroke();
      [-20, -6, 8, 20].forEach(function (y, i) { D.membre(x, [-16, y, i === 3 ? 0 : 16, y], '#7a93b8', 1.5); });
      x.restore();
    },
    cornelius: function (x) {
      courbe(x, [-86, 4, -104, -90, -44, -140, 0, -160, 40, -130, 82, -70, 62, 4, 0, 12, -86, 4], D.degrade(x, -80, -150, 70, 0, '#4b5470', '#171b29'));
      courbe(x, [-70, -84, -110, -30, -96, 4, -50, -16, -30, -70], '#262c40', 4);
      D.rond(x, 6, -170, 54, 50, D.degrade(x, -40, -215, 50, -130, '#535d7c', '#1c2133'), 5);
      [-20, -4, 12].forEach(function (a) { D.membre(x, [a, -214, a - 14, -240], '#262c40', 6); });
      courbe(x, [44, -190, 96, -186, 124, -156, 88, -154, 44, -150], '#f0a92e');
      courbe(x, [46, -156, 78, -150, 98, -148, 74, -138, 46, -146], '#c97f16', 4);
      D.rond(x, 26, -182, 15, 17, '#fff', 4); oeil(x, 30, -181, 6);
      D.membre(x, [8, -204, 38, -198], '#171b29', 6);
      D.forme(x, [-26, -122, 6, -108, -26, -92], '#c8283c', 4); D.forme(x, [38, -122, 6, -108, 38, -92], '#c8283c', 4);
    },
    topaze: function (x) {
      epaules(x, '#f0b83c', '#b0701a', 92);
      D.forme(x, [-30, -96, 30, -96, 0, -52], '#fff6da', 4);
      [-24, -8, 8, 24].forEach(function (a, i) { D.rond(x, a, -86 + (i === 1 || i === 2 ? 8 : 0), 7, 7, '#3fc6c4', 3); });
      courbe(x, [-50, -196, -96, -140, -62, -88, -30, -100, -44, -150], '#4a2440');
      visage(x, '#e9b98c', '#b97a4e');
      oeil(x, 6, -158, 6); oeil(x, 36, -158, 6);
      D.membre(x, [-6, -178, 14, -186], '#4a2440', 5); D.membre(x, [28, -186, 46, -178], '#4a2440', 5);
      courbe(x, [4, -128, 24, -102, 46, -132, 26, -122, 4, -128], '#c8283c', 4);
      D.rond(x, 40, -114, 3, 3, '#ffd15c', 0);
      D.rond(x, -52, -124, 9, 9, '#ffd15c', 4);
      courbe(x, [-92, -186, -40, -204, 0, -200, 44, -204, 92, -190, 60, -262, 4, -254, -56, -266, -92, -186], D.degrade(x, 0, -260, 0, -190, '#7a4fb0', '#452a70'));
      D.membre(x, [-78, -194, 0, -210, 78, -196], '#ffd15c', 6);
      courbe(x, [-40, -236, -66, -292, -112, -270, -76, -256, -52, -226], '#3fc6c4', 4);
    },
    biscotte: function (x, n, cor) {
      courbe(x, [-96, 4, -110, -86, -40, -96, 30, -104, 56, -70, 72, -30, 56, 4, -20, 10, -96, 4], D.degrade(x, 0, -100, 0, 0, '#ffffff', '#cfd3dc'));
      courbe(x, [-36, -96, -30, -190, 24, -206, 74, -204, 100, -150, 112, -118, 76, -108, 40, -104, 30, -70, 0, -60, -36, -96], D.degrade(x, 0, -200, 0, -80, '#ffffff', '#d8dbe3'));
      courbe(x, [-14, -178, -66, -186, -76, -152, -44, -146, -10, -156], '#f0c9b4', 4);
      D.rond(x, 92, -132, 7, 5, '#e8a0a0', 3);
      courbe(x, [70, -112, 80, -104, 96, -112], null, 4);
      oeil(x, 44, -164, 7);
      courbe(x, [54, -104, 60, -72, 76, -56, 78, -84, 80, -106], '#e9e4d6', 4);
      if (cor) {
        x.save(); x.translate(14, -216); x.scale(0.95, 0.95); grandCor(x); x.restore();
      } else [[0, -14], [26, 12]].forEach(function (c) { courbe(x, [c[0], -198, c[0] - 6, -240, c[0] - 34, -250, c[0] + 10, -250, c[0] + 18, -200], '#c9a26a', 4); });
    }
  };
  function portrait(qui, n, cor) {
    return D.image(['p', qui, qui === 'olga' ? n : 0, qui === 'biscotte' && cor ? 1 : 0].join('-'), 290, 340, 145, 328, function (x) { PORTRAITS[qui](x, n, cor); });
  }
  H.portrait = portrait;
  H.dessinerPersonnage = function (x, qui, px, py, sens, taille) { D.poser(x, portrait(qui, 1, false), px, py, sens, taille); };

  // Biscotte traverse le bas de la carte, une rive après l'autre
  function chevreEn(t) {
    var tour = Math.floor(t / 26), k = (t % 26 - 7) / 15;
    if (k < 0 || k > 1) return null;
    return { x: tour % 2 ? 1200 - 490 * k : 80 + 490 * k, y: 636, sens: tour % 2 ? -1 : 1 };
  }
  H.chevre = chevreEn;
  H.dessinerChevre = function (x, e, t, contente) {
    var p = chevreEn(t);
    if (!p) return;
    var saut = Math.abs(Math.sin(t * 7)) * (contente > 0 ? 16 : 4);
    D.ombre(x, p.x, p.y, 20, 6);
    D.poser(x, D.image('chevre' + (H.de(e).coupable === CHEVRE ? 1 : 0), 120, 110, 60, 100, function (y) {
      var g = D.degrade(y, 0, -60, 0, -10, '#ffffff', '#cfd3dc');
      [-24, -12, 14, 24].forEach(function (a) { D.membre(y, [a, -18, a, -2], '#efeadf', 6); });
      D.rond(y, 0, -32, 34, 19, g, 3);
      D.membre(y, [-32, -40, -42, -50], '#fff', 6);
      D.rond(y, 36, -54, 17, 13, g, 3, 0.35);
      D.membre(y, [22, -58, 12, -54], '#f0c9b4', 5);
      D.membre(y, [44, -42, 44, -32], '#e9e4d6', 4);
      D.rond(y, 40, -57, 2.6, 3, TRAIT, 0);
      if (H.de(e).coupable === CHEVRE) {
        y.save(); y.translate(28, -74); y.scale(0.5, 0.5); grandCor(y); y.restore();
      } else { D.membre(y, [28, -66, 22, -80], '#c9a26a', 4); D.membre(y, [36, -67, 32, -82], '#c9a26a', 4); }
    }), p.x, p.y - saut, p.sens, 0.72);
    if (contente > 0) O.texte(x, 'Bêêê !', p.x, p.y - 84, { taille: 26, titre: true, contour: TRAIT });
  };
  /** Le joueur salue la chèvre : à l'endroit touché, ou n'importe où avec B. */
  H.saluer = function (t, p) {
    var c = chevreEn(t);
    if (!c || p && Math.hypot(c.x - p.x, c.y - 26 - p.y) > 58) return false;
    S.effet('bele');
    DR.Jeu.medaille('chevre', DR.Jeu.partie.camp);
    return true;
  };

  /** Coupe un texte en lignes. */
  function lignes(x, texte, taille, largeur) {
    var l = [], ligne = '';
    x.font = '800 ' + taille + 'px Nunito,"Segoe UI",Roboto,sans-serif';
    texte.replace(/ ([!?:»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').split(' ').forEach(function (m) {
      if (ligne && x.measureText(ligne + ' ' + m).width > largeur) {
        l.push(ligne);
        ligne = m;
      } else ligne += (ligne ? ' ' : '') + m;
    });
    return l.concat(ligne);
  }
  H.lignes = lignes;
  /** Bulle au-dessus d'un personnage. */
  H.bulle = function (x, texte, nom, a, b, l, taille, pointe) {
    var t = lignes(x, texte, taille, l - 60), pas = taille * 1.22, h = t.length * pas + (nom ? 78 : 36);
    function contour() {
      D.boite(x, a, b, l, h, 26);
      x.lineWidth = 6;
      x.strokeStyle = TRAIT;
      x.stroke();
      if (!pointe) return;
      x.beginPath();
      x.moveTo(pointe.x - 24, b + h - 3);
      x.lineTo(pointe.x, pointe.y);
      x.lineTo(pointe.x + 24, b + h - 3);
      x.stroke();
    }
    contour();
    x.fillStyle = '#fffdf4';
    x.fill();
    D.boite(x, a, b, l, h, 26);
    x.fill();
    if (nom) O.texte(x, nom, a + 30, b + 36, { taille: 28, titre: true, aligne: 'left', couleur: '#0077c8' });
    t.forEach(function (s, i) { O.texte(x, s, a + 30, b + (nom ? 60 : 18) + pas * (i + 0.5), { taille: taille, aligne: 'left', couleur: '#00205b' }); });
    return h;
  };

  var PASSER = { x: 1040, y: 650, l: 220, h: 54 };
  /** Écran d'histoire. o : scenes (noms), suite (que faire après). */
  DR.scenes.recit = function (o) {
    var e = DR.Jeu.partie, h = H.de(e), bulles = [], n = 0, s = { t: 0, total: 0 }, bonnets, places = {};
    o.scenes.forEach(function (nom) { bulles.push.apply(bulles, SCENES[nom](e, h).map(function (b) { return { scene: nom, qui: b[0], texte: b[1] }; })); });
    bonnets = Math.min(6, Math.max(1, h.vues.length));
    s.bulles = bulles;
    s.numero = function () { return n; };
    function placer() {
      // Les personnages de la scène en cours, dans l'ordre où ils parlent
      var l = [];
      bulles.forEach(function (b) { if (b.scene === bulles[n].scene && l.indexOf(b.qui) < 0) l.push(b.qui); });
      places = {};
      l.forEach(function (q, i) { places[q] = l.length === 1 ? 640 : 230 + i * 820 / (l.length - 1); });
    }
    function parler() {
      var b = bulles[n];
      s.t = 0;
      placer();
      S.effet(b.qui === 'biscotte' ? (b.scene === 'sommeil' ? 'cor' : 'bele') : b.qui === 'cornelius' ? 'croa' : 'menu');
      if (b.scene === 'banquet' && b.qui === 'cornelius') S.effet('loin');
    }
    s.entrer = function () {
      S.jouer('carte');
      F.carte();
      parler();
    };
    s.maj = function (cmd) {
      s.t += cmd.dt;
      s.total += cmd.dt;
      if (s.fini || s.t < 0.3) return;
      var passe = cmd.tous.b || cmd.clics.some(function (p) { return p.x > PASSER.x - 8 && p.y > PASSER.y - 8; });
      if (!passe && !cmd.tous.a && !cmd.clics.length) return;
      if (passe || n >= bulles.length - 1) {
        s.fini = true;
        S.effet('oui');
        o.suite();
        return;
      }
      n++;
      parler();
    };
    s.dessiner = function (x) {
      var b = bulles[n], cor = h.coupable === CHEVRE || b.scene === 'sommeil';
      x.drawImage(F.carte(), -90, -60, 1480, 833);
      O.voile(x, b.scene === 'banquet' || b.scene === 'verite' ? 0.3 : 0.5);
      x.fillStyle = 'rgba(0,14,44,.55)';
      x.fillRect(0, 610, 1280, 110);
      Object.keys(places).forEach(function (q) {
        var parle = q === b.qui, k = parle ? 1.12 : 0.92, saut = parle ? Math.abs(Math.sin(s.t * 7)) * 9 * Math.max(0, 1 - s.t / 1.6) : 0;
        x.globalAlpha = parle ? 1 : 0.75;
        D.poser(x, portrait(q, bonnets, cor), places[q], 640 - saut + (parle ? 0 : 6), places[q] > 700 ? -1 : 1, k);
        x.globalAlpha = 1;
      });
      var l = 900, a = DR.borner(places[b.qui] - l / 2, 40, 1240 - l);
      H.bulle(x, b.texte, H.NOMS[b.qui], a, 40, l, 40, { x: places[b.qui], y: 272 });
      O.aides(x, [['a', n < bulles.length - 1 ? 'Suite' : 'Continuer']], 640, 677);
      O.panneau(x, PASSER.x, PASSER.y, PASSER.l, PASSER.h, { r: 14 });
      O.texte(x, O.touche('b') + ' : passer', PASSER.x + PASSER.l / 2, PASSER.y + 29, { taille: 26, max: PASSER.l - 20 });
    };
    return s;
  };
})();
