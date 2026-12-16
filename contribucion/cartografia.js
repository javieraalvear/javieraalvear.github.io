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
  // Marco institucional abierto de frente: x, y de cada universidad en porcentaje del plano, y lo que dice su norma
  var CUADRO = { x: 120, y: -440, w: 740, h: 890 };
  var FRENTE = {
    pucv: [37, 7, 'Plagio', 1], uch: [22, 19, 'UV: falta de integridad|académica', 1], ubb: [33, 33, 'Por verificar'],
    udp: [35, 62, 'No indica sanción'], utal: [17, 70, 'Por verificar'], uct: [23, 85, 'Por verificar'],
    puc: [70, 12, 'Fraude', 1], utfsm: [74, 31, '“Puede afectar la|integridad académica”', 1], uai: [70, 66, 'Infracción grave', 1], udd: [80, 83, 'Infracción académica|grave o reiterada', 1]
  };
  // quedan unidas las que comparten causal
  var GRUPOS = { aut: ['puc', 'uai', 'udd'], cit: ['uch', 'pucv', 'utfsm', 'udp'], ver: ['ubb', 'utal', 'uct'] };
  // los nombres van fuera de la cuadrícula, en el extremo de cada eje
  var EJES = [['Normativo', 490, -466, 'middle'], ['Autónomo', 490, 498, 'middle'], ['Bien|común', 104, -5, 'end'], ['Valor de|mercado', 876, -5, 'start']];

  function el(tag, attrs, padre) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (padre) padre.append(e);
    return e;
  }

  var marco, nodos = {}, capas = [], lazos = [], conos = [];
  CAPAS.forEach(function (c, i) {
    var g = el('g', { 'class': 'capa' }, svg);
    var plano = el('path', { 'class': 'plano', d: 'M' + (CX - RX) + ' 0L' + CX + ' ' + -RY + 'L' + (CX + RX) + ' 0L' + CX + ' ' + RY + 'Z' }, g);
    var d = '';
    for (var t = -0.75; t < 1; t += 0.25) {
      d += 'M' + (CX + RX * (t - 1) / 2) + ' ' + RY * (t + 1) / 2 + 'L' + (CX + RX * (t + 1) / 2) + ' ' + RY * (t - 1) / 2;
      d += 'M' + (CX + RX * (t - 1) / 2) + ' ' + -RY * (t + 1) / 2 + 'L' + (CX + RX * (t + 1) / 2) + ' ' + -RY * (t - 1) / 2;
    }
    var grilla = el('path', { 'class': 'grilla', d: d }, g);
    if (i === 1) {
      marco = { plano: plano, grilla: grilla, cuad: {}, hilos: [] };
      ['00', '10', '01', '11'].forEach(function (q) { // cuadrícula propia de cada cuadrante, que se enciende con sus universidades
        var x0 = CUADRO.x + +q[0] * CUADRO.w / 2, y0 = CUADRO.y + +q[1] * CUADRO.h / 2, d = '';
        for (var j = 1; j < 4; j++) d += 'M' + (x0 + j * CUADRO.w / 8) + ' ' + y0 + 'v' + CUADRO.h / 2 + 'M' + x0 + ' ' + (y0 + j * CUADRO.h / 8) + 'h' + CUADRO.w / 2;
        marco.cuad[q] = el('path', { 'class': 'cuadrante', d: d }, g);
      });
      marco.ejes = el('g', { 'class': 'ejes' }, g);
      el('path', { d: 'M' + (CUADRO.x + CUADRO.w / 2) + ' ' + CUADRO.y + 'v' + CUADRO.h + 'M' + CUADRO.x + ' ' + (CUADRO.y + CUADRO.h / 2) + 'h' + CUADRO.w }, marco.ejes);
      for (var gr in GRUPOS) GRUPOS[gr].slice(1).forEach(function (b, j) { marco.hilos.push({ a: GRUPOS[gr][j], b: b, p: el('path', { 'class': 'union union--' + gr }, g) }); });
      marco.rotulos = EJES.map(function (e) { var t = el('text', { x: e[1], y: e[2], 'text-anchor': e[3], 'class': 'eje-t' }, marco.ejes); e[0].split('|').forEach(function (l, j) { el('tspan', { x: e[1], y: e[2] + j * 42 }, t).textContent = l; }); return t; });
      var v = el('g', { 'class': 'vacio nodo' }, g);
      el('rect', { x: -140, y: -50, width: 280, height: 100 }, v);
      ['Vacío legal detectado,', 'no es aplicado a carreras', 'creativas proyectuales'].forEach(function (l, j) { el('text', { x: 0, y: -19 + j * 27, 'text-anchor': 'middle' }, v).textContent = l; });
      registrar({ id: 'vacio', x: 0.17, y: 0 }, v, i);
      nodos.vacio.g2 = [CUADRO.x + CUADRO.w / 2, CUADRO.y + CUADRO.h / 2];
    }
    c.nodos.forEach(function (n) {
      var fr = FRENTE[n.id], x = fr ? 0 : CX + n.x * RX, y = fr ? 0 : n.y * RY, ng = el('g', { 'class': 'nodo' }, g);
      if (n.sub && i === 2) for (var s = 0; s < n.sub; s++) {
        var a = Math.PI * (0.08 + 0.84 * s / (n.sub - 1));
        el('circle', { cx: x + Math.cos(a) * 34, cy: y + Math.sin(a) * 20, r: 4, fill: TINTA }, ng);
      }
      if (n.anillo) el('circle', { cx: x, cy: y, r: 16, fill: 'none', stroke: TINTA }, ng);
      if (i === 4) cubo(ng, x, y, 13);
      else marca(ng, x, y, n.forma);
      var tx = el('text', { x: x, y: y - 21 - (n.texto.length - 1) * 21, 'text-anchor': 'middle', 'class': fr ? 'uni-iso' : '' }, ng);
      n.texto.forEach(function (l, j) { el('tspan', { x: x, dy: j ? 21 : 0 }, tx).textContent = l; });
      el('circle', { cx: x, cy: y, r: 26, fill: 'transparent' }, ng);
      registrar(n, ng, i);
      if (fr) { // nombre y consecuencia, solo con la capa abierta
        var ab = el('g', { 'class': 'de-frente' }, ng), o = nodos[n.id];
        o.g2 = [CUADRO.x + fr[0] / 100 * CUADRO.w, CUADRO.y + fr[1] / 100 * CUADRO.h]; o.iso = tx; o.ab = ab; o.cuad = (fr[0] > 50 ? '1' : '0') + (fr[1] > 50 ? '1' : '0');
        el('text', { x: 0, y: 42, 'text-anchor': 'middle', 'class': 'uni-n' }, ab).textContent = n.texto[0];
        fr[2].split('|').forEach(function (l, j) { el('text', { x: 0, y: 66 + j * 22, 'text-anchor': 'middle', 'class': 'uni-c' + (fr[3] ? ' alerta' : '') }, ab).textContent = l; });
        if (fr[3]) el('circle', { r: 17, 'class': 'aro' }, ab);
      }
      var et = /^[pid](\d)$/.exec(n.id); if (et) { ng.classList.add('etapa'); ng.style.setProperty('--e', et[1]); ng.style.setProperty('--c', i); }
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
    nodos[n.id] = { x: CX + n.x * RX, y: n.y * RY, x1: CX + n.x * RX, y1: n.y * RY, g: g, capa: capa };
    g.dataset.id = n.id;
    g.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') resaltar(n.id); });
    g.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') resaltar(fijo || foco); });
    g.addEventListener('click', function () { fijar(n.id); });
  }

  var gLazos = el('g', { 'class': 'lazos' }, svg);
  LAZOS.forEach(function (l) {
    var i = lazos.length, p = el('path', { id: 'lazo' + i, 'stroke-dasharray': l[2] ? '4 5' : 'none' }, gLazos);
    // un paquete recorre cada vínculo
    var pk = el('circle', { 'class': 'paquete', r: 4 }, gLazos);
    el('mpath', { href: '#lazo' + i }, el('animateMotion', { dur: 9 + (i % 5) * 1.5 + 's', begin: -i * 2.3 + 's', repeatCount: 'indefinite' }, pk));
    lazos.push({ a: l[0], b: l[1], p: p, pk: pk });
  });
  for (var k = 1; k <= 4; k++) conos.push({ a: 'i' + k, b: 'p' + k, p: el('path', { 'class': 'cono etapa', style: '--e:' + k + ';--c:3' }, gLazos) });
  var haz = el('path', { 'class': 'cono' }, gLazos);
  capas.forEach(function (c) { svg.append(c.nombre); }); // los nombres van encima de todos los planos
  var nucleo = el('g', { 'class': 'nucleo' }, svg);
  cubo(nucleo, CX, 84, 24);
  el('text', { x: CX + 44, y: 92 }, nucleo).textContent = 'Núcleo de la tesis';

  // evidencia en torno al estudiante: aparece en el paso con data-foco="estudiante"
  var EVIDENCIA = [[60, 245, '3 de 4', 'usan IA generativa'], [275, 375, '60', 'menos ideas, menos variadas'], [585, 375, '54', 'menos autoría'], [735, 245, 'Taller', 'propuestas parecidas entre sí']];
  var gEv = el('g', { 'class': 'evid' }, capas[0].g), est = nodos.estudiante;
  EVIDENCIA.forEach(function (e, i) {
    var r = 9, g = el('g', { style: '--i:' + i }, gEv);
    el('path', { pathLength: 1, d: 'M' + est.x + ' ' + est.y + 'L' + e[0] + ' ' + e[1] }, g);
    el('circle', { cx: e[0], cy: e[1], r: r }, g);
    el('text', { x: e[0] + r + 10, y: e[1] + 20, 'class': 'evid__n' }, g).textContent = e[2];
    el('text', { x: e[0] + r + 12, y: e[1] + 48, 'class': 'evid__t' }, g).textContent = e[3];
  });
  el('circle', { 'class': 'evid__pulso', cx: est.x, cy: est.y, r: 22 }, gEv);
  capas[0].g.append(est.g); // el nodo queda sobre sus líneas

  var paso = 0, abierto = 0, foco = null, modo = null, fijo = null, nuc = 0, anim = 0;

  function pos(id) { var n = nodos[id]; return { x: n.x, y: n.y + capas[n.capa].y, o: capas[n.capa].o }; }
  // de la capa en perspectiva (0) al plano de frente (1)
  function abrir() {
    var e = abierto, q = CUADRO, M = function (a, b) { return a + (b - a) * e; };
    var A = [M(CX, q.x), M(-RY, q.y)], B = [M(CX + RX, q.x + q.w), M(0, q.y)], C = [M(CX, q.x + q.w), M(RY, q.y + q.h)], D = [M(CX - RX, q.x), M(0, q.y + q.h)];
    function en(u, v) { return [0, 1].map(function (j) { return ((A[j] * (1 - u) + B[j] * u) * (1 - v) + (D[j] * (1 - u) + C[j] * u) * v).toFixed(1); }).join(' '); }
    marco.plano.setAttribute('d', 'M' + A + 'L' + B + 'L' + C + 'L' + D + 'Z');
    for (var d = '', i = 1; i < 8; i++) d += 'M' + en(i / 8, 0) + 'L' + en(i / 8, 1) + 'M' + en(0, i / 8) + 'L' + en(1, i / 8);
    marco.grilla.setAttribute('d', d);
    Object.keys(FRENTE).concat('vacio').forEach(function (id) {
      var n = nodos[id]; n.x = M(n.x1, n.g2[0]); n.y = M(n.y1, n.g2[1]);
      n.g.setAttribute('transform', 'translate(' + n.x.toFixed(1) + ' ' + n.y.toFixed(1) + ')');
      if (n.iso) { n.iso.style.display = e > .4 ? 'none' : ''; n.ab.setAttribute('opacity', e); n.ab.style.display = e < .02 ? 'none' : ''; }
    });
    marco.hilos.forEach(function (h) { // arcos de circunferencia
      var a = nodos[h.a], b = nodos[h.b], r = Math.hypot(b.x - a.x, b.y - a.y) * .72;
      h.p.setAttribute('d', 'M' + a.x + ' ' + a.y + 'A' + r + ' ' + r + ' 0 0 1 ' + b.x + ' ' + b.y); h.p.setAttribute('opacity', e);
    });
    marco.ejes.style.display = e < .5 ? 'none' : ''; marco.plano.setAttribute('stroke-opacity', 1 - e); marco.plano.style.fillOpacity = .55 * (1 - e); marco.grilla.setAttribute('opacity', 1 - e);
    nodos.vacio.g.style.display = e < .4 ? 'none' : '';
  }
  function pintar() {
    abrir();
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
    var alt = n === 2.5 ? [1330, 565] : ALTURAS[Math.min(n, 6)], capa = Math.floor(n) - 1; // 2.5: marco institucional abierto de frente
    capas.forEach(function (c, i) {
      c.y0 = c.y; c.o0 = c.o;
      c.y1 = i < alt.length ? alt[i] : FUERA;
      c.o1 = i < alt.length && !(n === 2.5 && i === 0) ? 1 : 0;
      c.g.classList.toggle('activa', i === capa);
      c.nombre.classList.toggle('nombre-activo', i === capa);
    });
    svg.classList.toggle('completa', n >= 6);
    var n0 = nuc, n1 = n >= 6 ? 1 : 0, a0 = abierto, a1 = n === 2.5 ? 1 : 0, t0 = performance.now(), dur = quieto() ? 1 : a0 === a1 ? 750 : 1150;
    svg.classList.toggle('abierta', n === 2.5);
    cancelAnimationFrame(anim);
    (function cuadro(t) {
      var p = Math.max(0, Math.min(1, (t - t0) / dur)), e = 1 - Math.pow(1 - p, 4);
      capas.forEach(function (c) { c.y = c.y0 + (c.y1 - c.y0) * e; c.o = c.o0 + (c.o1 - c.o0) * e; });
      nuc = n0 + (n1 - n0) * e; abierto = a0 + (a1 - a0) * e;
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
    // en el plano abierto: se suman las que comparten causal y se enciende su cuadrante
    var cuad = id && nodos[id].cuad;
    for (var g in GRUPOS) if (GRUPOS[g].includes(id)) GRUPOS[g].forEach(function (u) { rel.add(u); });
    marco.hilos.forEach(function (h) { h.p.classList.toggle('resalta', !!id && rel.has(h.a) && rel.has(h.b)); });
    for (var q in marco.cuad) marco.cuad[q].classList.toggle('on', q === cuad);
    marco.rotulos.forEach(function (t, i) { t.classList.toggle('tenue', !!cuad && !(i < 2 ? (cuad[1] === '0') === (i === 0) : (cuad[0] === '0') === (i === 2))); });
    for (q in nodos) nodos[q].g.classList.toggle('actual', q === id);
    svg.classList.toggle('con-foco', !!id);
    for (var k in nodos) nodos[k].g.classList.toggle('resalta', rel.has(k));
    items.forEach(function (i) { i.classList.toggle('resalta', i.dataset.nodo === id); });
  }
  function fijar(id) {
    fijo = id === fijo ? null : id;
    items.forEach(function (i) { i.setAttribute('aria-pressed', i.dataset.nodo === fijo && !!fijo); });
    resaltar(fijo || foco);
  }
  function enfocar(m, id) {
    if (m === modo && id === foco) return;
    modo = m; foco = id;
    svg.classList.toggle('con-evidencia', m === 'estudiante'); svg.classList.toggle('con-riesgos', m === 'riesgos');
    fijo = null; fijar(null);
  }
  items.forEach(function (b) {
    b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') resaltar(b.dataset.nodo); });
    b.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') resaltar(fijo || foco); });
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
    var linea = innerHeight * (celular.matches ? 0.82 : 0.6), leido = pasos[0];
    pasos.forEach(function (p) { if (p.getBoundingClientRect().top < linea) leido = p; });
    irAPaso(+leido.dataset.paso); var m = leido.dataset.foco || null, id = m === 'estudiante' ? m : null;
    if (m === 'cuadrantes') leido.querySelectorAll('[data-uni]').forEach(function (b) { var r = b.getBoundingClientRect(), y = innerHeight * (celular.matches ? 0.68 : 0.5); if (r.top <= y && r.bottom + 2 > y) id = b.dataset.nodo; });
    enfocar(m, id);
    pasos.forEach(function (p) { p.classList.toggle('leyendo', p === leido); });
  }
  function pedir() { if (!pedido) pedido = requestAnimationFrame(leer); }
  window.addEventListener('scroll', pedir, { passive: true });
  window.addEventListener('resize', pedir);
  celular.addEventListener('change', ubicar);
  ubicar();
  // el pechakucha toma prestada la escena y la devuelve al salir
  window.cartografia = {
    prestar: function (n, destino) { prestada = true; destino.append(escena); irAPaso(n); enfocar(null, null); },
    devolver: function () { if (prestada) { prestada = false; ubicar(); } }
  };
})();
