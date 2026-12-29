/**
 * synchro - v1.2 - 29/12/2026
 * Avancement et journal communs à tous les appareils de la famille, par un service relié à un classeur Google.
 * - Rien ne part tant que l'appareil n'est pas relié avec le code famille, qui n'est écrit dans aucune page.
 * - Tout marche sans réseau : l'envoi des parties attend le prochain passage par « Mes jeux ». Le journal, lui, part aussi pendant le jeu (manette.js).
 * - Deux appareils ont avancé chacun de leur côté : les deux progressions sont réunies, rien n'est effacé.
 * - Le robot n'envoie rien.
 */
window.Synchro = (function () {
  var ADRESSE = 'https://script.google.com/macros/s/AKfycbz-KnSw1l0hOMCbMUlDCjwsv4bjJ86luDhUSiqTq1iOVr2_y97Hf-j3p6W1C9OAQKxF/exec', CLE = 'mj-partage', JOURNAL = 'journal-jeux', DELAI = 15000;
  // Un jeu par ligne : où il range ses sauvegardes, et les champs qui ne suivent pas la règle générale.
  // Fichier attendu : { version: 2, emplacements: { joueur: { modifie, … } } }. Un jeu se partage quand actif vaut true.
  var JEUX = {
    'orbite-zero': {
      actif: true, cle: 'orbite-zero:sauvegardes',
      somme: /^(credits|fragments|incursion\.(donnees|parties|victoires)|stats\.(?!meilleurMult).*)$/,
      recent: /^(nom|partie|difficulte|illimite|avantIllimite|coque|modulesEquipes|arme|secondaires|capacite|incursion\.(partie|jour|menaceChoisie|departChoisi))$/,
      petit: /^missions\.[^.]+\.temps$/
    },
    'super-pain-d-epices': {
      actif: false, cle: 'super-pain-d-epices:sauvegardes', somme: /^$/, petit: /^$/,
      recent: /^(nom|partie|difficulte|skin|reprise|passages\..*|niveaux\.[^.]+\.(secretsIds|icones))$/
    },
    abysses: { actif: false, cle: 'abysses:sauvegardes', somme: /^carnet\./, petit: /^$/, recent: /^(nom|derniere|aides|aideFixe)$/ }
  };
  var enJeu = false, robot = false, enCours = null, ecrire = Storage.prototype.setItem;
  try { robot = sessionStorage.getItem('mj-robot') === 'oui'; } catch (e) { robot = false; }

  function lire(cle) {
    try { return localStorage.getItem(cle); } catch (e) { return null; }
  }
  function objet(texte) {
    try { return JSON.parse(texte) || null; } catch (e) { return null; }
  }
  function garder(cle, texte) {
    try { ecrire.call(localStorage, cle, texte); } catch (e) { return false; }
    return true;
  }
  function etat() {
    var e = objet(lire(CLE)) || {};
    e.jeux = e.jeux || {};
    return e;
  }
  function changer(f) {
    var e = etat();
    f(e);
    garder(CLE, JSON.stringify(e));
  }

  // Réunir deux parties. b : dernière version commune, s : version en ligne, l : version de cet appareil
  function estObjet(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function egal(a, b) {
    if (a === b) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
    var n = Object.keys(a);
    return n.length === Object.keys(b).length && n.every(function (k) { return Object.prototype.hasOwnProperty.call(b, k) && egal(a[k], b[k]); });
  }
  function reunir(b, s, l, chemin, r, recent) {
    var x, seuls;
    // Un compteur s'additionne même à égalité : +10 ici et +10 ailleurs font +20
    if (typeof s === 'number' && typeof l === 'number' && typeof b === 'number' && r.somme.test(chemin)) return Math.max(0, s + l - b);
    if (egal(s, l)) return s;
    if (b !== undefined && egal(b, l)) return s;
    if (b !== undefined && egal(b, s)) return l;
    if (r.recent.test(chemin) || s === null || l === null || typeof s !== typeof l) return recent ? l : s;
    if (Array.isArray(s) && Array.isArray(l)) {
      if (typeof (s.length ? s[0] : l[0]) === 'boolean') return (s.length > l.length ? s : l).map(function (v, i) { return !!s[i] || !!l[i]; });
      b = Array.isArray(b) ? b : [];
      seuls = l.filter(function (v) { return s.indexOf(v) < 0 && b.indexOf(v) < 0; });
      return s.filter(function (v) { return l.indexOf(v) >= 0 || b.indexOf(v) < 0; }).concat(seuls);
    }
    if (estObjet(s) && estObjet(l)) {
      x = {};
      b = estObjet(b) ? b : {};
      Object.keys(s).concat(Object.keys(l)).forEach(function (k) {
        if (k in x) return;
        if (!(k in l)) { if (!(k in b) || !egal(b[k], s[k])) x[k] = s[k]; }
        else if (!(k in s)) { if (!(k in b) || !egal(b[k], l[k])) x[k] = l[k]; }
        else x[k] = reunir(b[k], s[k], l[k], chemin ? chemin + '.' + k : k, r, recent);
      });
      return x;
    }
    if (typeof s === 'number') {
      if (r.petit.test(chemin) && s > 0 && l > 0) return Math.min(s, l);
      return Math.max(s, l);
    }
    if (typeof s === 'boolean') return s || l;
    return recent ? l : s;
  }
  function niveauxFinis(p) { return Object.keys(p && p.niveaux || {}).filter(function (k) { return p.niveaux[k].fini; }); }
  /** La place a été vidée puis reprise par quelqu'un d'autre. */
  function repartie(p, b) { return !!b && niveauxFinis(b).some(function (k) { return niveauxFinis(p).indexOf(k) < 0; }); }
  /** note.ecarte : une des deux versions n'a pas pu être réunie, l'appelant doit l'archiver. */
  function reunirPlace(b, s, l, r, note) {
    var recent = String(l.modifie || '') > String(s.modifie || ''), x;
    if (egal(s, l) || b && egal(b, l)) return s;
    if (b && egal(b, s)) return l;
    if (!s.modifie || !l.modifie) return s.modifie ? s : l;
    if (repartie(s, b) || repartie(l, b)) {
      note.ecarte = true;
      return recent ? l : s;
    }
    x = reunir(b || undefined, s, l, '', r, recent);
    x.modifie = recent ? l.modifie : s.modifie;
    if (!!s.illimite !== !!l.illimite || x.illimite) {
      var source = recent ? l : s;
      ['credits', 'fragments', 'illimite', 'avantIllimite'].forEach(function (k) {
        if (k in source) x[k] = source[k];
        else delete x[k];
      });
    }
    return x;
  }
  /**
   * Réunit deux fichiers de sauvegarde, joueur par joueur. Sans version commune (premier lien), le meilleur des deux est gardé.
   * @return {{donnees: Object, ecarte: boolean}}
   */
  function fusionner(jeu, base, enLigne, ici) {
    var r = JEUX[jeu], x = {}, s = enLigne.emplacements || {}, l = ici.emplacements || {}, b = base && base.emplacements || {}, note = { ecarte: false };
    Object.keys(enLigne).forEach(function (k) { x[k] = enLigne[k]; });
    x.emplacements = {};
    Object.keys(s).concat(Object.keys(l)).forEach(function (id) {
      x.emplacements[id] = s[id] && l[id] ? reunirPlace(b[id], s[id], l[id], r, note) : s[id] || l[id];
    });
    return { donnees: x, ecarte: note.ecarte };
  }

  function gere(jeu) { return !!JEUX[jeu] && JEUX[jeu].actif; }

  // Échanges
  function demander(corps, options) {
    var arret = window.AbortController ? new AbortController() : null, fin = setTimeout(function () { if (arret) arret.abort(); }, DELAI), e = etat();
    corps.code = corps.code || e.code;
    corps.appareil = corps.appareil || e.appareil;
    return fetch(ADRESSE, { method: 'POST', body: JSON.stringify(corps), credentials: 'omit', keepalive: !!(options && options.vite), signal: arret ? arret.signal : undefined }).then(function (r) { return r.json(); }).then(function (r) {
      clearTimeout(fin);
      if (r.erreur) throw new Error(r.erreur);
      return r;
    }, function () {
      clearTimeout(fin);
      throw new Error('reseau');
    });
  }
  function numeroEnvoi() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36); }
  function resumer(jeu, texte) {
    var o = objet(texte), l = o && o.emplacements || {};
    return Object.keys(l).filter(function (id) { return l[id].modifie; }).map(function (id) { return (l[id].nom || id) + (l[id].partie ? ' (' + l[id].partie + ')' : '') + ' : ' + niveauxFinis(l[id]).length + ' niveaux'; }).join(', ');
  }
  /** Prépare un envoi et le note, pour le reconnaître si la réponse se perd en route. */
  function preparer(jeu, texte, base, complet, rev, avant) {
    var n = numeroEnvoi(), d = { rev: rev, donnees: texte, envoi: n, resume: resumer(jeu, texte) };
    if (avant) d.avant = avant;
    changer(function (e) {
      var j = e.jeux[jeu] = e.jeux[jeu] || { rev: 0, base: null, complet: true };
      j.vols = (j.vols || []).concat({ envoi: n, base: base, complet: complet }).slice(-3);
    });
    return d;
  }
  function ancienne(texte) {
    var o = objet(texte);
    return !!o && o.version !== 2;
  }
  function premiereDemande(jeu) {
    var j = etat().jeux[jeu], ici = lire(JEUX[jeu].cle);
    // Sauvegarde d'une ancienne version : le jeu doit d'abord être ouvert une fois pour la convertir
    if (ancienne(ici)) {
      changer(function (e) { delete e.jeux[jeu]; });
      return null;
    }
    if (!j || !j.complet || !objet(ici) || j.vols && j.vols.length) return { rev: -1 };
    if (ici !== j.base) return preparer(jeu, ici, ici, true, j.rev);
    return { rev: j.rev };
  }
  /** Traite une réponse. Renvoie l'envoi suivant à faire, ou null. */
  function recevoir(jeu, demande, r, bilan) {
    var suite = null, cle = JEUX[jeu].cle, ici, enLigne, uni, texte, avant = '', neuf;
    if (r.erreur) return null;
    if (r.donnees === undefined) {
      changer(function (e) {
        var j = e.jeux[jeu], v = j && (j.vols || []).filter(function (x) { return x.envoi === demande.envoi; })[0];
        if (r.ecrit && v) {
          j.rev = r.rev;
          j.base = v.base;
          j.complet = v.complet;
          j.vols = [];
        }
      });
      return null;
    }
    ici = lire(cle);
    if (ancienne(ici)) return null;
    enLigne = r.donnees || null;
    changer(function (e) {
      var j = e.jeux[jeu], v;
      neuf = !j || !j.rev && !j.base;
      j = e.jeux[jeu] = j || { rev: 0, base: null, complet: true };
      v = (j.vols || []).filter(function (x) { return r.envois.indexOf(x.envoi) >= 0; }).pop();
      if (v) j.base = v.base;
      j.vols = [];
      if (enLigne === null) uni = ici;
      else if (ici === null || ici === enLigne) uni = enLigne;
      else if (!objet(ici)) uni = enLigne;
      else {
        texte = fusionner(jeu, objet(j.base), objet(enLigne), objet(ici));
        uni = egal(texte.donnees, objet(enLigne)) ? enLigne : egal(texte.donnees, objet(ici)) ? ici : JSON.stringify(texte.donnees);
        if (neuf || texte.ecarte) avant = ici;
      }
      if (uni === null) return;
      j.rev = r.rev;
      if (enJeu) {
        // Tant que la réunion n'est pas acceptée en ligne, l'ancienne base reste valable
        if (uni === enLigne) j.base = ici;
        j.complet = uni === enLigne && uni === ici;
        if (uni !== ici) bilan.recharger = true;
      } else {
        j.base = enLigne;
        j.complet = true;
        if (uni !== ici) {
          garder(cle, uni);
          bilan.change = true;
        }
      }
    });
    if (uni !== null && uni !== enLigne) suite = preparer(jeu, uni, enJeu ? ici : uni, !enJeu || uni === ici, r.rev, avant);
    else if (avant) suite = { rev: r.rev, avant: avant };
    return suite;
  }
  function journalAEnvoyer() {
    var tout = objet(lire(JOURNAL)) || {}, vus = etat().journalVus || {}, l = [], signes = {};
    Object.keys(tout).forEach(function (jeu) {
      (tout[jeu].parties || []).forEach(function (p) {
        var cle = jeu + ' ' + p.date, signe = Math.round(p.duree) + '/' + (p.resultats || []).length + '/' + p.erreurs.length;
        if (vus[cle] === signe) signes[cle] = signe;
        else l.push({ cle: cle, signe: signe, date: p.date, jeu: tout[jeu].nom || jeu, duree: p.duree, fluidite: p.temps ? 1000 * p.images / p.temps : '', retard: p.images ? 100 * p.lentes / p.images : '', saccades: p.longues, delai: p.appuis ? p.delais / p.appuis : '', coupures: p.coupures, resultats: (p.joueur ? p.joueur + ' : ' : '') + (p.resultats || []).join(' / '), erreurs: p.erreurs.join(' / '), ecran: p.ecran, manettes: p.manettes.join(' / '), robot: !!p.robot });
      });
    });
    // 40 lignes par envoi : le reste part la fois suivante
    l = l.slice(0, 40);
    l.forEach(function (x) { signes[x.cle] = x.signe; });
    return { lignes: l, signes: signes };
  }
  function echanger(jeux, options, bilan, tour) {
    var corps = { jeux: jeux }, j = null;
    if (options.journal && !tour) {
      j = journalAEnvoyer();
      if (j.lignes.length) corps.journal = j.lignes;
      if (options.lireJournal) corps.lireJournal = true;
    }
    return demander(corps).then(function (r) {
      var suite = {}, reste = false;
      if (j) changer(function (e) { e.journalVus = j.signes; });
      if (r.journal) bilan.journal = r.journal;
      Object.keys(r.jeux).forEach(function (jeu) {
        var s = recevoir(jeu, jeux[jeu], r.jeux[jeu], bilan);
        if (s) {
          suite[jeu] = s;
          reste = true;
        }
      });
      if (reste && tour < 5) return echanger(suite, options, bilan, tour + 1);
      changer(function (e) {
        // Journal seul : les parties n'ont pas été comparées, le prochain jeu doit encore chercher la dernière
        if (Object.keys(jeux).length) e.dernier = Date.now();
        e.actifs = {};
        Object.keys(JEUX).filter(gere).forEach(function (k) { e.actifs[k] = JEUX[k].cle; });
        delete e.refus;
      });
      bilan.ok = !reste;
      return bilan;
    });
  }
  /**
   * Met tout à jour dans les deux sens. Une seule mise à jour à la fois.
   * @param {Object} options { jeux: noms, journal, lireJournal }
   * @return {Promise<Object>} { ok, change, recharger, journal, erreur } ; jamais en échec
   */
  function synchroniser(options) {
    var bilan = { ok: false, change: false, recharger: false, erreur: '' }, jeux = {};
    options = options || {};
    if (robot || !ADRESSE || !etat().code) return Promise.resolve(bilan);
    if (enCours) return enCours.then(function () { return synchroniser(options); });
    (options.jeux || Object.keys(JEUX)).forEach(function (jeu) {
      var d = gere(jeu) && premiereDemande(jeu);
      if (d) jeux[jeu] = d;
    });
    enCours = echanger(jeux, options, bilan, 0).catch(function (e) {
      bilan.erreur = e.message;
      if (e.message === 'code') changer(function (x) { x.refus = true; });
      return bilan;
    }).then(function (b) {
      if (suivi && lire(JEUX[suivi].cle) !== memoire) b.recharger = true;
      enCours = null;
      return b;
    });
    return enCours;
  }

  /** Relie cet appareil. Le code n'est gardé que s'il est bon. */
  function relier(code, appareil) {
    return demander({ code: code, appareil: appareil, jeux: {} }).then(function () {
      changer(function (e) {
        e.code = code;
        e.appareil = appareil;
        e.jeux = {};
        delete e.refus;
        delete e.journalVus;
      });
      return synchroniser({ journal: true, lireJournal: true });
    });
  }
  /** L'appareil garde sa partie, mais ne l'échange plus. */
  function delier() {
    try { localStorage.removeItem(CLE); } catch (e) { return; }
  }

  // Pendant un jeu : envoi quelques secondes après chaque sauvegarde, et en quittant
  var minuteur = 0, dernierEnvoi = 0;
  function programmer(jeu) {
    clearTimeout(minuteur);
    minuteur = setTimeout(function () {
      dernierEnvoi = Date.now();
      synchroniser({ jeux: [jeu] });
    }, Math.max(3000, dernierEnvoi + 12000 - Date.now()));
  }
  function envoyerVite(jeu) {
    var j = etat().jeux[jeu], ici = lire(JEUX[jeu].cle), d;
    clearTimeout(minuteur);
    if (!j || !j.complet || enCours || !objet(ici) || ancienne(ici) || ici === j.base || j.vols && j.vols.length || ici.length > 40000) return;
    d = {};
    d[jeu] = preparer(jeu, ici, ici, true, j.rev);
    demander({ jeux: d }, { vite: true }).then(function (r) { recevoirVite(jeu, d[jeu], r.jeux[jeu]); }, function () { return null; });
  }
  function recevoirVite(jeu, demande, r) { if (r.ecrit) recevoir(jeu, demande, r, {}); }
  var memoire = null, suivi = '';
  /**
   * À appeler quand le jeu démarre. Il garde sa sauvegarde en mémoire et la réécrit en entier : si une autre fenêtre
   * a avancé entre-temps, seul ce qu'il vient de changer est reporté.
   * @param {string} jeu
   * @param {string} lue Sauvegarde lue par le jeu à son démarrage
   */
  function suivreJeu(jeu, lue) {
    if (enJeu || robot || !gere(jeu)) return;
    enJeu = true;
    suivi = jeu;
    memoire = lue === undefined ? lire(JEUX[jeu].cle) : lue;
    var natif = Storage.prototype.setItem;
    Storage.prototype.setItem = function (cle, valeur) {
      var actuelle, texte = valeur;
      if (cle === JEUX[jeu].cle) {
        actuelle = lire(cle);
        if (actuelle !== memoire && objet(actuelle) && objet(valeur)) texte = JSON.stringify(fusionner(jeu, objet(memoire) || {}, objet(actuelle), objet(valeur)).donnees);
        memoire = String(valeur);
        if (etat().code) programmer(jeu);
      }
      natif.call(this, cle, texte);
    };
    window.addEventListener('pagehide', function () { envoyerVite(jeu); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) envoyerVite(jeu); });
    window.addEventListener('online', function () { programmer(jeu); });
    if (lire(JEUX[jeu].cle) !== (etat().jeux[jeu] || {}).base) programmer(jeu);
  }

  return {
    disponible: function () { return !!ADRESSE; }, etat: etat, occupe: function () { return enCours; }, gere: gere,
    synchroniser: synchroniser, relier: relier, delier: delier, suivreJeu: suivreJeu, fusionner: fusionner
  };
})();
