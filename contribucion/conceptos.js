/* Conceptos conectados. Cada vez que se menciona un concepto, queda unido a sus otras menciones:
   al pasar el mouse se encienden todas y un hilo las une; con un clic se listan y se puede saltar a ellas.
   Para agregar un concepto, suma una línea: [nombre, expresión a buscar, nodos de la cartografía, tema de referencias.csv] */
(function () {
  var CONCEPTOS = [
    ['Autoría', /autor[ií]a/i, [], ''],
    ['Delegar', /deleg[a-záéíóú]*/i, [], 'Proceso proyectual e IAG'],
    ['Integridad académica', /integridad académica|fraude|infracci[oó]n(?: grave)?|falta grave|\bfalta\b(?= ?[.·]|$)|expulsi[oó]n|sin sanci[oó]n|\bsanci[oó]n/i, ['comite'], 'Tecnooptimismo'],
    ['Declarar el uso de IAG', /sin declarar|declarada como IAG|reglas de declaración/i, [], ''],
    ['Trabajo proyectual', /proceso proyectual|trabajo proyectual|carreras proyectuales|etapas proyectuales/i, ['vacio'], 'Proceso proyectual e IAG'],
    ['Docente', /docentes?/i, ['docente'], ''],
    ['Comisión evaluadora', /comisión evaluadora/i, ['comision'], ''],
    ['Comprender el encargo', /\bencargo\b|alcances/i, ['p1', 'i1', 'd1'], ''],
    ['Enmarcar e investigar', /enmarcar|investigar|investigación|problematizar|formulación de problemas/i, ['p2', 'i2', 'd2'], ''],
    ['Idear y probar', /\bidear\b|idearon|prototipar|prototipo|testear|\bprobar\b|\bpruebas?\b|bocetear|iterar/i, ['p3', 'i3', 'd3'], 'Proceso proyectual e IAG'],
    ['Fundamentar', /fundamenta[a-záéíóú]*|argumentar|argumento|contraargumentos/i, ['p4', 'i4', 'd4'], ''],
    ['Fijación y similitud', /fijaci[oó]n|se fijaron|fijan el rumbo|similitud|parecidas|se parece|genéricas|lo típico|lo más probable/i, [], 'Proceso proyectual e IAG'],
    ['Conocimiento y aprendizaje', /conocimientos?|aprendizaje|aprendido/i, [], 'Producir o conocer'],
    ['Autonomía', /autonomía|autónomos?/i, [], 'Nativos digitales'],
    ['Decidir', /decisi[oó]n(?:es)?|decidir|decide\b/i, [], ''],
    ['Registro del proceso', /registr[a-záéíóú]+|evidencia(?= \w|$)|seguimiento|versiones/i, [], ''],
    ['Archivo', /\barchivo\b/i, [], ''],
    ['Preguntar', /preguntas/i, [], ''],
    ['Mercado', /mercado(?: laboral)?/i, [], 'Enseñanza del diseño']
  ].map(function (c, i) { return { id: 'c' + i, nombre: c[0], re: c[1], nodos: c[2], tema: c[3], usos: [] }; });
  var UNIS = {};
  var $$ = function (s, r) { return Array.from((r || document).querySelectorAll(s)); };
  var porId = {}, ficha = document.getElementById('ficha'), hilos = document.getElementById('vinculos'), activo = null, fijado = null, origen = null;
  CONCEPTOS.forEach(function (c) { porId[c.id] = c; });

  function lugar(el) {
    var paso = el.closest('.paso'), sec = el.closest('[data-lamina]'), h = '';
    if (paso) $$('h3', paso).forEach(function (t) { if (t.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) h = t.textContent; });
    return h || (sec ? sec.dataset.lamina : '');
  }

  /* ---------- enlazar el texto ---------- */
  // en cada párrafo se marca solo la primera mención de cada concepto, para no llenar la lectura de subrayados
  $$('.ensayo p, .ensayo blockquote p, .paso dt, .paso dd, .paso ul.lista button, .banda p:not(.fuente):not(.clave), .banda h3, .banda dd, .matriz tbody th, .matriz td, .eje, .linea li, .flujo strong, .flujo span, .portada__bajada').forEach(function (bloque) {
    if (bloque.closest('#pk')) return;
    var vistos = new Set(), w = document.createTreeWalker(bloque, NodeFilter.SHOW_TEXT), n, textos = [];
    while ((n = w.nextNode())) if (!n.parentElement.closest('a')) textos.push(n);
    textos.forEach(function (t) {
      while (t) {
        var mejor = null;
        CONCEPTOS.forEach(function (c) {
          if (vistos.has(c.id)) return;
          var m = c.re.exec(t.data);
          if (m && (!mejor || m.index < mejor.i)) mejor = { c: c, i: m.index, l: m[0].length };
        });
        if (!mejor) break;
        vistos.add(mejor.c.id);
        var medio = t.splitText(mejor.i), resto = medio.splitText(mejor.l), s = document.createElement('span');
        s.className = 'con'; s.dataset.c = mejor.c.id; medio.replaceWith(s); s.append(medio);
        mejor.c.usos.push(s); t = resto;
      }
    });
  });
  // se llega con teclado a una mención por sección, no a cada una
  CONCEPTOS.forEach(function (c) {
    var ya = new Set();
    c.usos.forEach(function (s) {
      var l = s.closest('[data-lamina]');
      if (s.closest('button') || ya.has(l)) return;
      ya.add(l); s.tabIndex = 0; s.setAttribute('role', 'button'); s.setAttribute('aria-haspopup', 'dialog');
    });
    c.usos = c.usos.filter(function (s) { if (c.usos.length > 1) return true; s.replaceWith.apply(s, Array.from(s.childNodes)); return false; });
  });

  /* ---------- universidades: cartografía y cuadrantes ---------- */
  var caja = document.querySelector('.cuadrantes'), lin = caja.querySelector('svg'), unis = $$('.uni', caja), posturas = $$('.posturas li', caja), lineas = [];
  unis.forEach(function (u) {
    var id = u.dataset.u;
    UNIS[id] = { id: id, nombre: u.querySelector('strong').textContent, tema: 'Universidad en Chile', nodos: [], usos: $$('[data-nodo="' + id + '"]').concat(u, posturas.filter(function (p) { return p.dataset.us.split(' ').includes(id); })) };
    porId[id] = UNIS[id];
  });
  posturas.forEach(function (p) { p.dataset.us.split(' ').forEach(function (id) {
    var l = document.createElementNS('http://www.w3.org/2000/svg', 'path'); lin.append(l);
    lineas.push({ u: unis.find(function (u) { return u.dataset.u === id; }), p: p, l: l });
  }); });
  function trazar() {
    var o = caja.getBoundingClientRect();
    lineas.forEach(function (x) {
      var a = x.u.querySelector('.punto').getBoundingClientRect(), b = x.p.getBoundingClientRect(), izq = b.left < a.left;
      var x1 = a.left + a.width / 2 - o.left, y1 = a.top + a.height / 2 - o.top, x2 = (izq ? b.right : b.left) - o.left, y2 = b.top + b.height / 2 - o.top, m = (x1 + x2) / 2;
      x.l.setAttribute('d', 'M' + x1 + ' ' + y1 + 'C' + m + ' ' + y1 + ' ' + m + ' ' + y2 + ' ' + x2 + ' ' + y2);
    });
  }
  function encenderUnis(ids) {
    caja.classList.toggle('con-foco', !!ids.length);
    unis.forEach(function (u) { u.classList.toggle('on', ids.includes(u.dataset.u)); });
    lineas.forEach(function (x) { x.l.classList.toggle('on', ids.includes(x.u.dataset.u)); });
    posturas.forEach(function (p) { p.classList.toggle('on', p.dataset.us.split(' ').some(function (i) { return ids.includes(i); })); });
  }
  posturas.forEach(function (p) {
    p.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') encenderUnis(p.dataset.us.split(' ')); });
    p.addEventListener('pointerleave', function () { encenderUnis(fijado && UNIS[fijado] ? [fijado] : []); });
  });

  /* ---------- encender un concepto ---------- */
  function encender(id) {
    if (id === activo) return;
    activo = id;
    $$('.con.on').forEach(function (s) { s.classList.remove('on'); });
    if (id && !UNIS[id]) porId[id].usos.forEach(function (s) { s.classList.add('on'); });
    encenderUnis(id && UNIS[id] ? [id] : []);
    unir();
  }
  function unir() {
    hilos.textContent = '';
    if (!activo || UNIS[activo]) return;
    var previo = null;
    porId[activo].usos.forEach(function (s) {
      var r = s.getClientRects()[0];
      if (!r || r.bottom < 0 || r.top > innerHeight) return;
      var p = { x: r.left + r.width / 2, y: r.top, b: r.bottom };
      if (previo) {
        var y1 = p.y > previo.b ? previo.b : previo.y, y2 = p.y > previo.b ? p.y : p.b, l = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        var comba = Math.min(90, Math.abs(p.x - previo.x) * .25 + 24);
        l.setAttribute('d', 'M' + previo.x + ' ' + y1 + 'C' + (previo.x + comba) + ' ' + (y1 + (y2 - y1) * .4) + ' ' + (p.x + comba) + ' ' + (y1 + (y2 - y1) * .6) + ' ' + p.x + ' ' + y2);
        hilos.append(l);
      }
      previo = p;
    });
  }

  /* ---------- ficha con todas las menciones ---------- */
  function nuevo(tag, texto) { var e = document.createElement(tag); if (texto) e.textContent = texto; return e; }
  function extracto(el) {
    if (!el.matches('.con')) return el.matches('.uni') ? el.querySelector('span').textContent : Array.from(el.children).slice(el.matches('li') ? 0 : 1).map(function (x) { return x.textContent.trim(); }).filter(Boolean).slice(0, 2).join('. ');
    var b = el.closest('p, dd, dt, li, h3, td, th, button, .eje') || el, t = b.textContent.replace(/\s+/g, ' ').trim(), r = document.createRange();
    r.setStart(b, 0); r.setEndBefore(el);
    var i = r.toString().replace(/\s+/g, ' ').trimStart().length, a = Math.max(0, i - 34), z = Math.min(t.length, i + el.textContent.length + 44);
    if (a) a = t.indexOf(' ', a) + 1; if (z < t.length) z = t.lastIndexOf(' ', z);
    return (a ? '… ' : '') + t.slice(a, z) + (z < t.length ? ' …' : '');
  }
  // la ficha se pone al lado contrario, para no tapar la mención
  function acomodar(el) { var r = el.getClientRects()[0] || el.getBoundingClientRect(); ficha.classList.toggle('izq', r.left + Math.min(r.width, 300) / 2 > innerWidth * .5); }
  function saltar(el) {
    acomodar(el);
    var r = el.getBoundingClientRect(), enCarto = innerWidth <= 900 && el.closest('.capas__cuerpo');
    scrollTo({ top: scrollY + r.top + Math.min(r.height, 60) / 2 - innerHeight * (enCarto ? .52 : innerWidth <= 900 ? .3 : .4), behavior: document.body.classList.contains('quieto') ? 'instant' : 'smooth' });
    var b = el.matches('.con') ? el : el.matches('li') ? el : el.querySelector('strong') || el;
    b.classList.remove('destello'); void b.offsetWidth; b.classList.add('destello');
    setTimeout(function () { b.classList.remove('destello'); }, 2600);
  }
  function abrir(id, desde) {
    var c = porId[id]; fijado = id; origen = desde; encender(id);
    ficha.textContent = '';
    var cab = nuevo('header'), x = nuevo('button', 'Cerrar'); x.type = 'button'; x.onclick = function () { cerrar(true); };
    cab.append(nuevo('h3', c.nombre), x);
    var ol = nuevo('ol'), total = 0;
    function fila(titulo, texto, destino) {
      var li = nuevo('li'), b = nuevo('button'); b.type = 'button';
      b.append(nuevo('b', titulo), nuevo('span', texto)); b.onclick = function () { $$('[aria-current]', ol).forEach(function (o) { o.removeAttribute('aria-current'); }); li.setAttribute('aria-current', 'true'); saltar(destino); };
      if (destino === desde) li.setAttribute('aria-current', 'true');
      li.append(b); ol.append(li); total++;
    }
    c.usos.forEach(function (u) { fila(lugar(u), extracto(u), u); });
    (c.nodos || []).forEach(function (n) {
      var b = document.querySelector('[data-nodo="' + n + '"]');
      if (b && !c.usos.some(function (u) { return b.contains(u); })) fila(lugar(b), b.querySelector('strong').textContent, b);
    });
    var m = c.tema && $$('mark[data-tema]').find(function (k) { return k.dataset.tema === c.tema; });
    if (m) fila('Referencias', c.tema, m);
    ficha.append(cab, nuevo('p', 'Aparece en ' + total + ' partes'), ol);
    ficha.hidden = false; ficha.scrollTop = 0;
    acomodar(desde);
    x.focus({ preventScroll: true });
  }
  function cerrar(devolver) {
    if (ficha.hidden) return;
    ficha.hidden = true; fijado = null; encender(null);
    if (devolver && origen) (origen.matches('.con:not([tabindex])') ? document.body : origen).focus({ preventScroll: true });
  }

  document.addEventListener('pointerover', function (e) {
    if (e.pointerType !== 'mouse') return;
    if (document.body.classList.contains('pk')) return;
    var s = e.target.closest && e.target.closest('.con, .uni');
    if (e.target.closest && e.target.closest('.posturas') && !s) return;
    encender(s ? s.dataset.c || s.dataset.u : fijado);
  });
  // en captura: dentro de una frase subrayada, el concepto tiene prioridad sobre la frase
  document.addEventListener('click', function (e) {
    if (ficha.contains(e.target) || document.body.classList.contains('pk') || e.target.closest('dialog')) return;
    var s = e.target.closest('.con, .uni');
    if (s && !(s.matches('.con') && s.closest('button'))) { e.stopPropagation(); var id = s.dataset.c || s.dataset.u; if (fijado === id && origen === s) cerrar(true); else abrir(id, s); }
    else cerrar(false);
  }, true);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') cerrar(true);
    else if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.con')) { e.preventDefault(); abrir(e.target.dataset.c, e.target); }
  });
  window.conceptos = { lista: CONCEPTOS.filter(function (c) { return c.usos.length; }), unis: UNIS, abrir: abrir, saltar: saltar };
  var q = 0;
  addEventListener('scroll', function () { if (activo && !q) q = requestAnimationFrame(function () { q = 0; unir(); }); }, { passive: true });
  addEventListener('resize', trazar);
  document.fonts.ready.then(function () { trazar(); if (window.ResizeObserver) new ResizeObserver(trazar).observe(caja); });
})();
