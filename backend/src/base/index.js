const fs = require("node:fs");
const path = require("node:path");
const { Sequelize } = require("sequelize");
const { SequelizeStorage, Umzug } = require("umzug");
const definirModelos = require("./modelos");

/**
 * Abre una base y define sus modelos. Cada llamada devuelve una conexión
 * independiente, de modo que cada archivo de pruebas usa la suya.
 */
function crearBase(archivo) {
  fs.mkdirSync(path.dirname(archivo), { recursive: true });

  const sequelize = new Sequelize({
    dialect: "sqlite",
    storage: archivo,
    logging: false,
  });

  const migraciones = new Umzug({
    migrations: {
      glob: ["migraciones/*.js", { cwd: __dirname }],
    },
    context: sequelize.getQueryInterface(),
    storage: new SequelizeStorage({ sequelize }),
    logger: undefined,
  });

  return {
    sequelize,
    ...definirModelos(sequelize),
    migrar: () => migraciones.up(),
    cerrar: () => sequelize.close(),
  };
}

module.exports = crearBase;
