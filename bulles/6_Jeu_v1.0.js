/**
 * 6_Jeu - v1.0 - 01/01/2027
 * Le jeu : la promenade, la partie, le mode sans fin, les sauvegardes, le robot.
 * Sauvegarde : { version: 2, emplacements: { "lenny": { modifie, nom, partie, niveau: le plus loin, etoiles: { n: 1 à 3 }, perles, finis, chute, record, echecs, vus, encours: { n ou infini: partie }, reglages } } }
 */
(function () {
  var J = window.Bulles, R = J.Regles, S = J.Son, D = J.Dessin, E = J.Ecran, M = window.MesJeux, CLE = 'bulles:sauvegardes', app = document.getElementById('app');
  J.VERSION = '1.0';
  J.versions['6_Jeu'] = '1.0';
  var joueur = null, fiche = null, pa = null, ecran = '', menu = null, fermerJeu = null, robot = null, Z = null, rapide = 1;
  var donnees = lire(CLE);
  if (!donnees || !donnees.emplacements) donnees = { version: 2, emplacements: {} };
  var REGLAGES = { difficulte: 0, sons: true, musique: true }, PLEINE = 30, VITESSE = 25;

  // Sauvegarde
  function lire(cle) {
    try {
      var m = JSON.parse(localStorage.getItem(cle));
      return m && typeof m === 'object' ? m : null;
    } catch (e) { return null; }
  }
  function sauver() {
    if (!fiche || robot) return;
    fiche.modifie = new Date().toISOString();
    try { localStorage.setItem(CLE, JSON.stringify(donnees)); } catch (e) { J.sansGarde = true; }
  }
  function neuve(nom) { return { modifie: '', nom: nom, partie: 'Partie 1', niveau: 1, etoiles: {}, perles: 0, finis: 0, chute: 0, record: 0, echecs: {}, vus: {}, encours: {}, reglages: {} }; }
  function entrer(id, nom) {
    M.retenirJoueur(id, nom);
    joueur = { id: id, nom: nom };
    fiche = donnees.emplacements[id] = Object.assign(neuve(nom), donnees.emplacements[id]);
    fiche.reglages = Object.assign({}, REGLAGES, fiche.reglages);
    regler();
  }
  function regler() { S.regler(fiche.reglages.sons, fiche.reglages.musique); }
  function s(n, mot) { return n + ' ' + mot + (n > 1 ? 's' : ''); }
  function vider() {
    if (fermerJeu) fermerJeu();
    if (menu) menu();
    fermerJeu = menu = null;
    E.surTemps = null;
    S.scene(false);
    window.onresize = null;
    app.innerHTML = '';
  }

  // Arrivée
  function quiJoue() {
    var d = M.dernierJoueur(), l = M.JOUEURS.slice();
    if (d.invite) l.push({ id: M.idJoueur(d.invite), nom: d.invite });
    Object.keys(donnees.emplacements).forEach(function (k) { if (/^invite-/.test(k) && !l.some(function (j) { return j.id === k; })) l.push({ id: k, nom: donnees.emplacements[k].nom }); });
    l.sort(function (a, b) { return (b.id === d.id) - (a.id === d.id); });
    M.demander({ titre: 'Qui joue ?', choix: l.map(function (j) {
      var f = donnees.emplacements[j.id];
      return { nom: j.nom, detail: f && f.modifie ? 'Niveau ' + f.niveau : 'Première fois' };
    }).concat({ nom: 'Quelqu\'un d\'autre', detail: 'Écris ton prénom' }), colonnes: 2, choisi: 0 }).then(function (i) {
      if (i < 0) return joueur ? carte() : quiJoue();
      if (l[i]) return arriver(l[i].id, l[i].nom);
      M.nommer({}).then(function (nom) {
        if (nom === null) return quiJoue();
        arriver(M.idJoueur(nom), nom);
      });
    });
  }
  function arriver(id, nom) {
    entrer(id, nom);
    if (fiche.modifie) return carte();
    difficulte().then(function (i) {
      if (i < 0) return quiJoue();
      sauver();
      carte();
    });
  }
  function difficulte() {
    return E.panneau({ titre: 'Comment veux-tu jouer ?', choisi: fiche.reglages.difficulte, boutons: R.DIFFICULTES.map(function (d, i) { return { nom: d.nom, detail: d.detail, fort: i === fiche.reglages.difficulte }; }) }).then(function (i) {
      if (i >= 0) fiche.reglages.difficulte = i;
      return i;
    });
  }

  // La promenade : dix niveaux par plage
  function but(v) { return v.but === 'ciel' ? 'Fais tout tomber' : 'Libère ' + s(v.perles, 'perle'); }
  function etoiles(n) { return '<i class="etoiles" aria-label="' + n + ' sur 3">' + [1, 2, 3].map(function (i) { return '<svg viewBox="0 0 24 24" class="' + (i <= n ? 'oui' : '') + '"><path d="M12 2.500l2.900 6.300 6.800.7-5.100 4.600 1.500 6.800L12 17.400l-6.100 3.500 1.500-6.800L2.300 9.500l6.800-.7z"/></svg>'; }).join('') + '</i>'; }
  function carte(page, vise) {
    vider();
    ecran = 'carte';
    pa = null;
    var la = Math.floor((fiche.niveau - 1) / 10), choisi = vise || fiche.niveau, a, plage, zone;
    page = page === undefined ? Math.floor((choisi - 1) / 10) : Math.max(0, page);
    if (Math.floor((choisi - 1) / 10) !== page) choisi = page < la ? page * 10 + 1 : page === la ? fiche.niveau : 0;
    plage = D.plage(page);
    a = E.creer('main', { id: 'carte', html: '<header><h1>Bulles de Nacre</h1><button type="button" class="nom" data-x="joueur">' + E.icone('joueur') + '<span>' + E.echapper(joueur.nom) + '</span></button></header>'
      + '<section id="promenade"><svg id="paysage" aria-hidden="true"></svg><div id="enseigne"><button type="button" class="rond" data-x="avant" aria-label="Plage d\'avant"' + (page ? '' : ' disabled') + '>' + E.icone('avant') + '</button><b>Plage ' + (page + 1) + '<small>' + E.lier(plage.nom) + '</small></b><button type="button" class="rond" data-x="apres" aria-label="Plage d\'après"' + (page < la + 1 ? '' : ' disabled') + '>' + E.icone('apres') + '</button></div></section>'
      + '<section id="fiche"></section>' }, app);
    zone = a.querySelector('#promenade');
    for (var i = 1; i <= 10; i++) {
      var n = page * 10 + i, e = fiche.etoiles[n] || 0;
      E.creer('button', { type: 'button', className: 'etape' + (n > fiche.niveau ? ' loin' : e ? ' fait' : '') + (i === 10 ? ' grand' : ''), disabled: n > fiche.niveau, html: '<b>' + n + '</b>' + (e ? etoiles(e) : '') }, zone).dataset.n = n;
    }
    function montrer() {
      var f = a.querySelector('#fiche'), v, g, garde, nu = E.haut() && E.haut().vise && E.haut().vise.dataset.x;
      [].forEach.call(zone.querySelectorAll('.etape'), function (b) { b.classList.toggle('choisie', +b.dataset.n === choisi); });
      if (choisi) {
        v = R.niveau(choisi);
        garde = fiche.encours[choisi];
        g = '<div class="ligne"><h2>Niveau ' + choisi + '</h2><p>' + E.lier(but(v)) + '</p></div><button type="button" class="bt fort" data-x="jouer">' + (garde ? 'Reprendre' : fiche.etoiles[choisi] ? 'Rejouer' : 'Jouer') + '</button>';
      } else g = '<div class="ligne"><h2>Bientôt</h2><p>Finis la plage ' + (la + 1) + ' d\'abord</p></div><button type="button" class="bt fort" data-x="la">Mon niveau</button>';
      f.innerHTML = g + '<nav><button type="button" class="bt petit" data-x="infini">' + E.icone('infini') + '<span>Sans fin' + (fiche.encours.infini ? '<small>En cours</small>' : fiche.record ? '<small>' + fiche.record + '</small>' : '') + '</span></button><button type="button" class="bt petit" data-x="tresors">' + E.icone('resultats') + '<span>Trésors</span></button><button type="button" class="bt petit" data-x="plus">' + E.icone('plus') + '<span>Plus</span></button></nav>';
      if (menu) E.viser(f.querySelector('[data-x=' + (nu === 'infini' ? nu : choisi ? 'jouer' : 'la') + ']'));
    }
    function placer() {
      var l = zone.clientWidth, h = zone.clientHeight, haut = zone.querySelector('#enseigne').offsetHeight + 8, col = l / (h - haut) > 2 ? 5 : l / (h - haut) > 1.25 ? 4 : 3, rangs = Math.ceil(10 / col), p = [], t = Math.min(76, l / col * 0.72, (h - haut) / rangs * 0.66);
      for (var i = 0; i < 10; i++) {
        var r = Math.floor(i / col), c = i % col;
        if (r % 2) c = col - 1 - c;
        p.push([l * (c + 0.5) / col, haut + (h - haut) * (1 - (r + 0.5) / rangs) + (c % 2 ? -1 : 1) * (h - haut) / rangs * 0.07]);
      }
      [].forEach.call(zone.querySelectorAll('.etape'), function (b, i) {
        b.style.cssText = 'left:' + p[i][0] + 'px;top:' + p[i][1] + 'px;--d:' + t + 'px';
      });
      paysage(zone.querySelector('#paysage'), l, h, p, plage, page, (h - haut) / rangs);
      // Une carte postale de la plage, là où il reste de la place
      var cp = zone.querySelector('.postale'), libre = (rangs * col - 10) * l / col - t * 0.55, hp = (h - haut) / rangs - 14, lp = Math.min(libre - 10, hp * 1.75);
      if (cp) cp.remove();
      if (rangs * col > 10 && lp > 90 && hp > 54) {
        cp = E.creer('canvas', { className: 'postale', width: lp * 2, height: Math.min(hp, lp * 0.66) * 2 }, zone);
        cp.style.cssText = 'width:' + lp + 'px;height:' + Math.min(hp, lp * 0.66) + 'px;top:' + (haut + 10) + 'px;' + (rangs % 2 ? 'right' : 'left') + ':10px';
        cp.getContext('2d').scale(2, 2);
        D.decor(cp, lp, Math.min(hp, lp * 0.66), plage);
      }
    }
    a.addEventListener('click', function (e) {
      var b = e.target.closest('button'), x;
      if (!b) return;
      S.effet('oui');
      if (b.dataset.n) {
        // Un deuxième appui sur la même étape lance le niveau
        if (+b.dataset.n === choisi) return jouer(choisi);
        choisi = +b.dataset.n;
        return montrer();
      }
      x = b.dataset.x;
      if (x === 'joueur') quiJoue();
      else if (x === 'avant') carte(page - 1);
      else if (x === 'apres') carte(page + 1);
      else if (x === 'la') carte();
      else if (x === 'jouer') jouer(choisi);
      else if (x === 'infini') jouer('infini');
      else if (x === 'tresors') tresors();
      else plus();
    });
    montrer();
    placer();
    window.onresize = placer;
    menu = E.activer(a, { choisi: a.querySelector('#fiche .fort'), retour: quitter });
    // Les niveaux voisins d'avance, au calme
    setTimeout(function () { if (ecran === 'carte') R.niveau(fiche.niveau + 1); }, 900);
  }
  function courbe(p) {
    var d = 'M' + p[0], i, a, b, c, e;
    for (i = 0; i < p.length - 1; i++) {
      a = p[i - 1] || p[i];
      b = p[i];
      c = p[i + 1];
      e = p[i + 2] || c;
      // Entre deux rangées, le chemin tourne au large
      var large = Math.abs(c[0] - b[0]) < 8 ? (b[0] > p[4][0] ? 1 : -1) * 46 : 0;
      d += 'C' + [b[0] + (c[0] - a[0]) / 6 + large, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6 + large, c[1] - (e[1] - b[1]) / 6, c[0], c[1]].map(Math.round);
    }
    return d;
  }
  function paysage(svg, l, h, p, plage, page, rang) {
    var c = courbe(p), y = R.hasard(page * 31 + 5), o = '', i, nuit = plage.ciel === 'nuit', sable = nuit ? '#c9b893' : '#f6dfae', herbe = nuit ? '#5f8f78' : '#9ccb9a', mer = nuit ? '#1f5068' : plage.ciel === 'soir' ? '#4a8fa6' : '#5fb3c2';
    svg.setAttribute('viewBox', '0 0 ' + l + ' ' + h);
    o = '<rect width="' + l + '" height="' + h + '" fill="' + mer + '"/>';
    for (i = 0; i < 12; i++) o += '<path d="M' + Math.round(y() * l) + ' ' + Math.round(y() * h) + 'q12-7 24 0t24 0" stroke="#fff" opacity=".28" stroke-width="4" fill="none" stroke-linecap="round"/>';
    o += '<path d="' + c + '" stroke="' + sable + '" stroke-width="' + Math.min(124, rang * 0.8) + '" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="' + c + '" stroke="' + herbe + '" stroke-width="' + Math.min(88, rang * 0.58) + '" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
    o += '<path d="' + c + '" stroke="#fff" stroke-width="9" stroke-dasharray="1 17" fill="none" stroke-linecap="round"/>';
    svg.innerHTML = o;
  }
  function quitter() { E.panneau({ titre: 'On arrête ?', haut: '<p>Ta promenade est gardée.</p>', boutons: [{ nom: 'Rester', fort: true }, { nom: 'Mes jeux', detail: 'Changer de jeu' }] }).then(function (i) { if (i === 1) { sauver(); window.close(); } }); }
  function plus() {
    E.panneau({ titre: 'Plus', colonnes: 2, boutons: [{ nom: 'Comment jouer' }, { nom: 'Options' }, { nom: 'Changer de joueur' }, { nom: 'Quitter', detail: 'Retour à Mes jeux' }] }).then(function (i) {
      if (i === 0) comment().then(plus);
      else if (i === 1) options().then(plus);
      else if (i === 2) quiJoue();
      else if (i === 3) quitter();
    });
  }
  function tresors() {
    var n = Math.floor((fiche.niveau - 1) / 10), total = Object.keys(fiche.etoiles).reduce(function (t, k) { return t + fiche.etoiles[k]; }, 0);
    E.panneau({ id: 'tresors', titre: 'Tes trésors', haut: '<p>' + (n ? s(n, 'trésor') + ' sur la plage' : 'Un trésor t\'attend au bout de chaque plage') + '</p><div class="vitrine">' + D.TRESORS.map(function (t, i) {
      var k = Math.floor((n - i + 9) / 10);
      return '<div class="' + (k > 0 ? 'eu' : '') + '">' + D.tresor(i, 64) + '<span>' + (k > 0 ? E.lier(t[0]) + (k > 1 ? ' x' + k : '') : 'Plage ' + (i + 1)) + '</span></div>';
    }).join('') + '</div><div class="tuiles quatre"><div><b>' + total + '</b>' + (total > 1 ? 'étoiles' : 'étoile') + '</div><div><b>' + fiche.perles + '</b>' + (fiche.perles > 1 ? 'perles' : 'perle') + '</div><div><b>' + fiche.chute + '</b>plus belle chute</div><div><b>' + fiche.record + '</b>record sans fin</div></div>', boutons: [{ nom: 'Fermer', fort: true }] });
  }

  // La partie
  var angle = 0, trajet = null, vol = null, restes = [], chutes = [], eclats = [], textes = [], perlesVol = [], taches = [], temps = 0, cam = 0, glisse = 0, coup = 0, humeur = 'calme', finHumeur = 0, secousse = 0, attente = 0, conseil = null, sautille = {}, vise = false, decor = null, mesureImages = [0, 0], tourne = 0, montre = -1;
  function bientot(t, f) { taches.push([temps + t, f]); }
  function aide() {
    var d = R.DIFFICULTES[fiche.reglages.difficulte];
    return !fiche.reglages.difficulte && pa.v && pa.tirs > pa.v.bulles * 1.5 ? 0.95 : d.aide;
  }
  function couleur(sauf) { return { c: R.couleur(pa.p, Math.random, aide(), sauf) }; }
  function reserve(n, v) {
    var d = fiche.reglages.difficulte;
    return d ? R.reserve(v, d) + (d === 1 ? Math.min(12, (fiche.echecs[n] || 0) * 3) : 0) : null;
  }
  function jouer(n, depuisZero) {
    var g = fiche.encours[n], v = n === 'infini' ? null : R.niveau(n);
    if (g && !depuisZero) {
      pa = Object.assign({}, g, { v: v, p: { l: g.l.map(function (r) { return r.slice(); }), d: g.d } });
      delete pa.l;
      delete pa.d;
    } else {
      pa = { n: n, v: v, p: v ? R.copier(v.tableau) : { l: [], d: 0 }, couleurs: v ? v.couleurs : 4, tirs: 0, jauge: 0, score: 0, rates: 0, cadence: R.cadence(fiche.reglages.difficulte, 0), serie: 0, cadeau: 0, perles: 0, chute: 0, reste: v ? reserve(n, v) : null };
      if (!v) R.descendre(pa.p, 6, 4, Math.random, 0);
      pa.main = couleur();
      pa.suite = couleur(pa.main.c);
    }
    pa.etat = 'vise';
    ouvrir();
    nouveaute();
  }
  function garder() {
    if (!pa || robot) return;
    if (pa.etat === 'fini') delete fiche.encours[pa.n];
    else if (pa.tirs) {
      var g = {}, l;
      ['n', 'couleurs', 'tirs', 'jauge', 'score', 'rates', 'cadence', 'serie', 'cadeau', 'perles', 'chute', 'reste', 'main', 'suite', 'garde'].forEach(function (k) { if (pa[k] !== undefined) g[k] = pa[k]; });
      g.l = pa.p.l;
      g.d = pa.p.d;
      g.date = Date.now();
      fiche.encours[pa.n] = g;
      l = Object.keys(fiche.encours).filter(function (k) { return k !== 'infini'; }).sort(function (a, b) { return fiche.encours[b].date - fiche.encours[a].date; });
      l.slice(6).forEach(function (k) { delete fiche.encours[k]; });
    }
    sauver();
  }
  function ouvrir() {
    vider();
    ecran = 'jeu';
    angle = 0;
    vol = trajet = conseil = null;
    restes = [];
    chutes = [];
    eclats = [];
    textes = [];
    perlesVol = [];
    taches = [];
    sautille = {};
    glisse = coup = secousse = attente = 0;
    humeur = 'calme';
    montre = -1;
    var a = E.creer('main', { id: 'jeu', html: '<canvas id="decor"></canvas><canvas id="toile"></canvas><header><button type="button" class="rond" data-x="pause" aria-label="Pause">' + E.icone('pause') + '</button><div id="but"></div><div id="niv"></div></header><div id="gauche"><button type="button" data-x="magique"><i id="jauge"></i><span></span><em>Magique</em><kbd>Y</kbd></button><button type="button" data-x="echanger"><span></span><em>Échanger</em><kbd>X</kbd></button></div><div id="droite"><button type="button" data-x="idee">' + E.icone('idee') + '<em>Une idée</em><kbd>L</kbd></button><div id="compte"></div></div>' }, app);
    a.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (b) ({ pause: pause, magique: magique, echanger: echanger, idee: idee })[b.dataset.x]();
    });
    a.querySelector('[data-x=magique] span').appendChild(D.vignette({ magique: true }, 40));
    viser(a.querySelector('#toile'));
    disposer();
    window.onresize = disposer;
    cam = hauteurCachee();
    fermerJeu = E.activer(a, { choisi: null, ordre: ordreJeu });
    E.viser(null);
    E.surTemps = image;
    S.scene(true);
    afficher();
    if (!robot || robot.journal) M.commencer((pa.v ? 'Niveau ' + pa.n : 'Sans fin') + ' ' + R.DIFFICULTES[fiche.reglages.difficulte].nom, function () { return pa && pa.v ? pa.v.but === 'ciel' ? 'encore ' + R.nombre(pa.p) + ' bulles' : 'encore ' + R.perles(pa.p) + ' perles' : pa ? pa.score + ' points' : ''; });
  }
  /** Tailles selon l'écran : la plus grande bulle possible, et le coquillage le plus bas possible. */
  function disposer() {
    var l = innerWidth, h = innerHeight, debout = h > l * 1.05, dpr = Math.min(Z && Z.lent ? 1 : 2, window.devicePixelRatio || 1), a = document.getElementById('jeu'), u, t, tete, c;
    if (!a || !l || !h) return;
    a.classList.toggle('debout', debout);
    tete = debout ? a.querySelector('header').offsetHeight + 6 : 4;
    if (debout) {
      u = Math.min((l - 6) / 8, (h - tete - 8) / 12.5);
      t = Math.max(10.9, Math.min(13.8, (h - tete - 8) / u - 1.6));
    } else {
      t = h < 480 ? 9.4 : 10.9;
      u = (h - 12) / (t + 1.6);
    }
    Z = { l: l, h: h, dpr: dpr, u: u, t: t, x: l / 2 - 4 * u, y: tete, vues: Math.floor((t - (debout ? 2.6 : 2)) / R.H), lent: Z && Z.lent };
    a.style.setProperty('--u', u + 'px');
    a.style.setProperty('--cote', (l - 8 * u) / 2 + 'px');
    a.style.setProperty('--flanc', l / 2 - 1.85 * u + 'px');
    c = a.querySelector('#decor');
    c.width = l * dpr;
    c.height = h * dpr;
    c.getContext('2d').scale(dpr, dpr);
    decor = D.decor(c, l, h, D.plage(pa.v ? Math.floor((pa.n - 1) / 10) : Math.floor(pa.score / 3000)));
    c = a.querySelector('#toile');
    c.width = l * dpr;
    c.height = h * dpr;
    Z.g = c.getContext('2d');
    cam = hauteurCachee();
    trajet = null;
  }
  function hauteurCachee() { return pa.v ? R.cachees(pa.p, Z.vues) * R.H : 0; }
  function depart() { return hauteurCachee() + Z.t; }
  function X(x) { return Z.x + x * Z.u; }
  function Y(y) { return Z.y + (y - cam - glisse) * Z.u; }
  function calculer() {
    if (!trajet || trajet.a !== angle) {
      trajet = R.trajet(pa.p, angle, depart());
      trajet.a = angle;
    }
    return trajet;
  }

  /** Le point du chemin à cette distance : [x, y, nombre de rebonds déjà faits]. */
  function lieu(t, d) {
    for (var i = 1; ; i++) {
      var a = t.points[i - 1], c = t.points[i], n = Math.hypot(c[0] - a[0], c[1] - a[1]), fin = i === t.points.length - 1;
      if (d <= n || fin) {
        d = n ? Math.min(1, d / n) : 0;
        return [a[0] + (c[0] - a[0]) * d, a[1] + (c[1] - a[1]) * d, i - 1];
      }
      d -= n;
    }
  }

  // Viser au doigt ou à la souris : la bulle part quand on lâche
  function viser(c) {
    function ou(e) { return [e.clientX - X(4), e.clientY - (Z.y + Z.t * Z.u)]; }
    function suivre(e) {
      var p = ou(e);
      if (p[1] > -Z.u * 0.35) return false;
      angle = Math.max(-R.ANGLE, Math.min(R.ANGLE, Math.atan2(p[0], -p[1])));
      return true;
    }
    c.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      e.preventDefault();
      vise = true;
      conseil = null;
      suivre(e);
      try { c.setPointerCapture(e.pointerId); } catch (x) { vise = true; }
    });
    c.addEventListener('pointermove', function (e) { if (vise || e.pointerType === 'mouse') suivre(e); });
    c.addEventListener('pointerup', function (e) {
      if (!vise) return;
      vise = false;
      var p = ou(e);
      if (suivre(e)) tirer();
      else if (Math.hypot(p[0], p[1]) < Z.u * 1.7) echanger();
    });
    c.addEventListener('pointercancel', function () { vise = false; });
  }
  function ordreJeu(t) {
    if (t === 'start') pause();
    else if (t === 'a') tirer();
    else if (t === 'x' || t === 'bas') echanger();
    else if (t === 'y') magique();
    else if (t === 'l' || t === 'r') idee();
    return true;
  }
  function tourner(d) {
    var x = E.axe[0], y = E.axe[1], sens = E.tenu.gauche ? -1 : E.tenu.droite ? 1 : 0, v;
    if (y < -0.35 && Math.hypot(x, y) > 0.6) {
      v = Math.max(-R.ANGLE, Math.min(R.ANGLE, Math.atan2(x, -y)));
      angle += (v - angle) * Math.min(1, d * 9);
      tourne = 0;
      return;
    }
    if (!sens) {
      tourne = 0;
      return;
    }
    conseil = null;
    // Un petit appui : un réglage fin ; appui gardé : de plus en plus vite
    tourne = Math.min(1, tourne + d * 1.5);
    angle = Math.max(-R.ANGLE, Math.min(R.ANGLE, angle + sens * d * (0.16 + 1.7 * tourne * tourne)));
  }
  function echanger() {
    if (!pa || pa.etat !== 'vise' || pa.garde) return;
    var m = pa.main;
    pa.main = pa.suite;
    pa.suite = m;
    conseil = null;
    S.effet('choix');
    afficher();
  }
  /** La bulle magique se prépare avec ce qu'on éclate. Un deuxième appui la range. */
  function magique() {
    if (!pa || pa.etat !== 'vise') return;
    if (pa.garde) {
      pa.main = pa.garde;
      delete pa.garde;
      pa.jauge = PLEINE;
    } else if (pa.jauge >= PLEINE) {
      pa.garde = pa.main;
      pa.main = { magique: true };
      pa.jauge = 0;
      S.effet('magique');
    } else {
      S.effet('non');
      dire('Encore ' + (PLEINE - pa.jauge) + ' bulles à éclater');
      return;
    }
    conseil = null;
    afficher();
  }
  function idee() {
    if (!pa || pa.etat !== 'vise') return;
    var c = R.choisir(pa.p, pa.garde ? [pa.main] : [pa.main, pa.suite], pa.couleurs, 2, null, depart());
    if (!c.case) return;
    if (c.echange) echanger();
    conseil = { case: c.case, t: temps };
    angle = c.angle;
    S.effet('idee');
    dire(c.echange ? 'J\'ai échangé. Tire !' : 'Comme ça. Tire !');
  }
  function tirer() {
    if (!pa) return;
    if (pa.etat !== 'vise') {
      // Un appui un peu trop tôt compte quand même
      attente = temps + 0.35;
      return;
    }
    var t = calculer();
    if (!t.case) return S.effet('non');
    conseil = null;
    vol = { t: t, d: 0, k: 0, b: pa.main };
    pa.etat = 'vol';
    coup = 1;
    S.effet('tir');
    M.vibrer(15, 0.15);
  }
  function dire(t, ou, grand) { textes = textes.filter(function (x) { return !x.dit; }).concat({ dit: true, t: E.lier(t), x: Z.l / 2, y: Z.y + Z.t * Z.u * (ou || 1) - (ou ? 0 : Z.u * 1.25), n: temps, d: 1.5, px: Math.max(20, Z.u * (grand ? 1.05 : 0.6)) }); }
  function point(r, k) { return [R.x(pa.p, r, k), R.y(r)]; }
  function eclater(x, y, c, n) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * 6.28, v = (2 + Math.random() * 5) * Z.u;
      eclats.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - Z.u * 1.5, r: Z.u * (0.06 + Math.random() * 0.1), c: c, n: temps, d: 0.35 + Math.random() * 0.3 });
    }
    eclats.push({ x: x, y: y, vx: 0, vy: 0, r: Z.u * 0.42, c: c, n: temps, d: 0.24, anneau: true });
  }
  function teinte(b) { return b.magique ? '#f2b01e' : b.t === 'rocher' ? '#7c8a90' : b.t === 'oursin' ? '#6d4190' : D.COULEURS[b.c][1]; }
  function versLeBut(x, y) { perlesVol.push({ x: x, y: y, n: temps }); }
  /** La bulle touche : on calcule tout, puis on le montre dans l'ordre. */
  function toucher() {
    var p = pa.p, t = vol.t, b = vol.b, o, avant = {}, fin = 0, c = t.case, points, x0 = X(R.x(p, c[0], c[1])), y0 = Y(R.y(c[0]));
    R.voisins(p, c[0], c[1]).forEach(function (v) { if (R.lire(p, v[0], v[1])) sautille[v] = [temps, R.x(p, v[0], v[1]) - R.x(p, c[0], c[1]), v[0] - c[0]]; });
    o = R.poser(p, c, b, pa.couleurs);
    vol = null;
    trajet = null;
    o.eclate.forEach(function (e, i) {
      var q = point(e.r, e.k), quand = e.rang * 0.055;
      if (e.b.c === 9) e.b = b;
      fin = Math.max(fin, quand);
      restes.push({ b: e.b, x: q[0], y: q[1], fin: temps + quand });
      bientot(quand, function () {
        eclater(X(q[0]), Y(q[1]), teinte(e.b), e.b.t === 'oursin' ? 16 : 7);
        S.effet('pop', 0, Math.min(9, e.rang));
        if (e.b.p) versLeBut(X(q[0]), Y(q[1]));
      });
      avant[i] = q;
    });
    o.booms.forEach(function (v) { bientot(0.05, function () { S.effet('boum'); secousse = 0.3; M.vibrer(90, 0.5); }); avant.boum = v; });
    o.glaces.forEach(function (v) { var q = point(v[0], v[1]); S.effet('glace', 0.05); eclater(X(q[0]), Y(q[1]), '#cdeeff', 9); });
    o.brumes.forEach(function (v) { var q = point(v[0], v[1]); eclater(X(q[0]), Y(q[1]), '#ffffff', 6); });
    if (o.brumes.length) S.effet('brume');
    if (o.tombe.length) fin += 0.09;
    o.tombe.forEach(function (e, i) {
      var q = point(e.r, e.k);
      restes.push({ b: e.b, x: q[0], y: q[1], fin: temps + fin });
      bientot(fin, function () {
        chutes.push({ b: e.b, x: X(q[0]), y: Y(q[1]), vx: (Math.random() - 0.5) * Z.u * 3, vy: -Math.random() * Z.u * 2, i: i });
        if (e.b.p) versLeBut(X(q[0]), Y(q[1]));
      });
    });
    o.magique = !!b.magique;
    points = o.eclate.filter(function (e) { return e.b !== b || !b.magique; }).length * 10 + o.tombe.length * 20;
    pa.serie = o.eclate.length ? pa.serie + 1 : 0;
    if (pa.serie > 2) points = Math.round(points * (1 + Math.min(4, pa.serie - 2) * 0.25) / 10) * 10;
    pa.score += points;
    pa.chute = Math.max(pa.chute, o.tombe.length);
    fiche.chute = Math.max(fiche.chute, o.tombe.length);
    if (!b.magique) {
      pa.tirs++;
      if (pa.reste !== null) pa.reste--;
    }
    if (o.eclate.length) {
      if (!b.magique) pa.jauge = Math.min(PLEINE, pa.jauge + o.eclate.length + o.tombe.length);
      bientot(fin, function () { textes.push({ t: '+' + points, x: x0, y: y0, n: temps, d: 0.9, px: Math.max(18, Z.u * 0.58) }); });
      if (o.tombe.length > 6) bientot(fin + 0.15, function () { dire(o.tombe.length > 15 ? 'Quelle vague !' : o.tombe.length > 10 ? 'Magnifique !' : 'Bien joué !', 0.52, true); });
      humeur = 'joie';
      finHumeur = temps + 0.9 + o.tombe.length * 0.05;
      fin += 0.16;
    } else {
      S.effet('pose');
      fin = 0.1;
    }
    // La bulle suivante arrive
    if (b.magique) {
      pa.main = pa.garde;
      delete pa.garde;
    } else {
      pa.main = pa.suite;
      pa.suite = null;
    }
    pa.etat = 'effet';
    bientot(fin, apresTir(o));
    afficher();
  }
  function gagne() { return pa.v && (pa.v.but === 'ciel' ? !pa.p.l.length : !R.perles(pa.p)); }
  function apresTir(o) {
    return function () {
      if (gagne()) return victoire();
      if (!pa.v) {
        if (!suiteSansFin(o)) return;
      }
      var la = {};
      R.chaque(pa.p, function (b) { if (b.t !== 'rocher' && b.t !== 'oursin') la[b.c] = 1; });
      // Jamais une couleur qui n'est plus là
      if (!pa.main.magique && !la[pa.main.c]) pa.main = couleur();
      if (!pa.suite || !la[pa.suite.c]) pa.suite = couleur(pa.main.c);
      pa.etat = 'vise';
      garder();
      afficher();
      if (pa.reste !== null && pa.reste <= 0) return manque();
      if (attente > temps) {
        attente = 0;
        tirer();
      }
    };
  }

  // Sans fin : des rangées arrivent par le haut
  function limite() { return Math.floor((Z.t - 1.55) / R.H); }
  function suiteSansFin(o) {
    var n = 0, avant = Math.floor((pa.score - (pa.gain || 0)) / 3000);
    // rates : tirs depuis la dernière rangée
    if (!o.magique) pa.rates++;
    pa.couleurs = pa.score > 1500 ? 5 : 4;
    if (pa.rates >= pa.cadence) {
      pa.rates = 0;
      pa.cadence = R.cadence(fiche.reglages.difficulte, pa.score);
      n = 1;
    }
    while (pa.p.l.length + n < 5) n++;
    if (n) {
      R.descendre(pa.p, n, pa.couleurs, Math.random, Math.min(0.07, pa.score / 90000));
      glisse = n * R.H;
      sautille = {};
      S.effet('plouf', 0, 4);
    }
    if (pa.score > fiche.record) {
      if (fiche.record && !pa.battu) {
        pa.battu = true;
        dire('Nouveau record !', 0.5, true);
        S.effet('magique');
      }
      if (!robot) fiche.record = pa.score;
    }
    pa.gain = 0;
    if (Math.floor(pa.score / 3000) !== avant) disposer();
    if (pa.p.l.length <= limite()) return true;
    // Tranquille : la marée emporte le bas, on ne perd jamais
    if (!fiche.reglages.difficulte) {
      var l = pa.p.l.splice(pa.p.l.length - 4, 4), r0 = pa.p.l.length;
      l.forEach(function (rang, r) { rang.forEach(function (b, k) { if (b) chutes.push({ b: b, x: X(0.5 + k + (r0 + r + pa.p.d) % 2 / 2), y: Y(R.y(r0 + r)), vx: (Math.random() - 0.5) * Z.u * 3, vy: -Z.u, i: k }); }); });
      dire('La marée t\'aide !', 0.5, true);
      S.effet('brume');
      trajet = null;
      return true;
    }
    pa.etat = 'fini';
    garder();
    humeur = 'aie';
    finHumeur = temps + 9;
    S.effet('dommage');
    if (!robot || robot.journal) M.finir('fini', pa.score + ' points, ' + pa.tirs + ' tirs');
    bientot(0.9, function () {
      if (robot) return robot.suite({ n: 'infini', score: pa.score, tirs: pa.tirs });
      M.avis().then(function () {
        E.panneau({ id: 'fini', titre: pa.battu ? 'Nouveau record !' : 'Les bulles sont en bas', haut: '<div class="tuiles"><div><b>' + pa.score + '</b>points</div><div><b>' + fiche.record + '</b>record</div><div><b>' + pa.chute + '</b>plus belle chute</div></div>', retour: false, colonnes: 2, boutons: [{ nom: 'Rejouer', fort: true, large: true }, { nom: 'La promenade', large: true }] }).then(function (i) {
          if (i === 0) jouer('infini', true);
          else carte();
        });
      });
    });
    return false;
  }

  // Fin d'un niveau
  function victoire() {
    var n = pa.n, e = R.etoiles(pa.v, pa.tirs), deja = fiche.etoiles[n] || 0, ici = pa, tresor = n % 10 === 0 && n >= fiche.niveau, i = 0;
    if (pa.cadeau) e = Math.min(e, 1);
    pa.etat = 'fini';
    // Tout le reste tombe, pour fêter ça
    R.chaque(pa.p, function (b, r, k) {
      var q = point(r, k), j = i++;
      restes.push({ b: b, x: q[0], y: q[1], fin: temps + 0.15 + j * 0.018 });
      bientot(0.15 + j * 0.018, function () { chutes.push({ b: b, x: X(q[0]), y: Y(q[1]), vx: (Math.random() - 0.5) * Z.u * 5, vy: -Math.random() * Z.u * 3, i: j }); });
    });
    pa.p = { l: [], d: 0 };
    if (!robot) {
      fiche.etoiles[n] = Math.max(deja, e);
      fiche.perles += pa.v.perles;
      fiche.finis++;
      fiche.niveau = Math.max(fiche.niveau, n + 1);
      delete fiche.echecs[n];
    }
    garder();
    afficher();
    humeur = 'joie';
    finHumeur = temps + 99;
    S.effet('bravo', 0.25);
    M.vibrer(140, 0.5);
    dire('Bravo !', 0.42, true);
    for (var f = 0; f < 5; f++) bientot(0.3 + f * 0.22, function () { eclater(Z.x + Math.random() * 8 * Z.u, Z.y + (1 + Math.random() * 5) * Z.u, D.COULEURS[Math.floor(Math.random() * 5)][1], 18); });
    if (!robot || robot.journal) M.finir('gagné', s(pa.tirs, 'tir') + ', ' + s(e, 'étoile') + (pa.cadeau ? ', avec cadeau' : ''));
    bientot(1.5, function () {
      if (robot) return robot.suite({ n: n, tirs: ici.tirs, e: e, gagne: true });
      M.avis().then(function () { bilan(ici, n, e, tresor); });
    });
  }
  function bilan(ici, n, e, tresor) {
    var t = tresor ? D.TRESORS[(n / 10 - 1) % 10] : null;
    [0, 1, 2].forEach(function (i) { if (i < e) S.effet('etoile', 0.35 + i * 0.32, i); });
    E.panneau({
      id: 'fini', retour: false, colonnes: 2,
      haut: '<div class="bravo"><div class="trois">' + etoiles(e) + '</div><h2>' + (tresor ? 'Plage finie !' : 'Niveau ' + n + ' fini !') + '</h2><p>' + (t ? 'Nacre t\'offre un trésor' : e === 3 ? 'Magnifique !' : e === 2 ? 'Très bien !' : 'Bien joué !') + '</p>' + (t ? '<div class="offert">' + D.tresor(n / 10 - 1, 92) + '<b>' + E.lier(t[0]) + '</b></div>' : '') + '</div><div class="tuiles"><div><b>' + ici.tirs + '</b>' + (ici.tirs > 1 ? 'tirs' : 'tir') + '</div><div><b>' + ici.score + '</b>points</div><div><b>' + ici.chute + '</b>plus belle chute</div></div>',
      boutons: [{ nom: 'Niveau suivant', detail: but(R.niveau(n + 1)), fort: true, large: true }, { nom: 'Rejouer' }, { nom: 'La promenade' }]
    }).then(function (i) {
      if (i === 0) jouer(n + 1);
      else if (i === 1) jouer(n, true);
      else carte();
    });
  }
  function manque() {
    var n = pa.n, d = fiche.reglages.difficulte, offre = d === 1 && !pa.cadeau, reste = pa.v.but === 'ciel' ? 'Encore ' + s(R.nombre(pa.p), 'bulle') : 'Encore ' + s(R.perles(pa.p), 'perle');
    pa.etat = 'attente';
    humeur = 'aie';
    finHumeur = temps + 1.5;
    S.effet('dommage');
    M.souci('plus de bulles');
    function perdu() {
      pa.etat = 'fini';
      if (!robot) fiche.echecs[n] = (fiche.echecs[n] || 0) + 1;
      if (!robot || robot.journal) M.finir('perdu', reste.toLowerCase());
      garder();
    }
    if (robot) {
      perdu();
      return robot.suite({ n: n, tirs: pa.tirs, gagne: false });
    }
    E.panneau({ id: 'manque', titre: 'Plus de bulles !', haut: '<p>' + reste + '.</p>', retour: false, colonnes: 2, boutons: (offre ? [{ nom: 'Cinq bulles de plus', detail: 'C\'est cadeau', fort: true, large: true }] : []).concat([{ nom: 'Recommencer', detail: d === 1 ? 'Avec 3 bulles de plus' : '', fort: !offre, large: !offre }, { nom: 'La promenade', large: !offre }]) }).then(function (i) {
      if (offre && i === 0) {
        pa.cadeau = 1;
        pa.reste = 5;
        pa.etat = 'vise';
        garder();
        return afficher();
      }
      perdu();
      if (i === (offre ? 1 : 0)) jouer(n, true);
      else carte();
    });
  }
  function pause() {
    if (!pa || pa.etat === 'fini' || pa.etat === 'attente' || E.haut().e.id !== 'jeu') return;
    if (pa.etat === 'vise') garder();
    E.panneau({ id: 'pause', titre: 'Pause', haut: '<p>' + (pa.v ? 'Niveau ' + pa.n + ', ' + E.lier(but(pa.v)).toLowerCase() : 'Sans fin, ' + pa.score + ' points') + '</p>', colonnes: 2, boutons: [{ nom: 'Reprendre', fort: true, large: true }, { nom: 'Recommencer', detail: pa.v ? 'Ce niveau' : 'À zéro' }, { nom: 'Options' }, { nom: 'Comment jouer' }, { nom: 'La promenade', detail: 'Ta partie est gardée' }, { nom: 'Changer de joueur' }, { nom: 'Quitter', detail: 'Mes jeux' }] }).then(function (i) {
      if (i <= 0) return;
      if (i === 1) E.panneau({ titre: 'On recommence ?', colonnes: 2, boutons: [{ nom: 'Non', fort: true }, { nom: 'Oui' }] }).then(function (o) {
        if (o !== 1) return pause();
        M.finir('arrêté');
        jouer(pa.n, true);
      });
      else if (i === 2) options().then(pause);
      else if (i === 3) comment().then(pause);
      else {
        M.finir('arrêté');
        if (i === 4) carte(undefined, pa.v ? pa.n : 0);
        else if (i === 5) quiJoue();
        else window.close();
      }
    });
  }

  // Ce qui est écrit autour du tableau
  function afficher() {
    var a = document.getElementById('jeu'), b, m, c, n;
    if (!a || !pa) return;
    n = pa.v ? pa.v.but === 'ciel' ? R.nombre(pa.p) : pa.v.perles - R.perles(pa.p) : pa.score;
    if (n !== montre) {
      montre = n;
      b = a.querySelector('#but');
      b.innerHTML = pa.v ? pa.v.but === 'ciel' ? '<span>' + (n ? 'Encore ' + s(n, 'bulle') : 'Tout est tombé !') + '</span>' : '<i class="perle"></i><span>' + n + ' sur ' + pa.v.perles + '</span>' : '<span>' + n + (n > 1 ? ' points' : ' point') + '</span>';
    }
    a.querySelector('#niv').textContent = pa.v ? 'Niveau ' + pa.n : 'Sans fin';
    m = a.querySelector('[data-x=magique]');
    m.classList.toggle('prete', pa.jauge >= PLEINE || !!pa.garde);
    m.querySelector('#jauge').style.height = (pa.garde ? 100 : pa.jauge / PLEINE * 100) + '%';
    m.querySelector('em').textContent = pa.garde ? 'Ranger' : 'Magique';
    b = a.querySelector('[data-x=echanger]');
    b.classList.toggle('eteint', !!pa.garde);
    if (pa.suite) b.querySelector('span').replaceChildren(D.vignette(pa.suite, 40));
    c = a.querySelector('#compte');
    c.classList.toggle('peu', pa.v ? pa.reste !== null && pa.reste < 4 : pa.cadence - pa.rates < 2);
    if (!pa.v) c.innerHTML = '<b>' + Math.max(1, pa.cadence - pa.rates) + '</b><em>' + (pa.cadence - pa.rates > 1 ? 'tirs avant' : 'tir avant') + ' la rangée</em>';
    else c.innerHTML = pa.reste === null ? '<b>' + pa.tirs + '</b><em>' + (pa.tirs > 1 ? 'tirs' : 'tir') + '</em>' : '<b>' + Math.max(0, pa.reste) + '</b><em>' + (pa.reste > 1 ? 'bulles' : 'bulle') + '</em>';
  }

  // Chaque image
  function image(d) {
    if (!Z || !pa || ecran !== 'jeu') return;
    S.avancer();
    if (M.fige() || E.haut().e.id !== 'jeu' && pa.etat !== 'attente') return dessiner();
    mesurer(d);
    d *= rapide;
    temps += d;
    if (pa.etat === 'vise' && !robot) tourner(d / rapide);
    coup = Math.max(0, coup - d * 5);
    secousse = Math.max(0, secousse - d);
    glisse *= Math.pow(0.0015, d);
    if (glisse < 0.004) glisse = 0;
    var c = hauteurCachee();
    cam += (c - cam) * Math.min(1, d * 7);
    if (Math.abs(c - cam) < 0.004) cam = c;
    if (vol) {
      vol.d += VITESSE * d;
      if (vol.d >= vol.t.longueur) toucher();
    }
    // Les tâches prévues, dans l'ordre
    for (var g = 0, l; g < 40; g++) {
      l = taches.filter(function (t) { return t[0] <= temps; }).sort(function (a, b) { return a[0] - b[0]; })[0];
      if (!l) break;
      taches.splice(taches.indexOf(l), 1);
      l[1]();
      if (ecran !== 'jeu' || !pa) return;
    }
    if (humeur !== 'calme' && temps > finHumeur) humeur = 'calme';
    restes = restes.filter(function (r) { return r.fin > temps; });
    chutes = chutes.filter(function (f) {
      f.vy += Z.u * 34 * d;
      f.x += f.vx * d;
      f.y += f.vy * d;
      if (f.y < Z.h * 0.84 + f.i % 7 * Z.u * 0.12) return true;
      eclater(f.x, f.y, f.b.b ? '#cfdfe4' : teinte(f.b), 3);
      if (f.i < 14) S.effet('plouf', 0, f.i);
      return false;
    });
    eclats = eclats.filter(function (e) {
      e.vy += Z.u * 12 * d * (e.anneau ? 0 : 1);
      e.x += e.vx * d;
      e.y += e.vy * d;
      return temps < e.n + e.d;
    });
    textes = textes.filter(function (t) { return temps < t.n + t.d; });
    perlesVol = perlesVol.filter(function (q) {
      if (temps < q.n + 0.75) return true;
      S.effet('perle');
      return false;
    });
    dessiner();
  }
  /** Appareil trop lent : une image moins fine, une seule fois. */
  function mesurer(d) {
    if (Z.lent || Z.dpr === 1 || robot) return;
    mesureImages[0] += d;
    if (++mesureImages[1] < 120) return;
    if (mesureImages[0] / mesureImages[1] > 0.027) {
      Z.lent = true;
      disposer();
    }
    mesureImages = [0, 0];
  }
  function dessiner() {
    var g = Z.g, u = Z.u, p = pa.p, t, i, x, y, b, ty = Z.y + Z.t * u, e, q;
    g.setTransform(Z.dpr, 0, 0, Z.dpr, 0, 0);
    g.clearRect(0, 0, Z.l, Z.h);
    D.vivant(g, Z.l, Z.h, temps, decor);
    if (secousse) g.translate(Math.sin(temps * 70) * secousse * u * 0.35, Math.cos(temps * 61) * secousse * u * 0.35);
    if (innerWidth > innerHeight) {
      // Couché : des bords doux montrent où la bulle rebondit
      g.fillStyle = 'rgba(255,255,255,.28)';
      g.fillRect(X(0) - 5, 0, 5, Z.h);
      g.fillRect(X(8), 0, 5, Z.h);
    }
    if (!pa.v && p.l.length > limite() - 3) {
      y = Z.y + (limite() * R.H + 0.55) * u;
      g.setLineDash([u * 0.24, u * 0.2]);
      g.strokeStyle = '#c8432c';
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(X(0) + 4, y);
      g.lineTo(X(8) - 4, y);
      g.stroke();
      g.setLineDash([]);
    }
    // Les rangées d'au-dessus se glissent sous le bandeau
    g.save();
    g.beginPath();
    g.rect(0, Z.y > 5 ? Z.y - 3 : 0, Z.l, Z.h);
    g.clip();
    var px = u * 1.005, dy;
    for (var r = 0; r < p.l.length; r++) {
      y = Y(R.y(r));
      if (y < -u) continue;
      for (var k = 0; k < 8; k++) {
        b = p.l[r][k];
        if (!b) continue;
        x = X(R.x(p, r, k));
        dy = y;
        e = sautille[r + ',' + k];
        if (e) {
          i = (temps - e[0]) / 0.26;
          if (i >= 1) delete sautille[r + ',' + k];
          else {
            q = Math.sin(i * Math.PI) * u * 0.09;
            x += e[1] * q;
            dy += e[2] * q;
          }
        }
        D.poserImage(g, b, x, dy, px, pa.couleurs);
      }
    }
    restes.forEach(function (z) { D.poserImage(g, z.b, X(z.x), Y(z.y), px, pa.couleurs); });
    g.restore();
    // La visée : des points jusqu'à la case d'arrivée
    if (pa.etat === 'vise' && E.haut().e.id === 'jeu') {
      t = calculer();
      var corse = fiche.reglages.difficulte === 2, loin = Math.min(corse ? 6 : Infinity, t.longueur - 0.5);
      g.fillStyle = '#fff';
      g.strokeStyle = '#0f4450';
      g.lineWidth = Math.max(1.5, u * 0.045);
      for (i = 1 + temps * 1.1 % 0.62; i < loin; i += 0.62) {
        q = lieu(t, i);
        g.beginPath();
        g.arc(X(q[0]), Y(q[1]), u * 0.1, 0, 6.3);
        g.fill();
        g.stroke();
      }
      if (t.case && !corse) {
        x = X(R.x(p, t.case[0], t.case[1]));
        y = Y(R.y(t.case[0]));
        g.globalAlpha = 0.5;
        D.poserImage(g, pa.main, x, y, px, pa.couleurs, 0.96);
        g.globalAlpha = 1;
        g.beginPath();
        g.arc(x, y, u * 0.47, 0, 6.3);
        g.setLineDash([u * 0.15, u * 0.12]);
        g.lineDashOffset = -temps * u * 0.4;
        g.strokeStyle = conseil ? '#f2b01e' : '#0f4450';
        g.lineWidth = conseil ? u * 0.12 : u * 0.065;
        g.stroke();
        g.setLineDash([]);
      }
    }
    D.nacre(g, X(4), ty, u, angle, humeur, coup, temps);
    if (pa.main && pa.etat !== 'fini') {
      e = pa.etat === 'vise' || pa.etat === 'attente' ? 1 : Math.max(0.2, 1 - coup);
      if (!vol) D.poserImage(g, pa.main, X(4), ty - u * 0.12, Math.round(px), pa.couleurs, 1.12 * e);
    }
    if (vol) {
      q = lieu(vol.t, vol.d);
      D.poserImage(g, vol.b, X(q[0]), Y(q[1]), px, pa.couleurs);
      if (q[2] > vol.k) {
        vol.k = q[2];
        S.effet('rebond');
      }
    }
    chutes.forEach(function (f) { D.poserImage(g, f.b, f.x, f.y, px, pa.couleurs); });
    eclats.forEach(function (z) {
      var v = (temps - z.n) / z.d;
      g.globalAlpha = Math.max(0, 1 - v);
      g.beginPath();
      if (z.anneau) {
        g.arc(z.x, z.y, z.r * (1 + v * 0.8), 0, 6.3);
        g.strokeStyle = z.c;
        g.lineWidth = u * 0.12 * (1 - v);
        g.stroke();
      } else {
        g.arc(z.x, z.y, z.r * (1 - v * 0.5), 0, 6.3);
        g.fillStyle = z.c;
        g.fill();
      }
    });
    g.globalAlpha = 1;
    if (perlesVol.length) {
      b = document.querySelector('#but .perle') || document.getElementById('but');
      q = b.getBoundingClientRect();
      perlesVol.forEach(function (z) {
        var v = Math.min(1, (temps - z.n) / 0.75), f = v * v * (3 - 2 * v), rx = u * 0.3, xx = z.x + (q.left + q.width / 2 - z.x) * f + Math.sin(v * Math.PI) * u * 1.2, yy = z.y + (q.top + q.height / 2 - z.y) * f + Math.sin(v * Math.PI) * u * 0.9, gr = g.createRadialGradient(xx - rx * 0.3, yy - rx * 0.4, 0, xx, yy, rx);
        gr.addColorStop(0, '#fff');
        gr.addColorStop(0.5, '#fbe9f0');
        gr.addColorStop(1, '#c9b3da');
        g.beginPath();
        g.arc(xx, yy, rx, 0, 6.3);
        g.fillStyle = gr;
        g.fill();
        g.strokeStyle = '#fff';
        g.lineWidth = 2;
        g.stroke();
      });
    }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    textes.forEach(function (z) {
      var v = (temps - z.n) / z.d, e2 = Math.min(1, v * 7), taille = z.px;
      g.font = '800 ' + taille + 'px Baloo,Arial,sans-serif';
      var large = g.measureText(z.t).width;
      if (large > Z.l - 24) {
        taille *= (Z.l - 24) / large;
        g.font = '800 ' + taille + 'px Baloo,Arial,sans-serif';
      }
      g.globalAlpha = Math.min(1, (1 - v) * 3.5);
      g.save();
      g.translate(Math.max(large / 2 + 8, Math.min(Z.l - large / 2 - 8, z.x)), z.y - v * u * (z.dit ? 0.5 : 1));
      g.scale(e2, e2);
      g.lineWidth = taille * 0.24;
      g.strokeStyle = '#0f4450';
      g.strokeText(z.t, 0, 0);
      g.fillStyle = z.dit ? '#fff' : '#ffe48a';
      g.fillText(z.t, 0, 0);
      g.restore();
    });
    g.globalAlpha = 1;
  }

  // Explications
  var NOUVEAU = {
    viser: ['Vise, puis lâche', 'Pose le doigt et vise. Lâche : la bulle part. Trois bulles pareilles éclatent et libèrent les perles.', { c: 0, p: true }],
    rebond: ['Les bords renvoient', 'Vise un bord : la bulle rebondit. Ce qui ne tient plus tombe aussi.', { c: 2 }],
    echanger: ['Deux bulles d\'avance', 'La bulle d\'après est en bas à gauche. Touche « Échanger » pour la prendre tout de suite.', { c: 1 }],
    ciel: ['Fais tout tomber', 'Ici, pas de perles : vide le ciel. Vise près du haut, tout le reste tombe avec.', { c: 3 }],
    oursin: ['L\'oursin', 'Touche-le : il fait éclater toutes les bulles autour de lui.', { t: 'oursin' }],
    rocher: ['Le rocher', 'Il n\'éclate jamais avec les couleurs. Fais tomber ce qui le tient.', { t: 'rocher' }],
    brume: ['La brume', 'Elle cache la couleur. Pose ou éclate une bulle à côté : elle se lève.', { c: 0, b: true }],
    glace: ['La glace', 'La première fois, la glace casse. La deuxième, la bulle éclate.', { c: 2, g: true }],
    meduse: ['La méduse', 'Elle change de couleur à chaque tir. Le bas montre la couleur qui vient.', { c: 3, t: 'meduse' }]
  };
  function nouveaute() {
    var k = pa.v && R.NOUVEAUTES[pa.n], n = k && NOUVEAU[k];
    if (!n || fiche.vus[k] || robot) return;
    fiche.vus[k] = 1;
    sauver();
    E.panneau({ classe: 'lecon', titre: n[0], haut: '<div class="exemple"></div><p>' + E.lier(n[1]) + '</p>', retour: false, boutons: [{ nom: 'Jouer', fort: true }], pret: function (v) { v.querySelector('.exemple').appendChild(D.vignette(n[2], 96, 5)); } });
  }
  function comment() {
    var pages = ['viser', 'rebond', 'echanger', 'ciel'].map(function (k) { return NOUVEAU[k]; }).concat([
      ['La bulle magique', 'Chaque bulle éclatée remplit la jauge. Pleine, touche « Magique » : elle éclate avec toutes les couleurs qu\'elle touche.', { magique: true }],
      ['Une idée', 'Tu ne sais pas où tirer ? « Une idée » vise pour toi. Autant de fois que tu veux.', { c: 1, p: true }]
    ]).concat(['oursin', 'rocher', 'brume', 'glace', 'meduse'].map(function (k) { return NOUVEAU[k]; })).concat([['À la manette', 'Croix ou joystick : viser. A : tirer. X : échanger. Y : magique. L ou R : une idée. Start : pause.', { c: 4 }]]);
    function page(k) {
      return E.panneau({ classe: 'lecon', titre: pages[k][0], haut: '<div class="exemple"></div><p>' + E.lier(pages[k][1]) + '</p>', colonnes: 2, choisi: 1, boutons: [{ nom: k ? 'Avant' : 'Fermer' }, { nom: k < pages.length - 1 ? 'Suite' : 'Compris !', fort: true }], bas: (k + 1) + ' sur ' + pages.length, pret: function (v) { v.querySelector('.exemple').appendChild(D.vignette(pages[k][2], 96, 5)); } }).then(function (i) {
        if (i === 1 && k < pages.length - 1) return page(k + 1);
        if (i === 0 && k) return page(k - 1);
      });
    }
    return page(0);
  }
  function options() {
    var r = fiche.reglages;
    return E.panneau({ id: 'options', titre: 'Options', colonnes: 2, boutons: [{ nom: 'La difficulté', detail: R.DIFFICULTES[r.difficulte].nom }, { nom: 'Les bruits', detail: r.sons ? 'Oui' : 'Non' }, { nom: 'La mer et la musique', detail: r.musique ? 'Oui' : 'Non' }, { nom: 'Garder une copie', detail: 'De toutes les parties' }, { nom: 'Effacer', detail: 'Ma promenade', large: true }], rester: function (i, b) {
      if (i !== 1 && i !== 2) return false;
      var k = i === 1 ? 'sons' : 'musique';
      r[k] = !r[k];
      b.querySelector('small').textContent = r[k] ? 'Oui' : 'Non';
      regler();
      sauver();
      return true;
    } }).then(function (i) {
      if (i === 0) return difficulte().then(function (d) {
        sauver();
        // En pleine partie, le nombre de bulles suit le choix
        if (d >= 0 && pa && pa.v && pa.etat === 'vise') {
          pa.reste = d ? Math.max(5, reserve(pa.n, pa.v) - pa.tirs) : null;
          afficher();
        }
        return options();
      });
      if (i === 3) return copie().then(options);
      if (i === 4) return effacer();
    });
  }
  function copie() {
    return E.panneau({ titre: 'Garder une copie', haut: '<p>Un petit fichier avec toutes les parties de cet appareil.</p>', boutons: [{ nom: 'Enregistrer le fichier', fort: true }, { nom: 'Reprendre un fichier', detail: 'Tout est réuni, rien n\'est effacé' }] }).then(function (i) {
      var a;
      if (i === 0) {
        a = E.creer('a', { href: URL.createObjectURL(new Blob([JSON.stringify(donnees)], { type: 'application/json' })), download: 'Bulles_de_Nacre_' + new Date().toISOString().slice(0, 10) + '.json' }, document.body);
        a.click();
        a.remove();
      } else if (i === 1) return new Promise(function (ok) {
        a = E.creer('input', { type: 'file', accept: '.json,application/json' });
        a.addEventListener('cancel', function () { ok(); });
        a.addEventListener('change', function () {
          if (!a.files[0]) return ok();
          a.files[0].text().then(function (t) { return reunir(JSON.parse(t)); }).catch(function () { return false; }).then(function (bien) {
            return E.panneau({ titre: bien ? 'C\'est réuni' : 'Ce fichier ne va pas', boutons: [{ nom: 'D\'accord', fort: true }] });
          }).then(ok);
        });
        a.click();
      });
    });
  }
  /** Réunit une autre copie : on garde toujours le meilleur des deux. */
  function reunir(d) {
    if (!d || d.version !== 2 || !d.emplacements) return false;
    Object.keys(d.emplacements).forEach(function (k) {
      var b = d.emplacements[k], a = donnees.emplacements[k];
      if (!b || !(b.niveau > 0) || typeof b.etoiles !== 'object') return;
      if (!a) {
        donnees.emplacements[k] = Object.assign(neuve(b.nom), b);
        return;
      }
      ['niveau', 'perles', 'finis', 'chute', 'record'].forEach(function (c) { a[c] = Math.max(a[c] || 0, b[c] || 0); });
      Object.keys(b.etoiles).forEach(function (n) { a.etoiles[n] = Math.max(a.etoiles[n] || 0, b.etoiles[n]); });
      Object.keys(b.encours || {}).forEach(function (n) { if (!a.encours[n]) a.encours[n] = b.encours[n]; });
      Object.assign(a.vus, b.vus);
    });
    sauver();
    return true;
  }
  function effacer() {
    return E.panneau({ titre: 'Tout effacer pour ' + E.echapper(joueur.nom) + ' ?', haut: '<p>Les niveaux, les étoiles et les trésors. C\'est définitif.</p>', colonnes: 2, boutons: [{ nom: 'Non', fort: true }, { nom: 'Oui, effacer' }] }).then(function (i) {
      if (i !== 1) return options();
      return M.nommer({ titre: 'Le code ?', bouton: 'Effacer', refus: function (t) { return t === '0000' ? '' : 'Ce n\'est pas le bon code.'; } }).then(function (t) {
        if (t !== '0000') return options();
        donnees.emplacements[joueur.id] = Object.assign(neuve(joueur.nom), { reglages: fiche.reglages, modifie: new Date().toISOString() });
        pa = null;
        entrer(joueur.id, joueur.nom);
        sauver();
        carte();
        return new Promise(function () { ecran = 'carte'; });
      });
    });
  }

  /**
   * Robot : joue comme un joueur de ce niveau. Aucune sauvegarde n'est touchée.
   * o : { niveau: 0 débutant, 1 moyen, 2 expert ; niveaux: [1, 2, …, 'infini'] ; difficulte ; vitesse ; parties }
   */
  window.BullesJeu = {
    version: J.VERSION,
    etat: function () { return { ecran: ecran, partie: pa, angle: angle, fiche: fiche, joueur: joueur, robot: robot, Z: Z, chemin: pa && Z && ecran === 'jeu' ? calculer() : null }; },
    viser: function (a) { angle = a; },
    robot: function (o) {
      o = o || {};
      var force = o.niveau === undefined ? 2 : o.niveau, l = o.niveaux || null, rang = 0;
      robot = { finies: [], journal: !o.vitesse, suite: function (x) {
        robot.finies.push(x);
        setTimeout(partir, o.vitesse ? 0 : 1800);
      } };
      rapide = o.vitesse || 1;
      if (!joueur) entrer('robot', 'Robot');
      fiche = Object.assign(neuve('Robot'), { niveau: 999, reglages: Object.assign({}, REGLAGES, { difficulte: o.difficulte === undefined ? 1 : o.difficulte }) });
      function partir() {
        if (o.parties && robot.finies.length >= o.parties) {
          robot.arret = true;
          return;
        }
        var n = l ? l[rang % l.length] : rang % 8 === 7 ? 'infini' : rang + 1;
        rang++;
        jouer(n, true);
      }
      function reflechir() {
        if (robot.arret) return;
        setTimeout(reflechir, o.vitesse ? 8 : [1300, 900, 650][force]);
        if (!pa || pa.etat !== 'vise' || M.fige() || E.haut().e.id !== 'jeu') return;
        if (pa.jauge >= PLEINE && !pa.garde && force) magique();
        var c = R.choisir(pa.p, pa.garde ? [pa.main] : [pa.main, pa.suite], pa.couleurs, force, Math.random, depart());
        if (c.echange) echanger();
        angle = Math.max(-R.ANGLE, Math.min(R.ANGLE, c.angle + (Math.random() + Math.random() - 1) * [0.05, 0.018, 0][force]));
        if (o.vitesse) tirer();
        else setTimeout(function () { if (pa && pa.etat === 'vise') tirer(); }, 420);
      }
      partir();
      reflechir();
    }
  };

  /** Le robot entre tout seul, sans demander qui joue. */
  function enRobot() {
    try { return sessionStorage.getItem('mj-robot') === 'oui'; } catch (e) { return false; }
  }
  function demarrer() {
    var faux = Object.keys(J.versions).filter(function (k) { return J.versions[k] !== J.VERSION; }), info = document.getElementById('charge'), d = M.dernierJoueur(), connu;
    if (faux.length) {
      info.textContent = 'Fichier non à jour : ' + faux.join(', ');
      return;
    }
    info.remove();
    requestAnimationFrame(E.image);
    connu = d.id && donnees.emplacements[d.id];
    if (connu && connu.modifie) arriver(d.id, connu.nom);
    else if (!enRobot()) quiJoue();
    J.pret = true;
  }
  function partir() { if (pa && ecran === 'jeu' && pa.etat === 'vise') garder(); }
  window.addEventListener('pagehide', partir);
  document.addEventListener('visibilitychange', function () { if (document.hidden) partir(); });
  Promise.race([document.fonts ? Promise.all([document.fonts.load('800 30px Baloo'), document.fonts.load('800 20px Nunito')]) : Promise.resolve(), new Promise(function (r) { setTimeout(r, 2500); })]).then(demarrer, demarrer);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () { J.sansReseau = true; });
})();
