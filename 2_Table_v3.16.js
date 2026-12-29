/**
 * 2_Table - v3.16 - 29/12/2026
 * Plateau « Abysses » et réglages.
 */
(function (racine) {
  var F = racine.Flipper = racine.Flipper || {};
  F.versions = F.versions || {};
  F.versions.table = '3.16';
  F.BORNES = {
    gravite: [600, 2000, 10, 'Pente de la table', 'Plus haut : la bille redescend plus vite'],
    puissance: [16, 44, 0.5, 'Force des batteurs', 'Plus haut : tirs plus rapides'],
    exigence: [0, 0.8, 0.01, 'Exigence de frappe', 'Plus haut : une bille mal touchée part mollement'],
    elanGarde: [0.4, 0.95, 0.01, 'Élan sur batteur levé', 'Plus haut : la bille remonte et saute plus facilement'],
    rebond: [0.5, 1.3, 0.01, 'Rebond', 'Plus haut : caoutchoucs plus vifs'],
    bumper: [300, 1600, 10, 'Force des bumpers', 'Renvoi des trois champignons'],
    sling: [200, 1400, 10, 'Force des triangles', 'Renvoi des élastiques au-dessus des batteurs']
  };
  F.plateau = 'croisee';
  var RAD = Math.PI / 180;
  /** Outils de dessin d'un plateau. */
  function atelier() {
    var murs = [], t = { largeur: 500, hauteur: 910, rayonBille: 13, axe: 232, murs: murs, bumpers: [], rails: [], capteurs: [], tombantes: [], batteurs: [], pleins: [], reperes: [], buts: [] };
    function ligne(ax, ay, bx, by, mat, options) {
      var dx = bx - ax, dy = by - ay, l = Math.sqrt(dx * dx + dy * dy);
      var m = {
        ax: ax, ay: ay, bx: bx, by: by, dx: dx, dy: dy, l2: l * l, nx: dy / l, ny: -dx / l, ep: 3, mat: mat,
        x0: Math.min(ax, bx), x1: Math.max(ax, bx), y0: Math.min(ay, by), y1: Math.max(ay, by)
      };
      for (var k in options || {}) m[k] = options[k];
      murs.push(m);
      return m;
    }
    function chaine(pts, mat, options) {
      for (var i = 0; i < pts.length - 1; i++) ligne(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], mat, options);
    }
    function miroir(x) { return 2 * t.axe - x; }
    function rail(nom, pts, demi, sommet) {
      var r = { nom: nom, pts: pts, cumul: [0], demi: demi };
      for (var i = 1; i < pts.length; i++) r.cumul.push(r.cumul[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      r.montee = r.cumul[sommet];
      r.longueur = r.cumul[pts.length - 1];
      t.rails.push(r);
    }
    /** Rangée de trois cibles tombantes entre deux points. */
    function banc(ax, ay, bx, by) {
      for (var i = 0; i < 3; i++) {
        var u = (i + 0.04) / 3, v = (i + 0.96) / 3, id = 'c' + i;
        t.tombantes.push(id);
        ligne(ax + (bx - ax) * u, ay + (by - ay) * u, ax + (bx - ax) * v, ay + (by - ay) * v, 'cible', { type: 'tombante', id: id });
      }
    }
    return { t: t, ligne: ligne, chaine: chaine, miroir: miroir, rail: rail, banc: banc };
  }
  /** Parties communes : contour, couloirs latéraux, triangles, batteurs du bas, lanceur. */
  function socle(o) {
    var t = o.t, i, arche = [];
    for (i = 0; i <= 60; i++) {
      var a = Math.PI + Math.PI * i / 60;
      arche.push([250 + 230 * Math.cos(a), 250 + 230 * Math.sin(a)]);
    }
    t.arche = arche;
    o.chaine(arche, 'metal');
    o.chaine([[20, 250], [20, 510]], 'bois');
    // Coquillages à perles : cibles posées sur les deux saillies des bords
    o.chaine([[20, 510], [48, 578], [20, 632]], 'bois', { type: 'cible', but: 'perles', points: 1000 });
    o.chaine([[20, 632], [20, 920]], 'bois');
    o.chaine([[480, 250], [480, 920]], 'bois');
    o.chaine([[444, 290], [444, 510]], 'bois');
    o.chaine([[444, 510], [416, 578], [444, 632]], 'bois', { type: 'cible', but: 'perles', points: 1000 });
    o.chaine([[444, 632], [444, 920]], 'bois');
    o.ligne(444, 510, 444, 632, 'bois');
    o.ligne(444, 845, 480, 845, 'bois');
    // Portillons à sens unique : sortie du lanceur, et arrêt au-dessus des couloirs du haut
    o.ligne(444, 290, 480, 262, 'metal', { sens: true, type: 'portillon', frein: 120 });
    o.ligne(126, 96, 126, 56, 'ressort', { sens: true, type: 'portillon', nx: 1, ny: 0 });
    [function (x) { return x; }, o.miroir].forEach(function (m, cote) {
      o.chaine([[m(54), 636], [m(54), 678], [m(56), 693], [m(61), 707], [m(69), 720], [m(81), 732], [m(96), 744], [m(110), 754.5], [m(124), 764]], 'metal', { type: 'guide' });
      o.chaine([[m(102), 608], [m(102), 667], [m(108), 679], [m(154), 712]], 'caoutchouc', { type: 'triangle' });
      if (cote === 0) o.ligne(102, 608, 154, 712, 'caoutchouc', { type: 'sling' });
      else o.ligne(m(154), 712, m(102), 608, 'caoutchouc', { type: 'sling' });
      t.pleins.push([[m(20), 510], [m(48), 578], [m(20), 632]], [[m(102), 608], [m(102), 667], [m(108), 679], [m(154), 712]]);
    });
    var rep = 28 * RAD, haut = 31 * RAD;
    t.batteurs.push(
      { nom: 'gauche', bouton: 0, x: 135, y: 780, long: 82, r0: 11, r1: 7, repos: rep, haut: -haut },
      { nom: 'droite', bouton: 1, x: o.miroir(135), y: 780, long: 82, r0: 11, r1: 7, repos: Math.PI - rep, haut: Math.PI + haut }
    );
    t.lanceur = { x: 462, y: 828, xMin: 446, yMin: 800 };
  }
  /** Spirale en fil d'acier : un tour complet avant de redescendre. */
  function helice() {
    var pts = [];
    for (var i = 0; i <= 16; i++) pts.push([400 + 26 * Math.cos(i * Math.PI / 8), 340 + 26 * Math.sin(i * Math.PI / 8)]);
    return pts;
  }
  function couloirs(o, x, y) {
for (var i = 1; i < 4; i++) o.ligne(x + 42 * i, y, x + 42 * i, y + 34, 'caoutchouc', { type: 'guide' });
    for (i = 0; i < 3; i++) o.t.capteurs.push({ nom: 'haut' + i, type: 'couloir', x: x + 21 + 42 * i, y: y + 17, r: 14 });
  }
  function finir(t) {
    // Murs rangés par tranches de 50 pour ne tester que ceux qui sont proches de la bille
    t.bandes = [];
    for (var i = 0; i <= t.hauteur / 50 + 1; i++) {
      t.bandes.push(t.murs.filter(function (m) { return m.y1 > i * 50 - 25 && m.y0 < i * 50 + 75; }));
    }
    return t;
  }
  F.ranger = finir;
  // Rampe droite courte, pour laisser le champ libre au batteur du haut. Le toit penche vers le centre : aucune bille ne s'y pose
  var RAMPE = [[107, 440], [95, 368], [156, 380], [168, 440]];
  // À gauche, le toit penche vers la porte d'Ys : une bille qui s'y pose entre dans la cité
  var RAMPE_YS = [[107, 440], [87, 330], [147, 314], [168, 440]];
  var plans = {
    /** Deux rampes face à face qui se croisent, cibles tombantes au centre. */
    croisee: function () {
      var o = atelier(), t = o.t, m = o.miroir;
      socle(o);
      couloirs(o, 126, 78);
      [function (x) { return x; }, m].forEach(function (f, i) {
        var g = function (x) { return f(x); }, R = i ? RAMPE : RAMPE_YS;
        o.chaine(R.map(function (p) { return [g(p[0]), p[1]]; }), 'metal', { type: 'rampe' });
        t.pleins.push(R.map(function (p) { return [g(p[0]), p[1]]; }));
        o.rail(i ? 'rampeD' : 'rampeG', [[133, 425], [117, 325], [113, 245], [128, 195], [170, 165], [300, 160], [390, 190], [424, 260]].concat(i ? helice() : [], [[426, 500], [404, 590], [384, 648]]).map(function (p) { return [g(p[0]), p[1]]; }), 32, 4);
      });
      o.banc(199, 381, 265, 369);
      o.chaine([[199, 381], [228, 330], [265, 369]], 'metal', { type: 'socle' });
      t.pleins.push([[199, 381], [228, 330], [265, 369]]);
      t.bumpers = [{ x: 176, y: 205, r: 22 }, { x: 288, y: 205, r: 22 }, { x: 232, y: 178, r: 22 }];
      t.batteurs.push({ nom: 'haut', bouton: 1, x: 436, y: 312, long: 56, r0: 9, r1: 6, repos: 86 * RAD, haut: 140 * RAD, indulgence: 0.3 });
      t.capteurs.push({ nom: 'orbiteG', type: 'orbite', x: 52, y: 330, r: 34 }, { nom: 'orbiteD', type: 'orbite', x: 412, y: 380, r: 30 });
      // Courant marin : aide le joueur à entrer dans les orbites (force réglée par le cran d'aide)
      t.courants = [{ x: 62, x0: 46, x1: 118 }, { x: 402, x0: 346, x1: 418 }];
      t.buts = [
        { nom: 'rampeG', texte: 'Rampe gauche', par: 1 }, { nom: 'rampeD', texte: 'Rampe droite', par: 0 },
        { nom: 'orbiteG', texte: 'Orbite gauche', par: 1 }, { nom: 'orbiteD', texte: 'Orbite droite', par: 0 },
        { nom: 'cibles', texte: 'Cibles', par: 0 }, { nom: 'cite', texte: 'Cité', par: 2 }
      ];
// Porte d'Ys : troisième rampe, en fil d'acier, qui ramène aux couloirs du haut
      o.rail('cite', [[100, 282], [94, 282], [78, 276], [58, 250], [50, 215], [52, 165], [72, 118], [112, 78], [180, 52], [232, 58], [262, 84]], 44, 1);
      t.rails[2].points = 3000;
      t.rails[2].aspire = 300;
      o.ligne(87, 327, 90, 246, 'metal', { sens: true, type: 'portillon', porte: true, nx: -1, ny: -0.06 });
      t.epave = { x: 374, y: 142, r: 15, duree: 2.2, vx: 780, vy: 620 };
      // Aimant de freinage devant le batteur du haut : la bille descend lentement, le joueur choisit son moment
      t.frein = { x: 398, y: 324, r: 46, force: 9, portee: 0.65 };
      // Couloirs de retour : ils chargent le tir suivant
      t.capteurs.push({ nom: 'retourG', type: 'retour', x: 78, y: 668, r: 17 }, { nom: 'retourD', type: 'retour', x: 386, y: 668, r: 17 });
      // Perte de force des triangles à chaque renvoi rapproché
      t.usure = 0.15;
      t.maelstrom = { x: 232, y: 484, r: 30, force: 3200 };
      // Le triton : retient la bille venue de l'orbite et tire vers la porte d'Ys
      t.triton = { x: 404, y: 290, r: 26, vitesse: 1500, centre: 0.15, amplitude: 0.42, tolerance: 0.1, duree: 6 };
      t.capteurs.push({ nom: 'tourniquet', type: 'tourniquet', x: 412, y: 462, r: 26 });
      // Le kraken : aimant actif seulement pendant sa mission
      t.aimant = { x: 230, y: 272, r: 24 };
      t.reperes = [
        { but: 'rampeG', x: 146, y: 478, a: -0.17 }, { but: 'rampeD', x: 318, y: 478, a: 0.17 },
        { but: 'orbiteG', x: 82, y: 500, a: -0.4 }, { but: 'orbiteD', x: 382, y: 500, a: 0.4 },
        { but: 'cibles', x: 232, y: 425, a: 0 }, { but: 'cite', x: 128, y: 279, a: -1.57 }
      ];
      return finir(t);
    }
  };
  F.creerTable = function () { return plans[F.plateau](); };
  F.BASE = { gravite: 1100, puissance: 25, rebond: 1, bumper: 800, sling: 420, lancement: 1700, elan: 22, exigence: 0.5, elanGarde: 0.72 };
  // Rebonds retenus parmi 120 combinaisons ; force et exigence réglées sur la part de frappes molles
  F.REGLAGES = {
    pose: { gravite: 900, puissance: 21, rebond: 1.12, bumper: 1190, sling: 340, lancement: 1538, elan: 22, exigence: 0.55, elanGarde: 0.72 },
    equilibre: { gravite: 1150, puissance: 26, rebond: 1.18, bumper: 770, sling: 450, lancement: 1738, elan: 22, exigence: 0.62, elanGarde: 0.72 },
    nerveux: { gravite: 1500, puissance: 28, rebond: 0.89, bumper: 560, sling: 670, lancement: 1985, elan: 22, exigence: 0.68, elanGarde: 0.72 }
  };
})(typeof window !== 'undefined' ? window : globalThis);
