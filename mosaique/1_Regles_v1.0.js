/**
 * 1_Regles - v1.0 - 01/01/2027
 * La grille de 8 sur 8, les pièces, les lignes qui s'en vont, le tirage, les tableaux et le robot. Aucun écran ici.
 * Une case : 0 vide, sinon couleur (1 à 5) + ETOILE, GLACE, GALET ou OURSIN. Une pièce : { f: forme, c: couleur de 1 à 5 }.
 */
(function (racine) {
  var J = racine.Mosaique = racine.Mosaique || { versions: {} }, R = J.Regles = {};
  J.versions['1_Regles'] = '1.0';
  R.ETOILE = 8;
  R.GLACE = 16;
  R.GALET = 32;
  R.OURSIN = 64;
  R.MODES = [
    { nom: 'Tranquille', detail: 'Les pièces vont toujours quelque part. On ne perd jamais.', cote: true, annuler: Infinity },
    { nom: 'Normale', detail: 'On joue pour son record.', cote: true, annuler: 3 },
    { nom: 'Corsée', detail: 'De grosses pièces, pas de place de côté.', cote: false, annuler: 1 }
  ];
  R.TABLEAUX = { nom: 'Les tableaux', detail: 'Ramasse les étoiles et découvre l\'image cachée.', cote: true, annuler: Infinity };
  R.regle = function (m) { return m === 't' ? R.TABLEAUX : R.MODES[m]; };

  // Les formes, avec toutes leurs façons de tourner
  var MODELES = { point: '#', deux: '##', trois: '###', coin: '##/#.', quatre: '####', carre: '##/##', L: '###/#..', J: '###/..#', T: '###/.#.', S: '.##/##.', Z: '##./.##', cinq: '#####', grandcoin: '###/#../#..', rectangle: '###/###', bloc: '###/###/###', croix: '.#./###/.#.' };
  // Poids de chaque famille : Tranquille, Normale, Corsée
  var POIDS = { point: [3, 2, 1], deux: [7, 5, 2], trois: [8, 7, 4], coin: [8, 8, 4], quatre: [4, 6, 6], carre: [8, 7, 5], L: [3, 4, 5], J: [3, 4, 5], T: [4, 5, 7], S: [1.5, 2.5, 4], Z: [1.5, 2.5, 4], cinq: [1, 4, 6], grandcoin: [1, 4, 7], rectangle: [4, 5, 7], bloc: [1, 4, 7], croix: [0, 0, 4] };
  R.FORMES = [];
  var PAR = {};
  Object.keys(MODELES).forEach(function (nom) {
    var m = MODELES[nom].split('/').map(function (x) { return x.split('').map(function (c) { return c === '#'; }); }), vus = {}, k, cle, f;
    PAR[nom] = [];
    for (k = 0; k < 4; k++) {
      cle = m.map(function (x) { return x.map(Number).join(''); }).join('/');
      if (!vus[cle]) {
        vus[cle] = true;
        f = { nom: nom, cases: [], rangs: [], l: m[0].length, h: m.length };
        m.forEach(function (x, r) { f.rangs.push(x.reduce(function (s, v, c) { if (v) f.cases.push([r, c]); return v ? s | 1 << c : s; }, 0)); });
        f.n = f.cases.length;
        PAR[nom].push(R.FORMES.length);
        R.FORMES.push(f);
      }
      // Un quart de tour
      m = m[0].map(function (_, c) { return m.map(function (x) { return x[c]; }).reverse(); });
    }
  });
  /** Hasard qui se rejoue à l'identique à partir d'une graine. L'état se garde dans o.graine. */
  R.hasard = function (o) {
    return function () {
      o.graine = o.graine + 0x6D2B79F5 | 0;
      var t = Math.imul(o.graine ^ o.graine >>> 15, 1 | o.graine);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  };

  // Calcul rapide : huit nombres, un par rangée
  var NB = [];
  for (var i = 0; i < 256; i++) NB[i] = (i & 1) + (i >> 1 & 1) + (i >> 2 & 1) + (i >> 3 & 1) + (i >> 4 & 1) + (i >> 5 & 1) + (i >> 6 & 1) + (i >> 7 & 1);
  function masque(g, bit) { var l = [0, 0, 0, 0, 0, 0, 0, 0]; for (var k = 0; k < 64; k++) if (bit ? g[k] & bit : g[k]) l[k >> 3] |= 1 << (k & 7); return l; }
  function etat(g) {
    return { p: masque(g, 0), glace: masque(g, R.GLACE), galet: masque(g, R.GALET), etoile: masque(g, R.ETOILE), lignes: 0 };
  }
  function tient(p, f, r, c) {
    if (r < 0 || c < 0 || r + f.h > 8 || c + f.l > 8) return false;
    for (var k = 0; k < f.h; k++) if (p[r + k] & f.rangs[k] << c) return false;
    return true;
  }
  function poserVite(s, f, r, c) {
    var p = s.p.slice(), k, rangs = 0, col = 255, n = 0, o, glace, etoile, z;
    for (k = 0; k < f.h; k++) p[r + k] |= f.rangs[k] << c;
    for (k = 0; k < 8; k++) {
      if (p[k] === 255) { rangs |= 1 << k; n++; }
      col &= p[k];
    }
    if (!n && !col) return { p: p, glace: s.glace, galet: s.galet, etoile: s.etoile, lignes: s.lignes };
    n += NB[col];
    glace = s.glace.slice();
    etoile = s.etoile.slice();
    for (k = 0; k < 8; k++) {
      z = rangs >> k & 1 ? 255 : col;
      o = p[k] & z;
      p[k] = p[k] & ~z | o & (glace[k] | s.galet[k]);
      etoile[k] &= ~(z & ~glace[k]);
      glace[k] &= ~z;
    }
    return { p: p, glace: glace, galet: s.galet, etoile: etoile, lignes: s.lignes + n };
  }
  var BLOC = [7, 7, 7], RECT = [[1, 1, 1, 1, 1], [31]];
  function place(p, rangs, h, l) {
    for (var r = 0; r + h <= 8; r++) for (var c = 0; c + l <= 8; c++) {
      for (var k = 0; k < h && !(p[r + k] & rangs[k] << c); k++);
      if (k === h) return 1;
    }
    return 0;
  }
  /** Ce que vaut une grille : peu de carreaux, pas de trous, de la place pour les grosses pièces, des étoiles près de partir. */
  function noter(s) {
    var p = s.p, n = 0, bords = 0, seuls = 0, k, v, c, x, e = 0, t = 0, col = [0, 0, 0, 0, 0, 0, 0, 0];
    for (k = 0; k < 8; k++) {
      v = p[k];
      n += NB[v];
      bords += NB[(v ^ v << 1 | 0) & 254] + (k ? NB[v ^ p[k - 1]] : 0) + (v & 1 ? 0 : 0.5) + (v & 128 ? 0 : 0.5);
      // Une case vide, entourée de tous les côtés
      x = ~v & 255 & (v << 1 | 1) & (v >> 1 | 128) & (k ? p[k - 1] : 255) & (k < 7 ? p[k + 1] : 255);
      seuls += NB[x];
      t += NB[s.etoile[k]];
      for (c = 0; c < 8; c++) col[c] += v >> c & 1;
    }
    if (t) for (k = 0; k < 8; k++) if (s.etoile[k]) for (c = 0; c < 8; c++) if (s.etoile[k] >> c & 1) {
      x = Math.max(NB[p[k]], col[c]);
      e += x * x * 0.11;
    }
    return s.lignes * 7 - n * 1.15 - bords * 0.75 - seuls * 5 - t * 16 + e + place(p, BLOC, 3, 3) * 9 + place(p, RECT[0], 5, 1) * 4 + place(p, RECT[1], 1, 5) * 4;
  }
  /** Les meilleures places d'une pièce : [{ r, c, s, v }], la meilleure d'abord. */
  function places(s, f, garder) {
    var l = [];
    for (var r = 0; r + f.h <= 8; r++) for (var c = 0; c + f.l <= 8; c++) if (tient(s.p, f, r, c)) {
      var t = poserVite(s, f, r, c);
      l.push({ r: r, c: c, s: t, v: noter(t) });
    }
    l.sort(function (a, b) { return b.v - a.v; });
    return garder ? l.slice(0, garder) : l;
  }
  /**
   * La meilleure suite de coups pour ces pièces, dans le meilleur ordre.
   * @param {number[]} formes Une forme par place du plateau, -1 si vide
   * @param {number} large Places essayées à chaque étape
   * @return {{suite: Array<{i, r, c}>, v: number, tout: boolean}} tout : toutes les pièces tiennent
   */
  function chercher(s, formes, large) {
    var m = { suite: [], v: -1e9, tout: false }, total = formes.filter(function (f) { return f >= 0; }).length;
    (function suite(s, reste, faits) {
      var fini = true, vues = {};
      reste.forEach(function (f, i) {
        if (f < 0 || vues[f]) return;
        vues[f] = true;
        places(s, R.FORMES[f], faits.length ? Math.max(2, large >> 1) : large).forEach(function (q) {
          fini = false;
          var l = reste.slice();
          l[i] = -1;
          suite(q.s, l, faits.concat({ i: i, r: q.r, c: q.c }));
        });
      });
      if (!fini && faits.length < total || !faits.length) return;
      var v = noter(s) - (total - faits.length) * 60;
      if (v > m.v) m = { suite: faits, v: v, tout: faits.length === total };
    })(s, formes, []);
    return m;
  }
  /** Ces pièces peuvent-elles toutes se poser, dans un ordre ou un autre ? Arrêt après « reste » essais : non, par prudence. */
  function possible(s, formes) {
    var essais = 2500;
    return (function suite(s, l) {
      if (!l.length) return true;
      for (var i = 0; i < l.length; i++) {
        if (l.indexOf(l[i]) < i) continue;
        var f = R.FORMES[l[i]], reste = l.slice(0, i).concat(l.slice(i + 1));
        for (var r = 0; r + f.h <= 8; r++) for (var c = 0; c + f.l <= 8; c++) {
          if (--essais < 0) return false;
          if (tient(s.p, f, r, c) && suite(poserVite(s, f, r, c), reste)) return true;
        }
      }
      return false;
    })(s, l2(formes));
  }
  function l2(l) { return l.slice().sort(function (a, b) { return R.FORMES[b].n - R.FORMES[a].n; }); }
  R.interne = { etat: etat, places: places, chercher: chercher, noter: noter, possible: possible, poserVite: poserVite, tient: tient };

  /** Une forme au hasard ; m : 0 à 2, avec une virgule pour un mélange. */
  function forme(m, y) {
    var noms = Object.keys(POIDS), a = Math.floor(m), b = Math.min(2, a + 1), q = m - a, p = noms.map(function (n) { return POIDS[n][a] * (1 - q) + POIDS[n][b] * q; }), t = y() * p.reduce(function (x, z) { return x + z; }, 0), k = 0, l;
    while (k < noms.length - 1 && (t -= p[k]) >= 0) k++;
    l = PAR[noms[k]];
    return l[Math.floor(y() * l.length)];
  }
  /**
   * Trois nouvelles pièces. Elles ont toujours chacune une place, bien jouées : on ne perd que par ses propres choix.
   * @param {number} durete 0 à 2
   * @param {number} aide Chance de recevoir, parmi plusieurs tirages, celui qui arrange le mieux la grille
   */
  R.tirer = function (g, durete, aide, y) {
    var s = etat(g), bons = [], k, l, m, q;
    for (k = 0; k < 14 && bons.length < (aide ? 4 : 1); k++) {
      l = [forme(durete, y), forme(durete, y), forme(durete, y)];
      if (l[0] === l[1] && l[1] === l[2] || !possible(s, l)) continue;
      bons.push(l);
    }
    if (bons.length > 1 && y() < aide) bons = [bons.map(function (x) { return { x: x, v: chercher(s, x, 3).v }; }).sort(function (a, b) { return b.v - a.v; })[0].x];
    if (!bons.length) {
      // Grille très pleine : on part des places libres
      l = [];
      for (k = 0; k < 3; k++) {
        q = R.FORMES.map(function (f, i) { return i; }).filter(function (i) { return places(s, R.FORMES[i], 1).length; });
        m = q.filter(function (i) { return R.FORMES[i].n > 1 && R.FORMES[i].n < 5; });
        if (m.length) q = m;
        if (!q.length) q = [0];
        q = q[Math.floor(y() * q.length)];
        l.push(q);
        m = places(s, R.FORMES[q], 1)[0];
        if (m) s = m.s;
      }
      bons = [l];
    }
    return colorer(bons[0], y);
  };
  /** Les pièces d'une partie sans fin, d'après les points : un coup de pouce au début, puis de plus en plus grosses. */
  R.suivantes = function (g, mode, score, y) {
    if (!mode) return R.tirer(g, 0, 0.6, y);
    if (mode === 1) return R.tirer(g, Math.min(1.7, 0.4 + score / 2500), Math.max(0, 0.6 - score / 1500), y);
    return R.tirer(g, Math.min(2, 1.5 + score / 2000), 0, y);
  };
  function colorer(l, y) {
    var c = Math.floor(y() * 5);
    return l.map(function (f, i) { return { f: f, c: (c + i * (1 + Math.floor(y() * 2))) % 5 + 1 }; });
  }
  /** Trois petites pièces, pour dépanner. */
  R.petites = function (g, y) {
    var s = etat(g), l = [], q, m;
    ['trois', 'coin', 'deux', 'deux', 'point', 'point'].forEach(function (nom) {
      if (l.length > 2) return;
      q = PAR[nom].map(function (i) { return { i: i, m: places(s, R.FORMES[i], 1)[0] }; }).filter(function (x) { return x.m; }).sort(function (a, b) { return b.m.v - a.m.v; })[0];
      if (!q) return;
      m = q.m;
      s = m.s;
      l.push(q.i);
    });
    while (l.length < 3) l.push(0);
    return colorer(l, y);
  };
  /** La pièce tient-elle avec son coin en haut à gauche sur cette case ? */
  R.tient = function (g, p, r, c) {
    return R.FORMES[p.f].cases.every(function (q) { var a = r + q[0], b = c + q[1]; return a >= 0 && b >= 0 && a < 8 && b < 8 && !g[a * 8 + b]; });
  };
  R.aPlace = function (g, p) {
    for (var r = 0; r < 8; r++) for (var c = 0; c < 8; c++) if (R.tient(g, p, r, c)) return true;
    return false;
  };
  /** Les lignes et les colonnes que cette pièce remplirait : { rangs: [], colonnes: [] } */
  R.pleines = function (g) {
    var o = { rangs: [], colonnes: [] }, k, j, a, b;
    for (k = 0; k < 8; k++) {
      for (a = b = true, j = 0; j < 8; j++) {
        if (!g[k * 8 + j]) a = false;
        if (!g[j * 8 + k]) b = false;
      }
      if (a) o.rangs.push(k);
      if (b) o.colonnes.push(k);
    }
    return o;
  };
  R.avec = function (g, p, r, c) {
    g = g.slice();
    R.FORMES[p.f].cases.forEach(function (q) { g[(r + q[0]) * 8 + c + q[1]] = p.c; });
    return g;
  };
  /**
   * Pose la pièce (g est modifiée) et enlève ce qui est plein.
   * @return {{lignes: number, parties: Array<{k, v}>, glaces: number[], oursins: number[], etoiles: number, vide: boolean}} parties : cases vidées
   */
  R.poser = function (g, p, r, c) {
    var o = { lignes: 0, parties: [], glaces: [], oursins: [], etoiles: 0, vide: false }, n = R.avec(g, p, r, c), l = R.pleines(n), a = {}, k, file;
    for (k = 0; k < 64; k++) g[k] = n[k];
    l.rangs.forEach(function (x) { for (k = 0; k < 8; k++) a[x * 8 + k] = 1; });
    l.colonnes.forEach(function (x) { for (k = 0; k < 8; k++) a[k * 8 + x] = 1; });
    o.lignes = l.rangs.length + l.colonnes.length;
    file = Object.keys(a).map(Number);
    while (file.length) {
      k = file.shift();
      var v = g[k];
      if (!v || v & R.GALET) continue;
      if (v & R.GLACE) {
        if (o.glaces.indexOf(k) < 0) {
          g[k] = v & ~R.GLACE;
          o.glaces.push(k);
        }
        continue;
      }
      if (o.glaces.indexOf(k) >= 0) continue;
      g[k] = 0;
      o.parties.push({ k: k, v: v });
      if (v & R.ETOILE) o.etoiles++;
      if (v & R.OURSIN) {
        o.oursins.push(k);
        for (var x = -1; x < 2; x++) for (var z = -1; z < 2; z++) {
          var rr = (k >> 3) + x, cc = (k & 7) + z;
          if (rr >= 0 && cc >= 0 && rr < 8 && cc < 8) file.push(rr * 8 + cc);
        }
      }
    }
    o.vide = g.every(function (v) { return !v; });
    return o;
  };
  /** Points : un par carreau posé, puis 10, 30, 60, 100… pour 1, 2, 3, 4 lignes d'un coup, et un bonus pour les lignes à la suite. */
  R.points = function (n, lignes, serie, vide) { return n + 5 * lignes * (lignes + 1) + (lignes && serie > 1 ? Math.min(6, serie - 1) * 5 : 0) + (vide && lignes ? 50 : 0); };
  R.etoiles = function (g) { return g.reduce(function (n, v) { return n + (v & R.ETOILE ? 1 : 0); }, 0); };

  // Les tableaux : une grille de départ avec des étoiles à ramasser
  R.NOUVEAUTES = { 1: 'etoile', 6: 'glace', 12: 'galet', 18: 'oursin' };
  var gardes = {};
  R.tableau = function (n) {
    if (gardes[n]) return gardes[n];
    var m = { graine: n * 7919 + 13 }, y = R.hasard(m), g, k, libres, cible = Math.min(30, 11 + Math.floor(n * 0.5 + y() * 5)), but = Math.min(9, 2 + Math.ceil(n / 3)), glaces = n < 6 ? 0 : n === 6 ? 2 : Math.floor(y() * Math.min(5, 1 + n / 8)), galets = n < 12 ? 0 : n === 12 ? 2 : Math.floor(y() * 3.4), oursins = n < 18 ? 0 : n === 18 ? 2 : Math.floor(y() * 2.6), i, p, r, c, e, q, l;
    // Un tableau sur cinq est plus léger
    if (n > 5 && n % 5 === 2) { cible -= 7; but = Math.max(2, but - 2); }
    g = [];
    for (k = 0; k < 64; k++) g.push(0);
    for (i = 0; i < galets; i++) {
      k = Math.floor(y() * 64);
      // Jamais deux galets sur la même rangée ou la même colonne
      if (!g.some(function (v, j) { return v && (j >> 3 === k >> 3 || (j & 7) === (k & 7)); })) g[k] = R.GALET;
    }
    for (e = 0; e < 400 && g.filter(Boolean).length < cible; e++) {
      p = { f: forme(0.6, y), c: 1 + Math.floor(y() * 5) };
      r = Math.floor(y() * 8);
      c = Math.floor(y() * 8);
      if (!R.tient(g, p, r, c)) continue;
      q = R.avec(g, p, r, c);
      l = R.pleines(q);
      if (l.rangs.length || l.colonnes.length) continue;
      g = q;
    }
    function poser(nb, bit, sauf) {
      libres = [];
      g.forEach(function (v, j) { if (v && !(v & (sauf | bit))) libres.push(j); });
      while (nb-- > 0 && libres.length) {
        // La plus loin possible des autres, parmi quelques-unes
        var b = -1, d = -1;
        for (var t = 0; t < 4; t++) {
          var z = libres[Math.floor(y() * libres.length)], w = 99;
          g.forEach(function (v, j) { if (v & bit) w = Math.min(w, Math.abs((j >> 3) - (z >> 3)) + Math.abs((j & 7) - (z & 7))); });
          if (w > d) { d = w; b = z; }
        }
        g[b] |= bit;
        libres.splice(libres.indexOf(b), 1);
      }
    }
    poser(but, R.ETOILE, R.GALET);
    poser(oursins, R.OURSIN, R.GALET | R.ETOILE);
    poser(glaces, R.GLACE, R.GALET | R.OURSIN);
    gardes[n] = { n: n, grille: g, etoiles: R.etoiles(g), durete: Math.min(1, n / 60) };
    return gardes[n];
  };
  /** Étoiles gagnées : d'après le nombre de pièces posées, comparé à un très bon joueur sur le même tableau. */
  R.bilan = function (n, poses, cadeaux) {
    var b = R.repere(n);
    return cadeaux ? 1 : poses <= b * 1.35 + 1 ? 3 : poses <= b * 2.3 + 3 ? 2 : 1;
  };
  R.repere = function (n) {
    var t = R.tableau(n);
    if (!t.repere) t.repere = R.partie({ n: n, force: 2, graine: n, max: 90 }).poses;
    return t.repere;
  };

  /**
   * Le coup d'un joueur. force : 0 débutant (une pièce à la fois, sans prévoir), 1 moyen, 2 expert. Renvoie { i, r, c } ou null si rien ne tient.
   * @param {Object[]} pieces Le plateau, puis la pièce de côté ; null si vide
   */
  R.choisir = function (g, pieces, force, y) {
    var s = etat(g), f = pieces.map(function (p) { return p ? p.f : -1; }), m, l = [];
    if (force === 2) return chercher(s, f, 7).suite[0] || null;
    if (force === 1) {
      m = chercher(s, f, 2);
      if (m.suite[0] && y() > 0.12) return m.suite[0];
    }
    f.forEach(function (x, i) { if (x >= 0) places(s, R.FORMES[x], 0).forEach(function (q) { l.push({ i: i, r: q.r, c: q.c, v: q.s.lignes * 14 + q.v * (force ? 0.5 : 0.2) + y() * 24 }); }); });
    l.sort(function (a, b) { return b.v - a.v; });
    return l[0] || null;
  };
  /** Une partie entière sans écran, pour régler la difficulté. o : { mode ou n, force, graine, max } */
  R.partie = function (o) {
    var m = { graine: o.graine || 1 }, y = R.hasard(m), t = o.n ? R.tableau(o.n) : null, g = t ? t.grille.slice() : R.vide(), p = [], x = { poses: 0, score: 0, lignes: 0, secours: 0, cause: 'max' }, c, r, serie = 0, k;
    while (x.poses < (o.max || 2000)) {
      if (!p.some(Boolean)) p = t ? R.tirer(g, t.durete, 0.7, y) : R.suivantes(g, o.mode, x.score, y);
      c = R.choisir(g, p, o.force, y);
      if (!c) {
        if (!t && o.mode) { x.cause = 'bloqué'; break; }
        x.secours++;
        p = R.petites(g, y);
        continue;
      }
      k = R.FORMES[p[c.i].f].n;
      r = R.poser(g, p[c.i], c.r, c.c);
      p[c.i] = null;
      serie = r.lignes ? serie + 1 : 0;
      x.poses++;
      x.lignes += r.lignes;
      x.score += R.points(k, r.lignes, serie, r.vide);
      if (t && !R.etoiles(g)) { x.cause = 'gagné'; break; }
    }
    return x;
  };
  R.vide = function () { var g = []; for (var k = 0; k < 64; k++) g.push(0); return g; };
})(typeof window !== 'undefined' ? window : globalThis);
