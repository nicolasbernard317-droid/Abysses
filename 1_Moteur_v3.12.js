/**
 * 1_Moteur - v3.12 - 26/12/2026
 * Moteur physique du flipper : bille, murs, batteurs, bumpers, rampe. Aucun affichage.
 * Unités : 1 unité = 1 mm environ, secondes, y vers le bas.
 */
(function (racine) {
  var F = racine.Flipper = racine.Flipper || {};
  F.versions = F.versions || {};
  F.versions.moteur = '3.12';
  F.PAS = 1 / 1000;
  F.VITESSE_MAX = 4500;
  F.MATIERES = {
    bois: { e: 0.35, mu: 0.1 },
    metal: { e: 0.45, mu: 0.06 },
    caoutchouc: { e: 0.72, mu: 0.2 },
    ressort: { e: 0.95, mu: 0.05, fixe: true },
    cible: { e: 0.55, mu: 0.15 }
  };
  /** Crée une partie à partir d'une table et de réglages. */
  F.creerJeu = function (table, reglages) {
    var jeu = {
      table: table, r: reglages, t: 0, billes: [], evts: [], score: 0,
      baisse: {}, relever: 0, allumes: {}, aimant: false, tourniquet: 0, courant: 0, sens: 1,
      stats: { buts: {}, bumper: 0, sling: 0, vmax: 0 },
      batteurs: table.batteurs.map(function (b) {
        return { def: b, a: b.repos, w: 0, actif: false, qualite: 1 };
      })
    };
    return jeu;
  };
  F.ajouterBille = function (jeu, x, y, vx, vy) {
    var b = { x: x, y: y, vx: vx || 0, vy: vy || 0, w: 0, angle: 0, rayon: jeu.table.rayonBille, rail: null, dans: null, prise: 0, cale: 0, libre: 0 };
    jeu.billes.push(b);
    return b;
  };
  /** Copie la partie pour essayer un coup sans rien changer à la vraie. */
  F.copier = function (jeu) {
    return {
      table: jeu.table, r: jeu.r, t: jeu.t, evts: [], score: 0, fantome: true,
      baisse: Object.assign({}, jeu.baisse), relever: jeu.relever, aimant: jeu.aimant, triton: jeu.triton, geyser: jeu.geyser, maelstrom: jeu.maelstrom, courant: jeu.courant, sens: jeu.sens, allumes: Object.assign({}, jeu.allumes),
      stats: { buts: {}, bumper: 0, sling: 0, vmax: 0 },
      batteurs: jeu.batteurs.map(function (b) { return { def: b.def, a: b.a, w: b.w, actif: b.actif, qualite: b.qualite }; }),
      billes: jeu.billes.map(function (b) {
        var c = Object.assign({}, b);
        if (b.rail) c.rail = Object.assign({}, b.rail);
        if (b.triton) c.triton = Object.assign({}, b.triton);
        return c;
      })
    };
  };
  /** Presse ou relâche un bouton : 0 = gauche, 1 = droite. Un bouton peut commander plusieurs batteurs. */
  F.appuyer = function (jeu, bouton, actif) {
    jeu.batteurs.forEach(function (b) { if (b.def.bouton === bouton) b.actif = actif; });
  };
  F.dansLanceur = function (jeu, b) {
    var l = jeu.table.lanceur;
    return !b.rail && b.x > l.xMin && b.y > l.yMin && Math.abs(b.vy) < 40;
  };
  F.lancer = function (jeu, force) {
    jeu.billes.forEach(function (b) {
      if (F.dansLanceur(jeu, b)) {
        b.vy = -jeu.r.lancement * force;
        evenement(jeu, 'lancement', b, 1);
      }
    });
  };
  F.secouer = function (jeu, dx) {
    jeu.billes.forEach(function (b) {
      if (!b.rail && !F.dansLanceur(jeu, b)) {
        b.vx += dx;
        b.vy -= 90;
      }
    });
  };
  function evenement(jeu, type, b, force, objet) {
    jeu.evts.push({ type: type, x: b.x, y: b.y, force: force, objet: objet });
  }
  /** Compte un but réussi et l'annonce. */
  function marquer(jeu, but, points, type, b, objet) {
    jeu.score += points;
    jeu.stats.buts[but] = (jeu.stats.buts[but] || 0) + 1;
    jeu.evts.push({ type: type, x: b.x, y: b.y, force: 1, objet: objet, but: but, points: points });
  }
  /**
   * Choc entre la bille et une surface.
   * @return {number} vitesse d'approche
   */
  function choc(b, nx, ny, enfoncement, sx, sy, e, mu, seuil) {
    b.x += nx * enfoncement;
    b.y += ny * enfoncement;
    var rx = b.vx - sx, ry = b.vy - sy, vn = rx * nx + ry * ny;
    if (vn >= 0) return 0;
    // Le rebond du caoutchouc diminue quand le choc est violent, et disparaît à très faible vitesse
    var rebond = e * Math.max(0, Math.min(1, (-vn - (seuil || 80)) / 260)) / (1 - vn * 0.00025);
    var jn = -(1 + rebond) * vn;
    var tx = -ny, ty = nx;
    var glisse = rx * tx + ry * ty - b.w * b.rayon;
    var jt = Math.max(-mu * jn, Math.min(mu * jn, -glisse / 3.5));
    b.vx += nx * jn + tx * jt;
    b.vy += ny * jn + ty * jt;
    b.w -= 2.5 * jt / b.rayon;
    return -vn;
  }
  function propulser(b, nx, ny, vitesse) {
    var manque = vitesse - (b.vx * nx + b.vy * ny);
    if (manque > 0) {
      b.vx += nx * manque;
      b.vy += ny * manque;
    }
  }
  function mur(jeu, b, m) {
    if (m.id && jeu.baisse[m.id]) return;
    var marge = b.rayon + m.ep;
    if (b.x < m.x0 - marge || b.x > m.x1 + marge || b.y < m.y0 - marge || b.y > m.y1 + marge) return;
    var t = Math.max(0, Math.min(1, ((b.x - m.ax) * m.dx + (b.y - m.ay) * m.dy) / m.l2));
    var ex = b.x - m.ax - m.dx * t, ey = b.y - m.ay - m.dy * t;
    var d2 = ex * ex + ey * ey;
    if (d2 >= marge * marge || d2 === 0) return;
    if (m.sens && (ex * m.nx + ey * m.ny <= 0 || b.vx * m.nx + b.vy * m.ny >= 0)) return;
    var d = Math.sqrt(d2), nx = ex / d, ny = ey / d;
    var mat = F.MATIERES[m.mat];
    var v = choc(b, nx, ny, marge - d, 0, 0, mat.fixe ? mat.e : Math.min(0.95, mat.e * jeu.r.rebond), mat.mu);
    if (m.frein) {
      // Portillon feutré : la bille y perd son élan et tombe devant le batteur du haut
      var vit = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
      if (vit > m.frein) {
        b.vx *= m.frein / vit;
        b.vy *= m.frein / vit;
      }
    }
    if (m.type === 'sling' && v > 60 && t > 0.08 && t < 0.92 && nx * m.nx + ny * m.ny > 0.9) {
      // Les triangles s'essoufflent quand ils se renvoient la bille : l'échange s'éteint toujours
      b.renvois = jeu.t - (b.renvoiT || -9) < 0.9 ? (b.renvois || 0) + 1 : 0;
      b.renvoiT = jeu.t;
      propulser(b, nx, ny, jeu.r.sling * Math.max(0.25, 1 - (jeu.table.usure || 0) * b.renvois));
      jeu.score += 10;
      jeu.stats.sling++;
      if (!jeu.fantome) m.flash = jeu.t;
      evenement(jeu, 'sling', b, 1, m);
    } else if (m.type === 'tombante' && v > 80) {
      jeu.baisse[m.id] = true;
      marquer(jeu, 'cibles', 500, 'cible', b, m);
      if (jeu.table.tombantes.every(function (id) { return jeu.baisse[id]; })) {
        marquer(jeu, 'banc', 5000, 'banc', b, m);
        jeu.relever = jeu.t + 1.5;
      }
    } else if (m.type === 'cible' && v > 80) {
      if (jeu.t - (m.flash || -9) > 0.15) marquer(jeu, m.but, m.points, 'cible', b, m);
      if (!jeu.fantome) m.flash = jeu.t;
    } else if (v > 120) {
      evenement(jeu, 'mur', b, Math.min(1, v / 2000));
    }
  }
  function bumper(jeu, b, o) {
    var ex = b.x - o.x, ey = b.y - o.y, marge = b.rayon + o.r, d2 = ex * ex + ey * ey;
    if (d2 >= marge * marge || d2 === 0) return;
    var d = Math.sqrt(d2), nx = ex / d, ny = ey / d;
    choc(b, nx, ny, marge - d, 0, 0, 0.5, 0.1);
    propulser(b, nx, ny, jeu.r.bumper);
    jeu.score += 100;
    jeu.stats.bumper++;
    if (!jeu.fantome) o.flash = jeu.t;
    evenement(jeu, 'bumper', b, 1, o);
  }
  /** Position de la bille le long du batteur : t (0 = axe, 1 = pointe) et distance à la surface. */
  F.reperer = function (bat, b) {
    var d = bat.def, c = Math.cos(bat.a), s = Math.sin(bat.a);
    var t = Math.max(0, Math.min(1, ((b.x - d.x) * c + (b.y - d.y) * s) / d.long));
    var px = d.x + c * d.long * t, py = d.y + s * d.long * t;
    var ex = b.x - px, ey = b.y - py, dist = Math.sqrt(ex * ex + ey * ey) || 1e-6;
    return { t: t, px: px, py: py, nx: ex / dist, ny: ey / dist, dist: dist, ecart: dist - b.rayon - (d.r0 + (d.r1 - d.r0) * t) };
  };
  /**
   * Qualité de la frappe selon l'endroit touché : 1 au bon endroit (environ 70 % du batteur), moins vers l'axe ou la pointe.
   */
  F.qualite = function (t, exigence) {
    var k = t < 0.7 ? (0.7 - t) / 0.55 : (t - 0.7) / 0.3;
    return 1 - exigence * Math.min(1, Math.pow(k, 1.6));
  };
  function batteur(jeu, b, bat) {
    var d = bat.def;
    if (Math.abs(b.x - d.x) > d.long + 40 || Math.abs(b.y - d.y) > d.long + 40) return;
    var p = F.reperer(bat, b);
    if (p.ecart >= 0) return;
    var monte = bat.actif && bat.w !== 0;
    if (monte && bat.qualite === 1) {
      // Mal touchée, la bille freine le batteur au lieu d'être propulsée
      bat.qualite = F.qualite(p.t, jeu.r.exigence * (d.indulgence || 1));
      bat.w *= bat.qualite;
    }
    var ep = d.r0 + (d.r1 - d.r0) * p.t;
    var cx = p.px + p.nx * ep - d.x, cy = p.py + p.ny * ep - d.y;
    var avant = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
    var v = choc(b, p.nx, p.ny, -p.ecart, -bat.w * cy, bat.w * cx, (monte ? 0.3 * bat.qualite : 0.62) * jeu.r.rebond, 0.2, 170);
    if (bat.actif && bat.w === 0 && v > 60) {
      // Batteur tenu levé : la bille qui arrive par le couloir roule dans le creux et garde son élan vers la pointe
      var ux = Math.cos(bat.a), uy = Math.sin(bat.a), le = b.vx * ux + b.vy * uy;
      if (le > 0.25 * avant && le < jeu.r.elanGarde * avant) {
        b.vx = ux * jeu.r.elanGarde * avant;
        b.vy = uy * jeu.r.elanGarde * avant;
      }
    }
    if (v > 150) evenement(jeu, 'frappe', b, Math.min(1, v / 1800));
  }
  function bougerBatteur(jeu, bat, dt) {
    var d = bat.def, sens = d.haut > d.repos ? 1 : -1, avant = bat.a;
    if (!bat.actif) bat.qualite = 1;
    var vMax = bat.actif ? jeu.r.puissance * (d.force || 1) * bat.qualite : 16;
    var cible = bat.actif ? d.haut : d.repos, dir = bat.actif ? sens : -sens;
    if ((cible - bat.a) * dir <= 1e-9) {
      bat.a = cible;
      bat.w = 0;
      return;
    }
    // La bobine accélère progressivement : la bille reste plaquée au batteur, ce qui étale les angles de tir
    bat.w += dir * vMax / (jeu.r.elan / 1000) * dt;
    if (Math.abs(bat.w) > vMax || bat.w * dir < 0) bat.w = dir * Math.min(vMax, Math.max(Math.abs(bat.w), vMax * 0.08));
    bat.a += bat.w * dt;
    if ((cible - bat.a) * dir <= 0) bat.a = cible;
    bat.w = (bat.a - avant) / dt;
  }
  function pointRail(r, s) {
    var i = 0;
    while (i < r.cumul.length - 2 && s > r.cumul[i + 1]) i++;
    var a = r.pts[i], z = r.pts[i + 1], l = r.cumul[i + 1] - r.cumul[i], k = (s - r.cumul[i]) / l;
    return { x: a[0] + (z[0] - a[0]) * k, y: a[1] + (z[1] - a[1]) * k, dx: (z[0] - a[0]) / l, dy: (z[1] - a[1]) / l };
  }
  function suivreRail(jeu, b, dt) {
    var r = b.rail.def;
    b.rail.v += jeu.r.gravite * (b.rail.s < r.montee ? -1.5 : 0.4) * dt;
    if (b.rail.s > r.montee) {
      if (!b.rail.passe) {
        b.rail.passe = true;
        if (!jeu.fantome) r.flash = jeu.t;
        marquer(jeu, r.nom, r.points || 2000, 'rampe', b, r);
      }
      b.rail.v = Math.max(120, Math.min(900, b.rail.v));
    }
    b.rail.s += b.rail.v * dt;
    var fin = b.rail.s >= r.longueur, p = pointRail(r, Math.max(0, Math.min(r.longueur, b.rail.s)));
    b.x = p.x;
    b.y = p.y;
    var v = b.rail.v;
    if (fin) v = Math.min(v, 380);
    b.vx = p.dx * v;
    b.vy = p.dy * v;
    if (fin || b.rail.s <= 0) b.rail = null;
  }
  function entreeRail(jeu, b, r, xAvant, yAvant) {
    var p = pointRail(r, 0), avant = (xAvant - r.pts[0][0]) * p.dx + (yAvant - r.pts[0][1]) * p.dy;
    var ex = b.x - r.pts[0][0], ey = b.y - r.pts[0][1], apres = ex * p.dx + ey * p.dy;
    if (avant > 0 || apres <= 0 || Math.abs(ex * p.dy - ey * p.dx) > r.demi) return;
    var v = b.vx * p.dx + b.vy * p.dy;
    if (v > 0) b.rail = { def: r, s: 0.01, v: Math.max(v, r.aspire || 0), passe: false };
  }
  /** Zones de passage : couloirs du haut et orbites. */
  function capteurs(jeu, b) {
    var i, l = jeu.table.capteurs, dedans = null;
    for (i = 0; i < l.length; i++) {
      var c = l[i], ex = b.x - c.x, ey = b.y - c.y;
      if (ex * ex + ey * ey < c.r * c.r) dedans = c;
    }
    if (dedans && b.dans !== dedans.nom) {
      if (dedans.type === 'tourniquet') {
        // Le tourniquet tourne d'autant plus longtemps que la bille passe vite
        var tours = Math.min(20, Math.round(Math.abs(b.vy) / 110));
        jeu.tourniquet = tours;
        marquer(jeu, 'tourniquet', 100 * tours, 'tourniquet', b, dedans);
      } else if (dedans.type === 'orbite') {
        if (b.vy < -200) marquer(jeu, dedans.nom, 1000, 'orbite', b, dedans);
      } else if (dedans.type === 'retour') {
        if (b.vy > 0) marquer(jeu, 'retour', 100, 'couloir', b, dedans);
      } else if (!jeu.allumes[dedans.nom]) {
        jeu.allumes[dedans.nom] = true;
        marquer(jeu, 'couloir', 250, 'couloir', b, dedans);
        if (l.every(function (c) { return c.type !== 'couloir' || jeu.allumes[c.nom]; })) {
          marquer(jeu, 'couloirs', 3000, 'banc', b, dedans);
          jeu.allumes = {};
        }
      }
    }
    b.dans = dedans && dedans.nom;
  }
  function chocBilles(jeu) {
    var n = jeu.billes.length;
    for (var i = 0; i < n; i++) {
      for (var j = i + 1; j < n; j++) {
        var a = jeu.billes[i], b = jeu.billes[j];
        if (a.rail || b.rail || a.prise || b.prise || a.cale || b.cale || a.triton || b.triton) continue;
        var ex = b.x - a.x, ey = b.y - a.y, d2 = ex * ex + ey * ey, r = a.rayon + b.rayon;
        if (d2 >= r * r || d2 === 0) continue;
        var d = Math.sqrt(d2), nx = ex / d, ny = ey / d, vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny, k = (r - d) / 2;
        a.x -= nx * k;
        a.y -= ny * k;
        b.x += nx * k;
        b.y += ny * k;
        if (vn >= 0) continue;
        var imp = -vn * (vn < -40 ? 0.96 : 0.5);
        a.vx -= nx * imp;
        a.vy -= ny * imp;
        b.vx += nx * imp;
        b.vy += ny * imp;
        if (vn < -80) evenement(jeu, 'bille', a, Math.min(1, -vn / 1500));
      }
    }
  }
  /** Aimant : saisit la bille, la garde 1,1 s, puis la relance vers le haut, une fois à gauche, une fois à droite. */
  function aimanter(jeu, b, dt) {
    var a = jeu.table.aimant;
    if (b.prise) {
      b.x += (a.x - b.x) * Math.min(1, 12 * dt);
      b.y += (a.y - b.y) * Math.min(1, 12 * dt);
      b.vx = b.vy = b.w = 0;
      if (jeu.t >= b.prise) {
        b.prise = 0;
        b.libre = jeu.t + 2.5;
        // Vitesse proportionnée à la pente : la bille revient vers un batteur dans les trois niveaux
        var ke = Math.sqrt(jeu.r.gravite / 1150);
        b.vx = 420 * ke * jeu.sens;
        b.vy = -260 * ke;
        jeu.sens = -jeu.sens;
        evenement(jeu, 'relance', b, 1);
      }
      return true;
    }
    if (!jeu.aimant || jeu.t < b.libre || Math.hypot(b.x - a.x, b.y - a.y) > a.r) return false;
    if (jeu.billes.some(function (x) { return x.prise; })) return false;
    b.prise = jeu.t + (a.duree || 1.1);
    evenement(jeu, 'saisie', b, 1);
    return true;
  }
  /** Angle de visée du triton, en radians au-dessus de l'horizontale. */
  F.viseeTriton = function (jeu, b) {
    var a = jeu.table.triton;
    return a.centre + a.amplitude * Math.cos(6.2831853 * (jeu.t - b.triton.t) / b.triton.periode);
  };
  /** Triton : retient la bille devant la porte d'Ys, balaie la visée, et tire quand le joueur appuie à droite. */
  function retenir(jeu, b, dt) {
    var a = jeu.table.triton, presse = jeu.batteurs[1].actif;
    if (!b.triton) {
      if (!jeu.triton || jeu.t < b.libre || b.vy < 0 || Math.hypot(b.x - a.x, b.y - a.y) > a.r) return false;
      if (jeu.billes.some(function (x) { return x.triton; })) return false;
      // La période est retenue ici : la mission peut finir pendant que le triton tient la bille
      b.triton = { t: jeu.t, pret: false, periode: jeu.triton };
      jeu.evts.push({ type: 'triton', x: a.x, y: a.y, force: 1 });
    }
    b.x += (a.x - b.x) * Math.min(1, 16 * dt);
    b.y += (a.y - b.y) * Math.min(1, 16 * dt);
    b.vx = b.vy = b.w = 0;
    var duree = jeu.t - b.triton.t;
    if (duree > 0.25 && !presse) b.triton.pret = true;
    if (!(b.triton.pret && presse) && duree < a.duree) return true;
    var angle = F.viseeTriton(jeu, b);
    b.triton = null;
    b.libre = jeu.t + 1;
    b.x = a.x;
    b.y = a.y;
    b.vx = -a.vitesse * Math.cos(angle);
    b.vy = -a.vitesse * Math.sin(angle);
    evenement(jeu, 'tirTriton', b, 1);
    return true;
  }
  /**
   * Remous : une bille qui reste plus de 6 s dans une petite zone sans toucher un batteur est repoussée, de plus en plus fort.
   * Rien ne se passe si le joueur la tient, ou si elle attend dans le lanceur.
   */
  function surveiller(jeu, b) {
    var z = b.zone;
    if (!z || b.rail || b.prise || b.cale || b.triton || b.x > 444 && b.y > 250 || jeu.batteurs.some(function (q) { return Math.abs(b.x - q.def.x) < 110 && Math.abs(b.y - q.def.y) < 90 && F.reperer(q, b).ecart < 5; })) {
      b.zone = { x0: b.x, x1: b.x, y0: b.y, y1: b.y, t: jeu.t, n: 0 };
      return;
    }
    z.x0 = Math.min(z.x0, b.x);
    z.x1 = Math.max(z.x1, b.x);
    z.y0 = Math.min(z.y0, b.y);
    z.y1 = Math.max(z.y1, b.y);
    if (z.x1 - z.x0 > 200 || z.y1 - z.y0 > 130) {
      b.zone = null;
      return;
    }
    if (jeu.t - z.t < 6) return;
    var n = z.n + 1, sens = (z.x0 + z.x1) / 2 < 232 ? 1 : -1;
    if (n % 2 === 0) sens = -sens;
    b.vx = sens * (120 + 90 * n);
    b.vy = -(350 + 200 * n);
    b.zone = { x0: b.x, x1: b.x, y0: b.y, y1: b.y, t: jeu.t - 3, n: n };
    jeu.stats.remous = (jeu.stats.remous || 0) + 1;
    evenement(jeu, 'remous', b, 1);
  }
  /** Geyser : quand il est chargé, il renvoie en jeu une bille tombée dans un couloir de sortie. */
  function jaillir(jeu, b) {
    if (!jeu.geyser || b.vy < 0 || b.y < 740 || b.y > 850 || b.x > 54 && b.x < 410 || b.x > 444) return;
    jeu.geyser = false;
    b.vx = 0;
    b.vy = -Math.sqrt(2 * jeu.r.gravite * 200);
    b.w = 0;
    evenement(jeu, 'geyser', b, 1);
  }
  /** Aimant de freinage : ralentit une bille lente qui descend devant le batteur du haut, tant que le bouton n'est pas pressé. */
  function freiner(jeu, b, dt) {
    var f = jeu.table.frein, x = b.x - f.x, y = b.y - f.y;
    if (x * x + y * y > f.r * f.r || b.vy < -40 || b.vx * b.vx + b.vy * b.vy > 250000 || jeu.batteurs[2].actif) return;
    b.vy -= jeu.r.gravite * f.portee * dt;
    b.vx *= 1 - f.force * dt;
    b.vy *= 1 - f.force * dt;
  }
  /** Maelström : disque tournant qui entraîne la bille posée dessus. */
  function tourbillonner(jeu, b, dt) {
    var m = jeu.table.maelstrom, x = b.x - m.x, y = b.y - m.y, d = Math.sqrt(x * x + y * y);
    if (d > m.r || d < 1) return;
    b.vx += -y / d * m.force * jeu.maelstrom * dt;
    b.vy += x / d * m.force * jeu.maelstrom * dt;
  }
  /** Courant marin : à l'entrée d'une orbite, une bille qui monte est poussée vers le milieu du passage. */
  function porter(jeu, b, dt) {
    if (b.vy > -500 || b.y > 600 || b.y < 430) return;
    jeu.table.courants.forEach(function (c) {
      // Seulement si la bille va déjà vers le côté : un tir de rampe n'est pas dévié
      var x = b.x + b.vx / b.vy * (440 - b.y);
      if (x < c.x0 || x > c.x1) return;
      var t = (440 - b.y) / b.vy;
      if (t > 0.004) b.vx += ((c.x - b.x) / t - b.vx) * Math.min(1, 14 * jeu.courant * dt);
    });
  }
  /** Épave : trou qui avale la bille, donne un trésor, puis la recrache. */
  function avaler(jeu, b, dt) {
    var e = jeu.table.epave;
    if (b.cale) {
      b.x += (e.x - b.x) * Math.min(1, 14 * dt);
      b.y += (e.y - b.y) * Math.min(1, 14 * dt);
      b.vx = b.vy = b.w = 0;
      if (jeu.t < b.cale) return true;
      b.cale = 0;
      b.libre = jeu.t + 1;
      var k = Math.sqrt(jeu.r.gravite / 1150);
      b.vx = e.vx * k;
      b.vy = e.vy * k;
      evenement(jeu, 'relance', b, 1);
      return true;
    }
    if (jeu.t < b.libre || Math.hypot(b.x - e.x, b.y - e.y) > e.r || b.vx * b.vx + b.vy * b.vy > 1000000) return false;
    if (jeu.billes.some(function (x) { return x.cale; })) return false;
    b.cale = jeu.t + e.duree;
    marquer(jeu, 'epave', 1500, 'epave', b, e);
    return true;
  }
  /** Relève les cibles tombées, sauf si une bille occupe la place. */
  function releverCibles(jeu) {
    if (!jeu.relever || jeu.t < jeu.relever) return;
    var gene = jeu.billes.some(function (b) {
      return jeu.table.murs.some(function (m) { return m.id && b.x > m.x0 - 20 && b.x < m.x1 + 20 && b.y > m.y0 - 20 && b.y < m.y1 + 20; });
    });
    if (gene) return;
    jeu.baisse = {};
    jeu.relever = 0;
    jeu.evts.push({ type: 'releve', x: 0, y: 0, force: 1 });
  }
  /** Avance la simulation d'un pas de durée dt. */
  F.pas = function (jeu, dt) {
    var i, j, b, tb = jeu.table;
    dt = dt || F.PAS;
    jeu.t += dt;
    for (i = 0; i < jeu.batteurs.length; i++) bougerBatteur(jeu, jeu.batteurs[i], dt);
    if (jeu.relever) releverCibles(jeu);
    if (jeu.billes.length > 1) chocBilles(jeu);
    for (i = jeu.billes.length - 1; i >= 0; i--) {
      b = jeu.billes[i];
      if (b.rail) {
        suivreRail(jeu, b, dt);
        continue;
      }
      if (tb.aimant && aimanter(jeu, b, dt)) continue;
      if (tb.epave && avaler(jeu, b, dt)) continue;
      if (tb.triton && retenir(jeu, b, dt)) continue;
      if (jeu.garde) surveiller(jeu, b);
      if (jeu.geyser) jaillir(jeu, b);
      if (jeu.maelstrom && tb.maelstrom) tourbillonner(jeu, b, dt);
      var xAvant = b.x, yAvant = b.y;
      if (tb.frein) freiner(jeu, b, dt);
      if (jeu.courant && tb.courants) porter(jeu, b, dt);
      b.vy += jeu.r.gravite * dt;
      b.vx *= 1 - 0.12 * dt;
      b.vy *= 1 - 0.12 * dt;
      b.w *= 1 - 0.8 * dt;
      var v = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
      if (v > F.VITESSE_MAX) {
        b.vx *= F.VITESSE_MAX / v;
        b.vy *= F.VITESSE_MAX / v;
        v = F.VITESSE_MAX;
      }
      if (v > jeu.stats.vmax) jeu.stats.vmax = v;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.angle += b.w * dt;
      for (j = 0; j < tb.bumpers.length; j++) bumper(jeu, b, tb.bumpers[j]);
      for (j = 0; j < jeu.batteurs.length; j++) batteur(jeu, b, jeu.batteurs[j]);
      var proches = tb.bandes[Math.max(0, Math.min(tb.bandes.length - 1, Math.floor(b.y / 50)))];
      for (j = 0; j < proches.length; j++) mur(jeu, b, proches[j]);
      for (j = 0; j < tb.rails.length; j++) entreeRail(jeu, b, tb.rails[j], xAvant, yAvant);
      if (tb.capteurs.length) capteurs(jeu, b);
      if (b.y > tb.hauteur + b.rayon) {
        jeu.billes.splice(i, 1);
        var cote = b.x < 64 ? 'gauche' : b.x > 400 ? 'droite' : 'centre';
        jeu.evts.push({ type: 'perdue', x: b.x, y: b.y, force: 1, cote: cote });
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
