const { ErrorApi } = require("../errores");

/**
 * Valida las partes indicadas del pedido y deja el resultado, ya normalizado,
 * en `req.valido`. Ejemplo: validar({ params: identificador, body: edicion }).
 */
module.exports = (esquemas) => (req, res, next) => {
  req.valido = {};
  for (const [parte, esquema] of Object.entries(esquemas)) {
    const resultado = esquema.safeParse(req[parte] ?? {});
    if (!resultado.success) {
      const campos = {};
      for (const { path, message } of resultado.error.issues) {
        campos[path[0] ?? "general"] ??= message;
      }
      throw new ErrorApi(400, "datos_invalidos", "Revisá los datos enviados.", {
        campos,
      });
    }
    req.valido[parte] = resultado.data;
  }
  next();
};
