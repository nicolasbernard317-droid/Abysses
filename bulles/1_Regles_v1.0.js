/**
 * 1_Regles - v1.0 - 01/01/2027
 * Le tableau de bulles, le tir, ce qui éclate et ce qui tombe, les niveaux à l'infini, et le joueur automatique.
 * Aucun affichage : le même fichier sert au jeu et aux mesures.
 * Unité : une bulle mesure 1. Le tableau fait 8 bulles de large, les rangées sont décalées une fois sur deux.
 * Une bulle : { c: couleur 0 à 4, p: cache une perle, t: '', 'rocher', 'oursin' ou 'meduse', b: dans la brume, g: dans la glace }. Jamais modifiée, toujours remplacée.
 */
(function () {
  var W = typeof window === 'undefined' ? globalThis : window, B = W.Bulles = W.Bulles || {}, R = B.Regles = {}, H = Math.sqrt(3) / 2;
  B.versions = B.versions || {};
  B.versions['1_Regles'] = '1.0';
  R.H = H;
  R.LARGE = 8;
  // Rangées montrées au plus, et distance entre le haut de l'écran et le coquillage
  R.VISIBLES = 9;
  R.TIREUR = 10.9;
  R.ANGLE = 1.36;
  // Distance de contact : un peu moins d'une bulle, pour se glisser dans les passages
  var CONTACT = 0.86;

  /** Hasard qu'on peut refaire à l'identique. */
  R.hasard = function (graine) {
    var a = graine >>> 0;
    return function () {
      a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  };

  /** Un tableau : { l: rangées de 8 cases, d: 0 ou 1, décalage de la première rangée } */
  R.creuse = function (p, r) { return (r + p.d) % 2; };
  R.x = function (p, r, k) { return 0.5 + k + R.creuse(p, r) / 2; };
  R.y = function (r) { return 0.5 + r * H; };
  R.lire = function (p, r, k) { return p.l[r] ? p.l[r][k] || null : null; };
  function permise(p, r, k) { return r >= 0 && k >= 0 && k < 8 - R.creuse(p, r); }
  R.voisins = function (p, r, k) {
    var e = R.creuse(p, r) ? 0 : -1;
    return [[r, k - 1], [r, k + 1], [r - 1, k + e], [r - 1, k + e + 1], [r + 1, k + e], [r + 1, k + e + 1]].filter(function (v) { return permise(p, v[0], v[1]); });
  };
  R.copier = function (p) { return { l: p.l.map(function (r) { return r.slice(); }), d: p.d }; };
  function mettre(p, r, k, b) {
    while (p.l.length <= r) p.l.push([null, null, null, null, null, null, null, null]);
    p.l[r][k] = b;
  }
  function tasser(p) { while (p.l.length && !p.l[p.l.length - 1].some(Boolean)) p.l.pop(); }
  R.chaque = function (p, f) { p.l.forEach(function (l, r) { l.forEach(function (b, k) { if (b) f(b, r, k); }); }); };
  R.nombre = function (p) { var n = 0; R.chaque(p, function () { n++; }); return n; };
  R.perles = function (p) { var n = 0; R.chaque(p, function (b) { if (b.p) n++; }); return n; };
  /** Rangées cachées au-dessus de l'écran. */
  R.cachees = function (p, montrees) { return Math.max(0, p.l.length - (montrees || R.VISIBLES)); };

  /**
   * Le chemin d'une bulle, rebonds compris.
   * @param {number} angle 0 : tout droit ; négatif : à gauche
   * @param {number} [depart] Hauteur du coquillage, selon l'écran
   * @return {Object} { points: [[x, y], …], case: [r, k], longueur }
   */
  R.trajet = function (p, angle, depart) {
    var x = 4, y = depart || R.cachees(p) * H + R.TIREUR, dx = Math.sin(angle), dy = -Math.cos(angle), points = [[x, y]], longueur = 0, tours = 0, t, m, hit;
    while (tours++ < 30) {
      t = dx > 1e-9 ? (7.5 - x) / dx : dx < -1e-9 ? (0.5 - x) / dx : Infinity;
      hit = (0.5 - y) / dy;
      m = Math.min(t, hit);
      var touche = hit <= t;
      for (var r = 0; r < p.l.length; r++) {
        var cy = R.y(r) - y, l = p.l[r];
        for (var k = 0; k < 8; k++) {
          if (!l[k]) continue;
          var cx = R.x(p, r, k) - x, proj = cx * dx + cy * dy;
          if (proj <= 0) continue;
          var ecart = cx * cx + cy * cy - proj * proj;
          if (ecart >= CONTACT * CONTACT) continue;
          var d = proj - Math.sqrt(CONTACT * CONTACT - ecart);
          if (d < m) {
            m = Math.max(0, d);
            touche = true;
          }
        }
      }
      x += dx * m;
      y += dy * m;
      longueur += m;
      points.push([x, y]);
      if (touche) break;
      dx = -dx;
    }
    return { points: points, case: placer(p, x, y), longueur: longueur };
  };
  /** La case libre la plus proche, accrochée à quelque chose. */
  function placer(p, x, y) {
    var r0 = Math.round((y - 0.5) / H), m = null, note = Infinity;
    for (var r = Math.max(0, r0 - 1); r <= r0 + 1; r++) for (var k = 0; k < 8 - R.creuse(p, r); k++) {
      if (R.lire(p, r, k)) continue;
      if (r && !R.voisins(p, r, k).some(function (v) { return R.lire(p, v[0], v[1]); })) continue;
      var a = R.x(p, r, k) - x, b = R.y(r) - y, d = a * a + b * b;
      if (d < note) {
        note = d;
        m = [r, k];
      }
    }
    return m;
  }

  function cle(r, k) { return r * 8 + k; }
  function groupe(p, r, k) {
    var c = R.lire(p, r, k).c, vus = {}, l = [], file = [[r, k]];
    vus[cle(r, k)] = 1;
    while (file.length) {
      var a = file.pop();
      l.push(a);
      R.voisins(p, a[0], a[1]).forEach(function (v) {
        var b = R.lire(p, v[0], v[1]);
        if (!b || b.b || b.t === 'rocher' || b.t === 'oursin' || b.c !== c || vus[cle(v[0], v[1])]) return;
        vus[cle(v[0], v[1])] = 1;
        file.push(v);
      });
    }
    return l;
  }
  /**
   * Pose la bulle tirée et fait tout ce qui suit.
   * @param {Object} p Tableau, modifié
   * @param {number[]} ou La case
   * @param {Object} bulle { c } ou { magique: true }
   * @param {number} couleurs Nombre de couleurs du niveau, pour les méduses
   * @return {Object} { eclate: [{ r, k, b, rang }], tombe: [{ r, k, b }], booms: [[r, k]], glaces: [[r, k]], brumes: [[r, k]], perles }
   */
  R.poser = function (p, ou, bulle, couleurs) {
    var o = { eclate: [], tombe: [], booms: [], glaces: [], brumes: [], perles: 0 }, partis = {}, file = [], autour;
    mettre(p, ou[0], ou[1], { c: bulle.magique ? 9 : bulle.c });
    autour = R.voisins(p, ou[0], ou[1]).filter(function (v) { return R.lire(p, v[0], v[1]); });
    function partir(v, rang) {
      var b = R.lire(p, v[0], v[1]);
      if (!b || partis[cle(v[0], v[1])]) return;
      partis[cle(v[0], v[1])] = 1;
      // La glace protège une fois
      if (b.g) {
        mettre(p, v[0], v[1], Object.assign({}, b, { g: false }));
        o.glaces.push(v);
        return;
      }
      file.push([v, rang]);
    }
    if (bulle.magique) {
      autour.forEach(function (v) {
        var b = R.lire(p, v[0], v[1]);
        if (b.t === 'rocher' || b.t === 'oursin' || b.b) partir(v, 1);
        else groupe(p, v[0], v[1]).forEach(function (g) { partir(g, 1); });
      });
      partir(ou, 0);
    } else {
      var g = groupe(p, ou[0], ou[1]);
      if (g.length > 2) g.forEach(function (v) { partir(v, Math.abs(v[0] - ou[0]) + Math.abs(v[1] - ou[1])); });
      autour.forEach(function (v) { if (R.lire(p, v[0], v[1]).t === 'oursin') partir(v, 1); });
    }
    // La brume se lève autour de la bulle posée et de tout ce qui éclate
    function lever(v) {
      var b = R.lire(p, v[0], v[1]);
      if (!b || !b.b || partis[cle(v[0], v[1])]) return;
      mettre(p, v[0], v[1], Object.assign({}, b, { b: false }));
      o.brumes.push(v);
    }
    autour.forEach(lever);
    for (var i = 0; i < file.length; i++) {
      var v = file[i][0], rang = file[i][1], b = R.lire(p, v[0], v[1]);
      o.eclate.push({ r: v[0], k: v[1], b: b, rang: rang });
      if (b.p) o.perles++;
      R.voisins(p, v[0], v[1]).forEach(function (w) {
        var q = R.lire(p, w[0], w[1]);
        if (!q) return;
        if (b.t === 'oursin' || q.t === 'oursin') partir(w, rang + 1);
        else lever(w);
      });
      if (b.t === 'oursin') o.booms.push(v);
    }
    file.forEach(function (f) { mettre(p, f[0][0], f[0][1], null); });
    R.detacher(p).forEach(function (t) {
      o.tombe.push(t);
      if (t.b.p) o.perles++;
    });
    R.chaque(p, function (b, r, k) { if (b.t === 'meduse' && !b.b) p.l[r][k] = Object.assign({}, b, { c: (b.c + 1) % couleurs }); });
    return o;
  };
  /** Retire tout ce qui ne tient plus au plafond. */
  R.detacher = function (p) {
    var tient = {}, file = [], l = [];
    (p.l[0] || []).forEach(function (b, k) { if (b) { tient[k] = 1; file.push([0, k]); } });
    while (file.length) {
      var a = file.pop();
      R.voisins(p, a[0], a[1]).forEach(function (v) {
        if (!R.lire(p, v[0], v[1]) || tient[cle(v[0], v[1])]) return;
        tient[cle(v[0], v[1])] = 1;
        file.push(v);
      });
    }
    R.chaque(p, function (b, r, k) { if (!tient[cle(r, k)]) l.push({ r: r, k: k, b: b }); });
    l.forEach(function (t) { p.l[t.r][t.k] = null; });
    tasser(p);
    return l;
  };

  /**
   * La couleur à tirer : toujours une couleur encore là, et le plus souvent une qui peut servir tout de suite.
   * @param {number} aide 0 à 1 : part des tirages choisis parmi les couleurs utiles
   */
  R.couleur = function (p, h, aide, sauf) {
    var la = {}, utiles = {}, l, c;
    R.chaque(p, function (b, r, k) {
      if (b.t === 'rocher' || b.t === 'oursin') return;
      la[b.c] = (la[b.c] || 0) + 1;
      if (b.b || r < p.l.length - 5 || utiles[b.c] || b.t === 'meduse') return;
      if (groupe(p, r, k).length > 1 && groupe(p, r, k).some(function (g) { return R.voisins(p, g[0], g[1]).some(function (v) { return !R.lire(p, v[0], v[1]) && v[0] >= g[0]; }); })) utiles[b.c] = 1;
    });
    l = Object.keys(la).map(Number);
    if (!l.length) return Math.floor(h() * 3);
    if (h() < aide) {
      c = Object.keys(utiles).map(Number).filter(function (x) { return x !== sauf; });
      if (c.length) l = c;
    }
    return l[Math.floor(h() * l.length)];
  };

  // Les niveaux. Dix par plage : le premier repose, le dernier est un grand moment
  // u : de -1 à gauche à 1 à droite ; v : de 0 en haut à 1 en bas
  var FORMES = {
    mur: function () { return true; },
    triangle: function (u, v) { return Math.abs(u) < 1.15 - v * 0.95; },
    sablier: function (u, v) { return Math.abs(u) < 0.35 + Math.abs(v - 0.55) * 1.7; },
    arche: function (u, v) { return v < 0.34 || Math.abs(u) > 0.42; },
    colonnes: function (u, v) { return v < 0.2 || Math.abs(Math.abs(u) - 0.55) < 0.27 || v > 0.8 && Math.abs(u) < 0.8; },
    coeur: function (u, v) { return v < 0.45 ? Math.abs(Math.abs(u) - 0.5) < 0.52 : Math.abs(u) < 1.9 * (1.05 - v); },
    vagues: function (u, v) { return v < 0.72 + 0.28 * Math.sin(u * 7); },
    anneau: function (u, v) { var d = Math.hypot(u, (v - 0.55) * 1.9); return v < 0.14 || d < 0.98 && d > 0.42; },
    escalier: function (u, v) { return v < 0.5 + 0.5 * (u + 1) / 2 + 0.1; },
    grappes: function (u, v) { return v < 0.2 || Math.abs(Math.sin((u + 1) * 4.72)) > 0.45 - v * 0.1; },
    etages: function (u, v) { return v < 0.16 || Math.floor(v * 6) % 2 === 0 || Math.abs(u) < 0.3; },
    losange: function (u, v) { return Math.abs(u) < 0.25 + 1.5 * Math.min(v + 0.1, 1.05 - v); }
  };
  var SIMPLES = ['mur', 'triangle', 'vagues', 'escalier', 'losange'], TOUTES = Object.keys(FORMES);
  /** Ce qui arrive de nouveau, et à quel niveau. */
  R.NOUVEAUTES = { 1: 'viser', 2: 'rebond', 3: 'echanger', 4: 'ciel', 6: 'oursin', 11: 'rocher', 21: 'brume', 31: 'glace', 41: 'meduse' };
  function dosage(n, depuis, h) {
    if (n < depuis) return 0;
    if (n === depuis) return 4;
    return h() < 0.42 ? 2 + Math.floor(h() * (n > 60 ? 6 : 4)) : 0;
  }
  function choisir(l, h) { return l[Math.floor(h() * l.length)]; }
  function dessiner(n, essai) {
    var h = R.hasard(n * 7919 + essai * 104729 + 17), rang = (n - 1) % 10 + 1, grand = rang === 10, repos = rang === 1, c, rangs, f, ciel = rang === 4 || rang === 8, p = { l: [], d: 0 }, cases = [], motif, r, k, x;
    c = n < 4 ? 3 : n < 12 ? 4 : repos || rang === 6 ? 4 : 5;
    rangs = n < 3 ? 4 : n < 6 ? 5 : n < 11 ? 6 : Math.min(8 + Math.floor((n - 11) / 14), 13) + Math.floor(h() * 2);
    if (repos && n > 10) rangs -= 2;
    if (ciel) rangs = Math.min(rangs, n < 11 ? 5 : 8);
    if (grand) rangs += 3;
    f = n < 3 ? 'mur' : choisir(n < 9 ? SIMPLES : TOUTES, h);
    motif = Math.floor(h() * 5);
    var germes = [], miroir = h() < 0.55, pas = 1 + Math.floor(h() * 2), dec = Math.floor(h() * c);
    for (k = 0; k < 7 + rangs; k++) germes.push([h() * 8, h() * rangs, Math.floor(h() * c)]);
    for (r = 0; r < rangs; r++) for (k = 0; k < 8 - r % 2; k++) {
      x = k + (r % 2) / 2;
      if (!FORMES[f]((x - 3.5) / 3.5, rangs > 1 ? r / (rangs - 1) : 0)) continue;
      var mx = miroir ? Math.min(x, 7 - x) : x, q;
      if (motif === 0 || n < 3) q = germes.reduce(function (m, g) { var d = Math.hypot(g[0] - mx, g[1] - r); return d < m[0] ? [d, g[2]] : m; }, [99, 0])[1];
      else if (motif === 1) q = Math.floor((mx + r * 0.5) / (1 + pas * 0.5)) + dec;
      else if (motif === 2) q = Math.floor(r / pas) + (h() < 0.2 ? 1 : 0) + dec;
      else if (motif === 3) q = Math.floor(Math.hypot(x - 3.5, r - rangs / 2) / 1.25) + dec;
      else q = Math.floor(mx / 2) + Math.floor(r / 2) * 2 + dec;
      if (h() < (n < 4 ? 0.05 : 0.15)) q = Math.floor(h() * c);
      mettre(p, r, k, { c: (q % c + c) % c });
    }
    R.detacher(p);
    R.chaque(p, function (b, r2, k2) { cases.push([r2, k2]); });
    function semer(nombre, o, filtre) {
      var l = cases.filter(function (v) { var b = R.lire(p, v[0], v[1]); return !b.t && !b.p && !b.b && !b.g && (!filtre || filtre(v)); });
      for (var i = 0; i < nombre && l.length; i++) {
        var v = l.splice(Math.floor(h() * l.length), 1)[0];
        p.l[v[0]][v[1]] = Object.assign({}, R.lire(p, v[0], v[1]), o);
      }
    }
    // Ni rocher ni oursin tout en haut : un rocher au plafond ne tomberait jamais
    function bas(v) { return v[0] > 0; }
    var nouveau = R.NOUVEAUTES[n];
    semer(nouveau === 'oursin' ? 3 : n > 6 ? (h() < 0.45 ? 1 + Math.floor(h() * 2) : 0) : 0, { t: 'oursin' }, function (v) { return v[0] > 0 && v[0] < rangs - 1; });
    semer(ciel ? Math.min(3, dosage(n, 11, h)) : dosage(n, 11, h), { t: 'rocher' }, bas);
    semer(dosage(n, 21, h), { b: true });
    semer(dosage(n, 31, h), { g: true }, bas);
    semer(Math.min(4, dosage(n, 41, h)), { t: 'meduse' }, bas);
    // Les perles se méritent : la moitié tout en haut, le reste plus bas
    if (!ciel) {
      x = n < 3 ? 4 : Math.min(5 + Math.floor(n / 10), 10) + (grand ? 4 : 0) - (repos ? 1 : 0);
      semer(Math.ceil(x * (n < 6 ? 0.35 : 0.55)), { p: true }, function (v) { return v[0] < 2; });
      semer(Math.floor(x * (n < 6 ? 0.65 : 0.45)), { p: true }, function (v) { return v[0] > 1 && v[0] < rangs * 0.75; });
    }
    return { n: n, tableau: p, couleurs: c, but: ciel ? 'ciel' : 'perles', perles: R.perles(p), forme: f, grand: grand };
  }
  /** Le niveau n, toujours le même. bulles : ce qu'un joueur moyen utilise, pour régler le nombre de bulles et les étoiles. */
  var faits = {}, TABLE = '105u06m07409k0ak0cv0b00c60b80d10b80dc0f80dg0ge0dc0f50fh0gi0k60a40f80g50f50g30f10e10g90f00m40c10h30e60hq0ic0f00f10f90fe0n30b00h40f40g70f00f90g00j10h70p30ce0j00g90g40g90hh0j10h20k40s60d50j70i10ic0if0h30h00i80jc0pl0dk0h10j80j10l60i20iy0l00kc0q00e10lg0jd0l00l40m00m50kd0k50r10e90kk0j40k20ka0i50ic0k00m20st0g20kn0kc0i30m30i20kd0j60i80t20ea0j00m40lk0i10i40i10i40jh0q70f50k00my0id0k10jg0md0in0l90qj0g60kd0m30j00k80k60jb0i20kg0rd0g40li0i40j10k60i30k10l30j60rn0f50kn0if0l30i50i00j40i20ib0u00e90i00ki0i30il0i40j30if0m10ta0f80ke0ld0k00l70jb0kg0lc0jf0ua0f30i40j00m10j00ib0ib0k60m60t40fa0ii0i40k00k60jl0m60jf0m20w50e50mc0j00j80k60k00io0i00i50w20e10m30ih0k40m30ip0k90l30j20s20gb0i00ki0k00i40ia0jg0i00i00q60e10lu0m20jn0j90m70md0l90ko0s00ed0kn0ky0i70jn0j00i50jg0i00s00gb0i70ii0i50k80i80mc0o20mt0qa0f80k70j20k00ja0k30k60k50id0sb0g50k00k10jl0ia0l60if0i50k60rh0f20m60i40mh0j80l10k00j00ia0r40e60ki0kf0k50i00j60ms0m50ip0q';
  /** Nombre de tirs voulu : court au début et aux niveaux de repos, long aux grands moments. */
  function voulu(n) {
    var rang = (n - 1) % 10 + 1, base = n < 4 ? 4 + n : n < 11 ? 8 + n * 0.5 : Math.min(13 + n / 12, 20);
    return rang === 1 && n > 1 ? base * 0.75 : rang === 10 ? base * 1.45 : base;
  }
  function peser(v, n) {
    for (var l = [], i = 0, r; i < 5; i++) {
      r = R.partie(v, 1, 1000 * n + i, 70);
      l.push(r.gagne ? r.tirs : 70);
    }
    l.sort(function (a, b) { return a - b; });
    v.bulles = l[2];
    // Loin de la longueur voulue, ou trop de chance : moins bon
    return Math.abs(Math.log(v.bulles / voulu(n))) + Math.max(0, l[3] / l[1] - 1.5) * 0.5;
  }
  /** Le meilleur tableau parmi plusieurs essais. */
  R.chercherNiveau = function (n, essais) {
    var m = null, note = Infinity, e, v, x;
    for (e = 0; e < essais && note > 0.12; e++) {
      v = dessiner(n, e);
      if (R.nombre(v.tableau) < 14 || v.but === 'perles' && v.perles < 3) continue;
      x = peser(v, n);
      if (x < note) {
        note = x;
        m = v;
        m.essai = e;
      }
    }
    return m;
  };
  R.niveau = function (n) {
    if (faits[n]) return faits[n];
    var t = TABLE.slice(n * 3 - 3, n * 3), v;
    if (t) {
      v = dessiner(n, parseInt(t[0], 36));
      v.essai = parseInt(t[0], 36);
      v.bulles = parseInt(t.slice(1), 36);
    } else v = R.chercherNiveau(n, 14);
    faits[n] = v;
    return v;
  };
  R.DIFFICULTES = [
    { nom: 'Tranquille', detail: 'Autant de bulles que tu veux', aide: 0.75 },
    { nom: 'Normale', detail: 'Un nombre de bulles, et un coup de main si ça coince', aide: 0.55, fois: 1.35, plus: 5 },
    { nom: 'Corsée', detail: 'Peu de bulles, et une visée plus courte', aide: 0.35, fois: 1, plus: 2 }
  ];
  R.reserve = function (v, d) { return d ? Math.round(v.bulles * R.DIFFICULTES[d].fois) + R.DIFFICULTES[d].plus : 0; };
  /** Étoiles : 3 pour une belle partie, 1 dès qu'on a fini. */
  R.etoiles = function (v, tirs) { return tirs <= Math.round(v.bulles * 0.9) + 1 ? 3 : tirs <= Math.round(v.bulles * 1.25) + 2 ? 2 : 1; };

  /**
   * Joueur automatique. force 0 : débutant, sans rebond et la main qui tremble ; 1 : moyen ; 2 : expert.
   * @return {Object} { angle, echange, note, case }
   */
  R.choisir = function (p, mains, couleurs, force, h, depart) {
    var l = [], fin = force === 2 ? 0.02 : 0.035, vus = {};
    mains.forEach(function (m, i) {
      if (!m || i && (force === 0 && h && h() < 0.5)) return;
      for (var a = -R.ANGLE; a <= R.ANGLE; a += fin) {
        var t = R.trajet(p, a, depart), id;
        if (!t.case || force === 0 && t.points.length > 2) continue;
        id = i + ':' + t.case;
        if (vus[id]) {
          vus[id].larges++;
          continue;
        }
        var q = R.copier(p), avant = R.perles(p), o = R.poser(q, t.case, m, couleurs), x = R.lire(q, t.case[0], t.case[1]), s;
        s = o.eclate.length + o.tombe.length * 1.5 + o.perles * 9 + o.glaces.length * 2 + o.brumes.length * 0.6 - (t.points.length - 2) * 0.25;
        if (!o.eclate.length && x) {
          s -= 4 + t.case[0] * 0.12;
          // À deux, la prochaine fera éclater
          s += Math.min(2, groupe(q, t.case[0], t.case[1]).length - 1) * 2.2;
          s -= R.voisins(q, t.case[0], t.case[1]).filter(function (v) { return v[0] >= t.case[0] && R.lire(q, v[0], v[1]); }).length * 0.3;
        }
        if (!avant) s += (R.nombre(p) - R.nombre(q)) * 0.4;
        l.push(vus[id] = { angle: a, echange: i === 1, note: s, case: t.case, larges: 1, sert: o.eclate.length > 0 });
      }
    });
    if (!l.length) return { angle: 0, echange: false, note: 0, case: null };
    l.forEach(function (c) { c.note += Math.min(4, c.larges) * 0.15; });
    l.sort(function (a, b) { return b.note - a.note; });
    return l[force === 2 || !h ? 0 : Math.min(l.length - 1, Math.floor(h() * h() * (force ? 3 : 6)))];
  };
  /** Une partie entière du joueur automatique. */
  R.partie = function (v, force, graine, jusque, aide) {
    var h = R.hasard(graine), p = R.copier(v.tableau), a = aide === undefined ? 0.55 : aide, main = { c: R.couleur(p, h, a) }, suite = { c: R.couleur(p, h, a, main.c) }, tirs = 0;
    function fini() { return v.but === 'ciel' ? !p.l.length : !R.perles(p); }
    while (tirs < jusque && !fini()) {
      var c = R.choisir(p, [main, suite], v.couleurs, force, h), t;
      if (c.echange) t = main, main = suite, suite = t;
      t = R.trajet(p, Math.max(-R.ANGLE, Math.min(R.ANGLE, c.angle + (h() + h() - 1) * [0.05, 0.018, 0][force])));
      if (t.case) R.poser(p, t.case, main, v.couleurs);
      tirs++;
      main = suite;
      suite = { c: R.couleur(p, h, a, main.c) };
    }
    return { gagne: fini(), tirs: tirs, reste: p };
  };
  /** Mode sans fin : nombre de tirs avant la prochaine rangée, de moins en moins. */
  R.cadence = function (d, score) { return Math.max([5, 2, 2][d], [9, 7, 6][d] - Math.floor(score / [4000, 2500, 2000][d])); };
  /** Mode sans fin : de nouvelles rangées par le haut. */
  R.descendre = function (p, n, couleurs, h, rochers) {
    for (var i = 0; i < n; i++) {
      p.d = 1 - p.d;
      var l = [], c = Math.floor(h() * couleurs);
      for (var k = 0; k < 8; k++) {
        if (h() < 0.5) c = Math.floor(h() * couleurs);
        l.push(k < 8 - p.d ? { c: c, t: h() < rochers ? h() < 0.5 ? 'rocher' : 'oursin' : '' } : null);
      }
      p.l.unshift(l);
    }
  };
})();
