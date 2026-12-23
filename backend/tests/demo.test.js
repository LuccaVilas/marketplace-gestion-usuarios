const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const crearBase = require("../src/base");
const { CUENTAS_DEMO, sembrar } = require("../src/demo/sembrar");

test("la demostración se carga una sola vez y respeta el orden del tiempo", async () => {
  const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), "legajo-"));
  const base = crearBase(path.join(carpeta, "demo.sqlite"));
  const hoy = new Date("2026-05-20T12:00:00Z");

  try {
    await base.migrar();
    await sembrar(base, hoy);
    const cantidad = await base.Movimiento.count();
    await sembrar(base, hoy);

    const movimientos = await base.Movimiento.findAll({ order: ["id"] });
    const dias = movimientos.map(({ fecha }) => fecha.slice(0, 10));
    expect(movimientos).toHaveLength(cantidad);
    expect(dias).toEqual([...dias].sort());
    expect(dias.at(-1) < "2026-05-20").toBe(true);
    expect(await base.Cuenta.count()).toBe(CUENTAS_DEMO.length);
  } finally {
    await base.cerrar();
    fs.rmSync(carpeta, { recursive: true });
  }
});
