/**
 * 4_Papier - v1.0 - 01/01/2027
 * Les grilles sur du papier : des pages A4, à imprimer ou à garder en PDF. Le PDF est écrit par le jeu, sans réseau.
 * Une page est une liste de dessins, en points (595 x 842) : ['t', x, y, taille, texte, centré, gras, gris] ou ['l', x1, y1, x2, y2, épaisseur, gris].
 */
(function () {
  var J = window.Sudoku, P = J.Papier = {}, L = 595, H = 842;
  J.versions['4_Papier'] = '1.0';
  // Largeur des lettres de Helvetica gras, en millièmes : de quoi centrer un texte
  var LARGES = { ' ': 278, i: 278, l: 278, j: 278, I: 278, t: 333, f: 333, r: 389, '.': 278, ',': 278, '\'': 238, ':': 333, '-': 333, m: 889, w: 778, M: 833, W: 944 };
  function largeur(t, taille) { return String(t).split('').reduce(function (s, c) { return s + (LARGES[c] || (/[A-Z]/.test(c) ? 700 : 560)); }, 0) * taille / 1000; }
  function grille(page, g, x, y, cote, donnes) {
    var c = cote / 9, i, k;
    for (i = 0; i <= 9; i++) if (i % 3) {
      page.push(['l', x + i * c, y, x + i * c, y + cote, Math.max(0.4, cote / 700), 0.45]);
      page.push(['l', x, y + i * c, x + cote, y + i * c, Math.max(0.4, cote / 700), 0.45]);
    }
    for (i = 0; i <= 9; i += 3) {
      var e = Math.max(1, cote / 190);
      page.push(['l', x + i * c, y - e / 2, x + i * c, y + cote + e / 2, e, 0]);
      page.push(['l', x - e / 2, y + i * c, x + cote + e / 2, y + i * c, e, 0]);
    }
    for (k = 0; k < 81; k++) if (g[k]) page.push(['t', x + (k % 9 + 0.5) * c, y + (Math.floor(k / 9) + 0.5) * c + c * 0.235, c * 0.66, String(g[k]), true, !donnes || !!donnes[k], donnes && !donnes[k] ? 0.35 : 0]);
  }
  // Par page : colonnes, lignes, côté d'une grille
  var FORMES = { 1: [1, 1, 500], 2: [1, 2, 325], 4: [2, 2, 242], 6: [2, 3, 205] };
  /**
   * @param {Object[]} l [{ depart, solution, titre }]
   * @param {Object} o { parPage: 1, 2, 4 ou 6, solutions: oui ou non }
   * @return {Array[]} Les pages
   */
  P.pages = function (l, o) {
    var f = FORMES[o.parPage] || FORMES[2], pages = [], page, haut = (H - 84) / f[1];
    l.forEach(function (g, i) {
      var j = i % (f[0] * f[1]), x, y;
      if (!j) {
        pages.push(page = []);
        page.push(['t', f[0] > 1 ? 42 : (L - f[2]) / 2, 46, 20, 'Sudoku', false, true, 0]);
      }
      x = f[0] > 1 ? 42 + (j % f[0]) * (L - 84 - f[2]) : (L - f[2]) / 2;
      y = 62 + Math.floor(j / f[0]) * haut + (haut - f[2] - 22) / 2 + 18;
      page.push(['t', x, y - 8, o.parPage > 2 ? 11.5 : 14, 'N° ' + (i + 1) + '   ' + g.titre, false, true, 0]);
      if (o.parPage < 3) {
        page.push(['t', x + f[2] - largeur('Temps :', 12) - 72, y - 8, 12, 'Temps :', false, false, 0.3]);
        page.push(['l', x + f[2] - 68, y - 7, x + f[2], y - 7, 0.6, 0.5]);
      }
      grille(page, g.depart, x, y, f[2]);
    });
    if (o.solutions) l.forEach(function (g, i) {
      var j = i % 12, x, y;
      if (!j) {
        pages.push(page = []);
        page.push(['t', 42, 46, 20, 'Solutions', false, true, 0]);
      }
      x = 42 + (j % 3) * 175;
      y = 84 + Math.floor(j / 3) * 186;
      page.push(['t', x, y - 6, 11, 'N° ' + (i + 1), false, true, 0]);
      grille(page, g.solution, x, y, 155, g.depart);
    });
    pages.forEach(function (p, i) { if (pages.length > 1) p.push(['t', L - 42 - largeur('Page ' + (i + 1), 10), H - 24, 10, 'Page ' + (i + 1), false, false, 0.4]); });
    return pages;
  };
  function n(x) { return String(Math.round(x * 100) / 100); }
  function teinte(g) { var v = Math.round(g * 255); return 'rgb(' + v + ',' + v + ',' + v + ')'; }
  /** Les pages en dessins vectoriels, pour l'imprimante et pour l'aperçu. */
  P.svg = function (page) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + L + ' ' + H + '" role="img" aria-label="Page de sudoku">' + page.map(function (d) {
      if (d[0] === 'l') return '<line x1="' + n(d[1]) + '" y1="' + n(d[2]) + '" x2="' + n(d[3]) + '" y2="' + n(d[4]) + '" stroke="' + teinte(d[6]) + '" stroke-width="' + n(d[5]) + '"/>';
      return '<text x="' + n(d[1]) + '" y="' + n(d[2]) + '" font-family="Helvetica,Arial,sans-serif" font-size="' + n(d[3]) + '" font-weight="' + (d[6] ? 700 : 400) + '" fill="' + teinte(d[7]) + '"' + (d[5] ? ' text-anchor="middle"' : '') + ' xml:space="preserve">' + d[4] + '</text>';
    }).join('') + '</svg>';
  };
  /** Un vrai fichier PDF. Les lettres accentuées passent en WinAnsi, qui les connaît. */
  P.pdf = function (pages) {
    var morceaux = ['%PDF-1.4\n'], places = [], objets = [], i;
    objets.push('<</Type/Catalog/Pages 2 0 R>>');
    objets.push('<</Type/Pages/Count ' + pages.length + '/Kids[' + pages.map(function (_, k) { return (5 + 2 * k) + ' 0 R'; }).join(' ') + ']>>');
    objets.push('<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>');
    objets.push('<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>');
    pages.forEach(function (p, k) {
      var s = p.map(function (d) {
        if (d[0] === 'l') return n(d[6]) + ' G ' + n(d[5]) + ' w ' + n(d[1]) + ' ' + n(H - d[2]) + ' m ' + n(d[3]) + ' ' + n(H - d[4]) + ' l S';
        var x = d[5] ? d[1] - largeur(d[4], d[3]) * (d[4].length === 1 ? 556 / 560 : 1) / 2 : d[1];
        return 'BT ' + n(d[7]) + ' g /F' + (d[6] ? 2 : 1) + ' ' + n(d[3]) + ' Tf ' + n(x) + ' ' + n(H - d[2]) + ' Td (' + d[4].replace(/([\\()])/g, '\\$1') + ') Tj ET';
      }).join('\n');
      objets.push('<</Type/Page/Parent 2 0 R/MediaBox[0 0 ' + L + ' ' + H + ']/Resources<</Font<</F1 3 0 R/F2 4 0 R>>>>/Contents ' + (6 + 2 * k) + ' 0 R>>');
      objets.push('<</Length ' + s.length + '>>\nstream\n' + s + '\nendstream');
    });
    var taille = morceaux[0].length;
    objets.forEach(function (o, k) {
      var t = (k + 1) + ' 0 obj\n' + o + '\nendobj\n';
      places.push(taille);
      taille += t.length;
      morceaux.push(t);
    });
    morceaux.push('xref\n0 ' + (objets.length + 1) + '\n0000000000 65535 f \n' + places.map(function (x) { return ('000000000' + x).slice(-10) + ' 00000 n \n'; }).join('') + 'trailer\n<</Size ' + (objets.length + 1) + '/Root 1 0 R>>\nstartxref\n' + taille + '\n%%EOF');
    var t = morceaux.join(''), b = new Uint8Array(t.length);
    for (i = 0; i < t.length; i++) b[i] = t.charCodeAt(i) & 255;
    return new Blob([b], { type: 'application/pdf' });
  };
  /** Envoie les pages à l'imprimante de l'appareil. */
  P.imprimer = function (pages) {
    var z = document.getElementById('papier');
    z.innerHTML = pages.map(function (p) { return '<section>' + P.svg(p) + '</section>'; }).join('');
    window.print();
  };
  /** Partage le PDF, ou le range dans les téléchargements. Promesse : « partagé », « rangé » ou « annulé ». */
  P.garder = function (pages, nom) {
    var b = P.pdf(pages), f = null;
    try { f = new File([b], nom, { type: 'application/pdf' }); } catch (e) { f = null; }
    function ranger() {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(b);
      a.download = nom;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
      return 'rangé';
    }
    if (f && navigator.canShare && navigator.canShare({ files: [f] }) && matchMedia('(pointer:coarse)').matches) return navigator.share({ files: [f], title: 'Sudoku' }).then(function () { return 'partagé'; }, function (e) { return e && e.name === 'AbortError' ? 'annulé' : ranger(); });
    return Promise.resolve(ranger());
  };
})();
