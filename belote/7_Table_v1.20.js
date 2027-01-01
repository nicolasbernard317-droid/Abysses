/**
 * 7_Table - v1.20 - 29/12/2026
 * Ce qu'on voit et ce qu'on touche : tapis, cartes, places, bulles, commandes. Aucune règle du jeu ici.
 * Places à l'écran : 0 en bas, 1 à gauche, 2 en haut (le partenaire), 3 à droite.
 */
(function () {
  var B = window.Belote, R = B.Regles, D = B.Dessin, S = B.Son, T = B.Table = { vitesse: 1 };
  B.versions['7_Table'] = '1.20';
  var cafe = document.getElementById('cafe'), G = {}, els = [], sieges = [], bulles = [], horloge = 0, attentes = [], actif = null, main = null, minuteurs = {};
  function creer(balise, attributs, parent) {
    var e = document.createElement(balise);
    Object.keys(attributs || {}).forEach(function (k) {
      if (k === 'html') e.innerHTML = attributs[k];
      else e[k] = attributs[k];
    });
    (parent || cafe).appendChild(e);
    return e;
  }
  T.creer = creer;

  // Temps : suit les images, donc s'arrête quand l'écran commun fige le jeu
  T.attendre = function (s) {
    return new Promise(function (ok) { attentes.push({ fin: horloge + s * T.vitesse, ok: ok }); });
  };
  T.maintenant = function () { return horloge; };
  function plusTard(cle, s, f) { minuteurs[cle] = { fin: horloge + s, f: f }; }

  T.installer = function () {
    var i;
    D.preparer();
    T.score = creer('div', { id: 'score' });
    T.score.innerHTML = '<div><span>Nous</span><strong></strong><em></em></div><div><span>Eux</span><strong></strong><em></em></div>';
    T.atout = creer('div', { id: 'atout', hidden: true });
    T.dernierPli = creer('button', { id: 'dernier', type: 'button', hidden: true, ariaLabel: 'Dernier pli' });
    T.message = creer('div', { id: 'message' });
    T.gain = creer('div', { id: 'gain' });
    T.choix = creer('div', { id: 'choix', hidden: true });
    T.boutonPause = creer('button', { id: 'pause', className: 'rond', type: 'button', textContent: 'II', ariaLabel: 'Pause' });
    T.boutonConseil = creer('button', { id: 'aide', className: 'rond', type: 'button', textContent: '?', ariaLabel: 'Conseil' });
    T.boutonBelote = creer('button', { id: 'dire', className: 'rond', type: 'button', textContent: 'Belote', hidden: true });
    T.boutonSignaler = creer('button', { id: 'signaler', className: 'rond', type: 'button', textContent: '👎', ariaLabel: 'Signaler le pli précédent' });
    for (i = 1; i < 4; i++) sieges[i] = creer('div', { className: 'siege', html: '<div class="visage"></div><b></b><i></i><div class="dos-mini"></div>' });
    for (i = 0; i < 4; i++) bulles[i] = creer('div', { className: 'bulle' });
    for (i = 0; i < 32; i++) {
      els[i] = creer('div', { className: 'carte c' + i, hidden: true });
      els[i].dataset.c = i;
    }
    T.jetonMoi = creer('div', { className: 'jeton', hidden: true });
    T.tailler();
    window.addEventListener('resize', T.tailler);
  };
  T.tailler = function () {
    var W = window.innerWidth, H = window.innerHeight, haut = H > W * 1.05, k = {};
    G = { W: W, H: H, haut: haut };
    if (haut) {
      G.cw = Math.min(W * 0.26, H * 0.14);
      G.tw = Math.min(W * 0.2, H * 0.115);
      G.cx = W / 2;
      G.cy = H * 0.415;
      G.sg = Math.min(W * 0.2, H * 0.105);
      G.sieges = [[W / 2, H], [G.sg * 0.68, G.cy - G.sg * 0.1], [W / 2, H * 0.165], [W - G.sg * 0.68, G.cy - G.sg * 0.1]];
      G.ex = G.tw * 0.86;
    } else {
      G.cw = Math.min(H * 0.232, W * 0.13);
      G.tw = Math.min(H * 0.15, W * 0.1);
      G.cx = W / 2;
      G.cy = H * 0.455;
      G.sg = Math.min(H * 0.17, W * 0.12);
      G.sieges = [[W / 2, H], [W * 0.5 - Math.min(W * 0.33, H * 0.62), G.cy], [W / 2, H * 0.135], [W * 0.5 + Math.min(W * 0.33, H * 0.62), G.cy]];
      G.ex = G.tw * 1.12;
    }
    G.ch = G.cw * 1.533;
    G.th = G.tw * 1.533;
    G.my = H - G.ch * (haut ? 0.56 : 0.5) - (haut ? 6 : 2);
    G.places = [[G.cx, G.cy + G.th * (haut ? 0.47 : 0.4)], [G.cx - G.ex, G.cy], [G.cx, G.cy - G.th * (haut ? 0.47 : 0.4)], [G.cx + G.ex, G.cy]];
    k['--cw'] = G.cw + 'px';
    k['--ch'] = G.ch + 'px';
    k['--sg'] = G.sg + 'px';
    Object.keys(k).forEach(function (n) { document.documentElement.style.setProperty(n, k[n]); });
    var f = document.getElementById('feutre').style, fl = haut ? W * 0.96 : Math.min(W * 0.96, H * 1.5), fh = haut ? H * 0.6 : H * 0.78;
    f.width = fl + 'px';
    f.height = fh + 'px';
    f.left = (W - fl) / 2 + 'px';
    f.top = (haut ? H * 0.115 : H * 0.06) + 'px';
    for (var i = 1; i < 4; i++) {
      sieges[i].style.left = G.sieges[i][0] + 'px';
      sieges[i].style.top = G.sieges[i][1] + 'px';
    }
    var m = Math.max(8, Math.min(W, H) * 0.015), r = Math.max(46, Math.min(W, H) * 0.074), yb = haut ? G.my - G.ch * 0.5 - r - 92 : H - r - m;
    T.score.style.left = T.score.style.top = m + 'px';
    // Le dernier pli, en bas à gauche : sur une ligne debout, en carré couché. On garde les plus grandes cartes.
    var fond = haut ? yb + r : H - m, dw;
    if (haut) dw = Math.max(36, Math.min((W - 2 * m - 2 * r - 74) / 4, (fond - G.cy - G.th * 0.62 - 36) / 1.533, G.cw * 0.8));
    else dw = Math.max(26, Math.min(Math.max((fond - G.cy - G.sg * 0.5 - 116) / 2 / 1.533, Math.min((G.sieges[1][0] - G.sg * 0.5 - 46 - m) / 2, (fond - m - Math.max(70, T.score.offsetHeight) - 70) / 2 / 1.533)), G.cw * 0.6));
    T.dernierPli.classList.toggle('carre', !haut);
    T.dernierPli.style.left = m + 'px';
    T.dernierPli.style.bottom = H - fond + 'px';
    document.documentElement.style.setProperty('--dw', dw.toFixed(1) + 'px');
    // Ma main : toute la place libre, entre le dernier pli et les boutons
    G.gauche = haut ? 7 : m + 2 * dw + Math.max(38, H * 0.062);
    G.droite = haut ? W - 7 : W - m - r * 1.75 - 8;
    T.atout.style.right = m + 'px';
    T.atout.style.top = haut ? m + r + 10 + 'px' : m + r + 12 + 'px';
    T.boutonPause.style.right = m + 'px';
    T.boutonPause.style.top = m + 'px';
    T.boutonConseil.style.right = m + 'px';
    T.boutonConseil.style.top = yb + 'px';
    T.boutonSignaler.style.right = (haut ? m + r + 10 : m) + 'px';
    T.boutonSignaler.style.top = (haut ? yb : yb - r - Math.max(10, H * 0.02)) + 'px';
    T.message.style.top = T.choix.style.top = 'auto';
    T.message.style.bottom = H - G.my + G.ch * 0.5 + (haut ? 22 : 8) + G.ch * 0.09 + 'px';
    T.choix.style.bottom = H - G.my + G.ch * 0.5 + (haut ? 22 : 8) + 'px';
    T.boutonBelote.style.right = m + 'px';
    T.boutonBelote.style.top = yb - (haut ? 1 : 2) * (r + Math.max(10, H * 0.02)) + 'px';
    T.jetonMoi.style.fontSize = Math.max(20, r * 0.5) + 'px';
    T.bougerJeton();
    cafe.classList.toggle('haut', haut);
    if (T.redessiner) T.redessiner();
  };
  T.geometrie = function () { return G; };

  function poser(e, x, y, echelle, tour, z) {
    e.style.transform = 'translate(' + (x - G.cw / 2).toFixed(1) + 'px,' + (y - G.ch / 2).toFixed(1) + 'px) scale(' + echelle.toFixed(3) + ') rotate(' + (tour || 0) + 'deg)';
    if (z !== undefined) e.style.zIndex = z;
  }
  /** Place une carte sans mouvement. */
  function surPlace(e, f) {
    e.style.transition = 'none';
    f();
    void e.offsetWidth;
    e.style.transition = '';
  }
  T.ranger = function (m, atout) {
    // Atout à gauche, puis en alternant rouge et noir
    var ordre = [0, 1, 3, 2], l = R.cartes(m), presentes;
    if (atout >= 0) ordre = [atout].concat({ 0: [1, 3, 2], 1: [0, 2, 3], 2: [0, 1, 3], 3: [1, 0, 2] }[atout]);
    presentes = ordre.filter(function (s) { return m >>> 8 * s & 255; });
    // Deux couleurs pareilles côte à côte : échanger si une autre peut les séparer
    var rouge = function (s) { return s === 1 || s === 2; };
    if (presentes.length === 3) for (var i = 0; i < 6; i++) {
      if (rouge(presentes[0]) !== rouge(presentes[1]) && rouge(presentes[1]) !== rouge(presentes[2])) break;
      presentes = i % 2 ? [presentes[0], presentes[2], presentes[1]] : [presentes[1], presentes[0], presentes[2]];
    }
    return l.sort(function (a, b) { return presentes.indexOf(a >> 3) - presentes.indexOf(b >> 3) || R.force(b, atout) - R.force(a, atout); });
  };
  /** Moins il reste de cartes, plus elles s'écartent : moins de risques de toucher la voisine. */
  function placeMain(i, n, leve) {
    var pas = Math.min(G.cw * 1.06, (G.droite - G.gauche - G.cw) / Math.max(1, n - 1)), demi = ((n - 1) * pas + G.cw) / 2, c = i - (n - 1) / 2, x = Math.max(G.gauche + demi, Math.min(G.droite - demi, G.W / 2)) + c * pas;
    return [x, G.my + c * c * G.ch * 0.004 - (leve ? G.ch * 0.13 : 0), c * 1.3];
  }
  /** Montre la main du joueur. */
  T.montrerMain = function (m, atout, depuis) {
    T.mainAffichee = T.ranger(m, atout);
    T.mainAffichee.forEach(function (c, i) {
      var e = els[c], p = placeMain(i, T.mainAffichee.length, main && main.rang === i);
      if (e.hidden && depuis) {
        e.hidden = false;
        surPlace(e, function () { poser(e, depuis[0], depuis[1], 0.5, 0, 10 + i); });
      }
      e.hidden = false;
      e.classList.remove('maitre');
      poser(e, p[0], p[1], 1, p[2], 10 + i);
    });
  };
  T.vider = function () {
    els.forEach(function (e) {
      e.hidden = true;
      e.className = 'carte c' + e.dataset.c;
    });
    T.mainAffichee = [];
    T.message.textContent = '';
    T.atout.hidden = true;
    T.choix.hidden = true;
    T.jetonMoi.hidden = true;
    for (var i = 1; i < 4; i++) {
      T.dos(i, 0);
      T.jeton(i, '');
      sieges[i].classList.remove('joue');
    }
  };
  T.dos = function (p, n) {
    var d = p && sieges[p].querySelector('.dos-mini');
    if (d && d.childNodes.length !== n) d.innerHTML = Array(n + 1).join('<u class="dos"></u>');
  };
  /** Mon jeton : à sa place, ou posé sur le coin du dernier pli. */
  T.bougerJeton = function () {
    var d = T.dernierPli, j = T.jetonMoi.style;
    j.left = d.hidden ? d.style.left : d.offsetLeft + d.offsetWidth - 14 + 'px';
    j.top = d.hidden ? T.boutonConseil.style.top : d.offsetTop - 14 + 'px';
  };
  /** La carte retournée, prise : montrée en grand, puis elle part chez celui qui l'a prise. */
  T.grandir = function (c) {
    els[c].classList.add('prise');
    poser(els[c], G.cx, G.haut ? G.cy : G.H * 0.42, G.tw * (G.haut ? 1.75 : 1.5) / G.cw, 0, 21);
  };
  T.donnerCarte = function (c, p) {
    els[c].classList.remove('prise');
    if (p) poser(els[c], G.sieges[p][0], G.sieges[p][1], 0.22, 0, 21);
  };
  /** Dans ma main, la carte reçue brille un instant. */
  T.briller = function (c) {
    els[c].classList.add('prise');
    setTimeout(function () { els[c].classList.remove('prise'); }, 1800);
  };
  T.retournee = function (c) {
    if (c === null) {
      els.forEach(function (e) { if (e.dataset.retourne) { e.hidden = T.mainAffichee.indexOf(+e.dataset.c) < 0; delete e.dataset.retourne; } });
      return;
    }
    var e = els[c];
    e.dataset.retourne = '1';
    e.hidden = false;
    surPlace(e, function () { poser(e, G.cx, G.cy - G.th * 0.12, 0.2, 90, 5); });
    poser(e, G.cx, G.haut ? G.cy - G.th * 0.1 : G.H * 0.4, G.tw * (G.haut ? 1.25 : 1.08) / G.cw, 0, 5);
  };
  /** Pose une carte sur le tapis, depuis la main ou depuis la place d'un joueur. */
  T.jouer = function (c, p, rang, direct) {
    var e = els[c], q = G.places[p], s = G.sieges[p], tour = [2, -5, -2, 5][p];
    e.classList.remove('non', 'vise', 'conseil');
    if (direct || e.hidden) {
      e.hidden = false;
      surPlace(e, function () { poser(e, direct ? q[0] : s[0], direct ? q[1] : s[1], direct ? G.tw / G.cw : 0.25, tour, 30 + rang); });
    }
    poser(e, q[0], q[1], G.tw / G.cw, tour, 30 + rang);
    if (!direct) S.effet('carte');
  };
  T.maitre = function (c) { els.forEach(function (e, i) { e.classList.toggle('maitre', i === c); }); };
  /** Le gagnant ramasse le pli. */
  T.ramasser = function (cartes, p, points) {
    var s = p ? G.sieges[p] : [G.W / 2, G.my];
    S.effet('pli');
    cartes.forEach(function (c, i) { poser(els[c], s[0], s[1], 0.12, 40 * i, 30 + i); els[c].style.opacity = '0'; });
    T.gain.textContent = '+' + points;
    T.gain.style.left = G.cx + 'px';
    T.gain.style.top = G.cy + 'px';
    T.gain.classList.remove('on');
    void T.gain.offsetWidth;
    if (points) T.gain.classList.add('on');
    plusTard('ramasse', 0.34, function () { cartes.forEach(function (c) { els[c].hidden = true; els[c].style.opacity = ''; els[c].classList.remove('maitre'); }); });
  };

  // Joueurs
  T.asseoir = function (p, id, detail) {
    var s = sieges[p];
    s.dataset.id = id;
    s.querySelector('b').textContent = B.Joueurs.PERSOS[id].nom;
    s.querySelector('i').textContent = detail;
    T.humeur(p, 'normal');
  };
  T.humeur = function (p, humeur, duree) {
    var s = sieges[p];
    if (!p || !s.dataset.id || s.dataset.humeur === humeur + s.dataset.id) return;
    s.dataset.humeur = humeur + s.dataset.id;
    s.dataset.air = humeur;
    s.querySelector('.visage').innerHTML = D.portrait(s.dataset.id, humeur);
    if (duree) plusTard('humeur' + p, duree, function () { T.humeur(p, 'normal'); });
  };
  T.tour = function (p) { for (var i = 1; i < 4; i++) sieges[i].classList.toggle('joue', i === p); };
  T.jeton = function (p, html) {
    var j = p ? sieges[p].querySelector('.jeton') : T.jetonMoi;
    if (!j) {
      if (!html) return;
      j = creer('div', { className: 'jeton' }, sieges[p]);
    }
    j.hidden = !html;
    j.innerHTML = html;
  };
  T.dire = function (p, texte, duree) {
    var b = bulles[p], s = p ? G.sieges[p] : [G.W / 2, G.my - G.ch * 0.62], l, h;
    b.innerHTML = texte.replace(/ ([!?])/g, '\u00a0$1');
    b.classList.add('on');
    l = b.offsetWidth;
    h = b.offsetHeight;
    b.style.left = Math.max(6, Math.min(G.W - l - 6, s[0] - l / 2 + (p === 2 && !G.haut ? l * 0.5 + G.sg * 0.7 : 0))) + 'px';
    b.style.top = Math.max(6, p === 2 ? s[1] + (G.haut ? G.sg * 0.62 : -h / 2) : s[1] - (p ? G.sg * 0.62 : 0) - h) + 'px';
    // Deux longues phrases ne se superposent jamais : la dernière prend la place
    bulles.forEach(function (x) { if (x !== b && x.classList.contains('on') && x.offsetLeft < b.offsetLeft + l && x.offsetLeft + x.offsetWidth > b.offsetLeft && x.offsetTop < b.offsetTop + h && x.offsetTop + x.offsetHeight > b.offsetTop) x.classList.remove('on'); });
    plusTard('bulle' + p, duree || 1.7, function () { b.classList.remove('on'); });
  };
  /** Un petit signe s'envole au-dessus de la tête : la colère, le rire, la pluie. */
  T.envoler = function (p, signe) {
    var s = p && sieges[p], e;
    if (!s || !signe) return;
    e = creer('span', { className: 'signe', textContent: signe }, s);
    e.addEventListener('animationend', function () { e.remove(); });
    setTimeout(function () { e.remove(); }, 2500);
  };
  /** La table tremble : quelqu'un vient de taper du poing. */
  T.trembler = function () {
    cafe.classList.remove('tremble');
    void cafe.offsetWidth;
    cafe.classList.add('tremble');
    plusTard('tremble', 0.6, function () { cafe.classList.remove('tremble'); });
    S.effet('non');
  };
  T.taire = function () { bulles.forEach(function (b) { b.classList.remove('on'); }); };
  T.ecrireScore = function (score, donne, but) {
    var d = T.score.children;
    [0, 1].forEach(function (i) {
      d[i].querySelector('strong').textContent = score[i];
      d[i].querySelector('em').textContent = donne ? but && but.camp === i ? donne[i] + ' / ' + but.points : '+ ' + donne[i] : '';
      d[i].classList.toggle('atteint', !!(donne && but && but.camp === i && donne[i] >= but.points));
    });
  };
  /** Le dernier pli, en petit, toujours visible. gagnant : rang de la carte qui l'emporte. */
  T.ecrirePli = function (pli, nom) {
    T.dernierPli.hidden = !pli;
    if (!pli) return T.bougerJeton();
    var g = pli.gagnant - pli.entame + 4 & 3;
    T.dernierPli.innerHTML = '<span>Dernier pli : ' + nom + '</span><div>' + pli.cartes.map(function (c, k) { return '<i class="c' + c + (k === g ? ' gagne' : '') + '"></i>'; }).join('') + '</div>';
    T.bougerJeton();
  };
  T.ecrireAtout = function (s, nom) {
    T.atout.hidden = s < 0;
    if (s >= 0) T.atout.innerHTML = '<span>Atout</span>' + D.icone(s, true) + '<span>' + nom + '</span>';
  };

  // Commandes : un panneau de boutons, ou la main
  /** Active une liste de boutons. retour : appelé par B. Renvoie de quoi la refermer. */
  T.activer = function (boutons, rang, retour, autres) {
    var avant = actif, moi = { boutons: boutons, rang: rang || 0, retour: retour, autres: autres || {} };
    actif = moi;
    boutons.forEach(function (b, i) { b.addEventListener('pointermove', function (e) { if (actif === moi && e.pointerType === 'mouse' && (e.movementX || e.movementY)) viser(i); }); });
    if (boutons.length) viser(moi.rang, true);
    return function () { if (actif === moi) actif = avant; };
  };
  function viser(i, muet) {
    if (actif.rang !== i && !muet) S.effet('choix');
    actif.rang = i;
    actif.boutons.forEach(function (b, k) { b.classList.toggle('vise', k === i); });
    if (actif.boutons[i].scrollIntoView) actif.boutons[i].scrollIntoView({ block: 'nearest' });
  }
  function deplacer(x, y) {
    if (!actif.boutons.length) return;
    var n = actif.boutons.length, ici = actif.boutons[actif.rang].getBoundingClientRect(), g = -1, note = 1e9;
    actif.boutons.forEach(function (b, i) {
      var r = b.getBoundingClientRect(), dx = r.left + r.width / 2 - ici.left - ici.width / 2, dy = r.top + r.height / 2 - ici.top - ici.height / 2, a = x ? dx * x : dy * y, t = x ? Math.abs(dy) : Math.abs(dx);
      if (i !== actif.rang && a > 4 && a + t * 2.5 < note - 1) {
        note = a + t * 2.5;
        g = i;
      }
    });
    if (g < 0) g = (actif.rang + (x + y > 0 ? 1 : n - 1)) % n;
    viser(g);
  }
  /**
   * Demande une carte au joueur. Une seule touche : appuyer lève la carte, glisser change, relâcher la joue ; relâcher ailleurs annule.
   * @return {Promise<number>}
   */
  T.demanderCarte = function (permises, montrer, rang) {
    return new Promise(function (ok) {
      main = { permises: permises, ok: ok, rang: -1, montrer: montrer };
      T.mainAffichee.forEach(function (c) { els[c].classList.toggle('non', montrer && !(permises >>> c & 1)); });
      viserCarte(T.mainAffichee.indexOf(rang) >= 0 ? T.mainAffichee.indexOf(rang) : T.mainAffichee.findIndex(function (c) { return permises >>> c & 1; }));
    });
  };
  T.annulerCarte = function () { main = null; };
  function viserCarte(i) {
    if (!main) return;
    main.rang = i;
    T.mainAffichee.forEach(function (c, k) {
      var p = placeMain(k, T.mainAffichee.length, k === i);
      els[c].classList.toggle('vise', k === i);
      poser(els[c], p[0], p[1], 1, p[2], 10 + k);
    });
  }
  T.conseiller = function (c) {
    els.forEach(function (e, i) { e.classList.toggle('conseil', i === c); });
    if (c !== null && main && T.mainAffichee.indexOf(c) >= 0) viserCarte(T.mainAffichee.indexOf(c));
  };
  function valider(c) {
    if (!main) return;
    if (!(main.permises >>> c & 1)) {
      S.effet('non');
      if (T.refuser) T.refuser(c);
      return;
    }
    var ok = main.ok;
    main = null;
    T.mainAffichee.forEach(function (x) { els[x].classList.remove('non', 'vise', 'conseil'); });
    ok(c);
  }
  function carteSous(e) {
    var n = T.mainAffichee.length, x = e.clientX, i, d, mieux;
    if (e.clientY < G.my - G.ch * 0.72 || x < placeMain(0, n)[0] - G.cw * 0.6 || x > placeMain(n - 1, n)[0] + G.cw * 0.6) return -1;
    // Une carte cachée en partie par sa voisine : c'est la partie visible qui compte
    for (i = n - 1; i > 0; i--) if (x >= placeMain(i, n)[0] - G.cw / 2) break;
    if (!main || e.pointerType === 'mouse' || main.permises >>> T.mainAffichee[i] & 1) return i;
    // Le doigt au bord d'une carte interdite, tout près d'une carte permise : c'est elle qu'il voulait
    d = Math.max(10, G.cw * 0.14);
    mieux = i && x - (placeMain(i, n)[0] - G.cw / 2) < d ? i - 1 : i < n - 1 && placeMain(i + 1, n)[0] - G.cw / 2 - x < d ? i + 1 : i;
    return main.permises >>> T.mainAffichee[mieux] & 1 ? mieux : i;
  }
  var tenue = false;
  T.brancher = function () {
    cafe.addEventListener('pointerdown', function (e) {
      if (!main || e.target.closest('button,.voile,#revue')) return;
      var i = carteSous(e);
      if (i < 0) return;
      tenue = true;
      if (i !== main.rang) S.effet('choix');
      viserCarte(i);
    });
    window.addEventListener('pointermove', function (e) {
      if (!main || !tenue && e.pointerType !== 'mouse' || e.target.closest && e.target.closest('button,.voile,#revue')) return;
      var i = carteSous(e);
      if (i >= 0 && i !== main.rang && (tenue || e.movementX || e.movementY)) viserCarte(i);
    });
    window.addEventListener('pointerup', function (e) {
      if (!tenue) return;
      tenue = false;
      if (!main) return;
      var i = carteSous(e);
      // Relâcher sur la carte, ou la lancer vers le tapis, la joue
      if (i >= 0 || e.clientY < G.my - G.ch * 0.72 && e.clientY > G.H * 0.2) valider(T.mainAffichee[main.rang]);
    });
    window.addEventListener('pointercancel', function () { tenue = false; });
    var touches = { ArrowLeft: 'gauche', ArrowRight: 'droite', ArrowUp: 'haut', ArrowDown: 'bas', Enter: 'a', ' ': 'a', Escape: 'b', Backspace: 'b', p: 'start', P: 'start', b: 'b', B: 'b', c: 'y', C: 'y', s: 'x', S: 'x', d: 'l', D: 'l' };
    window.addEventListener('keydown', function (e) {
      var t = touches[e.key];
      if (!t || e.repeat && (t === 'a' || t === 'b' || t === 'start')) return;
      e.preventDefault();
      ordre(t);
    });
  };
  function ordre(t) {
    if (t === 'start') {
      if (T.surPause) T.surPause();
      return;
    }
    if (t === 'l') {
      if (T.surPli) T.surPli();
      return;
    }
    if (t === 'x') {
      if (T.surSignaler) T.surSignaler();
      return;
    }
    if (actif) {
      if (actif.autres[t]) actif.autres[t]();
      else if (t === 'a') { if (actif.boutons.length) actif.boutons[actif.rang].click(); } else if (t === 'b') { if (actif.retour) actif.retour(); } else if (t !== 'y') deplacer(t === 'gauche' ? -1 : t === 'droite' ? 1 : 0, t === 'haut' ? -1 : t === 'bas' ? 1 : 0);
      return;
    }
    if (t === 'y') {
      if (T.surConseil) T.surConseil();
      return;
    }
    if (t === 'b') {
      if (T.surAnnonce) T.surAnnonce();
      return;
    }
    if (!main) return;
    if (t === 'a' || t === 'haut') valider(T.mainAffichee[main.rang]);
    else if (t === 'gauche' || t === 'droite') {
      // Saute les cartes interdites
      var n = T.mainAffichee.length, i = main.rang, k;
      for (k = 0; k < n; k++) {
        i = (i + (t === 'droite' ? 1 : n - 1)) % n;
        if (main.permises >>> T.mainAffichee[i] & 1) break;
      }
      S.effet('choix');
      viserCarte(i);
    }
  }
  var avant = {}, repete = {}, dernier = 0;
  function lireManette(t) {
    var l = navigator.getGamepads ? navigator.getGamepads() : [], m = [].filter.call(l, Boolean)[0], e = {};
    if (!m) {
      avant = {};
      return;
    }
    function b(i) { return !!m.buttons[i] && (m.buttons[i].pressed || m.buttons[i].value > 0.5); }
    e = { gauche: b(14) || m.axes[0] < -0.6, droite: b(15) || m.axes[0] > 0.6, haut: b(12) || m.axes[1] < -0.6, bas: b(13) || m.axes[1] > 0.6, a: b(0), b: b(1), y: b(3), x: b(2), l: b(4) || b(5), start: b(9) };
    Object.keys(e).forEach(function (k) {
      if (e[k] && !avant[k]) {
        repete[k] = t + 380;
        S.reveiller();
        ordre(k);
      } else if (e[k] && /gauche|droite|haut|bas/.test(k) && t > repete[k] && (actif || k !== 'haut')) {
        repete[k] = t + 130;
        ordre(k);
      }
    });
    if (avant.a && !e.a && T.surRelache) T.surRelache();
    avant = e;
  }
  T.image = function (t) {
    requestAnimationFrame(T.image);
    var d = Math.min(0.1, Math.max(0, (t - dernier) / 1000)), l;
    dernier = t;
    if (!T.arret) horloge += d;
    lireManette(t);
    S.suivre();
    l = attentes.filter(function (a) { return a.fin <= horloge; });
    attentes = attentes.filter(function (a) { return a.fin > horloge; });
    l.forEach(function (a) { a.ok(); });
    Object.keys(minuteurs).forEach(function (k) {
      if (minuteurs[k].fin > horloge) return;
      var f = minuteurs[k].f;
      delete minuteurs[k];
      f();
    });
  };
})();
