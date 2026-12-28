/**
 * @OnlyCurrentDoc
 * 1_Partage - v1 - 28/12/2026
 * Partage des parties et du journal entre les appareils de la famille.
 * Versions : v1 - 28/12/2026 - Sauvegardes communes, historique, journal commun, code famille.
 */
var VERSION = 'v1';
var JEUX = ['orbite-zero', 'super-pain-d-epices', 'abysses'];
var ONGLETS = { accueil: 'Accueil', sauvegardes: 'Sauvegardes', historique: 'Historique', journal: 'Journal' };
var TITRES_SAUVEGARDE = ['Jeu', 'Révision', 'Date', 'Appareil', 'Résumé', 'Envois', 'Morceaux'];
var TITRES_JOURNAL = ['Clé', 'Début', 'Appareil', 'Jeu', 'Durée (s)', 'Images/s', 'En retard (%)', 'Saccades', 'Délai manette (ms)', 'Manette perdue', 'Résultats', 'Erreurs', 'Écran', 'Manettes', 'Robot'];
var TAILLE_MORCEAU = 45000;
var TAILLE_MAX = 900000;
var HISTORIQUE_RECENTS = 40;
var HISTORIQUE_JOURS = 60;
var JOURNAL_MAX = 2000;

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Mes jeux')
    .addItem('Installer', 'installer')
    .addItem('Remettre la version choisie dans Historique', 'remettreVersion')
    .addItem('Changer le code famille', 'changerCode')
    .addToUi();
}

/** À lancer une fois : crée les onglets manquants et le code famille. Peut être relancé sans rien effacer. */
function installer() {
  var classeur = SpreadsheetApp.getActiveSpreadsheet(), proprietes = PropertiesService.getScriptProperties();
  classeur.setSpreadsheetTimeZone('Europe/Paris');
  preparerOnglet(classeur, ONGLETS.sauvegardes, TITRES_SAUVEGARDE);
  preparerOnglet(classeur, ONGLETS.historique, TITRES_SAUVEGARDE);
  preparerOnglet(classeur, ONGLETS.journal, TITRES_JOURNAL);
  if (!proprietes.getProperty('CODE_FAMILLE')) proprietes.setProperty('CODE_FAMILLE', nouveauCode());
  ecrireAccueil(classeur);
}

/**
 * Reçoit une demande d'un jeu ou de la bibliothèque.
 * @param {Object} e Corps en JSON : { code, appareil, jeux: { nom: { rev, donnees, envoi, resume, avant } }, journal, lireJournal }
 * @return {TextOutput} Réponse en JSON
 */
function doPost(e) {
  var demande, verrou = LockService.getScriptLock();
  try {
    demande = JSON.parse(e.postData.contents);
  } catch (erreur) {
    return repondre({ erreur: 'demande' });
  }
  if (!codeValable(demande.code)) {
    Utilities.sleep(1500);
    return repondre({ erreur: 'code' });
  }
  if (!verrou.tryLock(15000)) return repondre({ erreur: 'occupe' });
  try {
    return repondre(traiter(demande));
  } catch (erreur) {
    console.error(erreur);
    return repondre({ erreur: 'service' });
  } finally {
    verrou.releaseLock();
  }
}

/** Réponse à une visite dans un navigateur, pour vérifier que le service est en place. */
function doGet() {
  return ContentService.createTextOutput('Mes jeux : le partage des parties fonctionne (' + VERSION + ').');
}

/** @param {Object} demande Demande dont le code est vérifié. @return {Object} */
function traiter(demande) {
  var reponse = { ok: true, jeux: {} }, appareil = texteCourt(demande.appareil, 30) || 'Appareil', jeux = demande.jeux || {};
  Object.keys(jeux).forEach(function (jeu) {
    if (JEUX.indexOf(jeu) >= 0) reponse.jeux[jeu] = synchroniserJeu(jeu, jeux[jeu], appareil);
  });
  if (demande.journal && demande.journal.length) reponse.journalRecu = ecrireJournal(demande.journal.slice(0, 40), appareil);
  if (demande.lireJournal) reponse.journal = lireJournal(40);
  return reponse;
}

function codeValable(code) {
  var attendu = PropertiesService.getScriptProperties().getProperty('CODE_FAMILLE');
  return !!attendu && String(code || '').replace(/\D/g, '') === attendu;
}

function repondre(objet) {
  return ContentService.createTextOutput(JSON.stringify(objet)).setMimeType(ContentService.MimeType.JSON);
}

/** Texte limité, sans formule possible dans la feuille. */
function texteCourt(valeur, taille) {
  return String(valeur === undefined || valeur === null ? '' : valeur).slice(0, taille).replace(/^[=+\-@]+/, '');
}

function nombre(valeur) {
  return isFinite(valeur) && valeur !== null && valeur !== '' ? Math.round(Number(valeur)) : '';
}

function maintenant() {
  return Utilities.formatDate(new Date(), 'Europe/Paris', 'yyyy-MM-dd HH:mm:ss');
}

function onglet(nom) {
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nom);
}

/**
 * Échange un jeu avec un appareil. L'écriture n'est acceptée que si l'appareil connaît la dernière révision.
 * @return {Object} { rev } après écriture ou sans nouveauté, sinon { rev, donnees, envois }
 */
function synchroniserJeu(jeu, recu, appareil) {
  var actuel = lireSauvegarde(jeu), rev = actuel ? actuel.rev : 0, feuille = onglet(ONGLETS.sauvegardes), envois, ligne;
  if (recu.avant && recu.avant.length < TAILLE_MAX) archiver([jeu, 0, maintenant(), appareil, 'Avant le partage', ''], recu.avant);
  if (Number(recu.rev) !== rev) return { rev: rev, donnees: actuel ? actuel.donnees : '', envois: actuel ? actuel.envois : [] };
  if (!recu.donnees) return { rev: rev };
  if (recu.donnees.length > TAILLE_MAX || !estUneSauvegarde(recu.donnees)) return { rev: rev, erreur: 'donnees' };
  if (actuel) archiver(actuel.ligne.slice(0, 6), actuel.donnees);
  envois = (actuel ? actuel.envois : []).concat(texteCourt(recu.envoi, 24)).slice(-30);
  ligne = [jeu, rev + 1, maintenant(), appareil, texteCourt(recu.resume, 300), envois.join(' ')];
  ecrireLigne(feuille, actuel ? actuel.rang : feuille.getLastRow() + 1, completer(ligne, recu.donnees));
  return { rev: rev + 1, ecrit: true };
}

function estUneSauvegarde(texte) {
  try {
    var objet = JSON.parse(texte);
    return !!objet && typeof objet === 'object';
  } catch (erreur) {
    return false;
  }
}

/** Dernière partie connue d'un jeu, ou null. */
function lireSauvegarde(jeu) {
  var feuille = onglet(ONGLETS.sauvegardes), derniere = feuille.getLastRow(), rang, ligne;
  if (derniere < 2) return null;
  rang = feuille.getRange(2, 1, derniere - 1, 1).getValues().map(function (l) { return l[0]; }).indexOf(jeu);
  if (rang < 0) return null;
  ligne = feuille.getRange(rang + 2, 1, 1, feuille.getLastColumn()).getValues()[0];
  return { rang: rang + 2, ligne: ligne, rev: Number(ligne[1]) || 0, envois: ligne[5] ? String(ligne[5]).split(' ') : [], donnees: assembler(ligne) };
}

function assembler(ligne) {
  return ligne.slice(TITRES_SAUVEGARDE.length, TITRES_SAUVEGARDE.length + Number(ligne[6])).map(function (m) { return String(m).slice(1); }).join('');
}

/**
 * Ajoute à un en-tête de 6 colonnes le nombre de morceaux, puis les morceaux (50 000 caractères au plus par cellule).
 * Le trait en tête empêche Sheets de lire un morceau comme une formule ou un nombre.
 */
function completer(entete, donnees) {
  var morceaux = [], i;
  for (i = 0; i < donnees.length; i += TAILLE_MORCEAU) morceaux.push('|' + donnees.slice(i, i + TAILLE_MORCEAU));
  return entete.concat(String(morceaux.length), morceaux);
}

/** Écrit une ligne en texte, sans laisser de morceaux d'une version plus longue. */
function ecrireLigne(feuille, rang, ligne) {
  var largeur = Math.max(ligne.length, feuille.getLastColumn());
  if (feuille.getMaxColumns() < largeur) feuille.insertColumnsAfter(feuille.getMaxColumns(), largeur - feuille.getMaxColumns());
  if (feuille.getMaxRows() < rang) feuille.insertRowsAfter(feuille.getMaxRows(), 50);
  while (ligne.length < largeur) ligne.push('');
  feuille.getRange(rang, 1, 1, largeur).setNumberFormat('@').setValues([ligne.map(String)]);
}

/** Garde une version remplacée, puis retire les plus anciennes. */
function archiver(entete, donnees) {
  var feuille = onglet(ONGLETS.historique);
  ecrireLigne(feuille, feuille.getLastRow() + 1, completer(entete, donnees));
  if (feuille.getLastRow() % 20 === 0) alleger(feuille);
}

/** Garde les dernières versions de chaque jeu, une par jour ensuite, et tout ce qui date d'avant le partage. */
function alleger(feuille) {
  var limite = Utilities.formatDate(new Date(Date.now() - HISTORIQUE_JOURS * 86400000), 'Europe/Paris', 'yyyy-MM-dd'), vus = {}, jours = {}, lignes, rang, l, cle;
  lignes = feuille.getRange(2, 1, feuille.getLastRow() - 1, 3).getValues();
  for (rang = lignes.length - 1; rang >= 0; rang--) {
    l = lignes[rang];
    if (Number(l[1]) === 0) continue;
    cle = l[0] + ' ' + String(l[2]).slice(0, 10);
    vus[l[0]] = (vus[l[0]] || 0) + 1;
    if (vus[l[0]] > HISTORIQUE_RECENTS && (jours[cle] || String(l[2]).slice(0, 10) < limite)) feuille.deleteRow(rang + 2);
    jours[cle] = true;
  }
}

/** Ajoute ou met à jour les parties jouées, une ligne par partie. */
function ecrireJournal(parties, appareil) {
  var feuille = onglet(ONGLETS.journal), derniere = feuille.getLastRow(), rangs = {}, nouvelles = [], trop;
  (derniere < 2 ? [] : feuille.getRange(2, 1, derniere - 1, 1).getValues()).forEach(function (l, i) { rangs[l[0]] = i + 2; });
  parties.forEach(function (p) {
    var debut = Utilities.formatDate(new Date(Number(p.date) || 0), 'Europe/Paris', 'yyyy-MM-dd HH:mm:ss'), cle = appareil + ' ' + (Number(p.date) || 0);
    var ligne = [cle, debut, appareil, texteCourt(p.jeu, 40), nombre(p.duree), nombre(p.fluidite), nombre(p.retard), nombre(p.saccades), nombre(p.delai), nombre(p.coupures), texteCourt(p.resultats, 1500), texteCourt(p.erreurs, 1500), texteCourt(p.ecran, 60), texteCourt(p.manettes, 300), p.robot ? 'oui' : ''];
    if (rangs[cle] > 0) feuille.getRange(rangs[cle], 1, 1, ligne.length).setValues([ligne]);
    else if (!rangs[cle]) {
      rangs[cle] = -1;
      nouvelles.push(ligne);
    }
  });
  if (nouvelles.length) feuille.getRange(derniere + 1, 1, nouvelles.length, TITRES_JOURNAL.length).setValues(nouvelles);
  trop = feuille.getLastRow() - 1 - JOURNAL_MAX;
  if (trop > 0) feuille.deleteRows(2, trop);
  return parties.length;
}

/** Dernières parties de tous les appareils, la plus récente d'abord. */
function lireJournal(combien) {
  var feuille = onglet(ONGLETS.journal), derniere = feuille.getLastRow(), rang = Math.max(2, derniere - combien + 1);
  if (derniere < 2) return [];
  return feuille.getRange(rang, 1, derniere - rang + 1, TITRES_JOURNAL.length).getDisplayValues().map(function (l) {
    return { date: Number(l[0].split(' ').pop()), appareil: l[2], jeu: l[3], duree: Number(l[4]), fluidite: l[5], retard: l[6], saccades: l[7], delai: l[8], coupures: l[9], resultats: l[10], erreurs: l[11], robot: l[14] === 'oui' };
  }).sort(function (a, b) { return b.date - a.date; });
}

function preparerOnglet(classeur, nom, titres) {
  var feuille = classeur.getSheetByName(nom);
  if (feuille) return;
  feuille = classeur.insertSheet(nom);
  feuille.getRange(1, 1, 1, titres.length).setValues([titres]).setFontWeight('bold').setFontColor('#ffffff').setBackground('#00205b');
  feuille.setFrozenRows(1);
}

/** Huit chiffres tirés d'identifiants aléatoires. */
function nouveauCode() {
  var chiffres = '';
  while (chiffres.length < 8) chiffres += parseInt(Utilities.getUuid().slice(0, 8), 16) % 10;
  return chiffres;
}

function ecrireAccueil(classeur) {
  var feuille = classeur.getSheetByName(ONGLETS.accueil) || classeur.insertSheet(ONGLETS.accueil, 0), code = PropertiesService.getScriptProperties().getProperty('CODE_FAMILLE');
  feuille.getRange('A1:B7').setNumberFormat('@').setValues([
    ['Mes jeux', 'Partage des parties entre téléphone, tablette et télé'],
    ['Code famille', code.slice(0, 4) + ' ' + code.slice(4)],
    ['Où le taper', 'Une fois sur chaque appareil : Mes jeux, Parents, Relier cet appareil'],
    ['Sauvegardes', 'La partie commune à tous les appareils. Ne pas modifier à la main.'],
    ['Historique', 'Les versions précédentes. Pour en remettre une : cliquer sur sa ligne, puis menu Mes jeux.'],
    ['Journal', 'Les parties jouées sur tous les appareils.'],
    ['Version', VERSION]
  ]);
  feuille.getRange('A1:B1').setFontWeight('bold').setFontColor('#ffffff').setBackground('#00205b');
  feuille.getRange('B2').setFontWeight('bold').setFontSize(18).setFontColor('#005596');
  feuille.setColumnWidth(1, 140).setColumnWidth(2, 560);
}

/** Remet en service la version de la ligne active de l'onglet Historique. */
function remettreVersion() {
  var ui = SpreadsheetApp.getUi(), feuille = SpreadsheetApp.getActiveSheet(), rang = feuille.getActiveRange().getRow(), verrou = LockService.getScriptLock(), ligne, actuel, cible;
  if (feuille.getName() !== ONGLETS.historique || rang < 2 || rang > feuille.getLastRow()) {
    ui.alert('Clique d\'abord sur une ligne de l\'onglet Historique.');
    return;
  }
  ligne = feuille.getRange(rang, 1, 1, feuille.getLastColumn()).getValues()[0];
  if (ui.alert('Remettre ' + ligne[0] + ' du ' + ligne[2] + ' ?', 'La partie actuelle reste gardée dans l\'historique.', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  verrou.waitLock(20000);
  try {
    actuel = lireSauvegarde(ligne[0]);
    cible = onglet(ONGLETS.sauvegardes);
    if (actuel) archiver(actuel.ligne.slice(0, 6), actuel.donnees);
    ecrireLigne(cible, actuel ? actuel.rang : cible.getLastRow() + 1, completer([ligne[0], (actuel ? actuel.rev : 0) + 1, maintenant(), 'Classeur', 'Version du ' + ligne[2], ''], assembler(ligne)));
  } finally {
    verrou.releaseLock();
  }
  ui.alert('C\'est fait. Chaque appareil la prendra en ouvrant Mes jeux.');
}

/** Nouveau code : tous les appareils devront être reliés de nouveau. */
function changerCode() {
  var ui = SpreadsheetApp.getUi();
  if (ui.alert('Changer le code famille ?', 'Il faudra le retaper sur chaque appareil. Aucune partie n\'est perdue.', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  PropertiesService.getScriptProperties().setProperty('CODE_FAMILLE', nouveauCode());
  ecrireAccueil(SpreadsheetApp.getActiveSpreadsheet());
}
