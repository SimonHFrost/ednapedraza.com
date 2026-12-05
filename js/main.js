/*
 * Shared behaviour for the Edna Pedraza site. The pages are static HTML
 * written by scripts/build.mjs from js/data.js; this file only adds
 * behaviour. Each page declares itself with
 * <body data-page="home|project|about|404">.
 */
(function () {
  'use strict';

  var REDIRECT_SECONDS = 8; // measured on the live 404 page (08 → 01, then home)

  /* ------------------------------------------------------------ old links */

  /** The menu filters used to be home-page URLs (?servicio=<key>); each
      service now has its own page at /<key>. */
  var SERVICE_KEYS = ['direccion-creativa', 'fashion-styling', 'direccion-de-arte'];

  function redirectOldServiceLink() {
    var key = new URLSearchParams(window.location.search).get('servicio');
    if (SERVICE_KEYS.indexOf(key) !== -1) window.location.replace('/' + key);
  }

  /* --------------------------------------------------------------- scroll */

  /** Smooth-scrolls to the home contact section: on clicks of a Contact link
      while already on the home page (which would otherwise reload or jump),
      and on arrival from another page via /#contacto, which
      browsers jump to instantly. */
  function initContactScroll() {
    var target = document.getElementById('contacto');
    if (!target) return;

    function scrollToContact() {
      var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      // Focus follows, as it would for a fragment link: the next Tab goes
      // into the contact section, not back to the menu.
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }

    if (window.location.hash === '#contacto') {
      if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
      window.scrollTo(0, 0);
      window.setTimeout(scrollToContact, 300);
    }

    document.addEventListener('click', function (event) {
      var link = event.target.closest && event.target.closest('a[href$="#contacto"]');
      if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
      event.preventDefault();
      if (window.location.hash !== '#contacto') history.pushState(null, '', '#contacto');
      scrollToContact();
    });
  }

  /* --------------------------------------------------------------- contact */

  var EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function validateField(field) {
    var value = field.value.trim();
    if (!value) return field.getAttribute('data-required-message');
    if (field.type === 'email' && !EMAIL_PATTERN.test(value)) return 'Escribe un correo válido, por ejemplo nombre@ejemplo.com.';
    var min = Number(field.getAttribute('data-minlength') || 0);
    if (min && value.length < min) return 'Escribe al menos ' + min + ' caracteres.';
    return '';
  }

  function showFieldError(field, message) {
    var error = document.getElementById(field.getAttribute('aria-describedby'));
    field.setAttribute('aria-invalid', message ? 'true' : 'false');
    if (error) error.textContent = message;
  }

  function showStatus(status, message, isError) {
    status.textContent = message;
    status.classList.toggle('contact-form__status--error', Boolean(isError));
  }

  function contactEndpoint(form) {
    return form.getAttribute('action') || '/api/contacto';
  }

  var TURNSTILE_SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  var TOKEN_WAIT_MS = 45000; // long enough to tick the box if Turnstile asks

  /**
   * The spam check, Cloudflare Turnstile. Starts the first time someone
   * uses the form, and only if the Worker has keys for it (GET on the form's
   * endpoint). In Managed mode most people never see it; a visitor it's unsure
   * about gets a checkbox in `box`. token() resolves to a token, or to ''
   * when the check is off or fails (the Worker then decides). Tokens work
   * once, so reset() after every send.
   */
  function createSpamCheck(form, box, onInteractive, action) {
    var state = 'idle'; // idle → loading → on | off
    var widget = null;
    var token = '';
    var failed = false; // Turnstile reported an error; it keeps retrying
    var waiting = [];

    function settle(value) {
      token = value;
      waiting.splice(0).forEach(function (done) { done(value); });
    }

    function turnOff() {
      state = 'off';
      settle('');
    }

    function render(siteKey) {
      widget = window.turnstile.render(box, {
        sitekey: siteKey,
        action: action || 'contacto',
        appearance: 'interaction-only',
        language: 'es',
        'response-field': false,
        callback: function (value) {
          failed = false;
          settle(value);
        },
        'expired-callback': function () { token = ''; },
        'error-callback': function () {
          failed = true;
          settle('');
        },
        'before-interactive-callback': onInteractive
      });
    }

    function start() {
      if (state !== 'idle') return;
      state = 'loading';
      fetch(contactEndpoint(form), { headers: { Accept: 'application/json' } })
        .then(function (response) { return response.json(); })
        .then(function (config) {
          if (!config.turnstileSiteKey) return turnOff();
          var script = document.createElement('script');
          script.src = TURNSTILE_SCRIPT;
          script.async = true;
          script.onload = function () {
            try {
              render(config.turnstileSiteKey);
              state = 'on';
            } catch (e) {
              turnOff();
            }
          };
          script.onerror = turnOff;
          document.head.appendChild(script);
        })
        .catch(turnOff);
    }

    return {
      start: start,
      token: function () {
        start();
        if (state === 'off' || token || failed) return Promise.resolve(token);
        return new Promise(function (resolve) {
          waiting.push(resolve);
          window.setTimeout(function () { resolve(''); }, TOKEN_WAIT_MS);
        });
      },
      reset: function () {
        token = '';
        failed = false;
        if (state === 'on') window.turnstile.reset(widget);
      }
    };
  }

  /** Posts the form to the Worker (worker/index.js), which emails it to Edna.
      Resolves to { ok, message }; message is the Worker's, if it sent one. */
  function sendContactForm(form, token) {
    var body = new URLSearchParams(new FormData(form));
    if (token) body.set('cf-turnstile-response', token);
    return fetch(contactEndpoint(form), {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: body
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (data) {
        return { ok: response.ok && data.ok === true, message: data.message };
      });
    }, function () {
      return { ok: false };
    });
  }

  /** Validates locally, then sends; keeps what was typed if sending fails. */
  function initContactForm() {
    var form = document.querySelector('[data-contact-form]');
    if (!form) return;
    var fields = Array.prototype.slice.call(form.querySelectorAll('.field__control'));
    var status = form.querySelector('[data-form-status]');
    var submit = form.querySelector('[type="submit"]');
    var sending = false;
    var spamCheck = createSpamCheck(form, form.querySelector('[data-spam-check]'), function () {
      if (sending) showStatus(status, 'Marca la casilla para confirmar que no eres un robot.');
    });
    form.noValidate = true; // show our messages, not the browser's
    form.addEventListener('focusin', spamCheck.start);

    fields.forEach(function (field) {
      field.addEventListener('blur', function () {
        if (field.value) showFieldError(field, validateField(field));
      });
      field.addEventListener('input', function () {
        if (field.getAttribute('aria-invalid') === 'true') showFieldError(field, validateField(field));
      });
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (sending) return;
      var firstInvalid = null;
      fields.forEach(function (field) {
        var message = validateField(field);
        showFieldError(field, message);
        if (message && !firstInvalid) firstInvalid = field;
      });
      if (firstInvalid) {
        showStatus(status, '');
        firstInvalid.focus();
        return;
      }
      var name = form.elements.nombre.value.trim().split(/\s+/)[0];
      // aria-disabled rather than disabled, so the button keeps keyboard focus.
      sending = true;
      submit.setAttribute('aria-disabled', 'true');
      showStatus(status, 'Enviando…');
      spamCheck.token().then(function (token) {
        return sendContactForm(form, token);
      }).then(function (result) {
        sending = false;
        submit.removeAttribute('aria-disabled');
        spamCheck.reset();
        if (!result.ok) {
          showStatus(status, result.message || 'No se pudo enviar el mensaje. Escríbeme directamente a edna.sapi@gmail.com.', true);
          return;
        }
        form.reset();
        fields.forEach(function (field) { field.removeAttribute('aria-invalid'); });
        showStatus(status, '¡Gracias, ' + name + '! Tu mensaje se envió. Te respondo pronto.');
      });
    });
  }

  /**
   * The shop sign-up on proximamente.html: one email field. Posts to
   * /api/avisame (worker/index.js), which emails the address to Edna.
   * Same checks and spam check as the contact form.
   */
  function initNotifyForm() {
    var form = document.querySelector('[data-notify-form]');
    if (!form) return;
    var field = form.querySelector('.notify__control');
    var status = form.querySelector('[data-form-status]');
    var submit = form.querySelector('[type="submit"]');
    var sending = false;
    var spamCheck = createSpamCheck(form, form.querySelector('[data-spam-check]'), function () {
      if (sending) showStatus(status, 'Marca la casilla para confirmar que no eres un robot.');
    }, 'avisame');
    form.noValidate = true;
    form.addEventListener('focusin', spamCheck.start);
    field.addEventListener('input', function () {
      if (field.getAttribute('aria-invalid') === 'true') showFieldError(field, validateField(field));
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (sending) return;
      var message = validateField(field);
      showFieldError(field, message);
      if (message) {
        showStatus(status, '');
        field.focus();
        return;
      }
      sending = true;
      submit.setAttribute('aria-disabled', 'true');
      showStatus(status, 'Enviando…');
      spamCheck.token().then(function (token) {
        return sendContactForm(form, token);
      }).then(function (result) {
        sending = false;
        submit.removeAttribute('aria-disabled');
        spamCheck.reset();
        if (!result.ok) {
          showStatus(status, result.message || 'No se pudo guardar tu correo. Vuelve a intentarlo o sígueme en @ednamiau.', true);
          return;
        }
        form.reset();
        field.removeAttribute('aria-invalid');
        form.classList.add('notify--done');
        showStatus(status, result.message || '¡Listo! Te aviso por correo en cuanto abra la tienda.');
      });
    });
  }

  /* ------------------------------------------------------------------- 404 */

  function pad(n) {
    return n < 10 ? '0' + n : String(n);
  }

  /** Writes the count one digit per fixed-width cell (see .not-found__digit). */
  function showCount(node, n) {
    node.textContent = '';
    pad(n).split('').forEach(function (digit) {
      var cell = document.createElement('span');
      cell.className = 'not-found__digit';
      cell.textContent = digit;
      node.appendChild(cell);
    });
  }

  /** Counts 08 → 01 and then goes home (pauses while the tab is hidden).
      Any key, tap, click or focus stops it and takes the count away, so
      nobody is moved on while reading or using the page. */
  function startRedirectCountdown(node) {
    if (!node) return;
    var remaining = REDIRECT_SECONDS;
    showCount(node, remaining);
    function stop() {
      window.clearInterval(timer);
      var countdown = node.closest('.not-found__countdown');
      if (countdown) countdown.hidden = true;
    }
    ['keydown', 'pointerdown', 'focusin'].forEach(function (type) {
      document.addEventListener(type, stop, { once: true });
    });
    var timer = window.setInterval(function () {
      if (document.hidden) return;
      remaining -= 1;
      if (remaining <= 0) {
        window.clearInterval(timer);
        window.location.href = '/';
        return;
      }
      showCount(node, remaining);
    }, 1000);
  }

  /* --------------------------------------------------------------- header */

  /** Mobile Nav (below 768px): the Menu button opens the blush panel
      (State=Open) and turns into "Cerrar". Escape, a click outside, a
      link, or focus leaving the header closes it; focus goes to the first
      link on opening and back to the button on Escape. */
  function initMobileNav() {
    var head = document.querySelector('.site-head');
    var toggle = head && head.querySelector('.site-head__toggle');
    var nav = head && head.querySelector('.site-nav');
    if (!toggle || !nav) return;
    var mobile = window.matchMedia('(max-width: 767.98px)');

    function isOpen() { return toggle.getAttribute('aria-expanded') === 'true'; }
    function setOpen(open, returnFocus) {
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      head.classList.toggle('is-open', open);
      if (open) {
        var first = nav.querySelector('li:not([hidden]) a');
        if (first) window.setTimeout(function () { first.focus({ preventScroll: true }); }, 50);
      } else if (returnFocus) {
        toggle.focus();
      }
    }

    toggle.addEventListener('click', function () { setOpen(!isOpen(), false); });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && isOpen()) setOpen(false, true);
    });
    document.addEventListener('click', function (event) {
      if (isOpen() && !head.contains(event.target)) setOpen(false, false);
    });
    nav.addEventListener('click', function (event) {
      if (event.target.closest('a')) setOpen(false, false);
    });
    head.addEventListener('focusout', function (event) {
      if (isOpen() && event.relatedTarget && !head.contains(event.relatedTarget)) setOpen(false, false);
    });
    var onChange = function () { if (!mobile.matches && isOpen()) setOpen(false, false); };
    if (mobile.addEventListener) mobile.addEventListener('change', onChange);
    else if (mobile.addListener) mobile.addListener(onChange);
  }

  /* ------------------------------------------------------------- motion */

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /** Figma "infinite scroll text": repeat the group until two copies of the
      track overfill the bar, then slide by one group's width (CSS). */
  function initMarquee(bar) {
    var track = bar.querySelector('.marquee__track');
    var group = track && track.querySelector('.marquee__group');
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

  /** Looping videos (project cards, the CTA picture) play only while in
      view, and not at all with reduced motion (the poster stays). */
  function playVideosInView() {
    var videos = document.querySelectorAll('.project-card__media video, video[data-autoplay]');
    if (!videos.length) return;
    function set(video, play) {
      if (!play || reduceMotion.matches) { video.pause(); return; }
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

  /* ------------------------------------------------------------------ boot */

  var PAGE_SETUP = {
    home: redirectOldServiceLink,
    '404': function () { startRedirectCountdown(document.querySelector('[data-countdown]')); }
  };

  /* Figma "Poups/Basic V4": the cookie notice, bottom left, until it is
     accepted or closed (remembered in this browser). */
  function initCookieNotice() {
    var KEY = 'ep-cookies';
    try { if (localStorage.getItem(KEY)) return; } catch (e) { /* storage blocked: show it */ }
    var box = document.createElement('div');
    box.className = 'cookie-notice';
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', 'Cookies');
    box.innerHTML =
      '<img class="cookie-notice__icon" src="/assets/img/site/cookie.svg" alt="" width="36" height="35">' +
      '<p class="cookie-notice__text" lang="en">We use third-party cookies to provide you the best user experience and for performance analytics.</p>' +
      '<button class="cookie-notice__close" type="button" aria-label="Cerrar"><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path transform="translate(4.167 4.167)" d="M1.167 11.667 0 10.5l4.667-4.667L0 1.167 1.167 0l4.666 4.667L10.5 0l1.167 1.167L7 5.833l4.667 4.667-1.167 1.167L5.833 7Z" fill="currentColor"/></svg></button>' +
      '<button class="btn btn--big btn--pink cookie-notice__accept" type="button">Aceptar</button>';
    function close(value) {
      try { localStorage.setItem(KEY, value); } catch (e) { /* ignore */ }
      box.remove();
    }
    box.querySelector('.cookie-notice__accept').addEventListener('click', function () { close('ok'); });
    box.querySelector('.cookie-notice__close').addEventListener('click', function () { close('closed'); });
    document.body.appendChild(box);
  }

  function boot() {
    initCookieNotice();
    initContactScroll();
    initContactForm();
    initNotifyForm();
    initMobileNav();
    Array.prototype.forEach.call(document.querySelectorAll('[data-marquee]'), initMarquee);
    playVideosInView();
    var setup = PAGE_SETUP[document.body.getAttribute('data-page')];
    if (setup) setup();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
