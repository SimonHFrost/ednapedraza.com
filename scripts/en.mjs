/*
 * English for the English pages (en/), read by scripts/i18n.mjs.
 * Key: the Spanish exactly as on the page (spaces don't matter, & or &amp;
 * both fine). Value: the English. A key with tags (<strong>, <br>…) is the
 * whole content of one element, so a sentence can be reordered; write &amp;
 * for & in those values.
 *
 * DRAFT: translated by Claude (2026-12-05), for Edna to check. When copy
 * changes in Spanish, the build lists the texts that have no English yet.
 * Photo alts and page titles that follow a pattern ("X: foto 2 de 5.")
 * are translated in scripts/i18n.mjs (PATTERNS), not here.
 */

const NAMES = [
  // Names of people, brands and projects stay as they are.
  'Edna Pedraza', 'MEOW', 'MEOW Magazine', 'Steve Madden', 'Crocs', 'Crocs México', 'Skechers', 'Coca-Cola', 'Coca Cola / Stink',
  'Coca Cola x', 'Coca Cola x Alina Montero', 'KFC', 'KFC x', 'KFC x Alina Montero', 'Alina Montero', 'Vogue', 'GQ',
  'Harper’s Bazaar', 'Harper’s Bazaar MX', 'Harper’s Bazaar México', 'Ben & Frank', 'Fábrica Social', 'Estrella Cascabel',
  'Fruti-Fantasti Meow', 'Meowndalista', 'Dark Romance', 'TQM', 'TQM x MEOW', 'Mabel Cadena', 'Mabel Cadena x',
  'Mabel Cadena x MEOW', 'Básicos de México', 'Básicos de México 2026', 'Fernanda Pacheco', 'Gio Lozano', 'Kon Kau Chuey',
  'Noel Higareda', 'Fashion Styling', 'Prop Styling', 'About', 'Menu', 'Shop', 'MX', 'edna.sapi@gmail.com', '@ednamiau',
  'View in English', 'EN', 'styling',
  // Halves of the two-line prev/next labels (scripts/build.mjs navLabel).
  'Bazaar MX', 'Ben &', 'Frank', 'Básicos de', 'México 2026', 'Dark', 'Romance', 'Fruti-Fantasti', 'Meow', 'Fábrica', 'Social', 'Harper’s', 'TQM x'
];

export const EN = {
  ...Object.fromEntries(NAMES.map((name) => [name, name])),

  /* ---------------------------------------------------- header, footer */
  'Saltar al contenido': 'Skip to content',
  'Edna Pedraza, inicio': 'Edna Pedraza, home',
  'Principal': 'Main',
  'Proyectos': 'Projects',
  'Contacto': 'Contact',
  'Cerrar': 'Close',
  'Desliza →': 'Swipe →',
  // Language switch label (scripts/i18n.mjs replaces the whole link on English pages).
  'ES': 'EN',
  'Aviso de Privacidad': 'Privacy Notice',
  'Design by krkrdesign.com': 'Design by krkrdesign.com',
  '© 2026 Edna Pedraza. Todos los derechos reservados.': '© 2026 Edna Pedraza. All rights reserved.',

  /* ------------------------------------------------- roles and services */
  'Directora creativa y estilista de moda': 'Creative director and fashion stylist',
  'Directora Creativa': 'Creative Director',
  'Estilista de Moda': 'Fashion Stylist',
  'Directora de Arte': 'Art Director',
  'Editora Creativa en MEOW Magazine': 'Creative Editor at MEOW Magazine',
  'Servicios': 'Services',
  'Servicio anterior': 'Previous service',
  'Servicio siguiente': 'Next service',
  'Reproducir video': 'Play video',
  'Línea de tiempo del video': 'Video timeline',
  'Clientes': 'Clients',
  'Dirección Creativa': 'Creative Direction',
  'Dirección creativa': 'Creative direction',
  'Dirección de Arte': 'Art Direction',
  'Dirección de arte': 'Art direction',
  'Estilismo de Moda': 'Fashion Styling',
  'Estilismo de moda': 'Fashion styling',
  'Producción': 'Production',
  'Prop styling': 'Prop styling',
  'Dirección Creativa y Arte': 'Creative and Art Direction',
  'Dirección Creativa y Fashion Styling': 'Creative Direction and Fashion Styling',
  'Dirección Creativa y Moda': 'Creative Direction and Fashion',
  'Estudio de producción visual': 'Visual production studio',
  'Ciudad de México': 'Mexico City',
  'México': 'Mexico',
  'Ver proyectos': 'See projects',
  'Ver proyectos de dirección creativa': 'See creative direction projects',
  'Ver proyectos de estilismo de moda': 'See fashion styling projects',
  'Ver proyectos de dirección de arte': 'See art direction projects',
  'Explora más proyectos': 'Explore more projects',

  /* --------------------------------------------------------------- home */
  'Edna Pedraza — Directora Creativa y Estilista de Moda en CDMX': 'Edna Pedraza — Creative Director and Fashion Stylist in Mexico City',
  'Edna Pedraza, Directora Creativa y Estilista de Moda en CDMX. Campañas y editoriales para MEOW Magazine, Harper’s Bazaar México, Steve Madden y Crocs.':
    'Edna Pedraza, Creative Director and Fashion Stylist in Mexico City. Campaigns and editorials for MEOW Magazine, Harper’s Bazaar México, Steve Madden and Crocs.',
  'Modelo con un gran sombrero de flor amarilla sentada en el pasto entre hongos de utilería': 'Model in a large yellow flower hat sitting on the grass among prop mushrooms',
  'Joven con bandana negra y chamarra deportiva sosteniendo un balón de futbol rojo': 'Young man in a black bandana and track jacket holding a red football',
  'Saco de rayas con dos alcachofas en flor saliendo del cuello, sobre fondo amarillo': 'Striped jacket with two flowering artichokes coming out of the collar, on a yellow background',

  /* ------------------------------------------------- contact (CTA block) */
  '<span>De la idea</span> <span class="cta__title-end">al<br> styling</span>': '<span>From idea</span> <span class="cta__title-end">to<br> styling</span>',
  '¡Escríbeme <br>y armamos algo!': 'Write to me <br>and let’s make something!',
  'Formulario de contacto': 'Contact form',
  'Nombre': 'Name',
  'Nombre Apellido': 'First Last',
  'Correo': 'Email',
  'nombre@ejemplo.com': 'name@example.com',
  'Mensaje': 'Message',
  'Cuéntame tu idea...': 'Tell me your idea...',
  'Deja este campo vacío': 'Leave this field empty',
  'Enviar': 'Send',
  'Escribe tu nombre.': 'Please enter your name.',
  'Escribe tu correo.': 'Please enter your email.',
  'Escribe un mensaje.': 'Please write a message.',

  /* -------------------------------------------------------------- about */
  'Sobre Edna Pedraza — Directora Creativa y Estilista de Moda en CDMX': 'About Edna Pedraza — Creative Director and Fashion Stylist in Mexico City',
  'Edna Pedraza es Directora Creativa, Estilista de Moda y Directora de Arte en CDMX, Editora Creativa de MEOW Magazine y fundadora del estudio Estrella Cascabel.':
    'Edna Pedraza is a Creative Director, Fashion Stylist and Art Director in Mexico City, Creative Editor of MEOW Magazine and founder of the studio Estrella Cascabel.',
  'Fotografía de una producción de Edna Pedraza.': 'Photograph from a production by Edna Pedraza.',
  'Edna Pedraza, directora creativa y estilista de moda.': 'Edna Pedraza, creative director and fashion stylist.',
  'Los colores, textiles y arte de México son la mayor inspiración': 'The colours, textiles and art of Mexico are the greatest inspiration',
  'de Edna Pedraza': 'for Edna Pedraza',
  'trabaja en producciones visuales como Directora Creativa, Estilista de Moda y Directora de Arte': 'works on visual productions as a Creative Director, Fashion Stylist and Art Director',
  'Modelo con pañoleta y suéter verde, sentada frente a un fondo rosa': 'Model in a headscarf and green sweater, sitting in front of a pink background',
  'Manos sosteniendo mazorcas de maíz sobre un vestido de flores': 'Hands holding ears of corn over a floral dress',
  'Retrato de Edna Pedraza con rebozo azul y rosa, bufanda tejida verde y aretes azules, frente a un fondo coral': 'Portrait of Edna Pedraza in a blue and pink rebozo, a green knitted scarf and blue earrings, in front of a coral background',
  'Resaltando la riqueza mexicana en el ámbito global de la moda para descolonizar la estética.': 'Bringing Mexico’s richness to the global fashion stage to decolonise aesthetics.',
  'Retrato de Edna Pedraza con blusa blanca bordada en rojo y azul, frente a un fondo rosa': 'Portrait of Edna Pedraza in a white blouse embroidered in red and blue, in front of a pink background',
  'Originaria de Zamora, Michoacán': 'Born in Zamora, Michoacán',
  'El interés de Edna en la moda surge a temprana edad como una herramienta tanto de exploración personal como de la identidad colectiva, reflexionando a través de la indumentaria en la tensión entre tradición y contemporaneidad, para contar una historia propia.':
    'Edna’s interest in fashion began at an early age, as a tool for exploring both personal and collective identity. Through clothing she reflects on the tension between tradition and the contemporary to tell a story of her own.',
  'Es <strong>Editora Creativa en MEOW Magazine</strong>, fundadora del estudio de producción visual <strong>Estrella Cascabel</strong> y lleva más de una década desarrollando campañas, editoriales, videos musicales y comerciales de manera independiente.':
    'She is <strong>Creative Editor at MEOW Magazine</strong> and founder of the visual production studio <strong>Estrella Cascabel</strong>, and has spent more than a decade creating campaigns, editorials, music videos and commercials independently.',
  'Su trabajo es especialmente afín a proyectos que celebran la identidad mexicana y a marcas que entienden la moda como un vehículo cultural.':
    'Her work is especially suited to projects that celebrate Mexican identity and to brands that see fashion as a vehicle for culture.',

  /* ---------------------------------------------- projects and services */
  'Proyectos — Edna Pedraza, Directora Creativa y Estilista de Moda en CDMX': 'Projects — Edna Pedraza, Creative Director and Fashion Stylist in Mexico City',
  'Proyectos seleccionados de Edna Pedraza (2021–2026): dirección creativa, estilismo de moda y dirección de arte para MEOW Magazine, Harper’s Bazaar México, Coca-Cola, KFC y Ben & Frank.':
    'Selected projects by Edna Pedraza (2021–2026): creative direction, fashion styling and art direction for MEOW Magazine, Harper’s Bazaar México, Coca-Cola, KFC and Ben & Frank.',
  'Proyectos seleccionados': 'Selected projects',
  'Seleccionados': 'Selected',
  // The hero's two big words, in English order.
  '<span class="pl-hero__word">Proyectos</span> <span class="pl-hero__word pl-hero__word--two">Seleccionados</span>':
    '<span class="pl-hero__word">Selected</span> <span class="pl-hero__word pl-hero__word--two">Projects</span>',
  'Años:': 'Years:',
  'Proyectos:': 'Projects:',
  'Lista de proyectos': 'Project list',
  'Más proyectos': 'More projects',
  'Proyectos de dirección creativa': 'Creative direction projects',
  'Proyectos de dirección de arte': 'Art direction projects',
  'Proyectos de estilismo de moda': 'Fashion styling projects',
  'Proyectos de producción': 'Production projects',
  'Dirección Creativa en CDMX — Edna Pedraza': 'Creative Direction in Mexico City — Edna Pedraza',
  'Fashion Styling en CDMX — Edna Pedraza': 'Fashion Styling in Mexico City — Edna Pedraza',
  'Dirección de Arte en CDMX — Edna Pedraza': 'Art Direction in Mexico City — Edna Pedraza',
  'Dirección creativa de Edna Pedraza en CDMX: campañas y editoriales para MEOW Magazine, Steve Madden, Crocs y Fábrica Social.':
    'Creative direction by Edna Pedraza in Mexico City: campaigns and editorials for MEOW Magazine, Steve Madden, Crocs and Fábrica Social.',
  'Fashion styling de Edna Pedraza en CDMX: editoriales y campañas para Harper’s Bazaar México, MEOW Magazine, Coca-Cola y KFC.':
    'Fashion styling by Edna Pedraza in Mexico City: editorials and campaigns for Harper’s Bazaar México, MEOW Magazine, Coca-Cola and KFC.',
  'Dirección de arte de Edna Pedraza en CDMX: producciones para MEOW Magazine, Steve Madden, Skechers y Ben & Frank.':
    'Art direction by Edna Pedraza in Mexico City: productions for MEOW Magazine, Steve Madden, Skechers and Ben & Frank.',
  // lowercase, for "X: fashion styling de Edna Pedraza…" fallbacks
  'fashion styling': 'fashion styling',

  'Como <strong>Directora Creativa</strong>, Edna construye cada proyecto desde la idea: el concepto, la historia y el universo visual que una marca o una revista quiere contar.':
    'As a <strong>Creative Director</strong>, Edna builds each project from the idea up: the concept, the story and the visual world a brand or a magazine wants to share.',
  'Su punto de partida son los colores, los textiles y el arte hecho en México. Desde ahí convierte cualquier referencia, del rock & roll a la fiebre del mundial, en campañas y editoriales con una voz propia.':
    'Her starting point is the colours, textiles and art made in Mexico. From there she turns any reference, from rock &amp; roll to World Cup fever, into campaigns and editorials with a voice of their own.',
  'Ha dirigido historias para <strong>MEOW Magazine</strong> en colaboración con <strong>Steve Madden</strong> y <strong>Crocs México</strong>, y desde 2024 colabora con <strong>Fábrica Social</strong> en la realización de sus campañas.':
    'She has directed stories for <strong>MEOW Magazine</strong> with <strong>Steve Madden</strong> and <strong>Crocs México</strong>, and since 2024 has worked with <strong>Fábrica Social</strong> on its campaigns.',
  'Cuida cada etapa, de la primera idea al último encuadre, para que la imagen final cuente una sola historia.':
    'She looks after every stage, from the first idea to the last frame, so the final image tells a single story.',
  'Como <strong>Estilista de Moda</strong>, Edna elige cada prenda, textura y accesorio para que la ropa diga lo que la imagen necesita contar.':
    'As a <strong>Fashion Stylist</strong>, Edna chooses every garment, texture and accessory so the clothes say what the image needs to tell.',
  'Para ella la indumentaria es una herramienta de exploración personal y de identidad colectiva, y su estilismo juega con la tensión entre tradición y contemporaneidad.':
    'For her, clothing is a tool for exploring personal and collective identity, and her styling plays with the tension between tradition and the contemporary.',
  'Ha hecho el estilismo de editoriales para <strong>Harper’s Bazaar México</strong> y <strong>MEOW Magazine</strong>, de la actriz <strong>Mabel Cadena</strong> y de comerciales para <strong>Coca-Cola</strong> y <strong>KFC</strong> con Alina Montero.':
    'She has styled editorials for <strong>Harper’s Bazaar México</strong> and <strong>MEOW Magazine</strong>, the actress <strong>Mabel Cadena</strong>, and commercials for <strong>Coca-Cola</strong> and <strong>KFC</strong> with Alina Montero.',
  'Trabaja igual de cerca con talento, fotografía y producción, en sets editoriales, campañas y comerciales.':
    'She works just as closely with talent, photography and production, on editorial sets, campaigns and commercials.',
  'Como <strong>Directora de Arte</strong>, Edna da forma a lo que rodea a cada imagen: el set, los objetos, el color y la composición.':
    'As an <strong>Art Director</strong>, Edna shapes everything around each image: the set, the objects, the colour and the composition.',
  'Cada producción es un pequeño mundo: frutas y recetas para el verano de <strong>Steve Madden</strong>, una noche de fiesta con las DJs de <strong>TQM</strong> o los pasos felices de <strong>Skechers</strong>, todo para <strong>MEOW Magazine</strong>.':
    'Each production is a small world: fruit and recipes for <strong>Steve Madden</strong>’s summer, a night out with the DJs of <strong>TQM</strong> or the happy steps of <strong>Skechers</strong>, all for <strong>MEOW Magazine</strong>.',
  'Desde hace unos siete años desarrolla con su estudio creativo <strong>Estrella Cascabel</strong> el contenido visual de <strong>Ben & Frank</strong>.':
    'For about seven years she and her creative studio <strong>Estrella Cascabel</strong> have made the visual content for <strong>Ben &amp; Frank</strong>.',
  'Los colores, los textiles y el arte hecho en México son su mayor referente, en cada set y en cada detalle.':
    'The colours, textiles and art made in Mexico are her greatest reference, in every set and every detail.',
  'Con su estudio de producción visual <strong>Estrella Cascabel</strong>, Edna también produce las sesiones que dirige, como el contenido visual de <strong>Ben & Frank</strong>.':
    'With her visual production studio <strong>Estrella Cascabel</strong>, Edna also produces the shoots she directs, such as the visual content for <strong>Ben &amp; Frank</strong>.',

  /* ------------------------------------------------------------ project */
  'Regresar': 'Back',
  'Cliente:': 'Client:',
  'Créditos': 'Credits',
  'Fotografía:': 'Photography:',
  'Producción:': 'Production:',
  'Siguiente Historias': 'Next Stories',
  'Anterior:': 'Previous:',
  'Siguiente:': 'Next:',
  'MEOW Magazine para Crocs': 'MEOW Magazine for Crocs',
  'MEOW Magazine para Steve Madden': 'MEOW Magazine for Steve Madden',
  'para Steve Madden': 'for Steve Madden',
  '<span class="visually-hidden">Cliente: </span>MEOW Magazine<br>para Steve Madden': '<span class="visually-hidden">Client: </span>MEOW Magazine<br>for Steve Madden',
  'Dirección creativa y de arte para una oda a esos deliciosos pretextos que nos llenan de sabor y vitaminas. Esta STORY para MEOW Magazine fusiona ingredientes y recetas frutales con la colección de bolsos y calzado de Steve Madden para el verano 2025.':
    'Creative and art direction for an ode to those delicious excuses that fill us with flavour and vitamins. This STORY for MEOW Magazine blends fruity ingredients and recipes with Steve Madden’s summer 2025 bags and shoes.',
  'Dirección creativa y de arte para una noche de celebración con la comunidad de DJs TQM como anfitrionas, para MEOW Magazine en colaboración con Steve Madden.':
    'Creative and art direction for a night of celebration hosted by the TQM DJ collective, for MEOW Magazine with Steve Madden.',
  'La fiebre del mundial llegó a MEOW Magazine con esta editorial de moda realizada en colaboración con Steve Madden.':
    'World Cup fever reached MEOW Magazine with this fashion editorial made with Steve Madden.',
  'Nos inspiramos en la nueva campaña de Crocs México, Dark Romance, y en nuestras íconos musicales del rock & roll como Debbie Harris, Joan Jett y Stevie Nicks para dar vida a una versión llena de poder y estilo.':
    'We drew on Crocs México’s new campaign, Dark Romance, and on our rock & roll icons such as Debbie Harris, Joan Jett and Stevie Nicks to bring to life a version full of power and style.',
  'Desde 2024 he estado colaborando con Fábrica Social en la realización de sus campañas. Esta realizada para primavera/verano 2025 en el taller de la ceramista Adriana Diaz de Cossio ha sido de mis favoritas.':
    'Since 2024 I have been working with Fábrica Social on its campaigns. This one, for spring/summer 2025 in the studio of ceramicist Adriana Diaz de Cossio, is one of my favourites.',
  'Estilismo de Moda para la actriz Mabel Cadena en entrevista para MEOW Magazine.':
    'Fashion styling for the actress Mabel Cadena in an interview for MEOW Magazine.',
  'Una historia de Harper’s Bazaar México para su edición de junio/julio 2026 que celebra el fascinante diseño de uñas como un manifiesto de la creatividad.':
    'A story for Harper’s Bazaar México’s June/July 2026 issue that celebrates the fascinating art of nail design as a manifesto of creativity.',
  'Desde hace aproximadamente 7 años he estado colaborando con Ben & Frank, desarrollando a través de mi estudio creativo Estrella Cascabel contenido visual para la marca.':
    'For about 7 years I have been working with Ben & Frank, creating visual content for the brand through my creative studio Estrella Cascabel.',
  'Básicos de México presentó su colección de ropa durante Mexico Fashion Week y fui invitada a colaborar en el fashion styling. El desfile se inspiró en las subculturas mexicanas, tanto en los acentos de los looks como en su banda sonora.':
    'Básicos de México presented its clothing collection at Mexico Fashion Week and I was invited to work on the fashion styling. The show was inspired by Mexican subcultures, in both the accents of the looks and its soundtrack.',

  /* ------------------------------------------------------------ gallery */
  'Galería de imágenes — Edna Pedraza, Directora Creativa y Estilista de Moda en CDMX': 'Image gallery — Edna Pedraza, Creative Director and Fashion Stylist in Mexico City',
  'Galería de imágenes de Edna Pedraza: editoriales, campañas y bodegones de varios proyectos de dirección creativa, estilismo de moda y dirección de arte para MEOW Magazine, Vogue, GQ y más.':
    'Image gallery by Edna Pedraza: editorials, campaigns and still lifes from creative direction, fashion styling and art direction projects for MEOW Magazine, Vogue, GQ and more.',
  'Galería de Imágenes': 'Image Gallery',
  'Galería': 'Gallery',
  'Galería de imágenes': 'Image gallery',
  'Varios Proyectos': 'Various Projects',
  'Fotografías': 'Photographs',
  'Bodegón con una botella de whisky, flores y bebidas, para Vogue': 'Still life with a bottle of whisky, flowers and drinks, for Vogue',
  'Dos amigas con su perro, dentro de un marco en forma de corazón': 'Two friends with their dog, inside a heart-shaped frame',
  'Dos modelos recargadas en una camioneta antigua': 'Two models leaning on a vintage pickup truck',
  'Mesa roja con un teclado, bebidas y botanas, para GQ': 'Red table with a keyboard, drinks and snacks, for GQ',
  'Modelo con corona dorada y camiseta estampada': 'Model in a gold crown and printed T-shirt',
  'Modelo con sombrilla y su perro a la orilla de un lago': 'Model with a parasol and her dog at the edge of a lake',
  'Modelo con suéter azul y bolsa de piel frente a una pared azul y naranja': 'Model in a blue sweater with a leather bag in front of a blue and orange wall',
  'Modelo con tenis Adidas Superstar y pants rojos, vista desde arriba sobre un fondo de grafiti': 'Model in Adidas Superstar sneakers and red track pants, seen from above on a graffiti background',
  'Modelo con trenzas y lentes abre una riñonera': 'Model with braids and glasses opening a belt bag',
  'Modelo con una flor en el pelo muerde un durazno': 'Model with a flower in her hair biting a peach',
  'Modelo con una pierna en alto, recostada en la banca de un vestidor': 'Model lying on a changing-room bench with one leg raised',
  'Modelo con vestido azul en la puerta de un invernadero': 'Model in a blue dress at the door of a greenhouse',
  'Modelo de espaldas caminando entre nopales': 'Model seen from behind walking among nopal cacti',
  'Modelo de espaldas, con trenzas y chamarra de mezclilla, frente a una pared naranja': 'Model seen from behind, with braids and a denim jacket, in front of an orange wall',
  'Modelo envuelta en una manta en una cocina de azulejos verdes': 'Model wrapped in a blanket in a green-tiled kitchen',
  'Retrato de una modelo con gorra rosa y aretes de colores': 'Portrait of a model in a pink cap and colourful earrings',
  'Sandalia rosa sobre frutas y flores, en un fondo morado y verde': 'Pink sandal on fruit and flowers, on a purple and green background',
  'Sandalias junto a una mesa redonda con whisky y velas, para Vogue': 'Sandals beside a round table with whisky and candles, for Vogue',
  'Sandalias sobre una pila de libros, con dados y un resorte de colores': 'Sandals on a stack of books, with dice and a colourful spring toy',
  'Tres modelos con tenis Adidas frente a un muro de grafiti': 'Three models in Adidas sneakers in front of a graffiti wall',

  /* ------------------------------------------------------------ contact */
  'Contacto — Edna Pedraza, Directora Creativa y Estilista de Moda en CDMX': 'Contact — Edna Pedraza, Creative Director and Fashion Stylist in Mexico City',
  'Escríbele a Edna Pedraza, Directora Creativa y Estilista de Moda en CDMX, para campañas, editoriales y producciones: edna.sapi@gmail.com o @ednamiau en Instagram.':
    'Write to Edna Pedraza, Creative Director and Fashion Stylist in Mexico City, about campaigns, editorials and productions: edna.sapi@gmail.com or @ednamiau on Instagram.',

  /* ---------------------------------------------------------------- 404 */
  'Página no encontrada — Edna Pedraza': 'Page not found — Edna Pedraza',
  'La página que buscas no existe. Vuelve al inicio para ver los proyectos de Edna Pedraza.': 'The page you’re looking for doesn’t exist. Go back home to see Edna Pedraza’s projects.',
  'Error 404:': 'Error 404:',
  'No pudimos encontrar esa página': 'We couldn’t find that page',
  'Ir a inicio': 'Go home',

  /* ----------------------------------------------------- privacy notice */
  'Aviso de Privacidad — Edna Pedraza': 'Privacy Notice — Edna Pedraza',
  'Cómo Edna Pedraza trata los datos personales que compartes en ednapedraza.com: formulario de contacto, avisos por correo, cookies y tus derechos ARCO.':
    'How Edna Pedraza handles the personal data you share on ednapedraza.com: the contact form, email alerts, cookies and your ARCO rights.',
  'Tus datos': 'Your data',
  'Con cuidado': 'Handled with care',
  'Última actualización: 8 de diciembre de 2026': 'Last updated: 8 December 2026',
  'Este aviso explica qué datos personales recibo a través de ednapedraza.com, para qué los uso y cómo puedes ejercer tus derechos, conforme a la Ley Federal de Protección de Datos Personales en Posesión de los Particulares.':
    'This notice explains what personal data I receive through ednapedraza.com, what I use it for and how you can exercise your rights, under Mexico’s Federal Law on the Protection of Personal Data Held by Private Parties (LFPDPPP).',
  '1. Quién es responsable de tus datos': '1. Who is responsible for your data',
  'Edna Pedraza, directora creativa y estilista de moda en Ciudad de México, México, es responsable del tratamiento de tus datos personales.':
    'Edna Pedraza, creative director and fashion stylist in Mexico City, Mexico, is responsible for processing your personal data.',
  'Para cualquier tema de privacidad, escríbeme a <a href="mailto:edna.sapi@gmail.com">edna.sapi@gmail.com</a>.':
    'For any privacy matter, write to me at <a href="mailto:edna.sapi@gmail.com">edna.sapi@gmail.com</a>.',
  '2. Qué datos recibo': '2. What data I receive',
  '<strong>Formulario de contacto:</strong> tu nombre, tu correo electrónico y el mensaje que escribas.':
    '<strong>Contact form:</strong> your name, your email address and the message you write.',
  '<strong>Avisos por correo:</strong> si te registras para saber cuándo abre la tienda, tu correo electrónico y la fecha de registro.':
    '<strong>Email alerts:</strong> if you sign up to hear when the shop opens, your email address and the date you signed up.',
  '<strong>Datos técnicos:</strong> al visitar el sitio, el servidor recibe tu dirección IP y datos de tu navegador. Se usan solo para entregar las páginas, limitar el envío de mensajes y detectar spam.':
    '<strong>Technical data:</strong> when you visit the site, the server receives your IP address and details about your browser. They are used only to deliver the pages, limit how many messages can be sent and detect spam.',
  'No pido ni trato datos personales sensibles. Te pido que no los incluyas en tus mensajes.': 'I don’t ask for or process sensitive personal data. Please don’t include any in your messages.',
  '3. Para qué los uso': '3. What I use it for',
  'Uso tus datos solo para estas finalidades, que son necesarias para atender lo que me pides:': 'I use your data only for these purposes, which are needed to handle what you ask me for:',
  'Responder tus mensajes, preparar cotizaciones y dar seguimiento a proyectos que me propongas.': 'Answering your messages, preparing quotes and following up on projects you propose.',
  'Avisarte por correo cuando abra la tienda, si te registraste para ello.': 'Letting you know by email when the shop opens, if you signed up for it.',
  'Proteger el sitio y el formulario contra spam y abusos.': 'Protecting the site and the form against spam and abuse.',
  'No uso tus datos para publicidad, no hago perfiles y no los vendo.': 'I don’t use your data for advertising, I don’t build profiles and I don’t sell it.',
  '4. Con quién se comparten': '4. Who it is shared with',
  'No comparto tus datos con terceros para sus propios fines. Para que el sitio funcione, estos proveedores los tratan por mi cuenta y bajo mis instrucciones:':
    'I don’t share your data with third parties for their own purposes. To make the site work, these providers process it on my behalf and under my instructions:',
  '<strong>Cloudflare, Inc.</strong> aloja el sitio, reenvía los mensajes del formulario a mi correo, guarda la lista de avisos y revisa que quien escribe no sea un robot (Cloudflare Turnstile).':
    '<strong>Cloudflare, Inc.</strong> hosts the site, forwards form messages to my inbox, stores the alert list and checks that whoever writes isn’t a robot (Cloudflare Turnstile).',
  '<strong>Google LLC</strong> (Gmail) es donde recibo y guardo los mensajes del formulario.':
    '<strong>Google LLC</strong> (Gmail) is where I receive and keep form messages.',
  'Sus servidores pueden estar fuera de México, por ejemplo en Estados Unidos. Solo compartiría tus datos con una autoridad si la ley me obliga a hacerlo.':
    'Their servers may be outside Mexico, for example in the United States. I would only share your data with an authority if the law requires me to.',
  '5. Cuánto tiempo los guardo': '5. How long I keep it',
  'Guardo los mensajes del formulario solo mientras sean necesarios para nuestra conversación o colaboración.': 'I keep form messages only for as long as they are needed for our conversation or collaboration.',
  'Tu correo de la lista de avisos se borra cuando ya no quieras recibirlos o cuando deje de usar la lista.':
    'Your email on the alert list is deleted when you no longer want alerts or when I stop using the list.',
  '6. Cookies y almacenamiento local': '6. Cookies and local storage',
  'Este sitio no usa cookies de publicidad ni de seguimiento. Guarda en tu navegador una sola preferencia: que ya cerraste o aceptaste el aviso de cookies, para no volver a mostrarlo.':
    'This site doesn’t use advertising or tracking cookies. It saves a single preference in your browser: that you closed or accepted the cookie notice, so it isn’t shown again.',
  'Cloudflare puede usar cookies técnicas, estrictamente necesarias, para la seguridad del sitio y la verificación contra spam. Puedes borrar o bloquear las cookies desde la configuración de tu navegador; el sitio seguirá funcionando.':
    'Cloudflare may use strictly necessary technical cookies for site security and the spam check. You can delete or block cookies in your browser settings; the site will keep working.',
  '7. Tus derechos ARCO': '7. Your ARCO rights',
  'Tienes derecho a acceder a tus datos, rectificarlos, cancelarlos u oponerte a su uso (derechos ARCO), así como a revocar tu consentimiento o limitar el uso de tus datos.':
    'You have the right to access, rectify or cancel your data, or to object to its use (known in Mexico as ARCO rights), and to withdraw your consent or limit how your data is used.',
  'Para hacerlo, escríbeme a <a href="mailto:edna.sapi@gmail.com">edna.sapi@gmail.com</a> con tu nombre, el correo con el que me contactaste, qué derecho quieres ejercer y sobre qué datos. Si hace falta, te pediré algo que confirme tu identidad.':
    'To do so, write to me at <a href="mailto:edna.sapi@gmail.com">edna.sapi@gmail.com</a> with your name, the email address you contacted me from, which right you want to exercise and for which data. If needed, I’ll ask for something that confirms your identity.',
  'Te responderé en un máximo de 20 días hábiles y, si tu solicitud procede, la haré efectiva dentro de los 15 días hábiles siguientes.':
    'I’ll reply within 20 business days and, if your request is granted, carry it out within the following 15 business days.',
  'Si crees que tus datos no se trataron conforme a la ley, puedes acudir a la Secretaría Anticorrupción y Buen Gobierno, autoridad de protección de datos personales en México.':
    'If you believe your data was not handled lawfully, you can go to the Secretaría Anticorrupción y Buen Gobierno, Mexico’s personal data protection authority.',
  '8. Cambios a este aviso': '8. Changes to this notice',
  'Si este aviso cambia, publicaré la nueva versión en esta página con su fecha de actualización. Si un cambio agrega nuevas finalidades, te pediré tu consentimiento antes de usar tus datos para ellas.':
    'If this notice changes, I’ll publish the new version on this page with its update date. If a change adds new purposes, I’ll ask for your consent before using your data for them.'
};
