const { z } = require("zod");
const { AREAS, ESTADOS, MOVIMIENTOS } = require("./dominio");

const texto = (maximo) =>
  z
    .string("Completá este dato.")
    .trim()
    .min(1, "Completá este dato.")
    .max(maximo, `Usá hasta ${maximo} caracteres.`);

const area = z.enum(AREAS, "Elegí un área de la lista.");

const editables = {
  email: texto(120)
    .toLowerCase()
    .pipe(z.email("Escribí un correo válido, como nombre@empresa.com.")),
  domicilio: texto(160),
  area,
  puesto: texto(80),
};

const empleadoNuevo = z.object({
  legajo: texto(12)
    .toUpperCase()
    .regex(/^[A-Z0-9-]{3,12}$/, "Usá de 3 a 12 letras, números o guiones."),
  nombre: texto(60),
  apellido: texto(60),
  documento: texto(20)
    .toUpperCase()
    .transform((valor) => valor.replace(/[.\s-]/g, ""))
    .pipe(
      z
        .string()
        .regex(/^[A-Z0-9]{6,12}$/, "Usá de 6 a 12 números o letras."),
    ),
  ...editables,
});

const empleadoEditado = z
  .strictObject(editables)
  .partial()
  .refine((datos) => Object.keys(datos).length > 0, "No hay datos para cambiar.");

const fecha = z.iso.date("Usá una fecha con el formato AAAA-MM-DD.");

const filtros = {
  fecha: fecha.optional(),
  buscar: z.string("Escribí un solo texto para buscar.").trim().max(80).optional(),
  area: area.optional(),
  estado: z.enum([...Object.values(ESTADOS), "todos"]).default(ESTADOS.ACTIVO),
};

module.exports = {
  empleadoNuevo,
  empleadoEditado,
  identificador: z.object({ id: z.coerce.number().int().positive() }),
  exportacion: z.object(filtros),
  listado: z.object({
    ...filtros,
    orden: z.enum(["apellido", "legajo", "area", "ingreso"]).default("apellido"),
    sentido: z.enum(["asc", "desc"]).default("asc"),
    pagina: z.coerce.number().int().positive().default(1),
    porPagina: z.coerce.number().int().min(1).max(100).default(12),
  }),
  soloFecha: z.object({ fecha: fecha.optional() }),
  actividad: z.object({
    antesDe: z.coerce.number().int().positive().optional(),
    tipo: z.enum(Object.values(MOVIMIENTOS)).optional(),
    limite: z.coerce.number().int().min(1).max(100).default(20),
  }),
  credenciales: z.object({
    usuario: texto(60).toLowerCase(),
    clave: z.string("Completá este dato.").min(1, "Completá este dato.").max(200),
  }),
};
