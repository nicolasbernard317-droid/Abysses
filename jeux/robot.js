/**
 * robot - v1.5 - 01/01/2027
 * Joueur automatique des jeux de la bibliothèque. Chargé par manette.js, seulement quand le robot est demandé.
 * Un pilote par jeu. Les sauvegardes sont en lecture seule pendant qu'il joue.
 */
(function () {
  var M = window.MesJeux, jeu = location.pathname.split('/')[1] || '';
  function borner(v, a, b) { return Math.max(a, Math.min(b, v)); }

  // Niveaux : temps entre deux décisions (s), distance vue, anticipation (s)
  var NIVEAU = { debutant: [0.42, 190, 0.45], moyen: [0.27, 270, 0.7], expert: [0, 9999, 1.05], aveugle: [0.3, 0, 0.2] }[window.niveauRobot || 'expert'];

  // Orbite Zéro : essaie 17 déplacements, imagine la seconde qui suit, garde le moins dangereux
  function piloterVaisseau() {
    var o = window.orbite, phaser = o.jeu, NIVEAUX = ['1-1', '1-2', '1-3', '1-4', '2-1', '2-2', '2-3', '2-4', '3-1', '3-2', '3-3', '3-4', '4-1', '4-2', '4-3', '4-4', '5-1', '5-2', '5-3', '5-4'];
    var rang = 0, attente = 0, avant = new Map(), relance = 0, ordre = { x: 0, y: 0, bombe: false, capacite: false }, DIRS = [[0, 0]];
    for (var k = 0; k < 8; k++) [1, 0.5].forEach(function (f) { DIRS.push([f * Math.cos(k * Math.PI / 4), f * Math.sin(k * Math.PI / 4)]); });
    function lancer() {
      o.lancer({ niveau: NIVEAUX[rang % NIVEAUX.length] });
      relance = 0;
      avant.clear();
    }
    function menaces(s, dt) {
      var l = [], suivant = new Map();
      s.balles.liste.forEach(function (b) { if (b.actif) l.push([b.img.x, b.img.y, b.vx, b.vy, b.rayon + s.vaisseau.rayon + 5]); });
      s.ennemis.liste.forEach(function (e) {
        if (!e.actif) return;
        var p = avant.get(e), x = e.img.x, y = e.img.y, vx = p && p.f === e.fiche ? (x - p.x) / dt : 0, vy = p && p.f === e.fiche ? (y - p.y) / dt : 60;
        if (Math.abs(vx) > 900 || Math.abs(vy) > 900) vx = vy = 0;
        suivant.set(e, { x: x, y: y, f: e.fiche });
        l.push([x, y, vx, vy, e.fiche.rayon * 0.75 + 20]);
      });
      avant = suivant;
      return l.filter(function (m) { return Math.abs(m[0] - s.vaisseau.x) < NIVEAU[1] && Math.abs(m[1] - s.vaisseau.y) < NIVEAU[1]; });
    }
    function decider(s, dt) {
      var l = menaces(s, dt);
      attente -= dt;
      if (attente > 0) return ordre;
      attente = NIVEAU[0] * (0.7 + 0.6 * Math.random());
      var v = s.vaisseau, vitesse = v.stats.vitesse, poutres = s.structures.liste.filter(function (p) { return p.actif; }), meilleur = 1e9, choix = DIRS[0], boss = s.boss && !s.boss.mort, but = 300, haut = 560, cible = 0;
      s.ennemis.liste.forEach(function (e) {
        if (!e.actif || e.fiche.roc || e.img.y < 0 || e.img.y > v.y - 60) return;
        var c = 1000 + e.img.y - Math.abs(e.img.x - v.x);
        if (c > cible) {
          cible = c;
          but = e.img.x;
        }
      });
      if (boss) but = s.boss.x === undefined ? 300 : s.boss.x;
      s.objets.liste.forEach(function (b) {
        if (b.actif && b.type !== 'credit' && b.img.y > 200) {
          but = b.img.x;
          haut = borner(b.img.y, 380, 640);
        }
      });
      DIRS.forEach(function (d) {
        var cout = 0, t, i, m, x, y, dx, dy, ecart, bas;
        for (t = 0.06; t < NIVEAU[2]; t += t < 0.4 ? 0.07 : 0.13) {
          x = borner(v.x + d[0] * vitesse * Math.min(t, 0.55), 18, 582);
          y = borner(v.y + d[1] * vitesse * Math.min(t, 0.55), 40, 690);
          for (i = 0; i < l.length; i++) {
            m = l[i];
            dx = m[0] + m[2] * t - x;
            dy = m[1] + m[3] * t - y;
            ecart = Math.sqrt(dx * dx + dy * dy) - m[4];
            if (ecart < 0) cout += 900 / (0.25 + t);
            else if (ecart < 34) cout += (34 - ecart) * 1.3 / (0.3 + t);
          }
          for (i = 0; i < poutres.length; i++) {
            m = poutres[i];
            bas = m.img.y + 62 * t;
            if (x > m.x - 22 && x < m.x + m.l + 22) {
              if (Math.abs(bas - y) < 42) cout += 900 / (0.25 + t);
              else if (bas < y && bas > y - 330) cout += 40;
            }
          }
          if (s.eruptions.actives && s.eruptions.brule(x, 20)) cout += 500 / (0.3 + t);
        }
        cout += Math.abs(x - but) * 0.16 + Math.abs(y - haut) * 0.14;
        if (cout < meilleur) {
          meilleur = cout;
          choix = d;
        }
      });
      ordre.x = choix[0];
      ordre.y = choix[1];
      ordre.capacite = meilleur > 900;
      ordre.bombe = meilleur > 2200 && v.bombes > 0 && !v.intouchable;
      return ordre;
    }
    phaser.events.on('prestep', function (t, d) {
      var s = phaser.scene.getScene('Jeu'), dt = borner(d / 1000, 0.004, 0.05);
      if (phaser.scene.isActive('Jeu') && s.vaisseau && s.vagues) {
        if (!s.termine) {
          o.controles.robot = decider(s, dt);
          relance = 0;
          return;
        }
        if (!relance) {
          if (s.vaisseau.vivant) rang++;
        }
      }
      o.controles.robot = null;
      relance += dt;
      if (relance > 6) lancer();
    });
    setTimeout(lancer, 1500);
  }

  // Super pain d'épices : explore la carte par des gestes simulés, en tire un itinéraire, puis le suit en évitant les ennemis
  function piloterPlateforme() {
    var phaser = window.jeu, NIVEAUX = ['1-1', '1-2', '1-3', '2-1', '2-2', '2-3', '3-1', '3-2', '3-3', '4-1', '4-2', '4-3'];
    var V = 140, SAUT = 372, MONTEE = 900, CHUTE = 1600, CHUTE_MAX = 430, PAS = 1 / 60, PIRE = 1e6;
    var rang = 0, relance = 0, boutons = [], plan = null, tPlan = 0, carte = null, chrono = 0, eau = 0, record = 0, tRecord = 0, hasard = 0, k;
    for (k = 0; k < 17; k++) boutons.push({ pressed: false, touched: false, value: 0 });
    function appuyer(i, oui) { boutons[i] = { pressed: !!oui, touched: !!oui, value: oui ? 1 : 0 }; }
    function lacher() { for (var i = 0; i < 17; i++) appuyer(i, false); }
    M.manetteVirtuelle({ id: 'Robot', index: 0, connected: true, mapping: 'standard', timestamp: 0, buttons: boutons, axes: [0, 0, 0, 0] });
    function lancer() {
      phaser.scene.getScenes(true).forEach(function (s) { phaser.scene.stop(s.scene.key); });
      phaser.scene.start('Niveau', { niveau: NIVEAUX[rang % NIVEAUX.length] });
      relance = chrono = record = tRecord = hasard = 0;
      plan = carte = null;
    }
    // Un geste : direction, instant du saut (9 = pas de saut), durée du saut tenu
    var GESTES = [{ d: 0, saut: 9, tenu: 0 }];
    [1, -1].forEach(function (d) {
      GESTES.push({ d: d, saut: 9, tenu: 0 });
      [0, 0.12, 0.24].forEach(function (q) { [0.03, 0.15, 0.45].forEach(function (t) { GESTES.push({ d: d, saut: q, tenu: t }); }); });
      // Sauter droit, puis se diriger : pour monter sur un rebord collé au mur
      GESTES.push({ d: d, saut: 0, tenu: 0.45, droit: 0.22 });
      // Foncer au sommet du saut, pour les grands trous
      GESTES.push({ d: d, saut: 0.15, tenu: 0.45, fonce: 0.55 });
      // Attendre un geyser, puis se diriger
      GESTES.push({ d: d, saut: 9, tenu: 0, geyser: true });
    });
    /** Ce qui porte ou propulse, en plus de la carte. À l'exploration, une dalle mobile couvre tout son trajet. */
    function decorDe(s, reel) {
      var a = s.attractions, l = s.planches.filter(function (p) { return !reel || p.etat !== 'tombe'; }).map(function (p) { return { x: p.x, y: p.zone.y - p.zone.height / 2, l: p.zone.width, vx: 0 }; });
      a.bouees.forEach(function (b) { if (!reel || !b.coulee) l.push({ x: b.x - 15, y: b.y0 - 8, l: 30, vx: 0 }); });
      a.dalles.forEach(function (d) {
        if (reel) l.push({ x: d.x - 27, y: d.y - 5, l: 54, vx: d.dx * Math.PI / d.duree * 1000 * Math.sin((s.time.now + d.decalage) / d.duree * Math.PI * 2) });
        else for (var i = 0; i <= 4; i++) l.push({ x: d.x0 - 27 + (d.dy ? d.dx * i / 4 : 0), y: d.y0 - 5 + d.dy * i / 4, l: 54 + (d.dy ? 0 : d.dx), vx: 0 });
      });
      return l;
    }
    var REBONDS = null;
    function rebondsDe(s) {
      return s.ressorts.map(function (e) { return { x: e.x, haut: e.haut, v: 650, l: 14 }; }).concat(s.attractions.parasols.map(function (e) { return { x: e.x, haut: e.haut + 3, v: 460, l: 15 }; }));
    }

    /** Déroule un geste depuis le sol jusqu'au prochain appui stable. */
    function simuler(s, x, y, vx, g, ennemis, planches, reel) {
      var a0 = s.attractions, fonce = 0, vy = 0, sol = true, bas = s.carte.heightInPixels, sauts = 0, pousse = false, emporte = false, coup = 0, bonus = 0, t, i, e, n = s.sol;
      function plein(px, py) {
        var c = n.getTileAtWorldXY(px, py);
        return !!c && c.collideDown;
      }
      if (g.geyser) {
        if (!a0.geysers.some(function (z) { return Math.abs(z.x - x) < 11 && Math.abs(z.basY - y) < 6; })) return { mort: true };
        vy = -520;
        pousse = true;
        sol = false;
        sauts = 3;
      }
      for (t = 0; t < 2.6; t += PAS) {
        if (sol && !sauts && t >= g.saut) {
          vy = -SAUT;
          sol = false;
          sauts = 1;
        }
        if (sauts === 1 && t > g.saut + g.tenu && vy < 0) {
          vy *= 0.45;
          sauts = 2;
        }
        var d = g.droit && t < g.droit ? 0 : g.d, but = d * V, a = (d ? sol ? 1100 : 800 : sol ? 1500 : 500) * PAS;
        vx += borner(but - vx, -a, a);
        vy = Math.min(CHUTE_MAX, vy + (vy < 0 && (sauts === 1 || pousse) ? MONTEE : CHUTE) * PAS);
        if (g.fonce && t >= g.fonce && !fonce && !sol) fonce = t + 0.17;
        if (fonce && t < fonce) {
          vx = g.d * 340;
          vy = 0;
        } else if (fonce && fonce < 90) {
          vx = g.d * 168;
          fonce = 99;
        }
        var nx = x + vx * PAS, bord = nx + (vx > 0 ? 6 : -6);
        if (vx && (plein(bord, y - 1) || plein(bord, y - 10) || plein(bord, y - 19))) vx = 0;
        else x = nx;
        var ny = y + vy * PAS, avantSol = sol;
        sol = false;
        if (vy >= 0) {
          var rangee = Math.floor(ny / 18), neuf = rangee > Math.floor((y - 0.01) / 18);
          for (i = -5; i <= 5 && !sol; i += 5) {
            var c = n.getTileAt(Math.floor((x + i) / 18), rangee);
            if (c && c.collideUp && (neuf || c.collideDown)) sol = true;
          }
          if (sol) ny = rangee * 18;
          else for (i = 0; i < planches.length; i++) {
            e = planches[i];
            var gauche = e.x + e.vx * t;
            if (x > gauche - 5 && x < gauche + e.l + 5 && y <= e.y + 1 && ny >= e.y - 0.5) {
              sol = true;
              ny = e.y;
            }
          }
          for (i = 0; i < REBONDS.length; i++) {
            e = REBONDS[i];
            if (vy > 0 && Math.abs(x - e.x) < e.l && ny >= e.haut - 4 && ny <= e.haut + 10 && !pousse) {
              vy = -e.v;
              pousse = true;
              sol = false;
              sauts = 3;
              ny = y;
            }
          }
          if (sol) vy = 0;
        } else if (plein(x - 5, ny - 20) || plein(x + 5, ny - 20)) {
          vy = 0;
          ny = y;
        }
        y = ny;
        // Toboggan ou tyrolienne : emporte jusqu'au bout. Liane : balance, puis élan vers la droite
        if (!sol && vy > -40 || a0.rails.length && vx) for (i = 0; i < a0.rails.length; i++) {
          e = a0.rails[i];
          if (x < e.minX || x > e.maxX || emporte) continue;
          var pt = a0.pointA(e, x), tyro = e.sorte === 'tyrolienne', bout = e.pts[e.pts.length - 1];
          if (!pt || pt.s > e.total * 0.35 || vx * (bout.x - e.pts[0].x) < 0) continue;
          if (tyro ? Math.abs(y - 26 - pt.y) < 9 : vy > -40 && y > pt.y - 6 && y < pt.y + 10) {
            emporte = true;
            x = bout.x;
            y = bout.y + (tyro ? 27 : 0);
            vx = 200 * (Math.sign(bout.x - e.pts[0].x) || 1);
            vy = tyro ? 60 : -120;
            t += e.total / 260;
            sol = false;
            sauts = 3;
          }
        }
        if (!sol && !emporte) for (i = 0; i < a0.lianes.length; i++) {
          e = a0.lianes[i];
          var cote = Math.abs(x - e.x - (reel ? Math.sin(e.angle) * (y - 24 - e.y) : 0)), prof = y - 24 - e.y;
          if (cote < 16 && prof > e.long * 0.45 && prof < e.long + 30) {
            emporte = true;
            x = e.x + Math.sin(0.6) * e.long;
            y = e.y + Math.cos(0.6) * e.long + 25;
            vx = 230;
            vy = -340;
            pousse = true;
            sauts = 3;
            t += 1.5;
          }
        }
        if (reel) for (i = 0; i < a0.pieges.length; i++) {
          e = a0.pieges[i];
          var phase = (s.time.now + t * 1000 + e.decalage) % 2600;
          if (!e.robot && phase > 1330 && Math.abs(x - e.x) < 13 && y > e.basY - 11 && y <= e.basY + 4) coup += 0.4;
        }
        if (y > bas - 4) return { mort: true, x: x, y: y, t: t, coup: coup, bonus: bonus };
        if (sol) for (i = -3; i <= 3; i += 6) {
          var q = n.getTileAtWorldXY(x + i, y - 4);
          if (q && q.properties && q.properties.pique) return { mort: true, x: x, y: y, t: t, coup: coup, bonus: bonus };
        }
        for (i = 0; i < ennemis.length; i++) {
          e = ennemis[i];
          var ex = e.x + e.vx * t, ey = e.y + e.vy * t;
          if (!e.vu && Math.abs(ex - x) < e.l + 9 && y > ey - e.h && y - 20 < ey + e.h) {
            e.vu = true;
            if (vy > 30 && y - (ey - e.h) < 11 && e.ecrasable) {
              bonus++;
              vy = -300;
              sol = false;
              sauts = 3;
            } else coup++;
          }
        }
        if (sol && (sauts || !avantSol || t > (g.d ? 0.12 : 0.25))) break;
      }
      return { mort: false, sol: sol, x: x, y: y, vx: vx, t: t, coup: coup, bonus: bonus };
    }
    function cle(x, y) { return Math.round(x / 9) + ',' + Math.round(y / 9); }

    /** Explore quelques points de plus. Vrai quand tout ce qui est accessible est connu. */
    function explorer(s, limite) {
      var c = carte, fin = performance.now() + limite;
      while (c.file.length && performance.now() < fin) {
        var n = c.points[c.file.shift()];
        for (var i = 1; i < GESTES.length; i++) {
          var r = simuler(s, n.x, n.y, 0, GESTES[i], [], c.planches, false);
          if (r.mort || !r.sol) continue;
          var q = cle(r.x, r.y);
          if (!c.points[q]) {
            c.points[q] = { x: r.x, y: r.y, vers: [], cout: PIRE, fait: true };
            c.file.push(q);
          }
          c.points[q].vers.push([n, r.t + 0.05 + (GESTES[i].geyser ? 2 : 0) + (GESTES[i].fonce ? 0.3 : 0)]);
        }
      }
      if (!c.file.length && !c.pret) calculer(s);
      return c.pret;
    }
    /** Temps restant jusqu'à l'arrivée, depuis chaque point connu ; à défaut d'arrivée accessible, le point le plus à droite. */
    function calculer(s) {
      var l = Object.keys(carte.points).map(function (q) { return carte.points[q]; }), arrivee = s.objetsTiled.filter(function (o) { return o.type === 'fin' || o.type === 'harmonie'; })[0], buts;
      l.forEach(function (p) { p.cout = PIRE; });
      buts = l.filter(function (p) { return arrivee && Math.abs(p.x - arrivee.x) < 16 && p.y > arrivee.y - 85 && p.y < arrivee.y + 10; });
      carte.complet = buts.length > 0;
      if (!buts.length) {
        var droite = l.reduce(function (m, p) { return Math.max(m, p.x); }, 0);
        buts = l.filter(function (p) { return p.x > droite - 12; });
      }
      buts.forEach(function (p) { p.cout = 0; });
      var file = buts.slice(), i = 0;
      while (i < file.length) {
        var p = file[i++];
        p.dedans = false;
        p.vers.forEach(function (v) {
          if (p.cout + v[1] < v[0].cout - 0.001) {
            v[0].cout = p.cout + v[1];
            if (!v[0].dedans) {
              v[0].dedans = true;
              file.push(v[0]);
            }
          }
        });
      }
      carte.pret = true;
    }
    function coutEn(x, y) {
      var m = PIRE, i, j, p, a = Math.round(x / 9), b = Math.round(y / 9);
      for (i = -1; i <= 1; i++) for (j = -1; j <= 1; j++) {
        p = carte.points[(a + i) + ',' + (b + j)];
        if (p) m = Math.min(m, p.cout + (i || j ? 0.12 : 0));
      }
      return m;
    }
    function choisir(s) {
      var h = s.heroine, b = h.body, mieux = 1e12, choix = GESTES[0];
      var proches = s.ennemis.getChildren().concat(s.bananes.getChildren(), s.attractions.rochers ? s.attractions.rochers.getChildren() : []).filter(function (e) { return e.active && e.vivant !== false && e.body && Math.abs(e.x - h.x) < 260 && !(e.etourdiJusque > s.time.now + 600); });
      var planches = decorDe(s, true);
      GESTES.forEach(function (g) {
        var r = simuler(s, b.center.x, b.bottom, b.velocity.x, g, proches.map(function (e) { return { x: e.body.center.x, y: e.body.center.y, vx: e.body.velocity.x, vy: e.body.velocity.y * (e.vivant === undefined ? 1 : 0), l: e.body.halfWidth, h: e.body.halfHeight, ecrasable: e.vivant !== undefined && e.ecrasable !== false }; }), planches, true);
        var c = r.mort ? PIRE * 2 : r.t + coutEn(r.x, r.y) + (r.sol ? 0 : 3) + (h.invincible ? 0 : r.coup * 6) - r.bonus * 0.3 + Math.random() * hasard;
        if (c < mieux) {
          mieux = c;
          choix = g;
        }
      });
      return choix;
    }
    phaser.events.on('prestep', function (t, d) {
      var dt = borner(d / 1000, 0.004, 0.05), s = phaser.scene.getScene('Niveau');
      if (phaser.scene.isActive('Niveau') && s.heroine && s.heroine.body && !s.fini) {
        var h = s.heroine;
        chrono += dt;
        if (!carte) {
          if (!h.auSol) return lacher();
          carte = { points: {}, file: [], pret: false, planches: decorDe(s, false), niveau: s.id };
          REBONDS = rebondsDe(s);
        }
        if (h.auSol && !carte.points[cle(h.x, h.basY)]) {
          carte.points[cle(h.x, h.basY)] = { x: h.x, y: h.basY, vers: [], cout: PIRE };
          carte.file.push(cle(h.x, h.basY));
          carte.pret = false;
        }
        if (!explorer(s, window.limiteRobot || 9)) return lacher();
        if (h.x > record + 12) {
          record = h.x;
          tRecord = hasard = 0;
        } else tRecord += dt;
        // Bloqué : un peu de hasard, de plus en plus fort
        if (tRecord > 6) {
          tRecord = 0;
          hasard = hasard > 6 ? 0 : hasard + 1.5;
        }
        if (chrono > 240) {
          rang++;
          lancer();
          return;
        }
        tPlan += dt;
        if (h.bloque || h.pilote || s.reapparition) {
          lacher();
          var liane = h.pilote && s.attractions.accroche;
          if (liane) {
            appuyer(15, liane.vitesse >= 0);
            appuyer(14, liane.vitesse < 0);
            // Lâcher en montant vers la droite, assez haut
            if (liane.angle > 0.5 && liane.vitesse > 0.3) {
              appuyer(0, true);
              appuyer(15, true);
            }
          }
          plan = h.pilote ? { d: 1, saut: 9, tenu: 0, vol: true } : null;
          tPlan = 0;
          return;
        }
        if (plan && plan.geyser && !h.auSol) plan = { d: plan.d, saut: 9, tenu: 0, vol: true };
        if (!plan || h.auSol && tPlan > (plan.saut < 9 ? plan.saut + 0.1 : plan.geyser ? 3.5 : plan.d ? 0.1 : 0.2) || tPlan > 3) {
          plan = h.auSol ? choisir(s) : { d: 1, saut: 9, tenu: 0 };
          tPlan = 0;
        }
        var dir = plan.geyser || plan.droit && tPlan < plan.droit ? 0 : plan.d;
        appuyer(1, plan.fonce && !h.auSol && tPlan >= plan.fonce && tPlan < plan.fonce + 0.1);
        appuyer(14, dir < 0);
        appuyer(15, dir > 0);
        appuyer(0, tPlan >= plan.saut && tPlan <= plan.saut + plan.tenu + 0.02);
        // Un jet d'eau étourdit l'ennemi qui arrive en face
        eau += dt;
        appuyer(2, eau % 0.5 < 0.08 && ((s.harmonie || s.rockstar) && record > s.carte.widthInPixels * 0.7 || s.ennemis.getChildren().some(function (e) { return e.active && e.vivant && (e.x - h.x) * h.dir > 0 && Math.abs(e.x - h.x) < 110 && Math.abs(e.y - h.y) < 30; })));
        return;
      }
      lacher();
      if (!relance && s.fini && chrono) {
        rang++;
      }
      relance += dt;
      if (relance > 5) lancer();
    });
    window.carteRobot = function () { return carte; };
    setTimeout(lancer, 1500);
  }

  // Abysses : le jeu a déjà son robot
  function piloterFlipper() {
    var bille = -1;
    document.getElementById('niveau').value = 'expert';
    document.getElementById('demo').click();
    setInterval(function () {
      var p = window.Flipper.vue();
      if (p.bille !== bille && bille > 0) M.noter('Bille ' + bille + ' : ' + p.score.toLocaleString('fr-FR') + ' points');
      bille = p.bille;
    }, 500);
  }

  // Les Deux Rives : une partie après l'autre, contre un adversaire moyen
  function piloterConquete() {
    var n = { debutant: 0, moyen: 1 }[window.niveauRobot];
    window.DeuxRives.robot([n === undefined ? 2 : n, 1]);
  }

  // Belote du café : une partie après l'autre, à la place du joueur
  function piloterBelote() {
    window.BeloteJeu.robot({ niveau: { debutant: 0, moyen: 2 }[window.niveauRobot] === undefined ? 3 : { debutant: 0, moyen: 2 }[window.niveauRobot] });
  }

  // Sudoku : le jeu sait se finir tout seul, du niveau 1 au niveau 10
  function piloterSudoku() {
    var n = { debutant: 0, moyen: 1 }[window.niveauRobot];
    window.SudokuJeu.robot({ niveau: n === undefined ? 2 : n });
  }

  // Mosaïque : tableaux et parties sans fin, à tour de rôle
  function piloterMosaique() {
    var n = { debutant: 0, moyen: 1, expert: 2 }[window.niveauRobot];
    window.MosaiqueJeu.robot({ niveau: n === undefined ? 2 : n });
  }

  // Bulles de Nacre : niveau après niveau, puis un tour de mode sans fin
  function piloterBulles() {
    var n = { debutant: 0, moyen: 1 }[window.niveauRobot];
    window.BullesJeu.robot({ niveau: n === undefined ? 2 : n });
  }

  if (window.DeuxRives) piloterConquete();
  else if (window.BeloteJeu) piloterBelote();
  else if (window.SudokuJeu) piloterSudoku();
  else if (window.BullesJeu) piloterBulles();
  else if (window.MosaiqueJeu) piloterMosaique();
  else if (jeu === 'orbite-zero' && window.orbite) piloterVaisseau();
  else if (window.Flipper) piloterFlipper();
  else if (window.jeu) piloterPlateforme();
})();
