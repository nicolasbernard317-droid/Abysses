/**
 * 4_Commandes - v1.8 - 29/12/2026
 * Manettes, clavier et doigt, ramenés aux mêmes ordres : x, y, a, b, start et les quatre flèches.
 * Une manette par joueur à deux ; toutes les commandes servent au joueur seul.
 */
(function () {
  var DR = window.DR;
  DR.versions['4_Commandes'] = '1.8';
  var touches = {}, neuves = {}, avant = {}, repete = [{}, {}], places = [-1, -1], deux = false;
  var doigts = {}, manche = null, tactile = false, clics = [], action = false, boutonsDoigt = { a: false, b: false };
  var GAUCHE = { KeyW: 'h', KeyZ: 'h', KeyS: 'd', KeyA: 'g', KeyQ: 'g', KeyD: 'r', Space: 'a', KeyE: 'b' };
  var DROITE = { ArrowUp: 'h', ArrowDown: 'd', ArrowLeft: 'g', ArrowRight: 'r', Enter: 'a', NumpadEnter: 'a', ShiftRight: 'b', Backspace: 'b' };
  var C = DR.Commandes = { tactile: function () { return tactile; }, derniere: 'clavier' };

  window.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (GAUCHE[e.code] || DROITE[e.code] || e.code === 'Escape' || e.code === 'KeyP') e.preventDefault();
    if (e.repeat) return;
    C.derniere = 'clavier';
    tactile = false;
    touches[e.code] = true;
    neuves[e.code] = true;
  });
  window.addEventListener('keyup', function (e) { touches[e.code] = false; });
  window.addEventListener('blur', function () { touches = {}; });

  /** Zone de l'image : x et y de 0 à 1280 et de 0 à 720. */
  C.brancher = function (toile) {
    function lieu(e) {
      var r = toile.getBoundingClientRect();
      return { x: (e.clientX - r.left) * 1280 / r.width, y: (e.clientY - r.top) * 720 / r.height };
    }
    window.addEventListener('pointerdown', function (e) {
      var p = lieu(e);
      tactile = e.pointerType !== 'mouse';
      if (tactile) C.derniere = 'doigt';
      if (action && tactile) {
        if (p.x > 1040 && p.y > 440) {
          boutonsDoigt.a = true;
          return;
        }
        if (p.x > 860 && p.y > 440) {
          boutonsDoigt.b = true;
          return;
        }
        if (p.x < 590 && p.y > 130) {
          manche = { id: e.pointerId, x0: p.x, y0: p.y, x: p.x, y: p.y, debut: performance.now() };
          return;
        }
      }
      clics.push(p);
    });
    window.addEventListener('pointermove', function (e) {
      var p = lieu(e);
      doigts.survol = e.pointerType === 'mouse' ? p : null;
      if (!manche || manche.id !== e.pointerId) return;
      manche.x = p.x;
      manche.y = p.y;
    });
    ['pointerup', 'pointercancel'].forEach(function (n) {
      window.addEventListener(n, function (e) {
        if (!manche || manche.id !== e.pointerId) return;
        // Un appui bref, sans glisser, montre un endroit du terrain
        if (n === 'pointerup' && performance.now() - manche.debut < 260 && Math.abs(manche.x - manche.x0) + Math.abs(manche.y - manche.y0) < 24) clics.push({ x: manche.x0, y: manche.y0 });
        manche = null;
      });
    });
    toile.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  };
  C.manche = function () { return manche; };
  /** En action, le doigt pilote un joystick ; ailleurs, il touche les boutons à l'écran. */
  C.enAction = function (oui) {
    if (oui !== action) manche = null;
    action = oui;
  };
  C.aDeux = function (oui) {
    deux = oui;
    if (!oui) places = [-1, -1];
  };
  C.places = function () { return places; };
  C.placer = function (joueur, manette) { places[joueur] = manette; };
  function manettes() { return [].filter.call(navigator.getGamepads ? navigator.getGamepads() : [], function (m) { return m && m.connected; }); }
  C.nombreManettes = function () { return manettes().length; };

  function clavier(plan) {
    var o = {};
    Object.keys(plan).forEach(function (k) {
      if (touches[k]) o[plan[k]] = true;
      if (neuves[k]) o['n' + plan[k]] = true;
    });
    return o;
  }
  function ordre() { return { x: 0, y: 0, a: false, b: false, start: false, h: false, d: false, g: false, r: false }; }
  function mixer(o, k) {
    o.x += (k.r ? 1 : 0) - (k.g ? 1 : 0);
    o.y += (k.d ? 1 : 0) - (k.h ? 1 : 0);
    o.a = o.a || !!k.na;
    o.b = o.b || !!k.nb;
  }
  function lireManette(m) {
    function tenu(i) { return !!m.buttons[i] && (m.buttons[i].pressed || m.buttons[i].value > 0.5); }
    var x = m.axes[0] || 0, y = m.axes[1] || 0, z = Math.sqrt(x * x + y * y), p = avant[m.index] || {}, e = { a: tenu(0) || tenu(2), b: tenu(1) || tenu(3), start: tenu(9) }, o = ordre();
    if (z < 0.25) x = y = 0;
    if (tenu(14)) x = -1;
    if (tenu(15)) x = 1;
    if (tenu(12)) y = -1;
    if (tenu(13)) y = 1;
    o.x = x;
    o.y = y;
    ['a', 'b', 'start'].forEach(function (n) { o[n] = e[n] && !p[n]; });
    avant[m.index] = e;
    if (o.a || o.b || Math.abs(x) > 0.5 || Math.abs(y) > 0.5) {
      C.derniere = 'manette';
      tactile = false;
    }
    return o;
  }
  function ajouter(o, p) {
    o.x += p.x;
    o.y += p.y;
    ['a', 'b', 'start'].forEach(function (n) { o[n] = o[n] || p[n]; });
  }
  /** Flèches des menus : une fois à l'appui, puis en continu si on reste dessus. */
  function fleches(o, r, dt) {
    var dir = Math.abs(o.x) > Math.abs(o.y) ? (o.x > 0.55 ? 'r' : o.x < -0.55 ? 'g' : '') : (o.y > 0.55 ? 'd' : o.y < -0.55 ? 'h' : '');
    if (dir && dir !== r.dir) {
      o[dir] = true;
      r.t = 0.42;
    } else if (dir) {
      r.t -= dt;
      if (r.t <= 0) {
        o[dir] = true;
        r.t = 0.16;
      }
    }
    r.dir = dir;
  }
  /** À appeler une fois par image. Rend les ordres des deux joueurs, et ceux de tout le monde réunis. */
  C.lire = function (dt) {
    var j = [ordre(), ordre()], l = manettes(), kg = clavier(GAUCHE), kd = clavier(DROITE), brut = l.map(function (m) { return { index: m.index, o: lireManette(m) }; });
    var pause = !!(neuves.Escape || neuves.KeyP);
    mixer(j[0], kg);
    mixer(j[deux ? 1 : 0], kd);
    brut.forEach(function (b) {
      var p = deux ? places.indexOf(b.index) : 0;
      if (p >= 0) ajouter(j[p], b.o);
      pause = pause || b.o.start;
    });
    if (manche) {
      var dx = manche.x - manche.x0, dy = manche.y - manche.y0, d = Math.sqrt(dx * dx + dy * dy), f = d > 14 ? Math.min(1, d / 70) / d : 0;
      j[0].x += dx * f;
      j[0].y += dy * f;
    }
    j[0].a = j[0].a || boutonsDoigt.a;
    j[0].b = j[0].b || boutonsDoigt.b;
    boutonsDoigt.a = boutonsDoigt.b = false;
    j.forEach(function (o, i) {
      o.x = DR.borner(o.x, -1, 1);
      o.y = DR.borner(o.y, -1, 1);
      fleches(o, repete[i], dt);
    });
    var tous = ordre();
    j.forEach(function (o) { Object.keys(tous).forEach(function (k) { tous[k] = tous[k] || o[k]; }); });
    var r = { joueurs: j, tous: tous, pause: pause, clics: clics, survol: doigts.survol || null, manettes: brut.filter(function (b) { return b.o.a; }).map(function (b) { return b.index; }), claviers: [!!kg.na, !!kd.na] };
    if (deux) brut.forEach(function (b) { if (places.indexOf(b.index) < 0) ['a', 'b'].forEach(function (k) { tous[k] = tous[k] || b.o[k]; }); });
    clics = [];
    neuves = {};
    return r;
  };
})();
