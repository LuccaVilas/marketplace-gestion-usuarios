const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const request = require("supertest");
const crearApp = require("../src/app");
const crearBase = require("../src/base");
const { ROLES } = require("../src/dominio");
const crearServicioSesiones = require("../src/servicios/sesiones");

const CLAVE = "una-clave-de-prueba";

/**
 * Levanta la API completa sobre un archivo SQLite temporal, con un reloj que
 * cada prueba puede mover. Se usa un archivo, y no memoria, porque así las
 * transacciones simultáneas compiten igual que en producción.
 */
async function levantar(opciones = {}) {
  const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), "legajo-"));
  const base = crearBase(path.join(carpeta, "prueba.sqlite"));
  await base.migrar();

  const tiempo = { ahora: new Date("2026-03-10T15:00:00Z") };
  const reloj = () => tiempo.ahora;
  const app = crearApp(base, { reloj, ...opciones });

  const sesiones = crearServicioSesiones(base, { reloj });
  await sesiones.crearCuenta({
    usuario: "ana",
    nombre: "Ana Ruiz",
    rol: ROLES.RRHH,
    clave: CLAVE,
  });
  await sesiones.crearCuenta({
    usuario: "leo",
    nombre: "Leo Gómez",
    rol: ROLES.LECTURA,
    clave: CLAVE,
  });

  async function entrarComo(usuario) {
    const agente = request.agent(app);
    await agente
      .post("/api/sesion")
      .send({ usuario, clave: CLAVE })
      .expect(201);
    return agente;
  }

  return {
    app,
    base,
    entrarComo,
    /** Mueve el reloj al mediodía argentino del día indicado. */
    irAl: (dia) => {
      tiempo.ahora = new Date(`${dia}T15:00:00Z`);
    },
    irAInstante: (iso) => {
      tiempo.ahora = new Date(iso);
    },
    cerrar: async () => {
      await base.cerrar();
      fs.rmSync(carpeta, { recursive: true });
    },
  };
}

let numero = 0;

/** Datos válidos y únicos para un alta. */
const persona = (cambios) => {
  numero += 1;
  return {
    legajo: `T-${1000 + numero}`,
    nombre: "Juana",
    apellido: "Pérez",
    documento: String(30000000 + numero),
    email: `juana${numero}@empresa.com`,
    domicilio: "Calle 123",
    area: "Logística",
    puesto: "Operaria",
    ...cambios,
  };
};

module.exports = { CLAVE, levantar, persona };
