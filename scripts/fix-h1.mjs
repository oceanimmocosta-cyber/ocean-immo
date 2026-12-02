// Deja UN SOLO <h1> por página, el de su propia sección.
//
// index.html lleva todas las secciones de la web (inicio, comprar, servicios, fichas...).
// Solo la de inicio tiene <h1>; los títulos de las demás secciones son <h2 class="pg-title">
// (con el mismo aspecto). Cada página generada (propiedades/, comprar/, servicios/, zonas/,
// en/ fr/ ca/...) abre una sección concreta, que se reconoce por el <style id="oc-preload">
// que le pone cada generador. Aquí:
//   - el título de esa sección pasa a <h1>
//   - el <h1> de la página de inicio pasa a <h2>
//
// Se ejecuta AL FINAL, después de todos los generadores y del sitemap, desde la raíz del repo.
// También ajusta los enlaces internos de /ca/, /en/ y /fr/ (ver fix-links.mjs).
import './fix-links.mjs';
import './fix-idiomas.mjs';
import fs from 'fs';
import path from 'path';

const CARPETAS = ['propiedades', 'comprar', 'servicios', 'zonas', 'en', 'fr', 'ca'];
const SUELTOS = ['comprar.html', 'servicios.html', 'aviso-legal.html', 'privacidad.html', 'cookies.html'];

function htmls(dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...htmls(p));
    else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

function procesar(file) {
  let html = fs.readFileSync(file, 'utf8');
  const m = html.match(/<style id="oc-preload">#home\{display:none\}#([a-z0-9-]+)\{display:block\}<\/style>/);
  if (!m) return false; // página de inicio (o sin sección propia): se queda como está
  const seccion = m[1];
  const iSec = html.indexOf(`id="${seccion}"`);
  const iHome = html.indexOf('id="home"');
  if (iSec < 0 || iHome < 0) return false;

  // 1) título de la sección abierta: <h2 class="... pg-title ..."> -> <h1 ...>
  // Solo se busca dentro de SU sección (hasta que empieza la siguiente), para no tocar otras
  // y para que ejecutarlo varias veces no cambie nada más.
  const sig = html.slice(iSec + 10).search(/id="page-[a-z0-9-]+"/);
  const fin = sig < 0 ? html.length : iSec + 10 + sig;
  const reTit = /<h2\b([^>]*\bpg-title\b[^>]*)>([\s\S]*?)<\/h2>/g;
  reTit.lastIndex = iSec;
  let t = reTit.exec(html);
  if (t && t.index > fin) t = null;
  // 2) <h1> de la página de inicio -> <h2 class="pg-title">
  const reHome = /<h1\b([^>]*)>([\s\S]*?)<\/h1>/g;
  reHome.lastIndex = iHome;
  const h = reHome.exec(html);

  const cambios = [];
  if (t) cambios.push([t.index, t.index + t[0].length, `<h1${t[1]}>${t[2]}</h1>`]);
  if (h && h.index < iSec) {
    const attrs = /class="/.test(h[1]) ? h[1].replace(/class="([^"]*)"/, 'class="$1 pg-title"') : `${h[1]} class="pg-title"`;
    cambios.push([h.index, h.index + h[0].length, `<h2${attrs}>${h[2]}</h2>`]);
  }
  if (!cambios.length) return false;
  cambios.sort((a, b) => b[0] - a[0]);
  for (const [a, b, txt] of cambios) html = html.slice(0, a) + txt + html.slice(b);
  fs.writeFileSync(file, html);
  return true;
}

let n = 0;
const archivos = [...SUELTOS.filter((f) => fs.existsSync(f)), ...CARPETAS.flatMap(htmls)];
for (const f of archivos) if (procesar(f)) n++;
console.log(`H1 ajustado en ${n} páginas (de ${archivos.length} revisadas)`);
