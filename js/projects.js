/*
 * The service accordion on /proyectos and the service pages (Figma
 * service rows: State=Resting / Hover / Active). A row's button opens its
 * panel in place of the row; "Cerrar" closes it again. One panel is open
 * at a time. Without this script every panel shows (css/projects.css).
 */
(function () {
  'use strict';

  var list = document.querySelector('[data-accordion]');
  if (!list) return;

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  var items = Array.prototype.slice.call(list.querySelectorAll('.svc'));

  function parts(item) {
    return {
      toggle: item.querySelector('.svc__toggle'),
      panel: item.querySelector('.svc__panel'),
      title: item.querySelector('.svc__title')
    };
  }

  function close(item, returnFocus) {
    var p = parts(item);
    if (!item.classList.contains('is-open')) return;
    item.classList.remove('is-open');
    p.panel.hidden = true;
    p.panel.classList.remove('is-entering');
    p.toggle.setAttribute('aria-expanded', 'false');
    if (returnFocus) p.toggle.focus();
  }

  function open(item) {
    var p = parts(item);
    items.forEach(function (other) { if (other !== item) close(other, false); });
    item.classList.add('is-open');
    p.panel.hidden = false;
    p.toggle.setAttribute('aria-expanded', 'true');
    if (!(reduceMotion && reduceMotion.matches)) {
      p.panel.classList.remove('is-entering');
      void p.panel.offsetWidth; // restart the fade
      p.panel.classList.add('is-entering');
    }
    p.title.focus({ preventScroll: true });
    // Keep the opened panel's top in view (the row above may have closed).
    var top = item.getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight * 0.6) {
      item.scrollIntoView({ block: 'start', behavior: reduceMotion && reduceMotion.matches ? 'auto' : 'smooth' });
    }
  }

  // "Desliza →" (phones): scroll the project row one photo to the right,
  // back to the start at the end.
  document.querySelectorAll('.svc__swipe').forEach(function (button) {
    button.addEventListener('click', function () {
      var row = document.getElementById(button.getAttribute('aria-controls'));
      if (!row) return;
      var li = row.querySelector('li');
      var step = li ? li.getBoundingClientRect().width + 16 : 187;
      var end = row.scrollLeft + row.clientWidth >= row.scrollWidth - 2;
      row.scrollTo({ left: end ? 0 : row.scrollLeft + step, behavior: reduceMotion && reduceMotion.matches ? 'auto' : 'smooth' });
    });
  });

  items.forEach(function (item) {
    var p = parts(item);
    var closeButton = item.querySelector('.svc__close');
    p.toggle.addEventListener('click', function () { open(item); });
    if (closeButton) closeButton.addEventListener('click', function () { close(item, true); });
    p.panel.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') close(item, true);
    });
  });
})();
