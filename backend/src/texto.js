/** Quita acentos y mayúsculas: "Ibáñez" y "ibanez" quedan iguales. */
const normalizar = (texto) =>
  texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

/** Texto por el que se busca y se ordena a cada persona. */
const textoDeBusqueda = ({ apellido, nombre, legajo, documento, email }) =>
  normalizar([apellido, nombre, legajo, documento, email].join(" "));

module.exports = { normalizar, textoDeBusqueda };
