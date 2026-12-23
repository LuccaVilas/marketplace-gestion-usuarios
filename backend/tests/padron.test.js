const { CAMPOS } = require("../src/dominio");
const { levantar, persona } = require("./ayuda");

let api;
let ana;

/** Cambia de día y vuelve a ingresar, porque la sesión anterior ya venció. */
async function viajar(dia) {
  api.irAl(dia);
  ana = await api.entrarComo("ana");
}

const alta = async (cambios) =>
  (await ana.post("/api/empleados").send(persona(cambios)).expect(201)).body;

const editar = async ({ id, version }, datos) =>
  (
    await ana
      .patch(`/api/empleados/${id}`)
      .set("If-Match", `"${version}"`)
      .send(datos)
      .expect(200)
  ).body;

const mover = async ({ id, version }, operacion) =>
  (
    await ana
      .post(`/api/empleados/${id}/${operacion}`)
      .set("If-Match", `"${version}"`)
      .expect(200)
  ).body;

const consultar = async (parametros = {}) =>
  (await ana.get("/api/empleados").query(parametros).expect(200)).body;

beforeEach(async () => {
  api = await levantar();
  await viajar("2026-01-10");
});
afterEach(() => api.cerrar());

describe("padrón a una fecha", () => {
  test("muestra a cada persona como era ese día", async () => {
    const juana = await alta({ area: "Logística", puesto: "Operaria" });
    await viajar("2026-02-10");
    const editada = await editar(juana, { area: "Comercial" });
    await viajar("2026-03-10");
    await mover(editada, "baja");
    await viajar("2026-04-10");

    expect((await consultar({ fecha: "2026-01-09" })).total).toBe(0);

    const enero = await consultar({ fecha: "2026-01-20" });
    expect(enero.empleados[0]).toMatchObject({
      area: "Logística",
      hoy: { area: "Comercial", estado: "baja" },
    });

    const febrero = await consultar({ fecha: "2026-02-10" });
    expect(febrero.empleados[0]).toMatchObject({
      area: "Comercial",
      hoy: { estado: "baja" },
    });

    expect((await consultar({ fecha: "2026-03-10" })).total).toBe(0);
  });

  test("el día termina a la medianoche de Argentina, no a la de UTC", async () => {
    // 23:30 del 10 de enero en Argentina ya es 11 de enero en UTC.
    api.irAInstante("2026-01-11T02:30:00Z");
    ana = await api.entrarComo("ana");
    const juana = await alta();
    expect(juana.ingreso).toBe("2026-01-10");

    await viajar("2026-02-01");
    expect((await consultar({ fecha: "2026-01-09" })).total).toBe(0);
    expect((await consultar({ fecha: "2026-01-10" })).total).toBe(1);
  });

  test("reconstruir el presente desde el historial da el padrón actual", async () => {
    const personas = [];
    for (let i = 0; i < 12; i += 1) personas.push(await alta());
    await viajar("2026-01-20");
    for (const [i, actual] of personas.entries()) {
      if (i % 2) personas[i] = await editar(actual, { puesto: `Puesto ${i}` });
      if (i % 3 === 0) personas[i] = await mover(personas[i], "baja");
      if (i % 6 === 0) personas[i] = await mover(personas[i], "reingreso");
    }
    await viajar("2026-01-21");

    const pedido = { estado: "todos", porPagina: 100 };
    const actual = await consultar(pedido);
    const reconstruido = await consultar({ ...pedido, fecha: "2026-01-20" });

    const datos = ({ empleados }) =>
      empleados.map((empleado) => CAMPOS.map((campo) => empleado[campo]));
    expect(datos(reconstruido)).toEqual(datos(actual));
    expect(reconstruido.empleados.every(({ hoy }) => !Object.keys(hoy).length))
      .toBe(true);
  });

  test("rechaza una fecha imposible", () =>
    ana.get("/api/empleados?fecha=2026-02-31").expect(400));
});

describe("búsqueda, orden y páginas", () => {
  beforeEach(async () => {
    await alta({ nombre: "Renata", apellido: "Álvarez", area: "Tecnología" });
    await alta({ nombre: "Joaquín", apellido: "Ibáñez" });
    await alta({ nombre: "Ana", apellido: "Zárate" });
  });

  const apellidos = ({ empleados }) =>
    empleados.map(({ apellido }) => apellido);

  test("ignora acentos, mayúsculas y el orden de las palabras", async () => {
    expect(apellidos(await consultar({ buscar: "joaquin IBANEZ" }))).toEqual([
      "Ibáñez",
    ]);
  });

  test("trata los comodines de SQL como texto común", async () => {
    expect((await consultar({ buscar: "%" })).total).toBe(0);
    expect((await consultar({ buscar: "' OR 1=1 --" })).total).toBe(0);
    expect((await consultar({ buscar: "\0" })).total).toBe(0);
  });

  test("ordena los apellidos con acento en su lugar", async () => {
    expect(apellidos(await consultar())).toEqual([
      "Álvarez",
      "Ibáñez",
      "Zárate",
    ]);
    expect(apellidos(await consultar({ sentido: "desc" }))).toEqual([
      "Zárate",
      "Ibáñez",
      "Álvarez",
    ]);
  });

  test("filtra por área y pagina", async () => {
    expect((await consultar({ area: "Tecnología" })).total).toBe(1);

    const segunda = await consultar({ porPagina: 2, pagina: 2 });
    expect(segunda).toMatchObject({ total: 3, paginas: 2 });
    expect(apellidos(segunda)).toEqual(["Zárate"]);
  });
});

describe("totales", () => {
  test("la evolución acumula altas, bajas y reingresos", async () => {
    const juana = await alta();
    await alta();
    await viajar("2026-01-15");
    const deBaja = await mover(juana, "baja");
    await viajar("2026-01-20");
    await mover(deBaja, "reingreso");

    const { body } = await ana.get("/api/evolucion").expect(200);
    expect(body).toEqual({
      hoy: "2026-01-20",
      serie: [
        { dia: "2026-01-10", activos: 2 },
        { dia: "2026-01-15", activos: 1 },
        { dia: "2026-01-20", activos: 2 },
      ],
    });
  });

  test("cuenta las áreas a la fecha pedida e incluye las vacías", async () => {
    const juana = await alta({ area: "Logística" });
    await viajar("2026-02-01");
    await editar(juana, { area: "Finanzas" });
    await viajar("2026-02-02");

    const contar = async (fecha) => {
      const { body } = await ana.get("/api/areas").query({ fecha });
      return Object.fromEntries(body.map((fila) => [fila.area, fila.activos]));
    };
    expect(await contar("2026-01-15")).toMatchObject({
      Logística: 1,
      Finanzas: 0,
    });
    expect(await contar()).toMatchObject({ Logística: 0, Finanzas: 1 });
  });
});

describe("historial", () => {
  test("la base impide modificarlo o borrarlo", async () => {
    await alta();
    const { sequelize } = api.base;

    for (const sql of [
      "UPDATE movimientos SET autor = 'otra persona'",
      "DELETE FROM movimientos",
    ]) {
      await expect(sequelize.query(sql)).rejects.toMatchObject({
        parent: { message: expect.stringContaining("no se modifica") },
      });
    }
  });

  test("la actividad pagina sin repetir aunque entren movimientos", async () => {
    for (let i = 0; i < 5; i += 1) await alta();
    const pedir = async (parametros) =>
      (await ana.get("/api/movimientos").query({ limite: 2, ...parametros }))
        .body;

    const primera = await pedir();
    await alta();
    const segunda = await pedir({ antesDe: primera.siguiente });
    const tercera = await pedir({ antesDe: segunda.siguiente });

    const ids = [primera, segunda, tercera].flatMap(({ movimientos }) =>
      movimientos.map(({ id }) => id),
    );
    expect(ids).toEqual([5, 4, 3, 2, 1]);
    expect(tercera.siguiente).toBeNull();
  });
});

test("el CSV respeta los filtros y neutraliza las fórmulas", async () => {
  await alta({ apellido: "Uno", domicilio: "=1+1" });
  await alta({ apellido: "Dos", domicilio: 'Local "B"; piso 2' });
  await alta({ apellido: "Tres", area: "Finanzas" });

  const respuesta = await ana
    .get("/api/empleados/exportacion")
    .query({ area: "Logística" })
    .expect(200);

  expect(respuesta.headers["content-disposition"]).toContain(
    "padron-actual.csv",
  );
  const [encabezado, ...filas] = respuesta.text.trim().split("\r\n");
  expect(encabezado).toContain("legajo;nombre;apellido");
  expect(filas).toHaveLength(2);
  expect(filas[0]).toContain('"Local ""B""; piso 2"');
  expect(filas[1]).toContain(";'=1+1;");
});
