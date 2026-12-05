/*
 * Project pages: the "move on scroll" gallery sections (Figma
 * "Property 1=move on scroll_step1 / step2"). While a section scrolls
 * through the window its two photos trade sizes: step1 (big photo left,
 * small one bottom right) turns into step2 (small top left, big right).
 * This sets --p (0 = step1, 1 = step2) on each section; css/project.css
 * does the rest. Desktop layout only, and never with reduced motion.
 */
(function () {
  'use strict';

  var sections = document.querySelectorAll('[data-move]');
  if (!sections.length || !window.matchMedia) return;

  var desktop = window.matchMedia('(min-width: 768px)');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var queued = false;

  function update() {
    queued = false;
    var on = desktop.matches && !reduceMotion.matches;
    var view = window.innerHeight;
    Array.prototype.forEach.call(sections, function (section) {
      if (!on) { section.style.removeProperty('--p'); return; }
      // 0 while the section's top is below 60% of the window, 1 once it
      // has moved up another 70% of the window; eased at both ends.
      var top = section.getBoundingClientRect().top;
      var p = Math.min(1, Math.max(0, (view * 0.6 - top) / (view * 0.7)));
      p = p * p * (3 - 2 * p);
      section.style.setProperty('--p', p.toFixed(4));
    });
  }

  function queue() {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(update);
  }

  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  [desktop, reduceMotion].forEach(function (query) {
    if (query.addEventListener) query.addEventListener('change', queue);
    else if (query.addListener) query.addListener(queue);
  });
  update();
})();
