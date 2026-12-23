const crypto = require("node:crypto");
const { promisify } = require("node:util");
const { Op } = require("sequelize");
const { ErrorApi } = require("../errores");

const scrypt = promisify(crypto.scrypt);

const DURACION_MS = 8 * 60 * 60 * 1000;
const LARGO_CLAVE = 64;
// Costo recomendado por OWASP para scrypt. Usa 32 MB por intento, justo el tope
// que Node trae por defecto, así que hay que ampliarlo.
const COSTO = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };

const hashDeToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

async function cifrarClave(clave) {
  const sal = crypto.randomBytes(16).toString("hex");
  const derivada = await scrypt(clave, sal, LARGO_CLAVE, COSTO);
  return `${sal}:${derivada.toString("hex")}`;
}

async function claveCorrecta(clave, guardada) {
  const [sal, esperada] = guardada.split(":");
  const derivada = await scrypt(clave, sal, LARGO_CLAVE, COSTO);
  return crypto.timingSafeEqual(derivada, Buffer.from(esperada, "hex"));
}

module.exports = function crearServicioSesiones(base, { reloj }) {
  const { Cuenta, Sesion } = base;

  // Si el usuario no existe se compara igual contra una clave cualquiera, para
  // que el tiempo de respuesta no revele qué usuarios hay.
  const claveSeñuelo = cifrarClave(crypto.randomUUID());

  const crearCuenta = async ({ usuario, nombre, rol, clave }) =>
    Cuenta.create({ usuario, nombre, rol, clave: await cifrarClave(clave) });

  async function ingresar(usuario, clave) {
    const cuenta = await Cuenta.findOne({ where: { usuario } });
    const correcta = await claveCorrecta(
      clave,
      cuenta?.clave ?? (await claveSeñuelo),
    );
    if (!cuenta || !correcta) {
      throw new ErrorApi(
        401,
        "credenciales",
        "El usuario o la contraseña no son correctos.",
      );
    }

    const ahora = reloj();
    await Sesion.destroy({
      where: { vence: { [Op.lt]: ahora.toISOString() } },
    });

    const token = crypto.randomBytes(32).toString("base64url");
    await Sesion.create({
      cuentaId: cuenta.id,
      hash: hashDeToken(token),
      vence: new Date(ahora.getTime() + DURACION_MS).toISOString(),
    });
    return { token, cuenta };
  }

  async function cuentaDe(token) {
    if (!token) return null;
    const sesion = await Sesion.findOne({
      where: {
        hash: hashDeToken(token),
        vence: { [Op.gt]: reloj().toISOString() },
      },
      include: "cuenta",
    });
    return sesion?.cuenta ?? null;
  }

  const salir = (token) =>
    Sesion.destroy({ where: { hash: hashDeToken(token) } });

  return { crearCuenta, ingresar, cuentaDe, salir };
};

module.exports.DURACION_MS = DURACION_MS;
