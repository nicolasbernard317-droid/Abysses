/**
 * 11_Note - v1.21 - 30/12/2026
 * La note du joueur, sur 20 : la qualité de ses choix, jamais la chance ni le résultat. Chaque carte est comparée à la meilleure,
 * avec ce qu'il pouvait savoir à ce moment-là. 0 : des cartes au hasard. 20 : toujours la meilleure.
 */
(function (racine) {
  var B = racine.Belote, R = B.Regles, C = B.Cerveau, J = B.Joueurs, X = B.Manuel, N = B.Note = {};
  B.versions['11_Note'] = '1.21';
  /**
   * Le calcul seul, en vrais points, sans les habitudes du manuel : comparé à 300 donnes jouées jusqu'au bout pour chaque choix, il est bien plus juste
   * que la note qui sert à choisir une carte (outils/belote/juge.cjs). Il se trompe encore d'environ
   * 6 points : EGAL est toujours retiré de la perte, et deux cartes plus proches que ça se valent.
   */
  N.EGAL = 6;
  /** Le même retrait, quand la carte a été rejouée jusqu'au bout : le calcul se trompe moins. */
  N.DOUTE = 5;
  /** Perte, après ce retrait, à partir de laquelle c'est une erreur. */
  N.ERREUR = 9;
  /** Une seule catastrophe ne doit pas effacer toute une partie. */
  N.PLAFOND = 45;
  N.CALCUL = { mondes: 800, fin: 2, temps: 450 };

  /**
   * Le calcul rapide joue cartes ouvertes : il se trompe quand il faut deviner. Les cartes en lice sont donc rejouées jusqu'au bout, sur les mêmes mains
   * imaginées, par quatre joueurs qui ne voient que leur jeu. mains : au plus, moins quand le résultat est clair ; temps : en ms ; large : cartes assez proches de
   * la meilleure pour être en lice ; poids : nombre de mains qui vaut autant que le calcul rapide. Réglé sur 405 vrais choix(outils/belote/juge2.cjs).
   */
  N.REJOUER = { mains: 400, mini: 60, temps: 2500, large: 25, poids: 90 };
  /** Un joueur correct et très rapide : les règles sûres, puis son idée, puis un petit calcul dans les quatre derniers plis. Cinq fois plus vite que les ordinateurs du jeu, presque aussi juste. */
  N.vif = function (v, habitudes) {
    var l = R.cartes(R.permises(v.main, v.pli, v.atout)), g, r;
    if (l.length < 2) return l[0];
    g = sure(v, habitudes);
    if (g >= 0) return g;
    if (v.plis.length < 4) g = C.vite(v, C.POIDS, 0, 0.25);
    else {
      r = C.analyser(v, { mondes: 8, fin: 3, manuel: J.MANUEL, idee: J.IDEE, habitudes: habitudes });
      g = r.cartes[r.valeurs.indexOf(Math.max.apply(null, r.valeurs))];
    }
    r = X.plusGrosse(v, g);
    return r < 0 ? g : r;
  };
  /** La carte qu'une règle sûre demande, ou -1. */
  function sure(v, habitudes) {
    var g = X.atoutAJouer(v, habitudes) || X.attaquer(v), k = g ? g.carte : X.asTroisieme(v);
    if (k < 0) k = X.couperRoi(v);
    if (k < 0) k = X.sauverAtout(v);
    return k < 0 ? X.donnerDix(v) : k;
  }
  function finir(d, habitudes) {
    while (!d.fini) R.jouer(d, N.vif(C.vue(d, d.main), habitudes));
    return d.fini.marque[0] - d.fini.marque[1];
  }
  /** Moyenne de chaque carte, en points marqués par le camp du joueur moins l'autre. posee : sa place dans la liste, pour s'arrêter dès que c'est clair. Renvoie { valeurs, mains }, ou null. */
  N.rejouer = function (v, cartes, habitudes, o, posee) {
    var H = habitudes || [0, 1, 2, 3].map(function () { return X.ORDINATEUR; }), debut = Date.now(), w = C.mondes(v, 4 * o.mains), total = 0, s = cartes.map(function () { return 0; }), s2 = s.slice(), n, i, x, y, r, br = 3 << 8 * v.atout + 5, sens = v.place & 1 ? -1 : 1;
    w.forEach(function (z) { total += z.q; });
    if (!total) return null;
    function partie(monde, c) {
      var d = { mains: monde.m.slice(), donneur: v.donneur, retourne: v.retourne, tour: v.tour, paroles: v.paroles, preneur: v.preneur, atout: v.atout, entame: v.entame, main: v.place, pli: v.pli.slice(), plis: v.plis.slice(), pts: v.pts.slice(), faits: v.faits.slice(), belote: -1, dites: 0, tirages: [], fini: null }, p;
      d.mains[v.place] = v.main;
      for (p = 0; p < 4; p++) if (((d.mains[p] | monde.j[p]) & br) === br) d.belote = p;
      if (d.belote >= 0) d.dites = [5, 6].filter(function (k) { return monde.j[d.belote] >>> 8 * v.atout + k & 1; }).length;
      R.jouer(d, c);
      return sens * finir(d, H);
    }
    /** La perte est-elle sûrement petite, ou sûrement grande ? */
    function clair() {
      var k, m = -1e9, e = 0, z;
      for (k = 0; k < s.length; k++) if (k !== posee) {
        z = (s[k] - s[posee]) / n;
        if (z > m) {
          m = z;
          e = Math.sqrt(Math.max(0, s2[k] / n - z * z) / n);
        }
      }
      return m + 2 * e < N.EGAL || m - 2 * e > N.EGAL + N.ERREUR;
    }
    for (n = 0; n < o.mains; n++) {
      if (n >= o.mini && (Date.now() - debut > o.temps || posee >= 0 && n % 20 === 0 && clair())) break;
      x = Math.random() * total;
      for (i = 0; i < w.length - 1; i++) {
        x -= w[i].q;
        if (x < 0) break;
      }
      y = w[i];
      r = cartes.map(function (c) { return partie(y, c); });
      for (i = 0; i < r.length; i++) {
        s[i] += r[i];
        if (posee >= 0) s2[i] += (r[i] - r[posee]) * (r[i] - r[posee]);
      }
    }
    return { valeurs: s.map(function (z) { return z / n; }), mains: n };
  };

  function moyenne(l) { return l.reduce(function (a, b) { return a + b; }, 0) / l.length; }
  /** Corrige les valeurs du calcul rapide avec des parties jouées jusqu'au bout. */
  function approfondir(v, a, i, habitudes) {
    var plus = Math.max.apply(null, a.valeurs), l = a.cartes.map(function (_, k) { return k; }).filter(function (k) { return k === i || plus - a.valeurs[k] < N.REJOUER.large; }), r, q, x, y;
    if (l.length < 2) return;
    r = N.rejouer(v, l.map(function (k) { return a.cartes[k]; }), habitudes, N.REJOUER, l.indexOf(i));
    if (!r) return;
    q = r.mains / (r.mains + N.REJOUER.poids);
    x = moyenne(l.map(function (k) { return a.valeurs[k]; }));
    y = moyenne(r.valeurs);
    l.forEach(function (k, z) { a.valeurs[k] = x + q * (r.valeurs[z] - y) + (1 - q) * (a.valeurs[k] - x); });
  }
  /** Ce qu'on peut reprocher à une carte, d'après ce qui se voyait. */
  function reproche(v, c, mieux, regle) {
    var A = v.atout, n = v.pli.length, g, ami, gagne, aurait;
    if (!n) return mieux >> 3 === A && c >> 3 !== A && (v.preneur & 1) === (v.place & 1) ? 'atout' : regle === 'reponse' ? 'appel' : 'autre';
    g = R.maitre(v.pli, A);
    ami = (n - g) % 2 === 0;
    gagne = R.maitre(v.pli.concat(c), A) === n;
    aurait = R.maitre(v.pli.concat(mieux), A) === n;
    if (ami && gagne && c >> 3 === A && v.pli[0] >> 3 !== A) return 'coupe';
    if (ami && R.points(mieux, A) - R.points(c, A) > 3) return 'points';
    if (!ami && !gagne && R.points(c, A) - R.points(mieux, A) > 3) return 'cadeau';
    if (!ami && !gagne && aurait) return 'prendre';
    return 'autre';
  }
  /**
   * Juge une carte.
   * @param {Object} v Vue du joueur, avant de poser
   * @param {number} c Carte posée
   * @param {boolean} fond Rejouer les cartes en lice jusqu'au bout : bien plus juste, une à deux secondes sur un téléphone
   * @return {Object|null} null s'il n'avait pas le choix. perte : points perdus face à la meilleure carte. enjeu : ce que perdrait un joueur au hasard.
   *   genre : beau, juste, petite, erreur. faute : ce qu'on peut lui reprocher
   */
  N.carte = function (v, c, habitudes, fond) {
    var l = R.cartes(R.permises(v.main, v.pli, v.atout)), a, i, plus, k, mieux, perte, as, ruse, evident, r, texte = '';
    if (l.length < 2) return null;
    a = C.analyser(v, N.CALCUL);
    i = a.cartes.indexOf(c);
    k = sure(v, habitudes);
    if (fond && c !== k) approfondir(v, a, i, habitudes);
    plus = Math.max.apply(null, a.valeurs);
    mieux = a.cartes[a.valeurs.indexOf(plus)];
    perte = plus - a.valeurs[i];
    r = { enjeu: Math.min(N.PLAFOND, plus - moyenne(a.valeurs)) };
    // Suivre une règle sûre n'est jamais une faute, même quand le calcul préfère autre chose. Rejouée jusqu'au bout, la carte n'a plus besoin des estimations de la ruse
    as = !fond && k < 0 && J.garderAs(v);
    ruse = !fond && k < 0 && !as && X.ruseAtout(v);
    if (k >= 0) {
      if (c === k) perte = 0;
      else if (perte > N.EGAL) mieux = k;
    } else if (as && as.gain > -20 && (c === as.as || c === as.bas)) {
      perte = Math.max(0, c === as.as ? as.gain : -as.gain);
      mieux = as.gain > 0 ? as.bas : as.as;
      texte = X.TEXTES[as.gain > 0 ? 'garder' : 'prendre'];
      // Garder son as quand c'est payant : bien vu
      if (c === as.bas && as.gain > 5) r.fin = true;
    } else if (ruse && c === ruse.choix[0].carte) {
      perte = Math.max(0, -ruse.choix[0].gain);
      if (ruse.choix[0].gain > 5) r.fin = true;
    } else if (ruse && c === ruse.bas) {
      perte = Math.max(perte, ruse.choix[0].gain);
      if (ruse.choix[0].gain > 0) {
        mieux = ruse.choix[0].carte;
        texte = X.TEXTES.ruse;
      }
    } else if (c === X.viderCouleur(v, mieux)) perte = 0;
    perte = c === mieux ? 0 : Math.max(0, Math.min(N.PLAFOND, perte) - (fond ? N.DOUTE : N.EGAL));
    r.enjeu = Math.max(r.enjeu, perte / 2);
    r.perte = Math.round(perte * 10) / 10;
    r.enjeu = Math.round(r.enjeu * 10) / 10;
    r.mieux = perte ? mieux : c;
    if (!perte && !r.fin) {
      evident = C.vite(v, C.POIDS, 0, 0);
      r.fin = evident !== c && a.valeurs[i] - a.valeurs[a.cartes.indexOf(evident)] > 7;
    }
    r.genre = perte > N.ERREUR ? 'erreur' : perte ? 'petite' : r.fin ? 'beau' : 'juste';
    if (perte) {
      r.faute = reproche(v, c, r.mieux, X.juger(v, habitudes).regles[l.indexOf(r.mieux)]);
      r.raison = texte || J.raison(v, r.mieux, habitudes);
    } else if (r.fin) r.raison = texte || J.raison(v, c, habitudes);
    delete r.fin;
    return r;
  };
  /** Ce que rapporte une prise, selon la main : PENTE points par point de main, à partir de ZERO sous le seuil. 10 000 prises jouées des deux façons (outils/belote/note_prise.cjs). */
  N.PENTE = 2.2;
  N.ZERO = 7;
  /** Une parole compte au plus comme deux belles erreurs de carte : la note parle surtout du jeu. */
  N.PLAFOND_PRISE = 30;
  /**
   * Juge une parole : prendre, ou passer. Une main sans question ne compte pas.
   * @param {number} couleur Atout choisi, -1 s'il passe
   * @param {boolean} fond Rejouer la donne des deux façons : la formule se trompe d'environ 18 points, main par main
   */
  N.prise = function (v, couleur, habitudes, fond) {
    if (fond) return priseRejouee(v, couleur, habitudes);
    var k = J.conseilPrise(v), rang = (v.place - v.donneur + 3) % 4, seuil = C.SEUIL[v.tour], main = k.points - seuil, e = main, perte = 0, mieux = couleur;
    if (couleur < 0) {
      if (main < -22) return null;
      if (main > 2) {
        perte = (main + N.ZERO) * N.PENTE;
        mieux = k.meilleure;
      }
    } else {
      e = C.estimerPrise(v.main, v.retourne, couleur, rang) - seuil;
      if (e < -10) {
        perte = (-e - N.ZERO) * N.PENTE;
        mieux = -1;
      }
      // Bonne idée de prendre, mais pas dans la bonne couleur
      if (couleur !== k.meilleure && main - e > 8 && main >= 0) {
        perte = Math.max(perte, (main - e) * N.PENTE);
        mieux = k.meilleure;
      }
    }
    perte = Math.max(0, Math.min(N.PLAFOND_PRISE, perte) - N.EGAL);
    return { perte: Math.round(perte * 10) / 10, enjeu: Math.round(Math.max(perte / 2, Math.min(12, Math.abs(main + N.ZERO) * N.PENTE / 2)) * 10) / 10, genre: perte > N.ERREUR ? 'erreur' : perte ? 'petite' : 'juste', prise: couleur, mieux: mieux };
  };
  /** Ce que rapporte cette couleur, face à passer : la formule et les donnes rejouées, chacune selon sa précision. */
  function gainPrise(v, couleur, habitudes, o) {
    var f = (C.estimerPrise(v.main, v.retourne, couleur, (v.place - v.donneur + 3) % 4) - C.SEUIL[v.tour] + 4) * N.PENTE, r = N.reparler(v, couleur, habitudes, o), a, b;
    if (!r) return f;
    a = 1 / (N.REPARLER.ecart * N.REPARLER.ecart);
    b = 1 / (r.marge * r.marge);
    return (f * a + r.gain * b) / (a + b);
  }
  function priseRejouee(v, couleur, habitudes) {
    var k = J.conseilPrise(v), main = k.points - C.SEUIL[v.tour], choix = couleur < 0 ? k.meilleure : couleur, g, perte, mieux = couleur, x;
    if (couleur < 0 && main < -22) return null;
    g = gainPrise(v, choix, habitudes, N.REPARLER);
    perte = couleur < 0 ? g : -g;
    if (perte > 0) mieux = couleur < 0 ? choix : -1;
    // Bonne idée de prendre, mais pas dans la bonne couleur
    if (couleur >= 0 && couleur !== k.meilleure) {
      x = gainPrise(v, k.meilleure, habitudes, N.REPARLER) - g;
      if (x > perte && x > -g) {
        perte = x;
        mieux = k.meilleure;
      }
    }
    perte = Math.max(0, Math.min(N.PLAFOND_PRISE, perte) - N.EGAL);
    return { perte: Math.round(perte * 10) / 10, enjeu: Math.round(Math.max(perte / 2, Math.min(12, Math.abs(g) / 2)) * 10) / 10, genre: perte > N.ERREUR ? 'erreur' : perte ? 'petite' : 'juste', prise: couleur, mieux: mieux };
  }
  /** Le conseil « ? » : prendre ou passer, après avoir rejoué la donne. Même forme que J.conseilPrise. */
  N.conseilPrise = function (v, habitudes, temps) {
    var k = J.conseilPrise(v), rang = (v.place - v.donneur + 3) % 4, l = [0, 1, 2, 3].filter(function (s) { return (s === v.retourne >> 3) === (v.tour === 0); }), m = -1e9, c = -1;
    if (k.points - C.SEUIL[v.tour] < -25) return k;
    l = l.map(function (s) { return { s: s, e: C.estimerPrise(v.main, v.retourne, s, rang) }; }).sort(function (a, b) { return b.e - a.e; }).slice(0, 2);
    l.forEach(function (x) {
      if (x.e < l[0].e - 12) return;
      var g = gainPrise(v, x.s, habitudes, { mains: 1500, mini: 200, temps: temps / l.length });
      if (g > m) {
        m = g;
        c = x.s;
      }
    });
    return { couleur: m >= 0 ? c : -1, meilleure: c, points: Math.round(C.SEUIL[0] + m / N.PENTE) };
  };
  /**
   * Le partenaire du joueur prend ou passe : quand sa main est douteuse, il rejoue la donne au lieu de se fier à la formule.
   * Son caractère compte à moitié. +3 points par main douteuse (outils/belote/prises_ordis.cjs). o : comme J.parler
   */
  N.parler = function (v, o, habitudes, temps) {
    var k = J.conseilPrise(v), main = k.points - C.SEUIL[v.tour], r;
    if (main < -25 || main > 22) return J.parler(v, o);
    r = N.conseilPrise(v, habitudes, temps);
    return r.points - C.SEUIL[0] >= o.humeur / 2 + J.audace(o) ? r.meilleure : -1;
  };
  /** Une prise rejouée : mains au plus, moins si c'est clair ; ecart : erreur habituelle de la formule, en points par donne. */
  N.REPARLER = { mains: 1500, mini: 200, temps: 4000, ecart: 18 };
  /**
   * Prendre à cette couleur, ou passer : la donne est imaginée avec ses cinq cartes et ce que les autres ont dit, et jouée des deux façons.
   * @return {{gain: number, marge: number, mains: number}|null} gain : ce que rapporte la prise, face à passer
   */
  N.reparler = function (v, couleur, habitudes, o) {
    var H = habitudes || [0, 1, 2, 3].map(function () { return X.ORDINATEUR; }), debut = Date.now(), cartes = R.cartes(v.main), noms = Object.keys(J.PERSOS), s = 0, s2 = 0, n = 0, essais, m, e, g;
    function parler(d) { return J.parler(C.vue(d, d.parle), { humeur: J.humeur(noms[Math.floor(Math.random() * noms.length)]), niveau: 2, ami: false, perso: 'marcel' }); }
    function suite(d, r) {
      while (r === 'suite') r = R.parler(d, parler(d));
      return r === 'prise' ? (v.place & 1 ? -1 : 1) * finir(d, H) : 0;
    }
    function copier(d) { return Object.assign({}, d, { mains: d.mains.slice(), paroles: d.paroles.slice(), pli: [], plis: [], pts: [0, 0], faits: [0, 0], tirages: [] }); }
    for (essais = 0; n < o.mains && essais < o.mains * 40; essais++) {
      if (n >= o.mini && n % 50 === 0) {
        m = s / n;
        e = Math.sqrt(Math.max(1, s2 / n - m * m) / n);
        if (Math.abs(m) > N.EGAL + N.ERREUR + 2.5 * e) break;
      }
      if (essais % 20 === 0 && Date.now() - debut > o.temps) break;
      var reste = R.melanger(Math.random).filter(function (c) { return c !== v.retourne && cartes.indexOf(c) < 0; }), paquet = [], z = 0, y = 0, q, d, r = 'suite', c2;
      for (q = 0; q < 32; q++) paquet.push(q === 20 ? v.retourne : q < 20 && (v.donneur + 1 + (q < 12 ? Math.floor(q / 3) : Math.floor((q - 12) / 2))) % 4 === v.place ? cartes[y++] : reste[z++]);
      d = R.donner(v.donneur, paquet);
      while (r === 'suite' && !(d.parle === v.place && d.tour === v.tour)) r = R.parler(d, d.parle === v.place ? -1 : parler(d));
      if (r !== 'suite') continue;
      c2 = copier(d);
      g = suite(d, R.parler(d, couleur)) - suite(c2, R.parler(c2, -1));
      s += g;
      s2 += g * g;
      n++;
    }
    if (n < 40) return null;
    m = s / n;
    return { gain: m, marge: Math.sqrt(Math.max(1, s2 / n - m * m) / n), mains: n };
  };
  /** Belote oubliée : vingt points perdus. */
  N.OUBLI = { perte: 20, enjeu: 10, genre: 'erreur', oubli: true };
  /** Rejoue une donne finie et note tous les choix d'un joueur, sauf ceux des plis déjà jugés (avis : { pli: jugement }). */
  N.donne = function (d, place, habitudes, avis, fond) {
    var g = { mains: d.depart.slice(), donneur: d.donneur, retourne: d.retourne, tour: d.tour, paroles: d.paroles, preneur: d.preneur, atout: d.atout, entame: (d.donneur + 1) % 4, main: (d.donneur + 1) % 4, pli: [], plis: [], pts: [0, 0], faits: [0, 0], belote: d.belote, dites: 0, tirages: d.tirages || [], fini: null }, l = [];
    d.plis.forEach(function (p, i) {
      p.cartes.forEach(function (c) {
        if (g.main === place) {
          var r = avis && avis[i] !== undefined ? avis[i] : N.carte(C.vue(g, place), c, habitudes, fond);
          if (r) l.push(Object.assign({ pli: i, jouee: c }, r));
        }
        R.jouer(g, c);
      });
    });
    return l;
  };

  // Comptes
  N.vide = function () { return { perte: 0, enjeu: 0, justes: 0, beaux: 0, petites: 0, erreurs: 0 }; };
  var CASES = { juste: 'justes', beau: 'beaux', petite: 'petites', erreur: 'erreurs' };
  N.ajouter = function (t, r) {
    if (!r) return t;
    t.perte += r.perte;
    t.enjeu += r.enjeu;
    t[CASES[r.genre]]++;
    return t;
  };
  N.reunir = function (t, x) {
    Object.keys(N.vide()).forEach(function (k) { t[k] = Math.round((t[k] + x[k]) * 10) / 10; });
    return t;
  };
  /** Assez de vrais choix pour que la note veuille dire quelque chose. */
  N.assez = function (t, mini) { return !!t && t.enjeu >= (mini || 25); };
  /** La note, sur 20, au demi-point. */
  N.sur20 = function (t) { return Math.round(2 * N.exacte(t)) / 2; };
  /** La puissance étale le haut : sans elle, tous les bons joueurs auraient 18 ou 19. */
  N.exacte = function (t) { return t.enjeu ? 20 * Math.pow(Math.max(0, 1 - t.perte / t.enjeu), 2) : 0; };
  /** Un titre pour chaque palier, réglé sur les niveaux des ordinateurs (outils/belote/notes.cjs). */
  N.TITRES = [[18, 'Maître du café'], [16.5, 'As du comptoir'], [14.5, 'Fine lame'], [12, 'Bon joueur'], [9, 'Habitué'], [5, 'Apprenti'], [-1, 'Débutant']];
  /** Où se placent les ordinateurs, mesuré sur 200 donnes chacun. */
  N.REPERES = [[5, 'Hasard'], [14.5, 'Facile'], [18, 'Champion']];
  N.titre = function (note) { return N.TITRES.filter(function (x) { return note >= x[0]; })[0][1]; };
  N.ecrire = function (note) { return String(note).replace('.', ','); };
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : globalThis);
