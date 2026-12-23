const { ErrorApi } = require("../errores");

/** Publica la versión de una persona como ETag. */
const enviarConVersion = (res, empleado) =>
  res.set("ETag", `"${empleado.version}"`).json(empleado);

/** Exige que quien modifica declare, con If-Match, qué versión estaba viendo. */
function exigirVersion(req, res, next) {
  const version = /^"(\d+)"$/.exec(req.get("If-Match") ?? "")?.[1];
  if (!version) {
    throw new ErrorApi(
      428,
      "falta_version",
      'Indicá la versión que estás modificando en If-Match, por ejemplo "3".',
    );
  }
  req.version = Number(version);
  next();
}

module.exports = { enviarConVersion, exigirVersion };
