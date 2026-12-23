const fs = require("node:fs");
const path = require("node:path");
const express = require("express");
const helmet = require("helmet");
const { rutaInexistente, manejarErrores } = require("./middlewares/errores");
const { exigirSesion, leerSesion } = require("./middlewares/sesion");
const rutasEmpleados = require("./rutas/empleados");
const rutasPadron = require("./rutas/padron");
const rutasSesion = require("./rutas/sesion");
const crearServicioEmpleados = require("./servicios/empleados");
const crearServicioPadron = require("./servicios/padron");
const crearServicioSesiones = require("./servicios/sesiones");

/** Arma la aplicación sobre una base ya abierta, sin escuchar ningún puerto. */
module.exports = function crearApp(base, opciones = {}) {
  const {
    reloj = () => new Date(),
    enProduccion = false,
    proxies = 0,
    carpetaWeb,
    cuentasDemo = [],
  } = opciones;

  const empleados = crearServicioEmpleados(base, { reloj });
  const padron = crearServicioPadron(base, { reloj });
  const sesiones = crearServicioSesiones(base, { reloj });

  const api = express
    .Router()
    .use(express.json({ limit: "20kb" }))
    .use((req, res, next) => {
      res.set("Cache-Control", "no-store");
      next();
    })
    .get("/salud", async (req, res) => {
      await base.sequelize.authenticate();
      res.json({ estado: "ok" });
    })
    .get("/cuentas-demo", (req, res) => {
      res.json(cuentasDemo);
    })
    .use(leerSesion(sesiones))
    .use("/sesion", rutasSesion({ sesiones, enProduccion }))
    .use(exigirSesion)
    .use("/empleados", rutasEmpleados({ empleados, padron }))
    .use(rutasPadron({ padron }))
    .use(rutaInexistente);

  const app = express()
    .set("trust proxy", proxies)
    .set("etag", false)
    .use(
      helmet({
        // En producción el proxy ya redirige a HTTPS; forzarlo acá impediría
        // probar la versión compilada en http://localhost.
        contentSecurityPolicy: {
          directives: { upgradeInsecureRequests: null },
        },
      }),
    )
    .use("/api", api);

  if (carpetaWeb && fs.existsSync(carpetaWeb)) {
    app
      .use(
        "/assets",
        express.static(path.join(carpetaWeb, "assets"), {
          immutable: true,
          maxAge: "1y",
          fallthrough: false,
        }),
      )
      .use(express.static(carpetaWeb))
      // Las rutas de la interfaz las resuelve React Router.
      .get("/{*ruta}", (req, res) => {
        res.sendFile("index.html", { root: carpetaWeb });
      });
  }

  return app.use(manejarErrores);
};
