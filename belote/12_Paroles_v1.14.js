/**
 * 12_Paroles - v1.14 - 30/12/2026
 * Ce que disent les personnages : ils râlent, chambrent, boudent, félicitent. Chacun a son caractère, et le joueur choisit l'ambiance.
 * Dans les phrases : @ la couleur d'atout, {n} celui à qui on parle, {c} une carte. Aucun mot ne suppose si le joueur est un garçon ou une fille.
 */
(function (racine) {
  var B = racine.Belote, Q = B.Paroles = {};
  B.versions['12_Paroles'] = '1.14';
  Q.AMBIANCES = ['calme', 'taquine', 'grande gueule'];
  /** Chance de parler quand une occasion se présente, selon l'ambiance. */
  var ENVIE = [0.35, 0.5, 0.8];
  /** grogne : dispute son partenaire. moque : chambre les autres. mauvais : mauvais joueur. De 0 à 1. */
  Q.CARACTERES = {
    gaston: { grogne: 0.8, moque: 0.9, mauvais: 0.6 }, odette: { grogne: 0.4, moque: 0.3, mauvais: 0.3 }, marcel: { grogne: 0.7, moque: 0.5, mauvais: 0.4 }, josette: { grogne: 0.6, moque: 1, mauvais: 0.5 },
    firmin: { grogne: 0.9, moque: 0.5, mauvais: 1 }, lucette: { grogne: 0.9, moque: 0.4, mauvais: 0.5 }, aure: { grogne: 0.3, moque: 0.9, mauvais: 0.3 }, fredo: { grogne: 0.5, moque: 0.4, mauvais: 0.2 },
    suze: { grogne: 1, moque: 0.9, mauvais: 0.7 }, papi: { grogne: 1, moque: 0.7, mauvais: 0.6 }, nino: { grogne: 0.2, moque: 0.8, mauvais: 0.8 }, irma: { grogne: 0.5, moque: 0.5, mauvais: 0.7 },
    capitaine: { grogne: 0.9, moque: 0.6, mauvais: 0.4 }, comtesse: { grogne: 0.7, moque: 0.8, mauvais: 0.8 }
  };
  // doux : ambiance taquine et au-dessus. fort : seulement en grande gueule
  var TOUS = {
    passe: { doux: ['Je passe.', 'Passe !', 'Sans moi.', 'Pas cette fois.', 'Non merci.', 'À toi de voir.'] },
    prise: { doux: ['Je prends à @ !', 'Allez, @ !', '@, c\'est pour moi !', 'Ce sera @ !'] },
    pli: { doux: ['Merci !', 'Par ici !', 'Et voilà.', 'C\'est pour nous.', 'Joli pli !'] },
    ami: { doux: ['Bien joué !', 'Belle équipe !', 'Parfait !', 'Bravo !'] },
    // Le partenaire voit une erreur
    atout: { doux: ['Il fallait jouer atout, {n}.', 'Et les atouts ? On les fait tomber !'], fort: ['Atout ! Il fallait jouer atout !', 'On a pris, et tu ne joues pas atout ?!', 'Mais joue donc atout, {n} !'] },
    coupe: { doux: ['Je tenais le pli, tu sais…', 'Pas besoin de couper : c\'était à nous.'], fort: ['Tu coupes ton partenaire ?!', 'Mais c\'était à nous, ce pli !', 'Me couper, moi ?!'] },
    points: { doux: ['Je gagnais : tu pouvais charger.', 'Donne-moi des points, la prochaine fois.'], fort: ['Je gagne, et tu me donnes ça ?!', 'Charge, {n} ! Charge !', 'Et mes points, alors ?!'] },
    cadeau: { doux: ['Un peu cher, ce pli…', 'Garde tes points pour nous.'], fort: ['Tu leur fais des cadeaux ?!', 'Vas-y, donne-leur tout !', 'C\'est Noël pour eux, ou quoi ?!'] },
    prendre: { doux: ['Tu pouvais le prendre, celui-là.', 'Il était pour toi, ce pli.'], fort: ['Mais prends-le, ce pli !', 'Et tu laisses passer ça ?!'] },
    appel: { doux: ['Je t\'avais appelé, pourtant.'], fort: ['Je t\'appelle, et tu regardes ailleurs ?!', 'Mes appels, tu les écoutes ?!'] },
    autre: { doux: ['Hmm… j\'aurais joué autre chose.', 'Pas la meilleure, celle-là.', 'On en reparlera, {n}.'], fort: ['Mais qu\'est-ce que tu me fais, {n} ?!', 'On joue à la belote, là ?!', 'Tu veux mes lunettes ?!', 'Tu dors, {n} ?!', 'Aïe, aïe, aïe… {n} !'] },
    oubli: { doux: ['Et la belote, {n} ? Tant pis…'], fort: ['LA BELOTE, {n} ! Vingt points !', 'Et la belote ?! On la dit quand ?!'] },
    passer: { doux: ['Tu pouvais prendre, je crois.'], fort: ['Tu as passé avec cette main ?!', 'Il fallait prendre, {n} !'] },
    encourage: { doux: ['Pas grave, on continue !', 'On va se rattraper !', 'Allez, on y croit !', 'Ça arrive à tout le monde.'] },
    // Un beau coup du joueur
    bravo: { doux: ['Quel coup, {n} !', 'Ça, c\'est de la belote !', 'Alors là, chapeau !', 'Bien vu, {n} !'], fort: ['Vous avez vu ça ?! Quel coup !', 'Encadrez-moi ce pli !'] },
    jaloux: { doux: ['Pas mal, {n}… pas mal.', 'Bien joué, je l\'avoue.', 'Qui t\'a appris ça ?'], fort: ['La chance du débutant !', 'Ça va, ne prends pas la grosse tête !'] },
    // Chambrer
    vole: { doux: ['Merci pour {c}, {n} !', '{n}, {c} ? Trop aimable !'], fort: ['Coupé ! Ça fait mal, hein ?', 'Pleure pas, {n}, c\'est qu\'un jeu !', 'Dis au revoir : {c} s\'en va !'] },
    gros: { doux: ['Par ici, les points !', 'Encore un comme ça ?', 'Merci, c\'est trop gentil !'], fort: ['Vous jouez, ou vous regardez ?', 'C\'est l\'heure de la leçon !', 'Même pas besoin de forcer !'] },
    // Mauvais joueur
    volee: { doux: ['Coupé… évidemment.', 'Et voilà, envolé.'], fort: ['Non mais je rêve ! Coupé !', 'C\'est du vol !', 'Tu l\'as fait exprès !'] },
    rale: { doux: ['Avec des cartes pareilles…', 'Quelle chance ils ont !'], fort: ['Qui a distribué ça ?!', 'C\'est truqué, ce paquet !', 'Vous regardez mon jeu, ou quoi ?!', 'Je ne joue plus ! … Bon, si.'] },
    // Les adversaires entre eux
    dispute: { doux: ['C\'était à nous, {n}…'], fort: ['Mais enfin, {n} ! C\'était à nous !', 'Tu joues avec eux, {n} ?!'] },
    dispute2: { doux: ['On a fait ce qu\'on a pu.'], fort: ['Tu as pris avec quoi, {n} ?!', 'Bravo, {n}. Vraiment, bravo.'] },
    reponse: { doux: ['Oui, bon, ça va…', 'Oups !', 'La prochaine sera bonne.'], fort: ['Oh, ça va, hein !', 'Et toi, tu as fait mieux ?!', 'Prends ma place, alors !'] },
    // Fin de donne
    dedans: { doux: ['Dedans, {n} ! Merci pour les points !', 'Dedans ! Qui offre le café ?'], fort: ['Dedans ! Dedans ! DEDANS !', 'Il fallait passer, {n} !', 'Merci {n}, tu joues bien pour nous !'] },
    excuse: { doux: ['Pardon, {n}. J\'y croyais.', 'Celle-là, elle est pour moi.'], fort: ['C\'est la faute des cartes !', 'Avec un meilleur partenaire, ça passait !'] },
    mauvaisePrise: { doux: ['C\'était osé, {n}…', 'On fera mieux à la prochaine.'], fort: ['Tu as pris avec quoi, {n} ?!', 'La prochaine fois, passe !'] },
    fait: { doux: ['Contrat réussi ! Ça roule !', 'Et un de plus !', 'On fait une belle équipe !'], fort: ['Et voilà le travail !', 'Au suivant !'] },
    faitEux: { doux: ['Et un contrat, un !', 'C\'est comme ça qu\'on joue.'], fort: ['Trop facile !', 'Il vous faut un dessin ?'] },
    capot: { doux: ['CAPOT ! Tous les plis !', 'Capot ! Magnifique !'], fort: ['CAPOT ! Rentrez chez vous !', 'Capot ! Vous voulez apprendre ?'] },
    // Le joueur réfléchit longtemps
    attente: { doux: ['Prends ton temps, {n}.', 'On est bien, ici.'], fort: ['Alors, {n}, ça vient ?', 'Mon café refroidit…', 'Tu la joues demain, cette carte ?'] },
    // Fin de partie
    gagnee: { doux: ['On a gagné ! Belle équipe, {n} !', 'Quelle partie, {n} !'], fort: ['On les a écrasés, {n} !', 'Les meilleurs, c\'est nous !'] },
    perdue: { doux: ['On prendra notre revanche.', 'C\'était serré, quand même.'], fort: ['Je n\'avais que des sept !', 'La revanche, et tout de suite !'] },
    gagneeEux: { doux: ['Bien joué quand même, {n}.', 'Belle partie !'], fort: ['Tu peux aller t\'entraîner, {n} !', 'Et c\'est qui, les meilleurs ?!'] },
    perdueEux: { doux: ['Bien joué, {n}.', 'Tu nous as eus.'], fort: ['Vous avez eu toutes les cartes !', 'J\'ai laissé gagner, par gentillesse.', 'Cette table est bancale !'] }
  };
  // Les mots de chacun : ils passent avant les autres
  var PROPRES = {
    gaston: { prise: ['Je prends, on verra bien !', 'Hop, @ !'], passe: ['Même moi, je passe !'], autre: ['Fonce, {n} ! Mais dans le bon sens !'], gros: ['Boum ! Ça, c\'est du Gaston !'], rale: ['Les cartes m\'en veulent !'], bravo: ['Ça, c\'est de l\'attaque !'] },
    odette: { prise: ['Cette fois, je prends.', 'Du solide : @.'], passe: ['Trop risqué pour moi.', 'J\'attends mon heure.'], autre: ['La prudence, {n}, la prudence…'], gros: ['Tout vient à point…'], rale: ['Je le savais, il fallait se méfier.'], bravo: ['Très joli, {n}. Très propre.'] },
    marcel: { prise: ['Tout compte fait, @.'], passe: ['Trop juste. Je passe.'], autre: ['Réfléchis un peu, {n} !', 'Bon sang, {n} !'], gros: ['Le juste prix !'], rale: ['Le compte n\'y est pas, là…'], bravo: ['Bien pesé, {n} !'] },
    josette: { prise: ['Et si je prenais… @ ?'], passe: ['Je passe… ou pas. Si, je passe.'], autre: ['C\'était une ruse, au moins ?'], gros: ['Tu ne l\'as pas vue venir, hein ?'], vole: ['Surprise, {n} !'], rale: ['Hum. J\'ai fait exprès.'], bravo: ['Oh, la belle ruse !'] },
    firmin: { prise: ['Je le sens bien : @ !'], passe: ['Pas d\'humeur.'], autre: ['Tu veux me mettre de mauvaise humeur ?!'], gros: ['Ah, ça va mieux !'], rale: ['Puisque c\'est ça, je boude.', 'Ne me parlez plus.'], bravo: ['Tu m\'as redonné le sourire !'] },
    lucette: { prise: ['J\'ai compté : @.'], passe: ['Le compte n\'y est pas.'], atout: ['Il en restait dehors ! Tu comptes, {n} ?!'], autre: ['Tu as compté, au moins ?!'], gros: ['Exactement comme calculé.'], rale: ['Statistiquement, c\'est honteux !'], bravo: ['Calcul parfait, {n}.'] },
    aure: { prise: ['À l\'aventure : @ !', 'Je fonce ! @ !', 'Qui ne tente rien…'], passe: ['Bon, d\'accord, je passe.'], autre: ['Osé ! Raté, mais osé !'], gros: ['Youhou ! Encore !'], vole: ['Hop, {c} ! Même pas peur !'], rale: ['Pff, trop facile pour vous.'], bravo: ['Ça, c\'est de l\'aventure !'] },
    fredo: { prise: ['C\'est raisonnable : @.', 'Bien pesé : @.'], passe: ['Restons mesurés.', 'Pas assez de jeu.'], autre: ['Doucement, {n}, doucement.'], gros: ['Tranquille.'], rale: ['Je reste calme. Très calme.'], bravo: ['La bonne mesure, {n} !'] },
    suze: { prise: ['Allez, Tata se lance : @ !'], passe: ['Tata passe son tour.'], autre: ['{n} ! Viens voir Tata, qu\'on cause !', 'Mais c\'est pas vrai, {n} !'], gros: ['C\'est Tata qui régale !'], vole: ['Merci mon lapin !'], rale: ['Oh, vous allez m\'entendre !'], bravo: ['Dans mes bras, {n} !'] },
    papi: { prise: ['Regarde bien, petit : @.', 'Papi prend.'], passe: ['Patience. Je passe.'], atout: ['Soixante ans que je le dis : atout !'], autre: ['De mon temps, on réfléchissait !', 'Ah, la jeunesse…'], gros: ['Prends-en de la graine.'], rale: ['De mon temps, on ne jouait pas comme ça !'], bravo: ['Je n\'aurais pas fait mieux, {n}.'] },
    nino: { prise: ['Moi ! Moi ! @ !'], passe: ['Euh… je passe.'], autre: ['Moi aussi, je fais ça tout le temps !'], gros: ['Youpi ! C\'est à nous !'], rale: ['C\'est pas juuuste !'], bravo: ['Trop fort, {n} !'] },
    irma: { prise: ['Les cartes me l\'ont dit : @.'], passe: ['Mauvais présage.'], autre: ['Je l\'avais vu dans ma boule…'], gros: ['Je l\'avais prédit !'], rale: ['Les astres sont contre moi.'], bravo: ['Les étoiles sont avec toi, {n} !'] },
    capitaine: { prise: ['Cap sur @ !'], passe: ['On reste à quai.'], autre: ['On prend l\'eau, {n} !', 'Tu rames, moussaillon !'], gros: ['À l\'abordage !'], rale: ['Mille sabords !'], bravo: ['Bon vent, {n} ! Beau coup !'] },
    comtesse: { prise: ['@, naturellement.'], passe: ['Très peu pour moi.'], autre: ['Voyons, {n}… Un peu de tenue !'], gros: ['Un peu de panache, enfin.'], vole: ['{c} ? Mais bien sûr, donne.'], rale: ['Quel manque de goût !'], bravo: ['Sublime, {n}. Sublime.'] }
  };
  var derniers = [];
  /**
   * Une phrase, jamais une de celles qu'on vient d'entendre.
   * @param {string} perso Qui parle
   * @param {string} quoi La situation
   * @param {number} ambiance 0 calme, 1 taquine, 2 grande gueule
   * @param {Object} [mots] { n, c, atout }
   */
  Q.phrase = function (perso, quoi, ambiance, mots) {
    var t = TOUS[quoi], p = (PROPRES[perso] || {})[quoi] || [], l = t.doux.slice(), neufs, x;
    // Le fort l'emporte en grande gueule ; les mots à soi comptent double
    if (ambiance > 1 && t.fort) l = l.slice(0, 1).concat(t.fort, t.fort);
    if (ambiance > 0 || quoi === 'prise' || quoi === 'passe' || quoi === 'bravo') l = l.concat(p, p, p);
    neufs = l.filter(function (y) { return derniers.indexOf(y) < 0; });
    if (neufs.length) l = neufs;
    x = l[Math.floor(Math.random() * l.length)];
    derniers = derniers.concat(x).slice(-14);
    mots = mots || {};
    x = x.replace(/\{n\}/g, mots.n || '').replace(/\{c\}/g, mots.c || 'ce pli').replace('@', mots.atout || '');
    return x.charAt(0).toUpperCase() + x.slice(1);
  };
  Q.toutes = function () {
    var l = [];
    [TOUS].concat(Object.keys(PROPRES).map(function (k) { return PROPRES[k]; })).forEach(function (o) { Object.keys(o).forEach(function (k) { l = l.concat(Array.isArray(o[k]) ? o[k] : o[k].doux.concat(o[k].fort || [])); }); });
    return l;
  };
  function trait(perso, quel) { return (Q.CARACTERES[perso] || { grogne: 0.5, moque: 0.5, mauvais: 0.5 })[quel]; }
  /** Parle-t-il ? force : importance de l'occasion, 1 en temps normal. */
  Q.veut = function (perso, quel, ambiance, force) { return Math.random() < ENVIE[ambiance] * (force || 1) * (quel ? 0.35 + 0.65 * trait(perso, quel) : 1); };
  /**
   * Ce qu'un pli donne envie de dire, d'après ce que tout le monde a vu.
   * @param {Object} t Pli fini { entame, cartes, gagnant, points }
   * @param {number} atout
   * @param {string[]} persos Personnage de chaque place, '' pour le joueur
   * @param {Object} R Règles
   * @return {{p: number, quoi: string, humeur: string, a: number, c: string, reponse: ?Object}|null} Une seule réplique par pli
   */
  Q.surPli = function (t, atout, persos, ambiance, R) {
    var g = t.gagnant, forte = t.cartes[g - t.entame + 4 & 3], victime = -1, carte = -1, k, p, c, avant, ami = g + 2 & 3, l = [], autre;
    for (k = 0; k < 4; k++) {
      p = t.entame + k & 3;
      c = t.cartes[k];
      if ((p & 1) !== (g & 1) && c >> 3 !== atout && R.points(c, atout) >= 10 && (carte < 0 || R.points(c, atout) > R.points(carte, atout))) {
        victime = p;
        carte = c;
      }
    }
    var volee = victime >= 0 && forte >> 3 === atout && t.cartes[0] >> 3 !== atout, nomme = carte < 0 ? '' : (carte & 7) === 7 ? 'l\'as' : 'le dix';
    // Un ordinateur coupe son propre partenaire, qui tenait le pli
    if (g && ambiance && forte >> 3 === atout && t.cartes[0] >> 3 !== atout && persos[ami]) {
      k = g - t.entame + 4 & 3;
      avant = t.cartes.slice(0, k);
      if (k > 1 && (t.entame + R.maitre(avant, atout) & 3) === ami && R.points(avant[R.maitre(avant, atout)], atout) >= 10 && Q.veut(persos[ami], 'grogne', ambiance)) return { p: ami, quoi: 'dispute', humeur: 'colere', a: g, reponse: { p: g, quoi: 'reponse', humeur: 'fache' } };
    }
    if (ambiance && volee) {
      [g, ami].forEach(function (x) { if (x) l.push({ p: x, quoi: 'vole', humeur: 'rire', a: victime, c: nomme, trait: 'moque', force: 1.1 }); });
      if (victime) l.push({ p: victime, quoi: 'volee', humeur: 'colere', a: g, trait: 'mauvais', force: 1.2 });
    }
    if (ambiance && t.points >= 24) {
      [g, ami].forEach(function (x) { if (x) l.push({ p: x, quoi: 'gros', humeur: 'rire', a: g & 1 ? 0 : 1, trait: 'moque', force: 0.6 }); });
      [g + 1 & 3, g + 3 & 3].forEach(function (x) { if (x) l.push({ p: x, quoi: 'rale', humeur: 'boude', a: g, trait: 'mauvais', force: 0.6 }); });
    }
    if (!g && t.points >= 21) l.push({ p: 2, quoi: 'ami', humeur: 'content', a: 0, force: 0.6 });
    else if (g && t.points >= 14) l.push({ p: g, quoi: 'pli', humeur: 'content', a: 0, force: 0.4 });
    // Au hasard parmi ceux qui ont envie de parler
    l.sort(function () { return Math.random() - 0.5; });
    autre = l.filter(function (x) { return Q.veut(persos[x.p], x.trait, ambiance, x.force); })[0];
    return autre || null;
  };
  /**
   * La scène de fin de donne : une ou deux répliques.
   * @param {Object} o { preneur, resultat, capot, prise : jugement de la prise du joueur ou null }
   */
  Q.surDonne = function (o, persos, ambiance) {
    var t = o.preneur, camp = t & 1, l = [], eux = Math.random() < 0.5 ? 1 : 3, moi = t === 0;
    if (o.resultat === 'litige') return l;
    if (o.capot >= 0) return o.capot ? [{ p: eux, quoi: 'capot', humeur: 'rire', a: 0 }, ambiance ? { p: 2, quoi: 'rale', humeur: 'boude', a: 0 } : { p: 2, quoi: 'encourage', humeur: 'content', a: 0 }] : [{ p: 2, quoi: 'capot', humeur: 'content', a: 0 }].concat(ambiance ? { p: eux, quoi: 'rale', humeur: 'colere', a: 0 } : []);
    if (o.resultat === 'dedans') {
      if (camp) {
        l.push({ p: 2, quoi: ambiance ? 'dedans' : 'ami', humeur: ambiance ? 'rire' : 'content', a: t });
        if (ambiance) l.push({ p: t + 2 & 3, quoi: 'dispute2', humeur: 'colere', a: t });
      } else {
        if (moi) l.push(ambiance ? { p: 2, quoi: 'mauvaisePrise', humeur: 'colere', a: 0 } : { p: 2, quoi: 'encourage', humeur: 'content', a: 0 });
        else l.push({ p: 2, quoi: 'excuse', humeur: ambiance > 1 && trait(persos[2], 'mauvais') > 0.5 ? 'boude' : 'fache', a: 0 });
        if (ambiance) l.push({ p: eux, quoi: 'dedans', humeur: 'rire', a: moi ? 0 : 2 });
      }
      return l;
    }
    if (camp) return Math.random() < ENVIE[ambiance] ? [ambiance ? { p: t, quoi: 'faitEux', humeur: 'rire', a: 0 } : { p: 2, quoi: 'encourage', humeur: 'content', a: 0 }] : [];
    l.push({ p: 2, quoi: 'fait', humeur: 'content', a: 0 });
    if (ambiance && Q.veut(persos[eux], 'mauvais', ambiance)) l.push({ p: eux, quoi: 'rale', humeur: 'boude', a: 0 });
    return l;
  };
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : globalThis);
