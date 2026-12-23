const request = require("supertest");
const { CLAVE, levantar } = require("./ayuda");

let api;
beforeEach(async () => {
  api = await levantar();
});
afterEach(() => api.cerrar());

const ingresar = (usuario, clave) =>
  request(api.app).post("/api/sesion").send({ usuario, clave });

test("ingresa y guarda la sesión en una cookie que JavaScript no puede leer", async () => {
  const respuesta = await ingresar("ana", CLAVE).expect(201);

  expect(respuesta.body).toEqual({
    usuario: "ana",
    nombre: "Ana Ruiz",
    rol: "rrhh",
  });
  const [cookie] = respuesta.headers["set-cookie"];
  expect(cookie).toMatch(/HttpOnly/);
  expect(cookie).toMatch(/SameSite=Strict/);
});

test("responde igual ante un usuario inexistente y una clave equivocada", async () => {
  const sinUsuario = await ingresar("nadie", CLAVE).expect(401);
  const sinClave = await ingresar("ana", "otra").expect(401);

  expect(sinUsuario.body).toEqual(sinClave.body);
});

test("no guarda ni la clave ni el token en texto plano", async () => {
  const respuesta = await ingresar("ana", CLAVE);
  const token = /legajo_sesion=([^;]+)/.exec(
    respuesta.headers["set-cookie"][0],
  )[1];

  const cuenta = await api.base.Cuenta.findOne({ where: { usuario: "ana" } });
  const sesion = await api.base.Sesion.findOne();
  expect(cuenta.clave).not.toContain(CLAVE);
  expect(sesion.hash).not.toBe(token);
});

test("salir invalida la sesión en el servidor", async () => {
  const respuesta = await ingresar("ana", CLAVE);
  const cookie = respuesta.headers["set-cookie"][0].split(";")[0];
  const pedir = (metodo) =>
    request(api.app)[metodo]("/api/sesion").set("Cookie", cookie);

  expect((await pedir("get")).body).toMatchObject({ usuario: "ana" });
  await pedir("delete").expect(204);
  expect((await pedir("get")).body).toBeNull();
  await request(api.app)
    .get("/api/empleados")
    .set("Cookie", cookie)
    .expect(401);
});

test("la sesión vence a las ocho horas", async () => {
  const ana = await api.entrarComo("ana");

  api.irAInstante("2026-03-10T22:59:00Z");
  await ana.get("/api/empleados").expect(200);
  api.irAInstante("2026-03-10T23:01:00Z");
  await ana.get("/api/empleados").expect(401);
});

test("frena los intentos repetidos de adivinar una clave", async () => {
  for (let intento = 0; intento < 10; intento += 1) {
    await ingresar("ana", "incorrecta").expect(401);
  }
  const respuesta = await ingresar("ana", CLAVE).expect(429);
  expect(respuesta.body.codigo).toBe("demasiados_intentos");
});

test.each(["/empleados", "/areas", "/evolucion", "/movimientos"])(
  "%s exige una sesión",
  (ruta) => request(api.app).get(`/api${ruta}`).expect(401),
);

test("las cuentas de demostración no se publican salvo que se pida", async () => {
  const respuesta = await request(api.app).get("/api/cuentas-demo").expect(200);
  expect(respuesta.body).toEqual([]);
});
