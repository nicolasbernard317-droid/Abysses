/**
 * 8_Dessin - v3.16 - 29/12/2026
 * Tout ce qui se voit : table, kraken, cité d'Ys, effets, affiche d'accueil. Lit la partie, ne la modifie jamais.
 */
(function () {
  var F = window.Flipper;
  F.versions.dessin = '3.16';
  /** Vrai sur un téléviseur : image plus légère d'emblée. */
  F.tele = !!window.TVBro || /\bTV\b|SmartTV|GoogleTV|BRAVIA|AFT[A-Z]/i.test(navigator.userAgent);
  var css = getComputedStyle(document.documentElement);
  function teinte(nom) { return css.getPropertyValue('--' + nom).trim(); }
  var C = {
    nuit: teinte('bandeau'), mer: teinte('bandeau-clair'), ciel: teinte('entite'), fond: teinte('pastille'), bord: teinte('pastille-bord'),
    accent: teinte('accent'), vif: teinte('orange-vif'), brun: teinte('orange'), creme: teinte('orange-fond'), blanc: '#ffffff', gris: teinte('bordure'), ardoise: teinte('texte-clair'), encre: teinte('texte')
  };
  function rvb(h) {
    if (h.charAt(0) !== '#') return h.match(/\d+/g).map(Number);
    return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); });
  }
  /** Couleur de la palette avec transparence. */
  function voile(h, a) { return 'rgba(' + rvb(h).join(',') + ',' + a + ')'; }
  /** Mélange de deux couleurs de la palette. */
  function mele(a, b, k) {
    var x = rvb(a), y = rvb(b);
    return 'rgb(' + x.map(function (v, i) { return Math.round(v + (y[i] - v) * k); }).join(',') + ')';
  }
  var calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var CADRE = [12, 12, 476, 846];
  // Ambiance de chaque mission : haut, milieu, bas de l'eau, puis force des rayons
  var EAUX = [
    [mele(C.mer, C.ciel, 0.35), C.accent, C.nuit, 1], [C.mer, C.accent, C.nuit, 0.7], [C.accent, C.nuit, mele(C.nuit, '#000000', 0.35), 0.25],
    [mele(C.nuit, C.brun, 0.25), C.nuit, mele(C.nuit, '#000000', 0.45), 0.08], [C.fond, C.nuit, mele(C.nuit, '#000000', 0.4), 0], [mele(C.accent, C.vif, 0.22), C.accent, C.nuit, 0.5]
  ];

  function chemin(g, pts, ferme) {
    g.beginPath();
    pts.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](p[0], p[1]); });
    if (ferme) g.closePath();
  }
  function courbe(g, pts) {
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length - 1; i++) {
      var fin = i === pts.length - 2, x = fin ? pts[i + 1][0] : (pts[i][0] + pts[i + 1][0]) / 2, y = fin ? pts[i + 1][1] : (pts[i][1] + pts[i + 1][1]) / 2;
      g.quadraticCurveTo(pts[i][0], pts[i][1], x, y);
    }
  }
  function tracer(g, couleur, ep) {
    g.strokeStyle = couleur;
    g.lineWidth = ep;
    g.stroke();
  }
  function rond(g, x, y, r, couleur) {
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fillStyle = couleur;
    g.fill();
  }
  function lueur(g, x, y, r, couleur, a) {
    var d = g.createRadialGradient(x, y, 0, x, y, r);
    d.addColorStop(0, voile(couleur, a));
    d.addColorStop(1, voile(couleur, 0));
    g.fillStyle = d;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  function ombre(g, a, flou, dy, k) {
    g.shadowColor = 'rgba(0,8,30,' + a + ')';
    g.shadowBlur = flou * k;
    g.shadowOffsetX = dy * 0.5 * k;
    g.shadowOffsetY = dy * k;
  }
  function sansOmbre(g) {
    g.shadowColor = 'transparent';
    g.shadowBlur = g.shadowOffsetX = g.shadowOffsetY = 0;
  }

  /** Silhouette de la cité d'Ys. fenetres : part des fenêtres allumées, de 0 à 1. */
  var TOURS = [[-92, 20, 46], [-74, 16, 74], [-56, 24, 58], [-34, 18, 98], [-9, 30, 142], [22, 18, 108], [40, 24, 66], [62, 16, 84], [76, 22, 50]];
  function cite(g, x, y, k, corps, fenetres, temps) {
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    TOURS.forEach(function (t, i) {
      var l = t[1], h = t[2], toit = i === 4 ? 46 : 14 + l * 0.6;
      var d = g.createLinearGradient(0, -h - toit, 0, 0);
      d.addColorStop(0, corps[0]);
      d.addColorStop(1, corps[1]);
      g.fillStyle = d;
      g.beginPath();
      g.moveTo(t[0], 0);
      g.lineTo(t[0], -h);
      g.lineTo(t[0] - 2, -h);
      g.quadraticCurveTo(t[0] + l * 0.42, -h - toit * 0.35, t[0] + l / 2, -h - toit);
      g.quadraticCurveTo(t[0] + l * 0.58, -h - toit * 0.35, t[0] + l + 2, -h);
      g.lineTo(t[0] + l, -h);
      g.lineTo(t[0] + l, 0);
      g.fill();
      for (var r = 0; r * 15 < h - 16; r++) {
        for (var c = 0; c * 8 < l - 9; c++) {
          var n = ((i * 7 + r * 13 + c * 5) % 17) / 17, on = n < fenetres;
          g.fillStyle = on ? voile(C.vif, calme ? 0.95 : 0.8 + 0.2 * Math.sin((temps || 0) * 3 + n * 40)) : voile(C.ciel, 0.12);
          g.beginPath();
          g.arc(t[0] + 6.5 + c * 8, -h + 13 + r * 15, 2, Math.PI, 0);
          g.lineTo(t[0] + 8.5 + c * 8, -h + 18 + r * 15);
          g.lineTo(t[0] + 4.5 + c * 8, -h + 18 + r * 15);
          g.fill();
        }
      }
    });
    // La cloche, dans la plus haute tour
    g.beginPath();
    g.moveTo(-1, -128);
    g.quadraticCurveTo(0, -140, 6, -141);
    g.quadraticCurveTo(12, -140, 13, -128);
    g.closePath();
    g.fillStyle = fenetres > 0.7 ? C.vif : voile(C.ciel, 0.5);
    g.fill();
    g.restore();
  }
  function algue(g, x, y, h, penche, couleur) {
    g.beginPath();
    g.moveTo(x, y);
    for (var i = 1; i <= 6; i++) g.quadraticCurveTo(x + (i % 2 ? 9 : -9) + penche * (i - 0.5) / 6, y - h * (i - 0.5) / 6, x + penche * i / 6, y - h * i / 6);
    tracer(g, couleur, 5);
  }
  function poisson(g, x, y, k, couleur) {
    g.beginPath();
    g.ellipse(x, y, 9 * k, 4 * k, 0, 0, 7);
    g.moveTo(x - 8 * k, y);
    g.lineTo(x - 15 * k, y - 4 * k);
    g.lineTo(x - 15 * k, y + 4 * k);
    g.fillStyle = couleur;
    g.fill();
  }
  function raie(g, x, y, k, a, couleur) {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.scale(k, k);
    g.beginPath();
    g.moveTo(0, -20);
    g.bezierCurveTo(14, -18, 24, -4, 40, 4);
    g.quadraticCurveTo(16, 6, 4, 18);
    g.quadraticCurveTo(2, 36, 6, 58);
    g.quadraticCurveTo(-3, 36, -4, 18);
    g.quadraticCurveTo(-16, 6, -40, 4);
    g.bezierCurveTo(-24, -4, -14, -18, 0, -20);
    g.fillStyle = couleur;
    g.fill();
    g.restore();
  }

  /** Bras effilé du kraken, avec ses ventouses. */
  function bras(g, p, r0, couleur, clair) {
    var i, n = r0 > 12 ? 90 : 26, pts = [];
    for (i = 0; i <= n; i++) {
      var t = i / n, u = 1 - t;
      pts.push([u * u * u * p[0] + 3 * u * u * t * p[2] + 3 * u * t * t * p[4] + t * t * t * p[6], u * u * u * p[1] + 3 * u * u * t * p[3] + 3 * u * t * t * p[5] + t * t * t * p[7], r0 * (1 - 0.82 * t)]);
    }
    pts.forEach(function (q) { rond(g, q[0], q[1], q[2] + 1.5, couleur[1]); });
    pts.forEach(function (q) { rond(g, q[0] - q[2] * 0.12, q[1] - q[2] * 0.15, q[2], couleur[0]); });
    pts.forEach(function (q, j) { if (j % (n > 30 ? 7 : 3) === 2 && q[2] > 2.2) rond(g, q[0] + q[2] * 0.25, q[1] + q[2] * 0.2, q[2] * 0.36, clair); });
  }
  function kraken(g, x, y, k, o) {
    var i, cote, rang, onde, t = calme ? 0 : o.temps;
    var couleur = o.eveil ? [C.vif, C.brun] : [mele(C.fond, C.ciel, 0.3), C.fond], clair = o.eveil ? voile(C.creme, 0.85) : voile(C.ciel, 0.3);
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    for (i = 5; i >= 0; i--) {
      if (i >= o.bras) continue;
      cote = i % 2 ? 1 : -1;
      rang = i >> 1;
      onde = Math.sin(t * 2 + i * 1.7) * 7;
      if (rang === 0) bras(g, [cote * 10, 16, cote * 40, 34, cote * 58, 2 + onde, cote * (52 + onde * 0.6), -26], 8, couleur, clair);
      if (rang === 1) bras(g, [cote * 9, 18, cote * 26, 56, cote * 62, 40 + onde, cote * 55, 72 + onde], 8, couleur, clair);
      if (rang === 2) bras(g, [cote * 5, 20, cote * 8, 52, cote * 34, 70, cote * (20 + onde), 100], 7, couleur, clair);
    }
    var d = g.createRadialGradient(-8, -18, 3, 0, 0, 40);
    d.addColorStop(0, o.eveil ? mele(C.vif, C.creme, 0.45) : mele(C.ciel, C.fond, 0.35));
    d.addColorStop(0.55, couleur[0]);
    d.addColorStop(1, couleur[1]);
    g.beginPath();
    g.moveTo(-19, 16);
    g.bezierCurveTo(-34, -10, -27, -44, 0, -46);
    g.bezierCurveTo(27, -44, 34, -10, 19, 16);
    g.bezierCurveTo(12, 28, -12, 28, -19, 16);
    g.fillStyle = d;
    g.fill();
    [[-10, -32, 3], [7, -36, 2.2], [13, -24, 2.6], [-15, -20, 1.8]].forEach(function (q) { rond(g, q[0], q[1], q[2], voile(couleur[1] === C.brun ? C.brun : C.nuit, 0.35)); });
    var dx = o.bille ? Math.max(-1, Math.min(1, (o.bille.x - x) / 120)) : 0, dy = o.bille ? Math.max(-1, Math.min(1, (o.bille.y - y) / 160)) : 0;
    [-9.5, 9.5].forEach(function (e) {
      g.beginPath();
      g.ellipse(e, 5, 7.5, o.eveil ? 8.5 : 2.6, 0, 0, 7);
      g.fillStyle = o.eveil ? C.creme : voile(C.ciel, 0.7);
      g.fill();
      if (!o.eveil) return;
      g.beginPath();
      g.ellipse(e + dx * 3, 5 + dy * 3.5, 2.6, 5, 0, 0, 7);
      g.fillStyle = C.nuit;
      g.fill();
      rond(g, e + dx * 3 - 1, 3 + dy * 3, 1.1, C.blanc);
      chemin(g, [[e - 8, e < 0 ? -6 : -1], [e + 8, e < 0 ? -1 : -6]]);
      tracer(g, C.brun, 3.5);
    });
    g.restore();
  }

  function metal(g, pts, ep, k) {
    ombre(g, 0.55, 7, 5, k);
    chemin(g, pts);
    tracer(g, C.ardoise, ep);
    sansOmbre(g);
    tracer(g, C.gris, ep - 2);
    g.save();
    g.translate(-ep * 0.14, -ep * 0.14);
    chemin(g, pts);
    tracer(g, C.blanc, ep * 0.28);
    g.restore();
  }
  function vis(g, x, y) {
    rond(g, x, y, 3.6, C.ardoise);
    rond(g, x - 0.5, y - 0.6, 2.8, C.gris);
    chemin(g, [[x - 2, y + 1], [x + 1.2, y - 1.8]]);
    tracer(g, C.ardoise, 1);
  }
  /** Plaque de plastique imprimée, posée au-dessus du plateau. */
  function plaque(g, pts, k, haut, bas) {
    var y0 = Math.min.apply(null, pts.map(function (p) { return p[1]; })), y1 = Math.max.apply(null, pts.map(function (p) { return p[1]; }));
    var d = g.createLinearGradient(0, y0, 0, y1);
    d.addColorStop(0, haut);
    d.addColorStop(1, bas);
    ombre(g, 0.6, 9, 6, k);
    chemin(g, pts, true);
    g.fillStyle = d;
    g.fill();
    sansOmbre(g);
  }

  F.creerDessin = function (toile, scene) {
    var ctx = toile.getContext('2d'), decor = document.createElement('canvas'), dessus = document.createElement('canvas'), echelle = 1, fait = -1;
    var bulles = [], eclats = [], ondes = [], textes = [], i;
    for (i = 0; i < 16; i++) bulles.push({ x: 30 + 400 * Math.random(), y: 900 * Math.random(), r: 1.2 + 3 * Math.random(), v: 14 + 26 * Math.random() });
    function cadrer(g, dec) { g.setTransform(echelle, 0, 0, echelle, (dec - CADRE[0]) * echelle, -CADRE[1] * echelle); }
    function contour(g, t) { chemin(g, t.arche.concat([[480, 910], [20, 910]]), true); }

    function dessinerDecor(t, mission) {
      var g = decor.getContext('2d'), k = echelle, eau = EAUX[mission], a, r, j;
      fait = mission;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, decor.width, decor.height);
      cadrer(g, 0);
      g.lineCap = g.lineJoin = 'round';
      g.save();
      contour(g, t);
      g.clip();
      var d = g.createLinearGradient(0, 0, 0, 880);
      d.addColorStop(0, eau[0]);
      d.addColorStop(0.42, eau[1]);
      d.addColorStop(1, eau[2]);
      g.fillStyle = d;
      g.fillRect(0, 0, 500, 910);
      if (eau[3]) {
        var rayon = g.createLinearGradient(0, 0, 0, 470);
        rayon.addColorStop(0, voile(C.blanc, 0.24 * eau[3]));
        rayon.addColorStop(1, voile(C.blanc, 0));
        g.fillStyle = rayon;
        [[90, 40, -90], [165, 26, -60], [232, 54, 10], [318, 30, 55], [380, 46, 110]].forEach(function (q) {
          chemin(g, [[q[0], 0], [q[0] + q[1], 0], [q[0] + q[1] * 2.4 + q[2], 470], [q[0] - q[1] * 0.6 + q[2], 470]], true);
          g.fill();
        });
      }
      g.globalAlpha = 0.13;
      for (j = 0; j < 7; j++) {
        g.beginPath();
        for (a = 0; a <= 6.4; a += 0.08) {
          r = 120 + j * 46 + 14 * Math.sin(3 * a + j) + 9 * Math.cos(5 * a - j);
          g[a ? 'lineTo' : 'moveTo'](232 + r * 0.8 * Math.cos(a), 600 + r * Math.sin(a));
        }
        tracer(g, C.ciel, 1.4);
      }
      g.globalAlpha = 1;
      // Fond marin : roches, algues, cité au loin
      if (mission === 4 || mission === 5) lueur(g, 232, 610, 190, C.vif, mission === 5 ? 0.42 : 0.24);
      else lueur(g, 232, 600, 180, C.ciel, 0.16);
      cite(g, 232, 716, 1.05, [mele(eau[1], C.ciel, 0.28), mele(eau[2], C.ciel, 0.05)], [0, 0.08, 0.16, 0.28, 0.6, 1][mission], 0);
      g.beginPath();
      g.moveTo(20, 910);
      g.lineTo(20, 730);
      g.bezierCurveTo(90, 742, 130, 712, 170, 716);
      g.bezierCurveTo(210, 706, 262, 722, 300, 714);
      g.bezierCurveTo(350, 716, 390, 744, 444, 728);
      g.lineTo(444, 910);
      g.fillStyle = mele(eau[2], '#000000', 0.25);
      g.fill();
      [[34, 742, 120, 8], [44, 744, 78, -6], [428, 740, 110, -8], [416, 744, 66, 5]].forEach(function (q) { algue(g, q[0], q[1], q[2], q[3], mele(eau[2], C.ciel, 0.16)); });
      raie(g, 148, 560, 0.62, 0.7, voile(C.ciel, 0.3));
      raie(g, 336, 604, 0.5, 0.5, voile(C.ciel, 0.24));
      [[176, 520, 0.9], [194, 531, 0.7], [162, 536, 0.7], [300, 540, 0.8], [318, 531, 0.6]].forEach(function (q) { poisson(g, q[0], q[1], q[2], voile(C.ciel, 0.34)); });
      // Couloir du lanceur : règle de profondeur
      var l = g.createLinearGradient(444, 0, 480, 0);
      l.addColorStop(0, mele(C.nuit, '#000000', 0.5));
      l.addColorStop(0.5, C.nuit);
      l.addColorStop(1, mele(C.nuit, '#000000', 0.5));
      chemin(g, [[444, 290], [480, 262], [480, 910], [444, 910]], true);
      g.fillStyle = l;
      g.fill();
      for (j = 0; j <= 44; j++) {
        chemin(g, [[477, 330 + j * 10], [j % 4 ? 472 : 465, 330 + j * 10]]);
        tracer(g, voile(C.ciel, j % 4 ? 0.35 : 0.8), j % 4 ? 1 : 2);
      }
      for (j = 0; j < 7; j++) {
        chemin(g, [[450, 853 + j * 7], [474, 856 + j * 7]]);
        tracer(g, C.gris, 3);
      }
      g.restore();

      // Entrées de rampe
      t.rails.forEach(function (rail, n) {
        var p = t.pleins[t.pleins.length - 3 + n];
        plaque(g, p, k, mele(C.nuit, '#000000', 0.55), mele(C.accent, C.nuit, 0.2));
        g.save();
        chemin(g, p, true);
        g.clip();
        for (var e = 0; e < 4; e++) {
          var y = 432 - e * 27, m = p[0][0] < 232 ? 134 - e * 6.5 : 330 + e * 6.5;
          chemin(g, [[m - 17, y + 8], [m, y - 5], [m + 17, y + 8]]);
          tracer(g, voile(C.ciel, 0.6 - e * 0.13), 4);
        }
        g.restore();
      });
      // Repaire du kraken
      plaque(g, t.pleins[t.pleins.length - 1], k, C.fond, mele(C.nuit, '#000000', 0.4));
      // Rebords latéraux et triangles
      t.pleins.slice(0, 4).forEach(function (p, n) {
        if (p.length === 3) {
          plaque(g, p, k, C.accent, C.nuit);
          return;
        }
        plaque(g, p, k, mele(C.mer, C.ciel, 0.2), C.accent);
        g.save();
        chemin(g, p, true);
        g.clip();
        var s = p[0][0] < 232 ? 1 : -1, x = p[0][0], w;
        for (w = 0; w < 4; w++) {
          g.beginPath();
          for (a = 0; a <= 60; a += 6) g[a ? 'lineTo' : 'moveTo'](x + s * a, 640 + w * 17 + 4 * Math.sin(a / 7 + w));
          tracer(g, voile(C.blanc, 0.32), 2.5);
        }
        g.restore();
        vis(g, x + s * 8, 660);
        vis(g, x + s * 40, 702);
      });
      // Murs
      t.murs.forEach(function (w) {
        if (/cible|tombante|sling|portillon|guide|triangle/.test(w.type) || w.by === 632 && w.ay === 510) return;
        if (w.y1 > 900 && w.ax === 480) return;
        if (t.arche.length && w.mat === 'metal' && !w.type) return;
        metal(g, [[w.ax, w.ay], [w.bx, w.by]], w.type === 'rampe' ? 7 : w.type === 'socle' ? 6 : 7, k);
      });
      metal(g, [[20, 920], [20, 632]], 8, k);
      metal(g, t.arche, 9, k);
      metal(g, [[480, 250], [480, 920]], 9, k);
      // Guides en fil d'acier, puis élastiques des triangles
      [1, -1].forEach(function (s) {
        var f = function (x) { return s > 0 ? x : 464 - x; };
        metal(g, [[f(54), 636], [f(54), 678], [f(56), 693], [f(61), 707], [f(69), 720], [f(81), 732], [f(96), 744], [f(110), 754.5], [f(124), 764]], 6, k);
        rond(g, f(54), 636, 5.5, C.vif);
        chemin(g, [[f(102), 608], [f(102), 667], [f(108), 679], [f(154), 712]]);
        tracer(g, C.brun, 7);
        tracer(g, C.creme, 4);
      });
      t.murs.forEach(function (w) {
        if (w.type !== 'guide' || w.y0 > 200) return;
        ombre(g, 0.5, 5, 4, k);
        chemin(g, [[w.ax, w.ay], [w.bx, w.by]]);
        tracer(g, C.brun, 8);
        sansOmbre(g);
        tracer(g, C.creme, 4.5);
      });
      // Porte d'Ys, sur la rampe gauche
      cite(g, 58, 316, 0.36, [mele(C.ciel, C.accent, 0.3), C.fond], mission >= 4 ? 1 : 0.15, 0);
      dessinerDessus(t);
    }

    /** Tubes de verre des rampes, dessinés une fois : ils passent au-dessus de la bille. */
    function dessinerDessus(t) {
      var g = dessus.getContext('2d');
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, dessus.width, dessus.height);
      cadrer(g, 0);
      g.lineCap = 'butt';
      g.lineJoin = 'round';
      t.rails.forEach(function (r) {
        var pts = r.pts.slice(1);
        ombre(g, 0.4, 8, 9, echelle);
        courbe(g, pts);
        tracer(g, voile(C.ciel, 0.2), 32);
        sansOmbre(g);
        tracer(g, voile(C.blanc, 0.07), 24);
        [-14.5, 14.5].forEach(function (e, n) {
          var bord = pts.map(function (p, i) {
            var a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
            return [p[0] + (b[1] - a[1]) / l * e, p[1] - (b[0] - a[0]) / l * e];
          });
          courbe(g, bord);
          tracer(g, voile(n ? C.ciel : C.blanc, n ? 0.6 : 0.8), 2.2);
        });
        [0.3, 0.5, 0.72, 0.9].forEach(function (u) {
          var s = u * r.longueur, i = 0;
          while (i < r.cumul.length - 2 && s > r.cumul[i + 1]) i++;
          var a = r.pts[i], b = r.pts[i + 1], l = r.cumul[i + 1] - r.cumul[i], q = (s - r.cumul[i]) / l, x = a[0] + (b[0] - a[0]) * q, y = a[1] + (b[1] - a[1]) * q;
          var nx = -(b[1] - a[1]) / l * 17, ny = (b[0] - a[0]) / l * 17;
          chemin(g, [[x - nx, y - ny], [x + nx, y + ny]]);
          tracer(g, voile(C.gris, 0.9), 4);
          tracer(g, C.blanc, 1.2);
        });
      });
    }

    function flash(jeu, o, duree) { return o.flash === undefined ? 0 : Math.max(0, 1 - (jeu.t - o.flash) / (duree || 0.2)); }
    function fleche(g, r, partie, temps) {
      var vise = partie.cibles[r.but], aide = partie.aides[r.but], bat = calme ? 1 : 0.5 + 0.5 * Math.sin(temps * 7);
      var pts = [[0, -25], [16, 3], [7, 3], [7, 21], [-7, 21], [-7, 3], [-16, 3]];
      if (vise) lueur(g, r.x, r.y, 46, C.vif, 0.25 + 0.4 * bat);
      g.save();
      g.translate(r.x, r.y);
      g.rotate(r.a);
      chemin(g, pts, true);
      tracer(g, voile(C.nuit, 0.8), 9);
      g.fillStyle = vise ? mele(C.brun, C.vif, 0.4 + 0.6 * bat) : aide ? mele(C.accent, C.ciel, bat) : voile(C.ciel, 0.2);
      g.fill();
      tracer(g, vise ? mele(C.vif, C.creme, bat) : voile(C.ciel, aide ? 1 : 0.55), 2.2);
      if (vise) {
        g.beginPath();
        g.moveTo(-3, 16);
        g.lineTo(-3, -2);
        tracer(g, voile(C.blanc, 0.5), 2);
      }
      g.restore();
    }
    function bille(g, b) {
      var r = b.rayon * (b.rail ? 1.1 : 1), x = b.x, y = b.y;
      rond(g, x + (b.rail ? 10 : 3.5), y + (b.rail ? 16 : 6), r, 'rgba(0,8,30,.42)');
      var d = g.createLinearGradient(x - r * 0.5, y - r, x + r * 0.4, y + r);
      d.addColorStop(0, C.blanc);
      d.addColorStop(0.38, C.gris);
      d.addColorStop(0.52, C.ardoise);
      d.addColorStop(0.62, C.encre);
      d.addColorStop(0.8, C.ardoise);
      d.addColorStop(1, C.gris);
      rond(g, x, y, r, d);
      g.beginPath();
      g.arc(x, y, r - 0.7, 0, 7);
      tracer(g, voile(C.nuit, 0.5), 1.2);
      g.beginPath();
      g.ellipse(x - r * 0.33, y - r * 0.42, r * 0.36, r * 0.22, -0.6, 0, 7);
      g.fillStyle = C.blanc;
      g.fill();
    }
    function batteur(g, bat, eteint) {
      var b = bat.def, c = Math.cos(bat.a), s = Math.sin(bat.a), x = b.x + c * b.long, y = b.y + s * b.long;
      function corps(dx, dy, marge, couleur) {
        g.beginPath();
        g.arc(b.x + dx, b.y + dy, b.r0 - marge, bat.a + Math.PI / 2, bat.a - Math.PI / 2);
        g.arc(x + dx, y + dy, b.r1 - marge, bat.a - Math.PI / 2, bat.a + Math.PI / 2);
        g.closePath();
        g.fillStyle = couleur;
        g.fill();
      }
      corps(5, 9, 0, 'rgba(0,8,30,.4)');
      corps(0, 0, 0, eteint ? C.ardoise : C.brun);
      corps(-0.6, -0.8, 1.2, eteint ? C.gris : C.vif);
      var nx = Math.abs(s) * 9, d = g.createLinearGradient(b.x - nx, b.y - 9, b.x + nx, b.y + 9);
      d.addColorStop(0, C.blanc);
      d.addColorStop(0.55, C.creme);
      d.addColorStop(1, C.gris);
      corps(0, 0, b.r1 > 6 ? 3.6 : 3, d);
      chemin(g, [[b.x + c * 16, b.y + s * 16], [x - c * 8, y - s * 8]]);
      tracer(g, voile(C.mer, 0.55), 2);
      rond(g, b.x, b.y, b.r0 * 0.5, C.ardoise);
      rond(g, b.x - 0.8, b.y - 0.9, b.r0 * 0.36, C.gris);
    }
    function champignon(g, o, f, temps) {
      var r = o.r + 3 * f;
      if (f) lueur(g, o.x, o.y, 66, C.vif, 0.75 * f);
      rond(g, o.x + 4, o.y + 8, r + 1, 'rgba(0,8,30,.42)');
      rond(g, o.x, o.y, r, C.blanc);
      rond(g, o.x, o.y, r - 3, f ? C.vif : C.brun);
      var d = g.createRadialGradient(o.x - 6, o.y - 8, 2, o.x, o.y, r - 4);
      d.addColorStop(0, f ? C.creme : C.ciel);
      d.addColorStop(0.5, f ? C.vif : C.mer);
      d.addColorStop(1, f ? C.brun : C.accent);
      rond(g, o.x, o.y, r - 5, d);
      g.save();
      g.translate(o.x, o.y);
      g.rotate(calme ? 0 : temps * 0.25);
      g.beginPath();
      for (var a = 0; a < 10; a++) {
        var q = a % 2 ? 4.4 : 10.5;
        g[a ? 'lineTo' : 'moveTo'](q * Math.sin(a * Math.PI / 5), -q * Math.cos(a * Math.PI / 5));
      }
      g.closePath();
      g.fillStyle = C.creme;
      g.fill();
      g.restore();
      g.beginPath();
      g.ellipse(o.x - 6, o.y - 9, 5, 3, -0.6, 0, 7);
      g.fillStyle = voile(C.blanc, 0.7);
      g.fill();
    }

    return {
      tailler: function (partie) {
        var z = scene.getBoundingClientRect(), k = Math.min(z.width / CADRE[2], z.height / CADRE[3]), dpr = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(1500000 / Math.max(1, CADRE[2] * CADRE[3] * k * k)));
        if (k <= 0) return;
        toile.style.width = CADRE[2] * k + 'px';
        toile.style.height = CADRE[3] * k + 'px';
        [toile, decor, dessus].forEach(function (c) {
          c.width = Math.round(CADRE[2] * k * dpr);
          c.height = Math.round(CADRE[3] * k * dpr);
        });
        echelle = toile.width / CADRE[2];
        dessinerDecor(partie.jeu.table, partie.mission);
      },
      /** Ajoute les effets liés aux événements du moteur. */
      reagir: function (e, texte, gros) {
        var n = { bumper: 7, cible: 9, banc: 22, rampe: 14, orbite: 10, saisie: 16, relance: 14, sling: 4, couloir: 6 }[e.type] || 0, k;
        for (k = 0; k < n && !calme; k++) {
          var a = 6.28 * Math.random(), v = 60 + 190 * Math.random();
          eclats.push({ x: e.x, y: e.y, vx: v * Math.cos(a), vy: v * Math.sin(a), t: 0, d: 0.35 + 0.4 * Math.random(), r: 1.5 + 2.6 * Math.random(), chaud: k % 2 });
        }
        if (/rampe|banc|orbite|saisie|relance/.test(e.type) || e.but === 'cite') ondes.push({ x: e.x, y: e.y, t: 0 });
        if (texte) textes.push({ x: e.x, y: e.y, t: 0, texte: texte, gros: gros });
      },
      vider: function () { eclats = []; ondes = []; textes = []; },
      dessiner: function (partie, traces, temps, dt, secousse) {
        var jeu = partie.jeu, t = jeu.table, g = ctx, dec = secousse > 0 && !calme ? 5 * Math.sin(secousse * 60) * secousse / 0.2 : 0;
        if (fait !== partie.mission) dessinerDecor(t, partie.mission);
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, toile.width, toile.height);
        cadrer(g, dec);
        g.drawImage(decor, CADRE[0], CADRE[1], CADRE[2], CADRE[3]);
        g.lineCap = g.lineJoin = 'round';
        bulles.forEach(function (b) {
          if (!calme) b.y -= b.v * dt;
          if (b.y < 60) b.y = 860;
          if (b.x > 440) b.x = 40;
          var x = b.x + 5 * Math.sin(temps * 1.3 + b.v);
          if (b.y < 250 && Math.hypot(x - 250, b.y - 250) > 215) return;
          g.beginPath();
          g.arc(x, b.y, b.r, 0, 7);
          tracer(g, voile(C.blanc, 0.35), 1);
        });
        if (partie.mission === 5) cite(g, 232, 716, 1.05, [voile(C.nuit, 0), voile(C.nuit, 0)], 1, temps);
        // Dans le noir, chaque bille porte sa lampe
        var sombre = [0, 0, 0.5, 0.42, 0.42, 0][partie.mission];
        if (sombre) {
          var b0 = jeu.billes[0] || { x: 232, y: 500 }, l = g.createRadialGradient(b0.x, b0.y, 70, b0.x, b0.y, 330);
          l.addColorStop(0, 'rgba(0,8,30,0)');
          l.addColorStop(1, 'rgba(0,8,30,' + sombre + ')');
          g.save();
          contour(g, t);
          g.clip();
          g.fillStyle = l;
          g.fillRect(0, 0, 500, 910);
          jeu.billes.forEach(function (b) { lueur(g, b.x, b.y, 95, C.ciel, 0.3); });
          g.restore();
        }
        // Marque de profondeur dans le couloir du lanceur
        var m = F.MISSIONS[partie.mission], dessusFond = partie.mission ? F.MISSIONS[partie.mission - 1].fond : 0, prof = dessusFond + (m.fond - dessusFond) * partie.fait / partie.but;
        var ym = 330 + 440 * Math.sqrt(prof / 11000);
        chemin(g, [[462, ym], [450, ym - 6], [450, ym + 6]], true);
        g.fillStyle = C.vif;
        g.fill();
        t.reperes.forEach(function (r) { fleche(g, r, partie, temps); });
        t.capteurs.forEach(function (c) {
          if (c.type !== 'couloir') return;
          var adresse = partie.adresse === c.nom && Math.sin(temps * 8) > -0.2, on = jeu.allumes[c.nom];
          if (adresse || on) lueur(g, c.x, c.y, 26, adresse ? C.vif : C.blanc, 0.8);
          rond(g, c.x, c.y, 8.5, voile(C.nuit, 0.7));
          rond(g, c.x, c.y, 6.5, adresse ? C.vif : on ? C.blanc : voile(C.ciel, 0.35));
        });
        var actif = jeu.aimant, reste = actif ? Math.max(1, Math.ceil(6 * (partie.but - partie.fait) / partie.but)) : 6;
        if (actif) lueur(g, 230, 280, 110, C.vif, 0.28);
        kraken(g, 230, 283, 0.78, { eveil: actif, bras: reste, bille: jeu.billes[0], temps: temps });
        t.murs.forEach(function (w) {
          var f, x, y;
          if (w.type === 'tombante') {
            chemin(g, [[w.ax, w.ay], [w.bx, w.by]]);
            tracer(g, 'rgba(0,8,30,.75)', 9);
            if (jeu.baisse[w.id]) return;
            g.save();
            g.translate(0, -3);
            chemin(g, [[w.ax, w.ay], [w.bx, w.by]]);
            tracer(g, C.brun, 11);
            tracer(g, C.vif, 8);
            rond(g, (w.ax + w.bx) / 2, (w.ay + w.by) / 2, 3.4, C.creme);
            g.restore();
          } else if (w.type === 'cible') {
            f = flash(jeu, w);
            x = -w.nx * 4 * f;
            y = -w.ny * 4 * f;
            if (!w.but) return;
            chemin(g, [[w.ax + x, w.ay + y], [w.bx + x, w.by + y]]);
            tracer(g, C.brun, 10);
            tracer(g, f ? C.creme : C.vif, 6);
          } else if (w.type === 'sling') {
            f = flash(jeu, w) * 9;
            courbe(g, [[w.ax, w.ay], [(w.ax + w.bx) / 2 + w.nx * f, (w.ay + w.by) / 2 + w.ny * f], [w.bx, w.by]]);
            tracer(g, C.brun, 8);
            tracer(g, f ? C.blanc : C.creme, 5);
          } else if (w.type === 'portillon') {
            chemin(g, [[w.ax, w.ay], [w.bx, w.by]]);
            tracer(g, C.ardoise, 4);
            tracer(g, C.blanc, 1.6);
          }
        });
        rond(g, t.epave.x, t.epave.y, t.epave.r + 3, C.gris);
        rond(g, t.epave.x, t.epave.y, t.epave.r, '#000');
        t.capteurs.forEach(function (c) {
          if (c.type !== 'tourniquet') return;
          chemin(g, [[c.x - 24, c.y], [c.x + 24, c.y]]);
          tracer(g, C.vif, 5);
        });
        // Maelström, visée du triton, tir de défi
        g.save();
        g.translate(t.maelstrom.x, t.maelstrom.y);
        g.rotate(calme ? 0 : temps * 5 * (jeu.maelstrom || 0.06));
        for (var q0 = 0; q0 < 4; q0++) {
          g.rotate(Math.PI / 2);
          g.beginPath();
          g.arc(t.maelstrom.r * 0.45, 0, t.maelstrom.r * 0.5, 0, Math.PI);
          tracer(g, voile(jeu.maelstrom ? C.vif : C.ciel, jeu.maelstrom ? 0.9 : 0.3), 3);
        }
        g.restore();
        jeu.billes.forEach(function (b) {
          if (!b.triton) return;
          var a = F.viseeTriton(jeu, b), ok = Math.abs(a - t.triton.centre) < t.triton.tolerance;
          chemin(g, [[b.x, b.y], [b.x - 300 * Math.cos(a), b.y - 300 * Math.sin(a)]]);
          tracer(g, ok ? '#3dff8a' : voile(C.vif, 0.8), ok ? 10 : 5);
        });
        t.reperes.forEach(function (r) { if (partie.defi && partie.defi.but === r.but) lueur(g, r.x, r.y, 60, C.creme, 0.5 + 0.5 * Math.sin(temps * 14)); });
        t.bumpers.forEach(function (o) { champignon(g, o, flash(jeu, o, 0.25), temps); });
        traces.forEach(function (q) {
          for (var i = 1; i < q.pts.length; i++) {
            chemin(g, [q.pts[i - 1], q.pts[i]]);
            tracer(g, voile(C.ciel, 0.42 * i / q.pts.length), 22 * i / q.pts.length);
          }
        });
        jeu.batteurs.forEach(function (b) { batteur(g, b, partie.tilt); });
        jeu.billes.forEach(function (b) { if (!b.rail) bille(g, b); });
        jeu.billes.forEach(function (b) { if (b.rail) bille(g, b); });
        g.drawImage(dessus, CADRE[0], CADRE[1], CADRE[2], CADRE[3]);
        t.rails.forEach(function (r) {
          var f = flash(jeu, r, 0.7);
          if (!f) return;
          courbe(g, r.pts.slice(1));
          tracer(g, voile(C.vif, 0.55 * f), 30);
          tracer(g, voile(C.creme, 0.7 * f), 8);
        });
        ondes = ondes.filter(function (o) {
          o.t += dt;
          g.beginPath();
          g.arc(o.x, o.y, 20 + 260 * o.t, 0, 7);
          tracer(g, voile(C.creme, Math.max(0, 0.6 - 1.2 * o.t)), 5);
          return o.t < 0.5;
        });
        eclats = eclats.filter(function (e) {
          e.t += dt;
          e.vx *= 1 - 3 * dt;
          e.vy = e.vy * (1 - 3 * dt) - 60 * dt;
          e.x += e.vx * dt;
          e.y += e.vy * dt;
          rond(g, e.x, e.y, e.r * (1 - 0.5 * e.t / e.d), voile(e.chaud ? C.vif : C.blanc, Math.max(0, 1 - e.t / e.d)));
          return e.t < e.d;
        });
        g.textAlign = 'center';
        textes = textes.filter(function (e) {
          e.t += dt;
          g.globalAlpha = Math.max(0, Math.min(1, 2 - e.t / 0.5));
          g.font = '800 ' + (e.gros ? 27 : 18) + 'px "Segoe UI",Arial,sans-serif';
          var x = Math.max(56, Math.min(410, e.x)), y = Math.max(60, e.y - 22 - 46 * e.t);
          g.strokeStyle = C.nuit;
          g.lineWidth = 5;
          g.strokeText(e.texte, x, y);
          g.fillStyle = e.gros ? C.creme : C.blanc;
          g.fillText(e.texte, x, y);
          return e.t < 1;
        });
        g.globalAlpha = 1;
      },
      /** Affiche de l'accueil et de la fin : bathyscaphe, Ys et kraken. */
      affiche: function (c, temps, eveillee) {
        var z = c.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1), W = z.width, H = z.height, g = c.getContext('2d'), j;
        if (!W) return;
        if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) {
          c.width = Math.round(W * dpr);
          c.height = Math.round(H * dpr);
        }
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.lineCap = g.lineJoin = 'round';
        var d = g.createLinearGradient(0, 0, 0, H), u = Math.min(W / 390, 1.5), cx = W / 2;
        d.addColorStop(0, mele(C.mer, C.ciel, 0.25));
        d.addColorStop(0.3, C.accent);
        d.addColorStop(0.75, C.nuit);
        d.addColorStop(1, mele(C.nuit, '#000000', 0.45));
        g.fillStyle = d;
        g.fillRect(0, 0, W, H);
        d = g.createLinearGradient(0, 0, 0, H * 0.6);
        d.addColorStop(0, voile(C.blanc, 0.2));
        d.addColorStop(1, voile(C.blanc, 0));
        g.fillStyle = d;
        for (j = 0; j < 5; j++) {
          var x = W * (0.12 + j * 0.2) + 10 * Math.sin(temps * 0.4 + j);
          chemin(g, [[x, 0], [x + 26 + 9 * j, 0], [x + 60 + 40 * (j - 2), H * 0.6], [x - 50 + 40 * (j - 2), H * 0.6]], true);
          g.fill();
        }
        var by = H * 0.43 + 6 * Math.sin(temps * 0.9), base = H * 0.5 + 118 * u;
        lueur(g, cx, base - 70 * u, 210 * u, C.vif, 0.34);
        cite(g, cx, base, 1.25 * u, [mele(C.accent, C.ciel, 0.25), C.nuit], eveillee ? 1 : 0.62, temps);
        g.beginPath();
        g.moveTo(0, H);
        g.lineTo(0, base - 6);
        g.bezierCurveTo(W * 0.25, base - 26 * u, W * 0.35, base + 8, cx, base - 6);
        g.bezierCurveTo(W * 0.65, base - 16 * u, W * 0.8, base + 14, W, base - 18);
        g.lineTo(W, H);
        g.fillStyle = mele(C.nuit, '#000000', 0.4);
        g.fill();
        // Bathyscaphe et son phare
        var sx = cx - 118 * u + 5 * Math.sin(temps * 0.6), sy = by - 46 * u;
        d = g.createLinearGradient(sx + 20 * u, sy, sx + 190 * u, sy + 90 * u);
        d.addColorStop(0, voile(C.creme, 0.6));
        d.addColorStop(1, voile(C.creme, 0));
        chemin(g, [[sx + 22 * u, sy + 5 * u], [sx + 200 * u, sy + 52 * u], [sx + 160 * u, sy + 136 * u]], true);
        g.fillStyle = d;
        g.fill();
        g.save();
        g.translate(sx, sy);
        g.scale(u, u);
        g.rotate(0.12);
        chemin(g, [[-34, -6], [-48, -17], [-48, 17], [-34, 6]], true);
        g.fillStyle = C.brun;
        g.fill();
        g.beginPath();
        g.roundRect(-9, -31, 20, 16, 5);
        g.fillStyle = C.brun;
        g.fill();
        d = g.createLinearGradient(0, -20, 0, 22);
        d.addColorStop(0, mele(C.vif, C.creme, 0.5));
        d.addColorStop(0.5, C.vif);
        d.addColorStop(1, C.brun);
        g.beginPath();
        g.ellipse(-4, 0, 34, 20, 0, 0, 7);
        g.fillStyle = d;
        g.fill();
        [[12, 0, 10], [-12, 0, 6], [-26, 0, 4]].forEach(function (q) {
          rond(g, q[0], q[1], q[2], C.gris);
          rond(g, q[0], q[1], q[2] - 2, C.accent);
          rond(g, q[0] - q[2] * 0.25, q[1] - q[2] * 0.3, q[2] * 0.25, C.blanc);
        });
        rond(g, 27, 8, 4.5, C.creme);
        g.restore();
        // Bras du kraken qui montent des bords
        var o = Math.sin(temps * 0.9) * 10, teint = [mele(C.vif, C.brun, 0.4), mele(C.brun, C.nuit, 0.45)];
        bras(g, [W + 30, H * 0.78, W - 10, H * 0.55, W - 92 * u + o, H * 0.52, W - 34 * u, H * 0.33 + o], 22 * u, teint, voile(C.creme, 0.6));
        bras(g, [-30, H * 0.86, 24, H * 0.7, 66 * u - o, H * 0.63, 14 * u, H * 0.5 - o], 19 * u, teint, voile(C.creme, 0.6));
        for (j = 0; j < 12; j++) {
          var yb = H - ((temps * (18 + j * 3) + j * 97) % H);
          g.beginPath();
          g.arc(W * ((j * 0.37) % 1) + 6 * Math.sin(temps + j), yb, 1.5 + j % 4, 0, 7);
          tracer(g, voile(C.blanc, 0.4), 1.2);
        }
      }
    };
  };
})();
