/*
 * Home page (index.html): the Servicios stage (Figma Services_* frames)
 * and where each ribbon starts. The menu, marquees, project-card videos,
 * contact form and cookie notice come from main.js, which runs first.
 *
 * The stage (designer's animation specs, 2026-12-08):
 * - Screens change with one choreographed timeline (Web Animations API):
 *   the two lines of each name travel along their axis (top and bottom
 *   names in opposite directions, the lines staggered), the photo slides
 *   up and out while the next one slides in from below (parallax inside
 *   the frame), the walls crossfade, then the footballs pop in or the
 *   flowers bloom. Going up plays it in reverse. A new move part-way
 *   carries on from where everything is, without a jump.
 * - Arrows, mouse wheel, sideways swipe and the arrow / Page keys move
 *   between screens and go round (the wheel lets the page scroll on at
 *   the first and last screen instead, so it never traps the page).
 * - Autoplay: 6s on each screen after it has fully arrived; paused while
 *   the pointer is over the photo or the controls, while the keyboard is
 *   inside, when the tab is hidden, when the stage is off screen and
 *   until the next screen's pictures are decoded. Reduced motion starts
 *   paused. Only the two arrows show under the photo (designer's comment
 *   2026-12-10); the pause and bubble-sound buttons are off in CONFIG.
 * - Flowers breathe (CSS animation) with a light mouse parallax; bubbles
 *   drift, sway, dodge the cursor and pop.
 * - Footballs (designer's comment 2026-12-10): idle they float (CSS
 *   animation, no parallax any more); near the cursor they run away, can
 *   be kicked (click / tap) and thrown (drag and release), bounce off the
 *   stage edges and each other, and glide home after 8s (5s on touch).
 *   See ballGame() and CONFIG.balls. Feel: "more playful" = higher
 *   fleeStrength, maxSpeed, kickStrength and bounce, lower friction;
 *   "calmer" = the opposite, a smaller chaseRadius and a shorter
 *   returnDelay. roam: 'limited' with roamInset keeps them off the edges.
 * Everything that is tuned lives in CONFIG. Screens, lines, photos and
 * decorations are found from the markup (data-anim, .stage__media,
 * data-bubbles), so another screen needs only markup.
 */
(function () {
  'use strict';

  var CONFIG = {
    // Transition (ms, Figma px).
    easing: 'cubic-bezier(.22, 1, .36, 1)',       // strong ease-out (quint)
    titleDuration: 900,
    titleTravel: 120,             // how far a line travels along its axis
    titleAxisAngle: 90,           // axis direction in degrees (90 = vertical)
    titleDepthScale: .9,          // a line shrinks a little as it travels away
    lineStagger: 70,              // between the two lines of a name
    titleStagger: 60,             // between the top and the bottom name
    mediaDuration: 1000,          // the photo has landed after this
    mediaParallax: 35,            // % the photos move inside the frame
    backDuration: 700,
    exitDuration: 380,            // footballs / bubbles leaving
    // Footballs.
    popDelay: 250,                // after the photo lands
    popDuration: 500,
    popFrom: .8,
    popOvershoot: 1.07,
    popStagger: 120,
    floatAmplitude: 9,            // bob, Figma px
    floatDrift: 7,                // sideways, Figma px
    floatRotation: 7,             // degrees
    floatPeriodRange: [6000, 9500],
    parallaxStrength: 14,         // px at the largest decoration
    // Flowers (screen 3).
    bloomDelay: 250,              // after the photo lands
    bloomDuration: 850,
    bloomStartScale: .85,
    bloomOvershoot: 1.04,
    bloomRotation: 6,
    bloomStagger: 110,
    flowerExitScale: .94,
    flowerExitDuration: 500,
    idleScaleAmount: .03,
    idleRotation: 1.5,
    idlePeriodRange: [5000, 8000],
    flowerParallaxStrength: 10,
    // Input and autoplay.
    inputCooldown: 650,
    wheel: true,
    swipeDistance: 40,
    autoplayEnabled: true,
    autoplayDelay: 6000,
    pauseOnHover: true,
    pauseOnFocus: true,
    pauseButton: false,           // pause / play button under the arrows
    soundButton: false,           // bubble-pop sound toggle (sound stays off without it)
    loop: true,
    respectReducedMotion: true,
    reducedFadeDuration: 300,
    // Footballs (screen 2): the game. Distances and speeds in desktop Figma
    // px (phones scale them to their 390 frame). See the notes at the end
    // of this file's header for "more playful" / "calmer".
    balls: {
      enabled: true,
      roam: 'stage',              // 'stage' = the whole screen; 'limited' = keep roamInset clear at the edges
      roamInset: 0,
      chaseRadius: 170,           // from the ball's edge, where the cursor scares it
      fleeStrength: 5200,         // px/s² with the cursor right on it
      fleeCurve: 1.5,             // > 1: gentle at the edge of the radius, strong up close
      maxSpeed: 1600,             // px/s
      friction: 1.15,             // per second: higher stops sooner
      bounce: .7,                 // speed kept off the edges (0-1)
      edgeGrip: .96,              // sideways speed kept when touching an edge
      ballBounce: true,           // the two balls bounce off each other
      ballRestitution: .8,
      rolling: 1,                 // spin per distance rolled (1 = a real roll)
      squash: .14,                // most squash on a hard bounce
      squashSpring: 260,
      squashDamping: 16,
      kickStrength: 1100,         // px/s a click or tap adds
      throwStrength: 1,           // × the pointer's speed when let go
      maxThrow: 2600,
      dragThreshold: 6,           // screen px before a press becomes a drag
      returnDelay: 8000,          // ms without interaction, then home
      returnDelayTouch: 5000,     // after a tap or throw on touch screens
      returnSpeed: 1.4,           // per second (glide home)
      escapeTime: 600,            // ms a cornered ball keeps breaking out
      restSpeed: 60,              // below this a ball counts as resting
      controlPush: 900,           // px/s² nudging a resting ball off a button
      thudSpeed: 250,             // softest hit that makes a sound
      maxFrame: .05,              // longest step in s (no jumps after a tab switch)
      sound: false,               // soft "thud" (Web Audio); no visible toggle
      touch: 'kick-throw'         // 'kick-throw' or 'off' (no interaction on touch)
    },
    // Bubbles (screen 1).
    bubbles: {
      speed: 26,                  // Figma px a second (big ones go slower)
      sizeRange: [70, 260],       // Figma px, for new bubbles
      sway: 14,                   // side to side, Figma px
      wobble: .035,               // squash and stretch
      repelRadius: 120,           // Figma px around the cursor
      repelStrength: 70,
      parallax: 12,               // px at the largest bubble
      respawnDelay: [1000, 3000],
      particles: [10, 16],
      popDuration: 150,
      burstDuration: 400
    }
  };

  // Each bubble of burbujas.webp (1024 × 1024): x, y, size.
  var SPRITES = [
    [96, 208, 408], [480, 524, 352], [100, 664, 236], [696, 46, 216], [528, 230, 208],
    [820, 366, 176], [828, 800, 120], [388, 58, 116], [364, 856, 100]
  ];
  var SPRITE_SIZE = 1024;

  var phone = window.matchMedia('(max-width: 767.98px)');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  var en = document.documentElement.lang === 'en';
  var T = en
    ? { pause: 'Pause the carousel', sound: 'Bubble pop sound' }
    : { pause: 'Pausar el carrusel', sound: 'Sonido de las burbujas' };
  var ICONS = {
    pause: '<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M6 4.5h2.5v11H6zM11.5 4.5H14v11h-2.5z" fill="currentColor"/></svg>',
    play: '<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M7 4.5v11l8.5-5.5z" fill="currentColor"/></svg>',
    soundOff: '<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M3.5 7.5h3l4-3.5v12l-4-3.5h-3z" fill="currentColor"/><path d="m13 8 4 4m0-4-4 4" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>',
    soundOn: '<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M3.5 7.5h3l4-3.5v12l-4-3.5h-3z" fill="currentColor"/><path d="M13 7a4 4 0 0 1 0 6m2-8.5a7 7 0 0 1 0 11" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>'
  };

  function reduced() { return CONFIG.respectReducedMotion && reduceMotion.matches; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function each(list, fn) { Array.prototype.forEach.call(list, fn); }
  function wait(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); }
  function supportsAnimate() { return typeof Element.prototype.animate === 'function'; }

  /* ------------------------------------------------- animation helpers */

  // Running animations per element, so a new move can start from where an
  // element is now (computed values include running animations).
  var running = new WeakMap();
  function snap(el, props) {
    var cs = getComputedStyle(el);
    var out = {};
    props.forEach(function (prop) { out[prop] = cs[prop]; });
    return out;
  }
  function stop(el) {
    (running.get(el) || []).forEach(function (anim) { anim.cancel(); });
    running.delete(el);
    el.style.willChange = '';
  }
  function play(el, keyframes, options) {
    var anim = el.animate(keyframes, Object.assign({ fill: 'both', easing: CONFIG.easing }, options));
    var list = running.get(el) || [];
    list.push(anim);
    running.set(el, list);
    el.style.willChange = 'transform, opacity';
    return anim;
  }
  function done(anim) { return anim.finished.catch(function () { return null; }); }

  /* -------------------------------------------------------------- stage */

  function initStage(stage) {
    var statesBox = stage.querySelector('.stage__states');
    var states = Array.prototype.slice.call(stage.querySelectorAll('.stage__state')).map(parseState);
    if (states.length < 2) return;
    var controls = stage.querySelector('.stage__controls');
    var animated = supportsAnimate();
    var current = 0;
    var generation = 0;             // bumped by every move
    var settling = false;           // a move is still playing
    var lastInput = -Infinity;

    states.forEach(function (state, i) {
      state.el.classList.toggle('is-current', i === 0);
      setInert(state, i !== 0);
    });

    function setInert(state, off) {
      if (off) { state.el.setAttribute('aria-hidden', 'true'); state.el.inert = true; }
      else { state.el.removeAttribute('aria-hidden'); state.el.inert = false; }
    }

    function u() { return stage.clientWidth / (phone.matches ? 390 : 1440); }

    /* ---- the markup of one screen */
    function parseState(el) {
      var state = { el: el, back: el.querySelector('.stage__back'), lines: [], pops: [], blooms: [], bubbles: null, imgs: null };
      state.media = el.querySelector('.stage__media');
      state.mediaImg = state.media && state.media.querySelector('img');
      each(el.querySelectorAll('[data-anim^="title-"]'), function (layer) {
        var side = layer.getAttribute('data-anim') === 'title-top' ? -1 : 1;
        var split = parseFloat(layer.getAttribute('data-split'));
        if (!(split > 0 && split < 1)) { state.lines.push({ el: layer, side: side, order: 0 }); return; }
        // Two copies of the name, each clipped to one line, so the lines
        // can move on their own. The copy is decorative.
        var img = layer.tagName === 'IMG' ? layer : layer.querySelector('img');
        var copy;
        if (layer.tagName === 'IMG') copy = layer.cloneNode(false);
        else {
          copy = document.createElement('div');
          copy.className = layer.className;
          copy.setAttribute('style', layer.getAttribute('style'));
          copy.appendChild(img.cloneNode(false));
        }
        copy.removeAttribute('data-anim');
        copy.removeAttribute('data-split');
        copy.setAttribute('aria-hidden', 'true');
        (copy.tagName === 'IMG' ? copy : copy.querySelector('img')).alt = '';
        layer.parentNode.insertBefore(copy, layer.nextSibling);
        var cut = (split * 100).toFixed(1);
        layer.style.clipPath = 'inset(0 0 ' + (100 - cut).toFixed(1) + '% 0)';
        copy.style.clipPath = 'inset(' + cut + '% 0 0 0)';
        state.lines.push({ el: layer, side: side, order: 0 }, { el: copy, side: side, order: 1 });
      });
      each(el.querySelectorAll('[data-anim="pop"]'), function (img) { state.pops.push({ el: img }); });
      each(el.querySelectorAll('[data-anim="bloom"]'), function (img) {
        if (img.getAttribute('data-origin')) img.style.transformOrigin = img.getAttribute('data-origin');
        state.blooms.push({ el: img });
      });
      // Bigger decorations first, and they move more with the mouse.
      [state.pops, state.blooms].forEach(function (list) {
        list.forEach(function (d) {
          var cs = d.el.style;
          d.area = (parseFloat(cs.getPropertyValue('--w')) || 1) * (parseFloat(cs.getPropertyValue('--h')) || 1);
        });
        var max = Math.max.apply(null, list.map(function (d) { return d.area; }).concat(1));
        list.forEach(function (d) { d.depth = Math.sqrt(d.area / max); });
        list.sort(function (a, b) { return b.area - a.area; });
      });
      state.pops.forEach(function (d) {
        var s = d.el.style;
        var big = .6 + .4 * d.depth;
        s.setProperty('--fx', (rand(-1, 1) * CONFIG.floatDrift).toFixed(1));
        s.setProperty('--fy', (CONFIG.floatAmplitude * rand(.75, 1.1)).toFixed(1));
        s.setProperty('--fr', (rand(-1, 1) * CONFIG.floatRotation).toFixed(1) + 'deg');
        s.setProperty('--fd', Math.round(rand(CONFIG.floatPeriodRange[0], CONFIG.floatPeriodRange[1]) * big) + 'ms');
      });
      state.blooms.forEach(function (d) {
        var s = d.el.style;
        s.setProperty('--ia', CONFIG.idleScaleAmount);
        s.setProperty('--ir', (Math.random() < .5 ? -1 : 1) * CONFIG.idleRotation + 'deg');
        s.setProperty('--id', Math.round(rand(CONFIG.idlePeriodRange[0], CONFIG.idlePeriodRange[1])) + 'ms');
      });
      var bubbleImg = el.querySelector('[data-bubbles]');
      if (bubbleImg) state.bubbleImg = bubbleImg;
      return state;
    }

    /* ---- pictures: load, then decode before showing */
    function pictures(state) {
      if (!state.imgs) state.imgs = Array.prototype.slice.call(state.el.querySelectorAll('img'));
      return state.imgs;
    }
    function load(state) {
      pictures(state).forEach(function (img) { if (img.loading === 'lazy') img.loading = 'eager'; });
    }
    function ready(state) {
      if (state.ready) return state.ready;
      load(state);
      state.ready = Promise.all(pictures(state).map(function (img) {
        return img.decode ? img.decode().catch(function () {}) : Promise.resolve();
      }));
      return state.ready;
    }

    /* ---- the move */
    var LINE_PROPS = ['translate', 'scale', 'opacity'];
    var DECOR_PROPS = ['scale', 'rotate', 'opacity', 'translate'];

    function lineAway(line, dir, leaving) {
      // Leaving, the top name goes up and the bottom name down (moving
      // down the screens); arriving, each comes from the other side.
      var sign = line.side * dir * (leaving ? 1 : -1);
      var angle = CONFIG.titleAxisAngle * Math.PI / 180;
      var dist = CONFIG.titleTravel * u() * sign;
      return {
        translate: (Math.cos(angle) * dist).toFixed(1) + 'px ' + (Math.sin(angle) * dist).toFixed(1) + 'px',
        scale: String(CONFIG.titleDepthScale),
        opacity: '0'
      };
    }
    function lineDelay(line, dir) {
      // The leading name and line go first in the direction of travel.
      var first = dir > 0 ? -1 : 1;
      return (line.side === first ? 0 : CONFIG.titleStagger) + line.order * CONFIG.lineStagger;
    }

    function leave(state, dir, gen) {
      var visible = state.el.classList.contains('is-current') || state.el.classList.contains('is-leaving');
      if (!visible) return;
      state.el.classList.remove('is-current');
      state.el.classList.add('is-leaving');
      setInert(state, true);
      var anims = [];
      state.lines.forEach(function (line) {
        var from = snap(line.el, LINE_PROPS);
        stop(line.el);
        anims.push(play(line.el, [from, lineAway(line, dir, true)], {
          duration: CONFIG.titleDuration * .8, delay: lineDelay(line, dir) * .6
        }));
      });
      if (state.mediaImg) {
        var fromImg = snap(state.mediaImg, ['translate']);
        var clip = snap(state.media, ['clipPath']);
        stop(state.mediaImg); stop(state.media);
        // Hold the frame where it is; the next photo slides in over it.
        play(state.media, [clip, clip], { duration: CONFIG.mediaDuration });
        anims.push(play(state.mediaImg, [fromImg, { translate: '0 ' + (-dir * CONFIG.mediaParallax) + '%' }], { duration: CONFIG.mediaDuration }));
      }
      if (state.back) {
        // Stays under the incoming wall; finish any fade it was in.
        var fromBack = snap(state.back, ['opacity']);
        stop(state.back);
        play(state.back, [fromBack, { opacity: '1' }], { duration: 200 });
      }
      if (state.balls) state.balls.stop();
      state.pops.forEach(function (d) {
        var from = snap(d.el, DECOR_PROPS);
        stop(d.el);
        d.el.classList.remove('is-floating');
        anims.push(play(d.el, [from, { scale: '.9', rotate: from.rotate, opacity: '0', translate: from.translate }], {
          duration: CONFIG.exitDuration, easing: 'ease-in'
        }));
      });
      state.blooms.forEach(function (d) {
        var from = snap(d.el, DECOR_PROPS);
        stop(d.el);
        d.el.classList.remove('is-idle');
        anims.push(play(d.el, [from, { scale: String(CONFIG.flowerExitScale), rotate: from.rotate, opacity: '0', translate: from.translate }], {
          duration: CONFIG.flowerExitDuration, easing: 'ease-in'
        }));
      });
      if (state.bubbles) {
        var fromB = snap(state.bubbles.box, ['opacity']);
        stop(state.bubbles.box);
        anims.push(play(state.bubbles.box, [fromB, { opacity: '0' }], { duration: CONFIG.exitDuration, easing: 'ease-in' }));
      }
      Promise.all(anims.map(done)).then(function () {
        // Hide it unless a later move brought it back.
        if (state.leaveGen !== gen) return;
        state.el.classList.remove('is-leaving');
        reset(state);
        if (state.bubbles) state.bubbles.stop();
      });
      state.leaveGen = gen;
    }

    function reset(state) {
      state.lines.forEach(function (line) { stop(line.el); });
      if (state.media) { stop(state.media); stop(state.mediaImg); }
      if (state.back) stop(state.back);
      state.pops.concat(state.blooms).forEach(function (d) { stop(d.el); d.el.classList.remove('is-floating', 'is-idle'); });
      if (state.bubbles) stop(state.bubbles.box);
      if (state.balls) state.balls.reset();
    }

    function arrive(state, dir, gen) {
      var wasVisible = state.el.classList.contains('is-leaving');
      state.leaveGen = -1;
      state.el.classList.remove('is-leaving');
      state.el.classList.add('is-current');
      setInert(state, false);
      var anims = [];
      if (state.back) {
        var fromBack = wasVisible ? snap(state.back, ['opacity']) : { opacity: '0' };
        stop(state.back);
        anims.push(play(state.back, [fromBack, { opacity: '1' }], { duration: CONFIG.backDuration, easing: 'ease-out' }));
      }
      state.lines.forEach(function (line) {
        var from = wasVisible ? snap(line.el, LINE_PROPS) : lineAway(line, dir, false);
        stop(line.el);
        anims.push(play(line.el, [from, { translate: '0px 0px', scale: '1', opacity: '1' }], {
          duration: CONFIG.titleDuration, delay: wasVisible ? 0 : 120 + lineDelay(line, dir)
        }));
      });
      if (state.media) {
        var fromClip = wasVisible ? snap(state.media, ['clipPath']) : { clipPath: dir > 0 ? 'inset(100% 0% 0% 0%)' : 'inset(0% 0% 100% 0%)' };
        var fromImg = wasVisible ? snap(state.mediaImg, ['translate']) : { translate: '0 ' + (dir * CONFIG.mediaParallax) + '%' };
        stop(state.media); stop(state.mediaImg);
        anims.push(play(state.media, [fromClip, { clipPath: 'inset(0% 0% 0% 0%)' }], { duration: CONFIG.mediaDuration }));
        anims.push(play(state.mediaImg, [fromImg, { translate: '0 0' }], { duration: CONFIG.mediaDuration }));
      }
      var landed = wasVisible ? 200 : CONFIG.mediaDuration;
      if (state.balls) state.balls.reset();
      state.pops.forEach(function (d, i) {
        var from = snap(d.el, DECOR_PROPS);
        var start = wasVisible ? from : { scale: String(CONFIG.popFrom), opacity: '0', rotate: '0deg', translate: '0px 0px' };
        stop(d.el);
        var anim = play(d.el, [
          start,
          { scale: String(CONFIG.popOvershoot), opacity: '1', rotate: '0deg', translate: '0px 0px', offset: .6 },
          { scale: '1', opacity: '1', rotate: '0deg', translate: '0px 0px' }
        ], { duration: CONFIG.popDuration, delay: landed + CONFIG.popDelay + i * CONFIG.popStagger, easing: 'ease-out' });
        anims.push(anim);
        done(anim).then(function (a) {
          if (!a || state.leaveGen !== -1 || !state.el.classList.contains('is-current')) return;
          stop(d.el);
          if (!reduced()) d.el.classList.add('is-floating');
          if (state.balls) state.balls.ready(d.el);
        });
      });
      state.blooms.forEach(function (d, i) {
        var from = snap(d.el, DECOR_PROPS);
        var r = (Math.random() < .5 ? -1 : 1) * CONFIG.bloomRotation;
        var start = wasVisible ? from : { scale: String(CONFIG.bloomStartScale), rotate: r + 'deg', opacity: '0', translate: '0px 0px' };
        stop(d.el);
        var anim = play(d.el, [
          Object.assign({ easing: 'cubic-bezier(.25, .9, .35, 1)' }, start),
          { scale: String(CONFIG.bloomOvershoot), rotate: (-r * .12).toFixed(2) + 'deg', opacity: '1', translate: '0px 0px', offset: .62, easing: 'ease-in-out' },
          { scale: '1', rotate: '0deg', opacity: '1', translate: '0px 0px' }
        ], { duration: CONFIG.bloomDuration, delay: landed + CONFIG.bloomDelay + i * CONFIG.bloomStagger, easing: 'linear' });
        anims.push(anim);
        done(anim).then(function (a) {
          if (!a || state.leaveGen !== -1 || !state.el.classList.contains('is-current')) return;
          stop(d.el);
          if (!reduced()) d.el.classList.add('is-idle');
        });
      });
      if (state.bubbles) {
        var fromB = wasVisible ? snap(state.bubbles.box, ['opacity']) : { opacity: '0' };
        stop(state.bubbles.box);
        state.bubbles.start();
        anims.push(play(state.bubbles.box, [fromB, { opacity: '1' }], { duration: 600, delay: wasVisible ? 0 : CONFIG.mediaDuration * .6, easing: 'ease-out' }));
      }
      return Promise.all(anims.map(done)).then(function () {
        if (gen !== generation) return;
        // Settled: hand everything back to the stylesheet.
        state.lines.forEach(function (line) { stop(line.el); });
        if (state.media) { stop(state.media); stop(state.mediaImg); }
        if (state.back) stop(state.back);
        if (state.bubbles) stop(state.bubbles.box);
      });
    }

    function fade(from, to, gen) {
      // Reduced motion: a plain crossfade, nothing else moves.
      states.forEach(function (state) {
        if (state !== to && state !== from) { reset(state); state.el.classList.remove('is-current', 'is-leaving'); setInert(state, true); }
      });
      reset(from); reset(to);
      from.el.classList.remove('is-current');
      from.el.classList.add('is-leaving');
      setInert(from, true);
      if (from.bubbles) from.bubbles.stop();
      to.el.classList.add('is-current');
      to.el.classList.remove('is-leaving');
      setInert(to, false);
      to.el.style.zIndex = '5';
      if (to.bubbles) to.bubbles.start();
      var anim = animated
        ? to.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: CONFIG.reducedFadeDuration, easing: 'ease' })
        : null;
      return (anim ? done(anim) : Promise.resolve()).then(function () {
        if (gen !== generation) return;
        to.el.style.zIndex = '';
        from.el.classList.remove('is-leaving');
      });
    }

    function show(index, dir) {
      var next = ((index % states.length) + states.length) % states.length;
      if (next === current) return;
      var from = states[current];
      var to = states[next];
      var gen = ++generation;
      current = next;
      settling = true;
      clearTimeout(timer);
      load(to);
      load(states[(next + 1) % states.length]);
      updateSoundButton();
      var finished;
      if (reduced() || !animated) finished = fade(from, to, gen);
      else {
        states.forEach(function (state) { if (state !== to) leave(state, dir, gen); });
        finished = arrive(to, dir, gen);
      }
      finished.then(function () {
        if (gen !== generation) return;
        settling = false;
        schedule();
      });
    }

    /** One step from the user (arrows, wheel, swipe, keys). */
    function step(dir) {
      var now = performance.now();
      if (now - lastInput < CONFIG.inputCooldown) return false;
      if (!CONFIG.loop && (current + dir < 0 || current + dir >= states.length)) return false;
      lastInput = now;
      show(current + dir, dir);
      return true;
    }

    stage.querySelector('[data-stage-prev]').addEventListener('click', function () { step(-1); });
    stage.querySelector('[data-stage-next]').addEventListener('click', function () { step(1); });

    stage.addEventListener('keydown', function (event) {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      var dir = { ArrowDown: 1, PageDown: 1, ArrowRight: 1, ArrowUp: -1, PageUp: -1, ArrowLeft: -1 }[event.key];
      if (!dir) return;
      event.preventDefault();
      step(dir);
    });

    // Mouse wheel: one screen per gesture while the stage is (almost) all
    // on screen; at the first / last screen the page scrolls on as usual.
    var gesture = null;
    stage.addEventListener('wheel', function (event) {
      if (!CONFIG.wheel || event.ctrlKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      var balls = states[current].balls;
      if (balls && balls.dragging()) return;
      var now = performance.now();
      var dir = event.deltaY > 0 ? 1 : -1;
      if (!gesture || now - gesture.t > 220 || gesture.dir !== dir) {
        var box = stage.getBoundingClientRect();
        var seen = Math.min(box.bottom, window.innerHeight) - Math.max(box.top, 0);
        var atEnd = dir > 0 ? current === states.length - 1 : current === 0;
        gesture = { dir: dir, used: false, capture: seen >= Math.min(box.height, window.innerHeight) * .8 && !atEnd };
      }
      gesture.t = now;
      if (!gesture.capture) return;
      event.preventDefault();
      if (!gesture.used && step(dir)) gesture.used = true;
    }, { passive: false });

    // Touch: a sideways swipe (the page keeps scrolling up and down).
    var touch = null;
    stage.addEventListener('touchstart', function (event) {
      // A drag or tap on a football is the game's, not a swipe.
      if (event.target.closest && event.target.closest('.stage__ball.is-playable')) { touch = null; return; }
      touch = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
    }, { passive: true });
    stage.addEventListener('touchend', function (event) {
      if (!touch) return;
      var t = event.changedTouches[0];
      var dx = t.clientX - touch.x;
      var dy = t.clientY - touch.y;
      touch = null;
      if (Math.abs(dx) >= CONFIG.swipeDistance && Math.abs(dx) > Math.abs(dy) * 1.2) step(dx < 0 ? 1 : -1);
    }, { passive: true });

    /* ---- autoplay: one setTimeout at a time */
    var timer = null;
    var userPaused = !CONFIG.autoplayEnabled || reduced();
    var hovering = false;
    var keyboardInside = false;
    var inView = false;

    function canPlay() {
      var balls = states[current].balls;
      return !userPaused && !settling && !hovering && !keyboardInside && inView && !document.hidden && !(balls && balls.busy());
    }
    function schedule() {
      clearTimeout(timer);
      timer = null;
      statesBox.setAttribute('aria-live', userPaused ? 'polite' : 'off');
      if (canPlay()) timer = setTimeout(advance, CONFIG.autoplayDelay);
    }
    function advance() {
      timer = null;
      var next = states[(current + 1) % states.length];
      ready(next).then(function () {
        if (canPlay()) show(current + 1, 1);
        else schedule();
      });
    }

    var pauseButton = null;
    function updatePause() {
      if (!pauseButton) return;
      pauseButton.setAttribute('aria-pressed', String(userPaused));
      pauseButton.innerHTML = userPaused ? ICONS.play : ICONS.pause;
    }
    if (CONFIG.pauseButton) {
      pauseButton = document.createElement('button');
      pauseButton.type = 'button';
      pauseButton.className = 'btn btn--icon stage__pause';
      pauseButton.setAttribute('aria-label', T.pause);
      pauseButton.addEventListener('click', function () {
        userPaused = !userPaused;
        updatePause();
        schedule();
      });
      updatePause();
      controls.appendChild(pauseButton);
    }

    // Pause while the pointer is over the photo or the controls (mouse only).
    var pointer = { x: 0, y: 0, inside: false };
    function within(el, x, y) {
      if (!el) return false;
      var r = el.getBoundingClientRect();
      return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    }
    stage.addEventListener('pointermove', function (event) {
      if (event.pointerType !== 'mouse') return;
      var r = stage.getBoundingClientRect();
      pointer.x = (event.clientX - r.left) / r.width * 2 - 1;
      pointer.y = (event.clientY - r.top) / r.height * 2 - 1;
      pointer.px = event.clientX - r.left;
      pointer.py = event.clientY - r.top;
      pointer.inside = true;
      wakeParallax();
      if (states[current].balls) states[current].balls.poke();
      if (!CONFIG.pauseOnHover) return;
      var over = within(states[current].media, event.clientX, event.clientY) || within(controls, event.clientX, event.clientY);
      if (over !== hovering) { hovering = over; schedule(); }
    });
    stage.addEventListener('pointerleave', function () {
      pointer.inside = false;
      wakeParallax();
      if (states[current].balls) states[current].balls.poke();
      if (hovering) { hovering = false; schedule(); }
    });
    // Keyboard focus inside (not a mouse click on an arrow).
    function checkFocus() {
      var inside = CONFIG.pauseOnFocus && !!stage.querySelector(':focus-visible');
      if (inside !== keyboardInside) { keyboardInside = inside; schedule(); }
    }
    stage.addEventListener('focusin', checkFocus);
    stage.addEventListener('focusout', function () { setTimeout(checkFocus, 0); });

    function setRunning() {
      var on = inView && !document.hidden;
      stage.classList.toggle('is-paused', !on);
      states.forEach(function (state) {
        if (state.bubbles) state.bubbles.pause(!on);
        if (state.balls) state.balls.pause(!on);
      });
      schedule();
    }
    document.addEventListener('visibilitychange', setRunning);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        inView = entries[entries.length - 1].isIntersecting;
        if (inView) load(states[(current + 1) % states.length]);
        setRunning();
      }, { rootMargin: '0px' }).observe(stage);
    } else {
      inView = true;
    }

    /* ---- mouse parallax for the footballs and flowers (one rAF) */
    var par = { x: 0, y: 0, raf: 0 };
    function wakeParallax() {
      if (!par.raf && finePointer.matches && !reduced()) par.raf = requestAnimationFrame(tickParallax);
    }
    function tickParallax() {
      par.raf = 0;
      var tx = pointer.inside ? pointer.x : 0;
      var ty = pointer.inside ? pointer.y : 0;
      par.x += (tx - par.x) * .12;
      par.y += (ty - par.y) * .12;
      var state = states[current];
      if (!state.balls) state.pops.forEach(function (d) { move(d, CONFIG.parallaxStrength); });
      state.blooms.forEach(function (d) { move(d, CONFIG.flowerParallaxStrength); });
      function move(d, strength) {
        d.el.style.transform = 'translate3d(' + (par.x * strength * d.depth).toFixed(2) + 'px,' + (par.y * strength * d.depth).toFixed(2) + 'px,0)';
      }
      if (Math.abs(tx - par.x) > .001 || Math.abs(ty - par.y) > .001) par.raf = requestAnimationFrame(tickParallax);
    }

    /* ---- the bubble-pop sound toggle (screen 1 only) */
    var soundOn = false;
    var soundButton = null;
    function updateSoundButton() {
      if (!soundButton) return;
      soundButton.hidden = !states[current].bubbles;
      soundButton.setAttribute('aria-pressed', String(soundOn));
      soundButton.innerHTML = soundOn ? ICONS.soundOn : ICONS.soundOff;
    }

    states.forEach(function (state) {
      if (!state.bubbleImg) return;
      state.bubbles = bubbleField(stage, state, u, pointer, function () { return soundOn; });
    });
    states.forEach(function (state) {
      if (!state.pops.length || !CONFIG.balls.enabled || !animated) return;
      state.balls = ballGame(stage, state, u, pointer, { onBusy: schedule });
    });
    if (CONFIG.soundButton && states.some(function (state) { return state.bubbles; })) {
      soundButton = document.createElement('button');
      soundButton.type = 'button';
      soundButton.className = 'btn btn--icon stage__sound';
      soundButton.setAttribute('aria-label', T.sound);
      soundButton.addEventListener('click', function () { soundOn = !soundOn; updateSoundButton(); });
      controls.appendChild(soundButton);
      updateSoundButton();
    }
    if (states[0].bubbles) states[0].bubbles.start();
    states[0].pops.forEach(function (d) { if (!reduced()) d.el.classList.add('is-floating'); });
    states[0].blooms.forEach(function (d) { if (!reduced()) d.el.classList.add('is-idle'); });

    // Fetch and decode the other screens in idle time once this one is up.
    function preload() {
      states.slice(1).reduce(function (chain, state) {
        return chain.then(function () { return ready(state); });
      }, Promise.resolve());
    }
    window.addEventListener('load', function () {
      if ('requestIdleCallback' in window) requestIdleCallback(preload, { timeout: 4000 });
      else setTimeout(preload, 1500);
    });

    reduceMotion.addEventListener && reduceMotion.addEventListener('change', function () {
      if (reduced()) { userPaused = true; updatePause(); }
      states.forEach(function (state) { if (state.balls) state.balls.refresh(); });
      states.forEach(function (state) {
        state.pops.forEach(function (d) { d.el.classList.toggle('is-floating', !reduced() && state === states[current]); });
        state.blooms.forEach(function (d) { d.el.classList.toggle('is-idle', !reduced() && state === states[current]); });
      });
      schedule();
    });

    setRunning();
  }

  /* ------------------------------------------------------------ bubbles */

  /**
   * The bubbles of screen 1: the composition of burbujas.webp at first,
   * then each one drifts up, sways, wobbles, moves out of the cursor's way
   * and pops when clicked or tapped. Positions are kept in Figma px, so a
   * resize only changes the scale. One requestAnimationFrame loop, and only
   * while screen 1 is showing and on screen.
   */
  function bubbleField(stage, state, u, pointer, soundOn) {
    var C = CONFIG.bubbles;
    var img = state.bubbleImg;
    var box = document.createElement('div');
    box.className = 'stage__bubbles';
    box.setAttribute('aria-hidden', 'true');
    img.parentNode.insertBefore(box, img.nextSibling);
    img.style.display = 'none';
    var list = [];
    var raf = 0;
    var active = false;
    var paused = false;
    var last = 0;
    var layoutPhone = null;
    var audio = null;

    function designBox() {
      var s = img.style;
      var p = phone.matches ? 'm' : '';
      function v(name) { return parseFloat(s.getPropertyValue('--' + p + name)); }
      return { x: v('x'), y: v('y'), w: v('w'), h: v('h') };
    }
    function W() { return phone.matches ? 390 : 1440; }
    function H() { return phone.matches ? 700 : 900; }

    function paint(b) {
      var k = u();
      var size = b.size * k;
      var scale = size / b.sprite[2];
      var s = b.el.style;
      s.width = s.height = size.toFixed(1) + 'px';
      s.backgroundSize = (SPRITE_SIZE * scale).toFixed(1) + 'px';
      s.backgroundPosition = (-b.sprite[0] * scale).toFixed(1) + 'px ' + (-b.sprite[1] * scale).toFixed(1) + 'px';
      b.paintedAt = k;
    }

    function layout() {
      // The bubbles where the design has them.
      list.forEach(function (b) { b.el.remove(); });
      list = [];
      var d = designBox();
      var f = d.w / SPRITE_SIZE;
      SPRITES.forEach(function (sp) {
        add(sp, d.x + (sp[0] + sp[2] / 2) * f, d.y + (sp[1] + sp[2] / 2) * f, sp[2] * f);
      });
      layoutPhone = phone.matches;
      list.forEach(draw);
    }

    function add(sprite, x, y, size) {
      var el = document.createElement('div');
      el.className = 'stage__bubble';
      var b = { el: el, sprite: sprite, x: x, y: y, size: size, ox: 0, oy: 0, popped: false };
      setMotion(b);
      el.addEventListener('pointerdown', function (event) {
        event.preventDefault();
        pop(b);
      });
      box.appendChild(el);
      list.push(b);
      paint(b);
      return b;
    }

    function setMotion(b) {
      var range = C.sizeRange;
      var n = Math.min(1, Math.max(0, (b.size - range[0]) / (range[1] - range[0])));
      b.norm = n;
      b.speed = C.speed * (1.25 - .6 * n);
      b.swayF = rand(.25, .5);
      b.wobF = rand(1.2, 2.2);
      b.ph = rand(0, Math.PI * 2);
      b.ph2 = rand(0, Math.PI * 2);
      b.depth = .35 + .65 * n;
      b.t0 = performance.now() / 1000;
    }

    function respawn(b, atBottom) {
      var range = C.sizeRange;
      b.sprite = SPRITES[Math.floor(Math.random() * SPRITES.length)];
      b.size = rand(range[0], range[1]) * (phone.matches ? .45 : 1);
      b.x = rand(b.size / 2, W() - b.size / 2);
      b.y = atBottom ? H() + b.size / 2 + rand(0, 80) : b.y;
      b.ox = b.oy = 0;
      setMotion(b);
      paint(b);
    }

    function draw(b, t) {
      var k = u();
      if (b.paintedAt !== k) paint(b);
      var still = reduced();
      var time = (t || performance.now()) / 1000;
      var sway = still ? 0 : Math.sin((time - b.t0) * b.swayF * Math.PI + b.ph) * C.sway;
      var wob = still ? 0 : Math.sin(time * b.wobF * Math.PI + b.ph2) * C.wobble;
      var px = pointer.inside && !still && finePointer.matches ? pointer.x * C.parallax * b.depth : 0;
      var py = pointer.inside && !still && finePointer.matches ? pointer.y * C.parallax * b.depth : 0;
      var x = (b.x + sway + b.ox - b.size / 2) * k + px;
      var y = (b.y + b.oy - b.size / 2) * k + py;
      b.el.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0) scale(' + (1 + wob).toFixed(4) + ',' + (1 - wob).toFixed(4) + ')';
    }

    function tick(t) {
      raf = 0;
      if (!active || paused) return;
      var dt = Math.min(.05, last ? (t - last) / 1000 : 0);
      last = t;
      if (layoutPhone !== phone.matches) layout();
      var k = u();
      var still = reduced();
      list.forEach(function (b) {
        if (b.popped) return;
        if (!still) b.y -= b.speed * dt;
        // Out of the cursor's way, easing back when it has gone.
        var tx = 0, ty = 0;
        if (pointer.inside && !still && pointer.px != null) {
          // Measured from where the bubble would be without the push, so
          // it settles instead of being chased.
          var dx = b.x - pointer.px / k;
          var dy = b.y - pointer.py / k;
          var reach = C.repelRadius + b.size / 2;
          var dist = Math.sqrt(dx * dx + dy * dy) || 1;
          if (dist < reach) {
            var push = Math.pow(1 - dist / reach, .7) * C.repelStrength;
            tx = dx / dist * push;
            ty = dy / dist * push;
          }
        }
        var ease = Math.min(1, dt * (tx || ty ? 5 : 1.5));
        b.ox += (tx - b.ox) * ease;
        b.oy += (ty - b.oy) * ease;
        if (b.y + b.oy + b.size / 2 < -20) respawn(b, true);
        draw(b, t);
      });
      raf = requestAnimationFrame(tick);
    }

    function run() {
      if (!raf && active && !paused) { last = 0; raf = requestAnimationFrame(tick); }
    }

    function pop(b) {
      if (b.popped) return;
      b.popped = true;
      var k = u();
      var size = b.size * k;
      var rect = b.el.getBoundingClientRect();
      var boxRect = box.getBoundingClientRect();
      var cx = rect.left + rect.width / 2 - boxRect.left;
      var cy = rect.top + rect.height / 2 - boxRect.top;
      var current = b.el.style.transform;
      var anim = b.el.animate([
        { transform: current, opacity: 1 },
        { transform: current + ' scale(1.18)', opacity: 0 }
      ], { duration: C.popDuration, easing: 'ease-out', fill: 'forwards' });
      anim.finished.then(function () { b.el.style.visibility = 'hidden'; anim.cancel(); }, function () {});
      if (!reduced()) burst(cx, cy, size);
      if (soundOn()) sound(b.norm);
      setTimeout(function () {
        if (reduced()) { b.ox = b.oy = 0; }
        else respawn(b, true);
        b.popped = false;
        b.el.style.visibility = '';
        draw(b);
        if (reduced()) b.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400 });
      }, rand(C.respawnDelay[0], C.respawnDelay[1]));
    }

    function burst(cx, cy, size) {
      var ring = document.createElement('span');
      ring.className = 'stage__ring';
      ring.style.width = ring.style.height = size + 'px';
      ring.style.transform = 'translate3d(' + (cx - size / 2) + 'px,' + (cy - size / 2) + 'px,0)';
      box.appendChild(ring);
      var base = ring.style.transform;
      ring.animate([
        { transform: base + ' scale(.7)', opacity: .9 },
        { transform: base + ' scale(1.5)', opacity: 0 }
      ], { duration: C.burstDuration, easing: 'cubic-bezier(.2, .7, .3, 1)', fill: 'forwards' }).finished.then(function () { ring.remove(); }, function () {});
      var count = Math.round(rand(C.particles[0], C.particles[1] + .99));
      for (var i = 0; i < count; i++) {
        var drop = document.createElement('span');
        drop.className = 'stage__drop';
        var d = rand(4, 9);
        drop.style.width = drop.style.height = d + 'px';
        box.appendChild(drop);
        var angle = (i / count) * Math.PI * 2 + rand(-.3, .3);
        var reach = size / 2 * rand(.9, 1.6);
        var start = 'translate3d(' + (cx + Math.cos(angle) * size * .3 - d / 2) + 'px,' + (cy + Math.sin(angle) * size * .3 - d / 2) + 'px,0)';
        var end = 'translate3d(' + (cx + Math.cos(angle) * reach - d / 2) + 'px,' + (cy + Math.sin(angle) * reach + rand(4, 14) - d / 2) + 'px,0) scale(.4)';
        (function (el) {
          el.animate([{ transform: start, opacity: 1 }, { transform: end, opacity: 0 }], {
            duration: C.burstDuration * rand(.8, 1.1), easing: 'cubic-bezier(.2, .7, .3, 1)', fill: 'forwards'
          }).finished.then(function () { el.remove(); }, function () {});
        })(drop);
      }
    }

    // A short "pop" made on the fly: a falling sine chirp and a click of
    // filtered noise; lower and louder for bigger bubbles.
    function sound(norm) {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audio = audio || new Ctx();
      if (audio.state === 'suspended') audio.resume();
      var t = audio.currentTime;
      var f = (950 - 520 * norm) * rand(.85, 1.15);
      var vol = (.08 + .14 * norm) * rand(.8, 1.2);
      var osc = audio.createOscillator();
      var gain = audio.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * .35, t + .09);
      gain.gain.setValueAtTime(.0001, t);
      gain.gain.exponentialRampToValueAtTime(vol, t + .005);
      gain.gain.exponentialRampToValueAtTime(.0001, t + .12);
      osc.connect(gain).connect(audio.destination);
      osc.start(t);
      osc.stop(t + .13);
      var len = Math.floor(audio.sampleRate * .03);
      var buffer = audio.createBuffer(1, len, audio.sampleRate);
      var data = buffer.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var noise = audio.createBufferSource();
      var band = audio.createBiquadFilter();
      var ng = audio.createGain();
      noise.buffer = buffer;
      band.type = 'bandpass';
      band.frequency.value = f * 2;
      ng.gain.value = vol * .6;
      noise.connect(band).connect(ng).connect(audio.destination);
      noise.start(t);
    }

    layout();
    window.addEventListener('resize', function () { if (!raf) list.forEach(function (b) { draw(b); }); });

    return {
      box: box,
      start: function () { active = true; run(); },
      stop: function () { active = false; cancelAnimationFrame(raf); raf = 0; },
      pause: function (off) { paused = off; if (off) { cancelAnimationFrame(raf); raf = 0; } else run(); }
    };
  }

  /* ---------------------------------------------------------- footballs */

  /**
   * The footballs of screen 2 as a small game (designer's comment
   * 2026-12-10). Idle, each ball keeps the CSS float. Near the cursor it
   * runs away, rolls with momentum and friction, bounces softly off the
   * stage edges and the other ball (with a little squash), and slides out
   * of corners. Click to kick, drag and release to throw (mouse, touch and
   * pen share the same pointer code; no chase on touch). After a quiet
   * spell it glides home and floats again. Positions are in Figma px of
   * the current layout (1440 × 900, phones 390 × 700), so a resize only
   * changes the scale. One requestAnimationFrame loop, only while screen 2
   * is showing, on screen, the tab visible and a ball is moving.
   */
  function ballGame(stage, state, u, pointer, hooks) {
    var C = CONFIG.balls;
    var balls = [];
    var raf = 0;
    var last = 0;
    var enabled = false;       // screen 2 is showing and the balls are in
    var paused = false;        // tab hidden or stage off screen
    var k = 1;                 // screen px per Figma px (cached)
    var layoutPhone = null;
    var controls = [];         // "Ver proyectos" and the arrows, Figma px
    var busy = false;
    var audio = null;

    function W() { return phone.matches ? 390 : 1440; }
    function H() { return phone.matches ? 700 : 900; }
    function sc() { return W() / 1440; }   // tuning values are desktop Figma px
    function touchy(event) { return event.pointerType !== 'mouse'; }

    state.pops.forEach(function (d) {
      var el = d.el;
      el.classList.add('stage__ball');
      el.setAttribute('draggable', 'false');
      var b = { el: el, mode: 'idle', ready: false, x: 0, y: 0, vx: 0, vy: 0, angle: 0, spin: 0, sq: 0, sqv: 0, axis: 0, touched: 0, drag: null };
      balls.push(b);
      el.addEventListener('pointerdown', function (event) { press(b, event); });
      el.addEventListener('pointermove', function (event) { dragMove(b, event); });
      el.addEventListener('pointerup', function (event) { release(b, event, false); });
      el.addEventListener('pointercancel', function (event) { release(b, event, true); });
      el.addEventListener('dragstart', function (event) { event.preventDefault(); });
    });

    /* ---- measures, read outside the loop */
    function home(b) {
      var s = b.el.style;
      var p = phone.matches ? 'm' : '';
      function v(name) { return parseFloat(s.getPropertyValue('--' + p + name)); }
      var w = v('w'), h = v('h');
      b.hx = v('x') + w / 2;
      b.hy = v('y') + h / 2;
      b.r = Math.min(w, h) / 2;
      b.m = b.r * b.r;
    }
    function measure() {
      k = u();
      if (layoutPhone !== phone.matches) {
        layoutPhone = phone.matches;
        balls.forEach(function (b) { home(b); goHome(b); });
      }
      var box = stage.getBoundingClientRect();
      controls = [state.el.querySelector('.stage__link'), stage.querySelector('.stage__controls')]
        .filter(Boolean).map(function (el) {
          var r = el.getBoundingClientRect();
          return { l: (r.left - box.left) / k, t: (r.top - box.top) / k, r: (r.right - box.left) / k, b: (r.bottom - box.top) / k };
        });
      balls.forEach(function (b) { if (b.mode !== 'idle') { clampIn(b); render(b); } });
    }
    function bounds(b) {
      var inset = C.roam === 'limited' ? C.roamInset * sc() : 0;
      return { l: inset + b.r, t: inset + b.r, r: W() - inset - b.r, b: H() - inset - b.r };
    }
    function clampIn(b) {
      var B = bounds(b);
      b.x = Math.min(B.r, Math.max(B.l, b.x));
      b.y = Math.min(B.b, Math.max(B.t, b.y));
    }

    /* ---- states of one ball: idle (CSS float) -> free (physics) -> home */
    function playable() { return enabled && !reduced(); }
    function setPlayable() {
      balls.forEach(function (b) { b.el.classList.toggle('is-playable', playable() && b.ready); });
    }
    function activate(b) {
      if (b.mode !== 'idle') return;
      // Take over from the float exactly where it is, so nothing jumps.
      var cs = getComputedStyle(b.el);
      var t = cs.translate && cs.translate !== 'none' ? cs.translate.split(' ').map(parseFloat) : [0, 0];
      var rot = cs.rotate && cs.rotate !== 'none' ? parseFloat(cs.rotate) || 0 : 0;
      b.x = b.hx + (t[0] || 0) / k;
      b.y = b.hy + (t[1] || 0) / k;
      b.angle = rot;
      b.vx = b.vy = b.sq = b.sqv = 0;
      b.el.classList.remove('is-floating');
      b.el.style.willChange = 'transform';
      b.mode = 'free';
      b.touched = performance.now();
      render(b);
      wake();
    }
    function goHome(b) {
      b.mode = 'idle';
      b.x = b.hx; b.y = b.hy;
      b.vx = b.vy = b.sq = b.sqv = 0;
      b.angle = 0;
      b.drag = null;
      b.el.classList.remove('is-dragging');
      b.el.style.transform = '';
      b.el.style.willChange = '';
    }
    function settle(b) {
      goHome(b);
      if (enabled && !reduced()) b.el.classList.add('is-floating');
    }

    /* ---- pointer: kick (click / tap) and throw (drag and release) */
    function press(b, event) {
      if (!playable() || !b.ready || event.button > 0) return;
      if (touchy(event) && C.touch === 'off') return;
      event.preventDefault();
      event.stopPropagation();
      activate(b);
      b.touch = touchy(event);
      try { b.el.setPointerCapture(event.pointerId); } catch (e) {}
      var p = toStage(event);
      b.drag = { id: event.pointerId, sx: event.clientX, sy: event.clientY, px: p.x, py: p.y, ox: b.x - p.x, oy: b.y - p.y, moved: false, samples: [{ x: p.x, y: p.y, t: event.timeStamp }] };
      b.touched = performance.now();
      setBusy();
    }
    function dragMove(b, event) {
      var d = b.drag;
      if (!d || d.id !== event.pointerId) return;
      event.stopPropagation();
      var p = toStage(event);
      if (!d.moved && Math.hypot(event.clientX - d.sx, event.clientY - d.sy) >= C.dragThreshold) {
        d.moved = true;
        b.el.classList.add('is-dragging');
      }
      d.px = p.x; d.py = p.y;
      d.samples.push({ x: p.x, y: p.y, t: event.timeStamp });
      while (d.samples.length > 2 && event.timeStamp - d.samples[0].t > 100) d.samples.shift();
      b.touched = performance.now();
      wake();
    }
    function release(b, event, cancelled) {
      var d = b.drag;
      if (!d || d.id !== event.pointerId) return;
      event.stopPropagation();
      b.drag = null;
      b.el.classList.remove('is-dragging');
      var S = sc();
      if (!cancelled && !d.moved) {
        // Kick: away from where it was pressed (up if dead centre).
        var dx = b.x - d.px, dy = b.y - d.py;
        var len = Math.hypot(dx, dy);
        if (len < b.r * .15) { dx = rand(-.4, .4); dy = -1; len = Math.hypot(dx, dy); }
        b.vx += dx / len * C.kickStrength * S;
        b.vy += dy / len * C.kickStrength * S;
        squash(b, Math.atan2(dy, dx), C.squash * .8);
        thud(.7);
      } else if (!cancelled) {
        // Throw with the pointer's speed over the last ~100ms.
        var s = d.samples;
        var a = s[0], z = s[s.length - 1];
        var dt = Math.max(16, z.t - a.t) / 1000;
        var vx = (z.x - a.x) / dt * C.throwStrength, vy = (z.y - a.y) / dt * C.throwStrength;
        var v = Math.hypot(vx, vy), max = C.maxThrow * S;
        if (v > max) { vx *= max / v; vy *= max / v; }
        if (event.timeStamp - z.t > 80) vx = vy = 0;     // held still before letting go
        b.vx = vx; b.vy = vy;
      }
      b.touched = performance.now();
      setBusy();
      wake();
    }
    function toStage(event) {
      var box = stage.getBoundingClientRect();
      return { x: (event.clientX - box.left) / k, y: (event.clientY - box.top) / k };
    }

    /* ---- physics */
    function squash(b, normalAngle, amount) {
      b.axis = normalAngle;
      b.sqv += amount * C.squashSpring * .12;
    }

    function chasing(b) {
      // The cursor near this ball (mouse only; no chase on touch).
      if (!pointer.inside || pointer.px == null || !finePointer.matches || b.drag) return null;
      var px = pointer.px / k, py = pointer.py / k;
      var dx = b.x - px, dy = b.y - py;
      var dist = Math.hypot(dx, dy);
      var reach = C.chaseRadius * sc() + b.r;
      if (dist >= reach) return null;
      if (dist < .5) { dx = rand(-1, 1); dy = rand(-1, 1); dist = Math.hypot(dx, dy); }
      var f = C.fleeStrength * sc() * Math.pow(1 - dist / reach, C.fleeCurve);
      return { x: dx / dist * f, y: dy / dist * f };
    }

    function step(b, h, now, S) {
      if (b.mode === 'home') {
        // Glide back to the design position and an upright spin.
        var e = 1 - Math.exp(-C.returnSpeed * h);
        var turn = Math.round(b.angle / 360) * 360;
        b.x += (b.hx - b.x) * e;
        b.y += (b.hy - b.y) * e;
        b.angle += (turn - b.angle) * e;
        b.vx = b.vy = 0;
      } else if (b.drag) {
        var B0 = bounds(b);
        var tx = Math.min(B0.r, Math.max(B0.l, b.drag.px + b.drag.ox));
        var ty = Math.min(B0.b, Math.max(B0.t, b.drag.py + b.drag.oy));
        var nvx = (tx - b.x) / h, nvy = (ty - b.y) / h;
        b.x = tx; b.y = ty;
        b.vx = nvx; b.vy = nvy;
      } else {
        var ax = 0, ay = 0;
        var B = bounds(b);
        var f = chasing(b);
        if (f) {
          b.touched = now;
          b.touch = false;
          // Against an edge, turn the push into a slide along it; in a
          // corner, break out along the edge that passes the cursor at
          // the greater distance, and keep going that way for a moment,
          // so a cornered ball always gets out.
          var edges = [];
          if (b.x <= B.l + 1) edges.push([1, 0]);
          if (b.x >= B.r - 1) edges.push([-1, 0]);
          if (b.y <= B.t + 1) edges.push([0, 1]);
          if (b.y >= B.b - 1) edges.push([0, -1]);
          var pushing = edges.filter(function (n) { return f.x * n[0] + f.y * n[1] < 0; });
          var mag = Math.hypot(f.x, f.y);
          if (pushing.length >= 2 && !(b.escape && now < b.escape.until)) {
            var px = pointer.px / k - b.x, py = pointer.py / k - b.y;
            var n1 = pushing[0], n2 = pushing[1];
            var off1 = px * n1[0] + py * n1[1], off2 = px * n2[0] + py * n2[1];
            var out = Math.abs(off1 - off2) < 1 ? (Math.random() < .5 ? n1 : n2) : (off1 > off2 ? n2 : n1);
            b.escape = { x: out[0], y: out[1], until: now + C.escapeTime };
          }
          if (b.escape && now < b.escape.until) {
            var e = Math.max(mag, C.fleeStrength * S * .6);
            f = { x: b.escape.x * e, y: b.escape.y * e };
          } else {
            pushing.forEach(function (n) {
              var into = f.x * n[0] + f.y * n[1];
              var tdir = [-n[1], n[0]];
              var along = f.x * tdir[0] + f.y * tdir[1];
              var room = tdir[0] ? (tdir[0] > 0 ? B.r - b.x : b.x - B.l) : (tdir[1] > 0 ? B.b - b.y : b.y - B.t);
              var sign = Math.abs(along) > Math.abs(into) * .2 ? Math.sign(along) : (room > 2 * b.r ? 1 : -1);
              f.x += -into * n[0] + Math.abs(into) * sign * tdir[0];
              f.y += -into * n[1] + Math.abs(into) * sign * tdir[1];
            });
          }
          ax += f.x; ay += f.y;
        }
        var speed = Math.hypot(b.vx, b.vy);
        if (speed < C.restSpeed * S) {
          // Resting on "Ver proyectos" or the arrows: nudge it off.
          controls.forEach(function (c) {
            var nx = Math.max(c.l, Math.min(b.x, c.r)), ny = Math.max(c.t, Math.min(b.y, c.b));
            var dx = b.x - nx, dy = b.y - ny, d = Math.hypot(dx, dy);
            if (d >= b.r) return;
            if (d < .5) { dx = b.x - (c.l + c.r) / 2; dy = b.y - (c.t + c.b) / 2; d = Math.hypot(dx, dy) || 1; }
            ax += dx / d * C.controlPush * S;
            ay += dy / d * C.controlPush * S;
          });
        }
        b.vx += ax * h; b.vy += ay * h;
        var drag = Math.exp(-C.friction * h);
        b.vx *= drag; b.vy *= drag;
        speed = Math.hypot(b.vx, b.vy);
        var max = C.maxSpeed * S;
        if (speed > max) { b.vx *= max / speed; b.vy *= max / speed; }
        b.x += b.vx * h; b.y += b.vy * h;
        wall(b, B, S);
      }
      // Roll: spin follows the distance travelled.
      var v = Math.hypot(b.vx, b.vy);
      if (b.mode !== 'home') {
        var dir = Math.abs(b.vx) >= Math.abs(b.vy) * .3 ? Math.sign(b.vx) : Math.sign(b.vy);
        b.angle += dir * v * h / b.r * C.rolling * 180 / Math.PI;
      }
      // Squash: a damped spring back to round.
      b.sqv += (-C.squashSpring * b.sq - C.squashDamping * b.sqv) * h;
      b.sq += b.sqv * h;
    }

    function wall(b, B, S) {
      var hit = 0;
      if (b.x < B.l) { b.x = B.l; if (b.vx < 0) { hit = -b.vx; b.vx = -b.vx * C.bounce; b.vy *= C.edgeGrip; squash(b, 0, Math.min(C.squash, hit / (C.maxSpeed * S) * C.squash * 1.6)); } }
      else if (b.x > B.r) { b.x = B.r; if (b.vx > 0) { hit = b.vx; b.vx = -b.vx * C.bounce; b.vy *= C.edgeGrip; squash(b, Math.PI, Math.min(C.squash, hit / (C.maxSpeed * S) * C.squash * 1.6)); } }
      if (b.y < B.t) { b.y = B.t; if (b.vy < 0) { hit = Math.max(hit, -b.vy); b.vy = -b.vy * C.bounce; b.vx *= C.edgeGrip; squash(b, Math.PI / 2, Math.min(C.squash, -b.vy / C.bounce / (C.maxSpeed * S) * C.squash * 1.6)); } }
      else if (b.y > B.b) { b.y = B.b; if (b.vy > 0) { hit = Math.max(hit, b.vy); b.vy = -b.vy * C.bounce; b.vx *= C.edgeGrip; squash(b, -Math.PI / 2, Math.min(C.squash, -b.vy / C.bounce / (C.maxSpeed * S) * C.squash * 1.6)); } }
      if (hit > C.thudSpeed * S) thud(Math.min(1, hit / (C.maxSpeed * S)));
    }

    function collide(a, b, S) {
      var dx = b.x - a.x, dy = b.y - a.y;
      var d = Math.hypot(dx, dy);
      var min = a.r + b.r;
      if (d >= min) return;
      if (a.mode === 'idle') activate(a);
      if (b.mode === 'idle') activate(b);
      if (d < .01) { dx = 1; dy = 0; d = 1; }
      var nx = dx / d, ny = dy / d;
      // A held ball doesn't give way.
      var ia = a.drag ? 0 : 1 / a.m, ib = b.drag ? 0 : 1 / b.m;
      if (!ia && !ib) return;
      var over = min - d;
      a.x -= nx * over * ia / (ia + ib); a.y -= ny * over * ia / (ia + ib);
      b.x += nx * over * ib / (ia + ib); b.y += ny * over * ib / (ia + ib);
      var rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (rel >= 0) return;
      var j = -(1 + C.ballRestitution) * rel / (ia + ib);
      a.vx -= j * ia * nx; a.vy -= j * ia * ny;
      b.vx += j * ib * nx; b.vy += j * ib * ny;
      var amount = Math.min(C.squash, -rel / (C.maxSpeed * S) * C.squash * 1.6);
      squash(a, Math.atan2(ny, nx), amount);
      squash(b, Math.atan2(-ny, -nx), amount);
      a.touched = b.touched = Math.max(a.touched, b.touched);
      if (-rel > C.thudSpeed * S) thud(Math.min(1, -rel / (C.maxSpeed * S)));
    }

    function render(b) {
      var s = Math.max(-.4, Math.min(.4, b.sq));
      var ax = (b.axis * 180 / Math.PI).toFixed(1);
      b.el.style.transform =
        'translate3d(' + ((b.x - b.hx) * k).toFixed(2) + 'px,' + ((b.y - b.hy) * k).toFixed(2) + 'px,0)' +
        ' rotate(' + ax + 'deg) scale(' + (1 - s).toFixed(4) + ',' + (1 + s * .6).toFixed(4) + ') rotate(' + (-ax) + 'deg)' +
        ' rotate(' + (b.angle % 360).toFixed(2) + 'deg)';
    }

    function tick(t) {
      raf = 0;
      if (!enabled || paused) return;
      var dt = Math.min(C.maxFrame, last ? (t - last) / 1000 : 1 / 60);
      if (dt <= 0) { raf = requestAnimationFrame(tick); return; }
      last = t;
      var now = performance.now();
      var S = sc();
      // Idle balls only wake when the cursor comes close.
      balls.forEach(function (b) { if (b.mode === 'idle' && b.ready && chasing(b)) activate(b); });
      var n = Math.max(1, Math.ceil(dt / (1 / 120)));
      var h = dt / n;
      for (var i = 0; i < n; i++) {
        balls.forEach(function (b) { if (b.mode !== 'idle') step(b, h, now, S); });
        if (C.ballBounce) {
          for (var a = 0; a < balls.length; a++) {
            for (var c = a + 1; c < balls.length; c++) {
              if (balls[a].mode !== 'idle' || balls[c].mode !== 'idle') collide(balls[a], balls[c], S);
            }
          }
        }
      }
      var moving = false;
      balls.forEach(function (b) {
        if (b.mode === 'idle') return;
        var delay = b.touch ? C.returnDelayTouch : C.returnDelay;
        if (b.mode === 'free' && !b.drag && now - b.touched > delay) b.mode = 'home';
        if (b.mode === 'home' && (b.drag || chasing(b))) b.mode = 'free';
        if (b.mode === 'home' && Math.abs(b.x - b.hx) < .3 && Math.abs(b.y - b.hy) < .3 &&
            Math.abs(b.angle - Math.round(b.angle / 360) * 360) < .3 && Math.abs(b.sq) < .002) {
          settle(b);
          return;
        }
        render(b);
        moving = true;
      });
      setBusy();
      if (moving && !raf) raf = requestAnimationFrame(tick);
    }

    function wake() {
      if (!raf && enabled && !paused) { last = 0; raf = requestAnimationFrame(tick); }
    }

    function setBusy() {
      var now = balls.some(function (b) { return b.drag || (b.mode !== 'idle' && chasing(b)); });
      if (now !== busy) { busy = now; hooks.onBusy(); }
    }

    // A short soft "thud" made on the fly (off unless CONFIG.balls.sound).
    function thud(level) {
      if (!C.sound) return;
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audio = audio || new Ctx();
      if (audio.state === 'suspended') audio.resume();
      var t = audio.currentTime;
      var vol = .05 + .15 * level;
      var osc = audio.createOscillator();
      var gain = audio.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150 * rand(.9, 1.1), t);
      osc.frequency.exponentialRampToValueAtTime(55, t + .12);
      gain.gain.setValueAtTime(.0001, t);
      gain.gain.exponentialRampToValueAtTime(vol, t + .006);
      gain.gain.exponentialRampToValueAtTime(.0001, t + .16);
      osc.connect(gain).connect(audio.destination);
      osc.start(t);
      osc.stop(t + .17);
    }

    window.addEventListener('resize', function () { if (enabled) measure(); });
    balls.forEach(function (b) { home(b); });
    layoutPhone = phone.matches;

    return {
      /** A ball has popped in: it can be played with. */
      ready: function (el) {
        balls.forEach(function (b) { if (b.el === el) b.ready = true; });
        if (!enabled) { enabled = true; measure(); }
        setPlayable();
      },
      /** Leaving screen 2: everything stops where it is (the exit fades it). */
      stop: function () {
        enabled = false;
        cancelAnimationFrame(raf); raf = 0;
        balls.forEach(function (b) { b.ready = false; if (b.drag) { try { b.el.releasePointerCapture(b.drag.id); } catch (e) {} b.drag = null; } b.el.classList.remove('is-dragging'); });
        setPlayable();
        if (busy) { busy = false; hooks.onBusy(); }
      },
      /** Back to the design positions (the next visit pops in from there). */
      reset: function () {
        this.stop();
        balls.forEach(goHome);
      },
      pause: function (off) {
        paused = off;
        if (off) { cancelAnimationFrame(raf); raf = 0; } else if (balls.some(function (b) { return b.mode !== 'idle'; })) wake();
      },
      /** The cursor moved over the stage: wake up if it is near a ball. */
      poke: function () {
        if (!playable() || paused) return;
        if (raf) return;
        if (balls.some(function (b) { return b.mode !== 'idle' || (b.ready && chasing(b)); })) wake();
        else setBusy();
      },
      busy: function () { return busy; },
      dragging: function () { return balls.some(function (b) { return !!b.drag; }); },
      refresh: function () {
        if (reduced()) balls.forEach(function (b) { if (b.mode !== 'idle') goHome(b); });
        setPlayable();
      }
    };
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
