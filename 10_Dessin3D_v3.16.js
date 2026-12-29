/**
 * 10_Dessin3D - v3.16 - 29/12/2026
 * Rendu en relief de la table, façon flipper de bar. Lit la partie, ne la modifie jamais.
 */
(function () {
  var F = window.Flipper, T = window.THREE;
  F.versions.dessin3d = '3.16';
  var X0 = 250, Y0 = 440;
  var calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Couleurs du plateau : plus riches que celles des menus, comme sur une vraie machine
  var K = { nuit: 0x041030, eau: 0x0a4fa0, turquoise: 0x12c8d8, corail: 0xff5a5f, rose: 0xff3fa4, violet: 0x7a3cff, or: 0xffc21a, orange: 0xff7a00, vert: 0x35e08a, blanc: 0xffffff, acier: 0xd8e2ec, bleu: 0x2a8cff, rouge: 0xff2a2a };
  function hex(c) { return '#' + ('000000' + c.toString(16)).slice(-6); }

  /** Fusionne des formes en une seule pour limiter le travail de la carte graphique. */
  function fusion(liste) {
    var n = 0, k = 0, i;
    liste = liste.map(function (g) { return g.index ? g.toNonIndexed() : g; });
    liste.forEach(function (g) { n += g.attributes.position.count; });
    var p = new Float32Array(n * 3), q = new Float32Array(n * 3), u = new Float32Array(n * 2);
    liste.forEach(function (g) {
      p.set(g.attributes.position.array, k * 3);
      q.set(g.attributes.normal.array, k * 3);
      if (g.attributes.uv) u.set(g.attributes.uv.array, k * 2);
      k += g.attributes.position.count;
    });
    var r = new T.BufferGeometry();
    r.setAttribute('position', new T.BufferAttribute(p, 3));
    r.setAttribute('normal', new T.BufferAttribute(q, 3));
    r.setAttribute('uv', new T.BufferAttribute(u, 2));
    return r;
  }
  function planche(ax, ay, bx, by, ep, h, y) {
    var l = Math.hypot(bx - ax, by - ay), g = new T.BoxGeometry(l + ep * 0.6, h, ep);
    g.rotateY(-Math.atan2(by - ay, bx - ax));
    g.translate((ax + bx) / 2 - X0, y + h / 2, (ay + by) / 2 - Y0);
    return g;
  }
  function plot(x, y, r, h, y0, n) {
    var g = new T.CylinderGeometry(r, r, h, n || 14);
    g.translate(x - X0, y0 + h / 2, y - Y0);
    return g;
  }
  function anneau(x, y, r, ep, h) {
    var g = new T.TorusGeometry(r, ep, 7, 16);
    g.rotateX(Math.PI / 2);
    g.translate(x - X0, h, y - Y0);
    return g;
  }
  function tube(pts, r, ferme) {
    var c = new T.CatmullRomCurve3(pts, !!ferme, 'centripetal');
    return new T.TubeGeometry(c, Math.max(24, pts.length * 5), r, 6, !!ferme);
  }
  function dalle(pts, ep, y) {
    var s = new T.Shape();
    pts.forEach(function (p, i) { s[i ? 'lineTo' : 'moveTo'](p[0] - X0, -(p[1] - Y0)); });
    var g = new T.ExtrudeGeometry(s, { depth: ep, bevelEnabled: true, bevelThickness: 1, bevelSize: 1.4, bevelSegments: 2 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, y, 0);
    return g;
  }
  function toile(l, h, peindre) {
    var c = document.createElement('canvas');
    c.width = l;
    c.height = h;
    peindre(c.getContext('2d'), l, h);
    var t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }

  // Illustration du plateau
  function peindrePlateau(g, L, H) {
    var k = L / 500, i, a, r;
    function hasard(n) { return Math.abs(Math.sin(n * 91.7) * 43758.5) % 1; }
    g.scale(k, k);
    g.lineCap = g.lineJoin = 'round';
    var d = g.createLinearGradient(0, 0, 0, 910);
    d.addColorStop(0, '#13b7d6');
    d.addColorStop(0.25, '#0c6fc4');
    d.addColorStop(0.55, '#2a2f9e');
    d.addColorStop(0.8, '#2b1466');
    d.addColorStop(1, '#0a0826');
    g.fillStyle = d;
    g.fillRect(0, 0, 500, 910);
    // Tourbillon autour du kraken
    g.save();
    g.translate(230, 300);
    for (i = 0; i < 28; i++) {
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(170, 40, 330, 210);
      g.lineTo(300, 260);
      g.quadraticCurveTo(140, 70, 0, 0);
      g.fillStyle = i % 2 ? 'rgba(120,240,255,.20)' : 'rgba(255,90,200,.13)';
      g.fill();
      g.rotate(Math.PI / 14);
    }
    g.restore();
    // Bancs de coraux sur les côtés
    var coraux = ['#ff5a5f', '#ff8a3c', '#ff3fa4', '#a044ff', '#ffc21a', '#12c8d8'];
    function branche(x, y, l, an, n, ep, c) {
      var x2 = x + l * Math.cos(an), y2 = y + l * Math.sin(an);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x2, y2);
      g.strokeStyle = c;
      g.lineWidth = ep;
      g.stroke();
      if (n) {
        branche(x2, y2, l * 0.76, an - 0.5, n - 1, ep * 0.72, c);
        branche(x2, y2, l * 0.7, an + 0.45, n - 1, ep * 0.72, c);
      } else {
        g.beginPath();
        g.arc(x2, y2, ep * 0.9, 0, 7);
        g.fillStyle = '#fff3d0';
        g.fill();
      }
    }
    for (i = 0; i < 9; i++) {
      branche(22, 880 - i * 44, 24 + 12 * hasard(i), -0.9 + 0.7 * hasard(i + 20), 3, 8, coraux[i % 6]);
      branche(442, 886 - i * 44, 24 + 12 * hasard(i + 9), -2.3 - 0.6 * hasard(i + 30), 3, 8, coraux[(i + 2) % 6]);
    }
    // Cité d'Ys dorée
    var halo = g.createRadialGradient(232, 640, 10, 232, 640, 190);
    halo.addColorStop(0, 'rgba(255,205,80,.85)');
    halo.addColorStop(0.5, 'rgba(255,110,60,.35)');
    halo.addColorStop(1, 'rgba(255,60,160,0)');
    g.fillStyle = halo;
    g.fillRect(20, 440, 424, 400);
    [[-104, 24, 58], [-82, 18, 92], [-62, 28, 72], [-36, 20, 120], [-15, 34, 172], [22, 20, 132], [44, 28, 82], [70, 18, 104], [90, 26, 62]].forEach(function (t, n) {
      var x = 232 + t[0], l = t[1], h = t[2], y = 742, toit = n === 4 ? 52 : 14 + l;
      d = g.createLinearGradient(x, 0, x + l, 0);
      d.addColorStop(0, '#ffe9a0');
      d.addColorStop(0.45, '#f0a020');
      d.addColorStop(1, '#8a2c50');
      g.fillStyle = d;
      g.fillRect(x, y - h, l, h);
      g.beginPath();
      g.moveTo(x - 3, y - h);
      g.quadraticCurveTo(x + l * 0.45, y - h - toit * 0.4, x + l / 2, y - h - toit);
      g.quadraticCurveTo(x + l * 0.55, y - h - toit * 0.4, x + l + 3, y - h);
      g.fillStyle = n % 2 ? '#c81e78' : '#7a2cd8';
      g.fill();
      g.strokeStyle = '#2b1036';
      g.lineWidth = 1.6;
      g.stroke();
      g.strokeRect(x, y - h, l, h);
      for (r = 0; r * 16 < h - 18; r++) {
        for (a = 0; a * 9 < l - 9; a++) {
          g.beginPath();
          g.arc(x + 7 + a * 9, y - h + 14 + r * 16, 2.4, Math.PI, 0);
          g.lineTo(x + 9.4 + a * 9, y - h + 20 + r * 16);
          g.lineTo(x + 4.6 + a * 9, y - h + 20 + r * 16);
          g.fillStyle = '#4a1030';
          g.fill();
        }
      }
    });
    // Poissons, méduses, raies
    function poisson(x, y, s, sens, c1, c2) {
      g.save();
      g.translate(x, y);
      g.scale(s * sens, s);
      g.beginPath();
      g.moveTo(-14, 0);
      g.lineTo(-25, -10);
      g.quadraticCurveTo(-20, 0, -25, 10);
      g.closePath();
      g.fillStyle = c2;
      g.fill();
      g.beginPath();
      g.ellipse(0, 0, 17, 10, 0, 0, 7);
      g.fillStyle = c1;
      g.fill();
      g.strokeStyle = '#1a1030';
      g.lineWidth = 1.6;
      g.stroke();
      g.beginPath();
      g.moveTo(-3, -9);
      g.quadraticCurveTo(3, 0, -3, 9);
      g.strokeStyle = c2;
      g.lineWidth = 4;
      g.stroke();
      g.beginPath();
      g.arc(9, -2, 3, 0, 7);
      g.fillStyle = '#fff';
      g.fill();
      g.beginPath();
      g.arc(10, -2, 1.5, 0, 7);
      g.fillStyle = '#000';
      g.fill();
      g.restore();
    }
    [[70, 566, 0.9, 1, '#ffc21a', '#ff5a5f'], [392, 552, 0.8, -1, '#ff7a00', '#fff'], [58, 470, 0.7, 1, '#35e08a', '#0a6'], [330, 118, 0.8, -1, '#ff3fa4', '#ffe08a'], [398, 214, 0.7, -1, '#ffc21a', '#7a3cff'], [62, 196, 0.7, 1, '#ff7a00', '#ffe'], [300, 60, 0.6, 1, '#fff', '#2a8cff']].forEach(function (p) { poisson.apply(null, p); });
    function meduse(x, y, s, c) {
      g.save();
      g.translate(x, y);
      g.scale(s, s);
      for (var j = -2; j < 3; j++) {
        g.beginPath();
        g.moveTo(j * 6, 0);
        g.bezierCurveTo(j * 6 + 8, 14, j * 6 - 8, 24, j * 6 + 3, 40);
        g.strokeStyle = c;
        g.globalAlpha = 0.7;
        g.lineWidth = 2.4;
        g.stroke();
      }
      g.globalAlpha = 0.9;
      g.beginPath();
      g.arc(0, 0, 18, Math.PI, 0);
      g.quadraticCurveTo(9, 7, 0, 1);
      g.quadraticCurveTo(-9, 7, -18, 0);
      g.fillStyle = c;
      g.fill();
      g.globalAlpha = 1;
      g.beginPath();
      g.ellipse(-6, -9, 5, 3, -0.6, 0, 7);
      g.fillStyle = 'rgba(255,255,255,.75)';
      g.fill();
      g.restore();
    }
    meduse(300, 540, 0.85, '#ff8ad8');
    meduse(168, 545, 0.75, '#8af0ff');
    // Socles sombres sous les lampes
    F.LAMPES.forEach(function (l) {
      g.save();
      g.translate(l.x, l.y);
      g.rotate(l.a || 0);
      g.beginPath();
      if (l.forme === 'chevron') CHEVRON.forEach(function (p, n) { g[n ? 'lineTo' : 'moveTo'](p[0] * 1.2, p[1] * 1.25); });
      else if (l.forme === 'fleche') FLECHE.forEach(function (p, n) { g[n ? 'lineTo' : 'moveTo'](p[0] * 1.22, p[1] * 1.18); });
      else g.arc(0, 0, l.r + 4, 0, 7);
      g.closePath();
      g.fillStyle = '#0b0a24';
      g.fill();
      g.strokeStyle = '#ffe9a0';
      g.lineWidth = 1.8;
      g.stroke();
      g.restore();
      if (l.texte) {
        g.font = '800 ' + (l.taille || 9.5) + 'px "Segoe UI",Arial,sans-serif';
        g.textAlign = 'center';
        g.lineWidth = 3.4;
        g.strokeStyle = '#0b0a24';
        g.strokeText(l.texte, l.x + (l.tx || 0), l.y + (l.ty || l.r + 15));
        g.fillStyle = '#fff6d8';
        g.fillText(l.texte, l.x + (l.tx || 0), l.y + (l.ty || l.r + 15));
      }
    });
    // Titre près des batteurs
    g.font = '900 44px "Segoe UI",Arial,sans-serif';
    g.textAlign = 'center';
    g.lineWidth = 9;
    g.strokeStyle = '#1a0838';
    g.strokeText('ABYSSES', 232, 858);
    d = g.createLinearGradient(0, 826, 0, 860);
    d.addColorStop(0, '#fff3b0');
    d.addColorStop(1, '#ff7a00');
    g.fillStyle = d;
    g.fillText('ABYSSES', 232, 858);
  }
  var CHEVRON = [[0, -9], [15, 5], [15, 12], [0, -1], [-15, 12], [-15, 5]];
  var FLECHE = [[0, -23], [14, 1], [6.5, 1], [6.5, 19], [-6.5, 19], [-6.5, 1], [-14, 1]];
  // Lampes : place, couleur et condition d'allumage
  F.LAMPES = (function () {
    var l = [], i, noms = ['SIGNAL', 'RAIES', 'BALISES', 'KRAKEN', 'PORTE', 'YS'], teintes = [K.turquoise, K.bleu, K.vert, K.rouge, K.violet, K.or];
    [['rampeG', 154, 484, -0.17, K.turquoise, 'RAMPE'], ['rampeD', 310, 484, 0.17, K.rose, 'RAMPE'], ['orbiteG', 84, 486, -0.35, K.vert, 'ORBITE'], ['orbiteD', 378, 500, 0.35, K.vert, 'ORBITE'], ['cibles', 232, 428, 0, K.rouge, ''], ['cite', 132, 279, -1.57, K.or, 'YS']].forEach(function (q) {
      l.push({ but: q[0], x: q[1], y: q[2], a: q[3], r: 17, couleur: q[4], forme: 'fleche', texte: q[5], ty: q[0] === 'cite' ? -14 : 34 });
    });
    for (i = 0; i < 6; i++) l.push({ mission: i, x: 232 + 96 * Math.cos(Math.PI * (1.08 + i * 0.168)), y: 600 + 78 * Math.sin(Math.PI * (1.08 + i * 0.168)), r: 10, couleur: teintes[i], texte: noms[i], taille: 8 });
    for (i = 2; i < 6; i++) l.push({ bonus: i, x: 184 + (i - 2) * 32, y: 762, r: 7.5, couleur: K.or, texte: 'x' + i, ty: 3.2, taille: 8.5 });
    l.push({ dauphin: true, x: 37, y: 700, r: 8, couleur: K.turquoise }, { dauphin: true, x: 427, y: 700, r: 8, couleur: K.turquoise });
    for (i = 0; i < 3; i++) l.push({ couloir: 'haut' + i, x: 147 + 42 * i, y: 95, r: 9, couleur: [K.rose, K.or, K.turquoise][i] });
    // Chevrons qui défilent à l'intérieur des orbites pour montrer le passage
    [['orbiteG', 60, 1], ['orbiteD', 403, -1]].forEach(function (q) {
      for (i = 0; i < 4; i++) l.push({ but: q[0], rang: i, x: q[1], y: 448 - i * 34, a: 0, r: 12, couleur: K.vert, forme: 'chevron' });
    });
    for (i = 0; i < 3; i++) l.push({ naufrage: i + 1, x: 318 + i * 17, y: 148 - i * 9, r: 5.5, couleur: K.turquoise });
    l.push({ frein: true, x: 398, y: 318, r: 8, couleur: K.turquoise });
    l.push({ retour: true, x: 78, y: 668, r: 8, couleur: K.rose }, { retour: true, x: 386, y: 668, r: 8, couleur: K.rose });
    for (i = 0; i < 6; i++) l.push({ perle: i + 1, x: i < 3 ? 62 + i * 13 : 376 + (i - 3) * 13, y: 590 - (i < 3 ? i : 5 - i) * 9, r: 4.5, couleur: 0xfff2d8 });
    l.push({ epave: true, x: 346, y: 172, r: 8, couleur: K.or, texte: 'ÉPAVE' });
    return l;
  })();

  F.creerDessin3D = function (canevas, scene2, plat, qualite0) {
    // Téléviseur : le lissage recalculé à chaque image prend près de la moitié du temps. Seul le décor est lissé, une fois pour toutes
    var rendu = new T.WebGLRenderer({ canvas: canevas, antialias: !F.tele, powerPreference: 'high-performance' });
    rendu.outputColorSpace = T.SRGBColorSpace;
    rendu.toneMapping = T.ACESFilmicToneMapping;
    rendu.toneMappingExposure = 1.0;
    rendu.shadowMap.enabled = true;
    rendu.shadowMap.type = T.PCFSoftShadowMap;
    var monde = new T.Scene(), camera = new T.PerspectiveCamera(27, 1, 50, 6000), t = F.creerTable(), i;
    monde.background = new T.Color(0x03040f);

    // Reflets : une petite salle avec des néons, vue par l'acier et la bille
    (function () {
      var salle = new T.Scene(), pm = new T.PMREMGenerator(rendu);
      salle.background = new T.Color(0x10142c);
      [[0, 60, -20, 90, 8, 0xffffff, 9], [-45, 40, 10, 10, 60, 0x40d8ff, 5], [45, 40, 10, 10, 60, 0xff50b0, 5], [0, 30, 60, 70, 10, 0xffc060, 5], [0, 70, 30, 60, 14, 0xffffff, 6]].forEach(function (q) {
        var m = new T.Mesh(new T.BoxGeometry(q[3], 3, q[4]), new T.MeshBasicMaterial({ color: new T.Color(q[5]).multiplyScalar(q[6]) }));
        m.position.set(q[0], q[1], q[2]);
        salle.add(m);
      });
      monde.environment = pm.fromScene(salle, 0.03).texture;
    })();
    monde.add(new T.HemisphereLight(0x9fc0ff, 0x301840, 0.35));
    var soleil = new T.DirectionalLight(0xfff2dc, 1.25);
    soleil.position.set(-180, 620, 260);
    soleil.castShadow = true;
    soleil.shadow.mapSize.set(2048, 2048);
    soleil.shadow.camera.left = -290;
    soleil.shadow.camera.right = 290;
    soleil.shadow.camera.top = 520;
    soleil.shadow.camera.bottom = -520;
    soleil.shadow.camera.far = 1500;
    soleil.shadow.bias = -0.002;
    soleil.shadow.normalBias = 1.5;
    monde.add(soleil);
    function lampe(c, x, h, y, force, portee) {
      var l = new T.PointLight(c, force, portee, 1);
      l.position.set(x - X0, h, y - Y0);
      monde.add(l);
      return l;
    }
    lampe(K.turquoise, 60, 110, 330, 70, 420);
    lampe(K.rose, 410, 110, 330, 70, 420);
    lampe(K.or, 232, 120, 660, 60, 420);
    var eclair = lampe(0xffffff, 232, 90, 300, 0, 320), feuKraken = lampe(K.orange, 230, 90, 290, 0, 330);

    function acier(o) { return new T.MeshStandardMaterial(Object.assign({ color: K.acier, metalness: 1, roughness: 0.2, envMapIntensity: 0.95 }, o)); }
    function plastique(c, o) { return new T.MeshStandardMaterial(Object.assign({ color: c, metalness: 0, roughness: 0.35, envMapIntensity: 0.32 }, o)); }
    function poser(g, m, ombre, recoit) {
      var x = new T.Mesh(g, m);
      x.castShadow = !!ombre;
      x.receiveShadow = recoit !== false;
      monde.add(x);
      return x;
    }

    // Plateau verni
    var image = toile(1100, 2002, peindrePlateau), sol = new T.PlaneGeometry(500, 910);
    sol.rotateX(-Math.PI / 2);
    sol.translate(0, 0, 455 - Y0);
    poser(sol, new T.MeshStandardMaterial({ map: image, roughness: 0.36, metalness: 0, envMapIntensity: 0.22 }), false);

    // Caisse : flancs décorés, montants chromés, tablier avant
    var flanc = toile(512, 64, function (g, L, H) {
      var d = g.createLinearGradient(0, 0, L, 0);
      ['#0c6fc4', '#7a2cd8', '#ff3fa4', '#ff7a00', '#ffc21a'].forEach(function (c, n) { d.addColorStop(n / 4, c); });
      g.fillStyle = d;
      g.fillRect(0, 0, L, H);
      for (var j = 0; j < 40; j++) {
        g.beginPath();
        g.arc(j * 13, H + 6 * Math.sin(j), 14 + 12 * Math.abs(Math.sin(j * 2.3)), 0, 7);
        g.fillStyle = 'rgba(8,8,40,.35)';
        g.fill();
      }
    });
    var cote = plastique(0xffffff, { map: flanc, roughness: 0.4 });
    poser(fusion([planche(8, -60, 8, 915, 16, 74, -14), planche(492, -60, 492, 915, 16, 74, -14)]), cote, true);
    poser(fusion([planche(8, -60, 8, 915, 19, 5, 60), planche(492, -60, 492, 915, 19, 5, 60), planche(0, 912, 500, 912, 22, 30, -8)]), acier({ color: 0x5a6a90, roughness: 0.35, envMapIntensity: 0.45 }), true);
    // Arrière : nuit étoilée de plancton et cité en volume
    var fond = toile(512, 160, function (g, L, H) {
      var d = g.createLinearGradient(0, 0, 0, H);
      d.addColorStop(0, '#12c8d8');
      d.addColorStop(0.5, '#2a2f9e');
      d.addColorStop(1, '#ff3fa4');
      g.fillStyle = d;
      g.fillRect(0, 0, L, H);
      for (var j = 0; j < 120; j++) {
        g.fillStyle = 'rgba(255,255,255,' + (0.2 + 0.6 * Math.abs(Math.sin(j * 7))) + ')';
        g.beginPath();
        g.arc(L * (Math.sin(j * 12.9) * 43758 % 1 + 1) % L, H * (Math.sin(j * 78.2) * 12543 % 1 + 1) % H, 1 + j % 3, 0, 7);
        g.fill();
      }
    });
    var mur = new T.PlaneGeometry(500, 190);
    mur.translate(0, 80, -62 - Y0);
    poser(mur, new T.MeshBasicMaterial({ map: fond }), false);

    // Coins au-delà de l'arche : plaque de fond marin
    (function () {
      var s = new T.Shape();
      s.moveTo(-250, Y0 + 60);
      s.lineTo(250, Y0 + 60);
      s.lineTo(250, Y0 - 250);
      s.lineTo(231, Y0 - 250);
      for (var j = 60; j >= 0; j--) s.lineTo(t.arche[j][0] - X0, -(t.arche[j][1] - Y0));
      s.lineTo(-250, Y0 - 250);
      var g = new T.ExtrudeGeometry(s, { depth: 34, bevelEnabled: false });
      g.rotateX(-Math.PI / 2);
      poser(g, plastique(0x1c2f8a, { roughness: 0.5 }), false);
    })();
    var tours = [], pointes = [], vitres = [];
    [[-150, 26, 60], [-112, 20, 86], [-78, 30, 66], [-40, 22, 104], [0, 36, 138], [42, 22, 112], [80, 30, 72], [116, 20, 90], [152, 26, 58]].forEach(function (q, n) {
      var g = new T.CylinderGeometry(q[1] * 0.42, q[1] * 0.5, q[2], 10), c = new T.ConeGeometry(q[1] * 0.6, n === 4 ? 54 : 34, 10), z = -26 - Y0 + (n % 2) * 14;
      g.translate(q[0], 34 + q[2] / 2, z);
      c.translate(q[0], 34 + q[2] + (n === 4 ? 27 : 17), z);
      tours.push(g);
      pointes.push(c);
      for (var j = 0; j < q[2] / 16 - 1; j++) {
        for (var e = -1; e < 2; e++) {
          var v = new T.BoxGeometry(3.4, 6, 2);
          v.translate(0, 0, q[1] * 0.47);
          v.rotateY(e * 0.7);
          v.translate(q[0], 44 + j * 16, z);
          vitres.push(v);
        }
      }
    });
    poser(fusion(tours), plastique(0xe8a030, { metalness: 0.55, roughness: 0.3 }), false);
    poser(fusion(pointes), plastique(0xb01e88, { metalness: 0.4, roughness: 0.25 }), false);
    var vitre = new T.MeshBasicMaterial({ color: 0x5a3010 });
    var maisons = poser(fusion(vitres), vitre, false);

    // Murs, plots et élastiques
    var chrome = [], entrees = [], bois = [], fil = [], plots = [], bagues = [], rouges = [];
    chrome.push(tube(t.arche.map(function (p) { return new T.Vector3(p[0] - X0, 26, p[1] - Y0); }), 4), tube(t.arche.map(function (p) { return new T.Vector3(p[0] - X0, 9, p[1] - Y0); }), 3));
    t.murs.forEach(function (w) {
      if (/cible|tombante|sling|portillon/.test(w.type) || w.mat === 'metal' && !w.type) return;
      if (w.y1 > 1000) return;
      if (w.type === 'guide' && w.y0 > 200) fil.push(planche(w.ax, w.ay, w.bx, w.by, 4.5, 20, 1));
      else if (w.type === 'guide') {
        rouges.push(planche(w.ax, w.ay, w.bx, w.by, 7, 14, 6));
        [[w.ax, w.ay], [w.bx, w.by]].forEach(function (p) { plots.push(plot(p[0], p[1], 4, 27, 0)); });
      } else if (w.type === 'triangle') {
        rouges.push(planche(w.ax, w.ay, w.bx, w.by, 5, 7, 9));
        plots.push(plot(w.ax, w.ay, 4.5, 26, 0), plot(w.bx, w.by, 4.5, 26, 0));
        bagues.push(anneau(w.ax, w.ay, 5, 2.6, 12), anneau(w.bx, w.by, 5, 2.6, 12));
      } else if (w.type === 'rampe' || w.type === 'socle') entrees.push(planche(w.ax, w.ay, w.bx, w.by, 5, 24, 0));
      else bois.push(planche(w.ax, w.ay, w.bx, w.by, 7, 30, 0));
    });
    [[54, 636], [410, 636]].forEach(function (p) {
      plots.push(plot(p[0], p[1], 4.5, 30, 0));
      bagues.push(anneau(p[0], p[1], 5, 3, 13));
    });
    poser(fusion(chrome), acier(), true);
    poser(fusion(entrees), plastique(0xffc21a, { roughness: 0.25, metalness: 0.5, emissive: 0x4a2a00 }), true);
    poser(fusion(fil), acier({ roughness: 0.1 }), true);
    poser(fusion(plots), plastique(0xfff2d0, { roughness: 0.25, emissive: 0x553a18, emissiveIntensity: 0.5 }), true);
    poser(fusion(bagues), plastique(K.orange, { roughness: 0.7 }), true);
    poser(fusion(rouges), plastique(0xf4f0e6, { roughness: 0.75 }), true);
    poser(fusion(bois), plastique(0x1b63c8, { roughness: 0.28, metalness: 0.35 }), true);

    // Plastiques imprimés, éclairés par-dessous
    var decor = toile(512, 512, function (g, L, H) {
      var d = g.createLinearGradient(0, 0, L, H);
      d.addColorStop(0, '#d0126e');
      d.addColorStop(0.35, '#e04a00');
      d.addColorStop(0.65, '#e89000');
      d.addColorStop(1, '#0088a8');
      g.fillStyle = d;
      g.fillRect(0, 0, L, H);
      for (var y = 0; y < H + 30; y += 26) {
        for (var x = 0; x < L + 40; x += 40) {
          for (var r = 20; r > 3; r -= 5.5) {
            g.beginPath();
            g.arc(x + (y / 26 % 2) * 20, y, r, 0, 7);
            g.strokeStyle = r % 2 ? 'rgba(255,235,170,.75)' : 'rgba(60,10,90,.7)';
            g.lineWidth = 2.4;
            g.stroke();
          }
        }
      }
    });
    decor.wrapS = decor.wrapT = T.RepeatWrapping;
    decor.repeat.set(1 / 130, 1 / 130);
    var imprime = new T.MeshStandardMaterial({ map: decor, roughness: 0.25, emissive: 0xffffff, emissiveMap: decor, emissiveIntensity: 0.12, envMapIntensity: 0.35 });
    // Plaque un peu plus petite que son socle : l'élastique reste visible autour
    function retrait(p, k) {
      var cx = 0, cy = 0;
      p.forEach(function (q) {
        cx += q[0] / p.length;
        cy += q[1] / p.length;
      });
      return p.map(function (q) { return [cx + (q[0] - cx) * k, cy + (q[1] - cy) * k]; });
    }
    var n = t.pleins.length, plaques = [];
    t.pleins.forEach(function (p, j) { if (j < n - 3 || j === n - 1) plaques.push(dalle(p.length === 4 ? retrait(p, 0.8) : p, 2.5, j === n - 1 ? 27 : 29)); });
    poser(fusion(plaques), imprime, true);
    var bouts = [];
    t.pleins.slice(0, 4).forEach(function (p) { (p.length === 4 ? retrait(p, 0.62) : p).forEach(function (q) { bouts.push(plot(q[0], q[1], 2.6, 3, 32, 6)); }); });
    poser(fusion(bouts), acier(), false);
    // Coraux en volume
    var formes = { rose: [], or: [], violet: [], vert: [] }, noms = Object.keys(formes);
    [[31, 540, 1], [30, 560, 0.8], [36, 582, 1.1], [29, 604, 0.8], [433, 540, 1], [434, 562, 0.8], [428, 582, 1.1], [435, 606, 0.8], [30, 60, 1.6], [62, 34, 1.3], [96, 18, 1.2], [470, 60, 1.6], [438, 34, 1.3], [404, 18, 1.2], [40, 112, 1], [462, 112, 1]].forEach(function (q, j) {
      for (var b = 0; b < 6; b++) {
        var h = (13 + 11 * Math.abs(Math.sin(j * 3 + b * 5))) * q[2], g = new T.CylinderGeometry(1.4 * q[2], 3 * q[2], h, 6), s = new T.SphereGeometry(2.7 * q[2], 7, 6), an = b * 1.05 + j;
        g.translate(0, h / 2, 0);
        s.translate(0, h, 0);
        [g, s].forEach(function (f) {
          f.rotateZ(0.5 * Math.cos(an));
          f.rotateX(0.5 * Math.sin(an));
          f.translate(q[0] - X0 + 3 * Math.cos(an), 31, q[1] - Y0 + 3 * Math.sin(an));
          formes[noms[j % 4]].push(f);
        });
      }
    });
    noms.forEach(function (c, j) { poser(fusion(formes[c]), plastique([K.rose, K.or, K.violet, K.vert][j], { roughness: 0.4, emissive: [0x60103a, 0x5a3a00, 0x2a1070, 0x0a5030][j] }), true); });

    // Rampes : plastique transparent à la montée, puis fils d'acier
    function hauteur(r, s) {
      var haut = r.nom === 'cite' ? 74 : r.nom === 'rampeD' ? 78 : 58, m = Math.max(r.montee, 60);
      if (r.nom === 'cite') return s < 70 ? 14 + (haut - 14) * s / 70 : s > r.longueur - 60 ? haut - (haut - 22) * (s - r.longueur + 60) / 60 : haut;
      if (s < m) return 13 + (haut - 13) * (0.5 - 0.5 * Math.cos(Math.PI * s / m));
      return haut - (haut - 24) * Math.pow((s - m) / (r.longueur - m), 1.15);
    }
    function pointRail(r, s) {
      var j = 0;
      while (j < r.cumul.length - 2 && s > r.cumul[j + 1]) j++;
      var a = r.pts[j], b = r.pts[j + 1], l = r.cumul[j + 1] - r.cumul[j], q = (s - r.cumul[j]) / l;
      return { x: a[0] + (b[0] - a[0]) * q, y: a[1] + (b[1] - a[1]) * q, dx: (b[0] - a[0]) / l, dy: (b[1] - a[1]) / l };
    }
    var filets = {}, tuyaux = {}, clair = [];
    t.rails.forEach(function (r) {
      var bords = [[], [], [], []], u = [], pas = 9, fin = r.longueur, s, barres = [], coupe = r.nom === 'cite' ? 0 : r.montee * 0.9;
      for (s = 0; s <= fin; s += pas) {
        var p = pointRail(r, s), a = pointRail(r, Math.max(0, s - 12)), b = pointRail(r, Math.min(fin, s + 12)), dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, h = hauteur(r, s);
        u.push([p.x, p.y, nx, ny, h]);
        if (s < coupe) continue;
        [[-9, -12], [9, -12], [-15, 3], [15, 3]].forEach(function (e, k) { bords[k].push(new T.Vector3(p.x + nx * e[0] - X0, h + e[1], p.y + ny * e[0] - Y0)); });
        if (Math.round(s / pas) % 6 === 0) {
          barres.push(tube([new T.Vector3(p.x - nx * 15 - X0, h + 3, p.y - ny * 15 - Y0), new T.Vector3(p.x - nx * 11 - X0, h - 12, p.y - ny * 11 - Y0), new T.Vector3(p.x + nx * 11 - X0, h - 12, p.y + ny * 11 - Y0), new T.Vector3(p.x + nx * 15 - X0, h + 3, p.y + ny * 15 - Y0)], 1.3));
          if (Math.round(s / pas) % 18 === 0) barres.push(plot(p.x - nx * 17, p.y - ny * 17, 1.8, Math.max(1, h), 0, 6));
        }
      }
      var or = r.nom === 'cite', m = or ? new T.MeshStandardMaterial({ color: 0xffb720, metalness: 1, roughness: 0.16, envMapIntensity: 1.6, emissive: 0x402000 }) : acier({ roughness: 0.12 });
      filets[r.nom] = m;
      m.polygonOffset = true;
      m.polygonOffsetFactor = m.polygonOffsetUnits = -2;
      tuyaux[r.nom] = poser(fusion(bords.map(function (q) { return tube(q, 1.4); }).concat(barres)), m, true, false);
      if (or) return;
      // Goulotte transparente
      var pos = [], larg = r.demi * 0.62, prev = null;
      u.forEach(function (q, k) {
        if (k * pas > coupe + pas) return;
        var ev = Math.max(15, larg - k * 0.5 * (larg - 15) / 5), e = [[-ev, 15], [-ev, -12], [ev, -12], [ev, 15]].map(function (c) { return [q[0] + q[2] * c[0] - X0, Math.max(0.6, q[4] + c[1]), q[1] + q[3] * c[0] - Y0]; });
        if (prev) {
          for (var c = 0; c < 3; c++) pos.push.apply(pos, prev[c].concat(prev[c + 1], e[c], prev[c + 1], e[c + 1], e[c]));
        }
        prev = e;
      });
      var g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.computeVertexNormals();
      var v = poser(g, new T.MeshStandardMaterial({ color: r.nom === 'rampeG' ? K.turquoise : K.rose, roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.42, side: T.DoubleSide, envMapIntensity: 2, emissive: r.nom === 'rampeG' ? 0x0a7890 : 0x90206a, emissiveIntensity: 0.5, depthWrite: false }), false, false);
      clair.push(v);
    });

    // Bumpers
    var champignons = t.bumpers.map(function (o, k) {
      var c = [K.rouge, K.or, K.turquoise][k], groupe = new T.Group();
      var capot = toile(128, 128, function (g) {
        g.fillStyle = hex(c);
        g.fillRect(0, 0, 128, 128);
        for (var a = 0; a < 16; a++) {
          g.beginPath();
          g.moveTo(64, 64);
          g.arc(64, 64, 64, a * Math.PI / 8, (a + 0.5) * Math.PI / 8);
          g.fillStyle = 'rgba(255,255,255,.5)';
          g.fill();
        }
        g.beginPath();
        g.arc(64, 64, 25, 0, 7);
        g.fillStyle = '#fff6d8';
        g.fill();
        g.beginPath();
        for (a = 0; a < 10; a++) g[a ? 'lineTo' : 'moveTo'](64 + (a % 2 ? 9 : 21) * Math.sin(a * Math.PI / 5), 64 - (a % 2 ? 9 : 21) * Math.cos(a * Math.PI / 5));
        g.fillStyle = hex(c);
        g.fill();
      });
      var corps = new T.Mesh(new T.CylinderGeometry(o.r - 4, o.r - 2, 26, 20), plastique(0xffffff, { emissive: c, emissiveIntensity: 0.25 }));
      corps.position.y = 13;
      var jupe = new T.Mesh(new T.CylinderGeometry(o.r + 1, o.r + 1, 4, 22), acier());
      jupe.position.y = 9;
      var dessus = new T.MeshStandardMaterial({ map: capot, roughness: 0.12, emissive: 0xffffff, emissiveMap: capot, emissiveIntensity: 0.15 });
      var tete = new T.Mesh(new T.CylinderGeometry(o.r + 3, o.r + 5, 7, 24), dessus);
      tete.position.y = 31;
      [corps, jupe, tete].forEach(function (x) {
        x.castShadow = true;
        groupe.add(x);
      });
      groupe.position.set(o.x - X0, 0, o.y - Y0);
      monde.add(groupe);
      return { o: o, jupe: jupe, matiere: dessus, tete: tete };
    });

    // Lampes du plateau
    var ronde = new T.CircleGeometry(1, 20), flecheG = dessinPlat(FLECHE), chevronG = dessinPlat(CHEVRON);
    function dessinPlat(pts) {
      var s = new T.Shape();
      pts.forEach(function (p, k) { s[k ? 'lineTo' : 'moveTo'](p[0], -p[1]); });
      return new T.ShapeGeometry(s);
    }
    ronde.rotateX(-Math.PI / 2);
    flecheG.rotateX(-Math.PI / 2);
    chevronG.rotateX(-Math.PI / 2);
    var eclat = toile(64, 64, function (g) {
      var d = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      d.addColorStop(0, 'rgba(255,255,255,1)');
      d.addColorStop(0.3, 'rgba(255,255,255,.4)');
      d.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = d;
      g.fillRect(0, 0, 64, 64);
    }), halo = new T.PlaneGeometry(2, 2);
    halo.rotateX(-Math.PI / 2);
    function aureole(c, r) {
      var m = new T.Mesh(halo, new T.MeshBasicMaterial({ map: eclat, color: c, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0 }));
      m.scale.set(r, 1, r);
      monde.add(m);
      return m;
    }
    var lampes = F.LAMPES.map(function (l) {
      var f = !!l.forme, m = new T.Mesh(l.forme === 'chevron' ? chevronG : f ? flecheG : ronde, new T.MeshBasicMaterial({ color: l.couleur }));
      if (!f) m.scale.set(l.r, 1, l.r);
      m.rotation.y = -(l.a || 0);
      m.position.set(l.x - X0, 0.7, l.y - Y0);
      monde.add(m);
      var a = aureole(l.couleur, l.forme === 'chevron' ? 26 : f ? 40 : l.r * 3);
      a.position.set(l.x - X0, 2, l.y - Y0);
      return { l: l, m: m, a: a, on: new T.Color(l.couleur).multiplyScalar(1.25), off: new T.Color(l.couleur).multiplyScalar(0.16), v: 0 };
    });

    // Batteurs
    function capsule(b, marge, h) {
      var s = new T.Shape(), a = Math.asin((b.r0 - b.r1) / b.long);
      s.absarc(0, 0, b.r0 + marge, Math.PI / 2 + a, Math.PI * 1.5 - a, false);
      s.absarc(b.long, 0, b.r1 + marge, -Math.PI / 2 - a, Math.PI / 2 + a, false);
      var g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: 1.2, bevelSize: 0.8, bevelSegments: 2, curveSegments: 14 });
      g.rotateX(-Math.PI / 2);
      return g;
    }
    var batteurs = t.batteurs.map(function (b) {
      var g = new T.Group(), gomme = new T.Mesh(capsule(b, -0.6, 11), plastique(K.rouge, { roughness: 0.6 })), corps = new T.Mesh(capsule(b, -3, 20), plastique(0xfffaf0, { roughness: 0.18 })), filet = new T.Mesh(new T.BoxGeometry(b.long * 0.62, 1, 3.4), plastique(K.bleu)), axe = new T.Mesh(new T.CylinderGeometry(b.r0 * 0.5, b.r0 * 0.5, 4, 12), acier());
      gomme.position.y = 5;
      corps.position.y = 2;
      filet.position.set(b.long * 0.5, 23.4, 0);
      axe.position.y = 25;
      [gomme, corps, filet, axe].forEach(function (x) {
        x.castShadow = true;
        g.add(x);
      });
      g.position.set(b.x - X0, 0, b.y - Y0);
      monde.add(g);
      return { g: g, gomme: gomme.material };
    });
    var repere = aureole(K.vert, 16), pastille = new T.Mesh(ronde, new T.MeshBasicMaterial({ color: K.vert }));
    pastille.scale.set(5.5, 1, 5.5);
    monde.add(pastille);

    // Élastiques des triangles, cibles tombantes, portillons, tourniquet
    var elastiques = [], tombantes = [], palettes = [];
    t.murs.forEach(function (w) {
      var l = Math.hypot(w.dx, w.dy);
      if (w.type === 'sling') {
        var e = poser(new T.BoxGeometry(l, 8, 5), plastique(0xfffaf0, { roughness: 0.7 }), true);
        e.rotation.y = -Math.atan2(w.dy, w.dx);
        elastiques.push({ w: w, m: e });
      }
      if (w.type === 'tombante') {
        var c = poser(new T.BoxGeometry(l - 1, 26, 5), plastique([K.rouge, K.or, K.turquoise][tombantes.length], { emissive: [0x701010, 0x604000, 0x085060][tombantes.length] }), true);
        c.rotation.y = -Math.atan2(w.dy, w.dx);
        c.position.set((w.ax + w.bx) / 2 - X0, 13, (w.ay + w.by) / 2 - Y0);
        tombantes.push({ w: w, m: c });
      }
      if (w.type === 'portillon') poser(planche(w.ax, w.ay, w.bx, w.by, 1.6, 15, 9), acier({ color: w.porte ? 0xffc21a : K.acier }), true);
    });
    var tq = t.capteurs.filter(function (c) { return c.type === 'tourniquet'; })[0], toupie = poser(new T.BoxGeometry(44, 26, 1.6), new T.MeshStandardMaterial({ map: decor, metalness: 0.4, roughness: 0.2, emissive: 0x552200 }), true), axeT = poser(planche(tq.x - 30, tq.y, tq.x + 30, tq.y, 2, 2, 26), acier(), true);
    axeT.name = 'axe';
    toupie.position.set(tq.x - X0, 27, tq.y - Y0);
    var angleT = 0, vitesseT = 0;

    // Épave : trou et coque de navire
    var ep = t.epave, trou = poser(new T.CylinderGeometry(ep.r, ep.r, 0.6, 24), new T.MeshBasicMaterial({ color: 0x000008 }), false);
    trou.position.set(ep.x - X0, 0.6, ep.y - Y0);
    poser(anneau(ep.x, ep.y, ep.r + 1.5, 2, 1), acier(), false);
    var coque = [], c1 = new T.SphereGeometry(30, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    c1.scale(1.5, 0.75, 0.62);
    c1.rotateZ(0.22);
    c1.rotateY(-0.85);
    c1.translate(ep.x + 34 - X0, 47, ep.y - 28 - Y0);
    coque.push(c1);
    [[-12, 40], [10, 52]].forEach(function (q) {
      var m = new T.CylinderGeometry(1.4, 2, q[1], 7);
      m.translate(0, q[1] / 2, 0);
      m.rotateZ(0.25);
      m.translate(ep.x + 34 + q[0] * 0.7 - X0, 38, ep.y - 28 + q[0] * 0.7 - Y0);
      coque.push(m);
    });
    poser(fusion(coque), plastique(0x9a5a24, { roughness: 0.75, side: T.DoubleSide, emissive: 0x2a1406 }), true);
    var voile = new T.PlaneGeometry(30, 24, 4, 1);
    voile.rotateY(0.7);
    voile.translate(ep.x + 38 - X0, 68, ep.y - 24 - Y0);
    poser(voile, plastique(0xffe8c0, { side: T.DoubleSide, roughness: 0.8 }), true);

    // Bathyscaphe suspendu
    var sousMarin = new T.Group();
    (function () {
      function ajouter(g, m, x, y, z) {
        var q = new T.Mesh(g, m);
        q.position.set(x, y, z);
        q.castShadow = true;
        sousMarin.add(q);
        return q;
      }
      var jaune = plastique(K.or, { roughness: 0.2, metalness: 0.2 }), rouge = plastique(K.rouge, { roughness: 0.3 });
      ajouter(new T.SphereGeometry(15, 20, 14), jaune, 0, 0, 0).scale.set(1.6, 1, 1);
      ajouter(new T.CylinderGeometry(5, 6, 9, 12), rouge, -2, 16, 0);
      ajouter(new T.BoxGeometry(9, 18, 2), rouge, -24, 0, 0);
      ajouter(new T.BoxGeometry(9, 2, 18), rouge, -24, 0, 0);
      [[10, 5, 12.4], [-3, 5, 13.6]].forEach(function (p) {
        ajouter(new T.TorusGeometry(4, 1.3, 7, 14), acier(), p[0], p[1], p[2]);
        ajouter(new T.CircleGeometry(4, 14), new T.MeshBasicMaterial({ color: 0x9af0ff }), p[0], p[1], p[2] + 0.4);
      });
      ajouter(new T.SphereGeometry(4, 10, 8), new T.MeshBasicMaterial({ color: 0xfff6c0 }), 24, -3, 0);
      sousMarin.position.set(330 - X0, 88, 66 - Y0);
      sousMarin.rotation.y = 2.75;
      monde.add(sousMarin);
    })();

    // Kraken
    var krakenG = new T.Group(), peau = plastique(0x8a3cff, { roughness: 0.28, emissive: 0x2a0a70, emissiveIntensity: 0.8 }), ventouse = plastique(0xffd0e8, { roughness: 0.4 }), oeil = plastique(0xfff8d0, { emissive: 0xffe070, emissiveIntensity: 0.5 }), noir = new T.MeshBasicMaterial({ color: 0x120418 });
    var tete = new T.Mesh(new T.SphereGeometry(26, 24, 18), peau);
    tete.scale.set(1, 1.12, 1.18);
    tete.position.set(0, 26, -10);
    tete.castShadow = true;
    krakenG.add(tete);
    var yeux = [-10, 10].map(function (x) {
      var o = new T.Mesh(new T.SphereGeometry(8.6, 14, 12), oeil), p = new T.Mesh(new T.SphereGeometry(3.6, 10, 8), noir), s = new T.Mesh(new T.BoxGeometry(17, 4, 6), peau);
      o.position.set(x, 42, 11);
      p.position.set(x, 47, 15.5);
      s.position.set(x, 51, 5);
      s.rotation.z = x < 0 ? -0.4 : 0.4;
      krakenG.add(o, p, s);
      return { o: o, p: p, s: s, x: x };
    });
    krakenG.position.set(230 - X0, 34, 278 - Y0);
    monde.add(krakenG);
    var NB = 15, bras = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), peau, 6 * NB), ronds = new T.InstancedMesh(new T.SphereGeometry(1, 6, 5), ventouse, 6 * NB), mat = new T.Matrix4(), chute = [0, 0, 0, 0, 0, 0];
    bras.castShadow = true;
    bras.frustumCulled = ronds.frustumCulled = false;
    monde.add(bras, ronds);
    function animerKraken(partie, temps, dt) {
      var vaincu = fete && fete.mission === 3 && fete.t > 0.5 && fete.t < 4.2, actif = partie.jeu.aimant || vaincu, reste = vaincu ? 0 : actif ? Math.max(1, Math.ceil(6 * (partie.but - partie.fait) / partie.but)) : 6, b = partie.jeu.billes[0], tt = calme ? 0 : temps, k, j;
      peau.color.setHex(actif ? 0xff4a1a : 0x8a3cff);
      peau.emissive.setHex(actif ? 0x8a1400 : 0x2a0a70);
      feuKraken.intensity = actif ? 150 + 50 * Math.sin(tt * 6) : 0;
      krakenG.position.y = 34 + (actif ? 7 : 0) + 2 * Math.sin(tt * 1.6);
      var dx = b ? Math.max(-1, Math.min(1, (b.x - 230) / 140)) : 0;
      krakenG.rotation.y = dx * 0.5;
      yeux.forEach(function (y) {
        y.o.scale.y = actif ? 1 : 0.35;
        y.p.visible = y.s.visible = actif;
      });
      for (k = 0; k < 6; k++) {
        chute[k] += ((k >= reste ? 1 : 0) - chute[k]) * Math.min(1, 4 * dt);
        var a = -0.35 + k * (Math.PI + 0.7) / 5, vague = Math.sin(tt * 2 + k * 1.3);
        for (j = 0; j < NB; j++) {
          var u = j / (NB - 1), rr = 16 + 62 * u, an = a + 0.5 * u * u * (k < 3 ? 1 : -1) * (1 + 0.4 * vague), h = 34 + (22 * Math.sin(u * 3.1) + 16 * u * u * (1 + 0.6 * vague)) * (1 - chute[k]) - 30 * chute[k] * u, r = 8.2 * (1 - 0.78 * u);
          var x = 230 - X0 + rr * Math.cos(an) * 0.86, z = 278 - Y0 + rr * Math.sin(an) * 0.8;
          mat.makeScale(r, r, r).setPosition(x, h, z);
          bras.setMatrixAt(k * NB + j, mat);
          var v = j % 2 ? r * 0.42 : 0.001;
          mat.makeScale(v, v, v).setPosition(x + r * 0.25, h + r * 0.72, z + r * 0.45);
          ronds.setMatrixAt(k * NB + j, mat);
        }
      }
      bras.instanceMatrix.needsUpdate = ronds.instanceMatrix.needsUpdate = true;
    }

    // Billes et traînées
    var chromeBille = new T.MeshStandardMaterial({ color: 0xffffff, metalness: 0.55, roughness: 0.16, envMapIntensity: 1.7, emissive: 0x7c8fa8, emissiveIntensity: 0.75 }), formeBille = new T.SphereGeometry(13, 28, 20), billes = [], silhouette = new T.MeshBasicMaterial({ color: 0xdff2ff, transparent: true, opacity: 0.6, depthFunc: T.GreaterDepth, depthWrite: false });
    for (i = 0; i < 6; i++) {
      var bi = new T.Mesh(formeBille, chromeBille);
      bi.castShadow = true;
      bi.visible = false;
      monde.add(bi);
      // Silhouette dessinée seulement là où un décor passe devant : la bille ne disparaît jamais
      var ombree = new T.Mesh(formeBille, silhouette);
      ombree.renderOrder = 50;
      bi.add(ombree);
      billes.push({ m: bi, a: aureole(0xcfeaff, 32), z: 13, s: ombree });
    }
    // Éclats
    var NE = 260, eclats = [], semis = new T.InstancedMesh(new T.OctahedronGeometry(1), new T.MeshBasicMaterial({ color: 0xffffff }), NE), teinte = new T.Color();
    semis.frustumCulled = false;
    for (i = 0; i < NE; i++) {
      semis.setColorAt(i, teinte.setHex(0xffffff));
      mat.makeScale(0, 0, 0);
      semis.setMatrixAt(i, mat);
    }
    monde.add(semis);
    // Fête : ondes de lumière et faisceaux
    var ondes = [0, 1, 2].map(function () {
      var g = new T.RingGeometry(0.86, 1, 56);
      g.rotateX(-Math.PI / 2);
      var m = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
      m.visible = false;
      monde.add(m);
      return m;
    }), faisceaux = [K.turquoise, K.rose, K.or, K.vert].map(function (c, j) {
      var g = new T.ConeGeometry(58, 900, 20, 1, true);
      g.translate(0, -450, 0);
      var m = new T.Mesh(g, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.2, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
      m.position.set(-165 + j * 110, 190, -30 - Y0);
      m.visible = false;
      monde.add(m);
      return m;
    }), fete = null, SCENES = [[232, 380], [232, 400], [232, 380], [230, 283], [100, 280], [232, 60]], ARC = [K.or, K.rose, K.turquoise, K.vert, K.orange, K.violet];
    function bouquet(x, y, c, n) {
      for (var k = 0; k < n; k++) {
        var a = 6.28 * Math.random(), v = 40 + 210 * Math.random();
        eclats[prochain] = { x: x, y: y, h: 60, vx: v * Math.cos(a), vy: v * Math.sin(a), vh: 120 + 240 * Math.random(), t: 0, d: 0.8 + 0.6 * Math.random(), r: 3.4 + 3.4 * Math.random() };
        semis.setColorAt(prochain, teinte.setHex(k % 4 ? c : K.blanc));
        prochain = (prochain + 1) % NE;
      }
      semis.instanceColor.needsUpdate = true;
    }
    function animerFete(dt) {
      var zoom = 1, expo = 1;
      if (fete) {
        fete.t += dt;
        var t = fete.t, u = t / fete.d, fin = Math.max(0, Math.min(1, (fete.d - t) / 0.5)), c = ARC[Math.floor(t * 5) % ARC.length];
        if (fete.n > 1) {
          zoom = 1 + (fete.n === 3 ? 0.2 : 0.13) * Math.min(1, t / 0.5) * fin;
          expo = 1 + (t < 0.18 && !calme ? 1.3 * (1 - t / 0.18) : 0.18 * Math.sin(t * 9) * (calme ? 0 : 1));
          eclair.color.setHex(c);
          eclair.position.set(fete.x - X0, 130, fete.y - Y0);
          feu = 420 * fin;
          if (t > fete.bouquet && !calme && fin === 1) {
            fete.bouquet = t + (fete.n === 3 ? 0.17 : 0.24);
            bouquet(70 + 330 * Math.random(), 90 + 520 * Math.random(), c, 24);
          }
        }
        ondes.forEach(function (o, j) {
          var v = (t - j * 0.28) % (fete.n > 1 ? 1.3 : 9);
          o.visible = v > 0 && v < 1.1 && !calme;
          if (!o.visible) return;
          o.position.set(fete.x - X0, 34, fete.y - Y0);
          o.scale.setScalar(20 + 560 * v);
          o.material.color.setHex(ARC[(j * 2 + Math.floor(t)) % ARC.length]);
          o.material.opacity = 0.75 * (1 - v / 1.1) * fin;
        });
        faisceaux.forEach(function (f, j) {
          f.visible = fete.n === 3;
          f.rotation.x = -1.0 + 0.16 * Math.sin(t * 1.7 + j);
          f.rotation.z = 0.4 * Math.sin(t * 1.4 + j * 1.6);
          f.material.opacity = 0.2 * Math.min(1, t * 2) * fin;
        });
        if (u >= 1) {
          fete = null;
          ondes.concat(faisceaux).forEach(function (o) { o.visible = false; });
        }
      }
      rendu.toneMappingExposure = expo;
      grossi = zoom;
    }
    var prochain = 0, textes = [], feu = 0, dessusCtx = null, calque = document.createElement('canvas'), largeur = 0, haut = 0, qualite, grossi = 1;
    calque.style.pointerEvents = 'none';
    scene2.appendChild(calque);
    dessusCtx = calque.getContext('2d');
    var v3 = new T.Vector3();

    // Maelström : disque peint qui tourne au centre
    var remous = toile(256, 256, function (g, L) {
      var m = L / 2, d = g.createRadialGradient(m, m, 4, m, m, m);
      d.addColorStop(0, '#04102e');
      d.addColorStop(0.55, '#0f63b8');
      d.addColorStop(1, '#19d3e6');
      g.fillStyle = d;
      g.beginPath();
      g.arc(m, m, m, 0, 7);
      g.fill();
      g.lineCap = 'round';
      for (var n = 0; n < 5; n++) {
        g.beginPath();
        for (var s = 0; s <= 40; s++) {
          var a = n * 1.2566 + s * 0.085, r = 10 + s * 2.85;
          g[s ? 'lineTo' : 'moveTo'](m + r * Math.cos(a), m + r * Math.sin(a));
        }
        g.strokeStyle = n % 2 ? '#ffffff' : '#ffd24a';
        g.lineWidth = 9;
        g.stroke();
      }
    });
    var disque = new T.Mesh(ronde, new T.MeshBasicMaterial({ map: remous })), cercle = aureole(K.turquoise, t.maelstrom.r * 3), angleM = 0;
    disque.scale.set(t.maelstrom.r, 1, t.maelstrom.r);
    disque.position.set(t.maelstrom.x - X0, 0.6, t.maelstrom.y - Y0);
    cercle.position.set(t.maelstrom.x - X0, 2.2, t.maelstrom.y - Y0);
    monde.add(disque);
    // Coquillages à perles sur les saillies des bords
    [[37, 556, 1], [427, 556, -1]].forEach(function (q, j) {
      var cotes = [];
      for (var n = -3; n <= 3; n++) {
        var g = new T.SphereGeometry(1, 10, 8);
        g.scale(4.2, 5, 15 - Math.abs(n) * 1.4);
        g.translate(0, 0, -11);
        g.rotateY(n * 0.27);
        cotes.push(g);
      }
      var coque = poser(fusion(cotes), plastique(j ? 0xffa0d0 : 0xffb870, { roughness: 0.25 }), true), perle = poser(new T.SphereGeometry(7, 18, 14), acier({ color: 0xfff6e8, roughness: 0.12, metalness: 0.35 }), true);
      coque.scale.setScalar(1.55);
      perle.scale.setScalar(1.35);
      coque.position.set(q[0] - 8 * q[2] - X0, 50, q[1] + 22 - Y0);
      coque.rotation.y = -q[2] * 0.7;
      coque.rotation.x = 0.35;
      perle.position.set(q[0] - 3 * q[2] - X0, 60, q[1] + 20 - Y0);
    });
    // Trident doré, dressé près du batteur du haut
    var dents = [plot(436, 262, 2.6, 62, 0, 10)];
    [-11, 0, 11].forEach(function (x) {
      dents.push(plot(436 + x, 262, 2, x ? 22 : 30, 62, 8));
      dents.push(tube([new T.Vector3(436 + x - X0, 62, 262 - Y0), new T.Vector3(436 - X0, 60, 262 - Y0)], 2));
    });
    poser(fusion(dents), new T.MeshStandardMaterial({ color: 0xffb720, metalness: 0.6, roughness: 0.3, emissive: 0x9a5a00 }), true);
    // Triton : visée lumineuse vers la porte, et jets des geysers
    var faisceauG = new T.PlaneGeometry(300, 9);
    faisceauG.rotateX(-Math.PI / 2);
    faisceauG.translate(-150, 0, 0);
    var visee = new T.Mesh(faisceauG, new T.MeshBasicMaterial({ color: K.or, transparent: true, opacity: 0.85, depthTest: false, depthWrite: false }));
    visee.position.set(t.triton.x - X0, 34, t.triton.y - Y0);
    visee.renderOrder = 60;
    monde.add(visee);
    var trident = aureole(K.or, 60), jetG = new T.CylinderGeometry(11, 5, 150, 14, 1, true);
    trident.position.set(t.triton.x - X0, 30, t.triton.y - Y0);
    jetG.translate(0, 75, 0);
    var jets = [37, 427].map(function (x) {
      var m = new T.Mesh(jetG, new T.MeshBasicMaterial({ color: 0x4fb8ff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
      m.position.set(x - X0, 0, 740 - Y0);
      m.visible = false;
      monde.add(m);
      return { x: x, m: m, t: 9 };
    });
    // Décor fixe : dessiné une seule fois dans une image, avec sa profondeur. Chaque image ne redessine que ce qui bouge.
    var MOBILE = 0, FIXE = 1, fond = null, profondeur = null, lueur = aureole(0xffffff, 170), lueurKraken = aureole(K.orange, 190);
    lueurKraken.position.set(230 - X0, 36, 290 - Y0);
    var ecranFond = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
      uniforms: { image: { value: null }, loin: { value: null }, gain: { value: 1 } },
      vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      // Profondeur lue en haute précision : sans cela, les puces de mobiles font passer la bille sous le plateau.
      // Le décor est reculé d'un cheveu (2 mm) pour que les lampes posées dessus restent toujours visibles
      fragmentShader: 'precision highp float; uniform sampler2D image; uniform highp sampler2D loin; uniform float gain; varying vec2 u; void main() { gl_FragColor = vec4(texture2D(image, u).rgb * gain, 1.0); gl_FragDepth = min(1.0, texture2D(loin, u).r + 0.0008); }',
      depthFunc: T.AlwaysDepth, toneMapped: false
    }));
    ecranFond.frustumCulled = false;
    ecranFond.renderOrder = -1000;
    ecranFond.visible = false;
    var mobiles = new Set();
    batteurs.forEach(function (b) { mobiles.add(b.g); });
    billes.forEach(function (b) { mobiles.add(b.m).add(b.a); });
    elastiques.concat(tombantes).forEach(function (e) { mobiles.add(e.m); });
    champignons.forEach(function (c) { mobiles.add(c.jupe.parent); });
    lampes.forEach(function (l) { mobiles.add(l.m).add(l.a); });
    clair.concat(ondes, faisceaux, [disque, cercle, visee, trident, jets[0].m, jets[1].m, toupie, sousMarin, krakenG, bras, ronds, semis, pastille, repere, lueur, lueurKraken, maisons]).forEach(function (o) { mobiles.add(o); });
    monde.children.forEach(function (o) {
      if (o.isLight) return o.layers.enableAll();
      var mobile = mobiles.has(o);
      o.traverse(function (q) {
        q.layers.set(mobile ? MOBILE : FIXE);
        if (mobile) q.receiveShadow = false;
      });
    });
    monde.add(ecranFond);
    rendu.shadowMap.autoUpdate = false;
    canevas.addEventListener('webglcontextrestored', function () { oublierFond(); });
    function oublierFond() {
      if (fond) fond.dispose();
      if (profondeur) {
        profondeur.depthTexture.dispose();
        profondeur.dispose();
      }
      fond = profondeur = null;
    }
    function dessinerFond() {
      var L = canevas.width, H = canevas.height, vues = billes.map(function (b) { return b.m.visible; }), feux = [eclair.intensity, feuKraken.intensity];
      oublierFond();
      billes.forEach(function (b) { b.m.visible = false; });
      eclair.intensity = feuKraken.intensity = 0;
      ecranFond.visible = false;
      rendu.toneMappingExposure = 1;
      profondeur = new T.WebGLRenderTarget(L, H, { minFilter: T.NearestFilter, magFilter: T.NearestFilter });
      profondeur.depthTexture = new T.DepthTexture(L, H, T.UnsignedIntType);
      // Ombres de tous les objets, puis profondeur et couleurs du décor seul
      camera.layers.enableAll();
      rendu.shadowMap.needsUpdate = true;
      rendu.setRenderTarget(profondeur);
      rendu.render(monde, camera);
      camera.layers.set(FIXE);
      rendu.render(monde, camera);
      rendu.setRenderTarget(null);
      // Sans lissage, le décor est dessiné deux fois plus grand puis réduit : ses bords restent nets
      var fin = rendu.getPixelRatio();
      if (F.tele) rendu.setPixelRatio(2 * fin);
      rendu.render(monde, camera);
      fond = new T.FramebufferTexture(canevas.width, canevas.height);
      fond.minFilter = fond.magFilter = T.LinearFilter;
      rendu.copyFramebufferToTexture(new T.Vector2(0, 0), fond);
      if (F.tele) rendu.setPixelRatio(fin);
      camera.layers.set(MOBILE);
      ecranFond.material.uniforms.image.value = fond;
      ecranFond.material.uniforms.loin.value = profondeur.depthTexture;
      ecranFond.visible = true;
      billes.forEach(function (b, k) { b.m.visible = vues[k]; });
      eclair.intensity = feux[0];
      feuKraken.intensity = feux[1];
      mesure = { n: -5, t: 0, lentes: 0, avant: 0 };
    }
    // Allègement : nombre de points dessinés selon ce que l'appareil supporte
    var POINTS = [450000, 850000, 1500000, 2300000], mesure = { n: -5, t: 0, lentes: 0, avant: 0 };
    qualite = qualite0 === undefined ? (F.tele ? 1 : 3) : qualite0;
    /** Mesure le vrai temps entre deux images et allège vite, en une demi-seconde de jeu. */
    function surveiller() {
      var a = performance.now(), d = a - mesure.avant;
      mesure.avant = a;
      if (d > 2000 || fete) return;
      if (++mesure.n <= 0) return;
      mesure.t += d;
      mesure.lentes += d > 25 ? 1 : 0;
      if (mesure.n < 40 && (mesure.t < 1000 || mesure.n < 5)) return;
      var moyen = mesure.t / mesure.n, lent = mesure.lentes > mesure.n * (F.tele ? 0.2 : 0.5);
      mesure = { n: 0, t: 0, lentes: 0, avant: a };
      if (!lent) return;
      if (qualite > 0) {
        qualite = Math.max(0, qualite - (moyen > 55 ? 2 : 1));
        retailler();
      } else if (moyen > 40) api.trop = true;
    }

    /** Règle la caméra pour que la table remplisse l'écran, quelle que soit sa forme. */
    function cadrer() {
      var elevation = 1.02, coins = [[8, 0, 880], [492, 0, 880], [0, 60, 905], [500, 60, 905], [0, 60, 10], [500, 60, 10], [250, 150, -26]], d, cible = 0;
      camera.aspect = largeur / haut;
      function essai(dist, z) {
        camera.position.set(0, dist * Math.sin(elevation), z + dist * Math.cos(elevation));
        camera.lookAt(0, 0, z);
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();
        var x = 0, y0 = 9, y1 = -9;
        coins.forEach(function (c, k) {
          v3.set(c[0] - X0, c[1], c[2] - Y0).project(camera);
          if (k !== 2 && k !== 3) x = Math.max(x, Math.abs(v3.x));
          y0 = Math.min(y0, v3.y);
          y1 = Math.max(y1, v3.y);
        });
        return { x: x, y0: y0, y1: y1 };
      }
      for (d = 3800; d > 900; d -= 15) {
        var r;
        for (var k = 0; k < 5; k++) {
          r = essai(d, cible);
          cible -= (r.y0 + r.y1) / 2 * d * 0.24;
        }
        if (r.x > 1.0 || r.y1 - r.y0 > 2.0) break;
      }
      essai(d + 15, cible);
      // Champ de profondeur serré autour de la table, pour des comparaisons fines
      camera.near = Math.max(50, d - 900);
      camera.far = d + 1100;
      camera.updateProjectionMatrix();
    }
    function adapter() {
      rendu.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(POINTS[qualite] / (largeur * haut))));
    }
    function retailler() {
      adapter();
      rendu.setSize(largeur, haut);
      oublierFond();
    }
    var api = {
      relief: true,
      tailler: function () {
        var z = scene2.getBoundingClientRect();
        if (!z.width || !z.height) return;
        largeur = z.width;
        haut = z.height;
        retailler();
        var k = Math.min(1.5, window.devicePixelRatio || 1);
        calque.width = largeur * k;
        calque.height = haut * k;
        calque.style.width = largeur + 'px';
        calque.style.height = haut + 'px';
        cadrer();
      },
      reagir: function (e, texte, gros) {
        var c = { bumper: K.or, cible: K.corail, banc: K.or, rampe: K.turquoise, orbite: K.vert, saisie: K.orange, relance: K.orange, sling: K.blanc, couloir: K.rose, epave: K.or, tourniquet: K.rose, geyser: 0xbff4ff, tirTriton: K.or, triton: K.turquoise }[e.type], n = { bumper: 9, cible: 10, banc: 26, rampe: 18, orbite: 12, saisie: 18, relance: 14, sling: 5, couloir: 8, epave: 20, tourniquet: 8, geyser: 30, tirTriton: 16, triton: 12 }[e.type] || 0;
        if (e.type === 'tourniquet') vitesseT = 34;
        if (e.type === 'geyser') jets.forEach(function (q) { if (Math.abs(q.x - e.x) < 40) q.t = 0; });
        if (c && !calme) {
          eclair.color.setHex(c);
          eclair.position.set(e.x - X0, 70, e.y - Y0);
          lueur.position.set(e.x - X0, 40, e.y - Y0);
          lueur.material.color.setHex(c);
          feu = n > 12 ? 330 : 190;
        }
        for (var k = 0; k < n && !calme; k++) {
          var a = 6.28 * Math.random(), v = 60 + 190 * Math.random();
          eclats[prochain] = { x: e.x, y: e.y, h: 24, vx: v * Math.cos(a), vy: v * Math.sin(a), vh: 90 + 150 * Math.random(), t: 0, d: 0.4 + 0.4 * Math.random(), r: 1.6 + 2 * Math.random() };
          semis.setColorAt(prochain, teinte.setHex(k % 3 ? c : K.blanc));
          prochain = (prochain + 1) % NE;
        }
        if (n && semis.instanceColor) semis.instanceColor.needsUpdate = true;
        if (texte) textes.push({ x: e.x, y: e.y, t: 0, texte: texte, gros: gros });
      },
      /** Prépare d'avance tout ce qui est caché, pour éviter un à-coup à la première fête. */
      preparer: function () {
        var caches = [];
        monde.traverse(function (o) {
          if (!o.visible) caches.push(o);
          o.visible = true;
        });
        rendu.compile(monde, camera);
        caches.forEach(function (o) { o.visible = false; });
      },
      vider: function () {
        textes = [];
        fete = null;
        ondes.concat(faisceaux).forEach(function (o) { o.visible = false; });
      },
      /** Lance une fête : 1 joli coup, 2 mission, 3 kraken ou cité. */
      feter: function (n, mission, duree) {
        if (fete && fete.n > n) return;
        var s = SCENES[mission] || [232, 420];
        fete = { n: n, t: 0, d: duree || [0, 1, 2.6, 5][n], x: s[0], y: s[1], mission: mission, bouquet: 0.1 };
      },
      dessiner: function (partie, traces, temps, dt, secousse) {
        var jeu = partie.jeu, k, tt = calme ? 0.3 : temps;
        jeu.batteurs.forEach(function (b, j) {
          batteurs[j].g.rotation.y = -b.a;
          batteurs[j].gomme.color.setHex(partie.tilt ? 0x555555 : K.rouge);
        });
        // École : point à frapper, sur le batteur concerné
        var lecon = partie.ecole ? F.LECONS[partie.lecon] : null;
        pastille.visible = repere.visible = !!lecon;
        if (lecon) {
          var bb = jeu.batteurs[lecon.bat], px = bb.def.x + Math.cos(bb.a) * bb.def.long * lecon.pos - X0, pz = bb.def.y + Math.sin(bb.a) * bb.def.long * lecon.pos - Y0;
          pastille.position.set(px, 27, pz);
          repere.position.set(px, 28, pz);
          repere.material.opacity = 0.6 + 0.4 * Math.sin(tt * 7);
        }
        billes.forEach(function (x, j) {
          var b = jeu.billes[j];
          x.m.visible = x.a.visible = !!b;
          if (!b) return;
          var h = 13;
          if (b.rail) {
            var r = t.rails.filter(function (q) { return q.nom === b.rail.def.nom; })[0];
            h = hauteur(r, b.rail.s) + 3;
          } else if (b.cale) h = -30;
          else if (b.prise) h = 22;
          x.z += (h - x.z) * Math.min(1, 22 * dt);
          x.m.position.set(b.x - X0, x.z, b.y - Y0);
          x.m.rotation.x += b.vy * dt / 13;
          x.m.rotation.z -= b.vx * dt / 13;
          x.a.position.set(b.x - X0, 1.6, b.y - Y0);
          x.a.material.opacity = b.cale ? 0 : 0.6;
          x.s.visible = !b.cale;
        });
        elastiques.forEach(function (e) {
          var f = e.w.flash === undefined ? 0 : 0;
          jeu.table.murs.forEach(function (w) { if (w.type === 'sling' && w.ax === e.w.ax && w.flash !== undefined) f = Math.max(0, 1 - (jeu.t - w.flash) / 0.16); });
          e.m.position.set((e.w.ax + e.w.bx) / 2 + e.w.nx * 7 * f - X0, 13, (e.w.ay + e.w.by) / 2 + e.w.ny * 7 * f - Y0);
        });
        tombantes.forEach(function (c) { c.m.position.y += ((jeu.baisse[c.w.id] ? -14 : 13) - c.m.position.y) * Math.min(1, 18 * dt); });
        champignons.forEach(function (c, j) {
          var o = jeu.table.bumpers[j], f = o.flash === undefined ? 0 : Math.max(0, 1 - (jeu.t - o.flash) / 0.22);
          c.matiere.emissiveIntensity = (partie.cibles.bumpers ? 0.6 + 0.35 * Math.sin(tt * 7) : 0.16) + 1.9 * f + 0.08 * Math.sin(tt * 3 + j * 2);
          c.jupe.position.y = 9 - 5 * f;
          c.tete.position.y = 31 - 2 * f;
        });
        jeu.table.rails.forEach(function (r) {
          var f = r.flash === undefined ? 0 : Math.max(0, 1 - (jeu.t - r.flash) / 0.8), m = filets[r.nom];
          m.emissive.setHex(r.nom === 'cite' ? 0xff9000 : r.nom === 'rampeG' ? K.turquoise : K.rose);
          // Le rail n'est redessiné que pendant son éclair
          tuyaux[r.nom].layers[f > 0 ? 'enable' : 'disable'](MOBILE);
          m.emissiveIntensity = (r.nom === 'cite' ? 0.14 : 0) + 0.9 * f;
        });
        vitesseT *= 1 - Math.min(1, 1.5 * dt);
        angleT += vitesseT * dt;
        toupie.rotation.x = angleT;
        angleM += (jeu.maelstrom || 0.05) * 7 * dt * (calme ? 0 : 1);
        disque.rotation.y = -angleM;
        cercle.material.opacity = jeu.maelstrom ? 0.35 + 0.2 * Math.sin(tt * 5) : 0;
        cercle.visible = !!jeu.maelstrom;
        var tenue = jeu.billes.filter(function (b) { return b.triton; })[0];
        visee.visible = trident.visible = !!tenue;
        if (tenue) {
          var va = F.viseeTriton(jeu, tenue), juste = Math.abs(va - t.triton.centre) < t.triton.tolerance;
          visee.rotation.y = -va;
          visee.scale.z = juste ? 1.8 : 1;
          visee.material.color.setHex(juste ? 0x35ff7a : 0xffb020);
          trident.material.color.setHex(juste ? 0x35ff7a : K.or);
          trident.material.opacity = 0.8;
        }
        jets.forEach(function (q) {
          q.t += dt;
          q.m.visible = q.t < 0.9;
          if (!q.m.visible) return;
          q.m.scale.set(1 + q.t, Math.min(1, q.t * 7) * (1 - 0.5 * q.t), 1 + q.t);
          q.m.material.opacity = 0.42 * (1 - q.t / 0.9);
        });
        lampes.forEach(function (q) {
          var l = q.l, v = 0, bat = calme ? 1 : 0.5 + 0.5 * Math.sin(tt * 7);
          if (l.rang !== undefined) bat = calme ? 1 : Math.max(0, Math.sin(tt * 8 - l.rang * 1.1));
          if (l.but && partie.defi && partie.defi.but === l.but) v = calme ? 1 : Math.sin(tt * 16) > 0 ? 1 : 0.1;
          else if (l.naufrage) v = partie.naufrages >= l.naufrage ? 1 : 0;
          else if (l.frein) v = jeu.billes.some(function (b) { return !b.rail && Math.hypot(b.x - l.x, b.y - l.y) < 48; }) ? 1 : 0;
          else if (l.retour) v = jeu.t < partie.charge ? bat : 0;
          else if (l.perle) v = partie.perles >= l.perle ? 1 : 0;
          else if (l.but) v = partie.cibles[l.but] ? 0.35 + 0.65 * bat : partie.aides[l.but] ? 0.7 * bat : 0;
          else if (l.mission !== undefined) v = partie.ecole ? 0 : l.mission < partie.mission || partie.victoires ? 1 : l.mission === partie.mission ? bat : 0;
          else if (l.bonus) v = partie.multiplicateur >= l.bonus ? 1 : 0;
          else if (l.dauphin) v = partie.dauphin ? 0.75 + 0.25 * bat : 0;
          else if (l.couloir) v = partie.adresse === l.couloir ? bat : jeu.allumes[l.couloir] ? 1 : 0;
          else if (l.epave) v = partie.choix ? 1 : partie.naufrages === 2 ? bat : 0.4 + 0.4 * Math.sin(tt * 2.4);
          if (fete) v = calme ? 1 : 0.5 + 0.5 * Math.sin(fete.t * 15 - Math.hypot(l.x - fete.x, l.y - fete.y) * 0.035);
          q.v += (v - q.v) * Math.min(1, 16 * dt);
          q.m.material.color.copy(q.off).lerp(q.on, q.v);
          q.a.material.opacity = 0.6 * q.v;
          q.a.visible = q.v > 0.02;
        });
        vitre.color.setHex(0x5a3010).lerp(teinte.setHex(0xffd860), partie.victoires ? 1 : Math.min(1, partie.mission / 5) * (0.85 + 0.15 * Math.sin(tt * 4)));
        sousMarin.position.y = 88 + 4 * Math.sin(tt * 1.1);
        sousMarin.rotation.z = 0.06 * Math.sin(tt * 0.9);
        animerKraken(partie, temps, dt);
        if (fete && fete.mission === 3) {
          // Le kraken tremble, vire au blanc, puis sombre
          var kt = fete.t;
          peau.color.setHex(Math.floor(kt * 12) % 2 && kt < 1.6 && !calme ? 0xffffff : 0xff4a1a);
          krakenG.position.y = 38 - 95 * Math.max(0, Math.min(1, (kt - 1.3) / 1.6)) + 100 * Math.max(0, Math.min(1, (kt - 4.2) / 0.8));
          krakenG.rotation.y = calme ? 0 : 0.35 * Math.sin(kt * 30) * Math.max(0, 1 - kt / 1.6);
        }
        if (fete && fete.n === 3) vitre.color.setHex(ARC[Math.floor(fete.t * 6) % ARC.length]);
        animerFete(dt);
        feu *= 1 - Math.min(1, 7 * dt);
        eclair.intensity = feu;
        for (k = 0; k < NE; k++) {
          var e = eclats[k];
          if (!e) continue;
          e.t += dt;
          if (e.t > e.d) {
            mat.makeScale(0, 0, 0);
            eclats[k] = null;
          } else {
            e.x += e.vx * dt;
            e.y += e.vy * dt;
            e.h += e.vh * dt;
            e.vh -= 420 * dt;
            var rr = e.r * (1 - e.t / e.d);
            mat.makeScale(rr, rr, rr).setPosition(e.x - X0, Math.max(1, e.h), e.y - Y0);
          }
          semis.setMatrixAt(k, mat);
          semis.instanceMatrix.needsUpdate = true;
        }
        var dec = secousse > 0 && !calme ? 7 * Math.sin(secousse * 60) * secousse / 0.2 : 0;
        lueur.material.opacity = Math.min(0.55, feu / 500);
        lueur.visible = feu > 4;
        lueurKraken.material.opacity = feuKraken.intensity / 480;
        lueurKraken.visible = feuKraken.intensity > 0;
        // Secousse et zoom : l'image entière bouge, sans rien recalculer
        var bouge = dec || grossi > 1.0005 ? 'translateX(' + dec.toFixed(1) + 'px) scale(' + grossi.toFixed(4) + ')' : '';
        if (canevas.style.transform !== bouge) canevas.style.transform = calque.style.transform = bouge;
        if (!fond) dessinerFond();
        ecranFond.material.uniforms.gain.value = rendu.toneMappingExposure;
        rendu.render(monde, camera);
        surveiller();

        // Points gagnés, par-dessus
        if (!textes.length && !calque.plein) return;
        calque.plein = textes.length > 0;
        calque.style.visibility = calque.plein ? '' : 'hidden';
        var g = dessusCtx, dpr = calque.width / largeur;
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, largeur, haut);
        g.textAlign = 'center';
        g.lineJoin = 'round';
        textes = textes.filter(function (q) {
          q.t += dt;
          v3.set(q.x - X0, 30 + 60 * q.t, q.y - Y0).project(camera);
          var x = Math.max(44, Math.min(largeur - 44, (v3.x + 1) / 2 * largeur)), y = Math.max(20, (1 - v3.y) / 2 * haut);
          g.globalAlpha = Math.max(0, Math.min(1, 2 - q.t / 0.5));
          g.font = '900 ' + (q.gros ? 27 : 17) + 'px "Segoe UI",Arial,sans-serif';
          g.lineWidth = 5;
          g.strokeStyle = '#1a0838';
          g.strokeText(q.texte, x, y);
          g.fillStyle = q.gros ? '#ffd24a' : '#fff';
          g.fillText(q.texte, x, y);
          return q.t < 1;
        });
        g.globalAlpha = 1;
      },
      qualite: function () { return { niveau: qualite, points: canevas.width * canevas.height, appels: rendu.info.render.calls, triangles: rendu.info.render.triangles }; },
      /** Retente une belle qualité, à la demande du joueur. */
      remonter: function () {
        qualite = Math.max(qualite, 2);
        api.trop = false;
      },
      affiche: plat.affiche
    };
    return api;
  };
})();
