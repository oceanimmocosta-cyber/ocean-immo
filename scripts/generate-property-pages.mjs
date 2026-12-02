// Genera una página HTML por cada propiedad (propiedades/<referencia>.html) que es
// EXACTAMENTE el mismo index.html de la web (mismo header, footer, estilos, JS...),
// solo que:
//   1) lleva las etiquetas <title>/<meta description>/Open Graph propias de esa
//      propiedad (para SEO y para que la vista previa de WhatsApp/redes muestre
//      foto, título y precio correctos), y
//   2) al cargar, se abre automáticamente en la ficha de detalle de esa propiedad
//      (usando el mismo mecanismo openProperty()/fillFromCard() de la propia web).
//
// Se ejecuta DESPUÉS de sync-inmoweb.mjs en el mismo workflow de GitHub Actions,
// y debe ejecutarse desde la raíz del repositorio (donde está index.html).
import fs from 'fs';
import path from 'path';

const SITE_URL = 'https://www.oceanimmocosta.com';
const OUT_DIR = 'propiedades';
const INDEX_FILE = 'index.html';

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function limpiarTexto(s) {
  if (!s) return '';
  return String(s).replace(/&#13;/g, '\n').replace(/\[iw\]/gi, '').trim();
}

function fmtNum(n) { return String(Math.round(Number(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

function fmtPrecio(n) {
  const num = typeof n === 'string' ? parseFloat(n.replace(/[^\d.,-]/g, '').replace(',', '.')) : n;
  if (isNaN(num)) return String(n ?? '');
  return fmtNum(Math.round(num)) + ' €';
}

function slugRef(ref) {
  return String(ref || '').replace(/[^a-zA-Z0-9_-]/g, '');
}

// Agrupa el tipo de propiedad tal como lo manda Inmoweb en uno de los 8 "cajones"
// que ya usamos en el menú Comprar, solo para poder construir la miga de pan.
function tipoBreadcrumb(pTipo) {
  const t = (pTipo || '').toLowerCase();
  if (t.includes('piso')) return { slug: 'piso', label: 'Pisos' };
  if (t.includes('ático') || t.includes('atico')) return { slug: 'atico', label: 'Áticos' };
  if (t.includes('dúplex') || t.includes('duplex')) return { slug: 'duplex', label: 'Dúplex' };
  if (t.includes('estudio')) return { slug: 'estudio', label: 'Estudios' };
  if (t.includes('casa') || t.includes('chalet')) return { slug: 'casa', label: 'Casas y chalets' };
  if (t.includes('finca') || t.includes('solar') || t.includes('rústica') || t.includes('rustica') || t.includes('urbano')) return { slug: 'terreno', label: 'Terrenos' };
  if (t.includes('garaje') || t.includes('parking')) return { slug: 'garaje', label: 'Garajes y parkings' };
  if (t.includes('local')) return { slug: 'local', label: 'Locales comerciales' };
  return null;
}

function precioNumerico(n) {
  const num = typeof n === 'string' ? parseFloat(n.replace(/[^\d.,-]/g, '').replace(',', '.')) : n;
  return isNaN(num) ? null : Math.round(num);
}


// ---------- Textos SEO de la ficha (plan SEO, Fase 2) ----------
const TIPO_NOMBRE = {
  'piso': 'Piso', 'ático': 'Ático', 'atico': 'Ático', 'dúplex': 'Dúplex', 'duplex': 'Dúplex',
  'estudio': 'Estudio', 'casa / chalet': 'Casa', 'casa adosada': 'Casa adosada',
  'solar urbano': 'Terreno edificable', 'finca rústica': 'Terreno rústico', 'finca rustica': 'Terreno rústico',
  'garaje / parking': 'Plaza de parking', 'local comercial': 'Local comercial',
};
function nombreTipo(t) {
  const k = String(t || '').trim().toLowerCase();
  return TIPO_NOMBRE[k] || (k ? k.charAt(0).toUpperCase() + k.slice(1) : 'Propiedad');
}
// Barrios conocidos de Roses (Inmoweb los escribe de varias formas)
const BARRIOS = { 'santa margarita': 'Santa Margarida', 'santa margarida': 'Santa Margarida', 'mas mates': 'Mas Matas', 'mas matas': 'Mas Matas', 'puig rom': 'Puig Rom', 'mas oliva': 'Mas Oliva' };
const POBLACIONES = { 'palau-saverdera': 'Palau-saverdera', 'sant marti de llémena': 'Sant Martí de Llémena', 'sant martí de llémana': 'Sant Martí de Llémena', 'pedret i marzà': 'Pedret i Marzà' };
function limpiaLugar(s) { return String(s || '').trim(); }
function lugares(p) {
  const pob0 = limpiaLugar(p.poblacion);
  let pob = POBLACIONES[pob0.toLowerCase()] || pob0 || 'Roses';
  const z0 = limpiaLugar(p.zona);
  let barrio = BARRIOS[z0.toLowerCase()] || '';
  if (BARRIOS[pob.toLowerCase()]) { barrio = barrio || BARRIOS[pob.toLowerCase()]; pob = 'Roses'; }
  return { pob, barrio };
}
function comarca(pob) { return /llémena/i.test(pob) ? 'Gironès' : 'Alt Empordà'; }
function esTerreno(t) { return /solar|finca|rústica|rustica|terreno/i.test(t || ''); }
function esGaraje(t) { return /garaje|parking/i.test(t || ''); }

// Corta en el último espacio antes del límite (nunca a media palabra)
function cortar(texto, max) {
  if (texto.length <= max) return texto;
  const t = texto.slice(0, max + 1);
  const i = t.lastIndexOf(' ');
  return (i > 0 ? t.slice(0, i) : t.slice(0, max)).replace(/[\s,;:.\-–]+$/, '');
}

function textosSeo(p) {
  const { pob, barrio } = lugares(p);
  const tipo = nombreTipo(p.tipo);
  const m2 = p.m2 ? Number(p.m2) : null;
  const hab = p.habitaciones ? Number(p.habitaciones) : null;
  const precio = precioNumerico(p.precio) ? fmtPrecio(p.precio) : '';
  const sitioCorto = barrio || pob;                       // Santa Margarida / Roses
  const sitioLargo = barrio ? `${barrio}, ${pob}` : `${pob}, ${comarca(pob)}`;

  // Rasgo clave: m² en terrenos y garajes; habitaciones en viviendas
  let rasgo = '';
  if (m2 && (esTerreno(p.tipo) || esGaraje(p.tipo))) rasgo = `de ${fmtNum(m2)} m²`;
  else if (hab) rasgo = `de ${hab} hab.`;

  // <title> ≤ 60: se van quitando piezas hasta que cabe
  const intentos = [
    `${tipo} ${rasgo} en venta en ${sitioCorto}${precio ? ' · ' + precio : ''}`,
    `${tipo} ${rasgo} en venta en ${sitioCorto}`,
    `${tipo} en venta en ${sitioCorto}${precio ? ' · ' + precio : ''}`,
    `${tipo} en venta en ${sitioCorto}`,
  ].map((x) => x.replace(/\s+/g, ' ').trim());
  const title = intentos.find((x) => x.length <= 60) || cortar(intentos[intentos.length - 1], 60);

  // Descripción ≤ 155: "{Tipo} de {m²} en {Zona}: {frase}. Ref. X. Visita con Ocean Immo."
  const cab = `${tipo}${m2 ? ' de ' + fmtNum(m2) + ' m²' : ''}${hab && !esTerreno(p.tipo) && !esGaraje(p.tipo) ? ' con ' + hab + ' hab.' : ''} en ${sitioLargo}`;
  const cola = ` Ref. ${p.referencia}. Visita con Ocean Immo.`;
  const quitaEmoji = (x) => x.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '').replace(/\s+/g, ' ').trim();
  const resumen = quitaEmoji(limpiarTexto(p.descripcion));
  const primera = (resumen.split(/(?<=[.!?])\s/)[0] || '').replace(/[.!?]+$/, '');
  const rasgos = (p.caracteristicas || []).filter((c) => c && c.length < 28 && !/[(]/.test(c)).slice(0, 2).join(', ').toLowerCase();
  const hueco = 155 - cab.length - 2 - cola.length;           // 2 = ": " y "."
  let medio = '';
  if (rasgos && rasgos.length <= hueco) medio = rasgos.charAt(0).toUpperCase() + rasgos.slice(1);
  else if (primera && primera.length <= hueco && primera.length > 25) medio = primera;
  let desc = medio ? `${cab}: ${medio}.${cola}` : `${cab}.${cola}`;
  if (desc.length > 155) desc = `${cab}.${cola}`;

  const h1 = limpiarTexto(p.titulo) || `${tipo} en venta en ${sitioLargo}`;
  const alt = `${tipo} en ${sitioLargo.split(',')[0]}${barrio ? ', ' + pob : ''}`;
  return { title, desc, h1, alt };
}


// "Datos principales" (texto visible) y descripción de la ficha, en castellano.
// El JS de la web los vuelve a pintar igual al cargar; aquí se escriben para que se vean sin ejecutar nada.
const fmtMiles = (n) => String(Math.round(Number(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
function datosPrincipales(p) {
  const suelo = /solar|finca|garaje|parking|terreno/i.test(p.tipo || '');
  const m2 = Number(p.m2) || 0, parc = Number(p.m2Parcela) || 0, hab = Number(p.habitaciones) || 0, ban = Number(p.banos) || 0;
  const anio = String(p.anioConstruccion || '').trim();
  const cl = String(p.certConsumoLetra || '').toUpperCase(), el = String(p.certEmisionesLetra || '').toUpperCase();
  const ok = (x) => /^[A-G]$/.test(x);
  const f = [];
  if (m2 > 0) f.push([suelo ? 'Superficie' : 'Superficie construida', fmtMiles(m2) + ' m²']);
  if (parc > 0) f.push(['Parcela', fmtMiles(parc) + ' m²']);
  if (hab > 0) f.push(['Habitaciones', String(hab)]);
  if (ban > 0) f.push(['Baños', String(ban)]);
  if (/^\d{4}$/.test(anio)) f.push(['Año de construcción', anio]);
  if (ok(cl) || ok(el)) f.push(['Certificado energético', (ok(cl) ? 'Consumo ' + cl : '') + (ok(cl) && ok(el) ? ' · ' : '') + (ok(el) ? 'Emisiones ' + el : '')]);
  return f;
}

function jsonLd(obj) {
  return `<script type="application/ld+json">${JSON.stringify(obj)}</script>`;
}

function main() {
  const raw = JSON.parse(fs.readFileSync('properties.json', 'utf8'));
  const propiedades = raw.propiedades || [];
  let indexHtml = fs.readFileSync(INDEX_FILE, 'utf8');
  // Quitamos las etiquetas de vista previa de la portada (<!--og-home-->): cada página genera las suyas.
  indexHtml = indexHtml.replace(/<!--og-home-->[\s\S]*?<!--\/og-home-->\n?/, '');

  // Localizamos, dentro del index.html real, el <title> y el <meta description>
  // originales para poder sustituirlos por los de cada propiedad.
  const tituloOriginalMatch = indexHtml.match(/<title>[^<]*<\/title>/);
  const descOriginalMatch = indexHtml.match(/<meta name="description" content="[^"]*">/);
  if (!tituloOriginalMatch || !descOriginalMatch) {
    throw new Error(
      'No se ha encontrado el <title> o el <meta name="description"> originales en index.html. ' +
      'Puede que la cabecera del archivo haya cambiado: revisa este script antes de continuar.'
    );
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });

  // Limpia páginas de propiedades que ya no existen en el feed.
  const refsActuales = new Set(propiedades.map((p) => slugRef(p.referencia) + '.html'));
  if (fs.existsSync(OUT_DIR)) {
    for (const f of fs.readdirSync(OUT_DIR)) {
      if (f.endsWith('.html') && !refsActuales.has(f)) {
        fs.unlinkSync(path.join(OUT_DIR, f));
      }
    }
  }

  let generadas = 0;
  for (const p of propiedades) {
    const ref = slugRef(p.referencia);
    if (!ref) continue;

    const seo = textosSeo(p);
    if (p.vendido) seo.title = cortar('Vendida · ' + seo.title.replace(/ · [\d.]+ €$/, '').replace(' en venta en ', ' en '), 60);
    const titulo = esc(seo.title);
    const descripcionLimpia = limpiarTexto(p.descripcion);
    const descripcionCorta = esc(seo.desc);
    const foto = (p.fotos && p.fotos[0]) || '';
    const url = `${SITE_URL}/${OUT_DIR}/${ref}.html`;
    const vendido = !!p.vendido;

    let pagina = indexHtml;

    // 1) Título y descripción propios de la propiedad.
    pagina = pagina.replace(tituloOriginalMatch[0], `<title>${titulo}</title>`);
    pagina = pagina.replace(
      descOriginalMatch[0],
      `<meta name="description" content="${descripcionCorta}">`
    );

    // 2) Etiquetas Open Graph / Twitter Card + canonical + robots, insertadas justo
    //    después del <meta name="description"> ya sustituido.
    const ogTags = [
      `<link rel="canonical" href="${url}">`,
      `<meta property="og:type" content="website">`,
      `<meta property="og:title" content="${titulo}">`,
      `<meta property="og:description" content="${descripcionCorta}">`,
      `<meta property="og:image" content="${esc(foto || SITE_URL + '/og-image.jpg')}">`,
      `<meta property="og:url" content="${url}">`,
      `<meta name="twitter:card" content="summary_large_image">`,
      `<meta name="robots" content="index,follow">`,
    ].filter(Boolean).join('\n');
    pagina = pagina.replace(
      `<meta name="description" content="${descripcionCorta}">`,
      `<meta name="description" content="${descripcionCorta}">\n${ogTags}`
    );

    // 2.5) Datos estructurados (Schema.org / JSON-LD): la ficha del inmueble en sí
    //      (precio, superficie, ubicación...) y la miga de pan (Inicio > Comprar > Tipo > Ficha),
    //      para que Google (y buscadores/IA que lean datos estructurados) entiendan la página.
    const precioNum = precioNumerico(p.precio);
    const m2Num = p.m2 ? Number(p.m2) : null;
    const breadcrumbTipo = tipoBreadcrumb(p.tipo);

    const listingLd = jsonLd({
      '@context': 'https://schema.org',
      '@type': 'RealEstateListing',
      name: p.titulo || undefined,
      description: descripcionLimpia || undefined,
      url,
      image: (p.fotos || []).slice(0, 8),
      datePosted: raw.actualizado || undefined,
      address: {
        '@type': 'PostalAddress',
        addressLocality: p.poblacion || undefined,
        addressRegion: 'Girona',
        addressCountry: 'ES',
      },
      floorSize: m2Num ? { '@type': 'QuantitativeValue', value: m2Num, unitCode: 'MTK' } : undefined,
      lotSize: p.m2Parcela ? { '@type': 'QuantitativeValue', value: Number(p.m2Parcela), unitCode: 'MTK' } : undefined,
      numberOfBedrooms: p.habitaciones ? Number(p.habitaciones) || undefined : undefined,
      numberOfBathroomsTotal: p.banos ? Number(p.banos) || undefined : undefined,
      yearBuilt: /^\d{4}$/.test(String(p.anioConstruccion || '')) ? Number(p.anioConstruccion) : undefined,
      offers: {
        '@type': 'Offer',
        price: precioNum || undefined,
        priceCurrency: 'EUR',
        availability: vendido ? 'https://schema.org/SoldOut' : 'https://schema.org/InStock',
        url,
        seller: { '@type': 'RealEstateAgent', name: 'Ocean Immo', url: SITE_URL + '/' },
      },
    });

    const breadcrumbItems = [
      { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'Comprar', item: `${SITE_URL}/comprar.html` },
    ];
    if (breadcrumbTipo) {
      breadcrumbItems.push({
        '@type': 'ListItem', position: 3, name: breadcrumbTipo.label,
        item: `${SITE_URL}/comprar/${breadcrumbTipo.slug}.html`,
      });
    }
    breadcrumbItems.push({
      '@type': 'ListItem', position: breadcrumbItems.length + 1, name: p.titulo || ref,
    });
    const breadcrumbLd = jsonLd({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbItems,
    });

    pagina = pagina.replace('</head>', `${listingLd}\n${breadcrumbLd}\n</head>`);

    // 3) Variable que la propia web (index.html) detecta al cargar para abrir
    //    automáticamente la ficha de esta propiedad, justo antes de </head>.
    //    El <style> de al lado oculta la portada y muestra ya la ficha ANTES de que
    //    el navegador llegue a pintar el <body>, para que no se vea ni un instante
    //    la página de inicio al cargar o recargar esta URL directamente.
    pagina = pagina.replace(
      '</head>',
      `<script>window.__OPEN_PROPERTY_REF=${JSON.stringify(p.referencia)};window.__OPEN_PROPERTY_TITLE=${JSON.stringify(seo.title)};</script>\n` +
      `<style id="oc-preload">#home{display:none}#page-detalle{display:block}</style>\n</head>`
    );

    // 3.5) H1 y texto de la foto principal ya escritos en el HTML (antes solo los rellenaba el JS),
    //      para que Google los vea sin ejecutar nada. El JS los vuelve a poner igual al cargar.
    pagina = pagina.replace(/(<h[12] class="detail-title pg-title" id="d-title">)(<\/h[12]>)/, `$1${esc(seo.h1)}$2`);
    pagina = pagina.replace('<img id="d-img" src="" alt="">', `<img id="d-img" src="" alt="${esc(seo.h1 + ((p.fotos || []).length > 1 ? ' – foto 1 de ' + p.fotos.length : ''))}">`);

    // 3.6) Datos principales y descripción escritos en el HTML.
    const filas = datosPrincipales(p);
    if (filas.length) {
      pagina = pagina.replace('<h2 class="detail-h2" id="d-facts-h2" style="display:none">', '<h2 class="detail-h2" id="d-facts-h2">');
      pagina = pagina.replace('<dl class="detail-facts" id="d-facts"></dl>',
        `<dl class="detail-facts" id="d-facts">${filas.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`);
    }
    const parrafos = descripcionLimpia.split(/\n+/).map((x) => x.trim()).filter(Boolean);
    if (parrafos.length) {
      pagina = pagina.replace('<div class="detail-desc" id="d-desc"></div>', `<div class="detail-desc" id="d-desc">${parrafos.map((x) => `<p>${esc(x)}</p>`).join('')}</div>`);
    }

    // 4) Esta página vive en una subcarpeta (propiedades/), un nivel más adentro
    //    que index.html en la raíz. Las rutas relativas del propio index.html
    //    (properties.json, imgproxy, etc.) hay que subirlas un nivel para que
    //    sigan apuntando al sitio correcto.
    pagina = pagina.replace(/(["'(])\.\//g, '$1../');

    fs.writeFileSync(path.join(OUT_DIR, `${ref}.html`), pagina);
    generadas++;
  }

  console.log(`Generadas ${generadas} páginas individuales en ${OUT_DIR}/ (a partir de ${INDEX_FILE})`);
}

main();
