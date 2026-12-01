// Cada URL con su propio contenido (SEO): quita de cada página generada las secciones que no le corresponden
// (portada y subpáginas con texto propio que ya tienen su URL). Es idempotente.
// Se mantienen las "carcasas" ligeras de Comprar y Zonas (solo etiquetas de interfaz, sin texto propio).
import fs from 'node:fs';
import path from 'node:path';

const CARCASAS = new Set(['page-comprar', 'page-zona']);
const ANCLAS = ['vender', 'nosotros', 'contacto', 'por-que', 'zonas', 'propiedades'];

// Posición final del <div> que se abre en 'inicio' (cuenta la profundidad, ignorando <script> y <style>).
function finDiv(html, inicio) {
  const re = /<(\/?)(div|script|style)\b[^>]*>/gi;
  re.lastIndex = inicio;
  let prof = 0, m;
  while ((m = re.exec(html))) {
    const [, cierre, tag] = [m[0], m[1], m[2].toLowerCase()];
    if (tag === 'script' || tag === 'style') {
      if (!cierre) { const f = html.indexOf('</' + tag, re.lastIndex); re.lastIndex = html.indexOf('>', f) + 1; }
      continue;
    }
    prof += cierre ? -1 : 1;
    if (prof === 0) return re.lastIndex;
  }
  return -1;
}

function procesar(file, carpetaIdioma) {
  let html = fs.readFileSync(file, 'utf8');
  const pre = html.match(/<style id="oc-preload">[^<]*#home\{display:none\}#(page-[a-z0-9-]+)\{display:block\}/);
  const propia = pre ? pre[1] : 'home';
  const antes = html.length;

  // 1) Subpáginas con texto propio que no son esta página
  const re = /<div class="subpage" id="(page-[a-z0-9-]+)">/g;
  const quitar = [];
  let m;
  while ((m = re.exec(html))) {
    const id = m[1];
    if (id === propia || CARCASAS.has(id)) continue;
    const fin = finDiv(html, m.index);
    if (fin > 0) quitar.push([m.index, fin]);
  }
  for (const [a, b] of quitar.reverse()) html = html.slice(0, a) + html.slice(b);

  // 2) La portada se quita de todas las páginas que no son portada
  if (propia !== 'home') {
    const a = html.search(/<main id="home"[^>]*>/);
    const b = html.indexOf('</main>', a);
    if (a >= 0 && b > a) html = html.slice(0, a) + html.slice(b + '</main>'.length);
    const home = '/' + (carpetaIdioma ? carpetaIdioma + '/' : '');
    for (const id of ANCLAS) html = html.split(`href="#${id}"`).join(`href="${home}#${id}"`);
  }
  if (html.length !== antes) fs.writeFileSync(file, html);
  return antes - html.length;
}

let paginas = 0, bytes = 0;
function recorrer(dir, idioma, rec) {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (rec) recorrer(p, idioma || (['en', 'fr', 'ca'].includes(e.name) ? e.name : ''), true); continue; }
    if (!e.name.endsWith('.html')) continue;
    bytes += procesar(p, idioma); paginas++;
  }
}
for (const f of ['index.html', 'comprar.html', 'servicios.html', 'aviso-legal.html', 'privacidad.html', 'cookies.html']) {
  if (fs.existsSync(f)) { bytes += procesar(f, ''); paginas++; }
}
for (const d of ['propiedades', 'comprar', 'servicios', 'zonas']) recorrer(d, '', true);
for (const d of ['en', 'fr', 'ca']) {
  if (!fs.existsSync(d)) continue;
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) recorrer(p, d, true);
    else if (e.name.endsWith('.html')) { bytes += procesar(p, d); paginas++; }
  }
}
console.log(`Contenido aislado en ${paginas} páginas (${Math.round(bytes / 1024)} KB menos en total)`);
