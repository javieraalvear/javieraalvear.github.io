/* medIAG: motor de movimiento, adaptado del original
   (https://matias-pezoa.github.io/work/mediag-motion/) para una página con scroll.
   Títulos que se fragmentan, frases por palabra, cifras que cuentan, hebras de fondo,
   corte entre secciones y cursor que repele letras y hebras. */
(function () {
  var W = 1456, H = 819;
  var $ = function (s) { return document.querySelector(s); };
  var todos = function (s, r) { return Array.from((r || document).querySelectorAll(s)); };
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var motion = !(matchMedia('(prefers-reduced-motion: reduce)').matches || new URLSearchParams(location.search).has('still'));
  var laminas = todos('[data-lamina]'), titulos = todos('.titulo, .cover-title'), actual = -1;

  /* ---------- partir texto ---------- */
  function partir(el, modo) {
    if (el.dataset.partido) return;
    el.dataset.partido = modo;
    (function andar(n) {
      Array.from(n.childNodes).forEach(function (c) {
        if (c.nodeType === 1) return andar(c);
        if (c.nodeType !== 3) return;
        var f = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach(function (tok) {
          if (!tok) return;
          if (/^\s+$/.test(tok)) return f.append(' ');
          var w = document.createElement('span');
          w.className = modo === 'palabras' ? 'wd' : 'w';
          if (modo === 'palabras') w.textContent = tok;
          else Array.from(tok).forEach(function (ch) { var s = document.createElement('span'); s.className = 'ch'; s.textContent = ch; w.append(s); });
          f.append(w);
        });
        c.replaceWith(f);
      });
    })(el);
  }
  titulos.forEach(function (t) {
    if (t.matches('.titulo')) { // el lector de pantalla lee el título entero, no letra por letra
      var s = document.createElement('span'); s.setAttribute('aria-hidden', 'true');
      t.setAttribute('aria-label', t.textContent.trim()); s.append.apply(s, Array.from(t.childNodes)); t.append(s);
    }
    var orig = t.querySelector('.orig'), texto = t.textContent.trim();
    partir(orig || t, 'letras');
    if (orig) for (var i = 0; i < 9; i++) {
      var b = document.createElement('span');
      b.className = 'band'; b.textContent = texto; b.setAttribute('aria-hidden', 'true');
      b.style.clipPath = 'inset(' + i * 11.1 + '% 0 ' + (100 - (i + 1) * 11.1) + '% 0)';
      t.append(b);
    }
  });

  /* ---------- fragmentación ---------- */
  var MODOS = [
    function () { return [rnd(-160, 160), rnd(-110, 110), rnd(-120, 120), rnd(.2, 2.6), rnd(.2, 2.6)]; },                    // estallido
    function () { return [rnd(-14, 14), rnd(40, 120) * (Math.random() < .5 ? -1 : 1), 0, rnd(.15, .5), rnd(3, 6)]; },        // estiramiento
    function () { return [rnd(-420, -120), rnd(-8, 8), rnd(-8, 8), rnd(2, 5), rnd(.1, .4)]; },                                // barrido
    function () { return [rnd(-40, 40), rnd(-260, -120), rnd(-200, 200), 1, 1]; }                                             // lluvia
  ];
  function estallar(el, modo, base, fuerza) {
    el.classList.remove('espera', 'sale');
    todos('.ch', el).forEach(function (c, i) {
      var v = MODOS[modo % 4](), p = { dx: v[0] * fuerza + 'px', dy: v[1] * fuerza + 'px', r: v[2] + 'deg', sx: v[3], sy: v[4], d: base + i * 14 + rnd(0, 220) + 'ms', t: rnd(.8, 1.35) + 's', b: rnd(2, 10) + 'px', ox: rnd(-260, 260) + 'px', oy: rnd(-200, 200) + 'px', or: rnd(-180, 180) + 'deg', o: rnd(0, 140) + 'ms' };
      for (var k in p) c.style.setProperty('--' + k, p[k]);
      c.classList.remove('a'); void c.offsetWidth; c.classList.add('a');
    });
  }
  function cortar(el, n) {
    if (!motion) return;
    (function cuadro(k) {
      todos('.band', el).forEach(function (b) { b.style.setProperty('--sx', (Math.random() < .55 ? rnd(-60, 60) : 0) + 'px'); });
      el.classList.add('cortando');
      setTimeout(function () { if (k < n && motion) cuadro(k + 1); else el.classList.remove('cortando'); }, 55 + rnd(0, 50));
    })(1);
  }
  function contar(el, espera) {
    var fin = el.dataset.fin || (el.dataset.fin = el.textContent), t0 = performance.now() + espera;
    el.textContent = '0';
    (function tic(t) {
      var p = motion ? Math.max(0, Math.min(1, (t - t0) / 1200)) : 1;
      el.textContent = p >= 1 ? fin : Math.round(fin * (1 - Math.pow(1 - p, 4)));
      if (p < 1) requestAnimationFrame(tic);
    })(performance.now());
  }

  /* ---------- entradas al hacer scroll ---------- */
  todos('.ensayo > p, .ensayo > blockquote, .capas > p, .sesion > p, .sesion > blockquote, .sesion > ul, .sesion__cab').forEach(function (p) { p.classList.add('rise'); });
  var sueltos = todos('.rise, [data-fx="words"], [data-grupo]').filter(function (e) { return !e.closest('#pk') && (e.hasAttribute('data-grupo') || !e.closest('[data-grupo]')); });
  function piezas(e) { return e.hasAttribute('data-grupo') ? todos('.rise, .draw', e) : [e]; }
  function entrar(e) {
    if (e.matches('[data-fx="words"]')) {
      partir(e, 'palabras'); e.classList.remove('espera');
      todos('.wd', e).forEach(function (w, i) { w.style.setProperty('--d', 150 + i * 38 + 'ms'); w.classList.add('a'); });
      return;
    }
    piezas(e).forEach(function (p, i) {
      p.style.setProperty('--d', (p.dataset.d || i * 90) + 'ms'); p.classList.remove('espera'); p.classList.add('a');
    });
    todos('[data-count]', e).forEach(function (c, i) { contar(c, 250 + i * 120); });
  }
  document.addEventListener('animationend', function (e) {
    if (e.target.classList && e.target.classList.contains('a')) e.target.classList.remove('a');
  });
  var ver = new IntersectionObserver(function (es) {
    es.forEach(function (x) {
      if (!x.isIntersecting && x.boundingClientRect.top > 0) return;
      ver.unobserve(x.target); entrar(x.target);
    });
  }, { rootMargin: '0px 0px -10% 0px' });
  // los títulos se recomponen al entrar y estallan al irse por arriba
  function revisarTitulos() {
    titulos.forEach(function (t, i) {
      var r = t.getBoundingClientRect(), portada = t.matches('.cover-title');
      var dentro = r.top > (portada ? innerHeight * .04 : -r.height * .3) && r.top < innerHeight * .88;
      if (dentro && t._v !== 1) {
        t._v = 1; estallar(t, portada ? 0 : i, portada ? 250 : 60, portada ? 2.2 : 1);
        if (portada) setTimeout(function () { if (t._v === 1) cortar(t, 7); }, 1900);
        setTimeout(medir, 2000);
      } else if (!dentro && t._v === 1) { t._v = 0; if (r.top < innerHeight * .5) t.classList.add('sale'); else t.classList.add('espera'); }
    });
  }

  /* ---------- cursor: repele letras ---------- */
  var letras = [], raton = { x: -999, y: -999 }, enCola = false;
  function medir() {
    letras = todos('.titulo .ch, .cover-title .ch').map(function (c) { var r = c.getBoundingClientRect(); return { c: c, x: r.left + r.width / 2 + scrollX, y: r.top + r.height / 2 + scrollY }; });
  }
  addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    raton.x = e.clientX; raton.y = e.clientY;
    if (!motion || enCola) return; enCola = true;
    requestAnimationFrame(function () {
      enCola = false;
      var R = Math.max(90, innerWidth * .082);
      letras.forEach(function (l) {
        var dx = l.x - scrollX - raton.x, dy = l.y - scrollY - raton.y, d = Math.hypot(dx, dy) || 1;
        if (d < R) { var f = Math.pow(1 - d / R, 2) * R * .38; l.c.style.translate = dx / d * f + 'px ' + dy / d * f + 'px'; l.on = true; }
        else if (l.on) { l.c.style.translate = ''; l.on = false; }
      });
    });
  });
  (function reposo() {
    setTimeout(function () {
      if (motion && !document.hidden) {
        var t = titulos.find(function (x) { return x._v === 1; }), chs = t ? todos('.ch', t) : [];
        if (chs.length) {
          var c = chs[Math.random() * chs.length | 0]; c.classList.add('gl'); setTimeout(function () { c.classList.remove('gl'); }, 90 + rnd(0, 120));
          if (t.matches('.cover-title') && Math.random() < .5) cortar(t, 4);
        }
      }
      reposo();
    }, rnd(2600, 5200));
  })();

  /* ---------- hebras de fondo ---------- */
  var hebras = (function () {
    var cv = $('#hebras'), cx = cv.getContext('2d'), L = [], k = 1, ox = 0, dpr = 1, t = 0, alfa = 0, meta = 1, crece = 0, amp = 1, antes = 0, salto = false, id = 0;
    for (var i = 0; i < 190; i++) {
      var ax = 400 + Math.pow(Math.random(), .8) * 1080 + rnd(-10, 10), ay = 182 + rnd(-5, 6);
      var ux = ax + rnd(-130, 110), uy = rnd(-20, 150), bx = ax + rnd(-110, 260) * (Math.random() < .3 ? .4 : 1), by = ay + rnd(170, 650);
      L.push({ ax: ax, ay: ay, r: [[ax + rnd(-40, 40), ay - rnd(20, 60), ux + rnd(-40, 40), uy + rnd(10, 60), ux, uy, Math.random() < .8], [ax + rnd(-90, 90), ay + rnd(60, 260), bx + rnd(-160, 160), by - rnd(60, 280), bx, by, Math.random() < .55]], ph: rnd(0, 6.28), f: rnd(.25, .7), er: rnd(2.6, 4.6), dl: rnd(0, .5) });
    }
    function bez(a, b, c, d, t) { var u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; }
    function pintar() {
      cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height);
      if (alfa < .004) return;
      cx.setTransform(k * dpr, 0, 0, k * dpr, ox * dpr, 0); cx.globalAlpha = alfa;
      var lin = new Path2D(), pts = new Path2D(), fin = new Path2D(), mx = (raton.x - ox) / k, my = raton.y / k;
      L.forEach(function (s) {
        var g = Math.max(0, Math.min(1, (crece - s.dl) / (1 - s.dl)));
        if (g <= 0) return;
        var v = Math.sin(t * s.f + s.ph) * 14 * amp, v2 = Math.cos(t * s.f * .8 + s.ph) * 22 * amp;
        s.r.forEach(function (b) {
          var p = [s.ax, s.ay, b[0] + v * .4, b[1], b[2] + v, b[3], b[4] + v2, b[5] + v * .3];
          var dx = p[6] - mx, dy = p[7] - my, d = Math.hypot(dx, dy) || 1;
          if (d < 160) { var e = (1 - d / 160) * 70; p[6] += dx / d * e; p[7] += dy / d * e; p[4] += dx / d * e * .5; p[5] += dy / d * e * .5; }
          var x = p[0], y = p[1];
          lin.moveTo(x, y);
          for (var q = 1, n = Math.ceil(44 * g); q <= n; q++) {
            x = bez(p[0], p[2], p[4], p[6], q / 44); y = bez(p[1], p[3], p[5], p[7], q / 44);
            lin.lineTo(x, y); if (q % 2 === 0) pts.rect(x - .6, y - .6, 1.2, 1.2);
          }
          if (b[6] && g >= 1) { fin.moveTo(x + s.er, y); fin.arc(x, y, s.er, 0, 6.283); }
        });
        if (g > .1) { fin.moveTo(s.ax + 2.8, s.ay); fin.arc(s.ax, s.ay, 2.8, 0, 6.283); }
      });
      cx.strokeStyle = 'rgba(220,220,215,.17)'; cx.lineWidth = .8; cx.stroke(lin);
      cx.fillStyle = 'rgba(230,230,225,.55)'; cx.fill(pts);
      cx.fillStyle = 'rgba(205,205,200,.88)'; cx.fill(fin);
    }
    function cuadro(ahora) {
      id = motion ? requestAnimationFrame(cuadro) : 0;
      salto = !salto;
      if (motion && meta < .5 && alfa < .12 && salto) return; // de fondo tenue, a media velocidad
      var dt = motion ? Math.min(50, ahora - antes || 16) : 0; antes = ahora; t += dt / 1000;
      alfa = motion ? alfa + (meta - alfa) * .06 : meta; amp += (1 - amp) * .04;
      crece = motion ? Math.min(1, crece + dt / 2600) : 1;
      pintar();
    }
    function pedir() { if (!id) id = requestAnimationFrame(cuadro); }
    return {
      medir: function () { dpr = Math.min(1.5, devicePixelRatio || 1); k = Math.max(innerWidth / W, innerHeight / H); ox = innerWidth - W * k; cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; pedir(); },
      modo: function (m) { meta = m; pedir(); }, agitar: function () { amp = 7; }, pedir: pedir
    };
  })();

  /* ---------- corte entre secciones ---------- */
  var cc = $('#corte'), cg = cc.getContext('2d'), ultimo = 0;
  function corte(dir) {
    if (!motion || performance.now() - ultimo < 900) return;
    ultimo = performance.now(); hebras.agitar();
    return; // sin líneas al cambiar de sección o de lámina: solo se agitan las hebras
    var f = 0;
    (function cuadro() {
      cg.clearRect(0, 0, cc.width, cc.height);
      if (f++ >= 9) return;
      for (var i = 0, n = 5 + (Math.random() * 9 | 0), w = cc.width, h = cc.height; i < n; i++) {
        cg.fillStyle = 'rgba(239,239,235,' + rnd(.15, .9) + ')';
        cg.fillRect(dir > 0 ? rnd(-w * .14, w * .6) : rnd(w * .2, w), Math.random() * h, rnd(w * .05, w * .7), Math.random() < .8 ? rnd(1, 3) : rnd(8, 40));
      }
      requestAnimationFrame(cuadro);
    })();
  }

  /* ---------- recorrido ---------- */
  function enPecha() { return document.body.classList.contains('pk'); }
  function paso(d) { if (enPecha()) pecha.ir(pecha.n + d); else ir(actual + d); }
  function ir(i) { i = Math.max(0, Math.min(laminas.length - 1, i)); scrollTo({ top: i ? laminas[i].getBoundingClientRect().top + scrollY : 0, behavior: motion ? 'smooth' : 'instant' }); }
  var pedido = 0;
  function leer() {
    pedido = 0;
    if (enPecha()) return;
    var i = 0, max = document.documentElement.scrollHeight - innerHeight;
    laminas.forEach(function (l, n) { if (l.getBoundingClientRect().top < innerHeight * .5) i = n; });
    $('#avance i').style.transform = 'scaleX(' + (max > 0 ? scrollY / max : 0) + ')';
    if (i !== actual) {
      if (actual >= 0) corte(i > actual ? 1 : -1);
      actual = i;
      hebras.modo(i === 0 ? 1 : i === laminas.length - 1 ? .55 : .1);
      $('#seccion').textContent = (laminas[i].dataset.mod ? laminas[i].dataset.mod + '. ' : '') + laminas[i].dataset.lamina;
      $('#cuenta').textContent = i + 1 + ' / ' + laminas.length;
      $('#bAntes').disabled = i === 0; $('#bLuego').disabled = i === laminas.length - 1;
    }
    if (motion) revisarTitulos();
  }
  function pedir() { if (!pedido) pedido = requestAnimationFrame(leer); }
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', function () { ajustar(); pedir(); });
  function ajustar() { cc.width = innerWidth; cc.height = innerHeight; hebras.medir(); medir(); }

  function aplicar(v) {
    motion = v;
    document.body.classList.toggle('quieto', !v); document.body.classList.toggle('mov', v);
    $('#bMotion').textContent = 'Motion: ' + (v ? 'sí' : 'no'); $('#bMotion').setAttribute('aria-pressed', v);
    todos('.carto svg').forEach(function (s) { if (v) s.unpauseAnimations(); else s.pauseAnimations(); });
    if (v) {
      sueltos.forEach(function (e) { if (e.getBoundingClientRect().top > innerHeight * .9 || e.closest('.portada')) { (e.matches('[data-fx="words"]') ? [e] : piezas(e)).forEach(function (p) { p.classList.add('espera'); }); ver.observe(e); } });
      titulos.forEach(function (t) { t._v = 0; t.classList.add('espera'); });
    } else {
      ver.disconnect();
      todos('.espera').forEach(function (e) { e.classList.remove('espera'); });
      todos('.sale').forEach(function (e) { e.classList.remove('sale'); });
      todos('.a').forEach(function (e) { e.classList.remove('a'); });
      letras.forEach(function (l) { l.c.style.translate = ''; });
    }
    hebras.pedir(); leer();
  }
  $('#bMotion').onclick = function () { aplicar(!motion); };
  $('#bAntes').onclick = function () { paso(-1); }; $('#bLuego').onclick = function () { paso(1); };
  addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey || $('#indice').open) return;
    var k = e.key.toLowerCase();
    if (k === 'arrowright') paso(1); else if (k === 'arrowleft') paso(-1);
    else if (k === 'i') $('#bIndice').click(); else if (k === 'm') aplicar(!motion);
  });

  /* los tres cruces y el diagrama se iluminan juntos */
  todos('.cruces li').forEach(function (li) {
    function marcar(v) { li.classList.toggle('on', v); todos('.venn [data-v]').forEach(function (c) { c.classList.toggle('on', v && c.dataset.v.split(' ').includes(li.dataset.v)); }); }
    li.addEventListener('pointerenter', function () { marcar(true); }); li.addEventListener('pointerleave', function () { marcar(false); });
    li.addEventListener('focus', function () { marcar(true); }); li.addEventListener('blur', function () { marcar(false); });
  });

  // lo que usan el pechakucha y el índice
  window.motor = {
    activo: function () { return motion; },
    lamina: function (el, n) { // entrada de una lámina, como en la presentación
      corte(1);
      hebras.modo(el.matches('.lam--cover') ? 1 : .1);
      if (!motion) return;
      todos('.lam__t, .cover-lam', el).forEach(function (t) { partir(t, 'letras'); estallar(t, n, 80, 1); });
      todos('.frase', el).forEach(entrarFrase);
      todos('.rise, .draw, .entrada, .portada__bajada, .portada__autores', el).forEach(function (p, i) { p.classList.add('rise'); p.style.setProperty('--d', 250 + i * 80 + 'ms'); p.classList.remove('a'); void p.getBoundingClientRect(); p.classList.add('a'); });
      todos('[data-count]', el).forEach(function (c, i) { contar(c, 350 + i * 120); });
    },
    volver: function () { actual = -1; leer(); }, ir: function (l) { ir(laminas.indexOf(l)); }, laminas: laminas
  };
  function entrarFrase(e) { partir(e, 'palabras'); todos('.wd', e).forEach(function (w, i) { w.style.setProperty('--d', 250 + i * 38 + 'ms'); w.classList.remove('a'); void w.offsetWidth; w.classList.add('a'); }); }

  document.fonts.ready.then(function () { ajustar(); aplicar(motion); if (location.hash === '#pechakucha') pecha.abrir(); });
})();
