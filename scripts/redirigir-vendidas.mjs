// Propiedades vendidas hace más de 3 meses: su ficha (propiedades/REF.html) pasa a ser una página
// que redirige a la zona de la propiedad (o, si no hay página de esa zona, a su tipo: pisos, casas, terrenos...).
// GitHub Pages no puede hacer una redirección 301 de servidor, así que se usa la redirección que
// entienden Google y los navegadores: <meta refresh> inmediato + canonical hacia la página de destino.
// Estas páginas llevan la marca <!--oc-redirect--> y NO salen en el sitemap.
// Se ejecuta DESPUÉS de generar las fichas y las zonas, y ANTES del sitemap.
import fs from 'node:fs';

const SITE_URL = 'https://www.oceanimmocosta.com';
const reg = fs.existsSync('vendidas.json') ? JSON.parse(fs.readFileSync('vendidas.json', 'utf8')) : {};
const feed = JSON.parse(fs.readFileSync('properties.json', 'utf8')).propiedades || [];
const slugRef = (r) => String(r || '').replace(/[^a-zA-Z0-9_-]/g, '');
const enFeed = new Set(feed.map((p) => slugRef(p.referencia)));
const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim().replace(/margarita/g, 'margarida');

const ZONAS = { 'santa-margarida': 'Santa Margarida', empuriabrava: 'Empuriabrava', roses: 'Roses' };
function zonaSlug(v) {
  const z = norm(v.zona), pob = norm(v.poblacion);
  if (z.includes('margarida') || pob.includes('margarida')) return 'santa-margarida';
  if (z.includes('empuriabrava') || pob.includes('empuriabrava')) return 'empuriabrava';
  if (pob === 'roses' || z === 'roses') return 'roses';
  return null;
}
function tipoSlug(t) {
  t = norm(t);
  if (t.includes('piso')) return ['piso', 'Pisos'];
  if (t.includes('atico')) return ['atico', 'Áticos'];
  if (t.includes('duplex')) return ['duplex', 'Dúplex'];
  if (t.includes('estudio')) return ['estudio', 'Estudios'];
  if (t.includes('casa') || t.includes('chalet')) return ['casa', 'Casas y chalets'];
  if (/finca|solar|rustica|urbano|terreno/.test(t)) return ['terreno', 'Terrenos'];
  if (t.includes('garaje') || t.includes('parking')) return ['garaje', 'Garajes y parkings'];
  if (t.includes('local')) return ['local', 'Locales comerciales'];
  return null;
}
function destino(v) {
  const z = zonaSlug(v);
  if (z && fs.existsSync(`zonas/${z}.html`)) return { url: `/zonas/${z}.html`, texto: `Ver las propiedades en ${ZONAS[z]}` };
  const t = tipoSlug(v.tipo);
  if (t && fs.existsSync(`comprar/${t[0]}.html`)) return { url: `/comprar/${t[0]}.html`, texto: `Ver ${t[1].toLowerCase()} en venta` };
  return { url: '/comprar.html', texto: 'Ver todas las propiedades en venta' };
}

// Fichas en cada idioma: mismas reglas, pero la redirección va a la zona (o a Comprar) de ese idioma.
const SEG = { es: 'propiedades', ca: 'propietats', en: 'properties', fr: 'biens' };
const TXT = {
  es: { titulo: 'Propiedad vendida', cuerpo: (ref) => `Esta propiedad (Ref. ${ref}) ya se ha vendido.`, zona: (z) => `Ver las propiedades en ${z}`, todas: 'Ver todas las propiedades en venta' },
  ca: { titulo: 'Propietat venuda', cuerpo: (ref) => `Aquesta propietat (Ref. ${ref}) ja s'ha venut.`, zona: (z) => `Veure les propietats a ${z}`, todas: 'Veure totes les propietats en venda' },
  en: { titulo: 'Property sold', cuerpo: (ref) => `This property (Ref. ${ref}) has been sold.`, zona: (z) => `See properties in ${z}`, todas: 'See all properties for sale' },
  fr: { titulo: 'Bien vendu', cuerpo: (ref) => `Ce bien (Réf. ${ref}) a été vendu.`, zona: (z) => `Voir les biens à ${z}`, todas: 'Voir tous les biens à vendre' },
};
function destinoL(v, lang) {
  if (lang === 'es') { const d = destino(v); return { url: d.url, texto: d.texto }; }
  const z = zonaSlug(v);
  if (z && fs.existsSync(`${lang}/zonas/${z}.html`)) return { url: `/${lang}/zonas/${z}.html`, texto: TXT[lang].zona(ZONAS[z]) };
  return { url: `/${lang}/comprar.html`, texto: TXT[lang].todas };
}

let n = 0;
for (const lang of ['es', 'ca', 'en', 'fr']) {
const dirL = lang === 'es' ? 'propiedades' : `${lang}/${SEG[lang]}`;
fs.mkdirSync(dirL, { recursive: true });
for (const [ref, v] of Object.entries(reg)) {
  if (enFeed.has(ref)) continue;                       // todavía tiene su ficha completa (vendida hace menos de 3 meses)
  const d = destinoL(v, lang);
  const abs = SITE_URL + d.url;
  const pagina = `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${TXT[lang].titulo} · Ocean Immo</title>
<link rel="canonical" href="${abs}">
<meta http-equiv="refresh" content="0; url=${d.url}">
<script>location.replace(${JSON.stringify(d.url)});</script>
</head>
<body>
<!--oc-redirect-->
<p>${TXT[lang].cuerpo(ref)} <a href="${d.url}">${d.texto}</a>.</p>
</body>
</html>
`;
  fs.writeFileSync(`${dirL}/${ref}.html`, pagina);
  n++;
}
}
console.log(`Vendidas con más de 3 meses: ${n} páginas de redirección en propiedades/`);
