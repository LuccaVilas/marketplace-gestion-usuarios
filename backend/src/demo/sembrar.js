const { ROLES } = require("../dominio");
const { normalizar } = require("../texto");
const crearServicioEmpleados = require("../servicios/empleados");
const crearServicioSesiones = require("../servicios/sesiones");
const personas = require("./personas");

const CUENTAS_DEMO = [
  {
    usuario: "carla",
    nombre: "Carla Rinaldi",
    rol: ROLES.RRHH,
    clave: "legajo-rrhh",
  },
  {
    usuario: "diego",
    nombre: "Diego Paredes",
    rol: ROLES.LECTURA,
    clave: "legajo-lectura",
  },
];

const AUTORES = ["Carla Rinaldi", "Esteban Lucero"];
const DIA_MS = 24 * 60 * 60 * 1000;
const DIAS_DE_HISTORIA = 540;

// Lo que cambia después del alta: [índice de persona, días atrás, operación].
const CAMBIOS = [
  [9, 402, { domicilio: "Brandsen 2045, Quilmes" }],
  [1, 371, { puesto: "Gerente de tecnología" }],
  [5, 352, "baja"],
  [11, 330, { area: "Tecnología", puesto: "Analista de datos" }],
  [6, 301, { puesto: "Jefa de atención al cliente" }],
  [13, 283, "baja"],
  [16, 262, { domicilio: "Zuviría 1120, Salta" }],
  [10, 241, { area: "Comercial", puesto: "Analista de alianzas" }],
  [7, 223, { puesto: "Líder de backend" }],
  [19, 205, "baja"],
  [4, 188, { puesto: "Ejecutiva de grandes cuentas" }],
  [22, 171, "baja"],
  [5, 158, "reingreso"],
  [5, 157, { puesto: "Responsable contable" }],
  [23, 139, { area: "Logística", puesto: "Analista de inventario" }],
  [8, 121, { domicilio: "Conesa 1880, Buenos Aires" }],
  [20, 104, { puesto: "Responsable regional" }],
  [31, 87, "baja"],
  [15, 73, { email: "santi.peralta@mercado.example" }],
  [28, 58, "baja"],
  [17, 44, { area: "Finanzas", puesto: "Analista de riesgo" }],
  [26, 31, { puesto: "Líder de calidad" }],
  [22, 22, "reingreso"],
  [30, 13, { domicilio: "Pringles 1204, San Luis" }],
  [12, 6, { puesto: "Responsable de alianzas" }],
  [33, 2, { email: "d.suarez@mercado.example" }],
];

const datosDe = ([nombre, apellido, area, puesto, domicilio], indice) => ({
  legajo: `MK-${String(101 + indice * 3).padStart(4, "0")}`,
  nombre,
  apellido,
  documento: String(27104385 + indice * 318407),
  email: `${normalizar(nombre)}.${normalizar(apellido)}@mercado.example`,
  domicilio,
  area,
  puesto,
});

/** Días atrás en que ingresó cada persona: un equipo inicial y altas graduales. */
function diasAtrasDeAlta(indice) {
  if (indice < 9) return DIAS_DE_HISTORIA - indice;
  const avance = (indice - 9) / (personas.length - 9);
  const ondulacion = 9 * Math.sin(indice * 1.9);
  return Math.round(515 - avance * 500 + ondulacion);
}

/**
 * Carga personal ficticio si la base está vacía. Repite la historia con los
 * mismos servicios que usa la API, así que los datos de muestra cumplen las
 * mismas reglas que los reales.
 */
async function sembrar(base, hoy = new Date()) {
  if (await base.Cuenta.count()) return;

  let ahora = hoy;
  const reloj = () => ahora;
  const empleados = crearServicioEmpleados(base, { reloj });
  const sesiones = crearServicioSesiones(base, { reloj });

  const altas = personas.map((persona, indice) => ({
    indice,
    diasAtras: diasAtrasDeAlta(indice),
    operacion: "alta",
  }));
  const cambios = CAMBIOS.map(([indice, diasAtras, operacion]) => ({
    indice,
    diasAtras,
    operacion,
  }));
  const historia = [...altas, ...cambios].sort(
    (a, b) => b.diasAtras - a.diasAtras,
  );

  const actuales = new Map();
  for (const [paso, { indice, diasAtras, operacion }] of historia.entries()) {
    ahora = new Date(hoy.getTime() - diasAtras * DIA_MS);
    ahora.setUTCHours(12 + (paso % 8), (paso * 17) % 60);
    const autor = AUTORES[paso % 3 === 0 ? 1 : 0];
    const actual = actuales.get(indice);

    let resultado;
    if (operacion === "alta") {
      resultado = await empleados.alta(datosDe(personas[indice], indice), autor);
    } else if (typeof operacion === "string") {
      resultado = await empleados[operacion](actual.id, actual.version, autor);
    } else {
      resultado = await empleados.editar(
        actual.id,
        actual.version,
        operacion,
        autor,
      );
    }
    actuales.set(indice, resultado);
  }

  for (const cuenta of CUENTAS_DEMO) await sesiones.crearCuenta(cuenta);
}

module.exports = { CUENTAS_DEMO, sembrar };
