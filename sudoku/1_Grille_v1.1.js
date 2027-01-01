/**
 * 1_Grille - v1.1 - 01/01/2027
 * Le moteur du sudoku : fabriquer une grille à solution unique, la résoudre comme un humain, en tirer son niveau et l'aide expliquée.
 * Une grille est une liste de 81 chiffres, 0 pour une case vide, ligne par ligne. Les candidats sont des masques : le bit 1 pour le chiffre 1, jusqu'au bit 9.
 * Tout est entier et tiré d'une graine : la même graine donne la même grille sur tous les appareils (grille du jour).
 */
(function (racine) {
  var S = racine.Sudoku = racine.Sudoku || {}, G = S.Grille = {};
  S.versions = S.versions || {};
  S.versions['1_Grille'] = '1.1';
  var TOUT = 1022;
  // Unités : 0 à 8 les lignes, 9 à 17 les colonnes, 18 à 26 les carrés
  var U = [], DE = [], VOIS = [], VOIT = [];
  (function () {
    var i, j, k;
    for (i = 0; i < 27; i++) U.push([]);
    for (k = 0; k < 81; k++) {
      var r = Math.floor(k / 9), c = k % 9, b = Math.floor(r / 3) * 3 + Math.floor(c / 3);
      DE.push([r, 9 + c, 18 + b]);
      U[r].push(k);
      U[9 + c].push(k);
      U[18 + b].push(k);
    }
    for (k = 0; k < 81; k++) {
      var v = {};
      DE[k].forEach(function (u) { U[u].forEach(function (x) { if (x !== k) v[x] = 1; }); });
      VOIS.push(Object.keys(v).map(Number));
      VOIT.push(new Uint8Array(81));
      for (j = 0; j < VOIS[k].length; j++) VOIT[k][VOIS[k][j]] = 1;
    }
  })();
  G.UNITES = U;
  G.DE = DE;
  G.VOISINES = VOIS;
  function nb(m) { for (var n = 0; m; m &= m - 1) n++; return n; }
  function chiffres(m) { for (var l = [], d = 1; d < 10; d++) if (m >> d & 1) l.push(d); return l; }
  G.nb = nb;
  G.chiffres = chiffres;
  /** Hasard à graine. */
  G.hasard = function (graine) {
    var a = graine >>> 0;
    return function (n) {
      a = a + 0x6D2B79F5 >>> 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) % n;
    };
  };
  function melanger(l, h) {
    for (var i = l.length - 1; i > 0; i--) {
      var j = h(i + 1), x = l[i];
      l[i] = l[j];
      l[j] = x;
    }
    return l;
  }
  /** Ce qui reste possible dans chaque case vide, d'après les chiffres posés. */
  G.candidats = function (g) {
    var c = new Uint16Array(81), k, j, m;
    for (k = 0; k < 81; k++) if (!g[k]) {
      m = TOUT;
      for (j = 0; j < 20; j++) m &= ~(1 << g[VOIS[k][j]]);
      c[k] = m & TOUT;
    }
    return c;
  };
  /** Cases qui portent deux fois le même chiffre dans une ligne, une colonne ou un carré. */
  G.conflits = function (g) {
    var l = [], k;
    for (k = 0; k < 81; k++) if (g[k] && VOIS[k].some(function (x) { return g[x] === g[k]; })) l.push(k);
    return l;
  };

  // Recherche exacte : combien de solutions, deux au plus, et la première trouvée
  var L = new Uint16Array(9), K = new Uint16Array(9), Q = new Uint16Array(9), val = new Uint8Array(81), bloc = new Uint8Array(81);
  (function () { for (var k = 0; k < 81; k++) bloc[k] = DE[k][2] - 18; })();
  function chercher(limite, h, garder) {
    var trouvees = 0;
    function aller() {
      var k, m, n, mk = -1, mm = 0, mn = 10;
      for (k = 0; k < 81; k++) if (!val[k]) {
        m = TOUT & ~(L[k / 9 | 0] | K[k % 9] | Q[bloc[k]]);
        n = nb(m);
        if (n < mn) {
          mn = n;
          mk = k;
          mm = m;
          if (n < 2) break;
        }
      }
      if (mk < 0) {
        trouvees++;
        if (garder && trouvees === 1) garder(Array.from(val));
        return trouvees >= limite;
      }
      if (!mn) return false;
      var r = mk / 9 | 0, c = mk % 9, b = bloc[mk], l = chiffres(mm), i, x;
      if (h) melanger(l, h);
      for (i = 0; i < l.length; i++) {
        x = 1 << l[i];
        val[mk] = l[i];
        L[r] |= x;
        K[c] |= x;
        Q[b] |= x;
        if (aller()) return true;
        val[mk] = 0;
        L[r] &= ~x;
        K[c] &= ~x;
        Q[b] &= ~x;
      }
      return false;
    }
    aller();
    return trouvees;
  }
  function charger(g) {
    L.fill(0);
    K.fill(0);
    Q.fill(0);
    for (var k = 0; k < 81; k++) {
      var d = val[k] = g[k], x = 1 << d;
      if (!d) continue;
      if ((L[k / 9 | 0] | K[k % 9] | Q[bloc[k]]) & x) return false;
      L[k / 9 | 0] |= x;
      K[k % 9] |= x;
      Q[bloc[k]] |= x;
    }
    return true;
  }
  /** { nombre: 0, 1 ou 2 (deux ou plus), solution } */
  G.resoudre = function (g) {
    var s = null;
    return { nombre: charger(g) ? chercher(2, null, function (x) { s = x; }) : 0, solution: s };
  };
  function pleine(h) {
    var s = null;
    charger(new Array(81).fill(0));
    chercher(1, h, function (x) { s = x; });
    return s;
  }

  /*
   * Résoudre comme un humain. Chaque technique cherche un coup, de la plus simple à la plus dure :
   * { nom, pose: { k, d } } ou { nom, retire: [[k, masque], …] }, avec de quoi l'expliquer sur la grille :
   * zone : cases à regarder ; cles : cases qui font le raisonnement ; bloque : chiffres déjà posés qui barrent ; n : le ou les chiffres ; texte.
   */
  function nomUnite(u) { return u < 9 ? 'la ligne ' + (u + 1) : u < 18 ? 'la colonne ' + (u - 8) : 'ce carré'; }
  function dans(u) { return u < 9 ? 'sur la ligne ' + (u + 1) : u < 18 ? 'dans la colonne ' + (u - 8) : 'dans ce carré'; }
  function les(l) { return liste(l.map(function (d) { return 'le ' + d; })); }
  function liste(l) { return l.length < 2 ? String(l[0]) : l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1]; }
  function retirer(c, cases, masque) {
    var l = [];
    cases.forEach(function (k) { if (c[k] & masque) l.push([k, c[k] & masque]); });
    return l;
  }
  function places(c, u, d) { return U[u].filter(function (k) { return c[k] >> d & 1; }); }
  function paquets(l, n) {
    var r = [];
    (function aller(i, p) {
      if (p.length === n) {
        r.push(p);
        return;
      }
      for (; i < l.length; i++) aller(i + 1, p.concat([l[i]]));
    })(0, []);
    return r;
  }
  /** Chiffres d posés qui empêchent les autres cases vides de l'unité : le plus petit nombre possible. */
  function barrages(g, u, k, d) {
    var restent = U[u].filter(function (x) { return !g[x] && x !== k && VOIS[x].some(function (y) { return g[y] === d; }); }), l = [];
    while (restent.length) {
      var m = -1, mn = 0;
      for (var y = 0; y < 81; y++) if (g[y] === d) {
        var n = restent.filter(function (x) { return VOIT[y][x]; }).length;
        if (n > mn) {
          mn = n;
          m = y;
        }
      }
      if (m < 0) break;
      l.push(m);
      restent = restent.filter(function (x) { return !VOIT[m][x]; });
    }
    return l;
  }
  // Idées déjà montrées, à ne pas proposer de nouveau : cases remplies et chiffres écartés
  var vues = null;
  function garder(r) {
    if (!vues) return r;
    return r.pose ? vues.cases[r.pose.k] ? null : r : r.retire.some(function (x) { return x[1] & ~vues.notes[x[0]]; }) ? r : null;
  }
  function unique(g, c, us, nom) {
    for (var d = 1; d < 10; d++) for (var i = 0; i < us.length; i++) {
      var p = places(c, us[i], d);
      if (p.length === 1) {
        var k = p[0], b = barrages(g, us[i], k, d);
        var t = garder({ nom: nom, pose: { k: k, d: d }, zone: U[us[i]], cles: [], bloque: b, n: [d], ou: 'Cherche le ' + d + ' ' + dans(us[i]), texte: (b.length ? (b.length > 1 ? 'Les ' + d + ' en bleu barrent' : 'Le ' + d + ' en bleu barre') + ' les cases rayées. ' : '') + 'Il ne reste qu\'une place pour le ' + d + '.' });
        if (t) return t;
      }
    }
    return null;
  }
  var LIGNES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17], CARRES = [18, 19, 20, 21, 22, 23, 24, 25, 26], TOUTES = CARRES.concat(LIGNES);
  function groupes(c, n, nom) {
    for (var i = 0; i < 27; i++) {
      var u = TOUTES[i], vides = U[u].filter(function (k) { return c[k]; });
      if (vides.length <= n) continue;
      var l = paquets(vides.filter(function (k) { return nb(c[k]) <= n; }), n);
      for (var j = 0; j < l.length; j++) {
        var m = l[j].reduce(function (s, k) { return s | c[k]; }, 0);
        if (nb(m) !== n) continue;
        var cibles = vides.filter(function (k) { return l[j].indexOf(k) < 0; });
        // Un groupe aligné dans un carré vide aussi la ligne
        DE[l[j][0]].forEach(function (v) { if (v !== u && l[j].every(function (k) { return DE[k].indexOf(v) >= 0; })) U[v].forEach(function (k) { if (c[k] && l[j].indexOf(k) < 0 && cibles.indexOf(k) < 0) cibles.push(k); }); });
        var r = retirer(c, cibles, m);
        if (r.length && (r = garder({ nom: nom, retire: r, zone: U[u], cles: l[j], bloque: [], n: chiffres(m), ou: 'Regarde les petites notes ' + dans(u), texte: (n === 2 ? 'Ces deux cases' : 'Ces ' + (n === 3 ? 'trois' : 'quatre') + ' cases') + ' prennent ' + les(chiffres(m)) + '. On peut les retirer des cases voisines.' }))) return r;
      }
    }
    return null;
  }
  function caches(c, n, nom) {
    for (var i = 0; i < 27; i++) {
      var u = TOUTES[i], ds = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(function (d) { var p = places(c, u, d).length; return p > 1 && p <= n; }), l = paquets(ds, n);
      for (var j = 0; j < l.length; j++) {
        var cases = U[u].filter(function (k) { return l[j].some(function (d) { return c[k] >> d & 1; }); });
        if (cases.length !== n) continue;
        var m = l[j].reduce(function (s, d) { return s | 1 << d; }, 0), r = retirer(c, cases, TOUT & ~m);
        if (r.length && (r = garder({ nom: nom, retire: r, zone: U[u], cles: cases, bloque: [], n: l[j], ou: 'Cherche ' + les(l[j]) + ' ' + dans(u), texte: 'L' + les(l[j]).slice(1) + ' ne vont que dans ces ' + (n === 2 ? 'deux' : 'trois') + ' cases. Elles n\'ont donc rien d\'autre.' }))) return r;
      }
    }
    return null;
  }
  function poissons(c, n, nom) {
    for (var d = 1; d < 10; d++) for (var sens = 0; sens < 2; sens++) {
      var bases = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (i) { return sens * 9 + i; }).filter(function (u) { var p = places(c, u, d).length; return p > 1 && p <= n; }), l = paquets(bases, n);
      for (var j = 0; j < l.length; j++) {
        var cases = l[j].reduce(function (s, u) { return s.concat(places(c, u, d)); }, []), travers = {};
        cases.forEach(function (k) { travers[DE[k][1 - sens]] = 1; });
        travers = Object.keys(travers).map(Number);
        if (travers.length !== n) continue;
        var r = retirer(c, travers.reduce(function (s, u) { return s.concat(U[u]); }, []).filter(function (k) { return cases.indexOf(k) < 0; }), 1 << d);
        if (r.length && (r = garder({ nom: nom, retire: r, zone: l[j].reduce(function (s, u) { return s.concat(U[u]); }, []), cles: cases, bloque: [], n: [d], ou: 'Suis le ' + d + ' sur ' + (sens ? 'les colonnes ' : 'les lignes ') + liste(l[j].map(function (u) { return u % 9 + 1; })), texte: 'Sur ces ' + (sens ? 'colonnes' : 'lignes') + ', le ' + d + ' tombe toujours dans ' + (sens ? 'les lignes ' : 'les colonnes ') + liste(travers.map(function (u) { return u % 9 + 1; })) + '. On le retire ailleurs ' + (sens ? 'sur ces lignes.' : 'dans ces colonnes.') }))) return r;
      }
    }
    return null;
  }
  function voientTous(c, l, d) {
    var r = [];
    for (var k = 0; k < 81; k++) if (c[k] >> d & 1 && l.indexOf(k) < 0 && l.every(function (x) { return VOIT[k][x]; })) r.push(k);
    return r;
  }
  /** Suite de cases seules après une supposition, jusqu'à une contradiction. Renvoie { suite, faute } ou null. */
  function coince(g, c, k0, d0, limite) {
    var h = Array.from(g), e = Uint16Array.from(c), file = [[k0, d0]], suite = [], i, k, d, u, v, p;
    while (file.length) {
      k = file[0][0];
      d = file.shift()[1];
      if (h[k]) {
        if (h[k] !== d) return { suite: suite, faute: [k], quoi: 'case' };
        continue;
      }
      if (!(e[k] >> d & 1)) return { suite: suite, faute: [k], quoi: 'case' };
      h[k] = d;
      e[k] = 0;
      suite.push([k, d]);
      if (suite.length > limite) return null;
      for (i = 0; i < 20; i++) {
        v = VOIS[k][i];
        if (!(e[v] >> d & 1)) continue;
        e[v] &= ~(1 << d);
        if (!e[v]) return { suite: suite, faute: [v], quoi: 'vide' };
        if (nb(e[v]) === 1) file.push([v, chiffres(e[v])[0]]);
      }
      for (u = 0; u < 27; u++) for (d = 1; d < 10; d++) {
        for (p = -1, v = 0, i = 0; i < 9; i++) {
          if (h[U[u][i]] === d) {
            v = 9;
            break;
          }
          if (e[U[u][i]] >> d & 1) {
            p = U[u][i];
            v++;
          }
        }
        if (!v) return { suite: suite, faute: U[u].filter(function (x) { return !h[x]; }), quoi: 'place', n: d, unite: u };
        if (v === 1 && !file.some(function (f) { return f[0] === p && f[1] === d; })) file.push([p, d]);
      }
    }
    return null;
  }
  var T = [
    { id: 'derniere', nom: 'Dernière case', rang: 1, cout: 4, chercher: function (g, c) {
      for (var i = 0; i < 27; i++) {
        var u = TOUTES[i], v = U[u].filter(function (k) { return !g[k]; });
        var t = v.length === 1 && garder({ pose: { k: v[0], d: chiffres(c[v[0]])[0] }, zone: U[u], cles: [], bloque: [], n: chiffres(c[v[0]]), ou: 'Une seule case est vide ' + dans(u), texte: 'Il ne manque que le ' + chiffres(c[v[0]])[0] + '.' });
        if (t) return t;
      }
      return null;
    } },
    { id: 'carre', nom: 'Une seule place dans le carré', rang: 1, cout: 6, chercher: function (g, c) { return unique(g, c, CARRES); } },
    { id: 'ligne', nom: 'Une seule place sur la ligne', rang: 2, cout: 12, chercher: function (g, c) { return unique(g, c, LIGNES); } },
    { id: 'seul', nom: 'Un seul chiffre possible', rang: 3, cout: 18, chercher: function (g, c) {
      for (var k = 0; k < 81; k++) if (c[k] && nb(c[k]) === 1) {
        var d = chiffres(c[k])[0], vus = {}, b = [];
        // Un témoin par chiffre, pour montrer pourquoi les huit autres sont pris
        VOIS[k].forEach(function (x) { if (g[x] && !vus[g[x]]) { vus[g[x]] = 1; b.push(x); } });
        var t = garder({ pose: { k: k, d: d }, zone: [k], cles: [], bloque: b, n: [d], ou: 'Regarde bien la case entourée', texte: b.length === 8 ? 'Sa ligne, sa colonne et son carré ont déjà les huit autres chiffres. Il ne reste que le ' + d + '.' : 'Tous les autres chiffres sont déjà écartés. Il ne reste que le ' + d + '.' });
        if (t) return t;
      }
      return null;
    } },
    { id: 'aligne', nom: 'Chiffre aligné', rang: 4, cout: 35, chercher: function (g, c) {
      for (var b = 18; b < 27; b++) for (var d = 1; d < 10; d++) {
        var p = places(c, b, d);
        if (p.length < 2 || p.length > 3) continue;
        for (var s = 0; s < 2; s++) {
          var u = DE[p[0]][s];
          if (!p.every(function (k) { return DE[k][s] === u; })) continue;
          var r = retirer(c, U[u].filter(function (k) { return DE[k][2] !== b; }), 1 << d);
          if (r.length && (r = garder({ retire: r, zone: U[b], cles: p, bloque: [], n: [d], ou: 'Où peut aller le ' + d + ' dans ce carré ?', texte: 'Seulement ' + dans(u) + '. Le ' + d + ' ne peut donc pas être ailleurs ' + dans(u) + '.' }))) return r;
        }
      }
      return null;
    } },
    { id: 'reserve', nom: 'Chiffre réservé au carré', rang: 4, cout: 40, chercher: function (g, c) {
      for (var u = 0; u < 18; u++) for (var d = 1; d < 10; d++) {
        var p = places(c, u, d);
        if (p.length < 2 || p.length > 3 || !p.every(function (k) { return DE[k][2] === DE[p[0]][2]; })) continue;
        var r = retirer(c, U[DE[p[0]][2]].filter(function (k) { return p.indexOf(k) < 0; }), 1 << d);
        if (r.length && (r = garder({ retire: r, zone: U[u], cles: p, bloque: [], n: [d], ou: 'Où peut aller le ' + d + ' ' + dans(u) + ' ?', texte: 'Seulement dans un carré. Le ' + d + ' ne peut donc pas être ailleurs dans ce carré.' }))) return r;
      }
      return null;
    } },
    { id: 'paire', nom: 'Paire', rang: 5, cout: 55, chercher: function (g, c) { return groupes(c, 2); } },
    { id: 'paireCachee', nom: 'Paire cachée', rang: 6, cout: 75, chercher: function (g, c) { return caches(c, 2); } },
    { id: 'trio', nom: 'Trio', rang: 6, cout: 90, chercher: function (g, c) { return groupes(c, 3); } },
    { id: 'trioCache', nom: 'Trio caché', rang: 6, cout: 120, chercher: function (g, c) { return caches(c, 3); } },
    { id: 'quatuor', nom: 'Quatuor', rang: 6, cout: 130, chercher: function (g, c) { return groupes(c, 4); } },
    { id: 'rectangle', nom: 'Rectangle', rang: 7, cout: 140, chercher: function (g, c) { return poissons(c, 2); } },
    { id: 'liens', nom: 'Deux liens', rang: 7, cout: 150, chercher: function (g, c) {
      for (var d = 1; d < 10; d++) {
        var l = [];
        for (var u = 0; u < 27; u++) {
          var p = places(c, u, d);
          if (p.length === 2) l.push([u, p[0], p[1]]);
        }
        for (var i = 0; i < l.length; i++) for (var j = i + 1; j < l.length; j++) for (var q = 0; q < 4; q++) {
          var a = l[i][1 + (q & 1)], b = l[i][2 - (q & 1)], e = l[j][1 + (q >> 1)], f = l[j][2 - (q >> 1)];
          if (a === e || a === f || b === e || b === f || !VOIT[b][e]) continue;
          var r = retirer(c, voientTous(c, [a, f], d).filter(function (k) { return k !== b && k !== e; }), 1 << d);
          if (r.length && (r = garder({ retire: r, zone: U[l[i][0]].concat(U[l[j][0]]), cles: [a, b, e, f], bloque: [], n: [d], ou: 'Suis le ' + d + ' ' + dans(l[i][0]) + ', puis ' + dans(l[j][0]), texte: 'Deux places à chaque fois, et elles se touchent. L\'un des deux autres bouts est donc un ' + d + '.' }))) return r;
        }
      }
      return null;
    } },
    { id: 'pivot', nom: 'Pivot', rang: 7, cout: 160, chercher: function (g, c) {
      for (var k = 0; k < 81; k++) if (nb(c[k]) === 2) {
        var ailes = VOIS[k].filter(function (x) { return nb(c[x]) === 2 && nb(c[x] & c[k]) === 1; });
        for (var i = 0; i < ailes.length; i++) for (var j = i + 1; j < ailes.length; j++) {
          var z = c[ailes[i]] & c[ailes[j]];
          if (nb(z) !== 1 || z & c[k] || (c[ailes[i]] | c[ailes[j]] | c[k]) !== (c[k] | z) || (c[ailes[i]] & c[k]) === (c[ailes[j]] & c[k])) continue;
          var d = chiffres(z)[0], r = retirer(c, voientTous(c, [ailes[i], ailes[j]], d).filter(function (x) { return x !== k; }), z);
          if (r.length && (r = garder({ retire: r, zone: [k], cles: [k, ailes[i], ailes[j]], bloque: [], n: [d], ou: 'Pars de la case entourée, avec ' + les(chiffres(c[k])), texte: 'Quel que soit son chiffre, l\'une des deux autres devient un ' + d + '. On le retire des cases qui voient les deux.' }))) return r;
        }
      }
      return null;
    } },
    { id: 'espadon', nom: 'Espadon', rang: 8, cout: 200, chercher: function (g, c) { return poissons(c, 3); } },
    { id: 'pivotTriple', nom: 'Pivot à trois', rang: 8, cout: 190, chercher: function (g, c) {
      for (var k = 0; k < 81; k++) if (nb(c[k]) === 3) {
        var ailes = VOIS[k].filter(function (x) { return nb(c[x]) === 2 && !(c[x] & ~c[k]); });
        for (var i = 0; i < ailes.length; i++) for (var j = i + 1; j < ailes.length; j++) {
          var z = c[ailes[i]] & c[ailes[j]];
          if (nb(z) !== 1 || (c[ailes[i]] | c[ailes[j]]) !== c[k]) continue;
          var d = chiffres(z)[0], r = retirer(c, voientTous(c, [k, ailes[i], ailes[j]], d), z);
          if (r.length && (r = garder({ retire: r, zone: [k], cles: [k, ailes[i], ailes[j]], bloque: [], n: [d], ou: 'Pars de la case entourée, avec ' + les(chiffres(c[k])), texte: 'L\'une de ces trois cases est forcément un ' + d + '. On le retire des cases qui les voient toutes.' }))) return r;
        }
      }
      return null;
    } },
    { id: 'couleurs', nom: 'Deux couleurs', rang: 8, cout: 210, chercher: function (g, c) {
      for (var d = 1; d < 10; d++) {
        var liens = {}, u, p, k, vu = {};
        for (u = 0; u < 27; u++) {
          p = places(c, u, d);
          if (p.length !== 2) continue;
          (liens[p[0]] = liens[p[0]] || []).push(p[1]);
          (liens[p[1]] = liens[p[1]] || []).push(p[0]);
        }
        for (k in liens) {
          if (vu[k]) continue;
          var cotes = [[], []], file = [[+k, 0]];
          vu[k] = 1;
          while (file.length) {
            var f = file.shift();
            cotes[f[1]].push(f[0]);
            liens[f[0]].forEach(function (x) { if (!vu[x]) { vu[x] = 1; file.push([x, 1 - f[1]]); } });
          }
          if (cotes[0].length + cotes[1].length < 4) continue;
          for (var s = 0; s < 2; s++) if (cotes[s].some(function (x) { return cotes[s].some(function (y) { return VOIT[x][y]; }); })) {
            var t = garder({ retire: retirer(c, cotes[s], 1 << d), zone: [], cles: cotes[1 - s], autres: cotes[s], bloque: [], n: [d], ou: 'Suis tous les ' + d + ' reliés deux par deux', texte: 'Deux cases grises se voient : elles ne peuvent pas être toutes des ' + d + '. Aucune case grise n\'en est un.' });
            if (t) return t;
          }
          var r = [];
          for (var x = 0; x < 81; x++) if (c[x] >> d & 1 && cotes[0].indexOf(x) < 0 && cotes[1].indexOf(x) < 0 && cotes.every(function (l) { return l.some(function (y) { return VOIT[x][y]; }); })) r.push(x);
          if (r.length && (r = garder({ retire: retirer(c, r, 1 << d), zone: [], cles: cotes[0], autres: cotes[1], bloque: [], n: [d], ou: 'Suis tous les ' + d + ' reliés deux par deux', texte: 'Les ' + d + ' sont soit sur les cases jaunes, soit sur les grises. Une case qui voit les deux n\'en est pas un.' }))) return r;
        }
      }
      return null;
    } },
    { id: 'essai', nom: 'Essai au crayon gris', rang: 9, cout: 350, chercher: function (g, c) {
      var m = null, l = [];
      for (var k = 0; k < 81; k++) if (c[k]) l.push(k);
      l.sort(function (a, b) { return nb(c[a]) - nb(c[b]) || a - b; });
      for (var i = 0; i < l.length; i++) {
        var ds = chiffres(c[l[i]]);
        if (m && ds.length > 2) break;
        for (var j = 0; j < ds.length; j++) {
          if (!garder({ retire: [[l[i], 1 << ds[j]]] })) continue;
          var r = coince(g, c, l[i], ds[j], m ? m.suite.length - 1 : 40);
          if (r) m = { suite: r.suite, faute: r.faute, quoi: r.quoi, chiffre: r.n, unite: r.unite, k: l[i], d: ds[j] };
        }
      }
      if (!m) return null;
      return { retire: [[m.k, 1 << m.d]], zone: [m.k], cles: [m.k], bloque: [], n: [m.d], suite: m.suite, faute: m.faute, ou: 'Essaie le ' + m.d + ' dans la case entourée, au crayon gris', texte: (m.quoi === 'place' ? 'En suivant, le ' + m.chiffre + ' n\'a plus de place ' + dans(m.unite) : 'En suivant, plus rien ne va dans la case rouge') + '. Ce n\'est donc pas un ' + m.d + '.' };
    } }
  ];
  G.TECHNIQUES = T;
  /**
   * Le coup suivant, le plus simple possible.
   * @param {number[]} g La grille, sans erreur
   * @param {Uint16Array} c Candidats
   * @param {number} [jusque] Rang de technique à ne pas dépasser
   * @param {Object[]} [montrees] Coups à ne pas proposer de nouveau
   */
  G.coup = function (g, c, jusque, montrees) {
    vues = montrees && montrees.length ? { cases: {}, notes: new Uint16Array(81) } : null;
    if (vues) montrees.forEach(function (r) {
      if (r.pose) vues.cases[r.pose.k] = 1;
      else r.retire.forEach(function (x) { vues.notes[x[0]] |= x[1]; });
    });
    for (var i = 0; i < T.length; i++) {
      if (jusque && T[i].rang > jusque) return null;
      var r = T[i].chercher(g, c);
      if (r) {
        r.id = T[i].id;
        r.nom = T[i].nom;
        r.rang = T[i].rang;
        r.cout = T[i].cout;
        return r;
      }
    }
    return null;
  };
  /** Joue un coup sur la grille et ses candidats. */
  G.appliquer = function (g, c, r) {
    if (r.pose) {
      g[r.pose.k] = r.pose.d;
      c[r.pose.k] = 0;
      VOIS[r.pose.k].forEach(function (x) { c[x] &= ~(1 << r.pose.d); });
    } else r.retire.forEach(function (x) { c[x[0]] &= ~x[1]; });
  };
  /** Résout comme un humain : { fini, rang: technique la plus dure, points, compte: { id: fois }, donnes }. */
  G.analyser = function (grille, jusque) {
    var g = Array.from(grille), c = G.candidats(g), o = { fini: false, rang: 0, points: 0, compte: {}, donnes: g.filter(Boolean).length }, vides = 81 - o.donnes, r, tours = 0;
    while (vides && tours++ < 600) {
      r = G.coup(g, c, jusque);
      if (!r) return o;
      G.appliquer(g, c, r);
      if (r.pose) vides--;
      o.rang = Math.max(o.rang, r.rang);
      o.points += r.cout;
      o.compte[r.id] = (o.compte[r.id] || 0) + 1;
    }
    o.fini = !vides;
    return o;
  };

  /** Les dix niveaux. rang : technique la plus dure, exactement ; donnes : chiffres de départ, au moins et au plus. */
  G.NIVEAUX = [
    { nom: 'Tout doux', detail: 'Beaucoup de chiffres, tout se voit', rang: [1, 1], donnes: [42, 46] },
    { nom: 'Facile', detail: 'On regarde les carrés', rang: [1, 2], donnes: [36, 39] },
    { nom: 'Tranquille', detail: 'Les lignes aident aussi', rang: [2, 3], donnes: [32, 35] },
    { nom: 'Moyen', detail: 'Moins de chiffres, il faut chercher', rang: [3, 3], donnes: [24, 30] },
    { nom: 'Corsé', detail: 'Les petites notes deviennent utiles', rang: [4, 4], donnes: [22, 32] },
    { nom: 'Costaud', detail: 'Des paires à repérer', rang: [5, 5], donnes: [22, 32] },
    { nom: 'Difficile', detail: 'Des paires cachées et des trios', rang: [6, 6], donnes: [22, 32] },
    { nom: 'Très dur', detail: 'Il faut suivre un chiffre partout', rang: [7, 7], donnes: [22, 32] },
    { nom: 'Expert', detail: 'Des enchaînements rares', rang: [8, 8], donnes: [22, 32] },
    { nom: 'Diabolique', detail: 'Le crayon gris est obligatoire', rang: [9, 9], donnes: [22, 32] }
  ];
  /** Niveau de 1 à 10 d'une grille déjà analysée, ou 0 si personne ne peut la finir sans deviner. */
  G.niveauDe = function (a) {
    if (!a.fini) return 0;
    if (a.rang > 3) return a.rang + 1;
    return a.donnes >= 40 && a.rang === 1 ? 1 : a.donnes >= 36 && a.rang < 3 ? 2 : a.donnes >= 31 ? 3 : 4;
  };
  /** Retire des chiffres deux par deux, en face à face, tant que la solution reste unique et qu'il en reste assez. */
  function creuser(s, h, mini) {
    var g = s.slice(), n = 81, l = melanger(Array.from({ length: 41 }, function (_, i) { return i; }), h);
    for (var i = 0; i < l.length && n > mini; i++) {
      var a = l[i], b = 80 - a, x = g[a], y = g[b];
      g[a] = g[b] = 0;
      charger(g);
      if (chercher(2) !== 1) {
        g[a] = x;
        g[b] = y;
      } else n -= a === b ? 1 : 2;
    }
    return g;
  }
  /**
   * Fabrique une grille de ce niveau, toujours à solution unique.
   * @param {number} niveau 1 à 10
   * @param {number} graine
   * @param {number} [limite] Essais au plus
   * @return {{depart: number[], solution: number[], niveau: number, points: number, essais: number}|null}
   */
  G.fabriquer = function (niveau, graine, limite) {
    var N = G.NIVEAUX[niveau - 1], h = G.hasard(graine), i, s, g, a, mini;
    for (i = 1; i <= (limite || 4000); i++) {
      s = pleine(h);
      mini = N.donnes[0] + h(N.donnes[1] - N.donnes[0] + 1);
      if (niveau > 4) mini = 22;
      g = creuser(s, h, mini);
      a = G.analyser(g, N.rang[1]);
      if (a.fini && a.rang >= N.rang[0] && a.donnes <= N.donnes[1] && a.donnes >= N.donnes[0]) return { depart: g, solution: s, niveau: niveau, points: a.points, essais: i };
    }
    return null;
  };
  /** Grille du jour : la même pour tout le monde. Plus douce en semaine, plus corsée le dimanche. */
  G.JOURS = [6, 2, 3, 4, 5, 3, 5];
  G.duJour = function (date) {
    var n = date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
    return G.fabriquer(G.JOURS[date.getDay()], n * 7 + 1);
  };
  /** Une grille de départ en texte court, pour un lien : chaque case vide est un point. */
  G.coder = function (g) { return g.join('').replace(/0/g, '.'); };
  G.decoder = function (t) {
    t = String(t || '').replace(/[.\-_*]/g, '0').replace(/[^0-9]/g, '');
    return t.length === 81 ? t.split('').map(Number) : null;
  };
  /** « ligne 3, colonne 5 » */
  G.ou = function (k) { return 'ligne ' + (Math.floor(k / 9) + 1) + ', colonne ' + (k % 9 + 1); };
  G.nomUnite = nomUnite;
})(typeof self !== 'undefined' ? self : globalThis);
