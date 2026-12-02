// Regla de propiedades vendidas (Plan SEO, Fase 2):
//   - Vendida hace menos de 3 meses: la ficha se mantiene (con aviso "Vendida" y propiedades similares).
//   - Pasados 3 meses: la ficha pasa a ser una redirección a la zona/tipo (lo hace redirigir-vendidas.mjs)
//     y deja de salir en el sitemap, en los listados y en las búsquedas de la web.
// Inmoweb no dice CUÁNDO se vendió una propiedad, así que aquí se apunta el día en que la vemos
// vendida por primera vez, en vendidas.json (se guarda en el repositorio entre ejecuciones).
// Se ejecuta tras sincronizar con Inmoweb y antes de generar las páginas.
import fs from 'node:fs';

const DIAS = 90;
const FILE = process.argv[2] || 'properties.json';
const REGISTRO = 'vendidas.json';
const hoy = new Date().toISOString().slice(0, 10);
const dias = (desde) => Math.floor((Date.parse(hoy) - Date.parse(desde)) / 86400000);

const data = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const reg = fs.existsSync(REGISTRO) ? JSON.parse(fs.readFileSync(REGISTRO, 'utf8')) : {};
const ref = (p) => String(p.referencia || '').replace(/[^a-zA-Z0-9_-]/g, '');

let nuevas = 0, quitadas = 0, antiguas = 0;
const vigentes = [];
for (const p of data.propiedades || []) {
  const r = ref(p);
  if (!r) { vigentes.push(p); continue; }
  if (p.vendido) {
    if (!reg[r]) { reg[r] = { fecha: hoy }; nuevas++; }
    Object.assign(reg[r], { tipo: p.tipo || '', zona: p.zona || '', poblacion: p.poblacion || '', titulo: p.titulo || '' });
    p.fechaVenta = reg[r].fecha;
    if (dias(reg[r].fecha) >= DIAS) { antiguas++; continue; }   // sale de la web (queda solo la redirección)
  } else if (reg[r]) {
    delete reg[r]; quitadas++;                                   // vuelve a estar a la venta
  }
  vigentes.push(p);
}
data.propiedades = vigentes;
fs.writeFileSync(FILE, JSON.stringify(data, null, 2) + '\n');
fs.writeFileSync(REGISTRO, JSON.stringify(reg, null, 2) + '\n');
console.log(`Vendidas: ${Object.keys(reg).length} en el registro · ${nuevas} nuevas hoy · ${antiguas} con más de ${DIAS} días (pasan a redirección) · ${quitadas} de nuevo a la venta`);
