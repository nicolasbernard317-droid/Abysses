/**
 * 13_Jeu - v1.8 - 29/12/2026
 * Boucle du jeu, sauvegardes, joueurs, médailles, robot et démarrage.
 * Sauvegarde : { version: 2, emplacements: { "lenny": { modifie, nom, partie, etat, avant, medailles, coupables }, … } }
 */
(function () {
  var DR = window.DR, D = DR.Dessin, O = DR.Outils, S = DR.Son, R = DR.Regles, C = DR.Commandes, M = window.MesJeux;
  DR.versions['13_Jeu'] = '1.8';
  var CLE = 'deux-rives:sauvegardes', REGLAGES = 'deux-rives:reglages', toile = document.getElementById('jeu'), x = toile.getContext('2d', { alpha: false });
  // Téléviseur : image plus légère d'emblée
  var TELE = !!window.TVBro || /\bTV\b|SmartTV|GoogleTV|BRAVIA|AFT[A-Z]/i.test(navigator.userAgent);
  var scene = null, suivante = null, fondu = 0, pause = null, dernier = 0, qualite = 1, mesure = { n: 0, t: 0 }, garde = null, robot = null;
  var J = DR.Jeu = { partie: null, joueur: null, emplacement: null, horloge: 0, reglages: ouvrirCle(REGLAGES) || {}, sauvegardes: null };
  J.sauvegardes = lire();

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
  function ecrire() {
    if (robot) return;
    try { localStorage.setItem(CLE, JSON.stringify(J.sauvegardes)); } catch (e) { J.sansGarde = true; }
  }
  /** Parties d'un joueur, la plus récente en premier. */
  J.partiesDe = function (id) {
    var e = J.sauvegardes.emplacements;
    return Object.keys(e).filter(function (c) { return (c === id || c.indexOf(id + '~') === 0) && e[c] && e[c].etat && e[c].modifie; }).map(function (c) {
      var p = e[c], q = p.etat;
      return { id: c, nom: p.partie, detail: (q.joueurs === 2 ? 'À deux' : DR.CAMPS[q.humain].nom + ', ' + DR.NIVEAUX[q.niveau].nom) + ', tour ' + Math.min(q.tour, R.TOURS_MAX), modifie: p.modifie };
    }).sort(function (a, b) { return b.modifie.localeCompare(a.modifie); });
  };
  /** « Qui joue ? », puis « On reprend ? » : écrans du socle commun. suite : à la place de « On reprend ? », pour l'entraînement. */
  J.quiJoue = function (suite) {
    var dernier = M.dernierJoueur(), l = M.JOUEURS.slice();
    J.sauvegardes = lire();
    if (dernier.invite) l.push({ id: M.idJoueur(dernier.invite), nom: dernier.invite });
    l.sort(function (a, b) { return (b.id === dernier.id) - (a.id === dernier.id); });
    M.demander({ titre: 'Qui joue ?', choix: l.map(function (j) {
      var n = J.partiesDe(j.id).length;
      return { nom: j.nom, detail: n ? n + (n > 1 ? ' parties' : ' partie') : 'Nouveau' };
    }).concat({ nom: 'Invité', detail: 'Écris ton prénom' }), colonnes: 2, choisi: 0 }).then(function (i) {
      if (i < 0) J.aller('titre');
      else if (l[i]) entrer(l[i].id, l[i].nom, suite);
      else M.nommer({}).then(function (nom) {
        if (nom === null) J.quiJoue(suite);
        else entrer(M.idJoueur(nom), nom, suite);
      });
    });
  };
  function entrer(id, nom, suite) {
    M.retenirJoueur(id, nom);
    J.joueur = { id: id, nom: nom };
    if (suite) {
      suite();
      return;
    }
    M.choisirPartie({ joueur: id, prenom: nom, parties: J.partiesDe(id) }).then(function (r) {
      if (!r) J.quiJoue();
      else if (!r.nouvelle) J.reprendre(r.id);
      else {
        J.attente = { id: r.id, nom: r.nouvelle };
        J.aller('mode');
      }
    });
  }
  J.sauver = function () {
    var p = J.emplacement && J.sauvegardes.emplacements[J.emplacement];
    if (!J.partie || !p || J.partie.fini !== null) return;
    p.modifie = new Date().toISOString();
    p.etat = JSON.parse(JSON.stringify(J.partie));
    ecrire();
  };
  /** Garde les derniers débuts de tour, pour pouvoir revenir en arrière après une défaite. */
  J.memoriser = function () {
    var p = J.emplacement && J.sauvegardes.emplacements[J.emplacement];
    if (!p) return;
    p.avant = (p.avant || []).concat(JSON.stringify(J.partie)).slice(-4);
  };
  J.nouvelle = function (o) {
    J.partie = R.nouvelle({ joueurs: o.joueurs, niveau: o.niveau, batailles: true, raids: true });
    J.partie.humain = o.humain;
    J.reglages.niveau = o.niveau;
    J.emplacement = J.attente.id;
    J.sauvegardes.emplacements[J.emplacement] = { modifie: new Date().toISOString(), nom: J.joueur.nom, partie: J.attente.nom, etat: J.partie, avant: [], medailles: [] };
    C.aDeux(o.joueurs === 2);
    J.regler();
    J.sauver();
    J.aller('carte');
  };
  J.reprendre = function (cle) {
    var p = J.sauvegardes.emplacements[cle];
    J.emplacement = cle;
    J.partie = JSON.parse(JSON.stringify(p.etat));
    R.installer(J.partie);
    C.aDeux(J.partie.joueurs === 2);
    J.aller(J.partie.joueurs === 2 ? 'deux' : 'carte', { reprise: true });
  };
  J.recommencer = function () {
    var e = J.partie, p = J.sauvegardes.emplacements[J.emplacement], n = R.nouvelle({ joueurs: e.joueurs, niveau: e.niveau, batailles: e.batailles, raids: e.raids });
    n.humain = e.humain;
    n.serie = e.serie;
    J.partie = n;
    if (p) p.avant = [];
    J.sauver();
    J.aller('carte');
  };
  J.remonter = function () {
    var p = J.sauvegardes.emplacements[J.emplacement];
    var histoire = J.partie && J.partie.histoire;
    J.partie = JSON.parse(p.avant[0]);
    R.installer(J.partie);
    if (histoire) J.partie.histoire = histoire;
    J.partie.serie = 2;
    p.avant = p.avant.slice(0, 1);
    J.sauver();
    J.aller('carte');
  };
  /** Effacer une partie : la choisir, donner le code, confirmer. */
  J.choisirEffacement = function () {
    var e = J.sauvegardes.emplacements, l = Object.keys(e).filter(function (k) { return e[k] && e[k].etat && e[k].modifie; });
    M.demander({ titre: l.length ? 'Quelle partie effacer ?' : 'Aucune partie à effacer', texte: l.length ? 'Un code sera demandé.' : '', choix: l.map(function (k) { return { nom: e[k].nom, detail: e[k].partie }; }).concat('Annuler'), colonnes: 2, choisi: l.length }).then(function (i) {
      function retour() { J.aller('options', { retour: 'titre' }); }
      if (!l[i]) return;
      J.aller('code', { retour: retour, fini: function () {
        M.demander({ titre: 'Effacer « ' + e[l[i]].partie + ' » de ' + e[l[i]].nom + ' ?', texte: 'Ce sera définitif.', choix: ['Non', 'Oui, effacer'], colonnes: 2, choisi: 0 }).then(function (r) {
          if (r === 1) {
            delete e[l[i]];
            ecrire();
          }
          retour();
        });
      } });
    });
  };
  J.exporter = function () {
    var a = document.createElement('a'), u = URL.createObjectURL(new Blob([JSON.stringify(J.sauvegardes)], { type: 'application/json' }));
    a.href = u;
    a.download = 'Les-Deux-Rives-parties.json';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(u); }, 5000);
  };
  J.importer = function () {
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
          var p = m.emplacements[k], n = 1, cle = k, ici = J.sauvegardes.emplacements[k];
          if (!p || !p.etat || !Array.isArray(p.etat.armees) || !p.modifie || ici && ici.modifie === p.modifie) return;
          while (J.sauvegardes.emplacements[cle]) cle = k.split('~')[0] + '~importee-' + ++n;
          if (cle !== k) p.partie = 'Importée ' + n;
          J.sauvegardes.emplacements[cle] = p;
        });
        ecrire();
        J.quiJoue();
      }).catch(function () { S.effet('non'); });
    };
    i.click();
  };

  // Qui fait quoi
  J.joueurDe = function (camp) {
    var e = J.partie;
    if (robot || !e) return -1;
    return e.joueurs === 2 ? camp : camp === e.humain ? 0 : -1;
  };
  J.niveauDe = function (camp) { return robot ? robot.niveaux[camp] : J.partie.niveau; };
  J.nomDe = function (camp) { return J.partie.joueurs === 1 && J.joueurDe(camp) >= 0 ? J.joueur.nom : DR.CAMPS[camp].nom; };
  J.enSerie = function (e) { return e.joueurs === 1 && (e.serie || 0) >= 2; };
  J.aides = function (e) {
    // Troupes laissées seules : 0 lentes, 2 rapides. En Légende, ce sont celles de l'ennemi qui sont rapides
    return [0, 1].map(function (c) { return robot ? 0 : J.joueurDe(c) < 0 ? (e.niveau === 2 ? 2 : 0) : e.joueurs === 2 ? 1 : Math.min(2, [2, 1, 0][e.niveau] + (J.enSerie(e) ? 1 : 0)); });
  };
  J.joue = function (quoi) { return !!J.partie[quoi]; };
  /** Ce qu'un joueur a gagné, toutes parties réunies. */
  function reunir(id, quoi) {
    var e = J.sauvegardes.emplacements, l = [];
    Object.keys(e).forEach(function (k) { if (k === id || k.indexOf(id + '~') === 0) l = l.concat(e[k][quoi] || []); });
    return l;
  }
  J.medaillesDe = function (id) { return reunir(id, 'medailles'); };
  /** Coupables déjà démasqués par le joueur. */
  J.coupables = function () { return robot || !J.joueur ? [] : reunir(J.joueur.id, 'coupables'); };
  /** Faut-il montrer les scènes d'histoire ? */
  J.raconte = function () { return !robot && J.reglages.histoire !== false; };
  var neuves = [];
  J.medaille = function (nom, camp) {
    if (robot || J.partie.joueurs === 2 || J.joueurDe(camp) < 0) return;
    var p = J.sauvegardes.emplacements[J.emplacement];
    if (!p || J.medaillesDe(J.joueur.id).indexOf(nom) >= 0) return;
    p.medailles = (p.medailles || []).concat(nom);
    neuves.push(nom);
    ecrire();
  };
  J.finir = function () {
    var e = J.partie, g = e.fini.gagnant, bien = e.joueurs === 2 || J.joueurDe(g) >= 0 || !!robot, p = J.sauvegardes.emplacements[J.emplacement];
    if (M && M.noter) M.noter((robot ? 'Robot ' + robot.niveaux.join('-') : J.joueur.nom + ', ' + (e.joueurs === 2 ? 'à deux' : DR.NIVEAUX[e.niveau].nom)) + ' : ' + DR.CAMPS[g].nom + ' en ' + Math.min(e.tour, R.TOURS_MAX) + ' tours');
    if (robot) {
      robot.parties.push({ gagnant: g, tours: e.tour, raison: e.fini.raison });
      robot.suite();
      return;
    }
    var recits = [], secret = false;
    if (bien && e.fini.raison === 'capitale' && e.joueurs === 1 && p && J.raconte()) {
      var qui = DR.Histoire.de(e).coupable;
      if (J.coupables().indexOf(qui) < 0) {
        p.coupables = (p.coupables || []).concat(qui);
        secret = J.coupables().length === 3;
      }
      J.medaille('detective', g);
      if (secret) J.medaille('limier', g);
    }
    recits = DR.Histoire.deFin(e, bien, secret);
    if (bien) {
      J.medaille('victoire', g);
      if (e.tour <= 8) J.medaille('eclair', g);
      if (R.regions(e, g) >= 12) J.medaille('maitre', g);
      if (e.niveau === 2) J.medaille('legende', g);
    }
    // Une partie terminée repart au premier tour, elle n'est jamais effacée
    if (p) {
      var n = R.nouvelle({ joueurs: e.joueurs, niveau: e.niveau, batailles: e.batailles, raids: e.raids });
      n.humain = e.humain;
      if (bien) p.etat = n;
      p.modifie = new Date().toISOString();
    }
    ecrire();
    var fin = { gagnant: g, bien: bien, retour: !bien && p && (p.avant || []).length > 0, texte: e.fini.raison === 'capitale' ? DR.REGIONS[R.capitale[1 - g]].nom + ' est tombée, les deux rives sont réunies' : 'Le plus grand royaume l\'emporte au tour ' + R.TOURS_MAX, lignes: [['Tours', String(Math.min(e.tour, R.TOURS_MAX))], ['Régions', R.regions(e, g) + ' / 15'], ['Batailles gagnées', String(e.gagnees[g])]], nouvelles: neuves.splice(0) };
    if (recits.length) J.aller('recit', { scenes: recits, suite: function () { J.aller('fin', fin); } });
    else J.aller('fin', fin);
  };
  J.regler = function () {
    S.regler(J.reglages.musique === false, J.reglages.sons === false || !!robot);
    if (robot) return;
    try { localStorage.setItem(REGLAGES, JSON.stringify(J.reglages)); } catch (e) { J.sansGarde = true; }
  };
  J.quitterPartie = function () {
    J.sauver();
    M.finir('arrêté');
    J.partie = null;
    C.aDeux(false);
    J.aller('titre');
  };
  J.quitter = function () {
    J.sauver();
    window.close();
  };

  // Écrans
  J.aller = function (nom, o) { suivante = { nom: nom, o: o }; };
  function changer() {
    scene = DR.scenes[suivante.nom](suivante.o);
    J.ecran = suivante.nom;
    suivante = null;
    scene.entrer();
    fondu = 1;
  }
  function tailler() {
    var r = Math.min(window.innerWidth / 1280, window.innerHeight / 720), k = Math.min(TELE ? 1 : 1.5, Math.max(0.75, r * (window.devicePixelRatio || 1))) * qualite;
    toile.style.width = Math.floor(1280 * r) + 'px';
    toile.style.height = Math.floor(720 * r) + 'px';
    toile.width = Math.round(1280 * k);
    toile.height = Math.round(720 * k);
    // Le réglage moyen refait des copies réduites de chaque image à chaque instant : il coûte plus cher que ce que la finesse réduite fait gagner
    x.imageSmoothingQuality = TELE || qualite < 1 ? 'low' : 'medium';
  }
  window.addEventListener('resize', tailler);
  /** Au doigt, le premier appui passe en plein écran ; le socle l'empêche sur un téléviseur. */
  function agrandir(e) {
    var r = document.documentElement;
    if (e.pointerType === 'mouse' || document.fullscreenElement || !r.requestFullscreen) return;
    r.requestFullscreen().then(function () {
      if (screen.orientation && screen.orientation.lock) return screen.orientation.lock('landscape');
    }).catch(function () { J.sansPleinEcran = true; });
  }
  window.addEventListener('pointerup', agrandir);
  function surveiller(dt) {
    if (dt > 0.2) return;
    mesure.n++;
    mesure.t += dt;
    if (mesure.t < 2.5) return;
    if (mesure.n / mesure.t < 42 && qualite > 0.55) {
      qualite -= 0.2;
      tailler();
    }
    mesure = { n: 0, t: 0 };
  }
  function basculerPause() {
    if (pause) {
      pause = null;
      J.sauver();
      return;
    }
    if (!J.partie || ['carte', 'bataille', 'naval', 'donjon', 'poursuite', 'defi'].indexOf(J.ecran) < 0) return;
    S.effet('non');
    pause = DR.creerPause(basculerPause);
  }
  function image(t) {
    requestAnimationFrame(image);
    var ecart = (t - dernier) / 1000, dt = DR.borner(ecart, 0, 0.05);
    dernier = t;
    J.horloge += dt;
    surveiller(ecart);
    var cmd = C.lire(dt);
    cmd.dt = dt;
    cmd.ecart = Math.min(0.5, ecart);
    if (garde) {
      cmd.joueurs.forEach(function (o, i) { ['a', 'b'].forEach(function (k) { o[k] = o[k] || garde[i][k]; }); });
      garde = null;
    }
    // Un bouton dessiné pour le doigt vaut la touche A ou B
    cmd.clics = cmd.clics.filter(function (p) {
      var z = O.zone(p);
      if (z) cmd.tous[z] = cmd.joueurs[0][z] = true;
      return !z;
    });
    O.videZones();
    if (cmd.tous.a || cmd.tous.b || cmd.clics.length || cmd.pause) S.reveiller();
    else if (S.bloque() && navigator.userActivation && navigator.userActivation.hasBeenActive && !M.fige()) S.reveiller();
    S.suivre();
    if (suivante && !pause) changer();
    if (cmd.pause) basculerPause();
    C.enAction(!pause && !!scene.action && scene.action());
    if (pause) O.majMenu(pause, cmd, basculerPause);
    else {
      scene.maj(cmd);
      if (cmd.garder) garde = cmd.joueurs.map(function (o) { return { a: o.a, b: o.b }; });
    }
    var k = toile.width / 1280;
    x.setTransform(k, 0, 0, k, 0, 0);
    scene.dessiner(x);
    if (!pause && scene.action && scene.action() && C.tactile() && !robot) DR.dessinerDoigt(x, J.ecran === 'defi');
    if (!pause && C.tactile() && J.partie && !robot && ['carte', 'bataille', 'naval', 'donjon', 'poursuite', 'defi'].indexOf(J.ecran) >= 0) {
      // En combat, le mot « Pause » en plus : c'est aussi par là qu'on revient en arrière
      var enCombat = J.ecran !== 'carte', px = enCombat ? 556 : 750, py = enCombat ? 78 : 10, large = enCombat ? 168 : 66;
      O.panneau(x, px, py, large, 56, { r: 14, bord: O.CIEL });
      if (enCombat) O.texte(x, 'Pause', px + 106, py + 30, { taille: 30, titre: true });
      D.membre(x, [px + 23, py + 16, px + 23, py + 40], '#fff', 5);
      D.membre(x, [px + 43, py + 16, px + 43, py + 40], '#fff', 5);
      if (cmd.clics.some(function (p) { return p.x > px - 10 && p.x < px + large + 10 && p.y > py - 10 && p.y < py + 66; })) basculerPause();
    }
    if (S.bloque() && !robot && C.derniere === 'manette') O.texte(x, 'Pas de son ? Touche l\'écran ou le clavier une fois', 640, J.ecran === 'carte' ? 88 : 18, { taille: 22, contour: '#00205b' });
    if (pause) DR.dessinerPause(x, pause);
    if (fondu > 0) {
      fondu = Math.max(0, fondu - dt * 3.6);
      O.voile(x, fondu);
    }
  }

  // Robot : joue des parties entières, un niveau par camp. Aucune sauvegarde n'est touchée.
  window.DeuxRives = {
    version: DR.VERSION,
    etat: function () { return { ecran: J.ecran, partie: J.partie, robot: robot, scene: scene, qualite: qualite }; },
    robot: function (niveaux, combien, auto) {
      robot = { niveaux: niveaux || [1, 1], parties: [], reste: combien || 1e9, suite: function () {
        if (--robot.reste <= 0) {
          J.aller('titre');
          return;
        }
        lancer();
      } };
      function lancer() {
        J.partie = R.nouvelle({ joueurs: 1, niveau: 1, batailles: !auto, raids: !auto });
        J.partie.humain = 0;
        J.emplacement = null;
        J.aller('carte');
      }
      lancer();
    }
  };

  function demarrer() {
    var faux = Object.keys(DR.versions).filter(function (k) { return DR.versions[k] !== DR.VERSION; }), info = document.getElementById('charge'), l = D.liste(), i = 0;
    if (faux.length) {
      info.textContent = 'Fichier non à jour : ' + faux.join(', ');
      return;
    }
    tailler();
    D.echelle = DR.borner(toile.width / 1280, 1, 1.5);
    J.regler();
    (function preparer() {
      var fin = performance.now() + 24;
      while (i < l.length && performance.now() < fin) {
        D.soldat.apply(null, l[i]);
        i++;
      }
      info.textContent = 'Les troupes se préparent… ' + Math.round(100 * i / l.length) + ' %';
      if (i < l.length) {
        setTimeout(preparer, 0);
        return;
      }
      info.remove();
      J.aller('titre');
      changer();
      C.brancher(toile);
      requestAnimationFrame(image);
      J.pret = true;
    })();
  }
  window.addEventListener('pagehide', function () { J.sauver(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden && !pause && scene && !robot) basculerPause(); });
  Promise.race([document.fonts ? Promise.all([document.fonts.load('40px "Lilita One"'), document.fonts.load('800 30px Nunito')]) : Promise.resolve(), new Promise(function (r) { setTimeout(r, 2500); })]).then(demarrer, demarrer);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () { J.sansReseau = true; });
})();
