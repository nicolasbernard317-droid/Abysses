/**
 * 2_Cerveau - v1.21 - 29/12/2026
 * Comment l'ordinateur joue. Il ne reçoit qu'une « vue » : ses cartes et ce qui s'est passé devant tout le monde.
 * 1. Il imagine des répartitions possibles des cartes cachées, et garde surtout celles qui collent avec les prises et les cartes jouées.
 * 2. Il essaie chaque carte permise dans chacune, et calcule jusqu'au bout les derniers plis.
 * 3. Il choisit parmi les meilleures, selon son caractère : deux donnes pareilles ne se jouent pas toujours pareil.
 */
(function (racine) {
  var B = racine.Belote, R = B.Regles, C = B.Cerveau = {};
  B.versions['2_Cerveau'] = '1.21';
  var POINTS = R.POINTS, FORCE = R.FORCE, SUP = R.SUP, compter = R.compter;
  var NT = C.NT = 31, ND = C.ND = 14;
  // Poids appris sur des milliers de donnes jouées entre ordinateurs (outils/belote/apprendre.cjs)
  C.POIDS = [0.1, -0.24, 0.16, 0.21, -1.57, 0.33, 0.49, -0.12, -0.01, -0.36, 0.08, 0.06, 0, 0.21, -0.18, 0.38, 1.79, 0.45, -0.1, -0.02, -1.13, -0.26, -1.41, -0.31, -1.14, -0.37, -0.54, 0.32, -1.17, -1.11, 0.47];
  C.PRISE = [55, 10, 18.6, 9.8, 4.9, 2.5, 9.2, 0.3, 7.6, 3.1, -0.3, -1.2, -0.8, -0.9];

  // Simulation rapide : une seule donne à la fois, dans des tableaux
  var H = new Int32Array(4), T = new Int32Array(4), P = new Int32Array(2), F = new Int32Array(2), VIDE = new Int32Array(4), MENE = new Int32Array(4), n = 0, entame = 0, atout = 0, preneur = 0, tombees = 0, plis = 0, maitre = 0, haut = -1, trait = new Float64Array(NT);
  function force(c) { return FORCE[c >> 3 === atout ? 1 : 0][c & 7]; }
  function points(c) { return POINTS[c >> 3 === atout ? 1 : 0][c & 7]; }
  function permises(p) {
    var h = H[p], d, meme, a, plus;
    if (!n) return h;
    d = T[0] >> 3;
    meme = h & 255 << 8 * d;
    if (d === atout) {
      if (!meme) return h;
      plus = meme & SUP[1][haut + 1] << 8 * atout;
      return plus || meme;
    }
    if (meme) return meme;
    a = h & 255 << 8 * atout;
    if (!a || (n - maitre) % 2 === 0) return h;
    plus = a & SUP[1][haut + 1] << 8 * atout;
    return plus || a;
  }
  /** Carte qu'aucune carte encore cachée de sa couleur ne peut battre. */
  function reine(c, vues) {
    var s = c >> 3, a = s === atout ? 1 : 0;
    return !((SUP[a][FORCE[a][c & 7] + 1] << 8 * s) & ~vues);
  }
  function poser(c, p) {
    var s = c >> 3, m;
    if (!n) {
      entame = p;
      maitre = 0;
      haut = -1;
      MENE[p] |= 1 << s;
    } else {
      m = T[maitre];
      if (s === m >> 3 ? force(c) > force(m) : s === atout) maitre = n;
      if (s !== T[0] >> 3) VIDE[p] |= 1 << (T[0] >> 3);
    }
    if (s === atout && FORCE[1][c & 7] > haut) haut = FORCE[1][c & 7];
    H[p] &= ~(1 << c);
    tombees |= 1 << c;
    T[n++] = c;
    if (n < 4) return (p + 1) & 3;
    var g = entame + maitre & 3;
    P[g & 1] += points(T[0]) + points(T[1]) + points(T[2]) + points(T[3]) + (plis === 7 ? 10 : 0);
    F[g & 1]++;
    plis++;
    n = 0;
    return g;
  }

  /** Décrit une carte jouable en quelques traits, avec ce que sait le joueur p. */
  function decrire(c, p, t) {
    var s = c >> 3, a = s === atout, f = force(c), v = points(c), h = H[p], vues = tombees | h, reste = compter(255 << 8 * atout & ~vues), camp = (p & 1) === (preneur & 1), part = p + 2 & 3, i, pli, pm, gagne, dernier, m;
    for (i = 0; i < NT; i++) t[i] = 0;
    if (!n) {
      if (a) {
        if (camp) t[reste ? 0 : 1] = 1;
        else t[2] = 1;
        if (reine(c, vues)) t[3] = 1;
        else t[4] = v / 20;
      } else {
        var adv = (VIDE[p + 1 & 3] | VIDE[p + 3 & 3]) >> s & 1;
        if (reine(c, vues)) {
          t[(MENE[0] | MENE[1] | MENE[2] | MENE[3]) >> s & 1 ? 6 : 5] = 1;
          if (adv && reste) t[7] = 1;
        } else {
          t[8] = v / 11;
          if ((c & 7) === 3) t[9] = 1;
          if (reste && h & 255 << 8 * atout && !((h & 255 << 8 * s) & ~(1 << c))) t[10] = 1;
        }
        if (MENE[part] >> s & 1) t[11] = 1;
        if ((MENE[p + 1 & 3] | MENE[p + 3 & 3]) >> s & 1) t[12] = 1;
        if (VIDE[part] >> s & 1 && reste) t[13] = 1;
      }
      t[14] = f / 7;
      return;
    }
    m = T[maitre];
    pli = 0;
    for (i = 0; i < n; i++) pli += points(T[i]);
    pm = (n - maitre) % 2 === 0;
    gagne = s === m >> 3 ? f > force(m) : a;
    dernier = n === 3;
    if (gagne) {
      if (dernier) t[15] = (pli + v) / 20;
      else {
        if (!pm) t[16] = pli / 20;
        if (!a && s === T[0] >> 3) {
          if (reine(c, vues)) t[17] = 1;
          else t[18] = v / 11;
        }
      }
      if (pm) t[23] = 1;
      if (a && T[0] >> 3 === atout) t[29] = f / 7;
    } else if (pm) t[dernier ? 19 : reine(m, vues) && (m >> 3 === atout || !reste) ? 21 : 20] = v / 11;
    else t[22] = v / 11;
    if (a && T[0] >> 3 !== atout) t[24] = v / 20 + 0.2;
    else if (a && !gagne) t[28] = f / 7;
    if (!a && s !== T[0] >> 3) {
      var autres = (h & 255 << 8 * s) & ~(1 << c);
      if (reine(c, vues)) t[25] = 1;
      if (autres && !(autres & autres - 1) && autres === 1 << 8 * s + 3 && (c & 7) !== 7) t[26] = 1;
      if (!autres && h & 255 << 8 * atout) t[27] = 1;
    }
    t[30] = f / 7;
  }
  function noter(poids) {
    for (var i = 0, s = 0; i < NT; i++) s += trait[i] * poids[i];
    return s;
  }
  var note = new Float64Array(8), carte = new Int32Array(8);
  /** Notes de toutes les cartes permises. Renvoie leur nombre. */
  function evaluer(p, poids) {
    var m = permises(p), k = 0, b, c;
    while (m) {
      b = m & -m;
      m ^= b;
      c = 31 - Math.clz32(b);
      carte[k] = c;
      if (m || k) {
        decrire(c, p, trait);
        note[k] = noter(poids);
      }
      k++;
    }
    return k;
  }
  /** Joue vite jusqu'à ce qu'il reste « fin » plis. poids : façon de jouer de chaque place. */
  function derouler(p, poids, fin, hasard) {
    while (plis < 8 - fin || n) {
      var k = evaluer(p, poids[p]), i, g = 0;
      if (k > 1) for (i = 0; i < k; i++) {
        // Un peu de hasard : même loi que le choix proportionnel
        note[i] -= hasard * Math.log(-Math.log(Math.random() + 1e-12) + 1e-12);
        if (note[i] > note[g]) g = i;
      }
      p = poser(carte[g], p);
    }
    return p;
  }

  // Fin de donne calculée exactement, cartes ouvertes. Valeur : points encore à prendre par le camp 0.
  var TAILLE = 1 << 15, cle = new Int32Array(TAILLE), cle2 = new Int32Array(TAILLE), bas = new Int16Array(TAILLE), hautV = new Int16Array(TAILLE), monde = 0;
  // Une place par profondeur pour les cartes à essayer : rien à créer pendant la recherche
  var essais = new Int32Array(33 * 8), rangs = new Int32Array(33 * 8);
  // Valeur et rang de chaque carte pour l'atout du moment, à plat : l'atout passe au-dessus de tout
  var VALEUR = new Int32Array(32), RANG = new Int32Array(32), PLUS = new Int32Array(32), atoutRegle = -1;
  function regler() {
    if (atoutRegle === atout) return;
    atoutRegle = atout;
    for (var c = 0; c < 32; c++) {
      VALEUR[c] = points(c);
      RANG[c] = force(c) + (c >> 3 === atout ? 100 : 0);
      // Les cartes de la même couleur qui battent celle-ci
      PLUS[c] = SUP[c >> 3 === atout ? 1 : 0][force(c) + 1] << 8 * (c >> 3);
    }
  }
  /** Dernier pli : plus aucun choix, il se compte d'un coup. */
  function dernierPli(p) {
    var g = p, i, q, c = 31 - Math.clz32(H[p]), m = c, s = VALEUR[c];
    for (i = 1; i < 4; i++) {
      q = p + i & 3;
      c = 31 - Math.clz32(H[q]);
      s += VALEUR[c];
      if (c >> 3 === m >> 3 ? RANG[c] > RANG[m] : c >> 3 === atout) {
        m = c;
        g = q;
      }
    }
    return g & 1 ? 0 : s + 10;
  }
  function finir(p, alpha, beta) {
    var idx = -1, k2 = 0, a0 = alpha, b0 = beta, m, b, c, v, meilleur, camp0 = !(p & 1), i, k, r = 0, base, t = 0, ft = 0, s;
    if (plis === 8) return 0;
    if (!n) {
      if (plis === 7) return dernierPli(p);
      r = H[0] | H[1] | H[2] | H[3];
      k2 = monde << 2 | p;
      idx = (Math.imul(r, 0x9E3779B1) ^ Math.imul(k2, 0x85EBCA6B)) >>> 17;
      if (cle[idx] === r && cle2[idx] === k2) {
        // Valeur déjà connue exactement : ne pas chercher dans une fenêtre vide, qui donnait parfois un résultat faux
        if (bas[idx] >= hautV[idx] || bas[idx] >= beta) return bas[idx];
        if (hautV[idx] <= alpha) return hautV[idx];
        if (bas[idx] > alpha) alpha = bas[idx];
        if (hautV[idx] < beta) beta = hautV[idx];
      }
      a0 = alpha;
      b0 = beta;
    } else {
      t = T[maitre];
      ft = RANG[t];
    }
    m = permises(p);
    base = (plis * 4 + n) * 8;
    k = 0;
    while (m) {
      b = m & -m;
      m ^= b;
      c = 31 - Math.clz32(b);
      // Deux cartes sans valeur qui se suivent se valent
      if (k && c === i + 1 && !VALEUR[c] && !VALEUR[c - 1] && c >> 3 === c - 1 >> 3 && RANG[c] === RANG[c - 1] + 1) continue;
      i = c;
      v = VALEUR[c];
      if (!n) v = c >> 3 === atout ? RANG[c] - 95 : !(PLUS[c] & r & ~H[p]) ? 30 : -v;
      else v = (c >> 3 === t >> 3 ? RANG[c] > ft : c >> 3 === atout) ? 20 + (n === 3 ? v : c >> 3 === atout ? -v : v) : (n - maitre) % 2 === 0 ? v : -v;
      // Rangées de la plus prometteuse à la moins prometteuse
      s = base + k++;
      while (s > base && rangs[s - 1] < v) {
        rangs[s] = rangs[s - 1];
        essais[s] = essais[s - 1];
        s--;
      }
      rangs[s] = v;
      essais[s] = c;
    }
    meilleur = camp0 ? -1 : 999;
    var se = entame, sm = maitre, sh = haut, sn = n, s0 = T[0], s1 = T[1], s2 = T[2], s3 = T[3], g, pris;
    for (i = 0; i < k; i++) {
      c = essais[base + i];
      // Jouer
      if (!sn) {
        entame = p;
        maitre = 0;
        haut = -1;
      } else if (c >> 3 === t >> 3 ? RANG[c] > ft : c >> 3 === atout) maitre = sn;
      if (RANG[c] - 100 > haut) haut = RANG[c] - 100;
      H[p] &= ~(1 << c);
      T[sn] = c;
      if (sn < 3) {
        n = sn + 1;
        v = finir(p + 1 & 3, alpha, beta);
      } else {
        g = entame + maitre & 3;
        pris = g & 1 ? 0 : VALEUR[s0] + VALEUR[s1] + VALEUR[s2] + VALEUR[c] + (plis === 7 ? 10 : 0);
        plis++;
        n = 0;
        v = pris + finir(g, alpha - pris, beta - pris);
        plis--;
        T[0] = s0;
        T[1] = s1;
        T[2] = s2;
      }
      // Remettre
      H[p] |= 1 << c;
      T[sn] = sn === 0 ? s0 : sn === 1 ? s1 : sn === 2 ? s2 : s3;
      entame = se;
      maitre = sm;
      haut = sh;
      n = sn;
      if (camp0) {
        if (v > meilleur) meilleur = v;
        if (v > alpha) alpha = v;
      } else {
        if (v < meilleur) meilleur = v;
        if (v < beta) beta = v;
      }
      if (alpha >= beta) break;
    }
    if (idx >= 0) {
      if (cle[idx] !== r || cle2[idx] !== k2) {
        cle[idx] = r;
        cle2[idx] = k2;
        bas[idx] = 0;
        hautV[idx] = 999;
      }
      if (meilleur > a0) bas[idx] = Math.max(bas[idx], meilleur);
      if (meilleur < b0) hautV[idx] = Math.min(hautV[idx], meilleur);
    }
    return meilleur;
  }

  /** Ce que la donne rapporte au camp 0, d'après les points finaux de cartes. */
  function valeur(p0, belote, bonus) {
    var t = preneur & 1, p1 = 162 - p0, b0 = belote === 0 ? 20 : 0, b1 = belote === 1 ? 20 : 0, a = bonus ? bonus[0] : 0, b = bonus ? bonus[1] : 0, st, sd;
    if (p0 === 162 || p0 === 0) {
      if (p0) p0 = 252;
      else p1 = 252;
    }
    st = t ? p1 + b1 + b : p0 + b0 + a;
    sd = t ? p0 + b0 + a : p1 + b1 + b;
    if (st > sd) return p0 + b0 + a - p1 - b1 - b;
    if (st === sd) return (t ? 1 : -1) * sd * 0.5;
    sd = (p0 === 252 || p1 === 252 ? 252 : 162) + (t ? b0 : b1) + a + b;
    return t ? sd - b1 : b0 - sd;
  }

  /** Ce que voit un joueur, et rien d'autre. */
  C.vue = function (d, place) {
    return { muette: !!d.muette && place === d.belote, place: place, main: d.mains[place], retourne: d.retourne, donneur: d.donneur, tour: d.tour, paroles: d.paroles, preneur: d.preneur, atout: d.atout, entame: d.entame, pli: d.pli.slice(), plis: d.plis, pts: d.pts.slice(), faits: d.faits.slice(), belote: d.dites || d.belote === place ? d.belote : -1, annonces: d.tirages.filter(function (a) { return a.compte; }).map(function (a) { return { place: a.place, points: a.points }; }) };
  };

  // Place des cartes cachées
  var interdit = new Int32Array(4), manque = new Int32Array(4), fixe = new Int32Array(4), joueesPar = new Int32Array(4), jouees = 0;
  /** Relit la donne : couleurs manquantes, atouts trop petits, cartes connues. */
  function relire(v) {
    var i, k, t, p, c, h, d;
    atout = v.atout;
    regler();
    preneur = v.preneur;
    jouees = 0;
    for (i = 0; i < 4; i++) interdit[i] = fixe[i] = joueesPar[i] = VIDE[i] = MENE[i] = 0;
    function lirePli(cartes, debut) {
      MENE[debut] |= 1 << (cartes[0] >> 3);
      h = -1;
      for (k = 0; k < cartes.length; k++) {
        p = debut + k & 3;
        c = cartes[k];
        d = cartes[0] >> 3;
        jouees |= 1 << c;
        joueesPar[p] |= 1 << c;
        if (k) {
          var g = R.maitre(cartes.slice(0, k), atout), pm = (k - g) % 2 === 0;
          if (c >> 3 !== d) {
            VIDE[p] |= 1 << d;
            interdit[p] |= 255 << 8 * d;
            if (!pm && c >> 3 !== atout && d !== atout) {
              interdit[p] |= 255 << 8 * atout;
              VIDE[p] |= 1 << atout;
            }
          }
          // A joué un atout plus petit : il n'en avait pas de plus fort
          if (c >> 3 === atout && (d === atout || !pm) && FORCE[1][c & 7] < h) interdit[p] |= SUP[1][h + 1] << 8 * atout;
        }
        if (c >> 3 === atout) h = Math.max(h, FORCE[1][c & 7]);
      }
    }
    for (t = 0; t < v.plis.length; t++) lirePli(v.plis[t].cartes, v.plis[t].entame);
    if (v.pli.length) lirePli(v.pli, v.entame);
    for (i = 0; i < 4; i++) {
      manque[i] = 8 - compter(joueesPar[i]);
      interdit[i] |= jouees | v.main;
    }
    fixe[v.place] = v.main;
    if (preneur !== v.place && !(jouees >>> v.retourne & 1)) fixe[preneur] |= 1 << v.retourne;
    if (v.belote >= 0 && v.belote !== v.place) fixe[v.belote] |= (3 << 8 * atout + 5) & ~jouees;
  }
  var reste = new Int32Array(4), M = new Int32Array(4);
  /** Distribue au hasard les cartes cachées, en respectant ce qu'on sait. */
  function imaginer(place) {
    var essai, i, k, p, c, m, cachees, l = [], total, choix;
    cachees = ~jouees;
    for (p = 0; p < 4; p++) cachees &= ~fixe[p];
    for (c = 0; c < 32; c++) if (cachees >>> c & 1) l.push(c);
    for (essai = 0; essai < 60; essai++) {
      var strict = essai < 45, ok = true;
      for (p = 0; p < 4; p++) {
        M[p] = fixe[p];
        reste[p] = p === place ? 0 : manque[p] - compter(fixe[p]);
      }
      // Les cartes qui ont le moins de places d'abord
      var ordre = l.map(function (x) {
        for (var q = 0, w = 0; q < 4; q++) if (q !== place && !(interdit[q] >>> x & 1)) w++;
        return { c: x, w: w + Math.random() * 0.9 };
      }).sort(function (a, b) { return a.w - b.w; });
      for (i = 0; i < ordre.length && ok; i++) {
        c = ordre[i].c;
        total = 0;
        for (p = 0; p < 4; p++) if (reste[p] > 0 && !(strict && interdit[p] >>> c & 1)) total += reste[p];
        if (!total) {
          ok = false;
          break;
        }
        choix = Math.random() * total;
        for (p = 0; p < 4; p++) if (reste[p] > 0 && !(strict && interdit[p] >>> c & 1)) {
          choix -= reste[p];
          if (choix < 0) break;
        }
        while (p > 3 || reste[p] <= 0) p = (p + 3) & 3;
        M[p] |= 1 << c;
        reste[p]--;
      }
      if (ok) return true;
    }
    return false;
  }

  // La prise
  var td = new Float64Array(ND);
  /** Décrit une main pour prendre à « s ». main : 5 cartes ; retournee : la carte retournée. */
  C.decrirePrise = function (main, retournee, s, rang, t) {
    var h = main | 1 << retournee, a = h >>> 8 * s & 255, i, c, m;
    t = t || td;
    for (i = 0; i < ND; i++) t[i] = 0;
    t[0] = 1;
    t[1] = compter(a);
    t[2] = a >> 4 & 1;
    t[3] = a >> 2 & 1;
    t[4] = a >> 7 & 1;
    t[5] = a >> 3 & 1;
    t[6] = (a >> 5 & 3) === 3 ? 1 : 0;
    t[7] = t[2] && t[3] ? 1 : 0;
    for (c = 0; c < 4; c++) if (c !== s) {
      m = h >>> 8 * c & 255;
      if (m >> 7) t[8]++;
      if (m >> 3 & 1 && (m >> 7 || compter(m) > 2)) t[9]++;
      if (!m) t[10]++;
      else if (compter(m) === 1 && !(m >> 7)) t[11]++;
    }
    t[12] = rang === 0 ? 1 : 0;
    t[13] = Math.max(0, t[1] - 4);
    return t;
  };
  /** Points attendus par le camp de celui qui prend. */
  C.estimerPrise = function (main, retournee, s, rang) {
    C.decrirePrise(main, retournee, s, rang, td);
    for (var i = 0, v = 0; i < ND; i++) v += td[i] * C.PRISE[i];
    // Sans le valet, il faut trois atouts : avec deux, prendre fait perdre une vingtaine de points (outils/belote/prise_reel.cjs)
    if (!td[2] && td[1] < 3) v -= td[1] < 2 ? 25 : 14;
    return v;
  };
  C.SEUIL = [96, 94];
  C.FLOU = 5;
  function chance(v, seuil, flou) { return 1 / (1 + Math.exp((seuil - v) / flou)); }
  /** Chance que ce joueur, avec cette main, ait parlé comme il l'a fait. modele : { seuil: [2], flou } */
  function vraisemblancePrise(v, p, main8, modele) {
    var l = R.cartes(main8 & ~(p === v.preneur ? 1 << v.retourne : 0)), h = 0, i, k, q = 1, s, m, t, rang = (p - v.donneur + 3) % 4;
    // Il parlait avec cinq cartes : en tirer cinq au hasard
    for (i = 0; i < 5 && l.length; i++) {
      k = Math.floor(Math.random() * l.length);
      h |= 1 << l[k];
      l[k] = l[l.length - 1];
      l.pop();
    }
    for (i = 0; i < v.paroles.length; i++) {
      t = v.paroles[i];
      if (t.place !== p) continue;
      if (t.tour === 0) m = C.estimerPrise(h, v.retourne, v.retourne >> 3, rang);
      else if (t.couleur >= 0) m = C.estimerPrise(h, v.retourne, t.couleur, rang);
      else for (m = 0, s = 0; s < 4; s++) if (s !== v.retourne >> 3) m = Math.max(m, C.estimerPrise(h, v.retourne, s, rang));
      s = chance(m, modele.seuil[t.tour], modele.flou);
      q *= 0.03 + 0.97 * (t.couleur >= 0 ? s : 1 - s);
    }
    return q;
  }
  /** Chance que les autres aient joué ces cartes-là, avec ces mains-là. */
  function vraisemblanceJeu(v, modeles, puissance) {
    var q = 0, t, k, p, i, c, m, s, plus, l = v.pli.length ? v.plis.concat({ cartes: v.pli, entame: v.entame }) : v.plis;
    for (p = 0; p < 4; p++) H[p] = M[p] | joueesPar[p];
    n = plis = tombees = P[0] = P[1] = F[0] = F[1] = 0;
    for (p = 0; p < 4; p++) VIDE[p] = MENE[p] = 0;
    for (t = 0; t < l.length; t++) for (k = 0; k < l[t].cartes.length; k++) {
      p = l[t].entame + k & 3;
      c = l[t].cartes[k];
      if (p !== v.place && modeles[p].sait) {
        i = evaluer(p, modeles[p].poids);
        if (i > 1) {
          s = 0;
          plus = -1e9;
          for (m = 0; m < i; m++) plus = Math.max(plus, note[m]);
          for (m = 0; m < i; m++) {
            var e = Math.exp(note[m] - plus);
            s += e;
            if (carte[m] === c) var moi = e;
          }
          q += Math.log(0.04 + 0.96 * (moi || 0) / s);
          moi = 0;
        }
      }
      poser(c, p);
    }
    return Math.exp(q * puissance);
  }
  /** Des mains cachées possibles : { m: mains, j: déjà jouées, q: vraisemblance d'après les paroles }. */
  C.mondes = function (v, nombre) {
    var l = [], w, p, q;
    for (w = 0; w < nombre; w++) {
      relire(v);
      if (!imaginer(v.place)) break;
      q = 1;
      for (p = 0; p < 4; p++) if (p !== v.place) q *= vraisemblancePrise(v, p, M[p] | joueesPar[p], C.MODELE);
      l.push({ m: Array.from(M), q: q, j: Array.from(joueesPar) });
    }
    return l;
  };
  C.MODELE = { poids: C.POIDS, seuil: C.SEUIL, flou: C.FLOU };

  /**
   * Vaut chaque carte permise.
   * @param {Object} v Vue du joueur
   * @param {Object} o { mondes, temps (ms), fin : plis calculés exactement, prises, jeu : tenir compte des prises et des cartes, modeles : [4] }
   * @return {{cartes: number[], valeurs: number[], points: number[], mondes: number}} valeurs du point de vue du joueur
   */
  /** Poids des habitudes selon le nombre de cartes qui restent en main. */
  C.HABITUDE = [1, 1, 0.02, 0.02, 0.5, 1, 1, 1, 1];
  C.analyser = function (v, o) {
    var liste, k, w, i, poids, somme = 0, val, pts, depart = racine.performance ? racine.performance.now() : Date.now(), camp = v.place & 1, modeles = o.modeles || [C.MODELE, C.MODELE, C.MODELE, C.MODELE], bonus = [0, 0], fait = 0, faites, p, q, sVIDE = new Int32Array(4), sMENE = new Int32Array(4), x, bel, atoutsRD, plis0 = v.plis.length, facons = modeles.map(function (m) { return m.poids; });
    v.annonces.forEach(function (a) { bonus[a.place & 1] += a.points; });
    liste = R.cartes(R.permises(v.main, v.pli, v.atout));
    val = liste.map(function () { return 0; });
    pts = val.slice();
    relire(v);
    // Première idée, celle d'un bon joueur : elle pèse d'autant plus que le calcul est court
    // En fin de donne le calcul voit tout : les habitudes ne servent plus qu'à départager (remarque de Nicolas, mesurée par outils/belote/fin_de_donne.cjs)
    var idee = null, part = 0, habitude = C.HABITUDE[8 - v.plis.length];
    if (o.idee) {
      idee = C.idees(v, C.POIDS);
      part = habitude * o.idee / (habitude * o.idee + o.mondes);
    }
    // Le manuel : ses règles, et ce que disent les appels
    var avis = o.manuel && B.Manuel ? B.Manuel.juger(v, o.habitudes) : null, sur = fixe.slice(), gros = o.manuel && B.Manuel ? B.Manuel.gros(v, o.habitudes) : [], sansGros = interdit.slice();
    for (i = 0; i < 4; i++) {
      sVIDE[i] = VIDE[i];
      sMENE[i] = MENE[i];
    }
    atoutsRD = 3 << 8 * v.atout + 5;
    for (w = 0; w < o.mondes; w++) {
      if (o.temps && w > 5 && (racine.performance ? racine.performance.now() : Date.now()) - depart > o.temps) break;
      if (avis && avis.appels.length) {
        for (p = 0; p < 4; p++) fixe[p] = sur[p];
        avis.appels.forEach(function (x) { if (Math.random() < x.chance && !(interdit[x.place] >>> x.carte & 1) && !((fixe[0] | fixe[1] | fixe[2] | fixe[3]) >>> x.carte & 1) && compter(fixe[x.place]) < manque[x.place]) fixe[x.place] |= 1 << x.carte; });
      }
      if (gros.length) {
        for (p = 0; p < 4; p++) interdit[p] = sansGros[p];
        gros.forEach(function (x) { if (Math.random() < x.chance) interdit[x.place] |= x.sous << 8 * v.atout; });
      }
      if (!imaginer(v.place)) break;
      poids = 1;
      if (o.prises) for (p = 0; p < 4; p++) if (p !== v.place && modeles[p].sait) poids *= vraisemblancePrise(v, p, M[p] | joueesPar[p], modeles[p]);
      if (o.jeu && plis0 + v.pli.length) poids *= vraisemblanceJeu(v, modeles, o.jeu);
      if (poids < 1e-9) poids = 1e-9;
      bel = -1;
      if (!v.muette) for (p = 0; p < 4; p++) if (((M[p] | joueesPar[p]) & atoutsRD) === atoutsRD) bel = p & 1;
      somme += poids;
      fait++;
      monde = monde + 1 & 0xffffff;
      for (k = 0; k < liste.length; k++) {
        for (i = 0; i < 4; i++) {
          H[i] = M[i];
          VIDE[i] = sVIDE[i];
          MENE[i] = sMENE[i];
        }
        P[0] = v.pts[0];
        P[1] = v.pts[1];
        F[0] = F[1] = 0;
        plis = plis0;
        tombees = jouees;
        entame = v.entame;
        for (i = 0; i < v.pli.length; i++) T[i] = v.pli[i];
        n = v.pli.length;
        if (n) {
          maitre = R.maitre(v.pli, atout);
          haut = -1;
          for (i = 0; i < n; i++) if (T[i] >> 3 === atout && FORCE[1][T[i] & 7] > haut) haut = FORCE[1][T[i] & 7];
        }
        q = poser(liste[k], v.place);
        if (plis < 8 - o.fin || n && 8 - plis > o.fin) q = derouler(q, facons, o.fin, 0.6);
        x = P[0] + (plis < 8 ? finir(q, -1, 999) : 0);
        pts[k] += poids * (camp ? 162 - x : x);
        x = valeur(x, bel, bonus);
        val[k] += poids * (camp ? -x : x);
      }
    }
    return { regles: avis ? avis.regles : null, cartes: liste, valeurs: val.map(function (y, h) { return (1 - part) * y / (somme || 1) + (idee ? part * 14 * idee[h] : 0) + (avis ? avis.points[h] * o.manuel * habitude : 0); }), points: pts.map(function (y) { return y / (somme || 1); }), mondes: fait };
  };

  /** Note de chaque carte permise, dans l'ordre de R.cartes, pour une façon de jouer. */
  C.idees = function (v, poids) {
    var l = R.cartes(R.permises(v.main, v.pli, v.atout)), k, i, z = l.map(function () { return 0; }), m = 0;
    relire(v);
    for (i = 0; i < 4; i++) H[i] = 0;
    H[v.place] = v.main;
    tombees = jouees;
    entame = v.entame;
    plis = v.plis.length;
    n = v.pli.length;
    haut = -1;
    for (i = 0; i < n; i++) {
      T[i] = v.pli[i];
      if (T[i] >> 3 === atout && FORCE[1][T[i] & 7] > haut) haut = FORCE[1][T[i] & 7];
    }
    if (n) maitre = R.maitre(v.pli, atout);
    k = evaluer(v.place, poids);
    if (k < 2) return z;
    for (i = 0; i < k; i++) z[l.indexOf(carte[i])] = note[i];
    m = Math.max.apply(null, z);
    return z.map(function (y) { return y - m; });
  };

  /** Choix rapide, sans réfléchir : la façon de jouer d'un joueur correct. hasard : 0 toujours pareil. */
  C.vite = function (v, poids, hasard, manuel) {
    var k, i, g = 0, s = 0, plus = -1e9, x, avis = manuel && B.Manuel ? B.Manuel.juger(v) : null;
    relire(v);
    for (i = 0; i < 4; i++) H[i] = 0;
    H[v.place] = v.main;
    tombees = jouees;
    entame = v.entame;
    plis = v.plis.length;
    n = v.pli.length;
    haut = -1;
    for (i = 0; i < n; i++) {
      T[i] = v.pli[i];
      if (T[i] >> 3 === atout && FORCE[1][T[i] & 7] > haut) haut = FORCE[1][T[i] & 7];
    }
    if (n) maitre = R.maitre(v.pli, atout);
    k = evaluer(v.place, poids);
    if (k === 1) return carte[0];
    if (avis) for (i = 0; i < k; i++) note[i] += manuel * avis.points[avis.cartes.indexOf(carte[i])];
    for (i = 0; i < k; i++) if (note[i] > plus) {
      plus = note[i];
      g = i;
    }
    if (!hasard) return carte[g];
    for (i = 0; i < k; i++) s += Math.exp((note[i] - plus) / hasard);
    x = Math.random() * s;
    for (i = 0; i < k; i++) {
      x -= Math.exp((note[i] - plus) / hasard);
      if (x < 0) return carte[i];
    }
    return carte[g];
  };
  /** Traits de chaque carte permise, pour apprendre. */
  C.traits = function (v) {
    var l;
    C.vite(v, C.POIDS, 0);
    l = R.cartes(permises(v.place));
    return l.map(function (c) {
      var t = new Float64Array(NT);
      decrire(c, v.place, t);
      return { carte: c, traits: t };
    });
  };
  /** Une donne finie vite par quatre joueurs corrects : points de cartes du camp 0. */
  C.derouler = function (d, hasard) {
    var i, q;
    atout = d.atout;
    regler();
    preneur = d.preneur;
    for (i = 0; i < 4; i++) {
      H[i] = d.mains[i];
      VIDE[i] = MENE[i] = 0;
    }
    P[0] = P[1] = F[0] = F[1] = n = plis = tombees = 0;
    q = derouler(d.entame, [C.POIDS, C.POIDS, C.POIDS, C.POIDS], 0, hasard);
    return P[0];
  };
  /** Points finaux du camp 0 pour chaque carte permise, toutes cartes ouvertes. Pour les essais. */
  C.exact = function (d) {
    var l = R.cartes(R.permises(d.mains[d.main], d.pli, d.atout));
    return l.map(function (c) {
      var i, q;
      atout = d.atout;
      regler();
      preneur = d.preneur;
      monde = monde + 1 & 0xffffff;
      for (i = 0; i < 4; i++) {
        H[i] = d.mains[i];
        VIDE[i] = MENE[i] = 0;
      }
      P[0] = d.pts[0];
      P[1] = d.pts[1];
      plis = d.plis.length;
      n = d.pli.length;
      entame = d.entame;
      tombees = ~(H[0] | H[1] | H[2] | H[3]);
      haut = -1;
      for (i = 0; i < n; i++) {
        T[i] = d.pli[i];
        if (T[i] >> 3 === atout && FORCE[1][T[i] & 7] > haut) haut = FORCE[1][T[i] & 7];
      }
      if (n) maitre = R.maitre(d.pli, atout);
      q = poser(c, d.main);
      return P[0] + (plis < 8 ? finir(q, -1, 999) : 0);
    });
  };
  C.valeur = function (d, p0) {
    preneur = d.preneur;
    return valeur(p0, d.belote < 0 ? -1 : d.belote & 1, null);
  };
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : globalThis);
