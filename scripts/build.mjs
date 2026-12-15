#!/usr/bin/env node
/*
 * Writes the site's generated HTML from js/data.js, so every project is real
 * HTML that search engines and AI crawlers (most of which don't run
 * JavaScript) can read. No dependencies. Run it after editing js/data.js,
 * index.html, about.html or templates/project.html, and commit the result:
 *
 *   node scripts/build.mjs
 *
 * In place, between <!-- build:NAME --> and <!-- /build:NAME --> markers:
 *   index.html   <head> SEO block, project cards and their count
 *   about.html   <head> SEO block
 *   proyectos.html  <head> SEO block, service rows (SERVICES below), project cards
 * Whole files:
 *   direccion-creativa.html, fashion-styling.html, direccion-de-arte.html
 *                          proyectos.html with that service's row opened,
 *                          only its projects listed and its own <head>
 *   proyectos/<slug>.html  one page per project, from templates/project.html
 *   sitemap.xml
 *   en/…         the English copy of every page above (and contacto, galeria, privacidad,
 *                404), from scripts/en.mjs via scripts/i18n.mjs; all pages
 *                get the language switch to the other language
 *
 * Share images are assets/img/og/<slug>.jpg (1200×630); a project without one
 * falls back to its hero. To make one:
 *   convert assets/img/<slug>-hero.jpg -resize '1200x630^' -gravity center \
 *     -extent 1200x630 -strip -interlace JPEG -quality 82 assets/img/og/<slug>.jpg
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { toEnglish, toEnglishPath, withLanguageLinks, untranslated } from './i18n.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ORIGIN = 'https://ednapedraza.com';
const NAME = 'Edna Pedraza';
const ROLE = 'Directora Creativa y Estilista de Moda';
const EMAIL = 'edna.sapi@gmail.com';
const INSTAGRAM = 'https://www.instagram.com/ednamiau/';

/* ------------------------------------------------------------------ copy */

const HOME = {
  path: '/',
  title: `${NAME} — ${ROLE} en CDMX`,
  description: `${NAME}, ${ROLE} en CDMX. Campañas y editoriales para MEOW Magazine, Harper’s Bazaar México, Steve Madden y Crocs.`
};

const ABOUT = {
  path: '/about',
  title: `Sobre ${NAME} — ${ROLE} en CDMX`,
  description: `${NAME} es Directora Creativa, Estilista de Moda y Directora de Arte en CDMX, Editora Creativa de MEOW Magazine y fundadora del estudio Estrella Cascabel.`
};

/** Services, each a row of the /proyectos accordion (Figma "Services",
    State=Active panels from the Services-*-opened frames) and a page at
    /<slug>: /proyectos with that row opened and only the projects whose
    discipline matches. "Dirección Creativa y Moda" counts as creative
    direction only; Moda is not styling work.

    name: SEO title and schema name. heading: the row's label in Figma.
    intro: four paragraphs of HTML (<strong> for names), shown two per
    column (one column on phones), as in Figma.
    thumbs: the panel's project thumbnails in Figma's order, [slug, image]
    (207 × 248.4 crops of the Figma fills, at 2x). */
const SERVICES = [
  {
    slug: 'direccion-creativa',
    name: 'Dirección Creativa',
    match: /Dirección Creativa/i,
    description: `Dirección creativa de ${NAME} en CDMX: campañas y editoriales para MEOW Magazine, Steve Madden, Crocs y Fábrica Social.`,
    heading: 'Dirección Creativa',
    thumbs: [
      ['frutifantastimeow', '/assets/img/proyectos/frutifantastimeow-9e6762.webp'],
      ['meowndalista', '/assets/img/proyectos/meowndalista-0a3248.webp'],
      ['fabrica-social', '/assets/img/proyectos/fabrica-social-32592a.webp'],
      ['crocs-meow', '/assets/img/proyectos/crocs-meow-a01089.webp'],
      ['tqm-meow', '/assets/img/proyectos/tqm-meow-d89606.webp']
    ],
    intro: [
      'Como <strong>Directora Creativa</strong>, Edna construye cada proyecto desde la idea: el concepto, la historia y el universo visual que una marca o una revista quiere contar.',
      'Su punto de partida son los colores, los textiles y el arte hecho en México. Desde ahí convierte cualquier referencia, del rock &amp; roll a la fiebre del mundial, en campañas y editoriales con una voz propia.',
      'Ha dirigido historias para <strong>MEOW Magazine</strong> en colaboración con <strong>Steve Madden</strong> y <strong>Crocs México</strong>, y desde 2024 colabora con <strong>Fábrica Social</strong> en la realización de sus campañas.',
      'Cuida cada etapa, de la primera idea al último encuadre, para que la imagen final cuente una sola historia.'
    ]
  },
  {
    slug: 'fashion-styling',
    name: 'Fashion Styling',
    match: /Fashion Styling/i,
    description: `Fashion styling de ${NAME} en CDMX: editoriales y campañas para Harper’s Bazaar México, MEOW Magazine, Coca-Cola y KFC.`,
    heading: 'Estilismo de Moda',
    thumbs: [
      ['coca-cola-alina', '/assets/img/proyectos/coca-cola-alina-c9f550.webp'],
      ['harpers-mx', '/assets/img/proyectos/harpers-mx-fe2cdf.webp'],
      ['mabel-meow', '/assets/img/proyectos/mabel-meow-f460ee.webp'],
      ['crocs-meow', '/assets/img/proyectos/crocs-meow-a01089.webp'],
      ['basicos-de-mexico-2026', '/assets/img/proyectos/basicos-de-mexico-2026-0f5743.webp'],
      ['kfc-alina', '/assets/img/proyectos/kfc-alina-f8b30e.webp']
    ],
    intro: [
      'Como <strong>Estilista de Moda</strong>, Edna elige cada prenda, textura y accesorio para que la ropa diga lo que la imagen necesita contar.',
      'Para ella la indumentaria es una herramienta de exploración personal y de identidad colectiva, y su estilismo juega con la tensión entre tradición y contemporaneidad.',
      'Ha hecho el estilismo de editoriales para <strong>Harper’s Bazaar México</strong> y <strong>MEOW Magazine</strong>, de la actriz <strong>Mabel Cadena</strong> y de comerciales para <strong>Coca-Cola</strong> y <strong>KFC</strong> con Alina Montero.',
      'Trabaja igual de cerca con talento, fotografía y producción, en sets editoriales, campañas y comerciales.'
    ]
  },
  {
    slug: 'direccion-de-arte',
    name: 'Dirección de Arte',
    match: /Arte\b/i,
    description: `Dirección de arte de ${NAME} en CDMX: producciones para MEOW Magazine, Steve Madden, Skechers y Ben & Frank.`,
    heading: 'Dirección de Arte',
    thumbs: [
      ['frutifantastimeow', '/assets/img/proyectos/frutifantastimeow-efc281.webp'],
      ['ben-frank', '/assets/img/proyectos/ben-frank-1aa3b9.webp'],
      ['tqm-meow', '/assets/img/proyectos/tqm-meow-150b3f.webp']
    ],
    intro: [
      'Como <strong>Directora de Arte</strong>, Edna da forma a lo que rodea a cada imagen: el set, los objetos, el color y la composición.',
      'Cada producción es un pequeño mundo: frutas y recetas para el verano de <strong>Steve Madden</strong>, una noche de fiesta con las DJs de <strong>TQM</strong> o los pasos felices de <strong>Skechers</strong>, todo para <strong>MEOW Magazine</strong>.',
      'Desde hace unos siete años desarrolla con su estudio creativo <strong>Estrella Cascabel</strong> el contenido visual de <strong>Ben &amp; Frank</strong>.',
      'Los colores, los textiles y el arte hecho en México son su mayor referente, en cada set y en cada detalle.'
    ]
  }
];

/** The fourth row, Producción: no page of its own. DRAFT COPY: Figma
    still has placeholder text here; this line is written from the
    Estrella Cascabel / Ben & Frank facts above, waiting for Edna's copy. */
const PRODUCCION = {
  slug: 'produccion',
  heading: 'Producción',
  intro: [
    'Con su estudio de producción visual <strong>Estrella Cascabel</strong>, Edna también produce las sesiones que dirige, como el contenido visual de <strong>Ben &amp; Frank</strong>.'
  ],
  thumbs: [['ben-frank', '/assets/img/proyectos/ben-frank-1aa3b9.webp']]
};

/* ------------------------------------------------------------ schema.org */

const PERSON_ID = `${ORIGIN}/#edna`;
const STUDIO_ID = `${ORIGIN}/#estrella-cascabel`;
const ADDRESS = { '@type': 'PostalAddress', addressLocality: 'Ciudad de México', addressCountry: 'MX' };
const AREA = [{ '@type': 'City', name: 'Ciudad de México' }, { '@type': 'Country', name: 'México' }];
const PERSON_REF = { '@type': 'Person', '@id': PERSON_ID, name: NAME, url: `${ORIGIN}/` };

const PERSON = {
  '@type': 'Person',
  '@id': PERSON_ID,
  name: NAME,
  url: `${ORIGIN}/`,
  description: ABOUT.description,
  jobTitle: ['Directora Creativa', 'Estilista de Moda', 'Directora de Arte'],
  knowsAbout: ['Dirección creativa', 'Estilismo de moda', 'Dirección de arte', 'Prop styling', 'Producción'],
  affiliation: [{ '@type': 'Organization', name: 'MEOW Magazine' }, { '@id': STUDIO_ID }],
  email: EMAIL,
  address: ADDRESS,
  sameAs: [INSTAGRAM]
};

const STUDIO = {
  '@type': 'Organization',
  '@id': STUDIO_ID,
  name: 'Estrella Cascabel',
  description: 'Estudio de producción visual',
  founder: { '@id': PERSON_ID }
};

function offer(name, url) {
  return { '@type': 'Offer', itemOffered: { '@type': 'Service', name, ...(url && { url }) } };
}

/* -------------------------------------------------------------- helpers */

function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const abs = (src) => ORIGIN + src;
const projectPath = (project) => `/proyectos/${project.slug}`;
const plainText = (runs) => runs.join('').replace(/\s+/g, ' ').trim();

/** Shortens text to a search-result-sized snippet, cutting at a word. */
function clip(text, max = 158) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,.;:]+$/, '')}…`;
}

function read(file) {
  return fs.readFileSync(path.join(ROOT, file), 'utf8');
}

/** Spanish pages wait here for their language links (end of the build). */
const pages = new Map();
const page = (file, content) => pages.set(file, content);

/** Writes only when the content changed, so a re-run without edits is a no-op. */
function write(file, content) {
  const full = path.join(ROOT, file);
  if (fs.existsSync(full) && fs.readFileSync(full, 'utf8') === content) return;
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content);
  console.log(`wrote ${file}`);
}

function indent(lines, prefix) {
  return lines.map((line) => (line ? prefix + line : line)).join('\n');
}

/** Replaces what sits between <!-- build:NAME … --> and <!-- /build:NAME -->,
    indenting the new lines like the closing marker. */
function fill(html, name, lines, file) {
  const re = new RegExp(`(<!-- build:${name}\\b[^>]*-->)[\\s\\S]*?\\n([ \\t]*)(<!-- /build:${name} -->)`, 'g');
  const matches = html.match(re);
  if (!matches || matches.length !== 1) throw new Error(`${file}: expected one <!-- build:${name} --> … <!-- /build:${name} --> block`);
  return html.replace(re, (_, start, pad, end) => `${start}\n${indent(lines, pad)}\n${pad}${end}`);
}

function replaceOnce(html, from, to, file) {
  const count = html.split(from).length - 1;
  if (count !== 1) throw new Error(`${file}: expected "${from}" once, found ${count}`);
  return html.replace(from, () => to);
}

/** Generated pages carry a note instead of the build markers. */
function finishGenerated(html, sources) {
  const note = `<!-- Generated by scripts/build.mjs from ${sources}. Edit those and run the build. -->`;
  return html
    .replace(/^[ \t]*<!-- \/?build:[^>]*-->\n/gm, '')
    .replace(/^<!doctype html>\n/i, (doctype) => `${doctype}${note}\n`);
}

/* ------------------------------------------------------------------ data */

const sandbox = { window: {} };
vm.runInNewContext(read('js/data.js'), sandbox, { filename: 'js/data.js' });
const PROJECTS = sandbox.window.PROJECTS;
if (!Array.isArray(PROJECTS) || !PROJECTS.length) throw new Error('js/data.js: no PROJECTS');

/** The project shown full-screen when a list opens: the first with a photo. */
const coverOf = (projects) => projects.find((project) => project.hero) || projects[0];

function shareImage(project) {
  const og = `/assets/img/og/${project.slug}.jpg`;
  const alt = `${project.title}: ${project.discipline}, por ${NAME}.`;
  if (fs.existsSync(path.join(ROOT, og))) return { src: og, width: 1200, height: 630, alt };
  console.warn(`warning: no ${og}; ${project.slug} shares its hero instead`);
  return { src: project.hero || project.gallery[0], alt };
}

/* ------------------------------------------------------------- <head> */

function jsonLd(data) {
  // "<" escaped so the JSON can never close the <script> element early.
  return JSON.stringify({ '@context': 'https://schema.org', ...data }, null, 2).replace(/</g, '\\u003c').split('\n');
}

function seoHead({ title, description, path: pagePath, image, schema }) {
  const url = ORIGIN + pagePath;
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}">`,
    `<link rel="canonical" href="${url}">`,
    '<meta property="og:type" content="website">',
    `<meta property="og:site_name" content="${NAME}">`,
    '<meta property="og:locale" content="es_MX">',
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${abs(image.src)}">`,
    ...(image.width ? [`<meta property="og:image:width" content="${image.width}">`, `<meta property="og:image:height" content="${image.height}">`] : []),
    `<meta property="og:image:alt" content="${esc(image.alt)}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    '<script type="application/ld+json">',
    ...jsonLd(schema),
    '</script>'
  ];
}

/* ------------------------------------------------------------ home lists */

/** Figma ProjectCard gradient fills laid over some photos (css/site.css
    .project-card--vignette / --shade / --shade-soft). */
const CARD_SHADES = {
  frutifantastimeow: 'vignette',
  'fabrica-social': 'shade',
  'crocs-meow': 'shade',
  'mabel-meow': 'shade-soft',
  meowndalista: 'shade-soft',
  'ben-frank': 'shade-soft'
};

/** Figma "Horizontal-loop-animation" (ProjectImageMarquee): the card shows
    these cut-out photos sliding sideways over the DividerPattern lines
    instead of its hero. Files in assets/img/site/<folder>/01.webp … */
const CARD_LOOPS = {
  'basicos-de-mexico-2026': { folder: 'basicos-loop', count: 13 }
};

/** Figma ProjectCard: a full-bleed photo or video, title in Anton, service
    in script (css/site.css §10). Shared by every page that lists projects. */
function projectCard(project) {
  const loop = CARD_LOOPS[project.slug];
  const shade = CARD_SHADES[project.slug];
  let media;
  if (loop) {
    const imgs = [];
    // Two runs of the photos, so the loop (one run wide) has no seam.
    for (let run = 0; run < 2; run++) {
      for (let i = 1; i <= loop.count; i++) {
        imgs.push(`<img src="/assets/img/site/${loop.folder}/${String(i).padStart(2, '0')}.webp" alt="" width="600" height="900" loading="lazy" decoding="async">`);
      }
    }
    media = `<span class="project-card__lines"></span><span class="image-loop" style="--loop-count: ${loop.count}"><span class="image-loop__track">${imgs.join('')}</span></span>`;
  } else if (project.video) {
    media = `<video src="${esc(project.video.src)}" poster="${esc(project.video.poster)}" width="1600" height="960" muted loop playsinline preload="none" aria-hidden="true"></video>`;
  } else if (project.hero) {
    media = `<img src="${esc(project.hero)}" alt="" width="1600" height="1000" loading="lazy" decoding="async">`;
  } else {
    media = '';
  }
  const classes = ['project-card', loop && 'project-card--loop', shade && `project-card--${shade}`].filter(Boolean).join(' ');
  return `<li><a class="${classes}" href="${projectPath(project)}">` +
    `<span class="project-card__media" aria-hidden="true" data-reveal="image">${media}</span>` +
    `<span class="project-card__info"><span class="project-card__title">${esc(project.title)}</span>` +
    `<span class="project-card__role">${esc(project.cardRole || project.discipline)}</span></span></a></li>`;
}

// As in the Figma file, the list opens with Coca Cola rather than
// Fruti-Fantasti Meow, whose photo is already the hero just above.
const HOME_FIRST = 'coca-cola-alina';
/** Project lists in Figma's order (home and /proyectos): js/data.js order,
    Coca Cola first. */
const listOrder = (projects) => [...projects].sort((a, b) => (b.slug === HOME_FIRST) - (a.slug === HOME_FIRST));

function fillHomeLists(html, projects, file) {
  html = fill(html, 'd3-projects', listOrder(projects).map(projectCard), file);
  const countTag = /(<span class="d3-projects__meta d3-projects__count">)\(\d+\)(<\/span>)/;
  if (!countTag.test(html)) throw new Error(`${file}: no d3-projects__count`);
  return html.replace(countTag, (_, open, close) => `${open}(${projects.length})${close}`);
}

/* -------------------------------------------------------------- project */

/** Figma ProjectGallery sections (desktop, in Figma px of the 1440 frame):
    the section height and each photo's box [x, y, w, h]. css/project.css
    places them; on phones every photo stacks at full width.
    move  "move on scroll" (Property 1=move on scroll_step1 / Default): a big
          photo left, a small one bottom right; while the section scrolls
          by they trade sizes (step2: small top left, big right; js/project.js).
          The second box is its step2 box: CSS draws it at step1 from there.
    row   ImageRow: small photo top left, big photo right.
    full  ImageContainer: one 1360-wide photo. wide: the 16:9 "Video section".
    trio  Ben & Frank: three small photos in a row.
    row-tall / pair / drop-tall / finale: Básicos de México (cut-outs on tints;
          finale stands on the red DividerPattern lines). */
const GALLERY_LAYOUTS = {
  move: { height: 1124, boxes: [[40, 40, 783, 1044], [617, 40, 783, 1044]] },
  row: { height: 1124, boxes: [[40, 40, 322, 429], [617, 40, 783, 1044]] },
  full: { height: 987.4, boxes: [[40, 40, 1360, 907.4]] },
  wide: { height: 845, boxes: [[40, 40, 1360, 765]] },
  trio: { height: 589, boxes: [[40, 80, 322, 429], [559, 80, 322, 429], [1078, 80, 322, 429]] },
  'row-tall': { height: 1255, boxes: [[40, 40, 437, 656], [617, 40, 783, 1175]] },
  pair: { height: 1100, boxes: [[40, 40, 680, 1020], [720, 40, 680, 1020]] },
  'drop-tall': { height: 1255, boxes: [[40, 40, 783, 1175], [963, 559, 437, 656]] },
  finale: { height: 700, boxes: [[486.5, 0, 467, 700]] }
};

/** Previous / next project for ProjectNavigation, in the order the lists
    show them, wrapping round at the ends. */
function neighbours(project) {
  const order = listOrder(PROJECTS);
  const at = order.indexOf(project);
  return {
    prev: order[(at - 1 + order.length) % order.length],
    next: order[(at + 1) % order.length]
  };
}

/** heroImage / HeroMedia (video) / the Básicos ProjectCard loop. */
function projectHero(project) {
  const loop = CARD_LOOPS[project.slug];
  if (loop) {
    const imgs = [];
    for (let run = 0; run < 2; run++) {
      for (let i = 1; i <= loop.count; i++) {
        imgs.push(`<img src="/assets/img/site/${loop.folder}/${String(i).padStart(2, '0')}.webp" alt="" width="600" height="900" decoding="async">`);
      }
    }
    return [
      `<div class="pd-hero pd-hero--loop" data-reveal="image" role="img" aria-label="${esc(project.title)}: fotos del desfile.">`,
      `  <span class="project-card__lines"></span><span class="image-loop" style="--loop-count: ${loop.count}"><span class="image-loop__track">${imgs.join('')}</span></span>`,
      '</div>'
    ];
  }
  // A hero video plays silently on a loop while in view (js/main.js), like
  // a moving photo; with reduced motion the poster frame stays.
  if (project.video) {
    return [`<figure class="pd-hero pd-hero--video" data-reveal="image"><video src="${esc(project.video.src)}" poster="${esc(project.video.poster)}" width="1360" height="850" muted loop playsinline preload="metadata" data-autoplay aria-label="${esc(project.title)}: video principal."></video></figure>`];
  }
  if (project.hero) {
    return [`<figure class="pd-hero" data-reveal="image"><img src="${esc(project.hero)}" alt="${esc(project.title)}: imagen principal." width="1360" height="907" decoding="async" fetchpriority="high"></figure>`];
  }
  return [];
}

const PLAY_ICON = '<svg class="pd-film__icon-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/></svg>';
const PAUSE_ICON = '<svg class="pd-film__icon-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 4.5h4v15h-4zm7 0h4v15h-4z" fill="currentColor"/></svg>';

/** The "Video section" (wide slot) as a film with sound: the photo of the
    slot is its poster; a play button starts it, and while it is active it
    shows only a play/pause button and a timeline (designer's comments on
    the Coca Cola and KFC pages: no Vimeo branding). js/project.js runs it. */
function projectFilm(project, [x, y, w, h], poster) {
  const film = project.film;
  return [
    `    <figure class="pd-shot__img pd-film" data-reveal="image" data-film style="--x: ${x}; --y: ${y}; --w: ${w}; --h: ${h}">`,
    `      <video class="pd-film__video" src="${esc(film.src)}" poster="${esc(film.poster || poster)}" width="${w}" height="${h}" preload="none" playsinline aria-label="${esc(project.title)}: video."></video>`,
    `      <button class="pd-film__play" type="button" aria-label="Reproducir video">${PLAY_ICON}</button>`,
    '      <div class="pd-film__bar">',
    `        <button class="pd-film__toggle" type="button" aria-label="Reproducir video">${PLAY_ICON}${PAUSE_ICON}</button>`,
    '        <input class="pd-film__time" type="range" min="0" max="1000" step="1" value="0" aria-label="Línea de tiempo del video">',
    '      </div>',
    '    </figure>'
  ];
}

function projectGallery(project) {
  const total = project.gallery.length;
  let n = 0;
  const lines = ['<div class="pd-gallery">'];
  for (const part of project.sections) {
    const layout = GALLERY_LAYOUTS[part.layout];
    if (!layout) throw new Error(`js/data.js: ${project.slug}: unknown gallery layout "${part.layout}"`);
    if (part.images.length !== layout.boxes.length) {
      throw new Error(`js/data.js: ${project.slug}: layout "${part.layout}" takes ${layout.boxes.length} photo(s)`);
    }
    const attrs = part.layout === 'move' ? ' data-move' : '';
    // Until its file is in assets/video/, the slot keeps its photo.
    if (part.layout === 'wide' && project.film && fs.existsSync(path.join(ROOT, project.film.src))) {
      // The slot takes the film's shape (1360 wide), so it shows whole with no black bars.
      const [x, y, w, h] = layout.boxes[0];
      const fh = Math.round(w * project.film.height / project.film.width);
      lines.push(`  <div class="pd-shot pd-shot--${part.layout}" style="--sh: ${layout.height - h + fh}">`);
      lines.push(...projectFilm(project, [x, y, w, fh], part.images[0]));
      lines.push('  </div>');
      continue;
    }
    lines.push(`  <div class="pd-shot pd-shot--${part.layout}" style="--sh: ${layout.height}"${attrs}>`);
    if (part.layout === 'finale') lines.push('    <span class="project-card__lines" aria-hidden="true"></span>');
    part.images.forEach((src, i) => {
      const [x, y, w, h] = layout.boxes[i];
      const tint = part.tints && part.tints[i] ? `; --tint: ${part.tints[i]}` : '';
      n += 1;
      lines.push(`    <img class="pd-shot__img" data-reveal="image" style="--x: ${x}; --y: ${y}; --w: ${w}; --h: ${h}${tint}" src="${esc(src)}" alt="${esc(project.title)}: foto ${n} de ${total}." width="${Math.round(w)}" height="${Math.round(h)}" loading="lazy" decoding="async">`);
    });
    lines.push('  </div>');
  }
  lines.push('</div>');
  return lines;
}

/** Credit "Label: name" → label (half-tone) and name. */
function creditItem(line) {
  const at = line.indexOf(':');
  if (at < 0) return `<li>${esc(line)}</li>`;
  return `<li><span class="pd-credits__label">${esc(line.slice(0, at + 1))}</span> ${esc(line.slice(at + 1).trim())}</li>`;
}

const BACK_ICON = '<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path transform="translate(6.667 5)" d="M5 10 0 5l5-5 1.167 1.167L2.333 5l3.834 3.833Z" fill="currentColor"/></svg>';

/** Figma ProjectDetails-* (desktop) / ProjectDetails-Mobile 77:43439:
    ProjectContent (header, hero, overview, gallery), then ProjectNavigation.
    css/project.css, js/project.js. */
function projectArticle(project) {
  const client = project.client.split('\n').map(esc).join('<br>');
  const overview = [];
  if (project.credits.length || project.description.length) {
    overview.push('<div class="pd-overview">');
    overview.push(project.credits.length
      ? `  <ul class="pd-credits" aria-label="Créditos">${project.credits.map(creditItem).join('')}</ul>`
      : '  <span class="pd-credits" aria-hidden="true"></span>');
    if (project.description.length) overview.push(`  <p class="pd-desc">${esc(plainText(project.description))}</p>`);
    overview.push('</div>');
  }
  const { prev, next } = neighbours(project);
  const flush = project.sections.some((part) => part.layout === 'finale');
  return [
    `<article class="pd${flush ? ' pd--flush' : ''}" aria-labelledby="pd-title">`,
    '  <header class="pd-head">',
    `    <a class="btn-link pd-back" href="/proyectos">${BACK_ICON}Regresar</a>`,
    `    <p class="pd-head__client"><span class="visually-hidden">Cliente: </span>${client}</p>`,
    `    <h1 class="pd-head__title" id="pd-title" data-reveal="text">${esc(project.title)}</h1>`,
    `    <p class="pd-head__service">${esc(project.discipline)}</p>`,
    '  </header>',
    ...projectHero(project).map((line) => `  ${line}`),
    ...overview.map((line) => `  ${line}`),
    ...projectGallery(project).map((line) => `  ${line}`),
    '</article>',
    '<nav class="pd-nav" aria-label="Más proyectos">',
    `  <a class="btn-link btn-link--xl pd-nav__link pd-nav__link--prev" href="${projectPath(prev)}" rel="prev"><span class="visually-hidden">Anterior: </span>${navLabel(prev)}</a>`,
    '  <p class="pd-nav__title">Siguiente Historias</p>',
    `  <a class="btn-link btn-link--xl pd-nav__link pd-nav__link--next" href="${projectPath(next)}" rel="next"><span class="visually-hidden">Siguiente: </span>${navLabel(next)}</a>`,
    '</nav>'
  ];
}

// Prev/next label, always on two lines (designer's comment 2026-12-08):
// navTitle with '\n' sets the break (e.g. 'Coca Cola x \nAlina Montero');
// otherwise the title breaks at the space nearest its middle. A one-word
// title stays on one line.
function navLabel(project) {
  if (project.navTitle) return project.navTitle.split('\n').map(esc).join(' <br>');
  const words = project.title.split(' ');
  if (words.length < 2) return esc(project.title);
  let best = 1;
  const width = (i) => Math.max(words.slice(0, i).join(' ').length, words.slice(i).join(' ').length);
  for (let i = 2; i < words.length; i++) if (width(i) < width(best)) best = i;
  return `${esc(words.slice(0, best).join(' '))} <br>${esc(words.slice(best).join(' '))}`;
}

function projectPage(template, project) {
  const description = plainText(project.description);
  const file = `proyectos/${project.slug}.html`;
  const head = seoHead({
    title: `${project.title} (${project.discipline}) — ${NAME}`,
    description: clip(description) || `${project.title}: ${project.discipline.toLowerCase()} de ${NAME}, ${ROLE} en CDMX.`,
    path: projectPath(project),
    image: shareImage(project),
    schema: {
      '@type': 'CreativeWork',
      name: project.title,
      url: ORIGIN + projectPath(project),
      ...(description && { description }),
      genre: project.discipline,
      image: [project.hero, ...project.gallery].filter(Boolean).map(abs),
      creator: PERSON_REF,
      inLanguage: 'es'
    }
  });
  const blocks = { seo: head, project: projectArticle(project) };
  const inline = { color: project.color, ink: project.ink === 'light' ? ' pd-ink-light' : '' };
  const html = template
    .replace(/^([ \t]*)\{\{(\w+)\}\}$/gm, (_, pad, key) => {
      if (!blocks[key]) throw new Error(`templates/project.html: unknown block {{${key}}}`);
      return indent(blocks[key], pad);
    })
    .replace(/\{\{(\w+)\}\}/g, (_, key) => {
      if (!(key in inline)) throw new Error(`templates/project.html: unknown value {{${key}}}`);
      return inline[key] && esc(inline[key]);
    });
  return [file, finishGenerated(html, 'templates/project.html and js/data.js')];
}

/* ------------------------------------------------------------------ build */

/** The site's own share image (Figma "Open Graph" frame 95:3510, rendered
    1200×630): every page but a project's, which shares its own photo. */
const homeImage = { src: '/assets/img/og/edna-pedraza.jpg', width: 1200, height: 630, alt: `${NAME}, directora creativa y estilista de moda.` };

let home = read('index.html');
home = fill(home, 'seo', seoHead({
  ...HOME,
  image: homeImage,
  schema: {
    '@graph': [
      { '@type': 'WebSite', '@id': `${ORIGIN}/#website`, url: `${ORIGIN}/`, name: NAME, inLanguage: 'es', publisher: { '@id': PERSON_ID } },
      PERSON,
      STUDIO,
      {
        '@type': 'ProfessionalService',
        '@id': `${ORIGIN}/#servicios`,
        name: NAME,
        url: `${ORIGIN}/`,
        description: HOME.description,
        image: abs(homeImage.src),
        email: EMAIL,
        address: ADDRESS,
        areaServed: AREA,
        founder: { '@id': PERSON_ID },
        sameAs: [INSTAGRAM],
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: 'Servicios',
          itemListElement: [
            ...SERVICES.map((service) => offer(service.name, `${ORIGIN}/${service.slug}`)),
            offer('Prop Styling'),
            offer('Producción')
          ]
        }
      }
    ]
  }
}), 'index.html');
home = fillHomeLists(home, PROJECTS, 'index.html');
page('index.html', home);

let about = read('about.html');
about = fill(about, 'seo', seoHead({
  ...ABOUT,
  image: homeImage,
  schema: {
    '@graph': [
      { '@type': 'ProfilePage', url: ORIGIN + ABOUT.path, name: ABOUT.title, inLanguage: 'es', mainEntity: { '@id': PERSON_ID } },
      PERSON,
      STUDIO
    ]
  }
}), 'about.html');
page('about.html', about);

/* ------------------------------------------- projects list and service pages */

/** The /proyectos page (proyectos.html) and the service pages built from it.
    Figma "Projects": the hero, one coloured row per service (opening into
    its State=Active panel: heading, copy in two columns, thumbnails of its
    projects), the project cards, Galeria, CTA and footer. A service page
    is the same page with its row opened, only its projects in the list,
    its heading as the page's <h1> and its own <head>. */
const PROYECTOS = {
  path: '/proyectos',
  title: `Proyectos — ${NAME}, ${ROLE} en CDMX`,
  description: `Proyectos seleccionados de ${NAME} (2021–2026): dirección creativa, estilismo de moda y dirección de arte para MEOW Magazine, Harper’s Bazaar México, Coca-Cola, KFC y Ben & Frank.`
};

const ADD_ICON = '<svg class="svc__icon" viewBox="0 0 32 32" width="32" height="32" aria-hidden="true" focusable="false"><path transform="translate(6.667 6.667)" d="M8 10.6667H0V8h8V0h2.6667v8h8v2.6667h-8v8H8z" fill="currentColor"/></svg>';
const CLOSE_ICON = '<svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true" focusable="false"><path transform="translate(9.333 9.367)" d="M1.86667 13.3 0 11.4333l4.8-4.8L0 1.86667 1.86667 0l4.8 4.8L11.4333 0 13.3 1.86667l-4.8 4.76666 4.8 4.8L11.4333 13.3l-4.76663-4.8z" fill="currentColor"/></svg>';

/** One accordion row. open: rendered opened (a service page);
    headingTag: h1 for the opened row of a service page. */
function serviceRow(service, { open = false, headingTag = 'h2' } = {}) {
  const id = `svc-${service.slug}`;
  const columns = [service.intro.slice(0, 2), service.intro.slice(2)].filter((col) => col.length);
  const bySlug = new Map(PROJECTS.map((project) => [project.slug, project]));
  const thumbs = service.thumbs.map(([slug, src]) => {
    const project = bySlug.get(slug);
    if (!project) throw new Error(`SERVICES ${service.slug}: no project "${slug}" in js/data.js`);
    return `      <li><a class="svc__project" href="${projectPath(project)}"><span class="svc__thumb" data-reveal="image"><img src="${esc(src)}" alt="" width="414" height="497" loading="lazy" decoding="async"></span><span class="svc__label">${esc(project.title)}</span></a></li>`;
  });
  return [
    `<section class="svc svc--${service.slug}${open ? ' is-open' : ''}" aria-labelledby="${id}-title">`,
    `  <h2 class="svc__bar"><button class="svc__toggle" type="button" aria-expanded="${open}" aria-controls="${id}"><span>${esc(service.heading)}</span>${ADD_ICON}</button></h2>`,
    `  <div class="svc__panel" id="${id}"${open ? '' : ' hidden'}>`,
    '    <div class="svc__head">',
    `      <${headingTag} class="svc__title" id="${id}-title" tabindex="-1">${esc(service.heading)}</${headingTag}>`,
    `      <button class="svc__close" type="button" aria-controls="${id}"><span class="svc__close-label">Cerrar</span><span class="visually-hidden"> ${esc(service.heading)}</span>${CLOSE_ICON}</button>`,
    '    </div>',
    '    <div class="svc__copy">',
    ...columns.map((col) => `      <div>${col.map((html) => `<p>${html}</p>`).join('')}</div>`),
    '    </div>',
    // Phones: "desliza →" above the row when more than 2 projects (Figma
    // 77:41428, designer's comment 2026-12-08); a tap scrolls the row.
    ...(thumbs.length > 2 ? [`    <button class="svc__swipe" type="button" aria-controls="${id}-projects">Desliza →</button>`] : []),
    ...(thumbs.length ? [`    <ul class="svc__projects" id="${id}-projects" aria-label="Proyectos de ${esc(service.heading.toLowerCase())}">`, ...thumbs, '    </ul>'] : []),
    '  </div>',
    '</section>'
  ];
}

// Figma's row order: Dirección Creativa, Dirección de Arte, Estilismo de Moda, Producción.
const ROW_ORDER = ['direccion-creativa', 'direccion-de-arte', 'fashion-styling', 'produccion'];
const servicesOf = (openSlug) => ROW_ORDER.map((slug) => [...SERVICES, PRODUCCION].find((service) => service.slug === slug)).flatMap((service) =>
  serviceRow(service, service.slug === openSlug ? { open: true, headingTag: 'h1' } : {}));

const projectsTemplate = read('proyectos.html');
const heroH1 = ['<h1 class="pl-hero__title" id="pl-title" data-reveal="text">', 'Seleccionados</span></h1>'];

function projectsPage({ head, rows, projects, file, service }) {
  let html = fill(projectsTemplate, 'seo', head, file);
  html = fill(html, 'services', rows, file);
  html = fill(html, 'projects', listOrder(projects).map(projectCard), file);
  const countTag = /(<p class="pl-hero__meta pl-hero__count"><span class="visually-hidden">Proyectos: <\/span>)\(\d+\)(<\/p>)/;
  if (!countTag.test(html)) throw new Error(`${file}: no pl-hero__count`);
  html = html.replace(countTag, (_, open, close) => `${open}(${projects.length})${close}`);
  if (service) {
    // The opened service's heading is the page's <h1>; the hero becomes a <p>.
    html = replaceOnce(html, heroH1[0], '<p class="pl-hero__title" id="pl-title" data-reveal="text">', file);
    html = replaceOnce(html, heroH1[1], 'Seleccionados</span></p>', file);
    html = replaceOnce(html, '<body class="page-projects" data-page="projects">', '<body class="page-projects page-service" data-page="service">', file);
    html = replaceOnce(html, 'href="/proyectos" aria-current="page"', 'href="/proyectos" aria-current="true"', file);
  }
  return html;
}

let proyectos = projectsPage({
  file: 'proyectos.html',
  projects: PROJECTS,
  rows: servicesOf(null),
  head: seoHead({
    ...PROYECTOS,
    image: homeImage,
    schema: {
      '@type': 'CollectionPage',
      url: ORIGIN + PROYECTOS.path,
      name: PROYECTOS.title,
      description: PROYECTOS.description,
      inLanguage: 'es',
      author: PERSON_REF,
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: listOrder(PROJECTS).map((project, i) => ({ '@type': 'ListItem', position: i + 1, url: ORIGIN + projectPath(project), name: project.title }))
      }
    }
  })
});
page('proyectos.html', proyectos);

for (const service of SERVICES) {
  const file = `${service.slug}.html`;
  const projects = PROJECTS.filter((project) => service.match.test(project.discipline));
  const html = projectsPage({
    file,
    service,
    projects,
    rows: servicesOf(service.slug),
    head: seoHead({
      title: `${service.name} en CDMX — ${NAME}`,
      description: service.description,
      path: `/${service.slug}`,
      image: homeImage,
      schema: {
        '@type': 'Service',
        name: service.name,
        serviceType: service.name,
        url: `${ORIGIN}/${service.slug}`,
        description: service.description,
        provider: PERSON_REF,
        areaServed: AREA
      }
    })
  });
  page(file, finishGenerated(html, 'proyectos.html, js/data.js and the SERVICES list in scripts/build.mjs'));
}

const template = read('templates/project.html');
const projectFiles = new Set();
PROJECTS.forEach((project) => {
  const [file, html] = projectPage(template, project);
  projectFiles.add(path.basename(file));
  page(file, html);
});
for (const name of fs.readdirSync(path.join(ROOT, 'proyectos'))) {
  if (name.endsWith('.html') && !projectFiles.has(name)) {
    fs.unlinkSync(path.join(ROOT, 'proyectos', name));
    console.log(`removed proyectos/${name}`);
  }
}

const urls = ['/', ABOUT.path, PROYECTOS.path, '/contacto', '/galeria', '/privacidad', ...SERVICES.map((service) => `/${service.slug}`), ...PROJECTS.map(projectPath)];

/* ------------------------------------------------------- English pages */

/** Every page above (and contacto, galeria, privacidad, 404) gets the language switch to
    its other-language version; en/<file> is the English copy, translated
    with scripts/en.mjs (scripts/i18n.mjs). */
const fileOf = (url) => (url === '/' ? 'index.html' : `${url.slice(1)}.html`);
const englishFiles = new Set();
for (const [url, file, options] of [...urls.map((url) => [url, fileOf(url), {}]), ['/', '404.html', { alternates: false }]]) {
  const spanish = withLanguageLinks(pages.get(file) ?? read(file), url, 'es', options);
  write(file, spanish);
  const enFile = `en/${file}`;
  englishFiles.add(enFile);
  write(enFile, toEnglish(spanish, url, enFile, options));
}
for (const dir of ['en', 'en/proyectos']) {
  if (!fs.existsSync(path.join(ROOT, dir))) continue;
  for (const name of fs.readdirSync(path.join(ROOT, dir))) {
    const file = `${dir}/${name}`;
    if (name.endsWith('.html') && !englishFiles.has(file)) {
      fs.unlinkSync(path.join(ROOT, file));
      console.log(`removed ${file}`);
    }
  }
}
const missing = untranslated();
if (missing.length) {
  console.warn(`warning: ${missing.length} Spanish text(s) with no English in scripts/en.mjs (left in Spanish):`);
  for (const line of missing) console.warn(`  ${line}`);
}

write('sitemap.xml', [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...urls.flatMap((url) => [url, toEnglishPath(url)]).map((url) => `  <url><loc>${ORIGIN}${url}</loc></url>`),
  '</urlset>',
  ''
].join('\n'));
