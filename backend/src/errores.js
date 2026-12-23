/** Error previsto por la API. `datos` se agrega al cuerpo de la respuesta. */
class ErrorApi extends Error {
  constructor(estado, codigo, mensaje, datos = {}) {
    super(mensaje);
    this.name = "ErrorApi";
    this.estado = estado;
    this.codigo = codigo;
    this.datos = datos;
  }
}

const noEncontrado = (mensaje) => new ErrorApi(404, "no_encontrado", mensaje);

module.exports = { ErrorApi, noEncontrado };
