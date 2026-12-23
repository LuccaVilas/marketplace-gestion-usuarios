const { parseCookie } = require("cookie");
const { ErrorApi } = require("../errores");

const COOKIE = "legajo_sesion";

/** Deja en `req.cuenta` la cuenta de la sesión vigente, o null si no hay. */
const leerSesion = (sesiones) => async (req, res, next) => {
  req.token = parseCookie(req.headers.cookie ?? "")[COOKIE];
  req.cuenta = await sesiones.cuentaDe(req.token);
  next();
};

const exigirSesion = (req, res, next) => {
  if (!req.cuenta) {
    throw new ErrorApi(401, "sin_sesion", "Ingresá para continuar.");
  }
  next();
};

const conRol = (rol) => (req, res, next) => {
  if (req.cuenta.rol !== rol) {
    throw new ErrorApi(
      403,
      "sin_permiso",
      "Tu cuenta puede consultar el padrón, pero no modificarlo.",
    );
  }
  next();
};

module.exports = { COOKIE, leerSesion, exigirSesion, conRol };
