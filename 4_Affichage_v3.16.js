/**
 * 4_Affichage - v3.16 - 29/12/2026
 * Écrans, sons, commandes et mesures. Ne modifie ni la physique ni les règles.
 */
(function () {
  var F = window.Flipper;
  function $(id) { return document.getElementById(id); }
  window.onerror = function (message) {
    $('erreur').style.display = 'block';
    $('erreur').textContent = 'Erreur : ' + message;
  };
  F.versions.affichage = '3.16';
  Object.keys(F.versions).forEach(function (f) {
    if (F.versions[f] !== '3.16') throw new Error('fichier non à jour, ' + f);
  });
  // Réglages et mesures de l'appareil dans CLE ; progression de chaque joueur dans CLE_JOUEURS
  var CLE = 'flipper-abysses-2', CLE_JOUEURS = 'abysses:sauvegardes', M = window.MesJeux;
  var etat = { son: true, reglages: {}, parties: {}, vue: '3d', rendu: 2 }, joueurs = { jeu: 'abysses', version: 2, emplacements: {} }, moi, ecrit = '';
  function lireFichier(cle) {
    try { return JSON.parse(localStorage.getItem(cle)); } catch (e) { return null; }
  }
  var garde = lireFichier(CLE), gardes = lireFichier(CLE_JOUEURS);
  if (garde) etat = { son: garde.son !== false, reglages: garde.reglages || {}, parties: garde.parties || {}, vue: garde.vue || '3d', appareil: garde.appareil, rendu: 2, qualite: garde.rendu === 2 || !F.tele ? garde.qualite : undefined, anciens: garde.anciens };
  if (gardes && gardes.emplacements) joueurs = gardes;
  // Avant la v3.14, une seule progression pour tout le monde : elle attend d'être donnée à un joueur
  if (garde && garde.records) {
    if (Object.keys(garde.records).length || Object.keys(garde.carnet || {}).length) etat.anciens = { records: garde.records, carnet: garde.carnet || {}, aides: garde.aides || {}, aideFixe: garde.aideFixe || {}, derniere: garde.derniere, parties: etat.parties };
    etat.parties = {};
  }
  /** Prend la progression d'un joueur, créée vide à sa première visite. */
  function prendre(id, nom) {
    moi = joueurs.emplacements[id] = joueurs.emplacements[id] || { id: id, nom: nom, records: {}, carnet: {}, aides: {}, aideFixe: {}, modifie: '' };
    ecrit = JSON.stringify(moi);
  }
  function mesParties() { return etat.parties[moi.id] = etat.parties[moi.id] || {}; }
  function garder() {
    if (JSON.stringify(moi) !== ecrit) {
      moi.modifie = new Date().toISOString();
      ecrit = JSON.stringify(moi);
      try { localStorage.setItem(CLE_JOUEURS, JSON.stringify(joueurs)); } catch (e) { etat.pleine = true; }
    }
    try { localStorage.setItem(CLE, JSON.stringify(etat)); } catch (e) { return; }
  }
  var habituel = M.dernierJoueur(), connu = M.JOUEURS.filter(function (j) { return j.id === habituel.id; })[0];
  if (connu || !habituel.id) prendre((connu || M.JOUEURS[0]).id, (connu || M.JOUEURS[0]).nom);
  else prendre(habituel.id, habituel.invite);
  function nombre(v) { return v.toLocaleString('fr-FR', { maximumFractionDigits: 2 }); }
  // ecran : accueil, jeu, demo, fin
  var ecran = 'accueil', partie, jeu, robot = null, pause = false, traces = [], touches = {}, secousse = 0, finAttente = 0, billesVues = 0;
  function reglagesDe(cle) { return Object.assign({}, F.REGLAGES[F.DIFFICULTES[cle].style], etat.reglages[cle]); }
  function aideDe(cle) {
    var f = moi.aideFixe[cle];
    return f !== undefined && f !== null ? f : moi.aides[cle] !== undefined ? moi.aides[cle] : F.DIFFICULTES[cle].aide;
  }
  function demarrer(cle, vue, ecole) {
    partie = F.creerPartie(cle, null, { aide: ecole ? 3 : aideDe(cle), reglages: reglagesDe(cle), ecole: ecole, carnet: moi.carnet, interactif: vue === 'jeu' });
    jeu = partie.jeu;
    robot = vue === 'demo' ? F.creerRobot(jeu, $('niveau').value, Math.random) : null;
    ecran = vue;
    billesVues = 0;
    if (vue === 'jeu') M.commencer(ecole ? 'École' : F.DIFFICULTES[cle].nom, function () { return 'mission ' + (partie.mission + 1); });
    traces = [];
    dessin.vider();
    touches = {};
    pause = false;
    fete = null;
    $('fete').hidden = $('choix').hidden = true;
    choixT = 0;
    if (dessin && dessin.preparer && vue === 'jeu') dessin.preparer();
    $('accueil').hidden = $('affiche').hidden = vue !== 'accueil';
    $('fin').hidden = true;
    $('panneau').hidden = true;
    $('menu').textContent = vue === 'demo' ? 'Arrêter' : 'Menu';
    $('entete').hidden = $('air').hidden = vue === 'accueil';
    if (vue === 'accueil') {
      partie.annonces.length = 0;
      dessinerNiveaux();
      dessinerCarnet();
      $('joueur').textContent = moi.nom + ' joue. Changer de joueur';
      $('annonce').classList.remove('vu');
    }
  }
  /** Carnet de plongée : missions déjà réussies, toutes parties confondues. */
  function dessinerCarnet() {
    var faites = F.TOUTES.filter(function (m) { return moi.carnet[m.id]; }).length;
    $('ouvrirCarnet').textContent = 'Carnet de plongée : ' + faites + ' missions sur ' + F.TOUTES.length;
    $('carnet').innerHTML = F.MISSIONS.map(function (e, i) {
      return '<h3>' + (i + 1) + '. ' + e.etape + '</h3><ul>' + e.variantes.map(function (m) {
        var n = moi.carnet[m.id];
        return '<li><em class="' + (n ? '' : 'attente') + '">' + (n ? 'Réussie ' + n + ' fois' : 'À découvrir') + '</em><b>' + m.nom + '</b>' + m.recit + '</li>';
      }).join('') + '</ul>';
    }).join('');
  }
  function dessinerNiveaux() {
    $('niveaux').innerHTML = Object.keys(F.DIFFICULTES).map(function (k) {
      var d = F.DIFFICULTES[k], r = moi.records[k];
      return '<button data-niveau="' + k + '"' + (k === 'plongeur' ? ' class="conseil"' : '') + '><b>' + d.nom + '</b>' + (r ? '<small style="color:inherit">Record ' + nombre(r) + '</small>' : '') + '<span>' + d.resume + '</span></button>';
    }).join('');
  }
  function meilleur(p) {
    var r = p ? Object.keys(p.records).map(function (k) { return p.records[k]; }) : [];
    return r.length ? 'Record ' + nombre(Math.max.apply(null, r)) : 'Nouvelle partie';
  }
  /** « Qui joue ? » : un invité tape son prénom, et retrouve sa progression s'il est déjà venu. */
  function choisirJoueur() {
    var dernier = M.dernierJoueur(), invite = dernier.invite ? joueurs.emplacements[M.idJoueur(dernier.invite)] : null;
    var choix = M.JOUEURS.map(function (j) { return { nom: j.nom, detail: meilleur(joueurs.emplacements[j.id]) }; }).concat({ nom: 'Invité', detail: dernier.invite ? dernier.invite + ', ' + meilleur(invite).toLowerCase() : 'Tape ton prénom' });
    var rang = M.JOUEURS.map(function (j) { return j.id; }).indexOf(moi.id);
    function jouer(id, nom) {
      prendre(id, nom);
      M.retenirJoueur(id, moi.nom);
      demarrer('plongeur', 'accueil');
      // Une seule touche suffit ensuite pour rejouer comme la dernière fois
      var habituelle = document.querySelector('[data-niveau="' + (moi.derniere || 'plongeur') + '"]');
      habituelle.focus();
      habituelle.classList.add('vise');
    }
    return M.demander({ titre: 'Qui joue ?', choix: choix, colonnes: window.innerWidth > window.innerHeight ? 5 : 1, choisi: rang < 0 ? 4 : rang }).then(function (i) {
      if (i < 0) return null;
      if (i < 4) return jouer(M.JOUEURS[i].id, M.JOUEURS[i].nom);
      return M.nommer({ initial: dernier.invite }).then(function (nom) {
        var id = nom && M.idJoueur(nom), famille = M.JOUEURS.filter(function (j) { return j.id === id; })[0];
        if (!nom) return choisirJoueur();
        return jouer(id, famille ? famille.nom : nom);
      });
    });
  }
  /** Progression d'avant les joueurs : on demande une fois à qui elle est. */
  function donnerAnciens() {
    var a = etat.anciens, libres = M.JOUEURS.filter(function (j) { return !joueurs.emplacements[j.id] || !joueurs.emplacements[j.id].modifie; });
    if (!a) return Promise.resolve();
    function donner(id, nom) {
      prendre(id, nom);
      ['records', 'carnet', 'aides', 'aideFixe', 'derniere'].forEach(function (k) { if (a[k]) moi[k] = a[k]; });
      etat.parties[id] = a.parties;
      delete etat.anciens;
      M.retenirJoueur(id, nom);
      garder();
    }
    return M.demander({ titre: 'À qui est cette partie ?', texte: meilleur(a) + ', ' + Object.keys(a.carnet).length + ' missions réussies.', choix: libres.map(function (j) { return j.nom; }).concat('À un invité', 'Plus tard'), colonnes: 2, choisi: libres.length + 1 }).then(function (i) {
      if (libres[i]) donner(libres[i].id, libres[i].nom);
      if (i !== libres.length) return null;
      return M.nommer().then(function (nom) {
        var id = nom && M.idJoueur(nom);
        if (nom && !(joueurs.emplacements[id] && joueurs.emplacements[id].modifie)) donner(id, nom);
      });
    });
  }
  $('joueur').addEventListener('click', choisirJoueur);
  $('niveaux').addEventListener('click', function (e) {
    var b = e.target.closest('[data-niveau]');
    if (!b) return;
    reveillerSon();
    demarrer(b.dataset.niveau, 'jeu');
  });
  $('ecole').addEventListener('click', function () {
    reveillerSon();
    demarrer('mousse', 'jeu', true);
  });
  $('leconSuivante').addEventListener('click', function () {
    F.choisirLecon(partie, (partie.lecon + 1) % F.LECONS.length);
    mettrePause(false);
  });
  $('ouvrirCarnet').addEventListener('click', function () {
    dessinerReglages();
    dessinerMesures();
    $('panneau').hidden = false;
    $('blocCarnet').open = true;
    $('blocCarnet').scrollIntoView();
  });
  $('rejouer').addEventListener('click', function () { M.avis().then(function () { demarrer(partie.cle, 'jeu'); }); });
  $('retour').addEventListener('click', function () { M.avis().then(function () { demarrer('plongeur', 'accueil'); }); });
  /** Conseil tiré des chiffres de la partie. */
  function conseil(m) {
    var b = m.buts, tard = (b.rampeG || 0) + (b.rampeD || 0) + (b.orbiteG || 0) + (b.orbiteD || 0), tot = b.cibles || 0, billes = m.billes.map(function (x) { return x.duree; }), moyenne = billes.reduce(function (t, x) { return t + x; }, 0) / Math.max(1, billes.length), frappes = m.frappes[0] + m.frappes[1] + m.frappes[2];
    if (tard >= 3 && tot * 2 < tard) return 'Conseil : tu frappes surtout quand la bille arrive au bout du batteur. Pour toucher les cibles du centre, frappe plus tôt, quand elle est au milieu.';
    if (tot >= 4 && tard * 2 < tot) return 'Conseil : tu touches bien le centre. Laisse rouler la bille jusqu\'aux trois quarts du batteur pour prendre les rampes.';
    if (moyenne < 25) return 'Conseil : quand la bille arrive par le côté, garde le batteur levé. Elle s\'y pose, et tu as tout ton temps pour viser.';
    if (frappes && m.frappes[0] / frappes > 0.55) return 'Conseil : beaucoup de frappes molles. Le bon endroit est aux deux tiers du batteur, ni à l\'axe ni à la pointe.';
    return 'Conseil : enchaîne deux grands tirs en moins de 5 secondes, le combo rapporte beaucoup plus.';
  }
  /** Parties du joueur avec les règles actuelles ; les plus anciennes restent gardées à part. */
  function mesPartiesDe(cle) { return (mesParties()[cle] || []).filter(function (x) { return /^3/.test(x.version || ''); }); }
  /** Enregistre la partie une seule fois, même quittée en route, dès qu'une bille a été jouée. */
  function enregistrer(finie) {
    if (ecran === 'demo' || ecran === 'accueil' || partie.ecole || partie.enregistree || !partie.mesures.billes.length) return;
    partie.enregistree = true;
    var liste = mesParties()[partie.cle] = mesParties()[partie.cle] || [];
    liste.push({ version: '3.16', finie: finie, mission: partie.missionMax, victoires: partie.victoires, score: partie.score, duree: jeu.t, asphyxies: partie.asphyxies, sauvees: partie.sauvees, comboMax: partie.comboMax, aide: partie.cran, mesures: partie.mesures });
    if (liste.length > 30) liste.shift();
    moi.derniere = partie.cle;
    if (partie.score > (moi.records[partie.cle] || 0)) moi.records[partie.cle] = partie.score;
    garder();
  }
  function terminer() {
    ecran = 'fin';
    M.finir('fini', nombre(partie.score) + ' points');
    var ancien = moi.records[partie.cle] || 0, m = partie.missionMax;
    if (partie.score > ancien) moi.records[partie.cle] = partie.score;
    enregistrer(true);
    var liste = mesPartiesDe(partie.cle);
    var avantAide = partie.cran, apres = F.ajusterAide(partie.cle, avantAide, partie), fixe = moi.aideFixe[partie.cle];
    if (fixe === undefined || fixe === null) moi.aides[partie.cle] = apres;
    $('finConseil').textContent = conseil(partie.mesures);
    $('finAide').textContent = fixe !== undefined && fixe !== null ? 'Aide fixée sur : ' + F.AIDES[fixe].nom + '.' : apres < avantAide ? 'Tu progresses : l\'aide passe de ' + F.AIDES[avantAide].nom + ' à ' + F.AIDES[apres].nom + '.' : apres > avantAide ? 'On remet un peu d\'aide : ' + F.AIDES[apres].nom + '.' : 'Aide : ' + F.AIDES[apres].nom + '.';
    var maxi = Math.max.apply(null, liste.map(function (x) { return x.score; }).concat(1)), recents = liste.slice(-10);
    $('finProgres').innerHTML = recents.length < 2 ? '' : recents.map(function (x, i) { return '<i style="height:' + Math.max(6, Math.round(100 * x.score / maxi)) + '%"' + (i === recents.length - 1 ? ' class="ici"' : '') + '></i>'; }).join('');
    $('finProgres').hidden = recents.length < 2;
    garder();
    $('finTitre').textContent = partie.victoires ? 'Ys est réveillée !' : 'Fin de la plongée';
    $('finScore').textContent = nombre(partie.score);
    $('finRecord').textContent = partie.score > ancien ? 'Nouveau record en ' + partie.d.nom + '. Meilleur combo x' + partie.comboMax + '.' : 'Record en ' + partie.d.nom + ' : ' + nombre(ancien) + '. Meilleur combo x' + partie.comboMax + '.';
    $('finMissions').innerHTML = F.MISSIONS.map(function (x, i) {
      var ok = partie.victoires || i < m - 1;
      return '<div class="' + (ok ? 'fait' : '') + '"><span>' + x.etape + '</span><span>' + (ok ? 'Réussie' : i === m - 1 ? 'Atteinte' : nombre(x.fond) + ' m') + '</span></div>';
    }).join('');
    $('fin').hidden = $('affiche').hidden = false;
    $('entete').hidden = $('air').hidden = true;
    // « Rejouer » est choisi d'avance, après un instant : un appui de fin de partie ne saute pas les résultats
    setTimeout(function () {
      if (ecran !== 'fin' || document.activeElement && document.activeElement.tagName === 'BUTTON' && document.activeElement.offsetParent) return;
      [].forEach.call($('fin').querySelectorAll('.vise'), function (b) { b.classList.remove('vise'); });
      $('rejouer').focus({ preventScroll: true });
      $('rejouer').classList.add('vise');
    }, 900);
  }

  // Sons fabriqués par la page, sans fichier
  var audio = null, bruit = null, sortie = null;
  function reveillerSon() {
    if (!etat.son) return;
    var Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    if (!audio) {
      audio = new Audio();
      // Le limiteur évite la saturation quand plusieurs sons se superposent
      sortie = audio.createDynamicsCompressor();
      sortie.threshold.value = -14;
      sortie.ratio.value = 8;
      var niveau = audio.createGain();
      niveau.gain.value = 0.62;
      sortie.connect(niveau).connect(audio.destination);
      bruit = audio.createBuffer(1, audio.sampleRate * 0.2, audio.sampleRate);
      var d = bruit.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (audio.state === 'suspended') audio.resume();
  }
  function note(f0, f1, duree, volume, forme, retard) {
    var t = audio.currentTime + (retard || 0), o = audio.createOscillator(), g = audio.createGain();
    o.type = forme || 'sine';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + duree);
    g.gain.setValueAtTime(volume, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duree);
    o.connect(g).connect(sortie);
    o.start(t);
    o.stop(t + duree);
  }
  function claque(f, duree, volume) {
    var t = audio.currentTime, s = audio.createBufferSource(), q = audio.createBiquadFilter(), g = audio.createGain();
    s.buffer = bruit;
    q.type = 'bandpass';
    q.frequency.value = f;
    g.gain.setValueAtTime(volume, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duree);
    s.connect(q).connect(g).connect(sortie);
    s.start(t);
    s.stop(t + duree);
  }
  function accord(liste, duree, volume, forme, ecart) {
    liste.forEach(function (f, i) { note(f, f, duree, volume, forme, i * ecart); });
  }
  function cloche(f, volume) {
    [1, 2.4, 3.9].forEach(function (k, i) { note(f * k, f * k * 0.998, 1.6 - 0.4 * i, volume / (i + 1), 'sine'); });
  }
  /** Son de cuivre : deux ondes légèrement désaccordées, adoucies. */
  function cuivre(f, duree, volume, retard) {
    var t = audio.currentTime + (retard || 0), g = audio.createGain(), q = audio.createBiquadFilter();
    q.type = 'lowpass';
    q.frequency.setValueAtTime(500, t);
    q.frequency.linearRampToValueAtTime(2600, t + 0.06);
    q.frequency.linearRampToValueAtTime(1200, t + duree);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(volume, t + 0.03);
    g.gain.setValueAtTime(volume * 0.8, t + duree * 0.7);
    g.gain.exponentialRampToValueAtTime(0.001, t + duree);
    [-5, 5].forEach(function (c) {
      var o = audio.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f;
      o.detune.value = c;
      o.connect(q);
      o.start(t);
      o.stop(t + duree);
    });
    q.connect(g).connect(sortie);
  }
  function volee(f, volume, retard) {
    [1, 2.02, 2.76, 4.1].forEach(function (k, i) { note(f * k, f * k * 0.997, 2.6 - 0.5 * i, volume / (i + 1), 'sine', retard); });
  }
  function souffle(duree, volume, retard) {
    var t = audio.currentTime + (retard || 0), s = audio.createBufferSource(), q = audio.createBiquadFilter(), g = audio.createGain();
    s.buffer = bruit;
    s.loop = true;
    q.type = 'highpass';
    q.frequency.value = 3500;
    g.gain.setValueAtTime(volume, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duree);
    s.connect(q).connect(g).connect(sortie);
    s.start(t);
    s.stop(t + duree);
  }
  var SONS = {
    fanfare: function () {
      note(70, 35, 0.8, 0.8, 'sine');
      souffle(1.6, 0.25);
      [[392, 0, 0.16], [392, 0.17, 0.12], [523, 0.3, 0.2], [659, 0.5, 0.2]].forEach(function (n) { cuivre(n[0], n[2], 0.2, n[1]); });
      [523, 659, 784, 1047].forEach(function (f) { cuivre(f, 1.3, 0.13, 0.72); });
      souffle(1.8, 0.3, 0.72);
      note(65, 40, 1, 0.7, 'sine', 0.72);
      volee(523, 0.2, 0.75);
      for (var i = 0; i < 10; i++) note(1568 * Math.pow(1.0595, [0, 4, 7, 12, 16, 12, 7, 12, 16, 19][i]), 1500, 0.14, 0.07, 'triangle', 0.95 + i * 0.08);
    },
    triomphe: function () {
      note(60, 28, 1.6, 0.9, 'sine');
      souffle(2.4, 0.35);
      [[262, 330, 392], [294, 370, 440], [349, 440, 523]].forEach(function (a, i) {
        a.forEach(function (f) { cuivre(f, 0.42, 0.13, i * 0.45); });
        note(75, 45, 0.4, 0.6, 'sine', i * 0.45);
      });
      [262, 392, 523, 659, 784].forEach(function (f) { cuivre(f, 2.4, 0.12, 1.35); });
      souffle(2.6, 0.4, 1.35);
      note(65, 30, 1.6, 0.9, 'sine', 1.35);
      [523, 392, 659, 523, 784, 659].forEach(function (f, i) { volee(f, 0.17, 1.4 + i * 0.48); });
    },
    batteur: function () { claque(1400, 0.05, 0.5); note(150, 60, 0.07, 0.4, 'triangle'); },
    relache: function () { claque(700, 0.03, 0.15); },
    frappe: function (v) { claque(2400, 0.04, 0.5 * v); note(320, 140, 0.06, 0.25 * v, 'triangle'); },
    mur: function (v) { claque(1800, 0.03, 0.4 * v); },
    bille: function (v) { claque(3800, 0.03, 0.6 * v); },
    bumper: function () { claque(900, 0.06, 0.6); note(240, 70, 0.12, 0.5, 'square'); note(1320, 1300, 0.25, 0.1); },
    sling: function () { claque(1200, 0.05, 0.5); note(200, 90, 0.08, 0.35, 'square'); },
    cible: function () { claque(2000, 0.05, 0.4); note(880, 870, 0.18, 0.18); },
    epave: function () { claque(300, 0.3, 0.6); accord([330, 415, 494, 659], 0.3, 0.15, 'triangle', 0.12); },
    tourniquet: function () { for (var i = 0; i < 9; i++) note(1500 - 60 * i, 1400 - 60 * i, 0.03, 0.1, 'square', i * 0.05 * (1 + i * 0.08)); },
    banc: function () { accord([392, 523, 659], 0.25, 0.16, 'triangle', 0.08); },
    couloir: function () { note(988, 980, 0.2, 0.14, 'triangle'); },
    orbite: function () { note(300, 900, 0.35, 0.14, 'triangle'); },
    rampe: function () { accord([523, 659, 784, 1047], 0.2, 0.16, 'triangle', 0.07); },
    lancement: function () { claque(500, 0.15, 0.6); note(90, 260, 0.25, 0.25, 'sawtooth'); },
    releve: function () { claque(600, 0.08, 0.3); },
    triton: function () { accord([392, 494, 587], 0.4, 0.14, 'triangle', 0.09); note(196, 200, 0.8, 0.2, 'sawtooth'); },
    tirTriton: function () { claque(900, 0.12, 0.6); note(220, 900, 0.22, 0.3, 'sawtooth'); },
    remous: function () { souffle(0.4, 0.25); note(140, 320, 0.3, 0.3, 'triangle'); },
    geyser: function () { souffle(0.9, 0.45); note(110, 420, 0.45, 0.4, 'triangle'); },
    defi: function () { accord([880, 880, 1175], 0.12, 0.16, 'square', 0.12); },
    multibille: function () { note(70, 35, 0.8, 0.7, 'sine'); accord([262, 330, 392, 523, 659, 784], 0.4, 0.15, 'sawtooth', 0.09); volee(392, 0.18, 0.5); },
    saisie: function () { note(120, 45, 0.9, 0.5, 'sawtooth'); },
    relance: function () { note(60, 220, 0.25, 0.4, 'sawtooth'); },
    perdue: function () { note(300, 70, 0.6, 0.25, 'triangle'); },
    mission: function () { cloche(392, 0.25); },
    victoire: function () { [262, 330, 392, 523].forEach(function (f, i) { setTimeout(function () { cloche(f, 0.25); }, i * 260); }); },
    alarme: function () { note(660, 640, 0.16, 0.2, 'square'); note(660, 640, 0.16, 0.2, 'square', 0.24); },
    tilt: function () { note(110, 50, 0.9, 0.5, 'square'); },
    combo: function () { accord([784, 988, 1175], 0.12, 0.13, 'triangle', 0.05); },
    extra: function () { accord([659, 784, 1047, 1319], 0.25, 0.16, 'triangle', 0.1); }
  };
  function jouerSon(nom, force) {
    if (audio && etat.son && audio.state === 'running' && ecran === 'jeu' && SONS[nom]) SONS[nom](force || 1);
  }

  // Commandes
  function appuyer(bouton, actif) {
    if (ecran !== 'jeu' || pause || partie.tilt || partie.proposition || fete && fete.t < fete.duree) return;
    var avant = jeu.batteurs[bouton].actif;
    if (avant === actif) return;
    F.appuyer(jeu, bouton, actif);
    jouerSon(actif ? 'batteur' : 'relache');
    if (actif && navigator.vibrate) navigator.vibrate(8);
  }
  function majTouches() {
    [0, 1].forEach(function (i) {
      appuyer(i, Object.keys(touches).some(function (k) { return touches[k] === i; }));
    });
  }
  var zone = $('jeu'), departs = {}, appuis = {};
  function coteMesure(i) {
    var m = partie.mesures.cotes = partie.mesures.cotes || [[0, 0, 0, 0], [0, 0, 0, 0]];
    return m[i];
  }
  function interactif(e) { return e.target.closest('button,.ecran,#panneau'); }
  // Tout l'écran sous le bandeau est tactile, sauf les boutons et les panneaux
  zone.addEventListener('pointerdown', function (e) {
    if (interactif(e)) return;
    e.preventDefault();
    reveillerSon();
    appuiT = e.timeStamp;
    var z = zone.getBoundingClientRect();
    if (ecran === 'jeu' && !pause && !$('choix').hidden) {
      choisirRoute(e.clientX - z.left < z.width / 2 ? 0 : 1);
      return;
    }
    if (ecran === 'jeu' && fete && fete.t < fete.duree) passerFete();
    else if (ecran === 'jeu' && partie.tilt) noter('tilt');
    touches['p' + e.pointerId] = e.clientX - z.left < z.width / 2 ? 0 : 1;
    departs[e.pointerId] = { y: e.clientY, t: e.timeStamp };
    // Mesure par côté : appuis, délai de réception, appuis près du bord de l'écran, appuis coupés
    if (ecran === 'jeu') {
      var c = coteMesure(touches['p' + e.pointerId]);
      c[0]++;
      c[1] += Math.max(0, Math.min(500, performance.now() - e.timeStamp));
      if (Math.min(e.clientX - z.left, z.right - e.clientX) < 24) c[2]++;
    }
    appuis[e.pointerId] = performance.now();
    try { zone.setPointerCapture(e.pointerId); } catch (x) { departs[e.pointerId].libre = true; }
    majTouches();
  });
  // Un grand geste vif vers le haut secoue la table, une fois par geste ; un pouce qui remonte en tapant ne compte pas
  zone.addEventListener('pointermove', function (e) {
    var d = departs[e.pointerId];
    if (!d || d.y - e.clientY < Math.max(170, zone.clientHeight * 0.28)) return;
    delete departs[e.pointerId];
    if (e.timeStamp - d.t < 220) secouer();
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (type) {
    zone.addEventListener(type, function (e) {
      var cote = touches['p' + e.pointerId], depart = appuis[e.pointerId];
      if (type === 'pointercancel' && ecran === 'jeu' && cote !== undefined) {
        noter('coupes');
        coteMesure(cote)[3]++;
        // Appui coupé par le téléphone : le batteur finit quand même sa course
        var reste = 170 - (performance.now() - depart);
        if (reste > 0) {
          touches['c' + cote] = cote;
          setTimeout(function () {
            delete touches['c' + cote];
            majTouches();
          }, reste);
        }
      }
      delete appuis[e.pointerId];
      delete touches['p' + e.pointerId];
      delete departs[e.pointerId];
      majTouches();
    });
  });
  // Plus aucun doigt sur l'écran : aucun batteur ne doit rester levé
  ['touchend', 'touchcancel'].forEach(function (type) {
    window.addEventListener(type, function (e) {
      if (e.touches.length) return;
      Object.keys(touches).forEach(function (k) { if (k[0] === 'p') delete touches[k]; });
      majTouches();
    });
  });
  document.querySelector('header').addEventListener('pointerdown', function (e) { if (ecran === 'jeu' && !pause && !interactif(e)) noter('bandeau'); });
  /** Compte les appuis restés sans effet dans la partie, pour expliquer un batteur qui ne répond pas. */
  function noter(quoi) { partie.mesures[quoi] = (partie.mesures[quoi] || 0) + 1; }
  ['touchstart', 'touchmove', 'contextmenu'].forEach(function (type) {
    zone.addEventListener(type, function (e) { if (!interactif(e)) e.preventDefault(); }, { passive: false });
  });
  function secouer() {
    if (ecran !== 'jeu' || pause) return;
    F.secouerPartie(partie, Math.random() < 0.5 ? -130 : 130);
    secousse = 0.2;
  }
  // Lancement : appui bref à fond, appui long dosé par la jauge
  var charge = 0;
  function niveauCharge() { return Math.abs(((performance.now() - charge) / 900) % 2 - 1); }
  function debutCharge(e) {
    if (e) e.preventDefault();
    reveillerSon();
    if (ecran === 'jeu' && !pause && partie.pret && !charge) charge = performance.now();
  }
  function finCharge() {
    if (!charge) return;
    var bref = performance.now() - charge < 180;
    F.lancerBille(partie, bref ? 1 : 0.8 + 0.26 * (1 - niveauCharge()));
    charge = 0;
  }
  $('lancer').addEventListener('pointerdown', debutCharge);
  ['pointerup', 'pointercancel'].forEach(function (type) { window.addEventListener(type, finCharge); });
  $('lancer').addEventListener('click', function (e) { if (!e.detail && partie.pret) F.lancerBille(partie, 1); });
  var CLAVIER = { ArrowLeft: 0, ShiftLeft: 0, ArrowRight: 1, ShiftRight: 1 };
  function champ(e) { return /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || ecran !== 'jeu'; }
  window.addEventListener('keydown', function (e) {
    if (champ(e)) return;
    if (e.code in CLAVIER && !$('choix').hidden) {
      if (!e.repeat) choisirRoute(CLAVIER[e.code]);
    } else if (e.code in CLAVIER) {
      reveillerSon();
      touches[e.code] = CLAVIER[e.code];
      majTouches();
    } else if (e.code === 'Space' && !pause) debutCharge();
    else if (e.code === 'ArrowUp' && !e.repeat) secouer();
    else if (e.code === 'KeyP' && !e.repeat) mettrePause(!pause);
    else return;
    e.preventDefault();
  });
  window.addEventListener('keyup', function (e) {
    delete touches[e.code];
    if (champ(e)) return;
    if (e.code in CLAVIER) majTouches();
    if (e.code === 'Space' && !pause) {
      e.preventDefault();
      finCharge();
    }
  });
  // Manette : gâchettes, boutons de tranche ou croix pour les batteurs, A pour lancer, Y pour secouer, Start pour la pause
  var MANETTE = [[4, 6, 14], [5, 7, 15, 1]], avantM = {};
  function lireManette() {
    var l;
    try { l = navigator.getGamepads ? navigator.getGamepads() : []; } catch (err) { return; }
    var m = Array.prototype.filter.call(l, function (x) { return x && x.connected; })[0];
    if (!m) return;
    function tenu(i) { var b = m.buttons[i]; return !!b && (b.pressed || b.value > 0.3); }
    var etatM = { 0: MANETTE[0].some(tenu), 1: MANETTE[1].some(tenu), a: tenu(0), b: tenu(1), suite: tenu(5) || tenu(7) || tenu(15), y: tenu(3), start: tenu(9), haut: tenu(12), bas: tenu(13) };
    function presse(k) { return etatM[k] && !avantM[k]; }
    function lache(k) { return !etatM[k] && avantM[k]; }
    if (['0', '1', 'a', 'y', 'start'].some(presse)) reveillerSon();
    if (ecran === 'jeu' && $('panneau').hidden) {
      [0, 1].forEach(function (c) {
        if (presse(c)) {
          if (!$('choix').hidden) choisirRoute(c);
          else {
            if (fete && fete.t < fete.duree) passerFete();
            touches['m' + c] = c;
            majTouches();
          }
        }
        if (lache(c)) {
          delete touches['m' + c];
          majTouches();
        }
      });
      if (presse('a')) debutCharge();
      if (lache('a')) finCharge();
      if (presse('y')) secouer();
      if (presse('start')) mettrePause(true);
    } else {
      // Menus : la croix ou les gâchettes changent de bouton, A valide, B revient, Start reprend la partie
      var ferme = !$('panneau').hidden, boutons = Array.prototype.filter.call((ferme ? $('panneau') : document).querySelectorAll('button'), function (b) { return b.offsetParent && !b.disabled; }), i = boutons.indexOf(document.activeElement);
      if (presse('bas') || presse('suite')) i++;
      else if (presse('haut') || presse(0)) i = Math.max(i, 0) - 1;
      else i = null;
      if (i !== null && boutons.length) {
        var cible = boutons[(i + boutons.length) % boutons.length];
        cible.focus();
        cible.classList.add('vise');
        boutons.forEach(function (b) { if (b !== cible) b.classList.remove('vise'); });
      }
      if (presse('a') && document.activeElement && document.activeElement.tagName === 'BUTTON') document.activeElement.click();
      if (presse('start') && ferme) $('reprendre').click();
      if (presse('b')) {
        if (ferme && !$('codeQR').hidden) $('codeQR').hidden = true;
        else if (!ferme && ecran === 'accueil') window.MesJeux.ouvrir();
        else $(ferme ? 'reprendre' : ecran === 'demo' ? 'menu' : 'retour').click();
      }
    }
    avantM = etatM;
  }
  window.addEventListener('blur', function () {
    touches = {};
    charge = 0;
    majTouches();
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden && ecran === 'jeu') mettrePause(true); });

  // Menu et pause
  function mettrePause(oui) {
    if (oui) {
      touches = {};
      majTouches();
      charge = 0;
      $('mesureNiveau').value = partie.cle;
      $('leconSuivante').hidden = !partie.ecole;
      $('aide').options[0].textContent = 'Automatique (en ce moment : ' + F.AIDES[partie.cran].nom.toLowerCase() + ')';
      $('aide').value = moi.aideFixe[partie.cle] === undefined || moi.aideFixe[partie.cle] === null ? '' : moi.aideFixe[partie.cle];
      dessinerReglages();
      dessinerMesures();
      dessinerCarnet();
    }
    pause = oui;
    $('panneau').hidden = !oui;
    $('menu').setAttribute('aria-expanded', oui);
  }
  $('menu').addEventListener('click', function () {
    if (ecran === 'demo') demarrer('plongeur', 'accueil');
    else if (ecran === 'jeu') mettrePause(!pause);
  });
  $('reprendre').addEventListener('click', function () {
    if (ecran === 'jeu') mettrePause(false);
    else $('panneau').hidden = true;
  });
  $('quitter').addEventListener('click', function () {
    enregistrer(false);
    M.finir('arrêté');
    demarrer('plongeur', 'accueil');
  });
  window.addEventListener('pagehide', function () { enregistrer(false); });
  function majSon() { $('son').textContent = 'Son : ' + (etat.son ? 'oui' : 'non'); }
  $('son').addEventListener('click', function () {
    etat.son = !etat.son;
    reveillerSon();
    majSon();
    garder();
  });
  function dessinerReglages() {
    $('curseurs').innerHTML = Object.keys(F.BORNES).map(function (k) {
      var b = F.BORNES[k];
      return '<label class="curseur"><span>' + b[3] + '<b id="v-' + k + '">' + nombre(jeu.r[k]) + '</b></span><input type="range" id="c-' + k + '" data-cle="' + k + '" min="' + b[0] + '" max="' + b[1] + '" step="' + b[2] + '" value="' + jeu.r[k] + '"><small>' + b[4] + '</small></label>';
    }).join('');
  }
  $('curseurs').addEventListener('input', function (e) {
    var k = e.target.dataset.cle, perso = etat.reglages[partie.cle] = etat.reglages[partie.cle] || {};
    jeu.r[k] = perso[k] = +e.target.value;
    // Le lanceur suit la pente pour que la bille atteigne toujours le haut
    if (k === 'gravite') jeu.r.lancement = perso.lancement = Math.round(1700 * Math.sqrt(jeu.r.gravite / 1100));
    $('v-' + k).textContent = nombre(jeu.r[k]);
    garder();
  });
  $('origine').addEventListener('click', function () {
    delete etat.reglages[partie.cle];
    Object.assign(jeu.r, reglagesDe(partie.cle));
    garder();
    dessinerReglages();
  });
  $('demo').addEventListener('click', function () { demarrer($('mesureNiveau').value, 'demo'); });
  $('mesJeux').addEventListener('click', function () { window.close(); });
  $('ouvrirMesures').addEventListener('click', function () {
    if (moi.derniere) $('mesureNiveau').value = moi.derniere;
    dessinerReglages();
    dessinerMesures();
    $('panneau').hidden = false;
    $('blocRobot').open = true;
    $('blocRobot').scrollIntoView();
    $('codeMesures').focus({ preventScroll: true });
  });
  $('controles').innerHTML = F.MESURES.controles.map(function (c) {
    return '<li><em class="' + (c.ok ? '' : 'non') + '">' + (c.ok ? 'Réussi' : 'Échec') + '</em><b>' + c.nom + '</b>' + c.texte + '</li>';
  }).join('');
  // Mesures : réglages livrés, réglages actuels, parties du joueur
  var essais = {}, ouvrier = null, images = { n: 0, somme: 0, lentes: 0 }, retards = [], appuiT = 0;
  function pc(v) { return Math.round(100 * v) + ' %'; }
  function minutes(s) { return s < 60 ? Math.round(s) + ' s' : Math.floor(s / 60) + ' min ' + ('0' + Math.round(s % 60)).slice(-2); }
  var LIGNES = [['Parties mesurées', function (s) { return s.n; }], ['Durée d\'une partie', function (s) { return minutes(s.duree); }], ['Temps par bille', function (s) { return minutes(s.bille); }], ['Points', function (s) { return nombre(s.score); }]]
    .concat(F.MISSIONS.map(function (m, i) { return ['Atteint « ' + m.etape + ' »', function (s) { return pc(s.atteintes[i]); }]; }))
    .concat([['Réveille Ys', function (s) { return pc(s.victoires); }]])
    .concat(F.MISSIONS.map(function (m, i) { return ['Temps « ' + m.etape + ' »', function (s) { return s.temps[i] !== null ? minutes(s.temps[i]) : s.bloque[i] ? 'bloqué à ' + minutes(s.bloque[i]) : '-'; }]; }))
    .concat([
      ['Billes perdues au centre', function (s) { return pc(s.pertes.centre); }], ['Billes perdues à gauche', function (s) { return pc(s.pertes.gauche); }], ['Billes perdues à droite', function (s) { return pc(s.pertes.droite); }],
      ['Billes sauvées par partie', function (s) { return nombre(Math.round(10 * s.sauvees) / 10); }], ['Pannes d\'air par partie', function (s) { return nombre(Math.round(10 * s.asphyxies) / 10); }], ['Meilleur combo', function (s) { return 'x' + nombre(Math.round(10 * s.combo) / 10); }],
      ['Frappes molles', function (s) { return pc(s.frappes[0]); }], ['Frappes fortes', function (s) { return pc(s.frappes[2]); }],
      ['Rampes par partie', function (s) { return nombre(Math.round(10 * ((s.buts.rampeG || 0) + (s.buts.rampeD || 0))) / 10); }], ['Orbites par partie', function (s) { return nombre(Math.round(10 * ((s.buts.orbiteG || 0) + (s.buts.orbiteD || 0))) / 10); }],
      ['Cibles par partie', function (s) { return nombre(Math.round(10 * (s.buts.cibles || 0)) / 10); }], ['Porte d\'Ys par partie', function (s) { return nombre(Math.round(10 * (s.buts.cite || 0)) / 10); }],
      ['Tirs du triton réussis', function (s) { return s.triton && s.triton[0] ? Math.min(s.triton[0], s.triton[1]) + ' sur ' + s.triton[0] : '-'; }], ['Défis réussis par partie', function (s) { return s.defis ? nombre(Math.round(10 * s.defis[1]) / 10) + ' sur ' + nombre(Math.round(10 * s.defis[0]) / 10) : '-'; }]
    ])
    // Temps moyen de chaque mission, par réussite
    .concat(F.TOUTES.map(function (m) { return [m.nom, function (s) { var d = (s.detail || {})[m.id]; return !d || !d[0] && !d[1] ? '-' : d[1] ? minutes(d[0] / d[1]) + ' (' + d[1] + ' fois)' : 'bloqué à ' + minutes(d[0]); }]; }));
  function colonnes() {
    var cle = $('mesureNiveau').value, robotNiveau = $('niveau').value;
    return [(F.MESURES.parties || {})[cle + ':' + robotNiveau], essais[cle + ':' + robotNiveau], F.resumeParties(mesPartiesDe(cle))];
  }
  function dessinerMesures() {
    var c = colonnes();
    $('mesures').innerHTML = '<tr><th></th><th>Robot, origine</th><th>Robot, tes réglages</th><th>Toi</th></tr>' + LIGNES.map(function (l) {
      return '<tr><th>' + l[0] + '</th>' + c.map(function (s) { return '<td>' + (s && s.n ? l[1](s) : '-') + '</td>'; }).join('') + '</tr>';
    }).join('');
    $('commandes').textContent = texteCommandes($('mesureNiveau').value);
    var i = images.n ? images.n / images.somme : 0, r = retards.slice().sort(function (a, b) { return a - b; })[Math.floor(retards.length / 2)];
    $('appareil').textContent = images.n < 60 ? etat.appareil || 'Joue une bille pour mesurer la fluidité de ton appareil.' : Math.round(i) + ' images par seconde, ' + pc(images.lentes / images.n) + ' d\'images en retard' + (r ? ', ' + Math.round(r) + ' ms entre ton appui et l\'image' : '') + '.';
    if (images.n >= 60) {
      etat.appareil = $('appareil').textContent;
      garder();
    }
  }
  ['mesureNiveau', 'niveau'].forEach(function (id) { $(id).addEventListener('change', dessinerMesures); });
  $('mesurer').addEventListener('click', function () {
    var bouton = this, cle = $('mesureNiveau').value, niveau = $('niveau').value, liste = [], total = 12;
    if (ouvrier) {
      ouvrier.terminate();
      ouvrier = null;
      bouton.textContent = 'Mesurer mes réglages';
      return;
    }
    try { ouvrier = new Worker('9_Ouvrier_v3.16.js'); } catch (e) {
      bouton.textContent = 'Mesure impossible ici';
      return;
    }
    bouton.textContent = 'Arrêter (0 sur ' + total + ')';
    ouvrier.onerror = function () {
      ouvrier = null;
      bouton.textContent = 'Mesure impossible ici';
    };
    ouvrier.onmessage = function (e) {
      liste.push(e.data.partie);
      essais[cle + ':' + niveau] = F.resumeParties(liste.filter(function (x) { return x.mesures; }));
      dessinerMesures();
      bouton.textContent = 'Arrêter (' + liste.length + ' sur ' + total + ')';
      if (liste.length < total) return;
      ouvrier.terminate();
      ouvrier = null;
      bouton.textContent = 'Mesurer mes réglages';
    };
    ouvrier.postMessage({ difficulte: cle, niveau: niveau, graine: Math.floor(Math.random() * 1e6), nombre: total, reglages: reglagesDe(cle), aide: aideDe(cle) });
  });
  function copier(bouton, texte) {
    var titre = bouton.textContent, zoneTexte = $('texteReglages');
    function repli() {
      zoneTexte.hidden = false;
      zoneTexte.value = texte;
      zoneTexte.select();
      zoneTexte.scrollIntoView({ block: 'center' });
      bouton.textContent = 'Copie le texte affiché';
    }
    try { navigator.clipboard.writeText(texte).then(function () { bouton.textContent = 'Copié'; }, repli); } catch (e) { repli(); }
    setTimeout(function () { bouton.textContent = titre; }, 2500);
  }
  function texteCommandes(cle) {
    var l = mesPartiesDe(cle), noms = { secousses: 'table secouée', tilts: 'tilt', tilt: 'appuis pendant un tilt', fete: 'fêtes passées', coupes: 'appuis coupés par le téléphone', bandeau: 'appuis dans le bandeau du haut', remous: 'billes débloquées par un remous' };
    return 'Commandes : ' + Object.keys(noms).map(function (k) {
      return noms[k] + ' ' + l.reduce(function (s, x) { return s + (x.mesures[k] || 0); }, 0);
    }).join(', ') + '.' + ['gauche', 'droit'].map(function (nom, i) {
      var c = [0, 0, 0, 0];
      l.forEach(function (x) { ((x.mesures.cotes || [])[i] || []).forEach(function (v, k) { c[k] += v; }); });
      return c[0] ? '\nBatteur ' + nom + ' : ' + c[0] + ' appuis, reçus en ' + nombre(Math.round(c[1] / c[0])) + ' ms, ' + c[2] + ' au ras du bord, ' + c[3] + ' coupés.' : '';
    }).join('');
  }
  function texteReglages(cle) {
    var r = reglagesDe(cle);
    return 'Abysses v3.16, ' + F.DIFFICULTES[cle].nom + ' : ' + Object.keys(F.BORNES).map(function (k) { return k + ' ' + nombre(r[k]); }).join(', ');
  }
  $('copier').addEventListener('click', function () { copier(this, texteReglages(partie.cle)); });
  $('copierMesures').addEventListener('click', function () {
    var c = colonnes();
    dessinerMesures();
    copier(this, texteReglages($('mesureNiveau').value) + '\nRobot : ' + $('niveau').value + '\nMesure | robot origine | robot mes réglages | moi\n' + LIGNES.map(function (l) {
      return l[0] + ' | ' + c.map(function (s) { return s && s.n ? l[1](s) : '-'; }).join(' | ');
    }).join('\n') + '\n' + $('appareil').textContent + '\n' + texteCommandes($('mesureNiveau').value));
  });
  /** Mesures du joueur seul, sans les lignes vides, pour tenir dans un code à scanner. */
  function texteCourt() {
    var cle = $('mesureNiveau').value, s = colonnes()[2], q = relief ? relief.qualite() : null;
    dessinerMesures();
    return texteReglages(cle) + '\n' + LIGNES.map(function (l) { return [l[0], s && s.n ? l[1](s) : '-']; }).filter(function (l) { return l[1] !== '-'; }).map(function (l) { return l.join(' : '); }).join('\n') + '\n' + $('appareil').textContent + '\n' + texteCommandes(cle) +
      '\nÉcran ' + window.innerWidth + ' x ' + window.innerHeight + ' (x' + nombre(window.devicePixelRatio || 1) + '), vue ' + (etat.vue === '3d' ? 'relief' : 'à plat') + (q ? ', finesse ' + q.niveau + ', ' + nombre(q.points) + ' points' : '') + ', ' + (/Chrome\/\d+/.exec(navigator.userAgent) || ['navigateur inconnu'])[0] + (window.TVBro ? ', TV Bro' : '');
  }
  $('codeMesures').addEventListener('click', function () {
    var bouton = this;
    window.Partage.code($('codeImage'), texteCourt()).then(function () {
      $('codeQR').hidden = false;
      $('codeQR').scrollIntoView({ block: 'center' });
    }, function () { bouton.textContent = 'Code impossible ici'; });
  });
  $('effacer').addEventListener('click', function () {
    var cle = $('mesureNiveau').value;
    if (this.dataset.sur !== cle) {
      this.dataset.sur = cle;
      this.textContent = 'Effacer pour de bon ?';
      return;
    }
    delete mesParties()[cle];
    this.dataset.sur = '';
    this.textContent = 'Effacer mes parties';
    garder();
    dessinerMesures();
  });

  // Rendu en relief, ou dessin à plat si l'appareil ne le permet pas
  var scene = $('scene'), plat = F.creerDessin($('table'), scene), dessin = plat, relief = null;
  function choisirVue(v) {
    if (v === '3d' && !relief) {
      try {
        relief = F.creerDessin3D($('table3d'), scene, plat, etat.qualite);
      } catch (e) {
        relief = null;
        v = '2d';
      }
    }
    etat.vue = v;
    dessin = v === '3d' ? relief : plat;
    $('table').hidden = v === '3d';
    $('table3d').hidden = v !== '3d';
    var c = scene.querySelector('canvas:not([id])');
    if (c) c.hidden = v !== '3d';
    $('vue').textContent = v === '3d' ? 'Vue : relief' : 'Vue : à plat';
  }

  // Annonces : une à la fois, les plus importantes passent devant
  var POIDS = { victoire: 5, tilt: 5, mission: 4, extra: 4, multibille: 5, geyser: 3, defi: 3, alarme: 3, fin: 3, attention: 2, combo: 2, objectif: 1 };
  var DUREES = { mission: 3.4, victoire: 5, tilt: 4, extra: 2.2, multibille: 3, geyser: 1.6, defi: 2 };
  var affichee = { poids: 0, fin: 0 }, file = [];
  // Fêtes : 1 joli coup, 2 mission réussie, 3 kraken vaincu ou cité réveillée
  var fete = null;
  function feter(niveau, a) {
    if (niveau === 1) {
      if (dessin.feter) dessin.feter(1, a.mission);
      return;
    }
    // La grande fête la première fois, une version courte ensuite
    fete = { t: 0, duree: a.dejaVue ? 1.2 : niveau === 3 ? 5 : 2.2, niveau: niveau, points: a.points, nom: a.titre, titre: a.mission === 5 ? 'YS EST RÉVEILLÉE' : a.id === 'kraken' ? 'KRAKEN VAINCU' : 'MISSION RÉUSSIE' };
    if (dessin.feter) dessin.feter(niveau, a.mission, fete.duree);
    F.appuyer(jeu, 0, false);
    F.appuyer(jeu, 1, false);
    $('feteTitre').textContent = fete.titre;
    $('feteNom').textContent = (a.id === 'kraken' ? '' : a.titre) + (a.nouvelle ? (a.id === 'kraken' ? '' : ' · ') + 'Nouvelle page du carnet' : '');
    $('fetePoints').textContent = '';
    $('fete').className = 'niveau' + niveau;
    $('feteReste').style.animationDuration = fete.duree + 's';
    $('fete').hidden = false;
    $('annonce').classList.remove('vu');
    affichee = { poids: 0, fin: 0 };
    if (ecran === 'jeu' && navigator.vibrate) navigator.vibrate(niveau === 3 ? [120, 60, 120, 60, 120, 60, 500] : [80, 50, 80, 50, 260]);
  }
  /** Avance la fête. Renvoie la vitesse du jeu : 0 pendant la fête, puis reprise en douceur. */
  function avancerFete(dt) {
    if (!fete) return 1;
    fete.t += dt;
    var u = Math.min(1, fete.t / (fete.duree * 0.55));
    $('fetePoints').textContent = '+' + nombre(Math.round(fete.points * u / 100) * 100);
    if (fete.t < fete.duree) return 0;
    $('fete').hidden = true;
    if (partie.proposition) {
      proposer();
      fete.t = fete.duree;
      return 0;
    }
    var reprise = (fete.t - fete.duree) / 1.1;
    if (reprise >= 1) {
      fete = null;
      dernierTexte = '';
      return 1;
    }
    return 0.25 + 0.75 * reprise;
  }
  /** Un appui pendant la fête l'abrège, une fois le titre lu. */
  function passerFete() {
    noter('fete');
    if (fete.t > 0.9) fete.t = Math.max(fete.t, fete.duree - 0.05);
  }
  // Choix de la route : deux missions proposées, le jeu attend
  var choixT = 0;
  function proposer() {
    if (!$('choix').hidden) return;
    var q = partie.proposition, e = F.MISSIONS[q.etape];
    $('choixTitre').textContent = 'Étape ' + (q.etape + 1) + ' : ' + e.etape + '. Choisis ta route';
    q.choix.forEach(function (v, i) {
      var m = e.variantes[v];
      $('route' + i).innerHTML = (moi.carnet[m.id] ? '<small>Réussie ' + moi.carnet[m.id] + ' fois</small>' : '<small class="neuve">Nouvelle</small>') + '<b>' + m.nom + '</b><span>' + m.recit + '</span><i>' + (i ? 'Bouton droit' : 'Bouton gauche') + '</i>';
    });
    $('choix').hidden = false;
    touches = {};
    choixT = performance.now();
  }
  function choisirRoute(i) {
    // Un court délai évite un choix involontaire
    if (!partie.proposition || performance.now() - choixT < 450) return;
    $('choix').hidden = true;
    F.choisirMission(partie, i);
    jouerSon('mission');
    touches = {};
    dernierTexte = '';
  }
  function traiterAnnonces(maintenant) {
    partie.annonces.forEach(function (a) {
      if (a.type === 'reussite') {
        if (ecran === 'jeu') {
          moi.carnet[a.id] = (moi.carnet[a.id] || 0) + 1;
          garder();
        }
        feter(a.mission === 3 || a.mission === 5 ? 3 : 2, a);
        jouerSon(a.mission === 3 || a.mission === 5 ? 'triomphe' : 'fanfare');
        return;
      }
      if (a.type === 'combo' && partie.combo >= 3 || a.type === 'extra' || a.type === 'multibille') feter(1, a);
      if (!fete || a.type !== 'mission' && a.type !== 'victoire') jouerSon(a.type);
      var poids = POIDS[a.type] || 1;
      if (poids >= 4) file.push(a);
      else if (maintenant > affichee.fin || poids > affichee.poids) montrer(a, maintenant);
    });
    partie.annonces.length = 0;
    if (file.length && !partie.proposition && !(fete && fete.t < fete.duree) && (maintenant > affichee.fin || affichee.poids < 4)) montrer(file.shift(), maintenant);
    if (maintenant > affichee.fin) {
      affichee.poids = 0;
      $('annonce').classList.remove('vu');
    }
  }
  function montrer(a, maintenant) {
    affichee = { poids: POIDS[a.type] || 1, fin: maintenant + (DUREES[a.type] || 1.3) };
    $('annonceTitre').textContent = a.titre;
    $('annonceTexte').textContent = a.texte;
    $('annonce').classList.add('vu');
  }
  function traiterEvenements() {
    var dernierMur = 0;
    jeu.evts.forEach(function (e) {
      if (e.type === 'mur') dernierMur = Math.max(dernierMur, e.force);
      else jouerSon(e.type, e.force);
      dessin.reagir(e, e.gain ? '+' + nombre(e.gain) : '', e.gain >= 2000);
      if (e.type === 'cible' && navigator.vibrate && ecran === 'jeu') navigator.vibrate(12);
    });
    if (dernierMur > 0.08) jouerSon('mur', dernierMur);
    jeu.evts.length = 0;
  }
  function ecrire(id, texte) { if ($(id).textContent !== texte) $(id).textContent = texte; }
  function afficherEtat() {
    var m = partie.m, e = F.MISSIONS[partie.mission], avantFond = partie.mission ? F.MISSIONS[partie.mission - 1].fond : 0, prof = Math.round((avantFond + (e.fond - avantFond) * partie.fait / partie.but) / 10) * 10;
    var titre = partie.ecole ? F.LECONS[partie.lecon].nom : m.nom, suite = partie.fait + '/' + partie.but;
    ecrire('missionNom', titre);
    ecrire('missionBut', (partie.ecole ? 'Réussis' : m.but) + ' : ' + partie.fait + ' sur ' + partie.but);
    if (partie.tilt) {
      titre = 'TILT';
      suite = '';
      montrer({ type: 'tilt', titre: 'Tilt', texte: 'Table trop secouée : batteurs coupés jusqu\'à la prochaine bille' }, performance.now() / 1000);
    }
    if (partie.defi && !partie.ecole && Math.floor(performance.now() / 1200) % 2) {
      titre = 'DÉFI ' + F.NOMS_BUTS[partie.defi.but];
      suite = Math.ceil(partie.defi.fin - jeu.t) + ' s';
    }
    var retenue = jeu.billes.filter(function (b) { return b.triton; })[0];
    if (retenue) {
      montrer({ type: 'triton', titre: 'Bouton droit !', texte: 'Quand la visée du triton est verte' }, performance.now() / 1000);
      affichee.fin = performance.now() / 1000 + 0.15;
    }
    if (partie.choix) {
      montrer({ type: 'extra', titre: F.TRESORS[partie.choix.n], texte: 'Change avec les batteurs' }, performance.now() / 1000);
      affichee.fin = performance.now() / 1000 + 0.15;
    }
    if (partie.ecole && partie.pret && performance.now() / 1000 > affichee.fin) {
      montrer({ type: 'objectif', titre: F.LECONS[partie.lecon].nom, texte: F.LECONS[partie.lecon].conseil }, performance.now() / 1000);
      affichee.fin = performance.now() / 1000 + 0.3;
    }
    if (fete && fete.t < fete.duree) afficheurFete();
    else afficheur(titre, suite, partie.ecole ? 'ÉCOLE' : nombre(partie.score));
    ecrire('fond', prof ? nombre(prof) + ' m' : 'Surface');
    ecrire('bille', Math.min(partie.bille, partie.total) + '/' + partie.total);
    $('airBarre').style.transform = 'scaleX(' + Math.max(0, partie.oxygene / 100).toFixed(3) + ')';
    $('air').classList.toggle('bas', partie.oxygene < 25);
    $('lancer').hidden = !(ecran === 'jeu' && partie.pret && !pause);
    if (charge) $('force').style.transform = 'scaleX(' + (performance.now() - charge < 180 ? 0 : 1 - niveauCharge()).toFixed(3) + ')';
    else $('force').style.transform = 'scaleX(0)';
  }
  // Afficheur à points
  var dmd = $('dmd'), petit = document.createElement('canvas'), pg = petit.getContext('2d', { willReadFrequently: true }), dernierTexte = '';
  petit.width = 150;
  petit.height = 29;
  function afficheur(titre, suite, score) {
    var cle = titre + suite + score + dmd.clientWidth;
    if (cle === dernierTexte) return;
    dernierTexte = cle;
    pg.fillStyle = '#000';
    pg.fillRect(0, 0, 150, 29);
    pg.fillStyle = '#fff';
    pg.textBaseline = 'alphabetic';
    pg.font = '700 10px Arial,sans-serif';
    pg.textAlign = 'right';
    pg.fillText(suite, 149, 10);
    pg.textAlign = 'left';
    pg.fillText(titre, 1, 10, 122);
    pg.font = '900 17px Arial,sans-serif';
    pg.textAlign = 'center';
    pg.fillText(score, 75, 27, 146);
    allumerPoints();
  }
  // Teintes des points : éteint, moyen, allumé
  var TEINTES = [[43, 21, 8], [176, 88, 13], [255, 165, 42]], grille = document.createElement('canvas');
  /** Points allumés : la petite image est agrandie d'un coup, puis recouverte d'une grille préparée d'avance. */
  function allumerPoints() {
    var c = Math.max(2, Math.min(6, Math.round(dmd.clientWidth * Math.min(2, window.devicePixelRatio || 1) / 150))), g = dmd.getContext('2d'), im = pg.getImageData(0, 0, 150, 29), d = im.data, i, t;
    if (dmd.width !== 150 * c) {
      dmd.width = grille.width = 150 * c;
      dmd.height = grille.height = 29 * c;
      var q = grille.getContext('2d');
      q.fillStyle = '#140a06';
      for (i = 0; i < 150; i++) q.fillRect(i * c, 0, Math.max(1, c * 0.2), 29 * c);
      for (i = 0; i < 29; i++) q.fillRect(0, i * c, 150 * c, Math.max(1, c * 0.2));
    }
    for (i = 0; i < d.length; i += 4) {
      t = TEINTES[d[i] > 150 ? 2 : d[i] > 70 ? 1 : 0];
      d[i] = t[0];
      d[i + 1] = t[1];
      d[i + 2] = t[2];
    }
    pg.putImageData(im, 0, 0);
    g.imageSmoothingEnabled = false;
    g.drawImage(petit, 0, 0, dmd.width, dmd.height);
    g.drawImage(grille, 0, 0);
  }
  function afficheurFete() {
    var t = fete.t, i, inverse = !calme && t < fete.duree * 0.5 && Math.floor(t * 5) % 2;
    pg.fillStyle = '#000';
    pg.fillRect(0, 0, 150, 29);
    // Rayons qui tournent derrière le texte
    for (i = 0; i < 14; i++) {
      var a = i * Math.PI / 7 + (calme ? 0 : t * 1.6);
      pg.beginPath();
      pg.moveTo(75, 14);
      pg.lineTo(75 + 110 * Math.cos(a), 14 + 110 * Math.sin(a));
      pg.lineTo(75 + 110 * Math.cos(a + 0.2), 14 + 110 * Math.sin(a + 0.2));
      pg.fillStyle = '#666';
      pg.fill();
    }
    pg.fillStyle = inverse ? '#fff' : '#000';
    pg.fillRect(4, 5, 142, 19);
    pg.fillStyle = inverse ? '#000' : '#fff';
    pg.textAlign = 'center';
    pg.textBaseline = 'alphabetic';
    pg.font = '900 14px Arial,sans-serif';
    pg.fillText(Math.floor(t * 1.4) % 2 ? '+' + nombre(fete.points) : fete.titre, 75, 20, 138);
    dernierTexte = '';
    allumerPoints();
  }
  var avant = 0, reste = 0, attenteRobot = 0, brut = 0, derniereAffiche = 0, calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function image(maintenant) {
    requestAnimationFrame(image);
    lireManette();
    var dt = Math.min(0.05, (maintenant - avant) / 1000);
    avant = maintenant;
    if (ecran === 'accueil' || ecran === 'fin') {
      if (maintenant - derniereAffiche > 33) {
        derniereAffiche = maintenant;
        dessin.affiche($('affiche'), calme ? 0 : maintenant / 1000, ecran === 'fin' && partie.victoires > 0);
      }
      return;
    }
    if (pause) {
      brut = 0;
      return;
    }
    if (brut && maintenant - brut < 500) {
      images.n++;
      images.somme += (maintenant - brut) / 1000;
      if (maintenant - brut > 25) images.lentes++;
    }
    brut = maintenant;
    reste += dt * partie.vitesse * avancerFete(dt);
    while (reste >= F.PAS) {
      reste -= F.PAS;
      if (partie.proposition) {
        reste = 0;
        break;
      }
      if (robot) {
        attenteRobot = partie.pret ? attenteRobot + F.PAS : 0;
        if (attenteRobot > 0.8) F.lancerBille(partie, 0.86 + 0.2 * Math.random());
        robot.priorites = F.priorites(partie);
        F.jouerRobot(robot);
      }
      F.avancer(partie, F.PAS);
    }
    traiterEvenements();
    traiterAnnonces(maintenant / 1000);
    traces = jeu.billes.map(function (b) {
      var q = traces.filter(function (x) { return x.b === b; })[0] || { b: b, pts: [] };
      q.pts.push([b.x, b.y]);
      if (q.pts.length > 11) q.pts.shift();
      return q;
    });
    secousse = Math.max(0, secousse - dt);
    if (partie.enJeu && !robot) majTouches();
    afficherEtat();
    dessin.dessiner(partie, traces, maintenant / 1000, dt, secousse);
    // L'appareil ne suit pas en relief : on garde le niveau trouvé, et on passe à plat en dernier recours
    if (dessin === relief) {
      var q = relief.qualite().niveau;
      if (q !== (etat.qualite === undefined ? 3 : etat.qualite)) {
        etat.qualite = q;
        garder();
      }
      if (relief.trop && !fete) {
        relief.trop = false;
        choisirVue('2d');
        dessin.tailler(partie);
        dessin.dessiner(partie, [], maintenant / 1000, dt, 0);
        garder();
        montrer({ type: 'extra', titre: 'Vue allégée', texte: 'Ta tablette suit mieux ainsi. Vue en relief dans le Menu.' }, maintenant / 1000);
      }
    }
    if (appuiT) {
      retards.push(performance.now() - appuiT);
      if (retards.length > 200) retards.shift();
      appuiT = 0;
    }
    // Journal : de quel côté chaque bille est perdue, et après combien de temps
    while (ecran === 'jeu' && billesVues < partie.mesures.billes.length) {
      var perdue = partie.mesures.billes[billesVues++];
      M.souci('bille ' + perdue.cote, Math.round(perdue.duree) + ' s');
    }
    if (partie.finie) {
      if (ecran === 'jeu') terminer();
      else demarrer(partie.cle, 'demo');
    }
  }
  demarrer('plongeur', 'accueil');
  majSon();
  new ResizeObserver(function () { dessin.tailler(partie); }).observe(scene);
  choisirVue(etat.vue);
  dessin.tailler(partie);
  $('vue').addEventListener('click', function () {
    choisirVue(etat.vue === '3d' ? '2d' : '3d');
    if (dessin === relief) relief.remonter();
    dessin.tailler(partie);
    dessin.dessiner(partie, [], 0, 0.016, 0);
    garder();
  });
  $('aide').addEventListener('change', function () {
    moi.aideFixe[partie.cle] = this.value === '' ? null : +this.value;
    garder();
  });
  F.vue = function () { return partie; };
  F.rendu = function () { return dessin.qualite ? dessin.qualite() : null; };
  requestAnimationFrame(image);
  var avecRobot = false;
  try { avecRobot = sessionStorage.getItem('mj-robot') === 'oui'; } catch (e) { avecRobot = false; }
  if (!avecRobot) donnerAnciens().then(choisirJoueur);
})();
