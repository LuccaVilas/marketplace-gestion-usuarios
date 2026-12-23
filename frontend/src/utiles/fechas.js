const ZONA = "America/Argentina/Buenos_Aires";
const DIA_MS = 24 * 60 * 60 * 1000;

const largo = new Intl.DateTimeFormat("es-AR", {
  dateStyle: "long",
  timeZone: "UTC",
});
const mesCorto = new Intl.DateTimeFormat("es-AR", {
  month: "short",
  timeZone: "UTC",
});
const conHora = new Intl.DateTimeFormat("es-AR", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: ZONA,
});
// El formato sueco es AAAA-MM-DD, el mismo que usa la API.
const diaIso = new Intl.DateTimeFormat("sv-SE", {
  dateStyle: "short",
  timeZone: ZONA,
});

const aUtc = (dia) => new Date(`${dia}T00:00:00Z`);

/** "2026-03-05" se lee "5 de marzo de 2026". */
export const formatearDia = (dia) => largo.format(aUtc(dia));
export const formatearMes = (dia) => mesCorto.format(aUtc(dia));
export const formatearInstante = (iso) => conHora.format(new Date(iso));
export const diaDeInstante = (iso) => diaIso.format(new Date(iso));

export const sumarDias = (dia, cantidad) =>
  new Date(aUtc(dia).getTime() + cantidad * DIA_MS).toISOString().slice(0, 10);
export const diasEntre = (desde, hasta) =>
  Math.round((aUtc(hasta) - aUtc(desde)) / DIA_MS);
