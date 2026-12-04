// Escribe las tarjetas de propiedades reales directamente en el HTML (portada, /comprar.html y /comprar/<tipo>.html),
// para que los buscadores que no ejecutan JavaScript también vean los inmuebles y sus enlaces.
// El navegador las vuelve a pintar con el mismo diseño al cargar properties.json, así que no cambia nada visualmente.
import fs from 'node:fs';
import path from 'node:path';

// Textos fijos por idioma (del diccionario de assets/app.js) para las fichas en ca/en/fr
const DICT = (() => { try { return JSON.parse(fs.readFileSync('assets/app.js', 'utf8').match(/const I18N = (\{[\s\S]*?\});\n/)[1]); } catch { return {}; } })();
const T = (k, lang) => (lang === 'es' ? k : (DICT[lang] && DICT[lang][k]) || k);
const SEG = { es: 'propiedades', ca: 'propietats', en: 'properties', fr: 'biens' };
const SPEC_HAB = { es: 'hab', ca: 'hab', fr: 'ch', en: 'bed' };
const SPEC_BAN = { es: ['baño', 'baños'], ca: ['bany', 'banys'], fr: ['sdb', 'sdb'], en: ['bath', 'bath'] };
const tituloDe = (p, lang) => (lang === 'ca' ? p.tituloCa : lang === 'en' ? p.tituloEn : lang === 'fr' ? p.tituloFr : '') || p.titulo || '';
const ICONS = {
  m2: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21V8l9-5 9 5v13"/></svg>',
  hab: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 9V6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v3M2 11h20v7a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z"/></svg>',
  bath: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12h16v4a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM6 12V6a2 2 0 0 1 4 0"/></svg>',
};
const MINI_ARROWS =
  '<button type="button" class="mini-gal-arrow mini-gal-prev" aria-label="Foto anterior"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="m15 18-6-6 6-6"/></svg></button>' +
  '<button type="button" class="mini-gal-arrow mini-gal-next" aria-label="Foto siguiente"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="m9 18 6-6-6-6"/></svg></button>' +
  '<div class="mini-gal-dots"></div>';

const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/ /g, '&nbsp;');
function fmtPrice(n) {
  if (n == null || n === '') return '';
  const num = typeof n === 'string' ? parseFloat(n.replace(/[^\d.,-]/g, '').replace(',', '.')) : n;
  if (isNaN(num)) return String(n);
  return Math.round(num).toLocaleString('es-ES') + ' €';
}
function specs(m2, hab, banos, lang = 'es') {
  const b = SPEC_BAN[lang][Number(banos) === 1 ? 0 : 1];
  return (m2 ? `<span class="spec">${ICONS.m2}${esc(m2)} m²</span>` : '') +
    (hab ? `<span class="spec">${ICONS.hab}${esc(hab)} ${SPEC_HAB[lang]}</span>` : '') +
    (banos ? `<span class="spec">${ICONS.bath}${esc(banos)} ${b}</span>` : '');
}
function card(p, lang = 'es') {
  const isVenta = (p.operacion || '').toLowerCase() === 'venta';
  const photos = (p.fotos || []).length ? p.fotos : ['/assets/img/sin-foto.webp'];
  const opClass = isVenta ? 'venta' : 'alquiler';
  const modalidad = p.modalidad || '';
  const modBadge = (!isVenta && modalidad) ? `<span class="prop-op ${modalidad === 'Local' ? 'local' : opClass}" style="right:auto;left:14px;top:auto;bottom:14px">${esc(modalidad)}</span>` : '';
  const priceSuffix = !isVenta ? ' <small>/ mes</small>' : ' <small></small>';
  const title = tituloDe(p, lang);
  let zone = p.zona || '';
  const poblacion = p.poblacion || '';
  if (zone.trim().toLowerCase() === 'centro') zone = poblacion || 'Roses';
  const ref = p.referencia || '';
  const vendido = !!p.vendido;
  const reservado = !!p.reservado && !vendido;
  let ribbon = vendido ? `<span class="corner-ribbon sold"><span>${T('Vendido', lang)}</span></span>` : '';
  if (reservado) ribbon = `<span class="corner-ribbon reserved"><span>${T('Reservado', lang)}</span></span>`;
  const href = ref ? '/' + (lang === 'es' ? '' : lang + '/') + SEG[lang] + '/' + encodeURIComponent(ref) + '.html' : '#';
  return `<article class="prop${vendido ? ' is-sold' : ''}${(vendido || reservado) ? ' has-ribbon' : ''}" data-vendido="${vendido}" data-reservado="${reservado}" data-poblacion="${esc(poblacion)}" data-tipo="${esc(p.tipo || '')}" data-title-es="${esc(title)}" data-m2="${esc(p.m2 || '')}" data-hab="${esc(p.habitaciones || '')}" data-banos="${esc(p.banos || '')}">` +
    `<div class="prop-img" data-gallery="${esc(photos[0])}" data-gallery-full="${esc(photos[0])}">` +
    `<img src="${esc(photos[0])}" alt="${esc(title)}" width="400" height="220" loading="lazy" decoding="async">${MINI_ARROWS}` +
    `<span class="prop-op ${opClass}">${isVenta ? T('Venta', lang) : T('Alquiler', lang)}</span>${modBadge}${ribbon}</div>` +
    `<div class="prop-body"><div class="prop-price">${esc(fmtPrice(p.precio))}${priceSuffix}</div>` +
    `<div class="prop-title">${esc(title)}</div><div class="prop-zone">${esc(zone)}</div><div class="prop-ref">Ref. ${esc(ref)}</div>` +
    `<div class="prop-specs">${specs(p.m2, p.habitaciones, p.banos, lang)}</div>` +
    `<a href="${esc(href)}" data-detalle class="btn btn-ghost">${T('Ver detalles', lang)}</a></div></article>`;
}

const data = JSON.parse(fs.readFileSync('properties.json', 'utf8'));
const records = data.propiedades || [];
const ventas = records.filter((p) => (p.operacion || '').toLowerCase() === 'venta');
const destacadas = records.filter((p) => !p.vendido).slice(0, 6);

// Rellena un contenedor entre marcadores (idempotente).
function rellenar(html, openRe, cards, lang = 'es') {
  const m = html.match(openRe);
  if (!m) return null;
  const i = m.index + m[0].length;
  const resto = html.slice(i);
  const marc = resto.match(/^<!--sc-->[\s\S]*?<!--\/sc-->/);
  const bloque = `<!--sc-->${cards.map((c) => card(c, lang)).join('')}<!--/sc-->`;
  return html.slice(0, i) + bloque + (marc ? resto.slice(marc[0].length) : resto);
}

function procesar(file, tipoFilter, lang = 'es') {
  if (!fs.existsSync(file)) return false;
  let html = fs.readFileSync(file, 'utf8');
  let r;
  if (file === 'index.html') {
    // Portada: solo las destacadas; el listado de venta se quita para no duplicar contenido oculto.
    r = rellenar(html, /<div class="prop-grid scrollable" id="propGrid">/, destacadas);
    if (r) html = r;
    html = vaciar(html, /<div[^>]*id="comprar-grid"[^>]*>/);
  } else {
    let lista = ventas;
    if (tipoFilter) {
      const tipos = tipoFilter.split(',').map((s) => s.trim().toLowerCase());
      lista = ventas.filter((p) => tipos.includes((p.tipo || '').trim().toLowerCase()));
    }
    r = rellenar(html, /<div[^>]*id="comprar-grid"[^>]*>/, lista, lang);
    if (r) html = r;
    // Paginación con enlaces reales (?pagina=N): el JS los intercepta, Google los puede seguir
    const paginas = Math.ceil(lista.length / 12);
    const enlaces = paginas > 1 ? Array.from({ length: paginas }, (_, k) => `<a href="/${file.replace(/\\/g, '/')}?pagina=${k + 1}"${k === 0 ? ' class="active"' : ''}>${k + 1}</a>`).join('') : '';
    html = html.replace(/<div class="pagination" id="comprar-pagination">[\s\S]*?<\/div>/, () => `<div class="pagination" id="comprar-pagination">${enlaces}</div>`);
    html = vaciar(html, /<div class="prop-grid scrollable" id="propGrid">/);
  }
  fs.writeFileSync(file, html);
  return true;
}

// Quita un bloque <!--sc-->...<!--/sc--> que haya quedado copiado de otra página.
function vaciar(html, openRe) {
  const m = html.match(openRe);
  if (!m) return html;
  const i = m.index + m[0].length;
  const resto = html.slice(i);
  const marc = resto.match(/^<!--sc-->[\s\S]*?<!--\/sc-->/);
  return marc ? html.slice(0, i) + resto.slice(marc[0].length) : html;
}

// Resto de páginas generadas: se les quita cualquier copia de tarjetas heredada de la portada.
function limpiar(dir, recursivo) {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (recursivo) limpiar(p, recursivo); continue; }
    if (!e.name.endsWith('.html')) continue;
    if (/(^|\/)comprar(\.html|\/)/.test(p.replace(/\\/g, '/'))) continue;   // los listados de Comprar (ca/en/fr) llevan sus fichas escritas
    let h = fs.readFileSync(p, 'utf8');
    const h2 = vaciar(vaciar(h, /<div class="prop-grid scrollable" id="propGrid">/), /<div[^>]*id="comprar-grid"[^>]*>/);
    if (h2 !== h) fs.writeFileSync(p, h2);
  }
}

let n = 0;
n += procesar('index.html') ? 1 : 0;
n += procesar('comprar.html') ? 1 : 0;
for (const l of ['ca', 'en', 'fr']) {
  n += procesar(`${l}/comprar.html`, '', l) ? 1 : 0;
  if (!fs.existsSync(`${l}/comprar`)) continue;
  for (const f of fs.readdirSync(`${l}/comprar`)) {
    if (!f.endsWith('.html')) continue;
    const p = `${l}/comprar/${f}`;
    const t = fs.readFileSync(p, 'utf8').match(/window\.__OPEN_TIPO_FILTER=("(?:[^"\\]|\\.)*")/);
    n += procesar(p, t ? JSON.parse(t[1]) : '', l) ? 1 : 0;
  }
}
if (fs.existsSync('comprar')) {
  for (const f of fs.readdirSync('comprar')) {
    if (!f.endsWith('.html')) continue;
    const p = path.join('comprar', f);
    const t = fs.readFileSync(p, 'utf8').match(/window\.__OPEN_TIPO_FILTER=("(?:[^"\\]|\\.)*")/);
    n += procesar(p, t ? JSON.parse(t[1]) : '') ? 1 : 0;
  }
}
for (const f of ['servicios.html', 'aviso-legal.html', 'privacidad.html', 'cookies.html']) {
  if (!fs.existsSync(f)) continue;
  const h = fs.readFileSync(f, 'utf8');
  const h2 = vaciar(vaciar(h, /<div class="prop-grid scrollable" id="propGrid">/), /<div[^>]*id="comprar-grid"[^>]*>/);
  if (h2 !== h) fs.writeFileSync(f, h2);
}

// ---------- Propiedades similares en cada ficha (propiedades/REF.html) ----------
// 6 fichas con enlace real: primero de la misma zona, luego del mismo tipo, luego de precio parecido,
// más un enlace a la página de la zona. (Mismos criterios que fillSimilarProperties() en assets/app.js.)
const normTxt = (x) => String(x == null ? '' : x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/margarita/g, 'margarida');
const zonaClave = (p) => { const z = normTxt(p.zona); return (z === 'centro' || !z) ? normTxt(p.poblacion) : z; };
function tipoGrupo(p) {
  const t = normTxt(p.tipo);
  if (/piso|atico|duplex|estudio|casa|chalet|adosad/.test(t)) return 'vivienda';
  if (/finca|solar|rustica|urbano|terreno/.test(t)) return 'terreno';
  if (/garaje|parking/.test(t)) return 'garaje';
  return t || 'otro';
}
const tipoExacto = (p) => { const t = normTxt(p.tipo); return /casa|chalet|adosad/.test(t) ? 'casa' : /piso|atico|duplex|estudio/.test(t) ? 'piso' : t; };
const precioDe = (p) => { const n = typeof p.precio === 'string' ? parseFloat(p.precio.replace(/[^\d.,-]/g, '').replace(',', '.')) : p.precio; return isNaN(n) ? null : n; };
const ZONAS_SIM = { 'santa-margarida': 'Santa Margarida', empuriabrava: 'Empuriabrava', roses: 'Roses' };
function zonaSlugDe(p) {
  const z = normTxt(p.zona), pob = normTxt(p.poblacion);
  if (z.includes('margarida') || pob.includes('margarida')) return 'santa-margarida';
  if (z.includes('empuriabrava') || pob.includes('empuriabrava')) return 'empuriabrava';
  if (pob === 'roses' || z === 'roses') return 'roses';
  return null;
}
function similares(p) {
  const zc = zonaClave(p), tg = tipoGrupo(p), te = tipoExacto(p), pr = precioDe(p);
  return ventas
    .filter((q) => q.referencia !== p.referencia && !q.vendido)
    .map((q) => { const d = precioDe(q); return { q, sc: (zonaClave(q) === zc ? 0 : 8) + (tipoGrupo(q) === tg ? 0 : 4) + (tipoExacto(q) === te ? 0 : 1), pd: (d == null || pr == null) ? 1e12 : Math.abs(d - pr) }; })
    .sort((a, b) => (a.sc - b.sc) || (a.pd - b.pd))
    .slice(0, 6).map((x) => x.q);
}
let nSim = 0;
const porRef = new Map(records.map((p) => [String(p.referencia || '').replace(/[^a-zA-Z0-9_-]/g, ''), p]));
for (const lang of ['es', 'ca', 'en', 'fr']) {
  const dir = lang === 'es' ? 'propiedades' : `${lang}/${SEG[lang]}`;
  if (!fs.existsSync(dir)) continue;
  const pre = lang === 'es' ? '' : `/${lang}`;
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.html')) continue;
    const p = porRef.get(f.slice(0, -5));
    const file = path.join(dir, f);
    let html = fs.readFileSync(file, 'utf8');
    if (!p || (p.operacion || '').toLowerCase() !== 'venta' || !html.includes('id="d-similar-grid"')) continue;
    const r = rellenar(html, /<div class="prop-grid scrollable" id="d-similar-grid">/, similares(p), lang);
    if (!r) continue;
    html = r.replace('<section class="sec similar-section" id="d-similar" style="display:none">', '<section class="sec similar-section" id="d-similar">');
    // enlace "Ver todas las propiedades en <zona>" (solo si esa página de zona existe)
    const slug = zonaSlugDe(p);
    const hayZona = slug && fs.existsSync(`${lang === 'es' ? '' : lang + '/'}zonas/${slug}.html`);
    const enlace = hayZona
      ? `<p class="similar-more" id="d-similar-more"><a id="d-similar-more-link" href="${pre}/zonas/${slug}.html"><span>${T('Ver todas las propiedades en', lang)}</span><span id="d-similar-more-name"> ${ZONAS_SIM[slug]}</span></a></p>`
      : `<p class="similar-more" id="d-similar-more"><a id="d-similar-more-link" href="${pre}/comprar.html"><span>${T('Ver todas las propiedades en venta', lang)}</span><span id="d-similar-more-name"></span></a></p>`;
    html = html.replace(/<p class="similar-more" id="d-similar-more"[^>]*>[\s\S]*?<\/p>/, enlace);
    fs.writeFileSync(file, html);
    nSim++;
  }
}
for (const d of ['propiedades', 'servicios', 'zonas', 'en', 'fr', 'ca']) limpiar(d, true);
console.log(`Tarjetas de propiedades escritas en el HTML de ${n} páginas · similares en ${nSim} fichas`);

// ---------- Listado de cada página de zona (zonas/<zona>.html y en ca/en/fr) ----------
// Las fichas de la zona ya escritas en el HTML, con su enlace real a cada ficha, para que los buscadores
// que no ejecutan JavaScript también las vean. El navegador las vuelve a pintar igual al cargar.
(function zonasListado() {
  if (!fs.existsSync('zonas.json')) return;
  const cfg = JSON.parse(fs.readFileSync('zonas.json', 'utf8'));
  const coincideZona = (p, z) => {
    const c = z.coincide || {}, x = z.excluye || {};
    if ((x.poblacion || []).includes(normTxt(p.poblacion)) || (x.zona || []).includes(normTxt(p.zona))) return false;
    return (c.poblacion || []).includes(normTxt(p.poblacion)) || (c.zona || []).includes(normTxt(p.zona));
  };
  const disponibles = ventas.filter((p) => !p.vendido);
  let hechas = 0;
  for (const lang of ['es', 'ca', 'en', 'fr']) {
    const dir = lang === 'es' ? 'zonas' : `${lang}/zonas`;
    if (!fs.existsSync(dir)) continue;
    const ui = { ...(cfg.ui?.es || {}), ...(cfg.ui?.[lang] || {}) };
    for (const f of fs.readdirSync(dir)) {
      if (!f.endsWith('.html')) continue;
      const file = path.join(dir, f);
      let html = fs.readFileSync(file, 'utf8');
      const m = html.match(/window\.__ZONA_SLUG=("(?:[^"\\]|\\.)*")/);
      const z = m && cfg.zonas.find((q) => q.slug === JSON.parse(m[1]));
      if (!z) continue;
      const lista = disponibles.filter((p) => coincideZona(p, z));
      const r = rellenar(html, /<div class="prop-grid" id="zona-grid">/, lista, lang);
      if (!r) continue;
      html = r;
      // "Otras zonas": enlaces reales a las demás zonas activas
      const activas = cfg.zonas.filter((q) => disponibles.filter((p) => coincideZona(p, q)).length >= (cfg.minimo || 3));
      const pref = lang === 'es' ? '' : `/${lang}`;
      const chips = activas.filter((q) => q.slug !== z.slug).map((q) => {
        const nom = (q.i18n && q.i18n[lang] && q.i18n[lang].nombre) || q.nombre;
        return `<a href="${pref}/zonas/${q.slug}.html" data-zona="${q.slug}">${String(nom).replace(/&/g,"&amp;").replace(/</g,"&lt;")}</a>`;
      }).join('');
      if (chips) html = html.replace('<div class="zona-chips" id="zona-chips"></div>', () => `<div class="zona-chips" id="zona-chips">${chips}</div>`);
      const n = lista.length;
      html = html.replace('<p id="zona-count"></p>', () => `<p id="zona-count">${n}${n === 1 ? ui.disp1 : ui.dispN}${ui.ahora}</p>`);
      fs.writeFileSync(file, html);
      hechas++;
    }
  }
  console.log(`Zonas con listado de fichas escrito en el HTML: ${hechas}`);
})();
