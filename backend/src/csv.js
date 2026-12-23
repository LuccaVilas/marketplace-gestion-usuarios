const SEPARADOR = ";"; // El que espera Excel con configuración regional argentina.
const BOM = "\uFEFF"; // Sin esta marca, Excel muestra mal los acentos.

function celda(valor) {
  let texto = String(valor ?? "");
  // Una celda que empieza así se ejecutaría como fórmula al abrir el archivo.
  if (/^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`;
  return /[";\r\n]/.test(texto) ? `"${texto.replaceAll('"', '""')}"` : texto;
}

module.exports = function aCsv(columnas, filas) {
  const lineas = [
    columnas,
    ...filas.map((fila) => columnas.map((columna) => fila[columna])),
  ];
  return BOM + lineas.map((l) => l.map(celda).join(SEPARADOR)).join("\r\n");
};
