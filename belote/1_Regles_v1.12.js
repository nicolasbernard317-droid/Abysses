/**
 * 1_Regles - v1.12 - 29/12/2026
 * Règles de la belote classique, sans affichage : distribution, prise, cartes permises, points, annonces, codage d'une donne.
 * Carte : couleur * 8 + rang. Couleurs : 0 pique, 1 cœur, 2 carreau, 3 trèfle. Rangs : 7 8 9 10 V D R A.
 * Main : un entier, un bit par carte. Places : 0 le joueur, puis dans le sens du jeu ; 0 et 2 jouent ensemble.
 * Partagé par la page, l'ouvrier qui réfléchit et les essais.
 */
(function (racine) {
  var B = racine.Belote = racine.Belote || {}, R = B.Regles = {};
  B.VERSION = '1.12';
  B.versions = { '1_Regles': '1.12' };
  R.COULEURS = ['pique', 'cœur', 'carreau', 'trèfle'];
  R.RANGS = ['7', '8', '9', '10', 'V', 'D', 'R', 'A'];
  R.NOMS = ['sept', 'huit', 'neuf', 'dix', 'valet', 'dame', 'roi', 'as'];
  // Points et force, hors atout puis à l'atout
  var POINTS = R.POINTS = [[0, 0, 0, 10, 2, 3, 4, 11], [0, 0, 14, 10, 20, 3, 4, 11]];
  var FORCE = R.FORCE = [[0, 1, 2, 6, 3, 4, 5, 7], [0, 1, 6, 4, 7, 2, 3, 5]];
  // Rangs plus forts qu'une force donnée, en masque de 8 bits
  var SUP = [[], []];
  [0, 1].forEach(function (a) {
    for (var f = -1; f < 8; f++) {
      var m = 0;
      for (var r = 0; r < 8; r++) if (FORCE[a][r] > f) m |= 1 << r;
      SUP[a][f + 1] = m;
    }
  });
  R.SUP = SUP;
  R.points = function (c, atout) { return POINTS[c >> 3 === atout ? 1 : 0][c & 7]; };
  R.force = function (c, atout) { return FORCE[c >> 3 === atout ? 1 : 0][c & 7]; };
  R.cartes = function (m) {
    var l = [];
    for (var c = 0; c < 32; c++) if (m >>> c & 1) l.push(c);
    return l;
  };
  R.compter = function (m) {
    m -= m >>> 1 & 0x55555555;
    m = (m & 0x33333333) + (m >>> 2 & 0x33333333);
    return (m + (m >>> 4) & 0x0f0f0f0f) * 0x01010101 >>> 24;
  };
  R.nom = function (c) { return R.NOMS[c & 7] + ' de ' + R.COULEURS[c >> 3]; };

  /** Rang, dans le pli, de la carte maîtresse. pli : cartes dans l'ordre joué. */
  R.maitre = function (pli, atout) {
    var g = 0, i, c, m;
    for (i = 1; i < pli.length; i++) {
      c = pli[i];
      m = pli[g];
      if (c >> 3 === m >> 3 ? R.force(c, atout) > R.force(m, atout) : c >> 3 === atout) g = i;
    }
    return g;
  };
  /** Cartes permises, en masque. */
  R.permises = function (main, pli, atout) {
    if (!pli.length) return main;
    var demandee = pli[0] >> 3, meme = main & 255 << 8 * demandee, g = R.maitre(pli, atout), haut = -1, i, atouts, plus;
    for (i = 0; i < pli.length; i++) if (pli[i] >> 3 === atout) haut = Math.max(haut, FORCE[1][pli[i] & 7]);
    if (demandee === atout) {
      plus = meme & SUP[1][haut + 1] << 8 * atout;
      return meme ? plus || meme : main;
    }
    if (meme) return meme;
    atouts = main & 255 << 8 * atout;
    if (!atouts || (pli.length - g) % 2 === 0) return main;
    plus = atouts & SUP[1][haut + 1] << 8 * atout;
    return plus || atouts;
  };

  // Une donne
  R.melanger = function (hasard) {
    var p = [], i, j, t;
    for (i = 0; i < 32; i++) p[i] = i;
    for (i = 31; i > 0; i--) {
      j = Math.floor(hasard() * (i + 1));
      t = p[i];
      p[i] = p[j];
      p[j] = t;
    }
    return p;
  };
  /** Hasard de l'appareil, le même pour tout le monde. */
  R.hasard = function () {
    var g = racine.crypto && racine.crypto.getRandomValues;
    if (!g) return Math.random();
    var t = new Uint32Array(1);
    racine.crypto.getRandomValues(t);
    return t[0] / 4294967296;
  };
  /** Cinq cartes chacun, une carte retournée, onze au talon. */
  R.donner = function (donneur, paquet, annonces) {
    var d = { donneur: donneur, paquet: paquet, mains: [0, 0, 0, 0], retourne: paquet[20], tour: 0, parle: (donneur + 1) % 4, paroles: [], preneur: -1, atout: -1, depart: null, entame: 0, pli: [], main: 0, plis: [], pts: [0, 0], faits: [0, 0], belote: -1, dites: 0, annonces: !!annonces, tirages: [], fini: null }, i;
    for (i = 0; i < 20; i++) d.mains[(donneur + 1 + (i < 12 ? Math.floor(i / 3) : Math.floor((i - 12) / 2))) % 4] |= 1 << paquet[i];
    return d;
  };
  /** couleur : -1 pour passer. Renvoie « suite », « prise » ou « redonne ». */
  R.parler = function (d, couleur) {
    d.paroles.push({ place: d.parle, tour: d.tour, couleur: couleur });
    if (couleur >= 0) {
      if (d.tour === 0 && couleur !== d.retourne >> 3 || d.tour === 1 && couleur === d.retourne >> 3) throw new Error('Prise interdite');
      R.completer(d, d.parle, couleur);
      return 'prise';
    }
    if (d.parle === d.donneur) {
      if (d.tour) return 'redonne';
      d.tour = 1;
    }
    d.parle = (d.parle + 1) % 4;
    return 'suite';
  };
  /** Le preneur reçoit la carte retournée et deux cartes, les autres trois. */
  R.completer = function (d, preneur, atout) {
    var n = 21, k, i, p;
    d.preneur = preneur;
    d.atout = atout;
    d.mains[preneur] |= 1 << d.retourne;
    for (k = 1; k <= 4; k++) {
      p = (d.donneur + k) % 4;
      for (i = 0; i < (p === preneur ? 2 : 3); i++) d.mains[p] |= 1 << d.paquet[n++];
    }
    d.depart = d.mains.slice();
    d.entame = d.main = (d.donneur + 1) % 4;
    var br = 3 << 8 * atout + 5;
    for (p = 0; p < 4; p++) if ((d.mains[p] & br) === br) d.belote = p;
    if (d.annonces) d.tirages = R.annoncer(d);
  };
  /** tu : le joueur pose le roi ou la dame d'atout sans annoncer sa belote ; elle ne compte plus. */
  /** Joue une carte. Renvoie { belote: 0, 1 ou 2, pli: null ou { gagnant, points, cartes, entame } }. */
  R.jouer = function (d, c, tu) {
    var p = d.main, r = { belote: 0, pli: null }, g, i, s = 0;
    if (!(R.permises(d.mains[p], d.pli, d.atout) >>> c & 1)) throw new Error('Carte interdite');
    d.mains[p] &= ~(1 << c);
    d.pli.push(c);
    if (p === d.belote && c >> 3 === d.atout && ((c & 7) === 5 || (c & 7) === 6)) {
      if (tu) d.muette = true;
      if (!d.muette) r.belote = ++d.dites;
    }
    if (d.pli.length < 4) {
      d.main = (p + 1) % 4;
      return r;
    }
    g = (d.entame + R.maitre(d.pli, d.atout)) % 4;
    for (i = 0; i < 4; i++) s += R.points(d.pli[i], d.atout);
    if (d.plis.length === 7) s += 10;
    r.pli = { gagnant: g, points: s, cartes: d.pli, entame: d.entame };
    d.plis.push(r.pli);
    d.pts[g & 1] += s;
    d.faits[g & 1]++;
    d.pli = [];
    d.entame = d.main = g;
    if (d.plis.length === 8) d.fini = R.compte(d);
    return r;
  };
  /** Points marqués par chaque camp. litige : points mis de côté pour la donne suivante. */
  R.compte = function (d) {
    var t = d.preneur & 1, bel = [0, 0], ann = [0, 0], p = d.pts.slice(), capot = d.faits[0] === 8 ? 0 : d.faits[1] === 8 ? 1 : -1, s, r;
    if (d.belote >= 0 && !d.muette) bel[d.belote & 1] = 20;
    d.tirages.forEach(function (a) { if (a.compte) ann[a.place & 1] += a.points; });
    if (capot >= 0) {
      p[capot] = 252;
      ann[1 - capot] = 0;
    }
    s = [p[0] + bel[0] + ann[0], p[1] + bel[1] + ann[1]];
    r = { preneur: d.preneur, atout: d.atout, cartes: d.pts.slice(), belote: bel, annonces: ann, capot: capot, total: s.slice(), resultat: '', marque: [0, 0], litige: 0 };
    if (capot === t || capot < 0 && s[t] > s[1 - t]) {
      r.resultat = 'fait';
      r.marque = s;
    } else if (capot < 0 && s[t] === s[1 - t]) {
      r.resultat = 'litige';
      r.marque[1 - t] = s[1 - t];
      r.litige = s[t];
    } else {
      r.resultat = 'dedans';
      r.marque[t] = bel[t];
      r.marque[1 - t] = (capot >= 0 ? 252 : 162) + bel[1 - t] + ann[0] + ann[1];
    }
    return r;
  };

  // Annonces : carré, cent, cinquante, tierce. Seul le camp de la plus forte les compte.
  R.annoncesDe = function (main, atout) {
    var l = [], r, s, debut, n, libre = main, CARRE = { 4: 200, 2: 150, 7: 100, 3: 100, 6: 100, 5: 100 };
    [4, 2, 7, 3, 6, 5].forEach(function (g, i) {
      for (s = 0; s < 4; s++) if (!(main >>> s * 8 + g & 1)) return;
      l.push({ type: 'carré', rang: g, points: CARRE[g], poids: 1000 - i });
      for (s = 0; s < 4; s++) libre &= ~(1 << s * 8 + g);
    });
    for (s = 0; s < 4; s++) for (r = 0; r < 8; r = debut + Math.max(n, 1)) {
      debut = r;
      n = 0;
      while (debut + n < 8 && libre >>> s * 8 + debut + n & 1) n++;
      if (n >= 3) {
        var k = Math.min(n, 5);
        l.push({ type: ['tierce', 'cinquante', 'cent'][k - 3], couleur: s, rang: debut + n - 1, longueur: n, points: [20, 50, 100][k - 3], poids: k * 100 + (debut + n - 1) * 4 + (s === atout ? 2 : 0) });
      }
    }
    return l;
  };
  R.annoncer = function (d) {
    var l = [], fort = null, k;
    for (k = 1; k <= 4; k++) {
      var p = (d.donneur + k) % 4;
      R.annoncesDe(d.depart[p], d.atout).forEach(function (a) {
        a.place = p;
        l.push(a);
        // À égalité, le premier à parler garde l'avantage
        if (!fort || a.poids > fort.poids) fort = a;
      });
    }
    l.forEach(function (a) { a.compte = (a.place & 1) === (fort.place & 1); });
    return l;
  };

  // Une donne entière en 34 lettres : qui avait quoi, qui a pris, dans quel ordre on a joué
  var ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  R.coder = function (d) {
    var bits = [], i, k, s = '', m = d.depart.slice(), p, l;
    function mettre(v, n) { for (var j = n - 1; j >= 0; j--) bits.push(v >> j & 1); }
    mettre(d.donneur, 2);
    mettre(d.preneur, 2);
    mettre(d.atout, 2);
    mettre(d.tour, 1);
    mettre(d.retourne, 5);
    for (i = 0; i < 32; i++) for (p = 0; p < 4; p++) if (d.depart[p] >>> i & 1) mettre(p, 2);
    d.plis.forEach(function (t) {
      for (i = 0; i < 4; i++) {
        p = (t.entame + i) % 4;
        l = R.cartes(m[p]);
        mettre(l.indexOf(t.cartes[i]), 3);
        m[p] &= ~(1 << t.cartes[i]);
      }
    });
    while (bits.length % 6) bits.push(0);
    for (i = 0; i < bits.length; i += 6) {
      for (k = 0, p = 0; k < 6; k++) p = p * 2 + bits[i + k];
      s += ABC[p];
    }
    return s;
  };
  R.decoder = function (s) {
    var bits = [], i, k, n = 0, p;
    for (i = 0; i < s.length; i++) for (k = 5, p = ABC.indexOf(s[i]); k >= 0; k--) bits.push(p >> k & 1);
    function lire(q) { for (var v = 0; q--;) v = v * 2 + bits[n++]; return v; }
    var d = { donneur: lire(2), paquet: null, mains: [0, 0, 0, 0], retourne: 0, tour: 0, paroles: [], preneur: 0, atout: 0, pli: [], plis: [], pts: [0, 0], faits: [0, 0], belote: -1, dites: 0, annonces: false, tirages: [], fini: null };
    d.preneur = lire(2);
    d.atout = lire(2);
    d.tour = lire(1);
    d.retourne = lire(5);
    for (i = 0; i < 32; i++) d.mains[lire(2)] |= 1 << i;
    d.depart = d.mains.slice();
    d.entame = d.main = (d.donneur + 1) % 4;
    for (p = 0; p < 4; p++) if ((d.mains[p] >>> 8 * d.atout + 5 & 3) === 3) d.belote = p;
    for (i = 0; i < 32; i++) R.jouer(d, R.cartes(d.mains[d.main])[lire(3)]);
    return d;
  };
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : globalThis);
