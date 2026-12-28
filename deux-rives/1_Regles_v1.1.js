/**
 * 1_Regles - v1.1 - 28/12/2026
 * Règles de la conquête : régions, tours, écus, surprises et adversaire. Aucun affichage ici.
 */
(function (monde) {
  var DR = monde.DR = monde.DR || {};
  DR.VERSION = '1.1';
  DR.versions = { '1_Regles': '1.1' };

  var PRIX_ARMEE = 8, FORCE_MAX = 3, TOURS_MAX = 25, ILE = 14;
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

  var R = DR.Regles = { PRIX_ARMEE: PRIX_ARMEE, TOURS_MAX: TOURS_MAX, ILE: ILE, FORCE_MAX: FORCE_MAX, capitale: [0, 7] };

  /**
   * Prépare une partie.
   * @param {Object} o joueurs (1 ou 2), niveau (0 à 2), batailles et raids (true : on les joue)
   */
  R.nouvelle = function (o) {
    var e = { joueurs: o.joueurs, niveau: o.niveau, batailles: o.batailles, raids: o.raids, tour: 1, camp: 0, coffre: [3, 5], armees: [], suite: 1, surprise: null, fini: null, gagnees: [0, 0], serie: 0, raidTour: [0, 0], debute: false };
    e.prop = DR.REGIONS.map(function (r, i) { return i === ILE || r.t === 'port' ? -1 : i < 7 ? 0 : 1; });
    ajouter(e, 0, 0, 2);
    ajouter(e, 0, 3, 1);
    ajouter(e, 1, 7, 2);
    ajouter(e, 1, 10, 1);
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
    return e.prop.reduce(function (s, p, i) { return p !== camp ? s : s + (DR.REGIONS[i].t === 'port' ? 2 : i === R.capitale[camp] ? 2 : 0.5); }, 0);
  };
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
      ami.joue = true;
      e.armees.splice(e.armees.indexOf(a), 1);
    } else a.region = region;
    e.prop[region] = a.camp;
    verifier(e);
  };
  /** Suite d'une bataille : forces restantes données par le combat. */
  R.apresBataille = function (e, a, region, gagne, reste) {
    var d = R.armeeEn(e, region);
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
  R.apresRaid = function (e, coffres) {
    var pris = Math.min(5, Math.floor(coffres / 3), Math.floor(e.coffre[1 - e.camp]));
    e.raidTour[e.camp] = e.tour;
    e.coffre[1 - e.camp] -= pris;
    e.coffre[e.camp] += pris;
    return pris;
  };

  /** Écus, renforts et surprise. Rend ce qui s'est passé, pour l'annoncer. */
  R.debutTour = function (e, hasard) {
    var info = { gain: 0, renfort: false, surprise: null }, cap = R.capitale[e.camp], h = hasard || Math.random;
    if (e.debute) return info;
    e.debute = true;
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
    info.gain = R.revenu(e, e.camp) + (e.surprise && e.surprise.type === 'foire' && e.prop[e.surprise.region] === e.camp ? 3 : 0);
    if (e.tour === 1) info.gain = 0;
    e.coffre[e.camp] += info.gain;
    if (e.coffre[e.camp] >= PRIX_ARMEE && e.prop[cap] === e.camp) {
      var la = R.armeeEn(e, cap);
      if (!la) ajouter(e, e.camp, cap, 1);
      if (la && la.camp === e.camp && la.force < FORCE_MAX) la.force++;
      if (!la || la.camp === e.camp && la.force <= FORCE_MAX && !la.pleine) {
        e.coffre[e.camp] -= PRIX_ARMEE;
        info.renfort = true;
      }
    }
    e.armees.forEach(function (a) { a.pleine = a.force >= FORCE_MAX; });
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
      return e.armees.reduce(function (m, a) { return a.camp !== c && a !== sauf && DISTANCES[a.region][region] === 1 ? Math.max(m, a.force) : m; }, 0);
    }
    // En facile, l'ordinateur oublie parfois de jouer
    if (niveau === 0 && h() < 0.22) return null;
    R.pretes(e).forEach(function (a) {
      var garde = a.region === mienne && danger(mienne) > 0, rester = garde ? 26 : 0, sort = null, max = rester;
      R.cibles(e, a).forEach(function (t) {
        var d = R.armeeEn(e, t.region), s = 6 * (DISTANCES[a.region][rival] - DISTANCES[t.region][rival]), lieu = DR.REGIONS[t.region].t;
        if (t.type === 'bataille' || t.type === 'naval') s += 16 + 11 * (a.force - d.force) + (t.region === rival ? 40 : 0) + (DISTANCES[t.region][mienne] <= 1 ? 14 : 0);
        if (t.type === 'donjon') s += t.region === rival ? 200 : 26;
        if (t.type === 'libre' && e.prop[t.region] !== c) s += lieu === 'port' ? 24 : lieu === 'ile' ? 18 : 12;
        if (t.type === 'renfort') s += 5 + (danger(t.region) ? 8 : 0);
        if (t.type !== 'renfort' && danger(t.region, d) > a.force) s -= 9;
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
