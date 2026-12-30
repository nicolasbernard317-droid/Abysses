/**
 * 5_Dessin - v1.17 - 29/12/2026
 * Cartes et personnages, dessinés par le jeu en images vectorielles : nets sur un téléphone comme sur une télé.
 */
(function () {
  var B = window.Belote, R = B.Regles, D = B.Dessin = {};
  B.versions['5_Dessin'] = '1.17';
  var ROUGE = '#c8102e', NOIR = '#14213d';
  D.FORMES = [
    'M50 6C40 26 10 40 10 64c0 15 12 23 23 23 6 0 11-2 14-6-1 8-4 13-9 17h24c-5-4-8-9-9-17 3 4 8 6 14 6 11 0 23-8 23-23C90 40 60 26 50 6z',
    'M50 94C22 70 6 54 6 33 6 18 17 8 29 8c9 0 17 5 21 14C54 13 62 8 71 8c12 0 23 10 23 25 0 21-16 37-44 61z',
    'M50 4 88 50 50 96 12 50z',
    'M50 6c-12 0-21 9-21 20 0 6 2 11 6 15-3-1-6-2-9-2-12 0-20 9-20 20s9 20 20 20c9 0 16-4 20-10-1 12-4 20-10 25h28c-6-5-9-13-10-25 4 6 11 10 20 10 11 0 20-9 20-20s-8-20-20-20c-3 0-6 1-9 2 4-4 6-9 6-15C71 15 62 6 50 6z'
  ];
  D.couleur = function (s) { return s === 1 || s === 2 ? ROUGE : NOIR; };
  D.symbole = function (s, x, y, t, tourne, teinte) {
    return '<path transform="translate(' + (x - t / 2) + ' ' + (y - t / 2) + ') scale(' + t / 100 + ')' + (tourne ? ' rotate(180 50 50)' : '') + '" fill="' + (teinte || D.couleur(s)) + '" d="' + D.FORMES[s] + '"/>';
  };
  /** Petit symbole à poser dans du texte. */
  D.icone = function (s, clair) { return '<svg class="sym" viewBox="0 0 100 100" aria-label="' + R.COULEURS[s] + '"><path fill="' + (s === 1 || s === 2 ? clair ? '#ff5a6e' : ROUGE : clair ? '#fff' : NOIR) + '" d="' + D.FORMES[s] + '"/></svg>'; };

  // Figures : un buste, puis le même tête en bas
  var HABITS = [['#1d4e89', '#f2b134', '#7cc4fa'], ['#c8102e', '#f2b134', '#ffd9c2'], ['#d9480f', '#1d4e89', '#ffe08a'], ['#1b7a4b', '#f2b134', '#c9f0d8']];
  function figure(s, r) {
    var h = HABITS[s], peau = '#ffdcbf', trait = '#2b1d14', cheveux = [['#3b2414', '#e8a33d', '#7a3b12', '#2b1d14'], ['#5a2e12', '#f0c24b', '#a8431a', '#2b1d14'], ['#8d8d93', '#6b4a2b', '#c9c9cf', '#3a2a20']][r - 4][s], o = '', st = ' stroke="' + trait + '" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"';
    // Habit : manteau, plastron, col, galons
    o += '<path d="M14 150V121c2-15 18-24 34-27h54c16 3 32 12 34 27v29z" fill="' + h[0] + '"' + st + '/>';
    o += '<path d="M58 94h34l6 56H52z" fill="' + h[1] + '"' + st + '/><path d="M58 94h34l-17 26z" fill="' + h[2] + '"' + st + '/>';
    for (var i = 0; i < 3; i++) o += '<circle cx="75" cy="' + (126 + i * 10) + '" r="2.8" fill="' + trait + '"/>';
    o += '<path d="M26 124c8 6 10 16 10 26M124 124c-8 6-10 16-10 26" fill="none"' + st + ' opacity=".55"/>';
    if (r === 5) {
      // Dame : longs cheveux, diadème, fleur
      o += '<path d="M46 60c-6 18-8 34-2 46 8 2 14-2 16-8h30c2 6 8 10 16 8 6-12 4-28-2-46-4-20-54-20-58 0z" fill="' + cheveux + '"' + st + '/>';
      o += '<path d="M66 88h18v10c-4 5-14 5-18 0z" fill="' + peau + '"' + st + '/><ellipse cx="75" cy="68" rx="20" ry="23" fill="' + peau + '"' + st + '/>';
      o += '<path d="M54 64c2-16 12-20 21-20s19 4 21 20c-8-4-12-9-14-13-6 7-16 11-28 13z" fill="' + cheveux + '"' + st + '/>';
      o += '<path d="M52 44l4-16 9 9 10-14 10 14 9-9 4 16c-14-5-32-5-46 0z" fill="#f2b134"' + st + '/><circle cx="75" cy="36" r="3" fill="' + ROUGE + '"/>';
      o += '<path d="M66 81c5 5 13 5 18 0-4-2-7-3-9-1-2-2-5-1-9 1z" fill="' + ROUGE + '"/><circle cx="62" cy="76" r="4" fill="#ff9d8a" opacity=".6"/><circle cx="88" cy="76" r="4" fill="#ff9d8a" opacity=".6"/>';
      o += '<path d="M118 134c0-12-4-20-8-26" fill="none" stroke="#1b7a4b" stroke-width="3"/>';
      for (i = 0; i < 5; i++) o += '<circle cx="' + (109 + 7 * Math.cos(i * 1.257)) + '" cy="' + (102 + 7 * Math.sin(i * 1.257)) + '" r="5" fill="' + (s === 1 ? '#fff' : '#ff8fa3') + '"' + st + '/>';
      o += '<circle cx="109" cy="102" r="4" fill="#f2b134"/>';
    } else if (r === 6) {
      // Roi : barbe, couronne, sceptre
      o += '<path d="M50 58c-4 12-2 22 2 28h46c4-6 6-16 2-28z" fill="' + cheveux + '"' + st + '/><ellipse cx="75" cy="68" rx="21" ry="22" fill="' + peau + '"' + st + '/>';
      o += '<path d="M54 72c0 22 9 38 21 38s21-16 21-38c-5 4-9 6-13 5-5-3-11-3-16 0-4 1-8-1-13-5z" fill="' + cheveux + '"' + st + '/>';
      o += '<path d="M67 85c5 3 11 3 16 0" fill="none" stroke="' + ROUGE + '" stroke-width="3.4" stroke-linecap="round"/>';
      o += '<path d="M48 50V22l12 11 15-17 15 17 12-11v28c-16-5-38-5-54 0z" fill="#f2b134"' + st + '/><path d="M48 50c16-5 38-5 54 0v-7c-16-5-38-5-54 0z" fill="' + h[0] + '"' + st + '/>';
      o += '<path d="M26 146V92" stroke="#f2b134" stroke-width="6"/><circle cx="26" cy="86" r="8" fill="' + h[2] + '"' + st + '/>';
    } else {
      // Valet : béret à plume, mèches
      o += '<path d="M52 56c-4 14-2 24 3 30h40c5-6 7-16 3-30z" fill="' + cheveux + '"' + st + '/><path d="M67 88h16v9c-4 4-12 4-16 0z" fill="' + peau + '"' + st + '/><ellipse cx="75" cy="68" rx="20" ry="22" fill="' + peau + '"' + st + '/>';
      o += '<path d="M54 62c4-3 7-7 8-12h26c1 5 4 9 8 12 1-14-6-22-21-22s-22 8-21 22z" fill="' + cheveux + '"' + st + '/>';
      o += '<path d="M44 48c-2-20 24-30 46-24 14 4 20 14 16 24-18-7-42-7-62 0z" fill="' + h[0] + '"' + st + '/><path d="M44 48c20-7 44-7 62 0l-2 6c-18-6-40-6-58 0z" fill="' + h[1] + '"' + st + '/>';
      o += '<path d="M96 30c10-14 24-16 32-12-4 12-16 20-30 20z" fill="' + h[2] + '"' + st + '/><path d="M99 35c8-6 16-10 25-14" fill="none"' + st + '/>';
      o += '<path d="M68 82c4 4 10 4 14 0" fill="none" stroke="' + ROUGE + '" stroke-width="3" stroke-linecap="round"/>';
      o += '<path d="M122 148l6-54 5-8 3 9-6 53z" fill="#cfd8e3"' + st + '/>';
    }
    // Yeux, sourcils, nez
    o += '<circle cx="67" cy="66" r="2.7" fill="' + trait + '"/><circle cx="83" cy="66" r="2.7" fill="' + trait + '"/><path d="M62 59c3-2 6-2 9 0M79 59c3-2 6-2 9 0M75 67l-2 7h4" fill="none"' + st + '/>';
    return o;
  }
  var PLACES = {
    0: [[75, 50], [75, 182], [40, 50]], 7: [[45, 55], [105, 55], [45, 115], [105, 115], [45, 175], [105, 175], [75, 85]], 8: [[45, 55], [105, 55], [45, 115], [105, 115], [45, 175], [105, 175], [75, 85], [75, 145]],
    9: [[45, 50], [105, 50], [45, 93], [105, 93], [45, 137], [105, 137], [45, 180], [105, 180], [75, 115]], 10: [[45, 50], [105, 50], [45, 93], [105, 93], [45, 137], [105, 137], [45, 180], [105, 180], [75, 71], [75, 159]]
  };
  function image(svg) { return 'url("data:image/svg+xml,' + encodeURIComponent(svg).replace(/'/g, '%27') + '")'; }
  /** Une carte, 150 x 230. */
  D.svgCarte = function (c) {
    var s = c >> 3, r = c & 7, nom = R.RANGS[r], t = D.couleur(s), o = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 230"><rect x="1.5" y="1.5" width="147" height="227" rx="13" fill="#fffdf7" stroke="#b9b2a3" stroke-width="2"/>', coin;
    coin = '<text x="' + (nom === '10' ? 21 : 20) + '" y="38" text-anchor="middle" font-family="Lilita One,Arial Black,Arial,sans-serif" font-weight="700" font-size="' + (nom === '10' ? 33 : 38) + '"' + (nom === '10' ? ' textLength="33" lengthAdjust="spacingAndGlyphs"' : '') + ' fill="' + t + '">' + nom + '</text>' + D.symbole(s, 20, 58, 27);
    if (r >= 4 && r <= 6) {
      o += '<rect x="39" y="12" width="99" height="206" rx="7" fill="' + ['#eaf3ff', '#fff0ec', '#fff6e0', '#eafaf0'][s] + '" stroke="' + t + '" stroke-width="2"/>';
      o += '<clipPath id="h"><path d="M40 13h97v101H40z"/></clipPath><g clip-path="url(#h)"><g transform="translate(17 4) scale(.953 .953)">' + figure(s, r) + '</g></g>';
      o += '<g transform="rotate(180 88.5 115)"><g clip-path="url(#h)"><g transform="translate(17 4) scale(.953 .953)">' + figure(s, r) + '</g></g></g><path d="M40 115h97" stroke="' + t + '" stroke-width="2.5"/>';
    } else if (r === 7) o += D.symbole(s, 80, 118, 78) + '<path d="M80 62a56 56 0 0 1 0 112a56 56 0 0 1 0-112" fill="none" stroke="' + t + '" stroke-width="1.6" stroke-dasharray="3 6" opacity=".6"/>';
    else PLACES[[7, 8, 9, 10][r]].forEach(function (p) { o += D.symbole(s, p[0] + 9, p[1], 31, p[1] > 116); });
    return o + coin + '</svg>';
  };
  D.svgDos = function () {
    var o = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 230"><rect x="1.5" y="1.5" width="147" height="227" rx="13" fill="#fffdf7" stroke="#b9b2a3" stroke-width="2"/><rect x="10" y="10" width="130" height="210" rx="8" fill="#00205b"/><clipPath id="d"><rect x="10" y="10" width="130" height="210" rx="8"/></clipPath><g clip-path="url(#d)" fill="none" stroke="#3d7bd1" stroke-width="3">';
    for (var i = -6; i < 16; i++) o += '<path d="M' + (i * 22 - 60) + ' 0l230 230M' + (i * 22 + 60) + ' 0l-230 230"/>';
    return o + '</g><circle cx="75" cy="115" r="33" fill="#00205b" stroke="#7cc4fa" stroke-width="3"/>' + D.symbole(0, 63, 103, 20, 0, '#fff') + D.symbole(1, 87, 103, 20, 0, '#ff5a6e') + D.symbole(2, 63, 128, 20, 0, '#ff5a6e') + D.symbole(3, 87, 128, 20, 0, '#fff') + '<rect x="16" y="16" width="118" height="198" rx="5" fill="none" stroke="#7cc4fa" stroke-width="2"/></svg>';
  };
  /** Prépare une feuille de style : une image par carte. */
  D.preparer = function () {
    var s = document.createElement('style'), t = '.dos{background-image:' + image(D.svgDos()) + '}';
    for (var c = 0; c < 32; c++) t += '.c' + c + '{background-image:' + image(D.svgCarte(c)) + '}';
    s.textContent = t;
    document.head.appendChild(s);
  };

  // Personnages : un même visage, des traits différents, quatre humeurs
  var TETES = {
    gaston: { peau: '#ffcfa8', poil: '#b3541e', fond: '#e07a00', habit: '#b02a30', chapeau: 'casquette', moustache: 'large', joues: 1 },
    odette: { peau: '#ffe0c7', poil: '#d9d9e0', fond: '#8e6cc2', habit: '#5b3a8e', cheveux: 'chignon', lunettes: 1, collier: 1 },
    marcel: { peau: '#f3c39b', poil: '#5b4636', fond: '#0077c8', habit: '#1d4e89', chapeau: 'beret', moustache: 'fine' },
    josette: { peau: '#ffdcbf', poil: '#8a1c2c', fond: '#c8447f', habit: '#1b7a4b', cheveux: 'boucles', boucles: 1, rouge: 1 },
    firmin: { peau: '#e8b48c', poil: '#2b1d14', fond: '#2a9d8f', habit: '#e9b949', cheveux: 'epis', barbe: 1 },
    lucette: { peau: '#c98d63', poil: '#241a17', fond: '#4361ee', habit: '#f2f2f2', cheveux: 'carre', lunettes: 2, crayon: 1 },
    aure: { peau: '#ffd3b0', poil: '#7a4a22', fond: '#d64550', habit: '#8a7a4a', cheveux: 'long', chapeau: 'aventure', foulard: 1 },
    fredo: { peau: '#f6c9a4', poil: '#4a3426', fond: '#3a7d44', habit: '#33415c', cheveux: 'court', barbe: 2 },
    suze: { peau: '#ffd9bd', poil: '#e8b04a', fond: '#00857a', habit: '#d6336c', cheveux: 'boucles', boucles: 1, rouge: 1, foulard: 1, lunettes: 3 },
    papi: { peau: '#ffd6b8', poil: '#e9e9ee', fond: '#6b4a2b', habit: '#2f5d50', cheveux: 'couronne', moustache: 'large', lunettes: 1, noeud: 1 },
    nino: { peau: '#ffd3ad', poil: '#c0561f', fond: '#f4a300', habit: '#2b8a3e', cheveux: 'epis', taches: 1, joues: 1 },
    irma: { peau: '#d9a37a', poil: '#2b1d14', fond: '#5f3dc4', habit: '#862e9c', cheveux: 'long', chapeau: 'turban', boucles: 1, rouge: 1 },
    capitaine: { peau: '#e9b48e', poil: '#f1f1f5', fond: '#1864ab', habit: '#0b2545', barbe: 1, chapeau: 'marine' },
    comtesse: { peau: '#fff0e2', poil: '#cfc6d8', fond: '#a61e4d', habit: '#e8b7c8', cheveux: 'haut', chapeau: 'diademe', collier: 1, mouche: 1, rouge: 1 }
  };
  var compteur = 0;
  /** humeur : normal, content, fache, pense, surpris, rire, colere, boude */
  D.portrait = function (id, humeur) {
    var p = TETES[id], n = 'k' + ++compteur, t = '#2b1d14', st = ' stroke="' + t + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"', o = '<svg viewBox="0 0 200 200" class="tete" aria-hidden="true"><circle cx="100" cy="100" r="98" fill="' + p.fond + '"/><clipPath id="' + n + '"><circle cx="100" cy="100" r="98"/></clipPath><g clip-path="url(#' + n + ')">', y = humeur === 'pense' ? -4 : humeur === 'boude' ? 3 : 0, x = humeur === 'pense' ? 4 : humeur === 'boude' ? -4 : 0, teint = humeur === 'colere' ? '#f08a6a' : p.peau, gras = st.replace('"3"', '"4.5"');
    if (p.cheveux === 'carre') o += '<path d="M48 90c-4 34 0 52 4 60h96c4-8 8-26 4-60-2-60-102-60-104 0z" fill="' + p.poil + '"' + st + '/>';
    if (p.cheveux === 'haut') o += '<path d="M52 100c-16-50-2-88 48-90 50 2 64 40 48 90z" fill="' + p.poil + '"' + st + '/><circle cx="50" cy="104" r="12" fill="' + p.poil + '"' + st + '/><circle cx="150" cy="104" r="12" fill="' + p.poil + '"' + st + '/>';
    if (p.cheveux === 'couronne') o += '<circle cx="54" cy="88" r="15" fill="' + p.poil + '"' + st + '/><circle cx="146" cy="88" r="15" fill="' + p.poil + '"' + st + '/>';
    if (p.cheveux === 'long') o += '<path d="M50 84c-10 30-10 56-2 74 10 4 18 0 22-6h60c4 6 12 10 22 6 8-18 8-44-2-74z" fill="' + p.poil + '"' + st + '/>';
    if (p.cheveux === 'boucles') [[44, 92], [40, 116], [48, 138], [156, 92], [160, 116], [152, 138], [62, 62], [138, 62], [100, 46], [80, 50], [120, 50]].forEach(function (q) { o += '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="20" fill="' + p.poil + '"' + st + '/>'; });
    if (p.cheveux === 'chignon') o += '<circle cx="100" cy="34" r="22" fill="' + p.poil + '"' + st + '/><path d="M50 100c-6-66 106-66 100 0z" fill="' + p.poil + '"' + st + '/>';
    o += '<path d="M22 204c2-34 32-48 60-52h36c28 4 58 18 60 52z" fill="' + p.habit + '"' + st + '/><path d="M82 140h36v18c-8 10-28 10-36 0z" fill="' + p.peau + '"' + st + '/>';
    if (p.collier) o += '<path d="M74 160c14 18 38 18 52 0" fill="none" stroke="#fff" stroke-width="7" stroke-dasharray="1 9" stroke-linecap="round"/>';
    o += '<circle cx="54" cy="104" r="10" fill="' + p.peau + '"' + st + '/><circle cx="146" cy="104" r="10" fill="' + p.peau + '"' + st + '/><ellipse cx="100" cy="102" rx="46" ry="50" fill="' + teint + '"' + st + '/>';
    if (p.foulard) o += '<path d="M72 150c16 12 40 12 56 0l-6 18-22 14-22-14z" fill="#f2b134"' + st + '/>';
    if (p.barbe === 2) o += '<path d="M56 112c2 26 20 40 44 40s42-14 44-40c-6 10-14 14-22 14-6-5-12-6-22-6s-16 1-22 6c-8 0-16-4-22-14z" fill="' + p.poil + '" opacity=".8"/>';
    if (p.barbe === 1) o += '<path d="M55 106c0 34 20 50 45 50s45-16 45-50c-8 12-20 14-28 12-10-3-24-3-34 0-8 2-20 0-28-12z" fill="' + p.poil + '"' + st + '/>';
    if (p.joues || humeur === 'content' || humeur === 'rire') o += '<circle cx="70" cy="118" r="9" fill="#ff7b6b" opacity=".5"/><circle cx="130" cy="118" r="9" fill="#ff7b6b" opacity=".5"/>';
    if (p.boucles) o += '<circle cx="54" cy="122" r="6" fill="#f2b134"' + st + '/><circle cx="146" cy="122" r="6" fill="#f2b134"' + st + '/>';
    // Yeux
    o += '<g class="yeux">';
    [82, 118].forEach(function (cx) {
      if (humeur === 'content') o += '<path d="M' + (cx - 9) + ' 100c4-8 14-8 18 0" fill="none"' + gras + '/>';
      // Il rit aux larmes : les yeux plissés
      else if (humeur === 'rire') o += '<path d="' + (cx < 100 ? 'M73 91l17 7-17 7' : 'M127 91l-17 7 17 7') + '" fill="none"' + gras + '/>';
      else o += '<ellipse cx="' + cx + '" cy="98" rx="9" ry="' + (humeur === 'surpris' || humeur === 'colere' ? 12 : 10) + '" fill="#fff"' + st + '/><circle cx="' + (cx + x) + '" cy="' + (98 + y) + '" r="' + (humeur === 'colere' ? 3.4 : 4.8) + '" fill="' + t + '"/>' + (humeur === 'boude' ? '<path d="M' + (cx - 10) + ' 96c4-10 16-10 20 0z" fill="' + teint + '"' + st + '/>' : '');
    });
    o += '</g>';
    var s = { fache: ['M70 80l20 8M130 80l-20 8'], surpris: ['M72 76c6-5 14-5 18-1M128 76c-6-5-14-5-18-1'], pense: ['M71 82c6-4 13-4 18-1M129 76c-6-4-14-3-18 1'], colere: ['M66 74l27 15M134 74l-27 15'], boude: ['M70 84l20 1M130 84l-20 1'], rire: ['M70 77c6-6 14-6 20-2M130 77c-6-6-14-6-20-2'] }[humeur] || ['M71 83c6-4 13-4 18-1M129 83c-6-4-13-4-18-1'];
    o += '<path d="' + s[0] + '" fill="none" stroke="' + (p.poil === '#d9d9e0' ? '#8d8d93' : p.poil) + '" stroke-width="5.5" stroke-linecap="round"/><path d="M100 104c-6 8-6 12 2 12" fill="none"' + st + '/>';
    o += { rire: '<path d="M74 121c4 30 48 30 52 0z" fill="#8a1c2c"' + st + '/><path d="M78 124h44" stroke="#fff" stroke-width="7"/><path d="M88 141c6-6 18-6 24 0-6 4-18 4-24 0z" fill="#ff8a8a"/>', colere: '<path d="M80 142c2-22 38-22 40 0-10-5-30-5-40 0z" fill="#8a1c2c"' + st + '/><path d="M88 129h24" stroke="#fff" stroke-width="5"/>', boude: '<path d="M86 137c5-7 10-1 14-4s9 5 15 0" fill="none"' + gras + '/>', content: '<path d="M80 126c10 16 30 16 40 0z" fill="#8a1c2c"' + st + '/><path d="M85 128h30" stroke="#fff" stroke-width="5"/>', fache: '<path d="M84 136c8-9 24-9 32 0" fill="none"' + st.replace('"3"', '"4.5"') + '/>', surpris: '<ellipse cx="100" cy="134" rx="8" ry="10" fill="#8a1c2c"' + st + '/>', pense: '<path d="M90 133c8 2 14 0 20-4" fill="none"' + st.replace('"3"', '"4.5"') + '/>' }[humeur] || '<path d="M85 129c8 8 22 8 30 0" fill="none"' + st.replace('"3"', '"4.5"') + (p.rouge ? '/><path d="M88 129c8 6 16 6 24 0-8-3-16-3-24 0z" fill="' + ROUGE + '"' : '') + '/>';
    if (p.moustache === 'large') o += '<path d="M100 118c-10-6-30-4-38 10 12 2 28 2 38-4 10 6 26 6 38 4-8-14-28-16-38-10z" fill="' + p.poil + '"' + st + '/>';
    if (p.moustache === 'fine') o += '<path d="M100 119c-8-3-18-1-24 5 8 1 18 0 24-2 6 2 16 3 24 2-6-6-16-8-24-5z" fill="' + p.poil + '"' + st + '/>';
    if (p.lunettes && p.lunettes < 3) o += (p.lunettes === 1 ? '<circle cx="82" cy="98" r="16" fill="none" stroke="#8a6d3b" stroke-width="4"/><circle cx="118" cy="98" r="16" fill="none" stroke="#8a6d3b" stroke-width="4"/>' : '<rect x="64" y="84" width="33" height="27" rx="7" fill="none" stroke="#c8102e" stroke-width="4.5"/><rect x="103" y="84" width="33" height="27" rx="7" fill="none" stroke="#c8102e" stroke-width="4.5"/>') + '<path d="M97 96h6" stroke="' + (p.lunettes === 1 ? '#8a6d3b' : '#c8102e') + '" stroke-width="4"/>';
    if (p.cheveux === 'chignon') o += '<path d="M54 92c4-26 24-34 46-34s42 8 46 34c-18-6-30-14-38-24-10 12-30 22-54 24z" fill="' + p.poil + '"' + st + '/>';
    if (p.cheveux === 'boucles') o += '<path d="M56 86c6-22 24-30 44-30s38 8 44 30c-14 2-22-6-26-12-8 10-20 10-28 2-6 8-18 12-34 10z" fill="' + p.poil + '"' + st + '/>';
    if (p.cheveux === 'carre') o += '<path d="M54 92c0-30 22-40 46-40s46 10 46 40c-6-10-8-14-10-18H64c-2 4-4 8-10 18z" fill="' + p.poil + '"' + st + '/>';
    if (p.cheveux === 'epis') o += '<path d="M54 90l-4-22 12 4-2-22 16 12 6-22 14 18 14-18 6 22 16-12-2 22 12-4-4 22c-8-10-16-16-46-16s-30 6-38 16z" fill="' + p.poil + '"' + st + '/>';
    if (p.cheveux === 'long') o += '<path d="M54 92c0-24 20-34 46-34s46 10 46 34c-14-4-24-10-30-18-14 12-36 18-62 18z" fill="' + p.poil + '"' + st + '/>';
    if (p.cheveux === 'court') o += '<path d="M54 88c-6-34 18-48 46-48s52 14 46 48c-4-8-8-12-10-18-20-2-52-2-72 0-2 6-6 10-10 18z" fill="' + p.poil + '"' + st + '/>';
    if (p.chapeau === 'aventure') o += '<path d="M62 66c-2-30 14-46 24-40 8 4 20 4 28 0 10-6 26 10 24 40z" fill="#a9743c"' + st + '/><path d="M61 58c24-6 54-6 78 0v10c-24-6-54-6-78 0z" fill="#5a3718"' + st + '/><path d="M22 74c20-14 136-14 156 0 4 6-2 10-8 8-40-12-100-12-140 0-6 2-12-2-8-8z" fill="#a9743c"' + st + '/>';
    if (p.cheveux === 'haut') o += '<path d="M54 92c2-24 20-32 46-32s44 8 46 32c-12-10-28-16-46-16s-34 6-46 16z" fill="' + p.poil + '"' + st + '/><path d="M70 40c14-12 46-12 60 0" fill="none"' + st + ' opacity=".5"/>';
    if (p.chapeau === 'diademe') o += '<path d="M66 62l6-20 12 10 16-18 16 18 12-10 6 20c-20-6-48-6-68 0z" fill="#f2b134"' + st + '/><circle cx="100" cy="50" r="5" fill="#c8102e"/>';
    if (p.chapeau === 'turban') o += '<path d="M50 84c-8-44 22-62 50-62s58 18 50 62c-28-16-72-16-100 0z" fill="#f2b134"' + st + '/><path d="M54 70c20-20 40-30 62-44M146 70c-18-20-40-26-66-30" fill="none"' + st + '/><circle cx="100" cy="58" r="9" fill="#2a9d8f"' + st + '/>';
    if (p.chapeau === 'marine') o += '<path d="M40 56c10-32 110-32 120 0l-14 18H54z" fill="#fffdf7"' + st + '/><path d="M54 72c30-8 62-8 92 0v14c-30-8-62-8-92 0z" fill="#0b2545"' + st + '/><path d="M52 86c30-8 66-8 96 0 4 8-6 10-14 8-22-6-46-6-68 0-8 2-18 0-14-8z" fill="#14213d"' + st + '/><path d="M100 46v16M92 56c2 8 14 8 16 0" fill="none" stroke="#f2b134" stroke-width="4"/>';
    if (p.taches) [[72, 114], [79, 119], [66, 121], [128, 114], [121, 119], [134, 121]].forEach(function (q) { o += '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="2" fill="#b3541e"/>'; });
    if (p.mouche) o += '<circle cx="122" cy="122" r="3" fill="' + t + '"/>';
    if (p.noeud) o += '<path d="M100 166l-20-10v20zM100 166l20-10v20z" fill="#c8102e"' + st + '/>';
    if (p.lunettes === 3) o += '<path d="M62 88c8-8 28-6 34 4 0 16-10 20-18 20s-16-8-16-24zM138 88c-8-8-28-6-34 4 0 16 10 20 18 20s16-8 16-24z" fill="none" stroke="#5f3dc4" stroke-width="4.5"/>';
    if (p.crayon) o += '<path d="M140 66l22-28 8 6-22 28-9 3z" fill="#f2b134"' + st + '/>';
    if (p.chapeau === 'casquette') o += '<path d="M52 76c-2-34 24-44 50-44s50 10 48 40c-30-8-66-8-98 4z" fill="#4a5568"' + st + '/><path d="M48 80c30-14 72-16 106-6 6 6 4 12-2 12-32-10-66-8-100 4-6 0-8-6-4-10z" fill="#2d3748"' + st + '/>';
    if (p.chapeau === 'beret') o += '<path d="M50 72c-20-6-20-34 14-42 38-9 88 2 92 26 2 12-10 16-20 14-28-8-58-8-86 2z" fill="#14213d"' + st + '/><path d="M104 27l4-11" fill="none"' + st.replace('"3"', '"6"') + '/>';
    if (humeur === 'rire') o += '<path d="M60 104c-8 10-6 17 0 17s8-7 0-17zM140 104c-8 10-6 17 0 17s8-7 0-17z" fill="#7cc4fa"' + st.replace('"3"', '"2"') + '/>';
    if (humeur === 'colere') o += '<g fill="none" stroke="#e02424" stroke-width="7" stroke-linecap="round"><path d="M154 38c2 8 0 12-8 14M164 38c0 8 2 12 10 12M154 70c2-8 0-10-8-10M166 70c-2-6 2-10 8-10"/></g>';
    return o + '</g></svg>';
  };
})();
