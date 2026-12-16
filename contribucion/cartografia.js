/* Cartografía por capas (medIAG) — versión interactiva.
   Las capas aparecen según el .paso[data-paso] que se está leyendo.
   Coordenadas x, y de cada nodo: de -1 a 1 respecto del centro de su plano. */
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  var seccion = document.querySelector('.capas');
  var escena = document.querySelector('.carto');
  var mapa = document.querySelector('.panel-carto');
  if (!seccion || !escena) return;
  var svg = escena.querySelector('svg');
  function quieto() { return document.body.classList.contains('quieto'); }
  var pasos = Array.from(seccion.querySelectorAll('.paso'));
  var items = Array.from(seccion.querySelectorAll('[data-nodo]'));
  var celular = window.matchMedia('(max-width: 900px)');

  var TINTA = '#efefeb';
  // postura de cada universidad ante la IAG: lleno reguladora, doble promotora, cruz prohibitiva, medio promotora y punitiva, hueco no vigente
  var ETAPAS = [[-0.56, -0.02, 'Comprensión', 'del encargo', 3], [-0.2, -0.3, 'Enmarcar', 'e investigar', 4], [0.17, 0.04, 'Idear, prototipar', 'y testear', 6], [0.54, 0.22, 'Fundamentar', 'y comunicar', 4]];
  function etapas(pre, forma) {
    return ETAPAS.map(function (e, i) { return { id: pre + (i + 1), x: e[0], y: e[1], forma: forma, texto: ['0' + (i + 1) + ' ' + e[2], e[3]], sub: e[4] }; });
  }
  var CAPAS = [
    { nombre: '01 Actores', nodos: [
      { id: 'escuela', x: -0.05, y: -0.5, forma: 'lleno', texto: ['Escuela'] },
      { id: 'docente', x: -0.46, y: -0.14, forma: 'lleno', texto: ['Docente'] },
      { id: 'estudiante', x: -0.35, y: 0.3, forma: 'lleno', texto: ['Estudiante'] },
      { id: 'comite', x: 0.38, y: -0.3, forma: 'lleno', texto: ['Comité de ética'] },
      { id: 'ti', x: 0.55, y: 0.1, forma: 'lleno', texto: ['TI'] },
      { id: 'comision', x: 0.1, y: 0.55, forma: 'lleno', texto: ['Comisión'] }] },
    { nombre: '02 Marco institucional', nodos: [
      { id: 'uch', x: -0.15, y: -0.62, forma: 'lleno', texto: ['UCH · UTEM · UV'] },
      { id: 'pucv', x: 0.36, y: -0.42, forma: 'lleno', texto: ['PUCV'] },
      { id: 'utfsm', x: 0.62, y: -0.16, forma: 'doble', texto: ['UTFSM'] },
      { id: 'puc', x: 0.66, y: 0.16, forma: 'cruz', texto: ['PUC'] },
      { id: 'uai', x: 0.2, y: 0.6, forma: 'medio', texto: ['UAI'] },
      { id: 'udd', x: -0.13, y: 0.55, forma: 'medio', texto: ['UDD'], anillo: true },
      { id: 'uct', x: -0.5, y: 0.24, forma: 'hueco', texto: ['UCT'] },
      { id: 'utal', x: -0.66, y: -0.08, forma: 'hueco', texto: ['UTAL'] },
      { id: 'ubb', x: -0.42, y: -0.36, forma: 'hueco', texto: ['UBB'] },
      { id: 'udp', x: -0.28, y: -0.04, forma: 'hueco', texto: ['UDP'] }] },
    { nombre: '03 Proceso', nodos: etapas('p', 'lleno') },
    { nombre: '04 Papel de la IAG', nodos: etapas('i', 'hueco') },
    { nombre: '05 Decisión humana', nodos: etapas('d', 'cubo') }
  ];
  // [desde, hasta, punteada]
  var LAZOS = [
    ['estudiante', 'p1'], ['estudiante', 'p2'], ['estudiante', 'p3'], ['estudiante', 'p4'],
    ['docente', 'p2'], ['docente', 'p4'],
    ['escuela', 'udd'], ['escuela', 'p1'], ['udd', 'p1', 1],
    ['ti', 'udd', 1], ['ti', 'i3', 1], ['comite', 'i3', 1], ['comision', 'd4', 1]
  ];
  // altura de cada plano (01 a 05) en cada paso
  var ALTURAS = [null, [560], [760, 400], [850, 720, 350], [900, 790, 680, 310], [935, 835, 735, 635, 285], [945, 795, 645, 495, 345]];
  var CX = 500, RX = 465, RY = 172, FUERA = -80;

  function el(tag, attrs, padre) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (padre) padre.append(e);
    return e;
  }

  var nodos = {}, capas = [], lazos = [], conos = [];
  CAPAS.forEach(function (c, i) {
    var g = el('g', { 'class': 'capa' }, svg);
    el('path', { 'class': 'plano', d: 'M' + (CX - RX) + ' 0L' + CX + ' ' + -RY + 'L' + (CX + RX) + ' 0L' + CX + ' ' + RY + 'Z' }, g);
    var d = '';
    for (var t = -0.75; t < 1; t += 0.25) {
      d += 'M' + (CX + RX * (t - 1) / 2) + ' ' + RY * (t + 1) / 2 + 'L' + (CX + RX * (t + 1) / 2) + ' ' + RY * (t - 1) / 2;
      d += 'M' + (CX + RX * (t - 1) / 2) + ' ' + -RY * (t + 1) / 2 + 'L' + (CX + RX * (t + 1) / 2) + ' ' + -RY * (t - 1) / 2;
    }
    el('path', { 'class': 'grilla', d: d }, g);
    if (i === 1) {
      var ejes = el('g', { 'class': 'ejes' }, g);
      [['Bien común', -1, -1, 'end'], ['Normativo', 1, -1, 'start'], ['Autónomo', -1, 1, 'end'], ['Valor de mercado', 1, 1, 'start']].forEach(function (e) {
        el('text', { x: CX + e[1] * RX * 0.56, y: e[2] * RY * 0.6 + 5, 'text-anchor': e[3] }, ejes).textContent = e[0];
      });
      var v = el('g', { 'class': 'vacio nodo' }, g);
      el('rect', { x: CX - 45, y: -32, width: 250, height: 62 }, v);
      ['Vacío: el trabajo', 'proyectual no se distingue'].forEach(function (l, j) { el('text', { x: CX + 80, y: -6 + j * 21, 'text-anchor': 'middle' }, v).textContent = l; });
      registrar({ id: 'vacio', x: 0.17, y: 0 }, v, i);
    }
    c.nodos.forEach(function (n) {
      var x = CX + n.x * RX, y = n.y * RY, ng = el('g', { 'class': 'nodo' }, g);
      if (n.sub && i === 2) for (var s = 0; s < n.sub; s++) {
        var a = Math.PI * (0.08 + 0.84 * s / (n.sub - 1));
        el('circle', { cx: x + Math.cos(a) * 34, cy: y + Math.sin(a) * 20, r: 4, fill: TINTA }, ng);
      }
      if (n.anillo) el('circle', { cx: x, cy: y, r: 16, fill: 'none', stroke: TINTA }, ng);
      if (i === 4) cubo(ng, x, y, 13);
      else marca(ng, x, y, n.forma);
      var tx = el('text', { x: x, y: y - 21 - (n.texto.length - 1) * 21, 'text-anchor': 'middle' }, ng);
      n.texto.forEach(function (l, j) { el('tspan', { x: x, dy: j ? 21 : 0 }, tx).textContent = l; });
      el('circle', { cx: x, cy: y, r: 26, fill: 'transparent' }, ng);
      registrar(n, ng, i);
    });
    var nombre = el('text', { 'class': 'capa__nombre', x: 12, y: -66 });
    nombre.textContent = c.nombre;
    capas.push({ g: g, nombre: nombre, y: FUERA, o: 0 });
  });
  function marca(g, x, y, forma) {
    var hueco = forma === 'hueco';
    el('circle', { cx: x, cy: y, r: 10, fill: forma === 'lleno' ? TINTA : '#000', stroke: TINTA, 'stroke-width': 1.5, 'stroke-dasharray': hueco ? '3 3' : 'none' }, g);
    if (forma === 'cruz') el('path', { d: 'M' + (x - 7) + ' ' + (y - 7) + 'l14 14m0 -14l-14 14', stroke: TINTA, 'stroke-width': 1.5 }, g);
    if (forma === 'doble') el('circle', { cx: x, cy: y, r: 4.5, fill: TINTA }, g);
    if (forma === 'medio') el('path', { d: 'M' + x + ' ' + (y - 10) + 'a10 10 0 0 0 0 20z', fill: TINTA }, g);
  }
  function cubo(g, x, y, s) {
    el('path', { d: 'M' + x + ' ' + (y - s) + 'l' + s + ' ' + s * 0.5 + 'l' + -s + ' ' + s * 0.5 + 'l' + -s + ' ' + -s * 0.5 + 'z', fill: TINTA }, g);
    el('path', { d: 'M' + (x - s) + ' ' + (y - s * 0.5) + 'l' + s + ' ' + s * 0.5 + 'v' + s + 'l' + -s + ' ' + -s * 0.5 + 'z', fill: '#8f8f8a' }, g);
    el('path', { d: 'M' + (x + s) + ' ' + (y - s * 0.5) + 'l' + -s + ' ' + s * 0.5 + 'v' + s + 'l' + s + ' ' + -s * 0.5 + 'z', fill: '#4a4a46' }, g);
  }
  function registrar(n, g, capa) {
    nodos[n.id] = { x: CX + n.x * RX, y: n.y * RY, g: g, capa: capa };
    g.dataset.id = n.id;
    g.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') resaltar(n.id); });
    g.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') resaltar(fijo); });
    g.addEventListener('click', function () { fijar(n.id); });
  }

  var gLazos = el('g', { 'class': 'lazos' }, svg);
  LAZOS.forEach(function (l) {
    var i = lazos.length, p = el('path', { id: 'lazo' + i, 'stroke-dasharray': l[2] ? '4 5' : 'none' }, gLazos);
    // un paquete recorre cada vínculo
    var pk = el('circle', { 'class': 'paquete', r: 4 }, gLazos);
    el('mpath', { href: '#lazo' + i }, el('animateMotion', { dur: 2.6 + (i % 5) * 0.5 + 's', begin: -i * 0.7 + 's', repeatCount: 'indefinite' }, pk));
    lazos.push({ a: l[0], b: l[1], p: p, pk: pk });
  });
  for (var k = 1; k <= 4; k++) conos.push({ a: 'i' + k, b: 'p' + k, p: el('path', { 'class': 'cono' }, gLazos) });
  var haz = el('path', { 'class': 'cono' }, gLazos);
  capas.forEach(function (c) { svg.append(c.nombre); }); // los nombres van encima de todos los planos
  var nucleo = el('g', { 'class': 'nucleo' }, svg);
  cubo(nucleo, CX, 84, 24);
  el('text', { x: CX + 44, y: 92 }, nucleo).textContent = 'Núcleo de la tesis';

  var paso = 0, fijo = null, nuc = 0, anim = 0;

  function pos(id) { var n = nodos[id]; return { x: n.x, y: n.y + capas[n.capa].y, o: capas[n.capa].o }; }
  function pintar() {
    capas.forEach(function (c) { c.g.setAttribute('transform', 'translate(0 ' + c.y + ')'); c.nombre.setAttribute('transform', 'translate(0 ' + c.y + ')'); c.g.style.opacity = c.nombre.style.opacity = c.o; c.g.style.visibility = c.o < 0.02 ? 'hidden' : ''; });
    lazos.forEach(function (l) {
      var a = pos(l.a), b = pos(l.b), m = (a.y + b.y) / 2;
      l.p.setAttribute('d', 'M' + a.x + ' ' + a.y + 'C' + a.x + ' ' + m + ' ' + b.x + ' ' + m + ' ' + b.x + ' ' + b.y);
      l.p.style.setProperty('--o', Math.min(a.o, b.o));
      l.pk.style.setProperty('--o', Math.min(a.o, b.o));
    });
    conos.forEach(function (c) {
      var a = pos(c.a), b = pos(c.b);
      c.p.setAttribute('d', 'M' + a.x + ' ' + a.y + 'L' + (b.x + 34) + ' ' + (b.y + 5) + 'L' + (b.x - 34) + ' ' + (b.y + 5) + 'Z');
      c.p.style.setProperty('--o', a.o);
    });
    haz.setAttribute('d', 'M' + CX + ' 96' + [1, 2, 3, 4].map(function (i) { var p = pos('d' + i); return 'L' + p.x + ' ' + p.y; }).join('') + 'Z');
    haz.style.setProperty('--o', nuc);
    nucleo.style.opacity = nuc;
  }

  function irAPaso(n) {
    if (n === paso) return;
    paso = n; fijar(null);
    var alt = ALTURAS[Math.min(n, 6)];
    capas.forEach(function (c, i) {
      c.y0 = c.y; c.o0 = c.o;
      c.y1 = i < alt.length ? alt[i] : FUERA;
      c.o1 = i < alt.length ? 1 : 0;
      c.g.classList.toggle('activa', i === n - 1);
      c.nombre.classList.toggle('nombre-activo', i === n - 1);
    });
    svg.classList.toggle('completa', n >= 6);
    var n0 = nuc, n1 = n >= 6 ? 1 : 0, t0 = performance.now(), dur = quieto() ? 1 : 750;
    cancelAnimationFrame(anim);
    (function cuadro(t) {
      var p = Math.max(0, Math.min(1, (t - t0) / dur)), e = 1 - Math.pow(1 - p, 4);
      capas.forEach(function (c) { c.y = c.y0 + (c.y1 - c.y0) * e; c.o = c.o0 + (c.o1 - c.o0) * e; });
      nuc = n0 + (n1 - n0) * e;
      pintar();
      if (p < 1) anim = requestAnimationFrame(cuadro);
    })(quieto() ? t0 + 1 : t0);
  }

  function resaltar(id) {
    var rel = new Set(id ? [id] : []);
    lazos.concat(conos).forEach(function (l) {
      var si = l.a === id || l.b === id;
      if (si) { rel.add(l.a); rel.add(l.b); }
      l.p.classList.toggle('resalta', si);
      if (l.pk) l.pk.classList.toggle('resalta', si);
    });
    svg.classList.toggle('con-foco', !!id);
    for (var k in nodos) nodos[k].g.classList.toggle('resalta', rel.has(k));
    items.forEach(function (i) { i.classList.toggle('resalta', i.dataset.nodo === id); });
  }
  function fijar(id) {
    fijo = id === fijo ? null : id;
    items.forEach(function (i) { i.setAttribute('aria-pressed', i.dataset.nodo === fijo && !!fijo); });
    resaltar(fijo);
  }
  items.forEach(function (b) {
    b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') resaltar(b.dataset.nodo); });
    b.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') resaltar(fijo); });
    b.addEventListener('click', function () { fijar(b.dataset.nodo); });
  });

  // escritorio: la escena vive en el panel derecho. Celular: queda fija sobre los pasos.
  function ubicar() {
    if (prestada) return;
    if (celular.matches) seccion.querySelector('.capas__cuerpo').prepend(escena); else mapa.append(escena);
    leer();
  }
  var pedido = 0, prestada = false;
  function leer() {
    pedido = 0;
    if (prestada) return;
    var linea = innerHeight * (celular.matches ? 0.82 : 0.6), n = 1;
    pasos.forEach(function (p) { if (p.getBoundingClientRect().top < linea) n = +p.dataset.paso; });
    irAPaso(n);
    pasos.forEach(function (p) { p.classList.toggle('leyendo', +p.dataset.paso === n); });
  }
  function pedir() { if (!pedido) pedido = requestAnimationFrame(leer); }
  window.addEventListener('scroll', pedir, { passive: true });
  window.addEventListener('resize', pedir);
  celular.addEventListener('change', ubicar);
  ubicar();
  // el pechakucha toma prestada la escena y la devuelve al salir
  window.cartografia = {
    prestar: function (n, destino) { prestada = true; destino.append(escena); irAPaso(n); },
    devolver: function () { if (prestada) { prestada = false; ubicar(); } }
  };
})();
