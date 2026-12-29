/**
 * 3_MiniJeux - v1.7 - 29/12/2026
 * L'assaut du donjon et la poursuite en bateau, avec les cerveaux de l'ordinateur. Aucun affichage ici.
 */
(function (monde) {
  var DR = monde.DR, borner = DR.borner;
  DR.versions['3_MiniJeux'] = '1.7';

  // Donjon : x de 340 à 940, y vers le haut, mât du drapeau tout en haut
  var MURG = 350, MURD = 930, SOMMET = 1330, HAUTE = 1850;
  var T = DR.Donjon = { MURG: MURG, MURD: MURD };
  T.creer = function (o) {
    var h = DR.tirage(o.graine), j = { temps: o.temps || 60, duree: o.temps || 60, sommet: o.capitale ? HAUTE : SOMMET, attaquant: o.attaquant, plateformes: [{ x: 640, y: 0, l: 580, type: 'sol' }], balanciers: [], rochers: [], effets: [], fini: null, t: 0, hasard: h };
    var x = 640, y = 0, n = 0, sens = h() < 0.5 ? -1 : 1;
    while (y < j.sommet - 130) {
      y += 98 + 10 * h();
      n++;
      if (n % 5 === 0) {
        j.plateformes.push({ x: 640, y: y, l: 420, type: 'palier' });
        x = 640;
        sens = -sens;
        continue;
      }
      x = borner(x + sens * (120 + 90 * h()), 450, 830);
      if (x <= 450 || x >= 830) sens = -sens;
      var mobile = n > 4 && h() < 0.4;
      j.plateformes.push({ x: x, x0: x, y: y, l: 150 - 25 * h(), type: mobile ? 'mobile' : 'bois', ampl: mobile ? 55 : 0, rythme: 0.8 + 0.5 * h(), phase: h() * 6 });
    }
    j.plateformes.push({ x: 640, y: j.sommet, l: 300, type: 'mat' });
    j.calme = !!o.calme;
    if (!o.calme) [560, 1040, 1500].filter(function (yb) { return yb < j.sommet - 200; }).forEach(function (yb, i) { j.balanciers.push({ x: 640, y: yb + 170, long: 170, phase: i * 2, ampl: 0.85, rythme: 1.5 + 0.2 * i }); });
    j.heros = { x: 640, y: 0, vx: 0, vy: 0, sol: true, sauts: 0, sonne: 0, tombe: 0, sens: 1, anim: 0, abri: 0 };
    j.gardien = { x: 640, recharge: 1, sens: 1 };
    j.vue = 0;
    return j;
  };
  function positions(j, t) {
    j.plateformes.forEach(function (p) { if (p.type === 'mobile') p.x = p.x0 + p.ampl * Math.sin(p.phase + t * p.rythme); });
    j.balanciers.forEach(function (b) {
      b.angle = b.ampl * Math.sin(b.phase + t * b.rythme);
      b.bx = b.x + b.long * Math.sin(b.angle);
      b.by = b.y - b.long * Math.cos(b.angle);
    });
  }
  function assommer(j, h, duree) {
    if (h.abri > 0) return;
    h.sonne = duree;
    h.abri = duree + 1.1;
    h.vy = Math.min(h.vy, 0);
    j.effets.push({ type: 'choc', x: h.x, y: h.y + 40 });
  }
  /** ordres : [attaquant, gardien] */
  T.avancer = function (j, ordres, dt) {
    if (j.fini) return;
    var h = j.heros, g = j.gardien, o = ordres[0] || {}, d = j.calme ? {} : ordres[1] || {};
    j.t += dt;
    j.temps = Math.max(0, j.temps - dt);
    var avant = j.plateformes.map(function (p) { return p.x; });
    positions(j, j.t);
    h.sonne = Math.max(0, h.sonne - dt);
    h.abri = Math.max(0, h.abri - dt);
    h.tombe = Math.max(0, h.tombe - dt);
    var x = h.sonne ? 0 : o.x || 0;
    h.vx += (x * 285 - h.vx) * Math.min(1, dt * (h.sol ? 14 : 8));
    if (Math.abs(x) > 0.2) h.sens = Math.sign(x);
    if (o.a && !h.sonne && h.sauts < 2) {
      h.vy = h.sauts ? 560 : 640;
      h.sauts++;
      h.sol = false;
      j.effets.push({ type: 'saut', x: h.x, y: h.y });
    }
    var y0 = h.y;
    h.vy -= 1700 * dt;
    h.vy = Math.max(h.vy, -820);
    h.x = borner(h.x + h.vx * dt, MURG + 16, MURD - 16);
    h.y += h.vy * dt;
    h.anim += Math.abs(h.vx) * dt / 18;
    var pose = false;
    j.plateformes.forEach(function (p, i) {
      if (h.vy > 0 || h.tombe && p.type !== 'palier' && p.type !== 'sol' || y0 < p.y - 2 || h.y > p.y || Math.abs(h.x - p.x) > p.l / 2 + 12) return;
      h.y = p.y;
      h.vy = 0;
      pose = true;
      h.x += p.x - avant[i];
      h.sur = i;
    });
    if (h.y < 0) {
      h.y = 0;
      h.vy = 0;
      pose = true;
    }
    if (pose && !h.sol) j.effets.push({ type: 'pas', x: h.x, y: h.y });
    if (pose) h.sauts = 0;
    else if (h.sol && !h.sauts) h.sauts = 1;
    h.sol = pose;
    j.vue += (borner(h.y - 190, 0, j.sommet - 430) - j.vue) * Math.min(1, dt * 5);
    j.balanciers.forEach(function (b) {
      var dx = h.x - b.bx, dy = h.y + 28 - b.by;
      if (dx * dx + dy * dy < 44 * 44 && h.abri <= 0) {
        assommer(j, h, 0.6);
        h.vx = Math.sign(dx || 1) * 380;
      }
    });
    // Le gardien, en haut de l'écran, lâche des rochers
    g.x = borner(g.x + (d.x || 0) * 390 * dt, MURG + 20, MURD - 20);
    if (Math.abs(d.x || 0) > 0.2) g.sens = Math.sign(d.x);
    g.recharge = Math.max(0, g.recharge - dt);
    if (d.a && !g.recharge) {
      g.recharge = 1.15;
      j.rochers.push({ x: g.x, y: j.vue + 560, vy: -260 });
      j.effets.push({ type: 'lache', x: g.x, y: j.vue + 560 });
    }
    j.rochers = j.rochers.filter(function (b) {
      b.vy -= 420 * dt;
      b.y += b.vy * dt;
      if (Math.abs(b.x - h.x) < 30 && b.y < h.y + 58 && b.y > h.y - 6) {
        if (h.abri <= 0) h.tombe = 0.32;
        assommer(j, h, 0.75);
        j.effets.push({ type: 'eclat', x: b.x, y: b.y });
        return false;
      }
      if (b.y > j.vue - 80) return true;
      return false;
    });
    if (h.sol && j.plateformes[h.sur] && j.plateformes[h.sur].type === 'mat' && h.y >= j.sommet && Math.abs(h.x - 640) < 70) {
      j.fini = { gagne: true };
      j.effets.push({ type: 'sommet', x: 640, y: j.sommet + 60 });
    } else if (!j.temps) j.fini = { gagne: false };
  };
  T.cerveauHeros = function (j, niveau, dt) {
    var h = j.heros, m = j.tete = j.tete || { t: 0 }, but = null, lent = [0.68, 0.5, 0.22][niveau];
    // En l'air, garder la même plateforme en vue jusqu'à l'atterrissage
    if (h.sol || !m.but || h.y < m.but.y - 230) {
      j.plateformes.forEach(function (p) { if (p.y > h.y + 20 && (!but || p.y < but.y)) but = p; });
      m.but = but;
    } else but = m.but;
    m.t -= dt;
    if (!but) return { x: borner((640 - h.x) / 30, -1, 1) };
    var dx = but.x - h.x, bord = Math.max(0, Math.abs(dx) - but.l / 2 + 20), o = { x: Math.abs(dx) > 14 ? Math.sign(dx) * Math.min(1, Math.abs(dx) / 50) : 0, a: false };
    if (h.sol) {
      if (bord < 125 && m.t <= 0) {
        o.a = true;
        m.t = lent + 0.25 + lent * j.hasard();
      } else if (bord < 60) m.t = Math.min(m.t, lent + 0.2);
    } else if (h.sauts < 2 && h.vy < 40 && h.y < but.y + 12) o.a = true;
    return o;
  };
  T.cerveauGardien = function (j, niveau, dt) {
    var g = j.gardien, h = j.heros, m = j.oeil = j.oeil || { t: 0, vise: 640 }, n = [[1.5, 190], [0.75, 95], [0.35, 40]][niveau];
    m.t -= dt;
    if (m.t <= 0) {
      m.t = n[0] * (0.6 + 0.8 * j.hasard());
      m.vise = h.x + h.vx * 0.5 + (j.hasard() - 0.5) * 2 * n[1];
      m.tire = true;
    }
    var dx = m.vise - g.x, o = { x: Math.abs(dx) > 14 ? Math.sign(dx) : 0, a: false };
    if (Math.abs(dx) < 30 && m.tire && !g.recharge) {
      o.a = true;
      m.tire = false;
    }
    return o;
  };

  // Poursuite : l'attaquant ramasse les coffres que perd le navire marchand adverse
  var V = DR.Poursuite = { DUREE: 32 };
  V.creer = function (o) {
    return { temps: V.DUREE, attaquant: o.attaquant, hasard: DR.tirage(o.graine), t: 0, coffres: [], recifs: [], fleches: [], effets: [], pris: 0, fini: null, chute: 0.6, ecueil: 2.5, drakkar: { x: 220, y: 360, vx: 0, vy: 0, sonne: 0, abri: 0, elan: 0, recharge: 0 }, marchand: { x: 1090, y: 300, vy: 0, recharge: 1.2 } };
  };
  /** ordres : [poursuivant, marchand] */
  V.avancer = function (j, ordres, dt) {
    if (j.fini) return;
    var b = j.drakkar, d = j.marchand, o = ordres[0] || {}, p = ordres[1] || {}, h = j.hasard;
    j.t += dt;
    j.temps = Math.max(0, j.temps - dt);
    ['sonne', 'abri', 'elan', 'recharge'].forEach(function (k) { b[k] = Math.max(0, b[k] - dt); });
    var x = b.sonne ? 0 : o.x || 0, y = b.sonne ? 0 : o.y || 0, n = Math.sqrt(x * x + y * y), vite = b.elan ? 620 : 330;
    if (n > 1) {
      x /= n;
      y /= n;
    }
    if (o.a && !b.recharge && !b.sonne) {
      b.elan = 0.32;
      b.recharge = 1.3;
      j.effets.push({ type: 'elan', x: b.x, y: b.y });
    }
    b.vx += (x * vite - b.vx) * Math.min(1, dt * 6);
    b.vy += (y * vite - b.vy) * Math.min(1, dt * 6);
    b.x = borner(b.x + b.vx * dt, 70, 930);
    b.y = borner(b.y + b.vy * dt, 110, 640);
    d.vy += ((p.y || 0) * 270 - d.vy) * Math.min(1, dt * 4);
    d.y = borner(d.y + d.vy * dt, 120, 600);
    d.recharge = Math.max(0, d.recharge - dt);
    if (p.a && !d.recharge) {
      d.recharge = 1.1;
      j.fleches.push({ x: d.x - 90, y: d.y + 30, y0: d.y + 30, t: 0 });
      j.effets.push({ type: 'fleche', x: d.x - 90, y: d.y });
    }
    j.chute -= dt;
    if (j.chute <= 0) {
      j.chute = 0.95 + 0.5 * h();
      j.coffres.push({ x: d.x - 70, y: d.y + 40, vx: -(190 + 110 * h()), vy: (h() - 0.5) * 210, t: h() * 6 });
      j.effets.push({ type: 'coffre', x: d.x - 70, y: d.y + 40 });
    }
    j.ecueil -= dt;
    if (j.ecueil <= 0) {
      j.ecueil = 3 + 1.6 * h();
      j.recifs.push({ x: 1380, y: 150 + 430 * h(), vx: -(150 + 60 * h()), t: 0 });
    }
    function cogner() {
      if (b.abri) return;
      b.sonne = 0.8;
      b.abri = 1.9;
      j.effets.push({ type: 'choc', x: b.x, y: b.y });
      if (!j.pris) return;
      j.pris--;
      j.effets.push({ type: 'perdu', x: b.x, y: b.y + 50 });
    }
    j.coffres = j.coffres.filter(function (s) {
      s.t += dt;
      s.x += s.vx * dt;
      s.y = borner(s.y + s.vy * dt + Math.sin(s.t * 3) * 26 * dt, 120, 650);
      s.vy *= Math.pow(0.35, dt);
      if (Math.abs(s.x - b.x) < 56 && Math.abs(s.y - b.y - 12) < 74 && !b.sonne) {
        j.pris++;
        j.effets.push({ type: 'pris', x: s.x, y: s.y });
        return false;
      }
      return s.x > -60;
    });
    j.recifs = j.recifs.filter(function (c) {
      c.t += dt;
      c.x += c.vx * dt;
      if (Math.abs(c.x - b.x) < 82 && Math.abs(c.y - b.y) < 66) cogner();
      return c.x > -160;
    });
    j.fleches = j.fleches.filter(function (a) {
      a.t += dt;
      a.x -= 440 * dt;
      a.y = a.y0 + Math.sin(a.t * 4) * 16;
      if (Math.abs(a.x - b.x) < 46 && Math.abs(a.y - b.y) < 60) {
        cogner();
        return false;
      }
      return a.x > -60;
    });
    if (!j.temps) j.fini = { coffres: j.pris };
  };
  V.cerveauDrakkar = function (j, niveau, dt) {
    var b = j.drakkar, m = j.tete = j.tete || { t: 0, x: 0, y: 0 };
    m.t -= dt;
    if (m.t > 0) return { x: m.x, y: m.y };
    m.t = [0.45, 0.2, 0.06][niveau];
    var but = null, max = -1e9, vx = 0, vy = 0;
    j.coffres.forEach(function (s) {
      var note = -Math.abs(s.x + s.vx * 0.5 - b.x) - 1.2 * Math.abs(s.y - b.y);
      if (s.x > 60 && note > max) {
        max = note;
        but = s;
      }
    });
    var tx = but ? but.x + but.vx * 0.4 : 420, ty = but ? but.y : 360;
    vx = (tx - b.x) / 70;
    vy = (ty - b.y) / 45;
    j.recifs.concat(j.fleches).forEach(function (c) {
      var dx = c.x - b.x, dy = c.y - b.y;
      if (dx > -90 && dx < 300 && Math.abs(dy) < 110) vy += (dy > 0 ? -1 : 1) * 2.2;
    });
    m.x = borner(vx, -1, 1);
    m.y = borner(vy, -1, 1);
    return { x: m.x, y: m.y, a: niveau > 0 && !!but && Math.abs(tx - b.x) + Math.abs(ty - b.y) > 330 };
  };
  V.cerveauMarchand = function (j, niveau, dt) {
    var d = j.marchand, b = j.drakkar, m = j.oeil = j.oeil || { t: 0, y: 0 };
    m.t -= dt;
    if (m.t <= 0) {
      m.t = [1.3, 0.6, 0.3][niveau];
      m.vise = b.y + (j.hasard() - 0.5) * [260, 130, 50][niveau];
      m.tire = j.hasard() < [0.45, 0.75, 1][niveau];
    }
    var dy = m.vise - d.y - 30, o = { y: Math.abs(dy) > 20 ? Math.sign(dy) : 0, a: m.tire && Math.abs(dy) < 40 };
    if (o.a) m.tire = false;
    return o;
  };

  /**
   * Défi de tir : chacun son tour, trois tirs sur la même cible. Le plus gros total gagne ; égalité : un tir de plus chacun.
   * Tout est compté depuis le centre de la cible. Le viseur se balance tout seul, le tireur le corrige.
   */
  var C = DR.Defi = { TIRS: 3, TEMPS: 9, VOL: 0.5, CERCLES: [[24, 10], [54, 8], [86, 6], [119, 4], [152, 2]] };
  var BALANCE = [15, 30, 44], VENTS = [0, 28, 52];
  C.points = function (x, y) {
    var d = Math.hypot(x, y), c = C.CERCLES.filter(function (k) { return d <= k[0]; })[0];
    return c ? c[1] : 0;
  };
  C.total = function (j, c) { return j.lances[c].reduce(function (s, l) { return s + l.points; }, 0); };
  /**
   * @param {Object} o attaquant : le camp qui défie et tire en premier, niveau (0 à 2), graine.
   *   À l'entraînement : seul (nombre de tirs, sans adversaire), mobile (la cible bouge), niveau -1 (ni vent ni tremblement)
   */
  C.creer = function (o) {
    var j = { attaquant: o.attaquant, tireur: o.attaquant, niveau: o.niveau, seul: !!o.seul, tirs: o.seul || C.TIRS, mobile: !!o.mobile, horloge: 0, hasard: DR.tirage(o.graine), lances: [[], []], effets: [], fini: null, depart: false, vent: 0 };
    souffler(j);
    viser(j);
    return j;
  };
  /** Le même vent pour les deux tireurs, à chaque manche. */
  function souffler(j) { j.vent = Math.round((VENTS[j.niveau] || 0) * (2 * j.hasard() - 1)); }
  function viser(j) {
    var a = j.hasard() * 6.28, r = 130 + 60 * j.hasard();
    j.phase = 'vise';
    j.t = 0;
    j.temps = j.duree = j.niveau < 0 ? 30 : C.TEMPS;
    j.b = { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.8 };
    j.phi = j.hasard() * 6.28;
    j.tete = null;
    balancer(j);
  }
  function balancer(j) {
    var k = BALANCE[j.niveau] || 0, t = j.t + j.phi;
    j.x = j.b.x + k * (Math.sin(t * 1.9) + 0.45 * Math.sin(t * 3.7));
    j.y = j.b.y + k * (Math.cos(t * 1.5) + 0.45 * Math.sin(t * 3.1 + 1));
  }
  /** Décalage de la cible mobile. */
  C.ecart = function (j) { return j.mobile ? 170 * Math.sin(j.horloge * [0.7, 0.9, 1.2, 1.6][j.niveau + 1]) : 0; };
  /** ordres : [vikings, anglais] ; seul celui du tireur compte. */
  C.avancer = function (j, ordres, dt) {
    if (j.fini) return;
    var o = ordres[j.tireur] || {}, l = j.lances[j.tireur], n;
    j.t += dt;
    j.horloge += dt;
    if (j.phase === 'vise') {
      j.temps = Math.max(0, j.temps - dt);
      j.b.x = borner(j.b.x + (o.x || 0) * 230 * dt, -300, 300);
      j.b.y = borner(j.b.y + (o.y || 0) * 230 * dt, -190, 190);
      balancer(j);
      if (!(o.a && j.t > 0.3) && j.temps > 0) return;
      j.phase = 'vol';
      j.t = 0;
      j.but = { x: j.x + j.vent, y: j.y };
      j.effets.push({ type: 'lance', camp: j.tireur });
      return;
    }
    if (j.phase === 'vol') {
      if (j.t < C.VOL) return;
      var bx = j.but.x - C.ecart(j);
      n = C.points(bx, j.but.y);
      l.push({ x: bx, y: j.but.y, points: n });
      j.phase = 'pause';
      j.t = 0;
      j.effets.push({ type: n ? 'plante' : 'rate', x: bx, y: j.but.y, n: n, camp: j.tireur });
      return;
    }
    if (j.t < 1.2) return;
    if (j.seul) {
      if (l.length >= j.tirs) j.fini = { gagnant: j.attaquant, totaux: [C.total(j, 0), C.total(j, 1)] };
      else {
        souffler(j);
        viser(j);
      }
      return;
    }
    if (j.tireur === j.attaquant) {
      j.tireur = 1 - j.attaquant;
      viser(j);
      return;
    }
    var a = C.total(j, 0), b = C.total(j, 1);
    n = l.length;
    if (n >= C.TIRS && a !== b) j.fini = { gagnant: a > b ? 0 : 1, totaux: [a, b] };
    else if (n >= C.TIRS + 3) {
      // Toujours à égalité : le dernier tir le plus près du centre l'emporte
      var d = j.lances.map(function (q) { return Math.hypot(q[n - 1].x, q[n - 1].y); });
      j.fini = { gagnant: d[0] < d[1] ? 0 : 1, totaux: [a, b] };
    } else {
      if (n >= C.TIRS) j.effets.push({ type: 'egalite' });
      j.depart = n >= C.TIRS;
      j.tireur = j.attaquant;
      souffler(j);
      viser(j);
    }
  };
  C.cerveau = function (j, niveau) {
    if (j.phase !== 'vise') return {};
    var h = j.hasard, m = j.tete;
    if (!m) {
      var r = [80, 46, 24][niveau] * Math.sqrt(-2 * Math.log(1 - 0.98 * h())), a = h() * 6.28;
      m = j.tete = { x: Math.cos(a) * r - j.vent * [0.4, 0.8, 1][niveau], y: Math.sin(a) * r, t: 1.3 + 1.1 * h() };
    }
    var dx = m.x - j.b.x, dy = m.y - j.b.y, d = Math.hypot(dx, dy), k = d > 40 ? 1 / d : 1 / 40;
    return { x: dx * k, y: dy * k, a: j.t > m.t && d < 12 };
  };
})(typeof window === 'undefined' ? globalThis : window);
