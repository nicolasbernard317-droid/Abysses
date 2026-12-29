/**
 * 7_Decors - v1.5 - 29/12/2026
 * Grands décors calculés une fois : carte en relief, champs de bataille, donjon et mer.
 */
(function () {
  var DR = window.DR, D = DR.Dessin, borner = DR.borner;
  DR.versions['7_Decors'] = '1.5';
  var F = DR.Decors = {}, L = 640, H = 360, carte = null;

  function bruiteur(graine) {
    var h = DR.tirage(graine), t = new Float32Array(65536), i;
    for (i = 0; i < 65536; i++) t[i] = h();
    function v(x, y) {
      var a = Math.floor(x), b = Math.floor(y), u = x - a, w = y - b;
      u = u * u * (3 - 2 * u);
      w = w * w * (3 - 2 * w);
      function p(i, j) { return t[(i & 255) + (j & 255) * 256]; }
      return (p(a, b) * (1 - u) + p(a + 1, b) * u) * (1 - w) + (p(a, b + 1) * (1 - u) + p(a + 1, b + 1) * u) * w;
    }
    return function (x, y, n) {
      var s = 0, f = 0.5, k;
      for (k = 0; k < n; k++) {
        s += f * v(x, y);
        x = x * 2.03 + 17.1;
        y = y * 2.03 + 9.7;
        f *= 0.5;
      }
      return s;
    };
  }
  function fleuve(y) { return 641 + 34 * Math.sin(y / 92 + 0.4) + 12 * Math.sin(y / 37); }
  function largeur(y) { return 31 + 84 * Math.exp(-Math.pow((y - 360) / 74, 2)); }

  /** Relief, eau et régions, point par point, sur 640 x 360. */
  function calculer() {
    var n = L * H, haut = new Float32Array(n), region = new Int8Array(n), bord = new Float32Array(n), eau = new Float32Array(n), b = bruiteur(31), b2 = bruiteur(77), x, y, i, k;
    for (y = 0; y < H; y++) for (x = 0; x < L; x++) {
      i = y * L + x;
      var X = x * 2, Y = y * 2, wx = (b(X / 70, Y / 70, 3) - 0.44) * 95, wy = (b(X / 70 + 40, Y / 70 + 80, 3) - 0.44) * 95;
      var cote = Math.min(X - 34, 1246 - X, (Y - 74) * 1.05, (668 - Y) * 1.05) + wx * (0.9 + 0.7 * borner((Math.abs(X - 640) - 380) / 120, 0, 1)) - Math.max(0, Math.hypot((X - 640) / 610, (Y - 370) / 300) - 1.08) * 170;
      var c = fleuve(Y), g = Math.abs(X - c + wx * 0.18) - largeur(Y), ile = 50 - Math.sqrt(Math.pow((X - 642) * 0.9, 2) + Math.pow((Y - 366) * 1.12, 2)) + wx * 0.12;
      var terre = Math.min(cote, Math.max(g, ile)), d1 = 1e9, d2 = 1e9, r = -1;
      eau[i] = terre;
      if (ile > -12 && g < 0) r = 14;
      else for (k = 0; k < 14; k++) {
        if (k < 7 !== X < c) continue;
        var s = DR.REGIONS[k], e = Math.sqrt(Math.pow(X + wx * 0.7 - s.x, 2) + Math.pow(Y + wy * 0.7 - s.y, 2));
        if (e < d1) {
          d2 = d1;
          d1 = e;
          r = k;
        } else if (e < d2) d2 = e;
      }
      region[i] = r;
      bord[i] = r === 14 ? 60 : d2 - d1;
      var m = Math.max(0, b2(X / 120, Y / 120, 5) - 0.47), pres = 0;
      for (k = 0; k < 15; k++) pres = Math.max(pres, 1 - Math.sqrt(Math.pow(X - DR.REGIONS[k].x, 2) + Math.pow(Y - DR.REGIONS[k].y, 2)) / 78);
      haut[i] = Math.min(1, Math.max(0, terre) / 26) * (9 + 12 * b(X / 34, Y / 34, 4)) + m * 190 * Math.min(1, Math.max(0, terre) / 60) * (1 - pres);
    }
    return { haut: haut, region: region, bord: bord, eau: eau };
  }
  function melange(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function peindreTerre(c) {
    var im = new ImageData(L, H), p = im.data, b = bruiteur(5), x, y, i;
    for (y = 0; y < H; y++) for (x = 0; x < L; x++) {
      i = y * L + x;
      var t = c.eau[i], z = c.haut[i], n = b(x / 9, y / 9, 3), col;
      if (t < 0) {
        var f = Math.min(1, -t / 60);
        col = melange([104, 190, 200], [24, 86, 130], Math.sqrt(f));
        var onde = Math.sin(-t / 5.5 + n * 5);
        if (-t < 26 && onde > 0.72) col = melange(col, [225, 246, 246], 0.5 * (1 + t / 26));
        col = melange(col, [255, 255, 255], (n - 0.44) * 0.12);
      } else {
        var est = borner((x * 2 - 560) / 200, 0, 1), herbe = melange([118, 160, 92], [158, 178, 82], est);
        herbe = melange(herbe, melange([78, 124, 82], [122, 146, 62], est), borner((n - 0.36) * 3, 0, 1));
        col = t < 5 ? melange([236, 220, 168], herbe, t / 5) : herbe;
        if (z > 27) col = melange(col, [142, 130, 116], borner((z - 27) / 10, 0, 1));
        if (z > 45) col = melange(col, [248, 250, 252], borner((z - 45) / 8, 0, 1));
        var g = c.haut[i - (x ? 1 : 0)] - c.haut[i + (x < L - 1 ? 1 : 0)], h = c.haut[i - (y ? L : 0)] - c.haut[i + (y < H - 1 ? L : 0)], lum = borner(1 - (g + h) * 0.075, 0.5, 1.42);
        col = [col[0] * lum, col[1] * lum, col[2] * (0.35 + 0.65 * lum)];
      }
      p[i * 4] = col[0];
      p[i * 4 + 1] = col[1];
      p[i * 4 + 2] = col[2];
      p[i * 4 + 3] = 255;
    }
    var q = document.createElement('canvas');
    q.width = L;
    q.height = H;
    q.getContext('2d').putImageData(im, 0, 0);
    return q;
  }
  /** Route de mer entre deux ports : pointillés, quais et petit navire. */
  function routeMer(x, a, b) {
    var g = null, d = null, k, X, Y;
    for (k = 0; k <= 200; k++) {
      X = a.x + (b.x - a.x) * k / 200;
      Y = a.y + (b.y - a.y) * k / 200;
      if (carte.eau[Math.round(Y / 2) * L + Math.round(X / 2)] >= 0) continue;
      g = g || [X, Y];
      d = [X, Y];
    }
    var s = Math.sign(d[0] - g[0]) || 1;
    [[a, g], [b, d]].forEach(function (p) {
      x.setLineDash([9, 8]);
      D.membre(x, [p[0].x, p[0].y, p[1][0], p[1][1]], '#ecd9a6', 2);
      x.setLineDash([]);
    });
    D.membre(x, [g[0] - 12, g[1], g[0] + 12, g[1]], '#c98b46', 6);
    D.membre(x, [d[0] - 12, d[1], d[0] + 12, d[1]], '#c98b46', 6);
    x.setLineDash([3, 9]);
    x.strokeStyle = '#ffffff';
    x.lineWidth = 3.4;
    x.beginPath();
    x.moveTo(g[0] + s * 18, g[1]);
    x.quadraticCurveTo((g[0] + d[0]) / 2, g[1] + 24, d[0] - s * 16, d[1]);
    x.stroke();
    x.setLineDash([]);
  }
  /** Carte complète, sans les couleurs des camps. */
  F.carte = function () {
    if (F.fondCarte) return F.fondCarte;
    carte = calculer();
    var t = D.toile(1280, 720), x = t.x, h = DR.tirage(12), arbres = [], i;
    x.imageSmoothingQuality = 'high';
    x.drawImage(peindreTerre(carte), 0, 0, 1280, 720);
    x.setLineDash([9, 8]);
    DR.LIENS.forEach(function (l) {
      var a = DR.REGIONS[l[0]], b = DR.REGIONS[l[1]];
      [['rgba(60,40,20,.45)', 6], ['#ecd9a6', 3.4]].forEach(function (s) {
        x.strokeStyle = s[0];
        x.lineWidth = s[1];
        x.beginPath();
        x.moveTo(a.x, a.y);
        x.quadraticCurveTo((a.x + b.x) / 2 + (a.y - b.y) * 0.06, (a.y + b.y) / 2 + (b.x - a.x) * 0.06, b.x, b.y);
        if (!DR.MERS.some(function (p) { return p[0] === l[0] && p[1] === l[1]; })) x.stroke();
      });
    });
    x.setLineDash([]);
    DR.MERS.forEach(function (p) { routeMer(x, DR.REGIONS[p[0]], DR.REGIONS[p[1]]); });
    for (i = 0; i < 900; i++) {
      var X = 50 + h() * 1180, Y = 90 + h() * 570, k = Math.round(Y / 2) * L + Math.round(X / 2), densite = 0.5 + 0.5 * Math.sin(X / 60) * Math.cos(Y / 47);
      if (carte.eau[k] < 16 || carte.haut[k] > 33 || h() > densite) continue;
      if (DR.REGIONS.some(function (r) { return Math.abs(r.x - X) < 66 && Math.abs(r.y - Y + 8) < 46; })) continue;
      if (DR.LIENS.some(function (l) { return surTrajet(X, Y, DR.REGIONS[l[0]], DR.REGIONS[l[1]]) < 15; })) continue;
      if (arbres.some(function (a) { return Math.abs(a[0] - X) < 13 && Math.abs(a[1] - Y) < 10; })) continue;
      arbres.push([X, Y, 0.27 + 0.1 * h()]);
    }
    arbres.sort(function (a, b) { return a[1] - b[1]; });
    arbres.forEach(function (a) {
      D.ombre(x, a[0] + 5, a[1] + 1, 11, 4);
      D.poser(x, D.objet(a[0] < 640 ? 'sapin' : 'arbre'), a[0], a[1], 1, a[0] < 640 ? a[2] * 1.25 : a[2]);
    });
    var v = x.createRadialGradient(640, 350, 380, 640, 360, 780);
    v.addColorStop(0, 'rgba(0,20,60,0)');
    v.addColorStop(1, 'rgba(0,14,44,.62)');
    x.fillStyle = v;
    x.fillRect(0, 0, 1280, 720);
    F.fondCarte = t.c;
    return t.c;
  };
  function surTrajet(X, Y, a, b) {
    var dx = b.x - a.x, dy = b.y - a.y, t = borner(((X - a.x) * dx + (Y - a.y) * dy) / (dx * dx + dy * dy), 0, 1);
    return Math.hypot(X - a.x - t * dx, Y - a.y - t * dy);
  }
  /** Voile aux couleurs des camps, refait quand une région change de main. */
  F.couleurs = function (prop) {
    var im = new ImageData(L, H), p = im.data, i, teinte = [[14, 178, 184], [222, 34, 60]];
    for (i = 0; i < L * H; i++) {
      var r = carte.region[i], c = r < 0 ? -1 : prop[r], d = carte.bord[i], t = carte.eau[i];
      if (r < 0 || t < 0) continue;
      if (c >= 0) {
        p[i * 4] = teinte[c][0];
        p[i * 4 + 1] = teinte[c][1];
        p[i * 4 + 2] = teinte[c][2];
        p[i * 4 + 3] = 62 + 120 * Math.max(0, 1 - Math.min(d, t * 1.6) / 17);
      }
      if (d < 2.6) {
        p[i * 4] = p[i * 4 + 1] = 255;
        p[i * 4 + 2] = 238;
        p[i * 4 + 3] = 165;
      }
    }
    if (!F.voile) {
      F.voile = document.createElement('canvas');
      F.voile.width = L;
      F.voile.height = H;
    }
    F.voile.getContext('2d').putImageData(im, 0, 0);
    return F.voile;
  };

  var CIELS = {
    prairie: ['#69b7e8', '#dff3f7', '#8fc968', '#4f9a4c'],
    verger: ['#f2a65e', '#ffe9bf', '#b7c45a', '#6d8f3c'],
    village: ['#7cc0ea', '#fbeed2', '#a4c765', '#5f9548'],
    marais: ['#7f9fb8', '#dfe8dd', '#8fae6c', '#4b7a55'],
    moulin: ['#c98ac0', '#ffdcb8', '#b3c25e', '#6f8d42']
  };
  /** Champ de bataille : ciel et collines au fond, terrain devant. Les obstacles sont posés à part. */
  F.champ = function (nom, graine) {
    var t = D.toile(1280, 720), x = t.x, h = DR.tirage(graine + 3), c = CIELS[nom], i, k, b = bruiteur(graine % 999);
    x.fillStyle = D.degrade(x, 0, 0, 0, 190, c[0], c[1]);
    x.fillRect(0, 0, 1280, 200);
    var s = x.createRadialGradient(960, 60, 6, 960, 60, 240);
    s.addColorStop(0, 'rgba(255,250,220,.95)');
    s.addColorStop(0.14, 'rgba(255,240,190,.5)');
    s.addColorStop(1, 'rgba(255,240,190,0)');
    x.fillStyle = s;
    x.fillRect(600, 0, 680, 200);
    for (i = 0; i < 7; i++) {
      var nx = h() * 1280, ny = 22 + h() * 70;
      x.fillStyle = 'rgba(255,255,255,.62)';
      for (k = 0; k < 5; k++) {
        x.beginPath();
        x.ellipse(nx + k * 24, ny - Math.sin(k / 4 * Math.PI) * 13, 28, 14, 0, 0, 7);
        x.fill();
      }
    }
    [[118, 46, 0.35, 150], [146, 34, 0.65, 90]].forEach(function (m, j) {
      x.beginPath();
      x.moveTo(0, 200);
      for (i = 0; i <= 1280; i += 8) x.lineTo(i, m[0] + m[1] * (0.9 - 2 * b(i / m[3] + j * 30, j * 9, 4)) + 14);
      x.lineTo(1280, 200);
      x.closePath();
      x.fillStyle = j ? 'rgba(74,128,96,.92)' : 'rgba(96,136,164,.85)';
      x.fill();
    });
    for (i = 0; i < 70; i++) D.poser(x, D.objet(h() < 0.6 ? 'sapin' : 'arbre'), h() * 1280, 176 + h() * 10, 1, 0.24 + h() * 0.14);
    x.fillStyle = D.degrade(x, 0, 172, 0, 720, c[2], c[3]);
    x.fillRect(0, 178, 1280, 542);
    // Grandes nappes claires et sombres, puis chemin
    for (i = 0; i < 90; i++) {
      var X = h() * 1280, Y = 190 + h() * 530, r = 40 + h() * 120, g = x.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, h() < 0.5 ? 'rgba(235,240,140,.13)' : 'rgba(20,70,40,.13)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      x.save();
      x.translate(X, Y);
      x.scale(1, 0.42);
      x.fillStyle = g;
      x.fillRect(-r, -r, 2 * r, 2 * r);
      x.restore();
    }
    [['rgba(90,66,34,.35)', 62], ['rgba(214,184,124,.75)', 50]].forEach(function (q) {
      x.beginPath();
      for (i = -20; i <= 1300; i += 20) x.lineTo(i, 455 + 30 * Math.sin(i / 190 + graine));
      x.lineWidth = q[1];
      x.strokeStyle = q[0];
      x.stroke();
    });
    for (i = 0; i < 900; i++) {
      X = h() * 1280;
      Y = 186 + Math.pow(h(), 0.8) * 530;
      k = 0.5 + Y / 720 * 0.8;
      x.strokeStyle = h() < 0.5 ? 'rgba(28,84,44,.5)' : 'rgba(222,240,140,.5)';
      x.lineWidth = 1.6 * k;
      x.beginPath();
      [-3, 0, 3].forEach(function (d) {
        x.moveTo(X + d * k, Y);
        x.lineTo(X + d * 1.7 * k, Y - (6 + h() * 5) * k);
      });
      x.stroke();
    }
    for (i = 0; i < 130; i++) {
      X = h() * 1280;
      Y = 200 + h() * 510;
      D.rond(x, X, Y, 2.6, 2.2, ['#fff', '#ffd75e', '#ff9db0', '#c9a5ff'][i % 4], 0);
    }
    x.fillStyle = D.degrade(x, 0, 560, 0, 720, 'rgba(0,20,40,0)', 'rgba(0,20,40,.34)');
    x.fillRect(0, 560, 1280, 160);
    return t;
  };
  F.mare = function (x, o) {
    D.rond(x, o.x, o.y, o.r + 7, (o.r + 7) * 0.6, 'rgba(120,96,56,.75)', 0);
    D.rond(x, o.x, o.y, o.r, o.r * 0.58, D.degrade(x, 0, o.y - 30, 0, o.y + 30, '#a4dbe4', '#3d86a6'), 0);
    D.rond(x, o.x - o.r * 0.25, o.y - o.r * 0.2, o.r * 0.4, 4, 'rgba(255,255,255,.55)', 0);
    [[-0.9, 0.1], [0.85, -0.12], [0.6, 0.42], [-0.5, 0.5]].forEach(function (p) {
      x.lineWidth = 2.6;
      x.strokeStyle = '#3f7a3c';
      for (var i = 0; i < 4; i++) {
        x.beginPath();
        x.moveTo(o.x + p[0] * o.r + i * 5, o.y + p[1] * o.r);
        x.quadraticCurveTo(o.x + p[0] * o.r + i * 5, o.y + p[1] * o.r - 14, o.x + p[0] * o.r + i * 9 - 7, o.y + p[1] * o.r - 20 - (i % 2) * 7);
        x.stroke();
      }
    });
  };

  /** Pierres du donjon : une bande qui se répète tous les 480 points de hauteur. */
  F.pierres = function () {
    return D.image('pierres', 640, 480, 0, 0, function (x) {
      var h = DR.tirage(8), y, k;
      x.fillStyle = '#2f3547';
      x.fillRect(0, 0, 640, 480);
      for (y = 0; y < 480; y += 40) for (k = -1; k < 9; k++) {
        var a = k * 80 + (y / 40 % 2) * 40, v = Math.floor(68 + h() * 22);
        D.boite(x, a + 2, y + 2, 76, 36, 6);
        x.fillStyle = 'rgb(' + v + ',' + (v + 7) + ',' + (v + 26) + ')';
        x.fill();
        x.fillStyle = 'rgba(255,255,255,.07)';
        x.fillRect(a + 6, y + 4, 66, 4);
      }
      var g = x.createLinearGradient(0, 0, 640, 0);
      g.addColorStop(0, 'rgba(0,0,20,.5)');
      g.addColorStop(0.24, 'rgba(0,0,20,0)');
      g.addColorStop(0.76, 'rgba(0,0,20,0)');
      g.addColorStop(1, 'rgba(0,0,20,.6)');
      x.fillStyle = g;
      x.fillRect(0, 0, 640, 480);
    });
  };
  F.nuit = function () {
    return D.image('nuit', 1280, 720, 0, 0, function (x) {
      var h = DR.tirage(21), i, b = bruiteur(14);
      x.fillStyle = D.degrade(x, 0, 0, 0, 720, '#141b46', '#e2866a');
      x.fillRect(0, 0, 1280, 720);
      for (i = 0; i < 150; i++) D.rond(x, h() * 1280, h() * 380, 0.6 + h() * 1.3, 0.6 + h() * 1.3, 'rgba(255,255,240,' + (0.4 + 0.6 * h()) + ')', 0);
      D.rond(x, 160, 130, 46, 46, '#fff6da', 0);
      D.rond(x, 178, 118, 40, 40, '#1f2654', 0);
      [['#6a4a7c', 520, 130], ['#43386c', 580, 90], ['#262a55', 640, 60]].forEach(function (m, j) {
        x.beginPath();
        x.moveTo(0, 720);
        for (i = 0; i <= 1280; i += 10) x.lineTo(i, m[1] + m[2] * (0.8 - 2 * b(i / (170 - j * 40) + j * 20, j, 4)));
        x.lineTo(1280, 720);
        x.fillStyle = m[0];
        x.fill();
      });
    });
  };
  F.mer = function () {
    return D.image('mer', 1280, 720, 0, 0, function (x) {
      var i, h = DR.tirage(3), b = bruiteur(44), j;
      x.fillStyle = D.degrade(x, 0, 0, 0, 170, '#5a8fd0', '#ffd9a0');
      x.fillRect(0, 0, 1280, 170);
      var s = x.createRadialGradient(420, 120, 8, 420, 120, 340);
      s.addColorStop(0, 'rgba(255,252,226,1)');
      s.addColorStop(0.1, 'rgba(255,240,180,.7)');
      s.addColorStop(1, 'rgba(255,220,150,0)');
      x.fillStyle = s;
      x.fillRect(0, 0, 1280, 170);
      [['rgba(110,120,160,.8)', 118, 70, 150], ['rgba(62,92,104,.95)', 146, 46, 70]].forEach(function (m, k) {
        x.beginPath();
        x.moveTo(0, 172);
        for (i = 0; i <= 1280; i += 8) x.lineTo(i, Math.min(172, m[1] + m[2] * (0.95 - 2 * b(i / m[3] + k * 50, k, 4))));
        x.lineTo(1280, 172);
        x.fillStyle = m[0];
        x.fill();
      });
      x.fillStyle = D.degrade(x, 0, 168, 0, 720, '#6fc0c8', '#0d3f6e');
      x.fillRect(0, 168, 1280, 552);
      for (i = 0; i < 260; i++) {
        var Y = 174 + Math.pow(h(), 1.5) * 540, k = 0.3 + (Y - 170) / 550;
        x.strokeStyle = h() < 0.6 ? 'rgba(255,255,255,.2)' : 'rgba(0,30,70,.22)';
        x.lineWidth = 1.4 + 2 * k;
        x.beginPath();
        j = h() * 1280;
        x.moveTo(j, Y);
        x.quadraticCurveTo(j + 24 * k, Y - 7 * k, j + 60 * k, Y);
        x.stroke();
      }
      for (i = 0; i < 60; i++) {
        x.fillStyle = 'rgba(255,236,170,' + (0.45 * (1 - i / 60)) + ')';
        x.fillRect(420 + (h() - 0.5) * (40 + i * 5), 172 + i * 5, 14 + h() * 36, 2);
      }
    });
  };
})();
