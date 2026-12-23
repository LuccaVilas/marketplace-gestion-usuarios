const { levantar, persona } = require("./ayuda");

let api;
let ana;
beforeEach(async () => {
  api = await levantar();
  ana = await api.entrarComo("ana");
});
afterEach(() => api.cerrar());

const alta = async (cambios) =>
  (await ana.post("/api/empleados").send(persona(cambios)).expect(201)).body;

const editar = (cuenta, { id, version }, datos) =>
  cuenta
    .patch(`/api/empleados/${id}`)
    .set("If-Match", `"${version}"`)
    .send(datos);

const mover = ({ id, version }, operacion) =>
  ana.post(`/api/empleados/${id}/${operacion}`).set("If-Match", `"${version}"`);

describe("alta", () => {
  test("registra a la persona y normaliza sus datos", async () => {
    const respuesta = await ana
      .post("/api/empleados")
      .send(
        persona({
          legajo: " mk-0001 ",
          documento: "30.111.222",
          email: "Juana@Empresa.com",
        }),
      )
      .expect(201);

    expect(respuesta.body).toMatchObject({
      legajo: "MK-0001",
      documento: "30111222",
      email: "juana@empresa.com",
      ingreso: "2026-03-10",
      estado: "activo",
      version: 1,
    });
    expect(respuesta.headers.location).toBe(
      `/api/empleados/${respuesta.body.id}`,
    );
    expect(respuesta.headers.etag).toBe('"1"');
  });

  test("señala cada campo inválido", async () => {
    const respuesta = await ana
      .post("/api/empleados")
      .send({ ...persona(), nombre: "  ", email: "sin-arroba", area: "Magia" })
      .expect(400);

    expect(Object.keys(respuesta.body.campos).sort()).toEqual([
      "area",
      "email",
      "nombre",
    ]);
  });

  test.each(["legajo", "documento", "email"])(
    "rechaza un %s repetido y dice de quién es",
    async (campo) => {
      const existente = await alta({ nombre: "Rita", apellido: "Sosa" });
      const respuesta = await ana
        .post("/api/empleados")
        .send(persona({ [campo]: existente[campo] }))
        .expect(409);

      expect(respuesta.body).toMatchObject({
        campo,
        empleadoId: existente.id,
      });
      expect(respuesta.body.title).toContain("Rita Sosa");
    },
  );

  test("si la persona repetida está de baja, sugiere el reingreso", async () => {
    const existente = await alta();
    await mover(existente, "baja").expect(200);

    const respuesta = await ana
      .post("/api/empleados")
      .send(persona({ documento: existente.documento }))
      .expect(409);
    expect(respuesta.body.title).toContain("reingreso");
  });

  test("un alta rechazada no deja rastros en el historial", async () => {
    const existente = await alta();
    await ana
      .post("/api/empleados")
      .send(persona({ legajo: existente.legajo }))
      .expect(409);

    expect(await api.base.Movimiento.count()).toBe(1);
  });
});

describe("edición", () => {
  test("cambia los datos y registra el antes y el después", async () => {
    const juana = await alta({ puesto: "Operaria" });
    const respuesta = await editar(ana, juana, { puesto: "Jefa" }).expect(200);
    expect(respuesta.body).toMatchObject({ puesto: "Jefa", version: 2 });

    const historial = await ana.get(`/api/empleados/${juana.id}/movimientos`);
    expect(historial.body[0]).toMatchObject({
      tipo: "edicion",
      autor: "Ana Ruiz",
      cambios: { puesto: { antes: "Operaria", despues: "Jefa" } },
    });
  });

  test("no permite tocar la identidad", async () => {
    const juana = await alta();
    await editar(ana, juana, { legajo: "OTRO-1" }).expect(400);
  });

  test("guardar lo mismo no crea un movimiento", async () => {
    const juana = await alta();
    const respuesta = await editar(ana, juana, { puesto: juana.puesto });

    expect(respuesta.body.version).toBe(1);
    expect(await api.base.Movimiento.count()).toBe(1);
  });

  test("exige declarar qué versión se está editando", async () => {
    const juana = await alta();
    await ana
      .patch(`/api/empleados/${juana.id}`)
      .send({ puesto: "Jefa" })
      .expect(428);
  });

  test("no pisa un cambio que hizo otra persona", async () => {
    const juana = await alta();
    await editar(ana, juana, { puesto: "Jefa" }).expect(200);

    const respuesta = await editar(ana, juana, { puesto: "Gerenta" }).expect(412);
    expect(respuesta.body).toMatchObject({
      codigo: "version_vieja",
      autor: "Ana Ruiz",
      actual: { puesto: "Jefa", version: 2 },
    });
  });

  test("de ocho ediciones simultáneas se guarda exactamente una", async () => {
    const juana = await alta();
    const respuestas = await Promise.all(
      Array.from({ length: 8 }, (_, i) =>
        editar(ana, juana, { puesto: `Puesto ${i}` }),
      ),
    );

    const estados = respuestas.map(({ status }) => status).sort();
    expect(estados).toEqual([200, ...Array(7).fill(412)]);
    expect(await api.base.Movimiento.count()).toBe(2);
  });
});

describe("baja y reingreso", () => {
  test("la baja conserva a la persona y su historial", async () => {
    const juana = await alta();
    await mover(juana, "baja").expect(200);

    const activos = await ana.get("/api/empleados");
    const bajas = await ana.get("/api/empleados?estado=baja");
    expect(activos.body.total).toBe(0);
    expect(bajas.body.total).toBe(1);
  });

  test("no se edita a quien está de baja", async () => {
    const juana = await alta();
    const { body: deBaja } = await mover(juana, "baja");
    await editar(ana, deBaja, { puesto: "Jefa" }).expect(409);
  });

  test("el reingreso actualiza la fecha de ingreso", async () => {
    const juana = await alta();
    const { body: deBaja } = await mover(juana, "baja");

    api.irAl("2026-06-01");
    ana = await api.entrarComo("ana");
    const respuesta = await mover(deBaja, "reingreso").expect(200);
    expect(respuesta.body).toMatchObject({
      estado: "activo",
      ingreso: "2026-06-01",
      version: 3,
    });
  });
});

describe("permisos y errores", () => {
  test("una cuenta de lectura consulta, pero no modifica", async () => {
    const juana = await alta();
    const leo = await api.entrarComo("leo");

    await leo.get("/api/empleados").expect(200);
    await leo.post("/api/empleados").send(persona()).expect(403);
    await editar(leo, juana, { puesto: "Jefa" }).expect(403);
    await leo.post(`/api/empleados/${juana.id}/baja`).expect(403);
  });

  test("los errores usan problem+json", async () => {
    const respuesta = await ana.get("/api/empleados/999").expect(404);
    expect(respuesta.type).toBe("application/problem+json");
    expect(respuesta.body).toMatchObject({
      status: 404,
      codigo: "no_encontrado",
    });
  });

  test("un JSON mal formado es un error del pedido, no del servidor", () =>
    ana
      .post("/api/empleados")
      .set("Content-Type", "application/json")
      .send("{roto")
      .expect(400));
});
