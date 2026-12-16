/* Contribución — conecta las frases del ensayo con las referencias.
   Las referencias se editan en referencias.csv, sin tocar este archivo. */
(function () {
  var mapa = document.querySelector('.mapa');
  var cont = mapa.querySelector('.temas');
  var svg = mapa.querySelector('.hilos');
  var hilo = document.querySelector('.hilo path');
  var vista = mapa.querySelector('.vista');
  var marcas = Array.from(document.querySelectorAll('mark[data-tema]'));
  var celular = window.matchMedia('(max-width: 900px)');
  var LINEA = 0.42; // altura de la pantalla donde una frase se activa
  var temas = new Map(), marcaActiva = null, temaActivo = null, cuadro = 0;

  function leerCsv(texto) {
    var filas = [], fila = [], campo = '', comillas = false;
    texto = texto.replace(/^﻿/, '').replace(/\r\n?/g, '\n');
    // Excel y Numbers en español suelen exportar con punto y coma
    var sep = texto.split('\n')[0].includes(';') ? ';' : ',';
    for (var i = 0; i < texto.length; i++) {
      var c = texto[i];
      if (comillas) {
        if (c === '"' && texto[i + 1] === '"') { campo += '"'; i++; }
        else if (c === '"') comillas = false;
        else campo += c;
      } else if (c === '"') comillas = true;
      else if (c === sep) { fila.push(campo); campo = ''; }
      else if (c === '\n') { fila.push(campo); filas.push(fila); fila = []; campo = ''; }
      else campo += c;
    }
    if (campo || fila.length) { fila.push(campo); filas.push(fila); }
    var cab = filas.shift().map(function (h) { return h.trim(); });
    return filas.filter(function (f) { return f[0] && f[0].trim(); }).map(function (f) {
      var o = {}; cab.forEach(function (h, j) { o[h] = (f[j] || '').trim(); }); return o;
    });
  }

  function crear(tag, clase, texto) {
    var e = document.createElement(tag);
    if (clase) e.className = clase;
    if (texto) e.textContent = texto;
    return e;
  }

  function bibliografia(datos) {
    var ol = document.querySelector('.biblio'), vistos = new Set();
    ol.textContent = '';
    datos.filter(function (d) { return d.titulo && !vistos.has(d.titulo) && vistos.add(d.titulo); })
      .sort(function (a, b) { return (a.autor || a.titulo).localeCompare(b.autor || b.titulo, 'es'); })
      .forEach(function (d) {
        var li = crear('li', '', (d.autor || '') + ' (' + (d.anio || 's. f.') + '). '), t = crear(d.url ? 'a' : 'span', '', d.titulo);
        if (d.url) { t.href = d.url; t.target = '_blank'; t.rel = 'noopener'; }
        li.append(t, '.'); ol.append(li);
      });
  }

  function construir(datos) {
    cont.textContent = '';
    bibliografia(datos);
    window.referencias = datos;
    datos.forEach(function (d) {
      if (d.tema[0] === '@') return; // solo bibliografía: @Nombre de la sección donde se cita
      if (!temas.has(d.tema)) temas.set(d.tema, { refs: [] });
      if (d.titulo) temas.get(d.tema).refs.push(d);
    });
    var n = temas.size, i = 0;
    temas.forEach(function (t, nombre) {
      t.el = crear('section', 'tema');
      t.boton = crear('button', 'tema__nombre', nombre);
      t.boton.type = 'button';
      t.boton.style.left = [5, 12, 7, 15][i % 4] + '%';
      t.boton.style.top = (10 + i * (78 / Math.max(1, n - 1))) + '%';
      t.lista = crear('ul', 'refs');
      t.refs.forEach(function (r) {
        var esLink = /^https?:\/\//.test(r.url);
        var a = crear(esLink ? 'a' : 'div', 'ref');
        if (esLink) { a.href = r.url; a.target = '_blank'; a.rel = 'noopener'; }
        a.append(crear('span', 'ref__titulo', r.titulo));
        var meta = [r.autor, r.anio].filter(Boolean).join(', ');
        if (meta) a.append(crear('span', 'ref__meta', meta));
        if (r.nota) a.append(crear('span', 'ref__meta ref__nota', r.nota));
        var li = crear('li'); li.append(a); t.lista.append(li);
      });
      if (!t.refs.length) { var v = crear('li'); v.append(crear('div', 'ref ref--vacia', 'Aún sin referencias')); t.lista.append(v); }
      t.el.append(t.boton, t.lista);
      cont.append(t.el);
      activarBoton(t, nombre);
      i++;
    });
    marcas.forEach(function (m) {
      if (!temas.has(m.dataset.tema)) console.warn('Tema sin fila en referencias.csv:', m.dataset.tema);
      m.addEventListener('click', function () {
        if (celular.matches) { var t = temas.get(m.dataset.tema); if (t) t.el.scrollIntoView(); }
        else irA(m);
      });
    });
    actualizar();
  }

  function irA(m) {
    window.scrollTo({ top: window.scrollY + centro(m) - innerHeight * LINEA });
  }
  function centro(m) { var r = m.getBoundingClientRect(); return (r.top + r.bottom) / 2; }

  // clic: lleva a la frase. Arrastrar: mueve el tema por el mapa.
  function activarBoton(t, nombre) {
    var ini = null, movido = false;
    t.boton.addEventListener('pointerdown', function (e) {
      movido = false;
      if (celular.matches || mapa.classList.contains('lista')) return;
      var r = t.boton.getBoundingClientRect();
      ini = { x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top };
      t.boton.setPointerCapture(e.pointerId);
    });
    t.boton.addEventListener('pointermove', function (e) {
      if (!ini) return;
      if (!movido && Math.hypot(e.clientX - ini.x, e.clientY - ini.y) < 5) return;
      movido = true;
      var m = mapa.getBoundingClientRect();
      var x = Math.max(0, Math.min(e.clientX - m.left - ini.dx, m.width - t.boton.offsetWidth));
      var y = Math.max(0, Math.min(e.clientY - m.top - ini.dy, m.height - t.boton.offsetHeight));
      t.boton.style.left = x / m.width * 100 + '%';
      t.boton.style.top = y / m.height * 100 + '%';
      dibujar();
    });
    ['pointerup', 'pointercancel'].forEach(function (ev) { t.boton.addEventListener(ev, function () { ini = null; }); });
    t.boton.addEventListener('click', function () {
      if (movido) { movido = false; return; }
      var m = marcas.find(function (x) { return x.dataset.tema === nombre; });
      if (m) irA(m); else { temaActivo = nombre; pintar(); }
    });
  }

  function curva(x1, y1, x2, y2) {
    var comba = Math.min(70, Math.hypot(x2 - x1, y2 - y1) * 0.18);
    return 'M' + x1 + ' ' + y1 + ' Q' + (x1 + x2) / 2 + ' ' + ((y1 + y2) / 2 + comba) + ' ' + x2 + ' ' + y2;
  }

  function dibujar() {
    svg.textContent = '';
    hilo.setAttribute('d', '');
    if (celular.matches || mapa.classList.contains('lista')) return;
    var o = mapa.getBoundingClientRect(), previo = null;
    function linea(d, clase) {
      var p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', d); if (clase) p.setAttribute('class', clase); svg.append(p);
    }
    temas.forEach(function (t) {
      var r = t.boton.getBoundingClientRect();
      var p = { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2 };
      if (previo) linea(curva(previo.x, previo.y, p.x, p.y), 'base');
      previo = p;
    });
    var t = temas.get(temaActivo);
    if (!t) return;
    var b = t.boton.getBoundingClientRect();
    t.lista.querySelectorAll('.ref').forEach(function (ref) {
      var r = ref.getBoundingClientRect();
      linea(curva(b.right - o.left, b.top - o.top + b.height / 2, r.left - o.left, r.top - o.top + r.height / 2));
    });
    if (marcaActiva && marcaActiva.dataset.tema === temaActivo) {
      var m = marcaActiva.getBoundingClientRect();
      if (m.bottom > 0 && m.top < innerHeight) hilo.setAttribute('d', curva(m.right, (m.top + m.bottom) / 2, b.left, b.top + b.height / 2));
    }
  }

  function pintar() {
    marcas.forEach(function (m) { m.classList.toggle('activo', m === marcaActiva && !celular.matches); });
    temas.forEach(function (t, nombre) { t.el.classList.toggle('activo', nombre === temaActivo); });
    dibujar();
  }

  function actualizar() {
    cuadro = 0;
    var meta = innerHeight * LINEA, mejor = null, dist = Infinity;
    marcas.forEach(function (m) { var d = Math.abs(centro(m) - meta); if (d < dist) { dist = d; mejor = m; } });
    if (mejor !== marcaActiva) { marcaActiva = mejor; temaActivo = mejor && mejor.dataset.tema; pintar(); }
    else dibujar();
  }
  function pedir() { if (!cuadro) cuadro = requestAnimationFrame(actualizar); }

  vista.addEventListener('click', function () {
    var lista = mapa.classList.toggle('lista');
    vista.setAttribute('aria-pressed', lista);
    vista.textContent = lista ? 'Ver mapa' : 'Ver lista';
    mapa.scrollTop = 0;
    dibujar();
  });
  window.addEventListener('scroll', pedir, { passive: true });
  window.addEventListener('resize', function () { pintar(); pedir(); });
  if (document.fonts) document.fonts.ready.then(pedir);

  fetch('referencias.csv').then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
    .then(function (t) { construir(leerCsv(t)); })
    .catch(function (e) { console.error(e); cont.textContent = ''; cont.append(crear('p', 'aviso', 'No se pudieron cargar las referencias.')); });
})();
