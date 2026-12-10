/*
 * Load animations (designer's spec, Figma comment 2026-12-09): one system
 * for the whole site, switched on per element with one attribute. Timings
 * follow the reference the designer picked (holographik.co, studied
 * 2026-12-09), not its code.
 *
 *   data-reveal="image"  the image (or the box holding it) fades in while
 *                        rising 22px, and the picture settles from a 3%
 *                        zoom (the reference's work page). It waits until
 *                        the image is loaded and decoded, so nothing
 *                        half-loaded ever shows.
 *   data-reveal="text"   each word drops in from just above its line and
 *                        fades in (the reference's project heading). Long
 *                        headings (3+ lines) move line by line instead.
 *                        An element with no text (the home logo) drops in
 *                        as one piece.
 *
 * Optional: data-reveal-scale="0" turns the zoom off for that element.
 *           data-reveal-now on an image starts it as soon as it is on
 *           screen and loaded, ahead of the headings, without moving the
 *           headings' timing (About portrait, designer's comment
 *           2026-12-10).
 *
 * Everything starts when it scrolls into view (one shared
 * IntersectionObserver), once only. Things already on screen at load run
 * as one sequence: headings first, then images. Items that come into view
 * together are staggered in reading order (top to bottom, left to right),
 * 70ms apart, at most 8 steps.
 *
 * Safety: css/site.css hides these elements only on .js pages, and the
 * inline script in each page's <head> shows everything again after 3s if
 * this file never ran (html.reveal-off). Reduced motion: a short fade, no
 * movement. Only transform, opacity and clip-path animate.
 *
 * Tuning: change CONFIG below (times in ms).
 */
(function () {
  'use strict';

  var CONFIG = {
    image: {
      fade: 600, fadeEasing: 'ease',                              // opacity 0 → 1
      rise: 850, riseEasing: 'cubic-bezier(.22, 1, .36, 1)',      // up into place
      distance: 22,                                               // px it rises
      zoom: 1400, zoomEasing: 'cubic-bezier(.16, 1, .3, 1)',      // picture settles
      zoomFrom: 1.03                                              // 1 = no zoom
    },
    text: {
      drop: 1250, dropEasing: 'cubic-bezier(.16, 1, .3, 1)',      // down into place
      fade: 900, fadeEasing: 'ease',
      from: '-105%',                                              // starts just above its line
      split: 'auto',              // 'words', 'lines', or 'auto' (lines when 3+ lines)
      stagger: 70,                // between words (or lines)
      startDelay: 40,
      maxStagger: 600             // cap for one heading
    },
    stagger: 70,                  // between items that appear together
    maxSteps: 8,                  // the 9th item onwards goes with the 8th
    threshold: 0,                 // start as soon as any of it is in view
    rootMargin: '0px',
    fontWait: 1500,               // longest wait for web fonts before splitting text
    reducedMotion: 'fade',        // 'fade' (opacity only) or 'none' (show at once)
    fadeDuration: 400
  };

  var root = document.documentElement;
  if (!('IntersectionObserver' in window) || !root.animate) {
    root.classList.add('reveal-off');
    return;
  }
  root.classList.add('reveal-ready');

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var started = performance.now();
  var firstSequence = true;

  /* ------------------------------------------------------------ helpers */

  function done(el) {
    el.classList.add('is-revealed');
    el.style.willChange = '';
    el.dispatchEvent(new CustomEvent('revealend', { bubbles: true }));
  }

  function afterAll(animations, el) {
    Promise.all(animations.map(function (a) { return a.finished; })).then(function () {
      done(el);
      animations.forEach(function (a) { a.cancel(); });
    }, function () { done(el); });
  }

  /** Resolves once the element's picture can be painted at once: the img
      loaded and decoded, or a video's poster decoded. Never rejects. */
  function ready(el) {
    var media = el.matches('img, video') ? el : el.querySelector('img, video');
    if (!media) return Promise.resolve();
    if (media.tagName === 'VIDEO') {
      if (!media.poster) return Promise.resolve();
      var poster = new Image();
      poster.src = media.poster;
      return poster.decode().catch(function () {});
    }
    var loaded = media.complete ? Promise.resolve() : new Promise(function (resolve) {
      media.addEventListener('load', resolve, { once: true });
      media.addEventListener('error', resolve, { once: true });
    });
    return loaded.then(function () { return media.decode ? media.decode().catch(function () {}) : null; });
  }

  function fade(el, delay) {
    if (CONFIG.reducedMotion === 'none') { done(el); return; }
    afterAll([el.animate([{ opacity: 0 }, { opacity: 1 }],
      { duration: CONFIG.fadeDuration, delay: delay, easing: 'ease-out', fill: 'both' })], el);
  }

  /* -------------------------------------------------------------- image */

  function revealImage(el, delay) {
    if (reduce.matches) { fade(el, delay); return; }
    var c = CONFIG.image;
    function timing(duration, easing) { return { duration: duration, delay: delay, easing: easing, fill: 'both' }; }
    var zoom = el.getAttribute('data-reveal-scale') === '0' ? 1 : c.zoomFrom;
    var animations = [
      el.animate([{ opacity: 0 }, { opacity: 1 }], timing(c.fade, c.fadeEasing)),
      el.animate([{ translate: '0 ' + c.distance + 'px' }, { translate: '0 0' }], timing(c.rise, c.riseEasing))
    ];
    el.style.willChange = 'opacity, translate';

    if (el.matches('img, video')) {
      // A bare image: zoom the image itself, clipped to its own box (worked
      // out at a few points) so it never spills over its neighbours.
      var css = getComputedStyle(el);
      if (css.transform !== 'none') zoom = 1; // already moved by other CSS
      if (zoom !== 1) {
        var origin = css.transformOrigin.split(' ').map(parseFloat);
        var w = el.offsetWidth || 1;
        var h = el.offsetHeight || 1;
        var frames = [];
        for (var i = 0; i <= 6; i++) {
          var p = i / 6;
          var s = 1 + (zoom - 1) * (1 - p);
          var k = 1 - 1 / s;
          frames.push({
            offset: p,
            scale: String(s),
            clipPath: 'inset(' + (origin[1] * k).toFixed(2) + 'px ' + ((w - origin[0]) * k).toFixed(2) + 'px ' +
              ((h - origin[1]) * k).toFixed(2) + 'px ' + (origin[0] * k).toFixed(2) + 'px)'
          });
        }
        animations.push(el.animate(frames, timing(c.zoom, c.zoomEasing)));
      }
    } else {
      // A box holding the picture: the picture inside settles from the
      // zoom, clipped to the box while it does.
      var inner = zoom !== 1 && el.querySelector('img, video');
      if (inner) {
        animations.push(el.animate([{ clipPath: 'inset(0)' }, { clipPath: 'inset(0)' }], timing(c.zoom, 'linear')));
        inner.style.willChange = 'scale';
        var settle = inner.animate([{ scale: String(zoom) }, { scale: '1' }], timing(c.zoom, c.zoomEasing));
        settle.finished.then(function () { inner.style.willChange = ''; }, function () {});
        animations.push(settle);
      }
    }
    afterAll(animations, el);
  }

  /* --------------------------------------------------------------- text */

  /** Wraps every word in its own mask; with no text, wraps the whole
      content as one piece. Returns the moving pieces. */
  function split(el) {
    var pieces = [];
    var label = el.textContent.replace(/\s+/g, ' ').trim();
    var hide = label && /^H[1-6]$/.test(el.tagName);
    if (hide) el.setAttribute('aria-label', label);

    function mask(content, block) {
      var outer = document.createElement('span');
      var inner = document.createElement('span');
      outer.className = 'reveal-mask' + (block ? ' reveal-mask--block' : '');
      inner.className = 'reveal-mask__in';
      if (hide) outer.setAttribute('aria-hidden', 'true');
      if (typeof content === 'string') inner.textContent = content;
      else inner.appendChild(content);
      outer.appendChild(inner);
      pieces.push(inner);
      return outer;
    }

    if (!label) {
      var all = document.createDocumentFragment();
      while (el.firstChild) all.appendChild(el.firstChild);
      el.appendChild(mask(all, true));
      return pieces;
    }

    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (node) {
      if (!node.nodeValue.trim()) return;
      var frag = document.createDocumentFragment();
      node.nodeValue.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        frag.appendChild(/^\s+$/.test(part) ? document.createTextNode(part) : mask(part, false));
      });
      node.parentNode.replaceChild(frag, node);
    });
    return pieces;
  }

  /** The pieces of a split heading, grouped into the steps they move in:
      one step per word, or per line for long headings. */
  function steps(pieces) {
    var lines = [];
    var lastTop = null;
    pieces.forEach(function (piece) {
      var top = Math.round(piece.parentNode.getBoundingClientRect().top);
      if (lastTop === null || Math.abs(top - lastTop) > 4) lines.push([]);
      lines[lines.length - 1].push(piece);
      lastTop = top;
    });
    var mode = CONFIG.text.split;
    if (mode === 'auto') mode = lines.length >= 3 ? 'lines' : 'words';
    return mode === 'lines' ? lines : pieces.map(function (piece) { return [piece]; });
  }

  function revealText(el, delay) {
    if (reduce.matches) { fade(el, delay); return 0; }
    var c = CONFIG.text;
    var groups = steps(el._revealPieces || []);
    var step = groups.length > 1 ? Math.min(c.stagger, c.maxStagger / (groups.length - 1)) : 0;
    var animations = [];
    groups.forEach(function (group, index) {
      var at = delay + c.startDelay + index * step;
      group.forEach(function (piece) {
        piece.style.willChange = 'transform, opacity';
        animations.push(piece.animate(
          [{ transform: 'translateY(' + c.from + ')' }, { transform: 'translateY(0)' }],
          { duration: c.drop, delay: at, easing: c.dropEasing, fill: 'both' }));
        animations.push(piece.animate([{ opacity: 0 }, { opacity: 1 }],
          { duration: c.fade, delay: at, easing: c.fadeEasing, fill: 'both' }));
      });
    });
    Promise.all(animations.map(function (a) { return a.finished; })).then(function () {
      (el._revealPieces || []).forEach(function (piece) { piece.style.willChange = ''; });
    }, function () {});
    afterAll(animations, el);
    // How long until the rest of the first screen may follow (the
    // reference starts the details 40 + 50ms per word (up to 4) + 180ms in).
    return c.startDelay + Math.min(groups.length, 4) * 50 + 180;
  }

  /* ------------------------------------------------------------ trigger */

  var batch = [];
  var flushTimer = 0;

  /** Items that came into view within the same 30ms go as one batch. */
  function flush() {
    flushTimer = 0;
    var items = batch.splice(0);
    var first = firstSequence && performance.now() - started < 1500;
    firstSequence = false;
    // Reading order; on the first screen, headings go before images.
    items.sort(function (a, b) {
      if (first && a.text !== b.text) return a.text ? -1 : 1;
      if (Math.abs(a.box.top - b.box.top) > 8) return a.box.top - b.box.top;
      return a.box.left - b.box.left;
    });
    var at = performance.now();
    var textSteps = 0;
    var imageSteps = 0;
    var imagesAfter = 0;
    items.forEach(function (item) {
      if (item.text) {
        var lead = revealText(item.el, Math.min(textSteps++, CONFIG.maxSteps - 1) * CONFIG.stagger);
        if (first && !imagesAfter) imagesAfter = lead;
        return;
      }
      var slot = Math.min(imageSteps++, CONFIG.maxSteps - 1) * CONFIG.stagger + imagesAfter;
      if (item.el.hasAttribute('data-reveal-now')) slot = 0;
      ready(item.el).then(function () {
        revealImage(item.el, Math.max(0, slot - (performance.now() - at)));
      });
    });
  }

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      observer.unobserve(entry.target);
      batch.push({ el: entry.target, box: entry.boundingClientRect, text: entry.target.getAttribute('data-reveal') === 'text' });
    });
    if (batch.length && !flushTimer) flushTimer = setTimeout(flush, 30);
  }, { threshold: CONFIG.threshold, rootMargin: CONFIG.rootMargin });

  function fontsReady() {
    if (!document.fonts || !document.fonts.ready) return Promise.resolve();
    return Promise.race([
      document.fonts.ready,
      new Promise(function (resolve) { setTimeout(resolve, CONFIG.fontWait); })
    ]);
  }

  /** Starts watching every [data-reveal] in scope (the page, or new
      content such as gallery items added later). */
  function watch(scope) {
    var items = (scope || document).querySelectorAll('[data-reveal]:not(.is-revealed):not([data-reveal-watched])');
    Array.prototype.forEach.call(items, function (el) {
      el.setAttribute('data-reveal-watched', '');
      if (el.getAttribute('data-reveal') === 'text') {
        // Split once the fonts are in, so line breaks are measured right.
        fontsReady().then(function () {
          if (!reduce.matches) el._revealPieces = split(el);
          el.classList.add('is-split');
          observer.observe(el);
        });
      } else {
        observer.observe(el);
      }
    });
  }

  window.reveal = { watch: watch, CONFIG: CONFIG };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { watch(); });
  else watch();
}());
