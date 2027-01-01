/**
 * 4_Dessin - v1.0 - 01/01/2027
 * Les bulles, le coquillage Nacre, les plages, les trésors et les éclats. Tout est dessiné par le jeu, aucune image.
 */
(function () {
  var J = window.Bulles, D = J.Dessin = {}, R = J.Regles, TAU = Math.PI * 2;
  J.versions['4_Dessin'] = '1.0';
  // Corail, soleil, mer, algue, nacre rose : clair, franc, sombre, encre du signe, signe. Le signe suffit sans la couleur
  var C = D.COULEURS = [
    ['#ff9c8c', '#e2573f', '#a93524', '#fff', 'M12 1.8 L14.9 8.6 L22.2 9.3 L16.7 14.1 L18.4 21.3 L12 17.5 L5.6 21.3 L7.3 14.1 L1.8 9.3 L9.1 8.6Z', 'étoile'],
    ['#ffe48a', '#f2b01e', '#b87a00', '#5a3b00', 'M11.2 21 L10.8 3 H13.2 L12.8 21Z M9.8 20.5 L4.3 5.6 L7.3 4 L11 20Z M14.2 20.5 L19.7 5.6 L16.7 4 L13 20Z M8.3 20 L1.3 11 L2.6 7.8 L9.3 19.3Z M15.7 20 L22.7 11 L21.4 7.8 L14.7 19.3Z M8 20.5 H16 V22.5 H8Z', 'coquille'],
    ['#7fb4e8', '#2d6fa8', '#174a78', '#fff', 'M2 12 C5 6.5 11 5.5 16 9.5 L21.5 6 V18 L16 14.5 C11 18.5 5 17.5 2 12Z', 'poisson'],
    ['#8eddb9', '#2a9d78', '#14664c', '#fff', 'M12 2 C18 7 19.5 13 12 22 C4.5 13 6 7 12 2Z', 'feuille'],
    ['#f3b3d6', '#cf6ba6', '#8c3a6d', '#fff', 'M15.5 2.5 C9 3 5 7.5 5 12.5 C5 17.5 9 21.5 15.5 21.5 C12 19 10.5 16 10.5 12 C10.5 8 12 5 15.5 2.5Z', 'lune']
  ], signes = C.map(function (c) { return new Path2D(c[4]); });
  function toile(l, h) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(l));
    c.height = Math.max(1, Math.ceil(h));
    return c;
  }
  D.toile = toile;
  function rond(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TAU); }
  function signe(g, c, t, couleur) {
    g.save();
    g.translate(-t / 2, -t / 2);
    g.scale(t / 24, t / 24);
    g.fillStyle = couleur;
    g.fill(signes[c]);
    g.restore();
  }
  function boule(g, r, tons, blanc) {
    var d = g.createRadialGradient(-r * 0.34, -r * 0.44, r * 0.04, -r * 0.1, -r * 0.12, r * 1.18);
    d.addColorStop(0, '#fff');
    d.addColorStop(blanc || 0.09, blanc ? '#fff' : tons[0]);
    d.addColorStop(0.24 + (blanc || 0), tons[0]);
    d.addColorStop(0.62, tons[1]);
    d.addColorStop(1, tons[2]);
    rond(g, 0, 0, r);
    g.fillStyle = d;
    g.fill();
  }
  /** Dessine une bulle centrée en 0, 0. r : rayon ; suite : couleur d'après, pour une méduse. */
  function bulle(g, b, r, couleurs) {
    var c = C[b.c], i;
    if (b.b) {
      boule(g, r, ['#f6fbfc', '#cfdfe4', '#9db6be'], 0.05);
      g.fillStyle = '#fff';
      [[-0.34, 0.08, 0.3], [0.02, -0.12, 0.38], [0.36, 0.1, 0.28], [0, 0.2, 0.3]].forEach(function (n) { rond(g, n[0] * r, n[1] * r, n[2] * r); g.fill(); });
      g.fillStyle = '#5f7f88';
      g.font = '800 ' + r * 0.95 + 'px Baloo,Arial,sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('?', 0, r * 0.12);
      return;
    }
    if (b.t === 'rocher') {
      var p = [[-0.95, 0.1], [-0.72, -0.62], [-0.1, -0.96], [0.6, -0.72], [0.97, -0.05], [0.7, 0.68], [0.05, 0.97], [-0.66, 0.74]];
      g.beginPath();
      p.forEach(function (q, k) { g[k ? 'lineTo' : 'moveTo'](q[0] * r, q[1] * r); });
      g.closePath();
      g.lineJoin = 'round';
      g.fillStyle = '#7c8a90';
      g.strokeStyle = '#4c5b62';
      g.lineWidth = r * 0.12;
      g.stroke();
      g.fill();
      g.fillStyle = '#a3b0b5';
      g.beginPath();
      [[-0.72, -0.62], [-0.1, -0.96], [0.6, -0.72], [0.15, -0.3], [-0.45, -0.1]].forEach(function (q, k) { g[k ? 'lineTo' : 'moveTo'](q[0] * r, q[1] * r); });
      g.fill();
      g.strokeStyle = '#4c5b62';
      g.lineWidth = r * 0.08;
      g.beginPath();
      g.moveTo(r * 0.15, -r * 0.3);
      g.lineTo(r * 0.3, r * 0.2);
      g.lineTo(r * 0.05, r * 0.55);
      g.stroke();
      return;
    }
    if (b.t === 'oursin') {
      g.strokeStyle = '#3c2350';
      g.lineWidth = r * 0.15;
      g.lineCap = 'round';
      for (i = 0; i < 14; i++) {
        g.beginPath();
        g.moveTo(Math.cos(i / 14 * TAU) * r * 0.5, Math.sin(i / 14 * TAU) * r * 0.5);
        g.lineTo(Math.cos(i / 14 * TAU) * r * 0.97, Math.sin(i / 14 * TAU) * r * 0.97);
        g.stroke();
      }
      boule(g, r * 0.68, ['#b78ad6', '#6d4190', '#3c2350']);
      g.fillStyle = '#ffd84a';
      g.beginPath();
      g.moveTo(r * 0.1, -r * 0.42);
      g.lineTo(-r * 0.24, r * 0.08);
      g.lineTo(-r * 0.02, r * 0.08);
      g.lineTo(-r * 0.1, r * 0.44);
      g.lineTo(r * 0.24, -r * 0.1);
      g.lineTo(r * 0.02, -r * 0.1);
      g.fill();
      return;
    }
    if (b.magique) {
      for (i = 0; i < 5; i++) {
        g.beginPath();
        g.moveTo(0, 0);
        g.arc(0, 0, r, i / 5 * TAU - 1.57, (i + 1) / 5 * TAU - 1.54);
        g.fillStyle = C[i][1];
        g.fill();
      }
      rond(g, 0, 0, r * 0.52);
      g.fillStyle = '#fff';
      g.fill();
      signe(g, 0, r * 0.85, '#f2b01e');
      rond(g, -r * 0.35, -r * 0.5, r * 0.16);
      g.fillStyle = '#ffffffcc';
      g.fill();
      return;
    }
    if (b.p) {
      boule(g, r, ['#ffffff', '#fbe9f0', '#c9b3da'], 0.16);
      rond(g, 0, 0, r * 0.91);
      g.lineWidth = r * 0.18;
      g.strokeStyle = c[1];
      g.stroke();
      signe(g, b.c, r * 1.1, c[1]);
    } else {
      boule(g, r, c);
      signe(g, b.c, r * 1.12, c[3]);
    }
    if (b.t === 'meduse') {
      // La moitié du bas montre la couleur qui vient
      g.save();
      g.beginPath();
      for (i = 0; i <= 8; i++) g.lineTo(-r + i * r / 4, r * 0.38 + (i % 2 ? r * 0.13 : 0));
      g.lineTo(r, r);
      g.lineTo(-r, r);
      g.clip();
      boule(g, r, C[(b.c + 1) % (couleurs || 5)]);
      g.restore();
      g.strokeStyle = '#fff';
      g.lineWidth = r * 0.09;
      g.beginPath();
      for (i = 0; i <= 8; i++) {
        var mx = -r + i * r / 4, my = r * 0.38 + (i % 2 ? r * 0.13 : 0);
        if (mx * mx + my * my < r * r) g.lineTo(mx, my);
      }
      g.stroke();
    }
    if (b.g) {
      rond(g, 0, 0, r * 0.99);
      g.fillStyle = 'rgba(214,241,255,.5)';
      g.fill();
      g.lineWidth = r * 0.17;
      g.strokeStyle = '#e9f9ff';
      g.stroke();
      g.lineWidth = r * 0.07;
      g.strokeStyle = '#7db8d4';
      rond(g, 0, 0, r * 0.9);
      g.stroke();
      g.strokeStyle = '#fff';
      g.lineWidth = r * 0.1;
      g.beginPath();
      g.moveTo(-r * 0.62, -r * 0.1);
      g.lineTo(-r * 0.2, -r * 0.6);
      g.moveTo(r * 0.28, r * 0.62);
      g.lineTo(r * 0.62, r * 0.2);
      g.stroke();
    }
  }
  // Chaque bulle n'est dessinée qu'une fois par taille, puis recopiée
  var cache = {}, taille = 0;
  function cleBulle(b, couleurs) { return b.magique ? 'magique' : b.b ? 'brume' : (b.t === 'meduse' ? 'm' + couleurs : b.t || '') + (b.t === 'rocher' || b.t === 'oursin' ? '' : b.c + (b.p ? 'p' : '') + (b.g ? 'g' : '')); }
  D.image = function (b, px, couleurs) {
    px = Math.round(px);
    if (px !== taille) {
      cache = {};
      taille = px;
    }
    var k = cleBulle(b, couleurs), c = cache[k], g;
    if (c) return c;
    c = cache[k] = toile(px * 1.16, px * 1.2);
    g = c.getContext('2d');
    g.translate(c.width / 2, px * 0.56);
    // Une ombre légère : les bulles se détachent du ciel
    rond(g, 0, px * 0.055, px * 0.475);
    g.fillStyle = 'rgba(15,68,80,.25)';
    g.fill();
    bulle(g, b, px * 0.475, couleurs);
    return c;
  };
  D.poserImage = function (g, b, x, y, px, couleurs, echelle) {
    var i = D.image(b, px, couleurs), e = echelle === undefined ? 1 : echelle;
    g.drawImage(i, x - i.width / 2 * e, y - Math.round(px) * 0.56 * e, i.width * e, i.height * e);
  };
  /** Une bulle seule, pour un bouton ou une explication. */
  D.vignette = function (b, px, couleurs) {
    var c = toile(px * 2, px * 2), g = c.getContext('2d');
    g.translate(px, px);
    bulle(g, b, px * 0.94, couleurs);
    c.style.width = c.style.height = px + 'px';
    c.className = 'vignette';
    c.setAttribute('aria-hidden', 'true');
    return c;
  };

  /** Nacre, le coquillage. u : taille d'une bulle ; regard : angle visé ; humeur : 'calme', 'joie' ou 'aie' ; coup : 0 à 1, juste après un tir. */
  D.nacre = function (g, x, y, u, regard, humeur, coup, t) {
    var l = u * 1.72, h = u * 1.36, i, clin = t % 4.3 < 0.13;
    g.save();
    g.translate(x, y + u * 0.18);
    g.scale(1 + coup * 0.08, 1 - coup * 0.14 + Math.sin(t * 2) * 0.008);
    g.beginPath();
    g.moveTo(0, h);
    g.bezierCurveTo(-l * 0.72, h, -l * 1.02, h * 0.5, -l * 0.93, h * 0.12);
    g.bezierCurveTo(-l * 0.74, -h * 0.13, -l * 0.42, -h * 0.19, 0, -h * 0.19);
    g.bezierCurveTo(l * 0.42, -h * 0.19, l * 0.74, -h * 0.13, l * 0.93, h * 0.12);
    g.bezierCurveTo(l * 1.02, h * 0.5, l * 0.72, h, 0, h);
    g.fillStyle = '#f28c7a';
    g.fill();
    g.strokeStyle = '#d9604d';
    g.lineWidth = u * 0.1;
    g.lineCap = 'round';
    g.beginPath();
    for (i = -2; i < 3; i++) {
      g.moveTo(i * u * 0.1, h * 0.94);
      g.lineTo(i * l * 0.4, -h * 0.02 + Math.abs(i) * h * 0.06);
    }
    g.stroke();
    g.strokeStyle = '#ffd3c7';
    g.lineWidth = u * 0.14;
    g.beginPath();
    g.moveTo(-l * 0.93, h * 0.12);
    g.bezierCurveTo(-l * 0.74, -h * 0.13, -l * 0.42, -h * 0.19, 0, -h * 0.19);
    g.bezierCurveTo(l * 0.42, -h * 0.19, l * 0.74, -h * 0.13, l * 0.93, h * 0.12);
    g.stroke();
    // Le visage suit la visée
    for (i = -1; i < 2; i += 2) {
      var ex = i * u * 0.48, ey = h * 0.5;
      if (clin || humeur === 'joie') {
        g.strokeStyle = '#0f4450';
        g.lineWidth = u * 0.08;
        g.beginPath();
        g.arc(ex, ey + u * 0.08, u * 0.16, Math.PI * 1.1, Math.PI * 1.9);
        g.stroke();
      } else {
        rond(g, ex, ey, u * 0.24);
        g.fillStyle = '#fff';
        g.fill();
        rond(g, ex + Math.sin(regard) * u * 0.09, ey - Math.cos(regard) * u * 0.08, u * 0.135);
        g.fillStyle = '#0f4450';
        g.fill();
        rond(g, ex + Math.sin(regard) * u * 0.09 - u * 0.04, ey - Math.cos(regard) * u * 0.08 - u * 0.05, u * 0.045);
        g.fillStyle = '#fff';
        g.fill();
      }
      rond(g, i * u * 0.86, h * 0.64, u * 0.13);
      g.fillStyle = 'rgba(200,67,44,.4)';
      g.fill();
    }
    g.strokeStyle = g.fillStyle = '#7d2415';
    g.lineWidth = u * 0.075;
    g.beginPath();
    if (humeur === 'joie') {
      g.arc(0, h * 0.63, u * 0.2, 0, Math.PI);
      g.fill();
    } else if (humeur === 'aie') {
      g.arc(0, h * 0.78, u * 0.13, Math.PI * 1.1, Math.PI * 1.9);
      g.stroke();
    } else {
      g.arc(0, h * 0.62, u * 0.15, 0.25, Math.PI - 0.25);
      g.stroke();
    }
    g.restore();
  };

  // Les plages : un moment de la journée et un décor chacune
  var CIELS = {
    matin: ['#bfe6ee', '#e4f5f4', '#fff3c9', '#5fb3c2', '#8fd0da', '#f6dfae', '#efcf92', 0.8, 0.4],
    midi: ['#8fd3ea', '#d5f0f4', '#fff6c2', '#2f9db8', '#7fd0de', '#fbe6b4', '#f0d08e', 0.2, 0.1],
    soir: ['#f5b98a', '#fde3b8', '#ffe08a', '#4a8fa6', '#f3c9a0', '#eec795', '#dcaa74', 0.74, 0.46],
    rose: ['#c7b8e6', '#fbd9dd', '#fff0d6', '#6a9ec4', '#cfd6ee', '#f3d9be', '#e2bd9a', 0.25, 0.42],
    nuit: ['#16344f', '#3f6d86', '#f6f3d8', '#1f5068', '#4c8299', '#b9a98a', '#9c8b6e', 0.78, 0.14]
  };
  D.PLAGES = [
    { nom: 'Le phare', ciel: 'matin', decor: 'phare' }, { nom: 'Les cabines', ciel: 'midi', decor: 'cabines' }, { nom: 'Le port', ciel: 'rose', decor: 'port' },
    { nom: 'Le moulin', ciel: 'soir', decor: 'moulin' }, { nom: 'L\'île aux mouettes', ciel: 'midi', decor: 'ile' }, { nom: 'L\'arche', ciel: 'soir', decor: 'arche' },
    { nom: 'Le village blanc', ciel: 'matin', decor: 'village' }, { nom: 'La nuit du phare', ciel: 'nuit', decor: 'phare' }
  ];
  D.plage = function (i) {
    var p = D.PLAGES[i % 8], tour = Math.floor(i / 8);
    return tour ? { nom: p.nom + ' ' + (tour + 1), ciel: ['rose', 'soir', 'matin', 'midi'][(i + tour) % 4], decor: p.decor } : p;
  };
  function poly(g, l, c) {
    g.beginPath();
    l.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](p[0], p[1]); });
    g.closePath();
    g.fillStyle = c;
    g.fill();
  }
  function boite(g, x, y, l, h, c) { g.fillStyle = c; g.fillRect(x, y, l, h); }
  var DECORS = {
    phare: function (g, L, H, s, nuit) {
      var y = H * 0.655, x = L * 0.1;
      poly(g, [[-10, y + 8 * s], [-10, y - 76 * s], [x + 20 * s, y - 88 * s], [x + 62 * s, y - 62 * s], [x + 88 * s, y - 20 * s], [x + 96 * s, y + 8 * s]], nuit ? '#8b94a0' : '#f2ede1');
      poly(g, [[-10, y - 64 * s], [-10, y - 78 * s], [x + 20 * s, y - 90 * s], [x + 64 * s, y - 63 * s], [x + 66 * s, y - 54 * s], [x + 18 * s, y - 74 * s]], nuit ? '#47705f' : '#7fb58a');
      x += 18 * s;
      y -= 86 * s;
      if (nuit) poly(g, [[x, y - 72 * s], [L * 1.1, y - 150 * s], [L * 1.1, y - 20 * s]], 'rgba(255,236,160,.18)');
      poly(g, [[x - 13 * s, y], [x - 9 * s, y - 62 * s], [x + 9 * s, y - 62 * s], [x + 13 * s, y]], '#fff');
      poly(g, [[x - 12 * s, y - 18 * s], [x - 11 * s, y - 35 * s], [x + 11 * s, y - 35 * s], [x + 12 * s, y - 18 * s]], '#e2573f');
      boite(g, x - 10 * s, y - 75 * s, 20 * s, 14 * s, '#ffd86b');
      poly(g, [[x - 14 * s, y - 75 * s], [x, y - 89 * s], [x + 14 * s, y - 75 * s]], '#e2573f');
      cabine(g, L * 0.86, H * 0.79, s, '#2d6fa8');
    },
    cabines: function (g, L, H, s) {
      var n = Math.max(3, Math.floor(L / (92 * s)));
      for (var i = 0; i < n; i++) if (i * 2 + 1 !== n) cabine(g, L * (i + 0.5) / n, H * 0.79, s * 0.95, ['#2d6fa8', '#e2573f', '#2a9d78', '#f2b01e'][i % 4]);
      parasol(g, L * 0.13, H * 0.9, s);
    },
    port: function (g, L, H, s) {
      poly(g, [[L, H * 0.64], [L - 130 * s, H * 0.645], [L - 138 * s, H * 0.69], [L, H * 0.7]], '#b9a58c');
      boite(g, L - 132 * s, H * 0.645, 132 * s, 6 * s, '#d8c7ad');
      poly(g, [[L - 112 * s, H * 0.645], [L - 109 * s, H * 0.645 - 40 * s], [L - 97 * s, H * 0.645 - 40 * s], [L - 94 * s, H * 0.645]], '#2a9d78');
      boite(g, L - 109 * s, H * 0.645 - 50 * s, 12 * s, 11 * s, '#ffd86b');
      poly(g, [[L - 113 * s, H * 0.645 - 50 * s], [L - 103 * s, H * 0.645 - 60 * s], [L - 93 * s, H * 0.645 - 50 * s]], '#14664c');
      voilier(g, L * 0.16, H * 0.685, s * 0.95, '#2d6fa8', '#fff', '#f2b01e');
      voilier(g, L * 0.34, H * 0.66, s * 0.6, '#e2573f', '#fff', '#8eddb9');
      for (var i = 0; i < 3; i++) rondin(g, L * 0.06 + i * 26 * s, H * 0.83, s);
    },
    moulin: function (g, L, H, s) {
      var x = L * 0.84, y = H * 0.63;
      colline(g, L, H, s, '#9ccb9a', '#7fb58a');
      poly(g, [[x - 20 * s, y], [x - 14 * s, y - 62 * s], [x + 14 * s, y - 62 * s], [x + 20 * s, y]], '#fffaf0');
      poly(g, [[x - 18 * s, y - 60 * s], [x, y - 82 * s], [x + 18 * s, y - 60 * s]], '#a9553c');
      boite(g, x - 6 * s, y - 20 * s, 12 * s, 20 * s, '#5a3b2a');
      g.save();
      g.translate(x, y - 62 * s);
      for (var i = 0; i < 4; i++) {
        g.rotate(Math.PI / 2);
        boite(g, -1.5 * s, 0, 3 * s, 52 * s, '#5a3b2a');
        boite(g, 1.5 * s, 14 * s, 12 * s, 36 * s, 'rgba(255,255,255,.92)');
      }
      g.restore();
      parasol(g, L * 0.14, H * 0.88, s);
    },
    ile: function (g, L, H, s) {
      var x = L * 0.2, y = H * 0.66;
      poly(g, [[x - 74 * s, y], [x - 48 * s, y - 24 * s], [x - 8 * s, y - 34 * s], [x + 40 * s, y - 20 * s], [x + 76 * s, y]], '#f6dfae');
      poly(g, [[x - 46 * s, y - 22 * s], [x - 16 * s, y - 46 * s], [x + 26 * s, y - 38 * s], [x + 42 * s, y - 20 * s]], '#7fb58a');
      g.strokeStyle = '#8a6342';
      g.lineWidth = 6 * s;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(x, y - 36 * s);
      g.quadraticCurveTo(x + 2 * s, y - 72 * s, x + 16 * s, y - 96 * s);
      g.stroke();
      g.strokeStyle = '#2a9d78';
      g.lineWidth = 8 * s;
      [[-38, 4], [-28, -18], [0, -28], [30, -20], [38, 6]].forEach(function (f) {
        g.beginPath();
        g.moveTo(x + 16 * s, y - 97 * s);
        g.quadraticCurveTo(x + (16 + f[0] * 0.6) * s, y + (-112 + f[1] * 0.5) * s, x + (16 + f[0]) * s, y + (-97 + f[1]) * s);
        g.stroke();
      });
      parasol(g, L * 0.87, H * 0.86, s);
    },
    arche: function (g, L, H, s) {
      var x = L * 0.16, y = H * 0.665;
      g.fillStyle = '#c98e63';
      g.beginPath();
      g.moveTo(x - 90 * s, y + 4 * s);
      g.lineTo(x - 90 * s, y - 92 * s);
      g.quadraticCurveTo(x - 20 * s, y - 126 * s, x + 52 * s, y - 84 * s);
      g.quadraticCurveTo(x + 74 * s, y - 50 * s, x + 72 * s, y + 4 * s);
      g.lineTo(x + 44 * s, y + 4 * s);
      g.quadraticCurveTo(x + 40 * s, y - 52 * s, x + 6 * s, y - 56 * s);
      g.quadraticCurveTo(x - 26 * s, y - 50 * s, x - 28 * s, y + 4 * s);
      g.fill();
      poly(g, [[x - 90 * s, y - 84 * s], [x - 90 * s, y - 94 * s], [x - 30 * s, y - 112 * s], [x + 30 * s, y - 98 * s], [x + 50 * s, y - 80 * s], [x - 20 * s, y - 96 * s]], '#e0ab80');
      rocherDecor(g, L * 0.9, H * 0.69, s, '#a8714c');
      rocherDecor(g, L * 0.8, H * 0.68, s * 0.5, '#c98e63');
    },
    village: function (g, L, H, s) {
      colline(g, L, H, s, '#c9d9a0', '#a8c486');
      [[-118, 0, 34, 40], [-80, 6, 30, 54], [-46, 2, 38, 36], [-4, 8, 30, 46]].forEach(function (m, i) {
        var x = L + (m[0] - 6) * s, y = H * 0.635 - m[1] * s;
        boite(g, x, y - m[3] * s, m[2] * s, (m[3] + 8) * s, i % 2 ? '#fff' : '#fdf4e3');
        poly(g, [[x - 4 * s, y - m[3] * s], [x + m[2] / 2 * s, y - (m[3] + 16) * s], [x + (m[2] + 4) * s, y - m[3] * s]], i % 2 ? '#e2573f' : '#2d6fa8');
        boite(g, x + 7 * s, y - (m[3] - 12) * s, 8 * s, 10 * s, '#2d6fa8');
        boite(g, x + (m[2] - 14) * s, y - 15 * s, 9 * s, 17 * s, '#8a6342');
      });
      voilier(g, L * 0.16, H * 0.68, s * 0.8, '#e2573f', '#fff', '#f2b01e');
    }
  };
  function colline(g, L, H, s, a, b) {
    g.fillStyle = a;
    g.beginPath();
    g.moveTo(L, H * 0.63 - 14 * s);
    g.quadraticCurveTo(L - 80 * s, H * 0.63 - 26 * s, L - 190 * s, H * 0.66);
    g.lineTo(L, H * 0.68);
    g.fill();
    g.fillStyle = b;
    g.beginPath();
    g.moveTo(L, H * 0.645);
    g.quadraticCurveTo(L - 60 * s, H * 0.63, L - 150 * s, H * 0.668);
    g.lineTo(L, H * 0.69);
    g.fill();
  }
  function cabine(g, x, y, s, c) {
    x -= 28 * s;
    y -= 72 * s;
    boite(g, x + 4 * s, y + 20 * s, 48 * s, 52 * s, '#fff');
    for (var i = 0; i < 3; i++) boite(g, x + (9 + i * 16) * s, y + 20 * s, 6 * s, 52 * s, c);
    boite(g, x + 19 * s, y + 34 * s, 18 * s, 38 * s, '#0f4450');
    poly(g, [[x, y + 22 * s], [x + 28 * s, y], [x + 56 * s, y + 22 * s]], c);
  }
  function parasol(g, x, y, s) {
    // Debout, les boutons le cacheraient
    if (g.canvas.height > g.canvas.width) return;
    g.save();
    g.translate(x, y);
    g.rotate(-0.12);
    boite(g, -2 * s, -62 * s, 4 * s, 66 * s, '#fff');
    for (var i = 0; i < 4; i++) {
      g.beginPath();
      g.moveTo(0, -84 * s);
      g.arc(0, -46 * s, 38 * s, Math.PI * (1 + i / 4), Math.PI * (1 + (i + 1) / 4));
      g.closePath();
      g.fillStyle = i % 2 ? '#fff' : '#e2573f';
      g.fill();
    }
    g.restore();
  }
  function voilier(g, x, y, s, coque, v1, v2) {
    poly(g, [[x - 33 * s, y], [x + 33 * s, y], [x + 22 * s, y + 19 * s], [x - 22 * s, y + 19 * s]], coque);
    poly(g, [[x + 1 * s, y - 3 * s], [x + 1 * s, y - 50 * s], [x + 29 * s, y - 9 * s]], v1);
    poly(g, [[x - 4 * s, y - 3 * s], [x - 4 * s, y - 40 * s], [x - 26 * s, y - 9 * s]], v2);
  }
  D.voilier = voilier;
  function rondin(g, x, y, s) { boite(g, x - 6 * s, y - 34 * s, 12 * s, 38 * s, '#8a6342'); boite(g, x - 8 * s, y - 38 * s, 16 * s, 7 * s, '#a97f5a'); }
  function rocherDecor(g, x, y, s, c) { poly(g, [[x - 40 * s, y], [x - 30 * s, y - 34 * s], [x - 4 * s, y - 52 * s], [x + 20 * s, y - 36 * s], [x + 36 * s, y]], c); }
  function nuage(g, x, y, s, c) {
    g.fillStyle = c;
    [[0, 0, 15], [17, -7, 19], [38, 0, 14], [19, 5, 15]].forEach(function (n) { rond(g, x + n[0] * s, y + n[1] * s, n[2] * s); g.fill(); });
  }
  /** Le décor fixe d'une plage, dessiné une seule fois. */
  D.decor = function (c, L, H, plage) {
    var g = c.getContext('2d'), k = CIELS[plage.ciel], s = Math.max(0.55, Math.min(Math.min(L, H) / 390, H / 560)), nuit = plage.ciel === 'nuit', h = R.hasard(plage.nom.length * 77), d, i;
    d = g.createLinearGradient(0, 0, 0, H * 0.66);
    d.addColorStop(0, k[0]);
    d.addColorStop(1, k[1]);
    g.fillStyle = d;
    g.fillRect(0, 0, L, H);
    if (nuit) for (i = 0; i < 70; i++) { rond(g, h() * L, h() * H * 0.6, (0.6 + h() * 1.3) * s); g.fillStyle = 'rgba(255,255,255,' + (0.35 + h() * 0.5) + ')'; g.fill(); }
    rond(g, L * k[7], H * (k[8] < 0.2 ? k[8] : k[8] + 0.16), 44 * s);
    g.fillStyle = k[2];
    g.fill();
    for (i = 0; i < 4; i++) nuage(g, L * (0.06 + i * 0.27 + h() * 0.08), H * (0.1 + h() * 0.42), s * (0.8 + h() * 0.7), nuit ? 'rgba(150,180,200,.16)' : 'rgba(255,255,255,.62)');
    g.fillStyle = nuit ? '#27566e' : k[4];
    g.globalAlpha = 0.55;
    g.beginPath();
    g.moveTo(0, H * 0.625);
    g.bezierCurveTo(L * 0.25, H * 0.6, L * 0.4, H * 0.62, L * 0.55, H * 0.612);
    g.bezierCurveTo(L * 0.75, H * 0.6, L * 0.85, H * 0.62, L, H * 0.606);
    g.lineTo(L, H * 0.7);
    g.lineTo(0, H * 0.7);
    g.fill();
    g.globalAlpha = 1;
    d = g.createLinearGradient(0, H * 0.645, 0, H * 0.79);
    d.addColorStop(0, k[3]);
    d.addColorStop(1, k[4]);
    g.fillStyle = d;
    g.fillRect(0, H * 0.645, L, H * 0.16);
    // Le décor passe derrière le sable, devant la mer
    if (!/cabines/.test(plage.decor)) DECORS[plage.decor](g, L, H, s, nuit);
    [[0.765, k[5]], [0.8, k[6]]].forEach(function (b, n) {
      g.fillStyle = b[1];
      g.beginPath();
      g.moveTo(0, H * b[0]);
      g.bezierCurveTo(L * 0.22, H * (b[0] - 0.025), L * 0.4, H * (b[0] - 0.006), L * 0.55, H * (b[0] - 0.016));
      g.bezierCurveTo(L * 0.72, H * (b[0] - 0.027), L * 0.86, H * (b[0] - 0.01 - n * 0.004), L, H * (b[0] - 0.024));
      g.lineTo(L, H);
      g.lineTo(0, H);
      g.fill();
    });
    if (/cabines/.test(plage.decor)) DECORS.cabines(g, L, H, s);
    else if (/phare/.test(plage.decor)) cabine(g, L * 0.86, H * 0.79, s, '#2d6fa8');
    else if (/moulin/.test(plage.decor)) parasol(g, L * 0.14, H * 0.88, s);
    else if (/ile/.test(plage.decor)) parasol(g, L * 0.87, H * 0.86, s);
    for (i = 0; i < 26; i++) { rond(g, h() * L, H * (0.82 + h() * 0.17), (0.8 + h() * 1.7) * s); g.fillStyle = h() < 0.5 ? 'rgba(160,110,50,.25)' : 'rgba(255,255,255,.4)'; g.fill(); }
    return { mer: H * 0.645, vague: nuit ? 'rgba(190,220,235,.35)' : 'rgba(255,255,255,.5)', s: s, nuit: nuit };
  };
  /** Ce qui bouge dans le décor : vagues, mouettes, voilier au loin. */
  D.vivant = function (g, L, H, t, d) {
    var i, x, y, s = d.s;
    g.strokeStyle = d.vague;
    g.lineWidth = 3.4 * s;
    g.lineCap = 'round';
    for (i = 0; i < 3; i++) {
      y = H * (0.668 + i * 0.03) + Math.sin(t * 0.9 + i * 2) * 2 * s;
      g.beginPath();
      for (x = -40 * s + (t * (5 + i * 3) * s * (i % 2 ? 1 : -1)) % (64 * s); x < L + 40 * s; x += 32 * s) {
        g.moveTo(x, y);
        g.quadraticCurveTo(x + 8 * s, y - 7 * s, x + 16 * s, y);
        g.quadraticCurveTo(x + 24 * s, y + 7 * s, x + 32 * s, y);
      }
      g.stroke();
    }
    x = (t * 6 * s) % (L + 160 * s) - 80 * s;
    voilier(g, x, H * 0.637 + Math.sin(t * 1.3) * 1.2 * s, s * 0.36, '#c8432c', '#fff', '#f2b01e');
    g.strokeStyle = d.nuit ? 'rgba(220,235,240,.5)' : 'rgba(15,68,80,.5)';
    g.lineWidth = 2.4 * s;
    for (i = 0; i < 3; i++) {
      x = (t * (11 + i * 4) * s + i * L * 0.4) % (L + 60 * s) - 30 * s;
      y = H * (0.52 + i * 0.03) + Math.sin(t * 0.7 + i) * 12 * s;
      var a = Math.sin(t * 5 + i * 2) * 4 * s;
      g.beginPath();
      g.moveTo(x - 10 * s, y - 2 * s - a);
      g.quadraticCurveTo(x - 4 * s, y - 6 * s, x, y);
      g.quadraticCurveTo(x + 4 * s, y - 6 * s, x + 10 * s, y - 2 * s - a);
      g.stroke();
    }
  };

  // Un trésor par plage finie
  D.TRESORS = [
    ['L\'ancre', '<path d="M32 14v40M20 24h24M10 38c2 12 12 18 22 18s20-6 22-18" fill="none" stroke="#2d6fa8" stroke-width="6" stroke-linecap="round"/><circle cx="32" cy="11" r="5" fill="none" stroke="#2d6fa8" stroke-width="5"/>'],
    ['La bouteille', '<g transform="rotate(35 32 32)"><path d="M26 6h12v12c6 4 8 8 8 14v22a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4V32c0-6 2-10 8-14z" fill="#8eddb9"/><path d="M25 32h14v20H25z" fill="#fff6dc"/><path d="M28 38h8M28 44h8" stroke="#a97f5a" stroke-width="2.5"/><path d="M26 3h12v6H26z" fill="#a97f5a"/></g>'],
    ['La boussole', '<circle cx="32" cy="32" r="25" fill="#f2b01e"/><circle cx="32" cy="32" r="18" fill="#fff"/><path d="M32 17l6 15h-12z" fill="#e2573f"/><path d="M32 47l6-15h-12z" fill="#2d6fa8"/>'],
    ['La clé d\'or', '<path d="M30 30l22 22M44 44l7-7M50 50l5-5" stroke="#d99a0c" stroke-width="7" stroke-linecap="round"/><circle cx="22" cy="22" r="12" fill="none" stroke="#f2b01e" stroke-width="8"/>'],
    ['La longue-vue', '<g transform="rotate(-35 32 32)"><path d="M6 24h22v16H6z" fill="#a9553c"/><path d="M28 26h16v12H28z" fill="#f2b01e"/><path d="M44 28h14v8H44z" fill="#a9553c"/><path d="M4 22h5v20H4z" fill="#f2b01e"/></g>'],
    ['Le gouvernail', '<circle cx="32" cy="32" r="17" fill="none" stroke="#a9553c" stroke-width="7"/><path d="M32 4v56M4 32h56M12 12l40 40M52 12L12 52" stroke="#a9553c" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="32" r="7" fill="#f2b01e"/>'],
    ['La lanterne', '<path d="M22 20h20l4 30H18z" fill="#ffe48a"/><path d="M18 50h28v7H18zM20 14h24v7H20z" fill="#0f4450"/><path d="M24 14c0-12 16-12 16 0" fill="none" stroke="#0f4450" stroke-width="4"/><path d="M32 28c7 8 5 16 0 18-5-2-7-10 0-18z" fill="#e2573f"/>'],
    ['Le coffre', '<path d="M8 28c0-20 48-20 48 0v4H8z" fill="#a9553c"/><path d="M8 32h48v22H8z" fill="#8a4431"/><path d="M8 30h48v5H8zM15 15h6v39h-6zM43 15h6v39h-6z" fill="#f2b01e"/><path d="M27 29h10v12H27z" fill="#ffe48a"/>'],
    ['La couronne', '<path d="M8 50L5 20l15 12L32 10l12 22 15-12-3 30z" fill="#f2b01e"/><path d="M8 50h48v7H8z" fill="#d99a0c"/><circle cx="32" cy="40" r="5" fill="#e2573f"/><circle cx="18" cy="41" r="4" fill="#2d6fa8"/><circle cx="46" cy="41" r="4" fill="#2a9d78"/>'],
    ['La grande perle', '<path d="M4 34c8 30 48 30 56 0z" fill="#f28c7a"/><path d="M4 34c6-8 50-8 56 0" fill="#ffd3c7"/><circle cx="32" cy="24" r="17" fill="#f4e4f0"/><circle cx="26" cy="18" r="6" fill="#fff"/>']
  ];
  D.tresor = function (i, px) { return '<svg viewBox="0 0 64 64" width="' + px + '" height="' + px + '" aria-hidden="true">' + D.TRESORS[i % 10][1] + '</svg>'; };
})();
