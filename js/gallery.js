/*
 * Gallery page (/galeria, Figma "Gallery" 84:45421).
 *
 * 1. The thumbnails are buttons: on desktop (1024px and up) a click shows
 *    that photo in the big photo on the left and marks the thumbnail
 *    (aria-pressed, greyscale + purple stroke). On phones and tablets there is no big
 *    photo, so the buttons stay disabled and the thumbnails are just photos.
 * 2. The "scrollable part" gets the Figma "scroll" bar: a 6 × 24 hot-pink
 *    thumb that follows the column's scroll position and can be dragged or
 *    clicked along its track. The native scrollbar is hidden by CSS only
 *    when this script runs (html.js).
 */
(function () {
  'use strict';

  var root = document.querySelector('[data-gallery]');
  if (!root) return;

  var desktop = window.matchMedia('(min-width: 1024px)');
  var view = root.querySelector('[data-gallery-view]');
  var thumbs = Array.prototype.slice.call(root.querySelectorAll('.gallery__thumb'));
  var scroller = root.querySelector('[data-gallery-scroller]');
  var bar = root.querySelector('[data-gallery-bar]');
  var handle = root.querySelector('[data-gallery-thumb]');

  /* ------------------------------------------------------------ big photo */

  function setEnabled() {
    thumbs.forEach(function (button) { button.disabled = !desktop.matches; });
  }

  function show(button) {
    if (!view || button.getAttribute('aria-pressed') === 'true') return;
    thumbs.forEach(function (other) { other.setAttribute('aria-pressed', String(other === button)); });

    var img = button.querySelector('img');
    var srcset = button.getAttribute('data-view');
    var src = srcset.split(',')[0].trim().split(' ')[0];
    var fit = button.hasAttribute('data-fit') ? 'contain' : null;

    // Load first, then swap, so the big photo never goes blank.
    var next = new Image();
    next.sizes = view.sizes;
    next.srcset = srcset;
    next.src = src;
    view.classList.add('is-loading');
    function swap() {
      if (button.getAttribute('aria-pressed') !== 'true') return; // another was chosen meanwhile
      view.srcset = srcset;
      view.src = src;
      view.alt = img ? img.alt : '';
      if (next.naturalWidth) {
        view.width = next.naturalWidth;
        view.height = next.naturalHeight;
      }
      if (fit) view.setAttribute('data-fit', fit);
      else view.removeAttribute('data-fit');
      view.classList.remove('is-loading');
    }
    if (next.decode) next.decode().then(swap, swap);
    else { next.onload = swap; next.onerror = swap; }
  }

  root.addEventListener('click', function (event) {
    var button = event.target.closest && event.target.closest('.gallery__thumb');
    if (button && !button.disabled) show(button);
  });

  /* ------------------------------------------------------------ scrollbar */

  var dragging = null;

  function travel() {
    return Math.max(0, bar.clientHeight - handle.offsetHeight);
  }
  function maxScroll() {
    return Math.max(0, scroller.scrollHeight - scroller.clientHeight);
  }
  function update() {
    var max = maxScroll();
    bar.hidden = !desktop.matches || max < 1;
    if (bar.hidden) return;
    var y = max ? (scroller.scrollTop / max) * travel() : 0;
    handle.style.setProperty('--thumb-y', y.toFixed(2) + 'px');
  }

  if (scroller && bar && handle) {
    scroller.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    // Lazy thumbnails change nothing in height (aspect-ratio boxes), but
    // fonts and late layout can: re-measure once everything is in.
    window.addEventListener('load', update);

    handle.addEventListener('pointerdown', function (event) {
      if (event.button !== 0) return;
      event.preventDefault();
      dragging = { y: event.clientY, top: scroller.scrollTop };
      handle.setPointerCapture(event.pointerId);
    });
    handle.addEventListener('pointermove', function (event) {
      if (!dragging) return;
      var t = travel();
      if (!t) return;
      scroller.scrollTop = dragging.top + (event.clientY - dragging.y) * (maxScroll() / t);
    });
    function endDrag() { dragging = null; }
    handle.addEventListener('pointerup', endDrag);
    handle.addEventListener('pointercancel', endDrag);

    // A click on the track jumps there (thumb centred on the pointer).
    bar.addEventListener('pointerdown', function (event) {
      if (event.target === handle || event.button !== 0) return;
      var rect = bar.getBoundingClientRect();
      var t = travel();
      if (!t) return;
      var ratio = (event.clientY - rect.top - handle.offsetHeight / 2) / t;
      scroller.scrollTop = Math.min(1, Math.max(0, ratio)) * maxScroll();
    });
  }

  /* ----------------------------------------------------------------- boot */

  function onChange() {
    setEnabled();
    if (scroller && bar && handle) update();
  }
  if (desktop.addEventListener) desktop.addEventListener('change', onChange);
  else if (desktop.addListener) desktop.addListener(onChange);
  onChange();
})();
