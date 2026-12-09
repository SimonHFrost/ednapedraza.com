/*
 * Shared behaviour for the Edna Pedraza site. The pages are static HTML
 * written by scripts/build.mjs from js/data.js; this file only adds
 * behaviour. Each page declares itself with
 * <body data-page="home|project|about|404">.
 */
(function () {
  'use strict';

  /** English pages (en/, written by scripts/build.mjs) say so on <html>. */
  var ENGLISH = document.documentElement.lang === 'en';
  function t(es, en) { return ENGLISH ? en : es; }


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
    if (field.type === 'email' && !EMAIL_PATTERN.test(value)) return t('Escribe un correo válido, por ejemplo nombre@ejemplo.com.', 'Enter a valid email, for example name@example.com.');
    var min = Number(field.getAttribute('data-minlength') || 0);
    if (min && value.length < min) return t('Escribe al menos ' + min + ' caracteres.', 'Write at least ' + min + ' characters.');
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
        language: ENGLISH ? 'en' : 'es',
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
        return { ok: response.ok && data.ok === true, message: data.message, status: response.status };
      });
    }, function () {
      return { ok: false, status: 0 };
    });
  }

  /* ---------------------------------------------------- sent / not sent */

  var EMAIL = 'edna.sapi@gmail.com';
  var INSTAGRAM = 'https://www.instagram.com/ednamiau/';
  var reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  /** Figma "iconFlower" (sent) and the sad flower (not sent). */
  var RESULT_ICONS = {
    sent: ['0 0 17.7695 16.8047', 'M8.88477 0C10.8213 0 12.4327 1.39072 12.7764 3.22754C13.1059 3.13865 13.4529 3.09082 13.8105 3.09082C15.9973 3.0909 17.7695 4.86397 17.7695 7.05078C17.7693 8.67625 16.7897 10.0728 15.3887 10.6826C15.7948 11.3043 16.0312 12.0467 16.0312 12.8447C16.0312 15.0315 14.259 16.8046 12.0723 16.8047C10.8221 16.8047 9.70712 16.2252 8.98145 15.3203C8.25586 16.225 7.1415 16.8045 5.8916 16.8047C3.70476 16.8047 1.93164 15.0316 1.93164 12.8447C1.93168 12.0734 2.15271 11.3538 2.53418 10.7451C1.05207 10.1728 0.000201287 8.73474 0 7.05078C0 4.86392 1.77312 3.09082 3.95996 3.09082C4.31741 3.09085 4.66378 3.13871 4.99316 3.22754C5.33677 1.39078 6.94835 0.000115777 8.88477 0ZM8.88184 5.98926C7.49516 5.98926 6.37126 7.11335 6.37109 8.5C6.37109 9.88679 7.49506 11.0117 8.88184 11.0117C10.2686 11.0116 11.3926 9.88674 11.3926 8.5C11.3924 7.11339 10.2684 5.98933 8.88184 5.98926Z'],
    error: ['0 0 15.459 16', 'M7.72949 0C11.9915 0 15.459 3.46725 15.459 7.72949C15.459 8.78565 15.2487 9.80987 14.833 10.7764C15.0209 11.1703 15.1191 11.6066 15.1191 12.0459C15.119 13.6714 13.7964 14.9941 12.1709 14.9941C12.0487 14.9941 11.9268 14.9859 11.8057 14.9707C11.7676 15.5448 11.3147 16 10.7637 16C10.5344 15.9999 10.3176 15.9215 10.1406 15.7812C9.80217 16.0503 9.29231 16.0655 8.93848 15.8145C8.58444 16.0655 8.07498 16.0501 7.73633 15.7812C7.4001 16.0481 6.89403 16.0659 6.54004 15.8193C6.18587 16.0654 5.68125 16.048 5.34473 15.7812C5.16761 15.9217 4.95045 16 4.7207 16C4.16263 16 3.70506 15.5323 3.67773 14.9473C3.50757 14.9776 3.334 14.9932 3.15918 14.9932C1.53372 14.9929 0.211914 13.6704 0.211914 12.0449C0.211985 11.5522 0.333853 11.0695 0.567383 10.6396C0.190621 9.71434 3.52171e-06 8.73614 0 7.72949C0 3.46748 3.46728 3.77736e-05 7.72949 0ZM8.05176 10.415C7.41687 10.2119 6.88935 10.4359 6.48535 11.0811C6.29752 11.3814 6.19982 11.7184 6.21094 12.0293C6.22348 12.379 6.37605 12.6706 6.62891 12.8291C6.9123 13.0062 7.28057 12.9947 7.62793 12.8076C7.83764 12.9487 8.06301 13.0225 8.27637 13.0225C8.42259 13.0224 8.56328 12.988 8.68848 12.917C8.90202 12.7965 9.05589 12.5803 9.12207 12.3076C9.21193 11.9364 9.12961 11.5073 8.90137 11.1602C8.704 10.8608 8.45532 10.6316 8.14258 10.4609L8.11523 10.4355L8.05176 10.415ZM4.64551 5.54199C3.16073 5.54199 1.95215 6.75057 1.95215 8.23535C1.95236 9.71995 3.16086 10.9277 4.64551 10.9277C6.12994 10.9275 7.33768 9.71979 7.33789 8.23535C7.33789 6.75073 6.13007 5.54225 4.64551 5.54199ZM10.7256 5.54199C9.24092 5.54213 8.0332 6.75066 8.0332 8.23535C8.03342 9.71986 9.24106 10.9276 10.7256 10.9277C12.2102 10.9277 13.4187 9.71995 13.4189 8.23535C13.4189 6.75057 12.2104 5.54199 10.7256 5.54199Z']
  };

  function resultIcon(kind) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    svg.setAttribute('class', 'form-result__icon');
    svg.setAttribute('viewBox', RESULT_ICONS[kind][0]);
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    path.setAttribute('d', RESULT_ICONS[kind][1]);
    svg.appendChild(path);
    return svg;
  }

  /** Appends text to el, turning the email address and @ednamiau into
      links (Instagram in a new tab). */
  function appendLinked(el, text) {
    text.split(/(edna\.sapi@gmail\.com|@ednamiau)/).forEach(function (part) {
      if (!part) return;
      if (part === EMAIL || part === '@ednamiau') {
        var link = document.createElement('a');
        link.textContent = part;
        if (part === EMAIL) {
          link.href = 'mailto:' + EMAIL;
        } else {
          link.href = INSTAGRAM;
          link.target = '_blank';
          link.rel = 'noopener';
        }
        el.appendChild(link);
      } else {
        el.appendChild(document.createTextNode(part));
      }
    });
  }

  /**
   * Swaps the contact form for the "sent" or "not sent" panel (Figma
   * "Form-success" 150:2521 / "Form-error" 150:2533). The form keeps what
   * was typed, so "Try again" just brings it back. Returns the panel.
   */
  function showFormResult(form, kind, copy, onRetry) {
    var hadFocus = form.contains(document.activeElement);
    var old = form.parentNode.querySelector('.form-result');
    if (old) old.remove();

    var panel = document.createElement('div');
    panel.className = 'form-result form-result--' + kind;
    panel.setAttribute('role', 'status');
    panel.tabIndex = -1;
    var text = document.createElement('div');
    text.className = 'form-result__text';
    var title = document.createElement('p');
    title.className = 'form-result__title';
    title.textContent = kind === 'sent'
      ? t('¡Mensaje enviado!', 'Message sent!')
      : t('No se pudo enviar tu mensaje', 'Your message couldn’t be sent');
    var body = document.createElement('p');
    body.className = 'form-result__copy';
    appendLinked(body, copy);
    text.appendChild(title);
    text.appendChild(body);
    if (onRetry) {
      var retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'form-result__retry';
      retry.textContent = t('Intentar de nuevo', 'Try again');
      retry.addEventListener('click', function () {
        panel.remove();
        form.hidden = false;
        onRetry();
      });
      text.appendChild(retry);
    }
    panel.appendChild(resultIcon(kind));
    panel.appendChild(text);
    panel.appendChild(resultIcon(kind));

    form.hidden = true;
    form.parentNode.insertBefore(panel, form.nextSibling);
    if (!reduceMotionQuery.matches) {
      panel.classList.add('is-entering');
      panel.addEventListener('animationend', function () { panel.classList.remove('is-entering'); }, { once: true });
    }
    // The submit button just disappeared: keep keyboard focus nearby.
    if (hadFocus) panel.focus({ preventScroll: true });
    return panel;
  }

  /** Confetti from the "sent" panel (js/confetti.js, loaded only now). */
  var confettiScript = null;

  function celebrate(panel) {
    if (reduceMotionQuery.matches) return;
    if (!confettiScript) {
      confettiScript = new Promise(function (resolve, reject) {
        var script = document.createElement('script');
        script.src = '/js/confetti.js';
        script.onload = resolve;
        script.onerror = function () { confettiScript = null; reject(); };
        document.head.appendChild(script);
      });
    }
    confettiScript.then(function () {
      var box = panel.getBoundingClientRect();
      window.launchConfetti({ origin: { x: box.left + box.width / 2, y: box.top + box.height * 0.35 } });
    }, function () {});
  }

  function sentCopy(name) {
    return t('Gracias, ' + name + '. Ya lo recibí y te respondo muy pronto. Mientras tanto, mira mi trabajo en @ednamiau.',
      'Thank you, ' + name + '. I got it and I’ll reply very soon. Meanwhile, take a look at my work on @ednamiau.');
  }

  /** Copy for a failed send: the Worker's own words when it's something the
      visitor can act on (4xx), Figma's "something failed on my end" when
      the server or the network failed. */
  function errorCopy(result) {
    if (result.status >= 400 && result.status < 500 && result.message) return result.message;
    return t('Algo falló de mi lado. Inténtalo de nuevo en un momento o escríbeme directo a ' + EMAIL + '.',
      'Something went wrong on my end. Try again in a moment or email me directly at ' + EMAIL + '.');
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
      if (sending) showStatus(status, t('Marca la casilla para confirmar que no eres un robot.', 'Tick the box to confirm you’re not a robot.'));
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
      showStatus(status, t('Enviando…', 'Sending…'));
      spamCheck.token().then(function (token) {
        return sendContactForm(form, token);
      }).then(function (result) {
        sending = false;
        submit.removeAttribute('aria-disabled');
        spamCheck.reset();
        showStatus(status, '');
        if (!result.ok) {
          showFormResult(form, 'error', errorCopy(result), function () { submit.focus(); });
          return;
        }
        form.reset();
        fields.forEach(function (field) { field.removeAttribute('aria-invalid'); });
        celebrate(showFormResult(form, 'sent', sentCopy(name)));
      });
    });

    // Warm up the panels' typeface while the visitor types.
    form.addEventListener('focusin', function () {
      if (document.fonts && document.fonts.load) document.fonts.load('22px "Source Serif 4"').catch(function () {});
    }, { once: true });

    // TEMPORARY preview, to remove once approved: ?confetti=1 (or
    // ?form=sent) shows the "sent" panel with confetti, ?form=error the
    // "not sent" one, without sending anything.
    var preview = new URLSearchParams(window.location.search);
    var demo = preview.get('confetti') === '1' ? 'sent' : preview.get('form');
    if (demo === 'sent' || demo === 'error') {
      form.scrollIntoView({ block: 'center' });
      window.setTimeout(function () {
        if (demo === 'sent') celebrate(showFormResult(form, 'sent', sentCopy('Edna')));
        else showFormResult(form, 'error', errorCopy({ status: 502 }), function () { submit.focus(); });
      }, 400);
    }
  }

  /* ------------------------------------------------------------ copy email */

  /** CTA email: hovering shows "Copy email"; a click copies the address
      and the label says "Copied" (designer's comment 2026-12-09). Without
      clipboard access the link stays a plain mailto. */
  function initCopyEmail() {
    if (!navigator.clipboard || !window.isSecureContext) return;
    document.querySelectorAll('.cta__links a[href^="mailto:"]').forEach(function (link) {
      var address = link.getAttribute('href').slice(7).split('?')[0];
      var label = document.createElement('span');
      var live = document.createElement('span');
      var timer = 0;
      label.className = 'copy-email__label';
      label.setAttribute('aria-hidden', 'true');
      label.textContent = t('Copiar correo', 'Copy email');
      live.className = 'visually-hidden';
      live.setAttribute('role', 'status');
      link.classList.add('copy-email');
      link.setAttribute('aria-label', address + ', ' + t('copiar correo', 'copy email'));
      link.appendChild(label);
      link.parentNode.appendChild(live);

      function ready() {
        if (!link.classList.contains('is-copied')) label.textContent = t('Copiar correo', 'Copy email');
      }
      link.addEventListener('mouseenter', ready);
      link.addEventListener('focus', ready);
      link.addEventListener('click', function (event) {
        event.preventDefault();
        navigator.clipboard.writeText(address).then(function () {
          label.textContent = t('Copiado', 'Copied');
          live.textContent = t('Correo copiado', 'Email copied');
          link.classList.add('is-copied');
          window.clearTimeout(timer);
          timer = window.setTimeout(function () {
            link.classList.remove('is-copied');
            live.textContent = '';
          }, 1800);
        }, function () {
          window.location.href = link.href;
        });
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
      if (sending) showStatus(status, t('Marca la casilla para confirmar que no eres un robot.', 'Tick the box to confirm you’re not a robot.'));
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
      showStatus(status, t('Enviando…', 'Sending…'));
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
      video._inView = play;
      if (!play || reduceMotion.matches) { video.pause(); return; }
      // A video still waiting for its load animation (js/reveal.js) starts
      // once the animation has ended.
      var pending = !document.documentElement.classList.contains('reveal-off') &&
        video.closest('[data-reveal]:not(.is-revealed)');
      if (pending) {
        if (!video._waitingForReveal) {
          video._waitingForReveal = true;
          pending.addEventListener('revealend', function () {
            video._waitingForReveal = false;
            set(video, video._inView);
          }, { once: true });
        }
        return;
      }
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
    home: redirectOldServiceLink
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
      '<p class="cookie-notice__text">' + t('Este sitio solo usa cookies técnicas necesarias para funcionar y protegerse del spam.', 'This site only uses technical cookies it needs to work and to guard against spam.') + ' <a href="' + t('/privacidad', '/en/privacidad') + '">' + t('Aviso de Privacidad', 'Privacy Notice') + '</a></p>' +
      '<button class="cookie-notice__close" type="button" aria-label="' + t('Cerrar', 'Close') + '"><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path transform="translate(4.167 4.167)" d="M1.167 11.667 0 10.5l4.667-4.667L0 1.167 1.167 0l4.666 4.667L10.5 0l1.167 1.167L7 5.833l4.667 4.667-1.167 1.167L5.833 7Z" fill="currentColor"/></svg></button>' +
      '<button class="btn btn--big btn--pink cookie-notice__accept" type="button">' + t('Aceptar', 'Accept') + '</button>';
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
    initCopyEmail();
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
