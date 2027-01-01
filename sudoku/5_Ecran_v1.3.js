/**
 * 5_Ecran - v1.3 - 01/01/2027
 * Ce qu'on voit et ce qu'on touche : panneaux, boutons, grille, clavier et manette. Aucune règle du jeu ici.
 */
(function () {
  var J = window.Sudoku, G = J.Grille, S = J.Son, E = J.Ecran = {}, M = window.MesJeux;
  J.versions['5_Ecran'] = '1.3';
  E.creer = function (balise, o, parent) {
    var e = document.createElement(balise);
    Object.keys(o || {}).forEach(function (k) {
      if (k === 'html') e.innerHTML = o[k];
      else if (k in e) e[k] = o[k];
      else e.setAttribute(k, o[k]);
    });
    if (parent) parent.appendChild(e);
    return e;
  };
  E.echapper = function (t) { return String(t).replace(/[<&]/g, function (c) { return c === '<' ? '&lt;' : '&amp;'; }); };
  /** Espace insécable avant ! ? : et entre un nombre et son mot. */
  function lier(t) { return String(t).replace(/ ([!?:»])/g, '\u00a0$1').replace(/« /g, '«\u00a0'); }
  E.lier = lier;
  var TRAITS = {
    annuler: 'M9 5L4 10l5 5M4 10h10c4 0 6 2.500 6 5.500S18 20 15 20h-4',
    refaire: 'M15 5l5 5-5 5M20 10H10c-4 0-6 2.500-6 5.500S6 20 9 20h4',
    verifier: 'M4 12.500l5.500 5.500L20 6.500',
    idee: 'M12 2.500a7 7 0 0 1 4 12.700V17H8v-1.800a7 7 0 0 1 4-12.700zM9.500 20.500h5',
    stylo: 'M5 19l1.200-4.500L16.500 4.200l3.300 3.300L9.500 17.800zM14 6.700l3.300 3.300M4 22h16',
    notes: 'M5 5h1M11.500 5h1M18 5h1M5 12h1M11.500 12h1M18 12h1M5 19h1M11.500 19h1M18 19h1',
    essai: 'M4 20l1.500-5.500L16 4l4 4L9.500 18.500zM14 6l4 4',
    gomme: 'M9 20l-5-5L14.500 4.500l6 6L11 20zM9 10l6 6M9 20h11',
    garder: 'M4 12.500l5.500 5.500L20 6.500',
    pause: 'M8 5v14M16 5v14',
    jouer: 'M7 4.500v15l12-7.500z',
    jour: 'M4 6h16v14H4zM4 10.500h16M8 3v5M16 3v5',
    imprimer: 'M7 8V3h10v5M7 17H4V8h16v9h-3M7 14h10v7H7z',
    resultats: 'M5 20V11M12 20V4M19 20v-6',
    plus: 'M5 12h.5M11.800 12h.5M18.500 12h.5',
    joueur: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 21c.5-4.500 3.500-6.500 7.500-6.500s7 2 7.500 6.500',
    retour: 'M14 4l-8 8 8 8M6 12h15',
    envoyer: 'M4 12L20 4l-5 16-4-6.500zM11 13.500L20 4',
    etoile: 'M12 2.500l2.900 6.300 6.800.7-5.100 4.600 1.500 6.800L12 17.400l-6.100 3.500 1.500-6.800L2.300 9.500l6.800-.7z'
  };
  E.icone = function (nom) { return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="' + TRAITS[nom] + '"/></svg>'; };

  // Ce qui reçoit les ordres : le dernier écran ouvert
  var zones = [], racine = document.getElementById('app');
  /**
   * Un écran de boutons reçoit la croix, A et B.
   * @param {HTMLElement} e Contient les boutons
   * @param {Object} o { choisi: élément, retour: fonction, ordre: fonction(t) qui renvoie vrai si elle s'en occupe }
   * @return {Function} À appeler pour fermer
   */
  E.activer = function (e, o) {
    var z = { e: e, o: o || {} };
    zones.push(z);
    E.viser(z.o.choisi || boutons(e)[0], z);
    return function () { zones = zones.filter(function (x) { return x !== z; }); };
  };
  function boutons(e) { return [].filter.call(e.querySelectorAll('button'), function (b) { return !b.disabled && b.offsetParent !== null && !b.classList.contains('arriere'); }); }
  E.haut = function () { return zones[zones.length - 1]; };
  E.viser = function (b, z) {
    z = z || E.haut();
    if (!z) return;
    [].forEach.call(z.e.querySelectorAll('.vise'), function (x) { x.classList.remove('vise'); });
    z.vise = b || null;
    if (!b) return;
    b.classList.add('vise');
    if (b.closest('.defile')) b.scrollIntoView({ block: 'nearest' });
  };
  /** Le bouton le plus proche dans une direction, ou null. */
  E.proche = function (ici, l, x, y) {
    var r = ici.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, m = null, note = Infinity;
    l.forEach(function (b) {
      if (b === ici) return;
      var q = b.getBoundingClientRect(), dx = q.left + q.width / 2 - cx, dy = q.top + q.height / 2 - cy, avance = x ? dx * x : dy * y;
      // Il faut vraiment avancer : le bord du voisin doit dépasser le nôtre
      if (x ? (x > 0 ? q.left < r.right - 6 : q.right > r.left + 6) : (y > 0 ? q.top < r.bottom - 6 : q.bottom > r.top + 6)) return;
      // Pile en face, même si le bouton est plus large que le nôtre : aucun écart à compter
      if (x ? cy > q.top && cy < q.bottom : cx > q.left && cx < q.right) {
        if (x) dy = 0;
        else dx = 0;
      }
      var cote = x ? Math.max(0, q.top - r.bottom, r.top - q.bottom) * 3 + Math.abs(dy) * 0.6 : Math.max(0, q.left - r.right, r.left - q.right) * 3 + Math.abs(dx) * 0.6, s = avance + cote;
      if (s < note) {
        note = s;
        m = b;
      }
    });
    return m;
  };
  function ordre(t) {
    if (M.fige()) return;
    var z = E.haut();
    if (!z) return;
    document.documentElement.classList.add('touches');
    if (z.o.ordre && z.o.ordre(t)) return;
    var l = boutons(z.e), ici = l.indexOf(z.vise) < 0 ? null : z.vise;
    if (t === 'a') { if (ici) ici.click(); } else if (t === 'b' || t === 'start') { if (z.o.retour) z.o.retour(); } else if (/gauche|droite|haut|bas/.test(t)) {
      var b = ici ? E.proche(ici, l, t === 'gauche' ? -1 : t === 'droite' ? 1 : 0, t === 'haut' ? -1 : t === 'bas' ? 1 : 0) : l[0];
      if (b) {
        S.effet('choix');
        E.viser(b, z);
      }
    }
  }
  E.ordre = ordre;
  var TOUCHES = { ArrowLeft: 'gauche', ArrowRight: 'droite', ArrowUp: 'haut', ArrowDown: 'bas', Enter: 'a', Escape: 'start', Backspace: 'b', Delete: 'b', p: 'start', ' ': 'a', n: 'notes', e: 'essai', s: 'stylo', u: 'x', i: 'y', v: 'verifier', r: 'refaire' };
  window.addEventListener('keydown', function (e) {
    if (M.fige() || e.altKey) return;
    var c = /^[1-9]$/.test(e.key) ? e.key : /^Numpad[1-9]$/.test(e.code) ? e.code.slice(6) : '', t = c ? 'c' + c : TOUCHES[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (e.key === '0') t = 'b';
    if (e.ctrlKey || e.metaKey) t = e.key.toLowerCase() === 'z' ? (e.shiftKey ? 'refaire' : 'x') : e.key.toLowerCase() === 'y' ? 'refaire' : '';
    if (!t || e.repeat && !/gauche|droite|haut|bas|^x$/.test(t)) return;
    e.preventDefault();
    ordre(t);
  });
  window.addEventListener('pointerdown', function () { document.documentElement.classList.remove('touches'); }, true);
  var avant = {}, repete = {};
  function lireManette(t) {
    var l = navigator.getGamepads ? navigator.getGamepads() : [], m = [].filter.call(l, Boolean)[0], e;
    if (!m) {
      avant = {};
      return;
    }
    function b(i) { return !!m.buttons[i] && (m.buttons[i].pressed || m.buttons[i].value > 0.5); }
    e = { gauche: b(14) || m.axes[0] < -0.6, droite: b(15) || m.axes[0] > 0.6, haut: b(12) || m.axes[1] < -0.6, bas: b(13) || m.axes[1] > 0.6, a: b(0), b: b(1), x: b(2), y: b(3), l: b(4) || b(6), r: b(5) || b(7), start: b(9) };
    Object.keys(e).forEach(function (k) {
      if (!e[k] || avant[k] && !(/gauche|droite|haut|bas/.test(k) && t > repete[k])) return;
      repete[k] = t + (avant[k] ? 110 : 360);
      S.reveiller();
      ordre(k);
    });
    avant = e;
    document.documentElement.classList.toggle('manette', true);
  }
  var dernier = 0;
  E.surTemps = null;
  E.image = function (t) {
    requestAnimationFrame(E.image);
    var d = Math.min(0.25, Math.max(0, (t - dernier) / 1000));
    dernier = t;
    lireManette(t);
    if (E.surTemps) E.surTemps(d);
  };

  /**
   * Un panneau par-dessus tout. o : { id, titre, haut, bas, boutons: [{ nom, detail, icone, fort, discret }], colonnes, choisi, retour: false pour l'interdire, pret }
   * @return {Promise<number>} Rang du bouton, ou -1 avec B
   */
  E.panneau = function (o) {
    return new Promise(function (ok) {
      var v = E.creer('section', { className: 'voile ' + (o.classe || ''), id: o.id || '' }, racine), boite = E.creer('div', { className: 'boite' }, v), fermer, l;
      boite.innerHTML = lier((o.titre ? '<h2>' + o.titre + '</h2>' : '') + (o.haut || ''));
      var z = E.creer('div', { className: 'liste' }, boite);
      if (o.colonnes) z.style.gridTemplateColumns = 'repeat(' + o.colonnes + ',minmax(0,1fr))';
      l = o.boutons.map(function (b, i) {
        var e = E.creer('button', { type: 'button', className: 'bt' + (b.fort ? ' fort' : '') + (b.discret ? ' discret' : '') + (b.large ? ' large' : ''), html: (b.icone ? E.icone(b.icone) : '') + '<span>' + lier(b.nom) + (b.detail ? '<small>' + lier(b.detail) + '</small>' : '') + '</span>' }, z);
        e.addEventListener('click', function () {
          S.effet(b.effet || 'oui');
          if (!o.rester || !o.rester(i, e, l)) finir(i);
        });
        return e;
      });
      if (o.bas) E.creer('div', { className: 'bas', html: lier(o.bas) }, boite);
      function finir(i) {
        fermer();
        v.remove();
        ok(i);
      }
      if (o.retour !== false) E.creer('button', { className: 'arriere', type: 'button', html: '← Retour' }, v).addEventListener('click', function () {
        S.effet('non');
        finir(-1);
      });
      fermer = E.activer(boite, { choisi: l[o.choisi || 0], retour: o.retour === false ? null : function () { finir(-1); } });
      v.finir = finir;
      if (o.pret) o.pret(v, finir, l);
    });
  };

  // La grille : 81 cases, redessinées seulement quand elles changent
  E.faireGrille = function (parent, surAppui) {
    var g = E.creer('div', { className: 'grille', role: 'grid', 'aria-label': 'Grille de sudoku' }, parent), cases = [], etats = [];
    for (var k = 0; k < 81; k++) {
      var c = E.creer('div', { className: 'case' + (k % 9 === 2 || k % 9 === 5 ? ' d' : '') + (Math.floor(k / 9) === 2 || Math.floor(k / 9) === 5 ? ' b' : ''), role: 'gridcell' }, g);
      c.dataset.k = k;
      cases.push(c);
      etats.push('');
    }
    if (surAppui) {
      var tenu = false, derniere = -1, sous = function (e) {
        var r = g.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * 9), y = Math.floor((e.clientY - r.top) / r.height * 9);
        return x < 0 || x > 8 || y < 0 || y > 8 ? -1 : y * 9 + x;
      };
      g.addEventListener('pointerdown', function (e) {
        tenu = true;
        derniere = sous(e);
        if (derniere >= 0) surAppui(derniere, false);
      });
      // Le doigt glisse : la case suit, sans rien écrire
      window.addEventListener('pointermove', function (e) {
        if (!tenu) return;
        var k = sous(e);
        if (k >= 0 && k !== derniere) {
          derniere = k;
          surAppui(k, true);
        }
      });
      ['pointerup', 'pointercancel'].forEach(function (n) { window.addEventListener(n, function () { tenu = false; }); });
    }
    return {
      e: g,
      cases: cases,
      /** l : pour chaque case { v, n: masque des petites notes, c: classes, barre: masque des notes barrées, vif: masque des notes vives, deja: masque des chiffres déjà essayés } */
      montrer: function (l) {
        for (var k = 0; k < 81; k++) {
          var x = l[k], cle = [x.v || '', x.v ? 0 : x.n || 0, x.c || '', x.barre || 0, x.vif || 0, x.v ? 0 : x.deja || 0].join('|');
          if (cle === etats[k]) continue;
          etats[k] = cle;
          var base = 'case' + (k % 9 === 2 || k % 9 === 5 ? ' d' : '') + (Math.floor(k / 9) === 2 || Math.floor(k / 9) === 5 ? ' b' : ''), t = '';
          cases[k].className = base + (x.c ? ' ' + x.c : '') + (cases[k].classList.contains('onde') ? ' onde' : '');
          if (x.v) t = '<b>' + x.v + '</b>';
          else if (x.n || x.deja) {
            t = '<i>';
            for (var d = 1; d < 10; d++) t += '<u' + (x.barre >> d & 1 ? ' class="barre"' : x.deja >> d & 1 ? ' class="deja"' : x.vif & x.n & 1 << d ? ' class="vif"' : '') + '>' + ((x.n | x.deja) >> d & 1 ? d : '') + '</u>';
            t += '</i>';
          }
          cases[k].innerHTML = t;
          cases[k].setAttribute('aria-label', G.ou(k) + (x.v ? ', ' + x.v : ', vide'));
        }
      },
      /** Une vague sur ces cases, depuis celle qu'on vient de remplir. */
      onde: function (l, k) {
        l.forEach(function (x) {
          var e = cases[x], t = (Math.abs(x % 9 - k % 9) + Math.abs(Math.floor(x / 9) - Math.floor(k / 9))) * 45;
          e.classList.remove('onde');
          void e.offsetWidth;
          e.style.setProperty('--t', t + 'ms');
          e.classList.add('onde');
          setTimeout(function () { e.classList.remove('onde'); }, t + 620);
        });
      },
      secouer: function (k) {
        var e = cases[k];
        e.classList.remove('secoue');
        void e.offsetWidth;
        e.classList.add('secoue');
        setTimeout(function () { e.classList.remove('secoue'); }, 420);
      }
    };
  };
  E.duree = function (s) {
    s = Math.floor(s);
    var h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = ('0' + s % 60).slice(-2);
    return h ? h + ' h ' + ('0' + m).slice(-2) : m + ':' + x;
  };
  E.minutes = function (s) { return s < 60 ? Math.max(1, Math.floor(s)) + ' s' : s < 3600 ? Math.floor(s / 60) + ' min' : Math.floor(s / 3600) + ' h ' + ('0' + Math.floor(s % 3600 / 60)).slice(-2); };
})();
