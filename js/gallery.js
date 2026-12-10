/*
 * Gallery page (/galeria, Figma "Gallery" 84:45421).
 *
 * 1. The thumbnails are buttons: on desktop (1024px and up) a click shows
 *    that photo in the big photo on the left and marks the thumbnail
 *    (aria-pressed, greyscale + purple stroke). On phones and tablets there
 *    is no big photo: a tap opens the photo full size in a pop-up (Figma
 *    "image-click-pop-up" 161:2778 / 121:8431, designer's comments
 *    2026-12-08 and 2026-12-10) with Cerrar, previous / next arrows, swipe
 *    and the arrow keys. The controls stay put whatever the photo's shape
 *    (css/gallery.css).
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
    thumbs.forEach(function (button) { button.disabled = false; });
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
    if (!button || button.disabled) return;
    if (desktop.matches) show(button);
    else openPop(button);
  });

  /* ---------------------------------------------- pop-up (phones, tablets) */

  var en = document.documentElement.lang === 'en';
  var T = en
    ? { close: 'Close', prev: 'Previous photo', next: 'Next photo', label: 'Photo' }
    : { close: 'Cerrar', prev: 'Foto anterior', next: 'Foto siguiente', label: 'Foto' };
  var pop = null;
  var popImg, popList = [], popIndex = 0, opener = null;

  function buildPop() {
    pop = document.createElement('div');
    pop.className = 'gallery-pop';
    pop.hidden = true;
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-modal', 'true');
    pop.setAttribute('aria-label', T.label);
    pop.innerHTML =
      '<button class="gallery-pop__close" type="button" data-pop-close>' + T.close +
        '<svg viewBox="0 0 20 20" width="32" height="32" aria-hidden="true"><path transform="translate(5.833 5.854)" d="M1.167 8.313 0 7.146l3-3L0 1.167 1.167 0l3 3 2.979-3 1.167 1.167-3 2.979 3 3-1.167 1.167-2.979-3Z" fill="currentColor"/></svg></button>' +
      '<figure class="gallery-pop__frame"><img class="gallery-pop__img" alt="" decoding="async"></figure>' +
      '<div class="gallery-pop__arrows">' +
        '<button class="btn btn--icon" type="button" data-pop-step="-1" aria-label="' + T.prev + '"><img src="/assets/img/home/arrow-left.svg" alt="" width="20" height="20"></button>' +
        '<button class="btn btn--icon" type="button" data-pop-step="1" aria-label="' + T.next + '"><img src="/assets/img/home/arrow-right.svg" alt="" width="20" height="20"></button>' +
      '</div>';
    document.body.appendChild(pop);
    popImg = pop.querySelector('.gallery-pop__img');

    pop.addEventListener('click', function (event) {
      var t = event.target.closest ? event.target : null;
      if (!t) return;
      if (t.closest('[data-pop-close]')) closePop();
      var step = t.closest('[data-pop-step]');
      if (step) go(parseInt(step.getAttribute('data-pop-step'), 10));
    });
    pop.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') { event.preventDefault(); closePop(); }
      else if (event.key === 'ArrowLeft') { event.preventDefault(); go(-1); }
      else if (event.key === 'ArrowRight') { event.preventDefault(); go(1); }
      else if (event.key === 'Tab') {
        // Keep focus inside the pop-up.
        var f = pop.querySelectorAll('button');
        var first = f[0], last = f[f.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    });

    // Swipe: a mostly horizontal drag of 40px or more goes to the next or
    // previous photo.
    var start = null;
    pop.addEventListener('touchstart', function (event) {
      if (event.touches.length !== 1) { start = null; return; }
      start = { x: event.touches[0].clientX, y: event.touches[0].clientY };
    }, { passive: true });
    pop.addEventListener('touchend', function (event) {
      if (!start) return;
      var touch = event.changedTouches[0];
      var dx = touch.clientX - start.x;
      var dy = touch.clientY - start.y;
      start = null;
      if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.2) go(dx < 0 ? 1 : -1);
    }, { passive: true });
  }

  function visibleThumbs() {
    return thumbs.filter(function (button) { return button.offsetParent !== null; });
  }

  function render() {
    var button = popList[popIndex];
    var img = button.querySelector('img');
    var srcset = button.getAttribute('data-view');
    popImg.removeAttribute('src');
    popImg.sizes = '100vw';
    popImg.srcset = srcset;
    popImg.src = srcset.split(',').pop().trim().split(' ')[0];
    popImg.alt = img ? img.alt : '';
  }

  function go(step) {
    if (!popList.length) return;
    popIndex = (popIndex + step + popList.length) % popList.length;
    render();
  }

  function openPop(button) {
    if (!pop) buildPop();
    popList = visibleThumbs();
    popIndex = Math.max(0, popList.indexOf(button));
    opener = button;
    render();
    pop.hidden = false;
    document.documentElement.classList.add('has-pop');
    pop.querySelector('[data-pop-close]').focus();
  }

  function closePop() {
    if (!pop || pop.hidden) return;
    pop.hidden = true;
    document.documentElement.classList.remove('has-pop');
    if (opener) opener.focus();
  }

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
    if (desktop.matches) closePop();
    if (scroller && bar && handle) update();
  }
  if (desktop.addEventListener) desktop.addEventListener('change', onChange);
  else if (desktop.addListener) desktop.addListener(onChange);
  onChange();
})();
