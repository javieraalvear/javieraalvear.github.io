/* Dónde se delega: estrella para lo que se delega, círculo apagado para lo que no.
   Un punto recorre las etapas al azar: avanza por la izquierda, a veces se devuelve por la derecha y parte hacia otra.
   Muestra que el proceso proyectual no es lineal; los trayectos son ejemplos, no datos.
   EJEMPLO: curvas fijas cuando no hay movimiento, [desde, hasta], contando las etapas desde 0. */
(function () {
  var EJEMPLO = [[0, 3], [1, 5], [3, 7], [5, 0], [7, 2]];
  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, at, padre) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); padre.append(e); return e; }
  window.delega = function (ol) {
    var lis = Array.from(ol.children), visible = false, id = 0, antes = 0, t = 0, pts = [], fijo = false, ESTELAS = 4;
    lis.forEach(function (li) { var m = document.createElement('i'); m.className = 'marca' + (li.classList.contains('si') ? ' estrella' : ''); m.setAttribute('aria-hidden', 'true'); li.prepend(m); });
    var svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'arcos'); svg.setAttribute('aria-hidden', 'true'); ol.append(svg);
    var riel = el('path', { 'class': 'riel' }, svg);
    var pulso = el('circle', { r: 5 }, svg), si = lis.map(function (l, i) { return l.classList.contains('si') ? i : -1; }).filter(function (i) { return i >= 0; });
    var viajes = [];
    function viajar(a, b, u) {
      var v = { a: a, b: b, u: u || 0, edad: 0, atras: b < a };
      v.p = el('path', { 'class': v.atras ? 'punteada' : '' }, svg); svg.append(pulso); viajes.push(v);
      while (viajes.length > ESTELAS + 1) viajes.shift().p.remove();
    }
    function siguiente() {
      var v = viajes[viajes.length - 1], b;
      if (!v) return viajar(si[0], si[4] || si[1]);
      if (!v.vuelta && Math.random() < .45) { viajar(v.b, v.a); viajes[viajes.length - 1].vuelta = true; return; } // se devuelve
      do b = si[Math.random() * si.length | 0]; while (b === v.b || b === v.a);
      viajar(v.b, b);
    }
    // tramo inicial de la curva, hasta u
    function tramo(p, u) {
      function m(a, b) { return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; }
      var a = m(p[0], p[1]), b = m(p[1], p[2]), c = m(p[2], p[3]), e = m(a, b), f = m(b, c);
      return [p[0], a, e, m(e, f)];
    }
        
    function dibujar(dt) {
      var q = document.body.classList.contains('quieto'); if (!lis[0].offsetWidth) return;
      var alto = lis[1].offsetTop > lis[0].offsetTop + 4, amp = q ? 0 : 1;
      pts = lis.map(function (li, i) {
        var si = li.classList.contains('si'), dx = Math.sin(t * .8 + i * 1.7) * (si ? 7 : 2) * amp, dy = Math.cos(t * .65 + i * 2.1) * (si ? 5 : 2) * amp, m = li.firstChild;
        li.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
        var x = li.offsetLeft + dx, y = li.offsetTop + dy;
        return { x: x + m.offsetLeft + m.offsetWidth / 2, y: y + m.offsetTop + m.offsetHeight / 2, der: x + li.offsetWidth + 8, aba: y + li.offsetHeight + 8, mx: x + li.offsetWidth / 2, my: y + li.offsetHeight / 2 };
      });
      riel.setAttribute('d', 'M' + pts.map(function (p) { return p.x.toFixed(1) + ' ' + p.y.toFixed(1); }).join('L'));
      var ancho = Math.max.apply(null, pts.map(function (p) { return p.der; }));
      function curva(v) {
        var a = pts[v.a], b = pts[v.b], D, l;
        if (alto) { D = b.y - a.y; l = Math.abs(D) * .3 + 34; return v.atras ? [[a.der, a.my], [ancho + l, a.my + D * .2], [ancho + l, b.my - D * .2], [b.der, b.my]] : [[a.x, a.y], [a.x - l, a.y + D * .18], [b.x - l, b.y - D * .18], [b.x, b.y]]; }
        D = b.x - a.x; l = Math.abs(D) * .45;
        return v.atras ? [[a.mx, a.aba], [a.mx + D * .18, a.aba + l], [b.mx - D * .18, b.aba + l], [b.mx, b.aba]] : [[a.x, a.y], [a.x + D * .18, a.y - l], [b.x - D * .18, b.y - l], [b.x, b.y]];
      }
      if (q && !fijo) { viajes.forEach(function (v) { v.p.remove(); }); viajes = []; ESTELAS = 9; EJEMPLO.forEach(function (c) { viajar(c[0], c[1], 1); }); fijo = true; }
      if (!q && fijo) { viajes.forEach(function (v) { v.p.remove(); }); viajes = []; ESTELAS = 4; fijo = false; }
      if (!viajes.length) siguiente();
      var act = viajes[viajes.length - 1];
      if (!q) { act.u += dt / (1 + Math.abs(act.b - act.a) * .16); if (act.u > 1.18) { act.u = 1; siguiente(); } }
      viajes.forEach(function (v) {
        var u = Math.min(1, v.u), p = curva(v); u = u * u * (3 - 2 * u);
        var t = tramo(p, Math.max(.001, u)); v.p.setAttribute('d', 'M' + t[0] + 'C' + t[1] + ' ' + t[2] + ' ' + t[3]);
        if (v !== act && !q) v.edad += dt; v.p.style.opacity = Math.max(0, 1 - v.edad / 6);
        if (v === act) { pulso.setAttribute('cx', t[3][0]); pulso.setAttribute('cy', t[3][1]); pulso.style.display = q ? 'none' : ''; }
      });
      lis.forEach(function (li, i) { li.classList.toggle('toca', !q && (i === act.b && act.u > .92 || i === act.a && act.u < .12)); });
    }
    function cuadro(ahora) { id = 0; var dt = Math.min(50, ahora - antes || 16) / 1000; antes = ahora; t += dt; dibujar(dt); pedir(); }
    function pedir() {
      if (id || !visible || document.body.classList.contains('pk') !== !!ol.closest('#pk')) return;
      if (document.body.classList.contains('quieto')) return dibujar(0);
      id = requestAnimationFrame(cuadro);
    }
    new IntersectionObserver(function (e) { visible = e[e.length - 1].isIntersecting; pedir(); }).observe(ol);
    new ResizeObserver(function () { dibujar(0); pedir(); }).observe(ol);
    new MutationObserver(pedir).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  };
  document.querySelectorAll('.delega .linea').forEach(window.delega);
})();
