/**
 * 5_Son - v1.1 - 28/12/2026
 * Musiques et bruitages, tous fabriqués par le jeu : aucun fichier son.
 */
(function () {
  var DR = window.DR, ctx = null, sortie = null, musique = null, bruit = null, coupe = false, theme = '', pas = 0, prochain = 0, muet = false;
  DR.versions['5_Son'] = '1.1';
  var S = DR.Son = {};
  function frequence(n) { return 440 * Math.pow(2, (n - 69) / 12); }

  // Chaque thème : tempo, gamme, accords (degrés) et rythme. La mélodie est tirée une fois pour toutes.
  var THEMES = {
    carte: { tempo: 96, base: 50, gamme: [0, 2, 3, 5, 7, 9, 10], accords: [0, 6, 3, 0, 0, 2, 6, 0], graine: 4127, tambour: [1, 0, 0, 0, 0.5, 0, 0.4, 0], voix: 'triangle' },
    bataille: { tempo: 138, base: 45, gamme: [0, 2, 3, 5, 7, 8, 10], accords: [0, 0, 5, 6, 0, 3, 6, 0], graine: 9203, tambour: [1, 0, 0.5, 0.5, 1, 0, 0.6, 0.3], voix: 'sawtooth' },
    donjon: { tempo: 150, base: 48, gamme: [0, 2, 3, 5, 7, 8, 11], accords: [0, 3, 0, 4, 0, 5, 4, 0], graine: 611, tambour: [0.8, 0, 0.4, 0, 0.8, 0.4, 0.4, 0], voix: 'square' },
    mer: { tempo: 126, base: 52, gamme: [0, 2, 4, 5, 7, 9, 10], accords: [0, 6, 0, 3, 0, 6, 3, 0], graine: 7741, tambour: [1, 0, 0.3, 0.6, 0, 0.3, 0.7, 0.3], voix: 'triangle' }
  };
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

  /** À appeler au premier geste : les navigateurs interdisent le son avant. */
  S.reveiller = function () {
    if (ctx) {
      if (ctx.state === 'suspended' && !(window.MesJeux && window.MesJeux.fige())) ctx.resume();
      return;
    }
    var A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    ctx = new A();
    sortie = ctx.createDynamicsCompressor();
    sortie.connect(ctx.destination);
    musique = ctx.createGain();
    musique.gain.value = coupe ? 0 : 0.2;
    musique.connect(sortie);
    bruit = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    var x = bruit.getChannelData(0), i;
    for (i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
  };
  S.regler = function (sansMusique, sansSon) {
    coupe = sansMusique;
    muet = sansSon;
    if (musique) musique.gain.value = coupe ? 0 : 0.2;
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
    g.connect(vers || sortie);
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
    g.connect(vers || sortie);
    s.start(quand, Math.random() * 0.5);
    s.stop(quand + duree + 0.02);
  }
  S.jouer = function (nom) {
    if (nom === theme) return;
    theme = nom;
    pas = 0;
    prochain = ctx ? ctx.currentTime + 0.08 : 0;
  };
  /** Programme les notes un peu en avance. À appeler à chaque image. */
  S.suivre = function () {
    var t = THEMES[theme];
    if (!ctx || !t || ctx.state !== 'running' || coupe) return;
    var d = 30 / t.tempo;
    if (prochain < ctx.currentTime - 0.3) prochain = ctx.currentTime + 0.05;
    while (prochain < ctx.currentTime + 0.22) {
      var mesure = Math.floor(pas / 8) % t.melodie.length, i = pas % 8, accord = t.accords[mesure % t.accords.length], n = t.melodie[mesure][i], f = t.tambour[i];
      if (n !== null) ton(prochain, frequence(note(t, n) + 12), d * 1.7, t.voix, t.voix === 'triangle' ? 0.42 : 0.16, musique);
      if (i % 4 === 0) ton(prochain, frequence(note(t, accord) - (t.base > 48 ? 12 : 0)), d * 3.4, 'triangle', 0.6, musique);
      if (i % 2) ton(prochain, frequence(note(t, accord + [2, 4, 7, 4][(i - 1) / 2])), d * 0.9, 'sine', 0.2, musique);
      if (f) {
        ton(prochain, 120, 0.16, 'sine', 0.8 * f, musique, 48);
        souffle(prochain, 0.07, 1700, 0.12 * f, musique);
      }
      prochain += d;
      pas++;
    }
  };
  var EFFETS = {
    menu: function (q) { ton(q, 520, 0.07, 'triangle', 0.16); },
    oui: function (q) { ton(q, 440, 0.09, 'triangle', 0.22); ton(q + 0.07, 660, 0.14, 'triangle', 0.22); },
    non: function (q) { ton(q, 300, 0.12, 'triangle', 0.2, null, 210); },
    haches: function (q) { souffle(q, 0.2, 500, 0.4, null, 1500); },
    fleches: function (q) { souffle(q, 0.16, 2600, 0.3, null, 900); ton(q, 190, 0.09, 'triangle', 0.2, null, 120); },
    catapulte: function (q) { ton(q, 130, 0.25, 'square', 0.12, null, 60); souffle(q, 0.3, 300, 0.4, null, 900); },
    splash: function (q) { ton(q, 110, 0.42, 'sine', 0.8, null, 34); souffle(q, 0.4, 420, 0.75, null, 120); },
    charge: function (q) { for (var i = 0; i < 9; i++) souffle(q + i * 0.11, 0.07, i % 2 ? 260 : 340, 0.5); ton(q, 294, 0.3, 'sawtooth', 0.12); ton(q + 0.16, 440, 0.5, 'sawtooth', 0.12); },
    coup: function (q) { ton(q, 1900, 0.16, 'square', 0.05, null, 1500); ton(q, 2750, 0.22, 'triangle', 0.13); souffle(q, 0.06, 3000, 0.3); },
    touche: function (q) { souffle(q, 0.09, 700, 0.4); ton(q, 220, 0.08, 'triangle', 0.18, null, 130); },
    fuite: function (q) { ton(q, 520, 0.24, 'triangle', 0.14, null, 980); },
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
    cor: function (q) { [[196, 0, 0.5], [294, 0.4, 0.9], [392, 0.95, 1.3]].forEach(function (n) { ton(q + n[1], n[0], n[2], 'sawtooth', 0.15); ton(q + n[1], n[0] * 1.004, n[2], 'triangle', 0.25); }); },
    victoire: function (q) { [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { ton(q + i * 0.13, f, 0.3, 'triangle', 0.26); ton(q + i * 0.13, f / 2, 0.3, 'sawtooth', 0.07); }); },
    defaite: function (q) { [392, 349, 311, 262].forEach(function (f, i) { ton(q + i * 0.2, f, 0.34, 'triangle', 0.24); }); }
  };
  var recents = {};
  S.effet = function (nom) {
    if (!ctx || muet || ctx.state !== 'running' || !EFFETS[nom]) return;
    if (ctx.currentTime - (recents[nom] || -1) < 0.045) return;
    recents[nom] = ctx.currentTime;
    EFFETS[nom](ctx.currentTime);
  };
})();
