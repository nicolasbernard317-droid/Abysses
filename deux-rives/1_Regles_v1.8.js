/**
 * 1_Regles - v1.8 - 29/12/2026
 * Règles de la conquête : régions, tours, écus, surprises et adversaire. Aucun affichage ici.
 */
(function (monde) {
  var DR = monde.DR = monde.DR || {};
  DR.VERSION = '1.8';
  DR.versions = { '1_Regles': '1.8' };

  // Écus entiers : une région ordinaire rapporte 1, un port ou sa capitale 4. Avant la v1.4, tout valait la moitié.
  var PRIX_ARMEE = 16, FOIRE = 6, BUTIN = 10, MISE = 8, FORCE_MAX = 3, TOURS_MAX = 25, ILE = 14;
  DR.CAMPS = [{ nom: 'Vikings', clair: '#7fe6e0', vif: '#159a9c', fonce: '#0a4a50' }, { nom: 'Anglais', clair: '#ffb0a0', vif: '#c8283c', fonce: '#6a1020' }];

  // t : capitale, port, île ou pré
  DR.REGIONS = [
    { nom: 'Fjordheim', x: 140, y: 372, t: 'capitale' },
    { nom: 'Bois-du-Loup', x: 262, y: 205, t: 'pre' },
    { nom: 'Port-Drakkar', x: 462, y: 160, t: 'port' },
    { nom: 'Trois-Runes', x: 322, y: 385, t: 'pre' },
    { nom: 'Port-Corbeau', x: 478, y: 355, t: 'port' },
    { nom: 'Val-Givré', x: 238, y: 552, t: 'pre' },
    { nom: 'Port-Hareng', x: 452, y: 560, t: 'port' },
    { nom: 'Kingsbury', x: 1140, y: 362, t: 'capitale' },
    { nom: 'Bois-du-Cerf', x: 1026, y: 200, t: 'pre' },
    { nom: 'Port-Lion', x: 826, y: 172, t: 'port' },
    { nom: 'Les Vergers', x: 962, y: 378, t: 'pre' },
    { nom: 'Port-Rose', x: 806, y: 362, t: 'port' },
    { nom: 'Val-Bruyère', x: 1042, y: 556, t: 'pre' },
    { nom: 'Port-Falaise', x: 830, y: 566, t: 'port' },
    { nom: 'Île aux Corbeaux', x: 642, y: 360, t: 'ile' }
  ];
  DR.LIENS = [[0, 1], [0, 3], [0, 5], [1, 2], [1, 3], [2, 4], [3, 4], [3, 5], [4, 6], [5, 6], [7, 8], [7, 10], [7, 12], [8, 9], [8, 10], [9, 11], [10, 11], [10, 12], [11, 13], [12, 13], [2, 9], [6, 13], [4, 14], [11, 14]];
  DR.MERS = [[2, 9], [6, 13], [4, 14], [11, 14]];
  function dans(l, a, b) { return l.some(function (p) { return p.indexOf(a) >= 0 && p.indexOf(b) >= 0; }); }
  var VOISINS = DR.REGIONS.map(function (r, i) {
    return DR.LIENS.filter(function (l) { return l.indexOf(i) >= 0; }).map(function (l) { return l[0] === i ? l[1] : l[0]; });
  });

  /** Distance en déplacements entre une région et toutes les autres. */
  function distances(depuis) {
    var d = DR.REGIONS.map(function () { return 99; }), file = [depuis], r;
    d[depuis] = 0;
    while (file.length) {
      r = file.shift();
      VOISINS[r].forEach(function (v) {
        if (d[v] < 99) return;
        d[v] = d[r] + 1;
        file.push(v);
      });
    }
    return d;
  }
  var DISTANCES = DR.REGIONS.map(function (r, i) { return distances(i); });

  var R = DR.Regles = { PRIX_ARMEE: PRIX_ARMEE, FOIRE: FOIRE, BUTIN: BUTIN, TOURS_MAX: TOURS_MAX, ILE: ILE, FORCE_MAX: FORCE_MAX, capitale: [0, 7] };

  // Chefs : deux par camp, un avantage chacun. « solide » : quelques coups ne font rien ; « vite » : recharge plus courte
  var RANCON = 8, PRISON = 3;
  DR.CHEFS = {
    bjorn: { nom: 'Bjorn', camp: 0, don: 'solide', elle: false },
    olga: { nom: 'Olga', camp: 0, don: 'vite', elle: true },
    latasse: { nom: 'Latasse', camp: 1, don: 'solide', elle: false },
    prudence: { nom: 'Prudence', camp: 1, don: 'vite', elle: true }
  };
  DR.DONS = { solide: 'troupes plus solides', vite: 'troupes plus rapides' };
  R.RANCON = RANCON;
  R.chefsDe = function (a) { return a && a.chefs || []; };
  /** Force d'une armée pour l'ordinateur et les batailles automatiques : un chef vaut une demi-force. */
  R.poids = function (a) { return a.force + 0.5 * R.chefsDe(a).length; };
  /** Met à jour une partie d'une ancienne version : écus doublés comme les prix, et chefs.
   *  Donne ses chefs à une partie commencée avant eux : le solide avec la plus grosse armée, le rapide avec une autre. */
  R.installer = function (e) {
    if (e.monnaie !== 2) {
      e.monnaie = 2;
      e.coffre = e.coffre.map(function (c) { return Math.round(2 * c); });
    }
    if (e.captifs) return;
    e.captifs = [];
    Object.keys(DR.CHEFS).forEach(function (k) {
      var c = DR.CHEFS[k].camp, l = e.armees.filter(function (a) { return a.camp === c; }).sort(function (a, b) { return R.chefsDe(a).length - R.chefsDe(b).length || b.force - a.force; });
      if (l.length) l[0].chefs = R.chefsDe(l[0]).concat(k);
      else e.captifs.push({ chef: k, retour: e.tour + PRISON });
    });
  };
  /** Le chef d'un joueur en Écuyer s'échappe : il revient dès le tour suivant. */
  R.echappe = function (e, camp) { return e.joueurs === 1 && e.niveau === 0 && e.humain === camp; };
  function capturer(e, a) {
    R.chefsDe(a).forEach(function (k) { e.captifs.push({ chef: k, retour: e.tour + (R.echappe(e, a.camp) ? 1 : PRISON) }); });
    a.chefs = [];
  }
  R.captifs = function (e, camp) { return (e.captifs || []).filter(function (p) { return DR.CHEFS[p.chef].camp === camp; }); };
  /** Le chef revient dans sa capitale, ou auprès de l'armée la plus proche. Sans armée, il attend. */
  function liberer(e, p) {
    var c = DR.CHEFS[p.chef].camp, l = e.armees.filter(function (a) { return a.camp === c; }).sort(function (a, b) { return DISTANCES[a.region][R.capitale[c]] - DISTANCES[b.region][R.capitale[c]]; });
    if (!l.length) return false;
    l[0].chefs = R.chefsDe(l[0]).concat(p.chef);
    e.captifs.splice(e.captifs.indexOf(p), 1);
    return true;
  }
  /** Prisonnier que le camp qui joue peut racheter maintenant, ou rien. */
  R.rachetable = function (e) {
    return R.captifs(e, e.camp).filter(function (p) { return !p.refus && p.retour > e.tour && e.coffre[e.camp] >= RANCON && !R.echappe(e, e.camp) && e.armees.some(function (a) { return a.camp === e.camp; }); })[0] || null;
  };
  R.racheter = function (e, p) {
    if (!liberer(e, p)) return false;
    e.coffre[e.camp] -= RANCON;
    return true;
  };

  /**
   * Prépare une partie.
   * @param {Object} o joueurs (1 ou 2), niveau (0 à 2), batailles et raids (true : on les joue)
   */
  R.nouvelle = function (o) {
    var e = { joueurs: o.joueurs, niveau: o.niveau, batailles: o.batailles, raids: o.raids, tour: 1, camp: 0, coffre: [6, 10], monnaie: 2, armees: [], suite: 1, surprise: null, fini: null, gagnees: [0, 0], serie: 0, raidTour: [0, 0], debute: false, captifs: [] };
    e.prop = DR.REGIONS.map(function (r, i) { return i === ILE || r.t === 'port' ? -1 : i < 7 ? 0 : 1; });
    ajouter(e, 0, 0, 2).chefs = ['bjorn'];
    ajouter(e, 0, 3, 1).chefs = ['olga'];
    ajouter(e, 1, 7, 2).chefs = ['latasse'];
    ajouter(e, 1, 10, 1).chefs = ['prudence'];
    return e;
  };
  function ajouter(e, camp, region, force) {
    var a = { id: e.suite++, camp: camp, region: region, force: force, joue: false };
    e.armees.push(a);
    return a;
  }
  R.armeeEn = function (e, region) { return e.armees.filter(function (a) { return a.region === region; })[0] || null; };
  R.armee = function (e, id) { return e.armees.filter(function (a) { return a.id === id; })[0] || null; };
  R.regions = function (e, camp) { return e.prop.filter(function (p) { return p === camp; }).length; };
  R.revenu = function (e, camp) {
    return e.prop.reduce(function (s, p, i) { return p !== camp ? s : s + R.rapport(i, camp); }, 0);
  };
  /** Ce qu'une région rapporte à chaque tour au camp qui la tient. */
  R.rapport = function (i, camp) { return DR.REGIONS[i].t === 'port' || i === R.capitale[camp] ? 4 : 1; };
  R.parMer = function (a, b) { return dans(DR.MERS, a, b); };
  /** La brume ferme les routes de mer pendant un tour. */
  R.fermee = function (e, a, b) { return !!e.surprise && e.surprise.type === 'brume' && R.parMer(a, b); };
  R.bloquee = function (e, a) { return !!e.surprise && e.surprise.type === 'banquet' && e.surprise.region === a.region; };

  /** Régions où une armée peut aller, avec ce qui l'y attend : libre, renfort, bataille, naval ou donjon. */
  R.cibles = function (e, a) {
    if (a.joue || R.bloquee(e, a)) return [];
    return VOISINS[a.region].filter(function (r) { return !R.fermee(e, a.region, r); }).map(function (r) {
      var autre = R.armeeEn(e, r), type = 'libre';
      if (autre && autre.camp === a.camp) type = autre.force + a.force <= FORCE_MAX ? 'renfort' : '';
      else if (autre) type = R.parMer(a.region, r) ? 'naval' : 'bataille';
      else if (e.prop[r] === 1 - a.camp && (DR.REGIONS[r].t === 'port' || DR.REGIONS[r].t === 'capitale')) type = 'donjon';
      return { region: r, type: type };
    }).filter(function (c) { return c.type; });
  };
  R.pretes = function (e) { return e.armees.filter(function (a) { return a.camp === e.camp && R.cibles(e, a).length; }); };

  /** Déplacement sans combat. */
  R.avancer = function (e, a, region) {
    var ami = R.armeeEn(e, region);
    a.joue = true;
    if (ami && ami !== a) {
      ami.force += a.force;
      ami.chefs = R.chefsDe(ami).concat(R.chefsDe(a));
      ami.joue = true;
      e.armees.splice(e.armees.indexOf(a), 1);
    } else a.region = region;
    e.prop[region] = a.camp;
    verifier(e);
  };
  /** Suite d'une bataille : forces restantes données par le combat. */
  R.apresBataille = function (e, a, region, gagne, reste) {
    var d = R.armeeEn(e, region);
    if (e.captifs) capturer(e, gagne ? d : a);
    e.gagnees[gagne ? a.camp : 1 - a.camp]++;
    a.joue = true;
    if (gagne) {
      e.armees.splice(e.armees.indexOf(d), 1);
      a.force = Math.max(1, Math.min(a.force, reste));
      R.avancer(e, a, region);
    } else {
      e.armees.splice(e.armees.indexOf(a), 1);
      d.force = Math.max(1, Math.min(d.force, reste));
    }
    verifier(e);
  };
  /** Suite d'une bataille navale : vrai s'il faut encore battre la garnison à terre. */
  R.apresNaval = function (e, a, region, gagne, reste) {
    var d = R.armeeEn(e, region);
    if (!gagne) {
      R.apresBataille(e, a, region, false, reste);
      return false;
    }
    a.force = Math.max(1, Math.min(a.force, reste));
    d.force = Math.max(1, d.force - 1);
    return true;
  };
  R.apresDonjon = function (e, a, region, gagne) {
    a.joue = true;
    // Chaque assaut manqué laisse une brèche : le suivant dure plus longtemps
    e.breches = e.breches || {};
    e.breches[region] = gagne ? 0 : (e.breches[region] || 0) + 1;
    if (gagne) R.avancer(e, a, region);
  };
  function verifier(e) {
    [0, 1].forEach(function (c) { if (e.prop[R.capitale[1 - c]] === c && e.fini === null) e.fini = { gagnant: c, raison: 'capitale' }; });
  }

  R.raidPossible = function (e) { return e.prop[ILE] === e.camp && e.tour > e.raidTour[e.camp] + 1 && e.coffre[1 - e.camp] > 0; };
  /** Écus volés par le camp pour ce nombre de coffres repêchés : 2 écus tous les 3 coffres. */
  R.butin = function (e, camp, coffres) { return Math.min(BUTIN, 2 * Math.floor(coffres / 3), Math.floor(e.coffre[1 - camp])); };
  R.apresRaid = function (e, coffres) {
    var pris = R.butin(e, e.camp, coffres);
    e.raidTour[e.camp] = e.tour;
    e.coffre[1 - e.camp] -= pris;
    e.coffre[e.camp] += pris;
    return pris;
  };

  /**
   * Défi de tir : le camp qui tient le moins de régions et n'a pas de quoi payer une armée peut défier l'autre, une fois tous les trois tours.
   * Chacun mise jusqu'à 8 écus, ou tout ce qu'il a s'il est plus pauvre. Le gagnant prend la mise de l'autre.
   */
  R.MISE = MISE;
  R.mises = function (e) { return e.coffre.map(function (c) { return Math.min(MISE, Math.floor(c)); }); };
  R.defiPossible = function (e) {
    var c = e.camp;
    return e.fini === null && e.tour > 1 && R.regions(e, c) < R.regions(e, 1 - c) && e.coffre[c] < PRIX_ARMEE && R.mises(e)[1 - c] > 0 && e.tour >= ((e.defiTour || [])[c] || -9) + 3;
  };
  /** Rend les écus gagnés par le vainqueur. */
  R.apresDefi = function (e, gagnant) {
    var pris = R.mises(e)[1 - gagnant];
    e.defiTour = e.defiTour || [-9, -9];
    e.defiTour[e.camp] = e.tour;
    e.coffre[1 - gagnant] -= pris;
    e.coffre[gagnant] += pris;
    return pris;
  };

  /**
   * Ce que le camp qui joue peut acheter maintenant, le plus simple d'abord : une armée neuve, ou un renfort où il veut.
   * @return {Array} { type: 'armee', region } ou { type: 'renfort', region, id, force }
   */
  R.achats = function (e) {
    var c = e.camp, cap = R.capitale[c], l = [], la, libre;
    if (e.fini !== null || e.coffre[c] < PRIX_ARMEE) return l;
    la = R.armeeEn(e, cap);
    libre = e.prop.map(function (p, i) { return i; }).filter(function (i) { return e.prop[i] === c && !R.armeeEn(e, i); }).sort(function (a, b) { return DISTANCES[a][cap] - DISTANCES[b][cap]; })[0];
    l = e.armees.filter(function (a) { return a.camp === c && a.force < FORCE_MAX; }).sort(function (a, b) {
      return (b === la) - (a === la) || DISTANCES[a.region][R.capitale[1 - c]] - DISTANCES[b.region][R.capitale[1 - c]];
    }).map(function (a) { return { type: 'renfort', region: a.region, id: a.id, force: a.force }; });
    if (libre !== undefined) l.splice(l.length && la && la.force < FORCE_MAX ? 1 : 0, 0, { type: 'armee', region: libre });
    return l.slice(0, 4);
  };
  R.acheter = function (e, achat) {
    var a = R.armee(e, achat.id);
    if (e.coffre[e.camp] < PRIX_ARMEE || achat.type === 'renfort' && (!a || a.force >= FORCE_MAX) || achat.type === 'armee' && R.armeeEn(e, achat.region)) return false;
    e.coffre[e.camp] -= PRIX_ARMEE;
    if (a) a.force++;
    else ajouter(e, e.camp, achat.region, 1);
    return true;
  };

  /**
   * Écus, renforts et surprise. Rend ce qui s'est passé, pour l'annoncer.
   * choisir : un joueur dépense lui-même ses écus (R.achats) ; sinon une armée arrive toute seule dans la capitale.
   */
  R.debutTour = function (e, hasard, choisir) {
    var info = { gain: 0, renfort: false, surprise: null, retours: [] }, cap = R.capitale[e.camp], h = hasard || Math.random;
    if (e.debute) return info;
    e.debute = true;
    R.installer(e);
    if (e.camp === 0) {
      e.surprise = null;
      if (e.tour > 1 && h() < 0.45) {
        var type = ['banquet', 'foire', 'banquet', 'foire', 'brume'][Math.floor(h() * 5)], choix = e.armees.map(function (a) { return a.region; });
        if (type === 'foire') choix = e.prop.map(function (p, i) { return i; }).filter(function (i) { return e.prop[i] >= 0 && DR.REGIONS[i].t === 'pre'; });
        e.surprise = { type: type, region: type === 'brume' ? -1 : choix[Math.floor(h() * choix.length)] };
        info.surprise = e.surprise;
      }
    }
    e.armees.forEach(function (a) { a.joue = false; });
    info.gain = R.revenu(e, e.camp) + (e.surprise && e.surprise.type === 'foire' && e.prop[e.surprise.region] === e.camp ? FOIRE : 0);
    if (e.tour === 1) info.gain = 0;
    e.coffre[e.camp] += info.gain;
    if (!choisir && e.coffre[e.camp] >= PRIX_ARMEE && e.prop[cap] === e.camp) {
      var la = R.armeeEn(e, cap);
      if (!la) ajouter(e, e.camp, cap, 1);
      if (la && la.camp === e.camp && la.force < FORCE_MAX) la.force++;
      if (!la || la.camp === e.camp && la.force <= FORCE_MAX && !la.pleine) {
        e.coffre[e.camp] -= PRIX_ARMEE;
        info.renfort = true;
      }
    }
    e.armees.forEach(function (a) { a.pleine = a.force >= FORCE_MAX; });
    R.captifs(e, e.camp).forEach(function (p) { if (p.retour <= e.tour && liberer(e, p)) info.retours.push(p.chef); });
    return info;
  };
  R.finTour = function (e) {
    e.debute = false;
    e.camp = 1 - e.camp;
    if (e.camp === 0) e.tour++;
    if (e.tour > TOURS_MAX && e.fini === null) {
      var s = [0, 1].map(function (c) { return R.regions(e, c) * 10 + e.armees.reduce(function (t, a) { return t + (a.camp === c ? a.force : 0); }, 0); });
      e.fini = { gagnant: s[0] >= s[1] ? 0 : 1, raison: 'regions' };
    }
  };

  /** Bataille jouée sans l'écran : le plus fort gagne souvent, pas toujours. */
  R.batailleAuto = function (fa, fd, hasard) {
    var h = hasard || Math.random, pa = Math.pow(fa, 1.7), pd = Math.pow(fd, 1.7), gagne = h() < pa / (pa + pd), f = gagne ? fa : fd, contre = gagne ? fd : fa;
    return { gagne: gagne, reste: Math.max(1, Math.round(f - contre * (0.3 + 0.5 * h()))) };
  };

  /** Prochain coup de l'ordinateur, ou null quand il a fini. */
  R.coup = function (e, niveau, hasard) {
    var c = e.camp, rival = R.capitale[1 - c], mienne = R.capitale[c], h = hasard || Math.random, meilleur = null, bruit = [14, 5, 0.5][niveau];
    function danger(region, sauf) {
      return e.armees.reduce(function (m, a) { return a.camp !== c && a !== sauf && DISTANCES[a.region][region] === 1 ? Math.max(m, R.poids(a)) : m; }, 0);
    }
    // En facile, l'ordinateur oublie parfois de jouer
    if (niveau === 0 && h() < 0.22) return null;
    R.pretes(e).forEach(function (a) {
      var garde = a.region === mienne && danger(mienne) > 0, rester = garde ? 26 : 0, sort = null, max = rester;
      R.cibles(e, a).forEach(function (t) {
        var d = R.armeeEn(e, t.region), s = 6 * (DISTANCES[a.region][rival] - DISTANCES[t.region][rival]), lieu = DR.REGIONS[t.region].t;
        if (t.type === 'bataille' || t.type === 'naval') s += 16 + 11 * (R.poids(a) - R.poids(d)) + 6 * R.chefsDe(d).length + (t.region === rival ? 40 : 0) + (DISTANCES[t.region][mienne] <= 1 ? 14 : 0);
        if (t.type === 'donjon') s += t.region === rival ? 200 : 26;
        if (t.type === 'libre' && e.prop[t.region] !== c) s += lieu === 'port' ? 24 : lieu === 'ile' ? 18 : 12;
        if (t.type === 'renfort') s += 5 + (danger(t.region) ? 8 : 0);
        if (t.type !== 'renfort' && danger(t.region, d) > R.poids(a)) s -= 9 + (niveau ? 7 * R.chefsDe(a).length : 0);
        if (DISTANCES[a.region][mienne] > DISTANCES[t.region][mienne] && danger(mienne) && !R.armeeEn(e, mienne)) s += 34;
        s += bruit * (h() - 0.5) * 2;
        if (s > max) {
          max = s;
          sort = t;
        }
      });
      if (sort && (!meilleur || max > meilleur.score)) meilleur = { armee: a, cible: sort, score: max };
    });
    return meilleur;
  };
})(typeof window === 'undefined' ? globalThis : window);
