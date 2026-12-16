/* Pechakucha: 20 láminas que se pasan a mano, con flechas, espacio o deslizando. Los textos están en index.html, dentro de #pk. */
(function () {
  var $ = function (s) { return document.querySelector(s); };
  var pk = $('#pk'), lams = Array.from(pk.children), linea = $('#avance i'), armado = false;
  // las copias se hacen una vez, al abrir, para que siempre reflejen lo que dice la página
  function armar() {
    if (armado) return; armado = true;
    pk.querySelectorAll('[data-clon]').forEach(function (d) {
      var c = $('body > :not(#pk) ' + d.dataset.clon).cloneNode(true);
      c.querySelectorAll('.arcos, .marca').forEach(function (s) { s.remove(); }); c.querySelectorAll('li').forEach(function (s) { s.removeAttribute('style'); });
      [c].concat(Array.from(c.querySelectorAll('*'))).forEach(function (e) {
        e.classList.remove('espera', 'a', 'on'); ['data-grupo', 'data-c', 'tabindex', 'role', 'aria-haspopup', 'id'].forEach(function (k) { e.removeAttribute(k); });
        if (e.dataset.fin) e.textContent = e.dataset.fin;
        if (e.matches('button')) e.tabIndex = -1;
      });
      d.append(c);
      if (c.matches('.linea')) window.delega(c);
    });
  }
  function mostrar() {
    var l = lams[api.n];
    lams.forEach(function (x) { x.hidden = x !== l; });
    var c = l.querySelector('[data-carto]');
    if (c) window.cartografia.prestar(+c.dataset.carto, c); else window.cartografia.devolver();
    $('#seccion').textContent = l.dataset.mod;
    $('#cuenta').textContent = api.n + 1 + ' / ' + lams.length;
    $('#bAntes').disabled = api.n === 0; $('#bLuego').disabled = api.n === lams.length - 1;
    linea.style.transform = 'scaleX(' + (api.n + 1) / lams.length + ')';
    window.motor.lamina(l, api.n);
  }
  var api = window.pecha = {
    n: 0,
    ir: function (n) { n = Math.max(0, Math.min(lams.length - 1, n)); if (n !== api.n) { api.n = n; mostrar(); } },
    abrir: function () {
      if (document.body.classList.contains('pk')) return;
      armar(); document.body.classList.add('pk'); pk.hidden = false; modo(true); api.n = 0; mostrar();
      history.replaceState(null, '', '#pechakucha');
    },
    cerrar: function () {
      if (!document.body.classList.contains('pk')) return;
      document.body.classList.remove('pk'); pk.hidden = true; modo(false); window.cartografia.devolver(); window.motor.volver();
      history.replaceState(null, '', location.pathname + location.search);
    }
  };
  function modo(v) { $('#bPecha').setAttribute('aria-pressed', v); $('#bLectura').setAttribute('aria-pressed', !v); }
  $('#bPecha').onclick = function () { this.blur(); api.abrir(); }; $('#bLectura').onclick = function () { this.blur(); api.cerrar(); };
  addEventListener('keydown', function (e) {
    if (!document.body.classList.contains('pk') || $('#indice').open) return;
    if (e.key === 'Escape') api.cerrar();
    else if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); api.ir(api.n + (e.shiftKey ? -1 : 1)); }
  });
  var x0 = null;
  pk.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  pk.addEventListener('touchend', function (e) { var d = e.changedTouches[0].clientX - x0; if (x0 !== null && Math.abs(d) > 50) api.ir(api.n + (d < 0 ? 1 : -1)); x0 = null; });
})();
