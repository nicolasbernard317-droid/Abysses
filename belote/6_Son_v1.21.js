/**
 * 6_Son - v1.21 - 29/12/2026
 * Bruits de cartes et valse de café, tous fabriqués par le jeu : aucun fichier son.
 */
(function () {
  var B = window.Belote, S = B.Son = {}, ctx = null, sortie, musique, bruit, coupe = false, muet = false, pas = 0, prochain = 0;
  B.versions['6_Son'] = '1.21';
  function brancher(c) {
    ctx = c;
    sortie = ctx.createDynamicsCompressor();
    sortie.connect(ctx.destination);
    musique = ctx.createGain();
    musique.gain.value = coupe ? 0 : 0.16;
    musique.connect(sortie);
    bruit = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    var x = bruit.getChannelData(0);
    for (var i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
  }
  S.reveiller = function () {
    var A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    if (!ctx) brancher(new A());
    if (ctx.state === 'suspended' && !window.MesJeux.fige()) ctx.resume().catch(function () { S.refus = true; });
  };
  S.bloque = function () { return !(coupe && muet) && (!ctx || ctx.state === 'suspended'); };
  ['pointerup', 'touchend', 'mousedown', 'keydown'].forEach(function (n) { window.addEventListener(n, S.reveiller, true); });
  S.regler = function (sansMusique, sansSon) {
    coupe = sansMusique;
    muet = sansSon;
    if (musique) musique.gain.value = coupe ? 0 : 0.16;
  };
  function ton(q, f, duree, type, volume, vers, f2) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, q);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, q + duree);
    g.gain.setValueAtTime(0.0001, q);
    g.gain.exponentialRampToValueAtTime(volume, q + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, q + duree);
    o.connect(g);
    g.connect(vers || sortie);
    o.start(q);
    o.stop(q + duree + 0.02);
  }
  function souffle(q, duree, f, volume, f2) {
    var s = ctx.createBufferSource(), k = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = bruit;
    s.loop = true;
    k.type = 'bandpass';
    k.Q.value = 0.8;
    k.frequency.setValueAtTime(f, q);
    if (f2) k.frequency.exponentialRampToValueAtTime(f2, q + duree);
    g.gain.setValueAtTime(0.0001, q);
    g.gain.exponentialRampToValueAtTime(volume, q + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, q + duree);
    s.connect(k);
    k.connect(g);
    g.connect(sortie);
    s.start(q, Math.random() * 0.5);
    s.stop(q + duree + 0.02);
  }
  function freq(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  /** Anche d'accordéon : deux voix à peine désaccordées. */
  function anche(q, n, duree, v) {
    [-7, 7].forEach(function (c) {
      var o = ctx.createOscillator(), g = ctx.createGain(), k = ctx.createBiquadFilter();
      o.type = 'sawtooth';
      o.frequency.value = freq(n);
      o.detune.value = c;
      k.type = 'lowpass';
      k.frequency.value = 2200;
      g.gain.setValueAtTime(0.0001, q);
      g.gain.linearRampToValueAtTime(v, q + 0.05);
      g.gain.setValueAtTime(v, q + Math.max(0.06, duree - 0.08));
      g.gain.linearRampToValueAtTime(0.0001, q + duree);
      o.connect(k);
      k.connect(g);
      g.connect(musique);
      o.start(q);
      o.stop(q + duree + 0.03);
    });
  }
  // Valse originale, en la mineur puis en do : une case par temps, « - » tient la note, « . » se tait
  var AIR = ('76 - 72 | 69 - . | 71 72 74 | 72 - . | 74 - 71 | 68 - . | 71 69 68 | 69 - . | 76 - 72 | 69 - 72 | 77 - 76 | 74 - . | 74 76 77 | 76 - 72 | 71 - 68 | 69 - . | ' +
    '79 - 76 | 72 - . | 74 76 77 | 76 - . | 77 - 74 | 71 - 74 | 72 - 76 | 72 - . | 81 - 77 | 76 - 72 | 74 - 71 | 72 - 69 | 77 76 74 | 72 - 69 | 71 - 68 | 69 - .').split(' | ').map(function (m) { return m.split(' '); });
  var BASSE = [57, 57, 52, 57, 52, 52, 52, 57, 57, 57, 50, 50, 50, 57, 52, 57, 48, 48, 43, 48, 43, 43, 48, 48, 53, 48, 43, 57, 50, 57, 52, 57], MINEUR = { 57: [60, 64], 52: [56, 62], 50: [57, 65], 48: [64, 67], 43: [59, 65], 53: [57, 60] };
  S.suivre = function () {
    if (!ctx || ctx.state !== 'running' || coupe) return;
    if (prochain < ctx.currentTime - 0.3) prochain = ctx.currentTime + 0.1;
    while (prochain < ctx.currentTime + 0.25) {
      var m = Math.floor(pas / 3) % AIR.length, t = pas % 3, d = 0.36, x = AIR[m][t], l = 1;
      if (x !== '-' && x !== '.') {
        while (t + l < 3 && AIR[m][t + l] === '-') l++;
        anche(prochain, +x, d * l * 0.95, 0.2);
      }
      if (t === 0) ton(prochain, freq(BASSE[m] - 12), 0.4, 'triangle', 0.9, musique);
      else MINEUR[BASSE[m]].forEach(function (n) { ton(prochain, freq(n), 0.16, 'triangle', 0.24, musique); });
      prochain += d;
      pas++;
    }
  };
  var EFFETS = {
    carte: function (q) { souffle(q, 0.09, 2600, 0.5, 900); ton(q + 0.05, 150, 0.07, 'sine', 0.5, null, 80); },
    donner: function (q) { souffle(q, 0.06, 3400, 0.26, 1500); },
    melanger: function (q) { for (var i = 0; i < 14; i++) souffle(q + i * 0.035, 0.04, 3000 + i * 60, 0.2, 1500); },
    pli: function (q) { souffle(q, 0.22, 900, 0.4, 2600); },
    gagne: function (q) { ton(q, 659, 0.1, 'triangle', 0.2); ton(q + 0.08, 880, 0.18, 'triangle', 0.2); },
    choix: function (q) { ton(q, 620, 0.05, 'triangle', 0.09); },
    oui: function (q) { ton(q, 440, 0.09, 'triangle', 0.22); ton(q + 0.07, 660, 0.14, 'triangle', 0.22); },
    non: function (q) { ton(q, 300, 0.12, 'triangle', 0.2, null, 210); },
    prise: function (q) { [523, 659, 784].forEach(function (f, i) { ton(q + i * 0.08, f, 0.18, 'triangle', 0.24); }); },
    belote: function (q) { [784, 988, 1175, 1568].forEach(function (f, i) { ton(q + i * 0.07, f, 0.22, 'triangle', 0.2); }); },
    fait: function (q) { [523, 659, 784, 1047].forEach(function (f, i) { ton(q + i * 0.11, f, 0.3, 'triangle', 0.26); }); },
    dedans: function (q) { [392, 370, 349, 262].forEach(function (f, i) { ton(q + i * 0.17, f, 0.3, 'triangle', 0.24); }); },
    capot: function (q) { [523, 659, 784, 1047, 784, 1047, 1319].forEach(function (f, i) { ton(q + i * 0.1, f, 0.32, 'triangle', 0.26); ton(q + i * 0.1, f / 2, 0.3, 'square', 0.05); }); },
    tour: function (q) { ton(q, 880, 0.09, 'sine', 0.13); }
  };
  S.effet = function (nom) {
    if (!ctx || muet || ctx.state !== 'running') return;
    EFFETS[nom](ctx.currentTime + 0.005);
  };
})();
