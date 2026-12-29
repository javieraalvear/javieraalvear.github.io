/* Contribución — conecta las frases del ensayo con las referencias.
   Las referencias se editan en referencias.csv, sin tocar este archivo. */
(function () {
  var celular = window.matchMedia('(max-width: 900px)');
  var LINEA = 0.42; // altura de la pantalla donde una frase se activa
  var capaHilo = document.querySelector('.hilo');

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

  // bibliografía: las diez destacadas a la vista; el resto, por tipo, al explorar. De más nueva a más antigua.
  var TIPOS = [['lectura', 'Lecturas', 'Lectura'], ['noticia', 'Noticias', 'Noticia'], ['documento', 'Documentos institucionales', 'Documento institucional']];
  function bibliografia(datos) {
    var ol = document.querySelector('.biblio'), vistos = new Set();
    if (!ol) return; // la bitácora no lleva bibliografía
    var refs = datos.filter(function (d) { return d.titulo && !vistos.has(d.titulo) && vistos.add(d.titulo); })
      .sort(function (a, b) { return (+b.anio || 0) - (+a.anio || 0) || (a.autor || a.titulo).localeCompare(b.autor || b.titulo, 'es'); });
    function item(d, etiqueta) {
      var li = crear('li', '', (d.autor || '') + ' (' + (d.anio || 's. f.') + '). '), t = crear(d.url ? 'a' : 'span', '', d.titulo);
      if (d.url) { t.href = d.url; t.target = '_blank'; t.rel = 'noopener'; }
      li.append(t, '.');
      if (etiqueta) { var tp = TIPOS.find(function (x) { return x[0] === d.tipo; }); if (tp) li.append(crear('span', 'biblio__tipo', tp[2])); }
      return li;
    }
    ol.textContent = '';
    refs.filter(function (d) { return d.destacada; }).forEach(function (d) { ol.append(item(d, true)); });
    var resto = refs.filter(function (d) { return !d.destacada; });
    var viejo = document.querySelector('.biblio-mas'); if (viejo) viejo.remove();
    var viejoB = document.querySelector('.biblio-ver'); if (viejoB) viejoB.remove();
    if (!resto.length) return;
    var boton = crear('button', 'biblio-ver', '+ Explorar más (' + resto.length + ')'), mas = crear('div', 'biblio-mas');
    boton.type = 'button'; boton.setAttribute('aria-expanded', 'false'); mas.id = 'biblio-mas'; boton.setAttribute('aria-controls', mas.id); mas.hidden = true;
    TIPOS.forEach(function (tp) {
      var de = resto.filter(function (d) { return (d.tipo || 'lectura') === tp[0]; }); if (!de.length) return;
      var lista = crear('ol', 'biblio'); de.forEach(function (d) { lista.append(item(d)); });
      mas.append(crear('h3', 'biblio__grupo', tp[1]), lista);
    });
    boton.addEventListener('click', function () {
      var abrir = mas.hidden; mas.hidden = !abrir; boton.setAttribute('aria-expanded', abrir);
      boton.textContent = abrir ? '− Ver menos' : '+ Explorar más (' + resto.length + ')';
    });
    ol.after(boton, mas);
  }

  /* ---------- un mapa por lectura: el módulo 1 y el módulo 2 tienen cada uno el suyo ---------- */
  function Mapa(mapa, datos) {
  var cont = mapa.querySelector('.temas');
  var svg = mapa.querySelector('.hilos');
  var lect = mapa.closest('.lectura');
  var hilo = capaHilo.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'path'));
  var vista = mapa.querySelector('.vista');
  var marcas = Array.from(lect.querySelectorAll('mark[data-tema]'));
  var propios = new Set(marcas.map(function (m) { return m.dataset.tema; }));
  var temas = new Map(), marcaActiva = null, temaActivo = null, cuadro = 0;

  function construir(datos) {
    cont.textContent = '';
    datos.forEach(function (d) {
      if (d.tema[0] === '@' || !propios.has(d.tema)) return; // solo bibliografía (@Sección) o tema de otro módulo
      if (!temas.has(d.tema)) temas.set(d.tema, { refs: [] });
      if (d.titulo) temas.get(d.tema).refs.push(d);
    });
    // temas que solo llevan una imagen, sin fila en referencias.csv
    marcas.forEach(function (m) { if (!temas.has(m.dataset.tema)) temas.set(m.dataset.tema, { refs: [] }); });
    var i = 0;
    temas.forEach(function (t, nombre) {
      t.el = crear('section', 'tema');
      t.boton = crear('button', 'tema__nombre', nombre);
      t.boton.type = 'button';
      // x, y: dónde está; ph: fase de su deriva; hondo: cuánto lo arrastra el scroll
      t.i = i; t.x = t.y = null; t.vx = t.vy = 0; t.ph = i * 2.4; t.hondo = [1, .45, .8, .6][i % 4];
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
      var conImg = marcas.find(function (m) { return m.dataset.tema === nombre && m.dataset.img; });
      if (conImg) {
        var fig = crear('a', 'ref ref--img'); fig.href = conImg.dataset.enlace || conImg.dataset.img; fig.target = '_blank'; fig.rel = 'noopener';
        var im = crear('img'); im.src = conImg.dataset.img; im.alt = conImg.dataset.alt || ''; im.loading = 'lazy'; im.width = 1600; im.height = 1000;
        fig.append(im); if (conImg.dataset.pie) fig.append(crear('span', 'ref__meta', conImg.dataset.pie));
        var lf = crear('li'); lf.append(fig); t.lista.prepend(lf);
      }
      // concepto del prototipo: su captura va grande en el texto (figure.gran); en el mapa queda lo que muestra y el enlace
      var conPie = !conImg && marcas.find(function (m) { return m.dataset.tema === nombre && m.dataset.pie; });
      if (conPie) {
        var ap = crear('a', 'ref'); ap.href = conPie.dataset.enlace || '#'; ap.target = '_blank'; ap.rel = 'noopener';
        ap.append(crear('span', 'ref__titulo', conPie.dataset.pie), crear('span', 'ref__meta', 'Abrir el prototipo'));
        var lp = crear('li'); lp.append(ap); t.lista.prepend(lp);
      }
      if (!t.refs.length && !conImg && !conPie) { var v = crear('li'); v.append(crear('div', 'ref ref--vacia', 'Aún sin referencias')); t.lista.append(v); }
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
    medir(); actualizar(); pintar();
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
      var x = Math.max(0, Math.min(e.clientX - m.left - ini.dx, m.width - t.w));
      var y = Math.max(0, Math.min(e.clientY - m.top - ini.dy, m.height - t.h));
      t.puesto = { x: x / m.width, y: y / m.height }; // donde se suelta, se queda
      t.x = x; t.y = y; t.vx = t.vy = 0;
      pedir();
    });
    ['pointerup', 'pointercancel'].forEach(function (ev) { t.boton.addEventListener(ev, function () { ini = null; }); });
    t.boton.addEventListener('click', function () {
      if (movido) { movido = false; return; }
      var m = marcas.find(function (x) { return x.dataset.tema === nombre; });
      if (m) irA(m); else { temaActivo = nombre; pintar(); pedir(); }
    });
  }

  function curva(x1, y1, x2, y2) {
    var comba = Math.min(70, Math.hypot(x2 - x1, y2 - y1) * 0.18);
    return 'M' + x1 + ' ' + y1 + ' Q' + (x1 + x2) / 2 + ' ' + ((y1 + y2) / 2 + comba) + ' ' + x2 + ' ' + y2;
  }

  /* ---------- mapa en movimiento ----------
     Los temas giran alrededor de las referencias a medida que avanza la lectura: el que se lee
     queda al frente, los leídos suben y los que vienen esperan abajo. Además derivan y el scroll los arrastra. */
  var SITIOS = [[0, .04, 0], [1, .13, .17], [2, .03, .3], [3, .36, .41], [3.5, .6, .43]]; // [distancia en la lectura, x, separación vertical del centro]
  var trazos = [], usados = 0, aLaVista = true, antes = 0, scrollAntes = window.scrollY, viento = 0;
  // "Dónde se delega": en computador vive en el mapa; en celular vuelve a su lugar en el texto
  var bloque = lect.querySelector('.delega'), sitioBloque = document.createComment('delega'), finRamas = lect.querySelector('[data-fin-ramas]');
  if (bloque) bloque.before(sitioBloque);
  function ubicar() { if (!bloque) return; if (celular.matches) sitioBloque.after(bloque); else mapa.append(bloque); }
  celular.addEventListener('change', function () { ubicar(); medir(); pedir(); });
  ubicar();

  function quieto() { return document.body.classList.contains('quieto'); }
  function enMapa() { return !celular.matches && !mapa.classList.contains('lista'); }
  function conRamas() { return !!(marcaActiva && marcaActiva.hasAttribute('data-ramas')); }

  function medir() {
    temas.forEach(function (t) { t.w = t.boton.offsetWidth; t.h = t.boton.offsetHeight; });
  }

  // zona de la página que ocupa una marca: la frase, o hasta data-fin-ramas si abre el bloque
  function zona(m) {
    if (m.hasAttribute('data-ramas')) return [centro(m), (finRamas || m).getBoundingClientRect().bottom];
    var c = centro(m); return [c, c];
  }
  function vuelta(d, n) { d = ((d % n) + n) % n; return d > n / 2 ? d - n : d; }
  // posición de lectura en la lista de temas, con decimales entre una frase y la siguiente
  function lectura() {
    var meta = innerHeight * LINEA, n = temas.size, previo = null, f = null;
    marcas.some(function (m) {
      var t = temas.get(m.dataset.tema); if (!t) return false;
      var z = zona(m);
      if (meta < z[0]) {
        if (!previo) f = t.i;
        else { var p = (meta - previo.z[1]) / Math.max(1, z[0] - previo.z[1]); p = Math.max(0, Math.min(1, p)); f = previo.i + vuelta(t.i - previo.i, n) * p * p * (3 - 2 * p); }
        return true;
      }
      previo = { z: z, i: t.i };
      return false;
    });
    return f === null ? (previo ? previo.i : 0) : f;
  }
  function sitio(u, n) {
    var a = Math.min(3.5, Math.abs(u) * 7 / Math.max(7, n)), k = 1;
    while (k < SITIOS.length - 1 && a > SITIOS[k][0]) k++;
    var p = SITIOS[k - 1], q = SITIOS[k], e = (a - p[0]) / (q[0] - p[0]);
    return { x: p[1] + (q[1] - p[1]) * e, y: .47 + (u < 0 ? -1 : 1) * (p[2] + (q[2] - p[2]) * e) };
  }

  function mover(ahora) {
    var W = mapa.clientWidth, H = mapa.clientHeight, q = quieto(), dt = Math.min(40, ahora - antes || 16) / 16.7, s = ahora / 1000;
    antes = ahora;
    var dy = window.scrollY - scrollAntes; scrollAntes = window.scrollY;
    viento = q ? 0 : viento * .88 + Math.max(-60, Math.min(60, dy)) * .3;
    var f = lectura(), n = temas.size, cajas = [], abiertas = conRamas();
    temas.forEach(function (t, nombre) {
      var act = nombre === temaActivo, u = vuelta(t.i - f, n);
      // sin movimiento: columna fija, como una lista
      var p = t.puesto || (q ? { x: [.05, .12, .07, .15][t.i % 4], y: .1 + t.i * .78 / Math.max(1, n - 1) } : sitio(u, n));
      if (abiertas && !t.puesto && !q) p.x = Math.abs(u) > 2 ? .05 : Math.min(p.x, .09); // con el bloque abierto, los temas quedan en la columna izquierda
      var lejos = q ? .5 : Math.min(1, Math.abs(u) / 2);
      t.esc = q ? 1 : 1.22 - .34 * lejos; t.op = act ? 1 : 1 - .32 * lejos;
      var b = { o: t, x: p.x * W, y: p.y * H - (t.puesto || q ? 0 : t.h / 2), w: t.w * t.esc, h: t.h * t.esc, peso: t.puesto ? 0 : act ? .15 : 1 };
      if (!q) { b.x += Math.sin(s * .55 + t.ph) * 13; b.y += Math.cos(s * .43 + t.ph * 1.3) * 11 - viento * t.hondo * 3; }
      cajas.push(b);
    });
    // nada se pisa
    for (var k = 0; k < 6; k++) for (var i = 0; i < cajas.length; i++) for (var j = i + 1; j < cajas.length; j++) {
      var a = cajas[i], c = cajas[j], tot = a.peso + c.peso;
      if (!tot) continue;
      var ox = Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x), oy = Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y) + 6;
      if (ox <= 0 || oy <= 0) continue;
      var sg = a.y + a.h / 2 < c.y + c.h / 2 ? -1 : 1;
      a.y += sg * oy * a.peso / tot; c.y -= sg * oy * c.peso / tot;
    }
    cajas.forEach(function (b) {
      var o = b.o; if (!o) return;
      var tx = Math.max(4, Math.min(W - b.w - 8, b.x)), ty = Math.max(8, Math.min(H - b.h - 8, b.y));
      if (o.x === null || q) { o.x = tx; o.y = ty; o.vx = o.vy = 0; }
      else { // resorte
        o.vx = (o.vx + (tx - o.x) * .022 * dt) * Math.pow(.78, dt); o.vy = (o.vy + (ty - o.y) * .022 * dt) * Math.pow(.78, dt);
        o.x += o.vx * dt; o.y += o.vy * dt;
      }
      o.ee = o.ee && !q ? o.ee + (o.esc - o.ee) * .1 * dt : o.esc;
      o.boton.style.transform = 'translate(' + o.x.toFixed(1) + 'px,' + o.y.toFixed(1) + 'px) scale(' + o.ee.toFixed(3) + ')';
      o.boton.style.opacity = o.op.toFixed(2);
    });
    mapa.classList.toggle('con-ramas', abiertas);
    return temas.get(temaActivo);
  }

  function trazo(d, clase, op) {
    var p = trazos[usados] || (trazos[usados] = svg.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'path')));
    usados++;
    p.setAttribute('d', d);
    if (p.getAttribute('class') !== clase) p.setAttribute('class', clase);
    p.style.opacity = op === undefined ? '' : op;
  }
  function centroTema(t) { var e = t.ee || 1; return { x: t.x + 14 * e, y: t.y + t.h * e / 2 }; }

  function dibujar(ahora) {
    usados = 0;
    if (!enMapa() || !temas.size) { svg.textContent = ''; trazos = []; hilo.setAttribute('d', ''); return; }
    var t = mover(ahora || performance.now()), previo = null, o = mapa.getBoundingClientRect();
    temas.forEach(function (x) { var p = centroTema(x); if (previo) trazo(curva(previo.x, previo.y, p.x, p.y), 'base'); previo = p; });
    var abre = conRamas(), raiz = t && centroTema(t), der = t ? t.x + t.w * (t.ee || 1) : 0;
    if (abre && raiz && bloque) { var tt = bloque.querySelector('h3').getBoundingClientRect(); trazo(curva(der, raiz.y, tt.left - o.left - 4, tt.top - o.top + tt.height / 2), ''); }
    var d = '';
    if (t) {
      if (!abre) t.lista.querySelectorAll('.ref').forEach(function (ref) {
        var r = ref.getBoundingClientRect();
        if (r.width) trazo(curva(der, raiz.y, r.left - o.left, r.top - o.top + r.height / 2), '');
      });
      if (marcaActiva && marcaActiva.dataset.tema === temaActivo) {
        var m = marcaActiva.getBoundingClientRect();
        if (m.bottom > 0 && m.top < innerHeight) d = curva(m.right, (m.top + m.bottom) / 2, o.left + raiz.x - 8, o.top + raiz.y);
      }
    }
    hilo.setAttribute('d', d);
    while (trazos.length > usados) trazos.pop().remove();
  }

  var figuras = Array.from(lect.querySelectorAll('figure.gran'));
  function pintar() {
    marcas.forEach(function (m) { m.classList.toggle('activo', m === marcaActiva && !celular.matches); });
    figuras.forEach(function (f) { f.classList.toggle('activo', f.dataset.tema === temaActivo); });
    temas.forEach(function (t, nombre) { t.el.classList.toggle('activo', nombre === temaActivo); });
  }

  function actualizar(ahora) {
    cuadro = 0;
    var meta = innerHeight * LINEA, mejor = null, dist = Infinity;
    marcas.forEach(function (m) { var z = zona(m), d = Math.max(z[0] - meta, meta - z[1], 0); if (d < dist) { dist = d; mejor = m; } });
    if (mejor !== marcaActiva) { marcaActiva = mejor; temaActivo = mejor && mejor.dataset.tema; pintar(); }
    dibujar(ahora);
    deslizar();
    // sigue moviéndose mientras el mapa está a la vista
    if (aLaVista && enMapa() && !quieto() && !document.body.classList.contains('pk')) pedir();
  }
  // las capturas grandes corren más rápido que el texto: pasan por encima de él en los bordes de la pantalla
  // y se apartan de la línea de lectura, así la frase que se lee nunca queda tapada
  function deslizar() {
    var q = quieto() || celular.matches;
    figuras.forEach(function (f) {
      var r = f.getBoundingClientRect(), k = +(f.dataset.vel || .3);
      var y = q || r.bottom < -innerHeight || r.top > 2 * innerHeight ? 0 : ((r.top + r.bottom) / 2 - innerHeight * LINEA) * k;
      f.style.setProperty('--py', y.toFixed(1) + 'px');
    });
  }
  function pedir() { if (!cuadro) cuadro = requestAnimationFrame(actualizar); }
  if (window.IntersectionObserver) new IntersectionObserver(function (e) { aLaVista = e[e.length - 1].isIntersecting; if (aLaVista) pedir(); }).observe(mapa);
  if (window.MutationObserver) new MutationObserver(pedir).observe(document.body, { attributes: true, attributeFilter: ['class'] });

  vista.addEventListener('click', function () {
    var lista = mapa.classList.toggle('lista');
    vista.setAttribute('aria-pressed', lista);
    vista.textContent = lista ? 'Ver mapa' : 'Ver lista';
    mapa.scrollTop = 0;
    medir(); pedir();
  });
  window.addEventListener('scroll', pedir, { passive: true });
  window.addEventListener('resize', function () { medir(); pintar(); pedir(); });
  if (document.fonts) document.fonts.ready.then(function () { medir(); pedir(); });

  construir(datos);
  }

  function iniciar(datos) {
    bibliografia(datos);
    window.referencias = datos;
    document.querySelectorAll('.lectura > .mapa').forEach(function (m) { Mapa(m, datos); });
  }

  // cada página puede tener su propia tabla: <body data-refs="bitacora.csv">
  fetch(document.body.dataset.refs || 'referencias.csv').then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
    .then(function (t) { iniciar(leerCsv(t)); })
    .catch(function (e) { console.error(e); document.querySelectorAll('.mapa .temas').forEach(function (c) { c.textContent = ''; c.append(crear('p', 'aviso', 'No se pudieron cargar las referencias.')); }); });
})();
