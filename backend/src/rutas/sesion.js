const { Router } = require("express");
const { rateLimit } = require("express-rate-limit");
const { ErrorApi } = require("../errores");
const { credenciales } = require("../esquemas");
const { COOKIE, exigirSesion } = require("../middlewares/sesion");
const validar = require("../middlewares/validar");
const { DURACION_MS } = require("../servicios/sesiones");

const publica = ({ usuario, nombre, rol }) => ({ usuario, nombre, rol });

module.exports = function rutasSesion({ sesiones, enProduccion }) {
  const opcionesCookie = {
    httpOnly: true,
    sameSite: "strict",
    secure: enProduccion,
    path: "/api",
  };

  const limiteDeIntentos = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: () => {
      throw new ErrorApi(
        429,
        "demasiados_intentos",
        "Hubo demasiados intentos. Esperá 15 minutos y probá de nuevo.",
      );
    },
  });

  return Router()
    // Sin sesión responde null: que nadie haya ingresado todavía no es un error.
    .get("/", (req, res) => {
      res.json(req.cuenta && publica(req.cuenta));
    })
    .post(
      "/",
      limiteDeIntentos,
      validar({ body: credenciales }),
      async (req, res) => {
        const { usuario, clave } = req.valido.body;
        const { token, cuenta } = await sesiones.ingresar(usuario, clave);
        res
          .status(201)
          .cookie(COOKIE, token, { ...opcionesCookie, maxAge: DURACION_MS })
          .json(publica(cuenta));
      },
    )
    .delete("/", exigirSesion, async (req, res) => {
      await sesiones.salir(req.token);
      res.clearCookie(COOKIE, opcionesCookie).status(204).end();
    });
};
