const { DataTypes } = require("sequelize");

const id = () => ({
  type: DataTypes.INTEGER,
  primaryKey: true,
  autoIncrement: true,
});
const texto = (extra) => ({
  type: DataTypes.STRING,
  allowNull: false,
  ...extra,
});
const entero = (extra) => ({
  type: DataTypes.INTEGER,
  allowNull: false,
  ...extra,
});
const referencia = (model) => entero({ references: { model, key: "id" } });

module.exports = {
  async up({ context: consulta }) {
    await consulta.createTable("empleados", {
      id: id(),
      legajo: texto({ unique: true }),
      nombre: texto(),
      apellido: texto(),
      documento: texto({ unique: true }),
      ingreso: texto(),
      email: texto({ unique: true }),
      domicilio: texto(),
      area: texto(),
      puesto: texto(),
      estado: texto(),
      version: entero(),
      busqueda: texto(),
    });

    await consulta.createTable("movimientos", {
      id: id(),
      empleado_id: referencia("empleados"),
      tipo: texto(),
      version: entero(),
      datos: { type: DataTypes.JSON, allowNull: false },
      cambios: { type: DataTypes.JSON, allowNull: false },
      autor: texto(),
      fecha: texto(),
    });
    await consulta.addIndex("movimientos", ["empleado_id", "version"], {
      unique: true,
    });
    await consulta.addIndex("movimientos", ["fecha"]);

    // El historial es de solo agregado, y lo garantiza la base: ni un error
    // en la aplicación puede reescribir lo que ya pasó.
    for (const operacion of ["UPDATE", "DELETE"]) {
      await consulta.sequelize.query(`
        CREATE TRIGGER movimientos_sin_${operacion.toLowerCase()}
        BEFORE ${operacion} ON movimientos
        BEGIN
          SELECT RAISE(ABORT, 'El historial no se modifica');
        END
      `);
    }

    await consulta.createTable("cuentas", {
      id: id(),
      usuario: texto({ unique: true }),
      nombre: texto(),
      rol: texto(),
      clave: texto(),
    });

    await consulta.createTable("sesiones", {
      id: id(),
      cuenta_id: referencia("cuentas"),
      hash: texto({ unique: true }),
      vence: texto(),
    });
  },

  async down({ context: consulta }) {
    for (const tabla of ["sesiones", "cuentas", "movimientos", "empleados"]) {
      await consulta.dropTable(tabla);
    }
  },
};
