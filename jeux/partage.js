/**
 * partage - v1.0 - 28/12/2026
 * Fait passer un texte d'un téléviseur à un téléphone par un code à scanner. Demande qrcode-2.0.4.js. Rien n'est envoyé sur Internet.
 */
window.Partage = (function () {
  var PAGE = 'https://nicolasbernard317-droid.github.io/Abysses/jeux/mesures.html#';
  function enBase64(octets) {
    var t = '';
    new Uint8Array(octets).forEach(function (o) { t += String.fromCharCode(o); });
    return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function tracer(canevas, marque, octets) {
    var code = window.qrcode(0, 'L'), g = canevas.getContext('2d'), n, x, y;
    code.addData(PAGE + marque + enBase64(octets));
    code.make();
    n = code.getModuleCount();
    canevas.width = canevas.height = (n + 8) * 6;
    g.fillStyle = '#fff';
    g.fillRect(0, 0, canevas.width, canevas.height);
    g.fillStyle = '#000';
    for (y = 0; y < n; y++) for (x = 0; x < n; x++) if (code.isDark(y, x)) g.fillRect((x + 4) * 6, (y + 4) * 6, 6, 6);
  }
  /** Dessine le code. Renvoie une promesse, en échec si le texte est trop long. */
  function code(canevas, texte) {
    var octets = new TextEncoder().encode(texte);
    function simple() { tracer(canevas, 't', octets); }
    if (!window.CompressionStream) return Promise.resolve().then(simple);
    return new Response(new Blob([octets]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer().then(function (b) { tracer(canevas, 'z', b); });
  }
  return { code: code };
})();
