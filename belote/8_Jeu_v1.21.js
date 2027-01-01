/**
 * 8_Jeu - v1.21 - 29/12/2026
 * Déroulement : menus, donnes, scores, sauvegardes, mémoire des joueurs, journal, robot et démarrage.
 * Sauvegarde : { version: 2, emplacements: { "lenny": { modifie, nom, partie, etat, medailles, gagnees, jouees }, … } }
 * Mémoire : { version: 1, joueurs: { "lenny": { donnes, prises, seuil, poids, … } } }
 */
(function () {
  var B = window.Belote, R = B.Regles, C = B.Cerveau, J = B.Joueurs, N = B.Note, Q = B.Paroles, D = B.Dessin, S = B.Son, T = B.Table, M = window.MesJeux;
  B.VERSION = '1.21';
  B.versions['8_Jeu'] = '1.21';
  var CLE = 'belote:sauvegardes', REGLAGES = 'belote:reglages', MEMOIRE = 'belote:memoire', CIBLE = 1000;
  var P = null, joueur = null, emplacement = null, attente = null, robot = null, fil = 0, pause = false, gardes = [], ecranNom = '', compteur = 0, attenduOuvrier = {}, ouvrier = null, noteur = null, revue = null, conseilEnCours = false;
  var reglages = ouvrirCle(REGLAGES) || {}, sauvegardes = lire(), memoire = ouvrirCle(MEMOIRE);
  if (!memoire || !memoire.joueurs) memoire = { version: 1, joueurs: {} };

  // Statistiques : une fiche par joueur, à part des parties. Effacer une partie n'y touche pas
  var X = B.Stats, STATS = 'belote:stats', stats = null;
  function lireStats() {
    stats = ouvrirCle(STATS);
    if (!stats || !stats.joueurs) stats = { version: 1, joueurs: {} };
  }
  /** Fiche d'un joueur. La première fois, elle part des donnes encore dans le journal de l'appareil. */
  function ficheDe(id, nom) {
    if (!stats) lireStats();
    if (stats.joueurs[id]) return stats.joueurs[id];
    var j = ouvrirCle('journal-jeux'), e = sauvegardes.emplacements, n = [0, 0];
    Object.keys(e).forEach(function (k) {
      if (k !== id && k.indexOf(id + '~') || !e[k]) return;
      n[0] += e[k].jouees || 0;
      n[1] += e[k].gagnees || 0;
    });
    stats.joueurs[id] = X.reprendre(X.nouveau(nom), nom, j && j.belote && j.belote.parties || [], n[0], n[1]);
    ecrire(STATS, stats);
    return stats.joueurs[id];
  }
  /** Les notes revues en profondeur, à la demande : { code de la première donne : note }. Sans réseau, le jeu s'en passe. */
  var revues = {};
  fetch('notes_revues.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (l) { revues = l || {}; }).catch(function () { revues = {}; });
  function compterStats(quoi) {
    if (robot || !joueur) return;
    quoi(ficheDe(joueur.id, joueur.nom));
    ecrire(STATS, stats);
  }

  // Sauvegardes
  function ouvrirCle(cle) {
    try {
      var m = JSON.parse(localStorage.getItem(cle));
      return m && typeof m === 'object' ? m : null;
    } catch (e) { return null; }
  }
  function lire() {
    var m = ouvrirCle(CLE);
    return m && m.emplacements ? m : { version: 2, emplacements: {} };
  }
  function ecrire(cle, quoi) {
    if (robot) return;
    try { localStorage.setItem(cle, JSON.stringify(quoi)); } catch (e) { B.sansGarde = true; }
  }
  function sauver() {
    var e = emplacement && sauvegardes.emplacements[emplacement];
    if (!P || !e || robot) return;
    e.modifie = new Date().toISOString();
    e.etat = P;
    ecrire(CLE, sauvegardes);
  }
  function partiesDe(id) {
    var e = sauvegardes.emplacements;
    return Object.keys(e).filter(function (c) { return (c === id || c.indexOf(id + '~') === 0) && e[c] && e[c].etat && e[c].modifie; }).map(function (c) {
      var p = e[c], q = p.etat;
      return { id: c, nom: p.partie, detail: J.NIVEAUX[q.niveau].nom + ', nous ' + q.score[0] + ', eux ' + q.score[1], modifie: p.modifie };
    }).sort(function (a, b) { return b.modifie.localeCompare(a.modifie); });
  }
  function reunir(quoi) {
    var e = sauvegardes.emplacements, l = [], n = 0;
    if (joueur) Object.keys(e).forEach(function (k) {
      if (k !== joueur.id && k.indexOf(joueur.id + '~')) return;
      if (Array.isArray(e[k][quoi])) l = l.concat(e[k][quoi]);
      else n += e[k][quoi] || 0;
    });
    return quoi === 'medailles' || quoi === 'equipiers' ? l : n;
  }

  /** Cran des adversaires en Moyen, pour ce joueur. */
  function cran() {
    var c = joueur && !robot && memoire.crans && memoire.crans[joueur.id];
    return typeof c === 'number' ? c : J.CRAN_DEPART;
  }

  /** Ce que valent les appels de chacun : ceux du joueur s'apprennent donne après donne. */
  function habitudes() { return J.habitudes(joueur && !robot ? memoire.joueurs[joueur.id] : null); }

  // Réflexion à côté de la page. Sans elle, ou si elle tarde, la page réfléchit elle-même
  function reflechir(type, m) {
    return new Promise(function (ok) {
      var id = ++compteur, qui = type === 'carte' || type === 'conseil' || type === 'conseilPrise' || type === 'parler' ? ouvrier : noteur, secours = setTimeout(function () { fin(null); }, type === 'noter' ? m.fond ? 40000 : 20000 : type === 'juger' || type === 'jugerPrise' ? 15000 : 5000);
      function fin(r) {
        clearTimeout(secours);
        delete attenduOuvrier[id];
        ok(r && !r.erreur ? r : B.Taches[type](m));
      }
      if (!qui) {
        setTimeout(function () { fin(null); }, 0);
        return;
      }
      attenduOuvrier[id] = fin;
      qui.postMessage(Object.assign({ id: id, type: type }, m));
    });
  }
  B.Taches = {
    carte: function (m) { return J.jouer(m.vue, m.o); },
    conseil: function (m) {
      return J.conseiller(m.vue, m.habitudes, 60);
    },
    revue: function (m) { return { memoire: J.apprendre(m.memoire || J.nouvelleMemoire(), m.donne, 0) }; },
    // Sans l'autre fil, on ne note que l'essentiel : la page doit rester fluide
    juger: function () { return { avis: null, secours: true }; },
    jugerPrise: function (m) { return { avis: N.prise(m.vue, m.couleur) }; },
    conseilPrise: function (m) { return J.conseilPrise(m.vue); },
    parler: function (m) { return { couleur: J.parler(m.vue, m.o) }; },
    noter: function (m) { return { secours: true, notes: m.places.map(function () { return []; }) }; }
  };
  function lancerOuvrier() {
    function un(perdu) {
      try {
        var o = new Worker('4_Ouvrier_v1.21.js');
        o.onmessage = function (e) { if (attenduOuvrier[e.data.id]) attenduOuvrier[e.data.id](e.data); };
        o.onerror = function () {
          perdu();
          Object.keys(attenduOuvrier).forEach(function (k) { attenduOuvrier[k](null); });
        };
        return o;
      } catch (e) { return null; }
    }
    ouvrier = un(function () { ouvrier = null; });
    noteur = un(function () { noteur = null; });
  }

  /** Attend une promesse. Si la partie a été quittée entre-temps, la suite n'a jamais lieu ; en pause, elle patiente. */
  function tenir(p) {
    var moi = fil;
    return new Promise(function (ok) {
      p.then(function (v) {
        function suite() { if (moi === fil) ok(v); }
        if (pause && moi === fil) gardes.push(suite);
        else suite();
      });
    });
  }
  function souffler(s) { return tenir(T.attendre(s)); }

  // Panneaux
  /**
   * Un écran par-dessus la table. o : { titre, haut, bas, boutons: [{ nom, detail, html, non }], colonnes, choisi, classe, retour }
   * @return {Promise<number>} Rang du bouton, -1 avec B
   */
  function panneau(o) {
    return new Promise(function (ok) {
      var v = T.creer('div', { className: 'voile ' + (o.classe || ''), id: o.id || '' }), z, l = [], fermer;
      v.innerHTML = lier((o.titre ? '<h2>' + o.titre + '</h2>' : '') + (o.haut || '') + '<div class="' + (o.grille || 'colonne') + '"></div>' + (o.bas || ''));
      z = v.querySelector('.' + (o.grille || 'colonne').split(' ')[0]);
      // Au doigt, pas de bouton B : le même retour à toucher, sauf si l'écran en propose déjà un
      if (o.retour !== false && o.id !== 'titre' && o.boutons.length > 1 && !o.boutons.some(function (b) { return /^(Retour|Fermer|Reprendre|Annuler)/.test(b.nom || ''); })) T.creer('button', { className: 'arriere', type: 'button', html: '←<i> Retour</i>' }, v).addEventListener('click', function () {
        S.effet('non');
        finir(-1);
      });
      if (o.colonnes) z.style.gridTemplateColumns = 'repeat(' + o.colonnes + ',1fr)';
      o.boutons.forEach(function (b, i) {
        var e = T.creer('button', { className: 'bt' + (b.non ? ' ferme' : ''), type: 'button', html: b.html || b.nom + (b.detail ? '<small>' + b.detail + '</small>' : '') }, z);
        e.addEventListener('click', function () {
          if (b.non) {
            S.effet('non');
            return;
          }
          S.effet(b.effet || 'oui');
          finir(i);
        });
        l.push(e);
      });
      function finir(i) {
        if (o.rester && i >= 0 && o.rester(i, l)) return;
        fermer();
        v.remove();
        ok(i);
      }
      fermer = T.activer(l, o.choisi || 0, o.retour === false ? null : function () { finir(-1); }, o.autres);
      if (o.pret) o.pret(v, l);
      v.finir = finir;
      B.voile = v;
    });
  }
  function echapper(t) { return String(t).replace(/[<&]/g, function (c) { return c === '<' ? '&lt;' : '&amp;'; }); }
  /** Espace insécable avant ! et ? : jamais seuls à la ligne. */
  function lier(t) { return String(t).replace(/ ([!?:])/g, '\u00a0$1'); }
  function visage(id, humeur) { return D.portrait(id, humeur || 'normal'); }

  // Menus
  function titre() {
    fil++;
    arreterPause();
    P = null;
    ecranNom = 'titre';
    T.vider();
    T.taire();
    montrerTable(false);
    setTimeout(function () {
      if (!stats) lireStats();
      rattraper(joueurRegle().id);
    }, 900);
    var l = Object.keys(J.PERSOS).filter(function (k) { return !J.PERSOS[k].victoires; }).sort(function () { return Math.random() - 0.5; }).slice(0, 4);
    panneau({ id: 'titre', haut: '<div class="bande">' + l.map(function (k) { return visage(k, 'content'); }).join('') + '</div><h1>Belote du café</h1>', boutons: [{ nom: 'Jouer' }, { nom: 'Statistiques' }, { nom: 'Points des cartes' }, { nom: 'Options' }, { nom: 'Quitter', detail: 'Retour à Mes jeux' }], bas: '<p style="opacity:.75">v' + B.VERSION + '</p>', retour: false }).then(function (i) {
      if (i === 0) quiJoue();
      else if (i === 1) statistiques().then(titre);
      else if (i === 2) fichePoints().then(titre);
      else if (i === 3) options(titre);
      else quitter();
    });
  }
  function quitter() {
    sauver();
    window.close();
  }
  function quiJoue() {
    var dernier = M.dernierJoueur(), l = M.JOUEURS.slice();
    ecranNom = 'joueurs';
    sauvegardes = lire();
    if (dernier.invite) l.push({ id: M.idJoueur(dernier.invite), nom: dernier.invite });
    l.sort(function (a, b) { return (b.id === dernier.id) - (a.id === dernier.id); });
    M.demander({ titre: 'Qui joue ?', choix: l.map(function (j) {
      var n = partiesDe(j.id).length;
      return { nom: j.nom, detail: n ? n + (n > 1 ? ' parties' : ' partie') : 'Nouveau' };
    }).concat({ nom: 'Invité', detail: 'Écris ton prénom' }), colonnes: 2, choisi: 0 }).then(function (i) {
      if (i < 0) titre();
      else if (l[i]) entrer(l[i].id, l[i].nom);
      else M.nommer({}).then(function (nom) {
        if (nom === null) quiJoue();
        else entrer(M.idJoueur(nom), nom);
      });
    });
  }
  function entrer(id, nom) {
    M.retenirJoueur(id, nom);
    joueur = { id: id, nom: nom };
    ficheDe(id, nom);
    M.choisirPartie({ joueur: id, prenom: nom, parties: partiesDe(id) }).then(function (r) {
      if (!r) quiJoue();
      else if (!r.nouvelle) reprendre(r.id);
      else {
        attente = { id: r.id, nom: r.nouvelle };
        choisirNiveau();
      }
    });
  }
  function choisirNiveau() {
    ecranNom = 'niveau';
    var avant = reglages['niveau ' + joueur.id];
    M.demander({ titre: 'Quelle difficulté ?', choix: J.NIVEAUX.map(function (n) { return { nom: n.nom, detail: n.detail }; }), colonnes: 1, choisi: avant === undefined ? 0 : avant }).then(function (i) {
      if (i < 0) quiJoue();
      else {
        reglages['niveau ' + joueur.id] = i;
        ecrire(REGLAGES, reglages);
        choisirPartenaire(i);
      }
    });
  }
  function ouverts() {
    var g = reunir('gagnees');
    return Object.keys(J.PERSOS).filter(function (k) { return (J.PERSOS[k].victoires || 0) <= g; });
  }
  function choisirPartenaire(niveau) {
    ecranNom = 'partenaire';
    var tous = Object.keys(J.PERSOS), libres = ouverts(), dernier = tous.indexOf(reglages['ami ' + joueur.id]);
    panneau({ titre: 'Qui joue avec toi ?', grille: 'persos', choisi: dernier < 0 ? tous.length : dernier, boutons: tous.map(function (k) {
      var p = J.PERSOS[k], non = libres.indexOf(k) < 0;
      return { non: non, html: non ? '<div class="mystere">?</div>Surprise<small>Gagne ' + p.victoires + (p.victoires > 1 ? ' parties' : ' partie') + '</small>' : visage(k) + p.nom + '<small>' + p.style + '</small>' };
    }).concat({ html: '<div class="mystere">🎲</div>Au hasard<small>Surprise !</small>' }), bas: '<p id="phrase"></p>', pret: function (v, l) {
      // La phrase du personnage choisi
      var dire = function () {
        var i = l.findIndex(function (e) { return e.classList.contains('vise'); }), k = tous[i];
        v.querySelector('#phrase').textContent = !k ? 'Un partenaire tiré au sort.' : libres.indexOf(k) < 0 ? 'Un invité surprise attend ta victoire.' : J.PERSOS[k].phrase + ' Ruse pour gagner : ' + Math.round(J.PERSOS[k].feinte * 100) + ' %';
      };
      new MutationObserver(dire).observe(v.querySelector('.persos'), { subtree: true, attributes: true, attributeFilter: ['class'] });
      dire();
    } }).then(function (i) {
      if (i < 0) return choisirNiveau();
      var ami = tous[i];
      if (ami) reglages['ami ' + joueur.id] = ami;
      else {
        delete reglages['ami ' + joueur.id];
        ami = libres[Math.floor(Math.random() * libres.length)];
      }
      ecrire(REGLAGES, reglages);
      nouvelle(niveau, ami);
    });
  }
  function adversaires(ami) {
    var l = ouverts().filter(function (k) { return k !== ami; }), a = l.splice(Math.floor(Math.random() * l.length), 1)[0];
    return [a, l[Math.floor(Math.random() * l.length)]];
  }
  function partieNeuve(niveau, ami) {
    var a = adversaires(ami);
    return { version: 1, niveau: niveau, persos: ['', a[0], ami, a[1]], score: [0, 0], litige: 0, donneur: Math.floor(Math.random() * 4), donnes: 0, donne: null, humeurs: null, compte: false, annonces: !!reglages.annonces, pire: 0, histoire: [], remarques: null };
  }
  function nouvelle(niveau, ami) {
    emplacement = attente.id;
    P = partieNeuve(niveau, ami);
    sauvegardes.emplacements[emplacement] = { modifie: new Date().toISOString(), nom: joueur.nom, partie: attente.nom, etat: P, medailles: [], equipiers: [], gagnees: 0, jouees: 0 };
    sauver();
    lancer(true);
  }
  function reprendre(cle) {
    emplacement = cle;
    P = JSON.parse(JSON.stringify(sauvegardes.emplacements[cle].etat));
    lancer(false);
  }
  function montrerTable(oui) {
    ['score', 'boutonPause', 'boutonConseil', 'boutonSignaler', 'boutonBelote', 'dernierPli', 'message'].forEach(function (k) { T[k].style.visibility = oui ? '' : 'hidden'; });
    [].forEach.call(document.querySelectorAll('.siege'), function (s) { s.style.visibility = oui ? '' : 'hidden'; });
  }

  // La table
  function jeton(d) {
    for (var p = 0; p < 4; p++) T.jeton(p, d.preneur === p ? D.icone(d.atout) : d.donneur === p ? '<small>D</small>' : '');
  }
  function asseoir() {
    for (var p = 1; p < 4; p++) T.asseoir(p, P.persos[p], p === 2 ? 'Avec toi' : J.PERSOS[P.persos[p]].style);
  }
  function enDonne(d) { return d && d.preneur >= 0 ? d.pts.map(function (x, i) { return x + (d.dites === 2 && (d.belote & 1) === i ? 20 : 0); }) : null; }
  /** Dessine toute la donne telle qu'elle est : à la reprise, ou quand l'écran change de forme. */
  function redessiner() {
    if (!P || !P.donne || ecranNom !== 'table' || !T.mainAffichee) return;
    var d = P.donne;
    if (d.fini) return;
    T.montrerMain(d.mains[0], d.atout);
    if (d.preneur < 0) T.retournee(d.retourne);
    d.pli.forEach(function (c, i) { T.jouer(c, (d.entame + i) % 4, i, true); });
  }
  T.redessiner = redessiner;
  function dosDe(d) { for (var p = 1; p < 4; p++) T.dos(p, R.compter(d.mains[p])); }
  function message(t) { T.message.innerHTML = lier(t || ''); }
  function montrerPli(d) {
    var p = d && d.plis.length && !d.fini ? d.plis[d.plis.length - 1] : null;
    T.ecrirePli(p, p ? p.gagnant ? echapper(personne(p.gagnant)) : 'toi' : '');
  }
  /** Le dernier pli en grand : qui a joué quoi. */
  T.surPli = function () {
    var d = P && P.donne, p;
    if (pause || robot || ecranNom !== 'table' || !d || !d.plis.length || d.fini || document.querySelector('.voile')) return;
    p = d.plis[d.plis.length - 1];
    pause = true;
    T.arret = true;
    panneau({ titre: 'Dernier pli', haut: '<div class="grandPli">' + p.cartes.map(function (c, k) {
      var q = p.entame + k & 3;
      return '<div class="' + (q === p.gagnant ? 'gagne' : '') + '"><i class="c' + c + '"></i>' + (q ? echapper(personne(q)) : 'Toi') + '</div>';
    }).join('') + '</div><p>' + (p.gagnant ? echapper(personne(p.gagnant)) + ' gagne ' : 'Tu gagnes ') + p.points + ' points.</p>', retour: false, boutons: [{ nom: 'Continuer' }, { nom: '👎 Mal joué' }] }).then(function (i) {
      if (i === 1) return detailler(d.plis.length - 1);
      arreterPause();
    });
  };
  function article(c) { return ((c & 7) === 7 ? 'l\'' : (c & 7) === 5 ? 'la ' : 'le ') + R.nom(c); }
  function preneurDit(d) { return d.preneur ? echapper(personne(d.preneur)) : 'Toi'; }
  function personne(p) { return p ? J.PERSOS[P.persos[p]].nom : joueur ? joueur.nom : 'Robot'; }

  // Ce que disent les personnages. Les plus jeunes gardent une table calme, sauf s'ils choisissent autre chose
  function joueurRegle() {
    var d = joueur || M.dernierJoueur() || {};
    return { id: d.id || M.idJoueur(d.invite || ''), nom: d.nom || d.invite || '' };
  }
  function ambiance() {
    var id = joueurRegle().id, a = reglages['ambiance ' + id];
    return a === undefined ? id === 'mae' || id === 'lenny' ? 0 : 2 : a;
  }
  function phrase(p, quoi, couleur, a, c) {
    return Q.phrase(P.persos[p], quoi, ambiance(), { n: a === undefined ? '' : echapper(personne(a)), c: c, atout: couleur === undefined ? '' : R.COULEURS[couleur] + ' ' + D.icone(couleur) });
  }
  /** Une réplique, avec le visage qui va avec, et la réponse de l'autre. */
  function repliquer(x) {
    var moi = fil;
    // Le temps de lire et de rire : une longue phrase reste plus longtemps
    var t = phrase(x.p, x.quoi, undefined, x.a, x.c), s = 1.6 + t.length * 0.032;
    T.dire(x.p, t, s);
    T.humeur(x.p, x.humeur, s);
    T.envoler(x.p, { colere: '💢', rire: '😂', boude: '🌧️', content: '' }[x.humeur] || '');
    if (x.humeur === 'colere' && ambiance() > 1 && Q.explose(P.persos[x.p])) T.trembler();
    if (x.reponse) T.attendre(1.6).then(function () { if (moi === fil && !pause && ecranNom === 'table') repliquer(Object.assign({ a: x.p }, x.reponse)); });
    return s;
  }
  /**
   * Après chaque pli : le partenaire réagit au choix du joueur, ou la table commente ce que tout le monde a vu.
   * @param {Promise} avis Jugement de la carte du joueur dans ce pli
   */
  function reagir(d, t, avis) {
    var moi = fil, n = d.plis.length, a = ambiance();
    Promise.race([avis || Promise.resolve(null), T.attendre(1.2).then(function () { return null; })]).then(function (r) {
      if (moi !== fil || pause || ecranNom !== 'table' || P.donne !== d || d.plis.length !== n || d.pli.length) return;
      var ami = P.persos[2], q;
      if (r && r.genre === 'beau' && Math.random() < 0.8) {
        repliquer(a && Math.random() < 0.25 ? { p: Math.random() < 0.5 ? 1 : 3, quoi: 'jaloux', humeur: 'surpris', a: 0 } : { p: 2, quoi: 'bravo', humeur: 'content', a: 0 });
        return;
      }
      // Jamais deux reproches de suite : on joue pour s'amuser
      if (r && r.perte && !(t.gagnant === 0 && r.genre === 'petite') && P.reproche !== P.donnes + '-' + (n - 1) && Q.veut(ami, 'grogne', a, r.genre === 'erreur' ? 1.6 : 0.6)) {
        P.reproche = P.donnes + '-' + n;
        repliquer(a ? { p: 2, quoi: r.faute, humeur: 'colere', a: 0 } : { p: 2, quoi: 'encourage', humeur: 'content', a: 0 });
        return;
      }
      q = Q.surPli(t, d.atout, P.persos, a, R);
      if (q) repliquer(q);
    });
  }
  /** Le joueur réfléchit longtemps : quelqu'un s'impatiente, une fois par donne au plus. */
  function impatience(d) {
    var moi = fil, tours = d.plis.length;
    if (robot || P.attente === P.donnes || ambiance() < 1) return;
    T.attendre(25).then(function () {
      if (moi !== fil || pause || document.hidden || ecranNom !== 'table' || !P || P.donne !== d || d.main !== 0 || d.plis.length !== tours || d.fini || P.attente === P.donnes) return;
      P.attente = P.donnes;
      repliquer({ p: 1 + Math.floor(Math.random() * 3), quoi: 'attente', humeur: 'pense', a: 0 });
    });
  }
  /** Un appui, au doigt, à la manette ou au clavier : pour passer une scène. */
  function unAppui() {
    return new Promise(function (ok) {
      function fait() {
        ['click', 'keyup'].forEach(function (e) { window.removeEventListener(e, fait, true); });
        T.surRelache = null;
        ok();
      }
      ['click', 'keyup'].forEach(function (e) { window.addEventListener(e, fait, true); });
      T.surRelache = fait;
    });
  }
  /** Fin de donne : une petite scène à la table, avant les comptes. */
  async function scene(d) {
    var f = d.fini, l, a = ambiance(), prise = (d.avisPrises || []).filter(function (x) { return x.genre === 'erreur'; })[0], i;
    if (robot) return;
    if (d.muette && d.belote === 0) l = [{ p: 2, quoi: a ? 'oubli' : 'encourage', humeur: a ? 'colere' : 'content', a: 0 }];
    else if (a && prise && prise.prise < 0 && J.NIVEAUX[P.niveau].aide < 2 && f.resultat === 'fait' && d.preneur & 1) l = [{ p: 2, quoi: 'passer', humeur: 'fache', a: 0 }];
    else l = Q.surDonne({ preneur: d.preneur, resultat: f.resultat, capot: f.capot }, P.persos, a);
    if (!l.length) return;
    for (i = 0; i < l.length; i++) {
      prise = repliquer(l[i]);
      await tenir(Promise.race([T.attendre(i < l.length - 1 ? Math.min(2.4, prise * 0.7) : prise - 0.6), unAppui()]));
    }
    T.taire();
  }

  function lancer(neuve) {
    fil++;
    pause = false;
    gardes = [];
    ecranNom = 'table';
    T.vider();
    T.mainAffichee = [];
    montrerTable(true);
    nommerBelote(P.donne);
    T.boutonConseil.style.visibility = J.NIVEAUX[P.niveau].aide ? '' : 'hidden';
    asseoir();
    T.ecrireScore(P.score, enDonne(P.donne), P.donne && objectif(P.donne));
    M.commencer('Partie ' + J.NIVEAUX[P.niveau].nom, function () { return 'donne ' + (P ? P.donnes : 0); });
    boucle(neuve);
  }
  async function boucle(neuve) {
    // Première partie avec aide : la fiche des points d'abord
    if (neuve && !robot && J.NIVEAUX[P.niveau].aide === 2 && !reglages['fiche ' + joueur.id]) {
      reglages['fiche ' + joueur.id] = true;
      ecrire(REGLAGES, reglages);
      await tenir(fichePoints('C\'est parti !'));
    }
    if (neuve && !robot) {
      T.dire(2, 'On fait équipe, ' + echapper(personne(0)) + ' !', 2);
      T.humeur(2, 'content', 2);
      await souffler(1.4);
    }
    for (;;) {
      if (P.fini) return finDePartie();
      if (!P.donne) await distribuer();
      else {
        T.vider();
        T.mainAffichee = [];
        dosDe(P.donne);
        jeton(P.donne);
        redessiner();
        if (P.donne.atout >= 0) T.ecrireAtout(P.donne.atout, preneurDit(P.donne));
      }
      if (P.donne.preneur < 0 && !await encheres()) continue;
      if (!P.donne.fini) await jouerDonne();
      await finDeDonne();
    }
  }
  async function distribuer() {
    var d, k, p;
    P.donneur = (P.donneur + 1) % 4;
    P.donne = d = R.donner(P.donneur, R.melanger(R.hasard), P.annonces);
    P.debut = Date.now();
    P.donnes++;
    P.compte = false;
    P.remarques = null;
    P.choix = null;
    revue = null;
    P.humeurs = P.persos.map(function (id) { return id ? J.humeur(id) : 0; });
    sauver();
    T.vider();
    T.taire();
    montrerPli(d);
    nommerBelote(d);
    jeton(d);
    T.ecrireScore(P.score, null);
    message(P.donneur ? echapper(personne(P.donneur)) + ' distribue' : 'Tu distribues');
    S.effet('melanger');
    await souffler(0.55);
    for (k = 1; k <= 8; k++) {
      p = (P.donneur + k) % 4;
      S.effet('donner');
      // Trois cartes chacun, puis deux
      if (p) T.dos(p, k <= 4 ? 3 : 5);
      else {
        var l = R.cartes(d.mains[0]), premieres = 0, rang = (0 - P.donneur + 3) % 4;
        d.paquet.slice(rang * 3, rang * 3 + 3).forEach(function (c) { premieres |= 1 << c; });
        T.montrerMain(k <= 4 ? premieres : d.mains[0], -1, P.donneur ? T.geometrie().sieges[P.donneur] : [T.geometrie().cx, T.geometrie().cy]);
        if (!l.length) return;
      }
      await souffler(0.13);
    }
    T.retournee(d.retourne);
    S.effet('carte');
    await souffler(0.5);
  }
  /** Vrai si quelqu'un a pris. */
  async function encheres() {
    var d = P.donne, p, c, r, o, niveau = J.NIVEAUX[P.niveau], w;
    for (;;) {
      p = d.parle;
      T.tour(p);
      if (p || robot) {
        T.humeur(p, 'pense');
        o = { humeur: P.humeurs[p], niveau: P.niveau, ami: p === 2 || p === 0, perso: P.persos[p] || 'marcel', marque: [P.score[p & 1], P.score[1 - (p & 1)]], cible: CIBLE };
        // Ton partenaire pèse vraiment sa main, pendant qu'il fait mine de réfléchir
        if (p === 2) c = (await Promise.all([reflechir('parler', { vue: C.vue(d, p), o: o, habitudes: habitudes() }), souffler(0.5)]))[0].couleur;
        else {
          c = J.parler(C.vue(d, p), o);
          await souffler(0.4 + Math.random() * 0.5);
        }
      } else c = await demanderPrise(d, niveau);
      w = d.tour;
      if (!p && !robot) {
        d.cinq = d.mains[0];
        jugerPrise(d, c);
      }
      r = R.parler(d, c);
      sauver();
      if (p) {
        T.dire(p, c >= 0 ? phrase(p, 'prise', c) : phrase(p, 'passe'), c >= 0 ? 2.2 : 1.3);
        T.humeur(p, c >= 0 ? 'content' : 'normal', 2);
      } else T.dire(0, c >= 0 ? 'Je prends à ' + R.COULEURS[c] + ' ' + D.icone(c) : 'Je passe.', 1.3);
      if (r === 'redonne') {
        await souffler(0.7);
        message('Personne ne prend : on redonne');
        await souffler(1.4);
        P.donne = null;
        sauver();
        return false;
      }
      if (r === 'prise') break;
      S.effet('tour');
      await souffler(0.35);
      if (d.tour !== w) {
        message('2e tour : choisis une autre couleur');
        await souffler(0.7);
      }
    }
    message('');
    S.effet('prise');
    T.tour(-1);
    jeton(d);
    T.ecrireAtout(d.atout, preneurDit(d));
    // La carte prise : en grand, le temps de la lire, puis elle part chez le preneur
    c = d.retourne;
    T.grandir(c);
    message((p ? echapper(personne(p)) + ' prend ' : 'Tu prends ') + (d.atout === c >> 3 ? '' : 'à ' + R.COULEURS[d.atout] + ' et reçoi' + (p ? 't ' : 's ')) + article(c));
    await souffler(1.9);
    T.donnerCarte(c, p);
    S.effet('donner');
    if (p) await souffler(0.4);
    message('');
    T.retournee(null);
    if (!p) T.briller(c);
    T.montrerMain(d.mains[0], d.atout, [T.geometrie().cx, T.geometrie().cy]);
    dosDe(d);
    T.ecrireScore(P.score, enDonne(d), objectif(d));
    await souffler(0.7);
    return true;
  }
  function demanderPrise(d, niveau) {
    var conseil = J.conseilPrise(C.vue(d, 0)), l = [], z = T.choix, marque = -1;
    S.effet('tour');
    if (d.tour === 0) l = [{ c: d.retourne >> 3, html: 'Je prends ' + D.icone(d.retourne >> 3) }];
    else for (var s = 0; s < 4; s++) if (s !== d.retourne >> 3) l.push({ c: s, html: R.COULEURS[s].charAt(0).toUpperCase() + R.COULEURS[s].slice(1) + ' ' + D.icone(s) });
    l.push({ c: -1, html: 'Je passe' });
    message('');
    if (niveau.aide === 2) marque = conseil.couleur;
    return tenir(new Promise(function (ok) {
      z.innerHTML = '<div class="dit">' + (niveau.aide === 2 ? '★ ' + raisonPrise(conseil) : d.tour ? 'Quel atout ?' : 'Tu prends à ' + R.COULEURS[d.retourne >> 3] + ' ?') + '</div>';
      z.hidden = false;
      var bs = l.map(function (o) {
        var b = T.creer('button', { className: 'bt', type: 'button', html: o.html + (niveau.aide === 2 && o.c === marque ? ' ★' : '') }, z);
        b.addEventListener('click', function () {
          S.effet('oui');
          z.hidden = true;
          fermer();
          fermerPrise = null;
          T.surConseil = null;
          message('');
          ok(o.c);
        });
        return b;
      }), fermer = T.activer(bs, niveau.aide === 2 ? l.findIndex(function (o) { return o.c === marque; }) : l.length - 1, null, { y: function () { if (T.surConseil) T.surConseil(); } });
      fermerPrise = fermer;
      T.surConseil = niveau.aide ? function () {
        var dit = z.firstChild;
        if (dit.dataset.vu) return;
        dit.dataset.vu = 1;
        dit.innerHTML = '…';
        d.prisesConseillees = (d.prisesConseillees || []).concat(d.tour);
        compterStats(function (s) { s.conseils++; });
        reflechir('conseilPrise', { vue: C.vue(d, 0), habitudes: habitudes() }).then(function (r) { dit.innerHTML = '★ ' + raisonPrise(r); });
      } : null;
    }));
  }
  var fermerPrise = null;
  // Belote : le joueur la dit avant de poser le roi ou la dame d'atout. S'il oublie, elle ne compte pas
  var armee = false;
  function armer(oui) {
    armee = oui;
    T.boutonBelote.classList.toggle('vise', oui);
  }
  function nommerBelote(d) {
    T.boutonBelote.textContent = d && d.belote === 0 && d.dites === 1 && !d.muette ? 'Rebelote' : 'Belote';
    T.boutonBelote.hidden = !d || d.preneur < 0 || !!d.fini;
  }
  T.surAnnonce = function () {
    var d = P && P.donne;
    if (pause || robot || ecranNom !== 'table' || !d || d.preneur < 0 || d.fini || document.querySelector('.voile')) return;
    if (d.belote !== 0 || d.dites > 1) message(d.dites > 1 ? 'Belote et rebelote : c\'est fait' : 'Il faut le roi et la dame d\'atout ' + D.icone(d.atout, true));
    else if (d.muette) message('Trop tard : belote oubliée');
    else {
      armer(!armee);
      S.effet(armee ? 'belote' : 'choix');
      message(armee ? '« ' + (d.dites ? 'Rebelote' : 'Belote') + ' ! » Pose le roi ou la dame d\'atout' : '');
    }
  };
  function raisonPrise(c) {
    if (c.couleur >= 0) return (c.points > C.SEUIL[0] + 18 ? 'Très belle main : prends à ' : 'Prends à ') + R.COULEURS[c.couleur] + ' ' + D.icone(c.couleur, true);
    return c.points > C.SEUIL[0] - 8 ? 'Un peu juste : passe' : 'Main trop faible : passe';
  }
  function modeles() {
    var m = joueur && !robot && J.NIVEAUX[P.niveau].retient && memoire.joueurs[joueur.id];
    return m && m.donnes >= 10 ? [J.modele(m), C.MODELE, C.MODELE, C.MODELE] : null;
  }
  async function jouerDonne() {
    var d = P.donne, niveau = J.NIVEAUX[P.niveau], p, r, c, rep, connus = modeles(), g, avis = null;
    armer(false);
    montrerPli(d);
    nommerBelote(d);
    if (d.annonces && !d.plis.length && !d.pli.length) await direAnnonces(d);
    while (!d.fini) {
      p = d.main;
      T.tour(p);
      if (p || robot) {
        T.humeur(p, 'pense');
        rep = await tenir(Promise.all([reflechir('carte', { vue: C.vue(d, p), o: { niveau: robot && !p ? robot.niveau : P.niveau, ami: p === 2 || !!robot && !p && robot.niveau > 1, perso: P.persos[p] || 'marcel', modeles: connus, cran: cran(), habitudes: habitudes() } }), T.attendre(0.32 + Math.random() * 0.45)]));
        c = rep[0].carte;
        // Retenu pour « Revoir la donne »
        if (rep[0].ruse) d.ruses = (d.ruses || []).concat({ pli: d.plis.length, place: p });
        if (rep[0].feinte) d.feintes = (d.feintes || []).concat({ pli: d.plis.length, place: p });
        T.humeur(p, 'normal');
      } else c = await demanderCarte(d, niveau);
      g = d.pli.length;
      rep = robot ? null : juger(d, p, c);
      if (!p) avis = rep;
      r = R.jouer(d, c, !p && !robot && !armee);
      armer(false);
      nommerBelote(d);
      if (d.fini) compter(d);
      sauver();
      T.jouer(c, p, g);
      if (p) T.dos(p, R.compter(d.mains[p]));
      else T.montrerMain(d.mains[0], d.atout);
      if (r.belote) {
        T.dire(p, r.belote === 1 ? 'Belote !' : 'Rebelote !', 1.8);
        S.effet('belote');
        T.humeur(p, 'content', 2);
        if (!p && r.belote === 2) medaille('belote');
      }
      if (!r.pli) {
        await souffler(0.12);
        continue;
      }
      T.tour(-1);
      T.maitre(r.pli.cartes[(r.pli.gagnant - r.pli.entame + 4) % 4]);
      S.effet('gagne');
      if (!(r.pli.gagnant & 1)) M.vibrer(18);
      if (!d.fini) reagir(d, r.pli, avis);
      avis = null;
      await souffler(0.95);
      T.ramasser(r.pli.cartes, r.pli.gagnant, r.pli.points);
      T.ecrireScore(P.score, enDonne(d), objectif(d));
      montrerPli(d);
      await souffler(0.42);
    }
  }
  /** Juge une prise. Si elle est douteuse, ses cinq cartes vont au journal : de quoi la rejouer pour la note revue. */
  function jugerPrise(d, c) {
    var v = C.vue(d, 0), donne = P.donnes, tour = d.tour, nom = function (x) { return ['7', '8', '9', '10', 'V', 'D', 'R', 'A'][x & 7] + '♠♥♦♣'.charAt(x >> 3); };
    // Un choix soufflé ne compte pas
    if (d.prisesConseillees && d.prisesConseillees.indexOf(tour) >= 0) return;
    v.paroles = v.paroles.slice();
    attendre(reflechir('jugerPrise', { vue: v, couleur: c, habitudes: habitudes() }).then(function (r) {
      var a = r.avis;
      if (!a) return;
      d.avisPrises = (d.avisPrises || []).concat(a);
      if (a.perte) M.noter('Prise à revoir : donne ' + donne + ', tour ' + (tour + 1) + ', donneur ' + d.donneur + ', ' + (c < 0 ? 'passe' : 'prend à ' + R.COULEURS[c]) + ', retourne ' + nom(d.retourne) + ', ' + R.cartes(v.main).map(nom).join(' '));
    }));
  }
  /** Les jugements pas encore rendus : la note de la donne les attend. */
  var enAttente = [];
  function attendre(p) {
    enAttente.push(p);
    p.then(function () { enAttente.splice(enAttente.indexOf(p), 1); });
    return p;
  }
  /** Fait juger une carte par l'autre fil, pendant que la partie continue. Le résultat reste dans la donne. */
  function juger(d, p, c) {
    var v = C.vue(d, p), n = d.plis.length;
    if (R.cartes(R.permises(v.main, v.pli, v.atout)).length < 2) return null;
    if (!p && d.conseille === n) return null;
    // Ses cartes à lui sont rejouées jusqu'au bout : la note doit être juste
    return attendre(reflechir('juger', { vue: v, carte: c, habitudes: habitudes(), fond: !p && J.NIVEAUX[P.niveau].aide < 2 }).then(function (r) {
      if (r.secours) return null;
      d.avis = d.avis || {};
      (d.avis[p] = d.avis[p] || {})[n] = r.avis;
      return r.avis;
    }));
  }
  async function direAnnonces(d) {
    for (var k = 1; k <= 4; k++) {
      var p = (d.donneur + k) % 4, l = d.tirages.filter(function (a) { return a.place === p; });
      if (!l.length) continue;
      T.dire(p, l.map(function (a) { return a.type === 'carré' ? 'Carré de ' + R.NOMS[a.rang] + (a.rang === 2 || a.rang === 3 || a.rang === 7 ? '' : 's') : a.type.charAt(0).toUpperCase() + a.type.slice(1) + (a.compte ? ' ' + (a.rang === 7 ? 'à l\'as' : a.rang === 5 ? 'à la dame' : 'au ' + R.NOMS[a.rang]) : ''); }).join(', ') + ' !', 2.2);
      S.effet('oui');
      await souffler(1.3);
    }
  }
  async function demanderCarte(d, niveau) {
    var v = C.vue(d, 0), ok = R.permises(v.main, v.pli, v.atout), rep = null, rang = -1, debut = d.pli.length === 0;
    message('');
    if (niveau.aide === 2) {
      rep = await tenir(reflechir('conseil', { vue: v, habitudes: habitudes() }));
      rang = rep.carte;
      message(d.belote === 0 && !d.muette && rep.carte >> 3 === d.atout && ((rep.carte & 7) === 5 || (rep.carte & 7) === 6) ? '★ Dis d\'abord « ' + (d.dites ? 'Rebelote' : 'Belote') + ' », puis joue cette carte' : '★ ' + rep.raison);
    } else if (debut && niveau.aide && appelDuPartenaire(v)) message(appelDuPartenaire(v));
    else if (debut && d.plis.length === 0) message('À toi de commencer');
    else if (d.plis.length < 2 && P.donnes < 3) message('À toi !');
    S.effet('tour');
    impatience(d);
    var promesse = T.demanderCarte(ok, ok !== v.main, rang);
    if (rep) T.conseiller(rep.carte);
    T.surConseil = niveau.aide === 1 ? function () {
      if (conseilEnCours) return;
      conseilEnCours = true;
      compterStats(function (s) { s.conseils++; });
      message('…');
      tenir(reflechir('conseil', { vue: v, habitudes: habitudes() })).then(function (r) {
        conseilEnCours = false;
        if (P.donne !== d || d.main !== 0 || d.fini) return;
        message('★ ' + r.raison);
        T.conseiller(r.carte);
        // Un choix soufflé ne compte pas dans la note
        d.conseille = d.plis.length;
        d.conseilles = (d.conseilles || []).concat(d.plis.length);
      });
    } : null;
    T.refuser = function (c) { message(refus(v, c)); };
    var c = await tenir(promesse);
    T.surConseil = null;
    message('');
    return c;
  }
  /** Le partenaire a montré une couleur en se défaussant : le dire à celui qui apprend. */
  function appelDuPartenaire(v) {
    var a = B.Manuel.appels(v, habitudes()).filter(function (x) { return x.place === 2 && v.main >>> 8 * x.couleur & 255; })[0];
    return a ? personne(2) + ' t\'appelle à ' + R.COULEURS[a.couleur] + ' ' + D.icone(a.couleur, true) : '';
  }
  /** Pourquoi une carte est interdite. */
  function refus(v, c) {
    var s = v.pli[0] >> 3;
    if (v.main >>> 8 * s & 255 && c >> 3 !== s) return 'Il faut fournir du ' + R.COULEURS[s] + ' ' + D.icone(s, true);
    if (s === v.atout || c >> 3 === v.atout) return 'Il faut monter : joue un atout plus fort';
    return 'Il faut couper avec un atout ' + D.icone(v.atout, true);
  }

  // Comptes
  /** Ajoute les points tout de suite, une seule fois : rien ne se perd si on ferme la page. */
  function compter(d) {
    var f = d.fini, t = d.preneur & 1, g;
    if (P.compte) return;
    P.compte = true;
    // La première donne sert de nom à la partie, pour retrouver sa note revue
    if (!P.cle) P.cle = R.coder(d);
    f.avant = P.score.slice();
    P.score[0] += f.marque[0];
    P.score[1] += f.marque[1];
    f.recu = 0;
    if (f.resultat === 'litige') P.litige += f.litige;
    else if (P.litige) {
      g = f.resultat === 'fait' ? t : 1 - t;
      P.score[g] += P.litige;
      f.recu = P.litige;
      f.recuPar = g;
      P.litige = 0;
    }
    P.pire = Math.max(P.pire, P.score[1] - P.score[0]);
    P.histoire = P.histoire.concat([f.resultat.charAt(0) + d.preneur]).slice(-40);
    if ((P.score[0] >= CIBLE || P.score[1] >= CIBLE) && P.score[0] !== P.score[1] && !P.litige) P.fini = { gagnant: P.score[0] > P.score[1] ? 0 : 1 };
    noterDonne(d);
    if (!robot) {
      compterStats(function (s) { X.donne(s, d, { code: R.coder(d), niveau: P.niveau, persos: P.persos, oubliee: d.muette && d.belote === 0, temps: Math.min(300, Math.max(0, (Date.now() - (P.debut || Date.now())) / 1000)) }); });
      if (f.capot === 0) medaille('capot');
      if (t === 1 && f.resultat === 'dedans') medaille('dedans');
      apprendre(d);
    }
  }
  /** Une ligne par donne dans le journal, avec la donne entière : de quoi la rejouer et améliorer les ordinateurs. */
  function noterDonne(d) {
    var f = d.fini, cinq = d.cinq && d.depart ? R.cartes(d.depart[0]).reduce(function (x, c, i) { return x | (d.cinq >>> c & 1) << i; }, 0) : 0;
    M.noter('Donne ' + P.donnes + ' [' + R.coder(d) + '] ' + J.NIVEAUX[P.niveau].nom + ', ' + (d.preneur ? personne(d.preneur) + ' prend' : 'prise') + ', ' + f.resultat + ', nous ' + f.marque[0] + ', eux ' + f.marque[1] + (d.muette ? ', belote oubliée' : '') + (cinq ? ', main ' + (256 + cinq).toString(16).slice(1) : ''));
  }
  function apprendre(d) {
    var id = joueur.id, moi = P;
    P.choix = null;
    revue = reflechir('revue', { donne: JSON.parse(JSON.stringify(d)), memoire: memoire.joueurs[id] || null }).then(function (r) {
      // Avec la carte conseillée à chaque tour, ce n'est pas sa façon de jouer
      if (P !== moi || J.NIVEAUX[P.niveau].aide < 2) {
        memoire.joueurs[id] = r.memoire;
        ecrire(MEMOIRE, memoire);
      }
      return noter(d, moi, id);
    });
  }
  /** Les notes de la table pour cette donne : ce qui n'a pas été jugé en jouant l'est maintenant. */
  function noter(d, partie, id) {
    var aide = J.NIVEAUX[partie.niveau].aide > 1, h = habitudes();
    return Promise.all(enAttente.slice()).then(function () { return reflechir('noter', { donne: JSON.parse(JSON.stringify(d)), places: [0, 1, 2, 3], avis: d.avis || {}, habitudes: h }); }).then(function (r) {
      if (r.secours) return partie.remarques = [];
      var t = r.notes.map(function (l) { return l.reduce(N.ajouter, N.vide()); }), souffles = d.conseilles || [], miens = r.notes[0].filter(function (x) { return souffles.indexOf(x.pli) < 0; });
      t[0] = miens.reduce(N.ajouter, N.vide());
      (d.avisPrises || []).forEach(function (x) { N.ajouter(t[0], x); });
      if (d.muette && d.belote === 0) N.ajouter(t[0], N.OUBLI);
      partie.remarques = miens.filter(function (x) { return x.genre !== 'juste'; });
      partie.choix = t[0];
      partie.notes = (partie.notes || [0, 1, 2, 3].map(N.vide)).map(function (x, p) { return N.reunir(x, t[p]); });
      // Avec la bonne carte montrée à chaque tour, il n'y a rien à noter
      if (!aide && joueur && joueur.id === id) compterStats(function (s) { X.noter(s, t[0]); });
      if (!aide && !t[0].erreurs && d.plis.length === 8) partie.sansFaute = true;
      if (P === partie) sauver();
      return partie.remarques;
    });
  }
  /** Les donnes d'avant la note : jugées une par une au calme, dans l'autre fil, la plus récente d'abord. */
  function rattraper(id) {
    var s = stats && stats.joueurs[id], n = s && X.note(s), code;
    if (robot || !n || !noteur) return;
    // Mélangées à des donnes avec la bonne carte montrée, elles ne diraient rien de sûr
    X.relire(s);
    if (!n.anciennes) n.anciennes = s.niveaux[0].donnes ? [] : s.codes.slice(-20);
    if (!n.anciennes.length || ecranNom === 'table') return;
    code = n.anciennes[n.anciennes.length - 1];
    reflechir('noter', { code: code, places: [0], fond: true, habitudes: J.habitudes(memoire.joueurs[id]) }).then(function (r) {
      if (stats.joueurs[id] !== s || n.anciennes[n.anciennes.length - 1] !== code) return;
      n.anciennes.pop();
      if (!r.secours && r.notes[0].length) X.noter(s, r.notes[0].reduce(N.ajouter, N.vide()), true);
      X.relire(s);
      ecrire(STATS, stats);
      setTimeout(function () { rattraper(id); }, 60);
    });
  }
  /** Ma note dans cette partie, quand elle a assez de choix. */
  function noteDonne() {
    var t = P.choix, l = [], n = P.notes && P.notes[0], q = P.donne && (P.donne.avisPrises || []).filter(function (x) { return x.genre === 'erreur'; })[0];
    if (!t || J.NIVEAUX[P.niveau].aide > 1) return '';
    // Table calme : aux plus jeunes, on ne montre que ce qui est réussi
    if (!ambiance()) return 'Cette donne : ' + (t.beaux ? '★ ' + t.beaux + (t.beaux > 1 ? ' beaux coups, ' : ' beau coup, ') : '') + (t.justes + t.beaux) + ' bon' + (t.justes + t.beaux > 1 ? 's' : '') + ' choix';
    if (t.beaux) l.push('★ ' + t.beaux + (t.beaux > 1 ? ' beaux coups' : ' beau coup'));
    if (t.erreurs) l.push(t.erreurs + (t.erreurs > 1 ? ' erreurs' : ' erreur'));
    // La prise d'abord : c'est ce qu'il demande à savoir
    if (q) l.push(q.prise < 0 ? 'tu pouvais prendre à ' + R.COULEURS[q.mieux] : q.mieux < 0 ? 'mieux valait passer' : 'mieux valait ' + R.COULEURS[q.mieux]);
    else if (t.petites) l.push(t.petites + (t.petites > 1 ? ' petites erreurs' : ' petite erreur'));
    if (!l.length) l.push('que de bons choix');
    return (N.assez(n, 90) ? 'Ta note : <b>' + N.ecrire(N.sur20(n)) + '</b> / 20, ' : 'Cette donne : ') + l.join(', ');
  }
  async function finDeDonne() {
    var d = P.donne, f = d.fini, t = d.preneur & 1, bien = f.resultat === 'fait' ? !t : f.resultat === 'dedans' ? !!t : false, nom = echapper(personne(d.preneur)), titreFin, i, lignes = '', noms = ['Nous', 'Eux'];
    T.vider();
    T.ecrireScore(P.score, null);
    nommerBelote(null);
    for (i = 1; i < 4; i++) T.humeur(i, f.resultat === 'litige' ? 'surpris' : (i & 1 ? !bien : bien) ? 'content' : 'fache', 4);
    S.effet(f.capot >= 0 && bien ? 'capot' : bien ? 'fait' : f.resultat === 'litige' ? 'tour' : 'dedans');
    if (bien) M.vibrer(60);
    if (!robot && !P.remarques && !revue) revue = noter(d, P, joueur.id);
    if (robot) {
      robot.donnes.push({ preneur: d.preneur, resultat: f.resultat, marque: f.marque, capot: f.capot });
      await souffler(1.2);
      P.donne = null;
      return;
    }
    await scene(d);
    if (P.sansFaute) medaille('fautes');
    titreFin = f.capot >= 0 ? f.capot ? 'Capot pour eux…' : 'Capot ! Tous les plis !' : f.resultat === 'litige' ? 'Égalité : litige !' : t ? f.resultat === 'fait' ? 'Contrat réussi pour eux' : 'Ils sont dedans !' : f.resultat === 'fait' ? 'Contrat réussi !' : 'Dedans…';
    function ligne(texte, a, b, classe) { return '<tr class="' + (classe || '') + '"><td>' + texte + '</td><td>' + a + '</td><td>' + b + '</td></tr>'; }
    lignes = '<table><tr><th></th><th>' + noms[0] + '</th><th>' + noms[1] + '</th></tr>' + ligne('Cartes', f.cartes[0], f.cartes[1]);
    if (f.belote[0] + f.belote[1]) lignes += ligne('Belote', f.belote[0] || '', f.belote[1] || '');
    if (f.annonces[0] + f.annonces[1]) lignes += ligne('Annonces', f.annonces[0] || '', f.annonces[1] || '');
    if (f.recu) lignes += ligne('Litige gagné', f.recuPar ? '' : f.recu, f.recuPar ? f.recu : '');
    lignes += ligne('Marqués', f.marque[0] + (f.recu && !f.recuPar ? f.recu : 0), f.marque[1] + (f.recu && f.recuPar ? f.recu : 0), 'total') + '</table>';
    var explique = f.resultat === 'dedans' ? (t ? nom + ' a pris et n\'a pas fait la moitié.' : (d.preneur ? nom + ' a' : 'Tu as') + ' pris, il fallait plus de la moitié.') : f.resultat === 'litige' ? f.litige + ' points en jeu à la prochaine donne.' : d.preneur ? nom + ' avait pris à ' + R.COULEURS[d.atout] + '.' : 'Tu avais pris à ' + R.COULEURS[d.atout] + '.';
    if (d.muette && d.belote === 0) explique += '<br>Belote oubliée : 20 points perdus.';
    nommerBelote(null);
    montrerPli(null);
    for (;;) {
      ecranNom = 'compte';
      i = await tenir(panneau({ id: 'compte', titre: titreFin, haut: '<p>' + explique + '</p>' + lignes + jauges() + '<p class="note"></p>', colonnes: 2, retour: false, boutons: [{ nom: P.fini ? 'Résultat' : 'Donne suivante' }, { nom: 'Revoir la donne', detail: ' ' }], pret: function (v, l) {
        setTimeout(function () { [].forEach.call(v.querySelectorAll('.jauge u'), function (u) { u.style.width = u.dataset.l + '%'; }); }, 60);
        var ecrit = function (r) {
          var e = l[1].querySelector('small');
          var n = (r || []).filter(function (x) { return x.genre !== 'beau'; }).length;
          if (e) e.textContent = !r ? 'Toutes les cartes' : n ? n + (n > 1 ? ' coups à revoir' : ' coup à revoir') : 'Aucune erreur !';
          v.querySelector('.note').innerHTML = noteDonne();
        };
        ecrit(P.remarques);
        if (!P.remarques && revue) revue.then(ecrit);
      } }));
      if (i !== 1) break;
      await tenir(revoir(d, P.remarques || []));
    }
    ecranNom = 'table';
    if (P.sansFaute) {
      medaille('fautes');
      delete P.sansFaute;
    }
    P.donne = null;
    sauver();
    await tenir(montrerMedailles());
  }
  function jauges() {
    return [0, 1].map(function (i) { return '<div style="display:flex;align-items:center;gap:.6em"><b style="width:3em;text-align:right">' + ['Nous', 'Eux'][i] + '</b><div class="jauge' + (i ? ' eux' : '') + '" style="width:min(56vw,64vmin)"><u data-l="' + Math.min(100, P.score[i] / CIBLE * 100) + '"></u></div><b style="width:3em;text-align:left">' + P.score[i] + '</b></div>'; }).join('') + '<p class="fin">Premier à ' + CIBLE + '</p>';
  }

  /** La donne à cartes ouvertes, pli par pli : chacun voit que rien n'était arrangé, et où il aurait gagné des points. */
  function revoir(d, remarques) {
    ecranNom = 'revue';
    return new Promise(function (ok) {
      var W = window.innerWidth, H = window.innerHeight, v = T.creer('div', { id: 'revue' }), k = 0, z, l, fermer, ordre = [2, 1, 3, 0];
      v.style.setProperty('--rw', Math.min((W * 0.94 - Math.max(64, W * 0.1)) / 8.7, H * 0.128 / 1.533) + 'px');
      v.innerHTML = '<h2 style="font-size:max(24px,4.6vmin);color:#ffe08a"></h2>' + ordre.map(function (p) {
        return '<div class="mainj" data-p="' + p + '"><b style="min-width:max(58px,9vw)">' + echapper(p ? personne(p) : 'Toi') + '</b><span>' + T.ranger(d.depart[p], d.atout).map(function (c) { return '<i class="mini c' + c + '" data-c="' + c + '"></i>'; }).join('') + '</span></div>';
      }).join('') + '<p></p><div class="ligne" style="display:flex;gap:max(10px,1.8vmin)"></div>';
      z = v.lastChild;
      l = ['Avant', 'Après', 'Fini', '👎'].map(function (n, i) {
        var b = T.creer('button', { className: 'bt', type: 'button', textContent: n }, z);
        b.addEventListener('click', function () {
          if (i === 3) {
            signaler([k]).then(function (x) { if (x) v.querySelector('p').innerHTML = '<span>C\'est noté, merci !</span>'; });
            return;
          }
          if (i === 2 || i === 1 && k === 7) return fin();
          S.effet('choix');
          k = Math.max(0, k + (i ? 1 : -1));
          montrer();
        });
        return b;
      });
      function fin() {
        fermer();
        v.remove();
        ok();
      }
      function montrer() {
        var joues = {}, la = {}, r = remarques.filter(function (x) { return x.pli === k; })[0], p = d.plis[k];
        d.plis.slice(0, k).forEach(function (q) { q.cartes.forEach(function (c) { joues[c] = 1; }); });
        p.cartes.forEach(function (c) { la[c] = 1; });
        [].forEach.call(v.querySelectorAll('.mini'), function (e) {
          e.classList.toggle('vide', !!joues[e.dataset.c]);
          e.classList.toggle('la', !!la[e.dataset.c]);
          e.classList.toggle('mieux', !!r && r.genre !== 'beau' && +e.dataset.c === r.mieux);
        });
        v.querySelector('h2').innerHTML = 'Pli ' + (k + 1) + ' sur 8, atout ' + D.icone(d.atout, true);
        v.querySelector('p').innerHTML = '<span>' + (p.gagnant ? echapper(personne(p.gagnant)) + ' gagne ' : 'Tu gagnes ') + p.points + ' points</span>' + (d.feintes || []).filter(function (x) { return x.pli === k && x.place; }).map(function (x) { return '<span style="color:#ffcf8a">' + echapper(personne(x.place)) + ' a gardé son as exprès</span>'; }).join('') + (d.ruses || []).filter(function (x) { return x.pli === k && x.place; }).map(function (x) { return '<span style="color:#ffcf8a">' + echapper(personne(x.place)) + ' a rusé : il lui restait un petit atout</span>'; }).join('') + (!r ? '' : r.genre === 'beau' ? '<span style="color:#ffe08a">★ Beau coup : ' + R.nom(r.jouee) + ' !</span>' : '<span style="color:#7cf0a8">' + (r.genre === 'erreur' ? '★ Mieux : ' : '★ Un peu mieux : ') + R.nom(r.mieux) + '. ' + r.raison + '</span>');
        l[1].textContent = k === 7 ? 'Fini' : 'Après';
        l[2].style.visibility = k === 7 ? 'hidden' : '';
      }
      fermer = T.activer(l, 1, fin, { gauche: function () { l[0].click(); }, droite: function () { if (k < 7) l[1].click(); } });
      montrer();
    });
  }

  /** Fiche des points : l'atout, les autres couleurs, et l'objectif. */
  function fichePoints(bouton) {
    var A = P && P.donne && P.donne.atout >= 0 ? P.donne.atout : 1, autre = A === 0 || A === 3 ? 1 : 0;
    function rangee(s, atout) {
      var l = [0, 1, 2, 3, 4, 5, 6, 7].map(function (r) { return s * 8 + r; }).sort(function (a, b) { return R.force(b, atout) - R.force(a, atout); });
      return '<div class="echelle">' + l.map(function (c) { var p = R.points(c, atout); return '<div><i class="c' + c + '"></i><b class="' + (p ? '' : 'nul') + '">' + p + '</b></div>'; }).join('') + '</div>';
    }
    return panneau({ id: 'fiche', titre: 'Points des cartes', haut: '<p class="tete1">À l\'atout ' + D.icone(A, true) + '</p>' + rangee(A, A) + '<p class="tete1">Dans les autres couleurs</p>' + rangee(autre, A) + '<p>La plus forte est à gauche.</p><div class="objectif"><strong>82</strong><span>C\'est l\'objectif de l\'équipe qui prend, sur 162 points. Dernier pli : 10 de plus. Avec une belote, il faut 92.</span></div>', colonnes: 2, boutons: [{ nom: 'Suite' }, { nom: 'Fermer' }] }).then(function (i) { return i === 0 ? ficheBelote(A, bouton) : null; });
  }
  /** Belote et rebelote : ce que c'est, et comment la faire. */
  function ficheBelote(A, bouton) {
    return panneau({ id: 'ficheBelote', titre: 'Belote et rebelote', haut: '<div class="paire"><i class="c' + (A * 8 + 6) + '"></i><i class="c' + (A * 8 + 5) + '"></i></div><p>Il faut le roi et la dame d\'atout dans la même main.</p><p>1. Appuie sur « Belote » (B à la manette), puis pose l\'un des deux.</p><p>2. Plus tard, appuie sur « Rebelote », puis pose l\'autre.</p><p>Ton équipe gagne 20 points, même si elle perd ces plis.</p><p>Tu oublies de le dire avant de poser ? Les 20 points sont perdus.</p>', boutons: [{ nom: bouton || 'Compris !' }] });
  }
  /** Points à atteindre pour celui qui a pris : plus de la moitié de tout ce qui est en jeu. */
  function objectif(d) {
    if (d.preneur < 0) return null;
    var t = 162 + (d.dites === 2 ? 20 : 0);
    d.tirages.forEach(function (a) { if (a.compte) t += a.points; });
    return { camp: d.preneur & 1, points: Math.floor(t / 2) + 1 };
  }

  // Médailles
  var MEDAILLES = [['victoire', '🏆', 'Première victoire'], ['capot', '🎩', 'Faire un capot'], ['belote', '👑', 'Belote et rebelote'], ['dedans', '🪤', 'Les mettre dedans'], ['fautes', '💎', 'Une donne sans erreur'], ['remontee', '🚀', 'Gagner après 300 de retard'], ['equipe', '🤝', 'Gagner avec 6 partenaires'], ['champion', '⭐', 'Gagner en Champion']], neuves = [];
  function medaille(nom) {
    var e = sauvegardes.emplacements[emplacement];
    if (robot || !e || reunir('medailles').indexOf(nom) >= 0) return;
    e.medailles = (e.medailles || []).concat(nom);
    neuves.push(nom);
    sauver();
  }
  function montrerMedailles() {
    if (!neuves.length) return Promise.resolve();
    var m = MEDAILLES.filter(function (x) { return x[0] === neuves[0]; })[0];
    neuves.shift();
    S.effet('capot');
    return panneau({ titre: 'Nouvelle médaille !', haut: '<div style="font-size:clamp(70px,22vmin,220px);line-height:1.1">' + m[1] + '</div><p>' + m[2] + '</p>', boutons: [{ nom: 'Super !' }] }).then(montrerMedailles);
  }
  async function finDePartie() {
    var e = sauvegardes.emplacements[emplacement], bien = P.fini.gagnant === 0, avant = ouverts(), apres, invites, ami = P.persos[2], niveau = P.niveau, i;
    ecranNom = 'fin';
    T.vider();
    T.ecrireScore(P.score, null);
    if (robot) {
      robot.parties.push({ gagnant: P.fini.gagnant, score: P.score.slice(), donnes: P.donnes });
      robot.suite();
      return;
    }
    // La note de la dernière donne se termine peut-être encore
    if (revue) await tenir(Promise.race([revue, T.attendre(4)]));
    var notee = J.NIVEAUX[niveau].aide < 2 && P.notes && N.assez(P.notes[0], 90) ? P.notes : null, a = ambiance(), rival = Q.explose(P.persos[1]) ? 1 : Q.explose(P.persos[3]) ? 3 : Math.random() < 0.5 ? 1 : 3;
    if (!P.rangee) {
      P.rangee = true;
      M.finir(bien ? 'gagné' : 'perdu', P.score.join(' à ') + ' avec ' + personne(2) + ', ' + P.donnes + ' donnes' + (notee ? ', note ' + N.ecrire(N.sur20(notee[0])) + ', ' + notee[0].beaux + ' beaux, ' + notee[0].erreurs + ' erreurs' : ''));
      compterStats(function (s) {
        X.partie(s, { gagne: bien, score: P.score.slice(), ami: ami, niveau: niveau, date: Date.now() });
        if (notee) X.noterPartie(s, notee[0], Date.now(), P.cle);
      });
      e.jouees = (e.jouees || 0) + 1;
      if (bien) {
        e.gagnees = (e.gagnees || 0) + 1;
        if ((e.equipiers || []).indexOf(ami) < 0) e.equipiers = (e.equipiers || []).concat(ami);
        medaille('victoire');
        if (P.pire >= 300) medaille('remontee');
        if (niveau === 3) medaille('champion');
        if (reunir('equipiers').filter(function (x, k, l) { return l.indexOf(x) === k; }).length >= 6) medaille('equipe');
      }
      if (niveau === 2) {
        memoire.crans = memoire.crans || {};
        memoire.crans[joueur.id] = Math.max(0, Math.min(J.CRANS.length - 1, cran() + (bien ? 1 : -1)));
        ecrire(MEMOIRE, memoire);
      }
      sauver();
    }
    S.effet(bien ? 'capot' : 'dedans');
    M.vibrer(bien ? 200 : 80);
    apres = ouverts();
    invites = apres.filter(function (k) { return avant.indexOf(k) < 0; });
    var dits = [[2, bien ? 'gagnee' : a ? 'perdue' : 'encourage', bien ? 'content' : a > 1 ? 'boude' : 'normal'], [rival, bien ? 'perdueEux' : 'gagneeEux', bien ? a > 1 ? 'colere' : 'normal' : a > 1 ? 'rire' : 'content']].map(function (x) { return '<div>' + visage(P.persos[x[0]], x[2]) + '<q>' + phrase(x[0], x[1], undefined, 0) + '</q></div>'; }).join('');
    await tenir(montrerMedailles());
    for (;;) {
      ecranNom = 'fin';
      i = await tenir(panneau({ titre: bien ? 'Vous avez gagné !' : 'Ils ont gagné…', id: 'finPartie', haut: '<div class="dits">' + dits + '</div><p class="scoreFin">' + P.score[0] + ' à ' + P.score[1] + '</p>' + (invites.length ? '<p>Invité surprise : ' + J.PERSOS[invites[0]].nom + ' arrive au café !</p>' : '') + tableNotes(notee), retour: false, colonnes: window.innerWidth > window.innerHeight ? window.innerHeight < 480 ? 4 : 2 : 1, boutons: [{ nom: 'Rejouer' }, { nom: 'Changer de partenaire' }, { nom: 'Mon carnet' }, { nom: 'Terminer' }] }));
      if (i !== 2) break;
      await tenir(carnet());
    }
    await tenir(M.avis());
    if (i === 3) {
      // La partie finie repart à zéro : elle reste proposée au prochain passage
      P = partieNeuve(niveau, ami);
      sauver();
      titre();
      return;
    }
    if (i === 1) {
      attente = null;
      P = partieNeuve(niveau, ami);
      sauver();
      changerPartenaire();
      return;
    }
    P = partieNeuve(niveau, ami);
    sauver();
    lancer(true);
  }
  /** Les notes de toute la table : la qualité des choix de chacun, pas le score. */
  function tableNotes(n) {
    if (!n) return '';
    if (!ambiance()) return '<p>★ ' + n[0].beaux + (n[0].beaux > 1 ? ' beaux coups' : ' beau coup') + ' et ' + n[0].justes + ' bons choix !</p>';
    return '<div class="table4">' + [0, 2, 1, 3].map(function (p) { return '<div>' + (p ? visage(P.persos[p]) : '<span class="toi">' + echapper(personne(0).charAt(0).toUpperCase()) + '</span>') + '<strong>' + N.ecrire(N.sur20(n[p])) + '</strong>' + (p ? echapper(personne(p)) : 'Toi') + '</div>'; }).join('') + '</div><p>Notes sur 20 : ' + N.titre(N.sur20(n[0])) + ', ' + n[0].beaux + (n[0].beaux > 1 ? ' beaux coups' : ' beau coup') + ', ' + n[0].erreurs + (n[0].erreurs > 1 ? ' erreurs' : ' erreur') + '</p>';
  }
  function changerPartenaire() {
    var garde = emplacement, ancien = nouvelle, niveau = P.niveau;
    fil++;
    montrerTable(false);
    nouvelle = function (n, ami) {
      nouvelle = ancien;
      emplacement = garde;
      P = partieNeuve(n, ami);
      sauver();
      lancer(true);
    };
    choisirPartenaire(niveau);
  }

  /** Ce que le joueur a gagné, et ce que les ordinateurs ont retenu de lui. */
  function carnet() {
    var m = memoire.joueurs[joueur.id], ici = reunir('medailles'), g = reunir('gagnees'), n = reunir('jouees'), style = J.styleDe(m), t;
    t = !m || m.donnes < 10 ? 'Les ordinateurs apprennent à te connaître : ' + (m ? m.donnes : 0) + ' donnes sur 10.' : 'Ils ont retenu ' + m.donnes + ' donnes. ' + (style === 'Attaque' ? 'Ton style : Attaque, tu prends souvent.' : style === 'Sécurité' ? 'Ton style : Sécurité, tu attends du solide.' : 'Ton style : Équilibre.');
    t += '<br>Tes adversaires en Moyen : cran ' + (cran() + 1) + ' sur ' + J.CRANS.length + '.';
    if (m && m.appels && m.appels.vus >= 8) t += '<br>Tes appels : ' + (m.appels.indirect > m.appels.direct ? 'indirects' : m.appels.direct * 2 >= m.appels.vus ? 'directs' : 'peu fiables') + ', ils en tiennent compte.';
    if (m && m.prises) t += '<br>Tes prises : ' + m.faites + ' réussies sur ' + m.prises + '.';
    return panneau({ titre: 'Carnet de ' + echapper(joueur.nom), haut: '<p>' + g + (g > 1 ? ' parties gagnées' : ' partie gagnée') + ' sur ' + n + '</p><p>' + t + '</p><div class="medailles">' + MEDAILLES.map(function (x) { return '<div class="' + (ici.indexOf(x[0]) < 0 ? 'non' : '') + '"><span>' + (ici.indexOf(x[0]) < 0 ? '🔒' : x[1]) + '</span>' + x[2] + '</div>'; }).join('') + '</div>', boutons: [{ nom: 'Statistiques' }, { nom: 'Retour' }], colonnes: 2, choisi: 1 }).then(function (i) { return i === 0 ? statistiques(joueur).then(carnet) : null; });
  }

  /** Toutes les fiches connues sur cet appareil : [{ id, nom, s }], celles qui ont joué. */
  function fiches() {
    var e = sauvegardes.emplacements, noms = {};
    M.JOUEURS.forEach(function (j) { noms[j.id] = j.nom; });
    Object.keys(e).forEach(function (k) { if (e[k] && e[k].etat && e[k].nom) noms[k.split('~')[0]] = noms[k.split('~')[0]] || e[k].nom; });
    if (!stats) lireStats();
    Object.keys(stats.joueurs).forEach(function (k) { noms[k] = noms[k] || stats.joueurs[k].nom; });
    return Object.keys(noms).map(function (id) { return { id: id, nom: noms[id], s: ficheDe(id, noms[id]) }; }).filter(function (x) { return x.s.donnes || X.jouees(x.s); });
  }
  /** Les statistiques, page après page. qui : { id }, sinon le dernier joueur. */
  function statistiques(qui) {
    sauvegardes = joueur && P ? sauvegardes : lire();
    var l = fiches(), id = qui ? qui.id : M.dernierJoueur().id || M.idJoueur(M.dernierJoueur().invite || ''), ici = Math.max(0, l.findIndex(function (x) { return x.id === id; })), k = 0;
    if (!l.length) return panneau({ titre: 'Statistiques', haut: '<p>Finis une première donne, et tout s\'écrira ici !</p>', boutons: [{ nom: 'Retour' }] });
    var outils = { revues: revues, visage: function (x) { return visage(x); }, icone: function (c) { return D.icone(c, true); } }, large = window.innerWidth > window.innerHeight;
    function page(choisi) {
      var x = l[ici], pages = X.pages(x.s, outils);
      if (l.length > 1) pages.push(X.famille(l.map(function (y) { return y.s; }), x.s.nom));
      k = (k + pages.length) % pages.length;
      var b = [{ nom: '← Avant', effet: 'choix' }, { nom: 'Suite →', effet: 'choix' }];
      if (l.length > 1) b.push({ nom: 'Autre joueur', effet: 'choix' });
      b.push({ nom: 'Retour' });
      return panneau({ classe: 'stats', titre: echapper(x.nom) + '<small>' + pages[k].titre + ', page ' + (k + 1) + ' sur ' + pages.length + '</small>', haut: '<div class="page">' + pages[k].html + '</div>', boutons: b, colonnes: large ? b.length : 2, choisi: choisi }).then(function (i) {
        if (i < 0 || i === b.length - 1) return null;
        if (i === 2) ici = (ici + 1) % l.length;
        else k += i ? 1 : -1;
        return page(i);
      });
    }
    return page(1);
  }

  // Options et pause
  var VITESSES = ['Lente', 'Normale', 'Rapide'];
  function regler() {
    if (reglages.vitesse === undefined) reglages.vitesse = 1;
    if (!robot) T.vitesse = [1.35, 1, 0.6][reglages.vitesse];
    S.regler(reglages.musique === false || !!robot, reglages.sons === false || !!robot);
    ecrire(REGLAGES, reglages);
  }
  function options(retour, enJeu) {
    function noms() {
      return ['Vitesse : ' + VITESSES[reglages.vitesse], 'Musique : ' + (reglages.musique === false ? 'non' : 'oui'), 'Sons : ' + (reglages.sons === false ? 'non' : 'oui'), 'Annonces : ' + (reglages.annonces ? 'oui' : 'non') + '<small>Tierce, carré… à la prochaine partie</small>', 'Ambiance : ' + Q.AMBIANCES[ambiance()] + '<small>' + (joueurRegle().nom ? 'Pour ' + echapper(joueurRegle().nom) : 'À la table') + '</small>'];
    }
    var l = noms().map(function (n) { return { html: n, effet: 'choix' }; });
    if (!enJeu) l.push({ nom: 'Garder une copie', detail: 'Un fichier' }, { nom: 'Reprendre une copie' }, { nom: 'Effacer une partie' });
    l.push({ nom: 'Retour' });
    panneau({ titre: 'Options', boutons: l, colonnes: 2, rester: function (i, b) {
      if (i > 4) {
        if (i === 5 && !enJeu) exporter();
        return i === 5 && !enJeu;
      }
      if (i === 0) reglages.vitesse = (reglages.vitesse + 1) % 3;
      if (i === 1) reglages.musique = reglages.musique === false;
      if (i === 2) reglages.sons = reglages.sons === false;
      if (i === 3) reglages.annonces = !reglages.annonces;
      if (i === 4) reglages['ambiance ' + joueurRegle().id] = (ambiance() + 2) % 3;
      regler();
      noms().forEach(function (n, k) { b[k].innerHTML = n; });
      return true;
    } }).then(function (i) {
      if (!enJeu && i === 6) importer();
      if (!enJeu && i === 7) effacer();
      else retour();
    });
  }
  function exporter() {
    if (!stats) lireStats();
    var a = document.createElement('a'), u = URL.createObjectURL(new Blob([JSON.stringify({ version: 2, emplacements: sauvegardes.emplacements, memoire: memoire, stats: stats })], { type: 'application/json' }));
    a.href = u;
    a.download = 'Belote-parties.json';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(u); }, 5000);
  }
  function importer() {
    var i = document.createElement('input');
    i.type = 'file';
    i.accept = '.json,application/json';
    i.onchange = function () {
      if (!i.files[0]) return;
      i.files[0].text().then(function (t) {
        var m = JSON.parse(t);
        if (!m || !m.emplacements) throw new Error('Fichier de parties non reconnu');
        // Rien n'est écrasé : une partie différente au même nom reçoit une nouvelle place
        Object.keys(m.emplacements).forEach(function (k) {
          var p = m.emplacements[k], n = 1, cle = k, ici = sauvegardes.emplacements[k];
          if (!p || !p.etat || !Array.isArray(p.etat.score) || !p.modifie || ici && ici.modifie === p.modifie) return;
          while (sauvegardes.emplacements[cle]) cle = k.split('~')[0] + '~importee-' + ++n;
          if (cle !== k) p.partie = 'Importée ' + n;
          sauvegardes.emplacements[cle] = p;
        });
        if (m.memoire && m.memoire.joueurs) Object.keys(m.memoire.joueurs).forEach(function (k) {
          var ici = memoire.joueurs[k];
          if (!ici || ici.donnes < m.memoire.joueurs[k].donnes) memoire.joueurs[k] = m.memoire.joueurs[k];
        });
        if (!stats) lireStats();
        if (m.stats && m.stats.joueurs) Object.keys(m.stats.joueurs).forEach(function (k) {
          if (!stats.joueurs[k] || stats.joueurs[k].donnes < m.stats.joueurs[k].donnes) stats.joueurs[k] = m.stats.joueurs[k];
        });
        ecrire(STATS, stats);
        if (m.memoire && m.memoire.crans) memoire.crans = Object.assign({}, m.memoire.crans, memoire.crans);
        ecrire(CLE, sauvegardes);
        ecrire(MEMOIRE, memoire);
        S.effet('oui');
      }).catch(function () { S.effet('non'); });
    };
    i.click();
  }
  function effacer() {
    var e = sauvegardes.emplacements, l = Object.keys(e).filter(function (k) { return e[k] && e[k].etat && e[k].modifie; });
    M.demander({ titre: l.length ? 'Quelle partie effacer ?' : 'Aucune partie à effacer', texte: l.length ? 'Un code sera demandé.' : '', choix: l.map(function (k) { return { nom: e[k].nom, detail: e[k].partie }; }).concat('Annuler'), colonnes: 2, choisi: l.length }).then(function (i) {
      if (!l[i]) return titre();
      demanderCode(function (bon) {
        if (!bon) return titre();
        M.demander({ titre: 'Effacer « ' + e[l[i]].partie + ' » de ' + e[l[i]].nom + ' ?', texte: 'Ce sera définitif.', choix: ['Non', 'Oui, effacer'], colonnes: 2, choisi: 0 }).then(function (r) {
          if (r === 1) {
            delete e[l[i]];
            ecrire(CLE, sauvegardes);
          }
          titre();
        });
      });
    });
  }
  function demanderCode(suite) {
    var code = '', l = '123456789'.split('').concat('Effacer', '0', 'Annuler');
    panneau({ titre: 'Code des parents', haut: '<p id="code" style="font-size:max(34px,7vmin)">○ ○ ○ ○</p>', colonnes: 3, boutons: l.map(function (n) { return { nom: n, effet: 'choix' }; }), rester: function (i) {
      if (i === 11) return false;
      code = i === 9 ? '' : code + l[i];
      if (code === '0000') return false;
      if (code.length >= 4) {
        code = '';
        S.effet('non');
      }
      document.getElementById('code').textContent = [0, 1, 2, 3].map(function (k) { return k < code.length ? '●' : '○'; }).join(' ');
      return true;
    } }).then(function (i) { suite(i >= 0 && i !== 11 && code === '0000'); });
  }
  function arreterPause() {
    pause = false;
    T.arret = false;
    var l = gardes;
    gardes = [];
    l.forEach(function (f) { f(); });
  }
  function basculerPause() {
    if (pause) {
      if (B.voile && B.voile.id === 'pause') B.voile.finir(0);
      return;
    }
    if (ecranNom !== 'table' || robot || document.querySelector('.voile')) return;
    pause = true;
    T.arret = true;
    S.effet('non');
    menuPause();
  }
  T.surPause = basculerPause;
  // Signaler un pli mal joué : la carte, puis la raison. Tout va dans le journal, avec la donne entière
  var RAISONS = ['Il fallait jouer atout', 'Il ne fallait pas jouer atout', 'Carte trop forte', 'Il fallait donner des points', 'Il n\'a pas écouté mon appel'];
  /** Un mot écrit par le joueur, dans le journal. Une ligne y tient 110 caractères : un long texte en prend plusieurs. */
  function noterMot(pli, texte) {
    var debut = 'Mot : donne ' + P.donnes + ', pli ' + pli + ' : ', mots = String(texte).replace(/\s+/g, ' ').replace(/\//g, ',').trim().slice(0, 300).split(' '), ligne = '';
    mots.forEach(function (m) {
      m = m.slice(0, 70);
      if (ligne && (debut + ligne + ' ' + m).length > 108) {
        M.noter(debut + ligne);
        ligne = m;
      } else ligne += (ligne ? ' ' : '') + m;
    });
    if (ligne) M.noter(debut + ligne);
    return !!ligne;
  }
  function signaler(plis) {
    var l = [], d = P.donne;
    plis.forEach(function (n) {
      var t = d.plis[n] || { cartes: d.pli, entame: d.entame };
      t.cartes.forEach(function (c, k) { if (t.entame + k & 3) l.push({ pli: n + 1, carte: c, place: t.entame + k & 3 }); });
    });
    if (!l.length) return panneau({ titre: 'Rien à signaler', haut: '<p>Attends qu\'une carte soit jouée.</p>', boutons: [{ nom: 'D\'accord' }] });
    var tout = plis.length === 1 ? [{ nom: 'Tout le pli' }] : [];
    return panneau({ titre: 'Quelle carte était mal jouée ?', grille: 'plis', boutons: l.map(function (x) { return { html: '<i class="carton c' + x.carte + '"></i>' + echapper(personne(x.place)) + '<small>Pli ' + x.pli + '</small>' }; }).concat(tout, { nom: 'Annuler' }), choisi: 0 }).then(function (i) {
      var x = l[i] || (tout.length && i === l.length ? { pli: plis[0] + 1 } : null), zone;
      if (!x) return null;
      return panneau({ id: 'pourquoi', titre: 'Pourquoi ?', haut: '<p>' + (x.carte === undefined ? 'Pli ' + x.pli : echapper(personne(x.place)) + ' : ' + R.nom(x.carte)) + '</p><textarea id="mot" rows="3" maxlength="300" enterkeyhint="done" placeholder="Écris ici, avec tes mots"></textarea>', boutons: [{ nom: 'Envoyer' }].concat(RAISONS.map(function (n) { return { nom: n }; })), choisi: 0, pret: function (v) {
        zone = v.querySelector('textarea');
        ['keydown', 'keyup', 'keypress'].forEach(function (e) {
          zone.addEventListener(e, function (t) {
            // Pendant qu'on écrit, les lettres ne sont pas des touches du jeu
            t.stopPropagation();
            if (e === 'keydown' && (t.key === 'Enter' || t.key === 'Escape')) {
              t.preventDefault();
              zone.blur();
            }
          });
        });
      } }).then(function (k) {
        if (k < 0) return null;
        if (x.carte !== undefined) M.noter('Mal joué : donne ' + P.donnes + ', pli ' + x.pli + ', ' + personne(x.place) + ', ' + R.nom(x.carte) + (k ? ' : ' + RAISONS[k - 1].toLowerCase() : ''));
        else if (k) M.noter('Mal joué : donne ' + P.donnes + ', pli ' + x.pli + ' : ' + RAISONS[k - 1].toLowerCase());
        noterMot(x.pli, zone.value);
        P.signaux = (P.signaux || 0) + 1;
        sauver();
        S.effet('fait');
        return x;
      });
    });
  }
  var dernierSignal = '';
  /** Un appui : le pli précédent part dans le journal, sans couper la partie. Un deuxième appui sur le même pli : dire quelle carte. */
  T.surSignaler = function () {
    if (pause || ecranNom !== 'table' || robot || !P || !P.donne || P.donne.preneur < 0 || P.donne.fini || document.querySelector('.voile')) return;
    var n = P.donne.plis.length, cle = P.donnes + '-' + n;
    if (!n) return message('Attends la fin du premier pli.');
    if (cle !== dernierSignal) {
      dernierSignal = cle;
      M.noter('Pli à revoir : donne ' + P.donnes + ', pli ' + n);
      P.signaux = (P.signaux || 0) + 1;
      sauver();
      S.effet('fait');
      message('Pli ' + n + ' signalé ! Pour écrire un mot : encore 👎');
      return;
    }
    detailler(n - 1);
  };
  function detailler(n) {
    pause = true;
    T.arret = true;
    signaler([n]).then(function (x) {
      arreterPause();
      if (x) message('C\'est noté, merci !');
    });
  }
  function menuPause() {
    panneau({ id: 'pause', titre: 'Pause', boutons: [{ nom: 'Reprendre' }, { nom: 'Recommencer', detail: 'Nouvelle partie de 1000 points' }, { nom: 'Mon carnet' }, { nom: 'Règles et manuel' }, { nom: 'Points des cartes' }, { nom: 'Options' }, { nom: 'Changer de joueur' }, { nom: 'Quitter', detail: 'La partie est gardée' }], colonnes: window.innerWidth > window.innerHeight ? 2 : 1 }).then(function (i) {
      if (i <= 0) arreterPause();
      else if (i === 1) panneau({ titre: 'Recommencer à zéro ?', haut: '<p>Le score de cette partie sera perdu.</p>', boutons: [{ nom: 'Non' }, { nom: 'Oui, recommencer' }], colonnes: 2 }).then(function (r) {
        if (r !== 1) return menuPause();
        fermerPriseEtCarte();
        P = partieNeuve(P.niveau, P.persos[2]);
        fil++;
        arreterPause();
        sauver();
        lancer(true);
      });
      else if (i === 2) carnet().then(menuPause);
      else if (i === 3) regles().then(menuPause);
      else if (i === 4) fichePoints().then(menuPause);
      else if (i === 5) options(menuPause, true);
      else {
        sauver();
        fermerPriseEtCarte();
        if (i === 7) return quitter();
        M.finir('arrêté', P.score.join(' à '));
        fil++;
        P = null;
        arreterPause();
        T.vider();
        montrerTable(false);
        quiJoue();
      }
    });
  }
  function fermerPriseEtCarte() {
    if (fermerPrise) fermerPrise();
    fermerPrise = null;
    T.annulerCarte();
    T.surConseil = null;
    conseilEnCours = false;
  }
  function regles() {
    var pages = [
      ['Le but', 'Toi et ton partenaire, contre les deux autres. Celui qui prend choisit l\'atout : son équipe doit faire plus de la moitié des points. Sinon elle est « dedans » et les autres marquent tout.'],
      ['Les cartes', 'À l\'atout, du plus fort au plus faible : valet 20, neuf 14, as 11, dix 10, roi 4, dame 3, huit, sept. Dans les autres couleurs : as 11, dix 10, roi 4, dame 3, valet 2, neuf, huit, sept.'],
      ['Jouer', 'Tu dois fournir la couleur demandée. Si tu n\'en as pas, tu coupes à l\'atout, sauf si ton partenaire gagne le pli. À l\'atout, il faut monter si tu peux.'],
      ['En plus', 'Le dernier pli vaut 10 points. Roi et dame d\'atout dans la même main : belote, 20 points, si tu l\'annonces avant de poser. Tous les plis : capot, 252 points.'],
      ['Bien jouer : l\'atout', 'Tu as pris avec 4 atouts ou plus ? Pars atout, avec le plus fort : on ne pourra plus couper tes as. Pas le plus fort ? Pars petit. Avec 2 ou 3 atouts, garde-les : joue tes as, puis coupe. En défense, laisse l\'atout tranquille, sauf avec quatre atouts, ou trois et un as à côté : pars d\'un petit.'],
      ['Bien jouer : les points', 'Le pli est à vous ? Donne des points. Tu as l\'as et le dix ? L\'as d\'abord : un point de plus. Ils sont maîtres ? Donne ta plus petite. Ne pars jamais d\'un dix si l\'as n\'est pas tombé.'],
      ['Bien jouer : les appels', 'Tu n\'as plus la couleur, et ton partenaire gagne ? Jette un petit 7, 8 ou 9 dans la couleur où tu as l\'as : il saura où jouer. Jeter l\'as montre le dix.'],
      ['Ta note', 'Chaque carte est comparée à la meilleure, avec ce que tu pouvais savoir. La note sur 20 regarde tes choix, pas ta chance : on peut perdre et avoir 18. Une carte soufflée par « ? » ne compte pas.']
    ];
    function page(k) {
      return panneau({ titre: pages[k][0], haut: '<p style="max-width:34em;font-size:max(18px,3.4vmin);line-height:1.45">' + pages[k][1] + '</p>', boutons: [{ nom: k < pages.length - 1 ? 'Suite' : 'Compris !' }, { nom: 'Fermer' }].slice(0, k < pages.length - 1 ? 2 : 1), colonnes: k < pages.length - 1 ? 2 : 1 }).then(function (i) { return i === 0 && k < pages.length - 1 ? page(k + 1) : null; });
    }
    return page(0);
  }

  // Robot : joue des parties entières à la place du joueur. Aucune sauvegarde n'est touchée.
  window.BeloteJeu = {
    version: B.VERSION,
    etat: function () { return { ecran: ecranNom, partie: P, robot: robot, pause: pause, joueur: joueur, ouvrier: !!ouvrier }; },
    robot: function (o) {
      o = o || {};
      robot = { niveau: o.niveau === undefined ? 2 : o.niveau, parties: [], donnes: [], reste: o.parties || 1e9, suite: function () {
        if (--robot.reste <= 0) robot.arret = true;
        else partir();
      } };
      regler();
      T.vitesse = o.vitesse || 0.5;
      function partir() {
        var l = Object.keys(J.PERSOS);
        P = partieNeuve(o.table === undefined ? 2 : o.table, l[Math.floor(Math.random() * l.length)]);
        emplacement = null;
        lancer(true);
      }
      [].forEach.call(document.querySelectorAll('.voile'), function (v) { v.remove(); });
      T.activer([], 0, null)();
      partir();
    }
  };

  function agrandir(e) {
    var r = document.documentElement;
    if (e.pointerType === 'mouse' || document.fullscreenElement || !r.requestFullscreen) return;
    r.requestFullscreen().catch(function () { B.sansPleinEcran = true; });
  }
  window.addEventListener('pointerup', agrandir);
  function demarrer() {
    var faux = Object.keys(B.versions).filter(function (k) { return B.versions[k] !== B.VERSION; }), info = document.getElementById('charge');
    if (faux.length) {
      info.textContent = 'Fichier non à jour : ' + faux.join(', ');
      return;
    }
    // Téléviseur : pas d'animation permanente, l'appareil dessine lentement
    document.documentElement.classList.toggle('tele', !!window.TVBro || /\bTV\b|SmartTV|GoogleTV|BRAVIA|AFT[A-Z]/i.test(navigator.userAgent));
    lancerOuvrier();
    T.installer();
    T.brancher();
    T.boutonPause.addEventListener('click', basculerPause);
    T.atout.addEventListener('click', function () {
      if (pause || ecranNom !== 'table' || robot || document.querySelector('.voile')) return;
      pause = true;
      T.arret = true;
      fichePoints().then(arreterPause);
    });
    T.dernierPli.addEventListener('click', function () { T.surPli(); });
    T.boutonBelote.addEventListener('click', function () { T.surAnnonce(); });
    T.boutonSignaler.addEventListener('click', function () { T.surSignaler(); });
    T.boutonConseil.addEventListener('click', function () { if (T.surConseil) T.surConseil(); });
    regler();
    info.remove();
    requestAnimationFrame(T.image);
    titre();
    B.pret = true;
  }
  window.addEventListener('pagehide', sauver);
  document.addEventListener('visibilitychange', function () { if (document.hidden) { if (!pause) basculerPause(); sauver(); } });
  Promise.race([document.fonts ? Promise.all([document.fonts.load('40px "Lilita One"'), document.fonts.load('800 30px Nunito')]) : Promise.resolve(), new Promise(function (r) { setTimeout(r, 2500); })]).then(demarrer, demarrer);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () { B.sansReseau = true; });
})();
