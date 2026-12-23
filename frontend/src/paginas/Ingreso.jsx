import { useEffect, useState } from "react";
import Campo from "../componentes/Campo.jsx";
import Marca from "../componentes/Marca.jsx";
import { useSesion } from "../sesion.jsx";
import { usePedido } from "../usePedido.js";

const ROLES = {
  rrhh: "consulta y modifica",
  lectura: "solo consulta",
};

export default function Ingreso() {
  const { ingresar } = useSesion();
  const demo = usePedido("/cuentas-demo");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    document.title = "Ingresar · Legajo";
  }, []);

  async function entrar(credenciales) {
    setEnviando(true);
    setError("");
    try {
      await ingresar(credenciales);
    } catch (fallo) {
      setError(fallo.message);
      setEnviando(false);
    }
  }

  return (
    <main className="ingreso">
      <section className="ingreso-frente">
        <Marca />
        <h1>El personal de hoy, y el de cualquier otro día.</h1>
        <p>
          Cada cambio queda registrado con su autor y su fecha. Elegí un día y el
          padrón vuelve a ser el que era.
        </p>
      </section>
      <section className="ingreso-formulario" aria-labelledby="titulo-ingreso">
        <h2 id="titulo-ingreso">Ingresar</h2>
        <form
          onSubmit={(evento) => {
            evento.preventDefault();
            entrar(Object.fromEntries(new FormData(evento.currentTarget)));
          }}
        >
          <Campo
            nombre="usuario"
            etiqueta="Usuario"
            autoComplete="username"
            autoCapitalize="none"
          />
          <Campo
            nombre="clave"
            etiqueta="Contraseña"
            type="password"
            autoComplete="current-password"
          />
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="boton" disabled={enviando}>
            {enviando ? "Ingresando…" : "Ingresar"}
          </button>
        </form>
        {demo.datos?.length > 0 && (
          <div className="ingreso-demo">
            <h3>Entrar a la demostración</h3>
            <p className="tenue">Las personas y los datos son ficticios.</p>
            {demo.datos.map(({ usuario, clave, nombre, rol }) => (
              <button
                key={usuario}
                type="button"
                disabled={enviando}
                onClick={() => entrar({ usuario, clave })}
              >
                <strong>{nombre}</strong>
                <span>{ROLES[rol]}</span>
              </button>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
