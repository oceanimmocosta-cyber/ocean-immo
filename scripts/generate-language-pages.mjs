// Genera las versiones por idioma de la portada y del listado de "Comprar":
//   /en/  /en/comprar.html   /fr/  /fr/comprar.html   /ca/  /ca/comprar.html
//
// Cada página sale del index.html real (mismo diseño y funcionamiento), pero:
//   - los textos ya vienen traducidos en el propio HTML (con el diccionario I18N de index.html),
//     para que Google, Bing y quien comparta el enlace vean el idioma correcto sin ejecutar nada;
//   - lleva su <title>, descripción, canonical, Open Graph y etiquetas hreflang;
//   - arranca en ese idioma (window.__LANG).
// También añade las etiquetas hreflang a /comprar.html (español).
//
// Se ejecuta DESPUÉS de generate-listing-pages.mjs, desde la raíz del repositorio.
import fs from 'fs';
import path from 'path';

const INDEX_FILE = 'index.html';
const SITE_URL = 'https://www.oceanimmocosta.com';
const IDIOMAS = ['ca', 'en', 'fr'];            // español = páginas de la raíz
const OG_LOCALE = { es: 'es_ES', ca: 'ca_ES', en: 'en_GB', fr: 'fr_FR' };

// Textos propios de cada idioma (título, descripción) para cada página.
const TEXTOS = {
  home: {
    ca: { title: "Immobiliària a Roses, Costa Brava · Ocean Immo",
          desc: "Ocean Immo, agència immobiliària a Roses (Costa Brava). Compravenda d'habitatges amb atenció en 4 idiomes. Més de 26 anys de coneixement local." },
    en: { title: "Real Estate Agency in Roses, Costa Brava · Ocean Immo",
          desc: "Ocean Immo, real estate agency in Roses (Costa Brava). Homes for sale with service in 4 languages. Over 26 years of local knowledge." },
    fr: { title: "Agence immobilière à Roses, Costa Brava · Ocean Immo",
          desc: "Ocean Immo, agence immobilière à Roses (Costa Brava). Vente de biens avec un service en 4 langues. Plus de 26 ans de connaissance locale." },
  },
  comprar: {
    ca: { title: "Propietats en venda a Roses i la Costa Brava",
          desc: "Pisos, cases, terrenys i locals en venda a Roses i la Costa Brava. Cartera actualitzada cada dia, amb atenció en espanyol, català, francès i anglès." },
    en: { title: "Properties for sale in Roses, Costa Brava",
          desc: "Apartments, houses, land and commercial premises for sale in Roses and the Costa Brava. Updated daily. Service in Spanish, Catalan, French, English." },
    fr: { title: "Biens à vendre à Roses et sur la Costa Brava",
          desc: "Appartements, maisons, terrains et locaux à vendre à Roses et sur la Costa Brava. Mis à jour chaque jour. Service en espagnol, catalan, français, anglais." },
  },
};
const MIGAS = {
  ca: { inicio: 'Inici', comprar: 'Comprar' },
  en: { inicio: 'Home', comprar: 'Buy' },
  fr: { inicio: 'Accueil', comprar: 'Acheter' },
};


// ---------- Servicios y páginas legales en cada idioma ----------
// Rutas: /<lang>/servicios.html, /<lang>/servicios/<slug>.html, /<lang>/aviso-legal.html, /<lang>/privacidad.html, /<lang>/cookies.html
const SERVICIOS_TXT = {
  servicios: {
    es: { t: 'Servicios inmobiliarios en Roses: NIE y cédula', d: 'Valoración gratuita, NIE, cédula de habitabilidad, certificado energético, seguros e hipotecas en Roses y la Costa Brava. Te acompañamos.' },
    ca: { t: 'Serveis immobiliaris a Roses: NIE i cèdula', d: "Valoració gratuïta, NIE, cèdula d'habitabilitat, certificat energètic, assegurances i hipoteques a Roses i la Costa Brava. T'acompanyem." },
    en: { t: 'Real estate services in Roses: NIE & permits', d: 'Free valuation, NIE number, habitability certificate, energy certificate, insurance and mortgages in Roses and the Costa Brava. We guide you through it.' },
    fr: { t: 'Services immobiliers à Roses : NIE et permis', d: "Estimation gratuite, NIE, certificat d'habitabilité, certificat énergétique, assurances et prêts à Roses et sur la Costa Brava. Nous vous accompagnons." },
  },
  'certificado-energetico': {
    ca: { t: 'Certificat energètic a Roses i la Costa Brava', d: "Gestionem el certificat d'eficiència energètica del teu habitatge a Roses i la Costa Brava: visita tècnica, registre a l'ICAEN i lliurament del document." },
    en: { t: 'Energy certificate in Roses and Costa Brava', d: "We arrange your home's energy efficiency certificate in Roses and the Costa Brava: technical visit, registration with ICAEN and delivery of the document." },
    fr: { t: 'Certificat énergétique à Roses et Costa Brava', d: "Nous gérons le certificat énergétique de votre logement à Roses et sur la Costa Brava : visite technique, enregistrement à l'ICAEN et remise du document." },
  },
  nie: {
    ca: { t: 'Gestió del NIE a Roses i la Costa Brava', d: "T'acompanyem en tot el tràmit del NIE a Roses i la Costa Brava, pas imprescindible per comprar, treballar o instal·lar-te a Espanya." },
    en: { t: 'NIE number service in Roses and Costa Brava', d: 'We guide you through the whole NIE process in Roses and the Costa Brava, an essential step to buy, work or settle in Spain.' },
    fr: { t: 'Obtention du NIE à Roses et Costa Brava', d: "Nous vous accompagnons dans toute la démarche du NIE à Roses et sur la Costa Brava, étape indispensable pour acheter, travailler ou s'installer en Espagne." },
  },
  'cedula-habitabilidad': {
    ca: { t: "Cèdula d'habitabilitat a Roses i la Costa Brava", d: "Gestionem la cèdula d'habitabilitat del teu habitatge a Roses i la Costa Brava, document clau per vendre, llogar o donar d'alta els subministraments." },
    en: { t: 'Habitability certificate in Roses, Costa Brava', d: 'We arrange the habitability certificate (cédula) for your home in Roses and the Costa Brava, a key document to sell, rent or connect utilities.' },
    fr: { t: "Certificat d'habitabilité à Roses, Costa Brava", d: "Nous gérons le certificat d'habitabilité (cédula) de votre logement à Roses et sur la Costa Brava, clé pour vendre, louer ou ouvrir les compteurs." },
  },
  'valoracion-gratuita': {
    ca: { t: 'Valoració gratuïta del teu habitatge a Roses', d: 'Valoració gratuïta i sense compromís de la teva propietat a Roses i la Costa Brava, basada en vendes reals recents de la zona.' },
    en: { t: 'Free home valuation in Roses and Costa Brava', d: 'Free, no-obligation valuation of your property in Roses and the Costa Brava, based on recent real sales in the area.' },
    fr: { t: 'Estimation gratuite de votre bien à Roses', d: "Estimation gratuite et sans engagement de votre bien à Roses et sur la Costa Brava, basée sur des ventes réelles récentes dans la zone." },
  },
  'seguros-hogar': {
    ca: { t: 'Assegurances a Roses: llar, vida, cotxe i més', d: "T'ajudem a contractar qualsevol tipus d'assegurança a Roses i la Costa Brava: llar, vida, comunitat, cotxe, salut i decessos, amb les millors condicions." },
    en: { t: 'Insurance in Roses: home, life, car & more', d: 'We help you take out any type of insurance in Roses and the Costa Brava: home, life, community, car, health and funeral cover, on the best terms.' },
    fr: { t: 'Assurances à Roses : habitation, vie, auto…', d: "Nous vous aidons à souscrire tout type d'assurance à Roses et sur la Costa Brava : habitation, vie, copropriété, auto, santé, obsèques." },
  },
  hipotecas: {
    ca: { t: 'Hipoteques a Roses i Costa Brava, fins al 100%', d: 'Hipoteques a Roses i la Costa Brava, per a residents i estrangers. Assessorament financer i broker hipotecari, inclosa la hipoteca jove fins al 100%.' },
    en: { t: 'Mortgages in Roses and Costa Brava, up to 100%', d: 'Mortgages in Roses and the Costa Brava for residents and foreigners. Financial advice and brokerage, including young-buyer loans up to 100%.' },
    fr: { t: 'Prêts immobiliers à Roses, jusqu\'à 100 %', d: "Prêts immobiliers à Roses et sur la Costa Brava, pour résidents et étrangers. Conseil financier et courtage, dont le prêt jeune jusqu'à 100 %." },
  },
};
const SLUGS_SERVICIO = ['certificado-energetico', 'nie', 'cedula-habitabilidad', 'valoracion-gratuita', 'seguros-hogar', 'hipotecas'];
const LEGALES_TXT = {
  'aviso-legal': { vista: 'legal', ca: { t: 'Avís legal', d: "Avís legal d'Ocean Immo, agència immobiliària a Roses (Costa Brava): dades del titular, condicions d'ús i protecció de dades." },
    en: { t: 'Legal notice', d: 'Legal notice of Ocean Immo, real estate agency in Roses (Costa Brava): owner details, terms of use and data protection.' },
    fr: { t: 'Mentions légales', d: "Mentions légales d'Ocean Immo, agence immobilière à Roses (Costa Brava) : titulaire du site, conditions d'utilisation et protection des données." } },
  privacidad: { vista: 'privacidad', ca: { t: 'Política de privadesa', d: "Política de privadesa d'Ocean Immo: quines dades personals tractem, per a què i com pots exercir els teus drets." },
    en: { t: 'Privacy policy', d: 'Ocean Immo privacy policy: what personal data we process, why, and how you can exercise your rights.' },
    fr: { t: 'Politique de confidentialité', d: "Politique de confidentialité d'Ocean Immo : quelles données personnelles nous traitons, pourquoi et comment exercer vos droits." } },
  cookies: { vista: 'cookies', ca: { t: 'Política de cookies', d: "Política de cookies d'Ocean Immo: quines cookies utilitza la web i com configurar-les o rebutjar-les." },
    en: { t: 'Cookie policy', d: 'Ocean Immo cookie policy: which cookies this website uses and how to configure or reject them.' },
    fr: { t: 'Politique de cookies', d: "Politique de cookies d'Ocean Immo : quels cookies utilise ce site et comment les configurer ou les refuser." } },
};
const MIGA_SERV = { ca: 'Serveis', en: 'Services', fr: 'Services' };
const rutaSub = (lang, ruta) => `${lang === 'es' ? '' : lang + '/'}${ruta}`;
function hreflangsSub(ruta) {
  const filas = ['es', ...IDIOMAS].map((l) => `<link rel="alternate" hreflang="${l}" href="${SITE_URL}/${rutaSub(l, ruta)}">`);
  filas.push(`<link rel="alternate" hreflang="x-default" href="${SITE_URL}/${rutaSub('es', ruta)}">`);
  return filas.join('\n');
}
function paginaSub(base, tr, lang, ruta, titulo, desc, vista, migas, nivel, conSufijo = true) {
  const tituloFull = conSufijo ? `${titulo} · Ocean Immo` : titulo;
  const url = `${SITE_URL}/${rutaSub(lang, ruta)}`;
  let html = tr.replace('<html lang="es">', `<html lang="${lang}">`);
  html = html.replace(base.tituloOrig, `<title>${esc(tituloFull)}</title>`);
  const tags = [
    `<meta name="description" content="${esc(desc)}">`,
    `<link rel="canonical" href="${url}">`,
    hreflangsSub(ruta),
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="Ocean Immo">`,
    `<meta property="og:locale" content="${OG_LOCALE[lang]}">`,
    `<meta property="og:title" content="${esc(tituloFull)}">`,
    `<meta property="og:description" content="${esc(desc)}">`,
    `<meta property="og:image" content="${SITE_URL}/og-image.jpg">`,
    `<meta property="og:url" content="${url}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
  ].join('\n');
  html = html.replace(base.descOrig, tags);
  const ld = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: migas.map((m, i) => ({ '@type': 'ListItem', position: i + 1, name: m.name, ...(m.url ? { item: m.url } : {}) })) };
  const inyeccion = `<script>window.__LANG=${JSON.stringify(lang)};window.__HOME_TITLE=${JSON.stringify(TEXTOS.home[lang].title)};window.__PAGE_TITLES=${JSON.stringify({ [vista]: tituloFull })};window.__OPEN_PAGE=${JSON.stringify(vista)};</script>\n` +
    `<style id="oc-preload">#home{display:none}#page-${vista}{display:block}</style>\n` +
    `<script type="application/ld+json">${JSON.stringify(ld)}</script>\n`;
  html = html.replace('</head>', `${inyeccion}</head>`);
  html = html.replace(/(["'(])\.\//g, `$1${nivel}`);
  return html;
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function decode(s) {
  return s.replace(/&(#x?[0-9a-f]+|amp|lt|gt|quot|apos|nbsp);/gi, (m, e) => {
    const k = e.toLowerCase();
    if (k === 'amp') return '&'; if (k === 'lt') return '<'; if (k === 'gt') return '>';
    if (k === 'quot') return '"'; if (k === 'apos') return "'"; if (k === 'nbsp') return ' ';
    return k[1] === 'x' ? String.fromCodePoint(parseInt(k.slice(2), 16)) : String.fromCodePoint(parseInt(k.slice(1), 10));
  });
}
const escText = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function leerDiccionario(html) {
  const m = html.match(/const I18N = (\{[\s\S]*?\});\n/);
  if (!m) throw new Error('No se encuentra el diccionario I18N en index.html');
  return JSON.parse(m[1]);
}

// Traduce los textos del HTML igual que hace applyLang() en el navegador: cada texto
// (recortado) que esté en el diccionario se cambia; los <script>, <style> y comentarios no se tocan.
function traducirHtml(html, dict) {
  const partes = html.split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<noscript[\s\S]*?<\/noscript>|<!--[\s\S]*?-->)/gi);
  let traducidos = 0;
  for (let i = 0; i < partes.length; i += 2) {   // las posiciones pares son HTML normal
    partes[i] = partes[i]
      .replace(/>([^<>]+)</g, (todo, texto) => {
        const recortado = decode(texto.trim());
        if (!recortado) return todo;
        const destino = dict[recortado];
        if (destino === undefined) return todo;
        traducidos++;
        const lead = texto.match(/^\s*/)[0], trail = texto.match(/\s*$/)[0];
        return `>${lead}${escText(destino)}${trail}<`;
      })
      .replace(/placeholder="([^"]*)"/g, (todo, v) => {
        const destino = dict['PH::' + decode(v)];
        return destino === undefined ? todo : `placeholder="${esc(destino)}"`;
      });
  }
  return { html: partes.join(''), traducidos };
}

const archivoDe = (pagina) => (pagina === 'comprar' ? 'comprar.html' : /^comprar\//.test(pagina) ? pagina + '.html' : '');
function hreflangs(pagina) {
  const ruta = (lang) => `${SITE_URL}/${lang === 'es' ? '' : lang + '/'}${archivoDe(pagina)}`;
  const filas = ['es', ...IDIOMAS].map((l) => `<link rel="alternate" hreflang="${l}" href="${ruta(l)}">`);
  filas.push(`<link rel="alternate" hreflang="x-default" href="${ruta('es')}">`);
  return filas.join('\n');
}

function etiquetas(lang, pagina, titulo, desc) {
  const url = `${SITE_URL}/${lang}/${archivoDe(pagina)}`;
  return [
    `<link rel="canonical" href="${url}">`,
    hreflangs(pagina),
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="Ocean Immo">`,
    `<meta property="og:locale" content="${OG_LOCALE[lang]}">`,
    `<meta property="og:title" content="${esc(titulo)}">`,
    `<meta property="og:description" content="${esc(desc)}">`,
    `<meta property="og:image" content="${SITE_URL}/og-image.jpg">`,
    `<meta property="og:url" content="${url}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:image" content="${SITE_URL}/og-image.jpg">`,
  ].join('\n');
}

function main() {
  let indexHtml = fs.readFileSync(INDEX_FILE, 'utf8');
  indexHtml = indexHtml.replace(/<!--og-home-->[\s\S]*?<!--\/og-home-->\n?/, '');
  // El diccionario I18N vive ahora en assets/app.js (antes estaba dentro de index.html).
  const fuenteDict = fs.existsSync('assets/app.js') ? fs.readFileSync('assets/app.js', 'utf8') : indexHtml;
  const dict = leerDiccionario(fuenteDict);

  const tituloOrig = indexHtml.match(/<title>[^<]*<\/title>/);
  const descOrig = indexHtml.match(/<meta name="description" content="[^"]*">/);
  if (!tituloOrig || !descOrig) throw new Error('No se encuentra <title> o <meta description> en index.html');

  for (const lang of IDIOMAS) {
    if (!dict[lang]) throw new Error(`El diccionario no tiene el idioma ${lang}`);
    fs.mkdirSync(lang, { recursive: true });

    for (const pagina of ['home', 'comprar']) {
      const t = TEXTOS[pagina][lang];
      const titulo = pagina === 'home' ? t.title : `${t.title} · Ocean Immo`;
      const tr = traducirHtml(indexHtml, dict[lang]);
      let html = tr.html;

      if (pagina === 'comprar' && dict[lang]['Propiedades en venta']) html = html.replace(`<h2 class="pg-title">${esc(dict[lang]['Propiedades en venta'])}</h2>`, `<h2 class="pg-title">${esc(TEXTOS.comprar[lang].title)}</h2>`);
      html = html.replace('<html lang="es">', `<html lang="${lang}">`);
      html = html.replace(tituloOrig[0], `<title>${esc(titulo)}</title>`);
      html = html.replace(descOrig[0], `<meta name="description" content="${esc(t.desc)}">\n${etiquetas(lang, pagina, titulo, t.desc)}`);

      const homeTitulo = TEXTOS.home[lang].title;
      const comprarTitulo = `${TEXTOS.comprar[lang].title} · Ocean Immo`;
      let inyeccion =
        `<script>window.__LANG=${JSON.stringify(lang)};window.__HOME_TITLE=${JSON.stringify(homeTitulo)};` +
        `window.__PAGE_TITLES=${JSON.stringify({ comprar: comprarTitulo })};` +
        (pagina === 'comprar' ? `window.__OPEN_PAGE="comprar";` : '') + `</script>\n`;
      if (pagina === 'comprar') inyeccion += `<style id="oc-preload">#home{display:none}#page-comprar{display:block}</style>\n`;
      const ld = {
        '@context': 'https://schema.org', '@type': 'BreadcrumbList',
        itemListElement: pagina === 'home'
          ? [{ '@type': 'ListItem', position: 1, name: MIGAS[lang].inicio }]
          : [{ '@type': 'ListItem', position: 1, name: MIGAS[lang].inicio, item: `${SITE_URL}/${lang}/` },
             { '@type': 'ListItem', position: 2, name: MIGAS[lang].comprar }],
      };
      inyeccion += `<script type="application/ld+json">${JSON.stringify(ld)}</script>\n`;
      html = html.replace('</head>', `${inyeccion}</head>`);

      // La página está una carpeta más adentro: se suben las rutas relativas un nivel.
      html = html.replace(/(["'(])\.\//g, '$1../');
      html = html.replace(/href="servicios\//g, 'href="../servicios/');

      const salida = path.join(lang, pagina === 'home' ? 'index.html' : 'comprar.html');
      fs.writeFileSync(salida, html);
      console.log(`${salida}: ${tr.traducidos} textos traducidos`);
    }
  }


  // ---- Páginas por tipo en cada idioma: /<lang>/comprar/<tipo>.html ----
  const TIPOS_L = {
    piso:    { tf: 'Piso',                        ca: 'Pisos', en: 'Apartments', fr: 'Appartements' },
    atico:   { tf: 'Ático',                       ca: 'Àtics', en: 'Penthouses', fr: 'Penthouses' },
    duplex:  { tf: 'Dúplex',                      ca: 'Dúplex', en: 'Duplexes', fr: 'Duplex' },
    estudio: { tf: 'Estudio',                     ca: 'Estudis', en: 'Studios', fr: 'Studios' },
    casa:    { tf: 'Casa / Chalet,Casa adosada',  ca: 'Cases i xalets', en: 'Houses and villas', fr: 'Maisons et villas' },
    terreno: { tf: 'Finca rústica,Solar Urbano',  ca: 'Terrenys', en: 'Land', fr: 'Terrains' },
    garaje:  { tf: 'Garaje / Parking',            ca: 'Garatges i aparcaments', en: 'Garages and parking', fr: 'Garages et parkings' },
    local:   { tf: 'Local Comercial',             ca: 'Locals comercials', en: 'Commercial premises', fr: 'Locaux commerciaux' },
  };
  const TIPO_FRASE = {
    ca: (l) => `${l} en venda a Roses i la Costa Brava`, en: (l) => `${l} for sale in Roses and the Costa Brava`, fr: (l) => `${l} à vendre à Roses et sur la Costa Brava`,
  };
  const TIPO_DESC = {
    ca: (l) => `${l} en venda a Roses i voltants (Costa Brava). Cartera actualitzada cada dia per Ocean Immo, amb atenció en quatre idiomes.`,
    en: (l) => `${l} for sale in Roses and surroundings (Costa Brava). Portfolio updated daily by Ocean Immo, with service in four languages.`,
    fr: (l) => `${l} à vendre à Roses et alentours (Costa Brava). Offre mise à jour chaque jour par Ocean Immo, avec un service en quatre langues.`,
  };
  for (const lang of IDIOMAS) {
    const tr = traducirHtml(indexHtml, dict[lang]);
    const h2es = dict[lang]['Propiedades en venta'];
    fs.mkdirSync(`${lang}/comprar`, { recursive: true });
    for (const [slug, T] of Object.entries(TIPOS_L)) {
      const label = T[lang];
      const h1 = TIPO_FRASE[lang](label);
      const desc = TIPO_DESC[lang](label);
      const titulo = (h1 + ' · Ocean Immo').length <= 60 ? `${h1} · Ocean Immo` : h1;
      let html = tr.html;
      html = html.replace('<html lang="es">', `<html lang="${lang}">`);
      html = html.replace(tituloOrig[0], `<title>${esc(titulo)}</title>`);
      html = html.replace(descOrig[0], `<meta name="description" content="${esc(desc)}">\n${etiquetas(lang, `comprar/${slug}`, titulo, desc)}`);
      if (h2es) html = html.replace(`<h2 class="pg-title">${esc(h2es)}</h2>`, `<h2 class="pg-title">${esc(h1)}</h2>`);
      const homeTitulo = TEXTOS.home[lang].title;
      let inyeccion =
        `<script>window.__LANG=${JSON.stringify(lang)};window.__HOME_TITLE=${JSON.stringify(homeTitulo)};` +
        `window.__PAGE_TITLES=${JSON.stringify({ comprar: titulo })};window.__OPEN_PAGE="comprar";window.__OPEN_TIPO_FILTER=${JSON.stringify(T.tf)};</script>\n` +
        `<style id="oc-preload">#home{display:none}#page-comprar{display:block}</style>\n`;
      const ld = {
        '@context': 'https://schema.org', '@type': 'BreadcrumbList',
        itemListElement: [{ '@type': 'ListItem', position: 1, name: MIGAS[lang].inicio, item: `${SITE_URL}/${lang}/` },
          { '@type': 'ListItem', position: 2, name: MIGAS[lang].comprar, item: `${SITE_URL}/${lang}/comprar.html` },
          { '@type': 'ListItem', position: 3, name: label }],
      };
      inyeccion += `<script type="application/ld+json">${JSON.stringify(ld)}</script>\n`;
      html = html.replace('</head>', `${inyeccion}</head>`);
      html = html.replace(/(["'(])\.\//g, '$1../../');
      html = html.replace(/href="servicios\//g, 'href="../../servicios/');
      fs.writeFileSync(`${lang}/comprar/${slug}.html`, html);
    }
    console.log(`${lang}/comprar/: ${Object.keys(TIPOS_L).length} páginas por tipo`);
  }

  // hreflang también en las páginas por tipo en español
  for (const slug of Object.keys(TIPOS_L)) {
    const f = `comprar/${slug}.html`;
    if (!fs.existsSync(f)) continue;
    let c = fs.readFileSync(f, 'utf8');
    if (c.includes('hreflang="en"')) continue;
    c = c.replace(/(<link rel="canonical" href="[^"]*">\n?)/, `$1${hreflangs(`comprar/${slug}`)}\n`);
    fs.writeFileSync(f, c);
  }

  // ---- Servicios y legales por idioma ----
  {
    const base = { tituloOrig: tituloOrig[0], descOrig: descOrig[0] };
    let nSub = 0;
    for (const lang of IDIOMAS) {
      const tr = traducirHtml(indexHtml, dict[lang]).html;
      const raiz = `${SITE_URL}/${lang}/`;
      fs.mkdirSync(`${lang}/servicios`, { recursive: true });
      // /<lang>/servicios.html
      {
        const t = SERVICIOS_TXT.servicios[lang];
        fs.writeFileSync(`${lang}/servicios.html`, paginaSub(base, tr, lang, 'servicios.html', t.t, t.d, 'servicios',
          [{ name: MIGAS[lang].inicio, url: raiz }, { name: MIGA_SERV[lang] }], '../'));
        nSub++;
      }
      for (const slug of SLUGS_SERVICIO) {
        const t = SERVICIOS_TXT[slug][lang];
        fs.writeFileSync(`${lang}/servicios/${slug}.html`, paginaSub(base, tr, lang, `servicios/${slug}.html`, t.t, t.d, `servicio-${slug}`,
          [{ name: MIGAS[lang].inicio, url: raiz }, { name: MIGA_SERV[lang], url: `${raiz}servicios.html` }, { name: t.t }], '../../'));
        nSub++;
      }
      for (const [archivo, L] of Object.entries(LEGALES_TXT)) {
        const t = L[lang];
        fs.writeFileSync(`${lang}/${archivo}.html`, paginaSub(base, tr, lang, `${archivo}.html`, t.t, t.d, L.vista,
          [{ name: MIGAS[lang].inicio, url: raiz }, { name: t.t }], '../'));
        nSub++;
      }
    }
    // hreflang en las páginas en español (se generan antes en generate-listing-pages.mjs)
    const esRutas = ['servicios.html', ...SLUGS_SERVICIO.map((x) => `servicios/${x}.html`), ...Object.keys(LEGALES_TXT).map((x) => `${x}.html`)];
    for (const ruta of esRutas) {
      if (!fs.existsSync(ruta)) continue;
      let c = fs.readFileSync(ruta, 'utf8');
      c = c.replace(/<link rel="alternate" hreflang="[^"]*" href="[^"]*">\n?/g, '');
      c = c.replace(/(<link rel="canonical" href="[^"]*">\n)/, `$1${hreflangsSub(ruta)}\n`);
      fs.writeFileSync(ruta, c);
    }
    console.log(`Servicios y legales por idioma: ${nSub} páginas (${IDIOMAS.length} idiomas)`);
  }

  // hreflang en /comprar.html (español), generado antes por generate-listing-pages.mjs.
  if (fs.existsSync('comprar.html')) {
    let c = fs.readFileSync('comprar.html', 'utf8');
    c = c.replace(/<link rel="alternate" hreflang="[^"]*" href="[^"]*">\n?/g, '');
    c = c.replace(/(<link rel="canonical" href="[^"]*">\n)/, `$1${hreflangs('comprar')}\n`);
    fs.writeFileSync('comprar.html', c);
    console.log('comprar.html: hreflang añadido');
  }
}

main();
