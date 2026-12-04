// Genera las páginas de listado con URL propia:
//   - comprar.html                (todas las propiedades en venta)
//   - comprar/piso.html, comprar/terreno.html, etc. (una por cada tipo)
//
// Igual que generate-property-pages.mjs: parte del index.html real de la web
// (mismo header, footer, estilos...) y solo cambia el <title>/<meta description>
// e inyecta una variable que la propia web detecta al cargar para abrir
// directamente el listado correspondiente (con su filtro de tipo, si aplica).
//
// Se ejecuta DESPUÉS de sync-inmoweb.mjs, desde la raíz del repositorio.
import fs from 'fs';
import path from 'path';

const INDEX_FILE = 'index.html';
const SITE_URL = 'https://www.oceanimmocosta.com';

function jsonLd(obj) {
  return `<script type="application/ld+json">${JSON.stringify(obj)}</script>`;
}
function breadcrumbLd(items) {
  return jsonLd({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem', position: i + 1, name: it.name, ...(it.url ? { item: it.url } : {}),
    })),
  });
}


// Mismos valores de "tipo" que usa el desplegable de Comprar en el propio index.html
// (data-filter-tipo). Si añades un tipo nuevo ahí, añádelo aquí también.
const TIPOS = [
  { slug: 'piso', tipoFilter: 'Piso', label: 'Pisos' },
  { slug: 'atico', tipoFilter: 'Ático', label: 'Áticos' },
  { slug: 'duplex', tipoFilter: 'Dúplex', label: 'Dúplex' },
  { slug: 'estudio', tipoFilter: 'Estudio', label: 'Estudios' },
  { slug: 'casa', tipoFilter: 'Casa / Chalet,Casa adosada', label: 'Casas y chalets' },
  { slug: 'terreno', tipoFilter: 'Finca rústica,Solar Urbano', label: 'Terrenos' },
  { slug: 'garaje', tipoFilter: 'Garaje / Parking', label: 'Garajes y parkings' },
  { slug: 'local', tipoFilter: 'Local Comercial', label: 'Locales comerciales' },
];

// Servicios con página propia dentro de servicios/<slug>.html. Cada uno necesita
// tener su subpágina ya escrita en index.html con id="page-servicio-<slug>".
const SERVICIOS = [
  {
    slug: 'certificado-energetico',
    label: 'Certificado energético',
    titulo: 'Certificado energético en Roses y Costa Brava',
    descripcion: 'Gestionamos el certificado de eficiencia energética de tu vivienda en Roses y la Costa Brava: visita técnica, registro en el ICAEN y entrega del documento.',
  },
  {
    slug: 'nie',
    label: 'Gestión del NIE',
    titulo: 'Gestión del NIE en Roses y Costa Brava',
    descripcion: 'Te acompañamos en todo el trámite del NIE en Roses y la Costa Brava, paso imprescindible para comprar, trabajar o instalarte en España.',
  },
  {
    slug: 'cedula-habitabilidad',
    label: 'Cédula de habitabilidad',
    titulo: 'Cédula de habitabilidad en Roses y Costa Brava',
    descripcion: 'Gestionamos la cédula de habitabilidad de tu vivienda en Roses y la Costa Brava, documento clave para vender, alquilar o dar de alta los suministros.',
  },
  {
    slug: 'valoracion-gratuita',
    label: 'Valoración gratuita',
    titulo: 'Valoración gratuita de tu vivienda en Roses',
    descripcion: 'Valoración gratuita y sin compromiso de tu propiedad en Roses y la Costa Brava, basada en ventas reales recientes de la zona.',
  },
  {
    slug: 'seguros-hogar',
    label: 'Seguros',
    titulo: 'Seguros en Roses: hogar, vida, coche y más',
    descripcion: 'Te ayudamos a contratar cualquier tipo de seguro en Roses y la Costa Brava: hogar, vida, comunidad, coche, salud y decesos, con las mejores condiciones.',
  },
  {
    slug: 'hipotecas',
    label: 'Hipotecas',
    titulo: 'Hipotecas en Roses y Costa Brava, hasta el 100%',
    descripcion: 'Hipotecas en Roses y la Costa Brava, para residentes y extranjeros. Asesoramiento financiero y broker hipotecario, incluida la hipoteca joven al 100%.',
  },
];

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Etiquetas de vista previa (WhatsApp, redes) y canonical propias de cada página.
function ogTags(titulo, descripcion, rutaUrl) {
  const url = `${SITE_URL}${rutaUrl}`;
  return [
    `<link rel="canonical" href="${url}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="Ocean Immo">`,
    `<meta property="og:title" content="${esc(titulo)} · Ocean Immo">`,
    `<meta property="og:description" content="${esc(descripcion)}">`,
    `<meta property="og:image" content="${SITE_URL}/og-image.jpg">`,
    `<meta property="og:url" content="${url}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
  ].join('\n');
}

function main() {
  let indexHtml = fs.readFileSync(INDEX_FILE, 'utf8');
  // Quitamos las etiquetas de vista previa de la portada (<!--og-home-->): cada página genera las suyas.
  indexHtml = indexHtml.replace(/<!--og-home-->[\s\S]*?<!--\/og-home-->\n?/, '');

  const tituloOriginalMatch = indexHtml.match(/<title>[^<]*<\/title>/);
  const descOriginalMatch = indexHtml.match(/<meta name="description" content="[^"]*">/);
  if (!tituloOriginalMatch || !descOriginalMatch) {
    throw new Error(
      'No se ha encontrado el <title> o el <meta name="description"> originales en index.html. ' +
      'Puede que la cabecera del archivo haya cambiado: revisa este script antes de continuar.'
    );
  }

  // Página /servicios.html (sin filtro), al mismo nivel que index.html.
  {
    const titulo = 'Servicios inmobiliarios en Roses: NIE y cédula';
    const descripcion = 'Valoración gratuita, NIE, cédula de habitabilidad, certificado energético, seguros e hipotecas en Roses y la Costa Brava. Te acompañamos.';
    let pagina = indexHtml;
    pagina = pagina.replace(tituloOriginalMatch[0], `<title>${esc(titulo)} · Ocean Immo</title>`);
    pagina = pagina.replace(descOriginalMatch[0], `<meta name="description" content="${esc(descripcion)}">`);
    pagina = pagina.replace(`<meta name="description" content="${esc(descripcion)}">`, `<meta name="description" content="${esc(descripcion)}">\n${ogTags(titulo, descripcion, '/servicios.html')}`);
    pagina = pagina.replace(
      '</head>',
      `<script>window.__OPEN_PAGE=${JSON.stringify('servicios')};</script>\n` +
      `<style id="oc-preload">#home{display:none}#page-servicios{display:block}</style>\n</head>`
    );
    const bc = breadcrumbLd([
      { name: 'Inicio', url: `${SITE_URL}/` },
      { name: 'Servicios' },
    ]);
    pagina = pagina.replace('</head>', `${bc}\n</head>`);
    fs.writeFileSync('servicios.html', pagina);
  }

  // Páginas legales con URL propia (/aviso-legal.html, /privacidad.html, /cookies.html), junto a index.html.
  const LEGALES = [
    { archivo: 'aviso-legal.html', pagina: 'legal', titulo: 'Aviso legal', descripcion: 'Aviso legal de Ocean Immo, agencia inmobiliaria en Roses (Costa Brava): datos del titular, condiciones de uso y propiedad intelectual.' },
    { archivo: 'privacidad.html', pagina: 'privacidad', titulo: 'Política de privacidad', descripcion: 'Política de privacidad de Ocean Immo: qué datos personales tratamos, para qué y cómo puedes ejercer tus derechos.' },
    { archivo: 'cookies.html', pagina: 'cookies', titulo: 'Política de cookies', descripcion: 'Política de cookies de Ocean Immo: qué cookies utiliza la web y cómo configurarlas o rechazarlas.' },
  ];
  for (const l of LEGALES) {
    let pagina = indexHtml;
    pagina = pagina.replace(tituloOriginalMatch[0], `<title>${esc(l.titulo)} · Ocean Immo</title>`);
    pagina = pagina.replace(descOriginalMatch[0], `<meta name="description" content="${esc(l.descripcion)}">`);
    pagina = pagina.replace(`<meta name="description" content="${esc(l.descripcion)}">`, `<meta name="description" content="${esc(l.descripcion)}">\n${ogTags(l.titulo, l.descripcion, '/' + l.archivo)}`);
    pagina = pagina.replace(
      '</head>',
      `<script>window.__OPEN_PAGE=${JSON.stringify(l.pagina)};</script>\n` +
      `<style id="oc-preload">#home{display:none}#page-${l.pagina}{display:block}</style>\n</head>`
    );
    const bc = breadcrumbLd([
      { name: 'Inicio', url: `${SITE_URL}/` },
      { name: l.titulo },
    ]);
    pagina = pagina.replace('</head>', `${bc}\n</head>`);
    fs.writeFileSync(l.archivo, pagina);
  }
  console.log(`Generadas ${LEGALES.length} páginas legales en la raíz`);

  // Página /comprar.html (sin filtro de tipo), al mismo nivel que index.html.
  {
    const titulo = 'Propiedades en venta en Roses y Costa Brava';
    const descripcion = 'Pisos, casas, terrenos y locales en venta en Roses y la Costa Brava. Cartera actualizada a diario, con atención en español, catalán, francés e inglés.';
    let pagina = indexHtml;
    pagina = pagina.replace(tituloOriginalMatch[0], `<title>${esc(titulo)} · Ocean Immo</title>`);
    pagina = pagina.replace('<h2 class="pg-title">Propiedades en venta</h2>', `<h2 class="pg-title">${esc(titulo)}</h2>`);
    pagina = pagina.replace(descOriginalMatch[0], `<meta name="description" content="${esc(descripcion)}">`);
    pagina = pagina.replace(`<meta name="description" content="${esc(descripcion)}">`, `<meta name="description" content="${esc(descripcion)}">\n${ogTags(titulo, descripcion, '/comprar.html')}`);
    pagina = pagina.replace(
      '</head>',
      `<script>window.__OPEN_PAGE=${JSON.stringify('comprar')};</script>\n` +
      `<style id="oc-preload">#home{display:none}#page-comprar{display:block}</style>\n</head>`
    );
    const bc = breadcrumbLd([
      { name: 'Inicio', url: `${SITE_URL}/` },
      { name: 'Comprar' },
    ]);
    pagina = pagina.replace('</head>', `${bc}\n</head>`);
    fs.writeFileSync('comprar.html', pagina);
  }

  // Páginas /comprar/<tipo>.html, un nivel más adentro: hay que subir las rutas
  // relativas del propio index.html (properties.json, etc.) un nivel, igual que
  // hacemos en generate-property-pages.mjs para propiedades/.
  fs.mkdirSync('comprar', { recursive: true });
  for (const t of TIPOS) {
    const titulo = `${t.label} en venta en Roses y Costa Brava`;
    const descripcion = `${t.label} en venta en Roses y alrededores (Costa Brava). Cartera actualizada a diario por Ocean Immo, con atención en cuatro idiomas.`;
    let pagina = indexHtml;
    pagina = pagina.replace(tituloOriginalMatch[0], `<title>${esc((titulo + ' · Ocean Immo').length <= 60 ? titulo + ' · Ocean Immo' : titulo)}</title>`);
    pagina = pagina.replace('<h2 class="pg-title">Propiedades en venta</h2>', `<h2 class="pg-title">${esc(titulo)}</h2>`);
    pagina = pagina.replace(descOriginalMatch[0], `<meta name="description" content="${esc(descripcion)}">`);
    pagina = pagina.replace(`<meta name="description" content="${esc(descripcion)}">`, `<meta name="description" content="${esc(descripcion)}">\n${ogTags(titulo, descripcion, `/comprar/${t.slug}.html`)}`);
    pagina = pagina.replace(
      '</head>',
      `<script>window.__OPEN_PAGE=${JSON.stringify('comprar')};window.__OPEN_TIPO_FILTER=${JSON.stringify(t.tipoFilter)};</script>\n` +
      `<style id="oc-preload">#home{display:none}#page-comprar{display:block}</style>\n</head>`
    );
    const bc = breadcrumbLd([
      { name: 'Inicio', url: `${SITE_URL}/` },
      { name: 'Comprar', url: `${SITE_URL}/comprar.html` },
      { name: t.label },
    ]);
    pagina = pagina.replace('</head>', `${bc}\n</head>`);
    pagina = pagina.replace(/(["'(])\.\//g, '$1../');
    fs.writeFileSync(path.join('comprar', `${t.slug}.html`), pagina);
  }

  console.log(`Generadas comprar.html y ${TIPOS.length} páginas por tipo en comprar/`);

  // Páginas /servicios/<slug>.html, un nivel más adentro que servicios.html.
  fs.mkdirSync('servicios', { recursive: true });
  for (const s of SERVICIOS) {
    let pagina = indexHtml;
    pagina = pagina.replace(tituloOriginalMatch[0], `<title>${esc(s.titulo)} · Ocean Immo</title>`);
    pagina = pagina.replace(descOriginalMatch[0], `<meta name="description" content="${esc(s.descripcion)}">`);
    pagina = pagina.replace(`<meta name="description" content="${esc(s.descripcion)}">`, `<meta name="description" content="${esc(s.descripcion)}">\n${ogTags(s.titulo, s.descripcion, `/servicios/${s.slug}.html`)}`);
    pagina = pagina.replace(
      '</head>',
      `<script>window.__OPEN_PAGE=${JSON.stringify('servicio-' + s.slug)};</script>\n` +
      `<style id="oc-preload">#home{display:none}#page-servicio-${s.slug}{display:block}</style>\n</head>`
    );
    const bc = breadcrumbLd([
      { name: 'Inicio', url: `${SITE_URL}/` },
      { name: 'Servicios', url: `${SITE_URL}/servicios.html` },
      { name: s.label },
    ]);
    pagina = pagina.replace('</head>', `${bc}\n</head>`);
    pagina = pagina.replace(/(["'(])\.\//g, '$1../');
    fs.writeFileSync(path.join('servicios', `${s.slug}.html`), pagina);
  }
  console.log(`Generadas ${SERVICIOS.length} páginas de servicio en servicios/`);
}

main();
