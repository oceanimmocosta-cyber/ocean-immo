// Genera sitemap.xml con todas las páginas HTML públicas del sitio.
// Se ejecuta DESPUÉS de sync-inmoweb.mjs, generate-property-pages.mjs y
// generate-listing-pages.mjs, desde la raíz del repositorio.
import fs from 'fs';
import path from 'path';
import crypto from 'node:crypto';

const SITE_URL = 'https://www.oceanimmocosta.com';
// Solo se incluyen las páginas públicas de la web. Cualquier otro .html del
// repositorio (herramientas internas, pruebas...) queda fuera del sitemap.
const PAGINAS_RAIZ = new Set(['index.html', 'comprar.html', 'servicios.html']);
const CARPETAS_PUBLICAS = ['comprar', 'servicios', 'propiedades', 'zonas'];
// Versiones por idioma de la portada y de Comprar (las genera generate-language-pages.mjs).
const IDIOMAS = ['ca', 'en', 'fr'];
const PAGINAS_IDIOMA = ['index.html', 'comprar.html', 'servicios.html'];
// Fichas por idioma: propiedades/REF.html, ca/propietats/REF.html, en/properties/REF.html, fr/biens/REF.html
const SEG = { ca: 'propietats', en: 'properties', fr: 'biens' };

function listarHtml(carpeta) {
  if (!fs.existsSync(carpeta)) return [];
  return fs.readdirSync(carpeta)
    .filter((f) => f.endsWith('.html'))
    .map((f) => `${carpeta}/${f}`);
}

function buscarHtml() {
  const rutas = [...PAGINAS_RAIZ].filter((f) => fs.existsSync(f));
  for (const c of CARPETAS_PUBLICAS) rutas.push(...listarHtml(c));
  for (const l of IDIOMAS) for (const f of PAGINAS_IDIOMA) if (fs.existsSync(`${l}/${f}`)) rutas.push(`${l}/${f}`);
  // Páginas de zona en cada idioma: ca/zonas/x.html, en/zonas/x.html, fr/zonas/x.html
  for (const l of IDIOMAS) rutas.push(...listarHtml(`${l}/zonas`));
  // Servicios por idioma: ca/servicios/<slug>.html (ca/servicios.html ya entra con PAGINAS_IDIOMA)
  for (const l of IDIOMAS) rutas.push(...listarHtml(`${l}/servicios`));
  // Páginas por tipo en cada idioma: ca/comprar/piso.html...
  for (const l of IDIOMAS) rutas.push(...listarHtml(`${l}/comprar`));
  for (const l of IDIOMAS) rutas.push(...listarHtml(`${l}/${SEG[l]}`));
  // Las páginas marcadas "noindex" (p. ej. propiedades vendidas) no deben estar en el sitemap:
  // Google avisa de "Excluida por una etiqueta noindex" si una URL del sitemap no se puede indexar.
  const indexable = (ruta) => {
    const h = fs.readFileSync(ruta, 'utf8');
    return !/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(h) && !h.includes('<!--oc-redirect-->');
  };
  return rutas.filter(indexable).map((ruta) => ({ ruta, mtime: fs.statSync(ruta).mtime }));
}

// Fecha de última modificación REAL: se guarda junto a cada URL (en un comentario del propio sitemap.xml)
// una huella del contenido; solo si la huella cambia respecto al sitemap anterior se pone la fecha de hoy.
const previo = new Map();
if (fs.existsSync('sitemap.xml')) {
  for (const b of fs.readFileSync('sitemap.xml', 'utf8').matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = (b[1].match(/<loc>(.*?)<\/loc>/) || [])[1], lm = (b[1].match(/<lastmod>(.*?)<\/lastmod>/) || [])[1], h = (b[1].match(/<!--h:([0-9a-f]+)-->/) || [])[1];
    if (loc && lm && h) previo.set(loc, { lm, h });
  }
}
const hoy = new Date().toISOString().slice(0, 10);
const huella = (ruta) => crypto.createHash('sha1')
  .update(fs.readFileSync(ruta, 'utf8').replace(/"datePosted":"[^"]*"/g, '').replace(/\?v=\d+/g, ''))
  .digest('hex').slice(0, 10);

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const paginas = buscarHtml().sort((a, b) => a.ruta.localeCompare(b.ruta));

// Dirección pública de una ruta de archivo (index.html -> /, en/index.html -> /en/).
const urlDe = (ruta) => {
  const limpia = ruta.replace(/(^|\/)index\.html$/, '$1');
  return `${SITE_URL}/${limpia.split('/').map(encodeURIComponent).join('/')}`;
};
// Grupos de idiomas: la portada y Comprar existen en español (raíz) y en cada idioma.
const grupoDe = (ruta) => {
  const base = ruta.replace(/^(?:ca|en|fr)\//, '').replace(/^(?:propietats|properties|biens)\//, 'propiedades/');
  if (!PAGINAS_IDIOMA.includes(base) && !base.startsWith('zonas/') && !base.startsWith('servicios/') && !base.startsWith('propiedades/')) return null;
  const versiones = [['es', base]];
  const enIdioma = (l) => (base.startsWith('propiedades/') ? `${l}/${SEG[l]}/${base.slice('propiedades/'.length)}` : `${l}/${base}`);
  for (const l of IDIOMAS) if (fs.existsSync(enIdioma(l))) versiones.push([l, enIdioma(l)]);
  return versiones.length > 1 ? versiones : null;
};

const urls = paginas.map((p) => {
  const base = p.ruta.replace(/^(?:ca|en|fr)\//, '').replace(/^(?:propietats|properties|biens)\//, 'propiedades/');
  const esInicio = base === 'index.html';
  const loc = urlDe(p.ruta);
  const prioridad = esInicio ? '1.0' : base.startsWith('propiedades/') ? '0.7' : '0.8';
  const grupo = grupoDe(p.ruta);
  const alternos = grupo
    ? grupo.map(([l, r]) => `\n    <xhtml:link rel="alternate" hreflang="${l}" href="${esc(urlDe(r))}"/>`).join('') +
      `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${esc(urlDe(grupo[0][1]))}"/>`
    : '';
  const h = huella(p.ruta), ant = previo.get(esc(loc));
  const lastmod = ant && ant.h === h ? ant.lm : hoy;
  return `  <url>\n    <loc>${esc(loc)}</loc>${alternos}\n    <lastmod>${lastmod}</lastmod><!--h:${h}-->\n    <priority>${prioridad}</priority>\n  </url>`;
});

fs.writeFileSync('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`);
console.log(`sitemap.xml generado con ${urls.length} páginas`);
