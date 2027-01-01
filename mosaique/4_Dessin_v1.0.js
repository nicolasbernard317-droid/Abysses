/**
 * 4_Dessin - v1.0 - 01/01/2027
 * Les carreaux, et les images cachées des tableaux. Tout est dessiné par le jeu, aucune photo.
 */
(function () {
  var J = window.Mosaique, D = J.Dessin = {}, R = J.Regles;
  J.versions['4_Dessin'] = '1.0';
  // Corail, soleil, mer, algue, rose : clair, franc, sombre, encre du signe, signe. Le signe suffit sans la couleur
  var C = D.COULEURS = [
    ['#f08a78', '#e2573f', '#b23a26', '#fff', 'M12 1.8 L14.9 8.6 L22.2 9.3 L16.7 14.1 L18.4 21.3 L12 17.5 L5.6 21.3 L7.3 14.1 L1.8 9.3 L9.1 8.6Z'],
    ['#f9cf63', '#f2b01e', '#c08205', '#5a3b00', 'M11.2 21 L10.8 3 H13.2 L12.8 21Z M9.8 20.5 L4.3 5.6 L7.3 4 L11 20Z M14.2 20.5 L19.7 5.6 L16.7 4 L13 20Z M8.3 20 L1.3 11 L2.6 7.8 L9.3 19.3Z M15.7 20 L22.7 11 L21.4 7.8 L14.7 19.3Z M8 20.5 H16 V22.5 H8Z'],
    ['#6aa2d4', '#2d6fa8', '#1b4f7e', '#fff', 'M2 12 C5 6.5 11 5.5 16 9.5 L21.5 6 V18 L16 14.5 C11 18.5 5 17.5 2 12Z'],
    ['#63bd9f', '#2a9d78', '#1a7356', '#fff', 'M12 2 C18 7 19.5 13 12 22 C4.5 13 6 7 12 2Z'],
    ['#e59cc6', '#cf6ba6', '#a04780', '#fff', 'M15.5 2.5 C9 3 5 7.5 5 12.5 C5 17.5 9 21.5 15.5 21.5 C12 19 10.5 16 10.5 12 C10.5 8 12 5 15.5 2.5Z']
  ], signes = C.map(function (c) { return new Path2D(c[4]); });
  function toile(l, h) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(l));
    c.height = Math.max(1, Math.round(h));
    return c;
  }
  D.toile = toile;
  function arrondi(g, x, y, l, h, r) {
    r = Math.min(r, l / 2, h / 2);
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + l, y, x + l, y + h, r);
    g.arcTo(x + l, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + l, y, r);
    g.closePath();
  }
  D.arrondi = arrondi;
  function signe(g, c, x, y, t, couleur) {
    g.save();
    g.translate(x - t / 2, y - t / 2);
    g.scale(t / 24, t / 24);
    g.fillStyle = couleur;
    g.fill(signes[c]);
    g.restore();
  }
  /** Un carreau dans un carré de côté t. v : case de la grille. */
  function carreau(g, v, t) {
    var c = C[(v & 7) - 1] || C[0], b = t * 0.035, l = t - 2 * b, r = t * 0.17, e = t * 0.075;
    if (v & R.GALET) {
      arrondi(g, b, b, l, l, t * 0.36);
      g.fillStyle = '#6f7f86';
      g.fill();
      arrondi(g, b, b, l, l - e, t * 0.34);
      g.fillStyle = '#a9b6bb';
      g.fill();
      arrondi(g, t * 0.2, t * 0.16, t * 0.36, t * 0.16, t * 0.08);
      g.fillStyle = '#d3dcdf';
      g.fill();
      return;
    }
    arrondi(g, b, b, l, l, r);
    g.fillStyle = c[2];
    g.fill();
    arrondi(g, b, b, l, l - e, r);
    g.fillStyle = c[0];
    g.fill();
    arrondi(g, b, b + e * 0.85, l, l - e * 1.85, r);
    g.fillStyle = c[1];
    g.fill();
    if (v & R.OURSIN) {
      g.strokeStyle = '#2e1a40';
      g.lineWidth = t * 0.06;
      g.lineCap = 'round';
      for (var i = 0; i < 12; i++) {
        g.beginPath();
        g.moveTo(t / 2, t / 2);
        g.lineTo(t / 2 + Math.cos(i / 6 * Math.PI) * t * 0.36, t / 2 + Math.sin(i / 6 * Math.PI) * t * 0.36);
        g.stroke();
      }
      g.beginPath();
      g.arc(t / 2, t / 2, t * 0.23, 0, 6.3);
      g.fillStyle = '#6d4190';
      g.fill();
      g.fillStyle = '#ffd84a';
      g.beginPath();
      [[0.54, 0.33], [0.41, 0.53], [0.49, 0.53], [0.46, 0.69], [0.6, 0.46], [0.51, 0.46]].forEach(function (p, k) { g[k ? 'lineTo' : 'moveTo'](p[0] * t, p[1] * t); });
      g.fill();
    } else if (v & R.ETOILE) {
      g.beginPath();
      g.arc(t / 2, t / 2, t * 0.37, 0, 6.3);
      g.fillStyle = '#fff';
      g.fill();
      signe(g, 0, t / 2, t / 2 - t * 0.01, t * 0.62, '#e59a00');
    } else signe(g, (v & 7) - 1, t / 2, t / 2, t * 0.52, c[3]);
    if (v & R.GLACE) {
      arrondi(g, b, b, l, l, r);
      g.fillStyle = 'rgba(214,240,255,.62)';
      g.fill();
      g.strokeStyle = '#fff';
      g.lineWidth = t * 0.07;
      g.stroke();
      g.beginPath();
      [[0.16, 0.44, 0.44, 0.16], [0.16, 0.62, 0.3, 0.48], [0.62, 0.86, 0.86, 0.62]].forEach(function (p) { g.moveTo(p[0] * t, p[1] * t); g.lineTo(p[2] * t, p[3] * t); });
      g.lineCap = 'round';
      g.stroke();
    }
  }
  var gardes = {};
  /** Le carreau tout prêt, à cette taille en vrais points. */
  D.image = function (v, px) {
    px = Math.max(4, Math.round(px));
    var cle = v + ':' + px, c = gardes[cle];
    if (c) return c;
    if (Object.keys(gardes).length > 400) gardes = {};
    c = gardes[cle] = toile(px, px);
    carreau(c.getContext('2d'), v, px);
    return c;
  };
  /** Une pièce sur une petite toile, pour les panneaux. */
  D.vignette = function (p, t) {
    var f = R.FORMES[p.f], c = toile(f.l * t * 2, f.h * t * 2), g = c.getContext('2d');
    c.style.width = f.l * t + 'px';
    c.style.height = f.h * t + 'px';
    f.cases.forEach(function (q) { g.drawImage(D.image(p.v || p.c, t * 2), q[1] * t * 2, q[0] * t * 2); });
    return c;
  };
  D.forme = function (nom) { return R.FORMES.findIndex(function (f) { return f.nom === nom; }); };
  /** Un morceau de grille écrit en lettres, pour les explications : « .rrb / ... ». */
  D.scene = function (l, t, pleine) {
    var c = toile(l[0].length * t * 2, l.length * t * 2), g = c.getContext('2d'), q = t * 2;
    c.style.width = l[0].length * t + 'px';
    c.style.height = l.length * t + 'px';
    l.forEach(function (x, r) { x.split('').forEach(function (z, k) {
      var v = { r: 1, j: 2, b: 3, v: 4, p: 5, E: 4 | R.ETOILE, F: 1 | R.ETOILE, G: 3 | R.GLACE, O: 5 | R.OURSIN, K: R.GALET }[z];
      arrondi(g, k * q + q * 0.05, r * q + q * 0.05, q * 0.9, q * 0.9, q * 0.15);
      g.fillStyle = '#1e5865';
      g.fill();
      if (!v) return;
      g.drawImage(D.image(v, q), k * q, r * q);
      if (pleine !== undefined && r === pleine) {
        arrondi(g, k * q + q * 0.05, r * q + q * 0.05, q * 0.9, q * 0.9, q * 0.15);
        g.strokeStyle = '#ffe48a';
        g.lineWidth = q * 0.09;
        g.stroke();
      }
    }); });
    return c;
  };

  // Les images : dessinées en 100 sur 100, puis changées en mosaïque. {f} fond, {s} sol, {n} nuage ou étoile
  var TEINTES = [['#bfe3ee', '#8cc48f', '#ffffff'], ['#ffd2a1', '#b98f6a', '#fff0dc'], ['#27406b', '#3c6e63', '#ffe48a'], ['#f8d3e0', '#a9cf8c', '#ffffff']];
  var NUAGES = '<path d="M10 22h20a6 6 0 0 0-3-11 8 8 0 0 0-14 2 5 5 0 0 0-3 9zM72 14h16a5 5 0 0 0-2-9 6 6 0 0 0-11 1 4 4 0 0 0-3 8z" fill="{n}"/>';
  var SOL = '<path d="M0 78q25-10 50-4t50-2v28H0z" fill="{s}"/>', MER = '<path d="M0 66h100v34H0z" fill="#2d6fa8"/><path d="M4 74h18M34 72h14M66 75h20M14 86h22M54 88h26" stroke="#7fb4e8" stroke-width="3"/>';
  D.IMAGES = [
    ['Le phare', NUAGES + MER + '<path d="M0 100V80q30-16 62 20z" fill="#8a6f5a"/><path d="M22 84l4-52h16l4 52z" fill="#fff"/><path d="M24 62l1-13h18l1 13zM22 84l1-11h22l1 11z" fill="#d8432c"/><path d="M26 20h16v12H26z" fill="#ffd84a"/><path d="M23 30h22v5H23zM24 20l10-10 10 10z" fill="#b2331f"/><path d="M44 22l56-12v22l-56-4z" fill="#fff3b0" opacity=".8"/>'],
    ['Le voilier', NUAGES + MER + '<path d="M50 12v58" stroke="#6b4a33" stroke-width="4"/><path d="M53 14l30 46H53z" fill="#fff"/><path d="M47 22v38H20z" fill="#e2573f"/><path d="M14 66h74l-12 16H26z" fill="#8a4431"/><path d="M14 66h74l-3 5H18z" fill="#f2b01e"/>'],
    ['Le chat', '<path d="M0 74h100v26H0z" fill="#a9553c"/><path d="M22 92q-4-36 14-44h28q18 8 14 44z" fill="#e8913c"/><path d="M26 44l2-28 14 11h16l14-11 2 28q-4 20-24 20T26 44z" fill="#f2a24e"/><path d="M40 92q-4-22 10-24 14 2 10 24z" fill="#fff1dc"/><circle cx="39" cy="42" r="5" fill="#1a7356"/><circle cx="61" cy="42" r="5" fill="#1a7356"/><path d="M45 50h10l-5 6z" fill="#b2331f"/><path d="M12 48l16 3M12 57l16-2M88 48l-16 3M88 57l-16-2" stroke="#5a3b1e" stroke-width="2"/><path d="M44 20v9M50 18v11M56 20v9" stroke="#b2631f" stroke-width="3"/><path d="M78 90q18-4 12-26" stroke="#e8913c" stroke-width="8" fill="none"/>'],
    ['Le tournesol', NUAGES + SOL + '<path d="M50 46v54" stroke="#2f7d4f" stroke-width="6"/><path d="M50 76q-22-2-26-18 22 0 26 18zM50 86q22-2 26-18-22 0-26 18z" fill="#3f9d63"/><g fill="#f7b71d">' + [0, 30, 60, 90, 120, 150].map(function (a) { return '<ellipse cx="50" cy="36" rx="8" ry="31" transform="rotate(' + a + ' 50 36)"/>'; }).join('') + '</g><circle cx="50" cy="36" r="15" fill="#6b3d1e"/><circle cx="50" cy="36" r="8" fill="#8f5a2e"/>'],
    ['Le poisson', '<path d="M0 0h100v100H0z" fill="#1f5f86"/><path d="M0 88q25-10 50-3t50-3v18H0z" fill="#e6c98d"/><path d="M12 90q-4-20 4-34M22 92q6-16 0-28M88 90q6-18-2-30" stroke="#2a9d78" stroke-width="5" fill="none"/><path d="M14 46q24-34 56-4l20-18q-6 22 0 44L70 54Q38 82 14 46z" fill="#f28a2e"/><path d="M36 30q8 18 0 36l9 2q8-20 0-42zM56 33q6 14 0 29l8-4q4-12 0-21z" fill="#fff"/><circle cx="26" cy="44" r="5" fill="#fff"/><circle cx="25" cy="44" r="2.600" fill="#123"/><circle cx="12" cy="26" r="4" fill="#7fc4e8"/><circle cx="20" cy="14" r="3" fill="#7fc4e8"/>'],
    ['La tasse', '<path d="M0 68h100v32H0z" fill="#a97f5a"/><path d="M34 34q-8-8 0-15t0-14M50 32q-8-8 0-15t0-14M66 34q-8-8 0-15t0-14" stroke="{n}" stroke-width="5" fill="none"/><ellipse cx="48" cy="83" rx="38" ry="8" fill="#fff"/><path d="M18 42h60q0 38-22 40H40Q18 80 18 42z" fill="#d8432c"/><path d="M76 48q18-2 16 12T70 72" stroke="#d8432c" stroke-width="7" fill="none"/><path d="M18 42h60v7H19z" fill="#5a2f1a"/><circle cx="36" cy="62" r="5" fill="#fff"/><circle cx="52" cy="66" r="5" fill="#fff"/><circle cx="64" cy="58" r="5" fill="#fff"/>'],
    ['Le papillon', NUAGES + SOL + '<path d="M48 48Q24 6 8 24t34 32zM52 48Q76 6 92 24T58 56z" fill="#2d6fa8"/><path d="M46 56Q12 56 20 78t28-14zM54 56q34 0 26 22T52 64z" fill="#cf6ba6"/><circle cx="24" cy="31" r="7" fill="#ffd84a"/><circle cx="76" cy="31" r="7" fill="#ffd84a"/><circle cx="30" cy="70" r="5" fill="#fff"/><circle cx="70" cy="70" r="5" fill="#fff"/><path d="M50 36v40" stroke="#3a2a20" stroke-width="7"/><path d="M49 36q-4-14-12-16M51 36q4-14 12-16" stroke="#3a2a20" stroke-width="3" fill="none"/>'],
    ['La montgolfière', NUAGES + SOL + '<path d="M50 4c28 0 36 26 22 44L58 64H42L28 48C14 30 22 4 50 4z" fill="#e2573f"/><path d="M50 4c12 0 16 26 10 44l-4 16H44l-4-16C34 30 38 4 50 4z" fill="#ffd84a"/><path d="M50 4c4 0 6 26 3 60h-6C44 30 46 4 50 4z" fill="#2a9d78"/><path d="M43 64l2 10M57 64l-2 10" stroke="#5a3b1e" stroke-width="2"/><path d="M42 74h16v13H42z" fill="#8a5a34"/><path d="M42 74h16v4H42z" fill="#c98d4e"/>'],
    ['La maison', NUAGES + SOL + '<path d="M66 16h9v22h-9z" fill="#8a4431"/><path d="M20 46h60v40H20z" fill="#fff6e6"/><path d="M12 48l38-32 38 32z" fill="#3c5f82"/><path d="M42 62h16v24H42z" fill="#d8432c"/><path d="M25 56h12v12H25zM63 56h12v12H63z" fill="#7fc4e8"/><path d="M31 56v12M25 62h12M69 56v12M63 62h12" stroke="#fff" stroke-width="2"/><circle cx="54" cy="75" r="2" fill="#ffd84a"/><path d="M40 100l4-14h12l8 14z" fill="#e6c98d"/>'],
    ['Le hibou', '<circle cx="80" cy="18" r="11" fill="#fff3b0"/><path d="M0 82h100v9H0z" fill="#6b4a33"/><path d="M24 50Q20 20 30 12l10 8h20l10-8q10 8 6 38-2 34-26 34T24 50z" fill="#8f6238"/><path d="M36 56q14-10 28 0 2 24-14 26-16-2-14-26z" fill="#e9cf9f"/><circle cx="39" cy="36" r="11" fill="#fff"/><circle cx="61" cy="36" r="11" fill="#fff"/><circle cx="40" cy="36" r="5" fill="#1b2a33"/><circle cx="60" cy="36" r="5" fill="#1b2a33"/><path d="M45 44h10l-5 9z" fill="#f2b01e"/><path d="M24 48q-6 20 6 30M76 48q6 20-6 30" stroke="#5f3f22" stroke-width="8" fill="none"/><path d="M40 80v6M46 82v5M54 82v5M60 80v6" stroke="#f2b01e" stroke-width="3"/>'],
    ['Le crabe', MER.replace('M0 66h100v34H0z', 'M0 0h100v62H0z').replace(/M4 74.*?h26/, 'M6 14h18M40 24h16M70 12h20M14 40h20M62 44h24') + '<path d="M0 58q25-8 50-2t50-2v46H0z" fill="#f0d79b"/><path d="M28 66L12 78M30 72L18 88M72 66l16 12M70 72l12 16" stroke="#b2331f" stroke-width="5"/><path d="M30 58Q18 52 20 38M70 58q12-6 10-20" stroke="#d8432c" stroke-width="6" fill="none"/><path d="M10 34q0-16 14-16l-6 10 10 2q0 12-9 12t-9-8zM90 34q0-16-14-16l6 10-10 2q0 12 9 12t9-8z" fill="#e2573f"/><ellipse cx="50" cy="66" rx="25" ry="17" fill="#e2573f"/><path d="M42 50v-10M58 50v-10" stroke="#b2331f" stroke-width="4"/><circle cx="42" cy="38" r="6" fill="#fff"/><circle cx="58" cy="38" r="6" fill="#fff"/><circle cx="43" cy="38" r="3" fill="#123"/><circle cx="57" cy="38" r="3" fill="#123"/><path d="M42 72q8 6 16 0" stroke="#7d1f10" stroke-width="3" fill="none"/>'],
    ['La coccinelle', '<path d="M0 100Q10 30 96 6q4 70-58 82z" fill="#3f9d63"/><path d="M4 98Q40 50 94 10" stroke="#2f7d4f" stroke-width="4" fill="none"/><path d="M28 54q0-28 26-28t26 28q0 22-26 22T28 54z" fill="#d8432c"/><path d="M36 34q18-22 36 0-18 8-36 0z" fill="#22262b"/><path d="M54 32v44" stroke="#22262b" stroke-width="4"/><circle cx="42" cy="48" r="5" fill="#22262b"/><circle cx="66" cy="48" r="5" fill="#22262b"/><circle cx="43" cy="63" r="4.500" fill="#22262b"/><circle cx="65" cy="63" r="4.500" fill="#22262b"/><circle cx="47" cy="27" r="3" fill="#fff"/><circle cx="61" cy="27" r="3" fill="#fff"/><path d="M48 20l-6-10M60 20l6-10" stroke="#22262b" stroke-width="3"/>'],
    ['Les cerises', NUAGES + '<path d="M30 62Q34 24 66 12M70 66Q72 34 66 12" stroke="#4d7a32" stroke-width="5" fill="none"/><path d="M66 12Q34 0 22 20q26 14 44-8z" fill="#3f9d63"/><circle cx="30" cy="70" r="20" fill="#c9302a"/><circle cx="70" cy="74" r="20" fill="#d8432c"/><circle cx="23" cy="63" r="5" fill="#ffc9c0"/><circle cx="63" cy="67" r="5" fill="#ffc9c0"/>'],
    ['L\'oiseau', NUAGES + '<path d="M0 84l100-12v8L0 92z" fill="#6b4a33"/><path d="M74 74q10-16 22-14-4 14-20 15zM10 84q-6-14 4-20 8 8 0 20z" fill="#3f9d63"/><path d="M26 40q4-22 26-20 22 4 20 34 0 24-24 24-20-2-20-26z" fill="#2d6fa8"/><path d="M34 48q20-4 24 12 0 18-14 18-16-4-10-30z" fill="#f28a2e"/><path d="M28 34l-16 6 15 5z" fill="#f2b01e"/><circle cx="38" cy="35" r="5" fill="#fff"/><circle cx="37" cy="35" r="2.600" fill="#123"/><path d="M54 44q22 2 34 26-26 2-34-26z" fill="#1b4f7e"/><path d="M44 78v5M52 78v4" stroke="#f2b01e" stroke-width="3"/>'],
    ['Le cactus', '<circle cx="80" cy="20" r="11" fill="#ffd84a"/><path d="M0 74q25-8 50-2t50-4v32H0z" fill="#e0b76c"/><path d="M50 22v48M50 54H30V36M50 46h20V30" stroke="#2a8a5e" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M50 22v46M30 38v14M70 32v12" stroke="#63bd9f" stroke-width="3" stroke-dasharray="3 4"/><circle cx="50" cy="13" r="6" fill="#cf6ba6"/><circle cx="70" cy="21" r="4" fill="#cf6ba6"/><path d="M32 68h36l-5 24H37z" fill="#c4573a"/><path d="M29 65h42v8H29z" fill="#a9422a"/>'],
    ['L\'étoile de mer', '<path d="M0 0h100v28q-26 10-50 2T0 32z" fill="#4a9fc0"/><path d="M0 32q25-10 50-2t50-2v6q-26 10-50 2T0 38z" fill="#fff"/><path d="M0 38q25-10 50-2t50-2v66H0z" fill="#f0d79b"/><path d="M50 30l11 21 24 4-17 17 3 24-21-11-21 11 3-24-17-17 24-4z" fill="#f28a2e" stroke="#f28a2e" stroke-width="6" stroke-linejoin="round"/><g fill="#ffd9a8"><circle cx="50" cy="40" r="2.500"/><circle cx="50" cy="52" r="3"/><circle cx="50" cy="64" r="3.500"/><circle cx="62" cy="60" r="3"/><circle cx="74" cy="58" r="2.500"/><circle cx="38" cy="60" r="3"/><circle cx="26" cy="58" r="2.500"/><circle cx="57" cy="75" r="3"/><circle cx="64" cy="86" r="2.500"/><circle cx="43" cy="75" r="3"/><circle cx="36" cy="86" r="2.500"/></g>'],
    ['Le train', NUAGES + SOL + '<path d="M0 88h100" stroke="#5a4a42" stroke-width="5"/><path d="M12 40h28v36H12z" fill="#d8432c"/><path d="M8 34h36v8H8z" fill="#8a2a1a"/><path d="M18 46h16v13H18z" fill="#bfe3ee"/><path d="M40 52h42v24H40z" fill="#2a9d78"/><path d="M70 34h9v18h-9zM66 30h17v6H66z" fill="#22262b"/><path d="M82 70l12 12H82z" fill="#f2b01e"/><path d="M50 52h5v24h-5z" fill="#f2b01e"/><g fill="#22262b"><circle cx="24" cy="80" r="9"/><circle cx="50" cy="82" r="7"/><circle cx="70" cy="82" r="7"/></g><g fill="#f2b01e"><circle cx="24" cy="80" r="3.500"/><circle cx="50" cy="82" r="2.500"/><circle cx="70" cy="82" r="2.500"/></g><path d="M74 26q-4-12 8-12 4-10 14-6v14q-10 8-22 4z" fill="#fff"/>'],
    ['La théière', '<path d="M0 74h100v26H0z" fill="#cf6ba6"/><path d="M0 74h100v5H0z" fill="#fff"/><path d="M24 46q26-20 52 0 10 34-10 40H34Q14 80 24 46z" fill="#2d6fa8"/><path d="M26 52Q8 50 4 32l8-2q4 12 16 12z" fill="#2d6fa8"/><path d="M76 48q20-4 18 14T72 74" stroke="#2d6fa8" stroke-width="7" fill="none"/><path d="M34 40q16-10 32 0z" fill="#1b4f7e"/><circle cx="50" cy="30" r="5" fill="#f2b01e"/><path d="M50 52l5 9 10 2-7 7 1 10-9-5-9 5 1-10-7-7 10-2z" fill="#fff"/>'],
    ['Le renard', SOL + '<path d="M70 88q28-4 22-36-16 2-22 20z" fill="#e07b2c"/><path d="M92 52q-6 0-10 4 2 8 8 10z" fill="#fff"/><path d="M30 92q-4-30 20-34 26 4 20 34z" fill="#e07b2c"/><path d="M42 92q-4-22 8-24 12 2 8 24z" fill="#fff"/><path d="M50 66L18 40l2-30 16 12h28l16-12 2 30z" fill="#f0913c"/><path d="M50 66L18 40q18-4 26 8h12q8-12 26-8z" fill="#fff"/><path d="M24 18l2 14 8-6zM76 18l-2 14-8-6z" fill="#5a2f1a"/><circle cx="38" cy="39" r="4" fill="#22262b"/><circle cx="62" cy="39" r="4" fill="#22262b"/><circle cx="50" cy="63" r="5" fill="#22262b"/>'],
    ['Les tulipes', NUAGES + SOL + '<path d="M24 50v44M50 40v56M76 50v44" stroke="#2f7d4f" stroke-width="5"/><path d="M24 90Q8 80 10 62q14 8 14 28zM50 92q16-10 14-30-14 10-14 30zM76 92q14-8 14-26-14 8-14 26z" fill="#3f9d63"/><path d="M12 30l7 7 5-11 5 11 7-7v14q0 12-12 12T12 44z" fill="#d8432c"/><path d="M38 18l7 7 5-11 5 11 7-7v14q0 12-12 12T38 32z" fill="#f2b01e"/><path d="M64 30l7 7 5-11 5 11 7-7v14q0 12-12 12T64 44z" fill="#cf6ba6"/>'],
    ['Le champignon', NUAGES + SOL + '<path d="M38 50h24l5 38q-17 8-34 0z" fill="#fff1dc"/><path d="M10 54Q10 12 50 12t40 42q-40 12-80 0z" fill="#d8432c"/><path d="M10 54q40 12 80 0l-4 6q-36 9-72 0z" fill="#e9cf9f"/><circle cx="32" cy="36" r="8" fill="#fff"/><circle cx="58" cy="28" r="7" fill="#fff"/><circle cx="74" cy="44" r="6" fill="#fff"/><circle cx="52" cy="48" r="5" fill="#fff"/><path d="M14 92l4-14 4 14M80 94l4-16 4 16" stroke="#3f9d63" stroke-width="4" fill="none"/>'],
    ['La baleine', NUAGES + '<path d="M46 28V16M46 16q-12-8-16 4M46 16q12-8 16 4" stroke="#7fb4e8" stroke-width="5" fill="none"/><path d="M10 58q0-28 34-28 24 0 34 22 4-4 2-18 8 2 9 8 5-5 10-2-2 16-14 22-8 24-42 24Q10 84 10 58z" fill="#3a6f9c"/><path d="M12 68q20 6 46 2-4 14-20 15-22 0-26-17z" fill="#dbeaf2"/><circle cx="28" cy="54" r="4" fill="#fff"/><circle cx="28" cy="54" r="2.200" fill="#123"/><path d="M0 82q12-8 25 0t25 0 25 0 25 0v18H0z" fill="#1b4f7e"/><path d="M4 92h18M38 94h20M72 92h18" stroke="#6aa2d4" stroke-width="3"/>'],
    ['Le gâteau', '<path d="M0 82h100v18H0z" fill="#63bd9f"/><ellipse cx="50" cy="84" rx="42" ry="7" fill="#fff"/><path d="M16 48h68v34H16z" fill="#c98d4e"/><path d="M16 60h68v7H16z" fill="#fff1dc"/><path d="M14 40h72v12q-6 10-12 0-6 10-12 0-6 10-12 0-6 10-12 0-6 10-12 0-6 10-12 0z" fill="#cf6ba6"/><path d="M28 24h5v16h-5zM48 20h5v20h-5zM68 24h5v16h-5z" fill="#2d6fa8"/><path d="M30 12q7 8 0 12-7-4 0-12zM50 8q7 8 0 12-7-4 0-12zM70 12q7 8 0 12-7-4 0-12z" fill="#f28a2e"/><circle cx="26" cy="74" r="3" fill="#d8432c"/><circle cx="50" cy="75" r="3" fill="#d8432c"/><circle cx="74" cy="74" r="3" fill="#d8432c"/>'],
    ['Le canard', NUAGES + '<path d="M0 68h100v32H0z" fill="#4a9fc0"/><path d="M12 54q16 6 26-2 30-8 48-6-2 32-34 34Q14 80 12 54z" fill="#f7c52e"/><circle cx="32" cy="38" r="18" fill="#f7c52e"/><path d="M18 40L2 44l17 8z" fill="#e8742a"/><circle cx="28" cy="34" r="4" fill="#22262b"/><path d="M46 58q22-6 30 0-8 14-20 13-8-2-10-13z" fill="#dfa011"/><path d="M0 80q12-7 25 0t25 0 25 0 25 0v20H0z" fill="#2d6fa8"/><path d="M8 91h16M40 93h20M76 90h14" stroke="#7fb4e8" stroke-width="3"/>']
  ];
  /** Tableau n : son nom et son dessin. Après les 24 images, elles reviennent dans une autre lumière. */
  D.motif = function (n) {
    var i = (n - 1) % D.IMAGES.length, t = TEINTES[Math.floor((n - 1) / D.IMAGES.length) % 4], m = D.IMAGES[i];
    return { nom: m[0], svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="320" height="320"><rect width="100" height="100" fill="' + t[0] + '"/>' + m[1].replace(/\{f\}/g, t[0]).replace(/\{s\}/g, t[1]).replace(/\{n\}/g, t[2]) + '</svg>' };
  };
  var mosaiques = {};
  /** L'image en petits carreaux, 4 x 4 par case de la grille. Renvoie une promesse de toile carrée. */
  D.mosaique = function (n) {
    var cle = (n - 1) % (D.IMAGES.length * 4);
    if (mosaiques[cle]) return mosaiques[cle];
    return mosaiques[cle] = new Promise(function (ok) {
      var i = new Image(), N = 40, t = 16, c = toile(N * t, N * t), g = c.getContext('2d');
      i.onload = function () {
        var p = toile(N * 4, N * 4), h = p.getContext('2d', { willReadFrequently: true }), d, y = R.hasard({ graine: cle * 97 + 5 });
        h.drawImage(i, 0, 0, N * 4, N * 4);
        try { d = h.getImageData(0, 0, N * 4, N * 4).data; } catch (e) {
          // Appareil qui refuse de relire une image : on la montre telle quelle
          g.drawImage(i, 0, 0, N * t, N * t);
          return ok(c);
        }
        g.fillStyle = '#48727e';
        g.fillRect(0, 0, N * t, N * t);
        for (var r = 0; r < N; r++) for (var k = 0; k < N; k++) {
          // Le point du milieu décide de la couleur : des bords francs
          var o = ((r * 4 + 2) * N * 4 + k * 4 + 2) * 4, z = 1 + (y() - 0.5) * 0.15, q = [d[o], d[o + 1], d[o + 2]].map(function (v) { return Math.min(255, Math.round(v * z)); });
          g.fillStyle = 'rgb(' + q + ')';
          arrondi(g, k * t + 0.8, r * t + 0.8, t - 1.6, t - 1.6, 3);
          g.fill();
          g.fillStyle = 'rgba(255,255,255,.16)';
          g.fillRect(k * t + 2.5, r * t + 1.6, t - 5, 2);
        }
        ok(c);
      };
      i.onerror = function () { ok(c); };
      i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(D.motif(n).svg);
    });
  };
})();
