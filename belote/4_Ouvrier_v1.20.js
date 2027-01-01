/**
 * 4_Ouvrier - v1.20 - 29/12/2026
 * Réfléchit à côté de la page, pour que l'image reste fluide. Lancé deux fois : l'un joue, l'autre note. Il ne reçoit qu'une vue : jamais les cartes cachées pendant la donne.
 */
importScripts('1_Regles_v1.20.js', '2_Cerveau_v1.20.js', '9_Manuel_v1.20.js', '3_Joueurs_v1.20.js', '11_Note_v1.20.js');
var J = Belote.Joueurs, N = Belote.Note, R = Belote.Regles;
var TACHES = {
  carte: function (m) { return J.jouer(m.vue, m.o); },
  conseil: function (m) { return J.conseiller(m.vue, m.habitudes); },
  // La façon de jouer du joueur est retenue
  revue: function (m) { return { memoire: J.apprendre(m.memoire || J.nouvelleMemoire(), m.donne, 0) }; },
  // Une carte vient d'être posée : était-ce la bonne, avec ce que ce joueur pouvait savoir ?
  juger: function (m) { return { avis: N.carte(m.vue, m.carte, m.habitudes, m.fond) }; },
  jugerPrise: function (m) { return { avis: N.prise(m.vue, m.couleur, m.habitudes, true) }; },
  conseilPrise: function (m) { return N.conseilPrise(m.vue, m.habitudes, 1500); },
  parler: function (m) { return { couleur: N.parler(m.vue, m.o, m.habitudes, 900) }; },
  // Donne finie : les choix pas encore jugés. m.code : une ancienne donne, sans ses paroles
  noter: function (m) {
    var d = m.donne || R.decoder(m.code);
    return { notes: m.places.map(function (p) { return N.donne(d, p, m.habitudes, m.avis && m.avis[p], m.fond); }) };
  }
};
onmessage = function (e) {
  var r;
  try { r = TACHES[e.data.type](e.data); } catch (x) { r = { erreur: String(x && x.message || x) }; }
  r.id = e.data.id;
  postMessage(r);
};
