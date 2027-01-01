/**
 * 3_Son - v1.0 - 01/01/2027
 * Petits bruits d'eau, le ressac et quelques notes de kalimba, fabriqués par le jeu : aucun fichier son.
 */
(function () {
  var J = window.Bulles, S = J.Son = {}, M = window.MesJeux, ctx = null, sortie, fond, mer = null, muet = false, sansMusique = false, scene = false, prochaine = 0, mesure = 0;
  J.versions['3_Son'] = '1.0';
  S.reveiller = function () {
    var A = window.AudioContext || window.webkitAudioContext;
    if (!A || muet && sansMusique) return;
    if (!ctx) {
      ctx = new A();
      sortie = ctx.createGain();
      sortie.gain.value = 0.5;
      sortie.connect(ctx.destination);
      fond = ctx.createGain();
      fond.gain.value = 0;
      fond.connect(ctx.destination);
    }
    if (ctx.state === 'suspended' && !M.fige()) ctx.resume().catch(function () { S.refus = true; });
  };
  ['pointerup', 'touchend', 'keydown'].forEach(function (n) { window.addEventListener(n, S.reveiller, true); });
  document.addEventListener('visibilitychange', function () {
    if (!ctx) return;
    if (document.hidden) ctx.suspend();
    else S.reveiller();
  });
  S.regler = function (sons, musique) {
    muet = !sons;
    sansMusique = !musique;
  };
  /** En jeu, la mer et la musique ; ailleurs, la mer seule s'éteint doucement. */
  S.scene = function (oui) { scene = oui; };
  function ton(q, f, duree, volume, type, f2, vers) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f, q);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, q + duree);
    g.gain.setValueAtTime(0.0001, q);
    g.gain.exponentialRampToValueAtTime(volume, q + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, q + duree);
    o.connect(g);
    g.connect(vers || sortie);
    o.start(q);
    o.stop(q + duree + 0.03);
  }
  function bruit(duree) {
    var b = ctx.createBuffer(1, ctx.sampleRate * duree, ctx.sampleRate), d = b.getChannelData(0), x = 0;
    for (var i = 0; i < d.length; i++) {
      x = x * 0.97 + (Math.random() * 2 - 1) * 0.1;
      d[i] = x * Math.min(1, i / 3000, (d.length - i) / 3000);
    }
    return b;
  }
  function souffle(q, duree, volume, f) {
    var s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createBiquadFilter();
    s.buffer = S.souffleur = S.souffleur || bruit(1.2);
    p.type = 'bandpass';
    p.frequency.value = f;
    g.gain.setValueAtTime(volume, q);
    g.gain.exponentialRampToValueAtTime(0.0001, q + duree);
    s.connect(p);
    p.connect(g);
    g.connect(sortie);
    s.start(q);
    s.stop(q + duree);
  }
  var GAMME = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760];
  var EFFETS = {
    choix: function (q) { ton(q, 620, 0.05, 0.05); },
    oui: function (q) { ton(q, 523, 0.1, 0.13); ton(q + 0.07, 659, 0.14, 0.13); },
    non: function (q) { ton(q, 196, 0.22, 0.16, 'triangle', 165); },
    tir: function (q) { ton(q, 260, 0.13, 0.17, 'sine', 620); souffle(q, 0.12, 0.3, 900); },
    pose: function (q) { ton(q, 300, 0.1, 0.15, 'sine', 210); },
    rebond: function (q) { ton(q, 420, 0.06, 0.09, 'sine', 330); },
    // Une note de plus à chaque bulle
    pop: function (q, n) { ton(q, GAMME[Math.min(9, n || 0)], 0.14, 0.2, 'sine', GAMME[Math.min(9, n || 0)] * 1.35); ton(q, 1900, 0.03, 0.05); },
    plouf: function (q, n) { ton(q, 520 - Math.min(8, n || 0) * 24, 0.16, 0.13, 'sine', 170); },
    perle: function (q) { [1047, 1319, 1568].forEach(function (f, i) { ton(q + i * 0.055, f, 0.4, 0.11); }); },
    boum: function (q) { ton(q, 150, 0.34, 0.4, 'sine', 46); souffle(q, 0.35, 1.1, 320); },
    glace: function (q) { [2100, 2700, 3300].forEach(function (f, i) { ton(q + i * 0.03, f, 0.09, 0.06, 'triangle'); }); },
    brume: function (q) { souffle(q, 0.5, 0.6, 1500); },
    magique: function (q) { [523, 659, 784, 1047, 1319].forEach(function (f, i) { ton(q + i * 0.05, f, 0.35, 0.11, 'triangle'); }); },
    idee: function (q) { ton(q, 784, 0.14, 0.12); ton(q + 0.1, 988, 0.22, 0.12); },
    etoile: function (q, n) { ton(q, [784, 988, 1319][n || 0], 0.5, 0.18, 'triangle'); ton(q, [392, 494, 659][n || 0], 0.5, 0.1); },
    bravo: function (q) { [523, 659, 784, 1047, 784, 1047, 1319].forEach(function (f, i) { ton(q + i * 0.13, f, 0.5, 0.18, 'triangle'); ton(q + i * 0.13, f / 2, 0.5, 0.08); }); },
    dommage: function (q) { [440, 392, 330].forEach(function (f, i) { ton(q + i * 0.17, f, 0.4, 0.13, 'triangle'); }); }
  };
  /** retard : secondes ; n : rang, pour les suites de notes. */
  S.effet = function (nom, retard, n) { if (!muet && ctx && ctx.state === 'running' && EFFETS[nom]) EFFETS[nom](ctx.currentTime + 0.005 + (retard || 0), n); };

  // La musique : des accords calmes égrenés, jamais deux fois pareil
  var ACCORDS = [[262, 330, 392, 523, 659], [220, 262, 330, 440, 523], [175, 262, 349, 440, 523], [196, 294, 392, 494, 587]];
  function allumerMer() {
    var s = ctx.createBufferSource(), p = ctx.createBiquadFilter(), g = ctx.createGain(), o = ctx.createOscillator(), v = ctx.createGain();
    s.buffer = bruit(7);
    s.loop = true;
    p.type = 'lowpass';
    p.frequency.value = 650;
    g.gain.value = 0.45;
    o.frequency.value = 0.11;
    v.gain.value = 0.3;
    o.connect(v);
    v.connect(g.gain);
    s.connect(p);
    p.connect(g);
    g.connect(fond);
    s.start();
    o.start();
    mer = s;
  }
  S.avancer = function () {
    if (!ctx || ctx.state !== 'running') return;
    var q = ctx.currentTime, joue = scene && !sansMusique && !M.fige();
    if (joue && !mer) allumerMer();
    fond.gain.setTargetAtTime(joue ? 0.34 : 0, q, 0.6);
    if (!joue) {
      prochaine = 0;
      return;
    }
    if (prochaine < q) prochaine = q + 0.3;
    while (prochaine < q + 0.25) {
      var a = ACCORDS[Math.floor(mesure / 8) % 4], t = mesure % 8;
      if (t === 0) ton(prochaine, a[0] / 2, 2.6, 0.16, 'sine', 0, fond);
      if (t === 0 || t === 3 || t === 6 || Math.random() < 0.38) ton(prochaine, a[t === 0 ? 1 : 1 + Math.floor(Math.random() * 4)] * (Math.random() < 0.25 ? 2 : 1), 1.5, 0.11, 'triangle', 0, fond);
      prochaine += 0.34;
      mesure++;
    }
  };
})();
