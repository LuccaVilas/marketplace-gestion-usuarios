const fs = require("node:fs");
const path = require("node:path");

const archivoEntorno = path.join(__dirname, "../.env");
if (fs.existsSync(archivoEntorno)) process.loadEnvFile(archivoEntorno);

const enProduccion = process.env.NODE_ENV === "production";

module.exports = {
  enProduccion,
  puerto: Number(process.env.PORT ?? 3000),
  archivoBase:
    process.env.ARCHIVO_BASE ?? path.join(__dirname, "../datos/legajo.sqlite"),
  carpetaWeb: path.join(__dirname, "../../frontend/dist"),
  // Cantidad de proxies delante del servidor. Sin este dato, el límite de
  // intentos de ingreso contaría a todas las personas como una sola IP.
  proxies: Number(process.env.PROXIES ?? 0),
  // Carga personal ficticio y publica las cuentas de prueba en el ingreso.
  modoDemo: process.env.MODO_DEMO
    ? process.env.MODO_DEMO === "true"
    : !enProduccion,
};
