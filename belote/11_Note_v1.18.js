/**
 * 11_Note - v1.18 - 30/12/2026
 * La note du joueur, sur 20 : la qualité de ses choix, jamais la chance ni le résultat. Chaque carte est comparée à la meilleure,
 * avec ce qu'il pouvait savoir à ce moment-là. 0 : des cartes au hasard. 20 : toujours la meilleure.
 */
(function (racine) {
  var B = racine.Belote, R = B.Regles, C = B.Cerveau, J = B.Joueurs, X = B.Manuel, N = B.Note = {};
  B.versions['11_Note'] = '1.18';
  /**
   * Le calcul seul, en vrais points, sans les habitudes du manuel : comparé à 300 donnes jouées jusqu'au bout pour chaque choix, il est bien plus juste
   * que la note qui sert à choisir une carte (outils/belote/juge.cjs). Il se trompe encore d'environ
   * 6 points : EGAL est toujours retiré de la perte, et deux cartes plus proches que ça se valent.
   */
  N.EGAL = 6;
  /** Perte, après ce retrait, à partir de laquelle c'est une erreur. */
  N.ERREUR = 9;
  /** Une seule catastrophe ne doit pas effacer toute une partie. */
  N.PLAFOND = 45;
  N.CALCUL = { mondes: 800, fin: 2, temps: 450 };

  function moyenne(l) { return l.reduce(function (a, b) { return a + b; }, 0) / l.length; }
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
   * @return {Object|null} null s'il n'avait pas le choix. perte : points perdus face à la meilleure carte. enjeu : ce que perdrait un joueur au hasard.
   *   genre : beau, juste, petite, erreur. faute : ce qu'on peut lui reprocher
   */
  N.carte = function (v, c, habitudes, calcul) {
    var l = R.cartes(R.permises(v.main, v.pli, v.atout)), a, i, plus, k, mieux, perte, regle, as, ruse, evident, r, texte = '';
    if (l.length < 2) return null;
    a = C.analyser(v, calcul || N.CALCUL);
    i = a.cartes.indexOf(c);
    plus = Math.max.apply(null, a.valeurs);
    mieux = a.cartes[a.valeurs.indexOf(plus)];
    perte = plus - a.valeurs[i];
    r = { enjeu: Math.min(N.PLAFOND, plus - moyenne(a.valeurs)) };
    // Suivre une règle sûre n'est jamais une faute, même quand le calcul préfère autre chose
    regle = X.atoutAJouer(v, habitudes) || X.attaquer(v);
    k = regle ? regle.carte : X.asTroisieme(v);
    if (k < 0) k = X.couperRoi(v);
    if (k < 0) k = X.sauverAtout(v);
    as = k < 0 && J.garderAs(v);
    ruse = k < 0 && !as && X.ruseAtout(v);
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
    perte = c === mieux ? 0 : Math.max(0, Math.min(N.PLAFOND, perte) - N.EGAL);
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
   * Juge une parole : prendre, ou passer. Suivre le conseil n'est jamais une faute, et une main sans question ne compte pas.
   * @param {number} couleur Atout choisi, -1 s'il passe
   */
  N.prise = function (v, couleur) {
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
  /** Belote oubliée : vingt points perdus. */
  N.OUBLI = { perte: 20, enjeu: 10, genre: 'erreur', oubli: true };
  /** Rejoue une donne finie et note tous les choix d'un joueur, sauf ceux des plis déjà jugés (avis : { pli: jugement }). */
  N.donne = function (d, place, habitudes, avis, calcul) {
    var g = { mains: d.depart.slice(), donneur: d.donneur, retourne: d.retourne, tour: d.tour, paroles: d.paroles, preneur: d.preneur, atout: d.atout, entame: (d.donneur + 1) % 4, main: (d.donneur + 1) % 4, pli: [], plis: [], pts: [0, 0], faits: [0, 0], belote: d.belote, dites: 0, tirages: d.tirages || [], fini: null }, l = [];
    d.plis.forEach(function (p, i) {
      p.cartes.forEach(function (c) {
        if (g.main === place) {
          var r = avis && avis[i] !== undefined ? avis[i] : N.carte(C.vue(g, place), c, habitudes, calcul);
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
  N.REPERES = [[4.5, 'Hasard'], [14.5, 'Facile'], [17.5, 'Champion']];
  N.titre = function (note) { return N.TITRES.filter(function (x) { return note >= x[0]; })[0][1]; };
  N.ecrire = function (note) { return String(note).replace('.', ','); };
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : globalThis);
