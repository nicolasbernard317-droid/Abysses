# Ajouter un jeu à « Mes jeux »

Pour des enfants : mêmes touches partout, rien à garder appuyé, jamais de sortie sans l'avoir choisie.

## Les touches, identiques dans tous les jeux

| Touche | Effet |
|---|---|
| Croix ou joystick gauche | Choisir, se déplacer |
| A | Oui, valider, action principale |
| B | Retour dans les menus, action libre en partie |
| Start | Pause du jeu |
| Select | Écran commun « Continuer / Changer de jeu ». Réservé : le jeu ne le reçoit pas |

## Étapes

1. Copier `jeux/manette.js` à la racine du jeu, sans le modifier.
2. Le charger en premier dans la page, avant le code du jeu : `<script src="manette.js"></script>`. Avec un projet à compiler : le placer dans le dossier `public` et ajouter la ligne dans la page source, pour ne pas la perdre à la prochaine publication.
3. Jeu rangé dans le dossier d'un autre dépôt : mettre `data-jeu="nom-du-jeu"` sur la balise `html`, pour que son journal et ses parties restent à part.
4. L'ajouter à la liste des fichiers gardés hors ligne du jeu.
5. Poser une vignette de 800 x 500 dans ce dossier (`v-nom.jpg` : le héros du jeu, sans titre ni consigne, lisible aussi coupée en carré au centre), ajouter une ligne dans `JEUX` (`jeux/index.html`) avec son rayon, puis l'image dans la liste de `jeux/sw.js` en changeant `VERSION`.

## Ce que le jeu doit respecter

- Lire `navigator.getGamepads()` à chaque image et prendre la première manette.
- Dérouler le jeu avec `requestAnimationFrame` et limiter le temps écoulé entre deux images : l'écran commun peut le figer.
- Tout faire à la manette, au clavier et au doigt. L'élément choisi est toujours très visible.
- **Au doigt, il n'y a pas de touche B** : chaque écran où B revient en arrière montre un bouton « ← Retour » en haut à gauche. Les questions de `manette.js` l'ont déjà. L'essayer au doigt sur chaque écran, téléphone debout et couché.
- Un bouton « Quitter » appelle `window.close()` : le socle ramène à « Mes jeux ».
- Pas de plein écran automatique sur téléviseur.
- Sauvegarder tout seul, avant chaque sortie. Textes très courts, gros, lisibles à 3 mètres.
- Supprimer seulement ses propres anciennes copies hors ligne : tous les jeux partagent la même adresse.

## Journal

`manette.js` note pour chaque partie la durée, la fluidité, le délai de la manette et les erreurs. Lecture : « Mes jeux », « Parents » (touche Y), puis « Envoyer le journal à mon téléphone ».

Pour chaque niveau, le jeu raconte ce qui se passe :

- `MesJeux.commencer('1-2 Facile', function () { return '40 %'; })` : le niveau commence ; la fonction donne l'endroit actuel
- `MesJeux.souci('chute')` : coup reçu, chute, bille perdue, à cet endroit
- `MesJeux.finir('gagné', '12 étoiles')` : ou « perdu », « arrêté », « fini ». Un niveau quitté sans fin est noté « arrêté »
- `MesJeux.avis()` : entre deux niveaux, avant de passer à la suite. Une promesse, toujours tenue ; la question ne vient qu'une fois par jour
- `MesJeux.vibrer(80, 0.5)` : manette ou téléphone

## Joueurs et parties

Les joueurs sont les mêmes partout : Maé, Lenny, Tiphanie, Nicolas, et un invité qui tape son prénom. `manette.js` fournit les écrans :

- `MesJeux.JOUEURS`, `MesJeux.dernierJoueur()`, `MesJeux.retenirJoueur(id, prenom)`, `MesJeux.idJoueur(prenom)`
- `MesJeux.demander({ titre, texte, choix, colonnes, choisi })` : une question, réponse par une promesse
- `MesJeux.nommer({ titre, initial, bouton, refus })` : un nom tapé à la manette, au clavier ou au doigt
- `MesJeux.choisirPartie({ joueur, prenom, parties })` : reprendre une partie, ou en créer une nouvelle avec un nom

Sauvegarde attendue : `{ version: 2, emplacements: { "lenny": { modifie, nom, partie, … }, "lenny~partie-2": { … } } }`. `modifie` est une date ISO, vide pour une place libre.

## Partie commune entre appareils

`synchro.js` échange les sauvegardes et le journal avec le classeur Google « Mes jeux - parties de la famille » (script : `service/1_Partage_v1.gs`). Le code famille n'est écrit dans aucune page. Pour partager un nouveau jeu : l'ajouter à `JEUX` dans `synchro.js` avec `actif: true`, ajouter `commun: true` dans `JEUX` de `index.html`, et son nom dans `JEUX` du script, à remettre en ligne.

## Robot

`robot.js` joue aux jeux, depuis « Parents », « Regarder le robot jouer ». Pour un nouveau jeu : y ajouter un pilote, qui reçoit `MesJeux.manetteVirtuelle({...})` pour appuyer sur les touches et `MesJeux.noter('...')` pour écrire ses résultats dans le journal. Les sauvegardes sont en lecture seule pendant qu'il joue.
