import { useState } from "react";
import { Link } from "react-router-dom";
import { darDeAlta } from "../api.js";
import Campo from "./Campo.jsx";
import Dialogo from "./Dialogo.jsx";

export default function NuevaPersona({ areas, alCrear, alCerrar }) {
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(evento) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    setEnviando(true);
    setError(null);
    try {
      alCrear(await darDeAlta(Object.fromEntries(new FormData(formulario))));
    } catch (fallo) {
      setError(fallo);
      setEnviando(false);
      const [primero] = Object.keys(fallo.datos.campos ?? {});
      formulario.elements[primero ?? fallo.datos.campo]?.focus();
    }
  }

  const errorDe = (campo) => error?.datos.campos?.[campo];

  return (
    <Dialogo titulo="Nueva persona" alCerrar={alCerrar}>
      <form className="formulario" onSubmit={enviar}>
        <fieldset>
          <legend>Identidad</legend>
          <p className="nota">Estos datos no se pueden cambiar después.</p>
          <Campo nombre="nombre" error={errorDe("nombre")} autoFocus />
          <Campo nombre="apellido" error={errorDe("apellido")} />
          <Campo nombre="documento" error={errorDe("documento")} />
          <Campo
            nombre="legajo"
            error={errorDe("legajo")}
            ayuda="Por ejemplo, MK-0240"
          />
        </fieldset>
        <fieldset>
          <legend>Trabajo y contacto</legend>
          <Campo
            nombre="area"
            opciones={areas.map(({ area }) => area)}
            defaultValue=""
            error={errorDe("area")}
          />
          <Campo nombre="puesto" error={errorDe("puesto")} />
          <Campo nombre="email" type="email" error={errorDe("email")} />
          <Campo nombre="domicilio" error={errorDe("domicilio")} />
        </fieldset>
        {error && (
          <p className="error" role="alert">
            {error.message}{" "}
            {error.datos.empleadoId && (
              <Link to={`/personas/${error.datos.empleadoId}`}>Ver ficha</Link>
            )}
          </p>
        )}
        <footer>
          <button type="submit" className="boton" disabled={enviando}>
            {enviando ? "Registrando…" : "Registrar alta"}
          </button>
        </footer>
      </form>
    </Dialogo>
  );
}
