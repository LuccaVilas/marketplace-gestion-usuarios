/**
 * Crea una cuenta de acceso:
 *   CLAVE='...' npm run cuenta -w backend -- --usuario ana --nombre "Ana Ruiz" --rol rrhh
 */
const { parseArgs } = require("node:util");
const crearBase = require("../src/base");
const { archivoBase } = require("../src/configuracion");
const { ROLES } = require("../src/dominio");
const crearServicioSesiones = require("../src/servicios/sesiones");

const LARGO_MINIMO = 10;

async function principal() {
  const { values } = parseArgs({
    options: {
      usuario: { type: "string" },
      nombre: { type: "string" },
      rol: { type: "string", default: ROLES.LECTURA },
    },
  });
  // La clave llega por el entorno para que no quede en la lista de procesos.
  const clave = process.env.CLAVE ?? "";

  if (!values.usuario || !values.nombre) {
    throw new Error("Indicá --usuario y --nombre.");
  }
  if (!Object.values(ROLES).includes(values.rol)) {
    throw new Error(`El rol puede ser: ${Object.values(ROLES).join(", ")}.`);
  }
  if (clave.length < LARGO_MINIMO) {
    throw new Error(`CLAVE necesita al menos ${LARGO_MINIMO} caracteres.`);
  }

  const base = crearBase(archivoBase);
  try {
    await base.migrar();
    const sesiones = crearServicioSesiones(base, { reloj: () => new Date() });
    await sesiones.crearCuenta({
      ...values,
      usuario: values.usuario.toLowerCase(),
      clave,
    });
    console.log(`Cuenta creada: ${values.usuario} (${values.rol}).`);
  } finally {
    await base.cerrar();
  }
}

principal().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
