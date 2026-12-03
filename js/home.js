/*
 * Home page (index.html): the photo carousel in the Servicios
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

  /* Figma "infinite scroll text": repeat the group until two copies of the
     track overfill the bar, then slide by one group's width (CSS). */
  function initMarquee(bar) {
    var track = bar.querySelector('.d3-marquee__track');
    var group = track && track.querySelector('.d3-marquee__group');
    if (!group) return;
    function fill() {
      Array.prototype.forEach.call(track.querySelectorAll('[data-marquee-copy]'), function (copy) { copy.remove(); });
      var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      var step = group.getBoundingClientRect().width + gap;
      if (!step) return;
      var copies = Math.ceil((bar.clientWidth * 2) / step);
      for (var i = 0; i < copies; i++) {
        var copy = group.cloneNode(true);
        copy.setAttribute('data-marquee-copy', '');
        copy.setAttribute('aria-hidden', 'true');
        Array.prototype.forEach.call(copy.querySelectorAll('a'), function (a) { a.tabIndex = -1; });
        track.appendChild(copy);
      }
      track.style.setProperty('--marquee-shift', step + 'px');
      track.style.setProperty('--marquee-time', (step / 40) + 's');
    }
    fill();
    var width = window.innerWidth;
    window.addEventListener('resize', function () {
      if (window.innerWidth === width) return;
      width = window.innerWidth;
      fill();
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fill);
  }

  function boot() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-marquee]'), initMarquee);
    Array.prototype.forEach.call(document.querySelectorAll('[data-carousel]'), initCarousel);
    playVideosInView();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
