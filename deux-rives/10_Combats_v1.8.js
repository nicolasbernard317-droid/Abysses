/**
 * 10_Combats - v1.8 - 29/12/2026
 * Écrans d'action : bataille à terre, bataille navale, assaut du donjon et poursuite en mer.
 */
(function () {
  var DR = window.DR, D = DR.Dessin, O = DR.Outils, F = DR.Decors, S = DR.Son, B = DR.Bataille, N = DR.Naval, T = DR.Donjon, V = DR.Poursuite, borner = DR.borner, M = window.MesJeux, R = DR.Regles, PAS = 1 / 60;
  DR.versions['10_Combats'] = '1.8';
  var NOMS = [{ tireur: 'Haches', cavalier: 'Cavaliers', cata: 'Catapulte' }, { tireur: 'Archers', cavalier: 'Chevaliers', cata: 'Catapulte' }];

  /**
   * Déroulé commun : annonce, action, résultat.
   * k : titre, sous, aides, camp, creer, pas(j, cmd, premier), dessiner(x, s), effet(e, s), bilan(j),
   * lieu, perte(e) : ce que le joueur vient de perdre, pour le journal, ou rien
   */
  function action(k, fini) {
    var s = { j: k.creer(), p: [], phase: 'annonce', t: 0, total: 0, reste: 0, secousse: 0, gel: 0, calme: 0, parti: false, k: k };
    var e = DR.Jeu.partie, humain = [0, 1].filter(function (c) { return DR.Jeu.joueurDe(c) >= 0; });
    s.entrer = function () {
      if (humain.length) M.commencer((e.entrainement ? 'Entraînement ' + k.nom.toLowerCase() : k.nom) + (e.joueurs === 2 ? ' à deux' : ' ' + (e.nomNiveau || DR.NIVEAUX[e.niveau].nom)));
      S.jouer(k.theme, k.camp);
      if (k.preparer) k.preparer(s);
    };
    s.action = function () { return s.phase === 'jeu'; };
    s.maj = function (cmd) {
      s.t += cmd.dt;
      s.total += cmd.dt;
      O.majParticules(s.p, cmd.dt);
      s.secousse = Math.max(0, s.secousse - cmd.dt * 26);
      if (s.phase === 'annonce') {
        if (s.t > 3.6 || s.t > 0.4 && (cmd.tous.a || cmd.clics.length)) {
          s.phase = 'jeu';
          s.t = 0;
          S.effet('assaut' + k.camp);
        }
        return;
      }
      if (s.phase === 'jeu') {
        s.images = (s.images || 0) + 1;
        s.duree = (s.duree || 0) + (cmd.ecart || cmd.dt);
        // Arrêt bref sur un gros choc : on le sent, et aucun appui n'est perdu
        s.calme -= cmd.dt;
        if (s.gel > 0) {
          s.gel -= cmd.dt;
          cmd.garder = true;
          return;
        }
        // Endroit touché ou cliqué sur le terrain, gardé jusqu'à la prochaine étape
        s.point = cmd.clics.filter(function (p) { return p.y > 165; }).pop() || s.point;
        cmd.point = s.point;
        s.reste = Math.min(0.1, s.reste + cmd.dt);
        var premier = true;
        while (s.reste >= PAS && !s.j.fini) {
          s.reste -= PAS;
          k.pas(s.j, cmd, premier);
          cmd.point = s.point = null;
          premier = false;
          s.j.effets.forEach(function (e) {
            k.effet(e, s);
            if (humain.length) ressentir(e);
          });
          s.j.effets = [];
        }
        // Un appui arrivé entre deux étapes n'est pas perdu
        cmd.garder = premier;
        if (s.j.fini) {
          s.phase = 'fin';
          s.t = 0;
          s.bilan = k.bilan(s.j);
          s.bilan.blague = s.bilan.prise || DR.Histoire.phrase(k.nom + (s.bilan.bien ? ' gagné' : ' perdu'));
          if (humain.length) M.finir(e.joueurs === 2 || k.score ? 'fini' : s.bilan.bien ? 'gagné' : 'perdu', k.lieu + (k.score ? ', ' + k.score(s.j) : '') + (k.detail ? ', ' + k.detail(s.j) : '') + rythme(s));
          S.jouer('');
          if (k.fete && k.fete(s.j)) {
            s.phase = 'fete';
            S.effet('drapeau' + k.camp);
          } else S.effet(s.bilan.bien ? 'victoire' : 'defaite');
        }
        return;
      }
      if (s.phase === 'fete') {
        // Le drapeau monte ; un appui abrège
        if (s.t < 3.5 && !(s.t > 0.7 && (cmd.tous.a || cmd.clics.length))) return;
        s.phase = 'fin';
        s.t = 0;
        if (!s.bilan.bien) S.effet('defaite');
        return;
      }
      if (s.t < 0.9) return;
      if (s.parti || s.t <= 3.2 && !cmd.tous.a && !cmd.clics.length) return;
      s.parti = true;
      (humain.length ? M.avis() : Promise.resolve()).then(function () { fini(s.j); });
    };
    function ressentir(e) {
      var p = k.perte(e, s.j);
      if (p) M.souci(p, '');
      if (e.type !== 'choc' && e.type !== 'coule' || s.calme > 0) return;
      s.gel = 0.06;
      s.calme = 0.6;
      M.vibrer(p ? 180 : 70, p ? 0.9 : 0.4);
    }
    s.dessiner = function (x) {
      x.save();
      if (s.secousse) x.translate((Math.random() - 0.5) * s.secousse, (Math.random() - 0.5) * s.secousse);
      k.dessiner(x, s);
      x.restore();
      if (s.phase === 'annonce') {
        O.bandeau(x, k.titre, k.sous, s.t, k.camp, k.chefs);
        O.aides(x, k.aides, 640, k.chefs ? 486 : 470, true);
      }
      if (s.phase === 'fin') {
        if (s.t < 1.6 && s.bilan.bien && Math.random() < 0.5) O.eclat(s.p, 5, { x: Math.random() * 1280, y: -10, v: 40, angle: 1.57, g: 160, vie: 2.4, r: 8, c: ['#ffd15c', '#7fe6e0', '#ff8f9a', '#fff'], forme: 'papier' });
        O.dessinerParticules(x, s.p);
        O.bandeau(x, s.bilan.titre, s.bilan.sous, s.t, s.bilan.camp, s.bilan.blague);
      }
    };
    return s;
  }
  /** Pour le journal : images par seconde pendant le combat, quand l'appareil peine. */
  function rythme(s) {
    var n = s.images > 60 ? Math.round(s.images / s.duree) : 60;
    return n < 50 ? ', ' + n + ' images/s' : '';
  }
  /** Ordres d'un camp : joueur, ou cerveau de l'ordinateur. */
  function ordres(camp, cmd, premier, cerveau) {
    var j = DR.Jeu.joueurDe(camp);
    if (j < 0) return cerveau(DR.Jeu.niveauDe(camp));
    var o = cmd.joueurs[j];
    return { x: o.x, y: o.y, a: premier && o.a, b: premier && o.b, aimant: true, point: j ? null : cmd.point };
  }
  /** « Olga : troupes plus rapides » pour chaque chef présent. */
  function presenter(chefs) { return [].concat.apply([], chefs || []).map(function (k) { return DR.CHEFS[k].nom + ' : ' + DR.DONS[DR.CHEFS[k].don]; }).join('   •   '); }
  /** Ce qui arrive aux chefs du camp battu, en une phrase. */
  DR.sortDesChefs = function (chefs, camp) {
    if (!chefs || !chefs.length) return '';
    if (R.echappe(DR.Jeu.partie, camp)) return chefs.map(function (k) { return DR.CHEFS[k].nom; }).join(' et ') + (chefs.length > 1 ? ' s\'échappent ! Retour au prochain tour.' : ' s\'échappe ! Retour au prochain tour.');
    return chefs.length > 1 ? chefs.map(function (k) { return DR.CHEFS[k].nom; }).join(' et ') + ' sont capturés !' : DR.CHEFS[chefs[0]].nom + (DR.CHEFS[chefs[0]].elle ? ' est capturée ! ' : ' est capturé ! ') + DR.Histoire.phrase('prison ' + chefs[0]);
  };
  function bonCote(gagnant) { return DR.Jeu.joueurDe(gagnant) >= 0 || DR.Jeu.joueurDe(1 - gagnant) < 0; }
  function horloge(x, temps) {
    var presse = temps < 10 && temps % 1 > 0.5;
    O.panneau(x, 585, 12, 110, 58, { bord: presse ? '#ff6a5a' : undefined });
    O.texte(x, String(Math.ceil(temps)), 640, 43, { taille: 38, titre: true, couleur: presse ? '#ff9a8c' : '#fff' });
  }
  function enTete(x, noms, valeurs, camps) {
    [0, 1].forEach(function (i) {
      var c = camps[i], a = i ? 730 : 96;
      D.bouclier(x, i ? 1232 : 48, 42, 30, c);
      O.texte(x, noms[i], i ? 1182 : 98, 22, { taille: 24, aligne: i ? 'right' : 'left', contour: '#20202c' });
      O.jauge(x, a, 40, 454, 22, valeurs[i], DR.CAMPS[c].vif, i === 1);
    });
  }
  /** seul : le bouton B ne sert pas ici. */
  DR.dessinerDoigt = function (x, seul) {
    var m = DR.Commandes.manche();
    x.globalAlpha = 0.55;
    D.rond(x, m ? m.x0 : 150, m ? m.y0 : 560, 74, 74, 'rgba(0,32,91,.55)', 4);
    D.rond(x, m ? borner(m.x, m.x0 - 60, m.x0 + 60) : 150, m ? borner(m.y, m.y0 - 60, m.y0 + 60) : 560, 34, 34, '#7cc4fa', 3);
    [[1160, 580, 'A', 62, '#0077c8'], [950, 610, 'B', 48, '#e07a00']].slice(0, seul ? 1 : 2).forEach(function (b) {
      D.rond(x, b[0], b[1], b[3], b[3], b[4], 4);
      O.texte(x, b[2], b[0], b[1] + 2, { taille: 46, titre: true });
    });
    x.globalAlpha = 1;
  };

  // Bataille à terre
  function effetBataille(e, s) {
    var P = s.p;
    if (e.type === 'tir') S.effet(e.x < 640 && e.n ? 'haches' : 'fleches');
    if (e.type === 'solide') O.mot(P, 'Même pas mal !', e.x, e.y - 20, DR.CAMPS[e.camp].clair, 22);
    if (['charge', 'catapulte', 'coup', 'touche', 'poc', 'splash', 'choc', 'fuite'].indexOf(e.type) >= 0) S.effet(e.type);
    if (e.type === 'touche') O.eclat(P, 5, { x: e.x, y: e.y, v: 150, vie: 0.35, r: 6, c: ['#ffe27a', '#fff'], forme: 'etoile' });
    if (e.type === 'fuite') {
      O.mot(P, DR.Histoire.cri(e.camp), e.x, e.y - 30, DR.CAMPS[e.camp].clair, 24);
      O.eclat(P, 6, { x: e.x, y: e.y + 26, v: 70, vie: 0.6, r: 9, c: 'rgba(230,220,190,.8)', gonfle: 16 });
    }
    if (e.type === 'coup') O.eclat(P, 7, { x: e.x, y: e.y, v: 220, vie: 0.25, r: 4, c: ['#fff', '#ffd15c'], forme: 'etoile' });
    if (e.type === 'plot') {
      S.effet('plante');
      O.mot(P, 'Touché !', e.x, e.y - 60, '#ffd15c', 26);
      O.eclat(P, 12, { x: e.x, y: e.y - 30, v: 190, monte: 90, g: 520, vie: 0.7, r: 7, c: ['#e8c66a', '#c98b46', '#e0483c', '#fff'] });
    }
    if (e.type === 'charge') O.eclat(P, 14, { x: e.x, y: e.y, large: 90, v: 60, vie: 0.7, r: 10, c: 'rgba(214,190,140,.7)', gonfle: 18 });
    if (e.type === 'choc') {
      O.eclat(P, 8, { x: e.x, y: e.y, v: 170, vie: 0.4, r: 7, c: ['#ffd15c', '#fff'], forme: 'etoile' });
      s.secousse = 7;
    }
    if (e.type === 'splash') {
      s.secousse = 12;
      O.eclat(P, 16, { x: e.x, y: e.y, v: 260, monte: 150, g: 700, vie: 0.7, r: 7, c: ['#7a5a36', '#9a7a4a', '#5a4428'] });
      O.eclat(P, 8, { x: e.x, y: e.y, large: 40, v: 60, vie: 0.8, r: 16, c: 'rgba(210,196,168,.75)', gonfle: 26 });
      var d = s.fond.x;
      D.rond(d, e.x, e.y, 34, 15, 'rgba(58,40,22,.5)', 0);
      D.rond(d, e.x + 2, e.y + 1, 22, 9, 'rgba(30,20,12,.5)', 0);
    }
  }
  /** Mannequin de paille avec une cible, plus gros pour les cavaliers et les catapultes. */
  DR.dessinerPlot = function (x, px, py, type, penche, taille) {
    var k = { tireur: 1, cavalier: 1.35, cata: 1.6 }[type] * (taille || 1);
    D.ombre(x, px, py + 1, 22 * k, 8 * k);
    x.save();
    x.translate(px, py);
    x.rotate(penche || 0);
    x.scale(k, k);
    D.membre(x, [0, 0, 0, -34], '#7f4f22', 6);
    D.membre(x, [-23, -46, 23, -46], '#7f4f22', 5);
    D.boite(x, -16, -62, 32, 42, 10);
    x.fillStyle = '#e8c66a';
    x.fill();
    x.lineWidth = 3;
    x.strokeStyle = '#20202c';
    x.stroke();
    D.rond(x, 0, -72, 11, 11, '#e8c66a', 3);
    [[13, '#f6f1e2'], [9, '#e0483c'], [4, '#ffd15c']].forEach(function (c) { D.rond(x, 0, -42, c[0], c[0], c[1], 1.5); });
    x.restore();
  };
  function dessinerUnite(x, u, esc, t) {
    if (u.etat === 'parti') return;
    if (u.plot) {
      DR.dessinerPlot(x, u.x, u.y, u.type, Math.sin(t * 2 + u.x) * 0.03 + (u.touche > 0 ? 0.22 : 0));
      return;
    }
    var f = Math.floor(u.anim) % 6, pose = 'marche', bouge = u.dernierX !== undefined && Math.abs(u.x - u.dernierX) + Math.abs(u.y - u.dernierY) > 0.25;
    u.dernierX = u.x;
    u.dernierY = u.y;
    if (u.etat === 'fuite') pose = 'marche';
    else if (u.sonne > 0) pose = 'sonne';
    else if (u.coup > 0) pose = 'coup';
    else if (u.type === 'cata') pose = u.tir > 0 ? 'tir' : 'pose';
    else if (u.type === 'cavalier' && esc.charge > 0) pose = 'charge';
    else if (u.tir > 0) pose = 'tir';
    else if (!bouge) pose = u.type === 'tireur' && u.camp && esc.recharge < 0.4 ? 'vise' : 'pose';
    if (pose !== 'marche' && pose !== 'charge') f = u.type === 'cavalier' ? -1 : 0;
    if (u.type === 'cata' && u.etat === 'fuite') {
      pose = 'pose';
      f = 0;
    }
    var k = (0.82 + (u.y - 200) / 1900) * (u.chef ? 1.25 : 1), saut = u.touche > 0 ? Math.sin(u.touche / 0.25 * Math.PI) * 9 : 0;
    if (u.type === 'cavalier') u.haut = (u.haut || 0) + ((u.saut > 0 ? 34 : 0) - (u.haut || 0)) * 0.22;
    saut += u.haut || 0;
    D.ombre(x, u.x, u.y + 1, (u.type === 'tireur' ? 17 : 36) * k, (u.type === 'tireur' ? 6 : 11) * k);
    D.poser(x, D.soldat(u.type, u.camp, pose, f), u.x, u.y - saut, u.sens, k);
    if (u.chef && u.etat === 'ok') {
      var haut = u.y - saut - 118 * k;
      D.forme(x, [u.x - 13, haut, u.x - 13, haut - 13, u.x - 6, haut - 6, u.x, haut - 16, u.x + 6, haut - 6, u.x + 13, haut - 13, u.x + 13, haut], '#ffd15c', 2);
      O.texte(x, DR.CHEFS[u.chef].nom, u.x, haut - 30, { taille: 20, titre: true, contour: '#20202c' });
    }
    if (u.sonne > 0) for (var i = 0; i < 3; i++) O.texte(x, '★', u.x + Math.cos(t * 6 + i * 2.1) * 20, u.y - 88 + Math.sin(t * 6 + i * 2.1) * 6, { taille: 17, couleur: '#ffd15c', contour: '#20202c' });
  }
  function marquer(x, u) {
    x.lineWidth = 4;
    x.strokeStyle = '#ff6a5a';
    x.beginPath();
    x.ellipse(u.x, u.y + 1, u.type === 'tireur' ? 24 : 44, u.type === 'tireur' ? 11 : 17, 0, 0, 6.29);
    x.stroke();
  }
  /** Catapulte : trajectoire en pointillés et vraie zone touchée. Les ennemis dedans sont entourés de rouge. */
  function dessinerVisee(x, b, esc, t) {
    var m = B.MESURES, pret = !esc.recharge, l = B.debout(esc), touches = [];
    B.impacts(esc).forEach(function (p, i) {
      var u = l[i], haut = 130 + Math.abs(p.x - u.x) * 0.22;
      x.fillStyle = pret ? 'rgba(255,226,122,.95)' : 'rgba(255,255,255,.4)';
      for (var k = 0.08; k < 0.97; k += 0.06) {
        var q = (k + t * 0.12) % 0.06 + k - k % 0.06;
        x.beginPath();
        x.arc(u.x + (p.x - u.x) * q, u.y + (p.y - u.y) * q - Math.sin(q * Math.PI) * haut - 60 * (1 - q), 4, 0, 6.29);
        x.fill();
      }
      x.fillStyle = pret ? 'rgba(255,209,92,.28)' : 'rgba(255,255,255,.14)';
      x.strokeStyle = pret ? '#ffd15c' : 'rgba(255,255,255,.65)';
      x.lineWidth = 5;
      x.beginPath();
      x.ellipse(p.x, p.y, m.zone, m.zonePlate, 0, 0, 6.29);
      x.fill();
      x.stroke();
      B.vivants(b, 1 - esc.camp).forEach(function (v) { if (Math.pow((v.x - p.x) / m.zone, 2) + Math.pow((v.y - p.y) / m.zonePlate, 2) < 1 && touches.indexOf(v) < 0) touches.push(v); });
    });
    touches.forEach(function (v) { marquer(x, v); });
    x.strokeStyle = pret ? '#fff' : 'rgba(255,255,255,.7)';
    x.lineWidth = 5;
    x.beginPath();
    x.moveTo(esc.cible.x - 16, esc.cible.y);
    x.lineTo(esc.cible.x + 16, esc.cible.y);
    x.moveTo(esc.cible.x, esc.cible.y - 11);
    x.lineTo(esc.cible.x, esc.cible.y + 11);
    x.stroke();
  }
  /** Cavaliers : une flèche au sol montre où la charge va passer. */
  function dessinerCap(x, b, esc) {
    var m = B.MESURES, pret = !esc.recharge, c = esc.cap, large = 26 + B.debout(esc).length * 15, long = esc.charge > 0 ? 170 : m.portee, k = m.plat;
    function pt(avant, cote) { return [esc.x + c.x * avant - c.y * cote, esc.y + (c.y * avant + c.x * cote) * k]; }
    x.beginPath();
    [[50, -large], [long - 70, -large], [long - 70, -large - 26], [long, 0], [long - 70, large + 26], [long - 70, large], [50, large]].forEach(function (q, i) {
      var p = pt(q[0], q[1]);
      if (i) x.lineTo(p[0], p[1]);
      else x.moveTo(p[0], p[1]);
    });
    x.closePath();
    x.fillStyle = pret || esc.charge > 0 ? 'rgba(255,209,92,.34)' : 'rgba(255,255,255,.12)';
    x.strokeStyle = pret || esc.charge > 0 ? 'rgba(255,209,92,.95)' : 'rgba(255,255,255,.4)';
    x.lineWidth = 4;
    x.fill();
    x.stroke();
    if (pret) B.vivants(b, 1 - esc.camp).forEach(function (v) {
      var ex = v.x - esc.x, ey = (v.y - esc.y) / k, avant = ex * c.x + ey * c.y;
      if (avant > 20 && avant < long && Math.abs(ey * c.x - ex * c.y) < large + 14) marquer(x, v);
    });
  }
  var CONSEILS = {
    cata: { doigt: 'Touche l\'endroit à viser', aides: [['Flèches', 'Viser'], ['a', 'Lancer']] },
    cavalier: { doigt: 'Touche un ennemi : ils le chargent', aides: [['Flèches', 'Diriger'], ['a', 'Charger']] }
  };
  function dessinerBataille(x, s) {
    var b = s.j, t = s.total;
    x.drawImage(s.fond.c, 0, 0, 1280, 720);
    // Repères de l'escouade dirigée par un joueur
    b.camps.forEach(function (camp, c) {
      if (DR.Jeu.joueurDe(c) < 0) return;
      var esc = camp.escouades[camp.actif];
      B.debout(esc).forEach(function (u) {
        x.lineWidth = 4;
        x.strokeStyle = '#fff';
        x.fillStyle = 'rgba(255,226,122,.42)';
        x.beginPath();
        x.ellipse(u.x, u.y + 1, (u.type === 'tireur' ? 21 : 41) + Math.sin(t * 6) * 1.5, u.type === 'tireur' ? 9 : 15, 0, 0, 6.29);
        x.fill();
        x.stroke();
      });
      if (esc.type === 'cata') dessinerVisee(x, b, esc, t);
      if (esc.type === 'cavalier') dessinerCap(x, b, esc);
    });
    b.rochers.forEach(function (r) {
      var k = r.t / r.vol;
      x.fillStyle = 'rgba(180,20,20,' + (0.12 + 0.3 * k) + ')';
      x.beginPath();
      x.ellipse(r.x, r.y, 66 * (0.5 + 0.5 * k), 38 * (0.5 + 0.5 * k), 0, 0, 6.29);
      x.fill();
    });
    var l = b.obstacles.filter(function (o) { return o.type !== 'mare'; }).map(function (o) { return { y: o.y + (o.type === 'maison' || o.type === 'moulin' ? 20 : 10), o: o }; });
    b.camps.forEach(function (camp) { camp.escouades.forEach(function (esc) { esc.unites.forEach(function (u) { l.push({ y: u.y, u: u, e: esc }); }); }); });
    l.sort(function (p, q) { return p.y - q.y; }).forEach(function (e) {
      if (e.u) {
        dessinerUnite(x, e.u, e.e, t);
        return;
      }
      var o = e.o, k = o.type === 'moulin' ? 1.25 : 1.05;
      D.ombre(x, o.x + 8, e.y, o.r * 1.15, o.r * 0.4);
      D.poser(x, D.objet(o.type), o.x, e.y, 1, k);
      if (o.type === 'moulin') D.poser(x, D.objet('aile'), o.x, e.y - 128, 1, 1, t * 0.7);
    });
    b.tirs.forEach(function (p) {
      if (p.retard > 0) return;
      D.ombre(x, p.x, p.y, 9, 3);
      if (p.camp) D.poser(x, D.flecheVolante(), p.x, p.y - 34, Math.sign(p.vx), 1);
      else D.poser(x, D.hacheVolante(), p.x, p.y - 34, Math.sign(p.vx), 0.85, p.reste * 0.045 * -Math.sign(p.vx));
    });
    b.rochers.forEach(function (r) {
      var k = r.t / r.vol, px = r.x0 + (r.x - r.x0) * k, py = r.y0 + (r.y - r.y0) * k, haut = Math.sin(k * Math.PI) * (130 + Math.abs(r.x - r.x0) * 0.22) + 60 * (1 - k);
      D.ombre(x, px, py, 14, 6);
      D.poser(x, D.rocherVolant(15), px, py - haut, 1, 1, k * 7);
      if (Math.random() < 0.5) O.eclat(s.p, 1, { x: px, y: py - haut, v: 12, vie: 0.4, r: 6, c: 'rgba(240,240,240,.6)' });
    });
    O.dessinerParticules(x, s.p);
    enTete(x, [0, 1].map(function (c) { return b.calme[c] === 'plots' ? 'Mannequins' : DR.CAMPS[c].nom; }), b.calme.length ? [B.courage(b, 0), B.courage(b, 1)] : B.barres(b), [0, 1]);
    O.texte(x, 'Courage', 550, 24, { taille: 20, aligne: 'right', contour: '#20202c' });
    O.texte(x, 'Courage', 730, 24, { taille: 20, aligne: 'left', contour: '#20202c' });
    horloge(x, b.temps);
    // Escouades : celle qui est dirigée ressort, la recharge se lit d'un coup d'oeil
    b.camps.forEach(function (camp, c) {
      camp.escouades.forEach(function (esc, i) {
        var n = B.debout(esc).length, px = c ? 1280 - 24 - (3 - i) * 118 : 24 + i * 118, actif = i === camp.actif && DR.Jeu.joueurDe(c) >= 0;
        x.globalAlpha = n ? 1 : 0.35;
        O.panneau(x, px, 82, 108, 54, { fond: actif ? '#0077c8' : 'rgba(0,32,91,.78)', bord: actif ? O.ORANGE : DR.CAMPS[c].vif, trait: actif ? 5 : 2, r: 12 });
        O.texte(x, b.calme[c] === 'plots' ? DR.Entrainement.PLOTS[i] : NOMS[c][esc.type], px + 54, 98, { taille: 19, max: 98 });
        O.texte(x, String(n), px + 20, 121, { taille: 23, titre: true });
        O.jauge(x, px + 38, 115, 58, 12, n ? 1 - Math.min(1, esc.recharge / { tireur: 1.25, cavalier: 4.45, cata: 2.8 }[esc.type]) : 0, esc.recharge ? '#9fb6d8' : '#ffd15c');
        x.globalAlpha = 1;
      });
    });
    // Ce qui fait gagner, au début et quand le temps va finir
    if (s.phase === 'jeu' && (s.t < 7 || b.temps < 12) && [0, 1].some(function (c) { return DR.Jeu.joueurDe(c) >= 0; }))
      O.texte(x, b.temps < 12 ? b.calme.length ? 'Vite, le temps va finir !' : 'Bientôt fini : la plus longue barre de courage gagne !' : b.calme.length ? 'Touche-les tous !' : 'Fais fuir toute l\'armée ennemie !', 640, 166, { taille: 28, couleur: b.temps < 12 ? '#ffd15c' : '#fff', contour: '#20202c' });
    // Comment diriger la troupe choisie, pendant ses premières secondes
    b.camps.forEach(function (camp, c) {
      var type = camp.escouades[camp.actif].type, m = CONSEILS[type];
      if (DR.Jeu.joueurDe(c) < 0) return;
      s.vus = s.vus || {};
      if (s.vus['type' + c] !== type) {
        s.vus['type' + c] = type;
        s.vus['depuis' + c] = t;
      }
      if (!m || s.phase !== 'jeu' || t - s.vus['depuis' + c] > 6) return;
      if (DR.Commandes.derniere === 'doigt') O.texte(x, m.doigt, 640, 700, { taille: 28, contour: '#00205b' });
      else O.aides(x, m.aides, DR.Jeu.partie.joueurs === 2 ? 330 + 620 * c : 640, 694, true);
    });
  }
  /** o : region, attaquant, forces, chefs, fini(gagnant, reste) */
  DR.scenes = DR.scenes || {};
  DR.scenes.bataille = function (o) {
    var graine = Math.floor(Math.random() * 1e6), e = DR.Jeu.partie, lieu = o.entrainement ? { nom: 'Entraînement', t: 'pre' } : DR.REGIONS[o.region], terrain = lieu.t === 'capitale' ? 'village' : lieu.t === 'port' ? (graine % 2 ? 'village' : 'marais') : lieu.t === 'ile' ? 'moulin' : B.TERRAINS[graine % 5];
    return action({
      nom: 'Bataille', lieu: o.details || lieu.nom, perte: function (e) { return e.type === 'fuite' && DR.Jeu.joueurDe(e.camp) >= 0 ? 'troupe perdue' : ''; },
      chefs: presenter(o.chefs), theme: o.debarquement ? 'debarquement' : 'bataille', camp: o.attaquant, titre: o.debarquement ? 'Débarquement !' : 'Bataille !', sous: o.consigne || lieu.nom + ' : ' + DR.CAMPS[o.attaquant].nom + ' à l\'attaque',
      aides: [['a', 'Attaquer'], ['b', 'Changer de troupe']],
      creer: function () { return B.creer({ forces: o.forces, troupes: o.troupes, calme: o.calme, temps: o.temps, chefs: o.chefs, attaquant: o.attaquant, terrain: terrain, graine: graine, aide: DR.Jeu.aides(e) }); },
      preparer: function (s) {
        s.fond = F.champ(terrain, graine);
        s.j.obstacles.forEach(function (m) { if (m.type === 'mare') F.mare(s.fond.x, m); });
      },
      pas: function (j, cmd, premier) {
        B.avancer(j, [0, 1].map(function (c) { return ordres(c, cmd, premier, function (n) { return B.cerveau(j, c, n, PAS); }); }), PAS);
      },
      effet: effetBataille, dessiner: dessinerBataille,
      detail: function (j) { return j.fini.horloge ? 'au temps' : 'armée en fuite'; },
      bilan: function (j) {
        var g = j.fini.gagnant;
        if (o.calme) return DR.Entrainement.bilan(j);
        return { bien: bonCote(g), camp: g, titre: bonCote(g) ? 'Victoire !' : 'Repli !', sous: j.fini.horloge ? 'Temps écoulé : les ' + DR.CAMPS[g].nom + ' ont gardé le plus de courage' : 'Les ' + DR.CAMPS[g].nom + ' gagnent : tous les ' + DR.CAMPS[1 - g].nom + ' ont fui', prise: DR.sortDesChefs(o.chefs && o.chefs[1 - g], 1 - g) };
      }
    }, function (j) { o.fini(j.fini.gagnant, j.fini.reste, j); });
  };

  // Bataille navale
  function vagues(x, t) {
    x.lineWidth = 3;
    for (var i = 0; i < 26; i++) {
      var y = 190 + i * 21, k = 0.4 + i / 26, px = ((i * 317 + t * (26 + i * 2)) % 1500) - 110;
      x.strokeStyle = 'rgba(255,255,255,' + (0.14 + 0.16 * k) + ')';
      x.beginPath();
      x.moveTo(px, y);
      x.quadraticCurveTo(px + 26 * k, y - 9 * k, px + 56 * k, y);
      x.quadraticCurveTo(px + 80 * k, y - 7 * k, px + 106 * k, y);
      x.stroke();
    }
  }
  function poserNavire(x, camp, marchand, px, py, sens, k, t, o) {
    o = o || {};
    var roulis = Math.sin(t * 2 + px * 0.01 + py) * 0.035 + (o.penche || 0), im = D.navire(camp, marchand ? 1 : 0), y = py + Math.sin(t * 2.6 + py) * 3 + (o.coule || 0) * 74;
    x.fillStyle = 'rgba(0,20,60,.3)';
    x.beginPath();
    x.ellipse(px, py + 9 * k, 112 * k, 16 * k, 0, 0, 6.29);
    x.fill();
    x.save();
    x.beginPath();
    x.rect(px - 190, py - 260, 380, 266);
    x.clip();
    D.poser(x, im, px, y + 6 * k, sens, k, (roulis + (o.coule || 0) * 0.5) * sens);
    x.restore();
    x.strokeStyle = 'rgba(255,255,255,.75)';
    x.lineWidth = 4 * k;
    x.beginPath();
    x.moveTo(px - 96 * k, py + 6);
    for (var i = 0; i < 9; i++) x.quadraticCurveTo(px + (-96 + i * 22 + 11) * k, py + 6 - 6 * Math.sin(t * 5 + i), px + (-96 + (i + 1) * 22) * k, py + 6);
    x.stroke();
  }
  /** Radeau d'entraînement : des rondins et une cible. */
  DR.dessinerRadeau = function (x, px, py, k) {
    x.save();
    x.translate(px, py);
    x.scale(k, k);
    x.fillStyle = 'rgba(0,20,60,.3)';
    x.beginPath();
    x.ellipse(0, 10, 74, 13, 0, 0, 6.29);
    x.fill();
    for (var i = 0; i < 3; i++) D.membre(x, [-60, -4 + i * 6, 60, -4 + i * 6], i % 2 ? '#a8743c' : '#c98b46', 9);
    D.membre(x, [0, 0, 0, -60], '#7f4f22', 7);
    [[36, '#f6f1e2'], [26, '#3f8fd8'], [16, '#e0483c'], [7, '#ffd15c']].forEach(function (c) { D.rond(x, 0, -72, c[0], c[0], c[1], 2.5); });
    x.restore();
  };
  function effetNaval(e, s) {
    if (e.type === 'solide') O.mot(s.p, 'Même pas mal !', e.x, e.y - 20, DR.CAMPS[e.camp].clair, 24);
    var P = s.p, nom = { volee: 'fleches', touche: 'touche', choc: 'choc', elan: 'elan', coule: 'splash', plouf: 'pas' }[e.type];
    if (nom) S.effet(nom);
    if (e.type === 'touche') O.eclat(P, 8, { x: e.x, y: e.y, v: 130, monte: 40, vie: 0.5, r: 8, c: ['#ffb02e', '#ff6a2a', '#ffe27a'] });
    if (e.type === 'plouf') O.eclat(P, 5, { x: e.x, y: e.y, v: 60, monte: 110, g: 420, vie: 0.45, r: 5, c: ['#fff', '#c8f0f6'] });
    if (e.type === 'elan') O.eclat(P, 12, { x: e.x, y: e.y, large: 90, v: 90, vie: 0.5, r: 8, c: 'rgba(255,255,255,.8)' });
    if (e.type === 'choc') {
      s.secousse = 13;
      O.eclat(P, 14, { x: e.x, y: e.y, v: 260, monte: 60, g: 500, vie: 0.6, r: 7, c: ['#c98b46', '#7f4f22', '#fff'] });
    }
    if (e.type === 'coule') {
      s.secousse = 14;
      O.mot(P, DR.Histoire.criMer(), e.x, e.y - 90, DR.CAMPS[e.camp].clair, 40);
      O.eclat(P, 20, { x: e.x, y: e.y, large: 100, v: 170, monte: 160, g: 480, vie: 0.8, r: 9, c: ['#fff', '#bfeaf2'] });
    }
  }
  function dessinerNaval(x, s) {
    var b = s.j, t = s.total;
    x.drawImage(F.mer().c, 0, 0, 1280, 720);
    vagues(x, t);
    [0, 1].forEach(function (c) {
      var n = b.tete[c] || N.vivants(b, c)[0];
      if (!n || DR.Jeu.joueurDe(c) < 0) return;
      x.lineWidth = 5;
      x.strokeStyle = '#ffe27a';
      x.fillStyle = 'rgba(255,226,122,.2)';
      x.beginPath();
      x.ellipse(n.x, n.y + 8, 104 + Math.sin(t * 5) * 3, 25, 0, 0, 6.29);
      x.fill();
      x.stroke();
    });
    var l = b.recifs.map(function (r) { return { y: r.y, r: r }; }).concat(b.navires.map(function (n) { return { y: n.y, n: n }; })).sort(function (p, q) { return p.y - q.y; });
    l.forEach(function (e) {
      if (e.r) {
        D.poser(x, D.recif(), e.r.x, e.r.y + 12, 1, e.r.r / 62);
        return;
      }
      var n = e.n;
      if (n.coule > 1.6) return;
      x.globalAlpha = n.touche && Math.floor(t * 24) % 2 ? 0.55 : Math.min(1, 2.4 - n.coule * 1.5);
      if (n.plot) DR.dessinerRadeau(x, n.x, n.y + Math.sin(t * 2 + n.x) * 3 + Math.min(1, n.coule) * 40, 1);
      else poserNavire(x, n.camp, false, n.x, n.y, n.sens, 0.66 + (n.y - 250) / 2600, t, { coule: Math.min(1, n.coule), penche: n.sonne ? 0.12 * Math.sin(t * 20) : -n.vy * 0.0002 });
      x.globalAlpha = 1;
      if (n.etat === 'ok') O.jauge(x, n.x - 44, n.y + 24, 88, 13, n.vie / (n.plot ? 6 : N.VIE), DR.CAMPS[n.camp].vif);
    });
    b.tirs.forEach(function (r) {
      if (r.t < 0) return;
      var k = r.t / r.vol, px = r.x0 + (r.x - r.x0) * k, py = r.y0 + (r.y - r.y0) * k - 40 - Math.sin(k * Math.PI) * 110 + 40 * k, a = Math.atan2((r.y - r.y0) - Math.cos(k * Math.PI) * 345, r.x - r.x0);
      D.ombre(x, r.x, r.y, 12, 5);
      if (r.camp) D.poser(x, D.flecheVolante(), px, py, 1, 1.1, a);
      else D.poser(x, D.hacheVolante(), px, py, 1, 0.9, r.t * 14 * Math.sign(r.x - r.x0));
      O.eclat(s.p, 1, { x: px, y: py, v: 18, vie: 0.28, r: 7, c: ['#ffb02e', '#ff6a2a', '#ffe27a'] });
    });
    O.dessinerParticules(x, s.p);
    enTete(x, [0, 1].map(function (c) { return b.calme[c] === 'plots' ? 'Radeaux' : DR.CAMPS[c].nom; }), [N.courage(b, 0), N.courage(b, 1)], [0, 1]);
    horloge(x, b.temps);
    [0, 1].forEach(function (c) {
      var n = b.tete[c];
      if (!n || DR.Jeu.joueurDe(c) < 0) return;
      [['Volée', n.recharge / 1.7], ['Éperon', n.eperon / 3.6]].forEach(function (g, i) {
        var px = c ? 1020 + i * 122 : 24 + i * 122;
        O.panneau(x, px, 82, 112, 54, { bord: g[1] > 0 ? undefined : O.ORANGE, r: 12 });
        O.texte(x, g[0], px + 56, 98, { taille: 20 });
        O.jauge(x, px + 14, 115, 84, 12, 1 - Math.min(1, g[1]), g[1] > 0 ? '#9fb6d8' : '#ffd15c');
      });
    });
  }
  DR.scenes.naval = function (o) {
    var graine = Math.floor(Math.random() * 1e6), e = DR.Jeu.partie;
    return action({
      nom: 'Combat en mer', lieu: o.details || DR.REGIONS[o.region].nom, perte: function (e) { return e.type === 'coule' && DR.Jeu.joueurDe(e.camp) >= 0 ? 'navire coulé' : ''; },
      chefs: presenter(o.chefs), theme: 'mer', camp: o.attaquant, titre: 'Bataille navale !', sous: o.consigne || 'Coule la flotte ennemie' + (o.entrainement ? '' : ' pour débarquer'),
      aides: [['a', 'Tirer'], ['b', 'Coup d\'éperon']],
      creer: function () { return N.creer({ forces: o.forces, calme: o.calme, temps: o.temps, chefs: o.chefs, attaquant: o.attaquant, graine: graine, aide: DR.Jeu.aides(e) }); },
      pas: function (j, cmd, premier) {
        N.avancer(j, [0, 1].map(function (c) { return ordres(c, cmd, premier, function (n) { return N.cerveau(j, c, n, PAS); }); }), PAS);
      },
      effet: effetNaval, dessiner: dessinerNaval,
      bilan: function (j) {
        var g = j.fini.gagnant, a = g === o.attaquant;
        if (o.calme) return DR.Entrainement.bilan(j);
        return { bien: bonCote(g), camp: g, titre: bonCote(g) ? 'La mer est à nous !' : 'Flotte repoussée !', sous: o.entrainement ? 'Les ' + DR.CAMPS[g].nom + ' gagnent' : a ? 'Les ' + DR.CAMPS[g].nom + ' débarquent' : 'Personne ne passe', prise: a ? '' : DR.sortDesChefs(o.chefs && o.chefs[o.attaquant], o.attaquant) };
      }
    }, function (j) { o.fini(j.fini.gagnant, j.fini.reste, j); });
  };

  // Assaut du donjon
  function effetDonjon(e, s) {
    var P = s.p, y = 610 - (e.y - s.j.vue);
    if (['saut', 'pas', 'lache', 'choc'].indexOf(e.type) >= 0) S.effet(e.type);
    if (e.type === 'saut') O.eclat(P, 5, { x: e.x, y: y, v: 60, vie: 0.3, r: 6, c: 'rgba(230,230,240,.6)' });
    if (e.type === 'choc') {
      s.secousse = 10;
      O.eclat(P, 9, { x: e.x, y: y, v: 180, vie: 0.45, r: 7, c: ['#ffd15c', '#fff'], forme: 'etoile' });
    }
    if (e.type === 'eclat') O.eclat(P, 10, { x: e.x, y: y, v: 180, g: 600, vie: 0.5, r: 6, c: ['#a9b3bf', '#6a7079'] });
  }
  function drapeau(x, px, py, camp, t) {
    var v = Math.sin(t * 6) * 5, w = Math.sin(t * 6 + 1.4) * 5;
    x.beginPath();
    x.moveTo(px, py);
    x.bezierCurveTo(px + 28, py - 8 + v, px + 58, py + 8 - v, px + 92, py + w);
    x.lineTo(px + 88, py + 54 + w);
    x.bezierCurveTo(px + 58, py + 62 - v, px + 28, py + 46 + v, px, py + 54);
    x.closePath();
    x.fillStyle = DR.CAMPS[camp].vif;
    x.fill();
    x.lineWidth = 3;
    x.strokeStyle = '#20202c';
    x.stroke();
    D.bouclier(x, px + 45, py + 27 + v * 0.3, 18, camp);
  }
  function dessinerDonjon(x, s) {
    // Fête : la vue monte, le gardien file, son drapeau tombe et celui de l'attaquant se hisse
    var j = s.j, t = s.total, h = j.heros, i, gagne = !!j.fini && !!j.fini.gagne && s.phase !== 'jeu', monte = !gagne ? 0 : s.phase === 'fete' ? borner((s.t - 0.1) / 2, 0, 1) : 1;
    var vue = j.vue, hisse = monte * monte * (3 - 2 * monte);
    if (gagne) vue += (j.sommet - 260 - vue) * hisse;
    if (gagne && hisse === 1 && !s.enHaut) {
      s.enHaut = true;
      s.secousse = 6;
      O.eclat(s.p, 40, { x: 690, y: 170, large: 160, v: 240, monte: 120, g: 260, vie: 1.8, r: 8, c: [DR.CAMPS[j.attaquant].clair, DR.CAMPS[j.attaquant].vif, '#ffd15c', '#fff'], forme: 'papier' });
    }
    function Y(y) { return 610 - (y - vue); }
    x.drawImage(F.nuit().c, 0, 0, 1280, 720);
    var haut = Math.max(0, Y(j.sommet + 230)), decal = (vue * 1) % 480;
    x.save();
    x.beginPath();
    x.rect(320, haut, 640, 720 - haut);
    x.clip();
    for (i = -1; i < 3; i++) x.drawImage(F.pierres().c, 320, i * 480 + decal - 240, 640, 480);
    x.restore();
    if (haut > 0) for (i = 0; i < 8; i++) {
      x.fillStyle = '#4e5670';
      x.fillRect(320 + i * 84, haut - 34, 52, 36);
      x.fillStyle = 'rgba(255,255,255,.14)';
      x.fillRect(320 + i * 84, haut - 34, 52, 5);
    }
    x.fillStyle = '#20202c';
    x.fillRect(314, haut, 6, 720);
    x.fillRect(960, haut, 6, 720);
    for (i = 0; i < j.sommet; i += 330) [372, 908].forEach(function (px, c) {
      var py = Y(i + 150 + c * 90);
      if (py < -60 || py > 780) return;
      var g = x.createRadialGradient(px, py - 14, 4, px, py - 14, 110 + 8 * Math.sin(t * 9 + i));
      g.addColorStop(0, 'rgba(255,190,90,.55)');
      g.addColorStop(1, 'rgba(255,150,40,0)');
      x.fillStyle = g;
      x.fillRect(px - 120, py - 134, 240, 240);
      D.membre(x, [px, py + 18, px, py - 4], '#7f4f22', 6);
      D.rond(x, px, py - 14, 8, 13 + 2 * Math.sin(t * 13 + i), '#ff9a2e', 0);
      D.rond(x, px, py - 10, 4, 7, '#ffe27a', 0);
    });
    j.plateformes.forEach(function (p) {
      var py = Y(p.y);
      if (py < -60 || py > 780) return;
      if (p.type === 'sol' || p.type === 'palier' || p.type === 'mat') {
        D.boite(x, p.x - p.l / 2, py, p.l, 26, 5);
        x.fillStyle = '#8b93a8';
        x.fill();
        x.lineWidth = 3;
        x.strokeStyle = '#20202c';
        x.stroke();
        for (i = 40; i < p.l - 10; i += 48) D.membre(x, [p.x - p.l / 2 + i, py + 4, p.x - p.l / 2 + i, py + 22], '#6b7288', 0.6);
      } else {
        D.boite(x, p.x - p.l / 2, py, p.l, 17, 5);
        x.fillStyle = p.type === 'mobile' ? '#e0a052' : '#b5763a';
        x.fill();
        x.lineWidth = 3;
        x.strokeStyle = '#20202c';
        x.stroke();
        if (p.type === 'mobile') [-1, 1].forEach(function (c) { D.membre(x, [p.x + c * p.l * 0.4, py, p.x + c * p.l * 0.4, py - 60], '#d8c9a4', 1.4); });
        else [-1, 1].forEach(function (c) { D.membre(x, [p.x + c * p.l * 0.32, py + 18, p.x + c * p.l * 0.24, py + 34], '#7f4f22', 3); });
      }
      if (p.type !== 'mat') return;
      D.membre(x, [640, py, 640, py - 206], '#b5763a', 5);
      D.rond(x, 640, py - 210, 8, 8, '#ffd15c', 3);
      D.boite(x, 616, py - 14, 48, 15, 4);
      x.fillStyle = '#6b7288';
      x.fill();
      x.lineWidth = 3;
      x.strokeStyle = '#20202c';
      x.stroke();
      if (monte < 0.3) drapeau(x, 643, py - 112 + 90 * monte / 0.3, 1 - j.attaquant, t);
      if (gagne) drapeau(x, 643, py - 40 - 160 * hisse, j.attaquant, t);
      var a = x.createRadialGradient(640, py - 50, 10, 640, py - 50, 150);
      a.addColorStop(0, 'rgba(255,226,122,.45)');
      a.addColorStop(1, 'rgba(255,226,122,0)');
      x.fillStyle = a;
      x.fillRect(480, py - 200, 320, 300);
    });
    j.balanciers.forEach(function (b) {
      var py = Y(b.y);
      if (py < -60 || py > 1000 || b.bx === undefined) return;
      D.rond(x, b.x, py, 8, 8, '#6b7288', 3);
      D.membre(x, [b.x, py, b.bx, Y(b.by)], '#c9d1d8', 3);
      x.save();
      x.translate(b.bx, Y(b.by));
      x.rotate(-b.angle);
      D.boite(x, -34, -17, 68, 34, 15);
      x.fillStyle = '#8a5a2c';
      x.fill();
      x.lineWidth = 3;
      x.strokeStyle = '#20202c';
      x.stroke();
      D.membre(x, [-18, -15, -18, 15], '#c9d1d8', 4);
      D.membre(x, [18, -15, 18, 15], '#c9d1d8', 4);
      x.restore();
    });
    var g = j.gardien, d = 1 - j.attaquant;
    if (!j.calme) {
    x.save();
    x.translate(0, -320 * hisse);
    D.membre(x, [g.x - 44, 0, g.x - 44, 122], '#d8c9a4', 1.6);
    D.membre(x, [g.x + 44, 0, g.x + 44, 122], '#d8c9a4', 1.6);
    D.poser(x, D.grimpeur(d, g.recharge > 0.8 ? 'saut' : 'pose', 0), g.x, 126, g.sens, 0.82);
    if (!g.recharge) D.poser(x, D.rocherVolant(15), g.x + g.sens * 26, 82, 1, 0.9);
    D.boite(x, g.x - 54, 122, 108, 16, 5);
    x.fillStyle = '#b5763a';
    x.fill();
    x.lineWidth = 3;
    x.strokeStyle = '#20202c';
    x.stroke();
    x.restore();
    }
    j.rochers.forEach(function (b) { D.poser(x, D.rocherVolant(15), b.x, Y(b.y), 1, 1.1, b.y * 0.02); });
    if (!(h.abri > 0 && !h.sonne && Math.floor(t * 16) % 2)) {
      var pose = h.sonne ? 'sonne' : !h.sol ? 'saut' : Math.abs(h.vx) > 30 ? 'marche' : 'pose';
      D.ombre(x, h.x, Y(h.y) + 1, 18, 5);
      D.poser(x, D.grimpeur(j.attaquant, pose, pose === 'marche' ? Math.floor(h.anim) % 6 : 0), h.x, Y(h.y), h.sens, 0.92);
    }
    O.dessinerParticules(x, s.p);
    if (gagne) return;
    horloge(x, j.temps);
    // Avancée dans la tour
    O.panneau(x, 1010, 150, 54, 470, { r: 27 });
    x.fillStyle = DR.CAMPS[j.attaquant].vif;
    var part = borner(h.y / j.sommet, 0, 1);
    D.boite(x, 1020, 610 - 440 * part - 8, 34, 440 * part + 8, 16);
    x.fill();
    O.texte(x, '★', 1037, 176, { taille: 34, couleur: '#ffd15c' });
    D.bouclier(x, 1037, 604 - 420 * part, 20, j.attaquant);
    O.texte(x, 'Monte hisser ton drapeau !', 160, 60, { taille: 25, max: 290, contour: '#20202c' });
  }
  /** o : region, attaquant, fini(gagne). À l'entraînement, sans région : capitale (la grande tour) */
  DR.scenes.donjon = function (o) {
    var c = o.attaquant, tour = o.entrainement ? 'La tour' : DR.REGIONS[o.region].nom, capitale = o.entrainement ? o.capitale : DR.REGIONS[o.region].t === 'capitale', humain = DR.Jeu.joueurDe(c) >= 0, garde = DR.Jeu.joueurDe(1 - c) >= 0, e = DR.Jeu.partie;
    var temps = (humain && garde ? 50 : humain ? [85, 62, 46][e.niveau] : 30) + (capitale ? 14 : 0) + (humain && DR.Jeu.enSerie(e) ? 15 : 0) + 8 * Math.min(3, (e.breches || {})[o.region] || 0);
    return action({
      nom: 'Donjon', lieu: o.details || tour, perte: function (e, j) { return e.type === 'choc' && humain ? 'rocher reçu à ' + 25 * Math.floor(4 * j.heros.y / j.sommet) + ' %' : ''; },
      theme: capitale ? 'capitale' : 'donjon', camp: c, titre: capitale ? 'Assaut de la capitale !' : 'Assaut du donjon !', sous: humain ? 'Grimpe tout en haut et hisse ton drapeau' : 'Empêche l\'ennemi de grimper !',
      aides: humain ? [['a', 'Sauter, deux fois pour aller plus haut']] : [['a', 'Lâcher un rocher']],
      creer: function () { return T.creer({ attaquant: c, graine: Math.floor(Math.random() * 1e6), calme: o.calme, temps: o.calme ? 150 : temps, capitale: capitale }); },
      pas: function (j, cmd, premier) {
        T.avancer(j, [ordres(c, cmd, premier, function (n) { return T.cerveauHeros(j, n, PAS); }), ordres(1 - c, cmd, premier, function (n) { return T.cerveauGardien(j, n, PAS); })], PAS);
      },
      effet: effetDonjon, dessiner: dessinerDonjon, fete: function (j) { return j.fini.gagne; },
      bilan: function (j) {
        var g = j.fini.gagne ? c : 1 - c;
        return { bien: bonCote(g), camp: g, titre: j.fini.gagne ? 'Le donjon est pris !' : 'Le donjon tient bon !', sous: tour + (j.fini.gagne ? ' change de drapeau' : ' résiste encore') };
      }
    }, function (j) { o.fini(j.fini.gagne, j); });
  };

  // Poursuite du navire marchand
  function effetPoursuite(e, s) {
    var P = s.p, nom = { pris: 'ecu', choc: 'choc', elan: 'elan', fleche: 'fleche', coffre: 'coffre' }[e.type];
    if (nom) S.effet(nom);
    if (e.type === 'pris') {
      O.mot(P, '+1', e.x, e.y - 40, '#ffd15c', 38);
      O.eclat(P, 9, { x: e.x, y: e.y - 10, v: 150, vie: 0.5, r: 6, c: ['#ffd15c', '#fff'], forme: 'etoile' });
    }
    if (e.type === 'perdu') O.mot(P, '-1', e.x, e.y - 90, '#ff9a8c', 38);
    if (e.type === 'choc') {
      s.secousse = 11;
      O.eclat(P, 12, { x: e.x, y: e.y + 30, v: 200, monte: 80, g: 420, vie: 0.6, r: 7, c: ['#fff', '#bfeaf2', '#c98b46'] });
    }
    if (e.type === 'elan') O.eclat(P, 10, { x: e.x - 60, y: e.y + 60, v: 90, vie: 0.5, r: 9, c: 'rgba(255,255,255,.8)' });
  }
  function dessinerPoursuite(x, s) {
    var j = s.j, t = s.total, b = j.drakkar, m = j.marchand, l = [];
    x.drawImage(F.mer().c, 0, 0, 1280, 720);
    vagues(x, -t * 6 + 400);
    x.lineWidth = 3;
    for (var i = 0; i < 14; i++) {
      var y = 200 + i * 38, px = 1300 - (t * (300 + i * 14) + i * 211) % 1500;
      x.strokeStyle = 'rgba(255,255,255,.3)';
      x.beginPath();
      x.moveTo(px, y);
      x.lineTo(px + 60 + i * 4, y);
      x.stroke();
    }
    j.coffres.forEach(function (c) { l.push({ y: c.y + 46, f: function () {
      D.rond(x, c.x, c.y + 50, 30, 8, 'rgba(255,255,255,.5)', 0);
      D.poser(x, D.coffre(), c.x, c.y + 44 + Math.sin(c.t * 5) * 4, 1, 0.95, Math.sin(c.t * 4) * 0.12);
    } }); });
    j.recifs.forEach(function (r) { l.push({ y: r.y + 50, f: function () { D.poser(x, D.recif(), r.x, r.y + 56, 1, 0.86); } }); });
    l.push({ y: b.y + 55, f: function () {
      if (b.abri > 0 && !b.sonne && Math.floor(t * 16) % 2) return;
      poserNavire(x, j.attaquant, false, b.x, b.y + 55, 1, 0.68, t, { penche: b.sonne ? Math.sin(t * 22) * 0.14 : -b.vx * 0.00012 });
    } });
    l.push({ y: m.y + 66, f: function () { poserNavire(x, 1 - j.attaquant, true, m.x, m.y + 66, 1, 0.92, t); } });
    j.fleches.forEach(function (f) { l.push({ y: f.y + 60, f: function () {
      D.poser(x, D.flecheVolante(), f.x, f.y, -1, 1.7);
      O.eclat(s.p, 1, { x: f.x + 20, y: f.y, v: 20, vie: 0.3, r: 8, c: ['#ffb02e', '#ff6a2a', '#ffe27a'] });
    } }); });
    l.sort(function (p, q) { return p.y - q.y; }).forEach(function (e) { e.f(); });
    O.dessinerParticules(x, s.p);
    horloge(x, j.temps);
    O.panneau(x, 24, 14, 300, 66);
    D.poser(x, D.coffre(), 66, 64, 1, 0.8);
    O.texte(x, j.pris + ' coffres', 104, 48, { taille: 34, titre: true, aligne: 'left' });
  }
  DR.scenes.poursuite = function (o) {
    var c = o.attaquant, humain = DR.Jeu.joueurDe(c) >= 0;
    return action({
      nom: 'Poursuite', lieu: humain ? 'attaque' : 'défense', score: function (j) { return j.pris + ' coffres'; }, perte: function (e) { return e.type === 'choc' && humain ? 'récif' : ''; },
      theme: 'poursuite', camp: c, titre: 'À l\'abordage !', sous: humain ? 'Ramasse les coffres du navire marchand' : 'Ton navire marchand est poursuivi !',
      aides: humain ? [['a', 'Accélérer']] : [['a', 'Tirer une flèche enflammée']],
      creer: function () { return V.creer({ attaquant: c, graine: Math.floor(Math.random() * 1e6) }); },
      pas: function (j, cmd, premier) {
        V.avancer(j, [ordres(c, cmd, premier, function (n) { return V.cerveauDrakkar(j, n, PAS); }), ordres(1 - c, cmd, premier, function (n) { return V.cerveauMarchand(j, n, PAS); })], PAS);
      },
      effet: effetPoursuite, dessiner: dessinerPoursuite,
      bilan: function (j) {
        var e = DR.Jeu.partie, n = R.butin(e, c, j.pris);
        return { bien: humain || DR.Jeu.joueurDe(1 - c) < 0, camp: c, titre: j.pris + ' coffres !', sous: n + ' écus volés' };
      }
    }, function (j) { o.fini(j.pris); });
  };

  // Défi de tir
  var CIBLE = { x: 640, y: 318 }, CENTRE = 640, PLACES = [300, 980];
  function impact(x, camp, l, k, angle) {
    var px = CIBLE.x + l.x, py = CIBLE.y + l.y;
    if (camp) D.poser(x, D.flecheVolante(), px, py, 1, 2 * k, angle === undefined ? -0.5 : angle);
    else D.poser(x, D.hacheVolante(), px, py, 1, 1.25 * k, angle === undefined ? 0.5 : angle);
  }
  function dessinerCible(x) {
    var g = x.lineWidth;
    D.ombre(x, CIBLE.x, 590, 190, 26);
    D.membre(x, [CIBLE.x - 60, CIBLE.y, CIBLE.x - 130, 590], '#7f4f22', 14);
    D.membre(x, [CIBLE.x + 60, CIBLE.y, CIBLE.x + 130, 590], '#7f4f22', 14);
    D.rond(x, CIBLE.x, CIBLE.y, 166, 166, '#c98b46', 5);
    var couleurs = ['#ffd15c', '#e0483c', '#3f8fd8', '#33405a', '#f6f1e2'];
    for (var i = 4; i >= 0; i--) D.rond(x, CIBLE.x, CIBLE.y, DR.Defi.CERCLES[i][0], DR.Defi.CERCLES[i][0], couleurs[i], 2);
    DR.Defi.CERCLES.forEach(function (c, i) {
      if (i) O.texte(x, String(c[1]), CIBLE.x, CIBLE.y + (c[0] + DR.Defi.CERCLES[i - 1][0]) / 2 + 1, { taille: 22, titre: true, couleur: i === 4 ? '#33405a' : '#fff' });
    });
    x.lineWidth = g;
  }
  function effetDefi(e, s) {
    if (e.type === 'lance') S.effet(e.camp ? 'fleches' : 'haches');
    if (e.type === 'egalite') {
      O.mot(s.p, 'Égalité ! Un tir de plus chacun', 640, 330, '#ffd15c', 46);
      S.effet('tour');
    }
    if (e.type !== 'plante' && e.type !== 'rate') return;
    var px = CIBLE.x + e.x, py = CIBLE.y + e.y;
    S.effet(e.type === 'rate' ? 'bele' : e.n === 10 ? 'mille' : 'plante');
    O.mot(s.p, e.n === 10 ? 'Dans le mille !' : e.n ? '+' + e.n : DR.Histoire.phrase('tir raté'), e.n ? px : 640, e.n ? py - 40 : 520, e.n === 10 ? '#ffd15c' : '#fff', e.n ? 46 : 34);
    O.eclat(s.p, e.n === 10 ? 26 : 8, { x: px, y: py, v: e.n === 10 ? 260 : 130, vie: 0.6, r: 7, c: e.n ? ['#ffd15c', '#fff', '#c98b46'] : ['#7a5a36', '#9a7a4a'], forme: e.n === 10 ? 'etoile' : undefined });
    if (e.n === 10) s.secousse = 6;
  }
  function dessinerDefi(x, s) {
    var j = s.j, t = s.total, vise = j.phase === 'vise' && s.phase === 'jeu', c = j.tireur;
    x.drawImage(s.fond.c, 0, 0, 1280, 720);
    CIBLE.x = CENTRE + DR.Defi.ecart(j);
    dessinerCible(x);
    [0, 1].forEach(function (i) { j.lances[i].forEach(function (l) { impact(x, i, l, 1); }); });
    [0, 1].forEach(function (i) {
      if (j.seul && i !== c) return;
      var pose = i !== c || j.phase === 'pause' ? 'pose' : j.phase === 'vol' ? 'tir' : i ? 'vise' : 'pose';
      D.ombre(x, PLACES[i], 662, 44, 14);
      D.poser(x, D.soldat('tireur', i, pose, 0), PLACES[i], 660 - (i === c && vise ? Math.abs(Math.sin(t * 4)) * 5 : 0), i ? -1 : 1, 2);
    });
    // La mise, bien en vue
    if (!j.seul) D.poser(x, D.coffre(), 640, 662, 1, 1.4);
    if (!j.seul) O.texte(x, s.k.enjeu, 640, 694, { taille: 26, titre: true, couleur: '#ffd15c', contour: '#20202c' });
    if (j.phase === 'vol') {
      var k = Math.min(1, j.t / DR.Defi.VOL), dx = CIBLE.x - CENTRE, x0 = PLACES[c] - CIBLE.x, y0 = 580 - CIBLE.y;
      impact(x, c, { x: x0 + (j.but.x - dx - x0) * k, y: y0 + (j.but.y - y0) * k - Math.sin(k * Math.PI) * 60 }, 2.4 - 1.4 * k, c ? Math.atan2(j.but.y - y0, j.but.x - x0) : k * 18);
    }
    if (vise) {
      var px = CENTRE + j.x, py = CIBLE.y + j.y;
      [['#20202c', 9], [DR.CAMPS[c].clair, 4]].forEach(function (q) {
        x.strokeStyle = q[0];
        x.lineWidth = q[1];
        x.beginPath();
        x.arc(px, py, 27, 0, 6.29);
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
          x.moveTo(px + d[0] * 14, py + d[1] * 14);
          x.lineTo(px + d[0] * 40, py + d[1] * 40);
        });
        x.stroke();
      });
      O.jauge(x, 540, 606, 200, 14, j.temps / j.duree, j.temps < 3 ? '#ff6a5a' : '#ffd15c');
    }
    O.dessinerParticules(x, s.p);
    [0, 1].forEach(function (i) {
      if (j.seul && i !== c) return;
      var a = i ? 830 : 14, serre = j.tirs > 6 ? 36 : 50, n = Math.max(j.tirs, j.lances[0].length, j.lances[1].length);
      O.panneau(x, a, 8, 436, 96, { bord: i === c ? '#ffd15c' : DR.CAMPS[i].vif, trait: i === c ? 5 : 3, fond: DR.CAMPS[i].fonce });
      D.bouclier(x, a + 34, 38, 23, i);
      O.texte(x, DR.Jeu.nomDe(i), a + 64, 39, { taille: 28, titre: true, aligne: 'left', max: 230 });
      for (var q = 0; q < n; q++) {
        var l = j.lances[i][q];
        D.rond(x, a + 34 + q * serre, 78, j.tirs > 6 ? 16 : 20, j.tirs > 6 ? 16 : 20, l ? l.points === 10 ? '#ffd15c' : '#f6f1e2' : 'rgba(255,255,255,.16)', 2);
        if (l) O.texte(x, String(l.points), a + 34 + q * serre, 79, { taille: 24, titre: true, couleur: '#20202c' });
      }
      O.texte(x, String(DR.Defi.total(j, i)), a + 404, 56, { taille: 58, titre: true, aligne: 'right' });
    });
    O.panneau(x, 500, 8, 280, 58);
    O.texte(x, j.depart ? 'Départage' : 'Tir ' + Math.min(j.tirs, j.lances[c].length + (j.phase === 'pause' ? 0 : 1)) + ' sur ' + j.tirs, 640, 39, { taille: 30, titre: true });
    if (j.niveau < 1) return;
    // Le vent pousse le tir : la flèche montre de combien
    var v = j.vent;
    O.panneau(x, 850, 118, 250, 56, { r: 14 });
    O.texte(x, Math.abs(v) < 6 ? 'Pas de vent' : 'Vent', Math.abs(v) < 6 ? 975 : 866, 147, { taille: 26, aligne: Math.abs(v) < 6 ? 'center' : 'left' });
    if (Math.abs(v) < 6) return;
    var sens = Math.sign(v), bout = 1010 + v * 1.2 + Math.sin(t * 5) * 2;
    D.membre(x, [1010 - v * 1.2, 146, bout, 146], '#7fe6e0', 5);
    D.forme(x, [bout, 134, bout + sens * 18, 146, bout, 158], '#7fe6e0', 2.5);
  }
  /** o : attaquant (celui qui défie), fini(gagnant) */
  DR.scenes.defi = function (o) {
    var c = o.attaquant, e = DR.Jeu.partie, mises = o.seul ? [0, 0] : R.mises(e), graine = Math.floor(Math.random() * 1e6), humain = DR.Jeu.joueurDe(c) >= 0;
    return action({
      nom: o.seul ? 'Tir' : 'Défi', lieu: o.details || (humain ? 'lancé' : 'reçu'), perte: function (q) { return q.type === 'rate' && DR.Jeu.joueurDe(q.camp) >= 0 ? 'tir à côté' : ''; },
      theme: 'defi', camp: c, titre: o.seul ? c ? 'Tir à l\'arc !' : 'Lancer de haches !' : 'Défi de tir !', sous: o.consigne || 'Trois tirs chacun, le plus gros total gagne la mise',
      aides: [['a', DR.Jeu.joueurDe(0) >= 0 && e.joueurs === 1 ? 'Lancer la hache' : e.joueurs === 2 ? 'Tirer' : 'Tirer la flèche']],
      enjeu: 'Mise : ' + (mises[0] + mises[1]) + ' écus',
      creer: function () { return DR.Defi.creer({ attaquant: c, seul: o.seul, mobile: o.mobile, niveau: o.seul ? o.force : e.joueurs === 2 ? 1 : e.niveau, graine: graine }); },
      preparer: function (s) { s.fond = F.champ('prairie', graine); },
      pas: function (j, cmd, premier) { DR.Defi.avancer(j, [0, 1].map(function (q) { return q !== j.tireur ? {} : ordres(q, cmd, premier, function (n) { return DR.Defi.cerveau(j, n); }); }), PAS); },
      effet: effetDefi, dessiner: dessinerDefi,
      detail: function (j) { return j.seul ? j.fini.totaux[c] + ' points' : j.fini.totaux[c] + ' à ' + j.fini.totaux[1 - c]; },
      bilan: function (j) {
        var g = j.fini.gagnant, n = mises[1 - g];
        if (o.seul) return DR.Entrainement.bilan(j);
        return { bien: bonCote(g), camp: g, titre: j.fini.totaux[g] + ' à ' + j.fini.totaux[1 - g] + ' !', sous: 'Les ' + DR.CAMPS[g].nom + ' gagnent' + (n ? ' ' + n + (n > 1 ? ' écus' : ' écu') : ', mais la bourse d\'en face était vide') };
      }
    }, function (j) { o.fini(j.fini.gagnant, j); });
  };
})();
