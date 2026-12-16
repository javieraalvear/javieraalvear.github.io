/* Cómo responde medIAG: un circuito numerado que se lee 1 Estudiante, 2 Archivo, 3 medIAG, 4 Reglas y vuelve a empezar,
   con desvíos que regresan (las reglas al archivo, el estudiante a la IA). Textos: casos de uso de la presentación de medIAG.
   ACTORES: nombre, [x, y, radio] ancha, [x, y, radio] alta, clase, número.
   VUELTAS: id, desde, hasta, texto ancho, [x, y], [x, y] en la alta, texto alto, 1 si es del circuito principal.
   Cada círculo se puede arrastrar: se queda donde se suelta y las líneas lo siguen.
   Cada línea es un arco de circunferencia que pasa por su x, y. */
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  var ACTORES = {
    estudiante: ['Estudiante', [352, 327, 40], [76, 312, 23], 'inicio', 1],
    archivo: ['Archivo', [652, 128, 36], [239, 204, 20], '', 2],
    ia: ['medIAG', [826, 402, 32], [333, 353, 19], '', 3],
    reglas: ['Reglas', [557, 598, 36], [187, 459, 20], 'lleno', 4],
    docente: ['Docente', [120, 120, 13], [42, 82, 9], 'menor'],
    externa: ['IAG externa', [1060, 235, 13], [345, 92, 9], 'menor punteado']
  };
  var VUELTAS = [
    ['consulta', 'estudiante', 'archivo', ['formula una consulta'], [456, 161], [132, 222], ['formula una', 'consulta'], 1],
    ['solo', 'archivo', 'ia', ['solo el Archivo'], [794, 233], [315, 261], ['solo el', 'Archivo'], 1],
    ['propone', 'ia', 'reglas', ['propone una respuesta'], [731, 554], [281, 435], ['propone una', 'respuesta'], 1],
    ['devuelve', 'reglas', 'estudiante', ['conexiones, preguntas', 'o abstención'], [398, 504], [101, 408], ['conexiones,', 'preguntas o', 'abstención'], 1],
    ['registra', 'estudiante', 'archivo', ['registra su idea'], [530, 268], [172, 278], ['registra', 'su idea']],
    ['completa', 'reglas', 'archivo', ['sin respaldo: invita a', 'completar el Archivo'], [705, 365], [266, 335], ['sin respaldo:', 'invita a', 'completarlo']],
    ['pide', 'estudiante', 'ia', ['pide “dame una idea”:', 'recibe una pregunta'], [500, 440], [150, 388], ['pide “dame', 'una idea”']],
    ['comenta', 'docente', 'estudiante', ['deja comentarios'], [195, 262], [24, 190], ['deja', 'comentarios']],
    ['revisa', 'docente', 'archivo', ['revisa razones y marcas de IAG'], [385, 62], [150, 112], ['revisa razones y', 'marcas de IAG']],
    ['declarada', 'externa', 'archivo', ['declarada como IAG'], [880, 105], [315, 150], ['declarada', 'como IAG']]
  ];
  // dónde va el nombre para que ninguna línea lo cruce: [ancha, alta]. Sin dato: a la derecha
  var LADOS = { estudiante: ['izq', 'abajo'], archivo: ['arriba', 'arriba'], ia: ['', 'abajo'], reglas: ['abajo', 'abajo'], externa: ['abajo', 'arriba'], consulta: ['izq', 'izq'], devuelve: ['izq', 'izq'], completa: ['izq', 'izq'], pide: ['bajo', 'bajo'], revisa: ['alto', 'alto'], declarada: ['alto', ''], comenta: ['izq', ''], registra: ['bajo', 'bajo'] };
  // el primer punto hace el circuito completo y después los desvíos; el segundo recorre lo que entra desde afuera
  var RUTAS = [
    ['consulta', 'solo', 'propone', 'devuelve', 'registra', 'solo', 'propone', 'completa', 'solo', 'propone', 'devuelve', 'pide', 'propone', 'devuelve'],
    ['comenta', 'registra'], ['declarada', 'solo'], ['revisa']
  ];
  function el(tag, at, padre) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); if (padre) padre.append(e); return e; }

  function montar(caja) {
    var alto = null, nodos = {}, vueltas = {}, pulsos = [], svg, visible = false, id = 0, antes = 0, t = 0, raton = null, foco = null, arrastrando = false;

    function construir() {
      var a = caja.clientWidth < 700;
      if (a === alto || !caja.clientWidth) return;
      alto = a; caja.textContent = ''; nodos = {}; vueltas = {}; pulsos = []; foco = null;
      svg = el('svg', { viewBox: a ? '0 40 400 480' : '40 22 1120 676', role: 'img', 'aria-label': 'Circuito de ida y vuelta. Parte en 1, Estudiante; sigue en 2, Archivo; 3, medIAG; 4, Reglas, y vuelve al estudiante. ' + VUELTAS.map(function (v) { return ACTORES[v[1]][0] + ' a ' + ACTORES[v[2]][0] + ': ' + v[3].join(' '); }).join('. ') + '.' }, caja);
      var gl = el('g', {}, svg), gn = el('g', {}, svg), gp = el('g', {}, svg), i = 0;
      function nodo(clave, x, y, r, clase, lineas, f) {
        var g = el('g', { 'class': clase, 'data-id': clave }, gn), n = nodos[clave] = { id: clave, x0: x, y0: y, bx: x, by: y, x: x, y: y, r: r, g: g, ph: i++ * 1.9, dx: 0, dy: 0, v: 0, cerca: new Set([clave]) };
        if (ACTORES[clave] && ACTORES[clave][3] === 'inicio') el('circle', { r: r, 'class': 'anillo' }, g);
        el('circle', { r: r }, g);
        var num = ACTORES[clave] && ACTORES[clave][4];
        if (num) el('text', { 'class': 'numero', 'text-anchor': 'middle', y: r * .36, 'font-size': r * 1.05 }, g).textContent = num;
        var tx = el('text', { 'font-size': f }, g);
        var lado = (LADOS[clave] || ['', ''])[a ? 1 : 0], hueco = a ? 6 : 10, nl = lineas.length, al = f * 1.1;
        tx.setAttribute('text-anchor', lado === 'izq' ? 'end' : lado === 'abajo' || lado === 'arriba' ? 'middle' : 'start');
        var x0 = lado === 'izq' ? -r - hueco : lado === 'abajo' ? 0 : lado === 'arriba' ? r * .6 : r + hueco;
        var y0 = lado === 'arriba' ? -r - hueco - 2 : lado === 'abajo' ? r + f : lado === 'alto' ? -f * .3 - (nl - 1) * al : lado === 'bajo' ? f * .95 : f * .34 - (nl - 1) / 2 * al;
        lineas.forEach(function (l, j) { el('tspan', { x: x0, y: y0 + j * al }, tx).textContent = l; });
        var b = tx.getBBox(); var bx = Math.min(-r, b.x), by = Math.min(-r, b.y); el('rect', { x: bx, y: by, width: Math.max(r, b.x + b.width) - bx, height: Math.max(r, b.y + b.height) - by, fill: 'transparent' }, g);
        var toma = null;
        g.addEventListener('pointerenter', function () { if (!arrastrando) enfocar([clave]); });
        g.addEventListener('pointerleave', function () { if (!arrastrando) enfocar(null); });
        g.addEventListener('pointerdown', function (e) { var p = punto(e); toma = { x: p.x - n.bx, y: p.y - n.by }; arrastrando = true; g.setPointerCapture(e.pointerId); g.classList.add('tomado'); e.preventDefault(); });
        g.addEventListener('pointermove', function (e) {
          if (!toma) return;
          var p = punto(e), v = svg.viewBox.baseVal;
          n.bx = Math.max(v.x + r, Math.min(v.x + v.width - r, p.x - toma.x)); n.by = Math.max(v.y + r, Math.min(v.y + v.height - r, p.y - toma.y)); n.puesto = true;
          acompanar(); if (document.body.classList.contains('quieto')) dibujar();
        });
        ['pointerup', 'pointercancel'].forEach(function (ev) { g.addEventListener(ev, function () { toma = null; arrastrando = false; g.classList.remove('tomado'); enfocar(null); }); });
        return n;
      }
      VUELTAS.forEach(function (v) { var p = v[a ? 5 : 4]; nodo(v[0], p[0], p[1], a ? 3.5 : 5, 'paso-v' + (v[7] ? ' principal' : ''), a ? v[6] : v[3], a ? (v[7] ? 14.5 : 13) : (v[7] ? 21 : 16.5)); });
      for (var k in ACTORES) { var c = ACTORES[k], p = c[a ? 2 : 1]; nodo(k, p[0], p[1], p[2], c[3], [c[0]], c[4] ? (a ? 23 : 37) : (a ? 18 : 24)); }
      VUELTAS.forEach(function (v) {
        var d = nodos[v[1]], m = nodos[v[0]], h = nodos[v[2]], g = el('g', { 'class': v[7] ? 'principal' : '' }, gl);
        vueltas[v[0]] = { d: d, m: m, h: h, g: g, l: el('path', { 'class': 'arco' }, g), f: el('path', { 'class': 'flecha', d: 'M-9 -4.5L0 0L-9 4.5' }, g) };
        [d, h].forEach(function (x) { x.cerca.add(m.id); m.cerca.add(x.id); }); d.cerca.add(h.id); h.cerca.add(d.id);
      });
      RUTAS.forEach(function (r, j) { pulsos.push({ r: r, p: 0, e: el('circle', { 'class': 'pulso', r: (a ? 4 : 6.5) * (j ? .6 : 1) }, gp) }); });
      dibujar();
    }
    function punto(e) { var m = svg.getScreenCTM().inverse(); return { x: e.clientX * m.a + m.e, y: e.clientY * m.d + m.f }; }
    // al mover un actor, los textos de sus líneas se corren con él, salvo los que ya se movieron a mano
    function acompanar() {
      for (var k in vueltas) { var v = vueltas[k]; if (v.m.puesto) continue;
        v.m.bx = v.m.x0 + (v.d.bx - v.d.x0 + v.h.bx - v.h.x0) / 2; v.m.by = v.m.y0 + (v.d.by - v.d.y0 + v.h.by - v.h.y0) / 2; }
    }
    function enfocar(ids) {
      foco = ids; svg.classList.toggle('con-foco', !!ids);
      var ver = new Set(); (ids || []).forEach(function (x) { nodos[x].cerca.forEach(function (y) { ver.add(y); }); });
      for (var k in nodos) nodos[k].g.classList.toggle('apagado', !!ids && !ver.has(k));
      for (k in vueltas) { var v = vueltas[k]; v.g.classList.toggle('apagado', !!ids && !ids.some(function (x) { return x === k || x === v.d.id || x === v.h.id; })); }
      // si se enciende una vuelta o un actor, se apagan las vueltas ajenas aunque compartan actores
      for (k in vueltas) nodos[k].g.classList.toggle('apagado', vueltas[k].g.classList.contains('apagado'));
    }
    // circunferencia que pasa por los tres puntos; devuelve cómo recorrerla
    function arco(A, M, B) {
      var d = 2 * (A.x * (M.y - B.y) + M.x * (B.y - A.y) + B.x * (A.y - M.y)); if (Math.abs(d) < 1) d = 1;
      var a = A.x * A.x + A.y * A.y, m = M.x * M.x + M.y * M.y, b = B.x * B.x + B.y * B.y;
      var x = (a * (M.y - B.y) + m * (B.y - A.y) + b * (A.y - M.y)) / d, y = (a * (B.x - M.x) + m * (A.x - B.x) + b * (M.x - A.x)) / d, r = Math.hypot(A.x - x, A.y - y);
      var t0 = Math.atan2(A.y - y, A.x - x), tm = Math.atan2(M.y - y, M.x - x), t1 = Math.atan2(B.y - y, B.x - x), P = Math.PI * 2;
      function hacia(t) { return ((t - t0) % P + P) % P; }
      var s = hacia(tm) < hacia(t1) ? 1 : -1, giro = s > 0 ? hacia(t1) : P - hacia(t1);
      t0 += s * A.r / r; giro -= (A.r + B.r) / r; // parte y termina en el borde de los círculos
      function en(u) { var t = t0 + s * giro * u; return [x + r * Math.cos(t), y + r * Math.sin(t), (t + s * Math.PI / 2) * 180 / Math.PI]; }
      var p = en(0), q = en(1);
      return { en: en, q: q, d: 'M' + p[0] + ' ' + p[1] + 'A' + r + ' ' + r + ' 0 ' + (giro > Math.PI ? 1 : 0) + ' ' + (s > 0 ? 1 : 0) + ' ' + q[0] + ' ' + q[1] };
    }
    function dibujar() {
      var q = document.body.classList.contains('quieto'), amp = alto ? 3 : 8;
      for (var k in nodos) {
        var n = nodos[k], ox = 0, oy = 0;
        if (!q) {
          ox = Math.sin(t * .6 + n.ph) * amp; oy = Math.cos(t * .47 + n.ph * 1.4) * amp;
          if (raton && !arrastrando) { var dx = n.bx - raton.x, dy = n.by - raton.y, d = Math.hypot(dx, dy) || 1; if (d < 170 && d > n.r + 30) { ox += dx / d * (170 - d) * .22; oy += dy / d * (170 - d) * .22; } }
        }
        n.dx += (ox - n.dx) * .12; n.dy += (oy - n.dy) * .12; if (q) n.dx = n.dy = 0;
        n.x = n.bx + n.dx; n.y = n.by + n.dy; n.v *= .965;
        n.g.setAttribute('transform', 'translate(' + n.x.toFixed(1) + ' ' + n.y.toFixed(1) + ')');
      }
      for (k in vueltas) { var u = vueltas[k]; u.a = arco(u.d, u.m, u.h); }
      pulsos.forEach(function (p) {
        p.e.style.display = q ? 'none' : ''; if (q) return;
        var i = Math.floor(p.p) % p.r.length, f = p.p % 1, v = vueltas[p.r[i]], e = v.a.en(f * f * (3 - 2 * f));
        v.m.v = Math.max(v.m.v, Math.min(1, f * 2.4));
        p.e.setAttribute('cx', e[0]); p.e.setAttribute('cy', e[1]); p.e.setAttribute('class', 'pulso' + (v.g.classList.contains('apagado') ? ' apagado' : ''));
      });
      for (k in vueltas) {
        var w = vueltas[k], f = w.a.q; w.l.setAttribute('d', w.a.d);
        w.f.setAttribute('transform', 'translate(' + f[0] + ' ' + f[1] + ') rotate(' + f[2] + ')');
        var brillo = q ? 0 : w.m.v.toFixed(2); w.g.style.setProperty('--v', brillo); w.m.g.style.setProperty('--v', brillo); w.m.g.classList.toggle('viva', brillo > .35);
      }
    }
    function cuadro(ahora) {
      id = 0;
      if (!svg) return;
      var dt = Math.min(50, ahora - antes || 16) / 1000; antes = ahora;
      t += dt; pulsos.forEach(function (p, i) { p.p += dt / (1.7 + i * .6); });
      dibujar(); pedir();
    }
    function pedir() {
      if (id || !visible || document.body.classList.contains('pk') !== !!caja.closest('#pk')) return;
      if (document.body.classList.contains('quieto')) { if (svg) dibujar(); return; }
      id = requestAnimationFrame(cuadro);
    }
    caja.addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse' || !svg) return; raton = punto(e); });
    caja.addEventListener('pointerleave', function () { raton = null; });
    new ResizeObserver(function () { construir(); pedir(); }).observe(caja);
    new IntersectionObserver(function (e) { visible = e[e.length - 1].isIntersecting; pedir(); }).observe(caja);
    new MutationObserver(pedir).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    document.fonts.ready.then(function () { alto = null; construir(); pedir(); });
    return { enfocar: function (ids) { if (svg) enfocar(ids); } };
  }
  document.querySelectorAll('.ciclo').forEach(function (c) {
    var api = montar(c), sec = c.closest('.banda');
    // cada caja enciende en la red lo que explica
    if (sec) sec.querySelectorAll('[data-ciclo]').forEach(function (b) {
      b.addEventListener('pointerenter', function () { api.enfocar(b.dataset.ciclo.split(' ')); });
      b.addEventListener('pointerleave', function () { api.enfocar(null); });
    });
  });
})();
