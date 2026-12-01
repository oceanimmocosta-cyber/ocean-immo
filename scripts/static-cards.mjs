// Escribe las tarjetas de propiedades reales directamente en el HTML (portada, /comprar.html y /comprar/<tipo>.html),
// para que los buscadores que no ejecutan JavaScript también vean los inmuebles y sus enlaces.
// El navegador las vuelve a pintar con el mismo diseño al cargar properties.json, así que no cambia nada visualmente.
import fs from 'node:fs';
import path from 'node:path';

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
function specs(m2, hab, banos) {
  const b = Number(banos) === 1 ? 'baño' : 'baños';
  return (m2 ? `<span class="spec">${ICONS.m2}${esc(m2)} m²</span>` : '') +
    (hab ? `<span class="spec">${ICONS.hab}${esc(hab)} hab</span>` : '') +
    (banos ? `<span class="spec">${ICONS.bath}${esc(banos)} ${b}</span>` : '');
}
function card(p) {
  const isVenta = (p.operacion || '').toLowerCase() === 'venta';
  const photos = (p.fotos || []).length ? p.fotos : ['/assets/img/sin-foto.webp'];
  const opClass = isVenta ? 'venta' : 'alquiler';
  const modalidad = p.modalidad || '';
  const modBadge = (!isVenta && modalidad) ? `<span class="prop-op ${modalidad === 'Local' ? 'local' : opClass}" style="right:auto;left:14px;top:auto;bottom:14px">${esc(modalidad)}</span>` : '';
  const priceSuffix = !isVenta ? ' <small>/ mes</small>' : ' <small></small>';
  const title = p.titulo || '';
  let zone = p.zona || '';
  const poblacion = p.poblacion || '';
  if (zone.trim().toLowerCase() === 'centro') zone = poblacion || 'Roses';
  const ref = p.referencia || '';
  const vendido = !!p.vendido;
  const reservado = !!p.reservado && !vendido;
  let ribbon = vendido ? '<span class="corner-ribbon sold"><span>Vendido</span></span>' : '';
  if (reservado) ribbon = '<span class="corner-ribbon reserved"><span>Reservado</span></span>';
  const href = ref ? '/propiedades/' + encodeURIComponent(ref) + '.html' : '#';
  return `<article class="prop${vendido ? ' is-sold' : ''}${(vendido || reservado) ? ' has-ribbon' : ''}" data-vendido="${vendido}" data-reservado="${reservado}" data-poblacion="${esc(poblacion)}" data-tipo="${esc(p.tipo || '')}" data-title-es="${esc(title)}" data-m2="${esc(p.m2 || '')}" data-hab="${esc(p.habitaciones || '')}" data-banos="${esc(p.banos || '')}">` +
    `<div class="prop-img" data-gallery="${esc(photos.join('|'))}" data-gallery-full="${esc(photos.join('|'))}">` +
    `<img src="${esc(photos[0])}" alt="${esc(title)}" loading="lazy" decoding="async">${MINI_ARROWS}` +
    `<span class="prop-op ${opClass}">${isVenta ? 'Venta' : 'Alquiler'}</span>${modBadge}${ribbon}</div>` +
    `<div class="prop-body"><div class="prop-price">${esc(fmtPrice(p.precio))}${priceSuffix}</div>` +
    `<div class="prop-title">${esc(title)}</div><div class="prop-zone">${esc(zone)}</div><div class="prop-ref">Ref. ${esc(ref)}</div>` +
    `<div class="prop-specs">${specs(p.m2, p.habitaciones, p.banos)}</div>` +
    `<a href="${esc(href)}" data-detalle class="btn btn-ghost">Ver detalles</a></div></article>`;
}

const data = JSON.parse(fs.readFileSync('properties.json', 'utf8'));
const records = data.propiedades || [];
const ventas = records.filter((p) => (p.operacion || '').toLowerCase() === 'venta');
const destacadas = records.filter((p) => !p.vendido).slice(0, 6);

// Rellena un contenedor entre marcadores (idempotente).
function rellenar(html, openRe, cards) {
  const m = html.match(openRe);
  if (!m) return null;
  const i = m.index + m[0].length;
  const resto = html.slice(i);
  const marc = resto.match(/^<!--sc-->[\s\S]*?<!--\/sc-->/);
  const bloque = `<!--sc-->${cards.map(card).join('')}<!--/sc-->`;
  return html.slice(0, i) + bloque + (marc ? resto.slice(marc[0].length) : resto);
}

function procesar(file, tipoFilter) {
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
    r = rellenar(html, /<div[^>]*id="comprar-grid"[^>]*>/, lista.slice(0, 12));
    if (r) html = r;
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
    let h = fs.readFileSync(p, 'utf8');
    const h2 = vaciar(vaciar(h, /<div class="prop-grid scrollable" id="propGrid">/), /<div[^>]*id="comprar-grid"[^>]*>/);
    if (h2 !== h) fs.writeFileSync(p, h2);
  }
}

let n = 0;
n += procesar('index.html') ? 1 : 0;
n += procesar('comprar.html') ? 1 : 0;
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
for (const d of ['propiedades', 'servicios', 'zonas', 'en', 'fr', 'ca']) limpiar(d, true);
console.log(`Tarjetas de propiedades escritas en el HTML de ${n} páginas`);
