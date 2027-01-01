/**
 * 2_Ouvrier - v1.3 - 01/01/2027
 * Fabrique les grilles à côté de la page, pour que l'image reste fluide.
 */
importScripts('1_Grille_v1.3.js');
var G = Sudoku.Grille;
onmessage = function (e) {
  var m = e.data, r;
  try { r = m.type === 'jour' ? G.duJour(new Date(m.an, m.mois, m.jour)) : G.fabriquer(m.niveau, m.graine); } catch (x) { r = { erreur: String(x && x.message || x) }; }
  postMessage({ id: m.id, grille: r });
};
