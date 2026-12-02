// Enlaces internos de las páginas en catalán, inglés y francés.
//
// index.html enlaza en español: "/", "/comprar.html", "/comprar/piso.html", "/servicios.html"...
// En las páginas de /ca/, /en/ y /fr/ esos enlaces deben quedarse en su idioma:
//   - "/"               -> "/en/"
//   - "/comprar.html"   -> "/en/comprar.html"
//   - listados por tipo, servicios y fichas (no tienen versión propia por idioma)
//                       -> se mantienen y llevan "?lang=en", que la web ya entiende
//
// Lo ejecuta fix-h1.mjs al final del workflow (después de todos los generadores).
// Se puede ejecutar varias veces sin que cambie nada más.
import fs from 'fs';
import path from 'path';

const IDIOMAS = ['ca', 'en', 'fr'];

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

function adaptar(html, lang) {
  return html.replace(/<a\b[^>]*>/g, (tag) =>
    tag.replace(/\bhref="([^"]*)"/, (m, url) => {
      if (url === '/') return `href="/${lang}/"`;
      if (url === '/comprar.html') return `href="/${lang}/comprar.html"`;
      // Servicios y páginas legales tienen carpeta propia por idioma: /en/servicios.html, /en/aviso-legal.html...
      if (/^\/(servicios|aviso-legal|privacidad|cookies)/.test(url)) return `href="/${lang}${url}"`;
      if (/^\/(comprar\/|propiedades\/)/.test(url) && !/[?#]/.test(url)) return `href="${url}?lang=${lang}"`;
      return m;
    })
  );
}

let n = 0;
for (const lang of IDIOMAS) {
  for (const f of htmls(lang)) {
    const antes = fs.readFileSync(f, 'utf8');
    const despues = adaptar(antes, lang);
    if (despues !== antes) { fs.writeFileSync(f, despues); n++; }
  }
}
console.log(`Enlaces por idioma ajustados en ${n} páginas`);
