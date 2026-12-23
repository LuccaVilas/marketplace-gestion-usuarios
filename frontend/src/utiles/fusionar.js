/**
 * Combina dos ediciones simultáneas de la misma persona, campo por campo.
 *
 * `base` es lo que veía quien edita, `propio` lo que escribió y `actual` lo que
 * otra cuenta ya guardó. Si solo una parte tocó un campo, gana ese cambio. Si
 * lo tocaron las dos con valores distintos, es un conflicto y decide quien edita.
 */
export function fusionar(base, propio, actual) {
  const valores = {};
  const conflictos = [];

  for (const campo of Object.keys(propio)) {
    const loCambie = propio[campo] !== base[campo];
    const loCambiaron = actual[campo] !== base[campo];

    valores[campo] = loCambie ? propio[campo] : actual[campo];
    if (loCambie && loCambiaron && propio[campo] !== actual[campo]) {
      conflictos.push(campo);
    }
  }
  return { valores, conflictos };
}
