/*
 * Load animations (designer's spec, Figma comment 2026-12-09): one system
 * for the whole site, switched on per element with one attribute.
 *
 *   data-reveal="image"  the image (or the box holding it) wipes in from
 *                        the bottom while the picture settles from a
 *                        slight zoom. It waits until the image is loaded
 *                        and decoded, so nothing half-loaded ever shows.
 *   data-reveal="text"   each line rises from behind its own mask. An
 *                        element with no text (the home logo) rises as
 *                        one piece.
 *
 * Optional: data-reveal-scale="0" turns the zoom off for that element.
 *
 * Everything starts when it scrolls into view (one shared
 * IntersectionObserver), once only. Things already on screen at load run
 * as one sequence: headings first, then images. Items that come into view
 * together are staggered in reading order (top to bottom, left to right),
 * with a cap so the last one never waits long.
 *
 * Safety: css/site.css hides these elements only on .js pages, and the
 * inline script in each page's <head> shows everything again after 3s if
 * this file never ran (html.reveal-off). Reduced motion: a short fade, no
 * movement. Only transform, opacity and clip-path animate.
 *
 * Tuning: change CONFIG below (times in ms). These are my own picks, not
 * values measured on the reference site, which this environment can't
 * open yet.
 */
(function () {
  'use strict';

  var CONFIG = {
    image: {
      duration: 1200,
      easing: 'cubic-bezier(.19, 1, .22, 1)', // expo out: fast start, long soft landing
      scaleFrom: 1.12                          // zoom the picture settles from (1 = none)
    },
    text: {
      duration: 1000,
      easing: 'cubic-bezier(.19, 1, .22, 1)',
      split: 'lines',                          // 'lines' (a line moves together) or 'words'
      distance: '110%',                        // how far below its mask each piece starts
      stagger: 90,                             // between lines (or words)
      maxStagger: 360                          // cap for one heading
    },
    stagger: 90,                               // between items that appear together
    maxStagger: 450,                           // cap for one batch
    firstImagesAfter: 250,                     // on load: images start this long after the headings
    threshold: 0.12,                           // share of the element in view to start
    rootMargin: '0px 0px -6% 0px',             // start a little before the bottom edge
    fontWait: 1500,                            // longest wait for web fonts before splitting text
    reducedMotion: 'fade',                     // 'fade' (opacity only) or 'none' (show at once)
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
    var timing = { duration: c.duration, delay: delay, easing: c.easing, fill: 'both' };
    var zoom = el.getAttribute('data-reveal-scale') === '0' ? 1 : c.scaleFrom;
    var animations = [];
    el.style.willChange = 'clip-path';

    if (el.matches('img, video')) {
      // A bare image: wipe and zoom on the image itself. The wipe is
      // worked out at a few points so the visible part never spills out
      // of the image's own box while it is zoomed.
      var css = getComputedStyle(el);
      if (css.transform !== 'none') zoom = 1; // already moved by other CSS: wipe only
      var origin = css.transformOrigin.split(' ').map(parseFloat);
      var w = el.offsetWidth || 1;
      var h = el.offsetHeight || 1;
      var frames = [];
      for (var i = 0; i <= 8; i++) {
        var p = i / 8;
        var s = 1 + (zoom - 1) * (1 - p);
        var k = 1 - 1 / s;
        // The wiped edge, from the bottom up, in the image's own (zoomed) units.
        var top = origin[1] + (h * (1 - p) - origin[1]) / s;
        frames.push({
          offset: p,
          opacity: 1,
          scale: String(s),
          clipPath: 'inset(' + top.toFixed(2) + 'px ' + ((w - origin[0]) * k).toFixed(2) + 'px ' +
            ((h - origin[1]) * k).toFixed(2) + 'px ' + (origin[0] * k).toFixed(2) + 'px)'
        });
      }
      animations.push(el.animate(frames, timing));
    } else {
      // A box holding the picture: the box wipes, the picture inside
      // settles from the zoom.
      animations.push(el.animate(
        [{ opacity: 1, clipPath: 'inset(100% 0 0 0)' }, { opacity: 1, clipPath: 'inset(0% 0 0 0)' }], timing));
      var inner = zoom !== 1 && el.querySelector('img, video');
      if (inner) {
        inner.style.willChange = 'scale';
        var zoomIn = inner.animate([{ scale: String(zoom) }, { scale: '1' }], timing);
        zoomIn.finished.then(function () { inner.style.willChange = ''; }, function () {});
        animations.push(zoomIn);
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

  function revealText(el, delay) {
    if (reduce.matches) { fade(el, delay); return; }
    var c = CONFIG.text;
    var pieces = el._revealPieces || [];
    // Group the pieces by line (their top edge), in reading order.
    var lines = [];
    var lastTop = null;
    pieces.forEach(function (piece) {
      var top = Math.round(piece.parentNode.getBoundingClientRect().top);
      if (c.split === 'words' || lastTop === null || Math.abs(top - lastTop) > 4) lines.push([]);
      lines[lines.length - 1].push(piece);
      lastTop = top;
    });
    var step = lines.length > 1 ? Math.min(c.stagger, c.maxStagger / (lines.length - 1)) : 0;
    var animations = [];
    lines.forEach(function (line, index) {
      line.forEach(function (piece) {
        piece.style.willChange = 'transform';
        animations.push(piece.animate(
          [{ transform: 'translateY(' + c.distance + ')' }, { transform: 'translateY(0)' }],
          { duration: c.duration, delay: delay + index * step, easing: c.easing, fill: 'both' }));
      });
    });
    Promise.all(animations.map(function (a) { return a.finished; })).then(function () {
      pieces.forEach(function (piece) { piece.style.willChange = ''; });
    }, function () {});
    afterAll(animations, el);
  }

  /* ------------------------------------------------------------ trigger */

  var observer = new IntersectionObserver(function (entries) {
    var batch = entries.filter(function (entry) { return entry.isIntersecting; })
      .map(function (entry) {
        observer.unobserve(entry.target);
        return { el: entry.target, box: entry.boundingClientRect, text: entry.target.getAttribute('data-reveal') === 'text' };
      });
    if (!batch.length) return;
    var first = firstSequence && performance.now() - started < 1200;
    firstSequence = false;
    // Reading order; on the first screen, headings go before images.
    batch.sort(function (a, b) {
      if (first && a.text !== b.text) return a.text ? -1 : 1;
      if (Math.abs(a.box.top - b.box.top) > 8) return a.box.top - b.box.top;
      return a.box.left - b.box.left;
    });
    var hasText = batch.some(function (item) { return item.text; });
    var at = performance.now();
    var texts = 0;
    var images = 0;
    batch.forEach(function (item) {
      if (item.text) {
        revealText(item.el, Math.min(texts++ * CONFIG.stagger, CONFIG.maxStagger));
        return;
      }
      var slot = Math.min(images++ * CONFIG.stagger, CONFIG.maxStagger) +
        (first && hasText ? CONFIG.firstImagesAfter : 0);
      ready(item.el).then(function () {
        revealImage(item.el, Math.max(0, slot - (performance.now() - at)));
      });
    });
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
