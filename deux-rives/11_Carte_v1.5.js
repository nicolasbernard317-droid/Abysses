/**
 * 11_Carte - v1.5 - 29/12/2026
 * Écran de conquête : choix d'une armée, déplacement, tour de l'ordinateur et enchaînement des combats.
 */
(function () {
  var DR = window.DR, D = DR.Dessin, O = DR.Outils, F = DR.Decors, S = DR.Son, R = DR.Regles, borner = DR.borner, H = DR.Histoire;
  DR.versions['11_Carte'] = '1.5';
  var FIN = { x: 1010, y: 664, l: 250, h: 48 }, ACHAT = { x: 1010, y: 604, l: 250, h: 48 };
  var SURPRISES = {
    banquet: ['Banquet !', 'Cette armée a trop mangé, elle ne bouge pas'],
    foire: ['Jour de foire !', R.FOIRE + ' écus de plus dans cette région'],
    brume: ['Brume épaisse !', 'Aucun navire ne prend la mer']
  };
  function place(region) { return { x: DR.REGIONS[region].x, y: DR.REGIONS[region].y + 22 }; }

  DR.scenes.carte = function (o) {
    var e = DR.Jeu.partie, s = { t: 0, total: 0, phase: 'debut', arme: null, vise: null, annonce: null, p: [], voyage: null, menu: null, conseil: '', bele: 0 }, voile = null;
    s.entrer = function () {
      S.jouer('carte');
      F.carte();
      repeindre();
      if (o && o.annonce) annoncer(o.annonce[0], o.annonce[1], o.annonce[2]);
      s.phase = e.debute ? 'jeu' : 'debut';
      s.t = 0;
    };
    function repeindre() { voile = F.couleurs(e.prop); }
    function humain() { return DR.Jeu.joueurDe(e.camp) >= 0; }
    function annoncer(titre, sous, camp, blague) { s.annonce = { titre: titre, sous: sous, camp: camp === undefined ? -1 : camp, t: 0, blague: blague }; }
    function cibles() { return s.arme ? R.cibles(e, s.arme) : []; }
    /** Éléments que la croix peut atteindre : armées prêtes, ou destinations, et le bouton de fin. */
    function points() {
      var l = s.arme ? cibles().map(function (c) { return { x: place(c.region).x, y: place(c.region).y, cible: c }; }) : R.pretes(e).map(function (a) { return { x: place(a.region).x, y: place(a.region).y, armee: a }; });
      if (!s.arme) {
        l.push({ x: FIN.x + FIN.l / 2, y: FIN.y + 20, fin: true });
        if (R.achats(e).length) l.push({ x: ACHAT.x + ACHAT.l / 2, y: ACHAT.y + 20, achat: true });
        else if (defiable()) l.push({ x: ACHAT.x + ACHAT.l / 2, y: ACHAT.y + 20, defi: true });
      }
      return l;
    }
    /** « +9 écus : capitale 4, ports 4, régions 1 » */
    function gains(info) {
      var ports = 0, autres = 0, cap = 0;
      e.prop.forEach(function (p, i) {
        if (p !== e.camp) return;
        if (i === R.capitale[e.camp]) cap = R.rapport(i, e.camp);
        else if (DR.REGIONS[i].t === 'port') ports += R.rapport(i, e.camp);
        else autres += R.rapport(i, e.camp);
      });
      var l = [cap && 'capitale ' + cap, ports && 'ports ' + ports, autres && 'régions ' + autres, info.gain > cap + ports + autres && 'foire ' + (info.gain - cap - ports - autres)].filter(Boolean);
      return '+' + info.gain + ' écus : ' + l.join(', ');
    }
    function meme(a, b) { return !!a && !!b && (a.fin ? !!b.fin : a.achat ? !!b.achat : a.defi ? !!b.defi : a.armee ? a.armee === b.armee : !!b.cible && a.cible.region === b.cible.region); }
    function viser(cmdJ) {
      var l = points(), i = l.findIndex(function (p) { return meme(p, s.vise); });
      if (i < 0) {
        s.vise = meilleur(l);
        return;
      }
      s.vise = l[i];
      var dx = (cmdJ.r ? 1 : 0) - (cmdJ.g ? 1 : 0), dy = (cmdJ.d ? 1 : 0) - (cmdJ.h ? 1 : 0), n = null, min = 1e9;
      if (!dx && !dy) return;
      l.forEach(function (p) {
        var ex = p.x - s.vise.x, ey = p.y - s.vise.y, devant = ex * dx + ey * dy, cote = Math.abs(ex * dy) + Math.abs(ey * dx), note = devant + 2.2 * cote;
        if (devant > 8 && note < min) {
          min = note;
          n = p;
        }
      });
      if (!n) return;
      s.vise = n;
      S.effet('menu');
    }
    /** Le bon choix est déjà visé : le coup que l'ordinateur jouerait. */
    function meilleur(l) {
      var c = R.coup(e, 2, function () { return 0.5; }), i = -1;
      if (c && s.arme) i = l.findIndex(function (p) { return p.cible && c.armee === s.arme && p.cible.region === c.cible.region; });
      if (c && !s.arme) i = l.findIndex(function (p) { return p.armee === c.armee; });
      return l[Math.max(0, i)];
    }
    function valider() {
      if (!s.vise) return;
      if (s.vise.fin) {
        finir();
        return;
      }
      S.effet('oui');
      if (s.vise.achat) {
        proposerAchat();
        return;
      }
      if (s.vise.defi) {
        proposerDefi();
        return;
      }
      if (s.vise.armee) {
        s.arme = s.vise.armee;
        s.vise = null;
        return;
      }
      partir(s.arme, s.vise.cible);
    }
    function partir(a, c) {
      s.arme = null;
      s.vise = null;
      s.voyage = { a: a, c: c, de: place(a.region), vers: place(c.region), t: 0, mer: R.parMer(a.region, c.region) };
      s.phase = 'voyage';
      if (c.type === 'bataille' || c.type === 'naval' || c.type === 'donjon') S.partirAttaque(a.camp, c.type);
    }
    function finir() {
      S.effet('oui');
      R.finTour(e);
      s.arme = s.vise = null;
      if (termine()) return;
      s.phase = 'debut';
      s.t = 0;
      DR.Jeu.sauver();
    }
    function termine() {
      if (e.fini === null) return false;
      DR.Jeu.finir();
      return true;
    }
    function suite(annonce) {
      if (termine()) return;
      DR.Jeu.sauver();
      DR.Jeu.aller('carte', { annonce: annonce });
    }
    function rapide(texte, sous, camp, blague) {
      repeindre();
      annoncer(texte, sous, camp, blague);
      if (termine()) return;
      s.phase = 'jeu';
      s.t = 0;
      DR.Jeu.sauver();
    }
    function compter(gagnant) {
      if (e.joueurs !== 1) return;
      e.serie = DR.Jeu.joueurDe(gagnant) >= 0 ? 0 : (e.serie || 0) + 1;
    }
    function aTerre(a, region, debarquement) {
      var d = R.armeeEn(e, region), c = a.camp, forces = c ? [d.force, a.force] : [a.force, d.force], chefs = c ? [R.chefsDe(d), R.chefsDe(a)] : [R.chefsDe(a), R.chefsDe(d)];
      function apres(gagnant, reste) {
        compter(gagnant);
        if (chefs[1 - gagnant].length) DR.Jeu.medaille('prise', gagnant);
        R.apresBataille(e, a, region, gagnant === c, reste);
        if (gagnant === c && debarquement) DR.Jeu.medaille('debarquement', c);
      }
      if (!DR.Jeu.joue('batailles')) {
        var r = R.batailleAuto(R.poids(a), R.poids(d)), g = r.gagne ? c : 1 - c, prise = DR.sortDesChefs(chefs[1 - g], 1 - g);
        apres(g, r.reste);
        S.effet('coup');
        rapide('Les ' + DR.CAMPS[g].nom + ' gagnent !', 'Bataille de ' + DR.REGIONS[region].nom, g, prise);
        return;
      }
      DR.Jeu.aller('bataille', { region: region, attaquant: c, forces: forces, chefs: chefs, debarquement: debarquement, fini: function (gagnant, reste) {
        apres(gagnant, reste);
        suite();
      } });
    }
    function enMer(a, region) {
      var d = R.armeeEn(e, region), c = a.camp, forces = c ? [d.force, a.force] : [a.force, d.force], chefs = c ? [R.chefsDe(d), R.chefsDe(a)] : [R.chefsDe(a), R.chefsDe(d)];
      if (!DR.Jeu.joue('batailles')) {
        var r = R.batailleAuto(R.poids(a), R.poids(d)), prise = DR.sortDesChefs(chefs[c], c);
        if (R.apresNaval(e, a, region, r.gagne, r.reste)) aTerre(a, region, true);
        else {
          compter(1 - c);
          rapide('Flotte repoussée !', DR.REGIONS[region].nom + ' résiste', 1 - c, prise);
        }
        return;
      }
      DR.Jeu.aller('naval', { region: region, attaquant: c, forces: forces, chefs: chefs, fini: function (gagnant, reste) {
        if (gagnant === c) DR.Jeu.medaille('naval', c);
        else if (chefs[c].length) DR.Jeu.medaille('prise', gagnant);
        if (R.apresNaval(e, a, region, gagnant === c, reste)) aTerre(a, region, true);
        else {
          compter(gagnant);
          suite();
        }
      } });
    }
    function arriver() {
      var v = s.voyage, a = v.a, c = v.c;
      s.voyage = null;
      if (c.type === 'bataille') aTerre(a, c.region, false);
      else if (c.type === 'naval') enMer(a, c.region);
      else if (c.type === 'donjon') {
        if (DR.Jeu.joue('raids')) DR.Jeu.aller('donjon', { region: c.region, attaquant: a.camp, fini: function (gagne) {
          if (gagne) DR.Jeu.medaille('donjon', a.camp);
          R.apresDonjon(e, a, c.region, gagne);
          suite();
        } });
        else {
          var g = Math.random() < 0.6;
          R.apresDonjon(e, a, c.region, g);
          rapide(g ? 'Donjon pris !' : 'Le donjon résiste !', DR.REGIONS[c.region].nom, g ? a.camp : 1 - a.camp);
        }
      } else {
        var neuve = e.prop[c.region] !== a.camp;
        R.avancer(e, a, c.region);
        S.effet(neuve ? 'tour' : 'pas');
        if (neuve) O.eclat(s.p, 16, { x: place(c.region).x, y: place(c.region).y - 20, v: 130, monte: 60, g: 200, vie: 0.8, r: 7, c: [DR.CAMPS[a.camp].clair, '#fff', '#ffd15c'], forme: 'papier' });
        repeindre();
        if (termine()) return;
        DR.Jeu.sauver();
        s.phase = 'jeu';
        s.t = 0;
      }
    }
    function proposerRaid() {
      if (!R.raidPossible(e) || !DR.Jeu.joue('raids')) return false;
      function raid() {
        S.partirAttaque(e.camp, 'poursuite');
        DR.Jeu.aller('poursuite', { attaquant: e.camp, fini: function (n) {
          var pris = R.apresRaid(e, n);
          if (pris >= 8) DR.Jeu.medaille('tresor', e.camp);
          suite([pris + ' écus volés !', 'Le butin est à l\'abri', e.camp]);
        } });
      }
      if (!humain()) {
        if (Math.random() < 0.6) {
          raid();
          return true;
        }
        e.raidTour[e.camp] = e.tour;
        return false;
      }
      s.phase = 'raid';
      s.menu = O.menu([{ t: 'À l\'abordage !', f: raid }, { t: 'Pas maintenant', f: function () { s.phase = 'jeu'; s.menu = null; e.raidTour[e.camp] = e.tour; } }], { x: 440, y: 380, l: 400, h: 70, ecart: 18 });
      return true;
    }

    function defiable() { return DR.Jeu.joue('raids') && R.defiPossible(e); }
    /** Le camp qui perd, sans assez d'écus pour une armée, défie l'autre au tir. L'ordinateur aussi, une fois sur deux. */
    function proposerDefi() {
      if (!defiable()) return false;
      function defier() {
        S.partirAttaque(e.camp, 'defi');
        DR.Jeu.aller('defi', { attaquant: e.camp, fini: function (g) {
          var pris = R.apresDefi(e, g);
          suite([pris + (pris > 1 ? ' écus' : ' écu') + ' pour les ' + DR.CAMPS[g].nom + ' !', 'Le défi est terminé', g]);
        } });
      }
      if (!humain()) {
        if (Math.random() < 0.5) return false;
        defier();
        return true;
      }
      s.phase = 'defi';
      s.menu = O.menu([{ t: 'Lancer le défi !', f: defier }, { t: 'Pas maintenant', f: function () { s.phase = 'jeu'; s.menu = null; s.vise = null; e.defiRefus = e.tour; } }], { x: 440, y: 420, l: 400, h: 66, ecart: 16 });
      return true;
    }
    /** Le joueur dépense ses écus : une armée neuve, ou un renfort pour l'armée de son choix. */
    function proposerAchat() {
      var l = R.achats(e);
      if (!l.length) return false;
      function fermer() {
        s.phase = 'jeu';
        s.menu = null;
        s.vise = null;
      }
      s.phase = 'achat';
      s.menu = O.menu(l.map(function (a) {
        var nom = DR.REGIONS[a.region].nom;
        return { t: a.type === 'armee' ? 'Nouvelle armée à ' + nom : 'Renforcer l\'armée de ' + nom, s: a.type === 'armee' ? 'Force 1' : 'Force ' + a.force + ', elle passe à ' + (a.force + 1), f: function () {
          fermer();
          if (!R.acheter(e, a)) return;
          S.effet('ecu');
          O.eclat(s.p, 20, { x: place(a.region).x, y: place(a.region).y - 30, v: 150, monte: 70, g: 220, vie: 0.9, r: 7, c: ['#ffd15c', '#fff', DR.CAMPS[e.camp].clair], forme: 'papier' });
          annoncer(a.type === 'armee' ? 'Nouvelle armée !' : 'Des renforts !', nom + ', il te reste ' + Math.floor(e.coffre[e.camp]) + ' écus', e.camp, H.phrase('renfort'));
          DR.Jeu.sauver();
        } };
      }).concat({ t: 'Garder mes écus', f: fermer }), { x: 340, y: 236, l: 600, h: 66, ecart: 12 });
      return true;
    }
    /** Un chef prisonnier peut revenir tout de suite, contre des écus. */
    function proposerRancon() {
      var p = R.rachetable(e), k = p && DR.CHEFS[p.chef];
      if (!p) return false;
      function payer() {
        R.racheter(e, p);
        S.effet('ecu');
        annoncer(k.nom + ' est de retour !', 'Madame Topaze a fait l\'échange. Elle garde la monnaie.', e.camp);
        DR.Jeu.sauver();
        s.phase = 'jeu';
        s.menu = null;
        s.vise = null;
      }
      if (!humain()) {
        if (DR.Jeu.niveauDe(e.camp) && Math.random() < 0.5) payer();
        return !!s.annonce;
      }
      s.phase = 'rancon';
      s.rancon = p;
      s.menu = O.menu([{ t: 'Payer ' + R.RANCON + ' écus', f: payer }, { t: 'Attendre', f: function () { p.refus = true; s.phase = 'jeu'; s.menu = null; } }], { x: 440, y: 380, l: 400, h: 70, ecart: 18 });
      return true;
    }

    s.maj = function (cmd) {
      s.total += cmd.dt;
      s.t += cmd.dt;
      s.bele -= cmd.dt;
      O.majParticules(s.p, cmd.dt);
      if (s.annonce) {
        s.annonce.t += cmd.dt;
        if (s.annonce.t > (s.annonce.blague ? 3.6 : 2.6) || s.annonce.t > 0.35 && (cmd.tous.a || cmd.clics.length)) s.annonce = null;
        return;
      }
      if (s.phase === 'debut') {
        var recit = H.duTour(e, humain());
        if (recit) {
          DR.Jeu.sauver();
          DR.Jeu.aller('recit', { scenes: [recit], suite: function () { DR.Jeu.aller('carte'); } });
          s.phase = 'recit';
          return;
        }
        var info = R.debutTour(e, null, humain()), qui = DR.Jeu.nomDe(e.camp);
        // Coup de pouce à celui qui perd souvent
        if (humain() && DR.Jeu.enSerie(e) && !info.renfort && e.niveau < 2) {
          e.coffre[e.camp] = Math.max(e.coffre[e.camp], R.PRIX_ARMEE - 4);
        }
        if (humain()) {
          DR.Jeu.memoriser();
          DR.Jeu.sauver();
        }
        if (info.gain) S.effet('ecu');
        s.phase = 'jeu';
        s.t = 0;
        s.vise = null;
        if (info.surprise) annoncer(SURPRISES[info.surprise.type][0], info.surprise.region >= 0 ? DR.REGIONS[info.surprise.region].nom + ' : ' + SURPRISES[info.surprise.type][1].charAt(0).toLowerCase() + SURPRISES[info.surprise.type][1].slice(1) : SURPRISES[info.surprise.type][1], -1, H.phrase(info.surprise.type));
        else annoncer(humain() ? (e.joueurs === 2 ? 'À toi, ' + qui + ' !' : 'À toi de jouer !') : 'Tour des ' + DR.CAMPS[e.camp].nom, info.renfort ? 'Une nouvelle armée arrive à ' + DR.REGIONS[R.capitale[e.camp]].nom : info.gain ? gains(info) : 'Conquiers la capitale ennemie', e.camp, info.retours.length ? info.retours.map(function (k) { return DR.CHEFS[k].nom; }).join(' et ') + (info.retours.length > 1 ? ' sont de retour !' : ' est de retour !') : info.renfort ? H.phrase('renfort') : '');
        s.raid = s.rachat = s.defi = true;
        s.achat = humain();
        return;
      }
      if (s.phase === 'voyage') {
        s.voyage.t += cmd.dt / 0.65;
        if (Math.random() < 0.3) S.effet(s.voyage.mer ? 'coffre' : 'pas');
        if (s.voyage.t >= 1) arriver();
        return;
      }
      if (s.rachat) {
        s.rachat = false;
        if (proposerRancon()) return;
      }
      if (s.phase === 'rancon' || s.phase === 'achat') {
        O.majMenu(s.menu, cmd, s.menu.options[s.menu.options.length - 1].f);
        return;
      }
      if (s.achat) {
        s.achat = false;
        if (proposerAchat()) return;
      }
      if (s.raid) {
        s.raid = false;
        if (proposerRaid()) return;
      }
      if (s.phase === 'raid' || s.phase === 'defi') {
        O.majMenu(s.menu, cmd, s.menu.options[1].f);
        return;
      }
      if (s.defi) {
        s.defi = false;
        if (proposerDefi()) return;
      }
      if (!humain()) {
        if (s.t < 0.55) return;
        s.t = 0;
        var c = R.coup(e, DR.Jeu.niveauDe(e.camp));
        if (c) partir(c.armee, c.cible);
        else finir();
        return;
      }
      // Plus rien à déplacer : le tour finit seul, sauf s'il reste de quoi acheter
      if (!R.pretes(e).length && !R.achats(e).length && !(defiable() && e.defiRefus !== e.tour)) {
        if (s.t > 0.7) finir();
        return;
      }
      jouer(cmd);
    };
    function jouer(cmd) {
      var j = e.joueurs === 2 ? cmd.joueurs[DR.Jeu.joueurDe(e.camp)] : cmd.tous;
      viser(j);
      cmd.clics.forEach(function (p) {
        if (p.x > FIN.x && p.y > FIN.y - 8) {
          s.vise = { fin: true };
          valider();
          return;
        }
        if (p.x > ACHAT.x && p.y > ACHAT.y - 6 && !s.arme && (R.achats(e).length || defiable())) {
          s.vise = R.achats(e).length ? { achat: true } : { defi: true };
          valider();
          return;
        }
        var l = points().filter(function (q) { return !q.fin && !q.achat && !q.defi && Math.abs(q.x - p.x) < 72 && p.y > q.y - 90 && p.y < q.y + 34; }).sort(function (a, b) { return Math.hypot(a.x - p.x, a.y - 30 - p.y) - Math.hypot(b.x - p.x, b.y - 30 - p.y); })[0];
        if (l) {
          s.vise = l;
          valider();
        } else if (s.arme) {
          var autre = R.pretes(e).filter(function (a) { return Math.hypot(place(a.region).x - p.x, place(a.region).y - 30 - p.y) < 66; })[0];
          s.arme = autre || null;
          s.vise = null;
        } else if (H.saluer(DR.Jeu.horloge, p)) s.bele = 1.5;
      });
      if (s.phase !== 'jeu') return;
      if (j.a) valider();
      else if (j.b && s.arme) {
        S.effet('non');
        s.vise = { armee: s.arme };
        s.arme = null;
      } else if (j.b && H.saluer(DR.Jeu.horloge)) s.bele = 1.5;
    }

    function dessinerArmee(x, a, px, py, sens, marche) {
      var l = [['tireur', 0, 0]], k = 0.55, saut = 0, prete = a.camp === e.camp && humain() && !a.joue && s.phase === 'jeu' && !R.bloquee(e, a), f = marche ? Math.floor(s.total * 12) % 6 : 0;
      if (a.force >= 2) l = [['cavalier', -10, -7], ['tireur', 20, 3]];
      if (a.force >= 3) l = [['cata', -14, -11], ['cavalier', 18, -5], ['tireur', -8, 6]];
      if (prete) saut = Math.abs(Math.sin(s.total * 4 + a.id)) * 5;
      D.ombre(x, px, py + 2, 26 + a.force * 5, 9);
      if (marche && s.voyage && s.voyage.mer) {
        D.poser(x, D.navire(a.camp, 0), px, py, sens, 0.34, Math.sin(s.total * 6) * 0.05);
      } else l.forEach(function (u) {
        var pose = marche && u[0] !== 'cata' ? 'marche' : 'pose';
        D.poser(x, D.soldat(u[0], a.camp, pose, pose === 'marche' ? f : u[0] === 'cavalier' ? -1 : 0), px + u[1] * sens, py + u[2] - saut, sens, k);
      });
      if (a.joue && a.camp === e.camp && !marche) O.texte(x, 'z z', px + 24, py - 52, { taille: 20, couleur: '#dcebfb', contour: '#20202c' });
      D.bouclier(x, px - 30, py - 4, 14, a.camp);
      D.rond(x, px - 30, py - 4, 10, 10, '#fff', 1.6);
      O.texte(x, String(a.force), px - 30, py - 3, { taille: 18, couleur: '#20202c' });
      R.chefsDe(a).forEach(function (q, i) { medaillon(x, q, px + 32 * sens * (i ? 1.9 : 1) + (sens < 0 ? 0 : 6), py - 62 - i * 4, 21); });
      if (R.bloquee(e, a)) O.texte(x, 'Banquet !', px, py - 76, { taille: 22, titre: true, couleur: '#ffd15c', contour: '#20202c' });
    }
    /** Tête d'un chef dans un rond à la couleur de son camp, gardée en image : elle est redessinée à chaque instant. */
    function medaillon(x, qui, px, py, r) {
      var c = DR.CHEFS[qui].camp, m = r + 4;
      D.poser(x, D.image('medaillon' + qui + r, 2 * m, 2 * m, m, m, function (d) {
        D.rond(d, 0, 0, r, r, DR.CAMPS[c].clair, 0);
        d.save();
        d.beginPath();
        d.arc(0, 0, r, 0, 6.29);
        d.clip();
        D.poser(d, H.portrait(qui, 1, false), 0, r * 1.86, c ? -1 : 1, r / 98);
        d.restore();
        D.rond(d, 0, 0, r, r, null, 3);
        d.lineWidth = 2;
        d.strokeStyle = '#ffd15c';
        d.stroke();
      }), px, py, 1, 1);
    }
    /** Les chefs de chaque camp, sous son panneau. Derrière des barreaux : prisonnier, avec le nombre de tours. */
    function chefs(x) {
      Object.keys(DR.CHEFS).forEach(function (q, n) {
        var c = DR.CHEFS[q].camp, i = n % 2, px = c ? 1238 - i * 62 : 42 + i * 62, p = R.captifs(e, c).filter(function (k) { return k.chef === q; })[0];
        medaillon(x, q, px, 98, 26);
        if (!p) return;
        D.rond(x, px, 98, 26, 26, 'rgba(0,14,44,.3)', 0);
        [-12, 0, 12].forEach(function (d) { D.membre(x, [px + d, 80, px + d, 116], '#9aa5b1', 2.5); });
        O.texte(x, String(Math.max(1, p.retour - e.tour)), px, 134, { taille: 24, titre: true, couleur: '#ffd15c', contour: '#20202c' });
      });
    }
    /** Une pièce et un nombre sur chaque région : ce qu'elle rapporte à chaque tour. */
    function rapports(x) {
      DR.REGIONS.forEach(function (r, i) {
        var n = R.rapport(i, e.prop[i] === 1 - e.camp && i !== R.capitale[e.camp] ? 1 - e.camp : e.camp), px = r.x + (r.t === 'capitale' ? 62 : 40), py = r.y + 8;
        O.ecu(x, px, py, 11);
        O.texte(x, '+' + n, px + 14, py + 1, { taille: n > 1 ? 24 : 20, titre: true, aligne: 'left', couleur: n > 1 ? '#ffd15c' : '#fff', contour: '#20202c' });
      });
    }
    function drapeau(x, px, py, c) {
      if (c < 0) return;
      D.membre(x, [px, py, px, py - 34], '#7f4f22', 2.4);
      var v = Math.sin(s.total * 5 + px) * 3;
      x.beginPath();
      x.moveTo(px + 1, py - 34);
      x.quadraticCurveTo(px + 12, py - 38 + v, px + 25, py - 31 + v);
      x.lineTo(px + 24, py - 18 + v);
      x.quadraticCurveTo(px + 12, py - 23 + v, px + 1, py - 18);
      x.closePath();
      x.fillStyle = DR.CAMPS[c].vif;
      x.fill();
      x.lineWidth = 1.8;
      x.strokeStyle = '#20202c';
      x.stroke();
    }
    s.dessiner = function (x) {
      x.drawImage(F.carte(), 0, 0, 1280, 720);
      x.drawImage(voile, 0, 0, 1280, 720);
      DR.REGIONS.forEach(function (r, i) {
        var c = e.prop[i];
        if (r.t === 'capitale') {
          D.ombre(x, r.x, r.y - 6, 62, 16);
          D.poser(x, D.capitale(i ? 1 : 0), r.x, r.y - 4, 1, 0.92);
          if (c >= 0 && c !== (i ? 1 : 0)) drapeau(x, r.x, r.y - 80, c);
        } else {
          D.ombre(x, r.x, r.y - 3, 34, 9);
          D.poser(x, D.objet(r.t === 'port' ? 'port' : r.t === 'ile' ? 'ile' : 'hameau'), r.x, r.y - 2, 1, 1.05);
          drapeau(x, r.x + 34, r.y - 6, c);
        }
        if (e.surprise && e.surprise.type === 'foire' && e.surprise.region === i) O.texte(x, 'Foire', r.x, r.y - 48, { taille: 22, titre: true, couleur: '#ffd15c', contour: '#20202c' });
      });
      if (e.surprise && e.surprise.type === 'brume') [[655, 160], [655, 575], [552, 362], [736, 362]].forEach(function (p) {
        for (var i = 0; i < 6; i++) D.rond(x, p[0] + Math.cos(i * 1.2 + s.total * 0.4) * 34, p[1] + Math.sin(i * 2.1) * 26, 36, 17, 'rgba(235,242,248,.5)', 0);
        O.texte(x, 'Brume', p[0], p[1], { taille: 22, titre: true, contour: '#20202c' });
      });
      var choix = s.phase === 'jeu' && humain() && !s.annonce;
      if (choix && s.arme) {
        var de = place(s.arme.region);
        cibles().forEach(function (c) {
          var p = place(c.region), vise = s.vise && s.vise.cible && s.vise.cible.region === c.region, danger = c.type === 'bataille' || c.type === 'naval' || c.type === 'donjon';
          x.setLineDash([14, 10]);
          x.lineDashOffset = -s.total * 50;
          x.lineWidth = vise ? 9 : 5;
          x.strokeStyle = danger ? '#ff6a5a' : '#ffe27a';
          x.beginPath();
          x.moveTo(de.x, de.y - 10);
          x.lineTo(p.x, p.y - 10);
          x.stroke();
          x.setLineDash([]);
          x.beginPath();
          x.ellipse(p.x, p.y - 4, 48, 22, 0, 0, 6.29);
          x.fillStyle = vise ? 'rgba(255,226,122,.45)' : 'rgba(255,255,255,.18)';
          x.fill();
          x.stroke();
        });
      }
      H.dessinerChevre(x, e, DR.Jeu.horloge, s.bele);
      e.armees.slice().sort(function (a, b) { return DR.REGIONS[a.region].y - DR.REGIONS[b.region].y; }).forEach(function (a) {
        if (s.voyage && s.voyage.a === a) return;
        var p = place(a.region);
        if (choix && s.arme === a) {
          x.beginPath();
          x.ellipse(p.x, p.y, 48, 19, 0, 0, 6.29);
          x.fillStyle = 'rgba(255,226,122,.55)';
          x.fill();
        }
        dessinerArmee(x, a, p.x, p.y, a.camp ? -1 : 1, false);
      });
      if (s.voyage) {
        var v = s.voyage, k = v.t * v.t * (3 - 2 * v.t), ennemi = R.armeeEn(e, v.c.region), stop = ennemi && v.c.type !== 'renfort' ? 0.72 : 1;
        dessinerArmee(x, v.a, v.de.x + (v.vers.x - v.de.x) * k * stop, v.de.y + (v.vers.y - v.de.y) * k * stop, v.vers.x < v.de.x ? -1 : 1, true);
      }
      O.dessinerParticules(x, s.p);
      if (choix) rapports(x);
      if (choix && s.vise && !s.vise.fin && !s.vise.achat && !s.vise.defi) {
        var q = s.vise, yq = q.y - 92 + Math.sin(s.total * 6) * 6;
        D.forme(x, [q.x - 24, yq - 22, q.x + 24, yq - 22, q.x, yq + 8], '#ffd15c', 4);
      }
      entete(x);
      chefs(x);
      pied(x, choix);
      if (s.phase === 'rancon') {
        var pris = DR.CHEFS[s.rancon.chef], tours = s.rancon.retour - e.tour;
        O.voile(x, 0.6);
        O.panneau(x, 300, 170, 680, 410);
        H.dessinerPersonnage(x, s.rancon.chef, 395, 372, 1, 0.55);
        O.grandTitre(x, pris.nom + (pris.elle ? ' est prisonnière' : ' est prisonnier'), 690, 235, 40);
        O.texte(x, 'Retour dans ' + tours + (tours > 1 ? ' tours' : ' tour') + ',', 690, 300, { taille: 30 });
        O.texte(x, 'ou tout de suite contre ' + R.RANCON + ' écus.', 690, 338, { taille: 30 });
        O.dessinerMenu(x, s.menu);
      }
      if (s.phase === 'achat') {
        O.voile(x, 0.6);
        O.panneau(x, 290, 96, 700, 156 + s.menu.options.length * 78);
        O.grandTitre(x, 'Que faire de tes écus ?', 640, 146, 46);
        O.ecu(x, 470, 200, 16);
        O.texte(x, 'Tu as ' + Math.floor(e.coffre[e.camp]) + ' écus. Un achat coûte ' + R.PRIX_ARMEE + '.', 496, 201, { taille: 26, aligne: 'left' });
        O.dessinerMenu(x, s.menu);
      }
      if (s.phase === 'raid') {
        O.voile(x, 0.6);
        O.panneau(x, 300, 170, 680, 410);
        O.grandTitre(x, 'Navire marchand en vue !', 640, 235, 48);
        O.texte(x, 'Ton île te permet de l\'attaquer.', 640, 300, { taille: 30 });
        O.texte(x, 'Vole les écus de l\'ennemi !', 640, 338, { taille: 30 });
        O.dessinerMenu(x, s.menu);
      }
      if (s.phase === 'defi') {
        var m = R.mises(e), adv = 1 - e.camp;
        O.voile(x, 0.6);
        O.panneau(x, 270, 130, 740, 470);
        O.grandTitre(x, 'Un défi pour te refaire ?', 640, 192, 48);
        O.texte(x, (e.camp ? 'Trois flèches' : 'Trois haches') + ' chacun sur une cible. Le meilleur total gagne.', 640, 252, { taille: 28, max: 690 });
        O.ecu(x, 440, 304, 16);
        O.texte(x, 'Si tu gagnes : +' + m[adv] + (m[adv] > 1 ? ' écus' : ' écu'), 470, 305, { taille: 30, aligne: 'left', couleur: '#ffd15c' });
        O.ecu(x, 440, 350, 16);
        O.texte(x, m[e.camp] ? 'Si tu perds : -' + m[e.camp] + (m[e.camp] > 1 ? ' écus' : ' écu') : 'Tu n\'as rien à perdre, sauf l\'honneur', 470, 351, { taille: 30, aligne: 'left' });
        O.dessinerMenu(x, s.menu);
      }
      if (s.annonce) O.bandeau(x, s.annonce.titre, s.annonce.sous, s.annonce.t, s.annonce.camp, s.annonce.blague);
    };
    function entete(x) {
      [0, 1].forEach(function (c) {
        var a = c ? 830 : 14, actif = e.camp === c;
        O.panneau(x, a, 8, 436, 60, { bord: actif ? '#ffd15c' : DR.CAMPS[c].vif, trait: actif ? 5 : 3, fond: DR.CAMPS[c].fonce });
        D.bouclier(x, a + 34, 38, 23, c);
        O.texte(x, DR.Jeu.nomDe(c), a + 64, 39, { taille: 28, titre: true, aligne: 'left', max: 112 });
        O.ecu(x, a + 194, 38, 15);
        O.texte(x, Math.floor(e.coffre[c]) + ' écus', a + 215, 28, { taille: 24, aligne: 'left', couleur: e.coffre[c] >= R.PRIX_ARMEE ? '#ffd15c' : '#fff' });
        O.texte(x, '+' + R.revenu(e, c) + ' par tour', a + 215, 52, { taille: 17, aligne: 'left', couleur: DR.CAMPS[c].clair });
        O.texte(x, R.regions(e, c) + ' régions', a + 424, 39, { taille: 21, aligne: 'right', couleur: DR.CAMPS[c].clair });
      });
      O.panneau(x, 540, 8, 200, 60);
      O.texte(x, 'Tour ' + Math.min(e.tour, R.TOURS_MAX) + ' / ' + R.TOURS_MAX, 640, 39, { taille: 28, titre: true });
    }
    function pied(x, choix) {
      if (!choix) return;
      var c = s.vise && s.vise.cible, texte = '';
      if (c) {
        var d = R.armeeEn(e, c.region), nom = DR.REGIONS[c.region].nom;
        texte = { libre: e.prop[c.region] === e.camp ? 'Aller à ' + nom : 'Conquérir ' + nom, renfort: 'Réunir les armées à ' + nom, bataille: 'Attaquer ' + nom, naval: 'Traverser vers ' + nom, donjon: 'Prendre le donjon de ' + nom }[c.type] + (d && c.type !== 'renfort' ? ' : ' + s.arme.force + ' contre ' + d.force : '') + (d && c.type !== 'renfort' && R.chefsDe(d).length ? ', et ' + R.chefsDe(d).map(function (k) { return DR.CHEFS[k].nom; }).join(' et ') : '');
      } else if (s.vise && s.vise.armee) texte = R.chefsDe(s.vise.armee).map(function (k) { return DR.CHEFS[k].nom + ' : ' + DR.DONS[DR.CHEFS[k].don]; }).join(', ') || 'Choisis une armée';
      else if (s.vise && s.vise.achat) texte = 'Une armée neuve, ou un renfort : ' + R.PRIX_ARMEE + ' écus';
      else if (s.vise && s.vise.defi) texte = 'Trois tirs sur une cible, pour gagner des écus';
      if (texte) {
        O.panneau(x, 24, 662, 560, 50, { r: 14 });
        O.texte(x, texte, 304, 688, { taille: 27, max: 530 });
      }
      O.aides(x, s.arme ? [['a', 'Y aller'], ['b', 'Annuler']] : [['a', 'Choisir']], s.arme ? 850 : 790, 688);
      if (s.arme) return;
      var vise = s.vise && s.vise.fin, achete = s.vise && s.vise.achat;
      if (R.achats(e).length) {
        O.panneau(x, ACHAT.x, ACHAT.y, ACHAT.l, ACHAT.h, { fond: achete ? '#0077c8' : '#8a5a00', bord: achete ? O.ORANGE : '#ffd15c', trait: achete ? 7 : 3, r: 14 });
        O.ecu(x, ACHAT.x + 34, ACHAT.y + 24, 13);
        O.texte(x, 'Dépenser', ACHAT.x + 140, ACHAT.y + 26, { taille: 28, titre: true });
      }
      else if (defiable()) {
        var defie = s.vise && s.vise.defi;
        O.panneau(x, ACHAT.x, ACHAT.y, ACHAT.l, ACHAT.h, { fond: defie ? '#0077c8' : '#8a2030', bord: defie ? O.ORANGE : '#ffd15c', trait: defie ? 7 : 3, r: 14 });
        [[13, '#f6f1e2'], [9, '#e0483c'], [4, '#ffd15c']].forEach(function (q) { D.rond(x, ACHAT.x + 34, ACHAT.y + 24, q[0], q[0], q[1], 1.5); });
        O.texte(x, 'Défi de tir', ACHAT.x + 144, ACHAT.y + 26, { taille: 28, titre: true });
      }
      O.panneau(x, FIN.x, FIN.y, FIN.l, FIN.h, { fond: vise ? '#0077c8' : 'rgba(22,58,122,.95)', bord: vise ? O.ORANGE : undefined, trait: vise ? 7 : 3, r: 14 });
      O.texte(x, 'Finir le tour', FIN.x + FIN.l / 2, FIN.y + 26, { taille: 28, titre: true });
    }
    return s;
  };
})();
