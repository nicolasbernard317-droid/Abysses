/**
 * 6_Jeu - v1.0 - 01/01/2027
 * Le jeu : l'accueil, la partie, les tableaux et leurs images, les sauvegardes, le robot.
 * Sauvegarde : { version: 2, emplacements: { "lenny": { modifie, nom, partie, mode: dernier choisi, niveau: tableau en cours, etoiles: { n: 1 à 3 }, records: [0, 0, 0], lignes, poses, suite: plus belle suite, vus, encours: { mode: partie }, reglages } } }
 */
(function () {
  var J = window.Mosaique, R = J.Regles, S = J.Son, D = J.Dessin, E = J.Ecran, M = window.MesJeux, CLE = 'mosaique:sauvegardes', app = document.getElementById('app');
  J.VERSION = '1.0';
  J.versions['6_Jeu'] = '1.0';
  var joueur = null, fiche = null, pa = null, ecran = '', menu = null, fermerJeu = null, robot = null, Z = null, hasard = null;
  var donnees = lire(CLE);
  if (!donnees || !donnees.emplacements) donnees = { version: 2, emplacements: {} };
  var REGLAGES = { sons: true, musique: true }, PALIERS = [500, 1000, 2000, 3000, 5000, 7500, 10000, 15000, 20000, 30000, 50000, 100000], ETOILE = '<svg viewBox="0 0 24 24"><path d="M12 2.500l2.900 6.300 6.800.7-5.100 4.600 1.500 6.800L12 17.400l-6.100 3.500 1.500-6.800L2.300 9.500l6.800-.7z"/></svg>';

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
  function neuve(nom) { return { modifie: '', nom: nom, partie: 'Partie 1', mode: 0, niveau: 1, etoiles: {}, records: [0, 0, 0], lignes: 0, poses: 0, suite: 0, vus: {}, encours: {}, reglages: {} }; }
  function entrer(id, nom) {
    M.retenirJoueur(id, nom);
    joueur = { id: id, nom: nom };
    fiche = donnees.emplacements[id] = Object.assign(neuve(nom), donnees.emplacements[id]);
    fiche.reglages = Object.assign({}, REGLAGES, fiche.reglages);
    regler();
  }
  function regler() { S.regler(fiche.reglages.sons, fiche.reglages.musique); }
  function s(n, mot) { return nombre(n) + ' ' + mot + (n > 1 ? 's' : ''); }
  function nombre(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0'); }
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
      return { nom: j.nom, detail: f && f.modifie ? 'Tableau ' + f.niveau : 'Première fois' };
    }).concat({ nom: 'Quelqu\'un d\'autre', detail: 'Écris ton prénom' }), colonnes: 2, choisi: 0 }).then(function (i) {
      if (i < 0) return joueur ? accueil() : quiJoue();
      if (l[i]) return arriver(l[i].id, l[i].nom);
      M.nommer({}).then(function (nom) {
        if (nom === null) return quiJoue();
        arriver(M.idJoueur(nom), nom);
      });
    });
  }
  function arriver(id, nom) {
    entrer(id, nom);
    sauver();
    accueil();
  }

  // L'accueil : quatre façons de jouer, la dernière déjà prête
  function etoiles(n) { return '<i class="etoiles" aria-label="' + n + ' sur 3">' + [1, 2, 3].map(function (i) { return ETOILE.replace('<svg', '<svg class="' + (i <= n ? 'oui' : '') + '"'); }).join('') + '</i>'; }
  function etat(m) {
    var g = fiche.encours[m];
    if (m === 't') return 'Tableau ' + nombre(fiche.niveau);
    return g ? 'En cours : ' + nombre(g.score) : fiche.records[m] ? 'Record ' + nombre(fiche.records[m]) : '';
  }
  function accueil() {
    vider();
    ecran = 'accueil';
    pa = null;
    var MODES = [0, 1, 2, 't'], dessins = [{ f: D.forme('carre'), c: 4 }, { f: D.forme('Z'), c: 2 }, { f: D.forme('grandcoin'), c: 1 }], a;
    a = E.creer('main', { id: 'accueil', html: '<header><h1>Mosaïque</h1><button type="button" class="nom" data-x="joueur">' + E.icone('joueur') + '<span>' + E.echapper(joueur.nom) + '</span></button></header><section id="modes">' + MODES.map(function (m) {
      var r = R.regle(m), e = etat(m);
      return '<button type="button" class="mode" data-m="' + m + '"><span class="dessin"></span><span><b>' + r.nom + '</b><em>' + E.lier(r.detail) + '</em>' + (e ? '<i>' + E.lier(e) + '</i>' : '') + '</span></button>';
    }).join('') + '</section><button type="button" class="bt fort" data-x="jouer"></button><nav><button type="button" class="bt petit" data-x="album">' + E.icone('image') + '<span>Mes images</span></button><button type="button" class="bt petit" data-x="plus">' + E.icone('plus') + '<span>Plus</span></button></nav>' }, app);
    a.querySelector('[data-x=jouer]').innerHTML = '<span>' + (fiche.encours[fiche.mode] ? 'Reprendre' : 'Jouer') + '<small>' + R.regle(fiche.mode).nom + '</small></span>';
    MODES.forEach(function (m, i) {
      var z = a.querySelectorAll('.dessin')[i];
      if (m !== 't') return z.appendChild(D.vignette(dessins[i], 34));
      // La dernière image trouvée, ou la première à découvrir
      D.mosaique(Math.max(1, fiche.niveau - 1)).then(function (c) { z.appendChild(copier(c, 220)); });
    });
    a.addEventListener('click', function (e) {
      var b = e.target.closest('button'), x;
      if (!b) return;
      S.effet('oui');
      if (b.dataset.m) return jouer(b.dataset.m === 't' ? 't' : +b.dataset.m);
      x = b.dataset.x;
      if (x === 'joueur') quiJoue();
      else if (x === 'jouer') jouer(fiche.mode);
      else if (x === 'album') album();
      else plus();
    });
    menu = E.activer(a, { choisi: a.querySelector('.fort'), retour: quitter });
  }
  function copier(c, t) {
    var d = D.toile(t, t);
    d.className = 'im';
    d.getContext('2d').drawImage(c, 0, 0, t, t);
    return d;
  }
  function quitter() { E.panneau({ titre: 'On arrête ?', haut: '<p>Tes parties sont gardées.</p>', boutons: [{ nom: 'Rester', fort: true }, { nom: 'Mes jeux', detail: 'Changer de jeu' }] }).then(function (i) { if (i === 1) { sauver(); window.close(); } }); }
  function plus() {
    E.panneau({ titre: 'Plus', colonnes: 2, boutons: [{ nom: 'Comment jouer' }, { nom: 'Mes résultats' }, { nom: 'Options' }, { nom: 'Changer de joueur' }, { nom: 'Quitter', detail: 'Retour à Mes jeux', large: true }] }).then(function (i) {
      if (i === 0) comment().then(plus);
      else if (i === 1) resultats().then(plus);
      else if (i === 2) options().then(plus);
      else if (i === 3) quiJoue();
      else if (i === 4) quitter();
    });
  }
  function resultats() {
    var t = Object.keys(fiche.etoiles);
    function tuile(n, mot) { return '<div><b>' + nombre(n) + '</b>' + mot + '</div>'; }
    return E.panneau({ titre: 'Tes résultats', haut: '<div class="tuiles">' + tuile(fiche.records[0], 'Tranquille') + tuile(fiche.records[1], 'Normale') + tuile(fiche.records[2], 'Corsée') + tuile(t.length, t.length > 1 ? 'images' : 'image') + tuile(t.reduce(function (x, k) { return x + fiche.etoiles[k]; }, 0), 'étoiles') + tuile(fiche.suite, 'lignes à la suite') + '</div><p>' + s(fiche.poses, 'pièce') + ' posée' + (fiche.poses > 1 ? 's' : '') + ', ' + s(fiche.lignes, 'ligne') + ' faite' + (fiche.lignes > 1 ? 's' : '') + '</p>', boutons: [{ nom: 'Fermer', fort: true }] });
  }
  /** Les images trouvées, douze par page. Un appui agrandit, et permet de rejouer. */
  function album(page) {
    var der = Math.floor((fiche.niveau - 1) / 12), i, h = '';
    page = Math.max(0, Math.min(der, page === undefined ? der : page));
    for (i = page * 12 + 1; i <= page * 12 + 12; i++) h += '<button type="button" data-n="' + i + '" class="' + (i === fiche.niveau ? 'ici' : '') + '"' + (i > fiche.niveau ? ' disabled' : '') + ' aria-label="Tableau ' + i + '">' + (i < fiche.niveau ? '' : i === fiche.niveau ? i : '?') + (fiche.etoiles[i] ? etoiles(fiche.etoiles[i]) : '') + '</button>';
    E.panneau({ id: 'album', titre: 'Mes images', haut: '<div id="murs">' + h + '</div>', colonnes: 2, choisi: 1, boutons: [{ nom: page ? 'Avant' : 'Fermer' }, { nom: page < der ? 'Après' : 'Jouer le tableau ' + nombre(fiche.niveau), fort: true }], pret: function (v, finir) {
      [].forEach.call(v.querySelectorAll('#murs button'), function (b) {
        var n = +b.dataset.n;
        if (n < fiche.niveau) D.mosaique(n).then(function (c) { b.insertBefore(copier(c, 240), b.firstChild); });
        b.addEventListener('click', function () {
          S.effet('oui');
          finir(100 + n);
        });
      });
    } }).then(function (k) {
      if (k > 99) return k - 100 === fiche.niveau ? jouer('t') : voir(k - 100, page);
      if (k === 0 && page) return album(page - 1);
      if (k === 1) return page < der ? album(page + 1) : jouer('t');
    });
  }
  function voir(n, page) {
    E.panneau({ id: 'vue', titre: D.motif(n).nom, haut: '<div class="grande"></div>', colonnes: 2, boutons: [{ nom: 'Fermer', fort: true }, { nom: 'Rejouer', detail: 'Tableau ' + n }], pret: function (v) { D.mosaique(n).then(function (c) { v.querySelector('.grande').appendChild(copier(c, 640)); }); } }).then(function (i) {
      if (i === 1) jouer('t', false, n);
      else album(page);
    });
  }

  // La partie
  var choisi = -1, main = null, curseur = { r: 3, c: 3 }, conseil = null, temps = 0, sale = true, restes = [], eclats = [], textes = [], retours = [], arrive = 0, pose = null, image = null, devoile = 0, secousse = 0, dernierGeste = 0, taches = [], montre = '';
  function bientot(t, f) { taches.push([temps + t, f]); }
  function classe() { return document.documentElement.classList.contains('touches'); }
  function jouer(m, zero, n) {
    var g = fiche.encours[m], t;
    if (m === 't') {
      n = n || (g && !zero ? g.n : fiche.niveau);
      // Une autre image que celle en cours
      if (g && g.n !== n) g = null;
    }
    fiche.mode = m;
    if (g && !zero) pa = JSON.parse(JSON.stringify(g));
    else {
      pa = { m: m, graine: Math.floor(Math.random() * 1e9), g: R.vide(), t: [null, null, null], cote: null, score: 0, serie: 0, suite: 0, lignes: 0, poses: 0, cadeaux: 0, annules: 0, avant: m === 't' ? 0 : fiche.records[m] };
      if (m === 't') {
        t = R.tableau(n);
        pa.n = n;
        pa.g = t.grille.slice();
        pa.vu = [0, 0, 0, 0, 0, 0, 0, 0];
      }
    }
    pa.etat = 'joue';
    pa.pas = [];
    hasard = R.hasard(pa);
    if (!pa.t.some(Boolean)) piocher();
    ouvrir();
    nouveaute();
  }
  function piocher() {
    pa.t = pa.m === 't' ? R.tirer(pa.g, R.tableau(pa.n).durete, 0.7, hasard) : R.suivantes(pa.g, pa.m, pa.score, hasard);
    arrive = temps;
  }
  function garder() {
    if (!pa || robot) return;
    if (pa.m !== 't') fiche.records[pa.m] = Math.max(pa.avant, pa.score);
    fiche.suite = Math.max(fiche.suite, pa.suite);
    if (pa.etat === 'fini') delete fiche.encours[pa.m];
    else if (pa.poses || pa.cote) {
      var g = {};
      Object.keys(pa).forEach(function (k) { if (k !== 'pas' && k !== 'etat') g[k] = pa[k]; });
      fiche.encours[pa.m] = JSON.parse(JSON.stringify(g));
    }
    sauver();
  }
  function ouvrir() {
    vider();
    ecran = 'jeu';
    choisi = -1;
    main = conseil = pose = image = null;
    restes = [];
    eclats = [];
    textes = [];
    retours = [];
    taches = [];
    devoile = secousse = 0;
    montre = '';
    dernierGeste = temps;
    arrive = temps;
    var r = R.regle(pa.m), a = E.creer('main', { id: 'jeu', html: '<header><button type="button" class="rond" data-x="pause" aria-label="Pause">' + E.icone('pause') + '</button><div id="but"></div><div id="niv"></div></header><div id="grille"></div><div id="bac"><div><kbd>X</kbd></div><div><kbd>X</kbd></div><div><kbd>X</kbd></div></div><div id="bas" class="' + (r.cote ? '' : 'deux') + '">' + (r.cote ? '<div id="cote"><span>De côté</span><small>1 place</small><kbd>Y</kbd></div>' : '') + '<button type="button" data-x="annuler">' + E.icone('annuler') + '<span></span><kbd>B</kbd></button><button type="button" data-x="idee">' + E.icone('idee') + '<span>Une idée</span><kbd>L</kbd></button></div><canvas id="toile"></canvas>' }, app);
    a.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (b) ({ pause: pause, annuler: annuler, idee: idee })[b.dataset.x]();
    });
    glisser(a);
    disposer();
    window.onresize = disposer;
    fermerJeu = E.activer(a, { choisi: null, ordre: ordreJeu });
    E.viser(null);
    E.surTemps = battre;
    S.scene(true);
    if (pa.m === 't') D.mosaique(pa.n).then(function (c) { if (pa && pa.m === 't') { image = c; sale = true; } });
    placerCurseur();
    afficher();
    if (!robot || robot.journal) M.commencer(pa.m === 't' ? 'Tableau ' + pa.n : R.MODES[pa.m].nom, function () { return pa ? pa.m === 't' ? 'encore ' + s(R.etoiles(pa.g), 'étoile') : pa.score + ' points' : ''; });
  }
  /** Tailles selon l'écran : la plus grande grille possible, puis de la place pour les pièces. */
  function disposer() {
    var l = innerWidth, h = innerHeight, debout = h > l * 1.05, a = document.getElementById('jeu'), dpr = Math.min(2, window.devicePixelRatio || 1), c, g, tete, bas, e, reste;
    if (!a || !l || !h) return;
    a.classList.toggle('debout', debout);
    e = parseFloat(getComputedStyle(a).rowGap) || 8;
    if (debout) {
      tete = a.querySelector('header').offsetHeight;
      bas = a.querySelector('#bas').offsetHeight;
      reste = h - tete - bas - 5 * e - 4;
      g = Math.min(l - 20, reste - Math.max(88, l * 0.2), h * 0.62);
      a.style.setProperty('--bac', Math.min(g * 0.46, reste - g) + 'px');
    } else {
      g = Math.min(h - 2 * e, l * 0.58);
      a.style.setProperty('--cote', Math.min(l - g - 3 * e - 8, g * 0.86) + 'px');
    }
    a.style.setProperty('--g', Math.floor(g) + 'px');
    c = a.querySelector('#toile');
    c.width = l * dpr;
    c.height = h * dpr;
    Z = { l: l, h: h, dpr: dpr, c: c.getContext('2d'), debout: debout };
    mesurer();
    sale = true;
  }
  function mesurer() {
    function boite(e) { var q = e.getBoundingClientRect(); return { x: q.left, y: q.top, l: q.width, h: q.height }; }
    var a = document.getElementById('jeu'), q = boite(a.querySelector('#grille')), m = Math.max(4, q.l * 0.016);
    Z.fond = q;
    Z.x = q.x + m;
    Z.y = q.y + m;
    Z.u = (q.l - 2 * m) / 8;
    Z.cases = [].map.call(a.querySelectorAll('#bac div'), boite);
    Z.cases.push(a.querySelector('#cote') ? boite(a.querySelector('#cote')) : null);
    // Toutes les pièces du bac à la même échelle, pour comparer d'un coup d'œil
    Z.p = Math.min(Z.u * 0.82, (Z.cases[0].l - 10) / 3.5, (Z.cases[0].h - 10) / 3.5);
  }
  function piece(i) { return i === 3 ? pa.cote : pa.t[i]; }
  function enlever(i) { if (i === 3) pa.cote = null; else pa.t[i] = null; }
  /** Où dessiner la pièce dans sa boîte : { x, y, t } */
  function rangee(i) {
    var q = Z.cases[i], f = R.FORMES[piece(i).f], t = Math.min(Z.p, (q.l - 12) / f.l, (q.h - 12) / f.h);
    return { x: q.x + (q.l - f.l * t) / 2, y: q.y + (q.h - f.h * t) / 2, t: t };
  }
  function dans(q, x, y) { return q && x >= q.x - 4 && x <= q.x + q.l + 4 && y >= q.y - 4 && y <= q.y + q.h + 4; }

  /** La place la plus proche où la pièce tient, à moins de « loin » cases. r, c : coin en haut à gauche, à virgule. */
  function proche(p, r, c, loin) {
    var m = null, d = loin;
    for (var a = Math.floor(r - loin); a <= r + loin + 1; a++) for (var b = Math.floor(c - loin); b <= c + loin + 1; b++) {
      var e = Math.hypot(a - r, b - c);
      if (e < d && R.tient(pa.g, p, a, b)) {
        d = e;
        m = [a, b];
      }
    }
    return m;
  }

  // Glisser une pièce, ou la toucher puis toucher la grille
  function glisser(a) {
    function suivre(e) {
      main.px = e.clientX;
      main.py = e.clientY;
      if (!main.parti && Math.hypot(e.clientX - main.x0, e.clientY - main.y0) > 7) {
        main.parti = true;
        choisi = -1;
        S.effet('prise');
        M.vibrer(12, 0.1);
      }
      if (!main.parti) return;
      var f = R.FORMES[piece(main.i).f], u = Z.u, bas = Z.fond.y + Z.fond.l, leve = main.doigt ? u * 0.95 : -f.h * u / 2;
      // Près du bas de la grille, le doigt n'a plus la place de descendre : la pièce se rapproche de lui
      if (main.doigt && Z.h - bas < u * 1.3) leve *= Math.max(0, Math.min(1, (bas - main.py) / (u * 2.2)));
      main.x = main.px - f.l * u / 2;
      main.y = main.py - leve - f.h * u;
      main.cible = proche(piece(main.i), (main.y - Z.y) / u, (main.x - Z.x) / u, 1.15);
      main.garage = main.i !== 3 && dans(Z.cases[3], main.px, main.py);
      if (main.garage) main.cible = null;
      sale = true;
    }
    a.addEventListener('pointerdown', function (e) {
      if (e.button || main || !pa || pa.etat !== 'joue' || e.target.closest('button')) return;
      var i = [0, 1, 2, 3].filter(function (k) { return dans(Z.cases[k], e.clientX, e.clientY); })[0], r, c, f, q;
      dernierGeste = temps;
      if (i !== undefined) {
        e.preventDefault();
        // Une pièce choisie, puis la place de côté : on la range
        if (i === 3 && choisi >= 0 && choisi < 3) return deCote(choisi);
        if (!piece(i)) {
          if (i === 3) dire('Glisse une pièce ici pour la garder');
          return;
        }
        main = { i: i, x0: e.clientX, y0: e.clientY, doigt: e.pointerType !== 'mouse', deja: choisi === i };
        choisi = i;
        afficher();
        try { a.setPointerCapture(e.pointerId); } catch (x) { sale = true; }
        return;
      }
      if (!dans(Z.fond, e.clientX, e.clientY)) return;
      if (choisi < 0) return;
      f = R.FORMES[piece(choisi).f];
      r = (e.clientY - Z.y) / Z.u - f.h / 2;
      c = (e.clientX - Z.x) / Z.u - f.l / 2;
      q = proche(piece(choisi), r, c, 1.6);
      if (q) return poser(choisi, q[0], q[1]);
      S.effet('non');
      dire('Elle ne tient pas là');
    });
    a.addEventListener('pointermove', function (e) { if (main) suivre(e); });
    function lacher(e, non) {
      if (!main) return;
      var m = main;
      if (!non && pa && pa.etat === 'joue') suivre(e);
      main = null;
      sale = true;
      if (!pa || pa.etat !== 'joue') return;
      if (!m.parti) {
        // Un simple appui : la pièce reste choisie ; un deuxième la repose
        if (m.deja) choisi = -1;
        else S.effet('choix');
        return afficher();
      }
      if (!non && m.cible) return poser(m.i, m.cible[0], m.cible[1]);
      if (!non && m.garage) return deCote(m.i);
      var q = rangee(m.i);
      retours.push({ i: m.i, x: m.x, y: m.y, vx: q.x, vy: q.y, t: q.t, n: temps });
      S.effet('retour');
      afficher();
    }
    a.addEventListener('pointerup', function (e) { lacher(e); });
    a.addEventListener('pointercancel', function (e) { lacher(e, true); });
  }

  // Clavier et manette : la pièce choisie flotte sur la grille
  function placerCurseur(loin) {
    var l = [0, 1, 2, 3].filter(function (i) { return piece(i); }), bons = l.filter(function (i) { return R.aPlace(pa.g, piece(i)); }), p, f, q;
    if (choisi < 0 || !piece(choisi)) choisi = classe() ? (bons.length ? bons : l)[0] : -1;
    if (choisi < 0 || choisi === undefined) return choisi = -1;
    p = piece(choisi);
    f = R.FORMES[p.f];
    curseur.r = Math.max(0, Math.min(8 - f.h, curseur.r));
    curseur.c = Math.max(0, Math.min(8 - f.l, curseur.c));
    q = loin === false ? null : proche(p, curseur.r, curseur.c, 9);
    if (q) curseur = { r: q[0], c: q[1] };
  }
  function ordreJeu(t) {
    dernierGeste = temps;
    if (t === 'start') {
      pause();
      return true;
    }
    if (!pa || pa.etat !== 'joue') return true;
    sale = true;
    if (t === 'l' || t === 'r') {
      idee();
      return true;
    }
    if (t === 'b') {
      annuler();
      return true;
    }
    if (choisi < 0 || !piece(choisi)) {
      placerCurseur();
      afficher();
      // Le premier appui montre seulement la pièce
      if (t !== 'x') return true;
    } else if (t === 'x') {
      var l = [0, 1, 2, 3].filter(function (i) { return piece(i); });
      choisi = l[(l.indexOf(choisi) + 1) % l.length];
      S.effet('choix');
      placerCurseur();
      afficher();
    } else if (t === 'y') {
      if (choisi === 3) dire('Elle est déjà de côté');
      else deCote(choisi);
    } else if (t === 'a') {
      if (R.tient(pa.g, piece(choisi), curseur.r, curseur.c)) poser(choisi, curseur.r, curseur.c);
      else {
        S.effet('non');
        dire('Elle ne tient pas là');
      }
    } else {
      curseur.r += t === 'bas' ? 1 : t === 'haut' ? -1 : 0;
      curseur.c += t === 'droite' ? 1 : t === 'gauche' ? -1 : 0;
      placerCurseur(false);
    }
    return true;
  }

  function memoriser() {
    var x = {};
    Object.keys(pa).forEach(function (k) { if (k !== 'pas' && k !== 'annules') x[k] = pa[k]; });
    pa.pas.push(JSON.stringify(x));
    if (pa.pas.length > 60) pa.pas.shift();
  }
  function restant() { return R.regle(pa.m).annuler - pa.annules; }
  function annuler() {
    if (!pa || pa.etat !== 'joue' || main) return;
    if (!pa.pas.length || restant() < 1) {
      S.effet('non');
      return dire(pa.pas.length ? 'Plus d\'annulation dans cette partie' : 'Rien à annuler');
    }
    var pas = pa.pas, x = JSON.parse(pas.pop());
    x.annules = pa.annules + 1;
    x.pas = pas;
    pa = x;
    hasard = R.hasard(pa);
    conseil = null;
    restes = [];
    choisi = -1;
    S.effet('retour');
    if (classe()) placerCurseur();
    garder();
    afficher();
  }
  function deCote(i) {
    if (!R.regle(pa.m).cote) return;
    var p = pa.cote;
    memoriser();
    pa.cote = pa.t[i];
    pa.t[i] = p;
    conseil = null;
    choisi = -1;
    S.effet('choix');
    if (!pa.t.some(Boolean)) piocher();
    apres();
  }
  function idee() {
    if (!pa || pa.etat !== 'joue' || main) return;
    var q = R.choisir(pa.g, pa.t.concat(pa.cote), 2, Math.random);
    if (!q) {
      S.effet('non');
      return dire(pa.cote ? 'Rien ne tient' : 'Mets une pièce de côté');
    }
    conseil = { i: q.i, r: q.r, c: q.c };
    choisi = q.i;
    curseur = { r: q.r, c: q.c };
    S.effet('idee');
    dire(classe() ? 'Ici, appuie sur A' : 'Pose-la sur les cases dorées');
    afficher();
  }
  function dire(t, grand) {
    textes = textes.filter(function (x) { return !x.dit; }).concat({ dit: true, t: E.lier(t), x: Z.fond.x + Z.fond.l / 2, y: Z.fond.y + Z.fond.l * (grand ? 0.42 : conseil ? conseil.r < 4 ? 0.86 : 0.14 : 0.5), n: temps, d: grand ? 1.3 : 1.7, px: Math.max(20, Z.u * (grand ? 0.95 : 0.52)) });
    sale = true;
  }
  function eclater(x, y, c, n) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * 6.28, v = (1.5 + Math.random() * 4) * Z.u;
      eclats.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - Z.u * 2, r: Z.u * (0.05 + Math.random() * 0.09), c: c, n: temps, d: 0.4 + Math.random() * 0.35 });
    }
  }
  function X(c) { return Z.x + c * Z.u; }
  function Y(r) { return Z.y + r * Z.u; }

  /** Pose la pièce i, enlève les lignes, compte les points. */
  function poser(i, r, c) {
    var p = piece(i), f = R.FORMES[p.f], o, n, cx = c + f.l / 2, cy = r + f.h / 2, mots = ['', '', 'Deux lignes !', 'Trois lignes !', 'Quatre lignes !', 'Cinq lignes !', 'Incroyable !'], avant = pa.score;
    memoriser();
    enlever(i);
    o = R.poser(pa.g, p, r, c);
    conseil = null;
    choisi = -1;
    pa.poses++;
    pa.lignes += o.lignes;
    pa.serie = o.lignes ? pa.serie + 1 : 0;
    pa.suite = Math.max(pa.suite, pa.serie);
    n = R.points(f.n, o.lignes, pa.serie, o.vide && pa.m !== 't');
    pa.score += n;
    if (!robot) {
      fiche.poses++;
      fiche.lignes += o.lignes;
    }
    pose = { cases: f.cases.map(function (q) { return (r + q[0]) * 8 + c + q[1]; }), n: temps };
    S.effet('pose', 0, f.n);
    M.vibrer(18, 0.15);
    o.parties.forEach(function (x) {
      var a = x.k >> 3, b = x.k & 7, quand = Math.hypot(a + 0.5 - cy, b + 0.5 - cx) * 0.035;
      restes.push({ v: x.v, r: a, c: b, n: temps + quand });
      if (pa.vu) pa.vu[a] |= 1 << b;
      bientot(quand, function () {
        eclater(X(b + 0.5), Y(a + 0.5), x.v & R.ETOILE ? '#ffd84a' : D.COULEURS[(x.v & 7) - 1][1], x.v & R.ETOILE ? 14 : 4);
        if (x.v & R.ETOILE) S.effet('ramasse');
      });
    });
    if (o.lignes) {
      for (var k = 0; k < 7; k++) S.effet('pop', k * 0.045, Math.min(9, k + Math.min(3, pa.serie - 1)));
      textes.push({ t: '+' + n, x: X(cx), y: Y(cy), n: temps + 0.1, d: 1, px: Math.max(20, Z.u * 0.62) });
      if (o.vide && pa.m !== 't') dire('Grille vide !', true);
      else if (o.lignes > 1) dire(mots[Math.min(6, o.lignes)], true);
      else if (pa.serie > 2) dire(pa.serie + ' à la suite !', true);
      if (o.lignes > 1) M.vibrer(80, 0.4);
    }
    o.glaces.forEach(function (k) { S.effet('glace'); eclater(X((k & 7) + 0.5), Y((k >> 3) + 0.5), '#cdeeff', 8); });
    if (o.oursins.length) {
      S.effet('boum');
      secousse = 0.3;
    }
    if (pa.m !== 't' && !o.vide) PALIERS.forEach(function (x) { if (avant < x && pa.score >= x) feter(nombre(x) + ' points !'); });
    if (pa.m !== 't' && pa.avant && avant <= pa.avant && pa.score > pa.avant) feter('Nouveau record !');
    if (pa.m === 't' && !R.etoiles(pa.g)) return victoire();
    if (!pa.t.some(Boolean)) piocher();
    apres();
  }
  function feter(t) {
    bientot(0.5, function () {
      dire(t, true);
      S.effet('magique');
      for (var i = 0; i < 6; i++) eclater(Z.fond.x + Math.random() * Z.fond.l, Z.fond.y + Math.random() * Z.fond.l, D.COULEURS[i % 5][1], 14);
    });
  }
  /** Plus rien ne tient, et la place de côté n'y change rien. */
  function bloque() {
    var l = pa.t.filter(Boolean);
    if (l.concat(pa.cote || []).some(function (p) { return R.aPlace(pa.g, p); })) return false;
    return !(R.regle(pa.m).cote && !pa.cote && l.length === 1);
  }
  function apres() {
    if (bloque()) {
      garder();
      afficher();
      return secours();
    }
    if (classe()) placerCurseur();
    garder();
    afficher();
  }
  function secours() {
    var m = pa.m;
    if (!m) {
      // Tranquille : d'autres pièces arrivent, sans rien demander
      pa.t = R.petites(pa.g, hasard);
      arrive = temps + 0.5;
      bientot(0.3, function () { dire('Voilà des petites pièces !'); S.effet('magique'); });
      if (classe()) placerCurseur();
      garder();
      return afficher();
    }
    pa.etat = 'attente';
    main = null;
    S.effet('dommage', 0.3);
    M.souci('plus de place');
    if (robot) {
      if (m === 't') {
        cadeau();
        return;
      }
      return finir();
    }
    bientot(1, function () {
      var offre = m === 't' || m === 1 && !pa.cadeaux, peut = pa.pas.length && restant() > 0, b = [], faire = [];
      if (offre) { b.push({ nom: 'Trois petites pièces', detail: 'C\'est cadeau', fort: true, large: true }); faire.push(cadeau); }
      if (peut) { b.push({ nom: 'Annuler', detail: 'Mon dernier coup', fort: !offre, large: m !== 't' && !offre }); faire.push(function () { pa.etat = 'joue'; annuler(); }); }
      b.push(m === 't' ? { nom: 'Recommencer', detail: 'Ce tableau', large: !peut } : { nom: 'Terminer', detail: s(pa.score, 'point'), fort: !offre && !peut, large: !(offre && peut) });
      faire.push(m === 't' ? function () { M.finir('arrêté'); jouer('t', true, pa.n); } : finir);
      E.panneau({ id: 'bloque', titre: 'Plus de place !', haut: '<p>Aucune pièce ne tient.</p>', retour: false, colonnes: 2, boutons: b }).then(function (i) { faire[i](); });
    });
  }
  function cadeau() {
    pa.cadeaux++;
    pa.t = R.petites(pa.g, hasard);
    pa.etat = 'joue';
    pa.pas = [];
    arrive = temps;
    S.effet('magique');
    if (classe()) placerCurseur();
    garder();
    afficher();
  }
  function finir() {
    var x = pa, neuf = x.score > x.avant;
    pa.etat = 'fini';
    garder();
    if (!robot || robot.journal) M.finir('fini', s(x.score, 'point') + ', ' + s(x.poses, 'pièce'));
    if (robot) return robot.suite({ m: x.m, score: x.score, poses: x.poses });
    if (neuf) S.effet('bravo');
    M.avis().then(function () {
      E.panneau({ id: 'fini', retour: false, colonnes: 2, haut: '<div class="bravo"><h2>' + (neuf && x.avant ? 'Nouveau record !' : 'Partie finie') + '</h2><div style="font:800 clamp(54px,11vmin,130px)/1 Baloo">' + nombre(x.score) + '</div><p>points</p></div><div class="tuiles"><div><b>' + nombre(Math.max(x.avant, x.score)) + '</b>record</div><div><b>' + x.lignes + '</b>' + (x.lignes > 1 ? 'lignes' : 'ligne') + '</div><div><b>' + x.suite + '</b>à la suite</div></div>', boutons: [{ nom: 'Rejouer', fort: true, large: true }, { nom: 'L\'accueil', large: true }] }).then(function (i) {
        if (i === 0) jouer(x.m, true);
        else accueil();
      });
    });
  }
  function victoire() {
    var x = pa, n = x.n, e, deja = fiche.etoiles[n] || 0, i = 0;
    pa.etat = 'fini';
    e = R.bilan(n, x.poses, x.cadeaux);
    if (!robot) {
      fiche.etoiles[n] = Math.max(deja, e);
      fiche.niveau = Math.max(fiche.niveau, n + 1);
    }
    garder();
    afficher();
    // Les derniers carreaux s'envolent, l'image apparaît
    bientot(0.55, function () {
      pa.g.forEach(function (v, k) { if (v) restes.push({ v: v, r: k >> 3, c: k & 7, n: temps + i++ * 0.02 }); });
      pa.g = R.vide();
      pa.vu = pa.vu.map(function () { return 255; });
      devoile = temps + 0.01;
      S.effet('bravo');
      M.vibrer(140, 0.5);
      for (var q = 0; q < 6; q++) bientot(q * 0.2, function () { eclater(Z.fond.x + Math.random() * Z.fond.l, Z.fond.y + Math.random() * Z.fond.l, D.COULEURS[Math.floor(Math.random() * 5)][1], 16); });
    });
    if (!robot || robot.journal) M.finir('gagné', s(x.poses, 'pièce') + ', ' + s(e, 'étoile') + (x.cadeaux ? ', avec cadeau' : ''));
    bientot(2.6, function () {
      if (robot) return robot.suite({ m: 't', n: n, poses: x.poses, e: e, cadeaux: x.cadeaux });
      M.avis().then(function () {
        [0, 1, 2].forEach(function (k) { if (k < e) S.effet('etoile', 0.35 + k * 0.32, k); });
        E.panneau({ id: 'fini', retour: false, colonnes: 2, haut: '<div class="bravo"><h2>' + E.lier(D.motif(n).nom) + '</h2><div class="trois">' + etoiles(e) + '</div><p>' + (e === 3 ? 'Magnifique !' : e === 2 ? 'Très bien !' : 'Bien joué !') + '</p></div><div class="tuiles"><div><b>' + x.poses + '</b>' + (x.poses > 1 ? 'pièces' : 'pièce') + '</div><div><b>' + x.lignes + '</b>' + (x.lignes > 1 ? 'lignes' : 'ligne') + '</div><div><b>' + Object.keys(fiche.etoiles).length + '</b>images</div></div>', boutons: [{ nom: 'Tableau suivant', detail: 'Tableau ' + nombre(n + 1), fort: true, large: true }, { nom: 'Rejouer' }, { nom: 'L\'accueil' }], pret: function (v) { D.mosaique(n).then(function (c) { var b = v.querySelector('.bravo'); b.insertBefore(copier(c, 640), b.firstChild); }); } }).then(function (k) {
          if (k === 0) jouer('t', true, n + 1);
          else if (k === 1) jouer('t', true, n);
          else accueil();
        });
      });
    });
  }
  function pause() {
    if (!pa || pa.etat !== 'joue' || main || E.haut().e.id !== 'jeu') return;
    garder();
    E.panneau({ id: 'pause', titre: 'Pause', haut: '<p>' + (pa.m === 't' ? 'Tableau ' + pa.n : R.MODES[pa.m].nom + ', ' + s(pa.score, 'point')) + '</p>', colonnes: 2, boutons: [{ nom: 'Reprendre', fort: true, large: true }, { nom: 'Recommencer', detail: pa.m === 't' ? 'Ce tableau' : 'À zéro' }, { nom: 'Options' }, { nom: 'Comment jouer' }, { nom: 'L\'accueil', detail: 'Ta partie est gardée' }, { nom: 'Changer de joueur' }, { nom: 'Quitter', detail: 'Mes jeux' }] }).then(function (i) {
      if (i <= 0) return;
      if (i === 1) E.panneau({ titre: 'On recommence ?', colonnes: 2, boutons: [{ nom: 'Non', fort: true }, { nom: 'Oui' }] }).then(function (o) {
        if (o !== 1) return pause();
        M.finir('arrêté');
        jouer(pa.m, true, pa.n);
      });
      else if (i === 2) options().then(pause);
      else if (i === 3) comment().then(pause);
      else {
        M.finir('arrêté');
        if (i === 4) accueil();
        else if (i === 5) quiJoue();
        else window.close();
      }
    });
  }

  // Ce qui est écrit autour de la grille
  function afficher() {
    var a = document.getElementById('jeu'), b, n, x;
    sale = true;
    if (!a || !pa) return;
    if (pa.m === 't') {
      n = R.tableau(pa.n).etoiles;
      x = ETOILE + '<span>' + (n - R.etoiles(pa.g)) + ' sur ' + n + '</span>';
      b = 'Tableau ' + nombre(pa.n);
    } else {
      x = '<span>' + nombre(pa.score) + '</span>';
      b = pa.avant ? 'Record ' + nombre(Math.max(pa.avant, pa.score)) : R.MODES[pa.m].nom;
    }
    if (montre !== x + b) {
      a.querySelector('#but').innerHTML = x;
      a.querySelector('#niv').textContent = b;
      montre = x + b;
    }
    [].forEach.call(a.querySelectorAll('#bac div'), function (e, i) {
      e.classList.toggle('libre', !pa.t[i]);
      e.classList.toggle('pris', choisi === i && !!pa.t[i]);
    });
    b = a.querySelector('#cote');
    if (b) {
      b.classList.toggle('pleine', !!pa.cote);
      b.classList.toggle('pris', choisi === 3 && !!pa.cote);
    }
    b = a.querySelector('[data-x=annuler]');
    n = restant();
    b.querySelector('span').innerHTML = 'Annuler' + (n < 100 ? ' <small>(' + Math.max(0, n) + ')</small>' : '');
    b.classList.toggle('eteint', !pa.pas.length || n < 1);
  }

  // Chaque image. On ne redessine que si quelque chose bouge : la batterie dure plus longtemps
  function battre(d) {
    if (!Z || !pa || ecran !== 'jeu') return;
    S.avancer();
    if (M.fige()) return;
    temps += d * (robot ? robot.vitesse : 1);
    for (var g = 0, l; g < 60; g++) {
      l = taches.filter(function (t) { return t[0] <= temps; }).sort(function (a, b) { return a[0] - b[0]; })[0];
      if (!l) break;
      taches.splice(taches.indexOf(l), 1);
      l[1]();
      if (ecran !== 'jeu' || !pa) return;
    }
    secousse = Math.max(0, secousse - d);
    eclats = eclats.filter(function (e) {
      e.vy += Z.u * 14 * d;
      e.x += e.vx * d;
      e.y += e.vy * d;
      return temps < e.n + e.d;
    });
    var anime = eclats.length || restes.length || textes.length || retours.length || main || conseil || secousse || temps - arrive < 0.5 || pose && temps - pose.n < 0.3 || devoile && temps - devoile < 1.3 || montrerGeste() || classe() && pa.etat === 'joue';
    restes = restes.filter(function (r) { return temps < r.n + 0.32; });
    textes = textes.filter(function (t) { return temps < t.n + t.d; });
    retours = retours.filter(function (r) { return temps < r.n + 0.16; });
    if (anime || sale) dessiner();
    sale = !!anime;
  }
  /** Toute première partie, rien ne se passe : un doigt montre le geste. */
  function montrerGeste() { return pa.etat === 'joue' && !fiche.poses && !pa.poses && !main && choisi < 0 && !classe() && !robot && temps - dernierGeste > 1.2; }
  function dessiner() {
    var g = Z.c, u = Z.u, k, r, c, v, q, p, f, i, x, y, t, apercu = null, j, lueur = 0.5 + 0.5 * Math.sin(temps * 5), bat = E.haut().e.id === 'jeu';
    g.setTransform(Z.dpr, 0, 0, Z.dpr, 0, 0);
    g.clearRect(0, 0, Z.l, Z.h);
    if (secousse) g.translate(Math.sin(temps * 70) * secousse * u * 0.3, Math.cos(temps * 61) * secousse * u * 0.3);
    D.arrondi(g, Z.fond.x, Z.fond.y, Z.fond.l, Z.fond.l, u * 0.3);
    g.fillStyle = '#0f4450';
    g.fill();
    // Les cases vides, ou le morceau d'image découvert
    var clair = devoile ? Math.min(1, (temps - devoile) / 0.9) : 0;
    for (r = 0; r < 8; r++) for (c = 0; c < 8; c++) {
      x = X(c);
      y = Y(r);
      if (image && pa.vu && pa.vu[r] >> c & 1) {
        q = image.width / 8;
        t = u * 0.045 * (1 - clair);
        g.drawImage(image, c * q, r * q, q, q, x + t, y + t, u - 2 * t + 0.5 * clair, u - 2 * t + 0.5 * clair);
        if (clair < 1) {
          g.fillStyle = 'rgba(15,68,80,' + 0.5 * (1 - clair) + ')';
          g.fillRect(x + t, y + t, u - 2 * t, u - 2 * t);
        }
      } else {
        D.arrondi(g, x + u * 0.05, y + u * 0.05, u * 0.9, u * 0.9, u * 0.15);
        g.fillStyle = '#1e5865';
        g.fill();
      }
    }
    // Où la pièce tomberait
    if (main && main.parti && main.cible) apercu = { p: piece(main.i), r: main.cible[0], c: main.cible[1] };
    else if (conseil && piece(conseil.i)) apercu = { p: piece(conseil.i), r: conseil.r, c: conseil.c, or: true };
    var bouge = bat && classe() && pa.etat === 'joue' && choisi >= 0 && piece(choisi);
    if (bouge) apercu = { p: piece(choisi), r: curseur.r, c: curseur.c, or: conseil && conseil.i === choisi && conseil.r === curseur.r && conseil.c === curseur.c, bouge: true, non: !R.tient(pa.g, piece(choisi), curseur.r, curseur.c) };
    var pleines = {}, grille = pa.g, px = u * Z.dpr;
    if (apercu && !apercu.non) {
      q = R.pleines(R.avec(pa.g, apercu.p, apercu.r, apercu.c));
      q.rangs.forEach(function (a) { for (k = 0; k < 8; k++) pleines[a * 8 + k] = 1; });
      q.colonnes.forEach(function (a) { for (k = 0; k < 8; k++) pleines[k * 8 + a] = 1; });
    }
    for (k = 0; k < 64; k++) if (grille[k]) {
      t = 1;
      if (pose && pose.cases.indexOf(k) >= 0) {
        j = (temps - pose.n) / 0.2;
        if (j < 1) t = 1 + Math.sin(j * Math.PI) * 0.12;
      }
      q = D.image(grille[k], px);
      g.drawImage(q, X(k & 7) + u * (1 - t) / 2, Y(k >> 3) + u * (1 - t) / 2, u * t, u * t);
    }
    function cadre(a, b, couleur, large, tirets) {
      D.arrondi(g, X(b) + u * 0.06, Y(a) + u * 0.06, u * 0.88, u * 0.88, u * 0.16);
      g.strokeStyle = couleur;
      g.lineWidth = u * large;
      if (tirets) g.setLineDash([u * 0.16, u * 0.1]);
      g.stroke();
      g.setLineDash([]);
    }
    if (apercu) {
      f = R.FORMES[apercu.p.f];
      f.cases.forEach(function (z) {
        var a = apercu.r + z[0], b = apercu.c + z[1];
        if (apercu.bouge) {
          g.globalAlpha = apercu.non ? 0.6 : 0.92;
          g.drawImage(D.image(apercu.p.c, px), X(b) + u * 0.02, Y(a) - u * 0.06, u * 0.96, u * 0.96);
          g.globalAlpha = 1;
          cadre(a, b, apercu.non ? '#ff9c8c' : apercu.or ? '#ffd84a' : '#fff', 0.09, apercu.non);
        } else {
          g.globalAlpha = apercu.or ? 0.35 + lueur * 0.3 : 0.55;
          g.drawImage(D.image(apercu.p.c, px), X(b), Y(a), u, u);
          g.globalAlpha = 1;
          cadre(a, b, apercu.or ? '#ffd84a' : '#fff', apercu.or ? 0.1 : 0.05, true);
        }
      });
      Object.keys(pleines).forEach(function (a) { cadre(a >> 3, a & 7, '#ffe48a', 0.07); });
    }
    restes.forEach(function (z) {
      var a = Math.max(0, (temps - z.n) / 0.32), e = a < 0.3 ? 1 + a * 0.5 : Math.max(0, 1.15 * (1 - (a - 0.3) / 0.7));
      g.globalAlpha = Math.max(0, 1 - a * a);
      if (e > 0) g.drawImage(D.image(z.v, px), X(z.c) + u * (1 - e) / 2, Y(z.r) + u * (1 - e) / 2, u * e, u * e);
      g.globalAlpha = 1;
    });
    function dessin(p, x, y, t, alpha) {
      g.globalAlpha = alpha;
      R.FORMES[p.f].cases.forEach(function (z) { g.drawImage(D.image(p.c, t * Z.dpr), x + z[1] * t, y + z[0] * t, t, t); });
      g.globalAlpha = 1;
    }
    for (i = 0; i < 4; i++) {
      p = Z.cases[i] && piece(i);
      if (!p || main && main.parti && main.i === i || retours.some(function (z) { return z.i === i; })) continue;
      q = rangee(i);
      f = R.FORMES[p.f];
      t = i < 3 ? Math.max(0, Math.min(1, (temps - arrive - i * 0.07) / 0.22)) : 1;
      t = t < 1 ? t * (1.25 - 0.25 * t) : 1;
      if (conseil && conseil.i === i && !classe()) t *= 1 + lueur * 0.06;
      // Une pièce qui ne tient nulle part est pâle
      dessin(p, q.x + f.l * q.t * (1 - t) / 2, q.y + f.h * q.t * (1 - t) / 2, q.t * t, pa.etat === 'fini' ? 0.4 : R.aPlace(pa.g, p) ? 1 : 0.32);
    }
    retours.forEach(function (z) {
      var a = Math.min(1, (temps - z.n) / 0.16), e = 1 - (1 - a) * (1 - a), w = piece(z.i);
      if (w) dessin(w, z.x + (z.vx - z.x) * e, z.y + (z.vy - z.y) * e, u + (z.t - u) * e, 1);
    });
    if (main && main.parti && piece(main.i)) {
      p = piece(main.i);
      if (main.garage) {
        D.arrondi(g, Z.cases[3].x, Z.cases[3].y, Z.cases[3].l, Z.cases[3].h, 20);
        g.strokeStyle = '#f2b01e';
        g.lineWidth = 5;
        g.stroke();
      }
      g.save();
      g.shadowColor = 'rgba(5,30,38,.5)';
      g.shadowBlur = u * 0.3;
      g.shadowOffsetY = u * 0.14;
      dessin(p, main.x, main.y, u, 1);
      g.restore();
    }
    if (montrerGeste()) geste(g, u);
    eclats.forEach(function (z) {
      var w = (temps - z.n) / z.d;
      g.globalAlpha = Math.max(0, 1 - w);
      g.fillStyle = z.c;
      g.fillRect(z.x - z.r, z.y - z.r, z.r * 2, z.r * 2);
    });
    g.globalAlpha = 1;
    ecrire(g, u);
  }
  function geste(g, u) {
    var v = (temps - dernierGeste) % 2.6 / 2.6, e = Math.max(0, Math.min(1, (v - 0.2) / 0.5)), q = R.choisir(pa.g, [pa.t[0]], 2, Math.random) || { r: 3, c: 3 }, a = rangee(0), f = R.FORMES[pa.t[0].f], t, x, y;
    e = e * e * (3 - 2 * e);
    t = a.t + (u - a.t) * Math.min(1, e * 3);
    x = a.x + (X(q.c) - a.x) * e;
    y = a.y + (Y(q.r) - a.y) * e;
    g.globalAlpha = v > 0.9 ? (1 - v) * 10 : 0.85;
    f.cases.forEach(function (z) { g.drawImage(D.image(pa.t[0].c, t * Z.dpr), x + z[1] * t, y + z[0] * t, t, t); });
    x += f.l * t / 2;
    y += f.h * t + u * 0.5 * e;
    g.beginPath();
    g.arc(x, y, u * 0.34, 0, 6.3);
    g.fillStyle = '#fff';
    g.fill();
    g.lineWidth = u * 0.1;
    g.strokeStyle = '#c8432c';
    g.stroke();
    g.globalAlpha = 1;
  }
  function ecrire(g, u) {
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    textes.forEach(function (z) {
      if (temps < z.n) return;
      var v = (temps - z.n) / z.d, e = Math.min(1, v * 8), t = z.px, large, max = Z.fond.l - 16;
      g.font = '800 ' + t + 'px Baloo,Arial,sans-serif';
      large = g.measureText(z.t).width;
      if (large > max) {
        t *= max / large;
        g.font = '800 ' + t + 'px Baloo,Arial,sans-serif';
        large = max;
      }
      g.globalAlpha = Math.min(1, (1 - v) * 4);
      g.save();
      g.translate(Math.max(Z.fond.x + large / 2 + 6, Math.min(Z.fond.x + Z.fond.l - large / 2 - 6, z.x)), z.y - v * u * (z.dit ? 0.3 : 1));
      g.scale(e, e);
      g.lineWidth = t * 0.26;
      g.strokeStyle = '#0f4450';
      g.strokeText(z.t, 0, 0);
      g.fillStyle = z.dit ? '#fff' : '#ffe48a';
      g.fillText(z.t, 0, 0);
      g.restore();
    });
    g.globalAlpha = 1;
  }

  // Explications : titre, texte, dessin de grille, rangée qui brille
  var LECONS = {
    poser: ['Glisse une pièce', 'Pose-la où tu veux dans la grille. On ne peut pas la tourner.', ['...bb...', '...bb...', 'rr.....v']],
    ligne: ['Une ligne pleine s\'en va', 'Une rangée ou une colonne entière disparaît. Deux d\'un coup : bien plus de points.', ['....jj..', 'rrbbjvvp', 'r.......'], 1],
    toucher: ['Plus facile encore', 'Touche une pièce, puis touche la grille : elle se pose au plus près.', ['........', '..pp....', '..pp....']],
    cote: ['De côté', 'Une pièce gêne ? Glisse-la sur « De côté ». Tu la reprends quand tu veux.', ['.r.', '.r.', '.rr']],
    aide: ['Annuler, ou une idée', '« Annuler » reprend ton dernier coup. « Une idée » montre une bonne place, autant de fois que tu veux.', ['vv....', '.vv...']],
    etoile: ['Ramasse les étoiles', 'Fais partir leurs lignes. Chaque case libérée découvre un morceau de l\'image cachée.', ['r.......', 'rrFbbvvE', '..jj....'], 1],
    glace: ['La glace', 'La première ligne casse la glace. La deuxième emporte le carreau.', ['........', 'rrbGGvvj', '........'], 1],
    galet: ['Le galet', 'Il compte dans la ligne, mais il reste là. Joue avec lui.', ['........', 'rrbbKvvj', '........'], 1],
    oursin: ['L\'oursin', 'Quand sa ligne part, il fait sauter toutes les cases autour de lui.', ['..jjj...', 'rrbOvvvj', '..bbr...'], 1],
    manette: ['À la manette', 'Croix : déplacer la pièce. A : poser. X : changer de pièce. Y : de côté. B : annuler. L ou R : une idée. Start : pause.', ['..b..', '.bbb.']]
  };
  function lecon(k, o) {
    var n = LECONS[k];
    return E.panneau(Object.assign({ classe: 'lecon', titre: n[0], haut: '<div class="exemple"></div><p>' + E.lier(n[1]) + '</p>', pret: function (v) { v.querySelector('.exemple').appendChild(D.scene(n[2], Math.min(44, innerWidth * 0.1, innerHeight * 0.075), n[3])); } }, o));
  }
  function nouveaute() {
    var k = pa.m === 't' ? R.NOUVEAUTES[pa.n] : '';
    if (!k || fiche.vus[k] || robot) return;
    fiche.vus[k] = 1;
    sauver();
    lecon(k, { retour: false, boutons: [{ nom: 'Jouer', fort: true }] });
  }
  function comment() {
    var l = Object.keys(LECONS);
    function page(k) {
      return lecon(l[k], { colonnes: 2, choisi: 1, boutons: [{ nom: k ? 'Avant' : 'Fermer' }, { nom: k < l.length - 1 ? 'Suite' : 'Compris !', fort: true }], bas: (k + 1) + ' sur ' + l.length }).then(function (i) {
        if (i === 1 && k < l.length - 1) return page(k + 1);
        if (i === 0 && k) return page(k - 1);
      });
    }
    return page(0);
  }
  function options() {
    var r = fiche.reglages;
    return E.panneau({ id: 'options', titre: 'Options', colonnes: 2, boutons: [{ nom: 'Les bruits', detail: r.sons ? 'Oui' : 'Non' }, { nom: 'La musique', detail: r.musique ? 'Oui' : 'Non' }, { nom: 'Garder une copie', detail: 'De toutes les parties' }, { nom: 'Effacer', detail: 'Mes parties' }], rester: function (i, b) {
      if (i > 1) return false;
      var k = i ? 'musique' : 'sons';
      r[k] = !r[k];
      b.querySelector('small').textContent = r[k] ? 'Oui' : 'Non';
      regler();
      sauver();
      return true;
    } }).then(function (i) {
      if (i === 2) return copie().then(options);
      if (i === 3) return effacer();
    });
  }
  function copie() {
    return E.panneau({ titre: 'Garder une copie', haut: '<p>Un petit fichier avec toutes les parties de cet appareil.</p>', boutons: [{ nom: 'Enregistrer le fichier', fort: true }, { nom: 'Reprendre un fichier', detail: 'Tout est réuni, rien n\'est effacé' }] }).then(function (i) {
      var a;
      if (i === 0) {
        a = E.creer('a', { href: URL.createObjectURL(new Blob([JSON.stringify(donnees)], { type: 'application/json' })), download: 'Mosaique_' + new Date().toISOString().slice(0, 10) + '.json' }, document.body);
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
      if (!b || !(b.niveau > 0) || !Array.isArray(b.records) || typeof b.etoiles !== 'object') return;
      if (!a) {
        donnees.emplacements[k] = Object.assign(neuve(b.nom), b);
        return;
      }
      ['niveau', 'lignes', 'poses', 'suite'].forEach(function (c) { a[c] = Math.max(a[c] || 0, b[c] || 0); });
      a.records = a.records.map(function (x, i) { return Math.max(x, b.records[i] || 0); });
      Object.keys(b.etoiles).forEach(function (n) { a.etoiles[n] = Math.max(a.etoiles[n] || 0, b.etoiles[n]); });
      Object.keys(b.encours || {}).forEach(function (n) { if (!a.encours[n]) a.encours[n] = b.encours[n]; });
      a.vus = Object.assign({}, a.vus, b.vus);
    });
    sauver();
    return true;
  }
  function effacer() {
    return E.panneau({ titre: 'Tout effacer pour ' + E.echapper(joueur.nom) + ' ?', haut: '<p>Les parties, les records et les images. C\'est définitif.</p>', colonnes: 2, boutons: [{ nom: 'Non', fort: true }, { nom: 'Oui, effacer' }] }).then(function (i) {
      if (i !== 1) return options();
      return M.nommer({ titre: 'Le code ?', bouton: 'Effacer', refus: function (t) { return t === '0000' ? '' : 'Ce n\'est pas le bon code.'; } }).then(function (t) {
        if (t !== '0000') return options();
        donnees.emplacements[joueur.id] = Object.assign(neuve(joueur.nom), { reglages: fiche.reglages });
        pa = null;
        entrer(joueur.id, joueur.nom);
        sauver();
        accueil();
        return new Promise(function () { ecran = 'accueil'; });
      });
    });
  }

  /**
   * Robot : joue comme un joueur de ce niveau. Aucune sauvegarde n'est touchée.
   * o : { niveau: 0 débutant, 1 moyen, 2 expert ; parties: [0, 1, 2 ou 't:12'] ; nombre ; vitesse ; max: pièces par partie en Tranquille }
   */
  window.MosaiqueJeu = {
    version: J.VERSION,
    etat: function () { return { ecran: ecran, partie: pa, choisi: choisi, curseur: curseur, conseil: conseil, main: main, fiche: fiche, joueur: joueur, robot: robot, Z: Z }; },
    robot: function (o) {
      o = o || {};
      var force = o.niveau === undefined ? 2 : o.niveau, l = o.parties || ['t:1', 0, 't:6', 1, 't:12', 2, 't:18', 1], rang = 0, vite = !!o.vitesse;
      robot = { finies: [], journal: !vite, vitesse: o.vitesse || 1, suite: function (x) {
        robot.finies.push(x);
        setTimeout(partir, vite ? 0 : 1800);
      } };
      if (!joueur) entrer('robot', 'Robot');
      fiche = Object.assign(neuve('Robot'), { niveau: 999, reglages: Object.assign({}, REGLAGES) });
      function partir() {
        if (o.nombre && robot.finies.length >= o.nombre) {
          robot.arret = true;
          return;
        }
        var x = l[rang++ % l.length];
        if (x === +x) jouer(x, true);
        else jouer('t', true, +x.slice(2));
      }
      function reflechir() {
        if (robot.arret) return;
        setTimeout(reflechir, vite ? 8 : [1500, 1000, 700][force]);
        if (!pa || pa.etat !== 'joue' || main || M.fige() || E.haut().e.id !== 'jeu') return;
        if (pa.m === 0 && pa.poses >= (o.max || 60)) return finir();
        var q = R.choisir(pa.g, pa.t.concat(pa.cote), force, Math.random);
        if (q) poser(q.i, q.r, q.c);
        else if (pa.t.some(Boolean) && !pa.cote) deCote([0, 1, 2].filter(function (i) { return pa.t[i]; })[0]);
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
  function partir() { if (pa && ecran === 'jeu' && pa.etat === 'joue') garder(); }
  window.addEventListener('pagehide', partir);
  document.addEventListener('visibilitychange', function () { if (document.hidden) partir(); });
  Promise.race([document.fonts ? Promise.all([document.fonts.load('800 30px Baloo'), document.fonts.load('800 20px Nunito')]) : Promise.resolve(), new Promise(function (r) { setTimeout(r, 2500); })]).then(demarrer, demarrer);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () { J.sansReseau = true; });
})();
