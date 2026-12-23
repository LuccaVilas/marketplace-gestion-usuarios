export class ErrorApi extends Error {
  constructor(estado, cuerpo) {
    super(cuerpo.title ?? "No se pudo completar el pedido.");
    this.name = "ErrorApi";
    this.estado = estado;
    this.codigo = cuerpo.codigo;
    this.datos = cuerpo;
  }
}

async function pedir(ruta, { metodo = "GET", cuerpo, version } = {}) {
  let respuesta;
  try {
    respuesta = await fetch(`/api${ruta}`, {
      method: metodo,
      headers: {
        ...(cuerpo && { "Content-Type": "application/json" }),
        ...(version && { "If-Match": `"${version}"` }),
      },
      body: cuerpo && JSON.stringify(cuerpo),
    });
  } catch {
    throw new ErrorApi(0, {
      title: "No hay conexión con el servidor. Revisá tu red y probá de nuevo.",
    });
  }

  if (respuesta.status === 204) return null;
  const datos = await respuesta.json().catch(() => ({}));
  if (respuesta.ok) return datos;

  if (datos.codigo === "sin_sesion") {
    window.dispatchEvent(new Event("sesion-vencida"));
  }
  throw new ErrorApi(respuesta.status, datos);
}

/** Arma una consulta omitiendo los valores vacíos. */
export function conParametros(ruta, parametros) {
  const consulta = new URLSearchParams(
    Object.entries(parametros).filter(([, valor]) => valor),
  );
  return consulta.size ? `${ruta}?${consulta}` : ruta;
}

export const obtener = (ruta) => pedir(ruta);

export const ingresar = (credenciales) =>
  pedir("/sesion", { metodo: "POST", cuerpo: credenciales });
export const salir = () => pedir("/sesion", { metodo: "DELETE" });

export const darDeAlta = (datos) =>
  pedir("/empleados", { metodo: "POST", cuerpo: datos });
export const editar = ({ id, version }, datos) =>
  pedir(`/empleados/${id}`, { metodo: "PATCH", version, cuerpo: datos });
export const darDeBaja = ({ id, version }) =>
  pedir(`/empleados/${id}/baja`, { metodo: "POST", version });
export const reingresar = ({ id, version }) =>
  pedir(`/empleados/${id}/reingreso`, { metodo: "POST", version });
