import { Link, NavLink } from "react-router-dom";
import { useSesion } from "../sesion.jsx";
import { useAvisar } from "./Avisos.jsx";
import Marca from "./Marca.jsx";

export default function Cabecera() {
  const { cuenta, puedeEditar, salir } = useSesion();
  const avisar = useAvisar();

  return (
    <header className="cabecera">
      <Link to="/" className="cabecera-marca" aria-label="Legajo, ir al padrón">
        <Marca />
      </Link>
      <nav aria-label="Principal">
        <NavLink to="/" end>
          Padrón
        </NavLink>
        <NavLink to="/actividad">Actividad</NavLink>
      </nav>
      <div className="cabecera-cuenta">
        <p>
          {cuenta.nombre}
          <small>{puedeEditar ? "Recursos Humanos" : "Solo lectura"}</small>
        </p>
        <button
          type="button"
          onClick={() => salir().catch((error) => avisar(error.message))}
        >
          Salir
        </button>
      </div>
    </header>
  );
}
