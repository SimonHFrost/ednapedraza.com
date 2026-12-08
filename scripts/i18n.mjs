/*
 * English pages for scripts/build.mjs. Each Spanish page, once built, is
 * copied to en/<same path> with its text swapped for the English in
 * scripts/en.mjs, its links pointed at the English pages, lang="en" and the
 * English canonical/hreflang tags. Both versions get the globe link
 * (.site-lang in the header) to the other language.
 *
 * Lookups are exact, on whitespace-collapsed text: a text node, an
 * attribute (alt, aria-label, placeholder, title, meta content), a JSON-LD
 * string, or a whole run of inline HTML (a paragraph with <strong>s).
 * Anything Spanish without an entry is listed as a warning by the build,
 * so new copy can't silently stay Spanish on the English site.
 */
import { EN } from './en.mjs';

const ORIGIN = 'https://ednapedraza.com';

/** Paths that have an English version (under /en). The shop pages don't. */
export function hasEnglish(pathname) {
  const p = pathname.replace(/[?#].*$/, '');
  return p === '/' || /^\/(about|proyectos|contacto|galeria|privacidad|direccion-creativa|fashion-styling|direccion-de-arte)(\/[\w-]+)?$/.test(p);
}

export const toEnglishPath = (pathname) => (pathname === '/' ? '/en/' : `/en${pathname}`);
export const toSpanishPath = (pathname) => (pathname === '/en/' || pathname === '/en' ? '/' : pathname.replace(/^\/en/, ''));

const squash = (text) => text.replace(/&amp;/g, '&').replace(/&nbsp;/g, '\u00a0').replace(/\s+/g, ' ').trim();
const escapeAmp = (text) => text.replace(/&(?![a-z]+;|#\d+;)/g, '&amp;');

/** EN with keys as plain text (entities decoded, spaces collapsed). */
const DICT = new Map(Object.entries(EN).filter(([key]) => !key.includes('<')).map(([key, value]) => [squash(key), value]));


const TRANSLATED_ATTRS = new Set(['alt', 'aria-label', 'placeholder', 'title', 'data-required-message']);
const META_CONTENT = /^(description|og:title|og:description|og:image:alt|twitter:title|twitter:description)$/;

/** Words that mark leftover Spanish (checked on text with no entry). */
const SPANISH = /[áéíóúñ¿¡]|\b(el|la|los|las|de|del|que|con|para|por|una?|y|en|su|sus|tu|tus|mi|es|al|como|más|proyectos?|ver|todos?|cerrar|siguiente|anterior|regresar|nombre|correo|mensaje|enviar)\b/i;

const unknown = new Set();
const isSpanish = (text) => /[A-Za-zÀ-ÿ]{2,}/.test(text);

/** Repeating shapes (photo alts, page titles…), each translated from its parts. */
const PATTERNS = [
  [/^(.+): foto (\d+) de (\d+)\.$/, (m) => `${m[1]}: photo ${m[2]} of ${m[3]}.`],
  [/^(.+): imagen principal\.$/, (m) => `${m[1]}: main image.`],
  [/^(.+): video principal\.$/, (m) => `${m[1]}: main video.`],
  [/^(.+): fotos del desfile\.$/, (m) => `${m[1]}: photos from the runway show.`],
  [/^(.+) \((.+)\) — Edna Pedraza$/, (m, tr) => tr(m[2]) && `${m[1]} (${tr(m[2])}) — Edna Pedraza`],
  [/^(.+): (.+), por Edna Pedraza\.$/, (m, tr) => tr(m[2]) && `${m[1]}: ${tr(m[2])}, by Edna Pedraza.`],
  [/^(.+): (.+) de Edna Pedraza, Directora Creativa y Estilista de Moda en CDMX\.$/, (m, tr) => tr(m[2]) && `${m[1]}: ${tr(m[2])} by Edna Pedraza, Creative Director and Fashion Stylist in Mexico City.`],
  [/^(\d+) de (\d+): (.+)$/, (m, tr) => tr(m[3]) && `${m[1]} of ${m[2]}: ${tr(m[3])}`],
  [/^(.+)…$/, (m) => {
    // A description cut short for a <meta> (build.mjs clip()): translate
    // the whole text, then cut the English the same way.
    const full = [...DICT.keys()].find((key) => key.startsWith(m[1]) && key.length > m[1].length);
    return full && clip(DICT.get(full));
  }]
];

function clip(text, max = 158) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,.;:]+$/, '')}…`;
}

/** English for squashed text, or undefined. */
function translatePlain(key) {
  if (DICT.has(key)) return DICT.get(key);
  for (const [re, make] of PATTERNS) {
    const m = key.match(re);
    if (m) {
      const out = make(m, translatePlain);
      if (out) return out;
    }
  }
  return undefined;
}

/** html: text and attribute values, where & is written &amp;. */
function lookup(text, where, html = true) {
  const key = squash(text);
  if (!key) return text;
  const value = translatePlain(key);
  if (value !== undefined) {
    const lead = text.match(/^\s*/)[0];
    const trail = text.match(/\s*$/)[0];
    return lead + (html ? escapeAmp(value) : value) + trail;
  }
  if (isSpanish(key) && !ENGLISH_PARTS.has(key)) unknown.add(`${where}: ${key}`);
  return text;
}

/** Elements whose content mixes text and inline tags (<strong>, <br>…) are
    looked up whole, so a sentence can be reordered in English. */
const MARKUP = new Map(Object.entries(EN).filter(([key]) => key.includes('<')).map(([key, value]) => [squash(key), value]));
/** The text pieces of those English runs, known to be English already. */
const ENGLISH_PARTS = new Set([...MARKUP.values()].flatMap((html) => html.split(/<[^>]+>/).map(squash).filter(Boolean)));
const INLINE_RUN = /<(p|h[1-6]|li|label|button|figcaption|dd|dt)\b([^>]*)>((?:(?!<\/?(?:p|div|section|ul|ol|li|h[1-6]|figure|img|picture|svg)\b)[\s\S])*?<(?:strong|em|b|i|br|span|a)\b(?:(?!<\/?(?:p|div|section|ul|ol|li|h[1-6]|figure|img|picture|svg)\b)[\s\S])*?)<\/\1>/g;

function translateRuns(html, where) {
  return html.replace(INLINE_RUN, (whole, tag, attrs, inner) => {
    const key = squash(inner);
    if (MARKUP.has(key)) return `<${tag}${attrs}>${MARKUP.get(key)}</${tag}>`;
    const text = squash(inner.replace(/<[^>]+>/g, ''));
    if (isSpanish(text) && !translatePlain(squash(inner.replace(/<[^>]+>/g, ' ')))) {
      if (/<(strong|em|b|i|br)\b/.test(inner)) runs.add(`${where}: ${key}`);
    }
    return whole;
  });
}
const runs = new Set();

function translateAttrs(tag, where) {
  const metaName = (tag.match(/\s(?:name|property)="([^"]*)"/) || [])[1];
  return tag.replace(/\s([\w:-]+)="([^"]*)"/g, (whole, name, value) => {
    const translate = TRANSLATED_ATTRS.has(name) || (name === 'content' && metaName && META_CONTENT.test(metaName));
    if (!translate || !value.trim()) return whole;
    return ` ${name}="${lookup(value, where).replace(/"/g, '&quot;')}"`;
  });
}

/** Points a site link at its English page, if it has one. */
function englishHref(tag) {
  return tag.replace(/\s(href|action)="(\/[^"]*)"/g, (whole, name, value) => {
    if (name === 'action' && value.startsWith('/api/contacto')) return ` action="/api/contacto?lang=en"`;
    if (value.startsWith('/en/') || !hasEnglish(value)) return whole;
    const hash = value.match(/[?#].*$/)?.[0] || '';
    return ` ${name}="${toEnglishPath(value.slice(0, value.length - hash.length))}${hash}"`;
  });
}

/** Schema.org values that are names of things, not words: left alone. */
const SCHEMA_KEEP = /^(@\w+|url|email|sameAs|addressCountry|inLanguage|image)$/;

function translateJsonLd(json, where) {
  return json
    .replace(/("([@\w]+)":\s*)?"((?:[^"\\]|\\.)*)"(\s*[,\n}\]])/g, (whole, keyPart, key, raw, after) => {
      if (key && SCHEMA_KEEP.test(key)) return whole;
      let value;
      try { value = JSON.parse(`"${raw}"`); } catch { return whole; }
      if (/^https?:|^\//.test(value)) return whole;
      const out = lookup(value, `${where} (schema)`, false);
      if (out === value) return whole;
      return `${keyPart || ''}${JSON.stringify(out).replace(/</g, '\\u003c')}${after}`;
    })
    .replace(/"inLanguage": "es"/g, '"inLanguage": "en"');
}

/** The English page for a built Spanish page at `pagePath` ('/', '/about'…). */
export function toEnglish(html, pagePath, file, { alternates = true } = {}) {
  const enPath = toEnglishPath(pagePath);
  html = translateRuns(html, file);
  let out = '';
  let rest;
  const tagRe = /<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>|<[^>]+>/g;
  let last = 0;
  for (const match of html.matchAll(tagRe)) {
    out += lookup(html.slice(last, match.index), file);
    let tag = match[0];
    if (tag.startsWith('<!--')) {
      // comments stay as they are
    } else if (/^<script\b[^>]*application\/ld\+json/.test(tag)) {
      tag = translateJsonLd(tag, file);
    } else if (!/^<(script|style)\b/.test(tag)) {
      tag = englishHref(translateAttrs(tag, file));
    }
    out += tag;
    last = match.index + match[0].length;
  }
  out += lookup(html.slice(last), file);
  rest = out;

  rest = rest
    .replace(/<html lang="es"/, '<html lang="en"')
    .replace(/<meta property="og:locale" content="es_MX">/, '<meta property="og:locale" content="en_US">')
    .replace(/(<link rel="canonical" href=")[^"]*"/, `$1${ORIGIN}${enPath}"`)
    .replace(/(<meta property="og:url" content=")[^"]*"/, `$1${ORIGIN}${enPath}"`)
    // The skip link and other in-page anchors are fine; the home link in the badge:
    .replace(/href="\/en\/#main"/g, 'href="#main"');
  return withLanguageLinks(rest, pagePath, 'en', { alternates });
}

const GLOBE = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm6.93 6h-2.95a15.6 15.6 0 0 0-1.38-3.56A8.03 8.03 0 0 1 18.93 8ZM12 4.04c.83 1.2 1.48 2.53 1.91 3.96h-3.82c.43-1.43 1.08-2.76 1.91-3.96ZM4.26 14a8.2 8.2 0 0 1 0-4h3.38a16.5 16.5 0 0 0 0 4H4.26Zm.81 2h2.95c.32 1.25.78 2.45 1.38 3.56A8 8 0 0 1 5.07 16Zm2.95-8H5.07a8 8 0 0 1 4.33-3.56A15.6 15.6 0 0 0 8.02 8ZM12 19.96A14.1 14.1 0 0 1 10.09 16h3.82A14.1 14.1 0 0 1 12 19.96ZM14.34 14H9.66a14.7 14.7 0 0 1 0-4h4.68a14.7 14.7 0 0 1 0 4Zm.25 5.56c.6-1.11 1.06-2.31 1.38-3.56h2.95a8.03 8.03 0 0 1-4.33 3.56ZM16.36 14a16.5 16.5 0 0 0 0-4h3.38a8.2 8.2 0 0 1 0 4h-3.38Z" fill="currentColor"/></svg>';

/** The globe link to the other language, for the header. */
export function languageLink(pagePath, lang) {
  if (lang === 'en') {
    return `<a class="btn site-lang" href="${pagePath}" hreflang="es" lang="es" aria-label="Ver en español">${GLOBE}<span class="site-lang__code" aria-hidden="true">ES</span></a>`;
  }
  return `<a class="btn site-lang" href="${toEnglishPath(pagePath)}" hreflang="en" lang="en" aria-label="View in English">${GLOBE}<span class="site-lang__code" aria-hidden="true">EN</span></a>`;
}

/** Puts the globe link after the badge and the hreflang tags in <head>,
    replacing any from an earlier build. */
export function withLanguageLinks(html, pagePath, lang, { alternates = true } = {}) {
  const link = languageLink(pagePath, lang);
  html = html.replace(/[ \t]*<a class="(?:btn )?site-lang"[^]*?<\/a>\n/g, '');
  html = html.replace(/(\n([ \t]*)<a class="site-badge"[^]*?<\/a>\n)/, (_, block, pad) => `${block}${pad}${link}\n`);
  if (!html.includes('class="btn site-lang"')) throw new Error(`${pagePath}: no .site-badge to put the language link after`);
  html = html.replace(/[ \t]*<link rel="alternate" hreflang="[^"]*" href="[^"]*">\n/g, '');
  if (!alternates) return html;
  const pad = (html.match(/\n([ \t]*)<meta name="viewport"/) || [, '  '])[1];
  const tags = [
    `<link rel="alternate" hreflang="es" href="${ORIGIN}${pagePath}">`,
    `<link rel="alternate" hreflang="en" href="${ORIGIN}${toEnglishPath(pagePath)}">`,
    `<link rel="alternate" hreflang="x-default" href="${ORIGIN}${pagePath}">`
  ].map((line) => pad + line).join('\n');
  return html.replace(/\n[ \t]*<\/head>/, (end) => `\n${tags}${end}`);
}

/** Spanish text with no English entry, collected while building. */
export function untranslated() {
  return [...[...runs].map((run) => `${run} [whole element, with its tags]`), ...unknown].sort();
}
