/*
 * Site data — the single source of truth for projects and image lists.
 *
 * Input to scripts/build.mjs, which writes it into static HTML (the home and
 * service lists, the project pages and the About gallery) so crawlers that
 * don't run JavaScript can read it. The pages no longer load this file.
 * After editing, run: node scripts/build.mjs
 *
 * Project fields
 *   slug        URL key: /proyectos/<slug>
 *   title       Title as written in the home list and on the project page
 *   discipline  Service line: decides which service pages list it; also the project-page kicker
 *   client      Client label above the title on the project page ("\n" = line break)
 *   color       Page colour of the project page (Figma ProjectContent fill;
 *               also its ProjectNavigation and Footer)
 *   ink         Optional: 'light' for white text on a dark colour (Dark Romance)
 *   hero        Hero / background image, or null when the project has none
 *   video       Optional hero video: { src, poster }. Plays muted on a loop in
 *               place of hero on the project page and the home project card
 *               (while in view). hero is still used for share images
 *   film        Optional film with sound for the 'wide' gallery slot:
 *               { src, width, height, poster? }. Shown with only a play
 *               button and a timeline (js/project.js); the slot takes the
 *               film's shape and its photo is the poster
 *   sections    The project page's ProjectGallery, top to bottom: each is
 *               { layout, images, tints? }. layout names a Figma section
 *               (GALLERY_LAYOUTS in scripts/build.mjs: 'move' = "move on
 *               scroll", 'row', 'full', 'wide', 'trio', and the Básicos ones);
 *               images are file names after "<slug>-" ('g1' = <slug>-g1.jpg);
 *               tints are colours shown behind cut-out photos
 *   gallery     All photos of sections, in order (filled in below)
 *   description Array of text runs (joined into one paragraph)
 *   credits     Credit lines: "Label: name"
 *
 * description and credits may be empty arrays: the project page then omits
 * that block. Photos and copy come from Edna's Framer site and the Figma file.
 */
(function () {
  'use strict';

  var IMG = '/assets/img/';

  /** A ProjectGallery section: section('move', 'g1', 'g3'). */
  function section(layout) {
    return { layout: layout, images: Array.prototype.slice.call(arguments, 1) };
  }

  window.PROJECTS = [
    {
      slug: 'frutifantastimeow',
      title: 'Fruti-Fantasti Meow',
      discipline: 'Dirección Creativa y Arte',
      client: 'MEOW Magazine\npara Steve Madden',
      color: '#ffdc3e',
      hero: IMG + 'frutifantastimeow-hero.jpg',
      sections: [
        section('move', 'g1', 'g3'),
        section('move', 'g2', 'g4')
      ],
      description: [
        'Dirección creativa y de arte para una oda a esos deliciosos pretextos que nos llenan de sabor y vitaminas. Esta ',
        'STORY',
        ' para ',
        'MEOW Magazine',
        ' fusiona ingredientes y recetas frutales con la colección de bolsos y calzado de ',
        'Steve Madden',
        ' para el verano 2025.'
      ],
      credits: [
        'Fotografía: Kon Kau Chuey',
        'Producción: MEOW Magazine'
      ]
    },
    {
      slug: 'coca-cola-alina',
      title: 'Coca Cola x Alina Montero',
      navTitle: 'Coca Cola x\nAlina Montero',
      discipline: 'Fashion Styling',
      client: 'Coca Cola / Stink',
      color: '#d1bbf9',
      hero: null, // video only
      video: { src: '/assets/video/coca-cola-alina-hero.mp4', poster: IMG + 'coca-cola-alina-poster.jpg' },
      film: { src: '/assets/video/coca-cola-alina-film.mp4', width: 1574, height: 1080 }, // vimeo.com/1137500919
      sections: [
        section('wide', 'g1')
      ],
      description: [],
      credits: [
        'Fotografía: Kon Kau Chuey',
        'Producción: MEOW Magazine'
      ]
    },
    {
      slug: 'fabrica-social',
      title: 'Fábrica Social',
      discipline: 'Dirección Creativa y Moda',
      client: 'Fábrica Social',
      color: '#5cddcd',
      hero: IMG + 'fabrica-social-hero.jpg',
      sections: [
        section('row', 'g1', 'g3'),
        section('full', 'g5'),
        section('move', 'g2', 'g4')
      ],
      description: [
        'Desde 2024 he estado colaborando con ',
        'Fábrica Social',
        ' en la realización de sus campañas. Esta realizada para primavera/verano 2025 en el taller de la ceramista ',
        'Adriana Diaz de Cossio',
        ' ha sido de mis favoritas.'
      ],
      credits: [
        'Fotografía: Kon Kau Chuey',
        'Producción: Fábrica Social'
      ]
    },
    {
      slug: 'harpers-mx',
      title: 'Harper’s Bazaar MX',
      discipline: 'Fashion Styling',
      client: 'Harper’s Bazaar MX',
      color: '#cdeaf9',
      hero: IMG + 'harpers-mx-hero.jpg',
      sections: [
        section('row', 'g1', 'g5'),
        section('move', 'g4', 'g3')
      ],
      description: [
        'Una historia de ',
        'Harper’s Bazaar México',
        ' para su edición de junio/julio 2026 que celebra el fascinante diseño de uñas como un manifiesto de la creatividad.'
      ],
      credits: [
        'Fotografía: Kon Kau Chuey',
        'Producción: Gio Lozano'
      ]
    },
    {
      slug: 'crocs-meow',
      title: 'Dark Romance',
      discipline: 'Dirección Creativa y Fashion Styling',
      client: 'MEOW Magazine para Crocs',
      color: '#e82e3e',
      ink: 'light',
      hero: IMG + 'crocs-meow-hero.jpg',
      sections: [
        section('move', 'g1', 'g5'),
        section('full', 'g6'),
        section('move', 'g4', 'g3')
      ],
      description: [
        'Nos inspiramos en la nueva campaña de ',
        'Crocs México',
        ', ',
        'Dark Romance',
        ', y en nuestras íconos musicales del rock & roll como Debbie Harris, Joan Jett y Stevie Nicks para dar vida a una versión llena de poder y estilo.'
      ],
      credits: [
        'Fotografía: Noel Higareda',
        'Producción: MEOW Magazine'
      ]
    },
    {
      slug: 'tqm-meow',
      title: 'TQM x MEOW',
      discipline: 'Dirección Creativa y Arte',
      cardRole: 'Fashion Styling', // Figma project-card label (1:163, 77:42247); detail page keeps discipline
      client: 'MEOW Magazine para Steve Madden',
      color: '#ffa8e2',
      hero: IMG + 'tqm-meow-hero.jpg',
      sections: [
        section('move', 'g4', 'g2'),
        section('full', 'g5'),
        section('move', 'g6', 'g1')
      ],
      description: [
        'Dirección creativa y de arte para una noche de celebración con la comunidad de DJs ',
        'TQM',
        ' como anfitrionas, para ',
        'MEOW Magazine',
        ' en colaboración con ',
        'Steve Madden',
        '.'
      ],
      credits: [
        'Fotografía: Noel Higareda',
        'Producción: MEOW Magazine'
      ]
    },
    {
      slug: 'mabel-meow',
      title: 'Mabel Cadena x MEOW',
      navTitle: 'Mabel Cadena x\nMEOW',
      discipline: 'Fashion Styling',
      client: 'MEOW Magazine',
      color: '#93ccf3',
      hero: IMG + 'mabel-meow-hero.jpg',
      sections: [
        section('move', 'g5', 'g3'),
        section('move', 'g1', 'g2')
      ],
      description: [
        'Estilismo de Moda para la actriz ',
        'Mabel Cadena',
        ' en entrevista para ',
        'MEOW Magazine',
        '.'
      ],
      credits: [
        'Fotografía: Noel Higareda',
        'Producción: MEOW Magazine'
      ]
    },
    {
      slug: 'basicos-de-mexico-2026',
      title: 'Básicos de México 2026',
      discipline: 'Fashion Styling',
      client: 'Básicos de México',
      color: '#c1d0af',
      hero: IMG + 'basicos-de-mexico-2026-hero.jpg',
      sections: [
        { layout: 'row-tall', images: ['c02.webp', 'c01.webp'], tints: ['#8e535d', null] },
        { layout: 'pair', images: ['c03.webp', 'c04.webp'], tints: ['#7c995b', '#4a5a37'] },
        { layout: 'drop-tall', images: ['c06.webp', 'c07.webp'], tints: [null, '#8e535d'] },
        { layout: 'row-tall', images: ['c13.webp', 'c14.webp'], tints: ['#7c995b', null] },
        { layout: 'pair', images: ['c16.webp', 'c17.webp'], tints: ['#7c995b', '#8e535d'] },
        { layout: 'finale', images: ['c19.webp'] }
      ],
      description: [
        '',
        'Básicos de México',
        ' presentó su colección de ropa durante ',
        'Mexico Fashion Week',
        ' y fui invitada a colaborar en el fashion styling. El desfile se inspiró en las subculturas mexicanas, tanto en los acentos de los looks como en su banda sonora.'
      ],
      credits: []
    },
    {
      slug: 'kfc-alina',
      title: 'KFC x Alina Montero',
      navTitle: 'KFC x\nAlina Montero',
      discipline: 'Fashion Styling',
      client: 'KFC',
      color: '#e8f2bc',
      hero: IMG + 'kfc-alina-hero.jpg',
      video: { src: '/assets/video/kfc-alina-hero.mp4', poster: IMG + 'kfc-alina-poster.jpg' },
      film: { src: '/assets/video/kfc-alina-film.mp4', width: 1920, height: 1080 }, // vimeo.com/718514116
      sections: [
        section('wide', 'g1')
      ],
      description: [],
      credits: [
        'Fotografía: Kon Kau Chuey',
        'Producción: MEOW Magazine'
      ]
    },
    {
      slug: 'meowndalista',
      title: 'Meowndalista',
      discipline: 'Dirección Creativa y Moda',
      client: 'MEOW Magazine para Steve Madden',
      color: '#fcad8d',
      hero: IMG + 'meowndalista-hero.jpg',
      sections: [
        section('move', 'g1', 'g2'),
        section('move', 'g3', 'g4')
      ],
      description: [
        'La fiebre del mundial llegó a ',
        'MEOW Magazine',
        ' con esta editorial de moda realizada en colaboración con ',
        'Steve Madden',
        '.'
      ],
      credits: [
        'Fotografía: Fernanda Pacheco',
        'Producción: MEOW Magazine'
      ]
    },
    {
      slug: 'ben-frank',
      title: 'Ben & Frank',
      discipline: 'Dirección de Arte',
      client: 'Ben & Frank',
      color: '#ff8c1f',
      hero: IMG + 'ben-frank-hero.jpg',
      sections: [
        section('move', 'g3', 'g6'),
        section('trio', 'g4', 'g7', 'g2'),
        section('move', 'g5', 'g1')
      ],
      description: [
        'Desde hace aproximadamente 7 años he estado colaborando con ',
        'Ben & Frank',
        ', desarrollando a través de mi estudio creativo ',
        'Estrella Cascabel',
        ' contenido visual para la marca.'
      ],
      credits: [
        'Fotografía: Kon Kau Chuey',
        'Producción: Estrella Cascabel'
      ]
    }
  ];

  // Every project's section photos as full paths, plus the flat gallery list.
  window.PROJECTS.forEach(function (project) {
    project.gallery = [];
    project.sections.forEach(function (part) {
      part.images = part.images.map(function (name) {
        var src = IMG + project.slug + '-' + name + (/\.\w+$/.test(name) ? '' : '.jpg');
        project.gallery.push(src);
        return src;
      });
    });
  });
})();
