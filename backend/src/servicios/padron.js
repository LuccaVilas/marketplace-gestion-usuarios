const { QueryTypes } = require("sequelize");
const { CAMPOS, ESTADOS } = require("../dominio");
const { noEncontrado } = require("../errores");
const { normalizar } = require("../texto");
const { DESFASE_SQL, diaLocal, finDelDia } = require("../tiempo");

const ORDENES = {
  apellido: "busqueda",
  legajo: "legajo",
  area: "area",
  ingreso: "ingreso",
};

const COLUMNAS = [...CAMPOS, "busqueda"];

/**
 * Subconsulta con el padrón a una fecha. Hoy sale directo de `empleados`; una
 * fecha pasada se arma con el último movimiento de cada persona hasta ese
 * día. Las dos tienen las mismas columnas, así que la búsqueda, los filtros
 * y los totales se escriben una sola vez.
 */
function fuente(fecha) {
  if (!fecha) {
    return `SELECT id, version, ${COLUMNAS.join(", ")} FROM empleados`;
  }

  const columnas = COLUMNAS.map(
    (columna) => `json_extract(datos, '$.${columna}') AS ${columna}`,
  );
  return `
    SELECT empleado_id AS id, version, ${columnas.join(", ")}
    FROM (
      SELECT *, ROW_NUMBER() OVER (
        PARTITION BY empleado_id ORDER BY version DESC
      ) AS puesto_en_historial
      FROM movimientos
      WHERE fecha <= $corte
    )
    WHERE puesto_en_historial = 1`;
}

/** Lectura del padrón, tanto el actual como el de cualquier día anterior. */
module.exports = function crearServicioPadron(base, { reloj }) {
  const { sequelize, Empleado, Movimiento } = base;

  // Los valores viajan aparte del SQL: nunca forman parte del texto.
  const consultar = (sql, bind) =>
    sequelize.query(sql, { type: QueryTypes.SELECT, bind });

  /** Las fechas de hoy en adelante equivalen al padrón actual. */
  const fechaPasada = (fecha) =>
    fecha && fecha < diaLocal(reloj()) ? fecha : undefined;

  function filtrar({ fecha, buscar, area, estado }) {
    const condiciones = [];
    const valores = {};

    if (fecha) valores.corte = finDelDia(fecha);
    if (area) {
      condiciones.push("area = $area");
      valores.area = area;
    }
    if (estado !== "todos") {
      condiciones.push("estado = $estado");
      valores.estado = estado;
    }
    // Cada palabra debe aparecer, en cualquier orden: "ana perez" = "perez ana".
    const palabras = normalizar(buscar ?? "")
      .split(/\s+/)
      .filter(Boolean);
    palabras.forEach((palabra, i) => {
      condiciones.push(`instr(busqueda, $palabra${i}) > 0`);
      valores[`palabra${i}`] = palabra;
    });

    const donde = condiciones.length
      ? `WHERE ${condiciones.join(" AND ")}`
      : "";
    return { desde: `FROM (${fuente(fecha)}) ${donde}`, valores };
  }

  /** Agrega a cada fila del pasado qué campos son distintos en la actualidad. */
  async function compararConHoy(filas) {
    const actuales = await Empleado.findAll({
      where: { id: filas.map(({ id }) => id) },
    });
    const porId = new Map(actuales.map((actual) => [actual.id, actual]));

    return filas.map((fila) => {
      const actual = porId.get(fila.id);
      const hoy = Object.fromEntries(
        CAMPOS.filter((campo) => fila[campo] !== actual[campo]).map((campo) => [
          campo,
          actual[campo],
        ]),
      );
      return { ...fila, hoy };
    });
  }

  async function listar({ orden, sentido, pagina, porPagina, ...filtros }) {
    const fecha = fechaPasada(filtros.fecha);
    const { desde, valores } = filtrar({ ...filtros, fecha });
    const direccion = sentido === "desc" ? "DESC" : "ASC";

    const [[{ total }], filas] = await Promise.all([
      consultar(`SELECT COUNT(*) AS total ${desde}`, valores),
      consultar(
        `SELECT id, version, ${CAMPOS.join(", ")} ${desde}
         ORDER BY ${ORDENES[orden]} ${direccion}, busqueda, id
         LIMIT $limite OFFSET $salto`,
        { ...valores, limite: porPagina, salto: (pagina - 1) * porPagina },
      ),
    ]);

    return {
      total,
      pagina,
      paginas: Math.max(1, Math.ceil(total / porPagina)),
      empleados: fecha ? await compararConHoy(filas) : filas,
    };
  }

  /** Todas las filas que cumplen los filtros, para exportar. */
  function exportar(filtros) {
    const { desde, valores } = filtrar({
      ...filtros,
      fecha: fechaPasada(filtros.fecha),
    });
    return consultar(
      `SELECT ${CAMPOS.join(", ")} ${desde} ORDER BY busqueda`,
      valores,
    );
  }

  /** Personas activas por área a una fecha. */
  function areas(fechaPedida) {
    const { desde, valores } = filtrar({
      fecha: fechaPasada(fechaPedida),
      estado: ESTADOS.ACTIVO,
    });
    return consultar(
      `SELECT area, COUNT(*) AS activos ${desde} GROUP BY area ORDER BY area`,
      valores,
    );
  }

  /** Cantidad de personas activas al cierre de cada día en que cambió. */
  async function evolucion() {
    const serie = await consultar(
      `SELECT dia, SUM(SUM(delta)) OVER (ORDER BY dia) AS activos
       FROM (
         SELECT date(fecha, '${DESFASE_SQL}') AS dia,
                CASE tipo WHEN 'baja' THEN -1 ELSE 1 END AS delta
         FROM movimientos
         WHERE tipo IN ('alta', 'baja', 'reingreso')
       )
       GROUP BY dia
       ORDER BY dia`,
    );
    return { hoy: diaLocal(reloj()), serie };
  }

  async function historial(empleadoId) {
    const movimientos = await Movimiento.findAll({
      where: { empleadoId },
      attributes: { exclude: ["datos"] },
      order: [["version", "DESC"]],
    });
    if (movimientos.length === 0) {
      throw noEncontrado("No existe una persona con ese número.");
    }
    return movimientos;
  }

  /**
   * Actividad de todo el padrón, de lo más nuevo a lo más viejo. Pagina por
   * id: los movimientos que entran mientras alguien lee no corren las páginas.
   */
  async function actividad({ antesDe, tipo, limite }) {
    const movimientos = await consultar(
      `SELECT m.id, m.empleado_id AS empleadoId, m.tipo, m.cambios, m.autor,
              m.fecha, e.nombre, e.apellido, e.legajo
       FROM movimientos m JOIN empleados e ON e.id = m.empleado_id
       WHERE ($antesDe IS NULL OR m.id < $antesDe)
         AND ($tipo IS NULL OR m.tipo = $tipo)
       ORDER BY m.id DESC
       LIMIT $limite`,
      { antesDe: antesDe ?? null, tipo: tipo ?? null, limite: limite + 1 },
    );
    const pagina = movimientos.slice(0, limite).map((movimiento) => ({
      ...movimiento,
      cambios: JSON.parse(movimiento.cambios),
    }));
    return {
      movimientos: pagina,
      siguiente: movimientos.length > limite ? pagina.at(-1).id : null,
    };
  }

  return { listar, exportar, areas, evolucion, historial, actividad };
};
