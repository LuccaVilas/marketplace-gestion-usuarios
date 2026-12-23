const { Router } = require("express");
const { AREAS } = require("../dominio");
const esquemas = require("../esquemas");
const validar = require("../middlewares/validar");

module.exports = function rutasPadron({ padron }) {
  return Router()
    .get("/areas", validar({ query: esquemas.soloFecha }), async (req, res) => {
      const conPersonal = await padron.areas(req.valido.query.fecha);
      const cantidades = new Map(
        conPersonal.map(({ area, activos }) => [area, activos]),
      );
      res.json(
        AREAS.map((area) => ({ area, activos: cantidades.get(area) ?? 0 })),
      );
    })
    .get("/evolucion", async (req, res) => {
      res.json(await padron.evolucion());
    })
    .get(
      "/movimientos",
      validar({ query: esquemas.actividad }),
      async (req, res) => {
        res.json(await padron.actividad(req.valido.query));
      },
    );
};
