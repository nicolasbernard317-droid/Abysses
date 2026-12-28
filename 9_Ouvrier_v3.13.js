/**
 * 9_Ouvrier - v3.13 - 26/12/2026
 * Fait jouer le robot en arrière-plan, sans ralentir la page.
 */
importScripts('1_Moteur_v3.13.js', '2_Table_v3.13.js', '7_Regles_v3.13.js', '3_Robot_v3.13.js');
onmessage = function (e) {
  var d = e.data;
  for (var k = 0; k < d.nombre; k++) {
    var r = Flipper.jouerPartie(d.difficulte, d.niveau, d.graine + k, d.reglages, d.aide);
    postMessage({ numero: k + 1, partie: r });
  }
};
