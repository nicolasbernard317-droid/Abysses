/**
 * 5_Ecran - v1.0 - 01/01/2027
 * Ce qu'on voit et ce qu'on touche : panneaux, boutons, clavier et manette. Aucune règle du jeu ici.
 */
(function () {
  var J = window.Mosaique, S = J.Son, E = J.Ecran = {}, M = window.MesJeux;
  J.versions['5_Ecran'] = '1.0';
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
    idee: 'M12 2.500a7 7 0 0 1 4 12.700V17H8v-1.800a7 7 0 0 1 4-12.700zM9.500 20.500h5',
    pause: 'M8 5v14M16 5v14',
    resultats: 'M5 20V11M12 20V4M19 20v-6',
    plus: 'M5 12h.5M11.800 12h.5M18.500 12h.5',
    joueur: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 21c.5-4.500 3.500-6.500 7.500-6.500s7 2 7.500 6.500',
    avant: 'M15 4l-8 8 8 8',
    apres: 'M9 4l8 8-8 8',
    infini: 'M12 12c-2-3-3.600-4-5.500-4a4 4 0 0 0 0 8c1.900 0 3.500-1 5.500-4s3.600-4 5.500-4a4 4 0 0 1 0 8c-1.900 0-3.500-1-5.500-4z',
    annuler: 'M8 5L4 9l4 4M4 9h10a5.500 5.500 0 0 1 0 11h-4',
    image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.500 9h.5',
    cadenas: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3',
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
  var TOUCHES = { ArrowLeft: 'gauche', ArrowRight: 'droite', ArrowUp: 'haut', ArrowDown: 'bas', Enter: 'a', Escape: 'start', Backspace: 'b', p: 'start', ' ': 'a', e: 'x', m: 'y', i: 'l' };
  window.addEventListener('keydown', function (e) {
    if (M.fige() || e.altKey) return;
    var t = TOUCHES[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (!t || e.ctrlKey || e.metaKey) return;
    if (t in E.tenu) E.tenu[t] = true;
    if (e.repeat && !/gauche|droite|haut|bas/.test(t)) return;
    e.preventDefault();
    ordre(t);
  });
  // Flèches gardées appuyées et joystick, pour viser
  E.tenu = { gauche: false, droite: false };
  E.axe = [0, 0];
  window.addEventListener('keyup', function (e) { var t = TOUCHES[e.key]; if (t in E.tenu) E.tenu[t] = false; });
  window.addEventListener('blur', function () { E.tenu.gauche = E.tenu.droite = false; });
  window.addEventListener('pointerdown', function () { document.documentElement.classList.remove('touches'); }, true);
  var avant = {}, repete = {};
  function lireManette(t) {
    var l = navigator.getGamepads ? navigator.getGamepads() : [], m = [].filter.call(l, Boolean)[0], e;
    if (!m) {
      if (avant.gauche || avant.droite) E.tenu.gauche = E.tenu.droite = false;
      avant = {};
      E.axe = [0, 0];
      return;
    }
    function b(i) { return !!m.buttons[i] && (m.buttons[i].pressed || m.buttons[i].value > 0.5); }
    e = { gauche: b(14) || m.axes[0] < -0.6, droite: b(15) || m.axes[0] > 0.6, haut: b(12) || m.axes[1] < -0.6, bas: b(13) || m.axes[1] > 0.6, a: b(0), b: b(1), x: b(2), y: b(3), l: b(4) || b(6), r: b(5) || b(7), start: b(9) };
    E.axe = [m.axes[0] || 0, m.axes[1] || 0];
    ['gauche', 'droite'].forEach(function (k) { if (e[k] !== !!avant[k]) E.tenu[k] = e[k]; });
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
    var d = Math.min(0.1, Math.max(0, (t - dernier) / 1000));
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

})();
