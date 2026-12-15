/*
 * Home hero: the floating Steve Madden shoe turns (designer's spec, Figma
 * comment 2026-12-09). Made from the 9 studio photos of the same shot.
 *
 * The 9 photos share one background, so only the area around the shoe
 * changes. The static hero photo (frame 5) stays as it is, and two stacks
 * of images play over it, all from assets/img/home/shoe/:
 *   back-NN.webp   the area around the shoe in frame NN (with the shoe's
 *                  real reflections on the bag and glass), behind the name
 *   front-NN.webp  the whole shoe alone, on top of the name (does what
 *                  hero-recorte.webp does for the static photo)
 *   back-m-NN.webp, front-m-NN.webp the same for the phone photo
 * scripts/hero-shoe/segment.py and build.py make them from the photos.
 *
 * It plays like the designer's reference GIF (Figma comment 2026-12-10,
 * "loop and smooth"): the 9 photos in one direction, 9 → 1 and round
 * again, about 5 a second, cutting from photo to photo. CONFIG.crossfade
 * can blend between photos instead; 'pingpong' turns it one way and back.
 *
 * Loading: the hero paints with its usual photo. The frames load when the
 * browser is idle after the page has loaded, and the animation starts once
 * all of them are decoded, fading in from the static photo (which shows the
 * same frame, so nothing jumps). Nothing loads or moves with reduced motion
 * or Save-Data on: the static photo stays. It pauses when the tab is hidden
 * or the hero is out of view.
 *
 * No mouse parallax: the moving area is cut from the same photo as the
 * background, so moving it would show the seam. That needs a background
 * with the shoe removed, which the photos can't give without inventing the
 * part of the backdrop the shoe always covers.
 *
 * Tuning: change CONFIG below.
 */
(function () {
  'use strict';

  var CONFIG = {
    fps: 4.75,            // photos per second (the reference GIF: 9 photos in 1.9 s)
    crossfade: 0,         // share of each step spent fading to the next photo (0 = hard cut, as in the GIF; 1 = always blending)
    loop: 'loop',         // 'loop' (round and round) or 'pingpong' (forward then back)
    direction: -1,        // -1 = 9→1 (as in the GIF), 1 = 1→9
    startFrame: 5,        // the hero photo is frame 5, so starting there is seamless
    fadeIn: 500,          // ms from the static photo to the animation
    frames: 9,
    phone: '(max-width: 767.98px)',
    src: {
      back: '/assets/img/home/shoe/back-NN.webp',
      backPhone: '/assets/img/home/shoe/back-m-NN.webp',
      front: '/assets/img/home/shoe/front-NN.webp',
      frontPhone: '/assets/img/home/shoe/front-m-NN.webp'
    }
  };

  var hero = document.querySelector('[data-hero-shoe]');
  if (!hero || !('IntersectionObserver' in window) || !window.requestAnimationFrame) return;
  var backBox = hero.querySelector('.hero-shoe--back');
  var frontBox = hero.querySelector('.hero-shoe--front');
  if (!backBox || !frontBox) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var phone = window.matchMedia(CONFIG.phone);
  var saveData = navigator.connection && navigator.connection.saveData;
  if (reduce.matches || saveData) return;

  var stacks = [];        // [backImages, frontImages]
  var built = 0;          // build number, so a stale build can't start
  var running = false;
  var visible = true;
  var raf = 0;
  var last = 0;
  var position = 0;       // time along the loop, in steps
  var paused = false;     // paused from the console

  function url(pattern, n) { return pattern.replace('NN', (n < 10 ? '0' : '') + n); }

  function idle(fn) {
    if (window.requestIdleCallback) window.requestIdleCallback(fn, { timeout: 2000 });
    else setTimeout(fn, 200);
  }

  /** Makes one stack of images in box, frame 1 first in the DOM so later
      frames sit on top. The start frame is requested first. */
  function stack(box, pattern) {
    var images = [];
    for (var n = 1; n <= CONFIG.frames; n++) {
      var img = document.createElement('img');
      img.alt = '';
      img.decoding = 'async';
      images.push(img);
      box.appendChild(img);
    }
    var order = [CONFIG.startFrame - 1];
    for (var i = 0; i < CONFIG.frames; i++) if (i !== CONFIG.startFrame - 1) order.push(i);
    order.forEach(function (i) { images[i].src = url(pattern, i + 1); });
    return images;
  }

  function build() {
    var id = ++built;
    stop();
    hero.classList.remove('has-shoe');
    backBox.classList.remove('is-on');
    frontBox.classList.remove('is-on');
    backBox.textContent = '';
    frontBox.textContent = '';
    stacks = [stack(backBox, phone.matches ? CONFIG.src.backPhone : CONFIG.src.back)];
    var front = stack(frontBox, phone.matches ? CONFIG.src.frontPhone : CONFIG.src.front);
    front.cutout = true;
    stacks.push(front);
    var all = [].concat.apply([], stacks);
    Promise.all(all.map(function (img) { return img.decode(); })).then(function () {
      if (id !== built) return;
      position = startPosition() - 0.49; // start of the start photo's turn, so it is held a full step
      draw();
      hero.classList.add('has-shoe');
      backBox.classList.add('is-on');
      frontBox.classList.add('is-on');
      setTimeout(function () { if (id === built) start(); }, CONFIG.fadeIn);
    }, function () {
      // A frame failed to load: keep the static photo.
      if (id === built) { backBox.textContent = ''; frontBox.textContent = ''; stacks = []; }
    });
  }

  var steps = function () { return CONFIG.loop === 'pingpong' ? 2 * (CONFIG.frames - 1) : CONFIG.frames; };

  function startPosition() {
    var f = CONFIG.startFrame - 1;
    if (CONFIG.loop === 'pingpong' && CONFIG.direction < 0) return steps() - f;
    if (CONFIG.loop !== 'pingpong' && CONFIG.direction < 0) return (CONFIG.frames - f) % CONFIG.frames;
    return f;
  }

  /** Where the shoe is, as a frame number from 0 (may be between two). */
  function frameAt(t) {
    var n = CONFIG.frames;
    var s = ((t % steps()) + steps()) % steps();
    var f = CONFIG.loop === 'pingpong' ? (s <= n - 1 ? s : steps() - s) : s;
    // backwards: 1, 9, 8 … 2, 1 (between 1 and 9 it is f = 8.x, the wrap)
    if (CONFIG.loop !== 'pingpong' && CONFIG.direction < 0) f = (n - s) % n;
    return f;
  }

  function draw() {
    var f = frameAt(position);
    var n = CONFIG.frames;
    var a = Math.floor(f);
    var u = f - a;
    var b = a + 1;
    if (CONFIG.loop !== 'pingpong' && b === n) b = 0;    // looping from 9 back to 1
    if (b >= n) { b = a; u = 0; }
    // Hold one photo, then fade to the next around the middle of the step.
    var cf = Math.max(0.0001, CONFIG.crossfade);
    var w = Math.min(1, Math.max(0, (u - 0.5) / cf + 0.5));
    stacks.forEach(function (images) {
      for (var i = 0; i < n; i++) {
        var o;
        if (images.cutout) {
          // The front images are the shoe alone, so one can't hide another:
          // only the photo shown (or the two being blended) may be visible,
          // or two shoes show at once.
          o = i === a ? 1 - w : i === b ? w : 0;
        } else {
          // The back images are whole areas: the next one fades in on top of
          // a fully opaque one, so the background never dims mid-blend.
          o = i === a ? 1 : i === b ? w : 0;
          // frame 9 → 1 in 'loop' mode: the earlier image is on top, so fade
          // the later one out instead
          if (b < a) o = i === a ? 1 - w : i === b ? 1 : 0;
        }
        if (images[i]._o !== o) { images[i].style.opacity = o; images[i]._o = o; }
      }
    });
  }

  function tick(now) {
    raf = 0;
    if (!running) return;
    if (last) position += (now - last) / 1000 * CONFIG.fps;
    last = now;
    draw();
    raf = requestAnimationFrame(tick);
  }

  function start() {
    if (running || paused || !stacks.length || !visible || document.hidden) return;
    running = true;
    last = 0;
    backBox.style.willChange = frontBox.style.willChange = 'opacity';
    raf = requestAnimationFrame(tick);
  }

  function stop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    backBox.style.willChange = frontBox.style.willChange = '';
  }

  new IntersectionObserver(function (entries) {
    visible = entries[entries.length - 1].isIntersecting;
    if (visible && hero.classList.contains('has-shoe')) start(); else stop();
  }).observe(hero);

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop();
    else if (hero.classList.contains('has-shoe')) start();
  });

  function changed(query, fn) {
    if (query.addEventListener) query.addEventListener('change', fn);
    else if (query.addListener) query.addListener(fn);
  }
  changed(phone, function () { if (stacks.length || built) idle(build); });
  changed(reduce, function () {
    if (!reduce.matches) return;
    built++;
    stop();
    hero.classList.remove('has-shoe');
    backBox.textContent = '';
    frontBox.textContent = '';
    stacks = [];
  });

  function begin() { idle(build); }
  if (document.readyState === 'complete') begin();
  else window.addEventListener('load', begin, { once: true });

  // For tuning from the console: heroShoe.pause(), heroShoe.show(5.5)
  // (a photo number, between two crossfades them), heroShoe.play().
  window.heroShoe = {
    CONFIG: CONFIG,
    pause: function () { paused = true; stop(); },
    play: function () { paused = false; start(); },
    show: function (frame) { position = frame - 1; if (stacks.length) draw(); }
  };
}());
