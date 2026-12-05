/*
 * Home page (index.html): the photo carousel in the Servicios stage.
 * The menu, marquees, project-card videos, contact form and cookie notice
 * come from main.js.
 */
(function () {
  'use strict';

  function initCarousel(root) {
    var slides = Array.prototype.slice.call(root.querySelectorAll('.d3-stage__slide'));
    if (slides.length < 2) return;
    var current = 0;
    slides.forEach(function (slide, i) {
      slide.setAttribute('aria-roledescription', 'diapositiva');
      slide.setAttribute('aria-label', (i + 1) + ' de ' + slides.length);
      if (i) slide.setAttribute('aria-hidden', 'true');
    });

    function show(index) {
      var next = (index + slides.length) % slides.length;
      var img = slides[next].querySelector('img');
      if (img && img.loading === 'lazy') img.loading = 'eager';
      slides[current].classList.remove('is-current');
      slides[current].setAttribute('aria-hidden', 'true');
      slides[next].classList.add('is-current');
      slides[next].removeAttribute('aria-hidden');
      current = next;
      // Fetch the one after too, so the next click shows straight away.
      var ahead = slides[(next + 1) % slides.length].querySelector('img');
      if (ahead && ahead.loading === 'lazy') ahead.loading = 'eager';
    }

    root.querySelector('[data-carousel-prev]').addEventListener('click', function () { show(current - 1); });
    root.querySelector('[data-carousel-next]').addEventListener('click', function () { show(current + 1); });
  }

  function boot() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-carousel]'), initCarousel);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
