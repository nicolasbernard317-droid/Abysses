/**
 * 4_Ouvrier - v1.10 - 29/12/2026
 * Réfléchit à côté de la page, pour que l'image reste fluide. Il ne reçoit qu'une vue : jamais les cartes cachées pendant la donne.
 */
importScripts('1_Regles_v1.10.js', '2_Cerveau_v1.10.js', '9_Manuel_v1.10.js', '3_Joueurs_v1.10.js');
var J = Belote.Joueurs, C = Belote.Cerveau, R = Belote.Regles;
var TACHES = {
  carte: function (m) { return J.jouer(m.vue, m.o); },
  conseil: function (m) { return J.conseiller(m.vue, m.habitudes); },
  // Donne finie : le joueur peut voir où il aurait gagné des points, et sa façon de jouer est retenue
  revue: function (m) {
    var d = m.donne, g = { mains: d.depart.slice(), donneur: d.donneur, retourne: d.retourne, tour: d.tour, paroles: d.paroles, preneur: d.preneur, atout: d.atout, entame: (d.donneur + 1) % 4, main: (d.donneur + 1) % 4, pli: [], plis: [], pts: [0, 0], faits: [0, 0], belote: d.belote, dites: 0, tirages: d.tirages, fini: null }, l = [];
    d.plis.forEach(function (p, i) {
      p.cartes.forEach(function (c) {
        if (g.main === 0 && i < 7) {
          var v = C.vue(g, 0), q = J.garderAs(v), u = Belote.Manuel.ruseAtout(v);
          if (q) {
            // As gardé ou posé : même règle que le conseil
            if (c === q.as && q.gain > 10) l.push({ pli: i, jouee: c, mieux: q.bas, perte: Math.round(q.gain), raison: Belote.Manuel.TEXTES.garder });
            else if (c !== q.as && q.gain < -8) l.push({ pli: i, jouee: c, mieux: q.as, perte: Math.round(-q.gain), raison: Belote.Manuel.TEXTES.prendre });
          } else if (u && u.choix[0].gain > 8 && c === u.bas) l.push({ pli: i, jouee: c, mieux: u.choix[0].carte, perte: Math.round(u.choix[0].gain), raison: Belote.Manuel.TEXTES.ruse });
          // Une ruse du joueur n'est pas une faute, sauf si elle coûte cher
          else if (!u || c !== u.choix[0].carte || u.choix[0].gain < -6) {
            var a = C.analyser(v, { mondes: 100, fin: 4, temps: 260, manuel: J.MANUEL, idee: J.IDEE, habitudes: J.habitudes(m.memoire) }), k = a.valeurs.indexOf(Math.max.apply(null, a.valeurs)), perte = a.valeurs[k] - a.valeurs[a.cartes.indexOf(c)];
            if (perte > 14) l.push({ pli: i, jouee: c, mieux: a.cartes[k], perte: Math.round(perte), raison: J.raison(v, a.cartes[k]) });
          }
        }
        R.jouer(g, c);
      });
    });
    return { remarques: l, memoire: J.apprendre(m.memoire || J.nouvelleMemoire(), d, 0) };
  }
};
onmessage = function (e) {
  var r;
  try { r = TACHES[e.data.type](e.data); } catch (x) { r = { erreur: String(x && x.message || x) }; }
  r.id = e.data.id;
  postMessage(r);
};
