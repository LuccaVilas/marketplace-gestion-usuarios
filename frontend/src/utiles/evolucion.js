/** Personas activas en un día: el último valor de la serie hasta esa fecha. */
export function activosEn(serie, dia) {
  let desde = 0;
  let hasta = serie.length;
  while (desde < hasta) {
    const medio = (desde + hasta) >> 1;
    if (serie[medio].dia <= dia) desde = medio + 1;
    else hasta = medio;
  }
  return desde === 0 ? 0 : serie[desde - 1].activos;
}
