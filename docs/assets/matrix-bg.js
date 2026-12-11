/**
 * Matrix digital-rain background — Computer Security Project site.
 *
 * Creates its own <canvas> (no markup change needed), paints the classic
 * cascading katakana / hex / binary rain behind every page, and flips the
 * palette to a light-on-light variant when assistant.js paints the body a
 * light colour so the page stays readable.
 *
 * Adapted from the portfolio's matrix.js.
 */

(function () {
  'use strict';

  var FONT_SIZE = 16;
  var TAIL = 14;                       /* glyphs drawn per column stream */
  var FRAME_MS = 1000 / 30;            /* ~30 FPS: retro feel, low CPU */
  var CHARS = '0123456789' +
              '01' +
              '0123456789ABCDEF' +
              'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ';

  if (!document.body) return;

  /* ----------------------------------------------------------
     1. canvas
     ---------------------------------------------------------- */
  var canvas = document.getElementById('matrix-canvas');
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.id = 'matrix-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
  }

  var ctx = canvas.getContext ? canvas.getContext('2d') : null;
  if (!ctx) return;

  var motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  var staticMode = motionQuery.matches;

  var columns = 0;
  var drops = [];

  /* ----------------------------------------------------------
     2. sizing
     ---------------------------------------------------------- */
  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    columns = Math.max(1, Math.floor(canvas.width / FONT_SIZE));

    var next = [];
    for (var i = 0; i < columns; i++) {
      next[i] = (typeof drops[i] === 'number')
        ? drops[i]
        : -Math.floor(Math.random() * 40);   /* staggered start */
    }
    drops = next;

    if (staticMode) drawStatic();
  }

  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resizeCanvas, 150);
  });

  /* ----------------------------------------------------------
     3. a still frame for prefers-reduced-motion
     ---------------------------------------------------------- */
  function drawStatic() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = FONT_SIZE + 'px monospace';

    var cols = Math.floor(canvas.width / FONT_SIZE);
    var rows = Math.floor(canvas.height / FONT_SIZE);

    for (var c = 0; c < cols; c++) {
      for (var r = 0; r < rows; r++) {
        if (Math.random() > 0.26) continue;
        var alpha = (0.05 + Math.random() * 0.30).toFixed(3);
        ctx.fillStyle = 'rgba(0, 255, 65, ' + alpha + ')';
        ctx.fillText(
          CHARS.charAt(Math.floor(Math.random() * CHARS.length)),
          c * FONT_SIZE,
          (r + 1) * FONT_SIZE
        );
      }
    }
  }

  /* ----------------------------------------------------------
     4. animation loop
     ---------------------------------------------------------- */
  var lastTime = 0;
  var frameId = null;

  function draw(now) {
    frameId = requestAnimationFrame(draw);

    if (now - lastTime < FRAME_MS) return;
    lastTime = now;

    /* translucent overlay = the iconic fading trail */
    ctx.fillStyle = 'rgba(3, 7, 3, 0.1)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.font = FONT_SIZE + 'px monospace';
    ctx.textBaseline = 'alphabetic';

    for (var i = 0; i < drops.length; i++) {
      var head = drops[i];
      var x = i * FONT_SIZE;

      /* the whole stream: bright head fading into green tail */
      for (var t = 0; t < TAIL; t++) {
        var y = (head - t) * FONT_SIZE;
        if (y < 1 || y > canvas.height) continue;

        if (t === 0) {
          ctx.fillStyle = '#ffffff';
          ctx.shadowColor = '#00ff41';
          ctx.shadowBlur = 8;
        } else {
          ctx.shadowBlur = 0;
          ctx.fillStyle = 'rgba(0, 255, 65, ' +
            Math.max(0.16, 1 - 0.86 * t / TAIL).toFixed(3) + ')';
        }
        ctx.fillText(
          CHARS.charAt(Math.floor(Math.random() * CHARS.length)),
          x, y
        );
      }
      ctx.shadowBlur = 0;

      if (head * FONT_SIZE > canvas.height && Math.random() > 0.975) {
        drops[i] = 0;
      }
      drops[i]++;
    }
  }

  function start() {
    if (frameId !== null) return;
    if (staticMode) { drawStatic(); return; }
    lastTime = performance.now();
    frameId = requestAnimationFrame(draw);
  }

  function stop() {
    if (frameId !== null) {
      cancelAnimationFrame(frameId);
      frameId = null;
    }
  }

  /* pause when the tab is hidden */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop();
    else start();
  });

  if (motionQuery.addEventListener) {
    motionQuery.addEventListener('change', function (e) {
      staticMode = e.matches;
      if (staticMode) { stop(); drawStatic(); }
      else if (!document.hidden) start();
    });
  }

  /* ----------------------------------------------------------
     5. keep the text readable if the body gets a light colour
        (assistant.js "background" command)
     ---------------------------------------------------------- */
  function syncTone() {
    var value = getComputedStyle(document.body).backgroundColor || '';
    var rgb = value.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
    var light = false;

    if (rgb) {
      var lum = (0.2126 * rgb[1] + 0.7152 * rgb[2] + 0.0722 * rgb[3]) / 255;
      light = lum > 0.55;
    }
    document.documentElement.classList.toggle('matrix-light', light);
  }

  if (window.MutationObserver) {
    new MutationObserver(syncTone).observe(document.body, {
      attributes: true,
      attributeFilter: ['style', 'class']
    });
  }

  /* ----------------------------------------------------------
     6. go
     ---------------------------------------------------------- */
  resizeCanvas();
  syncTone();
  start();
})();
