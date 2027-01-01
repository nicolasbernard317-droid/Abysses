/**
 * 9_Manuel - v1.21 - 29/12/2026
 * Ce que disent les manuels de belote : qui part atout, quoi charger, comment appeler. Chaque règle donne ou retire des points à une carte.
 * L'ordinateur ajoute ces points à son calcul ; le conseil et la relecture s'en servent pour expliquer.
 * Règles et sources : outils/belote/MANUEL.md
 */
(function (racine) {
  var B = racine.Belote, R = B.Regles, X = B.Manuel = {};
  B.versions['9_Manuel'] = '1.21';
  var COULEUR = 255;
  function nb(m) { return R.compter(m); }
  /** La plus forte carte encore en jeu d'une couleur, ou -1. */
  function maitresse(s, tombees, atout) {
    var m = -1, f = -1;
    for (var r = 0; r < 8; r++) if (!(tombees >>> s * 8 + r & 1) && R.force(s * 8 + r, atout) > f) {
      f = R.force(s * 8 + r, atout);
      m = s * 8 + r;
    }
    return m;
  }
  X.maitresse = maitresse;
  /** Relit les plis : cartes tombées, couleurs manquantes, premières défausses. */
  function lire(v) {
    var o = { tombees: 0, vide: [0, 0, 0, 0], defausses: [null, null, null, null], gros: [null, null, null, null], refus: false }, l = v.pli.length ? v.plis.concat({ cartes: v.pli, entame: v.entame }) : v.plis;
    l.forEach(function (t) {
      var d = t.cartes[0] >> 3, haut = -1;
      // Le preneur avait la main et n'a pas joué atout : il ne veut pas qu'on en joue
      if (t.entame === v.preneur) o.refus = d !== v.atout;
      t.cartes.forEach(function (c, k) {
        var p = t.entame + k & 3, g = k ? R.maitre(t.cartes.slice(0, k), v.atout) : 0, pm = k && (k - g) % 2 === 0;
        if (k && c >> 3 !== d) {
          o.vide[p] |= 1 << d;
          if (c >> 3 !== v.atout) {
            if (!pm) o.vide[p] |= 1 << v.atout;
            if (!o.defausses[p]) o.defausses[p] = { carte: c, avant: o.tombees, pm: pm };
          }
        }
        // Un gros atout jeté sur un pli perdu : d'ordinaire, c'est qu'il n'en avait pas de plus petit
        if (k && !pm && c >> 3 === v.atout && R.force(c, v.atout) < haut && R.points(c, v.atout) > 2) o.gros[p] = { place: p, carte: c, sous: COULEUR & ~R.SUP[1][R.force(c, v.atout)] & ~(1 << (c & 7)), dessus: R.SUP[1][haut + 1] };
        if (c >> 3 === v.atout) haut = Math.max(haut, R.force(c, v.atout));
        o.tombees |= 1 << c;
      });
    });
    return o;
  }
  var SOEUR = [3, 2, 1, 0];
  /**
   * Appels : la première défausse d'une petite carte montre une carte maîtresse.
   * @param {Object} v Vue du joueur
   * @param {Object[]} habitudes Par place : { direct, indirect } chances que l'appel soit vrai
   * @return {Object[]} [{ place, couleur, carte: maîtresse annoncée, chance }]
   */
  X.appels = function (v, habitudes, lu) {
    var o = lu || lire(v), l = [];
    o.defausses.forEach(function (d, p) {
      if (!d || p === v.place) return;
      var s = d.carte >> 3, r = d.carte & 7, h = habitudes && habitudes[p] || X.HABITUDE, c, q;
      if (r === 7) c = s * 8 + 3; // As défaussé : le dix est derrière
      else if (r < 3) c = maitresse(s, d.avant, v.atout);
      else return;
      if (r < 3 && h.indirect > h.direct && SOEUR[s] !== v.atout) {
        c = maitresse(SOEUR[s], d.avant, v.atout);
        q = h.indirect;
      } else q = h.direct;
      if (c < 0 || o.tombees >>> c & 1 || v.main >>> c & 1) return;
      l.push({ place: p, couleur: c >> 3, carte: c, chance: q });
    });
    return l;
  };
  /** Gros atouts jetés sur un pli perdu : [{ place, carte, sous: atouts plus petits (masque de 8), chance qu'il n'en ait plus }] */
  X.gros = function (v, habitudes, lu) {
    var o = lu || lire(v), reste = COULEUR & ~((o.tombees | v.main) >>> 8 * v.atout);
    return o.gros.filter(function (g) {
      // Les deux autres n'en ont plus et il en reste dehors : ils sont chez lui, à coup sûr
      return g && g.place !== v.place && !(reste && [0, 1, 2, 3].every(function (p) { return p === v.place || p === g.place || o.vide[p] >> v.atout & 1; }));
    }).map(function (g) {
      var h = habitudes && habitudes[g.place] || X.HABITUDE;
      return { place: g.place, carte: g.carte, sous: g.sous, dessus: g.dessus, chance: h.gros === undefined ? X.HABITUDE.gros : h.gros };
    });
  };
  X.HABITUDE = { direct: 0.7, indirect: 0.2, gros: 0.85 };
  X.ORDINATEUR = { direct: 0.88, indirect: 0.1, gros: 0.85 };

  /**
   * Avis du manuel sur chaque carte permise.
   * @return {{cartes: number[], points: number[], regles: string[], appels: Object[]}} points : bonus ou malus, en points de belote
   */
  X.juger = function (v, habitudes) {
    var l = R.cartes(R.permises(v.main, v.pli, v.atout)), A = v.atout, o = lire(v), vues = o.tombees | v.main, camp = (v.preneur & 1) === (v.place & 1), moi = v.preneur === v.place;
    var atouts = v.main >>> 8 * A & COULEUR, na = nb(atouts), dehors = 8 - nb(vues >>> 8 * A & COULEUR), adv = [v.place + 1 & 3, v.place + 3 & 3], part = v.place + 2 & 3;
    // Un adversaire qui a jeté un gros atout passe pour ne plus en avoir
    var sansAtout = o.vide.map(function (x) { return x >> A & 1; });
    X.gros(v, habitudes, o).forEach(function (g) { if (g.chance >= 0.5 && !(COULEUR & ~(vues >>> 8 * A) & ~g.sous & ~g.dessus)) sansAtout[g.place] = 1; });
    var advAtout = dehors > 0 && !(sansAtout[adv[0]] && sansAtout[adv[1]]), n = v.pli.length, autres = nb(v.main) - na, points = l.map(function () { return 0; }), regles = l.map(function () { return ''; });
    var ap = X.appels(v, habitudes, o), appel = ap.filter(function (x) { return x.place === part; })[0];
    function mettre(i, p, r) {
      points[i] += p;
      if (r && p > 0) regles[i] = r;
    }
    function reine(c) { return maitresse(c >> 3, o.tombees, A) === c; }
    function compte(s) { return nb(v.main >>> 8 * s & COULEUR); }
    /** La voisine qui vaut le plus de points : aucune carte inconnue entre les deux. */
    function voisine(c) {
      return l.filter(function (x) {
        if (x === c || x >> 3 !== c >> 3) return false;
        for (var r = 0; r < 8; r++) {
          var y = (c & ~7) + r, f = R.force(y, A);
          if (!(vues >>> y & 1) && f > Math.min(R.force(c, A), R.force(x, A)) && f < Math.max(R.force(c, A), R.force(x, A))) return false;
        }
        return true;
      }).sort(function (x, y) { return R.points(y, A) - R.points(x, A); })[0];
    }

    /** Une carte permise de la même couleur, plus petite, qui répond au même besoin. */
    function plusPetite(c, test) { return l.some(function (x) { return x >> 3 === c >> 3 && R.force(x, A) < R.force(c, A) && (!test || test(x)); }); }

    if (!n) {
      var base = X.atoutAJouer(v, habitudes), fort = moi && !!base; // Même règle que le jeu lui-même
      l.forEach(function (c, i) {
        var s = c >> 3, r = c & 7, coupe = advAtout && (o.vide[adv[0]] | o.vide[adv[1]]) >> s & 1, w;
        if (s === A) {
          if (!camp) {
            if (autres) mettre(i, -16);
            return;
          }
          if (!advAtout) {
            // Plus d'atout en face : les garder pour couper et pour le dernier pli
            if (autres) mettre(i, na > 1 ? -3 : -10);
            return;
          }
          if (base) mettre(i, c === base.carte ? 40 : -4, base.regle);
          else mettre(i, moi ? R.points(c, A) >= 10 ? -8 : -6 : -4);
          return;
        }
        if (moi && advAtout && fort) mettre(i, -2);
        if (reine(c)) {
          if (coupe) mettre(i, -7);
          else mettre(i, !advAtout ? 13 : camp && fort ? 0 : 5, moi && advAtout && !fort ? 'peu' : 'maitresse');
        }
        // Peu d'atouts : vider une couleur pour pouvoir couper
        else if (moi && advAtout && !fort && na && compte(s) === 1 && r < 7 && r !== 3) mettre(i, 3, 'coupe');
        // Un dix sans l'as se fait prendre
        if (r === 3 && !(vues >>> s * 8 + 7 & 1) && !(appel && appel.couleur === s)) mettre(i, compte(s) === 1 ? -7 : -13);
        if (appel && appel.couleur === s && !coupe) mettre(i, (moi && advAtout && fort ? 4 : 17) + (R.points(c, A) < 5 ? 1 : 0), 'reponse');
        // Un adversaire coupe cette couleur : pas de points dedans
        if (coupe && !reine(c)) mettre(i, -0.6 * R.points(c, A));
        // Sans carte maîtresse, on part de sa plus petite dans la couleur
        if (!reine(c) && plusPetite(c)) mettre(i, -12);
        // As et dix ensemble : l'as d'abord
        w = voisine(c);
        if (w !== undefined && R.points(c, A) < R.points(w, A) && R.points(w, A) >= 10) mettre(i, -14);
        else if (w !== undefined && r === 7 && (w & 7) === 3) mettre(i, 1, 'as-dix');
      });
      return { cartes: l, points: points, regles: regles, appels: ap };
    }

    var m = R.maitre(v.pli, A), carteM = v.pli[m], pm = (n - m) % 2 === 0, d = v.pli[0] >> 3, reste = 3 - n, premiere = !o.defausses[v.place], suivant = v.place + 1 & 3;
    /** Le pli est-il gagné à coup sûr si « c » tient la tête ? */
    function sur(c) {
      if (!reste) return true;
      if (superieures(c)) return false;
      if (c >> 3 === A) return true;
      // Le joueur suivant peut-il couper ?
      return !dehors || o.vide[suivant] >> A & 1 || !(o.vide[suivant] >> d & 1) && nb(vues >>> 8 * d & COULEUR) < 5;
    }
    function superieures(c) {
      for (var r = 0, q = 0; r < 8; r++) {
        var y = (c & ~7) + r;
        if (!(vues >>> y & 1) && R.force(y, A) > R.force(c, A)) q++;
      }
      return q;
    }
    function autresMoinsCheres(c) { return l.some(function (x) { return R.points(x, A) < R.points(c, A); }); }
    var troisieme = X.asTroisieme(v), coupeRoi = X.couperRoi(v);
    var gagne = pm && sur(carteM);
    function bat(x) { return R.maitre(v.pli.concat(x), A) === n; }
    l.forEach(function (c, i) {
      var s = c >> 3, r = c & 7, p = R.points(c, A), prend = R.maitre(v.pli.concat(c), A) === n, w = voisine(c), libre = s !== d && s !== A, tient = prend && sur(c);
      if (c === coupeRoi) {
        mettre(i, 40, 'couperRoi');
        return;
      }
      if (c === troisieme) {
        mettre(i, 40, 'troisieme');
        return;
      }
      if (pm && s === A && d !== A && autres) {
        // Couper son partenaire gaspille un atout
        mettre(i, -13);
        return;
      }
      if (gagne && !(prend && s === A)) {
        // Charger : des points, sans donner une carte qui ferait un pli plus tard
        if (s !== A && r === 7 && v.main >>> s * 8 + 3 & 1) mettre(i, 11, 'as-dix');
        else if (s !== A && reine(c) && r === 7) mettre(i, -1, '');
        else if (s !== A && r === 3 && v.main >>> s * 8 + 7 & 1) mettre(i, reste ? -1 : -60);
        else if (s !== A && p) mettre(i, p * 0.55, 'charger');
      } else if (!pm && !prend) {
        // Pli perdu : le moins possible
        mettre(i, -0.9 * p, '');
        if (p >= 10) mettre(i, -8);
        if (plusPetite(c)) mettre(i, -10);
        if (l.every(function (x) { return R.points(x, A) >= p; }) && l.some(function (x) { return R.points(x, A) > p; })) mettre(i, 1, 'petit');
      }
      else if (pm && !prend && reste && !gagne) mettre(i, (p >= 10 ? -6 : 0) - (plusPetite(c) ? 6 : 0)); // Partenaire devant, mais le pli n'est pas sûr
      else if (prend && !tient && s !== A && p >= 10 && superieures(c) && autresMoinsCheres(c)) mettre(i, -9); // Un dix pris par l'as
      if (prend) {
        // Couper avec le plus petit atout qui suffit ; ne pas monter pour rien
        if (s === A && d !== A && plusPetite(c, bat)) mettre(i, reste ? -13 : -20);
        else if (s === A && d !== A) mettre(i, 1, 'couper');
        else if (s === d && s !== A && !tient && plusPetite(c)) mettre(i, pm ? -10 : -6);
        else if (s === A && d === A && tient && v.preneur === v.place) mettre(i, 6, 'sur');
      }
      // Atout demandé, le partenaire a pris et joue en dernier : lui donner des points
      if (d === A && s === A && n === 1 && part === v.preneur && superieures(c)) mettre(i, 0.4 * p);
      if (tient && w !== undefined && R.points(c, A) !== R.points(w, A)) mettre(i, R.points(c, A) > R.points(w, A) ? 4 : reste ? -8 : -60, r === 7 && (w & 7) === 3 ? 'as-dix' : '');
      if (libre) {
        var chef = maitresse(s, o.tombees, A), long = compte(s);
        if (premiere && r < 3 && v.plis.length < 6) {
          if (v.main >>> chef & 1 && chef !== c && long > 1) mettre(i, pm ? 13 : 7, 'appel');
          else if (R.force(chef, A) > 5) mettre(i, -2.5);
        }
        // Garder un dix accompagné tant que l'as n'est pas tombé
        if (r < 7 && r !== 3 && long === 2 && v.main >>> s * 8 + 3 & 1 && !(vues >>> s * 8 + 7 & 1)) mettre(i, -5);
      }
    });
    return { cartes: l, points: points, regles: regles, appels: ap };
  };
  /**
   * L'as de la couleur demandée est en main, un adversaire mène, le dix est encore caché : le poser, ou le garder pour prendre le dix ?
   * @return {{as: number, bas: number, estimer: function(number): number}|null} estimer : points gagnés en gardant l'as,
   *   d'après l'écart du calcul. Poids tirés de 13 000 situations jouées deux fois jusqu'au bout (outils/belote/feinte_reel.cjs)
   */
  X.asEnMain = function (v) {
    var n = v.pli.length, d, as, vus = 0, petites, bas, tombes, pts;
    if (!n) return null;
    d = v.pli[0] >> 3;
    as = d * 8 + 7;
    if (d === v.atout || !(v.main >>> as & 1) || (n - R.maitre(v.pli, v.atout)) % 2 === 0) return null;
    v.plis.forEach(function (t) { t.cartes.forEach(function (c) { vus |= 1 << c; }); });
    v.pli.forEach(function (c) { vus |= 1 << c; });
    if ((vus | v.main) >>> as - 4 & 1 || v.pli.some(function (c) { return c >> 3 === v.atout; })) return null;
    petites = R.cartes(v.main).filter(function (c) { return c >> 3 === d && c !== as; }).sort(function (x, y) { return R.force(x, v.atout) - R.force(y, v.atout); });
    if (!petites.length) return null;
    bas = petites[0];
    tombes = nb(vus >>> 8 * v.atout & COULEUR);
    pts = v.pli.reduce(function (x, c) { return x + R.points(c, v.atout); }, 0);
    return { as: as, bas: bas, estimer: function (ecart) {
      // En troisième, ou trop tard dans la donne, garder l'as fait perdre
      if (n === 2 || v.plis.length > 5) return -20;
      var c = Math.max(-30, Math.min(40, ecart));
      return -2.8 + 0.49 * c + (n === 3 ? 0.27 * c - 1.3 : 0) - 4.3 * (petites.length - 1) + ((v.preneur & 1) === (v.place & 1) ? 5.5 : 0) + (tombes > 3 ? 5.4 : 0) + (tombes > 6 ? 12.6 : 0) + 1.7 * R.points(bas, v.atout) - 2.7 * pts + (v.preneur === v.place ? 1.9 : 0) - 0.2 * (v.plis.length + 1);
    } };
  };
  /**
   * Ruse à l'atout (idée de Nicolas) : l'adversaire a pris et joue atout, mon partenaire n'en a plus, il m'en reste deux et je ne peux pas prendre.
   * Jeter le gros, qui tomberait au tour suivant, fait croire que c'était le dernier ; le petit servira à couper.
   * @return {{bas: number, choix: {carte: number, gain: number}[]}|null} gain : points attendus en plus, la meilleure carte d'abord.
   *   Poids tirés de 15 700 situations jouées jusqu'au bout avec chaque atout (outils/belote/ruse_reel.cjs)
   */
  X.ruseAtout = function (v) {
    var A = v.atout, n = v.pli.length, l, bas, o, g, tour = 1, dehors, nd, vides = 0, s, choix = [], paire;
    if (!n || v.pli[0] >> 3 !== A || (v.preneur & 1) === (v.place & 1) || v.plis.length > 5) return null;
    g = R.maitre(v.pli, A);
    if ((n - g) % 2 === 0) return null;
    l = R.cartes(v.main).filter(function (c) { return c >> 3 === A; }).sort(function (x, y) { return R.force(x, A) - R.force(y, A); });
    if (l.length !== 2 || R.force(l[1], A) > R.force(v.pli[g], A)) return null;
    o = lire(v);
    if (!(o.vide[v.place + 2 & 3] >> A & 1)) return null;
    bas = l[0];
    dehors = COULEUR & ~((o.tombees | v.main) >>> 8 * A);
    nd = nb(dehors);
    v.plis.forEach(function (t) { if (t.cartes[0] >> 3 === A) tour++; });
    for (s = 0; s < 4; s++) if (s !== A && !(v.main >>> 8 * s & COULEUR)) vides++;
    var c = l[1], p = R.points(c, A), dessus = nb(dehors & R.SUP[1][R.force(c, A) + 1]);
    // Sa propre belote annoncée montrerait la carte qui reste
    paire = v.belote === v.place && l.some(function (x) { return (x & 7) === 5 || (x & 7) === 6; });
    if (!dessus || p > 11 || p - R.points(bas, A) < 3 || paire) return null;
    var coupe = vides > 0, garde = R.points(bas, A) > 0, q;
    if (v.entame !== v.preneur) q = p === 10 ? garde ? 3 : -4 : p === 11 ? garde ? 1 : -12 : 0;
    // Deuxième tour d'atout, et il en reste au moins deux dehors : le preneur allait en rejouer, c'est le bon moment
    else if (tour > 1) q = nd > 1 ? (p === 10 ? 18 : 10) + (coupe ? 4 : -4) : p === 10 ? garde ? 6 : -5 : -5;
    else if (p === 10) q = dessus === 1 ? (nd > 3 ? 10 : 5) + (garde ? 3 : -2) : nd < 3 ? 5 : nd === 3 ? garde ? 6 : -3 : -1;
    else if (p === 11) q = nd < 3 ? 9 : nd === 3 ? garde ? 3 : 0 : garde ? 0 : -8;
    else q = nd === 3 ? dessus > 2 ? 2 : 0 : nd > 3 && dessus === 3 && p === 3 ? 3 : 0;
    choix.push({ carte: c, gain: q });
    return { bas: bas, choix: choix };
  };
  /** Combien de fois ce joueur a-t-il jeté un gros atout sur un pli perdu, et combien de fois en gardait-il un petit ? */
  X.observerGros = function (d, place) {
    var main = d.depart[place], r = { vus: 0, vrais: 0 };
    d.plis.forEach(function (t) {
      var k = place - t.entame + 4 & 3, c = t.cartes[k], avant = t.cartes.slice(0, k), g = k ? R.maitre(avant, d.atout) : 0;
      main &= ~(1 << c);
      if (k && c >> 3 === d.atout && avant[g] >> 3 === d.atout && (k - g) % 2 && R.force(c, d.atout) < R.force(avant[g], d.atout) && R.points(c, d.atout) > 2) {
        r.vus++;
        if (!(main >>> 8 * d.atout & COULEUR & ~R.SUP[1][R.force(c, d.atout)])) r.vrais++;
      }
    });
    return r;
  };
  /**
   * L'as en troisième : mon partenaire a ouvert une couleur, il tient encore le pli, un adversaire joue après moi et j'ai l'as.
   * Je le pose : le garder laisse passer le roi ou le dix adverse, puis l'as se fait couper. 5 400 situations jouées des deux façons (outils/belote/as_troisieme.cjs) : +14 points.
   * @return {number} L'as à poser, ou -1
   */
  X.asTroisieme = function (v) {
    var d, as, o;
    if (v.pli.length !== 2 || v.plis.length > 4 || R.maitre(v.pli, v.atout)) return -1;
    d = v.pli[0] >> 3;
    as = d * 8 + 7;
    // Parti d'un dix : il est déjà maître. Deuxième tour dans la couleur, ou suivant qui n'en a plus : le calcul choisit
    if (d === v.atout || !(v.main >>> as & 1) || (v.pli[0] & 7) === 3 || v.plis.some(function (t) { return t.cartes[0] >> 3 === d; })) return -1;
    o = lire(v);
    return o.vide[v.place + 1 & 3] >> d & 1 ? -1 : as;
  };
  /**
   * Couper le roi de son partenaire (remarque de Nicolas) : il est parti d'un roi que l'as ou le dix peut encore battre, un adversaire joue après moi,
   * je n'ai plus la couleur et notre équipe a pris. Couper petit garde les points : +19 par rapport à une défausse (outils/belote/couper_partenaire.cjs).
   * En défense, le gain n'est pas prouvé : le calcul choisit.
   * @return {number} L'atout à poser, ou -1
   */
  X.couperRoi = function (v) {
    var A = v.atout, d, atouts, o, l;
    if (v.pli.length !== 2 || (v.preneur & 1) !== (v.place & 1) || R.maitre(v.pli, A) || (v.pli[0] & 7) !== 6) return -1;
    d = v.pli[0] >> 3;
    atouts = v.main >>> 8 * A & COULEUR;
    if (d === A || !atouts || v.main >>> 8 * d & COULEUR) return -1;
    o = lire(v);
    // Le roi est maître, ou plus aucun atout en face : rien ne presse
    if ((o.tombees >>> 8 * d & 136) === 136 || !(COULEUR & ~(o.tombees >>> 8 * A) & ~atouts)) return -1;
    l = R.cartes(v.main).filter(function (c) { return c >> 3 === A; }).sort(function (x, y) { return R.force(x, A) - R.force(y, A); });
    return l[0];
  };
  /**
   * J'ai pris, je me défausse et il me reste de l'atout : plutôt que d'appeler avec une petite carte, jeter ma carte seule pour couper cette couleur ensuite.
   * Trouvé en relisant un pli signalé par Nicolas : +13 points sur 380 cas (outils/belote/vider_reel.cjs).
   * @param {number} x Carte que le joueur allait poser
   * @return {number} La carte seule à jeter, ou -1 s'il n'y a rien à changer
   */
  X.viderCouleur = function (v, x) {
    var A = v.atout, d, o, seules;
    if (v.preneur !== v.place || !v.pli.length || v.plis.length > 6) return -1;
    d = v.pli[0] >> 3;
    if (d === A || x >> 3 === A || (x & 7) > 2 || v.main >>> 8 * d & COULEUR || !(v.main >>> 8 * A & COULEUR)) return -1;
    o = lire(v);
    // Est-ce bien un appel ? Une petite carte sous une carte maîtresse, et pas déjà une carte seule
    if (!(v.main >>> maitresse(x >> 3, o.tombees, A) & 1) || nb(v.main >>> 8 * (x >> 3) & COULEUR) < 2) return -1;
    seules = R.cartes(v.main).filter(function (c) { return c >> 3 !== A && (c & 7) !== 7 && (c & 7) !== 3 && nb(v.main >>> 8 * (c >> 3) & COULEUR) === 1; }).sort(function (a, b) { return R.points(a, A) - R.points(b, A); });
    return seules.length ? seules[0] : -1;
  };
  /**
   * La base du jeu : mon équipe a pris, j'ai la main, il faut faire tomber les atouts. Même règle pour tous les personnages, tous les niveaux et le conseil.
   * Règles de Nicolas, vérifiées sur des milliers de donnes jouées des deux façons (outils/belote/atout_reel.cjs et atout_carte.cjs).
   * @return {{carte: number, regle: string}|null} null : rien d'imposé, le calcul choisit
   */
  X.atoutAJouer = function (v, habitudes) {
    var A = v.atout, atouts, na, o, dehors, nd, sans, l, g, tours, gros, un, libre;
    if (v.pli.length || (v.preneur & 1) !== (v.place & 1)) return null;
    atouts = v.main >>> 8 * A & COULEUR;
    na = nb(atouts);
    if (!na || nb(v.main) === na) return null;
    o = lire(v);
    dehors = COULEUR & ~(o.tombees >>> 8 * A) & ~atouts;
    nd = nb(dehors);
    sans = o.vide.map(function (x) { return x >> A & 1; });
    X.gros(v, habitudes, o).forEach(function (x) { if (x.chance >= 0.5 && !(dehors & ~x.sous & ~x.dessus)) sans[x.place] = 1; });
    // Plus d'atout en face : on garde les siens
    if (!nd || sans[v.place + 1 & 3] && sans[v.place + 3 & 3]) return null;
    tours = v.plis.filter(function (t) { return t.cartes[0] >> 3 === A; }).length;
    l = R.cartes(v.main).filter(function (c) { return c >> 3 === A; }).sort(function (x, y) { return R.force(y, A) - R.force(x, A); });
    g = !(dehors & R.SUP[1][R.force(l[0], A) + 1]);
    // Deux atouts pour finir, et rien de gagnant à protéger à côté : ils feront leurs plis tout seuls
    if (tours && na === 2 && !gagnantes(v, o)) {
      if (v.preneur !== v.place && nd === 2) return null;
      if (v.preneur === v.place && nd === 1 && !(dehors & R.SUP[1][R.force(l[1], A) + 1])) return null;
    }
    if (v.preneur === v.place) {
      un = sans[v.place + 1 & 3] || sans[v.place + 3 & 3];
      // Avec deux atouts après un premier tour, on s'adapte à ce qui est tombé : les deux adversaires ont fourni, on continue ;
      // l'un n'en a plus, l'autre en a donc plusieurs, on s'arrête. 5 500 situations jouées des deux façons
      if (na < 2 || na === 2 && (tours ? un && nd > 1 : atouts >> 4 & 1)) return null;
      // Valet sans le neuf, troisième, et aucun as à côté : jouer le valet montre les forces, mais coûte des points. Le joueur choisit
      libre = !tours && na === 3 && (atouts & 20) === 16 && ![0, 1, 2, 3].some(function (s) { return s !== A && v.main >>> 8 * s + 7 & 1; });
      // seul : ni l'as ni le dix d'atout à côté, que le neuf adverse viendrait prendre au tour suivant
      if (g) return { carte: l[0], regle: libre ? 'voir' : 'tirer', libre: libre, seul: !(atouts & 136) };
      return { carte: l[na - 1], regle: dehors >> 4 & 1 ? 'debusquer' : 'petitAtout' };
    }
    // Un seul atout, mais maître, et de quoi gagner à côté : en faire tomber deux d'un coup. 10 points de mieux (outils/belote/remarques_v120.cjs)
    if (tours) return g && nd > 1 && (na > 1 || tours === 1 && nd > 2 && nd < 5 && gagnantes(v, o)) ? { carte: l[0], regle: na > 1 ? 'aider' : 'dernier' } : null;
    if (atouts >> 4 & 1) return { carte: l[0], regle: 'aider' };
    // Le preneur a eu la main et n'a pas joué atout : seulement avec plusieurs atouts
    if (o.refus && na < 2) return null;
    // Le preneur a sans doute le valet : une grosse carte, jamais le neuf, qui sera maître au tour suivant
    gros = l.filter(function (c) { return (c & 7) !== 2; });
    return gros.length ? { carte: gros[0], regle: na > 1 && R.points(gros[0], A) ? 'grosse' : 'aider' } : null;
  };
  /** Combien de cartes gagneront à côté, une fois les atouts tombés. */
  function gagnantes(v, o) {
    var A = v.atout, s, t, m, g = 0;
    for (s = 0; s < 4; s++) if (s !== A) for (t = o.tombees, m = maitresse(s, t, A); m >= 0 && v.main >>> m & 1; m = maitresse(s, t, A)) {
      g++;
      t |= 1 << m;
    }
    return g;
  }
  /** Ce que vaut une attaque à l'atout pour un défenseur qui a la main : { na, nd, tours, maitre, gagnantes, libre }, ou null si la question ne se pose pas. */
  X.force = function (v) {
    var A = v.atout, atouts = v.main >>> 8 * A & COULEUR, na = nb(atouts), o, dehors, adv = [v.place + 1 & 3, v.place + 3 & 3];
    if (v.pli.length || !na || nb(v.main) === na || (v.preneur & 1) === (v.place & 1)) return null;
    o = lire(v);
    dehors = COULEUR & ~(o.tombees >>> 8 * A) & ~atouts;
    if (!dehors || o.vide[adv[0]] >> A & 1 && o.vide[adv[1]] >> A & 1) return null;
    return { na: na, nd: nb(dehors), tours: v.plis.filter(function (p) { return p.cartes[0] >> 3 === A; }).length, maitre: !!(v.main >>> maitresse(A, o.tombees, A) & 1), gagnantes: gagnantes(v, o), seul: o.vide[adv[0]] >> A & 1 || o.vide[adv[1]] >> A & 1 ? 1 : 0, partenaire: o.vide[v.place + 2 & 3] >> A & 1, pli: v.plis.length + 1 };
  };
  /**
   * En défense, attaquer à l'atout (idée de Nicolas) : avec assez d'atouts, ou des cartes gagnantes à côté, un petit atout fait tomber ceux des preneurs et garde les gros.
   * +12 points en moyenne quand la règle s'applique (outils/belote/atout_attaque.cjs). Partir du plus fort alors qu'il n'est pas maître en fait perdre une trentaine.
   * @return {{carte: number, regle: string}|null}
   */
  X.attaquer = function (v) {
    var f = X.force(v), l;
    if (!f) return null;
    l = R.cartes(v.main).filter(function (c) { return c >> 3 === v.atout; }).sort(function (x, y) { return R.force(y, v.atout) - R.force(x, v.atout); });
    if (f.pli > 6) return null;
    if (!f.maitre && !f.tours && (f.na > 3 || f.na === 3 && f.gagnantes) && (!f.seul || f.partenaire)) return { carte: l[l.length - 1], regle: 'attaquer' };
    // Le partenaire n'en a plus : les trois qui restent sont chez les preneurs, un petit les use
    if (!f.maitre && f.tours && f.partenaire && !f.seul && f.na > 1 && f.nd === 3) return { carte: l[l.length - 1], regle: 'attaquer' };
    // Il n'en reste qu'un, plus faible que le mien : le faire tomber avant de jouer mes cartes gagnantes
    if (f.maitre && f.na > 1 && f.nd === 1 && f.gagnantes) return { carte: l[0], regle: 'attaquerFort' };
    return null;
  };
  /**
   * Obligé de couper, avec deux atouts en tout : mettre le gros à l'abri dans ce pli, s'il peut encore se faire prendre (remarque de Nicolas).
   * En défense : le neuf, le dix, et l'as si le valet et le neuf sont dehors. Dans le camp du preneur : le dix seulement, en dernier.
   * Environ +10 points en défense (outils/belote/sauver_neuf.cjs). Avec trois atouts, rien de prouvé : pas de règle.
   * @return {number} La carte, ou -1
   */
  X.sauverAtout = function (v) {
    var A = v.atout, n = v.pli.length, l, t, dehors, gros, dessus, defense = (v.preneur & 1) !== (v.place & 1);
    if (!n || v.pli[0] >> 3 === A || v.plis.length > 4 || nb(v.main >>> 8 * A & COULEUR) !== 2) return -1;
    l = R.cartes(R.permises(v.main, v.pli, A));
    if (l.length !== 2 || l[0] >> 3 !== A || l[1] >> 3 !== A) return -1;
    l.sort(function (x, y) { return R.points(y, A) - R.points(x, A); });
    gros = l[0];
    if (R.points(gros, A) < 10 || R.maitre(v.pli.concat(gros), A) !== n) return -1;
    t = lire(v).tombees | v.main;
    v.pli.forEach(function (c) { t |= 1 << c; });
    dehors = R.cartes(COULEUR & ~(t >>> 8 * A)).map(function (c) { return 8 * A + c; });
    dessus = dehors.filter(function (c) { return R.force(c, A) > R.force(gros, A); }).length;
    if (!dessus) return -1;
    if (defense) return (gros & 7) === 7 && dessus < 2 ? -1 : gros;
    return (gros & 7) === 3 && n === 3 ? gros : -1;
  };
  /**
   * En défense, je joue en deuxième et je me défausse, avec l'as et le dix d'une couleur déjà entamée : donner le dix (remarque de Nicolas).
   * Mon partenaire peut encore prendre ce pli, et le dix se ferait couper plus tard. +2 à +5 points (outils/belote/remarques_v120.cjs).
   * Jamais en troisième, ni quand la carte menée ne peut plus être battue dans sa couleur.
   * @return {number} Le dix, ou -1
   */
  X.donnerDix = function (v) {
    var A = v.atout, d, t, m, dix = -1, use = 4, s, n;
    if (v.pli.length !== 1 || (v.preneur & 1) === (v.place & 1) || v.plis.length > 6) return -1;
    d = v.pli[0] >> 3;
    if (d === A || v.main >>> 8 * d & COULEUR || v.main >>> 8 * A & COULEUR) return -1;
    t = lire(v).tombees;
    m = maitresse(d, t, A);
    if (m < 0 || R.force(m, A) < R.force(v.pli[0], A)) return -1;
    for (s = 0; s < 4; s++) if (s !== A && (v.main >>> 8 * s & 136) === 136) {
      n = nb((t | v.main) >>> 8 * s & COULEUR);
      if (n > use) {
        use = n;
        dix = s * 8 + 3;
      }
    }
    return dix;
  };
  /**
   * En dernier, deux cartes gagnent le pli et se valent pour la suite : poser celle qui rapporte le plus (+3 à +10 points).
   * @param {number} x Carte que le joueur allait poser
   * @return {number} La carte à poser à la place, ou -1
   */
  X.plusGrosse = function (v, x) {
    var A = v.atout, t, m = -1;
    if (v.pli.length !== 3 || x >> 3 === A || R.maitre(v.pli.concat(x), A) !== 3) return -1;
    t = lire(v).tombees | v.main;
    R.cartes(v.main).forEach(function (c) {
      if (c >> 3 !== x >> 3 || R.points(c, A) <= R.points(m < 0 ? x : m, A) || R.maitre(v.pli.concat(c), A) !== 3) return;
      for (var r = 0, y; r < 8; r++) {
        y = (x & ~7) + r;
        if (!(t >>> y & 1) && (R.force(y, A) > R.force(x, A)) !== (R.force(y, A) > R.force(c, A))) return;
      }
      m = c;
    });
    return m;
  };
  /** À l'inverse, quand ne jamais partir atout : plus d'atout en face, ou un seul atout alors que le preneur n'a pas voulu en jouer. */
  X.atoutInterdit = function (v) {
    var A = v.atout, atouts = v.main >>> 8 * A & COULEUR, o, dehors;
    if (v.pli.length || !atouts || nb(v.main) === nb(atouts) || (v.preneur & 1) !== (v.place & 1)) return false;
    o = lire(v);
    dehors = COULEUR & ~(o.tombees >>> 8 * A) & ~atouts;
    if (!dehors || o.vide[v.place + 1 & 3] >> A & 1 && o.vide[v.place + 3 & 3] >> A & 1) return true;
    // Le partenaire du preneur, deux atouts, deux dehors, rien de gagnant à côté : 8 points de mieux en les gardant (outils/belote/dernier_atout.cjs)
    if (v.preneur !== v.place && nb(atouts) === 2 && nb(dehors) === 2 && v.plis.some(function (t) { return t.cartes[0] >> 3 === A; }) && !gagnantes(v, o)) return true;
    return v.preneur !== v.place && o.refus && nb(atouts) < 2 && !(atouts >> 4 & 1) && !v.plis.some(function (t) { return t.cartes[0] >> 3 === A; });
  };
  X.TEXTES = {
    sauver: 'Mets ton gros atout à l\'abri : plus tard, il se ferait prendre.',
    attaquer: 'Tu as de quoi les user : un petit atout fait tomber les leurs.',
    attaquerFort: 'Il ne leur en reste qu\'un : fais-le tomber, puis joue tes cartes gagnantes.',
    ruse: 'Ruse : ils te croiront sans atout, et tu couperas plus tard.',
    tirer: 'Vous avez pris : pars atout, le plus fort.',
    debusquer: 'Pars petit atout : fais sortir le valet.',
    petitAtout: 'Pars petit atout : fais tomber leurs derniers gros atouts.',
    voir: 'Joue ton valet : tu verras qui a de l\'atout, puis adapte-toi.',
    peu: 'Peu d\'atouts : garde-les, et joue tes cartes maîtresses.',
    coupe: 'Peu d\'atouts : vide cette couleur pour couper ensuite.',
    couper: 'Coupe avec ton plus petit atout qui suffit.',
    sur: 'Prends ce pli à coup sûr.',
    vider: 'Tu as pris : jette ta carte seule, tu couperas ensuite.',
    couperRoi: 'Le roi de ton partenaire peut se faire prendre : coupe petit.',
    troisieme: 'Un adversaire joue après toi : pose ton as maintenant.',
    garder: 'Garde ton as : tu prendras leur dix plus tard.',
    prendre: 'Prends avec ton as : le garder ferait perdre des points.',
    aider: 'Ton partenaire a pris : joue atout pour lui.',
    dernier: 'Ton atout est le plus fort : fais tomber les leurs, puis joue tes cartes gagnantes.',
    dix: 'Donne ton dix : ton partenaire peut encore prendre ce pli, et tu gardes l\'as.',
    jumelles: 'Les deux gagnent : pose celle qui vaut le plus.',
    grosse: 'Ton partenaire a pris : pars d\'un gros atout, jamais du neuf.',
    maitresse: 'Personne ne peut la battre : ramasse des points.',
    reponse: 'Ton partenaire t\'a appelé dans cette couleur.',
    'as-dix': 'As et dix en main : l\'as d\'abord, un point de plus.',
    charger: 'Le pli est à vous : donne des points.',
    petit: 'Ils sont maîtres de ce pli : donne le moins possible.',
    appel: 'Appel : cette petite carte montre ton as.'
  };
  /** Raison tirée du manuel pour cette carte, ou ''. */
  X.raison = function (v, c, habitudes) {
    var j = X.juger(v, habitudes), i = j.cartes.indexOf(c), r = i < 0 ? '' : j.regles[i], t = X.TEXTES[r] || '';
    if (r === 'appel') {
      var chef = maitresse(c >> 3, lire(v).tombees, v.atout);
      if ((chef & 7) !== 7) t = 'Appel : cette petite carte montre que tu es maître.';
    }
    if (r === 'tirer' && v.preneur === v.place) t = 'Tu as pris : pars atout, le plus fort.';
    return t;
  };
  /**
   * Un joueur appelle-t-il vraiment ? Relit une donne finie : sa première petite défausse montrait-elle une carte maîtresse ?
   * @return {{direct: boolean, indirect: boolean}|null}
   */
  X.observerAppel = function (d, place) {
    var tombees = 0, main = d.depart[place], r = null;
    d.plis.forEach(function (t) {
      t.cartes.forEach(function (c, k) {
        var p = t.entame + k & 3, s = c >> 3;
        if (p === place) {
          if (!r && k && s !== t.cartes[0] >> 3 && s !== d.atout) {
            r = { sans: true };
            if ((c & 7) < 3) {
              var a = maitresse(s, tombees, d.atout), b = SOEUR[s] === d.atout ? -1 : maitresse(SOEUR[s], tombees, d.atout);
              r = { direct: a >= 0 && !!(main >>> a & 1), indirect: b >= 0 && !!(main >>> b & 1) };
            }
          }
          main &= ~(1 << c);
        }
        tombees |= 1 << c;
      });
    });
    return r && !r.sans ? r : null;
  };
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : globalThis);
