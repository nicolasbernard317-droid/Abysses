/**
 * 5_Son - v1.7 - 29/12/2026
 * Musiques et bruitages, tous fabriqués par le jeu : aucun fichier son.
 */
(function () {
  var DR = window.DR, ctx = null, sortie = null, musique = null, bruit = null, coupe = false, theme = '', pas = 0, prochain = 0, muet = false;
  DR.versions['5_Son'] = '1.7';
  var S = DR.Son = {}, FORCE = 0.32, camp = 0, attente = 0, appuye = null, cible = null, FORTS = /^(mille|plante|attaque|assaut|cloche|sifflet|charge|splash|tour|cor|drapeau|loin|victoire|defaite|menu|oui|non)/;
  function lancer(nom, quand, rate) {
    cible = FORTS.test(nom) ? sortie : appuye;
    EFFETS[nom](quand, rate);
    cible = sortie;
  }
  function frequence(n) { return 440 * Math.pow(2, (n - 69) / 12); }

  // Carte : la mélodie est tirée une fois pour toutes, sur une suite d'accords.
  var THEMES = {
    carte: { tempo: 96, base: 50, gamme: [0, 2, 3, 5, 7, 9, 10], accords: [0, 6, 3, 0, 0, 2, 6, 0], graine: 4127, tambour: [1, 0, 0, 0, 0.5, 0, 0.4, 0], voix: 'triangle' }
  };
  /**
   * Musiques de guerre, écrites note à note. a et b : une chaîne par mesure, une case par croche.
   * Chiffre : degré de la gamme (7 = une octave plus haut), « - » : la note continue, « . » : silence.
   * caisse, grosse : une case par double croche, de 0 à 9. L'air passe deux fois, puis la réponse, puis l'air.
   */
  var GUERRE = {
    // À terre : marche au pas, décidée
    bataille: { tempo: 132, base: 57, gamme: [0, 2, 3, 5, 7, 8, 10], caisse: '7033703370337777', grosse: '9000000090000000',
      a: ['0 . 0 0 4 - - .', '4 3 2 3 4 - 0 .', '5 . 5 4 3 - - .', '4 - 4 - 4 . . .', '0 . 0 0 4 - - .', '7 6 5 6 7 - 4 .', '5 4 3 2 1 - 4 .', '0 - - - 0 . . .'], accordsA: [0, 0, 3, 4, 0, 5, 4, 0],
      b: ['2 . 2 3 4 - 6 .', '5 4 3 4 5 - - .', '4 . 4 5 6 - 8 .', '7 - 6 - 4 . . .', '2 . 2 3 4 - 6 .', '5 4 3 4 5 - 7 .', '8 7 6 5 4 - 1 .', '0 - - - - . . .'], accordsB: [2, 3, 4, 0, 2, 5, 4, 0] },
    // Débarquement : galop, tout le monde court
    debarquement: { tempo: 152, base: 55, gamme: [0, 2, 3, 5, 7, 8, 11], caisse: '7044704470447044', grosse: '9000500090005000',
      a: ['4 . 4 4 7 - 4 .', '4 . 4 4 8 - 4 .', '7 6 5 4 3 4 5 3', '4 - - - . . 4 4', '4 . 4 4 7 - 4 .', '5 . 5 5 9 - 8 7', '8 7 6 5 4 5 6 8', '7 - - - 7 . . .'], accordsA: [0, 4, 3, 4, 0, 5, 4, 0],
      b: ['9 - 8 7 9 - 7 .', '8 - 7 5 8 - 5 .', '7 - 5 3 5 - 3 .', '4 - 6 - 8 - . .', '9 - 8 7 9 - 7 .', '10 - 9 8 7 - 5 .', '4 5 6 8 6 5 4 6', '7 - - - 7 . 7 .'], accordsB: [0, 3, 3, 4, 0, 5, 4, 0] },
    // En mer : trois temps, ça tangue
    mer: { tempo: 126, base: 55, temps: 6, gamme: [0, 2, 3, 5, 7, 9, 10], caisse: '000050000050', grosse: '900000600000',
      a: ['0 - 0 4 - 4', '6 - 5 4 - -', '3 - 3 5 - 3', '4 - 2 0 - .', '0 - 0 4 - 4', '6 - 7 8 - 6', '7 - 4 2 - 4', '0 - - - - .'], accordsA: [0, 2, 3, 0, 0, 6, 0, 0],
      b: ['7 - 7 7 6 5', '6 - 4 2 - -', '5 - 5 5 4 3', '4 - - - - .', '7 - 7 7 8 9', '8 - 6 4 - 6', '7 6 5 4 2 1', '0 - - 0 . .'], accordsB: [3, 2, 3, 4, 0, 4, 0, 0] },
    // Donjon : ça grimpe, sur la pointe des pieds
    donjon: { tempo: 144, base: 55, gamme: [0, 2, 3, 5, 7, 8, 11], caisse: '3000300030003033', grosse: '7000007000007000', pique: true,
      a: ['0 2 4 . 1 3 5 .', '4 . 6 . 8 . . .', '0 2 4 . 1 3 5 .', '7 . 4 . 0 . . .', '3 5 7 . 3 5 7 .', '2 4 7 . 4 . . .', '1 3 5 . 4 6 8 .', '7 . 7 . 7 . . .'], accordsA: [0, 4, 0, 0, 3, 0, 4, 0],
      b: ['7 . 6 7 . 6 7 .', '8 . 7 8 . 7 8 .', '9 . 8 9 . 8 9 .', '8 7 6 5 4 . . .', '7 . 6 7 . 6 7 .', '5 . 4 5 . 4 5 .', '3 4 5 6 7 8 9 11', '7 . 4 . 0 . . .'], accordsB: [0, 4, 0, 4, 0, 3, 4, 0] },
    // Capitale : lent et grandiose, on joue la partie
    capitale: { tempo: 112, base: 50, gamme: [0, 2, 3, 5, 7, 8, 10], caisse: '6000303060003366', grosse: '9000000090007090',
      a: ['0 - - 0 4 - - -', '3 - 2 - 1 - - -', '2 - - 2 6 - - -', '5 - 4 - 4 - - .', '7 - - 7 6 - 5 -', '4 - - 3 2 - - -', '1 - 2 - 3 - 1 -', '0 - - - - - . .'], accordsA: [0, 6, 2, 4, 5, 0, 4, 0],
      b: ['4 - - 5 6 - - -', '7 - 6 - 4 - - -', '9 - - 8 7 - 5 -', '6 - - - 6 - 4 -', '7 - - 8 9 - - -', '10 - 9 - 7 - - -', '8 - 7 - 6 - 8 -', '7 - - - - - . .'], accordsB: [2, 0, 5, 2, 0, 3, 4, 0] },
    // Défi de tir : on retient son souffle, le tambour compte
    defi: { tempo: 104, base: 57, gamme: [0, 2, 3, 5, 7, 8, 11], caisse: '4000200040002033', grosse: '8000000050000000', pique: true,
      a: ['0 . 2 . 4 - - .', '3 . 2 . 1 - - .', '2 . 4 . 7 - - .', '6 . 5 . 4 - - .', '0 . 2 . 4 - - .', '5 . 4 . 3 - - .', '4 . 2 . 1 . 6 .', '7 - - - . . . .'], accordsA: [0, 4, 0, 4, 0, 3, 4, 0],
      b: ['7 . 7 . 9 - 7 .', '8 . 8 . 6 - 4 .', '7 . 5 . 3 - 5 .', '4 - - - . . 4 .', '7 . 7 . 9 - 7 .', '5 . 7 . 8 - 7 .', '6 . 4 . 2 . 1 .', '0 - - - . . . .'], accordsB: [0, 4, 3, 4, 0, 3, 4, 0] },
    // Poursuite : gigue de voleurs
    poursuite: { tempo: 168, base: 60, temps: 6, gamme: [0, 2, 4, 5, 7, 9, 10], caisse: '600300600300', grosse: '800000500000',
      a: ['4 2 0 4 2 0', '5 3 1 5 - .', '4 5 4 2 4 2', '1 - 4 1 - .', '4 2 0 4 2 0', '5 3 1 5 - 7', '6 5 3 8 6 3', '7 - - 7 . .'], accordsA: [0, 1, 0, 4, 0, 3, 6, 0],
      b: ['7 8 9 7 - 4', '8 6 3 6 - .', '7 5 3 5 - 3', '4 - 2 0 - .', '7 8 9 7 - 4', '8 6 3 6 - 8', '7 5 4 3 2 1', '0 - - 0 . .'], accordsB: [0, 6, 3, 0, 0, 6, 4, 0] }
  };
  // Débuts de note et durées, calculés une fois pour toutes
  Object.keys(GUERRE).forEach(function (k) {
    var g = GUERRE[k];
    g.temps = g.temps || 8;
    function lireAir(mesures) {
      var l = [];
      mesures.forEach(function (m) {
        m.split(' ').forEach(function (c) {
          if (c === '-') {
            for (var i = l.length - 1; i >= 0; i--) if (l[i]) { l[i].duree++; break; }
            l.push(null);
          } else l.push(c === '.' ? null : { d: +c, duree: 1 });
        });
      });
      return l;
    }
    var a = lireAir(g.a), b = lireAir(g.b);
    g.air = a.concat(a, b, a);
    g.accords = g.accordsA.concat(g.accordsA, g.accordsB, g.accordsA);
  });
  function note(t, degre) {
    var n = t.gamme.length, o = Math.floor(degre / n);
    return t.base + 12 * o + t.gamme[(degre % n + n) % n];
  }
  Object.keys(THEMES).forEach(function (k) {
    var t = THEMES[k], h = DR.tirage(t.graine), d = 7, phrases = [];
    function phrase(accord) {
      var l = [], i;
      for (i = 0; i < 8; i++) {
        if (i % 2 && h() < 0.45) {
          l.push(null);
          continue;
        }
        d += Math.round((h() - 0.5) * 5);
        d = DR.borner(d, 5, 15);
        if (i % 4 === 0) d = accord + 7 + 2 * Math.floor(h() * 3);
        l.push(d);
      }
      return l;
    }
    var a = t.accords.map(phrase), b = t.accords.map(phrase);
    phrases = a.concat(a.slice(0, 6), [phrase(4), phrase(0)], b, a);
    t.melodie = phrases;
  });

  /** Prépare la sortie : l'appareil, ou un enregistrement pour les essais. */
  function brancher(c) {
    ctx = c;
    sortie = ctx.createDynamicsCompressor();
    sortie.threshold.value = -16;
    sortie.ratio.value = 6;
    sortie.connect(ctx.destination);
    musique = ctx.createGain();
    musique.gain.value = coupe ? 0 : FORCE;
    musique.connect(sortie);
    // Bruits de combat courts et doux : remontés pour passer au-dessus de la musique
    appuye = ctx.createGain();
    appuye.gain.value = 3;
    appuye.connect(sortie);
    cible = sortie;
    bruit = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    var x = bruit.getChannelData(0), i;
    for (i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
  }
  /** Les navigateurs interdisent le son avant un vrai appui : à l'écran, à la souris ou au clavier. */
  S.reveiller = function () {
    var A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    if (!ctx) brancher(new A());
    if (ctx.state !== 'running' && ctx.state !== 'closed' && !(window.MesJeux && window.MesJeux.fige())) ctx.resume().catch(function () { S.refus = true; });
  };
  /** Vrai si le navigateur bloque encore le son : un bouton de manette ne lui suffit pas. */
  S.bloque = function () { return !!ctx && ctx.state === 'suspended' && !(coupe && muet); };
  // Pendant l'appui lui-même : dans la boucle d'images, certains navigateurs refusent
  ['pointerup', 'touchend', 'mousedown', 'keydown'].forEach(function (n) { window.addEventListener(n, S.reveiller, true); });
  S.regler = function (sansMusique, sansSon) {
    coupe = sansMusique;
    muet = sansSon;
    if (musique) musique.gain.value = coupe ? 0 : FORCE;
  };
  function ton(quand, f, duree, type, volume, vers, f2) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, quand);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, quand + duree);
    g.gain.setValueAtTime(0.0001, quand);
    g.gain.exponentialRampToValueAtTime(volume, quand + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, quand + duree);
    o.connect(g);
    g.connect(vers || cible);
    o.start(quand);
    o.stop(quand + duree + 0.02);
  }
  function souffle(quand, duree, f, volume, vers, f2) {
    var s = ctx.createBufferSource(), q = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = bruit;
    s.loop = true;
    q.type = 'bandpass';
    q.frequency.setValueAtTime(f, quand);
    if (f2) q.frequency.exponentialRampToValueAtTime(f2, quand + duree);
    q.Q.value = 0.9;
    g.gain.setValueAtTime(volume, quand);
    g.gain.exponentialRampToValueAtTime(0.0001, quand + duree);
    s.connect(q);
    q.connect(g);
    g.connect(vers || cible);
    s.start(quand, Math.random() * 0.5);
    s.stop(quand + duree + 0.02);
  }
  /** Cuivre : deux voix à peine désaccordées, un filtre qui s'ouvre à l'attaque. grave : cor viking, sinon trompette. */
  function cuivre(quand, f, duree, volume, vers, grave, f2) {
    var g = ctx.createGain(), q = ctx.createBiquadFilter(), a = grave ? 0.05 : 0.022, fin = quand + Math.max(duree, a + 0.05);
    q.type = 'lowpass';
    q.Q.value = 1.4;
    q.frequency.setValueAtTime(f * 1.5, quand);
    q.frequency.linearRampToValueAtTime(Math.min(9000, f * (grave ? 5 : 8)), quand + a * 1.6);
    q.frequency.exponentialRampToValueAtTime(Math.min(6000, f * (grave ? 3 : 4.5)), fin);
    g.gain.setValueAtTime(0.0001, quand);
    g.gain.linearRampToValueAtTime(volume, quand + a);
    g.gain.linearRampToValueAtTime(volume * 0.72, fin - 0.03);
    g.gain.linearRampToValueAtTime(0.0001, fin + 0.05);
    [-5, 5].forEach(function (c) {
      var o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.detune.value = c;
      o.frequency.setValueAtTime(f * (grave ? 0.94 : 0.975), quand);
      o.frequency.exponentialRampToValueAtTime(f, quand + a);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, fin);
      o.connect(q);
      o.start(quand);
      o.stop(fin + 0.07);
    });
    q.connect(g);
    g.connect(vers || cible);
  }
  function caisse(q, v, vers) {
    souffle(q, 0.09, 2300, 0.75 * v, vers);
    ton(q, 210, 0.06, 'triangle', 0.3 * v, vers, 150);
  }
  function timbale(q, v, vers) {
    ton(q, 118, 0.3, 'sine', 0.95 * v, vers, 62);
    ton(q, 236, 0.1, 'triangle', 0.25 * v, vers, 130);
    souffle(q, 0.05, 900, 0.3 * v, vers);
  }
  function cymbale(q, v, vers) { souffle(q, 1.1, 6500, v, vers, 4200); }
  /** Cri de troupe : plusieurs voix graves qui montent puis retombent. */
  function cri(q, n, aigu) {
    for (var i = 0; i < n; i++) {
      var f = (aigu ? 235 : 160) * (0.85 + Math.random() * 0.35), t = q + Math.random() * 0.07;
      ton(t, f, 0.5, 'sawtooth', 0.035, null, f * 1.35);
      souffle(t, 0.4, 900 + Math.random() * 500, 0.09, null, 600);
    }
  }

  /** Change de musique. attaquant : 0, cors et tambours vikings ; 1, trompettes et fifres anglais. */
  S.jouer = function (nom, attaquant) {
    if (nom === theme) return;
    theme = nom;
    camp = attaquant || 0;
    pas = 0;
    // La sonnerie d'attaque finit avant que la musique parte
    prochain = ctx ? Math.max(ctx.currentTime + 0.08, attente) : 0;
  };
  function jouerCarte(t, q, d) {
    var mesure = Math.floor(pas / 8) % t.melodie.length, i = pas % 8, accord = t.accords[mesure % t.accords.length], n = t.melodie[mesure][i], f = t.tambour[i];
    if (n !== null) ton(q, frequence(note(t, n) + 12), d * 1.7, t.voix, 0.42, musique);
    if (i % 4 === 0) ton(q, frequence(note(t, accord) - 12), d * 3.4, 'triangle', 0.6, musique);
    if (i % 2) ton(q, frequence(note(t, accord + [2, 4, 7, 4][(i - 1) / 2])), d * 0.9, 'sine', 0.2, musique);
    if (!f) return;
    ton(q, 120, 0.16, 'sine', 0.8 * f, musique, 48);
    souffle(q, 0.07, 1700, 0.12 * f, musique);
  }
  /** Une double croche d'une musique de guerre. */
  function jouerGuerre(t, q, d) {
    var par = t.temps * 2, i = pas % par, croche = Math.floor(pas / 2) % t.air.length, mesure = Math.floor(croche / t.temps), accord = t.accords[mesure], reponse = Math.floor(mesure / 8) === 2, n = pas % 2 ? null : t.air[croche], v = +t.caisse.charAt(i) / 9, g = +t.grosse.charAt(i) / 9, viking = camp === 0, f, l;
    if (n) {
      f = frequence(note(t, n.d));
      l = d * 2 * n.duree * (t.pique ? 0.55 : 0.9);
      if (reponse && !viking) {
        // Fifres, une octave au-dessus, sur une trompette douce
        ton(q, f * 4, l, 'triangle', 0.3, musique);
        ton(q, f * 4.01, l, 'square', 0.045, musique);
        cuivre(q, f, l, 0.1, musique);
      } else {
        cuivre(q, viking ? f / 2 : f, l, viking ? 0.34 : 0.25, musique, viking);
        if (viking) cuivre(q, f, l, 0.1, musique);
        // Deuxième voix sur les notes tenues
        if (n.duree > 1 || reponse) cuivre(q, frequence(note(t, n.d - 2)) * (viking ? 1 : 0.5), l, 0.09, musique, true);
      }
    }
    if (i % 4 === 0) {
      ton(q, frequence(note(t, accord + (i % 8 ? 4 : 0)) - 24), d * 3.4, 'triangle', 0.55, musique);
      ton(q, frequence(note(t, accord + (i % 8 ? 4 : 0)) - 12), d * 2, 'sawtooth', 0.05, musique);
    }
    if (v) caisse(q, v * (viking ? 0.16 : 0.34), musique);
    if (g) timbale(q, g * (viking ? 1 : 0.7), musique);
    if (i === 0 && mesure % 8 === 0) cymbale(q, 0.16, musique);
  }
  /** Programme les notes jusqu'à une heure donnée. */
  function programmer(jusqua) {
    var t = THEMES[theme] || GUERRE[theme], d;
    if (!t) return;
    d = (GUERRE[theme] ? 15 : 30) / t.tempo;
    while (prochain < jusqua) {
      (GUERRE[theme] ? jouerGuerre : jouerCarte)(t, prochain, d);
      prochain += d;
      pas++;
    }
  }
  /** Programme les notes un peu en avance. À appeler à chaque image. */
  S.suivre = function () {
    if (!ctx || ctx.state !== 'running' || coupe) return;
    if (prochain < ctx.currentTime - 0.3) prochain = ctx.currentTime + 0.05;
    programmer(ctx.currentTime + 0.22);
  };
  var EFFETS = {
    menu: function (q) { ton(q, 520, 0.07, 'triangle', 0.16); },
    oui: function (q) { ton(q, 440, 0.09, 'triangle', 0.22); ton(q + 0.07, 660, 0.14, 'triangle', 0.22); },
    non: function (q) { ton(q, 300, 0.12, 'triangle', 0.2, null, 210); },
    haches: function (q) { souffle(q, 0.2, 500, 0.4, null, 1500); },
    fleches: function (q) { souffle(q, 0.16, 2600, 0.3, null, 900); ton(q, 190, 0.09, 'triangle', 0.2, null, 120); },
    catapulte: function (q) { ton(q, 130, 0.25, 'square', 0.12, null, 60); souffle(q, 0.3, 300, 0.4, null, 900); },
    splash: function (q) { ton(q, 110, 0.42, 'sine', 0.8, null, 34); souffle(q, 0.4, 420, 0.75, null, 120); },
    charge: function (q) { for (var i = 0; i < 9; i++) souffle(q + i * 0.11, 0.07, i % 2 ? 260 : 340, 0.5); [392, 523, 659, 523, 659].forEach(function (f, i) { cuivre(q + i * 0.1, f, i === 4 ? 0.4 : 0.07, 0.17); }); },
    coup: function (q) { ton(q, 1900, 0.16, 'square', 0.05, null, 1500); ton(q, 2750, 0.22, 'triangle', 0.13); souffle(q, 0.06, 3000, 0.3); },
    touche: function (q) { souffle(q, 0.09, 700, 0.4); ton(q, 220, 0.08, 'triangle', 0.18, null, 130); },
    fuite: function (q) { ton(q, 520, 0.24, 'triangle', 0.14, null, 980); },
    // Défi de tir : la lame se plante dans le bois, et la foule quand c'est en plein centre
    plante: function (q) { ton(q, 170, 0.14, 'square', 0.12, null, 90); souffle(q, 0.08, 900, 0.5); ton(q + 0.03, 420, 0.22, 'triangle', 0.1, null, 380); },
    mille: function (q) { ton(q, 170, 0.14, 'square', 0.12, null, 90); souffle(q, 0.08, 900, 0.5); ton(q + 0.06, 1245, 0.8, 'triangle', 0.16); ton(q + 0.06, 2490, 0.5, 'sine', 0.06); cri(q + 0.16, 7); },
    poc: function (q) { souffle(q, 0.05, 1100, 0.22); },
    choc: function (q) { ton(q, 150, 0.2, 'square', 0.12, null, 70); souffle(q, 0.14, 500, 0.4); },
    saut: function (q) { ton(q, 280, 0.16, 'triangle', 0.18, null, 560); },
    pas: function (q) { souffle(q, 0.05, 260, 0.3); },
    lache: function (q) { souffle(q, 0.14, 300, 0.3); },
    fleche: function (q) { souffle(q, 0.3, 1600, 0.25, null, 500); },
    coffre: function (q) { souffle(q, 0.18, 600, 0.22, null, 300); },
    elan: function (q) { souffle(q, 0.35, 500, 0.3, null, 1400); },
    ecu: function (q) { ton(q, 988, 0.09, 'square', 0.06); ton(q + 0.07, 1319, 0.24, 'square', 0.06); },
    tour: function (q) { [392, 523, 659].forEach(function (f, i) { ton(q + i * 0.1, f, 0.22, 'triangle', 0.22); }); },
    // Départ à l'attaque : cor viking, puis tambours et cri
    attaque0: function (q) {
      cuivre(q, 147, 0.5, 0.34, null, true);
      cuivre(q + 0.55, 147, 0.16, 0.3, null, true);
      cuivre(q + 0.74, 220, 0.95, 0.38, null, true);
      cuivre(q + 0.74, 294, 0.95, 0.12, null, true);
      [0, 0.28, 0.55, 0.74, 0.92, 1.1, 1.28, 1.46].forEach(function (t, i) { timbale(q + t, i > 3 ? 0.5 : 0.35); });
      cri(q + 1.35, 6);
    },
    // Trompette anglaise. Une fois sur six, le trompettiste rate la dernière note
    attaque1: function (q, rate) {
      [[392, 0, 0.11], [392, 0.14, 0.11], [392, 0.28, 0.11], [523, 0.42, 0.3], [392, 0.78, 0.13], [523, 0.93, 0.13], [659, 1.08, 0.13]].forEach(function (n) { cuivre(q + n[1], n[0], n[2], 0.26); });
      if (rate) {
        cuivre(q + 1.24, 784, 0.28, 0.24, null, false, 610);
        cuivre(q + 1.56, 311, 0.34, 0.2, null, false, 262);
      } else {
        cuivre(q + 1.24, 784, 0.7, 0.28);
        cuivre(q + 1.24, 523, 0.7, 0.14);
      }
      for (var i = 0; i < 12; i++) caisse(q + 0.42 + i * 0.068, 0.1 + i * 0.012);
      cri(q + 1.5, 6, true);
    },
    // Bateau : la cloche du bord sonne avec la sonnerie
    cloche: function (q) { [0, 0.24, 0.62, 0.86].forEach(function (t) { ton(q + t, 1245, 0.7, 'triangle', 0.13); ton(q + t, 3110, 0.35, 'sine', 0.05); }); },
    // Navire marchand : sifflet du capitaine
    sifflet: function (q) { ton(q, 1500, 0.22, 'sine', 0.16, null, 2300); ton(q + 0.26, 2300, 0.5, 'sine', 0.16, null, 1700); ton(q + 0.8, 1700, 0.3, 'sine', 0.14, null, 2500); },
    // Début du combat : « À l'attaque ! »
    assaut0: function (q) { cuivre(q, 220, 0.14, 0.3, null, true); cuivre(q + 0.17, 294, 0.5, 0.34, null, true); timbale(q, 0.6); timbale(q + 0.17, 0.8); cri(q + 0.12, 7); cymbale(q + 0.17, 0.14); },
    assaut1: function (q) { [523, 523, 784].forEach(function (f, i) { cuivre(q + i * 0.11, f, i === 2 ? 0.42 : 0.08, 0.26); }); caisse(q, 0.3); caisse(q + 0.22, 0.4); cri(q + 0.16, 7, true); cymbale(q + 0.22, 0.14); },
    bele: function (q) { for (var i = 0; i < 9; i++) ton(q + i * 0.06, i % 2 ? 470 : 415, 0.07, 'sawtooth', 0.1 * (1 - i / 12)); },
    croa: function (q) { [0, 0.2].forEach(function (t) { ton(q + t, 310, 0.14, 'square', 0.07, null, 190); souffle(q + t, 0.12, 1100, 0.12); }); },
    // Un cor, très loin dans la brume
    loin: function (q) { cuivre(q + 0.5, 147, 0.7, 0.07, null, true); cuivre(q + 1.3, 196, 1.5, 0.08, null, true); },
    cor: function (q) { [[196, 0, 0.5], [294, 0.4, 0.9], [392, 0.95, 1.3]].forEach(function (n) { ton(q + n[1], n[0], n[2], 'sawtooth', 0.15); ton(q + n[1], n[0] * 1.004, n[2], 'triangle', 0.25); }); },
    // Le drapeau monte : la mélodie grimpe avec lui et arrive en haut à 2,1 s
    drapeau0: function (q) {
      [[196, 0, 0.32], [196, 0.36, 0.14], [262, 0.54, 0.4], [330, 0.98, 0.4], [392, 1.42, 0.3], [330, 1.76, 0.14], [392, 1.94, 0.14], [523, 2.12, 1.3]].forEach(function (n) {
        cuivre(q + n[1], n[0], n[2], 0.22, null, true);
        cuivre(q + n[1], n[0] / 2, n[2], 0.12, null, true);
      });
      cuivre(q + 2.12, 330, 1.3, 0.1, null, true);
      [0, 0.54, 0.98, 1.42, 1.76, 1.94, 2.12, 2.5].forEach(function (t, i) { timbale(q + t, i === 6 ? 0.6 : 0.35); });
      cymbale(q + 2.12, 0.15);
      cri(q + 2.2, 8);
    },
    drapeau1: function (q) {
      [[523, 0, 0.14], [523, 0.18, 0.14], [659, 0.36, 0.34], [587, 0.74, 0.14], [659, 0.92, 0.14], [784, 1.1, 0.5], [659, 1.7, 0.16], [784, 1.91, 0.16], [1047, 2.12, 1.3]].forEach(function (n) {
        cuivre(q + n[1], n[0], n[2], 0.17);
        cuivre(q + n[1], n[0] / 2, n[2], 0.09);
      });
      cuivre(q + 2.12, 784, 1.3, 0.09);
      for (var i = 0; i < 26; i++) caisse(q + 0.36 + i * 0.068, 0.06 + i * 0.008);
      timbale(q + 2.12, 0.6);
      cymbale(q + 2.12, 0.15);
      cri(q + 2.2, 8, true);
    },
    victoire: function (q) { [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { ton(q + i * 0.13, f, 0.3, 'triangle', 0.26); cuivre(q + i * 0.13, f / 2, i === 5 ? 0.6 : 0.12, 0.16); }); },
    defaite: function (q) { [392, 349, 311, 262].forEach(function (f, i) { ton(q + i * 0.2, f, 0.34, 'triangle', 0.24); }); }
  };
  var recents = {};
  S.effet = function (nom) {
    if (!ctx || muet || ctx.state !== 'running' || !EFFETS[nom]) return;
    if (ctx.currentTime - (recents[nom] || -1) < 0.045) return;
    recents[nom] = ctx.currentTime;
    lancer(nom, ctx.currentTime, Math.random() < 1 / 6);
  };
  /** Une armée part se battre. type : bataille, naval, donjon ou poursuite. La musique attend la fin de la sonnerie. */
  S.partirAttaque = function (attaquant, type) {
    S.jouer('');
    if (type === 'poursuite') S.effet('sifflet');
    else S.effet('attaque' + attaquant);
    if (type === 'naval' || type === 'poursuite') S.effet('cloche');
    if (ctx) attente = ctx.currentTime + (type === 'poursuite' ? 1.2 : 2);
  };
  /** Pour les essais : fabrique un son ou une musique dans un tampon, sans haut-parleur. */
  S.enregistrer = function (quoi, attaquant, secondes, rate) {
    var garde = [ctx, sortie, musique, bruit, theme, camp, pas, prochain, coupe, appuye], c = new OfflineAudioContext(1, Math.round(44100 * secondes), 44100);
    coupe = false;
    brancher(c);
    if (EFFETS[quoi]) lancer(quoi, 0.02, rate);
    else {
      theme = quoi;
      camp = attaquant;
      pas = 0;
      prochain = 0.02;
      programmer(secondes);
    }
    ctx = garde[0]; sortie = garde[1]; musique = garde[2]; bruit = garde[3]; theme = garde[4]; camp = garde[5]; pas = garde[6]; prochain = garde[7]; coupe = garde[8]; appuye = garde[9]; cible = sortie;
    return c.startRendering();
  };
  S.theme = function () { return theme; };
  S.musiques = Object.keys(THEMES).concat(Object.keys(GUERRE));
  S.bruitages = Object.keys(EFFETS);
})();
