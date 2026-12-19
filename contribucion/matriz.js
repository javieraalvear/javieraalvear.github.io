/* Matriz de contribución: red de la situación, la propuesta y la prueba (esquema del equipo, pizarra de la matriz).
   NODOS: id, [x, y], tipo, nombre, descripción, lado del texto, radio.
     tipo: situacion (situación que interesa), cambio (transformación valiosa), persona (personas y colectivos),
     respaldo (afirmación que necesita respaldo), prueba (prototipo y prueba), pregunta (pregunta abierta).
     Si el tipo lleva " vacio", el círculo va punteado (aspecto desconocido).
   LAZOS: desde, hasta, texto, estilo (doc: relación documentada, sup: supuesta por contrastar, duda: a comprender mejor,
     fuerte: recorrido principal), curva (cuánto se arquea; negativo hacia el otro lado).
   Los ocho puntos críticos toman nombre, descripción y segunda lectura del 03 Proceso (cartografia.js), para no repetir datos.
   Cada nodo se puede arrastrar; al pasar el mouse se encienden sus vínculos. */
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  var NODOS = [
    // contexto y núcleo del sistema
    ['tres4', [330, 110], 'respaldo', '3 de 4', 'estudiantes de 16 años o más usan IAG (OCDE, 2026)', 'izq'],
    ['q1', [590, 140], 'pregunta', '', '¿cómo se usa hoy la IAG en un encargo real?', 'der'],
    ['encargo', [520, 330], 'situacion', 'Encargo resumido', 'la IAG lo lee por el estudiante', 'izq'],
    ['docente', [180, 470], 'persona', 'Docente del taller', 've el resultado, no el recorrido', 'abajo'],
    ['situacion', [700, 480], 'situacion', 'Situación', 'En el taller, frente a un encargo, el estudiante pide a la IAG ideas de proyecto, referentes y posturas, entregando sin juicio.', 'abajo', 26],
    ['decide', [880, 320], 'persona', 'Quien decide', 'estudiante de Diseño', 'arriba'],
    ['plazos', [150, 640], 'situacion', 'Plazos y rúbrica', 'premian el acabado', 'abajo'],
    ['referentes', [520, 660], 'situacion', 'Referentes típicos y sin evaluación', 'lo probable reemplaza lo propio', 'izq'],
    ['sinrastro', [880, 660], 'situacion', 'Decisión sin rastro', 'nadie ve cómo ni por qué decide', 'der'],
    ['companeros', [150, 830], 'persona', 'Compañeros', 'comparten referentes', 'abajo'],
    ['defensa', [700, 880], 'situacion', 'Defensa frágil', 'Incapacidad de sostener decisiones que no tomó, ni argumentos que no comprende', 'izq'],
    // evidencia
    ['autoria', [960, 930], 'respaldo', 'Menos autoría', 'cuesta citar lo recién escrito (Kosmyna et al., 2025)', 'der'],
    ['fijacion', [380, 1040], 'respaldo', 'Fijación', 'menos ideas y menos variadas (Wadinambiarachchi et al., 2024)', 'izq'],
    ['parecidas', [620, 1120], 'respaldo', 'Ideas parecidas', 'más creatividad individual, menos diversidad (Doshi y Hauser, 2024)', 'izq'],
    ['taller', [860, 1130], 'respaldo vacio', 'Taller', 'propuestas escuetas y parecidas (observación docente)', 'abajo'],
    // propuesta
    ['escuela', [1110, 110], 'persona', 'Escuela', 'que no se delegue la capacidad cognitiva', 'izq'],
    ['datos', [1470, 150], 'persona vacio', 'Datos protegidos', 'Ley 21.719, vigente desde el 15-10-2027', 'der'],
    ['rastro', [1290, 360], 'cambio', 'De delegar a dejar rastro', 'que cada decisión quede registrada y se pueda defender', 'der', 26],
    ['iagext', [1060, 560], 'cambio vacio', 'IAG externa', 'no se prohíbe, se utiliza donde es necesario', 'izq'],
    ['q2', [1460, 540], 'pregunta', '', '¿cuánto registrar sin vigilar?', 'der'],
    ['mediag', [1290, 690], 'cambio', 'medIAG', 'plataforma de archivo, seguimiento y evidencia', 'der', 22],
    ['iag', [1130, 800], 'cambio', 'IAG', 'relaciona y pregunta; no diseña ni juzga', 'izq'],
    ['procedencia', [1480, 880], 'cambio', 'Procedencia visible', 'propio, docente, pares, fuente o IAG', 'der'],
    ['comite', [1330, 990], 'persona', 'Comité de ética', 'protocolo y consentimiento', 'der'],
    ['modelo', [1030, 1060], 'respaldo', 'Modelo abierto 8B', 'en una GPU de 12 GB, dentro de la escuela', 'der'],
    ['ti', [1200, 1140], 'persona', 'TI de la escuela', 'opera el servidor sin los autores', 'der'],
    // prototipo y prueba
    ['desarrollo', [1800, 720], 'prueba', 'Desarrollo del pensamiento crítico', '', 'abajo', 30],
    ['criterio', [1800, 370], 'cambio', 'Criterio de autoría', 'explica de dónde salió la decisión y cita su registro (nivel 3)', 'der'],
    ['prototipo', [2020, 210], 'prueba', 'Prototipo', '8 puntos críticos: Lectura entre líneas, Enmarque, Investigación, Ideación, representación, Decisión, Fundamentación. Foco en el punto de Investigación.', 'der', 26],
    ['q3', [1930, 920], 'pregunta', '', '¿se sostiene sin la herramienta?', 'der'],
    ['verificacion', [1640, 1110], 'persona', 'Verificación', 'Por etapas y en diversos avances de la carrera', 'izq'],
    ['juicio', [1880, 1100], 'persona', 'Juicio externo', '¿explica 4 de 5 decisiones?', 'abajo'],
    ['grupo', [2170, 1100], 'persona', 'Grupo de comparación', '10 a 12 estudiantes sin medIAG', 'abajo']
  ];
  // los ocho puntos críticos, en columna a la derecha
  var PUNTOS = ['1.2', '2.2', '2.3', '3.1', '3.2', '3.5', '4.1', '4.2'];
  var LAZOS = [
    ['tres4', 'encargo', 'normaliza', 'doc', .25],
    ['q1', 'encargo', '', 'duda', 0],
    ['docente', 'encargo', 'elogia', 'doc', -.2],
    ['encargo', 'situacion', 'guía', 'fuerte', 0],
    ['decide', 'situacion', 'decide en', 'doc', 0],
    ['decide', 'rastro', 'decide con registro', 'fuerte', -.05],
    ['situacion', 'rastro', 'transformaría', 'sup', .12],
    ['plazos', 'situacion', 'presionan', 'doc', -.15],
    ['companeros', 'referentes', 'contagian', 'sup', .3],
    ['referentes', 'sinrastro', 'se adopta sin registro', 'sup', 0],
    ['situacion', 'defensa', 'puede derivar en', 'sup', 0],
    ['fijacion', 'referentes', 'respalda', 'doc', -.1],
    ['parecidas', 'fijacion', 'se suma a', 'doc', .2],
    ['taller', 'parecidas', '¿ocurre igual en Chile?', 'sup', .2],
    ['autoria', 'defensa', '', 'doc', -.25],
    ['escuela', 'rastro', '', 'doc', -.3],
    ['datos', 'rastro', 'limita', 'sup', .3],
    ['mediag', 'rastro', 'hace posible', 'doc', 0],
    ['iagext', 'mediag', '', 'sup', -.2],
    ['q2', 'mediag', '', 'duda', 0],
    ['iag', 'mediag', 'se integra en', 'doc', -.25],
    ['procedencia', 'mediag', 'se registra en', 'doc', .1],
    ['comite', 'procedencia', '', 'doc', -.3],
    ['modelo', 'iag', '', 'doc', -.25],
    ['ti', 'modelo', 'mantiene', 'doc', .15],
    ['mediag', 'desarrollo', 'se vuelve', 'doc', -.3],
    ['desarrollo', 'criterio', 'se examina como', 'doc', 0],
    ['criterio', 'prototipo', 'orienta', 'doc', -.2],
    ['prototipo', 'p2.3', 'considera', 'doc', .2],
    ['desarrollo', 'verificacion', 'se verifica con', 'doc', -.15],
    ['desarrollo', 'juicio', 'se valida con', 'doc', .15],
    ['juicio', 'grupo', 'frente a', 'doc', 0],
    ['q3', 'desarrollo', '', 'duda', 0]
  ];
  var ZONAS = [['Contexto', 70, 250], ['Núcleo del sistema', 700, 205], ['Evidencia', 70, 1230], ['Propuesta', 1290, 290], ['Prototipo y prueba', 1800, 60]];
  // orden de lectura: cada paso enciende sus nodos; el número va en el esquema, en [x, y]
  var ORDEN = [
    ['Contexto', ['tres4', 'q1', 'encargo', 'docente', 'plazos', 'companeros'], [440, 70]],
    ['Situación', ['situacion', 'decide', 'encargo'], [585, 420]],
    ['Consecuencias', ['referentes', 'sinrastro', 'defensa', 'situacion'], [440, 740]],
    ['Evidencia', ['fijacion', 'parecidas', 'autoria', 'taller'], [300, 1110]],
    ['Transformación', ['rastro', 'escuela', 'datos', 'decide', 'situacion'], [1290, 225]],
    ['medIAG', ['mediag', 'iag', 'iagext', 'procedencia', 'q2', 'modelo', 'comite', 'ti'], [1200, 650]],
    ['Prototipo', ['desarrollo', 'criterio', 'prototipo', 'mediag', 'p1.2', 'p2.2', 'p2.3', 'p3.1', 'p3.2', 'p3.5', 'p4.1', 'p4.2'], [1720, 290]],
    ['Prueba', ['desarrollo', 'verificacion', 'juicio', 'grupo', 'q3'], [1560, 1050]]
  ];
  var NUCLEO = { x: 700, y: 480, r: 255 };
  var VISTA = '20 30 2620 1230';

  function el(tag, at, padre) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); if (padre) padre.append(e); return e; }
  // la misma estrella de seis puntas del 03 Proceso: proceso cognitivo
  function estrella(padre, x, y) {
    var r = 7, d = '';
    for (var i = 0; i < 12; i++) { var a = -Math.PI / 2 + i * Math.PI / 6, q = i % 2 ? r * .42 : r; d += (i ? 'L' : 'M') + (x + Math.cos(a) * q).toFixed(2) + ' ' + (y + Math.sin(a) * q).toFixed(2); }
    el('path', { d: d + 'Z', 'class': 'mz-estrella' }, padre);
  }
  function partir(t, n) {
    var out = [], l = '';
    t.split(' ').forEach(function (p) { if (l && (l + ' ' + p).length > n) { out.push(l); l = p; } else l = l ? l + ' ' + p : p; });
    if (l) out.push(l); return out;
  }
  // dibuja la forma de cada tipo, a escala r
  function forma(g, tipo, r) {
    var vacio = / vacio/.test(tipo), t = tipo.split(' ')[0], dash = vacio ? { 'stroke-dasharray': '5 5' } : {};
    function c(at) { var o = { r: r }; for (var k in dash) o[k] = dash[k]; for (k in at) o[k] = at[k]; return el('circle', o, g); }
    if (t === 'situacion') { c({ 'class': 'f-hueco' }); var d = r * .5; el('path', { 'class': 'f-cruz', d: 'M' + -d + ' ' + -d + 'L' + d + ' ' + d + 'M' + d + ' ' + -d + 'L' + -d + ' ' + d }, g); }
    else if (t === 'cambio') { c({ 'class': 'f-hueco' }); c({ r: r * .55, 'class': 'f-hueco' }); }
    else if (t === 'persona') c({ 'class': 'f-hueco' });
    else if (t === 'respaldo') { c({ 'class': 'f-hueco' }); el('path', { 'class': 'f-lleno', d: 'M0 ' + -r + 'A' + r + ' ' + r + ' 0 0 1 0 ' + r + 'Z' }, g); }
    else if (t === 'prueba') { c({ 'class': 'f-lleno' }); c({ r: r + 7, 'class': 'f-halo' }); }
    else if (t === 'pregunta') { c({ 'class': 'f-hueco' }); el('text', { 'class': 'f-q', 'text-anchor': 'middle', y: r * .42, 'font-size': r * 1.3 }, g).textContent = '?'; }
    else if (t === 'paso') c({ 'class': 'f-paso' });
  }
  var LEYENDA = [['situacion', 'Situación que interesa'], ['cambio', 'Transformación valiosa'], ['persona', 'Personas y colectivos'], ['respaldo', 'Afirmación que necesita respaldo'],
    ['prueba', 'Prototipo y prueba'], ['pregunta', 'Pregunta abierta'], ['persona vacio', 'Aspecto desconocido (vacío)']];
  var LINEAS = [['doc', 'Relación documentada'], ['sup', 'Relación supuesta, por contrastar'], ['duda', 'Relación a comprender mejor']];

  function montar(caja) {
    var svg = el('svg', { viewBox: VISTA, role: 'img', 'aria-labelledby': 'mz-t' + montar.n }, caja), n = montar.n++;
    var datos = window.procesoDatos || { PROCESO: [], LECTURA2: {} }, pasos = {};
    datos.PROCESO.forEach(function (e) { e[2].forEach(function (s) { pasos[s[0].split(' ')[0]] = s; }); });
    var nodos = {}, lazos = [], arrastrando = false;
    var titulo = el('title', { id: 'mz-t' + n }, svg);
    var gz = el('g', { 'class': 'mz-zonas' }, svg), gl = el('g', { 'class': 'mz-lazos' }, svg), gn = el('g', { 'class': 'mz-nodos' }, svg), gf = el('g', { 'class': 'mz-ficha' }, svg);
    el('circle', { 'class': 'mz-nucleo', cx: NUCLEO.x, cy: NUCLEO.y, r: NUCLEO.r }, gz);
    ZONAS.forEach(function (z) { el('text', { x: z[1], y: z[2], 'text-anchor': z[1] < 200 ? 'start' : 'middle', 'class': 'mz-zona' }, gz).textContent = z[0].toUpperCase(); });

    function nodo(id, x, y, tipo, nombre, desc, lado, r) {
      var g = el('g', { 'class': 'mz-n ' + tipo.replace(' vacio', '') + (r > 15 ? ' mayor' : ''), 'data-id': id, tabindex: 0 }, gn);
      forma(g, tipo, r);
      var tx = el('text', {}, g), fN = r > 15 ? 34 : 27, fD = 21, hueco = r + 12;
      var lineas = [], ancho = lado === 'abajo' || lado === 'arriba' ? 26 : 24;
      if (nombre) partir(nombre, r > 15 ? 18 : 22).forEach(function (l) { lineas.push([l, 'mz-nombre', fN]); });
      if (desc) partir(desc, tipo === 'pregunta' ? 26 : r > 15 && lado === 'der' ? 21 : ancho).forEach(function (l) { lineas.push([l, tipo === 'pregunta' ? 'mz-pregunta' : 'mz-desc', fD]); });
      var alto = lineas.reduce(function (a, l) { return a + l[2] * 1.18; }, 0), y0, x0, anc;
      if (lado === 'der') { x0 = hueco; anc = 'start'; y0 = -alto / 2; }
      else if (lado === 'izq') { x0 = -hueco; anc = 'end'; y0 = -alto / 2; }
      else if (lado === 'arriba') { x0 = 0; anc = 'middle'; y0 = -hueco - alto; }
      else { x0 = 0; anc = 'middle'; y0 = hueco; }
      tx.setAttribute('text-anchor', anc);
      var yy = y0;
      lineas.forEach(function (l) { yy += l[2] * 1.18; el('tspan', { x: x0, y: yy - l[2] * .28, 'class': l[1], 'font-size': l[2] }, tx).textContent = l[0]; });
      var b = tx.getBBox(), bx = Math.min(-r, b.x), by = Math.min(-r, b.y);
      el('rect', { 'class': 'mz-toque', x: bx - 6, y: by - 6, width: Math.max(r, b.x + b.width) - bx + 12, height: Math.max(r, b.y + b.height) - by + 12 }, g);
      var o = nodos[id] = { id: id, x: x, y: y, r: r, g: g, cerca: new Set([id]), nombre: nombre || desc, desc: desc };
      g.setAttribute('transform', 'translate(' + x + ' ' + y + ')');
      arrastrar(o);
      return o;
    }
    NODOS.forEach(function (d) { nodo(d[0], d[1][0], d[1][1], d[2], d[3], d[4], d[5], d[6] || (d[2] === 'pregunta' ? 12 : 13)); });
    // los ocho puntos críticos
    var yP = [240, 350, 460, 570, 680, 790, 900, 1010];
    PUNTOS.forEach(function (k, i) {
      var s = pasos[k]; if (!s) return;
      var o = nodo('p' + k, 2340, yP[i], 'paso', s[0], s[1], 'der', 9);
      o.paso = k; o.g.classList.add('mz-punto');
      LAZOS.push(['desarrollo', 'p' + k, 'considera', 'doc', (i - 3.5) * -.025]);
    });

    LAZOS.forEach(function (l) {
      var a = nodos[l[0]], b = nodos[l[1]]; if (!a || !b) return;
      var g = el('g', { 'class': 'mz-l ' + l[3] }, gl), i = lazos.length;
      var o = { a: a, b: b, c: l[4], g: g, p: el('path', { 'class': 'mz-trazo' }, g), f: el('path', { 'class': 'mz-punta', d: 'M-11 -5.5L0 0L-11 5.5' }, g) };
      if (l[2]) { o.guia = el('path', { id: 'mz' + n + 'g' + i, 'class': 'mz-guia' }, g); var t = el('text', { 'class': 'mz-rotulo', dy: -7 }, g); o.tp = el('textPath', { href: '#mz' + n + 'g' + i, startOffset: '50%', 'text-anchor': 'middle' }, t); o.tp.textContent = l[2]; }
      a.cerca.add(b.id); b.cerca.add(a.id); lazos.push(o);
    });
    // números del orden de lectura
    var go = el('g', { 'class': 'mz-orden-n' }, svg), marcasOrden = ORDEN.map(function (o, i) {
      var g = el('g', { transform: 'translate(' + o[2][0] + ' ' + o[2][1] + ')', 'class': 'mz-num' }, go);
      el('circle', { r: 24 }, g); el('text', { 'text-anchor': 'middle', y: 10, 'font-size': 28 }, g).textContent = i + 1;
      return g;
    });
    var actual = -1, botones = [];
    function paso(i) {
      actual = i;
      svg.classList.toggle('con-orden', i >= 0);
      var ver = i >= 0 ? new Set(ORDEN[i][1]) : null;
      for (var k in nodos) nodos[k].g.classList.toggle('apagado', !!ver && !ver.has(k));
      lazos.forEach(function (o) { o.g.classList.toggle('apagado', !!ver && !(ver.has(o.a.id) && ver.has(o.b.id))); });
      marcasOrden.forEach(function (g, j) { g.classList.toggle('activo', j === i); g.classList.toggle('leido', i >= 0 && j < i); });
      botones.forEach(function (b, j) { b.setAttribute('aria-pressed', j === i); });
      if (i >= 0 && caja.scrollWidth > caja.clientWidth + 4) { var m = svg.getScreenCTM(); if (m) caja.scrollTo({ left: Math.max(0, caja.scrollLeft + (ORDEN[i][2][0] * m.a + m.e) - caja.getBoundingClientRect().left - 30), behavior: 'smooth' }); }
    }
    var nav = document.createElement('ol'); nav.className = 'mz-orden'; nav.setAttribute('aria-label', 'Orden de lectura');
    ORDEN.forEach(function (o, i) {
      var li = document.createElement('li'), b = document.createElement('button'); b.type = 'button';
      b.innerHTML = '<span>' + (i + 1) + '</span> ' + o[0]; b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () { paso(actual === i ? -1 : i); });
      li.append(b); nav.append(li); botones.push(b);
    });
    var todo = document.createElement('li'), bt = document.createElement('button'); bt.type = 'button'; bt.className = 'mz-todo'; bt.textContent = 'Ver todo';
    bt.addEventListener('click', function () { paso(-1); }); todo.append(bt); nav.append(todo);
    caja.before(nav);
    marcasOrden.forEach(function (g, i) { g.addEventListener('click', function () { paso(actual === i ? -1 : i); }); });

    // texto para lectores de pantalla
    titulo.textContent = 'Matriz de contribución. ' + LAZOS.filter(function (l) { return nodos[l[0]] && nodos[l[1]]; }).map(function (l) { return nodos[l[0]].nombre + (l[2] ? ' ' + l[2] + ' ' : ' → ') + nodos[l[1]].nombre; }).join('. ') + '.';

    function trazar(o) {
      var a = o.a, b = o.b, dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
      var mx = (a.x + b.x) / 2 - uy * L * o.c, my = (a.y + b.y) / 2 + ux * L * o.c;
      // salir y llegar por el borde de cada círculo, en la dirección del punto de control
      function borde(p, q, m) { var ex = m.x - p.x, ey = m.y - p.y, d = Math.hypot(ex, ey) || 1; return { x: p.x + ex / d * (p.r + (p.r > 15 ? 12 : 6) + q), y: p.y + ey / d * (p.r + (p.r > 15 ? 12 : 6) + q) }; }
      var s = borde(a, 0, { x: mx, y: my }), e = borde(b, 4, { x: mx, y: my });
      o.p.setAttribute('d', 'M' + s.x.toFixed(1) + ' ' + s.y.toFixed(1) + 'Q' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + e.x.toFixed(1) + ' ' + e.y.toFixed(1));
      var ang = Math.atan2(e.y - my, e.x - mx) * 180 / Math.PI;
      o.f.setAttribute('transform', 'translate(' + e.x.toFixed(1) + ' ' + e.y.toFixed(1) + ') rotate(' + ang.toFixed(1) + ')');
      // el rótulo se lee siempre de izquierda a derecha
      if (o.guia) o.guia.setAttribute('d', s.x <= e.x ? 'M' + s.x + ' ' + s.y + 'Q' + mx + ' ' + my + ' ' + e.x + ' ' + e.y : 'M' + e.x + ' ' + e.y + 'Q' + mx + ' ' + my + ' ' + s.x + ' ' + s.y);
    }
    function trazarTodo(id) { lazos.forEach(function (o) { if (!id || o.a.id === id || o.b.id === id) trazar(o); }); }
    trazarTodo();

    function enfocar(id) {
      if (!id && actual >= 0) { ficha(null); return paso(actual); }
      svg.classList.toggle('con-foco', !!id);
      var ver = id ? nodos[id].cerca : null;
      for (var k in nodos) nodos[k].g.classList.toggle('apagado', !!id && !ver.has(k));
      lazos.forEach(function (o) { o.g.classList.toggle('apagado', !!id && o.a.id !== id && o.b.id !== id); });
      ficha(id && nodos[id].paso ? nodos[id] : null);
    }
    // ficha de un punto crítico: proceso cognitivo y segunda lectura, como en el 03 Proceso
    function ficha(o) {
      gf.textContent = ''; if (!o) return;
      var s = pasos[o.paso], l2 = datos.LECTURA2[o.paso], lin = [];
      lin.push([s[2], 'mz-f-pc']);
      if (l2) { partir(l2[0], 34).forEach(function (t) { lin.push([t, 'mz-f-op']); }); l2[1].forEach(function (x) { partir(x[0], 34).forEach(function (t) { lin.push([t, 'mz-f-lit']); }); lin.push(['(' + x[1] + ')', 'mz-f-lit']); }); }
      var W = 430, H = lin.length * 27 + 30, x = o.x - W - 30, y = Math.min(o.y - 20, 1190 - H);
      el('rect', { x: x, y: y, width: W, height: H, rx: 6 }, gf);
      var t = el('text', {}, gf);
      lin.forEach(function (li, i) { el('tspan', { x: x + (i ? 20 : 40), y: y + 36 + i * 27, 'class': li[1] }, t).textContent = li[0]; });
      estrella(gf, x + 27, y + 29);
    }
    function punto(e) { var m = svg.getScreenCTM().inverse(); return { x: e.clientX * m.a + m.e, y: e.clientY * m.d + m.f }; }
    function arrastrar(o) {
      var toma = null, movido = false;
      o.g.addEventListener('pointerenter', function () { if (!arrastrando) enfocar(o.id); });
      o.g.addEventListener('pointerleave', function () { if (!arrastrando) enfocar(null); });
      o.g.addEventListener('focus', function () { enfocar(o.id); });
      o.g.addEventListener('blur', function () { enfocar(null); });
      o.g.addEventListener('pointerdown', function (e) {
        var p = punto(e); toma = { x: p.x - o.x, y: p.y - o.y }; movido = false; arrastrando = true;
        o.g.setPointerCapture(e.pointerId); o.g.classList.add('tomado'); enfocar(o.id); e.preventDefault();
      });
      o.g.addEventListener('pointermove', function (e) {
        if (!toma) return;
        var p = punto(e), v = svg.viewBox.baseVal; movido = true;
        o.x = Math.max(v.x + o.r, Math.min(v.x + v.width - o.r, p.x - toma.x)); o.y = Math.max(v.y + o.r, Math.min(v.y + v.height - o.r, p.y - toma.y));
        o.g.setAttribute('transform', 'translate(' + o.x.toFixed(1) + ' ' + o.y.toFixed(1) + ')'); trazarTodo(o.id);
        if (o.paso) ficha(o);
      });
      ['pointerup', 'pointercancel'].forEach(function (ev) { o.g.addEventListener(ev, function (e) {
        toma = null; arrastrando = false; o.g.classList.remove('tomado');
        if (e.pointerType === 'mouse') return; // con el dedo la ficha queda abierta hasta tocar otro lugar
        if (movido) enfocar(null);
      }); });
    }
    svg.addEventListener('pointerdown', function (e) { if (!e.target.closest('.mz-n, .mz-num')) enfocar(null); });
  }
  montar.n = 0;

  // leyenda, una sola vez por esquema, con las mismas formas
  function leyenda(caja) {
    var ul = document.createElement('ul'); ul.className = 'mz-leyenda';
    LEYENDA.forEach(function (l) {
      var li = document.createElement('li'), s = el('svg', { viewBox: '-14 -14 28 28', 'aria-hidden': 'true', 'class': 'mz-n ' + l[0].split(' ')[0] });
      forma(s, l[0], l[0] === 'pregunta' ? 9 : 8); li.append(s, l[1]); ul.append(li);
    });
    LINEAS.forEach(function (l) {
      var li = document.createElement('li'), s = el('svg', { viewBox: '0 -8 34 16', 'aria-hidden': 'true', 'class': 'mz-l ' + l[0] });
      el('path', { 'class': 'mz-trazo', d: 'M1 0H33' }, s); li.append(s, l[1]); ul.append(li);
    });
    caja.before(ul);
  }
  document.querySelectorAll('.red-matriz').forEach(function (c) {
    montar(c); if (!c.closest('#pk')) leyenda(c);
  });
})();
