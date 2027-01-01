/**
 * 6_Jeu - v1.3 - 01/01/2027
 * Le jeu : joueurs, grilles en cours, stylo, petites notes, essai au crayon gris, aide expliquée, résultats, impression.
 * Sauvegarde : { version: 2, emplacements: { "lenny": { modifie, nom, partie, encours: [grille], finies: [résultat], jours: { "2027-01-01": secondes }, reglages } } }
 * Une grille : { cle, depart, solution, niveau, jour, source, v: chiffres, g: gris ou non, n: petites notes, e: écartés par l'aide, t: chiffres déjà essayés puis gommés, temps, erreurs, idees, essais, histo, rang, vue }
 */
(function () {
  var J = window.Sudoku, G = J.Grille, S = J.Son, P = J.Papier, E = J.Ecran, M = window.MesJeux, app = document.getElementById('app');
  J.VERSION = '1.3';
  J.versions['6_Jeu'] = '1.3';
  var CLE = 'sudoku:sauvegardes', RESERVE = 'sudoku:reserve', INACTIF = 180;
  var joueur = null, fiche = null, grille = null, mode = 'stylo', ici = 40, foyer = null, ecran = '', plateau = null, idee = null, tour = null, montre = [], verrou = 0, touche = 0, robot = null, fermerJeu = null, ouvrier = null, attendus = {}, compteur = 0, tempsDit = 0, menu = null;
  var donnees = lire(CLE);
  if (!donnees || !donnees.emplacements) donnees = { version: 2, emplacements: {} };

  // Sauvegarde
  function lire(cle) {
    try {
      var m = JSON.parse(localStorage.getItem(cle));
      return m && typeof m === 'object' ? m : null;
    } catch (e) { return null; }
  }
  function ecrire(cle, quoi) {
    if (robot) return;
    try { localStorage.setItem(cle, JSON.stringify(quoi)); } catch (e) { J.sansGarde = true; }
  }
  function sauver() {
    if (!fiche) return;
    fiche.modifie = new Date().toISOString();
    ecrire(CLE, donnees);
  }
  var REGLAGES = { erreurs: 'demande', ranger: true, coince: true, chrono: true, sons: true, nuit: false, gros: false, dabord: 'case', niveau: 1, papier: { niveau: 3, nombre: 4, parPage: 2, solutions: true } };
  function entrer(id, nom) {
    M.retenirJoueur(id, nom);
    joueur = { id: id, nom: nom };
    fiche = donnees.emplacements[id] = Object.assign({ modifie: '', nom: nom, partie: 'Partie 1', encours: [], finies: [], jours: {}, reglages: {} }, donnees.emplacements[id]);
    fiche.reglages = Object.assign({}, REGLAGES, fiche.reglages);
    regler();
  }
  function regler() {
    var r = fiche ? fiche.reglages : REGLAGES, h = document.documentElement;
    h.classList.toggle('nuit', !!r.nuit);
    h.classList.toggle('gros', !!r.gros);
    document.querySelector('meta[name=theme-color]').content = r.nuit ? '#0c2a33' : '#ddeff0';
    S.regler(!r.sons);
  }

  // Grilles neuves : fabriquées à côté, et deux d'avance par niveau pour commencer tout de suite
  function demanderGrille(m) {
    return new Promise(function (ok) {
      function ici2() {
        setTimeout(function () { ok(m.type === 'jour' ? G.duJour(new Date(m.an, m.mois, m.jour)) : G.fabriquer(m.niveau, m.graine)); }, 30);
      }
      if (!ouvrier) return ici2();
      var id = ++compteur;
      attendus[id] = function (r) {
        delete attendus[id];
        if (r && !r.erreur) ok(r);
        else ici2();
      };
      ouvrier.postMessage(Object.assign({ id: id }, m));
    });
  }
  function graine() { return Math.floor(Math.random() * 4294967296); }
  function neuve(niveau) {
    var r = lire(RESERVE) || {}, l = r[niveau] || [], x = l.shift();
    if (!x || robot) return demanderGrille({ niveau: niveau, graine: graine() });
    r[niveau] = l;
    ecrire(RESERVE, r);
    setTimeout(remplirReserve, 1500);
    return Promise.resolve({ depart: G.decoder(x.d), solution: G.decoder(x.s), niveau: niveau });
  }
  var remplit = false;
  function remplirReserve() {
    if (remplit || robot || !ouvrier) return;
    var r = lire(RESERVE) || {}, manque = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter(function (n) { return (r[n] || []).length < 2; })[0];
    if (!manque) return;
    remplit = true;
    demanderGrille({ niveau: manque, graine: graine() }).then(function (g) {
      remplit = false;
      if (!g) return;
      r = lire(RESERVE) || {};
      (r[manque] = r[manque] || []).push({ d: G.coder(g.depart), s: G.coder(g.solution) });
      ecrire(RESERVE, r);
      setTimeout(remplirReserve, 250);
    });
  }

  function vide(x) { return Array.from({ length: 81 }, function () { return x; }); }
  function faireGrille(x) {
    var g = { cle: Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36), depart: G.coder(x.depart), solution: G.coder(x.solution), niveau: x.niveau, v: x.depart.slice(), g: vide(0), n: vide(0), e: vide(0), t: vide(0), temps: 0, erreurs: 0, idees: 0, essais: 0, verifs: 0, histo: [], rang: 0, date: new Date().toISOString() };
    if (x.jour) g.jour = x.jour;
    if (x.source) g.source = x.source;
    return g;
  }
  function fixe(k) { return grille.depart[k] !== '.'; }
  function bonne(k) { return +grille.solution[k]; }
  function nomNiveau(n) { return 'Niveau ' + n + ', ' + G.NIVEAUX[n - 1].nom; }
  function titreGrille(g) { return g.source ? (g.source === 'lien' ? 'Grille reçue' : 'Ma grille') : g.jour ? 'Grille du jour' : 'Niveau ' + g.niveau; }
  function reste(g) { return g.v.filter(function (x) { return !x; }).length; }

  // Accueil
  function vider() {
    if (fermerJeu) fermerJeu();
    if (menu) menu();
    fermerJeu = menu = null;
    grille = idee = null;
    app.innerHTML = '';
  }
  function jourDe(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function accueil() {
    vider();
    ecran = 'accueil';
    var l = fiche.encours.slice().sort(function (a, b) { return b.date < a.date ? -1 : 1; }), auj = jourDe(new Date()), fait = fiche.jours[auj], conseille = fiche.reglages.niveau;
    var a = E.creer('main', { id: 'accueil' }, app), h = '<header><h1>Sudoku</h1><button type="button" class="nom" data-x="joueur">' + E.icone('joueur') + '<span>' + E.echapper(joueur.nom) + '</span></button></header><div class="haut">';
    if (l[0]) h += '<button type="button" class="bt fort reprendre" data-x="reprendre"><span>Reprendre ma grille<small>' + titreGrille(l[0]) + ', encore ' + reste(l[0]) + (reste(l[0]) > 1 ? ' cases' : ' case') + '</small></span></button>';
    h += '<div class="paire"><button type="button" class="bt jour" data-x="jour">' + E.icone('jour') + '<span>Grille du jour<small>' + (fait ? 'Faite en ' + E.minutes(fait) : 'Niveau ' + G.JOURS[new Date().getDay()]) + '</small></span></button>';
    h += l.length ? '<button type="button" class="bt" data-x="encours">' + '<span>Mes grilles<small>' + l.length + ' en cours</small></span></button>' : '';
    h += '</div></div><section><h2>Nouvelle grille</h2><div class="niveaux">' + G.NIVEAUX.map(function (n, i) { return '<button type="button" class="niveau n' + (i < 3 ? 1 : i < 7 ? 2 : 3) + (i + 1 === conseille ? ' conseille' : '') + '" data-n="' + (i + 1) + '"><b>' + (i + 1) + '</b><span>' + n.nom + '</span></button>'; }).join('') + '</div></section><nav>';
    [['imprimer', 'Imprimer'], ['resultats', 'Résultats'], ['plus', 'Plus']].forEach(function (x) { h += '<button type="button" class="bt petit" data-x="' + x[0] + '">' + E.icone(x[0]) + '<span>' + x[1] + '</span></button>'; });
    a.innerHTML = h + '</nav>';
    a.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      S.effet('oui');
      if (b.dataset.n) return commencer(+b.dataset.n);
      ({ joueur: quiJoue, reprendre: function () { ouvrir(l[0]); }, jour: grilleDuJour, encours: function () { mesGrilles(); }, imprimer: papier, resultats: function () { resultats(0); }, plus: plus })[b.dataset.x]();
    });
    menu = E.activer(a, { choisi: a.querySelector('[data-x=reprendre]') || a.querySelector('.conseille'), retour: quitter });
    setTimeout(remplirReserve, 1200);
  }
  function quitter() {
    E.panneau({ titre: 'On arrête ?', haut: '<p>Tes grilles sont gardées.</p>', boutons: [{ nom: 'Rester', fort: true }, { nom: 'Mes jeux', detail: 'Changer de jeu' }] }).then(function (i) { if (i === 1) { sauver(); window.close(); } });
  }
  function quiJoue() {
    var d = M.dernierJoueur(), l = M.JOUEURS.slice();
    if (d.invite) l.push({ id: M.idJoueur(d.invite), nom: d.invite });
    // Les prénoms déjà venus jouer ici d'abord
    Object.keys(donnees.emplacements).forEach(function (k) { if (/^invite-/.test(k) && !l.some(function (j) { return j.id === k; })) l.push({ id: k, nom: donnees.emplacements[k].nom }); });
    l.sort(function (a, b) { return (b.id === d.id) - (a.id === d.id); });
    M.demander({ titre: 'Qui joue ?', choix: l.map(function (j) {
      var f = donnees.emplacements[j.id], n = f ? f.finies.length : 0;
      return { nom: j.nom, detail: n ? n + (n > 1 ? ' grilles finies' : ' grille finie') : f && f.encours.length ? 'Une grille en cours' : 'Première fois' };
    }).concat({ nom: 'Quelqu\'un d\'autre', detail: 'Écris ton prénom' }), colonnes: 2, choisi: 0 }).then(function (i) {
      if (i < 0) return joueur ? accueil() : quiJoue();
      if (l[i]) {
        entrer(l[i].id, l[i].nom);
        return arrivee();
      }
      M.nommer({}).then(function (nom) {
        if (nom === null) return quiJoue();
        entrer(M.idJoueur(nom), nom);
        arrivee();
      });
    });
  }
  /** Une grille reçue par un lien s'ouvre tout de suite, sinon l'accueil. */
  function arrivee() {
    var m = /#g=([0-9.]{81})/.exec(location.hash), r, a;
    if (!m) return accueil();
    history.replaceState(null, '', location.pathname);
    r = G.resoudre(G.decoder(m[1]));
    if (r.nombre !== 1) return accueil();
    a = G.niveauDe(G.analyser(G.decoder(m[1])));
    ajouter({ depart: G.decoder(m[1]), solution: r.solution, niveau: a || 10, source: 'lien' });
  }
  function plus() {
    E.panneau({ titre: 'Plus', colonnes: 2, boutons: [{ nom: 'Comment jouer' }, { nom: 'Options' }, { nom: 'Saisir une grille', detail: 'Celle du journal' }, { nom: 'Changer de joueur' }, { nom: 'Quitter', detail: 'Retour à Mes jeux', large: true }] }).then(function (i) {
      if (i === 0) comment().then(plus);
      else if (i === 1) options().then(plus);
      else if (i === 2) saisie();
      else if (i === 3) quiJoue();
      else if (i === 4) quitter();
    });
  }
  function ilYA(date) {
    var a = new Date(date), b = new Date(), n = Math.round((new Date(b.getFullYear(), b.getMonth(), b.getDate()) - new Date(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
    return !(n > 0) ? 'Aujourd\'hui' : n === 1 ? 'Hier' : n < 60 ? 'Il y a ' + n + ' jours' : 'Il y a ' + Math.round(n / 30) + ' mois';
  }
  /**
   * Les grilles commencées, six par page, la plus récente en premier.
   * @param {number} [page] À partir de 0
   * @param {Object[]} [choix] Grilles cochées : on est en train d'effacer
   * @param {string} [vise] Bouton choisi à l'ouverture
   */
  function mesGrilles(page, choix, vise) {
    var l = fiche.encours.slice().sort(function (a, b) { return b.date < a.date ? -1 : 1; }), pages = Math.ceil(l.length / 6), vues, suite, tous;
    if (!l.length) return accueil();
    page = ((page || 0) + pages) % pages;
    vues = l.slice(page * 6, page * 6 + 6);
    suite = choix ? [['tout', { nom: 'Tout choisir' }], ['effacer', { nom: 'Effacer', fort: true }]] : [['mode', { nom: 'Effacer des grilles', large: true }]];
    if (pages > 1) suite.push(['avant', { nom: 'Avant' }], ['apres', { nom: 'Après' }]);
    function cle(i) { return i < vues.length ? 'grille' : suite[i - vues.length][0]; }
    function montrer() {
      vues.forEach(function (g, i) {
        tous[i].classList.toggle('coche', choix.indexOf(g) >= 0);
        tous[i].setAttribute('aria-pressed', choix.indexOf(g) >= 0);
      });
      tous[vues.length].querySelector('span').textContent = choix.length === l.length ? 'Ne rien choisir' : 'Tout choisir';
      tous[vues.length + 1].querySelector('span').textContent = 'Effacer' + (choix.length ? ' (' + choix.length + ')' : '');
      tous[vues.length + 1].classList.toggle('eteint', !choix.length);
    }
    E.panneau({
      id: 'mesgrilles', classe: choix ? 'choix' : '', titre: (choix ? 'Lesquelles effacer ?' : 'Mes grilles en cours') + (pages > 1 ? ' <small>' + (page + 1) + ' sur ' + pages + '</small>' : ''), colonnes: 2,
      choisi: Math.max(0, suite.findIndex(function (x) { return x[0] === vise; }) + (suite.some(function (x) { return x[0] === vise; }) ? vues.length : 0)),
      boutons: vues.map(function (g) { return { nom: g.jour ? 'Grille du ' + g.jour.slice(8) + '/' + g.jour.slice(5, 7) : titreGrille(g), detail: ilYA(g.date) + ', reste ' + reste(g) }; }).concat(suite.map(function (x) { return x[1]; })),
      pret: function (v, finir, b) {
        tous = b;
        if (choix) montrer();
      },
      rester: function (i) {
        if (!choix) return false;
        var c = cle(i), k = c === 'grille' ? choix.indexOf(vues[i]) : 0;
        if (c === 'grille') {
          if (k >= 0) choix.splice(k, 1);
          else choix.push(vues[i]);
        } else if (c === 'tout') choix = choix.length === l.length ? [] : l.slice();
        else return c === 'effacer' && !choix.length;
        montrer();
        return true;
      }
    }).then(function (i) {
      if (i < 0) return choix ? mesGrilles(page, null, 'mode') : accueil();
      var c = cle(i);
      if (c === 'grille') ouvrir(vues[i]);
      else if (c === 'mode') mesGrilles(page, []);
      else if (c === 'avant' || c === 'apres') mesGrilles(page + (c === 'avant' ? -1 : 1), choix, c);
      else effacerGrilles(choix, page);
    });
  }
  function effacerGrilles(choix, page) {
    var n = choix.length;
    E.panneau({ titre: n > 1 ? 'Effacer ' + n + ' grilles ?' : 'Effacer cette grille ?', haut: '<p>C\'est définitif. Tes résultats et tes records restent.</p>', colonnes: 2, boutons: [{ nom: 'Non', fort: true }, { nom: 'Oui, effacer' }] }).then(function (i) {
      if (i !== 1) return mesGrilles(page, choix);
      fiche.encours = fiche.encours.filter(function (g) { return choix.indexOf(g) < 0; });
      sauver();
      accueil();
      if (fiche.encours.length) mesGrilles(0);
    });
  }

  // Commencer, reprendre
  function attente(texte, p) {
    var v = E.creer('section', { className: 'voile attente', html: '<div class="boite"><p>' + texte + '</p></div>' }), t = setTimeout(function () { app.appendChild(v); }, 180), f = E.activer(v, {});
    return p.then(function (r) {
      clearTimeout(t);
      v.remove();
      f();
      return r;
    });
  }
  function commencer(niveau) {
    fiche.reglages.niveau = niveau;
    attente('Je prépare ta grille…', neuve(niveau)).then(function (r) { if (r) ajouter(r); });
  }
  function ajouter(r) {
    // Une grille jamais touchée ne vaut pas la peine d'être gardée
    fiche.encours = fiche.encours.filter(function (g) { return g.histo.length || g.jour === r.jour && r.jour; });
    var g = faireGrille(r);
    fiche.encours.push(g);
    ouvrir(g);
    return g;
  }
  function grilleDuJour() {
    var d = new Date(), c = jourDe(d);
    if (fiche.jours[c]) return calendrier();
    jouerJour(d);
  }
  function jouerJour(d) {
    var c = jourDe(d), deja = fiche.encours.filter(function (g) { return g.jour === c; })[0];
    if (deja) return ouvrir(deja);
    attente('Je prépare la grille du jour…', demanderGrille({ type: 'jour', an: d.getFullYear(), mois: d.getMonth(), jour: d.getDate() })).then(function (r) {
      if (!r) return;
      r.jour = c;
      ajouter(r);
    });
  }
  function calendrier(recul) {
    recul = recul || 0;
    var auj = new Date(), m = new Date(auj.getFullYear(), auj.getMonth() - recul, 1), n = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate(), debut = (m.getDay() + 6) % 7, h = '', fait = 0;
    for (var i = 1; i <= n; i++) {
      var d = new Date(m.getFullYear(), m.getMonth(), i), c = jourDe(d), t = fiche.jours[c];
      if (t) fait++;
      h += '<button type="button" data-j="' + i + '"' + (d > auj ? ' disabled' : '') + ' class="' + (t ? 'fait' : '') + (c === jourDe(auj) ? ' auj' : '') + '"' + (i === 1 ? ' style="grid-column-start:' + (debut + 1) + '"' : '') + '>' + i + '</button>';
    }
    E.panneau({ id: 'calendrier', titre: m.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }), haut: '<p>' + (fait ? fait + (fait > 1 ? ' grilles du jour finies' : ' grille du jour finie') : 'Touche un jour pour jouer sa grille') + '</p><div class="mois"><i>L</i><i>M</i><i>M</i><i>J</i><i>V</i><i>S</i><i>D</i>' + h + '</div>', colonnes: 2, choisi: 0, boutons: [{ nom: 'Mois d\'avant' }, { nom: recul ? 'Mois d\'après' : 'Fermer' }], pret: function (v, finir) {
      v.querySelector('.mois').addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b) return;
        finir(-2);
        var d2 = new Date(m.getFullYear(), m.getMonth(), +b.dataset.j);
        if (fiche.jours[jourDe(d2)]) E.panneau({ titre: 'Déjà finie', haut: '<p>En ' + E.minutes(fiche.jours[jourDe(d2)]) + '.</p>', boutons: [{ nom: 'La refaire' }, { nom: 'Retour', fort: true }], choisi: 1 }).then(function (i) {
          if (i) calendrier(recul);
          else jouerJour(d2);
        });
        else jouerJour(d2);
      });
      var a = v.querySelector('.auj:not(.fait)');
      if (a) E.viser(a);
    } }).then(function (i) {
      if (i === 0) calendrier(recul + 1);
      else if (i === 1 && recul) calendrier(recul - 1);
    });
  }

  // L'écran de jeu
  var MODES = [['stylo', 'Stylo'], ['notes', 'Notes'], ['essai', 'Essai']];
  function ouvrir(g) {
    vider();
    ecran = g.saisie ? 'saisie' : 'jeu';
    grille = g;
    if (!g.t) g.t = vide(0);
    mode = 'stylo';
    foyer = null;
    montre = [];
    verrou = 0;
    touche = 0;
    ici = g.v.indexOf(0) < 0 ? 40 : Math.max(0, g.v.indexOf(0));
    if (!g.saisie) g.date = new Date().toISOString();
    var a = E.creer('main', { id: 'jeu', className: g.saisie ? 'saisie' : '' }, app);
    a.innerHTML = '<header><button type="button" class="rond" data-x="pause" aria-label="Pause">' + E.icone('pause') + '</button><h1></h1><output id="chrono"></output></header><div id="plateau"></div><div id="cote"><div id="modes">' + MODES.map(function (m) { return '<button type="button" data-m="' + m[0] + '">' + E.icone(m[0]) + '<span>' + m[1] + '</span></button>'; }).join('') + '</div><p id="message" aria-live="polite"></p><div id="pave">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (d) { return '<button type="button" data-d="' + d + '"><b>' + d + '</b><small></small></button>'; }).join('') + '<button type="button" data-d="0" aria-label="Gommer">' + E.icone('gomme') + '<small>gommer</small></button></div><div id="outils"></div></div><div id="idee" hidden></div>';
    a.querySelector('h1').textContent = g.saisie ? 'Ta grille' : titreGrille(g);
    plateau = E.faireGrille(a.querySelector('#plateau'), toucherCase);
    a.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b || b.closest('#idee')) return;
      foyer = null;
      vivant();
      if (b.dataset.m) changerMode(b.dataset.m);
      else if (b.dataset.d) {
        var d = +b.dataset.d;
        // Le chiffre d'abord : il reste choisi, et chaque case touchée le reçoit
        if (d && fiche.reglages.dabord === 'chiffre' && !g.saisie) {
          verrou = verrou === d ? 0 : d;
          S.effet('choix');
          dessiner();
        } else if (d) saisir(d);
        else gommer();
      } else if (b.dataset.x) action(b.dataset.x);
    });
    fermerJeu = E.activer(a, { choisi: null, ordre: ordreJeu });
    E.viser(null);
    disposer();
    dessiner();
    dire(g.saisie ? 'Recopie les chiffres de ta grille' : g.histo.length ? '' : G.NIVEAUX[g.niveau - 1].detail, 5);
    if (!g.saisie) {
      M.commencer(titreGrille(g) + (g.jour || g.source ? ', niveau ' + g.niveau : ''), function () { return Math.round(100 * (1 - reste(g) / Math.max(1, g.depart.replace(/[^.]/g, '').length))) + ' %'; });
      sauver();
    }
  }
  /** La plus grande grille possible, et le reste autour : dessous en hauteur, à droite en largeur. */
  function disposer() {
    var a = document.getElementById('jeu'), l = innerWidth, h = innerHeight, c, debout = h > l * 1.05;
    if (!a) return;
    a.classList.toggle('debout', debout);
    c = debout ? Math.min(l - 20, h - (h < 720 ? 312 : Math.max(330, h * 0.43))) : Math.min(h - 16, l * 0.6);
    c = Math.floor((Math.max(200, Math.min(c, 1100)) - 6) / 9);
    a.style.setProperty('--c', c + 'px');
  }
  window.addEventListener('resize', function () { disposer(); });

  function vivant() { touche = 0; }
  function dire(t, s) {
    var m = document.getElementById('message');
    if (!m) return;
    m.innerHTML = E.lier(t || '');
    tempsDit = s || 4;
  }
  function gris() { return grille.g.some(function (x, k) { return x && grille.v[k]; }); }
  /** Petites notes visibles : un chiffre gris cache les mêmes autour de lui, sans les effacer. */
  function notesVues(k) {
    var n = grille.n[k];
    if (n && fiche.reglages.ranger) G.VOISINES[k].forEach(function (x) { if (grille.g[x] && grille.v[x]) n &= ~(1 << grille.v[x]); });
    return n;
  }
  function dessiner() {
    if (!grille || !plateau) return;
    if (idee) return dessinerIdee();
    var g = grille, r = fiche ? fiche.reglages : REGLAGES, chocs = G.conflits(g.v), d = verrou || g.v[ici], coince = null, debut = g.saisie ? -1 : departEssai(), l = [], k, compte = vide(0);
    if (!g.saisie && r.coince && gris() && !chocs.length) coince = impasse(g.v);
    for (k = 0; k < 81; k++) {
      var v = g.v[k], x = [];
      if (v) compte[v]++;
      if (v) x.push(g.g[k] ? 'gris' : !g.saisie && fixe(k) ? 'fixe' : 'stylo');
      if (!verrou && k !== ici && G.VOISINES[ici].indexOf(k) >= 0) x.push('voisine');
      if (d && v === d && k !== ici) x.push('pareil');
      if (chocs.indexOf(k) >= 0) x.push('choc');
      if (coince && coince.cases.indexOf(k) >= 0) x.push('morte');
      if (montre.indexOf(k) >= 0 || v && !g.g[k] && !g.saisie && r.erreurs === 'suite' && v !== bonne(k)) x.push('faux');
      if (k === debut) x.push('depart');
      if (k === ici && !foyer) x.push('ici');
      l.push({ v: v, n: notesVues(k), c: x.join(' '), vif: d ? 1 << d : 0, deja: g.t[k] });
    }
    plateau.montrer(l);
    [].forEach.call(document.querySelectorAll('#pave [data-d]'), function (b) {
      var n = +b.dataset.d;
      if (!n) return;
      b.classList.toggle('fini', compte[n] >= 9);
      b.classList.toggle('verrou', verrou === n);
      b.querySelector('small').textContent = g.saisie ? '' : compte[n] >= 9 ? 'fini' : 'reste ' + (9 - compte[n]);
    });
    var a = document.getElementById('jeu');
    a.dataset.mode = mode;
    [].forEach.call(document.querySelectorAll('#modes button'), function (b) { b.setAttribute('aria-pressed', b.dataset.m === mode); });
    outils();
    if (coince) dire(coince.texte, 60);
    else if (chocs.length) direChoc(chocs);
    else if (/^Ça coince|^Il y a déjà/.test(document.getElementById('message').textContent)) dire('');
  }
  /** La case d'où l'essai en cours est parti, ou -1 : le plus ancien des chiffres gris encore là. */
  function departEssai() {
    var g = grille, m = -1, vus = {}, i, l, k;
    if (!gris()) return -1;
    for (i = g.rang - 1; i >= 0; i--) {
      l = g.histo[i].filter(function (x) { return x[1] === 'g' && g.g[x[0]] && !vus[x[0]]; });
      l.forEach(function (x) { vus[x[0]] = 1; if (x[3]) m = x[0]; });
    }
    for (k = 0; m < 0 && k < 81; k++) if (g.g[k] && g.v[k]) m = k;
    return m;
  }
  /** L'essai est-il déjà perdu ? Une case où rien ne va, ou un chiffre qui n'a plus de place. */
  function impasse(v) {
    var c = G.candidats(v), k, u, d, z;
    for (k = 0; k < 81; k++) if (!v[k] && !c[k]) return { cases: [k], texte: 'Ça coince : plus rien ne va dans la case rouge' };
    for (u = 0; u < 27; u++) for (d = 1; d < 10; d++) {
      z = G.UNITES[u];
      if (!z.some(function (x) { return v[x] === d || c[x] >> d & 1; })) return { cases: z.filter(function (x) { return !v[x]; }), texte: 'Ça coince : le ' + d + ' n\'a plus de place ' + (u < 9 ? 'sur la ligne' : u < 18 ? 'dans la colonne' : 'dans le carré') };
    }
    return null;
  }
  function direChoc(l) {
    var g = grille, k = l.indexOf(ici) >= 0 ? ici : l[0], u = G.DE[k].filter(function (u) { return G.UNITES[u].filter(function (x) { return g.v[x] === g.v[k]; }).length > 1; })[0], ou = u < 9 ? 'sur la ligne' : u < 18 ? 'dans la colonne' : 'dans le carré';
    dire((l.some(function (x) { return g.g[x]; }) ? 'Ça coince : deux ' : 'Il y a déjà un ') + g.v[k] + ' ' + ou, 60);
  }
  var outilsVus = '';
  function outils() {
    var z = document.getElementById('outils'), g = grille, l, cle;
    if (g.saisie) l = [['annuler', 'Annuler'], ['toutGommer', 'Tout gommer', 'gomme'], ['validerSaisie', 'C\'est prêt', 'verifier', 'fort']];
    else if (gris() && mode === 'essai') l = [['annuler', 'Annuler'], ['gommerEssai', 'Gommer l\'essai', 'gomme', G.conflits(g.v).length ? 'fort' : ''], ['garderEssai', 'Garder', 'garder']];
    else l = [['annuler', 'Annuler'], ['refaire', 'Refaire'], mode === 'notes' ? ['toutNoter', 'Tout noter', 'notes'] : ['verifier', 'Vérifier'], ['idee', 'Une idée', 'idee', 'or']];
    cle = JSON.stringify(l);
    if (outilsVus !== cle || !z.children.length) {
      var garde = foyer && foyer.parentNode === z;
      outilsVus = cle;
      z.innerHTML = l.map(function (o) { return '<button type="button" data-x="' + o[0] + '" class="' + (o[3] || '') + '">' + E.icone(o[2] || o[0]) + '<span>' + o[1] + '</span></button>'; }).join('');
      if (garde) viserBouton(z.children[0]);
    }
    z.children[0].classList.toggle('eteint', !g.rang);
    if (l[1][0] === 'refaire') z.children[1].classList.toggle('eteint', g.rang >= g.histo.length);
  }
  function toucherCase(k, glisse) {
    if (!grille || idee) return;
    vivant();
    foyer = null;
    E.viser(null);
    ici = k;
    if (!glisse) {
      if (verrou) return saisir(verrou);
      S.effet('choix');
    }
    dessiner();
  }
  function changerMode(m) {
    if (grille.saisie) return;
    mode = m;
    S.effet('choix');
    dire({ stylo: 'Au stylo : pour les chiffres sûrs', notes: 'Petites notes : plusieurs chiffres par case', essai: gris() ? 'Ton essai continue, au crayon gris' : 'Crayon gris : tout se gomme d\'un coup' }[m]);
    dessiner();
  }

  // Écrire. Chaque geste est une liste de changements [case, quoi, avant, après] : on peut tout défaire et tout refaire
  function geste(l) {
    l = l.filter(function (x) { return x[2] !== x[3]; });
    if (!l.length) return false;
    var g = grille;
    l.forEach(function (x) { g[x[1]][x[0]] = x[3]; });
    g.histo = g.histo.slice(0, g.rang).concat([l]).slice(-1500);
    g.rang = g.histo.length;
    montre = [];
    vivant();
    sauver();
    return true;
  }
  function rangerNotes(l, k, d) {
    if (!fiche.reglages.ranger) return l;
    G.VOISINES[k].forEach(function (x) { if (grille.n[x] >> d & 1) l.push([x, 'n', grille.n[x], grille.n[x] & ~(1 << d)]); });
    return l;
  }
  function saisir(d, force) {
    var g = grille, k = ici, m = force || mode, avant, l;
    if (!g || idee) return;
    if (!g.saisie && fixe(k)) {
      plateau.secouer(k);
      S.effet('non');
      dire('Ce chiffre est imprimé, il ne bouge pas');
      return;
    }
    if (m === 'notes') {
      if (g.v[k]) {
        S.effet('non');
        dire('Gomme d\'abord le chiffre de cette case');
        return;
      }
      geste([[k, 'n', g.n[k], g.n[k] ^ 1 << d]]);
      S.effet('note');
      dessiner();
      return;
    }
    if (m === 'essai' && g.v[k] && !g.g[k]) {
      S.effet('non');
      dire('Cette case est écrite au stylo');
      return;
    }
    if (g.v[k] === d && !!g.g[k] === (m === 'essai')) return gommer();
    avant = completes();
    if (m === 'essai' && !gris()) g.essais++;
    var deja = m === 'essai' && !gris() && g.t[k] >> d & 1;
    l = [[k, 'v', g.v[k], d], [k, 'g', g.g[k], m === 'essai' ? 1 : 0]];
    if (m === 'stylo' && !g.saisie) rangerNotes(l, k, d);
    geste(l);
    S.effet(m === 'essai' ? 'essai' : 'pose');
    if (m === 'stylo' && !g.saisie && d !== bonne(k)) {
      g.erreurs++;
      M.souci('erreur', G.ou(k).replace('ligne ', 'l').replace(', colonne ', 'c'));
      if (fiche.reglages.erreurs === 'suite') {
        S.effet('non');
        plateau.secouer(k);
        M.vibrer(40, 0.3);
      }
    }
    dessiner();
    if (deja) {
      S.effet('non');
      plateau.secouer(k);
      dire('Attention, tu as déjà essayé le ' + d + ' ici', 12);
    }
    feter(avant, k);
    if (!g.saisie && !reste(g)) pleine();
  }
  /** Lignes, colonnes, carrés et chiffres terminés, sans doublon. Ne dit rien de la solution. */
  function completes() {
    var g = grille, l = [], c = G.conflits(g.v);
    G.UNITES.forEach(function (u, i) { if (u.every(function (k) { return g.v[k] && c.indexOf(k) < 0; })) l.push(i); });
    for (var d = 1; d < 10; d++) if (g.v.filter(function (x) { return x === d; }).length === 9 && !c.length) l.push(100 + d);
    return l;
  }
  function feter(avant, k) {
    if (grille.saisie || !reste(grille)) return;
    var l = completes().filter(function (x) { return avant.indexOf(x) < 0; }), cases = [];
    if (!l.length) return;
    l.forEach(function (x) {
      if (x < 100) cases = cases.concat(G.UNITES[x]);
      else for (var i = 0; i < 81; i++) if (grille.v[i] === x - 100) cases.push(i);
    });
    plateau.onde(cases.filter(function (x, i) { return cases.indexOf(x) === i; }), k);
    S.effet(l.some(function (x) { return x > 100; }) ? 'chiffre' : 'rangee');
    M.vibrer(25, 0.2);
  }
  function gommer() {
    var g = grille, k = ici;
    if (!g || idee) return;
    if (!g.saisie && fixe(k)) return;
    if (g.v[k] ? geste([[k, 'v', g.v[k], 0], [k, 'g', g.g[k], 0]]) : geste([[k, 'n', g.n[k], 0], [k, 't', g.t[k], 0]])) S.effet('gomme');
    dessiner();
  }
  function annuler(sens) {
    var g = grille, l;
    if (sens > 0 ? g.rang >= g.histo.length : !g.rang) {
      S.effet('non');
      return;
    }
    l = g.histo[sens > 0 ? g.rang : g.rang - 1];
    l.forEach(function (x) { g[x[1]][x[0]] = x[sens > 0 ? 3 : 2]; });
    g.rang += sens > 0 ? 1 : -1;
    ici = l[0][0];
    montre = [];
    vivant();
    S.effet('gomme');
    sauver();
    dessiner();
  }
  var ACTIONS = {
    pause: pause,
    annuler: function () { annuler(-1); },
    refaire: function () { annuler(1); },
    verifier: verifier,
    idee: chercherIdee,
    toutNoter: function () {
      var c = G.candidats(grille.v.map(function (v, k) { return grille.g[k] ? 0 : v; })), l = [];
      for (var k = 0; k < 81; k++) if (!grille.v[k]) l.push([k, 'n', grille.n[k], c[k] & ~grille.e[k]]);
      if (!geste(l)) {
        // Déjà remplies : un deuxième appui les efface toutes
        geste(l.map(function (x) { return [x[0], 'n', x[3], 0]; }));
        dire('Petites notes effacées');
      } else dire('Toutes les petites notes sont là');
      S.effet('note');
      dessiner();
    },
    gommerEssai: function () {
      var d = departEssai(), c = grille.v[d], l = [];
      if (d < 0) return;
      // On laisse une trace au départ : le chiffre essayé, barré
      l.push([d, 't', grille.t[d], grille.t[d] | 1 << c]);
      for (var k = 0; k < 81; k++) if (grille.g[k] && grille.v[k]) l.push([k, 'v', grille.v[k], 0], [k, 'g', 1, 0]);
      geste(l);
      ici = d;
      S.effet('gomme');
      dessiner();
      dire('Essai gommé. Tu étais parti d\'ici, avec le ' + c, 20);
    },
    garderEssai: function () {
      var l = [], faux = G.conflits(grille.v).length;
      if (faux) {
        S.effet('non');
        dire('Impossible : deux chiffres pareils se voient');
        return;
      }
      for (var k = 0; k < 81; k++) if (grille.g[k] && grille.v[k]) {
        l.push([k, 'g', 1, 0]);
        rangerNotes(l, k, grille.v[k]);
        if (grille.v[k] !== bonne(k)) grille.erreurs++;
      }
      // Deux notes retirées de la même case : on réunit
      var vus = {}, m = [];
      l.forEach(function (x) {
        if (x[1] !== 'n') return m.push(x);
        if (vus[x[0]]) vus[x[0]][3] &= x[3];
        else m.push(vus[x[0]] = x);
      });
      geste(m);
      mode = 'stylo';
      S.effet('pose');
      dire('C\'est écrit au stylo');
      dessiner();
    },
    toutGommer: function () {
      var l = [];
      for (var k = 0; k < 81; k++) l.push([k, 'v', grille.v[k], 0]);
      geste(l);
      S.effet('gomme');
      dessiner();
    },
    validerSaisie: validerSaisie
  };
  function action(x) { if (ACTIONS[x]) ACTIONS[x](); }

  function fausses() {
    var l = [];
    for (var k = 0; k < 81; k++) if (grille.v[k] && !grille.g[k] && grille.v[k] !== bonne(k)) l.push(k);
    return l;
  }
  function verifier() {
    var l = fausses();
    grille.verifs++;
    if (!l.length) {
      S.effet('rangee');
      dire(grille.v.some(function (v, k) { return v && !fixe(k); }) ? 'Tout est juste jusqu\'ici' : 'Rien à vérifier pour l\'instant');
      return;
    }
    S.effet('non');
    E.panneau({ titre: l.length > 1 ? l.length + ' erreurs' : 'Une erreur', haut: '<p>' + (l.length > 1 ? 'Des chiffres sont faux.' : 'Un chiffre est faux.') + '</p>', boutons: [{ nom: l.length > 1 ? 'Les montrer' : 'Le montrer', fort: true }, { nom: l.length > 1 ? 'Les gommer' : 'Le gommer' }, { nom: 'Je cherche' }] }).then(function (i) {
      if (i === 0) montre = l;
      else if (i === 1) geste(l.map(function (k) { return [k, 'v', grille.v[k], 0]; }));
      dessiner();
      if (i === 0) dire('En rouge : à corriger', 8);
    });
  }
  function pleine() {
    var l = [];
    for (var k = 0; k < 81; k++) if (grille.v[k] !== bonne(k)) l.push(k);
    if (!l.length) return finir();
    S.effet('non');
    if (gris() && !fausses().length) {
      dire('Grille pleine, mais ton essai se trompe', 12);
      return;
    }
    E.panneau({ titre: 'Presque !', haut: '<p>La grille est pleine, mais ' + (l.length > 1 ? l.length + ' chiffres sont faux.' : 'un chiffre est faux.') + '</p>', boutons: [{ nom: 'Me montrer', fort: true }, { nom: 'Je cherche' }] }).then(function (i) {
      if (i === 0) montre = l;
      dessiner();
    });
  }

  // Une idée : où regarder, pourquoi, puis la réponse. On s'arrête quand on veut
  function chercherIdee() {
    var l = fausses(), g, c, r;
    if (l.length) {
      S.effet('non');
      E.panneau({ titre: 'D\'abord, une erreur', haut: '<p>Un chiffre est faux. Toute la suite en dépend.</p>', boutons: [{ nom: 'Me montrer', fort: true }, { nom: 'Le gommer' }, { nom: 'Je cherche' }] }).then(function (i) {
        if (i === 0) montre = [l[0]];
        else if (i === 1) geste([[l[0], 'v', grille.v[l[0]], 0]]);
        if (i === 0 || i === 1) ici = l[0];
        dessiner();
      });
      return;
    }
    g = grille.v.map(function (v, k) { return grille.g[k] ? 0 : v; });
    c = G.candidats(g);
    grille.e.forEach(function (m, k) { c[k] &= ~m; });
    // Rien n'a bougé depuis la dernière fois : on revoit la même idée, sans la compter deux fois
    if (!tour || tour.cle !== cleTour(g)) {
      if (!ouvrirTour(g, c)) return;
      grille.idees++;
    }
    montrerIdee();
  }
  function cleTour(g) { return grille.cle + g.join('') + grille.e.join(); }
  /** Les idées possibles sur cette grille, de la plus simple à la plus dure, cherchées une par une. */
  function ouvrirTour(g, c) {
    var r = G.coup(g, c);
    tour = r && { cle: cleTour(g), g: g, c: c, liste: [r], rang: 0, jusque: Math.max(r.rang, G.NIVEAUX[(grille.niveau || 10) - 1].rang[1]) };
    return tour;
  }
  function ideeSuivante() {
    if (!idee) return;
    vivant();
    var t = tour, r = t.fini || t.rang + 1 < t.liste.length ? null : G.coup(t.g, t.c, t.jusque, t.liste);
    if (r) t.liste.push(r);
    else if (t.rang + 1 === t.liste.length) t.fini = true;
    if (t.liste.length === 1) {
      S.effet('non');
      document.querySelector('#idee p').innerHTML = E.lier('C\'est la seule idée pour le moment.');
      return;
    }
    t.rang = (t.rang + 1) % t.liste.length;
    montrerIdee(true);
  }
  function montrerIdee(suivante) {
    var r = tour.liste[tour.rang], z = document.getElementById('idee'), a = document.getElementById('jeu');
    if (idee && idee.fermer) idee.fermer();
    idee = { r: r, g: tour.g, c: tour.c, etape: 1 };
    a.classList.add('aide');
    z.hidden = false;
    z.innerHTML = '<div class="tete">' + E.icone('idee') + '<div><small></small><h2></h2></div></div><p></p><button type="button" class="bt fort"></button><div class="duo"><button type="button" class="bt" data-i="suivante">Idée suivante</button><button type="button" class="bt" data-i="fermer">Fermer</button></div>';
    z.querySelector('small').textContent = r.nom + (tour.rang ? ', idée ' + (tour.rang + 1) : '');
    z.querySelector('h2').innerHTML = E.lier(r.ou);
    var b = z.querySelectorAll('button');
    b[0].addEventListener('click', avancerIdee);
    b[1].addEventListener('click', ideeSuivante);
    b[2].addEventListener('click', function () { S.effet('non'); fermerIdee(); });
    idee.fermer = E.activer(z, { choisi: b[suivante ? 1 : 0], retour: fermerIdee, ordre: function (t) {
      if (t === 'y') ideeSuivante();
      return t === 'y';
    } });
    S.effet('idee');
    ecrireIdee();
  }
  function ecrireIdee() {
    var z = document.getElementById('idee'), i = idee, r = i.r, b = z.querySelectorAll('button');
    z.querySelector('p').innerHTML = E.lier(i.etape === 1 ? 'Regarde les cases jaunes. Tu vois ?' : i.etape === 2 ? r.texte : r.pose ? 'C\'est un ' + r.pose.d + '.' : 'On barre les chiffres rouges. Ça ouvre la suite.');
    z.classList.toggle('long', r.texte.length > 88);
    b[0].textContent = i.etape === 1 ? 'Pourquoi ?' : i.etape === 2 ? 'La réponse' : r.pose ? 'Compris, je le pose' : 'Compris, la suite';
    dessiner();
  }
  function avancerIdee() {
    var i = idee, r = i.r, l, k, m;
    vivant();
    if (i.etape < 3) {
      i.etape++;
      S.effet('idee');
      return ecrireIdee();
    }
    if (r.pose) {
      k = r.pose.k;
      fermerIdee();
      ici = k;
      l = completes();
      geste(rangerNotes([[k, 'v', grille.v[k], r.pose.d], [k, 'g', grille.g[k], 0]], k, r.pose.d));
      S.effet('pose');
      dessiner();
      feter(l, k);
      if (!reste(grille)) pleine();
      return;
    }
    // Les chiffres écartés sont retenus : l'aide ne les propose plus, et les petites notes suivent
    l = [];
    r.retire.forEach(function (x) {
      l.push([x[0], 'e', grille.e[x[0]], grille.e[x[0]] | x[1]]);
      m = grille.n[x[0]];
      if (m & x[1]) l.push([x[0], 'n', m, m & ~x[1]]);
    });
    geste(l);
    G.appliquer(i.g, i.c, r);
    if (ouvrirTour(i.g, i.c)) montrerIdee();
    else fermerIdee();
  }
  function fermerIdee() {
    if (!idee) return;
    if (idee.fermer) idee.fermer();
    idee = null;
    document.getElementById('jeu').classList.remove('aide');
    document.getElementById('idee').hidden = true;
    dessiner();
  }
  function dessinerIdee() {
    var i = idee, r = i.r, l = [], zone = {}, barre = {}, suite = {}, n = r.n.reduce(function (s, d) { return s | 1 << d; }, 0), retire = {};
    r.zone.forEach(function (k) { zone[k] = 1; });
    if (i.etape > 1 && r.pose) r.bloque.forEach(function (b) { G.VOISINES[b].forEach(function (k) { if (zone[k] && !i.g[k] && k !== r.pose.k) barre[k] = 1; }); });
    if (i.etape > 1 && r.suite) r.suite.forEach(function (x) { suite[x[0]] = x[1]; });
    if (r.retire) r.retire.forEach(function (x) { retire[x[0]] = x[1]; });
    for (var k = 0; k < 81; k++) {
      var x = [], v = i.g[k], o = { v: v, n: 0 };
      if (v) x.push(fixe(k) ? 'fixe' : 'stylo');
      if (zone[k]) x.push('zone');
      if (barre[k]) x.push('raye');
      if (i.etape > 1) {
        if (r.bloque.indexOf(k) >= 0) x.push('bloque');
        if (r.cles.indexOf(k) >= 0) x.push('cle');
        if (r.autres && r.autres.indexOf(k) >= 0) x.push('autre');
        if (suite[k]) {
          o.v = suite[k];
          x.push('gris');
        }
        if (r.faute && r.faute.indexOf(k) >= 0) x.push('morte');
      }
      if (r.id === 'essai' && k === r.cles[0] || r.id === 'seul' && k === r.pose.k || /pivot/.test(r.id) && k === r.cles[0]) x.push('cible');
      // Les petites notes qui servent au raisonnement, même si on ne les a pas écrites
      if (!o.v && !r.pose && (i.etape > 1 && (r.cles.indexOf(k) >= 0 || r.autres && r.autres.indexOf(k) >= 0) || zone[k] || retire[k] && i.etape > 1)) {
        o.n = r.cles.indexOf(k) >= 0 || /paire|trio|quatuor|pivot|essai/.test(r.id) ? i.c[k] : i.c[k] & n;
        o.vif = n;
        if (retire[k] && i.etape > 2) {
          o.barre = retire[k];
          o.n |= retire[k] & i.c[k];
          x.push('perd');
        }
      }
      if (r.pose && k === r.pose.k && i.etape > 2) {
        o.v = r.pose.d;
        x.push('reponse');
      }
      o.c = x.join(' ');
      l.push(o);
    }
    plateau.montrer(l);
  }

  // Manette et clavier sur la grille
  function viserBouton(b) {
    foyer = b;
    E.viser(b);
    dessiner();
  }
  function ordreJeu(t) {
    var l, b, x = t === 'gauche' ? -1 : t === 'droite' ? 1 : 0, y = t === 'haut' ? -1 : t === 'bas' ? 1 : 0, debout, k;
    vivant();
    if (/^c[1-9]$/.test(t)) saisir(+t[1]);
    else if (t === 'start') pause();
    else if (t === 'x') annuler(-1);
    else if (t === 'refaire') annuler(1);
    else if (t === 'y') { if (!grille.saisie) chercherIdee(); } else if (t === 'verifier') { if (!grille.saisie) verifier(); } else if (/^(stylo|notes|essai)$/.test(t)) changerMode(t);
    else if (t === 'l' || t === 'r') {
      k = MODES.findIndex(function (m) { return m[0] === mode; });
      changerMode(MODES[(k + (t === 'r' ? 1 : 2)) % 3][0]);
    } else if (foyer) {
      if (t === 'a') {
        b = foyer;
        b.click();
        // Le bouton reste choisi après l'appui, sauf si un écran s'est ouvert
        if (grille && b.isConnected && E.haut().e.id === 'jeu') viserBouton(b);
      } else if (t === 'b') viserBouton(null);
      else if (x || y) {
        l = [].filter.call(document.querySelectorAll('#jeu button'), function (e) { return e.offsetParent !== null && !e.closest('#idee'); });
        b = E.proche(foyer, l, x, y);
        debout = document.getElementById('jeu').classList.contains('debout');
        S.effet('choix');
        if (debout ? y < 0 && (!b || !b.closest('#cote')) && foyer.closest('#cote') || y > 0 && foyer.closest('header') : x < 0 && !b) viserBouton(null);
        else if (b) viserBouton(b);
      }
    } else if (t === 'a') roue();
    else if (t === 'b') gommer();
    else if (x || y) {
      debout = document.getElementById('jeu').classList.contains('debout');
      var c = ici % 9 + x, r = Math.floor(ici / 9) + y;
      if (debout && r > 8 || !debout && c > 8 || debout && r < 0) {
        l = [].filter.call(document.querySelectorAll(r < 0 ? '#jeu header button' : '#cote button'), function (e) { return e.offsetParent !== null; });
        b = E.proche(plateau.cases[ici], l, x, y);
        if (b) {
          S.effet('choix');
          viserBouton(b);
          return true;
        }
      }
      ici = (r + 9) % 9 * 9 + (c + 9) % 9;
      S.effet('choix');
      dessiner();
    }
    return true;
  }
  /** À la manette : les neuf chiffres autour de la case, comme un pavé de téléphone. */
  function roue() {
    if (!grille.saisie && fixe(ici)) return saisir(1);
    var z = E.creer('div', { id: 'roue' }, app), r = plateau.cases[ici].getBoundingClientRect(), fermer, m = mode;
    z.innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (d) { return '<button type="button" data-d="' + d + '">' + d + '</button>'; }).join('');
    z.dataset.mode = m;
    var c = z.getBoundingClientRect();
    z.style.left = Math.max(8, Math.min(innerWidth - c.width - 8, r.left + r.width / 2 - c.width / 2)) + 'px';
    z.style.top = Math.max(8, Math.min(innerHeight - c.height - 8, r.bottom + c.height + 12 > innerHeight ? r.top - c.height - 10 : r.bottom + 10)) + 'px';
    function voir() { if (m === 'notes') [].forEach.call(z.children, function (b) { b.classList.toggle('mis', !!(grille.n[ici] >> +b.dataset.d & 1)); }); }
    function clore() {
      fermer();
      z.remove();
      dessiner();
    }
    z.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (m !== 'notes') clore();
      saisir(+b.dataset.d);
      voir();
    });
    voir();
    fermer = E.activer(z, { choisi: z.children[(grille.v[ici] || 5) - 1], retour: clore, ordre: function (t) {
      if (!/^c[1-9]$/.test(t)) return false;
      z.children[+t[1] - 1].click();
      return true;
    } });
    S.effet('choix');
  }

  // Pause
  function pause() {
    if (!grille || E.haut().e.id !== 'jeu') return;
    sauver();
    if (grille.saisie) return accueil();
    E.panneau({ id: 'pause', titre: 'Pause', haut: '<p>' + nomNiveau(grille.niveau) + ', ' + E.minutes(grille.temps) + '</p>', colonnes: 2, retour: true, boutons: [{ nom: 'Reprendre', fort: true, large: true }, { nom: 'Recommencer', detail: 'La même grille' }, { nom: 'Options' }, { nom: 'Comment jouer' }, { nom: 'Imprimer', detail: 'Cette grille' }, { nom: 'Envoyer', detail: 'À quelqu\'un' }, { nom: 'Changer de joueur' }, { nom: 'Accueil', detail: 'Ta grille est gardée' }, { nom: 'Quitter', detail: 'Mes jeux' }] }).then(function (i) {
      var g = grille;
      if (i <= 0) return dessiner();
      if (i === 1) E.panneau({ titre: 'Tout recommencer ?', haut: '<p>Tes chiffres et le temps repartent de zéro.</p>', colonnes: 2, boutons: [{ nom: 'Non', fort: true }, { nom: 'Oui' }] }).then(function (o) {
        if (o !== 1) return pause();
        var x = faireGrille({ depart: G.decoder(g.depart), solution: G.decoder(g.solution), niveau: g.niveau, jour: g.jour, source: g.source });
        fiche.encours = fiche.encours.filter(function (y) { return y !== g; }).concat(x);
        ouvrir(x);
      });
      else if (i === 2) options().then(pause);
      else if (i === 3) comment().then(pause);
      else if (i === 4) papierGrille();
      else if (i === 5) envoyer(g).then(pause);
      else {
        arreter();
        if (i === 6) quiJoue();
        else if (i === 7) accueil();
        else window.close();
      }
    });
  }
  function arreter() {
    sauver();
    if (grille && !grille.saisie) M.finir('arrêté', 'encore ' + reste(grille) + ' cases');
  }
  function envoyer(g) {
    var lien = location.origin + location.pathname + '#g=' + g.depart, t = 'Un sudoku pour toi, niveau ' + g.niveau + ' sur 10. À toi de jouer !';
    function fini(x) { return E.panneau({ titre: x, haut: '<p>Colle-le dans un message. En l\'ouvrant, la grille démarre.</p>', boutons: [{ nom: 'D\'accord', fort: true }] }); }
    if (navigator.share) return navigator.share({ title: 'Sudoku', text: t, url: lien }).catch(function () { return null; });
    return navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(t + ' ' + lien).then(function () { return fini('Lien copié'); }, function () { return fini('Copie impossible ici'); }) : fini('Copie impossible ici');
  }

  // Grille finie
  function finir() {
    var g = grille, avant = fiche.finies.filter(function (x) { return x.n === g.niveau && !x.s; }), record = avant.reduce(function (m, x) { return Math.min(m, x.t); }, Infinity), t = Math.max(1, Math.round(g.temps));
    vivant();
    ecran = 'fini';
    g.g = vide(0);
    fiche.encours = fiche.encours.filter(function (x) { return x !== g; });
    var x = { d: new Date().toISOString(), n: g.niveau, t: t, e: g.erreurs, i: g.idees, c: g.essais, v: g.verifs, g: g.depart };
    if (g.jour) {
      x.j = g.jour;
      if (!fiche.jours[g.jour] || t < fiche.jours[g.jour]) fiche.jours[g.jour] = t;
    }
    if (g.source) x.s = 1;
    fiche.finies = fiche.finies.concat(x).slice(-500);
    sauver();
    dessiner();
    dire('');
    S.effet('bravo');
    M.vibrer(120, 0.5);
    plateau.onde(Array.from({ length: 81 }, function (_, k) { return k; }), ici);
    M.finir('gagné', g.erreurs + (g.erreurs > 1 ? ' erreurs, ' : ' erreur, ') + g.idees + (g.idees > 1 ? ' idées, ' : ' idée, ') + g.essais + (g.essais > 1 ? ' essais' : ' essai'));
    if (robot) return robot.suite(x);
    setTimeout(function () { if (grille === g) bravo(g, x, avant, record); }, 1500);
  }
  function bravo(g, x, avant, record) {
    var mieux = avant.length && x.t < record, dernieres = avant.slice(-5).concat(x), max = Math.max.apply(null, dernieres.map(function (y) { return y.t; })), faciles = fiche.finies.filter(function (y) { return y.n === g.niveau; }).slice(-3), monter = g.niveau < 10 && (faciles.length > 2 && faciles.every(function (y) { return y.i + y.e < 2; }) || g.niveau < 3);
    var mot = mieux ? 'Ton meilleur temps !' : !x.e && !x.i ? 'Sans erreur et sans aide !' : !x.e ? 'Sans une erreur !' : 'Grille finie';
    var l = [{ nom: 'Grille suivante', detail: nomNiveau(g.niveau), fort: !monter, large: true }];
    if (g.niveau < 10) l.push({ nom: 'Essayer le niveau ' + (g.niveau + 1), detail: G.NIVEAUX[g.niveau].nom, fort: monter, large: true });
    l.push({ nom: 'Revoir ma grille' }, { nom: 'Accueil' });
    E.panneau({ id: 'fini', colonnes: 2, retour: false, choisi: monter ? 1 : 0, haut: '<div class="bravo">' + E.icone('etoile') + '<h2>Bravo !</h2><p>' + mot + '</p></div><div class="tuiles"><div><b>' + E.minutes(x.t) + '</b>ton temps</div><div><b>' + x.e + '</b>' + (x.e > 1 ? 'erreurs' : 'erreur') + '</div><div><b>' + x.i + '</b>' + (x.i > 1 ? 'idées' : 'idée') + '</div></div>' + (dernieres.length > 1 ? '<div class="courbe"><h3>Tes dernières grilles, en minutes</h3><div role="img" aria-label="Minutes : ' + dernieres.map(function (y) { return Math.max(1, Math.floor(y.t / 60)); }).join(', ') + '">' + dernieres.map(function (y, i) { return '<i' + (i === dernieres.length - 1 ? ' class="la"' : '') + ' style="--h:' + (y.t / max).toFixed(3) + '"><b>' + Math.max(1, Math.floor(y.t / 60)) + '</b></i>'; }).join('') + '</div></div>' : ''), boutons: l }).then(function (i) {
      if (g.niveau === 10 && i > 0) i++;
      M.avis().then(function () {
        if (i === 0) commencer(g.niveau);
        else if (i === 1) commencer(g.niveau + 1);
        else if (i === 2) revoir(g).then(function () { bravo(g, x, avant, record); });
        else accueil();
      });
    });
  }
  /** La partie rejouée, geste après geste. */
  function revoir(g) {
    var gestes = g.histo.filter(function (l) { return l.some(function (x) { return x[1] === 'v'; }); }), rang = 0, marche = true, v = G.decoder(g.depart), gr = vide(0), t = 0, dernier = -1;
    return E.panneau({ id: 'revoir', titre: 'Ta partie', haut: '<div id="film"></div><p id="ou"></p>', colonnes: 3, choisi: 1, boutons: [{ nom: 'Avant' }, { nom: 'Pause' }, { nom: 'Après' }], rester: function (i, e) {
      if (i === 1) {
        if (rang >= gestes.length) aller(0);
        marche = !marche;
        e.textContent = marche ? 'Pause' : 'Lecture';
      } else {
        marche = false;
        document.querySelectorAll('#revoir .bt')[1].textContent = 'Lecture';
        aller(rang + (i ? 1 : -1));
      }
      return true;
    }, pret: function (boite) {
      var b = E.faireGrille(boite.querySelector('#film'));
      aller = function (n) {
        n = Math.max(0, Math.min(gestes.length, n));
        v = G.decoder(g.depart);
        gr = vide(0);
        dernier = -1;
        for (var i = 0; i < n; i++) gestes[i].forEach(function (x) {
          if (x[1] === 'v') {
            v[x[0]] = x[3];
            dernier = x[0];
          } else if (x[1] === 'g') gr[x[0]] = x[3];
        });
        rang = n;
        b.montrer(v.map(function (d, k) { return { v: d, c: (!d ? '' : g.depart[k] !== '.' ? 'fixe' : gr[k] ? 'gris' : 'stylo') + (d && d !== +g.solution[k] ? ' faux' : '') + (k === dernier ? ' ici' : '') }; }));
        boite.querySelector('#ou').textContent = 'Geste ' + n + ' sur ' + gestes.length;
      };
      aller(0);
      t = setInterval(function () {
        if (!marche) return;
        if (rang >= gestes.length) {
          marche = false;
          boite.querySelectorAll('.bt')[1].textContent = 'Revoir';
        } else aller(rang + 1);
      }, 420);
    } }).then(function () { clearInterval(t); });
    var aller;
  }

  // Résultats
  function serie() {
    var n = 0, d = new Date();
    if (!fiche.jours[jourDe(d)]) d.setDate(d.getDate() - 1);
    while (fiche.jours[jourDe(d)]) {
      n++;
      d.setDate(d.getDate() - 1);
    }
    return n;
  }
  function resultats(page) {
    var l = fiche.finies, seul = l.filter(function (x) { return !x.i && !x.e; }).length, total = l.reduce(function (s, x) { return s + x.t; }, 0), h;
    if (!l.length) return E.panneau({ titre: 'Tes résultats', haut: '<p>Finis une première grille : tes temps, tes records et tes progrès s\'écriront ici.</p>', boutons: [{ nom: 'D\'accord', fort: true }] });
    if (!page) h = '<div class="tuiles quatre"><div><b>' + l.length + '</b>' + (l.length > 1 ? 'grilles finies' : 'grille finie') + '</div><div><b>' + seul + '</b>sans erreur ni aide</div><div><b>' + E.minutes(total) + '</b>de jeu</div><div><b>' + serie() + '</b>' + (serie() > 1 ? 'grilles du jour de suite' : 'grille du jour de suite') + '</div></div>';
    else h = '<table><tr><th>Niveau</th><th>Finies</th><th>Record</th><th>Moyenne</th></tr>' + G.NIVEAUX.map(function (n, i) {
      var m = l.filter(function (x) { return x.n === i + 1; }), t = m.map(function (x) { return x.t; });
      return '<tr class="' + (m.length ? '' : 'rien') + '"><td>' + (i + 1) + ' ' + n.nom + '</td><td>' + (m.length || '–') + '</td><td>' + (m.length ? E.duree(Math.min.apply(null, t)) : '–') + '</td><td>' + (m.length ? E.duree(t.reduce(function (a, b) { return a + b; }, 0) / m.length) : '–') + '</td></tr>';
    }).join('') + '</table>';
    E.panneau({ id: 'resultats', titre: page ? 'Par niveau' : 'Tes résultats', haut: h, colonnes: 2, boutons: [{ nom: page ? 'En bref' : 'Par niveau', fort: true }, { nom: 'Grilles du jour' }] }).then(function (i) {
      if (i === 0) resultats(page ? 0 : 1);
      else if (i === 1) calendrier();
    });
  }

  // Options
  function options() {
    var r = fiche.reglages, L = [['erreurs', 'Les erreurs', { demande: 'Quand je demande', suite: 'Tout de suite' }], ['dabord', 'Je choisis d\'abord', { case: 'La case', chiffre: 'Le chiffre' }], ['ranger', 'Ranger les petites notes', { true: 'Toutes seules', false: 'C\'est moi' }], ['coince', 'Dire quand un essai coince', { true: 'Oui', false: 'Non' }], ['gros', 'Les chiffres', { false: 'Grands', true: 'Très grands' }], ['nuit', 'Les couleurs', { false: 'Jour', true: 'Nuit' }], ['chrono', 'Le temps', { true: 'Affiché', false: 'Caché' }], ['sons', 'Les sons', { true: 'Oui', false: 'Non' }]];
    return E.panneau({ id: 'options', titre: 'Options', colonnes: 2, boutons: L.map(function (o) { return { nom: o[1], detail: o[2][r[o[0]]] }; }).concat({ nom: 'Garder une copie', detail: 'De toutes les grilles' }, { nom: 'Effacer', detail: 'Mes grilles et mes temps' }), rester: function (i, b) {
      if (!L[i]) return false;
      var o = L[i], c = Object.keys(o[2]), v = c[(c.indexOf(String(r[o[0]])) + 1) % c.length];
      r[o[0]] = v === 'true' ? true : v === 'false' ? false : v;
      b.querySelector('small').textContent = o[2][v];
      regler();
      sauver();
      verrou = 0;
      return true;
    } }).then(function (i) {
      if (i === 8) return copie().then(options);
      if (i === 9) return effacer().then(options);
      if (grille) dessiner();
    });
  }
  function copie() {
    return E.panneau({ titre: 'Garder une copie', haut: '<p>Un petit fichier avec toutes les grilles de cet appareil.</p>', boutons: [{ nom: 'Enregistrer le fichier', fort: true }, { nom: 'Reprendre un fichier', detail: 'Les grilles sont réunies, rien n\'est effacé' }] }).then(function (i) {
      var a;
      if (i === 0) {
        a = E.creer('a', { href: URL.createObjectURL(new Blob([JSON.stringify(donnees)], { type: 'application/json' })), download: 'Sudoku_' + jourDe(new Date()) + '.json' }, document.body);
        a.click();
        a.remove();
      } else if (i === 1) return new Promise(function (ok) {
        a = E.creer('input', { type: 'file', accept: '.json,application/json' });
        a.addEventListener('cancel', function () { ok(); });
        a.addEventListener('change', function () {
          if (!a.files[0]) return ok();
          a.files[0].text().then(function (t) {
            var bien = reunir(JSON.parse(t));
            return E.panneau({ titre: bien ? 'C\'est réuni' : 'Ce fichier ne va pas', boutons: [{ nom: 'D\'accord', fort: true }] });
          }).catch(function () { return E.panneau({ titre: 'Ce fichier ne va pas', boutons: [{ nom: 'D\'accord', fort: true }] }); }).then(ok);
        });
        a.click();
      });
    });
  }
  /** Ajoute les grilles d'une autre copie, sans rien effacer. */
  function reunir(d) {
    if (!d || d.version !== 2 || !d.emplacements) return false;
    Object.keys(d.emplacements).forEach(function (k) {
      var a = donnees.emplacements[k], b = d.emplacements[k];
      if (!b || !Array.isArray(b.finies) || !Array.isArray(b.encours)) return;
      if (!a) {
        donnees.emplacements[k] = b;
        return;
      }
      b.finies.forEach(function (x) { if (!a.finies.some(function (y) { return y.d === x.d; })) a.finies.push(x); });
      a.finies.sort(function (x, y) { return x.d < y.d ? -1 : 1; });
      b.encours.forEach(function (x) { if (!a.encours.some(function (y) { return y.cle === x.cle; })) a.encours.push(x); });
      Object.keys(b.jours || {}).forEach(function (j) { a.jours[j] = Math.min(a.jours[j] || Infinity, b.jours[j]); });
    });
    sauver();
    return true;
  }
  function effacer() {
    return E.panneau({ titre: 'Tout effacer pour ' + E.echapper(joueur.nom) + ' ?', haut: '<p>Les grilles en cours, les temps et les records. C\'est définitif.</p>', colonnes: 2, boutons: [{ nom: 'Non', fort: true }, { nom: 'Oui, effacer' }] }).then(function (i) {
      if (i !== 1) return;
      return M.nommer({ titre: 'Le code ?', bouton: 'Effacer', refus: function (t) { return t === '0000' ? '' : 'Ce n\'est pas le bon code.'; } }).then(function (t) {
        if (t !== '0000') return;
        fiche.encours = [];
        fiche.finies = [];
        fiche.jours = {};
        sauver();
        accueil();
      });
    });
  }

  // Comment jouer
  function comment() {
    var ex = function (l) { return '<div class="exemple">' + l + '</div>'; }, pages = [
      ['Le but', '<p>Chaque ligne, chaque colonne et chaque carré de neuf cases contient tous les chiffres de 1 à 9, une seule fois.</p>'],
      ['Le stylo', ex('<b class="stylo">7</b>') + '<p>Pour les chiffres sûrs. Touche une case, puis un chiffre. Le même chiffre encore une fois le gomme.</p>'],
      ['Les petites notes', ex('<i>1 · 4 · 9</i>') + '<p>Pour se souvenir de ce qui est possible dans une case. « Tout noter » les remplit d\'un coup.</p>'],
      ['L\'essai au crayon gris', ex('<b class="gris">5</b><b class="gris">2</b>') + '<p>Tu hésites ? Essaie en gris et continue. Si ça coince, « Gommer l\'essai » efface tout le gris, et le chiffre essayé reste barré dans sa case de départ. Si ça marche, « Garder » le passe au stylo.</p>'],
      ['Une idée', ex(E.icone('idee')) + '<p>L\'aide montre d\'abord où regarder, puis pourquoi, puis la réponse. Celle-là ne te plaît pas ? « Idée suivante » en montre une autre.</p>'],
      ['Annuler', ex(E.icone('annuler')) + '<p>On peut revenir en arrière autant qu\'on veut, même le lendemain. « Vérifier » dit si tout est juste.</p>'],
      ['À la manette', '<p>A : écrire un chiffre. B : gommer. X : annuler. Y : une idée, puis la suivante. L et R : stylo, notes ou essai. Start : pause.</p><p>Au clavier : les flèches, les chiffres, S, N et E pour changer de crayon.</p>'],
      ['Les techniques', '<div class="techniques">' + [['Une seule place', 'un chiffre ne va que dans une case de la ligne ou du carré.'], ['Un seul chiffre possible', 'les huit autres sont déjà pris autour.'], ['Chiffre aligné', 'dans un carré, il ne va que sur une ligne : on le retire du reste de la ligne.'], ['Paire, trio', 'deux cases pour deux chiffres : ils ne vont nulle part ailleurs.'], ['Rectangle', 'un chiffre tombe sur les mêmes deux colonnes dans deux lignes.'], ['Essai', 'on suppose, on suit, et si ça coince, c\'était faux.']].map(function (t) { return '<p><b>' + t[0] + '</b> : ' + t[1] + '</p>'; }).join('') + '</div>']
    ];
    function page(k) {
      return E.panneau({ classe: 'lecon', titre: pages[k][0], haut: pages[k][1], colonnes: 2, choisi: 1, boutons: [{ nom: k ? 'Avant' : 'Fermer' }, { nom: k < pages.length - 1 ? 'Suite' : 'Compris !', fort: true }], bas: (k + 1) + ' sur ' + pages.length }).then(function (i) {
        if (i === 1 && k < pages.length - 1) return page(k + 1);
        if (i === 0 && k) return page(k - 1);
      });
    }
    return page(0);
  }

  // Saisir la grille d'un journal
  function saisie() {
    var g = faireGrille({ depart: vide(0), solution: vide(0), niveau: 1 });
    g.saisie = true;
    g.depart = vide('.').join('');
    ouvrir(g);
  }
  function validerSaisie() {
    var g = grille.v.slice(), n = g.filter(Boolean).length, r, a;
    function non(t, p) {
      S.effet('non');
      return E.panneau({ titre: t, haut: '<p>' + p + '</p>', boutons: [{ nom: 'Je regarde', fort: true }] });
    }
    if (G.conflits(g).length) return non('Deux chiffres pareils', 'Ils sont en rouge, sur la même ligne, colonne ou carré.');
    if (n < 17) return non('Il manque des chiffres', 'Une grille en a au moins 17. Tu en as ' + n + '.');
    r = G.resoudre(g);
    if (!r.nombre) return non('Aucune solution', 'Un chiffre a sans doute été mal recopié.');
    if (r.nombre > 1) return non('Plusieurs solutions', 'Il manque sans doute un chiffre.');
    a = G.niveauDe(G.analyser(g));
    E.panneau({ titre: a ? 'Niveau ' + a + ' sur 10' : 'Au-delà du niveau 10', haut: '<p>Ta grille est bonne : une seule solution.</p>', boutons: [{ nom: 'Jouer', fort: true }, { nom: 'Encore modifier' }] }).then(function (i) { if (i === 0) ajouter({ depart: g, solution: r.solution, niveau: a || 10, source: 'moi' }); });
  }

  // Impression
  function papier() {
    var o = fiche.reglages.papier, L = [
      { nom: 'Niveau', l: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 0], dit: function (v) { return v ? v + ', ' + G.NIVEAUX[v - 1].nom : 'De plus en plus dur'; }, c: 'niveau' },
      { nom: 'Grilles', l: [1, 2, 4, 6, 8, 10, 12, 20, 30], dit: String, c: 'nombre' },
      { nom: 'Par page', l: [1, 2, 4, 6], dit: function (v) { return v + (v === 1 ? ', très grande' : v === 2 ? ', grandes' : ''); }, c: 'parPage' },
      { nom: 'Solutions', l: [true, false], dit: function (v) { return v ? 'À la fin' : 'Sans'; }, c: 'solutions' }
    ];
    E.panneau({ id: 'papier-choix', titre: 'Imprimer des grilles', haut: '<div class="reglages">' + L.map(function (x, i) { return '<div><span>' + x.nom + '</span><button type="button" data-i="' + i + '" data-s="-1" aria-label="Moins">−</button><b></b><button type="button" data-i="' + i + '" data-s="1" aria-label="Plus">+</button></div>'; }).join('') + '</div>', boutons: [{ nom: 'Préparer les grilles', fort: true }], pret: function (v, finir, l) {
      function voir() { L.forEach(function (x, i) { v.querySelectorAll('.reglages b')[i].innerHTML = E.lier(x.dit(o[x.c])); }); }
      v.querySelector('.reglages').addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b) return;
        var x = L[+b.dataset.i], n = x.l.length;
        o[x.c] = x.l[(Math.max(0, x.l.indexOf(o[x.c])) + +b.dataset.s + n) % n];
        S.effet('choix');
        voir();
      });
      voir();
      E.viser(l[0]);
    } }).then(function (i) {
      if (i !== 0) return;
      sauver();
      var l = [], v = E.creer('section', { className: 'voile attente', html: '<div class="boite"><p></p></div>' }, app), f = E.activer(v, {});
      (function suite() {
        if (l.length === o.nombre) {
          v.remove();
          f();
          return apercu(l, o, papier);
        }
        v.querySelector('p').textContent = 'Grille ' + (l.length + 1) + ' sur ' + o.nombre + '…';
        var n = o.niveau || 1 + Math.floor(l.length * 10 / o.nombre);
        demanderGrille({ niveau: n, graine: graine() }).then(function (g) {
          if (g) l.push({ depart: g.depart, solution: g.solution, titre: nomNiveau(n) });
          suite();
        });
      })();
    });
  }
  function papierGrille() {
    var g = grille, d = G.decoder(g.depart), moi = g.v.some(function (v, k) { return v && !d[k]; });
    E.panneau({ titre: 'Imprimer cette grille', boutons: [{ nom: 'Comme au début', fort: true }].concat(moi ? { nom: 'Avec mes chiffres' } : []) }).then(function (i) {
      if (i < 0) return pause();
      apercu([{ depart: i ? g.v : d, donnes: i ? d : null, solution: G.decoder(g.solution), titre: nomNiveau(g.niveau) }], { parPage: 1, solutions: false }, pause);
    });
  }
  function apercu(l, o, retour) {
    var pages = P.pages(l, o), nom = 'Sudoku_' + (l.length > 1 ? l.length + '_grilles' : 'grille') + (o.niveau ? '_niveau_' + o.niveau : '') + '.pdf';
    E.panneau({ id: 'apercu', titre: pages.length + (pages.length > 1 ? ' pages' : ' page'), haut: '<div class="feuilles">' + pages.slice(0, 2).concat(pages.length > 2 && o.solutions ? [pages[pages.length - 1]] : []).map(P.svg).join('') + '</div>', colonnes: 2, boutons: [{ nom: 'Imprimer', fort: true, icone: 'imprimer' }, { nom: 'Garder en PDF' }], rester: function (i) {
      if (i === 0) {
        J.dernierPapier = pages;
        P.imprimer(pages);
        M.noter('Impression : ' + l.length + (l.length > 1 ? ' grilles' : ' grille'));
      } else P.garder(pages, nom).then(function (r) { if (r === 'rangé') E.panneau({ titre: 'PDF enregistré', haut: '<p>Il est dans tes téléchargements.</p>', boutons: [{ nom: 'D\'accord', fort: true }] }); });
      return true;
    } }).then(retour);
  }

  // Le temps : il s'arrête dans les menus, et quand plus personne ne joue
  E.surTemps = function (d) {
    if (!grille || ecran !== 'jeu') return;
    var z = E.haut(), h = document.getElementById('chrono');
    touche += d;
    if (tempsDit > 0 && (tempsDit -= d) <= 0) document.getElementById('message').textContent = '';
    if (z && (z.e.id === 'jeu' || z.e.id === 'idee' || z.e.id === 'roue') && touche < INACTIF && !document.hidden) grille.temps += Math.min(d, 1);
    var t = fiche.reglages.chrono ? E.duree(grille.temps) : '';
    if (h && h.textContent !== t) h.textContent = t;
  };

  /**
   * Robot : finit des grilles comme un joueur de ce niveau. Aucune sauvegarde n'est touchée.
   * niveau 0 : débutant (ne connaît que les coups simples, se trompe parfois), 1 : moyen, 2 : expert
   */
  window.SudokuJeu = {
    version: J.VERSION,
    etat: function () { return { ecran: ecran, grille: grille, joueur: joueur, mode: mode, ici: ici, idee: idee, robot: robot, fiche: fiche, ouvrier: !!ouvrier, chocs: grille ? G.conflits(grille.v) : [] }; },
    robot: function (o) {
      o = o || {};
      var force = o.niveau === undefined ? 2 : o.niveau, sait = [3, 6, 9][force], ordre = o.niveaux || [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], rang = 0;
      robot = { finies: [], suite: function (x) {
        robot.finies.push(x);
        setTimeout(partir, o.vitesse ? 50 : 2500);
      } };
      if (!joueur) entrer('robot', 'Robot');
      fiche = { modifie: '', nom: 'Robot', encours: [], finies: [], jours: {}, reglages: Object.assign({}, REGLAGES, { niveau: 1 }) };
      function partir() {
        if (o.grilles && robot.finies.length >= o.grilles) {
          robot.arret = true;
          return;
        }
        neuve(ordre[rang++ % ordre.length]).then(function (r) { ajouter(r); setTimeout(jouer, 300); });
      }
      function jouer() {
        if (!grille || ecran !== 'jeu' || robot.arret) return;
        var delai = o.vitesse || [900, 500, 300][force];
        if (M.fige()) return setTimeout(jouer, 300);
        if (E.haut().e.id !== 'jeu' && !idee) {
          E.ordre('a');
          return setTimeout(jouer, delai);
        }
        if (idee) {
          avancerIdee();
          return setTimeout(jouer, delai);
        }
        var l = fausses(), g = grille.v.slice(), c, r, n = 0;
        if (l.length) {
          ici = l[0];
          gommer();
          return setTimeout(jouer, delai);
        }
        c = G.candidats(g);
        grille.e.forEach(function (m, k) { c[k] &= ~m; });
        while ((r = G.coup(g, c, sait)) && !r.pose && n++ < 60) G.appliquer(g, c, r);
        if (!r || !r.pose) chercherIdee();
        else {
          ici = r.pose.k;
          mode = 'stylo';
          saisir(force === 0 && Math.random() < 0.05 ? r.pose.d % 9 + 1 : r.pose.d);
        }
        if (grille && ecran === 'jeu') setTimeout(jouer, delai);
      }
      partir();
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
    try {
      ouvrier = new Worker('2_Ouvrier_v1.3.js');
      ouvrier.onmessage = function (e) { if (attendus[e.data.id]) attendus[e.data.id](e.data.grille); };
      ouvrier.onerror = function () {
        ouvrier = null;
        Object.keys(attendus).forEach(function (k) { attendus[k](null); });
      };
    } catch (e) { ouvrier = null; }
    info.remove();
    requestAnimationFrame(E.image);
    // Déjà venu jouer ici : tout de suite chez soi, le prénom en haut permet de changer
    connu = d.id && donnees.emplacements[d.id];
    if (connu) {
      entrer(d.id, connu.nom);
      arrivee();
    } else if (!enRobot()) quiJoue();
    J.pret = true;
  }
  window.addEventListener('pagehide', sauver);
  document.addEventListener('visibilitychange', function () { if (document.hidden) sauver(); });
  Promise.race([document.fonts ? Promise.all([document.fonts.load('800 30px Baloo'), document.fonts.load('600 30px Baloo'), document.fonts.load('800 20px Nunito')]) : Promise.resolve(), new Promise(function (r) { setTimeout(r, 2500); })]).then(demarrer, demarrer);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () { J.sansReseau = true; });
})();
