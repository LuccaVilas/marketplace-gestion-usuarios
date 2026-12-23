const AREAS = [
  "Atención al cliente",
  "Comercial",
  "Finanzas",
  "Logística",
  "Operaciones",
  "Personas",
  "Tecnología",
];

const ROLES = { RRHH: "rrhh", LECTURA: "lectura" };

const ESTADOS = { ACTIVO: "activo", BAJA: "baja" };

const MOVIMIENTOS = {
  ALTA: "alta",
  EDICION: "edicion",
  BAJA: "baja",
  REINGRESO: "reingreso",
};

// La identidad se fija en el alta; estos son los datos que cambian con el tiempo.
const CAMPOS_EDITABLES = ["email", "domicilio", "area", "puesto"];

const CAMPOS = [
  "legajo",
  "nombre",
  "apellido",
  "documento",
  "ingreso",
  ...CAMPOS_EDITABLES,
  "estado",
];

module.exports = {
  AREAS,
  ROLES,
  ESTADOS,
  MOVIMIENTOS,
  CAMPOS,
  CAMPOS_EDITABLES,
};
