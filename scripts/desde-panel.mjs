// Convierte el fichero web.json del panel al mismo formato que la web ya usaba con Inmoweb
const TIPO = { solar: 'Solar Urbano', parcela: 'Solar Urbano', local: 'Local comercial' };
const OPER = { alquiler: 'Alquiler', alquiler_vacacional: 'Alquiler', alquiler_opcion_compra: 'Alquiler' };
const pos = (...v) => { for (const x of v) { const n = Number(x); if (x != null && !isNaN(n) && n > 0) return n; } return null; };
const si = (v) => v === true || v === 1 || /^(s[ií]|1|true)$/i.test(String(v ?? ''));
function caracteristicas(d, extras) {
  const f = [];
  if (d.piscina && !/^no/i.test(d.piscina)) f.push(si(d.piscina) ? 'Piscina' : `Piscina ${String(d.piscina).toLowerCase()}`);
  if (d.jardin && !/^no/i.test(d.jardin)) f.push(si(d.jardin) ? 'Jardín' : `Jardín ${String(d.jardin).toLowerCase()}`);
  if ((d.garaje && !/^no/i.test(d.garaje)) || d.plazas_garaje) f.push('Garaje');
  if (d.parking && !/^no/i.test(d.parking)) f.push('Parking');
  if (d.amueblado && !/^no/i.test(d.amueblado)) f.push(/semi/i.test(d.amueblado) ? 'Semi amueblado' : 'Amueblado');
  if (d.vistas) f.push(/^(a|al|a la|a los)\s/i.test(d.vistas) ? `Vistas ${d.vistas.toLowerCase()}` : `Vistas a ${d.vistas.toLowerCase()}`);
  if (d.orientacion) f.push(`Orientación ${String(d.orientacion).toLowerCase()}`);
  if (d.calefaccion && !/^no/i.test(d.calefaccion)) f.push(si(d.calefaccion) ? (d.tipo_calefaccion ? `Calefacción ${String(d.tipo_calefaccion).toLowerCase()}` : 'Calefacción') : `Calefacción ${String(d.calefaccion).toLowerCase()}`);
  if (d.terraza && !/^no/i.test(d.terraza)) f.push(d.sup_terraza ? `Terraza (${d.sup_terraza} m²)` : 'Terraza');
  for (const e of extras || []) if (!f.includes(e)) f.push(e);
  return f;
}
export function desdePanel(json) {
  return (json.inmuebles || []).map((i) => {
    const d = i.detalles || {};
    const t = (k) => (i.titulo?.[k] || '').trim() || null;
    const x = (k) => (i.descripcion?.[k] || '').trim() || null;
    const vendido = i.estado === 'vendido' || (i.etiquetas || []).some((e) => /vend/i.test(e));
    const reservado = !vendido && (i.estado === 'reservado' || (i.etiquetas || []).some((e) => /reserv/i.test(e)));
    const etiquetas = [...(i.etiquetas || [])];
    if (vendido && !etiquetas.some((e) => /vend/i.test(e))) etiquetas.unshift('Vendido');
    if (reservado && !etiquetas.some((e) => /reserv/i.test(e))) etiquetas.unshift('Reservado');
    const m2 = pos(i.m2_construidos, i.m2_utiles, i.m2_parcela);
    const parc = pos(i.m2_parcela);
    return {
      referencia: i.ref,
      titulo: t('es') || '', descripcion: x('es') || '',
      tituloCa: t('ca'), descripcionCa: x('ca'), tituloFr: t('fr'), descripcionFr: x('fr'), tituloEn: t('en'), descripcionEn: x('en'),
      operacion: OPER[i.operacion] || 'Venta',
      zona: i.zona || i.municipio || '',
      // Empuriabrava es una zona de Castelló d'Empúries, pero la web la trata como población propia
      poblacion: /empuriabrava/i.test(i.zona || '') ? 'Empuriabrava' : (i.municipio || i.zona || ''),
      tipo: TIPO[i.tipo] || i.tipo_texto || '',
      precio: i.precio != null ? String(i.precio) : '',
      m2,
      m2Parcela: parc && parc !== m2 ? parc : null,
      habitaciones: i.dormitorios || '',
      banos: Number(i.banos) || null,
      fotos: i.fotos || [],
      anioConstruccion: d.anio_construccion ? String(d.anio_construccion) : null,
      certEnergetica: '',
      certConsumoLetra: d.cert_consumo || '', certConsumoValor: d.consumo_valor != null ? String(d.consumo_valor) : '',
      certEmisionesLetra: d.cert_emisiones || '', certEmisionesValor: d.emisiones_valor != null ? String(d.emisiones_valor) : '',
      caracteristicas: caracteristicas(d, i.extras),
      modalidad: i.operacion === 'alquiler_vacacional' ? 'Vacacional' : null,
      etiquetas, vendido, reservado,
      videos: i.videos || [],
    };
  });
}
