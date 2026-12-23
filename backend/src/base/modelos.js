const { DataTypes } = require("sequelize");
const { AREAS, ESTADOS, MOVIMIENTOS, ROLES } = require("../dominio");

// Sequelize completa el objeto que recibe, así que cada columna necesita uno propio.
const texto = (extra) => ({
  type: DataTypes.STRING,
  allowNull: false,
  ...extra,
});
const unoDe = (valores, extra) =>
  texto({ validate: { isIn: [Object.values(valores)] }, ...extra });

module.exports = function definirModelos(sequelize) {
  const opciones = (tableName) => ({
    tableName,
    timestamps: false,
    underscored: true,
  });

  /** Estado actual de cada persona. */
  const Empleado = sequelize.define(
    "Empleado",
    {
      legajo: texto({ unique: true }),
      nombre: texto(),
      apellido: texto(),
      documento: texto({ unique: true }),
      ingreso: texto(),
      email: texto({ unique: true }),
      domicilio: texto(),
      area: unoDe(AREAS),
      puesto: texto(),
      estado: unoDe(ESTADOS, { defaultValue: ESTADOS.ACTIVO }),
      version: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
      busqueda: texto(),
    },
    opciones("empleados"),
  );

  /** Historial: una fila por cambio, con la foto completa del resultado. */
  const Movimiento = sequelize.define(
    "Movimiento",
    {
      tipo: unoDe(MOVIMIENTOS),
      version: { type: DataTypes.INTEGER, allowNull: false },
      datos: { type: DataTypes.JSON, allowNull: false },
      cambios: { type: DataTypes.JSON, allowNull: false },
      autor: texto(),
      fecha: texto(),
    },
    opciones("movimientos"),
  );

  const Cuenta = sequelize.define(
    "Cuenta",
    {
      usuario: texto({ unique: true }),
      nombre: texto(),
      rol: unoDe(ROLES),
      clave: texto(),
    },
    opciones("cuentas"),
  );

  /** Se guarda el hash del token: leer la base no alcanza para usar una sesión. */
  const Sesion = sequelize.define(
    "Sesion",
    {
      hash: texto({ unique: true }),
      vence: texto(),
    },
    opciones("sesiones"),
  );

  Empleado.hasMany(Movimiento, { as: "movimientos", foreignKey: "empleadoId" });
  Movimiento.belongsTo(Empleado, { as: "empleado", foreignKey: "empleadoId" });
  Sesion.belongsTo(Cuenta, { as: "cuenta", foreignKey: "cuentaId" });

  // `busqueda` es un detalle interno: no forma parte de lo que ve la API.
  Empleado.prototype.toJSON = function toJSON() {
    const { busqueda, ...visibles } = this.get();
    return visibles;
  };

  return { Empleado, Movimiento, Cuenta, Sesion };
};
