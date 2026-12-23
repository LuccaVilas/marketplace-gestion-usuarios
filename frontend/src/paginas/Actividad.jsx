import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { conParametros, obtener } from "../api.js";
import { useAvisar } from "../componentes/Avisos.jsx";
import ErrorDeCarga from "../componentes/ErrorDeCarga.jsx";
import Movimiento from "../componentes/Movimiento.jsx";
import { usePedido } from "../usePedido.js";

const TIPOS = [
  { valor: "", texto: "Todo" },
  { valor: "alta", texto: "Altas" },
  { valor: "edicion", texto: "Ediciones" },
  { valor: "baja", texto: "Bajas" },
  { valor: "reingreso", texto: "Reingresos" },
];

function Lista({ tipo }) {
  const avisar = useAvisar();
  const primera = usePedido(conParametros("/movimientos", { tipo }));
  const [siguientes, setSiguientes] = useState([]);
  const [cargando, setCargando] = useState(false);

  if (primera.error) {
    return (
      <ErrorDeCarga error={primera.error} alReintentar={primera.recargar} />
    );
  }
  if (!primera.datos) return null;

  const paginas = [primera.datos, ...siguientes];
  const cursor = paginas.at(-1).siguiente;

  async function cargarMas() {
    setCargando(true);
    try {
      const pagina = await obtener(
        conParametros("/movimientos", { tipo, antesDe: cursor }),
      );
      setSiguientes((previas) => [...previas, pagina]);
    } catch (error) {
      avisar(error.message);
    } finally {
      setCargando(false);
    }
  }

  return (
    <>
      <ol className="movimientos">
        {paginas
          .flatMap(({ movimientos }) => movimientos)
          .map((movimiento) => (
            <Movimiento
              key={movimiento.id}
              movimiento={movimiento}
              persona={
                <Link to={`/personas/${movimiento.empleadoId}`}>
                  {movimiento.nombre} {movimiento.apellido}
                </Link>
              }
            />
          ))}
      </ol>
      {cursor && (
        <button
          type="button"
          className="boton"
          disabled={cargando}
          onClick={cargarMas}
        >
          {cargando ? "Cargando…" : "Ver anteriores"}
        </button>
      )}
    </>
  );
}

export default function Actividad() {
  const [tipo, setTipo] = useState("");

  useEffect(() => {
    document.title = "Actividad · Legajo";
  }, []);

  return (
    <div className="actividad">
      <h1>Actividad</h1>
      <p className="bajada">
        Quién cambió qué, y cuándo. Este registro no se puede editar ni borrar.
      </p>
      <fieldset className="tipos">
        <legend className="oculto">Tipo de movimiento</legend>
        {TIPOS.map(({ valor, texto }) => (
          <label key={valor}>
            <input
              type="radio"
              name="tipo"
              className="oculto"
              checked={tipo === valor}
              onChange={() => setTipo(valor)}
            />
            <span>{texto}</span>
          </label>
        ))}
      </fieldset>
      {/* La key reinicia las páginas cargadas al cambiar de tipo. */}
      <Lista key={tipo} tipo={tipo} />
    </div>
  );
}
