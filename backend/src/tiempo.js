// Argentina no usa horario de verano, así que el desfase es constante.
const DESFASE = "-03:00";
const DESFASE_SQL = "-3 hours";
const DESFASE_MS = 3 * 60 * 60 * 1000;

/** Día calendario en Argentina (AAAA-MM-DD) de un instante. */
const diaLocal = (instante) =>
  new Date(instante.getTime() - DESFASE_MS).toISOString().slice(0, 10);

/** Último milisegundo del día en Argentina, como texto ISO en UTC. */
const finDelDia = (dia) =>
  new Date(`${dia}T23:59:59.999${DESFASE}`).toISOString();

module.exports = { DESFASE_SQL, diaLocal, finDelDia };
