/*
 * Confetti for the contact form's "sent" panel (designer's spec, Figma
 * comment 2026-12-09). main.js loads this file only when a message has been
 * sent, then calls launchConfetti({ origin: { x, y }, count }).
 *
 * Every piece is a small inline SVG (one <symbol> per shape, reused with
 * <use>) in the site's own colours. Each piece's flight is worked out once,
 * up front, as a handful of keyframes (burst up and out, slow down, fall
 * with a sideways sway, fade) and played with the Web Animations API: no
 * per-frame JavaScript. Only transform and opacity animate. Everything is
 * removed when the last piece lands.
 *
 * Tuning: change CONFIG below. Speeds are in px per second, angles in
 * degrees (-90 is straight up), times in milliseconds.
 */
(function () {
  'use strict';

  var CONFIG = {
    count: { desktop: 40, mobile: 24 }, // mobile = viewport under 768px wide
    lowEndShare: 0.6,       // share of pieces kept on low-end devices or Save-Data
    duration: [2600, 3400], // each piece's flight
    delay: [0, 160],        // pieces leave a little apart
    angle: -90,             // centre of the fan
    spread: 120,            // width of the fan
    speed: [560, 1050],     // launch speed
    drag: [0.32, 0.55],     // air drag time constant, in seconds: smaller slows sooner
    gravity: 620,           // pull down; pieces settle at gravity × drag px/s
    sway: [12, 40],         // sideways drift while falling, px
    size: [9, 16],          // piece size, px
    spin: [-540, 540],      // turns over the flight
    flipShare: 0.5,         // share of pieces with a fake 3D flip
    shapes: ['dot', 'triangle', 'plus', 'square', 'streamer'],
    colors: ['--magenta', '--purple', '--sun', '--green', '--salmon'], // CSS variables in css/site.css
    keyframes: 12,          // points sampled along each flight
    zIndex: 30              // above the page, below the menu (40) and cookie notice (60)
  };

  /* viewBox and markup for each shape; width/height scale of the piece. */
  var SHAPES = {
    dot: ['0 0 10 10', '<circle cx="5" cy="5" r="5"/>', 1, 1],
    triangle: ['0 0 10 9', '<path d="M5 0 10 9H0z"/>', 1, 0.9],
    plus: ['0 0 10 10', '<path d="M3.6 0h2.8v3.6H10v2.8H6.4V10H3.6V6.4H0V3.6h3.6z"/>', 1, 1],
    square: ['0 0 10 10', '<rect width="10" height="10"/>', 0.85, 0.85],
    streamer: ['0 0 3 12', '<rect width="3" height="12" rx="1.5"/>', 0.35, 1.4]
  };

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var overlay = null;
  var running = [];

  function between(range) { return range[0] + Math.random() * (range[1] - range[0]); }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }

  function reducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function lowEnd() {
    var connection = navigator.connection;
    return (navigator.hardwareConcurrency || 8) <= 4 ||
      Boolean(connection && connection.saveData) ||
      window.matchMedia('(prefers-reduced-data: reduce)').matches;
  }

  /** One fixed, click-through layer for the burst, made on first use. */
  function getOverlay() {
    if (overlay) return overlay;
    overlay = document.createElement('div');
    overlay.setAttribute('aria-hidden', 'true');
    overlay.style.cssText = 'position:fixed;inset:0;overflow:hidden;pointer-events:none;contain:strict;z-index:' + CONFIG.zIndex;
    var symbols = Object.keys(SHAPES).map(function (name) {
      return '<symbol id="confetti-' + name + '" viewBox="' + SHAPES[name][0] + '">' + SHAPES[name][1] + '</symbol>';
    }).join('');
    overlay.innerHTML = '<svg width="0" height="0" style="position:absolute">' + symbols + '</svg>';
    document.body.appendChild(overlay);
    return overlay;
  }

  function cleanUp() {
    running.forEach(function (animation) { animation.cancel(); });
    running = [];
    if (overlay) overlay.remove();
    overlay = null;
    document.removeEventListener('visibilitychange', onHidden);
    window.removeEventListener('pagehide', cleanUp);
  }

  function onHidden() {
    if (document.hidden) cleanUp();
  }

  /** Where a piece is t seconds after launch: launch speed fading under air
      drag, gravity pulling towards a steady fall, a sway that grows as the
      piece slows down. */
  function flight(piece, t) {
    var fade = 1 - Math.exp(-t / piece.drag);
    var fall = CONFIG.gravity * piece.drag;
    return {
      x: piece.vx * piece.drag * fade + piece.sway * Math.sin(piece.swayRate * t + piece.phase) * fade,
      y: piece.vy * piece.drag * fade + fall * (t - piece.drag * fade)
    };
  }

  function keyframesFor(piece) {
    var frames = [];
    var steps = CONFIG.keyframes - 1;
    for (var i = 0; i <= steps; i++) {
      var progress = i / steps;
      var at = flight(piece, progress * piece.duration / 1000);
      frames.push({
        offset: progress,
        transform: 'translate(' + at.x.toFixed(1) + 'px,' + at.y.toFixed(1) + 'px) rotate(' + (piece.spin * progress).toFixed(1) + 'deg)',
        opacity: progress < 0.72 ? 1 : 1 - (progress - 0.72) / 0.28
      });
    }
    return frames;
  }

  /**
   * Bursts confetti from origin (viewport px). Returns a promise that
   * settles once every piece is gone. A new burst replaces one still running.
   */
  function launchConfetti(options) {
    options = options || {};
    if (reducedMotion() || !document.body.animate) return Promise.resolve();
    cleanUp();

    var width = window.innerWidth;
    var origin = options.origin || { x: width / 2, y: window.innerHeight / 2 };
    var count = options.count || (width < 768 ? CONFIG.count.mobile : CONFIG.count.desktop);
    if (lowEnd()) count = Math.round(count * CONFIG.lowEndShare);
    // Narrow screens: a narrower throw, so pieces stay mostly on screen.
    var reach = Math.min(1, Math.max(0.45, width / 1000));
    var root = getOverlay();
    var styles = getComputedStyle(document.documentElement);
    var colors = CONFIG.colors.map(function (name) { return styles.getPropertyValue(name).trim(); })
      .filter(Boolean);
    var fragment = document.createDocumentFragment();
    var flights = [];

    for (var i = 0; i < count; i++) {
      var shape = pick(CONFIG.shapes);
      var size = between(CONFIG.size);
      var angle = (CONFIG.angle + (Math.random() - 0.5) * CONFIG.spread) * Math.PI / 180;
      var speed = between(CONFIG.speed);
      var piece = {
        vx: Math.cos(angle) * speed * reach,
        vy: Math.sin(angle) * speed,
        drag: between(CONFIG.drag),
        sway: between(CONFIG.sway) * (Math.random() < 0.5 ? -1 : 1),
        swayRate: between([3, 6]),
        phase: Math.random() * Math.PI * 2,
        spin: between(CONFIG.spin),
        duration: between(CONFIG.duration),
        delay: between(CONFIG.delay)
      };
      var w = size * SHAPES[shape][2];
      var h = size * SHAPES[shape][3];

      var el = document.createElement('span');
      el.style.cssText = 'position:absolute;left:' + (origin.x - w / 2).toFixed(1) + 'px;top:' + (origin.y - h / 2).toFixed(1) +
        'px;width:' + w.toFixed(1) + 'px;height:' + h.toFixed(1) + 'px;color:' + pick(colors) + ';opacity:0;will-change:transform,opacity';
      var svg = document.createElementNS(SVG_NS, 'svg');
      svg.setAttribute('width', '100%');
      svg.setAttribute('height', '100%');
      svg.setAttribute('fill', 'currentColor');
      svg.style.display = 'block';
      var use = document.createElementNS(SVG_NS, 'use');
      use.setAttribute('href', '#confetti-' + shape);
      svg.appendChild(use);
      el.appendChild(svg);
      fragment.appendChild(el);
      flights.push([el, svg, piece]);
    }
    root.appendChild(fragment);

    flights.forEach(function (entry) {
      var piece = entry[2];
      running.push(entry[0].animate(keyframesFor(piece), {
        duration: piece.duration,
        delay: piece.delay,
        easing: 'linear',
        fill: 'both'
      }));
      if (Math.random() < CONFIG.flipShare) {
        // Fake 3D: squash through zero and back, like a flat piece tumbling.
        var axis = Math.random() < 0.5 ? 'scaleX' : 'scaleY';
        var flip = between([260, 520]);
        running.push(entry[1].animate(
          [{ transform: axis + '(1)' }, { transform: axis + '(-1)' }],
          { duration: flip, delay: piece.delay, iterations: Math.ceil(piece.duration / flip), direction: 'alternate', easing: 'ease-in-out' }
        ));
      }
    });

    document.addEventListener('visibilitychange', onHidden);
    window.addEventListener('pagehide', cleanUp);

    var mine = running.slice();
    return Promise.all(mine.map(function (animation) { return animation.finished; }))
      .then(function () {
        if (running[0] === mine[0]) cleanUp();
      }, function () { /* cancelled: cleanUp already ran */ });
  }

  window.launchConfetti = launchConfetti;
  window.launchConfetti.CONFIG = CONFIG;
}());
