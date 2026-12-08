/*
 * Home page (index.html): the Servicios stage (Figma Services_* frames,
 * switched by the arrow buttons) and where each ribbon starts.
 * The menu, marquees, project-card videos, contact form and cookie notice
 * come from main.js, which runs first.
 */
(function () {
  'use strict';

  var phone = window.matchMedia('(max-width: 767.98px)');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /** The stage: one service at a time; the arrows go round the three. */
  function initStage(stage) {
    var states = Array.prototype.slice.call(stage.querySelectorAll('.stage__state'));
    if (states.length < 2) return;
    var current = 0;
    states.forEach(function (state, i) { if (i) state.setAttribute('aria-hidden', 'true'); });

    function load(state) {
      Array.prototype.forEach.call(state.querySelectorAll('img[loading="lazy"]'), function (img) { img.loading = 'eager'; });
    }
    function show(index) {
      var next = (index + states.length) % states.length;
      if (next === current) return;
      load(states[next]);
      states[current].classList.remove('is-current');
      states[current].setAttribute('aria-hidden', 'true');
      states[next].classList.add('is-current');
      states[next].removeAttribute('aria-hidden');
      current = next;
      // Fetch the one after too, so the next click shows straight away.
      load(states[(next + 1) % states.length]);
    }
    stage.querySelector('[data-stage-prev]').addEventListener('click', function () { show(current - 1); });
    stage.querySelector('[data-stage-next]').addEventListener('click', function () { show(current + 1); });
    // Once the stage is close, fetch the next service in the background.
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) { load(states[1]); io.disconnect(); }
      }, { rootMargin: '400px 0px' });
      io.observe(stage);
    }
  }

  /** Start each ribbon where Figma shows it: data-marquee-start holds the
      x of the first group (desktop, then phone) in Figma px. main.js sets
      --marquee-shift (one group plus the gap) and slides at 40px/s. */
  function phaseMarquee(bar) {
    var track = bar.querySelector('.marquee__track');
    var starts = (bar.getAttribute('data-marquee-start') || '').split(/\s+/).map(parseFloat);
    if (!track) return;
    function set() {
      var step = parseFloat(track.style.getPropertyValue('--marquee-shift'));
      var start = starts[phone.matches ? 1 : 0];
      if (!step || isNaN(start)) return;
      var offset = ((start % step) + step) % step;      // 0 … step
      var shift = offset ? offset - step : 0;           // -step … 0
      if (reduceMotion.matches) {
        track.style.animationDelay = '';
        track.style.transform = 'translateX(' + shift + 'px)';
      } else {
        track.style.transform = '';
        // A reversed (left-to-right) ribbon counts its delay from the far end.
        var reversed = getComputedStyle(track).animationDirection === 'reverse';
        track.style.animationDelay = ((reversed && shift ? -(step + shift) : shift) / 40) + 's';
      }
    }
    set();
    window.addEventListener('resize', set);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(set);
    if (reduceMotion.addEventListener) reduceMotion.addEventListener('change', set);
  }

  function boot() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-stage]'), initStage);
    Array.prototype.forEach.call(document.querySelectorAll('[data-marquee-start]'), phaseMarquee);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
