/**
 * 10_Stats - v1.19 - 29/12/2026
 * Les statistiques de chaque joueur : comptées donne après donne, puis écrites en pages courtes. Aucun affichage direct ici.
 */
(function (racine) {
  var B = racine.Belote, R = B.Regles, J = B.Joueurs, N = B.Note, X = B.Stats = {};
  B.versions['10_Stats'] = '1.19';
  var FORME = 20, CODES = 80;
  function camp() { return { jouees: 0, gagnees: 0, donnes: 0, nous: 0, eux: 0, prises: 0, faites: 0 }; }
  /** Fiche vide d'un joueur. */
  X.nouveau = function (nom) {
    return {
      version: 1, nom: nom || '', depuis: new Date().toISOString(), anciennes: { jouees: 0, gagnees: 0 }, codes: [], niveaux: [camp(), camp(), camp(), camp()], amis: {}, rivaux: {}, forme: [], serie: 0, meilleure: 0, temps: 0,
      donnes: 0, nous: 0, eux: 0, prises: 0, faites: 0, prisesAmi: 0, faitesAmi: 0, prisesEux: 0, faitesEux: 0, tours: [[0, 0], [0, 0]], couleurs: [[0, 0], [0, 0], [0, 0], [0, 0]],
      plis: 0, plisNous: 0, der: 0, capots: 0, subis: 0, belotes: 0, oubliees: 0, litiges: 0, record: 0, relues: 0, erreurs: 0, parfaites: 0, conseils: 0
    };
  };
  /**
   * Compte une donne finie, une seule fois.
   * @param {Object} s Fiche du joueur
   * @param {Object} d Donne finie, le joueur en place 0
   * @param {Object} o { code, niveau, persos: ['', gauche, partenaire, droite], oubliee, temps (s) }
   */
  X.donne = function (s, d, o) {
    var f = d.fini, p = d.preneur, fait = f.resultat === 'fait' ? 1 : 0, n = s.niveaux[o.niveau], a, r;
    if (!f || s.codes.indexOf(o.code) >= 0) return false;
    s.codes = s.codes.concat(o.code).slice(-CODES);
    s.donnes++;
    s.nous += f.marque[0];
    s.eux += f.marque[1];
    s.temps += o.temps || 0;
    s.record = Math.max(s.record, f.marque[0]);
    if (f.resultat === 'litige') s.litiges++;
    if (p === 0) {
      s.prises++;
      s.faites += fait;
      s.tours[d.tour ? 1 : 0][0]++;
      s.tours[d.tour ? 1 : 0][1] += fait;
      s.couleurs[d.atout][0]++;
      s.couleurs[d.atout][1] += fait;
    } else if (p === 2) {
      s.prisesAmi++;
      s.faitesAmi += fait;
    } else {
      s.prisesEux++;
      s.faitesEux += fait;
    }
    d.plis.forEach(function (t) {
      if (t.gagnant === 0) s.plis++;
      if (!(t.gagnant & 1)) s.plisNous++;
    });
    if (d.plis.length === 8 && !(d.plis[7].gagnant & 1)) s.der++;
    if (f.capot === 0) s.capots++;
    if (f.capot === 1) s.subis++;
    if (d.belote === 0) s[o.oubliee ? 'oubliees' : 'belotes']++;
    if (n) {
      n.donnes++;
      n.nous += f.marque[0];
      n.eux += f.marque[1];
    }
    a = o.persos && o.persos[2];
    if (a) {
      a = s.amis[a] = s.amis[a] || camp();
      a.donnes++;
      a.nous += f.marque[0];
      a.eux += f.marque[1];
      if (p === 2) {
        a.prises++;
        a.faites += fait;
      }
    }
    r = p & 1 && o.persos && o.persos[p];
    if (r) {
      r = s.rivaux[r] = s.rivaux[r] || { prises: 0, faites: 0 };
      r.prises++;
      r.faites += fait;
    }
    return true;
  };
  /** Compte une partie finie. o : { gagne, score, ami, niveau, date } */
  X.partie = function (s, o) {
    var g = o.gagne ? 1 : 0, n = s.niveaux[o.niveau], a = o.ami && (s.amis[o.ami] = s.amis[o.ami] || camp());
    [n, a].forEach(function (x) {
      if (!x) return;
      x.jouees++;
      x.gagnees += g;
    });
    s.forme = s.forme.concat({ g: g, nous: o.score[0], eux: o.score[1], ami: o.ami, niveau: o.niveau, date: o.date }).slice(-FORME);
    s.serie = g ? Math.max(0, s.serie) + 1 : Math.min(0, s.serie) - 1;
    s.meilleure = Math.max(s.meilleure, s.serie);
  };
  /** La note du joueur : les dernières donnes, et la note de chaque partie. Le compte d'avant la v1.14 se trompait souvent d'erreurs : il repart de zéro. */
  X.note = function (s) {
    if (!s.note) {
      s.note = { total: N.vide(), recentes: [], parties: [], anciennes: null, juge: 2 };
      s.relues = s.erreurs = s.parfaites = 0;
    }
    return s.note;
  };
  var RECENTES = 40;
  /** Ajoute les choix d'une donne. ancienne : jouée avant la note, elle passe devant les autres. */
  X.noter = function (s, t, ancienne) {
    var n = X.note(s);
    if (n.refaites) {
      n.refaites[ancienne ? 'unshift' : 'push'](t);
      if (ancienne) return;
    }
    if (ancienne) {
      if (n.recentes.length < RECENTES) n.recentes.unshift(t);
      return;
    }
    N.reunir(n.total, t);
    n.recentes = n.recentes.concat(t).slice(-RECENTES);
    s.relues++;
    s.erreurs += t.erreurs;
    if (!t.erreurs) s.parfaites++;
  };
  /** Le juge de la v1.19 est bien plus juste : les vingt dernières donnes sont relues avec lui. L'ancienne note reste affichée jusqu'à la fin de la relecture. */
  X.relire = function (s) {
    var n = X.note(s);
    if (n.juge === 2) {
      if (n.refaites && n.anciennes && !n.anciennes.length) {
        n.recentes = n.refaites.slice(-RECENTES);
        delete n.refaites;
      }
      return;
    }
    n.juge = 2;
    if (s.niveaux[0].donnes || !s.codes.length) return;
    n.refaites = [];
    n.anciennes = s.codes.slice(-20);
  };
  X.noterPartie = function (s, t, date, cle) {
    var n = X.note(s);
    if (N.assez(t, 90)) n.parties = n.parties.concat({ note: N.sur20(t), date: date, cle: cle }).slice(-20);
  };
  /** La note du moment, sur les quarante dernières donnes, ou null s'il n'y a pas assez de choix. */
  X.noteDe = function (s) {
    var t = X.note(s).recentes.reduce(N.reunir, N.vide());
    return N.assez(t, 90) ? { note: N.sur20(t), compte: t, donnes: s.note.recentes.length } : null;
  };
  X.jouees = function (s) { return s.niveaux.reduce(function (n, x) { return n + x.jouees; }, s.anciennes.jouees); };
  X.gagnees = function (s) { return s.niveaux.reduce(function (n, x) { return n + x.gagnees; }, s.anciennes.gagnees); };

  /**
   * Première ouverture : reprend les donnes et les parties encore présentes dans le journal de l'appareil.
   * @param {Object[]} fiches Fiches du journal de la belote : { date, joueur, resultats: [] }
   */
  X.reprendre = function (s, nom, fiches, jouees, gagnees) {
    var noms = {}, niveaux = J.NIVEAUX.map(function (n) { return n.nom; }), n = 0, g = 0, attente = [];
    Object.keys(J.PERSOS).forEach(function (k) { noms[J.PERSOS[k].nom] = k; });
    function vider(ami, niveau) {
      attente.forEach(function (x) {
        x.o.persos[2] = x.o.persos[2] || ami;
        X.donne(s, x.d, x.o);
      });
      attente = [];
    }
    fiches.slice().sort(function (a, b) { return a.date - b.date; }).forEach(function (f) {
      if (f.robot || f.joueur !== nom) return;
      (f.resultats || []).forEach(function (t) {
        var m = /^Donne \d+ \[([\w-]{29})\] ([^,]+), ([^,]+), (.*)$/.exec(t), q = /^Partie ([^:]+) : (gagné|perdu|arrêté)(.*)$/.exec(t), v, d, p;
        if (m && niveaux.indexOf(m[2]) >= 0) {
          try { d = R.decoder(m[1]); } catch (e) { return; }
          p = ['', '', '', ''];
          if (d.preneur) p[d.preneur] = noms[m[3].replace(/ prend$/, '')] || '';
          // La belote oubliée n'est pas dans le code : les points marqués viennent du texte
          v = /nous (\d+), eux (\d+)/.exec(m[4]);
          if (!d.fini) return;
          if (v) d.fini.marque = [+v[1], +v[2]];
          attente.push({ d: d, o: { code: m[1], niveau: niveaux.indexOf(m[2]), persos: p, oubliee: /belote oubliée/.test(m[4]), temps: 0 } });
        } else if (q && niveaux.indexOf(q[1]) >= 0) {
          v = /(\d+) s\b/.exec(q[3]);
          if (v) s.temps += +v[1];
          v = /(\d+) à (\d+) avec ([^,]+), \d+ donnes/.exec(q[3]);
          vider(v ? noms[v[3]] : '');
          if (!v) return;
          n++;
          if (q[2] === 'gagné') g++;
          X.partie(s, { gagne: q[2] === 'gagné', score: [+v[1], +v[2]], ami: noms[v[3]], niveau: niveaux.indexOf(q[1]), date: f.date });
        }
      });
      if (f.date) s.depuis = new Date(Math.min(f.date, Date.parse(s.depuis))).toISOString();
    });
    vider('');
    s.anciennes = { jouees: Math.max(0, (jouees || 0) - n), gagnees: Math.max(0, (gagnees || 0) - g) };
    return s;
  };

  // Écriture
  function sur(a, b) { return b ? a + ' sur ' + b : '–'; }
  /** En pourcentage à partir de cinq cas : avant, un pourcentage ne veut rien dire. */
  function part(a, b) { return !b ? '–' : b < 5 ? a + ' sur ' + b : Math.round(100 * a / b) + ' %'; }
  function un(x) { return (Math.round(10 * x) / 10).toString().replace('.', ','); }
  function signe(x) { x = Math.round(x); return (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x); }
  function duree(s) { var m = Math.round(s / 60); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + ('0' + m % 60).slice(-2); }
  function tuile(gros, petit, detail) { return '<div><strong>' + gros + '</strong>' + petit + (detail ? '<small>' + detail + '</small>' : '') + '</div>'; }
  function barre(nom, a, b, classe) { return '<div class="' + (classe || '') + '"><b>' + nom + '</b><span class="jauge"><u style="width:' + (b ? Math.round(100 * a / b) : 0) + '%"></u></span><em>' + sur(a, b) + '</em></div>'; }
  X.part = part;
  /** Le détail, seulement quand le grand chiffre est un pourcentage. */
  function detail(a, b) { return b < 5 ? '' : sur(a, b); }
  /** Une phrase utile, seulement quand il y a assez de donnes pour la dire. */
  X.avisPrises = function (s) {
    var taux = s.prises / s.donnes, bon = s.faites / s.prises;
    if (s.donnes < 20 || s.prises < 8) return 'Encore quelques parties, et je te dirai si tu prends trop ou pas assez.';
    if (bon < 0.6) return 'Tu prends un peu vite : attends le valet, ou trois atouts.';
    if (taux < 0.15) return 'Tu peux oser davantage : tu prends rarement.';
    if (bon >= 0.75) return 'Belles prises : elles passent trois fois sur quatre ou mieux.';
    return 'Bon équilibre entre audace et prudence.';
  };
  /** Pages d'un joueur : [{ titre, html }]. outils : { visage(perso), icone(couleur) } */
  X.pages = function (s, outils) {
    var n = X.jouees(s), g = X.gagnees(s), l = [], d = s.donnes || 1, amis, rivaux, h;
    // Une barre par partie, du plus ancien au plus récent : au-dessus gagnée, en dessous perdue
    h = s.forme.length ? '<div class="forme">' + s.forme.slice(-12).map(function (p) { var e = Math.min(1, Math.abs(p.nous - p.eux) / 700); return '<i class="' + (p.g ? 'oui' : 'non') + '" style="--e:' + (0.18 + 0.82 * e).toFixed(2) + '"></i>'; }).join('') + '</div><p>' + (s.forme.length > 1 ? 'Tes ' + Math.min(12, s.forme.length) + ' dernières parties' : 'Ta dernière partie') + ' : en haut gagnée, en bas perdue</p>' : '';
    var q = X.noteDe(s), c = q && q.compte, ps = X.note(s).parties.slice(-8), rev = outils.revues || {}, vue = ps.some(function (x) { return rev[x.cle] !== undefined; });
    l.push({ titre: 'Ta note', html: !q ? '<p>Encore quelques donnes, et ta note s\'écrira ici.</p><p>Elle regarde tes choix, pas ta chance : on peut perdre et avoir 18.</p>' : '<div class="grandeNote"><strong>' + N.ecrire(q.note) + '<small> / 20</small></strong><span>' + N.titre(q.note) + '<small>' + (q.donnes > 1 ? 'Tes ' + q.donnes + ' dernières donnes' : 'Ta dernière donne') + '</small></span></div><div class="regle"><u style="width:' + q.note * 5 + '%"></u>' + N.REPERES.map(function (x) { return '<i title="' + x[1] + '" style="left:' + x[0] * 5 + '%"></i>'; }).join('') + '</div><div class="tuiles">' + tuile(c.beaux, 'beau' + (c.beaux > 1 ? 'x' : '') + ' coup' + (c.beaux > 1 ? 's' : '')) + tuile(c.justes, 'bons choix') + tuile(c.petites, 'petite' + (c.petites > 1 ? 's' : '') + ' erreur' + (c.petites > 1 ? 's' : '')) + tuile(c.erreurs, 'erreur' + (c.erreurs > 1 ? 's' : '')) + '</div>' + (ps.length > 1 || vue ? '<div class="courbe">' + ps.map(function (x) { var y = rev[x.cle], n = y === undefined ? x.note : y; return '<i class="' + (y === undefined ? '' : 'revue') + '" style="--e:' + Math.max(0.3, n / 20).toFixed(2) + '">' + N.ecrire(n) + '</i>'; }).join('') + '</div><p>Tes dernières parties' + (vue ? ', en vert : note revue' : '') + '</p>' : '<p>Elle regarde tes choix, pas ta chance ni le score.</p>') });
    l.push({ titre: 'En bref', html: '<div class="tuiles">' + tuile(part(g, n), 'parties gagnées', detail(g, n)) + tuile(s.donnes ? signe((s.nous - s.eux) / d) : '–', 'points par donne', s.donnes ? 'nous ' + Math.round(s.nous / d) + ', eux ' + Math.round(s.eux / d) : '') + tuile(part(s.faites, s.prises), 'prises réussies', detail(s.faites, s.prises)) + tuile(Math.abs(s.serie) || '–', s.serie < 0 ? 'défaite' + (s.serie < -1 ? 's' : '') + ' de suite' : 'victoire' + (s.serie > 1 ? 's' : '') + ' de suite', 'record : ' + s.meilleure) + '</div>' + h });
    l.push({ titre: 'Les prises', html: '<div class="barres">' + barre('Toi', s.faites, s.prises) + barre('Ton partenaire', s.faitesAmi, s.prisesAmi) + barre('Eux', s.faitesEux, s.prisesEux, 'eux') + '</div><p>Contrats réussis par celui qui prend</p><div class="tuiles">' + tuile(part(s.prises, s.donnes), 'tu prends', s.donnes < 5 ? 'des donnes' : sur(s.prises, s.donnes) + ' donnes') + tuile(part(s.prisesEux - s.faitesEux, s.prisesEux), 'eux, mis dedans', detail(s.prisesEux - s.faitesEux, s.prisesEux)) + tuile(sur(s.tours[0][1], s.tours[0][0]), 'réussies au 1er tour') + tuile(sur(s.tours[1][1], s.tours[1][0]), 'réussies au 2e tour') + '</div><p>' + X.avisPrises(s) + '</p>' });
    l.push({ titre: 'Ta façon de jouer', html: '<div class="tuiles">' + tuile(s.donnes ? un(s.plis / d) : '–', 'plis par donne', s.donnes ? 'à deux : ' + un(s.plisNous / d) + ' sur 8' : '') + tuile(part(s.der, s.donnes), 'dernier pli gagné', detail(s.der, s.donnes)) + tuile(s.relues ? un(s.erreurs / s.relues) : '–', 'erreurs par donne', s.relues ? '' : 'à partir de maintenant') + tuile(s.parfaites || '–', 'donne' + (s.parfaites > 1 ? 's' : '') + ' sans erreur', s.relues ? sur(s.parfaites, s.relues) : '') + tuile(sur(s.belotes, s.belotes + s.oubliees), 'belotes annoncées', s.oubliees ? s.oubliees + ' oubliée' + (s.oubliees > 1 ? 's' : '') : '') + tuile(s.capots + ' / ' + s.subis, 'capots', 'réussis / subis') + tuile(s.record || '–', 'meilleure donne', 'points marqués') + tuile(s.conseils || '–', 'conseil' + (s.conseils > 1 ? 's' : '') + ' demandé' + (s.conseils > 1 ? 's' : '')) + '</div>' });
    l.push({ titre: 'Tes couleurs', html: '<div class="barres">' + s.couleurs.map(function (c, k) { return barre(outils.icone(k), c[1], c[0]); }).join('') + '</div><p>Tes prises réussies, selon l\'atout</p>' });
    l.push({ titre: 'Par difficulté', html: '<table><tr><th></th><th>Gagnées</th><th>Donnes</th><th>Par donne</th></tr>' + s.niveaux.map(function (x, k) { return '<tr><td>' + J.NIVEAUX[k].nom + '</td><td>' + sur(x.gagnees, x.jouees) + '</td><td>' + (x.donnes || '–') + '</td><td>' + (x.donnes ? signe((x.nous - x.eux) / x.donnes) : '–') + '</td></tr>'; }).join('') + '</table><p>Temps de jeu : ' + duree(s.temps) + ', ' + s.donnes + ' donne' + (s.donnes > 1 ? 's' : '') + '</p>' });
    amis = Object.keys(s.amis).filter(function (k) { return J.PERSOS[k]; }).sort(function (a, b) { return s.amis[b].donnes - s.amis[a].donnes; });
    l.push({ titre: 'Tes partenaires', html: amis.length ? '<table class="amis"><tr><th></th><th></th><th>Gagnées</th><th>Par donne</th></tr>' + amis.slice(0, 5).map(function (k) { var x = s.amis[k]; return '<tr><td>' + outils.visage(k) + '</td><td>' + J.PERSOS[k].nom + '</td><td>' + sur(x.gagnees, x.jouees) + '</td><td>' + (x.donnes ? signe((x.nous - x.eux) / x.donnes) : '–') + '</td></tr>'; }).join('') + '</table>' : '<p>Joue une première partie !</p>' });
    rivaux = Object.keys(s.rivaux).filter(function (k) { return J.PERSOS[k]; }).sort(function (a, b) { return s.rivaux[b].faites - s.rivaux[a].faites || s.rivaux[b].prises - s.rivaux[a].prises; });
    if (rivaux.length) l[l.length - 1].html += '<p>Adversaire le plus coriace : ' + J.PERSOS[rivaux[0]].nom + ', ' + s.rivaux[rivaux[0]].faites + ' contrat' + (s.rivaux[rivaux[0]].faites > 1 ? 's' : '') + ' réussi' + (s.rivaux[rivaux[0]].faites > 1 ? 's' : '') + '</p>';
    return l;
  };
  /** Toute la famille côte à côte. joueurs : fiches ; moi : nom du joueur montré */
  X.famille = function (joueurs, moi) {
    return { titre: 'Toute la famille', html: '<table><tr><th></th><th>Note</th><th>Gagnées</th><th>Prises</th></tr>' + joueurs.slice().sort(function (a, b) { return X.gagnees(b) - X.gagnees(a) || b.donnes - a.donnes; }).slice(0, 7).map(function (s) { return '<tr class="' + (s.nom === moi ? 'moi' : '') + '"><td>' + String(s.nom).replace(/[<&]/g, '') + '</td><td>' + (X.noteDe(s) ? N.ecrire(X.noteDe(s).note) : '–') + '</td><td>' + sur(X.gagnees(s), X.jouees(s)) + '</td><td>' + part(s.faites, s.prises) + '</td></tr>'; }).join('') + '</table><p>Note sur 20 : la qualité des choix. Prises : contrats réussis.</p>' };
  };
})(typeof window !== 'undefined' ? window : globalThis);
