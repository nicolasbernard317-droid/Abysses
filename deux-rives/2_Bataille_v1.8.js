/**
 * 2_Bataille - v1.8 - 29/12/2026
 * Bataille en direct : escouades, tirs, charges, rochers et cerveau de l'ordinateur. Aucun affichage ici.
 * Personne n'est blessé : un soldat découragé rentre chez lui.
 */
(function (monde) {
  var DR = monde.DR;
  DR.versions['2_Bataille'] = '1.8';
  var COMPO = { 1: [5, 2, 1], 2: [8, 4, 1], 3: [11, 6, 2] }, COURAGE = { tireur: 2, cavalier: 3, cata: 4 }, TYPES = ['tireur', 'cavalier', 'cata'];
  var HAUT = 215, BAS = 665, GAUCHE = 45, DROITE = 1235, DUREE = 80;
  var PORTEE_TIR = 440, VIE_CHEF = 5;
  // Cavaliers : vitesse au trot et en charge, durée et recharge de la charge, souplesse du virage (radians par seconde)
  var TROT = 235, CHARGE = 450, ELAN = 1.05, REPOS = 3.4, VIRAGE = 2.2, PLAT = 0.8, LAME = 2.4;
  // Catapulte : vitesse de la cible à l'appui puis quand on tient, recharge
  var CIBLE_LENTE = 230, CIBLE_VITE = 640, RECHARGE_CATA = 2.8;
  var MESURES = { portee: CHARGE * ELAN, plat: PLAT, zone: 84, zonePlate: 84 / 1.35 };
  // Dons des chefs : [à terre, en mer]. Réglés pour qu'un chef gagne environ deux fois sur trois contre une armée sans chef
  var SOLIDE = [0.04, 0.12], VITE = [0.96, 0.9];
  function borner(v, a, b) { return Math.max(a, Math.min(b, v)); }
  /** Hasard reproductible, pour retrouver le même terrain. */
  function tirage(graine) {
    var s = graine >>> 0 || 1;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  DR.tirage = tirage;
  DR.borner = borner;

  // Obstacles de la moitié gauche ; la droite est son reflet, pour rester juste
  var TERRAINS = {
    prairie: [['foin', 430, 300, 34], ['foin', 520, 520, 34], ['buisson', 350, 440, 24]],
    verger: [['arbre', 400, 290, 24], ['arbre', 520, 390, 24], ['arbre', 400, 500, 24], ['arbre', 560, 600, 24]],
    village: [['maison', 440, 320, 52], ['maison', 520, 570, 52], ['foin', 380, 480, 28]],
    marais: [['mare', 450, 340, 60], ['mare', 500, 560, 54], ['buisson', 570, 450, 24]],
    moulin: [['foin', 440, 290, 30], ['foin', 440, 590, 30], ['buisson', 520, 440, 24]]
  };

  var B = DR.Bataille = { COMPO: COMPO, COURAGE: COURAGE, MESURES: MESURES, DUREE: DUREE, TERRAINS: Object.keys(TERRAINS), HAUT: HAUT, BAS: BAS };
  /** Avantages donnés par des chefs : chance de ne rien sentir, et durée des recharges. */
  B.dons = function (chefs, mer) {
    function a(don) { return (chefs || []).some(function (k) { return DR.CHEFS[k].don === don; }); }
    return { solide: a('solide') ? SOLIDE[mer ? 1 : 0] : 0, vite: a('vite') ? VITE[mer ? 1 : 0] : 1 };
  };

  /**
   * Prépare une bataille. Le camp 0 est toujours à gauche.
   * @param {Object} o forces [gauche, droite], troupes [[tireurs, cavaliers, catapultes], …] à la place des forces, calme [camp : 'plots' ou 'paix'], temps, attaquant (0 ou 1), terrain, graine, aide [oui, non], chefs [[noms], [noms]]
   */
  B.creer = function (o) {
    var b = { temps: o.temps || DUREE, calme: o.calme || [], forces: o.forces, attaquant: o.attaquant, terrain: o.terrain, graine: o.graine, camps: [], tirs: [], rochers: [], obstacles: [], effets: [], fini: null, hasard: tirage(o.graine), aide: o.aide || [0, 0], t: 0 };
    TERRAINS[o.terrain].forEach(function (m) {
      b.obstacles.push({ type: m[0], x: m[1], y: m[2], r: m[3] }, { type: m[0], x: 1280 - m[1], y: m[2], r: m[3] });
    });
    if (o.terrain === 'moulin') b.obstacles.push({ type: 'moulin', x: 640, y: 420, r: 58 });
    [0, 1].forEach(function (c) {
      var sens = c ? -1 : 1, bord = c ? 1280 : 0, chefs = o.chefs && o.chefs[c] || [], camp = { escouades: [], actif: 0, sens: sens, depart: 0, attente: 0, dons: B.dons(chefs), chefs: chefs };
      (o.troupes ? o.troupes[c] : COMPO[o.forces[c]]).forEach(function (n, k) {
        var type = TYPES[k], esc = { type: type, camp: c, x: bord + sens * [225, 130, 75][k], y: 440, unites: [], recharge: k * 0.4, charge: 0, dir: sens, cible: { x: bord + sens * 595, y: 440 }, cap: { x: sens, y: 0 }, cote: sens, mene: false, tenu: 0, ordre: 0 };
        // Les chefs prennent la place de cavaliers, au milieu de la pointe
        var meneurs = type === 'cavalier' ? chefs : [], debut = Math.floor((n - meneurs.length) / 2);
        for (var i = 0; i < n; i++) {
          // Tireurs en groupe lâche, cavaliers en pointe, catapultes espacées
          var rang = i - (n - 1) / 2, col = i % 3, ligne = Math.floor(i / 3) - (Math.ceil(n / 3) - 1) / 2, ox = -sens * Math.abs(rang) * 26, oy = rang * (type === 'cata' ? 170 : 52);
          if (type === 'tireur') {
            ox = -sens * col * 38 + (b.hasard() - 0.5) * 16;
            oy = ligne * 66 + (col === 1 ? 26 : 0) + (b.hasard() - 0.5) * 14;
          }
          var u = { type: type, camp: c, ox: ox, oy: oy, vie: COURAGE[type], etat: 'ok', rang: rang, lame: 0.5, saut: 0, ax: 0, ay: 0, anim: b.hasard() * 6, tir: 0, coup: 0, sonne: 0, vx: 0, vy: 0, touches: [], sens: sens, touche: 0 };
          var chef = meneurs[i - debut];
          if (chef) {
            u.chef = chef;
            u.vie = VIE_CHEF;
          }
          camp.depart += u.vie;
          u.x = esc.x + u.ox;
          u.y = borner(esc.y + u.oy, HAUT, BAS);
          esc.unites.push(u);
        }
        camp.escouades.push(esc);
      });
      if (!camp.escouades[0].unites.length) suivante(camp);
      if (b.calme[c] === 'plots') planter(b, camp, bord, sens);
      b.camps.push(camp);
    });
    return b;
  };
  /** Plots : dispersés dans leur moitié du terrain, loin des obstacles. Ils ne bougent plus. */
  function planter(b, camp, bord, sens) {
    var poses = [];
    camp.depart = 0;
    camp.escouades.forEach(function (esc) {
      esc.unites.forEach(function (u) {
        var x, y, k = 0, mini = 92;
        do {
          x = bord + sens * (90 + 470 * b.hasard());
          y = HAUT + 40 + (BAS - HAUT - 60) * b.hasard();
          if (++k % 40 === 0) mini -= 12;
        } while (poses.some(function (p) { return Math.hypot(p[0] - x, (p[1] - y) * 1.4) < mini; }) || b.obstacles.some(function (o) { return Math.hypot(o.x - x, (o.y - y) * 1.5) < o.r + 44; }) && k < 400);
        poses.push([x, y]);
        u.x = x;
        u.y = y;
        u.plot = true;
        u.vie = u.type === 'cata' ? 2 : 1;
        camp.depart += u.vie;
      });
    });
  }
  B.vivants = function (b, c) {
    var l = [];
    b.camps[c].escouades.forEach(function (s) { s.unites.forEach(function (u) { if (u.etat === 'ok') l.push(u); }); });
    return l;
  };
  B.courage = function (b, c) { return B.vivants(b, c).reduce(function (s, u) { return s + u.vie; }, 0) / b.camps[c].depart; };
  /** Longueur des barres du haut : le courage de chaque camp, à la même échelle, celle du plus gros au départ. */
  B.barres = function (b) {
    var m = Math.max(b.camps[0].depart, b.camps[1].depart);
    return [0, 1].map(function (c) { return B.courage(b, c) * b.camps[c].depart / m; });
  };
  function debout(esc) { return esc.unites.filter(function (u) { return u.etat === 'ok'; }); }
  B.debout = debout;

  function toucher(b, u, degats, force) {
    if (u.etat !== 'ok') return;
    var solide = b.camps[u.camp].dons.solide;
    if (solide && b.hasard() < solide) {
      u.touche = 0.25;
      b.effets.push({ type: 'solide', x: u.x, y: u.y - 30, camp: u.camp });
      return;
    }
    u.vie -= degats;
    u.touche = 0.25;
    if (force) {
      u.vx += force[0];
      u.vy += force[1];
    }
    b.effets.push({ type: 'touche', x: u.x, y: u.y - 30, camp: u.camp });
    if (u.vie > 0) return;
    if (u.plot) {
      u.etat = 'parti';
      b.effets.push({ type: 'plot', x: u.x, y: u.y, camp: u.camp });
      return;
    }
    u.etat = 'fuite';
    u.sens = u.camp ? 1 : -1;
    b.effets.push({ type: 'fuite', x: u.x, y: u.y - 30, camp: u.camp });
  }
  function proche(liste, x, y) {
    var m = null, d = 1e9;
    liste.forEach(function (u) {
      var e = Math.abs(u.x - x) + 1.6 * Math.abs(u.y - y);
      if (e < d) {
        d = e;
        m = u;
      }
    });
    return m;
  }
  B.proche = proche;

  /** Tir à distance, ou coup de hache et d'épée quand l'ennemi est au contact. */
  function tirer(b, esc, ennemis) {
    var touche = 0;
    debout(esc).forEach(function (u, i) {
      var cible = proche(ennemis, u.x, u.y);
      if (cible && Math.abs(cible.x - u.x) < 62 && Math.abs(cible.y - u.y) < 40) {
        u.sens = Math.sign(cible.x - u.x) || u.sens;
        u.coup = 0.3;
        toucher(b, cible, 1, [u.sens * 150, 0]);
        b.effets.push({ type: 'coup', x: (u.x + cible.x) / 2, y: u.y - 32 });
        return;
      }
      var sens = cible && Math.abs(cible.x - u.x) > 8 ? Math.sign(cible.x - u.x) : u.sens, vy = 0;
      if (cible && Math.abs(cible.x - u.x) < PORTEE_TIR) vy = borner((cible.y - u.y) / Math.max(60, Math.abs(cible.x - u.x)), -0.2, 0.2);
      u.sens = sens;
      u.tir = 0.3 + i * 0.02;
      b.tirs.push({ camp: esc.camp, x: u.x + sens * 24, y: u.y, vx: sens * 620, vy: vy * 620 + (b.hasard() - 0.5) * 40, reste: PORTEE_TIR, retard: (i % 5) * 0.04 });
      touche++;
    });
    if (touche) b.effets.push({ type: 'tir', x: esc.x, y: esc.y, n: touche });
  }
  function vol(d) { return 0.65 + d / 1500; }
  /** Où tombe le rocher de la catapulte numéro i : deux catapultes couvrent une zone un peu plus haute. */
  function impact(esc, i, n) { return { x: borner(esc.cible.x, 20, 1260), y: borner(esc.cible.y + (i - (n - 1) / 2) * 56, HAUT, BAS) }; }
  B.impacts = function (esc) {
    var l = debout(esc);
    return l.map(function (u, i) { return impact(esc, i, l.length); });
  };
  function lancer(b, esc, erreur) {
    var l = debout(esc);
    l.forEach(function (u, i) {
      var p = impact(esc, i, l.length), x = borner(p.x + (b.hasard() - 0.5) * erreur, 20, 1260), y = borner(p.y + (b.hasard() - 0.5) * erreur * 0.6, HAUT, BAS);
      u.tir = 0.5;
      b.rochers.push({ camp: esc.camp, x0: u.x, y0: u.y, x: x, y: y, t: 0, vol: vol(Math.abs(x - u.x)) });
      b.effets.push({ type: 'catapulte', x: u.x, y: u.y });
    });
  }
  /** Milieu du groupe d'ennemis le plus serré, ou du plus proche d'un point. */
  function groupe(ennemis, point) {
    var m = null, max = -1e9;
    ennemis.forEach(function (u) {
      var l = ennemis.filter(function (v) { return Math.abs(v.x - u.x) < 80 && Math.abs(v.y - u.y) < 60; }), note = l.length;
      if (point) note -= Math.sqrt(Math.pow(u.x - point.x, 2) + Math.pow(u.y - point.y, 2)) / 30;
      if (note <= max) return;
      max = note;
      m = { x: 0, y: 0, ax: 0, ay: 0 };
      l.forEach(function (v) { ['x', 'y', 'ax', 'ay'].forEach(function (k) { m[k] += v[k] / l.length; }); });
    });
    return m;
  }
  /**
   * La croix déplace la cible partout sur le terrain ; les catapultes ne bougent pas.
   * Pour un joueur : la cible commence sur un groupe ennemi, et le suit quand on lâche la croix.
   */
  function viser(esc, o, x, y, n, ennemis, dt) {
    var c = esc.cible, g;
    if (o.aimant && !esc.mene && ennemis.length) {
      g = groupe(ennemis);
      c.x = g.x;
      c.y = g.y;
    }
    if (n > 0.2) {
      esc.tenu += dt;
      var v = CIBLE_LENTE + (CIBLE_VITE - CIBLE_LENTE) * Math.min(1, esc.tenu / 0.45);
      c.x += x * v * dt;
      c.y += y * v * PLAT * dt;
    } else {
      esc.tenu = 0;
      g = o.aimant && ennemis.length ? groupe(ennemis, c) : null;
      if (g) {
        var d = vol(Math.abs(g.x - esc.x)) * 0.7, ex = g.x + g.ax * d - c.x, ey = g.y + g.ay * d - c.y, e = Math.sqrt(ex * ex + ey * ey);
        if (e < 130 && e > 1) {
          c.x += ex / e * Math.min(e, 260 * dt);
          c.y += ey / e * Math.min(e, 260 * dt);
        }
      }
    }
    c.x = borner(c.x, 30, 1250);
    c.y = borner(c.y, HAUT, BAS);
    esc.dir = Math.sign(c.x - esc.x) || esc.dir;
  }
  /** Tourne le cap vers une direction, sans dépasser un angle. */
  function tourner(esc, x, y, max) {
    var a = Math.atan2(esc.cap.y, esc.cap.x), d = Math.atan2(y, x) - a;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    a += borner(d, -max, max);
    esc.cap = { x: Math.cos(a), y: Math.sin(a) };
  }
  /** Ennemi à portée de charge le mieux placé devant la direction donnée ; ouverture : cosinus de l'angle permis. */
  function devant(esc, ennemis, x, y, ouverture) {
    var m = null, max = -1e9;
    ennemis.forEach(function (u) {
      var ex = u.x - esc.x, ey = (u.y - esc.y) / PLAT, d = Math.sqrt(ex * ex + ey * ey) || 1, face = (ex * x + ey * y) / d;
      if (d > MESURES.portee + 60 || face < ouverture) return;
      var note = face * 3 - d / 300;
      if (note > max) {
        max = note;
        m = { x: ex / d, y: ey / d };
      }
    });
    return m;
  }
  /** Cavaliers : la croix les dirige, A charge dans cette direction, et la croix fait encore tourner pendant la charge. */
  function chevaucher(esc, o, x, y, n, ennemis, dt) {
    var p;
    if (esc.charge > 0) {
      esc.charge -= dt;
      if (n > 0.3) tourner(esc, x / n, y / n, VIRAGE * dt);
      else if (o && o.aimant && (p = devant(esc, ennemis, esc.cap.x, esc.cap.y, 0.7))) tourner(esc, p.x, p.y, 0.8 * dt);
      esc.x += esc.cap.x * CHARGE * dt;
      esc.y += esc.cap.y * CHARGE * PLAT * dt;
      if (esc.charge <= 0 || esc.x < GAUCHE + 10 || esc.x > DROITE - 10) esc.charge = 0;
    } else {
      esc.x += x * TROT * dt;
      esc.y += y * TROT * PLAT * dt;
      if (esc.montre) {
        // Direction montrée du doigt : on la garde jusqu'au départ
        n = 0;
      } else if (n > 0.3) {
        esc.cap = { x: x / n, y: y / n };
        p = o && o.aimant ? devant(esc, ennemis, esc.cap.x, esc.cap.y, 0.88) : null;
        if (p) esc.cap = p;
      } else if (ennemis.length) {
        p = proche(ennemis, esc.x, esc.y);
        var ex = p.x - esc.x, ey = (p.y - esc.y) / PLAT, d = Math.sqrt(ex * ex + ey * ey) || 1;
        esc.cap = { x: ex / d, y: ey / d };
      }
      if (Math.abs(esc.cap.x) > 0.25) esc.cote = Math.sign(esc.cap.x);
    }
    if (Math.abs(esc.cap.x) > 0.1) esc.dir = Math.sign(esc.cap.x);
    // La pointe se tourne vers la charge ; au trot, elle regarde simplement à gauche ou à droite
    var fx = esc.charge > 0 ? esc.cap.x : esc.cote, fy = esc.charge > 0 ? esc.cap.y : 0;
    esc.unites.forEach(function (u) {
      u.ox = -fx * Math.abs(u.rang) * 26 - fy * esc.cote * u.rang * 46;
      u.oy = (-fy * Math.abs(u.rang) * 26 + fx * esc.cote * u.rang * 46) * PLAT;
    });
  }
  /** Le joueur passe à l'escouade suivante encore debout. */
  function suivante(camp) {
    for (var i = 1; i <= 3; i++) {
      var k = (camp.actif + i) % 3;
      if (debout(camp.escouades[k]).length) {
        camp.actif = k;
        return;
      }
    }
  }

  /**
   * Une étape de jeu. ordres : [{x, y, a, b, aimant}, {…}], a et b vrais seulement à l'appui.
   * point : endroit du terrain touché ou cliqué.
   * aimant : aide à la visée, pour les joueurs seulement.
   */
  B.avancer = function (b, ordres, dt) {
    if (b.fini) return;
    b.t += dt;
    b.temps = Math.max(0, b.temps - dt);
    var vivants = [B.vivants(b, 0), B.vivants(b, 1)];
    b.camps.forEach(function (camp, c) {
      var o = ordres[c] || {}, ennemis = vivants[1 - c];
      if (b.calme[c] === 'plots') return;
      if (b.calme[c]) o = { x: o.x, y: o.y, b: o.b };
      if (o.b) {
        suivante(camp);
        b.effets.push({ type: 'choix', camp: c });
      }
      if (!debout(camp.escouades[camp.actif]).length) suivante(camp);
      camp.escouades.forEach(function (esc, k) { conduire(b, camp, esc, k === camp.actif ? o : null, ennemis, dt); });
    });
    b.camps.forEach(function (camp) { camp.escouades.forEach(function (esc) { esc.unites.forEach(function (u) { bougerUnite(b, esc, u, dt); }); }); });
    volerTirs(b, vivants, dt);
    var n = [B.vivants(b, 0).length, B.vivants(b, 1).length];
    if (!n[0] || !n[1] || b.temps <= 0) {
      var ca = B.courage(b, 0) * b.camps[0].depart, cb = B.courage(b, 1) * b.camps[1].depart, g = ca === cb ? 1 - b.attaquant : ca > cb ? 0 : 1;
      b.fini = { gagnant: g, reste: Math.max(1, Math.ceil(b.forces[g] * B.courage(b, g) - 0.12)), horloge: n[0] > 0 && n[1] > 0 };
    }
  };
  /** Le joueur touche un endroit du terrain : la catapulte le vise, les cavaliers chargent vers lui, dès que c'est prêt. */
  function montrer(esc, p) {
    if (esc.type === 'tireur' || esc.charge > 0) return;
    if (esc.type === 'cata') esc.cible = { x: borner(p.x, 30, 1250), y: borner(p.y, HAUT, BAS) };
    else {
      if (esc.recharge > 0.6) return;
      var ex = p.x - esc.x, ey = (p.y - esc.y) / PLAT, d = Math.sqrt(ex * ex + ey * ey);
      if (d < 20) return;
      esc.cap = { x: ex / d, y: ey / d };
    }
    esc.montre = true;
  }
  function conduire(b, camp, esc, o, ennemis, dt) {
    var c = esc.camp, l = debout(esc), vite = camp.dons.vite;
    esc.recharge = Math.max(0, esc.recharge - dt);
    if (!l.length) return;
    if (b.calme[c] && !o) {
      // Une troupe paisible se promène
      esc.x = borner(esc.x + Math.sin(b.t * 0.5 + esc.type.length * 2) * 60 * dt, GAUCHE, DROITE);
      esc.y = borner(esc.y + Math.cos(b.t * 0.7 + esc.type.length) * 70 * dt, HAUT + 60, BAS - 60);
      return;
    }
    var x = o ? o.x || 0 : 0, y = o ? o.y || 0 : 0, n = Math.sqrt(x * x + y * y), vitesse = 105;
    if (n > 1) {
      x /= n;
      y /= n;
    }
    var hautes = Math.min.apply(null, l.map(function (u) { return u.oy; })), basses = Math.max.apply(null, l.map(function (u) { return u.oy; }));
    if (esc.type === 'cata') {
      if (o) viser(esc, o, x, y, Math.min(1, n), ennemis, dt);
      else esc.tenu = 0;
    } else if (esc.type === 'cavalier') {
      chevaucher(esc, o, x, y, Math.min(1, n), ennemis, dt);
    } else {
      esc.x += x * vitesse * dt;
      esc.y += y * vitesse * dt;
      if (Math.abs(x) > 0.3) esc.dir = Math.sign(x);
      else if (ennemis.length) {
        var p = proche(ennemis, esc.x, esc.y);
        esc.dir = Math.sign(p.x - esc.x) || esc.dir;
      }
    }
    if (o && o.point) montrer(esc, o.point);
    var montre = !!esc.montre && !esc.recharge;
    if (!o || montre) esc.montre = false;
    esc.mene = !!o;
    esc.x = borner(esc.x, GAUCHE, DROITE);
    esc.y = borner(esc.y, HAUT - Math.max(-60, Math.min(0, hautes)) * 0.6, BAS - Math.min(60, Math.max(0, basses)) * 0.6);
    if (o && (o.a || montre) && !esc.recharge) {
      if (esc.type === 'tireur') {
        tirer(b, esc, ennemis);
        esc.recharge = 1.25 * vite;
      } else if (esc.type === 'cata') {
        lancer(b, esc, 14);
        esc.recharge = RECHARGE_CATA * vite;
      } else {
        // Le cap est déjà bon : vers la croix, ou vers l'ennemi le plus proche
        esc.charge = ELAN;
        esc.recharge = (ELAN + REPOS) * vite;
        l.forEach(function (u) { u.touches = []; });
        b.effets.push({ type: 'charge', x: esc.x, y: esc.y });
      }
    } else if (!o && !esc.recharge && ennemis.length) {
      // Une escouade laissée seule se défend, plus lentement
      var cible = proche(ennemis, esc.x, esc.y), lent = [1, 0.7, 0.55][b.aide[c]] || 1;
      if (esc.type === 'tireur' && Math.abs(cible.x - esc.x) < PORTEE_TIR - 30 && Math.abs(cible.y - esc.y) < 130) {
        tirer(b, esc, ennemis);
        esc.recharge = 2.7 * lent * vite;
      } else if (esc.type === 'cata') {
        esc.cible = { x: cible.x, y: cible.y };
        esc.dir = Math.sign(cible.x - esc.x) || esc.dir;
        lancer(b, esc, 300);
        esc.recharge = 6.5 * lent * vite;
      }
    }
  }
  function bougerUnite(b, esc, u, dt) {
    u.tir = Math.max(0, u.tir - dt);
    u.coup = Math.max(0, u.coup - dt);
    u.touche = Math.max(0, u.touche - dt);
    u.saut = Math.max(0, u.saut - dt);
    if (u.etat === 'parti' || u.plot) return;
    if (u.etat === 'fuite') {
      u.x += u.sens * 260 * dt;
      u.anim += dt * 16;
      if (u.x < -70 || u.x > 1350) u.etat = 'parti';
      return;
    }
    u.x += u.vx * dt;
    u.y += u.vy * dt;
    u.vx *= Math.pow(0.004, dt);
    u.vy *= Math.pow(0.004, dt);
    if (u.sonne > 0) {
      u.sonne -= dt;
      return;
    }
    var charge = esc.charge > 0, bx = esc.x + u.ox, by = borner(esc.y + u.oy, HAUT, BAS), dx = bx - u.x, dy = by - u.y, d = Math.sqrt(dx * dx + dy * dy), max = (charge ? 640 : { tireur: 135, cavalier: 330, cata: 90 }[u.type]) * dt, avantX = u.x, avantY = u.y;
    if (d > 1.5) {
      var k = Math.min(1, max / d);
      u.x += dx * k;
      u.y += dy * k;
      u.anim += dt * (charge ? 20 : 11);
    }
    if (d > 6 && Math.abs(dx) > 3 && !u.tir && !u.coup) u.sens = Math.sign(dx);
    else if (!u.tir && !u.coup) u.sens = esc.dir;
    b.obstacles.forEach(function (ob) {
      if (ob.type === 'mare') return;
      var ex = u.x - ob.x, ey = (u.y - ob.y) * 1.5, r = ob.r + 14, e = Math.sqrt(ex * ex + ey * ey);
      if (e >= r) return;
      if (charge && u.type === 'cavalier') {
        // Un cheval au galop saute le foin et les buissons ; il ne se cogne que de face, contre un mur ou un arbre
        if (ob.type === 'foin' || ob.type === 'buisson') {
          u.saut = Math.max(u.saut, 0.22);
          return;
        }
        if (Math.abs(ex * esc.cap.y - ey * esc.cap.x) > ob.r * 0.6 || ex * esc.cap.x + ey * esc.cap.y > 0) {
          e = e || 1;
          u.x = ob.x + ex / e * r;
          u.y = ob.y + ey / e * r / 1.5;
          return;
        }
        u.sonne = 0.7;
        u.vx = -esc.cap.x * 200;
        u.vy = -esc.cap.y * 120;
        b.effets.push({ type: 'choc', x: u.x, y: u.y - 30 });
      }
      e = e || 1;
      u.x = ob.x + ex / e * r;
      u.y = ob.y + ey / e * r / 1.5 + (Math.abs(ey) < 6 ? (u.oy < 0 ? -1 : 1) * 60 * dt : 0);
    });
    u.x = borner(u.x, 12, 1268);
    u.y = borner(u.y, HAUT - 10, BAS + 10);
    // Allure, pour que la cible de la catapulte devance un groupe qui marche
    u.ax += ((u.x - avantX) / dt - u.ax) * Math.min(1, dt * 5);
    u.ay += ((u.y - avantY) / dt - u.ay) * Math.min(1, dt * 5);
    if (u.type !== 'cavalier') return;
    if (!charge) {
      sabrer(b, u, dt);
      return;
    }
    B.vivants(b, 1 - u.camp).forEach(function (v) {
      if (Math.abs(v.x - u.x) > 34 || Math.abs(v.y - u.y) > 26 || u.touches.indexOf(v) >= 0) return;
      u.touches.push(v);
      if (v.type === 'cavalier') toucher(b, u, 1, [-esc.cap.x * 180, -esc.cap.y * 110]);
      toucher(b, v, v.type === 'cavalier' ? 1 : 2, [esc.cap.x * 260, esc.cap.y * 160 + (b.hasard() - 0.5) * 160]);
    });
  }
  /** Entre deux charges, un cavalier donne tout seul un coup d'épée à l'ennemi collé à lui. */
  function sabrer(b, u, dt) {
    u.lame -= dt;
    if (u.lame > 0 || b.calme[u.camp]) return;
    var v = B.vivants(b, 1 - u.camp).filter(function (e) { return Math.abs(e.x - u.x) < 60 && Math.abs(e.y - u.y) < 40; })[0];
    if (!v) return;
    u.lame = LAME;
    u.sens = Math.sign(v.x - u.x) || u.sens;
    u.coup = 0.3;
    toucher(b, v, 1, [u.sens * 120, 0]);
    b.effets.push({ type: 'coup', x: (u.x + v.x) / 2, y: u.y - 32 });
  }
  function volerTirs(b, vivants, dt) {
    b.tirs = b.tirs.filter(function (t) {
      if (t.retard > 0) {
        t.retard -= dt;
        return true;
      }
      t.x += t.vx * dt;
      t.y += t.vy * dt;
      t.reste -= Math.abs(t.vx) * dt;
      if (t.reste <= 0) return false;
      if (b.obstacles.some(function (o) { return o.type !== 'mare' && Math.abs(o.x - t.x) < o.r && Math.abs(o.y - t.y) < o.r * 0.62; })) {
        b.effets.push({ type: 'poc', x: t.x, y: t.y - 28 });
        return false;
      }
      var u = vivants[1 - t.camp].filter(function (v) { return v.etat === 'ok' && Math.abs(v.x - t.x) < 18 && Math.abs(v.y - t.y) < 21; })[0];
      if (!u) return true;
      toucher(b, u, 1, [Math.sign(t.vx) * 60, 0]);
      return false;
    });
    b.rochers = b.rochers.filter(function (p) {
      p.t += dt;
      if (p.t < p.vol) return true;
      b.effets.push({ type: 'splash', x: p.x, y: p.y });
      vivants[1 - p.camp].forEach(function (u) {
        var dx = u.x - p.x, dy = (u.y - p.y) * 1.35, d = Math.sqrt(dx * dx + dy * dy);
        if (d < 84) toucher(b, u, d < 48 ? 2 : 1, [dx * 4, dy * 3]);
      });
      return false;
    });
  }

  // Cerveau : temps entre deux décisions, erreur de visée, patience avant de changer d'escouade
  var NIVEAUX = [[0.85, 130, 3.8], [0.4, 60, 2.6], [0.16, 22, 1.7]];
  B.NIVEAUX = NIVEAUX;
  /** Ordres de l'ordinateur pour un camp, avec les mêmes moyens qu'un joueur. */
  B.cerveau = function (b, c, niveau, dt) {
    var camp = b.camps[c], m = camp.cerveau = camp.cerveau || { t: 0, garde: 0, veut: 0, x: 0, y: 0, ecart: 0, change: 0 }, n = NIVEAUX[niveau], o = { x: m.x, y: m.y, a: false, b: false };
    var ennemis = B.vivants(b, 1 - c), esc = camp.escouades[camp.actif];
    m.t -= dt;
    m.garde -= dt;
    m.change -= dt;
    if (!ennemis.length) return o;
    if (m.garde <= 0) {
      m.garde = n[2] * (0.7 + 0.6 * b.hasard());
      m.ecart = (b.hasard() - 0.5) * 2 * n[1];
      var notes = camp.escouades.map(function (s) {
        if (!debout(s).length) return -9;
        var p = proche(ennemis, s.x, s.y), d = Math.abs(p.x - s.x);
        return b.hasard() * 1.1 + (s.recharge < 0.5 ? 0.8 : 0) + (s.type === 'tireur' ? 1 : s.type === 'cavalier' ? (d < 560 ? 1 : 0.2) : 0.7);
      });
      m.veut = notes.indexOf(Math.max.apply(null, notes));
    }
    if (camp.actif !== m.veut && debout(camp.escouades[m.veut]).length && !(esc.charge > 0)) {
      if (m.change <= 0) {
        o.b = true;
        m.change = 0.18;
      }
      return { x: 0, y: 0, a: false, b: o.b };
    }
    if (m.t > 0) return o;
    m.t = n[0] * (0.7 + 0.6 * b.hasard());
    m.x = m.y = 0;
    if (esc.type === 'cata') {
      var amas = groupe(ennemis), ex = amas.x + m.ecart - esc.cible.x, ey = amas.y + m.ecart * 0.5 - esc.cible.y;
      m.x = Math.abs(ex) > 25 ? Math.sign(ex) * Math.min(1, Math.abs(ex) / (450 * m.t)) : 0;
      m.y = Math.abs(ey) > 25 ? Math.sign(ey) * Math.min(1, Math.abs(ey) / (360 * m.t)) : 0;
      if (!esc.recharge && Math.abs(ex) < 60 && Math.abs(ey) < 60) o.a = true;
    } else {
      var cible = proche(ennemis, esc.x, esc.y), dx = cible.x - esc.x, dy = cible.y - esc.y + m.ecart * 0.4, sens = Math.sign(dx) || camp.sens;
      if (esc.type === 'tireur') {
        var ecart = Math.abs(dx) - 345;
        m.x = Math.abs(ecart) > 40 ? sens * Math.sign(ecart) : 0;
        m.y = borner(dy / 60, -1, 1);
        if (!esc.recharge && Math.abs(dx) < PORTEE_TIR - 20 && Math.abs(dy) < 110) o.a = true;
      } else if (esc.charge > 0) {
        m.x = m.y = 0;
      } else if (esc.recharge > 0.3) {
        m.x = Math.abs(dx) < 330 ? -sens : 0;
        m.y = borner(dy / 50, -1, 1);
      } else {
        m.x = Math.abs(dx) > 420 ? sens : 0;
        m.y = borner(dy / 40, -1, 1);
        var loin = Math.sqrt(dx * dx + dy * dy) || 1;
        if (!esc.recharge && loin < 440) {
          o.a = true;
          m.x = dx / loin;
          m.y = borner(dy / PLAT / loin, -1, 1);
        }
      }
    }
    o.x = m.x;
    o.y = m.y;
    return o;
  };
})(typeof window === 'undefined' ? globalThis : window);
