const crearApp = require("./app");
const crearBase = require("./base");
const configuracion = require("./configuracion");
const { CUENTAS_DEMO, sembrar } = require("./demo/sembrar");

async function iniciar() {
  const { archivoBase, modoDemo, puerto, ...opciones } = configuracion;

  const base = crearBase(archivoBase);
  await base.migrar();
  if (modoDemo) await sembrar(base);

  const servidor = crearApp(base, {
    ...opciones,
    cuentasDemo: modoDemo ? CUENTAS_DEMO : [],
  }).listen(puerto, (error) => {
    if (error) throw error;
    console.log(`API disponible en http://localhost:${puerto}/api`);
  });

  // Termina los pedidos en curso antes de cerrar la base.
  const cerrar = () => {
    servidor.close(() => base.cerrar());
    servidor.closeIdleConnections();
  };
  process.once("SIGINT", cerrar);
  process.once("SIGTERM", cerrar);
}

iniciar().catch((error) => {
  console.error("No se pudo iniciar el servidor:", error);
  process.exitCode = 1;
});
