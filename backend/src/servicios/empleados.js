const { Transaction, UniqueConstraintError } = require("sequelize");
const {
  CAMPOS,
  CAMPOS_EDITABLES,
  ESTADOS,
  MOVIMIENTOS,
} = require("../dominio");
const { ErrorApi, noEncontrado } = require("../errores");
const { textoDeBusqueda } = require("../texto");
const { diaLocal } = require("../tiempo");

const ETIQUETAS_UNICAS = {
  legajo: "Ese legajo",
  documento: "Ese documento",
  email: "Ese correo",
};

const foto = (empleado) =>
  Object.fromEntries(CAMPOS.map((campo) => [campo, empleado[campo]]));

const diferencias = (antes, despues) =>
  Object.fromEntries(
    Object.keys(despues)
      .filter((campo) => antes[campo] !== despues[campo])
      .map((campo) => [
        campo,
        { antes: antes[campo], despues: despues[campo] },
      ]),
  );

/**
 * Escritura del padrón. Cada operación guarda el estado nuevo y su movimiento
 * en la misma transacción: no puede existir uno sin el otro.
 *
 * `reloj` se inyecta para poder registrar movimientos en fechas pasadas al
 * cargar la demostración y para controlar el tiempo en las pruebas.
 */
module.exports = function crearServicioEmpleados(base, { reloj }) {
  const { sequelize, Empleado, Movimiento } = base;

  // IMMEDIATE toma el turno de escritura al empezar, y no a mitad de camino.
  const enTransaccion = (tarea) =>
    sequelize.transaction({ type: Transaction.TYPES.IMMEDIATE }, tarea);

  async function buscar(id, transaction) {
    const empleado = await Empleado.findByPk(id, { transaction });
    if (!empleado) throw noEncontrado("No existe una persona con ese número.");
    return empleado;
  }

  const registrar = (empleado, tipo, cambios, autor, fecha, transaction) =>
    Movimiento.create(
      {
        empleadoId: empleado.id,
        tipo,
        version: empleado.version,
        datos: { ...foto(empleado), busqueda: empleado.busqueda },
        cambios,
        autor,
        fecha: fecha.toISOString(),
      },
      { transaction },
    );

  /** Convierte un choque de clave única en un error que se pueda resolver. */
  async function explicarDuplicado(error, datos) {
    if (!(error instanceof UniqueConstraintError)) throw error;

    const campo = error.errors[0]?.path;
    if (!(campo in ETIQUETAS_UNICAS)) throw error;

    const existente = await Empleado.findOne({
      where: { [campo]: datos[campo] },
    });
    const nombre = `${existente.nombre} ${existente.apellido}`;
    const aclaracion =
      existente.estado === ESTADOS.BAJA
        ? `${nombre}, que está de baja. Podés registrar su reingreso.`
        : `${nombre}.`;

    throw new ErrorApi(
      409,
      "duplicado",
      `${ETIQUETAS_UNICAS[campo]} ya pertenece a ${aclaracion}`,
      { campo, empleadoId: existente.id },
    );
  }

  async function alta(datos, autor) {
    const ahora = reloj();
    try {
      return await enTransaccion(async (transaction) => {
        const empleado = await Empleado.create(
          {
            ...datos,
            ingreso: diaLocal(ahora),
            busqueda: textoDeBusqueda(datos),
          },
          { transaction },
        );
        await registrar(
          empleado,
          MOVIMIENTOS.ALTA,
          {},
          autor,
          ahora,
          transaction,
        );
        return empleado;
      });
    } catch (error) {
      return explicarDuplicado(error, datos);
    }
  }

  /**
   * Aplica cambios solo si la persona sigue en la versión que vio quien edita.
   * Si alguien se adelantó, responde 412 con el estado actual para que la
   * interfaz pueda combinar ambas ediciones en vez de pisar una.
   */
  async function cambiar(id, versionVista, tipo, calcular, autor) {
    const ahora = reloj();
    return enTransaccion(async (transaction) => {
      const empleado = await buscar(id, transaction);

      if (empleado.version !== versionVista) {
        const ultimo = await Movimiento.findOne({
          where: { empleadoId: id },
          order: [["version", "DESC"]],
          transaction,
        });
        throw new ErrorApi(
          412,
          "version_vieja",
          `${ultimo.autor} modificó estos datos mientras los editabas.`,
          {
            actual: empleado,
            autor: ultimo.autor,
            fecha: ultimo.fecha,
          },
        );
      }

      const antes = foto(empleado);
      empleado.set(calcular(empleado, ahora));
      const cambios = diferencias(antes, foto(empleado));
      if (Object.keys(cambios).length === 0) return empleado;

      empleado.version += 1;
      empleado.busqueda = textoDeBusqueda(empleado);
      await empleado.save({ transaction });
      await registrar(empleado, tipo, cambios, autor, ahora, transaction);
      return empleado;
    });
  }

  async function editar(id, version, datos, autor) {
    const permitidos = Object.fromEntries(
      Object.entries(datos).filter(([campo]) =>
        CAMPOS_EDITABLES.includes(campo),
      ),
    );
    const calcular = (empleado) => {
      if (empleado.estado === ESTADOS.BAJA) {
        throw new ErrorApi(
          409,
          "de_baja",
          "Esta persona está de baja. Registrá su reingreso para editarla.",
        );
      }
      return permitidos;
    };

    try {
      return await cambiar(id, version, MOVIMIENTOS.EDICION, calcular, autor);
    } catch (error) {
      return explicarDuplicado(error, datos);
    }
  }

  const baja = (id, version, autor) =>
    cambiar(
      id,
      version,
      MOVIMIENTOS.BAJA,
      () => ({ estado: ESTADOS.BAJA }),
      autor,
    );

  const reingreso = (id, version, autor) =>
    cambiar(
      id,
      version,
      MOVIMIENTOS.REINGRESO,
      (empleado, ahora) =>
        empleado.estado === ESTADOS.BAJA
          ? { estado: ESTADOS.ACTIVO, ingreso: diaLocal(ahora) }
          : {},
      autor,
    );

  return { buscar, alta, editar, baja, reingreso };
};
