/**
 * 3_Son - v1.0 - 01/01/2027
 * Petits bruits doux, fabriqués par le jeu : aucun fichier son.
 */
(function () {
  var J = window.Sudoku, S = J.Son = {}, ctx = null, sortie, muet = false;
  J.versions['3_Son'] = '1.0';
  S.reveiller = function () {
    var A = window.AudioContext || window.webkitAudioContext;
    if (!A || muet) return;
    if (!ctx) {
      ctx = new A();
      sortie = ctx.createGain();
      sortie.gain.value = 0.5;
      sortie.connect(ctx.destination);
    }
    if (ctx.state === 'suspended' && !window.MesJeux.fige()) ctx.resume().catch(function () { S.refus = true; });
  };
  ['pointerup', 'touchend', 'keydown'].forEach(function (n) { window.addEventListener(n, S.reveiller, true); });
  S.regler = function (sans) { muet = sans; };
  function ton(q, f, duree, volume, type, f2) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f, q);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, q + duree);
    g.gain.setValueAtTime(0.0001, q);
    g.gain.exponentialRampToValueAtTime(volume, q + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, q + duree);
    o.connect(g);
    g.connect(sortie);
    o.start(q);
    o.stop(q + duree + 0.03);
  }
  var EFFETS = {
    choix: function (q) { ton(q, 620, 0.05, 0.05); },
    pose: function (q) { ton(q, 392, 0.16, 0.22, 'triangle'); ton(q + 0.03, 587, 0.2, 0.14); },
    essai: function (q) { ton(q, 330, 0.12, 0.13, 'triangle'); },
    note: function (q) { ton(q, 880, 0.06, 0.07); },
    gomme: function (q) { ton(q, 300, 0.13, 0.12, 'triangle', 200); },
    non: function (q) { ton(q, 196, 0.22, 0.16, 'triangle', 165); },
    oui: function (q) { ton(q, 523, 0.1, 0.13); ton(q + 0.07, 659, 0.14, 0.13); },
    idee: function (q) { ton(q, 784, 0.14, 0.12); ton(q + 0.1, 988, 0.22, 0.12); },
    rangee: function (q) { [523, 659, 784].forEach(function (f, i) { ton(q + i * 0.08, f, 0.28, 0.15); }); },
    chiffre: function (q) { [659, 784, 988, 1175].forEach(function (f, i) { ton(q + i * 0.07, f, 0.3, 0.14); }); },
    bravo: function (q) { [523, 659, 784, 1047, 784, 1047, 1319].forEach(function (f, i) { ton(q + i * 0.13, f, 0.5, 0.18, 'triangle'); ton(q + i * 0.13, f / 2, 0.5, 0.08); }); }
  };
  S.effet = function (nom) { if (!muet && ctx && ctx.state === 'running' && EFFETS[nom]) EFFETS[nom](ctx.currentTime + 0.005); };
})();
