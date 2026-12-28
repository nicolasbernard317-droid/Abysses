/**
 * 7_Regles - v3.10 - 26/12/2026
 * Scénario « Abysses, le signal d'Ys » : missions, oxygène, combos, billes, difficultés. Aucun affichage.
 */
(function (racine) {
  var F = racine.Flipper = racine.Flipper || {};
  F.versions = F.versions || {};
  F.versions.regles = '3.10';
  F.DIFFICULTES = {
    mousse: { nom: 'Mousse', rang: 0, triton: 3, sansTilt: true, style: 'pose', billes: 4, sauvetage: 15, aide: 3, conso: 0.9, resume: '4 billes, l\'aide s\'efface peu à peu' },
    plongeur: { nom: 'Plongeur', rang: 1, triton: 2.4, sansTilt: true, style: 'equilibre', billes: 3, sauvetage: 14, aide: 1, conso: 1.4, resume: '3 billes, le vrai défi' },
    abysses: { nom: 'Abysses', rang: 2, triton: 1.7, style: 'nerveux', billes: 3, sauvetage: 7, aide: 0, conso: 2.8, severe: true, resume: '3 billes, table nerveuse, peu d\'air' }
  };
  var TIRS = ['rampeG', 'rampeD', 'orbiteG', 'orbiteD', 'cibles'];
  /**
   * Six étapes, trois missions par étape. n = objectif en Mousse, Plongeur, Abysses.
   * type : compte (n'importe quel tir allumé), alterne (un côté puis l'autre), chacun (tous une fois),
   * suite (dans l'ordre), eclair (la lumière se déplace), maree (le total redescend avec le temps), porte (triton).
   */
  F.MISSIONS = [
    { etape: 'Signal', fond: 200, variantes: [
      { id: 'signal', nom: 'Capter le signal', but: 'Tirs', type: 'compte', buts: TIRS.concat('cite'), n: [2, 3, 4], recit: 'Une cloche sonne sous la mer. Réussis n\'importe quel tir fléché.' },
      { id: 'meduses', nom: 'Réveiller les méduses', but: 'Méduses', type: 'compte', buts: ['bumpers'], aides: ['orbiteG', 'orbiteD'], n: [12, 18, 24], maelstrom: 1, recit: 'Fais rebondir la bille sur les trois méduses du haut.' },
      { id: 'luciole', nom: 'Suivre la luciole', but: 'Lueurs', type: 'eclair', buts: TIRS, n: [2, 3, 4], delai: [16, 13, 10], recit: 'Une lueur saute de tir en tir. Touche-la avant qu\'elle file !' }
    ] },
    { etape: 'Raies', fond: 1000, variantes: [
      { id: 'raies', nom: 'Suivre les raies', but: 'Rampes', type: 'compte', buts: ['rampeG', 'rampeD'], n: [2, 2, 4], recit: 'Un banc de raies connaît la route. Prends les rampes.' },
      { id: 'baleines', nom: 'Le chant des baleines', but: 'Couplets', type: 'alterne', buts: ['rampeG', 'rampeD'], n: [2, 3, 4], recit: 'Deux baleines se répondent. Une rampe, puis l\'autre.' },
      { id: 'carte', nom: 'Dresser la carte', but: 'Relevés', type: 'chacun', buts: ['rampeG', 'rampeD', 'orbiteG', 'orbiteD'], n: [3, 4, 4], recit: 'Explore chaque passage : un tir éteint sa flèche.' }
    ] },
    { etape: 'Balises', fond: 4000, variantes: [
      { id: 'balises', nom: 'Allumer les balises', but: 'Orbites', type: 'compte', buts: ['orbiteG', 'orbiteD'], n: [3, 3, 5], recit: 'La lumière s\'éteint. Fais le tour par les orbites.' },
      { id: 'phare', nom: 'Le tour du phare', but: 'Tours', type: 'alterne', buts: ['orbiteG', 'orbiteD'], n: [2, 3, 4], recit: 'Le faisceau tourne : une orbite, puis l\'autre.' },
      { id: 'turbine', nom: 'Relancer la turbine', but: 'Tours', type: 'compte', buts: ['tourniquet'], aides: ['orbiteD'], n: [30, 40, 60], recit: 'Fais tourner la barrière de l\'orbite droite. Plus tu tires fort, plus elle tourne.' }
    ] },
    { etape: 'Kraken', fond: 6000, billes: 2, aimant: true, variantes: [
      { id: 'kraken', nom: 'Affronter le kraken', but: 'Tentacules', type: 'compte', buts: ['cibles'], saisie: true, n: [5, 6, 9], recit: 'Frappe ses tentacules, ou jette-lui une bille dans les bras !' },
      { id: 'carapace', nom: 'Briser la carapace', but: 'Plaques', type: 'compte', buts: ['banc'], aides: ['cibles'], n: [2, 2, 3], recit: 'Abats les trois cibles du centre pour arracher une plaque.' },
      { id: 'fuite', nom: 'Semer le kraken', but: 'Fuites', type: 'eclair', buts: TIRS, n: [3, 4, 5], delai: [14, 11, 9], maelstrom: 1, recit: 'Il bouche les passages. File par celui qui reste allumé !' }
    ] },
    { etape: 'Porte', fond: 9000, variantes: [
      { id: 'porte', nom: 'Ouvrir la porte d\'Ys', but: 'Porte', type: 'porte', buts: ['cite'], aides: ['orbiteG'], n: [1, 1, 2], recit: 'Orbite gauche : le triton attrape la bille. Bouton droit quand sa visée est verte.' },
      { id: 'serrures', nom: 'Les trois serrures', but: 'Serrures', type: 'chacun', buts: ['rampeG', 'orbiteG', 'rampeD'], n: [3, 3, 3], recit: 'Deux rampes et l\'orbite gauche : chaque tir ouvre un verrou.' },
      { id: 'cle', nom: 'La clé engloutie', but: 'Étapes', type: 'suite', buts: ['cibles', 'orbiteD', 'rampeD'], n: [3, 3, 3], recit: 'Trois tirs dans l\'ordre. Suis la flèche allumée.' }
    ] },
    { etape: 'Ys', fond: 11000, billes: 3, variantes: [
      { id: 'ys', nom: 'Réveiller Ys', but: 'Cloches', type: 'compte', buts: ['rampeG', 'rampeD', 'orbiteG', 'orbiteD', 'cite'], n: [8, 8, 12], recit: 'Fais sonner toutes les cloches !' },
      { id: 'maree', nom: 'La grande marée', but: 'Digues', type: 'maree', buts: TIRS, n: [6, 7, 8], delai: [10, 9, 7], maelstrom: -1, recit: 'Chaque tir monte une digue, mais la mer les ronge. Ne ralentis pas !' },
      { id: 'carillon', nom: 'Le carillon d\'Ys', but: 'Cloches', type: 'chacun', buts: TIRS, n: [5, 5, 5], recit: 'Cinq cloches, cinq tirs différents. Fais-les toutes sonner.' }
    ] }
  ];
  F.NOMS_BUTS = { rampeG: 'rampe gauche', rampeD: 'rampe droite', orbiteG: 'orbite gauche', orbiteD: 'orbite droite', cibles: 'cibles du centre', cite: 'porte d\'Ys' };
  F.TOUTES = F.MISSIONS.reduce(function (l, e) { return l.concat(e.variantes); }, []);
  // Tir chargé par un couloir de retour, collier de perles, multibille du naufrage
  F.BONUS = { charge: 8, perles: 6, collier: 25000, naufrages: 3 };
  // Défis éclair : lancés quand les trois cibles du centre tombent
  F.DEFI = { duree: 20, valeur: 40000, plancher: 10000 };
  /** Aide au débutant : quatre crans, de 0 (aucune) à 3. Le jeu ralentit, pardonne plus et sauve davantage. */
  F.AIDES = [
    { nom: 'Sans aide', vitesse: 1, courant: 0, sauvetage: 0, centre: 0, exigence: 1 },
    { nom: 'Légère', vitesse: 0.96, courant: 0.35, sauvetage: 3, centre: 0, exigence: 0.9 },
    { nom: 'Moyenne', vitesse: 0.91, courant: 0.7, sauvetage: 7, centre: 1, exigence: 0.75 },
    { nom: 'Forte', vitesse: 0.86, courant: 1, sauvetage: 12, centre: 2, exigence: 0.6 }
  ];
  /** Nouveau cran d'aide après une partie : on l'enlève quand le joueur avance, on la rend quand il bloque. */
  F.ajusterAide = function (cle, aide, partie) {
    var max = cle === 'abysses' ? 0 : 3;
    if (partie.victoires || partie.missionMax >= 4) aide--;
    else if (partie.missionMax <= 1) aide++;
    return Math.max(0, Math.min(max, aide));
  };
  /** École : les tirs à apprendre, du plus simple au plus fin. pos = endroit du batteur où frapper. */
  F.LECONS = [
    { but: 'cibles', bat: 1, pos: 0.48, nom: 'Les cibles', conseil: 'Bouton droit, quand la bille est au milieu du batteur.' },
    { but: 'rampeG', bat: 1, pos: 0.74, nom: 'La rampe gauche', conseil: 'Bouton droit, aux trois quarts du batteur.' },
    { but: 'rampeD', bat: 0, pos: 0.74, nom: 'La rampe droite', conseil: 'Bouton gauche, aux trois quarts du batteur.' },
    { but: 'orbiteG', bat: 1, pos: 0.87, nom: 'L\'orbite gauche', conseil: 'Bouton droit, presque au bout du batteur.' },
    { but: 'orbiteD', bat: 0, pos: 0.87, nom: 'L\'orbite droite', conseil: 'Bouton gauche, presque au bout du batteur.' },
    { but: 'cite', bat: 2, pos: 0.5, nom: 'La porte d\'Ys', conseil: 'Orbite gauche : le triton attrape la bille. Bouton droit quand sa visée est verte.' }
  ];
  F.creerPartie = function (difficulte, alea, options) {
    var o = options || {};
    var d = F.DIFFICULTES[difficulte], jeu = F.creerJeu(F.creerTable(), Object.assign({}, F.REGLAGES[d.style], o.reglages)), cran = o.aide === undefined || o.aide === null ? d.aide : o.aide, aide = F.AIDES[cran];
    jeu.r.exigence *= aide.exigence;
    jeu.courant = aide.courant;
    jeu.garde = true;
    var p = {
      cle: difficulte, d: d, jeu: jeu, alea: alea || Math.random, score: 0, bille: 1, total: d.billes, mission: 0, m: null, variante: 0, faites: {}, carnet: o.carnet || {}, interactif: !!o.interactif, proposition: null, defi: null, charge: 0, perles: 0, naufrages: 0, restants: [], eclairT: 0, mareeT: 0, passages: [], missionMax: 0, fait: 0, but: 0, cibles: {}, aides: {},
      oxygene: 100, combo: 1, comboT: -9, comboMax: 1, bonus: 0, multiplicateur: 1, sauve: 0, auto: 0, autoT: 0, pret: true, finie: false,
      adresse: null, adresses: 0, secousses: [], tilt: false, extra: false, victoires: 0, sauvees: 0, asphyxies: 0, alarme: false, enJeu: false, pause: 0, dauphin: true, centre: aide.centre, cran: cran, aide: aide, vitesse: aide.vitesse, sauvetage: d.sauvetage + aide.sauvetage, ecole: !!o.ecole, lecon: 0, reussites: 0, choix: null, annonces: [], suiviFrappes: [null, null],
      mesures: { billes: [], missions: F.MISSIONS.map(function () { return 0; }), finies: F.MISSIONS.map(function () { return 0; }), buts: {}, detail: {}, defis: [0, 0], triton: [0, 0], dauphins: 0, pertes: { gauche: 0, centre: 0, droite: 0 }, frappes: [0, 0, 0] }
    };
    poser(p);
    if (p.ecole) enseigner(p, 0);
    else commencer(p, 0, tirerVariante(p, 0));
    preparerAdresse(p);
    return p;
  };
  function annoncer(p, type, titre, texte) { p.annonces.push({ type: type, titre: titre, texte: texte || '' }); }
  function enseigner(p, n) {
    var l = F.LECONS[n];
    p.lecon = n;
    p.reussites = 0;
    p.mission = 0;
    p.m = F.MISSIONS[0].variantes[0];
    p.but = 3;
    p.jeu.triton = l.but === 'cite' ? 3 : 0;
    p.fait = 0;
    p.cibles = {};
    p.cibles[l.but] = true;
    p.aides = l.but === 'cite' ? { orbiteG: true } : {};
    annoncer(p, 'mission', l.nom, l.conseil);
  }
  F.choisirLecon = enseigner;
  function poser(p) {
    var l = p.jeu.table.lanceur;
    F.ajouterBille(p.jeu, l.x, l.y);
  }
  function preparerAdresse(p) {
    p.adresse = 'haut' + Math.floor(p.alea() * 3);
    p.pret = true;
    p.enJeu = false;
  }
  /** Rang des variantes d'une étape : d'abord les moins jouées dans cette partie, puis dans le carnet. */
  function ordre(p, n) {
    return F.MISSIONS[n].variantes.map(function (m, i) {
      return { i: i, note: 100 * (p.faites[m.id] || 0) + (p.carnet[m.id] ? 10 : 0) + p.alea() };
    }).sort(function (a, b) { return a.note - b.note; }).map(function (x) { return x.i; });
  }
  /** La toute première plongée commence toujours par la mission la plus simple. */
  function tirerVariante(p, n) { return n === 0 && !p.victoires && !Object.keys(p.carnet).length ? 0 : ordre(p, n)[0]; }
  function commencer(p, n, variante) {
    var e = F.MISSIONS[n], m = e.variantes[variante];
    p.mission = n;
    p.variante = variante;
    p.m = m;
    p.proposition = null;
    p.missionMax = Math.max(p.missionMax, n + 1);
    p.fait = 0;
    p.but = m.n[p.d.rang];
    if (m.type === 'compte') p.but += p.victoires * (m.buts[0] === 'bumpers' ? 4 : m.buts[0] === 'tourniquet' ? 10 : 1);
    p.restants = m.buts.slice();
    p.ouverte = false;
    p.mareeT = p.jeu.t;
    p.eclair = null;
    p.jeu.aimant = !!e.aimant;
    p.jeu.maelstrom = m.maelstrom || 0;
    p.jeu.triton = m.type === 'porte' ? p.d.triton : 0;
    eclairer(p);
    p.oxygene = Math.max(p.oxygene, 60);
    if (e.billes) {
      p.auto = Math.max(0, e.billes - p.jeu.billes.length);
      p.autoT = p.jeu.t + 1.5;
      p.sauve = Math.max(p.sauve, p.jeu.t + p.sauvetage + 4);
    }
    annoncer(p, 'mission', m.nom, m.recit);
  }
  /** Allume les flèches utiles selon le type de mission et son avancement. */
  function eclairer(p) {
    var m = p.m, l = m.buts;
    if (m.type === 'alterne') l = [m.buts[p.fait % m.buts.length]];
    if (m.type === 'suite') l = [m.buts[Math.min(p.fait, m.buts.length - 1)]];
    if (m.type === 'chacun') l = p.restants;
    if (m.type === 'porte' && p.ouverte) l = ['cite', 'rampeG'];
    if (m.type === 'eclair') {
      var autres = m.buts.filter(function (b) { return b !== p.eclair; });
      p.eclair = autres[Math.floor(p.alea() * autres.length)];
      p.eclairT = p.jeu.t + m.delai[p.d.rang];
      l = [p.eclair];
    }
    p.cibles = {};
    l.forEach(function (b) { p.cibles[b] = true; });
    p.aides = {};
    (m.aides || []).forEach(function (b) { if (!p.cibles[b]) p.aides[b] = true; });
  }
  /** Missions qui vivent avec le temps : lueur qui se déplace, marée qui descend. */
  function animer(p) {
    var m = p.m, t = p.jeu.t;
    if (m.type === 'eclair' && t > p.eclairT) eclairer(p);
    if (m.type === 'maree' && t - p.mareeT > m.delai[p.d.rang]) {
      p.mareeT = t;
      if (p.fait) {
        p.fait--;
        annoncer(p, 'attention', 'La mer monte', 'Une digue cède : ' + p.fait + ' sur ' + p.but);
      }
    }
    if (p.defi && t > p.defi.fin) {
      p.defi = null;
      annoncer(p, 'attention', 'Défi manqué');
    }
  }
  F.valeurDefi = function (p) {
    var u = Math.max(0, (p.defi.fin - p.jeu.t) / F.DEFI.duree);
    return Math.round((F.DEFI.plancher + (F.DEFI.valeur - F.DEFI.plancher) * u) / 100) * 100 * (1 + p.victoires);
  };
  function lancerDefi(p) {
    var libres = TIRS.filter(function (b) { return b !== 'cibles' && !p.cibles[b]; });
    if (p.ecole || p.defi || !libres.length) return;
    p.defi = { but: libres[Math.floor(p.alea() * libres.length)], fin: p.jeu.t + F.DEFI.duree };
    p.mesures.defis[0]++;
    annoncer(p, 'defi', 'Défi éclair !', 'Vite : ' + F.NOMS_BUTS[p.defi.but]);
  }
  function terminerMission(p) {
    var n = p.mission, id = p.m.id, fin = n === F.MISSIONS.length - 1, nouvelle = !p.carnet[id] && !p.faites[id];
    p.mesures.finies[n]++;
    detail(p)[1]++;
    p.score += 10000 * (n + 1);
    p.oxygene = 100;
    p.annonces.push({ type: 'reussite', titre: p.m.nom, texte: '', id: id, mission: n, nouvelle: nouvelle, dejaVue: !!p.faites[id], points: 10000 * (n + 1) + (fin ? 150000 : 0) });
    p.faites[id] = (p.faites[id] || 0) + 1;
    if (n === 2 && !p.extra) {
      p.extra = true;
      p.total++;
      annoncer(p, 'extra', 'Bille offerte', 'Une bille de plus');
    }
    if (fin) {
      p.victoires++;
      p.score += 150000;
      annoncer(p, 'victoire', 'Ys est réveillée !', 'Tu as réussi. La descente recommence, plus dure et mieux payée.');
    }
    var suite = fin ? 0 : n + 1, l = ordre(p, suite);
    if (p.interactif) p.proposition = { etape: suite, choix: [l[0], l[1]] };
    else commencer(p, suite, l[0]);
  }
  /** Le joueur choisit sa route : 0 = carte de gauche, 1 = carte de droite. */
  F.choisirMission = function (p, i) {
    if (p.proposition) commencer(p, p.proposition.etape, p.proposition.choix[i]);
  };
  /** Mesures d'une mission : secondes passées, réussites. */
  function detail(p) { return p.mesures.detail[p.m.id] = p.mesures.detail[p.m.id] || [0, 0]; }
  /** Lance la bille en attente ; force de 0,8 à 1,06. */
  F.lancerBille = function (p, force) {
    if (!p.pret || p.finie) return;
    F.lancer(p.jeu, force);
    p.pret = false;
    p.enJeu = true;
    p.lancementT = p.jeu.t;
    p.sauve = p.jeu.t + p.sauvetage + 2;
  };
  /** Secoue la table ; en Abysses, au sixième coup en cinq secondes, c'est le tilt. */
  F.secouerPartie = function (p, dx) {
    var t = p.jeu.t;
    if (p.tilt || !p.enJeu) return;
    p.secousses = p.secousses.filter(function (x) { return t - x < 5; }).concat(t);
    p.mesures.secousses = (p.mesures.secousses || 0) + 1;
    if (p.secousses.length > 5) {
      // En Mousse et en Plongeur, trop secouer ne coupe jamais les batteurs
      if (p.d.sansTilt) return;
      p.mesures.tilts = (p.mesures.tilts || 0) + 1;
      p.tilt = true;
      p.sauve = 0;
      p.auto = 0;
      annoncer(p, 'tilt', 'Tilt', 'Batteurs coupés jusqu\'à la prochaine bille');
      return;
    }
    if (p.secousses.length >= 4 && !p.d.sansTilt) annoncer(p, 'attention', 'Attention au tilt');
    F.secouer(p.jeu, dx);
  };
  var GRANDS = /rampe|orbite|cite/;
  function but(p, e) {
    var t = p.jeu.t;
    if (e.but === 'cite' && p.jeu.triton) p.mesures.triton[1]++;
    if (GRANDS.test(e.but)) {
      p.combo = t - p.comboT < 5 ? Math.min(5, p.combo + 1) : 1;
      p.comboT = t;
      p.comboMax = Math.max(p.comboMax, p.combo);
      if (p.combo > 1) annoncer(p, 'combo', 'Combo x' + p.combo);
    }
    var charge = GRANDS.test(e.but) && t < p.charge;
    e.gain = e.points * (GRANDS.test(e.but) ? p.combo : 1) * (charge ? 2 : 1) * (1 + p.victoires);
    if (charge) {
      p.charge = 0;
      annoncer(p, 'combo', 'Tir chargé', 'Points doublés');
    }
    p.score += e.gain;
    p.bonus++;
    p.mesures.buts[e.but] = (p.mesures.buts[e.but] || 0) + 1;
    if (e.but === 'couloirs') {
      p.multiplicateur = Math.min(5, p.multiplicateur + 1);
      p.dauphin = true;
      annoncer(p, 'attention', 'Bonus x' + p.multiplicateur, 'Geysers rechargés sur les côtés');
    }
    if (e.but === 'couloir' && p.adresse) {
      if (e.objet.nom === p.adresse && t - p.lancementT < 6) {
        p.score += 5000;
        p.adresses++;
        annoncer(p, 'combo', 'Tir d\'adresse', '+5 000');
      }
      p.adresse = null;
    }
    if (e.but === 'retour') {
      p.charge = t + F.BONUS.charge;
      return;
    }
    if (e.but === 'perles') {
      p.oxygene = Math.min(100, p.oxygene + 5);
      if (++p.perles >= F.BONUS.perles) {
        p.perles = 0;
        p.score += F.BONUS.collier * (1 + p.victoires);
        p.dauphin = true;
        annoncer(p, 'extra', 'Collier de perles', '+' + (F.BONUS.collier * (1 + p.victoires)).toLocaleString('fr-FR') + ', geysers rechargés');
      } else annoncer(p, 'objectif', 'Perle ' + p.perles + ' sur ' + F.BONUS.perles);
      return;
    }
    if (e.but === 'epave') {
      tresor(p);
      if (!p.ecole && ++p.naufrages >= F.BONUS.naufrages && !p.auto && jeu1(p)) {
        p.naufrages = 0;
        p.auto = 2;
        p.autoT = t + 3;
        p.sauve = Math.max(p.sauve, t + p.sauvetage + 6);
        p.mesures.naufrages = (p.mesures.naufrages || 0) + 1;
        annoncer(p, 'multibille', 'Multibille du naufrage', 'L\'équipage remonte : trois billes !');
      }
    }
    if (/orbite|rampe/.test(e.but)) {
      // Enchaîner les orbites fait faiblir le courant marin, sauf si la mission les demande
      p.passages = p.passages.concat(e.but).slice(-6);
      var tours = p.passages.filter(function (b) { return /orbite/.test(b); }).length;
      p.jeu.courant = p.aide.courant * (tours > 4 && !p.cibles[e.but] ? 0.3 : 1);
    }
    if (p.defi && p.defi.but === e.but) {
      var gain = F.valeurDefi(p);
      p.score += gain;
      p.defi = null;
      p.mesures.defis[1]++;
      annoncer(p, 'extra', 'Défi réussi', '+' + gain.toLocaleString('fr-FR'));
    }
    if (e.but === 'banc') lancerDefi(p);
    if (p.m.type === 'porte' && e.but === 'orbiteG' && !p.ouverte && !p.ecole) {
      p.ouverte = true;
      eclairer(p);
      annoncer(p, 'objectif', 'Porte déverrouillée', 'Tir du triton, ou rampe gauche');
    }
    if (/banc|tourniquet/.test(e.but) && p.cibles[e.but]) return progresser(p, e.but === 'tourniquet' ? Math.round(e.points / 100) : 1, e.but);
    if (/banc|epave|tourniquet/.test(e.but) || e.but === 'couloirs' || e.but === 'couloir') return;
    p.oxygene = Math.min(100, p.oxygene + (p.cibles[e.but] ? 22 : 9));
    if (p.cibles[e.but]) progresser(p, 1, e.but);
  }
  function jeu1(p) { return p.jeu.billes.length === 1; }
  /** L'épave propose un trésor à choisir. */
  function tresor(p) {
    if (p.ecole) return;
    p.choix = { n: Math.floor(p.alea() * 4), fin: p.jeu.t + p.jeu.table.epave.duree - 0.05, bas: [true, true] };
  }
  F.TRESORS = ['+10 000 points', 'Oxygène plein', 'Bille protégée 12 s', 'Bonus supplémentaire'];
  /** Tant que la bille est dans l'épave, les batteurs font défiler les trésors. */
  function choisir(p) {
    var c = p.choix, i;
    for (i = 0; i < 2; i++) {
      var bas = p.jeu.batteurs[i].actif;
      if (bas && !c.bas[i]) c.n = (c.n + (i ? 1 : 3)) % 4;
      c.bas[i] = bas;
    }
    if (p.jeu.t < c.fin) return;
    p.choix = null;
    var n = c.n;
    if (n === 0) p.score += 10000;
    if (n === 1) p.oxygene = 100;
    if (n === 2) {
      p.dauphin = true;
      p.sauve = Math.max(p.sauve, p.jeu.t + 12);
    }
    if (n === 3) p.multiplicateur = Math.min(5, p.multiplicateur + 1);
    annoncer(p, 'extra', 'Trésor de l\'épave', F.TRESORS[n]);
  }
  function progresser(p, combien, but) {
    if (p.proposition) return;
    if (p.ecole) {
      p.fait++;
      if (p.fait < 3) annoncer(p, 'objectif', p.fait + ' sur 3');
      else if (p.lecon < F.LECONS.length - 1) enseigner(p, p.lecon + 1);
      else {
        annoncer(p, 'victoire', 'École terminée', 'Tu connais tous les tirs. En plongée !');
        enseigner(p, 0);
      }
      return;
    }
    p.fait = Math.min(p.but, p.fait + combien);
    p.score += (combien > 1 || but === 'bumpers' ? 200 * combien : 2000) * (p.mission + 1) * (p.jeu.billes.length > 1 ? 2 : 1);
    if (p.m.type === 'chacun') p.restants = p.restants.filter(function (b) { return b !== but; });
    if (p.m.type === 'maree') p.mareeT = p.jeu.t;
    if (p.fait >= p.but) return terminerMission(p);
    eclairer(p);
    if (but === 'bumpers') return;
    var l = Object.keys(p.cibles);
    annoncer(p, 'objectif', p.m.but + ' ' + p.fait + ' sur ' + p.but, l.length === 1 && F.NOMS_BUTS[l[0]] && p.m.type !== 'compte' ? 'Vise : ' + F.NOMS_BUTS[l[0]] : '');
  }
  /** Plus d'air : un pas en arrière, ou toute la mission en Abysses. */
  function reculer(p) {
    var m = p.m, avant = p.fait, gros = m.buts[0] === 'bumpers' ? 4 : m.buts[0] === 'tourniquet' ? 10 : 1;
    p.fait = p.d.severe ? 0 : Math.max(0, p.fait - gros);
    if (m.type === 'chacun' && avant > p.fait) p.restants = p.d.severe ? m.buts.slice() : p.restants.concat(m.buts.filter(function (b) { return p.restants.indexOf(b) < 0; }).slice(-1));
    eclairer(p);
  }
  function billePerdue(p, cote) {
    var jeu = p.jeu;
    // Le dauphin remplace une bille perdue si le geyser n'a pas suffi, et au centre selon l'aide
    if (!p.ecole && (cote === 'centre' ? p.centre > 0 : p.dauphin) && jeu.t >= p.sauve && !p.tilt && !jeu.billes.length && !p.auto) {
      if (cote === 'centre') p.centre--;
      else p.dauphin = false;
      p.mesures.dauphins++;
      p.mesures.pertes[cote]++;
      p.auto++;
      p.autoT = jeu.t + 0.6;
      annoncer(p, 'extra', 'Sauvé par le dauphin', cote === 'centre' ? 'Il lui reste ' + p.centre + ' sauvetage au centre' : '');
      return;
    }
    if (p.ecole || jeu.t < p.sauve && !p.tilt) {
      p.auto++;
      p.autoT = Math.max(p.autoT, jeu.t + 0.6);
      p.sauvees++;
      if (!jeu.billes.length) annoncer(p, 'attention', 'Bille sauvée');
      return;
    }
    if (jeu.billes.length || p.auto) return;
    p.mesures.pertes[cote]++;
    p.mesures.billes.push({ duree: jeu.t - p.lancementT, cote: cote });
    p.enJeu = false;
    if (!p.tilt) {
      var gain = 500 * p.bonus * p.multiplicateur;
      p.score += gain;
      annoncer(p, 'fin', 'Bille perdue', 'Bonus ' + gain.toLocaleString('fr-FR'));
    }
    p.pause = jeu.t + 1.6;
  }
  function suivante(p) {
    p.pause = 0;
    p.bonus = 0;
    p.multiplicateur = 1;
    p.combo = 1;
    p.tilt = false;
    p.secousses = [];
    p.jeu.aimant = !!F.MISSIONS[p.mission].aimant;
    if (p.bille >= p.total) {
      p.finie = true;
      return;
    }
    p.bille++;
    p.oxygene = 100;
    p.dauphin = true;
    p.centre = p.aide.centre;
    poser(p);
    preparerAdresse(p);
  }
  /** Classe chaque frappe d'après la vitesse de la bille 70 ms plus tard : molle, moyenne, forte. */
  function classerFrappes(p) {
    var jeu = p.jeu, m = p.suiviFrappes, k;
    for (k = 0; k < 2; k++) {
      var bat = jeu.batteurs[k], c = m[k];
      if (bat.actif && !c) m[k] = c = { t: jeu.t, bille: null, note: false };
      if (!c) continue;
      if (jeu.t - c.t < 0.06 && !c.bille) c.bille = jeu.billes.filter(function (b) { return !b.rail && F.reperer(bat, b).ecart < 1; })[0] || null;
      if (jeu.t - c.t > 0.07 && !c.note) {
        c.note = true;
        if (c.bille) {
          var v = Math.hypot(c.bille.vx, c.bille.vy) / jeu.r.puissance;
          p.mesures.frappes[v < 47 ? 0 : v < 65 ? 1 : 2]++;
        }
      }
      if (!bat.actif && c.note) m[k] = null;
    }
  }
  /** Avance la partie d'un pas : physique, puis règles. L'appelant vide jeu.evts et annonces. */
  F.avancer = function (p, dt) {
    var jeu = p.jeu, avant = jeu.evts.length, i;
    if (p.tilt) {
      F.appuyer(jeu, 0, false);
      F.appuyer(jeu, 1, false);
    }
    jeu.geyser = p.dauphin && !p.tilt && !p.ecole;
    F.pas(jeu, dt);
    classerFrappes(p);
    for (i = avant; i < jeu.evts.length; i++) {
      var e = jeu.evts[i];
      if (e.type === 'remous') {
        p.mesures.remous = (p.mesures.remous || 0) + 1;
        continue;
      }
      if (e.type === 'geyser') {
        // Sauvetage gratuit tant que la bille est protégée
        if (jeu.t >= p.sauve) p.dauphin = false;
        p.mesures.geysers = (p.mesures.geysers || 0) + 1;
        annoncer(p, 'geyser', 'Geyser !', p.dauphin ? '' : 'Trois couloirs du haut ou un collier de perles pour le recharger');
        continue;
      }
      if (e.type === 'perdue') billePerdue(p, e.cote);
      else if (p.tilt) continue;
      else if (e.but) but(p, e);
      else if (e.type === 'saisie' && p.m.saisie) {
        p.oxygene = Math.min(100, p.oxygene + 22);
        progresser(p, 1, 'saisie');
      }
      else if (e.type === 'bumper') {
        p.score += 100;
        if (p.cibles.bumpers) {
          p.oxygene = Math.min(100, p.oxygene + 3);
          progresser(p, 1, 'bumpers');
        }
      } else if (e.type === 'tirTriton') p.mesures.triton[0]++;
      else if (e.type === 'sling') p.score += 10;
    }
    if (p.adresse && p.enJeu && jeu.t - p.lancementT > 6) p.adresse = null;
    if (p.choix) choisir(p);
    if (p.pause && jeu.t >= p.pause) suivante(p);
    if (p.auto && jeu.t >= p.autoT && !jeu.billes.some(function (b) { return b.x > 444 && b.y > 250; })) {
      poser(p);
      F.lancer(jeu, 0.95 + 0.1 * p.alea());
      p.auto--;
      p.autoT = jeu.t + 1;
    }
    // Une bille retombée dans le lanceur repart seule
    if (p.enJeu && jeu.t - p.lancementT > 3 && jeu.billes.some(function (b) { return F.dansLanceur(jeu, b); })) F.lancer(jeu, 1);
    if (!p.enJeu || p.tilt || jeu.t - p.lancementT < 3) return;
    p.mesures.missions[p.mission] += dt;
    if (p.ecole || p.proposition) return;
    detail(p)[0] += dt;
    animer(p);
    p.oxygene -= p.d.conso * (1 + 0.3 * p.victoires) * dt;
    if (p.oxygene < 25 !== p.alarme) {
      p.alarme = !p.alarme;
      if (p.alarme) annoncer(p, 'alarme', 'Oxygène faible', 'Réussis un tir pour respirer');
    }
    if (p.oxygene <= 0) {
      p.asphyxies++;
      reculer(p);
      p.oxygene = 60;
      annoncer(p, 'alarme', 'Plus d\'air', p.d.severe ? 'La mission recommence' : 'Tu recules d\'un pas');
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
