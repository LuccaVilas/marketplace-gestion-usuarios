import { Route, Routes } from "react-router-dom";
import Cabecera from "./componentes/Cabecera.jsx";
import Actividad from "./paginas/Actividad.jsx";
import Ingreso from "./paginas/Ingreso.jsx";
import NoEncontrada from "./paginas/NoEncontrada.jsx";
import Padron from "./paginas/Padron.jsx";
import Persona from "./paginas/Persona.jsx";
import { useSesion } from "./sesion.jsx";

export default function App() {
  const { cuenta } = useSesion();

  if (cuenta === undefined) {
    return (
      <p className="arranque" role="status">
        Abriendo el padrón…
      </p>
    );
  }
  // El ingreso no cambia la dirección: al entrar se ve la página pedida.
  if (cuenta === null) return <Ingreso />;

  return (
    <>
      <a className="saltar" href="#contenido">
        Ir al contenido
      </a>
      <Cabecera />
      <main id="contenido" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Padron />} />
          <Route path="/personas/:id" element={<Persona />} />
          <Route path="/actividad" element={<Actividad />} />
          <Route path="*" element={<NoEncontrada />} />
        </Routes>
      </main>
    </>
  );
}
