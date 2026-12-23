export const ETIQUETAS = {
  legajo: "Legajo",
  nombre: "Nombre",
  apellido: "Apellido",
  documento: "DNI o pasaporte",
  ingreso: "Ingreso",
  email: "Correo",
  domicilio: "Domicilio",
  area: "Área",
  puesto: "Puesto",
  estado: "Estado",
};

export const CAMPOS_EDITABLES = ["email", "domicilio", "area", "puesto"];

export const elegir = (datos, campos) =>
  Object.fromEntries(campos.map((campo) => [campo, datos[campo]]));

/** Los campos de `despues` que son distintos en `antes`. */
export const soloCambios = (antes, despues) =>
  Object.fromEntries(
    Object.entries(despues).filter(([campo, valor]) => valor !== antes[campo]),
  );
