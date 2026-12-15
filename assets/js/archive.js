/* ============================================================
   Javiera Alvear S. — comportamiento compartido del collage
   - Arrastrar: etiqueta, cards, objeto 3D y alfiler (si existen)
   - Hilos rojos desde el centro hacia cada card
   - Cards minimizadas que se abren al pasar el mouse
   - Alfiler: redimensionar y rotar
   ============================================================ */
(function () {
  var archive = document.querySelector('.ja-archive');
  if (!archive) return;
  var svg = document.querySelector('.ja-archive__thread');
  var cards = Array.prototype.slice.call(document.querySelectorAll('.ja-card'));
  var origin = { xPct: 0.5, yPct: 0.32 };
  var THRESHOLD = 4;

  var threads = svg ? cards.map(function (card) {
    var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    svg.appendChild(path);
    return { card: card, path: path };
  }) : [];

  function updateThreads() {
    if (!svg) return;
    var rect = archive.getBoundingClientRect();
    svg.setAttribute('viewBox', '0 0 ' + rect.width + ' ' + rect.height);
    var ox = rect.width * origin.xPct;
    var oy = rect.height * origin.yPct;
    threads.forEach(function (t) {
      var r = t.card.getBoundingClientRect();
      var cx = r.left - rect.left + r.width / 2;
      var cy = r.top - rect.top + r.height / 2;
      var dx = cx - ox, dy = cy - oy;
      var dist = Math.sqrt(dx * dx + dy * dy);
      var sag = Math.min(Math.max(dist * 0.18, 16), 90);
      var mx = (ox + cx) / 2;
      var my = (oy + cy) / 2 + sag;
      t.path.setAttribute('d', 'M ' + ox + ' ' + oy + ' Q ' + mx + ' ' + my + ' ' + cx + ' ' + cy);
    });
  }

  /* ---------- arrastrar ---------- */
  var pending = null;
  var dragEl = null;
  var offsetX = 0, offsetY = 0;

  function beginDrag(el, x, y) {
    var rect = archive.getBoundingClientRect();
    var r = el.getBoundingClientRect();
    el.style.left = (r.left - rect.left) + 'px';
    el.style.top = (r.top - rect.top) + 'px';
    el.style.right = 'auto';
    offsetX = x - r.left;
    offsetY = y - r.top;
    dragEl = el;
    el.classList.add('is-dragging');
  }

  function dragTo(x, y) {
    var rect = archive.getBoundingClientRect();
    var w = dragEl.offsetWidth, h = dragEl.offsetHeight;
    var nx = x - rect.left - offsetX;
    var ny = y - rect.top - offsetY;
    nx = Math.max(0, Math.min(nx, rect.width - w));
    ny = Math.max(0, Math.min(ny, rect.height - h));
    dragEl.style.left = nx + 'px';
    dragEl.style.top = ny + 'px';
    updateThreads();
  }

  function onPointerDown(el, x, y) { pending = { el: el, x: x, y: y }; }

  function onPointerMove(x, y) {
    if (dragEl) { dragTo(x, y); return; }
    if (!pending) return;
    if (Math.abs(x - pending.x) > THRESHOLD || Math.abs(y - pending.y) > THRESHOLD) {
      beginDrag(pending.el, x, y);
      dragTo(x, y);
    }
  }

  function onPointerUp() {
    if (dragEl) dragEl.classList.remove('is-dragging');
    dragEl = null;
    pending = null;
  }

  var label = document.querySelector('.ja-archive__label');
  var pin = document.querySelector('.ja-pin');
  var object3d = document.querySelector('.ja-object');
  var draggables = cards.concat([label, pin, object3d]).filter(Boolean);
  var NO_DRAG = '.ja-card__toggle, .ja-pin__resize, .ja-pin__rotate';

  draggables.forEach(function (el) {
    el.addEventListener('mousedown', function (e) {
      if (e.target.closest(NO_DRAG)) return;
      onPointerDown(el, e.clientX, e.clientY);
    });
    el.addEventListener('touchstart', function (e) {
      if (e.target.closest(NO_DRAG)) return;
      var t = e.touches[0];
      onPointerDown(el, t.clientX, t.clientY);
    }, { passive: true });
  });

  /* ---------- alfiler: redimensionar y rotar ---------- */
  var resizeState = null;
  var rotateState = null;
  var pinRotation = 0;

  function resizeMove(x) {
    if (!resizeState) return;
    var newWidth = resizeState.startWidth + (x - resizeState.startX);
    newWidth = Math.max(80, Math.min(newWidth, 900));
    pin.style.width = newWidth + 'px';
  }
  function endResize() {
    if (!resizeState) return;
    resizeState = null;
    pin.classList.remove('is-resizing');
  }
  function rotateMove(x, y) {
    if (!rotateState) return;
    var angle = Math.atan2(y - rotateState.cy, x - rotateState.cx) * 180 / Math.PI;
    pinRotation = rotateState.startRotation + (angle - rotateState.startAngle);
    pin.style.transform = 'rotate(' + pinRotation + 'deg)';
  }
  function endRotate() {
    if (!rotateState) return;
    rotateState = null;
    pin.classList.remove('is-rotating');
  }

  if (pin) {
    var beginResize = function (x) {
      resizeState = { startX: x, startWidth: pin.offsetWidth };
      pin.classList.add('is-resizing');
    };
    var beginRotate = function (x, y) {
      var rect = pin.getBoundingClientRect();
      var cx = rect.left + rect.width / 2;
      var cy = rect.top + rect.height / 2;
      rotateState = { cx: cx, cy: cy, startAngle: Math.atan2(y - cy, x - cx) * 180 / Math.PI, startRotation: pinRotation };
      pin.classList.add('is-rotating');
    };

    var pinResize = pin.querySelector('.ja-pin__resize');
    pinResize.addEventListener('mousedown', function (e) { e.stopPropagation(); beginResize(e.clientX); });
    pinResize.addEventListener('touchstart', function (e) {
      e.stopPropagation(); beginResize(e.touches[0].clientX);
    }, { passive: true });

    var pinRotate = pin.querySelector('.ja-pin__rotate');
    pinRotate.addEventListener('mousedown', function (e) { e.stopPropagation(); beginRotate(e.clientX, e.clientY); });
    pinRotate.addEventListener('touchstart', function (e) {
      e.stopPropagation(); var t = e.touches[0]; beginRotate(t.clientX, t.clientY);
    }, { passive: true });

    window.addEventListener('mousemove', function (e) { resizeMove(e.clientX); rotateMove(e.clientX, e.clientY); });
    window.addEventListener('touchmove', function (e) {
      if (!resizeState && !rotateState) return;
      var t = e.touches[0];
      resizeMove(t.clientX);
      rotateMove(t.clientX, t.clientY);
      e.preventDefault();
    }, { passive: false });
    window.addEventListener('mouseup', function () { endResize(); endRotate(); });
    window.addEventListener('touchend', function () { endResize(); endRotate(); });
  }

  /* ---------- cards: minimizar / abrir ---------- */
  function animateThreads(duration) {
    var start = performance.now();
    function step(now) {
      updateThreads();
      if (now - start < duration) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function cancelPendingMaxHeightReset(body) {
    if (body._maxHeightHandler) {
      body.removeEventListener('transitionend', body._maxHeightHandler);
      body._maxHeightHandler = null;
    }
  }

  function collapseCard(card, body) {
    var btn = card.querySelector('.ja-card__toggle');
    cancelPendingMaxHeightReset(body);
    body.style.maxHeight = body.scrollHeight + 'px';
    body.getBoundingClientRect();
    body.style.maxHeight = '0px';
    card.classList.add('is-minimized');
    if (btn) btn.setAttribute('aria-label', 'Maximizar');
    animateThreads(400);
  }

  function expandCard(card, body) {
    var btn = card.querySelector('.ja-card__toggle');
    cancelPendingMaxHeightReset(body);
    card.classList.remove('is-minimized');
    body.style.maxHeight = body.scrollHeight + 'px';
    var handler = function (ev) {
      if (ev.propertyName === 'max-height') {
        body.style.maxHeight = 'none';
        body.removeEventListener('transitionend', handler);
        body._maxHeightHandler = null;
      }
    };
    body._maxHeightHandler = handler;
    body.addEventListener('transitionend', handler);
    if (btn) btn.setAttribute('aria-label', 'Minimizar');
    animateThreads(400);
  }

  cards.forEach(function (card) {
    var body = card.querySelector('.ja-card__body');
    var btn = card.querySelector('.ja-card__toggle');

    if (btn) {
      btn.addEventListener('mousedown', function (e) { e.stopPropagation(); });
      btn.addEventListener('touchstart', function (e) { e.stopPropagation(); }, { passive: true });
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (card.classList.contains('is-minimized')) expandCard(card, body);
        else collapseCard(card, body);
      });
    }

    card.classList.add('is-minimized');
    body.style.maxHeight = '0px';
    if (btn) btn.setAttribute('aria-label', 'Maximizar');

    card.addEventListener('mouseenter', function () { expandCard(card, body); });
    card.addEventListener('mouseleave', function () { collapseCard(card, body); });
  });

  /* ---------- eventos globales ---------- */
  window.addEventListener('mousemove', function (e) { onPointerMove(e.clientX, e.clientY); });
  window.addEventListener('touchmove', function (e) {
    if (!dragEl && !pending) return;
    var t = e.touches[0];
    onPointerMove(t.clientX, t.clientY);
    if (dragEl) e.preventDefault();
  }, { passive: false });
  window.addEventListener('mouseup', onPointerUp);
  window.addEventListener('touchend', onPointerUp);
  window.addEventListener('resize', updateThreads);

  if (document.readyState === 'complete') updateThreads();
  else window.addEventListener('load', updateThreads);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(updateThreads);
})();
