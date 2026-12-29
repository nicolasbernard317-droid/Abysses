/**
 * 9_Outils - v1.8 - 29/12/2026
 * Textes, panneaux, menus, particules et bandeaux communs à tous les écrans.
 */
(function () {
  var DR = window.DR, D = DR.Dessin;
  DR.versions['9_Outils'] = '1.8';
  var MARINE = '#00205b', CIEL = '#7cc4fa', ORANGE = '#e07a00', PASTILLE = '#163a7a', BORD = '#3d65a8', TITRE = '"Lilita One","Segoe UI",sans-serif', TEXTE = 'Nunito,"Segoe UI",Roboto,sans-serif';
  var O = DR.Outils = { MARINE: MARINE, CIEL: CIEL, ORANGE: ORANGE };

  /** o : taille, couleur, aligne, titre (police des titres), contour, max (largeur) */
  O.texte = function (x, s, px, py, o) {
    var t = o.taille || 28;
    x.font = (o.titre ? '' : '800 ') + t + 'px ' + (o.titre ? TITRE : TEXTE);
    if (o.max) {
      var l = x.measureText(s).width;
      if (l > o.max) x.font = (o.titre ? '' : '800 ') + t * o.max / l + 'px ' + (o.titre ? TITRE : TEXTE);
    }
    x.textAlign = o.aligne || 'center';
    x.textBaseline = 'middle';
    if (o.contour) {
      x.lineJoin = 'round';
      x.lineWidth = o.trait || t * 0.2;
      x.strokeStyle = o.contour;
      x.strokeText(s, px, py + (o.relief || 0));
    }
    x.fillStyle = o.couleur || '#fff';
    x.fillText(s, px, py);
  };
  O.grandTitre = function (x, s, px, py, t) {
    var g = x.createLinearGradient(0, py - t / 2, 0, py + t / 2);
    g.addColorStop(0, '#fff6cf');
    g.addColorStop(0.5, '#ffd15c');
    g.addColorStop(1, '#e0862a');
    O.texte(x, s, px, py + t * 0.07, { taille: t, titre: true, couleur: '#3b1608', contour: '#3b1608', trait: t * 0.26 });
    O.texte(x, s, px, py, { taille: t, titre: true, couleur: g, contour: '#7a3410', trait: t * 0.1 });
  };
  O.panneau = function (x, a, b, l, h, o) {
    o = o || {};
    D.boite(x, a, b + 5, l, h, o.r || 18);
    x.fillStyle = 'rgba(0,8,30,.35)';
    x.fill();
    D.boite(x, a, b, l, h, o.r || 18);
    x.fillStyle = o.fond || 'rgba(0,32,91,.93)';
    x.fill();
    x.lineWidth = o.trait || 3;
    x.strokeStyle = o.bord || BORD;
    x.stroke();
  };
  O.voile = function (x, a) {
    x.fillStyle = 'rgba(0,14,44,' + a + ')';
    x.fillRect(0, 0, 1280, 720);
  };
  /** Nom de la touche selon l'appareil utilisé. */
  O.touche = function (t) {
    var d = DR.Commandes.derniere;
    if (d === 'clavier') return { a: 'Entrée', b: 'Retour', start: 'Échap' }[t];
    return { a: 'A', b: 'B', start: 'Start' }[t];
  };
  // Au doigt, il n'y a ni A ni B : les mêmes actions deviennent de vrais boutons à toucher
  var zones = [];
  O.videZones = function () { zones = []; };
  /** Bouton touché à cet endroit : 'a', 'b' ou rien. */
  O.zone = function (p) {
    var z = zones.filter(function (q) { return p.x >= q.x - 10 && p.x <= q.x + q.l + 10 && p.y >= q.y - 10 && p.y <= q.y + q.h + 10; })[0];
    return z ? z.touche : '';
  };
  function aToucher(x, l, px, py) {
    var surCarte = l.some(function (p) { return p[1] === 'Annuler'; });
    l = l.filter(function (p) { return p[1] !== 'Choisir'; });
    l.forEach(function (p, i) {
      x.font = '34px ' + TITRE;
      var texte = (p[0] === 'b' && !surCarte ? '← ' : '') + p[1], large = Math.max(150, x.measureText(texte).width + 52), h = 66, a, b;
      if (p[0] === 'b' && !surCarte) {
        // Le retour est toujours au même endroit : en haut à gauche
        a = 18;
        b = 14;
      } else {
        a = surCarte ? px + (i ? 14 : -14 - large) : px - large / 2;
        b = Math.min(py - h / 2, 720 - h - 10);
      }
      O.panneau(x, a, b, large, h, { fond: p[0] === 'b' ? PASTILLE : '#0077c8', bord: CIEL, trait: 4 });
      O.texte(x, texte, a + large / 2, b + h / 2 + 2, { taille: 34, titre: true });
      zones.push({ touche: p[0], x: a, y: b, l: large, h: h });
    });
  }
  /** Pastilles d'aide : [['a', 'Tirer'], ...], centrées sur px. combat : simple rappel des touches, rien à toucher. */
  O.aides = function (x, l, px, py, combat) {
    if (!combat && DR.Commandes.derniere === 'doigt') {
      aToucher(x, l, px, py);
      return;
    }
    var tailles = l.map(function (p) {
      x.font = '800 24px ' + TEXTE;
      var n = O.touche(p[0]) || p[0], ln = x.measureText(n).width + 26;
      return { n: n, ln: ln, t: p[1], l: ln + 10 + x.measureText(p[1]).width + 30 };
    }), total = tailles.reduce(function (s, t) { return s + t.l; }, -30), k = px - total / 2;
    D.boite(x, k - 20, py - 24, total + 40, 48, 24);
    x.fillStyle = 'rgba(0,20,60,.72)';
    x.fill();
    tailles.forEach(function (t) {
      D.boite(x, k, py - 17, t.ln, 34, 17);
      x.fillStyle = CIEL;
      x.fill();
      O.texte(x, t.n, k + t.ln / 2, py + 1, { taille: 24, couleur: MARINE });
      O.texte(x, t.t, k + t.ln + 10, py + 1, { taille: 24, aligne: 'left' });
      k += t.l;
    });
  };

  /**
   * Menu à la manette, au clavier, à la souris ou au doigt.
   * options : {t: texte, s: sous-texte, f: action, g: réglage gauche-droite, off}, colonnes, zone {x, y, l, h, ecart}
   */
  O.menu = function (options, zone, choix) { return { options: options, zone: zone, i: choix || 0, colonnes: zone.colonnes || 1, t: 0 }; };
  function cadre(m, i) {
    var z = m.zone, c = i % m.colonnes, l = Math.floor(i / m.colonnes);
    return { x: z.x + c * (z.l + z.ecart), y: z.y + l * (z.h + z.ecart), l: z.l, h: z.h };
  }
  O.majMenu = function (m, cmd, retour) {
    var n = m.options.length, o = cmd.tous, i = m.i, c = m.colonnes, opt = m.options[i];
    m.t += cmd.dt;
    if (o.h) i -= c;
    if (o.d) i = i + c >= n && Math.floor(i / c) < Math.floor((n - 1) / c) ? n - 1 : i + c;
    if (c > 1 && o.g) i--;
    if (c > 1 && o.r) i++;
    if (c === 1) i = (i + n) % n;
    if (i >= 0 && i < n && i !== m.i) {
      m.i = i;
      DR.Son.effet('menu');
    }
    function dessus(p) {
      for (var k = 0; k < n; k++) {
        var r = cadre(m, k);
        if (p.x >= r.x && p.x <= r.x + r.l && p.y >= r.y && p.y <= r.y + r.h) return k;
      }
      return -1;
    }
    if (cmd.survol && (!m.sx || Math.abs(m.sx - cmd.survol.x) + Math.abs(m.sy - cmd.survol.y) > 4)) {
      m.sx = cmd.survol.x;
      m.sy = cmd.survol.y;
      if (dessus(cmd.survol) >= 0) m.i = dessus(cmd.survol);
    }
    if (c === 1 && opt.g && (o.g || o.r)) {
      opt.g(o.r ? 1 : -1);
      DR.Son.effet('menu');
      return;
    }
    var clic = cmd.clics.map(dessus).filter(function (k) { return k >= 0; })[0];
    if (clic !== undefined) m.i = clic;
    if ((clic !== undefined || o.a) && m.t > 0.18) {
      opt = m.options[m.i];
      DR.Son.effet('oui');
      if (opt.f) opt.f();
      else if (opt.g) opt.g(1);
      return;
    }
    if (o.b && retour) {
      DR.Son.effet('non');
      retour();
    }
  };
  O.dessinerMenu = function (x, m) {
    m.options.forEach(function (o, i) {
      var r = cadre(m, i), vise = i === m.i, texte = typeof o.t === 'function' ? o.t() : o.t, sous = typeof o.s === 'function' ? o.s() : o.s, k = vise ? 5 : 0, mx = o.image ? 74 : 0;
      O.panneau(x, r.x - k, r.y - k, r.l + 2 * k, r.h + 2 * k, { fond: vise ? '#0077c8' : 'rgba(22,58,122,.95)', bord: vise ? ORANGE : BORD, trait: vise ? 7 : 3 });
      if (o.image) o.image(x, r.x + 44, r.y + r.h / 2, r.h);
      O.texte(x, texte, r.x + mx + (r.l - mx) / 2, r.y + r.h * (sous ? 0.36 : 0.53), { taille: Math.min(36, r.h * (sous ? 0.38 : 0.5)), titre: true, max: r.l - mx - 26 });
      if (sous) O.texte(x, sous, r.x + mx + (r.l - mx) / 2, r.y + r.h * 0.73, { taille: Math.min(24, r.h * 0.27), couleur: '#dcebfb', max: r.l - mx - 26 });
    });
  };

  // Particules
  O.particules = function () { return []; };
  O.eclat = function (l, n, o) {
    for (var i = 0; i < n && l.length < 260; i++) {
      var a = o.angle === undefined ? Math.random() * 6.28 : o.angle + (Math.random() - 0.5) * (o.ouvre || 1), v = (o.v || 120) * (0.4 + Math.random() * 0.8);
      l.push({ x: o.x + (Math.random() - 0.5) * (o.large || 6), y: o.y + (Math.random() - 0.5) * (o.large || 6) * 0.6, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.monte || 0), g: o.g || 0, t: 0, vie: (o.vie || 0.6) * (0.6 + Math.random() * 0.7), r: (o.r || 5) * (0.6 + Math.random() * 0.8), c: Array.isArray(o.c) ? o.c[Math.floor(Math.random() * o.c.length)] : o.c, forme: o.forme || 'rond', gonfle: o.gonfle || 0, a: Math.random() * 6 });
    }
  };
  O.mot = function (l, s, px, py, c, taille) { l.push({ x: px, y: py, vx: 0, vy: -46, g: 0, t: 0, vie: 0.95, r: taille || 30, c: c, forme: 'mot', mot: s, gonfle: 0, a: 0 }); };
  O.majParticules = function (l, dt) {
    for (var i = l.length - 1; i >= 0; i--) {
      var p = l[i];
      p.t += dt;
      if (p.t >= p.vie) {
        l.splice(i, 1);
        continue;
      }
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.r += p.gonfle * dt;
      p.a += dt * 5;
    }
  };
  O.dessinerParticules = function (x, l) {
    l.forEach(function (p) {
      x.globalAlpha = Math.max(0, Math.min(1, 2 * (1 - p.t / p.vie)));
      if (p.forme === 'mot') O.texte(x, p.mot, p.x, p.y, { taille: p.r, titre: true, couleur: p.c, contour: '#20202c' });
      else if (p.forme === 'etoile') {
        x.fillStyle = p.c;
        x.beginPath();
        for (var k = 0; k < 10; k++) x.lineTo(p.x + Math.cos(p.a + k * 0.628) * p.r * (k % 2 ? 0.45 : 1), p.y + Math.sin(p.a + k * 0.628) * p.r * (k % 2 ? 0.45 : 1));
        x.fill();
      } else if (p.forme === 'papier') {
        x.save();
        x.translate(p.x, p.y);
        x.rotate(p.a);
        x.fillStyle = p.c;
        x.fillRect(-p.r, -p.r * 0.5 * Math.cos(p.a * 2), p.r * 2, p.r * Math.cos(p.a * 2));
        x.restore();
      } else {
        x.fillStyle = p.c;
        x.beginPath();
        x.arc(p.x, p.y, Math.max(0.1, p.r), 0, 6.29);
        x.fill();
      }
    });
    x.globalAlpha = 1;
  };
  /** Bandeau de début ou de fin de manche, avec une apparition souple. */
  O.bandeau = function (x, titre, sous, t, camp, blague) {
    var k = Math.min(1, t / 0.25), h = (blague ? 216 : 170) * (1 - Math.pow(1 - k, 3)), c = camp >= 0 ? DR.CAMPS[camp] : null;
    x.fillStyle = c ? c.fonce : MARINE;
    x.globalAlpha = 0.94;
    x.fillRect(0, 330 - h / 2, 1280, h);
    x.globalAlpha = 1;
    x.fillStyle = c ? c.vif : CIEL;
    x.fillRect(0, 330 - h / 2, 1280, 6);
    x.fillRect(0, 324 + h / 2, 1280, 6);
    if (k < 0.6) return;
    var haut = blague ? 24 : 0;
    O.grandTitre(x, titre, 640, sous ? 305 - haut : 330, 66);
    if (sous) O.texte(x, sous, 640, 372 - haut, { taille: 32, max: 1180 });
    if (blague) O.texte(x, blague, 640, 398, { taille: 32, max: 1180, couleur: '#ffe27a' });
  };
  O.jauge = function (x, a, b, l, h, v, couleur, droite) {
    D.boite(x, a, b, l, h, h / 2);
    x.fillStyle = 'rgba(0,10,40,.75)';
    x.fill();
    x.lineWidth = 3;
    x.strokeStyle = '#fff';
    if (v > 0.02) {
      var w = Math.max(h, l * v);
      D.boite(x, droite ? a + l - w : a, b, w, h, h / 2);
      x.fillStyle = couleur;
      x.fill();
    }
    D.boite(x, a, b, l, h, h / 2);
    x.stroke();
  };
  O.ecu = function (x, px, py, r) {
    D.rond(x, px, py, r, r, '#ffd15c', 2);
    D.rond(x, px, py, r * 0.62, r * 0.62, '#f0a92e', 1.4);
  };
})();
