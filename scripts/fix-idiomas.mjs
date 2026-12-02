// Enlaces reales entre las versiones por idioma de cada página.
// El selector de idioma de la web son botones (que no siguen los buscadores). Aquí se añade, al final
// del pie de cada página, un bloque de navegación con enlaces <a href> a las versiones en español,
// catalán, inglés y francés de ESA misma página, leídas de sus etiquetas hreflang.
// Bloque visualmente oculto (solo lectores de pantalla y buscadores). Idempotente.
// Lo ejecuta fix-h1.mjs (después de todos los generadores).
import fs from 'fs';
import path from 'path';

const SITE_URL = 'https://www.oceanimmocosta.com';
const NOMBRES = { es: 'Español', ca: 'Català', en: 'English', fr: 'Français' };
const CARPETAS = ['propiedades', 'comprar', 'servicios', 'zonas', 'en', 'fr', 'ca'];
const SUELTOS = ['index.html', 'comprar.html', 'servicios.html', 'aviso-legal.html', 'privacidad.html', 'cookies.html'];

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

let n = 0;
for (const f of [...SUELTOS.filter((x) => fs.existsSync(x)), ...CARPETAS.flatMap(htmls)]) {
  let html = fs.readFileSync(f, 'utf8');
  if (html.includes('<!--oc-redirect-->')) continue;
  const alt = [...html.matchAll(/<link rel="alternate" hreflang="(es|ca|en|fr)" href="([^"]*)">/g)];
  if (alt.length < 2 || !html.includes('</footer>')) continue;
  const enlaces = ['es', 'ca', 'en', 'fr'].map((l) => {
    const m = alt.find((a) => a[1] === l);
    return m ? `<a href="${m[2].replace(SITE_URL, '') || '/'}" hreflang="${l}" lang="${l}">${NOMBRES[l]}</a>` : '';
  }).filter(Boolean).join(' ');
  const bloque = `<!--oc-langnav--><nav aria-label="Idiomas / Languages" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap">${enlaces}</nav><!--/oc-langnav-->`;
  html = html.replace(/<!--oc-langnav-->[\s\S]*?<!--\/oc-langnav-->/, '');
  html = html.replace('</footer>', `${bloque}</footer>`);
  fs.writeFileSync(f, html);
  n++;
}
console.log(`Enlaces entre idiomas añadidos en ${n} páginas`);
