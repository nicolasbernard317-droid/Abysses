/**
 * 8_Naval - v1.7 - 29/12/2026
 * Bataille navale : flottes de 1 à 3 navires, jusqu'à 5 à l'entraînement, volées enflammées, éperon et récifs. Aucun affichage ici.
 */
(function (monde) {
  var DR = monde.DR, borner = DR.borner;
  DR.versions['8_Naval'] = '1.7';
  var N = DR.Naval = { DUREE: 80, VIE: 15 }, HAUT = 250, BAS = 655, PORTEE = 470;

  /** Le camp 0 est toujours à gauche. forces : navires de chaque camp, chefs : [[noms], [noms]]. */
  N.creer = function (o) {
    var h = DR.tirage(o.graine), b = { temps: o.temps || N.DUREE, calme: o.calme || [], t: 0, forces: o.forces, attaquant: o.attaquant, aide: o.aide || [0, 0], dons: [0, 1].map(function (c) { return DR.Bataille.dons(o.chefs && o.chefs[c], true); }), navires: [], recifs: [], tirs: [], effets: [], tete: [null, null], fini: null, hasard: h, cerveaux: [{ t: 0, x: 0, y: 0 }, { t: 0, x: 0, y: 0 }] };
    var ys = h() < 0.5 ? [330, 560] : [380, 600];
    [[440, ys[0]], [500, ys[1]]].forEach(function (p) {
      var dx = (h() - 0.5) * 80;
      b.recifs.push({ x: p[0] + dx, y: p[1], r: 46 }, { x: 1280 - p[0] - dx, y: p[1], r: 46 });
    });
    if (h() < 0.5) b.recifs.push({ x: 640, y: 455, r: 50 });
    [0, 1].forEach(function (c) {
      for (var i = 0; i < o.forces[c]; i++) {
        var y = 450 + (i - (o.forces[c] - 1) / 2) * Math.min(130, 390 / Math.max(1, o.forces[c] - 1)), x = 150 - (i % 2) * 40;
        if (b.calme[c] === 'plots') {
          // Radeaux cibles : dispersés dans leur moitié, loin des récifs
          var k = 0, libre = function (n) { return Math.abs(n.x - x) > 150 || Math.abs(n.y - y) > 66; };
          do {
            x = 90 + 400 * h();
            y = HAUT + 20 + (BAS - HAUT - 30) * h();
            if (c) x = 1280 - x;
          } while (++k < 300 && !(b.navires.every(libre) && b.recifs.every(function (r) { return Math.abs(r.x - x) > 125 || Math.abs(r.y - y) > 60; })));
          if (c) x = 1280 - x;
        }
        b.navires.push({ plot: b.calme[c] === 'plots', camp: c, x: c ? 1280 - x : x, y: y, vx: 0, vy: 0, vie: N.VIE, sens: c ? -1 : 1, recharge: 0.15 + i * 0.5, elan: 0, eperon: 1, sonne: 0, touche: 0, etat: 'ok', coule: 0, heurts: [], rang: i });
      }
    });
    b.navires.forEach(function (n) { if (n.plot) n.vie = 6; });
    return b;
  };
  N.vivants = function (b, c) { return b.navires.filter(function (n) { return n.camp === c && n.etat === 'ok'; }); };
  N.courage = function (b, c) { return N.vivants(b, c).reduce(function (s, n) { return s + n.vie; }, 0) / (b.forces[c] * (b.calme[c] === 'plots' ? 6 : N.VIE)); };
  function proche(l, n) {
    return l.reduce(function (m, v) { return !m || Math.hypot(v.x - n.x, (v.y - n.y) * 1.3) < Math.hypot(m.x - n.x, (m.y - n.y) * 1.3) ? v : m; }, null);
  }
  function blesser(b, n, degats) {
    if (n.etat !== 'ok') return;
    if (b.dons[n.camp].solide && b.hasard() < b.dons[n.camp].solide) {
      n.touche = 0.3;
      b.effets.push({ type: 'solide', x: n.x, y: n.y - 60, camp: n.camp });
      return;
    }
    n.vie -= degats;
    n.touche = 0.3;
    b.effets.push({ type: 'touche', x: n.x, y: n.y - 40, camp: n.camp });
    if (n.vie > 0) return;
    n.etat = 'coule';
    b.effets.push({ type: 'coule', x: n.x, y: n.y, camp: n.camp });
  }
  function volee(b, n, ennemis, erreur) {
    var v = proche(ennemis, n), i;
    if (!v || Math.abs(v.x - n.x) > PORTEE + 60) v = { x: n.x + n.sens * PORTEE * 0.8, y: n.y, vx: 0, vy: 0 };
    for (i = 0; i < 4; i++) {
      var vol = 0.62 + Math.hypot(v.x - n.x, v.y - n.y) / 900;
      b.tirs.push({ camp: n.camp, x0: n.x, y0: n.y, x: v.x + v.vx * vol * 0.55 + (i - 1.5) * 34 + (b.hasard() - 0.5) * erreur, y: v.y + v.vy * vol * 0.55 + (b.hasard() - 0.5) * erreur * 0.7, t: -i * 0.05, vol: vol });
    }
    b.effets.push({ type: 'volee', x: n.x, y: n.y, camp: n.camp });
  }
  function eperon(b, n, x, y) {
    var d = Math.hypot(x, y);
    if (d < 0.3) {
      x = n.sens;
      y = 0;
      d = 1;
    }
    n.elan = 0.6;
    n.eperon = 3.6;
    n.ex = x / d;
    n.ey = y / d;
    n.heurts = [];
    b.effets.push({ type: 'elan', x: n.x, y: n.y });
  }
  /** Une étape. ordres : [{x, y, a, b}, {x, y, a, b}] pour le navire de tête de chaque camp. */
  N.avancer = function (b, ordres, dt) {
    if (b.fini) return;
    b.t += dt;
    b.temps = Math.max(0, b.temps - dt);
    var flottes = [N.vivants(b, 0), N.vivants(b, 1)];
    flottes.forEach(function (l, c) {
      if (!b.tete[c] || b.tete[c].etat !== 'ok') b.tete[c] = l[0] || null;
      l.forEach(function (n) {
        var chef = n === b.tete[c], o = n.plot ? {} : chef ? ordres[c] || {} : suivre(b, n, b.tete[c], flottes[1 - c]);
        if (b.calme[c]) o = { x: o.x, y: o.y };
        ['recharge', 'eperon', 'elan', 'sonne', 'touche'].forEach(function (k) { n[k] = Math.max(0, n[k] - dt); });
        var x = n.sonne ? 0 : o.x || 0, y = n.sonne ? 0 : o.y || 0, d = Math.hypot(x, y);
        if (d > 1) {
          x /= d;
          y /= d;
        }
        if (n.elan) {
          n.vx = n.ex * 500;
          n.vy = n.ey * 400;
        } else {
          n.vx += (x * 175 - n.vx) * Math.min(1, dt * 2.6);
          n.vy += (y * 140 - n.vy) * Math.min(1, dt * 2.6);
        }
        if (Math.abs(x) > 0.3) n.sens = Math.sign(x);
        if (o.a && !n.recharge && !n.sonne) {
          volee(b, n, flottes[1 - c], chef ? 34 : 120);
          n.recharge = (chef ? 1.7 : [4, 3.2, 2.6][b.aide[c]] || 4) * b.dons[c].vite;
        }
        if (chef && o.b && !n.eperon && !n.sonne) eperon(b, n, x, y);
        n.x = borner(n.x + n.vx * dt, 80, 1200);
        n.y = borner(n.y + n.vy * dt, HAUT, BAS);
        b.recifs.forEach(function (r) {
          var ex = n.x - r.x, ey = (n.y - r.y) * 1.9, e = Math.hypot(ex, ey) || 1, mini = r.r + 52;
          if (e > mini) return;
          if (Math.hypot(n.vx, n.vy) > 280) {
            blesser(b, n, 1);
            n.sonne = 0.7;
            n.elan = 0;
            b.effets.push({ type: 'choc', x: n.x, y: n.y });
          }
          n.x = borner(r.x + ex / e * mini, 80, 1200);
          n.y = borner(r.y + ey / e * mini / 1.9 + (Math.abs(ey) < 8 ? (n.y < 450 ? 1 : -1) * 90 * dt : 0), HAUT, BAS);
        });
      });
    });
    b.navires.forEach(function (n, i) {
      if (n.etat === 'coule') n.coule += dt;
      if (n.etat !== 'ok') return;
      b.navires.slice(i + 1).forEach(function (v) {
        if (v.etat !== 'ok' || Math.abs(v.x - n.x) > 108 || Math.abs(v.y - n.y) > 62) return;
        [[n, v], [v, n]].forEach(function (p) {
          if (!p[0].elan || Math.abs(v.y - n.y) > 46 || p[0].camp === p[1].camp || p[0].heurts.indexOf(p[1]) >= 0) return;
          p[0].heurts.push(p[1]);
          p[0].elan = 0.06;
          p[1].sonne = 0.9;
          p[1].vx = p[0].ex * 330;
          p[1].vy = p[0].ey * 260;
          blesser(b, p[1], 4);
          b.effets.push({ type: 'choc', x: (p[0].x + p[1].x) / 2, y: p[1].y - 20 });
        });
        var s = Math.sign(v.y - n.y) || 1;
        n.y = borner(n.y - s * 150 * dt, HAUT, BAS);
        v.y = borner(v.y + s * 150 * dt, HAUT, BAS);
      });
    });
    b.tirs = b.tirs.filter(function (t) {
      t.t += dt;
      if (t.t < t.vol) return true;
      var n = b.navires.filter(function (v) { return v.camp !== t.camp && v.etat === 'ok' && Math.abs(v.x - t.x) < 66 && Math.abs(v.y - t.y) < 32; })[0];
      if (n) blesser(b, n, 1);
      else b.effets.push({ type: 'plouf', x: t.x, y: t.y });
      return false;
    });
    var ca = N.courage(b, 0) * b.forces[0], cb = N.courage(b, 1) * b.forces[1];
    if (!ca || !cb || b.temps <= 0) {
      var g = ca === cb ? 1 - b.attaquant : ca > cb ? 0 : 1;
      b.fini = { gagnant: g, reste: Math.max(1, Math.ceil((g ? cb : ca) - 0.12)), horloge: ca > 0 && cb > 0 };
    }
  };
  /** Les autres navires restent près de la tête et tirent d'eux-mêmes. */
  function suivre(b, n, chef, ennemis) {
    if (!chef) return {};
    var dx = chef.x - chef.sens * 60 - n.x, dy = chef.y + (n.rang % 2 ? 115 : -115) - n.y, v = proche(ennemis, n);
    if (chef.y > 540) dy = chef.y - 115 * (1 + n.rang % 2) - n.y;
    if (chef.y < 360) dy = chef.y + 115 * (1 + n.rang % 2) - n.y;
    if (v && Math.abs(dx) < 50) n.sens = Math.sign(v.x - n.x) || n.sens;
    return { x: Math.abs(dx) > 40 ? borner(dx / 110, -1, 1) : 0, y: Math.abs(dy) > 18 ? borner(dy / 70, -1, 1) : 0, a: !!v && Math.abs(v.x - n.x) < PORTEE };
  }
  // Temps entre deux décisions, distance gardée, chances d'éperonner et d'esquiver
  var NIVEAUX = [[1, 400, 0.12, 0], [0.45, 350, 0.45, 0.4], [0.18, 320, 0.8, 0.9]];
  N.cerveau = function (b, c, niveau, dt) {
    var m = b.cerveaux[c], n = b.tete[c], k = NIVEAUX[niveau], l = N.vivants(b, 1 - c), o = { x: m.x, y: m.y, a: false, b: false };
    if (!n || !l.length) return o;
    m.t -= dt;
    if (m.t > 0) return o;
    m.t = k[0] * (0.7 + 0.6 * b.hasard());
    var v = proche(l, n), dx = v.x - n.x, dy = v.y - n.y, sens = Math.sign(dx) || 1, ecart = Math.abs(dx) - k[1];
    m.x = Math.abs(ecart) > 50 ? sens * Math.sign(ecart) : 0;
    m.y = Math.abs(dy) > 60 ? Math.sign(dy) * 0.8 : Math.sin(b.t * 1.7 + c * 2) * 0.7;
    if (b.hasard() < k[3] && b.tirs.some(function (t) { return t.camp !== c && Math.abs(t.x - n.x) < 110 && Math.abs(t.y - n.y) < 50; })) m.y = n.y > 450 ? -1 : 1;
    b.recifs.forEach(function (r) { if (Math.abs(r.x - n.x - m.x * 100) < 100 && Math.abs(r.y - n.y) < 62) m.y = n.y > r.y ? 1 : -1; });
    o.a = Math.abs(dx) < PORTEE && b.hasard() < [0.5, 0.8, 1][niveau];
    if (!n.eperon && Math.abs(dx) < 330 && Math.abs(dy) < 44 && b.hasard() < k[2]) {
      o.b = true;
      m.x = sens;
      m.y = dy / Math.max(80, Math.abs(dx));
    }
    o.x = m.x;
    o.y = m.y;
    return o;
  };
})(typeof window === 'undefined' ? globalThis : window);
