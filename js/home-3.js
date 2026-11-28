/*
 * Design 3 home page (index-3.html): the photo carousel in the Servicios
 * stage, and the looping project videos, which play only while in view.
 * The contact form and #contacto scrolling come from main.js.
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

  function playVideosInView() {
    var videos = document.querySelectorAll('.d3-card__media video');
    if (!videos.length) return;
    function set(video, play) {
      if (!play) { video.pause(); return; }
      var started = video.play();
      if (started && started.catch) started.catch(function () {});
    }
    if (!('IntersectionObserver' in window)) {
      Array.prototype.forEach.call(videos, function (video) { set(video, true); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { set(entry.target, entry.isIntersecting); });
    }, { threshold: 0.25 });
    Array.prototype.forEach.call(videos, function (video) { observer.observe(video); });
  }

  function boot() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-carousel]'), initCarousel);
    playVideosInView();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
