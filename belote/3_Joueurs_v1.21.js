/**
 * 3_Joueurs - v1.21 - 29/12/2026
 * Les personnages et leur caractère, les niveaux, et la mémoire : ce que l'ordinateur retient de la façon de jouer de chacun.
 */
(function (racine) {
  var B = racine.Belote, R = B.Regles, C = B.Cerveau, J = B.Joueurs = {};
  B.versions['3_Joueurs'] = '1.21';
  /**
   * seuil : points attendus en plus (prudent) ou en moins (fonceur) avant de prendre. humeur : ce qui change d'une donne à l'autre.
   * envie : écart de points accepté pour varier son jeu. Plus il est grand, moins on devine sa carte.
   * feinte : quand une ruse rapporte des points (garder son as, jeter un gros atout), chance d'y penser.
   */
  J.PERSOS = {
    gaston: { nom: 'Gaston', style: 'Attaque', phrase: 'Il prend avec pas grand-chose.', seuil: -11, humeur: 3, envie: 2.5, feinte: 0.5 },
    odette: { nom: 'Odette', style: 'Sécurité', phrase: 'Elle attend d\'avoir du jeu.', seuil: 11, humeur: 3, envie: 1.5, feinte: 0.3 },
    marcel: { nom: 'Marcel', style: 'Équilibre', phrase: 'Il pèse le pour et le contre.', seuil: 0, humeur: 3, envie: 2, feinte: 0.65 },
    josette: { nom: 'Josette', style: 'Ruse', phrase: 'On ne sait jamais ce qu\'elle a.', seuil: -2, humeur: 6, envie: 4, feinte: 1.0 },
    firmin: { nom: 'Firmin', style: 'À l\'humeur', phrase: 'Prudent un jour, fonceur le lendemain.', seuil: 0, humeur: 13, envie: 3, feinte: 0.6 },
    lucette: { nom: 'Lucette', style: 'Calcul', phrase: 'Elle compte tous les atouts.', seuil: 3, humeur: 2, envie: 1, feinte: 0.9 },
    aure: { nom: 'Aure', style: 'Aventure', phrase: 'Très risqué : l\'aventure avant tout !', seuil: -16, humeur: 6, envie: 4.5, feinte: 0.85 },
    fredo: { nom: 'Fredo', style: 'Mesuré', phrase: 'Joue avec mesure. Perd sans aucune mesure !', seuil: 5, humeur: 1.5, envie: 1.5, feinte: 0.6 },
    suze: { nom: 'Tata Suze', style: 'Audace', phrase: 'Elle ose, mais pas n\'importe quand.', seuil: -6, humeur: 4, envie: 2.5, feinte: 0.7 },
    papi: { nom: 'Papi', style: 'Expert', phrase: 'Soixante ans de belote. Il voit tout.', seuil: 0, humeur: 1, envie: 0.7, feinte: 1.0, expert: true },
    // Invités surprise : ils arrivent quand le joueur a gagné assez de parties
    nino: { nom: 'Nino', style: 'Chance', phrase: 'Il joue comme ça lui vient.', seuil: -4, humeur: 9, envie: 6, feinte: 0.35, victoires: 1 },
    irma: { nom: 'Irma', style: 'Flair', phrase: 'Elle croit lire dans tes cartes.', seuil: -3, humeur: 4, envie: 3, feinte: 0.8, victoires: 3 },
    capitaine: { nom: 'Capitaine', style: 'Patience', phrase: 'Il guette ton erreur sans bouger.', seuil: 16, humeur: 2, envie: 1, feinte: 0.9, victoires: 6 },
    comtesse: { nom: 'Comtesse', style: 'Panache', phrase: 'Prudente, puis soudain grandiose.', seuil: 2, humeur: 16, envie: 2, feinte: 0.75, victoires: 10 }
  };
  J.NIVEAUX = [
    { nom: 'J\'apprends', detail: 'On te montre la bonne carte, et pourquoi.', adverse: { reflexe: 0.7 }, ami: { mondes: 40, fin: 3, temps: 300 }, aide: 2, retient: false },
    { nom: 'Facile', detail: 'Ils comptent seulement à la fin. Conseil quand tu veux.', adverse: { reflexe: 0.35, juste: 5 }, ami: { mondes: 40, fin: 3, temps: 300 }, aide: 1, retient: false },
    { nom: 'Moyen', detail: 'Ils progressent quand tu gagnes. Conseil quand tu veux.', adverse: { mondes: 10, fin: 3, temps: 350 }, ami: { mondes: 60, fin: 4, temps: 450 }, aide: 1, retient: true },
    { nom: 'Champion', detail: 'Ils comptent les cartes. Aucun conseil.', adverse: { mondes: 160, fin: 4, temps: 900 }, ami: { mondes: 160, fin: 4, temps: 900 }, aide: 0, retient: true }
  ];
  /** Le manuel pèse partout ; la première idée compense un calcul court. */
  J.MANUEL = 1.8;
  J.IDEE = 30;
  /** Niveau Moyen : répartitions imaginées par les adversaires, cran par cran. Un cran de plus par victoire, un de moins par défaite. */
  J.CRANS = [8, 11, 15, 20, 28, 40, 60, 90, 130, 180];
  J.CRAN_DEPART = 2;
  /** Humeur du jour : tirée au début de chaque donne, gardée jusqu'à la fin. */
  J.humeur = function (perso) { return J.PERSOS[perso].seuil + (Math.random() + Math.random() - 1) * J.PERSOS[perso].humeur; };

  /** Loin derrière et près de la fin, on ose ; bien devant, on assure. Points de main en moins ou en plus avant de prendre. */
  J.audace = function (o) {
    if (!o.marque || !o.cible) return 0;
    if (o.marque[1] > o.cible * 0.8 && o.marque[1] - o.marque[0] > 120) return -5;
    return o.marque[0] > o.cible * 0.85 && o.marque[0] - o.marque[1] > 200 ? 3 : 0;
  };
  /** Prendre ou passer. o : { humeur, niveau, ami, marque: [nous, eux] vu du joueur, cible } Renvoie la couleur, ou -1. */
  J.parler = function (v, o) {
    var rang = (v.place - v.donneur + 3) % 4, m = -1e9, c = -1, s, e, seuil = C.SEUIL[v.tour] + o.humeur, a = J.NIVEAUX[o.niveau][o.ami ? 'ami' : 'adverse'];
    for (s = 0; s < 4; s++) if ((s === v.retourne >> 3) === (v.tour === 0)) {
      e = C.estimerPrise(v.main, v.retourne, s, rang);
      if (e > m) {
        m = e;
        c = s;
      }
    }
    seuil += J.audace(o);
    // Les distraits jugent mal leur main
    if (a.reflexe) m += (Math.random() + Math.random() - 1) * 10 * a.reflexe;
    return m >= seuil ? c : -1;
  };
  /**
   * Valet sans le neuf, troisième, sans as à côté : chance de partir du valet. D'abord avec deux petits, puis avec l'as ou le dix d'atout.
   * Mesuré : avec deux petits, ça ne coûte presque rien ; avec l'as ou le dix, environ 14 points.
   */
  J.VALET = [0.65, 0.35];
  /** Points qu'il faut espérer gagner pour garder son as. */
  J.GAIN_AS = 4;
  /** { as, bas, gain } si la question se pose, sinon null. gain : points attendus en gardant l'as. */
  J.garderAs = function (v) {
    var q = B.Manuel.asEnMain(v), r;
    if (!q) return null;
    if (q.estimer(40) < J.GAIN_AS) return { as: q.as, bas: q.bas, gain: -20 };
    r = C.analyser(v, { mondes: 80, fin: 3, temps: 250 });
    return { as: q.as, bas: q.bas, gain: q.estimer(r.valeurs[r.cartes.indexOf(q.bas)] - r.valeurs[r.cartes.indexOf(q.as)]) };
  };
  /** Points qu'il faut espérer gagner pour jeter un gros atout en gardant le petit. */
  J.GAIN_RUSE = 4;
  /** Retire les atouts d'une réflexion. */
  J.sansAtout = function (v, r) { r.valeurs = r.valeurs.map(function (y, i) { return r.cartes[i] >> 3 === v.atout ? -999 : y; }); };
  /** Choisit une carte. Renvoie { carte, valeurs }. */
  J.jouer = function (v, o) {
    var r = choisir(v, o), c = B.Manuel.viderCouleur(v, r.carte);
    if (c >= 0) return { carte: c, regle: 'vider' };
    c = B.Manuel.plusGrosse(v, r.carte);
    return c < 0 ? r : { carte: c, regle: 'jumelles' };
  };
  function choisir(v, o) {
    var a = J.NIVEAUX[o.niveau][o.ami ? 'ami' : 'adverse'], l = R.cartes(R.permises(v.main, v.pli, v.atout)), p = J.PERSOS[o.perso], r, plus, s, x, w;
    if (o.niveau === 2 && !o.ami && o.cran !== undefined) a = Object.assign({}, a, { mondes: J.CRANS[o.cran], fin: o.cran > 4 ? 4 : 3, temps: 600 });
    if (l.length === 1) return { carte: l[0] };
    // La base : l'équipe qui a pris fait tomber les atouts. Personne n'y échappe
    var g = B.Manuel.atoutAJouer(v, o.habitudes);
    // Un seul cas laisse le choix, au hasard (demande de Nicolas) : le valet pour voir les forces, ou autre chose qu'atout
    var autre = !!g && g.libre && Math.random() >= J.VALET[g.seul ? 0 : 1];
    if (g && !autre) return { carte: g.carte, regle: g.regle };
    // En défense, mais en force : attaquer à l'atout
    g = B.Manuel.attaquer(v);
    if (g) return { carte: g.carte, regle: g.regle };
    g = B.Manuel.sauverAtout(v);
    if (g >= 0) return { carte: g, regle: 'sauver' };
    // L'as en troisième, derrière son partenaire : une base, pour tous
    g = B.Manuel.asTroisieme(v);
    if (g >= 0) return { carte: g, regle: 'troisieme' };
    // Notre équipe a pris, son roi peut se faire prendre : couper petit
    g = B.Manuel.couperRoi(v);
    if (g >= 0) return { carte: g, regle: 'couperRoi' };
    // En défense, l'as et le dix d'une couleur entamée : le dix, pendant que le partenaire peut encore prendre
    g = B.Manuel.donnerDix(v);
    if (g >= 0) return { carte: g, regle: 'dix' };
    // L'as en main, le dix encore caché : le poser, ou le garder pour gagner davantage ? Le caractère ne joue que si c'est payant
    g = J.garderAs(v);
    if (g) return g.gain >= J.GAIN_AS && o.niveau > 0 && Math.random() < p.feinte ? { carte: g.bas, feinte: true } : { carte: g.as };
    // Un atout condamné jeté à la place du petit, pour couper plus tard
    g = o.niveau > 0 && B.Manuel.ruseAtout(v);
    if (g && g.choix[0].gain >= J.GAIN_RUSE && Math.random() < p.feinte) return { carte: g.choix[0].carte, ruse: true };
    var non = autre || B.Manuel.atoutInterdit(v);
    // D'instinct au début ; en fin de donne, on compte les cartes qui restent
    if (a.reflexe && v.plis.length >= a.juste) a = { mondes: 12, fin: 3, temps: 250 };
    if (a.reflexe) {
      x = C.vite(v, C.POIDS, a.reflexe * (p.expert ? 0.5 : 1), 0.25);
      if (!non || x >> 3 !== v.atout) return { carte: x };
      a = { mondes: 10, fin: 3, temps: 200 };
    }
    r = C.analyser(v, Object.assign({}, a, { modeles: o.modeles, habitudes: o.habitudes, manuel: J.MANUEL, idee: J.IDEE, mondes: a.mondes * (p.expert ? 2 : 1) }, o.modeles && a.mondes >= 40 ? { jeu: 0.5 } : null));
    if (non) J.sansAtout(v, r);
    plus = Math.max.apply(null, r.valeurs);
    // Les cartes presque aussi bonnes ont leur chance : on ne devine pas son jeu. Jamais au prix d'une faute
    // Dans les trois derniers plis, le calcul est sûr : on joue juste
    w = r.valeurs.map(function (y) { return plus - y > (v.plis.length > 4 ? 0.5 : Math.min(6, p.envie * 2)) ? 0 : Math.exp((y - plus) / p.envie); });
    s = w.reduce(function (y, z) { return y + z; }, 0);
    x = Math.random() * s;
    for (var i = 0; i < w.length; i++) {
      x -= w[i];
      if (x < 0) return { carte: r.cartes[i], regle: r.regles[i], mondes: r.mondes };
    }
    return { carte: r.cartes[r.valeurs.indexOf(plus)], mondes: r.mondes };
  }

  // Mémoire d'un joueur
  J.nouvelleMemoire = function () { return { version: 1, donnes: 0, paroles: 0, prises: 0, faites: 0, seuil: C.SEUIL.slice(), poids: null, erreurs: 0, tours: 0 }; };
  /** Façon de jouer retenue, prête pour C.analyser. */
  J.modele = function (m) {
    if (!m || m.donnes < 3) return C.MODELE;
    return { sait: true, seuil: m.seuil, flou: C.FLOU, poids: m.poids ? C.POIDS.map(function (x, i) { return x + (m.poids[i] || 0); }) : C.POIDS };
  };
  /**
   * Retient une donne finie : à partir de quelle main ce joueur prend, et quelles cartes il choisit.
   * @param {Object} m Mémoire du joueur, modifiée
   * @param {Object} d Donne finie
   * @param {number} place Sa place
   */
  J.apprendre = function (m, d, place) {
    var i, k, e, x, s, rang = (place - d.donneur + 3) % 4, h = 0, poids = m.poids || C.POIDS.map(function () { return 0; }), pas, c, z, plus, t;
    m.donnes++;
    if (d.paquet) {
      for (i = 0; i < 20; i++) if ((d.donneur + 1 + (i < 12 ? Math.floor(i / 3) : Math.floor((i - 12) / 2))) % 4 === place) h |= 1 << d.paquet[i];
      d.paroles.forEach(function (q) {
        if (q.place !== place) return;
        for (x = -1e9, s = 0; s < 4; s++) if ((s === d.retourne >> 3) === (q.tour === 0) && (q.couleur < 0 || q.couleur === s)) x = Math.max(x, C.estimerPrise(h, d.retourne, s, rang));
        e = 1 / (1 + Math.exp((m.seuil[q.tour] - x) / C.FLOU)) - (q.couleur >= 0 ? 1 : 0);
        m.seuil[q.tour] = Math.max(60, Math.min(125, m.seuil[q.tour] + 5 * e));
        m.paroles++;
      });
    }
    if (d.preneur === place) {
      m.prises++;
      if (d.fini.resultat === 'fait') m.faites++;
    }
    // Rejoue la donne et rapproche peu à peu le portrait de ses choix
    var g = { mains: d.depart.slice(), donneur: d.donneur, retourne: d.retourne, tour: d.tour, paroles: d.paroles, preneur: d.preneur, atout: d.atout, entame: (d.donneur + 1) % 4, main: (d.donneur + 1) % 4, pli: [], plis: [], pts: [0, 0], faits: [0, 0], belote: d.belote, dites: 0, tirages: [], fini: null };
    pas = 0.5 / Math.sqrt(1 + m.donnes / 6);
    d.plis.forEach(function (pli) {
      for (k = 0; k < 4; k++) {
        c = pli.cartes[k];
        if (g.main === place) {
          t = C.traits(C.vue(g, place));
          if (t.length > 1) {
            z = t.map(function (o) { for (var y = 0, j = 0; j < C.NT; j++) y += o.traits[j] * (C.POIDS[j] + poids[j]); return y; });
            plus = Math.max.apply(null, z);
            z = z.map(function (y) { return Math.exp(y - plus); });
            s = z.reduce(function (a, b) { return a + b; }, 0);
            m.tours++;
            t.forEach(function (o, n) {
              e = z[n] / s - (o.carte === c ? 1 : 0);
              for (var j = 0; j < C.NT; j++) if (o.traits[j]) poids[j] -= pas * e * o.traits[j];
            });
            for (i = 0; i < C.NT; i++) poids[i] = Math.max(-5, Math.min(5, poids[i] * 0.999));
          }
        }
        R.jouer(g, c);
      }
    });
    // Sa façon d'appeler : dans la bonne couleur, dans la couleur sœur, ou pas du tout
    var q = B.Manuel.observerAppel(d, place);
    if (q) {
      m.appels = m.appels || { vus: 0, direct: 0, indirect: 0 };
      m.appels.vus++;
      if (q.direct) m.appels.direct++;
      if (q.indirect) m.appels.indirect++;
    }
    // Un gros atout jeté : dit-il vrai, ou en garde-t-il un petit ?
    q = B.Manuel.observerGros(d, place);
    if (q.vus) {
      m.gros = m.gros || { vus: 0, vrais: 0 };
      m.gros.vus += q.vus;
      m.gros.vrais += q.vrais;
    }
    m.poids = poids.map(function (y) { return Math.round(y * 1000) / 1000; });
    m.seuil = m.seuil.map(function (y) { return Math.round(y * 10) / 10; });
    return m;
  };
  /** Que valent les appels de chaque place ? L'ordinateur appelle comme dans le manuel ; le joueur, on l'apprend. */
  J.habitudes = function (m) {
    var X = B.Manuel, a = m && m.appels || { vus: 0, direct: 0, indirect: 0 }, g = m && m.gros || { vus: 0, vrais: 0 };
    // Au début on suppose qu'il appelle direct, puis ses vraies donnes comptent de plus en plus
    return [{ direct: (a.direct + X.HABITUDE.direct * 6) / (a.vus + 6), indirect: (a.indirect + X.HABITUDE.indirect * 6) / (a.vus + 6), gros: (g.vrais + X.HABITUDE.gros * 6) / (g.vus + 6) }, X.ORDINATEUR, X.ORDINATEUR, X.ORDINATEUR];
  };
  /** Le style d'un joueur, en un mot, d'après ses prises. */
  J.styleDe = function (m) {
    if (!m || m.paroles < 12) return '';
    var e = m.seuil[0] - C.SEUIL[0];
    return e < -6 ? 'Attaque' : e > 6 ? 'Sécurité' : 'Équilibre';
  };

  // Conseils
  /** Pourquoi cette carte : une raison courte, tirée de la situation. */
  J.raison = function (v, c, habitudes) {
    var manuel = B.Manuel.raison(v, c, habitudes);
    if (manuel && R.cartes(R.permises(v.main, v.pli, v.atout)).length > 1) return manuel;
    var a = c >> 3 === v.atout, camp = (v.preneur & 1) === (v.place & 1), vues = v.main, demandee, g, pm, gagne, l = R.cartes(R.permises(v.main, v.pli, v.atout)), pts = R.points(c, v.atout), f = R.force(c, v.atout), dernier = v.pli.length === 3;
    v.plis.forEach(function (p) { p.cartes.forEach(function (x) { vues |= 1 << x; }); });
    v.pli.forEach(function (x) { vues |= 1 << x; });
    var maitresse = !((R.SUP[a ? 1 : 0][f + 1] << 8 * (c >> 3)) & ~vues);
    if (l.length === 1) return 'Tu n\'as pas le choix.';
    if (!v.pli.length) {
      if (a) return camp ? maitresse ? 'Personne ne peut le battre : fais tomber les atouts.' : 'Vous avez pris : fais tomber les atouts.' : 'Fais tomber leurs atouts.';
      if (maitresse) return (c & 7) === 7 ? 'Ton as est maître : ramasse les points.' : 'Plus rien ne la bat dans cette couleur.';
      return pts < 3 ? 'Joue petit : garde tes points au chaud.' : 'Le meilleur départ dans cette main.';
    }
    demandee = v.pli[0] >> 3;
    g = R.maitre(v.pli, v.atout);
    pm = (v.pli.length - g) % 2 === 0;
    gagne = R.maitre(v.pli.concat(c), v.atout) === v.pli.length;
    if (gagne && !pm) {
      if (a && demandee !== v.atout) return 'Coupe : ce pli est pour toi.';
      return dernier ? 'Tu gagnes le pli à coup sûr.' : maitresse ? 'Ta carte est la plus forte : prends le pli.' : 'Prends l\'avantage dans ce pli.';
    }
    if (pm && !gagne) return pts >= 10 ? 'Ton partenaire gagne : donne-lui des points.' : 'Ton partenaire gagne : garde tes fortes cartes.';
    if (pm) return 'Passe devant : tu gardes la main.';
    return pts < 5 ? 'Ils gagnent ce pli : donne le moins possible.' : 'C\'est ce qui coûte le moins.';
  };
  /** Meilleure carte d'une réflexion. À valeur presque égale, la plus facile à comprendre : l'atout le plus fort en entamant, la plus petite dans un pli perdu. */
  J.meilleure = function (v, a) {
    var i = a.valeurs.indexOf(Math.max.apply(null, a.valeurs)), c = a.cartes[i];
    if (a.regles && a.regles[i]) return c;
    if (!v.pli.length && c >> 3 === v.atout) a.cartes.forEach(function (x, k) { if (x >> 3 === v.atout && a.valeurs[i] - a.valeurs[k] < 3 && R.force(x, v.atout) > R.force(c, v.atout)) c = x; });
    var n = v.pli.length, autre = function (x) { return n && x >> 3 === c >> 3 && R.maitre(v.pli.concat(x), v.atout) !== n; };
    if (n && autre(c) && (n - R.maitre(v.pli, v.atout)) % 2) a.cartes.forEach(function (x, k) { if (autre(x) && a.valeurs[i] - a.valeurs[k] < 3 && (R.points(x, v.atout) - R.points(c, v.atout) || R.force(x, v.atout) - R.force(c, v.atout)) < 0) c = x; });
    return c;
  };
  /** La carte à conseiller, et pourquoi. */
  J.conseiller = function (v, habitudes, mondes) {
    var r = conseil(v, habitudes, mondes), g = B.Manuel.plusGrosse(v, r.carte);
    return g < 0 ? r : { carte: g, raison: B.Manuel.TEXTES.jumelles };
  };
  function conseil(v, habitudes, mondes) {
    var g = B.Manuel.atoutAJouer(v, habitudes);
    if (g) return { carte: g.carte, raison: J.raison(v, g.carte, habitudes) };
    g = B.Manuel.attaquer(v);
    if (g) return { carte: g.carte, raison: B.Manuel.TEXTES[g.regle] };
    g = B.Manuel.sauverAtout(v);
    if (g >= 0) return { carte: g, raison: B.Manuel.TEXTES.sauver };
    g = B.Manuel.asTroisieme(v);
    if (g >= 0) return { carte: g, raison: B.Manuel.TEXTES.troisieme };
    g = B.Manuel.couperRoi(v);
    if (g >= 0) return { carte: g, raison: B.Manuel.TEXTES.couperRoi };
    g = B.Manuel.donnerDix(v);
    if (g >= 0) return { carte: g, raison: B.Manuel.TEXTES.dix };
    g = J.garderAs(v);
    if (g) return g.gain >= J.GAIN_AS + 2 ? { carte: g.bas, raison: B.Manuel.TEXTES.garder } : { carte: g.as, raison: B.Manuel.TEXTES.prendre };
    g = B.Manuel.ruseAtout(v);
    if (g && g.choix[0].gain >= J.GAIN_RUSE + 2) return { carte: g.choix[0].carte, raison: B.Manuel.TEXTES.ruse };
    var a = C.analyser(v, { mondes: mondes || 120, fin: 4, temps: 450, manuel: 3, idee: J.IDEE, habitudes: habitudes }), c;
    if (B.Manuel.atoutInterdit(v)) J.sansAtout(v, a);
    c = J.meilleure(v, a);
    g = B.Manuel.viderCouleur(v, c);
    if (g >= 0) return { carte: g, raison: B.Manuel.TEXTES.vider };
    return { carte: c, raison: J.raison(v, c, habitudes) };
  }
  /** Conseil pour la prise : { couleur, force: 0 à 1 }. */
  J.conseilPrise = function (v) {
    var rang = (v.place - v.donneur + 3) % 4, m = -1e9, c = -1;
    for (var s = 0; s < 4; s++) if ((s === v.retourne >> 3) === (v.tour === 0)) {
      var e = C.estimerPrise(v.main, v.retourne, s, rang);
      if (e > m) {
        m = e;
        c = s;
      }
    }
    return { couleur: m >= C.SEUIL[v.tour] ? c : -1, meilleure: c, points: Math.round(m) };
  };
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : globalThis);
