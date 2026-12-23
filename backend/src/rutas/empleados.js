const { Router } = require("express");
const aCsv = require("../csv");
const { CAMPOS, ROLES } = require("../dominio");
const esquemas = require("../esquemas");
const { conRol } = require("../middlewares/sesion");
const validar = require("../middlewares/validar");
const { enviarConVersion, exigirVersion } = require("../middlewares/version");

module.exports = function rutasEmpleados({ empleados, padron }) {
  const soloRrhh = conRol(ROLES.RRHH);
  const conId = validar({ params: esquemas.identificador });

  return Router()
    .get("/", validar({ query: esquemas.listado }), async (req, res) => {
      res.json(await padron.listar(req.valido.query));
    })
    .get(
      "/exportacion",
      validar({ query: esquemas.exportacion }),
      async (req, res) => {
        const filas = await padron.exportar(req.valido.query);
        res
          .attachment(`padron-${req.valido.query.fecha ?? "actual"}.csv`)
          .send(aCsv(CAMPOS, filas));
      },
    )
    .get("/:id", conId, async (req, res) => {
      enviarConVersion(res, await empleados.buscar(req.valido.params.id));
    })
    .get("/:id/movimientos", conId, async (req, res) => {
      res.json(await padron.historial(req.valido.params.id));
    })
    .post(
      "/",
      soloRrhh,
      validar({ body: esquemas.empleadoNuevo }),
      async (req, res) => {
        const nuevo = await empleados.alta(req.valido.body, req.cuenta.nombre);
        res.status(201).location(`/api/empleados/${nuevo.id}`);
        enviarConVersion(res, nuevo);
      },
    )
    .patch(
      "/:id",
      soloRrhh,
      exigirVersion,
      validar({
        params: esquemas.identificador,
        body: esquemas.empleadoEditado,
      }),
      async (req, res) => {
        const { params, body } = req.valido;
        enviarConVersion(
          res,
          await empleados.editar(
            params.id,
            req.version,
            body,
            req.cuenta.nombre,
          ),
        );
      },
    )
    .post("/:id/baja", soloRrhh, exigirVersion, conId, async (req, res) => {
      const { id } = req.valido.params;
      enviarConVersion(
        res,
        await empleados.baja(id, req.version, req.cuenta.nombre),
      );
    })
    .post(
      "/:id/reingreso",
      soloRrhh,
      exigirVersion,
      conId,
      async (req, res) => {
        const { id } = req.valido.params;
        enviarConVersion(
          res,
          await empleados.reingreso(id, req.version, req.cuenta.nombre),
        );
      },
    );
};
