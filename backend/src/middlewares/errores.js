const { ErrorApi, noEncontrado } = require("../errores");

const rutaInexistente = () => {
  throw noEncontrado("Esa dirección no existe en la API.");
};

/** Respuestas de error con un único formato (RFC 9457, problem+json). */
// Express reconoce los manejadores de error por sus cuatro parámetros.
// eslint-disable-next-line no-unused-vars
function manejarErrores(error, req, res, next) {
  let conocido = error;

  if (!(error instanceof ErrorApi)) {
    // Express y sus analizadores marcan con 4xx los pedidos mal formados.
    if (error.status >= 400 && error.status < 500) {
      conocido = new ErrorApi(
        error.status,
        "pedido_invalido",
        "No se pudo leer el pedido.",
      );
    } else {
      console.error(error);
      conocido = new ErrorApi(
        500,
        "interno",
        "Algo falló de nuestro lado. Probá de nuevo en un momento.",
      );
    }
  }

  res
    .status(conocido.estado)
    .type("application/problem+json")
    .json({
      ...conocido.datos,
      status: conocido.estado,
      codigo: conocido.codigo,
      title: conocido.message,
    });
}

module.exports = { rutaInexistente, manejarErrores };
