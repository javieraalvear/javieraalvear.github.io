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
  var CUADRO = { x: 120, y: -440, w: 740, h: 830 };
  // [x, y, consecuencia, 1 si es sanción, postura y orientación de la escuela]
  var FRENTE = {
    pucv: [45, 5, 'Plagio', 1, 'Sin citar. Reguladora. Observación y poesía (Alberto Cruz).'],
    uch: [13, 17, 'UV: falta de integridad|académica', 1, 'UV: presentarlo como propio. UCH: debe declararse en tesis, no indica sanción. UTEM: reglamento en elaboración. Racionalismo e industria.'],
    ubb: [40, 29, 'Sin documento público|encontrado', 0, 'Materia situada (madera).'],
    udp: [40, 64, 'No indica sanción', 0, 'Recomienda citar; orienta a docentes. Crítica y cultura visual.'],
    utal: [12, 71, 'Sin documento público|encontrado', 0, 'Territorio / diseño local.'],
    uct: [23, 85, 'Sin documento público|encontrado', 0, 'Artesanía.'],
    puc: [68, 8, 'Fraude', 1, 'Prohibitiva. Diseño integral y estratégico.'],
    utfsm: [82, 25, '“Puede afectar la|integridad académica”', 1, 'Sin revisión propia ni declaración. Promotora. Tecnocientífica.'],
    uai: [70, 66, 'Infracción grave', 1, 'Promotora y punitiva. Tecnocientífica comercial.'],
    udd: [80, 83, 'Infracción académica|grave o reiterada', 1, 'Promotora y punitiva. Mercado e innovación.']
  };
  // quedan unidas las que comparten causal
  // 03 Proceso abierto de frente: etapas, pasos [nombre, qué es, proceso cognitivo, 1 si va destacado]
  var PROCESO = [
    ['Etapa 01', 'Comprensión del encargo', [['1.1 Leer el encargo', 'Requisitos, plazos y entregas', 'Comprensión y selección'], ['1.2 Leer entre líneas', 'Supuestos, intenciones, vacíos', 'Inferir, distinguir', 1], ['1.3 Fijar alcances', 'Límites y posibilidades', 'Priorizar y acotar']]],
    ['Etapa 02', 'Enmarcar e investigar', [['2.1 Problematizar', 'Establecer el problema central', 'Reestructurar'], ['2.2 Enmarcar', 'Tomar una postura', 'Razonamiento abductivo', 1], ['2.3 Investigar', 'Referentes, estudios, terreno', 'Buscar, evaluar, comparar', 1], ['2.4 Agrupar hallazgos', 'Lo que orienta la ideación', 'Categorizar y sintetizar']]],
    ['Etapa 03', 'Idear, prototipar y testear', [['3.1 Idear', 'Conceptos y alternativas', 'Pensamiento divergente, analogía', 1], ['3.2 Representar', 'Dibujar, esquematizar, modelar', 'Imaginación visual, reinterpretación', 1], ['3.3 Prototipar', 'Físico o digital', 'Pensamiento material'], ['3.4 Testear', 'Observar y contrastar', 'Comparar'], ['3.5 Decidir', 'Aciertos y desaciertos', 'Juicio', 1], ['3.6 Desarrollar', 'Propuesta final', 'Planificar y ajustar']]],
    ['Etapa 04', 'Fundamentar y comunicar', [['4.1 Fundamentar', 'Reconstrucción de razones', 'Recordar, ordenar, anticipar, especular'], ['4.2 Argumentar y comunicar', 'Defender un punto de vista', 'Explicar, prever', 1], ['4.3 Responder comentarios', 'Discutir, discernir y reabrir', 'Interpretar'], ['4.4 Reconocer lo aprendido', 'Aciertos y desaciertos', 'Reflexionar']]]
  ];
  // segunda lectura, solo en algunos pasos: [lo que abre el paso, [lo que dice la literatura, cita]...]
  var LECTURA2 = {
    '1.2': ['Espacio de divagación, creatividad y oportunidades no descritas', [['Principiantes atacan la solución de inmediato', 'Crismond y Adams, 2012']]],
    '2.2': ['Estudiante toma un camino propio, un punto de vista (perfectible o no)', []],
    '2.3': ['Estudiante puede observar contenido nuevo (textos, proyectos, ideas) y desarrollar su gusto, intención e interés', [['Menor carga mental', 'Stadler, 2024']]],
    '3.1': ['Punto crítico creativo', [['Convergencia de ideas', 'Anderson, 2024']]],
    '3.2': ['Espacio de expresión personal, donde da cuenta de sus propias falencias', [['Fijación en el resultado por imágenes con IA', 'Anderson, 2024'], ['Dibujo muestra consecuencias inesperadas', 'Schön y Wiggins, 1992']]],
    '3.5': ['Espacio de pensamiento crítico del proyecto, ponderar opciones y proponer una solución', [['Mayor confianza en IA, menor esfuerzo crítico', 'Lee, 2025']]],
    '4.1': ['Hilado de puntos y etapas del proceso', []],
    '4.2': ['Formulación discursiva', [['Mejora la redacción, pero no la ganancia de conocimiento ni menos la transferencia', 'Fan, 2025']]]
  };
  // además de bajar dentro de cada etapa: [desde, hasta, 1 si vuelve atrás]
  window.unisCarto = CAPAS[1].nodos.map(function (n) { return [n.id, n.texto[0]]; }); // el índice las une con la cartografía (conceptos.js)
  window.procesoDatos = { PROCESO: PROCESO, LECTURA2: LECTURA2 }; // también los usa la matriz de contribución (matriz.js)
  var SALTOS = [['1.2', '2.1'], ['2.3', '2.2', 1], ['3.4', '3.3', 1]];
  var LAMINA = { x: 0, y: -440, w: 1000, h: 885 };
  // qué capas del esquema se ven; el resto aparece al pasar el mouse por cada paso
  var VER = { desc: false, pc: false, lectura: false, vueltas: false, registro: false };
  var CAPAS_VER = [['desc', 'Descripción'], ['lectura', 'Segunda lectura'], ['vueltas', 'Iteraciones'], ['registro', 'Registro del proceso'], ['pc', 'Proceso cognitivo']];
  function partirUni(t, n) { var out = [], l = ''; t.split(' ').forEach(function (p) { if (l && (l + ' ' + p).length > n) { out.push(l); l = p; } else l = l ? l + ' ' + p : p; }); if (l) out.push(l); return out; }
  var GRUPOS = { aut: ['puc', 'uai', 'udd'], cit: ['uch', 'pucv', 'utfsm', 'udp'], ver: ['ubb', 'utal', 'uct'] };
  // los nombres van fuera de la cuadrícula, en el extremo de cada eje
  var EJES = [['Normativo', 490, -466, 'middle'], ['Autónomo', 490, 434, 'middle'], ['Bien|común', 104, -35, 'end'], ['Valor de|mercado', 876, -35, 'start']];

  function el(tag, attrs, padre) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (padre) padre.append(e);
    return e;
  }

  var marco, proceso, nodos = {}, capas = [], lazos = [], conos = [];
  CAPAS.forEach(function (c, i) {
    var g = el('g', { 'class': 'capa' }, svg);
    var plano = el('path', { 'class': 'plano', d: 'M' + (CX - RX) + ' 0L' + CX + ' ' + -RY + 'L' + (CX + RX) + ' 0L' + CX + ' ' + RY + 'Z' }, g);
    var d = '';
    for (var t = -0.75; t < 1; t += 0.25) {
      d += 'M' + (CX + RX * (t - 1) / 2) + ' ' + RY * (t + 1) / 2 + 'L' + (CX + RX * (t + 1) / 2) + ' ' + RY * (t - 1) / 2;
      d += 'M' + (CX + RX * (t - 1) / 2) + ' ' + -RY * (t + 1) / 2 + 'L' + (CX + RX * (t + 1) / 2) + ' ' + -RY * (t - 1) / 2;
    }
    var grilla = el('path', { 'class': 'grilla', d: d }, g);
    if (i === 2) proceso = construirProceso(g, plano, grilla);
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
      el('rect', { x: -140, y: -66, width: 280, height: 128 }, v);
      el('text', { x: 0, y: -34, 'text-anchor': 'middle', 'class': 'vacio-t' }, v).textContent = 'Vacío legal detectado';
      partirUni('Ninguna política distingue carreras proyectuales de otra producción académica.', 28).forEach(function (l, j) { el('text', { x: 0, y: -2 + j * 22, 'text-anchor': 'middle', 'class': 'vacio-d' }, v).textContent = l; });
      registrar({ id: 'vacio', x: 0.17, y: 0 }, v, i);
      nodos.vacio.g2 = [CUADRO.x + CUADRO.w / 2, CUADRO.y + CUADRO.h / 2];
    }
    c.nodos.forEach(function (n) {
      var fr = FRENTE[n.id], x = fr ? 0 : CX + n.x * RX, y = fr ? 0 : n.y * RY, ng = el('g', { 'class': 'nodo' }, g);
      if (n.sub && i === 2) for (var s = 0; s < n.sub; s++) {
        var a = Math.PI * (0.08 + 0.84 * s / (n.sub - 1));
        var dest = PROCESO[+n.id.slice(1) - 1][2][s][3]; // los pasos destacados van llenos
        el('circle', { cx: x + Math.cos(a) * 34, cy: y + Math.sin(a) * 20, r: 4, fill: dest ? TINTA : '#000', stroke: TINTA, 'stroke-width': 1 }, ng);
      }
      if (n.anillo) el('circle', { cx: x, cy: y, r: 16, fill: 'none', stroke: TINTA }, ng);
      if (i === 4) cubo(ng, x, y, 13);
      else marca(ng, x, y, n.forma);
      var tx = el('text', { x: x, y: y - 21 - (n.texto.length - 1) * 21, 'text-anchor': 'middle', 'class': fr ? 'uni-iso' : '' }, ng);
      n.texto.forEach(function (l, j) { el('tspan', { x: x, dy: j ? 21 : 0 }, tx).textContent = l; });
      el('circle', { cx: x, cy: y, r: 26, fill: 'transparent' }, ng);
      registrar(n, ng, i);
      if (fr) { // nombre, consecuencia y postura, solo con la capa abierta
        var ab = el('g', { 'class': 'de-frente' }, ng), o = nodos[n.id];
        o.g2 = [CUADRO.x + fr[0] / 100 * CUADRO.w, CUADRO.y + fr[1] / 100 * CUADRO.h]; o.iso = tx; o.ab = ab; o.cuad = (fr[0] > 50 ? '1' : '0') + (fr[1] > 50 ? '1' : '0');
        el('text', { x: 0, y: 42, 'text-anchor': 'middle', 'class': 'uni-n' }, ab).textContent = n.texto[0];
        var yc = 66; fr[2].split('|').forEach(function (l) { el('text', { x: 0, y: yc, 'text-anchor': 'middle', 'class': 'uni-c' + (fr[3] ? ' alerta' : '') }, ab).textContent = l; yc += 22; });
        partirUni(fr[4], n.id === 'uch' ? 30 : 26).forEach(function (l) { el('text', { x: 0, y: yc, 'text-anchor': 'middle', 'class': 'uni-d' }, ab).textContent = l; yc += 20; });
        if (fr[3]) el('circle', { r: 17, 'class': 'aro' }, ab);
      }
      var et = /^[pid](\d)$/.exec(n.id); if (et) { ng.classList.add('etapa'); ng.style.setProperty('--e', et[1]); ng.style.setProperty('--c', i); }
    });
    var nombre = el('text', { 'class': 'capa__nombre', x: 12, y: -66 });
    nombre.textContent = c.nombre;
    capas.push({ g: g, nombre: nombre, y: FUERA, o: 0 });
  });
  function partir(t, n) { var l = ['']; t.split(' ').forEach(function (p) { var u = l[l.length - 1]; if (u && (u + ' ' + p).length > n) l.push(p); else l[l.length - 1] = u ? u + ' ' + p : p; }); return l; }
  function flecha(padre, d, x, y, ang, clase) {
    el('path', { d: d, 'class': 'proc-linea ' + (clase || '') }, padre);
    el('path', { d: 'M-8 -4.5L0 0L-8 4.5', transform: 'translate(' + x + ' ' + y + ') rotate(' + ang + ')', 'class': 'proc-punta ' + (clase || '') }, padre);
  }
  // estrella de seis puntas, como en Dónde se delega: marca el proceso cognitivo
  function estrella(padre, x, y) {
    var r = 6.5, d = '';
    for (var i = 0; i < 12; i++) { var a = -Math.PI / 2 + i * Math.PI / 6, q = i % 2 ? r * .42 : r; d += (i ? 'L' : 'M') + (x + Math.cos(a) * q).toFixed(2) + ' ' + (y + Math.sin(a) * q).toFixed(2); }
    el('path', { d: d + 'Z', 'class': 'proc-estrella' }, padre);
  }
  function construirProceso(capa, plano, grilla) {
    // sin cajas, como el circuito de medIAG: cada etapa es un eje con un punto por paso y el texto suelto al lado
    var ancho = !celular.matches, X = ancho ? -290 : 0, AN = ancho ? 1580 : 1000;
    var f = el('g', { 'class': 'proceso-frente' }), fondo = -200, cols = [], caja = {}, sep = ancho ? 36 : 22, A = (AN - 3 * sep) / 4, SX = 13, TX = ancho ? 40 : 32, TW = A - TX - 6;
    capa.insertBefore(f, capa.querySelector('.nodo'));
    var cc = Math.floor(TW / (ancho ? 10.5 : 9.6)), ct = Math.floor(TW / 8.3);
    // encabezado: titular, subtítulo y nomenclatura (la estrella cuelga en el margen)
    var enc = el('g', { 'class': 'proc-encabezado' }, f);
    el('text', { x: X, y: -428, 'class': 'proc-cabeza' }, enc).textContent = '03 Proceso';
    el('text', { x: X, y: -398, 'class': 'proc-texto' }, enc).textContent = 'Etapas proyectuales y procesos cognitivos';
    el('text', { x: X, y: -372, 'class': 'proc-pc' }, enc).textContent = 'Proceso cognitivo'; estrella(enc, X - 14, -378);
    // correcciones docentes: fijas, al centro, bajo el encabezado; bajan a cada etapa con líneas punteadas
    var cor = el('g', { 'class': 'proc-correcciones' }, f), cx = X + AN / 2;
    var lc = partir('Abren preguntas, tensionan el proyecto, apoyan elecciones, conducen y acompañan el proceso proyectual', ancho ? 110 : 52);
    el('text', { x: cx, y: -346, 'text-anchor': 'middle', 'class': 'proc-titulo' }, cor).textContent = 'Correcciones docentes';
    lc.forEach(function (t, i) { el('text', { x: cx, y: -322 + i * 22, 'text-anchor': 'middle', 'class': 'proc-texto' }, cor).textContent = t; });
    var ytop = -322 + (lc.length - 1) * 22 + 12, ye = ytop + 58; // ye: altura de los círculos de etapa
    PROCESO.forEach(function (et, k) {
      var x0 = X + k * (A + sep), sx = x0 + SX, cg = el('g', { 'class': 'proc-col' + (k === 1 ? ' enfasis' : '') }, f); cols.push(cg);
      el('path', { d: 'M' + cx + ' ' + ytop + 'C' + cx + ' ' + (ytop + 30) + ' ' + sx + ' ' + (ye - 40) + ' ' + sx + ' ' + (ye - 15), 'class': 'proc-linea vuelta' }, cor);
      var eje = el('path', { 'class': 'proc-eje' }, cg);
      el('circle', { cx: sx, cy: ye, r: 13, 'class': 'proc-etapa' }, cg);
      el('text', { x: sx, y: ye + 5, 'text-anchor': 'middle', 'class': 'proc-num' }, cg).textContent = k + 1;
      el('text', { x: x0 + TX, y: ye + 7, 'class': 'proc-titulo' }, cg).textContent = et[0];
      el('text', { x: x0 + TX, y: ye + 31, 'class': 'proc-texto' }, cg).textContent = et[1];
      if (k === 1) el('text', { x: x0 + TX + (ancho ? 112 : 100), y: ye + 4, 'class': 'proc-enfasis' }, cg).textContent = 'medIAG';
      if (k > 1) flecha(f, 'M' + (x0 - sep + 2) + ' ' + ye + 'H' + (sx - 17), sx - 17, ye, 0);
      var y = ye + 66, ult = ye;
      et[2].forEach(function (p, j) {
        var id = p[0].split(' ')[0], l = [[partir(p[0], cc), 'proc-nombre', 28, 1], [partir(p[1], ct), 'proc-texto', 24, VER.desc], [partir(p[2], ct), 'proc-pc', 23, VER.pc]], l2 = LECTURA2[id];
        if (l2) {
          l.push([partir(l2[0], ct), 'proc-op', 24, VER.lectura]);
          l2[1].forEach(function (c) { l.push([partir(c[0] + ' (' + c[1] + ')', Math.floor(ct * 1.08)), 'proc-lit', 22, VER.lectura]); });
        }
        var g = el('g', { 'class': 'proc-paso' + (p[3] ? ' destacado' : '') }, cg), ty = y, n = 0, tx = x0 + TX;
        var toque = el('rect', { x: x0, y: y - 4, width: A, height: 10, 'class': 'proc-toque' }, g);
        l.forEach(function (x) {
          if (!x[3]) return; if (n++) ty += 6;
          x[0].forEach(function (t, i) { ty += x[2]; el('text', { x: tx, y: ty - 7, 'class': x[1] }, g).textContent = t; if (x[1] === 'proc-pc' && !i) estrella(g, tx - 13, ty - 14); });
        });
        var ny = y + 14; if (p[3]) el('circle', { cx: sx, cy: ny, r: 8, 'class': 'proc-pulso' }, g); el('circle', { cx: sx, cy: ny, r: p[3] ? 8 : 5.5, 'class': 'proc-punto' }, g); ult = ny;
        toque.setAttribute('height', ty - y + 8);
        var b = { x: tx, y: y, w: TW, h: ty - y, nx: sx, ny: ny }; caja[id] = b;
        var oculto = l.filter(function (x) { return !x[3]; });
        if (oculto.length) { g.addEventListener('pointerenter', function () { detalle(oculto, b, k); }); g.addEventListener('pointerleave', function () { detalle(null); }); }
        y = ty + (ancho ? 26 : 20); fondo = Math.max(fondo, ty);
      });
      eje.setAttribute('d', 'M' + sx + ' ' + (ye + 13) + 'V' + ult);
      cg.addEventListener('pointerenter', function () { f.classList.add('con-etapa'); cg.classList.add('resalta'); });
      cg.addEventListener('pointerleave', function () { f.classList.remove('con-etapa'); cg.classList.remove('resalta'); });
    });
    // registro del proceso: acompaña las cuatro etapas por debajo
    var yr = fondo + 40, reg = el('g', { 'class': 'proc-registro' + (VER.registro ? '' : ' apagada') }, f);
    el('path', { d: 'M' + X + ' ' + yr + 'H' + (X + AN), 'class': 'proc-linea vuelta' }, reg);
    cols.forEach(function (c, k) { var xs = X + k * (A + sep) + SX; el('path', { d: 'M' + xs + ' ' + (yr - 22) + 'V' + yr, 'class': 'proc-linea vuelta' }, reg); });
    el('text', { x: X + AN / 2, y: yr + 32, 'text-anchor': 'middle', 'class': 'proc-titulo' }, reg).textContent = 'Registro del proceso';
    el('text', { x: X + AN / 2, y: yr + 56, 'text-anchor': 'middle', 'class': 'proc-texto' }, reg).textContent = 'Observaciones, acotaciones, cambios, gustos, focos, argumentos';
    // nunca se achica: si no cabe en la lámina, lo que sobra se recorre con el scroll del paso
    var sobra = Math.max(0, (VER.registro ? yr + 66 : fondo + 28) - 445);
    // saltos entre pasos: hacia adelante, línea; iteraciones, arco punteado por la izquierda del eje
    SALTOS.forEach(function (s) {
      var a = caja[s[0]], b = caja[s[1]], g = el('g', { 'class': s[2] ? 'proc-vueltas' + (VER.vueltas ? '' : ' apagada') : '' }, f);
      if (s[2]) { var bx = a.nx - 26 - (a.ny - b.ny) * .08; flecha(g, 'M' + (a.nx - 7) + ' ' + a.ny + 'C' + bx + ' ' + a.ny + ' ' + bx + ' ' + b.ny + ' ' + (b.nx - 8) + ' ' + b.ny, b.nx - 8, b.ny, 0, 'vuelta'); }
      else { var x1 = a.x + a.w - 4, m = (x1 + b.nx) / 2, ay = a.ny; flecha(g, 'M' + x1 + ' ' + ay + 'C' + m + ' ' + ay + ' ' + m + ' ' + b.ny + ' ' + (b.nx - 9) + ' ' + b.ny, b.nx - 9, b.ny, 0); }
    });
    // lo que está apagado aparece en una ficha al pasar por el paso
    var fi = el('g', { 'class': 'proc-ficha' }, f);
    function detalle(oculto, b, k) {
      fi.textContent = ''; fi.style.display = oculto ? '' : 'none'; if (!oculto) return;
      var lin = []; oculto.forEach(function (x) { x[0].forEach(function (t, i) { lin.push([t, x[1], !i]); }); });
      var w = TW + 30, hh = 22 + lin.length * 23, x = k < 3 ? b.x + b.w + 18 : b.x - w - 30, y = b.y;
      el('rect', { x: x, y: y, width: w, height: hh }, fi);
      lin.forEach(function (l, i) { var yy = y + 30 + i * 23; el('text', { x: x + 28, y: yy, 'class': l[1] }, fi).textContent = l[0]; if (l[1] === 'proc-pc' && l[2]) estrella(fi, x + 15, yy - 7); });
    }
    detalle(null);
    return { g: f, cols: cols, plano: plano, grilla: grilla, capa: capa, sobra: sobra, X: X };
  }
  function rehacerProceso() {
    proceso.g.remove(); var p = construirProceso(proceso.capa, proceso.plano, proceso.grilla); proceso.g = p.g; proceso.cols = p.cols; proceso.sobra = p.sobra; proceso.X = p.X; abrirProceso(); recorrer();
  }
  // línea de capas: cada parada se prende o se apaga; arrastrar sobre la línea pinta varias seguidas
  var botonera = document.createElement('div'); botonera.className = 'proc-ver'; botonera.setAttribute('role', 'group'); botonera.setAttribute('aria-label', 'Capas del proceso');
  var pintando = null;
  function poner(b, v) { var k = b.dataset.capa; if (VER[k] === v) return; VER[k] = v; b.setAttribute('aria-pressed', v); rehacerProceso(); }
  CAPAS_VER.forEach(function (c) {
    var b = document.createElement('button'); b.type = 'button'; b.dataset.capa = c[0]; b.setAttribute('aria-pressed', VER[c[0]]);
    b.innerHTML = '<span class="parada" aria-hidden="true"></span><span class="rotulo"></span>'; b.lastChild.textContent = c[1];
    b.addEventListener('pointerdown', function (e) { e.preventDefault(); pintando = !VER[c[0]]; poner(b, pintando); });
    b.addEventListener('pointerenter', function () { if (pintando !== null) poner(b, pintando); });
    b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); poner(b, !VER[c[0]]); } });
    botonera.append(b);
  });
  window.addEventListener('pointerup', function () { pintando = null; });
  botonera.addEventListener('pointerdown', function (e) { if (e.target === botonera) e.preventDefault(); });
  // en pantallas táctiles el dedo no dispara pointerenter: se sigue con elementFromPoint
  botonera.addEventListener('pointermove', function (e) { if (pintando === null || e.pointerType === 'mouse') return; var b = document.elementFromPoint(e.clientX, e.clientY); b = b && b.closest('.proc-ver button'); if (b) poner(b, pintando); });
  escena.append(botonera);
  var claveUni = document.createElement('div'); claveUni.className = 'uni-clave';
  claveUni.innerHTML = '<p>Postura ante la IAG: <span><i class="punto lleno"></i>reguladora</span> <span><i class="punto doble"></i>promotora</span> <span><i class="punto cruz"></i>prohibitiva</span> <span><i class="punto medio"></i>promotora y punitiva</span> <span><i class="punto hueco"></i>sin norma vigente o por verificar</span></p>' +
    '<p>Causal: <span><i class="trazo trazo--aut"></i>sin autorización del docente</span> <span><i class="trazo trazo--cit"></i>sin citar o sin declarar</span> <span><i class="trazo trazo--ver"></i>por verificar</span></p>';
  escena.append(claveUni);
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

  var paso = 0, abierto = 0, abiertoP = 0, foco = null, modo = null, fijo = null, nuc = 0, anim = 0;

  function pos(id) { var n = nodos[id]; return { x: n.x, y: n.y + capas[n.capa].y, o: capas[n.capa].o }; }
  // de la capa en perspectiva (0) al plano de frente (1)
  // de la capa en perspectiva (0) a la lámina de frente (1): plano y grilla
  function desplegar(pl, gr, e, q) {
    var M = function (a, b) { return a + (b - a) * e; };
    var A = [M(CX, q.x), M(-RY, q.y)], B = [M(CX + RX, q.x + q.w), M(0, q.y)], C = [M(CX, q.x + q.w), M(RY, q.y + q.h)], D = [M(CX - RX, q.x), M(0, q.y + q.h)];
    function en(u, v) { return [0, 1].map(function (j) { return ((A[j] * (1 - u) + B[j] * u) * (1 - v) + (D[j] * (1 - u) + C[j] * u) * v).toFixed(1); }).join(' '); }
    pl.setAttribute('d', 'M' + A + 'L' + B + 'L' + C + 'L' + D + 'Z');
    for (var d = '', i = 1; i < 8; i++) d += 'M' + en(i / 8, 0) + 'L' + en(i / 8, 1) + 'M' + en(0, i / 8) + 'L' + en(1, i / 8);
    gr.setAttribute('d', d);
    pl.setAttribute('stroke-opacity', 1 - e); pl.style.fillOpacity = .55 * (1 - e); gr.setAttribute('opacity', 1 - e);
  }
  function abrirProceso() {
    var e = abiertoP; desplegar(proceso.plano, proceso.grilla, e, LAMINA);
    proceso.g.style.opacity = e; proceso.g.style.display = e < .02 ? 'none' : '';
    for (var j = 1; j <= 4; j++) nodos['p' + j].g.style.opacity = 1 - e;
    if (e > .02) titular();
  }
  function abrir() {
    abrirProceso();
    var e = abierto, q = CUADRO, M = function (a, b) { return a + (b - a) * e; };
    desplegar(marco.plano, marco.grilla, e, q);
    Object.keys(FRENTE).concat('vacio').forEach(function (id) {
      var n = nodos[id]; n.x = M(n.x1, n.g2[0]); n.y = M(n.y1, n.g2[1]);
      n.g.setAttribute('transform', 'translate(' + n.x.toFixed(1) + ' ' + n.y.toFixed(1) + ')');
      if (n.iso) { n.iso.style.display = e > .4 ? 'none' : ''; n.ab.setAttribute('opacity', e); n.ab.style.display = e < .02 ? 'none' : ''; }
    });
    marco.hilos.forEach(function (h) { // arcos de circunferencia
      var a = nodos[h.a], b = nodos[h.b], r = Math.hypot(b.x - a.x, b.y - a.y) * .72;
      h.p.setAttribute('d', 'M' + a.x + ' ' + a.y + 'A' + r + ' ' + r + ' 0 0 1 ' + b.x + ' ' + b.y); h.p.setAttribute('opacity', e);
    });
    marco.ejes.style.display = e < .5 ? 'none' : '';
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
    var alt = n === 2.5 ? [1330, 565] : n === 3.5 ? [1330, 1330, 565] : ALTURAS[Math.min(n, 6)], capa = Math.floor(n) - 1; // 2.5: marco institucional abierto de frente
    capas.forEach(function (c, i) {
      c.y0 = c.y; c.o0 = c.o;
      c.y1 = i < alt.length ? alt[i] : FUERA;
      c.o1 = i < alt.length && !(n === 2.5 && i === 0) && !(n === 3.5 && i < 2) ? 1 : 0;
      c.g.classList.toggle('activa', i === capa);
      c.nombre.classList.toggle('nombre-activo', i === capa);
    });
    svg.classList.toggle('completa', n >= 6);
    var n0 = nuc, n1 = n >= 6 ? 1 : 0, a0 = abierto, a1 = n === 2.5 ? 1 : 0, p0 = abiertoP, p1 = n === 3.5 ? 1 : 0, t0 = performance.now(), dur = quieto() ? 1 : a0 === a1 && p0 === p1 ? 750 : 1150;
    svg.classList.toggle('proceso-abierto', n === 3.5); escena.classList.toggle('con-proceso', n === 3.5); seccion.closest('.lectura').classList.toggle('ancho', n === 3.5 && !celular.matches);
    svg.classList.toggle('abierta', n === 2.5); escena.classList.toggle('con-cuadrantes', n === 2.5);
    cancelAnimationFrame(anim);
    (function cuadro(t) {
      var p = Math.max(0, Math.min(1, (t - t0) / dur)), e = 1 - Math.pow(1 - p, 4);
      capas.forEach(function (c) { c.y = c.y0 + (c.y1 - c.y0) * e; c.o = c.o0 + (c.o1 - c.o0) * e; });
      nuc = n0 + (n1 - n0) * e; abierto = a0 + (a1 - a0) * e; abiertoP = p0 + (p1 - p0) * e;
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
    var et = /^p(\d)$/.exec(id || ''); svg.classList.toggle('con-etapa', !!et);
    proceso.cols.forEach(function (c, j) { c.classList.toggle('resalta', !!et && +et[1] === j + 1); });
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
    if (m === 'cuadrantes' || m === 'proceso') leido.querySelectorAll(m === 'cuadrantes' ? '[data-uni]' : '[data-nodo]').forEach(function (b) { var r = b.getBoundingClientRect(), y = innerHeight * (celular.matches ? 0.68 : 0.5); if (r.top <= y + 30 && r.bottom + 30 > y) id = b.dataset.nodo; });
    enfocar(m, id); recorrer();
    pasos.forEach(function (p) { p.classList.toggle('leyendo', p === leido); });
  }
  function titular() {
    var t = proceso.g.querySelector('.proc-cabeza'), h = document.querySelector('.paso[data-paso="4"] h3'), m = svg.getScreenCTM();
    if (!t || !h || !m || !m.a) return;
    var c = getComputedStyle(h); t.style.fontSize = (parseFloat(c.fontSize) / m.a).toFixed(1) + 'px'; t.style.fontFamily = c.fontFamily; t.style.fontStyle = c.fontStyle; t.style.fontWeight = c.fontWeight;
    // y queda en el margen izquierdo del sitio, el mismo de la barra de abajo
    var bl = document.getElementById('bLectura'), P = proceso.g.getScreenCTM() || m, dx = bl ? (bl.getBoundingClientRect().left - (P.e + P.a * proceso.X)) / P.a : 0;
    if (isFinite(dx)) proceso.g.querySelector('.proc-encabezado').setAttribute('transform', 'translate(' + Math.min(0, dx).toFixed(1) + ' 0)');
  }
  function recorrer() {
    titular();
    var p = document.querySelector('.paso[data-foco="proceso"]'), t = 0;
    if (p && proceso.sobra && !celular.matches) { var r = p.getBoundingClientRect(); t = Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - innerHeight))); }
    proceso.g.setAttribute('transform', t ? 'translate(0 ' + (-proceso.sobra * t).toFixed(1) + ')' : '');
  }
  function pedir() { if (!pedido) pedido = requestAnimationFrame(leer); }
  window.addEventListener('scroll', pedir, { passive: true });
  window.addEventListener('resize', pedir);
  escena.closest('.carto, .panel-carto') && document.querySelector('.carto').addEventListener('transitionend', function () { if (proceso) titular(); });
  celular.addEventListener('change', function () { rehacerProceso(); ubicar(); });
  ubicar();
  // el pechakucha toma prestada la escena y la devuelve al salir
  window.cartografia = {
    prestar: function (n, destino) { prestada = true; destino.append(escena); irAPaso(n); enfocar(null, null); },
    devolver: function () { if (prestada) { prestada = false; ubicar(); } }
  };
})();
