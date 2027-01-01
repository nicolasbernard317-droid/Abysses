/**
 * 12_Paroles - v1.20 - 30/12/2026
 * Ce que disent les personnages : ils râlent, chambrent, boudent, félicitent. Chacun a son caractère, et le joueur choisit l'ambiance.
 * Dans les phrases : @ la couleur d'atout, {n} celui à qui on parle, {c} une carte. Aucun mot ne suppose si le joueur est un garçon ou une fille.
 * Mots bretons vérifiés : Ma Doué benniget (mon Dieu béni), torr-penn (casse-tête), reuz (du bruit), partir en riboul (faire la fête), pok (bisou), kenavo (au revoir), bilig (plaque à crêpes).
 */
(function (racine) {
  var B = racine.Belote, Q = B.Paroles = {};
  B.versions['12_Paroles'] = '1.20';
  Q.AMBIANCES = ['calme', 'taquine', 'grande gueule'];
  /** Chance de parler quand une occasion se présente, selon l'ambiance. */
  var ENVIE = [0.35, 0.5, 0.8];
  /** grogne : dispute son partenaire. moque : chambre les autres. mauvais : mauvais joueur. De 0 à 1, et 2 pour Fredo : il explose à chaque fois (demande de Nicolas). */
  Q.CARACTERES = {
    gaston: { grogne: 0.8, moque: 0.9, mauvais: 0.6 }, odette: { grogne: 0.4, moque: 0.3, mauvais: 0.3 }, marcel: { grogne: 0.7, moque: 0.5, mauvais: 0.4 }, josette: { grogne: 0.6, moque: 1, mauvais: 0.5 },
    firmin: { grogne: 0.9, moque: 0.5, mauvais: 1 }, lucette: { grogne: 0.9, moque: 0.4, mauvais: 0.5 }, aure: { grogne: 0.3, moque: 0.9, mauvais: 0.3 }, fredo: { grogne: 1, moque: 1, mauvais: 2 },
    suze: { grogne: 1, moque: 0.9, mauvais: 0.7 }, papi: { grogne: 1, moque: 0.7, mauvais: 0.6 }, nino: { grogne: 0.2, moque: 0.8, mauvais: 0.8 }, irma: { grogne: 0.5, moque: 0.5, mauvais: 0.7 },
    capitaine: { grogne: 0.9, moque: 0.6, mauvais: 0.4 }, comtesse: { grogne: 0.7, moque: 0.8, mauvais: 0.8 }
  };
  // doux : ambiance taquine et au-dessus. fort : seulement en grande gueule
  var TOUS = {
    passe: { doux: ['Je passe.', 'Passe !', 'Sans moi.', 'Pas cette fois.', 'Avec ça ? Même pas en rêve.', 'J\'ai une main de galérien. Je passe.', 'Des sept, des huit… Je passe.'] },
    prise: { doux: ['Je prends à @ !', 'Allez, @ ! Croche dedans !', '@, c\'est pour moi !', 'Ce sera @ ! Accrochez vos ceintures !'] },
    pli: { doux: ['Merci bien !', 'Par ici la bonne soupe !', 'Et voilà le travail.', 'C\'est pour bibi !', 'Ça, c\'est du beurre salé !'] },
    ami: { doux: ['Bien joué !', 'On a du goût, là !', 'Aux petits oignons !', 'Ça baigne dans le beurre !'] },
    // Le partenaire voit une erreur
    atout: { doux: ['Il fallait jouer atout, {n}.', 'Et les atouts ? On les garde pour la retraite ?'], fort: ['ATOUT ! Tu veux que je le chante en breton ?!', 'L\'atout, {n} ! Tu les couves, ou quoi ?!', 'Tes atouts vont moisir, {n} ! Joue-les !'] },
    coupe: { doux: ['Je tenais le pli, tu sais…', 'Pas besoin de couper : c\'était à nous.'], fort: ['Tu me coupes MOI ?! Mais on est mariés, là !', 'Avec des amis pareils, plus besoin d\'ennemis !', 'Me couper l\'herbe sous le pied, à moi ?!'] },
    points: { doux: ['Je gagnais : tu pouvais charger.', 'Donne-moi des points, la prochaine fois.'], fort: ['Je gagne, et tu me donnes des miettes ?!', 'T\'as des oursins dans les poches, {n} ?!', 'Charge la brouette, {n} ! CHARGE !'] },
    cadeau: { doux: ['Un peu cher, ce pli…', 'Garde tes points pour nous.'], fort: ['C\'est Noël ! Et c\'est {n} qui livre !', 'Et un kouign-amann avec, pour ces messieurs-dames ?!', 'Vas-y, donne-leur aussi les clés de la maison !'] },
    prendre: { doux: ['Tu pouvais le prendre, celui-là.', 'Il était pour toi, ce pli.'], fort: ['Il te tendait les bras, ce pli !', 'Tu attends qu\'il te saute dans la main ?!', 'Tu regardes passer les trains, {n} ?!'] },
    appel: { doux: ['Je t\'avais appelé, pourtant.'], fort: ['Je t\'appelle au biniou, et tu n\'entends rien ?!', 'Allô, {n} ? Y a quelqu\'un au bout du fil ?!'] },
    autre: { doux: ['Hmm… j\'aurais joué autre chose.', 'On en reparlera, {n}.'], fort: ['T\'es à l\'ouest, {n} ! Et pas au bon endroit !', 'Tu pédales dans le far breton, là !', 'T\'as eu ton permis belote dans une galette-saucisse ?!', 'On n\'est pas sortis de l\'auberge…', 'Ma Doué benniget, {n} ! Qu\'est-ce que c\'est que ça ?!', 'C\'est la fin des haricots !'] },
    oubli: { doux: ['Et la belote, {n} ? Tant pis…'], fort: ['LA BELOTE, {n} ! Vingt points à la baille !', 'Et la belote ?! Tu la gardes pour le dessert ?!'] },
    passer: { doux: ['Tu pouvais prendre, je crois.'], fort: ['Passer avec ça ?! Mais c\'était du caviar !', 'Il te fallait quoi, {n} ? Un carton d\'invitation ?!'] },
    encourage: { doux: ['Pas grave, on continue !', 'On va se rattraper !', 'Après la pluie, la crêpe !', 'Même les goélands ratent un poisson !'] },
    // Un beau coup du joueur
    bravo: { doux: ['Quel coup, {n} !', 'Ma Doué, c\'est beau !', 'Alors là, chapeau rond !', 'Du grand art, {n} !'], fort: ['Encadrez-moi ce pli, je le mets au salon !', 'Sonnez, bagad ! {n} vient de jouer !', 'J\'en ai la larme à l\'œil, {n} !'] },
    jaloux: { doux: ['Pas mal, {n}… pas mal.', 'Bien joué, je l\'avoue.'], fort: ['Pff. Même une bernique l\'aurait vu.', 'La chance du débutant. Ça passe avec l\'âge.', 'Ne prends pas le melon, {n} !'] },
    // Chambrer
    vole: { doux: ['Merci pour {c}, {n} !', '{n}, {c} ? Trop aimable !'], fort: ['Kenavo, {c} !', '{c} ? Coupé ! Comme une galette !', 'Un mouchoir, {n} ? J\'en ai à carreaux !', 'Dis au revoir : {c} part en riboul !'] },
    gros: { doux: ['Par ici, les points !', 'Merci, c\'est trop gentil !'], fort: ['Marée haute chez nous, marée basse chez vous !', 'Vous jouez, ou vous décorez ?', 'Doucement, laissez-leur au moins la table !', 'Et je n\'ai même pas posé mon café !'] },
    // Mauvais joueur
    volee: { doux: ['Coupé… évidemment.', 'Et voilà, envolé.'], fort: ['Au voleur ! Appelez les gendarmes !', 'C\'est pas de la belote, c\'est du brigandage !', 'Je venais juste de m\'y attacher !'] },
    rale: { doux: ['Avec des cartes pareilles…', 'Quelle chance ils ont !'], fort: ['Ces cartes sentent le poisson !', 'J\'ai un jeu à caler une armoire !', 'Vous avez un miroir derrière moi, ou quoi ?!', 'Même la pluie est contre moi !'] },
    // Les adversaires entre eux
    dispute: { doux: ['C\'était à nous, {n}…'], fort: ['{n} ! Tu scies la branche, et moi je suis dessus !', 'Tu joues pour qui, {n} ?! Ils te paient ?!'] },
    dispute2: { doux: ['On a fait ce qu\'on a pu.'], fort: ['Tu as pris avec quoi, {n} ?! Avec tes pieds ?!', 'Bravo, {n}. Le naufrage du siècle.', 'La prochaine fois, prends plutôt un café !'] },
    reponse: { doux: ['Oui, bon, ça va…', 'Oups !'], fort: ['Oh, fais pas tout ce reuz pour un pli !', 'Et toi, avec ta tête de homard cuit ?!', 'Prends ma place, alors ! Et mon tabouret !', 'J\'ai glissé, chef !'] },
    // Fin de donne
    dedans: { doux: ['Dedans, {n} ! Merci pour les points !', 'Dedans ! Qui offre le café ?'], fort: ['Dedans ! Comme un pied dans la vase !', 'Tonnerre de Brest, quelle gamelle !', 'Dedans jusqu\'au cou, {n} ! Tu veux un tuba ?'] },
    excuse: { doux: ['Pardon, {n}. J\'y croyais.', 'Celle-là, elle est pour moi.'], fort: ['Le vent a tourné. C\'est la faute du vent.', 'J\'avais un plan. Il est tombé à l\'eau.'] },
    mauvaisePrise: { doux: ['C\'était osé, {n}…', 'On fera mieux à la prochaine.'], fort: ['Tu as pris avec quoi, {n} ?! Un sept et une prière ?!', 'T\'as eu les yeux plus gros que la galette !'] },
    fait: { doux: ['Contrat réussi ! Ça roule !', 'Et un de plus dans la musette !'], fort: ['Emballé, c\'est pesé !', 'Les doigts dans le nez, et le nez dans le cidre !'] },
    faitEux: { doux: ['Et un contrat, un !'], fort: ['Facile ! J\'ai joué d\'une main, l\'autre tenait la crêpe !', 'Vous voulez qu\'on vous explique avec des dessins ?'] },
    capot: { doux: ['CAPOT ! Tous les plis !', 'Capot ! Magnifique !'], fort: ['CAPOT ! Il ne leur reste que les chaises !', 'CAPOT ! Sortez les binious, c\'est fest-noz !'] },
    // Le joueur réfléchit longtemps
    attente: { doux: ['Prends ton temps, {n}.', 'On est bien, ici.'], fort: ['{n} ? Y a une moule qui pousse sur ta chaise.', 'Mon café a eu le temps de geler, {n}…', 'La marée est montée deux fois, {n} !', 'Réveillez-moi quand {n} aura joué.'] },
    // Fin de partie
    gagnee: { doux: ['On a gagné ! Belle équipe, {n} !', 'Quelle partie, {n} !'], fort: ['On les a étalés comme du beurre, {n} !', 'Ce soir, {n}, on part en riboul !'] },
    perdue: { doux: ['On prendra notre revanche.', 'C\'était serré, quand même.'], fort: ['Je n\'avais que des sept ! DES SEPT !', 'On a coulé, mais avec panache !'] },
    gagneeEux: { doux: ['Bien joué quand même, {n}.', 'Belle partie !'], fort: ['Va t\'entraîner avec les mouettes, {n} !', 'Allez, je t\'offre un mouchoir et une crêpe !'] },
    perdueEux: { doux: ['Bien joué, {n}.', 'Tu nous as eus.'], fort: ['J\'ai laissé gagner, par gentillesse.', 'Vous avez eu toutes les cartes, même celles du voisin !'] }
  };
  // Les mots de chacun : ils passent avant les autres
  var PROPRES = {
    gaston: {
      prise: ['Je prends, on verra bien !', 'Hop, @ ! Et que ça saute !'], passe: ['Même moi, je passe ! C\'est dire !'],
      autre: ['Fonce, {n} ! Mais pas dans le mur !', 'Tu joues avec tes sabots, {n} ?!'], gros: ['Boum ! Ça, c\'est du Gaston !', 'Je suis passé comme un tracteur !'], vole: ['Vroum ! {c}, écrasé !'],
      rale: ['Les cartes m\'en veulent ! Je leur ai fait quoi ?!', 'Mon chien joue mieux que ce paquet !'], volee: ['Eh ! J\'avais pas fini de le poser !'], bravo: ['Ça, c\'est de l\'attaque ! Tope là !'], dedans: ['Badaboum, {n} ! Ça a fait trembler la vaisselle !']
    },
    odette: {
      prise: ['Cette fois, je prends.', 'Du solide : @. Comme le granit.'], passe: ['Trop risqué pour moi.', 'Qui va doucement va à la crêperie.'],
      autre: ['On ne lâche pas l\'as pour l\'ombre, {n} !', 'J\'ai failli avaler mon tricot, {n} !'], gros: ['Petit à petit, Odette fait son nid.', 'Et sans décoiffer mon chignon !'], vole: ['{c} ? Dans mon sac à main !'],
      rale: ['Je le sentais dans mon genou gauche.', 'Il va pleuvoir, et c\'est de votre faute.'], volee: ['Voyou ! À mon âge !'], bravo: ['Très joli, {n}. Je te tricote un pull.']
    },
    marcel: {
      prise: ['Tout compte fait, @.'], passe: ['Trop juste. Je passe.', 'Ça ne nourrit pas son homme. Je passe.'],
      autre: ['Bon sang de bois, {n} !', 'Tu mets la charrue avant les bœufs, {n} !'], gros: ['Et l\'addition pour la table d\'en face !', 'C\'est ma tournée… de points !'], vole: ['{c} ? Je te l\'emballe, ou c\'est pour manger ici ?'],
      rale: ['Patron ! Ce paquet a tourné !', 'J\'ai connu des lundis plus gais.'], volee: ['Service non compris, à ce que je vois.'], bravo: ['Celui-là, {n}, c\'est la maison qui régale !']
    },
    josette: {
      prise: ['Et si je prenais… @ ?'], passe: ['Je passe… ou pas. Si, je passe.'],
      autre: ['C\'était une ruse, au moins ? Non ? Aïe.', 'Même mon chat a levé un sourcil, {n}.'], gros: ['Tu ne l\'as pas vue venir, la Josette ?', 'Anguille sous roche ? C\'était moi, l\'anguille !'], vole: ['Surprise, {n} ! {c} a disparu !'],
      rale: ['Hum. J\'ai fait exprès. Évidemment.', 'Je prépare un truc. Un gros truc. Vous verrez.'], volee: ['Bien vu. Je me vengerai. Dors bien.'], bravo: ['Oh, la belle ruse ! Tu as pris des cours ?']
    },
    firmin: {
      prise: ['Je le sens bien : @ !'], passe: ['Pas d\'humeur.', 'Je passe. Et qu\'on ne me parle pas.'],
      autre: ['J\'étais de bonne humeur, {n}. J\'ÉTAIS.', 'Tu me donnes de l\'urticaire, {n} !'], gros: ['Ah ! Le soleil revient !', 'Je vous aime tous. Pour deux minutes.'], vole: ['{c} ! Ça vaut une semaine de vacances !'],
      rale: ['Puisque c\'est ça, je boude. Jusqu\'à mardi.', 'Il pleut dans ma tête.'], volee: ['Voilà. Journée fichue. Merci.'], bravo: ['Je souris, {n} ! Vite, une photo !']
    },
    lucette: {
      prise: ['J\'ai compté : @.'], passe: ['Le compte n\'y est pas.', 'J\'ai fait la division : je passe.'],
      atout: ['Il en restait dehors ! Tu comptes en crêpes, {n} ?!'], autre: ['Une chance sur mille de rater. Bravo, {n}.', 'Même ma calculatrice a soupiré, {n}.'], gros: ['Exactement comme calculé. À la virgule.', 'Deux et deux font… tout pour nous !'], vole: ['Je retiens un, et je garde {c} !'],
      rale: ['Statistiquement, c\'est honteux !', 'J\'exige qu\'on recompte ce paquet !'], volee: ['Erreur de calcul. La tienne, bien sûr.'], bravo: ['Vingt sur vingt, {n}. Et j\'arrondis vers le bas !']
    },
    aure: {
      prise: ['À l\'aventure : @ !', 'Larguez les amarres ! @ !', 'Qui ne tente rien… @ !'], passe: ['Bon, d\'accord, je passe. Snif.'],
      autre: ['Osé ! Raté, mais osé !', 'On saute sans parachute, {n} ? J\'adore !'], gros: ['Youhou ! Encore un tour de manège !', 'Et hop, à l\'abordage du trésor !'], vole: ['Hop, {c} ! Même pas mal, même pas peur !'],
      rale: ['Pff, trop facile pour vous. Je m\'ennuyais.', 'J\'ai sauté dans le vide. C\'était vide.'], volee: ['Rends-le ! C\'était mon préféré !'], bravo: ['Ça, c\'est de l\'aventure ! On repart quand ?'], excuse: ['Oups. L\'aventure a mangé les points.']
    },
    // Le pire perdant du café : jamais sa faute, jamais content, toujours volé
    fredo: {
      prise: ['C\'est raisonnable : @.', 'Bien pesé : @. Et si je perds, c\'est vous.'], passe: ['Restons mesurés.', 'Je passe. Ce paquet me déteste.'],
      atout: ['ATOUT, {n} ! Tu le fais exprès pour me tuer ?!'], coupe: ['MON pli, {n} ! MON PLI ! Je le dirai à Maman !'], points: ['Et mes points ?! Tu veux me voir pleurer ?!'], cadeau: ['Trahison ! TRAHISON ! Tu joues avec eux !'], prendre: ['Prends-le ! PRENDS-LE ! Aaaargh !'],
      autre: ['Si on perd, je raconte à tout le monde que c\'est toi !', 'Je suis calme. JE SUIS TRÈS CALME !', 'Je démissionne, {n} ! Cherche-toi un autre Fredo !'],
      gros: ['HA ! Prenez ça ! Et ça ! Et ENCORE ça !', 'Qui c\'est le patron ?! Dites-le ! Plus fort !'], vole: ['{c} ! À MOI ! Pleure, {n}, pleure !', 'Je vais encadrer {c} dans mes toilettes !'],
      volee: ['AU VOL ! Je veux voir un arbitre !', 'Non, non, NON ! On la rejoue, celle-là !', 'Ça ne compte pas, j\'avais une poussière dans l\'œil !', 'Rends-la-moi, ou je mange le tapis !'],
      rale: ['TRICHEURS ! Montrez vos manches ! TOUTES !', 'J\'arrête la belote. Pour toujours. Distribue.', 'Ce paquet est truqué, la table penche, et la chaise aussi !', 'Je ne boude pas. JE. NE. BOUDE. PAS.', 'Je retiens ma respiration jusqu\'à ce que je gagne !', 'Je tomberais sur le dos que je me casserais le nez !'],
      reponse: ['C\'est pas moi ! C\'est jamais moi !', 'Je n\'écoute pas ! La la la la la !'], dispute: ['{n} ! Je te raye de ma liste d\'anniversaire !'], dispute2: ['C\'est TA faute, {n} ! J\'ai tout filmé !'],
      excuse: ['Dedans ? MOI ? C\'est ta faute, {n} !', 'Je n\'ai pas perdu. J\'ai arrêté de gagner.', 'C\'est le soleil ! Quoi, il pleut ? Alors c\'est la pluie !'], mauvaisePrise: ['Tu m\'as ruiné, {n} ! RUINÉ ! Je vends la voiture !'],
      dedans: ['DEDANS ! Je le fais imprimer sur un tee-shirt !'], capot: ['CAPOT ! Appelez les journaux ! La télé ! Maman !'], fait: ['Tout ça, c\'est grâce à moi. Surtout à moi.'], faitEux: ['Facile ! Je suis le Mozart de la belote !'],
      bravo: ['Pas mal, {n}. C\'est moi qui t\'ai tout appris.'], jaloux: ['Coup de bol ! COUP DE BOL ! Je porte plainte !', 'N\'importe quoi ! Tu as regardé mes cartes !'],
      attente: ['{n}, joue, ou je mange mes cartes !', 'C\'est pour me déconcentrer ? Ça marche, arrête !'],
      gagnee: ['J\'ai gagné ! Bon, toi aussi, {n}. Un peu.'], perdue: ['On a perdu ?! TU as perdu, {n}. Moi, j\'étais là.', 'Partie annulée ! J\'avais mal aux cheveux !'], gagneeEux: ['GAGNÉ ! Je t\'enverrai une carte postale du podium !'],
      perdueEux: ['C\'était l\'échauffement ! La vraie partie commence !', 'Je ne joue plus JAMAIS avec vous. À demain ?', 'Recompte ! RECOMPTE ! Avec un huissier !']
    },
    suze: {
      prise: ['Allez, Tata se lance : @ !'], passe: ['Tata passe son tour.', 'Tata garde ses forces pour les crêpes.'],
      autre: ['{n} ! Viens voir Tata, qu\'on cause !', 'Pas de kouign-amann pour toi, {n} !', 'Ma Doué, {n}, j\'en ai lâché ma bilig !'], coupe: ['Tu coupes Tata ?! TATA ?!'], gros: ['C\'est Tata qui régale !', 'Un bon beurre salé là-dessus, et hop !'], vole: ['Merci mon lapin ! {c}, ça va avec mes rideaux !'],
      rale: ['Oh, vous allez m\'entendre jusqu\'à Quimper !', 'Je sors le rouleau à pâtisserie, moi !'], volee: ['On ne vole pas Tata ! Ça porte malheur !'], bravo: ['Dans mes bras, {n} ! Un pok à Tata !'], excuse: ['Tata a eu un coup de chaud. Ça arrive aux meilleures.'], dedans: ['Dedans, mon canard ! Tata t\'apporte une couverture !']
    },
    papi: {
      prise: ['Regardez bien le maître : @.', 'Papi prend. Rangez les meubles.'], passe: ['Patience. Je passe.', 'J\'ai le temps. J\'ai tout mon temps.'],
      atout: ['Soixante ans que je le dis : ATOUT !'], autre: ['De mon temps, c\'était corvée de patates, {n} !', 'Quel torr-penn tu fais, {n} ! Un vrai casse-tête !', 'Rends-moi mes lunettes, {n}, tu en as plus besoin que moi.'], gros: ['C\'est dans les vieux pots, mes enfants…', 'Et je n\'ai même pas mis mon dentier !'], vole: ['{c} ? Je l\'avais vu venir en 1962.'],
      rale: ['À mon époque, les cartes étaient honnêtes !', 'J\'ai mal joué exprès, pour vous encourager.'], volee: ['On ne respecte plus les anciens ! Ma canne !'], bravo: ['Je n\'aurais pas fait mieux, {n}. Enfin… si.'], excuse: ['Ma sieste me manque. C\'est la seule explication.'], attente: ['Dépêche, {n}, je n\'ai plus vingt ans.']
    },
    nino: {
      prise: ['Moi ! Moi ! @ !'], passe: ['Euh… je passe. C\'est quoi, déjà, l\'atout ?'],
      autre: ['Moi aussi, je fais ça tout le temps ! C\'est grave ?', 'On a le droit de faire ça ?! Trop bien !'], gros: ['Youpi ! On gagne quoi ? Un poney ?', 'J\'ai rien compris, mais on a gagné !'], vole: ['{c} ! Je peux le garder pour ma collection ?'],
      rale: ['C\'est pas juuuste !', 'On fait pouce ? Pouce ! J\'ai dit pouce !'], volee: ['Mais euuuh ! Il était tout neuf !'], bravo: ['Trop fort, {n} ! Tu m\'apprends ?']
    },
    irma: {
      prise: ['Les cartes me l\'ont dit : @.'], passe: ['Mauvais présage.', 'Un korrigan me fait non de la tête.'],
      autre: ['Je l\'avais vu dans ma boule. J\'ai pleuré.', 'Un korrigan t\'a poussé le coude, {n} ?'], gros: ['Je l\'avais prédit ! Hier ! À table !', 'Merlin lui-même n\'aurait pas fait mieux !'], vole: ['Abracadabra ! {c} a changé de main !'],
      rale: ['Les astres sont contre moi. Et la Lune aussi.', 'Quelqu\'un a croisé un chat noir, avouez !'], volee: ['Je te jette un sort, {n} : trois jours de crêpes froides !'], bravo: ['Les étoiles sont avec toi, {n} !']
    },
    capitaine: {
      prise: ['Cap sur @ !', 'Hissez la grand-voile ! @ !'], passe: ['On reste à quai.', 'Avis de tempête. Je passe.'],
      autre: ['On prend l\'eau, {n} ! Écope, ÉCOPE !', 'À fond de cale, {n} ! Avec les sardines !', 'Tu rames avec une fourchette, {n} !'], gros: ['À l\'abordage ! Tout le trésor dans la cale !', 'La pêche est bonne, moussaillons !'], vole: ['{c}, par-dessus bord !'],
      rale: ['Mille sabords ! On a touché un rocher !', 'Tonnerre de Brest ! Qui tient la barre ?!'], volee: ['Pirates ! Rendez-moi mon trésor !'], bravo: ['Bon vent, {n} ! Double ration de biscuits !'], dedans: ['Un naufrage, {n} ! Les mouettes en rient encore !']
    },
    comtesse: {
      prise: ['@, naturellement.'], passe: ['Très peu pour moi.', 'Je ne touche pas à ces cartes sans gants.'],
      autre: ['Voyons, {n}… Mon majordome joue mieux, et il dort !', 'Je m\'évanouis, {n}. Rattrapez-moi. Non, pas toi.'], gros: ['Du panache, enfin ! Applaudissez.', 'Portez ces points au château !'], vole: ['{c} ? Il ira très bien avec mon collier.'],
      rale: ['Quel manque de goût ! Et ces cartes collent !', 'Qu\'on m\'apporte un autre paquet. Et un autre café.'], volee: ['Me couper ! Moi ! Une Comtesse !'], bravo: ['Sublime, {n}. Je te lègue un petit manoir.']
    }
  };
  var derniers = [];
  /**
   * Une phrase, jamais une de celles qu'on vient d'entendre.
   * @param {string} perso Qui parle
   * @param {string} quoi La situation
   * @param {number} ambiance 0 calme, 1 taquine, 2 grande gueule
   * @param {Object} [mots] { n, c, atout }
   */
  Q.phrase = function (perso, quoi, ambiance, mots) {
    var t = TOUS[quoi], p = (PROPRES[perso] || {})[quoi] || [], l = t.doux.slice(), neufs, x;
    // Le fort l'emporte en grande gueule ; les mots à soi comptent double
    if (ambiance > 1 && t.fort) l = l.slice(0, 1).concat(t.fort, t.fort);
    if (ambiance > 0 || quoi === 'prise' || quoi === 'passe' || quoi === 'bravo') l = l.concat(p, p, p);
    neufs = l.filter(function (y) { return derniers.indexOf(y) < 0; });
    if (neufs.length) l = neufs;
    x = l[Math.floor(Math.random() * l.length)];
    derniers = derniers.concat(x).slice(-40);
    mots = mots || {};
    x = x.replace(/\{n\}/g, mots.n || '').replace(/\{c\}/g, mots.c || 'ce pli').replace('@', mots.atout || '');
    return x.charAt(0).toUpperCase() + x.slice(1);
  };
  Q.toutes = function () {
    var l = [];
    [TOUS].concat(Object.keys(PROPRES).map(function (k) { return PROPRES[k]; })).forEach(function (o) { Object.keys(o).forEach(function (k) { l = l.concat(Array.isArray(o[k]) ? o[k] : o[k].doux.concat(o[k].fort || [])); }); });
    return l;
  };
  /** Celui qui ne supporte pas de perdre : la table en tremble. */
  Q.explose = function (perso) { return !!perso && trait(perso, 'mauvais') > 1; };
  function trait(perso, quel) { return (Q.CARACTERES[perso] || { grogne: 0.5, moque: 0.5, mauvais: 0.5 })[quel]; }
  /** Parle-t-il ? force : importance de l'occasion, 1 en temps normal. */
  Q.veut = function (perso, quel, ambiance, force) { return Math.random() < ENVIE[ambiance] * (force || 1) * (quel ? 0.35 + 0.65 * trait(perso, quel) : 1); };
  /**
   * Ce qu'un pli donne envie de dire, d'après ce que tout le monde a vu.
   * @param {Object} t Pli fini { entame, cartes, gagnant, points }
   * @param {number} atout
   * @param {string[]} persos Personnage de chaque place, '' pour le joueur
   * @param {Object} R Règles
   * @return {{p: number, quoi: string, humeur: string, a: number, c: string, reponse: ?Object}|null} Une seule réplique par pli
   */
  Q.surPli = function (t, atout, persos, ambiance, R) {
    var g = t.gagnant, forte = t.cartes[g - t.entame + 4 & 3], victime = -1, carte = -1, k, p, c, avant, ami = g + 2 & 3, l = [], autre;
    for (k = 0; k < 4; k++) {
      p = t.entame + k & 3;
      c = t.cartes[k];
      if ((p & 1) !== (g & 1) && c >> 3 !== atout && R.points(c, atout) >= 10 && (carte < 0 || R.points(c, atout) > R.points(carte, atout))) {
        victime = p;
        carte = c;
      }
    }
    var volee = victime >= 0 && forte >> 3 === atout && t.cartes[0] >> 3 !== atout, nomme = carte < 0 ? '' : (carte & 7) === 7 ? 'l\'as' : 'le dix';
    // Un ordinateur coupe son propre partenaire, qui tenait le pli
    if (g && ambiance && forte >> 3 === atout && t.cartes[0] >> 3 !== atout && persos[ami]) {
      k = g - t.entame + 4 & 3;
      avant = t.cartes.slice(0, k);
      if (k > 1 && (t.entame + R.maitre(avant, atout) & 3) === ami && R.points(avant[R.maitre(avant, atout)], atout) >= 10 && Q.veut(persos[ami], 'grogne', ambiance)) return { p: ami, quoi: 'dispute', humeur: 'colere', a: g, reponse: { p: g, quoi: 'reponse', humeur: 'fache' } };
    }
    if (ambiance && volee) {
      [g, ami].forEach(function (x) { if (x) l.push({ p: x, quoi: 'vole', humeur: 'rire', a: victime, c: nomme, trait: 'moque', force: 1.1 }); });
      if (victime) l.push({ p: victime, quoi: 'volee', humeur: 'colere', a: g, trait: 'mauvais', force: 1.2 });
    }
    if (ambiance && t.points >= 24) {
      [g, ami].forEach(function (x) { if (x) l.push({ p: x, quoi: 'gros', humeur: 'rire', a: g & 1 ? 0 : 1, trait: 'moque', force: 0.6 }); });
      [g + 1 & 3, g + 3 & 3].forEach(function (x) { if (x) l.push({ p: x, quoi: 'rale', humeur: 'boude', a: g, trait: 'mauvais', force: 0.6 }); });
    }
    // Le pire perdant du café râle même pour un petit pli
    if (ambiance && t.points >= 13 && t.points < 24) [g + 1 & 3, g + 3 & 3].forEach(function (x) { if (x && Q.explose(persos[x])) l.push({ p: x, quoi: 'rale', humeur: 'colere', a: g, trait: 'mauvais', force: 0.3 }); });
    if (!g && t.points >= 21) l.push({ p: 2, quoi: 'ami', humeur: 'content', a: 0, force: 0.6 });
    else if (g && t.points >= 14) l.push({ p: g, quoi: 'pli', humeur: 'content', a: 0, force: 0.4 });
    // Au hasard parmi ceux qui ont envie de parler
    l.sort(function () { return Math.random() - 0.5; }).sort(function (x, y) { return (Q.explose(persos[y.p]) && y.trait === 'mauvais') - (Q.explose(persos[x.p]) && x.trait === 'mauvais'); });
    autre = l.filter(function (x) { return Q.veut(persos[x.p], x.trait, ambiance, x.force); })[0];
    return autre || null;
  };
  /**
   * La scène de fin de donne : une ou deux répliques.
   * @param {Object} o { preneur, resultat, capot, prise : jugement de la prise du joueur ou null }
   */
  Q.surDonne = function (o, persos, ambiance) {
    var t = o.preneur, camp = t & 1, l = [], eux = Q.explose(persos[1]) ? 1 : Q.explose(persos[3]) ? 3 : Math.random() < 0.5 ? 1 : 3, moi = t === 0;
    if (o.resultat === 'litige') return l;
    if (o.capot >= 0) return o.capot ? [{ p: eux, quoi: 'capot', humeur: 'rire', a: 0 }, ambiance ? { p: 2, quoi: 'rale', humeur: 'boude', a: 0 } : { p: 2, quoi: 'encourage', humeur: 'content', a: 0 }] : [{ p: 2, quoi: 'capot', humeur: 'content', a: 0 }].concat(ambiance ? { p: eux, quoi: 'rale', humeur: 'colere', a: 0 } : []);
    if (o.resultat === 'dedans') {
      if (camp) {
        l.push({ p: 2, quoi: ambiance ? 'dedans' : 'ami', humeur: ambiance ? 'rire' : 'content', a: t });
        if (ambiance) l.push(Q.explose(persos[t]) ? { p: t, quoi: 'rale', humeur: 'colere', a: 0 } : { p: t + 2 & 3, quoi: 'dispute2', humeur: 'colere', a: t });
      } else {
        if (moi) l.push(ambiance ? { p: 2, quoi: 'mauvaisePrise', humeur: 'colere', a: 0 } : { p: 2, quoi: 'encourage', humeur: 'content', a: 0 });
        else l.push({ p: 2, quoi: 'excuse', humeur: ambiance > 1 && trait(persos[2], 'mauvais') > 0.5 ? 'boude' : 'fache', a: 0 });
        if (ambiance) l.push({ p: eux, quoi: 'dedans', humeur: 'rire', a: moi ? 0 : 2 });
      }
      return l;
    }
    if (camp) return Math.random() < ENVIE[ambiance] ? [ambiance ? { p: t, quoi: 'faitEux', humeur: 'rire', a: 0 } : { p: 2, quoi: 'encourage', humeur: 'content', a: 0 }] : [];
    l.push({ p: 2, quoi: 'fait', humeur: 'content', a: 0 });
    if (ambiance && Q.veut(persos[eux], 'mauvais', ambiance)) l.push({ p: eux, quoi: 'rale', humeur: 'boude', a: 0 });
    return l;
  };
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : globalThis);
