/* Índice en red: secciones, conceptos, universidades y referencias, unidos según dónde aparecen juntos. */
(function () {
  var NS = 'http://www.w3.org/2000/svg', dlg = document.getElementById('indice'), caja = dlg.querySelector('.red'), svg = caja.querySelector('svg'), pista = document.getElementById('pista'), ayuda = pista.textContent;
  var nodos, lazos, medida = '', foco = null;
  function datos() {
    var por = {}; nodos = []; lazos = [];
    function nodo(id, texto, tipo, ir) { if (!por[id]) { por[id] = { id: id, texto: texto, tipo: tipo, ir: ir, v: new Set() }; nodos.push(por[id]); } return por[id]; }
    function unir(a, b) { a = por[a]; b = por[b]; if (!a || !b || a === b || a.v.has(b)) return; a.v.add(b); b.v.add(a); lazos.push({ a: a, b: b }); }
    var C = window.conceptos, marca = {};
    window.motor.laminas.forEach(function (l) { nodo('s' + l.dataset.lamina, l.dataset.lamina, 'sec', function () { window.motor.ir(l); }); });
    var bloques = new Map();
    C.lista.forEach(function (c) {
      nodo(c.id, c.nombre, 'con', function () { C.saltar(c.usos[0]); C.abrir(c.id, c.usos[0]); });
      c.usos.forEach(function (u) {
        unir(c.id, 's' + u.closest('[data-lamina]').dataset.lamina);
        var b = u.closest('p, dd, li, tr'); if (b) { if (!bloques.has(b)) bloques.set(b, []); bloques.get(b).push(c.id); }
      });
    });
    bloques.forEach(function (ids) { ids.forEach(function (a, i) { ids.slice(i + 1).forEach(function (b) { unir(a, b); }); }); });
    document.querySelectorAll('mark[data-tema]').forEach(function (m) {
      var t = m.dataset.tema; if (!marca[t]) { marca[t] = m; nodo('t' + t, t, 'tema', function () { C.saltar(m); }); }
      unir('t' + t, 's' + m.closest('[data-lamina]').dataset.lamina);
      m.querySelectorAll('.con').forEach(function (x) { unir('t' + t, x.dataset.c); });
    });
    C.lista.forEach(function (c) { if (c.tema) unir(c.id, 't' + c.tema); });
    Object.keys(C.unis).forEach(function (k) {
      var u = C.unis[k], el = document.querySelector('.cuadrantes .uni[data-u="' + k + '"]');
      nodo('u' + k, u.nombre, 'uni', function () { C.saltar(el); }); unir('u' + k, 'sLas universidades'); unir('u' + k, 'tUniversidad en Chile');
      u.usos.forEach(function (x) { if (x.matches('li')) x.querySelectorAll('.con').forEach(function (y) { unir('u' + k, y.dataset.c); }); });
    });
    (window.referencias || []).forEach(function (r) {
      if (!r.titulo) return;
      var id = 'r' + r.titulo; nodo(id, r.autor || r.titulo, 'ref', function () { if (r.url) open(r.url, '_blank', 'noopener'); }).titulo = r.titulo;
      unir(id, r.tema[0] === '@' ? 's' + r.tema.slice(1) : 't' + r.tema);
    });
    nodos = nodos.filter(function (n) { return n.v.size; });
  }
  function partirTexto(t, n) { var l = ['']; t.split(' ').forEach(function (p) { var u = l[l.length - 1]; if (u && (u + ' ' + p).length > n) l.push(p); else l[l.length - 1] = u ? u + ' ' + p : p; }); if (l.length > 3) { l.length = 3; l[2] += '…'; } return l; }
  function el(tag, at, padre) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); if (padre) padre.append(e); return e; }

  function ordenar(W, H) {
    var s = 7; function azar() { s = (s * 16807) % 2147483647; return s / 2147483647; } // misma semilla: el mapa siempre queda igual
    var esc = Math.max(1, Math.min(1.7, W / 1440)), T = { sec: 21, con: 16.5, tema: 14.5, uni: 12.5, ref: 11.5 };
    nodos.forEach(function (n) {
      n.g = n.v.size; n.f = (T[n.tipo] + (n.tipo === 'con' ? Math.min(5, n.g * .25) : 0)) * esc; n.r = ({ sec: 9, con: 7, tema: 6, uni: 4, ref: 3 }[n.tipo] + Math.min(9, n.g * .45)) * esc;
      n.l = partirTexto(n.texto, n.tipo === 'sec' ? 18 : 22);
      n.an = Math.max.apply(null, n.l.map(function (x) { return x.length; })) * n.f * .5 + n.r * 2 + 6; n.al = Math.max(n.r * 2, n.l.length * n.f * 1.1) + 3;
      var a = azar() * 6.283, d = (n.tipo === 'ref' || n.tipo === 'uni' ? .42 : .2) * (0.7 + azar() * .5);
      n.x = W / 2 + Math.cos(a) * d * W; n.y = H / 2 + Math.sin(a) * d * H; n.vx = n.vy = 0;
    });
    for (var p = 0; p < 520; p++) {
      var calor = 1 - p / 520;
      for (var i = 0; i < nodos.length; i++) for (var j = i + 1; j < nodos.length; j++) {
        var a = nodos[i], b = nodos[j], dx = a.x - b.x || .1, dy = a.y - b.y || .1, d2 = dx * dx + dy * dy + 60, f = 5200 * esc * esc / d2 * calor, d = Math.sqrt(d2);
        a.vx += dx / d * f; a.vy += dy / d * f; b.vx -= dx / d * f; b.vy -= dy / d * f;
        if (p > 160) { // separar rótulos
          var ox = (a.an + b.an) / 2 - Math.abs(dx), oy = (a.al + b.al) / 2 - Math.abs(dy);
          if (ox > 0 && oy > 0) { if (oy < ox) { var q = oy / 2 * Math.sign(dy) * .7; a.y += q; b.y -= q; } else { q = ox / 2 * Math.sign(dx) * .7; a.x += q; b.x -= q; } }
        }
      }
      lazos.forEach(function (l) { var dx = l.b.x - l.a.x, dy = l.b.y - l.a.y, d = Math.hypot(dx, dy) || 1, f = (d - 170 * esc) * .008 * calor / Math.sqrt(Math.min(l.a.g, l.b.g)); l.a.vx += dx / d * f * 3; l.a.vy += dy / d * f * 3; l.b.vx -= dx / d * f * 3; l.b.vy -= dy / d * f * 3; });
      nodos.forEach(function (n) {
        var k = (n.tipo === 'sec' || n.tipo === 'con' ? .009 : .003) * calor; n.vx += (W / 2 - n.x) * k * .55; n.vy += (H / 2 - n.y) * k * 1.5;
        n.x += Math.max(-30, Math.min(30, n.vx)); n.y += Math.max(-30, Math.min(30, n.vy)); n.vx *= .6; n.vy *= .6;
        n.x = Math.max(n.an / 2 + 24, Math.min(W - n.an / 2 - 24, n.x)); n.y = Math.max(n.al / 2 + 64, Math.min(H - n.al / 2 - 30, n.y));
      });
    }
    // pasada final: solo separar rótulos que se pisan
    for (p = 0; p < 260; p++) {
      for (i = 0; i < nodos.length; i++) for (j = i + 1; j < nodos.length; j++) {
        a = nodos[i]; b = nodos[j]; dx = a.x - b.x || .1; dy = a.y - b.y || .1;
        ox = (a.an + b.an) / 2 + 4 - Math.abs(dx); oy = (a.al + b.al) / 2 + 3 - Math.abs(dy);
        if (ox > 0 && oy > 0) { if (oy < ox) { q = oy / 2 * Math.sign(dy); a.y += q; b.y -= q; } else { q = ox / 2 * Math.sign(dx); a.x += q; b.x -= q; } }
      }
      nodos.forEach(function (n) { n.x = Math.max(n.an / 2 + 24, Math.min(W - n.an / 2 - 24, n.x)); n.y = Math.max(n.al / 2 + 64, Math.min(H - n.al / 2 - 30, n.y)); });
    }
  }
  function dibujar() {
    var W = Math.max(innerWidth, 1100), H = Math.max(innerHeight, 860), m = W + 'x' + H + (window.referencias ? 1 : 0);
    if (m === medida) return; medida = m;
    datos(); ordenar(W, H);
    svg.textContent = ''; svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    nodos.forEach(function (n) { n.cx = n.x - n.an / 2 + n.r; });
    lazos.forEach(function (l) { l.e = el('line', { x1: l.a.cx, y1: l.a.y, x2: l.b.cx, y2: l.b.y }, svg); });
    nodos.forEach(function (n) {
      var g = n.e = el('g', { 'class': 'n n--' + n.tipo, tabindex: 0, role: n.tipo === 'ref' ? 'link' : 'button', 'aria-label': n.titulo ? n.texto + ': ' + n.titulo : n.texto }, svg);
      el('rect', { x: n.x - n.an / 2, y: n.y - n.al / 2, width: n.an, height: n.al, fill: 'transparent' }, g);
      el('circle', { cx: n.cx, cy: n.y, r: n.r }, g);
      var t = el('text', { 'font-size': n.f }, g);
      n.l.forEach(function (x, i) { el('tspan', { x: n.cx + n.r + 5, y: n.y + n.f * .35 + (i - (n.l.length - 1) / 2) * n.f * 1.05 }, t).textContent = x; });
      var toque = false;
      g.addEventListener('pointerdown', function (e) { toque = e.pointerType !== 'mouse' && foco !== n; });
      g.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') enfocar(n); });
      g.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') enfocar(null); });
      g.addEventListener('focus', function () { if (!toque) enfocar(n); });
      function ir() { if (n.tipo !== 'ref') { dlg.close(); window.pecha.cerrar(); } n.ir(); }
      g.addEventListener('click', function () { if (toque) { toque = false; enfocar(n); } else ir(); }); // en pantalla táctil: el primer toque muestra, el segundo va
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ir(); } });
    });
  }
  function enfocar(n) {
    foco = n; svg.classList.toggle('con-foco', !!n);
    nodos.forEach(function (x) { x.e.classList.toggle('on', !!n && (x === n || n.v.has(x))); });
    lazos.forEach(function (l) { l.e.classList.toggle('on', !!n && (l.a === n || l.b === n)); });
    pista.textContent = n ? n.texto + (n.titulo && n.titulo !== n.texto ? ': ' + n.titulo : '') + '. ' + n.v.size + (n.v.size === 1 ? ' conexión' : ' conexiones') : ayuda;
  }
  document.getElementById('bIndice').onclick = function () { dlg.showModal(); dibujar(); enfocar(null); caja.scrollTo((svg.clientWidth - innerWidth) / 2, (svg.clientHeight - innerHeight) / 2); };
  document.getElementById('bCerrar').onclick = function () { dlg.close(); };
  addEventListener('resize', function () { if (dlg.open) dibujar(); });
})();
