// Pasa los títulos de las propiedades (TODO EN MAYÚSCULAS, con emojis y signos ¡ !) a minúsculas normales
// y mantiene la mayúscula de los nombres de lugar. Unifica "Santa Margarita" -> "Santa Margarida".
// Si una propiedad llega sin título, le pone uno con su tipo, metros y población.
// Se ejecuta tras sincronizar con Inmoweb y antes de generar las páginas. Se puede repetir sin que cambie nada más.
import fs from 'node:fs';

const FILE = process.argv[2] || 'properties.json';

const LUGARES = [
  'Roses', 'Empuriabrava', 'Santa Margarida', "Castelló d'Empúries", 'Puig Rom', 'Mas Matas', 'Mas Oliva',
  'Palau-saverdera', 'Garriguella', 'Vilajuïga', 'Figueres', 'Pau', 'Pedret i Marzà', 'Sant Martí de Llémena',
  'Costa Brava', 'Cap de Creus', 'Cadaqués', 'Llançà', 'Peralada', 'Canyelles', 'Ciutadella', 'Girona',
  'Els Grecs', 'Sant Pere Pescador', "L'Escala", 'Catalunya', 'Cataluña', 'Catalonia', 'Canigó',
];
const ADJ_EN = ['Catalan'];   // solo en inglés se escribe con mayúscula

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const reLugar = (nombre) => new RegExp(`(?<![\\p{L}])${esc(nombre)}(?![\\p{L}])`, 'giu');

function limpiar(t, lang) {
  let s = String(t ?? '');
  if (!s.trim()) return s;
  // 1) emojis y signos decorativos
  s = s.replace(/[\p{Extended_Pictographic}️‍]/gu, '').replace(/[¡!]+/g, '');
  s = s.replace(/\s+/g, ' ').replace(/^[\s\-–—·,.]+|[\s\-–—·,]+$/g, '').trim();
  // 2) Santa Margarita -> Santa Margarida
  s = s.replace(/Santa\s+Margarita/gi, (m) => (m === m.toUpperCase() ? 'SANTA MARGARIDA' : 'Santa Margarida'));
  // 3) mayúsculas -> minúsculas normales
  const letras = s.replace(/[^A-Za-zÀ-ÿ]/g, '');
  const mayus = letras.replace(/[^A-ZÀ-ÖØ-Þ]/g, '');
  if (letras && mayus.length / letras.length >= 0.6) {
    s = s.toLowerCase();
    s = s.replace(/(\d)\s*m²/g, '$1 m²').replace(/(\d)\s+m(?![²\p{L}])/gu, '$1 m');
    s = s.charAt(0).toUpperCase() + s.slice(1);
  }
  // 4) nombres de lugar con su mayúscula
  const nombres = lang === 'en' ? [...LUGARES, ...ADJ_EN] : LUGARES;
  for (const n of nombres) s = s.replace(reLugar(n), n);
  s = s.replace(/Pedret\s+(?:y|i)\s+Marzà/gi, 'Pedret i Marzà');
  s = s.replace(/(\d)\s*M²/g, '$1 m²').replace(/(\d)m(?![²\p{L}])/gu, '$1 m').replace(/\bentierement\b/gi, (m) => (m[0] === 'E' ? 'Entièrement' : 'entièrement'));
  s = s.replace(/^([a-zà-ÿ])/, (c) => c.toUpperCase());
  return s.replace(/\s+/g, ' ').trim();
}

const fmtNum = (n) => Math.round(Number(n)).toLocaleString('es-ES');
function tituloPorDefecto(p) {
  const tipo = String(p.tipo || 'Propiedad').trim();
  const tipoTxt = tipo.charAt(0).toUpperCase() + tipo.slice(1).toLowerCase();
  const donde = String(p.poblacion || p.zona || '').trim();
  const m2 = Number(p.m2) > 0 ? ` de ${fmtNum(p.m2)} m²` : '';
  return `${tipoTxt}${m2}${donde ? ' en ' + donde : ''}`;
}

const data = JSON.parse(fs.readFileSync(FILE, 'utf8'));
let cambios = 0, rellenados = 0;
for (const p of data.propiedades || []) {
  for (const [campo, lang] of [['titulo', 'es'], ['tituloCa', 'ca'], ['tituloFr', 'fr'], ['tituloEn', 'en']]) {
    if (typeof p[campo] !== 'string') continue;
    const nuevo = limpiar(p[campo], lang);
    if (nuevo !== p[campo]) { p[campo] = nuevo; cambios++; }
  }
  if (!String(p.titulo || '').trim()) { p.titulo = tituloPorDefecto(p); rellenados++; }
  // Nombres de barrio unificados en los datos: Santa Margarida (no Margarita) y Mas Matas (no Mates)
  for (const campo of ['zona', 'poblacion']) {
    if (typeof p[campo] !== 'string') continue;
    const n = p[campo].replace(/Santa\s+Margarita/gi, 'Santa Margarida').replace(/\bMas\s+Mates\b/gi, 'Mas Matas');
    if (n !== p[campo]) { p[campo] = n; cambios++; }
  }
}
fs.writeFileSync(FILE, JSON.stringify(data, null, 2));
console.log(`Títulos normalizados: ${cambios} cambios, ${rellenados} títulos vacíos rellenados`);
