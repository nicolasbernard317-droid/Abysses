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
3. L'ajouter à la liste des fichiers gardés hors ligne du jeu.
4. Faire une capture de 960 x 540, la poser dans ce dossier, et ajouter une ligne dans `JEUX` (`jeux/index.html`), puis l'image dans la liste de `jeux/sw.js` en changeant `VERSION`.

## Ce que le jeu doit respecter

- Lire `navigator.getGamepads()` à chaque image et prendre la première manette.
- Dérouler le jeu avec `requestAnimationFrame` et limiter le temps écoulé entre deux images : l'écran commun peut le figer.
- Tout faire à la manette, au clavier et au doigt. L'élément choisi est toujours très visible.
- Un bouton « Quitter » appelle `window.close()` : le socle ramène à « Mes jeux ».
- Pas de plein écran automatique sur téléviseur.
- Sauvegarder tout seul, avant chaque sortie. Textes très courts, gros, lisibles à 3 mètres.
- Supprimer seulement ses propres anciennes copies hors ligne : tous les jeux partagent la même adresse.

## Journal

`manette.js` note pour chaque partie la durée, la fluidité, le délai de la manette et les erreurs. Lecture : « Mes jeux », « Parents » (touche Y), puis « Envoyer le journal à mon téléphone ».

## Robot

`robot.js` joue aux jeux, depuis « Parents », « Regarder le robot jouer ». Pour un nouveau jeu : y ajouter un pilote, qui reçoit `MesJeux.manetteVirtuelle({...})` pour appuyer sur les touches et `MesJeux.noter('...')` pour écrire ses résultats dans le journal. Les sauvegardes sont en lecture seule pendant qu'il joue.
