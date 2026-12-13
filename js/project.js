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

/*
 * Project pages: the film in the wide "Video section" (scripts/build.mjs
 * projectFilm, css/project.css). Poster + a play button; once started it
 * shows only a play/pause button and a timeline, which hide after a
 * moment without the pointer moving while the film plays. Clicking the
 * picture plays or pauses; at the end it goes back to the poster.
 */
(function () {
  'use strict';

  var films = document.querySelectorAll('[data-film]');
  if (!films.length) return;

  var en = document.documentElement.lang === 'en';
  var LABEL = en
    ? { play: 'Play video', pause: 'Pause video' }
    : { play: 'Reproducir video', pause: 'Pausar video' };
  var IDLE_MS = 2500;

  Array.prototype.forEach.call(films, function (film) {
    var video = film.querySelector('video');
    var play = film.querySelector('.pd-film__play');
    var toggle = film.querySelector('.pd-film__toggle');
    var time = film.querySelector('.pd-film__time');
    var idleTimer = 0;
    var frame = 0;
    var seeking = false;

    function showTime() {
      var d = video.duration;
      var p = d && isFinite(d) ? video.currentTime / d : 0;
      if (!seeking) time.value = Math.round(p * 1000);
      time.style.setProperty('--t', (time.value / 10) + '%');
    }

    function tick() {
      showTime();
      frame = video.paused ? 0 : window.requestAnimationFrame(tick);
    }

    function wake() {
      film.classList.remove('is-idle');
      window.clearTimeout(idleTimer);
      if (!video.paused) {
        idleTimer = window.setTimeout(function () {
          if (!video.paused && !film.querySelector(':focus-visible')) film.classList.add('is-idle');
        }, IDLE_MS);
      }
    }

    function start() {
      Array.prototype.forEach.call(films, function (other) {
        var v = other.querySelector('video');
        if (v !== video && !v.paused) v.pause();
      });
      var promise = video.play();
      if (promise && promise.catch) promise.catch(function () {});
    }

    function flip() {
      if (video.paused) start();
      else video.pause();
    }

    video.addEventListener('play', function () {
      film.classList.add('is-active', 'is-playing');
      toggle.setAttribute('aria-label', LABEL.pause);
      if (!frame) frame = window.requestAnimationFrame(tick);
      wake();
    });
    video.addEventListener('pause', function () {
      film.classList.remove('is-playing');
      toggle.setAttribute('aria-label', LABEL.play);
      wake();
    });
    video.addEventListener('ended', function () {
      film.classList.remove('is-active', 'is-playing', 'is-idle');
      video.currentTime = 0;
      showTime();
      video.load(); // back to the poster
    });
    video.addEventListener('loadedmetadata', showTime);
    video.addEventListener('timeupdate', showTime);

    play.addEventListener('click', function () {
      start();
      // The big button hides while playing: keep the focus on the bar.
      if (document.activeElement === play) toggle.focus({ preventScroll: true });
    });
    toggle.addEventListener('click', flip);
    video.addEventListener('click', flip);

    time.addEventListener('input', function () {
      seeking = true;
      var d = video.duration;
      if (d && isFinite(d)) video.currentTime = time.value / 1000 * d;
      showTime();
      wake();
    });
    time.addEventListener('change', function () { seeking = false; });
    time.addEventListener('pointerup', function () { seeking = false; });

    film.addEventListener('pointermove', wake);
    film.addEventListener('pointerdown', wake);
    film.addEventListener('focusin', wake);
    film.addEventListener('keydown', function (event) {
      if ((event.key === ' ' || event.key === 'k') && event.target === time) {
        event.preventDefault();
        flip();
      }
      wake();
    });

    play.setAttribute('aria-label', LABEL.play);
    toggle.setAttribute('aria-label', LABEL.play);
  });
})();
