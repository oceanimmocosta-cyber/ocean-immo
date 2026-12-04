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

// Fichas en 4 idiomas: /propiedades/REF.html (es), /ca/propietats/, /en/properties/, /fr/biens/
const IDIOMAS = ['ca', 'en', 'fr'];
const LANGS = ['es', ...IDIOMAS];
const SEG = { es: 'propiedades', ca: 'propietats', en: 'properties', fr: 'biens' };
const OG_LOCALE = { es: 'es_ES', ca: 'ca_ES', en: 'en_GB', fr: 'fr_FR' };
const carpetaDe = (l) => (l === 'es' ? 'propiedades' : `${l}/${SEG[l]}`);
const HOME_TITLE = {
  ca: 'Immobiliària a Roses, Costa Brava · Ocean Immo',
  en: 'Real Estate Agency in Roses, Costa Brava · Ocean Immo',
  fr: 'Agence immobilière à Roses, Costa Brava · Ocean Immo',
};
const COMPRAR_TITLE = {
  ca: 'Propietats en venda a Roses i la Costa Brava · Ocean Immo',
  en: 'Properties for sale in Roses, Costa Brava · Ocean Immo',
  fr: 'Biens à vendre à Roses et sur la Costa Brava · Ocean Immo',
};
const MIGAS = { es: ['Inicio', 'Comprar'], ca: ['Inici', 'Comprar'], en: ['Home', 'Buy'], fr: ['Accueil', 'Acheter'] };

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
    `${tipo} en venta en ${sitioCorto}${precio ? ' · ' + precio : ''}`,
    `${tipo} ${rasgo} en venta en ${sitioCorto}`,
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



// ---------- Textos SEO en ca / en / fr ----------
const TIPO_KEY = (t) => {
  const k = String(t || '').trim().toLowerCase();
  return ({ 'piso': 'piso', 'ático': 'atico', 'atico': 'atico', 'dúplex': 'duplex', 'duplex': 'duplex', 'estudio': 'estudio',
    'casa / chalet': 'casa', 'casa adosada': 'adosada', 'solar urbano': 'solar', 'finca rústica': 'rustica', 'finca rustica': 'rustica',
    'garaje / parking': 'garaje', 'local comercial': 'local' })[k] || null;
};
const TIPO_L = {
  ca: { piso: 'Pis', atico: 'Àtic', duplex: 'Dúplex', estudio: 'Estudi', casa: 'Casa', adosada: 'Casa adossada', solar: 'Terreny edificable', rustica: 'Terreny rústic', garaje: "Plaça d'aparcament", local: 'Local comercial' },
  en: { piso: 'Apartment', atico: 'Penthouse', duplex: 'Duplex', estudio: 'Studio', casa: 'House', adosada: 'Townhouse', solar: 'Building plot', rustica: 'Rustic land', garaje: 'Parking space', local: 'Commercial premises' },
  fr: { piso: 'Appartement', atico: 'Penthouse', duplex: 'Duplex', estudio: 'Studio', casa: 'Maison', adosada: 'Maison mitoyenne', solar: 'Terrain constructible', rustica: 'Terrain rustique', garaje: 'Place de parking', local: 'Local commercial' },
};
const nombreTipoL = (t, lang) => (lang === 'es' ? nombreTipo(t) : (TIPO_L[lang][TIPO_KEY(t)] || nombreTipo(t)));
const SEP_MILES = { es: '.', ca: '.', en: ',', fr: ' ' };
const fmtNumL = (n, lang) => String(Math.round(Number(n))).replace(/\B(?=(\d{3})+(?!\d))/g, SEP_MILES[lang]);
function fmtPrecioL(n, lang) {
  const v = precioNumerico(n);
  if (!v) return '';
  if (lang === 'en') return '€' + fmtNumL(v, lang);
  return fmtNumL(v, lang) + ' €';
}
const VENDIDA = { ca: 'Venut', en: 'Sold', fr: 'Vendu' };
const COLA = { ca: (r) => ` Ref. ${r}. Visita amb Ocean Immo.`, en: (r) => ` Ref. ${r}. Visit with Ocean Immo.`, fr: (r) => ` Réf. ${r}. Visitez avec Ocean Immo.` };
const cap1 = (x) => x.charAt(0).toUpperCase() + x.slice(1);

function textoLang(p, lang) {
  const t = lang === 'ca' ? p.descripcionCa : lang === 'en' ? p.descripcionEn : lang === 'fr' ? p.descripcionFr : '';
  return limpiarTexto(t) || limpiarTexto(p.descripcion);
}
function tituloLang(p, lang) {
  const t = lang === 'ca' ? p.tituloCa : lang === 'en' ? p.tituloEn : lang === 'fr' ? p.tituloFr : '';
  return limpiarTexto(t) || limpiarTexto(p.titulo);
}

function textosSeoLang(p, lang) {
  const { pob, barrio } = lugares(p);
  const tipo = nombreTipoL(p.tipo, lang);
  const suelo = esTerreno(p.tipo) || esGaraje(p.tipo);
  const m2 = p.m2 ? Number(p.m2) : null;
  const hab = p.habitaciones ? Number(p.habitaciones) : null;
  const precio = fmtPrecioL(p.precio, lang);
  const sitioCorto = barrio || pob;
  const sitioLargo = barrio ? `${barrio}, ${pob}` : `${pob}, ${comarca(pob)}`;
  const m2t = m2 ? fmtNumL(m2, lang) + ' m²' : '';

  // Frase de venta con el rasgo clave (m² en terrenos/garajes; habitaciones en viviendas)
  const venta = (conRasgo) => {
    let r = '';
    if (lang === 'en') {
      let base = tipo;
      if (conRasgo && suelo && m2) base = `${tipo} of ${m2t}`;
      else if (conRasgo && hab) base = `${hab}-bed ${tipo.toLowerCase()}`;
      return `${cap1(base)} for sale in ${sitioCorto}`;
    }
    if (lang === 'fr') {
      if (conRasgo && suelo && m2) r = ` de ${m2t}`;
      else if (conRasgo && hab) r = ` ${hab} chambre${hab > 1 ? 's' : ''}`;
      return `${tipo}${r} à vendre à ${sitioCorto}`;
    }
    if (conRasgo && suelo && m2) r = ` de ${m2t}`;
    else if (conRasgo && hab) r = ` de ${hab} hab.`;
    return `${tipo}${r} en venda a ${sitioCorto}`;
  };
  // Variante corta (sin "en venta"): conserva el precio, que es lo que distingue fichas parecidas
  const corta = (conRasgo) => venta(conRasgo).replace(lang === 'en' ? ' for sale in ' : lang === 'fr' ? ' à vendre à ' : ' en venda a ', lang === 'en' ? ' in ' : lang === 'fr' ? ' à ' : ' a ');
  const intentos = [
    venta(true) + (precio ? ' · ' + precio : ''),
    corta(true) + (precio ? ' · ' + precio : ''),
    venta(false) + (precio ? ' · ' + precio : ''),
    corta(false) + (precio ? ' · ' + precio : ''),
    venta(true),
    venta(false),
  ].map((x) => x.replace(/\s+/g, ' ').trim());
  let title = intentos.find((x) => x.length <= 60) || cortar(intentos[intentos.length - 1], 60);

  // Descripción ≤ 155
  const en_ = { en: 'in', fr: 'à', ca: 'a' }[lang];
  let cab = tipo + (m2 ? (lang === 'en' ? ' of ' : ' de ') + m2t : '');
  if (hab && !suelo) cab += lang === 'en' ? ` with ${hab} bedroom${hab > 1 ? 's' : ''}` : lang === 'fr' ? ` avec ${hab} chambre${hab > 1 ? 's' : ''}` : ` amb ${hab} hab.`;
  cab += ` ${en_} ${sitioLargo}`;
  const cola = COLA[lang](p.referencia);
  const quitaEmoji = (x) => x.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '').replace(/\s+/g, ' ').trim();
  const resumen = quitaEmoji(textoLang(p, lang));
  const primera = (resumen.split(/(?<=[.!?])\s/)[0] || '').replace(/[.!?]+$/, '');
  const hueco = 155 - cab.length - 2 - cola.length;
  let desc = (primera && primera.length <= hueco && primera.length > 25) ? `${cab}: ${primera}.${cola}` : `${cab}.${cola}`;
  if (desc.length > 155) desc = `${cab}.${cola}`;
  if (desc.length > 155) desc = cortar(desc, 155);

  if (p.vendido) {
    const sinPrecio = title.replace(/ · .*$/, '').replace(lang === 'en' ? ' for sale in ' : lang === 'fr' ? ' à vendre à ' : ' en venda a ', ` ${en_} `);
    title = cortar(`${VENDIDA[lang]} · ${sinPrecio}`, 60);
  }
  return { title, desc, h1: tituloLang(p, lang) || `${tipo} ${en_} ${sitioLargo}` };
}

// "Datos principales" (texto visible) y descripción de la ficha, en el idioma de la página.
// El JS de la web los vuelve a pintar igual al cargar; aquí se escriben para que se vean sin ejecutar nada.
const FACTS_L = {
  es: { h: 'Datos principales', area: 'Superficie construida', surf: 'Superficie', parcela: 'Parcela', hab: 'Habitaciones', banos: 'Baños', year: 'Año de construcción', cert: 'Certificado energético', cons: 'Consumo', emi: 'Emisiones' },
  ca: { h: 'Dades principals', area: 'Superfície construïda', surf: 'Superfície', parcela: 'Parcel·la', hab: 'Habitacions', banos: 'Banys', year: 'Any de construcció', cert: 'Certificat energètic', cons: 'Consum', emi: 'Emissions' },
  fr: { h: 'Informations principales', area: 'Surface construite', surf: 'Surface', parcela: 'Terrain', hab: 'Chambres', banos: 'Salles de bain', year: 'Année de construction', cert: 'Certificat énergétique', cons: 'Consommation', emi: 'Émissions' },
  en: { h: 'Key facts', area: 'Built area', surf: 'Area', parcela: 'Plot', hab: 'Bedrooms', banos: 'Bathrooms', year: 'Year built', cert: 'Energy certificate', cons: 'Consumption', emi: 'Emissions' },
};
const FOTO_L = { es: (i, n) => `foto ${i} de ${n}`, ca: (i, n) => `foto ${i} de ${n}`, en: (i, n) => `photo ${i} of ${n}`, fr: (i, n) => `photo ${i} sur ${n}` };
const fmtMiles = (n) => String(Math.round(Number(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
function datosPrincipales(p, lang = 'es') {
  const L = FACTS_L[lang];
  const suelo = /solar|finca|garaje|parking|terreno/i.test(p.tipo || '');
  const m2 = Number(p.m2) || 0, parc = Number(p.m2Parcela) || 0, hab = Number(p.habitaciones) || 0, ban = Number(p.banos) || 0;
  const anio = String(p.anioConstruccion || '').trim();
  const cl = String(p.certConsumoLetra || '').toUpperCase(), el = String(p.certEmisionesLetra || '').toUpperCase();
  const ok = (x) => /^[A-G]$/.test(x);
  const f = [];
  if (m2 > 0) f.push([suelo ? L.surf : L.area, fmtMiles(m2) + ' m²']);
  if (parc > 0) f.push([L.parcela, fmtMiles(parc) + ' m²']);
  if (hab > 0) f.push([L.hab, String(hab)]);
  if (ban > 0) f.push([L.banos, String(ban)]);
  if (/^\d{4}$/.test(anio)) f.push([L.year, anio]);
  if (ok(cl) || ok(el)) f.push([L.cert, (ok(cl) ? L.cons + ' ' + cl : '') + (ok(cl) && ok(el) ? ' · ' : '') + (ok(el) ? L.emi + ' ' + el : '')]);
  return f;
}

// ---- Diccionario y traducción del HTML fijo (igual que generate-language-pages.mjs) ----
function decode(s) {
  return s.replace(/&(#x?[0-9a-f]+|amp|lt|gt|quot|apos|nbsp);/gi, (m, e) => {
    const k = e.toLowerCase();
    if (k === 'amp') return '&'; if (k === 'lt') return '<'; if (k === 'gt') return '>';
    if (k === 'quot') return '"'; if (k === 'apos') return "'"; if (k === 'nbsp') return ' ';
    return k[1] === 'x' ? String.fromCodePoint(parseInt(k.slice(2), 16)) : String.fromCodePoint(parseInt(k.slice(1), 10));
  });
}
const escText = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function leerDiccionario() {
  const fuente = fs.readFileSync('assets/app.js', 'utf8');
  const m = fuente.match(/const I18N = (\{[\s\S]*?\});\n/);
  if (!m) throw new Error('No se encuentra el diccionario I18N en assets/app.js');
  return JSON.parse(m[1]);
}
function traducirHtml(html, dict) {
  const partes = html.split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<noscript[\s\S]*?<\/noscript>|<!--[\s\S]*?-->)/gi);
  for (let i = 0; i < partes.length; i += 2) {
    partes[i] = partes[i]
      .replace(/>([^<>]+)</g, (todo, texto) => {
        const recortado = decode(texto.trim());
        if (!recortado) return todo;
        const destino = dict[recortado];
        if (destino === undefined) return todo;
        const lead = texto.match(/^\s*/)[0], trail = texto.match(/\s*$/)[0];
        return `>${lead}${escText(destino)}${trail}<`;
      })
      .replace(/placeholder="([^"]*)"/g, (todo, v) => {
        const destino = dict['PH::' + decode(v)];
        return destino === undefined ? todo : `placeholder="${esc(destino)}"`;
      });
  }
  return partes.join('');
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

  const tituloOriginalMatch = indexHtml.match(/<title>[^<]*<\/title>/);
  const descOriginalMatch = indexHtml.match(/<meta name="description" content="[^"]*">/);
  if (!tituloOriginalMatch || !descOriginalMatch) {
    throw new Error(
      'No se ha encontrado el <title> o el <meta name="description"> originales en index.html. ' +
      'Puede que la cabecera del archivo haya cambiado: revisa este script antes de continuar.'
    );
  }

  const dict = leerDiccionario();
  // index.html traducido una sola vez por idioma
  const indexPorIdioma = { es: indexHtml };
  for (const l of IDIOMAS) {
    if (!dict[l]) throw new Error(`El diccionario no tiene el idioma ${l}`);
    indexPorIdioma[l] = traducirHtml(indexHtml, dict[l]).replace('<html lang="es">', `<html lang="${l}">`);
  }

  // Limpia páginas de propiedades que ya no existen en el feed (en cada idioma).
  const refsActuales = new Set(propiedades.map((p) => slugRef(p.referencia) + '.html'));
  for (const l of LANGS) {
    const dir = carpetaDe(l);
    fs.mkdirSync(dir, { recursive: true });
    for (const f of fs.readdirSync(dir)) {
      if (f.endsWith('.html') && !refsActuales.has(f)) fs.unlinkSync(path.join(dir, f));
    }
  }

  let generadas = 0;
  for (const p of propiedades) {
    const ref = slugRef(p.referencia);
    if (!ref) continue;
    const vendido = !!p.vendido;
    const foto = (p.fotos && p.fotos[0]) || '';
    const precioNum = precioNumerico(p.precio);
    const m2Num = p.m2 ? Number(p.m2) : null;
    const breadcrumbTipo = tipoBreadcrumb(p.tipo);
    // hreflang entre las 4 versiones de la misma ficha
    const hreflangs = LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${SITE_URL}/${carpetaDe(l)}/${ref}.html">`);
    hreflangs.push(`<link rel="alternate" hreflang="x-default" href="${SITE_URL}/${carpetaDe('es')}/${ref}.html">`);

    for (const lang of LANGS) {
      const seo = lang === 'es' ? textosSeo(p) : textosSeoLang(p, lang);
      if (lang === 'es' && vendido) seo.title = cortar('Vendida · ' + seo.title.replace(/ · [\d.]+ €$/, '').replace(' en venta en ', ' en '), 60);
      const titulo = esc(seo.title);
      const descripcionLimpia = lang === 'es' ? limpiarTexto(p.descripcion) : textoLang(p, lang);
      const descripcionCorta = esc(seo.desc);
      const url = `${SITE_URL}/${carpetaDe(lang)}/${ref}.html`;
      const nivel = lang === 'es' ? '../' : '../../';
      const L = FACTS_L[lang];

      let pagina = indexPorIdioma[lang];

      // 1) Título y descripción propios de la propiedad.
      pagina = pagina.replace(tituloOriginalMatch[0], `<title>${titulo}</title>`);
      pagina = pagina.replace(descOriginalMatch[0], `<meta name="description" content="${descripcionCorta}">`);

      // 2) Etiquetas Open Graph / Twitter Card + canonical + hreflang + robots.
      const ogTags = [
        `<link rel="canonical" href="${url}">`,
        ...hreflangs,
        `<meta property="og:type" content="website">`,
        lang !== 'es' ? `<meta property="og:site_name" content="Ocean Immo">` : '',
        lang !== 'es' ? `<meta property="og:locale" content="${OG_LOCALE[lang]}">` : '',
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

      // 2.5) Datos estructurados (Schema.org / JSON-LD)
      const listingLd = jsonLd({
        '@context': 'https://schema.org',
        '@type': 'RealEstateListing',
        name: (lang === 'es' ? p.titulo : seo.h1) || undefined,
        description: descripcionLimpia || undefined,
        inLanguage: lang,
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

      const raizL = `${SITE_URL}/${lang === 'es' ? '' : lang + '/'}`;
      const breadcrumbItems = [
        { '@type': 'ListItem', position: 1, name: MIGAS[lang][0], item: raizL },
        { '@type': 'ListItem', position: 2, name: MIGAS[lang][1], item: `${raizL}comprar.html` },
      ];
      if (lang === 'es' && breadcrumbTipo) {
        breadcrumbItems.push({
          '@type': 'ListItem', position: 3, name: breadcrumbTipo.label,
          item: `${SITE_URL}/comprar/${breadcrumbTipo.slug}.html`,
        });
      }
      breadcrumbItems.push({
        '@type': 'ListItem', position: breadcrumbItems.length + 1, name: (lang === 'es' ? p.titulo : seo.h1) || ref,
      });
      const breadcrumbLd = jsonLd({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: breadcrumbItems,
      });

      pagina = pagina.replace('</head>', `${listingLd}\n${breadcrumbLd}\n</head>`);

      // 3) Qué ficha abrir al cargar (y en qué idioma) + estilo que oculta la portada antes de pintar.
      const langScript = lang === 'es' ? '' :
        `window.__LANG=${JSON.stringify(lang)};window.__HOME_TITLE=${JSON.stringify(HOME_TITLE[lang])};window.__PAGE_TITLES=${JSON.stringify({ comprar: COMPRAR_TITLE[lang] })};`;
      pagina = pagina.replace(
        '</head>',
        `<script>${langScript}window.__OPEN_PROPERTY_REF=${JSON.stringify(p.referencia)};window.__OPEN_PROPERTY_TITLE=${JSON.stringify(seo.title)};</script>\n` +
        `<style id="oc-preload">#home{display:none}#page-detalle{display:block}</style>\n</head>`
      );

      // 3.5) H1 y texto de la foto principal ya escritos en el HTML.
      const nFotos = (p.fotos || []).length;
      pagina = pagina.replace(/(<h[12] class="detail-title pg-title" id="d-title">)(<\/h[12]>)/, `$1${esc(seo.h1)}$2`);
      pagina = pagina.replace('<img id="d-img" src="" alt="">', `<img id="d-img" src="" alt="${esc(seo.h1 + (nFotos > 1 ? ' – ' + FOTO_L[lang](1, nFotos) : ''))}">`);

      // 3.55) Referencia, zona y precio escritos en el HTML (el JS los vuelve a pintar igual).
      { const lg = lugares(p);
        pagina = pagina.replace('<div class="detail-ref" id="d-ref"></div>', `<div class="detail-ref" id="d-ref">Ref. ${esc(ref)}</div>`);
        pagina = pagina.replace('<span class="detail-zone" id="d-zone"></span>', `<span class="detail-zone" id="d-zone">${esc(lg.barrio || lg.pob)}</span>`);
        const pr = fmtPrecioL(p.precio, lang);
        if (pr) pagina = pagina.replace('<div class="detail-price" id="d-price"></div>', `<div class="detail-price" id="d-price">${esc(pr)}</div>`); }

      // 3.6) Datos principales y descripción escritos en el HTML.
      const filas = datosPrincipales(p, lang);
      if (filas.length) {
        pagina = pagina.replace('<h2 class="detail-h2" id="d-facts-h2" style="display:none">', '<h2 class="detail-h2" id="d-facts-h2">');
        pagina = pagina.replace('<dl class="detail-facts" id="d-facts"></dl>',
          `<dl class="detail-facts" id="d-facts">${filas.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`);
        if (lang !== 'es') pagina = pagina.replace(/(<h2 class="detail-h2" id="d-facts-h2">)[^<]*(<\/h2>)/, `$1${esc(L.h)}$2`);
      }
      const parrafos = descripcionLimpia.split(/\n+/).map((x) => x.trim()).filter(Boolean);
      if (parrafos.length) {
        pagina = pagina.replace('<div class="detail-desc" id="d-desc"></div>', `<div class="detail-desc" id="d-desc">${parrafos.map((x) => `<p>${esc(x)}</p>`).join('')}</div>`);
      }

      // 4) La página vive en una subcarpeta: las rutas relativas de index.html se suben de nivel.
      pagina = pagina.replace(/(["'(])\.\//g, `$1${nivel}`);

      fs.writeFileSync(path.join(carpetaDe(lang), `${ref}.html`), pagina);
      generadas++;
    }
  }

  console.log(`Generadas ${generadas} páginas individuales (4 idiomas) en propiedades/, ca/propietats/, en/properties/, fr/biens/`);
}

main();
