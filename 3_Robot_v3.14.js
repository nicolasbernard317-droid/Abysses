/**
 * 3_Robot - v3.14 - 28/12/2026
 * Robot testeur : joue sans affichage avec le même moteur que le jeu et mesure le comportement de la bille.
 */
(function (racine) {
  var F = racine.Flipper = racine.Flipper || {};
  F.versions = F.versions || {};
  F.versions.robot = '3.14';
  F.hasard = function (graine) {
    var s = graine >>> 0;
    return function () {
      s = s + 0x6D2B79F5 >>> 0;
      var t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  };
  function normale(alea) {
    return Math.sqrt(-2 * Math.log(1 - alea())) * Math.cos(6.2831853 * alea());
  }
  // erreur : imprécision du geste en secondes ; rate : billes non vues ; tenue : part des billes qu'il cherche à bloquer
  // instinct : part des frappes données par réflexe, sans choisir le tir
  F.NIVEAUX = {
    novice: { erreur: 0.05, rate: 0.2, tenue: 0.05, instinct: 0.9 },
    debutant: { erreur: 0.05, rate: 0.22, tenue: 0.05 },
    moyen: { erreur: 0.024, rate: 0.07, tenue: 0.4 },
    expert: { erreur: 0.007, rate: 0.01, tenue: 0.9 }
  };
  function zero(table, paire) {
    var r = {};
    table.buts.forEach(function (b) { r[b.nom] = paire ? [0, 0] : 0; });
    return r;
  }
  F.creerRobot = function (jeu, niveau, alea) {
    return {
      jeu: jeu, n: F.NIVEAUX[niveau], alea: alea, ordres: [], libre: 0, tenu: -1, depuis: 0, calme: 0, essai: null,
      vises: zero(jeu.table, true), blocages: [0, 0], suivis: [], priorites: null, punis: zero(jeu.table), reussis: zero(jeu.table)
    };
  };
  function vitesse(b) { return Math.sqrt(b.vx * b.vx + b.vy * b.vy); }
  /** La bille est-elle au-dessus d'un batteur, assez près pour être jouée ? Entre les deux pointes, elle ne l'est pas. */
  function jouable(jeu, b, marge) {
    for (var k = 0; k < jeu.batteurs.length; k++) {
      var p = F.reperer(jeu.batteurs[k], b);
      if (p.ecart < marge && p.t > 0.05 && p.t < 0.93) return true;
    }
    return false;
  }
  /** Après un but, la bille repasse-t-elle à portée d'un batteur ? */
  function rattrapable(g, b) {
    var fin = g.t + 2.2;
    F.appuyer(g, 0, false);
    F.appuyer(g, 1, false);
    while (g.t < fin) {
      F.pas(g);
      if (g.billes.indexOf(b) < 0) return false;
      if (!b.rail && b.y > 710 && jouable(g, b, 6)) return true;
    }
    return true;
  }
  function butAtteint(g, connus) {
    var k, liste = g.table.buts;
    for (k = 0; k < liste.length; k++) if (g.stats.buts[liste[k].nom] && connus[liste[k].nom]) return liste[k].nom;
    return null;
  }
  /**
   * Simule un coup : presser le bouton dans d secondes.
   * @return {object} but atteint ou sort de la bille n, et nombre d'autres billes perdues
   */
  function simulerCoup(depart, n, bouton, d, duree, suite, connus) {
    var g = F.copier(depart), b = g.billes[n], fin = g.t + d + duree, t0 = g.t + d, haut = 2000, total = g.billes.length;
    while (g.t < fin) {
      F.appuyer(g, bouton, g.t >= t0 && g.t < t0 + 0.13);
      if (g.t < t0) g.stats.buts = {};
      F.pas(g);
      var perdues = total - g.billes.length;
      if (g.billes.indexOf(b) < 0 || b.y > 855) return { sort: 'perdue', autres: Math.max(0, perdues - 1) };
      if (g.t > t0) {
        var but = butAtteint(g, connus);
        if (but) return { sort: suite && !rattrapable(g, b) ? 'piege' : but, autres: perdues };
        haut = Math.min(haut, b.y);
      }
    }
    return { sort: haut < depart.billes[n].y - 220 ? 'haut' : 'court', autres: perdues || 0 };
  }
  function simulerBlocage(depart, n, i, d) {
    var g = F.copier(depart), b = g.billes[n], fin = g.t + d + 1.8, t0 = g.t + d, calme = 0, total = g.billes.length;
    while (g.t < fin) {
      if (g.t >= t0) F.appuyer(g, g.batteurs[i].def.bouton, true);
      F.pas(g);
      if (g.billes.length < total || b.y > 855) return false;
      calme = vitesse(b) < 25 && F.reperer(g.batteurs[i], b).ecart < 2 ? calme + 1 : 0;
      if (calme > 60) return true;
    }
    return false;
  }
  /** Table de visée depuis une bille bloquée : meilleur délai entre le relâcher et la frappe, pour chaque but. */
  var visees = {};
  function viser(jeu, i, b) {
    var baisses = Object.keys(jeu.baisse).sort().join('');
    var cle = [F.plateau, i, F.reperer(jeu.batteurs[i], b).t.toFixed(2), baisses, JSON.stringify(jeu.r)].join(':');
    if (visees[cle]) return visees[cle];
    var suites = {}, mieux = {}, base = F.copier(jeu), bouton = jeu.batteurs[i].def.bouton, connus = {};
    jeu.table.buts.forEach(function (x) { connus[x.nom] = true; });
    base.billes = [base.billes[jeu.billes.indexOf(b)]];
    F.appuyer(base, bouton, false);
    for (var d = 0; d < 1.1; d += 0.008) {
      if (d > 0.15) {
        var but = simulerCoup(base, 0, bouton, 0, 0.9, true, connus).sort;
        for (var n in connus) {
          suites[n] = n === but ? (suites[n] || 0) + 1 : 0;
          if (suites[n] > (mieux[n] || { l: 1 }).l) mieux[n] = { l: suites[n], d: d - 0.004 * (suites[n] - 1) };
        }
      }
      for (var k = 0; k < 8; k++) F.pas(base);
      if (!base.billes.length || base.billes[0].y > 840) break;
    }
    return visees[cle] = mieux;
  }
  var NOTES = { haut: 3, court: 0, piege: -2, perdue: -8 };
  function noter(r, priorites) {
    if (r.sort in NOTES) return NOTES[r.sort] - 5 * r.autres;
    return (/rampe|cite/.test(r.sort) ? 6 : 5) + (priorites && priorites[r.sort] || 0) - 5 * r.autres;
  }
  /**
   * Cherche la bille la plus pressée et le meilleur coup pour elle, en simulant toutes les billes.
   */
  function planifier(rob) {
    var jeu = rob.jeu, n = rob.n, g = F.copier(jeu), nb = jeu.billes.length, i, k, contacts = jeu.batteurs.map(function () { return []; }), cible = -1, billes = g.billes.slice();
    for (k = 0; k < 550 && g.billes.length; k++) {
      F.pas(g);
      if (k % 5) continue;
      for (var j = 0; j < nb; j++) {
        if (cible >= 0 && j !== cible) continue;
        var x = billes[j];
        if (x.rail || g.billes.indexOf(x) < 0) continue;
        for (i = 0; i < g.batteurs.length; i++) {
          var p = F.reperer(g.batteurs[i], x);
          if (p.ecart < 14 && p.t > 0.1) {
            cible = j;
            contacts[i].push(g.t - jeu.t);
          }
        }
      }
    }
    if (cible < 0) {
      rob.libre = jeu.t + 0.06;
      return;
    }
    if (rob.alea() < n.rate) {
      rob.libre = jeu.t + 0.4;
      return;
    }
    // Bloquer n'a de sens que sur les batteurs du bas, avec une seule bille à surveiller
    if (nb === 1 && rob.alea() < n.tenue) {
      for (i = 0; i < 2; i++) {
        if (!contacts[i].length) continue;
        var avance = Math.max(0, contacts[i][0] - 0.09);
        if (simulerBlocage(jeu, cible, i, avance)) {
          rob.ordres.push({ t: jeu.t + avance + Math.abs(normale(rob.alea) * n.erreur), i: i, actif: true, tenir: true });
          rob.blocages[0]++;
          return;
        }
      }
    }
    if (n.instinct && rob.alea() < n.instinct) {
      var liste = [];
      contacts.forEach(function (c, i) { c.forEach(function (d) { liste.push({ i: i, d: d }); }); });
      var choix = liste[Math.floor(rob.alea() * liste.length)], quand = jeu.t + choix.d;
      rob.ordres.push({ t: quand, i: choix.i, actif: true }, { t: quand + 0.13, i: choix.i, actif: false });
      return;
    }
    var meilleur = null, connus = {};
    jeu.table.buts.forEach(function (b) { connus[b.nom] = true; });
    contacts.forEach(function (liste, i) {
      var saut = Math.max(1, Math.ceil(liste.length / 10));
      var notes = liste.filter(function (x, j) { return j % saut === 0; }).map(function (d) {
        return { d: d, v: noter(simulerCoup(jeu, cible, jeu.batteurs[i].def.bouton, d, 0.75, true, connus), rob.priorites) };
      });
      // Un bon instant entouré de bons instants pardonne l'imprécision
      notes.forEach(function (c, j) {
        var note = c.v + 0.6 * ((notes[j - 1] || c).v + (notes[j + 1] || c).v);
        if (!meilleur || note > meilleur.note) meilleur = { note: note, d: c.d, i: i };
      });
    });
    var t = Math.max(jeu.t, jeu.t + meilleur.d + normale(rob.alea) * n.erreur);
    rob.ordres.push({ t: t, i: meilleur.i, actif: true }, { t: t + 0.13, i: meilleur.i, actif: false });
  }
  function tirer(rob, i, b) {
    var jeu = rob.jeu, table = viser(jeu, i, b), buts = Object.keys(table);
    rob.blocages[1]++;
    rob.tenu = -1;
    rob.ordres.push({ t: jeu.t, i: i, actif: false });
    if (!buts.length) return;
    var utiles = rob.priorites ? buts.filter(function (x) { return rob.priorites[x]; }) : [];
    if (utiles.length && rob.alea() < 0.85) buts = utiles;
    var but = buts[Math.floor(rob.alea() * buts.length)], t = jeu.t + table[but].d + normale(rob.alea) * rob.n.erreur;
    rob.vises[but][0]++;
    rob.essai = { but: but, fin: t + 1.2, avant: jeu.stats.buts[but] || 0, t: t };
    rob.ordres.push({ t: t, i: i, actif: true }, { t: t + 0.13, i: i, actif: false });
  }
  /** Compte les tirs visés réussis, et les buts qui envoient la bille en sortie sans qu'on puisse la rejouer. */
  function observer(rob) {
    var jeu = rob.jeu, k, e = rob.essai;
    if (e && jeu.t >= e.t) {
      var ok = (jeu.stats.buts[e.but] || 0) > e.avant;
      if (ok) rob.vises[e.but][1]++;
      if (ok || jeu.t > e.fin) rob.essai = null;
    }
    if (jeu.billes.length !== 1) {
      rob.suivis = [];
      return;
    }
    var b = jeu.billes[0];
    jeu.table.buts.forEach(function (x) {
      var n = jeu.stats.buts[x.nom] || 0;
      if (n > rob.reussis[x.nom]) rob.suivis = [x.nom];
      rob.reussis[x.nom] = n;
    });
    for (k = 0; k < rob.suivis.length && !b.rail; k++) {
      if (jouable(jeu, b, 14) && b.y > 640) rob.suivis = [];
      else if (b.y > 845) {
        rob.punis[rob.suivis[k]]++;
        rob.suivis = [];
      }
    }
  }
  function concerne(jeu, b) {
    if (b.rail || b.prise || b.cale || b.triton || b.x > 444 && b.y > 300) return false;
    if (b.y > 600 && b.y < 835 && b.vy > -50) return true;
    for (var k = 2; k < jeu.batteurs.length; k++) {
      var d = jeu.batteurs[k].def;
      if (Math.abs(b.x - d.x) < 110 && b.y > d.y - 130 && b.y < d.y + 70 && b.vy > -50) return true;
    }
    return false;
  }
  /** Décide des boutons, à appeler avant chaque pas. */
  F.jouerRobot = function (rob) {
    var jeu = rob.jeu, t = jeu.t, k;
    observer(rob);
    for (k = 0; k < rob.ordres.length; k++) {
      var o = rob.ordres[k];
      if (t < o.t) continue;
      F.appuyer(jeu, jeu.batteurs[o.i].def.bouton, o.actif);
      if (o.tenir) {
        rob.tenu = o.i;
        rob.depuis = t;
        rob.calme = 0;
      }
      if (!o.actif) rob.libre = t + 0.05;
      rob.ordres.splice(k--, 1);
    }
    // Bille retenue par le triton : le robot attend que la visée passe sur la porte
    var retenue = jeu.billes.filter(function (b) { return b.triton; })[0];
    if (retenue && retenue.triton.pret && rob.tenu < 0 && !rob.ordres.length && !jeu.batteurs[1].actif && Math.abs(F.viseeTriton(jeu, retenue) - jeu.table.triton.centre) < 0.03) {
      var delai = Math.abs(normale(rob.alea)) * rob.n.erreur;
      rob.ordres.push({ t: t + delai, i: 1, actif: true }, { t: t + delai + 0.13, i: 1, actif: false });
      return;
    }
    if (rob.tenu >= 0) {
      var i = rob.tenu, b = jeu.billes.length === 1 && !jeu.billes[0].rail ? jeu.billes[0] : null, p = b && F.reperer(jeu.batteurs[i], b);
      rob.calme = b && vitesse(b) < 6 && p.ecart < 2 ? rob.calme + 1 : 0;
      if (rob.calme > 150) tirer(rob, i, b);
      else if (t - rob.depuis > 2.5 || !b || (t - rob.depuis > 0.3 && p.ecart > 70)) {
        F.appuyer(jeu, jeu.batteurs[i].def.bouton, false);
        rob.tenu = -1;
        rob.libre = t + 0.05;
      }
      return;
    }
    if (rob.ordres.length || t < rob.libre) return;
    for (k = 0; k < jeu.billes.length; k++) {
      if (concerne(jeu, jeu.billes[k])) return planifier(rob);
    }
  };
  /** Joue une bille complète et renvoie ses mesures. */
  F.jouerBille = function (reglages, niveau, graine, dt) {
    var alea = F.hasard(graine), jeu = F.creerJeu(F.creerTable(), reglages), l = jeu.table.lanceur;
    var rob = F.creerRobot(jeu, niveau, alea), b = F.ajouterBille(jeu, l.x, l.y), pas = dt || F.PAS;
    var res = { duree: 0, cote: 'limite', bloquee: 0, bloqueeOu: null, frappes: 0, anomalies: [], forces: [], score: 0, stats: jeu.stats, vises: rob.vises, punis: rob.punis, reussis: rob.reussis, blocages: rob.blocages };
    var rx = b.x, ry = b.y, rt = 0, debut = 0, cotes = [0, 0], frappe = [null, null];
    while (jeu.t < 240) {
      if (jeu.t > 0.3 && F.dansLanceur(jeu, b)) {
        F.lancer(jeu, 0.94 + 0.12 * alea());
        if (!debut) debut = jeu.t;
      }
      F.jouerRobot(rob);
      F.pas(jeu, pas);
      for (var q = 0; q < 2; q++) {
        // Vitesse de la bille 70 ms après chaque coup de batteur qui l'a touchée
        var bat = jeu.batteurs[q], c = frappe[q];
        if (bat.actif && !c) frappe[q] = c = { t: jeu.t, touche: false, note: false };
        if (!c) continue;
        if (jeu.t - c.t < 0.06 && F.reperer(bat, b).ecart < 1) c.touche = true;
        if (jeu.t - c.t > 0.07 && !c.note) {
          c.note = true;
          if (c.touche && !b.rail) res.forces.push(Math.hypot(b.vx, b.vy) / reglages.puissance);
        }
        if (!bat.actif && c.note) frappe[q] = null;
      }
      var souci = F.controler(jeu, b, cotes);
      if (souci) {
        res.anomalies.push({ quoi: souci, x: Math.round(b.x), y: Math.round(b.y), t: jeu.t, graine: graine });
        break;
      }
      for (var i = 0; i < jeu.evts.length; i++) {
        if (jeu.evts[i].type === 'perdue') res.cote = jeu.evts[i].cote;
        if (jeu.evts[i].type === 'frappe') res.frappes++;
      }
      jeu.evts.length = 0;
      if (!jeu.billes.length) break;
      if (Math.abs(b.x - rx) + Math.abs(b.y - ry) > 12) {
        rx = b.x;
        ry = b.y;
        rt = jeu.t;
      } else if (jeu.t - rt > 3) {
        res.bloquee++;
        res.bloqueeOu = [Math.round(b.x), Math.round(b.y)];
        F.secouer(jeu, alea() < 0.5 ? -200 : 200);
        rt = jeu.t;
      }
    }
    res.duree = jeu.t - debut;
    res.score = jeu.score;
    return res;
  };
  /** Poids des buts utiles à la mission : l'objectif d'abord, puis ce qui y mène. */
  F.priorites = function (p) {
    var r = {}, k;
    for (k in p.aides) r[k] = 3;
    for (k in p.cibles) r[k] = 4;
    return r;
  };
  /**
   * Résume des parties, jouées par le robot ou par un humain.
   * @param {Array} liste { mission, victoires, score, duree, asphyxies, sauvees, comboMax, mesures, vises? }
   */
  F.resumeParties = function (liste) {
    liste = liste.filter(function (x) { return x.mesures; });
    var n = liste.length, s = { n: n, atteintes: [], temps: [], bloque: [], pertes: { gauche: 0, centre: 0, droite: 0 }, buts: {}, vises: {} }, billes = [];
    if (!n) return s;
    function moyenne(f) { return liste.reduce(function (t, x) { return t + f(x); }, 0) / n; }
    function mediane(l) { return l.sort(function (a, b) { return a - b; })[Math.floor(l.length / 2)] || 0; }
    F.MISSIONS.forEach(function (m, i) {
      s.atteintes.push(moyenne(function (x) { return x.mission > i || x.victoires ? 1 : 0; }));
      var fini = 0, total = 0;
      liste.forEach(function (x) {
        total += x.mesures.missions[i];
        fini += x.mesures.finies[i];
      });
      s.temps.push(fini ? total / fini : null);
      s.bloque.push(fini ? 0 : total / n);
    });
    // Détail par mission : secondes par réussite et nombre de réussites
    s.detail = {};
    F.TOUTES.forEach(function (m) {
      var d = [0, 0];
      liste.forEach(function (x) {
        var q = (x.mesures.detail || {})[m.id] || [0, 0];
        d[0] += q[0];
        d[1] += q[1];
      });
      s.detail[m.id] = d;
    });
    s.triton = [0, 1].map(function (k) { return liste.reduce(function (t, x) { return t + (x.mesures.triton || [0, 0])[k]; }, 0); });
    s.defis = [0, 1].map(function (k) { return liste.reduce(function (t, x) { return t + (x.mesures.defis || [0, 0])[k]; }, 0) / n; });
    s.victoires = moyenne(function (x) { return x.victoires ? 1 : 0; });
    s.score = mediane(liste.map(function (x) { return x.score; }));
    s.duree = mediane(liste.map(function (x) { return x.duree; }));
    s.asphyxies = moyenne(function (x) { return x.asphyxies; });
    s.sauvees = moyenne(function (x) { return x.sauvees + x.mesures.dauphins; });
    s.combo = moyenne(function (x) { return x.comboMax; });
    liste.forEach(function (x) {
      billes = billes.concat(x.mesures.billes);
      Object.keys(x.mesures.buts).forEach(function (b) { s.buts[b] = (s.buts[b] || 0) + x.mesures.buts[b] / n; });
      Object.keys(x.vises || {}).forEach(function (b) {
        s.vises[b] = s.vises[b] || [0, 0];
        s.vises[b][0] += x.vises[b][0];
        s.vises[b][1] += x.vises[b][1];
      });
    });
    s.bille = mediane(billes.map(function (b) { return b.duree; }));
    var total = 0, frappes = [0, 0, 0];
    liste.forEach(function (x) {
      Object.keys(s.pertes).forEach(function (c) {
        s.pertes[c] += x.mesures.pertes[c];
        total += x.mesures.pertes[c];
      });
      x.mesures.frappes.forEach(function (v, i) { frappes[i] += v; });
    });
    Object.keys(s.pertes).forEach(function (c) { s.pertes[c] /= Math.max(1, total); });
    total = frappes[0] + frappes[1] + frappes[2];
    s.frappes = frappes.map(function (v) { return v / Math.max(1, total); });
    return s;
  };
  /**
   * Joue une partie entière en suivant les missions.
   * @return {object} mission atteinte, score, durée, soucis
   */
  F.jouerPartie = function (difficulte, niveau, graine, reglages, aide) {
    var alea = F.hasard(graine), p = F.creerPartie(difficulte, alea, { aide: aide, reglages: reglages }), jeu = p.jeu;
    var rob = F.creerRobot(jeu, niveau, alea);
    // Un jeu ralenti laisse plus de temps au joueur : son geste devient plus précis d'autant
    rob.n = Object.assign({}, rob.n, { erreur: rob.n.erreur * p.vitesse, rate: rob.n.rate * p.vitesse });
    var res = { mission: 0, victoires: 0, score: 0, duree: 0, anomalies: [], bloquee: 0, bloqueeOu: null, perdues: [], sauvees: 0, asphyxies: 0, comboMax: 0, max: 0, fins: [] };
    var suivi = [], attente = 0;
    while (!p.finie && jeu.t < 600 && p.victoires < 2) {
      attente = p.pret ? attente + F.PAS : 0;
      if (attente > 0.4) {
        F.lancerBille(p, 0.86 + 0.2 * alea());
        attente = 0;
      }
      rob.priorites = F.priorites(p);
      F.jouerRobot(rob);
      F.avancer(p, F.PAS);
      jeu.evts.length = 0;
      p.annonces.length = 0;
      res.max = Math.max(res.max, jeu.billes.length);
      for (var i = 0; i < jeu.billes.length; i++) {
        var b = jeu.billes[i];
        if (!b.suivi) b.suivi = { cotes: [0, 0, 0], x: b.x, y: b.y, t: jeu.t, zx: b.x, zy: b.y, zt: jeu.t };
        var s = b.suivi, souci = F.controler(jeu, b, s.cotes);
        if (souci) {
          res.anomalies.push({ quoi: souci, x: Math.round(b.x), y: Math.round(b.y), t: jeu.t, graine: graine });
          return res;
        }
        // Une bille qui bouge sans quitter la même petite zone tourne en rond : c'est aussi un blocage
        if (Math.abs(b.x - s.zx) + Math.abs(b.y - s.zy) > 70 || F.dansLanceur(jeu, b) || b.triton || jeu.batteurs[0].actif || jeu.batteurs[1].actif) {
          s.zx = b.x;
          s.zy = b.y;
          s.zt = jeu.t;
        } else if (jeu.t - s.zt > 9) {
          res.bloquee++;
          res.bloqueeOu = [Math.round(b.x), Math.round(b.y)];
          s.zt = jeu.t;
        }
        // Le triton tient la bille jusqu'à 6 s : au-delà seulement, c'est un blocage
        var tenue = b.triton && jeu.t - b.triton.t < jeu.table.triton.duree + 0.5;
        if (tenue || Math.abs(b.x - s.x) + Math.abs(b.y - s.y) > 12 || F.dansLanceur(jeu, b)) {
          s.x = b.x;
          s.y = b.y;
          s.t = jeu.t;
        } else if (jeu.t - s.t > 4) {
          res.bloquee++;
          res.bloqueeOu = [Math.round(b.x), Math.round(b.y)];
          F.secouer(jeu, alea() < 0.5 ? -200 : 200);
          s.t = jeu.t;
        }
      }
    }
    res.remous = p.mesures.remous || 0;
    res.mission = p.missionMax;
    res.victoires = p.victoires;
    res.score = p.score;
    res.duree = jeu.t;
    res.sauvees = p.sauvees;
    res.asphyxies = p.asphyxies;
    res.comboMax = p.comboMax;
    res.adresses = p.adresses;
    res.mesures = p.mesures;
    res.billes = p.mesures.billes.length;
    res.vises = rob.vises;
    return res;
  };
  /** Cherche une traversée de mur ou de batteur, une sortie de table ou un calcul invalide. */
  F.controler = function (jeu, b, cotes) {
    if (!isFinite(b.x + b.y + b.vx + b.vy)) return 'calcul invalide';
    if (b.rail || b.prise || b.cale || b.triton || b.y > 895) return null;
    if (b.x < 20 || b.x > 480 || (b.y < 250 && Math.hypot(b.x - 250, b.y - 250) > 230)) return 'sortie de table';
    var i, murs = jeu.table.bandes[Math.max(0, Math.min(jeu.table.bandes.length - 1, Math.floor(b.y / 50)))];
    for (i = 0; i < murs.length; i++) {
      var m = murs[i];
      if (m.sens || (m.id && jeu.baisse[m.id]) || b.x < m.x0 - 6 || b.x > m.x1 + 6 || b.y < m.y0 - 6 || b.y > m.y1 + 6) continue;
      var t = Math.max(0, Math.min(1, ((b.x - m.ax) * m.dx + (b.y - m.ay) * m.dy) / m.l2));
      if (Math.hypot(b.x - m.ax - m.dx * t, b.y - m.ay - m.dy * t) < 5) return 'mur enfoncé';
    }
    for (i = 0; i < jeu.batteurs.length; i++) {
      var bat = jeu.batteurs[i], d = bat.def, c = Math.cos(bat.a), s = Math.sin(bat.a);
      var lx = (b.x - d.x) * c + (b.y - d.y) * s, ly = (b.y - d.y) * c - (b.x - d.x) * s;
      var cote = lx > 3 && lx < d.long - 3 && Math.abs(ly) < 45 ? Math.sign(ly) : 0;
      if (cote && cotes[i] && cote !== cotes[i]) return 'batteur traversé';
      cotes[i] = cote;
    }
    return null;
  };
  /** Lance des billes au hasard entre les triangles et autour des bumpers, sans joueur : combien n'en ressortent pas en 14 s ? */
  F.chercherBoucles = function (reglages, nombre, garde) {
    var alea = F.hasard(9), boucles = [], long = 0, i;
    for (i = 0; i < nombre; i++) {
      var jeu = F.creerJeu(F.creerTable(), reglages), bas = i % 2 === 0;
      jeu.garde = garde;
      jeu.maelstrom = [0, 0, 1, -1][i % 4];
      var b = bas ? F.ajouterBille(jeu, 170 + 130 * alea(), 560 + 150 * alea(), 1500 * (alea() - 0.5), 1000 * (alea() - 0.5)) : F.ajouterBille(jeu, 150 + 165 * alea(), 120 + 150 * alea(), 2400 * (alea() - 0.5), 2000 * (alea() - 0.5));
      while (jeu.t < 14 && jeu.billes.length && (bas || b.y < 640)) F.pas(jeu);
      long = Math.max(long, jeu.t);
      if (jeu.t >= 14) boucles.push([Math.round(b.x), Math.round(b.y)]);
    }
    return { boucles: boucles, long: long };
  };
  /** Suit une bille lâchée sans joueur : arrive-t-elle sur un batteur, à son bout, au centre ou sur un côté ? */
  function chute(jeu, b) {
    var fin = jeu.t + 9, k;
    while (jeu.t < fin && jeu.billes.length) {
      F.pas(jeu);
      jeu.evts.length = 0;
      for (k = 0; k < 2; k++) {
        var p = F.reperer(jeu.batteurs[k], b);
        if (p.ecart < 3 && b.y > 740) return p.t > 0.93 ? 'bout' : 'jouable';
      }
      if (b.y > 850) return b.x > 60 && b.x < 404 ? 'centre' : 'cote';
    }
    return 'autre';
  }
  /** Part des billes jouables quand l'épave ou le kraken les relâche. */
  F.essaiSortie = function (reglages, lieu, nombre) {
    var alea = F.hasard(4), ok = 0, i;
    for (i = 0; i < nombre; i++) {
      var jeu = F.creerJeu(F.creerTable(), reglages), l = jeu.table[lieu], cle = lieu === 'epave' ? 'cale' : 'prise';
      jeu.aimant = lieu === 'aimant';
      jeu.sens = i % 2 ? 1 : -1;
      var b = F.ajouterBille(jeu, l.x + 6 * (alea() - 0.5), l.y + 6 * (alea() - 0.5), 200 * (alea() - 0.5), 200 * (alea() - 0.5));
      while (jeu.t < 0.5 && !b[cle]) F.pas(jeu);
      while (jeu.t < 7 && b[cle]) F.pas(jeu);
      if (chute(jeu, b) === 'jouable') ok++;
    }
    return ok / nombre;
  };
  /** Temps, en ms, pendant lequel le batteur du haut envoie la bille dans la porte d'Ys, en moyenne sur plusieurs orbites. */
  F.fenetreHaut = function (reglages) {
    var alea = F.hasard(5), total = 0, n = 0, i, d;
    for (i = 0; i < 6; i++) {
      var jeu = F.creerJeu(F.creerTable(), reglages), b = F.ajouterBille(jeu, 56 + 10 * alea(), 420, -50 + 100 * alea(), -(1250 + 450 * alea()));
      while (jeu.t < 4 && jeu.billes.length && !(b.x > 370 && b.x < 462 && b.y > 256 && b.vy > 0) && b.y < 560) F.pas(jeu);
      if (b.y >= 560 || jeu.t >= 4) continue;
      n++;
      for (d = 0; d < 1.3; d += 0.02) {
        var c = F.copier(jeu), x = c.billes[0], depart = c.t;
        while (c.t < depart + d + 0.75 && c.billes.length && !x.rail && x.y < 540) {
          if (c.t >= depart + d) F.appuyer(c, 1, true);
          F.pas(c);
        }
        if (x.rail && x.x < 150) total += 20;
      }
    }
    return n ? Math.round(total / n) : 0;
  };
  /** Temps, en ms par passage, pendant lequel un tir du triton entre dans la porte d'Ys. */
  F.fenetreTriton = function (reglages, periode) {
    var a = F.creerTable().triton, bons = 0, pas = 0.004, i;
    for (i = 0; i * pas < periode / 2; i++) {
      var jeu = F.creerJeu(F.creerTable(), reglages);
      jeu.triton = periode;
      F.pas(jeu);
      var b = F.ajouterBille(jeu, a.x, a.y);
      b.triton = { t: jeu.t - i * pas, pret: true, periode: periode };
      F.appuyer(jeu, 1, true);
      while (jeu.t < 0.8 && jeu.billes.length && !jeu.stats.buts.cite) F.pas(jeu);
      if (jeu.stats.buts.cite) bons++;
    }
    return Math.round(bons * pas * 1000);
  };
  /** Part des billes renvoyées par un geyser qui reviennent à portée d'un batteur. */
  F.essaiGeyser = function (reglages, nombre) {
    var alea = F.hasard(11), ok = 0, i;
    for (i = 0; i < nombre; i++) {
      var jeu = F.creerJeu(F.creerTable(), reglages), droite = i % 2;
      jeu.geyser = true;
      var b = F.ajouterBille(jeu, (droite ? 427 : 37) + 6 * (alea() - 0.5), 700, 40 * (alea() - 0.5), 150 + 500 * alea()), sortie = false;
      while (jeu.t < 6 && jeu.billes.length) {
        F.pas(jeu);
        sortie = sortie || (droite ? b.x < 395 : b.x > 70);
        if (sortie && jouable(jeu, b, 4)) {
          ok++;
          break;
        }
      }
    }
    return ok / nombre;
  };
  /** Déviation d'un tir par le maelström, en mm, et plus longue retenue d'une bille lente, en secondes. */
  F.essaiMaelstrom = function (reglages) {
    var x = [], long = 0, i;
    [0, 1].forEach(function (m) {
      var jeu = F.creerJeu(F.creerTable(), reglages), b = F.ajouterBille(jeu, 225, 560, 0, -1500);
      jeu.maelstrom = m;
      while (b.y > 420 && jeu.t < 2) F.pas(jeu);
      x.push(b.x);
    });
    for (i = 0; i < 12; i++) {
      var jeu = F.creerJeu(F.creerTable(), reglages), b = F.ajouterBille(jeu, 208 + 4 * i, 440);
      jeu.maelstrom = i % 2 ? 1 : -1;
      while (jeu.t < 9 && b.y < 580) F.pas(jeu);
      long = Math.max(long, jeu.t);
    }
    return { ecart: Math.abs(x[1] - x[0]), long: long };
  };
  /** Plus fort gain d'énergie d'une bille laissée seule, en mm/s : doit rester nul. */
  F.energie = function (graine, reglages) {
    var alea = F.hasard(graine), r = Object.assign({}, reglages, { bumper: 0, sling: 0 }), jeu = F.creerJeu(F.creerTable(), r), pire = 0, avant = null;
    jeu.batteurs.forEach(function (b) { b.actif = graine % 2 === 0; });
    while (jeu.t < 0.1) F.pas(jeu);
    var b = F.ajouterBille(jeu, 200 + 60 * alea(), 480 + 60 * alea(), 3000 * (alea() - 0.5), 3000 * (alea() - 0.5));
    while (jeu.t < 5 && jeu.billes.length) {
      F.pas(jeu);
      var e = b.rail ? null : (b.vx * b.vx + b.vy * b.vy + 0.4 * b.w * b.w * b.rayon * b.rayon) / 2 - r.gravite * b.y;
      if (e !== null && avant !== null) pire = Math.max(pire, e - avant);
      avant = e;
    }
    return Math.sqrt(2 * pire);
  };
  /** Épreuve de force : bille lancée au hasard à très grande vitesse, batteurs martelés sans arrêt. */
  F.epreuve = function (reglages, graine, dt, duree) {
    var alea = F.hasard(graine), jeu = F.creerJeu(F.creerTable(), reglages), cotes = [0, 0], pas = dt || F.PAS;
    var res = { graine: graine, anomalie: null, coince: null, vmax: 0 }, b = null, rx = 0, ry = 0, rt = 0;
    while (jeu.t < (duree || 20)) {
      if (!jeu.billes.length) {
        var a = 6.2832 * alea(), v = 4500 * alea();
        b = F.ajouterBille(jeu, 200 + 60 * alea(), 460 + 100 * alea(), v * Math.cos(a), v * Math.sin(a));
        cotes = [0, 0];
        rt = jeu.t;
      }
      if (alea() < 0.02 * pas * 1000) F.appuyer(jeu, alea() < 0.5 ? 0 : 1, alea() < 0.5);
      F.pas(jeu, pas);
      jeu.evts.length = 0;
      if (!jeu.billes.length) continue;
      var souci = F.controler(jeu, b, cotes);
      if (souci) {
        res.anomalie = { quoi: souci, x: Math.round(b.x), y: Math.round(b.y), t: jeu.t };
        break;
      }
      if (F.dansLanceur(jeu, b)) F.lancer(jeu, 1);
      if (Math.abs(b.x - rx) + Math.abs(b.y - ry) > 12) {
        rx = b.x;
        ry = b.y;
        rt = jeu.t;
      } else if (jeu.t - rt > 5) {
        res.coince = [Math.round(b.x), Math.round(b.y)];
        jeu.billes.length = 0;
      }
    }
    res.vmax = jeu.stats.vmax;
    return res;
  };
  /**
   * Carte des tirs : on frappe à chaque milliseconde possible.
   * bloquee = vrai : la bille est retenue sur le batteur levé, relâchée, puis frappée ; sinon elle arrive par le couloir.
   * @return {Array} un tir par milliseconde : angle, vitesse, but atteint
   */
  F.carteTirs = function (reglages, cote, bloquee) {
    var tirs = [], depart = cote ? 382 : 82;
    var connus = {};
    F.creerTable().buts.forEach(function (x) { connus[x.nom] = true; });
    function essai(delai) {
      var jeu = F.creerJeu(F.creerTable(), reglages), b = F.ajouterBille(jeu, depart, 650, 0, 250), bat = jeu.batteurs[cote];
      var contact = 0, res = { delai: delai, angle: null, vitesse: 0, but: 'rien', pos: 0 };
      if (bloquee) {
        bat.actif = true;
        jeu.billes.length = 0;
        while (jeu.t < 0.2) F.pas(jeu);
        // Bille posée au tiers du batteur levé
        var ux = Math.cos(bat.a), uy = Math.sin(bat.a), cote2 = cote ? -1 : 1;
        b = F.ajouterBille(jeu, bat.def.x + ux * 25 + cote2 * uy * 25, bat.def.y + uy * 25 - cote2 * ux * 25);
        while (jeu.t < 2.5) F.pas(jeu);
        res.retenue = jeu.billes.length === 1 && Math.hypot(b.vx, b.vy) < 5 && F.reperer(bat, b).ecart < 1;
        if (!res.retenue) return null;
        bat.actif = false;
        contact = jeu.t;
        jeu.evts.length = 0;
      }
      while (jeu.t < 6 && jeu.billes.length) {
        if (!contact) {
          var p = F.reperer(bat, b);
          if (p.ecart < 1 && p.t > 0.12 || !bloquee && b.y > 745) contact = jeu.t;
        }
        if (contact && !bat.actif && jeu.t >= contact + delai / 1000) {
          var q = F.reperer(bat, b);
          if (b.y > 835) return null;
          if (bloquee && q.ecart > 3) return res;
          res.pos = q.t;
          F.appuyer(jeu, bat.def.bouton, true);
          res.t0 = jeu.t;
        }
        F.pas(jeu);
        if (bat.actif && res.angle === null && jeu.t > res.t0 + 0.06) {
          res.vitesse = Math.hypot(b.vx, b.vy);
          res.angle = Math.atan2(b.vx, -b.vy) * 180 / Math.PI;
        }
        jeu.evts.length = 0;
        if (bat.actif && jeu.t > res.t0) {
          var but = butAtteint(jeu, connus);
          if (but) {
            res.but = but;
            return res;
          }
        } else jeu.stats.buts = {};
        if (bat.actif && jeu.t > res.t0 + 1.2) return res;
      }
      return bat.actif ? res : null;
    }
    for (var d = 0; d < 900; d++) {
      var r = essai(d);
      if (!r) break;
      tirs.push(r);
    }
    return tirs;
  };
  /**
   * Bille qui arrive par le couloir sur un batteur tenu levé.
   * @return {object} issue : retenue, saute, ou passe ; hauteur gagnée au-dessus de la pointe
   */
  F.remontee = function (reglages, vitesse) {
    var jeu = F.creerJeu(F.creerTable(), reglages), bat = jeu.batteurs[0], haut = 2000, b;
    bat.actif = true;
    for (var i = 0; i < 200; i++) F.pas(jeu);
    b = F.ajouterBille(jeu, 78, 650, 0, vitesse);
    var pointe = bat.def.y + Math.sin(bat.a) * bat.def.long, saute = false;
    while (jeu.t < 3.2 && jeu.billes.length) {
      F.pas(jeu);
      jeu.evts.length = 0;
      if (b.x > bat.def.x + Math.cos(bat.a) * bat.def.long + 8) saute = true;
      if (saute) haut = Math.min(haut, b.y);
    }
    return { issue: saute ? 'saute' : 'retenue', gain: saute ? Math.round(pointe - haut) : 0 };
  };
  /**
   * Bille tombant sur un batteur tenu levé.
   * @return {number} part de la vitesse d'impact rendue par le caoutchouc, en %
   */
  F.reception = function (reglages, chute) {
    var jeu = F.creerJeu(F.creerTable(), reglages), bat = jeu.batteurs[0];
    bat.actif = true;
    while (jeu.t < 0.2) F.pas(jeu);
    var c = Math.cos(bat.a), s = Math.sin(bat.a), avant = 0;
    var b = F.ajouterBille(jeu, bat.def.x + 48 * c, bat.def.y + 48 * s - 28, 0, Math.sqrt(2 * reglages.gravite * chute));
    while (jeu.t < 1) {
      var n = b.vx * s - b.vy * c;
      if (n > avant * 0.5 && avant < 0) return Math.round(-100 * n / avant);
      avant = n;
      F.pas(jeu);
      if (F.reperer(bat, b).ecart <= 0.01 && b.vx * s - b.vy * c > avant * 0.5) return Math.max(0, Math.round(-100 * (b.vx * s - b.vy * c) / avant));
    }
    return 0;
  };
  /** Batteur du haut : la bille lui arrive par l'orbite gauche ; on frappe à chaque instant possible. */
  F.carteHaut = function (reglages) {
    var tirs = [], connus = { cite: true };
    for (var d = 400; d < 2800; d += 4) {
      var jeu = F.creerJeu(F.creerTable(), reglages), b = F.ajouterBille(jeu, 60, 420, 0, -1500), t0 = d / 1000, but = null;
      while (jeu.t < t0 + 1.2 && jeu.billes.length && !but) {
        if (jeu.t < t0) jeu.stats.buts = {};
        F.appuyer(jeu, 1, jeu.t >= t0 && jeu.t < t0 + 0.13);
        F.pas(jeu);
        but = butAtteint(jeu, connus);
      }
      tirs.push({ delai: d, but: but || 'rien', angle: null, pos: 0, vitesse: 0 });
    }
    return tirs;
  };
  /**
   * Force du tir selon l'endroit touché, en % du meilleur tir.
   * @return {Array} près de l'axe, au bon endroit, au bout
   */
  F.profilForce = function (tirs) {
    var utiles = tirs.filter(function (t) { return t.angle !== null && t.delai > 150; });
    var max = utiles.reduce(function (m, t) { return Math.max(m, t.vitesse); }, 1);
    return [0.25, 0.68, 0.97].map(function (p) {
      return Math.round(100 * utiles.reduce(function (u, t) { return Math.abs(t.pos - p) < Math.abs(u.pos - p) ? t : u; }).vitesse / max);
    });
  };
  /** Résume une carte des tirs : fenêtre de temps par but et plus grand saut d'angle. */
  F.resumeTirs = function (tirs) {
    var f = { rien: 0 }, saut = 0, vmax = 0;
    var utiles = tirs.filter(function (t) { return t.angle !== null && t.pos > 0.3 && t.vitesse > 900; });
    tirs.forEach(function (t) { f[t.but] = (f[t.but] || 0) + 1; });
    utiles.forEach(function (t, i) {
      vmax = Math.max(vmax, t.vitesse);
      if (i && t.delai === utiles[i - 1].delai + 1) saut = Math.max(saut, Math.abs(t.angle - utiles[i - 1].angle));
    });
    return { fenetres: f, saut: saut, vmax: vmax, angles: utiles.length ? [utiles[0].angle, utiles[utiles.length - 1].angle] : [0, 0], utiles: utiles.length };
  };
  /** Regroupe les mesures d'une série de billes. */
  F.resumeBilles = function (liste) {
    var n = liste.length, s = { n: n, duree: 0, mediane: 0, courtes: 0, gauche: 0, centre: 0, droite: 0, limite: 0, bloquee: 0, anomalies: 0, bumper: 0, score: 0, vmax: 0, buts: {}, vises: {}, punis: {}, reussis: {}, blocages: [0, 0] };
    liste.forEach(function (r) {
      s.duree += r.duree / n;
      s.score += r.score / n;
      s.bumper += r.stats.bumper / n;
      s.vmax = Math.max(s.vmax, r.stats.vmax);
      s.courtes += r.duree < 8 ? 1 / n : 0;
      s[r.cote] += 1 / n;
      s.bloquee += r.bloquee;
      s.anomalies += r.anomalies.length;
      s.blocages[0] += r.blocages[0];
      s.blocages[1] += r.blocages[1];
      Object.keys(r.stats.buts).forEach(function (b) { s.buts[b] = (s.buts[b] || 0) + r.stats.buts[b] / n; });
      Object.keys(r.vises).forEach(function (b) {
        s.vises[b] = s.vises[b] || [0, 0];
        s.vises[b][0] += r.vises[b][0];
        s.vises[b][1] += r.vises[b][1];
        s.punis[b] = (s.punis[b] || 0) + r.punis[b];
        s.reussis[b] = (s.reussis[b] || 0) + r.reussis[b];
      });
    });
    var forces = [];
    liste.forEach(function (r) { forces = forces.concat(r.forces); });
    s.molles = forces.filter(function (v) { return v < 47; }).length / Math.max(1, forces.length);
    s.fortes = forces.filter(function (v) { return v > 65; }).length / Math.max(1, forces.length);
    s.mediane = liste.map(function (r) { return r.duree; }).sort(function (a, b) { return a - b; })[Math.floor(n / 2)];
    return s;
  };
})(typeof window !== 'undefined' ? window : globalThis);
