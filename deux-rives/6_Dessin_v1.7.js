/**
 * 6_Dessin - v1.7 - 29/12/2026
 * Personnages, machines, bateaux et objets, dessinés par le jeu puis gardés en images prêtes à poser.
 */
(function () {
  var DR = window.DR, TRAIT = '#20202c';
  DR.versions['6_Dessin'] = '1.7';
  var D = DR.Dessin = { echelle: 1.5 }, cache = {};
  D.oublier = function () { cache = {}; };

  function toile(l, h) {
    var c = document.createElement('canvas');
    c.width = Math.ceil(l * D.echelle);
    c.height = Math.ceil(h * D.echelle);
    var x = c.getContext('2d');
    x.scale(D.echelle, D.echelle);
    x.lineJoin = x.lineCap = 'round';
    return { c: c, x: x };
  }
  D.toile = toile;
  /** Image gardée en mémoire ; (ax, ay) est le point posé au sol. */
  function image(cle, l, h, ax, ay, peindre) {
    if (!cache[cle]) {
      var t = toile(l, h);
      t.x.translate(ax, ay);
      peindre(t.x);
      cache[cle] = { c: t.c, l: l, h: h, ax: ax, ay: ay };
    }
    return cache[cle];
  }
  D.image = image;
  function poser(x, im, px, py, sens, taille, angle) {
    var k = taille || 1;
    if (sens >= 0 && !angle) {
      x.drawImage(im.c, px - im.ax * k, py - im.ay * k, im.l * k, im.h * k);
      return;
    }
    x.save();
    x.translate(px, py);
    if (angle) x.rotate(angle);
    x.scale(sens < 0 ? -k : k, k);
    x.drawImage(im.c, -im.ax, -im.ay, im.l, im.h);
    x.restore();
  }
  D.poser = poser;

  // Petits outils de tracé
  function degrade(x, x0, y0, x1, y1, a, b) {
    var g = x.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    return g;
  }
  D.degrade = degrade;
  function finir(x, couleur, trait) {
    if (couleur) {
      x.fillStyle = couleur;
      x.fill();
    }
    if (trait === 0) return;
    x.lineWidth = trait || 1.8;
    x.strokeStyle = TRAIT;
    x.stroke();
  }
  function rond(x, cx, cy, rx, ry, couleur, trait, a) {
    x.beginPath();
    x.ellipse(cx, cy, rx, ry, a || 0, 0, Math.PI * 2);
    finir(x, couleur, trait);
  }
  D.rond = rond;
  function forme(x, pts, couleur, trait) {
    x.beginPath();
    x.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1]);
    x.closePath();
    finir(x, couleur, trait);
  }
  D.forme = forme;
  function ligne(x, pts, couleur, epaisseur) {
    x.beginPath();
    x.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1]);
    x.lineWidth = epaisseur;
    x.strokeStyle = couleur;
    x.stroke();
  }
  /** Membre : trait sombre dessous, couleur dessus. */
  function membre(x, pts, couleur, e) {
    ligne(x, pts, TRAIT, e + 3);
    ligne(x, pts, couleur, e);
  }
  D.membre = membre;
  function boite(x, a, b, l, h, r) {
    x.beginPath();
    x.moveTo(a + r, b);
    x.arcTo(a + l, b, a + l, b + h, r);
    x.arcTo(a + l, b + h, a, b + h, r);
    x.arcTo(a, b + h, a, b, r);
    x.arcTo(a, b, a + l, b, r);
    x.closePath();
  }
  D.boite = boite;

  // Armes
  function hache(x, px, py, a, k) {
    x.save();
    x.translate(px, py);
    x.rotate(a);
    x.scale(k, k);
    membre(x, [0, 12, 0, -20], '#9a6636', 3);
    x.beginPath();
    x.moveTo(-2, -20);
    x.quadraticCurveTo(8, -21, 14, -27);
    x.quadraticCurveTo(18, -16, 13, -5);
    x.quadraticCurveTo(8, -11, -2, -11);
    x.closePath();
    finir(x, degrade(x, 0, -24, 14, -8, '#8b99a8', '#f2f7fb'), 1.6);
    x.restore();
  }
  function epee(x, px, py, a) {
    x.save();
    x.translate(px, py);
    x.rotate(a);
    forme(x, [-2.6, -4, -2.2, -27, 0, -32, 2.2, -27, 2.6, -4], degrade(x, -3, 0, 3, 0, '#f5fafd', '#93a2b2'), 1.5);
    membre(x, [-7, -4, 7, -4], '#e4b33c', 2.6);
    membre(x, [0, -3, 0, 5], '#7a4a24', 2.6);
    x.restore();
  }
  function arc(x, px, py, tendu) {
    x.beginPath();
    x.moveTo(px, py - 24);
    x.quadraticCurveTo(px + 15, py, px, py + 24);
    x.lineWidth = 5;
    x.strokeStyle = TRAIT;
    x.stroke();
    x.lineWidth = 2.6;
    x.strokeStyle = '#c98b46';
    x.stroke();
    ligne(x, [px, py - 24, px - (tendu ? 15 : 0), py, px, py + 24], '#f4f0e2', 1);
    if (tendu) D.fleche(x, px + 14, py, 0);
  }
  D.fleche = function (x, px, py, a) {
    x.save();
    x.translate(px, py);
    x.rotate(a);
    ligne(x, [-28, 0, 0, 0], TRAIT, 3.4);
    ligne(x, [-28, 0, 0, 0], '#e2bd85', 1.6);
    forme(x, [8, 0, -1, -4, -1, 4], '#dfe7ee', 1.2);
    forme(x, [-30, -4, -21, 0, -30, 4, -26, 0], '#ffffff', 1);
    x.restore();
  };
  function bouclier(x, cx, cy, r, camp) {
    var c = DR.CAMPS[camp];
    if (!camp) {
      rond(x, cx, cy, r * 0.86, r, degrade(x, cx - r, cy - r, cx + r, cy + r, c.clair, c.vif));
      x.save();
      x.clip();
      x.fillStyle = '#f3e3bd';
      x.beginPath();
      x.moveTo(cx, cy);
      x.arc(cx, cy, r + 2, -Math.PI / 2, 0);
      x.moveTo(cx, cy);
      x.arc(cx, cy, r + 2, Math.PI / 2, Math.PI);
      x.fill();
      x.restore();
      rond(x, cx, cy, r * 0.86, r, null, 2.2);
      rond(x, cx, cy, r * 0.26, r * 0.3, '#dfe7ee', 1.4);
    } else {
      x.beginPath();
      x.moveTo(cx - r * 0.8, cy - r * 0.85);
      x.quadraticCurveTo(cx, cy - r * 1.1, cx + r * 0.8, cy - r * 0.85);
      x.quadraticCurveTo(cx + r * 0.85, cy + r * 0.4, cx, cy + r * 1.15);
      x.quadraticCurveTo(cx - r * 0.85, cy + r * 0.4, cx - r * 0.8, cy - r * 0.85);
      finir(x, degrade(x, cx - r, cy - r, cx + r, cy + r, '#e8485a', c.vif), 2.2);
      forme(x, [cx - r * 0.7, cy + r * 0.1, cx, cy - r * 0.45, cx + r * 0.7, cy + r * 0.1, cx + r * 0.6, cy + r * 0.45, cx, cy - r * 0.05, cx - r * 0.6, cy + r * 0.45], '#f3c64a', 0.8);
    }
  }
  D.bouclier = bouclier;

  /** Visage et coiffure, centrés en (0, 0). cavalier : casque fermé côté anglais. */
  function tete(x, camp, cavalier, sonne) {
    var peau = degrade(x, -8, -10, 10, 10, '#ffdcb8', '#e8a878');
    if (!camp) {
      var barbe = cavalier ? '#c2541c' : '#eba93a';
      rond(x, 0, 0, 12, 11.5, peau);
      x.beginPath();
      x.moveTo(-10, 0);
      x.quadraticCurveTo(-12, 17, 2, 22);
      x.quadraticCurveTo(15, 15, 13, 2);
      x.quadraticCurveTo(7, 8, 3, 4);
      x.quadraticCurveTo(-4, 8, -10, 0);
      finir(x, degrade(x, -6, 0, 8, 22, barbe, cavalier ? '#8a3410' : '#c07a1c'));
      ligne(x, [1, 8, 2, 15], 'rgba(60,20,0,.35)', 1.4);
      x.beginPath();
      x.moveTo(-14, -3);
      x.quadraticCurveTo(-12, -20, 1, -23);
      x.quadraticCurveTo(13, -20, 15, -3);
      x.quadraticCurveTo(0, -7, -14, -3);
      finir(x, degrade(x, -12, -20, 13, -4, '#eef4f8', '#76869a'));
      membre(x, [-13, -4, 1, -7, 14, -4], '#d9a441', 2.4);
      forme(x, [5, -7, 9, -7, 9, 3, 6, 3], '#c9d5df', 1.3);
      rond(x, 12.5, 3.5, 3.6, 3, '#f0b284', 1.3);
    } else if (cavalier) {
      x.beginPath();
      x.moveTo(-11, 11);
      x.lineTo(-12, -9);
      x.quadraticCurveTo(0, -19, 12, -9);
      x.lineTo(13, 10);
      x.quadraticCurveTo(1, 16, -11, 11);
      finir(x, degrade(x, -12, -12, 14, 12, '#f4f8fb', '#7d8ca0'));
      ligne(x, [2, -4, 13, -4], '#15151f', 3.2);
      ligne(x, [7, -11, 7, 12], '#e4b33c', 2);
      [2, 6, 10].forEach(function (v) { rond(x, 10.5, v, 0.9, 0.9, '#15151f', 0); });
      x.beginPath();
      x.moveTo(0, -14);
      x.quadraticCurveTo(-6, -32, -22, -25);
      x.quadraticCurveTo(-13, -21, -7, -11);
      finir(x, degrade(x, -20, -28, 0, -12, '#ff6a78', '#b01c30'));
      return;
    } else {
      rond(x, 0, 1, 11.5, 11.5, peau);
      x.beginPath();
      x.moveTo(5, -12);
      x.quadraticCurveTo(-7, -17, -13, -5);
      x.quadraticCurveTo(-18, 6, -21, 12);
      x.quadraticCurveTo(-8, 17, 1, 13);
      x.quadraticCurveTo(-5, 5, -2, -3);
      x.quadraticCurveTo(4, -7, 12, -7);
      x.quadraticCurveTo(10, -11, 5, -12);
      finir(x, degrade(x, -14, -14, 4, 12, '#e8485a', '#8a1528'));
      x.beginPath();
      x.moveTo(-6, -11);
      x.quadraticCurveTo(-13, -27, -27, -25);
      x.quadraticCurveTo(-20, -16, -9, -8);
      finir(x, '#ffd75e', 1.3);
      rond(x, 12, 3, 3, 2.6, '#f0b284', 1.2);
      ligne(x, [5, 8.5, 9, 8], '#8a4a2c', 1.6);
    }
    if (sonne) {
      ligne(x, [1, -3, 5, 1], TRAIT, 1.6);
      ligne(x, [5, -3, 1, 1], TRAIT, 1.6);
      ligne(x, [8, -3, 11, 1], TRAIT, 1.5);
      ligne(x, [11, -3, 8, 1], TRAIT, 1.5);
    } else {
      rond(x, 3, -1, 1.7, 2.3, TRAIT, 0);
      rond(x, 9.5, -1, 1.5, 2.2, TRAIT, 0);
      rond(x, 3.6, -1.8, 0.6, 0.7, '#fff', 0);
      ligne(x, [0, -4.6, 5, -4], camp ? '#7a4a24' : '#b9741a', 1.7);
    }
  }
  /** Buste, centré sur la taille en (0, 0). */
  function buste(x, camp) {
    var c = DR.CAMPS[camp];
    x.beginPath();
    x.moveTo(-10, -22);
    x.quadraticCurveTo(0, -27, 10, -22);
    x.quadraticCurveTo(14, -8, 14, 8);
    x.quadraticCurveTo(0, 13, -14, 8);
    x.quadraticCurveTo(-14, -8, -10, -22);
    finir(x, degrade(x, -12, -20, 14, 10, camp ? '#e8485a' : '#3fc6c4', c.vif));
    membre(x, [-13, 0, 0, 3, 13, 0], camp ? '#f3c64a' : '#7a4a24', 2.6);
    if (camp) forme(x, [0, -17, 5, -11, 0, -4, -5, -11], '#f3c64a', 0.9);
    else {
      x.beginPath();
      x.moveTo(-14, -19);
      [-9, -3, 3, 9, 14].forEach(function (v, i) { x.lineTo(v, i % 2 ? -21 : -15); });
      x.quadraticCurveTo(8, -29, 0, -28);
      x.quadraticCurveTo(-10, -28, -14, -19);
      finir(x, '#b98d5e', 1.5);
    }
  }
  function jambes(x, camp, f, pose) {
    var a = pose === 'marche' ? Math.sin(f / 6 * Math.PI * 2) * 8 : pose === 'tir' || pose === 'coup' ? 6 : 2.5, leve = pose === 'marche' ? Math.max(0, Math.cos(f / 6 * Math.PI * 2)) * 4 : 0, tissu = camp ? '#efe3c8' : '#6b5138';
    membre(x, [-4, -16, -4 - a * 0.7, -4 - (pose === 'marche' ? 4 - leve : 0)], tissu, 6);
    rond(x, -2 - a * 0.7, -2 - (pose === 'marche' ? 4 - leve : 0), 6, 3.4, '#4a2f1c', 1.6);
    membre(x, [4, -16, 4 + a, -4 - leve], tissu, 6);
    rond(x, 6 + a, -2 - leve, 6, 3.4, '#5c3b23', 1.6);
  }
  function tireur(x, camp, pose, f) {
    var bond = pose === 'marche' ? Math.abs(Math.sin(f / 6 * Math.PI * 2)) * 2 : 0, peau = '#f2bd90', manche = DR.CAMPS[camp].vif;
    if (camp) {
      x.save();
      x.translate(-11, -34 - bond);
      x.rotate(-0.35);
      boite(x, -5, -10, 9, 22, 3);
      finir(x, '#8a5a2c', 1.5);
      [-3, 0, 3].forEach(function (v) { ligne(x, [v, -11, v, -17], '#fff', 2); });
      x.restore();
    }
    jambes(x, camp, f, pose);
    if (!camp && pose !== 'coup') bouclier(x, -12, -30 - bond, 13, 0);
    x.save();
    x.translate(0, -20 - bond);
    if (pose === 'tir') x.rotate(0.1);
    if (pose === 'coup') x.rotate(0.16);
    if (pose === 'sonne') x.rotate(-0.18);
    buste(x, camp);
    x.save();
    x.translate(2, -33);
    tete(x, camp, false, pose === 'sonne');
    x.restore();
    if (!camp) {
      if (pose === 'tir') membre(x, [5, -17, 17, -18, 25, -12], manche, 6);
      else if (pose === 'coup') {
        membre(x, [5, -16, 20, -13], manche, 6);
        hache(x, 24, -13, 1.35, 1.15);
      } else {
        membre(x, [6, -16, 14, -9, 20, -14], manche, 6);
        hache(x, 21, -16, pose === 'sonne' ? 1.2 : 0.3, 1);
      }
      rond(x, pose === 'tir' ? 26 : 21, pose === 'tir' ? -12 : -14, 3.4, 3.4, peau, 1.4);
    } else if (pose === 'coup') {
      membre(x, [5, -16, 19, -13], manche, 5.5);
      epee(x, 22, -13, 1.3);
      rond(x, 20, -13, 3.2, 3.2, peau, 1.4);
    } else {
      var t = pose === 'vise' || pose === 'marche' && false;
      membre(x, [5, -16, 21, -13], manche, 5.5);
      arc(x, 22, -13, t);
      membre(x, [0, -15, t ? 6 : 9, t ? -13 : -6], manche, 5.5);
      rond(x, 21, -13, 3.2, 3.2, peau, 1.4);
      rond(x, t ? 8 : 10, t ? -13 : -5, 3.2, 3.2, peau, 1.4);
    }
    x.restore();
  }
  function cheval(x, camp, f, galop) {
    var robe = camp ? ['#f7f1e6', '#c9bda8'] : ['#a4683a', '#6b3f20'], crin = camp ? '#e6dccb' : '#f0d9a8', c = DR.CAMPS[camp], i, p;
    var phases = [0, 0.5, 0.25, 0.75], bases = [-20, -14, 14, 20];
    for (i = 0; i < 4; i++) {
      p = (f / 6 + phases[i]) * Math.PI * 2;
      var ample = galop ? 13 : f >= 0 ? 7 : 0, dx = Math.sin(p) * ample, dy = Math.max(0, Math.cos(p)) * (f >= 0 ? 6 : 0);
      membre(x, [bases[i], -24, bases[i] + dx * 0.4, -12, bases[i] + dx, -3 - dy], i % 2 ? robe[1] : robe[0], 6);
      rond(x, bases[i] + dx + 1, -2 - dy, 4, 2.8, '#33271f', 1.2);
    }
    x.beginPath();
    x.moveTo(-26, -38);
    x.quadraticCurveTo(-42, -34, -40, -14);
    x.quadraticCurveTo(-33, -24, -25, -28);
    finir(x, crin, 1.6);
    rond(x, 0, -34, 29, 15, degrade(x, 0, -48, 0, -20, robe[0], robe[1]));
    x.beginPath();
    x.moveTo(14, -42);
    x.quadraticCurveTo(22, -58, 29, -68);
    x.lineTo(40, -62);
    x.quadraticCurveTo(38, -44, 28, -30);
    x.closePath();
    finir(x, degrade(x, 14, -66, 36, -30, robe[0], robe[1]));
    x.beginPath();
    x.moveTo(28, -68);
    x.quadraticCurveTo(40, -72, 50, -58);
    x.quadraticCurveTo(56, -51, 50, -47);
    x.quadraticCurveTo(40, -47, 32, -54);
    x.closePath();
    finir(x, degrade(x, 28, -70, 48, -48, robe[0], robe[1]));
    forme(x, [28, -67, 28, -77, 35, -69], robe[0], 1.5);
    rond(x, 38, -61, 1.8, 2.2, TRAIT, 0);
    rond(x, 50, -53, 1.1, 1.1, TRAIT, 0);
    x.beginPath();
    x.moveTo(30, -72);
    x.quadraticCurveTo(16, -64, 9, -46);
    x.quadraticCurveTo(18, -50, 22, -48);
    x.quadraticCurveTo(26, -60, 33, -66);
    finir(x, crin, 1.5);
    x.beginPath();
    x.moveTo(-20, -46);
    x.quadraticCurveTo(0, -52, 14, -46);
    x.lineTo(17, camp ? -20 : -28);
    for (i = 1; i < 6; i++) x.lineTo(17 - i * 8, (camp ? -20 : -28) + (i % 2 ? 6 : 0));
    x.closePath();
    finir(x, degrade(x, 0, -48, 0, -18, camp ? '#e8485a' : '#3fc6c4', c.vif));
    ligne(x, camp ? [-18, -28, 15, -28] : [-18, -34, 15, -34], '#f3c64a', 2.6);
    membre(x, [42, -50, 24, -46, 8, -48], '#5c3b23', 1.6);
  }
  function cavalier(x, camp, pose, f) {
    var charge = pose === 'charge', saut = f >= 0 ? Math.abs(Math.sin(f / 6 * Math.PI * 2)) * (charge ? 5 : 2) : 0;
    x.save();
    x.translate(0, -saut);
    if (charge) x.rotate(-0.04);
    if (pose === 'sonne') x.rotate(-0.12);
    cheval(x, camp, f, charge);
    if (camp) {
      x.save();
      x.translate(6, -60);
      x.rotate(charge ? 0.06 : -0.95);
      membre(x, [-24, 0, 62, 0], '#efe3c8', 3.4);
      ligne(x, [-10, 0, 8, 0], '#c8283c', 3.4);
      ligne(x, [22, 0, 36, 0], '#c8283c', 3.4);
      forme(x, [74, 0, 61, -5, 61, 5], '#e8eef3', 1.5);
      forme(x, [54, 2, 34, 2, 40, 9, 34, 16, 54, 10], '#f3c64a', 1.2);
      x.restore();
    }
    membre(x, [2, -48, 9, -38, 5, -28], camp ? '#aab7c4' : '#6b5138', 6);
    rond(x, 8, -26, 6, 3.6, camp ? '#8b99a8' : '#4a2f1c', 1.6);
    x.translate(-2, -50);
    if (charge) x.rotate(0.14);
    buste(x, camp);
    x.save();
    x.translate(2, -33);
    tete(x, camp, true, pose === 'sonne');
    x.restore();
    if (camp) {
      membre(x, [6, -16, 14, -9], '#aab7c4', 6);
      rond(x, 15, -9, 3.6, 3.6, '#8b99a8', 1.5);
      bouclier(x, -5, -7, 12, 1);
    } else {
      membre(x, [6, -16, charge ? 24 : 15, charge ? -18 : -20], DR.CAMPS[0].vif, 6);
      hache(x, charge ? 28 : 17, charge ? -18 : -26, charge ? 1.25 : 0.12, 1.5);
      rond(x, charge ? 26 : 17, charge ? -18 : -20, 3.6, 3.6, '#f2bd90', 1.4);
    }
    x.restore();
  }
  function catapulte(x, camp, pose) {
    var c = DR.CAMPS[camp], arme = pose !== 'tir', bois = ['#c98b46', '#7f4f22'];
    x.save();
    x.translate(-38, 0);
    x.scale(0.86, 0.86);
    jambes(x, camp, 0, 'pose');
    x.translate(0, -20);
    buste(x, camp);
    x.save();
    x.translate(2, -33);
    tete(x, camp, false, pose === 'sonne');
    x.restore();
    membre(x, [5, -16, 18, arme ? -8 : -22], c.vif, 6);
    x.restore();
    [[-14, 5], [28, 5]].forEach(function (r) {
      rond(x, r[0] + 4, -12, 11, 11, '#5c3b23');
    });
    forme(x, [-28, -26, 42, -26, 42, -16, -28, -16], degrade(x, 0, -26, 0, -16, bois[0], bois[1]));
    membre(x, [14, -20, 24, -56], bois[1], 6);
    membre(x, [36, -20, 24, -56], bois[0], 6);
    x.save();
    x.translate(24, -44);
    x.rotate(arme ? -1.12 : 0.28);
    membre(x, [0, 14, 0, -46], bois[0], 5.5);
    x.beginPath();
    x.arc(0, -48, 11, 0, Math.PI);
    x.closePath();
    finir(x, bois[1]);
    if (arme) D.rocher(x, 0, -54, 9);
    x.restore();
    rond(x, 24, -44, 4, 4, '#e4b33c', 1.5);
    [[-14, 0], [30, 0]].forEach(function (r) {
      rond(x, r[0], -11, 11.5, 11.5, bois[0], 2.4);
      [0, 1, 2].forEach(function (k) { var a = k * Math.PI / 3 + 0.3; ligne(x, [r[0] - 9 * Math.cos(a), -11 - 9 * Math.sin(a), r[0] + 9 * Math.cos(a), -11 + 9 * Math.sin(a)], bois[1], 2.4); });
      rond(x, r[0], -11, 3.4, 3.4, '#4a2f1c', 1.4);
    });
    membre(x, [40, -24, 40, -62], '#7f4f22', 2.4);
    x.beginPath();
    x.moveTo(41, -62);
    x.quadraticCurveTo(52, -67, 63, -59);
    x.lineTo(56, -53);
    x.lineTo(62, -45);
    x.quadraticCurveTo(52, -50, 41, -46);
    x.closePath();
    finir(x, c.vif, 1.6);
  }
  D.rocher = function (x, cx, cy, r) {
    forme(x, [cx - r, cy + r * 0.2, cx - r * 0.7, cy - r * 0.7, cx + r * 0.1, cy - r, cx + r * 0.85, cy - r * 0.5, cx + r, cy + r * 0.35, cx + r * 0.4, cy + r, cx - r * 0.6, cy + r * 0.85], degrade(x, cx - r, cy - r, cx + r, cy + r, '#d3d6da', '#6a7079'), 1.8);
    ligne(x, [cx - r * 0.3, cy - r * 0.4, cx + r * 0.1, cy, cx + r * 0.6, cy - r * 0.1], 'rgba(40,40,60,.45)', 1.4);
  };
  var PEINTRES = { tireur: tireur, cavalier: cavalier, cata: catapulte };
  /** Image d'un soldat : type, camp, pose et numéro d'image de la marche. */
  D.soldat = function (type, camp, pose, f) {
    return image(['s', type, camp, pose, f].join('-'), 190, 140, 85, 128, function (x) { PEINTRES[type](x, camp, pose, f); });
  };
  /** Prépare les images une à une pendant le chargement. */
  D.liste = function () {
    var l = [];
    [0, 1].forEach(function (c) {
      ['pose', 'vise', 'tir', 'coup', 'sonne'].forEach(function (p) { l.push(['tireur', c, p, 0]); });
      ['pose', 'tir', 'sonne'].forEach(function (p) { l.push(['cata', c, p, 0]); });
      ['pose', 'sonne'].forEach(function (p) { l.push(['cavalier', c, p, -1]); });
      for (var f = 0; f < 6; f++) l.push(['tireur', c, 'marche', f], ['cavalier', c, 'marche', f], ['cavalier', c, 'charge', f]);
    });
    return l;
  };
  D.ombre = function (x, px, py, rx, ry) {
    // Une image étirée : bien moins coûteuse à dessiner qu'un contour, et il y en a partout
    var im = image('ombre', 64, 24, 0, 0, function (d) {
      d.fillStyle = 'rgba(10,20,30,.28)';
      d.beginPath();
      d.ellipse(32, 12, 32, 12, 0, 0, Math.PI * 2);
      d.fill();
    });
    x.drawImage(im.c, px - rx, py - ry, 2 * rx, 2 * ry);
  };
  D.hacheVolante = function () { return image('hache', 50, 50, 25, 25, function (x) { hache(x, -3, 6, 0, 0.95); }); };
  D.flecheVolante = function () { return image('fleche', 50, 20, 30, 10, function (x) { D.fleche(x, 0, 0, 0); }); };
  D.rocherVolant = function (r) { return image('rocher' + r, r * 3, r * 3, r * 1.5, r * 1.5, function (x) { D.rocher(x, 0, 0, r); }); };

  // Obstacles et bâtiments, posés au sol en (0, 0)
  function feuillage(x, boules, a, b) {
    boules.forEach(function (k) { rond(x, k[0], k[1], k[2], k[2] * 0.92, TRAIT, 3.4); });
    boules.forEach(function (k) {
      var g = x.createRadialGradient(k[0] - k[2] * 0.4, k[1] - k[2] * 0.5, 2, k[0], k[1], k[2]);
      g.addColorStop(0, a);
      g.addColorStop(1, b);
      rond(x, k[0], k[1], k[2], k[2] * 0.92, g, 0);
    });
  }
  function toit(x, pts, a, b) { forme(x, pts, degrade(x, 0, pts[3], 0, pts[1], a, b), 2); }
  function mur(x, a, b, l, h, clair, sombre) {
    x.beginPath();
    x.rect(a, b, l, h);
    finir(x, degrade(x, a, 0, a + l, 0, clair, sombre), 2);
  }
  var OBJETS = {
    foin: function (x) {
      rond(x, 0, -30, 34, 31, degrade(x, -30, -56, 30, 0, '#ffe49a', '#c98f2e'), 2.2);
      [25, 18, 11, 4].forEach(function (r) { rond(x, 0, -30, r, r * 0.92, null, 1); });
      ligne(x, [-33, -2, -20, -6, -8, -1, 6, -5, 20, -1, 34, -4], '#d8a63e', 3);
    },
    buisson: function (x) { feuillage(x, [[-14, -14, 15], [14, -13, 14], [0, -23, 17]], '#9fd86a', '#3b7f3c'); [[-10, -22], [8, -28], [15, -12]].forEach(function (p) { rond(x, p[0], p[1], 2.6, 2.6, '#ff8fa8', 1); }); },
    arbre: function (x) {
      membre(x, [0, 0, 1, -34], '#7f4f22', 11);
      feuillage(x, [[-20, -48, 22], [20, -47, 22], [0, -76, 26], [-2, -54, 24]], '#a8dd6a', '#357a3a');
      [[-20, -52], [14, -70], [22, -42], [-4, -88]].forEach(function (p) { rond(x, p[0], p[1], 4, 4, '#f0503c', 1.3); });
    },
    sapin: function (x) {
      membre(x, [0, 0, 0, -14], '#6b4526', 7);
      [[0, 24], [-18, 20], [-36, 15]].forEach(function (e) { toit(x, [-e[1], -10 + e[0], 0, -46 + e[0], e[1], -10 + e[0]], '#6cc08a', '#1f6a50'); });
      forme(x, [-6, -70, 0, -82, 6, -70, 2, -73, -2, -69], '#f7fbff', 0);
    },
    maison: function (x) {
      mur(x, -44, -50, 88, 50, '#fff1d2', '#dcbd8c');
      [-44, -14, 16, 44].forEach(function (v) { membre(x, [v, -50, v, 0], '#7f4f22', 3); });
      membre(x, [-44, -26, 44, -26], '#7f4f22', 3);
      toit(x, [-54, -48, 0, -104, 54, -48], '#e2b86a', '#9a6a2c');
      ligne(x, [-36, -58, -18, -78], 'rgba(90,50,10,.4)', 2);
      ligne(x, [10, -84, 34, -58], 'rgba(90,50,10,.4)', 2);
      boite(x, -10, -30, 22, 30, 9);
      finir(x, '#6b4526', 2);
      boite(x, 22, -42, 14, 13, 2);
      finir(x, '#ffd66b', 1.8);
      boite(x, -36, -42, 14, 13, 2);
      finir(x, '#ffd66b', 1.8);
    },
    moulin: function (x) {
      forme(x, [-42, 0, -28, -112, 28, -112, 42, 0], degrade(x, -40, 0, 40, 0, '#fff6e2', '#c9b490'), 2.4);
      toit(x, [-36, -108, 0, -150, 36, -108], '#c8743c', '#7f3f1c');
      boite(x, -11, -36, 22, 36, 10);
      finir(x, '#6b4526', 2);
      rond(x, 0, -70, 7, 8, '#ffd66b', 2);
    },
    aile: function (x) {
      [0, 1, 2, 3].forEach(function (k) {
        x.save();
        x.rotate(k * Math.PI / 2);
        membre(x, [0, 0, 0, -78], '#7f4f22', 3.4);
        boite(x, 2, -76, 18, 54, 2);
        finir(x, 'rgba(255,248,230,.94)', 1.6);
        [-62, -49, -36].forEach(function (v) { ligne(x, [2, v, 20, v], '#b98d5e', 1.4); });
        x.restore();
      });
      rond(x, 0, 0, 6, 6, '#e4b33c', 1.8);
    },
    port: function (x) {
      mur(x, -26, -24, 28, 24, '#fff1d2', '#dcbd8c');
      toit(x, [-32, -22, -12, -46, 8, -22], '#e08a4a', '#a34c20');
      mur(x, 4, -40, 16, 40, '#e9edf0', '#a9b3bd');
      forme(x, [2, -40, 2, -47, 7, -47, 7, -43, 10, -43, 10, -47, 14, -47, 14, -43, 17, -43, 17, -47, 22, -47, 22, -40], '#c9d1d8', 1.8);
      boite(x, -17, -14, 9, 14, 4);
      finir(x, '#6b4526', 1.6);
      rond(x, 12, -28, 2.6, 3.6, '#2c3440', 0);
      ligne(x, [-36, 1, 28, 1], '#7f4f22', 5);
    },
    hameau: function (x) {
      mur(x, -18, -16, 20, 16, '#fff1d2', '#dcbd8c');
      toit(x, [-23, -14, -8, -32, 7, -14], '#e2b86a', '#9a6a2c');
      mur(x, 6, -13, 15, 13, '#fff1d2', '#dcbd8c');
      toit(x, [2, -11, 13, -26, 25, -11], '#e2b86a', '#9a6a2c');
    },
    ile: function (x) {
      [[-22, 0, 9, 30], [-4, -9, 9, 40], [16, 0, 9, 32]].forEach(function (p) {
        forme(x, [p[0] - p[2] / 2, p[1], p[0] - p[2] / 2 + 1, p[1] - p[3], p[0] + p[2] / 2, p[1] - p[3] - 4, p[0] + p[2] / 2 + 1, p[1]], degrade(x, p[0] - 5, 0, p[0] + 6, 0, '#e4e9ee', '#7a8592'), 2);
        ligne(x, [p[0] - 1, p[1] - p[3] + 9, p[0] + 2, p[1] - p[3] + 14, p[0] - 1, p[1] - p[3] + 19], '#4ec9c4', 1.8);
      });
      forme(x, [4, -50, 9, -56, 15, -53, 20, -57, 17, -49, 10, -46], '#23232f', 0);
    }
  };
  D.objet = function (nom) {
    var g = { moulin: [130, 170], arbre: [110, 120], maison: [130, 120], aile: [180, 180], sapin: [70, 96] }[nom] || [100, 80];
    return image('o-' + nom, g[0], g[1], g[0] / 2, nom === 'aile' ? 90 : g[1] - 12, OBJETS[nom]);
  };
  /** Forteresse des capitales : palissade et longue maison au nord, château de pierre côté anglais. */
  D.capitale = function (camp) {
    return image('cap' + camp, 150, 130, 75, 112, function (x) {
      if (!camp) {
        for (var i = -6; i <= 6; i++) forme(x, [i * 9 - 4, -4, i * 9 - 4, -30, i * 9, -36, i * 9 + 4, -30, i * 9 + 4, -4], i % 2 ? '#b57a40' : '#9a6232', 1.5);
        forme(x, [-46, -26, -30, -78, 30, -78, 46, -26], degrade(x, 0, -80, 0, -26, '#e2b86a', '#8a5a26'), 2.4);
        [-28, -10, 8, 26].forEach(function (v) { ligne(x, [v * 0.8, -76, v, -30], 'rgba(80,45,10,.35)', 1.8); });
        membre(x, [-30, -78, -42, -92], '#7f4f22', 4);
        membre(x, [30, -78, 42, -92], '#7f4f22', 4);
        rond(x, -43, -94, 4, 4, '#e4b33c', 1.5);
        rond(x, 43, -94, 4, 4, '#e4b33c', 1.5);
        boite(x, -14, -34, 28, 34, 6);
        finir(x, '#4a2f1c', 2);
        bouclier(x, 0, -52, 12, 0);
        bouclier(x, -34, -18, 8, 0);
        bouclier(x, 34, -18, 8, 0);
        return;
      }
      [[-44, 26, 62], [44, 26, 62], [0, 40, 84]].forEach(function (t) {
        mur(x, t[0] - t[1] / 2, -t[2], t[1], t[2], '#f0f2f4', '#9aa5b1');
        for (var k = 0; k < 4; k++) mur(x, t[0] - t[1] / 2 - 2 + k * (t[1] - 2) / 3, -t[2] - 8, t[1] / 4.6, 9, '#f0f2f4', '#b5bec8');
        rond(x, t[0], -t[2] + 18, 3, 5, '#2c3440', 0);
      });
      mur(x, -32, -36, 64, 36, '#e4e8ec', '#a3aeb9');
      boite(x, -11, -28, 22, 28, 10);
      finir(x, '#5c3b23', 2);
      bouclier(x, 0, -54, 9, 1);
      [[-44, -70], [44, -70]].forEach(function (p) {
        membre(x, [p[0], p[1], p[0], p[1] - 24], '#7f4f22', 2);
        forme(x, [p[0] + 1, p[1] - 24, p[0] + 19, p[1] - 18, p[0] + 1, p[1] - 11], '#c8283c', 1.5);
      });
    });
  };
  /** Navires vus de côté, ligne de flottaison en (0, 0). */
  D.navire = function (camp, marchand) {
    return image('n' + camp + marchand, 260, 240, 130, 206, function (x) {
      var c = DR.CAMPS[camp], i;
      membre(x, [0, -20, 0, -178], '#7f4f22', 6);
      membre(x, [-58, -164, 58, -164], '#7f4f22', 4);
      x.beginPath();
      x.moveTo(-56, -162);
      x.lineTo(56, -162);
      x.quadraticCurveTo(82, -112, 62, -58);
      x.quadraticCurveTo(8, -40, -50, -58);
      x.quadraticCurveTo(-34, -112, -56, -162);
      finir(x, '#fbf1da', 2.4);
      x.save();
      x.clip();
      x.fillStyle = c.vif;
      if (!camp) for (i = 0; i < 4; i++) x.fillRect(-58 + i * 38, -170, 19, 130);
      else {
        x.fillRect(-80, -170, 180, 46);
        x.fillRect(-80, -80, 180, 40);
        forme(x, [10, -124, 26, -103, 10, -82, -6, -103], '#f3c64a', 2);
      }
      x.fillStyle = degrade(x, -50, 0, 80, 0, 'rgba(0,20,50,.24)', 'rgba(255,255,255,.12)');
      x.fillRect(-90, -170, 200, 140);
      x.restore();
      x.beginPath();
      if (!camp) {
        x.moveTo(-96, -58);
        x.quadraticCurveTo(-88, -26, -62, -24);
        x.quadraticCurveTo(0, -14, 62, -24);
        x.quadraticCurveTo(88, -30, 92, -66);
        x.quadraticCurveTo(104, -64, 102, -50);
        x.quadraticCurveTo(96, 6, 48, 12);
        x.lineTo(-46, 12);
        x.quadraticCurveTo(-100, 6, -106, -56);
      } else {
        x.moveTo(-88, -50);
        x.lineTo(-54, -50);
        x.lineTo(-50, -28);
        x.lineTo(50, -28);
        x.lineTo(54, -46);
        x.lineTo(90, -46);
        x.quadraticCurveTo(82, 8, 50, 14);
        x.lineTo(-50, 14);
        x.quadraticCurveTo(-82, 8, -88, -50);
      }
      x.closePath();
      finir(x, degrade(x, 0, -50, 0, 14, '#c98b46', '#6f431d'), 2.6);
      ligne(x, [-72, -10, 74, -10], 'rgba(60,30,5,.5)', 2);
      ligne(x, [-62, 2, 64, 2], 'rgba(60,30,5,.5)', 2);
      if (!camp) {
        x.beginPath();
        x.moveTo(90, -60);
        x.quadraticCurveTo(92, -92, 104, -92);
        x.lineTo(124, -84);
        x.lineTo(108, -78);
        x.quadraticCurveTo(102, -72, 104, -54);
        x.closePath();
        finir(x, '#e4b33c', 2);
        rond(x, 106, -87, 1.8, 1.8, TRAIT, 0);
        x.beginPath();
        x.arc(-96, -66, 9, 0.5, 5.4);
        x.lineWidth = 5;
        x.strokeStyle = TRAIT;
        x.stroke();
        x.lineWidth = 2.6;
        x.strokeStyle = '#e4b33c';
        x.stroke();
      } else {
        membre(x, [88, -42, 118, -58], '#7f4f22', 4);
        membre(x, [0, -178, 0, -192], '#7f4f22', 2.4);
        forme(x, [1, -192, 24, -186, 1, -179], '#f3c64a', 1.5);
      }
      if (marchand) [[-30, 0], [-6, 0], [18, 0], [-18, -15], [6, -15]].forEach(function (p) { coffre(x, p[0] + 6, -28 + p[1], 0.62); });
      for (i = 0; i < 5; i++) if (!marchand || !camp) bouclier(x, -48 + i * 24, -18, 9, camp);
    });
  };
  function coffre(x, cx, cy, k) {
    x.save();
    x.translate(cx, cy);
    x.scale(k, k);
    boite(x, -20, -20, 40, 26, 3);
    finir(x, degrade(x, 0, -20, 0, 6, '#c07a3a', '#7a431a'), 2);
    x.beginPath();
    x.moveTo(-20, -14);
    x.quadraticCurveTo(-18, -32, 0, -32);
    x.quadraticCurveTo(18, -32, 20, -14);
    x.closePath();
    finir(x, degrade(x, 0, -32, 0, -14, '#e0a052', '#a8642a'), 2);
    [-13, 13].forEach(function (v) { ligne(x, [v, -28, v, 5], '#e4b33c', 4); });
    boite(x, -5, -18, 10, 11, 2);
    finir(x, '#ffd75e', 1.6);
    x.restore();
  }
  D.coffre = function () { return image('coffre', 60, 56, 30, 40, function (x) { coffre(x, 0, 0, 1); }); };
  D.recif = function () {
    return image('recif', 190, 130, 95, 96, function (x) {
      forme(x, [-80, 6, -66, -28, -44, -36, -30, -70, -8, -80, 8, -48, 30, -58, 48, -30, 66, -22, 80, 6], degrade(x, -60, -80, 60, 6, '#a9b3bf', '#46505e'), 2.6);
      ligne(x, [-30, -66, -24, -40, -34, -14], 'rgba(20,25,40,.4)', 2.4);
      ligne(x, [28, -52, 24, -28, 34, -10], 'rgba(20,25,40,.4)', 2.4);
      ligne(x, [-86, 6, -60, 1, -36, 8, -8, 2, 20, 8, 48, 2, 84, 7], '#ffffff', 5);
    });
  };
  /** Grimpeur du donjon, sans arc ni bouclier au dos. */
  D.grimpeur = function (camp, pose, f) {
    return image(['g', camp, pose, f].join('-'), 110, 110, 50, 100, function (x) {
      if (pose === 'saut') {
        x.save();
        x.translate(0, -4);
        jambes(x, camp, 0, 'tir');
        x.restore();
      } else jambes(x, camp, f, pose);
      if (!camp) bouclier(x, -12, -30, 11, 0);
      x.translate(0, -20);
      buste(x, camp);
      x.save();
      x.translate(2, -33);
      tete(x, camp, false, pose === 'sonne');
      x.restore();
      membre(x, pose === 'saut' ? [6, -16, 13, -26, 17, -36] : [6, -16, 12, -8, 17, -12], DR.CAMPS[camp].vif, 6);
      rond(x, 17, pose === 'saut' ? -37 : -12, 3.4, 3.4, '#f2bd90', 1.4);
      if (camp) epee(x, -10, 2, 2.6);
      else hache(x, -10, 2, 2.5, 0.8);
    });
  };
})();
